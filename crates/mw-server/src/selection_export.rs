//! Exact selection snapshots, downloaded without buffering the archive in the browser.
use crate::{AppState, folder_export::Policy};
use axum::{
    Json,
    body::{Body, Bytes},
    extract::{Path, State},
    http::{HeaderMap, StatusCode, header},
    response::{IntoResponse, Response},
};
use serde::Deserialize;
use serde_json::json;
use sha2::{Digest, Sha256};
const MAX_IDS: usize = 65_000;
// Classic ZIP offsets are 32 bit; reserve framing for every allowed EML entry.
const ZIP_BYTES_CEILING: u64 = u32::MAX as u64 - MAX_IDS as u64 * 128 - 65_536;
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub(crate) struct Selection {
    ids: Vec<String>,
}
fn problem(status: StatusCode, code: &str) -> Response {
    (status, Json(json!({"error":code}))).into_response()
}
fn token_hash(value: &str) -> String {
    Sha256::digest(value.as_bytes())
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect()
}
fn valid_ids(ids: &[String]) -> bool {
    !ids.is_empty()
        && ids.len() <= MAX_IDS
        && ids
            .iter()
            .all(|id| !id.is_empty() && id.len() <= 512 && !id.chars().any(char::is_control))
        && ids.iter().collect::<std::collections::HashSet<_>>().len() == ids.len()
}
async fn authorize(
    state: &AppState,
    headers: &HeaderMap,
) -> Result<(mw_store::Session, Policy), Response> {
    let session = crate::user_router::feature_session(state, headers, "export").await?;
    crate::mailbox_target_fence(state, &session, headers).await?;
    crate::step_up::require_user(state, &session, crate::step_up::StepUpAction::DataExport).await?;
    let attachments = crate::attachment_policy::effective(state, &session).await?;
    if attachments.restricts_content() {
        return Err(crate::attachment_policy::refusal(
            "attachmentContainerRestricted",
        ));
    }
    if state.engine.is_none() {
        return Err(problem(StatusCode::NOT_IMPLEMENTED, "exportRequiresEngine"));
    }
    crate::message_export::gate(state, &session, "selection", "eml").await?;
    let mut policy = crate::folder_export::policy(state, &session).await?;
    policy.max_bytes = policy.max_bytes.min(ZIP_BYTES_CEILING);
    if !policy.enabled {
        return Err(problem(StatusCode::FORBIDDEN, "exportDisabled"));
    }
    if !policy.formats.contains(&"eml") {
        return Err(problem(StatusCode::FORBIDDEN, "exportFormatNotAllowed"));
    }
    Ok((session, policy))
}
async fn preflight(
    state: &AppState,
    account: &str,
    ids: &[String],
    policy: &Policy,
) -> Result<u64, Response> {
    if ids.len() as u64 > policy.max_messages {
        return Err(problem(
            StatusCode::PAYLOAD_TOO_LARGE,
            "exportTooManyMessages",
        ));
    }
    let mut bytes = 0u64;
    for chunk in ids.chunks(500) {
        let rows = state
            .store
            .get_account_messages(account, chunk)
            .await
            .map_err(|_| problem(StatusCode::SERVICE_UNAVAILABLE, "exportFailed"))?;
        for row in rows {
            let Some(row) = row else {
                return Err(problem(StatusCode::NOT_FOUND, "messageNotFound"));
            };
            bytes = bytes.saturating_add(row.size);
            if bytes > policy.max_bytes {
                return Err(problem(StatusCode::PAYLOAD_TOO_LARGE, "exportTooLarge"));
            }
        }
    }
    Ok(bytes)
}
pub(crate) async fn prepare(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(selection): Json<Selection>,
) -> Response {
    let (session, policy) = match authorize(&state, &headers).await {
        Ok(v) => v,
        Err(r) => return r,
    };
    if !valid_ids(&selection.ids) {
        return problem(StatusCode::BAD_REQUEST, "invalidExportSelection");
    }
    let bytes = match preflight(&state, &session.account_id, &selection.ids, &policy).await {
        Ok(v) => v,
        Err(r) => return r,
    };
    let id = format!(
        "{}{}",
        uuid::Uuid::new_v4().simple(),
        uuid::Uuid::new_v4().simple()
    );
    let expiry = chrono::Utc::now() + chrono::Duration::minutes(10);
    if state
        .store
        .prepare_selection_export(
            &session.id,
            &session.account_id,
            &token_hash(&id),
            expiry.timestamp(),
            &selection.ids,
        )
        .await
        .is_err()
    {
        return problem(StatusCode::SERVICE_UNAVAILABLE, "exportFailed");
    }
    crate::message_export::audit(&state, &session, "selection", "eml", "prepared").await;
    let mut response=Json(json!({"downloadId":id,"messages":selection.ids.len(),"bytes":bytes,"expiresAt":expiry.to_rfc3339()})).into_response();
    response.headers_mut().insert(
        header::CACHE_CONTROL,
        "no-store".parse().expect("static header"),
    );
    response
}
pub(crate) async fn download(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(file): Path<String>,
) -> Response {
    let Some(id) = file
        .strip_suffix(".zip")
        .filter(|s| s.len() == 64 && s.bytes().all(|b| b.is_ascii_hexdigit()))
    else {
        return problem(StatusCode::NOT_FOUND, "exportSnapshotExpired");
    };
    let (session, policy) = match authorize(&state, &headers).await {
        Ok(v) => v,
        Err(r) => return r,
    };
    let ids = match state
        .store
        .selection_export_ids(
            &session.id,
            &session.account_id,
            &token_hash(id),
            chrono::Utc::now().timestamp(),
        )
        .await
    {
        Ok(Some(ids)) => ids,
        Ok(None) => return problem(StatusCode::NOT_FOUND, "exportSnapshotExpired"),
        Err(_) => return problem(StatusCode::SERVICE_UNAVAILABLE, "exportFailed"),
    };
    if let Err(r) = preflight(&state, &session.account_id, &ids, &policy).await {
        return r;
    }
    let held =
        match crate::jmap_limits::export(&state, &session.account_id, &session.username).await {
            Ok(v) => v,
            Err(r) => return r,
        };
    crate::message_export::audit(&state, &session, "selection", "eml", "started").await;
    let st = StreamState {
        engine: state.engine.clone().expect("authorized engine"),
        state,
        session,
        ids: ids.into_iter(),
        zip: crate::dsr_data::ZipWriter::new(chrono::Utc::now().timestamp()),
        bytes: 0,
        index: 0,
        done: false,
        policy,
        _held: held,
    };
    let body = Body::from_stream(futures_util::stream::unfold(st, |mut st| async move {
        if st.done {
            return None;
        }
        let Some(id) = st.ids.next() else {
            st.done = true;
            let tail = st.zip.finish();
            crate::message_export::audit(&st.state, &st.session, "selection", "eml", "completed")
                .await;
            return Some((Ok::<Bytes, std::io::Error>(Bytes::from(tail)), st));
        };
        let raw = match st.engine.fetch_blob(&st.session.account_id, &id).await {
            Ok(Some(blob)) => blob.bytes,
            _ => {
                st.done = true;
                crate::message_export::audit(
                    &st.state,
                    &st.session,
                    "selection",
                    "eml",
                    "failed-message-missing",
                )
                .await;
                return Some((Err(std::io::Error::other("export message unavailable")), st));
            }
        };
        st.bytes = st.bytes.saturating_add(raw.len() as u64);
        st.index += 1;
        if st.bytes > st.policy.max_bytes || st.index > st.policy.max_messages {
            st.done = true;
            crate::message_export::audit(&st.state, &st.session, "selection", "eml", "aborted-cap")
                .await;
            return Some((Err(std::io::Error::other("export cap reached")), st));
        }
        let chunk = st.zip.entry(&format!("messages/{:06}.eml", st.index), &raw);
        Some((Ok(Bytes::from(chunk)), st))
    }));
    let mut response = Response::new(body);
    let h = response.headers_mut();
    h.insert(
        header::CONTENT_TYPE,
        "application/zip".parse().expect("static header"),
    );
    h.insert(
        header::CONTENT_DISPOSITION,
        "attachment; filename=messages.zip"
            .parse()
            .expect("static header"),
    );
    h.insert(
        header::CACHE_CONTROL,
        "no-store".parse().expect("static header"),
    );
    response
}
struct StreamState {
    state: AppState,
    session: mw_store::Session,
    engine: std::sync::Arc<mw_engine::Engine>,
    ids: std::vec::IntoIter<String>,
    zip: crate::dsr_data::ZipWriter,
    bytes: u64,
    index: u64,
    done: bool,
    policy: Policy,
    _held: crate::rate_leeway::Held,
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn manifest_validation_refuses_duplicates_and_unbounded_ids() {
        assert!(valid_ids(&["a".into(), "b".into()]));
        assert!(!valid_ids(&[]));
        assert!(!valid_ids(&["a".into(), "a".into()]));
        assert!(!valid_ids(&["a\n".into()]));
        assert!(!valid_ids(&["a".repeat(513)]));
        assert_eq!(token_hash("test").len(), 64);
    }
}
