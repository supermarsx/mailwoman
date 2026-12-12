//! 0033 settings model C repository (26.20 t32-e10b, worker f01): dual-backend
//! `Store` methods over `setting_policy` and `setting_value`, and the resolution
//! chain that turns their rows into one effective value.
//!
//! # Tables
//! * `setting_policy` — one row per key with a global value (`NULL` = the
//!   built-in default), whether users may override it, and whether the global
//!   value is locked.
//! * `setting_value` — one row per `(scope_kind, scope_id, key)` for the
//!   narrower scopes: `domain`, `profile`, `group`, `admin_user` (a value an admin
//!   set for one user) and `user` (the user's own choice). `locked` on a row locks
//!   that scope for every narrower one.
//!
//! The store does not know what a key means or which values are valid: values are
//! JSON text validated by `mw-server`'s settings registry before every write.
//!
//! # Resolution (t32-admin §2.4, L6)
//! Broad to narrow: global < domain < profile < group < admin per-user < user.
//! The narrowest value that is set wins, with two exceptions:
//! * a lock at any scope wins over every narrower scope (the broadest lock wins);
//! * the user's own value counts only while the policy allows user overrides.
//!
//! With nothing set, the floor applies: the built-in default, or an environment
//! fallback in its place. An environment pin is passed in by the caller and wins
//! over everything. [`resolve`] is a pure function so the registry, the admin
//! simulator and the tests share one implementation.
//!
//! Profiles and groups are resolved by [`Store::setting_profile_and_group_ids`],
//! using live profile assignments and group membership.
//!
//! Timestamps are unix seconds and booleans are 0/1 (0033 wire contract).

use crate::backend::{Row, Tx, q};
use crate::{Store, StoreError};

/// Shared IDNA domain normalization for login configuration and policy lookup.
/// Reject addresses, URLs, ports and IP literals instead of reinterpreting them.
pub fn normalize_policy_domain(input: &str) -> Result<String, StoreError> {
    let input = input.trim().trim_end_matches('.');
    let invalid = || StoreError::Corrupt("invalid policy domain name".into());
    if input.is_empty() || input.contains(['/', '\\', '@', ':', '?', '#', '%']) {
        return Err(invalid());
    }
    let host = url::Host::parse(input).map_err(|_| invalid())?;
    let url::Host::Domain(host) = host else {
        return Err(invalid());
    };
    if host.len() > 253
        || !host.split('.').all(|part| {
            !part.is_empty()
                && part.len() <= 63
                && !part.starts_with('-')
                && !part.ends_with('-')
                && part.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-')
        })
    {
        return Err(invalid());
    }
    Ok(host.to_ascii_lowercase())
}

/// A scope narrower than global (`setting_value.scope_kind`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub enum SettingScope {
    Domain,
    Profile,
    Group,
    AdminUser,
    User,
}

impl SettingScope {
    /// Every scope, broad to narrow.
    pub const ALL: [SettingScope; 5] = [
        SettingScope::Domain,
        SettingScope::Profile,
        SettingScope::Group,
        SettingScope::AdminUser,
        SettingScope::User,
    ];

    /// The `scope_kind` column value.
    pub fn as_str(self) -> &'static str {
        match self {
            SettingScope::Domain => "domain",
            SettingScope::Profile => "profile",
            SettingScope::Group => "group",
            SettingScope::AdminUser => "admin_user",
            SettingScope::User => "user",
        }
    }

    /// Parse a `scope_kind` column value.
    pub fn parse(s: &str) -> Option<Self> {
        Self::ALL.into_iter().find(|k| k.as_str() == s)
    }
}

/// One `setting_policy` row.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SettingPolicyRow {
    pub key: String,
    /// JSON text, or `None` for "use the built-in default".
    pub global_value: Option<String>,
    pub allow_user_override: bool,
    pub global_locked: bool,
    pub updated_by: String,
    /// Unix seconds.
    pub updated_at: i64,
}

/// One `setting_value` row.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SettingValueRow {
    pub scope: SettingScope,
    pub scope_id: String,
    pub key: String,
    /// JSON text.
    pub value: String,
    pub locked: bool,
    pub updated_by: String,
    /// Unix seconds.
    pub updated_at: i64,
}

/// How many `setting_value` rows one key has at one scope.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SettingValueCount {
    pub key: String,
    pub scope: SettingScope,
    pub count: i64,
}

fn policy_from_row(r: &Row) -> SettingPolicyRow {
    SettingPolicyRow {
        key: r.get_string("key"),
        global_value: r.get_opt_string("global_value"),
        allow_user_override: r.get_i64("allow_user_override") != 0,
        global_locked: r.get_i64("global_locked") != 0,
        updated_by: r.get_string("updated_by"),
        updated_at: r.get_i64("updated_at"),
    }
}

fn value_from_row(r: &Row) -> Result<SettingValueRow, StoreError> {
    let kind = r.get_string("scope_kind");
    let scope = SettingScope::parse(&kind)
        .ok_or_else(|| StoreError::Corrupt(format!("setting_value.scope_kind {kind:?}")))?;
    Ok(SettingValueRow {
        scope,
        scope_id: r.get_string("scope_id"),
        key: r.get_string("key"),
        value: r.get_string("value"),
        locked: r.get_i64("locked") != 0,
        updated_by: r.get_string("updated_by"),
        updated_at: r.get_i64("updated_at"),
    })
}

async fn write_policy_tx(tx: &mut Tx, row: &SettingPolicyRow) -> Result<(), StoreError> {
    q("INSERT INTO setting_policy
           (key, global_value, allow_user_override, global_locked, updated_by, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)
       ON CONFLICT(key) DO UPDATE SET
           global_value = excluded.global_value,
           allow_user_override = excluded.allow_user_override,
           global_locked = excluded.global_locked,
           updated_by = excluded.updated_by,
           updated_at = excluded.updated_at")
    .bind(&row.key)
    .bind(row.global_value.clone())
    .bind(i64::from(row.allow_user_override))
    .bind(i64::from(row.global_locked))
    .bind(&row.updated_by)
    .bind(row.updated_at)
    .execute_tx(tx)
    .await?;
    Ok(())
}

/// A per-store memo of one settings read (t87/t99): an entry is served only
/// while `settings_revision` (migration 0078: bumped by triggers in the same
/// transaction as any write to a table these reads use) still has the value it
/// was read under, so a change by this process, another process or raw SQL is
/// seen by the next read. Expiry only bounds memory; capacity evicts individual
/// least-recently-used entries instead of flushing every user's cached data.
#[path = "settings_memo.rs"]
mod memo;
use memo::ReadMemo;
static CANONICAL_MEMO: ReadMemo<CanonicalSettingSubject> = ReadMemo::new();
static POLICY_MEMO: ReadMemo<Option<SettingPolicyRow>> = ReadMemo::new();
static VALUES_MEMO: ReadMemo<Vec<SettingValueRow>> = ReadMemo::new();
static ALL_POLICIES_MEMO: ReadMemo<Vec<SettingPolicyRow>> = ReadMemo::new();
static CONFIGURATION_MEMO: ReadMemo<bool> = ReadMemo::new();
/// t50hp-e9: canonical domain + its aliases (`policy_domain_family`), keyed by
/// the exact revision (0078: `domain_alias` writes bump it).
static FAMILY_MEMO: ReadMemo<Vec<String>> = ReadMemo::new();

tokio::task_local! {
    /// t50hp-e9: the settings revision this request already observed in its
    /// authority source (the published-input fence, read in the same statement
    /// as the session or certified by the epoch mirror). Installed only by the
    /// server for a GET handler on published inputs; it never crosses requests.
    static REQUEST_REVISION: SettingsReadRevision;
}
/// Run `future` with `proof` as the settings revision of every settings read
/// of this store inside it (no `settings_revision` statement). A proof of
/// another store, or one without a number, is ignored.
pub async fn with_request_revision<F: std::future::Future>(
    proof: SettingsReadRevision,
    future: F,
) -> F::Output {
    REQUEST_REVISION.scope(proof, future).await
}
/// Fresh revision proof for one resolution/request boundary. Do not retain this
/// across requests. Scope binding prevents reuse against a different database.
#[derive(Clone, Debug)]
pub struct SettingsReadRevision {
    scope: uuid::Uuid,
    revision: Option<i64>,
}
impl SettingsReadRevision {
    pub fn scope(&self) -> uuid::Uuid {
        self.scope
    }
    pub fn number(&self) -> Option<i64> {
        self.revision
    }
}
#[derive(Debug)]
pub struct SettingsResolutionInputs {
    pub canonical: CanonicalSettingSubject,
    pub policies: Vec<SettingPolicyRow>,
    pub values: Vec<SettingValueRow>,
}

fn subject_key(subject: &SettingSubject<'_>) -> String {
    format!(
        "{:?}\u{1f}{}\u{1f}{}\u{1f}{}",
        subject.personal_owner, subject.domain, subject.account_id, subject.address
    )
}

impl Store {
    /// No-I/O readiness check for the final gate's empty global subject.
    /// This witnesses only existing bounded policy-data memos, never admission.
    pub fn try_empty_global_resolution_ready(
        &self,
        key: &str,
        revision: &SettingsReadRevision,
    ) -> Result<bool, StoreError> {
        if revision.scope != self.cache_scope() {
            return Err(StoreError::Corrupt(
                "settings revision belongs to another store".into(),
            ));
        }
        let Some(number) = revision.number() else {
            return Ok(false);
        };
        let subject = SettingSubject {
            personal_owner: None,
            domain: "",
            account_id: "",
            address: "",
        };
        let memo_key = subject_key(&subject);
        let Some(canonical) = CANONICAL_MEMO.get(self.cache_scope(), &memo_key, number) else {
            return Ok(false);
        };
        if canonical.personal_owner.is_some()
            || !canonical.domain.is_empty()
            || !canonical.account_id.is_empty()
            || !canonical.address.is_empty()
        {
            return Ok(false);
        }
        if POLICY_MEMO.get(self.cache_scope(), key, number).is_none() {
            return Ok(false);
        }
        Ok(VALUES_MEMO
            .get(self.cache_scope(), &memo_key, number)
            .is_some_and(|values| values.is_empty()))
    }

    pub(crate) fn settings_revision_from_snapshot(
        &self,
        number: Option<i64>,
    ) -> SettingsReadRevision {
        SettingsReadRevision {
            scope: self.cache_scope(),
            revision: number,
        }
    }

    pub(crate) fn request_settings_revision(&self) -> Option<i64> {
        REQUEST_REVISION
            .try_with(|proof| {
                (proof.scope == self.cache_scope())
                    .then_some(proof.revision)
                    .flatten()
            })
            .ok()
            .flatten()
    }

    /// Identifies this store instance (and its clones) within the process, for
    /// in-memory caches of resolved settings that must not be shared between two
    /// stores, such as two test servers on different databases (t87).
    pub fn cache_scope(&self) -> uuid::Uuid {
        self.cache_id
    }

    /// The settings revision (migration 0078), or `None` when its row is
    /// missing, which turns every memo off rather than serving stale values.
    pub async fn settings_revision(&self) -> Result<Option<i64>, StoreError> {
        if let Some(number) = self.request_settings_revision() {
            return Ok(Some(number));
        }
        Ok(q("SELECT n FROM settings_revision WHERE id=1")
            .fetch_optional(&self.backend)
            .await?
            .map(|row| row.get_i64("n")))
    }
}

impl Store {
    /// Whether a feature key has any administrator-controlled configuration.
    /// This matches global policy presence plus domain/profile/group/admin-user
    /// overrides; personal User rows deliberately do not activate these guards.
    /// The proof must be freshly obtained for the current request.
    pub async fn administrator_setting_present_at(
        &self,
        key: &str,
        revision: &SettingsReadRevision,
    ) -> Result<bool, StoreError> {
        if revision.scope() != self.cache_scope() {
            return Err(StoreError::Corrupt(
                "settings revision belongs to another store".into(),
            ));
        }
        if let Some(number) = revision.number()
            && let Some(hit) = CONFIGURATION_MEMO.get(self.cache_scope(), key, number)
        {
            return Ok(hit);
        }
        let row = q("SELECT CAST(CASE WHEN EXISTS(SELECT 1 FROM setting_policy WHERE key=?1) OR EXISTS(SELECT 1 FROM setting_value WHERE key=?1 AND scope_kind IN ('domain','profile','group','admin_user')) THEN 1 ELSE 0 END AS BIGINT) AS configured")
            .bind(key).fetch_one(&self.backend).await?;
        let value = row.get_i64("configured") != 0;
        if let Some(number) = revision.number() {
            CONFIGURATION_MEMO.put_bounded(self.cache_scope(), key.to_owned(), number, value, 256);
        }
        Ok(value)
    }

    pub async fn settings_read_revision(&self) -> Result<SettingsReadRevision, StoreError> {
        Ok(SettingsReadRevision {
            scope: self.cache_scope(),
            revision: self.settings_revision().await?,
        })
    }
    pub async fn settings_resolution_inputs(
        &self,
        subject: &SettingSubject<'_>,
    ) -> Result<SettingsResolutionInputs, StoreError> {
        let revision = self.settings_read_revision().await?;
        self.settings_resolution_inputs_at(subject, &revision).await
    }
    /// Resolve one key without loading/cloning every administrative policy.
    /// One fresh revision proof covers canonical identity, policy and values.
    pub async fn settings_resolution_inputs_for(
        &self,
        subject: &SettingSubject<'_>,
        key: &str,
    ) -> Result<SettingsResolutionInputs, StoreError> {
        let revision = self.settings_read_revision().await?;
        self.settings_resolution_inputs_for_at(subject, key, &revision)
            .await
    }
    /// [`Store::settings_resolution_inputs_for`] at a revision freshly obtained
    /// by the current request (t50hp): one request may share one proof across
    /// its middleware. Never pass a proof retained across requests.
    pub async fn settings_resolution_inputs_for_at(
        &self,
        subject: &SettingSubject<'_>,
        key: &str,
        revision: &SettingsReadRevision,
    ) -> Result<SettingsResolutionInputs, StoreError> {
        if revision.scope != self.cache_scope() {
            return Err(StoreError::Corrupt(
                "settings revision belongs to another store".into(),
            ));
        }
        let canonical = self
            .canonical_setting_subject_at(subject, revision.number())
            .await?;
        let policy = self.get_setting_policy_at(key, revision.number()).await?;
        let values = self
            .setting_values_for_canonical_at(&canonical.as_subject(), revision.number())
            .await?;
        Ok(SettingsResolutionInputs {
            canonical,
            policies: policy.into_iter().collect(),
            values,
        })
    }
    /// Collect at most sixteen selected keys through the single-key reader's
    /// exact canonical/value/policy machinery. Never reads ALL_POLICIES_MEMO.
    /// A fresh revision before and after collection rejects overlapping writes.
    /// None requires the caller to use its original strict per-key readers;
    /// absent/invalid revision rows must never enable a shared snapshot.
    /// This bounds selector input, not existing database payload/executor sizes.
    pub async fn settings_resolution_inputs_selected(
        &self,
        subject: &SettingSubject<'_>,
        keys: &[&str],
    ) -> Result<Option<SettingsResolutionInputs>, StoreError> {
        if keys.len() > 16
            || keys
                .iter()
                .try_fold(0usize, |sum, key| sum.checked_add(key.len()))
                .is_none_or(|bytes| bytes > 4096)
        {
            return Err(StoreError::Corrupt(
                "selected settings key budget exceeded".into(),
            ));
        }
        if keys.is_empty() {
            return Ok(None);
        }
        let Some(revision) = self
            .settings_revision()
            .await?
            .filter(|number| *number >= 0)
        else {
            return Ok(None);
        };
        self.collect_selected_settings_at(subject, keys, revision)
            .await
    }

    // Private collection seam also allows deterministic stale-revision tests.
    async fn collect_selected_settings_at(
        &self,
        subject: &SettingSubject<'_>,
        keys: &[&str],
        revision: i64,
    ) -> Result<Option<SettingsResolutionInputs>, StoreError> {
        let canonical = self
            .canonical_setting_subject_at(subject, Some(revision))
            .await?;
        let mut unique = Vec::new();
        for &key in keys {
            if !unique.contains(&key) {
                unique.push(key);
            }
        }
        let scope = self.cache_scope();
        let mut policies = Vec::new();
        let mut missing = Vec::new();
        for &key in &unique {
            match POLICY_MEMO.get(scope, key, revision) {
                Some(Some(policy)) => policies.push(policy),
                Some(None) => {}
                None => missing.push(key),
            }
        }
        if !missing.is_empty() {
            let loaded = self.get_setting_policies_batch(&missing).await?;
            for key in missing {
                let policy = loaded.iter().find(|row| row.key == key).cloned();
                POLICY_MEMO.put(scope, key.to_owned(), revision, policy.clone());
                policies.extend(policy);
            }
        }
        let values = self
            .setting_values_for_canonical_at(&canonical.as_subject(), Some(revision))
            .await?;
        if self.settings_revision().await? != Some(revision) {
            return Ok(None);
        }
        Ok(Some(SettingsResolutionInputs {
            canonical,
            policies,
            values,
        }))
    }

    pub async fn settings_resolution_inputs_at(
        &self,
        subject: &SettingSubject<'_>,
        revision: &SettingsReadRevision,
    ) -> Result<SettingsResolutionInputs, StoreError> {
        if revision.scope != self.cache_scope() {
            return Err(StoreError::Corrupt(
                "settings revision belongs to another store".into(),
            ));
        }
        let canonical = self
            .canonical_setting_subject_at(subject, revision.number())
            .await?;
        let policies = if let Some(number) = revision.number() {
            if let Some(hit) = ALL_POLICIES_MEMO.get(self.cache_scope(), "all", number) {
                hit
            } else {
                let rows = self.list_setting_policies().await?;
                let bytes = rows
                    .iter()
                    .map(|row| {
                        row.key.len()
                            + row.updated_by.len()
                            + row.global_value.as_ref().map_or(0, String::len)
                            + 64
                    })
                    .sum::<usize>();
                // At most sixteen 2 MiB entries; oversized administrative data is
                // resolved normally without retaining it in this memo.
                if bytes <= 2 * 1024 * 1024 {
                    ALL_POLICIES_MEMO.put_bounded(
                        self.cache_scope(),
                        "all".into(),
                        number,
                        rows.clone(),
                        16,
                    );
                }
                rows
            }
        } else {
            self.list_setting_policies().await?
        };
        let values = self
            .setting_values_for_canonical_at(&canonical.as_subject(), revision.number())
            .await?;
        Ok(SettingsResolutionInputs {
            canonical,
            policies,
            values,
        })
    }

    /// Resolve only explicit domain aliases for policy. This deliberately never
    /// consults the preferred domain: an existing bare login has no domain.
    pub async fn canonical_policy_domain(&self, domain: &str) -> Result<String, StoreError> {
        if domain.trim().is_empty() {
            return Ok(String::new());
        }
        let mut domain = normalize_policy_domain(domain)?;
        let mut seen = Vec::new();
        while !domain.is_empty() {
            if seen.len() >= 16 || seen.contains(&domain) {
                return Err(StoreError::Corrupt("cyclic domain policy alias".into()));
            }
            seen.push(domain.clone());
            let Some(target) = self.domain_alias_target(&domain).await? else {
                break;
            };
            domain = normalize_policy_domain(&target)?;
        }
        Ok(domain)
    }

    /// Canonical policy address, without changing the credential/login identity.
    /// Bare names remain bare, rather than acquiring the current default domain.
    pub async fn canonical_policy_address(&self, address: &str) -> Result<String, StoreError> {
        let address = address.trim().to_lowercase();
        let Some((local, domain)) = address.rsplit_once('@') else {
            return Ok(address);
        };
        Ok(format!(
            "{local}@{}",
            self.canonical_policy_domain(domain).await?
        ))
    }

    /// Domains belonging to the same configured mail namespace, for internal
    /// forwarding classification. Empty/bare identities have no domain family.
    pub async fn policy_domain_family(&self, domain: &str) -> Result<Vec<String>, StoreError> {
        // t50hp-e9: memoised by exact revision, like the canonical subject.
        let revision = self.settings_revision().await?;
        let key = format!("family\0{domain}");
        if let Some(revision) = revision
            && let Some(hit) = FAMILY_MEMO.get(self.cache_scope(), &key, revision)
        {
            return Ok(hit);
        }
        let family = self.policy_domain_family_uncached(domain).await?;
        if let Some(revision) = revision {
            FAMILY_MEMO.put(self.cache_scope(), key, revision, family.clone());
        }
        Ok(family)
    }
    async fn policy_domain_family_uncached(&self, domain: &str) -> Result<Vec<String>, StoreError> {
        let canonical = self.canonical_policy_domain(domain).await?;
        if canonical.is_empty() {
            return Ok(Vec::new());
        }
        let mut domains = self.domain_aliases(&canonical).await?;
        domains.push(canonical);
        domains.sort();
        domains.dedup();
        Ok(domains)
    }

    /// Memoized (t87): see [`ReadMemo`].
    pub async fn canonical_setting_subject(
        &self,
        subject: &SettingSubject<'_>,
    ) -> Result<CanonicalSettingSubject, StoreError> {
        let revision = self.settings_revision().await?;
        self.canonical_setting_subject_at(subject, revision).await
    }
    async fn canonical_setting_subject_at(
        &self,
        subject: &SettingSubject<'_>,
        revision: Option<i64>,
    ) -> Result<CanonicalSettingSubject, StoreError> {
        let Some(revision) = revision else {
            return self.canonical_setting_subject_uncached(subject).await;
        };
        let scope = self.cache_scope();
        let key = subject_key(subject);
        if let Some(hit) = CANONICAL_MEMO.get(scope, &key, revision) {
            return Ok(hit);
        }
        let value = self.canonical_setting_subject_uncached(subject).await?;
        CANONICAL_MEMO.put(scope, key, revision, value.clone());
        Ok(value)
    }

    async fn canonical_setting_subject_uncached(
        &self,
        subject: &SettingSubject<'_>,
    ) -> Result<CanonicalSettingSubject, StoreError> {
        let address = self.canonical_policy_address(subject.address).await?;
        let domain = self.canonical_policy_domain(subject.domain).await?;
        Ok(CanonicalSettingSubject {
            personal_owner: subject.personal_owner.map(str::to_owned),
            domain,
            account_id: subject.account_id.to_owned(),
            address,
        })
    }

    /// The policy row of `key`, or `None` when nothing was ever stored for it.
    /// Memoized (t87): see [`ReadMemo`].
    pub async fn get_setting_policy(
        &self,
        key: &str,
    ) -> Result<Option<SettingPolicyRow>, StoreError> {
        self.get_setting_policy_at(key, self.settings_revision().await?)
            .await
    }
    async fn get_setting_policy_at(
        &self,
        key: &str,
        revision: Option<i64>,
    ) -> Result<Option<SettingPolicyRow>, StoreError> {
        let scope = self.cache_scope();
        let memo_key = key.to_owned();
        let Some(revision) = revision else {
            return self.get_setting_policy_uncached(key).await;
        };
        if let Some(hit) = POLICY_MEMO.get(scope, &memo_key, revision) {
            return Ok(hit);
        }
        let value = self.get_setting_policy_uncached(key).await?;
        POLICY_MEMO.put(scope, memo_key, revision, value.clone());
        Ok(value)
    }

    async fn get_setting_policy_uncached(
        &self,
        key: &str,
    ) -> Result<Option<SettingPolicyRow>, StoreError> {
        let row = q(
            "SELECT key, global_value, allow_user_override, global_locked, updated_by, updated_at
                     FROM setting_policy WHERE key = ?1",
        )
        .bind(key)
        .fetch_optional(&self.backend)
        .await?;
        Ok(row.as_ref().map(policy_from_row))
    }

    /// Read only the requested global policies, in fixed batches of at most 16 keys.
    /// Missing rows are omitted, as with individual `get_setting_policy` reads.
    pub async fn get_setting_policies_batch(
        &self,
        keys: &[&str],
    ) -> Result<Vec<SettingPolicyRow>, StoreError> {
        let mut result = Vec::new();
        for chunk in keys.chunks(16) {
            let mut query = q("SELECT key, global_value, allow_user_override, global_locked, updated_by, updated_at
                FROM setting_policy WHERE key IN (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16) ORDER BY key");
            for index in 0..16 {
                query = query.bind(chunk.get(index).copied());
            }
            result.extend(
                query
                    .fetch_all(&self.backend)
                    .await?
                    .iter()
                    .map(policy_from_row),
            );
        }
        Ok(result)
    }

    /// Every stored policy row, in key order.
    pub async fn list_setting_policies(&self) -> Result<Vec<SettingPolicyRow>, StoreError> {
        let rows = q(
            "SELECT key, global_value, allow_user_override, global_locked, updated_by, updated_at
                      FROM setting_policy ORDER BY key",
        )
        .fetch_all(&self.backend)
        .await?;
        Ok(rows.iter().map(policy_from_row).collect())
    }

    /// Atomically compare the validated row before inserting, updating or deleting it.
    /// Unconditional policy writes and multi-field branding writes use the same lock.
    pub async fn compare_setting_policy(
        &self,
        key: &str,
        expected: Option<&SettingPolicyRow>,
        replacement: Option<&SettingPolicyRow>,
    ) -> Result<bool, StoreError> {
        if replacement.is_some_and(|row| row.key != key) {
            return Err(StoreError::Corrupt(
                "conditional policy key mismatch".into(),
            ));
        }
        let mut tx = self.backend.begin().await?;
        if key == crate::admin_accounts::ALLOW_LAST_SUPERADMIN_LOSS {
            crate::admin_accounts::lock_admin_accounts(&mut tx).await?;
        }
        crate::branding::lock(&mut tx).await?;
        let rows = q("SELECT key,global_value,allow_user_override,global_locked,updated_by,updated_at FROM setting_policy WHERE key=?1")
            .bind(key).fetch_all_tx(&mut tx).await?;
        let current = rows.first().map(policy_from_row);
        if current.as_ref() != expected {
            return Ok(false);
        }
        if let Some(row) = replacement {
            write_policy_tx(&mut tx, row).await?;
        } else {
            q("DELETE FROM setting_policy WHERE key=?1")
                .bind(key)
                .execute_tx(&mut tx)
                .await?;
        }
        tx.commit().await?;
        Ok(true)
    }

    /// Insert or replace the policy row of `row.key`.
    pub async fn put_setting_policy(&self, row: &SettingPolicyRow) -> Result<(), StoreError> {
        let mut tx = self.backend.begin().await?;
        if row.key.as_str() == crate::admin_accounts::ALLOW_LAST_SUPERADMIN_LOSS {
            crate::admin_accounts::lock_admin_accounts(&mut tx).await?;
        }
        crate::branding::lock(&mut tx).await?;
        write_policy_tx(&mut tx, row).await?;
        tx.commit().await?;
        Ok(())
    }

    /// Delete the policy row of `key` (value and flags back to the built-in
    /// defaults). `true` when a row was removed.
    pub async fn delete_setting_policy(&self, key: &str) -> Result<bool, StoreError> {
        let mut tx = self.backend.begin().await?;
        if key == crate::admin_accounts::ALLOW_LAST_SUPERADMIN_LOSS {
            crate::admin_accounts::lock_admin_accounts(&mut tx).await?;
        }
        crate::branding::lock(&mut tx).await?;
        let n = q("DELETE FROM setting_policy WHERE key = ?1")
            .bind(key)
            .execute_tx(&mut tx)
            .await?;
        tx.commit().await?;
        Ok(n > 0)
    }

    /// One scoped value row.
    pub async fn get_setting_value(
        &self,
        scope: SettingScope,
        scope_id: &str,
        key: &str,
    ) -> Result<Option<SettingValueRow>, StoreError> {
        let canonical_id;
        let scope_id = if scope == SettingScope::Domain {
            canonical_id = self.canonical_policy_domain(scope_id).await?;
            canonical_id.as_str()
        } else {
            scope_id
        };
        let row = q(
            "SELECT scope_kind, scope_id, key, value, locked, updated_by, updated_at
                     FROM setting_value WHERE scope_kind = ?1 AND scope_id = ?2 AND key = ?3",
        )
        .bind(scope.as_str())
        .bind(scope_id)
        .bind(key)
        .fetch_optional(&self.backend)
        .await?;
        row.as_ref().map(value_from_row).transpose()
    }

    /// Insert or replace one scoped value row.
    pub async fn put_setting_value(&self, row: &SettingValueRow) -> Result<(), StoreError> {
        let scope_id = if row.scope == SettingScope::Domain {
            self.canonical_policy_domain(&row.scope_id).await?
        } else {
            row.scope_id.clone()
        };
        q("INSERT INTO setting_value
               (scope_kind, scope_id, key, value, locked, updated_by, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
           ON CONFLICT(scope_kind, scope_id, key) DO UPDATE SET
               value = excluded.value,
               locked = excluded.locked,
               updated_by = excluded.updated_by,
               updated_at = excluded.updated_at")
        .bind(row.scope.as_str())
        .bind(&scope_id)
        .bind(&row.key)
        .bind(&row.value)
        .bind(i64::from(row.locked))
        .bind(&row.updated_by)
        .bind(row.updated_at)
        .execute(&self.backend)
        .await?;
        Ok(())
    }

    /// Compare a native user override by its exact stored value before replacing it.
    pub async fn compare_user_setting_value(
        &self,
        account: &str,
        key: &str,
        expected: Option<&str>,
        replacement: &str,
        now: i64,
    ) -> Result<bool, StoreError> {
        let changed = match expected {
            Some(expected) => {
                q("UPDATE setting_value SET value = ?3, updated_by = ?1, updated_at = ?4
                   WHERE scope_kind = 'user' AND scope_id = ?1 AND key = ?2 AND value = ?5")
                    .bind(account).bind(key).bind(replacement).bind(now).bind(expected)
                    .execute(&self.backend).await?
            }
            None => {
                q("INSERT INTO setting_value (scope_kind, scope_id, key, value, locked, updated_by, updated_at)
                   VALUES ('user', ?1, ?2, ?3, 0, ?1, ?4) ON CONFLICT(scope_kind, scope_id, key) DO NOTHING")
                    .bind(account).bind(key).bind(replacement).bind(now)
                    .execute(&self.backend).await?
            }
        };
        Ok(changed == 1)
    }

    /// Delete one scoped value row. `true` when a row was removed.
    pub async fn delete_setting_value(
        &self,
        scope: SettingScope,
        scope_id: &str,
        key: &str,
    ) -> Result<bool, StoreError> {
        let canonical_id;
        let scope_id = if scope == SettingScope::Domain {
            canonical_id = self.canonical_policy_domain(scope_id).await?;
            canonical_id.as_str()
        } else {
            scope_id
        };
        let n = q("DELETE FROM setting_value WHERE scope_kind = ?1 AND scope_id = ?2 AND key = ?3")
            .bind(scope.as_str())
            .bind(scope_id)
            .bind(key)
            .execute(&self.backend)
            .await?;
        Ok(n > 0)
    }

    /// Delete every value row of one scope id (all keys), e.g. when a user or a
    /// domain is deleted. Returns the number of rows removed.
    pub async fn delete_setting_values_for(
        &self,
        scope: SettingScope,
        scope_id: &str,
    ) -> Result<u64, StoreError> {
        let canonical_id;
        let scope_id = if scope == SettingScope::Domain {
            canonical_id = self.canonical_policy_domain(scope_id).await?;
            canonical_id.as_str()
        } else {
            scope_id
        };
        Ok(
            q("DELETE FROM setting_value WHERE scope_kind = ?1 AND scope_id = ?2")
                .bind(scope.as_str())
                .bind(scope_id)
                .execute(&self.backend)
                .await?,
        )
    }

    /// A page of `key`'s value rows at `scope`, in `scope_id` order, starting after
    /// the `after` cursor (a `scope_id`). At most `limit` rows (1..=500).
    pub async fn list_setting_values(
        &self,
        key: &str,
        scope: SettingScope,
        after: Option<&str>,
        limit: i64,
    ) -> Result<Vec<SettingValueRow>, StoreError> {
        let limit = limit.clamp(1, 500);
        let rows = q(
            "SELECT scope_kind, scope_id, key, value, locked, updated_by, updated_at
                      FROM setting_value
                      WHERE key = ?1 AND scope_kind = ?2 AND scope_id > ?3
                      ORDER BY scope_id LIMIT ?4",
        )
        .bind(key)
        .bind(scope.as_str())
        .bind(after.unwrap_or(""))
        .bind(limit)
        .fetch_all(&self.backend)
        .await?;
        rows.iter().map(value_from_row).collect()
    }

    /// The number of value rows per `(key, scope)`, for the admin overview.
    pub async fn count_setting_values(&self) -> Result<Vec<SettingValueCount>, StoreError> {
        let rows = q("SELECT key, scope_kind, COUNT(*) AS n FROM setting_value
                      GROUP BY key, scope_kind ORDER BY key, scope_kind")
        .fetch_all(&self.backend)
        .await?;
        rows.iter()
            .map(|r| {
                let kind = r.get_string("scope_kind");
                let scope = SettingScope::parse(&kind).ok_or_else(|| {
                    StoreError::Corrupt(format!("setting_value.scope_kind {kind:?}"))
                })?;
                Ok(SettingValueCount {
                    key: r.get_string("key"),
                    scope,
                    count: r.get_i64("n"),
                })
            })
            .collect()
    }

    /// Every value row that can apply to one subject, for all keys at once: the
    /// subject's domain, its profiles and groups, and the per-user rows under
    /// either of its two ids (the account id, and the canonical address that the
    /// `limit.*`/`quota.*` keys use). Pass an empty string for an id the caller
    /// does not have.
    /// Memoized (t87): see [`ReadMemo`].
    pub async fn setting_values_for_subject(
        &self,
        subject: &SettingSubject<'_>,
    ) -> Result<Vec<SettingValueRow>, StoreError> {
        let revision = self.settings_read_revision().await?;
        let canonical = self
            .canonical_setting_subject_at(subject, revision.number())
            .await?;
        self.setting_values_for_canonical_at(&canonical.as_subject(), revision.number())
            .await
    }
    /// [`Store::setting_values_for_subject`] plus the global policies of `keys`
    /// ([`Store::get_setting_policies_batch`] contents, key order) under the
    /// **same** fresh revision read (t34-e12). Policies are served from the
    /// per-key policy memo at that revision, the mechanism
    /// [`Store::get_setting_policy`] already uses: migration 0078 bumps the
    /// revision in the same transaction as any `setting_policy` write, so a
    /// memo entry at the current revision is the stored row. With no revision
    /// row nothing is memoized and both are read directly, as before.
    pub async fn setting_values_and_policies_for_subject(
        &self,
        subject: &SettingSubject<'_>,
        keys: &[&str],
    ) -> Result<(Vec<SettingValueRow>, Vec<SettingPolicyRow>), StoreError> {
        let revision = self.settings_read_revision().await?;
        self.setting_values_and_policies_for_subject_at(subject, keys, &revision)
            .await
    }

    /// Resolve under a revision already read at this request's storage boundary.
    pub async fn setting_values_and_policies_for_subject_at(
        &self,
        subject: &SettingSubject<'_>,
        keys: &[&str],
        revision: &SettingsReadRevision,
    ) -> Result<(Vec<SettingValueRow>, Vec<SettingPolicyRow>), StoreError> {
        if revision.scope() != self.cache_scope() {
            return Err(StoreError::Corrupt(
                "settings revision belongs to another store".into(),
            ));
        }
        let canonical = self
            .canonical_setting_subject_at(subject, revision.number())
            .await?;
        let values = self
            .setting_values_for_canonical_at(&canonical.as_subject(), revision.number())
            .await?;
        let Some(number) = revision.number() else {
            return Ok((values, self.get_setting_policies_batch(keys).await?));
        };
        let scope = self.cache_scope();
        let mut policies = Vec::new();
        let mut missing = Vec::new();
        for &key in keys {
            if policies.iter().any(|row: &SettingPolicyRow| row.key == key)
                || missing.contains(&key)
            {
                continue;
            }
            match POLICY_MEMO.get(scope, key, number) {
                Some(hit) => policies.extend(hit),
                None => missing.push(key),
            }
        }
        if !missing.is_empty() {
            let loaded = self.get_setting_policies_batch(&missing).await?;
            for key in missing {
                let policy = loaded.iter().find(|row| row.key == key).cloned();
                POLICY_MEMO.put(scope, key.to_owned(), number, policy.clone());
                policies.extend(policy);
            }
        }
        policies.sort_by(|a, b| a.key.cmp(&b.key));
        Ok((values, policies))
    }
    async fn setting_values_for_canonical_at(
        &self,
        subject: &SettingSubject<'_>,
        revision: Option<i64>,
    ) -> Result<Vec<SettingValueRow>, StoreError> {
        let Some(revision) = revision else {
            return self.setting_values_for_canonical_uncached(subject).await;
        };
        let scope = self.cache_scope();
        let key = subject_key(subject);
        if let Some(hit) = VALUES_MEMO.get(scope, &key, revision) {
            return Ok(hit);
        }
        let value = self.setting_values_for_canonical_uncached(subject).await?;
        VALUES_MEMO.put(scope, key, revision, value.clone());
        Ok(value)
    }
    async fn setting_values_for_canonical_uncached(
        &self,
        subject: &SettingSubject<'_>,
    ) -> Result<Vec<SettingValueRow>, StoreError> {
        let (profiles, groups) = self
            .setting_profile_and_group_ids(
                subject.personal_owner.unwrap_or(subject.account_id),
                subject.domain,
            )
            .await?;
        let rows = q(
            "SELECT scope_kind, scope_id, key, value, locked, updated_by, updated_at
                      FROM setting_value
                      WHERE (scope_kind = 'domain' AND scope_id = ?1 AND ?1 <> '')
                         OR (scope_kind IN ('admin_user', 'user')
                             AND ((scope_id = ?2 AND ?2 <> '') OR (scope_id = ?3 AND ?3 <> '')))",
        )
        .bind(subject.domain)
        .bind(if subject.personal_owner.is_some() {
            ""
        } else {
            subject.account_id
        })
        .bind(if subject.personal_owner.is_some() {
            ""
        } else {
            subject.address
        })
        .fetch_all(&self.backend)
        .await?;
        let mut out = rows
            .iter()
            .map(value_from_row)
            .collect::<Result<Vec<_>, _>>()?;
        if let Some(owner) = subject.personal_owner {
            out.extend(self.personal_setting_values(owner).await?);
        }
        for id in &profiles {
            out.extend(self.setting_values_at(SettingScope::Profile, id).await?);
        }
        for id in &groups {
            out.extend(self.setting_values_at(SettingScope::Group, id).await?);
        }
        Ok(out)
    }

    /// Every value row of one scope id.
    pub async fn setting_values_at(
        &self,
        scope: SettingScope,
        scope_id: &str,
    ) -> Result<Vec<SettingValueRow>, StoreError> {
        let canonical_id;
        let scope_id = if scope == SettingScope::Domain {
            canonical_id = self.canonical_policy_domain(scope_id).await?;
            canonical_id.as_str()
        } else {
            scope_id
        };
        let rows = q(
            "SELECT scope_kind, scope_id, key, value, locked, updated_by, updated_at
                      FROM setting_value WHERE scope_kind = ?1 AND scope_id = ?2 ORDER BY key",
        )
        .bind(scope.as_str())
        .bind(scope_id)
        .fetch_all(&self.backend)
        .await?;
        rows.iter().map(value_from_row).collect()
    }

    /// The value an administrator holds `key` at for `subject`, or `None` when the
    /// user may choose (no lock at any scope and user overrides allowed). `floor`
    /// is the key's built-in default as JSON text. For readers outside
    /// `mw-server` that cannot use its registry (the engine's read-receipt
    /// policy, the push relay's notification switch): they keep reading the
    /// user's own stored value unless this answers `Some`. The user's own value
    /// lives outside `setting_value` for those keys, so only admin layers are
    /// read here. No environment pin applies to such keys.
    pub async fn held_setting(
        &self,
        key: &str,
        floor: &str,
        subject: &SettingSubject<'_>,
    ) -> Result<Option<String>, StoreError> {
        let policy = self.get_setting_policy(key).await?;
        let rows = self.setting_values_for_subject(subject).await?;
        let mine: Vec<&SettingValueRow> = rows
            .iter()
            .filter(|r| r.key == key && r.scope != SettingScope::User)
            .collect();
        let r = resolve(&ResolveInput {
            floor,
            floor_is_env: false,
            pin: None,
            policy: policy.as_ref(),
            values: &mine,
        });
        Ok((!r.user_may_override).then_some(r.value))
    }

    /// The feature profiles and user groups that apply to a subject, highest
    /// priority first. Equal priorities prefer user, then group, then domain
    /// assignments, with stable profile-id ties. Groups have stable id order.
    /// Domain-specific groups never apply outside their canonical domain.
    pub async fn setting_profile_and_group_ids(
        &self,
        account_id: &str,
        domain: &str,
    ) -> Result<(Vec<String>, Vec<String>), StoreError> {
        let domain = self.canonical_policy_domain(domain).await?;
        let groups: Vec<String> = q("SELECT g.id FROM user_group g JOIN user_group_member m ON m.group_id=g.id WHERE m.account_id=?1 AND ?1<>'' AND (g.domain='' OR g.domain=?2) ORDER BY g.id")
            .bind(account_id).bind(&domain).fetch_all(&self.backend).await?.iter().map(|r|r.get_string("id")).collect();
        let rows = q("SELECT a.profile_id FROM feature_profile_assignment a WHERE (a.scope_kind='domain' AND a.scope_id=?1 AND ?1<>'') OR (a.scope_kind='user' AND a.scope_id=?2 AND ?2<>'') OR (a.scope_kind='group' AND EXISTS (SELECT 1 FROM user_group_member m JOIN user_group g ON g.id=m.group_id WHERE m.group_id=a.scope_id AND m.account_id=?2 AND ?2<>'' AND (g.domain='' OR g.domain=?1))) ORDER BY a.priority DESC,CASE a.scope_kind WHEN 'user' THEN 0 WHEN 'group' THEN 1 ELSE 2 END,a.profile_id,a.scope_id")
            .bind(&domain).bind(account_id).fetch_all(&self.backend).await?;
        let mut profiles = Vec::new();
        for row in rows {
            let id = row.get_string("profile_id");
            if !profiles.contains(&id) {
                profiles.push(id);
            }
        }
        Ok((profiles, groups))
    }
}

/// Who a value is resolved for. Empty strings mean "not known".
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct SettingSubject<'a> {
    /// Verified typed proxy owner. When present, legacy account/address rows and
    /// raw account group membership are never read. Native callers leave None.
    pub personal_owner: Option<&'a str>,
    /// The canonical (lower-case) domain.
    pub domain: &'a str,
    /// The account id (`accounts.id`): the per-user scope id of most keys.
    pub account_id: &'a str,
    /// The canonical address: the per-user scope id of `limit.*`/`quota.*`.
    pub address: &'a str,
}

/// Owned policy identity after resolving aliases; upstream usernames and account
/// identifiers are never rewritten in persisted authentication state.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CanonicalSettingSubject {
    pub personal_owner: Option<String>,
    pub domain: String,
    pub account_id: String,
    pub address: String,
}

impl CanonicalSettingSubject {
    pub fn as_subject(&self) -> SettingSubject<'_> {
        SettingSubject {
            personal_owner: self.personal_owner.as_deref(),
            domain: &self.domain,
            account_id: &self.account_id,
            address: &self.address,
        }
    }
}

/// Where an effective value came from.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SettingSource {
    /// The built-in default.
    Default,
    /// An environment variable used as the fallback (nothing stored).
    EnvFallback,
    /// An environment variable that pins the value.
    EnvPin,
    Global,
    Domain,
    Profile,
    Group,
    AdminUser,
    User,
}

impl SettingSource {
    /// The wire name (`GET /api/settings` `source`).
    pub fn as_str(self) -> &'static str {
        match self {
            SettingSource::Default => "default",
            SettingSource::EnvFallback => "envFallback",
            SettingSource::EnvPin => "envPin",
            SettingSource::Global => "global",
            SettingSource::Domain => "domain",
            SettingSource::Profile => "profile",
            SettingSource::Group => "group",
            SettingSource::AdminUser => "admin_user",
            SettingSource::User => "user",
        }
    }

    fn of(scope: SettingScope) -> Self {
        match scope {
            SettingScope::Domain => SettingSource::Domain,
            SettingScope::Profile => SettingSource::Profile,
            SettingScope::Group => SettingSource::Group,
            SettingScope::AdminUser => SettingSource::AdminUser,
            SettingScope::User => SettingSource::User,
        }
    }
}

/// The inputs of one key's resolution.
#[derive(Debug, Clone, Default)]
pub struct ResolveInput<'a> {
    /// The floor: the built-in default, already replaced by an environment
    /// fallback when one is set (`floor_is_env`).
    pub floor: &'a str,
    pub floor_is_env: bool,
    /// An environment pin's value: wins over everything.
    pub pin: Option<&'a str>,
    /// The policy row, if one is stored.
    pub policy: Option<&'a SettingPolicyRow>,
    /// The subject's value rows for this key, any scope, any order. Several
    /// profile or group rows may be present; the first one in the slice wins
    /// within its scope, so pass them highest priority first.
    pub values: &'a [&'a SettingValueRow],
}

/// The result of one key's resolution.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Resolved {
    /// The effective value (JSON text).
    pub value: String,
    pub source: SettingSource,
    /// The scope whose lock decides the value, if a lock does (`Global` for the
    /// global lock, `EnvPin` for a pin).
    pub locked_by: Option<SettingSource>,
    /// Whether the user may store their own value: no pin, no lock at any scope,
    /// and the policy allows user overrides.
    pub user_may_override: bool,
    /// The user's own stored value, even when it does not apply.
    pub user_value: Option<String>,
}

/// Resolve one key (L6). See the module docs for the order.
pub fn resolve(input: &ResolveInput<'_>) -> Resolved {
    let user_value = input
        .values
        .iter()
        .find(|v| v.scope == SettingScope::User)
        .map(|v| v.value.clone());
    let allow_user = input.policy.is_none_or(|p| p.allow_user_override);

    if let Some(pin) = input.pin {
        return Resolved {
            value: pin.to_string(),
            source: SettingSource::EnvPin,
            locked_by: Some(SettingSource::EnvPin),
            user_may_override: false,
            user_value,
        };
    }

    // The global layer: a stored value, or the floor when `NULL`/absent.
    let (global_value, global_source) = match input.policy.and_then(|p| p.global_value.as_deref()) {
        Some(v) => (v.to_string(), SettingSource::Global),
        None if input.floor_is_env => (input.floor.to_string(), SettingSource::EnvFallback),
        None => (input.floor.to_string(), SettingSource::Default),
    };
    if input.policy.is_some_and(|p| p.global_locked) {
        return Resolved {
            value: global_value,
            source: global_source,
            locked_by: Some(SettingSource::Global),
            user_may_override: false,
            user_value,
        };
    }

    let mut value = global_value;
    let mut source = global_source;
    for scope in SettingScope::ALL {
        if scope == SettingScope::User && !allow_user {
            continue;
        }
        let Some(row) = input.values.iter().find(|v| v.scope == scope) else {
            continue;
        };
        value = row.value.clone();
        source = SettingSource::of(scope);
        if row.locked && scope != SettingScope::User {
            return Resolved {
                value,
                source,
                locked_by: Some(SettingSource::of(scope)),
                user_may_override: false,
                user_value,
            };
        }
    }
    Resolved {
        value,
        source,
        locked_by: None,
        user_may_override: allow_user,
        user_value,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::ServerKey;

    async fn store() -> Store {
        Store::open_in_memory(ServerKey::generate()).await.unwrap()
    }

    fn policy(global: Option<&str>, allow_user: bool, locked: bool) -> SettingPolicyRow {
        SettingPolicyRow {
            key: "k".into(),
            global_value: global.map(str::to_string),
            allow_user_override: allow_user,
            global_locked: locked,
            updated_by: "root".into(),
            updated_at: 1,
        }
    }

    fn val(scope: SettingScope, value: &str, locked: bool) -> SettingValueRow {
        SettingValueRow {
            scope,
            scope_id: "id".into(),
            key: "k".into(),
            value: value.into(),
            locked,
            updated_by: "root".into(),
            updated_at: 1,
        }
    }

    fn run(
        floor: &str,
        pin: Option<&str>,
        p: Option<&SettingPolicyRow>,
        values: &[SettingValueRow],
    ) -> Resolved {
        let refs: Vec<&SettingValueRow> = values.iter().collect();
        resolve(&ResolveInput {
            floor,
            floor_is_env: false,
            pin,
            policy: p,
            values: &refs,
        })
    }

    #[test]
    fn nothing_stored_is_the_default() {
        let r = run("\"dark\"", None, None, &[]);
        assert_eq!(r.value, "\"dark\"");
        assert_eq!(r.source, SettingSource::Default);
        assert!(r.user_may_override);
        assert_eq!(r.locked_by, None);
    }

    #[test]
    fn env_fallback_replaces_the_default_but_not_a_stored_value() {
        let r = resolve(&ResolveInput {
            floor: "\"env\"",
            floor_is_env: true,
            ..Default::default()
        });
        assert_eq!(r.source, SettingSource::EnvFallback);
        let p = policy(Some("\"stored\""), true, false);
        let r = resolve(&ResolveInput {
            floor: "\"env\"",
            floor_is_env: true,
            policy: Some(&p),
            ..Default::default()
        });
        assert_eq!(
            (r.value.as_str(), r.source),
            ("\"stored\"", SettingSource::Global)
        );
    }

    #[test]
    fn narrowest_value_wins_in_order() {
        let p = policy(Some("1"), true, false);
        // Stored narrowest first; the order in the slice does not matter.
        let all = [
            val(SettingScope::User, "6", false),
            val(SettingScope::AdminUser, "5", false),
            val(SettingScope::Group, "4", false),
            val(SettingScope::Profile, "3", false),
            val(SettingScope::Domain, "2", false),
        ];
        for (from, want) in [(0, "6"), (1, "5"), (2, "4"), (3, "3"), (4, "2"), (5, "1")] {
            assert_eq!(run("0", None, Some(&p), &all[from..]).value, want, "{from}");
        }
        let mut reversed = all.clone();
        reversed.reverse();
        assert_eq!(run("0", None, Some(&p), &reversed).value, "6");
    }

    #[test]
    fn user_value_ignored_without_override_but_reported() {
        let p = policy(Some("1"), false, false);
        let r = run("0", None, Some(&p), &[val(SettingScope::User, "9", false)]);
        assert_eq!(r.value, "1");
        assert!(!r.user_may_override);
        assert_eq!(r.user_value.as_deref(), Some("9"));
    }

    #[test]
    fn global_lock_beats_every_narrower_scope() {
        let p = policy(Some("1"), true, true);
        let r = run(
            "0",
            None,
            Some(&p),
            &[
                val(SettingScope::Domain, "2", true),
                val(SettingScope::User, "6", false),
            ],
        );
        assert_eq!(r.value, "1");
        assert_eq!(r.locked_by, Some(SettingSource::Global));
        assert!(!r.user_may_override);
    }

    #[test]
    fn global_lock_without_value_locks_the_default() {
        let p = policy(None, true, true);
        let r = run(
            "\"dark\"",
            None,
            Some(&p),
            &[val(SettingScope::User, "\"x\"", false)],
        );
        assert_eq!(r.value, "\"dark\"");
        assert_eq!(r.source, SettingSource::Default);
        assert_eq!(r.locked_by, Some(SettingSource::Global));
    }

    #[test]
    fn domain_lock_beats_narrower_scopes_only() {
        let p = policy(Some("1"), true, false);
        let r = run(
            "0",
            None,
            Some(&p),
            &[
                val(SettingScope::Domain, "2", true),
                val(SettingScope::AdminUser, "5", false),
                val(SettingScope::User, "6", false),
            ],
        );
        assert_eq!(r.value, "2");
        assert_eq!(r.locked_by, Some(SettingSource::Domain));
        assert!(!r.user_may_override);
    }

    #[test]
    fn pin_wins_over_everything() {
        let p = policy(Some("1"), true, true);
        let r = run(
            "0",
            Some("7"),
            Some(&p),
            &[val(SettingScope::Domain, "2", true)],
        );
        assert_eq!(r.value, "7");
        assert_eq!(r.source, SettingSource::EnvPin);
        assert!(!r.user_may_override);
    }

    fn pg_dsn() -> Option<String> {
        std::env::var("DATABASE_URL_PG")
            .ok()
            .or_else(|| std::env::var("MW_TEST_PG").ok())
            .filter(|s| !s.trim().is_empty())
    }

    /// The Postgres legs of the store tests, env-gated like the rest of the crate
    /// (`MW_REQUIRE_LIVE` turns a skip into a failure).
    #[tokio::test]
    async fn postgres_legs() {
        let Some(dsn) = pg_dsn() else {
            mw_test_gate::skip(
                "[mw-store] settings_policy Postgres legs (set DATABASE_URL_PG or MW_TEST_PG                  to a live postgres:16 to run them). The SQLite path still asserted.",
            );
            return;
        };
        let s = Store::open_postgres(&dsn, ServerKey::generate())
            .await
            .expect("DATABASE_URL_PG is set but Postgres is not reachable");
        // A shared database: start from empty tables for this module's rows.
        crate::backend::q("DELETE FROM setting_value")
            .execute(&s.backend)
            .await
            .unwrap();
        crate::backend::q("DELETE FROM setting_policy")
            .execute(&s.backend)
            .await
            .unwrap();
        round_trip(&s).await;
        paging(&s).await;
        crate::backend::q("DELETE FROM setting_value")
            .execute(&s.backend)
            .await
            .unwrap();
        subject_rows(&s).await;
    }

    #[tokio::test]
    async fn policy_and_value_rows_round_trip() {
        round_trip(&store().await).await;
    }

    async fn round_trip(s: &Store) {
        assert_eq!(s.get_setting_policy("k").await.unwrap(), None);
        let mut p = policy(Some("\"a\""), false, true);
        s.put_setting_policy(&p).await.unwrap();
        assert_eq!(s.get_setting_policy("k").await.unwrap().as_ref(), Some(&p));
        p.global_value = None;
        p.updated_at = 2;
        s.put_setting_policy(&p).await.unwrap();
        assert_eq!(s.list_setting_policies().await.unwrap(), vec![p]);
        assert!(s.delete_setting_policy("k").await.unwrap());
        assert!(!s.delete_setting_policy("k").await.unwrap());
        assert_eq!(s.get_setting_policy("k").await.unwrap(), None);

        let mut v = val(SettingScope::Domain, "\"d\"", true);
        v.scope_id = "example.org".into();
        s.put_setting_value(&v).await.unwrap();
        let got = s
            .get_setting_value(SettingScope::Domain, "example.org", "k")
            .await
            .unwrap();
        assert_eq!(got.as_ref(), Some(&v));
        v.value = "\"e\"".into();
        s.put_setting_value(&v).await.unwrap();
        assert_eq!(
            s.list_setting_values("k", SettingScope::Domain, None, 10)
                .await
                .unwrap(),
            vec![v.clone()]
        );
        assert!(
            s.delete_setting_value(SettingScope::Domain, "example.org", "k")
                .await
                .unwrap()
        );
        assert!(
            !s.delete_setting_value(SettingScope::Domain, "example.org", "k")
                .await
                .unwrap()
        );
    }

    #[tokio::test]
    async fn values_page_by_cursor_and_count_per_scope() {
        paging(&store().await).await;
    }

    async fn paging(s: &Store) {
        for id in ["a", "b", "c"] {
            let mut v = val(SettingScope::User, "1", false);
            v.scope_id = id.into();
            s.put_setting_value(&v).await.unwrap();
        }
        let first = s
            .list_setting_values("k", SettingScope::User, None, 2)
            .await
            .unwrap();
        assert_eq!(
            first
                .iter()
                .map(|v| v.scope_id.as_str())
                .collect::<Vec<_>>(),
            ["a", "b"]
        );
        let rest = s
            .list_setting_values("k", SettingScope::User, Some("b"), 2)
            .await
            .unwrap();
        assert_eq!(rest.len(), 1);
        assert_eq!(
            s.count_setting_values().await.unwrap(),
            vec![SettingValueCount {
                key: "k".into(),
                scope: SettingScope::User,
                count: 3
            }]
        );
        assert_eq!(
            s.delete_setting_values_for(SettingScope::User, "a")
                .await
                .unwrap(),
            1
        );
    }

    #[tokio::test]
    async fn subject_rows_cover_domain_and_both_user_ids_only() {
        subject_rows(&store().await).await;
    }

    #[tokio::test]
    async fn held_setting_answers_only_when_the_user_may_not_choose() {
        let s = store().await;
        let subject = SettingSubject {
            personal_owner: None,
            domain: "example.org",
            account_id: "acct-1",
            address: "alice@example.org",
        };
        let key = "mail.readReceipts";
        let held = |s: &Store| {
            let s = s.clone();
            async move { s.held_setting(key, "\"ask\"", &subject).await.unwrap() }
        };
        assert_eq!(held(&s).await, None, "nothing stored: the user chooses");

        let mut p = policy(Some("\"always\""), true, false);
        p.key = key.into();
        s.put_setting_policy(&p).await.unwrap();
        assert_eq!(held(&s).await, None, "a global value without a lock");

        let mut v = val(SettingScope::Domain, "\"never\"", true);
        v.scope_id = "example.org".into();
        v.key = key.into();
        s.put_setting_value(&v).await.unwrap();
        assert_eq!(
            held(&s).await.as_deref(),
            Some("\"never\""),
            "a domain lock"
        );

        p.global_locked = true;
        p.global_value = None;
        s.put_setting_policy(&p).await.unwrap();
        assert_eq!(
            held(&s).await.as_deref(),
            Some("\"ask\""),
            "a global lock without a value holds the default"
        );

        p.global_locked = false;
        p.allow_user_override = false;
        s.put_setting_policy(&p).await.unwrap();
        s.delete_setting_value(SettingScope::Domain, "example.org", key)
            .await
            .unwrap();
        assert_eq!(
            held(&s).await.as_deref(),
            Some("\"ask\""),
            "overrides switched off: the admin layers decide"
        );
    }

    async fn subject_rows(s: &Store) {
        let rows = [
            (SettingScope::Domain, "example.org"),
            (SettingScope::Domain, "other.org"),
            (SettingScope::User, "acct-1"),
            (SettingScope::AdminUser, "alice@example.org"),
            (SettingScope::User, "acct-2"),
        ];
        for (scope, id) in rows {
            let mut v = val(scope, "1", false);
            v.scope_id = id.into();
            s.put_setting_value(&v).await.unwrap();
        }
        let got = s
            .setting_values_for_subject(&SettingSubject {
                personal_owner: None,
                domain: "example.org",
                account_id: "acct-1",
                address: "alice@example.org",
            })
            .await
            .unwrap();
        let mut ids: Vec<&str> = got.iter().map(|v| v.scope_id.as_str()).collect();
        ids.sort_unstable();
        assert_eq!(ids, ["acct-1", "alice@example.org", "example.org"]);

        // An unknown id never matches a row stored under the empty string.
        let none = s
            .setting_values_for_subject(&SettingSubject::default())
            .await
            .unwrap();
        assert!(none.is_empty());
    }
    #[tokio::test]
    async fn aliases_inherit_canonical_locks_addresses_and_domain_family_without_remapping_bare_users()
     {
        let s = Store::open_in_memory(crate::ServerKey::generate())
            .await
            .unwrap();
        s.put_domain_config(&crate::DomainConfigRow {
            name: "canonical.test".into(),
            upstream_json: "{}".into(),
            allowlist_json: "[]".into(),
            blocklist_json: "[]".into(),
            enabled: true,
            preferred: true,
            settings_json: "{}".into(),
            updated_at: 1,
        })
        .await
        .unwrap();
        s.put_domain_alias("alias.test", "canonical.test")
            .await
            .unwrap();
        s.set_preferred_domain(Some("canonical.test"))
            .await
            .unwrap();
        let row = |scope, id: &str, key: &str, value: &str| SettingValueRow {
            scope,
            scope_id: id.into(),
            key: key.into(),
            value: value.into(),
            locked: true,
            updated_by: "admin".into(),
            updated_at: 1,
        };
        s.put_setting_value(&row(
            SettingScope::Domain,
            "ALIAS.TEST",
            "privacy.remoteContent",
            "\"block\"",
        ))
        .await
        .unwrap();
        let stored = s
            .get_setting_value(
                SettingScope::Domain,
                "canonical.test",
                "privacy.remoteContent",
            )
            .await
            .unwrap()
            .unwrap();
        assert_eq!(
            stored.scope_id, "canonical.test",
            "writes through alias target the canonical row"
        );
        s.put_setting_value(&row(
            SettingScope::AdminUser,
            "user@canonical.test",
            "quota.mailbox",
            "42",
        ))
        .await
        .unwrap();
        let subject = SettingSubject {
            personal_owner: None,
            domain: "ALIAS.TEST",
            account_id: "Opaque-Account-ID",
            address: "User@Alias.Test",
        };
        let canonical = s.canonical_setting_subject(&subject).await.unwrap();
        assert_eq!(canonical.domain, "canonical.test");
        assert_eq!(canonical.address, "user@canonical.test");
        assert_eq!(canonical.account_id, "Opaque-Account-ID");
        assert_eq!(
            s.setting_values_for_subject(&subject).await.unwrap().len(),
            2
        );
        assert_eq!(
            s.held_setting("privacy.remoteContent", "\"ask\"", &subject)
                .await
                .unwrap(),
            Some("\"block\"".into())
        );
        assert_eq!(
            s.policy_domain_family("alias.test").await.unwrap(),
            vec!["alias.test", "canonical.test"]
        );
        let bare = SettingSubject {
            personal_owner: None,
            domain: "",
            account_id: "Opaque-Account-ID",
            address: "User",
        };
        let bare = s.canonical_setting_subject(&bare).await.unwrap();
        assert!(bare.domain.is_empty());
        assert_eq!(bare.address, "user");
        assert!(
            s.held_setting("privacy.remoteContent", "\"ask\"", &bare.as_subject())
                .await
                .unwrap()
                .is_none()
        );
        assert!(s.policy_domain_family("").await.unwrap().is_empty());
    }
    #[tokio::test]
    async fn unicode_aliases_use_idna_policy_rows_and_invalid_domains_fail_closed() {
        let s = Store::open_in_memory(crate::ServerKey::generate())
            .await
            .unwrap();
        s.put_domain_config(&crate::DomainConfigRow {
            name: "canonical.test".into(),
            upstream_json: "{}".into(),
            allowlist_json: "[]".into(),
            blocklist_json: "[]".into(),
            enabled: true,
            preferred: false,
            settings_json: "{}".into(),
            updated_at: 1,
        })
        .await
        .unwrap();
        s.put_domain_alias("xn--bcher-kva.test", "canonical.test")
            .await
            .unwrap();
        assert_eq!(
            normalize_policy_domain(" BÜCHER.test. ").unwrap(),
            "xn--bcher-kva.test"
        );
        assert_eq!(
            s.canonical_policy_domain("bücher.test").await.unwrap(),
            "canonical.test"
        );
        assert_eq!(
            s.canonical_policy_address("USER@bücher.test")
                .await
                .unwrap(),
            "user@canonical.test"
        );
        assert_eq!(
            s.canonical_policy_address("BÜCHER").await.unwrap(),
            "bücher"
        );
        for bad in [
            "127.1",
            "127.0.0.1",
            "[::1]",
            "a/b",
            "a@b",
            "a:443",
            "a%2eb",
            "-a.test",
            "a..test",
        ] {
            assert!(normalize_policy_domain(bad).is_err(), "{bad}");
        }
    }
}

#[cfg(test)]
mod policy_batch_tests {
    use super::*;
    #[tokio::test]
    async fn six_role_policies_match_individual_resolution_including_locks_and_missing_rows() {
        let store = Store::open_in_memory(crate::ServerKey::generate())
            .await
            .unwrap();
        let keys = ["inbox", "drafts", "sent", "trash", "junk", "archive"]
            .map(|role| format!("mail.folderRole.{role}"));
        for (index, key) in keys.iter().enumerate().take(5) {
            store
                .put_setting_policy(&SettingPolicyRow {
                    key: key.clone(),
                    global_value: Some(format!("{{\"path\":\"global-{index}\"}}")),
                    allow_user_override: index != 1,
                    global_locked: index == 0,
                    updated_by: "test".into(),
                    updated_at: 1,
                })
                .await
                .unwrap();
        }
        let batch = store
            .get_setting_policies_batch(&keys.iter().map(String::as_str).collect::<Vec<_>>())
            .await
            .unwrap();
        assert_eq!(batch.len(), 5);
        assert!(
            store
                .get_setting_policies_batch(&[])
                .await
                .unwrap()
                .is_empty()
        );
        for (index, key) in keys.iter().enumerate() {
            let individual = store.get_setting_policy(key).await.unwrap();
            let batched = batch.iter().find(|row| row.key == *key);
            assert_eq!(individual.as_ref(), batched);
            let domain = SettingValueRow {
                scope: SettingScope::Domain,
                scope_id: "example.test".into(),
                key: key.clone(),
                value: "{\"path\":\"domain\"}".into(),
                locked: index % 2 == 0,
                updated_by: "test".into(),
                updated_at: 1,
            };
            let user = SettingValueRow {
                scope: SettingScope::User,
                value: "{\"id\":\"owned\"}".into(),
                locked: false,
                ..domain.clone()
            };
            let values = [&domain, &user];
            let one = resolve(&ResolveInput {
                floor: "null",
                policy: individual.as_ref(),
                values: &values,
                ..Default::default()
            });
            let many = resolve(&ResolveInput {
                floor: "null",
                policy: batched,
                values: &values,
                ..Default::default()
            });
            assert_eq!(
                (
                    one.value,
                    one.locked_by,
                    one.user_may_override,
                    one.user_value
                ),
                (
                    many.value,
                    many.locked_by,
                    many.user_may_override,
                    many.user_value
                )
            );
        }
    }
}

#[cfg(test)]
mod t87_read_memo {
    use super::*;
    use crate::ServerKey;

    fn row(key: &str, global: &str) -> SettingPolicyRow {
        SettingPolicyRow {
            key: key.into(),
            global_value: Some(global.into()),
            allow_user_override: true,
            global_locked: false,
            updated_by: "t87".into(),
            updated_at: 1,
        }
    }

    #[tokio::test]
    async fn stores_sharing_upload_storage_keep_independent_memos() {
        let uploads = crate::upload::fail_closed_backend();
        let first = Store::open_in_memory(ServerKey::generate())
            .await
            .unwrap()
            .with_upload_backend(uploads.clone());
        let second = Store::open_in_memory(ServerKey::generate())
            .await
            .unwrap()
            .with_upload_backend(uploads);
        first
            .put_setting_policy(&row("t87.shared", "true"))
            .await
            .unwrap();
        second
            .put_setting_policy(&row("t87.shared", "false"))
            .await
            .unwrap();
        assert_eq!(
            first.settings_revision().await.unwrap(),
            second.settings_revision().await.unwrap()
        );
        assert_eq!(
            first
                .get_setting_policy("t87.shared")
                .await
                .unwrap()
                .unwrap()
                .global_value
                .as_deref(),
            Some("true")
        );
        assert_eq!(
            second
                .get_setting_policy("t87.shared")
                .await
                .unwrap()
                .unwrap()
                .global_value
                .as_deref(),
            Some("false")
        );
        assert_eq!(first.cache_scope(), first.clone().cache_scope());
        let scope = first.cache_scope();
        let replaced = first.with_upload_backend(crate::upload::fail_closed_backend());
        assert_eq!(scope, replaced.cache_scope());
    }

    #[tokio::test]
    async fn a_write_through_another_connection_shows_on_the_next_read() {
        // Another process, or a raw SQL write, on the same database: only the
        // revision row the triggers bump tells this store's memo.
        let dir = std::env::temp_dir().join(format!("mw-t87-memo-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("mw.db").to_string_lossy().into_owned();
        let key = ServerKey::generate();
        let reader = Store::open(&path, key.clone()).await.unwrap();
        let writer = Store::open(&path, key).await.unwrap();
        writer
            .put_setting_policy(&row("t87.x", "\"a\""))
            .await
            .unwrap();
        for _ in 0..2 {
            let got = reader.get_setting_policy("t87.x").await.unwrap().unwrap();
            assert_eq!(got.global_value.as_deref(), Some("\"a\""));
        }
        writer
            .put_setting_policy(&row("t87.x", "\"b\""))
            .await
            .unwrap();
        let got = reader.get_setting_policy("t87.x").await.unwrap().unwrap();
        assert_eq!(got.global_value.as_deref(), Some("\"b\""));
        assert!(writer.delete_setting_policy("t87.x").await.unwrap());
        assert!(reader.get_setting_policy("t87.x").await.unwrap().is_none());
    }

    #[tokio::test]
    async fn revision_tracks_only_committed_settings_writes_not_identity_changes() {
        let s = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let initial = s.settings_revision().await.unwrap().unwrap();
        // 0123: identity writes (sign-in, sign-out, principal state) no longer
        // move the revision; see settings_revision_scope_tests.
        q("INSERT INTO identity_principal(id,state,created_at) VALUES('memo-identity','active',1)")
            .execute(&s.backend)
            .await
            .unwrap();
        q("UPDATE identity_principal SET state='disabled' WHERE id='memo-identity'")
            .execute(&s.backend)
            .await
            .unwrap();
        assert_eq!(s.settings_revision().await.unwrap().unwrap(), initial);
        let insert = "INSERT INTO setting_policy(key,global_value,allow_user_override,global_locked,updated_by,updated_at) VALUES('memo.revision','1',0,0,'t',1)";
        let mut tx = s.backend.begin().await.unwrap();
        q(insert).execute_tx(&mut tx).await.unwrap();
        drop(tx);
        assert_eq!(
            s.settings_revision().await.unwrap().unwrap(),
            initial,
            "rolled back"
        );
        let mut tx = s.backend.begin().await.unwrap();
        q(insert).execute_tx(&mut tx).await.unwrap();
        tx.commit().await.unwrap();
        assert!(
            s.settings_revision().await.unwrap().unwrap() > initial,
            "committed"
        );
    }

    #[tokio::test]
    async fn every_write_shows_on_the_next_read() {
        let s = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let other = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let subject = SettingSubject {
            personal_owner: None,
            domain: "example.org",
            account_id: "a1",
            address: "u@example.org",
        };
        s.put_setting_policy(&row("t87.k", "\"one\""))
            .await
            .unwrap();
        // Read twice: the second may be the memo.
        for _ in 0..2 {
            let got = s.get_setting_policy("t87.k").await.unwrap().unwrap();
            assert_eq!(got.global_value.as_deref(), Some("\"one\""));
        }
        // Another store in the same process never sees this one's memo.
        assert!(other.get_setting_policy("t87.k").await.unwrap().is_none());
        // A plain write.
        s.put_setting_policy(&row("t87.k", "\"two\""))
            .await
            .unwrap();
        let got = s.get_setting_policy("t87.k").await.unwrap().unwrap();
        assert_eq!(got.global_value.as_deref(), Some("\"two\""));
        // A transactional write (compare_setting_policy commits a transaction).
        let current = s.get_setting_policy("t87.k").await.unwrap();
        assert!(
            s.compare_setting_policy("t87.k", current.as_ref(), Some(&row("t87.k", "\"three\"")))
                .await
                .unwrap()
        );
        let got = s.get_setting_policy("t87.k").await.unwrap().unwrap();
        assert_eq!(got.global_value.as_deref(), Some("\"three\""));
        // Subject values: a domain value appears on the next read.
        assert!(
            s.setting_values_for_subject(&subject)
                .await
                .unwrap()
                .is_empty()
        );
        s.put_setting_value(&SettingValueRow {
            scope: SettingScope::Domain,
            scope_id: "example.org".into(),
            key: "t87.k".into(),
            value: "\"dom\"".into(),
            locked: false,
            updated_by: "t87".into(),
            updated_at: 1,
        })
        .await
        .unwrap();
        let values = s.setting_values_for_subject(&subject).await.unwrap();
        assert_eq!(values.len(), 1, "{values:?}");
        assert!(
            s.delete_setting_value(SettingScope::Domain, "example.org", "t87.k")
                .await
                .unwrap()
        );
        assert!(
            s.setting_values_for_subject(&subject)
                .await
                .unwrap()
                .is_empty()
        );
    }
}

#[cfg(test)]
#[path = "settings_resolution_tests.rs"]
mod resolution_input_tests;

#[cfg(test)]
#[path = "settings_presence_tests.rs"]
mod presence_tests;

#[path = "native_admission_warm_policy.rs"]
mod native_admission_warm_policy;

#[path = "settings_publication.rs"]
mod publication;

#[cfg(test)]
#[path = "settings_revision_scope_tests.rs"]
mod settings_revision_scope_tests;
