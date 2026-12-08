use crate::AppState;
use axum::{
    Json, Router,
    extract::State,
    http::{HeaderMap, StatusCode, header::CACHE_CONTROL},
    response::{IntoResponse, Response},
    routing::post,
};
use serde::Deserialize;
use serde_json::{Value, json};
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Request {
    account_id: String,
    mailbox_id: Option<String>,
}
pub(crate) fn router() -> Router<AppState> {
    Router::new()
        .route("/api/mail/refresh", post(refresh))
        .route("/api/mail/status", post(status))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct StatusRequest {
    account_id: String,
}

async fn notification_folders(
    state: &AppState,
    session: &mw_store::Session,
) -> Result<Vec<serde_json::Value>, mw_store::StoreError> {
    let policy = crate::settings_routes::effective_selected_for_session(
        state,
        session,
        &[
            "notifications.incoming.scope",
            "notifications.incoming.folders",
            "notifications.incoming.mutedFolders",
        ],
    )
    .await?;
    let [scope, selected, muted] = policy.as_slice() else {
        return Ok(vec![]);
    };
    if scope.as_ref().and_then(|entry| entry.value.as_str()) != Some("selected") {
        return Ok(vec![]);
    }
    let Some(selected) = selected
        .as_ref()
        .and_then(|entry| entry.value.as_array())
        .filter(|ids| !ids.is_empty())
    else {
        return Ok(vec![]);
    };
    let muted = muted
        .as_ref()
        .and_then(|entry| entry.value.as_array())
        .into_iter()
        .flatten()
        .filter_map(Value::as_str)
        .collect::<std::collections::HashSet<_>>();
    let ids = selected
        .iter()
        .filter_map(Value::as_str)
        .filter(|id| !muted.contains(id))
        .collect::<Vec<_>>();
    Ok(state
        .store
        .selected_mailbox_names(&session.account_id, &ids)
        .await?
        .into_iter()
        .filter(|(_, _, role)| !matches!(role.as_deref(), Some("drafts" | "sent" | "trash")))
        .map(|(id, name, _)| json!({"id": id, "name": name}))
        .collect())
}

async fn status(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(request): Json<StatusRequest>,
) -> Result<Response, Response> {
    let session = crate::authed(&state, &headers).await?;
    crate::mailbox_target_fence(&state, &session, &headers).await?;
    if request.account_id != session.account_id {
        return Err((
            StatusCode::CONFLICT,
            Json(json!({"code": "accountChanged"})),
        )
            .into_response());
    }
    let (mut body, selected) =
        tokio::try_join!(upstream_status(&state, &session.account_id), async {
            Ok(notification_folders(&state, &session).await)
        },)?;
    match selected {
        Ok(folders) if !folders.is_empty() => body["notificationFolders"] = json!(folders),
        Ok(_) => {}
        Err(error) => tracing::debug!(%error, "mailbox notification folders unavailable"),
    }
    Ok(([(CACHE_CONTROL, "private, no-store")], Json(body)).into_response())
}

async fn upstream_status(state: &AppState, account_id: &str) -> Result<Value, Response> {
    let Some(engine) = &state.engine else {
        return Ok(json!({"accountId": account_id, "upstream": false}));
    };
    let result = tokio::time::timeout(std::time::Duration::from_secs(15), async {
        let kind = crate::engine_mode::ensure_account_kind(engine, account_id)
            .await
            .map_err(|error| {
                if error == crate::engine_mode::REJECTED_CREDENTIALS {
                    mw_engine::EngineError::Auth(error)
                } else {
                    mw_engine::EngineError::Transport(error)
                }
            })?;
        engine.mailbox_status(account_id, kind).await
    })
    .await;
    let folders = match result {
        Ok(Ok(folders)) => folders,
        error => {
            let code = if matches!(error, Ok(Err(mw_engine::EngineError::Auth(_)))) {
                "mailStatusAuthFailed"
            } else {
                "mailStatusUnavailable"
            };
            return Err((StatusCode::BAD_GATEWAY, Json(json!({"code": code}))).into_response());
        }
    };
    Ok(json!({"accountId": account_id, "upstream": true, "folders": folders.as_ref()}))
}

async fn refresh(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(request): Json<Request>,
) -> Response {
    let session = match crate::authed(&state, &headers).await {
        Ok(session) => session,
        Err(response) => return response,
    };
    if request.account_id != session.account_id {
        return (StatusCode::CONFLICT, Json(json!({"code":"accountChanged"}))).into_response();
    }
    if let Some(engine) = &state.engine {
        match tokio::time::timeout(
            std::time::Duration::from_secs(90),
            crate::fixture_profile::measure(
                crate::fixture_profile::Phase::Handler,
                engine.refresh_mailbox(&session.account_id, request.mailbox_id.as_deref()),
            ),
        )
        .await
        {
            Ok(Ok(())) => {}
            _ => {
                return (
                    StatusCode::BAD_GATEWAY,
                    Json(json!({"code":"mailRefreshFailed"})),
                )
                    .into_response();
            }
        }
    }
    (
        [("cache-control", "private, no-store")],
        Json(json!({"accountId":session.account_id,"upstream":state.engine.is_some()})),
    )
        .into_response()
}
