//! One leased autonomous watch per account on a shared PostgreSQL store.

use super::{AccountBackend, AccountRuntime, ChangeSink, Engine, EngineError, Result, WatchHandle};
use super::{wait_or_stop, watch_loop, watch_periodic_catchup};
use mw_store::{ACCOUNT_WATCH_LEASE_SECONDS, AccountWatchLease, Store};
use std::{
    hash::{DefaultHasher, Hash, Hasher},
    sync::{
        Arc, Weak,
        atomic::{AtomicBool, Ordering},
    },
    time::Duration,
};
use tokio::{sync::watch, time::Instant};

const LEASE: Duration = Duration::from_secs(ACCOUNT_WATCH_LEASE_SECONDS);
const RECHECK: Duration = Duration::from_secs(30);
const DB_TIMEOUT: Duration = Duration::from_secs(10);

struct ActiveWatch(Arc<AtomicBool>);

impl Drop for ActiveWatch {
    fn drop(&mut self) {
        self.0.store(false, Ordering::Release);
    }
}

impl Engine {
    /// Multi-process coordination is opt-in. A single replica and SQLite keep
    /// their ordinary watch path without a heartbeat against the store.
    pub fn postgres_account_coordination_enabled(&self) -> bool {
        !self.store().uses_sqlite()
            && std::env::var_os("MW_POSTGRES_ACCOUNT_COORDINATION")
                .is_some_and(|value| value == "on")
    }

    pub(crate) fn start_postgres_watch(
        self: &Arc<Self>,
        account: &str,
        runtime: &AccountRuntime,
    ) -> Result<()> {
        self.start_dispatcher();
        let mut accounts = self.accounts.lock().expect("accounts lock");
        let current = accounts
            .get_mut(account)
            .filter(|current| {
                Arc::ptr_eq(&current.initial_sync, &runtime.initial_sync)
                    && !runtime.initial_sync.cancelled()
            })
            .ok_or_else(|| EngineError::Transport("account runtime was replaced".into()))?;
        if current.watch.is_some() {
            return Ok(());
        }
        let (sender, receiver) = watch::channel(false);
        let active = Arc::new(AtomicBool::new(false));
        current.watch = Some(Arc::new(WatchHandle::coordinator(sender, active.clone())));
        tokio::spawn(coordinate(
            Arc::downgrade(self),
            account.to_owned(),
            Arc::clone(&runtime.backend),
            receiver,
            active,
        ));
        Ok(())
    }
}

async fn coordinate(
    engine: Weak<Engine>,
    account: String,
    backend: Arc<dyn AccountBackend>,
    mut stop: watch::Receiver<bool>,
    active: Arc<AtomicBool>,
) {
    let Some(current) = engine.upgrade() else {
        return;
    };
    let owner = current.store().instance_id().to_string();
    drop(current);
    let mut jitter_hash = DefaultHasher::new();
    (&owner, &account).hash(&mut jitter_hash);
    let jitter = Duration::from_millis(jitter_hash.finish() % 5_000);
    let mut initial_ready = false;
    loop {
        let Some(current) = engine.upgrade() else {
            return;
        };
        let store = current.store().clone();
        let started = Instant::now();
        let claim = tokio::select! {
            biased;
            _ = stop.changed() => return,
            claim = tokio::time::timeout(DB_TIMEOUT, store.claim_account_watch(&account, &owner)) => claim,
        };
        match claim {
            Ok(Ok(Some(lease))) => {
                if lease.initial_ready() {
                    initial_ready = true;
                    current.mark_postgres_backfill_ready(&account, &backend);
                }
                let watch_stop = stop.clone();
                tokio::select! {
                    biased;
                    _ = stop.changed() => return,
                    _ = renew_until_lost(&store, &lease, started) => {}
                    _ = own_watch(current, account.clone(), backend.clone(), watch_stop, active.clone(), &lease) => {}
                }
                // Let the lease expire rather than immediately handing an
                // account to another process while an in-flight call unwinds.
            }
            Ok(Ok(None)) => {
                if !initial_ready {
                    let ready = tokio::select! {
                        biased;
                        _ = stop.changed() => return,
                        ready = tokio::time::timeout(DB_TIMEOUT, store.account_watch_backfill_ready(&account)) => ready,
                    };
                    if matches!(ready, Ok(Ok(true))) {
                        initial_ready = true;
                        current.mark_postgres_backfill_ready(&account, &backend);
                    }
                }
            }
            Ok(Err(error)) => tracing::warn!(%account, %error, "account watcher lease unavailable"),
            Err(_) => tracing::warn!(%account, "account watcher lease timed out"),
        }
        // Jitter standby attempts so many accounts sharing one database do
        // not contend in the same scheduler tick.
        if wait_or_stop(RECHECK + jitter, &mut stop).await {
            return;
        }
    }
}

async fn renew_until_lost(store: &Store, lease: &AccountWatchLease, mut started: Instant) {
    loop {
        let deadline = started + LEASE;
        tokio::time::sleep_until(started + RECHECK).await;
        // The local deadline starts before the database issued the lease.
        // It never credits time spent sending or receiving the SQL response.
        if Instant::now() >= deadline {
            return;
        }
        started = Instant::now();
        let renewed = tokio::time::timeout_at(
            deadline.min(started + DB_TIMEOUT),
            store.renew_account_watch(lease),
        )
        .await;
        if !matches!(renewed, Ok(Ok(true))) || Instant::now() >= deadline {
            return;
        }
    }
}

async fn own_watch(
    engine: Arc<Engine>,
    account: String,
    backend: Arc<dyn AccountBackend>,
    stop: watch::Receiver<bool>,
    active: Arc<AtomicBool>,
    lease: &AccountWatchLease,
) {
    let (sink, rx) = ChangeSink::coalescing();
    let watcher = match backend.watch(sink).await {
        Ok(handle) => Some((handle, rx)),
        Err(EngineError::Unsupported(_)) => None,
        Err(EngineError::Auth(_)) => {
            engine.reject_runtime_credentials(&account, &backend).await;
            return;
        }
        Err(error) => {
            tracing::warn!(%account, %error, "leased account watcher will retry");
            let (sender, _) = watch::channel(false);
            let (_, closed) = ChangeSink::coalescing();
            Some((WatchHandle::new(sender), closed))
        }
    };
    active.store(watcher.is_some(), Ordering::Release);
    let _active = ActiveWatch(active);
    let background = async {
        if !lease.initial_ready()
            && !engine
                .postgres_initial_backfill(&account, &backend, lease)
                .await
        {
            return;
        }
        // Handle mail that arrived while no replica carried this watch.
        if lease.initial_ready()
            && lease.is_takeover()
            && engine.store().database_background_has_capacity().await
        {
            let before = engine.mail_state_token(&account).await;
            match engine.resync_after_change(&account, "INBOX").await {
                Ok(()) => {
                    if super::state_changed(&before, &engine.mail_state_token(&account).await) {
                        engine.broadcast_state(&account).await;
                    }
                }
                Err(EngineError::Auth(_)) => {
                    engine.reject_runtime_credentials(&account, &backend).await;
                    return;
                }
                Err(error) => tracing::warn!(%account, %error, "leased account catch-up failed"),
            }
        }
        watch_periodic_catchup(
            engine.clone(),
            account.clone(),
            backend.clone(),
            stop.clone(),
        )
        .await;
    };
    if let Some((handle, rx)) = watcher {
        tokio::select! {
            _ = background => {},
            _ = watch_loop(engine.clone(), account.clone(), backend.clone(), handle, rx, stop.clone()) => {},
        }
    } else {
        background.await;
    }
}
