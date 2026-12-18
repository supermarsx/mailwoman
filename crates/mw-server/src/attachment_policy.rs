//! Attachment access decisions use server-owned MIME metadata, never URL filenames.
use crate::{AppState, settings_registry};
use axum::{
    Json,
    http::StatusCode,
    response::{IntoResponse, Response},
};
use serde::{Deserialize, Serialize};
use serde_json::json;

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Policy {
    pub preview_allowed: bool,
    pub download_allowed: bool,
    pub max_bytes: u64,
    pub allowed_extensions: Vec<String>,
    pub blocked_extensions: Vec<String>,
    pub warn_extensions: Vec<String>,
    pub allowed_mime_types: Vec<String>,
    pub blocked_mime_types: Vec<String>,
    pub warn_mime_types: Vec<String>,
}

#[derive(Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Decision {
    pub download_allowed: bool,
    pub preview_allowed: bool,
    pub warning: bool,
    pub reason: Option<&'static str>,
}

impl Policy {
    pub fn decide(&self, filename: &str, mime: &str, size: u64) -> Decision {
        let name = filename
            .rsplit(['/', '\\'])
            .next()
            .unwrap_or("")
            .trim_end_matches([' ', '.'])
            .to_ascii_lowercase();
        let mime = mime
            .split(';')
            .next()
            .unwrap_or("")
            .trim()
            .to_ascii_lowercase();
        // Match compound extensions as well as the final suffix. A misleading
        // double extension must not hide a configured dangerous suffix.
        let extension = |list: &[String]| list.iter().any(|ext| name.ends_with(&format!(".{ext}")));
        let mime_matches = |list: &[String]| {
            list.iter().any(|rule| {
                rule == &mime
                    || rule
                        .strip_suffix("/*")
                        .is_some_and(|top| mime.starts_with(&format!("{top}/")))
            })
        };
        let reason = if !self.download_allowed {
            Some("downloadsDisabled")
        } else if self.max_bytes > 0 && size > self.max_bytes {
            Some("attachmentTooLarge")
        } else if extension(&self.blocked_extensions) || mime_matches(&self.blocked_mime_types) {
            Some("attachmentBlocked")
        } else if (!self.allowed_extensions.is_empty() && !extension(&self.allowed_extensions))
            || (!self.allowed_mime_types.is_empty() && !mime_matches(&self.allowed_mime_types))
        {
            Some("attachmentNotAllowed")
        } else {
            None
        };
        Decision {
            download_allowed: reason.is_none(),
            preview_allowed: reason.is_none() && self.preview_allowed,
            warning: reason.is_none()
                && (extension(&self.warn_extensions) || mime_matches(&self.warn_mime_types)),
            reason,
        }
    }

    /// Nested messages and TNEF are refused outright while any restriction is on.
    pub fn container_restricted(&self, filename: &str, mime: &str) -> bool {
        let mime = mime
            .split(';')
            .next()
            .unwrap_or("")
            .trim()
            .to_ascii_lowercase();
        let name = filename
            .rsplit(['/', '\\'])
            .next()
            .unwrap_or("")
            .trim_end_matches([' ', '.'])
            .to_ascii_lowercase();
        self.restricts_content()
            && (matches!(
                mime.as_str(),
                "message/rfc822"
                    | "message/global"
                    | "application/ms-tnef"
                    | "application/vnd.ms-tnef"
                    | "application/x-tnef"
                    | "application/x-ms-tnef"
            ) || name.ends_with(".eml")
                || name.ends_with(".tnef")
                || name == "winmail.dat")
    }

    /// The rule lists a file matches, as `list` names (`blockedExtensions`, ...).
    pub fn matched_lists(&self, filename: &str, mime: &str) -> Vec<&'static str> {
        let name = filename
            .rsplit(['/', '\\'])
            .next()
            .unwrap_or("")
            .trim_end_matches([' ', '.'])
            .to_ascii_lowercase();
        let mime = mime
            .split(';')
            .next()
            .unwrap_or("")
            .trim()
            .to_ascii_lowercase();
        let ext = |list: &[String]| list.iter().any(|e| name.ends_with(&format!(".{e}")));
        let mm = |list: &[String]| {
            list.iter().any(|rule| {
                rule == &mime
                    || rule
                        .strip_suffix("/*")
                        .is_some_and(|top| mime.starts_with(&format!("{top}/")))
            })
        };
        let mut out = Vec::new();
        for (label, hit) in [
            ("allowedExtensions", ext(&self.allowed_extensions)),
            ("allowedMimeTypes", mm(&self.allowed_mime_types)),
            ("blockedExtensions", ext(&self.blocked_extensions)),
            ("blockedMimeTypes", mm(&self.blocked_mime_types)),
            ("warnExtensions", ext(&self.warn_extensions)),
            ("warnMimeTypes", mm(&self.warn_mime_types)),
        ] {
            if hit {
                out.push(label);
            }
        }
        out
    }

    pub fn restricts_content(&self) -> bool {
        !self.download_allowed
            || self.max_bytes > 0
            || !self.allowed_extensions.is_empty()
            || !self.blocked_extensions.is_empty()
            || !self.allowed_mime_types.is_empty()
            || !self.blocked_mime_types.is_empty()
            || !self.warn_extensions.is_empty()
            || !self.warn_mime_types.is_empty()
    }
}

pub(crate) fn refusal(code: &'static str) -> Response {
    let mut response = (
        StatusCode::FORBIDDEN,
        Json(
            json!({"code":code,"error":"Attachment access is restricted by administrator policy"}),
        ),
    )
        .into_response();
    response.headers_mut().insert(
        axum::http::header::CACHE_CONTROL,
        axum::http::HeaderValue::from_static("private, no-store"),
    );
    response
}

/// Validate administrator rules independently from filenames supplied by mail.
pub(crate) use mw_settings::attachment_rule::valid_rule;

#[derive(Clone, Debug)]
pub(crate) struct Metadata {
    pub name: String,
    pub mime: String,
    pub size: u64,
}

#[derive(Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct DownloadQuery {
    pub email_id: Option<String>,
    pub preview: Option<bool>,
    pub acknowledge_warning: Option<bool>,
}

pub(crate) fn authorize(
    policy: &Policy,
    metadata: &Metadata,
    query: &DownloadQuery,
) -> Result<Decision, Response> {
    let decision = policy.decide(&metadata.name, &metadata.mime, metadata.size);
    if let Some(reason) = decision.reason {
        return Err(refusal(reason));
    }
    if query.preview == Some(true) && !decision.preview_allowed {
        return Err(refusal("attachmentPreviewDisabled"));
    }
    if decision.warning && query.acknowledge_warning != Some(true) {
        return Err(refusal("attachmentWarningRequired"));
    }
    // Nested messages/TNEF can carry attachments that outer metadata does not
    // enumerate. Do not provide an export bypass under restrictive rules.
    if policy.container_restricted(&metadata.name, &metadata.mime) {
        return Err(refusal("attachmentContainerRestricted"));
    }
    Ok(decision)
}

pub(crate) fn response_headers(response: &mut Response, decision: &Decision) {
    response.headers_mut().insert(
        "x-mailwoman-preview-allowed",
        axum::http::HeaderValue::from_static(if decision.preview_allowed {
            "true"
        } else {
            "false"
        }),
    );
    response.headers_mut().insert(
        axum::http::header::CACHE_CONTROL,
        axum::http::HeaderValue::from_static("private, no-store"),
    );
}

pub(crate) async fn proxy_metadata(
    state: &AppState,
    session: &mw_store::Session,
    blob: &str,
    query: &DownloadQuery,
) -> Result<Vec<Metadata>, Response> {
    let email = query
        .email_id
        .as_deref()
        .filter(|id| !id.is_empty() && id.len() <= 512)
        .ok_or_else(|| refusal("attachmentMetadataRequired"))?;
    let message = crate::image_proxy::remote_content::message_metadata(
        state,
        session,
        email,
        &["id", "blobId", "bodyStructure", "attachments"],
    )
    .await
    .map_err(|_| refusal("attachmentMetadataUnavailable"))?
    .ok_or_else(|| refusal("attachmentMetadataUnavailable"))?;
    if message["blobId"].as_str() == Some(blob) {
        return Err(refusal("attachmentContainerRestricted"));
    }
    let parts =
        matching_parts(&message, blob).map_err(|_| refusal("attachmentMetadataUnavailable"))?;
    if parts.is_empty() {
        return Err(refusal("attachmentMetadataUnavailable"));
    }
    Ok(parts)
}

pub(crate) struct AuthorizedAttachment {
    pub bytes: Vec<u8>,
    pub content_type: String,
    pub filename: String,
}

/// Export seam for integrations. The caller supplies only an owned message/blob
/// reference and its own byte ceiling, never a supposedly authoritative filename.
pub(crate) async fn read_owned_part(
    state: &AppState,
    session: &mw_store::Session,
    email_id: &str,
    blob_id: &str,
    limit: usize,
    acknowledge_warning: bool,
) -> Result<Option<AuthorizedAttachment>, Response> {
    let policy = effective(state, session).await?;
    if !policy.download_allowed {
        return Err(refusal("downloadsDisabled"));
    }
    let query = DownloadQuery {
        email_id: Some(email_id.into()),
        preview: Some(false),
        acknowledge_warning: Some(acknowledge_warning),
    };
    let metadata = if state.engine.is_some() {
        if blob_id.split_once('.').map(|(message, _)| message) != Some(email_id) {
            return Err(refusal("attachmentMetadataUnavailable"));
        }
        Vec::new()
    } else {
        proxy_metadata(state, session, blob_id, &query).await?
    };
    for part in &metadata {
        authorize(&policy, part, &query)?;
    }
    let ceiling = if policy.max_bytes > 0 {
        limit.min(policy.max_bytes as usize)
    } else {
        limit
    };
    let Some((bytes, mime, name)) =
        crate::image_proxy::remote_content::read_part(state, session, blob_id, ceiling).await?
    else {
        return Ok(None);
    };
    let content_type = mime.unwrap_or_else(|| "application/octet-stream".into());
    let filename = name
        .or_else(|| metadata.first().map(|part| part.name.clone()))
        .ok_or_else(|| refusal("attachmentMetadataUnavailable"))?;
    authorize(
        &policy,
        &Metadata {
            name: filename.clone(),
            mime: content_type.clone(),
            size: bytes.len() as u64,
        },
        &query,
    )?;
    for part in &metadata {
        authorize(
            &policy,
            &Metadata {
                name: part.name.clone(),
                mime: content_type.clone(),
                size: bytes.len() as u64,
            },
            &query,
        )?;
    }
    Ok(Some(AuthorizedAttachment {
        bytes,
        content_type,
        filename,
    }))
}

/// A blob may occur more than once with different sender-supplied names/types.
/// Evaluate every matching occurrence rather than choosing the easiest name.
pub(crate) fn matching_parts(message: &serde_json::Value, blob: &str) -> Result<Vec<Metadata>, ()> {
    fn visit(
        value: &serde_json::Value,
        blob: &str,
        depth: usize,
        budget: &mut usize,
        out: &mut Vec<Metadata>,
    ) -> Result<(), ()> {
        if depth > 32 || *budget == 0 {
            return Err(());
        }
        *budget -= 1;
        if let Some(parts) = value.as_array() {
            for part in parts {
                visit(part, blob, depth + 1, budget, out)?;
            }
        } else if value.is_object() {
            if value["blobId"].as_str() == Some(blob) {
                out.push(Metadata {
                    name: value["name"].as_str().unwrap_or("").into(),
                    mime: value["type"].as_str().ok_or(())?.into(),
                    size: value["size"].as_u64().ok_or(())?,
                });
            }
            if let Some(parts) = value.get("subParts") {
                visit(parts, blob, depth + 1, budget, out)?;
            }
        }
        Ok(())
    }
    let mut out = Vec::new();
    let mut budget = 4096;
    for field in ["bodyStructure", "attachments"] {
        if let Some(value) = message.get(field) {
            visit(value, blob, 0, &mut budget, &mut out)?;
        }
    }
    Ok(out)
}

pub(crate) async fn effective(
    state: &AppState,
    session: &mw_store::Session,
) -> Result<Policy, Response> {
    let identity = crate::settings_routes::UserSubject::resolved(&state.store, session)
        .await
        .map_err(|_| refusal("attachmentPolicyUnavailable"))?;
    effective_for_subject(&state.store, &identity.as_subject())
        .await
        .map_err(|_| refusal("attachmentPolicyUnavailable"))
}

async fn effective_for_subject(
    store: &mw_store::Store,
    subject: &mw_store::settings_policy::SettingSubject<'_>,
) -> Result<Policy, mw_store::StoreError> {
    let mut values = serde_json::Map::new();
    let fields = [
        "previewAllowed",
        "downloadAllowed",
        "maxBytes",
        "allowedExtensions",
        "blockedExtensions",
        "warnExtensions",
        "allowedMimeTypes",
        "blockedMimeTypes",
        "warnMimeTypes",
    ];
    let keys = fields.map(|field| format!("attachments.{field}"));
    let selected = settings_registry::effective_selected_for(
        store,
        &keys.iter().map(String::as_str).collect::<Vec<_>>(),
        subject,
        &[],
    )
    .await?;
    for (field, value) in fields.into_iter().zip(selected) {
        let value = value.ok_or_else(|| {
            mw_store::StoreError::Corrupt("attachment policy field missing".into())
        })?;
        values.insert(field.into(), value.value);
    }
    let boolean = |key: &str| values[key].as_bool().unwrap_or(false);
    let list = |key: &str| {
        values[key]
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(|v| v.as_str().map(str::to_owned))
            .collect()
    };
    Ok(Policy {
        preview_allowed: boolean("previewAllowed"),
        download_allowed: boolean("downloadAllowed"),
        max_bytes: values["maxBytes"].as_u64().unwrap_or(0),
        allowed_extensions: list("allowedExtensions"),
        blocked_extensions: list("blockedExtensions"),
        warn_extensions: list("warnExtensions"),
        allowed_mime_types: list("allowedMimeTypes"),
        blocked_mime_types: list("blockedMimeTypes"),
        warn_mime_types: list("warnMimeTypes"),
    })
}

pub(crate) async fn get(
    axum::extract::State(state): axum::extract::State<AppState>,
    headers: axum::http::HeaderMap,
) -> Response {
    let session = match crate::authed(&state, &headers).await {
        Ok(s) => s,
        Err(r) => return r,
    };
    match effective(&state, &session).await {
        Ok(policy) => {
            let mut response = Json(policy).into_response();
            response.headers_mut().insert(
                axum::http::header::CACHE_CONTROL,
                axum::http::HeaderValue::from_static("private, no-store"),
            );
            response
        }
        Err(response) => response,
    }
}

/// `POST /admin/attachments/simulate`: what the server's own evaluator decides for
/// one file. Reads the global or selected domain policy; `draft` members replace single fields
/// so an unsaved edit can be tried. Changes nothing.
#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct SimulateRequest {
    pub domain: Option<String>,
    #[serde(default)]
    pub filename: String,
    #[serde(default)]
    pub mime: String,
    #[serde(default)]
    pub size: u64,
    #[serde(default)]
    pub draft: DraftPolicy,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(crate) struct DraftPolicy {
    pub preview_allowed: Option<bool>,
    pub download_allowed: Option<bool>,
    pub max_bytes: Option<u64>,
    pub allowed_extensions: Option<Vec<String>>,
    pub blocked_extensions: Option<Vec<String>>,
    pub warn_extensions: Option<Vec<String>>,
    pub allowed_mime_types: Option<Vec<String>>,
    pub blocked_mime_types: Option<Vec<String>>,
    pub warn_mime_types: Option<Vec<String>>,
}

const MAX_RULES: usize = 100;

fn checked(
    field: &'static str,
    list: Option<Vec<String>>,
    mime: bool,
    current: &mut Vec<String>,
) -> Result<(), crate::admin_ctx::AdminApiError> {
    let Some(list) = list else { return Ok(()) };
    if list.len() > MAX_RULES {
        return Err(crate::admin_ctx::AdminApiError::invalid(
            "tooManyRules",
            "too many rules",
            format!("/draft/{field}"),
        ));
    }
    if let Some(bad) = list.iter().find(|rule| !valid_rule(rule, mime)) {
        return Err(crate::admin_ctx::AdminApiError::invalid(
            "invalidRule",
            format!("not a valid rule: {bad}"),
            format!("/draft/{field}"),
        ));
    }
    *current = list;
    Ok(())
}

/// The global policy the simulator starts from: stored globals, no domain, no user.
async fn global_policy(state: &AppState) -> Result<Policy, crate::admin_ctx::AdminApiError> {
    let subject = mw_store::settings_policy::SettingSubject::default();
    let read = |field: &'static str| async move {
        let key = format!("attachments.{field}");
        settings_registry::effective_for(&state.store, &key, &subject)
            .await
            .map_err(crate::admin_ctx::AdminApiError::internal)?
            .map(|e| e.value)
            .ok_or_else(|| {
                crate::admin_ctx::AdminApiError::internal(format!("{key} is not registered"))
            })
    };
    let list = |v: serde_json::Value| -> Vec<String> {
        v.as_array()
            .into_iter()
            .flatten()
            .filter_map(|x| x.as_str().map(str::to_owned))
            .collect()
    };
    Ok(Policy {
        preview_allowed: read("previewAllowed").await?.as_bool().unwrap_or(false),
        download_allowed: read("downloadAllowed").await?.as_bool().unwrap_or(false),
        max_bytes: read("maxBytes").await?.as_u64().unwrap_or(0),
        allowed_extensions: list(read("allowedExtensions").await?),
        blocked_extensions: list(read("blockedExtensions").await?),
        warn_extensions: list(read("warnExtensions").await?),
        allowed_mime_types: list(read("allowedMimeTypes").await?),
        blocked_mime_types: list(read("blockedMimeTypes").await?),
        warn_mime_types: list(read("warnMimeTypes").await?),
    })
}

/// Apply a draft over a policy, validating every rule.
pub(crate) fn apply_draft(
    mut policy: Policy,
    draft: DraftPolicy,
) -> Result<Policy, crate::admin_ctx::AdminApiError> {
    if let Some(v) = draft.preview_allowed {
        policy.preview_allowed = v;
    }
    if let Some(v) = draft.download_allowed {
        policy.download_allowed = v;
    }
    if let Some(v) = draft.max_bytes {
        policy.max_bytes = v;
    }
    checked(
        "allowedExtensions",
        draft.allowed_extensions,
        false,
        &mut policy.allowed_extensions,
    )?;
    checked(
        "blockedExtensions",
        draft.blocked_extensions,
        false,
        &mut policy.blocked_extensions,
    )?;
    checked(
        "warnExtensions",
        draft.warn_extensions,
        false,
        &mut policy.warn_extensions,
    )?;
    checked(
        "allowedMimeTypes",
        draft.allowed_mime_types,
        true,
        &mut policy.allowed_mime_types,
    )?;
    checked(
        "blockedMimeTypes",
        draft.blocked_mime_types,
        true,
        &mut policy.blocked_mime_types,
    )?;
    checked(
        "warnMimeTypes",
        draft.warn_mime_types,
        true,
        &mut policy.warn_mime_types,
    )?;
    Ok(policy)
}

/// The simulator's answer for one file under `policy`.
pub(crate) fn simulate_decision(
    policy: &Policy,
    filename: &str,
    mime: &str,
    size: u64,
) -> serde_json::Value {
    let mut decision = policy.decide(filename, mime, size);
    if decision.reason.is_none() && policy.container_restricted(filename, mime) {
        decision = Decision {
            download_allowed: false,
            preview_allowed: false,
            warning: false,
            reason: Some("attachmentContainerRestricted"),
        };
    }
    json!({
        "decision": decision,
        "matched": policy.matched_lists(filename, mime),
        "policy": policy,
    })
}

pub(crate) async fn simulate(
    axum::extract::State(state): axum::extract::State<AppState>,
    ctx: crate::admin_ctx::AdminCtx,
    Json(request): Json<SimulateRequest>,
) -> Result<Json<serde_json::Value>, crate::admin_ctx::AdminApiError> {
    ctx.require(crate::capabilities::Capability::SettingsRead)?;
    if request.filename.len() > 1024 || request.mime.len() > 255 {
        return Err(crate::admin_ctx::AdminApiError::invalid(
            "tooLong",
            "filename or MIME type too long",
            "/filename",
        ));
    }
    let base = if let Some(domain) = request.domain.as_deref() {
        let domain = state
            .store
            .canonical_policy_domain(domain)
            .await
            .map_err(|_| {
                crate::admin_ctx::AdminApiError::invalid(
                    "invalidDomain",
                    "invalid domain",
                    "/domain",
                )
            })?;
        ctx.require_domain_for(crate::capabilities::Capability::SettingsRead, &domain)?;
        effective_for_subject(
            &state.store,
            &mw_store::settings_policy::SettingSubject {
                personal_owner: None,
                domain: &domain,
                account_id: "",
                address: "",
            },
        )
        .await
        .map_err(crate::admin_ctx::AdminApiError::internal)?
    } else {
        global_policy(&state).await?
    };
    let policy = apply_draft(base, request.draft)?;
    Ok(Json(simulate_decision(
        &policy,
        &request.filename,
        &request.mime,
        request.size,
    )))
}

pub(crate) fn register(r: &mut impl crate::admin_router::AdminRegistrar) {
    r.admin_endpoint(
        axum::http::Method::POST,
        "/attachments/simulate",
        crate::capabilities::Capability::SettingsRead,
        simulate,
    );
}

#[cfg(test)]
mod tests {
    use super::*;
    #[tokio::test]
    async fn domain_simulation_uses_the_effective_domain_rules() {
        use mw_store::settings_policy::{SettingScope, SettingSubject, SettingValueRow};
        let store = mw_store::Store::open_in_memory(mw_store::ServerKey::generate())
            .await
            .unwrap();
        store
            .put_setting_value(&SettingValueRow {
                scope: SettingScope::Domain,
                scope_id: "example.test".into(),
                key: "attachments.blockedExtensions".into(),
                value: r#"["zip"]"#.into(),
                locked: false,
                updated_by: "admin".into(),
                updated_at: 1,
            })
            .await
            .unwrap();
        for (domain, expected) in [
            ("example.test", Some("attachmentBlocked")),
            ("other.test", None),
        ] {
            let policy = effective_for_subject(
                &store,
                &SettingSubject {
                    personal_owner: None,
                    domain,
                    account_id: "",
                    address: "",
                },
            )
            .await
            .unwrap();
            assert_eq!(
                policy.decide("example.zip", "application/zip", 1).reason,
                expected
            );
        }
    }

    fn policy() -> Policy {
        Policy {
            preview_allowed: true,
            download_allowed: true,
            max_bytes: 0,
            allowed_extensions: vec![],
            blocked_extensions: vec![],
            warn_extensions: vec![],
            allowed_mime_types: vec![],
            blocked_mime_types: vec![],
            warn_mime_types: vec![],
        }
    }
    #[test]
    fn blocks_override_allows_and_warnings_with_normalized_metadata() {
        let mut p = policy();
        p.allowed_extensions = vec!["exe".into()];
        p.blocked_extensions = vec!["exe".into()];
        p.warn_extensions = vec!["exe".into()];
        assert_eq!(
            p.decide("safe.pdf.EXE. ", "application/octet-stream", 10)
                .reason,
            Some("attachmentBlocked")
        );
        p.blocked_extensions.clear();
        p.allowed_mime_types = vec!["image/*".into()];
        assert_eq!(
            p.decide("app.exe", "application/octet-stream", 10).reason,
            Some("attachmentNotAllowed")
        );
        assert!(
            p.decide("app.exe", " IMAGE/PNG; charset=binary", 10)
                .warning
        );
    }
    #[test]
    fn byte_limits_and_raw_delivery_take_precedence_over_preview() {
        let mut p = policy();
        p.max_bytes = 10;
        assert!(p.decide("x", "text/plain", 10).download_allowed);
        assert!(!p.decide("x", "text/plain", 11).preview_allowed);
        p.download_allowed = false;
        assert!(!p.decide("x", "text/plain", 1).preview_allowed);
        p.download_allowed = true;
        p.preview_allowed = false;
        assert!(p.decide("x", "text/plain", 1).download_allowed);
        assert!(!p.decide("x", "text/plain", 1).preview_allowed);
    }
    #[test]
    fn repeated_blob_metadata_cannot_hide_a_dangerous_filename() {
        let message = json!({"attachments":[{"blobId":"b","name":"safe.txt","type":"text/plain","size":1},{"blobId":"b","name":"bad.exe","type":"application/octet-stream","size":1}]});
        let parts = matching_parts(&message, "b").unwrap();
        let mut p = policy();
        p.blocked_extensions = vec!["exe".into()];
        assert_eq!(parts.len(), 2);
        assert!(
            parts
                .iter()
                .any(|part| !p.decide(&part.name, &part.mime, part.size).download_allowed)
        );
        assert!(matching_parts(&message, "foreign").unwrap().is_empty());
        assert!(
            matching_parts(
                &json!({"attachments":[{"blobId":"b","name":"safe.txt"}]}),
                "b"
            )
            .is_err()
        );
    }
    #[test]
    fn rules_are_bounded_and_do_not_accept_ambiguous_globs() {
        assert!(valid_rule("application/vnd.ms-excel", true));
        assert!(valid_rule("image/*", true));
        assert!(valid_rule("tar.gz", false));
        for rule in [
            "*/*",
            "text/*html",
            "image/png;foo=x",
            "image/PNG",
            "text/",
            "text/plain\n",
        ] {
            assert!(!valid_rule(rule, true));
        }
        for rule in [".exe", "*", "a..b", "exe ", "../exe"] {
            assert!(!valid_rule(rule, false));
        }
    }

    #[test]
    fn simulator_uses_the_evaluator_and_reports_matches() {
        let mut p = policy();
        p.blocked_extensions = vec!["exe".into()];
        p.warn_mime_types = vec!["application/zip".into()];
        let blocked = simulate_decision(&p, "Run.EXE", "application/octet-stream", 5);
        assert_eq!(blocked["decision"]["reason"], "attachmentBlocked");
        assert_eq!(blocked["matched"][0], "blockedExtensions");
        let warn = simulate_decision(&p, "a.zip", "application/zip", 5);
        assert_eq!(warn["decision"]["warning"], true);
        for (name, mime) in [
            ("m.eml", "message/rfc822"),
            ("WINMAIL.DAT", "binary/octet-stream"),
            ("message.tnef", "application/octet-stream"),
            ("message.dat", "application/x-tnef"),
            ("message.dat", "application/x-ms-tnef"),
        ] {
            let container = simulate_decision(&p, name, mime, 5);
            assert_eq!(
                container["decision"]["reason"],
                "attachmentContainerRestricted"
            );
        }
    }

    #[test]
    fn simulator_draft_replaces_fields_and_rejects_bad_rules() {
        let draft = DraftPolicy {
            max_bytes: Some(10),
            blocked_extensions: Some(vec!["bat".into()]),
            ..DraftPolicy::default()
        };
        let p = apply_draft(policy(), draft).unwrap();
        assert_eq!(
            simulate_decision(&p, "a.bat", "text/plain", 1)["decision"]["reason"],
            "attachmentBlocked"
        );
        assert_eq!(
            simulate_decision(&p, "a.txt", "text/plain", 11)["decision"]["reason"],
            "attachmentTooLarge"
        );
        let bad = DraftPolicy {
            blocked_mime_types: Some(vec!["notamime".into()]),
            ..DraftPolicy::default()
        };
        assert!(apply_draft(policy(), bad).is_err());
        let upper = DraftPolicy {
            allowed_extensions: Some(vec![".PDF".into()]),
            ..DraftPolicy::default()
        };
        assert!(apply_draft(policy(), upper).is_err());
    }
}
