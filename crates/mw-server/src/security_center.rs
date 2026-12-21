//! Account security history, remembered devices, and persisted session policy.
use crate::AppState;
use axum::extract::{Query, State};
use axum::http::{Extensions, HeaderMap, StatusCode, header};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use mw_store::{RememberedDevice, SessionDevice, SigninEvent};
use rand::RngCore;
use serde::Deserialize;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};

pub(crate) mod device_recognition;

pub(crate) const REMEMBER_COOKIE: &str = "mw_remembered_device";
#[derive(Debug, Clone)]
pub(crate) struct Policy {
    pub max_sessions: usize,
    pub idle_secs: u64,
    pub absolute_secs: u64,
    pub remember_days: u64,
    pub passkeys_enabled: bool,
    pub required: bool,
    pub pending_secs: u64,
    pub max_attempts: u32,
    /// t39-e6: attachment / UV / resident-key / grandfathering / last-factor rules.
    pub passkey: crate::twofa_routes::passkey_policy::PasskeyPolicy,
}
fn error(what: &str, e: impl std::fmt::Display) -> Response {
    tracing::error!("security centre {what}: {e}");
    (StatusCode::SERVICE_UNAVAILABLE,Json(json!({"code":"securityUnavailable","error":"Security information is temporarily unavailable."}))).into_response()
}
/// Only the two live timeout settings needed by authenticated requests.
/// The full login/2FA policy is deliberately kept for its existing callers.
#[derive(Debug, PartialEq, Eq)]
pub(crate) struct ClockPolicy {
    pub(crate) idle_secs: u64,
    pub(crate) absolute_secs: u64,
}
async fn clock_policy(
    store: &mw_store::Store,
    account: &str,
    address: &str,
    idle_cap: u64,
    absolute_cap: u64,
) -> Result<ClockPolicy, mw_store::StoreError> {
    let subject = mw_store::settings_policy::SettingSubject {
        personal_owner: None,
        domain: address.rsplit_once('@').map_or("", |(_, domain)| domain),
        account_id: account,
        address,
    };
    // New database-backed witness on every call; never retained across requests.
    let revision = store.settings_read_revision().await?;
    let values = crate::settings_registry::effective_all_at_revision(
        store,
        &subject,
        |def| matches!(def.key, "session.idleSecs" | "session.absoluteSecs"),
        &revision,
    )
    .await?;
    Ok(clock_policy_from_values(&values, idle_cap, absolute_cap))
}
/// Shared pure timeout interpretation. Supplied policy data must already have
/// been resolved at the fresh admission revision.
pub(crate) fn clock_policy_from_values(
    values: &[crate::settings_registry::Effective],
    idle_cap: u64,
    absolute_cap: u64,
) -> ClockPolicy {
    let value = |key: &str, fallback: Value| {
        values
            .iter()
            .find(|value| value.key == key)
            .map_or(fallback, |entry| entry.value.clone())
    };
    ClockPolicy {
        idle_secs: value(
            "session.idleSecs",
            json!(crate::hardening::MAILBOX_IDLE_SECS),
        )
        .as_u64()
        .unwrap_or(crate::hardening::MAILBOX_IDLE_SECS)
        .min(idle_cap),
        absolute_secs: crate::hardening::mailbox_absolute_secs(
            value("session.absoluteSecs", json!(0))
                .as_u64()
                .unwrap_or(crate::hardening::MAILBOX_ABSOLUTE_CAP_SECS),
            absolute_cap,
        ),
    }
}

pub(crate) async fn policy(
    state: &AppState,
    account: &str,
    address: &str,
) -> Result<Policy, Response> {
    let domain = address.rsplit_once('@').map_or("", |(_, d)| d);
    let subject = mw_store::settings_policy::SettingSubject {
        personal_owner: None,
        domain,
        account_id: account,
        address,
    };
    async fn value(
        state: &AppState,
        key: &str,
        subject: &mw_store::settings_policy::SettingSubject<'_>,
        fallback: Value,
    ) -> Result<Value, Response> {
        crate::settings_registry::effective_for(&state.store, key, subject)
            .await
            .map(|v| v.map_or(fallback, |v| v.value))
            .map_err(|e| error("policy", e))
    }
    Ok(Policy {
        max_sessions: value(state, "session.maxConcurrent", &subject, json!(10))
            .await?
            .as_u64()
            .unwrap_or(10)
            .clamp(1, 100) as usize,
        idle_secs: value(
            state,
            "session.idleSecs",
            &subject,
            json!(crate::hardening::MAILBOX_IDLE_SECS),
        )
        .await?
        .as_u64()
        .unwrap_or(crate::hardening::MAILBOX_IDLE_SECS)
        .min(state.hardening.idle_timeout.as_secs()),
        absolute_secs: crate::hardening::mailbox_absolute_secs(
            value(state, "session.absoluteSecs", &subject, json!(0))
                .await?
                .as_u64()
                .unwrap_or(crate::hardening::MAILBOX_ABSOLUTE_CAP_SECS),
            state.hardening.absolute_timeout.as_secs(),
        ),
        remember_days: value(state, "twofa.rememberDays", &subject, json!(0))
            .await?
            .as_u64()
            .unwrap_or(0)
            .min(90),
        passkeys_enabled: value(state, "twofa.passkeysEnabled", &subject, json!(true))
            .await?
            .as_bool()
            .unwrap_or(false),
        required: value(state, "twofa.required", &subject, json!(false))
            .await?
            .as_bool()
            .unwrap_or(true),
        pending_secs: value(state, "twofa.pendingTtlSecs", &subject, json!(300))
            .await?
            .as_u64()
            .unwrap_or(300)
            .clamp(60, 900),
        max_attempts: value(state, "twofa.maxAttempts", &subject, json!(5))
            .await?
            .as_u64()
            .unwrap_or(5)
            .clamp(3, 10) as u32,
        passkey: {
            use crate::twofa_routes::passkey_policy as pp;
            let text = |v: Value| v.as_str().unwrap_or_default().to_string();
            pp::PasskeyPolicy {
                attachment: pp::parse_attachment(&text(
                    value(state, "twofa.passkeyAttachment", &subject, json!("any")).await?,
                )),
                user_verification: pp::parse_requirement(
                    &text(
                        value(
                            state,
                            "twofa.passkeyUserVerification",
                            &subject,
                            json!("preferred"),
                        )
                        .await?,
                    ),
                    pp::Requirement::Preferred,
                ),
                resident_key: pp::parse_requirement(
                    &text(
                        value(
                            state,
                            "twofa.passkeyResidentKey",
                            &subject,
                            json!("discouraged"),
                        )
                        .await?,
                    ),
                    pp::Requirement::Discouraged,
                ),
                legacy: pp::parse_legacy(&text(
                    value(state, "twofa.passkeyLegacy", &subject, json!("allow")).await?,
                )),
                last_factor: pp::parse_last_factor(&text(
                    value(state, "twofa.lastFactorRemoval", &subject, json!("allow")).await?,
                )),
            }
            .with_engine_floor(state.engine.is_some())
        },
    })
}
fn bounded(value: &str, max: usize) -> String {
    value
        .chars()
        .filter(|c| !c.is_control())
        .take(max)
        .collect()
}
pub(crate) fn device(
    headers: &HeaderMap,
    ext: &Extensions,
    client_type: Option<&str>,
) -> SessionDevice {
    let read = |key: &str, max| {
        bounded(
            headers
                .get(key)
                .and_then(|v| v.to_str().ok())
                .unwrap_or_default(),
            max,
        )
    };
    SessionDevice {
        user_agent: read("user-agent", 512),
        ip: crate::scope_mw::proxy::client_ip(headers, ext)
            .map(|v| v.to_string())
            .unwrap_or_default(),
        client_type: bounded(client_type.unwrap_or("browser"), 32),
        device_label: String::new(),
        client_version: read("x-mailwoman-client", 128),
        recognition_hash: device_recognition::request_fingerprint(headers, ext),
    }
}
pub(crate) async fn record_login(
    state: &AppState,
    id: &str,
    account: &str,
    address: &str,
    device: &SessionDevice,
    method: &str,
) -> Result<(), Response> {
    // Per-account country policy (off by default): after credentials are proven,
    // before the session is kept. The caller deletes the session on `Err`.
    crate::account_signin_geo::check_signin(state, account, address, device, method).await?;
    let canonical = state
        .store
        .canonical_policy_address(address)
        .await
        .map_err(|e| error("directory identity", e))?;
    // Alias resolution selects policy and transport, not the user's identity.
    let normalized = address.trim().to_lowercase();
    let identity = if let Some((local, domain)) = normalized.rsplit_once('@') {
        format!(
            "{local}@{}",
            crate::domain_config::normalize_domain(domain)
                .map_err(|e| error("directory identity", e))?
        )
    } else {
        normalized
    };
    let (local, domain) = identity.rsplit_once('@').unwrap_or((&identity, ""));
    let registered = state
        .store
        .register_successful_signin_with_policy(
            mw_store::user_directory::SuccessfulSignin {
                account_id: account,
                address: &identity,
                domain,
                local_part: local,
                mode: if method == "sso" {
                    "sso"
                } else if method == "header" {
                    "header"
                } else if state.engine.is_some() {
                    "engine"
                } else {
                    "proxy"
                },
                now: chrono::Utc::now().timestamp(),
            },
            &canonical,
        )
        .await
        .map_err(|e| error("directory registration", e))?;
    if !registered {
        return Err((
            StatusCode::FORBIDDEN,
            Json(json!({"error":"account unavailable"})),
        )
            .into_response());
    }
    state
        .store
        .remember_feature_subject(id)
        .await
        .map_err(|e| error("feature profile identity", e))?;
    let policy = policy(state, account, address).await?;
    state
        .store
        .set_session_authentication(id, method)
        .await
        .map_err(|e| error("authentication method", e))?;
    let revoked = state
        .store
        .record_session_device(id, account, device, policy.max_sessions)
        .await
        .map_err(|e| error("session metadata", e))?;
    for old in &revoked {
        state.sessions.forget(old);
        state.step_up.forget_user(old);
    }
    if !revoked.is_empty() {
        crate::request_inputs::snapshot::expedite(state);
    } // t34: sessions over the cap deleted
    if !revoked.is_empty() {
        crate::audit::security_event(
            state,
            crate::audit::SecurityEvent::user(account, "session-cap-revoked")
                .detail(json!({"count":revoked.len()})),
        )
        .await;
    }
    let country = device
        .ip
        .parse()
        .ok()
        .and_then(mw_engine::security::country_for_ip);
    let previous = state
        .store
        .signin_history(account, i64::MAX, Some("success"), 500)
        .await
        .map_err(|e| error("history", e))?;
    let new_device = match device.recognition_hash.as_deref() {
        Some(fingerprint) => state
            .store
            .register_browser_device(id, fingerprint, chrono::Utc::now().timestamp())
            .await
            .map_err(|e| error("browser recognition", e))?,
        // Background linked-account renewal has no browser evidence. Never infer
        // a device from its agent string or network address.
        None => false,
    };
    let new_country = country.as_ref().is_some_and(|country| {
        !previous
            .iter()
            .any(|event| event.geo_country.as_ref() == Some(country))
    });
    let event = SigninEvent {
        id: uuid::Uuid::new_v4().to_string(),
        account_id: Some(account.into()),
        username_attempted: address.into(),
        ts: chrono::Utc::now().timestamp(),
        result: "success".into(),
        method: method.into(),
        ip: device.ip.clone(),
        user_agent: device.user_agent.clone(),
        geo_country: country,
        reason: String::new(),
    };
    crate::auth_logs::record(
        state,
        &event,
        mw_store::AuthSurface::Webmail,
        Some(if state.engine.is_some() {
            "engine"
        } else {
            "jmap"
        }),
    )
    .await;
    crate::account_signin_geo::record_success(state, account, address, device).await;
    let context = crate::security_alerts::evidence::Evidence::capture(
        state,
        id,
        device,
        device.recognition_hash.as_ref().map(|_| !new_device),
        Some(method),
    )
    .await;
    if device.client_type != "linked"
        && let Some(owner) = &context.subject
    {
        crate::notification_center::emit(
            state,
            owner,
            "login",
            "success",
            "info",
            Some(context.clone()),
        )
        .await;
    }
    if new_device {
        crate::alerts::emit_with_context(
            state,
            account,
            crate::alerts::AlertKind::NewDevice,
            json!({"context":context}),
            Some(context.clone()),
        )
        .await;
    }
    if new_country {
        crate::alerts::emit_with_context(
            state,
            account,
            crate::alerts::AlertKind::NewCountry,
            json!({"context":context}),
            Some(context),
        )
        .await;
    }
    Ok(())
}
/// Persisted activity is separate from last_seen: polling cannot extend idle life.
/// Neither restarts nor token rotation reset the original sign-in clock.
pub(crate) async fn enforce_session(
    state: &AppState,
    session: &mw_store::Session,
) -> Result<(), Response> {
    match state
        .store
        .linked_session_kind(&session.id)
        .await
        .map_err(|e| error("session authority", e))?
    {
        Some(0) => {}
        Some(2) => crate::linked_accounts::enforce_context(state, session).await?,
        _ => return Err(crate::unauthorized()),
    }
    enforce_session_clock(state, session).await
}
pub(crate) async fn enforce_session_clock(
    state: &AppState,
    session: &mw_store::Session,
) -> Result<(), Response> {
    enforce_session_clock_with(state, session, None).await
}
/// [`enforce_session_clock`] with the clocks the caller read in the same
/// statement as the session row (`Store::authed_session_unit`), in place of a
/// second read of that row. Published inputs still take precedence.
pub(crate) async fn enforce_session_clock_with(
    state: &AppState,
    session: &mw_store::Session,
    read: Option<(String, String)>,
) -> Result<(), Response> {
    let inputs = crate::request_inputs::current(&state.store)
        .await
        .filter(|inputs| inputs.matches_session(session));
    let policy = if let Some(inputs) = &inputs {
        inputs
            .clock_policy(state)
            .map_err(|cause| error("policy", cause))?
    } else {
        clock_policy(
            &state.store,
            &session.account_id,
            &session.username,
            state.hardening.idle_timeout.as_secs(),
            state.hardening.absolute_timeout.as_secs(),
        )
        .await
        .map_err(|cause| error("policy", cause))?
    };
    let clocks = if let Some(inputs) = &inputs {
        inputs.source().map(|source| {
            let (created, activity) = source.clocks();
            (created.to_owned(), activity.to_owned())
        })
    } else if let Some(read) = read {
        Some(read)
    } else {
        state
            .store
            .session_activity_clock(&session.id)
            .await
            .map_err(|e| error("session clock", e))?
    };
    let Some((created, activity)) = clocks else {
        return Err(crate::unauthorized());
    };
    if session_deadline_passed(
        &created,
        &activity,
        chrono::Utc::now(),
        policy.idle_secs,
        policy.absolute_secs,
    ) {
        let _ = state.store.delete_session(&session.id).await;
        let _ = state
            .store
            .delete_native_session(&crate::push_relay::hash_token(&session.id))
            .await;
        state.sessions.forget(&session.id);
        state.step_up.forget_user(&session.id);
        return Err(crate::session_expired());
    }
    Ok(())
}
pub(crate) fn session_deadline_passed(
    created: &str,
    activity: &str,
    now: chrono::DateTime<chrono::Utc>,
    idle_secs: u64,
    absolute_secs: u64,
) -> bool {
    session_remaining_secs(created, activity, now, idle_secs, absolute_secs) == 0
}

/// Remaining cookie/session lifetime, with the same clocks as authentication.
fn session_remaining_secs(
    created: &str,
    activity: &str,
    now: chrono::DateTime<chrono::Utc>,
    idle_secs: u64,
    absolute_secs: u64,
) -> u64 {
    let elapsed = |value: &str| {
        chrono::DateTime::parse_from_rfc3339(value)
            .ok()
            .map(|time| {
                (now - time.with_timezone(&chrono::Utc))
                    .num_seconds()
                    .max(0) as u64
            })
    };
    let (Some(created_age), Some(idle_age)) = (elapsed(created), elapsed(activity)) else {
        return 0;
    };
    let idle = idle_secs.saturating_sub(idle_age);
    if absolute_secs == 0 {
        idle
    } else {
        idle.min(
            absolute_secs
                .min(crate::hardening::MAILBOX_ABSOLUTE_CAP_SECS)
                .saturating_sub(created_age),
        )
    }
}

/// Only mailbox cookies become persistent; console cookie policy is separate.
pub(crate) async fn mailbox_cookies(
    state: &AppState,
    id: &str,
) -> Result<[axum::http::HeaderValue; 2], Response> {
    mailbox_cookie_lease(state, id)
        .await
        .map(|(cookies, _)| cookies)
}

async fn mailbox_cookie_lease(
    state: &AppState,
    id: &str,
) -> Result<([axum::http::HeaderValue; 2], u64), Response> {
    let session = state
        .store
        .get_primary_session(id)
        .await
        .map_err(|_| crate::unauthorized())?;
    let policy = policy(state, &session.account_id, &session.username).await?;
    let (created, activity) = state
        .store
        .session_activity_clock(id)
        .await
        .map_err(|cause| error("session cookie clock", cause))?
        .ok_or_else(crate::unauthorized)?;
    let ttl = session_remaining_secs(
        &created,
        &activity,
        chrono::Utc::now(),
        policy.idle_secs,
        policy.absolute_secs,
    );
    if ttl == 0 {
        return Err(crate::session_expired());
    }
    let csrf = state.store.session_csrf_token(id);
    let csrf_cookie = crate::csrf_cookie(&csrf, state.cookie_secure);
    Ok((
        [
            crate::session_cookie(id, state.cookie_secure, ttl),
            axum::http::HeaderValue::from_str(&format!(
                "{}; Max-Age={ttl}",
                csrf_cookie.to_str().expect("cookie is ASCII")
            ))
            .expect("cookie is ASCII"),
        ],
        ttl,
    ))
}

/// Explicit foreground interaction only; normal authenticated requests update
/// request telemetry but never this idle clock. No account or timestamp input.
async fn renew_activity(State(state): State<AppState>, headers: HeaderMap) -> Response {
    let session = match crate::authed(&state, &headers).await {
        Ok(session) => session,
        Err(response) => return response,
    };
    match crate::linked_accounts::record_activity(
        &state,
        &session,
        &chrono::Utc::now().to_rfc3339(),
    )
    .await
    {
        Ok(true) => {
            let mut body = json!({"ok":true});
            let mut issued = None;
            // A selected linked context must never replace the primary browser
            // cookie. Bearer-authenticated clients receive no browser cookies.
            if !headers.contains_key(header::AUTHORIZATION)
                && let Some(id) = crate::cookie_value(&headers)
            {
                // FRAME is server-owned, bound to the freshly authenticated
                // primary actor. No request header can suppress cookie delivery.
                if crate::websocket_actions::webmail_frame_for(&id) {
                    body["cookieRefreshRequired"] = json!(true);
                } else {
                    match mailbox_cookie_lease(&state, &id).await {
                        Ok((cookies, ttl)) => {
                            issued = Some(cookies);
                            body["cookieMaxAgeSecs"] = json!(ttl);
                        }
                        Err(response) => return response,
                    }
                }
            }
            let mut response =
                ([(header::CACHE_CONTROL, "private, no-store")], Json(body)).into_response();
            if let Some(cookies) = issued {
                for cookie in cookies {
                    response.headers_mut().append(header::SET_COOKIE, cookie);
                }
            }
            response
        }
        Ok(false) => crate::unauthorized(),
        Err(error) => self::error("session activity", error),
    }
}

/// Browser cookie completion only. It reads the persisted activity deadline;
/// neither this control nor retries can renew an idle session by themselves.
async fn refresh_session_cookies(State(state): State<AppState>, headers: HeaderMap) -> Response {
    if crate::websocket_actions::has_frame_actor() {
        return StatusCode::CONFLICT.into_response();
    }
    if let Err(response) = crate::authed(&state, &headers).await {
        return response;
    }
    if headers.contains_key(header::AUTHORIZATION) {
        return (
            [(header::CACHE_CONTROL, "private, no-store")],
            Json(json!({"ok":true})),
        )
            .into_response();
    }
    let Some(id) = crate::cookie_value(&headers) else {
        return crate::unauthorized();
    };
    let (cookies, ttl) = match mailbox_cookie_lease(&state, &id).await {
        Ok(value) => value,
        Err(response) => return response,
    };
    let mut response = (
        [(header::CACHE_CONTROL, "private, no-store")],
        Json(json!({"ok":true,"cookieMaxAgeSecs":ttl})),
    )
        .into_response();
    for cookie in cookies {
        response.headers_mut().append(header::SET_COOKIE, cookie);
    }
    response
}

pub(crate) fn router() -> Router<AppState> {
    Router::new()
        .route("/api/account/session/activity", post(renew_activity))
        .route(
            "/api/account/session/cookies",
            post(refresh_session_cookies),
        )
        .route("/api/account/security/history", get(history))
        .route("/api/account/security/activity", get(activity))
        .route(
            "/api/account/security/remembered-devices",
            get(remembered).post(remember),
        )
        .route(
            "/api/account/security/remembered-devices/revoke",
            post(revoke_remembered),
        )
}
#[derive(Default, Deserialize)]
struct HistoryQuery {
    before: Option<i64>,
    result: Option<String>,
    limit: Option<u32>,
    export: Option<bool>,
}
async fn history(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(query): Query<HistoryQuery>,
) -> Response {
    let session = match crate::authed(&state, &headers).await {
        Ok(s) => s,
        Err(r) => return r,
    };
    if query.export == Some(true)
        && let Err(r) =
            crate::step_up::require_user(&state, &session, crate::step_up::StepUpAction::DataExport)
                .await
    {
        return r;
    }
    if query
        .result
        .as_deref()
        .is_some_and(|r| !["success", "failure", "blocked"].contains(&r))
    {
        return StatusCode::BAD_REQUEST.into_response();
    }
    match state
        .store
        .signin_history(
            &session.account_id,
            query.before.unwrap_or(i64::MAX),
            query.result.as_deref(),
            query.limit.unwrap_or(100),
        )
        .await
    {
        Ok(events) => Json(json!({"events":events})).into_response(),
        Err(e) => error("history", e),
    }
}
async fn activity(State(state): State<AppState>, headers: HeaderMap) -> Response {
    let session = match crate::authed(&state, &headers).await {
        Ok(s) => s,
        Err(r) => return r,
    };
    match state.store.account_activity(&session.account_id,100).await {
        Ok(events)=>Json(json!({"events":events.into_iter().map(|e|json!({"id":e.id,"timestamp":e.ts,"actor":e.actor,"action":e.action,"target":e.target,"detail":serde_json::from_str::<Value>(&e.detail_json).unwrap_or(Value::Null)})).collect::<Vec<_>>()})).into_response(),Err(e)=>error("activity",e),
    }
}
async fn remembered(State(state): State<AppState>, headers: HeaderMap) -> Response {
    let session = match crate::authed(&state, &headers).await {
        Ok(s) => s,
        Err(r) => return r,
    };
    match state
        .store
        .remembered_devices(&session.account_id, chrono::Utc::now().timestamp())
        .await
    {
        Ok(devices) => Json(json!({"devices":devices})).into_response(),
        Err(e) => error("remembered devices", e),
    }
}
#[derive(Deserialize)]
struct RememberRequest {
    label: String,
}
async fn remember(
    State(state): State<AppState>,
    headers: HeaderMap,
    ext: Extensions,
    Json(body): Json<RememberRequest>,
) -> Response {
    let session = match crate::authed(&state, &headers).await {
        Ok(s) => s,
        Err(r) => return r,
    };
    if let Err(r) = crate::step_up::require_user(
        &state,
        &session,
        crate::step_up::StepUpAction::TwoFactorDisable,
    )
    .await
    {
        return r;
    }
    let policy = match policy(&state, &session.account_id, &session.username).await {
        Ok(p) => p,
        Err(r) => return r,
    };
    if policy.remember_days == 0 {
        return (
            StatusCode::FORBIDDEN,
            Json(json!({"code":"rememberedDevicesDisabled"})),
        )
            .into_response();
    }
    let label = bounded(body.label.trim(), 128);
    if label.is_empty() {
        return StatusCode::BAD_REQUEST.into_response();
    }
    let fingerprint = match crate::step_up::factor_fingerprint(&state, &session).await {
        Ok(v) => v,
        Err(e) => return error("factors", e),
    };
    let mut bytes = [0u8; 32];
    rand::thread_rng().fill_bytes(&mut bytes);
    let token: String = bytes.iter().map(|b| format!("{b:02x}")).collect();
    let hash = remember_hash(&token, &fingerprint);
    let now = chrono::Utc::now().timestamp();
    let ttl = policy.remember_days * 86400;
    let row = RememberedDevice {
        id: uuid::Uuid::new_v4().to_string(),
        account_id: session.account_id.clone(),
        label,
        created_at: now,
        expires_at: now + ttl as i64,
        last_used_at: now,
    };
    if let Err(e) = state.store.put_remembered_device(&row, &hash).await {
        return error("remember device", e);
    }
    let secure = state
        .external
        .cookie_secure(state.cookie_secure, &headers, &ext);
    let cookie = format!(
        "{REMEMBER_COOKIE}={token}; HttpOnly; SameSite=Strict; Path=/; Max-Age={ttl}{}",
        if secure { "; Secure" } else { "" }
    );
    let mut response = Json(json!({"device":row})).into_response();
    response.headers_mut().append(
        header::SET_COOKIE,
        cookie.parse().expect("generated cookie"),
    );
    response
}
fn remember_hash(token: &str, fingerprint: &[u8]) -> String {
    let mut hash = Sha256::new();
    hash.update(fingerprint);
    hash.update(token.as_bytes());
    hash.finalize().iter().map(|b| format!("{b:02x}")).collect()
}
pub(crate) async fn remembered_login(
    state: &AppState,
    headers: &HeaderMap,
    session: &mw_store::Session,
) -> Result<bool, Response> {
    if policy(state, &session.account_id, &session.username)
        .await?
        .remember_days
        == 0
    {
        return Ok(false);
    }
    let Some(token) = crate::hardening::cookie(headers, REMEMBER_COOKIE) else {
        return Ok(false);
    };
    if token.len() != 64 || !token.bytes().all(|b| b.is_ascii_hexdigit()) {
        return Ok(false);
    }
    let fingerprint = crate::step_up::factor_fingerprint(state, session)
        .await
        .map_err(|e| error("factors", e))?;
    state
        .store
        .use_remembered_device(
            &session.account_id,
            &remember_hash(&token, &fingerprint),
            chrono::Utc::now().timestamp(),
        )
        .await
        .map_err(|e| error("remembered device", e))
}
#[derive(Deserialize)]
struct RevokeRemembered {
    id: String,
}
async fn revoke_remembered(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<RevokeRemembered>,
) -> Response {
    let session = match crate::authed(&state, &headers).await {
        Ok(s) => s,
        Err(r) => return r,
    };
    match state
        .store
        .revoke_remembered_device(&session.account_id, &body.id)
        .await
    {
        Ok(true) => Json(json!({"ok":true})).into_response(),
        Ok(false) => StatusCode::NOT_FOUND.into_response(),
        Err(e) => error("revoke device", e),
    }
}

/// The Overview's mini dashboard (t97).
#[path = "security_dashboard.rs"]
mod dashboard;
pub(crate) use dashboard::mask_ip;

pub(crate) fn register_admin(r: &mut impl crate::admin_router::AdminRegistrar) {
    use crate::capabilities::Capability;
    use axum::http::Method;
    dashboard::register(r);
    r.admin_endpoint(
        Method::GET,
        "/security/posture",
        Capability::SecurityRead,
        admin_posture,
    );
    r.admin_endpoint(
        Method::GET,
        "/sessions",
        Capability::SessionsRead,
        admin_sessions,
    );
    r.admin_endpoint(
        Method::POST,
        "/sessions/revoke",
        Capability::SessionsRevoke,
        admin_revoke,
    );
}

async fn admin_posture(
    State(state): State<AppState>,
    _ctx: crate::admin_ctx::AdminCtx,
) -> Response {
    let cutoff = (chrono::Utc::now() - chrono::Duration::days(90)).to_rfc3339();
    match state.store.security_posture_counts(&cutoff).await {
        Ok(mut value) => {
            value["upstreamAllowlistConfigured"] = json!(
                state.security.jmap_upstreams.is_some()
                    || state.security.upstream_default.is_some()
            );
            value["environmentAdminLoginEnabled"] = json!(
                state.v6.admin_username.is_some()
                    && std::env::var("MW_ADMIN_ENV_LOGIN").as_deref() != Ok("off")
            );
            Json(value).into_response()
        }
        Err(e) => error("security posture", e),
    }
}
#[derive(Default, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct SessionFilter {
    account_id: Option<String>,
    domain: Option<String>,
    client_type: Option<String>,
    handle: Option<String>,
}
fn matches_session(
    ctx: &crate::admin_ctx::AdminCtx,
    filter: &SessionFilter,
    row: &mw_store::SecuritySession,
) -> bool {
    let domain = row
        .username
        .rsplit_once('@')
        .map_or("", |(_, d)| d)
        .to_ascii_lowercase();
    ctx.require_domain(&domain).is_ok()
        && filter
            .account_id
            .as_ref()
            .is_none_or(|v| v == &row.account_id)
        && filter
            .domain
            .as_ref()
            .is_none_or(|v| v.eq_ignore_ascii_case(&domain))
        && filter
            .client_type
            .as_ref()
            .is_none_or(|v| v == &row.device.client_type)
        && filter.handle.as_ref().is_none_or(|v| v == &row.handle)
}
/// How the owner of `row`'s account has `privacy.sessions.showLinkedOrigin` set
/// (global, domain, then the user's own value). Fails closed to `hidden`.
async fn linked_origin_mode(state: &AppState, row: &mw_store::SecuritySession) -> String {
    let domain = row
        .username
        .rsplit_once('@')
        .map_or(String::new(), |(_, d)| d.to_ascii_lowercase());
    let subject = mw_store::settings_policy::SettingSubject {
        personal_owner: None,
        domain: &domain,
        account_id: &row.account_id,
        address: &row.username,
    };
    match crate::settings_registry::effective_for(
        &state.store,
        "privacy.sessions.showLinkedOrigin",
        &subject,
    )
    .await
    {
        Ok(Some(v)) => v.value.as_str().unwrap_or("hidden").to_owned(),
        _ => "hidden".to_owned(),
    }
}
/// `a***@example.com`: the first character and the domain are kept.
fn mask_origin(email: &str) -> String {
    match email.rsplit_once('@') {
        Some((local, domain)) => {
            format!("{}***@{domain}", local.chars().take(1).collect::<String>())
        }
        None => email.chars().take(1).collect::<String>() + "***",
    }
}
/// One row of the administrator's session listing. A linked-mailbox row names the
/// account it comes from only when the administrator may read that account
/// (`users.read` for the origin's domain) and the owner's
/// `privacy.sessions.showLinkedOrigin` allows it: `full` shows the address, the
/// origin account id (for the "Open origin account" link) and the origin session's
/// device label; `masked-local-part` shows the masked address only; `hidden`
/// shows that the session is linked and nothing about where it came from.
fn admin_session_view(
    ctx: &crate::admin_ctx::AdminCtx,
    row: &mw_store::SecuritySession,
    mode: &str,
) -> Value {
    let mut out = serde_json::to_value(row).unwrap_or_else(|_| json!({}));
    let (Some(linked), Some(object)) = (&row.linked, out.as_object_mut()) else {
        return out;
    };
    object.insert("linkKind".into(), json!("linked"));
    if mode == "hidden" {
        return out;
    }
    object.insert("targetEmail".into(), json!(row.username));
    object.insert("originRemoved".into(), json!(linked.origin_email.is_none()));
    if let Some(created) = linked.link_created_at {
        object.insert("linkCreatedAt".into(), json!(created));
    }
    let Some(email) = &linked.origin_email else {
        return out;
    };
    let origin_domain = email
        .rsplit_once('@')
        .map_or("", |(_, d)| d)
        .to_ascii_lowercase();
    if ctx
        .require_domain_for(crate::capabilities::Capability::UsersRead, &origin_domain)
        .is_err()
    {
        object.insert("originRestricted".into(), json!(true));
        return out;
    }
    if mode == "masked-local-part" {
        object.insert("originEmail".into(), json!(mask_origin(email)));
        return out;
    }
    object.insert("originEmail".into(), json!(email));
    if let Some(id) = &linked.origin_account_id {
        object.insert("originAccountId".into(), json!(id));
    }
    if let Some(label) = &linked.origin_device_label {
        object.insert("originDeviceLabel".into(), json!(label));
    }
    out
}
async fn admin_sessions(
    State(state): State<AppState>,
    ctx: crate::admin_ctx::AdminCtx,
    Query(filter): Query<SessionFilter>,
) -> Response {
    match state
        .store
        .list_security_sessions(filter.account_id.as_deref(), 1000)
        .await
    {
        Ok(rows) => {
            let truncated = rows.len() == 1000;
            let rows: Vec<_> = rows
                .into_iter()
                .filter(|row| matches_session(&ctx, &filter, row))
                .collect();
            let mut modes: std::collections::HashMap<String, String> = Default::default();
            let mut out = Vec::with_capacity(rows.len());
            for row in &rows {
                let mode = if row.linked.is_some() {
                    if !modes.contains_key(&row.account_id) {
                        let mode = linked_origin_mode(&state, row).await;
                        modes.insert(row.account_id.clone(), mode);
                    }
                    modes[&row.account_id].clone()
                } else {
                    "hidden".to_owned()
                };
                out.push(admin_session_view(&ctx, row, &mode));
            }
            Json(json!({"sessions":out,"truncated":truncated})).into_response()
        }
        Err(e) => error("admin sessions", e),
    }
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct RevokeSessions {
    filter: SessionFilter,
    #[serde(default = "preview_default")]
    dry_run: bool,
    /// The exact opaque handles reviewed in the preview. Never selects new sessions.
    #[serde(default)]
    handles: Vec<String>,
}
fn preview_default() -> bool {
    true
}
async fn admin_revoke(
    State(state): State<AppState>,
    ctx: crate::admin_ctx::AdminCtx,
    Json(body): Json<RevokeSessions>,
) -> Response {
    if body.handles.len() > 1000 {
        return StatusCode::PAYLOAD_TOO_LARGE.into_response();
    }
    let rows = match state
        .store
        .list_security_sessions(body.filter.account_id.as_deref(), 1000)
        .await
    {
        Ok(rows) => rows,
        Err(e) => return error("admin sessions", e),
    };
    let truncated = rows.len() == 1000;
    let rows: Vec<_> = rows
        .into_iter()
        .filter(|row| matches_session(&ctx, &body.filter, row))
        .collect();
    if body.dry_run {
        return Json(json!({"dryRun":true,"sessions":rows,"truncated":truncated})).into_response();
    }
    if body.handles.is_empty() {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({"code":"previewRequired"})),
        )
            .into_response();
    }
    let mut revoked = 0;
    for row in rows
        .into_iter()
        .filter(|row| body.handles.contains(&row.handle))
    {
        match state
            .store
            .revoke_session_by_handle(&row.account_id, &row.handle)
            .await
        {
            Ok(Some(id)) => {
                state.sessions.forget(&id);
                state.step_up.forget_user(&id);
                revoked += 1;
                crate::audit::security_event(
                    &state,
                    crate::audit::SecurityEvent::admin(&ctx.username, "session-revoked")
                        .target(format!("account:{}", row.account_id))
                        .detail(json!({"handle":row.handle})),
                )
                .await;
            }
            Ok(None) => {}
            Err(e) => return error("revoke session", e),
        }
    }
    Json(json!({"dryRun":false,"revoked":revoked})).into_response()
}

pub(crate) async fn record_failure(
    state: &AppState,
    account: Option<&str>,
    address: &str,
    device: &SessionDevice,
    method: &str,
    reason: &str,
) {
    record_failure_backend(state, account, address, device, method, reason, None).await;
}

pub(crate) async fn record_failure_backend(
    state: &AppState,
    account: Option<&str>,
    address: &str,
    device: &SessionDevice,
    method: &str,
    reason: &str,
    backend: Option<&str>,
) {
    if let Some(line) = webmail_fail2ban_line(address, &device.ip, reason) {
        tracing::warn!("{line}");
    }
    let known = if account.is_none() {
        state
            .store
            .security_account_for_address(address.trim())
            .await
            .ok()
            .flatten()
    } else {
        None
    };
    let account = account.or(known.as_deref());
    let event = SigninEvent {
        id: uuid::Uuid::new_v4().to_string(),
        account_id: account.map(str::to_owned),
        username_attempted: bounded(address, 320),
        ts: chrono::Utc::now().timestamp(),
        result: "failure".into(),
        method: bounded(method, 32),
        ip: device.ip.clone(),
        user_agent: device.user_agent.clone(),
        geo_country: device
            .ip
            .parse()
            .ok()
            .and_then(mw_engine::security::country_for_ip),
        reason: bounded(reason, 64),
    };
    crate::auth_logs::record(state, &event, mw_store::AuthSurface::Webmail, backend).await;
}

fn webmail_fail2ban_line(address: &str, ip: &str, reason: &str) -> Option<String> {
    if !crate::signin_guard::credential_rejection(reason) {
        return None;
    }
    let ip: std::net::IpAddr = ip.parse().ok()?;
    Some(mw_admin::fail2ban_line(chrono::Utc::now(), address, ip))
}
#[cfg(test)]
mod auth_log_failure_tests {
    use super::{session_deadline_passed, webmail_fail2ban_line};
    #[test]
    fn rolling_session_uses_activity_and_optional_caps_still_win() {
        let start = chrono::DateTime::parse_from_rfc3339("2026-01-01T00:00:00Z")
            .unwrap()
            .with_timezone(&chrono::Utc);
        let week = crate::hardening::MAILBOX_IDLE_SECS;
        let day_three = start + chrono::Duration::days(3);
        let day_nine = start + chrono::Duration::days(9);
        assert!(!session_deadline_passed(
            &start.to_rfc3339(),
            &day_three.to_rfc3339(),
            day_nine,
            week,
            0
        ));
        assert!(session_deadline_passed(
            &start.to_rfc3339(),
            &start.to_rfc3339(),
            day_nine,
            week,
            0
        ));
        assert!(session_deadline_passed(
            &start.to_rfc3339(),
            &day_three.to_rfc3339(),
            day_nine,
            week,
            week
        ));
        for (policy, deployment, expected) in [
            (0, 0, 0),
            (0, 3600, 3600),
            (3600, 0, 3600),
            (3600, 1800, 1800),
            (2_000_000, 0, 1_296_000),
        ] {
            assert_eq!(
                crate::hardening::mailbox_absolute_secs(policy, deployment),
                expected
            );
        }
    }
    #[test]
    fn mailbox_activity_has_fixed_absolute_cap_and_separate_idle_clock() {
        let start = chrono::DateTime::parse_from_rfc3339("2026-01-01T00:00:00Z")
            .unwrap()
            .with_timezone(&chrono::Utc);
        let created = start.to_rfc3339();
        let cap = crate::hardening::MAILBOX_ABSOLUTE_CAP_SECS;
        for day in [1, 7, 14] {
            let active = start + chrono::Duration::days(day);
            assert!(!session_deadline_passed(
                &created,
                &active.to_rfc3339(),
                active,
                1800,
                cap
            ));
        }
        let deadline = start + chrono::Duration::seconds(cap as i64);
        assert!(session_deadline_passed(
            &created,
            &deadline.to_rfc3339(),
            deadline,
            1800,
            cap * 2
        ));
        assert!(session_deadline_passed(
            &created,
            &created,
            start + chrono::Duration::seconds(1800),
            1800,
            cap
        ));
        let short = start + chrono::Duration::hours(12);
        assert!(session_deadline_passed(
            &created,
            &short.to_rfc3339(),
            short,
            1800,
            43200
        ));
        assert!(session_deadline_passed(
            "invalid", &created, start, 1800, cap
        ));
    }

    #[test]
    fn bans_only_known_credential_failures_with_resolved_source() {
        for reason in [
            "timeout",
            "tls",
            "certificate",
            "dns",
            "connect",
            "transport",
            "backend-failure",
            "not-configured",
            "domain-denied",
            "account-disabled",
            "directory-rejected",
        ] {
            assert!(webmail_fail2ban_line("user", "192.0.2.1", reason).is_none());
        }
        assert!(webmail_fail2ban_line("user", "unknown", "auth-rejected").is_none());
        for reason in ["auth-rejected", "credential-rejected", "factor_refused"] {
            let line =
                webmail_fail2ban_line("attacker\nrhost=198.51.100.2", "192.0.2.1", reason).unwrap();
            assert_eq!(line.lines().count(), 1);
            assert!(line.ends_with("rhost=192.0.2.1"));
        }
    }
}

#[cfg(test)]
mod session_scope_tests {
    use super::*;
    use crate::admin_ctx::{AdminCtx, DomainScope};
    use crate::capabilities::Capability;
    #[test]
    fn session_filter_never_expands_domain_grant() {
        let ctx = AdminCtx::with_grants(
            "operator",
            [(
                Capability::SessionsRead,
                DomainScope::Domains(["example.org".into()].into_iter().collect()),
            )]
            .into_iter()
            .collect(),
        )
        .for_route(Some(Capability::SessionsRead));
        let mut row = mw_store::SecuritySession {
            handle: "opaque".into(),
            account_id: "account".into(),
            username: "user@example.org".into(),
            created_at: String::new(),
            last_seen: String::new(),
            last_activity: String::new(),
            device: SessionDevice::default(),
            linked: None,
        };
        assert!(matches_session(&ctx, &SessionFilter::default(), &row));
        row.username = "user@other.org".into();
        assert!(!matches_session(&ctx, &SessionFilter::default(), &row));
        assert!(!matches_session(
            &ctx,
            &SessionFilter {
                domain: Some("other.org".into()),
                ..Default::default()
            },
            &row
        ));
    }
}

#[cfg(test)]
mod admin_linked_origin_tests {
    use super::*;
    use crate::admin_ctx::{AdminCtx, DomainScope};
    use crate::capabilities::Capability;
    fn linked(origin: Option<&str>) -> mw_store::SecuritySession {
        mw_store::SecuritySession {
            handle: "h".into(),
            account_id: "acct-bob".into(),
            username: "bob@other.test".into(),
            created_at: String::new(),
            last_seen: String::new(),
            last_activity: String::new(),
            device: SessionDevice::default(),
            linked: Some(mw_store::LinkedOrigin {
                origin_email: origin.map(str::to_owned),
                origin_account_id: origin.map(|_| "acct-alice".to_owned()),
                origin_device_label: origin.map(|_| "Firefox on Windows".to_owned()),
                link_created_at: Some(1_700_000_000),
            }),
        }
    }
    fn admin_for(domains: &[&str]) -> AdminCtx {
        AdminCtx::with_grants(
            "operator",
            [(
                Capability::UsersRead,
                DomainScope::Domains(domains.iter().map(|d| (*d).to_owned()).collect()),
            )]
            .into_iter()
            .collect(),
        )
        .for_route(Some(Capability::UsersRead))
    }
    #[test]
    fn an_administrator_with_users_read_for_the_origin_domain_sees_the_origin() {
        let view = admin_session_view(
            &admin_for(&["example.test"]),
            &linked(Some("alice@example.test")),
            "full",
        );
        assert_eq!(view["linkKind"], "linked");
        assert_eq!(view["originEmail"], "alice@example.test");
        assert_eq!(view["originAccountId"], "acct-alice");
        assert_eq!(view["originDeviceLabel"], "Firefox on Windows");
        assert_eq!(view["targetEmail"], "bob@other.test");
        assert_eq!(view["originRemoved"], false);
        for field in ["originIp", "originCountry", "originLocation"] {
            assert!(view.get(field).is_none(), "{field}");
        }
    }
    #[test]
    fn an_administrator_without_users_read_for_the_origin_domain_gets_no_origin() {
        let view = admin_session_view(
            &admin_for(&["other.test"]),
            &linked(Some("alice@example.test")),
            "full",
        );
        assert_eq!(view["linkKind"], "linked");
        assert_eq!(view["originRestricted"], true);
        for field in ["originEmail", "originAccountId", "originDeviceLabel"] {
            assert!(view.get(field).is_none(), "{field}");
        }
        let none = AdminCtx::with_grants("nobody", Default::default());
        let view = admin_session_view(&none, &linked(Some("alice@example.test")), "full");
        assert!(view.get("originEmail").is_none());
    }
    #[test]
    fn the_owners_setting_masks_or_hides_the_origin_for_administrators_too() {
        let admin = admin_for(&["example.test"]);
        let row = linked(Some("alice@example.test"));
        let masked = admin_session_view(&admin, &row, "masked-local-part");
        assert_eq!(masked["originEmail"], "a***@example.test");
        assert!(
            masked.get("originAccountId").is_none(),
            "a masked origin must not leak through the account link"
        );
        assert!(masked.get("originDeviceLabel").is_none());
        let hidden = admin_session_view(&admin, &row, "hidden");
        assert_eq!(hidden["linkKind"], "linked");
        for field in [
            "originEmail",
            "originAccountId",
            "originDeviceLabel",
            "targetEmail",
            "originRemoved",
            "linkCreatedAt",
        ] {
            assert!(hidden.get(field).is_none(), "{field}");
        }
    }
    #[test]
    fn a_removed_origin_is_flagged_and_a_plain_session_has_no_link_fields() {
        let admin = admin_for(&["example.test"]);
        let removed = admin_session_view(&admin, &linked(None), "full");
        assert_eq!(removed["originRemoved"], true);
        assert!(removed.get("originEmail").is_none());
        let mut plain = linked(None);
        plain.linked = None;
        let plain = admin_session_view(&admin, &plain, "full");
        for field in ["linkKind", "originEmail", "originAccountId", "targetEmail"] {
            assert!(plain.get(field).is_none(), "{field}");
        }
    }
}

#[cfg(test)]
mod clock_policy_tests {
    use super::*;
    use mw_store::{
        ServerKey, Store,
        settings_policy::{SettingPolicyRow, SettingScope, SettingValueRow},
    };
    async fn setting(store: &Store, key: &str, value: u64) {
        store
            .put_setting_policy(&SettingPolicyRow {
                key: key.into(),
                global_value: Some(value.to_string()),
                allow_user_override: true,
                global_locked: false,
                updated_by: "fixture".into(),
                updated_at: 1,
            })
            .await
            .unwrap();
    }
    #[tokio::test]
    async fn clock_policy_reads_one_fresh_revision_and_observes_next_call_changes() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let before = clock_policy(&store, "account", "user@example.org", 604800, 0)
            .await
            .unwrap();
        assert_eq!(before.idle_secs, 604800);
        let (policy, queries) = mw_store::pool_telemetry::measure_queries(clock_policy(
            &store,
            "account",
            "user@example.org",
            604800,
            0,
        ))
        .await;
        assert_eq!(policy.unwrap(), before);
        assert_eq!(
            queries.read.calls, 1,
            "warm policy must still read exactly one fresh revision: {queries:?}"
        );
        setting(&store, "session.idleSecs", 120).await;
        let after = clock_policy(&store, "account", "user@example.org", 604800, 0)
            .await
            .unwrap();
        assert_eq!(after.idle_secs, 120);
        store.close().await;
        assert!(
            clock_policy(&store, "account", "user@example.org", 604800, 0)
                .await
                .is_err()
        );
    }
    #[tokio::test]
    async fn clock_policy_keeps_domain_locks_and_deployment_caps() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        setting(&store, "session.idleSecs", 7200).await;
        setting(&store, "session.absoluteSecs", 3600).await;
        for (scope, id, value, locked) in [
            (SettingScope::Domain, "example.org", "900", true),
            (SettingScope::User, "account", "3600", false),
        ] {
            store
                .put_setting_value(&SettingValueRow {
                    scope,
                    scope_id: id.into(),
                    key: "session.idleSecs".into(),
                    value: value.into(),
                    locked,
                    updated_by: "fixture".into(),
                    updated_at: 1,
                })
                .await
                .unwrap();
        }
        let policy = clock_policy(&store, "account", "user@example.org", 1800, 7200)
            .await
            .unwrap();
        assert_eq!(
            policy,
            ClockPolicy {
                idle_secs: 900,
                absolute_secs: 3600
            }
        );
        setting(&store, "session.absoluteSecs", 0).await;
        assert_eq!(
            clock_policy(&store, "account", "user@example.org", 1800, 7200)
                .await
                .unwrap()
                .absolute_secs,
            7200
        );
        assert_eq!(
            clock_policy(&store, "account", "user@example.org", 1800, 0)
                .await
                .unwrap()
                .absolute_secs,
            0
        );
        setting(&store, "session.absoluteSecs", 2_000_000).await;
        assert_eq!(
            clock_policy(&store, "account", "user@example.org", 1800, 0)
                .await
                .unwrap()
                .absolute_secs,
            crate::hardening::MAILBOX_ABSOLUTE_CAP_SECS
        );
    }
}
