//! Owner-only appearance code documents. No script is executed on the server.
use crate::{
    AppState,
    admin_ctx::{AdminApiError, AdminCtx, AdminJson, check_if_match, etag_of, with_etag},
    admin_router::{Access, AdminRegistrar},
};
use axum::{
    Json, Router,
    extract::{DefaultBodyLimit, Query, State},
    http::{HeaderMap, Method, StatusCode},
    response::{IntoResponse, Response},
    routing::get,
};
use serde::{Deserialize, Serialize};
use serde_json::json;

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub struct Document {
    pub version: u8,
    pub css: String,
    pub script: String,
}
impl Default for Document {
    fn default() -> Self {
        Self {
            version: 1,
            css: String::new(),
            script: String::new(),
        }
    }
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Mutation {
    owner_id: String,
    document: Document,
}
#[derive(Deserialize, Default)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Expected {
    account_id: Option<String>,
    username: Option<String>,
}
#[derive(Clone, Copy)]
enum Context {
    Mailbox,
    Admin,
}
impl Context {
    fn scope(self) -> mw_sanitize::appearance::Scope {
        match self {
            Self::Mailbox => mw_sanitize::appearance::Scope::Mailbox,
            Self::Admin => mw_sanitize::appearance::Scope::Admin,
        }
    }
    fn key(self, owner: &str) -> String {
        if matches!(self, Self::Mailbox) {
            return crate::prefs_routes::personal_storage::key("customization", owner);
        }
        format!(
            "appearance-customization:{}:{owner}",
            match self {
                Self::Mailbox => "mailbox",
                Self::Admin => "admin",
            }
        )
    }
}
pub(crate) fn router() -> Router<AppState> {
    Router::new()
        .route("/api/appearance/sandbox", get(sandbox))
        .route(
            "/api/account/appearance/customization",
            get(user_read).put(user_write),
        )
        .layer(DefaultBodyLimit::max(96 * 1024))
}
pub(crate) fn register(r: &mut impl AdminRegistrar) {
    r.admin_endpoint(
        Method::GET,
        "/me/appearance-customization",
        Access::SignedIn,
        admin_read,
    );
    r.admin_endpoint(
        Method::PUT,
        "/me/appearance-customization",
        Access::SignedIn,
        admin_write,
    );
}
fn invalid(message: &'static str) -> AdminApiError {
    AdminApiError::invalid("invalidAppearanceCustomization", message, "/document")
}
fn changed() -> AdminApiError {
    AdminApiError::new(
        StatusCode::CONFLICT,
        "accountChanged",
        "The signed-in owner changed. Reload before saving.",
    )
}
fn validate(document: &Document, context: Context) -> Result<String, AdminApiError> {
    if document.version != 1 || document.script.len() > 16 * 1024 || document.script.contains('\0')
    {
        return Err(invalid(
            "Use document version1 and a script of at most16 KiB without NUL characters.",
        ));
    }
    mw_sanitize::appearance::stylesheet(&document.css, context.scope()).map_err(invalid)
}
async fn stored(state: &AppState, key: &str) -> Result<(Option<String>, Document), AdminApiError> {
    let raw = state
        .store
        .get_setting(key)
        .await
        .map_err(AdminApiError::internal)?;
    let document = match raw.as_deref() {
        Some(raw) => {
            serde_json::from_str(raw).map_err(|_| AdminApiError::internal("appearance document"))?
        }
        None => Document::default(),
    };
    Ok((raw, document))
}
async fn flags(state: &AppState) -> Result<(bool, bool), AdminApiError> {
    let subject = mw_store::settings_policy::SettingSubject::default();
    // t135: both keys in one resolution (was one per key); same resolver.
    let keys = ["appearance.customCssEnabled", "appearance.customJsEnabled"];
    let effective =
        crate::settings_registry::effective_selected_for(&state.store, &keys, &subject, &[])
            .await
            .map_err(AdminApiError::internal)?;
    let on = |index: usize| {
        effective
            .get(index)
            .and_then(Option::as_ref)
            .is_some_and(|value| value.value == true)
    };
    Ok((on(0), on(1)))
}

/// A mailbox document as the settings cache keeps it (t135): the document,
/// its compiled stylesheet, its tag (the If-Match validator of `save`) and the
/// last answer rendered from it. The answer also depends on the caller's
/// account, locks and the deployment flags, which are read on every request
/// and compared with the ones the kept answer was rendered for.
struct Prepared {
    document: Document,
    compiled: String,
    tag: String,
    rendered: std::sync::Mutex<Option<(Variant, String, axum::body::Bytes)>>,
}
#[derive(Clone, PartialEq, Eq)]
struct Variant {
    owner: String,
    locks: Vec<String>,
    css_allowed: bool,
    script_allowed: bool,
}
fn prepare(raw: Option<&str>) -> Result<(Prepared, usize), AdminApiError> {
    let document = match raw {
        Some(raw) => {
            serde_json::from_str(raw).map_err(|_| AdminApiError::internal("appearance document"))?
        }
        None => Document::default(),
    };
    let compiled = validate(&document, Context::Mailbox)?;
    let tag = etag_of(&json!(document));
    // The document twice (kept and rendered) and the stylesheet twice.
    let size = 2 * (document.css.len() + document.script.len() + compiled.len()) + 256;
    Ok((
        Prepared {
            document,
            compiled,
            tag,
            rendered: std::sync::Mutex::new(None),
        },
        size,
    ))
}
/// The mailbox answer's ETag: the document tag, a dot, and a tag over the
/// answer's bytes, so a 304 is never sent across a lock or flag change while
/// `If-Match` keeps naming the document only (see [`document_tag`]).
fn answer_tag(document_tag: &str, body: &[u8]) -> String {
    use sha2::Digest as _;
    let digest = sha2::Sha256::digest(body);
    let answer: String = digest[..8].iter().map(|b| format!("{b:02x}")).collect();
    format!("\"{}.{answer}\"", document_tag.trim_matches('"'))
}
/// The document part of a mailbox answer tag (`"<doc>.<answer>"` → `"<doc>"`);
/// any other tag is returned as it is.
fn document_tag(tag: &str) -> String {
    let tag = tag.trim();
    let (weak, bare) = match tag.strip_prefix("W/") {
        Some(rest) => ("W/", rest),
        None => ("", tag),
    };
    match bare
        .strip_prefix('"')
        .and_then(|t| t.strip_suffix('"'))
        .and_then(|t| t.split_once('.'))
    {
        Some((document, _)) => format!("{weak}\"{document}\""),
        None => tag.to_owned(),
    }
}
async fn mailbox_response(
    state: &AppState,
    owner: &str,
    storage_owner: &str,
    locks: Vec<String>,
    headers: Option<&HeaderMap>,
) -> Result<Response, AdminApiError> {
    let key = Context::Mailbox.key(storage_owner);
    let mirror = crate::request_inputs::snapshot::mirror(state);
    let (prepared, _) = state
        .settings_cache
        .load(mirror.as_deref(), &state.store, &key, prepare)
        .await
        .map_err(AdminApiError::internal)??;
    let (css_allowed, script_allowed) = flags(state).await?;
    let variant = Variant {
        owner: owner.to_owned(),
        locks,
        css_allowed,
        script_allowed,
    };
    let kept = prepared.rendered.lock().ok().and_then(|rendered| {
        rendered
            .as_ref()
            .filter(|(v, _, _)| *v == variant)
            .map(|(_, tag, body)| (tag.clone(), body.clone()))
    });
    let (tag, body) = match kept {
        Some(kept) => kept,
        None => {
            let css_enabled = variant.css_allowed && variant.locks.is_empty();
            let body = axum::body::Bytes::from(
                json!({
                    "ownerId":owner,"storageAuthority":Some(storage_owner),"document":prepared.document,"compiledCss":if css_enabled { prepared.compiled.as_str() } else { "" },
                    "cssEnabled":css_enabled,"scriptEnabled":variant.script_allowed,"cssAllowed":variant.css_allowed,
                    "lockedFields":variant.locks,"scopeClass":Context::Mailbox.scope().class()
                })
                .to_string(),
            );
            let tag = answer_tag(&prepared.tag, &body);
            if let Ok(mut rendered) = prepared.rendered.lock() {
                *rendered = Some((variant, tag.clone(), body.clone()));
            }
            (tag, body)
        }
    };
    let not_modified = headers
        .is_some_and(|headers| crate::prefs_routes::settings_cache::none_match(headers, &tag));
    let mut response = if not_modified {
        StatusCode::NOT_MODIFIED.into_response()
    } else {
        crate::prefs_routes::settings_cache::json_bytes(body)
    };
    response.headers_mut().insert(
        "cache-control",
        axum::http::HeaderValue::from_static("private, no-store"),
    );
    Ok(with_etag(response, &tag))
}
async fn response(
    state: &AppState,
    context: Context,
    owner: &str,
    storage_owner: &str,
    locks: Vec<String>,
) -> Result<Response, AdminApiError> {
    let (_, document) = stored(state, &context.key(storage_owner)).await?;
    let compiled = validate(&document, context)?;
    let (css_allowed, script_allowed) = flags(state).await?;
    let css_enabled = css_allowed && locks.is_empty();
    let tag = etag_of(&json!(document));
    Ok(with_etag(
        (
            [("cache-control", "private, no-store")],
            Json(json!({
                "ownerId":owner,"storageAuthority":if matches!(context, Context::Mailbox) { Some(storage_owner) } else { None },"document":document,"compiledCss":if css_enabled { compiled } else { String::new() },
                "cssEnabled":css_enabled,"scriptEnabled":script_allowed,"cssAllowed":css_allowed,
                "lockedFields":locks,"scopeClass":context.scope().class()
            })),
        ),
        &tag,
    ))
}
async fn save(
    state: &AppState,
    context: Context,
    owner: &str,
    storage_owner: &str,
    headers: &HeaderMap,
    mutation: Mutation,
) -> Result<(), AdminApiError> {
    if mutation.owner_id != owner {
        return Err(changed());
    }
    validate(&mutation.document, context)?;
    if !headers.contains_key("if-match") {
        return Err(AdminApiError::new(
            StatusCode::PRECONDITION_REQUIRED,
            "ifMatchRequired",
            "Reload the appearance document before saving.",
        ));
    }
    let key = context.key(storage_owner);
    let (raw, previous) = stored(state, &key).await?;
    // A mailbox answer's tag is `"<document>.<answer>"` (t135); If-Match is
    // compared on the document part, exactly as before.
    let mut document_headers = HeaderMap::new();
    for value in headers.get_all(axum::http::header::IF_MATCH) {
        // A value that is not text matches nothing, as before.
        let tags = value
            .to_str()
            .ok()
            .map(|raw| {
                raw.split(',')
                    .map(document_tag)
                    .collect::<Vec<_>>()
                    .join(", ")
            })
            .and_then(|tags| axum::http::HeaderValue::from_str(&tags).ok())
            .unwrap_or(axum::http::HeaderValue::from_static("\"\""));
        document_headers.append(axum::http::header::IF_MATCH, tags);
    }
    check_if_match(&document_headers, &etag_of(&json!(previous)), None, None)?;
    let text = serde_json::to_string(&mutation.document).expect("appearance document");
    if !state
        .store
        .compare_and_set_setting(&key, raw.as_deref(), &text)
        .await
        .map_err(AdminApiError::internal)?
    {
        return Err(AdminApiError::stale(None, None));
    }
    if matches!(context, Context::Mailbox) {
        state.settings_cache.invalidate(&key).await;
    }
    Ok(())
}
async fn user(
    state: &AppState,
    headers: &HeaderMap,
    expected: &Expected,
) -> Result<(mw_store::Session, Vec<String>), Response> {
    let session = crate::authed(state, headers).await?;
    if expected.account_id.as_deref() != Some(&session.account_id) {
        return Err(changed().into_response());
    }
    let locks = crate::prefs_routes::appearance_locks(state, &session)
        .await?
        .into_iter()
        .filter_map(|(key, _)| match key {
            "appearance.theme" => Some("mode".to_owned()),
            "appearance.accent" => Some("accent".to_owned()),
            "appearance.badgeColor" => Some("badgeColor".to_owned()),
            "appearance.density" => Some("density".to_owned()),
            "appearance.font" => Some("font".to_owned()),
            _ => None,
        })
        .collect();
    Ok((session, locks))
}
async fn user_read(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(expected): Query<Expected>,
) -> Response {
    let (session, locks) = match user(&state, &headers, &expected).await {
        Ok(value) => value,
        Err(response) => return response,
    };
    let storage_owner =
        match crate::prefs_routes::personal_storage::owner(&state, &session, &headers, false).await
        {
            Ok(owner) => owner,
            Err(response) => return response,
        };
    mailbox_response(
        &state,
        &session.account_id,
        &storage_owner,
        locks,
        Some(&headers),
    )
    .await
    .unwrap_or_else(IntoResponse::into_response)
}
async fn user_write(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(expected): Query<Expected>,
    Json(mutation): Json<Mutation>,
) -> Response {
    let (session, locks) = match user(&state, &headers, &expected).await {
        Ok(value) => value,
        Err(response) => return response,
    };
    let storage_owner = match crate::prefs_routes::personal_storage::owner(
        &state, &session, &headers, true,
    )
    .await
    {
        Ok(owner) => owner,
        Err(response) => return response,
    };
    if let Err(error) = save(
        &state,
        Context::Mailbox,
        &session.account_id,
        &storage_owner,
        &headers,
        mutation,
    )
    .await
    {
        return error.into_response();
    }
    // The client reads this document on a timer only while no push stream is up;
    // other devices of the account learn of the write through this signal.
    state.push.preferences_changed(Some(&session.account_id));
    mailbox_response(&state, &session.account_id, &storage_owner, locks, None)
        .await
        .unwrap_or_else(IntoResponse::into_response)
}
fn admin_owner(ctx: &AdminCtx, expected: &Expected) -> Result<String, AdminApiError> {
    if expected.username.as_deref() != Some(ctx.username.as_str()) {
        return Err(changed());
    }
    Ok(ctx
        .account_id
        .clone()
        .unwrap_or_else(|| format!("environment:{}", ctx.username)))
}
async fn admin_read(
    State(state): State<AppState>,
    ctx: AdminCtx,
    Query(expected): Query<Expected>,
) -> Result<Response, AdminApiError> {
    let owner = admin_owner(&ctx, &expected)?;
    response(&state, Context::Admin, &owner, &owner, Vec::new()).await
}
async fn admin_write(
    State(state): State<AppState>,
    ctx: AdminCtx,
    headers: HeaderMap,
    Query(expected): Query<Expected>,
    AdminJson(mutation): AdminJson<Mutation>,
) -> Result<Response, AdminApiError> {
    let owner = admin_owner(&ctx, &expected)?;
    save(&state, Context::Admin, &owner, &owner, &headers, mutation).await?;
    response(&state, Context::Admin, &owner, &owner, Vec::new()).await
}

/// Only the fixed public sandbox response may replace the shell CSP.
#[derive(Clone, Copy)]
pub(crate) struct AppearanceSandboxResponse;
async fn sandbox() -> Response {
    use base64::Engine as _;
    use sha2::Digest as _;
    // HTML parsing normalizes CRLF/CR to LF before CSP hashes inline scripts.
    let bootstrap = include_str!("appearance-sandbox.js")
        .replace("\r\n", "\n")
        .replace('\r', "\n");
    let hash = base64::engine::general_purpose::STANDARD
        .encode(sha2::Sha256::digest(bootstrap.as_bytes()));
    let policy = format!(
        "default-src 'none'; script-src 'sha256-{hash}' 'unsafe-eval'; worker-src blob:; connect-src 'none'; img-src 'none'; font-src 'none'; frame-src 'none'; style-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'self'; sandbox allow-scripts"
    );
    let mut response=([( "content-security-policy",policy),("cache-control", "no-store".to_owned())],axum::response::Html(format!("<!doctype html><html><head><meta charset=\"utf-8\"><title>Isolated appearance worker</title></head><body><script>{bootstrap}</script></body></html>"))).into_response();
    response.extensions_mut().insert(AppearanceSandboxResponse);
    response
}
