//! t98: the one route guard behind feature profiles.
//!
//! Every gated feature of [`crate::features::CATALOGUE`] is refused here, by
//! the server, when the subject's profile chain turns it off — the web client
//! hiding it is only presentation. One middleware layer in front of every user
//! route ([`guard`]) does three kinds of check:
//!
//! * **REST prefixes** ([`REST`]): a path (and method set) belongs to a
//!   feature, e.g. `/api/masked/**` to `masked`, writes under
//!   `/api/account/signatures` to `compose.signatures`;
//! * **user setting writes**: `PUT /api/settings/<key>` of a key a feature owns
//!   (`reader.zoom` → `reading.zoom`, `shortcuts.*` → `shortcuts`, ...);
//! * **JMAP method rules** ([`jmap_features`]) on `POST /jmap/api`, before any
//!   method of the batch runs: `CryptoKey/*` → `keys`, a submission with
//!   `sendAt` → `compose.scheduled_send`, an HTML body → `compose.rich_text`,
//!   a non-system keyword → `labels`, `snoozedUntil` → `snooze`, field
//!   operators in a search text → `search.operators`, ...
//!
//! plus three subject-wide checks: native app sessions (`apps.native`), the
//! account's mail protocol (`access.protocols`), and the limits
//! (`limit.linked_mailboxes` on link, `limit.attachment_bytes` and, in engine
//! mode, `limit.storage_bytes` on upload, `limit.recipients_per_message` on
//! JMAP writes, `limit.send_per_hour`/`limit.send_per_day` on
//! `EmailSubmission/set` creates; see [`SendLedger`]).
//!
//! A refusal is `403 {"code":"feature_disabled","feature":<id>,"key":<key>}`
//! (a limit: `409`/`413 {"code":"limit_exceeded","limit":<key>,"max":<n>}`).
//! An unauthenticated request passes through so the handler answers it as
//! before (401). Values are resolved by [`crate::features::resolve_features`]'s
//! chain. Presence memos validate the shared revision on every new request, so
//! profile changes apply to the next request, including WebSocket actions.
//!
//! Features checked inside their handlers already (import, export, Nextcloud,
//! Assist, UI plugins, packages, push, the PIM families in
//! [`crate::feature_jmap`]) are not repeated here.

#[path = "feature_auth_boundary.rs"]
mod auth_boundary;
#[path = "native_metadata_admission.rs"]
pub(crate) mod native_metadata_admission;
use crate::{AppState, settings_registry as registry, settings_routes::UserSubject};
pub(crate) use auth_boundary::{
    BoundaryError, DeferredJmapFeatures, authenticate_deferred, restart_observer,
};
#[cfg(test)]
pub(crate) use auth_boundary::{pause_during_final_auth, record_auth as record_test_auth};
use axum::{
    body::Body,
    extract::{Request, State},
    http::{HeaderMap, Method, StatusCode},
    middleware::Next,
    response::{IntoResponse, Response},
};
pub(crate) use native_metadata_admission::try_dispatch as try_composite_metadata;
use serde_json::{Value, json};
use std::collections::BTreeSet;

/// Which methods of a prefix are gated.
#[derive(Clone, Copy)]
enum Methods {
    All,
    /// POST, PUT, PATCH, DELETE: reading what exists stays possible.
    Writes,
    Only(&'static [Method]),
}

struct RestGate {
    prefix: &'static str,
    methods: Methods,
    feature: &'static str,
}

const fn gate(prefix: &'static str, methods: Methods, feature: &'static str) -> RestGate {
    RestGate {
        prefix,
        methods,
        feature,
    }
}

const POST: &[Method] = &[Method::POST];
const PUT: &[Method] = &[Method::PUT];

/// The REST entry points of the gated features (see the module docs).
static REST: &[RestGate] = &[
    gate("/api/track/open", Methods::Writes, "compose.open_tracking"),
    gate(
        "/api/nextcloud/share-link",
        Methods::All,
        "compose.share_links",
    ),
    gate(
        "/api/account/signatures",
        Methods::Writes,
        "compose.signatures",
    ),
    gate(
        "/api/account/identities",
        Methods::Writes,
        "compose.identities",
    ),
    gate("/api/image-proxy", Methods::All, "privacy.remote_images"),
    gate(
        "/api/rc/batch",
        Methods::Only(POST),
        "privacy.remote_images",
    ),
    gate(
        "/api/remote-images/grant",
        Methods::Only(POST),
        "privacy.remote_images",
    ),
    gate(
        "/api/account/saved-searches",
        Methods::Writes,
        "search.saved",
    ),
    gate("/api/masked", Methods::All, "masked"),
    gate("/api/calendar/subscribe", Methods::All, "calendar"),
    gate("/api/calendar/refresh", Methods::All, "calendar"),
    gate("/api/directory", Methods::All, "directory"),
    gate("/api/keys", Methods::Only(POST), "api_keys"),
    gate("/oauth/consent", Methods::Only(POST), "oauth_apps"),
    gate("/oauth/decision", Methods::Only(POST), "oauth_apps"),
    gate(
        "/api/account/appearance/customization",
        Methods::Only(PUT),
        "customisation.code",
    ),
    gate(
        "/api/account/appearance",
        Methods::Only(PUT),
        "appearance.custom",
    ),
    gate("/api/analytics/events", Methods::Only(POST), "analytics"),
];

/// User setting keys a feature owns: `PUT /api/settings/<key>` is refused while
/// the feature is off (resetting with `DELETE` stays possible).
fn setting_feature(key: &str) -> Option<&'static str> {
    match key {
        "mail.openTracking" => Some("compose.open_tracking"),
        "mail.reader.allowOriginalHtml" => Some("reading.original_html"),
        "reader.zoom" => Some("reading.zoom"),
        "images.trustedHosts" | "images.blockedHosts" => Some("privacy.remote_images"),
        "links.trustedDomains" | "links.trustedSubdomains" | "links.trustedSenders" => {
            Some("privacy.trusted_links")
        }
        "mail.focusedInbox" => Some("views.focused"),
        k if k.starts_with("shortcuts.") => Some("shortcuts"),
        k if k.starts_with("appearance.") => Some("appearance.custom"),
        _ => None,
    }
}

fn method_matches(methods: Methods, method: &Method) -> bool {
    match methods {
        Methods::All => true,
        Methods::Writes => matches!(
            *method,
            Method::POST | Method::PUT | Method::PATCH | Method::DELETE
        ),
        Methods::Only(list) => list.contains(method),
    }
}

fn under(path: &str, prefix: &str) -> bool {
    path == prefix
        || path
            .strip_prefix(prefix)
            .is_some_and(|rest| rest.starts_with('/'))
}

/// The features a REST request needs (no JMAP, no subject-wide checks).
pub(crate) fn rest_features(method: &Method, path: &str) -> BTreeSet<&'static str> {
    let mut out = BTreeSet::new();
    // The longest prefix decides, so `/api/account/appearance/customization`
    // is not also `/api/account/appearance`.
    if let Some(g) = REST
        .iter()
        .filter(|g| under(path, g.prefix) && method_matches(g.methods, method))
        .max_by_key(|g| g.prefix.len())
    {
        out.insert(g.feature);
    }
    if *method == Method::PUT
        && let Some(key) = path.strip_prefix("/api/settings/")
        && let Some(feature) = setting_feature(&percent_decode(key))
    {
        out.insert(feature);
    }
    out
}

fn percent_decode(s: &str) -> String {
    let bytes = s.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%'
            && i + 2 < bytes.len()
            && let Ok(v) = u8::from_str_radix(&s[i + 1..i + 3], 16)
        {
            out.push(v);
            i += 3;
        } else {
            out.push(bytes[i]);
            i += 1;
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}

// ─── JMAP rules ──────────────────────────────────────────────────────────────

/// The search operators `mw-search` understands (`crates/mw-search/src/query.rs`
/// `is_operator`); `name:value` with one of these is an operator search.
const SEARCH_OPERATORS: &[&str] = &[
    "from",
    "to",
    "cc",
    "subject",
    "body",
    "text",
    "has",
    "filename",
    "before",
    "after",
    "in",
    "is",
    "larger",
    "smaller",
    "tag",
    "pinned",
    "mentions",
    "from-domain",
    "list",
    "supersedes",
];

fn has_operator(text: &str) -> bool {
    text.split(|character: char| character.is_whitespace() || matches!(character, '(' | ')'))
        .any(|token| {
            let token = token.trim_start_matches(['-', '(', '"']);
            token.split_once(':').is_some_and(|(name, value)| {
                !value.is_empty() && SEARCH_OPERATORS.contains(&name.to_ascii_lowercase().as_str())
            })
        })
}

/// Walk a JMAP filter (conditions and operators) for `f`.
fn any_condition(filter: &Value, f: &dyn Fn(&serde_json::Map<String, Value>) -> bool) -> bool {
    let Some(obj) = filter.as_object() else {
        return false;
    };
    if f(obj) {
        return true;
    }
    obj.get("conditions")
        .and_then(Value::as_array)
        .is_some_and(|list| list.iter().any(|c| any_condition(c, f)))
}

/// A user label is any keyword that is not a `$` system keyword.
fn is_label(keyword: &str) -> bool {
    !keyword.starts_with('$') && !keyword.is_empty()
}

fn values_of(args: &Value, field: &str) -> Vec<Value> {
    args.get(field)
        .and_then(Value::as_object)
        .map(|m| m.values().cloned().collect())
        .unwrap_or_default()
}

/// Both legacy engine `kind` and GUI DTO `type` action discriminators require
/// the feature. Neither field can hide a gated action named by the other.
fn has_rule_action(v: &Value, kinds: &[&str]) -> bool {
    match v {
        Value::Object(m) => {
            ["kind", "type"].iter().any(|field| {
                m.get(*field)
                    .and_then(Value::as_str)
                    .is_some_and(|k| kinds.contains(&k))
            }) || m.values().any(|x| has_rule_action(x, kinds))
        }
        Value::Array(a) => a.iter().any(|x| has_rule_action(x, kinds)),
        _ => false,
    }
}

/// The catalogue features a JMAP batch needs, beyond [`crate::feature_jmap`]'s
/// family gates. Clearing a snooze or follow-up, removing a label and sending a
/// scheduled message now (`sendAt: null`) stay possible with the feature off.
pub(crate) fn jmap_features(request: &Value) -> BTreeSet<&'static str> {
    let mut out = BTreeSet::new();
    for call in request
        .get("methodCalls")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
    {
        let Some(name) = call.get(0).and_then(Value::as_str) else {
            continue;
        };
        let args = call.get(1).cloned().unwrap_or(Value::Null);
        let (family, op) = name.split_once('/').unwrap_or((name, ""));
        match (family, op) {
            ("CryptoKey", _) => {
                out.insert("keys");
            }
            ("VacationResponse", _) => {
                out.insert("vacation");
            }
            ("MailRule", "set") => {
                if values_of(&args, "create")
                    .iter()
                    .chain(values_of(&args, "update").iter())
                    .any(|r| has_rule_action(r, &["forward", "forwardCopy"]))
                {
                    out.insert("rules.forward");
                }
            }
            ("EmailSubmission", "set") => {
                if values_of(&args, "create")
                    .iter()
                    .chain(values_of(&args, "update").iter())
                    .any(|s| s.get("sendAt").is_some_and(|v| !v.is_null()))
                {
                    out.insert("compose.scheduled_send");
                }
            }
            ("Email", "set") => {
                for create in values_of(&args, "create") {
                    if create
                        .get("htmlBody")
                        .and_then(Value::as_array)
                        .is_some_and(|parts| !parts.is_empty())
                    {
                        out.insert("compose.rich_text");
                    }
                    if create
                        .get("attachments")
                        .and_then(Value::as_array)
                        .is_some_and(|parts| {
                            parts.iter().any(|p| {
                                p.get("disposition").and_then(Value::as_str) != Some("inline")
                            })
                        })
                    {
                        out.insert("compose.attachments");
                    }
                    if create.get("mailwomanRequestReadReceipt") == Some(&Value::Bool(true)) {
                        out.insert("compose.read_receipts");
                    }
                    if create
                        .get("keywords")
                        .and_then(Value::as_object)
                        .is_some_and(|k| k.iter().any(|(k, v)| is_label(k) && v == &json!(true)))
                    {
                        out.insert("labels");
                    }
                }
                for patch in values_of(&args, "update") {
                    let Some(patch) = patch.as_object() else {
                        continue;
                    };
                    for (path, value) in patch {
                        if let Some(keyword) = path.strip_prefix("keywords/")
                            && is_label(keyword)
                            && value == &json!(true)
                        {
                            out.insert("labels");
                        }
                        if path == "keywords"
                            && value.as_object().is_some_and(|k| {
                                k.iter().any(|(k, v)| is_label(k) && v == &json!(true))
                            })
                        {
                            out.insert("labels");
                        }
                        if path == "snoozedUntil" && !value.is_null() {
                            out.insert("snooze");
                        }
                        if path == "followUpAt" && !value.is_null() {
                            out.insert("follow_up");
                        }
                    }
                }
            }
            ("Email", "query") | ("SearchSnippet", "get") => {
                let filter = args.get("filter").cloned().unwrap_or(Value::Null);
                if any_condition(&filter, &|c| {
                    c.get("inMailbox").and_then(Value::as_str)
                        == Some(mw_engine::query::EVENTS_VIEW_ID)
                }) {
                    out.insert("views.events");
                }
                if any_condition(&filter, &|c| {
                    ["text", "body", "subject", "from", "to"]
                        .iter()
                        .any(|f| c.get(*f).and_then(Value::as_str).is_some_and(has_operator))
                }) {
                    out.insert("search.operators");
                }
            }
            _ => {}
        }
    }
    out
}

/// The most recipients one message of a JMAP batch names: the `to`, `cc` and
/// `bcc` of an `Email/set` create, or an `EmailSubmission/set` envelope.
pub(crate) fn jmap_max_recipients(request: &Value) -> usize {
    let mut most = 0;
    for call in request
        .get("methodCalls")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
    {
        let name = call.get(0).and_then(Value::as_str).unwrap_or_default();
        let args = call.get(1).cloned().unwrap_or(Value::Null);
        match name {
            "Email/set" => {
                for c in values_of(&args, "create") {
                    let n: usize = ["to", "cc", "bcc"]
                        .iter()
                        .map(|f| c.get(*f).and_then(Value::as_array).map_or(0, Vec::len))
                        .sum();
                    most = most.max(n);
                }
            }
            "EmailSubmission/set" => {
                for s in values_of(&args, "create") {
                    let n = s
                        .pointer("/envelope/rcptTo")
                        .and_then(Value::as_array)
                        .map_or(0, Vec::len);
                    most = most.max(n);
                }
            }
            _ => {}
        }
    }
    most
}

/// Whether a JMAP batch sends: an `EmailSubmission/set` that creates a
/// submission, or updates one other than cancelling it. `mail.allowSend`
/// refuses exactly these; saving a draft (`Email/set`) is never one.
pub(crate) fn jmap_sends(request: &Value) -> bool {
    request
        .get("methodCalls")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .filter(|call| call.get(0).and_then(Value::as_str) == Some("EmailSubmission/set"))
        .any(|call| {
            let args = call.get(1).cloned().unwrap_or(Value::Null);
            !values_of(&args, "create").is_empty()
                || args.get("#create").is_some()
                || args.get("#update").is_some()
                || args
                    .get("update")
                    .and_then(Value::as_object)
                    .is_some_and(|updates| {
                        updates.values().any(|patch| {
                            patch.as_object().is_none_or(|map| {
                                map.len() != 1
                                    || map.get("undoStatus").and_then(Value::as_str)
                                        != Some("canceled")
                            })
                        })
                    })
        })
}

/// How many submissions a JMAP batch creates: the `create` entries of every
/// `EmailSubmission/set`. This is what `limit.send_per_hour` and
/// `limit.send_per_day` count (one per submission, not per recipient).
pub(crate) fn jmap_submission_creates(request: &Value) -> u64 {
    request
        .get("methodCalls")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .filter(|call| call.get(0).and_then(Value::as_str) == Some("EmailSubmission/set"))
        .map(|call| {
            call.get(1)
                .and_then(|args| args.get("create"))
                .and_then(Value::as_object)
                .map_or(0, |m| m.len() as u64)
        })
        .sum()
}

/// How many submissions a JMAP response says it created: the `created`
/// entries of every `EmailSubmission/set` response. `None` when the body is
/// not a JMAP response.
fn jmap_submissions_created(response: &Value) -> Option<u64> {
    let calls = response.get("methodResponses")?.as_array()?;
    Some(
        calls
            .iter()
            .filter(|call| call.get(0).and_then(Value::as_str) == Some("EmailSubmission/set"))
            .map(|call| {
                call.get(1)
                    .and_then(|args| args.get("created"))
                    .and_then(Value::as_object)
                    .map_or(0, |m| m.len() as u64)
            })
            .sum(),
    )
}

// ─── send limits ─────────────────────────────────────────────────────────────

/// One reservation in `usage_counter` (see [`mw_store::usage`]).
#[derive(Clone, Debug)]
struct Reservation {
    address: String,
    metric: &'static str,
    period: i64,
    amount: i64,
}

/// The send-limit reservations of one request. [`check`] reserves the batch's
/// submission creates against `limit.send_per_hour`/`limit.send_per_day`
/// before the handler runs (an atomic conditional upsert, so instances that
/// share the database never admit more than the limit together); after the
/// handler, [`settle`] gives back every reserved submission the response does
/// not report as created: all of them for a refused or failed request (any
/// non-2xx status), the uncreated ones of a JMAP response. Shared between the
/// guard and the deferred cookie-JMAP decision through [`Needs`].
#[derive(Default, Debug)]
pub(crate) struct SendLedger(std::sync::Mutex<Vec<Reservation>>);

impl SendLedger {
    fn push(&self, reservation: Reservation) {
        self.0
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
            .push(reservation);
    }
    fn take(&self) -> Vec<Reservation> {
        std::mem::take(
            &mut *self
                .0
                .lock()
                .unwrap_or_else(std::sync::PoisonError::into_inner),
        )
    }
}

async fn release(state: &AppState, reservations: &[Reservation], unused: impl Fn(i64) -> i64) {
    for r in reservations {
        let amount = unused(r.amount).min(r.amount);
        if amount > 0
            && let Err(error) = state
                .store
                .usage_release(&r.address, r.metric, r.period, amount)
                .await
        {
            tracing::warn!(%error, metric = r.metric, "could not release a send-limit reservation");
        }
    }
}

/// Seconds until the period of `metric` that holds `now` ends.
fn period_remaining(metric: &str, now: i64) -> i64 {
    let unit = if mw_store::usage::is_hourly(metric) {
        3600
    } else {
        86_400
    };
    unit - now.rem_euclid(unit)
}

type SendLimit = (&'static str, &'static str, Option<u64>);

/// Reserve `count` submissions against each send limit that is set (> 0).
/// Over a limit: nothing stays reserved and the answer is `429`.
async fn reserve_sends(
    state: &AppState,
    address: &str,
    domain: &str,
    count: u64,
    limits: [SendLimit; 2],
    ledger: &SendLedger,
) -> Result<(), Response> {
    let now = chrono::Utc::now().timestamp();
    let amount = i64::try_from(count).unwrap_or(i64::MAX);
    let mut taken = Vec::new();
    for (key, metric, max) in limits {
        let Some(max) = max else { continue };
        let period = mw_store::usage::period_of(metric, now);
        let limit = i64::try_from(max).unwrap_or(i64::MAX);
        match state
            .store
            .usage_reserve(address, domain, metric, period, amount, limit)
            .await
        {
            Ok(Some(_)) => taken.push(Reservation {
                address: address.to_string(),
                metric,
                period,
                amount,
            }),
            outcome => {
                release(state, &taken, |amount| amount).await;
                return Err(match outcome {
                    Ok(_) => {
                        let mut response = over_limit(StatusCode::TOO_MANY_REQUESTS, key, max);
                        response.headers_mut().insert(
                            axum::http::header::RETRY_AFTER,
                            period_remaining(metric, now).into(),
                        );
                        response
                    }
                    Err(_) => unavailable(),
                });
            }
        }
    }
    for reservation in taken {
        ledger.push(reservation);
    }
    Ok(())
}

/// After the handler: give back what the response shows was not sent (see
/// [`SendLedger`]). A 2xx response that is not readable JSON keeps the
/// reservation: the submission may have gone out.
async fn settle(
    state: &AppState,
    ledger: Option<std::sync::Arc<SendLedger>>,
    response: Response,
) -> Response {
    let Some(ledger) = ledger else {
        return response;
    };
    let reserved = ledger.take();
    if reserved.is_empty() {
        return response;
    }
    if !response.status().is_success() {
        release(state, &reserved, |amount| amount).await;
        return response;
    }
    if response
        .headers()
        .contains_key(axum::http::header::CONTENT_ENCODING)
    {
        return response;
    }
    let (parts, body) = response.into_parts();
    let bytes = match axum::body::to_bytes(body, usize::MAX).await {
        Ok(bytes) => bytes,
        Err(_) => {
            release(state, &reserved, |amount| amount).await;
            return StatusCode::BAD_GATEWAY.into_response();
        }
    };
    if let Some(created) = serde_json::from_slice::<Value>(&bytes)
        .ok()
        .as_ref()
        .and_then(jmap_submissions_created)
    {
        let created = i64::try_from(created).unwrap_or(i64::MAX);
        release(state, &reserved, |amount| amount.saturating_sub(created)).await;
    }
    Response::from_parts(parts, Body::from(bytes))
}

// ─── the middleware ──────────────────────────────────────────────────────────

/// A mail feature setting (`mail.allowSend`, `mail.allowDownload`) is off for the subject.
fn setting_off(key: &str) -> Response {
    (
        StatusCode::FORBIDDEN,
        [(axum::http::header::CACHE_CONTROL, "private, no-store")],
        axum::Json(json!({
            "code":"setting_disabled","key":key,
            "error":"this action is turned off for your account by the mail feature settings",
        })),
    )
        .into_response()
}

fn disabled(feature: &str, key: &str) -> Response {
    (
        StatusCode::FORBIDDEN,
        [(axum::http::header::CACHE_CONTROL, "private, no-store")],
        axum::Json(json!({
            "code":"feature_disabled","feature":feature,"key":key,
            "error":"this feature is turned off for your account by the administrator",
        })),
    )
        .into_response()
}

fn over_limit(status: StatusCode, key: &str, max: u64) -> Response {
    (
        status,
        [(axum::http::header::CACHE_CONTROL, "private, no-store")],
        axum::Json(json!({
            "code":"limit_exceeded","limit":key,"max":max,
            "error":"this exceeds a limit the administrator set for your account",
        })),
    )
        .into_response()
}

fn unavailable() -> Response {
    StatusCode::SERVICE_UNAVAILABLE.into_response()
}

/// Whether the request is a native app's (bearer session, not an API key).
fn native_bearer(headers: &axum::http::HeaderMap) -> bool {
    crate::push_relay::bearer_token(headers).is_some_and(|t| !t.starts_with("mwk_"))
}

/// The paths the subject-wide checks (native apps, protocols) cover: the
/// signed-in API. Public, admin and static paths are not.
fn subject_wide(path: &str) -> bool {
    (path.starts_with("/jmap/") || path.starts_with("/api/"))
        && !matches!(
            path,
            "/api/login" | "/api/logout" | "/api/public-config" | "/api/discover" | "/api/me"
        )
        && !path.starts_with("/api/login/")
        && !path.starts_with("/api/sso/")
        && !path.starts_with("/api/signin/")
}

/// Where the account's mail protocol is checked: the JMAP session and API (all
/// mail goes through them; blob ids come from them) and the REST API.
fn protocol_path(path: &str) -> bool {
    matches!(path, "/jmap/session" | "/jmap/api" | "/api/mail/status")
        || path.starts_with("/api/v1/")
}

/// The checks one request needs before any subject lookup.
#[derive(Clone, Default)]
struct Needs {
    features: BTreeSet<&'static str>,
    native: bool,
    protocol: bool,
    link_limit: bool,
    /// Boolean registry keys that must not be `false` for this request.
    required: Vec<&'static str>,
    upload_bytes: Option<u64>,
    /// A `/jmap/upload/` request (`limit.storage_bytes`), with or without a
    /// declared length.
    upload: bool,
    recipients: usize,
    /// `EmailSubmission/set` creates in the batch (`limit.send_per_*`).
    submissions: u64,
    /// Where [`check`] leaves its send reservations for [`settle`].
    sends: Option<std::sync::Arc<SendLedger>>,
    avatars: Option<Value>,
}

impl Needs {
    fn any(&self) -> bool {
        !self.features.is_empty()
            || self.native
            || self.protocol
            || self.link_limit
            || !self.required.is_empty()
            || self.upload_bytes.is_some()
            || self.upload
            || self.recipients > 0
            || self.submissions > 0
            || self.avatars.is_some()
    }
}

/// Buffer a JSON body the guard must read, and hand the request back whole.
async fn read_json(
    req: Request,
    limit: usize,
) -> Result<(Request, crate::jmap_body::JmapBody), Response> {
    let (parts, body) = req.into_parts();
    let bytes = match axum::body::to_bytes(body, limit).await {
        Ok(b) => b,
        Err(_) => {
            return Err((
                StatusCode::PAYLOAD_TOO_LARGE,
                axum::Json(
                    json!({"type":"urn:ietf:params:jmap:error:limit","limit":"maxSizeRequest"}),
                ),
            )
                .into_response());
        }
    };
    // t121-p2: one parse and at most one SHA-256 for this body; the JMAP
    // handler reuses both (`crate::jmap_body`).
    let read = crate::jmap_body::JmapBody::parse(bytes);
    crate::published_guard_context::validate_parsed_body(&read)?;
    crate::request_inputs::body_boundary(&read).await?;
    Ok((
        Request::from_parts(parts, Body::from(read.bytes().clone())),
        read,
    ))
}

/// A read failure counts as "in use", so the full check runs (and fails closed).
/// Whether anything is stored for `key` (a policy row, or a value at any admin
/// scope, profiles included): with nothing stored every subject has the default.
async fn key_in_use(state: &AppState, key: &str, request: &mut Request) -> bool {
    crate::fixture_profile::measure(
        crate::fixture_profile::Phase::FeaturePresence,
        key_in_use_inner(state, key, request),
    )
    .await
}
async fn key_in_use_inner(state: &AppState, key: &str, request: &mut Request) -> bool {
    let Ok(revision) = crate::settings_request_revision::get(&state.store, request).await else {
        return true;
    };
    state
        .store
        .administrator_setting_present_at(key, &revision)
        .await
        .unwrap_or(true)
}

/// Whether a `/jmap/download` query string carries `download=true`.
fn is_explicit_download(query: &str) -> bool {
    query
        .split('&')
        .any(|pair| pair.split_once('=') == Some(("download", "true")))
}

/// Exact body-derived requirements for the one permitted pre-dispatch read
/// restart. Presence pruning must happen only after obtaining its NEW revision.
fn metadata_read_restart_needs(body: &[u8]) -> Option<Needs> {
    let request = native_metadata_admission::eligible_request(body)?;
    let mut needs = Needs {
        features: rest_features(&Method::POST, "/jmap/api"),
        protocol: protocol_path("/jmap/api"),
        ..Default::default()
    };
    needs.features.extend(jmap_features(&request));
    needs.recipients = jmap_max_recipients(&request);
    if jmap_sends(&request) {
        needs.required.push("mail.allowSend");
    }
    Some(needs)
}

/// The settings revision both presence checks share (see the caller).
///
/// t34-e11, `MW_GUARD_SNAPSHOT=bounded` only: a GET has no body for this guard
/// to wait on, and a request running on published inputs already carries its
/// revision in its source fence. That fence is re-observed at THIS point first
/// (`request_inputs::refresh`: a reuse the mirror certifies now, else one fresh
/// fence read), so the revision is at most the staleness bound old, and a
/// changed source is the request input's own classified refusal. Off mode, a
/// request with a body, and a request without published inputs keep the fresh
/// read.
async fn policy_boundary(state: &AppState, req: &mut Request) -> Result<(), Response> {
    if req.method() == Method::GET
        && crate::request_inputs::snapshot::mode() != crate::request_inputs::snapshot::Mode::Off
        && crate::request_inputs::active()
        // Marks the frame consumed, so the refresh below always re-observes.
        && crate::request_inputs::revision(&state.store, false).await.is_some()
    {
        crate::request_inputs::refresh().await?;
        if let Some(revision) = crate::request_inputs::revision(&state.store, false).await {
            req.extensions_mut().insert(revision);
            return Ok(());
        }
    }
    crate::settings_request_revision::refresh(&state.store, req)
        .await
        .map(drop)
        .map_err(|_| unavailable())
}

/// The guard (see the module docs). Layered innermost on the user router.
pub(crate) async fn guard(State(state): State<AppState>, req: Request, next: Next) -> Response {
    let method = req.method().clone();
    // t121-p2: every use of the path is decided here, from the borrowed path,
    // before the body reads below take the request; nothing copies it.
    let path = req.uri().path();
    let jmap_api = method == Method::POST && path == "/jmap/api";
    let layout = method == Method::PUT && path == "/api/accounts/layout";
    let mut needs = Needs {
        features: rest_features(&method, &path),
        native: subject_wide(&path) && native_bearer(req.headers()),
        protocol: protocol_path(&path),
        link_limit: method == Method::POST && path == "/api/accounts/link",
        ..Default::default()
    };
    if method == Method::GET && path.starts_with("/api/export/") {
        needs.required.push("mail.allowDownload");
    }
    // `/jmap/download` also serves the reader's raw headers, spam score and
    // previews, so only a request that says it is a save-to-disk download
    // (`download=true`, which the web client adds to its explicit download
    // actions) is gated.
    if method == Method::GET
        && path.starts_with("/jmap/download/")
        && req.uri().query().is_some_and(is_explicit_download)
    {
        needs.required.push("mail.allowDownload");
    }
    if method == Method::POST && path.starts_with("/jmap/upload/") {
        needs.upload = true;
        needs.upload_bytes = req
            .headers()
            .get(axum::http::header::CONTENT_LENGTH)
            .and_then(|v| v.to_str().ok())
            .and_then(|v| v.parse().ok());
    }
    let mut req = req;
    let mut metadata_read = false;
    if jmap_api {
        let declared = req
            .headers()
            .get(axum::http::header::CONTENT_LENGTH)
            .and_then(|v| v.to_str().ok())
            .and_then(|v| v.parse::<usize>().ok());
        // An over-size request is the handler's to refuse; never inspected here.
        if declared.is_none_or(|n| n <= mw_engine::jmap::core::MAX_SIZE_REQUEST) {
            let (rebuilt, read) =
                match read_json(req, mw_engine::jmap::core::MAX_SIZE_REQUEST).await {
                    Ok(v) => v,
                    Err(r) => return r,
                };
            req = rebuilt;
            if let Some(body) = read.value() {
                metadata_read =
                    native_metadata_admission::eligible_parsed_request(body, read.bytes().len())
                        .is_some();
                needs.features.extend(jmap_features(body));
                needs.recipients = jmap_max_recipients(body);
                needs.submissions = jmap_submission_creates(body);
                if needs.submissions > 0 {
                    needs.sends = Some(Default::default());
                }
                if jmap_sends(body) {
                    needs.required.push("mail.allowSend");
                }
            }
            // For the handler, which uses it only for this same buffer.
            req.extensions_mut().insert(read);
        }
    }
    if layout {
        let (rebuilt, read) = match read_json(req, 256 * 1024).await {
            Ok(v) => v,
            Err(r) => return r,
        };
        req = rebuilt;
        needs.avatars = read.value().and_then(|b| b.get("avatars").cloned());
        needs.features.remove("avatars");
    }
    // Body parsing above may have waited while an administrator changed policy.
    // Refresh here once; both presence checks share this feature-boundary proof.
    if (needs.native || needs.protocol)
        && let Err(response) = policy_boundary(&state, &mut req).await
    {
        return response;
    }
    // The two checks that touch most requests are skipped while nothing is
    // stored for their key (every subject then has the default: allowed).
    if needs.native && !key_in_use(&state, "cap.apps.native", &mut req).await {
        needs.native = false;
    }
    if needs.protocol && !key_in_use(&state, "access.protocols", &mut req).await {
        needs.protocol = false;
    }
    if !needs.any() && !metadata_read {
        return next.run(req).await;
    }
    // Cookie JMAP resolves feature requirements using an untrusted source hint,
    // then performs ONE complete fresh authentication inside its handler.
    // Other routes/credentials keep the original two-boundary behavior.
    if auth_boundary::eligible(&state, &req) {
        let revision = req
            .extensions()
            .get::<mw_store::settings_policy::SettingsReadRevision>()
            .expect("eligibility requires a current revision")
            .clone();
        let sends = needs.sends.clone();
        req.extensions_mut()
            .insert(DeferredJmapFeatures::new(needs, revision));
        let response = next.run(req).await;
        return settle(&state, sends, response).await;
    }
    // Only the fully validated metadata-cookie case above may defer with no
    // currently stored requirement. Other empty-Needs routes keep their prior
    // behavior, including API keys, selectors, bearer and malformed bodies.
    if !needs.any() {
        return next.run(req).await;
    }
    // Unauthenticated: the handler answers as it always did.
    let Ok(session) = crate::authed(&state, req.headers()).await else {
        return next.run(req).await;
    };
    if let Err(response) = check(&state, &session, &needs).await {
        // Read what the client is still sending before answering (t20 B9): an
        // upload over limit.attachment_bytes refused with its body unread is a
        // reset connection, not a 413, for the client and for a proxy in front.
        crate::drain_refused_body(
            req.into_body().into_data_stream(),
            0,
            crate::MAX_UPLOAD_BYTES + crate::DRAIN_BUDGET_BYTES,
        )
        .await;
        return response;
    }
    let response = next.run(req).await;
    settle(&state, needs.sends, response).await
}

async fn check(
    state: &AppState,
    session: &mw_store::Session,
    needs: &Needs,
) -> Result<(), Response> {
    crate::fixture_profile::measure(
        crate::fixture_profile::Phase::FeatureResolution,
        check_inner(state, session, needs),
    )
    .await
}
async fn check_inner(
    state: &AppState,
    session: &mw_store::Session,
    needs: &Needs,
) -> Result<(), Response> {
    let subject = UserSubject::resolved(&state.store, session)
        .await
        .map_err(|_| unavailable())?;
    let mut features = needs.features.clone();
    if needs.native {
        features.insert("apps.native");
    }
    let mut keys: Vec<&str> = features
        .iter()
        .filter_map(|id| crate::features::feature(id))
        .flat_map(|f| f.capability_keys.iter().copied())
        .collect();
    if needs.protocol {
        keys.push("access.protocols");
    }
    if needs.link_limit {
        keys.push("limit.linked_mailboxes");
    }
    keys.extend(needs.required.iter().copied());
    if needs.upload_bytes.is_some() {
        keys.push("limit.attachment_bytes");
    }
    if needs.recipients > 0 {
        keys.push("limit.recipients_per_message");
    }
    if needs.upload {
        keys.push("limit.storage_bytes");
    }
    if needs.submissions > 0 {
        keys.push("limit.send_per_hour");
        keys.push("limit.send_per_day");
    }
    if let Some(avatars) = &needs.avatars {
        // Only a change of the avatars needs the feature; a layout save that
        // carries them unchanged (reorder, rename) does not.
        let stored = state
            .store
            .linked_layout(&session.id)
            .await
            .map_err(|_| unavailable())?
            .and_then(|row| serde_json::from_str::<Value>(&row.avatars_json).ok())
            .unwrap_or_else(|| json!({}));
        let empty = avatars.as_object().is_some_and(serde_json::Map::is_empty) || avatars.is_null();
        let same_as_stored = avatars == &stored
            || (empty && stored.as_object().is_none_or(serde_json::Map::is_empty));
        if !same_as_stored {
            features.insert("avatars");
            keys.push("cap.avatars");
        }
    }
    if keys.is_empty() {
        return Ok(());
    }
    let inputs = crate::request_inputs::current(&state.store)
        .await
        .filter(|inputs| inputs.matches_session(session));
    let values = if inputs.is_none() {
        Some(
            registry::effective_all(&state.store, &subject.as_subject(), |d| {
                keys.contains(&d.key)
            })
            .await
            .map_err(|_| unavailable())?,
        )
    } else {
        None
    };
    if let Some(inputs) = &inputs {
        // Missing collection coverage is unsupported, never an implicit allow.
        if keys.iter().any(|key| {
            inputs
                .prepared()
                .ok()
                .and_then(|prepared| prepared.value(key))
                .is_none()
        }) {
            return Err(unavailable());
        }
        inputs.consume();
    }
    let get = |key: &str| match &inputs {
        Some(inputs) => inputs.prepared().ok()?.value(key),
        None => values
            .as_ref()?
            .iter()
            .find(|v| v.key == key)
            .map(|v| &v.value),
    };
    check_feature_lookup(&features, &get)?;
    if needs.protocol && session.jmap_url == "engine" {
        let allowed = get("access.protocols").and_then(Value::as_array);
        // A policy that cannot be read as a list never locks anyone out.
        if let Some(allowed) = allowed {
            let kind = if let Some(inputs) = &inputs {
                Some(
                    match inputs.prepared().map_err(|_| unavailable())?.account.kind {
                        mw_store::AccountKind::Imap => "imap",
                        mw_store::AccountKind::Pop3 => "pop3",
                        mw_store::AccountKind::Ews => "ews",
                    },
                )
            } else {
                match state.store.get_account(&session.account_id).await {
                    Ok(account) => Some(match account.kind {
                        mw_store::AccountKind::Imap => "imap",
                        mw_store::AccountKind::Pop3 => "pop3",
                        mw_store::AccountKind::Ews => "ews",
                    }),
                    Err(mw_store::StoreError::NotFound) => None,
                    Err(_) => return Err(unavailable()),
                }
            };
            check_protocol_kind(allowed, kind)?;
        }
    }
    check_required_lookup(&needs.required, &get)?;
    let limit = |key: &str| get(key).and_then(Value::as_u64).filter(|n| *n > 0);
    if needs.link_limit
        && let Some(max) = limit("limit.linked_mailboxes")
    {
        let linked = state
            .store
            .linked_accounts(&session.id)
            .await
            .map_err(|_| unavailable())?
            .len() as u64;
        if linked >= max {
            return Err(over_limit(
                StatusCode::CONFLICT,
                "limit.linked_mailboxes",
                max,
            ));
        }
    }
    if let (Some(bytes), Some(max)) = (needs.upload_bytes, limit("limit.attachment_bytes"))
        && bytes > max
    {
        return Err(over_limit(
            StatusCode::PAYLOAD_TOO_LARGE,
            "limit.attachment_bytes",
            max,
        ));
    }
    if needs.recipients > 0
        && let Some(max) = limit("limit.recipients_per_message")
        && needs.recipients as u64 > max
    {
        return Err(over_limit(
            StatusCode::FORBIDDEN,
            "limit.recipients_per_message",
            max,
        ));
    }
    // Engine mode only: in proxy mode the mail server holds the mail and its
    // own quota applies.
    if needs.upload
        && session.jmap_url == "engine"
        && let Some(max) = limit("limit.storage_bytes")
    {
        let held = state
            .store
            .usage_storage_bytes(&session.account_id)
            .await
            .map_err(|_| unavailable())?;
        let held = u64::try_from(held).unwrap_or(0);
        if held.saturating_add(needs.upload_bytes.unwrap_or(0)) > max {
            return Err(over_limit(
                StatusCode::PAYLOAD_TOO_LARGE,
                "limit.storage_bytes",
                max,
            ));
        }
    }
    // Last, so no later refusal of this check leaves a reservation behind.
    if needs.submissions > 0
        && let Some(ledger) = &needs.sends
    {
        let limits = [
            (
                "limit.send_per_hour",
                mw_store::usage::SEND_HOUR,
                limit("limit.send_per_hour"),
            ),
            (
                "limit.send_per_day",
                mw_store::usage::SEND_DAY,
                limit("limit.send_per_day"),
            ),
        ];
        if limits.iter().any(|(_, _, max)| max.is_some()) {
            let address = if subject.address.is_empty() {
                session.username.trim().to_ascii_lowercase()
            } else {
                subject.address.clone()
            };
            reserve_sends(
                state,
                &address,
                &subject.domain,
                needs.submissions,
                limits,
                ledger,
            )
            .await?;
        }
    }
    Ok(())
}

fn check_protocol_kind(allowed: &[Value], kind: Option<&str>) -> Result<(), Response> {
    if let Some(kind) = kind
        && !allowed.iter().any(|entry| entry.as_str() == Some(kind))
    {
        return Err(disabled("access.protocols", "access.protocols"));
    }
    Ok(())
}
fn check_feature_values(
    features: &BTreeSet<&str>,
    values: &[registry::Effective],
) -> Result<(), Response> {
    let get = |key: &str| {
        values
            .iter()
            .find(|value| value.key == key)
            .map(|value| &value.value)
    };
    check_feature_lookup(features, get)
}
fn check_feature_lookup<'a>(
    features: &BTreeSet<&str>,
    get: impl Fn(&str) -> Option<&'a Value>,
) -> Result<(), Response> {
    for id in features {
        let Some(f) = crate::features::feature(id) else {
            continue;
        };
        for key in f.capability_keys {
            if get(key).and_then(Value::as_bool) != Some(true) {
                return Err(disabled(id, key));
            }
        }
    }
    Ok(())
}

fn check_required_values(
    required: &[&str],
    values: &[registry::Effective],
) -> Result<(), Response> {
    let get = |key: &str| {
        values
            .iter()
            .find(|value| value.key == key)
            .map(|value| &value.value)
    };
    check_required_lookup(required, get)
}
fn check_required_lookup<'a>(
    required: &[&str],
    get: impl Fn(&str) -> Option<&'a Value>,
) -> Result<(), Response> {
    for key in required {
        // Absent means the default (on); only an explicit `false` refuses.
        if get(key).and_then(Value::as_bool) == Some(false) {
            return Err(setting_off(key));
        }
    }
    Ok(())
}

/// The feature check for a key or token principal (no session): the REST API
/// (`api_keys`) and MCP (`mcp`) guards in [`crate::scope_mw`] call it with the
/// key's account. An account the store does not know (an upstream proxy key)
/// has only global policy.
pub(crate) async fn admit_account(
    state: &AppState,
    account_id: &str,
    feature: &str,
) -> Result<(), Response> {
    let username = match state.store.get_account(account_id).await {
        Ok(row) => row.username.to_ascii_lowercase(),
        Err(mw_store::StoreError::NotFound) => String::new(),
        Err(_) => return Err(unavailable()),
    };
    let domain = username
        .rsplit_once('@')
        .map(|(_, d)| d.to_string())
        .unwrap_or_default();
    let subject = mw_store::settings_policy::SettingSubject {
        personal_owner: None,
        domain: &domain,
        account_id,
        address: &username,
    };
    let Some(f) = crate::features::feature(feature) else {
        return Err(unavailable());
    };
    for key in f.capability_keys {
        let value = registry::effective_for(&state.store, key, &subject)
            .await
            .map_err(|_| unavailable())?;
        if value.and_then(|v| v.value.as_bool()) != Some(true) {
            return Err(disabled(feature, key));
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    #[test]
    fn mention_search_operators_require_the_operator_feature_even_in_adjacent_boolean_groups() {
        for text in [
            "mentions:me",
            "(mentions:me)",
            "subject:hello OR(mentions:me)",
            "NOT(mentions:alice@example.org)",
            "from-domain:example.org",
            "list:news",
            "supersedes:old@example.org",
        ] {
            assert!(super::has_operator(text), "{text}");
            assert!(super::jmap_features(&serde_json::json!({"methodCalls":[["Email/query",{"filter":{"text":text}},"q"]]})).contains("search.operators"));
        }
        for text in [
            "hello",
            "meeting at 10:30 re: budget",
            "mentions me in conversation",
        ] {
            assert!(!super::has_operator(text), "{text}");
        }
        assert!(!super::jmap_features(&serde_json::json!({"methodCalls":[["Email/query",{"filter":{"text":"hello","inMailbox":"inbox"}},"q"]]})).contains("search.operators"));
    }
    use super::*;

    #[test]
    fn only_a_submission_counts_as_sending() {
        let req = |calls: Value| json!({ "methodCalls": calls });
        assert!(jmap_sends(&req(
            json!([["EmailSubmission/set", {"create":{"s":{"emailId":"e"}}}, "a"]])
        )));
        assert!(jmap_sends(&req(
            json!([["EmailSubmission/set", {"update":{"s":{"sendAt":null}}}, "a"]])
        )));
        // Cancelling a pending send, and saving a draft, are not sends.
        assert!(!jmap_sends(&req(
            json!([["EmailSubmission/set", {"update":{"s":{"undoStatus":"canceled"}}}, "a"]])
        )));
        assert!(!jmap_sends(&req(
            json!([["Email/set", {"create":{"d":{"subject":"x"}}}, "a"]])
        )));
        assert!(!jmap_sends(&req(json!([["EmailSubmission/get", {}, "a"]]))));
    }

    #[test]
    fn rest_prefixes_map_to_their_feature_by_method() {
        let f = |m: Method, p: &str| rest_features(&m, p).into_iter().collect::<Vec<_>>();
        assert_eq!(f(Method::GET, "/api/masked"), ["masked"]);
        assert_eq!(f(Method::DELETE, "/api/masked/x"), ["masked"]);
        assert!(f(Method::GET, "/api/maskedx").is_empty());
        assert!(f(Method::GET, "/api/account/signatures").is_empty());
        assert_eq!(
            f(Method::PUT, "/api/account/signatures/x"),
            ["compose.signatures"]
        );
        assert_eq!(
            f(Method::PUT, "/api/account/appearance/customization"),
            ["customisation.code"]
        );
        assert_eq!(
            f(Method::PUT, "/api/account/appearance"),
            ["appearance.custom"]
        );
        assert!(f(Method::GET, "/api/account/appearance").is_empty());
        assert_eq!(
            f(Method::PUT, "/api/settings/reader.zoom"),
            ["reading.zoom"]
        );
        assert_eq!(
            f(Method::PUT, "/api/settings/shortcuts.archive"),
            ["shortcuts"]
        );
        assert_eq!(
            f(Method::PUT, "/api/settings/links.trustedDomains"),
            ["privacy.trusted_links"]
        );
        assert!(f(Method::DELETE, "/api/settings/reader.zoom").is_empty());
        assert!(f(Method::PUT, "/api/settings/mail.quoteStyle").is_empty());
        assert_eq!(f(Method::POST, "/api/keys"), ["api_keys"]);
        assert!(f(Method::GET, "/api/keys").is_empty());
        // Every gated feature id is in the catalogue.
        for g in REST {
            assert!(
                crate::features::feature(g.feature).is_some(),
                "{}",
                g.feature
            );
        }
    }

    #[test]
    fn jmap_rules_detect_each_gated_use_and_allow_undoing_it() {
        let req = |calls: Value| json!({ "methodCalls": calls });
        let f = |calls: Value| jmap_features(&req(calls)).into_iter().collect::<Vec<_>>();
        assert_eq!(f(json!([["CryptoKey/get", {}, "a"]])), ["keys"]);
        assert_eq!(f(json!([["VacationResponse/set", {}, "a"]])), ["vacation"]);
        assert_eq!(
            f(
                json!([["EmailSubmission/set", {"create":{"s":{"emailId":"#d","sendAt":"2030-01-01T00:00:00Z"}}}, "a"]])
            ),
            ["compose.scheduled_send"]
        );
        assert!(
            f(json!([["EmailSubmission/set", {"update":{"s":{"sendAt":null}}}, "a"]])).is_empty()
        );
        assert_eq!(
            f(
                json!([["Email/set", {"create":{"d":{"htmlBody":[{"partId":"body","type":"text/html"}]}}}, "a"]])
            ),
            ["compose.rich_text"]
        );
        assert!(f(json!([["Email/set", {"create":{"d":{"textBody":[{"partId":"body"}],"keywords":{"$draft":true,"$seen":true}}}}, "a"]])).is_empty());
        assert_eq!(
            f(
                json!([["Email/set", {"create":{"d":{"attachments":[{"blobId":"b","disposition":"attachment"}]}}}, "a"]])
            ),
            ["compose.attachments"]
        );
        assert!(f(json!([["Email/set", {"create":{"d":{"attachments":[{"blobId":"b","disposition":"inline","cid":"c"}]}}}, "a"]])).is_empty());
        assert_eq!(
            f(json!([["Email/set", {"create":{"d":{"mailwomanRequestReadReceipt":true}}}, "a"]])),
            ["compose.read_receipts"]
        );
        assert_eq!(
            f(json!([["Email/set", {"update":{"m":{"keywords/work":true}}}, "a"]])),
            ["labels"]
        );
        assert!(f(json!([["Email/set", {"update":{"m":{"keywords/work":null,"keywords/$seen":true}}}, "a"]])).is_empty());
        assert_eq!(
            f(
                json!([["Email/set", {"update":{"m":{"snoozedUntil":"2030-01-01T00:00:00Z"}}}, "a"]])
            ),
            ["snooze"]
        );
        assert!(f(json!([["Email/set", {"update":{"m":{"snoozedUntil":null,"followUpAt":null}}}, "a"]])).is_empty());
        assert_eq!(
            f(json!([["Email/set", {"update":{"m":{"followUpAt":"2030-01-01"}}}, "a"]])),
            ["follow_up"]
        );
        assert_eq!(
            f(
                json!([["MailRule/set", {"create":{"r":{"actions":[{"kind":"forward","address":"x@y"}]}}}, "a"]])
            ),
            ["rules.forward"]
        );
        assert!(f(json!([["MailRule/set", {"create":{"r":{"actions":[{"kind":"move","mailbox":"x"}]}}}, "a"]])).is_empty());
        assert_eq!(
            f(json!([["Email/query", {"filter":{"inMailbox":"mwViewEvents"}}, "a"]])),
            ["views.events"]
        );
        assert_eq!(
            f(
                json!([["Email/query", {"filter":{"operator":"AND","conditions":[{"text":"from:ann report"}]}}, "a"]])
            ),
            ["search.operators"]
        );
        assert!(
            f(json!([["Email/query", {"filter":{"text":"meeting at 10:30 re: budget"}}, "a"]]))
                .is_empty()
        );
        assert!(f(json!([["Email/query", {"filter":{"hasAttachment":true}}, "a"]])).is_empty());
    }

    #[test]
    fn mail_rule_forwarding_gates_both_action_discriminators_on_create_and_update() {
        for operation in ["create", "update"] {
            for action in [
                json!({"type":"forward","value":"x@y"}),
                json!({"type":"forwardCopy","value":"x@y"}),
                json!({"kind":"forward","address":"x@y"}),
                json!({"kind":"forwardCopy","address":"x@y"}),
                json!({"kind":"move","type":"forward","value":"x@y"}),
                json!({"kind":"forwardCopy","type":"move","address":"x@y"}),
            ] {
                let request = json!({"methodCalls":[["MailRule/set",{operation:{"r":{"actions":[action]}}},"r"]]});
                assert!(
                    jmap_features(&request).contains("rules.forward"),
                    "{request}"
                );
            }
            let request = json!({"methodCalls":[["MailRule/set",{operation:{"r":{"actions":[{"type":"move","value":"INBOX"}]}}},"r"]]});
            assert!(!jmap_features(&request).contains("rules.forward"));
        }
        assert!(
            !jmap_features(&json!({"methodCalls":[["MailRule/set",{"destroy":["r"]},"r"]]}))
                .contains("rules.forward")
        );
    }

    #[test]
    fn recipients_are_counted_per_message() {
        let r = json!({"methodCalls":[
            ["Email/set",{"create":{"d":{"to":[{"email":"a@x"},{"email":"b@x"}],"cc":[{"email":"c@x"}]}}},"a"],
            ["EmailSubmission/set",{"create":{"s":{"envelope":{"rcptTo":[{"email":"a@x"}]}}}},"b"]
        ]});
        assert_eq!(jmap_max_recipients(&r), 3);
    }

    #[test]
    fn percent_decoding_of_setting_keys() {
        assert_eq!(percent_decode("reader%2Ezoom"), "reader.zoom");
        assert_eq!(percent_decode("a%"), "a%");
    }
}

/// Fixed read-shape feature requirements are DATA selectors only. Actual body
/// validation still happens at its original point before any app dispatch.
pub(crate) async fn current_declared_guard_source(
    state: &AppState,
    headers: &HeaderMap,
) -> Option<(
    std::sync::Arc<native_metadata_admission::publication::Published>,
    std::sync::Arc<mw_store::authority_publication::NativeAuthorityFence>,
)> {
    static NEEDS: std::sync::OnceLock<Needs> = std::sync::OnceLock::new();
    let needs = NEEDS.get_or_init(|| {
        let sample = crate::published_guard_context::sample_request();
        metadata_read_restart_needs(&serde_json::to_vec(&sample).expect("static metadata shape"))
            .expect("static metadata requirements")
    });
    native_metadata_admission::guard_source(state, headers, needs).await
}

#[cfg(test)]
#[path = "feature_gate_limits_tests.rs"]
mod limits_tests;
