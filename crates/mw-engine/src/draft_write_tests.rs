//! t121-e17: the draft-save write path (`Email/set create` into Drafts) on
//! SQLite and, with `MW_TEST_PG`, PostgreSQL: the thread row is written with
//! the message and removed with the last message of its thread, the body
//! lease is skipped only where its SQL writes nothing, and a draft save that
//! returns before the search index has the draft is still indexed, after a
//! held publication and after a restart.
use crate::account::{AccountRuntime, MailSubmitter};
use crate::backend::*;
use crate::index_publication::PublicationTestPhase;
use crate::{Engine, PublicationOptions};
use async_trait::async_trait;
use mw_store::{AccountKind, Credentials, MailboxUpsert, NewAccount, ServerKey, Store};
use serde_json::{Value, json};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use std::time::Duration;
use tokio::sync::Notify;

/// Accepts APPEND (returning the coordinates it was asked for, UIDVALIDITY 0
/// for a local draft) and EXPUNGE, and refetches bodies like the rig's
/// fixture backend.
struct Upstream(AtomicU32);
#[async_trait]
impl AccountBackend for Upstream {
    async fn capabilities(&self) -> Result<BackendCaps> {
        Ok(BackendCaps::default())
    }
    async fn list_mailboxes(&self) -> Result<Vec<RawMailbox>> {
        Ok(vec![])
    }
    async fn sync_mailbox(&self, _: &RawMailboxRef, c: &SyncCursor) -> Result<MailboxDelta> {
        Ok(MailboxDelta {
            added: vec![],
            flag_changes: vec![],
            removed: vec![],
            next_cursor: c.clone(),
        })
    }
    async fn fetch_raw(&self, _: &[MessageRef]) -> Result<Vec<RawMessage>> {
        Ok(vec![])
    }
    async fn store_flags(&self, _: &[MessageRef], _: &[Flag], _: &[Flag]) -> Result<()> {
        Ok(())
    }
    async fn move_messages(&self, _: &[MessageRef], _: &RawMailboxRef) -> Result<MoveOutcome> {
        Err(EngineError::Unsupported("fixture".into()))
    }
    async fn append(&self, mbox: &RawMailboxRef, _: &[u8], _: &[Flag]) -> Result<MessageRef> {
        Ok(MessageRef::Imap {
            mailbox: mbox.clone(),
            uidvalidity: mbox.uidvalidity,
            uid: self.0.fetch_add(1, Ordering::Relaxed),
        })
    }
    async fn expunge_messages(&self, _: &[MessageRef]) -> Result<()> {
        Ok(())
    }
    async fn watch(&self, _: ChangeSink) -> Result<WatchHandle> {
        Err(EngineError::Unsupported("fixture".into()))
    }
    fn supports_cached_body_refetch(&self) -> bool {
        true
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
    store: Store,
    account: String,
    inbox: String,
    drafts: String,
}

async fn store(pg: bool) -> Option<Store> {
    if pg {
        let dsn = mw_test_gate::pg_dsn()?;
        Some(Store::open(&dsn, ServerKey::generate()).await.unwrap())
    } else {
        Some(Store::open_in_memory(ServerKey::generate()).await.unwrap())
    }
}

/// A PostgreSQL database of its own (dropped by [`drop_database`]), so the
/// journal replay of a restart sees no other test's rows.
async fn fresh_pg_database() -> Option<(String, String)> {
    let dsn = mw_test_gate::pg_dsn()?;
    let name = format!(
        "mw_e17_{}_{}",
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    );
    let admin = sqlx::postgres::PgPoolOptions::new()
        .max_connections(1)
        .connect(&dsn)
        .await
        .unwrap();
    sqlx::query(&format!("CREATE DATABASE {name}"))
        .execute(&admin)
        .await
        .unwrap();
    admin.close().await;
    let (base, _) = dsn.rsplit_once('/').expect("DSN names a database");
    Some((dsn.clone(), format!("{base}/{name}")))
}

async fn drop_database(admin_dsn: &str, fresh_dsn: &str) {
    let name = fresh_dsn.rsplit_once('/').unwrap().1;
    let admin = sqlx::postgres::PgPoolOptions::new()
        .max_connections(1)
        .connect(admin_dsn)
        .await
        .unwrap();
    sqlx::query(&format!("DROP DATABASE IF EXISTS {name} WITH (FORCE)"))
        .execute(&admin)
        .await
        .unwrap();
    admin.close().await;
}

async fn account(store: &Store) -> (String, String, String) {
    // Unique login per fixture: PostgreSQL runs share one database.
    static NEXT: AtomicU32 = AtomicU32::new(0);
    let login = format!(
        "draft-{}-{}-{}@example.invalid",
        std::process::id(),
        NEXT.fetch_add(1, Ordering::Relaxed),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    );
    let account = store
        .create_account(
            &NewAccount {
                kind: AccountKind::Imap,
                host: "imap.example.invalid",
                port: 993,
                tls: "implicit",
                username: &login,
                sync_policy_json: "{}",
            },
            &Credentials {
                username: login.clone(),
                password: "fixture-only".into(),
            },
        )
        .await
        .unwrap();
    let mut boxes = Vec::new();
    for (name, role) in [("INBOX", "inbox"), ("Drafts", "drafts")] {
        boxes.push(
            store
                .upsert_mailbox(&MailboxUpsert {
                    account_id: &account,
                    name,
                    role: Some(role),
                    uidvalidity: 100,
                    uidnext: 1,
                    highestmodseq: 0,
                    total: 0,
                    unread: 0,
                    parent_id: None,
                })
                .await
                .unwrap(),
        );
    }
    (account, boxes[0].clone(), boxes[1].clone())
}

fn engine_over(store: &Store, search: Arc<mw_search::Index>, account: &str) -> Engine {
    let options = PublicationOptions {
        collection_window: Duration::ZERO,
        ..Default::default()
    };
    let engine =
        Engine::with_search_and_publication_options(store.clone(), search, options).unwrap();
    engine.register_backend(
        account.to_owned(),
        AccountRuntime::new(
            Arc::new(Upstream(AtomicU32::new(500))),
            Arc::new(NoSend),
            "owner@example.invalid",
        ),
    );
    engine
}

async fn fixture(pg: bool) -> Option<Fixture> {
    fixture_over(store(pg).await?, pg).await
}

async fn fixture_over(store: Store, pg: bool) -> Option<Fixture> {
    let (account, inbox, drafts) = account(&store).await;
    let engine = engine_over(
        &store,
        Arc::new(mw_search::Index::open_in_ram().unwrap()),
        &account,
    );
    let startup = engine.start_index_publication().await.unwrap();
    // A shared PostgreSQL database may hold other tests' journal rows.
    assert!(pg || startup.ready, "{startup:?}");
    Some(Fixture {
        engine,
        store,
        account,
        inbox,
        drafts,
    })
}

async fn jmap(engine: &Engine, account: &str, calls: Value) -> Vec<Value> {
    let out = engine
        .handle_jmap(
            account,
            &json!({
                "using": ["urn:ietf:params:jmap:core", "urn:ietf:params:jmap:mail"],
                "methodCalls": calls,
            }),
        )
        .await;
    out["methodResponses"]
        .as_array()
        .unwrap_or_else(|| panic!("{out}"))
        .clone()
}

/// `Email/set create` of one draft; returns its id and the response.
async fn save_draft(f: &Fixture, body: &str) -> (String, Value) {
    let r = jmap(&f.engine, &f.account, json!([["Email/set", {"accountId": f.account, "create": {"d": {
        "mailboxIds": {(f.drafts.clone()): true}, "keywords": {"$draft": true, "$seen": true},
        "from": [{"email": "owner@example.invalid"}], "to": [{"email": "friend@example.invalid"}],
        "subject": "draft", "textBody": [{"partId": "t"}], "bodyValues": {"t": {"value": body}}}}}, "s"]])).await;
    let id = r[0][1]["created"]["d"]["id"]
        .as_str()
        .unwrap_or_else(|| panic!("{}", r[0]))
        .to_owned();
    (id, r[0].clone())
}

async fn destroy(f: &Fixture, id: &str) {
    let r = jmap(
        &f.engine,
        &f.account,
        json!([["Email/set", {"accountId": f.account, "destroy": [id]}, "x"]]),
    )
    .await;
    assert_eq!(r[0][1]["destroyed"], json!([id]), "{}", r[0]);
}

/// Journal rows of `id` (other tests may leave rows in a shared database).
async fn journal_rows(store: &Store, id: &str) -> usize {
    let (mut after, mut n) = (0i64, 0usize);
    loop {
        let page = store.index_journal_page(after, 1024).await.unwrap();
        let Some(last) = page.last() else { return n };
        after = last.seq;
        n += page.iter().filter(|entry| entry.stable_id == id).count();
    }
}

async fn indexed(search: &mw_search::Index, id: &str, within: Duration) -> bool {
    let deadline = tokio::time::Instant::now() + within;
    loop {
        if search.fetch_doc(id).unwrap().is_some() {
            return true;
        }
        if tokio::time::Instant::now() >= deadline {
            return false;
        }
        tokio::time::sleep(Duration::from_millis(5)).await;
    }
}

// ---- thread rows ----------------------------------------------------------

async fn thread_rows_stay_flat(pg: bool) {
    let Some(f) = fixture(pg).await else {
        mw_test_gate::skip("MW_TEST_PG unset: draft thread rows on PostgreSQL");
        return;
    };
    let before = f.store.thread_row_count(&f.account).await.unwrap();
    // Save-and-replace, as an autosave does: each save is a new message with a
    // new Message-ID (a new thread root); the previous copy is destroyed.
    let (mut previous, _) = save_draft(&f, "first").await;
    assert_eq!(
        f.store.thread_row_count(&f.account).await.unwrap(),
        before + 1
    );
    for n in 0..12 {
        let (next, _) = save_draft(&f, &format!("save {n}")).await;
        let message = f.store.get_message(&next).await.unwrap();
        assert!(message.thread_id.is_some(), "a saved draft is threaded");
        destroy(&f, &previous).await;
        previous = next;
        assert_eq!(
            f.store.thread_row_count(&f.account).await.unwrap(),
            before + 1,
            "after save {n}"
        );
    }
    destroy(&f, &previous).await;
    assert_eq!(f.store.thread_row_count(&f.account).await.unwrap(), before);
}

#[tokio::test]
async fn draft_saves_leave_no_thread_rows_sqlite() {
    thread_rows_stay_flat(false).await
}
#[tokio::test]
async fn draft_saves_leave_no_thread_rows_postgres() {
    thread_rows_stay_flat(true).await
}

/// The prune removes only a row no message carries and no sender control
/// (a muted thread) names.
async fn prune_keeps_referenced_threads(pg: bool) {
    let Some(f) = fixture(pg).await else {
        mw_test_gate::skip("MW_TEST_PG unset: thread prune on PostgreSQL");
        return;
    };
    let (muted, _) = save_draft(&f, "muted").await;
    let muted_thread = f
        .store
        .get_message(&muted)
        .await
        .unwrap()
        .thread_id
        .unwrap();
    f.store
        .insert_sender_control(&mw_store::SenderControlRow {
            account_id: f.account.clone(),
            address: None,
            thread_id: Some(muted_thread.clone()),
            action: "mute".into(),
            mail_rule_id: None,
            at: "2026-12-08T00:00:00Z".into(),
        })
        .await
        .unwrap();
    let before = f.store.thread_row_count(&f.account).await.unwrap();
    destroy(&f, &muted).await;
    assert_eq!(
        f.store.thread_row_count(&f.account).await.unwrap(),
        before,
        "a muted thread keeps its row"
    );

    // A second message of the same thread (same root) keeps the row too.
    let (first, _) = save_draft(&f, "shared").await;
    let message = f.store.get_message(&first).await.unwrap();
    let root = format!(
        "<{}>",
        message.message_id.clone().unwrap().trim_matches(['<', '>'])
    );
    let thread = message.thread_id.clone().unwrap();
    let raw = format!(
        "Message-ID: <reply-{}@example.invalid>\r\nIn-Reply-To: {root}\r\nReferences: {root}\r\nFrom: friend@example.invalid\r\nTo: owner@example.invalid\r\nSubject: Re: draft\r\nContent-Type: text/plain\r\n\r\nreply",
        std::process::id()
    );
    let reply = f
        .engine
        .ingest_import(
            &f.account,
            &f.inbox,
            RawMessage {
                message_ref: MessageRef::Imap {
                    mailbox: RawMailboxRef {
                        name: "INBOX".into(),
                        uidvalidity: 100,
                    },
                    uidvalidity: 100,
                    uid: 7,
                },
                raw: raw.into_bytes(),
                flags: vec![],
                internaldate: None,
            },
            None,
        )
        .await
        .unwrap();
    assert_eq!(
        f.store
            .get_message(&reply)
            .await
            .unwrap()
            .thread_id
            .as_deref(),
        Some(thread.as_str())
    );
    let with_reply = f.store.thread_row_count(&f.account).await.unwrap();
    destroy(&f, &first).await;
    assert_eq!(
        f.store.thread_row_count(&f.account).await.unwrap(),
        with_reply,
        "the reply still carries the thread"
    );
    destroy(&f, &reply).await;
    assert_eq!(
        f.store.thread_row_count(&f.account).await.unwrap(),
        with_reply - 1
    );
}

#[tokio::test]
async fn thread_prune_keeps_referenced_threads_sqlite() {
    prune_keeps_referenced_threads(false).await
}
#[tokio::test]
async fn thread_prune_keeps_referenced_threads_postgres() {
    prune_keeps_referenced_threads(true).await
}

/// The engine resolves the thread inside the ingest transaction: a reply to a
/// stored message joins its thread, and the stored envelope carries the
/// resolved id, not the candidate the envelope was first encoded with.
async fn reply_joins_existing_thread(pg: bool) {
    let Some(f) = fixture(pg).await else {
        mw_test_gate::skip("MW_TEST_PG unset: in-transaction thread on PostgreSQL");
        return;
    };
    let ingest = async |uid: u32, raw: String| {
        f.engine
            .ingest_import(
                &f.account,
                &f.inbox,
                RawMessage {
                    message_ref: MessageRef::Imap {
                        mailbox: RawMailboxRef {
                            name: "INBOX".into(),
                            uidvalidity: 100,
                        },
                        uidvalidity: 100,
                        uid,
                    },
                    raw: raw.into_bytes(),
                    flags: vec![],
                    internaldate: None,
                },
                None,
            )
            .await
            .unwrap()
    };
    let tag = std::process::id();
    let root = ingest(1, format!("Message-ID: <root-{tag}@example.invalid>\r\nFrom: a@example.invalid\r\nSubject: s\r\nContent-Type: text/plain\r\n\r\nroot")).await;
    let reply = ingest(2, format!("Message-ID: <child-{tag}@example.invalid>\r\nIn-Reply-To: <root-{tag}@example.invalid>\r\nReferences: <root-{tag}@example.invalid>\r\nFrom: b@example.invalid\r\nSubject: Re: s\r\nContent-Type: text/plain\r\n\r\nchild")).await;
    let thread = f.store.get_message(&root).await.unwrap().thread_id.unwrap();
    assert_eq!(
        f.store
            .get_message(&reply)
            .await
            .unwrap()
            .thread_id
            .as_deref(),
        Some(thread.as_str())
    );
    let r = jmap(&f.engine, &f.account, json!([["Email/get", {"accountId": f.account, "ids": [reply], "properties": ["threadId"]}, "g"]])).await;
    assert_eq!(r[0][1]["list"][0]["threadId"], json!(thread), "{}", r[0]);
    // An identical re-sync changes nothing and keeps the thread.
    let again = ingest(2, format!("Message-ID: <child-{tag}@example.invalid>\r\nIn-Reply-To: <root-{tag}@example.invalid>\r\nReferences: <root-{tag}@example.invalid>\r\nFrom: b@example.invalid\r\nSubject: Re: s\r\nContent-Type: text/plain\r\n\r\nchild")).await;
    assert_eq!(again, reply);
    assert_eq!(
        f.store
            .get_message(&reply)
            .await
            .unwrap()
            .thread_id
            .as_deref(),
        Some(thread.as_str())
    );
    // A foreign mailbox fails the ingest and leaves no thread row behind.
    let other = store(pg).await.unwrap();
    let (_, foreign_inbox, _) = account(&other).await;
    let rows = f.store.thread_row_count(&f.account).await.unwrap();
    let refused = f.engine.ingest_import(&f.account, &foreign_inbox, RawMessage {
        message_ref: MessageRef::Imap { mailbox: RawMailboxRef { name: "INBOX".into(), uidvalidity: 100 }, uidvalidity: 100, uid: 9 },
        raw: format!("Message-ID: <foreign-{tag}@example.invalid>\r\nFrom: c@example.invalid\r\nSubject: f\r\n\r\nx").into_bytes(), flags: vec![], internaldate: None,
    }, None).await;
    assert!(refused.is_err(), "{refused:?}");
    assert_eq!(f.store.thread_row_count(&f.account).await.unwrap(), rows);
}

#[tokio::test]
async fn reply_joins_existing_thread_sqlite() {
    reply_joins_existing_thread(false).await
}
#[tokio::test]
async fn reply_joins_existing_thread_postgres() {
    reply_joins_existing_thread(true).await
}

// ---- body lease skip ------------------------------------------------------

/// The engine skips `register_refetchable_cached_body` only where the SQL
/// itself writes no lease: the call made anyway afterwards inserts nothing.
/// An IMAP INBOX message still gets its lease.
async fn register_skip_matches_sql_predicate(pg: bool) {
    let Some(f) = fixture(pg).await else {
        mw_test_gate::skip("MW_TEST_PG unset: lease skip on PostgreSQL");
        return;
    };
    let tracked = async || {
        f.store
            .cached_body_expiry_stats()
            .await
            .unwrap()
            .tracked_messages
    };
    let start = tracked().await;
    // A local draft (UIDVALIDITY 0).
    let (local, _) = save_draft(&f, "local").await;
    assert_eq!(f.store.get_message(&local).await.unwrap().uidvalidity, 0);
    assert_eq!(
        f.store
            .register_refetchable_cached_body(&f.account, &local)
            .await
            .unwrap(),
        0
    );
    // A server copy in Drafts (real coordinates, Drafts role).
    let tag = std::process::id();
    let server_draft = f.engine.ingest_import(&f.account, &f.drafts, RawMessage {
        message_ref: MessageRef::Imap { mailbox: RawMailboxRef { name: "Drafts".into(), uidvalidity: 100 }, uidvalidity: 100, uid: 3 },
        raw: format!("Message-ID: <d-{tag}@example.invalid>\r\nFrom: owner@example.invalid\r\nSubject: d\r\n\r\nd").into_bytes(), flags: vec![Flag::Draft], internaldate: None,
    }, None).await.unwrap();
    assert_eq!(
        f.store
            .register_refetchable_cached_body(&f.account, &server_draft)
            .await
            .unwrap(),
        0
    );
    assert_eq!(tracked().await, start, "no lease for a draft");
    // An INBOX message with real coordinates: the engine registers it.
    let inbox = f.engine.ingest_import(&f.account, &f.inbox, RawMessage {
        message_ref: MessageRef::Imap { mailbox: RawMailboxRef { name: "INBOX".into(), uidvalidity: 100 }, uidvalidity: 100, uid: 4 },
        raw: format!("Message-ID: <i-{tag}@example.invalid>\r\nFrom: a@example.invalid\r\nSubject: i\r\n\r\ni").into_bytes(), flags: vec![], internaldate: None,
    }, None).await.unwrap();
    assert_eq!(tracked().await, start + 1, "an INBOX message is leased");
    assert_eq!(
        f.store
            .register_refetchable_cached_body(&f.account, &inbox)
            .await
            .unwrap(),
        0,
        "already leased"
    );
}

#[tokio::test]
async fn register_skip_matches_sql_predicate_sqlite() {
    register_skip_matches_sql_predicate(false).await
}
#[tokio::test]
async fn register_skip_matches_sql_predicate_postgres() {
    register_skip_matches_sql_predicate(true).await
}

// ---- indexing after the save returns ---------------------------------------

struct Gate {
    entered: Notify,
    release: Notify,
    armed: AtomicBool,
}
fn hold_owner(engine: &Engine) -> Arc<Gate> {
    let gate = Arc::new(Gate {
        entered: Notify::new(),
        release: Notify::new(),
        armed: AtomicBool::new(true),
    });
    let hold = gate.clone();
    engine.set_publication_test_hook(Some(Arc::new(move |phase| {
        let hold = hold.clone();
        Box::pin(async move {
            if phase == PublicationTestPhase::BeforeExecution
                && hold.armed.swap(false, Ordering::AcqRel)
            {
                hold.entered.notify_one();
                hold.release.notified().await;
            }
        })
    })));
    gate
}

/// The save returns while the index owner is held; the draft's journal row
/// is committed with it. Released, the owner indexes the draft and removes
/// the row. A second process over the same database (a restart after a
/// crash, with an empty index) replays the row and indexes the draft too.
async fn indexing_completes_after_return(pg: bool) {
    let databases = if pg {
        let Some(databases) = fresh_pg_database().await else {
            mw_test_gate::skip("MW_TEST_PG unset: draft indexing after return on PostgreSQL");
            return;
        };
        Some(databases)
    } else {
        None
    };
    let store = match &databases {
        Some((_, fresh)) => Store::open(fresh, ServerKey::generate()).await.unwrap(),
        None => Store::open_in_memory(ServerKey::generate()).await.unwrap(),
    };
    let f = fixture_over(store, pg).await.unwrap();
    let search = f.engine.search();
    let gate = hold_owner(&f.engine);
    let (id, response) = tokio::time::timeout(
        Duration::from_secs(10),
        save_draft(&f, "journaled draft body"),
    )
    .await
    .expect("the save does not wait for the held index owner");
    tokio::time::timeout(Duration::from_secs(10), gate.entered.notified())
        .await
        .expect("owner picked up the draft");
    assert!(
        search.fetch_doc(&id).unwrap().is_none(),
        "not yet indexed while the owner is held"
    );
    assert!(
        journal_rows(&f.store, &id).await >= 1,
        "the index update is journaled"
    );
    assert_eq!(
        response[1]["newState"],
        json!(
            f.engine
                .type_state(&f.account, crate::change::ChangeType::Email)
                .await
                .unwrap()
        ),
        "{response}"
    );

    // A restart: a new engine with an empty index over the same database.
    let restarted_index = Arc::new(mw_search::Index::open_in_ram().unwrap());
    let restarted = engine_over(&f.store, restarted_index.clone(), &f.account);
    let startup = restarted.start_index_publication().await.unwrap();
    assert!(startup.replayed_keys >= 1 && startup.ready, "{startup:?}");
    assert!(
        indexed(&restarted_index, &id, Duration::from_secs(10)).await,
        "replayed after restart: {startup:?}"
    );
    drop(restarted);

    gate.release.notify_one();
    assert!(
        indexed(&search, &id, Duration::from_secs(10)).await,
        "indexed after the owner was released"
    );
    let deadline = tokio::time::Instant::now() + Duration::from_secs(10);
    while journal_rows(&f.store, &id).await > 0 {
        assert!(
            tokio::time::Instant::now() < deadline,
            "journal row acknowledged"
        );
        tokio::time::sleep(Duration::from_millis(10)).await;
    }
    let found = jmap(
        &f.engine,
        &f.account,
        json!([["Email/query", {"accountId": f.account, "filter": {"text": "journaled"}}, "q"]]),
    )
    .await;
    assert_eq!(found[0][1]["ids"], json!([id]), "{}", found[0]);
    if let Some((admin, fresh)) = databases {
        drop(f);
        drop_database(&admin, &fresh).await;
    }
}

#[tokio::test]
async fn draft_indexing_completes_after_return_sqlite() {
    indexing_completes_after_return(false).await
}
#[tokio::test]
async fn draft_indexing_completes_after_return_postgres() {
    indexing_completes_after_return(true).await
}

// ---- one-transaction draft create (t121-p5 D8) ------------------------------

/// What a saved draft wrote, read back: the row, its thread row, the
/// counters, the change rows at the heads, the list envelope, the journal.
async fn assert_draft_written(f: &Fixture, id: &str, total_before: u32) {
    let message = f.store.get_message(id).await.unwrap();
    assert_eq!(message.mailbox_id, f.drafts);
    assert_eq!(message.uidvalidity, 0);
    assert_eq!(message.uid % 2, 1, "an odd local UID");
    let thread = message.thread_id.clone().expect("threaded");
    let root = message.message_id.clone().unwrap();
    assert_eq!(
        f.store
            .thread_for_root(&f.account, &root)
            .await
            .unwrap()
            .as_deref(),
        Some(thread.as_str())
    );
    let mailbox = f.store.get_mailbox(&f.drafts).await.unwrap();
    assert_eq!(mailbox.total, total_before + 1);
    assert!(
        f.store
            .get_account_header_envelope(&f.account, id)
            .await
            .unwrap()
            .is_some(),
        "list envelope"
    );
    assert!(
        journal_rows(&f.store, id).await >= 1 || f.engine.search().fetch_doc(id).unwrap().is_some(),
        "journaled or indexed"
    );
    assert_eq!(f.store.change_head_mismatches().await.unwrap(), vec![]);
    let email = f.store.changes_since(&f.account, "Email", 0).await.unwrap();
    assert!(
        email
            .iter()
            .any(|row| row.stable_id == id && row.op == "created"),
        "{email:?}"
    );
}

async fn one_transaction_create(pg: bool) {
    let Some(f) = fixture(pg).await else {
        mw_test_gate::skip("MW_TEST_PG unset: one-transaction draft create on PostgreSQL");
        return;
    };
    for n in 0..3 {
        let total = f.store.get_mailbox(&f.drafts).await.unwrap().total;
        let (id, response) = save_draft(&f, &format!("draft {n}")).await;
        assert_draft_written(&f, &id, total).await;
        assert_eq!(
            response[1]["newState"],
            json!(
                f.engine
                    .type_state(&f.account, crate::change::ChangeType::Email)
                    .await
                    .unwrap()
            )
        );
    }
    // A reply draft joins its ancestor's thread (the row exists already).
    let (first, _) = save_draft(&f, "root").await;
    let root = f.store.get_message(&first).await.unwrap();
    let r = jmap(&f.engine, &f.account, json!([["Email/set", {"accountId": f.account, "create": {"r": {
        "mailboxIds": {(f.drafts.clone()): true}, "keywords": {"$draft": true},
        "from": [{"email": "owner@example.invalid"}], "to": [{"email": "friend@example.invalid"}],
        "subject": "Re: draft", "inReplyTo": [root.message_id.clone().unwrap().trim_matches(['<', '>'])],
        "references": [root.message_id.clone().unwrap().trim_matches(['<', '>'])],
        "textBody": [{"partId": "t"}], "bodyValues": {"t": {"value": "reply"}}}}}, "s"]])).await;
    let reply = r[0][1]["created"]["r"]["id"]
        .as_str()
        .unwrap_or_else(|| panic!("{}", r[0]))
        .to_owned();
    assert_eq!(
        f.store.get_message(&reply).await.unwrap().thread_id,
        root.thread_id,
        "reply draft joins the thread"
    );
    let r = jmap(&f.engine, &f.account, json!([["Email/get", {"accountId": f.account, "ids": [reply], "properties": ["threadId"]}, "g"]])).await;
    assert_eq!(
        r[0][1]["list"][0]["threadId"],
        json!(root.thread_id),
        "the envelope carries the existing thread id"
    );
}

#[tokio::test]
async fn one_transaction_draft_create_sqlite() {
    one_transaction_create(false).await
}
#[tokio::test]
async fn one_transaction_draft_create_postgres() {
    one_transaction_create(true).await
}
