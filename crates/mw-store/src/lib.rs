#![forbid(unsafe_code)]
//! Local store: opaque sessions + settings, with upstream credentials
//! sealed via XChaCha20-Poly1305 (SPEC §7.3, §9). Pluggable backend (V6, t6-e1):
//! the same public API runs on **SQLite** (default) or **Postgres**, selected by
//! DSN in [`Store::open`]. Queries are authored once in the SQLite `?n` style and
//! translated per-backend by the [`backend`]/[`dialect`] helpers (no `sqlx::Any`).

mod account_watch_lease;
pub mod analytics_secret;
pub mod authority_publication;
pub mod encryption;
pub mod focus_contacts;
pub mod header_envelope;
pub mod index_publication;
pub mod mail_data_publication;
/// t50hp-e30: message_state / message_keyword (0125), query builders and audit.
pub mod message_projection;
pub mod native_admission_snapshot;
pub mod primary_policy_snapshot;
mod publication_mutations;
mod settings_limited;
pub use account_watch_lease::{ACCOUNT_WATCH_LEASE_SECONDS, AccountWatchLease, AccountWatchState};
pub use header_envelope::{HEADER_ENVELOPE_VERSION, HeaderEnvelope};
pub mod encryption_report;
// 0073 (t39-e11 N8): AI provider profiles (sealed key) and local-endpoint egress grants.
pub mod assist_profiles;
pub mod auth_failures;
mod auth_logs;
pub mod branding;
pub mod config_backup_secret;
pub mod feature_subjects;
pub mod final_gate_snapshot;
mod hosting_connections;
pub mod identity_principal;
pub mod linked_accounts;
pub mod oidc_provider;
pub mod personal_delivery;
pub mod personal_identity;
pub mod personal_records;
pub mod provider_accounts;
pub mod request_protection;
pub mod request_protection_model;
pub mod sec_state;
mod security_center;
mod selection_export;
mod signin_challenges;
pub mod verdict_source;
pub use auth_logs::{AuthLogEvent, AuthLogLimits, AuthLogQuery, AuthSurface};
pub use hosting_connections::{HostingConnectionRow, HostingCredentialChange, HostingMutation};
pub mod audit_identity;
pub mod database_growth;
pub mod database_observability;
pub mod diag;
mod message_cache;
pub mod pg_settings_check;
pub mod pool_policy;
pub mod pool_telemetry;
pub mod sqlite_page_cache;
mod websocket_cookie_handoff;
pub use websocket_cookie_handoff::WebsocketPrimaryActor;
mod background_budget;
pub mod background_maintenance;
pub mod body_cache_expiry;
pub mod breach;
pub mod change_log_retention;
pub mod client_errors;
pub mod client_timing;
pub mod compliance;
pub mod cookies;
pub mod data_map;
pub mod database_maintenance;
pub mod diagnostics;
mod directory_display;
pub mod dsr;
pub mod erasure;
pub mod feature_governance;
pub mod feature_profiles;
pub mod folder_target;
pub mod groups;
pub mod jobs;
pub mod metrics_bucket;
pub mod personal_settings;
pub mod privacy;
pub mod rc_handles;
pub mod request_metrics;
pub mod retention_archive;
pub mod scim;
pub mod scrub;
pub mod signin_admission;
mod smtp_policy_cache;
pub mod usage;
pub mod user_directory;
pub mod user_lifecycle;
pub mod user_pim_retention;
pub mod user_retention;
pub use security_center::{
    AuthedSessionUnit, LinkedOrigin, RememberedDevice, SecuritySession, SessionDevice, SigninEvent,
};
mod admin_accounts;
mod admin_passkeys;
pub mod ephemeral;
pub use admin_passkeys::{AdminPasskey, AdminSessionFactor};
pub mod account_drafts;
pub mod contact_photos;
pub mod focused_senders;
pub mod folder_stats;
pub mod nextcloud_links;
pub mod nextcloud_pim;
pub mod package_tracking;
pub mod receipts;
mod ssh_tunnels;
pub use ssh_tunnels::{SshCredentialChange, SshTunnelDelete, SshTunnelMutation, SshTunnelRow};
mod domain_config;
pub use domain_config::{
    DomainAccount, DomainConfigRow, DomainMutation, DomainSigninState, SessionAuthority,
};
mod sieve_scripts;
mod upstream_outbox;
pub use sieve_scripts::{SieveReplaceResult, SieveScriptRow};
pub use upstream_outbox::{
    ClaimOutcome, ClaimedIntent, Confirmation, Confirmed,
    DEFAULT_BACKLOG_CAP as UPSTREAM_DEFAULT_BACKLOG_CAP, DraftDeleted, DraftIngested,
    FIELD_APPEND as UPSTREAM_FIELD_APPEND, FIELD_EXPUNGE_COPY as UPSTREAM_FIELD_EXPUNGE_COPY,
    FIELD_LOCATION as UPSTREAM_FIELD_LOCATION, FlagsWritten, IntentOrigin, IntentState,
    IntentTally, MAX_BACKLOG_CAP as UPSTREAM_MAX_BACKLOG_CAP,
    MIN_BACKLOG_CAP as UPSTREAM_MIN_BACKLOG_CAP, OutboxHead, OutboxIntent, OutboxWrite, Relocated,
    Reverted, SHADOW_GONE as UPSTREAM_SHADOW_GONE, ServerCoords, UpstreamNotice,
    flag_field as upstream_flag_field, flag_of_field as upstream_flag_of_field,
};
mod account_query;
mod cache;
pub use admin_accounts::{AdminAccountRow, AdminRoleGrant, AdminRoleRow, AdminSessionRow};
mod message_relations;
mod redact;
mod seal;
mod v2;
mod v3;
mod v4;
mod v5;
// V6 pluggable-backend seam (plan §1.1, §2.1). `Store` holds a `Backend` and
// dispatches every query through these helpers; the public `Store` API is
// unchanged so `mw-engine`/`mw-server` are untouched.
mod backend;
mod sqlite_live;
/// Queue of a write job in the SQLite group-commit writer (`MW_SQLITE_WRITER=group`).
pub use sqlite_live::sqlite_writer::{
    EscalationGuard, Lane as WriteLane, LaneRequest as WriteLaneRequest, WriteEscalation,
};
/// `MW_SQLITE_WRITER` (in-process SQLite write gate), for the startup check.
pub use sqlite_live::write_gate::{
    Mode as SqliteWriterMode, parse_mode as parse_sqlite_writer_mode,
};
mod generation_files;
mod sqlite_startup;
pub use generation_files::retirement::{
    RetainedDatabase, RetainedDatabaseReport, RetireDatabaseRequest, RetiredDatabase,
};
mod dialect;
pub mod generation_maintenance;
mod lifecycle_copy_guard;
mod migrate;
mod migrate_complete;
pub mod online_control;
pub mod online_copy;
pub mod online_maintenance;
// V6 (0007) additive repo methods (t6-e11 MOUNT). New `Store` methods + row
// structs over the 0007 tables, reusing the frozen dual-backend query layer;
// no existing query or public item is touched.
mod v6;
// V7 (0008) additive repo methods (t7-e9): the `passwd_config` table gap +
// password-change audit + coordinated credential re-seal.
mod v7;
// V7 (0008) admin-config persistence (t7-e14 MOUNT): directory/plugins/assist
// config rows + the content-free assist audit sink.
mod directory_admin;
mod v7_config;
pub use directory_admin::{DirectoryAdminRow, DirectoryAdminWrite, DirectoryPasswordChange};
// V8 (0009) SSO config + content-free login-audit persistence (t9-e0). New `Store`
// methods over the sso_config/sso_login_audit tables; sealed secret column.
mod sso;
// V9 (0010) deferred-tail persistence (t10-e0): UI-plugin registry + grants,
// masked-email aliases, OAuth DCR policy + DCR-client metadata. New `Store` methods
// over the 0010 tables; no secret columns (signature is public, tokens hashed).
mod v9_tail;
// 0011 (26.12 t12 conformance): per-account EWS credential binding (sealed) for the
// on-prem Exchange bridge. New `Store` methods over the 0011 `ews_account_cred`
// table; sealed secret column (zero-access posture). No existing item touched.
mod ews_cred;
// 0012 (26.15 t15): new-file upload store + pluggable at-rest storage backend. New
// `Store` methods over the 0012 `uploaded_blobs` table (metadata only) + the
// `UploadBackend` trait and its filesystem impl (sealed objects on disk, never in the
// DB). Backend construction (the upload dir) lives in `mw-server` and is injected via
// `Store::with_upload_backend`.
mod upload;
// 0013 (26.15 t15): persistent per-(plugin, account) plugin KV backing the
// `store:kv-scoped` capability (replaces the non-persistent HostKv stub). Sealed at
// rest, quota-bounded, isolated by (plugin_id, account_id) derived host-side. New
// `Store` methods over the 0013 `plugin_kv` table; no existing item touched.
mod plugin_kv;
// 0014 (26.15 t15): admin-managed third-party component load allowlist
// (admin-pins-digest-at-install). New `Store` methods over the 0014 `plugin_allowlist`
// table — the trust store behind `resolve_component`'s third-party path. A SEPARATE,
// admin-managed fallback the compiled-in first-party pin always takes precedence over;
// stores only the pinned identity + admin provenance, never component bytes.
mod plugin_allowlist;
// 0015 (26.16 t16): login second-factor persistence. New `Store` methods over the
// 0015 `totp_secrets`/`webauthn_credentials`/`recovery_codes`/`twofa_policy` tables —
// TOTP secret sealed at rest, WebAuthn COSE public key stored opaque, recovery codes
// argon2-hashed + single-use, admin require-2FA policy. e3 fills the verification-side
// callers; the module body here is functional CRUD.
mod twofa;
// 0016 (26.16 t16): remote-image display grants (4-grant model: single/all/per-sender/
// per-domain + soft revoke) backing the anonymizing image proxy. New `Store` methods
// over the 0016 `remote_image_grants` table; deny-by-default, no secret columns. e6
// fills the proxy callers.
mod image_grants;
// 0017 (26.16 t16): user preferences — signature templates + notification rules/quiet
// hours. New `Store` methods over the 0017 `signatures`/`notification_rules` tables.
// Saved searches (W13) reuse the FROZEN 0003 `saved_searches` table, not a new one.
// e15/e11 fill the endpoint callers.
mod user_prefs;
// 0018 (26.16 t16): cached bridge OAuth tokens (B1). New `Store` methods over the 0018
// `bridge_oauth_tokens` table; both tokens sealed at rest. e7 fills the OAuth-client
// callers.
mod bridge_tokens;
// 0022 (26.19 t19): per-message embedding vectors backing the OPT-IN semantic search
// re-rank (SPEC gap A8). New `Store` methods over the 0022 `message_embeddings` table;
// vectors sealed at rest, `dim`/`model` stored alongside so a reader can skip a row
// written under a different embedding model instead of corrupting the ordering. Unused
// (and unpopulated) unless a deployment configures an Assist embedding provider.
mod embeddings;
// 26.20 (t22-e0): batched `(account, type)` state-counter reads. `sessionState`
// folds 12 counters on every JMAP request; read one at a time that is 12
// sequential statements — ~2 ms on SQLite but 12 Postgres round trips, paid
// before any method runs. One statement per change log instead.
mod state_counters;
pub use state_counters::SessionStateCounters;
// 26.20 (t22-e12): operator-configured outbound egress proxy routes (0026). The
// deliberate, locally-resolved upstream proxy — as distinct from the ambient
// `HTTP_PROXY` that t22-e8 refuses everywhere. The password is sealed at rest and
// redacted from `Debug`.
mod egress_config;
mod entry_settings;
// 0032 (26.20 t29-e8): opt-in open tracking. Tokens kept as SHA-256 only, subject
// and recipients sealed, a recorded load is a timestamp and nothing else.
mod open_tracking;
// 0033 (26.20 t32-e10b, f01): the settings model C — global policy, scoped
// values, and the resolution chain that turns them into one effective value.
pub mod settings_policy;

pub(crate) use backend::{Backend, Row, q};

pub use bridge_tokens::BridgeOauthTokenRow;
pub use egress_config::{EgressAllowRow, EgressProxyRow};
pub use embeddings::{MAX_EMBEDDING_DIM, MessageEmbedding};
pub use ews_cred::EwsAccountCred;
pub use image_grants::RemoteImageGrantRow;
pub use open_tracking::{
    MAX_EVENTS_PER_TOKEN, OpenBind, OpenSummary, OpenTokenRow, OpenTrackingPolicySubject,
    OpenTrackingRetention, RETENTION_DAYS, UNBOUND_TTL_HOURS, open_token_hash,
};
pub use plugin_allowlist::{PluginAllowlistError, PluginAllowlistRow, new_allowlist_pin};
pub use plugin_kv::{PluginKvError, PluginKvLimits};
pub use sso::SsoConfigRow;
pub use twofa::{
    SessionMeta, TotpSecret, TwofaPolicyRow, WebauthnCredentialRow, WebauthnState, session_handle,
};
pub use upload::{
    FsUploadBackend, PartReader, PartSource, StreamedUpload, Upload, UploadBackend, UploadError,
    UploadReader,
};
pub use user_prefs::{NotificationRulesRow, SignatureRow};
pub use v6::{
    AdminUserRow, ApiKeyRow, AuditRow, CacheScopeRow, DomainRow, OAuthClientRow, OAuthTokenRow,
    QuotaRow, WebhookRow, ZeroAccessRow,
};
pub use v7::PasswdConfigRow;
pub use v7_config::{
    AssistConfigRow, BridgeAccountRow, DirectoryConfigRow, PluginGrantRow, PluginRow,
};
pub use v9_tail::{
    MaskedEmailRow, OAUTH_DCR_POLICY_ID, OAuthClientMetaRow, OAuthDcrPolicyRow, UiPluginGrantRow,
    UiPluginRow,
};

pub use cache::{
    Account, AccountKind, AccountMailboxSnapshot, IngestThread, Mailbox, MailboxUpsert, Message,
    MessageLocation, MessageMoveCoordinates, MessageUpsert, NewAccount, OwnedMailboxListMessage,
    OwnedMailboxListPage, OwnedMailboxPage,
};
pub use redact::Redacted;
pub use seal::{SealError, ServerKey};
pub use v2::{
    ChangeRow, IdentityRow, SavedSearchRow, SnoozeDue, StoredMeta, SubmissionRow, TagRow,
};
pub use v3::{
    AddressBookRow, CalendarRow, ContactGroupRow, ContactRow, EventInstanceRow, EventRow, NoteRow,
    NotebookRow, PimChangeRow, TaskRow,
};
pub use v4::{
    CryptoChangeRow, CryptoKeyRow, DlpAuditRow, KeyAssociationRow, SecurityVerdictRow,
    SenderControlRow, StoreKeyMaterialRow,
};
pub use v5::{NativeSessionRow, PushSubscriptionRow};

use std::str::FromStr;
use std::sync::Arc;
use std::time::Duration;

use chrono::Utc;
use sqlx::Connection as _;
use sqlx::postgres::PgPoolOptions;
use sqlx::sqlite::{
    SqliteConnectOptions, SqliteJournalMode, SqlitePool, SqlitePoolOptions, SqliteSynchronous,
};

#[derive(Debug, thiserror::Error)]
pub enum StoreError {
    #[error("change history has expired; refetch the current state")]
    ChangeHistoryExpired,
    #[error("message source changed while reading metadata; retry the read")]
    SourceChanged,
    #[error("database error: {0}")]
    Db(#[from] sqlx::Error),
    #[error("migration error: {0}")]
    Migrate(#[from] sqlx::migrate::MigrateError),
    #[error("seal error: {0}")]
    Seal(#[from] SealError),
    #[error("upload backend error: {0}")]
    Upload(#[from] upload::UploadError),
    /// Whole-database encryption: missing/wrong key, plaintext file under
    /// `db.encryption=required`, migration failure.
    #[error("{0}")]
    Encryption(#[from] encryption::EncryptionError),
    #[error("session not found")]
    NotFound,
    #[error("corrupt store data: {0}")]
    Corrupt(String),
    #[error("unsupported store DSN: {0}")]
    UnsupportedDsn(String),
    /// A caller-supplied value broke a store invariant (for example a nested identity variant).
    #[error("invalid request: {0}")]
    Invalid(&'static str),
}

/// Per-table row counts produced by [`Store::migrate_from_sqlite`] (powers the
/// `mailwoman migrate-store` count + content parity report, plan §2.1).
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct MigrationReport {
    /// `(table, rows_copied)` in copy order.
    pub tables: Vec<(String, u64)>,
}

impl MigrationReport {
    /// Total rows copied across all tables.
    pub fn total_rows(&self) -> u64 {
        self.tables.iter().map(|(_, n)| *n).sum()
    }
}

/// Plaintext upstream credentials, only ever held decrypted in memory.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Credentials {
    pub username: String,
    pub password: String,
}

#[derive(Debug, Clone)]
pub struct Session {
    pub id: String,
    pub account_id: String,
    pub username: String,
    pub jmap_url: String,
    pub api_url: String,
    pub credentials: Credentials,
}

/// The names on one session row, as [`Store::session_names_by_account`] reports
/// them.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SessionNames {
    /// The `username` column: the name the upstream reported for the session (or
    /// the asserted identity). Stored in the clear.
    pub username: String,
    /// The name the credentials were presented under, which is sealed together
    /// with the password. `None` for a row that does not open under this server
    /// key.
    pub login_name: Option<String>,
}

#[derive(Clone)]
pub struct Store {
    /// Stable across clones and independent of replaceable storage backends.
    cache_id: uuid::Uuid,
    background_database: Arc<background_budget::BackgroundDatabaseBudget>,
    backend: Backend,
    key: ServerKey,
    /// At-rest storage for sealed upload objects (0012). Defaults to a fail-closed
    /// backend; `mw-server` injects a real [`FsUploadBackend`] via
    /// [`Store::with_upload_backend`] at build time.
    uploads: Arc<dyn UploadBackend>,
}

impl Store {
    /// Identity of this store, stable across clones: lets a process-wide cache of
    /// store-derived values stay separate per store.
    pub fn instance_id(&self) -> uuid::Uuid {
        self.cache_id
    }

    /// Whether live maintenance must use bounded SQLite reclamation.
    pub fn uses_sqlite(&self) -> bool {
        matches!(self.backend, Backend::Sqlite(_))
    }

    /// Open a store, selecting the backend by DSN (plan §1.1):
    ///
    /// * `postgres://…` / `postgresql://…` → the Postgres backend
    ///   (`migrations_pg`, pure-Rust rustls TLS).
    /// * anything else — a bare filesystem path (the historical argument) or a
    ///   `sqlite:` URL — → the SQLite backend, **byte-identical** to prior
    ///   releases and the default.
    ///
    /// The SQLite connection is tuned for the engine's concurrent access pattern
    /// (many logins + the sync loop hammering the same file): WAL journalling lets
    /// a reader and the writer coexist, `busy_timeout` makes a contended writer
    /// wait rather than fail fast with "database is locked", and
    /// `synchronous=NORMAL` is the WAL-safe durability tier. The pool keeps
    /// several connections so reads don't queue behind the writer.
    pub async fn open(path: &str, key: ServerKey) -> Result<Self, StoreError> {
        if path.starts_with("postgres://") || path.starts_with("postgresql://") {
            return Self::open_postgres(path, key).await;
        }
        let cfg = encryption::global()?;
        Self::open_with_encryption(path, key, &cfg).await
    }

    /// [`Store::open`] for a SQLite path with an explicit encryption configuration
    /// instead of the process-wide one (tests, `mailwoman db` tooling).
    pub async fn open_with_encryption(
        path: &str,
        key: ServerKey,
        cfg: &encryption::EncryptionConfig,
    ) -> Result<Self, StoreError> {
        let url = if path.starts_with("sqlite:") {
            path.to_string()
        } else {
            format!("sqlite://{path}?mode=rwc")
        };
        // The logical path is stable across generation publication. Acquire one
        // cooperative process lease and resolve CURRENT before touching SQLite.
        let logical_file = encryption::sqlite_file_from_dsn(path);
        let opening = match &logical_file {
            Some(file) => Some(crate::sqlite_live::LiveSqlite::opening(file).await?),
            None => None,
        };
        let existing = opening.as_ref().and_then(|entry| entry.existing.clone());
        let mut existing_pin = match &existing {
            Some(live) => Some(live.pin().await),
            None => None,
        };
        if existing_pin
            .as_ref()
            .is_some_and(|pin| pin.pool().is_closed())
        {
            if opening
                .as_ref()
                .is_some_and(|entry| entry.files.conversion_active())
            {
                return Err(sqlx::Error::Protocol("Cannot reopen a closed SQLite manager while conversion ownership is retained; complete recovery or restart the process".into()).into());
            }
            existing_pin = None;
        }
        let db_file = if let Some(pin) = &existing_pin {
            Some(pin.active_options().get_filename().to_path_buf())
        } else if let Some(entry) = &opening {
            Some(entry.active_path()?)
        } else {
            logical_file
        };
        let mut opts = SqliteConnectOptions::from_str(&url)?
            .busy_timeout(Duration::from_secs(5))
            .synchronous(SqliteSynchronous::Normal)
            .pragma("recursive_triggers", "ON");
        if let Some(file) = &db_file {
            opts = opts.filename(file);
        }
        // PRAGMA key is the first configured statement on every pooled connection.
        encryption::init();
        let mut keyed = false;
        if let Some(file) = &db_file {
            let requested_key = if existing_pin.is_some() {
                // Never probe an active SQLite file with std::fs::File: closing
                // that descriptor can release this process's POSIX SQLite locks.
                // The live manager already knows whether this generation is keyed.
                let encrypted = existing.as_ref().expect("pinned manager").is_encrypted();
                use encryption::{EncryptionError as E, EncryptionMode as M};
                match (cfg.mode, encrypted, cfg.key.as_ref()) {
                    (M::Required, _, None) => return Err(E::KeyMissingButRequired.into()),
                    (M::Required, false, Some(_)) => {
                        return Err(E::PlaintextButRequired(file.display().to_string()).into());
                    }
                    (M::Off, true, _) => {
                        return Err(E::Config(
                            "an encrypted live database cannot be opened with encryption off"
                                .into(),
                        )
                        .into());
                    }
                    (M::Optional, true, None) => {
                        return Err(E::EncryptedNoKey(file.display().to_string()).into());
                    }
                    (_, true, key) => key,
                    _ => None,
                }
            } else {
                cfg.key_for_open(file)?
            };
            if let Some(key) = requested_key {
                opts = opts.pragma("key", encryption::key_pragma(key));
                keyed = true;
                if existing_pin.is_none()
                    && matches!(
                        encryption::probe_file(file)?,
                        encryption::FileState::Missing | encryption::FileState::Empty
                    )
                {
                    encryption::note_created(file, key);
                }
            }
        }
        if let Some(pin) = existing_pin {
            // A second Store may share the generation manager, but never bypass
            // the caller's SQLCipher key validation by borrowing an existing pool.
            let mut check = sqlx::SqliteConnection::connect_with(&opts)
                .await
                .map_err(|error| match &db_file {
                    Some(file) => {
                        StoreError::Encryption(encryption::classify_open_error(file, error, keyed))
                    }
                    None => StoreError::Db(error),
                })?;
            let checked = sqlx::query("SELECT schema_version FROM pragma_schema_version")
                .execute(&mut check)
                .await;
            let closed = check.close().await;
            checked?;
            closed?;
            drop(pin);
            return Self::finish_sqlite(existing.expect("pinned existing generation"), key).await;
        }
        if db_file.is_some() {
            // WAL persists in the file. Only the generation owner sets it;
            // pooled and validation connections inherit it on open.
            let recovery = opts.clone().journal_mode(SqliteJournalMode::Wal);
            sqlite_startup::prepare(&recovery)
                .await
                .map_err(|e| match &db_file {
                    Some(f) => StoreError::Encryption(encryption::classify_open_error(f, e, keyed)),
                    None => StoreError::Db(e),
                })?;
        }
        let pool = SqlitePoolOptions::new()
            .max_connections(5)
            .connect_with(opts)
            .await
            .map_err(|e| match &db_file {
                Some(f) => StoreError::Encryption(encryption::classify_open_error(f, e, keyed)),
                None => StoreError::Db(e),
            })?;
        Self::init_sqlite_with_opening(pool, key, opening.as_ref(), keyed).await
    }

    /// Open the Postgres backend at `dsn` (`postgres://…`) and migrate.
    pub async fn open_postgres(dsn: &str, key: ServerKey) -> Result<Self, StoreError> {
        // MW_DB_REQUIRE_TLS=1 refuses a DSN that does not force TLS.
        encryption_report::enforce_tls_policy(dsn)?;
        let pool = PgPoolOptions::new().max_connections(5).connect(dsn).await?;
        let mut store = Self {
            backend: Backend::Postgres(pool),
            key,
            cache_id: uuid::Uuid::new_v4(),
            background_database: Default::default(),
            uploads: upload::fail_closed_backend(),
        };
        sqlx::migrate!("./migrations_pg")
            .run(store.pg_pool())
            .await?;
        // 0019 (26.17): seal any pre-existing plaintext Note metadata at rest.
        let sealed = store.seal_note_metadata_backfill().await?;
        // 26.18 (R2): if the backfill just blanked plaintext in place, reclaim the
        // dead tuples it left behind. Best-effort — a VACUUM failure must never brick
        // store-open (residue stays until `mailwoman maintenance vacuum`).
        store.reclaim_after_note_backfill(sealed).await;
        if let Err(error) = store.backfill_directory_access_identities().await {
            eprintln!(
                "[mw-store] directory holds will use the legacy lookup where needed: {error}"
            );
        }
        // Populate durable verified feature targets once at startup. A bounded
        // legacy backfill must never make sign-in or the store unavailable.
        if let Err(error) = store.backfill_feature_subjects().await {
            eprintln!(
                "[mw-store] feature profile targets incomplete until fresh verified sign-in: {error}"
            );
        }
        store.configure_pool_at_startup().await?;
        store.warn_on_postgres_settings().await;
        Ok(store)
    }

    /// Close every pooled connection (SQLite checkpoints and removes its WAL).
    /// Needed before the database file is moved, re-keyed or backed up offline.
    pub async fn close(&self) {
        match &self.backend {
            Backend::Sqlite(p) => p.close().await,
            Backend::Postgres(p) => p.close().await,
        }
    }

    /// Shutdown step for `MW_SQLITE_WRITER=group`: wait until the SQLite
    /// group-commit writer has answered every job submitted so far, at most
    /// until `deadline`. New jobs are still admitted (the last flushes of the
    /// shutdown sequence use it). `true` without a writer (PostgreSQL, `gate`,
    /// `off`).
    pub async fn drain_sqlite_writer(&self, deadline: tokio::time::Instant) -> bool {
        match &self.backend {
            Backend::Sqlite(live) => live.drain_writer(deadline).await,
            Backend::Postgres(_) => true,
        }
    }

    /// Open an in-memory SQLite store (tests).
    pub async fn open_in_memory(key: ServerKey) -> Result<Self, StoreError> {
        let pool = SqlitePoolOptions::new()
            .max_connections(1)
            .connect_with(
                SqliteConnectOptions::from_str("sqlite::memory:")?
                    .pragma("recursive_triggers", "ON"),
            )
            .await?;
        Self::init_sqlite(pool, key).await
    }

    async fn init_sqlite(pool: SqlitePool, key: ServerKey) -> Result<Self, StoreError> {
        Self::init_sqlite_with_opening(pool, key, None, false).await
    }
    async fn init_sqlite_with_opening(
        pool: SqlitePool,
        key: ServerKey,
        opening: Option<&crate::sqlite_live::Opening>,
        encrypted: bool,
    ) -> Result<Self, StoreError> {
        // Only new databases: existing NONE-mode databases need an explicit offline rebuild.
        let mut initial = pool.acquire().await?;
        let tables: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'",
        )
        .fetch_one(&mut *initial)
        .await?;
        if tables == 0 {
            sqlx::query("PRAGMA auto_vacuum=INCREMENTAL")
                .execute(&mut *initial)
                .await?;
            // WAL initializes a database header before any table is created, so
            // SQLite needs this tiny EMPTY-database rebuild to install pointer maps.
            sqlx::query("VACUUM").execute(&mut *initial).await?;
        }
        drop(initial);
        if opening.is_some() {
            eprintln!("[mw-store] SQLite startup: normal pool ready; checking schema migrations");
        }
        sqlx::migrate!("./migrations").run(&pool).await?;
        if opening.is_some() {
            eprintln!("[mw-store] SQLite startup: schema ready; initializing metadata");
        }
        let live = match opening {
            Some(entry) => entry.register(pool, encrypted),
            None => crate::sqlite_live::LiveSqlite::unmanaged(pool),
        };
        let mut store = Self::finish_sqlite(live, key).await?;
        if opening.is_some() {
            store.configure_pool_at_startup().await?;
        }
        if opening.is_some() {
            eprintln!("[mw-store] SQLite startup: metadata and connection pool ready");
        }
        Ok(store)
    }
    async fn finish_sqlite(
        live: crate::sqlite_live::LiveSqlite,
        key: ServerKey,
    ) -> Result<Self, StoreError> {
        let store = Self {
            backend: Backend::Sqlite(live),
            key,
            cache_id: uuid::Uuid::new_v4(),
            background_database: Default::default(),
            uploads: upload::fail_closed_backend(),
        };
        // 0019 (26.17): seal any pre-existing plaintext Note metadata at rest.
        let sealed = store.seal_note_metadata_backfill().await?;
        // 26.18 (R2): reclaim residue best-effort when the backfill sealed rows (see
        // `open_postgres`). Covers a direct 26.16→26.18 upgrade where the backfill runs
        // fresh; deployed 26.17 DBs already backfilled (0 rows here) → operator CLI.
        store.reclaim_after_note_backfill(sealed).await;
        if let Err(error) = store.backfill_directory_access_identities().await {
            eprintln!(
                "[mw-store] directory holds will use the legacy lookup where needed: {error}"
            );
        }
        // Populate durable verified feature targets once at startup. A bounded
        // legacy backfill must never make sign-in or the store unavailable.
        if let Err(error) = store.backfill_feature_subjects().await {
            eprintln!(
                "[mw-store] feature profile targets incomplete until fresh verified sign-in: {error}"
            );
        }
        Ok(store)
    }

    /// Best-effort reclaim after the Note-metadata backfill (R2). Runs the dialect-aware
    /// [`Store::reclaim_note_metadata_residue`] only when `sealed > 0` (nothing was
    /// blanked this run → no new residue → skip the whole-DB rewrite), logging and
    /// continuing on error so a VACUUM failure can never fail store-open.
    async fn reclaim_after_note_backfill(&self, sealed: usize) {
        if sealed == 0 {
            return;
        }
        if let Err(e) = self.reclaim_note_metadata_residue().await {
            eprintln!(
                "mw-store: reclaim (VACUUM) after sealing {sealed} note row(s) failed: {e}; \
                 prior plaintext may persist in free pages until `mailwoman maintenance vacuum`"
            );
        }
    }

    /// Inject the at-rest upload storage backend (0012). `mw-server` calls this at
    /// build time with the deployment-configured [`FsUploadBackend`]; a store that
    /// never has one injected is fail-closed on every upload operation.
    pub fn with_upload_backend(mut self, backend: Arc<dyn UploadBackend>) -> Self {
        self.uploads = backend;
        self
    }

    /// The active backend (used by in-crate tests that assert through the shared
    /// query helpers). Repo methods reach the field directly.
    #[cfg(test)]
    pub(crate) fn backend(&self) -> &Backend {
        &self.backend
    }

    /// Reclaim the on-disk residue left after [`Store::seal_note_metadata_backfill`]
    /// blanked the plaintext Note-metadata columns in place (R2): SQLite `VACUUM`
    /// rewrites the whole database file, dropping the freed pages that still held the
    /// old plaintext; Postgres `VACUUM notes` reclaims the `notes` table's dead tuples.
    ///
    /// Deliberately a **plain** `VACUUM`, never `VACUUM FULL` — a plain Postgres VACUUM
    /// takes only a `SHARE UPDATE EXCLUSIVE` lock (concurrent reads/writes continue),
    /// whereas `VACUUM FULL` rewrites the table under an `ACCESS EXCLUSIVE` lock. VACUUM
    /// cannot run inside a transaction, so this executes on the pool in autocommit via
    /// the simple-query protocol (no prepared statement, no wrapping `BEGIN`).
    ///
    /// Callers at store-open run this best-effort (a VACUUM error is logged, never fatal);
    /// the `mailwoman maintenance vacuum` CLI runs it unconditionally as the operator
    /// remedy for residue predating this build.
    pub async fn reclaim_note_metadata_residue(&self) -> Result<(), StoreError> {
        use sqlx::Executor as _;
        match &self.backend {
            // SQLite VACUUM is whole-database (it cannot target a single table).
            Backend::Sqlite(pool) => {
                pool.full_vacuum().await?;
            }
            // Plain (non-FULL) VACUUM of just the notes table — the only table whose
            // in-place blanking left dead tuples to reclaim.
            Backend::Postgres(pool) => {
                pool.execute("VACUUM notes").await?;
            }
        }
        Ok(())
    }

    fn pg_pool(&self) -> &sqlx::PgPool {
        match &self.backend {
            Backend::Postgres(p) => p,
            _ => unreachable!("pg_pool on a non-Postgres backend"),
        }
    }

    pub async fn create_session(
        &self,
        account_id: &str,
        username: &str,
        jmap_url: &str,
        api_url: &str,
        creds: &Credentials,
    ) -> Result<String, StoreError> {
        let id = seal::random_token();
        let sealed = self.key.seal(&encode_creds(creds))?;
        let now = Utc::now().to_rfc3339();
        q(
            "INSERT INTO sessions (id, account_id, username, jmap_url, api_url, sealed_creds, created_at, last_seen, activity_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7, ?7)",
        )
        .bind(&id)
        .bind(account_id)
        .bind(username)
        .bind(jmap_url)
        .bind(api_url)
        .bind(sealed)
        .bind(now)
        .execute(&self.backend)
        .await?;
        Ok(id)
    }

    pub async fn get_session(&self, id: &str) -> Result<Session, StoreError> {
        let row = q(
            "SELECT id, account_id, username, jmap_url, api_url, sealed_creds FROM sessions WHERE id = ?1",
        )
        .bind(id)
        .fetch_optional(&self.backend)
        .await?
        .ok_or(StoreError::NotFound)?;

        let creds = decode_creds(&self.key.open(&row.get_blob("sealed_creds"))?)?;
        Ok(Session {
            id: row.get_string("id"),
            account_id: row.get_string("account_id"),
            username: row.get_string("username"),
            jmap_url: row.get_string("jmap_url"),
            api_url: row.get_string("api_url"),
            credentials: creds,
        })
    }

    /// External cookie/native credentials cannot name private linked sessions.
    /// Keep this predicate in the original row read, without adding a second
    /// policy/marker query to every ordinary request when linking is disabled.
    pub async fn get_primary_session(&self, id: &str) -> Result<Session, StoreError> {
        self.get_primary_session_with_activity(id)
            .await
            .map(|(session, _)| session)
    }

    /// Same authoritative primary-session read and credential fences, with a
    /// fresh telemetry timestamp from that SAME row. This is not an auth cache.
    /// Unreadable/null last_seen is returned as None: telemetry must retain its
    /// original UPDATE path instead of changing authentication behavior.
    pub async fn get_primary_session_with_activity(
        &self,
        id: &str,
    ) -> Result<(Session, Option<String>), StoreError> {
        let row=q("SELECT id,account_id,username,jmap_url,api_url,sealed_creds,last_seen FROM sessions WHERE id=?1 AND linked_internal=0")
            .bind(id).fetch_optional(&self.backend).await?.ok_or(StoreError::NotFound)?;
        let session = Session {
            id: row.get_string("id"),
            account_id: row.get_string("account_id"),
            username: row.get_string("username"),
            jmap_url: row.get_string("jmap_url"),
            api_url: row.get_string("api_url"),
            credentials: decode_creds(&self.key.open(&row.get_blob("sealed_creds"))?)?,
        };
        Ok((session, row.try_get_opt_string("last_seen").ok().flatten()))
    }

    pub async fn touch_session(&self, id: &str) -> Result<(), StoreError> {
        q("UPDATE sessions SET last_seen = ?2 WHERE id = ?1")
            .bind(id)
            .bind(Utc::now().to_rfc3339())
            .execute(&self.backend)
            .await?;
        Ok(())
    }

    pub async fn delete_session(&self, id: &str) -> Result<(), StoreError> {
        let deleted = q("DELETE FROM sessions WHERE id = ?1")
            .bind(id)
            .execute(&self.backend)
            .await?;
        // t121-p1-e1 (A-1): a committed revocation expedites the guard-snapshot
        // mirror. Only when a row went: a request carrying an unknown session
        // id (anyone can send one) must not keep reuse off (t34-e9 S3).
        if deleted > 0 {
            crate::authority_publication::mirror::expedite_store(self);
        }
        Ok(())
    }

    /// The sessions of an account, most-recently-seen first (V7 §2.7, folded V6
    /// follow-up (a)). Lets **proxy-mode headless scoped-key REST reads** resolve a
    /// session by `account_id` when there is no cookie (a scoped `mwk_…` Bearer key
    /// authorizes, but the data path needs the account's sealed upstream creds).
    /// Backed by the additive `idx_sessions_account` index (0008); no schema change
    /// to 0001. Sealed credentials open under the same `ServerKey` as
    /// [`get_session`](Self::get_session).
    ///
    /// A row that does not open under this key is left out: it is not a session
    /// (see [`session_names_by_account`](Self::session_names_by_account), "A row
    /// that does not open"), and its credentials are what every caller of this
    /// wants. One such row therefore does not hide the account's other sessions;
    /// until t30 it failed the whole listing. A database error is still an error.
    pub async fn sessions_by_account(&self, account_id: &str) -> Result<Vec<Session>, StoreError> {
        let rows = q(
            "SELECT id, account_id, username, jmap_url, api_url, sealed_creds
             FROM sessions WHERE account_id = ?1 ORDER BY last_seen DESC",
        )
        .bind(account_id)
        .fetch_all(&self.backend)
        .await?;

        Ok(rows
            .iter()
            .filter_map(|row| {
                Some(Session {
                    credentials: self.open_session_creds(&row.get_blob("sealed_creds"))?,
                    id: row.get_string("id"),
                    account_id: row.get_string("account_id"),
                    username: row.get_string("username"),
                    jmap_url: row.get_string("jmap_url"),
                    api_url: row.get_string("api_url"),
                })
            })
            .collect())
    }

    /// The names on every session row of an account, most-recently-seen first,
    /// for a reader that needs the names and not the credentials (the account
    /// gate in `mw-server`).
    ///
    /// # A row that does not open
    ///
    /// A session row whose credentials do not open under this server key was
    /// sealed under another key (the server was started with a different
    /// `MW_SERVER_KEY`, or with none and generated one, or shares its database
    /// with a server that holds another key), or its sealed bytes are damaged. It
    /// can never authenticate again — [`get_session`](Self::get_session) fails for
    /// it, so its cookie is refused — which makes it not a session. It stays in
    /// the table until the account's sessions are deleted
    /// ([`delete_sessions_for_account`](Self::delete_sessions_for_account),
    /// [`delete_sessions_for_username`](Self::delete_sessions_for_username)).
    ///
    /// Such a row is reported here like any other: its
    /// [`username`](SessionNames::username) is stored in the clear, and its
    /// [`login_name`](SessionNames::login_name) is `None`. It is not an error. A
    /// database error is.
    pub async fn session_names_by_account(
        &self,
        account_id: &str,
    ) -> Result<Vec<SessionNames>, StoreError> {
        let rows = q("SELECT username, sealed_creds
             FROM sessions WHERE account_id = ?1 ORDER BY last_seen DESC")
        .bind(account_id)
        .fetch_all(&self.backend)
        .await?;

        Ok(rows
            .iter()
            .map(|row| SessionNames {
                username: row.get_string("username"),
                login_name: self
                    .open_session_creds(&row.get_blob("sealed_creds"))
                    .map(|c| c.username),
            })
            .collect())
    }

    /// The credentials sealed in a session row, or `None` for a row that does
    /// not open under this key (see
    /// [`session_names_by_account`](Self::session_names_by_account)).
    pub(crate) fn open_session_creds(&self, sealed: &[u8]) -> Option<Credentials> {
        let bytes = self.key.open(sealed).ok()?;
        decode_creds(&bytes).ok()
    }

    pub async fn set_setting(&self, key: &str, value: &str) -> Result<(), StoreError> {
        q("INSERT INTO settings (key, value) VALUES (?1, ?2)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value")
        .bind(key)
        .bind(value)
        .execute(&self.backend)
        .await?;
        Ok(())
    }

    pub async fn get_setting(&self, key: &str) -> Result<Option<String>, StoreError> {
        let row = q("SELECT value FROM settings WHERE key = ?1")
            .bind(key)
            .fetch_optional(&self.backend)
            .await?;
        Ok(row.map(|r| r.get_string("value")))
    }

    /// Fresh exact-key reads, without policy memoization or name folding.
    /// Bounded chunks avoid an unbounded SQL parameter/document allocation.
    /// Callers retain responsibility for precedence and parse order.
    pub async fn get_settings_exact(
        &self,
        keys: &[String],
    ) -> Result<std::collections::HashMap<String, String>, StoreError> {
        let sql = match self.backend.dialect() {
            backend::Dialect::Sqlite => {
                "SELECT key,value FROM settings WHERE key IN (SELECT value FROM json_each(?1))"
            }
            backend::Dialect::Postgres => {
                "SELECT key,value FROM settings WHERE key IN (SELECT value FROM json_array_elements_text(?1::json))"
            }
        };
        let mut found = std::collections::HashMap::new();
        for chunk in keys.chunks(256) {
            let encoded = serde_json::to_string(chunk).map_err(|error| {
                StoreError::Corrupt(format!("setting keys could not serialize: {error}"))
            })?;
            for row in q(sql).bind(encoded).fetch_all(&self.backend).await? {
                found.insert(row.get_string("key"), row.get_string("value"));
            }
        }
        Ok(found)
    }

    /// Every setting whose key, lowercased, starts with `prefix` (give it in
    /// lower case), as `(key, value)` pairs in key order. `%`, `_` and `\` in
    /// `prefix` match only themselves.
    pub async fn settings_with_prefix(
        &self,
        prefix: &str,
    ) -> Result<Vec<(String, String)>, StoreError> {
        let like = format!(
            "{}%",
            prefix
                .replace('\\', "\\\\")
                .replace('%', "\\%")
                .replace('_', "\\_")
        );
        let rows =
            q("SELECT key, value FROM settings WHERE lower(key) LIKE ?1 ESCAPE '\\' ORDER BY key")
                .bind(like.as_str())
                .fetch_all(&self.backend)
                .await?;
        Ok(rows
            .into_iter()
            .map(|r| (r.get_string("key"), r.get_string("value")))
            .collect())
    }
}

fn encode_creds(c: &Credentials) -> Vec<u8> {
    serde_json::to_vec(&(&c.username, &c.password)).expect("credential encode")
}

fn decode_creds(bytes: &[u8]) -> Result<Credentials, StoreError> {
    let (username, password): (String, String) =
        serde_json::from_slice(bytes).map_err(|_| StoreError::NotFound)?;
    Ok(Credentials { username, password })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn creds() -> Credentials {
        Credentials {
            username: "test@example.org".into(),
            password: "s3cr3t".into(),
        }
    }

    #[tokio::test]
    async fn session_crud_round_trip() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let id = store
            .create_session(
                "a1",
                "test@example.org",
                "http://mock/jmap",
                "http://mock/jmap",
                &creds(),
            )
            .await
            .unwrap();

        let got = store.get_session(&id).await.unwrap();
        assert_eq!(got.account_id, "a1");
        assert_eq!(got.credentials, creds());

        store.touch_session(&id).await.unwrap();
        store.delete_session(&id).await.unwrap();
        assert!(matches!(
            store.get_session(&id).await,
            Err(StoreError::NotFound)
        ));
    }

    #[tokio::test]
    async fn sessions_by_account_returns_all_for_account() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        store
            .create_session("a1", "u1", "http://mock", "http://mock", &creds())
            .await
            .unwrap();
        store
            .create_session("a1", "u1", "http://mock", "http://mock", &creds())
            .await
            .unwrap();
        store
            .create_session("a2", "u2", "http://mock", "http://mock", &creds())
            .await
            .unwrap();

        let a1 = store.sessions_by_account("a1").await.unwrap();
        assert_eq!(a1.len(), 2);
        assert!(a1.iter().all(|s| s.account_id == "a1"));
        // Sealed creds open under the same key.
        assert_eq!(a1[0].credentials, creds());
        assert_eq!(store.sessions_by_account("a2").await.unwrap().len(), 1);
        assert!(store.sessions_by_account("nope").await.unwrap().is_empty());
    }

    #[tokio::test]
    async fn credentials_are_encrypted_at_rest() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let id = store
            .create_session("a1", "u", "http://mock", "http://mock", &creds())
            .await
            .unwrap();
        // Read the raw blob and ensure the password is not present in plaintext.
        let sealed = q("SELECT sealed_creds FROM sessions WHERE id = ?1")
            .bind(&id)
            .fetch_one(store.backend())
            .await
            .unwrap()
            .get_blob("sealed_creds");
        assert!(!sealed.windows(6).any(|w| w == b"s3cr3t"));
    }

    #[tokio::test]
    async fn wrong_key_cannot_open() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let id = store
            .create_session("a1", "u", "http://mock", "http://mock", &creds())
            .await
            .unwrap();
        // Swap in a different key and confirm open fails.
        let other = Store {
            backend: store.backend().clone(),
            key: ServerKey::generate(),
            cache_id: uuid::Uuid::new_v4(),
            background_database: Default::default(),
            uploads: store.uploads.clone(),
        };
        assert!(other.get_session(&id).await.is_err());
    }

    /// A second handle on `store`'s database that holds another key: what a
    /// server started with a different `MW_SERVER_KEY` sees.
    fn rekeyed(store: &Store) -> Store {
        Store {
            backend: store.backend().clone(),
            key: ServerKey::generate(),
            cache_id: uuid::Uuid::new_v4(),
            background_database: Default::default(),
            uploads: store.uploads.clone(),
        }
    }

    fn named(login: &str) -> Credentials {
        Credentials {
            username: login.into(),
            password: "p".into(),
        }
    }

    /// The names reader reports every row of the account. A row sealed under
    /// another key has its clear name and no login name; it is not an error.
    #[tokio::test]
    async fn session_names_report_a_row_that_does_not_open() {
        let old = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let new = rekeyed(&old);
        let sealed_old = old
            .create_session(
                "a1",
                "amy@example.org",
                "http://u",
                "http://u",
                &named("Amy"),
            )
            .await
            .unwrap();
        new.create_session(
            "a1",
            "amy@example.org",
            "http://u",
            "http://u",
            &named("amy2"),
        )
        .await
        .unwrap();
        new.create_session("a2", "bo@example.org", "http://u", "http://u", &named("bo"))
            .await
            .unwrap();
        // The premise: the first row is there and does not open under the new key.
        assert!(old.get_session(&sealed_old).await.is_ok());
        assert!(matches!(
            new.get_session(&sealed_old).await,
            Err(StoreError::Seal(_))
        ));

        let mut names = new.session_names_by_account("a1").await.unwrap();
        names.sort_by(|a, b| a.login_name.cmp(&b.login_name));
        assert_eq!(
            names,
            vec![
                SessionNames {
                    username: "amy@example.org".into(),
                    login_name: None,
                },
                SessionNames {
                    username: "amy@example.org".into(),
                    login_name: Some("amy2".into()),
                },
            ]
        );
        // Under the key the first row was sealed with, it is the other way round.
        let mut names = old.session_names_by_account("a1").await.unwrap();
        names.sort_by(|a, b| a.login_name.cmp(&b.login_name));
        assert_eq!(names[0].login_name, None);
        assert_eq!(names[1].login_name.as_deref(), Some("Amy"));
        assert!(
            new.session_names_by_account("nope")
                .await
                .unwrap()
                .is_empty()
        );
    }

    /// The listing with credentials holds the sessions that open. A row sealed
    /// under another key is left out and does not fail it, and the re-seal after
    /// a password change covers the rows that open.
    #[tokio::test]
    async fn sessions_by_account_leaves_out_a_row_that_does_not_open() {
        let old = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let new = rekeyed(&old);
        let sealed_old = old
            .create_session(
                "a1",
                "amy@example.org",
                "http://u",
                "http://u",
                &named("Amy"),
            )
            .await
            .unwrap();
        let sealed_new = new
            .create_session(
                "a1",
                "amy@example.org",
                "http://u",
                "http://u",
                &named("amy2"),
            )
            .await
            .unwrap();
        assert!(new.get_session(&sealed_old).await.is_err(), "the premise");

        let sessions = new.sessions_by_account("a1").await.unwrap();
        assert_eq!(sessions.len(), 1);
        assert_eq!(sessions[0].id, sealed_new);
        assert_eq!(sessions[0].credentials, named("amy2"));
        // Under the other key it is the other row.
        let sessions = old.sessions_by_account("a1").await.unwrap();
        assert_eq!(sessions.len(), 1);
        assert_eq!(sessions[0].id, sealed_old);

        assert_eq!(
            new.reseal_account_credentials("a1", "next").await.unwrap(),
            1,
            "the one row that opens is re-sealed"
        );
        assert_eq!(
            new.get_session(&sealed_new)
                .await
                .unwrap()
                .credentials
                .password,
            "next"
        );
        assert_eq!(
            old.get_session(&sealed_old).await.unwrap().credentials,
            named("Amy"),
            "the row sealed under the other key is left as it was"
        );
        // The row is still in the table, and still goes with the account's sessions.
        assert_eq!(new.session_names_by_account("a1").await.unwrap().len(), 2);
        assert_eq!(new.delete_sessions_for_account("a1").await.unwrap(), 2);
    }

    /// A database error is an error from the session readers, not an empty
    /// list: the account gate refuses on it.
    #[tokio::test]
    async fn session_readers_report_a_database_error() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        store
            .create_session("a1", "u", "http://u", "http://u", &creds())
            .await
            .unwrap();
        q("DROP TABLE sessions")
            .execute(store.backend())
            .await
            .unwrap();
        assert!(matches!(
            store.session_names_by_account("a1").await,
            Err(StoreError::Db(_))
        ));
        assert!(matches!(
            store.sessions_by_account("a1").await,
            Err(StoreError::Db(_))
        ));
    }

    #[tokio::test]
    async fn concurrent_writes_do_not_lock() {
        // Regression for the engine's "database is locked" stalls: a file-backed
        // pool under many concurrent writers must serialize (busy_timeout + WAL)
        // rather than error. In-memory can't exercise this — it needs a real file.
        // Each task drives its own account so the per-(account,type) change
        // counter never collides; the contention is across tasks/connections.
        let unique = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let path = std::env::temp_dir().join(format!("mw-store-lock-{unique}.sqlite"));
        let path_str = path.to_string_lossy().to_string();
        let store = Store::open(&path_str, ServerKey::generate()).await.unwrap();

        let mut handles = Vec::new();
        for i in 0..16 {
            let s = store.clone();
            handles.push(tokio::spawn(async move {
                let account_id = s
                    .create_account(
                        &crate::NewAccount {
                            kind: crate::AccountKind::Imap,
                            host: "h",
                            port: 993,
                            tls: "implicit",
                            username: &format!("u{i}"),
                            sync_policy_json: "{}",
                        },
                        &Credentials {
                            username: format!("u{i}"),
                            password: "p".into(),
                        },
                    )
                    .await
                    .expect("account create under contention must not lock");
                for j in 0..25 {
                    s.set_setting(&format!("k{i}-{j}"), "v")
                        .await
                        .expect("setting write under contention must not lock");
                    // A transactional writer (the change log) is the real hot path.
                    s.record_change(&account_id, "Email", &format!("e{i}-{j}"), "created")
                        .await
                        .expect("transactional write under contention must not lock");
                }
                account_id
            }));
        }
        for h in handles {
            let account_id = h.await.unwrap();
            // Each account saw exactly its 25 serial change rows.
            assert_eq!(store.current_state(&account_id, "Email").await.unwrap(), 25);
        }

        drop(store);
        let _ = std::fs::remove_file(&path);
        let _ = std::fs::remove_file(format!("{path_str}-wal"));
        let _ = std::fs::remove_file(format!("{path_str}-shm"));
    }

    #[tokio::test]
    async fn read_then_write_transactions_do_not_lock() {
        // t33-e11: a sign-in registers its directory identity in a transaction
        // that reads (`SELECT … FROM mail_user`) before it writes. Opened as a
        // deferred transaction, its read snapshot cannot be upgraded once another
        // connection has committed, and SQLite answers SQLITE_BUSY_SNAPSHOT
        // ("database is locked", 517) at once, without waiting out busy_timeout.
        // An engine-mode login hits exactly that while the first sync of the
        // account writes messages. Every transaction must take the write lock at
        // BEGIN so a contended one waits instead of failing.
        let unique = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let path = std::env::temp_dir().join(format!("mw-store-rtw-{unique}.sqlite"));
        let path_str = path.to_string_lossy().to_string();
        let store = Store::open(&path_str, ServerKey::generate()).await.unwrap();

        let mut handles = Vec::new();
        for i in 0..8 {
            // Sign-ins: read-then-write transactions.
            let s = store.clone();
            handles.push(tokio::spawn(async move {
                for j in 0..20 {
                    let account = format!("acct-{i}");
                    let address = format!("user{i}@example.test");
                    let local = format!("user{i}");
                    let registered = s
                        .register_successful_signin(crate::user_directory::SuccessfulSignin {
                            account_id: &account,
                            address: &address,
                            domain: "example.test",
                            local_part: &local,
                            mode: "engine",
                            now: j,
                        })
                        .await
                        .expect("a sign-in registration under write contention must not lock");
                    assert!(registered);
                }
            }));
            // Other writers committing in between (the sync loop's role).
            let s = store.clone();
            handles.push(tokio::spawn(async move {
                for j in 0..40 {
                    s.set_setting(&format!("w{i}-{j}"), "v")
                        .await
                        .expect("a plain write under contention must not lock");
                }
            }));
        }
        for h in handles {
            h.await.unwrap();
        }

        drop(store);
        let _ = std::fs::remove_file(&path);
        let _ = std::fs::remove_file(format!("{path_str}-wal"));
        let _ = std::fs::remove_file(format!("{path_str}-shm"));
    }

    #[tokio::test]
    async fn settings_get_set() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        assert_eq!(store.get_setting("theme").await.unwrap(), None);
        store.set_setting("theme", "grove-dark").await.unwrap();
        store.set_setting("theme", "grove-light").await.unwrap();
        assert_eq!(
            store.get_setting("theme").await.unwrap().as_deref(),
            Some("grove-light")
        );
    }

    #[tokio::test]
    async fn settings_exact_batch_is_fresh_case_sensitive_and_bounded() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let keys = (0..257)
            .map(|index| format!("exact-{index}"))
            .collect::<Vec<_>>();
        store.set_setting(&keys[0], "nul\0value").await.unwrap();
        store.set_setting(&keys[256], "last").await.unwrap();
        store
            .set_setting("EXACT-0", "different case")
            .await
            .unwrap();
        let (found, reads) =
            crate::pool_telemetry::measure_queries(store.get_settings_exact(&keys)).await;
        let found = found.unwrap();
        assert_eq!(found.len(), 2);
        assert_eq!(found[&keys[0]], "nul\0value");
        assert_eq!(reads.read.calls, 2);
        store.set_setting(&keys[0], "fresh").await.unwrap();
        assert_eq!(
            store.get_settings_exact(&keys[..1]).await.unwrap()[&keys[0]],
            "fresh"
        );
        let (empty, reads) =
            crate::pool_telemetry::measure_queries(store.get_settings_exact(&[])).await;
        assert!(empty.unwrap().is_empty());
        assert_eq!(reads.read.calls, 0);
        store.close().await;
        assert!(store.get_settings_exact(&keys[..1]).await.is_err());
    }

    #[tokio::test]
    async fn settings_exact_batch_postgres() {
        let Ok(url) = std::env::var("MW_TEST_PG") else {
            eprintln!("SKIP: MW_TEST_PG absent");
            return;
        };
        let store = Store::open(&url, ServerKey::generate()).await.unwrap();
        let prefix = format!("exact-fixture-{}", uuid::Uuid::new_v4());
        let keys = (0..257)
            .map(|index| format!("{prefix}-{index}"))
            .collect::<Vec<_>>();
        store
            .set_setting(&keys[0], "quote \" and Unicode é")
            .await
            .unwrap();
        store.set_setting(&keys[256], "last").await.unwrap();
        let (found, reads) =
            crate::pool_telemetry::measure_queries(store.get_settings_exact(&keys)).await;
        let found = found.unwrap();
        assert_eq!(found.len(), 2);
        assert_eq!(found[&keys[0]], "quote \" and Unicode é");
        assert_eq!(reads.read.calls, 2);
        store.set_setting(&keys[0], "fresh").await.unwrap();
        assert_eq!(
            store.get_settings_exact(&keys[..1]).await.unwrap()[&keys[0]],
            "fresh"
        );
        q("DELETE FROM settings WHERE key IN (SELECT value FROM json_array_elements_text(?1::json))")
            .bind(serde_json::to_string(&keys).unwrap()).execute(&store.backend).await.unwrap();
        store.close().await;
    }
}

#[cfg(test)]
mod sqlite_pager_invalidation_tests;

#[cfg(test)]
mod operation_benchmark;
