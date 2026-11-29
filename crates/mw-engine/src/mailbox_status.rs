use crate::backend::{EngineError, RawMailbox, Result};
use mw_store::AccountKind;
use std::sync::{Arc, Mutex, Weak};
use tokio::sync::OnceCell;

/// A live provider observation. A missing count means the protocol did not supply it.
#[derive(Debug, serde::Serialize)]
pub struct FolderStatus {
    pub name: String,
    pub role: Option<&'static str>,
    pub total: Option<u32>,
    pub unread: Option<u32>,
}

impl FolderStatus {
    pub(crate) fn from_mailbox(kind: AccountKind, mailbox: RawMailbox) -> Self {
        let has_status = kind != AccountKind::Imap || mailbox.mailbox_ref.uidvalidity != 0;
        // The EWS plugin ABI maps an absent counter to zero. Preserve the
        // current UI count until the bridge can distinguish those two cases.
        let reported =
            |count| (has_status && (kind != AccountKind::Ews || count != 0)).then_some(count);
        Self {
            role: crate::mapping::role_to_store(mailbox.role),
            name: mailbox.mailbox_ref.name,
            total: reported(mailbox.total),
            unread: if kind == AccountKind::Pop3 {
                None
            } else {
                reported(mailbox.unread)
            },
        }
    }
}

// Only overlapping callers on this registered runtime share the observation.
// Dropping the last caller releases both successful values and failures. If the
// initializer is cancelled, another waiter can initialize the Tokio cell.
type Pending = OnceCell<std::result::Result<Arc<Vec<FolderStatus>>, Arc<EngineError>>>;

#[derive(Default)]
pub(crate) struct StatusFlight(Mutex<Weak<Pending>>);

impl StatusFlight {
    pub(crate) async fn read(
        &self,
        load: impl Future<Output = Result<Vec<FolderStatus>>>,
    ) -> Result<Arc<Vec<FolderStatus>>> {
        let cell = {
            let mut slot = self.0.lock().expect("mailbox status lock");
            slot.upgrade().unwrap_or_else(|| {
                let cell = Arc::new(OnceCell::new());
                *slot = Arc::downgrade(&cell);
                cell
            })
        };
        match cell
            .get_or_init(|| async { load.await.map(Arc::new).map_err(Arc::new) })
            .await
        {
            Ok(rows) => Ok(Arc::clone(rows)),
            Err(error) => Err(match error.as_ref() {
                EngineError::Auth(_) => {
                    EngineError::Auth("mailbox status authentication failed".into())
                }
                _ => EngineError::Transport("mailbox status unavailable".into()),
            }),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::backend::{MailboxRole, RawMailboxRef};
    use std::sync::atomic::{AtomicUsize, Ordering};

    #[test]
    fn protocol_counters_preserve_zero_and_unknown() {
        let folder = RawMailbox {
            mailbox_ref: RawMailboxRef {
                name: "INBOX".into(),
                uidvalidity: 123,
            },
            role: MailboxRole::Inbox,
            parent: None,
            uidnext: 1,
            highestmodseq: 0,
            total: 7,
            unread: 0,
        };
        let imap = FolderStatus::from_mailbox(AccountKind::Imap, folder.clone());
        assert_eq!((imap.total, imap.unread), (Some(7), Some(0)));
        for kind in [AccountKind::Ews, AccountKind::Pop3] {
            let status = FolderStatus::from_mailbox(kind, folder.clone());
            assert_eq!((status.total, status.unread), (Some(7), None));
        }
        let mut missing = folder;
        missing.mailbox_ref.uidvalidity = 0;
        let unknown = FolderStatus::from_mailbox(AccountKind::Imap, missing);
        assert_eq!((unknown.total, unknown.unread), (None, None));
    }

    #[tokio::test]
    async fn cancelled_leader_releases_waiter_and_failures_can_be_retried() {
        let flight = Arc::new(StatusFlight::default());
        let (started, ready) = tokio::sync::oneshot::channel();
        let first = flight.clone();
        let leader = tokio::spawn(async move {
            first
                .read(async {
                    started.send(()).unwrap();
                    std::future::pending().await
                })
                .await
        });
        ready.await.unwrap();
        let waiting = flight.read(async { Err(EngineError::Auth("denied".into())) });
        tokio::pin!(waiting);
        tokio::select! {
            biased;
            _ = &mut waiting => panic!("waiter completed before the leader released the cell"),
            _ = std::future::ready(()) => {}
        }
        leader.abort();
        assert!(leader.await.unwrap_err().is_cancelled());
        assert!(matches!(waiting.await, Err(EngineError::Auth(_))));
        assert!(flight.read(async { Ok(vec![]) }).await.is_ok());
    }

    #[tokio::test]
    async fn overlapping_status_checks_share_one_list_and_later_checks_are_fresh() {
        let flight = StatusFlight::default();
        let count = AtomicUsize::new(0);
        let list = || async {
            count.fetch_add(1, Ordering::SeqCst);
            tokio::task::yield_now().await;
            Ok(vec![])
        };
        let (a, b) = tokio::join!(flight.read(list()), flight.read(list()));
        assert!(Arc::ptr_eq(&a.unwrap(), &b.unwrap()));
        assert_eq!(count.load(Ordering::SeqCst), 1);
        flight.read(list()).await.unwrap();
        assert_eq!(count.load(Ordering::SeqCst), 2);
    }
}
