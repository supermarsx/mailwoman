//! [`ImapBackend`] — the [`AccountBackend`] implementation over a live session.
//!
//! The struct owns one authenticated [`Session`] behind a mutex for the
//! request/response methods, plus the [`ImapConfig`] it dialled with so `watch`
//! can open an independent connection for its IDLE loop (IDLE monopolises a
//! connection, so it must not share the command connection).

use std::time::Duration;

use async_trait::async_trait;
use mw_engine::backend::{
    AccountBackend, AclEntry, BackendCaps, ChangeEvent, ChangeSink, DraftAppendError, EngineError,
    Flag, MailboxDelta, MessageRef, MetadataEntry, MoveOutcome, QuotaUsage, RawMailbox,
    RawMailboxRef, RawMessage, Result, SyncCursor, WatchHandle,
};
use mw_net::{Dialer, SharedDialer};
use tokio::sync::{MappedMutexGuard, Mutex, MutexGuard, watch};
use tokio::time::Instant;

use crate::session::{Credentials, SelectMode, Session};
use crate::transport::TlsMode;

/// Connection + auth parameters for one IMAP account.
#[derive(Debug, Clone)]
pub struct ImapConfig {
    pub host: String,
    pub port: u16,
    pub tls: TlsMode,
    pub credentials: Credentials,
    /// Mailbox the `watch` IDLE loop observes (defaults to `INBOX`).
    pub watch_mailbox: String,
}

impl ImapConfig {
    /// Build a config with sensible defaults (implicit TLS on 993, watch INBOX).
    pub fn new(host: impl Into<String>, credentials: Credentials) -> Self {
        ImapConfig {
            host: host.into(),
            port: 993,
            tls: TlsMode::Implicit,
            credentials,
            watch_mailbox: "INBOX".to_string(),
        }
    }

    /// Override the port.
    pub fn port(mut self, port: u16) -> Self {
        self.port = port;
        self
    }

    /// Override the TLS mode.
    pub fn tls(mut self, tls: TlsMode) -> Self {
        self.tls = tls;
        self
    }
}

/// IMAP implementation of the account-backend seam.
pub struct ImapBackend {
    config: ImapConfig,
    /// How connections reach the server (`None` = direct TCP). The `watch` IDLE
    /// loop dials through the same one.
    dialer: Option<SharedDialer>,
    tls_options: mw_net::TlsOptions,
    session: Mutex<CommandSession>,
    caps: BackendCaps,
    /// Names are UTF-8 on the wire (IMAP4rev2 or UTF8=ACCEPT enabled).
    utf8_names: bool,
    /// Written and cleared under the session lock. Reads can use known metadata
    /// without waiting for a message fetch or probing an otherwise idle socket.
    hierarchy: std::sync::Mutex<Hierarchy>,
}

#[derive(Default)]
struct Hierarchy {
    listed: Option<Option<char>>,
    root: Option<Option<char>>,
}

struct CommandSession {
    session: Session,
    last_used: Instant,
}

impl ImapBackend {
    /// Dial, authenticate, send `ID`, and enable the sync extensions.
    pub async fn connect(config: ImapConfig) -> Result<Self> {
        Self::connect_via(config, None).await
    }

    /// Like [`connect`](Self::connect), with every connection of this backend
    /// (the command connection and the `watch` IDLE connection) opened by
    /// `dialer` (`None` = direct TCP).
    pub async fn connect_via(config: ImapConfig, dialer: Option<SharedDialer>) -> Result<Self> {
        Self::connect_via_with_tls(config, dialer, mw_net::TlsOptions::default()).await
    }

    pub async fn connect_via_with_tls(
        config: ImapConfig,
        dialer: Option<SharedDialer>,
        tls_options: mw_net::TlsOptions,
    ) -> Result<Self> {
        Self::connect_via_with_tls_detailed(config, dialer, tls_options)
            .await
            .map_err(Into::into)
    }

    /// Preserve typed I/O failures for callers that distinguish sign-in timeouts
    /// from authentication failures before entering the engine's backend API.
    pub async fn connect_via_with_tls_detailed(
        config: ImapConfig,
        dialer: Option<SharedDialer>,
        tls_options: mw_net::TlsOptions,
    ) -> crate::ImapResult<Self> {
        let session = connect_session(&config, dialer.as_deref(), &tls_options).await?;
        let caps = session.backend_caps();
        let utf8_names = session.utf8_names();
        Ok(ImapBackend {
            config,
            dialer,
            tls_options,
            session: Mutex::new(CommandSession {
                session,
                last_used: Instant::now(),
            }),
            caps,
            utf8_names,
            hierarchy: std::sync::Mutex::default(),
        })
    }

    /// Reconnect only before sending the requested operation. In particular,
    /// APPEND/MOVE are never replayed after losing their acknowledgement.
    async fn ready_session(&self) -> Result<MappedMutexGuard<'_, Session>> {
        let mut state = self.session.lock().await;
        let mut reconnect = state.session.conn_mut().is_closed();
        if !reconnect && state.last_used.elapsed() >= Duration::from_secs(30) {
            let probe = tokio::time::timeout(
                Duration::from_secs(10),
                state.session.conn_mut().execute("NOOP"),
            )
            .await;
            reconnect =
                !matches!(probe, Ok(Ok(ref response)) if response.status == imap_proto::Status::Ok);
        }
        if reconnect {
            // A timed-out probe may leave a partial reply. Discard it even when
            // dialing the replacement fails, so the next call starts fresh too.
            state.session.conn_mut().close();
            // Keep the original proxy dialer and TLS/auth policy on every dial.
            let fresh =
                connect_session(&self.config, self.dialer.as_deref(), &self.tls_options).await?;
            if fresh.utf8_names() != self.utf8_names {
                return Err(EngineError::Protocol(
                    "IMAP mailbox encoding changed on reconnect".into(),
                ));
            }
            state.session = fresh;
            // A new connection may reach a different server behind the same
            // name: learn its delimiter again.
            *self
                .hierarchy
                .lock()
                .unwrap_or_else(std::sync::PoisonError::into_inner) = Hierarchy::default();
        }
        state.last_used = Instant::now();
        Ok(MutexGuard::map(state, |state| &mut state.session))
    }

    /// The capabilities negotiated at connect time.
    pub fn caps(&self) -> &BackendCaps {
        &self.caps
    }
}

async fn connect_session(
    config: &ImapConfig,
    dialer: Option<&dyn Dialer>,
    options: &mw_net::TlsOptions,
) -> crate::ImapResult<Session> {
    let mut session =
        Session::connect_via_with_tls(dialer, &config.host, config.port, config.tls, options)
            .await?;
    session.login(&config.credentials).await?;
    // ID + ENABLE are best-effort niceties; never fail the connect over them.
    let _ = session.send_id().await;
    session.enable_sync_extensions().await?;
    Ok(session)
}

#[async_trait]
impl AccountBackend for ImapBackend {
    fn supports_cached_body_refetch(&self) -> bool {
        true
    }
    async fn capabilities(&self) -> Result<BackendCaps> {
        Ok(self.caps.clone())
    }

    async fn list_mailboxes(&self) -> Result<Vec<RawMailbox>> {
        let mut session = self.ready_session().await?;
        let (mailboxes, delimiter) = session.list_mailboxes_with_delimiter().await?;
        self.hierarchy
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
            .listed = delimiter;
        Ok(mailboxes)
    }

    async fn sync_mailbox(
        &self,
        mbox: &RawMailboxRef,
        cursor: &SyncCursor,
    ) -> Result<MailboxDelta> {
        let mut session = self.ready_session().await?;
        Ok(session.sync_mailbox(mbox, cursor).await?)
    }

    async fn reconcile_mailbox(
        &self,
        mbox: &RawMailboxRef,
        cursor: &SyncCursor,
    ) -> Result<MailboxDelta> {
        let mut session = self.ready_session().await?;
        Ok(session.reconcile_mailbox(mbox, cursor).await?)
    }

    async fn fetch_raw(&self, refs: &[MessageRef]) -> Result<Vec<RawMessage>> {
        let groups = group_imap_refs(refs)?;
        let mut session = self.ready_session().await?;
        let mut out = Vec::new();
        for (mailbox, uids) in groups {
            out.extend(session.fetch_raw(&mailbox, &uids).await?);
        }
        Ok(out)
    }

    async fn message_sizes(&self, refs: &[MessageRef]) -> Result<Vec<Option<u64>>> {
        let groups = group_imap_refs(refs)?;
        let mut session = self.ready_session().await?;
        let mut sizes = std::collections::HashMap::new();
        for (mailbox, uids) in groups {
            for (uid, size) in session.fetch_sizes(&mailbox, &uids).await? {
                sizes.insert((mailbox.name.clone(), uid), size);
            }
        }
        Ok(refs
            .iter()
            .map(|r| match r {
                MessageRef::Imap { mailbox, uid, .. } => {
                    sizes.get(&(mailbox.name.clone(), *uid)).copied()
                }
                _ => None,
            })
            .collect())
    }

    fn max_message_bytes(&self) -> u64 {
        mw_net::upstream_timeouts().max_message
    }

    async fn store_flags(&self, refs: &[MessageRef], add: &[Flag], remove: &[Flag]) -> Result<()> {
        let groups = group_imap_refs(refs)?;
        let mut session = self.ready_session().await?;
        for (mailbox, uids) in groups {
            session.store_flags(&mailbox, &uids, add, remove).await?;
        }
        Ok(())
    }

    async fn move_messages(&self, refs: &[MessageRef], to: &RawMailboxRef) -> Result<MoveOutcome> {
        let groups = group_imap_refs(refs)?;
        let mut session = self.ready_session().await?;
        let mut merged: Option<MoveOutcome> = None;
        for (mailbox, uids) in groups {
            let outcome = session.move_messages(&mailbox, &uids, &to.name).await?;
            merged = Some(merge_outcomes(merged, outcome));
        }
        Ok(merged.unwrap_or(MoveOutcome::RederiveByMessageId))
    }

    async fn append(&self, mbox: &RawMailboxRef, raw: &[u8], flags: &[Flag]) -> Result<MessageRef> {
        let mut session = self.ready_session().await?;
        Ok(session.append(&mbox.name, raw, flags).await?)
    }

    fn supports_dated_import(&self) -> bool {
        true
    }

    async fn append_with_date(
        &self,
        mbox: &RawMailboxRef,
        raw: &[u8],
        flags: &[Flag],
        received_at: &str,
    ) -> Result<MessageRef> {
        let mut session = self.ready_session().await?;
        Ok(session
            .append_with_date(&mbox.name, raw, flags, received_at)
            .await?)
    }

    async fn append_draft(
        &self,
        mailbox: &RawMailboxRef,
        raw: &[u8],
        flags: &[Flag],
        received_at: &str,
    ) -> std::result::Result<MessageRef, DraftAppendError> {
        use crate::error::ImapError;

        let mut session = self
            .ready_session()
            .await
            .map_err(|_| DraftAppendError::Refused)?;
        session
            .append_with_date(&mailbox.name, raw, flags, received_at)
            .await
            .map_err(|error| match error {
                ImapError::No(_) | ImapError::Bad(_) | ImapError::Unsupported(_) => {
                    DraftAppendError::Refused
                }
                other => DraftAppendError::Uncertain(other.into()),
            })
    }

    async fn watch(&self, sink: ChangeSink) -> Result<WatchHandle> {
        let (stop_tx, stop_rx) = watch::channel(false);
        let config = self.config.clone();
        let dialer = self.dialer.clone();
        let tls_options = self.tls_options.clone();
        tokio::spawn(async move {
            watch_loop(config, dialer, tls_options, sink, stop_rx).await;
        });
        Ok(WatchHandle::new(stop_tx))
    }

    // --- ACL (RFC 4314) + METADATA (RFC 5464) --------------------------------
    // Delegate to the live session's client commands. The upstream IMAP server
    // is the enforcement point; `Unsupported` surfaces when it advertises no
    // ACL / METADATA capability (mapped from `ImapError::Unsupported`).

    async fn get_acl(&self, mbox: &RawMailboxRef) -> Result<Vec<AclEntry>> {
        let mut session = self.ready_session().await?;
        Ok(session.get_acl(&mbox.name).await?)
    }

    async fn set_acl(&self, mbox: &RawMailboxRef, identifier: &str, rights: &str) -> Result<()> {
        let mut session = self.ready_session().await?;
        session.set_acl(&mbox.name, identifier, rights).await?;
        Ok(())
    }

    async fn delete_acl(&self, mbox: &RawMailboxRef, identifier: &str) -> Result<()> {
        let mut session = self.ready_session().await?;
        session.delete_acl(&mbox.name, identifier).await?;
        Ok(())
    }

    async fn list_rights(&self, mbox: &RawMailboxRef, identifier: &str) -> Result<Vec<String>> {
        let mut session = self.ready_session().await?;
        Ok(session.list_rights(&mbox.name, identifier).await?)
    }

    async fn my_rights(&self, mbox: &RawMailboxRef) -> Result<String> {
        let mut session = self.ready_session().await?;
        Ok(session.my_rights(&mbox.name).await?)
    }

    async fn get_metadata(
        &self,
        mbox: Option<&RawMailboxRef>,
        entries: &[String],
    ) -> Result<Vec<MetadataEntry>> {
        // `None` = server-level: the empty mailbox name (RFC 5464).
        let name = mbox.map(|m| m.name.as_str()).unwrap_or("");
        let mut session = self.ready_session().await?;
        Ok(session.get_metadata(name, entries).await?)
    }

    async fn set_metadata(
        &self,
        mbox: Option<&RawMailboxRef>,
        entry: &str,
        value: Option<&str>,
    ) -> Result<()> {
        let name = mbox.map(|m| m.name.as_str()).unwrap_or("");
        let mut session = self.ready_session().await?;
        session.set_metadata(name, entry, value).await?;
        Ok(())
    }

    async fn quota(&self) -> Result<Vec<QuotaUsage>> {
        let mut session = self.ready_session().await?;
        Ok(session.get_quota_root("INBOX").await?)
    }

    // --- Folder management + permanent removal (26.20 t28-e17) ---------------

    fn manages_mailboxes(&self) -> bool {
        true
    }

    // Names are UTF-8 on the wire once IMAP4rev2 or UTF8=ACCEPT is enabled
    // (connect enables both whenever the server offers them), else modified
    // UTF-7. A folder cached under its modified UTF-7 spelling before then is
    // matched through `legacy_mailbox_spelling`, so it keeps its id.
    fn encode_mailbox_name(&self, name: &str) -> String {
        if self.utf8_names {
            name.to_string()
        } else {
            crate::utf7::encode(name)
        }
    }

    fn decode_mailbox_name(&self, wire: &str) -> String {
        crate::utf7::decode_lossless(wire, self.utf8_names)
    }

    fn legacy_mailbox_spelling(&self, wire: &str) -> Option<String> {
        if !self.utf8_names {
            return None;
        }
        let legacy = crate::utf7::encode(wire);
        (legacy != wire).then_some(legacy)
    }

    async fn hierarchy_delimiter(&self) -> Result<Option<char>> {
        if let Some(known) = self
            .hierarchy
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
            .root
        {
            return Ok(known);
        }
        let mut session = self.ready_session().await?;
        let found = session.hierarchy_delimiter().await?;
        // Still under the session lock: a reconnect cannot clear in between.
        self.hierarchy
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
            .root = Some(found);
        Ok(found)
    }

    fn cached_hierarchy_delimiter(&self) -> Option<Option<char>> {
        let hierarchy = self
            .hierarchy
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        hierarchy.root.or(hierarchy.listed)
    }

    async fn create_mailbox(&self, name: &str) -> Result<()> {
        let mut session = self.ready_session().await?;
        Ok(session.create_mailbox(name).await?)
    }

    async fn rename_mailbox(&self, from: &RawMailboxRef, to: &str) -> Result<()> {
        let mut session = self.ready_session().await?;
        Ok(session.rename_mailbox(&from.name, to).await?)
    }

    async fn delete_mailbox(&self, mbox: &RawMailboxRef) -> Result<()> {
        let mut session = self.ready_session().await?;
        Ok(session.delete_mailbox(&mbox.name).await?)
    }

    async fn subscribe(&self, mbox: &RawMailboxRef, subscribed: bool) -> Result<()> {
        let mut session = self.ready_session().await?;
        Ok(session.subscribe(&mbox.name, subscribed).await?)
    }

    async fn subscribed_mailboxes(&self) -> Result<Vec<String>> {
        let mut session = self.ready_session().await?;
        Ok(session.subscribed_mailboxes().await?)
    }

    async fn expunge_messages(&self, refs: &[MessageRef]) -> Result<()> {
        let groups = group_imap_refs(refs)?;
        let mut session = self.ready_session().await?;
        for (mailbox, uids) in groups {
            session.expunge(&mailbox, &uids).await?;
        }
        Ok(())
    }
}

/// Combine per-mailbox move outcomes: any re-derive taints the whole result;
/// otherwise concatenate the UIDPLUS destination UIDs.
fn merge_outcomes(acc: Option<MoveOutcome>, next: MoveOutcome) -> MoveOutcome {
    match (acc, next) {
        (None, o) => o,
        (Some(MoveOutcome::RederiveByMessageId), _) | (_, MoveOutcome::RederiveByMessageId) => {
            MoveOutcome::RederiveByMessageId
        }
        (
            Some(MoveOutcome::Uidplus {
                uidvalidity,
                mut uids,
            }),
            MoveOutcome::Uidplus { uids: mut more, .. },
        ) => {
            uids.append(&mut more);
            MoveOutcome::Uidplus { uidvalidity, uids }
        }
    }
}

/// Group message refs by their source mailbox, rejecting POP3 refs.
fn group_imap_refs(refs: &[MessageRef]) -> Result<Vec<(RawMailboxRef, Vec<u32>)>> {
    let mut groups: Vec<(RawMailboxRef, Vec<u32>)> = Vec::new();
    for r in refs {
        match r {
            MessageRef::Imap { mailbox, uid, .. } => {
                if let Some(g) = groups.iter_mut().find(|(m, _)| m == mailbox) {
                    g.1.push(*uid);
                } else {
                    groups.push((mailbox.clone(), vec![*uid]));
                }
            }
            MessageRef::Pop3 { .. } => {
                return Err(EngineError::Unsupported(
                    "POP3 message ref on IMAP backend".into(),
                ));
            }
            MessageRef::Plugin { .. } => {
                return Err(EngineError::Unsupported(
                    "plugin message ref on IMAP backend".into(),
                ));
            }
        }
    }
    Ok(groups)
}

/// The IDLE watch loop: on any mailbox activity emit `MailboxChanged`; renew the
/// IDLE before the 30-minute server limit; stop cleanly when signalled.
async fn watch_loop(
    config: ImapConfig,
    dialer: Option<SharedDialer>,
    tls_options: mw_net::TlsOptions,
    sink: ChangeSink,
    mut stop: watch::Receiver<bool>,
) {
    let mailbox = config.watch_mailbox.clone();
    let mut session = match connect_session(&config, dialer.as_deref(), &tls_options).await {
        Ok(s) => s,
        Err(_) => {
            let _ = sink.emit(ChangeEvent::Disconnected);
            return;
        }
    };
    if session.select(&mailbox, SelectMode::Plain).await.is_err() {
        let _ = sink.emit(ChangeEvent::Disconnected);
        return;
    }
    if !session.caps().has("IDLE") {
        // Keep this connection alive: ending the stream caused rapid reconnects,
        // not the polling promised by the old fallback comment.
        loop {
            if sink
                .emit(ChangeEvent::MailboxChanged {
                    mailbox: RawMailboxRef {
                        name: mailbox.clone(),
                        uidvalidity: 0,
                    },
                })
                .is_err()
            {
                return;
            }
            tokio::select! {
                _ = stop.changed() => { let _ = session.logout().await; return; }
                _ = tokio::time::sleep(Duration::from_secs(30)) => {}
            }
            match session
                .conn_mut()
                .execute("NOOP")
                .await
                .and_then(|response| response.ok())
            {
                Ok(_) => {}
                Err(_) => {
                    let _ = sink.emit(ChangeEvent::Disconnected);
                    return;
                }
            }
        }
    }

    loop {
        let (tag, updates) = match session.conn_mut().idle_start_with_updates().await {
            Ok(value) => value,
            Err(_) => {
                let _ = sink.emit(ChangeEvent::Disconnected);
                return;
            }
        };
        // A bounded catch-up also covers servers/proxies that silently miss IDLE updates.
        let renew = tokio::time::sleep(Duration::from_secs(60));
        tokio::pin!(renew);
        let mut activity = updates.iter().any(is_activity);
        let mut catch_up = false;
        let mut disconnected = false;

        while !activity {
            tokio::select! {
                _ = stop.changed() => {
                    let _ = session.conn_mut().idle_done(&tag).await;
                    let _ = session.logout().await;
                    return;
                }
                _ = &mut renew => { catch_up = true; break; },
                res = session.conn_mut().idle_next() => match res {
                    Ok(resp) => {
                        if is_activity(&resp) {
                            activity = true;
                            break;
                        }
                    }
                    Err(_) => {
                        disconnected = true;
                        break;
                    }
                }
            }
        }

        if disconnected {
            let _ = sink.emit(ChangeEvent::Disconnected);
            return;
        }
        match session
            .conn_mut()
            .idle_done(&tag)
            .await
            .and_then(|response| response.ok())
        {
            Ok(response) => activity |= response.untagged.iter().any(is_activity),
            Err(_) => {
                let _ = sink.emit(ChangeEvent::Disconnected);
                return;
            }
        }
        if activity || catch_up {
            let event = ChangeEvent::MailboxChanged {
                mailbox: RawMailboxRef {
                    name: mailbox.clone(),
                    uidvalidity: 0,
                },
            };
            if sink.emit(event).is_err() {
                return;
            }
        }
    }
}

fn is_activity(resp: &crate::connection::OwnedResponse) -> bool {
    use imap_proto::{MailboxDatum, Response};
    matches!(
        resp,
        Response::Expunge(_)
            | Response::Vanished { .. }
            | Response::Fetch(_, _)
            | Response::MailboxData(MailboxDatum::Exists(_))
            | Response::MailboxData(MailboxDatum::Recent(_))
    )
}
