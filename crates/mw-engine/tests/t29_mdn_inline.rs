//! 26.20 t29-e9: the read-receipt request and inline images of a composed
//! message, what `Email/get` says about a receipt request or a received
//! receipt, and `MDN/send`.
//!
//! Every case drives the real dispatch (`Engine::handle_jmap`) and asserts on
//! what left the engine: the bytes APPENDed to the upstream Drafts folder for a
//! create, and the envelope and bytes handed to the account submitter for a
//! receipt. The submitter here records what it is handed; it can be told to
//! fail, and it notes whether `$mdnsent` was already on the message when it was
//! called.
//!
//! Run:
//!   cargo test -p mw-engine --test t29_mdn_inline --locked -- --test-threads=1

use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};

use async_trait::async_trait;
use serde_json::{Value, json};

use mw_engine::account::AccountRuntime;
use mw_engine::backend::{
    AccountBackend, BackendCaps, ChangeSink, EngineError, Flag, MailboxDelta, MailboxRole,
    MessageRef, MoveOutcome, RawMailbox, RawMailboxRef, RawMessage, Result, SyncCursor,
    WatchHandle,
};
use mw_engine::{Engine, MailSubmitter};
use mw_mime::{EmailAddress, MdnActionMode, MdnDisposition, MdnInput, MdnSendingMode};
use mw_smtp::{Outgoing, SubmissionResult};
use mw_store::{AccountKind, Credentials, FsUploadBackend, NewAccount, ServerKey, Store};

const UIDVALIDITY: u32 = 100;
const ME: &str = "me@example.org";
const ANN: &str = "ann@example.org";

/// A 1×1 PNG.
const PNG: &[u8] = &[
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
    0x89, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
    0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
    0x42, 0x60, 0x82,
];

// ── received mail the backend serves ─────────────────────────────────────────

/// One received message. `return_path` is written as given between `<` and
/// `>`; `None` leaves the header out. `extra` is raw header lines, each ending
/// in CRLF.
fn received(subject: &str, return_path: Option<&str>, to: &str, extra: &str) -> Vec<u8> {
    let mut out = String::new();
    if let Some(path) = return_path {
        out.push_str(&format!("Return-Path: <{path}>\r\n"));
    }
    out.push_str(&format!(
        "From: Ann <{ANN}>\r\nTo: {to}\r\nSubject: {subject}\r\n\
         Message-ID: <{}@example.org>\r\nDate: Mon, 05 Oct 2026 10:00:00 +0000\r\n{extra}\r\n\
         the body\r\n",
        subject.replace(' ', "-")
    ));
    out.into_bytes()
}

fn request_header(value: &str) -> String {
    format!("Disposition-Notification-To: {value}\r\n")
}

/// A disposition notification (built by `mw-mime`) that itself carries a
/// receipt request and an ordinary return path.
fn report_asking_for_a_receipt() -> Vec<u8> {
    let report = mw_mime::build_mdn(&MdnInput {
        from: EmailAddress {
            name: None,
            email: ANN.into(),
        },
        to: ME.into(),
        final_recipient: ANN.into(),
        original_recipient: None,
        original_message_id: Some("sent-earlier@mailwoman.local".into()),
        original_subject: Some("lunch".into()),
        action_mode: MdnActionMode::Manual,
        sending_mode: MdnSendingMode::Manual,
        disposition: MdnDisposition::Displayed,
        message_id: Some("report-1@example.org".into()),
    })
    .unwrap();
    let mut out = format!("Return-Path: <{ANN}>\r\n{}", request_header(ANN)).into_bytes();
    out.extend(report);
    out
}

/// The mail on the server, by folder. Subjects are unique: tests find a
/// message by its subject.
fn scripted_mail() -> HashMap<String, Vec<Vec<u8>>> {
    let ask = request_header(ANN);
    let inbox = vec![
        b"From: daemon@example.org\r\nTo: me@example.org\r\nSubject: Delivery failure fixture\r\nContent-Type: multipart/report; report-type=delivery-status; boundary=dsn\r\n\r\n--dsn\r\nContent-Type: text/plain\r\n\r\nFailed\r\n--dsn\r\nContent-Type: message/delivery-status\r\n\r\nReporting-MTA: dns; mx.example.org\r\n\r\nFinal-Recipient: rfc822; missing@example.org\r\nAction: failed\r\nStatus: 5.1.1\r\nDiagnostic-Code: smtp; 550 no such user\r\n\r\n--dsn--\r\n".to_vec(),
        received("request", Some(ANN), ME, &ask),
        received("plain", Some(ANN), ME, ""),
        received(
            "other address",
            Some(ANN),
            ME,
            &request_header("<boss@example.net>"),
        ),
        received(
            "list mail",
            Some(ANN),
            ME,
            &format!("{ask}List-Id: <announce.example.org>\r\n"),
        ),
        received("no return path", None, ME, &ask),
        received("null return path", Some(""), ME, &ask),
        received("to an alias", Some(ANN), "alias@example.org", &ask),
        // Hostile request headers.
        received(
            "folded bcc",
            Some(ANN),
            ME,
            &format!("Disposition-Notification-To: {ANN}\r\n\tBcc: victim@example.org\r\n"),
        ),
        received(
            "two addresses",
            Some(ANN),
            ME,
            &request_header(&format!("{ANN}, victim@example.org")),
        ),
        received(
            "two headers",
            Some(ANN),
            ME,
            &format!("{ask}{}", request_header("victim@example.org")),
        ),
        received(
            "address in the name",
            Some(ANN),
            ME,
            &request_header(&format!("\"victim@example.org\" <{ANN}>")),
        ),
        // A subject whose encoded word decodes to a line break and a header.
        received(
            "=?utf-8?q?hostile_subject=0D=0ABcc:_victim@example.org?=",
            Some(ANN),
            ME,
            &ask,
        ),
        report_asking_for_a_receipt(),
        // Delivery headers a mail server adds: the address the mail reached.
        received(
            "delivered via alias",
            Some(ANN),
            "list@example.net",
            "Delivered-To: sales@example.org\r\nX-Original-To: sales+promo@example.org\r\n",
        ),
    ];
    HashMap::from([
        ("INBOX".to_string(), inbox),
        (
            "Junk".to_string(),
            vec![received("junk request", Some(ANN), ME, &ask)],
        ),
    ])
}

/// An IMAP-shaped backend serving [`scripted_mail`]. APPENDs are accepted and
/// their bytes kept by folder.
struct FakeBackend {
    mail: HashMap<String, Vec<Vec<u8>>>,
    appended: Mutex<HashMap<String, Vec<Vec<u8>>>>,
}

impl FakeBackend {
    fn new() -> Self {
        Self {
            mail: scripted_mail(),
            appended: Mutex::default(),
        }
    }

    /// The bytes of the last message APPENDed to Drafts.
    fn last_draft(&self) -> Vec<u8> {
        self.appended.lock().unwrap()["Drafts"]
            .last()
            .cloned()
            .expect("a draft was appended")
    }
}

#[async_trait]
impl AccountBackend for FakeBackend {
    async fn capabilities(&self) -> Result<BackendCaps> {
        Ok(BackendCaps {
            uidplus: true,
            special_use: true,
            ..BackendCaps::default()
        })
    }

    async fn list_mailboxes(&self) -> Result<Vec<RawMailbox>> {
        Ok([
            ("INBOX", MailboxRole::Inbox),
            ("Sent", MailboxRole::Sent),
            ("Drafts", MailboxRole::Drafts),
            ("Junk", MailboxRole::Junk),
        ]
        .into_iter()
        .map(|(name, role)| {
            let total = self.mail.get(name).map_or(0, Vec::len) as u32;
            RawMailbox {
                mailbox_ref: RawMailboxRef {
                    name: name.to_string(),
                    uidvalidity: UIDVALIDITY,
                },
                role,
                parent: None,
                uidnext: total + 1,
                highestmodseq: 0,
                total,
                unread: 0,
            }
        })
        .collect())
    }

    async fn sync_mailbox(
        &self,
        mbox: &RawMailboxRef,
        cursor: &SyncCursor,
    ) -> Result<MailboxDelta> {
        let seen = match cursor {
            SyncCursor::UidWindow { uidnext, .. } => *uidnext,
            _ => 1,
        };
        let total = self.mail.get(&mbox.name).map_or(0, Vec::len) as u32;
        let added = (seen.max(1)..=total)
            .map(|uid| MessageRef::Imap {
                mailbox: mbox.clone(),
                uidvalidity: UIDVALIDITY,
                uid,
            })
            .collect();
        Ok(MailboxDelta {
            added,
            flag_changes: Vec::new(),
            removed: Vec::new(),
            next_cursor: SyncCursor::UidWindow {
                uidvalidity: UIDVALIDITY,
                uidnext: total + 1,
            },
        })
    }

    async fn fetch_raw(&self, refs: &[MessageRef]) -> Result<Vec<RawMessage>> {
        Ok(refs
            .iter()
            .filter_map(|r| {
                let MessageRef::Imap { mailbox, uid, .. } = r else {
                    return None;
                };
                let raw = self.mail.get(&mailbox.name)?.get(*uid as usize - 1)?;
                Some(RawMessage {
                    message_ref: r.clone(),
                    raw: raw.clone(),
                    flags: vec![Flag::Seen],
                    internaldate: Some("2026-10-05T10:00:00Z".into()),
                })
            })
            .collect())
    }

    async fn store_flags(&self, _r: &[MessageRef], _a: &[Flag], _rm: &[Flag]) -> Result<()> {
        Ok(())
    }

    async fn move_messages(&self, _r: &[MessageRef], _to: &RawMailboxRef) -> Result<MoveOutcome> {
        Err(EngineError::Unsupported("move".into()))
    }

    async fn append(&self, mbox: &RawMailboxRef, raw: &[u8], _f: &[Flag]) -> Result<MessageRef> {
        let mut appended = self.appended.lock().unwrap();
        let folder = appended.entry(mbox.name.clone()).or_default();
        folder.push(raw.to_vec());
        Ok(MessageRef::Imap {
            mailbox: mbox.clone(),
            uidvalidity: UIDVALIDITY,
            uid: 100 + folder.len() as u32,
        })
    }

    async fn watch(&self, _sink: ChangeSink) -> Result<WatchHandle> {
        let (tx, _rx) = tokio::sync::watch::channel(false);
        Ok(WatchHandle::new(tx))
    }
}

/// Records every message it is handed and accepts all of its recipients, or
/// refuses the connection while `down` is set.
struct RecordingSubmitter {
    handed: Mutex<Vec<Outgoing>>,
    down: AtomicBool,
    uncertain: AtomicBool,
    store: Store,
    /// The message whose flags are read when the submitter is called.
    watched: Mutex<Option<String>>,
    /// Whether the watched message carried `$mdnsent`, per call.
    marked_at_submit: Mutex<Vec<bool>>,
}

impl RecordingSubmitter {
    fn handed(&self) -> Vec<Outgoing> {
        self.handed.lock().unwrap().clone()
    }

    fn only(&self) -> Outgoing {
        let handed = self.handed();
        assert_eq!(handed.len(), 1, "exactly one message handed to SMTP");
        handed.into_iter().next().unwrap()
    }
}

#[async_trait]
impl MailSubmitter for RecordingSubmitter {
    async fn submit(&self, msg: Outgoing) -> Result<SubmissionResult> {
        let watched = self.watched.lock().unwrap().clone();
        if let Some(id) = watched {
            let flags = self.store.get_message(&id).await.unwrap().flags_json;
            self.marked_at_submit
                .lock()
                .unwrap()
                .push(flags.contains("$mdnsent"));
        }
        if self.down.load(Ordering::SeqCst) {
            return Err(EngineError::Auth(
                "authentication refused before MAIL FROM".into(),
            ));
        }
        let accepted = msg.rcpt_to.clone();
        self.handed.lock().unwrap().push(msg);
        if self.uncertain.load(Ordering::SeqCst) {
            return Err(EngineError::Transport("final SMTP response lost".into()));
        }
        Ok(SubmissionResult {
            accepted,
            rejected: Vec::new(),
        })
    }
}

struct Harness {
    engine: Arc<Engine>,
    store: Store,
    account_id: String,
    backend: Arc<FakeBackend>,
    submitter: Arc<RecordingSubmitter>,
}

async fn new_account(store: &Store, username: &str) -> String {
    store
        .create_account(
            &NewAccount {
                kind: AccountKind::Imap,
                host: "imap.example.org",
                port: 993,
                tls: "implicit",
                username,
                sync_policy_json: "{}",
            },
            &Credentials {
                username: username.into(),
                password: "pw".into(),
            },
        )
        .await
        .unwrap()
}

/// An engine with one connected account whose identity is `identity`.
async fn setup_as(identity: &str) -> Harness {
    setup_with_backend(identity, FakeBackend::new()).await
}

async fn setup_with_backend(identity: &str, backend: FakeBackend) -> Harness {
    // Uploads (inline images are uploaded blobs) go to a directory of this
    // test run; it is left for the operating system's temp cleanup.
    let unique = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    let uploads = std::env::temp_dir().join(format!("mw-t29-e9-uploads-{unique}"));
    let store = Store::open_in_memory(ServerKey::generate())
        .await
        .unwrap()
        .with_upload_backend(Arc::new(FsUploadBackend::new(uploads)));
    let account_id = new_account(&store, identity).await;
    let engine = Arc::new(Engine::new(store.clone()));
    let backend = Arc::new(backend);
    let submitter = Arc::new(RecordingSubmitter {
        handed: Mutex::default(),
        down: AtomicBool::new(false),
        uncertain: AtomicBool::new(false),
        store: store.clone(),
        watched: Mutex::default(),
        marked_at_submit: Mutex::default(),
    });
    engine.register_backend(
        account_id.clone(),
        AccountRuntime::new(
            backend.clone() as Arc<dyn AccountBackend>,
            submitter.clone() as Arc<dyn MailSubmitter>,
            identity,
        ),
    );
    engine.resync(&account_id).await.unwrap();
    Harness {
        engine,
        store,
        account_id,
        backend,
        submitter,
    }
}

async fn setup() -> Harness {
    setup_as(ME).await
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

/// `Email/get` for one id, naming the receipt and inline-part properties.
async fn email(h: &Harness, id: &str) -> Value {
    let resp = jmap(
        h,
        json!([["Email/get", {
            "ids": [id],
            "properties": ["subject", "keywords", "mailwomanMdn", "mailwomanMdnReport", "mailwomanInlineParts"]
        }, "g"]]),
    )
    .await;
    result(&resp, "g")["list"][0].clone()
}

/// The id of the message in the folder with `role` whose subject contains
/// `subject`.
async fn find_in(h: &Harness, role: &str, subject: &str) -> String {
    let resp = jmap(h, json!([["Mailbox/get", {}, "m"]])).await;
    let mailbox = result(&resp, "m")["list"]
        .as_array()
        .unwrap()
        .iter()
        .find(|m| m["role"] == role)
        .unwrap_or_else(|| panic!("a {role} mailbox: {resp}"))["id"]
        .as_str()
        .unwrap()
        .to_string();
    let resp = jmap(
        h,
        json!([
            ["Email/query", { "filter": { "inMailbox": mailbox }, "limit": 100 }, "q"],
            ["Email/get", { "#ids": { "resultOf": "q", "name": "Email/query", "path": "/ids" } }, "g"]
        ]),
    )
    .await;
    result(&resp, "g")["list"]
        .as_array()
        .unwrap_or_else(|| panic!("a list: {resp}"))
        .iter()
        .find(|e| e["subject"].as_str().is_some_and(|s| s.contains(subject)))
        .unwrap_or_else(|| panic!("a message with subject {subject:?} in {role}: {resp}"))["id"]
        .as_str()
        .unwrap()
        .to_string()
}

async fn find(h: &Harness, subject: &str) -> String {
    find_in(h, "inbox", subject).await
}

/// `MDN/send`; returns the method's result.
async fn mdn_send(h: &Harness, email_id: &str, automatic: Option<bool>) -> Value {
    let mut args = json!({ "emailId": email_id });
    if let Some(automatic) = automatic {
        args["automatic"] = json!(automatic);
    }
    let resp = jmap(h, json!([["MDN/send", args, "s"]])).await;
    result(&resp, "s").clone()
}

async fn set_policy(h: &Harness, policy: &str) {
    h.store
        .set_setting(&Engine::mdn_policy_key(&h.account_id), policy)
        .await
        .unwrap();
}

/// `Email/set` create of `extra` merged over a plain message; the method result.
async fn create(h: &Harness, extra: Value) -> Value {
    let mut spec = json!({
        "from": [{ "name": "Me Myself", "email": ME }],
        "to": [{ "email": "visible@example.org" }],
        "subject": "Quarterly numbers",
        "bodyValues": { "1": { "value": "the body" } },
        "textBody": [{ "partId": "1", "type": "text/plain" }]
    });
    for (k, v) in extra.as_object().unwrap() {
        spec[k] = v.clone();
    }
    let resp = jmap(
        h,
        json!([["Email/set", { "create": { "draft": spec } }, "c"]]),
    )
    .await;
    result(&resp, "c").clone()
}

fn created_id(set: &Value) -> String {
    set["created"]["draft"]["id"]
        .as_str()
        .unwrap_or_else(|| panic!("draft created: {set}"))
        .to_string()
}

/// Asserts the create was refused as `invalidProperties` naming `property`.
fn assert_invalid(set: &Value, property: &str) {
    assert!(set["created"]["draft"].is_null(), "nothing created: {set}");
    let err = &set["notCreated"]["draft"];
    assert_eq!(err["type"], "invalidProperties", "{set}");
    assert_eq!(err["properties"], json!([property]), "{set}");
}

/// An HTML message whose body refers to each of `cids`.
fn html_with(cids: &[&str]) -> Value {
    let images: String = cids
        .iter()
        .map(|c| format!("<img src=\"cid:{c}\">"))
        .collect();
    json!({
        "bodyValues": { "h": { "value": format!("<p>chart</p>{images}") } },
        "htmlBody": [{ "partId": "h", "type": "text/html" }],
        "textBody": []
    })
}

fn with(mut base: Value, extra: Value) -> Value {
    for (k, v) in extra.as_object().unwrap() {
        base[k] = v.clone();
    }
    base
}

/// The header section of a message, unfolded into one string per field.
fn header_fields(raw: &[u8]) -> Vec<String> {
    let text = String::from_utf8_lossy(raw);
    let head = text
        .split_once("\r\n\r\n")
        .map_or(text.as_ref(), |(head, _)| head);
    let mut fields: Vec<String> = Vec::new();
    for line in head.split("\r\n") {
        if line.starts_with([' ', '\t']) && !fields.is_empty() {
            fields.last_mut().unwrap().push_str(line);
        } else {
            fields.push(line.to_string());
        }
    }
    fields
}

/// The values of the header fields named `name` (any case).
fn field_values(raw: &[u8], name: &str) -> Vec<String> {
    header_fields(raw)
        .iter()
        .filter_map(|f| f.split_once(':'))
        .filter(|(n, _)| n.trim().eq_ignore_ascii_case(name))
        .map(|(_, v)| v.trim().to_string())
        .collect()
}

/// The names of a message's header fields, lower-cased and sorted.
fn field_names(raw: &[u8]) -> Vec<String> {
    let mut names: Vec<String> = header_fields(raw)
        .iter()
        .filter_map(|f| {
            f.split_once(':')
                .map(|(name, _)| name.trim().to_ascii_lowercase())
        })
        .collect();
    names.sort();
    names
}

/// The header fields of a receipt this engine sends manually. Anything else in
/// a receipt's header section was put there by something other than the
/// builder.
const RECEIPT_FIELDS: [&str; 7] = [
    "content-type",
    "date",
    "from",
    "message-id",
    "mime-version",
    "subject",
    "to",
];

/// Asserts `sent` is a receipt to `ANN` alone: null reverse path, one
/// recipient, the fixed header fields, and nothing naming the victim.
fn assert_receipt_to_ann(sent: &Outgoing) {
    assert_eq!(sent.mail_from, "", "null reverse path");
    assert_eq!(sent.rcpt_to, vec![ANN.to_string()]);
    assert_eq!(field_names(&sent.raw), RECEIPT_FIELDS, "header fields");
    assert_eq!(field_values(&sent.raw, "To"), vec![format!("<{ANN}>")]);
    assert_eq!(field_values(&sent.raw, "From"), vec![format!("<{ME}>")]);
    let text = String::from_utf8_lossy(&sent.raw);
    for line in text.split("\r\n") {
        assert!(
            !line.to_ascii_lowercase().starts_with("bcc"),
            "no line of the receipt begins a Bcc field: {line:?}"
        );
    }
    let report = mw_mime::parse_mdn(&sent.raw).expect("the receipt parses as a report");
    assert_eq!(report.final_recipient.as_deref(), Some(ME));
    assert_eq!(report.disposition, MdnDisposition::Displayed);
}

// ── the receipt request of a composed message ────────────────────────────────

/// Precondition and effect: without the property the built message asks for
/// nothing; with it, it asks once, for the sender's own address.
#[tokio::test]
async fn the_receipt_request_names_the_sender_and_only_when_asked_for() {
    let h = setup().await;

    created_id(&create(&h, json!({})).await);
    let plain = h.backend.last_draft();
    assert_eq!(
        field_values(&plain, "Disposition-Notification-To"),
        Vec::<String>::new(),
        "no request without the property"
    );

    created_id(&create(&h, json!({ "mailwomanRequestReadReceipt": false })).await);
    assert!(field_values(&h.backend.last_draft(), "Disposition-Notification-To").is_empty());

    let id = created_id(&create(&h, json!({ "mailwomanRequestReadReceipt": true })).await);
    let asking = h.backend.last_draft();
    assert_eq!(
        field_values(&asking, "Disposition-Notification-To"),
        vec![format!("<{ME}>")],
        "exactly one request, for the From mailbox without its display name"
    );
    // The stored draft reads back as carrying the request.
    let got = email(&h, &id).await;
    assert_eq!(got["mailwomanMdn"]["requestedBy"], ME, "{got}");
}

/// The address is never the client's: nothing in the create can name another
/// one, and a sender that is not a mailbox cannot ask at all.
#[tokio::test]
async fn a_client_cannot_choose_the_receipt_address() {
    let h = setup().await;

    for hostile in [
        json!("victim@example.org"),
        json!({ "email": "victim@example.org" }),
        json!(["victim@example.org"]),
        json!(1),
    ] {
        let set = create(&h, json!({ "mailwomanRequestReadReceipt": hostile })).await;
        assert_invalid(&set, "mailwomanRequestReadReceipt");
    }
    assert!(
        h.backend.appended.lock().unwrap().is_empty(),
        "a refused create stores nothing"
    );

    // The header: property for this name is refused outright (it is not an optional header).
    let set = create(
        &h,
        json!({ "mailwomanRequestReadReceipt": true, "header:Disposition-Notification-To": "victim@example.org" }),
    )
    .await;
    assert_invalid(&set, "header");
    assert!(
        h.backend.appended.lock().unwrap().is_empty(),
        "a refused create stores nothing"
    );

    // Other properties a client might hope are written as headers are not.
    let set = create(
        &h,
        json!({
            "mailwomanRequestReadReceipt": true,
            "headers": [{ "name": "Disposition-Notification-To", "value": "victim@example.org" }],
            "mailwomanReceiptTo": "victim@example.org",
            "replyTo": [{ "email": "elsewhere@example.org" }]
        }),
    )
    .await;
    created_id(&set);
    let raw = h.backend.last_draft();
    assert_eq!(
        field_values(&raw, "Disposition-Notification-To"),
        vec![format!("<{ME}>")]
    );
    assert!(!String::from_utf8_lossy(&raw).contains("victim@example.org"));

    // A sender with no domain is a valid reverse path but cannot be asked.
    let set = create(
        &h,
        json!({ "from": [{ "email": "me" }], "mailwomanRequestReadReceipt": true }),
    )
    .await;
    assert_invalid(&set, "mailwomanRequestReadReceipt");
    // …while the same sender without the request still composes.
    created_id(&create(&h, json!({ "from": [{ "email": "me" }] })).await);
    assert!(field_values(&h.backend.last_draft(), "Disposition-Notification-To").is_empty());
}

// ── inline parts of a composed message ───────────────────────────────────────

/// One inline image: the message is `multipart/related`, the part carries the
/// Content-ID, and `Email/get` on the stored draft lists it with a blob id that
/// serves the uploaded bytes.
#[tokio::test]
async fn draft_export_renders_attachment_bytes_without_appending_or_sending() {
    let h = setup().await;
    let image = h
        .engine
        .store_upload(&h.account_id, "image/png", PNG)
        .await
        .unwrap();
    let file = h
        .engine
        .store_upload(&h.account_id, "text/plain", b"Draft attachment")
        .await
        .unwrap();
    let cid = "chart-1@inline.invalid";
    let spec = with(
        html_with(&[cid]),
        json!({
            "subject": "Draft export",
            "attachments": [
                {"blobId":image,"cid":cid,"disposition":"inline","type":"image/png","name":"chart.png"},
                {"blobId":file,"disposition":"attachment","type":"text/plain","name":"notes.txt"}
            ],
        }),
    );
    let raw = h
        .engine
        .render_draft_message(&h.account_id, &spec, None)
        .await
        .unwrap();
    let message = mail_parser::MessageParser::default().parse(&raw).unwrap();
    assert!(message.body_html(0).unwrap().contains(cid));
    assert!(message.parts.iter().any(|part| part.contents() == PNG));
    assert!(
        message
            .attachments()
            .any(|part| part.contents() == b"Draft attachment")
    );
    assert!(h.backend.appended.lock().unwrap().is_empty());
    assert!(h.submitter.handed().is_empty());
}

#[tokio::test]
async fn an_inline_image_becomes_a_related_part_the_draft_reports() {
    let h = setup().await;
    let blob = h
        .engine
        .store_upload(&h.account_id, "image/png", PNG)
        .await
        .unwrap();

    // Precondition: the same HTML message without the image is not related.
    created_id(&create(&h, html_with(&[])).await);
    assert!(
        !String::from_utf8_lossy(&h.backend.last_draft()).contains("multipart/related"),
        "no inline part, no multipart/related"
    );

    let set = create(
        &h,
        with(
            html_with(&["chart-1@inline.invalid"]),
            json!({ "attachments": [{
                "blobId": blob, "cid": "chart-1@inline.invalid", "disposition": "inline",
                "type": "image/png", "name": "chart.png"
            }] }),
        ),
    )
    .await;
    let id = created_id(&set);
    let raw = h.backend.last_draft();
    let text = String::from_utf8_lossy(&raw);
    assert!(text.contains("multipart/related"), "{text}");
    assert!(
        text.contains("Content-ID: <chart-1@inline.invalid>"),
        "{text}"
    );
    assert!(
        !text.contains("multipart/mixed"),
        "not an attachment: {text}"
    );

    let got = email(&h, &id).await;
    let parts = got["mailwomanInlineParts"].as_array().unwrap();
    assert_eq!(parts.len(), 1, "{got}");
    assert_eq!(parts[0]["cid"], "chart-1@inline.invalid");
    let rebound = h
        .engine
        .account_draft_parts_for_rebind(&h.account_id, &id, true)
        .await
        .unwrap();
    assert_eq!(rebound["mailwomanInlineParts"], got["mailwomanInlineParts"]);
    assert_eq!(parts[0]["type"], "image/png");
    assert_eq!(parts[0]["name"], "chart.png");
    let served = h
        .engine
        .fetch_blob(&h.account_id, parts[0]["blobId"].as_str().unwrap())
        .await
        .unwrap()
        .expect("the listed blob id resolves");
    assert_eq!(served.bytes, PNG, "the part is the uploaded file");
    assert_eq!(served.content_type, "image/png");
}

/// Native HTML may use an image solely in a stylesheet or quoted inline CSS.
/// Both must survive create/submission with the same owned MIME image parts.
#[tokio::test]
async fn native_html_css_cids_create_and_submit_owned_related_images() {
    let h = setup().await;
    let identity = standard_identity(&h).await;
    let blob = h
        .engine
        .store_upload(&h.account_id, "image/png", PNG)
        .await
        .unwrap();
    let html = r#"<style>
        /* .fake { background: url(cid:comment); } */
        .chart { background-image: url("CID:sheet%40inline.invalid"); }
        .chart::after { content: 'cid:literal-string'; }
    </style>
    <!-- <img src="cid:comment-image"> -->
    <div class="chart" style="background-image:url(&quot;cid:quoted%40inline.invalid&quot;)">cid:literal-text</div>"#;
    let body = json!({"bodyValues":{"h":{"value":html}},"htmlBody":[{"partId":"h","type":"text/html"}],"textBody":[],"attachments":[
        {"blobId":blob,"cid":"sheet@inline.invalid","disposition":"inline","type":"image/png","name":"sheet.png"},
        {"blobId":blob,"cid":"quoted@inline.invalid","disposition":"inline","type":"image/png","name":"quoted.png"}
    ]});
    let id = created_id(&create(&h, body.clone()).await);
    let got = email(&h, &id).await;
    let parts = got["mailwomanInlineParts"].as_array().unwrap();
    assert_eq!(parts.len(), 2, "{got}");
    for cid in ["sheet@inline.invalid", "quoted@inline.invalid"] {
        let part = parts.iter().find(|part| part["cid"] == cid).unwrap();
        let served = h
            .engine
            .fetch_blob(&h.account_id, part["blobId"].as_str().unwrap())
            .await
            .unwrap()
            .unwrap();
        assert_eq!(served.bytes, PNG);
    }
    let stored = h.backend.appended.lock().unwrap()["Drafts"].len();
    let mut unknown = body;
    unknown["bodyValues"]["h"]["value"] = json!(format!(
        "{html}<style>.unknown {{ background:url(cid:missing); }}</style>"
    ));
    assert_invalid(&create(&h, unknown).await, "htmlBody");
    assert_eq!(h.backend.appended.lock().unwrap()["Drafts"].len(), stored);
    assert!(h.submitter.handed().is_empty());

    let response = jmap(&h, json!([["EmailSubmission/set",{"create":{"send":{"emailId":id,"identityId":identity,"mailwomanHoldSeconds":0}}},"send"]])).await;
    let submitted = result(&response, "send");
    assert_eq!(
        submitted["created"]["send"]["undoStatus"], "final",
        "{response}"
    );
    let sent = h.submitter.only();
    assert_eq!(sent.mail_from, ME);
    assert_eq!(sent.rcpt_to, ["visible@example.org"]);
    let raw = String::from_utf8_lossy(&sent.raw);
    assert!(raw.contains("multipart/related"), "{raw}");
    assert!(raw.contains("Content-ID: <sheet@inline.invalid>"), "{raw}");
    assert!(raw.contains("Content-ID: <quoted@inline.invalid>"), "{raw}");
    let parsed = mw_mime::parse(&sent.raw).unwrap();
    let sent_html = parsed
        .email
        .body_values
        .values()
        .find(|body| body.value.contains("background-image"))
        .unwrap();
    assert_eq!(
        mw_mime::html_cid_references(&sent_html.value),
        ["sheet@inline.invalid", "quoted@inline.invalid"]
    );
}

/// The properties are read from the raw message only when the request names
/// one of them.
#[tokio::test]
async fn the_raw_derived_properties_are_returned_only_when_named() {
    let h = setup().await;
    let id = find(&h, "request").await;
    let resp = jmap(&h, json!([["Email/get", { "ids": [id] }, "g"]])).await;
    let unnamed = &result(&resp, "g")["list"][0];
    assert_eq!(unnamed["subject"], "request");
    for key in ["mailwomanMdn", "mailwomanMdnReport", "mailwomanInlineParts"] {
        assert!(unnamed.get(key).is_none(), "{key} absent when not named");
    }
    let named = email(&h, &id).await;
    assert!(named["mailwomanMdn"].is_object(), "{named}");
    assert!(named["mailwomanMdnReport"].is_null(), "{named}");
    assert_eq!(named["mailwomanInlineParts"], json!([]));
}

/// The body and the inline parts must name the same content ids, the blob must
/// be this account's, and the part must be an image.
#[tokio::test]
async fn an_inline_part_that_does_not_fit_the_message_refuses_the_create() {
    let h = setup().await;
    let blob = h
        .engine
        .store_upload(&h.account_id, "image/png", PNG)
        .await
        .unwrap();
    let inline =
        |cid: &str, blob: &str| json!({ "blobId": blob, "cid": cid, "disposition": "inline" });

    // Control: this exact shape is accepted.
    created_id(
        &create(
            &h,
            with(
                html_with(&["a"]),
                json!({ "attachments": [inline("a", &blob)] }),
            ),
        )
        .await,
    );
    let stored = h.backend.appended.lock().unwrap()["Drafts"].len();

    // A reference with no part.
    assert_invalid(&create(&h, html_with(&["missing"])).await, "htmlBody");
    assert_invalid(
        &create(
            &h,
            with(
                html_with(&["a", "b"]),
                json!({ "attachments": [inline("a", &blob)] }),
            ),
        )
        .await,
        "htmlBody",
    );
    // A part with no reference, and a part with no HTML body at all.
    assert_invalid(
        &create(
            &h,
            with(
                html_with(&[]),
                json!({ "attachments": [inline("a", &blob)] }),
            ),
        )
        .await,
        "attachments",
    );
    assert_invalid(
        &create(&h, json!({ "attachments": [inline("a", &blob)] })).await,
        "attachments",
    );
    // Two parts with one cid.
    assert_invalid(
        &create(
            &h,
            with(
                html_with(&["a"]),
                json!({ "attachments": [inline("a", &blob), inline("a", &blob)] }),
            ),
        )
        .await,
        "attachments",
    );
    // A cid that would end the Content-ID header.
    assert_invalid(
        &create(
            &h,
            with(
                html_with(&["a"]),
                json!({ "attachments": [inline("a>\r\nX-Injected: <1", &blob)] }),
            ),
        )
        .await,
        "attachments",
    );
    // Not an image: declared, and as stored.
    assert_invalid(
        &create(
            &h,
            with(
                html_with(&["a"]),
                json!({ "attachments": [{
                    "blobId": blob, "cid": "a", "disposition": "inline", "type": "text/html"
                }] }),
            ),
        )
        .await,
        "attachments",
    );
    let script = h
        .engine
        .store_upload(&h.account_id, "text/html", b"<script>1</script>")
        .await
        .unwrap();
    assert_invalid(
        &create(
            &h,
            with(
                html_with(&["a"]),
                json!({ "attachments": [inline("a", &script)] }),
            ),
        )
        .await,
        "attachments",
    );
    // A blob of another account, and one that does not exist.
    let other = new_account(&h.store, "other@example.org").await;
    let foreign = h
        .engine
        .store_upload(&other, "image/png", PNG)
        .await
        .unwrap();
    for blob in [foreign.as_str(), "U0000"] {
        assert_invalid(
            &create(
                &h,
                with(
                    html_with(&["a"]),
                    json!({ "attachments": [inline("a", blob)] }),
                ),
            )
            .await,
            "attachments",
        );
    }

    assert_eq!(
        h.backend.appended.lock().unwrap()["Drafts"].len(),
        stored,
        "no refused create stored a draft"
    );
}

/// An entry that is not an inline part (no `cid`) is the ordinary attachment it
/// was before.
#[tokio::test]
async fn an_inline_disposition_without_a_cid_stays_an_ordinary_attachment() {
    let h = setup().await;
    let blob = h
        .engine
        .store_upload(&h.account_id, "image/png", PNG)
        .await
        .unwrap();
    let set = create(
        &h,
        json!({ "attachments": [{ "blobId": blob, "disposition": "inline", "name": "a.png" }] }),
    )
    .await;
    created_id(&set);
    let text = String::from_utf8_lossy(&h.backend.last_draft()).into_owned();
    assert!(text.contains("multipart/mixed"), "{text}");
    assert!(!text.contains("multipart/related"), "{text}");
    assert!(!text.contains("Content-ID"), "{text}");
}

// ── MDN/send ─────────────────────────────────────────────────────────────────

/// The whole path: the request is reported, the receipt goes to the request
/// address with a null reverse path, `$mdnsent` is on the message before the
/// submitter is called, and a second request is refused.
#[tokio::test]
async fn a_receipt_is_sent_once_to_the_request_address() {
    let h = setup().await;
    let id = find(&h, "request").await;

    let before = email(&h, &id).await;
    assert_eq!(
        before["mailwomanMdn"],
        json!({ "requestedBy": ANN, "sameAsSender": true, "fromList": false, "sent": false })
    );
    assert!(before["keywords"]["$mdnsent"].is_null(), "{before}");
    assert!(h.submitter.handed().is_empty(), "nothing sent by reading");

    *h.submitter.watched.lock().unwrap() = Some(id.clone());
    let sent = mdn_send(&h, &id, None).await;
    assert_eq!(
        sent,
        json!({
            "accountId": h.account_id, "emailId": id, "sent": true, "to": ANN, "automatic": false
        })
    );
    let handed = h.submitter.only();
    assert_receipt_to_ann(&handed);
    let report = mw_mime::parse_mdn(&handed.raw).unwrap();
    assert_eq!(
        report.original_message_id.as_deref(),
        Some("request@example.org")
    );
    assert_eq!(report.sending_mode, Some(MdnSendingMode::Manual));
    assert_eq!(report.action_mode, Some(MdnActionMode::Manual));
    assert_eq!(
        *h.submitter.marked_at_submit.lock().unwrap(),
        vec![true],
        "$mdnsent was set before the submitter was called"
    );

    let after = email(&h, &id).await;
    assert_eq!(after["mailwomanMdn"]["sent"], true, "{after}");
    assert_eq!(after["keywords"]["$mdnsent"], true, "{after}");

    for automatic in [None, Some(false), Some(true)] {
        let again = mdn_send(&h, &id, automatic).await;
        assert_eq!(again["type"], "mdnAlreadySent", "{again}");
    }
    assert_eq!(h.submitter.handed().len(), 1, "still one receipt");
}

/// A keyword replacement that drops `$mdnsent` does not make the message
/// answerable again.
#[tokio::test]
async fn dropping_the_keyword_does_not_allow_a_second_receipt() {
    let h = setup().await;
    let id = find(&h, "request").await;
    assert_eq!(mdn_send(&h, &id, None).await["sent"], true);

    let resp = jmap(
        &h,
        json!([["Email/set", { "update": { id.clone(): { "keywords": { "$seen": true } } } }, "u"]]),
    )
    .await;
    assert!(result(&resp, "u")["updated"].get(&id).is_some(), "{resp}");
    let got = email(&h, &id).await;
    assert!(got["keywords"]["$mdnsent"].is_null(), "keyword gone: {got}");
    assert_eq!(got["mailwomanMdn"]["sent"], true, "still reported as sent");

    assert_eq!(mdn_send(&h, &id, None).await["type"], "mdnAlreadySent");
    assert_eq!(h.submitter.handed().len(), 1);
}

/// Messages that ask for nothing, or that must not be answered.
#[tokio::test]
async fn a_message_without_an_answerable_request_gets_no_receipt() {
    let h = setup().await;
    for subject in [
        "plain",
        // A notification is not answered: a report, and a null return path.
        "Return receipt",
        "null return path",
        // Hostile request headers read as no request.
        "folded bcc",
        "two addresses",
        "two headers",
    ] {
        let id = find(&h, subject).await;
        let got = email(&h, &id).await;
        assert!(got["mailwomanMdn"].is_null(), "{subject}: {got}");
        for automatic in [None, Some(true)] {
            let refused = mdn_send(&h, &id, automatic).await;
            assert_eq!(refused["type"], "mdnNotRequested", "{subject}: {refused}");
        }
    }
    assert!(h.submitter.handed().is_empty(), "nothing was sent");

    // The received report is shown as a report.
    let report = email(&h, &find(&h, "Return receipt").await).await;
    assert_eq!(
        report["mailwomanMdnReport"],
        json!({
            "originalMessageId": "sent-earlier@mailwoman.local",
            "finalRecipient": ANN,
            "disposition": "displayed"
        })
    );
}

/// What a hostile original can do to a receipt: nothing. The receipt goes to
/// the one validated mailbox and carries the fixed header fields.
#[tokio::test]
async fn a_hostile_original_cannot_redirect_a_receipt_or_add_a_header() {
    let h = setup().await;

    // A display name that is an address: the mailbox in angle brackets is the
    // request address; the name is not used.
    let id = find(&h, "address in the name").await;
    assert_eq!(email(&h, &id).await["mailwomanMdn"]["requestedBy"], ANN);
    assert_eq!(mdn_send(&h, &id, None).await["sent"], true);

    // A subject that decodes to a line break followed by a Bcc field.
    let id = find(&h, "hostile subject").await;
    assert_eq!(mdn_send(&h, &id, None).await["sent"], true);

    let handed = h.submitter.handed();
    assert_eq!(handed.len(), 2);
    for sent in &handed {
        assert_receipt_to_ann(sent);
    }
    let subject = field_values(&handed[1].raw, "Subject");
    assert_eq!(subject.len(), 1, "one subject field: {subject:?}");
}

/// `automatic: true` needs the stored policy `always`, a request address equal
/// to the return path, and a message that is not list mail — all three.
#[tokio::test]
async fn an_automatic_receipt_needs_the_policy_the_sender_and_no_list() {
    let h = setup().await;
    let same = find(&h, "request").await;

    assert_eq!(h.engine.mdn_policy(&h.account_id).await.unwrap(), "ask");
    for policy in ["ask", "never", "sometimes"] {
        if policy != "ask" {
            set_policy(&h, policy).await;
        }
        let refused = mdn_send(&h, &same, Some(true)).await;
        assert_eq!(
            refused["type"], "mdnAutomaticRefused",
            "{policy}: {refused}"
        );
    }
    assert_eq!(
        h.engine.mdn_policy(&h.account_id).await.unwrap(),
        "ask",
        "a stored value that is no policy reads as ask"
    );

    set_policy(&h, "always").await;
    for subject in ["other address", "list mail", "no return path"] {
        let id = find(&h, subject).await;
        let refused = mdn_send(&h, &id, Some(true)).await;
        assert_eq!(
            refused["type"], "mdnAutomaticRefused",
            "{subject}: {refused}"
        );
        assert_eq!(
            email(&h, &id).await["mailwomanMdn"]["sent"],
            false,
            "{subject}"
        );
    }
    assert!(h.submitter.handed().is_empty(), "nothing sent so far");

    // The refusals above left the messages answerable by hand.
    let other = find(&h, "other address").await;
    assert_eq!(
        email(&h, &other).await["mailwomanMdn"],
        json!({
            "requestedBy": "boss@example.net", "sameAsSender": false, "fromList": false,
            "sent": false
        })
    );

    // All three conditions hold.
    let sent = mdn_send(&h, &same, Some(true)).await;
    assert_eq!(sent["sent"], true, "{sent}");
    assert_eq!(sent["automatic"], true);
    let handed = h.submitter.only();
    assert_eq!(handed.mail_from, "");
    assert_eq!(handed.rcpt_to, vec![ANN.to_string()]);
    assert_eq!(
        field_values(&handed.raw, "Auto-Submitted"),
        vec!["auto-replied".to_string()]
    );
    let report = mw_mime::parse_mdn(&handed.raw).unwrap();
    assert_eq!(report.sending_mode, Some(MdnSendingMode::Automatic));
}

/// Under `never` (and `ask`) a manual request is still honoured; the policy
/// governs what is sent without one.
#[tokio::test]
async fn a_manual_receipt_does_not_depend_on_the_policy() {
    let h = setup().await;
    set_policy(&h, "never").await;
    let id = find(&h, "other address").await;
    assert_eq!(
        mdn_send(&h, &id, Some(true)).await["type"],
        "mdnAutomaticRefused"
    );
    let sent = mdn_send(&h, &id, Some(false)).await;
    assert_eq!(sent["sent"], true, "{sent}");
    let handed = h.submitter.only();
    assert_eq!(handed.rcpt_to, vec!["boss@example.net".to_string()]);
    assert_eq!(handed.mail_from, "");
}

/// A failed submission leaves the message unanswered and answerable.
#[tokio::test]
async fn a_failed_submission_clears_the_mark() {
    let h = setup().await;
    let id = find(&h, "request").await;
    *h.submitter.watched.lock().unwrap() = Some(id.clone());

    h.submitter.down.store(true, Ordering::SeqCst);
    let failed = mdn_send(&h, &id, None).await;
    assert_eq!(failed["type"], "mdnNotSent", "{failed}");
    assert_eq!(
        *h.submitter.marked_at_submit.lock().unwrap(),
        vec![true],
        "the mark was set when the submitter was called"
    );
    let got = email(&h, &id).await;
    assert!(got["keywords"]["$mdnsent"].is_null(), "mark cleared: {got}");
    assert_eq!(got["mailwomanMdn"]["sent"], false, "{got}");
    assert!(h.submitter.handed().is_empty());

    h.submitter.down.store(false, Ordering::SeqCst);
    assert_eq!(mdn_send(&h, &id, None).await["sent"], true);
    assert_eq!(h.submitter.handed().len(), 1);
    assert_eq!(mdn_send(&h, &id, None).await["type"], "mdnAlreadySent");
}

/// No receipt for discarded mail or for the account's own drafts.
#[tokio::test]
async fn junk_and_drafts_are_not_answered() {
    let h = setup().await;
    set_policy(&h, "always").await;

    let junk = find_in(&h, "junk", "junk request").await;
    // The request is still reported; it is the sending that is refused.
    assert_eq!(email(&h, &junk).await["mailwomanMdn"]["requestedBy"], ANN);
    for automatic in [None, Some(true)] {
        let refused = mdn_send(&h, &junk, automatic).await;
        assert_eq!(refused["type"], "mdnNotAllowed", "{refused}");
    }

    let draft = created_id(
        &create(
            &h,
            json!({ "to": [{ "email": ME }], "mailwomanRequestReadReceipt": true }),
        )
        .await,
    );
    let refused = mdn_send(&h, &draft, None).await;
    assert_eq!(refused["type"], "mdnNotAllowed", "{refused}");

    assert!(h.submitter.handed().is_empty());
}

/// A receipt is sent only from an address of the account that the message was
/// addressed to.
#[tokio::test]
async fn a_receipt_needs_an_own_address_the_message_was_sent_to() {
    // Delivered through an address the account does not have.
    let h = setup().await;
    let id = find(&h, "to an alias").await;
    let refused = mdn_send(&h, &id, None).await;
    assert_eq!(refused["type"], "mdnNoRecipientAddress", "{refused}");
    assert_eq!(email(&h, &id).await["mailwomanMdn"]["sent"], false);
    assert!(h.submitter.handed().is_empty());

    // An account whose login name is a bare user name has no address at all.
    let bare = setup_as("me").await;
    let id = find(&bare, "request").await;
    let refused = mdn_send(&bare, &id, None).await;
    assert_eq!(refused["type"], "mdnNoRecipientAddress", "{refused}");
    assert!(bare.submitter.handed().is_empty());
}

/// Another account's message, an unknown id, bad arguments, and an account
/// that is no longer connected.
#[tokio::test]
async fn only_the_owner_of_a_connected_account_can_ask() {
    let h = setup().await;
    let id = find(&h, "request").await;

    for (args, kind) in [
        (json!({}), "invalidArguments"),
        (json!({ "emailId": 7 }), "invalidArguments"),
        (
            json!({ "emailId": id, "automatic": "yes" }),
            "invalidArguments",
        ),
        (json!({ "emailId": "0000" }), "notFound"),
    ] {
        let resp = jmap(&h, json!([["MDN/send", args, "s"]])).await;
        assert_eq!(result(&resp, "s")["type"], kind, "{resp}");
    }

    // A second connected account cannot answer the first one's message.
    let other_id = new_account(&h.store, "other@example.org").await;
    h.engine.register_backend(
        other_id.clone(),
        AccountRuntime::new(
            h.backend.clone() as Arc<dyn AccountBackend>,
            h.submitter.clone() as Arc<dyn MailSubmitter>,
            "other@example.org",
        ),
    );
    let call = json!({ "methodCalls": [["MDN/send", { "emailId": id }, "s"]] });
    let resp = h.engine.handle_jmap(&other_id, &call).await;
    assert_eq!(result(&resp, "s")["type"], "notFound", "{resp}");

    // What the server does to a disabled account: its runtime is removed.
    h.engine.unregister(&h.account_id);
    let resp = h.engine.handle_jmap(&h.account_id, &call).await;
    assert_eq!(result(&resp, "s")["type"], "accountNotFound", "{resp}");

    assert!(h.submitter.handed().is_empty(), "nothing was sent");
}

// ── the two mailbox validators ───────────────────────────────────────────────

/// `mw-mime` repeats `mw-smtp`'s mailbox rule because it cannot depend on it.
/// They must accept and refuse the same strings: the engine checks an address
/// with one and has it written by the other.
#[test]
fn the_mime_and_smtp_mailbox_validators_agree() {
    let long = format!("{}@example.test", "a".repeat(320));
    // The 254-byte limit (RFC 5321 path of 256 with its angle brackets): a
    // 64-octet local part and a 189-octet domain of labels of at most 63.
    let longest_accepted = format!(
        "{}@{}.{}.{}",
        "a".repeat(64),
        "b".repeat(63),
        "b".repeat(63),
        "b".repeat(61)
    );
    let vectors = [
        // mw-smtp/src/addr.rs `ordinary_mailboxes_pass`
        "a@b",
        "bob@example.test",
        "first.last+tag@sub.example.test",
        "møt@example.com",
        "user@[192.0.2.1]",
        "o'brien@example.test",
        // `injection_shapes_are_refused_on_both_paths`
        "x@example.test>\r\nRCPT TO:<victim@example.test",
        "x@example.test\nDATA",
        "x@example.test\r",
        "x@example.\0test",
        "x@example.test\u{7f}",
        "x@example.test\u{85}",
        "x@example.test\u{2028}",
        "x @example.test",
        "x@example.test ",
        "\tx@example.test",
        "a@b>",
        "<a@b",
        "a@b> SIZE=1",
        "\"a b\"@example.test",
        "a\\@b@example.test",
        "a@b,c@d",
        "a@b;c@d",
        "a(comment)@b",
        "a@b@c",
        // `a_mailbox_needs_both_sides_of_one_at`
        "",
        "bob",
        "@example.test",
        "bob@",
        "@",
        long.as_str(),
        // The length limit from both sides, and a few more shapes.
        longest_accepted.as_str(),
        "a@b\u{a0}",
        "a@b:c",
        "Ann <a@b>",
        "a@[IPv6:2001:db8::1]",
    ];
    let mut accepted = 0;
    for v in vectors {
        let mime = mw_mime::validate_mailbox(v).is_ok();
        let smtp = mw_smtp::validate_mailbox(v).is_ok();
        assert_eq!(mime, smtp, "mw-mime and mw-smtp disagree on {v:?}");
        accepted += usize::from(mime);
    }
    assert_eq!(longest_accepted.len(), 254);
    assert_eq!(accepted, 9, "the vectors exercise both outcomes");
}

#[tokio::test]
async fn incoming_dsn_is_explicit_read_only_and_account_scoped() {
    let h = setup().await;
    let id = find(&h, "Delivery failure fixture").await;
    let request =
        json!([["Email/get", {"ids":[id], "properties":["id","mailwomanDsnReport"]}, "dsn"]]);
    let response = jmap(&h, request.clone()).await;
    let report = &result(&response, "dsn")["list"][0]["mailwomanDsnReport"];
    assert_eq!(report["recipients"][0]["action"], "failed");
    assert_eq!(report["recipients"][0]["status"], "5.1.1");
    let ordinary = jmap(&h, json!([["Email/get", {"ids":[id]}, "plain"]])).await;
    assert!(
        result(&ordinary, "plain")["list"][0]
            .get("mailwomanDsnReport")
            .is_none()
    );
    let stranger = new_account(&h.store, "stranger@example.org").await;
    let denied = h
        .engine
        .handle_jmap(&stranger, &json!({"methodCalls":request}))
        .await;
    assert!(
        result(&denied, "dsn")["list"]
            .as_array()
            .is_none_or(|list| list.is_empty()),
        "{denied}"
    );
    assert!(h.submitter.handed().is_empty());
}

#[tokio::test]
async fn held_never_blocks_manual_receipts_before_smtp() {
    let h = setup().await;
    let id = find(&h, "request").await;
    set_policy(&h, "always").await;
    h.store
        .put_setting_policy(&mw_store::settings_policy::SettingPolicyRow {
            key: "mail.readReceipts".into(),
            global_value: Some("\"never\"".into()),
            allow_user_override: false,
            global_locked: true,
            updated_by: "admin".into(),
            updated_at: 1,
        })
        .await
        .unwrap();
    for automatic in [None, Some(false), Some(true)] {
        let result = mdn_send(&h, &id, automatic).await;
        assert_eq!(result["type"], "forbidden", "{result}");
    }
    assert!(h.submitter.handed().is_empty());
}
#[tokio::test]
async fn uncertain_receipt_keeps_claim_and_never_retries_smtp() {
    let h = setup().await;
    let id = find(&h, "request").await;
    h.submitter.uncertain.store(true, Ordering::SeqCst);
    let first = mdn_send(&h, &id, None).await;
    h.submitter.uncertain.store(false, Ordering::SeqCst);
    let second = mdn_send(&h, &id, None).await;
    assert_eq!(
        h.submitter.handed().len(),
        1,
        "an unknown SMTP outcome must not permit a duplicate: {first}, {second}"
    );
    assert_eq!(first["type"], "serverFail");
    assert_eq!(second["type"], "mdnAlreadySent");
}

#[tokio::test]
async fn held_never_blocks_hand_built_mdn_submission_before_enqueue() {
    let raw = String::from_utf8(report_asking_for_a_receipt())
        .unwrap()
        .replace(ANN, ME)
        .into_bytes();
    let h = setup_with_backend(
        ME,
        FakeBackend {
            mail: HashMap::from([("INBOX".into(), vec![raw])]),
            appended: Mutex::default(),
        },
    )
    .await;
    let inbox = h
        .store
        .list_mailboxes(&h.account_id)
        .await
        .unwrap()
        .into_iter()
        .find(|m| m.role.as_deref() == Some("inbox"))
        .unwrap();
    let id = h
        .store
        .list_message_ids(&inbox.id, 1, 0)
        .await
        .unwrap()
        .remove(0);
    h.store
        .put_setting_policy(&mw_store::settings_policy::SettingPolicyRow {
            key: "mail.readReceipts".into(),
            global_value: Some("\"never\"".into()),
            allow_user_override: false,
            global_locked: true,
            updated_by: "admin".into(),
            updated_at: 1,
        })
        .await
        .unwrap();
    let response = jmap(
        &h,
        json!([["EmailSubmission/set",{"create":{"report":{"emailId":id}}},"s"]]),
    )
    .await;
    assert_eq!(
        result(&response, "s")["notCreated"]["report"]["type"],
        "forbidden",
        "{response}"
    );
    assert!(h.submitter.handed().is_empty());
}

#[tokio::test]
async fn delivery_receipt_policy_is_rechecked_when_delayed_mail_dispatches() {
    let h = setup().await;
    let id = created_id(&create(&h, json!({"to":[{"email":ANN}]})).await);
    let queued=jmap(&h,json!([["EmailSubmission/set",{"create":{"send":{"emailId":id,"mailwomanHoldSeconds":30,"envelope":{"mailFrom":{"email":ME,"parameters":{"RET":"HDRS"}},"rcptTo":[{"email":ANN,"parameters":{"NOTIFY":"FAILURE"}}]}}}},"s"]])).await;
    assert!(
        result(&queued, "s")["created"]["send"]["id"].is_string(),
        "{queued}"
    );
    h.store
        .put_setting_policy(&mw_store::settings_policy::SettingPolicyRow {
            key: "receipts.dsnAllowed".into(),
            global_value: Some("false".into()),
            allow_user_override: false,
            global_locked: true,
            updated_by: "admin".into(),
            updated_at: 1,
        })
        .await
        .unwrap();
    h.engine
        .dispatch_tick_at(chrono::Utc::now() + chrono::Duration::days(1))
        .await
        .unwrap();
    assert!(
        h.submitter.handed().is_empty(),
        "a queued DSN request must obey the new held policy"
    );
}

#[tokio::test]
async fn read_receipt_policy_is_rechecked_when_delayed_raw_report_dispatches() {
    let raw = String::from_utf8(report_asking_for_a_receipt())
        .unwrap()
        .replace(ANN, ME)
        .into_bytes();
    let h = setup_with_backend(
        ME,
        FakeBackend {
            mail: HashMap::from([("INBOX".into(), vec![raw])]),
            appended: Mutex::default(),
        },
    )
    .await;
    let inbox = h
        .store
        .list_mailboxes(&h.account_id)
        .await
        .unwrap()
        .into_iter()
        .find(|m| m.role.as_deref() == Some("inbox"))
        .unwrap();
    let id = h
        .store
        .list_message_ids(&inbox.id, 1, 0)
        .await
        .unwrap()
        .remove(0);
    let queued=jmap(&h,json!([["EmailSubmission/set",{"create":{"send":{"emailId":id,"mailwomanHoldSeconds":30}}},"s"]])).await;
    assert!(
        result(&queued, "s")["created"]["send"]["id"].is_string(),
        "{queued}"
    );
    h.store
        .put_setting_policy(&mw_store::settings_policy::SettingPolicyRow {
            key: "mail.readReceipts".into(),
            global_value: Some("\"never\"".into()),
            allow_user_override: false,
            global_locked: true,
            updated_by: "admin".into(),
            updated_at: 1,
        })
        .await
        .unwrap();
    h.engine
        .dispatch_tick_at(chrono::Utc::now() + chrono::Duration::days(1))
        .await
        .unwrap();
    assert!(
        h.submitter.handed().is_empty(),
        "a queued raw report must obey the new held policy"
    );
}

#[tokio::test]
async fn receipt_sender_exception_is_account_owned_and_rechecked_for_automatic_send() {
    use mw_store::receipts::{SenderDecision, SenderRuleWrite};
    let h = setup().await;
    let id = find(&h, "request").await;
    h.engine
        .fetch_blob(&h.account_id, &id)
        .await
        .unwrap()
        .unwrap();
    set_policy(&h, "ask").await;
    let revision = h
        .store
        .receipt_sender_rules(&h.account_id)
        .await
        .unwrap()
        .revision;
    assert!(matches!(
        h.store
            .write_receipt_sender_rule(&h.account_id, ANN, Some(SenderDecision::Always), &revision)
            .await
            .unwrap(),
        SenderRuleWrite::Applied(_)
    ));
    let decision = h
        .engine
        .receipt_response_decision(&h.account_id, &id)
        .await
        .unwrap()
        .unwrap();
    assert_eq!(decision["action"], "automatic");
    assert!(
        h.engine
            .receipt_response_decision("another-account", &id)
            .await
            .unwrap()
            .is_none()
    );
    set_policy(&h, "never").await;
    assert_eq!(
        h.engine
            .receipt_response_decision(&h.account_id, &id)
            .await
            .unwrap()
            .unwrap()["action"],
        "none"
    );
    assert_eq!(
        mdn_send(&h, &id, Some(true)).await["type"],
        "mdnAutomaticRefused"
    );
    set_policy(&h, "ask").await;
    let revision = h
        .store
        .receipt_sender_rules(&h.account_id)
        .await
        .unwrap()
        .revision;
    h.store
        .write_receipt_sender_rule(&h.account_id, ANN, Some(SenderDecision::Never), &revision)
        .await
        .unwrap();
    assert_eq!(
        h.engine
            .receipt_response_decision(&h.account_id, &id)
            .await
            .unwrap()
            .unwrap()["action"],
        "none"
    );
    assert!(h.submitter.handed().is_empty());
}

#[tokio::test]
async fn receipt_contact_mode_uses_owned_vcards_and_organisation_mode_uses_login_domain() {
    let h = setup().await;
    let id = find(&h, "request").await;
    h.engine
        .fetch_blob(&h.account_id, &id)
        .await
        .unwrap()
        .unwrap();
    set_policy(&h, "contactsOnly").await;
    let action = |value: Value| value["action"].as_str().unwrap().to_owned();
    assert_eq!(
        action(
            h.engine
                .receipt_response_decision(&h.account_id, &id)
                .await
                .unwrap()
                .unwrap()
        ),
        "none"
    );
    let foreign = new_account(&h.store, "other@elsewhere.example").await;
    h.store
        .upsert_address_book(&mw_store::AddressBookRow {
            id: "receipt-other-book".into(),
            account_id: foreign,
            name: "Other".into(),
            is_default: true,
            carddav_url: None,
            sync_token: None,
            ctag: None,
        })
        .await
        .unwrap();
    let mut card = mw_store::ContactRow {
        id: "receipt-card".into(),
        address_book_id: "receipt-other-book".into(),
        uid: "receipt-card".into(),
        etag: None,
        vcard_raw: format!("BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Ann\r\nEMAIL:{ANN}\r\nEND:VCARD\r\n"),
        json: None,
        full_name: "Ann".into(),
        is_favorite: false,
        photo_blob_id: None,
        pgp_key: None,
        smime_cert: None,
    };
    h.store.upsert_contact(&card).await.unwrap();
    assert_eq!(
        action(
            h.engine
                .receipt_response_decision(&h.account_id, &id)
                .await
                .unwrap()
                .unwrap()
        ),
        "none"
    );
    h.store
        .upsert_address_book(&mw_store::AddressBookRow {
            id: "receipt-own-book".into(),
            account_id: h.account_id.clone(),
            name: "Own".into(),
            is_default: true,
            carddav_url: None,
            sync_token: None,
            ctag: None,
        })
        .await
        .unwrap();
    card.id = "receipt-own-card".into();
    card.uid = card.id.clone();
    card.address_book_id = "receipt-own-book".into();
    h.store.upsert_contact(&card).await.unwrap();
    assert_eq!(
        action(
            h.engine
                .receipt_response_decision(&h.account_id, &id)
                .await
                .unwrap()
                .unwrap()
        ),
        "automatic"
    );
    set_policy(&h, "orgOnly").await;
    assert_eq!(
        action(
            h.engine
                .receipt_response_decision(&h.account_id, &id)
                .await
                .unwrap()
                .unwrap()
        ),
        "automatic"
    );
    let list = find(&h, "list mail").await;
    h.engine
        .fetch_blob(&h.account_id, &list)
        .await
        .unwrap()
        .unwrap();
    assert_eq!(
        action(
            h.engine
                .receipt_response_decision(&h.account_id, &list)
                .await
                .unwrap()
                .unwrap()
        ),
        "ask"
    );
    assert!(
        h.submitter.handed().is_empty(),
        "eligibility alone never sends"
    );
}

async fn standard_identity(h: &Harness) -> String {
    let id = format!("standard-{}", h.account_id);
    h.store
        .upsert_native_personal_identity(&mw_store::IdentityRow {
            id: id.clone(),
            account_id: h.account_id.clone(),
            name: "Me".into(),
            email: ME.into(),
            reply_to: None,
            signature_html: None,
            signature_text: None,
            signature_name: None,
            reply_signature_name: None,
            is_default: false,
            variant_of: None,
            label: None,
            organization: None,
            auto_bcc: None,
            pgp_key_id: None,
            sent_mailbox_id: None,
            source: "configured".into(),
        })
        .await
        .unwrap();
    id
}
fn standard_args(identity: &str, email_id: &str) -> Value {
    json!({"identityId":identity,"send":{"receipt":{"forEmailId":email_id,"subject":"Explicit receipt","textBody":"Explicit body","includeOriginalMessage":true,"reportingUA":"Mailwoman","extensionFields":{"X-Trace":"test"},"disposition":{"actionMode":"manual-action","sendingMode":"mdn-sent-manually","type":"displayed"}}},"onSuccessUpdateEmail":{"#receipt":{"keywords/$mdnsent":true,"keywords/$seen":true}}})
}
#[tokio::test]
async fn rfc9007_send_all_properties_and_parse_owned_upload() {
    let h = setup().await;
    let identity = standard_identity(&h).await;
    let id = find(&h, "request").await;
    let (sent, implicit) = h
        .engine
        .mdn_standard_dispatch(&h.account_id, "MDN/send", &standard_args(&identity, &id))
        .await;
    assert!(sent["notSent"].is_null(), "{sent}");
    assert_eq!(
        sent["sent"]["receipt"]["finalRecipient"],
        format!("rfc822; {ME}")
    );
    assert!(implicit.unwrap()["updated"].get(&id).is_some());
    let outgoing = h.submitter.handed();
    assert_eq!(outgoing.len(), 1);
    assert!(outgoing[0].mail_from.is_empty());
    assert_eq!(outgoing[0].rcpt_to, vec![ANN]);
    let report = mw_mime::parse_mdn_document(&outgoing[0].raw).unwrap();
    assert_eq!(report.subject.as_deref(), Some("Explicit receipt"));
    assert_eq!(report.reporting_ua.as_deref(), Some("Mailwoman"));
    assert!(report.include_original_message);
    let blob = h
        .store
        .put_upload(&h.account_id, "message/rfc822", &outgoing[0].raw)
        .await
        .unwrap();
    let (parsed, none) = h
        .engine
        .mdn_standard_dispatch(
            &h.account_id,
            "MDN/parse",
            &json!({"blobIds":[blob,"unknown"]}),
        )
        .await;
    assert!(none.is_none());
    assert_eq!(parsed["parsed"][&blob]["subject"], "Explicit receipt");
    assert_eq!(
        parsed["parsed"][&blob]["disposition"]["sendingMode"],
        "mdn-sent-manually"
    );
    assert_eq!(parsed["notFound"], json!(["unknown"]));
    assert!(parsed["parsed"][&blob]["forEmailId"].is_null());
    let (again, _) = h
        .engine
        .mdn_standard_dispatch(&h.account_id, "MDN/send", &standard_args(&identity, &id))
        .await;
    assert_eq!(again["notSent"]["receipt"]["type"], "mdnAlreadySent");
    assert_eq!(h.submitter.handed().len(), 1);
}
#[tokio::test]
async fn rfc9007_refuses_missing_keyword_and_spoofed_final_recipient_before_send() {
    let h = setup().await;
    let identity = standard_identity(&h).await;
    let id = find(&h, "request").await;
    for patch in [
        Value::Null,
        json!({"#receipt":{"keywords/$seen":true}}),
        json!({"#receipt":{"keywords/$mdnsent":true,"keywords/$MDNSent":null}}),
    ] {
        let mut args = standard_args(&identity, &id);
        args["onSuccessUpdateEmail"] = patch;
        let (result, _) = h
            .engine
            .mdn_standard_dispatch(&h.account_id, "MDN/send", &args)
            .await;
        assert_eq!(result["type"], "invalidArguments", "{result}");
    }
    let mut args = standard_args(&identity, &id);
    args["send"]["receipt"]["finalRecipient"] = json!("rfc822; victim@example.org");
    let (result, _) = h
        .engine
        .mdn_standard_dispatch(&h.account_id, "MDN/send", &args)
        .await;
    assert_eq!(result["notSent"]["receipt"]["type"], "forbiddenFrom");
    assert!(h.submitter.handed().is_empty());
    assert_ne!(email(&h, &id).await["keywords"]["$mdnsent"], true);
}
#[tokio::test]
async fn rfc9007_account_identity_blob_and_message_authority_are_independent() {
    let h = setup().await;
    let identity = standard_identity(&h).await;
    let id = find(&h, "request").await;
    let other = new_account(&h.store, "other@example.org").await;
    let foreign = h
        .store
        .put_upload(&other, "message/rfc822", &report_asking_for_a_receipt())
        .await
        .unwrap();
    let (parsed, _) = h
        .engine
        .mdn_standard_dispatch(&h.account_id, "MDN/parse", &json!({"blobIds":[foreign]}))
        .await;
    assert_eq!(parsed["notFound"], json!([foreign]));
    let (result, _) = h
        .engine
        .mdn_standard_dispatch(
            &h.account_id,
            "MDN/send",
            &standard_args("foreign-identity", &id),
        )
        .await;
    assert_eq!(result["type"], "invalidArguments");
    let (result, _) = h
        .engine
        .mdn_standard_dispatch(
            "foreign-account",
            "MDN/send",
            &standard_args(&identity, &id),
        )
        .await;
    assert_eq!(result["type"], "invalidArguments");
    assert!(h.submitter.handed().is_empty());
}
#[tokio::test]
async fn rfc9007_invalid_options_do_not_claim_and_automatic_policy_is_shared() {
    let h = setup().await;
    let identity = standard_identity(&h).await;
    let id = find(&h, "request").await;
    let mut args = standard_args(&identity, &id);
    args["send"]["receipt"]["reportingUA"] = json!("safe\r\nFinal-Recipient: forged");
    let (result, _) = h
        .engine
        .mdn_standard_dispatch(&h.account_id, "MDN/send", &args)
        .await;
    assert_eq!(result["notSent"]["receipt"]["type"], "invalidProperties");
    assert_ne!(email(&h, &id).await["keywords"]["$mdnsent"], true);
    args = standard_args(&identity, &id);
    args["send"]["receipt"]["disposition"]["sendingMode"] = json!("mdn-sent-automatically");
    set_policy(&h, "never").await;
    let (result, _) = h
        .engine
        .mdn_standard_dispatch(&h.account_id, "MDN/send", &args)
        .await;
    assert_eq!(result["notSent"]["receipt"]["type"], "forbidden");
    assert!(h.submitter.handed().is_empty());
}

#[tokio::test]
async fn rfc9007_parse_classifies_invalid_missing_oversized_and_request_limits() {
    let h = setup().await;
    let ordinary = h
        .store
        .put_upload(&h.account_id, "text/plain", b"not a report")
        .await
        .unwrap();
    let large = h
        .store
        .put_upload(
            &h.account_id,
            "message/rfc822",
            &vec![b'x'; 9 * 1024 * 1024 + 1],
        )
        .await
        .unwrap();
    let (result, _) = h
        .engine
        .mdn_standard_dispatch(
            &h.account_id,
            "MDN/parse",
            &json!({"blobIds":[ordinary,large,"missing"]}),
        )
        .await;
    assert_eq!(result["notParsable"], json!([ordinary, large]));
    assert_eq!(result["notFound"], json!(["missing"]));
    assert!(result["parsed"].is_null());
    let (result, _) = h
        .engine
        .mdn_standard_dispatch(
            &h.account_id,
            "MDN/parse",
            &json!({"blobIds":vec!["missing";33]}),
        )
        .await;
    assert_eq!(result["type"], "requestTooLarge");
    let (result, _) = h
        .engine
        .mdn_standard_dispatch(
            &h.account_id,
            "MDN/parse",
            &json!({"accountId":"someone-else","blobIds":[]}),
        )
        .await;
    assert_eq!(result["type"], "invalidArguments");
    let identity = standard_identity(&h).await;
    let (empty, implicit) = h
        .engine
        .mdn_standard_dispatch(
            &h.account_id,
            "MDN/send",
            &json!({"identityId":identity,"send":{},"onSuccessUpdateEmail":null}),
        )
        .await;
    assert!(empty["sent"].is_null());
    assert!(empty["notSent"].is_null());
    assert!(implicit.is_none());
    assert!(h.submitter.handed().is_empty());
}

#[tokio::test]
async fn rfc9007_all_dispositions_use_requested_modes_and_uncertainty_blocks_replay() {
    let h = setup().await;
    let identity = standard_identity(&h).await;
    for (subject, kind) in [
        ("request", "displayed"),
        ("other address", "deleted"),
        ("list mail", "dispatched"),
        ("no return path", "processed"),
    ] {
        let id = find(&h, subject).await;
        let mut args = standard_args(&identity, &id);
        args["send"]["receipt"]["disposition"]["type"] = json!(kind);
        args["send"]["receipt"]["disposition"]["actionMode"] = json!("automatic-action");
        let (result, _) = h
            .engine
            .mdn_standard_dispatch(&h.account_id, "MDN/send", &args)
            .await;
        assert!(result["notSent"].is_null(), "{result}");
        let raw = h.submitter.handed().pop().unwrap().raw;
        let parsed = mw_mime::parse_mdn_document(&raw).unwrap();
        assert_eq!(parsed.disposition.as_str(), kind);
        assert_eq!(parsed.action_mode, MdnActionMode::Automatic);
    }
    let h = setup().await;
    let identity = standard_identity(&h).await;
    let id = find(&h, "request").await;
    let args = standard_args(&identity, &id);
    h.submitter.uncertain.store(true, Ordering::SeqCst);
    let (first, _) = h
        .engine
        .mdn_standard_dispatch(&h.account_id, "MDN/send", &args)
        .await;
    assert_eq!(first["notSent"]["receipt"]["type"], "serverFail");
    h.submitter.uncertain.store(false, Ordering::SeqCst);
    let (second, _) = h
        .engine
        .mdn_standard_dispatch(&h.account_id, "MDN/send", &args)
        .await;
    assert_eq!(second["notSent"]["receipt"]["type"], "mdnAlreadySent");
    assert_eq!(h.submitter.handed().len(), 1);
}

#[tokio::test]
async fn rfc9007_foreign_email_never_leaks_or_sends() {
    let h = setup().await;
    let identity = standard_identity(&h).await;
    let other = new_account(&h.store, "other@example.org").await;
    h.engine.register_backend(
        other.clone(),
        AccountRuntime::new(
            h.backend.clone() as Arc<dyn AccountBackend>,
            h.submitter.clone() as Arc<dyn MailSubmitter>,
            "other@example.org",
        ),
    );
    h.engine.resync(&other).await.unwrap();
    let query = h
        .engine
        .handle_jmap(
            &other,
            &json!({"methodCalls":[["Email/query",{"filter":{"subject":"request"}},"q"]]}),
        )
        .await;
    let foreign = query["methodResponses"][0][1]["ids"][0].as_str().unwrap();
    let (result, _) = h
        .engine
        .mdn_standard_dispatch(
            &h.account_id,
            "MDN/send",
            &standard_args(&identity, foreign),
        )
        .await;
    assert_eq!(result["notSent"]["receipt"]["type"], "notFound");
    assert!(h.submitter.handed().is_empty());
}

#[tokio::test]
async fn rfc9007_public_envelope_preserves_standard_send_parse_and_implicit_results() {
    let h = setup().await;
    let identity = standard_identity(&h).await;
    let id = find(&h, "request").await;
    let using = json!([
        "urn:ietf:params:jmap:core",
        "urn:ietf:params:jmap:mail",
        Engine::STANDARD_MDN_CAPABILITY
    ]);
    let args = standard_args(&identity, &id);
    let refused=h.engine.handle_jmap(&h.account_id,&json!({"using":["urn:ietf:params:jmap:core",Engine::STANDARD_MDN_CAPABILITY],"methodCalls":[["MDN/send",args,"s"]]})).await;
    assert_eq!(refused["methodResponses"][0][0], "error");
    assert_eq!(refused["methodResponses"][0][1]["type"], "unknownMethod");
    assert!(h.submitter.handed().is_empty());
    let sent = h
        .engine
        .handle_jmap(
            &h.account_id,
            &json!({"using":using,"methodCalls":[["MDN/send",args,"s"]]}),
        )
        .await;
    assert_eq!(sent["methodResponses"][0][0], "MDN/send");
    assert!(sent["methodResponses"][0][1]["notSent"].is_null(), "{sent}");
    assert_eq!(sent["methodResponses"][1][0], "Email/set");
    assert_eq!(sent["methodResponses"][1][2], "s");
    assert!(sent["methodResponses"][1][1]["updated"].get(&id).is_some());
    let bytes = h.submitter.handed()[0].raw.clone();
    let blob = h
        .store
        .put_upload(&h.account_id, "message/rfc822", &bytes)
        .await
        .unwrap();
    let parsed=h.engine.handle_jmap(&h.account_id,&json!({"using":using,"methodCalls":[["MDN/parse",{"accountId":h.account_id,"blobIds":[blob]},"p"]]})).await;
    assert_eq!(parsed["methodResponses"][0][0], "MDN/parse");
    assert_eq!(
        parsed["methodResponses"][0][1]["parsed"][&blob]["subject"],
        "Explicit receipt"
    );
    let duplicate = h
        .engine
        .handle_jmap(
            &h.account_id,
            &json!({"using":using,"methodCalls":[["MDN/send",args,"again"]]}),
        )
        .await;
    assert_eq!(duplicate["methodResponses"][0][0], "MDN/send");
    assert_eq!(
        duplicate["methodResponses"][0][1]["notSent"]["receipt"]["type"],
        "mdnAlreadySent"
    );
}

#[tokio::test]
async fn rfc9007_dlp_enforces_exact_report_body_before_smtp() {
    let h = setup().await;
    let identity = standard_identity(&h).await;
    let id = find(&h, "request").await;
    let rules = json!([{"id":"receipt-fixture","name":"Protect card data","enabled":true,"priority":1,"conditions":{"detectors":["pan"],"customRegex":null,"dictionaries":[],"attachmentTypes":[],"maxAttachmentSize":null,"recipientDomains":[],"recipientDomainMode":"in","classification":null},"action":"block","message":"Restricted"}]);
    h.store
        .set_setting(
            "v6:admin:security_policy",
            &json!({"dlp_rules_json":rules.to_string()}).to_string(),
        )
        .await
        .unwrap();
    let mut args = standard_args(&identity, &id);
    args["send"]["receipt"]["textBody"] = json!("Card: 4111 1111 1111 1111");
    let (blocked, _) = h
        .engine
        .mdn_standard_dispatch(&h.account_id, "MDN/send", &args)
        .await;
    assert!(
        h.submitter.handed().is_empty(),
        "DLP policy must govern receipt body too"
    );
    assert_eq!(blocked["notSent"]["receipt"]["type"], "forbidden");
    args["send"]["receipt"]["textBody"] = json!("Safe body");
    let (allowed, _) = h
        .engine
        .mdn_standard_dispatch(&h.account_id, "MDN/send", &args)
        .await;
    assert!(allowed["notSent"].is_null(), "{allowed}");
    assert_eq!(h.submitter.handed().len(), 1);
}

#[tokio::test]
async fn saved_profile_does_not_authorize_native_or_standard_receipt_sender() {
    let h = setup().await;
    let identity = standard_identity(&h).await;
    let mut profile = h
        .store
        .get_native_personal_identity(&h.account_id, &identity)
        .await
        .unwrap()
        .unwrap();
    profile.email = "alias@example.org".into();
    h.store
        .upsert_native_personal_identity(&profile)
        .await
        .unwrap();
    let id = find(&h, "to an alias").await;
    let native = mdn_send(&h, &id, None).await;
    assert_eq!(native["type"], "mdnNoRecipientAddress", "{native}");
    let (standard, implicit) = h
        .engine
        .mdn_standard_dispatch(&h.account_id, "MDN/send", &standard_args(&identity, &id))
        .await;
    assert_eq!(
        standard["notSent"]["receipt"]["type"], "forbiddenFrom",
        "{standard}"
    );
    assert!(implicit.is_none());
    assert!(
        h.submitter.handed().is_empty(),
        "a saved profile must never grant MDN sender authority"
    );
    assert_eq!(email(&h, &id).await["mailwomanMdn"]["sent"], false);
}

/// `header:<Name>:asAddresses` reads the delivery headers from the stored
/// message, only when named, and only for the headers a reply cares about.
#[tokio::test]
async fn delivery_headers_are_returned_as_address_lists_when_named() {
    let h = setup().await;
    let id = find(&h, "delivered via alias").await;
    let resp = jmap(
        &h,
        json!([["Email/get", {
            "ids": [id],
            "properties": [
                "subject",
                "header:Delivered-To:asAddresses",
                "header:X-Original-To:asAddresses:all",
                "header:Envelope-To:asAddresses",
                "header:Received:asAddresses",
                "header:Subject:asText"
            ]
        }, "g"]]),
    )
    .await;
    let got = &result(&resp, "g")["list"][0];
    assert_eq!(
        got["header:Delivered-To:asAddresses"][0]["email"], "sales@example.org",
        "{got}"
    );
    assert_eq!(
        got["header:X-Original-To:asAddresses:all"][0][0]["email"], "sales+promo@example.org",
        "{got}"
    );
    assert_eq!(got["header:Envelope-To:asAddresses"], Value::Null, "{got}");
    assert!(got.get("header:Received:asAddresses").is_none(), "{got}");
    assert!(got.get("header:Subject:asText").is_none(), "{got}");

    // Not asked for: not there, and no body read for it.
    let plain = jmap(
        &h,
        json!([["Email/get", { "ids": [id], "properties": ["subject"] }, "g"]]),
    )
    .await;
    assert!(
        result(&plain, "g")["list"][0]
            .get("header:Delivered-To:asAddresses")
            .is_none()
    );
}

#[tokio::test]
async fn scheduled_receipts_require_admin_opt_in_and_dispatch_once_at_the_due_time() {
    let h = setup().await;
    let id = find(&h, "request").await;
    let _ = email(&h, &id).await;
    let now = chrono::Utc::now();
    let due = now + chrono::Duration::minutes(10);
    assert!(
        !h.engine
            .schedule_read_receipt(&h.account_id, &id, "message", Some(due.timestamp()))
            .await
            .unwrap()
    );
    h.store
        .put_setting_policy(&mw_store::settings_policy::SettingPolicyRow {
            key: "receipts.scheduleAllowed".into(),
            global_value: Some("true".into()),
            global_locked: false,
            allow_user_override: false,
            updated_by: "test".into(),
            updated_at: now.timestamp(),
        })
        .await
        .unwrap();
    assert!(
        h.engine
            .schedule_read_receipt(&h.account_id, &id, "sender", Some(due.timestamp()))
            .await
            .unwrap()
    );
    assert_eq!(
        h.store
            .mdn_sender_schedule(&h.account_id, ANN, now.timestamp())
            .await
            .unwrap(),
        Some(due.timestamp())
    );
    let unrelated = find(&h, "plain").await;
    assert!(
        !h.engine
            .schedule_read_receipt(&h.account_id, &unrelated, "enrol", None)
            .await
            .unwrap()
    );
    h.engine.dispatch_tick_at(now).await.unwrap();
    assert!(h.submitter.handed().is_empty());
    h.engine.dispatch_tick_at(due).await.unwrap();
    h.engine.dispatch_tick_at(due).await.unwrap();
    assert_eq!(h.submitter.handed().len(), 1);
    assert_eq!(
        h.store
            .scheduled_mdn_time(&h.account_id, &id)
            .await
            .unwrap(),
        None
    );
}
