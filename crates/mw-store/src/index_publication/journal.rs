//! Crash-replay journal for search-index publication (migration 0116).
//!
//! In journal mode, triggers on the source tables append rows inside the
//! source transaction. When a move or delete cannot reserve publication, its
//! authoritative transaction also records repair work on either backend.
//!
//! A row is a "reconcile this key to current source" hint, not a delta. `mode` is
//! advisory; a replayer must reconcile every row against current SQL source.
//!
//! SQLite acknowledgement protocol:
//! 1. call [`Store::index_journal_max_seq`] and keep the value as `upto`;
//! 2. only then read the source and publish;
//! 3. after the index commit, call [`Store::index_journal_complete`] with `upto`.
//!
//! SQLite has one writer, so seq order is commit order: any change committed after
//! step 1 gets a seq above `upto` and survives step 3. PostgreSQL identity values
//! are assigned at INSERT time. PostgreSQL acknowledges only exact rows visible
//! before the source read, so later commits with lower IDs survive.
use crate::{
    Store, StoreError,
    backend::{Dialect, q},
};
use sqlx::{ConnectOptions, Row};
use std::{
    sync::atomic::{AtomicBool, AtomicU64, Ordering},
    time::{Duration, Instant, SystemTime, UNIX_EPOCH},
};

/// Upper bound on rows per page and keys per acknowledgement call. Callers with
/// more keys split the work; a partly acknowledged group only leaves rows to replay.
pub const MAX_INDEX_JOURNAL_BATCH: usize = 4096;
const MAX_KEY_BYTES: usize = 1024;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum IndexJournalMode {
    /// Only metadata columns (flags, mailbox, size, date, pin, follow-up) changed.
    Metadata,
    /// Content, owner or key may have changed, or the row was inserted.
    Reconcile,
    /// The source row was deleted or moved to another key.
    Delete,
}
impl IndexJournalMode {
    fn parse(value: &str) -> Result<Self, StoreError> {
        match value {
            "metadata" => Ok(Self::Metadata),
            "reconcile" => Ok(Self::Reconcile),
            "delete" => Ok(Self::Delete),
            _ => Err(StoreError::Corrupt(
                "index journal mode is unknown".to_owned(),
            )),
        }
    }
}

#[derive(Clone, PartialEq, Eq)]
pub struct IndexJournalEntry {
    pub seq: i64,
    pub account_id: String,
    pub stable_id: String,
    pub mode: IndexJournalMode,
}
impl std::fmt::Debug for IndexJournalEntry {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("IndexJournalEntry")
            .field("seq", &self.seq)
            .field("mode", &self.mode)
            .finish_non_exhaustive()
    }
}

fn invalid(message: &'static str) -> StoreError {
    StoreError::Invalid(message)
}

const LEASE_TIMEOUT: Duration = Duration::from_secs(2);
const LEASE_FRESHNESS_MS: u64 = 1_000;
const PG_JOURNAL_LOCK_KEY: &str =
    "hashtextextended(to_regclass('index_publication_journal_control')::oid::text,719313)";

/// One direct database session holds this engine's publication lock. An
/// exclusive owner controls capture, because publishing into one engine's local
/// index cannot acknowledge rows for another engine's index.
pub struct PgIndexJournalLease {
    connection: tokio::sync::Mutex<sqlx::PgConnection>,
    pid: i32,
    token: String,
    exclusive: bool,
    started: Instant,
    last_verified: AtomicU64,
    last_verified_wall: AtomicU64,
    lost: AtomicBool,
}

async fn journal_io<T>(
    work: impl std::future::Future<Output = Result<T, sqlx::Error>>,
) -> Result<T, StoreError> {
    tokio::time::timeout(LEASE_TIMEOUT, work)
        .await
        .map_err(|_| invalid("index publication owner session timed out"))?
        .map_err(StoreError::from)
}

impl PgIndexJournalLease {
    pub fn exclusive(&self) -> bool {
        self.exclusive
    }

    fn now_ms(&self) -> u64 {
        self.started.elapsed().as_millis() as u64 + 1
    }

    pub fn recently_verified(&self) -> bool {
        let last = self.last_verified.load(Ordering::Acquire);
        // The monotonic clock can pause during host suspension. Recheck the
        // session after such a pause even if little monotonic time has passed.
        let wall_recent = wall_ms()
            .and_then(|now| now.checked_sub(self.last_verified_wall.load(Ordering::Relaxed)))
            .is_some_and(|age| age < LEASE_FRESHNESS_MS);
        !self.lost.load(Ordering::Acquire)
            && last != 0
            && self.now_ms().saturating_sub(last) < LEASE_FRESHNESS_MS
            && wall_recent
    }

    /// Validate the lifetime of the dedicated session. Pooler reassignment or
    /// loss of the PostgreSQL session makes this holder permanently unusable.
    pub async fn verify(&self) -> Result<(), StoreError> {
        if self.recently_verified() {
            return Ok(());
        }
        let mut connection = self.connection.lock().await;
        if self.recently_verified() {
            return Ok(());
        }
        self.verify_session(&mut connection).await
    }

    async fn verify_session(&self, connection: &mut sqlx::PgConnection) -> Result<(), StoreError> {
        if self.lost.load(Ordering::Acquire) {
            return Err(invalid(
                "index publication owner lost its PostgreSQL session",
            ));
        }
        let started = self.now_ms();
        let started_wall = wall_ms().unwrap_or_default();
        let matches: Result<bool, _> = journal_io(
            sqlx::query_scalar(
                "SELECT NOT pg_is_in_recovery() AND pg_backend_pid()=$1
             AND current_setting('mw.index_journal_owner',true) IS NOT DISTINCT FROM $2",
            )
            .bind(self.pid)
            .bind(&self.token)
            .fetch_one(connection),
        )
        .await;
        match matches {
            Ok(true) => {
                self.last_verified_wall
                    .store(started_wall, Ordering::Relaxed);
                self.last_verified.store(started, Ordering::Release);
                Ok(())
            }
            other => {
                self.lost.store(true, Ordering::Release);
                Err(other.err().unwrap_or_else(|| {
                    invalid("index publication owner lost its PostgreSQL session")
                }))
            }
        }
    }

    /// Acknowledge on the lock-holding session, so losing ownership cannot
    /// delete a successor's rows using an unrelated pooled connection.
    pub async fn complete_rows(&self, ids: &[i64]) -> Result<u64, StoreError> {
        if ids.is_empty() {
            return Ok(0);
        }
        let payload = encode_acknowledgement_rows(ids)?;
        let mut connection = self.connection.lock().await;
        self.verify_session(&mut connection).await?;
        let result = journal_io(
            sqlx::query(
                "DELETE FROM index_publication_journal WHERE pg_backend_pid()=$2
             AND current_setting('mw.index_journal_owner',true) IS NOT DISTINCT FROM $3
             AND seq IN (SELECT value::bigint FROM json_array_elements_text($1::json))",
            )
            .bind(payload)
            .bind(self.pid)
            .bind(&self.token)
            .execute(&mut *connection),
        )
        .await?;
        Ok(result.rows_affected())
    }

    pub async fn set_capture(&self, enabled: bool) -> Result<(), StoreError> {
        if !self.exclusive {
            return Err(invalid(
                "index publication capture requires an exclusive PostgreSQL owner",
            ));
        }
        let mut connection = self.connection.lock().await;
        self.verify_session(&mut connection).await?;
        let result = journal_io(
            sqlx::query(
                "INSERT INTO index_publication_journal_control(id,enabled)
             SELECT 1,$1 WHERE pg_backend_pid()=$2
             AND current_setting('mw.index_journal_owner',true) IS NOT DISTINCT FROM $3
             ON CONFLICT(id) DO UPDATE SET enabled=excluded.enabled",
            )
            .bind(i64::from(enabled))
            .bind(self.pid)
            .bind(&self.token)
            .execute(&mut *connection),
        )
        .await?;
        if result.rows_affected() != 1 {
            return Err(invalid(
                "index publication owner lost its PostgreSQL session",
            ));
        }
        Ok(())
    }
}

fn wall_ms() -> Option<u64> {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .ok()?
        .as_millis()
        .try_into()
        .ok()
}

fn encode_acknowledgement_rows(ids: &[i64]) -> Result<String, StoreError> {
    if ids.len() > MAX_INDEX_JOURNAL_BATCH || ids.iter().any(|id| *id <= 0) {
        return Err(invalid("invalid index journal acknowledgement IDs"));
    }
    serde_json::to_string(ids).map_err(|_| invalid("invalid index journal acknowledgement IDs"))
}

impl Store {
    pub async fn claim_pg_index_journal(
        &self,
        exclusive: bool,
    ) -> Result<PgIndexJournalLease, StoreError> {
        let crate::backend::Backend::Postgres(pool) = &self.backend else {
            return Err(invalid("index publication owner requires PostgreSQL"));
        };
        let options = (*pool.connect_options())
            .clone()
            .application_name("mailwoman-index-publication");
        let mut connection = journal_io(options.connect()).await?;
        let token = uuid::Uuid::new_v4().simple().to_string();
        let fn_name = if exclusive {
            "pg_try_advisory_lock"
        } else {
            "pg_try_advisory_lock_shared"
        };
        let claimed = journal_io(
            sqlx::query(&format!(
                "SELECT pg_backend_pid() AS pid, NOT pg_is_in_recovery() AS on_primary,
             {fn_name}({PG_JOURNAL_LOCK_KEY}) AS held,
             set_config('mw.index_journal_owner',$1,false)"
            ))
            .bind(&token)
            .fetch_one(&mut connection),
        )
        .await?;
        if !claimed.try_get::<bool, _>("on_primary")? {
            return Err(invalid(
                "index publication owner requires the PostgreSQL primary",
            ));
        }
        if !claimed.try_get::<bool, _>("held")? {
            return Err(invalid(
                "PostgreSQL index publication owner conflicts with another engine",
            ));
        }
        let lease = PgIndexJournalLease {
            connection: tokio::sync::Mutex::new(connection),
            pid: claimed.try_get("pid")?,
            token,
            exclusive,
            started: Instant::now(),
            last_verified: AtomicU64::new(0),
            last_verified_wall: AtomicU64::new(0),
            lost: AtomicBool::new(false),
        };
        // A previous engine whose connection died may still be using its last
        // checked proof. Wait for that proof to expire before changing capture.
        if exclusive {
            tokio::time::sleep(Duration::from_millis(LEASE_FRESHNESS_MS)).await;
        }
        lease.verify().await?;
        Ok(lease)
    }
    /// Turn trigger capture on or off. Durable and shared by every process on this
    /// database. Turning it off does not delete rows; replay them first.
    pub async fn set_index_journal_enabled(&self, enabled: bool) -> Result<(), StoreError> {
        if self.backend.dialect() == Dialect::Postgres {
            return Err(invalid(
                "PostgreSQL index publication capture requires an exclusive owner",
            ));
        }
        q("INSERT INTO index_publication_journal_control(id,enabled) VALUES(1,?1) ON CONFLICT(id) DO UPDATE SET enabled=excluded.enabled")
            .bind(i64::from(enabled))
            .execute(&self.backend)
            .await?;
        Ok(())
    }

    /// Whether triggers currently append. An absent control row means disabled.
    pub async fn index_journal_enabled(&self) -> Result<bool, StoreError> {
        let enabled = q("SELECT CAST(COALESCE(MAX(enabled),0) AS BIGINT) AS n FROM index_publication_journal_control WHERE id=1")
            .fetch_scalar_i64(&self.backend)
            .await?;
        Ok(enabled == 1)
    }

    /// Highest committed seq, or 0 when the journal is empty. Capture this BEFORE
    /// reading the source that an acknowledgement will cover.
    pub async fn index_journal_max_seq(&self) -> Result<i64, StoreError> {
        Ok(
            q("SELECT CAST(COALESCE(MAX(seq),0) AS BIGINT) AS n FROM index_publication_journal")
                .fetch_scalar_i64(&self.backend)
                .await?,
        )
    }

    /// Rows with `seq > after_seq` in seq order, at most `limit`
    /// (1..=[`MAX_INDEX_JOURNAL_BATCH`]). Page with the last returned seq.
    pub async fn index_journal_page(
        &self,
        after_seq: i64,
        limit: usize,
    ) -> Result<Vec<IndexJournalEntry>, StoreError> {
        if limit == 0 || limit > MAX_INDEX_JOURNAL_BATCH {
            return Err(invalid("index journal page limit out of range"));
        }
        let rows = q("SELECT seq,account_id,stable_id,mode FROM index_publication_journal WHERE seq>?1 ORDER BY seq LIMIT ?2")
            .bind(after_seq)
            .bind(limit as i64)
            .fetch_all(&self.backend)
            .await?;
        rows.iter()
            .map(|row| {
                Ok(IndexJournalEntry {
                    seq: row.get_i64("seq"),
                    account_id: row.get_string("account_id"),
                    stable_id: row.get_string("stable_id"),
                    mode: IndexJournalMode::parse(&row.get_string("mode"))?,
                })
            })
            .collect()
    }

    /// Acknowledge published keys: for each `(account_id, stable_id, upto_seq)`,
    /// delete that key's rows with `seq <= upto_seq`. Newer rows for the same key
    /// stay. One statement, so all keys are acknowledged atomically. Returns the
    /// number of rows deleted.
    pub async fn index_journal_complete(
        &self,
        acknowledged: &[(&str, &str, i64)],
    ) -> Result<u64, StoreError> {
        if acknowledged.is_empty() {
            return Ok(0);
        }
        if acknowledged.len() > MAX_INDEX_JOURNAL_BATCH {
            return Err(invalid("index journal acknowledgement batch too large"));
        }
        if acknowledged.iter().any(|(account, id, _)| {
            account.is_empty()
                || id.is_empty()
                || account.len() > MAX_KEY_BYTES
                || id.len() > MAX_KEY_BYTES
        }) {
            return Err(invalid("index journal acknowledgement key out of range"));
        }
        let payload = serde_json::to_string(
            &acknowledged
                .iter()
                .map(|(account, id, upto)| serde_json::json!([account, id, upto]))
                .collect::<Vec<_>>(),
        )
        .map_err(|_| {
            StoreError::Corrupt("index journal acknowledgement encoding failed".to_owned())
        })?;
        let sql = match self.backend.dialect() {
            Dialect::Sqlite => {
                "DELETE FROM index_publication_journal WHERE seq IN (SELECT j.seq FROM json_each(?1) e JOIN index_publication_journal j ON j.account_id=json_extract(e.value,'$[0]') AND j.stable_id=json_extract(e.value,'$[1]') AND j.seq<=json_extract(e.value,'$[2]'))"
            }
            Dialect::Postgres => {
                "DELETE FROM index_publication_journal WHERE seq IN (SELECT j.seq FROM json_array_elements(?1::json) e JOIN index_publication_journal j ON j.account_id=(e->>0) AND j.stable_id=(e->>1) AND j.seq<=(e->>2)::bigint)"
            }
        };
        Ok(q(sql).bind(payload).execute(&self.backend).await?)
    }

    /// Oldest visible rows for these keys, bounded independently of backlog.
    /// Capture before observing their source. A later commit may have a lower
    /// sequence, so only these exact rows may be acknowledged on PostgreSQL.
    pub async fn index_journal_key_rows(
        &self,
        keys: &[(&str, &str)],
    ) -> Result<Vec<i64>, StoreError> {
        if keys.is_empty() {
            return Ok(Vec::new());
        }
        if keys.len() > MAX_INDEX_JOURNAL_BATCH {
            return Err(invalid("too many journal keys"));
        }
        let payload = serde_json::to_string(keys).map_err(|_| invalid("invalid journal keys"))?;
        let rows = q("SELECT j.seq FROM json_array_elements(?1::json) e
            JOIN index_publication_journal j ON j.account_id=(e->>0) AND j.stable_id=(e->>1)
            ORDER BY j.seq LIMIT ?2")
        .bind(payload)
        .bind(MAX_INDEX_JOURNAL_BATCH as i64)
        .fetch_all(&self.backend)
        .await?;
        Ok(rows.into_iter().map(|row| row.get_i64("seq")).collect())
    }

    /// Acknowledge deferred repair rows from regular PostgreSQL commit mode.
    /// A transaction-scoped shared lock excludes an exclusive journal publisher.
    pub async fn index_journal_complete_rows(&self, ids: &[i64]) -> Result<u64, StoreError> {
        if ids.is_empty() {
            return Ok(0);
        }
        let payload = encode_acknowledgement_rows(ids)?;
        let crate::backend::Backend::Postgres(pool) = &self.backend else {
            return Err(invalid(
                "exact index journal acknowledgement requires PostgreSQL",
            ));
        };
        let mut tx = pool.begin().await?;
        // Read capture state in a separate statement, after acquiring the lock,
        // so the read can see an owner that changed capture and then exited.
        let permit: bool = sqlx::query_scalar(&format!(
            "SELECT pg_try_advisory_xact_lock_shared({PG_JOURNAL_LOCK_KEY})"
        ))
        .fetch_one(&mut *tx)
        .await?;
        let deleted = if permit {
            sqlx::query("DELETE FROM index_publication_journal
                WHERE NOT EXISTS (SELECT 1 FROM index_publication_journal_control WHERE id=1 AND enabled=1)
                AND seq IN (SELECT value::bigint FROM json_array_elements_text($1::json))")
                .bind(payload)
                .execute(&mut *tx)
                .await?
                .rows_affected()
        } else {
            0
        };
        tx.commit().await?;
        Ok(deleted)
    }

    /// Delete every row with `seq <= upto_seq`, for a full rebuild that captured
    /// `upto_seq` before its source scan and then committed.
    pub async fn index_journal_complete_all(&self, upto_seq: i64) -> Result<u64, StoreError> {
        Ok(q("DELETE FROM index_publication_journal WHERE seq<=?1")
            .bind(upto_seq)
            .execute(&self.backend)
            .await?)
    }

    /// Remove all rows of an account. Account erasure calls this after the
    /// authoritative deletion, so replay cannot recreate erased index entries.
    pub async fn index_journal_purge_account(&self, account_id: &str) -> Result<u64, StoreError> {
        Ok(
            q("DELETE FROM index_publication_journal WHERE account_id=?1")
                .bind(account_id)
                .execute(&self.backend)
                .await?,
        )
    }

    /// Number of rows waiting for replay or acknowledgement.
    pub async fn index_journal_len(&self) -> Result<u64, StoreError> {
        let n = q("SELECT CAST(COUNT(*) AS BIGINT) AS n FROM index_publication_journal")
            .fetch_scalar_i64(&self.backend)
            .await?;
        u64::try_from(n)
            .map_err(|_| StoreError::Corrupt("index journal length negative".to_owned()))
    }
}

#[cfg(test)]
#[path = "journal_tests.rs"]
mod tests;
