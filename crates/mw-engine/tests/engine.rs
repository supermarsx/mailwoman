//! Engine integration tests driving the JMAP surface over a deterministic,
//! in-process [`FakeBackend`] — no live server (plan §3 e6 acceptance). This
//! mirrors, at the engine layer, the two Playwright flows: list mailboxes/read
//! a MIME-parsed message, thread a reply chain, round-trip a keyword, move a
//! message, and compose → "send" → appears in Sent.

use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, AtomicU32, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};

use async_trait::async_trait;
use serde_json::{Value, json};

use mw_engine::account::AccountRuntime;
use mw_engine::backend::{
    AccountBackend, BackendCaps, ChangeEvent, ChangeSink, EngineError, Flag, MailboxDelta,
    MailboxRole, MessageRef, MoveOutcome, RawMailbox, RawMailboxRef, RawMessage, Result,
    SyncCursor, WatchHandle,
};
use mw_engine::{Engine, MailSubmitter};
use mw_smtp::{Outgoing, SubmissionResult};
use mw_store::{AccountKind, Credentials, NewAccount, ServerKey, Store};

const UIDVALIDITY: u32 = 100;

/// One scripted message: `(uid, raw RFC822, flags, INTERNALDATE)`.
type ScriptMsg = (u32, Vec<u8>, Vec<Flag>, String);

// ---- scripted backend ------------------------------------------------------

struct Scripted {
    mailboxes: Vec<(String, MailboxRole)>,
    messages: HashMap<String, Vec<ScriptMsg>>,
}

struct FakeBackend {
    incomplete_fetch: AtomicBool,
    snapshot: AtomicBool,
    uidvalidity: AtomicU32,
    state: Mutex<Scripted>,
    reconcile_calls: AtomicUsize,
    store_flags_calls: AtomicUsize,
    move_calls: AtomicUsize,
    append_calls: AtomicUsize,
    import_supported: AtomicBool,
    draft_cleanup_supported: AtomicBool,
    draft_uidplus: AtomicBool,
    expunge_calls: AtomicUsize,
    expunge_fails: AtomicBool,
    held_draft_append: Mutex<Option<Arc<HeldBackendCall>>>,
    list_calls: AtomicUsize,
    next_list_failure: Mutex<Option<(Arc<HeldBackendCall>, EngineError)>>,
    held_sync: Mutex<Option<(String, Arc<HeldBackendCall>)>>,
    watch_sink: Mutex<Option<ChangeSink>>,
    /// t63: the backend's message size limit and whether it reports sizes.
    max_message: std::sync::atomic::AtomicU64,
    sizes_unreported: AtomicBool,
    /// When non-zero, the size reported for every message (bodies stay small).
    reported_size: std::sync::atomic::AtomicU64,
    fetch_commands: AtomicUsize,
}
struct HeldBackendCall {
    entered: tokio::sync::Notify,
    release: tokio::sync::Notify,
}

impl FakeBackend {
    fn new() -> Self {
        Self::with_inbox(vec![
            (1, multipart_msg(), vec![], "2026-07-01T09:00:00Z".into()),
            (2, thread_root_msg(), vec![], "2026-07-02T09:00:00Z".into()),
            (3, thread_reply_msg(), vec![], "2026-07-03T09:00:00Z".into()),
        ])
    }

    /// Build a backend whose INBOX holds an explicit message set (Sent/Drafts/
    /// Archive stay empty) — used by the operator-search test.
    fn with_inbox(inbox: Vec<ScriptMsg>) -> Self {
        let mailboxes = vec![
            ("INBOX".to_string(), MailboxRole::Inbox),
            ("Sent".to_string(), MailboxRole::Sent),
            ("Drafts".to_string(), MailboxRole::Drafts),
            ("Archive".to_string(), MailboxRole::Archive),
        ];
        let mut messages: HashMap<String, Vec<ScriptMsg>> = HashMap::new();
        messages.insert("INBOX".to_string(), inbox);
        Self {
            incomplete_fetch: AtomicBool::new(false),
            snapshot: AtomicBool::new(false),
            uidvalidity: AtomicU32::new(UIDVALIDITY),
            state: Mutex::new(Scripted {
                mailboxes,
                messages,
            }),
            reconcile_calls: AtomicUsize::new(0),
            store_flags_calls: AtomicUsize::new(0),
            move_calls: AtomicUsize::new(0),
            append_calls: AtomicUsize::new(0),
            import_supported: AtomicBool::new(true),
            draft_cleanup_supported: AtomicBool::new(false),
            draft_uidplus: AtomicBool::new(true),
            expunge_calls: AtomicUsize::new(0),
            expunge_fails: AtomicBool::new(false),
            held_draft_append: Mutex::new(None),
            list_calls: AtomicUsize::new(0),
            next_list_failure: Mutex::new(None),
            held_sync: Mutex::new(None),
            watch_sink: Mutex::new(None),
            max_message: std::sync::atomic::AtomicU64::new(u64::MAX),
            sizes_unreported: AtomicBool::new(false),
            reported_size: std::sync::atomic::AtomicU64::new(0),
            fetch_commands: AtomicUsize::new(0),
        }
    }
}

#[async_trait]
impl AccountBackend for FakeBackend {
    async fn capabilities(&self) -> Result<BackendCaps> {
        Ok(BackendCaps {
            uidplus: self.import_supported.load(Ordering::SeqCst)
                && self.draft_uidplus.load(Ordering::SeqCst),
            r#move: true,
            special_use: true,
            ..BackendCaps::default()
        })
    }

    async fn list_mailboxes(&self) -> Result<Vec<RawMailbox>> {
        self.list_calls.fetch_add(1, Ordering::SeqCst);
        let failure = self.next_list_failure.lock().unwrap().take();
        if let Some((gate, error)) = failure {
            gate.entered.notify_one();
            gate.release.notified().await;
            return Err(error);
        }
        let st = self.state.lock().unwrap();
        Ok(st
            .mailboxes
            .iter()
            .map(|(name, role)| {
                let total = st.messages.get(name).map(|m| m.len()).unwrap_or(0) as u32;
                RawMailbox {
                    mailbox_ref: RawMailboxRef {
                        name: name.clone(),
                        uidvalidity: self.uidvalidity.load(Ordering::SeqCst),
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

    async fn reconcile_mailbox(
        &self,
        mbox: &RawMailboxRef,
        _cursor: &SyncCursor,
    ) -> Result<MailboxDelta> {
        self.reconcile_calls.fetch_add(1, Ordering::SeqCst);
        self.sync_mailbox(
            mbox,
            &SyncCursor::UidWindow {
                uidvalidity: UIDVALIDITY,
                uidnext: 1,
            },
        )
        .await
    }

    async fn sync_mailbox(
        &self,
        mbox: &RawMailboxRef,
        cursor: &SyncCursor,
    ) -> Result<MailboxDelta> {
        let held = { self.held_sync.lock().unwrap().clone() };
        if let Some((name, gate)) = held
            && name == mbox.name
        {
            gate.entered.notify_one();
            gate.release.notified().await;
        }
        let uidnext_from = match cursor {
            SyncCursor::UidWindow { uidnext, .. } => *uidnext,
            _ => 1,
        };
        let st = self.state.lock().unwrap();
        let msgs = st.messages.get(&mbox.name).cloned().unwrap_or_default();
        if self.snapshot.load(Ordering::SeqCst) {
            let known_uids = msgs.iter().map(|(uid, ..)| *uid).collect();
            return Ok(MailboxDelta {
                added: Vec::new(),
                flag_changes: msgs
                    .iter()
                    .map(|(uid, _, flags, _)| {
                        (
                            MessageRef::Imap {
                                mailbox: mbox.clone(),
                                uidvalidity: self.uidvalidity.load(Ordering::SeqCst),
                                uid: *uid,
                            },
                            flags.clone(),
                        )
                    })
                    .collect(),
                removed: Vec::new(),
                next_cursor: SyncCursor::ImapSnapshot {
                    uidvalidity: self.uidvalidity.load(Ordering::SeqCst),
                    uidnext: 4,
                    known_uids,
                    highestmodseq: None,
                },
            });
        }
        let added: Vec<MessageRef> = msgs
            .iter()
            .filter(|(uid, ..)| *uid >= uidnext_from)
            .map(|(uid, ..)| MessageRef::Imap {
                mailbox: mbox.clone(),
                uidvalidity: self.uidvalidity.load(Ordering::SeqCst),
                uid: *uid,
            })
            .collect();
        let max_uid = msgs.iter().map(|(u, ..)| *u).max().unwrap_or(0);
        Ok(MailboxDelta {
            added,
            flag_changes: Vec::new(),
            removed: Vec::new(),
            next_cursor: SyncCursor::UidWindow {
                uidvalidity: self.uidvalidity.load(Ordering::SeqCst),
                uidnext: max_uid + 1,
            },
        })
    }

    async fn message_sizes(&self, refs: &[MessageRef]) -> Result<Vec<Option<u64>>> {
        if self.sizes_unreported.load(Ordering::SeqCst) {
            return Ok(vec![None; refs.len()]);
        }
        let reported = self.reported_size.load(Ordering::SeqCst);
        if reported > 0 {
            return Ok(vec![Some(reported); refs.len()]);
        }
        let st = self.state.lock().unwrap();
        Ok(refs
            .iter()
            .map(|r| match r {
                MessageRef::Imap { mailbox, uid, .. } => st
                    .messages
                    .get(&mailbox.name)
                    .and_then(|msgs| msgs.iter().find(|(u, ..)| u == uid))
                    .map(|(_, raw, ..)| raw.len() as u64),
                _ => None,
            })
            .collect())
    }

    fn max_message_bytes(&self) -> u64 {
        self.max_message.load(Ordering::SeqCst)
    }

    async fn fetch_raw(&self, refs: &[MessageRef]) -> Result<Vec<RawMessage>> {
        self.fetch_commands.fetch_add(1, Ordering::SeqCst);
        let st = self.state.lock().unwrap();
        let limit = self.max_message.load(Ordering::SeqCst);
        for r in refs {
            if let MessageRef::Imap { mailbox, uid, .. } = r
                && st
                    .messages
                    .get(&mailbox.name)
                    .and_then(|msgs| msgs.iter().find(|(u, ..)| u == uid))
                    .is_some_and(|(_, raw, ..)| raw.len() as u64 > limit)
            {
                return Err(mw_engine::backend::EngineError::Protocol(
                    mw_engine::backend::MESSAGE_TOO_LARGE.into(),
                ));
            }
        }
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
        if self.incomplete_fetch.load(Ordering::SeqCst) {
            out.pop();
        }
        Ok(out)
    }

    async fn store_flags(
        &self,
        _refs: &[MessageRef],
        _add: &[Flag],
        _remove: &[Flag],
    ) -> Result<()> {
        self.store_flags_calls.fetch_add(1, Ordering::SeqCst);
        Ok(())
    }

    async fn move_messages(
        &self,
        _refs: &[MessageRef],
        _to: &RawMailboxRef,
    ) -> Result<MoveOutcome> {
        self.move_calls.fetch_add(1, Ordering::SeqCst);
        Ok(MoveOutcome::Uidplus {
            uidvalidity: self.uidvalidity.load(Ordering::SeqCst),
            uids: vec![999],
        })
    }

    async fn append(&self, mbox: &RawMailboxRef, raw: &[u8], flags: &[Flag]) -> Result<MessageRef> {
        self.append_calls.fetch_add(1, Ordering::SeqCst);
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
            uidvalidity: self.uidvalidity.load(Ordering::SeqCst),
            uid,
        })
    }

    fn supports_dated_import(&self) -> bool {
        self.import_supported.load(Ordering::SeqCst)
    }

    async fn append_with_date(
        &self,
        mbox: &RawMailboxRef,
        raw: &[u8],
        flags: &[Flag],
        received_at: &str,
    ) -> Result<MessageRef> {
        let reference = self.append(mbox, raw, flags).await?;
        let gate = self.held_draft_append.lock().unwrap().clone();
        if let Some(gate) = gate {
            gate.entered.notify_one();
            gate.release.notified().await;
        }
        let MessageRef::Imap { uid, .. } = reference else {
            unreachable!()
        };
        let mut state = self.state.lock().unwrap();
        state
            .messages
            .get_mut(&mbox.name)
            .unwrap()
            .iter_mut()
            .find(|message| message.0 == uid)
            .unwrap()
            .3 = received_at.to_string();
        Ok(reference)
    }

    async fn expunge_messages(&self, refs: &[MessageRef]) -> Result<()> {
        self.expunge_calls.fetch_add(1, Ordering::SeqCst);
        if self.expunge_fails.load(Ordering::SeqCst) {
            return Err(mw_engine::EngineError::Protocol(
                "connection closed by server".into(),
            ));
        }
        if !self.draft_cleanup_supported.load(Ordering::SeqCst) {
            return Err(mw_engine::EngineError::Unsupported(
                "test expunge disabled".into(),
            ));
        }
        let mut state = self.state.lock().unwrap();
        for reference in refs {
            if let MessageRef::Imap {
                mailbox,
                uidvalidity,
                uid,
            } = reference
            {
                assert_eq!(*uidvalidity, self.uidvalidity.load(Ordering::SeqCst));
                if let Some(messages) = state.messages.get_mut(&mailbox.name) {
                    messages.retain(|row| row.0 != *uid);
                }
            }
        }
        Ok(())
    }
    async fn watch(&self, sink: ChangeSink) -> Result<WatchHandle> {
        *self.watch_sink.lock().unwrap() = Some(sink);
        let (tx, _rx) = tokio::sync::watch::channel(false);
        Ok(WatchHandle::new(tx))
    }
}

// ---- scripted submitter ----------------------------------------------------

struct FakeSubmitter {
    calls: AtomicUsize,
    last_rcpt: Mutex<Vec<String>>,
    last_raw: Mutex<Vec<u8>>,
    last_sender: Mutex<String>,
}

impl FakeSubmitter {
    fn new() -> Self {
        Self {
            calls: AtomicUsize::new(0),
            last_rcpt: Mutex::new(Vec::new()),
            last_raw: Mutex::new(Vec::new()),
            last_sender: Mutex::new(String::new()),
        }
    }
}

#[async_trait]
impl MailSubmitter for FakeSubmitter {
    async fn submit(&self, msg: Outgoing) -> Result<SubmissionResult> {
        self.calls.fetch_add(1, Ordering::SeqCst);
        *self.last_rcpt.lock().unwrap() = msg.rcpt_to.clone();
        *self.last_raw.lock().unwrap() = msg.raw.clone();
        *self.last_sender.lock().unwrap() = msg.mail_from.clone();
        Ok(SubmissionResult {
            accepted: msg.rcpt_to,
            rejected: Vec::new(),
        })
    }
}

// ---- raw message fixtures --------------------------------------------------

fn multipart_msg() -> Vec<u8> {
    concat!(
        "Message-ID: <multipart@x>\r\n",
        "From: Anna Ng <anna@example.org>\r\n",
        "To: Test User <me@example.org>\r\n",
        "Subject: Multipart hello\r\n",
        "Date: Wed, 01 Jul 2026 09:00:00 +0000\r\n",
        "MIME-Version: 1.0\r\n",
        "Content-Type: multipart/alternative; boundary=\"b0\"\r\n",
        "\r\n",
        "--b0\r\n",
        "Content-Type: text/plain; charset=utf-8\r\n",
        "\r\n",
        "the plain part\r\n",
        "--b0\r\n",
        "Content-Type: text/html; charset=utf-8\r\n",
        "\r\n",
        "<p>the html part</p>\r\n",
        "--b0--\r\n",
    )
    .as_bytes()
    .to_vec()
}

fn thread_root_msg() -> Vec<u8> {
    concat!(
        "Message-ID: <root@x>\r\n",
        "From: Carlos <carlos@example.org>\r\n",
        "To: me@example.org\r\n",
        "Subject: Lunch plans\r\n",
        "Date: Thu, 02 Jul 2026 09:00:00 +0000\r\n",
        "\r\n",
        "Are you free at noon?\r\n",
    )
    .as_bytes()
    .to_vec()
}

fn thread_reply_msg() -> Vec<u8> {
    concat!(
        "Message-ID: <reply@x>\r\n",
        "In-Reply-To: <root@x>\r\n",
        "References: <root@x>\r\n",
        "From: me <me@example.org>\r\n",
        "To: carlos@example.org\r\n",
        "Subject: Re: Lunch plans\r\n",
        "Date: Fri, 03 Jul 2026 09:00:00 +0000\r\n",
        "\r\n",
        "Yes, noon works.\r\n",
    )
    .as_bytes()
    .to_vec()
}

// ---- harness ---------------------------------------------------------------

struct Harness {
    engine: Arc<Engine>,
    account_id: String,
    backend: Arc<FakeBackend>,
    submitter: Arc<FakeSubmitter>,
}

async fn setup() -> Harness {
    setup_with(Arc::new(FakeBackend::new())).await
}

/// Wire an engine + store + registered account over a specific backend.
async fn setup_with(backend: Arc<FakeBackend>) -> Harness {
    let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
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
    let submitter = Arc::new(FakeSubmitter::new());
    engine.register_backend(
        account_id.clone(),
        AccountRuntime::new(
            backend.clone() as Arc<dyn AccountBackend>,
            submitter.clone() as Arc<dyn MailSubmitter>,
            "me@example.org",
        ),
    );
    Harness {
        engine,
        account_id,
        backend,
        submitter,
    }
}

/// A minimal RFC822 message with no attachment.
fn plain_msg(message_id: &str, from: &str, subject: &str, body: &str) -> Vec<u8> {
    format!(
        "Message-ID: <{message_id}>\r\n\
         From: {from}\r\n\
         To: me@example.org\r\n\
         Subject: {subject}\r\n\
         Date: Wed, 01 Jul 2026 09:00:00 +0000\r\n\
         \r\n\
         {body}\r\n"
    )
    .into_bytes()
}

/// A multipart/mixed message carrying one real (non-inline) PDF attachment, so
/// `has:attachment` / `filename:` have something to match.
fn attachment_msg(message_id: &str, from: &str, subject: &str) -> Vec<u8> {
    format!(
        "Message-ID: <{message_id}>\r\n\
         From: {from}\r\n\
         To: me@example.org\r\n\
         Subject: {subject}\r\n\
         Date: Wed, 01 Jul 2026 09:00:00 +0000\r\n\
         MIME-Version: 1.0\r\n\
         Content-Type: multipart/mixed; boundary=\"m0\"\r\n\
         \r\n\
         --m0\r\n\
         Content-Type: text/plain; charset=utf-8\r\n\
         \r\n\
         see attached\r\n\
         --m0\r\n\
         Content-Type: application/pdf; name=\"report.pdf\"\r\n\
         Content-Disposition: attachment; filename=\"report.pdf\"\r\n\
         \r\n\
         %PDF-1.4 pretend\r\n\
         --m0--\r\n"
    )
    .into_bytes()
}

/// Post a JMAP request (a list of `[name, args, callId]` triples).
async fn jmap(h: &Harness, calls: Value) -> Value {
    h.engine
        .handle_jmap(&h.account_id, &json!({ "methodCalls": calls }))
        .await
}

fn method_result<'a>(resp: &'a Value, call_id: &str) -> &'a Value {
    resp["methodResponses"]
        .as_array()
        .unwrap()
        .iter()
        .find(|r| r[2] == call_id)
        .map(|r| &r[1])
        .unwrap_or(&Value::Null)
}

fn mailbox_id(resp: &Value, role: &str) -> String {
    method_result(resp, "mb")["list"]
        .as_array()
        .unwrap()
        .iter()
        .find(|m| m["role"] == role)
        .expect("mailbox with role")["id"]
        .as_str()
        .unwrap()
        .to_string()
}

// ---- tests -----------------------------------------------------------------

#[tokio::test]
async fn mailbox_get_returns_roles() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();

    let resp = jmap(&h, json!([["Mailbox/get", {}, "mb"]])).await;
    let list = method_result(&resp, "mb")["list"].as_array().unwrap();
    let roles: Vec<&str> = list.iter().filter_map(|m| m["role"].as_str()).collect();
    assert!(roles.contains(&"inbox"), "roles: {roles:?}");
    assert!(roles.contains(&"sent"));
    assert!(roles.contains(&"drafts"));
    // Display names are humanized, not the raw IMAP path.
    let inbox = list.iter().find(|m| m["role"] == "inbox").unwrap();
    assert_eq!(inbox["name"], "Inbox");
    assert_eq!(inbox["totalEmails"], 3);
}

#[tokio::test]
async fn query_then_get_via_result_reference() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let mb = jmap(&h, json!([["Mailbox/get", {}, "mb"]])).await;
    let inbox = mailbox_id(&mb, "inbox");

    // Email/query -> Email/get chained by a `#ids` result reference, exactly as
    // the web client issues it.
    let resp = jmap(
        &h,
        json!([
            ["Email/query", { "filter": { "inMailbox": inbox } }, "q"],
            ["Email/get", {
                "#ids": { "resultOf": "q", "name": "Email/query", "path": "/ids" }
            }, "g"]
        ]),
    )
    .await;

    let ids = method_result(&resp, "q")["ids"].as_array().unwrap();
    assert_eq!(ids.len(), 3);
    let list = method_result(&resp, "g")["list"].as_array().unwrap();
    assert_eq!(list.len(), 3);

    // The multipart message parsed into both a text and an html body.
    let multipart = list
        .iter()
        .find(|e| e["subject"] == "Multipart hello")
        .expect("multipart message present");
    assert!(!multipart["htmlBody"].as_array().unwrap().is_empty());
    assert!(!multipart["textBody"].as_array().unwrap().is_empty());
    // Its decoded bodyValues carry the actual content.
    let has_html = multipart["bodyValues"]
        .as_object()
        .unwrap()
        .values()
        .any(|v| v["value"].as_str().unwrap_or("").contains("html part"));
    assert!(has_html, "bodyValues: {}", multipart["bodyValues"]);
    // Newest-first ordering (INTERNALDATE desc).
    assert_eq!(list[0]["subject"], "Re: Lunch plans");
}

#[tokio::test]
async fn jwz_groups_the_reply_chain() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let mb = jmap(&h, json!([["Mailbox/get", {}, "mb"]])).await;
    let inbox = mailbox_id(&mb, "inbox");

    let resp = jmap(
        &h,
        json!([
            ["Email/query", { "filter": { "inMailbox": inbox } }, "q"],
            ["Email/get", {
                "#ids": { "resultOf": "q", "name": "Email/query", "path": "/ids" }
            }, "g"]
        ]),
    )
    .await;
    let list = method_result(&resp, "g")["list"].as_array().unwrap();

    let root = list.iter().find(|e| e["subject"] == "Lunch plans").unwrap();
    let reply = list
        .iter()
        .find(|e| e["subject"] == "Re: Lunch plans")
        .unwrap();
    let multipart = list
        .iter()
        .find(|e| e["subject"] == "Multipart hello")
        .unwrap();

    assert_eq!(root["threadId"], reply["threadId"]);
    assert!(!root["threadId"].is_null());
    assert_ne!(root["threadId"], multipart["threadId"]);
}

#[tokio::test]
async fn keyword_update_round_trips() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let mb = jmap(&h, json!([["Mailbox/get", {}, "mb"]])).await;
    let inbox = mailbox_id(&mb, "inbox");

    let q = jmap(
        &h,
        json!([["Email/query", { "filter": { "inMailbox": inbox } }, "q"]]),
    )
    .await;
    let first = method_result(&q, "q")["ids"][0]
        .as_str()
        .unwrap()
        .to_string();

    let set = jmap(
        &h,
        json!([["Email/set", { "update": { first.clone(): { "keywords": { "$seen": true } } } }, "s"]]),
    )
    .await;
    assert!(
        method_result(&set, "s")["updated"]
            .as_object()
            .unwrap()
            .contains_key(&first)
    );
    // The backend received the flag change (server-authoritative).
    assert_eq!(h.backend.store_flags_calls.load(Ordering::SeqCst), 1);

    let get = jmap(&h, json!([["Email/get", { "ids": [first] }, "g"]])).await;
    let email = &method_result(&get, "g")["list"][0];
    assert_eq!(email["keywords"]["$seen"], true);
}

#[tokio::test]
async fn mailbox_move_calls_backend_and_relocates() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let mb = jmap(&h, json!([["Mailbox/get", {}, "mb"]])).await;
    let inbox = mailbox_id(&mb, "inbox");
    let archive = mailbox_id(&mb, "archive");

    let q = jmap(
        &h,
        json!([["Email/query", { "filter": { "inMailbox": inbox } }, "q"]]),
    )
    .await;
    let id = method_result(&q, "q")["ids"][0]
        .as_str()
        .unwrap()
        .to_string();

    jmap(
        &h,
        json!([["Email/set", { "update": { id: { "mailboxIds": { archive.clone(): true } } } }, "s"]]),
    )
    .await;
    assert_eq!(h.backend.move_calls.load(Ordering::SeqCst), 1);

    // Inbox now has one fewer; Archive has it.
    let after = jmap(
        &h,
        json!([
            ["Email/query", { "filter": { "inMailbox": inbox } }, "qi"],
            ["Email/query", { "filter": { "inMailbox": archive } }, "qa"]
        ]),
    )
    .await;
    assert_eq!(
        method_result(&after, "qi")["ids"].as_array().unwrap().len(),
        2
    );
    assert_eq!(
        method_result(&after, "qa")["ids"].as_array().unwrap().len(),
        1
    );
}

#[tokio::test]
async fn outbox_publishes_the_claim_before_transport_and_preserves_standard_pending() {
    struct PausedSubmitter(HeldBackendCall);
    #[async_trait]
    impl MailSubmitter for PausedSubmitter {
        async fn submit(&self, _: Outgoing) -> Result<SubmissionResult> {
            self.0.entered.notify_one();
            self.0.release.notified().await;
            Err(EngineError::SubmissionUncertain("response lost".into()))
        }
    }

    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let transport = Arc::new(PausedSubmitter(HeldBackendCall {
        entered: tokio::sync::Notify::new(),
        release: tokio::sync::Notify::new(),
    }));
    h.engine.register_backend(
        h.account_id.clone(),
        AccountRuntime::new(h.backend.clone(), transport.clone(), "me@example.org"),
    );
    let session = h.engine.session_json_for(&h.account_id, "me@example.org");
    assert_eq!(
        session["accounts"][&h.account_id]["accountCapabilities"]["urn:ietf:params:jmap:submission"]
            ["mailwomanIncludeInFlight"],
        true
    );
    let queued = jmap(&h, json!([
        ["Email/set", {"create":{"draft":{"to":[{"email":"friend@example.org"}],"subject":"Queued"}}}, "draft"],
        ["EmailSubmission/set", {"create":{"send":{"emailId":"#draft","mailwomanHoldSeconds":60}}}, "submit"]
    ])).await;
    let id = method_result(&queued, "submit")["created"]["send"]["id"]
        .as_str()
        .unwrap();
    let read = || {
        json!([
            ["EmailSubmission/query", {"filter":{"undoStatus":"pending"}}, "pending"],
            ["EmailSubmission/query", {"filter":{"undoStatus":"pending","mailwomanIncludeInFlight":true}}, "outbox"],
            ["EmailSubmission/get", {"#ids":{"resultOf":"outbox","name":"EmailSubmission/query","path":"/ids"}}, "sub"]
        ])
    };
    let before = jmap(&h, read()).await;
    assert_eq!(method_result(&before, "pending")["ids"], json!([id]));
    let mut changes = h.engine.subscribe();
    let engine = h.engine.clone();
    let dispatch = tokio::spawn(async move {
        engine
            .dispatch_tick_at(chrono::Utc::now() + chrono::Duration::minutes(2))
            .await
    });
    tokio::time::timeout(
        std::time::Duration::from_secs(5),
        transport.0.entered.notified(),
    )
    .await
    .unwrap();
    let change = changes
        .try_recv()
        .expect("claim reaches subscribers while the transport is still paused");
    assert_eq!(change.account_id, h.account_id);
    assert_ne!(
        json!(change.submission),
        method_result(&before, "outbox")["queryState"]
    );
    let active = jmap(&h, read()).await;
    assert_eq!(method_result(&active, "pending")["ids"], json!([]));
    assert_eq!(method_result(&active, "outbox")["ids"], json!([id]));
    assert_eq!(
        method_result(&active, "sub")["list"][0]["mailwomanSending"],
        true
    );
    transport.0.release.notify_one();
    dispatch.await.unwrap().unwrap();
    let uncertain = jmap(&h, read()).await;
    assert_eq!(method_result(&uncertain, "pending")["ids"], json!([]));
    assert_eq!(method_result(&uncertain, "outbox")["ids"], json!([id]));
    assert_eq!(
        method_result(&uncertain, "sub")["list"][0]["mailwomanSending"],
        false
    );
    assert_eq!(
        method_result(&uncertain, "sub")["list"][0]["mailwomanDeliveryUncertain"],
        true
    );
}

#[tokio::test]
async fn standalone_forward_links_only_after_delivery_and_sent_filing() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let boxes = jmap(&h, json!([["Mailbox/get", {}, "mb"]])).await;
    let inbox = mailbox_id(&boxes, "inbox");
    let sent = mailbox_id(&boxes, "sent");
    let originals = jmap(
        &h,
        json!([["Email/query", {"filter":{"inMailbox":inbox}}, "inbox"]]),
    )
    .await;
    let source = method_result(&originals, "inbox")["ids"][0]
        .as_str()
        .unwrap();
    let create = || {
        json!([
            ["Email/set", {"create":{"draft":{
                "from":[{"email":"me@example.org"}], "to":[{"email":"friend@example.org"}],
                "subject":"Standalone forward without threading headers"
            }}}, "draft"],
            ["EmailSubmission/set", {"create":{"send":{
                "emailId":"#draft", "mailwomanHold":"manual",
                "mailwomanSource":[{"emailId":source,"keyword":"$forwarded"}]
            }}}, "submit"]
        ])
    };
    let read = || {
        json!([
            ["MailRelation/get", {"emailId":source,"kind":"forwarded"}, "relations"],
            ["Email/get", {"#ids":{"resultOf":"relations","name":"MailRelation/get","path":"/emailIds"}}, "copies"]
        ])
    };
    let canceled = jmap(&h, create()).await;
    let canceled_id = method_result(&canceled, "submit")["created"]["send"]["id"]
        .as_str()
        .unwrap();
    let queued = jmap(&h, create()).await;
    let queued_id = method_result(&queued, "submit")["created"]["send"]["id"]
        .as_str()
        .unwrap();
    let draft_id = method_result(&queued, "draft")["created"]["draft"]["id"]
        .as_str()
        .unwrap();
    assert_eq!(
        method_result(&jmap(&h, read()).await, "relations")["emailIds"],
        json!([])
    );
    jmap(&h, json!([["EmailSubmission/set", {"update":{canceled_id:{"undoStatus":"canceled"}}}, "cancel"]])).await;
    let release = jmap(
        &h,
        json!([["EmailSubmission/set", {
        "update":{queued_id:{"mailwomanHold":null}},
        "onSuccessUpdateEmail":{queued_id:{"mailboxIds":{sent.clone():true},"keywords/$draft":null}}
    }, "release"]]),
    )
    .await;
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 1, "{release}");
    let response = jmap(&h, read()).await;
    assert_eq!(
        method_result(&response, "relations")["emailIds"],
        json!([draft_id]),
        "{response}"
    );
    let copy = &method_result(&response, "copies")["list"][0];
    assert_eq!(copy["mailboxIds"][sent], true, "{response}");
    assert_eq!(copy["id"], draft_id, "{response}");
}

#[tokio::test]
async fn compose_send_appears_in_sent() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();

    // Create a draft, then submit it in the same request (referencing #draft).
    let resp = jmap(
        &h,
        json!([
            ["Email/set", { "create": { "draft": {
                "from": [{ "email": "me@example.org" }],
                "to": [{ "email": "friend@example.org" }],
                "subject": "Hello there",
                "bodyValues": { "1": { "value": "Hi!" } },
                "textBody": [{ "partId": "1", "type": "text/plain" }]
            } } }, "c1"],
            ["EmailSubmission/set", { "create": { "sub1": { "emailId": "#draft" } } }, "c2"]
        ]),
    )
    .await;

    assert!(method_result(&resp, "c1")["created"]["draft"]["id"].is_string());
    assert!(method_result(&resp, "c2")["created"]["sub1"]["id"].is_string());
    // The submitter ran with the recipient from the draft.
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 1);
    assert_eq!(
        *h.submitter.last_rcpt.lock().unwrap(),
        vec!["friend@example.org".to_string()]
    );
    // The sent copy was appended upstream (Sent).
    assert!(h.backend.append_calls.load(Ordering::SeqCst) >= 1);

    // It appears in Sent on re-query, and the draft is gone from Drafts.
    let mb = jmap(&h, json!([["Mailbox/get", {}, "mb"]])).await;
    let sent = mailbox_id(&mb, "sent");
    let drafts = mailbox_id(&mb, "drafts");
    let after = jmap(
        &h,
        json!([
            ["Email/query", { "filter": { "inMailbox": sent } }, "qs"],
            ["Email/query", { "filter": { "inMailbox": drafts } }, "qd"]
        ]),
    )
    .await;
    let sent_ids = method_result(&after, "qs")["ids"].as_array().unwrap();
    assert_eq!(sent_ids.len(), 1);
    assert_eq!(
        method_result(&after, "qd")["ids"].as_array().unwrap().len(),
        0
    );

    // And the sent message is readable with its subject.
    let sid = sent_ids[0].as_str().unwrap();
    let get = jmap(&h, json!([["Email/get", { "ids": [sid] }, "g"]])).await;
    assert_eq!(
        method_result(&get, "g")["list"][0]["subject"],
        "Hello there"
    );
}

#[tokio::test]
async fn resync_is_idempotent() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    h.engine.resync(&h.account_id).await.unwrap();
    let mb = jmap(&h, json!([["Mailbox/get", {}, "mb"]])).await;
    let inbox = mailbox_id(&mb, "inbox");
    let q = jmap(
        &h,
        json!([["Email/query", { "filter": { "inMailbox": inbox } }, "q"]]),
    )
    .await;
    // No duplicate ingestion across two syncs.
    assert_eq!(method_result(&q, "q")["ids"].as_array().unwrap().len(), 3);
}

#[tokio::test]
async fn operator_search_via_filter_text() {
    // The web packs the ENTIRE operator string into `Email/query`'s
    // `filter.text` (e.g. `subject:foo`, `from:anna`, `has:attachment`). These
    // must parse into field/attachment predicates — the previous code wrapped
    // the whole string as one literal all-fields term, so every operator query
    // returned nothing.
    let inbox = vec![
        (
            1,
            plain_msg(
                "foo-anna@x",
                "Anna Ng <anna@example.org>",
                "foo report",
                "quarterly numbers",
            ),
            vec![],
            "2026-07-01T09:00:00Z".to_string(),
        ),
        (
            2,
            plain_msg(
                "bar-bob@x",
                "Bob <bob@example.org>",
                "bar update",
                "status note",
            ),
            vec![],
            "2026-07-02T09:00:00Z".to_string(),
        ),
        (
            3,
            attachment_msg("foo-carol@x", "Carol <carol@example.org>", "foo digest"),
            vec![],
            "2026-07-03T09:00:00Z".to_string(),
        ),
    ];
    let h = setup_with(Arc::new(FakeBackend::with_inbox(inbox))).await;
    h.engine.resync(&h.account_id).await.unwrap();

    let count = |resp: &Value| method_result(resp, "q")["ids"].as_array().unwrap().len();
    let query = |text: &str| json!([["Email/query", { "filter": { "text": text } }, "q"]]);

    // subject:foo -> the two "foo …" subjects (messages 1 and 3), not message 2.
    assert_eq!(count(&jmap(&h, query("subject:foo")).await), 2);
    // subject:bar -> only message 2 (the old bug matched literal "subject"/"bar").
    assert_eq!(count(&jmap(&h, query("subject:bar")).await), 1);

    // from:anna resolves to Anna's message specifically (chained get proves it).
    let r = jmap(
        &h,
        json!([
            ["Email/query", { "filter": { "text": "from:anna" } }, "q"],
            ["Email/get", {
                "#ids": { "resultOf": "q", "name": "Email/query", "path": "/ids" }
            }, "g"]
        ]),
    )
    .await;
    let list = method_result(&r, "g")["list"].as_array().unwrap();
    assert_eq!(list.len(), 1);
    assert_eq!(list[0]["from"][0]["email"], "anna@example.org");

    // has:attachment -> only the message carrying the PDF part (message 3).
    assert_eq!(count(&jmap(&h, query("has:attachment")).await), 1);
    // Operators AND together within one text string.
    assert_eq!(
        count(&jmap(&h, query("subject:foo has:attachment")).await),
        1
    );

    // A bare term still narrows across fields (plain full-text is preserved).
    assert_eq!(count(&jmap(&h, query("digest")).await), 1);
    assert_eq!(count(&jmap(&h, query("nonexistentword")).await), 0);
}

/// A backend whose first `watch` connection drops (emits `Disconnected`) so the
/// engine's watch loop must re-establish it. Counts `watch` calls.
struct ReconnectBackend {
    watch_calls: AtomicUsize,
    reject_reconnect: bool,
}

#[async_trait]
impl AccountBackend for ReconnectBackend {
    async fn capabilities(&self) -> Result<BackendCaps> {
        Ok(BackendCaps::default())
    }
    async fn list_mailboxes(&self) -> Result<Vec<RawMailbox>> {
        Ok(Vec::new()) // empty ⇒ resync trivially succeeds
    }
    async fn sync_mailbox(
        &self,
        _mbox: &RawMailboxRef,
        _cursor: &SyncCursor,
    ) -> Result<MailboxDelta> {
        Ok(MailboxDelta {
            added: Vec::new(),
            flag_changes: Vec::new(),
            removed: Vec::new(),
            next_cursor: SyncCursor::UidWindow {
                uidvalidity: 0,
                uidnext: 1,
            },
        })
    }
    async fn fetch_raw(&self, _refs: &[MessageRef]) -> Result<Vec<RawMessage>> {
        Ok(Vec::new())
    }
    async fn store_flags(&self, _r: &[MessageRef], _a: &[Flag], _rm: &[Flag]) -> Result<()> {
        Ok(())
    }
    async fn move_messages(&self, _r: &[MessageRef], _to: &RawMailboxRef) -> Result<MoveOutcome> {
        Ok(MoveOutcome::RederiveByMessageId)
    }
    async fn append(&self, mbox: &RawMailboxRef, _raw: &[u8], _f: &[Flag]) -> Result<MessageRef> {
        Ok(MessageRef::Imap {
            mailbox: mbox.clone(),
            uidvalidity: 0,
            uid: 1,
        })
    }
    async fn watch(&self, sink: ChangeSink) -> Result<WatchHandle> {
        let n = self.watch_calls.fetch_add(1, Ordering::SeqCst);
        if n > 0 && self.reject_reconnect {
            return Err(mw_engine::backend::EngineError::Auth("rejected".into()));
        }
        let mbox = RawMailboxRef {
            name: "INBOX".into(),
            uidvalidity: 0,
        };
        let _ = sink.emit(ChangeEvent::MailboxChanged { mailbox: mbox });
        if n == 0 {
            // First connection drops right after signalling activity.
            let _ = sink.emit(ChangeEvent::Disconnected);
        }
        let (tx, _rx) = tokio::sync::watch::channel(false);
        Ok(WatchHandle::new(tx))
    }
}

#[tokio::test]
async fn watch_reconnects_after_a_drop() {
    // A dropped watch connection must self-heal: the loop re-establishes the
    // watch (a fresh backend login) rather than stalling ingestion.
    let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
    let engine = Arc::new(Engine::new(store));
    let backend = Arc::new(ReconnectBackend {
        watch_calls: AtomicUsize::new(0),
        reject_reconnect: false,
    });
    engine.register_backend(
        "recon-acct",
        AccountRuntime::new(
            backend.clone() as Arc<dyn AccountBackend>,
            Arc::new(FakeSubmitter::new()) as Arc<dyn MailSubmitter>,
            "me@example.org",
        ),
    );

    engine.start_watch("recon-acct").await.unwrap();

    // The first watch drops; the loop backs off (~1s) then reconnects.
    let reconnected = tokio::time::timeout(std::time::Duration::from_secs(6), async {
        loop {
            if backend.watch_calls.load(Ordering::SeqCst) >= 2 {
                break;
            }
            tokio::time::sleep(std::time::Duration::from_millis(25)).await;
        }
    })
    .await;
    assert!(
        reconnected.is_ok(),
        "watch loop did not reconnect after a drop (watch called {} times)",
        backend.watch_calls.load(Ordering::SeqCst)
    );
}

#[tokio::test]
async fn legacy_cursor_upgrade_removes_expunges_and_publishes_flag_changes() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let mailbox_result = jmap(&h, json!([["Mailbox/get", {}, "mb"]])).await;
    let inbox = mailbox_id(&mailbox_result, "inbox");
    let initial = jmap(&h, json!([["Email/query", {"filter":{"inMailbox": inbox}}, "q"], ["Email/get", {"#ids": {"resultOf":"q", "name":"Email/query", "path":"/ids"}}, "before"]])).await;
    let initial = method_result(&initial, "before");
    let state = initial["state"].as_str().unwrap().to_string();
    let changed_id = initial["list"]
        .as_array()
        .unwrap()
        .iter()
        .find(|email| email["subject"] == "Lunch plans")
        .unwrap_or_else(|| panic!("initial messages: {initial}"))["id"]
        .as_str()
        .unwrap()
        .to_string();
    let removed_id = initial["list"]
        .as_array()
        .unwrap()
        .iter()
        .find(|email| email["subject"] == "Multipart hello")
        .map(|email| email["id"].as_str().unwrap().to_string());
    {
        let mut backend = h.backend.state.lock().unwrap();
        let messages = backend.messages.get_mut("INBOX").unwrap();
        messages.retain(|(uid, ..)| *uid != 1);
        messages.iter_mut().find(|(uid, ..)| *uid == 2).unwrap().2 = vec![Flag::Seen];
    }
    h.backend.snapshot.store(true, Ordering::SeqCst);
    h.engine.resync(&h.account_id).await.unwrap();
    let after = jmap(
        &h,
        json!([["Email/query", {"filter":{"inMailbox": inbox}}, "q"], ["Email/get", {"#ids": {"resultOf":"q", "name":"Email/query", "path":"/ids"}}, "get"], ["Email/changes", {"sinceState": state}, "changes"]]),
    )
    .await;
    let emails = method_result(&after, "get")["list"].as_array().unwrap();
    assert_eq!(emails.len(), 2);
    assert_eq!(
        emails
            .iter()
            .find(|email| email["id"] == changed_id)
            .unwrap()["keywords"]["$seen"],
        true
    );
    let changes = method_result(&after, "changes");
    assert!(
        changes["updated"]
            .as_array()
            .unwrap()
            .contains(&json!(changed_id))
    );
    assert_eq!(changes["destroyed"].as_array().unwrap().len(), 1);
    if let Some(id) = removed_id {
        assert!(
            changes["destroyed"]
                .as_array()
                .unwrap()
                .contains(&json!(id))
        );
    }
    let stable_state = method_result(&after, "get")["state"].clone();
    h.engine.resync(&h.account_id).await.unwrap();
    let again = jmap(&h, json!([["Email/get", {}, "get"]])).await;
    assert_eq!(method_result(&again, "get")["state"], stable_state);
}

#[tokio::test]
async fn equivalent_flag_delta_does_not_grow_history_but_changes_and_corruption_do() {
    let h = setup().await;
    h.backend
        .state
        .lock()
        .unwrap()
        .messages
        .get_mut("INBOX")
        .unwrap()[0]
        .2 = vec![Flag::Seen, Flag::Keyword("label".into())];
    h.engine.resync(&h.account_id).await.unwrap();
    let inbox = h
        .engine
        .store()
        .list_mailboxes(&h.account_id)
        .await
        .unwrap()
        .into_iter()
        .find(|mailbox| mailbox.name == "INBOX")
        .unwrap();
    let ids = h
        .engine
        .store()
        .list_message_ids(&inbox.id, 10, 0)
        .await
        .unwrap();
    let id = h
        .engine
        .store()
        .get_messages(&ids)
        .await
        .unwrap()
        .into_iter()
        .flatten()
        .find(|message| message.uid == 1)
        .unwrap()
        .stable_id;
    let baseline = h
        .engine
        .store()
        .current_state(&h.account_id, "Email")
        .await
        .unwrap();
    let mailbox_baseline = h
        .engine
        .store()
        .current_state(&h.account_id, "Mailbox")
        .await
        .unwrap();
    let revision = h
        .engine
        .store()
        .get_message(&id)
        .await
        .unwrap()
        .cache_revision;
    h.backend.snapshot.store(true, Ordering::SeqCst);
    h.backend
        .state
        .lock()
        .unwrap()
        .messages
        .get_mut("INBOX")
        .unwrap()[0]
        .2 = vec![Flag::Keyword("label".into()), Flag::Seen, Flag::Seen];
    for _ in 0..2 {
        h.engine.resync(&h.account_id).await.unwrap();
        assert_eq!(
            h.engine
                .store()
                .current_state(&h.account_id, "Email")
                .await
                .unwrap(),
            baseline
        );
        assert_eq!(
            h.engine
                .store()
                .current_state(&h.account_id, "Mailbox")
                .await
                .unwrap(),
            mailbox_baseline
        );
        assert_eq!(
            h.engine
                .store()
                .get_message(&id)
                .await
                .unwrap()
                .cache_revision,
            revision
        );
    }
    h.backend
        .state
        .lock()
        .unwrap()
        .messages
        .get_mut("INBOX")
        .unwrap()[0]
        .2 = vec![Flag::Seen, Flag::Keyword("different".into())];
    h.engine.resync(&h.account_id).await.unwrap();
    assert_eq!(
        h.engine
            .store()
            .current_state(&h.account_id, "Email")
            .await
            .unwrap(),
        baseline + 1
    );
    assert_eq!(
        h.engine
            .store()
            .current_state(&h.account_id, "Mailbox")
            .await
            .unwrap(),
        mailbox_baseline + 1
    );
    // A malformed cache must not silently compare equal to an empty server set.
    h.engine.store().set_flags(&id, "not-json").await.unwrap();
    h.backend
        .state
        .lock()
        .unwrap()
        .messages
        .get_mut("INBOX")
        .unwrap()[0]
        .2 = vec![];
    h.engine.resync(&h.account_id).await.unwrap();
    assert_eq!(
        h.engine.store().get_message(&id).await.unwrap().flags_json,
        "[]"
    );
    assert_eq!(
        h.engine
            .store()
            .current_state(&h.account_id, "Email")
            .await
            .unwrap(),
        baseline + 2
    );
    assert_eq!(
        h.engine
            .store()
            .current_state(&h.account_id, "Mailbox")
            .await
            .unwrap(),
        mailbox_baseline + 2
    );
    h.engine.store().close().await;
}

#[tokio::test]
async fn active_raw_sieve_runs_at_ingest_and_policy_refusal_preserves_it() {
    let h = setup().await;
    let policy = mw_sieve::policy::Policy {
        raw_edit: true,
        own_domains: vec!["example.org".into()],
        max_script_bytes: Some(65536),
        max_scripts: Some(5),
        ..Default::default()
    };
    let source = r#"require ["fileinto", "imap4flags"]; if header :is "Subject" "Lunch plans" { addflag "\\Seen"; fileinto "Archive"; stop; }"#;
    h.engine
        .put_local_sieve_script(
            &h.account_id,
            "active",
            source,
            true,
            &policy,
            mw_sieve::policy::EditKind::Raw,
        )
        .await
        .unwrap();
    let denied = h
        .engine
        .put_local_sieve_script(
            &h.account_id,
            "active",
            "redirect \"outside@elsewhere.test\";",
            true,
            &policy,
            mw_sieve::policy::EditKind::Raw,
        )
        .await;
    assert!(denied.is_err());
    h.engine.resync(&h.account_id).await.unwrap();
    assert_eq!(h.backend.store_flags_calls.load(Ordering::SeqCst), 1);
    assert_eq!(h.backend.move_calls.load(Ordering::SeqCst), 1);
    let boxes = jmap(&h, json!([["Mailbox/get", {}, "mb"]])).await;
    let archive = mailbox_id(&boxes, "archive");
    let result = jmap(&h, json!([["Email/query", {"filter":{"inMailbox":archive}}, "q"], ["Email/get", {"#ids":{"resultOf":"q","name":"Email/query","path":"/ids"}}, "get"]])).await;
    let emails = method_result(&result, "get")["list"].as_array().unwrap();
    assert_eq!(emails.len(), 1);
    assert_eq!(emails[0]["keywords"]["$seen"], true);
    assert_eq!(emails[0]["subject"], "Lunch plans");
}

#[tokio::test]
async fn uidvalidity_reset_preserves_mailbox_and_surviving_ids_and_removes_stale_mail() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let boxes = jmap(&h, json!([["Mailbox/get", {}, "mb"]])).await;
    let inbox = mailbox_id(&boxes, "inbox");
    let initial = jmap(&h, json!([["Email/query", {"filter":{"inMailbox":inbox}}, "q"], ["Email/get", {"#ids":{"resultOf":"q","name":"Email/query","path":"/ids"}}, "get"]])).await;
    let before = method_result(&initial, "get");
    let survivor = before["list"]
        .as_array()
        .unwrap()
        .iter()
        .find(|email| email["subject"] == "Lunch plans")
        .unwrap()["id"]
        .as_str()
        .unwrap()
        .to_string();
    let old_state = before["state"].as_str().unwrap().to_string();
    {
        let mut state = h.backend.state.lock().unwrap();
        let messages = state.messages.get_mut("INBOX").unwrap();
        messages.retain(|(uid, ..)| *uid == 2);
        messages[0].0 = 7;
        messages[0].2 = vec![Flag::Seen];
    }
    // A newly activated rule must not replay on historical survivors of reset.
    h.engine
        .put_local_sieve_script(
            &h.account_id,
            "after-delivery",
            r#"require "imap4flags"; addflag "\\Flagged";"#,
            true,
            &mw_sieve::policy::Policy {
                raw_edit: true,
                ..Default::default()
            },
            mw_sieve::policy::EditKind::Raw,
        )
        .await
        .unwrap();
    h.backend.uidvalidity.store(200, Ordering::SeqCst);
    h.engine.resync(&h.account_id).await.unwrap();
    let boxes_after = jmap(&h, json!([["Mailbox/get", {}, "mb"]])).await;
    assert_eq!(mailbox_id(&boxes_after, "inbox"), inbox);
    assert_eq!(
        method_result(&boxes_after, "mb")["list"]
            .as_array()
            .unwrap()
            .len(),
        4
    );
    let result = jmap(&h, json!([["Email/query", {"filter":{"inMailbox":inbox}}, "q"], ["Email/get", {"#ids":{"resultOf":"q","name":"Email/query","path":"/ids"}}, "get"], ["Email/changes", {"sinceState":old_state}, "changes"]])).await;
    let emails = method_result(&result, "get")["list"].as_array().unwrap();
    assert_eq!(emails.len(), 1);
    assert_eq!(emails[0]["id"], survivor);
    assert_eq!(emails[0]["keywords"]["$seen"], true);
    assert_eq!(
        method_result(&result, "changes")["destroyed"]
            .as_array()
            .unwrap()
            .len(),
        2
    );
    let row = h.engine.store().get_message(&survivor).await.unwrap();
    assert_eq!((row.uidvalidity, row.uid), (200, 7));
    assert_eq!(
        h.backend.store_flags_calls.load(Ordering::SeqCst),
        0,
        "historical reset must not replay Sieve"
    );
    h.engine.resync(&h.account_id).await.unwrap();
    assert_eq!(
        h.engine
            .store()
            .list_message_ids(&inbox, 100, 0)
            .await
            .unwrap(),
        vec![survivor]
    );
}

#[tokio::test]
async fn local_vacation_submits_once_to_envelope_sender_and_suppresses_automatic_mail() {
    let cases = [
        ("sender@example.net", "me@example.org", ""),
        ("sender@example.net", "me@example.org", ""),
        (
            "list@example.net",
            "me@example.org",
            "List-Id: <list.example.net>\r\n",
        ),
        (
            "auto@example.net",
            "me@example.org",
            "Auto-Submitted: auto-generated\r\n",
        ),
        ("bulk@example.net", "me@example.org", "Precedence: bulk\r\n"),
        ("", "me@example.org", ""),
        ("me@example.org", "me@example.org", ""),
        ("hidden@example.net", "somebody@example.org", ""),
        (
            "loop@example.net",
            "me@example.org",
            "X-Mailwoman-Loop: vacation\r\n",
        ),
    ];
    let messages = cases.iter().enumerate().map(|(i,(sender,to,extra))| {
        ((i+1) as u32,format!("Message-ID: <vacation-{i}@example.net>\r\nReturn-Path: <{sender}>\r\nFrom: forged@example.net\r\nTo: {to}\r\nSubject: Hello\r\n{extra}\r\nHello").into_bytes(),vec![],"2026-07-01T09:00:00Z".into())
    }).collect();
    let h = setup_with(Arc::new(FakeBackend::with_inbox(messages))).await;
    h.engine
        .store()
        .put_setting_value(&mw_store::settings_policy::SettingValueRow {
            scope: mw_store::settings_policy::SettingScope::AdminUser,
            scope_id: h.account_id.clone(),
            key: "sieve.vacationAllowed".into(),
            value: "true".into(),
            locked: true,
            updated_by: "test".into(),
            updated_at: 0,
        })
        .await
        .unwrap();
    h.engine
        .put_local_sieve_script(
            &h.account_id,
            "vacation",
            r#"require "vacation"; vacation :days 7 :subject "Away" "Back soon";"#,
            true,
            &mw_sieve::policy::Policy {
                raw_edit: true,
                vacation_allowed: true,
                ..Default::default()
            },
            mw_sieve::policy::EditKind::Raw,
        )
        .await
        .unwrap();
    h.engine.resync(&h.account_id).await.unwrap();
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 1);
    assert_eq!(
        *h.submitter.last_rcpt.lock().unwrap(),
        vec!["sender@example.net"]
    );
    assert_eq!(*h.submitter.last_sender.lock().unwrap(), "");
    let raw = String::from_utf8(h.submitter.last_raw.lock().unwrap().clone()).unwrap();
    assert!(raw.contains("Auto-Submitted: auto-replied"), "{raw}");
    assert!(raw.contains("Back soon"), "{raw}");
    assert!(raw.contains("In-Reply-To:"), "{raw}");
    // A second sync and a UID epoch reset do not replay historical mail.
    h.engine.resync(&h.account_id).await.unwrap();
    h.backend.uidvalidity.store(200, Ordering::SeqCst);
    h.engine.resync(&h.account_id).await.unwrap();
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 1);
    h.engine
        .store()
        .put_setting_value(&mw_store::settings_policy::SettingValueRow {
            scope: mw_store::settings_policy::SettingScope::AdminUser,
            scope_id: h.account_id.clone(),
            key: "sieve.vacationAllowed".into(),
            value: "false".into(),
            locked: true,
            updated_by: "test".into(),
            updated_at: 1,
        })
        .await
        .unwrap();
    h.backend.state.lock().unwrap().messages.get_mut("INBOX").unwrap().push((20,b"Message-ID: <after-revocation@example.net>\r\nReturn-Path: <new@example.net>\r\nFrom: new@example.net\r\nTo: me@example.org\r\n\r\nNew mail".to_vec(),vec![],"2026-07-01T09:00:00Z".into()));
    let _ = h.engine.resync(&h.account_id).await;
    assert_eq!(
        h.submitter.calls.load(Ordering::SeqCst),
        1,
        "revoked vacation authority must apply at delivery"
    );
}

#[tokio::test]
async fn local_redirect_copy_uses_smtp_and_hot_revocation_prevents_later_forwarding() {
    let message = b"Message-ID: <forward-1@example.net>\r\nReturn-Path: <sender@example.net>\r\nFrom: sender@example.net\r\nTo: me@example.org\r\nSubject: Forward\r\n\r\nHello".to_vec();
    let h = setup_with(Arc::new(FakeBackend::with_inbox(vec![(
        1,
        message.clone(),
        vec![],
        "2026-07-01T09:00:00Z".into(),
    )])))
    .await;
    let setting = |value: &str| mw_store::settings_policy::SettingValueRow {
        scope: mw_store::settings_policy::SettingScope::AdminUser,
        scope_id: h.account_id.clone(),
        key: "cap.sieve.forward_external".into(),
        value: value.into(),
        locked: true,
        updated_by: "test".into(),
        updated_at: 0,
    };
    h.engine
        .store()
        .put_setting_value(&setting("true"))
        .await
        .unwrap();
    h.engine
        .put_local_sieve_script(
            &h.account_id,
            "forward",
            r#"require "copy"; redirect :copy "target@external.test";"#,
            true,
            &mw_sieve::policy::Policy {
                raw_edit: true,
                forward_external: true,
                ..Default::default()
            },
            mw_sieve::policy::EditKind::Raw,
        )
        .await
        .unwrap();
    h.engine.resync(&h.account_id).await.unwrap();
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 1);
    assert_eq!(
        *h.submitter.last_rcpt.lock().unwrap(),
        vec!["target@external.test"]
    );
    assert!(
        h.submitter
            .last_raw
            .lock()
            .unwrap()
            .starts_with(b"X-Mailwoman-Loop: local-sieve\r\n")
    );
    assert_eq!(h.backend.move_calls.load(Ordering::SeqCst), 0);
    h.engine
        .store()
        .put_setting_value(&setting("false"))
        .await
        .unwrap();
    h.backend
        .state
        .lock()
        .unwrap()
        .messages
        .get_mut("INBOX")
        .unwrap()
        .push((
            2,
            String::from_utf8(message)
                .unwrap()
                .replace("forward-1", "forward-2")
                .into_bytes(),
            vec![],
            "2026-07-01T09:00:00Z".into(),
        ));
    let _ = h.engine.resync(&h.account_id).await;
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 1);
}

#[tokio::test]
async fn watch_authentication_rejection_stops_without_retry() {
    let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
    let engine = Arc::new(Engine::new(store));
    let backend = Arc::new(ReconnectBackend {
        watch_calls: AtomicUsize::new(0),
        reject_reconnect: true,
    });
    engine.register_backend(
        "rejected",
        AccountRuntime::new(
            backend.clone(),
            Arc::new(FakeSubmitter::new()),
            "me@example.org",
        ),
    );
    engine.start_watch("rejected").await.unwrap();
    tokio::time::timeout(std::time::Duration::from_secs(5), async {
        while engine.is_registered("rejected") {
            tokio::time::sleep(std::time::Duration::from_millis(20)).await;
        }
    })
    .await
    .unwrap();
    tokio::time::sleep(std::time::Duration::from_secs(3)).await;
    assert_eq!(
        backend.watch_calls.load(Ordering::SeqCst),
        2,
        "initial watch plus exactly one rejected reconnect"
    );
}
#[tokio::test]
async fn obsolete_worker_cannot_reject_a_replacement_runtime() {
    let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
    let engine = Arc::new(Engine::new(store));
    let old: Arc<dyn AccountBackend> = Arc::new(ReconnectBackend {
        watch_calls: AtomicUsize::new(0),
        reject_reconnect: true,
    });
    let replacement: Arc<dyn AccountBackend> = Arc::new(ReconnectBackend {
        watch_calls: AtomicUsize::new(0),
        reject_reconnect: false,
    });
    engine.register_backend(
        "replaced",
        AccountRuntime::new(
            old.clone(),
            Arc::new(FakeSubmitter::new()),
            "me@example.org",
        ),
    );
    engine.register_backend(
        "replaced",
        AccountRuntime::new(
            replacement,
            Arc::new(FakeSubmitter::new()),
            "me@example.org",
        ),
    );
    engine.reject_runtime_credentials("replaced", &old).await;
    assert!(engine.is_registered("replaced"));
}

#[tokio::test]
async fn mailbox_status_rejects_only_the_runtime_that_failed_authentication() {
    let h = setup().await;
    let store = h.engine.store();
    let revision = store
        .account_credential_revision(&h.account_id)
        .await
        .unwrap();
    let register = |backend: Arc<FakeBackend>, revision: &[u8]| {
        let mut runtime = AccountRuntime::new(backend, h.submitter.clone(), "me@example.org");
        runtime.credential_revision = Some(revision.to_vec());
        h.engine.register_backend(&h.account_id, runtime);
    };
    let fail = |backend: &FakeBackend, error| {
        let gate = Arc::new(HeldBackendCall {
            entered: tokio::sync::Notify::new(),
            release: tokio::sync::Notify::new(),
        });
        *backend.next_list_failure.lock().unwrap() = Some((gate.clone(), error));
        gate
    };
    let status = || h.engine.mailbox_status(&h.account_id, AccountKind::Imap);
    register(h.backend.clone(), &revision);
    let gate = fail(
        &h.backend,
        EngineError::Auth("provider rejected login".into()),
    );
    let mut first = Box::pin(status());
    tokio::select! {
        _ = gate.entered.notified() => {}
        result = &mut first => panic!("returned before provider release: {result:?}"),
    }
    let mut second = Box::pin(status());
    tokio::select! {
        biased;
        result = &mut second => panic!("overlapping read did not join the provider call: {result:?}"),
        _ = std::future::ready(()) => {}
    }
    gate.release.notify_one();
    let ((a, b), rejection) =
        mw_store::pool_telemetry::measure_queries(async { tokio::join!(first, second) }).await;
    assert!(matches!(a, Err(EngineError::Auth(_))));
    assert!(matches!(b, Err(EngineError::Auth(_))));
    assert_eq!(h.backend.list_calls.load(Ordering::SeqCst), 1);
    assert_eq!(
        rejection.write.calls, 1,
        "one durable rejection for both callers"
    );
    assert!(!h.engine.is_registered(&h.account_id));
    assert!(
        h.engine
            .credential_revision_rejected(&h.account_id, &revision)
    );
    let account = store.get_account(&h.account_id).await.unwrap();
    let policy: Value = serde_json::from_str(&account.sync_policy_json).unwrap();
    assert_eq!(policy["credential_rejected"], true);

    let rotate = async |password: &str| {
        store
            .upsert_account_by_identity(
                &NewAccount {
                    kind: account.kind,
                    host: &account.host,
                    port: account.port,
                    tls: &account.tls,
                    username: &account.username,
                    sync_policy_json: "{}",
                },
                &Credentials {
                    username: account.username.clone(),
                    password: password.into(),
                },
            )
            .await
            .unwrap();
        store
            .account_credential_revision(&h.account_id)
            .await
            .unwrap()
    };
    let fresh = rotate("fresh").await;
    assert_ne!(revision, fresh);
    let backend = Arc::new(FakeBackend::new());
    register(backend.clone(), &fresh);
    let gate = fail(&backend, EngineError::Transport("connection reset".into()));
    gate.release.notify_one();
    assert!(matches!(status().await, Err(EngineError::Transport(_))));
    assert!(!status().await.unwrap().is_empty());
    assert_eq!(backend.list_calls.load(Ordering::SeqCst), 2);

    // A replacement can retain its backend object. Rejecting the old call must
    // leave both the new runtime and its distinct credential revision usable.
    let gate = fail(&backend, EngineError::Auth("obsolete connection".into()));
    let mut obsolete = Box::pin(status());
    tokio::select! {
        _ = gate.entered.notified() => {}
        result = &mut obsolete => panic!("returned before provider release: {result:?}"),
    }
    let replacement = rotate("replacement").await;
    assert_ne!(replacement, fresh);
    register(backend.clone(), &replacement);
    gate.release.notify_one();
    let (result, obsolete_rejection) = mw_store::pool_telemetry::measure_queries(obsolete).await;
    assert!(matches!(result, Err(EngineError::Auth(_))));
    assert_eq!(obsolete_rejection.write.calls, 0);
    assert!(!h.engine.credential_revision_rejected(&h.account_id, &fresh));
    assert!(
        !h.engine
            .credential_revision_rejected(&h.account_id, &replacement)
    );
    let account = store.get_account(&h.account_id).await.unwrap();
    let policy: Value = serde_json::from_str(&account.sync_policy_json).unwrap();
    assert_ne!(policy["credential_rejected"], true);
    assert!(!status().await.unwrap().is_empty());
}

#[tokio::test]
async fn rejected_revision_stays_blocked_when_durable_marker_cannot_be_written() {
    let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
    let engine = Arc::new(Engine::new(store));
    let backend: Arc<dyn AccountBackend> = Arc::new(ReconnectBackend {
        watch_calls: AtomicUsize::new(0),
        reject_reconnect: true,
    });
    let mut runtime = AccountRuntime::new(
        backend.clone(),
        Arc::new(FakeSubmitter::new()),
        "me@example.org",
    );
    runtime.credential_revision = Some(vec![1, 2, 3]);
    engine.register_backend("missing-store-row", runtime);
    engine
        .reject_runtime_credentials("missing-store-row", &backend)
        .await;
    assert!(engine.credential_revision_rejected("missing-store-row", &[1, 2, 3]));
    assert!(!engine.credential_revision_rejected("missing-store-row", &[4, 5, 6]));
    assert!(!engine.is_registered("missing-store-row"));
}

#[tokio::test]
async fn import_persists_upstream_date_flags_without_replaying_arrival_rules() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let boxes = jmap(&h, json!([["Mailbox/get", {}, "mb"]])).await;
    let inbox = mailbox_id(&boxes, "inbox");
    let query = jmap(
        &h,
        json!([["Email/query", {"filter":{"inMailbox":inbox}}, "q"]]),
    )
    .await;
    let source = method_result(&query, "q")["ids"][0].as_str().unwrap();
    h.engine
        .put_local_sieve_script(
            &h.account_id,
            "discard-import",
            "discard;",
            true,
            &mw_sieve::policy::Policy {
                raw_edit: true,
                ..Default::default()
            },
            mw_sieve::policy::EditKind::Raw,
        )
        .await
        .unwrap();
    let response=jmap(&h,json!([["Email/import",{"emails":{"new":{"blobId":source,"mailboxIds":{inbox.clone():true},"keywords":{"$seen":true},"receivedAt":"2020-02-03T04:05:06Z"}}},"i"]])).await;
    let imported = method_result(&response, "i")["created"]["new"]["id"]
        .as_str()
        .expect("durable import")
        .to_string();
    assert_ne!(imported, source);
    let saved = h.engine.store().get_message(&imported).await.unwrap();
    assert_eq!(saved.uidvalidity, UIDVALIDITY);
    assert!(saved.uid > 0);
    assert_eq!(saved.internaldate.as_deref(), Some("2020-02-03T04:05:06Z"));
    assert_eq!(saved.mailbox_id, inbox);
    let server = h.backend.state.lock().unwrap().messages["INBOX"].clone();
    let appended = server.last().unwrap();
    assert_eq!(appended.3, "2020-02-03T04:05:06Z");
    assert_eq!(appended.2, vec![Flag::Seen]);
    assert_eq!(h.backend.append_calls.load(Ordering::SeqCst), 1);
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 0);
    h.backend
        .state
        .lock()
        .unwrap()
        .messages
        .get_mut("INBOX")
        .unwrap()
        .last_mut()
        .unwrap()
        .3 = "03-Feb-2020 04:05:06 +0000".into();
    h.engine.resync(&h.account_id).await.unwrap();
    assert!(
        h.engine.store().get_message(&imported).await.is_ok(),
        "later sync must not run discard for an already imported message"
    );
    assert_eq!(
        h.engine
            .store()
            .get_message(&imported)
            .await
            .unwrap()
            .internaldate
            .as_deref(),
        Some("2020-02-03T04:05:06Z")
    );
}

#[tokio::test]
async fn import_refuses_unsupported_or_invalid_specs_before_upstream_mutation() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let boxes = jmap(&h, json!([["Mailbox/get", {}, "mb"]])).await;
    let inbox = mailbox_id(&boxes, "inbox");
    let archive = mailbox_id(&boxes, "archive");
    let query = jmap(
        &h,
        json!([["Email/query", {"filter":{"inMailbox":inbox}}, "q"]]),
    )
    .await;
    let source = method_result(&query, "q")["ids"][0].as_str().unwrap();
    for spec in [
        json!({"blobId":source,"mailboxIds":{inbox.clone():true,archive:true}}),
        json!({"blobId":source,"mailboxIds":{inbox.clone():false}}),
        json!({"blobId":source,"mailboxIds":{inbox.clone():true},"keywords":{"evil\r\nLOGOUT":true}}),
        json!({"blobId":source,"mailboxIds":{inbox.clone():true},"keywords":{"$seen":false}}),
        json!({"blobId":source,"mailboxIds":{inbox.clone():true},"receivedAt":"not-a-date"}),
    ] {
        let response = jmap(&h, json!([["Email/import",{"emails":{"new":spec}},"i"]])).await;
        assert!(
            method_result(&response, "i")["created"]
                .as_object()
                .unwrap()
                .is_empty(),
            "{response}"
        );
    }
    h.backend.import_supported.store(false, Ordering::SeqCst);
    let response=jmap(&h,json!([["Email/import",{"emails":{"new":{"blobId":source,"mailboxIds":{inbox:true}}}},"i"]])).await;
    assert_eq!(
        method_result(&response, "i")["notCreated"]["new"]["type"],
        "forbidden"
    );
    assert_eq!(h.backend.append_calls.load(Ordering::SeqCst), 0);
}

#[tokio::test]
async fn dlp_unreadable_policy_never_dispatches_submission() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    h.engine
        .store()
        .set_setting(
            "v6:admin:security_policy",
            r#"{"dlp_rules_json":"broken policy"}"#,
        )
        .await
        .unwrap();
    let response=jmap(&h,json!([
        ["Email/set",{"create":{"draft":{"from":[{"email":"me@example.org"}],"to":[{"email":"friend@example.org"}],"subject":"Policy unavailable","bodyValues":{"1":{"value":"Synthetic message"}},"textBody":[{"partId":"1","type":"text/plain"}]}}},"draft"],
        ["EmailSubmission/set",{"create":{"send":{"emailId":"#draft"}}},"send"]
    ])).await;
    assert_eq!(
        method_result(&response, "send")["notCreated"]["send"]["code"],
        "dlpPolicyUnavailable"
    );
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 0);
}

#[tokio::test]
async fn dlp_scan_cannot_inspect_another_accounts_draft() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let draft=jmap(&h,json!([["Email/set",{"create":{"draft":{"from":[{"email":"me@example.org"}],"to":[{"email":"friend@example.org"}],"subject":"Private fixture","bodyValues":{"1":{"value":"password synthetic-secret"}},"textBody":[{"partId":"1","type":"text/plain"}]}}},"draft"]])).await;
    let id = method_result(&draft, "draft")["created"]["draft"]["id"]
        .as_str()
        .unwrap();
    let other = h
        .engine
        .store()
        .create_account(
            &NewAccount {
                kind: AccountKind::Imap,
                host: "imap.example.org",
                port: 993,
                tls: "implicit",
                username: "other@example.org",
                sync_policy_json: "{}",
            },
            &Credentials {
                username: "other@example.org".into(),
                password: "fixture".into(),
            },
        )
        .await
        .unwrap();
    h.engine.register_backend(
        other.clone(),
        AccountRuntime::new(
            Arc::new(FakeBackend::new()),
            Arc::new(FakeSubmitter::new()),
            "other@example.org",
        ),
    );
    let response = h
        .engine
        .handle_jmap(
            &other,
            &json!({"methodCalls":[["Dlp/scan",{"draftId":id},"scan"]]}),
        )
        .await;
    assert_eq!(method_result(&response, "scan")["type"], "serverFail");
    assert_eq!(
        method_result(&response, "scan")["code"],
        "dlpInputUnavailable"
    );
    assert!(method_result(&response, "scan").get("list").is_none());
}

fn dlp_test_policy(action: &str, domains: Vec<&str>) -> String {
    json!({"dlp_rules_json":json!([{"id":"fixture","name":"Fixture","enabled":true,"priority":1,"conditions":{"detectors":["pan"],"customRegex":null,"dictionaries":[],"attachmentTypes":[],"maxAttachmentSize":null,"recipientDomains":domains,"recipientDomainMode":"in","classification":null},"action":action,"message":"Restricted"}]).to_string()}).to_string()
}

#[tokio::test]
async fn scoped_sender_delegation_rechecks_administrator_restrictions_on_release() {
    use mw_engine::identity::SenderEligibility::{Denied, Local, Upstream};
    use mw_settings::sender_restrictions::KEY;
    use mw_store::settings_policy::{SettingScope, SettingValueRow};

    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let sender = "alias@upstream.example";
    assert_eq!(
        h.engine
            .sender_eligibility(&h.account_id, sender)
            .await
            .unwrap(),
        Denied
    );
    h.engine.register_backend(
        h.account_id.clone(),
        AccountRuntime::new(h.backend.clone(), h.submitter.clone(), "me@example.org")
            .with_upstream_sender_authority(true),
    );
    assert_eq!(
        h.engine
            .sender_eligibility(&h.account_id, sender)
            .await
            .unwrap(),
        Upstream
    );
    assert_eq!(
        h.engine
            .sender_eligibility(&h.account_id, "me@example.org")
            .await
            .unwrap(),
        Local
    );

    let write = async |scope, scope_id: &str, value: Value, locked| {
        h.engine
            .store()
            .put_setting_value(&SettingValueRow {
                scope,
                scope_id: scope_id.into(),
                key: KEY.into(),
                value: value.to_string(),
                locked,
                updated_by: "fixture".into(),
                updated_at: 1,
            })
            .await
            .unwrap()
    };
    write(
        SettingScope::Domain,
        "example.org",
        json!({"domains":["example.org"]}),
        false,
    )
    .await;
    assert_eq!(
        h.engine
            .sender_eligibility(&h.account_id, sender)
            .await
            .unwrap(),
        Denied
    );
    write(SettingScope::User, &h.account_id, json!({}), false).await;
    assert_eq!(
        h.engine
            .sender_eligibility(&h.account_id, sender)
            .await
            .unwrap(),
        Denied
    );
    write(
        SettingScope::AdminUser,
        &h.account_id,
        json!({"addresses":[sender]}),
        false,
    )
    .await;
    assert_eq!(
        h.engine
            .sender_eligibility(&h.account_id, sender)
            .await
            .unwrap(),
        Upstream
    );

    let queued = jmap(&h, json!([
        ["Email/set",{"create":{"draft":{"from":[{"email":sender}],"to":[{"email":"friend@example.org"}],"subject":"Queued sender"}}},"draft"],
        ["EmailSubmission/set",{"create":{"send":{"emailId":"#draft","mailwomanHold":"manual"}}},"submit"]
    ])).await;
    let submission = method_result(&queued, "submit")["created"]["send"]["id"]
        .as_str()
        .unwrap_or_else(|| panic!("{queued}"));
    write(
        SettingScope::Domain,
        "example.org",
        json!({"domains":["example.org"]}),
        true,
    )
    .await;
    assert_eq!(
        h.engine
            .sender_eligibility(&h.account_id, sender)
            .await
            .unwrap(),
        Denied
    );
    let released = jmap(
        &h,
        json!([["EmailSubmission/set",{"update":{submission:{"mailwomanHold":null}}},"release"]]),
    )
    .await;
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 0, "{released}");
    let result = jmap(
        &h,
        json!([["EmailSubmission/get",{"ids":[submission]},"get"]]),
    )
    .await;
    assert_eq!(
        method_result(&result, "get")["list"][0]["undoStatus"],
        "canceled",
        "{result}"
    );
}

#[tokio::test]
async fn scoped_sender_delegation_never_uses_an_inactive_masked_alias() {
    use mw_engine::identity::SenderEligibility::{Denied, Local};

    let h = setup().await;
    h.engine.register_backend(
        h.account_id.clone(),
        AccountRuntime::new(h.backend.clone(), h.submitter.clone(), "me@example.org")
            .with_upstream_sender_authority(true),
    );
    let alias = "masked@alias.example";
    h.engine
        .store()
        .put_masked_email(&mw_store::MaskedEmailRow {
            id: "owned-alias".into(),
            account_id: h.account_id.clone(),
            alias_addr: alias.into(),
            target_desc: "fixture".into(),
            state: "enabled".into(),
            created_at: "2026-01-01T00:00:00Z".into(),
            last_used_at: None,
        })
        .await
        .unwrap();
    assert_eq!(
        h.engine
            .sender_eligibility(&h.account_id, alias)
            .await
            .unwrap(),
        Local
    );
    h.engine
        .store()
        .set_masked_email_state("owned-alias", "disabled")
        .await
        .unwrap();
    assert_eq!(
        h.engine
            .sender_eligibility(&h.account_id, alias)
            .await
            .unwrap(),
        Denied
    );
}

#[tokio::test]
async fn smtp_sender_refusal_is_terminal_only_for_permanent_replies() {
    use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};

    for (code, terminal) in [(451, false), (550, true)] {
        let h = setup().await;
        h.engine.resync(&h.account_id).await.unwrap();
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let endpoint = listener.local_addr().unwrap();
        let smtp = tokio::spawn(async move {
            let (socket, _) = listener.accept().await.unwrap();
            let (reader, mut writer) = socket.into_split();
            let mut reader = BufReader::new(reader);
            let mut line = String::new();
            writer.write_all(b"220 loopback SMTP\r\n").await.unwrap();
            reader.read_line(&mut line).await.unwrap();
            assert!(line.starts_with("EHLO "));
            writer.write_all(b"250 loopback SMTP\r\n").await.unwrap();
            line.clear();
            reader.read_line(&mut line).await.unwrap();
            assert_eq!(line, "MAIL FROM:<me@example.org>\r\n");
            writer
                .write_all(format!("{code} sensitive provider reply\r\n").as_bytes())
                .await
                .unwrap();
        });
        h.engine.register_backend(
            h.account_id.clone(),
            AccountRuntime::new(
                h.backend.clone(),
                Arc::new(mw_smtp::Submitter::new(mw_smtp::SubmitConfig {
                    host: "127.0.0.1".into(),
                    port: endpoint.port(),
                    security: mw_smtp::Security::Plaintext,
                    credentials: mw_smtp::Credentials::None,
                    ehlo_name: "test".into(),
                })),
                "me@example.org",
            ),
        );
        let queued = jmap(&h, json!([
            ["Email/set",{"create":{"draft":{"to":[{"email":"friend@example.org"}],"subject":"Queued sender"}}},"draft"],
            ["EmailSubmission/set",{"create":{"send":{"emailId":"#draft","mailwomanHoldSeconds":60}}},"submit"]
        ])).await;
        let id = method_result(&queued, "submit")["created"]["send"]["id"]
            .as_str()
            .unwrap_or_else(|| panic!("{queued}"));
        h.engine
            .dispatch_tick_at(chrono::Utc::now() + chrono::Duration::minutes(2))
            .await
            .unwrap();
        tokio::time::timeout(std::time::Duration::from_secs(2), smtp)
            .await
            .unwrap()
            .unwrap();
        let attempt = h
            .engine
            .store()
            .get_submission_attempts(id)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(attempt.next_attempt_at.is_none(), terminal);
        let error = attempt.last_error.unwrap();
        assert!(error.contains(&format!("reply {code}")), "{error}");
        assert!(!error.contains("sensitive"), "{error}");
    }
}

#[tokio::test]
async fn dlp_policy_changed_during_hold_is_rechecked_before_dispatch() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let queued=jmap(&h,json!([
        ["Email/set",{"create":{"draft":{"from":[{"email":"me@example.org"}],"to":[{"email":"friend@example.org"}],"subject":"Queued","bodyValues":{"1":{"value":"4111 1111 1111 1111"}},"textBody":[{"partId":"1","type":"text/plain"}]}}},"draft"],
        ["EmailSubmission/set",{"create":{"send":{"emailId":"#draft","mailwomanHold":"manual"}}},"send"]
    ])).await;
    let id = method_result(&queued, "send")["created"]["send"]["id"]
        .as_str()
        .unwrap();
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 0);
    h.engine
        .store()
        .set_setting(
            "v6:admin:security_policy",
            &dlp_test_policy("block", vec![]),
        )
        .await
        .unwrap();
    let released = jmap(
        &h,
        json!([["EmailSubmission/set",{"update":{id:{"mailwomanHold":null}}},"release"]]),
    )
    .await;
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 0, "{released}");
    let query = jmap(&h, json!([["EmailSubmission/get",{"ids":[id]},"get"]])).await;
    assert_eq!(
        method_result(&query, "get")["list"][0]["undoStatus"],
        "canceled",
        "{query}"
    );
}

#[tokio::test]
async fn dlp_checks_actual_smtp_recipients_not_only_mime_to() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    h.engine
        .store()
        .set_setting(
            "v6:admin:security_policy",
            &dlp_test_policy("block", vec!["outside.example"]),
        )
        .await
        .unwrap();
    let response=jmap(&h,json!([
        ["Email/set",{"create":{"draft":{"from":[{"email":"me@example.org"}],"to":[{"email":"friend@example.org"}],"subject":"Envelope override","bodyValues":{"1":{"value":"4111 1111 1111 1111"}},"textBody":[{"partId":"1","type":"text/plain"}]}}},"draft"],
        ["EmailSubmission/set",{"create":{"send":{"emailId":"#draft","envelope":{"mailFrom":{"email":"me@example.org"},"rcptTo":[{"email":"recipient@outside.example"}]}}}},"send"]
    ])).await;
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 0, "{response}");
}

#[tokio::test]
async fn dlp_encryption_requirement_refuses_matching_plaintext_submission() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    h.engine
        .store()
        .set_setting(
            "v6:admin:security_policy",
            &dlp_test_policy("require-encryption", vec![]),
        )
        .await
        .unwrap();
    let response=jmap(&h,json!([
        ["Email/set",{"create":{"draft":{"from":[{"email":"me@example.org"}],"to":[{"email":"friend@example.org"}],"subject":"Unencrypted","bodyValues":{"1":{"value":"4111 1111 1111 1111"}},"textBody":[{"partId":"1","type":"text/plain"}]}}},"draft"],
        ["EmailSubmission/set",{"create":{"send":{"emailId":"#draft"}}},"send"]
    ])).await;
    assert_eq!(
        method_result(&response, "send")["notCreated"]["send"]["type"],
        "dlpBlocked",
        "{response}"
    );
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 0);
}

#[tokio::test]
async fn dsn_unknown_is_unadvertised_and_refusal_never_falls_back_to_plain_send() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    assert_eq!(h.engine.submission_extensions(&h.account_id), json!({}));
    assert!(!h.engine.dsn_offered(&h.account_id).await.unwrap());
    // An obsolete process-persistent observation is not authority for this runtime.
    h.engine
        .store()
        .set_setting(&format!("smtp_dsn:{}", h.account_id), "true")
        .await
        .unwrap();
    assert!(!h.engine.dsn_offered(&h.account_id).await.unwrap());
    let response=jmap(&h,json!([
        ["Email/set",{"create":{"draft":{"from":[{"email":"me@example.org"}],"to":[{"email":"friend@example.org"}],"subject":"DSN must be honored","bodyValues":{"1":{"value":"hello"}},"textBody":[{"partId":"1","type":"text/plain"}]}}},"draft"],
        ["EmailSubmission/set",{"create":{"send":{"emailId":"#draft","envelope":{"mailFrom":{"email":"me@example.org"},"rcptTo":[{"email":"friend@example.org","parameters":{"NOTIFY":"SUCCESS,FAILURE"}}]}}}},"send"]
    ])).await;
    assert!(
        method_result(&response, "send")["notCreated"]["send"].is_object(),
        "{response}"
    );
    assert_eq!(
        h.submitter.calls.load(Ordering::SeqCst),
        0,
        "unsupported DSN must never retry an ordinary submission"
    );
}

#[tokio::test]
async fn dsn_probe_cannot_publish_a_replaced_runtime_authority() {
    struct HeldProbe {
        entered: tokio::sync::Notify,
        release: tokio::sync::Notify,
    }
    #[async_trait]
    impl MailSubmitter for HeldProbe {
        fn cached_dsn_support(&self) -> bool {
            true
        }
        async fn probe_dsn(&self) -> Result<bool> {
            self.entered.notify_one();
            self.release.notified().await;
            Ok(true)
        }
        async fn submit(&self, _: Outgoing) -> Result<SubmissionResult> {
            panic!("probe must never submit")
        }
    }
    let h = setup().await;
    let probe = Arc::new(HeldProbe {
        entered: tokio::sync::Notify::new(),
        release: tokio::sync::Notify::new(),
    });
    h.engine.register_backend(
        h.account_id.clone(),
        AccountRuntime::new(h.backend.clone(), probe.clone(), "me@example.org"),
    );
    assert_eq!(
        h.engine.submission_extensions(&h.account_id),
        json!({"DSN":[]})
    );
    let engine = h.engine.clone();
    let account = h.account_id.clone();
    let probing = tokio::spawn(async move { engine.dsn_offered(&account).await.unwrap() });
    probe.entered.notified().await;
    h.engine.register_backend(
        h.account_id.clone(),
        AccountRuntime::new(h.backend.clone(), h.submitter.clone(), "me@example.org"),
    );
    probe.release.notify_one();
    assert!(!probing.await.unwrap());
    assert_eq!(h.engine.submission_extensions(&h.account_id), json!({}));
}

#[tokio::test]
async fn account_draft_confirmed_append_is_unsent_and_resumable() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let spec = json!({"subject":"Unsent draft","textBody":[{"partId":"body"}],"bodyValues":{"body":{"value":"editable body"}},"keywords":{"$draft":true}});
    let prepared = h
        .engine
        .prepare_account_draft(&h.account_id, &spec, None)
        .await
        .unwrap();
    assert_eq!(h.backend.append_calls.load(Ordering::SeqCst), 0);
    let id = h.engine.persist_account_draft(prepared).await.unwrap();
    assert_eq!(h.backend.append_calls.load(Ordering::SeqCst), 1);
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 0);
    let row = h.engine.store().get_message(&id).await.unwrap();
    assert!(row.uid > 0 && row.uidvalidity > 0);
    assert_eq!(
        h.engine
            .store()
            .get_mailbox(&row.mailbox_id)
            .await
            .unwrap()
            .role
            .as_deref(),
        Some("drafts")
    );
    let upstream = h.backend.state.lock().unwrap();
    let messages = upstream.messages.get("Drafts").unwrap();
    assert_eq!(messages.len(), 1);
    assert!(messages[0].2.contains(&Flag::Draft));
    assert!(String::from_utf8_lossy(&messages[0].1).contains("editable body"));
}

#[tokio::test]
async fn account_draft_falls_back_to_mailbox_for_unavailable_senders() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    for (id, name, email) in [
        ("allowed", "Mailbox name", "me@example.org"),
        (
            "denied",
            "Unverified name",
            "original-recipient@example.net",
        ),
    ] {
        h.engine
            .store()
            .upsert_native_personal_identity(&mw_store::IdentityRow {
                id: id.into(),
                account_id: h.account_id.clone(),
                name: name.into(),
                email: email.into(),
                source: "configured".into(),
                ..Default::default()
            })
            .await
            .unwrap();
    }

    let spec = json!({"subject":"Unsent reply","to":[{"email":"friend@example.org"}]});
    for (id, name) in [
        ("allowed", Some("Mailbox name")),
        ("denied", None),
        ("deleted", None),
    ] {
        let draft = h
            .engine
            .prepare_account_draft(&h.account_id, &spec, Some(id))
            .await
            .unwrap();
        let email = h.engine.persist_account_draft(draft).await.unwrap();
        {
            let upstream = h.backend.state.lock().unwrap();
            let raw = &upstream.messages["Drafts"].last().unwrap().1;
            let parsed = mw_mime::parse(raw).unwrap().email.from.unwrap();
            assert_eq!(parsed[0].email, "me@example.org", "{id}");
            assert_eq!(
                parsed[0].name.as_deref().filter(|name| !name.is_empty()),
                name,
                "{id}"
            );
        }
        if id != "allowed" {
            let response = jmap(
                &h,
                json!([["EmailSubmission/set", {"create":{"send":{
                "emailId":email,"identityId":id
            }}},"submit"]]),
            )
            .await;
            assert_eq!(
                method_result(&response, "submit")["notCreated"]["send"]["type"],
                "invalidProperties",
                "{id}"
            );
        }
    }
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 0);
}

#[tokio::test]
async fn account_draft_runtime_replacement_after_append_refuses_cache_publication() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let spec = json!({"subject":"Held draft","textBody":[{"partId":"body"}],"bodyValues":{"body":{"value":"private draft"}}});
    let prepared = h
        .engine
        .prepare_account_draft(&h.account_id, &spec, None)
        .await
        .unwrap();
    let gate = Arc::new(HeldBackendCall {
        entered: tokio::sync::Notify::new(),
        release: tokio::sync::Notify::new(),
    });
    *h.backend.held_draft_append.lock().unwrap() = Some(gate.clone());
    let engine = h.engine.clone();
    let saving = tokio::spawn(async move { engine.persist_account_draft(prepared).await });
    gate.entered.notified().await;
    let replacement = Arc::new(FakeBackend::new());
    h.engine.register_backend(
        h.account_id.clone(),
        AccountRuntime::new(replacement.clone(), h.submitter.clone(), "me@example.org"),
    );
    gate.release.notify_one();
    assert!(
        saving.await.unwrap().is_err(),
        "accepted old-runtime APPEND must remain uncertain after replacement"
    );
    assert_eq!(h.backend.append_calls.load(Ordering::SeqCst), 1);
    assert_eq!(replacement.append_calls.load(Ordering::SeqCst), 0);
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 0);
    let response = jmap(
        &h,
        json!([["Email/query",{"filter":{"subject":"Held draft"}},"query"]]),
    )
    .await;
    assert_eq!(
        method_result(&response, "query")["ids"],
        json!([]),
        "accepted coordinates from the replaced runtime must not enter the cache"
    );
}
#[tokio::test]
async fn account_draft_unsupported_and_foreign_blobs_never_append_or_submit() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let spec = json!({"subject":"unsent","textBody":[{"partId":"body"}],"bodyValues":{"body":{"value":"body"}}});
    h.backend.import_supported.store(false, Ordering::SeqCst);
    assert!(
        h.engine
            .prepare_account_draft(&h.account_id, &spec, None)
            .await
            .is_err()
    );
    h.backend.import_supported.store(true, Ordering::SeqCst);
    h.backend.draft_uidplus.store(false, Ordering::SeqCst);
    assert!(
        h.engine
            .prepare_account_draft(&h.account_id, &spec, None)
            .await
            .is_err()
    );
    h.backend.draft_uidplus.store(true, Ordering::SeqCst);
    let mut foreign = spec.clone();
    foreign["attachments"] =
        json!([{"blobId":"Uforeign-owned","name":"secret.txt","size":1,"type":"text/plain"}]);
    assert!(
        h.engine
            .prepare_account_draft(&h.account_id, &foreign, None)
            .await
            .is_err()
    );
    assert_eq!(h.backend.append_calls.load(Ordering::SeqCst), 0);
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 0);
}

#[tokio::test]
async fn account_draft_is_retained_while_queued_and_removed_only_after_confirmed_send() {
    use mw_store::account_drafts::{DraftClaim, DraftSave};
    let h = setup().await;
    h.backend
        .draft_cleanup_supported
        .store(true, Ordering::SeqCst);
    h.engine.resync(&h.account_id).await.unwrap();
    let owner = h
        .engine
        .store()
        .native_personal_subject(&h.account_id)
        .await
        .unwrap()
        .unwrap();
    let input = DraftSave {
        owner: &owner,
        account_id: &h.account_id,
        id: "logical-draft",
        expected_revision: None,
        operation_id: "save-one",
        state: b"editable state",
        summary: b"subject",
        now: 1,
    };
    assert!(matches!(
        h.engine.store().claim_account_draft(&input).await.unwrap(),
        DraftClaim::Claimed
    ));
    let spec = json!({"subject":"Draft finality","to":[{"email":"you@example.org"}],"textBody":[{"partId":"body"}],"bodyValues":{"body":{"value":"hello"}}});
    let prepared = h
        .engine
        .prepare_account_draft(&h.account_id, &spec, None)
        .await
        .unwrap();
    let email = h.engine.persist_account_draft(prepared).await.unwrap();
    let saved = h
        .engine
        .store()
        .complete_account_draft(&owner, "logical-draft", "save-one", &email, 2)
        .await
        .unwrap()
        .unwrap();
    let response=jmap(&h,json!([["Email/set",{"create":{"outgoing":spec}},"d"],["EmailSubmission/set",{"create":{"send":{"emailId":"#outgoing","mailwomanHoldSeconds":3600,"mailwomanAccountDraft":{"id":"logical-draft","revision":saved.revision}}}},"s"]])).await;
    let submission = method_result(&response, "s")["created"]["send"]["id"]
        .as_str()
        .unwrap_or_else(|| panic!("{response}"))
        .to_string();
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 0);
    assert!(
        h.engine
            .store()
            .account_draft(&owner, "logical-draft")
            .await
            .unwrap()
            .is_some()
    );
    let response=jmap(&h,json!([["EmailSubmission/set",{"update":{submission.clone():{"sendAt":null,"mailwomanHoldSeconds":0}}},"s"]])).await;
    assert!(
        method_result(&response, "s")["notUpdated"]
            .get(&submission)
            .is_none(),
        "{response}"
    );
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 1);
    assert!(
        h.engine
            .store()
            .account_draft(&owner, "logical-draft")
            .await
            .unwrap()
            .is_none()
    );
}

#[tokio::test]
async fn account_draft_zero_access_never_appends_plaintext() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    h.engine
        .store()
        .upsert_zeroaccess(&mw_store::ZeroAccessRow {
            account_id: h.account_id.clone(),
            enabled: true,
            wrapped_root_key: vec![1],
            kdf_params_json: "{}".into(),
            recovery_wrapped: None,
            paired_devices_json: "[]".into(),
        })
        .await
        .unwrap();
    let spec = json!({"subject":"private","textBody":[{"partId":"body"}],"bodyValues":{"body":{"value":"private body"}}});
    assert!(
        h.engine
            .prepare_account_draft(&h.account_id, &spec, None)
            .await
            .is_err()
    );
    assert_eq!(h.backend.append_calls.load(Ordering::SeqCst), 0);
    assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 0);
}

fn strip_fixture() -> Vec<u8> {
    let body: String = (0..40_000)
        .map(|i| (b'A' + (i % 26) as u8) as char)
        .collect::<String>()
        .as_bytes()
        .chunks(76)
        .map(|c| String::from_utf8_lossy(c).into_owned())
        .collect::<Vec<_>>()
        .join("\r\n");
    format!("From: Ann <ann@example.org>\r\nTo: me@example.org\r\nSubject: Quarterly\r\nMessage-ID: <strip-1@example.org>\r\nDate: Mon, 1 Jun 2026 10:00:00 +0000\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary=\"B1\"\r\n\r\n--B1\r\nContent-Type: text/plain\r\n\r\nSee the deck.\r\n--B1\r\nContent-Type: application/pdf; name=\"deck.pdf\"\r\nContent-Disposition: attachment; filename=\"deck.pdf\"\r\nContent-Transfer-Encoding: base64\r\n\r\n{body}\r\n--B1--\r\n").into_bytes()
}

#[tokio::test]
async fn strip_attachments_imports_a_stripped_copy_with_flags_and_date() {
    let backend = Arc::new(FakeBackend::with_inbox(vec![(
        1,
        strip_fixture(),
        vec![Flag::Seen, Flag::Flagged],
        "2026-01-05T09:00:00Z".into(),
    )]));
    let h = setup_with(backend).await;
    h.engine.resync(&h.account_id).await.unwrap();
    let boxes = jmap(&h, json!([["Mailbox/get", {}, "mb"]])).await;
    let inbox = mailbox_id(&boxes, "inbox");
    let q = jmap(
        &h,
        json!([["Email/query", {"filter":{"inMailbox":inbox}}, "q"]]),
    )
    .await;
    let id = method_result(&q, "q")["ids"][0]
        .as_str()
        .unwrap()
        .to_string();

    // A dry run reports and changes nothing upstream.
    let dry = jmap(&h, json!([["Email/mailwomanStrip", {"ids":[id], "minAttachmentBytes": 1000, "date":"2026-11-06", "dryRun": true}, "s"]])).await;
    let dry = method_result(&dry, "s");
    assert_eq!(dry["replaced"][&id]["parts"], 1);
    assert!(dry["replaced"][&id]["reclaimedBytes"].as_u64().unwrap() > 30_000);
    assert_eq!(h.backend.append_calls.load(Ordering::SeqCst), 0);

    let res = jmap(&h, json!([["Email/mailwomanStrip", {"ids":[id], "minAttachmentBytes": 1000, "date":"2026-11-06"}, "s"]])).await;
    let res = method_result(&res, "s");
    let new_id = res["replaced"][&id]["newId"]
        .as_str()
        .expect("replaced")
        .to_string();
    assert_ne!(new_id, id);
    assert_eq!(h.backend.append_calls.load(Ordering::SeqCst), 1);
    let server = h.backend.state.lock().unwrap().messages["INBOX"].clone();
    let appended = server.last().unwrap();
    assert_eq!(appended.3, "2026-01-05T09:00:00Z");
    assert!(appended.2.contains(&Flag::Seen) && appended.2.contains(&Flag::Flagged));
    let text = String::from_utf8(appended.1.clone()).unwrap();
    assert!(text.contains("Message-ID: <strip-1@example.org>"));
    assert!(text.contains("X-Mailwoman-Stripped: 2026-11-06; part=2;"));
    assert!(text.contains("Attachment removed by retention rule on 2026-11-06: deck.pdf"));
    assert!(text.len() < 2000);
    let stored = h.engine.store().get_message(&new_id).await.unwrap();
    assert_eq!(stored.internaldate.as_deref(), Some("2026-01-05T09:00:00Z"));

    // The copy carries the marker keyword; running again skips it.
    let got = jmap(
        &h,
        json!([["Email/get", {"ids":[new_id], "properties":["keywords","hasAttachment"]}, "g"]]),
    )
    .await;
    let e = &method_result(&got, "g")["list"][0];
    assert_eq!(e["keywords"]["mw-stripped"], true);
    assert_eq!(e["keywords"]["$seen"], true);
    assert_eq!(e["hasAttachment"], false);
    let again = jmap(
        &h,
        json!([["Email/mailwomanStrip", {"ids":[new_id], "minAttachmentBytes": 0}, "s"]]),
    )
    .await;
    assert_eq!(
        method_result(&again, "s")["skipped"][&new_id],
        "alreadyStripped"
    );
    assert_eq!(h.backend.append_calls.load(Ordering::SeqCst), 1);
}

#[tokio::test]
async fn inbox_watch_publishes_before_a_slow_archive_finishes() {
    let backend = Arc::new(FakeBackend::with_inbox(vec![]));
    let h = setup_with(backend.clone()).await;
    h.engine.resync(&h.account_id).await.unwrap();
    let gate = Arc::new(HeldBackendCall {
        entered: tokio::sync::Notify::new(),
        release: tokio::sync::Notify::new(),
    });
    *backend.held_sync.lock().unwrap() = Some(("Archive".into(), gate.clone()));
    let engine = h.engine.clone();
    let account = h.account_id.clone();
    let backfill = tokio::spawn(async move { engine.resync(&account).await });
    tokio::time::timeout(std::time::Duration::from_secs(3), gate.entered.notified())
        .await
        .unwrap();
    backend.state.lock().unwrap().messages.insert(
        "INBOX".into(),
        vec![(
            1,
            plain_msg("new@x", "sender@example.org", "Arrived", "Body"),
            vec![],
            "2026-07-04T09:00:00Z".into(),
        )],
    );
    let mut changes = h.engine.subscribe();
    h.engine.start_watch(&h.account_id).await.unwrap();
    backend
        .watch_sink
        .lock()
        .unwrap()
        .as_ref()
        .unwrap()
        .emit(ChangeEvent::MailboxChanged {
            mailbox: RawMailboxRef {
                name: "INBOX".into(),
                uidvalidity: UIDVALIDITY,
            },
        })
        .unwrap();
    let pushed = tokio::time::timeout(std::time::Duration::from_millis(500), changes.recv()).await;
    gate.release.notify_one();
    backfill.await.unwrap().unwrap();
    assert!(
        pushed.is_ok(),
        "new inbox mail waited for the archive before push"
    );
    assert_eq!(backend.reconcile_calls.load(Ordering::SeqCst), 1);
    h.engine.unregister(&h.account_id);
}

#[tokio::test]
async fn explicit_folder_refresh_reaches_upstream_and_rejects_foreign_folder_ids() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let inbox = h
        .engine
        .store()
        .list_mailboxes(&h.account_id)
        .await
        .unwrap()
        .into_iter()
        .find(|folder| folder.name == "INBOX")
        .unwrap();
    h.backend
        .state
        .lock()
        .unwrap()
        .messages
        .get_mut("INBOX")
        .unwrap()
        .push((
            4,
            plain_msg("manual@x", "sender@example.org", "Manual refresh", "Body"),
            vec![],
            "2026-07-05T09:00:00Z".into(),
        ));
    h.engine
        .store()
        .save_cursor(
            &h.account_id,
            &inbox.id,
            &mw_engine::mapping::cursor_to_json(&SyncCursor::UidWindow {
                uidvalidity: UIDVALIDITY,
                uidnext: 9999,
            }),
        )
        .await
        .unwrap();
    h.engine
        .refresh_mailbox(&h.account_id, Some(&inbox.id))
        .await
        .unwrap();
    assert_eq!(h.backend.reconcile_calls.load(Ordering::SeqCst), 1);
    let response=h.engine.handle_jmap(&h.account_id,&json!({"using":["urn:ietf:params:jmap:core","urn:ietf:params:jmap:mail"],"methodCalls":[["Email/query",{"accountId":h.account_id,"filter":{"inMailbox":inbox.id}},"q"]]})).await;
    assert_eq!(
        response["methodResponses"][0][1]["ids"]
            .as_array()
            .unwrap()
            .len(),
        4
    );
    assert!(
        h.engine
            .refresh_mailbox(&h.account_id, Some("foreign-folder"))
            .await
            .is_err()
    );
}

#[tokio::test]
async fn incomplete_fetch_does_not_advance_the_checkpoint_and_retry_recovers_mail() {
    let h = setup().await;
    h.backend.incomplete_fetch.store(true, Ordering::SeqCst);
    assert!(h.engine.resync(&h.account_id).await.is_err());
    let inbox = h
        .engine
        .store()
        .list_mailboxes(&h.account_id)
        .await
        .unwrap()
        .into_iter()
        .find(|folder| folder.name == "INBOX")
        .unwrap();
    assert!(
        h.engine
            .store()
            .load_cursor(&h.account_id, &inbox.id)
            .await
            .unwrap()
            .is_none()
    );
    h.backend.incomplete_fetch.store(false, Ordering::SeqCst);
    h.engine.resync(&h.account_id).await.unwrap();
    assert_eq!(
        h.engine
            .store()
            .list_message_ids(&inbox.id, 100, 0)
            .await
            .unwrap()
            .len(),
        3
    );
}
#[tokio::test]
async fn initial_sync_starts_watching_before_archive_backfill_finishes() {
    let backend = Arc::new(FakeBackend::with_inbox(vec![]));
    let h = setup_with(backend.clone()).await;
    let gate = Arc::new(HeldBackendCall {
        entered: tokio::sync::Notify::new(),
        release: tokio::sync::Notify::new(),
    });
    *backend.held_sync.lock().unwrap() = Some(("Archive".into(), gate.clone()));
    h.engine.start_initial_sync(&h.account_id);
    tokio::time::timeout(std::time::Duration::from_secs(3), gate.entered.notified())
        .await
        .unwrap();
    assert!(
        backend.watch_sink.lock().unwrap().is_some(),
        "live watch waited for archive backfill"
    );
    gate.release.notify_one();
    h.engine.unregister(&h.account_id);
}

// ---- t55: creation-id references and the draft lifecycle -----------------

fn draft_spec(subject: &str) -> Value {
    json!({
        "from": [{ "email": "me@example.org" }],
        "to": [{ "email": "friend@example.org" }],
        "subject": subject,
        "keywords": { "$draft": true, "$seen": true },
        "bodyValues": { "b": { "value": "Draft body." } },
        "textBody": [{ "partId": "b", "type": "text/plain" }]
    })
}

/// Subjects of the messages in the fake server's Drafts folder.
fn upstream_drafts(h: &Harness) -> Vec<String> {
    let state = h.backend.state.lock().unwrap();
    state
        .messages
        .get("Drafts")
        .map(|rows| {
            rows.iter()
                .map(|row| {
                    let text = String::from_utf8_lossy(&row.1).to_string();
                    text.lines()
                        .find_map(|line| line.strip_prefix("Subject: "))
                        .unwrap_or_default()
                        .trim_end()
                        .to_string()
                })
                .collect()
        })
        .unwrap_or_default()
}

async fn cached_drafts(h: &Harness) -> usize {
    let mb = jmap(h, json!([["Mailbox/get", {}, "mb"]])).await;
    let drafts = mailbox_id(&mb, "drafts");
    let q = jmap(
        h,
        json!([["Email/query", { "filter": { "inMailbox": drafts } }, "q"]]),
    )
    .await;
    method_result(&q, "q")["ids"].as_array().unwrap().len()
}

/// RFC 8620 §5.3: `#<creationId>` in a later call of the same request names
/// the record that call created, in `*/get` ids, `*/set` update keys and
/// `*/set` destroy.
#[tokio::test]
async fn creation_ids_resolve_in_later_calls_of_the_same_request() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let resp = jmap(
        &h,
        json!([
            ["Email/set", { "create": { "d1": draft_spec("Back-referenced draft") } }, "save"],
            ["Email/get", { "ids": ["#d1"], "properties": ["id", "subject", "keywords"] }, "get"],
            ["Email/set", { "update": { "#d1": { "keywords/$flagged": true } } }, "flag"],
            ["Email/set", { "destroy": ["#d1"] }, "discard"]
        ]),
    )
    .await;
    let id = method_result(&resp, "save")["created"]["d1"]["id"]
        .as_str()
        .unwrap_or_else(|| panic!("{resp}"))
        .to_string();
    let got = method_result(&resp, "get");
    assert_eq!(got["list"].as_array().unwrap().len(), 1, "{resp}");
    assert_eq!(got["list"][0]["id"], id);
    assert_eq!(got["list"][0]["subject"], "Back-referenced draft");
    let flag = method_result(&resp, "flag");
    assert!(
        flag["updated"].as_object().unwrap().contains_key(&id),
        "{resp}"
    );
    assert!(flag.get("notUpdated").is_none(), "{resp}");
    assert_eq!(
        method_result(&resp, "discard")["destroyed"],
        json!([id]),
        "{resp}"
    );
}

#[tokio::test]
async fn unknown_creation_ids_are_not_found_and_a_scalar_ids_is_refused() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let resp = jmap(
        &h,
        json!([
            ["Email/get", { "ids": ["#nope"] }, "get"],
            ["Email/set", { "destroy": ["#nope"] }, "discard"],
            ["Email/set", { "create": { "d1": draft_spec("Scalar ids") } }, "save"],
            // The pointer selects one id, not a list: invalidArguments, never
            // an empty answer.
            ["Email/get", { "#ids": { "resultOf": "save", "name": "Email/set", "path": "/created/d1/id" } }, "scalar"],
            ["Email/get", { "#ids": { "resultOf": "save", "name": "Email/set", "path": "/created/*/id" } }, "listed"]
        ]),
    )
    .await;
    assert_eq!(
        method_result(&resp, "get")["notFound"],
        json!(["#nope"]),
        "{resp}"
    );
    assert_eq!(
        method_result(&resp, "discard")["notDestroyed"]["#nope"]["type"],
        "notFound",
        "{resp}"
    );
    let responses = resp["methodResponses"].as_array().unwrap();
    let scalar = responses.iter().find(|r| r[2] == "scalar").unwrap();
    assert_eq!(scalar[0], "error", "{resp}");
    assert_eq!(scalar[1]["type"], "invalidArguments", "{resp}");
    // RFC 8620 §3.7: `*` maps over an array only; `created` is an object.
    let listed = responses.iter().find(|r| r[2] == "listed").unwrap();
    assert_eq!(listed[1]["type"], "invalidResultReference", "{resp}");
}

/// RFC 8620 §3.3: `createdIds` given in the request seeds the creation ids and
/// comes back with this request's creations added; without it, no
/// `createdIds` is returned.
#[tokio::test]
async fn request_created_ids_seed_and_return_the_creation_map() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let first = h
        .engine
        .handle_jmap(
            &h.account_id,
            &json!({ "createdIds": {}, "methodCalls": [
                ["Email/set", { "create": { "d1": draft_spec("Seeded") } }, "save"]
            ]}),
        )
        .await;
    let id = method_result(&first, "save")["created"]["d1"]["id"].clone();
    assert!(id.is_string(), "{first}");
    assert_eq!(first["createdIds"], json!({ "d1": id }), "{first}");
    let second = h
        .engine
        .handle_jmap(
            &h.account_id,
            &json!({ "createdIds": { "d1": id }, "methodCalls": [
                ["Email/get", { "ids": ["#d1"], "properties": ["id"] }, "get"]
            ]}),
        )
        .await;
    assert_eq!(
        method_result(&second, "get")["list"][0]["id"],
        id,
        "{second}"
    );
    let plain = jmap(&h, json!([["Email/get", { "ids": [] }, "get"]])).await;
    assert!(plain.get("createdIds").is_none(), "{plain}");
}

/// Discarding a draft composed through Email/set removes the copy APPENDed to
/// the server's Drafts folder; before t55 it stayed there, and the next sync
/// brought the discarded draft back.
#[tokio::test]
async fn discarding_a_draft_removes_its_upstream_copy() {
    let h = setup().await;
    h.backend
        .draft_cleanup_supported
        .store(true, Ordering::SeqCst);
    h.engine.resync(&h.account_id).await.unwrap();
    let saved = jmap(
        &h,
        json!([["Email/set", { "create": { "d1": draft_spec("Discard me") } }, "save"]]),
    )
    .await;
    let id = method_result(&saved, "save")["created"]["d1"]["id"]
        .as_str()
        .unwrap()
        .to_string();
    assert_eq!(h.backend.append_calls.load(Ordering::SeqCst), 1);
    assert_eq!(upstream_drafts(&h), ["Discard me"]);

    let discarded = jmap(&h, json!([["Email/set", { "destroy": [id] }, "discard"]])).await;
    assert_eq!(
        method_result(&discarded, "discard")["destroyed"],
        json!([id]),
        "{discarded}"
    );
    assert_eq!(h.backend.expunge_calls.load(Ordering::SeqCst), 1);
    assert!(
        upstream_drafts(&h).is_empty(),
        "the discarded draft stayed on the server"
    );
    h.engine.resync(&h.account_id).await.unwrap();
    assert_eq!(
        cached_drafts(&h).await,
        0,
        "the discarded draft came back on sync"
    );
}

/// A re-save is a new draft plus the destroy of the old one (JMAP Emails are
/// immutable): the server ends with exactly the latest copy.
#[tokio::test]
async fn re_saving_a_draft_leaves_only_the_latest_upstream_copy() {
    let h = setup().await;
    h.backend
        .draft_cleanup_supported
        .store(true, Ordering::SeqCst);
    h.engine.resync(&h.account_id).await.unwrap();
    let first = jmap(
        &h,
        json!([["Email/set", { "create": { "d1": draft_spec("Version 1") } }, "s1"]]),
    )
    .await;
    let v1 = method_result(&first, "s1")["created"]["d1"]["id"]
        .as_str()
        .unwrap()
        .to_string();
    let second = jmap(
        &h,
        json!([["Email/set", { "create": { "d2": draft_spec("Version 2") }, "destroy": [v1] }, "s2"]]),
    )
    .await;
    assert_eq!(
        method_result(&second, "s2")["destroyed"],
        json!([v1]),
        "{second}"
    );
    assert_eq!(h.backend.append_calls.load(Ordering::SeqCst), 2);
    assert_eq!(upstream_drafts(&h), ["Version 2"]);
}

/// A server that cannot expunge one message on its own keeps the copy (as the
/// send path does); the draft is still discarded here. A transport failure
/// keeps the draft so the discard can be retried and remove both.
#[tokio::test]
async fn draft_copy_removal_unsupported_or_failing() {
    let h = setup().await;
    h.engine.resync(&h.account_id).await.unwrap();
    let saved = jmap(
        &h,
        json!([["Email/set", { "create": { "d1": draft_spec("Kept upstream") } }, "save"]]),
    )
    .await;
    let id = method_result(&saved, "save")["created"]["d1"]["id"]
        .as_str()
        .unwrap()
        .to_string();
    // draft_cleanup_supported is false: expunge answers Unsupported.
    let out = jmap(&h, json!([["Email/set", { "destroy": [id] }, "discard"]])).await;
    assert_eq!(
        method_result(&out, "discard")["destroyed"],
        json!([id]),
        "{out}"
    );
    assert_eq!(upstream_drafts(&h), ["Kept upstream"]);

    h.backend
        .state
        .lock()
        .unwrap()
        .messages
        .insert("Drafts".into(), vec![]);
    let saved = jmap(
        &h,
        json!([["Email/set", { "create": { "d1": draft_spec("Retry me") } }, "save"]]),
    )
    .await;
    let id = method_result(&saved, "save")["created"]["d1"]["id"]
        .as_str()
        .unwrap()
        .to_string();
    h.backend
        .draft_cleanup_supported
        .store(true, Ordering::SeqCst);
    h.backend.expunge_fails.store(true, Ordering::SeqCst);
    let out = jmap(&h, json!([["Email/set", { "destroy": [id] }, "discard"]])).await;
    assert!(
        method_result(&out, "discard")["notDestroyed"]
            .get(&id)
            .is_some(),
        "{out}"
    );
    h.backend.expunge_fails.store(false, Ordering::SeqCst);
    let out = jmap(&h, json!([["Email/set", { "destroy": [id] }, "discard"]])).await;
    assert_eq!(
        method_result(&out, "discard")["destroyed"],
        json!([id]),
        "{out}"
    );
    assert!(upstream_drafts(&h).is_empty());
}

/// Sending a draft leaves no copy in the server's Drafts folder.
#[tokio::test]
async fn sending_a_draft_leaves_no_upstream_draft_copy() {
    let h = setup().await;
    h.backend
        .draft_cleanup_supported
        .store(true, Ordering::SeqCst);
    h.engine.resync(&h.account_id).await.unwrap();
    let resp = jmap(
        &h,
        json!([
            ["Email/set", { "create": { "d1": draft_spec("Sent draft") } }, "save"],
            ["EmailSubmission/set", { "create": { "s1": { "emailId": "#d1" } } }, "send"]
        ]),
    )
    .await;
    assert!(
        method_result(&resp, "send")["created"]["s1"]["id"].is_string(),
        "{resp}"
    );
    assert!(
        upstream_drafts(&h).is_empty(),
        "the sent draft stayed in Drafts upstream"
    );
    h.engine.resync(&h.account_id).await.unwrap();
    assert_eq!(cached_drafts(&h).await, 0);
}

/// t63 F2: a message above the backend's size limit is reported in the sync
/// health and skipped, with or without a size reported up front; the other
/// messages are ingested and the sync completes (the folder does not stall).
#[tokio::test]
async fn an_oversized_message_is_reported_and_skipped() {
    for unreported in [false, true] {
        let big = plain_msg(
            "big@example.org",
            "a@example.org",
            "Big",
            &"x".repeat(20_000),
        );
        let backend = Arc::new(FakeBackend::with_inbox(vec![
            (
                1,
                plain_msg("one@example.org", "a@example.org", "One", "small"),
                vec![],
                "2026-07-01T09:00:00Z".into(),
            ),
            (2, big, vec![], "2026-07-02T09:00:00Z".into()),
            (
                3,
                plain_msg("three@example.org", "a@example.org", "Three", "small"),
                vec![],
                "2026-07-03T09:00:00Z".into(),
            ),
        ]));
        backend.max_message.store(10_000, Ordering::SeqCst);
        backend.sizes_unreported.store(unreported, Ordering::SeqCst);
        let h = setup_with(backend).await;
        h.engine
            .resync(&h.account_id)
            .await
            .expect("the sync completes");
        let query = jmap(
            &h,
            json!([["Email/query", {"accountId": h.account_id, "filter": {}}, "q"]]),
        )
        .await;
        let ids = query["methodResponses"][0][1]["ids"]
            .as_array()
            .unwrap()
            .len();
        assert_eq!(
            ids, 2,
            "unreported={unreported}: the two small messages are there: {query}"
        );
        let health = h.engine.sync_health();
        let account = health
            .accounts
            .iter()
            .find(|a| a.account_id == h.account_id)
            .unwrap();
        assert_eq!(account.skipped_too_large, 1, "unreported={unreported}");
        assert_eq!(
            account.last_skipped_too_large.as_ref().unwrap().mailbox,
            "INBOX"
        );
        // A second sync does not stall on it either.
        h.engine.resync(&h.account_id).await.expect("again");
    }
}

/// t63 F2: fetch batches are sized by bytes as well as by count.
#[tokio::test]
async fn fetch_batches_are_sized_by_bytes() {
    let inbox: Vec<ScriptMsg> = (1..=8u32)
        .map(|n| {
            (
                n,
                plain_msg(&format!("m{n}@example.org"), "a@example.org", "M", "body"),
                vec![],
                "2026-07-01T09:00:00Z".into(),
            )
        })
        .collect();
    let backend = Arc::new(FakeBackend::with_inbox(inbox));
    backend
        .reported_size
        .store(12 * 1024 * 1024, Ordering::SeqCst);
    let h = setup_with(backend.clone()).await;
    h.engine.resync(&h.account_id).await.unwrap();
    // 8 x 12 MiB with a 32 MiB batch: at least 4 fetch commands (was 1).
    assert!(
        backend.fetch_commands.load(Ordering::SeqCst) >= 4,
        "{}",
        backend.fetch_commands.load(Ordering::SeqCst)
    );
}

// ---- t129: sending with a saved account draft reference ---------------------
//
// `EmailSubmission/set` create carries `mailwomanAccountDraft {id, revision}`
// so the saved copy is removed after the send. The reference is checked before
// anything is queued. These tests drive the store exactly as the draft HTTP
// handler does (`mw-server/src/account_drafts/mod.rs`) and then send.
// With `MW_TEST_PG` set they run on PostgreSQL, one schema per test.
mod t129_account_draft_send {
    use super::*;
    use mw_store::account_drafts::{AccountDraft, DraftClaim, DraftDiscard, DraftSave};

    const DRAFT: &str = "logical-draft";
    const OTHER_ACCOUNT: &str = "this draft was saved under a different account than the one sending it; copy the text into a new message and send that";
    const GONE: &str = "the saved copy of this draft no longer exists, so it may already have been sent or discarded elsewhere; check Sent, and copy the text into a new message if it still has to go out";

    struct Fixture {
        h: Harness,
        owner: String,
        uploads: std::path::PathBuf,
    }
    impl Drop for Fixture {
        fn drop(&mut self) {
            let _ = std::fs::remove_dir_all(&self.uploads);
        }
    }

    fn unique() -> String {
        static NEXT: AtomicUsize = AtomicUsize::new(0);
        let nanos = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        format!(
            "{}_{nanos}_{}",
            std::process::id(),
            NEXT.fetch_add(1, Ordering::SeqCst)
        )
    }

    async fn fixture() -> Fixture {
        let key = ServerKey::generate();
        let store = match std::env::var("MW_TEST_PG")
            .ok()
            .filter(|dsn| !dsn.is_empty())
        {
            Some(dsn) => {
                use sqlx::Connection;
                let schema = format!("t129_{}", unique());
                let mut admin = sqlx::PgConnection::connect(&dsn).await.unwrap();
                sqlx::query(&format!("CREATE SCHEMA {schema}"))
                    .execute(&mut admin)
                    .await
                    .unwrap();
                let separator = if dsn.contains('?') { '&' } else { '?' };
                Store::open(
                    &format!("{dsn}{separator}options=-csearch_path%3D{schema}"),
                    key,
                )
                .await
                .unwrap()
            }
            None => Store::open_in_memory(key).await.unwrap(),
        };
        let uploads = std::env::temp_dir().join(format!("mw-t129-uploads-{}", unique()));
        let store =
            store.with_upload_backend(Arc::new(mw_store::FsUploadBackend::new(uploads.clone())));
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
        let backend = Arc::new(FakeBackend::new());
        let submitter = Arc::new(FakeSubmitter::new());
        engine.register_backend(
            account_id.clone(),
            AccountRuntime::new(
                backend.clone() as Arc<dyn AccountBackend>,
                submitter.clone() as Arc<dyn MailSubmitter>,
                "me@example.org",
            ),
        );
        backend
            .draft_cleanup_supported
            .store(true, Ordering::SeqCst);
        engine.resync(&account_id).await.unwrap();
        let owner = engine
            .store()
            .native_personal_subject(&account_id)
            .await
            .unwrap()
            .unwrap();
        Fixture {
            h: Harness {
                engine,
                account_id,
                backend,
                submitter,
            },
            owner,
            uploads,
        }
    }

    fn spec(subject: &str) -> Value {
        json!({"subject":subject,"to":[{"email":"you@example.org"}],"textBody":[{"partId":"body"}],"bodyValues":{"body":{"value":"hello"}}})
    }

    async fn claim(f: &Fixture, operation: &str, expected: Option<&str>) -> DraftClaim {
        f.h.engine
            .store()
            .claim_account_draft(&DraftSave {
                owner: &f.owner,
                account_id: &f.h.account_id,
                id: DRAFT,
                expected_revision: expected,
                operation_id: operation,
                state: b"editor state",
                summary: b"subject",
                now: 1,
            })
            .await
            .unwrap()
    }

    /// One successful save, as the handler performs it: claim, prepare,
    /// APPEND, commit, then remove the copy this save replaced.
    async fn save(
        f: &Fixture,
        operation: &str,
        expected: Option<&str>,
        spec: &Value,
    ) -> AccountDraft {
        assert!(matches!(
            claim(f, operation, expected).await,
            DraftClaim::Claimed
        ));
        let prepared =
            f.h.engine
                .prepare_account_draft(&f.h.account_id, spec, None)
                .await
                .unwrap();
        let email = f.h.engine.persist_account_draft(prepared).await.unwrap();
        let saved =
            f.h.engine
                .store()
                .complete_account_draft(&f.owner, DRAFT, operation, &email, 2)
                .await
                .unwrap()
                .unwrap();
        if let Some(old) = saved.cleanup_email_id.as_deref() {
            f.h.engine
                .cleanup_account_draft(&f.h.account_id, old)
                .await
                .unwrap();
            assert!(
                f.h.engine
                    .store()
                    .account_draft_cleanup_done(&f.owner, DRAFT, old)
                    .await
                    .unwrap()
            );
        }
        row(f).await.unwrap()
    }

    async fn row(f: &Fixture) -> Option<AccountDraft> {
        f.h.engine
            .store()
            .account_draft(&f.owner, DRAFT)
            .await
            .unwrap()
    }

    /// The composer's Send: the message and its submission in one request.
    async fn send(f: &Fixture, spec: &Value, revision: &str) -> Value {
        jmap(&f.h, json!([
            ["Email/set", {"create": {"outgoing": spec}}, "d"],
            ["EmailSubmission/set", {"create": {"send": {"emailId": "#outgoing", "mailwomanHoldSeconds": 3600,
                "mailwomanAccountDraft": {"id": DRAFT, "revision": revision}}}}, "s"]
        ]))
        .await
    }

    /// The send was refused before anything was queued: the stated reason, no
    /// submission, no SMTP call.
    async fn assert_refused(f: &Fixture, response: &Value, reason: &str) {
        let error = &method_result(response, "s")["notCreated"]["send"];
        assert_eq!(
            error["description"],
            format!("backend protocol error: {reason}"),
            "{response}"
        );
        assert!(
            method_result(response, "s")["created"]
                .get("send")
                .is_none(),
            "{response}"
        );
        assert_eq!(f.h.submitter.calls.load(Ordering::SeqCst), 0);
        let listed = jmap(&f.h, json!([["EmailSubmission/query", {}, "q"]])).await;
        assert_eq!(method_result(&listed, "q")["ids"], json!([]), "{listed}");
    }

    /// The send was queued; releasing it submits once and removes the saved
    /// draft record and its copy in Drafts.
    async fn assert_sent_and_cleaned(f: &Fixture, response: &Value) {
        let submission = method_result(response, "s")["created"]["send"]["id"]
            .as_str()
            .unwrap_or_else(|| panic!("{response}"))
            .to_string();
        assert_eq!(f.h.submitter.calls.load(Ordering::SeqCst), 0);
        assert!(
            row(f).await.is_some(),
            "the saved draft is kept while the send is held"
        );
        let released = jmap(&f.h, json!([["EmailSubmission/set", {"update": {submission.clone(): {"sendAt": null, "mailwomanHoldSeconds": 0}}}, "s"]])).await;
        assert!(
            method_result(&released, "s")["notUpdated"]
                .get(&submission)
                .is_none(),
            "{released}"
        );
        assert_eq!(f.h.submitter.calls.load(Ordering::SeqCst), 1);
        assert!(
            row(f).await.is_none(),
            "the saved draft record is removed after the send"
        );
    }

    /// Cause A. A save that is refused after an earlier good one leaves the
    /// stored revision and copy untouched; the composer still holds that
    /// revision and must be able to send with it.
    #[tokio::test]
    async fn send_accepts_account_draft_after_a_later_refused_save() {
        let f = fixture().await;
        let message = spec("Refused later save");
        let saved = save(&f, "save-one", None, &message).await;
        let revision = saved.revision.clone().unwrap();
        assert!(matches!(
            claim(&f, "save-two", Some(&revision)).await,
            DraftClaim::Claimed
        ));
        assert!(
            f.h.engine
                .store()
                .refuse_account_draft_save(&f.owner, DRAFT, "save-two")
                .await
                .unwrap()
        );
        let after = row(&f).await.unwrap();
        assert_eq!(after.status, "refused");
        assert_eq!(after.revision.as_deref(), Some(revision.as_str()));
        assert_eq!(after.email_id, saved.email_id);
        assert_eq!(after.cleanup_email_id, None);
        let response = send(&f, &message, &revision).await;
        assert_sent_and_cleaned(&f, &response).await;
    }

    /// One save with an uploaded attachment, as the handler performs it,
    /// including the rebind of the upload to the saved message's own part.
    /// Returns the saved row and the attachment's part id in the saved copy.
    async fn save_with_attachment(
        f: &Fixture,
        operation: &str,
        expected: Option<&str>,
        message: &Value,
    ) -> (AccountDraft, String) {
        assert!(matches!(
            claim(f, operation, expected).await,
            DraftClaim::Claimed
        ));
        let prepared =
            f.h.engine
                .prepare_account_draft(&f.h.account_id, message, None)
                .await
                .unwrap();
        let email = f.h.engine.persist_account_draft(prepared).await.unwrap();
        let parts =
            f.h.engine
                .account_draft_parts_for_rebind(&f.h.account_id, &email, false)
                .await
                .unwrap();
        assert!(parts.get("mailwomanInlineParts").is_none());
        let rebound = parts["attachments"][0]["blobId"]
            .as_str()
            .unwrap_or_else(|| panic!("{parts}"))
            .to_string();
        assert!(
            f.h.engine
                .store()
                .rebind_account_draft_state(&f.owner, DRAFT, operation, b"rebound editor state")
                .await
                .unwrap()
        );
        let saved =
            f.h.engine
                .store()
                .complete_account_draft(&f.owner, DRAFT, operation, &email, 2)
                .await
                .unwrap()
                .unwrap();
        if let Some(old) = saved.cleanup_email_id.as_deref() {
            f.h.engine
                .cleanup_account_draft(&f.h.account_id, old)
                .await
                .unwrap();
            assert!(
                f.h.engine
                    .store()
                    .account_draft_cleanup_done(&f.owner, DRAFT, old)
                    .await
                    .unwrap()
            );
        }
        (row(f).await.unwrap(), rebound)
    }

    /// Why saves were refused in ordinary use (the trigger of cause A): the
    /// send path accepts 32 MiB of attachment bytes, while the draft save
    /// refused a rendered message over 32 MiB, and base64 makes 25 MiB of
    /// attachment about 34 MiB. Such a message could be sent but never
    /// saved. A draft is now saved at every size the send path accepts: saved,
    /// saved again from its own stored part, then sent and removed.
    async fn saved_twice_then_sent(size: usize) {
        let f = fixture().await;
        let bytes = vec![b'x'; size];
        let blob =
            f.h.engine
                .store_upload(&f.h.account_id, "application/octet-stream", &bytes)
                .await
                .unwrap();
        drop(bytes);
        let mut message = spec("Large attachment");
        message["attachments"] = json!([{"blobId": blob, "name": "large.bin", "type": "application/octet-stream", "size": size}]);
        let (first, part) = save_with_attachment(&f, "save-one", None, &message).await;
        // The composer now names the saved copy's part, and saves again.
        message["attachments"][0]["blobId"] = json!(part);
        let (second, part) =
            save_with_attachment(&f, "save-two", first.revision.as_deref(), &message).await;
        assert_eq!(upstream_drafts(&f.h), ["Large attachment"]);
        message["attachments"][0]["blobId"] = json!(part);
        let response = send(&f, &message, second.revision.as_deref().unwrap()).await;
        assert!(
            method_result(&response, "d")["created"]
                .get("outgoing")
                .is_some(),
            "{response}"
        );
        assert_sent_and_cleaned(&f, &response).await;
    }

    #[tokio::test]
    async fn draft_save_accepts_a_25_mib_attachment_the_send_path_accepts() {
        saved_twice_then_sent(25 * 1024 * 1024).await;
    }

    #[tokio::test]
    async fn draft_save_accepts_an_attachment_at_the_send_limit() {
        saved_twice_then_sent(32 * 1024 * 1024).await;
    }

    /// One byte over the attachment limit is refused by the save and by the
    /// send path alike; the refused save does not stop a send of the text
    /// without the attachment.
    #[tokio::test]
    async fn draft_save_and_send_refuse_the_same_oversized_attachment() {
        let f = fixture().await;
        let revision = save(&f, "save-one", None, &spec("Too large"))
            .await
            .revision
            .unwrap();
        let size = 32 * 1024 * 1024 + 1;
        let bytes = vec![b'x'; size];
        let blob =
            f.h.engine
                .store_upload(&f.h.account_id, "application/octet-stream", &bytes)
                .await
                .unwrap();
        drop(bytes);
        let mut message = spec("Too large");
        message["attachments"] = json!([{"blobId": blob, "name": "large.bin", "type": "application/octet-stream", "size": size}]);
        assert!(matches!(
            claim(&f, "save-two", Some(&revision)).await,
            DraftClaim::Claimed
        ));
        assert!(
            f.h.engine
                .prepare_account_draft(&f.h.account_id, &message, None)
                .await
                .is_err()
        );
        assert!(
            f.h.engine
                .store()
                .refuse_account_draft_save(&f.owner, DRAFT, "save-two")
                .await
                .unwrap()
        );
        let response = send(&f, &message, &revision).await;
        assert!(
            method_result(&response, "d")["notCreated"]
                .get("outgoing")
                .is_some(),
            "the send path refuses it too: {response}"
        );
        assert_eq!(f.h.submitter.calls.load(Ordering::SeqCst), 0);
        let response = send(&f, &spec("Too large"), &revision).await;
        assert_sent_and_cleaned(&f, &response).await;
    }

    /// Resume, then send. Loading a draft whose save request was abandoned
    /// before its APPEND marks that save refused (`recover_draft_save`); the
    /// composer receives the stored revision and sends with it.
    #[tokio::test]
    async fn send_accepts_account_draft_resumed_after_an_abandoned_save() {
        let f = fixture().await;
        let message = spec("Abandoned save");
        let revision = save(&f, "save-one", None, &message).await.revision.unwrap();
        assert!(matches!(
            claim(&f, "save-two", Some(&revision)).await,
            DraftClaim::Claimed
        ));
        assert!(
            f.h.engine
                .store()
                .refuse_stale_account_draft_claim(&f.owner, DRAFT, "save-two", i64::MAX)
                .await
                .unwrap()
        );
        let loaded = row(&f).await.unwrap();
        assert_eq!(
            (loaded.status.as_str(), loaded.revision.as_deref()),
            ("refused", Some(revision.as_str()))
        );
        let response = send(&f, &message, &revision).await;
        assert_sent_and_cleaned(&f, &response).await;
    }

    /// Release a held send and return what its submission says afterwards:
    /// exactly one SMTP hand-off, whatever happened to the saved draft.
    async fn release_once(f: &Fixture, response: &Value) -> Value {
        let submission = method_result(response, "s")["created"]["send"]["id"]
            .as_str()
            .unwrap_or_else(|| panic!("not queued: {response}"))
            .to_string();
        let listed = jmap(&f.h, json!([["EmailSubmission/query", {}, "q"]])).await;
        assert_eq!(
            method_result(&listed, "q")["ids"],
            json!([submission]),
            "one submission: {listed}"
        );
        let released = jmap(&f.h, json!([["EmailSubmission/set", {"update": {submission.clone(): {"sendAt": null, "mailwomanHoldSeconds": 0}}}, "s"]])).await;
        assert!(
            method_result(&released, "s")["notUpdated"]
                .get(&submission)
                .is_none(),
            "{released}"
        );
        assert_eq!(f.h.submitter.calls.load(Ordering::SeqCst), 1);
        let got = jmap(
            &f.h,
            json!([["EmailSubmission/get", {"ids": [submission]}, "g"]]),
        )
        .await;
        method_result(&got, "g")["list"][0].clone()
    }

    /// t130, user decision "drafts state and sending are different": a
    /// revision older than the stored one (another window saved again) does
    /// not refuse the send. The composer's text goes out once; the newer saved
    /// draft is not the text that was sent, so it is kept, and the submission
    /// says so with the code `draftStale`.
    #[tokio::test]
    async fn send_with_a_stale_revision_sends_once_and_keeps_the_newer_draft() {
        let f = fixture().await;
        let message = spec("Stale revision");
        let first = save(&f, "save-one", None, &message).await.revision.unwrap();
        let second = save(&f, "save-two", Some(&first), &spec("Newer text"))
            .await
            .revision
            .unwrap();
        assert_ne!(first, second);
        let response = send(&f, &message, &first).await;
        let submission = release_once(&f, &response).await;
        assert!(
            submission["mailwomanLastError"]
                .as_str()
                .is_some_and(|e| e.contains("[draftStale]")),
            "{submission}"
        );
        assert_eq!(
            row(&f).await.unwrap().revision.as_deref(),
            Some(second.as_str())
        );
        assert_eq!(upstream_drafts(&f.h), ["Newer text"]);
    }

    /// The same when the newer save was refused: the revision still differs.
    #[tokio::test]
    async fn send_with_a_stale_revision_after_a_refused_newer_save_sends_once() {
        let f = fixture().await;
        let message = spec("Stale revision");
        let first = save(&f, "save-one", None, &message).await.revision.unwrap();
        let second = save(&f, "save-two", Some(&first), &message)
            .await
            .revision
            .unwrap();
        assert!(matches!(
            claim(&f, "save-three", Some(&second)).await,
            DraftClaim::Claimed
        ));
        assert!(
            f.h.engine
                .store()
                .refuse_account_draft_save(&f.owner, DRAFT, "save-three")
                .await
                .unwrap()
        );
        let response = send(&f, &message, &first).await;
        let submission = release_once(&f, &response).await;
        assert!(
            submission["mailwomanLastError"]
                .as_str()
                .is_some_and(|e| e.contains("[draftStale]")),
            "{submission}"
        );
        assert!(row(&f).await.is_some());
    }

    /// A save that was claimed, or whose APPEND outcome is unknown, may still
    /// write a new copy: the send goes out once, and that draft is kept
    /// (`draftSaveUnconfirmed`) rather than removed under a running save.
    #[tokio::test]
    async fn send_while_a_save_is_unconfirmed_sends_once_and_keeps_the_draft() {
        for uncertain in [false, true] {
            let f = fixture().await;
            let message = spec("Unconfirmed save");
            let revision = save(&f, "save-one", None, &message).await.revision.unwrap();
            assert!(matches!(
                claim(&f, "save-two", Some(&revision)).await,
                DraftClaim::Claimed
            ));
            if uncertain {
                assert!(
                    f.h.engine
                        .store()
                        .uncertain_account_draft(&f.owner, DRAFT, "save-two")
                        .await
                        .unwrap()
                );
            }
            let response = send(&f, &message, &revision).await;
            let submission = release_once(&f, &response).await;
            assert!(
                submission["mailwomanLastError"]
                    .as_str()
                    .is_some_and(|e| e.contains("[draftSaveUnconfirmed]")),
                "{submission}"
            );
            assert!(row(&f).await.is_some());
        }
    }

    /// Cause C, now: a discard that reserved the draft and then failed
    /// upstream no longer blocks Send. The message goes out once and the
    /// cleanup after the send completes the discard.
    #[tokio::test]
    async fn send_after_a_failed_discard_sends_once_and_completes_the_discard() {
        let f = fixture().await;
        let message = spec("Reserved discard");
        let revision = save(&f, "save-one", None, &message).await.revision.unwrap();
        assert!(matches!(
            f.h.engine
                .store()
                .claim_account_draft_discard(&f.owner, DRAFT, Some(&revision))
                .await
                .unwrap(),
            DraftDiscard::Ready(_)
        ));
        let response = send(&f, &message, &revision).await;
        let submission = release_once(&f, &response).await;
        assert_eq!(
            submission["mailwomanLastError"],
            Value::Null,
            "{submission}"
        );
        assert!(row(&f).await.is_none());
        assert_eq!(upstream_drafts(&f.h), Vec::<String>::new());
    }

    /// A replaced copy that has not been removed yet does not block Send:
    /// the message goes out once, then the old copy and the draft are removed.
    #[tokio::test]
    async fn send_with_a_replaced_copy_pending_sends_once_and_removes_both_copies() {
        let f = fixture().await;
        let message = spec("Old copy pending");
        let first = save(&f, "save-one", None, &message).await;
        let revision = first.revision.clone().unwrap();
        assert!(matches!(
            claim(&f, "save-two", Some(&revision)).await,
            DraftClaim::Claimed
        ));
        let prepared =
            f.h.engine
                .prepare_account_draft(&f.h.account_id, &message, None)
                .await
                .unwrap();
        let email = f.h.engine.persist_account_draft(prepared).await.unwrap();
        let second =
            f.h.engine
                .store()
                .complete_account_draft(&f.owner, DRAFT, "save-two", &email, 3)
                .await
                .unwrap()
                .unwrap();
        assert_eq!(second.cleanup_email_id, first.email_id);
        assert_eq!(upstream_drafts(&f.h).len(), 2);
        let response = send(&f, &message, second.revision.as_deref().unwrap()).await;
        let submission = release_once(&f, &response).await;
        assert_eq!(
            submission["mailwomanLastError"],
            Value::Null,
            "{submission}"
        );
        assert!(row(&f).await.is_none());
        assert_eq!(upstream_drafts(&f.h), Vec::<String>::new());
    }

    /// Cause 5: an old copy the user moved out of Drafts, or whose \Draft
    /// flag was removed, is ordinary mail now. Its removal counts as done and
    /// the message is left where it is; before, the marker stayed for good and
    /// blocked that draft's saves and sends.
    #[tokio::test]
    async fn an_old_copy_moved_or_unflagged_by_the_user_no_longer_blocks_its_draft() {
        for moved in [true, false] {
            let f = fixture().await;
            let message = spec("Handled by the user");
            let first = save(&f, "save-one", None, &message).await;
            let old = first.email_id.clone().unwrap();
            let revision = first.revision.clone().unwrap();
            assert!(matches!(
                claim(&f, "save-two", Some(&revision)).await,
                DraftClaim::Claimed
            ));
            let prepared =
                f.h.engine
                    .prepare_account_draft(&f.h.account_id, &message, None)
                    .await
                    .unwrap();
            let email = f.h.engine.persist_account_draft(prepared).await.unwrap();
            let second =
                f.h.engine
                    .store()
                    .complete_account_draft(&f.owner, DRAFT, "save-two", &email, 3)
                    .await
                    .unwrap()
                    .unwrap();
            assert_eq!(second.cleanup_email_id.as_deref(), Some(old.as_str()));
            let patch = if moved {
                let archive = mailbox_id(
                    &jmap(&f.h, json!([["Mailbox/get", {}, "mb"]])).await,
                    "archive",
                );
                json!({ "mailboxIds": { archive: true } })
            } else {
                json!({ "keywords/$draft": null })
            };
            let out = jmap(
                &f.h,
                json!([["Email/set", {"update": {old.clone(): patch}}, "u"]]),
            )
            .await;
            assert!(
                method_result(&out, "u")["notUpdated"].get(&old).is_none(),
                "{out}"
            );
            let expunges = f.h.backend.expunge_calls.load(Ordering::SeqCst);
            f.h.engine
                .cleanup_account_draft(&f.h.account_id, &old)
                .await
                .unwrap();
            assert_eq!(
                f.h.backend.expunge_calls.load(Ordering::SeqCst),
                expunges,
                "nothing is removed"
            );
            assert!(
                f.h.engine
                    .store()
                    .account_draft_cleanup_done(&f.owner, DRAFT, &old)
                    .await
                    .unwrap()
            );
            let got = jmap(
                &f.h,
                json!([["Email/get", {"ids": [old.clone()], "properties": ["id"]}, "g"]]),
            )
            .await;
            assert_eq!(
                method_result(&got, "g")["list"].as_array().map(Vec::len),
                Some(1),
                "the user's message stays: {got}"
            );
        }
    }

    #[tokio::test]
    async fn send_refuses_account_draft_of_another_account() {
        let f = fixture().await;
        let store = f.h.engine.store();
        assert!(matches!(
            store
                .claim_account_draft(&DraftSave {
                    owner: &f.owner,
                    account_id: "another-account",
                    id: DRAFT,
                    expected_revision: None,
                    operation_id: "save-one",
                    state: b"editor state",
                    summary: b"subject",
                    now: 1,
                })
                .await
                .unwrap(),
            DraftClaim::Claimed
        ));
        let saved = store
            .complete_account_draft(&f.owner, DRAFT, "save-one", "email-elsewhere", 2)
            .await
            .unwrap()
            .unwrap();
        let response = send(
            &f,
            &spec("Other account"),
            saved.revision.as_deref().unwrap(),
        )
        .await;
        assert_refused(&f, &response, OTHER_ACCOUNT).await;
        assert!(row(&f).await.is_some());
    }

    #[tokio::test]
    async fn send_refuses_account_draft_that_no_longer_exists() {
        let f = fixture().await;
        let response = send(&f, &spec("Gone"), "never-saved").await;
        assert_refused(&f, &response, GONE).await;
    }

    /// Rebind, then send. A save with an uploaded attachment commits editor
    /// state that names the saved message's own parts; sending with those
    /// part ids and the revision returned by that save is accepted.
    #[tokio::test]
    async fn send_accepts_account_draft_after_attachment_rebind() {
        let f = fixture().await;
        let store = f.h.engine.store();
        let blob =
            f.h.engine
                .store_upload(&f.h.account_id, "text/plain", b"attached text")
                .await
                .unwrap();
        let mut message = spec("Rebound attachment");
        message["attachments"] =
            json!([{"blobId": blob, "name": "note.txt", "type": "text/plain", "size": 13}]);
        assert!(matches!(
            claim(&f, "save-one", None).await,
            DraftClaim::Claimed
        ));
        let prepared =
            f.h.engine
                .prepare_account_draft(&f.h.account_id, &message, None)
                .await
                .unwrap();
        let email = f.h.engine.persist_account_draft(prepared).await.unwrap();
        let parts =
            f.h.engine
                .account_draft_parts_for_rebind(&f.h.account_id, &email, false)
                .await
                .unwrap();
        assert!(parts.get("mailwomanInlineParts").is_none());
        let full =
            f.h.engine
                .account_draft_parts(&f.h.account_id, &email)
                .await
                .unwrap();
        assert_eq!(full["mailwomanInlineParts"], json!([]));
        assert_eq!(parts["attachments"], full["attachments"]);
        let rebound = parts["attachments"][0]["blobId"]
            .as_str()
            .unwrap_or_else(|| panic!("{parts}"))
            .to_string();
        assert_ne!(rebound, blob);
        assert!(
            store
                .rebind_account_draft_state(&f.owner, DRAFT, "save-one", b"rebound editor state")
                .await
                .unwrap()
        );
        let saved = store
            .complete_account_draft(&f.owner, DRAFT, "save-one", &email, 2)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(saved.state, b"rebound editor state");
        message["attachments"][0]["blobId"] = json!(rebound);
        let response = send(&f, &message, saved.revision.as_deref().unwrap()).await;
        assert_sent_and_cleaned(&f, &response).await;
    }
}

// ---- t130: one message, one row in Drafts ---------------------------------
//
// Three ways a message ended up in Drafts more than once: a Send whose
// submission was refused left the Email its own request had created; the copy
// APPENDed for an Email/set draft was ingested by the next sync as a second
// row; and a recalled send left the queued Email behind. The fake server lists
// an APPENDed copy at the next sync, as an IMAP server does. With `MW_TEST_PG`
// set these run on PostgreSQL, one schema per test.
mod t130_draft_duplicates {
    use super::*;

    fn unique() -> String {
        static NEXT: AtomicUsize = AtomicUsize::new(0);
        let nanos = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        format!(
            "{}_{nanos}_{}",
            std::process::id(),
            NEXT.fetch_add(1, Ordering::SeqCst)
        )
    }

    /// A submitter the mail server answers with a permanent refusal.
    struct RefusingSubmitter;
    #[async_trait]
    impl MailSubmitter for RefusingSubmitter {
        async fn submit(&self, _msg: Outgoing) -> Result<SubmissionResult> {
            Err(EngineError::Protocol("550 5.7.1 message refused".into()))
        }
    }

    async fn fixture_with(refusing_smtp: bool) -> Harness {
        let key = ServerKey::generate();
        let store = match std::env::var("MW_TEST_PG")
            .ok()
            .filter(|dsn| !dsn.is_empty())
        {
            Some(dsn) => {
                use sqlx::Connection;
                let schema = format!("t130_{}", unique());
                let mut admin = sqlx::PgConnection::connect(&dsn).await.unwrap();
                sqlx::query(&format!("CREATE SCHEMA {schema}"))
                    .execute(&mut admin)
                    .await
                    .unwrap();
                let separator = if dsn.contains('?') { '&' } else { '?' };
                Store::open(
                    &format!("{dsn}{separator}options=-csearch_path%3D{schema}"),
                    key,
                )
                .await
                .unwrap()
            }
            None => Store::open_in_memory(key).await.unwrap(),
        };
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
        let backend = Arc::new(FakeBackend::new());
        let submitter = Arc::new(FakeSubmitter::new());
        let smtp: Arc<dyn MailSubmitter> = if refusing_smtp {
            Arc::new(RefusingSubmitter)
        } else {
            submitter.clone()
        };
        engine.register_backend(
            account_id.clone(),
            AccountRuntime::new(
                backend.clone() as Arc<dyn AccountBackend>,
                smtp,
                "me@example.org",
            ),
        );
        backend
            .draft_cleanup_supported
            .store(true, Ordering::SeqCst);
        engine.resync(&account_id).await.unwrap();
        Harness {
            engine,
            account_id,
            backend,
            submitter,
        }
    }

    async fn fixture() -> Harness {
        fixture_with(false).await
    }

    async fn role_id(h: &Harness, role: &str) -> String {
        mailbox_id(&jmap(h, json!([["Mailbox/get", {}, "mb"]])).await, role)
    }

    /// Subjects of the Emails listed in the mailbox with this role.
    async fn listed(h: &Harness, role: &str) -> Vec<String> {
        let mailbox = role_id(h, role).await;
        let resp = jmap(
            h,
            json!([
                ["Email/query", { "filter": { "inMailbox": mailbox } }, "q"],
                ["Email/get", { "#ids": { "resultOf": "q", "name": "Email/query", "path": "/ids" }, "properties": ["subject"] }, "g"]
            ]),
        )
        .await;
        let mut subjects: Vec<String> = method_result(&resp, "g")["list"]
            .as_array()
            .unwrap_or_else(|| panic!("{resp}"))
            .iter()
            .map(|email| email["subject"].as_str().unwrap_or_default().to_string())
            .collect();
        subjects.sort();
        subjects
    }

    async fn submissions(h: &Harness) -> usize {
        let resp = jmap(h, json!([["EmailSubmission/query", {}, "q"]])).await;
        method_result(&resp, "q")["ids"].as_array().unwrap().len()
    }

    /// The composer's Send: the message and its submission in one request.
    /// `submission` is merged into the submission's create object.
    async fn send(h: &Harness, subject: &str, submission: Value) -> Value {
        let mut create = json!({ "emailId": "#draft" });
        for (key, value) in submission.as_object().unwrap() {
            create[key] = value.clone();
        }
        jmap(
            h,
            json!([
                ["Email/set", { "create": { "draft": draft_spec(subject) } }, "set"],
                ["EmailSubmission/set", { "create": { "send": create } }, "submit"]
            ]),
        )
        .await
    }

    /// What refuses the submission before anything is queued: it names a saved
    /// account draft that does not exist (the refusal t129 dealt with).
    fn refused_before_queueing() -> Value {
        json!({ "mailwomanAccountDraft": { "id": "never-saved", "revision": "r1" } })
    }

    fn created_email(resp: &Value) -> String {
        method_result(resp, "set")["created"]["draft"]["id"]
            .as_str()
            .unwrap_or_else(|| panic!("{resp}"))
            .to_string()
    }

    /// The `Email/set` response that follows the submission's own response
    /// (RFC 8621 §7.5 puts the implicit one there, under the same call id).
    fn implicit_email_set(resp: &Value) -> Option<&Value> {
        resp["methodResponses"]
            .as_array()
            .unwrap()
            .iter()
            .find(|r| r[0] == "Email/set" && r[2] == "submit")
            .map(|r| &r[1])
    }

    // -- cause 1: a refused Send ------------------------------------------------

    /// Three Sends, each refused before anything was queued: no row stays in
    /// Drafts, no copy stays on the server, nothing was handed to SMTP, and a
    /// later sync brings nothing back.
    #[tokio::test]
    async fn three_refused_sends_leave_nothing_in_drafts() {
        let h = fixture().await;
        let mut answers = Vec::new();
        for attempt in ["Attempt 1", "Attempt 2", "Attempt 3"] {
            let resp = send(&h, attempt, refused_before_queueing()).await;
            assert!(
                method_result(&resp, "submit")["notCreated"]
                    .get("send")
                    .is_some(),
                "{resp}"
            );
            answers.push(resp);
        }
        assert_eq!(h.backend.append_calls.load(Ordering::SeqCst), 3);
        assert_eq!(listed(&h, "drafts").await, Vec::<String>::new());
        assert_eq!(upstream_drafts(&h), Vec::<String>::new());
        // Each answer says that the Email it had created is gone again.
        for resp in &answers {
            let implicit =
                implicit_email_set(resp).unwrap_or_else(|| panic!("no implicit Email/set: {resp}"));
            assert_eq!(
                implicit["destroyed"],
                json!([created_email(resp)]),
                "{resp}"
            );
        }
        assert_eq!(submissions(&h).await, 0);
        assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 0);
        h.engine.resync(&h.account_id).await.unwrap();
        assert_eq!(listed(&h, "drafts").await, Vec::<String>::new());
    }

    /// Only an Email the same request created is removed. A draft that existed
    /// before the request stays, whether the submission names it by id or
    /// through a creation id the request brought along in `createdIds`.
    #[tokio::test]
    async fn a_refused_send_keeps_an_email_that_existed_before_the_request() {
        let h = fixture().await;
        let saved = jmap(
            &h,
            json!([["Email/set", { "create": { "draft": draft_spec("Saved earlier") } }, "set"]]),
        )
        .await;
        let id = created_email(&saved);
        let mut refusal = refused_before_queueing();
        refusal["emailId"] = json!(id);
        let by_id = jmap(
            &h,
            json!([["EmailSubmission/set", { "create": { "send": refusal } }, "submit"]]),
        )
        .await;
        assert!(
            method_result(&by_id, "submit")["notCreated"]
                .get("send")
                .is_some(),
            "{by_id}"
        );
        assert!(implicit_email_set(&by_id).is_none(), "{by_id}");
        let mut refusal = refused_before_queueing();
        refusal["emailId"] = json!("#draft");
        let seeded = h
            .engine
            .handle_jmap(
                &h.account_id,
                &json!({ "createdIds": { "draft": id }, "methodCalls": [
                    ["EmailSubmission/set", { "create": { "send": refusal } }, "submit"]
                ]}),
            )
            .await;
        assert!(
            method_result(&seeded, "submit")["notCreated"]
                .get("send")
                .is_some(),
            "{seeded}"
        );
        assert!(implicit_email_set(&seeded).is_none(), "{seeded}");
        assert_eq!(listed(&h, "drafts").await, ["Saved earlier"]);
        assert_eq!(upstream_drafts(&h), ["Saved earlier"]);
    }

    /// A client that names no saved account draft (any standards JMAP client)
    /// keeps the Email it was told was created, whatever refused the send.
    #[tokio::test]
    async fn a_refused_send_without_an_account_draft_keeps_its_email() {
        let h = fixture().await;
        let resp = send(&h, "Keep me", json!({ "identityId": "no-such-identity" })).await;
        assert!(
            method_result(&resp, "submit")["notCreated"]
                .get("send")
                .is_some(),
            "{resp}"
        );
        assert!(implicit_email_set(&resp).is_none(), "{resp}");
        assert_eq!(submissions(&h).await, 0);
        assert_eq!(listed(&h, "drafts").await, ["Keep me"]);
        assert_eq!(upstream_drafts(&h), ["Keep me"]);
    }

    /// When the copy on the server cannot be removed, the draft is kept and
    /// the response says so: nothing is dropped from the cache while its copy
    /// is still on the server.
    #[tokio::test]
    async fn a_refused_send_keeps_the_draft_when_its_copy_cannot_be_removed() {
        let h = fixture().await;
        h.backend.expunge_fails.store(true, Ordering::SeqCst);
        let resp = send(&h, "Copy stays", refused_before_queueing()).await;
        let id = created_email(&resp);
        let implicit =
            implicit_email_set(&resp).unwrap_or_else(|| panic!("no implicit Email/set: {resp}"));
        assert_eq!(implicit["destroyed"], json!([]), "{resp}");
        assert!(implicit["notDestroyed"].get(&id).is_some(), "{resp}");
        assert_eq!(listed(&h, "drafts").await, ["Copy stays"]);
        assert_eq!(upstream_drafts(&h), ["Copy stays"]);
    }

    /// A send the mail server refused AFTER it was queued has a submission
    /// (shown as failed in the Outbox, where it can be sent again or deleted).
    /// Its message is what that row sends, so it is kept.
    #[tokio::test]
    async fn a_send_that_failed_after_it_was_queued_keeps_its_message() {
        let h = fixture_with(true).await;
        let account_draft = saved_account_draft(&h, "Autosaved copy").await;
        let resp = send(
            &h,
            "Refused by SMTP",
            json!({ "mailwomanAccountDraft": account_draft }),
        )
        .await;
        assert!(
            method_result(&resp, "submit")["notCreated"]
                .get("send")
                .is_some(),
            "{resp}"
        );
        assert!(implicit_email_set(&resp).is_none(), "{resp}");
        assert_eq!(submissions(&h).await, 1);
        assert_eq!(
            listed(&h, "drafts").await,
            ["Autosaved copy", "Refused by SMTP"]
        );
    }

    /// A saved account draft, as the web composer's autosave leaves one; the
    /// value is what its Send names in `mailwomanAccountDraft`.
    async fn saved_account_draft(h: &Harness, subject: &str) -> Value {
        use mw_store::account_drafts::{DraftClaim, DraftSave};
        const ID: &str = "t130-account-draft";
        let store = h.engine.store();
        let owner = store
            .native_personal_subject(&h.account_id)
            .await
            .unwrap()
            .unwrap();
        let claim = store
            .claim_account_draft(&DraftSave {
                owner: &owner,
                account_id: &h.account_id,
                id: ID,
                expected_revision: None,
                operation_id: "save-1",
                state: b"editor state",
                summary: b"subject",
                now: 1,
            })
            .await
            .unwrap();
        assert!(matches!(claim, DraftClaim::Claimed));
        let prepared = h
            .engine
            .prepare_account_draft(&h.account_id, &draft_spec(subject), None)
            .await
            .unwrap();
        let email = h.engine.persist_account_draft(prepared).await.unwrap();
        let saved = store
            .complete_account_draft(&owner, ID, "save-1", &email, 2)
            .await
            .unwrap()
            .unwrap();
        json!({ "id": ID, "revision": saved.revision.unwrap() })
    }

    /// One request, two submissions of the same new Email: one is queued, one
    /// is refused. The queued one still needs the message.
    #[tokio::test]
    async fn a_refused_send_keeps_an_email_another_submission_of_the_request_queued() {
        let h = fixture().await;
        let mut refusal = refused_before_queueing();
        refusal["emailId"] = json!("#draft");
        let resp = jmap(
            &h,
            json!([
                ["Email/set", { "create": { "draft": draft_spec("Queued once") } }, "set"],
                ["EmailSubmission/set", { "create": {
                    "held": { "emailId": "#draft", "mailwomanHoldSeconds": 3600 },
                    "send": refusal
                } }, "submit"]
            ]),
        )
        .await;
        assert!(
            method_result(&resp, "submit")["created"]["held"]["id"].is_string(),
            "{resp}"
        );
        assert!(
            method_result(&resp, "submit")["notCreated"]
                .get("send")
                .is_some(),
            "{resp}"
        );
        assert!(implicit_email_set(&resp).is_none(), "{resp}");
        assert_eq!(listed(&h, "drafts").await, ["Queued once"]);
    }

    // -- cause 2: the APPENDed copy and the sync --------------------------------

    /// A draft created through Email/set is one row after a sync, although its
    /// copy on the server is listed by that sync.
    #[tokio::test]
    async fn an_email_set_draft_is_listed_once_after_a_sync() {
        let h = fixture().await;
        jmap(
            &h,
            json!([["Email/set", { "create": { "draft": draft_spec("Saved once") } }, "set"]]),
        )
        .await;
        assert_eq!(upstream_drafts(&h), ["Saved once"]);
        h.engine.resync(&h.account_id).await.unwrap();
        h.engine.resync(&h.account_id).await.unwrap();
        assert_eq!(listed(&h, "drafts").await, ["Saved once"]);
        let drafts = role_id(&h, "drafts").await;
        h.engine
            .refresh_mailbox(&h.account_id, Some(&drafts))
            .await
            .unwrap();
        assert_eq!(listed(&h, "drafts").await, ["Saved once"]);
    }

    /// The same when the server reports the copy as a changed message (the
    /// QRESYNC / snapshot form) rather than as an added one.
    #[tokio::test]
    async fn an_email_set_draft_is_listed_once_when_its_copy_arrives_as_a_change() {
        let h = fixture().await;
        h.backend.snapshot.store(true, Ordering::SeqCst);
        jmap(
            &h,
            json!([["Email/set", { "create": { "draft": draft_spec("Saved once") } }, "set"]]),
        )
        .await;
        h.engine.resync(&h.account_id).await.unwrap();
        h.engine.resync(&h.account_id).await.unwrap();
        assert_eq!(listed(&h, "drafts").await, ["Saved once"]);
        // The copy is not part of the saved membership either, so the first
        // sync after its draft is gone reports it as new.
        let drafts = role_id(&h, "drafts").await;
        let cursor = h
            .engine
            .store()
            .load_cursor(&h.account_id, &drafts)
            .await
            .unwrap()
            .unwrap();
        let cursor: Value = serde_json::from_str(&cursor).unwrap();
        assert_eq!(cursor["known_uids"], json!([]), "{cursor}");
    }

    /// A held send and a scheduled send wait in Drafts as one row each, through
    /// any number of syncs; once sent, Drafts is empty and Sent has one copy.
    #[tokio::test]
    async fn a_waiting_send_is_listed_once_until_it_is_sent() {
        let h = fixture().await;
        let later = (chrono::Utc::now() + chrono::Duration::hours(2))
            .to_rfc3339_opts(chrono::SecondsFormat::Secs, true);
        let held = send(&h, "Held", json!({ "mailwomanHoldSeconds": 3600 })).await;
        let scheduled = send(&h, "Scheduled", json!({ "sendAt": later })).await;
        let ids: Vec<String> = [&held, &scheduled]
            .iter()
            .map(|resp| {
                method_result(resp, "submit")["created"]["send"]["id"]
                    .as_str()
                    .unwrap_or_else(|| panic!("{resp}"))
                    .to_string()
            })
            .collect();
        h.engine.resync(&h.account_id).await.unwrap();
        h.engine.resync(&h.account_id).await.unwrap();
        assert_eq!(listed(&h, "drafts").await, ["Held", "Scheduled"]);
        for id in &ids {
            let released = jmap(&h, json!([["EmailSubmission/set", { "update": { id.clone(): { "sendAt": null, "mailwomanHoldSeconds": 0 } } }, "s"]])).await;
            assert!(
                method_result(&released, "s")["notUpdated"]
                    .get(id)
                    .is_none(),
                "{released}"
            );
        }
        assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 2);
        assert_eq!(upstream_drafts(&h), Vec::<String>::new());
        h.engine.resync(&h.account_id).await.unwrap();
        assert_eq!(listed(&h, "drafts").await, Vec::<String>::new());
        assert_eq!(listed(&h, "sent").await, ["Held", "Scheduled"]);
    }

    /// An immediate send followed by a sync: nothing in Drafts, one in Sent.
    #[tokio::test]
    async fn an_immediate_send_leaves_nothing_in_drafts_after_a_sync() {
        let h = fixture().await;
        let resp = send(&h, "Sent now", json!({})).await;
        assert!(
            method_result(&resp, "submit")["created"]["send"]["id"].is_string(),
            "{resp}"
        );
        h.engine.resync(&h.account_id).await.unwrap();
        assert_eq!(listed(&h, "drafts").await, Vec::<String>::new());
        assert_eq!(listed(&h, "sent").await, ["Sent now"]);
    }

    /// The copy is hidden only while its draft exists here. When the draft is
    /// gone and the copy could not be removed (a server that cannot expunge one
    /// message), the copy is a message the user has to see: a refresh lists it.
    #[tokio::test]
    async fn the_copy_is_listed_again_once_its_draft_is_gone() {
        let h = fixture().await;
        let saved = jmap(&h, json!([["Email/set", { "create": { "draft": draft_spec("Left on the server") } }, "set"]])).await;
        let id = created_email(&saved);
        h.engine.resync(&h.account_id).await.unwrap();
        assert_eq!(listed(&h, "drafts").await, ["Left on the server"]);
        h.backend
            .draft_cleanup_supported
            .store(false, Ordering::SeqCst);
        let out = jmap(&h, json!([["Email/set", { "destroy": [id] }, "discard"]])).await;
        assert_eq!(
            method_result(&out, "discard")["destroyed"],
            json!([id]),
            "{out}"
        );
        assert_eq!(upstream_drafts(&h), ["Left on the server"]);
        let drafts = role_id(&h, "drafts").await;
        h.engine
            .refresh_mailbox(&h.account_id, Some(&drafts))
            .await
            .unwrap();
        assert_eq!(listed(&h, "drafts").await, ["Left on the server"]);
    }

    /// A message that somebody else put into Drafts is still ingested while a
    /// local draft's copy is hidden next to it.
    #[tokio::test]
    async fn other_messages_in_drafts_are_still_ingested() {
        let h = fixture().await;
        jmap(
            &h,
            json!([["Email/set", { "create": { "draft": draft_spec("Mine") } }, "set"]]),
        )
        .await;
        h.backend
            .append(
                &RawMailboxRef {
                    name: "Drafts".into(),
                    uidvalidity: UIDVALIDITY,
                },
                &plain_msg(
                    "elsewhere@x",
                    "me@example.org",
                    "From another client",
                    "text",
                ),
                &[Flag::Draft],
            )
            .await
            .unwrap();
        h.engine.resync(&h.account_id).await.unwrap();
        assert_eq!(listed(&h, "drafts").await, ["From another client", "Mine"]);
    }

    // -- cause 3: recall ---------------------------------------------------------

    /// What the client's recall relies on: a canceled submission leaves its
    /// Email in Drafts (the server keeps it; "cancel" alone never deletes), a
    /// canceled submission cannot be released, and destroying the Email then
    /// removes the row and the copy on the server.
    #[tokio::test]
    async fn a_recalled_send_leaves_one_email_that_a_destroy_removes() {
        let h = fixture().await;
        let resp = send(&h, "Recalled", json!({ "mailwomanHoldSeconds": 3600 })).await;
        let email = created_email(&resp);
        let submission = method_result(&resp, "submit")["created"]["send"]["id"]
            .as_str()
            .unwrap()
            .to_string();
        let canceled = jmap(&h, json!([["EmailSubmission/set", { "update": { submission.clone(): { "undoStatus": "canceled" } } }, "s"]])).await;
        assert!(
            method_result(&canceled, "s")["updated"]
                .as_object()
                .unwrap()
                .contains_key(&submission),
            "{canceled}"
        );
        h.engine.resync(&h.account_id).await.unwrap();
        assert_eq!(listed(&h, "drafts").await, ["Recalled"]);
        let out = jmap(
            &h,
            json!([["Email/set", { "destroy": [email] }, "discard"]]),
        )
        .await;
        assert_eq!(
            method_result(&out, "discard")["destroyed"],
            json!([email]),
            "{out}"
        );
        let released = jmap(&h, json!([["EmailSubmission/set", { "update": { submission.clone(): { "sendAt": null, "mailwomanHoldSeconds": 0 } } }, "s"]])).await;
        assert!(
            method_result(&released, "s")["notUpdated"]
                .get(&submission)
                .is_some(),
            "{released}"
        );
        assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 0);
        assert_eq!(upstream_drafts(&h), Vec::<String>::new());
        h.engine.resync(&h.account_id).await.unwrap();
        assert_eq!(listed(&h, "drafts").await, Vec::<String>::new());
    }

    // -- cause 4: the removal of a sent message's Drafts copy failed ----------

    /// The removal after the send failed once (connection lost): it is tried
    /// again at the next sync of Drafts, the copy is not listed meanwhile, and
    /// once the server answers it is gone. Before, it was forgotten after the
    /// one failure and came back as a Drafts row for a message already sent.
    #[tokio::test]
    async fn a_failed_copy_removal_after_a_send_is_retried_at_the_next_sync() {
        let h = fixture().await;
        h.backend.expunge_fails.store(true, Ordering::SeqCst);
        let resp = send(&h, "Sent once", json!({})).await;
        let submission = method_result(&resp, "submit")["created"]["send"]["id"]
            .as_str()
            .unwrap_or_else(|| panic!("{resp}"))
            .to_string();
        assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 1);
        let got = jmap(
            &h,
            json!([["EmailSubmission/get", { "ids": [submission] }, "g"]]),
        )
        .await;
        assert!(
            method_result(&got, "g")["list"][0]["mailwomanLastError"]
                .as_str()
                .is_some_and(|e| e.contains("tried again")),
            "{got}"
        );
        assert_eq!(upstream_drafts(&h), ["Sent once"]);
        h.engine.resync(&h.account_id).await.unwrap();
        assert_eq!(listed(&h, "drafts").await, Vec::<String>::new());
        h.backend.expunge_fails.store(false, Ordering::SeqCst);
        h.engine.resync(&h.account_id).await.unwrap();
        assert_eq!(upstream_drafts(&h), Vec::<String>::new());
        assert_eq!(listed(&h, "drafts").await, Vec::<String>::new());
        assert_eq!(listed(&h, "sent").await, ["Sent once"]);
        assert_eq!(
            h.submitter.calls.load(Ordering::SeqCst),
            1,
            "the retry never sends"
        );
    }

    /// A removal that keeps failing is given up after five syncs; the copy is
    /// then a message in Drafts the user sees (and can delete).
    #[tokio::test]
    async fn a_copy_that_cannot_be_removed_is_listed_after_the_retries_run_out() {
        let h = fixture().await;
        h.backend.expunge_fails.store(true, Ordering::SeqCst);
        send(&h, "Stuck copy", json!({})).await;
        for _ in 0..5 {
            h.engine.resync(&h.account_id).await.unwrap();
            assert_eq!(listed(&h, "drafts").await, Vec::<String>::new());
        }
        let drafts = role_id(&h, "drafts").await;
        h.engine
            .refresh_mailbox(&h.account_id, Some(&drafts))
            .await
            .unwrap();
        assert_eq!(listed(&h, "drafts").await, ["Stuck copy"]);
        assert_eq!(h.submitter.calls.load(Ordering::SeqCst), 1);
    }
}
