use crate::AppState;
use axum::{
    Json, Router,
    extract::State,
    http::{HeaderMap, StatusCode, header::CACHE_CONTROL},
    response::{IntoResponse, Response},
    routing::post,
};
use serde::Deserialize;
use serde_json::json;
#[derive(Deserialize)]
#[serde(rename_all="camelCase",deny_unknown_fields)]
struct Request {account_id:String,mailbox_id:Option<String>}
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

async fn status(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(request): Json<StatusRequest>,
) -> Result<Response, Response> {
    let session = crate::authed(&state, &headers).await?;
    crate::mailbox_target_fence(&state, &session, &headers).await?;
    if request.account_id != session.account_id {
        return Err((StatusCode::CONFLICT, Json(json!({"code": "accountChanged"}))).into_response());
    }
    let body = match &state.engine {
        Some(engine) => {
            let result = tokio::time::timeout(
                std::time::Duration::from_secs(15),
                async {
                    let kind = crate::engine_mode::ensure_account_kind(engine, &session.account_id).await
                        .map_err(|error| if error == crate::engine_mode::REJECTED_CREDENTIALS {
                            mw_engine::EngineError::Auth(error)
                        } else {
                            mw_engine::EngineError::Transport(error)
                        })?;
                    engine.mailbox_status(&session.account_id, kind).await
                },
            ).await;
            let folders = match result {
                Ok(Ok(folders)) => folders,
                error => {
                    let code = if matches!(error, Ok(Err(mw_engine::EngineError::Auth(_)))) {
                        "mailStatusAuthFailed"
                    } else {
                        "mailStatusUnavailable"
                    };
                    return Err((StatusCode::BAD_GATEWAY, Json(json!({ "code": code }))).into_response());
                }
            };
            json!({"accountId": session.account_id, "upstream": true, "folders": folders.as_ref()})
        }
        None => json!({"accountId": session.account_id, "upstream": false}),
    };
    Ok(([(CACHE_CONTROL, "private, no-store")], Json(body)).into_response())
}
async fn refresh(State(state):State<AppState>,headers:HeaderMap,Json(request):Json<Request>)->Response {
 let session=match crate::authed(&state,&headers).await{Ok(session)=>session,Err(response)=>return response};
 if request.account_id!=session.account_id{return (StatusCode::CONFLICT,Json(json!({"code":"accountChanged"}))).into_response();}
 if let Some(engine)=&state.engine {
  match tokio::time::timeout(std::time::Duration::from_secs(90),crate::fixture_profile::measure(crate::fixture_profile::Phase::Handler,engine.refresh_mailbox(&session.account_id,request.mailbox_id.as_deref()))).await {
   Ok(Ok(()))=>{},_=>return (StatusCode::BAD_GATEWAY,Json(json!({"code":"mailRefreshFailed"}))).into_response(),
  }
 }
 ([("cache-control","private, no-store")],Json(json!({"accountId":session.account_id,"upstream":state.engine.is_some()}))).into_response()
}
