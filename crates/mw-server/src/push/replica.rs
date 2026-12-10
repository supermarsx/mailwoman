//! Catch up locally subscribed streams from the shared durable mail heads.
//! Other replicas' events reach browser streams without repeating WebPush
//! wakes or webhook delivery at every API process.

use super::{Control, PushHandle, StateChange};
use std::{
    collections::HashMap,
    sync::{Arc, Mutex, Weak},
    time::Duration,
};
use tokio::sync::{broadcast, watch};

const REPLAY_INTERVAL: Duration = Duration::from_secs(5);
const BATCH_SIZE: usize = 256;
const MAX_BATCHES_PER_PASS: usize = 16;

#[derive(Default)]
pub(super) struct Clocks(HashMap<String, [u64; 5]>);

impl Clocks {
    pub(super) fn observe(&mut self, scope: Option<&str>, change: &mut StateChange) -> bool {
        let fields = [
            &mut change.email,
            &mut change.mailbox,
            &mut change.submission,
            &mut change.crypto_key,
            &mut change.mail_rule,
        ];
        let mut next = [0; 5];
        for (number, field) in next.iter_mut().zip(fields.iter()) {
            *number = match field.parse() {
                Ok(number) => number,
                Err(_) => return true,
            };
        }
        let scope = scope.unwrap_or(&change.account_id);
        if let Some(previous) = self.0.get_mut(scope) {
            next.iter_mut()
                .zip(previous.iter())
                .for_each(|(n, p)| *n = (*n).max(*p));
            if &next == previous {
                return false;
            }
            *previous = next;
        } else {
            self.0.insert(scope.to_owned(), next);
        }
        for (number, field) in next.iter().zip(fields) {
            *field = number.to_string();
        }
        change.thread = change.email.clone();
        true
    }

    pub(super) fn retain(&mut self, keep: impl Fn(&str) -> bool) {
        self.0.retain(|scope, _| keep(scope));
    }
}

#[derive(Default)]
pub(super) struct Latest(Mutex<Clocks>);

impl Latest {
    fn retain(&self, accounts: &[String]) {
        self.0
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .retain(|account| {
                accounts
                    .binary_search_by(|id| id.as_str().cmp(account))
                    .is_ok()
            });
    }
}

pub(super) fn send_ws(
    control: &Control,
    ws: &broadcast::Sender<StateChange>,
    mut change: StateChange,
) -> usize {
    let Some(latest) = control.replica_states.get() else {
        return ws.send(change).unwrap_or(0);
    };
    if !control
        .interest
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .contains_key(&change.account_id)
    {
        return 0;
    }
    // Keep comparison and delivery ordered with local batches. Releasing
    // this guard between them could let an older frame follow a newer one.
    let mut last = latest.0.lock().unwrap_or_else(|e| e.into_inner());
    if last.observe(None, &mut change) {
        ws.send(change).unwrap_or(0)
    } else {
        0
    }
}

impl PushHandle {
    pub(crate) fn start_postgres_replay(&self, store: mw_store::Store) {
        if self.control.replica_states.set(Latest::default()).is_err() {
            return;
        }
        tokio::spawn(replay(
            store,
            Arc::downgrade(&self.control),
            self.ws.clone(),
            self.control.shutdown.subscribe(),
        ));
    }
}

async fn replay(
    store: mw_store::Store,
    control: Weak<Control>,
    ws: broadcast::Sender<StateChange>,
    mut shutdown: watch::Receiver<bool>,
) {
    if *shutdown.borrow() {
        return;
    }
    let mut offset = 0;
    loop {
        tokio::select! {
            biased;
            _ = shutdown.changed() => return,
            _ = tokio::time::sleep(REPLAY_INTERVAL) => {}
        }
        let Some(active) = control.upgrade() else {
            return;
        };
        let mut accounts: Vec<String> = active
            .interest
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .keys()
            .cloned()
            .collect();
        accounts.sort_unstable();
        active
            .replica_states
            .get()
            .expect("started replay")
            .retain(&accounts);
        if accounts.is_empty() {
            offset = 0;
            continue;
        }
        offset %= accounts.len();
        accounts.rotate_left(offset);
        for batch in accounts.chunks(BATCH_SIZE).take(MAX_BATCHES_PER_PASS) {
            let Some(_permit) = store.try_database_background_permit().await else {
                break;
            };
            let states = tokio::select! {
                biased;
                _ = shutdown.changed() => return,
                states = store.account_watch_states(batch) => states,
            };
            match states {
                Ok(states) => {
                    offset += batch.len();
                    for state in states {
                        let email = state.email.to_string();
                        send_ws(
                            &active,
                            &ws,
                            StateChange {
                                account_id: state.account_id,
                                thread: email.clone(),
                                email,
                                mailbox: state.mailbox.to_string(),
                                submission: state.submission.to_string(),
                                crypto_key: state.crypto_key.to_string(),
                                mail_rule: state.mail_rule.to_string(),
                            },
                        );
                    }
                }
                Err(error) => {
                    tracing::debug!(%error, "shared mailbox state replay deferred");
                    break;
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::push::{Incoming, ScopedChanges};
    use tokio::sync::broadcast::error::TryRecvError;

    fn change(email: u64, mailbox: u64) -> StateChange {
        StateChange {
            account_id: "account".into(),
            email: email.to_string(),
            thread: email.to_string(),
            mailbox: mailbox.to_string(),
            submission: "0".into(),
            crypto_key: "0".into(),
            mail_rule: "0".into(),
        }
    }

    #[test]
    fn replay_does_not_duplicate_or_regress_local_tokens() {
        let mut last = Clocks::default();
        assert!(last.observe(None, &mut change(3, 5)));
        assert!(!last.observe(None, &mut change(2, 5)));
        assert!(!last.observe(None, &mut change(3, 5)));
        let mut merged = change(2, 6);
        assert!(last.observe(None, &mut merged));
        assert_eq!((merged.email.as_str(), merged.mailbox.as_str()), ("3", "6"));
        let latest = Latest(Mutex::new(last));
        latest.retain(&[]);
        assert!(latest.0.lock().unwrap().observe(None, &mut change(3, 6)));
    }

    #[tokio::test]
    async fn replay_preserves_stream_scope_and_subscription_baseline() {
        let push = PushHandle::new();
        assert!(push.control.replica_states.set(Latest::default()).is_ok());
        let mut mine =
            ScopedChanges::new(push.subscribe(), vec!["account".into()]).attach(&push, None);
        let _other = ScopedChanges::new(push.subscribe(), vec!["other".into()]).attach(&push, None);
        let mut relay = push.subscribe_relay();
        mine.admit(Incoming::Own(change(3, 5))).await;
        assert!(mine.pop_pending().unwrap().contains("\"Email\":\"3\""));
        let mut foreign = change(8, 8);
        foreign.account_id = "other".into();
        send_ws(&push.control, &push.ws, foreign);
        send_ws(&push.control, &push.ws, change(2, 5));
        let superseded = tokio::time::timeout(Duration::from_secs(1), mine.recv())
            .await
            .unwrap()
            .unwrap();
        assert_eq!(superseded, Incoming::Own(change(2, 5)));
        mine.admit(superseded).await;
        assert!(mine.pop_pending().is_none());
        send_ws(&push.control, &push.ws, change(2, 6));
        let changed = tokio::time::timeout(Duration::from_secs(1), mine.recv())
            .await
            .unwrap()
            .unwrap();
        mine.admit(changed).await;
        let frame = mine.pop_pending().unwrap();
        assert!(frame.contains("\"Email\":\"3\""));
        assert!(frame.contains("\"Mailbox\":\"6\""));
        assert_eq!(relay.try_recv(), Err(TryRecvError::Empty));
    }
}
