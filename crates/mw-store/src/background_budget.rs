//! Admission for bounded background jobs that share the interactive database.
use crate::{Store, backend::Backend};
use sqlx::{Database, Pool};
use std::sync::{
    Arc,
    atomic::{AtomicU64, Ordering},
};
use tokio::sync::{OwnedSemaphorePermit, Semaphore};

pub(crate) struct BackgroundDatabaseBudget {
    permit: Arc<Semaphore>,
    admitted: AtomicU64,
    deferred: AtomicU64,
}

impl Default for BackgroundDatabaseBudget {
    fn default() -> Self {
        Self {
            permit: Arc::new(Semaphore::new(1)),
            admitted: AtomicU64::new(0),
            deferred: AtomicU64::new(0),
        }
    }
}

fn has_capacity<DB: Database>(pool: &Pool<DB>) -> bool {
    let maximum = pool.options().get_max_connections() as usize;
    let busy = (pool.size() as usize).saturating_sub(pool.num_idle());
    // Keep at least one slot for foreground work when the pool has room for
    // both lanes. A single-connection database runs background work when idle.
    let background_threshold = maximum.saturating_sub((maximum / 4).max(1)).max(1);
    !pool.is_closed() && busy < background_threshold
}

impl Store {
    /// Advisory pressure check for schedulers that are about to start a long
    /// task. No connection is opened and no SQL runs for this observation.
    pub async fn database_background_has_capacity(&self) -> bool {
        match &self.backend {
            Backend::Sqlite(live) => has_capacity(live.pin().await.pool()),
            Backend::Postgres(pool) => has_capacity(pool),
        }
    }

    /// Admit one bounded background unit across all clones of this Store.
    /// Callers retain the permit through the work and retry on a later pass
    /// if foreground pressure or another background unit blocks admission.
    pub async fn try_database_background_permit(&self) -> Option<OwnedSemaphorePermit> {
        let budget = &self.background_database;
        if let Ok(permit) = Arc::clone(&budget.permit).try_acquire_owned()
            && self.database_background_has_capacity().await
        {
            budget.admitted.fetch_add(1, Ordering::Relaxed);
            return Some(permit);
        }
        budget.deferred.fetch_add(1, Ordering::Relaxed);
        None
    }

    pub(crate) fn database_background_snapshot(&self) -> serde_json::Value {
        let budget = &self.background_database;
        serde_json::json!({
            "maxConcurrentJobs": 1,
            "activeJobs": 1 - budget.permit.available_permits(),
            "admitted": budget.admitted.load(Ordering::Relaxed),
            "deferred": budget.deferred.load(Ordering::Relaxed)
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::Duration;

    async fn admit_when_idle(store: &Store) -> OwnedSemaphorePermit {
        tokio::time::timeout(Duration::from_secs(2), async {
            loop {
                if let Some(permit) = store.try_database_background_permit().await {
                    break permit;
                }
                // SQLx can return a dropped connection asynchronously.
                tokio::time::sleep(Duration::from_millis(1)).await;
            }
        })
        .await
        .unwrap()
    }

    #[tokio::test]
    async fn background_gate_shares_one_slot_and_defers_for_foreground_occupancy() {
        let store = Store::open_in_memory(crate::ServerKey::generate())
            .await
            .unwrap();
        let clone = store.clone();
        let held = admit_when_idle(&store).await;
        assert!(clone.try_database_background_permit().await.is_none());
        let Backend::Sqlite(live) = &store.backend else {
            unreachable!();
        };
        let foreground = live.acquire().await.unwrap();
        drop(held);
        assert!(!store.database_background_has_capacity().await);
        assert!(clone.try_database_background_permit().await.is_none());
        drop(foreground);
        let permit = admit_when_idle(&clone).await;
        assert_eq!(store.database_background_snapshot()["activeJobs"], 1);
        drop(permit);
        assert_eq!(store.database_background_snapshot()["admitted"], 2);
    }
}
