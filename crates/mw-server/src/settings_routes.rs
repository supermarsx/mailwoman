//! Settings model C routes (26.20 t32-e10b, worker f01; t32-admin §2.4, R-CFG 1-6).
//!
//! **Admin** (registered in `admin_router.rs` with capabilities):
//! * `GET /admin/settings` — every registered key with its definition, global
//!   value, flags, environment state and how many narrower values it has;
//!   `GET /admin/settings/{key}` — one of them, with an `ETag`.
//! * `PUT /admin/settings/{key}` `{globalValue?, allowUserOverride?, locked?,
//!   dryRun?}` — omitted members keep their stored value; `globalValue: null`
//!   reverts the value to the default. `DELETE` removes the key's stored policy.
//! * `GET /admin/settings/{key}/values?scope=domain|profile|group|admin_user|user
//!   &cursor=&limit=` — the narrower values, one page.
//! * `PUT|DELETE /admin/settings/{key}/domains/{domain}` `{value, locked?, dryRun?}`
//!   and `PUT|DELETE /admin/settings/{key}/users/{id}` `{value}` — a domain value
//!   and an admin's value for one user (`id` is the account id, or the canonical
//!   address for `limit.*`/`quota.*`).
//! * `GET /admin/settings/mail.senderRestrictions/users/{id}` — the stored
//!   override, its write ETag, and the effective policy for that account.
//!
//! Refusals are `{code, detail, field}` ([`AdminApiError`]): `422 invalidValue`
//! with a JSON pointer, `403 useDedicatedRoute` for `signin.*`, `409 pinnedByEnv`
//! for a pinned key, `403 setting_locked` for a domain-scoped admin on a locked
//! row, `422 aboveGlobalLimit` from the limit ceiling, `412 stale` on an `If-Match`
//! mismatch. Locking a key (or turning user overrides off) that has narrower
//! values accepts `dryRun: true` and answers `{impact}` without writing. Every
//! write is audited as `setting-changed` with target `setting:<key>` and the
//! before and after values.
//!
//! **User** (merged into the account-preferences router):
//! * `GET /api/settings` → `{settings: {key: {value, source, locked, lockedBy?,
//!   userValue?}}}` for the keys a user sees;
//! * `PUT /api/settings/{key}` `{value}` → the new entry, or `403
//!   {code:"setting_locked"}` when an admin holds the key;
//! * `DELETE /api/settings/{key}` → the entry after removing the user's value.
//!
//! Five keys keep the user's own value where it lived before the settings model
//! ([`USER_LAYER_ELSEWHERE`]): `appearance.theme|accent|density` in the
//! appearance object, `mail.readReceipts` in `mdn_policy:<account>` (the engine
//! reads it) and `notifications.enabled` in the notification rules. `GET` reads
//! them from there; `PUT`/`DELETE` answer `409 {code:"useDedicatedRoute", route}`
//! naming the route that writes them, which applies the administrator's locks.

#[path = "linked_settings_inheritance.rs"]
mod linked_settings_inheritance;

use axum::Json;
use axum::Router;
use axum::extract::{Path as UrlPath, Query, State};
use axum::http::{HeaderMap, Method, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, put};
use serde::Deserialize;
use serde_json::{Map, Value, json};

use mw_settings::sender_restrictions::{KEY as SENDER_RESTRICTIONS, SenderRestrictions};
use mw_store::settings_policy::{SettingPolicyRow, SettingScope, SettingSubject, SettingValueRow};

use crate::AppState;
use crate::admin_ctx::{
    AdminApiError, AdminCtx, AdminJson, check_if_match, domain_of, etag_of, with_etag,
};
use crate::admin_router::AdminRegistrar;
use crate::capabilities::Capability;
use crate::settings_registry::{
    self as registry, Actor, CeilingError, CeilingTarget, Effective, Refusal, SettingDef,
};

// ─── registration ─────────────────────────────────────────────────────────────
#[path = "settings_transfer.rs"]
mod transfer;

/// The admin settings routes, registered through `admin_router::endpoints`.
pub(crate) fn register(r: &mut impl AdminRegistrar) {
    transfer::register(r);
    r.admin_endpoint(Method::GET, "/settings", Capability::SettingsRead, list);
    r.admin_endpoint(
        Method::GET,
        "/settings/{key}",
        Capability::SettingsRead,
        get_one,
    );
    r.admin_endpoint(
        Method::PUT,
        "/settings/{key}",
        Capability::SettingsWrite,
        put_global,
    );
    r.admin_endpoint(
        Method::DELETE,
        "/settings/{key}",
        Capability::SettingsWrite,
        delete_global,
    );
    r.admin_endpoint(
        Method::GET,
        "/settings/{key}/values",
        Capability::SettingsRead,
        list_values,
    );
    r.admin_endpoint(
        Method::PUT,
        "/settings/{key}/domains/{domain}",
        Capability::SettingsWrite,
        put_domain,
    );
    r.admin_endpoint(
        Method::DELETE,
        "/settings/{key}/domains/{domain}",
        Capability::SettingsWrite,
        delete_domain,
    );
    r.admin_endpoint(
        Method::GET,
        "/settings/{key}/users/{id}",
        Capability::SettingsUserValues,
        get_user_override,
    );
    r.admin_endpoint(
        Method::POST,
        "/settings/mail.senderRestrictions/users/{id}/preview",
        Capability::SettingsUserValues,
        preview_sender_rules,
    );
    r.admin_endpoint(
        Method::PUT,
        "/settings/{key}/users/{id}",
        Capability::SettingsUserValues,
        put_user,
    );
    r.admin_endpoint(
        Method::DELETE,
        "/settings/{key}/users/{id}",
        Capability::SettingsUserValues,
        delete_user,
    );
}

/// The user routes (`/api/settings`), merged by `prefs_routes::prefs_router`.
pub(crate) fn user_router() -> Router<AppState> {
    Router::new()
        .route("/api/settings", get(user_list))
        .route("/api/settings/{key}", put(user_put).delete(user_delete))
        // The caller's own address and detected country (account sign-in geography).
        .route(
            "/api/security/signin-geography/context",
            get(signin_geography_context),
        )
        // The countries seen in this account's successful sign-ins (forgettable).
        .route(
            "/api/security/signin-geography/history",
            get(crate::account_signin_geo::history_view)
                .delete(crate::account_signin_geo::history_forget),
        )
}

async fn signin_geography_context(
    State(state): State<AppState>,
    headers: HeaderMap,
    ext: axum::http::Extensions,
) -> Response {
    if let Err(r) = crate::authed(&state, &headers).await {
        return r;
    }
    let ip = crate::scope_mw::proxy::client_ip(&headers, &ext);
    (
        [(axum::http::header::CACHE_CONTROL, "private, no-store")],
        Json(crate::account_signin_geo::context(ip)),
    )
        .into_response()
}

// ─── shared helpers ───────────────────────────────────────────────────────────

fn refusal(r: Refusal) -> AdminApiError {
    let status = StatusCode::from_u16(r.status).unwrap_or(StatusCode::UNPROCESSABLE_ENTITY);
    let mut e = AdminApiError::new(status, r.code, r.detail);
    if let Some(field) = r.field {
        e = e.at(field);
    }
    if let Some((k, v)) = r.extra {
        e = e.with(k, v);
    }
    e
}

fn ceiling_err(e: CeilingError) -> AdminApiError {
    match e {
        CeilingError::Refused(r) => refusal(r),
        CeilingError::Store(e) => AdminApiError::internal(e),
    }
}

fn def_of(key: &str) -> Result<&'static SettingDef, AdminApiError> {
    registry::lookup(key).ok_or_else(|| AdminApiError::not_found(format!("no setting named {key}")))
}

/// The ceiling's view of the caller: unscoped when `settings.write` is held for
/// all domains.
fn actor_of(ctx: &AdminCtx, cap: Capability) -> Actor {
    match ctx.domain_filter(cap) {
        None => Actor::Unscoped,
        Some(set) => Actor::Domains(set.iter().cloned().collect()),
    }
}

fn parse_json(s: &str) -> Value {
    serde_json::from_str(s).unwrap_or(Value::Null)
}

fn policy_json(p: Option<&SettingPolicyRow>) -> Value {
    match p {
        None => Value::Null,
        Some(p) => json!({
            "globalValue": p.global_value.as_deref().map(parse_json),
            "allowUserOverride": p.allow_user_override,
            "globalLocked": p.global_locked,
            "updatedBy": p.updated_by,
            "updatedAt": p.updated_at,
        }),
    }
}

fn value_json(v: Option<&SettingValueRow>) -> Value {
    match v {
        None => Value::Null,
        Some(v) => json!({
            "scope": v.scope.as_str(),
            "scopeId": v.scope_id,
            "value": parse_json(&v.value),
            "locked": v.locked,
            "updatedBy": v.updated_by,
            "updatedAt": v.updated_at,
        }),
    }
}

fn now() -> i64 {
    chrono::Utc::now().timestamp()
}

/// Append the `setting-changed` audit row (R-CFG 3). Best effort, like every
/// other admin audit append: a failed append is logged and the write stands.
async fn audit(state: &AppState, ctx: &AdminCtx, key: &str, detail: Value) {
    state.push.preferences_changed(None);
    let entry = mw_admin::AuditLogEntry {
        id: uuid::Uuid::new_v4().to_string(),
        ts: chrono::Utc::now().to_rfc3339(),
        actor: ctx.username.clone(),
        actor_kind: mw_admin::ActorKind::Admin,
        action: "setting-changed".to_string(),
        target: Some(format!("setting:{key}")),
        detail_json: mw_admin::redact_detail(&detail),
        ip: None,
    };
    if let Err(e) = state.v6.admin.audit(entry).await {
        tracing::warn!("settings audit append failed: {e}");
    }
}

/// The overview entry of one key.
fn describe_key(
    def: &SettingDef,
    key: &str,
    policy: Option<&SettingPolicyRow>,
    counts: &Map<String, Value>,
) -> Value {
    let effective = registry::resolve_loaded(
        def,
        key,
        &SettingSubject::default(),
        policy,
        &[],
        &registry::process_env,
    );
    let env = registry::env_state(def, &registry::process_env).map(|e| {
        json!({
            "var": e.var,
            "precedence": e.precedence.as_str(),
            "set": e.value.is_some(),
            "value": e.value,
        })
    });
    let stored = policy_json(policy);
    let mut v = def.describe();
    v["key"] = Value::String(key.to_string());
    v["stored"] = stored.clone();
    v["globalValue"] = policy
        .and_then(|p| p.global_value.as_deref())
        .map(parse_json)
        .unwrap_or(Value::Null);
    v["allowUserOverride"] = Value::Bool(match def.scopes {
        registry::Scopes::GlobalDomainUser => policy.is_none_or(|p| p.allow_user_override),
        _ => false,
    });
    v["globalLocked"] = Value::Bool(policy.is_some_and(|p| p.global_locked));
    v["updatedBy"] = policy
        .map(|p| Value::String(p.updated_by.clone()))
        .unwrap_or(Value::Null);
    v["updatedAt"] = policy.map(|p| json!(p.updated_at)).unwrap_or(Value::Null);
    v["effective"] = json!({ "value": effective.value, "source": effective.source.as_str() });
    v["envState"] = env.unwrap_or(Value::Null);
    v["overrides"] = Value::Object(counts.clone());
    v["etag"] = Value::String(etag_of(&stored));
    // Flat aliases of the definition for the console's `RegistryEntry` reader
    // (`screens/Admin/shell/adminApi.ts`, `sourceFromRegistry`).
    let kind = def.kind.describe();
    v["type"] = kind["type"].clone();
    for (alias, member) in [
        ("min", "min"),
        ("max", "max"),
        ("options", "values"),
        ("maxLength", "maxLength"),
    ] {
        if let Some(x) = kind.get(member) {
            v[alias] = x.clone();
        }
    }
    v["locked"] = v["globalLocked"].clone();
    if let Some((var, p)) = def.env {
        v["envVar"] = Value::String(var.to_string());
        v["precedence"] = Value::String(p.as_str().to_string());
    }
    v
}

async fn counts_for(
    state: &AppState,
) -> Result<std::collections::HashMap<String, Map<String, Value>>, AdminApiError> {
    let mut out: std::collections::HashMap<String, Map<String, Value>> = Default::default();
    for c in state.store.count_setting_values().await? {
        out.entry(c.key)
            .or_default()
            .insert(c.scope.as_str().to_string(), json!(c.count));
    }
    Ok(out)
}

// ─── admin: global ────────────────────────────────────────────────────────────

async fn list(State(state): State<AppState>, _ctx: AdminCtx) -> Result<Response, AdminApiError> {
    let policies = state.store.list_setting_policies().await?;
    let counts = counts_for(&state).await?;
    let empty = Map::new();
    let mut items = Vec::new();
    for def in registry::REGISTRY.iter().filter(|d| !d.is_family()) {
        let policy = policies.iter().find(|p| p.key == def.key);
        items.push(describe_key(
            def,
            def.key,
            policy,
            counts.get(def.key).unwrap_or(&empty),
        ));
    }
    // Family members that have a stored value of any kind.
    let mut family: Vec<&str> = policies
        .iter()
        .map(|p| p.key.as_str())
        .chain(counts.keys().map(String::as_str))
        .filter(|k| registry::lookup(k).is_some_and(SettingDef::is_family))
        .collect();
    family.sort_unstable();
    family.dedup();
    for key in family {
        if let Some(def) = registry::lookup(key) {
            let policy = policies.iter().find(|p| p.key == key);
            items.push(describe_key(
                def,
                key,
                policy,
                counts.get(key).unwrap_or(&empty),
            ));
        }
    }
    let families: Vec<Value> = registry::REGISTRY
        .iter()
        .filter(|d| d.is_family())
        .map(SettingDef::describe)
        .collect();
    let body = json!({ "settings": items, "families": families, "propagationSecs": 30 });
    let etag = etag_of(&body);
    Ok(with_etag(Json(body), &etag))
}

async fn one(
    state: &AppState,
    key: &str,
) -> Result<(Value, Option<SettingPolicyRow>), AdminApiError> {
    let def = def_of(key)?;
    let policy = state.store.get_setting_policy(key).await?;
    let counts = counts_for(state).await?;
    let empty = Map::new();
    Ok((
        describe_key(def, key, policy.as_ref(), counts.get(key).unwrap_or(&empty)),
        policy,
    ))
}

async fn get_one(
    State(state): State<AppState>,
    _ctx: AdminCtx,
    UrlPath(key): UrlPath<String>,
) -> Result<Response, AdminApiError> {
    let (item, _) = one(&state, &key).await?;
    let etag = item["etag"].as_str().unwrap_or_default().to_string();
    Ok(with_etag(Json(item), &etag))
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct GlobalPut {
    /// Absent = keep; `null` = back to the default.
    #[serde(default, with = "present")]
    global_value: Option<Value>,
    allow_user_override: Option<bool>,
    locked: Option<bool>,
    #[serde(default)]
    dry_run: bool,
    #[serde(default)]
    confirm_last_superadmin_loss: bool,
}

/// Tells an absent member (`None`) from an explicit `null` (`Some(Null)`).
mod present {
    use serde::{Deserialize, Deserializer};
    use serde_json::Value;

    pub fn deserialize<'de, D: Deserializer<'de>>(d: D) -> Result<Option<Value>, D::Error> {
        Value::deserialize(d).map(Some)
    }
}

/// How many narrower values a lock or an override switch-off would overrule.
/// One consequence of a write: how many, and the first [`IMPACT_NAMES`] names
/// (the shape the console's `parseImpact` reads).
fn impact_item(count: usize, names: Vec<String>) -> Value {
    json!({ "count": count, "names": names })
}

/// Names listed per consequence in a dry run (UX6: the first 20).
const IMPACT_NAMES: usize = 20;

async fn global_impact(state: &AppState, key: &str) -> Result<Value, AdminApiError> {
    let mut impact = Map::new();
    for scope in SettingScope::ALL {
        let rows = state
            .store
            .list_setting_values(key, scope, None, 500)
            .await?;
        if rows.is_empty() {
            continue;
        }
        let names = rows
            .iter()
            .take(IMPACT_NAMES)
            .map(|r| r.scope_id.clone())
            .collect();
        impact.insert(
            format!("{}Values", camel(scope)),
            impact_item(rows.len(), names),
        );
    }
    Ok(Value::Object(impact))
}

fn camel(scope: SettingScope) -> &'static str {
    match scope {
        SettingScope::Domain => "domain",
        SettingScope::Profile => "profile",
        SettingScope::Group => "group",
        SettingScope::AdminUser => "adminUser",
        SettingScope::User => "user",
    }
}

fn require_last_superadmin_match(headers: &HeaderMap, current: &str) -> Result<(), AdminApiError> {
    match headers.get(axum::http::header::IF_MATCH) {
        None => Err(AdminApiError::new(
            StatusCode::PRECONDITION_REQUIRED,
            "preconditionRequired",
            "Read this setting and send its exact If-Match version before changing last Super admin protection.",
        )),
        Some(value) if value.to_str().ok() == Some(current) => Ok(()),
        Some(_) => Err(AdminApiError::stale(None, None)),
    }
}

async fn require_last_superadmin_policy_writer(
    state: &AppState,
    ctx: &AdminCtx,
) -> Result<(), AdminApiError> {
    let id = ctx.account_id.as_deref().ok_or_else(|| {
        AdminApiError::new(
            StatusCode::FORBIDDEN,
            "superAdminRequired",
            "A full Super admin account is required.",
        )
    })?;
    let account = state.store.get_admin_account(id).await?.ok_or_else(|| {
        AdminApiError::new(
            StatusCode::FORBIDDEN,
            "superAdminRequired",
            "A full Super admin account is required.",
        )
    })?;
    if !crate::admin_roles::is_full_super(state, &account).await? {
        return Err(AdminApiError::new(
            StatusCode::FORBIDDEN,
            "superAdminRequired",
            "A full Super admin account is required.",
        ));
    }
    crate::step_up::require_admin(state, ctx, crate::step_up::StepUpAction::AdminRoleChange).await
}

async fn put_global(
    State(state): State<AppState>,
    ctx: AdminCtx,
    headers: HeaderMap,
    UrlPath(key): UrlPath<String>,
    AdminJson(body): AdminJson<GlobalPut>,
) -> Result<Response, AdminApiError> {
    ctx.require_unscoped(Capability::SettingsWrite)?;
    let def = def_of(&key)?;
    registry::refuse_if_dedicated(def).map_err(refusal)?;
    let current = state.store.get_setting_policy(&key).await?;
    let stored = policy_json(current.as_ref());
    if key == "admin.allowLastSuperadminLoss" && !body.dry_run {
        require_last_superadmin_match(&headers, &etag_of(&stored))?;
    }
    check_if_match(
        &headers,
        &etag_of(&stored),
        current.as_ref().map(|p| p.updated_by.as_str()),
        current.as_ref().map(|p| p.updated_at),
    )?;
    let global_value = match &body.global_value {
        None => current.as_ref().and_then(|p| p.global_value.clone()),
        Some(v) => {
            registry::refuse_if_pinned(def, &registry::process_env).map_err(refusal)?;
            if v.is_null() {
                None
            } else {
                Some(
                    registry::validate(def, v, "/globalValue")
                        .map_err(refusal)?
                        .to_string(),
                )
            }
        }
    };
    if let Some(v) = &body.global_value
        && !v.is_null()
    {
        registry::ceiling(
            &state.store,
            &actor_of(&ctx, Capability::SettingsWrite),
            &key,
            CeilingTarget::Global,
            v,
        )
        .await
        .map_err(ceiling_err)?;
    }
    let user_scoped = def.scopes == registry::Scopes::GlobalDomainUser;
    let allow_user_override = match body.allow_user_override {
        Some(true) if !user_scoped => {
            return Err(AdminApiError::invalid(
                "notUserScoped",
                format!("{key} cannot be set by users"),
                "/allowUserOverride",
            ));
        }
        Some(b) => b,
        None => current
            .as_ref()
            .map_or(def.user_override, |p| p.allow_user_override),
    } && user_scoped;
    let global_locked = body
        .locked
        .unwrap_or_else(|| current.as_ref().is_some_and(|p| p.global_locked));
    let was_locked = current.as_ref().is_some_and(|p| p.global_locked);
    let was_open = current
        .as_ref()
        .map_or(def.user_override, |p| p.allow_user_override);
    if body.dry_run {
        let tightening = (global_locked && !was_locked) || (was_open && !allow_user_override);
        let impact = if tightening {
            global_impact(&state, &key).await?
        } else {
            json!({})
        };
        return Ok(Json(json!({ "dryRun": true, "impact": impact })).into_response());
    }
    if key == "admin.allowLastSuperadminLoss" {
        require_last_superadmin_policy_writer(&state, &ctx).await?;
        if global_value.as_deref() == Some("true")
            && current.as_ref().and_then(|p| p.global_value.as_deref()) != Some("true")
            && !body.confirm_last_superadmin_loss
        {
            return Err(AdminApiError::new(
                StatusCode::UNPROCESSABLE_ENTITY,
                "confirmationRequired",
                "Confirm that subsequent changes may leave this deployment without any Super admin access.",
            ));
        }
    }
    let row = SettingPolicyRow {
        key: key.clone(),
        global_value,
        allow_user_override,
        global_locked,
        updated_by: ctx.username.clone(),
        updated_at: now(),
    };
    if !state
        .store
        .compare_setting_policy(&key, current.as_ref(), Some(&row))
        .await?
    {
        return Err(AdminApiError::stale(None, None));
    }
    if key.starts_with("security.protection.")
        || key.starts_with("security.protocol.")
        || key.starts_with("security.health.")
    {
        state.request_protection.invalidate();
    }
    if key.starts_with("web.assets.cache.") {
        state.public_assets.refresh(&state.store).await;
    }
    // t48: turning linking or credential storage off deployment-wide deletes
    // every stored linked-mailbox credential now, not at each link's next use.
    if (key == "accounts.linkingEnabled" || key == crate::linked_accounts::STORE_CREDENTIALS_KEY)
        && row.global_value.as_deref() == Some("false")
    {
        match state.store.delete_all_linked_credentials().await {
            Ok(removed) => {
                audit(
                    &state,
                    &ctx,
                    &key,
                    json!({ "scope": "global", "linkedCredentialsDeleted": removed }),
                )
                .await
            }
            Err(e) => tracing::error!("linked credentials not deleted after {key} off: {e}"),
        }
    }
    audit(
        &state,
        &ctx,
        &key,
        json!({ "scope": "global", "before": stored, "after": policy_json(Some(&row)) }),
    )
    .await;
    let (item, _) = one(&state, &key).await?;
    let etag = item["etag"].as_str().unwrap_or_default().to_string();
    Ok(with_etag(Json(item), &etag))
}

/// One key as `GET /settings/<key>` describes it (t97: the Adaptive protection
/// page reads its rules through this).
pub(crate) async fn describe_setting(state: &AppState, key: &str) -> Result<Value, AdminApiError> {
    Ok(one(state, key).await?.0)
}

/// t97: write several global values in one request, as the generic route writes
/// each (registry validation, env pins, ceilings, a `setting-changed` audit row
/// per key, cache invalidation). `Value::Null` returns a key to its default.
/// Every change is checked before any is written, so a refused value leaves the
/// whole set unchanged; `etag` (the key's `etag`) refuses a stale write with
/// `412`. The caller checks capabilities and step-up.
pub(crate) async fn write_global_values(
    state: &AppState,
    ctx: &AdminCtx,
    changes: &[(String, Value, Option<String>)],
) -> Result<Vec<Value>, AdminApiError> {
    let mut planned = Vec::with_capacity(changes.len());
    for (index, (key, value, etag)) in changes.iter().enumerate() {
        let field = format!("/changes/{index}/value");
        let def = def_of(key)?;
        registry::refuse_if_dedicated(def).map_err(refusal)?;
        let current = state.store.get_setting_policy(key).await?;
        let stored = policy_json(current.as_ref());
        if let Some(expected) = etag
            && expected.trim_matches('"') != etag_of(&stored).trim_matches('"')
        {
            return Err(AdminApiError::stale(
                current.as_ref().map(|p| p.updated_by.as_str()),
                current.as_ref().map(|p| p.updated_at),
            )
            .at(format!("/changes/{index}")));
        }
        let global_value = if value.is_null() {
            None
        } else {
            registry::refuse_if_pinned(def, &registry::process_env).map_err(refusal)?;
            let valid = registry::validate(def, value, &field).map_err(refusal)?;
            registry::ceiling(
                &state.store,
                &actor_of(ctx, Capability::SettingsWrite),
                key,
                CeilingTarget::Global,
                value,
            )
            .await
            .map_err(ceiling_err)?;
            Some(valid.to_string())
        };
        planned.push((key.clone(), def, current, stored, global_value));
    }
    let mut out = Vec::with_capacity(planned.len());
    for (key, def, current, stored, global_value) in planned {
        let keep_row = global_value.is_some()
            || current
                .as_ref()
                .is_some_and(|p| p.global_locked || p.allow_user_override != def.user_override);
        let row = keep_row.then(|| SettingPolicyRow {
            key: key.clone(),
            global_value: global_value.clone(),
            allow_user_override: current
                .as_ref()
                .map_or(def.user_override, |p| p.allow_user_override),
            global_locked: current.as_ref().is_some_and(|p| p.global_locked),
            updated_by: ctx.username.clone(),
            updated_at: now(),
        });
        if !state
            .store
            .compare_setting_policy(&key, current.as_ref(), row.as_ref())
            .await?
        {
            return Err(AdminApiError::stale(None, None));
        }
        if key.starts_with("security.protection.")
            || key.starts_with("security.protocol.")
            || key.starts_with("security.health.")
        {
            state.request_protection.invalidate();
        }
        if key.starts_with("web.assets.cache.") {
            state.public_assets.refresh(&state.store).await;
        }
        audit(
            state,
            ctx,
            &key,
            json!({ "scope": "global", "before": stored, "after": policy_json(row.as_ref()) }),
        )
        .await;
        out.push(one(state, &key).await?.0);
    }
    Ok(out)
}

async fn delete_global(
    State(state): State<AppState>,
    ctx: AdminCtx,
    headers: HeaderMap,
    UrlPath(key): UrlPath<String>,
) -> Result<Response, AdminApiError> {
    ctx.require_unscoped(Capability::SettingsWrite)?;
    if key == "admin.allowLastSuperadminLoss" {
        require_last_superadmin_policy_writer(&state, &ctx).await?;
    }
    let def = def_of(&key)?;
    registry::refuse_if_dedicated(def).map_err(refusal)?;
    let current = state.store.get_setting_policy(&key).await?;
    let stored = policy_json(current.as_ref());
    if key == "admin.allowLastSuperadminLoss" {
        require_last_superadmin_match(&headers, &etag_of(&stored))?;
    }
    check_if_match(
        &headers,
        &etag_of(&stored),
        current.as_ref().map(|p| p.updated_by.as_str()),
        current.as_ref().map(|p| p.updated_at),
    )?;
    if !state
        .store
        .compare_setting_policy(&key, current.as_ref(), None)
        .await?
    {
        return Err(AdminApiError::stale(None, None));
    }
    if key.starts_with("security.protection.")
        || key.starts_with("security.protocol.")
        || key.starts_with("security.health.")
    {
        state.request_protection.invalidate();
    }
    if key.starts_with("web.assets.cache.") {
        state.public_assets.refresh(&state.store).await;
    }
    if current.is_some() {
        audit(
            &state,
            &ctx,
            &key,
            json!({ "scope": "global", "before": stored, "after": null }),
        )
        .await;
    }
    let (item, _) = one(&state, &key).await?;
    let etag = item["etag"].as_str().unwrap_or_default().to_string();
    Ok(with_etag(Json(item), &etag))
}

// ─── admin: narrower values ───────────────────────────────────────────────────

#[derive(Debug, Deserialize)]
struct ValuesQuery {
    scope: String,
    cursor: Option<String>,
    limit: Option<i64>,
}

async fn list_values(
    State(state): State<AppState>,
    ctx: AdminCtx,
    UrlPath(key): UrlPath<String>,
    Query(q): Query<ValuesQuery>,
) -> Result<Response, AdminApiError> {
    let def = def_of(&key)?;
    let scope = SettingScope::parse(&q.scope).ok_or_else(|| {
        AdminApiError::invalid(
            "invalidScope",
            "scope must be domain, profile, group, admin_user or user",
            "/scope",
        )
    })?;
    let user_scope = matches!(scope, SettingScope::AdminUser | SettingScope::User);
    if user_scope {
        ctx.require(Capability::SettingsUserValues)?;
    }
    let filter = ctx.domain_filter(if user_scope {
        Capability::SettingsUserValues
    } else {
        Capability::SettingsRead
    });
    if filter.is_some()
        && (matches!(scope, SettingScope::Profile | SettingScope::Group)
            || (user_scope && def.scope_id == registry::ScopeId::Account))
    {
        // Rows that are not keyed by a domain or an address cannot be filtered
        // to a domain-scoped admin's domains.
        ctx.require_unscoped(if user_scope {
            Capability::SettingsUserValues
        } else {
            Capability::SettingsRead
        })?;
    }
    let limit = q.limit.unwrap_or(100).clamp(1, 500);
    let rows = state
        .store
        .list_setting_values(&key, scope, q.cursor.as_deref(), limit)
        .await?;
    let next = (rows.len() as i64 == limit).then(|| rows.last().map(|r| r.scope_id.clone()));
    let mut visible = Vec::new();
    for row in &rows {
        if let Some(set) = filter {
            let domain = if scope == SettingScope::Domain {
                state.store.canonical_policy_domain(&row.scope_id).await?
            } else {
                user_domain(&state, &row.scope_id)
                    .await?
                    .unwrap_or_default()
            };
            if !set.contains(&domain) {
                continue;
            }
        }
        let mut value = value_json(Some(row));
        value["etag"] = Value::String(etag_of(&value_json(Some(row))));
        visible.push(value);
    }
    Ok(Json(json!({ "values": visible, "nextCursor": next.flatten() })).into_response())
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct ScopedPut {
    value: Value,
    locked: Option<bool>,
    #[serde(default)]
    dry_run: bool,
}

/// The common refusals of a write to a narrower scope.
fn check_scoped_write(
    def: &SettingDef,
    key: &str,
    scope: SettingScope,
) -> Result<(), AdminApiError> {
    registry::refuse_if_dedicated(def).map_err(refusal)?;
    if !def.scopes.allows(scope) {
        return Err(AdminApiError::invalid(
            "scopeNotAllowed",
            format!("{key} can be set {} only", def.scopes.as_str()),
            "/value",
        ));
    }
    registry::refuse_if_pinned(def, &registry::process_env).map_err(refusal)
}

async fn put_domain(
    State(state): State<AppState>,
    ctx: AdminCtx,
    headers: HeaderMap,
    UrlPath((key, domain)): UrlPath<(String, String)>,
    AdminJson(body): AdminJson<ScopedPut>,
) -> Result<Response, AdminApiError> {
    let domain = state.store.canonical_policy_domain(&domain).await?;
    ctx.require_domain(&domain)?;
    let def = def_of(&key)?;
    check_scoped_write(def, &key, SettingScope::Domain)?;
    let value = registry::validate(def, &body.value, "/value").map_err(refusal)?;
    let current = state
        .store
        .get_setting_value(SettingScope::Domain, &domain, &key)
        .await?;
    let before = value_json(current.as_ref());
    check_if_match(
        &headers,
        &etag_of(&before),
        current.as_ref().map(|r| r.updated_by.as_str()),
        current.as_ref().map(|r| r.updated_at),
    )?;
    let unscoped = ctx.has_unscoped(Capability::SettingsWrite);
    if !unscoped {
        if current.as_ref().is_some_and(|r| r.locked) {
            return Err(refusal(Refusal::locked(format!(
                "{key} is locked for {domain} by an administrator for all domains"
            ))));
        }
        if body.locked == Some(true) {
            return Err(AdminApiError::unscoped_required(Capability::SettingsWrite).at("/locked"));
        }
    }
    let actor = actor_of(&ctx, Capability::SettingsWrite);
    registry::ceiling(
        &state.store,
        &actor,
        &key,
        CeilingTarget::Domain(&domain),
        &value,
    )
    .await
    .map_err(ceiling_err)?;
    let locked = body
        .locked
        .unwrap_or_else(|| current.as_ref().is_some_and(|r| r.locked));
    if body.dry_run {
        let impact = if locked && !current.as_ref().is_some_and(|r| r.locked) {
            domain_impact(&state, &key, &domain).await?
        } else {
            json!({})
        };
        return Ok(Json(json!({ "dryRun": true, "impact": impact })).into_response());
    }
    let row = SettingValueRow {
        scope: SettingScope::Domain,
        scope_id: domain.clone(),
        key: key.clone(),
        value: value.to_string(),
        locked,
        updated_by: ctx.username.clone(),
        updated_at: now(),
    };
    state.store.put_setting_value(&row).await?;
    let after = value_json(Some(&row));
    audit(
        &state,
        &ctx,
        &key,
        json!({ "scope": "domain", "domain": domain, "before": before, "after": after }),
    )
    .await;
    let etag = etag_of(&after);
    let mut out = after;
    out["etag"] = Value::String(etag.clone());
    Ok(with_etag(Json(out), &etag))
}

/// How many per-user values in `domain` a domain lock would overrule.
async fn domain_impact(state: &AppState, key: &str, domain: &str) -> Result<Value, AdminApiError> {
    let mut impact = Map::new();
    for scope in [SettingScope::AdminUser, SettingScope::User] {
        let mut n = 0;
        let mut names = Vec::new();
        for r in state
            .store
            .list_setting_values(key, scope, None, 500)
            .await?
        {
            if user_domain(state, &r.scope_id).await?.as_deref() == Some(domain) {
                n += 1;
                if names.len() < IMPACT_NAMES {
                    names.push(r.scope_id.clone());
                }
            }
        }
        if n > 0 {
            impact.insert(format!("{}Values", camel(scope)), impact_item(n, names));
        }
    }
    Ok(Value::Object(impact))
}

/// The domain of a per-user scope id: the address's domain, or the domain of the
/// account's sign-in name.
async fn user_domain(state: &AppState, id: &str) -> Result<Option<String>, mw_store::StoreError> {
    let raw = if id.contains('@') {
        Some(domain_of(id))
    } else {
        match state.store.get_account(id).await {
            Ok(a) if a.username.contains('@') => Some(domain_of(&a.username)),
            Ok(_) | Err(mw_store::StoreError::NotFound) => None,
            Err(e) => return Err(e),
        }
    };
    match raw {
        Some(domain) => Ok(Some(state.store.canonical_policy_domain(&domain).await?)),
        None => Ok(None),
    }
}

async fn delete_domain(
    State(state): State<AppState>,
    ctx: AdminCtx,
    headers: HeaderMap,
    UrlPath((key, domain)): UrlPath<(String, String)>,
) -> Result<Response, AdminApiError> {
    let domain = state.store.canonical_policy_domain(&domain).await?;
    ctx.require_domain(&domain)?;
    let def = def_of(&key)?;
    registry::refuse_if_dedicated(def).map_err(refusal)?;
    let current = state
        .store
        .get_setting_value(SettingScope::Domain, &domain, &key)
        .await?;
    let before = value_json(current.as_ref());
    check_if_match(
        &headers,
        &etag_of(&before),
        current.as_ref().map(|r| r.updated_by.as_str()),
        current.as_ref().map(|r| r.updated_at),
    )?;
    if current.as_ref().is_some_and(|r| r.locked) && !ctx.has_unscoped(Capability::SettingsWrite) {
        return Err(refusal(Refusal::locked(format!(
            "{key} is locked for {domain} by an administrator for all domains"
        ))));
    }
    if current.is_some() {
        state
            .store
            .delete_setting_value(SettingScope::Domain, &domain, &key)
            .await?;
        audit(
            &state,
            &ctx,
            &key,
            json!({ "scope": "domain", "domain": domain, "before": before, "after": null }),
        )
        .await;
    }
    Ok(StatusCode::NO_CONTENT.into_response())
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct UserPut {
    value: Value,
}

/// The per-user scope id for `def`: the account id as given, or the address
/// lower-cased (t32-q A15).
async fn user_scope_id(
    store: &mw_store::Store,
    def: &SettingDef,
    id: &str,
) -> Result<String, mw_store::StoreError> {
    match def.scope_id {
        registry::ScopeId::Account => Ok(id.to_string()),
        registry::ScopeId::Address => store.canonical_policy_address(id).await,
    }
}

/// Check that the caller may act on the user `id`, and return that user's domain
/// when it is known.
async fn require_user(
    state: &AppState,
    ctx: &AdminCtx,
    id: &str,
) -> Result<Option<String>, AdminApiError> {
    let domain = user_domain(state, id).await?;
    match &domain {
        Some(d) => ctx.require_domain(d)?,
        None => ctx.require_unscoped(Capability::SettingsUserValues)?,
    }
    Ok(domain)
}

async fn require_sender_policy_user(
    state: &AppState,
    ctx: &AdminCtx,
    id: &str,
) -> Result<(String, String), AdminApiError> {
    let identity = state
        .store
        .audit_identity("user", id)
        .await?
        .ok_or_else(|| AdminApiError::not_found("Unknown account."))?;
    let address = state
        .store
        .canonical_policy_address(identity.address.as_deref().unwrap_or_default())
        .await?;
    let domain = domain_of(&address);
    if domain.is_empty() {
        ctx.require_unscoped(Capability::SettingsUserValues)?;
    } else {
        ctx.require_domain(&domain)?;
    }
    if state.store.native_personal_subject(id).await?.is_none() {
        return Err(AdminApiError::conflict(
            "senderPolicyNeedsNativeAccount",
            "Per-user sender restrictions require a verified native mailbox.",
        ));
    }
    Ok((domain, address))
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct SenderRulePreview {
    sender: String,
    rules: Value,
}

async fn preview_sender_rules(
    State(state): State<AppState>,
    ctx: AdminCtx,
    UrlPath(id): UrlPath<String>,
    AdminJson(body): AdminJson<SenderRulePreview>,
) -> Result<Response, AdminApiError> {
    require_sender_policy_user(&state, &ctx, &id).await?;
    let sender = body.sender.trim();
    if sender.len() > 254 || SenderRestrictions::parse(&json!({"addresses":[sender]})).is_err() {
        return Err(AdminApiError::invalid(
            "invalidValue",
            "Enter a complete email address.",
            "/sender",
        ));
    }
    let rules = SenderRestrictions::parse(&body.rules)
        .map_err(|detail| AdminApiError::invalid("invalidValue", detail, "/rules"))?;
    Ok((
        [(axum::http::header::CACHE_CONTROL, "no-store")],
        Json(json!({"matches": rules.allows(sender)})),
    )
        .into_response())
}

async fn get_user_override(
    State(state): State<AppState>,
    ctx: AdminCtx,
    UrlPath((key, id)): UrlPath<(String, String)>,
) -> Result<Response, AdminApiError> {
    if key != SENDER_RESTRICTIONS {
        return Err(AdminApiError::not_found(
            "No per-user editor for this setting.",
        ));
    }
    let def = def_of(&key)?;
    let (domain, address) = require_sender_policy_user(&state, &ctx, &id).await?;
    let subject = SettingSubject {
        personal_owner: None,
        account_id: &id,
        domain: &domain,
        address: &address,
    };
    let inputs = state
        .store
        .settings_resolution_inputs_for(&subject, &key)
        .await?;
    let effective = registry::resolve_loaded(
        def,
        &key,
        &inputs.canonical.as_subject(),
        inputs.policies.iter().find(|row| row.key == key),
        &inputs.values,
        &registry::process_env,
    );
    let stored = inputs
        .values
        .iter()
        .find(|row| row.key == key && row.scope == SettingScope::AdminUser && row.scope_id == id);
    let mut value = value_json(stored);
    let etag = etag_of(&value);
    if stored.is_some() {
        value["etag"] = json!(etag);
    }
    Ok(with_etag(
        (
            [(axum::http::header::CACHE_CONTROL, "no-store")],
            Json(json!({
                "value": value,
                "effective": {
                    "value": effective.value,
                    "source": effective.source.as_str(),
                    "locked": effective.locked_by.is_some(),
                },
            })),
        ),
        &etag,
    ))
}

async fn put_user(
    State(state): State<AppState>,
    ctx: AdminCtx,
    headers: HeaderMap,
    UrlPath((key, id)): UrlPath<(String, String)>,
    AdminJson(body): AdminJson<UserPut>,
) -> Result<Response, AdminApiError> {
    let def = def_of(&key)?;
    let id = user_scope_id(&state.store, def, &id).await?;
    let domain = if key == SENDER_RESTRICTIONS {
        Some(require_sender_policy_user(&state, &ctx, &id).await?.0)
    } else {
        require_user(&state, &ctx, &id).await?
    };
    check_scoped_write(def, &key, SettingScope::AdminUser)?;
    let value = registry::validate(def, &body.value, "/value").map_err(refusal)?;
    let actor = actor_of(&ctx, Capability::SettingsUserValues);
    registry::ceiling(
        &state.store,
        &actor,
        &key,
        CeilingTarget::User {
            domain: domain.as_deref().unwrap_or_default(),
        },
        &value,
    )
    .await
    .map_err(ceiling_err)?;
    let current = state
        .store
        .get_setting_value(SettingScope::AdminUser, &id, &key)
        .await?;
    let before = value_json(current.as_ref());
    check_if_match(
        &headers,
        &etag_of(&before),
        current.as_ref().map(|r| r.updated_by.as_str()),
        current.as_ref().map(|r| r.updated_at),
    )?;
    let row = SettingValueRow {
        scope: SettingScope::AdminUser,
        scope_id: id.clone(),
        key: key.clone(),
        value: value.to_string(),
        locked: false,
        updated_by: ctx.username.clone(),
        updated_at: now(),
    };
    state.store.put_setting_value(&row).await?;
    let after = value_json(Some(&row));
    audit(
        &state,
        &ctx,
        &key,
        json!({ "scope": "admin_user", "user": id, "before": before, "after": after }),
    )
    .await;
    let etag = etag_of(&after);
    let mut out = after;
    out["etag"] = Value::String(etag.clone());
    Ok(with_etag(Json(out), &etag))
}

async fn delete_user(
    State(state): State<AppState>,
    ctx: AdminCtx,
    headers: HeaderMap,
    UrlPath((key, id)): UrlPath<(String, String)>,
) -> Result<Response, AdminApiError> {
    let def = def_of(&key)?;
    let id = user_scope_id(&state.store, def, &id).await?;
    if key == SENDER_RESTRICTIONS {
        require_sender_policy_user(&state, &ctx, &id).await?;
    } else {
        require_user(&state, &ctx, &id).await?;
    }
    registry::refuse_if_dedicated(def).map_err(refusal)?;
    let current = state
        .store
        .get_setting_value(SettingScope::AdminUser, &id, &key)
        .await?;
    let before = value_json(current.as_ref());
    check_if_match(
        &headers,
        &etag_of(&before),
        current.as_ref().map(|r| r.updated_by.as_str()),
        current.as_ref().map(|r| r.updated_at),
    )?;
    if current.is_some() {
        state
            .store
            .delete_setting_value(SettingScope::AdminUser, &id, &key)
            .await?;
        audit(
            &state,
            &ctx,
            &key,
            json!({ "scope": "admin_user", "user": id, "before": before, "after": null }),
        )
        .await;
    }
    Ok(StatusCode::NO_CONTENT.into_response())
}

// ─── user ─────────────────────────────────────────────────────────────────────

/// The resolution subject of a signed-in user: the domain and canonical address
/// from the session's sign-in name, and the account id.
pub(crate) struct UserSubject {
    pub proxy_policy_owner: Option<String>,
    pub personal_owner: Option<String>,
    pub record_owner: Option<String>,
    pub domain: String,
    pub account_id: String,
    pub address: String,
}

impl UserSubject {
    fn of(session: &mw_store::Session) -> Self {
        let name = session.username.trim().to_ascii_lowercase();
        let (address, domain) = match name.rsplit_once('@') {
            Some((_, d)) if !d.is_empty() => (name.clone(), d.to_string()),
            _ => (String::new(), String::new()),
        };
        UserSubject {
            proxy_policy_owner: None,
            personal_owner: None,
            record_owner: None,
            domain,
            account_id: session.account_id.clone(),
            address,
        }
    }

    pub(crate) async fn resolved(
        store: &mw_store::Store,
        session: &mw_store::Session,
    ) -> Result<Self, mw_store::StoreError> {
        if let Some(inputs) = crate::request_inputs::current(store).await
            && inputs.matches_session(session)
        {
            return inputs.subject();
        }
        let unavailable =
            || mw_store::StoreError::Corrupt("verified policy subject unavailable".into());
        // A scoped API key in engine mode carries no session row: the key was
        // verified for this account (`scope_mw::sieve_key_session`), which then
        // clears the id. Its subject is that native account, and only a native
        // account; a key for anything else still has no subject.
        let (policy, record_owner, personal_owner) = if session.id.is_empty() {
            let subject = store
                .native_personal_subject(&session.account_id)
                .await?
                .ok_or_else(unavailable)?;
            (
                mw_store::identity_principal::VerifiedPolicySubject {
                    personal_subject: subject.clone(),
                    native_account: Some(session.account_id.clone()),
                },
                Some(subject),
                None,
            )
        } else {
            let subjects = store
                .verified_session_subjects(&session.id)
                .await?
                .ok_or_else(unavailable)?;
            let record_owner = Some(subjects.policy.personal_subject.clone());
            (
                subjects.policy,
                record_owner,
                Some(subjects.storage_authority),
            )
        };
        let raw = Self::of(session);
        let canonical = store.canonical_setting_subject(&raw.as_subject()).await?;
        Ok(Self {
            proxy_policy_owner: policy
                .native_account
                .is_none()
                .then_some(policy.personal_subject),
            personal_owner,
            record_owner,
            domain: canonical.domain,
            account_id: canonical.account_id,
            address: canonical.address,
        })
    }

    pub(crate) fn as_subject(&self) -> SettingSubject<'_> {
        SettingSubject {
            personal_owner: self.proxy_policy_owner.as_deref(),
            domain: &self.domain,
            account_id: &self.account_id,
            address: &self.address,
        }
    }
}

/// `403 {code:"setting_locked"}` in the webmail error shape.
fn user_locked(key: &str, e: &Effective) -> Response {
    (
        StatusCode::FORBIDDEN,
        Json(json!({
            "code": "setting_locked",
            "error": format!("{key} is set by your administrator"),
            "lockedBy": e.locked_by.map(|s| s.as_str()),
        })),
    )
        .into_response()
}

fn user_error(status: StatusCode, code: &str, detail: String, field: Option<&str>) -> Response {
    (
        status,
        Json(json!({ "code": code, "error": detail, "field": field })),
    )
        .into_response()
}

fn server_error(e: impl std::fmt::Display) -> Response {
    tracing::error!("settings: {e}");
    (StatusCode::INTERNAL_SERVER_ERROR, "server error").into_response()
}

/// The user-writable entry for `key`, or the refusal to answer.
fn user_def(key: &str) -> Result<&'static SettingDef, Response> {
    match registry::lookup(key) {
        Some(d) if d.user_visible() => Ok(d),
        _ => Err(user_error(
            StatusCode::NOT_FOUND,
            "unknownSetting",
            format!("no setting named {key}"),
            None,
        )),
    }
}

pub(crate) async fn user_entry(
    state: &AppState,
    subject: &UserSubject,
    key: &str,
) -> Result<Effective, Response> {
    let extra = user_layer_rows(
        state,
        &subject.account_id,
        subject.personal_owner.as_deref(),
        subject.record_owner.as_deref(),
        subject.proxy_policy_owner.as_deref(),
    )
    .await
    .map_err(server_error)?;
    match registry::effective_for_with(&state.store, key, &subject.as_subject(), &extra).await {
        Ok(Some(e)) => Ok(e),
        Ok(None) => Err(user_error(
            StatusCode::NOT_FOUND,
            "unknownSetting",
            format!("no setting named {key}"),
            None,
        )),
        Err(e) => Err(server_error(e)),
    }
}

/// The keys whose user value lives outside `setting_value`, and the route that
/// writes it (and applies the locks there).
pub(crate) const USER_LAYER_ELSEWHERE: &[(&str, &str)] = &[
    ("appearance.theme", "/api/account/appearance"),
    ("appearance.accent", "/api/account/appearance"),
    ("appearance.badgeColor", "/api/account/appearance"),
    ("appearance.density", "/api/account/appearance"),
    ("appearance.font", "/api/account/appearance"),
    ("mail.readReceipts", "/api/account/mdn-policy"),
    ("notifications.enabled", "/api/account/notifications"),
];

/// `409 {code:"useDedicatedRoute", route}` for a key whose user value is written
/// elsewhere.
fn refuse_elsewhere(key: &str) -> Result<(), Response> {
    match USER_LAYER_ELSEWHERE.iter().find(|(k, _)| *k == key) {
        Some((_, route)) => Err((
            StatusCode::CONFLICT,
            Json(json!({
                "code": "useDedicatedRoute",
                "error": format!("{key} is changed through {route}"),
                "route": route,
            })),
        )
            .into_response()),
        None => Ok(()),
    }
}

fn user_row(account_id: &str, key: &str, value: Value) -> SettingValueRow {
    SettingValueRow {
        scope: SettingScope::User,
        scope_id: account_id.to_string(),
        key: key.to_string(),
        value: value.to_string(),
        locked: false,
        updated_by: account_id.to_string(),
        updated_at: 0,
    }
}

/// The user's own values of the [`USER_LAYER_ELSEWHERE`] keys, as `user` rows:
/// the appearance object's theme (once the user chose one), accent and density,
/// the read-receipt policy, and whether notifications are on.
pub(crate) async fn user_layer_rows(
    state: &AppState,
    account_id: &str,
    personal_owner: Option<&str>,
    record_owner: Option<&str>,
    proxy_policy_owner: Option<&str>,
) -> Result<Vec<SettingValueRow>, mw_store::StoreError> {
    let mut rows = Vec::new();
    if account_id.is_empty() {
        return Ok(rows);
    }
    // t50hp-e9: the personal rows of this layer in ONE statement (they were
    // two `get_setting` reads and a notification-rules read); same rows, same
    // parsing below.
    let appearance_key =
        personal_owner.map(|owner| crate::prefs_routes::personal_storage::key("appearance", owner));
    let mdn_key = proxy_policy_owner
        .is_none()
        .then(|| mw_engine::Engine::mdn_policy_key(account_id));
    let keys: Vec<&str> = appearance_key
        .iter()
        .chain(mdn_key.iter())
        .map(String::as_str)
        .collect();
    let (stored, notifications) = state.store.personal_layer(&keys, record_owner).await?;
    if let Some(prefs) = appearance_key
        .as_ref()
        .and_then(|key| stored.get(key))
        .and_then(|raw| serde_json::from_str::<Value>(raw).ok())
        .and_then(|env| env.get("prefs").cloned())
        .filter(Value::is_object)
    {
        let chosen = prefs.get("chosen").and_then(Value::as_bool) != Some(false);
        if chosen && let Some(theme) = prefs.get("theme").and_then(Value::as_str) {
            rows.push(user_row(account_id, "appearance.theme", json!(theme)));
        }
        if let Some(accent) = prefs.get("accentId").and_then(Value::as_str)
            && !accent.is_empty()
        {
            rows.push(user_row(account_id, "appearance.accent", json!(accent)));
        }
        if let Some(badge) = prefs.get("badgeColor").and_then(Value::as_str) {
            rows.push(user_row(account_id, "appearance.badgeColor", json!(badge)));
        }
        if let Some(density) = prefs.get("density").and_then(Value::as_str) {
            rows.push(user_row(account_id, "appearance.density", json!(density)));
        }
        if let Some(font) = prefs.get("font").and_then(Value::as_str) {
            rows.push(user_row(account_id, "appearance.font", json!(font)));
        }
        // Old clients stored explicit writing backgrounds inside appearance.
        // This extra row follows dedicated user values during resolution.
        if let Some(background @ ("light" | "dark")) =
            prefs.get("composeBackground").and_then(Value::as_str)
        {
            rows.push(user_row(
                account_id,
                "mail.compose.writingBackground",
                json!(background),
            ));
        }
    }
    if let Some(policy) = mdn_key
        .as_ref()
        .and_then(|key| stored.get(key))
        .filter(|p| mw_engine::Engine::MDN_POLICIES.contains(&p.as_str()))
    {
        rows.push(user_row(account_id, "mail.readReceipts", json!(policy)));
    }
    if let Some(enabled) = notifications {
        rows.push(user_row(
            account_id,
            "notifications.enabled",
            json!(enabled),
        ));
    }
    if let Some(owner) = proxy_policy_owner {
        for row in &mut rows {
            row.scope_id = owner.to_string();
        }
    }
    Ok(rows)
}

/// The effective value of `key` for the session's user, with the user layer read
/// from where it lives. `None` for a key the registry does not know.
pub(crate) async fn effective_for_session(
    state: &AppState,
    session: &mw_store::Session,
    key: &str,
) -> Result<Option<Effective>, mw_store::StoreError> {
    let subject = UserSubject::resolved(&state.store, session).await?;
    let extra = user_layer_rows(
        state,
        &subject.account_id,
        subject.personal_owner.as_deref(),
        subject.record_owner.as_deref(),
        subject.proxy_policy_owner.as_deref(),
    )
    .await?;
    let mut entry =
        registry::effective_for_with(&state.store, key, &subject.as_subject(), &extra).await?;
    if let Some(value) = entry.as_mut() {
        inherit_linked_settings(state, session, std::slice::from_mut(value)).await?;
    }
    Ok(entry)
}

/// t50hp-e9: [`effective_for_session`] for several keys: one subject
/// resolution, one user-layer read, one policy/value read at one revision
/// (`effective_selected_for`, the same per-key resolver; it falls back to the
/// per-key readers itself) and one linked-inheritance pass (the same
/// per-entry rule, `inherit_value`). One result per input key, in order.
pub(crate) async fn effective_selected_for_session(
    state: &AppState,
    session: &mw_store::Session,
    keys: &[&str],
) -> Result<Vec<Option<Effective>>, mw_store::StoreError> {
    let subject = UserSubject::resolved(&state.store, session).await?;
    let extra = user_layer_rows(
        state,
        &subject.account_id,
        subject.personal_owner.as_deref(),
        subject.record_owner.as_deref(),
        subject.proxy_policy_owner.as_deref(),
    )
    .await?;
    let entries =
        registry::effective_selected_for(&state.store, keys, &subject.as_subject(), &extra).await?;
    let positions: Vec<usize> = entries
        .iter()
        .enumerate()
        .filter(|(_, e)| e.is_some())
        .map(|(i, _)| i)
        .collect();
    let mut present: Vec<Effective> = entries.iter().flatten().cloned().collect();
    if !present.is_empty() {
        inherit_linked_settings(state, session, &mut present).await?;
    }
    let mut out = entries;
    for (position, entry) in positions.into_iter().zip(present) {
        out[position] = Some(entry);
    }
    Ok(out)
}

async fn user_list(State(state): State<AppState>, headers: HeaderMap) -> Response {
    let session = match crate::authed(&state, &headers).await {
        Ok(s) => s,
        Err(r) => return r,
    };
    let subject = match UserSubject::resolved(&state.store, &session).await {
        Ok(s) => s,
        Err(e) => return server_error(e),
    };
    let extra = match user_layer_rows(
        &state,
        &subject.account_id,
        subject.personal_owner.as_deref(),
        subject.record_owner.as_deref(),
        subject.proxy_policy_owner.as_deref(),
    )
    .await
    {
        Ok(rows) => rows,
        Err(e) => return server_error(e),
    };
    match registry::effective_all_with(
        &state.store,
        &subject.as_subject(),
        SettingDef::user_visible,
        &extra,
    )
    .await
    {
        Ok(mut all) => {
            if let Err(e) = inherit_linked_settings(&state, &session, &mut all).await {
                return server_error(e);
            }
            let map: Map<String, Value> = all
                .iter()
                .map(|e| (e.key.clone(), e.to_user_json()))
                .collect();
            Json(json!({ "settings": map })).into_response()
        }
        Err(e) => server_error(e),
    }
}

/// Preferences always belong to the selected mailbox. Sharing is explicit through inheritance.
async fn subject_for(
    state: &AppState,
    _headers: &HeaderMap,
    session: &mw_store::Session,
    _key: &str,
) -> Result<UserSubject, Response> {
    UserSubject::resolved(&state.store, session)
        .await
        .map_err(server_error)
}

const INHERIT_GROUPS_KEY: &str = "accounts.settings.inheritGroups";
fn inherit_group(key: &str) -> Option<&'static str> {
    let def = registry::lookup(key)?;
    if !def.user_override
        || def.dedicated_route.is_some()
        || USER_LAYER_ELSEWHERE.iter().any(|(other, _)| *other == key)
    {
        return None;
    }
    match def.category {
        "appearance" | "reader" | "compose" | "folders" | "notifications" | "time"
        | "interface" | "privacy" => Some(def.category),
        _ if key.starts_with("mail.") => Some("mail"),
        _ => None,
    }
}
fn inherit_value(child: &mut Effective, parent: &Effective, groups: &[Value]) {
    let selected: Vec<&str> = groups.iter().filter_map(Value::as_str).collect();
    let fallback = matches!(
        child.source,
        mw_store::settings_policy::SettingSource::Default
            | mw_store::settings_policy::SettingSource::EnvFallback
    );
    if linked_settings_inheritance::should_inherit(
        inherit_group(&child.key),
        &selected,
        child.user_value.is_some(),
        child.locked(),
        fallback,
    ) {
        child.value = parent.value.clone();
        child.inherited = true;
    }
}
async fn inherit_linked_settings(
    state: &AppState,
    session: &mw_store::Session,
    entries: &mut [Effective],
) -> Result<(), mw_store::StoreError> {
    if session.id.is_empty() {
        return Ok(());
    }
    // t50hp-e9: a published frame is a PRIMARY session: its fence selects the
    // row only with `linked_internal=0`, and a linked context needs the row's
    // `linked_internal=2` (linked_context_authority). A change of the column
    // bumps the session epoch the frame matches, so there is nothing to inherit.
    if let Some(inputs) = crate::request_inputs::current(&state.store).await
        && inputs.matches_session(session)
    {
        inputs.consume();
        return Ok(());
    }
    let Some(authority) = state.store.linked_context_authority(&session.id).await? else {
        return Ok(());
    };
    let subject = UserSubject::resolved(&state.store, session).await?;
    let extra = user_layer_rows(
        state,
        &subject.account_id,
        subject.personal_owner.as_deref(),
        subject.record_owner.as_deref(),
        subject.proxy_policy_owner.as_deref(),
    )
    .await?;
    let config = registry::effective_for_with(
        &state.store,
        INHERIT_GROUPS_KEY,
        &subject.as_subject(),
        &extra,
    )
    .await?;
    let Some(groups) = config
        .as_ref()
        .and_then(|entry| entry.value.as_array())
        .filter(|groups| !groups.is_empty())
    else {
        return Ok(());
    };
    if !entries.iter().any(|entry| {
        inherit_group(&entry.key)
            .is_some_and(|group| groups.iter().any(|value| value.as_str() == Some(group)))
    }) {
        return Ok(());
    }
    let parent = UserSubject::resolved(&state.store, &authority.parent).await?;
    let extra = user_layer_rows(
        state,
        &parent.account_id,
        parent.personal_owner.as_deref(),
        parent.record_owner.as_deref(),
        parent.proxy_policy_owner.as_deref(),
    )
    .await?;
    let values = registry::effective_all_with(
        &state.store,
        &parent.as_subject(),
        SettingDef::user_visible,
        &extra,
    )
    .await?;
    for entry in entries {
        if let Some(parent) = values.iter().find(|value| value.key == entry.key) {
            inherit_value(entry, parent, groups);
        }
    }
    Ok(())
}

#[derive(Debug, Deserialize)]
pub(crate) struct UserValue {
    value: Value,
}

pub(crate) async fn user_put(
    State(state): State<AppState>,
    headers: HeaderMap,
    ext: axum::http::Extensions,
    UrlPath(key): UrlPath<String>,
    body: Result<Json<UserValue>, axum::extract::rejection::JsonRejection>,
) -> Response {
    let session = match crate::authed(&state, &headers).await {
        Ok(s) => s,
        Err(r) => return r,
    };
    if key == crate::linked_login::KEY {
        match crate::linked_login::user_control(&state, &session).await {
            Ok(true) => {}
            Ok(false) => {
                return user_error(
                    StatusCode::FORBIDDEN,
                    "setting_locked",
                    "Linked mailbox login policy is controlled by your administrator".into(),
                    None,
                );
            }
            Err(error) => return server_error(error),
        }
    }

    if let Err(response) =
        crate::prefs_routes::personal_storage::owner(&state, &session, &headers, true).await
    {
        return response;
    }

    if let Err(response) = user_def(&key)
        .map(|_| ())
        .and_then(|_| refuse_elsewhere(&key))
    {
        return response;
    }
    let Ok(Json(body)) = body else {
        return user_error(
            StatusCode::UNPROCESSABLE_ENTITY,
            "invalidBody",
            "the body must be {\"value\": …}".into(),
            None,
        );
    };
    let subject = match subject_for(&state, &headers, &session, &key).await {
        Ok(s) => s,
        Err(r) => return r,
    };
    if let Err(response) = write_user_value(
        &state,
        &subject,
        &key,
        &body.value,
        crate::scope_mw::proxy::client_ip(&headers, &ext),
    )
    .await
    {
        return response;
    }
    state.push.preferences_changed(Some(&session.account_id));
    match effective_for_session(&state, &session, &key).await {
        Ok(Some(e)) => Json(e.to_user_json()).into_response(),
        Ok(None) => StatusCode::NOT_FOUND.into_response(),
        Err(e) => server_error(e),
    }
}

pub(crate) async fn validate_user_value(
    state: &AppState,
    subject: &UserSubject,
    key: &str,
    input: &Value,
) -> Result<Value, Response> {
    let def = user_def(key)?;
    refuse_elsewhere(key)?;
    if key == "mail.templates.personal" {
        for policy in ["mail.templates.enabled", "mail.templates.allowPersonal"] {
            let effective = user_entry(state, subject, policy).await?;
            if effective.value != Value::Bool(true) {
                return Err(user_locked(key, &effective));
            }
        }
    }
    let current = user_entry(state, subject, key).await?;
    if !current.user_may_override || !def.scopes.allows(SettingScope::User) {
        return Err(user_locked(key, &current));
    }
    match registry::validate(def, input, "/value") {
        Ok(v) if !v.is_null() || matches!(def.kind, registry::Kind::FolderRole) => Ok(v),
        Ok(_) => Err(user_error(
            StatusCode::UNPROCESSABLE_ENTITY,
            "invalidValue",
            "a value is required".into(),
            Some("/value"),
        )),
        Err(r) => {
            let status = StatusCode::from_u16(r.status).unwrap_or(StatusCode::UNPROCESSABLE_ENTITY);
            Err(user_error(status, r.code, r.detail, r.field.as_deref()))
        }
    }
}

pub(crate) async fn write_user_value(
    state: &AppState,
    subject: &UserSubject,
    key: &str,
    input: &Value,
    client_ip: Option<std::net::IpAddr>,
) -> Result<(), Response> {
    let value = validate_user_value(state, subject, key, input).await?;
    // Self-lockout guard: the resulting sign-in policy must still admit this request.
    if let Err(detail) =
        crate::account_signin_geo::guard_write(state, &subject.as_subject(), key, &value, client_ip)
            .await
    {
        return Err(user_error(
            StatusCode::CONFLICT,
            "signinGeographySelfLockout",
            detail,
            Some("/value"),
        ));
    }
    let row = SettingValueRow {
        scope: SettingScope::User,
        scope_id: subject.account_id.clone(),
        key: key.to_owned(),
        value: value.to_string(),
        locked: false,
        updated_by: subject.account_id.clone(),
        updated_at: now(),
    };
    let saved = if let Some(owner) = &subject.proxy_policy_owner {
        state
            .store
            .put_personal_setting(owner, key, &row.value)
            .await
    } else {
        state.store.put_setting_value(&row).await
    };
    saved.map_err(server_error)?;
    Ok(())
}

pub(crate) async fn user_delete(
    State(state): State<AppState>,
    headers: HeaderMap,
    UrlPath(key): UrlPath<String>,
) -> Response {
    let session = match crate::authed(&state, &headers).await {
        Ok(s) => s,
        Err(r) => return r,
    };
    if key == crate::linked_login::KEY {
        match crate::linked_login::user_control(&state, &session).await {
            Ok(true) => {}
            Ok(false) => {
                return user_error(
                    StatusCode::FORBIDDEN,
                    "setting_locked",
                    "Linked mailbox login policy is controlled by your administrator".into(),
                    None,
                );
            }
            Err(error) => return server_error(error),
        }
    }

    if let Err(response) =
        crate::prefs_routes::personal_storage::owner(&state, &session, &headers, true).await
    {
        return response;
    }

    if let Err(r) = user_def(&key).and_then(|_| refuse_elsewhere(&key)) {
        return r;
    }
    let subject = match subject_for(&state, &headers, &session, &key).await {
        Ok(s) => s,
        Err(r) => return r,
    };
    let deleted = if let Some(owner) = &subject.proxy_policy_owner {
        state.store.delete_personal_setting(owner, &key).await
    } else {
        state
            .store
            .delete_setting_value(SettingScope::User, &subject.account_id, &key)
            .await
            .map(|_| ())
    };
    if let Err(e) = deleted {
        return server_error(e);
    }
    state.push.preferences_changed(Some(&session.account_id));
    match effective_for_session(&state, &session, &key).await {
        Ok(Some(e)) => Json(e.to_user_json()).into_response(),
        Ok(None) => StatusCode::NOT_FOUND.into_response(),
        Err(e) => server_error(e),
    }
}

#[cfg(test)]
mod account_wide_tests {
    use super::*;

    /// t39: every counter-bubble key is registered, user-writable at the user
    /// scope with an administrator default and lock, and has the shipped default.
    #[test]
    fn counter_bubble_keys_are_registered_user_settings() {
        for (key, default) in [
            ("mail.folderCounts", "\"both\""),
            ("mail.folderCountScope", "\"all\""),
            ("mail.compactFolderBadges", "true"),
            ("mail.accountUnreadBadge", "false"),
            ("mail.focusedInbox", "false"),
        ] {
            assert!(
                inherit_group(key).is_some(),
                "{key} supports explicit inheritance"
            );
            let def = registry::lookup(key).unwrap_or_else(|| panic!("{key} is registered"));
            assert!(def.user_visible(), "{key} reaches GET /api/settings");
            assert!(
                def.scopes.allows(SettingScope::User),
                "{key} has a user value"
            );
            // Every key has a global default (the policy row); Domain is the scope rule.
            assert!(
                def.scopes.allows(SettingScope::Domain),
                "{key} has a domain default"
            );
            assert_eq!(def.default, default, "{key} default");
        }
        let counts = registry::lookup("mail.folderCounts").unwrap();
        for mode in ["none", "unread", "unreadIfAny", "total", "both"] {
            assert!(
                registry::validate(counts, &json!(mode), "/value").is_ok(),
                "{mode} is a folder count mode"
            );
        }
        let scope = registry::lookup("mail.folderCountScope").unwrap();
        assert!(registry::validate(scope, &json!("main"), "/value").is_ok());
        assert!(registry::validate(scope, &json!("custom"), "/value").is_err());
    }
}
