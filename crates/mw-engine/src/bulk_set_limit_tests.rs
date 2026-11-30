//! t55: an Email/set within the advertised `maxObjectsInSet` is applied in
//! full, although one index publication admits at most `max_batch_documents`
//! documents. Updates and destroys publish or record repair work in chunks.
use super::*;
use crate::account::MailSubmitter;
use crate::backend::*;
use async_trait::async_trait;
use mw_store::{
    AccountKind, Credentials, MailboxUpsert, MessageUpsert, NewAccount, ServerKey, Store,
};
use std::sync::{
    Arc,
    atomic::{AtomicU32, AtomicUsize, Ordering},
};

#[derive(Default)]
struct Remote {
    next_uid: AtomicU32,
    expunged: AtomicUsize,
    mailboxes: std::sync::Mutex<Vec<RawMailbox>>,
    delta: std::sync::Mutex<Option<MailboxDelta>>,
}
#[async_trait]
impl AccountBackend for Remote {
    async fn capabilities(&self) -> Result<BackendCaps> {
        Ok(BackendCaps {
            uidplus: true,
            r#move: true,
            ..BackendCaps::default()
        })
    }
    async fn list_mailboxes(&self) -> Result<Vec<RawMailbox>> {
        Ok(self.mailboxes.lock().unwrap().clone())
    }
    async fn sync_mailbox(&self, _: &RawMailboxRef, c: &SyncCursor) -> Result<MailboxDelta> {
        if let Some(delta) = self.delta.lock().unwrap().take() {
            return Ok(delta);
        }
        Ok(MailboxDelta {
            added: vec![],
            flag_changes: vec![],
            removed: vec![],
            next_cursor: c.clone(),
        })
    }
    async fn fetch_raw(&self, refs: &[MessageRef]) -> Result<Vec<RawMessage>> {
        Ok(refs.iter().map(|message_ref| RawMessage {
            message_ref: message_ref.clone(),
            raw: b"From: upstream@fixture.invalid\r\nSubject: Catch-up arrival\r\nMessage-ID: <catchup@fixture.invalid>\r\n\r\nnew catch-up message".to_vec(),
            flags: Vec::new(),
            internaldate: None,
        }).collect())
    }
    async fn store_flags(&self, _: &[MessageRef], _: &[Flag], _: &[Flag]) -> Result<()> {
        Ok(())
    }
    async fn move_messages(&self, refs: &[MessageRef], _: &RawMailboxRef) -> Result<MoveOutcome> {
        let first = self.next_uid.fetch_add(refs.len() as u32, Ordering::SeqCst) + 1_000_000;
        Ok(MoveOutcome::Uidplus {
            uidvalidity: 1,
            uids: (0..refs.len() as u32).map(|i| first + i).collect(),
        })
    }
    async fn append(&self, _: &RawMailboxRef, _: &[u8], _: &[Flag]) -> Result<MessageRef> {
        Err(EngineError::Unsupported("fixture".into()))
    }
    async fn expunge_messages(&self, refs: &[MessageRef]) -> Result<()> {
        self.expunged.fetch_add(refs.len(), Ordering::SeqCst);
        Ok(())
    }
    async fn watch(&self, _: ChangeSink) -> Result<WatchHandle> {
        Err(EngineError::Unsupported("fixture".into()))
    }
}
struct NoSend;
#[async_trait]
impl MailSubmitter for NoSend {
    async fn submit(&self, _: mw_smtp::Outgoing) -> Result<mw_smtp::SubmissionResult> {
        panic!("not sending")
    }
}

struct Fixture {
    engine: Engine,
    remote: Arc<Remote>,
    account: String,
    archive: String,
    ids: Vec<String>,
}

async fn fixture(messages: usize, options: Option<crate::PublicationOptions>) -> Fixture {
    let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
    fixture_on(store, messages, options).await
}

async fn fixture_on(store: Store, messages: usize, options: Option<crate::PublicationOptions>) -> Fixture {
    let account = store
        .create_account(
            &NewAccount {
                kind: AccountKind::Imap,
                host: "fixture.invalid",
                port: 993,
                tls: "implicit",
                username: "owner@fixture.invalid",
                sync_policy_json: "{}",
            },
            &Credentials {
                username: "owner@fixture.invalid".into(),
                password: "fixture-only".into(),
            },
        )
        .await
        .unwrap();
    let mut boxes = vec![];
    for (name, role) in [("INBOX", "inbox"), ("Archive", "archive")] {
        boxes.push(
            store
                .upsert_mailbox(&MailboxUpsert {
                    account_id: &account,
                    name,
                    role: Some(role),
                    uidvalidity: 1,
                    uidnext: messages as u32 + 1,
                    highestmodseq: 0,
                    total: 0,
                    unread: 0,
                    parent_id: None,
                })
                .await
                .unwrap(),
        );
    }
    let mut ids = Vec::with_capacity(messages);
    for uid in 1..=messages as u32 {
        let message_id = format!("<bulk-{uid}@fixture.invalid>");
        ids.push(
            store
                .upsert_message(&MessageUpsert {
                    account_id: &account,
                    mailbox_id: &boxes[0],
                    uid,
                    uidvalidity: 1,
                    message_id: Some(&message_id),
                    thread_id: None,
                    internaldate: None,
                    size: 10,
                    flags_json: "[]",
                    envelope: Some(b"{}"),
                    blob_ref: None,
                })
                .await
                .unwrap(),
        );
    }
    let engine = match options {
        Some(options) => Engine::new_with_publication_options(store, options).unwrap(),
        None => Engine::new(store),
    };
    // The index holds the messages, as after a sync.
    let docs: Vec<mw_search::IndexDoc> = ids
        .iter()
        .map(|id| mw_search::IndexDoc {
            stable_id: id.clone(),
            account_id: account.clone(),
            mailbox_id: boxes[0].clone(),
            ..Default::default()
        })
        .collect();
    engine.search().upsert_batch(&docs).unwrap();
    let remote = Arc::new(Remote::default());
    engine.register_backend(
        account.clone(),
        AccountRuntime::new(remote.clone(), Arc::new(NoSend), "owner@fixture.invalid"),
    );
    Fixture {
        engine,
        remote,
        account,
        archive: boxes.remove(1),
        ids,
    }
}

impl Fixture {
    async fn set(&self, args: Value) -> Value {
        let runtime = self.engine.runtime(&self.account).unwrap();
        self.engine
            .email_set(&self.account, &runtime, &args, &mut HashMap::new())
            .await
    }
    fn update_all(&self, patch: Value) -> Value {
        let update: Map<String, Value> = self.ids.iter().map(|id| (id.clone(), patch.clone())).collect();
        json!({ "update": update })
    }
    /// `$flagged` messages as Email/query counts them (from SQL since t50hp-e31/e32).
    async fn flagged_in_index(&self) -> u64 {
        let query = self
            .engine
            .handle_jmap(
                &self.account,
                &json!({ "using": ["urn:ietf:params:jmap:core", "urn:ietf:params:jmap:mail"], "methodCalls": [
                    ["Email/query", { "accountId": self.account, "filter": { "hasKeyword": "$flagged" }, "calculateTotal": true }, "q"]
                ]}),
            )
            .await;
        query["methodResponses"][0][1]["total"].as_u64().unwrap_or_else(|| panic!("{query}"))
    }
    async fn flagged(&self) -> usize {
        let mut n = 0;
        for id in &self.ids {
            if let Ok(m) = self.engine.store().get_message(id).await
                && m.flags_json.contains("Flagged")
            {
                n += 1;
            }
        }
        n
    }
}

fn assert_all_updated(response: &Value, ids: &[String]) {
    assert!(response.get("type").is_none(), "method-level error: {}", response["type"]);
    assert!(response.get("notUpdated").is_none(), "notUpdated: {}", response["notUpdated"].as_object().map_or(0, Map::len));
    assert_eq!(response["updated"].as_object().unwrap().len(), ids.len());
}

/// The `maxObjectsInSet` the Session advertises. Every bulk test below sends
/// exactly this many ids, so raising the advertised limit without making each
/// Email/set path accept it fails these tests.
fn advertised_max_objects_in_set() -> usize {
    let session = session_json("account", "owner@fixture.invalid");
    let limit = session["capabilities"]["urn:ietf:params:jmap:core"]["maxObjectsInSet"]
        .as_u64()
        .expect("maxObjectsInSet is advertised") as usize;
    // The request-size check refuses above the same number.
    assert_eq!(limit, core::MAX_OBJECTS);
    limit
}

#[test]
fn the_advertised_limit_exceeds_one_index_publication_batch() {
    // The case this file exists for: one call may name more ids than one
    // publication admits, so Email/set must split.
    assert!(advertised_max_objects_in_set() > crate::PublicationOptions::default().max_batch_documents);
}

#[tokio::test]
async fn a_keywords_update_of_max_objects_ids_is_applied_in_full() {
    let f = fixture(advertised_max_objects_in_set(), None).await;
    let response = f.set(f.update_all(json!({ "keywords/$flagged": true }))).await;
    assert_all_updated(&response, &f.ids);
    assert_eq!(f.flagged().await, f.ids.len());
    assert_eq!(f.flagged_in_index().await, f.ids.len() as u64);
}

#[tokio::test]
async fn a_move_of_max_objects_ids_is_applied_in_full() {
    let f = fixture(advertised_max_objects_in_set(), None).await;
    let response = f.set(f.update_all(json!({ "mailboxIds": { f.archive.clone(): true } }))).await;
    assert_all_updated(&response, &f.ids);
    assert_eq!(f.engine.store().list_message_ids(&f.archive, 10_000, 0).await.unwrap().len(), f.ids.len());
}

#[tokio::test]
async fn a_destroy_of_max_objects_ids_is_applied_in_full() {
    let f = fixture(advertised_max_objects_in_set(), None).await;
    let response = f.set(json!({ "destroy": f.ids })).await;
    assert!(response.get("notDestroyed").is_none(), "notDestroyed: {}", response["notDestroyed"].as_object().map_or(0, Map::len));
    assert_eq!(response["destroyed"].as_array().unwrap().len(), f.ids.len());
    assert_eq!(f.remote.expunged.load(Ordering::SeqCst), f.ids.len());
}

/// Chunk boundaries with a small batch: 23 ids in batches of 5.
#[tokio::test]
async fn updates_and_destroys_split_at_the_configured_batch_size() {
    let options = crate::PublicationOptions { max_batch_documents: 5, ..Default::default() };
    let f = fixture(23, Some(options)).await;
    // Moves: the updates that publish to the index (flags do not since t50hp-e32).
    let to_archive = json!({ "mailboxIds": { f.archive.clone(): true } });
    let mut update: Map<String, Value> = Map::new();
    for id in &f.ids[..17] {
        update.insert(id.clone(), to_archive.clone());
    }
    update.insert("missing-id".into(), to_archive.clone());
    let response = f.set(json!({ "update": update, "destroy": f.ids[17..] })).await;
    assert!(response.get("type").is_none(), "{response}");
    assert_eq!(response["updated"].as_object().unwrap().len(), 17, "{response}");
    // (An unknown id is answered as before this change; not asserted here.)
    assert!(response["notUpdated"].get("missing-id").is_some(), "{response}");
    assert_eq!(response["notUpdated"].as_object().unwrap().len(), 1, "{response}");
    assert_eq!(response["destroyed"].as_array().unwrap().len(), 6, "{response}");
    assert_eq!(f.engine.store().list_message_ids(&f.archive, 10_000, 0).await.unwrap().len(), 17);
    // Every chunk reached the index, not only the first.
    for id in &f.ids[..17] {
        let doc = f.engine.search().fetch_doc(id).unwrap().unwrap_or_else(|| panic!("{id} left the index"));
        assert_eq!(doc.mailbox_id, f.archive, "{id}: its chunk was not published");
    }
}

#[tokio::test]
async fn moves_and_deletes_commit_while_index_repair_is_pending() {
    let options = crate::PublicationOptions { max_batch_documents: 4, ..Default::default() };
    assert_deferred_moves_and_deletes(fixture(10, Some(options)).await).await;
}

#[tokio::test]
async fn catch_up_commits_arrivals_and_removals_while_index_repair_is_pending() {
    let f = fixture(1, Some(Default::default())).await;
    let store = f.engine.store();
    let inbox = store.get_message(&f.ids[0]).await.unwrap().mailbox_id;
    let mailbox = RawMailboxRef { name: "INBOX".into(), uidvalidity: 1 };
    *f.remote.mailboxes.lock().unwrap() = vec![RawMailbox {
        mailbox_ref: mailbox.clone(), role: MailboxRole::Inbox, parent: None,
        uidnext: 3, highestmodseq: 0, total: 1, unread: 1,
    }];
    let reference = |uid| MessageRef::Imap { mailbox: mailbox.clone(), uidvalidity: 1, uid };
    *f.remote.delta.lock().unwrap() = Some(MailboxDelta {
        added: vec![reference(2)], flag_changes: vec![], removed: vec![reference(1)],
        next_cursor: SyncCursor::UidWindow { uidvalidity: 1, uidnext: 3 },
    });
    f.engine.index_publisher.begin_full_rebuild(true);
    f.engine.resync(&f.account).await.unwrap();
    let ids = store.list_message_ids(&inbox, 10, 0).await.unwrap();
    assert_eq!(ids.len(), 1);
    assert_ne!(ids[0], f.ids[0]);
    assert_eq!(store.get_message(&ids[0]).await.unwrap().uid, 2);
    assert!(store.load_cursor(&f.account, &inbox).await.unwrap().is_some());
    assert_eq!(store.index_journal_len().await.unwrap(), 2);
    assert!(f.engine.drain_index_publication().await);
    let reopened = Engine::with_search(store.clone(), f.engine.search_handle().clone());
    assert!(reopened.start_index_publication().await.unwrap().ready);
    assert!(reopened.search().fetch_doc(&ids[0]).unwrap().is_some());
    assert!(reopened.search().fetch_doc(&f.ids[0]).unwrap().is_none());
    assert_eq!(store.index_journal_len().await.unwrap(), 0);
}

#[tokio::test]
async fn saved_draft_discard_completes_while_index_repair_is_pending() {
    let f = fixture(0, Some(Default::default())).await;
    let store = f.engine.store();
    let mailbox = store.upsert_mailbox(&MailboxUpsert {
        account_id: &f.account, name: "Drafts", role: Some("drafts"), uidvalidity: 1,
        uidnext: 2, highestmodseq: 0, total: 1, unread: 0, parent_id: None,
    }).await.unwrap();
    let id = store.upsert_message(&MessageUpsert {
        account_id: &f.account, mailbox_id: &mailbox, uid: 1, uidvalidity: 1,
        message_id: Some("<reply-draft@fixture.invalid>"), thread_id: None, internaldate: None,
        size: 10, flags_json: r#"["Draft"]"#, envelope: Some(b"{}"), blob_ref: None,
    }).await.unwrap();
    f.engine.index_publisher.begin_full_rebuild(true);
    f.engine.cleanup_account_draft(&f.account, &id).await.unwrap();
    f.engine.cleanup_account_draft(&f.account, &id).await.unwrap();
    assert_eq!(f.remote.expunged.load(Ordering::SeqCst), 1);
    assert!(matches!(store.get_message(&id).await, Err(mw_store::StoreError::NotFound)));
    assert_eq!(store.index_journal_len().await.unwrap(), 1);
}

#[tokio::test]
#[ignore = "requires an isolated MW_TEST_PG database"]
async fn moves_and_deletes_commit_while_index_repair_is_pending_postgres() {
    let dsn = std::env::var("MW_TEST_PG").expect("isolated PostgreSQL fixture");
    let store = Store::open_postgres(&dsn, ServerKey::generate()).await.unwrap();
    let options = crate::PublicationOptions { max_batch_documents: 4, ..Default::default() };
    assert_deferred_moves_and_deletes(fixture_on(store, 10, Some(options)).await).await;
}

async fn assert_deferred_moves_and_deletes(f: Fixture) {
    f.engine.index_publisher.begin_full_rebuild(true);
    let (moved, deleted) = f.ids.split_at(6);
    let update: Map<String, Value> = moved.iter().map(|id| (
        id.clone(), json!({ "mailboxIds": { f.archive.clone(): true } })
    )).collect();
    let response = f.set(json!({ "update": update, "destroy": deleted })).await;
    assert_all_updated(&response, moved);
    assert_eq!(response["destroyed"], json!(deleted));
    assert!(response.get("notDestroyed").is_none(), "{response}");
    assert_eq!(f.remote.next_uid.load(Ordering::SeqCst) as usize, moved.len());
    assert_eq!(f.remote.expunged.load(Ordering::SeqCst), deleted.len());
    assert_eq!(f.engine.store().index_journal_len().await.unwrap(), f.ids.len() as u64);
    assert_eq!(f.engine.store().list_message_ids(&f.archive, 100, 0).await.unwrap().len(), moved.len());
    // Reopen over the existing projection, as a disk-backed process would.
    assert!(f.engine.drain_index_publication().await);
    let recovered = Engine::with_search(f.engine.store().clone(), f.engine.search_handle().clone());
    let startup = recovered.start_index_publication().await.unwrap();
    assert!(startup.ready, "{startup:?}");
    assert_eq!(f.engine.store().index_journal_len().await.unwrap(), 0);
    for id in moved {
        assert_eq!(recovered.search().fetch_doc(id).unwrap().unwrap().mailbox_id, f.archive);
    }
    for id in deleted {
        assert!(recovered.search().fetch_doc(id).unwrap().is_none());
    }
}
