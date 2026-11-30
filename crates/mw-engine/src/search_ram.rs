//! An optional RAM copy of a hot account's committed search projection.
use std::{
    collections::HashMap,
    future::Future,
    pin::Pin,
    sync::{Arc, Mutex, OnceLock},
    time::{Duration, Instant},
};

use crate::{
    Engine,
    index_publication::{ProjectionObservation, Publisher},
};
use mw_search::Index;

const MIB: usize = 1024 * 1024;
const POLICY_TTL: Duration = Duration::from_secs(30);
const MAX_ACCOUNTS: usize = 128;

#[derive(Clone, Copy)]
pub struct SearchRamPolicy {
    pub total_mib: usize,
    pub account_mib: usize,
    pub idle_seconds: u64,
    pub min_queries: u8,
}

pub trait SearchRamPolicySource: Send + Sync {
    fn policy<'a>(
        &'a self,
        account: &'a str,
    ) -> Pin<Box<dyn Future<Output = Option<SearchRamPolicy>> + Send + 'a>>;
}

struct Ready {
    index: Arc<Index>,
    proof: ProjectionObservation,
    bytes: usize,
}

struct Account {
    accessed: Instant,
    uses: u8,
    threshold: u8,
    idle: Duration,
    retry_at: Instant,
    ready: Option<Arc<Ready>>,
}

#[derive(Default)]
struct State {
    entries: HashMap<String, Account>,
    building: bool,
}

impl State {
    fn expire(&mut self, now: Instant) {
        self.entries
            .retain(|_, entry| now.duration_since(entry.accessed) < entry.idle);
    }
}

#[derive(Default)]
pub(crate) struct SearchRam {
    policy: OnceLock<Arc<dyn SearchRamPolicySource>>,
    state: Mutex<State>,
    sweeper: OnceLock<()>,
}

impl SearchRam {
    pub(crate) fn forget(&self, account: &str) {
        if let Ok(mut state) = self.state.lock() {
            state.entries.remove(account);
        }
    }

    fn index(
        self: &Arc<Self>,
        account: &str,
        source: &Arc<Index>,
        publisher: &Publisher,
    ) -> Option<Arc<Ready>> {
        let policy = self.policy.get()?.clone();
        let now = Instant::now();
        let mut state = self.state.lock().ok()?;
        state.expire(now);
        if state.entries.len() >= MAX_ACCOUNTS && !state.entries.contains_key(account) {
            let oldest = state
                .entries
                .iter()
                .filter(|(_, entry)| entry.ready.is_none())
                .min_by_key(|(_, entry)| entry.accessed)
                .map(|(id, _)| id.clone())?;
            state.entries.remove(&oldest);
        }
        let building = state.building;
        let entry = state.entries.entry(account.to_owned()).or_insert(Account {
            accessed: now,
            uses: 0,
            threshold: 2,
            idle: POLICY_TTL,
            retry_at: now,
            ready: None,
        });
        entry.accessed = now;
        entry.uses = entry.uses.saturating_add(1);
        if entry
            .ready
            .as_ref()
            .is_some_and(|copy| !publisher.ram_projection_current(account, &copy.proof))
        {
            entry.ready = None;
        }
        if now < entry.retry_at {
            return entry.ready.clone();
        }
        if building || entry.uses < entry.threshold {
            return None;
        }
        // No policy older than POLICY_TTL may authorize a read.
        let previous = entry.ready.take();
        entry.retry_at = now + POLICY_TTL;
        let uses = entry.uses;
        state.building = true;
        drop(state);
        self.sweeper.get_or_init(|| {
            let cache = Arc::downgrade(self);
            tokio::spawn(async move {
                loop {
                    tokio::time::sleep(Duration::from_secs(5)).await;
                    let Some(cache) = cache.upgrade() else { break };
                    if let Ok(mut state) = cache.state.lock() {
                        state.expire(Instant::now());
                    }
                }
            });
        });
        let cache = self.clone();
        let account = account.to_owned();
        let source = source.clone();
        let publisher = publisher.clone();
        tokio::spawn(async move {
            let policy = policy.policy(&account).await;
            let (budget, idle, threshold, needs_more_queries, mut ready) =
                if let Some(policy) = policy {
                    let budget = policy.total_mib.min(4096).saturating_mul(MIB);
                    let limit = (policy.account_mib.min(1024) * MIB).min(budget);
                    let idle = Duration::from_secs(policy.idle_seconds.clamp(15, 3600));
                    let threshold = policy.min_queries.clamp(2, 32);
                    let needs_more_queries = limit > 0 && uses < threshold;
                    let ready = if limit == 0 || needs_more_queries {
                        None
                    } else if let Some(previous) = previous.filter(|copy| copy.bytes <= limit) {
                        Some(previous)
                    } else if let Some(proof) = publisher.ram_projection_proof(&account) {
                        let source = source.clone();
                        let account = account.clone();
                        tokio::task::spawn_blocking(move || {
                            source.account_ram_snapshot(&account, limit)
                        })
                        .await
                        .ok()
                        .and_then(Result::ok)
                        .flatten()
                        .map(|(index, bytes)| {
                            Arc::new(Ready {
                                index: Arc::new(index),
                                proof,
                                bytes,
                            })
                        })
                    } else {
                        None
                    };
                    (Some(budget), idle, threshold, needs_more_queries, ready)
                } else {
                    (None, POLICY_TTL, 2, false, None)
                };
            let Ok(mut state) = cache.state.lock() else {
                return;
            };
            state.building = false;
            if ready
                .as_ref()
                .is_some_and(|copy| !publisher.ram_projection_current(&account, &copy.proof))
            {
                ready = None;
            }
            let Some(budget) = budget else { return };
            if let Some(entry) = state
                .entries
                .get_mut(&account)
                .filter(|entry| entry.retry_at == now + POLICY_TTL)
            {
                entry.idle = idle;
                entry.threshold = threshold;
                entry.retry_at = Instant::now()
                    + if needs_more_queries {
                        Duration::ZERO
                    } else {
                        POLICY_TTL
                    };
                entry.ready = ready;
            }
            let mut resident = state
                .entries
                .values()
                .filter_map(|entry| entry.ready.as_ref())
                .map(|copy| copy.bytes)
                .fold(0, usize::saturating_add);
            while resident > budget {
                let Some(entry) = state
                    .entries
                    .values_mut()
                    .filter(|entry| entry.ready.is_some())
                    .min_by_key(|entry| entry.accessed)
                else {
                    break;
                };
                resident -= entry.ready.take().unwrap().bytes;
            }
        });
        None
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    struct Policy;
    impl SearchRamPolicySource for Policy {
        fn policy<'a>(
            &'a self,
            _: &'a str,
        ) -> Pin<Box<dyn Future<Output = Option<SearchRamPolicy>> + Send + 'a>> {
            Box::pin(async {
                Some(SearchRamPolicy {
                    total_mib: 1,
                    account_mib: 1,
                    idle_seconds: 15,
                    min_queries: 2,
                })
            })
        }
    }

    #[tokio::test]
    async fn account_copy_warms_then_discards_on_source_change() {
        let store = mw_store::Store::open_in_memory(mw_store::ServerKey::generate())
            .await
            .unwrap();
        let engine = Engine::new(store);
        engine.attach_search_ram_policy(Arc::new(Policy));
        let index = engine.search_handle();
        for account in ["owned", "other"] {
            index
                .upsert(&mw_search::IndexDoc {
                    account_id: account.into(),
                    stable_id: account.into(),
                    ..Default::default()
                })
                .unwrap();
        }
        let cache = &engine.search_ram;
        let publisher = &engine.index_publisher;
        assert!(cache.index("owned", index, publisher).is_none());
        assert!(cache.index("owned", index, publisher).is_none());
        let ready = tokio::time::timeout(Duration::from_secs(5), async {
            loop {
                if let Some(ready) = cache.index("owned", index, publisher) {
                    return ready;
                }
                tokio::time::sleep(Duration::from_millis(10)).await;
            }
        })
        .await
        .unwrap();
        assert!(ready.bytes <= MIB);
        assert_eq!(ready.index.account_stable_ids("owned").unwrap(), ["owned"]);
        assert!(ready.index.account_stable_ids("other").unwrap().is_empty());
        assert!(index.account_ram_snapshot("owned", 64).unwrap().is_none());
        let ticket = engine.reserve_index_publication("owned", 1).await.unwrap();
        assert!(cache.index("owned", index, publisher).is_none());
        drop(ticket);
        assert!(cache.index("owned", index, publisher).is_none());
    }
}

impl Engine {
    pub fn attach_search_ram_policy(&self, policy: Arc<dyn SearchRamPolicySource>) {
        let _ = self.search_ram.policy.set(policy);
    }

    pub(crate) async fn resident_search_index(&self, account: &str) -> Option<Arc<Index>> {
        self.search_index_dir()?;
        let copy = self
            .search_ram
            .index(account, self.search_handle(), &self.index_publisher)?;
        if self.index_paused(account).await {
            self.search_ram.forget(account);
            return None;
        }
        self.index_publisher
            .ram_projection_current(account, &copy.proof)
            .then(|| copy.index.clone())
    }
}
