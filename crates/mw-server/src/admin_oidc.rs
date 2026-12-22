//! Explicit, deployment-wide OIDC approval. Group membership selects a subset
//! of an existing administrator's roles for one session. Never rewrite local grants.
use crate::{
    AppState,
    admin_ctx::{AdminApiError as Error, AdminCtx},
    admin_router::AdminRegistrar,
    capabilities::{Capability, SUPER_ADMIN},
};
use axum::{
    Json,
    extract::{Path, State},
    http::Method,
};
use mw_sso::{SsoConfig, SsoIdentity};
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;

pub(crate) fn register(r: &mut impl AdminRegistrar) {
    r.admin_endpoint(
        Method::GET,
        "/sso/{id}/admin-login",
        Capability::SsoRead,
        read,
    );
    r.admin_endpoint(
        Method::PUT,
        "/sso/{id}/admin-login",
        Capability::SsoWrite,
        save,
    );
}
#[derive(Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(crate) struct Policy {
    pub revision: String,
    pub enabled: bool,
    links: Vec<Link>,
    mappings: Vec<Mapping>,
}
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Link {
    subject: String,
    username: String,
    // Resolved only by the server on approval. Reusing an old login name
    // must not transfer its provider link to a new administrator.
    #[serde(default, rename = "accountId", skip_serializing_if = "Option::is_none")]
    account_id: Option<String>,
}
#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Mapping {
    group: String,
    role_id: String,
}
#[derive(Serialize, Deserialize)]
struct Access {
    provider: String,
    revision: String,
    account: String,
    roles: BTreeSet<String>,
}
fn denied() -> Error {
    Error::unauthenticated()
}
fn invalid() -> Error {
    Error::invalid(
        "invalidAdminLogin",
        "Check the deployment OIDC settings, verified email, subject links, administrator accounts and role mappings.",
        "/adminLogin",
    )
}
async fn operator(state: &AppState, ctx: &AdminCtx) -> Result<(), Error> {
    if let Some(id) = &ctx.account_id
        && let Some(account) = state.store.get_admin_account(id).await?
        && crate::admin_roles::is_full_super(state, &account).await?
    {
        return Ok(());
    }
    Err(Error::forbidden(Capability::AdminsManage))
}
async fn load(state: &AppState, id: &str) -> Result<(mw_store::SsoConfigRow, Policy), Error> {
    let (row, revision, json) = state
        .store
        .admin_oidc_config(id)
        .await?
        .ok_or_else(invalid)?;
    let mut policy: Policy = match json {
        Some(s) => serde_json::from_str(&s).map_err(|_| invalid())?,
        None => Policy::default(),
    };
    policy.revision = revision;
    Ok((row, policy))
}
fn eligible(row: &mw_store::SsoConfigRow) -> bool {
    row.scope == "deployment"
        && row.kind == "oidc"
        && row.enabled
        && serde_json::from_str::<mw_sso::ClaimMap>(&row.claim_map_json)
            .ok()
            .and_then(|claims| claims.groups)
            .is_some_and(|group| !group.trim().is_empty())
        && matches!(serde_json::from_str::<SsoConfig>(&row.config_json),Ok(SsoConfig::Oidc(c)) if c.require_verified_email && c.issuer_url.starts_with("https://") && c.redirect_url.starts_with("https://"))
}
async fn read(
    State(state): State<AppState>,
    ctx: AdminCtx,
    Path(id): Path<String>,
) -> Result<Json<Policy>, Error> {
    operator(&state, &ctx).await?;
    Ok(Json(load(&state, &id).await?.1))
}
async fn save(
    State(state): State<AppState>,
    ctx: AdminCtx,
    Path(id): Path<String>,
    Json(mut p): Json<Policy>,
) -> Result<Json<Policy>, Error> {
    operator(&state, &ctx).await?;
    crate::step_up::require_admin(&state, &ctx, crate::step_up::StepUpAction::AdminRoleChange)
        .await?;
    let (row, _) = load(&state, &id).await?;
    if p.links.len() > 256
        || p.mappings.len() > 256
        || (p.enabled
            && (!eligible(&row)
                || p.links.is_empty()
                || p.mappings.is_empty()
                || crate::sso::build_entry_from_row(&row).is_err()))
    {
        return Err(invalid());
    }
    let mut subjects = BTreeSet::new();
    for link in &mut p.links {
        link.account_id = None;
        if link.subject.trim().is_empty()
            || link.subject.len() > 255
            || !subjects.insert(&link.subject)
        {
            return Err(invalid());
        }
        if p.enabled {
            let acc = state
                .store
                .get_admin_account_by_username(&link.username)
                .await?
                .ok_or_else(invalid)?;
            link.account_id = Some(acc.id.clone());
            if acc.username != link.username
                || acc.disabled
                || acc.source != "db"
                || state
                    .store
                    .admin_account_roles(&acc.id)
                    .await?
                    .iter()
                    .any(|g| g.role_id == SUPER_ADMIN)
            {
                return Err(invalid());
            }
        }
    }
    let roles = state.store.list_admin_roles().await?;
    for m in &p.mappings {
        if m.group.trim().is_empty()
            || m.group.len() > 512
            || m.role_id == SUPER_ADMIN
            || (p.enabled && !roles.iter().any(|r| r.id == m.role_id))
        {
            return Err(invalid());
        }
    }
    if !state
        .store
        .approve_admin_oidc(
            &id,
            &p.revision,
            &serde_json::to_string(&p).map_err(|_| invalid())?,
        )
        .await?
    {
        return Err(Error::conflict(
            "stale",
            "The provider changed. Reload and review its settings.",
        ));
    }
    state
        .store
        .append_sso_login_audit(
            &id,
            "oidc",
            &crate::push_relay::hash_token(&ctx.username),
            if p.enabled {
                "admin_policy:enabled"
            } else {
                "admin_policy:disabled"
            },
        )
        .await?;
    Ok(Json(load(&state, &id).await?.1))
}
pub(crate) async fn approved(
    state: &AppState,
    id: &str,
) -> Option<(mw_store::SsoConfigRow, Policy)> {
    if !state.v6.admin_enabled {
        return None;
    }
    let (row, p) = load(state, id).await.ok()?;
    (eligible(&row) && p.enabled).then_some((row, p))
}
impl Policy {
    fn roles(&self, identity: &SsoIdentity) -> BTreeSet<String> {
        self.mappings
            .iter()
            .filter(|m| m.role_id != SUPER_ADMIN && identity.groups.contains(&m.group))
            .map(|m| m.role_id.clone())
            .collect()
    }
    pub async fn access(
        &self,
        state: &AppState,
        id: &str,
        identity: &SsoIdentity,
    ) -> Result<(String, String), Error> {
        let link = self
            .links
            .iter()
            .find(|l| l.subject == identity.subject)
            .ok_or_else(denied)?;
        let account = state
            .store
            .get_admin_account(link.account_id.as_deref().ok_or_else(denied)?)
            .await?
            .ok_or_else(denied)?;
        let mut a = Access {
            provider: id.to_owned(),
            revision: self.revision.clone(),
            account: account.id,
            roles: self.roles(identity),
        };
        let ctx = grants(state, &link.username, &mut a).await?;
        Ok((
            ctx.username,
            serde_json::to_string(&a).map_err(|_| denied())?,
        ))
    }
}
pub(crate) async fn resolve(
    state: &AppState,
    username: &str,
    hash: &str,
) -> Result<AdminCtx, Error> {
    let json = state
        .store
        .admin_oidc_access(hash)
        .await?
        .ok_or_else(denied)?;
    let mut a: Access = serde_json::from_str(&json).map_err(|_| denied())?;
    grants(state, username, &mut a).await
}
async fn grants(state: &AppState, username: &str, a: &mut Access) -> Result<AdminCtx, Error> {
    if !state
        .store
        .admin_oidc_current(&a.provider, &a.revision)
        .await?
    {
        return Err(denied());
    }
    let acc = state
        .store
        .get_admin_account(&a.account)
        .await?
        .ok_or_else(denied)?;
    if acc.disabled || acc.username != username || acc.source != "db" {
        return Err(denied());
    }
    let mut assignments = state.store.admin_account_roles(&acc.id).await?;
    if assignments.iter().any(|r| r.role_id == SUPER_ADMIN) {
        return Err(denied());
    }
    assignments.retain(|r| a.roles.contains(&r.role_id));
    a.roles
        .retain(|id| assignments.iter().any(|r| r.role_id == *id));
    let roles = state.store.list_admin_roles().await?;
    let mut overrides = state.store.admin_overrides(&acc.id).await?;
    overrides.retain(|(_, effect)| effect == "deny");
    let (grants, names) = crate::admin_roles::effective(&assignments, &roles, &overrides);
    if grants.is_empty() {
        return Err(denied());
    }
    let mut ctx = AdminCtx::with_grants(username, grants);
    ctx.account_id = Some(acc.id);
    ctx.display_name = Some(acc.display_name);
    ctx.roles = names;
    Ok(ctx)
}
