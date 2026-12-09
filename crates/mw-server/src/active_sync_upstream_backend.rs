//! Native mail reads over Exchange ActiveSync 16.1.

use std::collections::{BTreeMap, HashSet};
use std::num::NonZeroU32;
use std::sync::{Arc, RwLock};

use async_trait::async_trait;
use base64::{Engine as _, engine::general_purpose::URL_SAFE_NO_PAD};
use futures_util::{StreamExt, TryStreamExt, stream};
use mw_activesync::folder_sync;
use mw_activesync::hierarchy::{self, Hierarchy};
use mw_activesync::options::Profile;
use mw_activesync::query::{Command, ProtocolVersion};
use mw_activesync::sync::{self, CollectionRequest, ServerChange};
use mw_activesync::wbxml::{self, Content, Element};
use mw_engine::backend::{
    AccountBackend, BackendCaps, ChangeSink, DraftAppendError, EngineError, Flag,
    MESSAGE_TOO_LARGE, MailboxDelta, MailboxRole, MessageRef, MoveOutcome, RawMailbox,
    RawMailboxRef, RawMessage, Result, SyncCursor, WatchHandle,
};
use tokio::sync::Mutex;

use crate::active_sync_upstream::{Client, Error as TransportError};

const VERSION: ProtocolVersion = ProtocolVersion::V16_1;
const READ_COMMANDS: &[Command] = &[Command::FolderSync, Command::Sync, Command::ItemOperations];
const MAX_SYNC_PAGES: usize = 4096;
const SYNC_WINDOW: u32 = 100;
const AIRSYNC: u8 = 0x00;
const EMAIL: u8 = 0x02;
const AIRSYNC_BASE: u8 = 0x11;
const ITEM_OPERATIONS: u8 = 0x14;
const EMAIL2: u8 = 0x16;

pub(crate) struct ActiveSyncBackend {
    client: Arc<Client>,
    policy_key: Option<NonZeroU32>,
    hierarchy: RwLock<Hierarchy>,
    folder_sync: Mutex<()>,
    collections: Mutex<BTreeMap<String, Arc<Mutex<CollectionState>>>>,
}

#[derive(Default)]
struct CollectionState {
    pending: Option<(String, MailboxDelta)>,
    invalidated: Option<String>,
}

impl CollectionState {
    fn replay_or_acknowledge(&mut self, key: &str) -> Result<Option<MailboxDelta>> {
        if self.invalidated.as_deref() == Some(key) {
            return Err(EngineError::SyncReset);
        }
        let Some((request_key, delta)) = &self.pending else {
            return Ok(None);
        };
        if request_key == key {
            return Ok(Some(delta.clone()));
        }
        let SyncCursor::Plugin { opaque } = &delta.next_cursor else {
            unreachable!("ActiveSync always produces an opaque cursor");
        };
        if opaque != key.as_bytes() {
            return Err(protocol_error("stale ActiveSync collection cursor"));
        }
        self.pending = None;
        self.invalidated = None;
        Ok(None)
    }

    fn remember(&mut self, key: &str, delta: &MailboxDelta) {
        if matches!(&delta.next_cursor, SyncCursor::Plugin { opaque } if opaque != key.as_bytes()) {
            self.pending = Some((key.to_owned(), delta.clone()));
        }
    }
}

impl ActiveSyncBackend {
    pub(crate) fn new(
        client: Arc<Client>,
        policy_key: Option<NonZeroU32>,
        hierarchy: Hierarchy,
    ) -> Self {
        Self {
            client,
            policy_key,
            hierarchy: RwLock::new(hierarchy),
            folder_sync: Mutex::new(()),
            collections: Mutex::new(BTreeMap::new()),
        }
    }

    async fn command(&self, command: Command, body: &[u8]) -> Result<Vec<u8>> {
        self.client
            .command(command, self.policy_key, body)
            .await
            .map_err(transport_error)
    }

    async fn refresh_hierarchy(&self) -> Result<()> {
        let _sync = self.folder_sync.lock().await;
        let mut current = self
            .hierarchy
            .read()
            .unwrap_or_else(|e| e.into_inner())
            .clone();
        let mut request = current.next_request();
        let mut response = self.folder_sync_request(&request).await?;
        if response.status == 9 && request.sync_key != "0" {
            current = Hierarchy::initial();
            request = current.next_request();
            response = self.folder_sync_request(&request).await?;
        }
        let next = current
            .apply(&request, response)
            .map_err(|error| match error {
                hierarchy::Error::Rejected(9) => EngineError::SyncReset,
                error => protocol_error(error),
            })?;
        let mut collections = self.collections.lock().await;
        collections.retain(|id, state| {
            Arc::strong_count(state) > 1 || next.folders().any(|folder| folder.server_id == *id)
        });
        *self.hierarchy.write().unwrap_or_else(|e| e.into_inner()) = next;
        Ok(())
    }

    async fn folder_sync_request(
        &self,
        request: &folder_sync::Request,
    ) -> Result<folder_sync::Response> {
        let body = request.encode().map_err(protocol_error)?;
        let bytes = self.command(Command::FolderSync, &body).await?;
        folder_sync::Response::decode(&bytes, VERSION).map_err(protocol_error)
    }

    async fn sync_collection(&self, collection: &str, mut key: String) -> Result<MailboxDelta> {
        let mut changes = BTreeMap::new();
        let mut seen_keys = HashSet::from([key.clone()]);
        let mut hierarchy_refreshed = false;
        let mut more_expected = false;
        for _ in 0..MAX_SYNC_PAGES {
            let initialization = key == "0";
            let request = sync_request(collection, &key)
                .encode()
                .map_err(protocol_error)?;
            let bytes = self.command(Command::Sync, &request).await?;
            if bytes.is_empty() && !initialization {
                return finish_empty_page(collection, key, changes, more_expected);
            }
            let (status, record) = decode_sync_page(collection, &bytes)?;
            if status == Some(12) && !hierarchy_refreshed {
                self.refresh_hierarchy().await?;
                let hierarchy = self.hierarchy.read().unwrap_or_else(|e| e.into_inner());
                if !hierarchy
                    .folders()
                    .any(|folder| folder.server_id == collection)
                {
                    return Err(EngineError::MailboxNotFound(collection.to_owned()));
                }
                hierarchy_refreshed = true;
                continue;
            }
            match status {
                Some(1) => (),
                Some(3) if !initialization => return Err(EngineError::SyncReset),
                Some(status) => {
                    return Err(protocol_error(format!("Sync returned status {status}")));
                }
                None => return Err(protocol_error("Sync omitted the collection result")),
            }
            let Some(record) = record else {
                return Err(protocol_error("Sync omitted the collection result"));
            };
            validate_successful_page(&record, initialization)?;
            let continue_sync = initialization || record.more_available;
            let advances_key = key != record.sync_key;
            if (continue_sync || !record.changes.is_empty() || advances_key)
                && !seen_keys.insert(record.sync_key.clone())
            {
                return Err(protocol_error("Sync pagination reused a collection key"));
            }
            key.clone_from(&record.sync_key);
            apply_changes(&mut changes, &record.changes)?;
            if !continue_sync {
                return Ok(mailbox_delta(collection, key, changes));
            }
            more_expected = record.more_available;
        }
        Err(protocol_error("Sync exceeded the collection page limit"))
    }

    async fn fetch_message(&self, reference: MessageRef) -> Result<RawMessage> {
        let (collection, message) = message_coordinates(&reference)?;
        let body = wbxml::encode(&fetch_request(&collection, &message)).map_err(protocol_error)?;
        let bytes = self.command(Command::ItemOperations, &body).await?;
        decode_fetch(reference, &collection, &message, &bytes)
    }
}

#[async_trait]
impl AccountBackend for ActiveSyncBackend {
    fn uses_opaque_sync_cursor(&self) -> bool {
        true
    }

    async fn capabilities(&self) -> Result<BackendCaps> {
        let caps = self.client.options().await.map_err(transport_error)?;
        caps.negotiate(&[Profile {
            version: VERSION,
            required_commands: READ_COMMANDS,
        }])
        .ok_or_else(|| unsupported("16.1 FolderSync, Sync and ItemOperations"))?;
        Ok(BackendCaps {
            special_use: true,
            ..BackendCaps::default()
        })
    }

    async fn list_mailboxes(&self) -> Result<Vec<RawMailbox>> {
        self.refresh_hierarchy().await?;
        let hierarchy = self.hierarchy.read().unwrap_or_else(|e| e.into_inner());
        let folders: BTreeMap<_, _> = hierarchy
            .folders()
            .filter_map(|folder| {
                mailbox_role(folder.folder_type).map(|role| (&folder.server_id, (folder, role)))
            })
            .collect();
        Ok(folders
            .values()
            .map(|(folder, role)| RawMailbox {
                mailbox_ref: RawMailboxRef {
                    name: mailbox_key(&folder.server_id),
                    uidvalidity: 1,
                },
                role: *role,
                parent: folders
                    .contains_key(&folder.parent_id)
                    .then(|| mailbox_key(&folder.parent_id)),
                uidnext: 1,
                highestmodseq: 0,
                total: 0,
                unread: 0,
            })
            .collect())
    }

    fn decode_mailbox_name(&self, wire: &str) -> String {
        let Some(collection) = collection_id(wire) else {
            return wire.to_owned();
        };
        let hierarchy = self.hierarchy.read().unwrap_or_else(|e| e.into_inner());
        let name = hierarchy
            .folders()
            .find(|folder| folder.server_id == collection)
            .map(|folder| folder.display_name.clone());
        name.unwrap_or_else(|| wire.to_owned())
    }

    async fn sync_mailbox(
        &self,
        mailbox: &RawMailboxRef,
        cursor: &SyncCursor,
    ) -> Result<MailboxDelta> {
        let SyncCursor::Plugin { opaque } = cursor else {
            return Err(EngineError::SyncReset);
        };
        let key = if opaque.is_empty() {
            "0"
        } else {
            std::str::from_utf8(opaque).map_err(|_| EngineError::SyncReset)?
        };
        validate_identifier(key).map_err(|_| EngineError::SyncReset)?;
        let collection = collection_id(&mailbox.name)
            .ok_or_else(|| EngineError::MailboxNotFound(mailbox.name.clone()))?;
        let state = {
            let mut collections = self.collections.lock().await;
            let hierarchy = self.hierarchy.read().unwrap_or_else(|e| e.into_inner());
            if !hierarchy.folders().any(|folder| {
                folder.server_id == collection && mailbox_role(folder.folder_type).is_some()
            }) {
                return Err(EngineError::MailboxNotFound(mailbox.name.clone()));
            }
            collections.entry(collection.clone()).or_default().clone()
        };
        let mut state = state.lock().await;
        if let Some(delta) = state.replay_or_acknowledge(key)? {
            return Ok(delta);
        }
        let delta = match self.sync_collection(&collection, key.to_owned()).await {
            Err(EngineError::SyncReset) => {
                state.invalidated = Some(key.to_owned());
                return Err(EngineError::SyncReset);
            }
            result => result?,
        };
        state.remember(key, &delta);
        Ok(delta)
    }

    async fn fetch_raw(&self, references: &[MessageRef]) -> Result<Vec<RawMessage>> {
        stream::iter(references.to_vec())
            .map(|reference| async move { self.fetch_message(reference).await })
            .buffered(4)
            .try_collect()
            .await
    }

    async fn store_flags(&self, _: &[MessageRef], _: &[Flag], _: &[Flag]) -> Result<()> {
        Err(unsupported("changing message flags"))
    }

    async fn move_messages(&self, _: &[MessageRef], _: &RawMailboxRef) -> Result<MoveOutcome> {
        Err(unsupported("moving messages"))
    }

    async fn append(&self, _: &RawMailboxRef, _: &[u8], _: &[Flag]) -> Result<MessageRef> {
        Err(unsupported("appending messages"))
    }

    async fn append_draft(
        &self,
        _: &RawMailboxRef,
        _: &[u8],
        _: &[Flag],
        _: &str,
    ) -> std::result::Result<MessageRef, DraftAppendError> {
        Err(DraftAppendError::Refused)
    }

    async fn watch(&self, _: ChangeSink) -> Result<WatchHandle> {
        Err(unsupported("push notifications"))
    }
}

fn sync_request(collection: &str, key: &str) -> sync::Request {
    let active = key != "0";
    sync::Request {
        collections: vec![CollectionRequest {
            sync_key: key.to_owned(),
            collection_id: collection.to_owned(),
            supported: None,
            deletes_as_moves: None,
            get_changes: active.then_some(true),
            window_size: active.then_some(SYNC_WINDOW),
            conversation_mode: None,
            options: if active {
                vec![vec![text(AIRSYNC, 0x18, "0")]]
            } else {
                Vec::new()
            },
            commands: Vec::new(),
        }],
        wait_minutes: None,
        heartbeat_seconds: None,
        window_size: None,
        partial: false,
    }
}

fn decode_sync_page(
    collection: &str,
    bytes: &[u8],
) -> Result<(Option<u16>, Option<sync::CollectionResponse>)> {
    let response = sync::Response::decode(bytes).map_err(protocol_error)?;
    let mut records = response.collections.into_iter();
    let record = records.next();
    if records.next().is_some()
        || record
            .as_ref()
            .is_some_and(|record| record.collection_id != collection)
    {
        return Err(protocol_error("Sync returned unexpected collection data"));
    }
    let status = response
        .status
        .filter(|&status| status != 1)
        .or_else(|| record.as_ref().map(|record| record.status));
    Ok((status, record))
}

fn validate_successful_page(record: &sync::CollectionResponse, initialization: bool) -> Result<()> {
    if !record.responses.is_empty() || record.sync_key == "0" {
        return Err(protocol_error("Sync returned unexpected collection data"));
    }
    if initialization && (!record.changes.is_empty() || record.more_available) {
        return Err(protocol_error(
            "Sync returned changes during collection initialization",
        ));
    }
    if record.changes.len() > SYNC_WINDOW as usize {
        return Err(protocol_error(
            "Sync exceeded the requested collection window",
        ));
    }
    Ok(())
}

fn apply_changes(changes: &mut BTreeMap<String, bool>, page: &[ServerChange]) -> Result<()> {
    for change in page {
        let (id, class, present) = match change {
            ServerChange::Add {
                server_id, class, ..
            }
            | ServerChange::Change {
                server_id, class, ..
            } => (server_id, class.as_deref(), true),
            ServerChange::Delete { server_id, class } => (server_id, class.as_deref(), false),
            ServerChange::SoftDelete { server_id } => (server_id, None, false),
        };
        if class.is_none_or(|class| class == "Email") {
            validate_identifier(id)?;
            changes.insert(id.to_string(), present);
        }
    }
    Ok(())
}

fn mailbox_delta(collection: &str, key: String, changes: BTreeMap<String, bool>) -> MailboxDelta {
    let mut added = Vec::new();
    let mut removed = Vec::new();
    for (message, present) in changes {
        let raw =
            serde_json::to_string(&(collection, message)).expect("serializing strings succeeds");
        let reference = MessageRef::Plugin { raw };
        if present {
            added.push(reference);
        } else {
            removed.push(reference);
        }
    }
    MailboxDelta {
        added,
        removed,
        flag_changes: Vec::new(),
        next_cursor: SyncCursor::Plugin {
            opaque: key.into_bytes(),
        },
    }
}

fn finish_empty_page(
    collection: &str,
    key: String,
    changes: BTreeMap<String, bool>,
    more_expected: bool,
) -> Result<MailboxDelta> {
    if more_expected {
        return Err(protocol_error(
            "Sync omitted the remaining collection pages",
        ));
    }
    Ok(mailbox_delta(collection, key, changes))
}

fn mailbox_role(folder_type: u8) -> Option<MailboxRole> {
    match folder_type {
        2 => Some(MailboxRole::Inbox),
        3 => Some(MailboxRole::Drafts),
        4 => Some(MailboxRole::Trash),
        5 => Some(MailboxRole::Sent),
        6 | 12 => Some(MailboxRole::None),
        _ => None,
    }
}

// JMAP's tree presentation interprets dots and slashes in stored names.
// Encode the upstream ID so its spelling is opaque to that presentation.
fn mailbox_key(collection: &str) -> String {
    format!("eas-{}", URL_SAFE_NO_PAD.encode(collection))
}

fn collection_id(mailbox_key: &str) -> Option<String> {
    let encoded = mailbox_key.strip_prefix("eas-")?;
    // At most 64 Unicode scalars, each using up to four UTF-8 bytes.
    if encoded.len() > 342 {
        return None;
    }
    let decoded = String::from_utf8(URL_SAFE_NO_PAD.decode(encoded).ok()?).ok()?;
    validate_identifier(&decoded).ok()?;
    Some(decoded)
}

fn message_coordinates(reference: &MessageRef) -> Result<(String, String)> {
    let MessageRef::Plugin { raw } = reference else {
        return Err(protocol_error("invalid ActiveSync message reference"));
    };
    let (collection, message): (String, String) = serde_json::from_str(raw)
        .map_err(|_| protocol_error("invalid ActiveSync message reference"))?;
    validate_identifier(&collection)?;
    validate_identifier(&message)?;
    Ok((collection, message))
}

fn validate_identifier(value: &str) -> Result<()> {
    if value.is_empty() || value.contains('\0') || value.chars().count() > 64 {
        return Err(protocol_error("invalid ActiveSync identifier"));
    }
    Ok(())
}

fn fetch_request(collection: &str, message: &str) -> Element {
    elements(
        ITEM_OPERATIONS,
        0x05,
        [elements(
            ITEM_OPERATIONS,
            0x06,
            [
                text(ITEM_OPERATIONS, 0x07, "Mailbox"),
                text(AIRSYNC, 0x12, collection),
                text(AIRSYNC, 0x0d, message),
                elements(
                    ITEM_OPERATIONS,
                    0x08,
                    [
                        elements(
                            AIRSYNC_BASE,
                            0x05,
                            [text(AIRSYNC_BASE, 0x06, "4"), text(AIRSYNC_BASE, 0x08, "1")],
                        ),
                        text(AIRSYNC, 0x22, "2"),
                    ],
                ),
            ],
        )],
    )
}

fn decode_fetch(
    reference: MessageRef,
    collection: &str,
    message: &str,
    bytes: &[u8],
) -> Result<RawMessage> {
    let tree = wbxml::decode(bytes).map_err(protocol_error)?;
    if (tree.page, tree.tag) != (ITEM_OPERATIONS, 0x05) {
        return Err(protocol_error("expected an ItemOperations response"));
    }
    check_fetch_status(&tree, false)?;
    let response = required_field(&tree, ITEM_OPERATIONS, 0x0e)?;
    let fetch = required_field(response, ITEM_OPERATIONS, 0x06)?;
    check_fetch_status(fetch, true)?;
    if required_field(fetch, AIRSYNC, 0x12)?.text() != Some(collection)
        || required_field(fetch, AIRSYNC, 0x0d)?.text() != Some(message)
        || field(fetch, AIRSYNC, 0x10)?.is_some_and(|class| class.text() != Some("Email"))
    {
        return Err(protocol_error(
            "ItemOperations returned a different message",
        ));
    }
    let properties = required_field(fetch, ITEM_OPERATIONS, 0x0b)?;
    let body = field(properties, AIRSYNC_BASE, 0x0a)?
        .ok_or_else(|| unsupported("retrieving full MIME via ItemOperations"))?;
    if required_field(body, AIRSYNC_BASE, 0x06)?.text() != Some("4") {
        return Err(unsupported("retrieving full MIME via ItemOperations"));
    }
    if let Some(truncated) = field(body, AIRSYNC_BASE, 0x0d)? {
        match truncated.text() {
            Some("0") => (),
            Some("1") => return Err(protocol_error(MESSAGE_TOO_LARGE)),
            _ => return Err(protocol_error("invalid ItemOperations truncation flag")),
        }
    }
    let data = field(body, AIRSYNC_BASE, 0x0b)?
        .ok_or_else(|| unsupported("retrieving full MIME via ItemOperations"))?;
    let raw = match data.content.as_slice() {
        [Content::Opaque(bytes)] if !bytes.is_empty() => bytes.clone(),
        [Content::Text(text)] if !text.is_empty() => text.as_bytes().to_vec(),
        _ => return Err(protocol_error("ItemOperations omitted MIME data")),
    };
    let mut flags = Vec::new();
    if flag_value(properties, EMAIL, 0x15)? {
        flags.push(Flag::Seen);
    }
    if flag_value(properties, EMAIL2, 0x15)? {
        flags.push(Flag::Draft);
    }
    if let Some(flag) = field(properties, EMAIL, 0x3a)? {
        let status = field(flag, EMAIL, 0x3b)?;
        if status.is_some_and(|status| status.text() == Some("2")) {
            flags.push(Flag::Flagged);
        }
    }
    let internaldate = field(properties, EMAIL, 0x0f)?
        .and_then(Element::text)
        .filter(|value| chrono::DateTime::parse_from_rfc3339(value).is_ok())
        .map(str::to_owned);
    Ok(RawMessage {
        message_ref: reference,
        raw,
        flags,
        internaldate,
    })
}

fn check_fetch_status(node: &Element, item: bool) -> Result<()> {
    let status = required_field(node, ITEM_OPERATIONS, 0x0d)?
        .text()
        .and_then(|value| value.parse::<u16>().ok());
    match status {
        Some(1) => Ok(()),
        // ItemOperations status 11 applies to an item. The common status
        // 122 can also report a size refusal when fetching MIME containing
        // an attachment. The engine can retry each item and skip only the
        // ones that receive a size refusal individually.
        Some(11) if item => Err(protocol_error(MESSAGE_TOO_LARGE)),
        Some(122) => Err(protocol_error(MESSAGE_TOO_LARGE)),
        Some(status) => Err(protocol_error(format!(
            "ItemOperations returned status {status}"
        ))),
        None => Err(protocol_error("invalid ItemOperations status")),
    }
}

fn flag_value(node: &Element, page: u8, tag: u8) -> Result<bool> {
    match field(node, page, tag)?.map(Element::text) {
        Some(Some("1")) => Ok(true),
        None | Some(Some("0")) => Ok(false),
        _ => Err(protocol_error("invalid ItemOperations message flag")),
    }
}

fn required_field(node: &Element, page: u8, tag: u8) -> Result<&Element> {
    field(node, page, tag)?.ok_or_else(|| protocol_error("missing ItemOperations field"))
}

fn field(node: &Element, page: u8, tag: u8) -> Result<Option<&Element>> {
    let mut fields = node.content.iter().filter_map(|value| match value {
        Content::Element(child) if (child.page, child.tag) == (page, tag) => Some(child),
        _ => None,
    });
    let first = fields.next();
    if fields.next().is_some() {
        return Err(protocol_error("duplicate ItemOperations field"));
    }
    Ok(first)
}

fn elements<const N: usize>(page: u8, tag: u8, children: [Element; N]) -> Element {
    Element::new(
        page,
        tag,
        children.into_iter().map(Content::Element).collect(),
    )
}

fn text(page: u8, tag: u8, value: &str) -> Element {
    Element::new(page, tag, vec![Content::Text(value.to_owned())])
}

fn unsupported(feature: &str) -> EngineError {
    EngineError::Unsupported(format!("Exchange ActiveSync {feature}"))
}

fn protocol_error(error: impl std::fmt::Display) -> EngineError {
    EngineError::Protocol(error.to_string())
}

fn transport_error(error: TransportError) -> EngineError {
    match error {
        TransportError::Configuration => unsupported("client configuration"),
        TransportError::Unsupported => unsupported("16.1 mailbox reading"),
        TransportError::UnsupportedPolicy => unsupported("required device policy"),
        TransportError::Status(status) => {
            protocol_error(format!("ActiveSync returned status {status}"))
        }
        TransportError::Egress => EngineError::Transport("ActiveSync HTTPS request failed".into()),
        TransportError::Credentials | TransportError::Http(401 | 403) => {
            EngineError::Auth("ActiveSync authorization rejected".into())
        }
        TransportError::Http(449) => unsupported("device policy enrollment required by server"),
        TransportError::Http(status) => {
            EngineError::Transport(format!("ActiveSync returned HTTP {status}"))
        }
        TransportError::Protocol => protocol_error("invalid ActiveSync HTTPS response"),
        TransportError::TooLarge => protocol_error(MESSAGE_TOO_LARGE),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mailbox_keys_preserve_opaque_collection_ids_through_path_presentation() {
        let native_id = "server.folder/子 ";
        let key = mailbox_key(native_id);
        assert!(!key.contains(['.', '/', ' ']));
        assert_eq!(collection_id(&key).as_deref(), Some(native_id));
        assert_eq!(collection_id("Inbox"), None);
    }

    #[test]
    fn empty_sync_response_keeps_unrelated_mail_and_rejects_an_incomplete_baseline() {
        let delta = finish_empty_page("5", "key-1".into(), BTreeMap::new(), false).unwrap();
        assert!(delta.added.is_empty());
        assert!(delta.removed.is_empty());
        assert_eq!(
            delta.next_cursor,
            SyncCursor::Plugin {
                opaque: b"key-1".to_vec()
            }
        );

        let partial = BTreeMap::from([("only-the-first-page".into(), true)]);
        assert!(finish_empty_page("5", "key-1".into(), partial, true).is_err());
    }

    #[test]
    fn retry_reuses_the_uncommitted_delta_until_the_new_key_arrives() {
        let delta = mailbox_delta("5", "key-2".into(), BTreeMap::from([("5:1".into(), true)]));
        let mut state = CollectionState::default();
        state.remember("key-1", &delta);
        assert_eq!(state.replay_or_acknowledge("key-1").unwrap(), Some(delta));
        assert!(state.replay_or_acknowledge("key-0").is_err());
        assert_eq!(state.replay_or_acknowledge("key-2").unwrap(), None);
        assert!(state.pending.is_none());
    }

    #[test]
    fn a_failed_baseline_ingest_can_replay_after_the_original_key_is_rejected() {
        let delta = mailbox_delta("5", "replacement".into(), BTreeMap::new());
        let mut state = CollectionState {
            pending: None,
            invalidated: Some("expired".into()),
        };
        state.remember("0", &delta);
        assert!(matches!(
            state.replay_or_acknowledge("expired"),
            Err(EngineError::SyncReset)
        ));
        assert_eq!(state.replay_or_acknowledge("0").unwrap(), Some(delta));
        assert_eq!(state.replay_or_acknowledge("replacement").unwrap(), None);
        assert_eq!(state.replay_or_acknowledge("expired").unwrap(), None);
    }

    #[test]
    fn initialization_accepts_only_the_requested_collection_and_waits_for_membership() {
        let record = sync::CollectionResponse {
            sync_key: "key-1".into(),
            collection_id: "5".into(),
            status: 1,
            more_available: false,
            changes: Vec::new(),
            responses: Vec::new(),
        };
        let bytes = sync::Response {
            status: None,
            limit: None,
            collections: vec![record.clone()],
        }
        .encode()
        .unwrap();
        let (status, received) = decode_sync_page("5", &bytes).unwrap();
        assert_eq!(status, Some(1));
        assert_eq!(received.as_ref(), Some(&record));
        assert!(validate_successful_page(&received.unwrap(), true).is_ok());
        assert!(decode_sync_page("different-collection", &bytes).is_err());
        assert!(
            validate_successful_page(
                &sync::CollectionResponse {
                    more_available: true,
                    ..record
                },
                true
            )
            .is_err()
        );
        assert!(sync_request("5", "0").collections[0].get_changes.is_none());
        assert_eq!(
            sync_request("5", "key-1").collections[0].get_changes,
            Some(true)
        );
    }

    #[test]
    fn sync_accepts_the_requested_window_but_rejects_extra_records() {
        let change = |id: u32| ServerChange::SoftDelete {
            server_id: format!("5:{id}"),
        };
        let mut page = sync::CollectionResponse {
            collection_id: "5".into(),
            sync_key: "next".into(),
            status: 1,
            more_available: true,
            changes: (0..SYNC_WINDOW).map(change).collect(),
            responses: Vec::new(),
        };
        assert_eq!(
            sync_request("5", "current").collections[0].window_size,
            Some(SYNC_WINDOW)
        );
        assert!(validate_successful_page(&page, false).is_ok());
        page.changes.push(change(SYNC_WINDOW));
        assert!(validate_successful_page(&page, false).is_err());
    }

    #[test]
    fn mime_fetch_request_matches_documented_tokens_and_body_preference() {
        // Manually transcribed WBXML for one mailbox fetch with MIME type 4.
        const EXPECTED: &[u8] = &[
            0x03, 0x01, 0x6a, 0x00, 0x00, 0x14, 0x45, 0x46, 0x47, 0x03, b'M', b'a', b'i', b'l',
            b'b', b'o', b'x', 0x00, 0x01, 0x00, 0x00, 0x52, 0x03, b'5', 0x00, 0x01, 0x4d, 0x03,
            b'5', b':', b'1', 0x00, 0x01, 0x00, 0x14, 0x48, 0x00, 0x11, 0x45, 0x46, 0x03, b'4',
            0x00, 0x01, 0x48, 0x03, b'1', 0x00, 0x01, 0x01, 0x00, 0x00, 0x62, 0x03, b'2', 0x00,
            0x01, 0x01, 0x01, 0x01,
        ];
        assert_eq!(wbxml::encode(&fetch_request("5", "5:1")).unwrap(), EXPECTED);
    }

    fn fetch_reply(kind: &str, truncated: &str, mime: &[u8]) -> Vec<u8> {
        wbxml::encode(&elements(
            ITEM_OPERATIONS,
            0x05,
            [
                text(ITEM_OPERATIONS, 0x0d, "1"),
                elements(
                    ITEM_OPERATIONS,
                    0x0e,
                    [elements(
                        ITEM_OPERATIONS,
                        0x06,
                        [
                            text(ITEM_OPERATIONS, 0x0d, "1"),
                            text(AIRSYNC, 0x12, "5"),
                            text(AIRSYNC, 0x0d, "5:1"),
                            elements(
                                ITEM_OPERATIONS,
                                0x0b,
                                [
                                    text(EMAIL, 0x15, "1"),
                                    text(EMAIL, 0x0f, "2024-12-03T11:04:01Z"),
                                    elements(
                                        AIRSYNC_BASE,
                                        0x0a,
                                        [
                                            text(AIRSYNC_BASE, 0x06, kind),
                                            text(AIRSYNC_BASE, 0x0d, truncated),
                                            Element::new(
                                                AIRSYNC_BASE,
                                                0x0b,
                                                vec![Content::Opaque(mime.to_vec())],
                                            ),
                                        ],
                                    ),
                                ],
                            ),
                        ],
                    )],
                ),
            ],
        ))
        .unwrap()
    }

    #[test]
    fn fetch_returns_original_mime_bytes_and_refuses_partial_or_mismatched_results() {
        let delta = mailbox_delta("5", "key".into(), BTreeMap::from([("5:1".into(), true)]));
        let reference = &delta.added[0];
        let mime = b"Subject: example\r\nContent-Transfer-Encoding: binary\r\n\r\n\x00\xff";
        let bytes = fetch_reply("4", "0", mime);
        let message = decode_fetch(reference.clone(), "5", "5:1", &bytes).unwrap();
        assert_eq!(&message.message_ref, reference);
        assert_eq!(message.raw, mime);
        assert_eq!(message.flags, vec![Flag::Seen]);
        assert_eq!(
            message.internaldate.as_deref(),
            Some("2024-12-03T11:04:01Z")
        );
        assert!(decode_fetch(reference.clone(), "5", "5:2", &bytes).is_err());
        assert!(decode_fetch(reference.clone(), "5", "5:1", &fetch_reply("2", "0", mime)).is_err());
        assert!(matches!(
            decode_fetch(reference.clone(), "5", "5:1", &fetch_reply("4", "1", mime)),
            Err(EngineError::Protocol(error)) if error == MESSAGE_TOO_LARGE
        ));
    }

    #[test]
    fn fetch_classifies_explicit_size_refusals_without_skipping_other_failures() {
        let reference = MessageRef::Plugin {
            raw: r#"["5","5:1"]"#.into(),
        };
        let item_status = |status| {
            wbxml::encode(&elements(
                ITEM_OPERATIONS,
                0x05,
                [
                    text(ITEM_OPERATIONS, 0x0d, "1"),
                    elements(
                        ITEM_OPERATIONS,
                        0x0e,
                        [elements(
                            ITEM_OPERATIONS,
                            0x06,
                            [text(ITEM_OPERATIONS, 0x0d, status)],
                        )],
                    ),
                ],
            ))
            .unwrap()
        };
        let global_status = |status| {
            wbxml::encode(&elements(
                ITEM_OPERATIONS,
                0x05,
                [text(ITEM_OPERATIONS, 0x0d, status)],
            ))
            .unwrap()
        };
        for bytes in [item_status("11"), item_status("122"), global_status("122")] {
            assert!(matches!(
                decode_fetch(reference.clone(), "5", "5:1", &bytes),
                Err(EngineError::Protocol(error)) if error == MESSAGE_TOO_LARGE
            ));
        }
        for bytes in [
            item_status("14"),
            item_status("8"),
            global_status("11"),
            global_status("3"),
        ] {
            assert!(matches!(
                decode_fetch(reference.clone(), "5", "5:1", &bytes),
                Err(EngineError::Protocol(error)) if error != MESSAGE_TOO_LARGE
            ));
        }
    }
}
