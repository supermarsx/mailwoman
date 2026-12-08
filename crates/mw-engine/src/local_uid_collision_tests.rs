//! t134: a local draft or Sent copy is stored at `(mailbox, uidvalidity 0,
//! pseudo_uid(Message-ID))`, and `pseudo_uid` keeps 31 bits of a hash. Two
//! Message-IDs with the same pseudo-UID in one mailbox must give two messages;
//! the second save must never replace the first one's row.
use std::collections::HashMap;

use mw_store::{AccountKind, Credentials, MailboxUpsert, NewAccount, ServerKey, Store};

use super::*;
use crate::AccountBackend;

/// Two distinct Message-IDs whose pseudo-UIDs are equal (a birthday search;
/// about 2^16 hashes for a 31-bit value).
fn colliding_message_ids() -> (String, String) {
    let mut seen: HashMap<u32, String> = HashMap::new();
    for i in 0u64.. {
        let id = format!("<t134-{i}@collide.test>");
        if let Some(previous) = seen.insert(pseudo_uid(&id), id.clone()) {
            return (previous, id);
        }
    }
    unreachable!("the u64 range holds a collision")
}

fn raw(message_id: &str, subject: &str) -> Vec<u8> {
    format!(
        "From: owner@collide.test\r\nTo: peer@collide.test\r\nSubject: {subject}\r\nMessage-ID: {message_id}\r\nDate: Tue, 08 Dec 2026 10:00:00 +0000\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n{subject} body.\r\n"
    )
    .into_bytes()
}

async fn keeps_both(store: Store) {
    static NEXT: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
    let login = format!(
        "t134-{}-{}-{}",
        std::process::id(),
        NEXT.fetch_add(1, std::sync::atomic::Ordering::Relaxed),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    );
    let account = store
        .create_account(
            &NewAccount {
                kind: AccountKind::Imap,
                host: "collide.invalid",
                port: 993,
                tls: "implicit",
                username: &login,
                sync_policy_json: "{}",
            },
            &Credentials {
                username: login.clone(),
                password: "p".into(),
            },
        )
        .await
        .unwrap();
    // An engine-local Drafts folder and a synced Sent folder: ingest_local
    // writes uidvalidity 0 rows into both.
    let mut boxes = Vec::new();
    for (name, role, uidvalidity, flag) in [
        ("Drafts", "drafts", 0, Flag::Draft),
        ("Sent", "sent", 100, Flag::Seen),
    ] {
        let id = store
            .upsert_mailbox(&MailboxUpsert {
                account_id: &account,
                name,
                role: Some(role),
                uidvalidity,
                uidnext: 1,
                highestmodseq: 0,
                total: 0,
                unread: 0,
                parent_id: None,
            })
            .await
            .unwrap();
        boxes.push((id, name, flag));
    }
    let engine = Engine::new(store);
    let store = engine.store();
    let (first_id, second_id) = colliding_message_ids();
    assert_ne!(first_id, second_id);
    assert_eq!(pseudo_uid(&first_id), pseudo_uid(&second_id));

    for (mailbox, name, flag) in boxes {
        let mbref = RawMailboxRef {
            name: name.to_owned(),
            uidvalidity: 0,
        };
        let local = async |message_id: &str, subject: &str| {
            engine
                .ingest_local(
                    &account,
                    &mailbox,
                    &mbref,
                    message_id,
                    raw(message_id, subject),
                    std::slice::from_ref(&flag),
                )
                .await
                .unwrap()
        };
        let first = local(&first_id, "First").await;
        let second = local(&second_id, "Second").await;
        assert_ne!(
            first, second,
            "{name}: the second local message replaced the first"
        );

        let a = store.get_message(&first).await.unwrap();
        let b = store.get_message(&second).await.unwrap();
        assert_ne!(a.message_id, b.message_id, "{name}");
        let body = |m: &mw_store::Message| {
            let blob = m.blob_ref.clone().expect("local messages keep their body");
            async move { store.get_body(&blob).await.unwrap().unwrap() }
        };
        assert!(
            String::from_utf8(body(&a).await)
                .unwrap()
                .contains("First body."),
            "{name}"
        );
        assert!(
            String::from_utf8(body(&b).await)
                .unwrap()
                .contains("Second body."),
            "{name}"
        );
        assert_eq!((a.uidvalidity, b.uidvalidity), (0, 0), "{name}");
        assert_ne!(a.uid, b.uid, "{name}");
        assert!(
            a.uid % 2 == 1 && b.uid % 2 == 1,
            "{name}: local UIDs stay odd and non-zero"
        );
        assert_eq!(
            store.get_mailbox(&mailbox).await.unwrap().total,
            2,
            "{name}"
        );

        // Filing the same message again (same Message-ID, same bytes) is
        // still one message.
        assert_eq!(local(&second_id, "Second").await, second, "{name}");
        assert_eq!(local(&first_id, "First").await, first, "{name}");
        assert_eq!(
            store.get_mailbox(&mailbox).await.unwrap().total,
            2,
            "{name}"
        );
    }
}

#[tokio::test]
async fn local_message_pseudo_uid_collision_keeps_both_sqlite() {
    keeps_both(Store::open_in_memory(ServerKey::generate()).await.unwrap()).await;
}

#[tokio::test]
async fn local_message_pseudo_uid_collision_keeps_both_postgres() {
    let Some(dsn) = mw_test_gate::pg_dsn() else {
        mw_test_gate::skip(
            "DATABASE_URL_PG and MW_E14_PG_DSN unset: local pseudo-UID collision on PostgreSQL",
        );
        return;
    };
    keeps_both(Store::open(&dsn, ServerKey::generate()).await.unwrap()).await;
}

// ---- t134 part 2: moves without a server-assigned UID ----------------------
//
// A local message has no server UID, and a server without UIDPLUS does not
// report the destination UID of a move. The moved row must then stay
// engine-local (uidvalidity 0): a guessed UID under the destination's real
// UIDVALIDITY could be the UID of a different server message, which a later
// sync would overwrite and a flag change or expunge would act on.

/// Records every server command that names messages; moves report no
/// destination UIDs (no UIDPLUS).
#[derive(Default)]
struct Recording {
    flagged: std::sync::Mutex<Vec<MessageRef>>,
    moved: std::sync::Mutex<Vec<MessageRef>>,
    expunged: std::sync::Mutex<Vec<MessageRef>>,
}

#[async_trait::async_trait]
impl AccountBackend for Recording {
    async fn capabilities(&self) -> crate::backend::Result<crate::backend::BackendCaps> {
        Err(EngineError::Unsupported("capabilities".into()))
    }
    async fn list_mailboxes(&self) -> crate::backend::Result<Vec<crate::backend::RawMailbox>> {
        Ok(Vec::new())
    }
    async fn sync_mailbox(
        &self,
        _: &RawMailboxRef,
        _: &crate::backend::SyncCursor,
    ) -> crate::backend::Result<crate::backend::MailboxDelta> {
        Err(EngineError::Unsupported("sync".into()))
    }
    async fn fetch_raw(&self, _: &[MessageRef]) -> crate::backend::Result<Vec<RawMessage>> {
        Err(EngineError::Unsupported("fetch".into()))
    }
    async fn store_flags(
        &self,
        refs: &[MessageRef],
        _: &[Flag],
        _: &[Flag],
    ) -> crate::backend::Result<()> {
        self.flagged.lock().unwrap().extend_from_slice(refs);
        Ok(())
    }
    async fn move_messages(
        &self,
        refs: &[MessageRef],
        _: &RawMailboxRef,
    ) -> crate::backend::Result<crate::backend::MoveOutcome> {
        self.moved.lock().unwrap().extend_from_slice(refs);
        Ok(crate::backend::MoveOutcome::RederiveByMessageId)
    }
    async fn append(
        &self,
        _: &RawMailboxRef,
        _: &[u8],
        _: &[Flag],
    ) -> crate::backend::Result<MessageRef> {
        Err(EngineError::Unsupported("append".into()))
    }
    async fn expunge_messages(&self, refs: &[MessageRef]) -> crate::backend::Result<()> {
        self.expunged.lock().unwrap().extend_from_slice(refs);
        Ok(())
    }
    async fn watch(
        &self,
        _: crate::backend::ChangeSink,
    ) -> crate::backend::Result<crate::backend::WatchHandle> {
        Err(EngineError::Unsupported("watch".into()))
    }
    fn manages_mailboxes(&self) -> bool {
        true
    }
}

struct NoSubmit;

#[async_trait::async_trait]
impl crate::MailSubmitter for NoSubmit {
    async fn submit(
        &self,
        _: mw_smtp::Outgoing,
    ) -> crate::backend::Result<mw_smtp::SubmissionResult> {
        unreachable!("no submission")
    }
}

const SERVER_UIDVALIDITY: u32 = 100;

struct MoveFixture {
    engine: Engine,
    account: String,
    backend: std::sync::Arc<Recording>,
    /// role → (mailbox id, name); every folder is synced (uidvalidity 100).
    boxes: HashMap<&'static str, (String, &'static str)>,
}

impl MoveFixture {
    async fn open(store: Store) -> Self {
        static NEXT: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
        let login = format!(
            "t134m-{}-{}-{}",
            std::process::id(),
            NEXT.fetch_add(1, std::sync::atomic::Ordering::Relaxed),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        );
        let account = store
            .create_account(
                &NewAccount {
                    kind: AccountKind::Imap,
                    host: "collide.invalid",
                    port: 993,
                    tls: "implicit",
                    username: &login,
                    sync_policy_json: "{}",
                },
                &Credentials {
                    username: login.clone(),
                    password: "p".into(),
                },
            )
            .await
            .unwrap();
        let mut boxes = HashMap::new();
        for (name, role) in [
            ("INBOX", "inbox"),
            ("Drafts", "drafts"),
            ("Archive", "archive"),
            ("Trash", "trash"),
        ] {
            let id = store
                .upsert_mailbox(&MailboxUpsert {
                    account_id: &account,
                    name,
                    role: Some(role),
                    uidvalidity: SERVER_UIDVALIDITY,
                    uidnext: 1,
                    highestmodseq: 0,
                    total: 0,
                    unread: 0,
                    parent_id: None,
                })
                .await
                .unwrap();
            store.save_cursor(&account, &id, "{}").await.unwrap();
            boxes.insert(role, (id, name));
        }
        let engine = Engine::new(store);
        let backend = std::sync::Arc::new(Recording::default());
        engine.register_backend(
            account.clone(),
            crate::account::AccountRuntime::new(
                backend.clone() as std::sync::Arc<dyn AccountBackend>,
                std::sync::Arc::new(NoSubmit) as std::sync::Arc<dyn crate::MailSubmitter>,
                "owner@collide.test",
            ),
        );
        Self {
            engine,
            account,
            backend,
            boxes,
        }
    }

    fn mailbox(&self, role: &str) -> &str {
        &self.boxes[role].0
    }

    async fn send(&self, calls: Value) -> Value {
        let response = self
            .engine
            .handle_jmap(
                &self.account,
                &json!({"using":["urn:ietf:params:jmap:core","urn:ietf:params:jmap:mail"],"methodCalls":calls}),
            )
            .await;
        response["methodResponses"][0][1].clone()
    }

    /// A message the server holds, as a sync ingests it.
    async fn server_message(
        &self,
        role: &str,
        uid: u32,
        message_id: &str,
        subject: &str,
    ) -> String {
        let (mailbox, name) = &self.boxes[role];
        self.engine
            .ingest(
                &self.account,
                mailbox,
                RawMessage {
                    message_ref: MessageRef::Imap {
                        mailbox: RawMailboxRef {
                            name: (*name).to_owned(),
                            uidvalidity: SERVER_UIDVALIDITY,
                        },
                        uidvalidity: SERVER_UIDVALIDITY,
                        uid,
                    },
                    raw: raw(message_id, subject),
                    flags: Vec::new(),
                    internaldate: Some("2026-12-08T09:00:00Z".into()),
                },
            )
            .await
            .unwrap()
    }

    /// No server command named `(SERVER_UIDVALIDITY, uid)`.
    fn never_addressed(&self, uid: u32) {
        let hits = |refs: &[MessageRef]| {
            refs.iter()
                .filter(|r| matches!(r, MessageRef::Imap { uidvalidity, uid: u, .. } if *uidvalidity == SERVER_UIDVALIDITY && *u == uid))
                .count()
        };
        assert_eq!(
            hits(&self.backend.flagged.lock().unwrap()),
            0,
            "a flag change addressed server UID {uid}"
        );
        assert_eq!(
            hits(&self.backend.expunged.lock().unwrap()),
            0,
            "an expunge addressed server UID {uid}"
        );
    }
}

/// The pseudo-UID a move derives for `id` (from its stored Message-ID), i.e.
/// the server UID the old code guessed.
async fn stored_seed(engine: &Engine, id: &str) -> u32 {
    let row = engine.store().get_message(id).await.unwrap();
    pseudo_uid(row.message_id.as_deref().unwrap_or(id))
}

/// The moved message is still the same message with its own body.
async fn assert_intact(engine: &Engine, id: &str, subject: &str) {
    let row = engine.store().get_message(id).await.unwrap();
    let body = engine
        .store()
        .get_body(row.blob_ref.as_deref().unwrap())
        .await
        .unwrap()
        .unwrap();
    assert!(
        String::from_utf8(body)
            .unwrap()
            .contains(&format!("{subject} body.")),
        "{id} lost its content"
    );
}

async fn moved_local_message_never_takes_a_server_uid(store: Store) {
    let f = MoveFixture::open(store).await;
    let message_id = "<t134-moved-local@collide.test>";
    let mbref = RawMailboxRef {
        name: "Drafts".into(),
        uidvalidity: 0,
    };
    let local = f
        .engine
        .ingest_local(
            &f.account,
            f.mailbox("drafts"),
            &mbref,
            message_id,
            raw(message_id, "Local"),
            &[Flag::Draft],
        )
        .await
        .unwrap();
    let derived = stored_seed(&f.engine, &local).await;

    let trash = f.mailbox("trash").to_owned();
    let set = f.send(json!([["Email/set", {"accountId": f.account, "update": {local.clone(): {"mailboxIds": {trash.clone(): true}}}}, "m"]])).await;
    assert!(set["updated"].get(&local).is_some(), "{set}");
    let row = f.engine.store().get_message(&local).await.unwrap();
    assert_eq!(row.mailbox_id, trash);
    assert_eq!(
        row.uidvalidity, 0,
        "a moved local message must stay engine-local"
    );
    assert!(row.uid % 2 == 1);
    assert!(
        f.backend.moved.lock().unwrap().is_empty(),
        "a local message has nothing to move upstream"
    );

    // The server's Trash holds a different message at the UID a guess would
    // have used; the sync must store it as its own message.
    let server = f
        .server_message("trash", derived, "<t134-server@collide.test>", "Server")
        .await;
    assert_ne!(server, local, "the sync overwrote the moved local message");
    assert_intact(&f.engine, &local, "Local").await;
    assert_intact(&f.engine, &server, "Server").await;

    // A flag change and a destroy of the local message stay local.
    let flag = f.send(json!([["Email/set", {"accountId": f.account, "update": {local.clone(): {"keywords/$flagged": true}}}, "f"]])).await;
    assert!(flag["updated"].get(&local).is_some(), "{flag}");
    let destroy = f
        .send(json!([["Email/set", {"accountId": f.account, "destroy": [local.clone()]}, "d"]]))
        .await;
    assert!(
        destroy["destroyed"]
            .as_array()
            .is_some_and(|ids| ids.contains(&json!(local))),
        "{destroy}"
    );
    f.never_addressed(derived);
    assert_intact(&f.engine, &server, "Server").await;
}

async fn non_uidplus_move_stays_local_until_sync_adopts_it(store: Store) {
    let f = MoveFixture::open(store).await;
    let message_id = "<t134-upstream@collide.test>";
    let original = f.server_message("inbox", 5, message_id, "Upstream").await;
    let archive = f.mailbox("archive").to_owned();
    let set = f.send(json!([["Email/set", {"accountId": f.account, "update": {original.clone(): {"mailboxIds": {archive.clone(): true}}}}, "m"]])).await;
    assert!(set["updated"].get(&original).is_some(), "{set}");
    assert_eq!(
        f.backend.moved.lock().unwrap().len(),
        1,
        "the move goes to the server"
    );
    let row = f.engine.store().get_message(&original).await.unwrap();
    assert_eq!(
        (row.mailbox_id.as_str(), row.uidvalidity),
        (archive.as_str(), 0),
        "no destination UID was reported"
    );

    // A different message at the UID a guess would have used stays separate.
    let derived = stored_seed(&f.engine, &original).await;
    let other = f
        .server_message("archive", derived, "<t134-other@collide.test>", "Other")
        .await;
    assert_ne!(other, original, "the sync overwrote the moved message");
    assert_intact(&f.engine, &original, "Upstream").await;

    // A flag change before the sync knows the new UID stays local.
    let flag = f.send(json!([["Email/set", {"accountId": f.account, "update": {original.clone(): {"keywords/$flagged": true}}}, "f"]])).await;
    assert!(flag["updated"].get(&original).is_some(), "{flag}");
    f.never_addressed(derived);

    // The sync then finds the moved message under its real UID and adopts
    // the same row (same Message-ID, date and size).
    let synced = f
        .server_message("archive", 42, message_id, "Upstream")
        .await;
    assert_eq!(synced, original, "the moved message was listed twice");
    let row = f.engine.store().get_message(&original).await.unwrap();
    assert_eq!((row.uidvalidity, row.uid), (SERVER_UIDVALIDITY, 42));
    assert_eq!(
        f.engine.store().get_mailbox(&archive).await.unwrap().total,
        2
    );
}

async fn emptied_local_message_never_takes_a_server_uid(store: Store) {
    let f = MoveFixture::open(store).await;
    let message_id = "<t134-emptied@collide.test>";
    let mbref = RawMailboxRef {
        name: "Drafts".into(),
        uidvalidity: 0,
    };
    let local = f
        .engine
        .ingest_local(
            &f.account,
            f.mailbox("drafts"),
            &mbref,
            message_id,
            raw(message_id, "Emptied"),
            &[Flag::Draft],
        )
        .await
        .unwrap();
    let derived = stored_seed(&f.engine, &local).await;
    let drafts = f.mailbox("drafts").to_owned();
    let trash = f.mailbox("trash").to_owned();
    let emptied = f.send(json!([["Mailbox/empty", {"accountId": f.account, "mailboxId": drafts, "outcome": "trash", "expectedTotal": 1}, "e"]])).await;
    assert_eq!(emptied["processed"], json!(1), "{emptied}");
    let row = f.engine.store().get_message(&local).await.unwrap();
    assert_eq!(
        (row.mailbox_id.as_str(), row.uidvalidity),
        (trash.as_str(), 0)
    );
    let server = f
        .server_message(
            "trash",
            derived,
            "<t134-server-trash@collide.test>",
            "Server",
        )
        .await;
    assert_ne!(
        server, local,
        "the sync overwrote the emptied local message"
    );
    assert_intact(&f.engine, &local, "Emptied").await;
    let destroy = f
        .send(json!([["Email/set", {"accountId": f.account, "destroy": [local.clone()]}, "d"]]))
        .await;
    assert!(
        destroy["destroyed"]
            .as_array()
            .is_some_and(|ids| ids.contains(&json!(local))),
        "{destroy}"
    );
    f.never_addressed(derived);
    assert_intact(&f.engine, &server, "Server").await;
}

async fn pg_store(what: &str) -> Option<Store> {
    let Some(dsn) = mw_test_gate::pg_dsn() else {
        mw_test_gate::skip(format!(
            "DATABASE_URL_PG and MW_E14_PG_DSN unset: {what} on PostgreSQL"
        ));
        return None;
    };
    Some(Store::open(&dsn, ServerKey::generate()).await.unwrap())
}

async fn sqlite_store() -> Store {
    Store::open_in_memory(ServerKey::generate()).await.unwrap()
}

#[tokio::test]
async fn moved_local_message_never_takes_a_server_uid_sqlite() {
    moved_local_message_never_takes_a_server_uid(sqlite_store().await).await;
}

#[tokio::test]
async fn moved_local_message_never_takes_a_server_uid_postgres() {
    if let Some(store) = pg_store("moved local message UID").await {
        moved_local_message_never_takes_a_server_uid(store).await;
    }
}

#[tokio::test]
async fn non_uidplus_move_stays_local_until_sync_adopts_it_sqlite() {
    non_uidplus_move_stays_local_until_sync_adopts_it(sqlite_store().await).await;
}

#[tokio::test]
async fn non_uidplus_move_stays_local_until_sync_adopts_it_postgres() {
    if let Some(store) = pg_store("non-UIDPLUS move").await {
        non_uidplus_move_stays_local_until_sync_adopts_it(store).await;
    }
}

#[tokio::test]
async fn emptied_local_message_never_takes_a_server_uid_sqlite() {
    emptied_local_message_never_takes_a_server_uid(sqlite_store().await).await;
}

#[tokio::test]
async fn emptied_local_message_never_takes_a_server_uid_postgres() {
    if let Some(store) = pg_store("emptied local message UID").await {
        emptied_local_message_never_takes_a_server_uid(store).await;
    }
}
