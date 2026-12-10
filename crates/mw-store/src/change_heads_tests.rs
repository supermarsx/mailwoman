//! t121-e5: per-type head rows (`change_heads`, migration 0142) on SQLite and,
//! with `MW_TEST_PG` / `DATABASE_URL_PG`, PostgreSQL (a schema of its own per
//! test). Every change writer keeps the head at the newest state of the log;
//! state readers return the head; concurrent writers on two `Store` handles
//! get unique, gap-free states; the migration seeds heads from the log and the
//! retention checkpoint.
use crate::backend::q;
use crate::{AccountKind, Credentials, MailboxUpsert, MessageUpsert, NewAccount, ServerKey, Store};

fn pg_dsn() -> Option<String> {
    std::env::var("DATABASE_URL_PG")
        .ok()
        .or_else(|| std::env::var("MW_TEST_PG").ok())
        .filter(|s| !s.trim().is_empty())
}

/// A migrated PostgreSQL schema of its own; dropped by [`PgSchema::drop`].
struct PgSchema {
    admin: sqlx::PgPool,
    url: String,
    name: String,
}

impl PgSchema {
    async fn new(prefix: &str) -> Option<Self> {
        let Some(dsn) = pg_dsn() else {
            mw_test_gate::skip(format!(
                "[mw-store] {prefix}: PostgreSQL leg (set DATABASE_URL_PG or MW_TEST_PG)"
            ));
            return None;
        };
        let name = format!("{prefix}_{}", uuid::Uuid::new_v4().simple());
        let admin = sqlx::postgres::PgPoolOptions::new()
            .max_connections(1)
            .connect(&dsn)
            .await
            .unwrap();
        sqlx::query(&format!("CREATE SCHEMA {name}"))
            .execute(&admin)
            .await
            .unwrap();
        let sep = if dsn.contains('?') { '&' } else { '?' };
        let url = format!("{dsn}{sep}options=-c%20search_path%3D{name}");
        Some(Self { admin, url, name })
    }

    async fn store(&self) -> Store {
        Store::open(&self.url, ServerKey::from_bytes(&[7u8; 32]).unwrap())
            .await
            .unwrap()
    }

    async fn drop(self) {
        sqlx::query(&format!("DROP SCHEMA {} CASCADE", self.name))
            .execute(&self.admin)
            .await
            .unwrap();
    }
}

async fn account(s: &Store) -> (String, String, String) {
    let username = format!("heads-{}", crate::seal::random_token());
    let account = s
        .create_account(
            &NewAccount {
                kind: AccountKind::Imap,
                host: "h",
                port: 993,
                tls: "implicit",
                username: &username,
                sync_policy_json: "{}",
            },
            &Credentials {
                username: username.clone(),
                password: "p".into(),
            },
        )
        .await
        .unwrap();
    let mut boxes = Vec::new();
    for (name, role) in [("INBOX", "inbox"), ("Archive", "archive")] {
        boxes.push(
            s.upsert_mailbox(&MailboxUpsert {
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

async fn ingest(s: &Store, account: &str, mailbox: &str, uid: u32) -> String {
    let raw = format!("Message-ID: <h{uid}@x>\r\nSubject: s{uid}\r\n\r\nbody {uid}");
    s.ingest_message_with_body(
        &MessageUpsert {
            account_id: account,
            mailbox_id: mailbox,
            uid,
            uidvalidity: 100,
            message_id: None,
            thread_id: None,
            internaldate: Some("2026-12-08T00:00:00Z"),
            size: raw.len() as u64,
            flags_json: "[]",
            envelope: None,
            blob_ref: None,
        },
        raw.as_bytes(),
    )
    .await
    .unwrap()
    .stable_id
}

async fn logged_max(s: &Store, account: &str, kind: &str) -> u64 {
    q("SELECT COALESCE(MAX(state),0) AS n FROM changes WHERE account_id=?1 AND type=?2")
        .bind(account)
        .bind(kind)
        .fetch_one(&s.backend)
        .await
        .unwrap()
        .get_i64("n") as u64
}

/// After each writer: the reader returns the log's newest state, and the
/// audit finds no difference.
async fn heads_follow_every_writer(s: &Store) {
    let (a, inbox, archive) = account(s).await;
    let check = async |what: &str| {
        for kind in ["Email", "Mailbox"] {
            assert_eq!(
                s.current_state(&a, kind).await.unwrap(),
                logged_max(s, &a, kind).await,
                "{what}: {kind}"
            );
        }
        let counters = s.current_core_mail_states(&a).await.unwrap();
        assert_eq!(
            counters.get("Email").copied().unwrap_or(0),
            logged_max(s, &a, "Email").await,
            "{what}: counters"
        );
        assert_eq!(
            s.change_head_mismatches().await.unwrap(),
            vec![],
            "{what}: audit"
        );
    };
    check("empty").await;
    let one = ingest(s, &a, &inbox, 1).await;
    let two = ingest(s, &a, &inbox, 2).await;
    check("ingest").await;
    let state = s.record_change(&a, "Email", &one, "updated").await.unwrap();
    assert_eq!(state, logged_max(s, &a, "Email").await);
    check("record_change").await;
    let state = s
        .record_changes(&a, "Email", &[one.clone(), two.clone()], "updated")
        .await
        .unwrap();
    assert_eq!(s.current_state(&a, "Email").await.unwrap(), state);
    check("record_changes").await;
    let (written, state) = s
        .set_flags_batch_recorded(
            &a,
            &[
                (one.clone(), "[\"$seen\"]".to_owned()),
                (two.clone(), "[\"$flagged\"]".to_owned()),
            ],
            "updated",
        )
        .await
        .unwrap();
    assert_eq!(written, vec![true, true]);
    assert_eq!(state, Some(s.current_state(&a, "Email").await.unwrap()));
    check("flags").await;
    let message = s.get_message(&one).await.unwrap();
    assert!(
        s.relocate_message_if_current_recorded(&message, &archive, 7, 100)
            .await
            .unwrap()
    );
    check("move").await;
    let message = s.get_message(&two).await.unwrap();
    assert_eq!(
        s.delete_messages_if_current_recorded(&a, &[message], true)
            .await
            .unwrap(),
        vec![true]
    );
    check("destroy").await;
    let three = ingest(s, &a, &inbox, 3).await;
    let message = s.get_message(&three).await.unwrap();
    assert!(s.delete_synced_message_if_source(&message).await.unwrap());
    check("synced delete").await;
    // A type the account never wrote reads 0 and starts at 1.
    assert_eq!(s.current_state(&a, "EmailSubmission").await.unwrap(), 0);
    assert_eq!(
        s.record_change(&a, "EmailSubmission", "sub", "created")
            .await
            .unwrap(),
        1
    );
    assert_eq!(s.current_state(&a, "EmailSubmission").await.unwrap(), 1);
    check("first of a type").await;
}

#[tokio::test]
async fn heads_follow_every_writer_sqlite() {
    heads_follow_every_writer(&Store::open_in_memory(ServerKey::generate()).await.unwrap()).await;
}

#[tokio::test]
async fn heads_follow_every_writer_postgres() {
    let Some(pg) = PgSchema::new("t121_e5_writers").await else {
        return;
    };
    heads_follow_every_writer(&pg.store().await).await;
    pg.drop().await;
}

/// Two `Store` handles (two pools), eight tasks, each appending single and
/// batched changes and flag writes on one account: every state is used by
/// one append only, the states have no gap, and the head equals the newest.
#[tokio::test]
async fn concurrent_writers_get_unique_gap_free_states_postgres() {
    let Some(pg) = PgSchema::new("t121_e5_two_writers").await else {
        return;
    };
    let first = pg.store().await;
    let second = pg.store().await;
    let (a, inbox, _) = account(&first).await;
    let mut ids = Vec::new();
    for uid in 1..=8 {
        ids.push(ingest(&first, &a, &inbox, uid).await);
    }
    let mut tasks = Vec::new();
    for (t, id) in ids.into_iter().enumerate() {
        let store = if t.is_multiple_of(2) {
            first.clone()
        } else {
            second.clone()
        };
        let a = a.clone();
        tasks.push(tokio::spawn(async move {
            let mut states = Vec::new();
            for n in 0..40usize {
                let state = match n % 3 {
                    0 => store
                        .record_change(&a, "Email", &id, "updated")
                        .await
                        .unwrap(),
                    1 => store
                        .record_changes(&a, "Email", &[id.clone(), format!("other-{t}")], "updated")
                        .await
                        .unwrap(),
                    _ => {
                        let flags = if n.is_multiple_of(2) {
                            "[\"$seen\"]"
                        } else {
                            "[]"
                        };
                        store
                            .set_flags_batch_recorded(
                                &a,
                                &[(id.clone(), flags.to_owned())],
                                "updated",
                            )
                            .await
                            .unwrap()
                            .1
                            .unwrap()
                    }
                };
                states.push(state);
            }
            states
        }));
    }
    let mut all = Vec::new();
    for task in tasks {
        all.extend(task.await.unwrap());
    }
    let mut sorted = all.clone();
    sorted.sort_unstable();
    sorted.dedup();
    assert_eq!(sorted.len(), all.len(), "each append has its own state");
    let distinct: Vec<i64> =
        q("SELECT DISTINCT state FROM changes WHERE account_id=?1 AND type='Email' ORDER BY state")
            .bind(&a)
            .fetch_all(&first.backend)
            .await
            .unwrap()
            .iter()
            .map(|r| r.get_i64("state"))
            .collect();
    let first_state = distinct[0];
    assert_eq!(
        distinct,
        (first_state..first_state + distinct.len() as i64).collect::<Vec<_>>(),
        "no gap"
    );
    assert_eq!(
        first.current_state(&a, "Email").await.unwrap(),
        *distinct.last().unwrap() as u64
    );
    assert_eq!(first.change_head_mismatches().await.unwrap(), vec![]);
    pg.drop().await;
}

/// SQLite: a database at the schema before 0142 with change rows and a
/// retention checkpoint, opened the way the server does: the heads continue
/// where the log and the checkpoint are.
#[tokio::test]
async fn migration_seeds_heads_from_log_and_checkpoint_sqlite() {
    let pool = sqlx::sqlite::SqlitePoolOptions::new()
        .max_connections(1)
        .connect("sqlite::memory:")
        .await
        .unwrap();
    let mut migrator = sqlx::migrate!("./migrations");
    migrator.migrations.to_mut().retain(|m| m.version < 142);
    migrator.run(&pool).await.unwrap();
    let before = Store {
        backend: crate::backend::Backend::Sqlite(pool.clone().into()),
        key: ServerKey::from_bytes(&[9u8; 32]).unwrap(),
        cache_id: uuid::Uuid::new_v4(),
        background_database: Default::default(),
        uploads: crate::upload::fail_closed_backend(),
    };
    let username = format!("seed-{}", crate::seal::random_token());
    let a = before
        .create_account(
            &NewAccount {
                kind: AccountKind::Imap,
                host: "h",
                port: 993,
                tls: "implicit",
                username: &username,
                sync_policy_json: "{}",
            },
            &Credentials {
                username: username.clone(),
                password: "p".into(),
            },
        )
        .await
        .unwrap();
    for (kind, state) in [("Email", 5i64), ("Email", 7), ("Mailbox", 3)] {
        q("INSERT INTO changes(account_id,type,state,stable_id,op,at) VALUES(?1,?2,?3,'x','updated','2026-12-08T00:00:00Z')")
            .bind(&a).bind(kind).bind(state).execute(&before.backend).await.unwrap();
    }
    // Pruned history: the checkpoint is ahead of the retained rows.
    q("INSERT INTO change_log_checkpoint(account_id,type,head_state,pruned_through) VALUES(?1,'Thread',11,11)")
        .bind(&a).execute(&before.backend).await.unwrap();
    let after = Store::init_sqlite(pool, ServerKey::from_bytes(&[9u8; 32]).unwrap())
        .await
        .unwrap();
    assert_eq!(after.current_state(&a, "Email").await.unwrap(), 7);
    assert_eq!(after.current_state(&a, "Mailbox").await.unwrap(), 3);
    assert_eq!(after.current_state(&a, "Thread").await.unwrap(), 11);
    assert_eq!(
        after
            .record_change(&a, "Thread", "t", "updated")
            .await
            .unwrap(),
        12
    );
    assert_eq!(
        after
            .record_change(&a, "Email", "e", "updated")
            .await
            .unwrap(),
        8
    );
    assert_eq!(after.change_head_mismatches().await.unwrap(), vec![]);
}
