//! Mailwoman CLI: `mailwoman serve` runs the HTTP(S) server; `mailwoman fonts
//! pull` self-hosts Google Fonts; `mailwoman healthcheck` probes a running
//! instance (used by the Docker HEALTHCHECK).

use std::path::PathBuf;
use std::sync::Arc;
use std::time::Duration;

mod db_cmd;

use axum::serve::Listener as _;
use clap::{ArgAction, Parser, Subcommand};

use mw_server::fonts::{self, GoogleFonts, PullOptions};
use mw_server::tls::proxy_protocol::{self, ProxyAcceptor};
use mw_server::{
    AppConfig, HardeningConfig, ReloadableResolver, SecurityConfig, ServerMode, TlsConfig,
    TlsListener, build_app,
};

#[derive(Parser)]
#[command(name = "mailwoman", version, about = "Mailwoman server")]
struct Cli {
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    /// Run the HTTP(S) server.
    Serve(ServeArgs),
    /// Download and self-host fonts.
    Fonts(FontsArgs),
    /// Probe `/healthz` on a running server; exit 0 if healthy, 1 otherwise.
    Healthcheck(HealthArgs),
    // ── V6 subcommand STUBS (plan §3 e0). Parse-only; each prints "not yet
    // implemented" and is filled by its owning Batch-B executor. ──
    /// Copy a SQLite store into a Postgres backend (V6 §4.2). STUB — filled by e1.
    MigrateStore(MigrateStoreArgs),
    /// Admin panel CLI: manage domains/users/quotas/policy/observability (V6
    /// §19). STUB — the `mailwoman admin <noun> <verb>` tree is filled by e5.
    Admin(AdminArgs),
    /// Run the MCP server over stdio, proxying to a configured server (V6 §20.3).
    /// STUB — filled by e4.
    McpStdio(McpStdioArgs),
    // ── V7 subcommand STUBS (plan §3 e0). Parse-only; each prints "not yet
    // implemented" and is filled by its owning Batch-B/C executor. ──
    /// Manage WASM engine plugins (V7 §22). STUB — filled by e14.
    Plugin(PluginArgs),
    /// Change an account password via a configured backend (V7 §18.3). STUB —
    /// filled by e14 (over the `mw-passwd` backends).
    Password(PasswordArgs),
    /// One-shot store maintenance (t14 26.14): `maintenance rethread <account>`
    /// runs the idempotent JWZ historical backfill. Explicit, never automatic.
    Maintenance(MaintenanceArgs),
    /// Print deployment posture: the cache scope matrix (SPEC §15.6) and the render
    /// kernel-jail posture (SPEC §7.5). Read-only; wires `mw_cache::posture()` +
    /// `mw_sandbox::probe()`. Reports the degraded mode plainly on non-Linux (t16 S4).
    Doctor(DoctorArgs),
    /// Whole-database encryption at rest for the SQLite store: status, encrypt, rekey,
    /// decrypt, verify, backup, restore, rollback. See docs/admin/encryption.md.
    Db(db_cmd::DbArgs),
    /// Erasure tooling: backup with a tombstone watermark, restore with erasure
    /// replay, tombstone hand-over and log scrubbing. See docs/admin/erasure-coverage.md.
    Erasure(mw_server::erasure_cmd::ErasureArgs),
}

/// `mailwoman doctor` (t16 26.16, plan §Wave-C e4 S4): diagnostics only. Reports the
/// effective cache posture and the render sandbox posture, then exits.
#[derive(Parser)]
struct DoctorArgs {
    /// SQLite/Postgres DSN (env: MW_DB_PATH). Best-effort — the store fall-through is
    /// reported as unattached if it cannot be opened.
    #[arg(long, env = "MW_DB_PATH", default_value = "mailwoman.db")]
    db_path: String,
    /// Hex-encoded 32-byte server key (env: MW_SERVER_KEY).
    #[arg(long, env = "MW_SERVER_KEY")]
    server_key: Option<String>,
}

/// `mailwoman maintenance <verb>` (t14 26.14, plan §Wave-B E-mount): admin/operator
/// one-shot store maintenance over the constructed engine.
#[derive(Parser)]
struct MaintenanceArgs {
    /// SQLite/Postgres DSN (env: MW_DB_PATH).
    #[arg(long, env = "MW_DB_PATH", default_value = "mailwoman.db")]
    db_path: String,
    /// Hex-encoded 32-byte server key (env: MW_SERVER_KEY).
    #[arg(long, env = "MW_SERVER_KEY")]
    server_key: Option<String>,
    #[command(subcommand)]
    command: MaintenanceCommand,
}

#[derive(Subcommand)]
enum MaintenanceCommand {
    /// Re-thread all stored mail for an account with the full JWZ set algorithm.
    /// Idempotent: re-running converges (`reassigned=0`). Re-keys thread ids, so
    /// it is explicit and operator-driven — there is no automatic trigger.
    Rethread {
        /// The account id whose stored mail to re-thread.
        account: String,
    },
    /// Reclaim unreferenced uploaded blobs older than a TTL (default 24h): deletes
    /// both the metadata row and the sealed backend object. Explicit one-shot, never
    /// automatic. Wire the same `MW_UPLOAD_DIR` the server uses so the on-disk object
    /// is removed alongside the row.
    GcUploads {
        /// Reclaim uploads older than this many hours (by `created_at`). Default 24.
        #[arg(long, default_value_t = 24)]
        older_than_hours: i64,
    },
    /// Reclaim the at-rest residue left by the 26.17 Note-metadata seal backfill
    /// (R2): the backfill blanked the plaintext title/tags/color/pinned columns in
    /// place, so the prior bytes persist in SQLite free pages / WAL (or Postgres dead
    /// tuples) until a VACUUM. Runs a plain `VACUUM` (SQLite whole-DB; Postgres
    /// `VACUUM notes` — never `VACUUM FULL`). Unconditional: the store-open auto-path
    /// only fires when the backfill sealed rows this run, so a deployment already
    /// running 26.17 (backfill long since done) needs this operator-driven run to
    /// clear its residue. Explicit one-shot, safe to re-run.
    Vacuum,
}

/// `mailwoman plugin <list|approve>` (V7 §22): backed by the 0008 `plugins`
/// registry tables via `mw_server::v7_mount` (t7-e14).
#[derive(Parser)]
struct PluginArgs {
    /// SQLite/Postgres DSN (env: MW_DB_PATH).
    #[arg(long, env = "MW_DB_PATH", default_value = "mailwoman.db")]
    db_path: String,
    /// Hex-encoded 32-byte server key (env: MW_SERVER_KEY).
    #[arg(long, env = "MW_SERVER_KEY")]
    server_key: Option<String>,
    #[command(subcommand)]
    command: PluginCommand,
}

#[derive(Subcommand)]
enum PluginCommand {
    /// List registered plugins (id / version / approved / enabled).
    List,
    /// Admin-approve a plugin by id.
    Approve {
        /// The plugin id to approve.
        id: String,
    },
}

/// `mailwoman password` (V7 §18.3): drives a `mw-passwd` backend (selected by
/// `MW_PASSWD_BACKEND`) + re-seals sealed upstream credentials on success (t7-e14).
#[derive(Parser)]
struct PasswordArgs {
    /// Account id whose password to change (env: MW_ACCOUNT_ID).
    #[arg(long, env = "MW_ACCOUNT_ID")]
    account_id: Option<String>,
    /// SQLite/Postgres DSN (env: MW_DB_PATH).
    #[arg(long, env = "MW_DB_PATH", default_value = "mailwoman.db")]
    db_path: String,
    /// Hex-encoded 32-byte server key (env: MW_SERVER_KEY).
    #[arg(long, env = "MW_SERVER_KEY")]
    server_key: Option<String>,
    /// Current password (env: MW_OLD_PASSWORD).
    #[arg(long, env = "MW_OLD_PASSWORD")]
    old_password: Option<String>,
    /// New password (env: MW_NEW_PASSWORD).
    #[arg(long, env = "MW_NEW_PASSWORD")]
    new_password: Option<String>,
}

/// `mailwoman migrate-store` (V6 §4.2). STUB: e1 implements
/// `Store::migrate_from_sqlite`, copying rows with count + content parity.
#[derive(Parser)]
struct MigrateStoreArgs {
    /// Source SQLite DSN/path (env: MW_MIGRATE_FROM).
    #[arg(long, env = "MW_MIGRATE_FROM")]
    from: Option<String>,
    /// Destination Postgres DSN (MW_MIGRATE_TO, otherwise MW_DB_PATH).
    #[arg(long, env = "MW_MIGRATE_TO")]
    to: Option<String>,
    /// Preserve every application table, including deployment configuration and grants.
    #[arg(long)]
    complete: bool,
    /// Upgrade the source schema first; use only with an offline working copy.
    #[arg(long, requires = "complete")]
    upgrade_source: bool,
}

/// `mailwoman admin …` (V6 §19). The full `mw_admin` noun/verb tree, backed by the
/// 0007 store tables via `mw_server::build_admin`.
#[derive(Parser)]
struct AdminArgs {
    /// SQLite/Postgres DSN (env: MW_DB_PATH).
    #[arg(long, env = "MW_DB_PATH", default_value = "mailwoman.db")]
    db_path: String,
    /// Hex-encoded 32-byte server key (env: MW_SERVER_KEY).
    #[arg(long, env = "MW_SERVER_KEY")]
    server_key: Option<String>,
    #[command(subcommand)]
    command: mw_admin::cli::AdminCommand,
}

async fn admin_accounts_cmd(
    store: mw_store::Store,
    verb: mw_admin::cli::AdminAccountVerb,
) -> anyhow::Result<()> {
    use mw_admin::cli::AdminAccountVerb as Verb;
    use mw_store::{AdminAccountRow, AdminRoleGrant};
    let builtins: Vec<_> = mw_server::capabilities::BUILTIN_ROLES
        .iter()
        .map(|r| (r.id, r.name))
        .collect();
    store.ensure_builtin_admin_roles(&builtins).await?;
    let now = chrono::Utc::now().timestamp();
    let action = match &verb {
        Verb::List => "admin-list",
        Verb::Create { .. } => "admin-created",
        Verb::ResetPassword { .. } => "admin-password-reset",
        Verb::Disable { .. } => "admin-disabled",
        Verb::GrantRole { .. } => "admin-roles-changed",
    };

    if matches!(verb, Verb::List) {
        for a in store.list_admin_accounts().await? {
            println!(
                "{}\t{}\t{}",
                a.username,
                a.display_name,
                if a.disabled { "disabled" } else { "enabled" }
            );
        }
        return Ok(());
    }
    let username = match &verb {
        Verb::Create { username, .. }
        | Verb::ResetPassword { username }
        | Verb::Disable { username }
        | Verb::GrantRole { username, .. } => username.trim().to_ascii_lowercase(),
        Verb::List => unreachable!(),
    };
    anyhow::ensure!(
        !username.is_empty()
            && username.len() <= 64
            && username
                .bytes()
                .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b"._@-".contains(&b)),
        "invalid username"
    );
    let account = store.get_admin_account_by_username(&username).await?;
    let password_hash = if matches!(verb, Verb::Create { .. } | Verb::ResetPassword { .. }) {
        use std::io::Read;
        let mut password = String::new();
        std::io::stdin().take(1026).read_to_string(&mut password)?;
        let password = password.trim_end_matches(['\r', '\n']);
        anyhow::ensure!(
            password.chars().count() >= 12 && password.len() <= 1024,
            "password must be 12 to 1024 characters; supply it on standard input"
        );
        Some(mw_admin::password::hash_password(
            password,
            &mw_admin::SecurityPolicy::default(),
        )?)
    } else {
        None
    };
    match verb {
        Verb::Create { display_name, .. } => {
            anyhow::ensure!(account.is_none(), "username already exists");
            let row = AdminAccountRow {
                id: uuid::Uuid::new_v4().to_string(),
                username: username.clone(),
                display_name: display_name.unwrap_or_else(|| username.clone()),
                password_hash,
                disabled: false,
                source: "db".into(),
                created_at: now,
                updated_at: now,
                last_login_at: None,
            };
            store
                .insert_admin_account_with_roles(&row, &[], false)
                .await?;
        }
        Verb::ResetPassword { .. } => {
            let a = account.ok_or_else(|| anyhow::anyhow!("admin not found"))?;
            store
                .set_admin_password(
                    &a.id,
                    password_hash.as_deref().expect("password requested"),
                    now,
                )
                .await?;
            store.delete_admin_sessions_of(&username).await?;
        }
        Verb::Disable { .. } => {
            let a = account.ok_or_else(|| anyhow::anyhow!("admin not found"))?;
            anyhow::ensure!(
                store
                    .change_admin_account_guarded(
                        &a.id,
                        Some(&a.display_name),
                        true,
                        None,
                        false,
                        now
                    )
                    .await?,
                "lastSuperAdmin: grant another enabled admin Super admin first"
            );
        }
        Verb::GrantRole { role, domain, .. } => {
            let a = account.ok_or_else(|| anyhow::anyhow!("admin not found"))?;
            anyhow::ensure!(
                store.get_admin_role(&role).await?.is_some(),
                "role not found"
            );
            let mut grants = store.admin_account_roles(&a.id).await?;
            grants.retain(|g| g.role_id != role);
            grants.push(AdminRoleGrant {
                role_id: role,
                domains: if domain.is_empty() {
                    None
                } else {
                    Some(domain.into_iter().map(|d| d.to_ascii_lowercase()).collect())
                },
            });
            anyhow::ensure!(
                store
                    .change_admin_account_guarded(&a.id, None, false, Some(&grants), false, now)
                    .await?,
                "lastSuperAdmin"
            );
        }
        Verb::List => unreachable!(),
    }
    store
        .append_admin_audit(
            &mw_store::AuditRow {
                id: uuid::Uuid::new_v4().to_string(),
                ts: chrono::Utc::now().to_rfc3339(),
                actor: "cli".into(),
                actor_kind: "admin".into(),
                action: action.into(),
                target: Some(format!("admin:{username}")),
                detail_json: "{}".into(),
                ip: None,
            },
            Some("local-console"),
            Some("admins.manage"),
            None,
            None,
        )
        .await?;
    println!("Updated admin {username}");
    Ok(())
}

/// `mailwoman mcp-stdio` (V6 §20.3): proxy stdin/stdout JSON-RPC to a configured
/// remote `/mcp` endpoint.
#[derive(Parser)]
struct McpStdioArgs {
    /// Upstream MCP server URL to proxy to (env: MW_MCP_SERVER).
    #[arg(long, env = "MW_MCP_SERVER")]
    server: Option<String>,
    /// Bearer token (API key / OAuth token) presented to the remote (env: MW_MCP_TOKEN).
    #[arg(long, env = "MW_MCP_TOKEN")]
    token: Option<String>,
}

#[derive(Parser)]
struct ServeArgs {
    /// Bind address (env: MW_BIND).
    #[arg(long, env = "MW_BIND", default_value = "0.0.0.0:8080")]
    bind: String,
    /// SQLite database path (env: MW_DB_PATH).
    #[arg(long, env = "MW_DB_PATH", default_value = "mailwoman.db")]
    db_path: String,
    /// Hex-encoded 32-byte server key (env: MW_SERVER_KEY). Persisted locally if unset.
    #[arg(long, env = "MW_SERVER_KEY")]
    server_key: Option<String>,
    /// Serve static assets from disk instead of the embedded set (env: MW_WEB_DIR).
    #[arg(long, env = "MW_WEB_DIR")]
    web_dir: Option<PathBuf>,
    /// Mark the session cookie `Secure` (enable behind TLS) (env: MW_COOKIE_SECURE).
    #[arg(long, env = "MW_COOKIE_SECURE", default_value_t = false)]
    cookie_secure: bool,
    /// Upstream mode: `proxy` (JMAP, default) or `engine` (IMAP/POP3) (env: MW_MODE).
    #[arg(long, env = "MW_MODE", default_value = "proxy")]
    mode: String,

    // ---- TLS (plan §1.10) ----
    /// Acquire/renew certs via ACME (Let's Encrypt) for these domains; repeat or
    /// comma-separate (env: MW_ACME). Enables HTTPS on `--bind`.
    #[arg(long = "acme", env = "MW_ACME", value_delimiter = ',')]
    acme: Vec<String>,
    /// ACME contact email (env: MW_ACME_CONTACT).
    #[arg(long, env = "MW_ACME_CONTACT")]
    acme_contact: Option<String>,
    /// ACME account/cert cache directory (env: MW_ACME_CACHE).
    #[arg(long, env = "MW_ACME_CACHE", default_value = "acme-cache")]
    acme_cache: PathBuf,
    /// Use the Let's Encrypt *staging* directory (avoids rate limits) (env: MW_ACME_STAGING).
    #[arg(long, env = "MW_ACME_STAGING", default_value_t = false)]
    acme_staging: bool,
    /// External TLS certificate chain (PEM); hot-reloads on SIGHUP (env: MW_TLS_CERT).
    #[arg(long, env = "MW_TLS_CERT")]
    tls_cert: Option<PathBuf>,
    /// External TLS private key (PEM) (env: MW_TLS_KEY).
    #[arg(long, env = "MW_TLS_KEY")]
    tls_key: Option<PathBuf>,
    /// Also serve HTTP/3 over UDP when serving HTTPS directly (env: MW_HTTP3).
    #[arg(long, env = "MW_HTTP3", default_value_t = true, action = ArgAction::Set)]
    http3: bool,

    // ---- Hardening (plan §7.4) ----
    /// Emit COEP `require-corp` (crossOriginIsolated) (env: MW_COEP).
    #[arg(long, env = "MW_COEP", default_value_t = true)]
    coep: bool,
    /// Enforce the double-submit CSRF token (requires the SPA to send it) (env: MW_CSRF_STRICT).
    #[arg(long, env = "MW_CSRF_STRICT", default_value_t = false)]
    csrf_strict: bool,
    /// Idle session timeout in seconds (env: MW_SESSION_IDLE_SECS).
    #[arg(long, env = "MW_SESSION_IDLE_SECS", default_value_t = mw_server::HardeningConfig::default().idle_timeout.as_secs())]
    session_idle_secs: u64,
    /// Absolute session lifetime in seconds; 0 keeps rolling sessions (env: MW_SESSION_ABSOLUTE_SECS).
    #[arg(long, env = "MW_SESSION_ABSOLUTE_SECS", default_value_t = 0)]
    session_absolute_secs: u64,
}

#[derive(Parser)]
struct FontsArgs {
    #[command(subcommand)]
    command: FontsCommand,
}

#[derive(Subcommand)]
enum FontsCommand {
    /// Download Google Fonts families, keep their per-unicode-range subsets, and
    /// write self-hostable woff2 + a rewritten stylesheet (`font-src 'self'`).
    Pull(FontsPullArgs),
}

#[derive(Parser)]
struct FontsPullArgs {
    /// Google Fonts family specs, e.g. `Inter:wght@400;700` `Fraunces:ital@1`.
    #[arg(required = true)]
    families: Vec<String>,
    /// Output directory (served from origin under `font-src 'self'`).
    #[arg(long, default_value = "fonts")]
    out: PathBuf,
    /// Restrict to these characters (Google `text=` subsetting).
    #[arg(long)]
    text: Option<String>,
    /// Origin-relative `url()` prefix written into the stylesheet.
    #[arg(long = "url-prefix", default_value = "/fonts")]
    url_prefix: String,
    /// Filename of the rewritten stylesheet written into `--out`.
    #[arg(long = "css-name", default_value = "fonts.css")]
    css_name: String,
}

#[derive(Parser)]
struct HealthArgs {
    /// Full health URL to probe. Defaults to http://<MW_BIND>/healthz.
    #[arg(long)]
    url: Option<String>,
}

/// The runtime is built here instead of by `#[tokio::main]` so that its worker
/// count is the bounded `MW_RUNTIME_WORKER_THREADS` knob (default: the CPUs the
/// process may use; see `mw_server::runtime_workers`). An invalid value refuses
/// start-up before anything else runs.
fn main() -> std::process::ExitCode {
    mw_server::tls::install_crypto_provider();
    let plan = match mw_server::runtime_workers::from_env() {
        Ok(plan) => plan,
        Err(error) => {
            eprintln!("Mailwoman refused to start: {error}.");
            return std::process::ExitCode::FAILURE;
        }
    };
    match mw_server::runtime_workers::build(&plan) {
        Ok(runtime) => runtime.block_on(async_main(plan)),
        Err(error) => {
            eprintln!("Mailwoman could not start its runtime: {error}.");
            std::process::ExitCode::FAILURE
        }
    }
}

async fn async_main(runtime: mw_server::runtime_workers::Plan) -> std::process::ExitCode {
    use tracing_subscriber::prelude::*;

    if mw_server::observability::log_files::start_output_worker().is_err() {
        eprintln!("Mailwoman could not start its log output worker.");
        return std::process::ExitCode::FAILURE;
    }

    // Start with a disabled tracing bridge. Once build_app opens the store, its
    // persisted telemetry configuration creates the SDK and binds the real tracer.
    // CLI health checks and administrative commands never start exporters.
    let obs = mw_server::observability::ObservabilityConfig::from_env();
    let (otlp_layer, otlp_reload) = tracing_subscriber::reload::Layer::new(
        None::<
            tracing_opentelemetry::OpenTelemetryLayer<
                tracing_subscriber::Registry,
                opentelemetry_sdk::trace::SdkTracer,
            >,
        >,
    );
    mw_server::observability::install_tracer_bridge(move |tracer| {
        otlp_reload
            .reload(Some(tracing_opentelemetry::layer().with_tracer(tracer)))
            .map_err(|error| error.to_string())
    });
    // The filter is reloadable so `logging.level` and `logging.componentLevels`
    // can change it once the store is open; the start-up directives come back when
    // those settings return to their defaults.
    let initial_directives = std::env::var("RUST_LOG")
        .ok()
        .filter(|v| !v.trim().is_empty())
        .unwrap_or_else(|| obs.log_directives.clone());
    let (level_layer, level_handle) =
        mw_server::observability::subsystem_reload_layer(&initial_directives);
    mw_server::observability::log_files::install_level_handle(level_handle, &initial_directives);
    tracing_subscriber::registry()
        // Export only our fixed, non-personal request spans. Existing diagnostic
        // tracing events are for local logs, not implicit remote collection.
        .with(
            otlp_layer.with_filter(tracing_subscriber::filter::filter_fn(|metadata| {
                metadata.name() == "mailwoman.http.request"
            })),
        )
        .with(level_layer)
        // Redacted stdout, plus the rotating file when `logging.file.enabled`.
        .with(
            tracing_subscriber::fmt::layer()
                .with_writer(mw_server::observability::log_files::LogWriter),
        )
        .with(mw_server::application_logs::CaptureLayer::default())
        .init();

    let cli = Cli::parse();
    let was_serving = matches!(&cli.command, Command::Serve(_));
    if was_serving {
        tracing::info!(
            workers = runtime.workers,
            source = runtime.source.label(),
            available_cpus = runtime.available_cpus,
            "tokio runtime worker threads"
        );
    }
    let result = match cli.command {
        Command::Serve(args) => run(serve(args).await),
        Command::Fonts(args) => run(fonts_cmd(args).await),
        Command::Healthcheck(args) => healthcheck(args).await,
        Command::MigrateStore(args) => run(migrate_store(args).await),
        Command::Admin(args) => run(admin_cmd(args).await),
        Command::McpStdio(args) => run(mcp_stdio_cmd(args).await),
        Command::Plugin(args) => run(plugin_cmd(args).await),
        Command::Password(args) => run(password_cmd(args).await),
        Command::Maintenance(args) => run(maintenance_cmd(args).await),
        Command::Doctor(args) => run(doctor_cmd(args).await),
        Command::Db(args) => run(db_cmd::run(args).await),
        Command::Erasure(args) => run(mw_server::erasure_cmd::run(args).await),
    };
    // The inbound server has stopped accepting HTTP connections. Upgraded
    // sockets own detached actions, so drain those before storage/telemetry
    // flushing and retain the logging workers for an honest uncertain result.
    if !mw_server::shutdown_websocket_actions().await {
        tracing::warn!(
            "WebSocket actions did not drain within 2 seconds; dispatched actions may have an unknown outcome and must not be replayed automatically"
        );
    }
    if was_serving {
        // t34: accepted index publication jobs (journal mode) and queued
        // write-behind accounting, each within its budget, before the store
        // handles are released.
        mw_server::t34_modes::drain_for_shutdown().await;
        mw_server::flush_trust_tiers().await;
    }
    let _ = mw_server::flush_http_telemetry().await;
    mw_server::observability::shutdown_otlp();
    if !mw_server::observability::log_files::shutdown_output_worker().await {
        eprintln!(
            "Mailwoman log output did not drain within 2 seconds; {} output events may remain unwritten.",
            mw_server::observability::log_files::pending_output_events()
        );
    }
    result
}

/// Print the cache posture (SPEC §15.6) + render sandbox posture (SPEC §7.5) and
/// exit. The store is opened best-effort (diagnostics must still print when the DB is
/// unavailable); the sandbox posture is a non-mutating probe (it does NOT confine the
/// doctor process itself).
async fn doctor_cmd(args: DoctorArgs) -> anyhow::Result<()> {
    // Cache posture — mirror the server's cache wiring (spec-default matrix +
    // MW_REDIS_URL) so the printed posture matches what `serve` would use.
    let store = open_store(&args.db_path, args.server_key.as_deref())
        .await
        .ok();
    if store.is_none() {
        eprintln!(
            "doctor: could not open the store at {} — cache store fall-through shown as unattached",
            args.db_path
        );
    }
    let cache = mw_cache::Cache::connect(
        mw_cache::CacheConfig {
            matrix: mw_cache::ScopeMatrix::spec_defaults(),
            redis_url: std::env::var("MW_REDIS_URL").ok(),
            memory_capacity: 10_000,
        },
        store,
    )
    .await;
    print!("{}", mw_cache::render_posture(&cache.posture()));
    println!();

    // Render sandbox posture — what the render child's kernel jail applies here.
    print!("{}", mw_sandbox::render_posture(&mw_sandbox::probe()));
    Ok(())
}

/// `mailwoman maintenance rethread <account>` (t14 26.14, plan §Wave-B E-mount):
/// construct the engine over the store and run E5's idempotent one-shot JWZ
/// backfill for the account. The backfill reads the sealed store only (no live
/// backend connection), prints the summary, and is safe to re-run.
async fn maintenance_cmd(args: MaintenanceArgs) -> anyhow::Result<()> {
    let store = open_store(&args.db_path, args.server_key.as_deref()).await?;
    match args.command {
        MaintenanceCommand::Rethread { account } => {
            let engine = mw_engine::Engine::new(store);
            let summary = engine
                .rethread_account(&account)
                .await
                .map_err(|e| anyhow::anyhow!("rethread failed for {account}: {e}"))?;
            println!(
                "rethread {account}: accounts={} messages={} threads={} reassigned={}",
                summary.accounts, summary.messages, summary.threads, summary.reassigned
            );
        }
        MaintenanceCommand::GcUploads { older_than_hours } => {
            // Inject the same filesystem upload backend the server uses so the sweep
            // removes the on-disk sealed object alongside the metadata row. Unset
            // MW_UPLOAD_DIR → rows are still reclaimed, objects left for a later run.
            let store = match std::env::var_os("MW_UPLOAD_DIR").filter(|s| !s.is_empty()) {
                Some(dir) => store.with_upload_backend(std::sync::Arc::new(
                    mw_store::FsUploadBackend::new(std::path::PathBuf::from(dir)),
                )),
                None => store,
            };
            let reclaimed = store
                .sweep_uploads(chrono::Duration::hours(older_than_hours))
                .await
                .map_err(|e| anyhow::anyhow!("gc-uploads failed: {e}"))?;
            println!("gc-uploads: reclaimed {reclaimed} upload(s) older than {older_than_hours}h");
        }
        MaintenanceCommand::Vacuum => {
            store
                .reclaim_note_metadata_residue()
                .await
                .map_err(|e| anyhow::anyhow!("vacuum failed: {e}"))?;
            println!("vacuum: reclaimed Note-metadata at-rest residue");
        }
    }
    Ok(())
}

/// Open the store for a CLI command (shares the `serve` key so sealed columns
/// round-trip).
async fn open_store(db_path: &str, server_key: Option<&str>) -> anyhow::Result<mw_store::Store> {
    let key = mw_server::server_key::resolve(db_path, server_key)?;
    Ok(mw_store::Store::open(db_path, key).await?)
}

/// `mailwoman plugin <list|approve>` (plan §22, e14): over the 0008 registry.
async fn plugin_cmd(args: PluginArgs) -> anyhow::Result<()> {
    let store = open_store(&args.db_path, args.server_key.as_deref()).await?;
    match args.command {
        PluginCommand::List => {
            let rows = mw_server::v7_mount::cli_plugin_list(&store).await?;
            if rows.is_empty() {
                println!("no plugins registered");
            }
            for p in rows {
                println!(
                    "{}\t{}\tapproved={}\tenabled={}",
                    p.id,
                    p.version,
                    p.approved_by.is_some(),
                    p.enabled
                );
            }
        }
        PluginCommand::Approve { id } => {
            mw_server::v7_mount::cli_plugin_approve(&store, &id, "cli").await?;
            println!("approved plugin {id}");
        }
    }
    Ok(())
}

/// `mailwoman password` (plan §18.3, e14): change via the configured `mw-passwd`
/// backend + re-seal stored upstream credentials on success.
async fn password_cmd(args: PasswordArgs) -> anyhow::Result<()> {
    let account_id = args
        .account_id
        .ok_or_else(|| anyhow::anyhow!("--account-id (MW_ACCOUNT_ID) is required"))?;
    let old = args
        .old_password
        .ok_or_else(|| anyhow::anyhow!("--old-password (MW_OLD_PASSWORD) is required"))?;
    let new = args
        .new_password
        .ok_or_else(|| anyhow::anyhow!("--new-password (MW_NEW_PASSWORD) is required"))?;
    let store = open_store(&args.db_path, args.server_key.as_deref()).await?;
    let backend = mw_server::v7_mount::build_passwd_backend(&store);
    mw_server::v7_mount::cli_password_change(&store, backend.as_ref(), &account_id, &old, &new)
        .await
}

/// `mailwoman migrate-store` (plan §4.2, e1): copy a SQLite store into a Postgres
/// backend. Source and destination MUST share the same `ServerKey` (sealed columns
/// round-trip); the key comes from `MW_SERVER_KEY`.
async fn migrate_store(args: MigrateStoreArgs) -> anyhow::Result<()> {
    let from = args
        .from
        .ok_or_else(|| anyhow::anyhow!("--from (MW_MIGRATE_FROM) is required"))?;
    let to = args
        .to
        .or_else(|| std::env::var("MW_DB_PATH").ok())
        .ok_or_else(|| anyhow::anyhow!("--to (MW_MIGRATE_TO) is required"))?;
    let hex = std::env::var("MW_SERVER_KEY")
        .ok()
        .filter(|s| !s.is_empty())
        .ok_or_else(|| anyhow::anyhow!("MW_SERVER_KEY must be set (src + dst share the key)"))?;
    let key = mw_store::ServerKey::from_hex(&hex)
        .map_err(|_| anyhow::anyhow!("MW_SERVER_KEY is not valid hex"))?;
    if !to.starts_with("postgres://") && !to.starts_with("postgresql://") {
        anyhow::bail!("The migration destination must be PostgreSQL");
    }
    if args.upgrade_source {
        let source = mw_store::Store::open(&from, key.clone()).await?;
        drop(source);
    }
    let dst = mw_store::Store::open(&to, key).await?;
    let report = if args.complete {
        dst.migrate_complete_from_sqlite(&from).await?
    } else {
        dst.migrate_from_sqlite(&from).await?
    };
    println!(
        "migrated {} rows across {} tables; destination committed",
        report.total_rows(),
        report.tables.len()
    );
    Ok(())
}

/// `mailwoman admin <noun> <verb>` (plan §19, e5): drive the admin domain logic +
/// audit log against the 0007 store tables.
async fn admin_cmd(args: AdminArgs) -> anyhow::Result<()> {
    if let mw_admin::cli::AdminCommand::Domains { verb } = args.command {
        let store = open_store(&args.db_path, args.server_key.as_deref()).await?;
        println!("{}", mw_server::domain_cli::run(&store, verb).await?);
        return Ok(());
    }
    if let mw_admin::cli::AdminCommand::ConsolePath { verb } = args.command {
        let store = open_store(&args.db_path, args.server_key.as_deref()).await?;
        println!("{}", mw_server::console_path::cli(&store, verb).await?);
        return Ok(());
    }
    if let mw_admin::cli::AdminCommand::Admins { verb } = args.command {
        let store = open_store(&args.db_path, args.server_key.as_deref()).await?;
        return admin_accounts_cmd(store, verb).await;
    }
    let admin = mw_server::build_admin(&args.db_path, args.server_key.as_deref()).await?;
    let out = mw_admin::cli::run(&admin, args.command, "cli").await?;
    println!("{out}");
    Ok(())
}

/// `mailwoman mcp-stdio` (plan §20.3, e4): the stdio JSON-RPC bridge to a remote
/// `/mcp` endpoint.
async fn mcp_stdio_cmd(args: McpStdioArgs) -> anyhow::Result<()> {
    let url = args
        .server
        .ok_or_else(|| anyhow::anyhow!("--server (MW_MCP_SERVER) is required"))?;
    mw_server::mcp::run_stdio(&url, args.token).await
}

/// Map a fallible command result to a process exit code.
fn run(result: anyhow::Result<()>) -> std::process::ExitCode {
    match result {
        Ok(()) => std::process::ExitCode::SUCCESS,
        Err(e) => {
            tracing::error!("fatal: {e:#}");
            std::process::ExitCode::FAILURE
        }
    }
}

async fn serve(args: ServeArgs) -> anyhow::Result<()> {
    // t76: no fallback console path here. Without MW_ADMIN_PATH or a stored path,
    // a new installation generates one and an upgraded one keeps /admin.
    mw_server::console_path::provision_on_first_start();
    let mode = match args.mode.as_str() {
        "engine" => ServerMode::Engine,
        _ => ServerMode::Proxy,
    };
    let hardening = HardeningConfig {
        coep: args.coep,
        csrf_strict: args.csrf_strict,
        idle_timeout: Duration::from_secs(args.session_idle_secs),
        absolute_timeout: Duration::from_secs(args.session_absolute_secs),
    };
    let config = AppConfig {
        db_path: args.db_path,
        server_key_hex: args.server_key,
        web_dir: args.web_dir,
        cookie_secure: args.cookie_secure,
        mode,
        hardening,
        security: SecurityConfig::from_env(),
    };
    mw_server::freeze_environment(); // t34: no env mutation after this point; one snapshot per process
    // t34: refuse invalid or unsupported mode combinations before the database
    // opens, and log the effective modes once.
    mw_server::t34_modes::validate_startup(&config.db_path, config.mode == ServerMode::Engine)
        .map_err(|e| anyhow::anyhow!("refusing to start: {e}"))?;
    mw_server::proxy_posture::validate_startup()
        .map_err(|e| anyhow::anyhow!("refusing to start: {e}"))?;
    mw_server::push::validate_startup().map_err(|e| anyhow::anyhow!("refusing to start: {e}"))?;
    let app = build_app(config).await?;
    // Keep the engine and protection runtime alive past the HTTP server so the
    // shutdown drain below can finish their queued work.
    mw_server::t34_modes::hold_for_shutdown();
    mw_server::t34_modes::validate_guard_snapshot_store()
        .await
        .map_err(|e| anyhow::anyhow!("refusing to start: {e}"))?;

    // Decide the transport: ACME > external cert > plaintext.
    let tls = if !args.acme.is_empty() {
        Some(TlsConfig::Acme {
            domains: args.acme.clone(),
            contact: args.acme_contact.clone(),
            cache_dir: args.acme_cache.clone(),
            staging: args.acme_staging,
        })
    } else if let (Some(cert), Some(key)) = (args.tls_cert.clone(), args.tls_key.clone()) {
        Some(TlsConfig::External { cert, key })
    } else {
        None
    };

    let mut http_limits = mw_server::inbound_http::HttpLimits::resolve().await?;
    if std::env::var_os("MW_HTTP_SHUTDOWN_TIMEOUT_MS").is_none()
        && let Some(grace) = mw_server::shutdown_grace()
    {
        http_limits.shutdown_timeout = grace;
    }
    match tls {
        None => {
            let tcp = tokio::net::TcpListener::bind(&args.bind).await?;
            tracing::info!("mailwoman listening on http://{}", tcp.local_addr()?);
            // The PROXY header, when one is expected, precedes everything else on
            // the connection, so `ProxyAcceptor` reads it at accept time and hands
            // axum the client address in place of the peer address. With
            // `MW_PROXY_PROTOCOL` unset it does nothing but forward.
            let listener = ProxyAcceptor::new(tcp, proxy_protocol::Config::from_env())?;
            mw_server::inbound_http::serve(listener, app, http_limits, shutdown_signal()).await?;
        }
        Some(tls_config) => {
            let (listener, resolver) = TlsListener::bind(&args.bind, &tls_config).await?;
            if let Some(resolver) = resolver {
                spawn_reload_on_sighup(resolver);
            }
            let addr = listener.local_addr()?;
            tracing::info!("mailwoman listening on https://{addr} (TLS)");
            if args.http3 {
                if let Some(config) = listener.http3_config() {
                    match mw_server::inbound_http::http3::bind(addr, config, &http_limits) {
                        Ok(endpoint) => {
                            tracing::info!("mailwoman listening for HTTP/3 on UDP {addr}");
                            return mw_server::inbound_http::serve_with_http3(
                                listener,
                                app,
                                http_limits,
                                endpoint,
                                shutdown_signal(),
                            )
                            .await
                            .map_err(Into::into);
                        }
                        Err(error) => {
                            tracing::warn!(%addr, %error, "HTTP/3 unavailable, continuing with TCP HTTPS");
                        }
                    }
                } else {
                    tracing::info!("native HTTP/3 disabled because TCP PROXY protocol is enabled");
                }
            }
            mw_server::inbound_http::serve(listener, app, http_limits, shutdown_signal()).await?;
        }
    }
    Ok(())
}

/// Reload the external TLS cert on SIGHUP (Unix). Windows has no SIGHUP; a
/// restart picks up a new cert there.
#[cfg(unix)]
fn spawn_reload_on_sighup(resolver: Arc<ReloadableResolver>) {
    tokio::spawn(async move {
        use tokio::signal::unix::{SignalKind, signal};
        let mut hup = match signal(SignalKind::hangup()) {
            Ok(s) => s,
            Err(e) => {
                tracing::warn!("SIGHUP handler unavailable: {e}");
                return;
            }
        };
        while hup.recv().await.is_some() {
            match resolver.reload() {
                Ok(()) => tracing::info!("reloaded TLS certificate on SIGHUP"),
                Err(e) => tracing::error!("TLS reload failed (keeping current cert): {e}"),
            }
        }
    });
}

#[cfg(not(unix))]
fn spawn_reload_on_sighup(_resolver: Arc<ReloadableResolver>) {
    tracing::info!(
        "external-cert hot-reload via signal is Unix-only; restart to reload on Windows"
    );
}

async fn fonts_cmd(args: FontsArgs) -> anyhow::Result<()> {
    match args.command {
        FontsCommand::Pull(a) => {
            let opts = PullOptions {
                families: a.families,
                text: a.text,
                out_dir: a.out,
                url_prefix: a.url_prefix,
                css_name: a.css_name,
            };
            let report = fonts::pull(&GoogleFonts::new(), &opts).await?;
            println!(
                "pulled {} font face(s) → {} (+{} woff2)",
                report.faces,
                report.css_path.display(),
                report.woff2.len()
            );
            Ok(())
        }
    }
}

async fn shutdown_signal() {
    mw_server::termination_signal().await;
    tracing::info!("shutdown signal received");
    // t35: realtime streams close first (WebSocket 1012 "service restart", end of
    // the SSE body). They own no work, and an open SSE body would otherwise hold
    // the HTTP graceful shutdown until its timeout.
    mw_server::push::begin_shutdown_all();
}

async fn healthcheck(args: HealthArgs) -> std::process::ExitCode {
    let url = args.url.unwrap_or_else(|| {
        let bind = std::env::var("MW_BIND").unwrap_or_else(|_| "0.0.0.0:8080".into());
        let host = bind.replace("0.0.0.0", "127.0.0.1");
        format!("http://{host}/healthz")
    });
    // `.no_proxy()`: the healthcheck targets our own bind address. An ambient
    // `HTTP_PROXY` in the container environment would send the probe to the proxy
    // instead, so a dead server could report healthy. See `mw_egress::harden_client`.
    let client = reqwest::Client::builder()
        .no_proxy()
        .build()
        .expect("reqwest client builds");
    let mut request = client.get(&url);
    if let Some(token) = std::env::var("MW_HEALTH_TOKEN")
        .ok()
        .filter(|t| !t.is_empty())
    {
        request = request.header("X-Health-Token", token);
    }
    match request.send().await {
        Ok(resp) if resp.status().is_success() => std::process::ExitCode::SUCCESS,
        Ok(resp) => {
            eprintln!("healthcheck: {url} -> {}", resp.status());
            std::process::ExitCode::FAILURE
        }
        Err(e) => {
            eprintln!("healthcheck: {url} -> {e}");
            std::process::ExitCode::FAILURE
        }
    }
}
