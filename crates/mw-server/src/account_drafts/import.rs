use super::{AppState, EditorState, context, failure};
use axum::{
    Json,
    body::Body,
    extract::State,
    http::{HeaderMap, StatusCode},
    response::{IntoResponse, Response},
};
use serde_json::{Value, json};
use std::collections::HashSet;

const MAX_BYTES: usize = 32 * 1024 * 1024;
static PARSERS: tokio::sync::Semaphore = tokio::sync::Semaphore::const_new(2);

/// Read a message into an editable snapshot without creating an upstream draft.
pub(super) async fn import(
    State(state): State<AppState>,
    headers: HeaderMap,
    body: Body,
) -> Response {
    let (session, authority, owner) = match context(&state, &headers, true).await {
        Ok(value) => value,
        Err(response) => return response,
    };
    let subject = match crate::settings_routes::UserSubject::resolved(&state.store, &session).await
    {
        Ok(subject) => subject,
        Err(_) => return failure(StatusCode::SERVICE_UNAVAILABLE, "draftPolicyUnavailable"),
    };
    if let Err(response) = crate::user_router::require_feature(&state, &subject, "import").await {
        return response;
    }
    if state.engine.is_none() {
        return failure(StatusCode::NOT_IMPLEMENTED, "draftImportUnavailable");
    }
    match state.store.get_zeroaccess(&session.account_id).await {
        Ok(Some(row)) if row.enabled => {
            return failure(StatusCode::FORBIDDEN, "protectedDraftUnsupported");
        }
        Ok(_) => {}
        Err(_) => return failure(StatusCode::SERVICE_UNAVAILABLE, "draftPolicyUnavailable"),
    }
    let Ok(permit) = PARSERS.try_acquire() else {
        return failure(StatusCode::TOO_MANY_REQUESTS, "draftCapacityBusy");
    };
    let cap = crate::import_routes::ImportLimits::for_user(&state.store, &session.username)
        .await
        .max_message_bytes
        .min(MAX_BYTES);
    let raw = match crate::read_body_capped(body, cap).await {
        Ok(bytes) if !bytes.is_empty() => bytes,
        Ok(_) => return failure(StatusCode::BAD_REQUEST, "invalidDraft"),
        Err(_) => return failure(StatusCode::PAYLOAD_TOO_LARGE, "draftImportTooLarge"),
    };
    let identities = match state
        .store
        .list_native_personal_identities(&session.account_id)
        .await
    {
        Ok(identities) => identities,
        Err(_) => return failure(StatusCode::SERVICE_UNAVAILABLE, "draftStateUnavailable"),
    };
    let Ok(Ok((mut draft, parts))) = tokio::task::spawn_blocking(move || {
        let _permit = permit;
        let (email, parts) = mw_mime::parse_draft_import(&raw).map_err(|_| "invalidDraft")?;
        let sender = email
            .from
            .as_deref()
            .and_then(|addresses| addresses.first());
        let identity = sender.and_then(|sender| {
            identities
                .iter()
                .find(|identity| identity.email.eq_ignore_ascii_case(&sender.email))
        });
        project(
            email,
            parts,
            identity
                .map(|identity| identity.id.as_str())
                .unwrap_or_default(),
        )
    })
    .await
    else {
        return failure(StatusCode::UNPROCESSABLE_ENTITY, "invalidDraft");
    };
    let account = &session.account_id;
    let mut staged = Vec::new();
    let result = async {
        if !matches!(context(&state, &headers, true).await, Ok((current, a, o))
            if current.account_id == *account && a == authority && o == owner)
        {
            return Err(failure(StatusCode::CONFLICT, "accountChanged"));
        }
        for (mime, bytes) in parts {
            let blob = state
                .store
                .put_upload(account, &mime, &bytes)
                .await
                .map_err(|_| failure(StatusCode::SERVICE_UNAVAILABLE, "draftImportUnavailable"))?;
            staged.push(blob);
        }
        for part in draft
            .attachments
            .iter_mut()
            .map(|file| &mut file.blob_id)
            .chain(draft.inline.iter_mut().map(|file| &mut file.blob_id))
        {
            let Some(blob) = part
                .parse::<usize>()
                .ok()
                .and_then(|index| staged.get(index))
            else {
                return Err(failure(StatusCode::INTERNAL_SERVER_ERROR, "invalidDraft"));
            };
            part.clone_from(blob);
        }
        if !matches!(context(&state, &headers, true).await, Ok((current, a, o))
            if current.account_id == *account && a == authority && o == owner)
        {
            return Err(failure(StatusCode::CONFLICT, "accountChanged"));
        }
        Ok(
            Json(json!({"accountId":account,"storageAuthority":authority,"state":draft}))
                .into_response(),
        )
    }
    .await;
    match result {
        Ok(response) => response,
        Err(response) => {
            for blob in staged {
                let _ = state.store.delete_upload(account, &blob).await;
            }
            response
        }
    }
}

type ImportedDraft = (EditorState, Vec<(String, Vec<u8>)>);

fn project(
    mut email: mw_mime::Email,
    bytes: Vec<Vec<u8>>,
    identity: &str,
) -> Result<ImportedDraft, &'static str> {
    if bytes.iter().map(Vec::len).sum::<usize>() > MAX_BYTES {
        return Err("draftImportTooLarge");
    }
    let html = email
        .html_body
        .iter()
        .filter_map(|part| email.body_values.get(part.part_id.as_deref()?))
        .map(|body| body.value.as_str())
        .collect::<Vec<_>>()
        .join("\n");
    if html.len() > mw_store::account_drafts::MAX_DRAFT_STATE {
        return Err("invalidDraft");
    }
    let referenced: HashSet<_> = mw_mime::html_cid_references(&html).into_iter().collect();
    let mut used = HashSet::new();
    let mut inline = Vec::new();
    let mut uploads = Vec::with_capacity(bytes.len());
    for (index, (part, bytes)) in email.attachments.iter_mut().zip(bytes).enumerate() {
        let mime = part.r#type.as_deref().unwrap_or("application/octet-stream");
        let blob = index.to_string();
        part.size = bytes.len() as u64;
        part.blob_id = Some(blob.clone());
        if part.disposition.as_deref() != Some("attachment")
            && mime.starts_with("image/")
            && let Some(cid) = part.cid.as_deref()
            && referenced.contains(cid)
            && mw_mime::validate_content_id(cid).is_ok()
            && used.insert(cid.to_owned())
        {
            inline.push(
                json!({"blobId":blob,"cid":cid,"name":part.name,"size":part.size,"type":mime}),
            );
        }
        uploads.push((mime.to_owned(), bytes));
    }
    let mut email: Value = serde_json::to_value(email).map_err(|_| "invalidDraft")?;
    email["mailwomanInlineParts"] = json!(inline);
    let draft = EditorState::from_upstream(&email, identity, None)?;
    if serde_json::to_vec(&draft)
        .map_err(|_| "invalidDraft")?
        .len()
        > mw_store::account_drafts::MAX_DRAFT_STATE
    {
        return Err("invalidDraft");
    }
    Ok((draft, uploads))
}
