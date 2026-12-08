//! Mailbox import (W18) + the server-side webcal sync driver (P6, e11 handoff)
//! — t16 26.16, e10.
//!
//! # Import (W18)
//! Bulk-ingest a user's existing mail into their Mailwoman account from the three
//! portable on-disk formats:
//!   * **mbox** — one `From `-delimited stream ([`mw_export::split_mbox`]);
//!   * **EML** — a single RFC822 message;
//!   * **Maildir** — the per-message files of a maildir, uploaded as one
//!     uncompressed `tar` (the standard way to move a maildir over HTTP); the
//!     regular files under `cur/`/`new/` are imported.
//!
//! Every parsed message is sealed to the upload backend ([`Engine::store_upload`])
//! and then handed to `Email/import` (RFC 8621 §4.8) via the engine's JMAP surface,
//! so import reuses the exact ingest path a client `Email/import` would — no second
//! ingest code path. Requires engine mode + a configured upload backend
//! (`MW_UPLOAD_DIR`); otherwise it fails loudly rather than dropping bytes.
//!
//! ## Request size (t20 26.19, B7)
//! Each body-carrying import route declares an **explicit**
//! [`DefaultBodyLimit`] of [`MAX_MESSAGE_BYTES`]. Without it axum applies its
//! implicit 2 MB default to the `Bytes` extractor, so every import over 2 MB was
//! refused — with a bare, non-JSON `413` — no matter how the fronting proxy was
//! configured, and this module's own `MAX_*` constants were unreachable. The
//! limit is now the module constant, and an overflow answers with the
//! crate-shared JSON body ([`crate::payload_too_large`]) that `/jmap/upload` and
//! the blob-download path already use, so a refusal by the *app* stays
//! distinguishable from one by a proxy.
//!
//! # Webcal sync driver (P6)
//! The engine holds no general HTTP client, so `Calendar/subscribe` /
//! `Calendar/refreshSubscription` take the fetched `.ics` as a `blob`. This driver
//! performs that GET **through e6's SSRF-hardened fetcher**
//! ([`crate::image_proxy::fetch_url_hardened_routed`], which adds the configured
//! egress route and its fail-closed behaviour) — a `webcal://` URL is
//! attacker-influenceable exactly like a remote-image URL, so it must not get a
//! second, weaker fetcher — then forwards the body to the engine.
//!
//! All routes are session-authed and ride the normal CSRF/same-origin guard.

use axum::body::Body;
use axum::extract::{DefaultBodyLimit, Query, State};
use axum::http::{HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use serde::Deserialize;
use serde_json::{Value, json};

use crate::{AppState, payload_too_large};

/// Default cap on messages accepted in one import call — bounds work + upload
/// writes for a single request (a larger archive is split client-side). The
/// domain-scoped setting `import.maxMessages` (1 to 80,000) replaces it; see
/// [`ImportLimits`].
const MAX_IMPORT_MESSAGES: usize = 20_000;
/// Hard cap on one message's size (also the per-file cap for a maildir tar entry)
/// **and, since t20 (26.19, B7), the whole-request body limit of every import
/// route** — see [`import_router`]. An mbox/maildir archive therefore travels in
/// slices of at most this size; the same "split the archive" advice that
/// [`MAX_IMPORT_MESSAGES`] gives applies to bytes as well as message count.
///
/// The domain-scoped setting `import.maxMessageBytes` can lower the per-message
/// cap. It cannot raise it: the request body limit stays this constant, which
/// keeps the two admitted imports within a fixed amount of memory.
const MAX_MESSAGE_BYTES: usize = 64 * 1024 * 1024;
/// The `limit` name reported in the JSON `413` — the constant that was hit, as
/// `/jmap/upload` reports `maxSizeUpload` for its own cap.
const MESSAGE_LIMIT_NAME: &str = "maxMessageBytes";

/// The import limits that apply to one account's domain (t48): the settings
/// `import.maxMessages` and `import.maxMessageBytes`, clamped to the registry
/// range, with the message size also capped at [`MAX_MESSAGE_BYTES`].
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) struct ImportLimits {
    pub max_messages: usize,
    pub max_message_bytes: usize,
}

impl ImportLimits {
    /// The limits for the domain of `username`.
    pub(crate) async fn for_user(store: &mw_store::Store, username: &str) -> Self {
        let domain = crate::admin_ctx::domain_of(username);
        let subject = crate::newly_effective::domain(&domain);
        let messages = crate::newly_effective::int(store, "import.maxMessages", &subject).await;
        let bytes = crate::newly_effective::int(store, "import.maxMessageBytes", &subject).await;
        Self {
            max_messages: usize::try_from(messages)
                .unwrap_or(MAX_IMPORT_MESSAGES)
                .max(1),
            max_message_bytes: usize::try_from(bytes)
                .unwrap_or(MAX_MESSAGE_BYTES)
                .clamp(1, MAX_MESSAGE_BYTES),
        }
    }
}

// Admit work before Bytes extraction: at most two bounded archives occupy memory.
// A body declared over the limit is refused here too, before admission and
// before any of it is read (t55); see [`refuse_before_body`] for how the
// refusal reaches a client that is still uploading.
async fn import_admission(
    capacity: &tokio::sync::Semaphore,
    request: axum::extract::Request,
    next: axum::middleware::Next,
) -> Response {
    if declared_length(&request).is_some_and(|n| n > MAX_MESSAGE_BYTES as u64) {
        return refuse_before_body(request, import_too_large()).await;
    }
    let Ok(_permit) = capacity.try_acquire() else {
        let busy = (
            StatusCode::TOO_MANY_REQUESTS,
            [("retry-after", "5")],
            Json(json!({"error":"Import capacity is busy. Retry later."})),
        )
            .into_response();
        return refuse_before_body(request, busy).await;
    };
    next.run(request).await
}

/// Most body bytes [`refuse_before_body`] reads and discards so that a refusal
/// reaches a client still uploading: four times the import limit.
const REFUSAL_DRAIN_BYTES: u64 = 4 * MAX_MESSAGE_BYTES as u64;
/// Longest [`refuse_before_body`] keeps reading before it answers anyway.
const REFUSAL_DRAIN_TIME: std::time::Duration = std::time::Duration::from_secs(30);
/// A drain answers as soon as the client sends nothing for this long.
const REFUSAL_DRAIN_IDLE: std::time::Duration = std::time::Duration::from_secs(2);

fn declared_length(request: &axum::extract::Request) -> Option<u64> {
    request
        .headers()
        .get(axum::http::header::CONTENT_LENGTH)
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.trim().parse().ok())
}

/// Answer `response` to a request whose body will not be used, so that the
/// client receives it (t55). HTTP/1 closes the connection after a response to
/// an unread body; a client still sending then gets a reset and loses the
/// response (a transport error instead of the 413 / 429).
///
/// - `Expect: 100-continue`: answered at once. The body is never polled, so no
///   `100 Continue` is sent and the client sends no body.
/// - Otherwise the body is read and discarded first, at most
///   [`REFUSAL_DRAIN_BYTES`] and [`REFUSAL_DRAIN_TIME`], and no longer than
///   [`REFUSAL_DRAIN_IDLE`] without data; nothing is kept. A body
///   declared larger than the bound is answered at once: reading it all is
///   not bounded, and such a client may still see a reset.
///
/// The response carries `Connection: close` either way.
pub(crate) async fn refuse_before_body(
    request: axum::extract::Request,
    mut response: Response,
) -> Response {
    use futures_util::StreamExt;
    response.headers_mut().insert(
        axum::http::header::CONNECTION,
        axum::http::HeaderValue::from_static("close"),
    );
    let expects_continue = request
        .headers()
        .get(axum::http::header::EXPECT)
        .is_some_and(|v| v.as_bytes().eq_ignore_ascii_case(b"100-continue"));
    if expects_continue || declared_length(&request).is_some_and(|n| n > REFUSAL_DRAIN_BYTES) {
        return response;
    }
    let deadline = tokio::time::Instant::now() + REFUSAL_DRAIN_TIME;
    let mut body = request.into_body().into_data_stream();
    let mut read = 0u64;
    loop {
        let wait = deadline.min(tokio::time::Instant::now() + REFUSAL_DRAIN_IDLE);
        let Ok(Some(Ok(chunk))) = tokio::time::timeout_at(wait, body.next()).await else {
            break;
        };
        read += chunk.len() as u64;
        if read > REFUSAL_DRAIN_BYTES {
            break;
        }
    }
    response
}

/// The mailbox-import + webcal sync-driver routes (mounted by `lib.rs`/e10).
///
/// The three body-carrying import routes each carry an explicit
/// [`DefaultBodyLimit`] of [`MAX_MESSAGE_BYTES`]. This is deliberately per-route
/// rather than router-wide: the JSON routes below (webcal subscribe/refresh)
/// carry a URL, not an archive, and keep axum's small default. The layer must be
/// declared here — a body limit is applied by the extractor, so a handler can
/// never raise one it was not given.
pub(crate) fn import_router() -> Router<AppState> {
    let capacity = std::sync::Arc::new(tokio::sync::Semaphore::new(2));
    let admission = axum::middleware::from_fn(move |request, next| {
        let capacity = capacity.clone();
        async move { import_admission(&capacity, request, next).await }
    });
    Router::new()
        .route(
            "/api/import/mbox",
            post(import_mbox)
                .layer(DefaultBodyLimit::max(MAX_MESSAGE_BYTES))
                .layer(admission.clone()),
        )
        .route(
            "/api/import/eml",
            post(import_eml)
                .layer(DefaultBodyLimit::max(MAX_MESSAGE_BYTES))
                .layer(admission.clone()),
        )
        .route(
            "/api/import/maildir",
            post(import_maildir)
                .layer(DefaultBodyLimit::max(MAX_MESSAGE_BYTES))
                .layer(admission.clone()),
        )
        .route("/api/import/formats", get(import_formats))
        .route("/api/calendar/subscribe", post(calendar_subscribe))
        .route("/api/calendar/refresh", post(calendar_refresh))
}

// ── import (W18) ────────────────────────────────────────────────────────────────

/// Optional target-mailbox selector; absent → the account's inbox.
#[derive(Debug, Default, Deserialize)]
#[serde(deny_unknown_fields)]
struct ImportQuery {
    #[serde(default, rename = "mailboxId", alias = "mailbox_id")]
    mailbox_id: Option<String>,
}

/// `GET /api/import/formats` — the migration-wizard descriptor: which formats this
/// server accepts and how each body is expected. Session-authed so the wizard is
/// only reachable to a logged-in user, and so it doubles as an engine-mode probe.
async fn import_formats(State(state): State<AppState>, headers: HeaderMap) -> Response {
    let session = match crate::user_router::feature_session(&state, &headers, "import").await {
        Ok(session) => session,
        Err(response) => return response,
    };
    if let Err(response) = crate::mailbox_target_fence(&state, &session, &headers).await {
        return response;
    }
    let limits = ImportLimits::for_user(&state.store, &session.username).await;
    let engine_ready = state.engine.is_some();
    let available = match &state.engine {
        Some(engine) => match engine.import_available(&session.account_id).await {
            Ok(available) => available,
            Err(_) => return StatusCode::SERVICE_UNAVAILABLE.into_response(),
        },
        None => false,
    };
    Json(json!({
        "engineMode": engine_ready,
        "available": available && state.store.uploads_configured(),
        "note": if engine_ready {
            "Import requires a writable IMAP connection with UIDPLUS or IMAP4rev2 and a configured upload backend (MW_UPLOAD_DIR)."
        } else {
            "Import is unavailable: the server is in proxy mode."
        },
        "formats": [
            { "id": "mbox", "endpoint": "/api/import/mbox",
              "contentType": "application/mbox", "body": "one From_-delimited mbox stream" },
            { "id": "eml", "endpoint": "/api/import/eml",
              "contentType": "message/rfc822", "body": "a single RFC822 message" },
            { "id": "maildir", "endpoint": "/api/import/maildir",
              "contentType": "application/x-tar",
              "body": "an uncompressed tar of the maildir (cur/ and new/ files are imported)" }
        ],
        // The real, enforced limits — so the wizard can slice an archive to fit
        // instead of discovering the cap as a 413 (t20 B7).
        "maxBytes": limits.max_message_bytes,
        "maxMessages": limits.max_messages,
        "targetMailbox": "pass ?mailboxId=<id>; omitted → the account inbox"
    }))
    .into_response()
}

/// `POST /api/import/mbox` — split an mbox stream and import each message.
async fn import_mbox(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(q): Query<ImportQuery>,
    body: Body,
) -> Response {
    import_streamed(
        &state,
        &headers,
        q.mailbox_id.as_deref(),
        body,
        Archive::Mbox,
    )
    .await
}

/// `POST /api/import/eml` — import one RFC822 message (the whole body).
async fn import_eml(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(q): Query<ImportQuery>,
    body: Body,
) -> Response {
    import_streamed(
        &state,
        &headers,
        q.mailbox_id.as_deref(),
        body,
        Archive::Eml,
    )
    .await
}

/// `POST /api/import/maildir` — import the message files of a maildir, uploaded as
/// one uncompressed tar. Only regular files under `cur/`/`new/` are imported (the
/// `tmp/` staging dir and non-file entries are skipped).
async fn import_maildir(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(q): Query<ImportQuery>,
    body: Body,
) -> Response {
    import_streamed(
        &state,
        &headers,
        q.mailbox_id.as_deref(),
        body,
        Archive::Maildir,
    )
    .await
}

/// The three import body formats.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Archive {
    Mbox,
    Eml,
    Maildir,
}

/// Answer a refusal made before the body was read, draining the body first so
/// the client sees it (see [`refuse_before_body`]).
async fn refuse_unread(headers: &HeaderMap, body: Body, response: Response) -> Response {
    let mut request = axum::extract::Request::new(body);
    *request.headers_mut() = headers.clone();
    refuse_before_body(request, response).await
}

/// The shared import core (t55). It used to read the whole body (up to 64 MiB)
/// before anything else, split it into a second full set of copies (a maildir
/// tar about three), then seal each message. Now:
///
/// 1. authenticate, check the feature, the account and the target mailbox
///    before reading any of the body (a refusal drains it, so it is delivered);
/// 2. stream the body into a sealed spool in the upload store, 64 KiB at a time
///    (an eml body is stored directly as the message);
/// 3. read the spool once to count the messages and check their sizes (the
///    same refusals as before, still before anything is imported);
/// 4. read it again and store one message at a time, then import them all in
///    one `Email/import`, as before; the spool is removed.
///
/// Memory: one 64 KiB chunk plus one message (at most `maxMessageBytes`).
async fn import_streamed(
    state: &AppState,
    headers: &HeaderMap,
    mailbox_id: Option<&str>,
    body: Body,
    archive: Archive,
) -> Response {
    let session = match crate::user_router::feature_session(state, headers, "import").await {
        Ok(s) => s,
        Err(resp) => return refuse_unread(headers, body, resp).await,
    };
    if let Err(response) = crate::mailbox_target_fence(state, &session, headers).await {
        return refuse_unread(headers, body, response).await;
    }
    let Some(engine) = &state.engine else {
        let response = (
            StatusCode::NOT_IMPLEMENTED,
            Json(json!({ "error": "import requires engine mode" })),
        )
            .into_response();
        return refuse_unread(headers, body, response).await;
    };
    match engine.import_available(&session.account_id).await {
        Ok(true) => {}
        Ok(false) => {
            let response = (
                StatusCode::NOT_IMPLEMENTED,
                Json(json!({"code":"importUnavailable","error":"this connection cannot import messages durably"})),
            )
                .into_response();
            return refuse_unread(headers, body, response).await;
        }
        Err(_) => {
            return refuse_unread(
                headers,
                body,
                StatusCode::SERVICE_UNAVAILABLE.into_response(),
            )
            .await;
        }
    }
    let limits = ImportLimits::for_user(&state.store, &session.username).await;
    let account = session.account_id.as_str();
    let mailbox_id = match resolve_target_mailbox(engine, account, mailbox_id).await {
        Ok(Some(id)) => id,
        Ok(None) => {
            return refuse_unread(
                headers,
                body,
                bad_request("no target mailbox (and no inbox found)"),
            )
            .await;
        }
        Err(e) => return refuse_unread(headers, body, upstream(&e)).await,
    };

    let mut stream = body.into_data_stream();
    if archive == Archive::Eml {
        return import_eml_streamed(state, engine, account, &mailbox_id, &mut stream, limits).await;
    }
    let spooled = state
        .store
        .spool_put_stream(account, &mut stream, MAX_MESSAGE_BYTES as u64)
        .await;
    let spool = match spooled {
        Ok(Ok((key, _size))) => key,
        Ok(Err(mw_store::StreamedUpload::TooLarge)) => {
            crate::drain_refused_body(stream, 0, MAX_MESSAGE_BYTES).await;
            return import_too_large();
        }
        Ok(Err(_)) => return bad_request("could not read the request body"),
        Err(e) => {
            tracing::warn!(
                "import: the upload backend could not spool the body (is MW_UPLOAD_DIR configured?): {e}"
            );
            return upstream("the import could not be stored");
        }
    };
    let outcome =
        import_spooled(state, engine, account, &mailbox_id, &spool, archive, limits).await;
    if let Err(e) = state.store.spool_delete(account, &spool).await {
        tracing::warn!("import: spool not removed: {e}");
    }
    outcome
}

/// An eml body is one message: stored as it arrives, then imported.
async fn import_eml_streamed(
    state: &AppState,
    engine: &mw_engine::Engine,
    account: &str,
    mailbox_id: &str,
    stream: &mut axum::body::BodyDataStream,
    limits: ImportLimits,
) -> Response {
    let stored = state
        .store
        .put_upload_stream(
            account,
            "message/rfc822",
            stream,
            limits.max_message_bytes as u64,
        )
        .await;
    let blob_id = match stored {
        Ok(mw_store::StreamedUpload::Stored { blob_id, size }) => {
            if size == 0 {
                let _ = state.store.delete_upload(account, &blob_id).await;
                return bad_request("empty message body");
            }
            blob_id
        }
        Ok(mw_store::StreamedUpload::TooLarge) => {
            return payload_too_large(MESSAGE_LIMIT_NAME, limits.max_message_bytes);
        }
        Ok(mw_store::StreamedUpload::BodyFailed) => {
            return bad_request("could not read the request body");
        }
        Err(e) => {
            tracing::warn!(
                "import: upload backend rejected message 0 (is MW_UPLOAD_DIR configured?): {e}"
            );
            return upstream("message 0 could not be stored");
        }
    };
    let mut emails = serde_json::Map::new();
    emails.insert(
        "i0".into(),
        json!({ "blobId": blob_id, "mailboxIds": { mailbox_id: true } }),
    );
    run_import(engine, account, mailbox_id, emails, 1).await
}

/// The messages of a spooled archive, read back one at a time.
struct SpoolMessages {
    reader: mw_store::UploadReader,
    splitter: Option<Splitter>,
    ready: std::collections::VecDeque<(String, Vec<u8>)>,
}

/// Splits mbox or tar bytes into messages as they arrive.
enum Splitter {
    Mbox(mw_export::MboxSplitter),
    Tar(TarSplitter),
}

impl SpoolMessages {
    async fn open(
        state: &AppState,
        account: &str,
        spool: &str,
        archive: Archive,
    ) -> Result<Self, Response> {
        let reader = match state.store.spool_reader(account, spool).await {
            Ok(Some(r)) => r,
            Ok(None) => return Err(upstream("the import could not be read back")),
            Err(e) => {
                tracing::warn!("import: spool not readable: {e}");
                return Err(upstream("the import could not be read back"));
            }
        };
        let splitter = match archive {
            Archive::Mbox => Splitter::Mbox(mw_export::MboxSplitter::new()),
            _ => Splitter::Tar(TarSplitter::new()),
        };
        Ok(Self {
            reader,
            splitter: Some(splitter),
            ready: Default::default(),
        })
    }

    /// The next message (its tar path, empty for mbox), or `None` at the end.
    async fn next(&mut self) -> Result<Option<(String, Vec<u8>)>, Response> {
        loop {
            if let Some(message) = self.ready.pop_front() {
                return Ok(Some(message));
            }
            let Some(splitter) = self.splitter.as_mut() else {
                return Ok(None);
            };
            let chunk = match self.reader.next_chunk().await {
                Ok(chunk) => chunk,
                Err(e) => {
                    tracing::warn!("import: spool not readable: {e}");
                    return Err(upstream("the import could not be read back"));
                }
            };
            match chunk {
                Some(chunk) => match splitter {
                    Splitter::Mbox(s) => self
                        .ready
                        .extend(s.push(&chunk).into_iter().map(|m| (String::new(), m))),
                    Splitter::Tar(t) => self
                        .ready
                        .extend(t.push(&chunk).map_err(|e| bad_request(&e))?),
                },
                None => match self.splitter.take().expect("splitter present") {
                    Splitter::Mbox(s) => self
                        .ready
                        .extend(s.finish().into_iter().map(|m| (String::new(), m))),
                    Splitter::Tar(t) => t.finish().map_err(|e| bad_request(&e))?,
                },
            }
        }
    }
}

/// Is `name` a maildir message path (a file under `cur/` or `new/`)?
fn is_maildir_path(name: &str) -> bool {
    name.contains("/cur/") || name.contains("/new/")
}

async fn import_spooled(
    state: &AppState,
    engine: &mw_engine::Engine,
    account: &str,
    mailbox_id: &str,
    spool: &str,
    archive: Archive,
    limits: ImportLimits,
) -> Response {
    // Pass 1: count and size-check, as the whole-body code did before importing.
    let (mut all, mut maildir, mut oversized) = (0usize, 0usize, false);
    let mut messages = match SpoolMessages::open(state, account, spool, archive).await {
        Ok(m) => m,
        Err(response) => return response,
    };
    loop {
        match messages.next().await {
            Ok(Some((name, message))) => {
                all += 1;
                maildir += usize::from(is_maildir_path(&name));
                oversized |= message.len() > limits.max_message_bytes;
            }
            Ok(None) => break,
            Err(response) => return response,
        }
    }
    // A tar not rooted at the maildir imports every regular file (as before).
    let only_maildir = archive == Archive::Maildir && maildir > 0;
    let count = if only_maildir { maildir } else { all };
    if count == 0 {
        return bad_request(if archive == Archive::Maildir {
            "no maildir messages found in the tar (expected files under cur/ or new/)"
        } else {
            "no messages to import"
        });
    }
    if count > limits.max_messages {
        return bad_request("too many messages in one import (split the archive)");
    }
    if oversized {
        return payload_too_large(MESSAGE_LIMIT_NAME, limits.max_message_bytes);
    }

    // Pass 2: seal each message to the upload backend, collecting its blobId. A
    // store_upload failure (e.g. no MW_UPLOAD_DIR) aborts loudly rather than
    // dropping bytes.
    let mut messages = match SpoolMessages::open(state, account, spool, archive).await {
        Ok(m) => m,
        Err(response) => return response,
    };
    let mut emails = serde_json::Map::new();
    let mut i = 0usize;
    loop {
        let message = match messages.next().await {
            Ok(Some((name, message))) => {
                if only_maildir && !is_maildir_path(&name) {
                    continue;
                }
                message
            }
            Ok(None) => break,
            Err(response) => return response,
        };
        let blob_id = match engine
            .store_upload(account, "message/rfc822", &message)
            .await
        {
            Ok(id) => id,
            Err(e) => {
                // The store error can carry the upload path; the operator reads it
                // in the log, the client gets the message number only (t32-h10).
                tracing::warn!(
                    "import: upload backend rejected message {i} (is MW_UPLOAD_DIR configured?): {e}"
                );
                return upstream(&format!("message {i} could not be stored"));
            }
        };
        emails.insert(
            format!("i{i}"),
            json!({ "blobId": blob_id, "mailboxIds": { mailbox_id: true } }),
        );
        i += 1;
    }
    run_import(engine, account, mailbox_id, emails, count).await
}

/// One `Email/import` for the whole batch — the same ingest path a client uses.
async fn run_import(
    engine: &mw_engine::Engine,
    account: &str,
    mailbox_id: &str,
    emails: serde_json::Map<String, Value>,
    total: usize,
) -> Response {
    let request = json!({
        "methodCalls": [[
            "Email/import",
            { "accountId": account, "emails": Value::Object(emails) },
            "imp0"
        ]]
    });
    let resp = engine.handle_jmap(account, &request).await;
    let (imported, failed) = import_counts(&resp);
    Json(json!({
        "imported": imported,
        "failed": failed,
        "total": total,
        "mailboxId": mailbox_id,
    }))
    .into_response()
}

/// Count `created` vs `notCreated` in an `Email/import` response.
fn import_counts(resp: &Value) -> (usize, usize) {
    let call = resp
        .get("methodResponses")
        .and_then(Value::as_array)
        .and_then(|r| r.first())
        .and_then(|c| c.as_array())
        .and_then(|c| c.get(1));
    let created = call
        .and_then(|a| a.get("created"))
        .and_then(Value::as_object)
        .map(|m| m.len())
        .unwrap_or(0);
    let failed = call
        .and_then(|a| a.get("notCreated"))
        .and_then(Value::as_object)
        .map(|m| m.len())
        .unwrap_or(0);
    (created, failed)
}

/// Resolve an owned destination before storing uploaded bytes; otherwise
/// pick the account's `inbox`-role mailbox (falling back to a mailbox literally
/// named "Inbox") from the account's physical mailboxes.
async fn resolve_target_mailbox(
    engine: &mw_engine::Engine,
    account: &str,
    explicit: Option<&str>,
) -> Result<Option<String>, String> {
    if let Some(id) = explicit.filter(|s| !s.is_empty()) {
        return match engine.store().get_mailbox(id).await {
            Ok(mailbox) => Ok((mailbox.account_id == account).then_some(mailbox.id)),
            Err(mw_store::StoreError::NotFound) => Ok(None),
            Err(_) => Err("target mailbox could not be read".into()),
        };
    }
    let mailboxes = engine
        .store()
        .list_mailboxes(account)
        .await
        .map_err(|_| "target mailboxes could not be read".to_owned())?;
    let chosen = mailboxes
        .iter()
        .find(|m| {
            m.role
                .as_deref()
                .is_some_and(|role| role.eq_ignore_ascii_case("inbox"))
        })
        .or_else(|| {
            mailboxes
                .iter()
                .find(|m| m.name.eq_ignore_ascii_case("inbox"))
        });
    Ok(chosen.map(|mailbox| mailbox.id.clone()))
}

// ── uncompressed tar (ustar) reader for maildir import ──────────────────────────

/// Extract the regular-file bodies of an uncompressed POSIX tar that hold maildir
/// messages (paths containing a `/cur/` or `/new/` segment; if none match, every
/// non-empty regular file is taken). Pure, allocation-bounded, and panic-free — a
/// truncated or malformed archive yields the entries parsed so far or an error, but
/// never reads out of bounds.
#[cfg(test)]
fn maildir_tar_messages(data: &[u8]) -> Result<Vec<Vec<u8>>, String> {
    let mut tar = TarSplitter::new();
    let all = tar.push(data)?;
    tar.finish()?;
    // Prefer real maildir message paths; fall back to every regular file if the tar
    // wasn't rooted at the maildir (so a bare `cur/`-less dump still imports).
    let maildir: Vec<Vec<u8>> = all
        .iter()
        .filter(|(name, _)| is_maildir_path(name))
        .map(|(_, body)| body.clone())
        .collect();
    if maildir.is_empty() {
        Ok(all.into_iter().map(|(_, body)| body).collect())
    } else {
        Ok(maildir)
    }
}

/// An uncompressed tar read as it arrives (t55): regular files (name, bytes)
/// come out one at a time, so only the entry being read is held. Same rules as
/// the whole-archive parser it replaced: two zero blocks (or the end) finish
/// it, an entry over the per-message cap, a truncated entry, a malformed size
/// or more than `MAX_IMPORT_MESSAGES` entries is refused, directories, links and
/// empty files are skipped.
struct TarSplitter {
    buf: Vec<u8>,
    /// The entry whose body is being read: (name, keep it, body size).
    entry: Option<(String, bool, usize)>,
    /// Padding still to skip after an entry body.
    skip: usize,
    seen: usize,
    total: u64,
    ended: bool,
}

impl TarSplitter {
    const BLOCK: usize = 512;

    fn new() -> Self {
        Self {
            buf: Vec::new(),
            entry: None,
            skip: 0,
            seen: 0,
            total: 0,
            ended: false,
        }
    }

    fn push(&mut self, data: &[u8]) -> Result<Vec<(String, Vec<u8>)>, String> {
        self.total += data.len() as u64;
        let mut out = Vec::new();
        if self.ended {
            return Ok(out);
        }
        self.buf.extend_from_slice(data);
        loop {
            if self.skip > 0 {
                let n = self.skip.min(self.buf.len());
                self.buf.drain(..n);
                self.skip -= n;
                if self.skip > 0 {
                    return Ok(out);
                }
            }
            if let Some((_, _, size)) = &self.entry {
                let size = *size;
                if self.buf.len() < size {
                    return Ok(out);
                }
                let (name, keep, _) = self.entry.take().expect("entry");
                let rest = self.buf.split_off(size);
                let body = std::mem::replace(&mut self.buf, rest);
                if keep {
                    out.push((name, body));
                }
                self.skip = size.div_ceil(Self::BLOCK) * Self::BLOCK - size;
                continue;
            }
            if self.buf.len() < Self::BLOCK {
                return Ok(out);
            }
            let header: Vec<u8> = self.buf.drain(..Self::BLOCK).collect();
            // A zero block marks the end of the archive.
            if header.iter().all(|&b| b == 0) {
                self.ended = true;
                self.buf.clear();
                return Ok(out);
            }
            let name = tar_str(&header[0..100]);
            let size = tar_octal(&header[124..136]).ok_or("malformed tar size field")?;
            if size > MAX_MESSAGE_BYTES as u64 {
                return Err("a tar entry exceeds the per-message size limit".to_string());
            }
            let size = size as usize;
            let typeflag = header[156];
            // typeflag '0' or NUL is a regular file; skip everything else (dirs, links…).
            let keep = (typeflag == b'0' || typeflag == 0) && size > 0 && !name.ends_with('/');
            if keep {
                self.seen += 1;
                if self.seen > MAX_IMPORT_MESSAGES {
                    return Err("too many entries in the maildir tar".to_string());
                }
            }
            self.entry = Some((name, keep, size));
        }
    }

    /// The input is complete: refuse a truncated archive.
    fn finish(self) -> Result<(), String> {
        if self.total < Self::BLOCK as u64 {
            return Err("not a tar archive (too short)".to_string());
        }
        if self.entry.is_some() {
            return Err("truncated tar entry body".to_string());
        }
        Ok(())
    }
}

/// Read a NUL-terminated tar header string field as UTF-8 (lossy).
fn tar_str(field: &[u8]) -> String {
    let end = field.iter().position(|&b| b == 0).unwrap_or(field.len());
    String::from_utf8_lossy(&field[..end]).into_owned()
}

/// Parse a tar octal numeric field (ASCII octal, space/NUL padded).
fn tar_octal(field: &[u8]) -> Option<u64> {
    let s: String = field
        .iter()
        .take_while(|&&b| b != 0 && b != b' ')
        .skip_while(|&&b| b == b' ')
        .map(|&b| b as char)
        .collect();
    if s.is_empty() {
        return Some(0);
    }
    u64::from_str_radix(s.trim(), 8).ok()
}

// ── webcal sync driver (P6) ─────────────────────────────────────────────────────

/// `Accept` sent for a `.ics` fetch — prefer calendar, tolerate text.
const ICS_ACCEPT: &str = "text/calendar, text/plain;q=0.8, */*;q=0.1";

#[derive(Debug, Deserialize)]
struct SubscribeReq {
    url: String,
    #[serde(default)]
    name: Option<String>,
}

#[derive(Debug, Deserialize)]
struct RefreshReq {
    #[serde(rename = "calendarId")]
    calendar_id: String,
    url: String,
}

/// `POST /api/calendar/subscribe {url, name?}` — fetch the feed through the
/// SSRF-hardened fetcher and register the subscription (importing its contents).
async fn calendar_subscribe(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<SubscribeReq>,
) -> Response {
    let (session, engine) = match auth_engine(&state, &headers).await {
        Ok(v) => v,
        Err(resp) => return resp,
    };
    let ics = match fetch_ics(&state, &req.url).await {
        Ok(text) => text,
        Err(resp) => return resp,
    };
    let mut args = json!({ "url": req.url, "blob": ics });
    if let Some(name) = req.name.filter(|s| !s.is_empty()) {
        args["name"] = Value::String(name);
    }
    forward_pim(engine, &session.account_id, "Calendar/subscribe", args).await
}

/// `POST /api/calendar/refresh {calendarId, url}` — re-fetch the feed and re-import
/// the overlay's events.
async fn calendar_refresh(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<RefreshReq>,
) -> Response {
    let (session, engine) = match auth_engine(&state, &headers).await {
        Ok(v) => v,
        Err(resp) => return resp,
    };
    let ics = match fetch_ics(&state, &req.url).await {
        Ok(text) => text,
        Err(resp) => return resp,
    };
    let args = json!({ "calendarId": req.calendar_id, "blob": ics });
    forward_pim(
        engine,
        &session.account_id,
        "Calendar/refreshSubscription",
        args,
    )
    .await
}

/// Fetch a `.ics` feed through e6's SSRF-hardened fetcher, **over the deployment's
/// configured egress route** (26.20 t22-e14). `webcal://`/`webcals://` are normalized
/// to `https://` first (reqwest only speaks http/https); the fetched bytes are
/// decoded and checked by [`feed_text`] for the engine's parser. `Err` is the
/// response to send: a `502` for a failed fetch, a `422` from [`feed_text`].
///
/// # Why this takes `state`
/// The route is deployment-wide operator configuration read from the store, so this
/// needs a store handle — and **nothing else**. `state` supplies the store; no part
/// of the request reaches route selection, which is the invariant the egress design
/// rests on (see `image_proxy::active_route`). The subscription URL is passed to the
/// fetcher as a fetch target, exactly as before, and never as a route selector.
///
/// # Why this surface had to be wired, not just the image proxy
/// A subscription URL is attacker-influenceable in the same way a remote-image URL
/// is — which is why this module already refused to hand-roll a second, weaker
/// fetcher. Honouring the egress route for images and not here would give an
/// operator a control that is silently bypassed for calendar subscriptions, which is
/// worse than not shipping it: they would believe their egress is controlled. The
/// previous author's care in sharing the fetcher would have been quietly undone by
/// wiring only the sibling.
///
/// Fail-closed comes with it: if a route is configured and its tunnel cannot be
/// established, this **fails** rather than fetching directly. Every error string is
/// `fetch_url_hardened`'s unchanged, so the `502` bodies below are what they were.
async fn fetch_ics(state: &AppState, url: &str) -> Result<String, Response> {
    let fetch_url = normalize_webcal(url);
    let bytes = crate::image_proxy::fetch_url_hardened_routed(state, &fetch_url, ICS_ACCEPT)
        .await
        .map_err(|e| upstream(&e))?;
    feed_text(&bytes)
}

/// The `code` of the `422` that refuses a holiday pack with more than one
/// location. The web client maps it to its own message (`calendar.ftl`).
const HOL_MULTIPLE_LOCATIONS: &str = "holMultipleLocations";

/// A fetched feed body as the text the engine parses, or the `422` refusing it.
///
/// Decoded by [`decode_feed_bytes`]. A text the engine would read as an Outlook
/// `.hol` pack with more than one location is refused: the engine imports every
/// section of the text it is sent (`mw_ics::parse_hol`), Outlook's own
/// OUTLOOK.HOL has over a hundred, and a URL gives the user no place to choose.
/// The file import asks which locations to import (`HolLocationPicker`, the web
/// calendar module), so the refusal tells the user to use that instead.
fn feed_text(bytes: &[u8]) -> Result<String, Response> {
    let text = decode_feed_bytes(bytes);
    let locations = hol_location_count(&text);
    if locations > 1 {
        return Err((
            StatusCode::UNPROCESSABLE_ENTITY,
            Json(json!({
                "error": format!(
                    "the holiday file lists {locations} locations; import the file and pick the locations"
                ),
                "code": HOL_MULTIPLE_LOCATIONS,
                "locations": locations,
            })),
        )
            .into_response());
    }
    Ok(text)
}

/// Decode a feed body by its byte order mark, the rule the web client applies to
/// a picked calendar file (`decodeCalendarBytes`, `modules/calendar/decode.ts`):
/// `FF FE` is UTF-16LE and `FE FF` UTF-16BE (Outlook writes `.hol` packs as
/// UTF-16LE with a mark); anything else is UTF-8, as before, with a UTF-8 mark
/// dropped. Nothing is guessed from the content, so UTF-16 without a mark is
/// read as UTF-8 and the engine refuses what that produces. Bytes that are not
/// valid in the chosen encoding, and a trailing odd byte of UTF-16, become
/// U+FFFD.
fn decode_feed_bytes(bytes: &[u8]) -> String {
    fn utf16(rest: &[u8], unit: fn([u8; 2]) -> u16) -> String {
        let units = rest.chunks(2).map(|pair| match pair {
            [a, b] => unit([*a, *b]),
            // An odd byte left at the end is no code unit; a lone surrogate
            // decodes to U+FFFD, as the web client's decoder does.
            _ => 0xD800,
        });
        char::decode_utf16(units)
            .map(|c| c.unwrap_or(char::REPLACEMENT_CHARACTER))
            .collect()
    }
    match bytes {
        [0xFF, 0xFE, rest @ ..] => utf16(rest, u16::from_le_bytes),
        [0xFE, 0xFF, rest @ ..] => utf16(rest, u16::from_be_bytes),
        [0xEF, 0xBB, 0xBF, rest @ ..] => String::from_utf8_lossy(rest).into_owned(),
        _ => String::from_utf8_lossy(bytes).into_owned(),
    }
}

/// How many locations the engine would import from `text` as a `.hol` pack:
/// its section header lines, by the engine's own rule (`is_section_header`,
/// `mw_ics::hol`): a line that, trimmed, opens with `[`, has a `]` after it and
/// a non-empty name between the two. A text holding `BEGIN:VCALENDAR` is read
/// as iCalendar, never as a pack (`parse_calendar_blob`, mw-engine
/// `pim/events.rs`), and counts none.
fn hol_location_count(text: &str) -> usize {
    if text.contains("BEGIN:VCALENDAR") {
        return 0;
    }
    text.lines()
        .filter(|line| {
            line.trim()
                .strip_prefix('[')
                .and_then(|rest| rest.split_once(']'))
                .is_some_and(|(name, _)| !name.trim().is_empty())
        })
        .count()
}

/// `webcal://` / `webcals://` → `https://` (both are HTTPS iCalendar feeds); an
/// `http(s)` URL is left as-is (the SSRF gate re-checks the scheme).
fn normalize_webcal(url: &str) -> String {
    if let Some(rest) = url.strip_prefix("webcals://") {
        format!("https://{rest}")
    } else if let Some(rest) = url.strip_prefix("webcal://") {
        format!("https://{rest}")
    } else {
        url.to_string()
    }
}

/// Forward a single PIM method to the engine and surface its result / error.
async fn forward_pim(
    engine: &mw_engine::Engine,
    account: &str,
    method: &str,
    args: Value,
) -> Response {
    let request = json!({ "methodCalls": [[method, args, "cal0"]] });
    let resp = engine.handle_jmap(account, &request).await;
    let call = resp
        .get("methodResponses")
        .and_then(Value::as_array)
        .and_then(|r| r.first())
        .and_then(|c| c.as_array())
        .and_then(|c| c.get(1))
        .cloned()
        .unwrap_or_else(|| json!({}));
    // A method-level error object carries a `type`; surface it as a 502.
    if let Some(err) = call.get("type").and_then(Value::as_str) {
        return upstream(&format!("{method} failed: {err}"));
    }
    Json(call).into_response()
}

// ── small shared helpers ────────────────────────────────────────────────────────

/// Authenticate and require engine mode, returning both.
async fn auth_engine<'a>(
    state: &'a AppState,
    headers: &HeaderMap,
) -> Result<(mw_store::Session, &'a mw_engine::Engine), Response> {
    let session = crate::user_router::feature_session(state, headers, "calendar").await?;
    let Some(engine) = &state.engine else {
        return Err((
            StatusCode::NOT_IMPLEMENTED,
            Json(json!({ "error": "requires engine mode" })),
        )
            .into_response());
    };
    Ok((session, engine))
}

/// The JSON `413` for an import body over [`MAX_MESSAGE_BYTES`].
fn import_too_large() -> Response {
    payload_too_large(MESSAGE_LIMIT_NAME, MAX_MESSAGE_BYTES)
}

fn bad_request(msg: &str) -> Response {
    (StatusCode::BAD_REQUEST, Json(json!({ "error": msg }))).into_response()
}

fn upstream(msg: &str) -> Response {
    tracing::warn!("import/webcal upstream: {msg}");
    (StatusCode::BAD_GATEWAY, Json(json!({ "error": msg }))).into_response()
}

#[cfg(test)]
mod tests {

    #[tokio::test]
    async fn exhausted_import_capacity_refuses_before_body_extraction() {
        use tokio::io::{AsyncBufReadExt, AsyncWriteExt};
        let capacity = std::sync::Arc::new(tokio::sync::Semaphore::new(2));
        let _first = capacity.clone().acquire_owned().await.unwrap();
        let _second = capacity.clone().acquire_owned().await.unwrap();
        let app = axum::Router::new()
            .route(
                "/",
                axum::routing::post(|_: axum::body::Bytes| async { "unexpected" }),
            )
            .layer(axum::middleware::from_fn(move |request, next| {
                let capacity = capacity.clone();
                async move { super::import_admission(&capacity, request, next).await }
            }));
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let address = listener.local_addr().unwrap();
        let server = tokio::spawn(async move { axum::serve(listener, app).await.unwrap() });
        let mut connection = tokio::net::TcpStream::connect(address).await.unwrap();
        // Deliberately send no body; any attempt to extract it would hang.
        // `Expect: 100-continue` asks for the answer before the body (t55:
        // without it the refusal first drains what the client sends, see
        // import_body_limit_tests).
        connection
            .write_all(b"POST / HTTP/1.1\r\nHost: localhost\r\nContent-Length: 1000000\r\nExpect: 100-continue\r\n\r\n")
            .await
            .unwrap();
        let mut reader = tokio::io::BufReader::new(connection);
        let mut status = String::new();
        tokio::time::timeout(
            std::time::Duration::from_secs(2),
            reader.read_line(&mut status),
        )
        .await
        .unwrap()
        .unwrap();
        assert!(status.contains("429"), "{status}");
        server.abort();
    }
    #[test]
    fn import_target_accepts_documented_name_and_legacy_alias_without_ambiguity() {
        for name in ["mailboxId", "mailbox_id"] {
            let query: super::ImportQuery =
                serde_json::from_value(serde_json::json!({name:"chosen"})).unwrap();
            assert_eq!(query.mailbox_id.as_deref(), Some("chosen"));
        }
        assert!(
            serde_json::from_value::<super::ImportQuery>(
                serde_json::json!({"mailboxId":"a","mailbox_id":"b"})
            )
            .is_err()
        );
        assert!(
            serde_json::from_value::<super::ImportQuery>(serde_json::json!({"mailbox":"typo"}))
                .is_err()
        );
    }
    use super::*;

    #[tokio::test]
    async fn import_target_resolution_refuses_foreign_and_virtual_ids_before_upload() {
        let store = mw_store::Store::open_in_memory(mw_store::ServerKey::generate())
            .await
            .unwrap();
        let mut accounts = Vec::new();
        for user in ["actor@example.org", "victim@example.org"] {
            accounts.push(
                store
                    .create_account(
                        &mw_store::NewAccount {
                            kind: mw_store::AccountKind::Imap,
                            host: "mail.example.org",
                            port: 993,
                            tls: "implicit",
                            username: user,
                            sync_policy_json: "{}",
                        },
                        &mw_store::Credentials {
                            username: user.into(),
                            password: "fixture".into(),
                        },
                    )
                    .await
                    .unwrap(),
            );
        }
        let mut boxes = Vec::new();
        for account in &accounts {
            boxes.push(
                store
                    .upsert_mailbox(&mw_store::MailboxUpsert {
                        account_id: account,
                        name: "INBOX",
                        role: Some("inbox"),
                        uidvalidity: 1,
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
        let engine = mw_engine::Engine::new(store);
        assert_eq!(
            resolve_target_mailbox(&engine, &accounts[0], Some(&boxes[0]))
                .await
                .unwrap(),
            Some(boxes[0].clone())
        );
        assert_eq!(
            resolve_target_mailbox(&engine, &accounts[0], None)
                .await
                .unwrap(),
            Some(boxes[0].clone())
        );
        for foreign in [boxes[1].as_str(), "nonexistent", "saved-search:untrusted"] {
            assert_eq!(
                resolve_target_mailbox(&engine, &accounts[0], Some(foreign))
                    .await
                    .unwrap(),
                None
            );
        }
    }

    /// Build a minimal ustar archive of the given `(name, body)` files.
    fn make_tar(files: &[(&str, &[u8])]) -> Vec<u8> {
        let mut out = Vec::new();
        for (name, body) in files {
            let mut header = [0u8; 512];
            let nb = name.as_bytes();
            header[..nb.len()].copy_from_slice(nb);
            // size octal at 124..136 (11 digits + NUL).
            let size = format!("{:011o}\0", body.len());
            header[124..124 + size.len()].copy_from_slice(size.as_bytes());
            header[156] = b'0'; // regular file
            out.extend_from_slice(&header);
            out.extend_from_slice(body);
            let pad = (512 - (body.len() % 512)) % 512;
            out.extend(std::iter::repeat_n(0u8, pad));
        }
        out.extend([0u8; 1024]); // two zero blocks terminate the archive
        out
    }

    #[test]
    fn maildir_tar_extracts_cur_and_new() {
        let tar = make_tar(&[
            ("maildir/cur/1.msg", b"From: a@x\r\n\r\nhi cur"),
            ("maildir/new/2.msg", b"From: b@x\r\n\r\nhi new"),
            ("maildir/tmp/3.msg", b"From: c@x\r\n\r\nhi tmp"),
            ("maildir/", b""),
        ]);
        let msgs = maildir_tar_messages(&tar).expect("parse tar");
        assert_eq!(msgs.len(), 2, "only cur/ and new/ files import");
        assert!(msgs.iter().any(|m| m.ends_with(b"hi cur")));
        assert!(msgs.iter().any(|m| m.ends_with(b"hi new")));
    }

    #[test]
    fn maildir_tar_falls_back_to_all_regular_files() {
        let tar = make_tar(&[("dump/msg1", b"one"), ("dump/msg2", b"two")]);
        let msgs = maildir_tar_messages(&tar).expect("parse tar");
        assert_eq!(msgs.len(), 2);
    }

    #[test]
    fn truncated_tar_is_rejected_not_panicked() {
        let body = vec![b'x'; 1000];
        let mut tar = make_tar(&[("maildir/cur/1", &body)]);
        tar.truncate(600); // header (512) present but the 1000-byte body is cut off
        assert!(maildir_tar_messages(&tar).is_err());
    }

    /// t55: the tar is read as it arrives: any cut into pieces gives the same
    /// entries, and only the entry being read is held.
    #[test]
    fn the_incremental_tar_reader_gives_the_same_entries_for_any_piece_size() {
        let entries: Vec<(String, Vec<u8>)> = (0..12)
            .map(|i| {
                (
                    format!("maildir/cur/{i}.msg"),
                    vec![b'a' + i as u8; 300 + i * 517],
                )
            })
            .collect();
        let refs: Vec<(&str, &[u8])> = entries
            .iter()
            .map(|(n, b)| (n.as_str(), b.as_slice()))
            .collect();
        let tar = make_tar(&refs);
        for piece in [1usize, 7, 511, 512, 513, 4096, tar.len()] {
            let mut t = TarSplitter::new();
            let mut got = Vec::new();
            let mut held = 0;
            for chunk in tar.chunks(piece) {
                got.extend(t.push(chunk).unwrap());
                held = held.max(t.buf.len());
            }
            t.finish().unwrap();
            assert_eq!(got, entries, "piece size {piece}");
            assert!(
                held < 300 + 11 * 517 + 512 + piece,
                "held {held} bytes at piece size {piece}"
            );
        }
        let mut t = TarSplitter::new();
        let _ = t.push(&tar[..512 + 100]).unwrap();
        assert!(t.finish().is_err(), "a tar cut inside an entry is refused");
    }

    #[test]
    fn tar_octal_parses_and_defaults() {
        assert_eq!(tar_octal(b"00000000012\0"), Some(10));
        assert_eq!(tar_octal(b"          \0"), Some(0));
        assert_eq!(tar_octal(b"\0\0\0\0"), Some(0));
    }

    #[test]
    fn webcal_normalizes_to_https() {
        assert_eq!(normalize_webcal("webcal://h/c.ics"), "https://h/c.ics");
        assert_eq!(normalize_webcal("webcals://h/c.ics"), "https://h/c.ics");
        assert_eq!(normalize_webcal("https://h/c.ics"), "https://h/c.ics");
    }

    // ── request-size limits (t20 B7) ────────────────────────────────────────────
    //
    // Driven through a REAL `build_app` router over a real socket, because the
    // thing under test is a router *layer*: a limit asserted on the constant
    // alone would still pass with the layer deleted, which is exactly the bug
    // this closes. Proxy mode is enough — the size verdict is reached in the
    // extractor, before the handler needs an engine.

    /// axum's implicit `DefaultBodyLimit`. Not imported from axum (it is not
    /// public API); pinned here as the number that made the module's own
    /// constants unreachable.
    const AXUM_DEFAULT_BODY_LIMIT: usize = 2 * 1024 * 1024;

    const IMPORT_PATHS: [&str; 3] = ["/api/import/mbox", "/api/import/eml", "/api/import/maildir"];

    /// A temp dir unique per call AND per process — a pid-only or name-only path
    /// collides between concurrently running test binaries sharing `target/`.
    fn unique_dir(tag: &str) -> std::path::PathBuf {
        use std::sync::atomic::{AtomicU64, Ordering};
        static SEQ: AtomicU64 = AtomicU64::new(0);
        let nanos = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .expect("clock after epoch")
            .as_nanos();
        let dir = std::env::temp_dir().join(format!(
            "mw-t20e5-{tag}-{}-{nanos}-{}",
            std::process::id(),
            SEQ.fetch_add(1, Ordering::Relaxed)
        ));
        std::fs::create_dir_all(&dir).expect("create temp dir");
        dir
    }

    /// Boot the real app on an ephemeral port and return its base URL.
    async fn spawn_app(tag: &str) -> String {
        let dir = unique_dir(tag);
        let config = crate::AppConfig {
            db_path: dir.join("mw.db").to_string_lossy().into_owned(),
            server_key_hex: None,
            web_dir: None,
            cookie_secure: false,
            mode: crate::ServerMode::Proxy,
            hardening: crate::HardeningConfig::default(),
            security: crate::SecurityConfig::default(),
        };
        let app = crate::build_app(config).await.expect("build_app");
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0")
            .await
            .expect("bind ephemeral port");
        let addr = listener.local_addr().expect("local addr");
        tokio::spawn(async move {
            let _ = axum::serve(listener, app).await;
        });
        format!("http://{addr}")
    }

    async fn post_bytes(base: &str, path: &str, body: Vec<u8>) -> reqwest::Response {
        reqwest::Client::builder()
            .no_proxy()
            .build()
            .expect("reqwest client builds")
            .post(format!("{base}{path}"))
            .header("content-type", "application/octet-stream")
            .body(body)
            .send()
            .await
            .expect("request completed")
    }

    /// A body over axum's implicit 2 MB default but under the module's own cap is
    /// accepted for reading on every import route — it reaches the handler and
    /// fails on *authentication*, not on size. Before the explicit per-route
    /// limit this was refused outright, no matter how the fronting proxy was
    /// configured — and refused mid-upload, so the client saw an aborted
    /// connection rather than a status it could report.
    #[tokio::test]
    async fn import_reads_a_body_over_the_implicit_axum_default() {
        let base = spawn_app("over-default").await;
        let payload = vec![b'x'; 3 * 1024 * 1024];
        assert!(payload.len() > AXUM_DEFAULT_BODY_LIMIT && payload.len() < MAX_MESSAGE_BYTES);
        // A well-formed tar so the maildir route also gets as far as the auth
        // check rather than stopping at "malformed archive".
        let tar = make_tar(&[("maildir/cur/1.msg", &payload)]);

        for path in IMPORT_PATHS {
            let body = if path.ends_with("maildir") {
                tar.clone()
            } else {
                payload.clone()
            };
            let sent = body.len();
            let resp = post_bytes(&base, path, body).await;
            assert_eq!(
                resp.status(),
                reqwest::StatusCode::UNAUTHORIZED,
                "{path} should have read {sent} bytes and stopped at auth, got {}",
                resp.status()
            );
        }
    }

    /// A 60 MB import — the size the 2 MB default made impossible — still reaches
    /// the handler.
    #[tokio::test]
    async fn import_reads_a_sixty_megabyte_body() {
        let base = spawn_app("sixty-mb").await;
        let resp = post_bytes(&base, "/api/import/eml", vec![b'x'; 60 * 1024 * 1024]).await;
        assert_eq!(resp.status(), reqwest::StatusCode::UNAUTHORIZED);
    }

    /// One byte past the module's own cap is refused on every import route, with
    /// the crate-shared JSON `413` — the same body `/jmap/upload` and the blob
    /// download path answer with, which is what lets a client tell an app refusal
    /// from a fronting proxy's HTML error page.
    #[tokio::test]
    async fn import_refuses_a_body_over_max_message_bytes() {
        let base = spawn_app("too-large").await;
        for path in IMPORT_PATHS {
            let resp = post_bytes(&base, path, vec![b'x'; MAX_MESSAGE_BYTES + 1]).await;
            assert_eq!(
                resp.status(),
                reqwest::StatusCode::PAYLOAD_TOO_LARGE,
                "{path} accepted a body over the limit"
            );
            let body: Value = resp.json().await.expect("413 carries a JSON body");
            assert_eq!(body["error"], "payload too large", "{path}");
            assert_eq!(body["limit"], MESSAGE_LIMIT_NAME, "{path}");
            assert_eq!(body["maxBytes"], MAX_MESSAGE_BYTES, "{path}");
        }
    }

    /// Pin the advertised limit. `/api/import/formats` reports this constant and
    /// the route layer is built from it, so the number a client is told is the
    /// number it will be held to.
    #[test]
    fn message_limit_is_pinned_at_64_mib() {
        assert_eq!(MAX_MESSAGE_BYTES, 64 * 1024 * 1024);
        const { assert!(MAX_MESSAGE_BYTES > AXUM_DEFAULT_BODY_LIMIT) };
    }
}

/// What a fetched feed body becomes before the engine sees it (t31-e11): the
/// decode by byte order mark and the refusal of a pack with more than one
/// location. The fetch itself is not driven here — the hardened fetcher refuses
/// loopback, which is all a test can serve from — so each case starts from the
/// bytes `fetch_url_hardened_routed` would return and runs the rest of the
/// subscribe path: [`feed_text`], then [`forward_pim`] into a real engine.
///
/// The UTF-16 bytes are made by `utf16` below, code unit by code unit, from the
/// text; nothing here goes through the code under test to build an expected
/// value.
#[cfg(test)]
mod feed_tests {
    use super::*;
    use async_trait::async_trait;
    use mw_engine::Engine;
    use mw_engine::account::{AccountRuntime, MailSubmitter};
    use mw_engine::backend::{
        AccountBackend, BackendCaps, ChangeSink, EngineError, Flag, MailboxDelta, MessageRef,
        MoveOutcome, RawMailbox, RawMailboxRef, RawMessage, Result, SyncCursor, WatchHandle,
    };
    use mw_store::{Credentials, NewAccount, ServerKey, Store};
    use std::sync::Arc;

    /// Two events, with a character outside ASCII in one summary.
    const ICS: &str = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//t31-e11//EN\r\n\
        BEGIN:VEVENT\r\nUID:a@t31-e11\r\nDTSTART;VALUE=DATE:20260101\r\nSUMMARY:Ano Novo\r\nEND:VEVENT\r\n\
        BEGIN:VEVENT\r\nUID:b@t31-e11\r\nDTSTART;VALUE=DATE:20260701\r\nSUMMARY:Dia da Região\r\nEND:VEVENT\r\n\
        END:VCALENDAR\r\n";
    /// An Outlook pack with one location, in OUTLOOK.HOL's layout.
    const ONE_LOCATION: &str = "[Portugal] 2\r\nAno Novo,2026/1/1\r\nDia da Região,2026/7/1\r\n";
    /// The same with a second location.
    const TWO_LOCATIONS: &str = "[Portugal] 2\r\nAno Novo,2026/1/1\r\nDia da Região,2026/7/1\r\n\
        [Spain] 1\r\nAño Nuevo,2026/1/1\r\n";

    /// `text` in UTF-16 with its byte order mark.
    fn utf16(text: &str, little_endian: bool) -> Vec<u8> {
        let mut out = if little_endian {
            vec![0xFF, 0xFE]
        } else {
            vec![0xFE, 0xFF]
        };
        for unit in text.encode_utf16() {
            let pair = if little_endian {
                unit.to_le_bytes()
            } else {
                unit.to_be_bytes()
            };
            out.extend_from_slice(&pair);
        }
        out
    }

    /// `Calendar/subscribe` never reaches the account backend; every method is
    /// a no-op or `Unsupported`.
    struct NoopBackend;

    #[async_trait]
    impl AccountBackend for NoopBackend {
        async fn capabilities(&self) -> Result<BackendCaps> {
            Ok(BackendCaps::default())
        }
        async fn list_mailboxes(&self) -> Result<Vec<RawMailbox>> {
            Ok(Vec::new())
        }
        async fn sync_mailbox(&self, _: &RawMailboxRef, _: &SyncCursor) -> Result<MailboxDelta> {
            Err(EngineError::Unsupported("noop backend".into()))
        }
        async fn fetch_raw(&self, _: &[MessageRef]) -> Result<Vec<RawMessage>> {
            Ok(Vec::new())
        }
        async fn store_flags(&self, _: &[MessageRef], _: &[Flag], _: &[Flag]) -> Result<()> {
            Ok(())
        }
        async fn move_messages(&self, _: &[MessageRef], _: &RawMailboxRef) -> Result<MoveOutcome> {
            Err(EngineError::Unsupported("noop backend".into()))
        }
        async fn append(&self, _: &RawMailboxRef, _: &[u8], _: &[Flag]) -> Result<MessageRef> {
            Err(EngineError::Unsupported("noop backend".into()))
        }
        async fn watch(&self, _: ChangeSink) -> Result<WatchHandle> {
            Err(EngineError::Unsupported("noop backend".into()))
        }
    }

    struct NoSubmitter;

    #[async_trait]
    impl MailSubmitter for NoSubmitter {
        async fn submit(&self, _: mw_smtp::Outgoing) -> Result<mw_smtp::SubmissionResult> {
            Err(EngineError::Unsupported("no submitter".into()))
        }
    }

    async fn engine_with_account() -> (Engine, String) {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let account_id = store
            .create_account(
                &NewAccount {
                    kind: mw_store::AccountKind::Imap,
                    host: "mail.example.test",
                    port: 993,
                    tls: "implicit",
                    username: "alice@example.test",
                    sync_policy_json: "{}",
                },
                &Credentials {
                    username: "alice@example.test".into(),
                    password: "pw".into(),
                },
            )
            .await
            .unwrap();
        let engine = Engine::new(store);
        engine.register_backend(
            account_id.clone(),
            AccountRuntime::new(
                Arc::new(NoopBackend),
                Arc::new(NoSubmitter),
                "alice@example.test",
            ),
        );
        (engine, account_id)
    }

    /// Run the subscribe path from the fetched `bytes` on: [`feed_text`], then
    /// `Calendar/subscribe` through [`forward_pim`], as [`calendar_subscribe`]
    /// does. Returns the status and the JSON body.
    async fn subscribe_from_bytes(bytes: &[u8]) -> (StatusCode, Value) {
        let (engine, account) = engine_with_account().await;
        let resp = match feed_text(bytes) {
            Ok(ics) => {
                let args = json!({ "url": "https://feeds.example.test/f.ics", "blob": ics });
                forward_pim(&engine, &account, "Calendar/subscribe", args).await
            }
            Err(resp) => resp,
        };
        let status = resp.status();
        let body = axum::body::to_bytes(resp.into_body(), usize::MAX)
            .await
            .unwrap();
        (status, serde_json::from_slice(&body).unwrap())
    }

    #[test]
    fn utf16_is_decoded_by_its_byte_order_mark() {
        let le = utf16(ICS, true);
        assert_eq!(&le[..4], &[0xFF, 0xFE, b'B', 0x00]);
        assert_eq!(decode_feed_bytes(&le), ICS);
        let be = utf16(ICS, false);
        assert_eq!(&be[..4], &[0xFE, 0xFF, 0x00, b'B']);
        assert_eq!(decode_feed_bytes(&be), ICS);
    }

    #[test]
    fn utf8_is_read_as_before_and_its_mark_is_dropped() {
        assert_eq!(decode_feed_bytes(ICS.as_bytes()), ICS);
        let mut marked = vec![0xEF, 0xBB, 0xBF];
        marked.extend_from_slice(ICS.as_bytes());
        assert_eq!(decode_feed_bytes(&marked), ICS);
        // Without a mark nothing is guessed: invalid UTF-8 becomes U+FFFD.
        assert_eq!(decode_feed_bytes(b"a\xFFb"), "a\u{FFFD}b");
    }

    #[test]
    fn a_trailing_odd_byte_of_utf16_becomes_a_replacement_character() {
        let mut bytes = utf16("ab", true);
        bytes.push(b'c');
        assert_eq!(decode_feed_bytes(&bytes), "ab\u{FFFD}");
    }

    #[test]
    fn locations_are_counted_by_the_engines_section_rule() {
        assert_eq!(hol_location_count(ONE_LOCATION), 1);
        assert_eq!(hol_location_count(TWO_LOCATIONS), 2);
        // Indented headers count; an empty name and a line without `]` do not.
        assert_eq!(hol_location_count("  [A] 1\n[] 1\n[B 1\n[C]\n"), 2);
        // A text holding BEGIN:VCALENDAR is iCalendar to the engine, so a
        // bracketed line inside it is not a location.
        let ics_with_brackets = format!("[x] 1\r\n[y] 1\r\n{ICS}");
        assert_eq!(hol_location_count(&ics_with_brackets), 0);
    }

    #[tokio::test]
    async fn a_utf16_ics_feed_is_subscribed_with_its_events() {
        for little_endian in [true, false] {
            let (status, body) = subscribe_from_bytes(&utf16(ICS, little_endian)).await;
            assert_eq!(status, StatusCode::OK, "{body}");
            assert_eq!(body["imported"], 2, "{body}");
        }
    }

    #[tokio::test]
    async fn a_utf16_pack_with_one_location_is_subscribed_with_its_holidays() {
        let (status, body) = subscribe_from_bytes(&utf16(ONE_LOCATION, true)).await;
        assert_eq!(status, StatusCode::OK, "{body}");
        assert_eq!(body["imported"], 2, "{body}");
    }

    #[tokio::test]
    async fn a_pack_with_more_than_one_location_is_refused() {
        for bytes in [
            TWO_LOCATIONS.as_bytes().to_vec(),
            utf16(TWO_LOCATIONS, true),
        ] {
            let (status, body) = subscribe_from_bytes(&bytes).await;
            assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY, "{body}");
            assert_eq!(body["code"], HOL_MULTIPLE_LOCATIONS, "{body}");
            assert_eq!(body["locations"], 2, "{body}");
        }
    }
}

#[cfg(test)]
#[path = "import_body_limit_tests.rs"]
mod import_body_limit_tests;
