//! Engine mode (plan §3 e6, §1.4): the config switch that makes `mw-server`
//! answer `/jmap/session` + `/jmap/api` locally via `mw-engine` over a real
//! IMAP/POP3 account, instead of proxying to a JMAP upstream (the V0 default).
//!
//! Backend *construction* lives here rather than in `mw-engine`, because
//! `mw-imap`/`mw-pop3` depend on `mw-engine` for the frozen trait — so only this
//! crate, which depends on all three, can dial a server and hand the engine a
//! ready [`AccountRuntime`]. The web app `POST`s `{username, password}` to
//! `/api/login`; the server picks the `imap(s)://` / `pop3(s)://` server itself
//! (`upstream_resolve`, t32-h9) and hands it to [`engine_login`].

use std::collections::{HashMap, HashSet};
use std::path::PathBuf;
use std::sync::{Arc, Mutex, OnceLock};
use std::time::Duration;

pub use crate::login_failure::{LoginFailure, LoginFailureReason};
use mw_engine::Engine;
use mw_engine::account::{AccountPolicy, AccountRuntime, MailSubmitter};
use mw_engine::backend::{AccountBackend, RawMailbox};
use mw_store::{AccountKind, Credentials, NewAccount};

/// Which upstream the server presents on `/jmap/*`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum ServerMode {
    /// V0: transparently proxy a JMAP upstream (unchanged default).
    #[default]
    Proxy,
    /// V1: drive an IMAP/POP3 account locally through `mw-engine`.
    Engine,
}

impl ServerMode {
    /// Read the mode from `MW_MODE` (`proxy` | `engine`), defaulting to proxy.
    pub fn from_env() -> Self {
        match std::env::var("MW_MODE").ok().as_deref() {
            Some("engine") => ServerMode::Engine,
            _ => ServerMode::Proxy,
        }
    }
}

/// Where the engine's search index lives for this process.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) enum SearchIndexPlace {
    /// On disk, in this directory.
    Disk(PathBuf),
    /// In RAM, for the stated reason. Rebuilt from the store at every start.
    Memory(&'static str),
}

/// The value of `MW_SEARCH_DIR` that keeps the index in RAM.
const SEARCH_DIR_MEMORY: &str = "memory";

/// Whether a deployment that does not set `MW_SEARCH_DIR` gets an on-disk index
/// when its database path names a directory to put one in. `false` makes RAM
/// the default everywhere; `MW_SEARCH_DIR=<dir>` then remains the way to opt in
/// to a persistent index.
const SEARCH_INDEX_ON_DISK_BY_DEFAULT: bool = true;

/// Decide where the search index goes, from `MW_SEARCH_DIR` if it is set and
/// otherwise from the database path:
///
/// * `MW_SEARCH_DIR=memory`: RAM.
/// * `MW_SEARCH_DIR=<dir>`: that directory.
/// * a SQLite file `<path>`: the directory `<path>.search-index` beside it,
///   while [`SEARCH_INDEX_ON_DISK_BY_DEFAULT`] is `true`.
/// * an in-memory SQLite database, or a Postgres DSN: RAM, because neither
///   names a local directory.
pub(crate) fn search_index_place(db_path: &str, search_dir: Option<&str>) -> SearchIndexPlace {
    place_with_default(db_path, search_dir, SEARCH_INDEX_ON_DISK_BY_DEFAULT)
}

pub(crate) struct SearchRamSettings(pub mw_store::Store);

impl mw_engine::search_ram::SearchRamPolicySource for SearchRamSettings {
    fn policy<'a>(
        &'a self,
        account: &'a str,
    ) -> std::pin::Pin<
        Box<
            dyn std::future::Future<Output = Option<mw_engine::search_ram::SearchRamPolicy>>
                + Send
                + 'a,
        >,
    > {
        Box::pin(async move {
            if self
                .0
                .get_zeroaccess(account)
                .await
                .ok()?
                .is_some_and(|row| row.enabled)
                || self.0.restriction_blocks(account, "indexing").await
            {
                return None;
            }
            let address = self.0.get_account(account).await.ok()?.username;
            let domain = address.rsplit_once('@').map_or("", |(_, domain)| domain);
            let subject = mw_store::settings_policy::SettingSubject {
                personal_owner: None,
                account_id: account,
                address: &address,
                domain,
            };
            let subject = self.0.canonical_setting_subject(&subject).await.ok()?;
            let entries = crate::settings_registry::effective_selected_for(
                &self.0,
                &[
                    "search.ramCache.totalMiB",
                    "search.ramCache.accountMiB",
                    "search.ramCache.idleSeconds",
                    "search.ramCache.minQueries",
                ],
                &subject.as_subject(),
                &[],
            )
            .await
            .ok()?;
            let value = |position: usize| entries.get(position)?.as_ref()?.value.as_u64();
            Some(mw_engine::search_ram::SearchRamPolicy {
                total_mib: usize::try_from(value(0)?).ok()?,
                account_mib: usize::try_from(value(1)?).ok()?,
                idle_seconds: value(2)?,
                min_queries: u8::try_from(value(3)?).ok()?,
            })
        })
    }
}

/// [`search_index_place`] with the default stated by the caller.
fn place_with_default(
    db_path: &str,
    search_dir: Option<&str>,
    on_disk_by_default: bool,
) -> SearchIndexPlace {
    match search_dir.map(str::trim).filter(|s| !s.is_empty()) {
        Some(v) if v.eq_ignore_ascii_case(SEARCH_DIR_MEMORY) => {
            return SearchIndexPlace::Memory("MW_SEARCH_DIR=memory");
        }
        Some(dir) => return SearchIndexPlace::Disk(PathBuf::from(dir)),
        None => {}
    }
    if !on_disk_by_default {
        return SearchIndexPlace::Memory("MW_SEARCH_DIR names no directory");
    }
    if db_path.starts_with("postgres://") || db_path.starts_with("postgresql://") {
        return SearchIndexPlace::Memory(
            "the database is Postgres and MW_SEARCH_DIR names no directory",
        );
    }
    // `Store::open` accepts a bare path or a `sqlite:` URL.
    let file = db_path
        .strip_prefix("sqlite://")
        .or_else(|| db_path.strip_prefix("sqlite:"))
        .unwrap_or(db_path);
    let file = file.split('?').next().unwrap_or(file);
    if file.is_empty() || file.contains(":memory:") {
        return SearchIndexPlace::Memory("the database is in memory");
    }
    SearchIndexPlace::Disk(PathBuf::from(format!("{file}.search-index")))
}

/// Build the engine for this process over `store`, with its search index where
/// [`search_index_place`] says. A directory that cannot be opened (missing and
/// not creatable, read-only, held by another process, or holding an index
/// Tantivy cannot read) does not stop start-up: the index is kept in RAM for
/// this run and the reason is logged.
///
/// # Panics
///
/// When the index publication variables ([`publication_options_from_env`]) are
/// invalid: start-up
/// is refused rather than silently running another mode. Call
/// [`publication_options_from_env`] first to turn that into an error instead.
#[cfg(test)]
pub(crate) fn build_engine(store: &mw_store::Store, db_path: &str) -> Arc<Engine> {
    let publication = match publication_options_from_env(db_path) {
        Ok(options) => options,
        Err(e) => panic!("refusing to start: {e}"),
    };
    build_engine_with_options(store, db_path, publication)
}

pub(crate) async fn build_guarded_engine(
    store: &mw_store::Store,
    db_path: &str,
) -> anyhow::Result<Arc<Engine>> {
    let publication = publication_options_from_env(db_path).map_err(anyhow::Error::msg)?;
    // A commit engine recovering from journal mode must own capture before
    // disabling it. Regular commit engines use only the ordinary pool.
    let lease = if !store.uses_sqlite()
        && (publication.ack == mw_engine::PublicationAck::Journal
            || store.index_journal_enabled().await?)
    {
        Some(store.claim_pg_index_journal(true).await?)
    } else {
        None
    };
    let engine = build_engine_with_options(store, db_path, publication);
    if let Some(lease) = lease {
        engine.hold_pg_index_journal_lease(lease)?;
    }
    Ok(engine)
}

fn build_engine_with_options(
    store: &mw_store::Store,
    db_path: &str,
    publication: mw_engine::PublicationOptions,
) -> Arc<Engine> {
    let writer = search_writer_options(std::env::var("MW_SEARCH_INDEX_WORKERS").ok().as_deref())
        .unwrap_or_else(|e| panic!("refusing to start: {e}"));
    match claim_journal_process_lock(db_path, publication.ack) {
        Ok(JournalLock::PeerOwnsJournal) => {
            JOURNAL_OWNED_BY_PEER.store(true, std::sync::atomic::Ordering::Release);
        }
        Ok(_) => {}
        Err(e) => panic!("refusing to start: {e}"),
    }
    if publication.ack == mw_engine::PublicationAck::Journal {
        tracing::info!(
            "index publication: journal acknowledgement (Email/set returns after the SQL commit; index reads wait on a per-account fence of at most {} ms)",
            publication.read_fence_timeout.as_millis()
        );
    }
    let in_ram = |publication: mw_engine::PublicationOptions| {
        Arc::new(
            Engine::new_with_search_and_publication_options(store.clone(), writer, publication)
                .expect("in-memory search index construction failed"),
        )
    };
    let search_dir = std::env::var("MW_SEARCH_DIR").ok();
    match search_index_place(db_path, search_dir.as_deref()) {
        SearchIndexPlace::Disk(dir) => {
            match open_index_dir(store, &dir, writer, publication.clone()) {
                Ok(engine) => {
                    tracing::info!(
                        "search index: authenticated encryption at rest at {}",
                        dir.display()
                    );
                    Arc::new(engine)
                }
                Err(e) => {
                    tracing::warn!(
                        "search index: {} could not be opened ({e}); keeping the index in RAM for this run and rebuilding it from the store. If the directory holds a damaged index, delete it and restart.",
                        dir.display()
                    );
                    in_ram(publication)
                }
            }
        }
        SearchIndexPlace::Memory(why) => {
            tracing::info!(
                "search index: in RAM ({why}); it is rebuilt from the store at every start"
            );
            in_ram(publication)
        }
    }
}

fn search_writer_options(value: Option<&str>) -> Result<mw_engine::SearchWriterOptions, String> {
    let mut options = mw_engine::SearchWriterOptions::default();
    if let Some(value) = value.map(str::trim).filter(|value| !value.is_empty()) {
        options.indexing_workers = Some(
            value
                .parse::<usize>()
                .map_err(|_| "MW_SEARCH_INDEX_WORKERS must be an integer".to_owned())?,
        );
    }
    options
        .validate()
        .map_err(|error| format!("MW_SEARCH_INDEX_WORKERS: {error}"))?;
    Ok(options)
}

/// Index publication options from the environment (t34 Workstream B):
///
/// * `MW_INDEX_PUBLICATION_ACK` = `commit` (default) | `journal`. `journal` is
///   exclusive to one engine per PostgreSQL schema or SQLite database.
/// * `MW_INDEX_PUBLICATION_WINDOW_MS` 0..=10 (default 1): grouping window.
/// * `MW_INDEX_PUBLICATION_MAX_BATCH_JOBS` 1..=max pending jobs (default 64).
/// * `MW_INDEX_READ_FENCE_TIMEOUT_MS` 100..=30000 (default 5000).
/// * `MW_INDEX_PUBLICATION_DRAIN_SECS` 0..=60 (default 10): shutdown drain.
///
/// An unset or empty variable takes its default; anything else out of range
/// is an error naming the variable.
pub(crate) fn publication_options_from_env(
    db_path: &str,
) -> Result<mw_engine::PublicationOptions, String> {
    publication_options_from(db_path, |name| std::env::var(name).ok())
}

pub(crate) fn publication_options_from(
    _db_path: &str,
    var: impl Fn(&str) -> Option<String>,
) -> Result<mw_engine::PublicationOptions, String> {
    let mut options = mw_engine::PublicationOptions::default();
    let value = |name: &str| {
        var(name)
            .map(|v| v.trim().to_owned())
            .filter(|v| !v.is_empty())
    };
    let number = |name: &str, low: u64, high: u64| -> Result<Option<u64>, String> {
        match value(name) {
            None => Ok(None),
            Some(raw) => match raw.parse::<u64>() {
                Ok(n) if (low..=high).contains(&n) => Ok(Some(n)),
                _ => Err(format!("{name}={raw} is not an integer in {low}..={high}")),
            },
        }
    };
    if let Some(raw) = value("MW_INDEX_PUBLICATION_ACK") {
        options.ack = mw_engine::PublicationAck::parse(&raw).ok_or_else(|| {
            format!("MW_INDEX_PUBLICATION_ACK={raw} is not one of commit, journal")
        })?;
    }
    if let Some(ms) = number("MW_INDEX_PUBLICATION_WINDOW_MS", 0, 10)? {
        options.collection_window = Duration::from_millis(ms);
    }
    if let Some(jobs) = number(
        "MW_INDEX_PUBLICATION_MAX_BATCH_JOBS",
        1,
        options.max_pending_jobs as u64,
    )? {
        options.max_batch_jobs = jobs as usize;
    }
    if let Some(ms) = number("MW_INDEX_READ_FENCE_TIMEOUT_MS", 100, 30_000)? {
        options.read_fence_timeout = Duration::from_millis(ms);
    }
    if let Some(secs) = number("MW_INDEX_PUBLICATION_DRAIN_SECS", 0, 60)? {
        options.drain_timeout = Duration::from_secs(secs);
    }
    options.validate().map_err(|e| e.to_string())?;
    Ok(options)
}

/// Lock files held for the life of the process (see [`claim_journal_process_lock`]).
static JOURNAL_PROCESS_LOCKS: Mutex<Vec<std::fs::File>> = Mutex::new(Vec::new());
/// Set when a journal-mode process holds this database's journal lock, so this
/// commit-mode process must not disable capture or replay its journal.
static JOURNAL_OWNED_BY_PEER: std::sync::atomic::AtomicBool =
    std::sync::atomic::AtomicBool::new(false);

/// `<sqlite file>.index-journal.lock`, or `None` for an in-memory or Postgres
/// database.
fn journal_lock_path(db_path: &str) -> Option<PathBuf> {
    if db_path.starts_with("postgres://") || db_path.starts_with("postgresql://") {
        return None;
    }
    let file = db_path
        .strip_prefix("sqlite://")
        .or_else(|| db_path.strip_prefix("sqlite:"))
        .unwrap_or(db_path);
    let file = file.split('?').next().unwrap_or(file);
    if file.is_empty() || file.contains(":memory:") {
        return None;
    }
    Some(PathBuf::from(format!("{file}.index-journal.lock")))
}

/// Journal mode is single-process: the index lives in one process while the
/// SQLite file could be opened by others. A journal-mode process takes an
/// exclusive OS lock on `<db>.index-journal.lock` for its lifetime and refuses
/// to start when it cannot (another journal-mode process, or a commit-mode
/// process that found the lock file, holds it). A commit-mode process creates
/// nothing; if the lock file exists it takes a shared lock, and when that fails
/// a journal-mode peer is running, so this process leaves the journal alone
/// instead of disabling capture under it.
///
/// Limit: a commit-mode process that started before any journal-mode run (no
/// lock file yet) holds no lock and is not detected.
#[derive(Debug, PartialEq, Eq)]
enum JournalLock {
    /// No lock applies (in-memory or Postgres database, or commit mode with no
    /// lock file).
    NotApplicable,
    /// This process holds the lock (exclusive in journal mode, shared in commit).
    Held,
    /// Commit mode: a journal-mode process holds the lock.
    PeerOwnsJournal,
}

fn claim_journal_process_lock(
    db_path: &str,
    ack: mw_engine::PublicationAck,
) -> Result<JournalLock, String> {
    let Some(path) = journal_lock_path(db_path) else {
        return Ok(JournalLock::NotApplicable);
    };
    let journal = ack == mw_engine::PublicationAck::Journal;
    let file = if journal {
        std::fs::OpenOptions::new()
            .read(true)
            .write(true)
            .create(true)
            .truncate(false)
            .open(&path)
            .map_err(|e| format!("index publication journal lock {}: {e}", path.display()))?
    } else {
        match std::fs::File::open(&path) {
            Ok(file) => file,
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
                return Ok(JournalLock::NotApplicable);
            }
            Err(e) => {
                tracing::warn!("index publication journal lock {}: {e}", path.display());
                return Ok(JournalLock::NotApplicable);
            }
        }
    };
    let locked = if journal {
        file.try_lock()
    } else {
        file.try_lock_shared()
    };
    match locked {
        Ok(()) => {
            JOURNAL_PROCESS_LOCKS
                .lock()
                .unwrap_or_else(std::sync::PoisonError::into_inner)
                .push(file);
            Ok(JournalLock::Held)
        }
        Err(std::fs::TryLockError::WouldBlock) if journal => Err(format!(
            "MW_INDEX_PUBLICATION_ACK=journal needs this database to itself, but another process holds {}. Journal mode is single-process; stop the other process or use commit.",
            path.display()
        )),
        Err(std::fs::TryLockError::WouldBlock) => {
            tracing::error!(
                "index publication: a journal-mode process holds {}; this commit-mode process leaves the journal alone. Running both on one database is unsupported.",
                path.display()
            );
            Ok(JournalLock::PeerOwnsJournal)
        }
        Err(std::fs::TryLockError::Error(e)) if journal => Err(format!(
            "index publication journal lock {}: {e}",
            path.display()
        )),
        Err(std::fs::TryLockError::Error(e)) => {
            tracing::warn!("index publication journal lock {}: {e}", path.display());
            Ok(JournalLock::NotApplicable)
        }
    }
}

/// Create `dir` readable by its owner only, where the platform has such a mode,
/// and open the index in it.
///
/// On Unix the directory is created with mode `0700`, and an existing directory
/// is set to `0700`; index files Tantivy creates inside keep the process umask,
/// which does not matter while the directory itself admits nobody else. On
/// other platforms (Windows) the directory inherits its parent's access control
/// list and nothing is changed here.
fn open_index_dir(
    store: &mw_store::Store,
    dir: &std::path::Path,
    writer: mw_engine::SearchWriterOptions,
    publication: mw_engine::PublicationOptions,
) -> Result<Engine, String> {
    restrict_to_owner(dir).map_err(|e| format!("create or restrict the directory: {e}"))?;
    Engine::open_with_search_and_publication_options(store.clone(), dir, writer, publication)
        .map_err(|e| e.to_string())
}

#[cfg(unix)]
fn restrict_to_owner(dir: &std::path::Path) -> std::io::Result<()> {
    use std::os::unix::fs::{DirBuilderExt, PermissionsExt};
    std::fs::DirBuilder::new()
        .recursive(true)
        .mode(0o700)
        .create(dir)?;
    std::fs::set_permissions(dir, std::fs::Permissions::from_mode(0o700))
}

#[cfg(not(unix))]
fn restrict_to_owner(dir: &std::path::Path) -> std::io::Result<()> {
    std::fs::create_dir_all(dir)
}

/// Start the engine's background work for a server process: the delayed
/// dispatcher, the search-index reconciliation, and the registration of stored
/// accounts. Returns at once; none of it delays start-up.
///
/// Call after the posture source and the plugin/bridge backends are attached:
/// the reconciliation reads the posture, and registration skips accounts a
/// bridge serves.
pub(crate) fn start_background(engine: &Arc<Engine>, security: crate::SecurityConfig) {
    // Without this the dispatcher started only as a side effect of the first
    // login's `start_watch`.
    engine.start_dispatcher();

    // A first pass can run before upstream runtimes are registered. Coalesce
    // successful connections and retry after each pass, so an evicted body can
    // be recovered once its authenticated source becomes available.
    let (connected, mut connections) = tokio::sync::watch::channel(0u64);
    let register = Arc::clone(engine);
    tokio::spawn(async move { register_stored_accounts(&register, &security, connected).await });
    let reconcile = Arc::downgrade(engine);
    tokio::spawn(async move {
        // Journal replay first: until it ends, journal-mode index reads wait on
        // the read fence (bounded) and are refused rather than served stale.
        if let Some(engine) = reconcile.upgrade() {
            start_index_publication(&engine).await;
        }
        let mut sources_open = true;
        let mut inspect = Duration::from_secs(10);
        let mut sources_changed = true;
        let mut incomplete = false;
        loop {
            let Some(engine) = reconcile.upgrade() else {
                break;
            };
            let status = engine.index_publication_status();
            let repair_needed = status.poisoned
                || status.requires_full_rebuild
                || status.pending_repair_messages != 0;
            if sources_changed || repair_needed || incomplete {
                // A writer fault can happen long after startup. Use the same
                // source reconciliation and publication barriers used at boot.
                match engine.reconcile_search_index().await {
                    Ok(Some(summary)) if summary.failed > 0 => {
                        incomplete = true;
                        inspect = (inspect * 2).min(Duration::from_secs(300));
                    }
                    Ok(_) => {
                        incomplete = false;
                        if repair_needed {
                            tracing::info!("search index publication repair completed");
                        }
                        inspect = Duration::from_secs(10);
                    }
                    Err(error) => {
                        incomplete = true;
                        tracing::warn!("search index reconciliation failed: {error}");
                        inspect = (inspect * 2).min(Duration::from_secs(300));
                    }
                }
            }
            drop(engine);
            sources_changed = false;
            tokio::select! {
                _ = tokio::time::sleep(inspect) => {}
                change = connections.changed(), if sources_open => {
                    sources_open = change.is_ok();
                    sources_changed = sources_open;
                }
            }
        }
    });
}

/// Reconcile the index publication journal with the configured mode
/// ([`Engine::start_index_publication`]) and log the outcome. Idempotent apart
/// from the replay itself; [`start_background`] runs it before the search-index
/// reconciliation.
pub(crate) async fn start_index_publication(engine: &Engine) {
    if JOURNAL_OWNED_BY_PEER.load(std::sync::atomic::Ordering::Acquire) {
        return;
    }
    match engine.start_index_publication().await {
        Ok(startup) if startup.replayed_keys > 0 || !startup.ready => tracing::info!(
            "index publication journal ({}): replayed {} key(s), {} failed, {} row(s) remain, reads {}",
            startup.mode.as_str(),
            startup.replayed_keys,
            startup.failed_keys,
            startup
                .remaining_rows
                .map_or_else(|| "unknown".into(), |n| n.to_string()),
            if startup.ready {
                "served"
            } else {
                "refused until a clean replay"
            }
        ),
        Ok(_) => {}
        Err(e) => tracing::error!("index publication journal: start-up failed: {e}"),
    }
}

/// Close index publication admission and wait for accepted jobs, at most
/// `MW_INDEX_PUBLICATION_DRAIN_SECS`. Called by graceful shutdown
/// (`t34_modes::drain_for_shutdown`). Returns whether the queue drained; rows
/// of undrained jobs replay at the next start.
pub(crate) async fn drain_index_publication(engine: &Engine) -> bool {
    let drained = engine.drain_index_publication().await;
    if !drained {
        tracing::warn!(
            "index publication: shutdown drain deadline passed; queued work replays from the journal at the next start"
        );
    }
    drained
}

/// How many stored accounts are connected at the same time at start-up.
const BOOT_REGISTER_CONCURRENCY: usize = 4;

/// The longest one start-up connection attempt (dial, authenticate, first
/// resync) may take before it is abandoned.
const BOOT_REGISTER_TIMEOUT: Duration = Duration::from_secs(600);

/// Waits before the second, third and fourth attempt to connect an account
/// that could not be reached at start-up. After the last one the account stays
/// unregistered until someone logs in to it.
const BOOT_REGISTER_RETRY: [Duration; 3] = [
    Duration::from_secs(30),
    Duration::from_secs(120),
    Duration::from_secs(600),
];

/// Connect every stored account that may be used, so that mail keeps syncing
/// and due submissions are sent after a restart without anyone logging in.
///
/// Skipped: an account the admin has disabled or is holding for a password
/// change (and any account whose flags cannot be read), and an account bound to
/// a bridge, which `v7_mount::load_plugin_backends` registers.
///
/// An attempt the mail server refused as an authentication failure is not
/// repeated: the stored password is wrong, and repeating it can lock the
/// mailbox. Any other failure is retried per [`BOOT_REGISTER_RETRY`].
pub(crate) async fn register_stored_accounts(
    engine: &Arc<Engine>,
    security: &crate::SecurityConfig,
    connected_sources: tokio::sync::watch::Sender<u64>,
) {
    let store = engine.store();
    let accounts = match store.list_accounts().await {
        Ok(a) => a,
        Err(e) => {
            tracing::warn!("start-up account registration: cannot list accounts: {e}");
            return;
        }
    };
    let bridged: HashSet<String> = store
        .list_bridge_accounts()
        .await
        .unwrap_or_default()
        .into_iter()
        .map(|b| b.account_id)
        .collect();

    let slots = Arc::new(tokio::sync::Semaphore::new(BOOT_REGISTER_CONCURRENCY));
    let mut tasks = tokio::task::JoinSet::new();
    for account in accounts {
        if bridged.contains(&account.id) || engine.is_registered(&account.id) {
            continue;
        }
        let matches =
            match crate::upstream_resolve::resolve_for(store, security, true, &account.username)
                .await
            {
                Ok(upstream) => account_matches_upstream(store, &account, upstream.url())
                    .await
                    .unwrap_or(false),
                Err(_) => false,
            };
        if !matches {
            tracing::warn!(
                "start-up account registration: {} has no configured upstream, not connected",
                account.id
            );
            continue;
        }
        match crate::account_gate::for_account(store, &account.id).await {
            Ok(gate) if !gate.disabled && !gate.password_change_required => {}
            Ok(_) => {
                tracing::info!(
                    "start-up account registration: {} is disabled or held, not connected",
                    account.id
                );
                continue;
            }
            Err(e) => {
                tracing::warn!(
                    "start-up account registration: flags of {} unreadable ({e}), not connected",
                    account.id
                );
                continue;
            }
        }
        let engine = Arc::clone(engine);
        let slots = Arc::clone(&slots);
        tasks.spawn(async move { register_one(&engine, &account.id, &slots).await });
    }
    let mut connected = 0usize;
    let mut failed = 0usize;
    while let Some(done) = tasks.join_next().await {
        match done {
            Ok(true) => {
                connected += 1;
                connected_sources.send_modify(|generation| *generation += 1);
            }
            _ => failed += 1,
        }
    }
    if connected + failed > 0 {
        tracing::info!(
            "start-up account registration: {connected} account(s) connected, {failed} not"
        );
    }
}

/// An old cached account must never reconnect to an authority an operator replaced.
pub(crate) async fn account_matches_upstream(
    store: &mw_store::Store,
    account: &mw_store::Account,
    url: &str,
) -> Result<bool, String> {
    if account.kind == AccountKind::Ews {
        let selected = crate::domain_provider::stored_selection(store, &account.id).await?;
        return Ok(selected.is_some_and(|selected| {
            selected
                .config
                .endpoint()
                .is_ok_and(|endpoint| endpoint.as_str() == url)
        }));
    }
    let configured = crate::domain_config::upstream_for(store, &account.username).await?;
    account_matches_mail_configuration(account, url, configured.as_ref())
}

/// Pure comparison against the same fresh domain configuration used by the
/// resolver; callers must retain the ordinary path for other account identities.
pub(crate) fn account_matches_mail_configuration(
    account: &mw_store::Account,
    url: &str,
    configured: Option<&crate::domain_config::UpstreamConfig>,
) -> Result<bool, String> {
    let expected = parse_mail_url(url).ok_or("invalid configured mail URL")?;
    let endpoint = configured
        .and_then(|config| config.mail())
        .map(|(endpoint, _)| endpoint);
    let binding = configured.map(|c| c.binding()).transpose()?.flatten();
    let saved_binding = AccountPolicy::from_json(&account.sync_policy_json).domain_binding;
    Ok(binding == saved_binding
        && account.kind == expected.kind
        && account.host.eq_ignore_ascii_case(&expected.host)
        && account.port == expected.port
        && endpoint.is_none_or(|endpoint| match &endpoint.security {
            Some(security) => security.allowed.iter().any(|method| {
                account.tls
                    == match method {
                        crate::domain_config::TlsMode::Implicit => "implicit",
                        crate::domain_config::TlsMode::Starttls => "starttls",
                        crate::domain_config::TlsMode::None => "plaintext",
                    }
            }),
            None => account.tls == endpoint.transport_security(),
        }))
}

/// Connect one stored account, retrying per [`BOOT_REGISTER_RETRY`]. Returns
/// whether it ended up registered.
async fn register_one(
    engine: &Arc<Engine>,
    account_id: &str,
    slots: &tokio::sync::Semaphore,
) -> bool {
    let mut waits = BOOT_REGISTER_RETRY.iter();
    loop {
        let outcome = {
            let _slot = slots.acquire().await;
            tokio::time::timeout(BOOT_REGISTER_TIMEOUT, ensure_account(engine, account_id)).await
        };
        let error = match outcome {
            Ok(Ok(())) => return true,
            Ok(Err(e)) => e,
            Err(_) => "timed out".to_string(),
        };
        // A login made meanwhile may have registered it.
        if engine.is_registered(account_id) {
            return true;
        }
        if error.to_ascii_lowercase().contains("auth") {
            tracing::warn!(
                "start-up account registration: {account_id} refused ({error}); not retried, it connects at the next login"
            );
            return false;
        }
        let Some(wait) = waits.next() else {
            tracing::warn!(
                "start-up account registration: {account_id} not connected ({error}); giving up until the next login"
            );
            return false;
        };
        tracing::warn!(
            "start-up account registration: {account_id} not connected ({error}); retrying in {}s",
            wait.as_secs()
        );
        tokio::time::sleep(*wait).await;
    }
}

/// One lock per account id. Whoever connects an account ([`ensure_account`], the
/// login in [`engine_login`]) holds it from before the backend is registered with
/// the engine until authenticated mailbox metadata is ready
/// ([`register_and_sync`]), and whoever asks whether an account is connected
/// takes it before looking. That gives two things:
///
/// * two callers for the same account (a request and the start-up registration,
///   a request and a login, or two requests) do not both register a backend and
///   both start a watch loop, and
/// * a caller never uses an account before its authenticated mailbox metadata
///   is available. Message indexing continues in a runtime-owned background job.
///
/// ## Why a request cannot deadlock against the start-up registration
///
/// This is the only lock either of them waits for while connecting, and nothing
/// that runs under it (the flag read, the dial, the mailbox metadata read)
/// calls back into [`ensure_account`]. The start-up task also holds one
/// of its own concurrency slots, which no request ever takes. So there is no
/// second lock to form a cycle with: a request can only wait for the holder to
/// finish, and the holder always lets go — on success, on an error, and when
/// its future is dropped (the start-up attempt is cut off after
/// [`BOOT_REGISTER_TIMEOUT`]; a request's future is dropped when its client
/// goes away). The wait is not new either: a request for an account that was not
/// registered yet already waited here for the start-up task's dial.
///
/// An account a bridge serves is registered by `v7_mount::load_plugin_backends`
/// and not under this lock; nothing here says when its first sync has run.
pub(crate) fn connect_lock(account_id: &str) -> Arc<tokio::sync::Mutex<()>> {
    let mut locks = connect_locks()
        .lock()
        .unwrap_or_else(|poison| poison.into_inner());
    // A key longer than CONNECT_LOCK_KEY_MAX (an EWS login key carries the
    // typed user name) is stored by its SHA-256: same exclusion, bounded size.
    let hashed;
    let key = if account_id.len() > CONNECT_LOCK_KEY_MAX {
        use sha2::{Digest, Sha256};
        let digest = Sha256::digest(account_id.as_bytes());
        hashed = digest
            .iter()
            .fold(String::with_capacity(71), |mut out, byte| {
                use std::fmt::Write as _;
                let _ = write!(out, "{byte:02x}");
                out
            });
        hashed.as_str()
    } else {
        account_id
    };
    // The map holds the lock weakly: the lock lives as long as a caller holds
    // it or waits for it, which is all the exclusion needs, and an entry nobody
    // holds is replaced in place (no key allocation on the common path).
    if let Some(slot) = locks.entries.get_mut(key) {
        if let Some(lock) = slot.upgrade() {
            return lock;
        }
        let lock = Arc::new(tokio::sync::Mutex::new(()));
        *slot = Arc::downgrade(&lock);
        return lock;
    }
    if locks.entries.len() >= locks.sweep_at {
        locks.entries.retain(|_, lock| lock.strong_count() > 0);
        locks.sweep_at = (locks.entries.len() * 2).max(CONNECT_LOCK_SWEEP_FLOOR);
    }
    let lock = Arc::new(tokio::sync::Mutex::new(()));
    locks.entries.insert(key.to_owned(), Arc::downgrade(&lock));
    lock
}

/// Longest key stored as is (t63: keys could carry an unchecked user name).
const CONNECT_LOCK_KEY_MAX: usize = 256;
/// Entries kept before dead ones are swept; afterwards twice the live count.
/// Live entries are bounded by the callers holding or waiting (each is a
/// request, a login or a start-up registration), so the map stays within
/// max(4096, 2 x concurrent holders).
const CONNECT_LOCK_SWEEP_FLOOR: usize = 4096;

struct ConnectLocks {
    entries: HashMap<String, std::sync::Weak<tokio::sync::Mutex<()>>>,
    sweep_at: usize,
}
fn connect_locks() -> &'static Mutex<ConnectLocks> {
    static LOCKS: OnceLock<Mutex<ConnectLocks>> = OnceLock::new();
    LOCKS.get_or_init(|| {
        Mutex::new(ConnectLocks {
            entries: HashMap::new(),
            sweep_at: CONNECT_LOCK_SWEEP_FLOOR,
        })
    })
}

/// (entries in the map, of which held or awaited) for diagnostics and tests.
pub(crate) fn connect_lock_entries() -> (usize, usize) {
    let locks = connect_locks()
        .lock()
        .unwrap_or_else(|poison| poison.into_inner());
    let live = locks
        .entries
        .values()
        .filter(|lock| lock.strong_count() > 0)
        .count();
    (locks.entries.len(), live)
}

/// A parsed mail server URL, as the upstream resolver supplies it.
#[derive(Debug, Clone, PartialEq, Eq)]
struct MailUrl {
    kind: AccountKind,
    host: String,
    port: u16,
    /// Canonical TLS string persisted on the account row (`implicit`/`starttls`).
    tls: String,
}

/// Parse `imaps://host[:port]` / `imap://…` / `pop3s://…` / `pop3://…`; a bare
/// host defaults to IMAPS. Returns `None` for an unrecognised scheme.
/// Whether `input` names an IMAP or POP3 server [`engine_login`] can dial.
pub(crate) fn is_mail_url(input: &str) -> bool {
    parse_mail_url(input).is_some()
}

fn parse_mail_url(input: &str) -> Option<MailUrl> {
    let input = input.trim();
    let (scheme, rest) = match input.split_once("://") {
        Some((s, r)) => (s.to_ascii_lowercase(), r),
        None => ("imaps".to_string(), input),
    };
    let rest = rest.trim_end_matches('/');
    let (host, explicit_port) = match rest.rsplit_once(':') {
        Some((h, p)) if p.chars().all(|c| c.is_ascii_digit()) && !p.is_empty() => {
            (h.to_string(), p.parse::<u16>().ok())
        }
        _ => (rest.to_string(), None),
    };
    // Hostnames are case-insensitive and a trailing dot names the same host, so
    // store the canonical spelling (the account-identity lookup ignores both too).
    let host = host.trim_end_matches('.').to_ascii_lowercase();
    if host.is_empty() {
        return None;
    }
    let (kind, tls, default_port) = match scheme.as_str() {
        "imaps" => (AccountKind::Imap, "implicit", 993),
        "imap" => (AccountKind::Imap, "starttls", 143),
        "pop3s" | "pops" => (AccountKind::Pop3, "implicit", 995),
        "pop3" | "pop" => (AccountKind::Pop3, "starttls", 110),
        _ => return None,
    };
    Some(MailUrl {
        kind,
        host,
        port: explicit_port.unwrap_or(default_port),
        tls: tls.to_string(),
    })
}

/// The SMTP submission endpoint, read from the environment (with sensible
/// fallbacks to the IMAP host). Engine mode needs a send path to be
/// daily-drivable (plan §0).
fn smtp_policy(imap_host: &str) -> AccountPolicy {
    let host = std::env::var("MW_SMTP_HOST").unwrap_or_else(|_| imap_host.to_string());
    let security = std::env::var("MW_SMTP_SECURITY").unwrap_or_else(|_| "starttls".to_string());
    let default_port = match security.as_str() {
        "implicit" => 465,
        "plaintext" => 25,
        _ => 587,
    };
    let port = std::env::var("MW_SMTP_PORT")
        .ok()
        .and_then(|p| p.parse().ok())
        .unwrap_or(default_port);
    AccountPolicy {
        smtp_host: host,
        smtp_port: port,
        smtp_security: security,
        ..AccountPolicy::default()
    }
}

/// Build the submitter for an account from its policy + credentials.
fn build_submitter(
    policy: &AccountPolicy,
    username: &str,
    password: &str,
    auth_policy: Option<mw_net::PasswordAuthPolicy>,
) -> mw_smtp::Submitter {
    let security = match policy.smtp_security.as_str() {
        "implicit" => mw_smtp::Security::ImplicitTls,
        "plaintext" => mw_smtp::Security::Plaintext,
        _ => mw_smtp::Security::StartTls,
    };
    let credentials = if let Some(auth_policy) = auth_policy {
        mw_smtp::Credentials::PasswordWithPolicy {
            user: username.into(),
            pass: password.into(),
            policy: auth_policy,
        }
    } else if password.is_empty() {
        mw_smtp::Credentials::None
    } else {
        mw_smtp::Credentials::Plain {
            user: username.to_string(),
            pass: password.to_string(),
        }
    };
    mw_smtp::Submitter::new(mw_smtp::SubmitConfig {
        host: policy.smtp_host.clone(),
        port: policy.smtp_port,
        security,
        credentials,
        ehlo_name: "mailwoman".to_string(),
    })
}

/// Dial + authenticate the account backend for a stored account row.
fn endpoint_dialer(endpoint: &crate::domain_config::Endpoint) -> mw_net::SharedDialer {
    crate::domain_transport::GuardedDialer::shared(
        endpoint.host.trim_matches(['[', ']']).trim_end_matches('.'),
        endpoint.port,
        endpoint.allow_private,
    )
}

/// Resolve transport choices without credentials. Reconnects pin the method selected
/// at sign-in; changing it requires a fresh sign-in rather than replaying credentials.
///
/// With a failover chain the mail endpoint is the first backend that passes a
/// credential-free check (see `domain_selection::failover`); `mail_primary` then
/// keeps the selected backend as the account identity.
async fn resolve_domain_transports(
    store: &mw_store::Store,
    config: &mut crate::domain_config::UpstreamConfig,
    identity: &str,
    pinned: Option<(&str, &str)>,
) -> Result<(mw_net::TlsOptions, mw_net::TlsOptions), LoginFailure> {
    let domain = crate::upstream_resolve::domain_of(identity)
        .ok_or("configured transport needs an email identity")?;
    let domain = store
        .canonical_policy_domain(&domain)
        .await
        .map_err(|_| "domain lookup failed")?;
    let plan = crate::image_proxy::load_plan(store)
        .await
        .map_err(|_| "configured egress route is unavailable")?;
    let mut mail_options = mw_net::TlsOptions::default();
    let mut smtp_options = mw_net::TlsOptions::default();
    let mut chain = std::mem::take(&mut config.mail_chain);
    let mut mail_primary = None;
    for (protocol, slot) in [
        ("imap", &mut config.imap),
        ("pop3", &mut config.pop3),
        ("smtp", &mut config.smtp),
    ] {
        let Some(endpoint) = slot else {
            continue;
        };
        let pinned_method = pinned.map(|(mail, smtp)| if protocol == "smtp" { smtp } else { mail });
        if protocol != "smtp" && chain.len() > 1 {
            for (_, candidate) in &mut chain {
                pin_transport_method(candidate, pinned_method)?;
            }
            let (domain, plan) = (&domain, &plan);
            let chosen = crate::domain_selection::failover::choose(
                crate::domain_selection::failover::BackendScope {
                    store: store.instance_id(),
                    domain,
                    protocol,
                },
                &chain,
                move |candidate| async move {
                    let resolved = crate::domain_security::resolve_endpoint(
                        protocol, &candidate, domain, plan,
                    )
                    .await?;
                    // `auto` already ran the same check while choosing a method.
                    if resolved.selected_reason != "first-supported-in-priority-order" {
                        crate::domain_probe::check_transport(
                            protocol,
                            &resolved.endpoint,
                            domain,
                            plan,
                        )
                        .await?;
                    }
                    Ok(resolved)
                },
            )
            .await?;
            if chosen.index != 0 {
                mail_primary = Some(endpoint.clone());
            }
            *endpoint = chosen.value.endpoint;
            mail_options = chosen.value.tls_options;
            continue;
        }
        let mut candidate = endpoint.clone();
        pin_transport_method(&mut candidate, pinned_method)?;
        let resolved =
            crate::domain_security::resolve_endpoint(protocol, &candidate, &domain, &plan)
                .await
                .map_err(|e| LoginFailure::from_io(&e))?;
        *endpoint = resolved.endpoint;
        if protocol == "smtp" {
            smtp_options = resolved.tls_options;
        } else {
            mail_options = resolved.tls_options;
        }
    }
    chain.clear();
    config.mail_chain = chain;
    config.mail_primary = mail_primary;
    Ok((mail_options, smtp_options))
}

/// Pin an `auto` endpoint to the method persisted at sign-in.
fn pin_transport_method(
    candidate: &mut crate::domain_config::Endpoint,
    pinned: Option<&str>,
) -> Result<(), LoginFailure> {
    if let Some(pinned) = pinned
        && let Some(security) = &mut candidate.security
        && security.mode == crate::domain_security::SecurityMode::Auto
    {
        let method = match pinned {
            "implicit" => crate::domain_config::TlsMode::Implicit,
            "starttls" => crate::domain_config::TlsMode::Starttls,
            "plaintext" => crate::domain_config::TlsMode::None,
            _ => return Err("invalid persisted transport method".into()),
        };
        if !security.allowed.contains(&method) {
            return Err("persisted transport method is no longer allowed; sign in again".into());
        }
        security.mode = crate::domain_security::SecurityMode::Fixed;
        security.allowed = vec![method];
    }
    Ok(())
}

type LoginObservation = Arc<Mutex<Option<LoginFailureReason>>>;
#[derive(Debug)]
struct ObservedDialer {
    inner: mw_net::SharedDialer,
    failure: LoginObservation,
}
impl mw_net::Dialer for ObservedDialer {
    fn dial<'a>(
        &'a self,
        host: &'a str,
        port: u16,
    ) -> mw_net::BoxFuture<'a, std::io::Result<mw_net::BoxStream>> {
        Box::pin(async move {
            self.inner.dial(host, port).await.inspect_err(|error| {
                *self
                    .failure
                    .lock()
                    .unwrap_or_else(|poison| poison.into_inner()) =
                    Some(LoginFailure::from_io(error).reason);
            })
        })
    }
}

struct BackendTransport {
    observation: LoginObservation,
    dialer: Option<mw_net::SharedDialer>,
    tls_options: mw_net::TlsOptions,
    auth_policy: Option<mw_net::PasswordAuthPolicy>,
}

/// Dial + authenticate the account backend for a stored account row.
/// t63 item 0: how long a request waits for its account to be connected:
/// the connect and greeting bounds plus up to 5 s (35 s by default). A connection that takes longer
/// continues in the background (one per account) and the request is answered
/// "not ready, retry" instead of holding its worker, and no JMAP permit is
/// taken until the account is ready.
pub(crate) fn ensure_wait() -> Duration {
    let t = mw_net::upstream_timeouts();
    t.connect + t.greeting + t.greeting.min(Duration::from_secs(5))
}

/// Outcome of [`ensure_account_for_request`].
#[derive(Debug)]
pub(crate) enum EnsureError {
    /// Still connecting after [`ensure_wait`]; continues in the background.
    NotReady,
    /// The account cannot be used (the original error).
    Failed(String),
}
impl std::fmt::Display for EnsureError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::NotReady => f.write_str("account still connecting"),
            Self::Failed(error) => f.write_str(error),
        }
    }
}

/// [`ensure_account`] for a request, bounded by [`ensure_wait`]. The common
/// case (already registered) runs inline exactly as before.
pub(crate) async fn ensure_account_for_request(
    engine: &Arc<Engine>,
    account_id: &str,
) -> Result<(), EnsureError> {
    match tokio::time::timeout(ensure_wait(), ensure_account(engine, account_id)).await {
        Ok(result) => result.map_err(EnsureError::Failed),
        Err(_) => {
            connect_in_background(engine, account_id);
            Err(EnsureError::NotReady)
        }
    }
}

/// Finish connecting `account_id` without a waiting request (at most one task
/// per account; the connect lock still serialises it with everyone else).
fn connect_in_background(engine: &Arc<Engine>, account_id: &str) {
    static RUNNING: OnceLock<Mutex<HashSet<String>>> = OnceLock::new();
    let running = RUNNING.get_or_init(Default::default);
    if !running
        .lock()
        .unwrap_or_else(|poison| poison.into_inner())
        .insert(account_id.to_owned())
    {
        return;
    }
    let engine = engine.clone();
    let account = account_id.to_owned();
    tokio::spawn(async move {
        if let Err(error) = ensure_account(&engine, &account).await {
            tracing::warn!("background connect of {account} failed: {error}");
        }
        running
            .lock()
            .unwrap_or_else(|poison| poison.into_inner())
            .remove(&account);
    });
}

/// The answer to a request whose account is still connecting: 503, retry.
pub(crate) fn not_ready_response() -> axum::response::Response {
    use axum::response::IntoResponse;
    let mut response = (
        axum::http::StatusCode::SERVICE_UNAVAILABLE,
        axum::Json(serde_json::json!({"error": "the mail server is not answering yet; retry shortly", "code": "upstreamNotReady"})),
    )
        .into_response();
    response.headers_mut().insert(
        axum::http::header::RETRY_AFTER,
        axum::http::HeaderValue::from_static("5"),
    );
    response.headers_mut().insert(
        axum::http::header::CACHE_CONTROL,
        axum::http::HeaderValue::from_static("no-store"),
    );
    response
}

/// t63 item 0: per upstream host, consecutive connection failures (connect,
/// TLS, greeting or read timeouts, refused, reset) open a back-off of
/// 2 s, 4 s, ... up to [`BREAKER_MAX`]; while it is open a connection to that
/// host fails at once instead of waiting for the full timeouts again. A
/// success closes it. Authentication and policy refusals do not count.
/// At most [`BREAKER_HOSTS`] hosts are tracked (expired ones first, then the
/// oldest failure).
const BREAKER_MAX: Duration = Duration::from_secs(60);
const BREAKER_HOSTS: usize = 4096;

#[derive(Clone, Copy)]
struct Breaker {
    failures: u32,
    open_until: std::time::Instant,
}

fn breakers() -> &'static Mutex<HashMap<String, Breaker>> {
    static BREAKERS: OnceLock<Mutex<HashMap<String, Breaker>>> = OnceLock::new();
    BREAKERS.get_or_init(Default::default)
}

fn breaker_key(kind: AccountKind, host: &str, port: u16) -> String {
    format!("{kind:?}:{}:{port}", host.to_ascii_lowercase())
}

/// Whether a connection to the host is held back now (and until when).
pub(crate) fn upstream_held_back(
    kind: AccountKind,
    host: &str,
    port: u16,
) -> Option<std::time::Instant> {
    let breakers = breakers()
        .lock()
        .unwrap_or_else(|poison| poison.into_inner());
    breakers
        .get(&breaker_key(kind, host, port))
        .map(|breaker| breaker.open_until)
        .filter(|until| *until > std::time::Instant::now())
}

fn record_upstream(kind: AccountKind, host: &str, port: u16, failed: bool) {
    let key = breaker_key(kind, host, port);
    let mut breakers = breakers()
        .lock()
        .unwrap_or_else(|poison| poison.into_inner());
    if !failed {
        breakers.remove(&key);
        return;
    }
    let now = std::time::Instant::now();
    if !breakers.contains_key(&key) && breakers.len() >= BREAKER_HOSTS {
        breakers.retain(|_, breaker| breaker.open_until > now);
        crate::hardening::make_room_by(&mut breakers, BREAKER_HOSTS, |breaker| {
            Some(breaker.open_until)
        });
    }
    let entry = breakers.entry(key).or_insert(Breaker {
        failures: 0,
        open_until: now,
    });
    entry.failures = entry.failures.saturating_add(1);
    let backoff = Duration::from_secs(1u64 << entry.failures.min(6)).min(BREAKER_MAX);
    entry.open_until = now + backoff;
}

/// (hosts tracked, hosts held back now) for diagnostics and tests.
pub(crate) fn upstream_breaker_counts() -> (usize, usize) {
    let breakers = breakers()
        .lock()
        .unwrap_or_else(|poison| poison.into_inner());
    let now = std::time::Instant::now();
    (
        breakers.len(),
        breakers
            .values()
            .filter(|breaker| breaker.open_until > now)
            .count(),
    )
}

fn connection_failure(failure: &LoginFailure) -> bool {
    matches!(
        failure.reason,
        LoginFailureReason::Transport
            | LoginFailureReason::Dns
            | LoginFailureReason::Connect
            | LoginFailureReason::Timeout
            | LoginFailureReason::Tls
    )
}

async fn connect_backend(
    kind: AccountKind,
    host: &str,
    port: u16,
    tls: &str,
    credentials: (&str, &str),
    policy: &AccountPolicy,
    transport: BackendTransport,
) -> Result<Arc<dyn AccountBackend>, LoginFailure> {
    if upstream_held_back(kind, host, port).is_some() {
        return Err(LoginFailure::new(LoginFailureReason::Connect));
    }
    let result =
        connect_backend_unguarded(kind, host, port, tls, credentials, policy, transport).await;
    match &result {
        Ok(_) => record_upstream(kind, host, port, false),
        Err(failure) if connection_failure(failure) => record_upstream(kind, host, port, true),
        Err(_) => {}
    }
    result
}

async fn connect_backend_unguarded(
    kind: AccountKind,
    host: &str,
    port: u16,
    tls: &str,
    credentials: (&str, &str),
    policy: &AccountPolicy,
    transport: BackendTransport,
) -> Result<Arc<dyn AccountBackend>, LoginFailure> {
    let BackendTransport {
        dialer,
        tls_options,
        observation,
        auth_policy,
    } = transport;
    let dialer = dialer.map(|inner| {
        Arc::new(ObservedDialer {
            inner,
            failure: observation.clone(),
        }) as mw_net::SharedDialer
    });
    let (username, password) = credentials;
    match kind {
        AccountKind::Ews => Err(LoginFailure::new(LoginFailureReason::Unsupported)),
        AccountKind::Imap => {
            let tls_mode = match tls {
                "implicit" => mw_imap::TlsMode::Implicit,
                "plaintext" => mw_imap::TlsMode::Plaintext,
                _ => mw_imap::TlsMode::StartTls,
            };
            let config = mw_imap::ImapConfig {
                host: host.to_string(),
                port,
                tls: tls_mode,
                credentials: if let Some(policy) = auth_policy {
                    mw_imap::Credentials::PasswordWithPolicy {
                        username: username.into(),
                        password: password.into(),
                        policy,
                    }
                } else {
                    mw_imap::Credentials::Password {
                        username: username.to_string(),
                        password: password.to_string(),
                    }
                },
                watch_mailbox: "INBOX".to_string(),
            };
            let backend = mw_imap::ImapBackend::connect_via_with_tls(config, dialer, tls_options)
                .await
                .map_err(|e| {
                    LoginFailure::from_backend(
                        e,
                        *observation
                            .lock()
                            .unwrap_or_else(|poison| poison.into_inner()),
                    )
                })?;
            Ok(Arc::new(backend))
        }
        AccountKind::Pop3 => {
            let tls_mode = match tls {
                "implicit" => mw_pop3::TlsMode::Implicit,
                "plaintext" => mw_pop3::TlsMode::Plain,
                _ => mw_pop3::TlsMode::StartTls,
            };
            let config = mw_pop3::Pop3Config {
                host: host.to_string(),
                port,
                tls: tls_mode,
                auth: mw_pop3::Pop3Auth::UserPass,
                username: username.to_string(),
                secret: password.to_string(),
                leave_policy: mw_pop3::LeavePolicy::Keep,
                poll_interval: std::time::Duration::from_secs(policy.poll_secs.max(1)),
            };
            let mut backend = mw_pop3::Pop3Backend::new(config)
                .with_dialer(dialer)
                .with_tls_options(tls_options);
            if let Some(policy) = auth_policy {
                backend = backend.with_auth_policy(policy);
            }
            Ok(Arc::new(backend))
        }
    }
}

/// Register a connected backend + submitter into the engine for `account_id`.
async fn register(
    engine: &Arc<Engine>,
    account_id: &str,
    backend: Arc<dyn AccountBackend>,
    submitter: mw_smtp::Submitter,
    identity: &str,
    credential_revision: Option<Vec<u8>>,
) -> Result<(), String> {
    // Wrap the SMTP submitter with masked-email on-send From enforcement (26.10
    // follow-up a): a submission whose envelope `From` is one of this account's
    // enabled masked aliases is presented as the alias (real address hidden), and
    // an alias the account may not send as is refused fail-closed. A non-alias
    // `From` is forwarded byte-unchanged. Bridge/plugin accounts are not wrapped
    // (they send through the provider's own identity, see `v7_mount`).
    let jmap = crate::jmap_submission::for_account(engine.store(), account_id).await?;
    // Both configured transports here are built from this mailbox's saved
    // login, including any domain-specific wire username transformation.
    let upstream_sender_authority = jmap.is_some() || submitter.authenticates();
    let base: Arc<dyn MailSubmitter> = jmap.unwrap_or_else(|| Arc::new(submitter));
    let masked =
        crate::masked::MaskedSubmitter::new(engine.store().clone(), account_id.to_string(), base);
    let mut runtime = AccountRuntime::new(
        backend,
        Arc::new(masked) as Arc<dyn MailSubmitter>,
        identity,
    )
    .with_upstream_sender_authority(upstream_sender_authority);
    runtime.credential_revision = credential_revision;
    runtime.dav = Some(crate::nextcloud_pim::config());
    runtime.dav_transport = Some(crate::nextcloud_pim_transport::ManagedTransport::runtime(
        engine.store().clone(),
        account_id.into(),
    ));
    engine.register_backend(account_id.to_string(), runtime);
    Ok(())
}

/// Removes registration if authenticated mailbox metadata could not be cached.
struct FirstSync<'a> {
    engine: &'a Engine,
    account_id: &'a str,
    finished: bool,
}

impl Drop for FirstSync<'_> {
    fn drop(&mut self) {
        if !self.finished {
            self.engine.unregister(self.account_id);
        }
    }
}

/// Publish authenticated mailbox metadata under the connect lock, then index
/// messages in a cancelable background job. Large mailboxes must not consume
/// the credential-authentication deadline. Progress is exposed by Mailbox/get.
async fn register_and_sync(
    engine: &Arc<Engine>,
    account_id: &str,
    backend: Arc<dyn AccountBackend>,
    submitter: mw_smtp::Submitter,
    identity: &str,
    credential_revision: Option<Vec<u8>>,
    authenticated_mailboxes: Option<Vec<RawMailbox>>,
) -> Result<(), String> {
    register(
        engine,
        account_id,
        backend.clone(),
        submitter,
        identity,
        credential_revision,
    )
    .await?;
    let mut first_sync = FirstSync {
        engine,
        account_id,
        finished: false,
    };
    let mailboxes = match authenticated_mailboxes {
        Some(mailboxes) => mailboxes,
        None => match backend.list_mailboxes().await {
            Ok(mailboxes) => mailboxes,
            Err(error) => {
                if matches!(error, mw_engine::backend::EngineError::Auth(_)) {
                    engine
                        .reject_runtime_credentials(account_id, &backend)
                        .await;
                    return Err(REJECTED_CREDENTIALS.into());
                }
                return Err(error.to_string());
            }
        },
    };
    engine
        .cache_mailbox_list(account_id, mailboxes)
        .await
        .map_err(|error| error.to_string())?;
    engine.start_initial_sync(account_id);
    first_sync.finished = true;
    Ok(())
}

/// Drop an account runtime whose first sync gave up, so the next
/// [`ensure_account`] dials a fresh connection and starts indexing again. The
/// failed job's connection is usually the thing that broke, and retrying on it
/// cannot succeed. Provider-backed (EWS) runtimes are only re-created by a
/// sign-in, so they keep the engine's in-place retry instead.
pub async fn redial_failed_initial_sync(engine: &Arc<Engine>, account_id: &str) {
    if engine.initial_sync_status(account_id) != "failed" || engine.is_plugin_backed(account_id) {
        return;
    }
    let lock = connect_lock(account_id);
    let _connecting = lock.lock().await;
    if engine.initial_sync_status(account_id) != "failed" {
        return;
    }
    match engine.store().get_account(account_id).await {
        Ok(account) if account.kind != AccountKind::Ews => {
            engine.unregister(account_id);
        }
        _ => {}
    }
}

/// Authenticate to a saved mail backend without registering or modifying an account.
pub(crate) async fn diagnostic_authenticate(
    store: &mw_store::Store,
    mut config: crate::domain_config::UpstreamConfig,
    address: &str,
    password: &str,
) -> Result<(), LoginFailure> {
    // This test checks inbound authentication, so submission transport is irrelevant.
    config.smtp = None;
    let (tls_options, _) = resolve_domain_transports(store, &mut config, address, None).await?;
    let (endpoint, protocol) = config
        .mail()
        .ok_or_else(|| LoginFailure::new(LoginFailureReason::NotConfigured))?;
    let tls = endpoint.transport_security();
    if !matches!(tls, "implicit" | "starttls") {
        return Err(LoginFailure::new(LoginFailureReason::Unsupported));
    }
    let kind = if protocol == "imap" {
        AccountKind::Imap
    } else {
        AccountKind::Pop3
    };
    let wire_username =
        config.auth_username(crate::domain_selection::ServiceRole::Mail, address)?;
    let observation = Arc::new(Mutex::new(None));
    let backend = connect_backend_unguarded(
        kind,
        endpoint.host.trim_matches(['[', ']']).trim_end_matches('.'),
        endpoint.port,
        tls,
        (&wire_username, password),
        &AccountPolicy::default(),
        BackendTransport {
            observation: observation.clone(),
            dialer: Some(endpoint_dialer(endpoint)),
            tls_options,
            auth_policy: endpoint.auth_policy(protocol)?,
        },
    )
    .await?;
    // IMAP connected and authenticated above. POP3 proves the credentials on STAT.
    if kind == AccountKind::Pop3 {
        backend.list_mailboxes().await.map_err(|error| {
            LoginFailure::from_backend(
                error,
                *observation
                    .lock()
                    .unwrap_or_else(|poison| poison.into_inner()),
            )
        })?;
    }
    Ok(())
}

/// Log in an IMAP/POP3 account: parse the URL, dial and authenticate the
/// backend, find or create the account, cache mailbox metadata and start indexing. Returns `(account_id,
/// username)` for the session cookie. Any failure is a uniform login error.
pub async fn engine_login(
    engine: &Arc<Engine>,
    server_url: &str,
    username: &str,
    password: &str,
) -> Result<(String, String), LoginFailure> {
    tokio::time::timeout(
        Duration::from_secs(25),
        engine_login_inner(engine, server_url, username, password),
    )
    .await
    .map_err(|_| LoginFailure::new(LoginFailureReason::Timeout))?
}

async fn engine_login_inner(
    engine: &Arc<Engine>,
    server_url: &str,
    username: &str,
    password: &str,
) -> Result<(String, String), LoginFailure> {
    let mut url =
        parse_mail_url(server_url).ok_or_else(|| "unrecognised mail server URL".to_string())?;
    let mut configured = crate::domain_config::upstream_for(engine.store(), username).await?;
    let binding = configured
        .as_ref()
        .map(|c| c.binding())
        .transpose()?
        .flatten();
    let (mail_tls_options, smtp_tls_options) = if let Some(config) = &mut configured {
        resolve_domain_transports(engine.store(), config, username, None).await?
    } else {
        (mw_net::TlsOptions::default(), mw_net::TlsOptions::default())
    };
    if configured
        .as_ref()
        .is_some_and(|config| config.selection.is_some() && config.mail().is_none())
    {
        return Err("no enabled mail backend is configured for this engine".into());
    }
    let domain_mail = configured.as_ref().and_then(|config| config.mail());
    let normal_host = |host: &str| {
        host.trim_matches(['[', ']'])
            .trim_end_matches('.')
            .to_ascii_lowercase()
    };
    // The dialled endpoint differs from the account identity only after failover.
    let mut connect_to = None;
    if let Some((endpoint, protocol)) = domain_mail {
        let (identity_host, identity_port) = configured
            .as_ref()
            .and_then(|c| c.mail_identity())
            .unwrap_or((&endpoint.host, endpoint.port));
        url = MailUrl {
            kind: if protocol == "imap" {
                AccountKind::Imap
            } else {
                AccountKind::Pop3
            },
            host: normal_host(identity_host),
            port: identity_port,
            tls: endpoint.transport_security().into(),
        };
        connect_to = Some((normal_host(&endpoint.host), endpoint.port));
    }
    // Deployments fronting a plaintext test server (e.g. Greenmail in CI) can
    // force the transport without changing the configured URL.
    if domain_mail.is_none()
        && let Ok(tls) = std::env::var("MW_ENGINE_TLS")
        && matches!(tls.as_str(), "implicit" | "starttls" | "plaintext")
    {
        url.tls = tls;
    }
    let mut policy = if configured.as_ref().is_some_and(|c| c.selection.is_some()) {
        AccountPolicy::default()
    } else {
        smtp_policy(&url.host)
    };
    policy.domain_binding = binding;
    let wire_username = configured
        .as_ref()
        .map(|c| c.auth_username(crate::domain_selection::ServiceRole::Mail, username))
        .transpose()?
        .unwrap_or_else(|| username.into());
    let smtp_username = configured
        .as_ref()
        .map(|c| c.auth_username(crate::domain_selection::ServiceRole::Submission, username))
        .transpose()?
        .unwrap_or_else(|| username.into());
    if let Some(smtp) = configured.as_ref().and_then(|config| config.smtp.as_ref()) {
        policy.smtp_host = smtp.host.trim_matches(['[', ']']).to_string();
        policy.smtp_port = smtp.port;
        policy.smtp_security = smtp.transport_security().into();
    }
    let creds = Credentials {
        username: username.to_string(),
        password: password.to_string(),
    };

    // Authenticate before writing anything. A refused login must leave no row
    // behind, and must not overwrite the credentials stored for an account that
    // already exists. IMAP authenticates inside `connect`; POP3 constructs without
    // dialling, so one authenticated round-trip is what proves the password.
    let observation = Arc::new(Mutex::new(None));
    let (connect_host, connect_port) = connect_to.unwrap_or_else(|| (url.host.clone(), url.port));
    let backend = connect_backend(
        url.kind,
        &connect_host,
        connect_port,
        &url.tls,
        (&wire_username, password),
        &policy,
        BackendTransport {
            observation: observation.clone(),
            dialer: domain_mail.map(|(endpoint, _)| endpoint_dialer(endpoint)),
            tls_options: mail_tls_options,
            auth_policy: domain_mail
                .map(|(endpoint, protocol)| endpoint.auth_policy(protocol))
                .transpose()?
                .flatten(),
        },
    )
    .await?;
    let authenticated_mailboxes = backend.list_mailboxes().await.map_err(|e| {
        LoginFailure::from_backend(
            e,
            *observation
                .lock()
                .unwrap_or_else(|poison| poison.into_inner()),
        )
    })?;

    // An account the admin has disabled stops here. The password has been
    // checked, so the refusal takes as long as one for a wrong password and the
    // name alone does not show the flag; nothing below runs, so the refused
    // login writes no row, re-seals no credentials and leaves no connection to
    // the mail server. The lookup is read-only: an identity with no account row
    // yet is checked under the name it was typed as.
    let known = engine
        .store()
        .account_id_by_identity(url.kind, &url.host, url.port, username)
        .await
        .map_err(|_| LoginFailure::new(LoginFailureReason::Storage))?;
    let gate = crate::account_gate::for_login(
        engine.store(),
        known.as_deref().unwrap_or(""),
        username,
        username,
    )
    .await
    .map_err(|_| LoginFailure::new(LoginFailureReason::Storage))?;
    if gate.disabled {
        if let Some(id) = &known {
            engine.unregister(id);
        }
        return Err(LoginFailure::new(LoginFailureReason::Disabled));
    }

    // Serialize credential replacement with stored reconnects for an existing account.
    let identity_lock_key = known
        .clone()
        .unwrap_or_else(|| format!("login:{}:{}:{}", url.host, url.port, username));
    let lock = connect_lock(&identity_lock_key);
    let _connecting = lock.lock().await;

    // First-sign-in rule (`signin.newUsers`): governs the creation of a NEW account
    // only. Checked under the identity lock, after the password is proved and before
    // anything is written, so a refusal leaves no row, no stored credential and no
    // registration; `backend` is dropped on return, closing its connection. A
    // concurrent sign-in that created the account while this one waited counts as
    // an existing account.
    let existing_now = known.is_some()
        || engine
            .store()
            .account_id_by_identity(url.kind, &url.host, url.port, username)
            .await
            .map_err(|_| LoginFailure::new(LoginFailureReason::Storage))?
            .is_some();
    let signin_type =
        crate::signin_policy::SigninType::for_kind(crate::signin_policy::current_kind(), url.kind);
    let spend =
        match crate::signin_policy::admit(engine.store(), username, signin_type, existing_now)
            .await
            .map_err(|_| LoginFailure::new(LoginFailureReason::Storage))?
        {
            crate::signin_policy::Admission::Admit(spend) => spend,
            crate::signin_policy::Admission::Refuse(refused) => {
                crate::signin_policy::note_refusal(&refused);
                return Err(LoginFailure::new(LoginFailureReason::NewUserRefused));
            }
        };
    if !crate::signin_policy::reserve(engine.store(), &spend)
        .await
        .map_err(|_| LoginFailure::new(LoginFailureReason::Storage))?
    {
        return Err(LoginFailure::new(LoginFailureReason::NewUserRefused));
    }

    // Find the account this identity logged in as before, or create it. The id
    // must be stable across logins: second factors, and everything else the
    // account owns, are keyed by it.
    let account_id = engine
        .store()
        .upsert_account_by_identity(
            &NewAccount {
                kind: url.kind,
                host: &url.host,
                port: url.port,
                tls: &url.tls,
                username,
                sync_policy_json: &policy.to_json(),
            },
            &creds,
        )
        .await
        .map_err(|_| LoginFailure::new(LoginFailureReason::Storage))?;
    crate::signin_policy::complete(engine.store(), &spend).await;

    let submitter = build_submitter(
        &policy,
        &smtp_username,
        password,
        configured
            .as_ref()
            .and_then(|c| c.smtp.as_ref())
            .map(|e| e.auth_policy("smtp"))
            .transpose()?
            .flatten(),
    )
    .with_tls_options(smtp_tls_options)
    .with_transport_policy(
        crate::smtp_transport_policy::for_endpoint(
            engine.store(),
            configured.as_ref().and_then(|config| config.smtp.as_ref()),
            username,
        )
        .await?,
    )
    .with_dialer(
        configured
            .as_ref()
            .and_then(|c| c.smtp.as_ref())
            .map(endpoint_dialer),
    );
    // Under the account's connect lock, so that a request for the account made
    // meanwhile (another session of it, after a restart) waits for this sync
    // instead of reading while it runs. The dial above is outside the lock.
    let new_account_lock = connect_lock(&account_id);
    let _new_account_connecting = if identity_lock_key != account_id {
        Some(new_account_lock.lock().await)
    } else {
        None
    };
    let revision = engine
        .store()
        .account_credential_revision(&account_id)
        .await
        .map_err(|_| LoginFailure::new(LoginFailureReason::Storage))?;
    let current_gate = crate::account_gate::for_account(engine.store(), &account_id)
        .await
        .map_err(|_| LoginFailure::new(LoginFailureReason::Storage))?;
    if current_gate.disabled {
        return Err(LoginFailure::new(LoginFailureReason::Disabled));
    }
    let current_binding = crate::domain_config::upstream_for(engine.store(), username)
        .await?
        .as_ref()
        .map(|configuration| configuration.binding())
        .transpose()?
        .flatten();
    if current_binding != policy.domain_binding {
        return Err("account authentication policy changed; sign in again".into());
    }
    register_and_sync(
        engine,
        &account_id,
        backend,
        submitter,
        username,
        Some(revision),
        Some(authenticated_mailboxes),
    )
    .await
    .map_err(|_| LoginFailure::new(LoginFailureReason::Sync))?;

    Ok((account_id, username.to_string()))
}

/// Original connector checks shared by fresh composite inputs. These helpers
/// inspect current data only; they neither register an account nor cache allow.
pub(crate) fn stored_credentials_rejected(account: &mw_store::Account) -> bool {
    serde_json::from_str::<serde_json::Value>(&account.sync_policy_json)
        .ok()
        .and_then(|policy| {
            policy
                .get("credential_rejected")
                .and_then(|value| value.as_bool())
        })
        .unwrap_or(false)
}
pub(crate) fn checked_account_policy(
    account: &mw_store::Account,
    configured: Option<&crate::domain_config::UpstreamConfig>,
) -> Result<AccountPolicy, String> {
    let policy = AccountPolicy::from_json(&account.sync_policy_json);
    let binding = configured
        .map(|config| config.binding())
        .transpose()?
        .flatten();
    if policy.domain_binding != binding {
        return Err("account authentication policy changed; sign in again".into());
    }
    Ok(policy)
}

pub(crate) const REJECTED_CREDENTIALS: &str = "authentication rejected; fresh sign-in required";

/// Ensure a stored account is connected in the engine, reconnecting it from its
/// sealed credentials if this process has not registered it yet (e.g. after a
/// restart). Idempotent. A disabled account is refused and not dialled.
///
/// `Ok` means the account is registered and, for an account connected by this
/// module, that authenticated mailbox metadata is ready. Message indexing may
/// continue in the background. A caller that arrives while
/// another one is connecting the account (the start-up registration, a login,
/// another request) waits for it; see `connect_lock` for why that wait cannot
/// deadlock.
pub async fn ensure_account(engine: &Arc<Engine>, account_id: &str) -> Result<(), String> {
    ensure_account_kind(engine, account_id).await.map(drop)
}

/// Return the protocol observed while authorizing and connecting this runtime.
pub(crate) async fn ensure_account_kind(
    engine: &Arc<Engine>,
    account_id: &str,
) -> Result<AccountKind, String> {
    // The lock is taken before the account is looked up, not only when it is
    // missing. Until t30 a registered account returned from here without it,
    // and the backend is registered before the first sync runs: a request made
    // in between read an empty mailbox list.
    let lock = connect_lock(account_id);
    #[cfg(test)]
    crate::request_inputs::test_control::connector_waiting();
    let _connecting = lock.lock().await;
    let inputs = crate::request_inputs::current(engine.store())
        .await
        .filter(|inputs| {
            inputs
                .source()
                .is_some_and(|source| source.account_id() == account_id)
        });
    if inputs.is_some() {
        // The connector lock can wait. Input reuse requires a NEW source read
        // after it, not the outer middleware's earlier observation.
        crate::request_inputs::connector_boundary().await?;
    }
    // A disabled account is not connected, whoever asks: a caller with no
    // session behind it (the admin metadata passthrough, start-up registration)
    // reaches this too. Unreadable flags refuse.
    let gate = crate::account_gate::for_account(engine.store(), account_id)
        .await
        .map_err(|e| e.to_string())?;
    if gate.disabled {
        return Err(format!("account {account_id} is disabled"));
    }
    let account = if let Some(inputs) = &inputs {
        inputs.consume();
        std::borrow::Cow::Borrowed(&inputs.prepared().map_err(|e| e.to_string())?.account)
    } else {
        std::borrow::Cow::Owned(
            engine
                .store()
                .get_account(account_id)
                .await
                .map_err(|e| e.to_string())?,
        )
    };
    if stored_credentials_rejected(&account) {
        return Err(REJECTED_CREDENTIALS.into());
    }
    if account.kind == AccountKind::Ews {
        if crate::domain_provider::stored_selection(engine.store(), account_id)
            .await?
            .is_none()
        {
            return Err("provider identity unavailable".into());
        }
        return if engine.is_registered(account_id) {
            Ok(account.kind)
        } else {
            Err("provider runtime unavailable; fresh sign-in required".into())
        };
    }
    let (creds, credential_revision) = if let Some(inputs) = &inputs {
        // Keep the original connector semantic point and actual authenticated
        // decryption. No plaintext account credentials enter the publisher.
        let source = inputs
            .entry
            .snapshot
            .account_credentials(engine.store())
            .map_err(|e| e.to_string())?
            .ok_or("request input credential coverage")?;
        (source.credentials().clone(), source.revision().to_vec())
    } else {
        engine
            .store()
            .account_credentials_with_revision(account_id)
            .await
            .map_err(|e| e.to_string())?
    };
    if engine.credential_revision_rejected(account_id, &credential_revision) {
        return Err(REJECTED_CREDENTIALS.into());
    }
    let mut configured = if let Some(inputs) = &inputs {
        Some(std::borrow::Cow::Borrowed(
            inputs
                .prepared()
                .map_err(|e| e.to_string())?
                .configuration
                .as_ref(),
        ))
    } else {
        crate::domain_config::upstream_for(engine.store(), &account.username)
            .await?
            .map(std::borrow::Cow::Owned)
    };
    let domain_mail = configured.as_ref().and_then(|c| c.mail());
    if let Some((endpoint, protocol)) = domain_mail
        && !(if inputs.is_some() {
            account_matches_mail_configuration(
                &account,
                &endpoint.mail_url(protocol),
                configured.as_deref(),
            )?
        } else {
            account_matches_upstream(engine.store(), &account, &endpoint.mail_url(protocol)).await?
        })
    {
        return Err("account upstream was replaced; sign in again".into());
    }
    let mut policy = match checked_account_policy(&account, configured.as_deref()) {
        Ok(policy) => policy,
        Err(error) => {
            engine.unregister(account_id);
            return Err(error);
        }
    };
    if configured
        .as_ref()
        .is_some_and(|c| c.selection.is_some() && c.mail().is_none())
    {
        return Err("no enabled mail backend is configured".into());
    }
    if engine.is_registered(account_id) {
        return Ok(account.kind);
    }
    let (mail_tls_options, smtp_tls_options) = if let Some(config) = &mut configured {
        resolve_domain_transports(
            engine.store(),
            config.to_mut(),
            &account.username,
            Some((&account.tls, &policy.smtp_security)),
        )
        .await?
    } else {
        (mw_net::TlsOptions::default(), mw_net::TlsOptions::default())
    };
    let domain_mail = configured.as_ref().and_then(|c| c.mail());
    let wire_username = configured
        .as_ref()
        .map(|c| {
            c.auth_username(
                crate::domain_selection::ServiceRole::Mail,
                &account.username,
            )
        })
        .transpose()?
        .unwrap_or_else(|| creds.username.clone());
    let smtp_username = configured
        .as_ref()
        .map(|c| {
            c.auth_username(
                crate::domain_selection::ServiceRole::Submission,
                &account.username,
            )
        })
        .transpose()?
        .unwrap_or_else(|| creds.username.clone());
    if let Some(endpoint) = configured.as_ref().and_then(|c| c.smtp.as_ref()) {
        policy.smtp_host = endpoint.host.trim_matches(['[', ']']).to_string();
        policy.smtp_port = endpoint.port;
        policy.smtp_security = endpoint.transport_security().into();
    }

    // After failover the dialled fallback differs from the stored identity.
    let (connect_host, connect_port) = match (
        configured.as_ref().and_then(|c| c.mail_primary.as_ref()),
        domain_mail,
    ) {
        (Some(_), Some((endpoint, _))) => (
            endpoint
                .host
                .trim_matches(['[', ']'])
                .trim_end_matches('.')
                .to_ascii_lowercase(),
            endpoint.port,
        ),
        _ => (account.host.clone(), account.port),
    };
    let backend = connect_backend(
        account.kind,
        &connect_host,
        connect_port,
        &account.tls,
        (&wire_username, &creds.password),
        &policy,
        BackendTransport {
            observation: Arc::new(Mutex::new(None)),
            dialer: domain_mail.map(|(endpoint, _)| endpoint_dialer(endpoint)),
            tls_options: mail_tls_options,
            auth_policy: domain_mail
                .map(|(endpoint, protocol)| endpoint.auth_policy(protocol))
                .transpose()?
                .flatten(),
        },
    )
    .await;
    let backend = match backend {
        Ok(backend) => backend,
        Err(error) => {
            if error.reason == LoginFailureReason::Auth {
                engine.remember_rejected_credential_revision(account_id, &credential_revision);
                engine
                    .store()
                    .reject_account_credential_revision(account_id, &credential_revision)
                    .await
                    .map_err(|e| e.to_string())?;
                return Err(REJECTED_CREDENTIALS.into());
            }
            return Err(error.to_string());
        }
    };
    let submitter = build_submitter(
        &policy,
        &smtp_username,
        &creds.password,
        configured
            .as_ref()
            .and_then(|c| c.smtp.as_ref())
            .map(|e| e.auth_policy("smtp"))
            .transpose()?
            .flatten(),
    )
    .with_tls_options(smtp_tls_options)
    .with_transport_policy(
        crate::smtp_transport_policy::for_endpoint(
            engine.store(),
            configured.as_ref().and_then(|config| config.smtp.as_ref()),
            &account.username,
        )
        .await?,
    )
    .with_dialer(
        configured
            .as_ref()
            .and_then(|c| c.smtp.as_ref())
            .map(endpoint_dialer),
    );
    register_and_sync(
        engine,
        account_id,
        backend,
        submitter,
        &account.username,
        Some(credential_revision),
        None,
    )
    .await?;
    Ok(account.kind)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn search_index_worker_override_reaches_both_index_constructors() {
        assert_eq!(search_writer_options(None).unwrap().indexing_workers, None);
        assert_eq!(
            search_writer_options(Some(" ")).unwrap().indexing_workers,
            None
        );
        for invalid in ["0", "4", "-1", "1.5"] {
            assert!(
                search_writer_options(Some(invalid))
                    .unwrap_err()
                    .contains("MW_SEARCH_INDEX_WORKERS")
            );
        }
        let options = search_writer_options(Some(" 1 ")).unwrap();
        let dir = tempfile::tempdir().unwrap();
        let store = mw_store::Store::open_in_memory(mw_store::ServerKey::generate())
            .await
            .unwrap();
        let memory = Engine::new_with_search_and_publication_options(
            store.clone(),
            options,
            Default::default(),
        )
        .unwrap();
        assert_eq!(memory.search().writer_configuration().indexing_workers, 1);
        let disk = open_index_dir(&store, dir.path(), options, Default::default()).unwrap();
        assert_eq!(disk.search().writer_configuration().indexing_workers, 1);
    }

    fn publication(
        db: &str,
        vars: &[(&str, &str)],
    ) -> Result<mw_engine::PublicationOptions, String> {
        let vars: HashMap<String, String> = vars
            .iter()
            .map(|(k, v)| ((*k).to_owned(), (*v).to_owned()))
            .collect();
        publication_options_from(db, |name| vars.get(name).cloned())
    }

    #[test]
    fn journal_mode_takes_an_exclusive_process_lock_and_commit_peers_defer_to_it() {
        use mw_engine::PublicationAck::{Commit, Journal};
        let dir =
            std::env::temp_dir().join(format!("mw-e4-lock-{}-{}", std::process::id(), line!()));
        std::fs::create_dir_all(&dir).unwrap();
        let db = dir.join("mail.db");
        let db = db.to_str().unwrap();
        assert_eq!(
            claim_journal_process_lock(":memory:", Journal),
            Ok(JournalLock::NotApplicable)
        );
        assert_eq!(
            claim_journal_process_lock("postgres://db/x", Commit),
            Ok(JournalLock::NotApplicable)
        );
        // Commit mode creates nothing when no journal-mode run ever happened.
        assert_eq!(
            claim_journal_process_lock(db, Commit),
            Ok(JournalLock::NotApplicable)
        );
        assert!(!std::path::Path::new(&format!("{db}.index-journal.lock")).exists());
        assert_eq!(
            claim_journal_process_lock(db, Journal),
            Ok(JournalLock::Held)
        );
        let second = claim_journal_process_lock(db, Journal).unwrap_err();
        assert!(second.contains("single-process"), "{second}");
        assert_eq!(
            claim_journal_process_lock(db, Commit),
            Ok(JournalLock::PeerOwnsJournal)
        );
        let other = dir.join("other.db");
        let other = other.to_str().unwrap();
        std::fs::write(format!("{other}.index-journal.lock"), b"").unwrap();
        assert_eq!(
            claim_journal_process_lock(other, Commit),
            Ok(JournalLock::Held)
        );
        let refused = claim_journal_process_lock(other, Journal).unwrap_err();
        assert!(refused.contains("another process holds"), "{refused}");
    }

    #[test]
    fn index_publication_env_defaults_parse_ranges_for_both_backends() {
        let defaults = publication("mail.db", &[]).unwrap();
        assert_eq!(defaults.ack, mw_engine::PublicationAck::Commit);
        assert_eq!(defaults.collection_window, Duration::from_millis(1));
        assert_eq!(defaults.max_batch_jobs, 64);
        assert_eq!(defaults.read_fence_timeout, Duration::from_secs(5));
        assert_eq!(defaults.drain_timeout, Duration::from_secs(10));
        let set = publication(
            "mail.db",
            &[
                ("MW_INDEX_PUBLICATION_ACK", " Journal "),
                ("MW_INDEX_PUBLICATION_WINDOW_MS", "0"),
                ("MW_INDEX_PUBLICATION_MAX_BATCH_JOBS", "128"),
                ("MW_INDEX_READ_FENCE_TIMEOUT_MS", "100"),
                ("MW_INDEX_PUBLICATION_DRAIN_SECS", "60"),
            ],
        )
        .unwrap();
        assert_eq!(set.ack, mw_engine::PublicationAck::Journal);
        assert_eq!(set.collection_window, Duration::ZERO);
        assert_eq!(set.max_batch_jobs, 128);
        assert_eq!(set.read_fence_timeout, Duration::from_millis(100));
        assert_eq!(set.drain_timeout, Duration::from_secs(60));
        assert!(publication("mail.db", &[("MW_INDEX_PUBLICATION_ACK", "")]).is_ok());
        for (name, bad) in [
            ("MW_INDEX_PUBLICATION_ACK", "async"),
            ("MW_INDEX_PUBLICATION_WINDOW_MS", "11"),
            ("MW_INDEX_PUBLICATION_MAX_BATCH_JOBS", "0"),
            ("MW_INDEX_PUBLICATION_MAX_BATCH_JOBS", "129"),
            ("MW_INDEX_READ_FENCE_TIMEOUT_MS", "99"),
            ("MW_INDEX_READ_FENCE_TIMEOUT_MS", "30001"),
            ("MW_INDEX_PUBLICATION_DRAIN_SECS", "61"),
            ("MW_INDEX_PUBLICATION_DRAIN_SECS", "-1"),
        ] {
            let err = publication("mail.db", &[(name, bad)]).unwrap_err();
            assert!(err.contains(name), "{err}");
        }
        let pg = publication(
            "postgres://db/mail",
            &[("MW_INDEX_PUBLICATION_ACK", "journal")],
        )
        .unwrap();
        assert_eq!(pg.ack, mw_engine::PublicationAck::Journal);
        assert!(
            publication(
                "postgresql://db/mail",
                &[("MW_INDEX_PUBLICATION_ACK", "commit")]
            )
            .is_ok()
        );
    }

    #[test]
    fn fresh_mail_configuration_checks_binding_kind_host_port_and_tls() {
        let config = crate::domain_config::UpstreamConfig::parse(
            r#"{"imap":{"host":"mail.test","port":993,"tls":"implicit"}}"#,
        )
        .unwrap();
        let mut account = mw_store::Account {
            id: "a".into(),
            kind: AccountKind::Imap,
            host: "MAIL.TEST".into(),
            port: 993,
            tls: "implicit".into(),
            username: "user@example.test".into(),
            sync_policy_json: "{}".into(),
        };
        let matches = |account: &mw_store::Account| {
            account_matches_mail_configuration(account, "imaps://mail.test:993", Some(&config))
                .unwrap()
        };
        assert!(matches(&account));
        account.host = "other.test".into();
        assert!(!matches(&account));
        account.host = "mail.test".into();
        account.port = 143;
        assert!(!matches(&account));
        account.port = 993;
        account.kind = AccountKind::Pop3;
        assert!(!matches(&account));
        account.kind = AccountKind::Imap;
        account.tls = "plaintext".into();
        assert!(!matches(&account));
        account.tls = "implicit".into();
        let mut policy = AccountPolicy::default();
        policy.domain_binding = Some("stale".into());
        account.sync_policy_json = serde_json::to_string(&policy).unwrap();
        assert!(!matches(&account));
        assert!(
            account_matches_mail_configuration(&account, "ftp://invalid", Some(&config)).is_err()
        );
    }

    #[test]
    fn parses_scheme_and_port() {
        let u = parse_mail_url("imaps://imap.example.org").unwrap();
        assert_eq!(u.kind, AccountKind::Imap);
        assert_eq!(u.port, 993);
        assert_eq!(u.tls, "implicit");

        let u = parse_mail_url("imap://host:1143").unwrap();
        assert_eq!(u.port, 1143);
        assert_eq!(u.tls, "starttls");

        let u = parse_mail_url("pop3s://pop.example.org").unwrap();
        assert_eq!(u.kind, AccountKind::Pop3);
        assert_eq!(u.port, 995);

        // Bare host defaults to IMAPS.
        assert_eq!(parse_mail_url("mail.example.org").unwrap().port, 993);
        // The host is stored in one spelling whatever case or trailing dot was typed.
        let u = parse_mail_url("IMAPS://Mail.Example.ORG.:993/").unwrap();
        assert_eq!(u.host, "mail.example.org");
        assert_eq!(u.port, 993);
        // Unknown scheme is rejected.
        assert!(parse_mail_url("ftp://x").is_none());
    }

    #[test]
    fn search_index_goes_beside_a_sqlite_file_and_nowhere_else_by_default() {
        let disk = |p: &str| SearchIndexPlace::Disk(PathBuf::from(p));
        assert_eq!(
            search_index_place("/data/mailwoman.db", None),
            disk("/data/mailwoman.db.search-index")
        );
        assert_eq!(
            search_index_place("sqlite:///data/mw.db?mode=rwc", None),
            disk("/data/mw.db.search-index")
        );
        // No local directory can be derived from these.
        for db in [
            "postgres://u:p@db/mw",
            "postgresql://db/mw",
            "sqlite::memory:",
            ":memory:",
        ] {
            assert!(
                matches!(search_index_place(db, None), SearchIndexPlace::Memory(_)),
                "{db}"
            );
        }
        // An empty or blank override is the same as none.
        assert_eq!(
            search_index_place("mailwoman.db", Some("  ")),
            disk("mailwoman.db.search-index")
        );
        // The override wins over the database path, Postgres included.
        assert_eq!(
            search_index_place("postgres://db/mw", Some("/var/lib/mw/idx")),
            disk("/var/lib/mw/idx")
        );
        assert!(matches!(
            search_index_place("/data/mailwoman.db", Some("Memory")),
            SearchIndexPlace::Memory(_)
        ));
    }

    #[test]
    fn with_the_default_off_only_an_explicit_directory_puts_the_index_on_disk() {
        assert!(matches!(
            place_with_default("/data/mailwoman.db", None, false),
            SearchIndexPlace::Memory(_)
        ));
        assert_eq!(
            place_with_default("/data/mailwoman.db", Some("/var/lib/mw/idx"), false),
            SearchIndexPlace::Disk(PathBuf::from("/var/lib/mw/idx"))
        );
        // The same path with the default on, so the flag is what decided it.
        assert!(matches!(
            place_with_default("/data/mailwoman.db", None, true),
            SearchIndexPlace::Disk(_)
        ));
    }

    #[cfg(unix)]
    #[test]
    fn the_index_directory_admits_its_owner_only() {
        use std::os::unix::fs::PermissionsExt;
        let base = std::env::temp_dir().join(format!("mw-e13-perm-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&base);
        let dir = base.join("idx");
        // Created with the mode.
        restrict_to_owner(&dir).unwrap();
        let mode = |p: &std::path::Path| std::fs::metadata(p).unwrap().permissions().mode() & 0o777;
        assert_eq!(mode(&dir), 0o700);
        // An existing, wider directory is narrowed.
        std::fs::set_permissions(&dir, std::fs::Permissions::from_mode(0o755)).unwrap();
        assert_eq!(mode(&dir), 0o755);
        restrict_to_owner(&dir).unwrap();
        assert_eq!(mode(&dir), 0o700);
        let _ = std::fs::remove_dir_all(&base);
    }
}

#[cfg(test)]
mod connect_lock_bound_tests {
    use super::*;

    /// t63 (1): keys a client can choose (the EWS login key carries the typed
    /// user name, before the password is checked) do not accumulate: an entry
    /// nobody holds is swept, a long key is stored by its digest.
    #[test]
    fn unheld_connect_locks_do_not_accumulate_and_long_keys_are_bounded() {
        let long = "x".repeat(4096);
        for n in 0..20_000 {
            drop(connect_lock(&format!("ews-login:t63-bound:{n}:{long}")));
        }
        let (entries, live) = connect_lock_entries();
        assert_eq!(live, 0);
        assert!(
            entries <= 2 * CONNECT_LOCK_SWEEP_FLOOR,
            "{entries} entries after 20,000 distinct keys"
        );
        let longest = connect_locks()
            .lock()
            .unwrap()
            .entries
            .keys()
            .map(String::len)
            .max()
            .unwrap_or(0);
        assert!(
            longest <= CONNECT_LOCK_KEY_MAX,
            "longest stored key {longest}"
        );
    }

    /// The exclusion is unchanged: callers holding or awaiting the lock of one
    /// key share one mutex; a long key and its digest are the same lock.
    #[tokio::test]
    async fn holders_of_one_key_share_one_lock() {
        let key = format!("t63-share-{}", "y".repeat(CONNECT_LOCK_KEY_MAX + 1));
        let first = connect_lock(&key);
        let held = first.lock().await;
        let second = connect_lock(&key);
        assert!(Arc::ptr_eq(&first, &second));
        assert!(second.try_lock().is_err(), "held by the first caller");
        drop(held);
        drop((first, second));
        let third = connect_lock(&key);
        assert!(third.try_lock().is_ok());
    }
}

#[cfg(test)]
mod upstream_breaker_tests {
    use super::*;

    /// t63 item 0: a host that failed is held back with a growing back-off
    /// (capped), a success clears it, and a held-back host fails at once.
    #[tokio::test]
    async fn failures_hold_a_host_back_and_success_clears_it() {
        let host = format!("breaker-{}.invalid", uuid::Uuid::new_v4().simple());
        assert!(upstream_held_back(AccountKind::Imap, &host, 993).is_none());
        record_upstream(AccountKind::Imap, &host, 993, true);
        let first = upstream_held_back(AccountKind::Imap, &host, 993).expect("held back");
        record_upstream(AccountKind::Imap, &host, 993, true);
        let second = upstream_held_back(AccountKind::Imap, &host, 993).expect("held back");
        assert!(second > first, "the back-off grows");
        for _ in 0..20 {
            record_upstream(AccountKind::Imap, &host, 993, true);
        }
        let capped = upstream_held_back(AccountKind::Imap, &host, 993).unwrap();
        assert!(capped <= std::time::Instant::now() + BREAKER_MAX);
        // Another port of the same host is its own entry.
        assert!(upstream_held_back(AccountKind::Imap, &host, 143).is_none());
        let started = std::time::Instant::now();
        let failed = connect_backend(
            AccountKind::Imap,
            &host,
            993,
            "implicit",
            ("u", "p"),
            &AccountPolicy::default(),
            BackendTransport {
                dialer: None,
                tls_options: Default::default(),
                observation: Arc::new(Mutex::new(None)),
                auth_policy: None,
            },
        )
        .await;
        assert!(matches!(failed, Err(failure) if failure.reason == LoginFailureReason::Connect));
        assert!(
            started.elapsed() < Duration::from_millis(100),
            "no dial while held back"
        );
        record_upstream(AccountKind::Imap, &host, 993, false);
        assert!(upstream_held_back(AccountKind::Imap, &host, 993).is_none());
    }

    #[test]
    fn tracked_hosts_are_bounded() {
        for n in 0..(BREAKER_HOSTS + 500) {
            record_upstream(AccountKind::Pop3, &format!("bound-{n}.invalid"), 995, true);
        }
        assert!(upstream_breaker_counts().0 <= BREAKER_HOSTS);
    }
}
