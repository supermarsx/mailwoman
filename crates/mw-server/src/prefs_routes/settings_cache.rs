//! In-memory per-account cache of personal settings documents (t135).
//!
//! Holds, per `settings` key (`personal-v2:<kind>:<storage authority>`), the
//! row as read and what the route made of it (decoded document, encoded body,
//! ETag), so a repeated read of an unchanged document neither reads the
//! database nor decodes or encodes it.
//!
//! # When a cached document is used without a database read
//!
//! Only while the process [`EpochMirror`] (the bounded guard snapshot's
//! poller of `authority_change_log`) is live and fresh and shows no
//! `personal-setting` row for the key since the document was read: migration
//! 0141 makes every insert, update and delete of a `personal-v2:*` row append
//! such a row in the writer's transaction, whichever process or SQL statement
//! wrote it. The mirror generation is stamped strictly before the read, as for
//! a fence. So a change committed at time C is seen by every read in every
//! process from C + bound on (bound = `MW_GUARD_SNAPSHOT_MAX_STALENESS_MS`,
//! default 1000 ms), the same bound as the published guard inputs. Writes made
//! through this process are invalidated here at once.
//!
//! Without a live, fresh mirror (guard snapshot `off`, polls failing, a flush)
//! every read goes to the database as before; a cached document whose row is
//! byte-identical to the one just read is reused, which saves the decode and
//! the encode only.
//!
//! # Bounds and isolation
//!
//! Byte-weighted: key, row and the route's estimate of its decoded/encoded
//! value count against `MW_ACCOUNT_SETTINGS_CACHE_MIB` (default
//! [`DEFAULT_MIB`]); 0 turns the cache off and every read takes the database
//! path exactly as before. The key is the database key, which already carries
//! the document kind and the storage authority the request's session proved
//! (`personal_storage::owner`), so a cached value is exactly what reading that
//! key would return. Values per request (session, locks, flags) are never part
//! of a cached document; a route that renders them keeps them in a variant
//! check of its own.
use super::*;
use axum::body::Bytes;
use mw_store::authority_publication::mirror::{EpochMirror, MirrorGen};
use std::any::Any;
use std::sync::Arc;
use std::sync::atomic::{AtomicU64, Ordering};

/// Must equal the scope kind written by migration 0141.
pub(crate) const SCOPE_KIND: &str = "personal-setting";
/// Default capacity in MiB.
pub(crate) const DEFAULT_MIB: u64 = 32;
/// Largest accepted capacity in MiB.
pub(crate) const MAX_MIB: u64 = 4096;
pub(crate) const ENV: &str = "MW_ACCOUNT_SETTINGS_CACHE_MIB";

/// One cached document.
struct Entry {
    /// The row as read; `None` when the key was absent.
    raw: Option<Arc<str>>,
    /// Mirror generation stamped before that read; `None`: the mirror was not
    /// fresh, so this entry is only reused after a byte-identical fresh read.
    stamped: Option<MirrorGen>,
    value: Arc<dyn Any + Send + Sync>,
    weight: u32,
}

/// How a request was answered, for tests and diagnostics.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Source {
    /// From memory, no database read.
    Memory,
    /// Read from the database; the cached value matched and was reused.
    Revalidated,
    /// Read from the database and decoded.
    Loaded,
}

pub(crate) struct SettingsCache {
    memory: Option<moka::future::Cache<String, Arc<Entry>>>,
    /// Moves on every local write; a fill that raced one is not kept.
    writes: AtomicU64,
    /// Answers by [`Source`], for tests and diagnostics.
    counts: [AtomicU64; 3],
}

impl SettingsCache {
    /// From `MW_ACCOUNT_SETTINGS_CACHE_MIB`. An unparsable or out-of-range value
    /// is reported and the default used.
    pub(crate) fn from_env() -> Self {
        Self::with_bytes(Self::configured_mib(std::env::var(ENV).ok().as_deref()) * 1024 * 1024)
    }

    pub(crate) fn configured_mib(raw: Option<&str>) -> u64 {
        match raw.map(str::trim) {
            None | Some("") => DEFAULT_MIB,
            Some(raw) => match raw.parse::<u64>() {
                Ok(mib) if mib <= MAX_MIB => mib,
                _ => {
                    tracing::warn!(
                        "{ENV} must be an integer from 0 to {MAX_MIB}, got {raw:?}; using {DEFAULT_MIB}"
                    );
                    DEFAULT_MIB
                }
            },
        }
    }

    /// A cache of at most `bytes` (weighted); 0 turns it off.
    pub(crate) fn with_bytes(bytes: u64) -> Self {
        let memory = (bytes > 0).then(|| {
            moka::future::Cache::builder()
                .max_capacity(bytes)
                .weigher(|_key: &String, entry: &Arc<Entry>| entry.weight)
                .build()
        });
        Self {
            memory,
            writes: AtomicU64::new(0),
            counts: Default::default(),
        }
    }

    /// Answers so far: (from memory, revalidated, loaded).
    #[cfg(test)]
    pub(crate) fn counts(&self) -> (u64, u64, u64) {
        let get = |index: usize| self.counts[index].load(Ordering::Relaxed);
        (get(0), get(1), get(2))
    }

    fn count(&self, source: Source) {
        let index = match source {
            Source::Memory => 0,
            Source::Revalidated => 1,
            Source::Loaded => 2,
        };
        self.counts[index].fetch_add(1, Ordering::Relaxed);
    }

    /// The document stored under `key`, decoded by `decode` (which returns the
    /// value and its estimated size in bytes) or taken from memory. `decode`
    /// gets the row (`None`: absent). A decode error is returned and nothing is
    /// cached for the key.
    pub(crate) async fn load<T, E>(
        &self,
        mirror: Option<&EpochMirror>,
        store: &Store,
        key: &str,
        decode: impl FnOnce(Option<&str>) -> Result<(T, usize), E>,
    ) -> Result<Result<(Arc<T>, Source), E>, StoreError>
    where
        T: Send + Sync + 'static,
    {
        let Some(memory) = &self.memory else {
            let raw = store.get_setting(key).await?;
            self.count(Source::Loaded);
            return Ok(decode(raw.as_deref()).map(|(value, _)| (Arc::new(value), Source::Loaded)));
        };
        let cached = memory.get(key).await;
        if let (Some(entry), Some(mirror)) = (&cached, mirror)
            && entry
                .stamped
                .is_some_and(|built| mirror.scope_unchanged(SCOPE_KIND, key, built))
            && let Ok(value) = entry.value.clone().downcast::<T>()
        {
            self.count(Source::Memory);
            return Ok(Ok((value, Source::Memory)));
        }
        let writes = self.writes.load(Ordering::SeqCst);
        // Strictly before the read (see the module documentation).
        let stamped = mirror.and_then(EpochMirror::stamp_gen);
        let raw = store.get_setting(key).await?;
        let reused = cached
            .as_ref()
            .filter(|entry| entry.raw.as_deref() == raw.as_deref())
            .and_then(|entry| {
                entry
                    .value
                    .clone()
                    .downcast::<T>()
                    .ok()
                    .map(|value| (value, entry.weight))
            });
        let (value, weight, source) = match reused {
            Some((value, weight)) => (value, weight, Source::Revalidated),
            None => match decode(raw.as_deref()) {
                Ok((value, size)) => {
                    let weight = key.len() + raw.as_deref().map_or(0, str::len) + size + 64;
                    (
                        Arc::new(value),
                        u32::try_from(weight).unwrap_or(u32::MAX),
                        Source::Loaded,
                    )
                }
                Err(error) => {
                    if cached.is_some() {
                        memory.invalidate(key).await;
                    }
                    return Ok(Err(error));
                }
            },
        };
        // A revalidated entry without a new stamp is already what memory holds.
        let keep = source == Source::Loaded || stamped.is_some();
        if keep && self.writes.load(Ordering::SeqCst) == writes {
            let entry = Entry {
                raw: raw.map(Arc::from),
                stamped,
                value: value.clone(),
                weight,
            };
            memory.insert(key.to_owned(), Arc::new(entry)).await;
            // A local write that committed after the read and invalidated
            // before this insert must not leave the older document behind.
            if self.writes.load(Ordering::SeqCst) != writes {
                memory.invalidate(key).await;
            }
        }
        self.count(source);
        Ok(Ok((value, source)))
    }

    /// Call after a write to `key` through this process has committed.
    pub(crate) async fn invalidate(&self, key: &str) {
        self.writes.fetch_add(1, Ordering::SeqCst);
        if let Some(memory) = &self.memory {
            memory.invalidate(key).await;
        }
    }

    #[cfg(test)]
    pub(crate) async fn weighted_size(&self) -> u64 {
        match &self.memory {
            Some(memory) => {
                memory.run_pending_tasks().await;
                memory.weighted_size()
            }
            None => 0,
        }
    }

    #[cfg(test)]
    pub(crate) fn contains(&self, key: &str) -> bool {
        self.memory
            .as_ref()
            .is_some_and(|memory| memory.contains_key(key))
    }
}

/// Does `If-None-Match` list `etag` (or `*`)? A weak form matches too (as
/// `private_etag`).
pub(crate) fn none_match(headers: &HeaderMap, etag: &str) -> bool {
    let Some(raw) = headers
        .get(axum::http::header::IF_NONE_MATCH)
        .and_then(|v| v.to_str().ok())
    else {
        return false;
    };
    raw.split(',').any(|candidate| {
        let candidate = candidate.trim();
        let candidate = candidate.strip_prefix("W/").unwrap_or(candidate);
        candidate == "*" || candidate == etag
    })
}

/// A JSON answer from pre-encoded bytes.
pub(crate) fn json_bytes(body: Bytes) -> Response {
    let mut response = Response::new(axum::body::Body::from(body));
    response.headers_mut().insert(
        axum::http::header::CONTENT_TYPE,
        axum::http::HeaderValue::from_static("application/json"),
    );
    response
}

#[cfg(test)]
#[path = "settings_cache_tests.rs"]
mod tests;
