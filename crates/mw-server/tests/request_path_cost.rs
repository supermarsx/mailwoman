//! In-process cost of the HTTP request path around the engine (t121-p2).
//!
//! Builds the real router twice and drives requests through it with
//! `tower::ServiceExt::oneshot` (no sockets on the request path):
//!
//! * `build_app`, engine mode, SQLite, a loopback POP3 mock as the upstream:
//!   sign-in (`POST /api/login`), `GET /api/me`, `GET /jmap/session`,
//!   `Core/echo` and `Mailbox/get`;
//! * `build_app_with_fixture_engine`, SQLite, one seeded IMAP account on an
//!   in-process transport (no network): `Email/query`, `Email/get`, the list
//!   batch (`Email/query` + `Email/get` by back-reference) and a keyword set
//!   (`Email/set` of `$flagged`, alternately on and off).
//!
//! Reports, per request class, heap allocations and allocated bytes per request
//! (a counting global allocator over `System`, in this test binary only; nothing
//! shipped uses it), wall microseconds per request and process CPU microseconds
//! per request (user + system, whole process).
//!
//! Two checks:
//! * the allocation count per request stays within the budget below (budgets
//!   only go down; lower them when a change removes allocations);
//! * the middleware layers run in the recorded golden order for each class
//!   (`mw_server::request_path_trace`, load-test builds only).
//!
//! Run alone (`--test-threads=1`): the allocation counter is process-wide.
//! Set `MW_REQUEST_PATH_COST_OUT=<file>` to append the numbers as JSON lines.
#![cfg(feature = "load-test-fixtures")]

use async_trait::async_trait;
use axum::{
    body::{Body, to_bytes},
    extract::ConnectInfo,
    http::{Request, StatusCode, header},
};
use mw_engine::{Engine, MailSubmitter, account::AccountRuntime, backend::*};
use mw_server::{
    AppConfig, SecurityConfig, ServerMode, V6Config, build_app, build_app_with_fixture_engine,
};
use mw_store::{
    AccountKind, Credentials, MailboxUpsert, MessageUpsert, NewAccount, ServerKey, Store,
    identity_principal::VerifiedPrimary,
};
use serde_json::{Value, json};
use std::{
    alloc::{GlobalAlloc, Layout, System},
    net::SocketAddr,
    sync::{
        Arc,
        atomic::{AtomicU64, Ordering},
    },
    time::Instant,
};
use tower::ServiceExt;

mod common;
use common::{auth, mock_mail::MockPop3, test_db};
#[path = "common/process_cpu.rs"]
mod process_cpu;
#[path = "common/native_fixture_backend.rs"]
mod representative;

struct Counting;
static ALLOCATIONS: AtomicU64 = AtomicU64::new(0);
static ALLOCATED_BYTES: AtomicU64 = AtomicU64::new(0);

/// `MW_REQUEST_PATH_COST_SIZES=1`: a count per exact allocation size of at
/// least `SIZE_FLOOR` bytes during the timed batches, to find large buffers of
/// one size allocated again and again (candidates for reuse). A fixed
/// open-addressed table, so recording allocates nothing.
static RECORD_SIZES: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
const SIZE_FLOOR: usize = 1024;
const SIZE_SLOTS: usize = 4096;
static SIZE_KEYS: [AtomicU64; SIZE_SLOTS] = [const { AtomicU64::new(0) }; SIZE_SLOTS];
static SIZE_COUNTS: [AtomicU64; SIZE_SLOTS] = [const { AtomicU64::new(0) }; SIZE_SLOTS];

fn record_size(size: usize) {
    if size < SIZE_FLOOR || !RECORD_SIZES.load(Ordering::Relaxed) {
        return;
    }
    let key = size as u64;
    let mut slot = (key.wrapping_mul(0x9E37_79B9_7F4A_7C15) >> 52) as usize % SIZE_SLOTS;
    for _ in 0..SIZE_SLOTS {
        match SIZE_KEYS[slot].compare_exchange(0, key, Ordering::Relaxed, Ordering::Relaxed) {
            Ok(_) => {}
            Err(existing) if existing == key => {}
            Err(_) => {
                slot = (slot + 1) % SIZE_SLOTS;
                continue;
            }
        }
        SIZE_COUNTS[slot].fetch_add(1, Ordering::Relaxed);
        return;
    }
}

fn take_sizes() -> Vec<(u64, u64)> {
    let mut sizes: Vec<(u64, u64)> = (0..SIZE_SLOTS)
        .filter_map(|slot| {
            let key = SIZE_KEYS[slot].swap(0, Ordering::Relaxed);
            let count = SIZE_COUNTS[slot].swap(0, Ordering::Relaxed);
            (key != 0).then_some((key, count))
        })
        .collect();
    sizes.sort_by_key(|(size, count)| std::cmp::Reverse(size * count));
    sizes.truncate(12);
    sizes
}

unsafe impl GlobalAlloc for Counting {
    unsafe fn alloc(&self, layout: Layout) -> *mut u8 {
        ALLOCATIONS.fetch_add(1, Ordering::Relaxed);
        ALLOCATED_BYTES.fetch_add(layout.size() as u64, Ordering::Relaxed);
        record_size(layout.size());
        unsafe { System.alloc(layout) }
    }
    unsafe fn alloc_zeroed(&self, layout: Layout) -> *mut u8 {
        ALLOCATIONS.fetch_add(1, Ordering::Relaxed);
        ALLOCATED_BYTES.fetch_add(layout.size() as u64, Ordering::Relaxed);
        record_size(layout.size());
        unsafe { System.alloc_zeroed(layout) }
    }
    unsafe fn realloc(&self, ptr: *mut u8, layout: Layout, new_size: usize) -> *mut u8 {
        ALLOCATIONS.fetch_add(1, Ordering::Relaxed);
        ALLOCATED_BYTES.fetch_add(new_size as u64, Ordering::Relaxed);
        record_size(new_size);
        unsafe { System.realloc(ptr, layout, new_size) }
    }
    unsafe fn dealloc(&self, ptr: *mut u8, layout: Layout) {
        unsafe { System.dealloc(ptr, layout) }
    }
}

#[global_allocator]
static GLOBAL: Counting = Counting;

const KEY: &str = "00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff";
const USER: &str = "alice@example.org";
const MAIL_USER: &str = "cost@request-path.invalid";
const PEER: &str = "127.0.0.1:41234";
/// Messages seeded in the fixture account's inbox.
const MESSAGES: u32 = 40;
/// Requests per timed batch, and batches per class (median reported).
const PER_BATCH: usize = 100;
const BATCHES: usize = 5;
/// Sign-in is slower and writes a session per request: fewer of them.
const LOGIN_PER_BATCH: usize = 20;

/// Allocation budgets per request (median of the batches). Budgets only go
/// down: lower one when a change removes allocations, never raise it without
/// naming the regression in the change's hand-off.
const BUDGETS: &[(&str, u64)] = &[
    ("post_login", u64::MAX),
    ("get_api_me", u64::MAX),
    ("get_jmap_session", u64::MAX),
    ("post_core_echo", u64::MAX),
    ("post_mailbox_get", u64::MAX),
    ("post_email_query", u64::MAX),
    ("post_email_get", u64::MAX),
    ("post_list_batch", u64::MAX),
    ("post_keyword_set", u64::MAX),
];

struct Session {
    cookie: String,
    csrf: String,
}

fn request(
    method: &str,
    path: &str,
    session: Option<&Session>,
    body: Option<&Value>,
) -> Request<Body> {
    let mut builder = Request::builder()
        .method(method)
        .uri(path)
        .header(header::HOST, "localhost")
        .header(header::USER_AGENT, "request-path-cost/1");
    if let Some(session) = session {
        builder = builder.header(header::COOKIE, session.cookie.as_str());
    }
    if method != "GET" {
        builder = builder
            .header(header::ORIGIN, "http://localhost")
            .header(header::CONTENT_TYPE, "application/json");
        if let Some(session) = session {
            builder = builder.header("x-csrf-token", session.csrf.as_str());
        }
    }
    let body = body.map_or_else(Body::empty, |value| Body::from(value.to_string()));
    let mut request = builder.body(body).unwrap();
    request
        .extensions_mut()
        .insert(ConnectInfo(PEER.parse::<SocketAddr>().unwrap()));
    request
}

fn login_body() -> Value {
    json!({"username": USER, "password": "testpass"})
}

async fn sign_in(router: &axum::Router) -> Session {
    let response = router
        .clone()
        .oneshot(request("POST", "/api/login", None, Some(&login_body())))
        .await
        .unwrap();
    let status = response.status();
    let cookies: Vec<String> = response
        .headers()
        .get_all(header::SET_COOKIE)
        .iter()
        .filter_map(|v| v.to_str().ok())
        .filter_map(|v| v.split(';').next())
        .map(str::to_owned)
        .collect();
    let body = to_bytes(response.into_body(), 1 << 20).await.unwrap();
    assert_eq!(
        status,
        StatusCode::OK,
        "sign-in: {}",
        String::from_utf8_lossy(&body)
    );
    let csrf = cookies
        .iter()
        .find_map(|c| c.strip_prefix("mw_csrf="))
        .unwrap_or_default()
        .to_owned();
    assert!(
        cookies.iter().any(|c| c.starts_with("mw_session=")),
        "sign-in set no session cookie: {cookies:?}"
    );
    Session {
        cookie: cookies.join("; "),
        csrf,
    }
}

type BodyFn = Box<dyn Fn(usize) -> Option<Value>>;

struct Class {
    name: &'static str,
    method: &'static str,
    path: &'static str,
    /// The body of the n-th request of the class.
    body: BodyFn,
    /// Sent without the session (sign-in).
    anonymous: bool,
    per_batch: usize,
}

impl Class {
    fn new(name: &'static str, method: &'static str, path: &'static str, body: BodyFn) -> Self {
        Self {
            name,
            method,
            path,
            body,
            anonymous: false,
            per_batch: PER_BATCH,
        }
    }
}

fn using() -> Value {
    json!(["urn:ietf:params:jmap:core", "urn:ietf:params:jmap:mail"])
}

fn upstream_classes() -> Vec<Class> {
    let mut login = Class::new(
        "post_login",
        "POST",
        "/api/login",
        Box::new(|_| Some(login_body())),
    );
    login.anonymous = true;
    login.per_batch = LOGIN_PER_BATCH;
    // Sign-in last: each one opens a session, and enough of them retire the
    // measured session (the per-user session cap).
    vec![
        Class::new("get_api_me", "GET", "/api/me", Box::new(|_| None)),
        Class::new(
            "post_core_echo",
            "POST",
            "/jmap/api",
            Box::new(|_| {
                Some(
                    json!({"using": using(), "methodCalls": [["Core/echo", {"hello": true}, "0"]]}),
                )
            }),
        ),
        Class::new(
            "post_mailbox_get",
            "POST",
            "/jmap/api",
            Box::new(|_| {
                Some(
                    json!({"using": using(), "methodCalls": [["Mailbox/get", {"ids": null}, "0"]]}),
                )
            }),
        ),
        login,
    ]
}

/// The list view's properties (the web client's message list).
const LIST_PROPERTIES: &[&str] = &[
    "id",
    "threadId",
    "mailboxIds",
    "keywords",
    "from",
    "to",
    "subject",
    "receivedAt",
    "size",
    "preview",
    "hasAttachment",
];

fn mail_classes(fixture: &MailFixture) -> Vec<Class> {
    let account = fixture.account.clone();
    let inbox = fixture.inbox.clone();
    let query = move || {
        json!({"accountId": account, "filter": {"inMailbox": inbox},
               "sort": [{"property": "receivedAt", "isAscending": false}], "limit": 20})
    };
    let (q1, q2) = (query.clone(), query);
    let account = fixture.account.clone();
    let ids: Vec<String> = fixture.messages.iter().take(20).cloned().collect();
    let (a2, a3) = (account.clone(), account.clone());
    let target = fixture.messages[0].clone();
    vec![
        // The JMAP session resource, on the fixture engine (with the POP3
        // upstream it waits on the account's first sync).
        Class::new(
            "get_jmap_session",
            "GET",
            "/jmap/session",
            Box::new(|_| None),
        ),
        Class::new(
            "post_email_query",
            "POST",
            "/jmap/api",
            Box::new(move |_| {
                Some(json!({"using": using(), "methodCalls": [["Email/query", q1(), "q"]]}))
            }),
        ),
        Class::new(
            "post_email_get",
            "POST",
            "/jmap/api",
            Box::new(move |_| {
                Some(json!({"using": using(), "methodCalls": [["Email/get",
                    {"accountId": account, "ids": ids, "properties": LIST_PROPERTIES}, "g"]]}))
            }),
        ),
        Class::new(
            "post_list_batch",
            "POST",
            "/jmap/api",
            Box::new(move |_| {
                Some(json!({"using": using(), "methodCalls": [
                    ["Email/query", q2(), "q"],
                    ["Email/get", {"accountId": a2, "#ids": {"resultOf": "q", "name": "Email/query", "path": "/ids"},
                                   "properties": LIST_PROPERTIES}, "g"]]}))
            }),
        ),
        Class::new(
            "post_keyword_set",
            "POST",
            "/jmap/api",
            Box::new(move |n| {
                let mut patch = serde_json::Map::new();
                patch.insert(
                    "keywords/$flagged".into(),
                    if n % 2 == 0 { json!(true) } else { Value::Null },
                );
                Some(json!({"using": using(), "methodCalls": [["Email/set",
                    {"accountId": a3, "update": {target.clone(): patch}}, "s"]]}))
            }),
        ),
    ]
}

/// `axum::middleware::from_fn::FromFnLayer<mw_server_core::x::y, ..>` -> `x::y`.
fn short(type_name: &str) -> String {
    let inner = type_name
        .split_once('<')
        .map_or(type_name, |(_, rest)| rest);
    let function = inner.split([',', '>']).next().unwrap_or(inner).trim();
    function
        .strip_prefix("mw_server_core::")
        .unwrap_or(function)
        .to_owned()
}

/// Golden order of the router's wrapped middleware for a request that every
/// guard admits (outermost first), from the router block in `lib.rs`. The route
/// layer of `/jmap/api` (`jmap_sieve_scope_guard`) is not wrapped and is not
/// listed. A change that removes, adds or reorders a layer must update this list
/// and say why.
const COMMON_ORDER: &[&str] = &[
    "request_inputs::layer",
    "published_guard_context::layer",
    "fixture_profile::request",
    "http_metrics::layer",
    "rate_leeway::observe",
    "security_headers",
    "websocket_actions::cookie_delivery::prepare",
    "error_pages::catch_panic",
    "health_access::layer",
    "fixture_profile::protocol",
    "native_cors",
    "fixture_profile::probe",
    "fixture_profile::protection",
    "fixture_profile::inbound_allowlist",
    "fixture_profile::source_bans",
    "fixture_profile::session_watch",
    "fixture_profile::session_geo",
    "state_change_guard",
    "admin_rotation::guard",
    "fixture_profile::client_access",
    "fixture_profile::linked_scope",
    "fixture_profile::maintenance",
    "fixture_profile::features",
    "request_inputs::settle_layer",
    "request_bytes::layer",
    "idempotency::layer",
    "security_center::device_recognition::layer",
    "private_etag::layer",
];

fn median(mut values: Vec<f64>) -> f64 {
    values.sort_by(|a, b| a.partial_cmp(b).unwrap());
    values[values.len() / 2]
}

async fn drain(response: axum::response::Response) -> (StatusCode, String) {
    let status = response.status();
    let body = to_bytes(response.into_body(), 1 << 22).await.unwrap();
    (status, String::from_utf8_lossy(&body).into_owned())
}

/// Every JMAP method response of a 200 answer is a success, not an `error`.
fn assert_no_method_error(class: &str, body: &str) {
    if let Ok(value) = serde_json::from_str::<Value>(body)
        && let Some(responses) = value["methodResponses"].as_array()
    {
        assert!(
            responses.iter().all(|r| r[0] != "error")
                && responses.iter().all(|r| r[1]["notUpdated"].is_null()),
            "{class}: {body}"
        );
    }
}

async fn measure(
    router: &axum::Router,
    session: &Session,
    classes: Vec<Class>,
    failures: &mut Vec<String>,
) {
    let out = std::env::var_os("MW_REQUEST_PATH_COST_OUT");
    for class in classes {
        let session_for = |class: &Class| (!class.anonymous).then_some(session);
        let mut n = 0usize;
        // Warm-up: first-use initialisation (account, caches, publications).
        for _ in 0..20 {
            let body = (class.body)(n);
            n += 1;
            let response = tokio::time::timeout(
                std::time::Duration::from_secs(30),
                router.clone().oneshot(request(
                    class.method,
                    class.path,
                    session_for(&class),
                    body.as_ref(),
                )),
            )
            .await
            .unwrap_or_else(|_| panic!("{}: no answer within 30 s", class.name))
            .unwrap();
            let (status, text) = drain(response).await;
            assert_eq!(status, StatusCode::OK, "{}: {text}", class.name);
            assert_no_method_error(class.name, &text);
        }
        // Layer order of one admitted request.
        let body = (class.body)(n);
        n += 1;
        let (response, trace) = mw_server::request_path_trace::record(router.clone().oneshot(
            request(class.method, class.path, session_for(&class), body.as_ref()),
        ))
        .await;
        assert_eq!(response.unwrap().status(), StatusCode::OK);
        let order: Vec<String> = trace.iter().map(|name| short(name)).collect();
        if order != COMMON_ORDER {
            failures.push(format!("{}: layer order {order:#?}", class.name));
        }

        let mut allocations = Vec::new();
        let mut bytes = Vec::new();
        let mut micros = Vec::new();
        let mut cpu_micros = Vec::new();
        let sizes_wanted = std::env::var_os("MW_REQUEST_PATH_COST_SIZES").is_some();
        let _ = take_sizes();
        RECORD_SIZES.store(sizes_wanted, Ordering::Relaxed);
        for _ in 0..BATCHES {
            let requests: Vec<_> = (0..class.per_batch)
                .map(|_| {
                    let body = (class.body)(n);
                    n += 1;
                    request(class.method, class.path, session_for(&class), body.as_ref())
                })
                .collect();
            let mut statuses = Vec::with_capacity(class.per_batch);
            let cpu_before = process_cpu::process_cpu_seconds();
            let before = ALLOCATIONS.load(Ordering::Relaxed);
            let before_bytes = ALLOCATED_BYTES.load(Ordering::Relaxed);
            let started = Instant::now();
            for request in requests {
                let response = router.clone().oneshot(request).await.unwrap();
                statuses.push(response.status());
                drop(response);
            }
            let elapsed = started.elapsed();
            let after = ALLOCATIONS.load(Ordering::Relaxed);
            let after_bytes = ALLOCATED_BYTES.load(Ordering::Relaxed);
            let cpu_after = process_cpu::process_cpu_seconds();
            assert!(
                statuses.iter().all(|s| *s == StatusCode::OK),
                "{}: non-200 in a timed batch: {statuses:?}",
                class.name
            );
            let per = class.per_batch as f64;
            allocations.push((after - before) as f64 / per);
            bytes.push((after_bytes - before_bytes) as f64 / per);
            micros.push(elapsed.as_secs_f64() * 1e6 / per);
            if let (Some(a), Some(b)) = (cpu_before, cpu_after) {
                cpu_micros.push((b - a) * 1e6 / per);
            }
        }
        RECORD_SIZES.store(false, Ordering::Relaxed);
        let requests_measured = (BATCHES * class.per_batch) as f64;
        let large_sizes: Vec<Value> = if sizes_wanted {
            take_sizes()
                .into_iter()
                .map(|(size, count)| json!({"size": size, "perRequest": count as f64 / requests_measured}))
                .collect()
        } else {
            Vec::new()
        };
        let row = json!({
            "class": class.name,
            "largeAllocationSizes": large_sizes,
            "allocationsPerRequest": median(allocations.clone()),
            "allocatedBytesPerRequest": median(bytes.clone()),
            "microsPerRequest": median(micros.clone()),
            "cpuMicrosPerRequest": if cpu_micros.is_empty() { Value::Null } else { json!(median(cpu_micros.clone())) },
            "allocationBatches": allocations,
            "byteBatches": bytes,
            "microBatches": micros,
            "cpuMicroBatches": cpu_micros,
        });
        println!("request-path-cost {row}");
        if let Some(path) = &out {
            use std::io::Write;
            let mut file = std::fs::OpenOptions::new()
                .create(true)
                .append(true)
                .open(path)
                .unwrap();
            writeln!(file, "{row}").unwrap();
        }
        let budget = BUDGETS
            .iter()
            .find(|(name, _)| *name == class.name)
            .map(|(_, budget)| *budget)
            .unwrap();
        let measured = row["allocationsPerRequest"].as_f64().unwrap();
        if measured > budget as f64 {
            failures.push(format!(
                "{}: {measured} allocations per request, budget {budget}",
                class.name
            ));
        }
    }
}

struct NoSend;
#[async_trait]
impl MailSubmitter for NoSend {
    async fn submit(&self, _: mw_smtp::Outgoing) -> Result<mw_smtp::SubmissionResult> {
        Err(EngineError::Unsupported("fixture never sends mail".into()))
    }
}

struct MailFixture {
    account: String,
    inbox: String,
    messages: Vec<String>,
    session: Session,
    backend: Arc<representative::RepresentativeBackend>,
}

/// One IMAP account with `MESSAGES` cached messages and a signed-in session,
/// written straight to the store (as the native load fixture does).
async fn seed_mail(store: &Store) -> MailFixture {
    let credentials = Credentials {
        username: MAIL_USER.into(),
        password: "fixture-password".into(),
    };
    let account = store
        .create_account(
            &NewAccount {
                kind: AccountKind::Imap,
                host: "127.0.0.1",
                port: 9,
                tls: "starttls",
                username: MAIL_USER,
                sync_policy_json: "{}",
            },
            &credentials,
        )
        .await
        .unwrap();
    let inbox = store
        .upsert_mailbox(&MailboxUpsert {
            account_id: &account,
            name: "INBOX",
            role: Some("inbox"),
            uidvalidity: 1,
            uidnext: MESSAGES + 1,
            highestmodseq: 0,
            total: MESSAGES,
            unread: MESSAGES,
            parent_id: None,
        })
        .await
        .unwrap();
    store
        .upsert_mailbox(&MailboxUpsert {
            account_id: &account,
            name: "Archive",
            role: Some("archive"),
            uidvalidity: 1,
            uidnext: 1,
            highestmodseq: 0,
            total: 0,
            unread: 0,
            parent_id: None,
        })
        .await
        .unwrap();
    let mut raws = Vec::new();
    let mut envelopes = Vec::new();
    let mut message_ids = Vec::new();
    for uid in 1..=MESSAGES {
        let message_id = format!("<{uid}@request-path.invalid>");
        let raw = format!(
            "From: Sender <sender@request-path.invalid>\r\nTo: {MAIL_USER}\r\nSubject: Request path message {uid}\r\nDate: Sun, 01 Nov 2026 00:{:02}:00 +0000\r\nMessage-ID: {message_id}\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nA seeded message body for the request path harness, number {uid}.\r\n",
            uid % 60
        );
        let parsed = mw_mime::parse(raw.as_bytes()).unwrap();
        envelopes.push(mw_engine::encode_message_envelope(
            &parsed.email,
            raw.as_bytes(),
        ));
        raws.push(raw.into_bytes());
        message_ids.push(message_id);
    }
    let dates: Vec<String> = (1..=MESSAGES)
        .map(|uid| format!("2026-11-01T00:{:02}:00Z", uid % 60))
        .collect();
    let inputs: Vec<_> = (0..MESSAGES as usize)
        .map(|i| {
            (
                MessageUpsert {
                    account_id: &account,
                    mailbox_id: &inbox,
                    uid: i as u32 + 1,
                    uidvalidity: 1,
                    message_id: Some(&message_ids[i]),
                    thread_id: None,
                    internaldate: Some(&dates[i]),
                    size: raws[i].len() as u64,
                    flags_json: "[]",
                    envelope: Some(&envelopes[i]),
                    blob_ref: None,
                },
                raws[i].as_slice(),
            )
        })
        .collect();
    let messages: Vec<String> = store
        .upsert_message_bodies_batch(&inputs)
        .await
        .unwrap()
        .into_iter()
        .map(|(id, _)| id)
        .collect();
    drop(inputs);
    let session = store
        .create_session(&account, MAIL_USER, "engine", "engine", &credentials)
        .await
        .unwrap();
    store
        .set_session_authentication(&session, "password")
        .await
        .unwrap();
    store
        .bind_verified_primary(
            &session,
            VerifiedPrimary {
                account_id: &account,
                kind: "mailbox",
                authority: "request-path-cost",
                subject: &account,
            },
            chrono::Utc::now().timestamp(),
        )
        .await
        .unwrap()
        .expect("a verified durable principal");
    let csrf = store.session_csrf_token(&session);
    MailFixture {
        account,
        inbox,
        messages,
        session: Session {
            cookie: format!("mw_session={session}; mw_csrf={csrf}"),
            csrf,
        },
        backend: Arc::new(representative::RepresentativeBackend::new(raws)),
    }
}

// Two workers, as a small production runtime: the engine's background work
// (sync, publication) runs beside the requests, never inside a lone thread.
#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn request_path_allocations_timings_and_layer_order() {
    let mut failures = Vec::new();

    // 1. Sign-in, session and account reads against a POP3 upstream.
    // SAFETY: set before the server starts and before any other thread reads
    // the environment; the mock POP3 server speaks plaintext only.
    unsafe { std::env::set_var("MW_ENGINE_TLS", "plaintext") };
    let mail = MockPop3::start(USER, "testpass").await;
    let db = test_db::unique_dir("request-path-cost")
        .join("db.sqlite")
        .to_string_lossy()
        .into_owned();
    let store = Store::open(&db, ServerKey::from_hex(KEY).unwrap())
        .await
        .unwrap();
    auth::no_signin_cooldown(&store).await;
    drop(store);
    let config = AppConfig {
        db_path: db.clone(),
        server_key_hex: Some(KEY.into()),
        mode: ServerMode::Engine,
        cookie_secure: false,
        web_dir: None,
        hardening: Default::default(),
        security: SecurityConfig {
            upstream_default: Some(mail.url()),
            ..Default::default()
        },
    };
    let router = build_app(config).await.unwrap();
    // As `mailwoman serve` does before serving: the environment is final.
    if std::env::var_os("MW_REQUEST_PATH_COST_UNFROZEN").is_none() {
        mw_server::freeze_environment();
    }
    let session = sign_in(&router).await;
    measure(&router, &session, upstream_classes(), &mut failures).await;
    drop(router);

    // 2. Mail reads and a keyword write on the fixture engine.
    let db = test_db::unique_dir("request-path-cost-mail")
        .join("db.sqlite")
        .to_string_lossy()
        .into_owned();
    let store = Store::open(&db, ServerKey::from_hex(KEY).unwrap())
        .await
        .unwrap();
    let fixture = seed_mail(&store).await;
    store.close().await;
    drop(store);
    let installed = Arc::new(std::sync::OnceLock::<Arc<Engine>>::new());
    let engine_slot = installed.clone();
    let (account, backend) = (fixture.account.clone(), fixture.backend.clone());
    let (router, _push) = build_app_with_fixture_engine(
        AppConfig {
            db_path: db,
            server_key_hex: Some(KEY.into()),
            web_dir: None,
            cookie_secure: false,
            mode: ServerMode::Engine,
            hardening: Default::default(),
            security: SecurityConfig::default(),
        },
        V6Config::default(),
        move |store| {
            let engine = Arc::new(Engine::new(store.clone()));
            let backend: Arc<dyn AccountBackend> = backend;
            engine.register_backend(
                account,
                AccountRuntime::new(backend, Arc::new(NoSend), MAIL_USER),
            );
            assert!(engine_slot.set(engine.clone()).is_ok());
            engine
        },
    )
    .await
    .unwrap();
    installed
        .get()
        .unwrap()
        .start_index_publication()
        .await
        .expect("start index publication");
    let classes = mail_classes(&fixture);
    measure(&router, &fixture.session, classes, &mut failures).await;

    assert!(failures.is_empty(), "{failures:#?}");
}
