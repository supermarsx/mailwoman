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
    fn manages_mailboxes(&self) -> bool {
        true
    }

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

async fn fixture_on(
    store: Store,
    messages: usize,
    options: Option<crate::PublicationOptions>,
) -> Fixture {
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
        let update: Map<String, Value> = self
            .ids
            .iter()
            .map(|id| (id.clone(), patch.clone()))
            .collect();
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
        query["methodResponses"][0][1]["total"]
            .as_u64()
            .unwrap_or_else(|| panic!("{query}"))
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
    assert!(
        response.get("type").is_none(),
        "method-level error: {}",
        response["type"]
    );
    assert!(
        response.get("notUpdated").is_none(),
        "notUpdated: {}",
        response["notUpdated"].as_object().map_or(0, Map::len)
    );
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
    assert!(
        advertised_max_objects_in_set() > crate::PublicationOptions::default().max_batch_documents
    );
}

#[tokio::test]
async fn a_keywords_update_of_max_objects_ids_is_applied_in_full() {
    let f = fixture(advertised_max_objects_in_set(), None).await;
    let response = f
        .set(f.update_all(json!({ "keywords/$flagged": true })))
        .await;
    assert_all_updated(&response, &f.ids);
    assert_eq!(f.flagged().await, f.ids.len());
    assert_eq!(f.flagged_in_index().await, f.ids.len() as u64);
}

#[tokio::test]
async fn a_move_of_max_objects_ids_is_applied_in_full() {
    let f = fixture(advertised_max_objects_in_set(), None).await;
    let response = f
        .set(f.update_all(json!({ "mailboxIds": { f.archive.clone(): true } })))
        .await;
    assert_all_updated(&response, &f.ids);
    assert_eq!(
        f.engine
            .store()
            .list_message_ids(&f.archive, 10_000, 0)
            .await
            .unwrap()
            .len(),
        f.ids.len()
    );
}

#[tokio::test]
async fn move_batch_keeps_sql_readbacks_and_journals_one_publication() {
    assert_move_batch_keeps_sql_readbacks_and_journals_one_publication(fixture(2, None).await)
        .await;
}

#[tokio::test]
#[ignore = "requires an isolated MW_TEST_PG database"]
async fn move_batch_keeps_sql_readbacks_and_journals_one_publication_postgres() {
    let dsn = std::env::var("MW_TEST_PG").expect("isolated PostgreSQL fixture");
    let store = Store::open_postgres(&dsn, ServerKey::generate())
        .await
        .unwrap();
    assert_move_batch_keeps_sql_readbacks_and_journals_one_publication(
        fixture_on(store, 2, None).await,
    )
    .await;
}

async fn assert_move_batch_keeps_sql_readbacks_and_journals_one_publication(f: Fixture) {
    let [first, second] = f.ids.as_slice() else {
        panic!("two fixture messages")
    };
    let inbox = f
        .engine
        .store()
        .get_message(first)
        .await
        .unwrap()
        .mailbox_id;
    let before = f.engine.index_publication_status();
    let calls = json!([
        ["Email/set", {"update": {first: {"mailboxIds": {f.archive.clone(): true}}}}, "move"],
        ["Email/get", {"ids":[first],"properties":["id","mailboxIds"]}, "moved"],
        ["Email/set", {"update": {
            first: {"mailboxIds": {inbox.clone(): true}}, second: {"mailboxIds": {f.archive.clone(): true}}
        }}, "restore-and-move"],
        ["Email/get", {"ids":[first,second],"properties":["id","mailboxIds"]}, "final"]
    ]);
    let mut with_search = calls.as_array().unwrap().clone();
    with_search.insert(
        1,
        json!(["Email/query", {"filter":{"text":"example"}}, "search"]),
    );
    assert!(batch_move_ids(&f.account, &with_search, 32).is_none());

    let entered = Arc::new(tokio::sync::Notify::new());
    let release = Arc::new(tokio::sync::Notify::new());
    f.engine.set_publication_test_hook(Some(Arc::new({
        let (entered, release) = (entered.clone(), release.clone());
        move |phase| {
            let (entered, release) = (entered.clone(), release.clone());
            Box::pin(async move {
                if phase == crate::index_publication::PublicationTestPhase::BeforeExecution {
                    entered.notify_one();
                    release.notified().await;
                }
            })
        }
    })));
    let request = json!({"using":["urn:ietf:params:jmap:core","urn:ietf:params:jmap:mail"],"methodCalls":calls});
    let result = f.engine.handle_jmap(&f.account, &request);
    tokio::pin!(result);
    tokio::select! {
        _ = &mut result => panic!("the HTTP request must wait for publication"),
        ready = tokio::time::timeout(std::time::Duration::from_secs(5),entered.notified()) => { ready.unwrap(); }
    }
    assert_eq!(f.engine.store().index_journal_len().await.unwrap(), 3);
    assert_eq!(
        f.engine
            .store()
            .get_message(first)
            .await
            .unwrap()
            .mailbox_id,
        inbox
    );
    assert_eq!(
        f.engine
            .store()
            .get_message(second)
            .await
            .unwrap()
            .mailbox_id,
        f.archive
    );
    release.notify_one();
    let response = tokio::time::timeout(std::time::Duration::from_secs(10), result)
        .await
        .unwrap();
    let rows = response["methodResponses"].as_array().unwrap();
    assert_all_updated(&rows[0][1], &f.ids[..1]);
    assert_eq!(rows[0][1]["newState"], rows[1][1]["state"]);
    assert_eq!(
        rows[1][1]["list"][0]["mailboxIds"],
        json!({f.archive.clone(): true})
    );
    assert_all_updated(&rows[2][1], &f.ids);
    assert_eq!(rows[2][1]["newState"], rows[3][1]["state"]);
    assert_eq!(
        rows[3][1]["list"][0]["mailboxIds"],
        json!({inbox.clone(): true})
    );
    assert_eq!(
        rows[3][1]["list"][1]["mailboxIds"],
        json!({f.archive.clone(): true})
    );
    assert_eq!(
        f.engine
            .search()
            .fetch_doc(second)
            .unwrap()
            .unwrap()
            .mailbox_id,
        f.archive
    );
    assert_eq!(f.engine.store().index_journal_len().await.unwrap(), 0);
    let after = f.engine.index_publication_status();
    assert_eq!(after.submitted_jobs, before.submitted_jobs + 1);
    assert_eq!(after.published_batches, before.published_batches + 1);
}

#[tokio::test]
async fn later_move_chunks_commit_while_the_first_chunk_is_indexing() {
    use crate::index_publication::PublicationTestPhase;
    use std::{sync::atomic::AtomicBool, time::Duration};
    use tokio::{sync::Notify, time::timeout};

    let options = crate::PublicationOptions {
        max_batch_documents: 1,
        ..Default::default()
    };
    let f = Arc::new(fixture(2, Some(options)).await);
    let entered = Arc::new(Notify::new());
    let release = Arc::new(Notify::new());
    f.engine.set_publication_test_hook(Some(Arc::new({
        let entered = entered.clone();
        let release = release.clone();
        let paused = AtomicBool::new(false);
        move |phase| {
            let first = phase == PublicationTestPhase::BeforeExecution
                && !paused.swap(true, Ordering::SeqCst);
            let entered = entered.clone();
            let release = release.clone();
            Box::pin(async move {
                if first {
                    entered.notify_one();
                    release.notified().await;
                }
            })
        }
    })));

    let request = tokio::spawn({
        let f = f.clone();
        async move {
            f.set(f.update_all(json!({ "mailboxIds": { f.archive.clone(): true } })))
                .await
        }
    });
    timeout(Duration::from_secs(10), entered.notified())
        .await
        .unwrap();
    timeout(Duration::from_secs(10), async {
        while f
            .engine
            .store()
            .list_message_ids(&f.archive, 2, 0)
            .await
            .unwrap()
            .len()
            < 2
        {
            tokio::time::sleep(Duration::from_millis(10)).await;
        }
    })
    .await
    .expect("both authoritative moves commit before the first index publication finishes");
    assert!(
        !request.is_finished(),
        "commit mode must still wait for the index"
    );
    release.notify_one();
    let response = timeout(Duration::from_secs(10), request)
        .await
        .unwrap()
        .unwrap();
    assert_all_updated(&response, &f.ids);
}

#[tokio::test]
async fn a_destroy_of_max_objects_ids_is_applied_in_full() {
    let f = fixture(advertised_max_objects_in_set(), None).await;
    let response = f.set(json!({ "destroy": f.ids })).await;
    assert!(
        response.get("notDestroyed").is_none(),
        "notDestroyed: {}",
        response["notDestroyed"].as_object().map_or(0, Map::len)
    );
    assert_eq!(response["destroyed"].as_array().unwrap().len(), f.ids.len());
    assert_eq!(f.remote.expunged.load(Ordering::SeqCst), f.ids.len());
}

async fn assert_flag_updates_share_the_source_read_across_mailboxes(f: Fixture) {
    let (_, one_folder) = mw_store::pool_telemetry::measure_queries(
        f.set(f.update_all(json!({"keywords/$flagged": true}))),
    )
    .await;
    assert_eq!(f.flagged().await, 2);

    let update =
        json!({"update": { f.ids[1].clone(): {"mailboxIds": { f.archive.clone(): true }} }});
    assert_all_updated(&f.set(update).await, &f.ids[1..]);

    let (response, two_folders) = mw_store::pool_telemetry::measure_queries(
        f.set(f.update_all(json!({"keywords/$flagged": null}))),
    )
    .await;
    assert_all_updated(&response, &f.ids);
    assert_eq!(f.flagged().await, 0);
    assert_eq!(one_folder.read.calls, two_folders.read.calls);
}

#[tokio::test]
async fn flag_updates_share_the_source_read_across_mailboxes() {
    assert_flag_updates_share_the_source_read_across_mailboxes(fixture(2, None).await).await;
}

#[tokio::test]
#[ignore = "requires an isolated MW_TEST_PG database"]
async fn flag_updates_share_the_source_read_across_mailboxes_postgres() {
    let dsn = std::env::var("MW_TEST_PG").expect("isolated PostgreSQL fixture");
    let store = Store::open_postgres(&dsn, ServerKey::generate())
        .await
        .unwrap();
    assert_flag_updates_share_the_source_read_across_mailboxes(fixture_on(store, 2, None).await)
        .await;
}

#[tokio::test]
async fn guarded_trash_destroy_checks_the_entire_selection_in_one_membership_read() {
    let f = fixture(5, None).await;
    let trash = f
        .engine
        .store()
        .upsert_mailbox(&MailboxUpsert {
            account_id: &f.account,
            name: "Trash",
            role: Some("trash"),
            uidvalidity: 1,
            uidnext: 1,
            highestmodseq: 0,
            total: 0,
            unread: 0,
            parent_id: None,
        })
        .await
        .unwrap();
    let (to_trash, elsewhere) = f.ids.split_last().map(|(last, rest)| (rest, last)).unwrap();
    let updates: Map<String, Value> = to_trash
        .iter()
        .map(|id| (id.clone(), json!({"mailboxIds": {trash.clone(): true}})))
        .collect();
    assert_all_updated(&f.set(json!({"update": updates})).await, to_trash);
    let guarded = |ids: &[String]| json!({"destroy": ids, "mailwomanRequireMailboxRole": "trash"});
    let short = [to_trash[0].clone(), elsewhere.clone()];
    assert_eq!(f.set(guarded(&short)).await["type"], "stateMismatch");
    let (_, short_count) = mw_store::pool_telemetry::measure_queries(f.set(guarded(&short))).await;
    let (refused, full_count) =
        mw_store::pool_telemetry::measure_queries(f.set(guarded(&f.ids))).await;
    assert_eq!(refused["type"], "stateMismatch");
    assert_eq!(short_count.read.calls, full_count.read.calls);
    assert_eq!(f.remote.expunged.load(Ordering::SeqCst), 0);

    let mut duplicates = to_trash.to_vec();
    duplicates.push(to_trash[0].clone());
    let response = f.set(guarded(&duplicates)).await;
    assert_eq!(response["destroyed"], json!(to_trash));
    assert_eq!(f.remote.expunged.load(Ordering::SeqCst), to_trash.len());
    assert!(f.engine.store().get_message(elsewhere).await.is_ok());
}

#[tokio::test]
async fn bulk_destroy_expunges_owned_ids_once_when_a_requested_id_is_missing() {
    let f = fixture(2, None).await;
    let missing = "a".repeat(64);
    let response = f
        .set(json!({
            "destroy": [&f.ids[1], &missing, &f.ids[0], &f.ids[1]],
        }))
        .await;
    assert_eq!(response["destroyed"], json!([&f.ids[1], &f.ids[0]]));
    assert_eq!(response["notDestroyed"][&missing]["type"], "notFound");
    assert_eq!(f.remote.expunged.load(Ordering::SeqCst), 2);
}

/// Chunk boundaries with a small batch: 23 ids in batches of 5.
#[tokio::test]
async fn updates_and_destroys_split_at_the_configured_batch_size() {
    let options = crate::PublicationOptions {
        max_batch_documents: 5,
        ..Default::default()
    };
    let f = fixture(23, Some(options)).await;
    // Moves: the updates that publish to the index (flags do not since t50hp-e32).
    let to_archive = json!({ "mailboxIds": { f.archive.clone(): true } });
    let mut update: Map<String, Value> = Map::new();
    for id in &f.ids[..17] {
        update.insert(id.clone(), to_archive.clone());
    }
    update.insert("missing-id".into(), to_archive.clone());
    let response = f
        .set(json!({ "update": update, "destroy": f.ids[17..] }))
        .await;
    assert!(response.get("type").is_none(), "{response}");
    assert_eq!(
        response["updated"].as_object().unwrap().len(),
        17,
        "{response}"
    );
    // (An unknown id is answered as before this change; not asserted here.)
    assert!(
        response["notUpdated"].get("missing-id").is_some(),
        "{response}"
    );
    assert_eq!(
        response["notUpdated"].as_object().unwrap().len(),
        1,
        "{response}"
    );
    assert_eq!(
        response["destroyed"].as_array().unwrap().len(),
        6,
        "{response}"
    );
    assert_eq!(
        f.engine
            .store()
            .list_message_ids(&f.archive, 10_000, 0)
            .await
            .unwrap()
            .len(),
        17
    );
    // Every chunk reached the index, not only the first.
    for id in &f.ids[..17] {
        let doc = f
            .engine
            .search()
            .fetch_doc(id)
            .unwrap()
            .unwrap_or_else(|| panic!("{id} left the index"));
        assert_eq!(
            doc.mailbox_id, f.archive,
            "{id}: its chunk was not published"
        );
    }
}

#[tokio::test]
async fn moves_and_deletes_commit_while_index_repair_is_pending() {
    let options = crate::PublicationOptions {
        max_batch_documents: 4,
        ..Default::default()
    };
    assert_deferred_moves_and_deletes(fixture(10, Some(options)).await).await;
}

#[tokio::test]
async fn catch_up_commits_arrivals_and_removals_while_index_repair_is_pending() {
    let f = fixture(1, Some(Default::default())).await;
    let store = f.engine.store();
    let inbox = store.get_message(&f.ids[0]).await.unwrap().mailbox_id;
    let mailbox = RawMailboxRef {
        name: "INBOX".into(),
        uidvalidity: 1,
    };
    *f.remote.mailboxes.lock().unwrap() = vec![RawMailbox {
        mailbox_ref: mailbox.clone(),
        role: MailboxRole::Inbox,
        parent: None,
        uidnext: 3,
        highestmodseq: 0,
        total: 1,
        unread: 1,
    }];
    let reference = |uid| MessageRef::Imap {
        mailbox: mailbox.clone(),
        uidvalidity: 1,
        uid,
    };
    *f.remote.delta.lock().unwrap() = Some(MailboxDelta {
        added: vec![reference(2)],
        flag_changes: vec![],
        removed: vec![reference(1)],
        next_cursor: SyncCursor::UidWindow {
            uidvalidity: 1,
            uidnext: 3,
        },
    });
    f.engine.index_publisher.begin_full_rebuild(true);
    f.engine.resync(&f.account).await.unwrap();
    let ids = store.list_message_ids(&inbox, 10, 0).await.unwrap();
    assert_eq!(ids.len(), 1);
    assert_ne!(ids[0], f.ids[0]);
    assert_eq!(store.get_message(&ids[0]).await.unwrap().uid, 2);
    assert!(
        store
            .load_cursor(&f.account, &inbox)
            .await
            .unwrap()
            .is_some()
    );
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
    let mailbox = store
        .upsert_mailbox(&MailboxUpsert {
            account_id: &f.account,
            name: "Drafts",
            role: Some("drafts"),
            uidvalidity: 1,
            uidnext: 2,
            highestmodseq: 0,
            total: 1,
            unread: 0,
            parent_id: None,
        })
        .await
        .unwrap();
    let id = store
        .upsert_message(&MessageUpsert {
            account_id: &f.account,
            mailbox_id: &mailbox,
            uid: 1,
            uidvalidity: 1,
            message_id: Some("<reply-draft@fixture.invalid>"),
            thread_id: None,
            internaldate: None,
            size: 10,
            flags_json: r#"["Draft"]"#,
            envelope: Some(b"{}"),
            blob_ref: None,
        })
        .await
        .unwrap();
    f.engine.index_publisher.begin_full_rebuild(true);
    f.engine
        .cleanup_account_draft(&f.account, &id)
        .await
        .unwrap();
    f.engine
        .cleanup_account_draft(&f.account, &id)
        .await
        .unwrap();
    assert_eq!(f.remote.expunged.load(Ordering::SeqCst), 1);
    assert!(matches!(
        store.get_message(&id).await,
        Err(mw_store::StoreError::NotFound)
    ));
    assert_eq!(store.index_journal_len().await.unwrap(), 1);
}

#[tokio::test]
async fn empty_folder_to_trash_commits_while_index_repair_is_pending() {
    let f = fixture(2, None).await;
    let store = f.engine.store();
    let inbox = store.get_message(&f.ids[0]).await.unwrap().mailbox_id;
    store.save_cursor(&f.account, &inbox, "{}").await.unwrap();
    let trash = store
        .upsert_mailbox(&MailboxUpsert {
            account_id: &f.account,
            name: "Trash",
            role: Some("trash"),
            uidvalidity: 1,
            uidnext: 1,
            highestmodseq: 0,
            total: 0,
            unread: 0,
            parent_id: None,
        })
        .await
        .unwrap();
    let email_state = store.current_state(&f.account, "Email").await.unwrap();
    f.engine.index_publisher.begin_full_rebuild(true);
    let response = f
        .engine
        .handle_jmap(
            &f.account,
            &json!({
                "methodCalls":[["Mailbox/empty", {
                    "accountId": f.account, "mailboxId": inbox, "outcome": "trash",
                    "expectedTotal": 2, "limit": 2
                }, "empty"]]
            }),
        )
        .await;
    let result = &response["methodResponses"][0];
    assert_eq!(result[0], "Mailbox/empty", "{response}");
    assert_eq!(result[1]["processed"], 2, "{response}");
    assert_eq!(result[1]["remaining"], 0, "{response}");
    assert!(result[1].get("notProcessed").is_none(), "{response}");
    assert_eq!(f.remote.next_uid.load(Ordering::SeqCst), 2);
    assert_eq!(store.index_journal_len().await.unwrap(), 2);
    assert_eq!(
        store.current_state(&f.account, "Email").await.unwrap(),
        email_state + 1
    );
    for id in &f.ids {
        assert_eq!(store.get_message(id).await.unwrap().mailbox_id, trash);
    }
}

#[tokio::test]
async fn accepted_send_files_into_the_requested_folder_during_index_repair() {
    let f = fixture(1, None).await;
    let store = f.engine.store();
    let inbox = store.get_message(&f.ids[0]).await.unwrap().mailbox_id;
    let raw = b"From: owner@fixture.invalid\r\nTo: recipient@fixture.invalid\r\nSubject: Sent\r\n\r\nmessage";
    let (local, _) = store
        .upsert_message_with_body(
            &MessageUpsert {
                account_id: &f.account,
                mailbox_id: &inbox,
                uid: 90,
                uidvalidity: 0,
                message_id: Some("<local-sent@fixture.invalid>"),
                thread_id: None,
                internaldate: None,
                size: raw.len() as u64,
                flags_json: r#"["Draft"]"#,
                envelope: Some(b"{}"),
                blob_ref: None,
            },
            raw,
        )
        .await
        .unwrap();
    let rt = f.engine.runtime(&f.account).unwrap();
    let instructions = OnSuccess {
        destroy: false,
        update: Some(json!({"mailboxIds": { f.archive.clone(): true }, "keywords/$draft": false})),
    };
    let email_state = store.current_state(&f.account, "Email").await.unwrap();
    let mailbox_state = store.current_state(&f.account, "Mailbox").await.unwrap();
    f.engine.index_publisher.begin_full_rebuild(true);
    for id in [&local, &f.ids[0]] {
        let sent = Transmitted {
            raw: raw.to_vec(),
            message_id: None,
            draft_mailbox: inbox.clone(),
        };
        assert_eq!(
            f.engine
                .file_after_send(&f.account, &rt, id, sent, Some(&instructions))
                .await,
            (Filed::Patched, None, None)
        );
        let row = store.get_message(id).await.unwrap();
        assert_eq!(row.mailbox_id, f.archive);
        assert!(!flags_from_json(&row.flags_json).contains(&Flag::Draft));
    }
    assert_eq!(f.remote.next_uid.load(Ordering::SeqCst), 1);
    assert_eq!(store.index_journal_len().await.unwrap(), 2);
    assert_eq!(
        store.current_state(&f.account, "Email").await.unwrap(),
        email_state + 2
    );
    assert_eq!(
        store.current_state(&f.account, "Mailbox").await.unwrap(),
        mailbox_state + 2
    );
}

#[tokio::test]
#[ignore = "requires an isolated MW_TEST_PG database"]
async fn moves_and_deletes_commit_while_index_repair_is_pending_postgres() {
    let dsn = std::env::var("MW_TEST_PG").expect("isolated PostgreSQL fixture");
    let store = Store::open_postgres(&dsn, ServerKey::generate())
        .await
        .unwrap();
    let options = crate::PublicationOptions {
        max_batch_documents: 4,
        ..Default::default()
    };
    assert_deferred_moves_and_deletes(fixture_on(store, 10, Some(options)).await).await;
}

async fn assert_deferred_moves_and_deletes(f: Fixture) {
    f.engine.index_publisher.begin_full_rebuild(true);
    let (moved, deleted) = f.ids.split_at(6);
    let update: Map<String, Value> = moved
        .iter()
        .map(|id| {
            (
                id.clone(),
                json!({ "mailboxIds": { f.archive.clone(): true } }),
            )
        })
        .collect();
    let response = f.set(json!({ "update": update, "destroy": deleted })).await;
    assert_all_updated(&response, moved);
    assert_eq!(response["destroyed"], json!(deleted));
    assert!(response.get("notDestroyed").is_none(), "{response}");
    assert_eq!(
        f.remote.next_uid.load(Ordering::SeqCst) as usize,
        moved.len()
    );
    assert_eq!(f.remote.expunged.load(Ordering::SeqCst), deleted.len());
    assert_eq!(
        f.engine.store().index_journal_len().await.unwrap(),
        f.ids.len() as u64
    );
    assert_eq!(
        f.engine
            .store()
            .list_message_ids(&f.archive, 100, 0)
            .await
            .unwrap()
            .len(),
        moved.len()
    );
    // Reopen over the existing projection, as a disk-backed process would.
    assert!(f.engine.drain_index_publication().await);
    let recovered = Engine::with_search(f.engine.store().clone(), f.engine.search_handle().clone());
    let startup = recovered.start_index_publication().await.unwrap();
    assert!(startup.ready, "{startup:?}");
    assert_eq!(f.engine.store().index_journal_len().await.unwrap(), 0);
    for id in moved {
        assert_eq!(
            recovered
                .search()
                .fetch_doc(id)
                .unwrap()
                .unwrap()
                .mailbox_id,
            f.archive
        );
    }
    for id in deleted {
        assert!(recovered.search().fetch_doc(id).unwrap().is_none());
    }
}
