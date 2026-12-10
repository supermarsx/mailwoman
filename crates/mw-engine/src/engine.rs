//! The orchestrator: a registry of connected accounts plus the sync engine that
//! keeps the local `mw-store` cache fresh (plan §0, §1.6–§1.8).
//!
//! The engine never talks a wire protocol itself — it drives whatever
//! [`AccountBackend`] it was handed. Backends speak in raw server coordinates
//! ([`MessageRef`]); the engine maps those to/from the store's opaque stable ids
//! and never leaks a UID up to the JMAP surface.

use std::collections::HashMap;
use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use mw_store::{MailboxUpsert, MessageUpsert, Store};
use tokio::sync::{broadcast, watch};

#[path = "date_upgrade.rs"]
mod date_upgrade;
#[path = "postgres_watch.rs"]
mod postgres_watch;

use crate::account::AccountRuntime;
use crate::backend::{
    AccountBackend, ChangeEvent, ChangeSink, EngineError, MessageRef, RawMailbox, RawMessage,
    Result, SyncCursor, WatchHandle,
};
use crate::change::{ChangeOp, ChangeType, StateChange};
use crate::mapping::{
    cached_flags_match, cursor_from_json, cursor_to_json, flags_to_json, flags_to_keywords,
    initial_cursor, role_to_store,
};
use crate::search_index;
use crate::thread::{self, Message as ThreadMessage};

/// What one `Email/set` update changed about a message, as far as the search
/// index is concerned (26.20 `t22-e3s`).
///
/// `None` means "this update did not touch that field", which is what lets
/// [`Engine::reindex_messages`] patch the indexed document instead of re-reading
/// the message: a keywords-only patch must not have to load `message_meta` to
/// discover a `pinned` value it did not change.
pub(crate) struct IndexPatch {
    pub(crate) stable_id: String,
    /// The full flag set now stored for the message, if the update wrote flags.
    pub(crate) flags: Option<Vec<crate::backend::Flag>>,
    /// The pinned state now stored, if the update wrote engine-local metadata.
    pub(crate) pinned: Option<bool>,
    /// Active reminder presence, when an engine-local metadata patch wrote it.
    pub(crate) follow_up: Option<bool>,
    /// Email state committed by the relocation, if the patch moved the message.
    ///
    /// Such an id still needs its keywords patched into the index — `move_email`
    /// re-keys only the mailbox via [`mw_search::Index::relocate`], which
    /// reconstructs from the stored `doc_json` and therefore preserves whatever
    /// keywords the document already had. But it must **not** contribute the
    /// batch's change-log row, because `move_email` already recorded its own.
    pub(crate) move_state: Option<u64>,
}

impl IndexPatch {
    fn apply(&self, doc: &mut mw_search::IndexDoc) {
        let reminder = doc
            .keywords
            .iter()
            .any(|keyword| keyword == mw_search::KW_FOLLOWUP_ACTIVE);
        let derived: Vec<String> = doc
            .keywords
            .iter()
            .filter(|keyword| {
                keyword.starts_with("$mw-mention:")
                    || keyword.starts_with("$list:")
                    || keyword.starts_with("$supersedes:")
                    || keyword.as_str() == mw_search::KW_PRIORITY_HIGH
                    || keyword.as_str() == mw_search::KW_PRIORITY_LOW
            })
            .cloned()
            .collect();
        if let Some(flags) = &self.flags {
            doc.keywords = flags_to_keywords(flags).into_keys().collect();
        }
        doc.keywords
            .retain(|keyword| keyword != mw_search::KW_FOLLOWUP_ACTIVE);
        if self.flags.is_some() {
            doc.keywords.extend(derived);
        }
        if self.follow_up.unwrap_or(reminder) {
            doc.keywords.push(mw_search::KW_FOLLOWUP_ACTIVE.into());
        }
        if let Some(pinned) = self.pinned {
            doc.pinned = pinned;
        }
    }
}

#[cfg(test)]
mod followup_index_patch_tests {
    use super::IndexPatch;
    #[test]
    fn flag_updates_preserve_reminder_and_mentions_while_metadata_updates_can_clear_reminder() {
        let mut doc = mw_search::IndexDoc {
            keywords: vec![
                mw_search::KW_FOLLOWUP_ACTIVE.into(),
                "$mw-mention:alice@example.org".into(),
                "$seen".into(),
            ],
            ..Default::default()
        };
        IndexPatch {
            stable_id: "id".into(),
            flags: Some(vec![]),
            pinned: None,
            follow_up: None,
            move_state: None,
        }
        .apply(&mut doc);
        assert_eq!(
            doc.keywords,
            vec![
                "$mw-mention:alice@example.org",
                mw_search::KW_FOLLOWUP_ACTIVE
            ]
        );
        IndexPatch {
            stable_id: "id".into(),
            flags: None,
            pinned: None,
            follow_up: Some(false),
            move_state: None,
        }
        .apply(&mut doc);
        assert_eq!(doc.keywords, vec!["$mw-mention:alice@example.org"]);
        IndexPatch {
            stable_id: "id".into(),
            flags: None,
            pinned: None,
            follow_up: Some(true),
            move_state: None,
        }
        .apply(&mut doc);
        assert!(
            doc.keywords
                .iter()
                .any(|value| value == mw_search::KW_FOLLOWUP_ACTIVE)
        );
    }
    #[test]
    fn flag_updates_preserve_priority_list_and_supersedes_index_only_keywords() {
        let mut doc = mw_search::IndexDoc {
            keywords: vec![
                mw_search::KW_PRIORITY_HIGH.into(),
                "$list:news.example".into(),
                "$supersedes:old@example.org".into(),
                "$seen".into(),
            ],
            ..Default::default()
        };
        IndexPatch {
            stable_id: "id".into(),
            flags: Some(vec![]),
            pinned: None,
            follow_up: None,
            move_state: None,
        }
        .apply(&mut doc);
        assert_eq!(
            doc.keywords,
            vec![
                mw_search::KW_PRIORITY_HIGH,
                "$list:news.example",
                "$supersedes:old@example.org"
            ]
        );
    }
}

/// t63: most messages per sync fetch command.
const FETCH_BATCH_MESSAGES: usize = 64;
/// t63: most bytes (of reported size) per sync fetch command.
const FETCH_BATCH_BYTES: u64 = 32 * 1024 * 1024;
/// t63: what a message of unreported size counts toward FETCH_BATCH_BYTES.
const FETCH_UNKNOWN_SIZE_COST: u64 = 256 * 1024;

/// Small deliveries avoid a handoff to the blocking pool.
pub(crate) const BLOCKING_MIME_BYTES: usize = 64 * 1024;

fn mime_slots() -> &'static tokio::sync::Semaphore {
    static SLOTS: std::sync::OnceLock<tokio::sync::Semaphore> = std::sync::OnceLock::new();
    SLOTS.get_or_init(|| {
        tokio::sync::Semaphore::new(std::thread::available_parallelism().map_or(1, usize::from))
    })
}

pub(crate) async fn mime_permit() -> tokio::sync::SemaphorePermit<'static> {
    mime_slots()
        .acquire()
        .await
        .expect("MIME worker semaphore is never closed")
}

pub(crate) async fn parse_delivery(raw: Vec<u8>) -> Result<(Vec<u8>, mw_mime::Parsed)> {
    let large = raw.len() >= BLOCKING_MIME_BYTES;
    let parse = move || {
        let parsed = mw_mime::parse(&raw).map_err(|e| {
            tracing::warn!("skipping unparseable message: {e}");
            EngineError::Protocol(format!("mime parse: {e}"))
        })?;
        Ok((raw, parsed))
    };
    if !large {
        return parse();
    }
    let slot = mime_permit().await;
    tokio::task::spawn_blocking(move || {
        let _slot = slot;
        parse()
    })
    .await
    .map_err(|e| EngineError::Protocol(format!("delivery MIME worker failed: {e}")))?
}

#[cfg(test)]
mod mime_worker_tests {
    use super::*;

    #[tokio::test]
    async fn large_delivery_waits_for_mime_capacity_and_keeps_its_raw_allocation() {
        let raw = |body_len: usize| {
            let mut bytes = b"Subject: admitted\r\n\r\n".to_vec();
            bytes.resize(bytes.len() + body_len, b'a');
            bytes
        };
        let capacity = std::thread::available_parallelism().map_or(1, usize::from) as u32;
        let held = mime_slots().acquire_many(capacity).await.unwrap();
        let large = raw(BLOCKING_MIME_BYTES);
        let address = large.as_ptr() as usize;
        let mut large = Box::pin(parse_delivery(large));
        {
            let mut cx = std::task::Context::from_waker(std::task::Waker::noop());
            assert!(large.as_mut().poll(&mut cx).is_pending());
            let mut small = Box::pin(parse_delivery(raw(10)));
            assert!(matches!(
                small.as_mut().poll(&mut cx),
                std::task::Poll::Ready(Ok(_))
            ));
        }
        drop(held);
        let (raw, parsed) = large.await.unwrap();
        assert_eq!(raw.as_ptr() as usize, address);
        assert_eq!(parsed.email.subject.as_deref(), Some("admitted"));
    }
}

/// The engine: one local store plus a registry of live account backends.
///
/// Cloneable-by-`Arc` at the call sites that need `'static` tasks (change
/// ingestion); the struct itself is shared behind an `Arc<Engine>` by the server.
pub struct Engine {
    store: Store,
    accounts: Mutex<HashMap<String, AccountRuntime>>,
    reader_bodies: Mutex<HashMap<(String, String), std::sync::Weak<ReaderBodyWork>>>,
    pub(crate) search_fallback: crate::search_fallback::Flights,
    pub(crate) attachment_repairs: crate::attachment_metadata::AttachmentRepairs,
    pub(crate) search_ram: Arc<crate::search_ram::SearchRam>,
    pim_controls: Mutex<HashMap<String, std::sync::Weak<crate::pim::schedule::SyncControl>>>,
    rejected_credential_revisions: Mutex<HashMap<String, Vec<u8>>>,
    cached_date_upgrade: date_upgrade::DateUpgrade,
    /// Realtime change fan-out (plan §1.2, §2.2). `start_watch` broadcasts a
    /// `StateChange` after each resync (e9); `mw-server` (e10) subscribes per
    /// session to feed `/jmap/ws` + `/jmap/eventsource`.
    changes: broadcast::Sender<StateChange>,
    /// The engine-side full-text index (plan §1.1). Written at [`Engine::ingest`],
    /// re-keyed at move, deleted at expunge. Shared behind an `Arc` so the
    /// dispatcher/query paths can hold it cheaply.
    search: Arc<mw_search::Index>,
    pub(crate) index_publisher: crate::index_publication::Publisher,
    pub(crate) prepared_mail: Arc<crate::mail_data_publication::PreparedMail>,
    /// Guards the single delayed dispatcher task (undo-send + snooze, §1.3/§1.5).
    dispatcher_started: AtomicBool,
    /// Confirmed SMTP acceptances awaiting persistence, scoped to this store/runtime.
    pub(crate) accepted_submissions: Mutex<HashMap<String, String>>,
    /// V6 additive hooks (plan §3 e10): the layered cache used for cache-aside
    /// on the read paths, the zero-access posture source, and the audit/webhook
    /// feed. Inert (no cache, standard posture, no feed) until e11 (MOUNT) calls
    /// [`Engine::attach_v6`], so the V5 path is byte-unchanged.
    pub(crate) v6: Arc<std::sync::RwLock<crate::v6::V6Hooks>>,
    /// V7 additive hooks (plan §3 e8): the GAL address-book source, the bridge
    /// optional-capability source (reactions/voting/recall/focused-sync), the
    /// Assist hook, and the plugin-backed-account registry. Inert (no directory,
    /// no bridge caps, no assist, no plugin backends) until e14 (MOUNT) calls
    /// [`Engine::attach_v7`] / [`Engine::register_plugin_backend`], so the
    /// non-plugin/non-directory path is byte-unchanged.
    pub(crate) v7: std::sync::RwLock<crate::v7::V7Hooks>,
    /// A8 (26.19): the optional embedding provider backing opt-in semantic
    /// re-rank. `None` — the default, and what every deployment without a
    /// configured Assist embedding endpoint keeps — means `Email/query` never
    /// enters the re-rank path at all, so the search path is byte-identical to
    /// 26.18. `mw-server` injects one at mount via [`Engine::attach_embeddings`].
    embeddings: std::sync::RwLock<Option<Arc<dyn crate::search_semantic::EmbeddingProvider>>>,
    /// The directory the search index persists to, when it was opened with
    /// [`Engine::open_with_search`]; `None` for an in-RAM index.
    search_dir: Option<PathBuf>,
    /// Single-flight guard and progress counters for a search-index rebuild.
    pub(crate) index_rebuild: IndexRebuild,
    /// Held while a default calendar, task list or address book is looked up
    /// again and created ([`Engine::default_collections_lock`]).
    default_collections: tokio::sync::Mutex<()>,
    /// Sync and send telemetry for the admin Health panel (t103).
    pub(crate) sync_health: crate::sync_health::SyncHealth,
    /// Catch-up pass period in milliseconds ([`CATCHUP_INTERVAL`]); tests shorten it.
    catchup_interval_ms: AtomicU64,
}

/// Per-message cold work. Only locks are shared; every caller obtains bytes
/// from its own account-scoped read. A hydration may itself need a refetch.
#[derive(Default)]
pub(crate) struct ReaderBodyWork {
    fetch: tokio::sync::Mutex<()>,
    pub(crate) hydrate: tokio::sync::Mutex<()>,
    pub(crate) attachment_repair: std::sync::atomic::AtomicBool,
    pub(crate) list_projection_repair: std::sync::atomic::AtomicBool,
}

/// State of the one search-index rebuild that may run at a time
/// ([`crate::maintenance`]).
#[derive(Default)]
pub(crate) struct IndexRebuild {
    /// Held for the length of a rebuild; a second caller is refused.
    pub(crate) lock: tokio::sync::Mutex<()>,
    pub(crate) running: AtomicBool,
    /// Stored messages processed so far by the running (or last) rebuild.
    pub(crate) done: AtomicU64,
    /// Stored messages the running (or last) rebuild set out to process.
    pub(crate) total: AtomicU64,
    /// Persistent indexes can reopen with stale IDs even at the right count.
    membership_pending: AtomicBool,
    verified_accounts: Mutex<std::collections::HashSet<String>>,
}

impl IndexRebuild {
    pub(crate) fn membership_validation_pending(&self) -> bool {
        self.membership_pending.load(Ordering::Acquire)
    }

    pub(crate) fn membership_verified(&self, account: &str) -> bool {
        !self.membership_validation_pending()
            || self
                .verified_accounts
                .lock()
                .is_ok_and(|verified| verified.contains(account))
    }

    pub(crate) fn record_membership(&self, account: &str, matches: bool) {
        if self.membership_validation_pending()
            && let Ok(mut verified) = self.verified_accounts.lock()
        {
            if matches {
                verified.insert(account.to_owned());
            } else {
                verified.remove(account);
            }
        }
    }

    pub(crate) fn finish_membership_validation(&self) {
        self.membership_pending.store(false, Ordering::Release);
        if let Ok(mut verified) = self.verified_accounts.lock() {
            verified.clear();
        }
    }
}

impl Engine {
    /// Build an engine over an open store with an in-RAM search index. The
    /// index starts empty in every process; nothing here fills it from the
    /// store. A caller that wants existing mail searchable runs
    /// [`Engine::reconcile_search_index`], as `mw-server` does at start-up.
    pub fn new(store: Store) -> Self {
        let search = Arc::new(
            mw_search::Index::open_in_ram().expect("in-RAM search index construction cannot fail"),
        );
        Self::with_search(store, search)
    }

    /// Build an engine over a persistent index rooted at `dir`. The index holds
    /// encrypted message terms; its key is derived from the store server key.
    pub fn open_with_search(store: Store, dir: &Path) -> Result<Self> {
        Self::open_with_search_options(store, dir, mw_search::WriterOptions::default())
    }

    /// Persistent encrypted search with explicit constructor resource options.
    pub fn open_with_search_options(
        store: Store,
        dir: &Path,
        options: mw_search::WriterOptions,
    ) -> Result<Self> {
        Self::open_with_search_and_publication_options(
            store,
            dir,
            options,
            crate::PublicationOptions::default(),
        )
    }

    /// [`Engine::new`] with explicit index publication options.
    pub fn new_with_publication_options(
        store: Store,
        publication: crate::PublicationOptions,
    ) -> Result<Self> {
        Self::new_with_search_and_publication_options(store, Default::default(), publication)
    }

    /// In-memory search with explicit writer and publication options.
    pub fn new_with_search_and_publication_options(
        store: Store,
        writer: crate::SearchWriterOptions,
        publication: crate::PublicationOptions,
    ) -> Result<Self> {
        let search = mw_search::Index::open_in_ram_with_writer_options(writer)
            .map_err(|error| EngineError::Protocol(format!("open memory search index: {error}")))?;
        Self::with_search_and_publication_options(store, Arc::new(search), publication)
    }

    /// [`Engine::open_with_search`] with explicit index publication options.
    pub fn open_with_search_and_publication(
        store: Store,
        dir: &Path,
        publication: crate::PublicationOptions,
    ) -> Result<Self> {
        Self::open_with_search_and_publication_options(
            store,
            dir,
            mw_search::WriterOptions::default(),
            publication,
        )
    }

    /// Persistent encrypted search with explicit writer and publication options.
    pub fn open_with_search_and_publication_options(
        store: Store,
        dir: &Path,
        options: mw_search::WriterOptions,
        publication: crate::PublicationOptions,
    ) -> Result<Self> {
        let search = mw_search::Index::open_sealed_with_writer_options(
            dir,
            store.search_file_key(),
            options,
        )
        .map_err(|e| EngineError::Protocol(format!("open search index: {e}")))?;
        let membership_pending = search.num_docs() != 0;
        let mut engine =
            Self::with_search_and_publication_options(store, Arc::new(search), publication)?;
        engine.search_dir = Some(dir.to_path_buf());
        engine
            .index_rebuild
            .membership_pending
            .store(membership_pending, Ordering::Release);
        Ok(engine)
    }

    /// Build an engine over an explicit search index (tests / custom wiring).
    pub fn with_search(store: Store, search: Arc<mw_search::Index>) -> Self {
        Self::with_search_and_publication_options(
            store,
            search,
            crate::PublicationOptions::default(),
        )
        .expect("static bounded index publication options are valid")
    }

    pub fn with_search_and_publication_options(
        store: Store,
        search: Arc<mw_search::Index>,
        options: crate::PublicationOptions,
    ) -> Result<Self> {
        let (changes, _rx) = broadcast::channel(256);
        let hooks = Arc::new(std::sync::RwLock::new(crate::v6::V6Hooks::default()));
        let index_publisher = crate::index_publication::Publisher::new(
            store.clone(),
            search.clone(),
            hooks.clone(),
            options,
        )?;
        Ok(Self {
            store,
            accounts: Mutex::new(HashMap::new()),
            reader_bodies: Mutex::new(HashMap::new()),
            search_fallback: Default::default(),
            attachment_repairs: Default::default(),
            search_ram: Default::default(),
            pim_controls: Mutex::new(HashMap::new()),
            rejected_credential_revisions: Mutex::new(HashMap::new()),
            cached_date_upgrade: date_upgrade::DateUpgrade::default(),
            changes,
            search,
            index_publisher,
            prepared_mail: Arc::new(Default::default()),
            search_dir: None,
            index_rebuild: IndexRebuild::default(),
            default_collections: tokio::sync::Mutex::new(()),
            sync_health: Default::default(),
            dispatcher_started: AtomicBool::new(false),
            accepted_submissions: Mutex::new(HashMap::new()),
            v6: hooks,
            v7: std::sync::RwLock::new(crate::v7::V7Hooks::default()),
            embeddings: std::sync::RwLock::new(None),
            catchup_interval_ms: AtomicU64::new(CATCHUP_INTERVAL.as_millis() as u64),
        })
    }

    fn catchup_interval(&self) -> Duration {
        Duration::from_millis(
            self.catchup_interval_ms
                .load(std::sync::atomic::Ordering::Relaxed),
        )
    }

    #[cfg(test)]
    pub(crate) fn set_catchup_interval(&self, interval: Duration) {
        self.catchup_interval_ms.store(
            interval.as_millis() as u64,
            std::sync::atomic::Ordering::Relaxed,
        );
    }

    pub fn index_publication_status(&self) -> crate::PublicationStatus {
        self.index_publisher.status()
    }
    pub(crate) fn index_publication_poisoned(&self) -> bool {
        self.index_publisher.is_poisoned()
    }
    pub(crate) async fn reserve_index_publication(
        &self,
        account: &str,
        slots: usize,
    ) -> Result<crate::index_publication::PublicationTicket> {
        self.index_publisher.reserve(account, slots).await
    }
    pub async fn recover_index_publication(&self) -> Result<()> {
        self.index_publisher.recover().await
    }
    /// Startup hook: reconcile the publication journal with the configured
    /// acknowledgement mode (see [`crate::PublicationAck`]). Journal mode: enables
    /// trigger capture (an error on PostgreSQL), replays leftover rows, then
    /// serves fenced index reads and starts the journal sweeper. Commit mode:
    /// replays and disables a journal left by an earlier journal-mode run; two
    /// reads otherwise. Call once, before serving traffic when possible; until it
    /// has run in journal mode, `Email/set` still awaits the index and
    /// index-backed reads are refused after the read-fence timeout.
    pub async fn start_index_publication(&self) -> Result<crate::JournalStartup> {
        self.index_publisher.start_journal().await
    }
    /// Shutdown hook: close index publication admission and wait (at most the
    /// configured `drain_timeout`) for accepted jobs. `true` when drained.
    /// Undrained jobs' journal rows are replayed at the next start.
    pub async fn drain_index_publication(&self) -> bool {
        self.index_publisher
            .drain(self.index_publisher.drain_timeout())
            .await
    }
    /// [`Engine::drain_index_publication`] with an explicit deadline.
    pub async fn drain_index_publication_within(&self, timeout: std::time::Duration) -> bool {
        self.index_publisher.drain(timeout).await
    }
    /// Current journal row count (one SQL read). Index readiness requires 0.
    pub async fn index_publication_journal_rows(&self) -> Result<u64> {
        self.index_publisher.journal_rows().await
    }
    /// Read-your-writes fence before an index-backed read of `account`; a no-op
    /// in commit mode. See `Publisher::read_fence`.
    pub(crate) async fn index_read_fence(&self, account: &str) -> Result<()> {
        self.index_publisher.read_fence(account).await
    }
    #[cfg(test)]
    pub(crate) fn set_publication_test_hook(
        &self,
        hook: Option<crate::index_publication::PublicationTestHook>,
    ) {
        self.index_publisher.set_test_hook(hook);
    }

    /// The underlying store (so the server can persist accounts/sessions).
    pub fn store(&self) -> &Store {
        &self.store
    }

    pub(crate) fn reader_body_work(&self, account: &str, id: &str) -> Arc<ReaderBodyWork> {
        let key = (account.to_owned(), id.to_owned());
        let mut bodies = self.reader_bodies.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(work) = bodies.get(&key).and_then(std::sync::Weak::upgrade) {
            return work;
        }
        if bodies.len() == bodies.capacity() {
            bodies.retain(|_, work| work.strong_count() > 0);
        }
        let work = Arc::new(ReaderBodyWork::default());
        bodies.insert(key, Arc::downgrade(&work));
        work
    }

    /// The engine-side full-text index (plan §1.1).
    pub fn search(&self) -> &mw_search::Index {
        &self.search
    }

    /// The search index as a shared handle (A8: the re-rank pass reads indexed
    /// document text from it inside spawned tasks).
    pub fn search_handle(&self) -> &Arc<mw_search::Index> {
        &self.search
    }

    /// Where the search index persists, or `None` when it lives in RAM.
    pub fn search_index_dir(&self) -> Option<&Path> {
        self.search_dir.as_deref()
    }

    /// The ids of every account registered in this engine right now.
    pub(crate) fn registered_accounts(&self) -> Vec<String> {
        self.accounts
            .lock()
            .expect("accounts lock")
            .keys()
            .cloned()
            .collect()
    }

    /// Attach (or clear, with `None`) the embedding provider that backs opt-in
    /// semantic re-rank (A8). Additive and idempotent: `mw-server` calls this at
    /// mount when — and only when — Assist is enabled with the `search-semantic`
    /// capability granted. Until it does, `Email/query` never reaches the re-rank
    /// path and the search behaviour is exactly the previous release's.
    pub fn attach_embeddings(
        &self,
        provider: Option<Arc<dyn crate::search_semantic::EmbeddingProvider>>,
    ) {
        *self.embeddings.write().expect("embeddings lock") = provider;
    }

    /// The attached embedding provider, if any (A8).
    pub fn embedding_provider(&self) -> Option<Arc<dyn crate::search_semantic::EmbeddingProvider>> {
        self.embeddings
            .read()
            .expect("embeddings lock")
            .as_ref()
            .map(Arc::clone)
    }

    /// The broadcast sender (used by [`crate::state`] to fan out `StateChange`).
    pub(crate) fn changes_tx(&self) -> &broadcast::Sender<StateChange> {
        &self.changes
    }

    /// Serialises the creation of an account's default collections
    /// (`ensure_default_calendar`, `ensure_default_address_book`). One lock for
    /// every account: it is taken only when a list found no default, which
    /// happens once per account and kind unless the user destroys the default.
    pub(crate) fn default_collections_lock(&self) -> &tokio::sync::Mutex<()> {
        &self.default_collections
    }

    /// The dispatcher-started guard (used by [`crate::dispatcher`]).
    pub(crate) fn dispatcher_started(&self) -> &AtomicBool {
        &self.dispatcher_started
    }

    /// Subscribe to the realtime `StateChange` stream (plan §2.2). Each
    /// authenticated WS/SSE session in `mw-server` (e10) holds one receiver.
    pub fn subscribe(&self) -> broadcast::Receiver<StateChange> {
        self.changes.subscribe()
    }

    /// Register (or replace) a connected account's runtime.
    pub fn register_backend(&self, account_id: impl Into<String>, mut runtime: AccountRuntime) {
        let account_id = account_id.into();
        let transport = runtime
            .original_submitter
            .get_or_insert_with(|| runtime.submitter.clone())
            .clone();
        runtime.submitter = Arc::new(crate::header_privacy::HeaderPrivacySubmitter::new(
            self.store.clone(),
            account_id.clone(),
            transport,
        ));
        {
            let mut controls = self.pim_controls.lock().expect("PIM controls");
            controls.retain(|_, control| control.strong_count() > 0);
            if let Some(control) = controls.get(&account_id).and_then(std::sync::Weak::upgrade) {
                runtime.pim_sync = control;
            }
            controls.insert(account_id.clone(), Arc::downgrade(&runtime.pim_sync));
        }
        if let Some(previous) = self
            .accounts
            .lock()
            .expect("accounts lock")
            .insert(account_id, runtime)
        {
            previous.initial_sync.cancel();
        }
    }

    /// Current runtime proofs for automatic cache expiry. Persisted account kind
    /// alone never grants permission to delete a cached original.
    pub fn body_refetchable_accounts(&self) -> Vec<String> {
        self.accounts
            .lock()
            .expect("accounts lock")
            .iter()
            .filter(|(_, runtime)| runtime.backend.supports_cached_body_refetch())
            .map(|(account, _)| account.clone())
            .collect()
    }
    pub(crate) async fn record_cached_body_uses(&self, account: &str, ids: &[&str]) -> Result<()> {
        if self
            .runtime(account)
            .is_some_and(|runtime| runtime.backend.supports_cached_body_refetch())
        {
            self.store
                .record_refetchable_cached_body_uses(account, ids)
                .await?;
        }
        Ok(())
    }

    /// Install a guarded transport without replacing mailbox state or watch handles.
    pub fn configure_dav_transport(
        &self,
        account: &str,
        config: mw_dav::DavConfig,
        transport: Arc<dyn mw_dav::DavTransport>,
    ) {
        if let Some(runtime) = self
            .accounts
            .lock()
            .expect("accounts lock")
            .get_mut(account)
        {
            runtime.dav = Some(config);
            runtime.dav_transport = Some(transport);
        }
    }

    /// Explicit bounded caller-driven refresh of all configured PIM collections.
    pub fn pim_sync_due(&self, account: &str, interval: Duration) -> bool {
        self.runtime(account)
            .is_some_and(|rt| rt.pim_sync.due(interval))
    }

    pub async fn sync_current_pim(&self, account: &str) -> Result<()> {
        let runtime = self.require_runtime(account)?;
        let mut run = runtime.pim_sync.begin().await;
        let selected = self
            .store()
            .active_nextcloud_pim_bindings(account)
            .await?
            .into_iter()
            .map(|binding| binding.collection_id)
            .collect();
        self.sync_pim_selected(account, &runtime, Some(&selected))
            .await?;
        run.succeeded();
        Ok(())
    }

    /// Reject only the worker and credential revision that actually failed.
    pub async fn reject_runtime_credentials(
        &self,
        account_id: &str,
        backend: &Arc<dyn AccountBackend>,
    ) {
        let runtime = self
            .runtime(account_id)
            .filter(|rt| Arc::ptr_eq(&rt.backend, backend));
        if let Some(runtime) = runtime {
            self.reject_observed_runtime(account_id, &runtime).await;
        }
    }

    /// A late provider reply belongs to the registration that sent the request.
    async fn reject_observed_runtime(&self, account_id: &str, expected: &AccountRuntime) {
        if self
            .require_runtime_generation(account_id, expected)
            .is_err()
        {
            return;
        }
        if let Some(revision) = &expected.credential_revision {
            self.remember_rejected_credential_revision(account_id, revision);
            let _ = self
                .store
                .reject_account_credential_revision(account_id, revision)
                .await;
        }
        let mut accounts = self.accounts.lock().expect("accounts lock");
        if accounts
            .get(account_id)
            .is_some_and(|rt| Arc::ptr_eq(&rt.initial_sync, &expected.initial_sync))
            && let Some(previous) = accounts.remove(account_id)
        {
            previous.initial_sync.cancel();
        }
    }

    /// Remember a rejected opaque revision before attempting its durable marker.
    pub fn remember_rejected_credential_revision(&self, account_id: &str, revision: &[u8]) {
        self.rejected_credential_revisions
            .lock()
            .expect("credential rejection lock")
            .insert(account_id.to_owned(), revision.to_vec());
    }

    /// In-process fail-closed guard if persisting a rejection encounters a store failure.
    pub fn credential_revision_rejected(&self, account_id: &str, revision: &[u8]) -> bool {
        self.rejected_credential_revisions
            .lock()
            .expect("credential rejection lock")
            .get(account_id)
            .is_some_and(|saved| saved == revision)
    }

    /// A message the sync does not download because it exceeds the size limit
    /// (t63): counted in the sync health (admin Health panel) and logged.
    fn report_too_large(&self, account_id: &str, reference: &MessageRef, size: u64) {
        let mailbox = match reference {
            MessageRef::Imap { mailbox, .. } => mailbox.name.as_str(),
            MessageRef::Pop3 { .. } => "INBOX",
            MessageRef::Plugin { .. } => "",
        };
        tracing::warn!(
            "account {account_id}: a message in {mailbox:?} of about {size} bytes exceeds the upstream message size limit and was not downloaded"
        );
        self.sync_health
            .record_skipped_too_large(account_id, size, mailbox);
    }

    /// Whether an account is currently connected in this engine.
    pub fn is_registered(&self, account_id: &str) -> bool {
        self.accounts
            .lock()
            .expect("accounts lock")
            .contains_key(account_id)
    }

    /// Drop an account's runtime (stopping any watch loop on the last `Arc`).
    pub fn unregister(&self, account_id: &str) -> Option<AccountRuntime> {
        let previous = self
            .accounts
            .lock()
            .expect("accounts lock")
            .remove(account_id);
        if let Some(runtime) = &previous {
            runtime.initial_sync.cancel();
        }
        self.sync_health.forget(account_id);
        previous
    }

    /// Snapshot an account's runtime out of the registry (cheap `Arc` clone) so
    /// callers hold no lock across an `await`.
    pub(crate) fn runtime(&self, account_id: &str) -> Option<AccountRuntime> {
        self.accounts
            .lock()
            .expect("accounts lock")
            .get(account_id)
            .cloned()
    }

    fn require_runtime(&self, account_id: &str) -> Result<AccountRuntime> {
        self.runtime(account_id).ok_or_else(|| {
            EngineError::Unsupported(format!("account {account_id} is not connected"))
        })
    }

    // ---- sync engine ----------------------------------------------------

    /// Deliver a server notification to the actual upstream Inbox, then refresh.
    /// Read-only backends report Unsupported; callers retain the account activity alert.
    pub async fn deliver_security_notice(&self, account_id: &str, raw: &[u8]) -> Result<()> {
        let rt = self.require_runtime(account_id)?;
        let inbox = rt
            .backend
            .list_mailboxes()
            .await?
            .into_iter()
            .find(|mailbox| mailbox.mailbox_ref.name.eq_ignore_ascii_case("inbox"))
            .ok_or_else(|| EngineError::MailboxNotFound("INBOX".into()))?;
        rt.backend.append(&inbox.mailbox_ref, raw, &[]).await?;
        self.resync(account_id).await
    }

    pub(crate) async fn ensure_cached_date_upgrade(
        &self,
        account_id: &str,
    ) -> std::result::Result<(), mw_store::StoreError> {
        self.cached_date_upgrade
            .ensure(account_id, || async {
                self.store
                    .normalize_cached_imap_dates(account_id)
                    .await
                    .map(|_| ())
            })
            .await
    }

    /// Full sync: enumerate mailboxes, upsert them, then incrementally sync each
    /// from its persisted cursor. Idempotent — safe to call on every change tick.
    pub async fn resync(&self, account_id: &str) -> Result<()> {
        let rt = self.require_runtime(account_id)?;
        self.resync_runtime(account_id, &rt).await
    }

    pub(crate) async fn resync_runtime(&self, account_id: &str, rt: &AccountRuntime) -> Result<()> {
        let guard = self.sync_health.begin(account_id);
        let result = self
            .resync_runtime_untimed(account_id, rt, None, false, false)
            .await;
        guard.finish(&result);
        result
    }

    /// Query upstream folder status without selecting a message or downloading bodies.
    pub async fn mailbox_status(
        &self,
        account_id: &str,
        kind: mw_store::AccountKind,
    ) -> Result<Arc<Vec<crate::FolderStatus>>> {
        let rt = self.require_runtime(account_id)?;
        let folders = rt
            .folder_status
            .read(async {
                self.require_runtime_generation(account_id, &rt)?;
                let folders = match rt.backend.list_mailboxes().await {
                    Err(error @ EngineError::Auth(_)) => {
                        self.reject_observed_runtime(account_id, &rt).await;
                        return Err(error);
                    }
                    result => result?,
                };
                Ok(folders
                    .into_iter()
                    .map(|folder| crate::FolderStatus::from_mailbox(kind, folder))
                    .collect())
            })
            .await?;
        self.require_runtime_generation(account_id, &rt)?;
        Ok(folders)
    }

    /// Explicit refresh reaches the upstream before the caller re-queries JMAP.
    /// A folder id is verified against this account; cached rows are reconciled,
    /// never discarded before the upstream confirms their state.
    pub async fn refresh_mailbox(&self, account_id: &str, mailbox_id: Option<&str>) -> Result<()> {
        let rt = self.require_runtime(account_id)?;
        let priority = if let Some(id) = mailbox_id {
            let mailbox = self.store.get_mailbox(id).await?;
            if mailbox.account_id != account_id {
                return Err(EngineError::MailboxNotFound(id.to_owned()));
            }
            mailbox.name
        } else {
            "INBOX".to_owned()
        };
        let guard = self.sync_health.begin(account_id);
        let result = self
            .resync_runtime_untimed(account_id, &rt, Some(&priority), mailbox_id.is_some(), true)
            .await;
        guard.finish(&result);
        if result.is_ok() {
            self.broadcast_state(account_id).await;
        }
        result
    }
    async fn resync_after_change(&self, account_id: &str, mailbox: &str) -> Result<()> {
        let rt = self.require_runtime(account_id)?;
        let guard = self.sync_health.begin(account_id);
        let result = self
            .resync_runtime_untimed(account_id, &rt, Some(mailbox), true, true)
            .await;
        guard.finish(&result);
        result
    }

    /// Sync and send telemetry for every registered account (t103): which
    /// accounts are syncing, watching or failing, and how recent the last
    /// completed sync is. Reads in-process counters only.
    pub fn sync_health(&self) -> crate::sync_health::SyncHealthSnapshot {
        let registered: Vec<(String, bool, bool, &'static str)> = {
            let accounts = self.accounts.lock().expect("accounts lock");
            let mut rows: Vec<_> = accounts
                .iter()
                .map(|(id, rt)| {
                    (
                        id.clone(),
                        rt.watch.as_ref().is_some_and(|watch| watch.active()),
                    )
                })
                .collect();
            rows.sort();
            rows
        }
        .into_iter()
        .map(|(id, watching)| {
            let plugin = self.is_plugin_backed(&id);
            let initial = self.initial_sync_status(&id);
            (id, watching, plugin, initial)
        })
        .collect();
        self.sync_health.snapshot(&registered)
    }

    async fn resync_runtime_untimed(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        priority: Option<&str>,
        only: bool,
        reconcile: bool,
    ) -> Result<()> {
        self.require_runtime_generation(account_id, rt)?;
        // The prompt Inbox publication below is sent only when the pass changed
        // stored mail state (t55): a no-change pass must not reach webhooks or
        // push providers.
        let state_before = if priority.is_some() {
            self.mail_state_token(account_id).await
        } else {
            None
        };
        self.ensure_cached_date_upgrade(account_id).await?;
        let mailboxes = rt.backend.list_mailboxes().await?;
        self.require_runtime_generation(account_id, rt)?;
        let mut pairs = self
            .reconcile_mailbox_list(account_id, rt, mailboxes)
            .await?;
        if let Some(name) = priority {
            pairs.sort_by_key(|(mailbox, _)| {
                if mailbox.mailbox_ref.name == name {
                    0
                } else if mailbox.role == crate::backend::MailboxRole::Inbox {
                    1
                } else {
                    2
                }
            });
            if only {
                pairs.retain(|(mailbox, _)| mailbox.mailbox_ref.name == name);
                if pairs.is_empty() {
                    return Err(EngineError::MailboxNotFound(name.to_owned()));
                }
            }
        }
        for (index, (rm, mailbox_id)) in pairs.iter().enumerate() {
            self.require_runtime_generation(account_id, rt)?;
            self.sync_one(account_id, rt, rm, mailbox_id, reconcile)
                .await?;
            if priority.is_some()
                && index == 0
                && state_changed(&state_before, &self.mail_state_token(account_id).await)
            {
                self.broadcast_state(account_id).await;
            }
        }
        Ok(())
    }

    /// The account's core mail state counters (Email/Mailbox/Thread/
    /// EmailSubmission), the values a `StateChange` carries for mail. `None` when
    /// the read fails, which [`state_changed`] treats as changed.
    async fn mail_state_token(&self, account_id: &str) -> Option<HashMap<String, u64>> {
        self.store.current_core_mail_states(account_id).await.ok()
    }

    fn require_runtime_generation(&self, account: &str, expected: &AccountRuntime) -> Result<()> {
        if expected.initial_sync.cancelled()
            || !self
                .runtime(account)
                .is_some_and(|current| Arc::ptr_eq(&current.initial_sync, &expected.initial_sync))
        {
            return Err(EngineError::Transport(
                "account runtime was replaced".into(),
            ));
        }
        Ok(())
    }

    /// Cache the authenticated LIST result without downloading message bodies.
    pub async fn cache_mailbox_list(
        &self,
        account_id: &str,
        mailboxes: Vec<RawMailbox>,
    ) -> Result<()> {
        let rt = self.require_runtime(account_id)?;
        self.reconcile_mailbox_list(account_id, &rt, mailboxes)
            .await?;
        Ok(())
    }

    /// Upgrade a provider's native reference without replacing cached identity
    /// or user metadata. The caller owns the provider's encoding/version rules.
    /// Retain the old alias so already queued operations remain resolvable.
    pub async fn migrate_plugin_reference(
        &self,
        account: &str,
        old: &str,
        new: &str,
    ) -> Result<()> {
        if old == new || old.is_empty() || new.is_empty() {
            return Ok(());
        }
        let Some(id) = self.store.stable_id_for_uidl(account, old).await? else {
            return Ok(());
        };
        if self
            .store
            .stable_id_for_uidl(account, new)
            .await?
            .is_some_and(|other| other != id)
        {
            return Err(EngineError::Protocol(
                "ambiguous provider reference migration".into(),
            ));
        }
        let message = match self.store.get_message(&id).await {
            Ok(message) => message,
            Err(mw_store::StoreError::NotFound) => return Ok(()),
            Err(error) => return Err(error.into()),
        };
        if message.account_id != account {
            return Err(EngineError::Protocol(
                "provider reference owner mismatch".into(),
            ));
        }
        let (validity, uid) = coords(&MessageRef::Plugin { raw: new.into() });
        self.store
            .relocate_message(&id, &message.mailbox_id, uid, validity)
            .await?;
        self.store.record_uidl(account, new, &id).await?;
        Ok(())
    }

    async fn reconcile_mailbox_list(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        mailboxes: Vec<RawMailbox>,
    ) -> Result<Vec<(RawMailbox, String)>> {
        let mut cached_mailboxes = self.store.list_mailboxes(account_id).await?;
        let listed: std::collections::HashSet<String> = mailboxes
            .iter()
            .map(|m| m.mailbox_ref.name.clone())
            .collect();
        // Upsert every mailbox first so ingest-time rules (plan §0.6) can target
        // any folder even when it sorts after the inbox in the backend's list.
        let mut pairs = Vec::with_capacity(mailboxes.len());
        for mut rm in mailboxes {
            self.require_runtime_generation(account_id, rt)?;
            // A folder cached under the spelling it had before the session
            // switched to UTF-8 names (t92) is renamed, not duplicated: it
            // keeps its id, messages and sync cursor.
            if !cached_mailboxes
                .iter()
                .any(|cached| cached.name == rm.mailbox_ref.name)
                && let Some(legacy) = rt.backend.legacy_mailbox_spelling(&rm.mailbox_ref.name)
                && !listed.contains(&legacy)
                && let Some(index) = cached_mailboxes
                    .iter()
                    .position(|cached| cached.name == legacy)
            {
                self.store
                    .rename_mailbox_tree(account_id, &legacy, &rm.mailbox_ref.name, None)
                    .await?;
                cached_mailboxes[index].name = rm.mailbox_ref.name.clone();
            }
            if let Some(cached) = cached_mailboxes
                .iter()
                .find(|cached| {
                    cached.name == rm.mailbox_ref.name
                        && cached.uidvalidity == rm.mailbox_ref.uidvalidity
                })
                .or_else(|| {
                    cached_mailboxes
                        .iter()
                        .find(|cached| cached.name == rm.mailbox_ref.name)
                })
            {
                if rm.mailbox_ref.uidvalidity == 0 {
                    // LIST without STATUS does not establish UIDVALIDITY.
                    rm.mailbox_ref.uidvalidity = cached.uidvalidity;
                } else if cached.uidvalidity != rm.mailbox_ref.uidvalidity {
                    self.store
                        .revalidate_mailbox(&cached.id, rm.mailbox_ref.uidvalidity)
                        .await?;
                }
            }
            self.require_runtime_generation(account_id, rt)?;
            let mailbox_id = self.upsert_mailbox(account_id, &rm).await?;
            pairs.push((rm, mailbox_id));
        }
        Ok(pairs)
    }

    /// Upsert a backend-enumerated mailbox into the store, returning its id.
    async fn upsert_mailbox(&self, account_id: &str, rm: &RawMailbox) -> Result<String> {
        let role = role_to_store(rm.role);
        Ok(self
            .store
            .upsert_mailbox(&MailboxUpsert {
                account_id,
                name: &rm.mailbox_ref.name,
                role,
                uidvalidity: rm.mailbox_ref.uidvalidity,
                uidnext: rm.uidnext,
                highestmodseq: rm.highestmodseq,
                total: rm.total,
                unread: rm.unread,
                parent_id: None,
            })
            .await?)
    }

    /// Incrementally sync one mailbox: load its cursor, apply the [`crate::backend::MailboxDelta`]
    /// (fetch+parse+store new messages, apply flag changes, drop removals), then
    /// persist the next cursor.
    async fn sync_one(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        rm: &RawMailbox,
        mailbox_id: &str,
        reconcile: bool,
    ) -> Result<()> {
        let lock = rt
            .mail_sync_locks
            .lock()
            .expect("mailbox sync locks")
            .entry(mailbox_id.to_owned())
            .or_default()
            .clone();
        let _sync = lock.lock().await;
        self.require_runtime_generation(account_id, rt)?;
        let native_cursor = rt.backend.uses_opaque_sync_cursor();
        let cursor = self
            .store
            .load_cursor(account_id, mailbox_id)
            .await?
            .and_then(|json| cursor_from_json(&json))
            .filter(|cursor| !native_cursor || matches!(cursor, SyncCursor::Plugin { .. }))
            .unwrap_or_else(|| self.initial_cursor_for(account_id, native_cursor));
        let cursor = self.with_recorded_uidls(account_id, cursor).await?;
        let result = if reconcile {
            rt.backend.reconcile_mailbox(&rm.mailbox_ref, &cursor).await
        } else {
            rt.backend.sync_mailbox(&rm.mailbox_ref, &cursor).await
        };
        let (mut delta, reset) = match result {
            Err(EngineError::SyncReset) if matches!(cursor, SyncCursor::Plugin { .. }) => {
                self.require_runtime_generation(account_id, rt)?;
                (
                    rt.backend
                        .sync_mailbox(&rm.mailbox_ref, &SyncCursor::Plugin { opaque: Vec::new() })
                        .await?,
                    true,
                )
            }
            result => (result?, false),
        };
        self.require_runtime_generation(account_id, rt)?;
        let validity = |cursor: &SyncCursor| match cursor {
            SyncCursor::Qresync { uidvalidity, .. }
            | SyncCursor::Condstore { uidvalidity, .. }
            | SyncCursor::UidWindow { uidvalidity, .. }
            | SyncCursor::ImapSnapshot { uidvalidity, .. } => Some(*uidvalidity),
            _ => None,
        };
        let next_validity = validity(&delta.next_cursor);
        if let Some(next) = next_validity.filter(|value| *value != 0)
            && self.store.get_mailbox(mailbox_id).await?.uidvalidity != next
        {
            // SELECT is authoritative when LIST had no status or raced a reset.
            self.require_runtime_generation(account_id, rt)?;
            self.store.revalidate_mailbox(mailbox_id, next).await?;
        }
        // Older UID-window cursors contain no membership set. On their first
        // snapshot sync, reconcile against the persisted cache so messages
        // expunged before this upgrade are removed too.
        if !matches!(cursor, SyncCursor::ImapSnapshot { .. })
            && let SyncCursor::ImapSnapshot {
                uidvalidity,
                known_uids,
                ..
            } = &delta.next_cursor
        {
            let mut offset = 0;
            loop {
                let ids = self
                    .store
                    .list_message_ids(mailbox_id, 1000, offset)
                    .await?;
                if ids.is_empty() {
                    break;
                }
                for message in self.store.get_messages(&ids).await?.into_iter().flatten() {
                    if message.uidvalidity == *uidvalidity && !known_uids.contains(&message.uid) {
                        delta.removed.push(MessageRef::Imap {
                            mailbox: rm.mailbox_ref.clone(),
                            uidvalidity: *uidvalidity,
                            uid: message.uid,
                        });
                    }
                }
                offset += ids.len() as i64;
            }
        }

        // A draft composed here is a row already; the copy APPENDed for it to
        // the mail server is not ingested as a second one while that draft
        // exists (t130). The copy is left out of the snapshot cursor as well,
        // so the first sync after the draft is gone lists it if it is still
        // on the server (its removal failed, or the server cannot remove one
        // message); under a cursor without membership an explicit refresh does.
        // A sent message's Drafts copy whose removal failed is tried again at
        // each sync of Drafts (t130, cause 4).
        if let Some(validity) = next_validity.filter(|value| *value != 0)
            && (rm.role == crate::backend::MailboxRole::Drafts
                || rm.mailbox_ref.name.eq_ignore_ascii_case("drafts"))
        {
            self.retry_sent_draft_copy_removals(account_id, rt, &rm.mailbox_ref.name, validity)
                .await;
        }
        if let Some(validity) = next_validity.filter(|value| *value != 0)
            && (!delta.added.is_empty() || !delta.flag_changes.is_empty())
        {
            let copies = self
                .local_draft_copy_uids(account_id, &rm.mailbox_ref.name, validity)
                .await;
            if !copies.is_empty() {
                let is_copy = |reference: &MessageRef| {
                    matches!(reference, MessageRef::Imap { uidvalidity, uid, .. }
                        if *uidvalidity == validity && copies.contains(uid))
                };
                delta.added.retain(|reference| !is_copy(reference));
                delta
                    .flag_changes
                    .retain(|(reference, _)| !is_copy(reference));
                if let SyncCursor::ImapSnapshot { known_uids, .. } = &mut delta.next_cursor {
                    known_uids.retain(|uid| !copies.contains(uid));
                }
            }
        }

        // New messages: fetch raw bytes, parse in one pass, ingest. t63:
        // batches are sized by bytes (at most FETCH_BATCH_MESSAGES messages and
        // FETCH_BATCH_BYTES of known size), and a message above the backend's
        // size limit is reported in the sync health and skipped (never
        // downloaded, never stalling the folder).
        let limit = rt.backend.max_message_bytes();
        let sizes = match rt.backend.message_sizes(&delta.added).await {
            Ok(sizes) if sizes.len() == delta.added.len() => sizes,
            _ => vec![None; delta.added.len()],
        };
        let mut batches: Vec<Vec<&MessageRef>> = Vec::new();
        let (mut batch, mut batch_bytes) = (Vec::new(), 0u64);
        for (reference, size) in delta.added.iter().zip(&sizes) {
            if let Some(size) = size.filter(|size| *size > limit) {
                self.report_too_large(account_id, reference, size);
                continue;
            }
            let cost = size.unwrap_or(FETCH_UNKNOWN_SIZE_COST);
            if !batch.is_empty()
                && (batch.len() >= FETCH_BATCH_MESSAGES || batch_bytes + cost > FETCH_BATCH_BYTES)
            {
                batches.push(std::mem::take(&mut batch));
                batch_bytes = 0;
            }
            batch.push(reference);
            batch_bytes += cost;
        }
        if !batch.is_empty() {
            batches.push(batch);
        }
        for references in batches {
            let owned: Vec<MessageRef> = references.iter().map(|r| (*r).clone()).collect();
            let mut skipped: Vec<MessageRef> = Vec::new();
            let raws = match rt.backend.fetch_raw(&owned).await {
                Err(EngineError::Protocol(message))
                    if message.starts_with(crate::backend::MESSAGE_TOO_LARGE) =>
                {
                    // A size the server did not report up front: one at a time,
                    // skipping (and reporting) the ones above the limit.
                    let mut raws = Vec::new();
                    for reference in &owned {
                        match rt.backend.fetch_raw(std::slice::from_ref(reference)).await {
                            Ok(one) => raws.extend(one),
                            Err(EngineError::Protocol(message))
                                if message.starts_with(crate::backend::MESSAGE_TOO_LARGE) =>
                            {
                                self.report_too_large(
                                    account_id,
                                    reference,
                                    limit.saturating_add(1),
                                );
                                skipped.push(reference.clone());
                            }
                            Err(error) => return Err(error),
                        }
                    }
                    raws
                }
                other => other?,
            };
            // Never advance a checkpoint over a message that was not fetched
            // (a skipped too-large message is reported, not fetched).
            // Retrying safely reuses stable IDs for already ingested chunks.
            let expected: std::collections::HashSet<_> =
                owned.iter().filter(|r| !skipped.contains(*r)).collect();
            let received: std::collections::HashSet<_> =
                raws.iter().map(|raw| &raw.message_ref).collect();
            if expected != received {
                return Err(EngineError::Protocol("incomplete mailbox fetch".into()));
            }
            for raw in raws {
                self.require_runtime_generation(account_id, rt)?;
                self.ingest(account_id, mailbox_id, raw).await?;
            }
            tokio::task::yield_now().await;
        }

        if reset {
            // The bridge's empty-cursor response is a complete baseline, never
            // an intermediate page. Retain old mail on failed/incomplete fetches.
            let mut live = std::collections::HashSet::new();
            let mut removed_ids = std::collections::HashSet::new();
            for reference in &delta.added {
                if let Some(id) = self.resolve_ref(account_id, mailbox_id, reference).await? {
                    live.insert(id);
                }
            }
            for raw in self.store.seen_uidls(account_id).await? {
                if let Some(id) = self.store.stable_id_for_uidl(account_id, &raw).await?
                    && !live.contains(&id)
                    && let Ok(message) = self.store.get_message(&id).await
                    && message.mailbox_id == mailbox_id
                    && removed_ids.insert(id)
                {
                    delta.removed.push(MessageRef::Plugin { raw });
                }
            }
        }

        // Flag changes (server-authoritative). A UID we have never seen arriving
        // as a "change" (QRESYNC surfaces the modified set) is actually new: fetch
        // and ingest it so nothing is lost.
        for (mref, flags) in &delta.flag_changes {
            match self.resolve_ref(account_id, mailbox_id, mref).await? {
                Some(sid) => {
                    let next_flags = flags_to_json(flags);
                    let cached = self.store.get_message(&sid).await?;
                    self.require_runtime_generation(account_id, rt)?;
                    if !cached_flags_match(&cached.flags_json, flags) {
                        // Flags live in SQL only (t50hp-e32 slice 1): no index publication.
                        if !self
                            .store
                            .set_flags_if_current(&cached, &next_flags)
                            .await?
                        {
                            return Err(EngineError::Protocol(
                                "sync flag source changed before update".into(),
                            ));
                        }
                        self.invalidate_message_cache(&sid).await;
                        self.record_change(account_id, ChangeType::Email, &sid, ChangeOp::Updated)
                            .await?;
                        self.record_change(
                            account_id,
                            ChangeType::Mailbox,
                            mailbox_id,
                            ChangeOp::Updated,
                        )
                        .await?;
                    }
                }
                None => {
                    let raws = rt.backend.fetch_raw(std::slice::from_ref(mref)).await?;
                    if raws.len() != 1 || raws[0].message_ref != *mref {
                        return Err(EngineError::Protocol(
                            "incomplete changed-message fetch".into(),
                        ));
                    }
                    for raw in raws {
                        self.require_runtime_generation(account_id, rt)?;
                        self.ingest(account_id, mailbox_id, raw).await?;
                    }
                }
            }
        }

        // Removals (EXPUNGE / VANISHED / dropped UIDL).
        // Full reset ingest has now re-derived stable IDs for surviving mail.
        // Only old coordinates left over after that successful ingest are stale.
        if let Some(next) = next_validity.filter(|value| *value != 0)
            && validity(&cursor) != Some(next)
        {
            let mut offset = 0;
            loop {
                let ids = self
                    .store
                    .list_message_ids(mailbox_id, 1000, offset)
                    .await?;
                if ids.is_empty() {
                    break;
                }
                for message in self.store.get_messages(&ids).await?.into_iter().flatten() {
                    if message.uidvalidity != next {
                        delta.removed.push(MessageRef::Imap {
                            mailbox: rm.mailbox_ref.clone(),
                            uidvalidity: message.uidvalidity,
                            uid: message.uid,
                        });
                    }
                }
                offset += ids.len() as i64;
            }
        }
        for mref in &delta.removed {
            if let Some(sid) = self.resolve_ref(account_id, mailbox_id, mref).await? {
                self.require_runtime_generation(account_id, rt)?;
                let current = match self
                    .store
                    .get_account_messages(account_id, std::slice::from_ref(&sid))
                    .await?
                    .into_iter()
                    .next()
                    .flatten()
                {
                    Some(message) if message.mailbox_id == mailbox_id => message,
                    None => {
                        // A previous attempt may have committed the atomic delete
                        // before UIDL cleanup failed. Repair that bookkeeping only.
                        if let MessageRef::Pop3 { uidl } = mref {
                            self.store.forget_uidl(account_id, uidl).await?;
                        }
                        continue;
                    }
                    Some(_) => continue,
                };
                if let MessageRef::Imap {
                    uidvalidity, uid, ..
                } = mref
                    && (current.uidvalidity != *uidvalidity || current.uid != *uid)
                {
                    continue;
                }
                let publication = self
                    .index_publisher
                    .source_mutation(
                        account_id,
                        vec![sid.clone()],
                        crate::index_publication::PublicationMode::DeleteIfAbsent,
                    )
                    .await?;
                if !self
                    .store
                    .delete_synced_message_with_index_debt(&current, publication.deferred())
                    .await?
                {
                    publication.complete(Vec::new(), false).await;
                    continue;
                }
                let waiter = publication.handoff(vec![sid.clone()]);
                self.invalidate_message_cache(&sid).await;
                crate::index_publication::MailMutationPublication::wait_for_publication(waiter)
                    .await;
                self.emit_event(
                    crate::change::EventKind::MessageDeleted,
                    account_id,
                    std::slice::from_ref(&sid),
                );
                if let MessageRef::Pop3 { uidl } = mref {
                    // Publish the committed deletion before fallible bookkeeping.
                    // A failed cleanup retains the cursor; missing-row retry repairs it.
                    self.store.forget_uidl(account_id, uidl).await?;
                }
            }
        }

        self.require_runtime_generation(account_id, rt)?;
        self.store
            .save_cursor(account_id, mailbox_id, &cursor_to_json(&delta.next_cursor))
            .await?;
        Ok(())
    }

    /// Fold the POP3 UIDLs already ingested into a sync cursor.
    ///
    /// The cursor is saved once, after a whole mailbox sync. Each message's UIDL
    /// is recorded as it is ingested (`pop3_uidl`), so that table is the durable
    /// record of what was downloaded. A process that stops between the two (a
    /// restart while the first sync after a login is still running) left a
    /// cursor that does not know about those messages, and the next sync fetched
    /// every one of them from the mail server again (t33-e11). Reading the table
    /// back makes the sync resume where ingest got to.
    ///
    /// Only POP3 cursors and the universal first-sync cursor are touched. An IMAP
    /// account records no UIDLs, and a plugin account's native ids share the
    /// table but its cursor is the bridge's own, so both pass through unchanged.
    async fn with_recorded_uidls(
        &self,
        account_id: &str,
        cursor: SyncCursor,
    ) -> Result<SyncCursor> {
        let first_sync = cursor == initial_cursor();
        if !(first_sync || matches!(cursor, SyncCursor::Pop3Uidl { .. }))
            || self.is_plugin_backed(account_id)
        {
            return Ok(cursor);
        }
        let recorded = self.store.seen_uidls(account_id).await?;
        Ok(match cursor {
            SyncCursor::Pop3Uidl { mut seen } => {
                seen.extend(recorded);
                SyncCursor::Pop3Uidl { seen }
            }
            _ if !recorded.is_empty() => SyncCursor::Pop3Uidl { seen: recorded },
            other => other,
        })
    }

    /// The first-sync cursor for `account_id`, when no cursor is persisted yet.
    ///
    /// A plugin account or a backend that uses opaque state gets an empty
    /// [`SyncCursor::Plugin`] so the bridge does a full initial sync in its own
    /// delta semantics (Graph `messages/delta` with no `$deltatoken`, Gmail
    /// full-history, EWS empty SyncState). Handing a bridge the standards
    /// [`initial_cursor`] (`SyncCursor::UidWindow`) is the t7-fix-e16 bug: the
    /// plugin adapter JSON-serializes any non-`Plugin` cursor into the WIT opaque
    /// native-cursor slot, so the bridge parsed the `UidWindow` JSON as its
    /// `deltaLink` and built an invalid provider URL — message sync failed while
    /// the mailbox tree (no cursor) worked.
    ///
    /// A standards IMAP/POP3 account keeps the universal `UidWindow` initial
    /// cursor — byte-for-byte unchanged from before this fix.
    fn initial_cursor_for(&self, account_id: &str, native_cursor: bool) -> SyncCursor {
        if native_cursor || self.is_plugin_backed(account_id) {
            SyncCursor::Plugin { opaque: Vec::new() }
        } else {
            initial_cursor()
        }
    }

    /// Fetch → parse (MIME) → thread → seal → upsert one message, returning its
    /// stable id. Also indexes the message for search (plan §1.1), runs inbox
    /// rules on genuinely new arrivals (plan §0.6), and records the `Email`
    /// change that advances state (plan §1.2). Cross-UIDVALIDITY re-keying is
    /// handled inside the store's `upsert_message` identity match; POP3 messages
    /// also record their UIDL.
    pub(crate) async fn ingest(
        &self,
        account_id: &str,
        mailbox_id: &str,
        raw: RawMessage,
    ) -> Result<String> {
        self.ingest_message(
            account_id,
            mailbox_id,
            raw,
            IngestOptions {
                arrival: true,
                ..IngestOptions::default()
            },
            None,
        )
        .await
        .map(|ingested| ingested.stable_id)
    }

    /// Historical imports update the cache and change state, but are not new
    /// deliveries: never run vacation, forwarding, filtering or new-mail alerts.
    pub(crate) async fn ingest_import(
        &self,
        account_id: &str,
        mailbox_id: &str,
        raw: RawMessage,
        parsed: Option<mw_mime::Parsed>,
    ) -> Result<String> {
        self.ingest_message(
            account_id,
            mailbox_id,
            raw,
            IngestOptions::default(),
            parsed,
        )
        .await
        .map(|ingested| ingested.stable_id)
    }

    /// [`Engine::ingest_import`] for a saved draft whose Message-ID this engine
    /// generated for this save: returns once the message is
    /// committed, before the search index has it (user decision 2026-12-08).
    /// The index update is journaled in the same commit, so it still happens
    /// after a failed publication or a restart.
    pub(crate) async fn ingest_draft_import(
        &self,
        account_id: &str,
        mailbox_id: &str,
        raw: RawMessage,
        parsed: Option<mw_mime::Parsed>,
    ) -> Result<String> {
        let options = IngestOptions {
            generated_message_id: true,
            index_after_return: true,
            ..IngestOptions::default()
        };
        self.ingest_message(account_id, mailbox_id, raw, options, parsed)
            .await
            .map(|ingested| ingested.stable_id)
    }

    pub(crate) async fn ingest_message(
        &self,
        account_id: &str,
        mailbox_id: &str,
        mut raw: RawMessage,
        options: IngestOptions,
        parsed: Option<mw_mime::Parsed>,
    ) -> Result<Ingested> {
        let arrival = options.arrival && !raw.flags.contains(&crate::Flag::Draft);
        // The mailbox owner is checked inside the message-write transaction
        // (a missing or foreign mailbox fails it with NotFound and nothing is
        // written, the thread row included). The reservation below is dropped
        // on that error like on any other.
        let publication = if options.index_after_return {
            self.index_publisher
                .journaled_source_mutation(
                    account_id,
                    Vec::new(),
                    crate::index_publication::PublicationMode::Reconcile,
                )
                .await?
        } else {
            self.index_publisher
                .source_mutation(
                    account_id,
                    Vec::new(),
                    crate::index_publication::PublicationMode::Reconcile,
                )
                .await?
        };
        let parsed = match parsed {
            Some(validated) => validated,
            None => {
                let (bytes, parsed) = parse_delivery(raw.raw).await?;
                raw.raw = bytes;
                parsed
            }
        };
        let mut email = parsed.email;
        // INTERNALDATE is the JMAP receivedAt; fall back to the Date header.
        let received_at = raw
            .internaldate
            .clone()
            .map(|date| {
                // IMAP FETCH uses a quoted date-time, while JMAP requires
                // RFC3339. Preserve dates after an imported message is synced
                // again from the authoritative server.
                chrono::DateTime::parse_from_str(&date, "%d-%b-%Y %H:%M:%S %z")
                    .map(|date| {
                        date.with_timezone(&chrono::Utc)
                            .to_rfc3339_opts(chrono::SecondsFormat::Secs, true)
                    })
                    .unwrap_or(date)
            })
            .or_else(|| email.received_at.clone())
            .or_else(|| email.sent_at.clone());
        email.received_at = received_at.clone();

        // Engine-side JWZ thread assignment (new-ingest-only; see `thread.rs`).
        // The root is computed here (reads only); the store reads or inserts
        // the thread row inside the message transaction, so the row commits
        // with the message instead of in a commit of its own.
        let thread_root = self
            .jwz_thread_root(account_id, &parsed.envelope, email.subject.as_deref())
            .await?;
        // A candidate id for a new thread row; the envelope is re-encoded in
        // the transaction only if the root already has a row.
        let candidate = thread_root
            .as_ref()
            .map(|_| mw_store::IngestThread::new_thread_id());
        email.thread_id = candidate.clone();
        // A Message-ID this engine generated for a just-composed message with
        // no ancestors is its own root, and no row for it exists yet.
        let generated_root = options.generated_message_id
            && parsed.envelope.references.is_empty()
            && parsed.envelope.in_reply_to.is_none()
            && thread_root.is_some()
            && thread_root.as_deref() == parsed.envelope.message_id.as_deref();

        let (uidvalidity, uid) = coords(&raw.message_ref);
        let env_bytes = crate::encode_message_envelope(&email, &raw.raw);
        let flags_json = flags_to_json(&raw.flags);
        // Replaces only `threadId` in the encoded envelope (the other fields
        // do not depend on it), so a known root costs no second header pass.
        let reencode =
            |thread_id: &str| match serde_json::from_slice::<serde_json::Value>(&env_bytes) {
                Ok(mut value) if value.is_object() => {
                    value["threadId"] = serde_json::Value::String(thread_id.to_owned());
                    serde_json::to_vec(&value).unwrap_or_default()
                }
                _ => {
                    let mut email = email.clone();
                    email.thread_id = Some(thread_id.to_owned());
                    crate::encode_message_envelope(&email, &raw.raw)
                }
            };
        let thread = thread_root.as_deref().map(|root| mw_store::IngestThread {
            root,
            generated_root,
            envelope_for: &reencode,
        });

        let message = MessageUpsert {
            account_id,
            mailbox_id,
            uid,
            uidvalidity,
            message_id: parsed.envelope.message_id.as_deref(),
            thread_id: candidate.as_deref(),
            internaldate: received_at.as_deref(),
            size: raw.raw.len() as u64,
            flags_json: &flags_json,
            envelope: Some(&env_bytes),
            blob_ref: None,
        };
        // A draft saved without waiting for the index journals its update in
        // the ingest commit (see `ingest_draft_import`).
        let defer_index = publication.deferred() || options.index_after_return;
        let outcome = match &raw.message_ref {
            MessageRef::Plugin { raw: opaque_id } => {
                self.store
                    .ingest_opaque_message_threaded(
                        &message,
                        opaque_id,
                        &raw.raw,
                        defer_index,
                        thread,
                    )
                    .await?
            }
            // A message whose Message-ID this engine generated for it (a saved
            // draft) is new: on PostgreSQL it is written in one transaction of
            // two statements (t121-p5 D8). Any case that shape does not cover
            // writes nothing there and takes the general ingest.
            _ if options.generated_message_id => {
                match self
                    .store
                    .ingest_new_message(&message, &raw.raw, defer_index, thread)
                    .await?
                {
                    Some(outcome) => outcome,
                    None => {
                        self.store
                            .ingest_message_threaded(&message, &raw.raw, defer_index, thread)
                            .await?
                    }
                }
            }
            _ => {
                self.store
                    .ingest_message_threaded(&message, &raw.raw, defer_index, thread)
                    .await?
            }
        };
        let sid = outcome.stable_id;
        let existed = outcome.existed;
        email.thread_id = outcome.thread_id;
        // Synchronous owned handoff before any further suspension after the
        // authoritative ingest reports success. Cancellation only drops a waiter.
        let waiter = publication.handoff(vec![sid.clone()]);

        // `register_refetchable_cached_body` writes no lease for engine-local
        // coordinates (UIDVALIDITY or UID 0) or a Drafts/Outbox mailbox; its
        // SQL refuses those rows. Skipping the call for them saves a read and
        // an empty transaction per draft save. The SQL stays the authority
        // for every other case.
        let lease_refused = uidvalidity == 0
            || uid == 0
            || matches!(outcome.mailbox_role.as_deref(), Some("drafts" | "outbox"));
        if !lease_refused
            && matches!(raw.message_ref, MessageRef::Imap { .. })
            && self
                .runtime(account_id)
                .is_some_and(|runtime| runtime.backend.supports_cached_body_refetch())
        {
            self.store
                .register_refetchable_cached_body(account_id, &sid)
                .await?;
        }

        if let MessageRef::Pop3 { uidl } = &raw.message_ref {
            self.store.record_uidl(account_id, uidl, &sid).await?;
        }

        // Drop any cached envelope/body for this id so the cache-aside read paths
        // never serve a pre-update copy (plan §3 e10). No-op without a cache.
        if outcome.changed {
            self.invalidate_message_cache(&sid).await;
        }

        // A draft save returns without the index commit: its journal row,
        // written in the ingest commit, keeps the update until the owner
        // acknowledges it. Dropping the waiter does not cancel the job.
        if !options.index_after_return {
            crate::index_publication::MailMutationPublication::wait_for_publication(waiter).await;
        }

        // Rules run once, on genuinely new inbox arrivals (never on our own
        // drafts/sent, never on historical re-sync).
        // Under an Art.18 restriction of `classification` the message is only
        // stored: no local rules, no spam verdict, no auto-filing.
        if !existed
            && arrival
            && !self
                .store()
                .restriction_blocks(account_id, "classification")
                .await
        {
            if !self
                .apply_local_sieve_at_ingest(account_id, mailbox_id, &sid, &email, &raw.raw)
                .await?
            {
                self.apply_rules_at_ingest(
                    account_id, mailbox_id, &sid, &email, &raw.flags, &raw.raw,
                )
                .await?;
            }
            // §10.8 spam classification (fail-soft): a jailed `spam-action` plugin
            // verdict tags $Junk + moves to Junk. Errors are swallowed so a classifier
            // failure can NEVER drop a delivered message; a no-op when no hook is
            // attached (byte-unchanged).
            if let Err(e) = self
                .apply_spam_at_ingest(account_id, mailbox_id, &sid, &raw.raw)
                .await
            {
                tracing::warn!("spam classification at ingest failed (message delivered): {e}");
            }
        }

        // Email/Mailbox history committed with the Store mutation above.
        // Index repair remains idempotent, including unchanged retry ingests.
        if !existed && arrival {
            self.emit_event(
                crate::change::EventKind::MessageReceived,
                account_id,
                std::slice::from_ref(&sid),
            );
        }
        Ok(Ingested {
            stable_id: sid,
            email_state: outcome.email_state,
        })
    }

    /// Compute the JWZ root Message-ID for a newly-arriving message
    /// (new-ingest-only; no re-thread of history).
    ///
    /// Full JWZ is a set algorithm, so we assemble the incremental *member set*:
    /// the message itself plus the reply-chain ancestors the store already knows
    /// about. The ancestors are looked up read-only by Message-ID over the
    /// existing `messages.message_id` column (walk `{message_id} ∪ references ∪
    /// {in_reply_to}` → look each up), so no schema/migration is needed. Each
    /// found ancestor contributes a stub carrying its already-recorded root,
    /// which lets a message with a truncated `References` header still converge
    /// onto the correct thread. `thread::thread_root` then runs the JWZ
    /// build/link/root phases over that set and returns the target's stable root.
    async fn jwz_thread_root(
        &self,
        account_id: &str,
        envelope: &mw_mime::ParsedEnvelope,
        subject: Option<&str>,
    ) -> Result<Option<String>> {
        let target = ThreadMessage::from_envelope(envelope, subject);

        // Candidate ancestor ids: everything the message points at, minus its
        // own id (which JWZ derives from `target` directly).
        let mut seen = std::collections::HashSet::new();
        let mut ancestors = Vec::new();
        for id in envelope
            .references
            .iter()
            .chain(envelope.in_reply_to.iter())
        {
            if Some(id) == envelope.message_id.as_ref() || !seen.insert(id.clone()) {
                continue;
            }
            if let Some(root) = self
                .store
                .thread_root_for_message_id(account_id, id)
                .await?
            {
                ancestors.push(ThreadMessage::stub(id.clone(), root));
            }
        }

        Ok(thread::thread_root(&target, &ancestors))
    }

    /// Remove every search-index document of `account_id` for a data-subject
    /// erasure; the number of documents removed.
    pub async fn erase_account_index(
        &self,
        account_id: &str,
    ) -> Result<crate::AccountIndexErasure> {
        self.search_ram.forget(account_id);
        self.prepared_mail.clear_account(account_id);
        let erased = self.index_publisher.begin_erasure(account_id).await?;
        self.prepared_mail.clear_account(account_id);
        Ok(erased)
    }

    /// Remove every search-index document of `account_id` (one commit; none
    /// when the account has no document). Called when a write finds the account
    /// zero-access, so documents indexed before the posture changed do not
    /// outlive it.
    pub(crate) async fn drop_account_from_index(&self, account_id: &str) {
        self.search_ram.forget(account_id);
        self.prepared_mail.clear_account(account_id);
        match self
            .publish_current_index(
                account_id,
                vec![],
                crate::index_publication::PublicationMode::Reconcile,
            )
            .await
        {
            Ok(_) => {}
            Err(e) => tracing::warn!(
                "search index: removing the documents of zero-access account {account_id} failed: {e}"
            ),
        }
    }
    pub(crate) async fn publish_current_index(
        &self,
        account: &str,
        ids: Vec<String>,
        mode: crate::index_publication::PublicationMode,
    ) -> Result<crate::IndexPublicationReceipt> {
        let ticket = if mode == crate::index_publication::PublicationMode::Rebuild {
            self.index_publisher
                .reserve_rebuild(account, ids.len())
                .await?
        } else {
            self.reserve_index_publication(account, ids.len()).await?
        };
        ticket.submit(ids, mode)?.await
    }

    /// Best-effort reconciliation through the ordered owner. Acknowledgement
    /// follows query-visible publication; independent requests may share a commit.
    pub(crate) async fn reindex_message(&self, stable_id: &str) {
        if let Err(e) = self.try_reindex_message(stable_id).await {
            tracing::warn!("re-index of {stable_id} failed: {e}");
        }
    }

    /// Reconcile current owned rows, not queued field patches. Publication may
    /// be shared across requests; failures remain best-effort and observable.
    pub(crate) async fn reindex_messages(&self, patches: &[IndexPatch]) {
        let ids: Vec<_> = patches
            .iter()
            .map(|patch| patch.stable_id.clone())
            .collect();
        let rows = match self.store.get_messages(&ids).await {
            Ok(rows) => rows,
            Err(error) => {
                tracing::warn!("index source lookup deferred: {error}");
                return;
            }
        };
        let mut groups: HashMap<String, Vec<String>> = HashMap::new();
        for message in rows.into_iter().flatten() {
            groups
                .entry(message.account_id)
                .or_default()
                .push(message.stable_id);
        }
        for (account, ids) in groups {
            if let Err(error) = self
                .publish_current_index(
                    &account,
                    ids,
                    crate::index_publication::PublicationMode::Reconcile,
                )
                .await
            {
                tracing::warn!("index publication deferred: {error}");
            }
        }
    }

    async fn try_reindex_message(&self, stable_id: &str) -> Result<()> {
        let message = self.store.get_message(stable_id).await?;
        self.publish_current_index(
            &message.account_id,
            vec![stable_id.into()],
            crate::index_publication::PublicationMode::Reconcile,
        )
        .await?;
        Ok(())
    }
    /// Rebuild a message's [`mw_search::IndexDoc`] from the store. Costs four
    /// statements per message (row, envelope, body, meta), which is why the
    /// batched path above avoids it when the index can supply the document.
    #[cfg(test)]
    pub(crate) async fn build_index_doc(&self, stable_id: &str) -> Result<mw_search::IndexDoc> {
        let msg = self
            .store
            .get_message(stable_id)
            .await
            .map_err(EngineError::Store)?;
        let email: mw_jmap::Email = match self.store.get_envelope(stable_id).await? {
            Some(bytes) => serde_json::from_slice(&bytes).unwrap_or_default(),
            None => match &msg.blob_ref {
                Some(blob) => match self.store.get_body(blob).await? {
                    Some(raw) => mw_mime::parse(&raw).map(|p| p.email).unwrap_or_default(),
                    None => mw_jmap::Email::default(),
                },
                None => mw_jmap::Email::default(),
            },
        };
        // Derive attachment filenames + text from the raw bytes once (a single
        // get_body), so re-index matches ingest-time indexing (W19).
        // t78: and its calendar content, from the same read; t94: and its
        // list/bulk header signal (the backfill for mail stored before t94).
        let (filenames, attachment_text, calendar, list_signal, list_keyword, supersedes_kw) =
            match &msg.blob_ref {
                Some(blob) => match self.store.get_body(blob).await? {
                    Some(raw) => (
                        search_index::attachment_filenames(&raw),
                        search_index::attachment_text(&raw),
                        crate::calendar_hint::calendar_hint(&raw),
                        crate::focus::list_signal(&raw),
                        crate::focus::list_id_keyword(&raw),
                        crate::focus::supersedes_keyword(&raw),
                    ),
                    None => (Vec::new(), String::new(), None, None, None, None),
                },
                None => (Vec::new(), String::new(), None, None, None, None),
            };
        let mut keywords: Vec<String> =
            flags_to_keywords(&crate::mapping::flags_from_json(&msg.flags_json))
                .into_keys()
                .collect();
        keywords.extend(list_keyword);
        keywords.extend(supersedes_kw);
        let meta = self
            .store
            .get_message_meta(stable_id)
            .await?
            .unwrap_or_default();
        if meta.follow_up_at.is_some() {
            keywords.push(mw_search::KW_FOLLOWUP_ACTIVE.into());
        }
        Ok(search_index::build_index_doc(
            stable_id,
            &msg.account_id,
            &msg.mailbox_id,
            &email,
            keywords,
            filenames,
            attachment_text,
            meta.pinned,
            calendar,
            list_signal,
        ))
    }

    /// Resolve a backend message ref to its stable id, if the store knows it.
    pub(crate) async fn resolve_ref(
        &self,
        account_id: &str,
        mailbox_id: &str,
        mref: &MessageRef,
    ) -> Result<Option<String>> {
        Ok(match mref {
            MessageRef::Imap {
                uidvalidity, uid, ..
            } => {
                self.store
                    .stable_id_for(account_id, mailbox_id, *uidvalidity, *uid)
                    .await?
            }
            MessageRef::Pop3 { uidl } => self.store.stable_id_for_uidl(account_id, uidl).await?,
            // A bridge/plugin ref's native id is an opaque per-account string — the same
            // identity shape as a POP3 UIDL, so it keys the same UIDL identity table.
            MessageRef::Plugin { raw } => self.store.stable_id_for_uidl(account_id, raw).await?,
        })
    }

    // ---- blob upload (plan §1 / t15) -----------------------------------

    /// Store freshly-uploaded bytes for `account_id` and return the reserved
    /// `U`-prefixed blobId (`U` + 64-hex) that [`Engine::fetch_blob`] later
    /// resolves back to these exact bytes. The engine-level entry the
    /// `POST /jmap/upload/{accountId}` handler calls: the store seals the bytes
    /// under the server key and writes them to the configured upload backend
    /// (never plaintext, never in the DB), then hands back the id the client
    /// attaches to an outgoing `Email/set` create.
    ///
    /// Fails (never silently drops bytes) when no upload backend is configured.
    pub async fn store_upload(
        &self,
        account_id: &str,
        content_type: &str,
        bytes: &[u8],
    ) -> Result<String> {
        Ok(self
            .store
            .put_upload(account_id, content_type, bytes)
            .await?)
    }

    // ---- blob download (plan §2.4 / e14) -------------------------------

    /// Resolve a download `blobId` to its bytes plus the HTTP framing the server
    /// needs. The blobId scheme is engine-owned:
    /// - `<stableId>` — the whole message, returned verbatim as
    ///   `message/rfc822` (a re-parse of the output equals the original, so EML
    ///   export round-trips).
    /// - `<stableId>.<partId>` — one decoded MIME part, with its own
    ///   content-type + filename (the attachment viewers' download path).
    ///
    /// Bytes come from the sealed body cache when present, else a backend
    /// `fetch_raw`. Returns `Ok(None)` when the id names no message/part owned by
    /// `account_id` (→ 404); cross-account ids never resolve.
    ///
    /// A blobId in the reserved `U` namespace (`U` + 64-hex — see
    /// [`Engine::store_upload`]) names a new-file upload instead of a stored
    /// message, and is resolved from the sealed upload store before the
    /// message-lookup path. Because stableIds are pure lowercase 64-hex, a
    /// `U`-prefixed id never collides with one; an unknown or cross-account
    /// upload id resolves to `Ok(None)` exactly like an unknown message id.
    pub async fn fetch_blob(&self, account_id: &str, blob_id: &str) -> Result<Option<BlobData>> {
        self.fetch_blob_with_body_use(account_id, blob_id, true)
            .await
    }

    /// Explicit background downloads preserve inactivity age. Authorization,
    /// source ownership and response bytes are identical to ordinary downloads.
    pub async fn fetch_blob_with_body_use(
        &self,
        account_id: &str,
        blob_id: &str,
        body_use: bool,
    ) -> Result<Option<BlobData>> {
        // Reserved `U`-prefix upload namespace (plan §1, decision 4): route to
        // the account-scoped upload store before the message path. An unknown /
        // cross-account id → Ok(None), the same clean not-found the message
        // path returns.
        if blob_id.starts_with('U') {
            let Some(upload) = self.store.get_upload(account_id, blob_id).await? else {
                return Ok(None);
            };
            return Ok(Some(BlobData {
                content_type: upload.content_type,
                // Uploads store no original filename (only the content-type); a
                // compose that references the upload supplies its own `name`,
                // and this fallback only frames a direct download.
                filename: format!("{blob_id}.bin"),
                bytes: upload.bytes,
            }));
        }
        let (stable_id, part_id) = match blob_id.split_once('.') {
            Some((sid, pid)) => (sid, Some(pid)),
            None => (blob_id, None),
        };
        let Some(raw) = self.message_raw(account_id, stable_id).await? else {
            return Ok(None);
        };
        let result = match part_id {
            None => Ok(Some(BlobData {
                content_type: "message/rfc822".to_string(),
                filename: format!("{stable_id}.eml"),
                bytes: raw,
            })),
            Some(pid) => {
                let Ok(idx) = pid.parse::<u32>() else {
                    return Ok(None);
                };
                let part = mw_mime::part_blob(&raw, idx);
                // The raw message is not needed once the part is decoded; it is
                // released before the body-use write below awaits (t55).
                drop(raw);
                let Some(part) = part else {
                    return Ok(None);
                };
                let filename = part
                    .filename
                    .unwrap_or_else(|| format!("{stable_id}.{pid}.bin"));
                Ok(Some(BlobData {
                    content_type: part.content_type,
                    filename,
                    bytes: part.bytes,
                }))
            }
        };
        if body_use && result.as_ref().is_ok_and(|value| value.is_some()) {
            self.record_cached_body_uses(account_id, &[stable_id])
                .await?;
        }
        result
    }

    /// Bounded CID path: only stored message parts, never uploads or an
    /// unbounded backend re-fetch. The raw MIME ceiling is independent of the
    /// decoded image ceiling, allowing small images within larger messages.
    pub async fn fetch_blob_limited(
        &self,
        account_id: &str,
        blob_id: &str,
        raw_limit: usize,
        part_limit: usize,
    ) -> Result<Option<BlobData>> {
        let Some((stable_id, part_id)) = blob_id.split_once('.') else {
            return Ok(None);
        };
        let Ok(part_id) = part_id.parse::<u32>() else {
            return Ok(None);
        };
        let Some(raw) = self
            .stored_raw_limited(account_id, stable_id, raw_limit)
            .await?
        else {
            return Ok(None);
        };
        let Some(part) = mw_mime::part_blob(&raw, part_id) else {
            return Ok(None);
        };
        if part.bytes.len() > part_limit {
            return Ok(None);
        }
        Ok(Some(BlobData {
            content_type: part.content_type,
            filename: part.filename.unwrap_or_else(|| "part.bin".into()),
            bytes: part.bytes,
        }))
    }

    /// Owned HTML bodies for remote-reference authorization, with no backend fetch.
    /// Bounds the sealed raw document before allocation and decoded HTML before copying.
    pub async fn message_html_limited(
        &self,
        account_id: &str,
        stable_id: &str,
        raw_limit: usize,
        html_limit: usize,
    ) -> Result<Option<Vec<String>>> {
        let Some(raw) = self
            .stored_raw_limited(account_id, stable_id, raw_limit)
            .await?
        else {
            return Ok(None);
        };
        tokio::task::spawn_blocking(move || {
            let message = mail_parser::MessageParser::default()
                .parse(&raw)
                .ok_or_else(|| EngineError::Protocol("message body cannot be parsed".into()))?;
            if message.html_body.len() > 64 {
                return Err(EngineError::Unsupported("too many HTML body parts".into()));
            }
            let mut total = 0usize;
            let mut bodies = Vec::new();
            for index in 0..message.html_body.len() {
                let Some(html) = message.body_html(index) else {
                    continue;
                };
                total = total
                    .checked_add(html.len())
                    .ok_or_else(|| EngineError::Unsupported("HTML body limit exceeded".into()))?;
                if total > html_limit {
                    return Err(EngineError::Unsupported("HTML body limit exceeded".into()));
                }
                bodies.push(html.into_owned());
            }
            Ok(Some(bodies))
        })
        .await
        .map_err(|_| EngineError::Protocol("message body task failed".into()))?
    }

    /// CID membership from the same bounded, account-scoped source as downloads.
    pub async fn inline_part_ids_limited(
        &self,
        account_id: &str,
        stable_id: &str,
        raw_limit: usize,
    ) -> Result<Vec<String>> {
        use mail_parser::{MessageParser, MimeHeaders, PartType};
        let Some(raw) = self
            .stored_raw_limited(account_id, stable_id, raw_limit)
            .await?
        else {
            return Ok(Vec::new());
        };
        let Some(message) = MessageParser::default().parse(&raw) else {
            return Ok(Vec::new());
        };
        Ok(message
            .parts
            .iter()
            .enumerate()
            .filter(|(_, part)| {
                matches!(part.body, PartType::Binary(_) | PartType::InlineBinary(_))
                    && part.content_id().is_some_and(|id| !id.trim().is_empty())
            })
            .take(256)
            .map(|(index, _)| format!("{stable_id}.{index}"))
            .collect())
    }

    pub(crate) async fn stored_raw_limited(
        &self,
        account_id: &str,
        stable_id: &str,
        limit: usize,
    ) -> Result<Option<Vec<u8>>> {
        let message = match self.store.get_message(stable_id).await {
            Ok(message) => message,
            Err(mw_store::StoreError::NotFound) => return Ok(None),
            Err(error) => return Err(error.into()),
        };
        if message.account_id != account_id {
            return Ok(None);
        }
        let Some(blob_ref) = message.blob_ref else {
            return Ok(None);
        };
        Ok(self
            .store
            .get_body_limited(account_id, &blob_ref, limit)
            .await?)
    }

    /// Raw RFC822 bytes for a stable id, scoped to `account_id`: served from the
    /// sealed body cache, else pulled from the backend by the message's server
    /// coordinates. `Ok(None)` when the id is unknown or owned by another account.
    pub(crate) async fn message_raw(
        &self,
        account_id: &str,
        stable_id: &str,
    ) -> Result<Option<Vec<u8>>> {
        let msg = match self.store.get_message(stable_id).await {
            Ok(m) => m,
            Err(mw_store::StoreError::NotFound) => return Ok(None),
            Err(e) => return Err(EngineError::Store(e)),
        };
        if msg.account_id != account_id {
            return Ok(None);
        }
        // Cache-aside on the message-body read path (plan §3 e10). Inert without
        // an attached cache; a zero-access account bypasses every shared tier.
        if msg.blob_ref.is_some()
            && let Some(raw) = self.cached_body_for_message(&msg).await?
        {
            return Ok(Some(raw));
        }
        // Body not cached (e.g. evicted): re-fetch from the backend if the
        // message still has upstream coordinates.
        if msg.uidvalidity == 0 {
            return Ok(None);
        }
        let rt = self.require_runtime(account_id)?;
        let work;
        let _fetch;
        let mut msg = msg;
        if rt.backend.supports_cached_body_refetch() {
            work = self.reader_body_work(account_id, stable_id);
            _fetch = work.fetch.lock().await;
            // The leader may have finished (or been cancelled) between the
            // first miss and admission. Recheck ownership, location and bytes.
            self.require_runtime_generation(account_id, &rt)?;
            msg = match self.store.get_message(stable_id).await {
                Ok(current) if current.account_id == account_id => current,
                Ok(_) | Err(mw_store::StoreError::NotFound) => return Ok(None),
                Err(e) => return Err(EngineError::Store(e)),
            };
            if msg.blob_ref.is_some()
                && let Some(raw) = self.cached_body_for_message(&msg).await?
            {
                return Ok(Some(raw));
            }
        }
        if let Some(mref) = self
            .imap_ref_at(&msg.mailbox_id, msg.uidvalidity, msg.uid)
            .await?
        {
            let raws = rt.backend.fetch_raw(std::slice::from_ref(&mref)).await?;
            if raws.len() > 1 || raws.first().is_some_and(|raw| raw.message_ref != mref) {
                return Err(EngineError::Protocol(
                    "mismatched message-body refetch".into(),
                ));
            }
            if let Some(first) = raws.into_iter().next() {
                if rt.backend.supports_cached_body_refetch() {
                    let mut candidate = msg;
                    let mut stored = false;
                    for _ in 0..2 {
                        self.require_runtime_generation(account_id, &rt)?;
                        if self
                            .store
                            .cache_refetched_message_body(&candidate, &first.raw)
                            .await?
                        {
                            stored = true;
                            break;
                        }
                        let current = self.store.get_message(stable_id).await?;
                        if current.account_id != account_id
                            || current.mailbox_id != candidate.mailbox_id
                            || current.uidvalidity != candidate.uidvalidity
                            || current.uid != candidate.uid
                        {
                            return Err(EngineError::Protocol(
                                "message moved during body refetch; retry the read".into(),
                            ));
                        }
                        if let Some(raw) = self.cached_body_for_message(&current).await? {
                            return Ok(Some(raw));
                        }
                        if current.blob_ref != candidate.blob_ref {
                            return Err(EngineError::Protocol(
                                "message body changed during refetch; retry the read".into(),
                            ));
                        }
                        candidate = current;
                    }
                    if !stored {
                        return Err(EngineError::Protocol(
                            "message kept changing during body refetch; retry the read".into(),
                        ));
                    }
                    self.store
                        .register_refetchable_cached_body(account_id, stable_id)
                        .await?;
                }
                return Ok(Some(first.raw));
            }
        }
        Ok(None)
    }

    // ---- maintenance (admin opt-in one-shot; plan t14 §WS3) -------------

    /// One-shot, **admin-opt-in** JWZ re-thread of an account's already-stored
    /// mail: run the full, corpora-tested JWZ set algorithm ([`crate::thread`])
    /// over the account's complete message set and re-key each `thread_id` via
    /// the store. Returns a [`RethreadSummary`](crate::maintenance::RethreadSummary)
    /// of what was touched.
    ///
    /// Idempotent — the same corpus yields the same thread ids, so a re-run is a
    /// no-op. Reuses the `messages`/`threads` tables (`assign_thread`/`set_thread`)
    /// with **no migration**.
    ///
    /// **Never automatic.** Nothing in the engine calls this; the sole callers
    /// are the admin surfaces `mw-server` mounts (an admin-session endpoint + a
    /// `maintenance rethread` CLI subcommand). Re-keying `thread_id` is a visible
    /// change to thread identity, so it is strictly admin opt-in.
    pub async fn rethread_account(
        &self,
        account_id: &str,
    ) -> Result<crate::maintenance::RethreadSummary> {
        crate::maintenance::rethread_account(self, account_id).await
    }

    /// Rebuild the search index for one account from the store: write a
    /// document for every stored message and remove documents whose message is
    /// gone. For a zero-access account it removes the account's documents and
    /// writes none. See [`crate::maintenance::rebuild_accounts`].
    ///
    /// One rebuild runs at a time; a call made while another is running returns
    /// [`EngineError::Unsupported`].
    pub async fn rebuild_search_index(
        &self,
        account_id: &str,
    ) -> Result<crate::maintenance::ReindexSummary> {
        crate::maintenance::rebuild_accounts(self, &[account_id.to_string()], false).await
    }

    /// [`Engine::rebuild_search_index`] for every account in the store.
    pub async fn rebuild_search_index_all(&self) -> Result<crate::maintenance::ReindexSummary> {
        let accounts = crate::maintenance::all_account_ids(self).await?;
        crate::maintenance::rebuild_accounts(self, &accounts, true).await
    }

    /// What the search index holds against what the store says it should.
    pub async fn search_index_status(&self) -> Result<crate::maintenance::SearchIndexStatus> {
        crate::maintenance::search_index_status(self).await
    }

    /// A mailbox-scoped view, without other users' counts or rebuild progress.
    pub async fn account_search_index_status(&self, account_id: &str) -> Result<serde_json::Value> {
        crate::maintenance::account_search_index_status(self, account_id).await
    }

    /// Reconcile stored message membership and address coverage. Returns
    /// `None` when the index is already consistent. The server calls this in
    /// the background at startup and when publication needs repair.
    pub async fn reconcile_search_index(
        &self,
    ) -> Result<Option<crate::maintenance::ReindexSummary>> {
        for attempt in 0..3 {
            let mut publication = self.index_publication_status();
            if attempt == 0
                && !publication.requires_full_rebuild
                && (publication.poisoned || publication.pending_repair_messages != 0)
                && self.recover_index_publication().await.is_ok()
            {
                publication = self.index_publication_status();
            }
            let status = self.search_index_status().await?;
            if status.documents == status.messages
                && status.zero_access_documents == 0
                && !publication.poisoned
                && !publication.requires_full_rebuild
                && publication.pending_repair_messages == 0
            {
                let accounts = crate::maintenance::all_account_ids(self).await?;
                let mismatches =
                    crate::maintenance::mismatched_index_accounts(self, &accounts).await?;
                if mismatches.is_empty() {
                    self.index_rebuild.finish_membership_validation();
                    return Ok(None);
                }
                // Only the mismatching accounts need to reread MIME. Global
                // recovery still uses its full barrier and repair epoch below.
                let summary =
                    crate::maintenance::rebuild_accounts(self, &mismatches, false).await?;
                if self.index_rebuild.membership_validation_pending()
                    && summary.failed == 0
                    && crate::maintenance::mismatched_index_accounts(self, &mismatches)
                        .await?
                        .is_empty()
                {
                    self.index_rebuild.finish_membership_validation();
                }
                return Ok(Some(summary));
            }
            match self.rebuild_search_index_all().await {
                Err(EngineError::Protocol(message))
                    if attempt < 2
                        && {
                            let reason = message
                                .strip_prefix("backend protocol error: ")
                                .unwrap_or(&message);
                            matches!(
                                reason,
                                "new index repair obligations arose during full rebuild; repeat reconciliation"
                                    | "full rebuild repair changed during completion"
                            )
                        } =>
                {
                    tracing::info!(
                        "search repair source changed during recovery; reconciling fresh owned source again"
                    );
                }
                result => return result.map(Some),
            }
        }
        unreachable!("bounded repair loop returns its final result")
    }

    // ---- change ingestion ----------------------------------------------

    /// Start the backend's watch loop; on each `MailboxChanged` re-sync then
    /// broadcast a `StateChange` so subscribed WS/SSE sessions push it to the
    /// browser (plan §1.2). Also ensures the delayed dispatcher is running.
    ///
    /// The loop is self-healing (plan §6.1): if the upstream connection drops —
    /// a `Disconnected` event, a closed channel, or a resync failing with a
    /// broken-pipe/connection-closed transport error — it re-establishes the
    /// watch (a fresh backend login) with bounded backoff and resyncs to catch
    /// up, rather than stalling ingestion until the account is re-registered.
    ///
    /// The engine owns the stop signal (stored in the runtime as a
    /// [`WatchHandle`]); dropping the runtime on `unregister`/logout tears the
    /// whole reconnect loop down.
    pub async fn start_watch(self: &Arc<Self>, account_id: &str) -> Result<()> {
        self.start_dispatcher();
        let rt = self.require_runtime(account_id)?;
        if self.postgres_account_coordination_enabled() {
            return self.start_postgres_watch(account_id, &rt);
        }

        // Establish the first watch before returning so the caller sees any
        // immediate auth/transport failure (preserving the original contract).
        let (sink, rx) = ChangeSink::coalescing();
        let handle = rt.backend.watch(sink).await?;

        let (stop_tx, stop_rx) = watch::channel(false);
        let engine = Arc::clone(self);
        let backend = Arc::clone(&rt.backend);
        let acct = account_id.to_string();
        {
            let mut accounts = self.accounts.lock().expect("accounts lock");
            let Some(current) = accounts.get_mut(account_id).filter(|current| {
                Arc::ptr_eq(&current.initial_sync, &rt.initial_sync) && !rt.initial_sync.cancelled()
            }) else {
                handle.stop();
                return Err(EngineError::Transport(
                    "account runtime was replaced".into(),
                ));
            };
            current.watch = Some(Arc::new(WatchHandle::new(stop_tx)));
        }
        tokio::spawn(watch_periodic_catchup(
            engine.clone(),
            acct.clone(),
            backend.clone(),
            stop_rx.clone(),
        ));
        tokio::spawn(async move {
            watch_loop(engine, acct, backend, handle, rx, stop_rx).await;
        });
        Ok(())
    }
}

async fn watch_periodic_catchup(
    engine: Arc<Engine>,
    account: String,
    backend: Arc<dyn AccountBackend>,
    mut stop: watch::Receiver<bool>,
) {
    loop {
        if wait_or_stop(engine.catchup_interval(), &mut stop).await {
            return;
        }
        let Some(runtime) = engine
            .runtime(&account)
            .filter(|current| Arc::ptr_eq(&current.backend, &backend))
        else {
            return;
        };
        // A scheduled sweep can wait for its next tick. Do not retain a
        // database slot while the upstream mailbox request is outstanding.
        if !engine.store().database_background_has_capacity().await {
            continue;
        }
        // Publish only when this pass changed stored mail state (t55).
        let before = engine.mail_state_token(&account).await;
        let result = tokio::select! {
            _ = stop.changed() => return,
            result = engine.resync_runtime_untimed(&account, &runtime, Some("INBOX"), false, false) => result,
        };
        match result {
            Ok(()) => {
                if state_changed(&before, &engine.mail_state_token(&account).await) {
                    engine.broadcast_state(&account).await;
                }
            }
            Err(EngineError::Auth(_)) => {
                engine.reject_runtime_credentials(&account, &backend).await;
                return;
            }
            Err(error) => tracing::warn!(%account, %error, "periodic mailbox catch-up failed"),
        }
    }
}

/// Whether mail state moved between two [`Engine::mail_state_token`] reads. A
/// failed read counts as a change, so a store error never hides a real one.
fn state_changed(
    before: &Option<HashMap<String, u64>>,
    after: &Option<HashMap<String, u64>>,
) -> bool {
    before.is_none() || after.is_none() || before != after
}

/// How often each watched account's catch-up pass runs.
const CATCHUP_INTERVAL: Duration = Duration::from_secs(60);

/// Ceiling for the reconnect backoff so a persistently-down server is retried
/// at most once a minute rather than hot-looping.
const WATCH_MAX_BACKOFF: Duration = Duration::from_secs(60);

/// Drive one account's watch stream, reconnecting on drops until the engine
/// signals stop (the `stop_rx` sender, held in the runtime, is dropped).
///
/// `handle`/`rx` are the already-established first watch; subsequent iterations
/// re-establish via `backend.watch`.
async fn watch_loop(
    engine: Arc<Engine>,
    account_id: String,
    backend: Arc<dyn AccountBackend>,
    mut handle: WatchHandle,
    mut rx: crate::backend::ChangeStream,
    mut stop_rx: watch::Receiver<bool>,
) {
    let mut backoff = Duration::from_secs(1);
    loop {
        // Consume events on the current connection until it drops or we stop.
        let dropped = consume_events(&engine, &account_id, &mut rx, &mut stop_rx).await;
        handle.stop();
        match dropped {
            WatchExit::Stop => return,
            WatchExit::Dropped => {}
        }

        // Bounded backoff before reconnecting (abort early if stopped meanwhile).
        if wait_or_stop(backoff, &mut stop_rx).await {
            return;
        }
        backoff = (backoff * 2).min(WATCH_MAX_BACKOFF);

        // Re-establish the watch (fresh backend login) and resync to catch up on
        // anything missed while disconnected.
        let (sink, new_rx) = ChangeSink::coalescing();
        match backend.watch(sink).await {
            Ok(new_handle) => {
                handle = new_handle;
                rx = new_rx;
                if let Err(e) = engine.resync_after_change(&account_id, "INBOX").await {
                    if matches!(e, EngineError::Auth(_)) {
                        engine
                            .reject_runtime_credentials(&account_id, &backend)
                            .await;
                        return;
                    }
                    tracing::warn!("resync after watch reconnect failed for {account_id}: {e}");
                } else {
                    // A watch handshake can succeed while the upstream mailbox
                    // is still unavailable. Reset only after catch-up succeeds.
                    backoff = Duration::from_secs(1);
                    engine.broadcast_state(&account_id).await;
                }
            }
            Err(EngineError::Auth(_)) => {
                engine
                    .reject_runtime_credentials(&account_id, &backend)
                    .await;
                tracing::warn!(
                    "watch authentication rejected for {account_id}; fresh sign-in required"
                );
                return;
            }
            Err(e) => {
                tracing::warn!("watch reconnect failed for {account_id}: {e}; will retry");
                // Keep looping: `consume_events` on a closed channel returns
                // immediately, so the next iteration just backs off and retries.
                let (_sink, empty_rx) = ChangeSink::coalescing();
                rx = empty_rx; // sender dropped ⇒ recv() yields None at once
            }
        }
    }
}

/// Why the event-consumption inner loop returned.
enum WatchExit {
    /// The engine asked the watch to stop (runtime dropped / logout).
    Stop,
    /// The upstream connection dropped and should be re-established.
    Dropped,
}

/// Consume change events until the connection drops or a stop is requested.
async fn consume_events(
    engine: &Arc<Engine>,
    account_id: &str,
    rx: &mut crate::backend::ChangeStream,
    stop_rx: &mut watch::Receiver<bool>,
) -> WatchExit {
    loop {
        tokio::select! {
            // `changed()` errors when the sender is dropped (runtime gone) and
            // resolves Ok when a stop is signalled — both mean "tear down".
            _ = stop_rx.changed() => return WatchExit::Stop,
            event = rx.recv() => match event {
                Some(ChangeEvent::MailboxChanged { mailbox }) => {
                    match engine.resync_after_change(account_id,&mailbox.name).await {
                        Ok(()) => engine.broadcast_state(account_id).await,
                        Err(EngineError::Auth(_)) => {
                            if let Some(rt) = engine.runtime(account_id) {
                                engine.reject_runtime_credentials(account_id, &rt.backend).await;
                            }
                            return WatchExit::Stop;
                        }
                        Err(e) if is_disconnect(&e) => {
                            tracing::warn!("resync hit a dropped connection for {account_id}: {e}; reconnecting");
                            return WatchExit::Dropped;
                        }
                        Err(e) => tracing::warn!("resync after change failed for {account_id}: {e}"),
                    }
                }
                Some(ChangeEvent::Disconnected) | None => return WatchExit::Dropped,
            },
        }
    }
}

/// Sleep for `dur`, returning `true` if a stop was requested during the wait.
async fn wait_or_stop(dur: Duration, stop_rx: &mut watch::Receiver<bool>) -> bool {
    tokio::select! {
        _ = tokio::time::sleep(dur) => false,
        _ = stop_rx.changed() => true,
    }
}

/// Whether an engine error reflects a dropped upstream connection (so the watch
/// loop should reconnect) rather than a logical failure.
fn is_disconnect(e: &EngineError) -> bool {
    match e {
        EngineError::Transport(_) => true,
        EngineError::Protocol(m) => {
            let m = m.to_ascii_lowercase();
            m.contains("broken pipe")
                || m.contains("connection closed")
                || m.contains("connection reset")
                || m.contains("connection aborted")
                || m.contains("not connected")
                || m.contains("eof")
        }
        _ => false,
    }
}

/// A resolved download blob (plan §2.4 / e14): the bytes plus the content-type
/// and filename the server puts on the `Content-Type` / `Content-Disposition`
/// headers. Produced by [`Engine::fetch_blob`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BlobData {
    /// MIME type: `message/rfc822` for a whole message, the part's type for a part.
    pub content_type: String,
    /// Suggested download filename.
    pub filename: String,
    /// The blob bytes.
    pub bytes: Vec<u8>,
}

/// Derive cached numeric coordinates or a preferred UID for opaque allocation.
fn coords(mref: &MessageRef) -> (u32, u32) {
    match mref {
        MessageRef::Imap {
            uidvalidity, uid, ..
        } => (*uidvalidity, *uid),
        MessageRef::Pop3 { uidl } => (0, pop3_pseudo_uid(uidl)),
        // A bridge/plugin ref carries an opaque native id (Graph/Gmail id, EWS ItemId);
        // treat it exactly like a UIDL — the opaque string is the identity of record,
        // with a deterministic preferred UID for allocation inside the store.
        MessageRef::Plugin { raw } => (0, pop3_pseudo_uid(raw)),
    }
}

/// A stable, non-zero pseudo-UID derived from a POP3 UIDL.
fn pop3_pseudo_uid(uidl: &str) -> u32 {
    let mut h = DefaultHasher::new();
    uidl.hash(&mut h);
    (h.finish() as u32) | 1
}

#[cfg(test)]
mod upload_blob_tests {
    //! `store_upload` + the `fetch_blob` `U`-prefix branch (plan §1 / t15 E3).
    //! The stored-message resolution path is proven end-to-end by
    //! `tests/t14_attach.rs`; these unit tests cover the new upload namespace and
    //! confirm it does not capture ordinary (pure-hex) stableIds.

    use std::path::{Path, PathBuf};
    use std::sync::Arc;

    use mw_store::{FsUploadBackend, ServerKey, Store};

    use super::Engine;

    /// A unique temp dir for one test's FS upload backend (no `tempfile`
    /// dev-dependency, mirroring the mw-store upload tests).
    fn temp_root(tag: &str) -> PathBuf {
        let unique = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        std::env::temp_dir().join(format!("mw-engine-upload-{tag}-{unique}"))
    }

    async fn engine_with_uploads(root: &Path) -> Engine {
        let store = Store::open_in_memory(ServerKey::generate())
            .await
            .unwrap()
            .with_upload_backend(Arc::new(FsUploadBackend::new(root.to_path_buf())));
        Engine::new(store)
    }

    #[tokio::test]
    async fn store_upload_then_fetch_blob_returns_exact_bytes_and_type() {
        let root = temp_root("roundtrip");
        let engine = engine_with_uploads(&root).await;
        let bytes = b"\x89PNG\r\n\x1a\n upload payload";

        let blob_id = engine
            .store_upload("acct-a", "image/png", bytes)
            .await
            .unwrap();
        assert!(blob_id.starts_with('U'), "upload blobId is U-prefixed");
        assert_eq!(blob_id.len(), 65, "U + 64-hex");

        let blob = engine
            .fetch_blob("acct-a", &blob_id)
            .await
            .unwrap()
            .expect("upload blobId resolves");
        assert_eq!(blob.content_type, "image/png");
        assert_eq!(blob.bytes, bytes);
        assert!(
            blob.filename.ends_with(".bin"),
            "download filename fallback"
        );

        let _ = std::fs::remove_dir_all(&root);
    }

    #[tokio::test]
    async fn fetch_blob_upload_is_account_scoped() {
        let root = temp_root("scope");
        let engine = engine_with_uploads(&root).await;
        let blob_id = engine
            .store_upload("acct-a", "text/plain", b"hi")
            .await
            .unwrap();

        // Another account's fetch of the same `U`-id resolves to nothing.
        assert!(
            engine
                .fetch_blob("acct-b", &blob_id)
                .await
                .unwrap()
                .is_none()
        );
        // The owner still resolves it.
        assert!(
            engine
                .fetch_blob("acct-a", &blob_id)
                .await
                .unwrap()
                .is_some()
        );

        let _ = std::fs::remove_dir_all(&root);
    }

    #[tokio::test]
    async fn bogus_upload_id_is_clean_not_found() {
        let root = temp_root("bogus");
        let engine = engine_with_uploads(&root).await;
        // A well-formed but unknown `U`-id → Ok(None), never an error/panic.
        let bogus = format!("U{}", "0".repeat(64));
        assert!(engine.fetch_blob("acct-a", &bogus).await.unwrap().is_none());

        let _ = std::fs::remove_dir_all(&root);
    }

    #[tokio::test]
    async fn pure_hex_stable_id_is_not_captured_by_the_upload_branch() {
        let root = temp_root("stableid");
        let engine = engine_with_uploads(&root).await;
        // A pure lowercase-64-hex id is a message stableId, never an upload id: it
        // must route to the message path (which returns a clean `None` for an
        // unknown message here), NOT the `U`-prefix upload branch.
        let stable_id = "a".repeat(64);
        assert!(
            engine
                .fetch_blob("acct-a", &stable_id)
                .await
                .unwrap()
                .is_none()
        );

        let _ = std::fs::remove_dir_all(&root);
    }
}

#[cfg(test)]
#[path = "plugin_tombstone_tests.rs"]
mod plugin_tombstone_tests;

#[cfg(test)]
#[path = "catchup_broadcast_tests.rs"]
mod catchup_broadcast_tests;

/// How [`Engine::ingest_message`] treats one message.
#[derive(Clone, Copy, Debug, Default)]
pub(crate) struct IngestOptions {
    /// A new delivery: ingest rules, spam classification and the
    /// `MessageReceived` event apply (never to a draft).
    pub(crate) arrival: bool,
    /// The Message-ID was generated by this engine for this message, so a
    /// message without ancestors starts a thread no row exists for yet.
    pub(crate) generated_message_id: bool,
    /// Return after the ingest commit without waiting for the search index;
    /// the update is journaled in that commit (draft saves only).
    pub(crate) index_after_return: bool,
}

/// What [`Engine::ingest_message`] wrote.
#[derive(Clone, Debug)]
pub(crate) struct Ingested {
    pub(crate) stable_id: String,
    /// The Email state of the change row the ingest wrote, if it wrote one.
    pub(crate) email_state: Option<u64>,
}

#[cfg(test)]
#[path = "draft_write_tests.rs"]
mod draft_write_tests;
