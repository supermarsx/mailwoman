//! Assist gateway routes (plan §3 e9/e14, SPEC §14). Filled by e9; MOUNTED by e14.
//!
//! `/api/assist/*` — the gateway HTTP surface. **The server proxies the endpoint so
//! the browser never contacts the AI host:** `invoke` calls
//! [`mw_assist::AssistGateway::invoke_disclosed`], whose adapter performs the outbound
//! request server-side (in-tree `reqwest`/rustls); the tokens stream back to the browser
//! over *our* connection, staying within the SPA CSP `connect-src 'self'` (mirroring the
//! `/errors` tunnel). The AI host is never a browser origin.
//!
//! Enforcement (capability grant → data-class ceiling → **redaction** of
//! E2EE-decrypted content + attachments → rate-limit → content-free audit) all lives
//! in `mw-assist` and runs inside `invoke`; this route never bypasses it and never
//! logs mail content (§21.1). The audit row carries capability + scope summary +
//! endpoint host only.
//!
//! ## Injection (e14)
//! The live [`mw_assist::AssistGateway`] (built from the 0008 `assist_config` row +
//! its audit sink) is injected as a request extension ([`AssistHandle`]). When Assist
//! is unconfigured the gateway reports `Disabled` and the web hides all Assist UI.
#![allow(dead_code)]

#[path = "assist_subscriptions.rs"]
mod subscriptions;

use std::convert::Infallible;
use std::sync::Arc;
use std::time::Duration;

use axum::extract::{Extension, State};
use axum::http::{HeaderMap, HeaderValue, StatusCode, header};
use axum::response::sse::{Event, KeepAlive, Sse};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use futures_util::{Stream, StreamExt};
use serde::Deserialize;
use serde_json::json;

use mw_assist::{
    AssistCapability, AssistError, AssistGateway, AssistInput, ChatStream, DataScope,
    InvokeDisclosure, ProposalFilter, ProposedAction,
};

use crate::AppState;

/// SSE keep-alive cadence. A model turn can idle for minutes between tokens, which is
/// long enough for a reverse proxy (nginx `proxy_read_timeout` defaults to 60s) or a
/// cloud load balancer to drop the connection mid-answer. A comment frame every
/// [`KEEPALIVE`] keeps the stream alive without inventing content.
const KEEPALIVE: Duration = Duration::from_secs(15);

/// The live Assist gateway e14 injects (built from the 0008 `assist_config`).
pub(crate) type AssistHandle = Arc<AssistGateway>;

/// e14 merges this into `router()` and layers on the injected [`AssistHandle`].
pub(crate) fn assist_router() -> Router<AppState> {
    Router::new()
        .merge(subscriptions::router())
        .route("/api/assist/observability", get(observability_status))
        .route("/api/assist/config", get(config))
        .route("/api/assist/usage", get(usage_status))
        .route("/api/assist/invoke", post(invoke))
        .route("/api/assist/index/rebuild", post(rebuild_own_index))
        .route("/api/assist/index", get(own_index_status))
}

async fn observability_status(State(state): State<AppState>, headers: HeaderMap) -> Response {
    let session = match crate::user_router::feature_session(&state, &headers, "ai_assistant").await
    {
        Ok(s) => s,
        Err(r) => return r,
    };
    let subject = match crate::settings_routes::UserSubject::resolved(&state.store, &session).await
    {
        Ok(s) => s,
        Err(_) => return StatusCode::SERVICE_UNAVAILABLE.into_response(),
    };
    match crate::v7_mount::assist_profiles::observability::report(&state, Some(&subject.account_id))
        .await
    {
        Ok(value) => ([(header::CACHE_CONTROL, "no-store")], Json(value)).into_response(),
        Err(_) => StatusCode::SERVICE_UNAVAILABLE.into_response(),
    }
}

async fn usage_status(State(state): State<AppState>, headers: HeaderMap) -> Response {
    let session = match crate::user_router::feature_session(&state, &headers, "ai_assistant").await
    {
        Ok(s) => s,
        Err(r) => return r,
    };
    match crate::v7_mount::assist_profiles::budgets::status(&state, &session).await {
        Ok(value) => ([(header::CACHE_CONTROL, "no-store")], Json(value)).into_response(),
        Err(e) => assist_error(&e),
    }
}

async fn index_session(
    state: &AppState,
    headers: &HeaderMap,
    gateway: &AssistHandle,
) -> Result<mw_store::Session, Response> {
    let session = crate::user_router::feature_session(state, headers, "ai_assistant").await?;
    for key in ["assistant.enabled", "assistant.allowIndexing"] {
        crate::user_router::require_key(state, &session, key, "assistant-indexing").await?;
    }
    if !gateway
        .capability_grants()
        .contains(&AssistCapability::Assistant)
    {
        return Err(StatusCode::FORBIDDEN.into_response());
    }
    let running = match crate::v7_mount::assist_route(state, gateway, &session).await {
        Ok(Some(_)) => crate::v7_mount::assist_switched_on(gateway),
        Ok(None) => crate::v7_mount::assist_running(gateway),
        Err(_) => false,
    };
    if !running {
        return Err(StatusCode::SERVICE_UNAVAILABLE.into_response());
    }
    Ok(session)
}

async fn own_index_status(
    State(state): State<AppState>,
    headers: HeaderMap,
    Extension(gateway): Extension<AssistHandle>,
) -> Response {
    let session = match index_session(&state, &headers, &gateway).await {
        Ok(s) => s,
        Err(r) => return r,
    };
    let Some(engine) = &state.engine else {
        return (
            StatusCode::CONFLICT,
            Json(json!({"code":"engineModeRequired"})),
        )
            .into_response();
    };
    match engine
        .account_search_index_status(&session.account_id)
        .await
    {
        Ok(status) => ([(header::CACHE_CONTROL, "no-store")], Json(status)).into_response(),
        Err(_) => StatusCode::SERVICE_UNAVAILABLE.into_response(),
    }
}

/// User maintenance is always scoped to the authenticated mailbox. This route
/// deliberately accepts no account ID and never calls the all-account rebuild.
async fn rebuild_own_index(
    State(state): State<AppState>,
    headers: HeaderMap,
    Extension(gateway): Extension<AssistHandle>,
) -> Response {
    let session = match index_session(&state, &headers, &gateway).await {
        Ok(s) => s,
        Err(r) => return r,
    };
    let Some(engine) = &state.engine else {
        return (
            StatusCode::CONFLICT,
            Json(json!({"code":"engineModeRequired"})),
        )
            .into_response();
    };
    match engine.rebuild_search_index(&session.account_id).await {
        Ok(summary)=>([(header::CACHE_CONTROL,"no-store")],Json(json!({"messages":summary.messages,"indexed":summary.indexed,"removed":summary.removed,"zeroAccess":summary.zero_access,"failed":summary.failed}))).into_response(),
        Err(mw_engine::backend::EngineError::Unsupported(_))=>(StatusCode::CONFLICT,Json(json!({"code":"indexBusyOrUnsupported"}))).into_response(),
        Err(_)=>(StatusCode::INTERNAL_SERVER_ERROR,Json(json!({"code":"indexRebuildFailed"}))).into_response(),
    }
}

/// `GET /api/assist/config` — the gateway surface the web reads at boot.
///
/// The web keys its whole Assist UI off `availability` + `capabilities`: a disabled
/// gateway reports `availability: "disabled"`, no capabilities and a null endpoint
/// host, and the client renders nothing (§14 hard-hide). `enabled` + `disclosure` are
/// kept alongside for non-browser callers.
async fn config(
    State(state): State<AppState>,
    headers: HeaderMap,
    Extension(gateway): Extension<AssistHandle>,
) -> Response {
    let session = match crate::user_router::feature_session(&state, &headers, "ai_assistant").await
    {
        Ok(s) => s,
        Err(resp) => return resp,
    };
    // `assist_running`, not `gateway.is_enabled()`: a gateway an administrator has
    // stopped since it was built refuses every request, and must read as disabled
    // here too or the web keeps offering controls that can only fail. With a
    // provider profile assigned (t39 N8) the profile is the adapter, so the switch
    // and the stop flag are what decide, and the host is the profile's.
    let (running, host) = match crate::v7_mount::assist_route(&state, &gateway, &session).await {
        Ok(Some(profile)) => (
            crate::v7_mount::assist_switched_on(&gateway),
            Some(profile.host()),
        ),
        Ok(None) => (crate::v7_mount::assist_running(&gateway), None),
        Err(_) => (false, None),
    };
    Json(config_body_for(&gateway, running, host)).into_response()
}

/// Build the `/api/assist/config` body. `enabled` is whether the gateway answers
/// requests right now; when it is false the body is the disabled shape whatever
/// the gateway was built with. Split out so the shape is unit-testable without a
/// live router.
fn config_body(gateway: &AssistGateway, enabled: bool) -> serde_json::Value {
    config_body_for(gateway, enabled, None)
}

/// [`config_body`] for a request whose adapter is a provider profile: `host` is the
/// profile's endpoint host, and the capabilities are the grants (the gateway
/// built without an adapter reports none of its own).
fn config_body_for(
    gateway: &AssistGateway,
    enabled: bool,
    host: Option<String>,
) -> serde_json::Value {
    let ceiling = gateway.data_ceiling();
    let profile = host.is_some();
    let capabilities = match (enabled, profile) {
        (false, _) => Vec::new(),
        (true, false) => gateway.granted_capabilities(),
        (true, true) => gateway.capability_grants().to_vec(),
    };
    let host = if profile {
        host
    } else {
        gateway.endpoint_host()
    };
    json!({
        "enabled": enabled,
        "availability": if enabled { "enabled" } else { "disabled" },
        "capabilities": capabilities,
        "endpoint_host": if enabled { host } else { None },
        // The admin ceiling, reported as the web's flags. Both are false unless an
        // admin explicitly opted in — and always false while the gateway is off.
        "include_e2ee": enabled && ceiling.include_e2ee,
        "include_attachments": enabled && ceiling.include_attachments,
        // The "what left the device" disclosure copy (the web renders it verbatim).
        //
        // It names BOTH egress paths deliberately. This copy used to describe
        // `invoke` only, which under-described the surface: opting into a semantic
        // search sends the text of the messages being re-ranked to the same
        // endpoint, and a user reading a disclosure about "the selected message"
        // would not expect that. The E2EE/attachment exclusions are now enforced on
        // the embed path as well as on invoke, so the sentence is true of both --
        // it was not before, which is why the wording is worth being exact about.
        "disclosure": "Assist sends text you select to the configured endpoint, and — \
                       when you run a semantic search — the text of the messages it \
                       re-ranks. E2EE-decrypted content and attachment text are \
                       excluded on both paths unless an administrator has opted this \
                       deployment in. Sending mail is always confirmed by you.",
    })
}

/// The invoke request body: which chat-shaped capability, the per-call data scope
/// (clamped to the admin ceiling inside the gateway), and the input (prompt +
/// mailbox context, redacted before anything leaves the server).
#[derive(Debug, Deserialize)]
struct InvokeReq {
    capability: AssistCapability,
    #[serde(default)]
    scope: DataScope,
    input: AssistInput,
}

/// `POST /api/assist/invoke` — run a chat-shaped capability and stream the reply back
/// as Server-Sent Events. The gateway does the outbound request; the browser only
/// ever talks to us.
///
/// ## The wire contract (SPEC §14.3)
/// Three frame kinds, always in this order:
/// 1. `event: disclosure` — `{endpoint_host, sent[], withheld[]}`, what redaction
///    actually forwarded and withheld on THIS call. Sent before any token, so the UI
///    can state it while the reply streams.
/// 2. default events — `{"delta": "…", "done": false}`, one per visible token run.
/// 3. `event: done` — `{"actions": [{id, tool, summary, would_send}]}`, terminal. The
///    actions are the ones the model **proposed**; nothing here executes them (R4).
///
/// A transport failure ends the stream with `event: error` instead, carrying no
/// adapter internals and no content.
async fn invoke(
    State(state): State<AppState>,
    headers: HeaderMap,
    Extension(gateway): Extension<AssistHandle>,
    Json(body): Json<InvokeReq>,
) -> Response {
    let session = match crate::user_router::feature_session(&state, &headers, "ai_assistant").await
    {
        Ok(s) => s,
        Err(resp) => return resp,
    };
    let cap = body.capability;
    // The person's opt-out of this one feature (Art.22 notice in Settings > Privacy).
    let feature = serde_json::to_value(cap)
        .ok()
        .and_then(|v| v.as_str().map(str::to_string))
        .unwrap_or_default();
    if !crate::consent_ledger::allowed(
        &state.store,
        &session.account_id,
        &format!("assistant.{feature}"),
    )
    .await
    {
        return (
            StatusCode::FORBIDDEN,
            Json(json!({"code":"consent_required","purpose":format!("assistant.{feature}")})),
        )
            .into_response();
    }
    // The user's provider profile, if one is assigned (t39 N8).
    let via = match crate::v7_mount::assist_route(&state, &gateway, &session).await {
        Ok(via) => via,
        Err(e) => return assist_error(&e),
    };
    // Content of a zero-access account never leaves: its accounts are taken out of
    // the scope, so redaction drops its context items as outside the ceiling.
    let scope = crate::v7_mount::assist_profiles::without_zero_access(&state, body.scope).await;
    // `limit.ai_calls_per_day`: counted before dispatch, given back when the call
    // does not get a reply stream.
    let charge = match crate::v7_mount::assist_charge(&state, &session).await {
        Ok(c) => c,
        Err(resp) => return resp,
    };
    // `invoke_disclosed_via` enforces capability → ceiling → redaction → rate-limit →
    // audit, then dispatches the (server-side) adapter request. We only ever receive
    // the already redacted token stream, plus the redaction outcome to disclose.
    let result = gateway
        .invoke_disclosed_via(via.as_ref(), cap, scope, &body.input)
        .await;
    if result.is_err()
        && let Some(c) = charge
    {
        c.refund(&state).await;
    }
    match result {
        Ok((stream, disclosure)) => {
            let frames = invoke_frames(stream, ProposalFilter::for_capability(cap), disclosure);
            let sse = frames.map(|(name, data)| -> std::result::Result<Event, Infallible> {
                let event = match name {
                    Some(n) => Event::default().event(n),
                    None => Event::default(),
                };
                Ok(event.data(data))
            });
            let mut resp = Sse::new(sse)
                .keep_alive(KeepAlive::new().interval(KEEPALIVE).text("keep-alive"))
                .into_response();
            let h = resp.headers_mut();
            // Ask nginx (and anything honouring the convention) not to buffer, and
            // forbid any intermediary from transforming the stream. Without these a
            // proxy can hold the whole reply until the turn ends.
            h.insert("x-accel-buffering", HeaderValue::from_static("no"));
            h.insert(
                header::CACHE_CONTROL,
                HeaderValue::from_static("no-cache, no-transform"),
            );
            resp
        }
        Err(e) => assist_error(&e),
    }
}

/// One SSE frame: an optional event name (`None` ⇒ the default token event) plus its
/// JSON payload. Producing frames rather than [`Event`]s keeps the contract
/// unit-testable — an `Event` exposes nothing once built.
type Frame = (Option<&'static str>, String);

/// Which part of the reply the frame stream is emitting.
enum Stage {
    Disclosure(InvokeDisclosure),
    Body,
    /// The stream ended: release any text the proposal filter was holding.
    Flush,
    /// Emit the terminal frame with the proposals parsed out of the reply.
    Finish(Vec<ProposedAction>),
    End,
}

struct FrameState {
    inner: ChatStream,
    /// Taken at [`Stage::Flush`] (finishing consumes the filter).
    filter: Option<ProposalFilter>,
    stage: Stage,
}

/// Turn one adapter token stream into the `/api/assist/invoke` frame sequence.
fn invoke_frames(
    stream: ChatStream,
    filter: ProposalFilter,
    disclosure: InvokeDisclosure,
) -> impl Stream<Item = Frame> + Send {
    let init = FrameState {
        inner: stream,
        filter: Some(filter),
        stage: Stage::Disclosure(disclosure),
    };
    futures_util::stream::unfold(init, |mut st| async move {
        loop {
            match std::mem::replace(&mut st.stage, Stage::Body) {
                Stage::Disclosure(d) => {
                    let data = serde_json::to_string(&d).unwrap_or_else(|_| "{}".into());
                    return Some(((Some("disclosure"), data), st));
                }
                Stage::Body => match st.inner.next().await {
                    None => st.stage = Stage::Flush,
                    Some(Ok(chunk)) => {
                        let visible = match st.filter.as_mut() {
                            Some(f) => f.push(&chunk.delta),
                            None => chunk.delta.clone(),
                        };
                        if chunk.done {
                            st.stage = Stage::Flush;
                        }
                        if !visible.is_empty() {
                            let data = json!({ "delta": visible, "done": false }).to_string();
                            return Some(((None, data), st));
                        }
                    }
                    Some(Err(_)) => {
                        st.stage = Stage::End;
                        return Some((
                            (
                                Some("error"),
                                r#"{"error":"assist stream failed"}"#.to_string(),
                            ),
                            st,
                        ));
                    }
                },
                Stage::Flush => {
                    let (trailing, actions) = st
                        .filter
                        .take()
                        .map_or_else(|| (String::new(), Vec::new()), ProposalFilter::finish);
                    st.stage = Stage::Finish(actions);
                    if !trailing.is_empty() {
                        let data = json!({ "delta": trailing, "done": false }).to_string();
                        return Some(((None, data), st));
                    }
                }
                Stage::Finish(actions) => {
                    st.stage = Stage::End;
                    let data = json!({ "actions": actions }).to_string();
                    return Some(((Some("done"), data), st));
                }
                Stage::End => return None,
            }
        }
    })
}

/// Map an [`AssistError`] to an HTTP response. `Disabled` ⇒ `404` (the feature is
/// off for this scope — the web hides it anyway); denied capability ⇒ `403`;
/// rate-limit ⇒ `429`; endpoint/transport ⇒ `502`. No mail content is ever included.
pub(crate) fn assist_error(e: &AssistError) -> Response {
    let (code, msg): (StatusCode, String) = match e {
        AssistError::Disabled => (StatusCode::NOT_FOUND, "assist disabled".into()),
        AssistError::CapabilityDenied(_) => (
            StatusCode::FORBIDDEN,
            "assist capability not granted".into(),
        ),
        AssistError::ScopeExceeded(_) => (
            StatusCode::FORBIDDEN,
            "assist data-class ceiling exceeded".into(),
        ),
        AssistError::RateLimited => (
            StatusCode::TOO_MANY_REQUESTS,
            "assist rate limit exceeded".into(),
        ),
        AssistError::Endpoint(_) => {
            tracing::warn!("assist endpoint error");
            (StatusCode::BAD_GATEWAY, "assist endpoint error".into())
        }
        AssistError::Unimplemented => {
            (StatusCode::NOT_IMPLEMENTED, "assist not implemented".into())
        }
    };
    (code, Json(json!({ "error": msg }))).into_response()
}

#[cfg(test)]
mod tests {
    use super::*;
    use async_trait::async_trait;
    use mw_assist::{
        AdapterConfig, AssistConfig, ChatPayload, ChatStream, ContentKind, ContextItem,
        EndpointAdapter, Result as AssistResult, StreamChunk,
    };
    use std::sync::Mutex;

    #[test]
    fn error_mapping_is_coarse_and_content_free() {
        assert_eq!(
            assist_error(&AssistError::Disabled).status(),
            StatusCode::NOT_FOUND
        );
        assert_eq!(
            assist_error(&AssistError::CapabilityDenied(AssistCapability::Draft)).status(),
            StatusCode::FORBIDDEN
        );
        assert_eq!(
            assist_error(&AssistError::RateLimited).status(),
            StatusCode::TOO_MANY_REQUESTS
        );
        assert_eq!(
            assist_error(&AssistError::Endpoint("boom".into())).status(),
            StatusCode::BAD_GATEWAY
        );
    }

    /// A fake adapter that records the redacted payload it was handed + its host, so
    /// the test can assert E2EE content never reached it (the server-proxy path).
    struct SpyAdapter {
        seen: Arc<Mutex<Vec<String>>>,
    }

    #[async_trait]
    impl EndpointAdapter for SpyAdapter {
        async fn chat(&self, payload: &ChatPayload) -> AssistResult<ChatStream> {
            self.seen.lock().unwrap().push(payload.prompt.clone());
            let chunks = vec![
                Ok(StreamChunk {
                    delta: "hello".into(),
                    done: false,
                    usage: None,
                }),
                Ok(StreamChunk {
                    delta: String::new(),
                    done: true,
                    usage: None,
                }),
            ];
            Ok(futures_util::stream::iter(chunks).boxed())
        }
        async fn embed(&self, _input: &str) -> AssistResult<Vec<f32>> {
            Ok(vec![])
        }
        async fn transcribe(&self, _audio: &[u8], _mime: &str) -> AssistResult<String> {
            Ok(String::new())
        }
        fn host(&self) -> String {
            "spy.internal".into()
        }
    }

    /// The route drives the gateway, which redacts before dispatch: an E2EE-decrypted
    /// context item is NEVER present in the payload the adapter (⇒ the AI host) sees,
    /// even though the plain item is. This is the server-proxy + redaction guarantee.
    #[tokio::test]
    async fn invoke_redacts_e2ee_before_it_reaches_the_endpoint() {
        let seen = Arc::new(Mutex::new(Vec::new()));
        let gateway = AssistGateway::new(AssistConfig {
            enabled: true,
            capability_grants: vec![AssistCapability::Summarize],
            data_ceiling: DataScope {
                accounts: vec!["acct".into()],
                folders: vec![],
                include_e2ee: false,
                include_attachments: false,
            },
            adapter: Some(AdapterConfig::LocalProcess {
                program: "unused".into(),
                args: vec![],
            }),
            rate_limit_per_min: None,
        })
        .with_adapter(Arc::new(SpyAdapter { seen: seen.clone() }));

        let input = AssistInput {
            prompt: "summarize".into(),
            context: vec![
                ContextItem {
                    account: "acct".into(),
                    folder: String::new(),
                    text: "PLAIN-VISIBLE".into(),
                    kind: ContentKind::Plain,
                },
                ContextItem {
                    account: "acct".into(),
                    folder: String::new(),
                    text: "SECRET-E2EE".into(),
                    kind: ContentKind::E2eeDecrypted,
                },
            ],
        };
        let scope = DataScope {
            accounts: vec!["acct".into()],
            ..Default::default()
        };
        let mut stream = gateway
            .invoke(AssistCapability::Summarize, scope, &input)
            .await
            .expect("invoke succeeds");
        // Drain so the adapter runs.
        while stream.next().await.is_some() {}

        let payload = seen.lock().unwrap().join("\n");
        assert!(payload.contains("PLAIN-VISIBLE"), "plain content forwarded");
        assert!(
            !payload.contains("SECRET-E2EE"),
            "E2EE content must NEVER reach the endpoint by default"
        );
    }

    /// The config body the web actually keys off: a disabled gateway reports the
    /// hard-hide shape, and the legacy `enabled`/`disclosure` fields stay put.
    #[test]
    fn config_body_hides_everything_when_disabled() {
        let gateway = AssistGateway::new(AssistConfig::default());
        let body = config_body(&gateway, gateway.is_enabled());
        assert_eq!(body["availability"], json!("disabled"));
        assert_eq!(body["capabilities"], json!([]));
        assert_eq!(body["endpoint_host"], json!(null));
        assert_eq!(body["include_e2ee"], json!(false));
        assert_eq!(body["include_attachments"], json!(false));
        assert_eq!(body["enabled"], json!(false));
        assert!(body["disclosure"].is_string());
    }

    /// An enabled gateway reports the granted capabilities in the web's wire spelling
    /// plus the endpoint host, which is what the disclosure names.
    #[test]
    fn config_body_reports_grants_and_endpoint_when_enabled() {
        let gateway = AssistGateway::new(AssistConfig {
            enabled: true,
            capability_grants: vec![
                AssistCapability::Assistant,
                AssistCapability::SearchSemantic,
            ],
            ..AssistConfig::default()
        })
        .with_adapter(Arc::new(SpyAdapter {
            seen: Arc::new(Mutex::new(Vec::new())),
        }));
        let body = config_body(&gateway, gateway.is_enabled());
        assert_eq!(body["availability"], json!("enabled"));
        assert_eq!(
            body["capabilities"],
            json!(["assistant", "search-semantic"]),
            "capabilities use the kebab-case wire names the web declares"
        );
        assert_eq!(body["endpoint_host"], json!("spy.internal"));
        assert_eq!(
            body["include_e2ee"],
            json!(false),
            "the default ceiling still excludes E2EE"
        );
    }

    /// Build a canned adapter stream from token runs.
    fn canned(parts: &[&str]) -> ChatStream {
        let mut chunks: Vec<mw_assist::Result<StreamChunk>> = parts
            .iter()
            .map(|p| {
                Ok(StreamChunk {
                    delta: (*p).to_string(),
                    done: false,
                    usage: None,
                })
            })
            .collect();
        chunks.push(Ok(StreamChunk {
            delta: String::new(),
            done: true,
            usage: None,
        }));
        futures_util::stream::iter(chunks).boxed()
    }

    async fn frames_of(stream: ChatStream, cap: AssistCapability) -> Vec<Frame> {
        invoke_frames(
            stream,
            ProposalFilter::for_capability(cap),
            InvokeDisclosure {
                endpoint_host: "spy.internal".into(),
                sent: vec!["your prompt".into()],
                withheld: vec!["1 attachment(s)".into()],
            },
        )
        .collect()
        .await
    }

    /// The full `/api/assist/invoke` contract on one assistant turn: the disclosure
    /// leads, the proposal block never reaches the user as text, and the terminal
    /// `done` frame carries the proposals for human review.
    #[tokio::test]
    async fn invoke_frames_emit_disclosure_then_deltas_then_actions() {
        let stream = canned(&[
            "I can look ",
            "that up.\n<<<MW_",
            "ACTIONS\n[{\"tool\":\"mail.search\",\"summary\":\"Search for Bob\"}]",
        ]);
        let frames = frames_of(stream, AssistCapability::Assistant).await;

        assert_eq!(
            frames[0].0,
            Some("disclosure"),
            "disclosure leads the stream"
        );
        let disclosure: serde_json::Value = serde_json::from_str(&frames[0].1).unwrap();
        assert_eq!(disclosure["endpoint_host"], json!("spy.internal"));
        assert_eq!(disclosure["withheld"], json!(["1 attachment(s)"]));

        let text: String = frames
            .iter()
            .filter(|(name, _)| name.is_none())
            .map(|(_, data)| {
                serde_json::from_str::<serde_json::Value>(data).unwrap()["delta"]
                    .as_str()
                    .unwrap()
                    .to_string()
            })
            .collect();
        assert_eq!(text, "I can look that up.\n");
        assert!(
            !text.contains("MW_ACTIONS") && !text.contains("mail.search"),
            "the proposal block is never shown as prose"
        );

        let last = frames.last().expect("terminal frame");
        assert_eq!(last.0, Some("done"));
        let done: serde_json::Value = serde_json::from_str(&last.1).unwrap();
        assert_eq!(done["actions"][0]["tool"], json!("mail.search"));
        assert_eq!(done["actions"][0]["id"], json!("act-1"));
        assert_eq!(done["actions"][0]["would_send"], json!(false));
    }

    /// A non-assistant capability streams its text verbatim and proposes nothing.
    #[tokio::test]
    async fn non_assistant_capabilities_propose_nothing() {
        let frames = frames_of(canned(&["Summary."]), AssistCapability::Summarize).await;
        let last = frames.last().expect("terminal frame");
        assert_eq!(last.0, Some("done"));
        assert_eq!(
            serde_json::from_str::<serde_json::Value>(&last.1).unwrap()["actions"],
            json!([])
        );
    }

    /// A mid-stream transport failure ends the stream with the coarse `error` frame —
    /// no adapter internals, no content, and no terminal `done`.
    #[tokio::test]
    async fn a_stream_error_terminates_with_the_error_frame() {
        let chunks: Vec<mw_assist::Result<StreamChunk>> = vec![
            Ok(StreamChunk {
                delta: "partial".into(),
                done: false,
                usage: None,
            }),
            Err(AssistError::Endpoint("secret adapter detail".into())),
        ];
        let frames = frames_of(
            futures_util::stream::iter(chunks).boxed(),
            AssistCapability::Assistant,
        )
        .await;
        let last = frames.last().expect("terminal frame");
        assert_eq!(last.0, Some("error"));
        assert!(
            !last.1.contains("secret adapter detail"),
            "adapter internals never reach the browser"
        );
    }

    #[tokio::test]
    async fn disabled_gateway_reports_disabled() {
        let gateway = AssistGateway::new(AssistConfig::default());
        assert!(!gateway.is_enabled());
        // `invoke`'s Ok type (ChatStream) is not Debug, so match rather than unwrap.
        let result = gateway
            .invoke(
                AssistCapability::Draft,
                DataScope::default(),
                &AssistInput::prompt("x"),
            )
            .await;
        assert!(matches!(result, Err(AssistError::Disabled)));
    }
}
