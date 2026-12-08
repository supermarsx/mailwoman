//! V6 additive wiring (plan §3 e10): cache-aside on the header-window /
//! message-body read paths, zero-access ciphertext opacity, and an audit +
//! webhook feed off the existing `StateChange` broadcast.
//!
//! ## Inert by default (hard regression gate)
//! Everything here is **inert** until e11 (MOUNT) attaches a [`Cache`], a
//! posture source, and/or an audit feed via [`Engine::attach_v6`]. With nothing
//! attached the engine's read paths call the store directly (byte-for-byte the
//! V5 behavior) and emit no audit events — the non-zero-access + SQLite-default
//! path is unchanged (plan §3 e10 acceptance).
//!
//! ## Zero-access opacity
//! The engine never decrypts a zero-access row: for a zero-access account the
//! store already holds ciphertext (e1 metadata columns + e6 AAD) and the engine
//! treats it as an opaque blob. The cache-aside helpers route header windows +
//! message bodies through [`Cache::get_mail_bytes`] with the account's
//! [`AccountPosture`]; for a [`AccountPosture::ZeroAccess`] account that
//! *structurally* forces the value to per-request scope — it is never placed in
//! the memory, Redis, or store cache tiers (mw-cache enforces this by the
//! [`PlaintextDerived`] type, not operator diligence, plan §1.2).
//!
//! ## No new broadcast plumbing
//! Webhooks are a *second consumer of the existing engine `StateChange`
//! broadcast* (e9, in `mw-server`). This module only adds a synchronous
//! [`AuditFeed`] sink for the semantic events a raw `StateChange` cannot express
//! (which rule fired, which submission was recalled). The engine builds no
//! second broadcast channel of its own (plan §3 e10 scope).

use std::future::Future;
#[path = "header_cache_batch.rs"]
mod header_cache_batch;
use std::pin::Pin;
use std::sync::Arc;

use serde::{Deserialize, Serialize};

// Re-export the frozen mw-cache surface the engine + e11 speak in (single source
// of truth, so the mount site and the engine cannot drift).
pub use mw_cache::{AccountPosture, Cache, CacheClass, CacheError, PlaintextDerived};

use crate::backend::{EngineError, Result};
use crate::change::{EngineEvent, EventKind, EventSink};
use crate::engine::Engine;

/// Source of an account's cache posture (standard vs zero-access). e11 backs
/// this with the `zeroaccess_accounts` table (§2.1); the default
/// ([`StandardPosture`]) treats every account as [`AccountPosture::Standard`] so
/// the existing path is unchanged.
pub trait AccountPostureSource: Send + Sync {
    /// Explicit DATA-publication support. Unknown/custom live sources default
    /// to unsupported: SQL epochs cannot certify an arbitrary async source.
    /// Store asserts the exact backing Store whose final SQL posture is used.
    fn prepared_mail_posture(&self) -> PreparedMailPosture {
        PreparedMailPosture::Unsupported
    }
    /// The posture the cache-aside helpers apply for `account_id`. Synchronous,
    /// so a source backed by storage answers from what it last read.
    fn posture(&self, account_id: &str) -> AccountPosture;

    /// The posture read from the source's backing storage now. The engine asks
    /// this before it writes a search-index document, because that write puts
    /// message text on disk and is not undone by a later posture change.
    ///
    /// A source that cannot complete the read must answer
    /// [`AccountPosture::ZeroAccess`]. The default is for sources with nothing
    /// to read: it returns [`AccountPostureSource::posture`].
    fn posture_live<'a>(
        &'a self,
        account_id: &'a str,
    ) -> Pin<Box<dyn Future<Output = AccountPosture> + Send + 'a>> {
        Box::pin(std::future::ready(self.posture(account_id)))
    }
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum PreparedMailPosture {
    Unsupported,
    ConstantStandard,
    Store([u8; 16]),
}

/// The default posture source: every account is a conventional (standard)
/// account. Used until e11 attaches a zero-access-aware source.
#[derive(Debug, Default, Clone, Copy)]
pub struct StandardPosture;

impl AccountPostureSource for StandardPosture {
    fn prepared_mail_posture(&self) -> PreparedMailPosture {
        PreparedMailPosture::ConstantStandard
    }
    fn posture(&self, _account_id: &str) -> AccountPosture {
        AccountPosture::Standard
    }
}

/// A semantic audit / webhook-feed event, emitted at rule executions and
/// submission recalls (plan §3 e10). e11 injects a sink that forwards these to
/// the `mw-admin` append-only audit log + the `mw-server` webhook dispatcher.
///
/// The `detail` payload is deliberately structured metadata only — never a mail
/// body, subject, or address (the §21.1 no-mail-content-in-logs invariant that
/// e9's typed wrappers also enforce).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AuditEvent {
    pub account_id: String,
    /// Dotted action verb, e.g. `rule.executed`, `submission.recalled`.
    pub action: String,
    /// The primary object the action touched (a stable id / submission id).
    pub target: Option<String>,
    /// Structured, non-sensitive detail (never mail content).
    pub detail: serde_json::Value,
}

/// Sink for [`AuditEvent`]s. Implemented by e11 (backed by `mw-admin`'s audit
/// log + the `mw-server` webhook feed). Emission is fire-and-forget from the
/// engine's perspective; a no-op when unattached.
pub trait AuditFeed: Send + Sync {
    /// Record one audit / webhook-feed event.
    fn emit(&self, event: AuditEvent);
}

/// The additive V6 hook bundle attached by e11 (MOUNT). Cheaply cloneable — the
/// [`Cache`] is `Arc`-backed and the posture source + feed are trait objects.
#[derive(Clone)]
pub struct V6Hooks {
    cache: Option<Cache>,
    posture: Arc<dyn AccountPostureSource>,
    feed: Option<Arc<dyn AuditFeed>>,
    /// Typed events for outbound webhooks (t28-e18). Kept across a later
    /// [`Engine::attach_v6`] that does not set one, because the webhook wiring
    /// and the cache/posture wiring attach at different points of start-up.
    events: Option<Arc<dyn EventSink>>,
}

impl V6Hooks {
    pub(crate) fn publication_posture_source(&self) -> Arc<dyn AccountPostureSource> {
        Arc::clone(&self.posture)
    }
    /// Whether a cache is attached (26.20 t22-e3g).
    ///
    /// `Email/get` batches its envelope read straight from the store when no
    /// cache is attached, and keeps the per-id [`Engine::cached_envelope_with_posture`] path
    /// when one is — because that call is what populates the header-window cache
    /// and what routes a zero-access account away from every shared tier. The
    /// batch cannot do either, so the branch has to be able to ask.
    pub(crate) fn has_cache(&self) -> bool {
        self.cache.is_some()
    }
}

impl Default for V6Hooks {
    fn default() -> Self {
        Self {
            cache: None,
            posture: Arc::new(StandardPosture),
            feed: None,
            events: None,
        }
    }
}

impl V6Hooks {
    /// The inert default: no cache, standard posture for every account, no feed.
    pub fn new() -> Self {
        Self::default()
    }

    /// Attach the layered cache used for cache-aside on the read paths.
    #[must_use]
    pub fn with_cache(mut self, cache: Cache) -> Self {
        self.cache = Some(cache);
        self
    }

    /// Attach the zero-access-aware posture source (e11 → `zeroaccess_accounts`).
    #[must_use]
    pub fn with_posture_source(mut self, src: Arc<dyn AccountPostureSource>) -> Self {
        self.posture = src;
        self
    }

    /// Attach the audit / webhook feed sink.
    #[must_use]
    pub fn with_feed(mut self, feed: Arc<dyn AuditFeed>) -> Self {
        self.feed = Some(feed);
        self
    }

    /// Attach the typed-event sink (outbound webhooks, t28-e18).
    #[must_use]
    pub fn with_events(mut self, events: Arc<dyn EventSink>) -> Self {
        self.events = Some(events);
        self
    }
}

impl Engine {
    /// Attach the V6 hooks (cache / posture source / audit feed). Called once by
    /// e11 (MOUNT) after the engine is built and the store backend is selected.
    /// Idempotent-by-replacement — a later call swaps the whole bundle.
    pub fn attach_v6(&self, mut hooks: V6Hooks) {
        let mut current = self.v6.write().expect("v6 hooks lock");
        if hooks.events.is_none() {
            hooks.events = current.events.take();
        }
        *current = hooks;
    }

    /// Attach (or replace) only the typed-event sink, leaving the rest of the
    /// bundle as it is (t28-e18: `mw-server`'s webhook dispatcher).
    pub fn attach_event_sink(&self, sink: Arc<dyn EventSink>) {
        self.v6.write().expect("v6 hooks lock").events = Some(sink);
    }

    /// A cheap clone of the current hook bundle (cache handle + posture + feed).
    pub(crate) fn v6_hooks(&self) -> V6Hooks {
        self.v6.read().expect("v6 hooks lock").clone()
    }

    /// The cache posture for an account (standard unless e11's source says
    /// zero-access). Public so `mw-server`/tests can assert the boundary.
    pub fn account_posture(&self, account_id: &str) -> AccountPosture {
        self.v6
            .read()
            .expect("v6 hooks lock")
            .posture
            .posture(account_id)
    }

    /// The posture read from the attached source's storage now (see
    /// [`AccountPostureSource::posture_live`]).
    pub async fn account_posture_live(&self, account_id: &str) -> AccountPosture {
        // Clone the handle out so the hooks lock is not held across the read.
        let source = Arc::clone(&self.v6.read().expect("v6 hooks lock").posture);
        source.posture_live(account_id).await
    }

    /// Whether the search index may hold a document for `account_id`: only a
    /// standard account's mail is indexed. A zero-access account has no index
    /// document at all, on disk or in RAM, so server-side search returns nothing
    /// for it.
    pub(crate) async fn index_allowed(&self, account_id: &str) -> bool {
        self.account_posture_live(account_id).await == AccountPosture::Standard
    }

    /// Whether an Art.18 restriction pauses indexing for `account_id`. Unlike
    /// [`Self::index_allowed`] this never removes what is already indexed: the
    /// data stays stored and searchable by hand, and new mail is simply not
    /// processed into the index until the restriction is lifted.
    pub(crate) async fn index_paused(&self, account_id: &str) -> bool {
        self.store()
            .restriction_blocks(account_id, "indexing")
            .await
    }

    /// Whether a cache is currently attached (drives the `mailwoman doctor`
    /// engine-side posture line + tests).
    pub fn cache_attached(&self) -> bool {
        self.v6.read().expect("v6 hooks lock").cache.is_some()
    }

    // ── Cache-aside read helpers (plan §3 e10) ───────────────────────────────

    /// The supplied row must be loaded from Store during this request. Its
    /// transactionally maintained revision validates all RAM/Redis hits without
    /// adding per-message queries to Email/get's existing batched row lookup.
    #[cfg(test)]
    pub(crate) async fn cached_envelope_for_message(
        &self,
        message: &mw_store::Message,
    ) -> Result<Option<Vec<u8>>> {
        let posture = if self.cache_attached() {
            self.account_posture_live(&message.account_id).await
        } else {
            AccountPosture::ZeroAccess
        };
        self.cached_envelope_with_posture(message, posture).await
    }
    pub(crate) async fn cached_envelope_with_posture(
        &self,
        message: &mw_store::Message,
        posture: AccountPosture,
    ) -> Result<Option<Vec<u8>>> {
        let hooks = self.v6_hooks();
        let Some(cache) = hooks.cache else {
            return Ok(self
                .store()
                .get_account_envelope(&message.account_id, &message.stable_id)
                .await?);
        };
        let key = mw_cache::envelope_cache_key(
            &message.account_id,
            &message.stable_id,
            &message.cache_revision,
        );
        let store = self.store().clone();
        let account = message.account_id.clone();
        let id = message.stable_id.clone();
        Ok(cache
            .get_mail_bytes(
                CacheClass::HeaderWindows,
                &key,
                posture,
                move || async move {
                    store
                        .get_account_envelope(&account, &id)
                        .await
                        .map_err(|e| CacheError::Store(e.to_string()))
                },
            )
            .await
            .map_err(cache_err)?
            .into_inner())
    }

    /// Smaller list envelopes have a distinct namespace: a cached metadata
    /// projection must never satisfy a reader's full-envelope request.
    #[cfg(test)]
    pub(crate) async fn cached_header_envelope_with_posture(
        &self,
        message: &mw_store::Message,
        posture: AccountPosture,
    ) -> Result<Option<Vec<u8>>> {
        let store = self.store().clone();
        let account = message.account_id.clone();
        let id = message.stable_id.clone();
        let revision = message.cache_revision.clone();
        let hooks = self.v6_hooks();
        let Some(cache) = hooks.cache else {
            return match store.get_account_header_envelope(&account, &id).await? {
                Some(header) if header.cache_revision == revision => Ok(Some(header.envelope)),
                Some(_) => Err(EngineError::Protocol(
                    "message changed during header read; retry".into(),
                )),
                None => Ok(None),
            };
        };
        let key = header_cache_batch::key(message);
        // A legacy/over-cap full fallback is returned to this request only.
        // None never enters cache, so it cannot poison the light namespace.
        // get_mail_bytes invokes this request's loader directly on a miss;
        // it does not coalesce loaders across requests. A future coalescing
        // implementation must also preserve this per-request fallback result.
        let fallback = std::sync::Mutex::new(None);
        let fallback_slot = &fallback;
        let value = cache
            .get_mail_bytes(
                CacheClass::HeaderWindows,
                &key,
                posture,
                move || async move {
                    let header = store
                        .get_account_header_envelope(&account, &id)
                        .await
                        .map_err(|error| CacheError::Store(error.to_string()))?;
                    let Some(header) = header else {
                        return Ok(None);
                    };
                    if header.cache_revision != revision {
                        return Err(CacheError::Store(
                            "message changed during header read; retry".into(),
                        ));
                    }
                    if header.projected {
                        Ok(Some(header.envelope))
                    } else {
                        *fallback_slot.lock().expect("request-local fallback lock") =
                            Some(header.envelope);
                        Ok(None)
                    }
                },
            )
            .await
            .map_err(cache_err)?
            .into_inner();
        Ok(value.or_else(|| fallback.into_inner().expect("request-local fallback lock")))
    }

    /// Immutable account-bound body keys cannot mix two versions of the same
    /// message. The fresh row is also the ownership/existence proof: expunged
    /// messages have no row and never reach this cache. None is never cached.
    pub(crate) async fn cached_body_for_message(
        &self,
        message: &mw_store::Message,
    ) -> Result<Option<Vec<u8>>> {
        let posture = if self.cache_attached() {
            self.account_posture_live(&message.account_id).await
        } else {
            AccountPosture::ZeroAccess
        };
        self.cached_body_with_posture(message, posture).await
    }
    pub(crate) async fn cached_body_with_posture(
        &self,
        message: &mw_store::Message,
        posture: AccountPosture,
    ) -> Result<Option<Vec<u8>>> {
        let Some(blob_ref) = &message.blob_ref else {
            return Ok(None);
        };
        let hooks = self.v6_hooks();
        let Some(cache) = hooks.cache else {
            return Ok(self
                .store()
                .get_account_body(&message.account_id, blob_ref)
                .await?);
        };
        let key = mw_cache::body_cache_key(&message.account_id, blob_ref);
        let store = self.store().clone();
        let account = message.account_id.clone();
        let blob = blob_ref.clone();
        Ok(cache
            .get_mail_bytes(
                CacheClass::MessageBodies,
                &key,
                posture,
                move || async move {
                    store
                        .get_account_body(&account, &blob)
                        .await
                        .map_err(|e| CacheError::Store(e.to_string()))
                },
            )
            .await
            .map_err(cache_err)?
            .into_inner())
    }

    /// Whether the attached posture source answers from **this engine's own
    /// Store** (`PreparedMailPosture::Store` naming this Store's cache scope).
    /// Then a statement that joins `zeroaccess_accounts` for the rows it reads
    /// gives the same answer as [`AccountPostureSource::posture_live`], at the
    /// same snapshot as those rows, and a separate live read is redundant
    /// (t34-e12). Any other source keeps its live read.
    pub(crate) fn posture_from_store_sql(&self) -> bool {
        matches!(
            self.v6_hooks().posture.prepared_mail_posture(),
            PreparedMailPosture::Store(scope) if scope == *self.store().cache_scope().as_bytes()
        )
    }

    /// Request-local posture proof; storage-backed sources fail closed. At most
    /// one live posture read per account, reused for all headers and body repairs.
    pub(crate) async fn mail_cache_postures(
        &self,
        messages: &[Option<mw_store::Message>],
    ) -> std::collections::HashMap<String, AccountPosture> {
        let hooks = self.v6_hooks();
        let mut postures = std::collections::HashMap::new();
        if hooks.cache.is_none() {
            return postures;
        }
        for row in messages.iter().flatten() {
            if !postures.contains_key(&row.account_id) {
                let posture = hooks.posture.posture_live(&row.account_id).await;
                postures.insert(row.account_id.clone(), posture);
            }
        }
        postures
    }

    // Single-item oracle helpers keep their own authoritative lookup; production
    // callers reuse Message rows they already fetched during the current request.
    #[cfg(test)]
    pub(crate) async fn cached_envelope(
        &self,
        account_id: &str,
        stable_id: &str,
    ) -> Result<Option<Vec<u8>>> {
        let row = match self.store().get_message(stable_id).await {
            Ok(row) if row.account_id == account_id => row,
            Ok(_) | Err(mw_store::StoreError::NotFound) => return Ok(None),
            Err(error) => return Err(error.into()),
        };
        self.cached_envelope_for_message(&row).await
    }
    #[cfg(test)]
    pub(crate) async fn cached_body(
        &self,
        account_id: &str,
        stable_id: &str,
        blob_ref: &str,
    ) -> Result<Option<Vec<u8>>> {
        let row = match self.store().get_message(stable_id).await {
            Ok(row)
                if row.account_id == account_id && row.blob_ref.as_deref() == Some(blob_ref) =>
            {
                row
            }
            Ok(_) | Err(mw_store::StoreError::NotFound) => return Ok(None),
            Err(error) => return Err(error.into()),
        };
        self.cached_body_for_message(&row).await
    }

    /// Invalidate a message's cached envelope + body across every tier (called
    /// when a message is re-ingested/updated or expunged). Revision/content keys
    /// make cross-replica correctness independent of this advisory eviction;
    /// obsolete versions expire from bounded ephemeral tiers. A no-op without cache.
    pub(crate) async fn invalidate_message_cache(&self, stable_id: &str) {
        let hooks = self.v6_hooks();
        let Some(cache) = hooks.cache else {
            return;
        };
        let _ = cache
            .invalidate_ephemeral(CacheClass::HeaderWindows, stable_id)
            .await;
        let _ = cache
            .invalidate_ephemeral(CacheClass::MessageBodies, stable_id)
            .await;
    }

    // ── Audit / webhook feed (plan §3 e10) ───────────────────────────────────

    /// Emit one [`AuditEvent`] to the attached feed (audit log + webhooks). A
    /// no-op when no feed is attached, so the existing path emits nothing.
    pub(crate) fn emit_audit(&self, event: AuditEvent) {
        if let Some(feed) = &self.v6.read().expect("v6 hooks lock").feed {
            feed.emit(event);
        }
    }

    /// Emit one typed [`EngineEvent`] to the attached sink (t28-e18). A no-op when
    /// none is attached or `ids` is empty.
    pub(crate) fn emit_event(&self, kind: EventKind, account_id: &str, ids: &[String]) {
        if ids.is_empty() {
            return;
        }
        let sink = self.v6.read().expect("v6 hooks lock").events.clone();
        if let Some(sink) = sink {
            sink.emit(EngineEvent {
                account_id: account_id.to_string(),
                kind,
                ids: ids.to_vec(),
            });
        }
    }
}

/// Map a [`CacheError`] into the engine error type. A cache failure is never
/// authoritative (mw-cache degrades to the loader), so this only surfaces a
/// serialization/store fault the loader itself hit.
fn cache_err(e: CacheError) -> EngineError {
    EngineError::Protocol(format!("cache: {e}"))
}

#[cfg(test)]
#[path = "v6_cache_tests.rs"]
mod coherence_tests;
