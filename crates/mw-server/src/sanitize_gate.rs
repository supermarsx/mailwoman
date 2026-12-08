//! Admission and memoisation for `POST /api/sanitize`.
//!
//! - A semaphore sized from the available parallelism bounds how many sanitise jobs
//!   (render children, or in-process `spawn_blocking` fallbacks) run at once, so a burst
//!   of large bodies queues instead of spawning an unbounded number of processes.
//! - Each renderer configuration has a bounded LRU keyed by the SHA-256 of the
//!   input. Concurrent misses for the same HTML can share a successful render
//!   even when its output exceeds the cache limit. Bodies are never logged.

use std::collections::{HashMap, VecDeque};
use std::sync::{Arc, Mutex, OnceLock, Weak};

use sha2::{Digest, Sha256};
use tokio::sync::{OnceCell, Semaphore};

/// Largest `html` accepted (bytes); matches the sanitiser's own input limit.
pub(crate) const MAX_HTML_BYTES: usize = mw_sanitize::MAX_INPUT_BYTES;
/// Bytes of sanitised output the cache may hold.
const CACHE_BYTES: usize = 16 * 1024 * 1024;
/// Outputs bigger than this are not cached (one entry must not flush the rest).
const CACHE_ENTRY_MAX: usize = 4 * 1024 * 1024;
const CACHE_ENTRIES: usize = 4096;
const MAX_FLIGHTS: usize = 256;

type Key = [u8; 32];

#[derive(Default)]
pub(crate) struct Lru {
    map: HashMap<Key, Arc<str>>,
    order: VecDeque<Key>,
    bytes: usize,
    cap: usize,
}

impl Lru {
    pub(crate) fn with_capacity(cap: usize) -> Lru {
        Lru {
            cap,
            ..Lru::default()
        }
    }
    pub(crate) fn get(&mut self, key: &Key) -> Option<Arc<str>> {
        let hit = self.map.get(key)?.clone();
        self.order.retain(|k| k != key);
        self.order.push_back(*key);
        Some(hit)
    }
    pub(crate) fn put(&mut self, key: Key, value: Arc<str>) {
        if value.len() > self.cap.min(CACHE_ENTRY_MAX) {
            return;
        }
        if let Some(old) = self.map.remove(&key) {
            self.bytes -= old.len();
            self.order.retain(|k| k != &key);
        }
        self.bytes += value.len();
        self.map.insert(key, value);
        self.order.push_back(key);
        while self.bytes > self.cap || self.map.len() > CACHE_ENTRIES {
            let Some(oldest) = self.order.pop_front() else {
                break;
            };
            if let Some(v) = self.map.remove(&oldest) {
                self.bytes -= v.len();
            }
        }
    }
    #[cfg(test)]
    pub(crate) fn bytes(&self) -> usize {
        self.bytes
    }
    #[cfg(test)]
    pub(crate) fn len(&self) -> usize {
        self.map.len()
    }
}

pub(crate) struct Gate {
    cache: Mutex<Lru>,
    flights: Mutex<HashMap<Key, Weak<OnceCell<Arc<str>>>>>,
}

impl Default for Gate {
    fn default() -> Self {
        Self {
            cache: Mutex::new(Lru::with_capacity(CACHE_BYTES)),
            flights: Mutex::default(),
        }
    }
}

pub(crate) fn key(html: &str) -> Key {
    Sha256::digest(html.as_bytes()).into()
}

impl Gate {
    fn flight(&self, key: Key) -> Option<Arc<OnceCell<Arc<str>>>> {
        let mut flights = self.flights.lock().ok()?;
        if let Some(existing) = flights.get(&key).and_then(Weak::upgrade) {
            return Some(existing);
        }
        if flights.len() >= MAX_FLIGHTS {
            flights.retain(|_, cell| cell.strong_count() > 0);
            if flights.len() >= MAX_FLIGHTS {
                return None;
            }
        }
        let cell = Arc::new(OnceCell::new());
        flights.insert(key, Arc::downgrade(&cell));
        Some(cell)
    }

    /// The gate belongs to one AppState's immutable renderer/jail configuration.
    /// An error or cancelled initializer leaves its cell open for a waiter.
    pub(crate) async fn run<E, F>(
        &self,
        key: Key,
        render: impl FnOnce(tokio::sync::SemaphorePermit<'static>) -> F,
    ) -> Result<Arc<str>, E>
    where
        F: std::future::Future<Output = Result<String, E>>,
    {
        let cached = || self.cache.lock().ok()?.get(&key);
        if let Some(hit) = cached() {
            return Ok(hit);
        }
        let load = || async {
            let slot = permit().await;
            if let Some(hit) = cached() {
                return Ok(hit);
            }
            let html: Arc<str> = render(slot).await?.into();
            if let Ok(mut cache) = self.cache.lock() {
                cache.put(key, html.clone());
            }
            Ok(html)
        };
        match self.flight(key) {
            Some(cell) => cell.get_or_try_init(load).await.cloned(),
            None => load().await,
        }
    }
}

/// Wait for a sanitise slot.
pub(crate) async fn permit() -> tokio::sync::SemaphorePermit<'static> {
    static PERMITS: OnceLock<Semaphore> = OnceLock::new();
    PERMITS
        .get_or_init(|| {
            Semaphore::new(
                std::thread::available_parallelism()
                    .map_or(2, usize::from)
                    .clamp(2, 8),
            )
        })
        .acquire()
        .await
        .expect("sanitize semaphore is never closed")
}

/// Sanitise in-process on the blocking pool (CPU-bound; keeps async workers free).
pub(crate) async fn sanitize_blocking(
    html: String,
    slot: tokio::sync::SemaphorePermit<'static>,
) -> Result<String, tokio::task::JoinError> {
    tokio::task::spawn_blocking(move || {
        let _slot = slot;
        mw_sanitize::sanitize_email_html(&html)
    })
    .await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lru_evicts_oldest_by_bytes_and_refreshes_on_get() {
        let mut lru = Lru::with_capacity(10);
        let (a, b, c) = (key("a"), key("b"), key("c"));
        lru.put(a, "1234".into());
        lru.put(b, "5678".into());
        assert!(lru.get(&a).is_some()); // a is now newest
        lru.put(c, "abcd".into()); // 12 > 10: evict b
        assert!(lru.get(&b).is_none() && lru.get(&a).is_some() && lru.get(&c).is_some());
        assert!(lru.bytes() <= 10 && lru.len() == 2);
        lru.put(key("big"), "x".repeat(11).into()); // larger than the cache: skipped
        assert_eq!(lru.len(), 2);
    }

    #[tokio::test]
    async fn blocking_sanitize_matches_the_direct_call() {
        let html = "<p onclick=x()>hi<script>1</script></p>";
        assert_eq!(
            sanitize_blocking(html.into(), permit().await)
                .await
                .unwrap(),
            mw_sanitize::sanitize_email_html(html)
        );
        let _p = permit().await;
    }

    #[tokio::test]
    async fn concurrent_cold_requests_share_one_render_even_when_output_is_too_large_to_cache() {
        use std::sync::atomic::{AtomicUsize, Ordering};
        let gate = Gate::default();
        let calls = AtomicUsize::new(0);
        let started = tokio::sync::Notify::new();
        let release = tokio::sync::Notify::new();
        let input = key("large");
        let all = futures_util::future::join_all((0..8).map(|_| {
            gate.run(input, |_slot| async {
                calls.fetch_add(1, Ordering::SeqCst);
                started.notify_one();
                release.notified().await;
                Ok::<_, ()>("x".repeat(CACHE_ENTRY_MAX + 1))
            })
        }));
        let (values, ()) = tokio::join!(all, async {
            started.notified().await;
            release.notify_one();
        });
        assert_eq!(calls.load(Ordering::SeqCst), 1);
        let values = values.into_iter().collect::<Result<Vec<_>, _>>().unwrap();
        assert!(values.iter().all(|v| Arc::ptr_eq(&values[0], v)));
        assert_eq!(gate.cache.lock().unwrap().len(), 0);
    }

    #[tokio::test]
    async fn failures_cancelled_leaders_and_separate_renderers_do_not_reuse_results() {
        let gate = Gate::default();
        let input = key("same HTML");
        let mut leader =
            Box::pin(gate.run(input, |_slot| std::future::pending::<Result<String, ()>>()));
        assert!(futures_util::poll!(&mut leader).is_pending());
        let mut follower = Box::pin(gate.run(input, |_slot| async { Err::<String, _>(()) }));
        assert!(futures_util::poll!(&mut follower).is_pending());
        drop(leader);
        assert!(follower.await.is_err());
        let result = gate
            .run(input, |_slot| async { Ok::<_, ()>("filtered".to_owned()) })
            .await
            .unwrap();
        assert_eq!(&*result, "filtered");
        assert!(
            Gate::default()
                .run(input, |_slot| async { Err::<String, _>(()) })
                .await
                .is_err()
        );
    }

    #[test]
    fn active_keys_and_empty_cache_results_are_bounded() {
        let gate = Gate::default();
        let held = (0..MAX_FLIGHTS)
            .map(|n| gate.flight(key(&n.to_string())).unwrap())
            .collect::<Vec<_>>();
        assert!(gate.flight(key("extra")).is_none());
        assert!(Arc::ptr_eq(&held[0], &gate.flight(key("0")).unwrap()));
        drop(held);
        assert!(gate.flight(key("extra")).is_some());
        let mut cache = Lru::with_capacity(16);
        for n in 0..=CACHE_ENTRIES {
            cache.put(key(&n.to_string()), Arc::from(""));
        }
        assert_eq!(cache.len(), CACHE_ENTRIES);
    }
}
