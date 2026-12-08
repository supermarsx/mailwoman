//! t134: a local draft or Sent copy is stored at `(mailbox, uidvalidity 0,
//! pseudo_uid(Message-ID))`, and `pseudo_uid` keeps 31 bits of a hash. Two
//! Message-IDs with the same pseudo-UID in one mailbox must give two messages;
//! the second save must never replace the first one's row.
use std::collections::HashMap;

use mw_store::{AccountKind, Credentials, MailboxUpsert, NewAccount, ServerKey, Store};

use super::*;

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
