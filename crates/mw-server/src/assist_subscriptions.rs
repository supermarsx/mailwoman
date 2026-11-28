//! Own-assigned-profile subscription login. No request accepts an account ID,
//! executable, credential directory, or profile ID from the browser.
use crate::AppState;
use axum::{
    Json, Router,
    extract::State,
    http::{HeaderMap, StatusCode, header},
    response::{IntoResponse, Response},
    routing::get,
};
use mw_assist::{
    profiles::ProfileParams,
    subscriptions::{
        DeviceLogin, SubscriptionAdapter, SubscriptionConfig, SubscriptionProvider,
        SubscriptionStatus,
    },
};
use mw_store::assist_profiles::{AssistProfileRow, ProfileKey};
use serde::Deserialize;
use serde_json::json;
use std::{
    collections::HashMap,
    sync::{Arc, Mutex, OnceLock},
    time::Duration,
};

#[derive(Clone)]
struct LoginJob {
    state: &'static str,
    details: Option<DeviceLogin>,
    expires: i64,
    abort: Option<tokio::task::AbortHandle>,
    generation: Arc<()>,
}
static LOGINS: OnceLock<Mutex<HashMap<String, LoginJob>>> = OnceLock::new();
fn jobs() -> &'static Mutex<HashMap<String, LoginJob>> {
    LOGINS.get_or_init(|| Mutex::new(HashMap::new()))
}
fn problem(status: StatusCode, code: &str) -> Response {
    (
        status,
        [(header::CACHE_CONTROL, "no-store")],
        Json(json!({"code":code})),
    )
        .into_response()
}
pub(crate) fn router() -> Router<AppState> {
    Router::new()
        .route("/api/assist/subscription", get(status).delete(logout))
        .route(
            "/api/assist/subscription/login",
            axum::routing::post(login).delete(logout),
        )
}

async fn owned(
    state: &AppState,
    headers: &HeaderMap,
) -> Result<
    (
        mw_store::Session,
        Option<(AssistProfileRow, SubscriptionConfig)>,
    ),
    Response,
> {
    let mut session = crate::user_router::feature_session(state, headers, "ai_assistant").await?;
    let subject = crate::settings_routes::UserSubject::resolved(&state.store, &session)
        .await
        .map_err(|_| problem(StatusCode::SERVICE_UNAVAILABLE, "subscriptionUnavailable"))?;
    session.account_id = subject.account_id;
    crate::user_router::require_key(
        state,
        &session,
        "assistant.enabled",
        "assistant-subscription",
    )
    .await?;
    let id = crate::v7_mount::assist_profiles::assigned_id(state, &session)
        .await
        .map_err(|_| problem(StatusCode::SERVICE_UNAVAILABLE, "subscriptionUnavailable"))?;
    if id.is_empty() {
        return Ok((session, None));
    }
    let row = state
        .store
        .get_assist_profile(&id)
        .await
        .map_err(|_| problem(StatusCode::SERVICE_UNAVAILABLE, "subscriptionUnavailable"))?
        .ok_or_else(|| problem(StatusCode::NOT_FOUND, "subscriptionProfileMissing"))?;
    let params: ProfileParams = serde_json::from_str(&row.params_json)
        .map_err(|_| problem(StatusCode::SERVICE_UNAVAILABLE, "subscriptionUnavailable"))?;
    let Some(config) = params.subscription else {
        return Ok((session, None));
    };
    if config.owner_account_id != session.account_id {
        return Err(problem(StatusCode::FORBIDDEN, "subscriptionOwnerMismatch"));
    }
    config
        .validate()
        .map_err(|_| problem(StatusCode::SERVICE_UNAVAILABLE, "subscriptionUnavailable"))?;
    Ok((session, Some((row, config))))
}
async fn adapter(
    state: &AppState,
    session: &mw_store::Session,
    row: &AssistProfileRow,
    config: SubscriptionConfig,
    token: Option<String>,
) -> Result<SubscriptionAdapter, Response> {
    let token = match token {
        Some(v) => v,
        None => state
            .store
            .assist_profile_key(&row.id)
            .await
            .map_err(|_| problem(StatusCode::SERVICE_UNAVAILABLE, "subscriptionUnavailable"))?
            .unwrap_or_default(),
    };
    SubscriptionAdapter::new(
        config,
        &row.id,
        row.model.clone(),
        token,
        &crate::v7_mount::assist_local_programs(),
        &session.account_id,
    )
    .map_err(|_| problem(StatusCode::CONFLICT, "subscriptionClientNotAllowed"))
}
fn response(status: SubscriptionStatus) -> Response {
    ([(header::CACHE_CONTROL, "no-store")], Json(status)).into_response()
}
fn current_job(key: &str) -> Option<LoginJob> {
    let mut jobs = jobs().lock().ok()?;
    let now = chrono::Utc::now().timestamp();
    let expired: Vec<_> = jobs
        .iter()
        .filter(|(_, job)| job.expires < now)
        .map(|(key, _)| key.clone())
        .collect();
    for key in expired {
        if let Some(job) = jobs.remove(&key) {
            if let Some(abort) = job.abort {
                abort.abort();
            }
        }
    }
    jobs.get(key).cloned()
}
async fn status(State(state): State<AppState>, headers: HeaderMap) -> Response {
    let (session, profile) = match owned(&state, &headers).await {
        Ok(v) => v,
        Err(r) => return r,
    };
    let Some((row, config)) = profile else {
        return (
            [(header::CACHE_CONTROL, "no-store")],
            Json(json!({"configured":false})),
        )
            .into_response();
    };
    let client = match adapter(&state, &session, &row, config, None).await {
        Ok(v) => v,
        Err(r) => return r,
    };
    if let Some(job) = current_job(&client.owner_key()) {
        if job.state == "pending" || job.state == "failed" {
            let mut status = SubscriptionStatus::disconnected(client.provider());
            status.login_status = job.state.into();
            status.login = job.details;
            if job.state == "failed" {
                status.error = Some("login-failed");
            }
            return response(status);
        }
    }
    match tokio::time::timeout(Duration::from_secs(30), client.account_status()).await {
        Ok(Ok(status)) => response(status),
        _ => {
            let mut status = SubscriptionStatus::disconnected(client.provider());
            status.error = Some("client-unavailable");
            response(status)
        }
    }
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct LoginBody {
    #[serde(default)]
    setup_token: Option<String>,
}
async fn login(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<LoginBody>,
) -> Response {
    let (session, profile) = match owned(&state, &headers).await {
        Ok(v) => v,
        Err(r) => return r,
    };
    let Some((mut row, config)) = profile else {
        return problem(StatusCode::CONFLICT, "subscriptionNotConfigured");
    };
    if config.provider == SubscriptionProvider::ClaudeCode {
        let Some(token) = body.setup_token else {
            return problem(StatusCode::BAD_REQUEST, "subscriptionSetupTokenRequired");
        };
        if token.is_empty() || token.len() > 4096 || token.chars().any(char::is_control) {
            return problem(StatusCode::UNPROCESSABLE_ENTITY, "subscriptionInvalidToken");
        }
        let client = match adapter(&state, &session, &row, config, Some(token.clone())).await {
            Ok(v) => v,
            Err(r) => return r,
        };
        let mut status =
            match tokio::time::timeout(Duration::from_secs(30), client.account_status()).await {
                Ok(Ok(v)) => v,
                _ => return problem(StatusCode::CONFLICT, "subscriptionClientUnavailable"),
            };
        if !status.authenticated {
            return problem(StatusCode::UNAUTHORIZED, "subscriptionLoginFailed");
        }
        row.updated_by = session.account_id;
        row.updated_at = chrono::Utc::now().timestamp();
        match state
            .store
            .put_assist_profile(&row, &ProfileKey::Set(token))
            .await
        {
            Ok(Ok(())) => {
                status.login_status = "connected".into();
                response(status)
            }
            _ => problem(
                StatusCode::SERVICE_UNAVAILABLE,
                "subscriptionCredentialStorageFailed",
            ),
        }
    } else {
        if body.setup_token.is_some() {
            return problem(StatusCode::BAD_REQUEST, "subscriptionUsesDeviceLogin");
        }
        let client = match adapter(&state, &session, &row, config, None).await {
            Ok(v) => v,
            Err(r) => return r,
        };
        let key = client.owner_key();
        if let Some(job) = current_job(&key) {
            if job.state == "pending" {
                let mut status = SubscriptionStatus::disconnected(client.provider());
                status.login_status = "pending".into();
                status.login = job.details;
                return response(status);
            }
        }
        let generation = Arc::new(());
        {
            let Ok(mut jobs) = jobs().lock() else {
                return problem(StatusCode::SERVICE_UNAVAILABLE, "subscriptionUnavailable");
            };
            if jobs.get(&key).is_some_and(|job| job.state == "pending") {
                return problem(StatusCode::CONFLICT, "subscriptionLoginBusy");
            }
            if jobs.len() >= 64 {
                return problem(StatusCode::TOO_MANY_REQUESTS, "subscriptionLoginBusy");
            }
            jobs.insert(
                key.clone(),
                LoginJob {
                    state: "pending",
                    details: None,
                    expires: chrono::Utc::now().timestamp() + 900,
                    abort: None,
                    generation: generation.clone(),
                },
            );
        }
        let pending =
            match tokio::time::timeout(Duration::from_secs(30), client.start_login()).await {
                Ok(Ok(v)) => v,
                _ => {
                    if let Ok(mut jobs) = jobs().lock() {
                        if jobs
                            .get(&key)
                            .is_some_and(|job| Arc::ptr_eq(&job.generation, &generation))
                        {
                            jobs.remove(&key);
                        }
                    }
                    return problem(StatusCode::CONFLICT, "subscriptionClientUnavailable");
                }
            };
        let details = pending.details.clone();
        {
            let Ok(mut active) = jobs().lock() else {
                return problem(StatusCode::SERVICE_UNAVAILABLE, "subscriptionUnavailable");
            };
            let Some(job) = active
                .get_mut(&key)
                .filter(|job| Arc::ptr_eq(&job.generation, &generation))
            else {
                return problem(StatusCode::CONFLICT, "subscriptionLoginCancelled");
            };
            job.details = Some(details.clone());
            let task_key = key.clone();
            let task_generation = generation.clone();
            let task = tokio::spawn(async move {
                let success = pending.complete().await.unwrap_or(false);
                if let Ok(mut jobs) = jobs().lock() {
                    if let Some(job) = jobs
                        .get_mut(&task_key)
                        .filter(|job| Arc::ptr_eq(&job.generation, &task_generation))
                    {
                        job.state = if success { "connected" } else { "failed" };
                        job.details = None;
                        job.expires = chrono::Utc::now().timestamp() + 60;
                    }
                }
            });
            job.abort = Some(task.abort_handle());
        }
        let mut status = SubscriptionStatus::disconnected(SubscriptionProvider::Codex);
        status.login_status = "pending".into();
        status.login = Some(details);
        response(status)
    }
}
async fn logout(State(state): State<AppState>, headers: HeaderMap) -> Response {
    let (session, profile) = match owned(&state, &headers).await {
        Ok(v) => v,
        Err(r) => return r,
    };
    let Some((mut row, config)) = profile else {
        return problem(StatusCode::CONFLICT, "subscriptionNotConfigured");
    };
    let client = match adapter(&state, &session, &row, config, None).await {
        Ok(v) => v,
        Err(r) => return r,
    };
    if let Ok(mut jobs) = jobs().lock() {
        if let Some(job) = jobs.remove(&client.owner_key()) {
            if let Some(abort) = job.abort {
                abort.abort();
            }
        }
    }
    // Clear the application's sealed token before asking the native client to forget
    // its own login. A native client failure cannot retain the server-side token.
    row.updated_by = session.account_id;
    row.updated_at = chrono::Utc::now().timestamp();
    if !matches!(
        state
            .store
            .put_assist_profile(&row, &ProfileKey::Clear)
            .await,
        Ok(Ok(()))
    ) {
        return problem(
            StatusCode::SERVICE_UNAVAILABLE,
            "subscriptionCredentialStorageFailed",
        );
    }
    match tokio::time::timeout(Duration::from_secs(30), client.logout()).await {
        Ok(Ok(())) => response(SubscriptionStatus::disconnected(client.provider())),
        _ => problem(StatusCode::CONFLICT, "subscriptionLogoutIncomplete"),
    }
}
