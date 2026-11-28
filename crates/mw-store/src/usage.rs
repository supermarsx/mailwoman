//! Per-person usage counters for enforced limits (`usage_counter`, migration 0033).
//!
//! One row per address, metric and period. The `day` column holds the period
//! number in the metric's own unit: a metric whose name ends in `.hour` counts
//! clock hours since the Unix epoch, every other metric counts UTC days.
//!
//! [`Store::usage_reserve`] is one conditional upsert, so two server instances
//! (or two `Store` handles) sharing one database can never admit more than the
//! limit together: the row is only changed when the new total stays within it.
//! A caller that reserves and then fails gives the amount back with
//! [`Store::usage_release`].
use crate::{Store, StoreError, q};

/// EmailSubmission/set creates, per clock hour (`limit.send_per_hour`).
pub const SEND_HOUR: &str = "send.hour";
/// EmailSubmission/set creates, per UTC day (`limit.send_per_day`).
pub const SEND_DAY: &str = "send.day";
/// Assistant calls, per UTC day (`limit.ai_calls_per_day`).
pub const ASSIST_CALLS: &str = "assist.calls";

/// Whether `metric` is counted per clock hour (its name ends in `.hour`).
pub fn is_hourly(metric: &str) -> bool {
    metric.ends_with(".hour")
}

/// The period number of `metric` at `now_unix` seconds: the epoch hour for an
/// hourly metric, else the UTC day.
pub fn period_of(metric: &str, now_unix: i64) -> i64 {
    (now_unix - if metric.ends_with(".week") { 345600 } else { 0 }).div_euclid(
        if metric.ends_with(".minute") {
            60
        } else if metric.ends_with(".fivehour") {
            18000
        } else if metric.ends_with(".week") {
            604800
        } else if is_hourly(metric) {
            3600
        } else {
            86400
        },
    )
}

fn valid(address: &str, metric: &str) -> Result<(), StoreError> {
    if address.is_empty() || address.len() > 512 || metric.is_empty() || metric.len() > 64 {
        return Err(StoreError::Invalid(
            "usage counter address or metric out of bounds",
        ));
    }
    Ok(())
}

fn batch_sql(count: usize) -> &'static str {
    static SQL: std::sync::OnceLock<Vec<String>> = std::sync::OnceLock::new();
    &SQL.get_or_init(||(1..=100).map(|count| {
        let values=(0..count).map(|index|{let p=index*4;format!("(?{},'',?{},?{},?{})",p+1,p+2,p+3,p+4)}).collect::<Vec<_>>().join(",");
        format!("INSERT INTO usage_counter(address,domain,metric,day,value) VALUES {values} ON CONFLICT(address,metric,day) DO UPDATE SET value=CASE WHEN usage_counter.value>9223372036854775807-excluded.value THEN NULL ELSE usage_counter.value+excluded.value END")
    }).collect())[count-1]
}

impl Store {
    /// A single atomic operational-metrics update. Callers bind all values;
    /// observations cannot leave half an outcome behind on request cancellation.
    pub async fn usage_increment_batch(
        &self,
        rows: &[(String, String, i64, i64)],
    ) -> Result<(), StoreError> {
        if rows.is_empty() {
            return Ok(());
        }
        if rows.len() > 100 {
            return Err(StoreError::Invalid("usage batch too large"));
        }
        for (address, metric, _, amount) in rows {
            valid(address, metric)?;
            if *amount <= 0 {
                return Err(StoreError::Invalid("usage increments must be positive"));
            }
        }
        let mut query = q(batch_sql(rows.len()));
        for (address, metric, period, amount) in rows {
            query = query.bind(address).bind(metric).bind(*period).bind(*amount);
        }
        query.execute(&self.backend).await?;
        Ok(())
    }
    /// Bounded operational aggregates, without request or message content.
    pub async fn usage_top_prefix(
        &self,
        prefix: &str,
        metric: &str,
        start: i64,
        end: i64,
        limit: i64,
    ) -> Result<Vec<(String, i64)>, StoreError> {
        valid(prefix, metric)?;
        if prefix.contains(&['%', '_', '\\'][..]) || !(1..=100).contains(&limit) {
            return Err(StoreError::Invalid("invalid usage prefix or limit"));
        }
        let rows=q("SELECT address,value FROM usage_counter WHERE address LIKE ?1 AND metric=?2 AND day>=?3 AND day<=?4")
            .bind(format!("{prefix}%")).bind(metric).bind(start).bind(end).fetch_all(&self.backend).await?;
        let mut totals = std::collections::HashMap::<String, i64>::new();
        for row in rows {
            let value = totals.entry(row.get_string("address")).or_default();
            *value = value.saturating_add(row.get_i64("value"));
        }
        let mut totals: Vec<_> = totals.into_iter().collect();
        totals.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
        totals.truncate(limit as usize);
        Ok(totals)
    }
    /// Saturating telemetry aggregate. Quota admission must continue using the
    /// atomic reserve API; operational totals may exceed a signed SQL integer.
    pub async fn usage_sum_saturating(
        &self,
        address: &str,
        metric: &str,
        from: i64,
        to: i64,
    ) -> Result<i64, StoreError> {
        valid(address, metric)?;
        if to < from {
            return Ok(0);
        }
        let rows=q("SELECT value FROM usage_counter WHERE address=?1 AND metric=?2 AND day>=?3 AND day<=?4")
            .bind(address).bind(metric).bind(from).bind(to).fetch_all(&self.backend).await?;
        Ok(rows
            .into_iter()
            .fold(0i64, |sum, row| sum.saturating_add(row.get_i64("value"))))
    }
    /// Add `amount` to the counter of `address`/`metric`/`period` if the new
    /// total stays within `limit`. Returns `Some(new_total)` when reserved and
    /// `None` when the reservation would exceed `limit` (nothing is changed).
    /// `limit <= 0` means no limit: the amount is always added.
    ///
    /// One statement: an `INSERT ... ON CONFLICT DO UPDATE ... WHERE` whose
    /// `RETURNING` yields no row when the condition refuses the update.
    pub async fn usage_reserve(
        &self,
        address: &str,
        domain: &str,
        metric: &str,
        period: i64,
        amount: i64,
        limit: i64,
    ) -> Result<Option<i64>, StoreError> {
        valid(address, metric)?;
        if amount <= 0 {
            return Err(StoreError::Invalid("usage reservation must be positive"));
        }
        let limit = if limit <= 0 { i64::MAX } else { limit };
        if amount > limit {
            return Ok(None);
        }
        let row = q("INSERT INTO usage_counter(address,domain,metric,day,value) VALUES(?1,?2,?3,?4,?5) \
             ON CONFLICT(address,metric,day) DO UPDATE SET value=usage_counter.value+excluded.value \
             WHERE usage_counter.value<=?6-excluded.value RETURNING value")
            .bind(address)
            .bind(domain)
            .bind(metric)
            .bind(period)
            .bind(amount)
            .bind(limit)
            .fetch_optional(&self.backend)
            .await?;
        Ok(row.map(|row| row.get_i64_idx(0)))
    }

    /// Give back `amount` reserved with [`Store::usage_reserve`]. The counter
    /// never goes below zero. Returns whether a row was changed.
    pub async fn usage_release(
        &self,
        address: &str,
        metric: &str,
        period: i64,
        amount: i64,
    ) -> Result<bool, StoreError> {
        valid(address, metric)?;
        if amount <= 0 {
            return Ok(false);
        }
        let changed = q(
            "UPDATE usage_counter SET value=CASE WHEN value>?4 THEN value-?4 ELSE 0 END \
             WHERE address=?1 AND metric=?2 AND day=?3",
        )
        .bind(address)
        .bind(metric)
        .bind(period)
        .bind(amount)
        .execute(&self.backend)
        .await?;
        Ok(changed > 0)
    }

    /// Sum of the counter of `address`/`metric` over periods `from..=to`.
    pub async fn usage_sum(
        &self,
        address: &str,
        metric: &str,
        from: i64,
        to: i64,
    ) -> Result<i64, StoreError> {
        valid(address, metric)?;
        if to < from {
            return Ok(0);
        }
        Ok(q(
            "SELECT CAST(COALESCE(SUM(value),0) AS BIGINT) FROM usage_counter \
             WHERE address=?1 AND metric=?2 AND day>=?3 AND day<=?4",
        )
        .bind(address)
        .bind(metric)
        .bind(from)
        .bind(to)
        .fetch_scalar_i64(&self.backend)
        .await?)
    }

    /// Delete counter rows whose period ended before `cutoff_unix` seconds:
    /// hourly metrics by epoch hour, every other metric by UTC day. Returns
    /// the number of rows deleted (`usage.retentionDays`).
    pub async fn usage_prune(&self, cutoff_unix: i64) -> Result<u64, StoreError> {
        let hour = cutoff_unix.div_euclid(3600);
        let day = cutoff_unix.div_euclid(86_400);
        Ok(q("DELETE FROM usage_counter WHERE \
             (metric LIKE '%.hour' AND day<?1) OR (metric LIKE '%.minute' AND day<?3) OR (metric LIKE '%.fivehour' AND day<?4) OR (metric LIKE '%.week' AND day<?5) OR (metric NOT LIKE '%.hour' AND metric NOT LIKE '%.minute' AND metric NOT LIKE '%.fivehour' AND metric NOT LIKE '%.week' AND day<?2)")
            .bind(hour)
            .bind(day)
            .bind(cutoff_unix.div_euclid(60))
            .bind(cutoff_unix.div_euclid(18000))
            .bind((cutoff_unix-345600).div_euclid(604800))
            .execute(&self.backend)
            .await?)
    }

    /// Bytes this server holds for `account_id` (`limit.storage_bytes`, engine
    /// mode): the sizes of its cached messages plus its uploaded blobs.
    pub async fn usage_storage_bytes(&self, account_id: &str) -> Result<i64, StoreError> {
        Ok(q(
            "SELECT CAST(COALESCE((SELECT SUM(size) FROM messages WHERE account_id=?1),0) \
             + COALESCE((SELECT SUM(size) FROM uploaded_blobs WHERE account_id=?1),0) AS BIGINT)",
        )
        .bind(account_id)
        .fetch_scalar_i64(&self.backend)
        .await?)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::ServerKey;

    async fn exercise(a: &Store, b: &Store, address: &str) {
        let period = period_of(SEND_HOUR, 1_700_000_000);
        assert_eq!(period, 1_700_000_000 / 3600);
        assert_eq!(period_of(SEND_DAY, 1_700_000_000), 1_700_000_000 / 86_400);
        // Two handles share one counter; the third of a limit of 2 is refused.
        assert_eq!(
            a.usage_reserve(address, "example.org", SEND_HOUR, period, 1, 2)
                .await
                .unwrap(),
            Some(1)
        );
        assert_eq!(
            b.usage_reserve(address, "example.org", SEND_HOUR, period, 1, 2)
                .await
                .unwrap(),
            Some(2)
        );
        assert_eq!(
            a.usage_reserve(address, "example.org", SEND_HOUR, period, 1, 2)
                .await
                .unwrap(),
            None
        );
        assert_eq!(
            b.usage_sum(address, SEND_HOUR, period, period)
                .await
                .unwrap(),
            2
        );
        // A refused reservation changed nothing; a release makes room again.
        assert!(
            a.usage_release(address, SEND_HOUR, period, 1)
                .await
                .unwrap()
        );
        assert_eq!(
            b.usage_reserve(address, "example.org", SEND_HOUR, period, 1, 2)
                .await
                .unwrap(),
            Some(2)
        );
        // An amount over the limit on a fresh row is refused, not inserted.
        assert_eq!(
            a.usage_reserve(address, "example.org", SEND_DAY, 5, 3, 2)
                .await
                .unwrap(),
            None
        );
        assert_eq!(a.usage_sum(address, SEND_DAY, 0, 10).await.unwrap(), 0);
        // No limit.
        assert_eq!(
            a.usage_reserve(address, "example.org", SEND_DAY, 5, 3, 0)
                .await
                .unwrap(),
            Some(3)
        );
        // Release never goes below zero.
        a.usage_release(address, SEND_DAY, 5, 10).await.unwrap();
        assert_eq!(a.usage_sum(address, SEND_DAY, 5, 5).await.unwrap(), 0);
        // Prune uses each metric's own unit: a day cutoff after the hour row's
        // day deletes it, a day row at the cutoff day is kept.
        a.usage_reserve(
            address,
            "example.org",
            SEND_DAY,
            period_of(SEND_DAY, 1_700_000_000),
            1,
            0,
        )
        .await
        .unwrap();
        let cutoff = (period_of(SEND_DAY, 1_700_000_000)) * 86_400;
        a.usage_prune(cutoff).await.unwrap();
        assert_eq!(
            a.usage_sum(address, SEND_HOUR, period, period)
                .await
                .unwrap(),
            2
        );
        assert_eq!(a.usage_sum(address, SEND_DAY, 5, 5).await.unwrap(), 0);
        assert_eq!(
            a.usage_sum(address, SEND_DAY, 0, i64::MAX).await.unwrap(),
            1
        );
        a.usage_prune(cutoff + 86_400).await.unwrap();
        assert_eq!(
            a.usage_sum(address, SEND_HOUR, 0, i64::MAX).await.unwrap(),
            0
        );
        assert_eq!(
            a.usage_sum(address, SEND_DAY, 0, i64::MAX).await.unwrap(),
            0
        );
        assert!(a.usage_reserve("", "x", SEND_DAY, 1, 1, 0).await.is_err());
        assert_eq!(a.usage_storage_bytes("no-such-account").await.unwrap(), 0);
    }

    #[tokio::test]
    async fn sqlite_reserve_release_sum_prune() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("usage.db");
        let dsn = path.to_str().unwrap();
        let key = ServerKey::generate();
        let a = Store::open(dsn, key.clone()).await.unwrap();
        let b = Store::open(dsn, key).await.unwrap();
        exercise(&a, &b, "a@example.org").await;
    }

    #[tokio::test]
    async fn postgres_reserve_release_sum_prune() {
        let Ok(url) = std::env::var("MW_TEST_PG") else {
            eprintln!("SKIP: MW_TEST_PG absent");
            return;
        };
        let key = ServerKey::generate();
        let a = Store::open(&url, key.clone()).await.unwrap();
        let b = Store::open(&url, key).await.unwrap();
        let address = format!("usage-{}@example.org", uuid::Uuid::new_v4());
        exercise(&a, &b, &address).await;
        q("DELETE FROM usage_counter WHERE address=?1")
            .bind(address.as_str())
            .execute(&a.backend)
            .await
            .unwrap();
    }

    #[test]
    fn assistant_periods_cross_exact_utc_boundaries() {
        for (metric, unit, origin) in [
            ("assist.requests.minute", 60, 0),
            ("assist.tokens.fivehour", 18000, 0),
            ("assist.tokens.week", 604800, 345600),
        ] {
            assert_eq!(period_of(metric, origin - 1), -1);
            assert_eq!(period_of(metric, origin), 0);
            assert_eq!(period_of(metric, origin + unit - 1), 0);
            assert_eq!(period_of(metric, origin + unit), 1);
        }
    }

    #[tokio::test]
    async fn pruning_respects_each_assistant_period_unit() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let cutoff = 1_800_000_000;
        for metric in [
            "assist.requests.minute",
            "assist.tokens.fivehour",
            "assist.tokens.week",
        ] {
            let current = period_of(metric, cutoff);
            for period in [current - 1, current] {
                store
                    .usage_reserve("retention", "", metric, period, 1, 0)
                    .await
                    .unwrap();
            }
        }
        assert_eq!(store.usage_prune(cutoff).await.unwrap(), 3);
        for metric in [
            "assist.requests.minute",
            "assist.tokens.fivehour",
            "assist.tokens.week",
        ] {
            let current = period_of(metric, cutoff);
            assert_eq!(
                store
                    .usage_sum("retention", metric, current - 1, current - 1)
                    .await
                    .unwrap(),
                0
            );
            assert_eq!(
                store
                    .usage_sum("retention", metric, current, current)
                    .await
                    .unwrap(),
                1
            );
        }
    }

    #[tokio::test]
    async fn concurrent_reservations_and_max_integer_refuse_without_wrapping() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let mut tasks = tokio::task::JoinSet::new();
        for _ in 0..32 {
            let store = store.clone();
            tasks.spawn(async move {
                store
                    .usage_reserve("concurrent", "", "assist.requests.minute", 1, 1, 7)
                    .await
                    .unwrap()
                    .is_some()
            });
        }
        let mut admitted = 0;
        while let Some(result) = tasks.join_next().await {
            admitted += usize::from(result.unwrap());
        }
        assert_eq!(admitted, 7);
        assert_eq!(
            store
                .usage_sum("concurrent", "assist.requests.minute", 1, 1)
                .await
                .unwrap(),
            7
        );
        assert_eq!(
            store
                .usage_reserve("max", "", "metric", 1, i64::MAX, 0)
                .await
                .unwrap(),
            Some(i64::MAX)
        );
        assert_eq!(
            store
                .usage_reserve("max", "", "metric", 1, 1, 0)
                .await
                .unwrap(),
            None
        );
        assert_eq!(
            store.usage_sum("max", "metric", 1, 1).await.unwrap(),
            i64::MAX
        );
    }

    #[tokio::test]
    async fn metric_batch_overflow_rolls_back_every_row_and_aggregates_saturate() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        store
            .usage_increment_batch(&[("obs:one".into(), "metric".into(), 1, i64::MAX)])
            .await
            .unwrap();
        assert!(
            store
                .usage_increment_batch(&[
                    ("obs:other".into(), "metric".into(), 1, 1),
                    ("obs:one".into(), "metric".into(), 1, 1)
                ])
                .await
                .is_err()
        );
        assert_eq!(
            store.usage_sum("obs:other", "metric", 1, 1).await.unwrap(),
            0
        );
        assert_eq!(
            store.usage_sum("obs:one", "metric", 1, 1).await.unwrap(),
            i64::MAX
        );
        store
            .usage_increment_batch(&[("obs:one".into(), "metric".into(), 2, 1)])
            .await
            .unwrap();
        assert_eq!(
            store
                .usage_sum_saturating("obs:one", "metric", 1, 2)
                .await
                .unwrap(),
            i64::MAX
        );
        assert_eq!(
            store
                .usage_top_prefix("obs:", "metric", 1, 2, 10)
                .await
                .unwrap(),
            vec![("obs:one".into(), i64::MAX)]
        );
        assert!(
            store
                .usage_top_prefix("obs_%", "metric", 1, 2, 10)
                .await
                .is_err()
        );
    }
}
