//! Scoped-API-key enforcement middleware (SPEC §20.1/§2.4, t6-e11b).
//!
//! e11 mounted the V6 routes but left `/api/v1/*` **cookie-only** and per-key
//! IP-allowlist / rate-limit unenforced, because `mw_oauth::require_scope` borrows a
//! `&dyn AuditSink` across an await and so is not `Send` — it cannot sit in an axum
//! handler. This module closes that gap with a **`Send`** guard built on the
//! additive [`mw_oauth::AuthServer::require_scope_send`] (owned `Arc` sink, no
//! borrowed trait object across an await).
//!
//! Two mounts. [`rest_scope_guard`] in front of `/api/v1/*` resolves a presented
//! scoped key (`mwk_…` via `Authorization: Bearer` or the `x-api-key` header) to its
//! [`Scope`] and enforces it — valid+unrevoked, expiry, IP-allowlist, per-key
//! rate-limit, and `Scope::allows(required)` for the route (GET→read, mail vs PIM
//! surface, the account selector). The cookie/native path is untouched: no key
//! present → pass straight through to the existing `authed` cookie session; a key
//! **plus** a cookie downscopes that browser session to the key's grant.
//!
//! [`mcp_scope_guard`] in front of `/mcp` adds IP-allowlist + per-key rate-limit +
//! expiry (the parts `mw_mcp::OAuthAuthorizer` deliberately leaves out); the inline
//! per-tool `Scope::allows` + countersign check e11 wired stays in place. An
//! unauthenticated MCP call (`initialize`/`tools/list`) passes through.
//!
//! Both guards also apply the account's admin flags to a key or token principal
//! (`key_account_gate`, t27-e3): refused when the account is disabled, held when
//! it must change its password.
//!
//! Source IP comes from [`proxy::client_ip`]: the peer address that
//! `into_make_service_with_connect_info` installs, refined by a forwarded header only
//! when `MW_FORWARDED_MODE` selects one **and** the peer is inside
//! `MW_TRUSTED_PROXIES`. Before t20 this middleware honoured `X-Forwarded-For` from
//! any peer and took its leftmost hop, which made the per-key IP allowlist and rate
//! limit below bypassable by the caller (t20 B1).

use std::net::IpAddr;

use axum::Json;
use axum::extract::{Request, State};
use axum::http::{HeaderMap, Method, StatusCode, header};
use axum::middleware::Next;
use axum::response::{IntoResponse, Response};
use serde_json::json;

use mw_oauth::{OAuthError, RequestContext, Scope, ScopeSelector};

use crate::AppState;
use crate::stores_v6::AdminOAuthAudit;

/// The trusted reverse-proxy model. Declared here rather than in `lib.rs` so the file
/// sits at `crates/mw-server/src/proxy.rs`; it is reachable crate-wide as
/// `crate::scope_mw::proxy` and can be promoted to a top-level `pub mod proxy;`
/// unchanged.
#[path = "proxy.rs"]
pub(crate) mod proxy;

/// The shared keyed rate limiter, and the `/api/discover` limit built on it.
/// Declared here for the same reason as [`proxy`]: the files sit at
/// `crates/mw-server/src/{rate_limit,discover_ratelimit}.rs` without `mod` lines in
/// `lib.rs`, so this wave's owner of that file is not disturbed. `rate_limit` is
/// general rather than scope-specific and a later change can promote it to a
/// top-level `pub mod rate_limit;` unchanged — which is where `image_proxy` will
/// import it from when it adopts it.
#[path = "rate_limit.rs"]
pub(crate) mod rate_limit;

#[path = "discover_ratelimit.rs"]
pub(crate) mod discover_ratelimit;

/// The `x-api-key` header carrying a scoped key for clients that keep
/// `Authorization` for something else.
const KEY_HEADER: &str = "x-api-key";

/// Where in the request the scoped key was presented.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum KeyLocation {
    /// `x-api-key: mwk_…` — leaves `Authorization` free for a cookie downscope.
    Header,
    /// `Authorization: Bearer mwk_…` — a headless key-only client.
    Bearer,
}

/// A scoped key extracted from the request.
struct PresentedKey {
    token: String,
    location: KeyLocation,
}

/// How a `/api/v1` handler should obtain its account [`mw_store::Session`] after the
/// guard authorized the request. Inserted as a request extension by
/// [`rest_scope_guard`]; consumed by [`rest_session`].
#[derive(Debug, Clone)]
pub(crate) enum RestSessionSource {
    /// No scoped key (or a key downscoping a cookie session): use the existing
    /// cookie/native `authed` path — byte-identical to the pre-e11b behaviour.
    Cookie,
    /// A key-only request authorized for `account_id`: synthesize a session (the
    /// key is the account authority; upstream data reads use the engine account).
    Key { account_id: String },
}

/// The folders a `/api/v1` request may see, inserted by [`rest_scope_guard`] next to
/// [`RestSessionSource`] (t28-e18). `None` = every folder (the cookie path, or a key
/// granted all folders). `Some(ids)` = only these mailbox ids: a list or a read that
/// names no folder returns only what is in them, and a request naming a folder
/// outside them never reaches the handler (`403`). Ids are JMAP mailbox ids, as
/// `Mailbox/get` returns them.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct RestFolders(pub(crate) Option<Vec<String>>);

impl RestFolders {
    fn from_grant(folders: &ScopeSelector) -> Self {
        match folders {
            ScopeSelector::All => Self(None),
            ScopeSelector::Subset(ids) => Self(Some(ids.clone())),
        }
    }

    /// Whether a message filed in `mailbox_ids` may be shown.
    pub(crate) fn admits_any<'a>(&self, mut mailbox_ids: impl Iterator<Item = &'a str>) -> bool {
        match &self.0 {
            None => true,
            Some(ids) => mailbox_ids.any(|m| ids.iter().any(|g| g == m)),
        }
    }
}

/// Resolve the account session for a `/api/v1` request that passed [`rest_scope_guard`].
pub(crate) async fn rest_session(
    state: &AppState,
    headers: &HeaderMap,
    source: RestSessionSource,
) -> Result<mw_store::Session, Response> {
    match source {
        RestSessionSource::Cookie => {
            let mut headers = headers.clone();
            if extract_api_key(&headers).is_some_and(|k| k.location == KeyLocation::Bearer) {
                headers.remove(header::AUTHORIZATION);
            }
            crate::authed(state, &headers).await
        }
        RestSessionSource::Key { account_id } => {
            // Folded V6 follow-up (a), MOUNTED by e14: a headless, cookie-less key read
            // in PROXY mode needs the account's real upstream credentials + JMAP URL to
            // proxy. Resolve any live session for the account via
            // [`mw_store::Store::sessions_by_account`]; without it the proxy read had
            // empty creds and 502'd (the V6 gap). Engine mode ignores the credentials
            // (it reads by account id), so the account-only synthetic session there is
            // still correct — hence the fallback when no stored session exists.
            if let Ok(sessions) = state.store.sessions_by_account(&account_id).await
                && let Some(session) = sessions.into_iter().next()
            {
                return Ok(session);
            }
            let credentials = if state.engine.is_some() {
                state
                    .store
                    .account_credentials(&account_id)
                    .await
                    .map_err(|_| crate::unauthorized())?
            } else {
                mw_store::Credentials {
                    username: account_id.clone(),
                    password: String::new(),
                }
            };
            Ok(mw_store::Session {
                id: String::new(),
                account_id: account_id.clone(),
                username: credentials.username.clone(),
                jmap_url: String::new(),
                api_url: String::new(),
                credentials,
            })
        }
    }
}

/// `/api/v1/*` guard: enforce a presented scoped key, else pass the cookie/native
/// path through untouched. Always inserts a [`RestSessionSource`] extension so the
/// handlers can resolve their session.
pub(crate) async fn rest_scope_guard(
    State(state): State<AppState>,
    mut req: Request,
    next: Next,
) -> Response {
    let headers = req.headers().clone();
    let path = req.uri().path().to_string();
    let api_tool_name = path.strip_prefix("/api/v1/tools/");
    let api_tools = path == "/api/v1/tools" || api_tool_name.is_some();
    let Some(key) = extract_api_key(&headers) else {
        if api_tools {
            return scope_error_response(&OAuthError::InvalidGrant);
        }
        // No scoped key → the browser cookie / native bearer path, unchanged.
        req.extensions_mut().insert(RestSessionSource::Cookie);
        req.extensions_mut().insert(RestFolders(None));
        return next.run(req).await;
    };

    let method = req.method().clone();
    let folder = named_folder(&path, req.uri().query());
    let source_ip = client_ip(&headers, req.extensions());

    // A key in `x-api-key` alongside a cookie downscopes that browser session: the
    // upstream data read uses the cookie account, so the key must cover it. A
    // `Authorization: Bearer mwk_…` key is always key-only (it would otherwise clash
    // with the native-bearer session path).
    let cookie_account = if key.location == KeyLocation::Header {
        match crate::cookie_value(&headers) {
            Some(id) => (state.store.get_session(&id).await.ok()).map(|s| s.account_id),
            None => None,
        }
    } else {
        None
    };

    let required_accounts = match &cookie_account {
        // Downscope: the key must cover the cookie session's account.
        Some(acct) => ScopeSelector::Subset(vec![acct.clone()]),
        // Key-only: the key IS the account authority — impose no account constraint.
        None => ScopeSelector::Subset(vec![]),
    };
    let required = if let Some(name) = api_tool_name {
        let Some(tool) = mw_mcp::McpTool::from_wire(name) else {
            return StatusCode::NOT_FOUND.into_response();
        };
        let mut scope = tool.required_api_scope("");
        scope.accounts = required_accounts;
        scope
    } else if api_tools {
        let mut scope = nothing_required();
        scope.accounts = required_accounts;
        scope
    } else {
        rest_required_scope(&method, &path, required_accounts, folder.as_deref())
    };

    let audit = AdminOAuthAudit::new(state.v6.admin.clone());
    let ctx = RequestContext {
        credential: &key.token,
        source_ip,
        resource: None,
    };
    // A request naming its folder is checked against the grant here. One naming
    // none (a list across folders, a read by id) passes the other checks and the
    // handler restricts what it returns to the granted folders (`RestFolders`).
    let checked = if folder.is_some() || api_tool_name.is_some() {
        state
            .v6
            .auth
            .require_scope_send(&ctx, &required, &*audit)
            .await
    } else {
        state
            .v6
            .auth
            .require_scope_send_listing(&ctx, &required, &*audit)
            .await
    };
    match checked {
        Ok(granted) => {
            if let Err(resp) = key_account_gate(&state, &granted.account_id).await {
                return resp;
            }
            // t98: a profile can turn API keys off for the key's account.
            if let Err(resp) =
                crate::feature_gate::admit_account(&state, &granted.account_id, "api_keys").await
            {
                return resp;
            }
            if !api_tools && !legacy_rest_granted(&granted.scope, &path) {
                return scope_error_response(&OAuthError::InvalidScope);
            }
            if api_tools {
                let Some((prefix, _)) = key
                    .token
                    .strip_prefix("mwk_")
                    .and_then(|token| token.split_once('.'))
                else {
                    return scope_error_response(&OAuthError::InvalidGrant);
                };
                req.extensions_mut().insert(mw_mcp::AuthorizedCall {
                    account_id: granted.account_id.clone(),
                    scope: granted.scope.clone(),
                    admin_countersigned: false,
                    caller: mw_mcp::Caller::api_key(prefix),
                });
            }
            req.extensions_mut()
                .insert(RestFolders::from_grant(&granted.scope.folders));
            let source = if cookie_account.is_some() {
                RestSessionSource::Cookie
            } else {
                RestSessionSource::Key {
                    account_id: granted.account_id,
                }
            };
            req.extensions_mut().insert(source);
            next.run(req).await
        }
        Err(e) => scope_error_response(&e),
    }
}

fn legacy_rest_granted(scope: &Scope, path: &str) -> bool {
    if scope.api_tools.is_empty() && scope.mcp_tools.is_empty() {
        return true;
    }
    let tool = if path == "/api/v1/messages" {
        "mail.search"
    } else if path.starts_with("/api/v1/messages/") {
        "mail.read"
    } else if path == "/api/v1/mailboxes" {
        "folders.list"
    } else {
        return false;
    };
    scope.api_tools.iter().any(|grant| grant == tool)
}

/// `/mcp` guard: enforce IP-allowlist + per-key rate-limit + expiry for a presented
/// key (the parts `OAuthAuthorizer` leaves to the middleware); the per-tool scope +
/// countersign check stays inline in `mw_mcp`. Unauthenticated calls pass through.
pub(crate) async fn mcp_scope_guard(
    State(state): State<AppState>,
    req: Request,
    next: Next,
) -> Response {
    let headers = req.headers().clone();
    let Some(key) = extract_api_key(&headers) else {
        // Not a scoped key. A bearer here is an OAuth access token, which the
        // per-tool authorizer validates; this guard only holds it back when its
        // account must change its password first. No bearer at all is an
        // unauthenticated MCP call (`initialize`/`tools/list`), unchanged.
        if let Some(token) = crate::push_relay::bearer_token(&headers) {
            match state.v6.auth.introspect(&token).await {
                Ok(i) => {
                    if i.active
                        && let Some(account_id) = i.account_id
                    {
                        if let Err(resp) = key_account_gate(&state, &account_id).await {
                            return resp;
                        }
                        if let Err(resp) =
                            crate::feature_gate::admit_account(&state, &account_id, "mcp").await
                        {
                            return resp;
                        }
                    }
                }
                Err(e) => return crate::account_gate::unavailable("mcp token", e),
            }
        }
        return next.run(req).await;
    };
    let source_ip = client_ip(&headers, req.extensions());
    let audit = AdminOAuthAudit::new(state.v6.admin.clone());
    let ctx = RequestContext {
        credential: &key.token,
        source_ip,
        resource: None,
    };
    // `nothing_required` imposes no capability check here (that is the per-tool
    // authorizer's job, folders included: every tool requires all folders);
    // require_scope_send_listing still enforces expiry + IP + rate-limit.
    match state
        .v6
        .auth
        .require_scope_send_listing(&ctx, &nothing_required(), &*audit)
        .await
    {
        Ok(granted) => {
            if let Err(resp) = key_account_gate(&state, &granted.account_id).await {
                return resp;
            }
            // t98: a profile can turn MCP access off for the key's account.
            if let Err(resp) =
                crate::feature_gate::admit_account(&state, &granted.account_id, "mcp").await
            {
                return resp;
            }
            next.run(req).await
        }
        Err(e) => scope_error_response(&e),
    }
}

/// The account flags for a key or token principal that has already resolved
/// (t27-e3). A disabled account's key or token does not get this far — the store
/// adapter answers "not found" for it (`stores_v6::OAuthStoreAdapter`), which the
/// caller maps to "invalid api key" — so `disabled` is checked here only as a
/// second line, with that same response. What this adds is the hold: an account
/// that must change its password gets [`account_gate::password_change_required`]
/// for its keys and tokens as it does for its sessions.
///
/// [`account_gate::password_change_required`]: crate::account_gate::password_change_required
async fn key_account_gate(state: &AppState, account_id: &str) -> Result<(), Response> {
    let gate = crate::account_gate::for_account(&state.store, account_id)
        .await
        .map_err(|e| crate::account_gate::unavailable("api key", e))?;
    if gate.disabled {
        return Err(scope_error_response(&OAuthError::InvalidGrant));
    }
    if gate.password_change_required {
        return Err(crate::account_gate::password_change_required());
    }
    crate::request_protection::account(account_id).await?;
    Ok(())
}

/// Extract a presented `mwk_…` key from `x-api-key` (preferred) or a `Bearer`
/// `Authorization`. A non-`mwk_` bearer (a native session token) is NOT a key, so
/// the native-bearer path is left to `authed` untouched.
fn extract_api_key(headers: &HeaderMap) -> Option<PresentedKey> {
    if let Some(v) = headers.get(KEY_HEADER).and_then(|v| v.to_str().ok()) {
        let t = v.trim();
        if t.starts_with("mwk_") {
            return Some(PresentedKey {
                token: t.to_string(),
                location: KeyLocation::Header,
            });
        }
    }
    if let Some(v) = headers
        .get(header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        && let Some(t) = v.strip_prefix("Bearer ").map(str::trim)
        && t.starts_with("mwk_")
    {
        return Some(PresentedKey {
            token: t.to_string(),
            location: KeyLocation::Bearer,
        });
    }
    None
}

/// Derive the client source IP under the trusted-proxy model. The peer address is
/// the floor; a forwarded header refines it only for a configured proxy, and only by
/// the right-to-left walk in [`proxy::resolve`]. `None` when the serve path installed
/// no `ConnectInfo` — the enforcement below then has no address to work from, which
/// is the correct answer rather than believing a header.
fn client_ip(headers: &HeaderMap, ext: &axum::http::Extensions) -> Option<IpAddr> {
    proxy::client_ip(headers, ext)
}

/// The folder a `/api/v1` request names: `GET /api/v1/messages?mailbox=<id>`. Every
/// other route names none (`/api/v1/messages/{id}`, `/api/v1/mailboxes`).
fn named_folder(path: &str, query: Option<&str>) -> Option<String> {
    if path.trim_end_matches('/') != "/api/v1/messages" {
        return None;
    }
    let uri: axum::http::Uri = format!("/?{}", query?).parse().ok()?;
    let axum::extract::Query(mut params) =
        axum::extract::Query::<std::collections::HashMap<String, String>>::try_from_uri(&uri)
            .ok()?;
    params.remove("mailbox").filter(|v| !v.is_empty())
}

/// The [`Scope`] a `/api/v1` route requires: verb from the method (GET→read,
/// DELETE→delete, else send), surface from the path (mail vs PIM), the account
/// selector the caller supplies (the cookie account for a downscope, or empty for a
/// key-only request where the key is itself the account authority), and the folder
/// the request names (none = `Subset([])`, which only an all-folders grant covers).
fn rest_required_scope(
    method: &Method,
    path: &str,
    accounts: ScopeSelector,
    folder: Option<&str>,
) -> Scope {
    let is_pim = ["/calendar", "/contacts", "/tasks", "/notes"]
        .iter()
        .any(|p| path.contains(p));
    let (read, send, delete) = match *method {
        Method::GET | Method::HEAD => (true, false, false),
        Method::DELETE => (false, false, true),
        _ => (false, true, false),
    };
    Scope {
        read,
        send,
        delete,
        accounts,
        folders: ScopeSelector::Subset(folder.map(str::to_string).into_iter().collect()),
        mail: !is_pim,
        pim: is_pim,
        scripts: false,
        ip_allowlist: Vec::new(),
        expires_at: None,
        rate_limit: None,
        mcp_tools: Vec::new(),
        api_tools: Vec::new(),
        unattended_send: false,
    }
}

/// A scope that requires nothing — used by the `/mcp` guard so `require_scope_send`
/// runs only its expiry/IP/rate-limit checks (capability is the per-tool authorizer).
fn nothing_required() -> Scope {
    Scope {
        read: false,
        send: false,
        delete: false,
        accounts: ScopeSelector::Subset(Vec::new()),
        folders: ScopeSelector::Subset(Vec::new()),
        mail: false,
        pim: false,
        scripts: false,
        ip_allowlist: Vec::new(),
        expires_at: None,
        rate_limit: None,
        mcp_tools: Vec::new(),
        api_tools: Vec::new(),
        unattended_send: false,
    }
}

/// Map an enforcement failure to its HTTP status (never leak which check failed
/// beyond the coarse class): expiry→401, IP→403, rate→429, scope→403, bad key→401.
fn scope_error_response(e: &OAuthError) -> Response {
    let (code, msg): (StatusCode, &str) = match e {
        OAuthError::Expired => (StatusCode::UNAUTHORIZED, "credential expired or revoked"),
        OAuthError::IpDenied => (StatusCode::FORBIDDEN, "source ip not permitted"),
        OAuthError::RateLimited => (StatusCode::TOO_MANY_REQUESTS, "rate limit exceeded"),
        OAuthError::InvalidScope => (StatusCode::FORBIDDEN, "scope does not permit this request"),
        OAuthError::InvalidGrant => (StatusCode::UNAUTHORIZED, "invalid api key"),
        _ => (StatusCode::UNAUTHORIZED, "unauthorized"),
    };
    (code, Json(json!({ "error": msg }))).into_response()
}

/// Downscope Sieve JMAP calls by an explicitly presented API key. Native bearer
/// sessions are not API keys. Account-wide scripts require an all-folders grant.
pub(crate) async fn jmap_sieve_scope_guard(
    State(state): State<AppState>,
    mut req: Request,
    next: Next,
) -> Response {
    let Some(key) = extract_api_key(req.headers()) else {
        return next.run(req).await;
    };
    let headers = req.headers().clone();
    let source_ip = client_ip(&headers, req.extensions());
    let body = match axum::body::to_bytes(std::mem::take(req.body_mut()), 2 * 1024 * 1024).await {
        Ok(b) => b,
        Err(_) => return StatusCode::PAYLOAD_TOO_LARGE.into_response(),
    };
    let request: serde_json::Value = match serde_json::from_slice(&body) {
        Ok(v) => v,
        Err(_) => return StatusCode::BAD_REQUEST.into_response(),
    };
    let calls = request["methodCalls"].as_array();
    let has_sieve = calls.is_some_and(|calls| {
        calls.iter().any(|c| {
            c[0].as_str().is_some_and(|name| {
                mw_engine::sieve_jmap::is_sieve_method(name)
                    || mw_engine::sieve_jmap::is_managed_method(name)
            })
        })
    });
    *req.body_mut() = axum::body::Body::from(body);
    if !has_sieve {
        return next.run(req).await;
    }
    let calls = calls.unwrap();
    // A script grant cannot authorize unrelated calls hidden in the same batch.
    if calls.iter().any(|c| {
        !c[0].as_str().is_some_and(|name| {
            mw_engine::sieve_jmap::is_sieve_method(name)
                || mw_engine::sieve_jmap::is_managed_method(name)
        })
    }) {
        return scope_error_response(&OAuthError::InvalidScope);
    }
    let accounts: Vec<String> = calls
        .iter()
        .filter_map(|c| c[1]["accountId"].as_str().map(str::to_string))
        .collect();
    if accounts.len() != calls.len() || accounts.iter().any(|a| a != &accounts[0]) {
        return scope_error_response(&OAuthError::InvalidScope);
    }
    let mut cookie_headers = headers.clone();
    if key.location == KeyLocation::Bearer {
        cookie_headers.remove(header::AUTHORIZATION);
    }
    let cookie = if crate::cookie_value(&headers).is_some() {
        match crate::authed(&state, &cookie_headers).await {
            Ok(s) => Some(s),
            Err(r) => return r,
        }
    } else {
        None
    };
    if cookie.as_ref().is_some_and(|s| s.account_id != accounts[0]) {
        return scope_error_response(&OAuthError::InvalidScope);
    }
    let mut required = nothing_required();
    required.scripts = true;
    required.accounts = ScopeSelector::Subset(vec![accounts[0].clone()]);
    required.folders = ScopeSelector::All;
    let audit = AdminOAuthAudit::new(state.v6.admin.clone());
    let granted = match state
        .v6
        .auth
        .require_scope_send(
            &RequestContext {
                credential: &key.token,
                source_ip,
                resource: None,
            },
            &required,
            audit.as_ref(),
        )
        .await
    {
        Ok(g) => g,
        Err(e) => return scope_error_response(&e),
    };
    // Even an all-accounts key is owned by one mailbox principal here.
    if granted.account_id != accounts[0] {
        return scope_error_response(&OAuthError::InvalidScope);
    }
    if let Err(r) = key_account_gate(&state, &granted.account_id).await {
        return r;
    }
    req.extensions_mut().insert(if cookie.is_some() {
        RestSessionSource::Cookie
    } else {
        RestSessionSource::Key {
            account_id: granted.account_id,
        }
    });
    next.run(req).await
}

/// Authorize script-only blob/session access without promoting a scoped key to
/// unrestricted mailbox authority. Download access is confined to script blobs.
pub(crate) async fn sieve_key_session(
    state: &AppState,
    headers: &HeaderMap,
    ext: &axum::http::Extensions,
    account: Option<&str>,
    blob: Option<&str>,
) -> Result<Option<mw_store::Session>, Response> {
    let Some(key) = extract_api_key(headers) else {
        return Ok(None);
    };
    if state.engine.is_none() {
        return Err(scope_error_response(&OAuthError::InvalidScope));
    }
    let mut required = nothing_required();
    required.scripts = true;
    required.folders = ScopeSelector::All;
    required.accounts = ScopeSelector::Subset(account.into_iter().map(str::to_string).collect());
    let audit = AdminOAuthAudit::new(state.v6.admin.clone());
    let granted = state
        .v6
        .auth
        .require_scope_send(
            &RequestContext {
                credential: &key.token,
                source_ip: client_ip(headers, ext),
                resource: None,
            },
            &required,
            audit.as_ref(),
        )
        .await
        .map_err(|e| scope_error_response(&e))?;
    if account.is_some_and(|a| a != granted.account_id) {
        return Err(scope_error_response(&OAuthError::InvalidScope));
    }
    key_account_gate(state, &granted.account_id).await?;
    let mut cookie_headers = headers.clone();
    if key.location == KeyLocation::Bearer {
        cookie_headers.remove(header::AUTHORIZATION);
    }
    let session = if crate::cookie_value(headers).is_some() {
        let s = crate::authed(state, &cookie_headers).await?;
        if s.account_id != granted.account_id {
            return Err(scope_error_response(&OAuthError::InvalidScope));
        }
        s
    } else {
        let mut s = rest_session(
            state,
            headers,
            RestSessionSource::Key {
                account_id: granted.account_id.clone(),
            },
        )
        .await?;
        crate::domain_upgrade::refresh_session(state, &mut s).await?;
        if s.account_id != granted.account_id {
            return Err(scope_error_response(&OAuthError::InvalidScope));
        }
        s.id.clear();
        s
    };
    if let Some(blob) = blob {
        let rows = state
            .store
            .list_sieve_scripts(&granted.account_id)
            .await
            .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR.into_response())?;
        if !rows.iter().any(|r| {
            serde_json::from_str::<serde_json::Value>(&r.state_json)
                .ok()
                .is_some_and(|v| v["_blobId"].as_str() == Some(blob))
        }) {
            return Err(scope_error_response(&OAuthError::InvalidScope));
        }
    }
    Ok(Some(session))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn hdrs(pairs: &[(&str, &str)]) -> HeaderMap {
        let mut h = HeaderMap::new();
        for (k, v) in pairs {
            h.insert(
                axum::http::HeaderName::from_bytes(k.as_bytes()).unwrap(),
                v.parse().unwrap(),
            );
        }
        h
    }

    #[test]
    fn extracts_key_from_header_and_bearer() {
        let h = hdrs(&[("x-api-key", "mwk_abc.def")]);
        let k = extract_api_key(&h).unwrap();
        assert_eq!(k.token, "mwk_abc.def");
        assert_eq!(k.location, KeyLocation::Header);

        let h = hdrs(&[("authorization", "Bearer mwk_zzz.yyy")]);
        let k = extract_api_key(&h).unwrap();
        assert_eq!(k.location, KeyLocation::Bearer);

        // A non-mwk bearer (native session token) is not a key.
        let h = hdrs(&[("authorization", "Bearer plain-session-id")]);
        assert!(extract_api_key(&h).is_none());
        assert!(extract_api_key(&HeaderMap::new()).is_none());
    }

    #[test]
    fn client_ip_ignores_forwarded_headers_from_an_untrusted_peer() {
        // No ConnectInfo → no source IP at all; a header alone never produces one.
        let empty = axum::http::Extensions::new();
        let h = hdrs(&[("x-forwarded-for", "8.8.8.8, 10.0.0.1")]);
        assert!(client_ip(&h, &empty).is_none());

        // With a peer address and the default posture, the header is ignored.
        let mut ext = axum::http::Extensions::new();
        ext.insert(axum::extract::ConnectInfo(
            "198.51.100.7:52000"
                .parse::<std::net::SocketAddr>()
                .unwrap(),
        ));
        let expect = "198.51.100.7".parse::<IpAddr>().unwrap();
        assert_eq!(client_ip(&h, &ext).unwrap(), expect);

        let h = hdrs(&[("forwarded", "for=1.2.3.4:5678;proto=https")]);
        assert_eq!(client_ip(&h, &ext).unwrap(), expect);

        assert_eq!(client_ip(&HeaderMap::new(), &ext).unwrap(), expect);
    }

    #[test]
    fn required_scope_maps_verb_and_surface() {
        let s = rest_required_scope(&Method::GET, "/api/v1/messages", ScopeSelector::All, None);
        assert!(s.read && s.mail && !s.pim && !s.send);
        let s = rest_required_scope(&Method::GET, "/api/v1/calendar/x", ScopeSelector::All, None);
        assert!(s.read && s.pim && !s.mail);
        let s = rest_required_scope(
            &Method::DELETE,
            "/api/v1/messages/1",
            ScopeSelector::All,
            None,
        );
        assert!(s.delete && !s.read);
    }

    #[test]
    fn the_named_folder_becomes_the_required_folder() {
        assert_eq!(
            named_folder("/api/v1/messages", Some("mailbox=mbx-a&limit=5")).as_deref(),
            Some("mbx-a")
        );
        assert_eq!(named_folder("/api/v1/messages", Some("limit=5")), None);
        assert_eq!(named_folder("/api/v1/messages", Some("mailbox=")), None);
        assert_eq!(named_folder("/api/v1/messages", None), None);
        // Only the message list takes the parameter.
        assert_eq!(
            named_folder("/api/v1/mailboxes", Some("mailbox=mbx-a")),
            None
        );
        let s = rest_required_scope(
            &Method::GET,
            "/api/v1/messages",
            ScopeSelector::All,
            Some("mbx-a"),
        );
        assert_eq!(s.folders, ScopeSelector::Subset(vec!["mbx-a".into()]));
        let s = rest_required_scope(&Method::GET, "/api/v1/messages", ScopeSelector::All, None);
        assert_eq!(s.folders, ScopeSelector::Subset(vec![]));
    }

    #[test]
    fn rest_folders_admit_only_granted_mailboxes() {
        let all = RestFolders::from_grant(&ScopeSelector::All);
        assert!(all.admits_any(["x"].into_iter()));
        let some = RestFolders::from_grant(&ScopeSelector::Subset(vec!["a".into()]));
        assert!(some.admits_any(["b", "a"].into_iter()));
        assert!(!some.admits_any(["b"].into_iter()));
        assert!(!some.admits_any(std::iter::empty()));
    }
}
