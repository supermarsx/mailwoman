//! Account-wide metadata listing, independent of plaintext search indexing.
use crate::{Store, StoreError, q};

const ACCOUNT_PAGE: &str = "SELECT stable_id,internaldate,uid FROM messages WHERE account_id=?1
                ORDER BY internaldate DESC NULLS LAST, uid DESC, stable_id
                LIMIT ?2 OFFSET ?3";

impl Store {
    /// The default received-date order across every mailbox owned by this account.
    /// Only IDs/sort keys are read; encrypted bodies and envelopes stay unopened.
    pub async fn list_account_message_ids(
        &self,
        account: &str,
        limit: i64,
        offset: i64,
    ) -> Result<Vec<String>, StoreError> {
        if limit <= 0 {
            return Ok(Vec::new());
        }
        Ok(q("SELECT stable_id FROM messages WHERE account_id=?1
           ORDER BY internaldate DESC NULLS LAST, uid DESC, stable_id
           LIMIT ?2 OFFSET ?3")
        .bind(account)
        .bind(limit)
        .bind(offset.max(0))
        .fetch_all_scalar_string(&self.backend)
        .await?)
    }

    pub async fn count_account_messages(&self, account: &str) -> Result<u64, StoreError> {
        Ok(q("SELECT COUNT(*) FROM messages WHERE account_id=?1")
            .bind(account)
            .fetch_scalar_i64(&self.backend)
            .await?
            .max(0) as u64)
    }

    /// Fetch an account-wide page and its exact total from one SQL snapshot.
    /// A zero-length or out-of-range page still returns the account total.
    pub async fn account_message_page(
        &self,
        account: &str,
        limit: i64,
        offset: i64,
    ) -> Result<(Vec<String>, u64), StoreError> {
        static SQL: std::sync::OnceLock<String> = std::sync::OnceLock::new();
        let rows = q(SQL.get_or_init(|| {
            format!(
                "WITH page AS ({ACCOUNT_PAGE})
            SELECT p.stable_id,c.total
            FROM (SELECT COUNT(*) AS total FROM messages WHERE account_id=?1) c
            LEFT JOIN page p ON 1=1
            ORDER BY p.internaldate DESC NULLS LAST,p.uid DESC,p.stable_id"
            )
        }))
        .bind(account)
        .bind(limit.max(0))
        .bind(offset.max(0))
        .fetch_all(&self.backend)
        .await?;
        let total = rows
            .first()
            .ok_or(StoreError::Invalid("account page total missing"))?
            .get_i64("total")
            .max(0) as u64;
        let ids = rows
            .iter()
            .filter_map(|row| row.get_opt_string("stable_id"))
            .collect();
        Ok((ids, total))
    }

    /// Fetch account-wide listing IDs and JMAP counters in one SQL snapshot.
    /// A count is performed only when the caller requests a total.
    pub async fn account_message_page_with_state(
        &self,
        account: &str,
        limit: i64,
        offset: i64,
        want_total: bool,
    ) -> Result<(Vec<String>, Option<u64>, crate::SessionStateCounters), StoreError> {
        static SQL: std::sync::OnceLock<[String; 2]> = std::sync::OnceLock::new();
        let sql = SQL.get_or_init(|| {
            let counters = crate::state_counters::session_states_sql();
            let statement = |state: &str, from: &str| format!(
                "WITH page AS ({ACCOUNT_PAGE}) SELECT family,type,state FROM (
                   SELECT 'page' AS family,p.stable_id AS type,{state} AS state,p.internaldate,p.uid
                   {from}
                   UNION ALL SELECT family,type,state,NULL,NULL FROM ({counters}) counters
                 ) result ORDER BY internaldate DESC NULLS LAST,uid DESC,type"
            );
            [
                statement("CAST(0 AS BIGINT)", "FROM page p"),
                statement("c.total", "FROM (SELECT COUNT(*) AS total FROM messages WHERE account_id=?1) c LEFT JOIN page p ON 1=1"),
            ]
        });
        let rows = q(&sql[usize::from(want_total)])
            .bind(account)
            .bind(limit.max(0))
            .bind(offset.max(0))
            .fetch_all(&self.backend)
            .await?;
        let (page, counters): (Vec<_>, Vec<_>) = rows
            .into_iter()
            .partition(|row| row.get_string("family") == "page");
        let total = if want_total {
            Some(
                page.first()
                    .ok_or(StoreError::Invalid("account page total missing"))?
                    .get_i64("state")
                    .max(0) as u64,
            )
        } else {
            None
        };
        let ids = page
            .iter()
            .filter_map(|row| row.get_opt_string("type"))
            .collect();
        Ok((
            ids,
            total,
            crate::state_counters::read_session_states(counters),
        ))
    }

    /// Anchor lookup uses the same total order and refuses foreign-account IDs.
    pub async fn message_position_in_account(
        &self,
        account: &str,
        stable_id: &str,
    ) -> Result<Option<u64>, StoreError> {
        let row = q("SELECT CASE WHEN a.internaldate IS NULL THEN (
                SELECT COUNT(*) FROM messages m WHERE m.account_id=?1
                AND (m.internaldate IS NOT NULL OR m.uid>a.uid OR (m.uid=a.uid AND m.stable_id<a.stable_id))
            ) ELSE (
                SELECT COUNT(*) FROM messages m WHERE m.account_id=?1 AND m.internaldate IS NOT NULL
                AND (m.internaldate>a.internaldate OR (m.internaldate=a.internaldate
                    AND (m.uid>a.uid OR (m.uid=a.uid AND m.stable_id<a.stable_id))))
            ) END AS position
            FROM messages a WHERE a.account_id=?1 AND a.stable_id=?2")
            .bind(account).bind(stable_id).fetch_optional(&self.backend).await?;
        Ok(row.map(|row| row.get_i64("position").max(0) as u64))
    }
}
