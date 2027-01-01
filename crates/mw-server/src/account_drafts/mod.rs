//! Account drafts use confirmed upstream persistence and durable save claims.
mod import;
mod model;
use crate::AppState;
use crate::push::MailboxInvalidationKind;
use axum::{
    Json, Router,
    body::Bytes,
    extract::{DefaultBodyLimit, Path, Query, State},
    http::{HeaderMap, StatusCode},
    response::{IntoResponse, Response},
    routing::{get, post},
};
use model::EditorState;
use mw_engine::backend::{DraftAppendError, Flag};
use mw_store::account_drafts::{
    AccountDraft, DraftClaim, DraftDiscard, DraftSave, MAX_DRAFT_STATE,
};
use serde::Deserialize;
use serde_json::{Value, json};

const DRAFT_REQUEST_TIMEOUT_SECS: u64 = 45;

fn failure(status: StatusCode, code: &str) -> Response {
    (status, Json(json!({"code":code,"error":code}))).into_response()
}
fn document(row: &AccountDraft, authority: &str, with_state: bool) -> Result<Value, Response> {
    let summary: Value = if row.summary.is_empty() {
        json!({})
    } else {
        serde_json::from_slice(&row.summary)
            .map_err(|_| failure(StatusCode::SERVICE_UNAVAILABLE, "draftStateUnavailable"))?
    };
    let mut value = json!({"accountId":row.account_id,"storageAuthority":authority,"id":row.id,"revision":row.revision,"emailId":row.email_id,"savedAt":row.updated_at,"status":row.status,"cleanupPending":row.cleanup_email_id.is_some(),"summary":summary});
    if with_state && !row.state.is_empty() {
        value["state"] = serde_json::from_slice(&row.state)
            .map_err(|_| failure(StatusCode::SERVICE_UNAVAILABLE, "draftStateUnavailable"))?;
    }
    if row.status == "uncertain" || with_state && row.status == "saved" {
        value["operationId"] = json!(row.operation_id);
    }
    Ok(value)
}
async fn context(
    state: &AppState,
    headers: &HeaderMap,
    mutation: bool,
) -> Result<(mw_store::Session, String, String), Response> {
    let session = crate::authed(state, headers).await?;
    let authority =
        crate::prefs_routes::personal_storage::owner(state, &session, headers, mutation).await?;
    let owner = state
        .store
        .session_personal_subject(&session.id)
        .await
        .ok()
        .flatten()
        .ok_or_else(|| {
            failure(
                StatusCode::SERVICE_UNAVAILABLE,
                "storageAuthorityUnavailable",
            )
        })?;
    Ok((session, authority, owner))
}
pub(crate) fn router() -> Router<AppState> {
    let capacity = std::sync::Arc::new(tokio::sync::Semaphore::new(2));
    Router::new()
        .route("/api/account/drafts", get(list))
        .route("/api/account/drafts/resolve", get(resolve))
        .route("/api/account/drafts/adopt", post(adopt))
        .route("/api/account/drafts/export", post(export))
        .route("/api/account/drafts/import", post(import::import))
        .route(
            "/api/account/drafts/{id}",
            get(load).put(save).delete(discard),
        )
        .route("/api/account/drafts/{id}/cleanup", post(cleanup))
        .layer(DefaultBodyLimit::max(MAX_DRAFT_STATE + 8192))
        .layer(axum::middleware::from_fn(
            move |request, next: axum::middleware::Next| {
                let capacity = capacity.clone();
                async move {
                    let Ok(_permit) = capacity.try_acquire() else {
                        return failure(StatusCode::TOO_MANY_REQUESTS, "draftCapacityBusy");
                    };
                    let mut response = match tokio::time::timeout(
                        std::time::Duration::from_secs(DRAFT_REQUEST_TIMEOUT_SECS),
                        next.run(request),
                    )
                    .await
                    {
                        Ok(response) => response,
                        Err(_) => failure(StatusCode::GATEWAY_TIMEOUT, "draftSaveUncertain"),
                    };
                    response.headers_mut().insert(
                        "cache-control",
                        axum::http::HeaderValue::from_static("no-store"),
                    );
                    response
                }
            },
        ))
}

fn confirmed_backing_email(row: &AccountDraft) -> Option<&str> {
    if row.revision.is_some() {
        row.email_id.as_deref()
    } else {
        None
    }
}

async fn list(State(state): State<AppState>, headers: HeaderMap) -> Response {
    let (session, authority, owner) = match context(&state, &headers, false).await {
        Ok(v) => v,
        Err(e) => return e,
    };
    let drafts_mailbox = match &state.engine {
        Some(engine) => {
            if crate::engine_mode::ensure_account(engine, &session.account_id)
                .await
                .is_ok()
            {
                engine
                    .account_draft_mailbox_id(&session.account_id)
                    .await
                    .ok()
            } else {
                None
            }
        }
        None => None,
    };
    let rows = match state.store.account_drafts(&owner).await {
        Ok(v) => v,
        Err(_) => return failure(StatusCode::SERVICE_UNAVAILABLE, "draftStateUnavailable"),
    };
    let supported = drafts_mailbox.is_some();
    let backing = if let Some(mailbox) = drafts_mailbox {
        let ids = rows
            .iter()
            .filter(|row| row.account_id == session.account_id)
            .filter_map(confirmed_backing_email)
            .map(str::to_owned)
            .collect::<Vec<_>>();
        state
            .store
            .account_draft_backing_flags(&session.account_id, &mailbox, &ids)
            .await
            .ok()
    } else {
        None
    };
    let items: Result<Vec<_>, _> = rows
        .iter()
        .filter(|row| row.account_id == session.account_id)
        .map(|row| {
            let mut item = document(row, &authority, false)?;
            // A missing or moved copy can clear an activity indicator without
            // discarding the logical editor state. An unresolved check leaves
            // the indicator alone. During an uncertain save this only checks
            // the prior confirmed copy, which the editor record still names.
            if let Some(id) = confirmed_backing_email(row)
                && let Some(memberships) = &backing
                && memberships.get(id).is_none_or(|flags| {
                    serde_json::from_str::<Vec<Flag>>(flags)
                        .is_ok_and(|flags| !flags.contains(&Flag::Draft))
                })
            {
                item["backingDraftPresent"] = json!(false);
            }
            Ok(item)
        })
        .collect();
    match items{Ok(items)=>Json(json!({"accountId":session.account_id,"storageAuthority":authority,"supported":supported,"reason":if supported{Value::Null}else{json!("upstreamDraftsUnavailable")},"items":items,"maximumDrafts":100})).into_response(),Err(e)=>e}
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Resolve {
    email_id: String,
}

async fn live_backing(
    state: &AppState,
    draft: &AccountDraft,
    lookup_email: &str,
) -> Result<bool, Response> {
    let Some(engine) = &state.engine else {
        return Err(failure(
            StatusCode::SERVICE_UNAVAILABLE,
            "upstreamDraftsUnavailable",
        ));
    };
    let Some(email) = confirmed_backing_email(draft) else {
        return Ok(false);
    };
    let unavailable = |_| failure(StatusCode::SERVICE_UNAVAILABLE, "draftStateUnavailable");
    if !engine
        .account_draft_backing_present(&draft.account_id, email)
        .await
        .map_err(unavailable)?
    {
        return Ok(false);
    }
    if email == lookup_email {
        return Ok(true);
    }
    engine
        .account_draft_backing_present(&draft.account_id, lookup_email)
        .await
        .map_err(unavailable)
}

async fn resolve(
    State(state): State<AppState>,
    Query(query): Query<Resolve>,
    headers: HeaderMap,
) -> Response {
    let (session, authority, owner) = match context(&state, &headers, false).await {
        Ok(v) => v,
        Err(e) => return e,
    };
    if query.email_id.len() > 512 {
        return failure(StatusCode::BAD_REQUEST, "invalidDraft");
    }
    match state
        .store
        .account_draft_for_email(&owner, &query.email_id)
        .await
    {
        Ok(row) => {
            let draft = if let Some(row) = row.filter(|r| r.account_id == session.account_id) {
                match live_backing(&state, &row, &query.email_id).await {
                    Ok(true) => match document(&row, &authority, true) {
                        Ok(v) => Some(v),
                        Err(error) => return error,
                    },
                    Ok(false) => None,
                    Err(error) => return error,
                }
            } else {
                None
            };
            Json(json!({"accountId":session.account_id,"storageAuthority":authority,"draft":draft}))
                .into_response()
        }
        Err(_) => failure(StatusCode::SERVICE_UNAVAILABLE, "draftStateUnavailable"),
    }
}
async fn adopt(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(input): Json<Resolve>,
) -> Response {
    let (session, authority, owner) = match context(&state, &headers, true).await {
        Ok(v) => v,
        Err(e) => return e,
    };
    if input.email_id.is_empty() || input.email_id.len() > 512 {
        return failure(StatusCode::BAD_REQUEST, "invalidDraft");
    }
    match state
        .store
        .account_draft_for_email(&owner, &input.email_id)
        .await
    {
        Ok(Some(saved)) if saved.account_id == session.account_id => {
            match live_backing(&state, &saved, &input.email_id).await {
                Ok(true) => {}
                Ok(false) => return failure(StatusCode::NOT_FOUND, "draftNotFound"),
                Err(error) => return error,
            }
            return match document(&saved, &authority, true) {
                Ok(value) => Json(value).into_response(),
                Err(e) => e,
            };
        }
        Ok(Some(_)) => return failure(StatusCode::NOT_FOUND, "draftNotFound"),
        Ok(None) => {}
        Err(_) => return failure(StatusCode::SERVICE_UNAVAILABLE, "draftStateUnavailable"),
    }
    let Some(engine) = &state.engine else {
        return failure(StatusCode::SERVICE_UNAVAILABLE, "upstreamDraftsUnavailable");
    };
    if crate::engine_mode::ensure_account(engine, &session.account_id)
        .await
        .is_err()
    {
        return failure(StatusCode::SERVICE_UNAVAILABLE, "upstreamDraftsUnavailable");
    }
    let (source, email) = match engine
        .upstream_draft_editor_source(&session.account_id, &input.email_id)
        .await
    {
        Ok(source) => source,
        Err(mw_engine::EngineError::Store(mw_store::StoreError::NotFound)) => {
            return failure(StatusCode::NOT_FOUND, "draftNotFound");
        }
        Err(mw_engine::EngineError::Store(mw_store::StoreError::SourceChanged)) => {
            return failure(StatusCode::CONFLICT, "draftSourceChanged");
        }
        Err(_) => return failure(StatusCode::SERVICE_UNAVAILABLE, "draftStateUnavailable"),
    };
    let identities = match state
        .store
        .list_native_personal_identities(&session.account_id)
        .await
    {
        Ok(identities) => identities,
        Err(_) => return failure(StatusCode::SERVICE_UNAVAILABLE, "draftStateUnavailable"),
    };
    let sender = email["from"][0]["email"]
        .as_str()
        .filter(|email| !email.is_empty());
    let identity = sender.and_then(|sender| {
        identities
            .iter()
            .find(|identity| identity.email.eq_ignore_ascii_case(sender))
    });
    let state_input = match EditorState::from_upstream(
        &email,
        identity
            .map(|identity| identity.id.as_str())
            .unwrap_or_default(),
        if identity.is_none() { sender } else { None },
    ) {
        Ok(value) => value,
        Err(code) => return failure(StatusCode::UNPROCESSABLE_ENTITY, code),
    };
    let (Ok(editor_bytes), Ok(summary)) = (
        serde_json::to_vec(&state_input),
        serde_json::to_vec(&state_input.summary()),
    ) else {
        return failure(StatusCode::SERVICE_UNAVAILABLE, "draftStateUnavailable");
    };
    if !matches!(context(&state, &headers, true).await, Ok((current, a, o))
        if current.account_id == session.account_id && a == authority && o == owner)
    {
        return failure(StatusCode::CONFLICT, "accountChanged");
    }
    match state
        .store
        .adopt_account_draft(
            &owner,
            &source,
            &editor_bytes,
            &summary,
            chrono::Utc::now().timestamp(),
        )
        .await
    {
        Ok(saved) => match document(&saved, &authority, true) {
            Ok(value) => Json(value).into_response(),
            Err(e) => e,
        },
        Err(mw_store::StoreError::SourceChanged) => {
            failure(StatusCode::CONFLICT, "draftSourceChanged")
        }
        Err(mw_store::StoreError::Invalid(code)) => failure(StatusCode::UNPROCESSABLE_ENTITY, code),
        Err(_) => failure(StatusCode::SERVICE_UNAVAILABLE, "draftStateUnavailable"),
    }
}
#[derive(Deserialize)]
struct DraftLoad {
    reconcile: Option<bool>,
}

async fn load(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Query(query): Query<DraftLoad>,
    headers: HeaderMap,
) -> Response {
    let (session, authority, owner) = match context(&state, &headers, false).await {
        Ok(v) => v,
        Err(e) => return e,
    };
    match state.store.account_draft(&owner, &id).await {
        Ok(Some(row)) if row.account_id == session.account_id => {
            let recovered = if query.reconcile.unwrap_or(true) {
                recover_draft_save(&state, &owner, &row).await
            } else {
                None
            };
            if recovered.is_some() {
                state.push.mailbox_changed(
                    &session.account_id,
                    &authority,
                    MailboxInvalidationKind::AccountDraft,
                );
            }
            let result = recovered.as_ref().unwrap_or(&row);
            match document(result, &authority, true) {
                Ok(mut v) => {
                    if let Some(email) = confirmed_backing_email(result)
                        && let Some(engine) = &state.engine
                        && matches!(
                            engine
                                .account_draft_backing_present(&result.account_id, email)
                                .await,
                            Ok(false)
                        )
                    {
                        v["backingDraftPresent"] = json!(false);
                    }
                    Json(v).into_response()
                }
                Err(e) => e,
            }
        }
        Ok(_) => failure(StatusCode::NOT_FOUND, "draftNotFound"),
        Err(_) => failure(StatusCode::SERVICE_UNAVAILABLE, "draftStateUnavailable"),
    }
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Save {
    operation_id: String,
    expected_revision: Option<String>,
    state: EditorState,
}
async fn export(State(state): State<AppState>, headers: HeaderMap, bytes: Bytes) -> Response {
    let (session, authority, owner) = match context(&state, &headers, true).await {
        Ok(value) => value,
        Err(response) => return response,
    };
    let subject = match crate::settings_routes::UserSubject::resolved(&state.store, &session).await
    {
        Ok(subject) => subject,
        Err(_) => return failure(StatusCode::SERVICE_UNAVAILABLE, "draftPolicyUnavailable"),
    };
    if let Err(response) = crate::user_router::require_feature(&state, &subject, "export").await {
        return response;
    }
    if let Err(response) =
        crate::user_router::require_key(&state, &session, "mail.allowDownload", "export").await
    {
        return response;
    }
    if let Err(response) =
        crate::step_up::require_user(&state, &session, crate::step_up::StepUpAction::DataExport)
            .await
    {
        return response;
    }
    if let Err(response) = crate::message_export::gate(&state, &session, "draft", "eml").await {
        return response;
    }
    let policy = match crate::attachment_policy::effective(&state, &session).await {
        Ok(policy) => policy,
        Err(response) => return response,
    };
    if policy.restricts_content() {
        return crate::attachment_policy::refusal("attachmentContainerRestricted");
    }
    let draft: EditorState = match serde_json::from_slice(&bytes) {
        Ok(draft) => draft,
        Err(_) => return failure(StatusCode::BAD_REQUEST, "invalidDraft"),
    };
    if let Err(code) = draft.validate() {
        return failure(StatusCode::BAD_REQUEST, code);
    }
    match state.store.get_zeroaccess(&session.account_id).await {
        Ok(Some(row)) if row.enabled => {
            return failure(StatusCode::FORBIDDEN, "protectedDraftUnsupported");
        }
        Ok(_) => {}
        Err(_) => return failure(StatusCode::SERVICE_UNAVAILABLE, "draftPolicyUnavailable"),
    }
    let Some(engine) = &state.engine else {
        return failure(StatusCode::NOT_IMPLEMENTED, "draftExportUnavailable");
    };
    if crate::engine_mode::ensure_account(engine, &session.account_id)
        .await
        .is_err()
    {
        return failure(StatusCode::SERVICE_UNAVAILABLE, "draftExportUnavailable");
    }
    let raw = match engine
        .render_draft_message(
            &session.account_id,
            &draft.compose_spec(),
            Some(&draft.identity_id),
        )
        .await
    {
        Ok(raw) => raw,
        Err(_) => return failure(StatusCode::UNPROCESSABLE_ENTITY, "draftPreparationRefused"),
    };
    if !matches!(context(&state, &headers, true).await, Ok((s, a, o)) if s.account_id == session.account_id && a == authority && o == owner)
    {
        return failure(StatusCode::CONFLICT, "accountChanged");
    }
    let Some(held) = crate::request_bytes::budget()
        .admit(raw.len() as u64, crate::request_bytes::ADMIT_WAIT)
        .await
    else {
        return crate::request_bytes::busy();
    };
    crate::message_export::audit(&state, &session, "draft", "eml", "served").await;
    crate::request_bytes::hold(
        crate::blob_response("message/rfc822", "draft.eml", raw, &headers),
        held,
    )
}

async fn save(
    State(state): State<AppState>,
    Path(id): Path<String>,
    headers: HeaderMap,
    bytes: Bytes,
) -> Response {
    let (session, authority, owner) = match context(&state, &headers, true).await {
        Ok(v) => v,
        Err(e) => return e,
    };
    let request: Save = match serde_json::from_slice(&bytes) {
        Ok(v) => v,
        Err(_) => return failure(StatusCode::BAD_REQUEST, "invalidDraft"),
    };
    if let Err(code) = request.state.validate() {
        return failure(StatusCode::BAD_REQUEST, code);
    }
    if !request.state.tag_ids.is_empty() {
        let subject = match crate::settings_routes::UserSubject::resolved(&state.store, &session)
            .await
        {
            Ok(subject) => subject,
            Err(_) => return failure(StatusCode::SERVICE_UNAVAILABLE, "draftPolicyUnavailable"),
        };
        if let Err(response) = crate::user_router::require_feature(&state, &subject, "labels").await
        {
            return response;
        }
    }
    let Some(engine) = &state.engine else {
        return failure(StatusCode::NOT_IMPLEMENTED, "upstreamDraftsUnavailable");
    };
    if crate::engine_mode::ensure_account(engine, &session.account_id)
        .await
        .is_err()
    {
        return failure(StatusCode::SERVICE_UNAVAILABLE, "upstreamDraftsUnavailable");
    }
    match state.store.get_zeroaccess(&session.account_id).await {
        Ok(Some(row)) if row.enabled => {
            return failure(StatusCode::FORBIDDEN, "protectedDraftUnsupported");
        }
        Ok(_) => {}
        Err(_) => return failure(StatusCode::SERVICE_UNAVAILABLE, "draftPolicyUnavailable"),
    }
    let state_bytes = match serde_json::to_vec(&request.state) {
        Ok(v) => v,
        Err(_) => return failure(StatusCode::BAD_REQUEST, "invalidDraft"),
    };
    let summary = match serde_json::to_vec(&request.state.summary()) {
        Ok(v) => v,
        Err(_) => return failure(StatusCode::BAD_REQUEST, "invalidDraft"),
    };
    let input = DraftSave {
        owner: &owner,
        account_id: &session.account_id,
        id: &id,
        expected_revision: request.expected_revision.as_deref(),
        operation_id: &request.operation_id,
        state: &state_bytes,
        summary: &summary,
        now: chrono::Utc::now().timestamp(),
    };
    match state.store.claim_account_draft(&input).await {
        Ok(DraftClaim::Claimed) => {}
        Ok(DraftClaim::Saved(row)) => {
            let Some(email) = confirmed_backing_email(&row) else {
                return failure(StatusCode::CONFLICT, "draftSaveUncertain");
            };
            match engine
                .account_draft_backing_present(&session.account_id, email)
                .await
            {
                Ok(true) => {}
                Ok(false) => return failure(StatusCode::CONFLICT, "draftSourceChanged"),
                Err(_) => return failure(StatusCode::CONFLICT, "draftSaveUncertain"),
            }
            return match document(&row, &authority, true) {
                Ok(v) => Json(v).into_response(),
                Err(e) => e,
            };
        }
        Ok(other) => {
            return failure(
                StatusCode::CONFLICT,
                match other {
                    DraftClaim::Uncertain => "draftSaveUncertain",
                    DraftClaim::CleanupPending => "draftCleanupPending",
                    DraftClaim::Limit => "draftLimit",
                    DraftClaim::Invalid => "invalidDraft",
                    DraftClaim::Refused => "draftSaveRefused",
                    _ => "draftConflict",
                },
            );
        }
        Err(_) => return failure(StatusCode::SERVICE_UNAVAILABLE, "draftStateUnavailable"),
    }
    let prepared = match engine
        .prepare_account_draft(
            &session.account_id,
            &request.state.compose_spec(),
            Some(&request.state.identity_id),
        )
        .await
    {
        Ok(v) => v,
        Err(_) => {
            let _ = state
                .store
                .refuse_account_draft_save(&owner, &id, &request.operation_id)
                .await;
            return failure(StatusCode::UNPROCESSABLE_ENTITY, "draftPreparationRefused");
        }
    };
    if !matches!(context(&state, &headers, true).await, Ok((_, a, o)) if a == authority && o == owner)
    {
        let _ = state
            .store
            .refuse_account_draft_save(&owner, &id, &request.operation_id)
            .await;
        return failure(StatusCode::CONFLICT, "accountChanged");
    }
    if !matches!(
        state
            .store
            .record_account_draft_append_id(
                &owner,
                &id,
                &request.operation_id,
                prepared.message_id()
            )
            .await,
        Ok(true)
    ) {
        let _ = state
            .store
            .refuse_account_draft_save(&owner, &id, &request.operation_id)
            .await;
        return failure(StatusCode::SERVICE_UNAVAILABLE, "draftPreparationRefused");
    }
    let email = match engine.persist_account_draft(prepared).await {
        Ok(v) => v,
        Err(DraftAppendError::Refused) => {
            return if matches!(
                state
                    .store
                    .refuse_account_draft_save(&owner, &id, &request.operation_id)
                    .await,
                Ok(true)
            ) {
                failure(StatusCode::UNPROCESSABLE_ENTITY, "draftSaveRefused")
            } else {
                failure(StatusCode::CONFLICT, "draftSaveUncertain")
            };
        }
        Err(DraftAppendError::Uncertain(_)) => {
            let _ = state
                .store
                .uncertain_account_draft(&owner, &id, &request.operation_id)
                .await;
            return failure(StatusCode::CONFLICT, "draftSaveUncertain");
        }
    };
    let Some(mut row) = finish_draft_save(
        &state,
        &owner,
        &session.account_id,
        &id,
        &request.operation_id,
        &email,
        request.state,
    )
    .await
    else {
        return failure(StatusCode::CONFLICT, "draftSaveUncertain");
    };
    if let Some(old) = row.cleanup_email_id.clone()
        && engine
            .cleanup_account_draft(&session.account_id, &old)
            .await
            .is_ok()
        && matches!(
            state
                .store
                .account_draft_cleanup_done(&owner, &id, &old)
                .await,
            Ok(true)
        )
    {
        row.cleanup_email_id = None;
    }
    // Publish only after the logical revision and the backing copy agree.
    state.push.mailbox_changed(
        &session.account_id,
        &authority,
        MailboxInvalidationKind::AccountDraft,
    );
    match document(&row, &authority, true) {
        Ok(v) => Json(v).into_response(),
        Err(e) => e,
    }
}
async fn recover_draft_save(
    state: &AppState,
    owner: &str,
    row: &AccountDraft,
) -> Option<AccountDraft> {
    if row.status != "uncertain" {
        return None;
    }
    let Some(marker) = row.operation_message_id.as_deref() else {
        let cutoff = chrono::Utc::now().timestamp() - DRAFT_REQUEST_TIMEOUT_SECS as i64;
        if row.updated_at > cutoff {
            return None;
        }
        state
            .store
            .refuse_stale_account_draft_claim(owner, &row.id, &row.operation_id, cutoff)
            .await
            .ok()?;
        return state
            .store
            .account_draft(owner, &row.id)
            .await
            .ok()
            .flatten();
    };
    let engine = state.engine.as_ref()?;
    let email = engine
        .confirmed_account_draft_append(&row.account_id, marker)
        .await
        .ok()??;
    let draft = serde_json::from_slice(&row.state).ok()?;
    finish_draft_save(
        state,
        owner,
        &row.account_id,
        &row.id,
        &row.operation_id,
        &email,
        draft,
    )
    .await
}

async fn finish_draft_save(
    state: &AppState,
    owner: &str,
    account: &str,
    id: &str,
    operation: &str,
    email: &str,
    mut draft: EditorState,
) -> Option<AccountDraft> {
    let engine = state.engine.as_ref()?;
    if !engine
        .account_draft_backing_present(account, email)
        .await
        .ok()?
    {
        return None;
    }
    // Text-only drafts already have the complete editor state in the claim.
    // Files need replacement blob references. Only inline images also need CIDs.
    let rebound = if draft.attachments.is_empty() && draft.inline.is_empty() {
        true
    } else {
        let parts = engine
            .account_draft_parts_for_rebind(account, email, !draft.inline.is_empty())
            .await
            .ok()?;
        rebind(&mut draft, &parts).ok()?;
        let bytes = serde_json::to_vec(&draft).ok()?;
        state
            .store
            .rebind_account_draft_state(owner, id, operation, &bytes)
            .await
            .ok()?
    };
    if rebound
        && let Some(row) = state
            .store
            .complete_account_draft(owner, id, operation, email, chrono::Utc::now().timestamp())
            .await
            .ok()?
    {
        return Some(row);
    }
    // The PUT and a confirmation read can observe the same accepted copy.
    state
        .store
        .account_draft(owner, id)
        .await
        .ok()?
        .filter(|row| {
            row.status == "saved"
                && row.operation_id == operation
                && row.email_id.as_deref() == Some(email)
        })
}

fn rebind(state: &mut EditorState, parts: &Value) -> Result<(), ()> {
    let inline = parts
        .get("mailwomanInlineParts")
        .and_then(Value::as_array)
        .map(Vec::as_slice)
        .unwrap_or_default();
    let mut inline_blobs = std::collections::HashSet::with_capacity(state.inline.len());
    for file in &mut state.inline {
        let mut matching = inline
            .iter()
            .filter(|part| part["cid"].as_str() == Some(file.cid.as_str()));
        let part = matching.next().ok_or(())?;
        if matching.next().is_some() {
            return Err(());
        }
        let blob = part["blobId"].as_str().ok_or(())?;
        inline_blobs.insert(blob);
        file.blob_id = blob.into();
        file.size = part["size"].as_u64().ok_or(())?;
    }
    // The JMAP attachment list includes inline MIME parts. Rebind regular
    // attachments against only the remaining parts, in MIME order.
    let files: Vec<_> = parts["attachments"]
        .as_array()
        .into_iter()
        .flatten()
        .filter(|part| {
            !part["blobId"]
                .as_str()
                .is_some_and(|id| inline_blobs.contains(id))
        })
        .collect();
    if files.len() != state.attachments.len() {
        return Err(());
    }
    for (file, part) in state.attachments.iter_mut().zip(files) {
        file.blob_id = part["blobId"].as_str().ok_or(())?.into();
        file.size = part["size"].as_u64().ok_or(())?;
    }
    Ok(())
}
async fn cleanup(
    State(state): State<AppState>,
    Path(id): Path<String>,
    headers: HeaderMap,
) -> Response {
    let (session, authority, owner) = match context(&state, &headers, true).await {
        Ok(v) => v,
        Err(e) => return e,
    };
    let mut row = match state.store.account_draft(&owner, &id).await {
        Ok(Some(v)) => v,
        Ok(None) => return failure(StatusCode::NOT_FOUND, "draftNotFound"),
        Err(_) => return failure(StatusCode::SERVICE_UNAVAILABLE, "draftStateUnavailable"),
    };
    if row.cleanup_email_id.is_some() && row.cleanup_email_id == row.email_id {
        return failure(StatusCode::CONFLICT, "draftDiscardPending");
    }
    if let Some(old) = row.cleanup_email_id.clone() {
        let Some(engine) = &state.engine else {
            return failure(StatusCode::NOT_IMPLEMENTED, "upstreamDraftsUnavailable");
        };
        if crate::engine_mode::ensure_account(engine, &session.account_id)
            .await
            .is_err()
            || engine
                .cleanup_account_draft(&session.account_id, &old)
                .await
                .is_err()
        {
            return failure(StatusCode::CONFLICT, "draftCleanupPending");
        }
        if !matches!(
            state
                .store
                .account_draft_cleanup_done(&owner, &id, &old)
                .await,
            Ok(true)
        ) {
            return failure(StatusCode::CONFLICT, "draftCleanupPending");
        }
        row.cleanup_email_id = None;
    }
    match document(&row, &authority, true) {
        Ok(v) => Json(v).into_response(),
        Err(e) => e,
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Discard {
    expected_revision: Option<String>,
    expected_operation_id: Option<String>,
}

async fn reconcile_discard(
    state: &AppState,
    account: &str,
    owner: &str,
    id: &str,
    revision: Option<&str>,
    operation: &str,
) -> Result<Option<String>, Response> {
    let read = || async {
        let row = state
            .store
            .account_draft(owner, id)
            .await
            .map_err(|_| failure(StatusCode::SERVICE_UNAVAILABLE, "draftStateUnavailable"))?
            .ok_or_else(|| failure(StatusCode::NOT_FOUND, "draftNotFound"))?;
        if row.account_id != account || row.operation_id != operation {
            return Err(failure(StatusCode::CONFLICT, "draftConflict"));
        }
        Ok(row)
    };
    let mut row = read().await?;
    if row.status != "saved" && row.revision.as_deref() != revision {
        return Err(failure(StatusCode::CONFLICT, "draftConflict"));
    }
    if row.status == "uncertain" && row.operation_message_id.is_none() {
        // The atomic marker check races against reservation of APPEND. When
        // cancellation wins, even an already-running PUT cannot append.
        state
            .store
            .refuse_stale_account_draft_claim(owner, id, operation, chrono::Utc::now().timestamp())
            .await
            .map_err(|_| failure(StatusCode::SERVICE_UNAVAILABLE, "draftStateUnavailable"))?;
        row = read().await?;
    }
    if row.status == "uncertain" {
        let Some(engine) = &state.engine else {
            return Err(failure(StatusCode::CONFLICT, "draftSaveUncertain"));
        };
        let Some(marker) = row.operation_message_id.as_deref() else {
            return Err(failure(StatusCode::CONFLICT, "draftSaveUncertain"));
        };
        if crate::engine_mode::ensure_account(engine, account)
            .await
            .is_err()
        {
            return Err(failure(StatusCode::CONFLICT, "draftSaveUncertain"));
        }
        let mailbox = engine
            .account_draft_mailbox_id(account)
            .await
            .map_err(|_| failure(StatusCode::CONFLICT, "draftSaveUncertain"))?;
        // A discard is allowed to wait for the real folder. In particular, a
        // marker left in the message cache can outlive an upstream move.
        engine
            .refresh_mailbox(account, Some(&mailbox))
            .await
            .map_err(|_| failure(StatusCode::CONFLICT, "draftSaveUncertain"))?;
        if !matches!(
            state.store.draft_append_candidates(account, &mailbox, marker).await,
            Ok(ids) if ids.len() == 1
        ) {
            return Err(failure(StatusCode::CONFLICT, "draftSaveUncertain"));
        }
        row = recover_draft_save(state, owner, &row)
            .await
            .ok_or_else(|| failure(StatusCode::CONFLICT, "draftSaveUncertain"))?;
    }
    if row.status == "uncertain" || row.account_id != account || row.operation_id != operation {
        return Err(failure(StatusCode::CONFLICT, "draftSaveUncertain"));
    }
    Ok(row.revision)
}

async fn discard(
    State(state): State<AppState>,
    Path(id): Path<String>,
    headers: HeaderMap,
    Json(request): Json<Discard>,
) -> Response {
    let (session, authority, owner) = match context(&state, &headers, true).await {
        Ok(v) => v,
        Err(e) => return e,
    };
    let operation = request.expected_operation_id.as_deref();
    let claim = |revision| {
        state.store.claim_account_draft_discard_checked(
            &owner,
            &id,
            revision,
            Some(&session.account_id),
            operation,
            chrono::Utc::now().timestamp(),
        )
    };
    let initial_revision = request.expected_revision.as_deref();
    let mut result = claim(initial_revision).await;
    let mut recovered_revision = None;
    if matches!(result, Ok(DraftDiscard::Uncertain | DraftDiscard::Conflict))
        && let Some(operation) = operation
    {
        match reconcile_discard(
            &state,
            &session.account_id,
            &owner,
            &id,
            initial_revision,
            operation,
        )
        .await
        {
            Ok(revision) => {
                recovered_revision = Some(revision);
                result = claim(
                    recovered_revision
                        .as_ref()
                        .and_then(|revision| revision.as_deref()),
                )
                .await;
            }
            Err(error) if error.status() == StatusCode::NOT_FOUND => {
                result = Ok(DraftDiscard::Gone);
            }
            Err(error) => return error,
        }
    }
    let revision = recovered_revision
        .as_ref()
        .map_or(initial_revision, |revision| revision.as_deref());
    if matches!(result, Ok(DraftDiscard::CleanupPending)) {
        // A replacement may have saved successfully while expunging its old
        // copy failed. Retry that cleanup before reserving the current copy.
        // A concurrent save after cleanup still has to pass the original CAS.
        let previous = match state.store.account_draft(&owner, &id).await {
            Ok(Some(row))
                if row.account_id == session.account_id && row.revision.as_deref() == revision =>
            {
                row.cleanup_email_id
                    .filter(|old| Some(old) != row.email_id.as_ref())
            }
            Ok(Some(_)) => return failure(StatusCode::CONFLICT, "draftConflict"),
            Ok(None) => None,
            Err(_) => return failure(StatusCode::SERVICE_UNAVAILABLE, "draftStateUnavailable"),
        };
        if let Some(old) = previous {
            let Some(engine) = &state.engine else {
                return failure(StatusCode::NOT_IMPLEMENTED, "upstreamDraftsUnavailable");
            };
            if crate::engine_mode::ensure_account(engine, &session.account_id)
                .await
                .is_err()
                || engine
                    .cleanup_account_draft(&session.account_id, &old)
                    .await
                    .is_err()
            {
                return failure(StatusCode::CONFLICT, "draftCleanupPending");
            }
            if state
                .store
                .account_draft_cleanup_done(&owner, &id, &old)
                .await
                .is_err()
            {
                return failure(StatusCode::CONFLICT, "draftCleanupPending");
            }
        }
        result = claim(revision).await;
    }
    let row = match result {
        Ok(DraftDiscard::Gone) => {
            state.push.mailbox_changed(
                &session.account_id,
                &authority,
                MailboxInvalidationKind::AccountDraft,
            );
            return Json(json!({"accountId":session.account_id,"storageAuthority":authority,"id":id,"deleted":true})).into_response();
        }
        Ok(DraftDiscard::Ready(row)) if row.account_id == session.account_id => row,
        Ok(DraftDiscard::Uncertain) => return failure(StatusCode::CONFLICT, "draftSaveUncertain"),
        Ok(DraftDiscard::CleanupPending) => {
            return failure(StatusCode::CONFLICT, "draftCleanupPending");
        }
        Ok(_) => return failure(StatusCode::CONFLICT, "draftConflict"),
        Err(_) => return failure(StatusCode::SERVICE_UNAVAILABLE, "draftStateUnavailable"),
    };
    let Some(engine) = &state.engine else {
        return failure(StatusCode::NOT_IMPLEMENTED, "upstreamDraftsUnavailable");
    };
    let Some(email) = row.email_id.as_deref() else {
        return failure(StatusCode::CONFLICT, "draftDiscardPending");
    };
    if crate::engine_mode::ensure_account(engine, &session.account_id)
        .await
        .is_err()
        || engine
            .cleanup_account_draft(&session.account_id, email)
            .await
            .is_err()
    {
        return failure(StatusCode::CONFLICT, "draftDiscardPending");
    }
    let completed = state
        .store
        .complete_account_draft_discard(&owner, &id, row.revision.as_deref().unwrap_or(""), email)
        .await;
    let gone = match completed {
        Ok(true) => true,
        // A concurrent retry can complete this exact discard first.
        Ok(false) => matches!(state.store.account_draft(&owner, &id).await, Ok(None)),
        Err(_) => false,
    };
    if !gone {
        return failure(StatusCode::CONFLICT, "draftDiscardPending");
    }
    // Notify readers after the logical draft is gone, including when another
    // device already removed its backing message from the Drafts folder.
    state.push.mailbox_changed(
        &session.account_id,
        &authority,
        MailboxInvalidationKind::AccountDraft,
    );
    Json(
        json!({"accountId":session.account_id,"storageAuthority":authority,"id":id,"deleted":true}),
    )
    .into_response()
}
