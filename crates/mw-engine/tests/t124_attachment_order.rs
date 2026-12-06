//! t124 — the order and the names of a composition's attachments are the
//! client's: `Email/set` create with attachments `[c, "Résumé final.pdf"
//! (the blob of a.pdf under a new name), b]` must store a message whose
//! attachment parts are in exactly that order, each with the declared name as
//! its `Content-Disposition` filename, and with the bytes of the blob it
//! referenced. Renaming and reordering in the composer change nothing else.
//!
//! Harness copied from `t14_attach.rs` (scripted backend, in-memory store).

use std::collections::HashMap;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};

use async_trait::async_trait;
use serde_json::{Value, json};

use mw_engine::account::AccountRuntime;
use mw_engine::backend::{
    AccountBackend, BackendCaps, ChangeSink, Flag, MailboxDelta, MailboxRole, MessageRef,
    MoveOutcome, RawMailbox, RawMailboxRef, RawMessage, Result, SyncCursor, WatchHandle,
};
use mw_engine::{Engine, MailSubmitter};
use mw_smtp::{Outgoing, SubmissionResult};
use mw_store::{AccountKind, Credentials, FsUploadBackend, NewAccount, ServerKey, Store};

const UIDVALIDITY: u32 = 100;

type ScriptMsg = (u32, Vec<u8>, Vec<Flag>, String);

struct Scripted {
    mailboxes: Vec<(String, MailboxRole)>,
    messages: HashMap<String, Vec<ScriptMsg>>,
}

struct FakeBackend {
    state: Mutex<Scripted>,
}

impl FakeBackend {
    fn new() -> Self {
        let mailboxes = vec![
            ("INBOX".to_string(), MailboxRole::Inbox),
            ("Drafts".to_string(), MailboxRole::Drafts),
        ];
        let mut messages: HashMap<String, Vec<ScriptMsg>> = HashMap::new();
        messages.insert(
            "INBOX".to_string(),
            vec![(1, seed_msg(), vec![], "2026-07-01T09:00:00Z".into())],
        );
        Self {
            state: Mutex::new(Scripted {
                mailboxes,
                messages,
            }),
        }
    }
}

#[async_trait]
impl AccountBackend for FakeBackend {
    async fn capabilities(&self) -> Result<BackendCaps> {
        Ok(BackendCaps {
            uidplus: true,
            r#move: true,
            special_use: true,
            ..BackendCaps::default()
        })
    }

    async fn list_mailboxes(&self) -> Result<Vec<RawMailbox>> {
        let st = self.state.lock().unwrap();
        Ok(st
            .mailboxes
            .iter()
            .map(|(name, role)| {
                let total = st.messages.get(name).map(|m| m.len()).unwrap_or(0) as u32;
                RawMailbox {
                    mailbox_ref: RawMailboxRef {
                        name: name.clone(),
                        uidvalidity: UIDVALIDITY,
                    },
                    role: *role,
                    parent: None,
                    uidnext: total + 1,
                    highestmodseq: 0,
                    total,
                    unread: total,
                }
            })
            .collect())
    }

    async fn sync_mailbox(
        &self,
        mbox: &RawMailboxRef,
        cursor: &SyncCursor,
    ) -> Result<MailboxDelta> {
        let uidnext_from = match cursor {
            SyncCursor::UidWindow { uidnext, .. } => *uidnext,
            _ => 1,
        };
        let st = self.state.lock().unwrap();
        let msgs = st.messages.get(&mbox.name).cloned().unwrap_or_default();
        let added: Vec<MessageRef> = msgs
            .iter()
            .filter(|(uid, ..)| *uid >= uidnext_from)
            .map(|(uid, ..)| MessageRef::Imap {
                mailbox: mbox.clone(),
                uidvalidity: UIDVALIDITY,
                uid: *uid,
            })
            .collect();
        let max_uid = msgs.iter().map(|(u, ..)| *u).max().unwrap_or(0);
        Ok(MailboxDelta {
            added,
            flag_changes: Vec::new(),
            removed: Vec::new(),
            next_cursor: SyncCursor::UidWindow {
                uidvalidity: UIDVALIDITY,
                uidnext: max_uid + 1,
            },
        })
    }

    async fn fetch_raw(&self, refs: &[MessageRef]) -> Result<Vec<RawMessage>> {
        let st = self.state.lock().unwrap();
        let mut out = Vec::new();
        for r in refs {
            let MessageRef::Imap { mailbox, uid, .. } = r else {
                continue;
            };
            if let Some(msgs) = st.messages.get(&mailbox.name)
                && let Some((_, raw, flags, internaldate)) = msgs.iter().find(|(u, ..)| u == uid)
            {
                out.push(RawMessage {
                    message_ref: r.clone(),
                    raw: raw.clone(),
                    flags: flags.clone(),
                    internaldate: Some(internaldate.clone()),
                });
            }
        }
        Ok(out)
    }

    async fn store_flags(&self, _r: &[MessageRef], _a: &[Flag], _rm: &[Flag]) -> Result<()> {
        Ok(())
    }

    async fn move_messages(&self, _r: &[MessageRef], _to: &RawMailboxRef) -> Result<MoveOutcome> {
        Ok(MoveOutcome::Uidplus {
            uidvalidity: UIDVALIDITY,
            uids: vec![9001],
        })
    }

    async fn append(&self, mbox: &RawMailboxRef, raw: &[u8], flags: &[Flag]) -> Result<MessageRef> {
        let mut st = self.state.lock().unwrap();
        let entry = st.messages.entry(mbox.name.clone()).or_default();
        let uid = entry.iter().map(|(u, ..)| *u).max().unwrap_or(0) + 1;
        entry.push((
            uid,
            raw.to_vec(),
            flags.to_vec(),
            "2026-07-10T09:00:00Z".into(),
        ));
        Ok(MessageRef::Imap {
            mailbox: mbox.clone(),
            uidvalidity: UIDVALIDITY,
            uid,
        })
    }

    async fn watch(&self, _sink: ChangeSink) -> Result<WatchHandle> {
        let (tx, _rx) = tokio::sync::watch::channel(false);
        Ok(WatchHandle::new(tx))
    }
}

struct FakeSubmitter {
    calls: AtomicUsize,
}

#[async_trait]
impl MailSubmitter for FakeSubmitter {
    async fn submit(&self, msg: Outgoing) -> Result<SubmissionResult> {
        self.calls.fetch_add(1, Ordering::SeqCst);
        Ok(SubmissionResult {
            accepted: msg.rcpt_to,
            rejected: Vec::new(),
        })
    }
}

/// One message with three attachments, in the order a.pdf, b.txt, c.png.
fn seed_msg() -> Vec<u8> {
    concat!(
        "Message-ID: <three@x>\r\n",
        "From: alice@example.org\r\n",
        "To: me@example.org\r\n",
        "Subject: Three files\r\n",
        "Date: Wed, 01 Jul 2026 09:00:00 +0000\r\n",
        "MIME-Version: 1.0\r\n",
        "Content-Type: multipart/mixed; boundary=\"b1\"\r\n",
        "\r\n",
        "--b1\r\n",
        "Content-Type: text/plain; charset=utf-8\r\n",
        "\r\n",
        "Three files attached\r\n",
        "--b1\r\n",
        "Content-Type: application/pdf; name=\"a.pdf\"\r\n",
        "Content-Disposition: attachment; filename=\"a.pdf\"\r\n",
        "Content-Transfer-Encoding: base64\r\n",
        "\r\n",
        "JVBERi0xLjQK\r\n",
        "--b1\r\n",
        "Content-Type: text/plain; name=\"b.txt\"\r\n",
        "Content-Disposition: attachment; filename=\"b.txt\"\r\n",
        "Content-Transfer-Encoding: base64\r\n",
        "\r\n",
        "YnJhdm8gYnl0ZXM=\r\n",
        "--b1\r\n",
        "Content-Type: image/png; name=\"c.png\"\r\n",
        "Content-Disposition: attachment; filename=\"c.png\"\r\n",
        "Content-Transfer-Encoding: base64\r\n",
        "\r\n",
        "iVBORw0KGgo=\r\n",
        "--b1--\r\n",
    )
    .as_bytes()
    .to_vec()
}

const A_BYTES: &[u8] = b"%PDF-1.4\n";
const B_BYTES: &[u8] = b"bravo bytes";
const C_BYTES: &[u8] = b"\x89PNG\r\n\x1a\n";

struct Harness {
    engine: Arc<Engine>,
    account_id: String,
}

async fn setup() -> Harness {
    // The inline image of the second test is an uploaded blob; uploads go to a
    // directory of this test run, left for the operating system's temp cleanup.
    let unique = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    let uploads = std::env::temp_dir().join(format!("mw-t124-uploads-{unique}"));
    let store = Store::open_in_memory(ServerKey::generate())
        .await
        .unwrap()
        .with_upload_backend(Arc::new(FsUploadBackend::new(uploads)));
    let account_id = store
        .create_account(
            &NewAccount {
                kind: AccountKind::Imap,
                host: "imap.example.org",
                port: 993,
                tls: "implicit",
                username: "me@example.org",
                sync_policy_json: "{}",
            },
            &Credentials {
                username: "me@example.org".into(),
                password: "pw".into(),
            },
        )
        .await
        .unwrap();
    let engine = Arc::new(Engine::new(store));
    let submitter = Arc::new(FakeSubmitter {
        calls: AtomicUsize::new(0),
    });
    let backend = FakeBackend::new();
    engine.register_backend(
        account_id.clone(),
        AccountRuntime::new(
            Arc::new(backend) as Arc<dyn AccountBackend>,
            submitter.clone() as Arc<dyn MailSubmitter>,
            "me@example.org",
        ),
    );
    Harness { engine, account_id }
}

async fn jmap(h: &Harness, calls: Value) -> Value {
    h.engine
        .handle_jmap(&h.account_id, &json!({ "methodCalls": calls }))
        .await
}

fn result<'a>(resp: &'a Value, call_id: &str) -> &'a Value {
    resp["methodResponses"]
        .as_array()
        .unwrap()
        .iter()
        .find(|r| r[2] == call_id)
        .map(|r| &r[1])
        .unwrap_or(&Value::Null)
}

/// The blob ids of the seeded message's attachments, by file name.
async fn seeded_blobs(h: &Harness) -> HashMap<String, String> {
    let mb = jmap(h, json!([["Mailbox/get", {}, "mb"]])).await;
    let inbox = result(&mb, "mb")["list"]
        .as_array()
        .unwrap()
        .iter()
        .find(|m| m["role"] == "inbox")
        .unwrap()["id"]
        .as_str()
        .unwrap()
        .to_string();
    let q = jmap(
        h,
        json!([[
            "Email/query",
            { "filter": { "inMailbox": inbox, "hasAttachment": true } },
            "q"
        ]]),
    )
    .await;
    let id = result(&q, "q")["ids"][0].as_str().unwrap().to_string();
    let g = jmap(
        h,
        json!([[
            "Email/get",
            { "ids": [id], "properties": ["attachments"] },
            "g"
        ]]),
    )
    .await;
    result(&g, "g")["list"][0]["attachments"]
        .as_array()
        .expect("seeded attachments")
        .iter()
        .map(|part| {
            (
                part["name"].as_str().unwrap().to_string(),
                part["blobId"].as_str().unwrap().to_string(),
            )
        })
        .collect()
}

/// The raw bytes of the message an `Email/set` create stored.
async fn created_raw(h: &Harness, set: &Value, key: &str) -> Vec<u8> {
    let response = result(set, "s");
    assert!(
        response.get("notCreated").is_none_or(Value::is_null),
        "no notCreated expected: {response:?}"
    );
    let blob_id = response["created"][key]["blobId"]
        .as_str()
        .expect("created message blobId");
    h.engine
        .fetch_blob(&h.account_id, blob_id)
        .await
        .unwrap()
        .expect("created message blob resolves")
        .bytes
}

/// Asserts that the attachment parts of `raw` whose names are in `expected`
/// appear in exactly that order, each with that `Content-Disposition`
/// filename and those bytes.
fn assert_attachments(raw: &[u8], expected: &[(&str, &str, &[u8])]) {
    let parsed = mw_mime::parse(raw).expect("re-parse composed message");
    let wanted: Vec<&str> = expected.iter().map(|(name, ..)| *name).collect();
    let found: Vec<_> = parsed
        .email
        .attachments
        .iter()
        .filter(|part| {
            part.name
                .as_deref()
                .is_some_and(|name| wanted.contains(&name))
        })
        .collect();
    let names: Vec<&str> = found
        .iter()
        .map(|part| part.name.as_deref().unwrap())
        .collect();
    assert_eq!(names, wanted, "attachment order and names");
    for (part, (name, content_type, bytes)) in found.iter().zip(expected) {
        assert_eq!(
            part.r#type.as_deref(),
            Some(*content_type),
            "type of {name}"
        );
        let part_id: u32 = part.part_id.as_deref().unwrap().parse().unwrap();
        let blob = mw_mime::part_blob(raw, part_id).expect("decode attachment part");
        assert_eq!(blob.filename.as_deref(), Some(*name), "filename of {name}");
        assert_eq!(blob.bytes, *bytes, "bytes of {name}");
    }
    // The part ids rise with the position: the parts are in this order in the message itself.
    let ids: Vec<u32> = found
        .iter()
        .map(|part| part.part_id.as_deref().unwrap().parse().unwrap())
        .collect();
    assert!(
        ids.windows(2).all(|pair| pair[0] < pair[1]),
        "part order: {ids:?}"
    );
}

const RENAMED: &str = "R\u{e9}sum\u{e9} final.pdf";

/// A 200-character name with a non-ASCII letter in it.
fn long_name() -> String {
    format!("{}\u{e9}.txt", "n".repeat(195))
}

#[tokio::test]
async fn renamed_and_reordered_attachments_are_stored_in_that_order_under_those_names() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let blobs = seeded_blobs(&h).await;
    let long = long_name();
    assert_eq!(long.chars().count(), 200);

    // The composer's list after a rename (a.pdf) and two moves: c, a, b.
    let set = jmap(
        &h,
        json!([[
            "Email/set",
            {
                "create": {
                    "draft1": {
                        "to": [{ "email": "boss@example.org" }],
                        "subject": "Reordered",
                        "textBody": [{ "partId": "t", "type": "text/plain" }],
                        "bodyValues": { "t": { "value": "three files" } },
                        "attachments": [
                            { "blobId": blobs["c.png"], "type": "image/png", "name": "c.png", "size": C_BYTES.len(), "disposition": "attachment" },
                            { "blobId": blobs["a.pdf"], "type": "application/pdf", "name": RENAMED, "size": A_BYTES.len(), "disposition": "attachment" },
                            { "blobId": blobs["b.txt"], "type": "text/plain", "name": long, "size": B_BYTES.len(), "disposition": "attachment" }
                        ]
                    }
                }
            },
            "s"
        ]]),
    )
    .await;

    let raw = created_raw(&h, &set, "draft1").await;
    assert_attachments(
        &raw,
        &[
            ("c.png", "image/png", C_BYTES),
            (RENAMED, "application/pdf", A_BYTES),
            (long.as_str(), "text/plain", B_BYTES),
        ],
    );
    // The names the blobs had are gone: the declared name wins.
    let parsed = mw_mime::parse(&raw).unwrap();
    assert!(
        parsed
            .email
            .attachments
            .iter()
            .all(|part| !matches!(part.name.as_deref(), Some("a.pdf" | "b.txt"))),
        "the stored names must be the declared ones"
    );
}

#[tokio::test]
async fn the_order_and_names_hold_with_an_inline_image_in_the_body() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let blobs = seeded_blobs(&h).await;
    let image = h
        .engine
        .store_upload(&h.account_id, "image/png", C_BYTES)
        .await
        .unwrap();
    let cid = "logo-1@inline.invalid";

    // The web client sends the regular attachments first, in list order, then the inline parts.
    let set = jmap(
        &h,
        json!([[
            "Email/set",
            {
                "create": {
                    "draft1": {
                        "to": [{ "email": "boss@example.org" }],
                        "subject": "Reordered with a picture",
                        "htmlBody": [{ "partId": "body", "type": "text/html" }],
                        "bodyValues": { "body": { "value": format!("<p>three files</p><img src=\"cid:{cid}\">") } },
                        "attachments": [
                            { "blobId": blobs["b.txt"], "type": "text/plain", "name": "b.txt", "size": B_BYTES.len(), "disposition": "attachment" },
                            { "blobId": blobs["c.png"], "type": "image/png", "name": "c.png", "size": C_BYTES.len(), "disposition": "attachment" },
                            { "blobId": blobs["a.pdf"], "type": "application/pdf", "name": RENAMED, "size": A_BYTES.len(), "disposition": "attachment" },
                            { "blobId": image, "cid": cid, "disposition": "inline", "type": "image/png", "name": "inline-logo.png" }
                        ]
                    }
                }
            },
            "s"
        ]]),
    )
    .await;

    let raw = created_raw(&h, &set, "draft1").await;
    assert_attachments(
        &raw,
        &[
            ("b.txt", "text/plain", B_BYTES),
            ("c.png", "image/png", C_BYTES),
            (RENAMED, "application/pdf", A_BYTES),
        ],
    );
    let text = String::from_utf8_lossy(&raw);
    assert!(
        text.contains(&format!("Content-ID: <{cid}>")),
        "the inline image is a part with its Content-ID"
    );
}
