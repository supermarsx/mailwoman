//! Admin-opt-in, one-shot engine maintenance (plan t14 §WS3 / E5).
//!
//! 26.13 shipped JWZ threading as **new-ingest-only**: newly-arriving mail is
//! threaded, historical `thread_id`s are never re-keyed ([`crate::thread`]). This
//! module adds the deliberate, explicit escape hatch — a **one-shot re-thread**
//! that runs the full, corpora-tested JWZ *set* algorithm ([`thread::thread`])
//! over an account's complete stored message set and re-keys every message's
//! `thread_id` accordingly.
//!
//! ## Never automatic
//! Nothing in the engine calls this on its own. The sole callers are the admin
//! surfaces `mw-server` mounts (an admin-session-gated endpoint + a
//! `maintenance rethread` CLI subcommand). Re-keying `thread_id` is a **visible**
//! change to thread identity, so it is strictly admin opt-in.
//!
//! ## Idempotent, no migration
//! The thread key for a group is its RFC 5256 thread root (`References[0]`, else
//! `In-Reply-To`, else the message's own `Message-ID`) mapped through the store's
//! [`assign_thread`](mw_store::Store::assign_thread), which persists a stable
//! `root_message_id → thread_id` row. The same corpus therefore always produces
//! the same forest, the same root keys, and — because `assign_thread` reuses the
//! existing row — the same `thread_id`s. A second run rewrites each message to
//! the value it already holds: a no-op. It reuses the shipped `messages` /
//! `threads` tables via `set_thread` / `assign_thread`, so **no migration** is
//! needed.
//!
//! ## Search-index rebuild
//! The second half of this module is unrelated to threading and is **not**
//! opt-in: [`rebuild_accounts`] rewrites the search index from the store. It
//! runs at server start when the index and the store disagree
//! ([`Engine::reconcile_search_index`]) and on demand from the admin surface.
//! It changes nothing a client can see except which messages search finds.

use std::collections::{HashMap, HashSet};
use std::sync::atomic::Ordering;

use crate::backend::{EngineError, Result};
use crate::engine::Engine;
use crate::thread::{self, Message as ThreadMessage, ThreadNode};

/// Page size for enumerating a mailbox's stored message ids.
const PAGE: i64 = 500;

/// What a re-thread pass touched. Per-account calls return `accounts == 1`;
/// [`merge`](RethreadSummary::merge) lets a caller (the admin endpoint / CLI)
/// aggregate several accounts into one report.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct RethreadSummary {
    /// Accounts re-threaded (1 per [`Engine::rethread_account`] call).
    pub accounts: usize,
    /// Stored messages considered.
    pub messages: usize,
    /// Distinct threads (re-)keyed.
    pub threads: usize,
    /// Messages whose `thread_id` actually changed (0 on an idempotent re-run).
    pub reassigned: usize,
}

impl RethreadSummary {
    /// Fold another account's summary into this one.
    pub fn merge(&mut self, other: &RethreadSummary) {
        self.accounts += other.accounts;
        self.messages += other.messages;
        self.threads += other.threads;
        self.reassigned += other.reassigned;
    }
}

/// One stored message reconstructed for re-threading.
struct Loaded {
    stable_id: String,
    current_thread: Option<String>,
    msg: ThreadMessage,
}

/// Re-thread every message of `account_id` in one shot (see the module docs).
///
/// Invoked only through [`Engine::rethread_account`]; never automatic.
pub(crate) async fn rethread_account(engine: &Engine, account_id: &str) -> Result<RethreadSummary> {
    let store = engine.store();

    // 1. Enumerate every stored message for the account across all mailboxes,
    //    reconstructing the JWZ `Message` from each sealed body. The envelope
    //    (`envelope_json`) does not carry References/In-Reply-To, so the raw body
    //    is re-parsed; the `message_id` column is the fallback identity.
    let mut loaded: Vec<Loaded> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();
    for mb in store.list_mailboxes(account_id).await? {
        let mut offset = 0i64;
        loop {
            let ids = store.list_message_ids(&mb.id, PAGE, offset).await?;
            let got = ids.len() as i64;
            for sid in ids {
                if !seen.insert(sid.clone()) {
                    continue; // a message lives in exactly one mailbox; guard anyway
                }
                if let Some(l) = load_message(engine, &sid).await? {
                    loaded.push(l);
                }
            }
            if got < PAGE {
                break;
            }
            offset += PAGE;
        }
    }

    // Deterministic input order → deterministic grouping + keys across re-runs.
    loaded.sort_by(|a, b| a.stable_id.cmp(&b.stable_id));

    // Message-ID → indices into `loaded` (duplicates share a Message-ID).
    let mut by_mid: HashMap<String, Vec<usize>> = HashMap::new();
    for (i, l) in loaded.iter().enumerate() {
        if let Some(mid) = &l.msg.message_id {
            by_mid.entry(mid.clone()).or_default().push(i);
        }
    }

    // 2. Run the full, corpora-tested JWZ set algorithm for the grouping (the
    //    prune + subject-gather the incremental ingest path deliberately skips).
    let msgs: Vec<ThreadMessage> = loaded.iter().map(|l| l.msg.clone()).collect();
    let forest = thread::thread(&msgs);

    // 3. Re-key each thread on its RFC 5256 root, then write every member.
    let mut summary = RethreadSummary {
        accounts: 1,
        ..Default::default()
    };
    for tree in &forest {
        let mut mids = Vec::new();
        collect_mids(tree, &mut mids);
        mids.sort();
        mids.dedup();
        // An all-id-less group has no stable key; leave it unthreaded, matching
        // the new-ingest path (a message with no usable identity is never
        // threaded). Such messages also carry `message_id = None`, so they are
        // not represented in `mids` and are untouched here.
        let Some(key) = root_key(&mids, &by_mid, &loaded) else {
            continue;
        };
        let thread_id = store.assign_thread(account_id, &key).await?;
        summary.threads += 1;
        for mid in &mids {
            let Some(idxs) = by_mid.get(mid) else {
                continue;
            };
            for &i in idxs {
                let l = &loaded[i];
                if l.current_thread.as_deref() != Some(thread_id.as_str()) {
                    summary.reassigned += 1;
                }
                store.set_thread(&l.stable_id, &thread_id).await?;
            }
        }
    }
    summary.messages = loaded.len();
    Ok(summary)
}

/// Reconstruct one stored message's JWZ inputs. `Ok(None)` if it vanished
/// mid-scan.
async fn load_message(engine: &Engine, stable_id: &str) -> Result<Option<Loaded>> {
    let store = engine.store();
    let msg = match store.get_message(stable_id).await {
        Ok(m) => m,
        Err(mw_store::StoreError::NotFound) => return Ok(None),
        Err(e) => return Err(e.into()),
    };
    // Prefer the sealed body (carries the References/In-Reply-To chain); fall
    // back to just the `message_id` column when the body is absent/unparseable.
    let parsed = match &msg.blob_ref {
        Some(blob) => match store.get_body(blob).await? {
            Some(raw) => mw_mime::parse(&raw).ok(),
            None => None,
        },
        None => None,
    };
    let tmsg = match parsed {
        Some(p) => ThreadMessage::from_envelope(&p.envelope, p.email.subject.as_deref()),
        None => ThreadMessage {
            message_id: msg.message_id.clone(),
            ..ThreadMessage::default()
        },
    };
    Ok(Some(Loaded {
        stable_id: stable_id.to_string(),
        current_thread: msg.thread_id.clone(),
        msg: tmsg,
    }))
}

/// Depth-first collect of the real Message-IDs in a container tree (phantom /
/// synthetic containers carry `None` and are skipped).
fn collect_mids(node: &ThreadNode, out: &mut Vec<String>) {
    if let Some(mid) = &node.message_id {
        out.push(mid.clone());
    }
    for c in &node.children {
        collect_mids(c, out);
    }
}

/// The stable thread key for a tree: the lexicographically-smallest RFC 5256
/// thread root over its member messages. Every reply in a thread shares
/// `References[0]` (the original's id), and the original itself contributes its
/// own `Message-ID`, so this recovers the thread's root — even a never-seen
/// (phantom) original — and lands on the same id the new-ingest path would.
/// `None` only for an all-id-less group.
fn root_key(
    mids: &[String],
    by_mid: &HashMap<String, Vec<usize>>,
    loaded: &[Loaded],
) -> Option<String> {
    let mut best: Option<String> = None;
    for mid in mids {
        let Some(idxs) = by_mid.get(mid) else {
            continue;
        };
        for &i in idxs {
            if let Some(cand) = message_root_candidate(&loaded[i].msg)
                && best.as_deref().is_none_or(|b| cand.as_str() < b)
            {
                best = Some(cand);
            }
        }
    }
    best
}

/// The RFC 5256 thread-root candidate for a single message: `References[0]`,
/// else `In-Reply-To`, else its own `Message-ID`.
fn message_root_candidate(m: &ThreadMessage) -> Option<String> {
    m.references
        .first()
        .cloned()
        .or_else(|| m.in_reply_to.clone())
        .or_else(|| m.message_id.clone())
}

// ── search-index rebuild ─────────────────────────────────────────────────────

/// Documents written per index commit during a rebuild. A commit is the
/// expensive part of an index write, so the rebuild commits once per chunk.
const REINDEX_CHUNK: usize = 200;

/// A progress line is logged each time this many more messages are done.
const REINDEX_LOG_EVERY: u64 = 5_000;

/// What a search-index rebuild did.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct ReindexSummary {
    /// Accounts processed.
    pub accounts: usize,
    /// Stored messages read.
    pub messages: usize,
    /// Index documents written.
    pub indexed: usize,
    /// Index documents removed: documents whose message is no longer stored,
    /// and every document of a zero-access account.
    pub removed: usize,
    /// Accounts that are zero-access and therefore have no index documents.
    pub zero_access: usize,
    /// Stored messages that could not be read back into a document.
    pub failed: usize,
}

impl ReindexSummary {
    fn merge(&mut self, other: &ReindexSummary) {
        self.accounts += other.accounts;
        self.messages += other.messages;
        self.indexed += other.indexed;
        self.removed += other.removed;
        self.zero_access += other.zero_access;
        self.failed += other.failed;
    }
}

/// The search index measured against the store.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct SearchIndexStatus {
    /// Live documents in the index, all accounts.
    pub documents: u64,
    /// Documents backed by headers or metadata because full MIME exceeded the
    /// publication budget. Queries on those accounts also check stored mail.
    pub partial_documents: u64,
    /// A retained index is being compared to authoritative message IDs.
    pub validating_membership: bool,
    /// Stored messages of standard (not zero-access) accounts: the number of
    /// documents a complete index holds.
    pub messages: u64,
    /// Documents the index holds for zero-access accounts. A correct index
    /// holds none.
    pub zero_access_documents: u64,
    /// Whether the index is on disk (`false`: in RAM, rebuilt at every start).
    pub persistent: bool,
    /// Whether a rebuild is running now.
    pub rebuilding: bool,
    /// Messages processed by the running rebuild, or by the last one.
    pub rebuild_done: u64,
    /// Messages the running rebuild set out to process, or the last one did.
    pub rebuild_total: u64,
    /// Index publication journal rows not yet applied to the index (t34,
    /// `MW_INDEX_PUBLICATION_ACK=journal`). Always 0 while the journal is not
    /// in use in this process, without a SQL read. The index is not ready
    /// while this is above 0.
    pub journal_rows: u64,
}

impl SearchIndexStatus {
    /// Whether the index agrees with the store and has nothing pending: no
    /// rebuild running, one document per indexable message, no zero-access
    /// documents and no unapplied journal rows.
    pub fn ready(&self) -> bool {
        !self.rebuilding
            && !self.validating_membership
            && self.documents == self.messages
            && self.partial_documents == 0
            && self.zero_access_documents == 0
            && self.journal_rows == 0
    }
}

fn index_err(e: mw_search::SearchError) -> EngineError {
    EngineError::Protocol(format!("search index: {e}"))
}

/// Every account a rebuild has to visit: the accounts table, any account
/// registered in the engine that the table does not list, and any account the
/// index holds documents for. The last group is what removes the documents of
/// an account that has since been deleted from the store: it has no stored
/// messages, so all of its documents are stale.
pub(crate) async fn all_account_ids(engine: &Engine) -> Result<Vec<String>> {
    let mut ids: Vec<String> = engine
        .store()
        .list_accounts()
        .await?
        .into_iter()
        .map(|a| a.id)
        .collect();
    let indexed = engine
        .search_handle()
        .indexed_account_ids()
        .map_err(index_err)?;
    for id in engine.registered_accounts().into_iter().chain(indexed) {
        if !ids.contains(&id) {
            ids.push(id);
        }
    }
    Ok(ids)
}

/// Stored messages of one account, summed over its mailboxes.
async fn stored_message_count(engine: &Engine, account_id: &str) -> Result<u64> {
    Ok(engine.store().count_account_messages(account_id).await?)
}

/// Match stable IDs before trusting a retained index. Counts alone can hide a
/// missing message behind a stale document, even within the same account.
pub(crate) async fn mismatched_index_accounts(
    engine: &Engine,
    accounts: &[String],
) -> Result<Vec<String>> {
    let search = engine.search_handle();
    let mut mismatches = Vec::new();
    for account in accounts {
        if !engine.index_allowed(account).await {
            continue;
        }
        let stored = engine
            .store()
            .list_account_message_ids(account, i64::MAX, 0)
            .await?;
        let scoped = account.clone();
        let index = std::sync::Arc::clone(search);
        let matches =
            tokio::task::spawn_blocking(move || index.account_membership_matches(&scoped, &stored))
                .await
                .map_err(|error| {
                    EngineError::Protocol(format!("search membership worker failed: {error}"))
                })?
                .map_err(index_err)?;
        engine.index_rebuild.record_membership(account, matches);
        if !matches {
            mismatches.push(account.clone());
        }
    }
    Ok(mismatches)
}

pub(crate) async fn search_index_status(engine: &Engine) -> Result<SearchIndexStatus> {
    let search = engine.search_handle();
    let mut status = SearchIndexStatus {
        documents: search.num_docs(),
        partial_documents: search.incomplete_content_doc_count().map_err(index_err)?,
        validating_membership: engine.index_rebuild.membership_validation_pending(),
        persistent: engine.search_index_dir().is_some(),
        rebuilding: engine.index_rebuild.running.load(Ordering::SeqCst),
        rebuild_done: engine.index_rebuild.done.load(Ordering::SeqCst),
        rebuild_total: engine.index_rebuild.total.load(Ordering::SeqCst),
        journal_rows: engine.index_publisher.journal_rows_if_active().await?,
        ..Default::default()
    };
    for account_id in all_account_ids(engine).await? {
        if engine.index_allowed(&account_id).await {
            status.messages += stored_message_count(engine, &account_id).await?;
        } else {
            status.zero_access_documents +=
                search.account_doc_count(&account_id).map_err(index_err)?;
        }
    }
    Ok(status)
}

pub(crate) async fn account_search_index_status(
    engine: &Engine,
    account_id: &str,
) -> Result<serde_json::Value> {
    let allowed = engine.index_allowed(account_id).await;
    let documents = engine
        .search_handle()
        .account_doc_count(account_id)
        .map_err(index_err)?;
    let content_documents = engine
        .search_handle()
        .account_content_doc_count(account_id)
        .map_err(index_err)?;
    let messages = if allowed {
        stored_message_count(engine, account_id).await?
    } else {
        0
    };
    Ok(
        serde_json::json!({"documents":documents,"messages":messages,"partialDocuments":documents.saturating_sub(content_documents),"addressDocuments":engine.search_handle().account_address_doc_count(account_id).map_err(index_err)?,"indexAllowed":allowed,"membershipVerified":engine.index_rebuild.membership_verified(account_id),"persistent":engine.search_index_dir().is_some(),"busy":engine.index_rebuild.running.load(Ordering::SeqCst)}),
    )
}

/// Rebuild the search index for `accounts`, one after another.
///
/// Single-flight: a call made while a rebuild is running is refused with
/// [`EngineError::Unsupported`] rather than queued, so two rebuilds never
/// interleave their commits.
pub(crate) async fn rebuild_accounts(
    engine: &Engine,
    accounts: &[String],
    full: bool,
) -> Result<ReindexSummary> {
    let state = &engine.index_rebuild;
    let Ok(_guard) = state.lock.try_lock() else {
        return Err(EngineError::Unsupported(
            "a search index rebuild is already running".to_string(),
        ));
    };
    let mut total = 0u64;
    for account_id in accounts {
        total += stored_message_count(engine, account_id).await?;
    }
    // Capture the repair boundary only after winning rebuild admission.
    let repair = if full {
        let status = engine.index_publication_status();
        // Backfilling a clean but incomplete index can run alongside mail
        // changes. Actual unverified publications still require a barrier.
        let pause =
            status.poisoned || status.requires_full_rebuild || status.pending_repair_messages != 0;
        let epoch = engine.index_publisher.begin_full_rebuild(pause);
        Some((epoch, engine.index_publisher.journal_capture().await?))
    } else {
        None
    };
    state.done.store(0, Ordering::SeqCst);
    state.total.store(total, Ordering::SeqCst);
    state.running.store(true, Ordering::SeqCst);
    // Rebuild callers may disappear while the owner finishes accepted work.
    // Always release the visible running state when this future is dropped.
    struct Running<'a>(&'a std::sync::atomic::AtomicBool);
    impl Drop for Running<'_> {
        fn drop(&mut self) {
            self.0.store(false, Ordering::SeqCst);
        }
    }
    let _running = Running(&state.running);

    let started = std::time::Instant::now();
    let mut summary = ReindexSummary::default();
    let mut result = Ok(());
    for account_id in accounts {
        match rebuild_account(engine, account_id).await {
            Ok(s) => summary.merge(&s),
            Err(e) => {
                result = Err(e);
                break;
            }
        }
    }
    result?;
    if let Some((epoch, journal_upto)) = repair
        && summary.failed == 0
    {
        engine.index_publisher.finish_full_rebuild(epoch).await?;
        if let Some(upto) = journal_upto {
            engine.index_publisher.journal_trim(upto).await?;
        }
    }
    if full
        && state.membership_validation_pending()
        && mismatched_index_accounts(engine, accounts)
            .await?
            .is_empty()
        && summary.failed == 0
    {
        state.finish_membership_validation();
    }
    tracing::info!(
        "search index rebuild finished in {:.1}s: {} account(s), {} message(s) read, {} document(s) written, {} removed, {} zero-access account(s) left unindexed, {} unreadable",
        started.elapsed().as_secs_f64(),
        summary.accounts,
        summary.messages,
        summary.indexed,
        summary.removed,
        summary.zero_access,
        summary.failed
    );
    Ok(summary)
}

/// Rebuild one account. The caller holds the single-flight lock.
async fn rebuild_account(engine: &Engine, account_id: &str) -> Result<ReindexSummary> {
    let store = engine.store();
    let search = engine.search_handle();
    let mut summary = ReindexSummary {
        accounts: 1,
        ..Default::default()
    };
    if engine.index_paused(account_id).await {
        // Art.18 restriction: nothing is added to or removed from the index.
        return Ok(summary);
    }
    if !engine.index_allowed(account_id).await {
        engine.search_ram.forget(account_id);
        summary.zero_access = 1;
        let receipt = engine
            .publish_current_index(
                account_id,
                vec![],
                crate::index_publication::PublicationMode::Rebuild,
            )
            .await?;
        summary.removed = receipt.removed_account_documents as usize;
        return Ok(summary);
    }

    // The ids indexed BEFORE the store is read. Whatever is in this set and not
    // in the store afterwards is stale. Taking it first is what keeps a message
    // ingested during the rebuild from being mistaken for stale: it is in
    // neither set, or only in the store's.
    let indexed_before: HashSet<String> = search
        .account_stable_ids(account_id)
        .map_err(index_err)?
        .into_iter()
        .collect();

    // Snapshot the IDs in one read. Offset paging over moving folders can skip
    // rows when a rebuild runs alongside sync and moves.
    let stored: HashSet<String> = store
        .list_account_message_ids(account_id, i64::MAX, 0)
        .await?
        .into_iter()
        .collect();
    let chunk_size = REINDEX_CHUNK.min(engine.index_publication_status().max_batch_documents);
    let mut batch: Vec<String> = Vec::with_capacity(chunk_size);
    for sid in &stored {
        summary.messages += 1;
        let done = engine.index_rebuild.done.fetch_add(1, Ordering::SeqCst) + 1;
        if done.is_multiple_of(REINDEX_LOG_EVERY) {
            tracing::info!(
                "search index rebuild: {done} of {} message(s)",
                engine.index_rebuild.total.load(Ordering::SeqCst)
            );
        }
        // The dedicated owner rechecks ownership and source before publishing.
        batch.push(sid.clone());
        if batch.len() == chunk_size && !flush(engine, account_id, &mut batch, &mut summary).await?
        {
            return Ok(summary);
        }
    }
    if !flush(engine, account_id, &mut batch, &mut summary).await? {
        return Ok(summary);
    }

    let stale: Vec<String> = indexed_before.difference(&stored).cloned().collect();
    for chunk in stale.chunks(chunk_size) {
        // This is a rebuild barrier even when the enumerated ID is absent:
        // ordinary admission remains closed throughout global repair. The
        // owner still checks current ownership/source before deleting anything.
        let receipt = engine
            .publish_current_index(
                account_id,
                chunk.to_vec(),
                crate::index_publication::PublicationMode::Rebuild,
            )
            .await?;
        // A row inserted/moved after enumeration is reconciled, never blindly
        // deleted. Do not count suppressed/restricted work as removed.
        summary.removed += receipt.removed_account_documents as usize;
        if !receipt.suppressed {
            summary.removed += chunk.len().saturating_sub(receipt.considered_messages);
        }
    }
    Ok(summary)
}

/// Commit one chunk of a rebuild. Returns
/// `false` when the account turned zero-access since the rebuild of it began:
/// the chunk is discarded, the account's documents are removed, `summary` is
/// rewritten to say so, and the caller stops.
pub(crate) fn is_missing_index_source(error: &EngineError) -> bool {
    matches!(error,EngineError::Protocol(message) if message.contains("source bytes are unavailable")||message.contains("legacy index content witness")||message.contains("source MIME is invalid")||message.contains("source envelope is invalid"))
}
async fn flush(
    engine: &Engine,
    account_id: &str,
    batch: &mut Vec<String>,
    summary: &mut ReindexSummary,
) -> Result<bool> {
    if !engine.index_allowed(account_id).await {
        batch.clear();
        summary.indexed = 0;
        summary.zero_access = 1;
        let receipt = engine
            .publish_current_index(
                account_id,
                vec![],
                crate::index_publication::PublicationMode::Rebuild,
            )
            .await?;
        summary.removed = receipt.removed_account_documents as usize;
        return Ok(false);
    }
    let mut pending = vec![std::mem::take(batch)];
    while let Some(ids) = pending.pop() {
        if ids.is_empty() {
            continue;
        }
        let result = engine
            .publish_current_index(
                account_id,
                ids.clone(),
                crate::index_publication::PublicationMode::Rebuild,
            )
            .await;
        let receipt = match result {
            Ok(receipt) => receipt,
            Err(error) if crate::index_publication::exceeds_rebuild_budget(&error) => {
                if ids.len() > 1 {
                    let half = ids.len() / 2;
                    pending.push(ids[half..].to_vec());
                    pending.push(ids[..half].to_vec());
                } else {
                    summary.failed += 1;
                    tracing::warn!(account=%account_id,message=%ids[0],%error,"search rebuild source exceeds the per-message budget");
                }
                continue;
            }
            Err(error) if is_missing_index_source(&error) => {
                if ids.len() > 1 {
                    let half = ids.len() / 2;
                    pending.push(ids[half..].to_vec());
                    pending.push(ids[..half].to_vec());
                    continue;
                }
                let id = ids[0].clone();
                // Reuse the authenticated ownership-fenced body recovery path;
                // background repair never renews cached-body inactivity age.
                let size_allowed = engine.store().get_message(&id).await.is_ok_and(|message| {
                    message.account_id == account_id && message.size <= 64 * 1024 * 1024
                });
                let recovered = size_allowed
                    && !engine.index_paused(account_id).await
                    && engine.index_allowed(account_id).await
                    && engine
                        .body_refetchable_accounts()
                        .iter()
                        .any(|account| account == account_id)
                    && matches!(
                        tokio::time::timeout(
                            std::time::Duration::from_secs(30),
                            engine.fetch_blob_with_body_use(account_id, &id, false)
                        )
                        .await,
                        Ok(Ok(Some(_)))
                    );
                if recovered {
                    match engine
                        .publish_current_index(
                            account_id,
                            ids,
                            crate::index_publication::PublicationMode::Rebuild,
                        )
                        .await
                    {
                        Ok(receipt) => receipt,
                        Err(error) if is_missing_index_source(&error) => {
                            summary.failed += 1;
                            tracing::warn!(account=%account_id,message=%id,error=%error,"search rebuild source remains pending after recovery");
                            continue;
                        }
                        Err(error) => return Err(error),
                    }
                } else {
                    summary.failed += 1;
                    tracing::warn!(account=%account_id,message=%id,error=%error,"search rebuild skipped unavailable source; other messages continue");
                    continue;
                }
            }
            Err(error) => return Err(error),
        };
        summary.removed += receipt.removed_account_documents as usize;
        if receipt.suppressed {
            if !engine.index_allowed(account_id).await {
                summary.indexed = 0;
                summary.zero_access = 1;
            }
            return Ok(false);
        }
        summary.indexed += receipt.considered_messages;
    }

    Ok(true)
}

#[cfg(test)]
mod tests {
    use super::*;
    use mw_store::{
        AccountKind, Credentials, MailboxUpsert, MessageUpsert, NewAccount, ServerKey, Store,
    };

    /// A minimal RFC822 message with the threading headers under test.
    fn raw_msg(mid: &str, refs: &[&str], irt: Option<&str>, subject: &str) -> Vec<u8> {
        let mut h = format!(
            "Message-ID: <{mid}>\r\n\
             From: s@x\r\n\
             To: me@x\r\n\
             Subject: {subject}\r\n\
             Date: Wed, 01 Jul 2026 09:00:00 +0000\r\n"
        );
        if !refs.is_empty() {
            let joined = refs
                .iter()
                .map(|r| format!("<{r}>"))
                .collect::<Vec<_>>()
                .join(" ");
            h.push_str(&format!("References: {joined}\r\n"));
        }
        if let Some(i) = irt {
            h.push_str(&format!("In-Reply-To: <{i}>\r\n"));
        }
        h.push_str("\r\nbody text\r\n");
        h.into_bytes()
    }

    async fn seed(
        store: &Store,
        account: &str,
        mailbox: &str,
        uid: u32,
        mid: &str,
        raw: &[u8],
    ) -> String {
        let blob = store.put_body(account, raw).await.unwrap();
        store
            .upsert_message(&MessageUpsert {
                account_id: account,
                mailbox_id: mailbox,
                uid,
                uidvalidity: 1,
                message_id: Some(mid),
                thread_id: None,
                internaldate: Some("2026-07-01T09:00:00Z"),
                size: raw.len() as u64,
                flags_json: "[]",
                envelope: None,
                blob_ref: Some(&blob),
            })
            .await
            .unwrap()
    }

    /// Out-of-order corpus (replies before their original + a truncated
    /// References chain) re-threads to the full-set JWZ grouping and a second
    /// run is a no-op.
    #[tokio::test]
    async fn backfill_converges_and_is_idempotent() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let account = store
            .create_account(
                &NewAccount {
                    kind: AccountKind::Imap,
                    host: "imap.example.org",
                    port: 993,
                    tls: "implicit",
                    username: "me@x",
                    sync_policy_json: "{}",
                },
                &Credentials {
                    username: "me@x".into(),
                    password: "pw".into(),
                },
            )
            .await
            .unwrap();
        let mailbox = store
            .upsert_mailbox(&MailboxUpsert {
                account_id: &account,
                name: "INBOX",
                role: Some("inbox"),
                uidvalidity: 1,
                uidnext: 100,
                highestmodseq: 0,
                total: 0,
                unread: 0,
                parent_id: None,
            })
            .await
            .unwrap();

        // Seed OUT OF ORDER: replies (incl. one with a truncated References chain
        // that only reaches `a@x`) arrive before the original; an unrelated
        // message forms a second thread.
        let b = seed(
            &store,
            &account,
            &mailbox,
            1,
            "b@x",
            &raw_msg("b@x", &["o@x", "a@x"], Some("a@x"), "Re: Plan"),
        )
        .await;
        let c = seed(
            &store,
            &account,
            &mailbox,
            2,
            "c@x",
            &raw_msg("c@x", &["a@x"], Some("a@x"), "Re: Plan"), // truncated: only reaches a@x
        )
        .await;
        let a = seed(
            &store,
            &account,
            &mailbox,
            3,
            "a@x",
            &raw_msg("a@x", &["o@x"], Some("o@x"), "Re: Plan"),
        )
        .await;
        let o = seed(
            &store,
            &account,
            &mailbox,
            4,
            "o@x",
            &raw_msg("o@x", &[], None, "Plan"),
        )
        .await;
        let other = seed(
            &store,
            &account,
            &mailbox,
            5,
            "other@x",
            &raw_msg("other@x", &[], None, "Something else"),
        )
        .await;

        let engine = Engine::new(store);

        // Nothing is threaded yet.
        for id in [&o, &a, &b, &c, &other] {
            assert_eq!(
                engine.store().get_message(id).await.unwrap().thread_id,
                None
            );
        }

        // ---- first run: re-thread ----
        let s1 = engine.rethread_account(&account).await.unwrap();
        assert_eq!(s1.accounts, 1);
        assert_eq!(s1.messages, 5);
        assert_eq!(
            s1.threads, 2,
            "the reply chain + the standalone = 2 threads"
        );
        assert_eq!(s1.reassigned, 5, "every message moved from unthreaded");

        let tid = |id: &str| {
            let engine = &engine;
            let id = id.to_string();
            async move { engine.store().get_message(&id).await.unwrap().thread_id }
        };
        let to = tid(&o).await;
        let ta = tid(&a).await;
        let tb = tid(&b).await;
        let tc = tid(&c).await;
        let tother = tid(&other).await;

        // The reply chain (incl. the truncated-References `c@x`) converges.
        assert!(to.is_some());
        assert_eq!(to, ta);
        assert_eq!(to, tb);
        assert_eq!(to, tc, "truncated References chain still converges");
        // The unrelated message is a distinct thread.
        assert!(tother.is_some());
        assert_ne!(to, tother);

        // ---- second run: idempotent no-op ----
        let s2 = engine.rethread_account(&account).await.unwrap();
        assert_eq!(s2.messages, 5);
        assert_eq!(s2.threads, 2);
        assert_eq!(s2.reassigned, 0, "re-run reassigns nothing");
        assert_eq!(tid(&o).await, to);
        assert_eq!(tid(&a).await, ta);
        assert_eq!(tid(&b).await, tb);
        assert_eq!(tid(&c).await, tc);
        assert_eq!(tid(&other).await, tother);
    }

    /// A fresh account with an inbox.
    async fn account_with_inbox(store: &Store, username: &str) -> (String, String) {
        let account = store
            .create_account(
                &NewAccount {
                    kind: AccountKind::Imap,
                    host: "imap.example.org",
                    port: 993,
                    tls: "implicit",
                    username,
                    sync_policy_json: "{}",
                },
                &Credentials {
                    username: username.into(),
                    password: "pw".into(),
                },
            )
            .await
            .unwrap();
        let mailbox = store
            .upsert_mailbox(&MailboxUpsert {
                account_id: &account,
                name: "INBOX",
                role: Some("inbox"),
                uidvalidity: 1,
                uidnext: 100,
                highestmodseq: 0,
                total: 0,
                unread: 0,
                parent_id: None,
            })
            .await
            .unwrap();
        (account, mailbox)
    }

    fn index_doc(stable_id: &str, account_id: &str) -> mw_search::IndexDoc {
        mw_search::IndexDoc {
            stable_id: stable_id.to_string(),
            account_id: account_id.to_string(),
            mailbox_id: "elsewhere".to_string(),
            subject: "left over".to_string(),
            ..Default::default()
        }
    }

    /// The reconcile pass fills an index that is missing stored mail, and drops
    /// documents the store has no message for: one of a live account, and one of
    /// an account the store no longer has. A second pass finds nothing to do.
    #[tokio::test]
    async fn account_index_status_never_returns_another_mailbox_counts() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let (account, mailbox) = account_with_inbox(&store, "first@x").await;
        let (other, other_box) = account_with_inbox(&store, "second@x").await;
        seed(
            &store,
            &account,
            &mailbox,
            1,
            "a@x",
            &raw_msg("a@x", &[], None, "First"),
        )
        .await;
        for uid in 1..=3 {
            seed(
                &store,
                &other,
                &other_box,
                uid,
                &format!("b{uid}@x"),
                &raw_msg(&format!("b{uid}@x"), &[], None, "Second"),
            )
            .await;
        }
        let engine = Engine::new(store);
        engine
            .search()
            .upsert_batch(&[
                index_doc("a", &account),
                index_doc("b", &other),
                index_doc("c", &other),
            ])
            .unwrap();
        let first = engine.account_search_index_status(&account).await.unwrap();
        let second = engine.account_search_index_status(&other).await.unwrap();
        assert_eq!(first["messages"], 1);
        assert_eq!(first["documents"], 1);
        assert_eq!(second["messages"], 3);
        assert_eq!(second["documents"], 2);
        assert!(first.get("rebuild_total").is_none());
    }

    #[tokio::test]
    async fn reconcile_indexes_stored_mail_and_drops_documents_without_a_message() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let (account, mailbox) = account_with_inbox(&store, "me@x").await;
        let mut ids = Vec::new();
        for (uid, mid) in [(1, "a@x"), (2, "b@x"), (3, "c@x")] {
            let raw = raw_msg(mid, &[], None, "Quarterly plan");
            ids.push(seed(&store, &account, &mailbox, uid, mid, &raw).await);
        }
        let engine = Engine::new(store);
        engine
            .search()
            .upsert_batch(&[
                index_doc("gone", &account),
                index_doc("orphan", "deleted-account"),
            ])
            .unwrap();

        let before = engine.search_index_status().await.unwrap();
        assert_eq!(before.documents, 2, "precondition: only the two leftovers");
        assert_eq!(before.messages, 3);
        assert!(!before.persistent);

        let summary = engine
            .reconcile_search_index()
            .await
            .unwrap()
            .expect("the counts differ, so a rebuild runs");
        assert_eq!(summary.accounts, 2, "the live account and the deleted one");
        assert_eq!(summary.messages, 3);
        assert_eq!(summary.indexed, 3);
        assert_eq!(summary.removed, 2);
        assert_eq!(summary.failed, 0);
        for id in &ids {
            let rebuilt = engine.search().fetch_doc(id).unwrap().unwrap();
            assert_eq!(
                rebuilt.from_domains,
                ["x"],
                "reconciliation rebuilds exact domains from stored From addresses"
            );
        }
        assert!(engine.search().fetch_doc("gone").unwrap().is_none());
        assert!(engine.search().fetch_doc("orphan").unwrap().is_none());

        let after = engine.search_index_status().await.unwrap();
        assert_eq!((after.documents, after.messages), (3, 3));
        assert_eq!((after.rebuild_done, after.rebuild_total), (3, 3));
        assert!(!after.rebuilding);
        assert_eq!(engine.reconcile_search_index().await.unwrap(), None);
    }

    #[tokio::test]
    async fn retained_index_with_equal_counts_checks_stable_ids_before_serving_search() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let (account, mailbox) = account_with_inbox(&store, "retain@x").await;
        let raw = raw_msg("current@x", &[], None, "Current membership");
        let id = seed(&store, &account, &mailbox, 1, "current@x", &raw).await;
        let (healthy_account, healthy_mailbox) = account_with_inbox(&store, "healthy@x").await;
        let healthy_id = seed(
            &store,
            &healthy_account,
            &healthy_mailbox,
            1,
            "healthy@x",
            &raw,
        )
        .await;
        let dir = std::env::temp_dir().join(format!(
            "mw-retained-membership-{}-{}",
            std::process::id(),
            chrono::Utc::now().timestamp_micros(),
        ));
        {
            let index = mw_search::Index::open_sealed(&dir, store.search_file_key()).unwrap();
            index
                .upsert(&mw_search::IndexDoc {
                    stable_id: "stale".into(),
                    account_id: account.clone(),
                    mailbox_id: mailbox,
                    subject: "Stale membership".into(),
                    address_version: 1,
                    mime_search: Some(Vec::new()),
                    ..Default::default()
                })
                .unwrap();
            index
                .upsert(&mw_search::IndexDoc {
                    stable_id: healthy_id,
                    account_id: healthy_account,
                    mailbox_id: healthy_mailbox,
                    address_version: 1,
                    mime_search: Some(Vec::new()),
                    ..Default::default()
                })
                .unwrap();
        }
        let engine = Engine::open_with_search(store, &dir).unwrap();
        let status = engine.search_index_status().await.unwrap();
        assert_eq!((status.documents, status.messages), (2, 2));
        assert!(!status.ready());
        assert!(!engine.index_rebuild.membership_verified(&account));
        let request = serde_json::json!({"filter":{"subject":"Current membership"}});
        assert_eq!(
            engine.query_ids(&account, &request).await.unwrap(),
            std::slice::from_ref(&id)
        );

        let repaired = engine.reconcile_search_index().await.unwrap().unwrap();
        assert_eq!(repaired.accounts, 1);
        assert_eq!(
            (repaired.indexed, repaired.removed, repaired.failed),
            (1, 1, 0)
        );
        assert!(engine.index_rebuild.membership_verified(&account));
        assert!(engine.search_index_status().await.unwrap().ready());
        assert!(engine.search().fetch_doc("stale").unwrap().is_none());
        assert_eq!(engine.query_ids(&account, &request).await.unwrap(), [id]);
        assert!(engine.reconcile_search_index().await.unwrap().is_none());
        drop(engine);
        let _ = std::fs::remove_dir_all(dir);
    }

    #[tokio::test]
    async fn retained_index_backfills_mime_terms_without_losing_ordinary_search() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let (account, mailbox) = account_with_inbox(&store, "backfill@x").await;
        let raw = b"Message-ID: <retained@example.org>\r\nFrom: source@example.org\r\n\
            To: owner@example.org\r\nBcc: hidden@example.org\r\nDelivered-To: alias@example.org\r\n\
            X-Calendar: Accepted with note\r\nSubject: Retained body\r\n\r\nordinary text";
        let id = seed(&store, &account, &mailbox, 1, "retained@example.org", raw).await;
        let content_ref = store.get_message(&id).await.unwrap().blob_ref;
        let dir = std::env::temp_dir().join(format!(
            "mw-retained-mime-{}-{}",
            std::process::id(),
            chrono::Utc::now().timestamp_micros(),
        ));
        {
            let index = mw_search::Index::open_sealed(&dir, store.search_file_key()).unwrap();
            index
                .upsert(&mw_search::IndexDoc {
                    stable_id: id.clone(),
                    account_id: account.clone(),
                    mailbox_id: mailbox,
                    subject: "Retained body".into(),
                    body: "ordinary text".into(),
                    address_version: 1,
                    source_content_ref: content_ref,
                    ..Default::default()
                })
                .unwrap();
        }
        let engine = Engine::open_with_search(store, &dir).unwrap();
        let find = |text| serde_json::json!({"filter":{"text":text}});
        let text = "header:X-Calendar:\"accepted with note\"";
        for query in ["body:ordinary", text] {
            assert_eq!(
                engine.query_ids(&account, &find(query)).await.unwrap(),
                std::slice::from_ref(&id),
                "{query}"
            );
        }
        assert!(!engine.index_rebuild.membership_verified(&account));
        let repaired = engine.reconcile_search_index().await.unwrap().unwrap();
        assert_eq!(
            (repaired.accounts, repaired.indexed, repaired.failed),
            (1, 1, 0)
        );
        assert!(engine.index_rebuild.membership_verified(&account));
        for query in [
            "body:ordinary",
            "bcc:hidden@example.org",
            "deliveredto:alias@example.org",
            "rfc822msgid:<retained@example.org>",
            text,
        ] {
            assert_eq!(
                engine.query_ids(&account, &find(query)).await.unwrap(),
                std::slice::from_ref(&id),
                "{query}"
            );
        }
        assert!(engine.reconcile_search_index().await.unwrap().is_none());
        drop(engine);
        let _ = std::fs::remove_dir_all(dir);
    }

    #[tokio::test]
    async fn search_reads_replacement_source_while_equal_count_publication_is_pending() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let (account, mailbox) = account_with_inbox(&store, "replace@x").await;
        let original = raw_msg("original@x", &[], None, "Original membership");
        let retired = seed(&store, &account, &mailbox, 1, "original@x", &original).await;
        let engine = Engine::new(store);
        engine.rebuild_search_index(&account).await.unwrap();

        let ticket = engine.reserve_index_publication(&account, 2).await.unwrap();
        engine.store().delete_message(&retired).await.unwrap();
        let replacement = raw_msg("replacement@x", &[], None, "New membership");
        let added = seed(
            engine.store(),
            &account,
            &mailbox,
            2,
            "replacement@x",
            &replacement,
        )
        .await;
        assert_eq!(engine.search().account_doc_count(&account).unwrap(), 1);
        assert_eq!(
            engine
                .store()
                .count_account_messages(&account)
                .await
                .unwrap(),
            1
        );
        assert!(engine.search().fetch_doc(&added).unwrap().is_none());
        let found = engine
            .query_ids(
                &account,
                &serde_json::json!({"filter":{"subject":"New membership"}}),
            )
            .await
            .unwrap();
        assert_eq!(found, [added]);
        drop(ticket);
    }

    /// A posture source the test can switch.
    struct Switchable(std::sync::atomic::AtomicBool);

    impl crate::v6::AccountPostureSource for Switchable {
        fn posture(&self, _account_id: &str) -> crate::v6::AccountPosture {
            if self.0.load(Ordering::SeqCst) {
                crate::v6::AccountPosture::ZeroAccess
            } else {
                crate::v6::AccountPosture::Standard
            }
        }
    }

    /// A rebuild writes documents for a standard account and, once the account
    /// is zero-access, removes them and writes none. The account's mail then no
    /// longer counts towards what the index should hold.
    #[tokio::test]
    async fn rebuild_leaves_a_zero_access_account_without_documents() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let (account, mailbox) = account_with_inbox(&store, "me@x").await;
        for (uid, mid) in [(1, "a@x"), (2, "b@x")] {
            let raw = raw_msg(mid, &[], None, "Quarterly plan");
            seed(&store, &account, &mailbox, uid, mid, &raw).await;
        }
        let engine = Engine::new(store);
        let posture = std::sync::Arc::new(Switchable(false.into()));
        engine.attach_v6(crate::v6::V6Hooks::new().with_posture_source(posture.clone()));

        let standard = engine.rebuild_search_index(&account).await.unwrap();
        assert_eq!((standard.indexed, standard.zero_access), (2, 0));
        assert_eq!(
            engine.search().num_docs(),
            2,
            "precondition: indexed while standard"
        );

        posture.0.store(true, Ordering::SeqCst);
        let status = engine.search_index_status().await.unwrap();
        assert_eq!(status.zero_access_documents, 2);
        assert_eq!(status.messages, 0);
        let sealed = engine
            .reconcile_search_index()
            .await
            .unwrap()
            .expect("zero-access documents make the index disagree");
        assert_eq!(sealed.zero_access, 1);
        assert_eq!(sealed.indexed, 0);
        assert_eq!(sealed.removed, 2);
        assert_eq!(engine.search().num_docs(), 0);
        assert_eq!(engine.reconcile_search_index().await.unwrap(), None);
    }

    /// One rebuild at a time: a second request is refused, not queued.
    #[tokio::test]
    async fn a_rebuild_is_refused_while_another_runs() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let (account, _mailbox) = account_with_inbox(&store, "me@x").await;
        let engine = Engine::new(store);
        {
            let _running = engine.index_rebuild.lock.lock().await;
            assert!(matches!(
                engine.rebuild_search_index(&account).await,
                Err(EngineError::Unsupported(_))
            ));
            assert!(matches!(
                engine.rebuild_search_index_all().await,
                Err(EngineError::Unsupported(_))
            ));
            assert!(!engine.index_publication_poisoned());
        }
        assert!(engine.rebuild_search_index(&account).await.is_ok());
    }

    #[tokio::test]
    async fn full_rebuild_splits_oversized_batches_and_reopens_publication() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let (account, mailbox) = account_with_inbox(&store, "budget@x").await;
        let mut ids = Vec::new();
        for uid in 1..=3 {
            let message_id = format!("budget-{uid}@x");
            let mut raw = raw_msg(&message_id, &[], None, "Search budget repair");
            for _ in 0..400 {
                raw.extend_from_slice(b"An ordinary text line of a larger message used to fill the working-set budget.\r\n");
            }
            ids.push(seed(&store, &account, &mailbox, uid, &message_id, &raw).await);
        }
        let engine = Engine::with_search_and_publication_options(
            store,
            std::sync::Arc::new(mw_search::Index::open_in_ram().unwrap()),
            crate::PublicationOptions {
                max_source_bytes: 65536,
                ..Default::default()
            },
        )
        .unwrap();
        let summary = engine.rebuild_search_index_all().await.unwrap();
        assert_eq!(summary.failed, 0);
        assert_eq!(summary.indexed, ids.len());
        assert!(!engine.index_publication_poisoned());
        assert_eq!(engine.index_publication_status().pending_repair_messages, 0);
        for id in ids {
            assert!(engine.search().fetch_doc(&id).unwrap().is_some());
        }
        assert!(engine.reserve_index_publication(&account, 1).await.is_ok());
    }

    #[tokio::test]
    async fn oversized_message_keeps_search_and_unblocks_publication() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let (account, mailbox) = account_with_inbox(&store, "oversized@x").await;
        let mut raw = raw_msg("large@x", &[], None, "A large message");
        raw.extend_from_slice(b"searchwitness\r\n");
        for _ in 0..1500 {
            raw.extend_from_slice(b"This line makes the source exceed the publication budget.\r\n");
        }
        let mut email = mw_mime::parse(&raw).unwrap().email;
        email.body_values.clear();
        let envelope = serde_json::to_vec(&email).unwrap();
        let blob = store.put_body(&account, &raw).await.unwrap();
        let oversized = store
            .upsert_message(&MessageUpsert {
                account_id: &account,
                mailbox_id: &mailbox,
                uid: 1,
                uidvalidity: 1,
                message_id: Some("large@x"),
                thread_id: None,
                internaldate: Some("2026-07-01T09:00:00Z"),
                size: raw.len() as u64,
                flags_json: "[]",
                envelope: Some(&envelope),
                blob_ref: Some(&blob),
            })
            .await
            .unwrap();
        let normal_raw = raw_msg("ordinary@x", &[], None, "An ordinary message");
        let normal = seed(&store, &account, &mailbox, 2, "ordinary@x", &normal_raw).await;
        let engine = Engine::with_search_and_publication_options(
            store,
            std::sync::Arc::new(mw_search::Index::open_in_ram().unwrap()),
            crate::PublicationOptions {
                max_source_bytes: 65536,
                ..Default::default()
            },
        )
        .unwrap();
        engine.index_publisher.begin_full_rebuild(true);
        assert!(engine.index_publication_poisoned());

        let summary = engine.rebuild_search_index_all().await.unwrap();
        assert_eq!(summary.failed, 0);
        assert_eq!(summary.indexed, 2);
        assert!(!engine.index_publication_poisoned());
        assert!(engine.reserve_index_publication(&account, 1).await.is_ok());
        let doc = engine.search().fetch_doc(&oversized).unwrap().unwrap();
        assert!(doc.content_incomplete);
        assert_eq!(doc.subject, "A large message");
        assert!(doc.body.is_empty());
        assert!(
            !engine
                .search()
                .fetch_doc(&normal)
                .unwrap()
                .unwrap()
                .content_incomplete
        );
        let status = engine.search_index_status().await.unwrap();
        assert_eq!(status.partial_documents, 1);
        assert!(!status.ready());
        assert!(engine.reconcile_search_index().await.unwrap().is_none());
        let found = engine
            .query_ids(
                &account,
                &serde_json::json!({"filter":{"body":"searchwitness"}}),
            )
            .await
            .unwrap();
        assert_eq!(found, [oversized]);
    }

    #[tokio::test]
    async fn canceled_rebuild_clears_progress_and_finishes_accepted_publication() {
        use std::sync::{Arc, atomic::AtomicBool};
        use tokio::sync::Notify;
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let (account, mailbox) = account_with_inbox(&store, "me@x").await;
        let id = seed(
            &store,
            &account,
            &mailbox,
            1,
            "a@x",
            &raw_msg("a@x", &[], None, "Retained publication"),
        )
        .await;
        let engine = Arc::new(Engine::new(store));
        let entered = Arc::new(Notify::new());
        let release = Arc::new(Notify::new());
        let once = Arc::new(AtomicBool::new(true));
        let (hook_entered, hook_release) = (entered.clone(), release.clone());
        engine.set_publication_test_hook(Some(Arc::new(move |phase| {
            let (entered, release, once) =
                (hook_entered.clone(), hook_release.clone(), once.clone());
            Box::pin(async move {
                if phase == crate::index_publication::PublicationTestPhase::BeforeExecution
                    && once.swap(false, Ordering::SeqCst)
                {
                    entered.notify_one();
                    release.notified().await;
                }
            })
        })));
        let task_engine = engine.clone();
        let task = tokio::spawn(async move { task_engine.rebuild_search_index(&account).await });
        tokio::time::timeout(std::time::Duration::from_secs(10), entered.notified())
            .await
            .unwrap();
        assert!(engine.index_rebuild.running.load(Ordering::SeqCst));
        task.abort();
        assert!(task.await.unwrap_err().is_cancelled());
        assert!(!engine.index_rebuild.running.load(Ordering::SeqCst));
        release.notify_one();
        tokio::time::timeout(std::time::Duration::from_secs(10), async {
            while engine.index_publication_status().pending_jobs != 0 {
                tokio::time::sleep(std::time::Duration::from_millis(1)).await;
            }
        })
        .await
        .unwrap();
        assert_eq!(
            engine.search().fetch_doc(&id).unwrap().unwrap().subject,
            "Retained publication"
        );
    }

    #[test]
    fn summary_merges() {
        let mut acc = RethreadSummary::default();
        acc.merge(&RethreadSummary {
            accounts: 1,
            messages: 3,
            threads: 2,
            reassigned: 3,
        });
        acc.merge(&RethreadSummary {
            accounts: 1,
            messages: 4,
            threads: 1,
            reassigned: 0,
        });
        assert_eq!(
            acc,
            RethreadSummary {
                accounts: 2,
                messages: 7,
                threads: 3,
                reassigned: 3,
            }
        );
    }

    #[tokio::test]
    async fn rebuild_missing_source_does_not_abort_other_cached_messages() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let (account, mailbox) = account_with_inbox(&store, "recover@x").await;
        store
            .upsert_message(&MessageUpsert {
                account_id: &account,
                mailbox_id: &mailbox,
                uid: 1,
                uidvalidity: 1,
                message_id: Some("missing@x"),
                thread_id: None,
                internaldate: None,
                size: 50,
                flags_json: "[]",
                envelope: None,
                blob_ref: None,
            })
            .await
            .unwrap();
        let good = seed(
            &store,
            &account,
            &mailbox,
            2,
            "good@x",
            &raw_msg("good@x", &[], None, "uniquecachedrecovery"),
        )
        .await;
        let engine = Engine::new(store);
        let report = engine.reconcile_search_index().await.unwrap().unwrap();
        assert_eq!(report.failed, 1);
        assert_eq!(report.indexed, 1);
        assert_eq!(
            engine
                .search()
                .search(
                    &mw_search::parse_query("subject:uniquecachedrecovery").unwrap(),
                    10
                )
                .unwrap(),
            [good]
        );
        assert!(!engine.index_publication_poisoned());
        assert!(engine.reserve_index_publication(&account, 1).await.is_ok());
    }
}
