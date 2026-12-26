//! PostgreSQL-clock ownership of autonomous account watchers.

use crate::{Store, StoreError, q};

pub const ACCOUNT_WATCH_LEASE_SECONDS: u64 = 90;

#[derive(Debug)]
pub struct AccountWatchLease {
    account_id: String,
    owner: String,
    fence: i64,
    initial_ready: bool,
}

impl AccountWatchLease {
    pub fn is_takeover(&self) -> bool {
        self.fence > 1
    }

    pub fn initial_ready(&self) -> bool {
        self.initial_ready
    }
}

pub struct AccountWatchState {
    pub account_id: String,
    pub email: u64,
    pub mailbox: u64,
    pub submission: u64,
    pub crypto_key: u64,
    pub mail_rule: u64,
}

impl Store {
    /// Atomically take an absent or expired lease. A live lease can never be
    /// replaced, including by a second caller using the same owner identifier.
    pub async fn claim_account_watch(
        &self,
        account_id: &str,
        owner: &str,
    ) -> Result<Option<AccountWatchLease>, StoreError> {
        if self.uses_sqlite() {
            return Err(StoreError::Invalid(
                "account watch leases require PostgreSQL",
            ));
        }
        let row = q(
            "INSERT INTO account_watch_lease(account_id,owner,fence,expires_at)
            SELECT id,?2,1,clock_timestamp()+(?3::bigint * interval '1 second')
            FROM accounts WHERE id=?1 AND NOT EXISTS (
                SELECT 1 FROM account_watch_lease WHERE account_id=?1 AND expires_at>clock_timestamp()
            )
            ON CONFLICT(account_id) DO UPDATE SET owner=EXCLUDED.owner,
                fence=account_watch_lease.fence+1,
                expires_at=clock_timestamp()+(?3::bigint * interval '1 second')
            WHERE account_watch_lease.expires_at<=clock_timestamp()
            RETURNING fence, CAST(CASE WHEN initial_ready THEN 1 ELSE 0 END AS BIGINT) AS initial_ready",
        )
        .bind(account_id)
        .bind(owner)
        .bind(ACCOUNT_WATCH_LEASE_SECONDS as i64)
        .fetch_optional(&self.backend)
        .await?;
        Ok(row.map(|row| AccountWatchLease {
            account_id: account_id.to_owned(),
            owner: owner.to_owned(),
            fence: row.get_i64("fence"),
            initial_ready: row.get_i64("initial_ready") != 0,
        }))
    }

    /// Renew only the currently live fence. A paused or disconnected holder
    /// cannot revive an expired lease or extend a successor's lease.
    pub async fn renew_account_watch(&self, lease: &AccountWatchLease) -> Result<bool, StoreError> {
        if self.uses_sqlite() {
            return Err(StoreError::Invalid(
                "account watch leases require PostgreSQL",
            ));
        }
        Ok(q(
            "UPDATE account_watch_lease SET expires_at=clock_timestamp()+(?4::bigint * interval '1 second')
            WHERE account_id=?1 AND owner=?2 AND fence=?3 AND expires_at>clock_timestamp()",
        )
        .bind(lease.account_id.as_str())
        .bind(lease.owner.as_str())
        .bind(lease.fence)
        .bind(ACCOUNT_WATCH_LEASE_SECONDS as i64)
        .execute(&self.backend)
        .await?
            == 1)
    }

    /// Publish startup completion only if this coordinator still owns the
    /// account. Another process can reuse this readiness after a takeover.
    pub async fn finish_account_watch_backfill(
        &self,
        lease: &AccountWatchLease,
    ) -> Result<bool, StoreError> {
        if self.uses_sqlite() {
            return Err(StoreError::Invalid(
                "account watch leases require PostgreSQL",
            ));
        }
        Ok(q("UPDATE account_watch_lease SET initial_ready=TRUE
            WHERE account_id=?1 AND owner=?2 AND fence=?3 AND expires_at>clock_timestamp()")
        .bind(lease.account_id.as_str())
        .bind(lease.owner.as_str())
        .bind(lease.fence)
        .execute(&self.backend)
        .await?
            == 1)
    }

    pub async fn account_watch_backfill_ready(&self, account: &str) -> Result<bool, StoreError> {
        if self.uses_sqlite() {
            return Err(StoreError::Invalid(
                "account watch leases require PostgreSQL",
            ));
        }
        Ok(
            q("SELECT account_id FROM account_watch_lease WHERE account_id=?1 AND initial_ready")
                .bind(account)
                .fetch_optional(&self.backend)
                .await?
                .is_some(),
        )
    }

    /// Replay the durable heads of subscribed accounts in one SQL snapshot.
    /// Callers scope the audience and continue using JMAP changes for details.
    pub async fn account_watch_states(
        &self,
        accounts: &[String],
    ) -> Result<Vec<AccountWatchState>, StoreError> {
        if self.uses_sqlite() || accounts.len() > 256 {
            return Err(StoreError::Invalid(
                "invalid PostgreSQL account state batch",
            ));
        }
        if accounts.is_empty() {
            return Ok(Vec::new());
        }
        let rows = q("SELECT a.id AS account_id,
            COALESCE((SELECT head FROM change_heads WHERE account_id=a.id AND type='Email'),0) AS email,
            COALESCE((SELECT head FROM change_heads WHERE account_id=a.id AND type='Mailbox'),0) AS mailbox,
            COALESCE((SELECT head FROM change_heads WHERE account_id=a.id AND type='EmailSubmission'),0) AS submission,
            COALESCE((SELECT MAX(state) FROM crypto_changes WHERE account_id=a.id AND type='CryptoKey'),0) AS crypto_key,
            COALESCE((SELECT MAX(state) FROM crypto_changes WHERE account_id=a.id AND type='MailRule'),0) AS mail_rule
            FROM accounts a WHERE a.id IN (SELECT value FROM json_array_elements_text(?1::json))")
            .bind(crate::cache::id_list_json(accounts))
            .fetch_all(&self.backend)
            .await?;
        Ok(rows
            .iter()
            .map(|row| AccountWatchState {
                account_id: row.get_string("account_id"),
                email: row.get_i64("email").max(0) as u64,
                mailbox: row.get_i64("mailbox").max(0) as u64,
                submission: row.get_i64("submission").max(0) as u64,
                crypto_key: row.get_i64("crypto_key").max(0) as u64,
                mail_rule: row.get_i64("mail_rule").max(0) as u64,
            })
            .collect())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{AccountKind, Credentials, NewAccount, ServerKey};

    #[tokio::test]
    async fn concurrent_claim_and_expired_fence_postgres() {
        let Some(dsn) = mw_test_gate::pg_dsn() else {
            mw_test_gate::skip("PostgreSQL account watch lease test requires MW_E14_PG_DSN");
            return;
        };
        let store = Store::open(&dsn, ServerKey::generate()).await.unwrap();
        let username = format!("{}@watch.invalid", uuid::Uuid::new_v4());
        let account = store
            .create_account(
                &NewAccount {
                    kind: AccountKind::Imap,
                    host: "watch.invalid",
                    port: 993,
                    tls: "implicit",
                    username: &username,
                    sync_policy_json: "{}",
                },
                &Credentials {
                    username: username.clone(),
                    password: "fixture".into(),
                },
            )
            .await
            .unwrap();
        let (left, right) = tokio::join!(
            store.claim_account_watch(&account, "left"),
            store.claim_account_watch(&account, "right")
        );
        let held = match (left.unwrap(), right.unwrap()) {
            (Some(held), None) | (None, Some(held)) => held,
            other => panic!("a single concurrent claim must win: {other:?}"),
        };
        assert!(store.renew_account_watch(&held).await.unwrap());
        q("UPDATE account_watch_lease SET expires_at=clock_timestamp()-interval '1 second' WHERE account_id=?1")
            .bind(account.as_str()).execute(&store.backend).await.unwrap();
        assert!(!store.renew_account_watch(&held).await.unwrap());
        let successor = store
            .claim_account_watch(&account, &held.owner)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(successor.fence, held.fence + 1);
        assert!(!successor.initial_ready());
        assert!(!store.renew_account_watch(&held).await.unwrap());
        assert!(!store.finish_account_watch_backfill(&held).await.unwrap());
        assert!(!store.account_watch_backfill_ready(&account).await.unwrap());
        assert!(store.renew_account_watch(&successor).await.unwrap());
        assert!(
            store
                .finish_account_watch_backfill(&successor)
                .await
                .unwrap()
        );
        assert!(store.account_watch_backfill_ready(&account).await.unwrap());
        let states = store
            .account_watch_states(&[account.clone(), "unknown".into()])
            .await
            .unwrap();
        assert_eq!(states.len(), 1);
        assert_eq!(states[0].account_id, account);
        assert_eq!(
            (states[0].email, states[0].mailbox, states[0].crypto_key),
            (0, 0, 0)
        );
        q(
            "INSERT INTO change_heads(account_id,type,head) VALUES(?1,'Email',4)
           ON CONFLICT(account_id,type) DO UPDATE SET head=4",
        )
        .bind(account.as_str())
        .execute(&store.backend)
        .await
        .unwrap();
        assert_eq!(
            store
                .account_watch_states(std::slice::from_ref(&account))
                .await
                .unwrap()[0]
                .email,
            4
        );
        q("DELETE FROM accounts WHERE id=?1")
            .bind(account.as_str())
            .execute(&store.backend)
            .await
            .unwrap();
        assert!(!store.renew_account_watch(&successor).await.unwrap());
    }
}
