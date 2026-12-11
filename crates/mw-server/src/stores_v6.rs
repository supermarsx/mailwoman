//! V6 store adapters (t6-e11 MOUNT): back the frozen Batch-B persistence seams
//! (`mw_oauth::OAuthStore`, `mw_admin::AdminBackend`, `crate::webhooks::WebhookRegistry`)
//! with the real `mw-store` 0007 tables.
//!
//! The Batch-B crates deliberately shipped their persistence as traits + in-memory
//! doubles (the store was mid-refactor). Here e11 supplies the production backing:
//! the additive `mw_store::Store` 0007 methods for the tabled data, the `settings`
//! table for the small config surfaces without a dedicated table (feature flags /
//! security policy / observability / ban list), and the store [`ServerKey`] to
//! unseal `webhooks.secret_sealed` at signing time.
//!
//! Row ⇄ trait-type mapping lives here so the crates stay `mw-store`-free and the
//! surface is backend-parity-identical (SQLite ⇄ Postgres) for free.

use std::sync::Arc;

use async_trait::async_trait;
use chrono::Utc;

use mw_admin::store::UserRecord;
use mw_admin::{
    ActorKind, AdminBackend, AdminError, Appearance, AuditLogEntry, BanEntry,
    CacheScopeRow as AdminCacheScope, Domain, ObservabilityConfig, Quota, SecurityPolicy,
    UserFeatureFlags,
};
use mw_oauth::{ApiKey, OAuthClient, OAuthError, OAuthStore, OAuthToken, TokenKind};
use mw_store::{
    AdminUserRow, ApiKeyRow, AuditRow, CacheScopeRow as StoreCacheScope, DomainRow, OAuthClientRow,
    OAuthTokenRow, QuotaRow, ServerKey, Store,
};

use crate::account_gate;
use crate::webhooks::{WebhookEndpoint, WebhookRegistry};

// Settings keys for the config surfaces without a dedicated 0007 table.
const KEY_SECURITY: &str = mw_admin::policy::SECURITY_POLICY_SETTINGS_KEY;
const KEY_OBS: &str = "v6:admin:observability";
const KEY_BANS: &str = "v6:admin:bans";
// Per-account flags live in `settings` too; their key and its normalisation belong
// to `crate::account_gate`, which is also where they are read on the auth paths.

// ─── OAuthStore ⇄ mw-store ────────────────────────────────────────────────────

/// `mw_oauth::OAuthStore` over the 0007 `api_keys`/`oauth_*` tables.
#[derive(Clone)]
pub struct OAuthStoreAdapter {
    store: Store,
}

impl OAuthStoreAdapter {
    pub fn new(store: Store) -> Self {
        Self { store }
    }
    pub fn store(&self) -> &Store {
        &self.store
    }

    pub(crate) async fn put_named_api_key(
        &self,
        key: &ApiKey,
        label: &str,
    ) -> Result<(), OAuthError> {
        self.store
            .put_api_key(&api_key_to_row(key, label)?)
            .await
            .map_err(oauth_err)
    }
}

fn oauth_err(e: impl std::fmt::Display) -> OAuthError {
    OAuthError::Store(e.to_string())
}

impl OAuthStoreAdapter {
    /// Whether the account behind a key or token is administratively disabled
    /// (t27-e3). `get_api_key` and `get_token` are the two lookups every consumer
    /// of a stored credential goes through — the `/api/v1` and `/mcp` guards, the
    /// per-tool MCP authorizer, authorization-code redemption, the refresh grant,
    /// introspection — so answering "not found" from them refuses a disabled
    /// account's credentials on all of those without each having to ask.
    ///
    /// The rows are left in place: re-enabling the account restores them. A store
    /// error is returned as an error, which every caller treats as a refusal.
    async fn account_disabled(&self, account_id: &str) -> Result<bool, OAuthError> {
        Ok(account_gate::for_account(&self.store, account_id)
            .await
            .map_err(oauth_err)?
            .disabled)
    }
}

fn kind_to_str(k: TokenKind) -> &'static str {
    match k {
        TokenKind::AuthCode => "auth-code",
        TokenKind::Access => "access",
        TokenKind::Refresh => "refresh",
    }
}
fn kind_from_str(s: &str) -> TokenKind {
    match s {
        "auth-code" => TokenKind::AuthCode,
        "refresh" => TokenKind::Refresh,
        _ => TokenKind::Access,
    }
}

/// The row for a key as its owner minted it.
///
/// `api_keys.unattended_send` is the admin countersign, not the owner's request.
/// The request travels in `scopes` (`Scope::unattended_send`); the column starts
/// clear and only `PUT /admin/api-keys/{id}/unattended-send` sets it. Until 26.20
/// this copied the request into the column, so a key was "countersigned" by the
/// user who minted it. `Store::put_api_key` ignores the field when the prefix
/// already exists, so writing a key back does not clear a countersign either.
fn api_key_to_row(key: &ApiKey, label: &str) -> Result<ApiKeyRow, OAuthError> {
    Ok(ApiKeyRow {
        id: key.prefix.clone(),
        key_prefix: key.prefix.clone(),
        label: label.to_owned(),
        key_hash: key.hash.clone(),
        account_id: key.account_id.clone(),
        scopes_json: serde_json::to_string(&key.scope).map_err(oauth_err)?,
        unattended_send: false,
        created_at: key.created_at.clone(),
        last_used_at: key.last_used_at.clone(),
        revoked_at: key.revoked_at.clone(),
    })
}

fn api_key_from_row(r: ApiKeyRow) -> Result<ApiKey, OAuthError> {
    Ok(ApiKey {
        prefix: r.key_prefix,
        hash: r.key_hash,
        account_id: r.account_id,
        scope: serde_json::from_str(&r.scopes_json).map_err(oauth_err)?,
        created_at: r.created_at,
        last_used_at: r.last_used_at,
        revoked_at: r.revoked_at,
    })
}

#[async_trait]
impl OAuthStore for OAuthStoreAdapter {
    async fn get_client(&self, client_id: &str) -> Result<Option<OAuthClient>, OAuthError> {
        let Some(r) = self
            .store
            .get_oauth_client(client_id)
            .await
            .map_err(oauth_err)?
        else {
            return Ok(None);
        };
        Ok(Some(OAuthClient {
            client_id: r.client_id,
            name: r.name,
            redirect_uris: serde_json::from_str(&r.redirect_uris_json).map_err(oauth_err)?,
            approved_by: r.approved_by,
            created_at: r.created_at,
        }))
    }

    async fn put_client(&self, client: OAuthClient) -> Result<(), OAuthError> {
        self.store
            .put_oauth_client(&OAuthClientRow {
                client_id: client.client_id,
                name: client.name,
                redirect_uris_json: serde_json::to_string(&client.redirect_uris)
                    .map_err(oauth_err)?,
                approved_by: client.approved_by,
                created_at: client.created_at,
            })
            .await
            .map_err(oauth_err)
    }

    async fn put_token(&self, token: OAuthToken) -> Result<(), OAuthError> {
        self.store
            .put_oauth_token(&OAuthTokenRow {
                token_hash: token.token_hash,
                client_id: token.client_id,
                account_id: token.account_id,
                scopes_json: serde_json::to_string(&token.scope).map_err(oauth_err)?,
                resource: token.resource,
                kind: kind_to_str(token.kind).to_string(),
                expires_at: token.expires_at,
                created_at: token.created_at,
                revoked_at: token.revoked_at,
                pkce_challenge: token.pkce_challenge,
            })
            .await
            .map_err(oauth_err)
    }

    async fn get_token(&self, token_hash: &str) -> Result<Option<OAuthToken>, OAuthError> {
        let Some(r) = self
            .store
            .get_oauth_token(token_hash)
            .await
            .map_err(oauth_err)?
        else {
            return Ok(None);
        };
        if self.account_disabled(&r.account_id).await? {
            return Ok(None);
        }
        Ok(Some(OAuthToken {
            token_hash: r.token_hash,
            client_id: r.client_id,
            account_id: r.account_id,
            scope: serde_json::from_str(&r.scopes_json).map_err(oauth_err)?,
            resource: r.resource,
            kind: kind_from_str(&r.kind),
            expires_at: r.expires_at,
            created_at: r.created_at,
            revoked_at: r.revoked_at,
            pkce_challenge: r.pkce_challenge,
        }))
    }

    async fn revoke_token(&self, token_hash: &str) -> Result<(), OAuthError> {
        self.store
            .revoke_oauth_token(token_hash, &Utc::now().to_rfc3339())
            .await
            .map_err(oauth_err)
    }

    async fn consume_token(&self, token_hash: &str) -> Result<bool, OAuthError> {
        self.store
            .consume_oauth_token(token_hash, &Utc::now().to_rfc3339())
            .await
            .map_err(oauth_err)
    }

    async fn put_api_key(&self, key: ApiKey) -> Result<(), OAuthError> {
        self.put_named_api_key(&key, "").await
    }

    async fn get_api_key(&self, prefix: &str) -> Result<Option<ApiKey>, OAuthError> {
        match self.store.get_api_key(prefix).await.map_err(oauth_err)? {
            Some(r) if self.account_disabled(&r.account_id).await? => Ok(None),
            Some(r) => Ok(Some(api_key_from_row(r)?)),
            None => Ok(None),
        }
    }

    async fn touch_api_key(&self, prefix: &str, at: &str) -> Result<(), OAuthError> {
        self.store
            .touch_api_key(prefix, at)
            .await
            .map_err(oauth_err)
    }

    async fn revoke_api_key(&self, prefix: &str) -> Result<(), OAuthError> {
        self.store
            .revoke_api_key(prefix, &Utc::now().to_rfc3339())
            .await
            .map_err(oauth_err)
    }
}

// ─── AdminBackend ⇄ mw-store ──────────────────────────────────────────────────

/// `mw_admin::AdminBackend` over the 0007 admin tables + the `settings` table for
/// the config surfaces (flags / security policy / observability / bans) that have
/// no dedicated 0007 table.
#[derive(Clone)]
pub struct AdminBackendAdapter {
    store: Store,
    /// The engine whose account runtimes a disable stops. `None` in proxy mode
    /// and for the `mailwoman admin` CLI, which run no engine in their process.
    ///
    /// Weak: the engine holds this adapter itself (its audit feed is the
    /// [`AdminAuditFeed`] over the same `Admin`), so a strong reference made a
    /// cycle that kept every engine, its store pool and its search index alive
    /// after the app was dropped. A disable after the engine is gone has no
    /// runtime to stop.
    engine: Option<std::sync::Weak<mw_engine::Engine>>,
}

impl AdminBackendAdapter {
    pub fn new(store: Store) -> Self {
        Self {
            store,
            engine: None,
        }
    }

    /// Give the adapter the running engine, so that disabling an account drops
    /// its runtime at the moment the flag is written.
    pub fn with_engine(mut self, engine: Option<Arc<mw_engine::Engine>>) -> Self {
        self.engine = engine.as_ref().map(Arc::downgrade);
        self
    }

    /// Drop the engine runtime of every account id `name` is known by, which
    /// ends its watch loop and background sync; the dispatcher sends nothing
    /// for an account with no runtime. Call before the account's sessions are
    /// deleted: a session is one of the places a name is read from.
    async fn stop_engine_work(&self, name: &str) -> Result<(), AdminError> {
        let Some(engine) = self.engine.as_ref().and_then(std::sync::Weak::upgrade) else {
            return Ok(());
        };
        for id in self
            .store
            .account_ids_known_by(name)
            .await
            .map_err(admin_err)?
        {
            if engine.unregister(&id).is_some() {
                tracing::info!("account {id} disabled; its engine runtime was dropped");
            }
        }
        Ok(())
    }
}

fn admin_err(e: impl std::fmt::Display) -> AdminError {
    AdminError::Store(e.to_string())
}

fn actor_kind_to_str(k: ActorKind) -> &'static str {
    match k {
        ActorKind::Admin => "admin",
        ActorKind::User => "user",
        ActorKind::ApiKey => "api-key",
        ActorKind::System => "system",
    }
}
fn actor_kind_from_str(s: &str) -> ActorKind {
    match s {
        "admin" => ActorKind::Admin,
        "user" => ActorKind::User,
        "api-key" => ActorKind::ApiKey,
        _ => ActorKind::System,
    }
}

#[async_trait]
impl AdminBackend for AdminBackendAdapter {
    async fn append_audit(&self, entry: AuditLogEntry) -> Result<(), AdminError> {
        self.store
            .append_audit(&AuditRow {
                id: entry.id,
                ts: entry.ts,
                actor: entry.actor,
                actor_kind: actor_kind_to_str(entry.actor_kind).to_string(),
                action: entry.action,
                target: entry.target,
                detail_json: entry.detail_json,
                ip: entry.ip,
            })
            .await
            .map_err(admin_err)
    }

    async fn list_audit(&self, limit: usize) -> Result<Vec<AuditLogEntry>, AdminError> {
        let rows = self
            .store
            .list_audit(limit as i64)
            .await
            .map_err(admin_err)?;
        Ok(rows
            .into_iter()
            .map(|r| AuditLogEntry {
                id: r.id,
                ts: r.ts,
                actor: r.actor,
                actor_kind: actor_kind_from_str(&r.actor_kind),
                action: r.action,
                target: r.target,
                detail_json: r.detail_json,
                ip: r.ip,
            })
            .collect())
    }

    async fn upsert_domain(&self, domain: Domain) -> Result<(), AdminError> {
        self.store
            .upsert_domain(&DomainRow {
                name: domain.name,
                upstream_json: domain.upstream_json,
                allowlist_json: serde_json::to_string(&domain.allowlist).map_err(admin_err)?,
                blocklist_json: serde_json::to_string(&domain.blocklist).map_err(admin_err)?,
            })
            .await
            .map_err(admin_err)
    }

    async fn get_domain(&self, name: &str) -> Result<Option<Domain>, AdminError> {
        match self.store.get_domain(name).await.map_err(admin_err)? {
            Some(r) => Ok(Some(domain_from_row(r)?)),
            None => Ok(None),
        }
    }

    async fn list_domains(&self) -> Result<Vec<Domain>, AdminError> {
        self.store
            .list_domains()
            .await
            .map_err(admin_err)?
            .into_iter()
            .map(domain_from_row)
            .collect()
    }

    async fn delete_domain(&self, name: &str) -> Result<(), AdminError> {
        self.store.delete_domain(name).await.map_err(admin_err)
    }

    async fn upsert_user(&self, user: UserRecord) -> Result<(), AdminError> {
        let account_id = mw_admin::account_id(&user.username, &user.domain);
        self.store
            .upsert_admin_user(&AdminUserRow {
                username: account_id,
                password_hash: user.password_hash,
                created_at: Utc::now().to_rfc3339(),
            })
            .await
            .map_err(admin_err)
    }

    async fn get_user(&self, account_id: &str) -> Result<Option<UserRecord>, AdminError> {
        let Some(r) = self
            .store
            .get_admin_user(account_id)
            .await
            .map_err(admin_err)?
        else {
            return Ok(None);
        };
        let (username, domain) = split_account(&r.username);
        Ok(Some(UserRecord {
            username,
            domain,
            password_hash: r.password_hash,
        }))
    }

    async fn set_quota(&self, account_id: &str, quota: Quota) -> Result<(), AdminError> {
        self.store
            .set_quota(
                account_id,
                QuotaRow {
                    bytes_limit: quota.bytes_limit,
                    msg_limit: quota.msg_limit,
                },
            )
            .await
            .map_err(admin_err)
    }

    async fn get_quota(&self, account_id: &str) -> Result<Option<Quota>, AdminError> {
        Ok(self
            .store
            .get_quota(account_id)
            .await
            .map_err(admin_err)?
            .map(|q| Quota {
                bytes_limit: q.bytes_limit,
                msg_limit: q.msg_limit,
            }))
    }

    /// Store the flags and, when they disable the account, stop its engine work
    /// and delete its sessions.
    ///
    /// The revoke lives here rather than in the HTTP handler so that every writer
    /// gets it: the panel (`PUT /admin/users/{id}/flags`) and the `mailwoman admin`
    /// CLI both end in this call. The flag is written first, so a request that
    /// races the delete is still refused by the reader in `crate::authed`.
    async fn set_flags(&self, account_id: &str, flags: UserFeatureFlags) -> Result<(), AdminError> {
        account_gate::write_flags(&self.store, account_id, flags)
            .await
            .map_err(admin_err)?;
        if flags.disabled {
            self.stop_engine_work(account_id).await?;
            let n = self.revoke_sessions(account_id).await?;
            tracing::info!("account {account_id} disabled; {n} session(s) deleted");
        }
        Ok(())
    }

    async fn get_flags(&self, account_id: &str) -> Result<UserFeatureFlags, AdminError> {
        account_gate::read_flags(&self.store, account_id)
            .await
            .map_err(admin_err)
    }

    /// One field, written with a compare-and-set on the stored record
    /// (`account_gate::update_flags`), so two toggles racing each other, or one
    /// racing the panel's save, cannot put back a field as it was read. No
    /// [`mw_admin::FlagUpdate`] touches `disabled`, so there is nothing to revoke
    /// or stop here.
    async fn update_flags(
        &self,
        account_id: &str,
        update: mw_admin::FlagUpdate,
    ) -> Result<UserFeatureFlags, AdminError> {
        account_gate::update_flags(&self.store, account_id, |flags| update.apply(flags))
            .await
            .map(|(_before, after)| after)
            .map_err(admin_err)
    }

    /// Delete the account's sessions. `account_id` is the admin surface's name for
    /// the account — a login name — which is not what `sessions.account_id` holds
    /// in proxy or engine mode, so the rows are matched on the login name as well
    /// as on the id (the two coincide under header-auth).
    async fn revoke_sessions(&self, account_id: &str) -> Result<u64, AdminError> {
        // t48: a revoke also ends linked-mailbox access this account holds or
        // grants, so a stored credential cannot sign the link in again.
        let mut ids = self
            .store
            .account_ids_known_by(account_id.trim())
            .await
            .map_err(admin_err)?;
        ids.push(account_id.to_string());
        for id in ids {
            self.store
                .delete_linked_credentials_for_account(&id)
                .await
                .map_err(admin_err)?;
        }
        let by_name = self
            .store
            .delete_sessions_for_username(account_id.trim())
            .await
            .map_err(admin_err)?;
        let by_id = self
            .store
            .delete_sessions_for_account(account_id)
            .await
            .map_err(admin_err)?;
        Ok(by_name + by_id)
    }

    async fn set_security_policy(&self, policy: SecurityPolicy) -> Result<(), AdminError> {
        let json = serde_json::to_string(&policy).map_err(admin_err)?;
        self.store
            .set_setting(KEY_SECURITY, &json)
            .await
            .map_err(admin_err)
    }

    /// A stored value outside its field's set reads as the field's default
    /// ([`SecurityPolicy::from_stored`]); each such substitution is logged once per
    /// process, not on every read (the policy is re-read every 30 s).
    async fn get_security_policy(&self) -> Result<Option<SecurityPolicy>, AdminError> {
        match self
            .store
            .get_setting(KEY_SECURITY)
            .await
            .map_err(admin_err)?
        {
            Some(s) => {
                let (policy, notes) = SecurityPolicy::from_stored(&s).map_err(admin_err)?;
                static LOGGED: std::sync::Mutex<Vec<String>> = std::sync::Mutex::new(Vec::new());
                let mut logged = LOGGED
                    .lock()
                    .unwrap_or_else(std::sync::PoisonError::into_inner);
                for note in notes {
                    if !logged.contains(&note) {
                        tracing::warn!("security policy: {note}");
                        logged.push(note);
                    }
                }
                Ok(Some(policy))
            }
            None => Ok(None),
        }
    }

    async fn get_global_require_2fa(&self) -> Result<bool, AdminError> {
        Ok(self
            .store
            .get_twofa_policy("global", "")
            .await
            .map_err(admin_err)?
            .is_some_and(|p| p.require_2fa))
    }

    async fn set_global_require_2fa(&self, on: bool, actor: &str) -> Result<(), AdminError> {
        self.store
            .set_twofa_policy(&mw_store::TwofaPolicyRow {
                scope_kind: "global".into(),
                scope_value: String::new(),
                require_2fa: on,
                updated_by: actor.to_string(),
                updated_at: String::new(),
            })
            .await
            .map_err(admin_err)
    }

    async fn set_observability(&self, cfg: ObservabilityConfig) -> Result<(), AdminError> {
        let json = serde_json::to_string(&cfg).map_err(admin_err)?;
        self.store
            .set_setting(KEY_OBS, &json)
            .await
            .map_err(admin_err)
    }

    async fn get_observability(&self) -> Result<Option<ObservabilityConfig>, AdminError> {
        match self.store.get_setting(KEY_OBS).await.map_err(admin_err)? {
            Some(s) => Ok(Some(serde_json::from_str(&s).map_err(admin_err)?)),
            None => Ok(None),
        }
    }

    async fn upsert_cache_scope(&self, row: AdminCacheScope) -> Result<(), AdminError> {
        self.store
            .upsert_cache_scope(&StoreCacheScope {
                class: row.class,
                layers_json: row.layers_json,
                ttl_secs: row.ttl_secs,
            })
            .await
            .map_err(admin_err)
    }

    async fn list_cache_scope(&self) -> Result<Vec<AdminCacheScope>, AdminError> {
        Ok(self
            .store
            .list_cache_scope()
            .await
            .map_err(admin_err)?
            .into_iter()
            .map(|r| AdminCacheScope {
                class: r.class,
                layers_json: r.layers_json,
                ttl_secs: r.ttl_secs,
            })
            .collect())
    }

    async fn add_ban(&self, ban: BanEntry) -> Result<(), AdminError> {
        self.mutate_bans(|bans| {
            bans.retain(|b| !b.matches_ip(&ban.ip));
            bans.retain(|b| b.active_at(chrono::Utc::now()));
            bans.push(ban.clone());
        })
        .await
    }

    async fn remove_ban(&self, ip: &str) -> Result<(), AdminError> {
        self.mutate_bans(|bans| bans.retain(|b| !b.matches_ip(ip)))
            .await
    }

    async fn list_bans(&self) -> Result<Vec<BanEntry>, AdminError> {
        self.load_bans().await
    }

    async fn is_banned(&self, ip: &str) -> Result<bool, AdminError> {
        Ok(self
            .load_bans()
            .await?
            .iter()
            .any(|b| b.matches_ip(ip) && b.active_at(chrono::Utc::now())))
    }

    /// The global values of the settings keys `appearance.theme`,
    /// `appearance.brandName` and `appearance.accent` (t32 settings model C).
    /// `None` when none of the three is stored.
    async fn get_deployment_appearance(&self) -> Result<Option<Appearance>, AdminError> {
        let mut out = Appearance::default();
        let mut any = false;
        for key in APPEARANCE_KEYS {
            let Some(raw) = self
                .store
                .get_setting_policy(key)
                .await
                .map_err(admin_err)?
                .and_then(|p| p.global_value)
            else {
                continue;
            };
            let Ok(serde_json::Value::String(v)) = serde_json::from_str::<serde_json::Value>(&raw)
            else {
                continue;
            };
            any = true;
            match key {
                "appearance.theme" => out.theme = v,
                "appearance.brandName" => out.brand_name = v,
                _ => out.accent = (!v.is_empty()).then_some(v),
            }
        }
        Ok(any.then_some(out))
    }

    /// Store the three global values. Each key's lock and user-override flags
    /// are kept as they are; a key never stored gets the registry's defaults.
    async fn set_deployment_appearance(
        &self,
        appearance: &Appearance,
        actor: &str,
    ) -> Result<(), AdminError> {
        let values = [
            ("appearance.theme", appearance.theme.clone()),
            ("appearance.brandName", appearance.brand_name.clone()),
            (
                "appearance.accent",
                appearance.accent.clone().unwrap_or_default(),
            ),
        ];
        for (key, value) in values {
            let def = crate::settings_registry::lookup(key)
                .ok_or_else(|| AdminError::Config(format!("{key} is not registered")))?;
            crate::settings_registry::validate(
                def,
                &serde_json::Value::String(value.clone()),
                "/value",
            )
            .map_err(|r| AdminError::Invalid(format!("{key}: {}", r.detail)))?;
            let current = self
                .store
                .get_setting_policy(key)
                .await
                .map_err(admin_err)?;
            self.store
                .put_setting_policy(&mw_store::settings_policy::SettingPolicyRow {
                    key: key.to_string(),
                    global_value: Some(serde_json::Value::String(value).to_string()),
                    allow_user_override: current
                        .as_ref()
                        .map_or(def.user_override, |p| p.allow_user_override),
                    global_locked: current.as_ref().is_some_and(|p| p.global_locked),
                    updated_by: actor.to_string(),
                    updated_at: Utc::now().timestamp(),
                })
                .await
                .map_err(admin_err)?;
        }
        Ok(())
    }
}

/// The settings keys the deployment appearance is made of.
const APPEARANCE_KEYS: [&str; 3] = [
    "appearance.theme",
    "appearance.brandName",
    "appearance.accent",
];

impl AdminBackendAdapter {
    async fn load_bans(&self) -> Result<Vec<BanEntry>, AdminError> {
        match self.store.get_setting(KEY_BANS).await.map_err(admin_err)? {
            Some(s) => serde_json::from_str(&s).map_err(admin_err),
            None => Ok(Vec::new()),
        }
    }
    async fn mutate_bans(&self, change: impl Fn(&mut Vec<BanEntry>)) -> Result<(), AdminError> {
        for _ in 0..32 {
            let current = self.store.get_setting(KEY_BANS).await.map_err(admin_err)?;
            let mut bans: Vec<BanEntry> = current
                .as_deref()
                .map(serde_json::from_str)
                .transpose()
                .map_err(admin_err)?
                .unwrap_or_default();
            change(&mut bans);
            if bans.len() > 10_000 {
                return Err(AdminError::Invalid("ban list is full".into()));
            }
            let next = serde_json::to_string(&bans).map_err(admin_err)?;
            if self
                .store
                .compare_and_set_setting(KEY_BANS, current.as_deref(), &next)
                .await
                .map_err(admin_err)?
            {
                return Ok(());
            }
            tokio::task::yield_now().await;
        }
        Err(AdminError::Store("concurrent ban update; retry".into()))
    }
}

fn domain_from_row(r: DomainRow) -> Result<Domain, AdminError> {
    Ok(Domain {
        name: r.name,
        upstream_json: r.upstream_json,
        allowlist: serde_json::from_str(&r.allowlist_json).map_err(admin_err)?,
        blocklist: serde_json::from_str(&r.blocklist_json).map_err(admin_err)?,
    })
}

/// Split a canonical `username@domain` account id. A malformed id (no `@`) keeps
/// the whole string as the username with an empty domain.
fn split_account(account_id: &str) -> (String, String) {
    match account_id.rsplit_once('@') {
        Some((u, d)) => (u.to_string(), d.to_string()),
        None => (account_id.to_string(), String::new()),
    }
}

// ─── WebhookRegistry ⇄ mw-store (unseal secret via ServerKey) ─────────────────

/// `crate::webhooks::WebhookRegistry` over the 0007 `webhooks` table. Secrets are
/// unsealed with the store [`ServerKey`] just before an endpoint is handed to the
/// dispatcher, so the plaintext secret exists only transiently at signing time.
pub struct WebhookRegistryAdapter {
    store: Store,
    key: ServerKey,
}

impl WebhookRegistryAdapter {
    pub fn new(store: Store, key: ServerKey) -> Self {
        Self { store, key }
    }
}

#[async_trait]
impl WebhookRegistry for WebhookRegistryAdapter {
    async fn list_for_account(&self, account_id: &str) -> Vec<WebhookEndpoint> {
        let rows = match self.store.list_webhooks_for_account(account_id).await {
            Ok(r) => r,
            Err(e) => {
                tracing::warn!("webhook registry lookup failed: {e}");
                return Vec::new();
            }
        };
        rows.into_iter()
            .filter_map(|r| {
                let secret = self.key.open(&r.secret_sealed).ok()?;
                let events: Vec<String> =
                    serde_json::from_str(&r.event_filter_json).unwrap_or_default();
                Some(WebhookEndpoint {
                    id: r.id,
                    account_id: r.account_id,
                    url: r.url,
                    secret,
                    events,
                })
            })
            .collect()
    }
    async fn delivery_limits(&self) -> crate::webhooks::DeliveryLimits {
        crate::webhooks::DeliveryLimits::from_store(&self.store).await
    }
}

// ─── Engine posture source + audit feed ───────────────────────────────────────

/// Backs `mw_engine::AccountPostureSource` with the 0007 `zeroaccess_accounts`
/// table.
///
/// The engine asks two questions and they are answered differently:
///
/// * [`posture_live`](mw_engine::AccountPostureSource::posture_live), asked before
///   a search-index document is written, reads the account's row from the store
///   every time. If the read fails the answer is zero-access.
/// * [`posture`](mw_engine::AccountPostureSource::posture), asked synchronously on
///   the cache-aside read paths, answers from the set of enabled accounts as last
///   read. That set is read at start, re-read every [`POSTURE_REFRESH`], and
///   corrected for one account by each live read of it. So an account that turns
///   zero-access can have plaintext-derived values placed in a shared cache tier
///   for up to that long afterwards.
pub struct StorePostureSource {
    store: Store,
    /// Account ids that were zero-access when last read.
    zero_access: std::sync::RwLock<std::collections::HashSet<String>>,
}

/// How often the set behind the synchronous posture answer is re-read.
const POSTURE_REFRESH: std::time::Duration = std::time::Duration::from_secs(5);

impl StorePostureSource {
    /// Read the enabled set and start the task that keeps it fresh. The task ends
    /// when the last handle to the source is dropped.
    pub async fn load(store: &Store) -> Arc<Self> {
        let source = Arc::new(Self {
            store: store.clone(),
            zero_access: std::sync::RwLock::default(),
        });
        source.refresh().await;
        let weak = Arc::downgrade(&source);
        tokio::spawn(async move {
            loop {
                tokio::time::sleep(POSTURE_REFRESH).await;
                let Some(source) = weak.upgrade() else {
                    return;
                };
                source.refresh().await;
            }
        });
        source
    }

    /// Replace the enabled set with what the store holds now. A failed read
    /// leaves the previous set in place.
    async fn refresh(&self) {
        match self.store.list_zeroaccess_enabled().await {
            Ok(ids) => {
                *self.zero_access.write().expect("posture set lock") = ids.into_iter().collect();
            }
            Err(e) => tracing::warn!("zero-access account list could not be read: {e}"),
        }
    }
}

impl mw_engine::AccountPostureSource for StorePostureSource {
    fn prepared_mail_posture(&self) -> mw_engine::v6::PreparedMailPosture {
        mw_engine::v6::PreparedMailPosture::Store(*self.store.cache_scope().as_bytes())
    }
    fn posture(&self, account_id: &str) -> mw_engine::AccountPosture {
        if self
            .zero_access
            .read()
            .expect("posture set lock")
            .contains(account_id)
        {
            mw_engine::AccountPosture::ZeroAccess
        } else {
            mw_engine::AccountPosture::Standard
        }
    }

    fn posture_live<'a>(
        &'a self,
        account_id: &'a str,
    ) -> std::pin::Pin<Box<dyn std::future::Future<Output = mw_engine::AccountPosture> + Send + 'a>>
    {
        Box::pin(async move {
            let enabled = match self.store.get_zeroaccess(account_id).await {
                Ok(row) => row.is_some_and(|r| r.enabled),
                Err(e) => {
                    tracing::warn!(
                        "zero-access state of {account_id} could not be read ({e}); treating it as zero-access"
                    );
                    return mw_engine::AccountPosture::ZeroAccess;
                }
            };
            {
                let mut set = self.zero_access.write().expect("posture set lock");
                if enabled {
                    set.insert(account_id.to_string());
                } else {
                    set.remove(account_id);
                }
            }
            if enabled {
                mw_engine::AccountPosture::ZeroAccess
            } else {
                mw_engine::AccountPosture::Standard
            }
        })
    }
}

/// Bridges the engine's semantic [`mw_engine::AuditEvent`]s to the append-only
/// admin audit log (fire-and-forget; the engine never blocks on persistence).
pub struct AdminAuditFeed {
    admin: mw_admin::Admin,
}

impl AdminAuditFeed {
    pub fn new(admin: mw_admin::Admin) -> Self {
        Self { admin }
    }
}

impl mw_engine::AuditFeed for AdminAuditFeed {
    fn emit(&self, event: mw_engine::AuditEvent) {
        let admin = self.admin.clone();
        tokio::spawn(async move {
            let entry = AuditLogEntry {
                id: mw_store::ServerKey::generate().to_hex(),
                ts: Utc::now().to_rfc3339(),
                actor: event.account_id,
                actor_kind: ActorKind::System,
                action: event.action,
                target: event.target,
                detail_json: serde_json::to_string(&event.detail).unwrap_or_else(|_| "{}".into()),
                ip: None,
            };
            let _ = admin.audit(entry).await;
        });
    }
}

/// An `mw_oauth::AuditSink` that forwards enforcement decisions to the admin audit
/// log (fire-and-forget). Holds the `Admin` handle (Send + Sync).
pub struct AdminOAuthAudit {
    admin: mw_admin::Admin,
}

impl AdminOAuthAudit {
    pub fn new(admin: mw_admin::Admin) -> Arc<Self> {
        Arc::new(Self { admin })
    }
}

impl mw_oauth::AuditSink for AdminOAuthAudit {
    fn emit(&self, event: &mw_oauth::AuditEvent) {
        let admin = self.admin.clone();
        let entry = AuditLogEntry {
            id: mw_store::ServerKey::generate().to_hex(),
            ts: event.ts.clone(),
            actor: event.actor.clone(),
            actor_kind: if event.actor_kind == "api-key" {
                ActorKind::ApiKey
            } else {
                ActorKind::System
            },
            action: event.action.clone(),
            target: None,
            detail_json: serde_json::json!({
                "allowed": event.allowed,
                "reason": event.reason,
            })
            .to_string(),
            ip: event.ip.clone(),
        };
        tokio::spawn(async move {
            let _ = admin.audit(entry).await;
        });
    }
}

#[cfg(test)]
mod source_ban_tests {
    use super::*;
    #[tokio::test]
    async fn concurrent_ban_updates_preserve_each_other_and_expiry() {
        let store = Store::open_in_memory(mw_store::ServerKey::generate())
            .await
            .unwrap();
        let adapter = AdminBackendAdapter::new(store);
        let make = |ip: &str| BanEntry {
            ip: ip.into(),
            reason: "test".into(),
            banned_at: chrono::Utc::now().to_rfc3339(),
            expires_at: None,
        };
        let (a, b) = tokio::join!(
            adapter.add_ban(make("192.0.2.1")),
            adapter.add_ban(make("192.0.2.2"))
        );
        a.unwrap();
        b.unwrap();
        assert_eq!(adapter.list_bans().await.unwrap().len(), 2);
        let (a, b) = tokio::join!(
            adapter.remove_ban("192.0.2.1"),
            adapter.add_ban(make("192.0.2.3"))
        );
        a.unwrap();
        b.unwrap();
        assert!(!adapter.is_banned("192.0.2.1").await.unwrap());
        assert!(adapter.is_banned("192.0.2.2").await.unwrap());
        assert!(adapter.is_banned("192.0.2.3").await.unwrap());
        let mut expired = make("192.0.2.4");
        expired.expires_at = Some("2000-01-01T00:00:00Z".into());
        adapter.add_ban(expired).await.unwrap();
        assert!(!adapter.is_banned("192.0.2.4").await.unwrap());
    }
}

#[cfg(test)]
mod oauth_single_use_tests {
    use super::*;
    use mw_oauth::{AuthServer, AuthorizeRequest, Scope, TokenRequest, challenge_s256};

    const CB: &str = "https://app.test/cb";
    const RES: &str = "https://mw.test/mcp";

    /// Two concurrent redemptions of one code, then two concurrent rotations of
    /// one refresh token: each race has exactly one winner.
    async fn exercise(store: Store) {
        let server = AuthServer::new(OAuthStoreAdapter::new(store));
        let client_id = format!("c-{}", Utc::now().timestamp_nanos_opt().unwrap_or(0));
        server
            .store()
            .put_client(OAuthClient {
                client_id: client_id.clone(),
                name: "race".into(),
                redirect_uris: vec![CB.into()],
                approved_by: "admin".into(),
                created_at: Utc::now().to_rfc3339(),
            })
            .await
            .unwrap();
        let verifier = "v".repeat(64);
        let code = server
            .authorize(
                &AuthorizeRequest {
                    response_type: "code".into(),
                    client_id: client_id.clone(),
                    redirect_uri: CB.into(),
                    scope: Scope::read_only("acct-1"),
                    state: None,
                    code_challenge: challenge_s256(&verifier),
                    code_challenge_method: "S256".into(),
                    resource: RES.into(),
                },
                "acct-1",
            )
            .await
            .unwrap()
            .code;
        let redeem = TokenRequest::AuthorizationCode {
            code,
            redirect_uri: CB.into(),
            client_id: client_id.clone(),
            code_verifier: verifier,
            resource: RES.into(),
        };
        let (a, b) = tokio::join!(server.token(&redeem), server.token(&redeem));
        assert_eq!(
            usize::from(a.is_ok()) + usize::from(b.is_ok()),
            1,
            "code: {a:?} / {b:?}"
        );
        let pair = a.or(b).unwrap();

        let rotate = TokenRequest::RefreshToken {
            refresh_token: pair.refresh_token.unwrap(),
            client_id,
            resource: None,
        };
        let (a, b) = tokio::join!(server.token(&rotate), server.token(&rotate));
        assert_eq!(
            usize::from(a.is_ok()) + usize::from(b.is_ok()),
            1,
            "refresh: {a:?} / {b:?}"
        );
        // Spent: a later presentation is refused too.
        assert!(matches!(
            server.token(&rotate).await,
            Err(OAuthError::InvalidGrant)
        ));
    }

    #[tokio::test]
    async fn oauth_code_and_refresh_are_single_use_sqlite() {
        exercise(
            Store::open_in_memory(mw_store::ServerKey::generate())
                .await
                .unwrap(),
        )
        .await;
    }

    #[tokio::test]
    async fn oauth_code_and_refresh_are_single_use_postgres() {
        if let Ok(url) = std::env::var("MW_TEST_PG") {
            exercise(
                Store::open(&url, mw_store::ServerKey::generate())
                    .await
                    .unwrap(),
            )
            .await;
        }
    }
}

/// t142: an engine-mode app must not keep its engine (and with it the store's
/// connection pool, the search index's writer threads and the index publisher
/// thread) alive after the app and its runtime are gone. The engine's audit
/// feed holds the `Admin`, and the `Admin`'s backend used to hold the engine:
/// a reference cycle that leaked one engine per app built in a process.
#[cfg(test)]
mod engine_release_tests {
    use std::cell::RefCell;

    #[test]
    fn a_dropped_engine_mode_app_releases_its_engine() {
        // `build_app` is a large future in a debug build; give it room.
        let worker = std::thread::Builder::new()
            .stack_size(32 << 20)
            .spawn(|| {
                let runtime = tokio::runtime::Builder::new_multi_thread()
                    .thread_stack_size(32 << 20)
                    .enable_all()
                    .build()
                    .unwrap();
                let path = std::env::temp_dir()
                    .join(format!("mw-engine-release-{}.db", uuid::Uuid::new_v4()));
                let engine = runtime.block_on(async {
                    let (router, state) = crate::websocket_actions::test_control::STATE
                        .scope(RefCell::new(None), async {
                            let (router, _push) = crate::build_app_full(
                                crate::AppConfig {
                                    db_path: path.to_string_lossy().into_owned(),
                                    server_key_hex: Some(mw_store::ServerKey::generate().to_hex()),
                                    web_dir: None,
                                    cookie_secure: false,
                                    mode: crate::ServerMode::Engine,
                                    hardening: Default::default(),
                                    security: Default::default(),
                                },
                                crate::V6Config {
                                    admin_enabled: true,
                                    ..Default::default()
                                },
                            )
                            .await
                            .unwrap();
                            let state = crate::websocket_actions::test_control::STATE
                                .with(|slot| slot.borrow_mut().take().expect("built state"));
                            (router, state)
                        })
                        .await;
                    let engine =
                        std::sync::Arc::downgrade(state.engine.as_ref().expect("engine mode"));
                    drop(router);
                    drop(state);
                    engine
                });
                // Tasks spawned by the app hold clones until their runtime stops.
                drop(runtime);
                let released = engine.upgrade().is_none();
                let _ = std::fs::remove_file(&path);
                released
            })
            .unwrap();
        assert!(
            worker.join().unwrap(),
            "the engine outlived its app and runtime: something still holds it"
        );
    }
}
