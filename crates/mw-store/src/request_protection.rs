//! Atomic, bounded request budgets and adaptive history shared by all replicas.
use crate::{
    Store, StoreError,
    backend::{Tx, q},
    request_protection_model::{Action, Decision, Mode, Policy, Reason, Signal, Snapshot, State},
};
use serde::Serialize;
pub const SUBJECT_CAPACITY: i64 = 20_000;
pub const EVENT_CAPACITY: i64 = 10_000;
pub const EVENT_RETENTION_SECS: i64 = 30 * 86400;
const MAX_STATE_BYTES: usize = 32 * 1024;

#[derive(Clone, Debug)]
pub struct ProtectionOutcome {
    pub subject_key: String,
    pub decision: Decision,
    pub snapshot: Snapshot,
    pub revision: String,
}

/// Display metadata from the server's trusted transport/source lookup only.
#[derive(Clone, Copy, Debug, Default)]
pub struct ProtectionSource<'a> {
    pub country: Option<&'a str>,
    pub ip: Option<&'a str>,
}

/// One trusted transport observation. Input order is the transaction order.
#[derive(Clone, Copy)]
pub struct ProtectionObservation<'a> {
    pub kind: &'a str,
    pub value: &'a str,
    pub policy: &'a Policy,
    pub now: i64,
    pub signal: Option<Signal>,
    pub source: ProtectionSource<'a>,
}
/// A validated observation: its subject key and canonical source. Pure; no SQL.
#[derive(Clone, Debug)]
pub struct PreparedProtection {
    key: String,
    source_subject: bool,
    observed_ip: Option<String>,
}
impl PreparedProtection {
    pub fn subject_key(&self) -> &str {
        &self.key
    }
}
/// A subject row as the durable evaluator reads it. An expired row reads as
/// the default state, exactly as the transactional path treats it.
#[derive(Clone, Debug)]
pub struct StoredProtection {
    pub state: State,
    pub expires_at: i64,
    pub revision: String,
}
/// What one observation did to a subject.
#[derive(Clone, Copy, Debug)]
pub struct ProtectionStep {
    pub decision: Decision,
    /// A throttle/block/stage transition: the durable path audits it.
    pub transition: bool,
}
/// The single request-protection evaluator. The transactional SQL path and
/// the in-memory write-behind accounting both call it, so equal inputs give
/// equal decisions and equal post-states. `expires_at` is the row expiry
/// (0 for a subject without a row) and is advanced like the stored column.
pub fn evaluate_protection(
    state: &mut State,
    expires_at: &mut i64,
    prepared: &PreparedProtection,
    policy: &Policy,
    now: i64,
    signal: Option<Signal>,
    source: ProtectionSource<'_>,
) -> ProtectionStep {
    if *expires_at <= now {
        *state = State::default();
    }
    let previous = state.clone();
    if prepared.source_subject
        && let Some(country) = source.country
    {
        state.set_country_code(country);
    }
    if let Some(ip) = prepared.observed_ip.as_deref() {
        state.set_source_ip(ip);
    }
    let decision = match signal {
        None => state.admit(policy, now),
        Some(value) => state.observe(policy, now, value),
    };
    state.counts(policy, now);
    *expires_at = now
        .saturating_add(i64::from(policy.retention_secs()))
        .max(state.active_until());
    ProtectionStep {
        decision,
        transition: state.transition_from(&previous, decision, policy),
    }
}
fn empty_protection_outcome() -> ProtectionOutcome {
    ProtectionOutcome {
        subject_key: String::new(),
        decision: Decision::default(),
        snapshot: State::default().snapshot(),
        revision: String::new(),
    }
}
#[cfg(test)]
#[path = "request_protection_batch_tests.rs"]
mod batch_tests;
#[path = "request_protection_owner.rs"]
mod owner;
#[path = "request_protection_pg_owner.rs"]
mod pg_owner;
pub use owner::{Checked, Ownership, ProtectionParticipant, join_wait, ownership_window};

/// The subject-key HMAC with its key schedule computed once
/// (`mw-request-protection-subject-v1` subkey; inner and outer SHA-256 states
/// after the padded key block). Equal to `seal::hmac_sha256(subkey, message)`.
/// Holds only a value derived from the server key this process already holds.
#[derive(Clone)]
pub struct SubjectKeyer {
    inner: sha2::Sha256,
    outer: sha2::Sha256,
}
impl std::fmt::Debug for SubjectKeyer {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("SubjectKeyer(..)")
    }
}
impl SubjectKeyer {
    fn new(subkey: [u8; 32]) -> Self {
        use sha2::Digest;
        let (mut ipad, mut opad) = ([0x36u8; 64], [0x5cu8; 64]);
        for (index, byte) in subkey.iter().enumerate() {
            ipad[index] ^= byte;
            opad[index] ^= byte;
        }
        let (mut inner, mut outer) = (sha2::Sha256::new(), sha2::Sha256::new());
        inner.update(ipad);
        outer.update(opad);
        Self { inner, outer }
    }
    fn mac(&self, parts: &[&[u8]]) -> [u8; 32] {
        use sha2::Digest;
        let mut inner = self.inner.clone();
        for part in parts {
            inner.update(part);
        }
        let mut outer = self.outer.clone();
        outer.update(inner.finalize());
        outer.finalize().into()
    }
    /// See [`Store::request_protection_subject`].
    pub fn subject(&self, kind: &str, value: &str) -> Result<String, StoreError> {
        let canonical;
        let value = match kind {
            // Independent path policy must not share adaptive stages with the
            // general source policy. Keep the public subject kind and source
            // metadata unchanged while giving this internal counter its own key.
            "client" if value.starts_with("probe-path:") => {
                let ip = value
                    .strip_prefix("probe-path:")
                    .unwrap()
                    .parse::<std::net::IpAddr>()
                    .map_err(|_| corrupt())?;
                canonical = format!("probe-path:{}", ip.to_canonical());
                canonical.as_str()
            }
            "client" | "ua-missing" | "ua-uncommon" | "ua-automation" | "ua-search"
            | "ua-ai-training" | "ua-ai-search" | "ua-ai-user" | "ua-custom" => {
                canonical = value
                    .parse::<std::net::IpAddr>()
                    .map_err(|_| corrupt())?
                    .to_canonical()
                    .to_string();
                canonical.as_str()
            }
            "account" | "admin"
                if !value.is_empty()
                    && value.len() <= 512
                    && !value.chars().any(char::is_control) =>
            {
                value
            }
            _ => return Err(corrupt()),
        };
        const HEX: &[u8; 16] = b"0123456789abcdef";
        let digest = self.mac(&[kind.as_bytes(), b"\0", value.as_bytes()]);
        let mut out = String::with_capacity(64);
        for byte in digest {
            out.push(HEX[usize::from(byte >> 4)] as char);
            out.push(HEX[usize::from(byte & 15)] as char);
        }
        Ok(out)
    }
    /// Validate one observation without any storage access. `None` means the
    /// observation touches no state (policy off or an ignored signal).
    pub fn prepare(
        &self,
        kind: &str,
        value: &str,
        policy: &Policy,
        now: i64,
        signal: Option<Signal>,
        source: ProtectionSource<'_>,
    ) -> Result<Option<PreparedProtection>, StoreError> {
        if !policy.valid() || now < 0 {
            return Err(corrupt());
        }
        if policy.off()
            || signal == Some(Signal::Ignored)
            || (signal.is_some() && policy.adaptive_mode == Mode::Off)
        {
            return Ok(None);
        }
        let key = self.subject(kind, value)?;
        let source_subject = kind == "client" || kind.starts_with("ua-");
        let canonical_ip = |value: &str| {
            value
                .parse::<std::net::IpAddr>()
                .map(|ip| ip.to_canonical().to_string())
                .map_err(|_| corrupt())
        };
        let observed_ip = if source_subject {
            let source_value = if kind == "client" {
                value.strip_prefix("probe-path:").unwrap_or(value)
            } else {
                value
            };
            let expected = canonical_ip(source_value)?;
            if let Some(ip) = source.ip
                && canonical_ip(ip)? != expected
            {
                return Err(corrupt());
            }
            Some(expected)
        } else {
            source.ip.map(canonical_ip).transpose()?
        };
        Ok(Some(PreparedProtection {
            key,
            source_subject,
            observed_ip,
        }))
    }
}

/// Synchronous writers of one database in this process share one participant
/// (re-joined when its PostgreSQL witness session dies).
#[derive(Default)]
struct Writer {
    /// SQLite: held here for the process's life. PostgreSQL: only a weak
    /// reference; the session's liveness task holds it, so the witness session
    /// ends with the runtime that opened it (or when it dies).
    participant: std::sync::Mutex<Option<WriterSlot>>,
    /// One join attempt at a time.
    joining: tokio::sync::Mutex<()>,
    /// After a failed join, writes are marked until this instant, then a join is tried again.
    retry_after: std::sync::Mutex<Option<std::time::Instant>>,
}
enum WriterSlot {
    Strong(std::sync::Arc<ProtectionParticipant>),
    Weak(std::sync::Weak<ProtectionParticipant>),
}
type Writers = std::sync::Mutex<std::collections::HashMap<String, std::sync::Arc<Writer>>>;
static WRITERS: std::sync::LazyLock<Writers> = std::sync::LazyLock::new(Default::default);
/// The witness location of a database path: the canonical path of the file;
/// when no file exists at that name (a converted database whose legacy file
/// was retired; the data is in a generation file named by the manifest), the
/// canonical parent directory joined with the name, lower-cased on Windows
/// (case-insensitive names). A name with no file behind it cannot be a
/// symbolic-link alias. `None` only when the parent cannot be resolved.
fn canonical_database_path(path: &std::path::Path) -> Option<std::path::PathBuf> {
    match std::fs::canonicalize(path) {
        Ok(canonical) => Some(canonical),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound && !path.exists() => {
            let name = path.file_name()?;
            let parent = path
                .parent()
                .filter(|parent| !parent.as_os_str().is_empty())
                .unwrap_or(std::path::Path::new("."));
            let parent = std::fs::canonicalize(parent).ok()?;
            #[cfg(windows)]
            let name = std::ffi::OsString::from(name.to_string_lossy().to_lowercase());
            Some(parent.join(name))
        }
        Err(_) => None,
    }
}
/// Delay before the next join attempt: after a busy admission lock, and after any other failure.
const RETRY_TRANSIENT: std::time::Duration = std::time::Duration::from_secs(1);
const RETRY_PERMANENT: std::time::Duration = std::time::Duration::from_secs(10);

/// The database marker of writes made outside the witness (t50hp-e15a R1). A
/// writer that is not an acknowledged participant (its join failed, or no
/// owner acknowledged it in time) bumps it inside its own write transaction.
/// Every owner reads it on every ownership check (one indexed read per flush
/// tick, none on a request); a change makes it re-read every cached subject,
/// so such a write is seen within one flush interval. Key filtered by no
/// settings trigger.
pub const WRITERS_MARKER: &str = "request-protection:unjoined-writes";
/// Every marked write bumps the marker in its own transaction, so the bump
/// commits or rolls back with the write (e15a (g): a throttled bump recorded
/// before commit could be lost while later writes skipped theirs). The row is
/// contended only while writers mark, which is already a failure state.
async fn bump_writers_marker(tx: &mut Tx) -> Result<(), StoreError> {
    WITNESS
        .unjoined_writes
        .fetch_add(1, std::sync::atomic::Ordering::Relaxed);
    q("INSERT INTO settings(key,value) VALUES('request-protection:unjoined-writes','1') ON CONFLICT(key) DO UPDATE SET value=CAST(CAST(settings.value AS INTEGER)+1 AS TEXT)")
        .execute_tx(tx)
        .await?;
    Ok(())
}
impl Store {
    /// Bump the writers marker now, in its own transaction: a writer whose
    /// PostgreSQL witness session just died (e15a C1).
    pub(crate) async fn request_protection_bump_marker_now(&self) -> Result<(), StoreError> {
        let mut tx = self.backend.begin().await?;
        bump_writers_marker(&mut tx).await?;
        tx.commit().await?;
        Ok(())
    }
}

/// Process-wide counters of the synchronous writers' witness joins.
#[derive(Default)]
struct WitnessCounters {
    joins: std::sync::atomic::AtomicU64,
    join_failures: std::sync::atomic::AtomicU64,
    transient_failures: std::sync::atomic::AtomicU64,
    unjoined_writes: std::sync::atomic::AtomicU64,
    cas_conflicts: std::sync::atomic::AtomicU64,
    last_warning: std::sync::atomic::AtomicI64,
    last_failure: std::sync::Mutex<Option<String>>,
}
static WITNESS: std::sync::LazyLock<WitnessCounters> = std::sync::LazyLock::new(Default::default);
/// For the status views: joins and failures of this process's synchronous
/// writers, and writes made outside the witness (each bumped the marker).
#[derive(Clone, Debug, Default, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct WitnessStatus {
    pub joins: u64,
    pub join_failures: u64,
    pub transient_failures: u64,
    pub unjoined_writes: u64,
    /// PostgreSQL flush groups in which a row had changed since it was read.
    pub cas_conflicts: u64,
    pub last_failure: Option<String>,
}
pub fn request_protection_witness_status() -> WitnessStatus {
    use std::sync::atomic::Ordering::Relaxed;
    WitnessStatus {
        joins: WITNESS.joins.load(Relaxed),
        join_failures: WITNESS.join_failures.load(Relaxed),
        transient_failures: WITNESS.transient_failures.load(Relaxed),
        unjoined_writes: WITNESS.unjoined_writes.load(Relaxed),
        cas_conflicts: WITNESS.cas_conflicts.load(Relaxed),
        last_failure: WITNESS
            .last_failure
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
            .clone(),
    }
}
fn note_join_failure(error: &StoreError, transient: bool) {
    use std::sync::atomic::Ordering::Relaxed;
    WITNESS.join_failures.fetch_add(1, Relaxed);
    if transient {
        WITNESS.transient_failures.fetch_add(1, Relaxed);
    }
    *WITNESS
        .last_failure
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner) = Some(error.to_string());
    // Repeated, at most once a minute, with the running counts.
    let now = chrono::Utc::now().timestamp();
    let previous = WITNESS.last_warning.load(Relaxed);
    if now.saturating_sub(previous) >= 60
        && WITNESS
            .last_warning
            .compare_exchange(previous, now, Relaxed, Relaxed)
            .is_ok()
    {
        eprintln!(
            "[mw-store] request protection witness join failed ({error}); writes carry the database marker for owners ({} failures, {} marked writes so far)",
            WITNESS.join_failures.load(Relaxed),
            WITNESS.unjoined_writes.load(Relaxed)
        );
    }
}
/// Canonical database paths by logical path, re-resolved after `LOCATION_TTL`.
type Locations = std::sync::Mutex<
    std::collections::HashMap<std::path::PathBuf, (std::time::Instant, Option<std::path::PathBuf>)>,
>;
static LOCATIONS: std::sync::LazyLock<Locations> = std::sync::LazyLock::new(Default::default);
const LOCATION_TTL: std::time::Duration = std::time::Duration::from_secs(10);

/// One row of a set-based group.
struct GroupRow {
    kind: String,
    state: State,
    expires_at: i64,
    updated_at: i64,
    dirty: bool,
    /// Indices of the group's outcomes for this subject (their revision is the
    /// committed one).
    outcomes: Vec<usize>,
}
/// The set-based group of `Store::sqlite_batch`. `None`: a subject has no row,
/// so the caller uses the per-observation path in the same transaction.
async fn set_based_batch(
    tx: &mut Tx,
    requests: &[ProtectionObservation<'_>],
    prepared: &[Option<PreparedProtection>],
) -> Result<Option<Vec<(ProtectionOutcome, Option<StoredProtection>)>>, StoreError> {
    let mut keys: Vec<&str> = prepared.iter().flatten().map(|p| p.key.as_str()).collect();
    keys.sort_unstable();
    keys.dedup();
    let list = serde_json::to_string(&keys).map_err(|_| corrupt())?;
    let found = q("SELECT subject_key,subject_kind,state_json,expires_at FROM request_protection_subject WHERE subject_key IN (SELECT value FROM json_each(?1))")
        .bind(list)
        .fetch_all_tx(tx)
        .await?;
    if found.len() != keys.len() {
        return Ok(None);
    }
    // First observation time per subject: the transactional path validates a row
    // against the time of the observation that reads it.
    let mut first_now: std::collections::HashMap<&str, i64> = Default::default();
    for (request, prepared) in requests.iter().zip(prepared) {
        if let Some(prepared) = prepared {
            first_now
                .entry(prepared.key.as_str())
                .or_insert(request.now);
        }
    }
    let mut rows: std::collections::HashMap<String, GroupRow> = Default::default();
    for row in &found {
        let key = row.get_string("subject_key");
        let now = *first_now.get(key.as_str()).ok_or_else(corrupt)?;
        let expires_at = row.get_i64("expires_at");
        let state = if expires_at <= now {
            State::default()
        } else {
            load(&row.get_string("state_json"), now)?
        };
        rows.insert(
            key,
            GroupRow {
                kind: row.get_string("subject_kind"),
                state,
                expires_at,
                updated_at: 0,
                dirty: false,
                outcomes: Vec::new(),
            },
        );
    }
    let mut outcomes = Vec::with_capacity(requests.len());
    for (request, prepared) in requests.iter().zip(prepared) {
        let Some(prepared) = prepared else {
            outcomes.push((empty_protection_outcome(), None));
            continue;
        };
        let row = rows.get_mut(&prepared.key).ok_or_else(corrupt)?;
        if row.kind != request.kind {
            return Err(corrupt());
        }
        let ProtectionStep {
            decision,
            transition,
        } = evaluate_protection(
            &mut row.state,
            &mut row.expires_at,
            prepared,
            request.policy,
            request.now,
            request.signal,
            request.source,
        );
        row.updated_at = request.now;
        row.dirty = true;
        let snapshot = row.state.snapshot();
        if transition {
            let mut event_snapshot = snapshot.clone();
            event_snapshot.source_ip.clone_from(&prepared.observed_ip);
            audit(
                tx,
                &prepared.key,
                request.kind,
                request.now,
                AuditDecision {
                    code: reason(decision.reason),
                    action: if decision.action == Action::Block {
                        "block"
                    } else {
                        "throttle"
                    },
                    enforced: decision.enforced,
                    retry: decision.retry_after_secs,
                },
                &event_snapshot,
                Some(request.policy),
            )
            .await?;
        }
        row.outcomes.push(outcomes.len());
        outcomes.push((
            ProtectionOutcome {
                subject_key: prepared.key.clone(),
                decision,
                snapshot,
                revision: String::new(),
            },
            Some(StoredProtection {
                state: row.state.clone(),
                expires_at: row.expires_at,
                revision: String::new(),
            }),
        ));
    }
    let mut updates = Vec::with_capacity(rows.len());
    for (key, row) in &rows {
        if !row.dirty {
            continue;
        }
        let json = serde_json::to_string(&row.state).map_err(|_| corrupt())?;
        if json.len() > MAX_STATE_BYTES {
            return Err(corrupt());
        }
        let rev = revision();
        for index in &row.outcomes {
            let (outcome, stored) = &mut outcomes[*index];
            outcome.revision.clone_from(&rev);
            if let Some(stored) = stored {
                stored.revision.clone_from(&rev);
            }
        }
        updates.push(
            serde_json::json!({"k":key,"s":json,"u":row.updated_at,"e":row.expires_at,"r":rev}),
        );
    }
    let dirty = updates.len() as u64;
    let changed = q("UPDATE request_protection_subject SET state_json=json_extract(j.value,'$.s'),updated_at=json_extract(j.value,'$.u'),expires_at=json_extract(j.value,'$.e'),revision=json_extract(j.value,'$.r') FROM json_each(?1) AS j WHERE request_protection_subject.subject_key=json_extract(j.value,'$.k')")
        .bind(serde_json::Value::Array(updates).to_string())
        .execute_tx(tx)
        .await?;
    // Inside the writer transaction nothing else can remove a row read above.
    if changed != dirty {
        return Err(corrupt());
    }
    Ok(Some(outcomes))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{ServerKey, request_protection_model::WindowPolicy};

    fn policy() -> Policy {
        Policy {
            rate_mode: Mode::Off,
            adaptive_mode: Mode::Off,
            rate_limit: 100,
            rate_window_secs: 60,
            short: WindowPolicy {
                seconds: 60,
                minimum_samples: 10,
                absolute_anomalies: 10,
                ratio_percent: 50,
            },
            long: WindowPolicy {
                seconds: 86400,
                minimum_samples: 100,
                absolute_anomalies: 100,
                ratio_percent: 50,
            },
            normal_cap_per_bucket: 100,
            signals: 7,
            throttle_secs: 3,
            block_secs: 60,
            decay_secs: 3600,
            max_stage: 2,
        }
    }

    #[tokio::test]
    async fn off_and_ignored_observations_never_access_counter_tables() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        q("DROP TABLE request_protection_subject")
            .execute(&store.backend)
            .await
            .unwrap();
        q("DROP TABLE request_protection_event")
            .execute(&store.backend)
            .await
            .unwrap();
        let mut policy = policy();
        assert_eq!(
            store
                .request_protection_probe_decision("client", "192.0.2.1", &policy, 100)
                .await
                .unwrap(),
            Decision::default()
        );
        assert!(
            store
                .request_protection("client", "192.0.2.1", &policy, 100, Some(Signal::ProbePath))
                .await
                .unwrap()
                .subject_key
                .is_empty()
        );
        assert!(
            store
                .request_protection(
                    "client",
                    "192.0.2.1",
                    &policy,
                    100,
                    Some(Signal::BotUserAgent)
                )
                .await
                .unwrap()
                .subject_key
                .is_empty()
        );
        policy.rate_mode = Mode::Enforce;
        // A rate-only policy must not read the adaptive source-block table.
        assert_eq!(
            store
                .request_protection_probe_decision("client", "192.0.2.1", &policy, 100)
                .await
                .unwrap(),
            Decision::default()
        );
        policy.rate_mode = Mode::Off;
        assert!(
            store
                .request_protection("client", "192.0.2.1", &policy, 100, None)
                .await
                .unwrap()
                .subject_key
                .is_empty()
        );
        policy.adaptive_mode = Mode::Enforce;
        assert!(
            store
                .request_protection("client", "192.0.2.1", &policy, 100, Some(Signal::Ignored))
                .await
                .unwrap()
                .subject_key
                .is_empty()
        );
    }

    #[tokio::test]
    async fn scanner_namespace_preserves_mode_isolation_and_canonical_ips() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let mut scan = policy();
        scan.adaptive_mode = Mode::Observe;
        let mut general = policy();
        general.adaptive_mode = Mode::Enforce;
        let observed = store
            .request_protection(
                "client",
                "probe-path:192.0.2.1",
                &scan,
                100,
                Some(Signal::ProbePath),
            )
            .await
            .unwrap();
        assert_eq!(observed.decision.action, Action::Block);
        assert!(!observed.decision.enforced);
        assert_eq!(observed.snapshot.source_ip.as_deref(), Some("192.0.2.1"));
        assert!(
            store
                .request_protection_with_source(
                    "client",
                    "probe-path:192.0.2.1",
                    &scan,
                    100,
                    Some(Signal::ProbePath),
                    ProtectionSource {
                        country: None,
                        ip: Some("192.0.2.2")
                    }
                )
                .await
                .is_err()
        );
        let admitted = store
            .request_protection("client", "192.0.2.1", &general, 101, None)
            .await
            .unwrap();
        assert!(!admitted.decision.enforced);
        assert_ne!(observed.subject_key, admitted.subject_key);
        assert_eq!(
            store
                .request_protection_subject("client", "probe-path:192.0.2.1")
                .unwrap(),
            store
                .request_protection_subject("client", "probe-path:::ffff:192.0.2.1")
                .unwrap()
        );
        assert!(
            store
                .request_protection_subject("client", "probe-path:invalid")
                .is_err()
        );
        scan.adaptive_mode = Mode::Enforce;
        assert!(
            store
                .request_protection_probe_decision("client", "probe-path:192.0.2.1", &scan, 101)
                .await
                .unwrap()
                .enforced
        );
    }

    async fn subject_row(store: &Store, key: &str) -> (String, String, i64, i64) {
        let row = q("SELECT state_json,revision,updated_at,expires_at FROM request_protection_subject WHERE subject_key=?1").bind(key).fetch_all(&store.backend).await.unwrap().remove(0);
        (
            row.get_string("state_json"),
            row.get_string("revision"),
            row.get_i64("updated_at"),
            row.get_i64("expires_at"),
        )
    }

    async fn table_counts(store: &Store) -> (i64, i64, i64) {
        let subjects = q("SELECT COUNT(*) AS n FROM request_protection_subject")
            .fetch_all(&store.backend)
            .await
            .unwrap()[0]
            .get_i64("n");
        let events = q("SELECT COUNT(*) AS n FROM request_protection_event")
            .fetch_all(&store.backend)
            .await
            .unwrap()[0]
            .get_i64("n");
        let settings = q("SELECT COUNT(*) AS n FROM settings")
            .fetch_all(&store.backend)
            .await
            .unwrap()[0]
            .get_i64("n");
        (subjects, events, settings)
    }

    #[tokio::test]
    async fn subject_rows_page_newest_first_with_stable_cursor_and_totals() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let mut policy = policy();
        policy.rate_mode = Mode::Enforce;
        for (i, ip) in ["192.0.2.1", "192.0.2.2", "192.0.2.3"].iter().enumerate() {
            store
                .request_protection("client", ip, &policy, 100 + i as i64, None)
                .await
                .unwrap();
        }
        let all = store.request_protection_rows(101, None, 10).await.unwrap();
        assert!(all.windows(2).all(|w| w[0].updated_at >= w[1].updated_at));
        assert_eq!(all.len(), 3);
        assert_eq!(all[0].updated_at, 102);
        let first = store.request_protection_rows(101, None, 2).await.unwrap();
        let last = first.last().unwrap();
        let rest = store
            .request_protection_rows(101, Some((last.updated_at, &last.subject_key)), 2)
            .await
            .unwrap();
        assert_eq!(rest.len(), 1);
        assert_eq!(rest[0].subject_key, all[2].subject_key);
        assert_eq!(store.request_protection_totals(101).await.unwrap().0, 3);
    }

    #[tokio::test]
    async fn bot_actions_are_audited_and_scoped_without_becoming_global_probe_blocks() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let mut policy = policy();
        policy.adaptive_mode = Mode::Enforce;
        policy.rate_mode = Mode::Enforce;
        policy.signals = 0;
        policy.block_secs = 61;
        let first = store
            .request_protection("ua-automation", "192.0.2.1", &policy, 100, None)
            .await
            .unwrap();
        let bot = store
            .request_protection_with_country(
                "ua-automation",
                "192.0.2.1",
                &policy,
                100,
                Some(Signal::BotUserAgent),
                Some("GB"),
            )
            .await
            .unwrap();
        assert_eq!(bot.decision.action, Action::Block);
        assert_eq!(bot.decision.reason, Some(Reason::BotUserAgent));
        assert!(bot.decision.enforced);
        assert_eq!(bot.decision.retry_after_secs, 61);
        assert_eq!(bot.snapshot.rate_count, first.snapshot.rate_count);
        assert_eq!(bot.snapshot.country_code.as_deref(), Some("GB"));
        assert_eq!(
            store
                .request_protection_probe_decision("ua-automation", "192.0.2.1", &policy, 101)
                .await
                .unwrap(),
            Decision::default()
        );
        assert_eq!(
            store
                .request_protection_probe_decision("client", "192.0.2.1", &policy, 101)
                .await
                .unwrap(),
            Decision::default()
        );
        let repeated = store
            .request_protection(
                "ua-automation",
                "192.0.2.1",
                &policy,
                101,
                Some(Signal::BotUserAgent),
            )
            .await
            .unwrap();
        assert_eq!(repeated.decision.retry_after_secs, 60);
        assert_eq!(repeated.snapshot.active_until, bot.snapshot.active_until);
        assert_eq!(repeated.snapshot.rate_count, first.snapshot.rate_count);
        let events = store
            .request_protection_events(101, None, 100)
            .await
            .unwrap();
        assert_eq!(events.len(), 1);
        assert_eq!(events[0].reason, "bot-user-agent");
        assert!(events[0].enforced);
        assert_eq!(events[0].snapshot.country_code.as_deref(), Some("GB"));
        policy.adaptive_mode = Mode::Observe;
        let observed = store
            .request_protection(
                "ua-automation",
                "192.0.2.2",
                &policy,
                100,
                Some(Signal::BotUserAgent),
            )
            .await
            .unwrap();
        assert_eq!(observed.decision.action, Action::Block);
        assert!(!observed.decision.enforced);
        let events = store
            .request_protection_events(101, None, 100)
            .await
            .unwrap();
        assert!(
            events
                .iter()
                .any(|event| event.subject_key == observed.subject_key
                    && event.reason == "bot-user-agent"
                    && !event.enforced)
        );
    }

    #[tokio::test]
    async fn source_country_round_trips_atomically_in_rows_and_audit_without_clearing_known_data() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let mut policy = policy();
        policy.adaptive_mode = Mode::Enforce;
        policy.signals = 0;
        for (kind, country) in [("client", "PT"), ("ua-automation", "GB")] {
            let outcome = store
                .request_protection_with_country(
                    kind,
                    "192.0.2.1",
                    &policy,
                    100,
                    Some(Signal::ProbePath),
                    Some(country),
                )
                .await
                .unwrap();
            assert_eq!(outcome.snapshot.country_code.as_deref(), Some(country));
            let before = subject_row(&store, &outcome.subject_key).await;
            assert_eq!(
                serde_json::from_str::<serde_json::Value>(&before.0).unwrap()["source_ip"],
                "192.0.2.1"
            );
            let decision = store
                .request_protection_probe_decision(kind, "192.0.2.1", &policy, 101)
                .await
                .unwrap();
            assert_eq!(decision.reason, Some(Reason::ProbePath));
            assert_eq!(subject_row(&store, &outcome.subject_key).await, before);
            // Existing callers without metadata keep the last trusted lookup.
            let normal = store
                .request_protection(kind, "192.0.2.1", &policy, 102, Some(Signal::Normal))
                .await
                .unwrap();
            assert_eq!(normal.snapshot.country_code.as_deref(), Some(country));
            let invalid = store
                .request_protection_with_country(
                    kind,
                    "192.0.2.1",
                    &policy,
                    103,
                    Some(Signal::Normal),
                    Some("pT"),
                )
                .await
                .unwrap();
            assert_eq!(invalid.snapshot.country_code.as_deref(), Some(country));
            let rows = store.request_protection_rows(103, None, 100).await.unwrap();
            assert_eq!(
                rows.iter()
                    .find(|row| row.subject_key == outcome.subject_key)
                    .unwrap()
                    .snapshot
                    .country_code
                    .as_deref(),
                Some(country)
            );
            let events = store
                .request_protection_events(103, None, 100)
                .await
                .unwrap();
            let event = events
                .iter()
                .find(|event| event.subject_key == outcome.subject_key)
                .unwrap();
            assert_eq!(event.reason, "probe-path");
            assert_eq!(event.snapshot.country_code.as_deref(), Some(country));
        }
    }

    #[tokio::test]
    async fn source_metadata_is_bound_to_its_canonical_subject_and_read_only_lookup_stays_immutable()
     {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let mut policy = policy();
        policy.adaptive_mode = Mode::Enforce;
        for (kind, value, canonical) in [
            ("client", "::ffff:192.0.2.1", "192.0.2.1"),
            ("ua-automation", "2001:DB8:0:0:0:0:0:1", "2001:db8::1"),
        ] {
            let outcome = store
                .request_protection_with_source(
                    kind,
                    value,
                    &policy,
                    100,
                    Some(Signal::ProbePath),
                    ProtectionSource {
                        country: Some("PT"),
                        ip: Some(canonical),
                    },
                )
                .await
                .unwrap();
            assert_eq!(outcome.snapshot.source_ip.as_deref(), Some(canonical));
            assert_eq!(
                outcome.subject_key,
                store.request_protection_subject(kind, canonical).unwrap()
            );
            let before = subject_row(&store, &outcome.subject_key).await;
            assert!(
                store
                    .request_protection_probe_decision(kind, value, &policy, 101)
                    .await
                    .unwrap()
                    .enforced
            );
            assert_eq!(subject_row(&store, &outcome.subject_key).await, before);
            assert!(matches!(
                store
                    .request_protection_with_source(
                        kind,
                        value,
                        &policy,
                        101,
                        Some(Signal::ProbePath),
                        ProtectionSource {
                            country: None,
                            ip: Some("198.51.100.9")
                        }
                    )
                    .await,
                Err(StoreError::Corrupt(_))
            ));
            assert_eq!(subject_row(&store, &outcome.subject_key).await, before);
            let events = store
                .request_protection_events(101, None, 100)
                .await
                .unwrap();
            assert_eq!(
                events
                    .iter()
                    .find(|event| event.subject_key == outcome.subject_key)
                    .unwrap()
                    .snapshot
                    .source_ip
                    .as_deref(),
                Some(canonical)
            );
        }
    }

    #[tokio::test]
    async fn aggregate_rows_keep_last_known_ip_but_events_never_inherit_an_unknown_source() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let mut policy = policy();
        policy.adaptive_mode = Mode::Enforce;
        policy.block_secs = 2;
        for kind in ["account", "admin"] {
            let first = store
                .request_protection_with_source(
                    kind,
                    "verified",
                    &policy,
                    100,
                    Some(Signal::ProbePath),
                    ProtectionSource {
                        country: Some("PT"),
                        ip: Some("192.0.2.10"),
                    },
                )
                .await
                .unwrap();
            assert_eq!(first.snapshot.source_ip.as_deref(), Some("192.0.2.10"));
            assert!(first.snapshot.country_code.is_none());
            let next = store
                .request_protection_with_source(
                    kind,
                    "verified",
                    &policy,
                    103,
                    Some(Signal::ProbePath),
                    ProtectionSource {
                        country: Some("GB"),
                        ip: Some("2001:DB8::1"),
                    },
                )
                .await
                .unwrap();
            assert_eq!(next.snapshot.source_ip.as_deref(), Some("2001:db8::1"));
            assert!(next.snapshot.country_code.is_none());
            let unknown = store
                .request_protection(kind, "verified", &policy, 106, Some(Signal::ProbePath))
                .await
                .unwrap();
            assert_eq!(unknown.snapshot.source_ip.as_deref(), Some("2001:db8::1"));
            let events = store
                .request_protection_events(107, None, 100)
                .await
                .unwrap();
            let ip_at = |at| {
                events
                    .iter()
                    .find(|event| event.subject_key == first.subject_key && event.observed_at == at)
                    .unwrap()
                    .snapshot
                    .source_ip
                    .as_deref()
            };
            assert_eq!(ip_at(100), Some("192.0.2.10"));
            assert_eq!(ip_at(103), Some("2001:db8::1"));
            assert_eq!(ip_at(106), None);
            assert!(
                store
                    .clear_request_protection(&unknown.subject_key, &unknown.revision, 107)
                    .await
                    .unwrap()
            );
            let events = store
                .request_protection_events(107, None, 100)
                .await
                .unwrap();
            assert!(
                events
                    .iter()
                    .find(|event| event.subject_key == first.subject_key
                        && event.reason == "manual-clear")
                    .unwrap()
                    .snapshot
                    .source_ip
                    .is_none()
            );
        }
    }

    #[tokio::test]
    async fn country_is_never_assigned_to_aggregate_account_or_admin_subjects() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let mut policy = policy();
        policy.adaptive_mode = Mode::Enforce;
        for kind in ["account", "admin"] {
            let outcome = store
                .request_protection_with_country(
                    kind,
                    "verified-account",
                    &policy,
                    100,
                    Some(Signal::ProbePath),
                    Some("PT"),
                )
                .await
                .unwrap();
            assert!(outcome.snapshot.country_code.is_none());
            assert!(
                !subject_row(&store, &outcome.subject_key)
                    .await
                    .0
                    .contains("country")
            );
        }
        assert!(
            store
                .request_protection_rows(101, None, 100)
                .await
                .unwrap()
                .iter()
                .all(|row| row.snapshot.country_code.is_none())
        );
        assert!(
            store
                .request_protection_events(101, None, 100)
                .await
                .unwrap()
                .iter()
                .all(|event| event.snapshot.country_code.is_none())
        );
    }

    #[tokio::test]
    async fn probe_lookup_never_creates_an_identity_or_inventory_rows() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let mut policy = policy();
        policy.adaptive_mode = Mode::Enforce;
        let before = table_counts(&store).await;
        assert_eq!(
            store
                .request_protection_probe_decision("client", "192.0.2.1", &policy, 100)
                .await
                .unwrap(),
            Decision::default()
        );
        assert_eq!(
            store
                .request_protection_probe_decision("account", "verified", &policy, 100)
                .await
                .unwrap(),
            Decision::default()
        );
        assert_eq!(table_counts(&store).await, before);
    }

    #[tokio::test]
    async fn probe_source_lookup_preserves_state_rate_count_revision_and_audit() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let mut policy = policy();
        policy.adaptive_mode = Mode::Enforce;
        policy.rate_mode = Mode::Enforce;
        policy.signals = 0;
        policy.block_secs = 37;
        let admitted = store
            .request_protection("client", "192.0.2.1", &policy, 100, None)
            .await
            .unwrap();
        let probe = store
            .request_protection("client", "192.0.2.1", &policy, 100, Some(Signal::ProbePath))
            .await
            .unwrap();
        assert_eq!(
            probe.decision,
            Decision {
                action: Action::Block,
                reason: Some(Reason::ProbePath),
                enforced: true,
                retry_after_secs: 37
            }
        );
        assert_eq!(probe.snapshot.stage, 2);
        assert_eq!(probe.snapshot.rate_count, admitted.snapshot.rate_count);
        assert_eq!(probe.snapshot.short.anomalous, 1);
        let before = subject_row(&store, &probe.subject_key).await;
        let counts = table_counts(&store).await;
        for value in ["192.0.2.1", "::ffff:192.0.2.1"] {
            let decision = store
                .request_protection_probe_decision("client", value, &policy, 101)
                .await
                .unwrap();
            assert_eq!(decision.reason, Some(Reason::ProbePath));
            assert_eq!(decision.action, Action::Block);
            assert!(decision.enforced);
            assert_eq!(decision.retry_after_secs, 36);
        }
        assert_eq!(
            store
                .request_protection_probe_decision("account", "192.0.2.1", &policy, 101)
                .await
                .unwrap(),
            Decision::default()
        );
        let mut observe = policy.clone();
        observe.adaptive_mode = Mode::Observe;
        assert!(
            !store
                .request_protection_probe_decision("client", "192.0.2.1", &observe, 101)
                .await
                .unwrap()
                .enforced
        );
        let mut capped = policy.clone();
        capped.max_stage = 1;
        let limited = store
            .request_protection_probe_decision("client", "192.0.2.1", &capped, 101)
            .await
            .unwrap();
        assert_eq!(limited.action, Action::Throttle);
        assert_eq!(limited.retry_after_secs, capped.throttle_secs);
        assert_eq!(
            store
                .request_protection_probe_decision("client", "192.0.2.1", &policy, 137)
                .await
                .unwrap(),
            Decision::default()
        );
        assert_eq!(subject_row(&store, &probe.subject_key).await, before);
        assert_eq!(table_counts(&store).await, counts);
        let events = store
            .request_protection_events(101, None, 100)
            .await
            .unwrap();
        assert_eq!(events.len(), 1);
        assert_eq!(events[0].reason, "probe-path");
        assert_eq!(events[0].action, "block");
        assert!(events[0].enforced);
        // Expired inventory is ignored, not physically pruned by this read API.
        assert_eq!(
            store
                .request_protection_probe_decision("client", "192.0.2.1", &policy, before.3)
                .await
                .unwrap(),
            Decision::default()
        );
        assert_eq!(subject_row(&store, &probe.subject_key).await, before);
        assert_eq!(table_counts(&store).await, counts);
    }

    #[tokio::test]
    async fn first_observed_probe_only_proposes_and_stage_one_caps_use_throttle_duration() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let mut policy = policy();
        policy.adaptive_mode = Mode::Observe;
        policy.signals = 0;
        policy.block_secs = 43;
        let outcome = store
            .request_protection("client", "192.0.2.2", &policy, 100, Some(Signal::ProbePath))
            .await
            .unwrap();
        assert_eq!(outcome.decision.action, Action::Block);
        assert!(!outcome.decision.enforced);
        assert_eq!(outcome.decision.retry_after_secs, 43);
        let active = store
            .request_protection_probe_decision("client", "192.0.2.2", &policy, 101)
            .await
            .unwrap();
        assert_eq!(active.action, Action::Block);
        assert!(!active.enforced);
        policy.max_stage = 1;
        policy.throttle_secs = 7;
        policy.adaptive_mode = Mode::Enforce;
        let outcome = store
            .request_protection("client", "192.0.2.3", &policy, 100, Some(Signal::ProbePath))
            .await
            .unwrap();
        assert_eq!(outcome.decision.action, Action::Throttle);
        assert_eq!(outcome.snapshot.stage, 1);
        assert!(outcome.decision.enforced);
        assert_eq!(outcome.decision.retry_after_secs, 7);
    }

    #[tokio::test]
    async fn probe_lookup_ignores_weak_actions_and_refuses_corrupt_state() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let mut policy = policy();
        policy.adaptive_mode = Mode::Enforce;
        policy.short.absolute_anomalies = 1;
        let weak = store
            .request_protection("client", "192.0.2.1", &policy, 100, Some(Signal::Malformed))
            .await
            .unwrap();
        assert_eq!(weak.decision.action, Action::Throttle);
        assert_eq!(
            store
                .request_protection_probe_decision("client", "192.0.2.1", &policy, 101)
                .await
                .unwrap(),
            Decision::default()
        );
        q("UPDATE request_protection_subject SET state_json='{' WHERE subject_key=?1")
            .bind(&weak.subject_key)
            .execute(&store.backend)
            .await
            .unwrap();
        assert!(matches!(
            store
                .request_protection_probe_decision("client", "192.0.2.1", &policy, 101)
                .await,
            Err(StoreError::Corrupt(_))
        ));
        let before = subject_row(&store, &weak.subject_key).await;
        policy.adaptive_mode = Mode::Off;
        assert_eq!(
            store
                .request_protection_probe_decision("client", "192.0.2.1", &policy, 101)
                .await
                .unwrap(),
            Decision::default()
        );
        assert_eq!(subject_row(&store, &weak.subject_key).await, before);
    }

    #[tokio::test]
    async fn expired_state_is_physically_removed_even_when_new_admission_stops() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let mut policy = policy();
        policy.rate_mode = Mode::Enforce;
        store
            .request_protection("account", "verified", &policy, 100, None)
            .await
            .unwrap();
        assert_eq!(
            q("SELECT COUNT(*) AS n FROM request_protection_subject")
                .fetch_all(&store.backend)
                .await
                .unwrap()[0]
                .get_i64("n"),
            1
        );
        store
            .request_protection_rows(100_000, None, 100)
            .await
            .unwrap();
        assert_eq!(
            q("SELECT COUNT(*) AS n FROM request_protection_subject")
                .fetch_all(&store.backend)
                .await
                .unwrap()[0]
                .get_i64("n"),
            0
        );
    }
}
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProtectionRow {
    pub subject_key: String,
    pub subject_kind: String,
    pub updated_at: i64,
    pub expires_at: i64,
    pub revision: String,
    pub snapshot: Snapshot,
}
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProtectionEvent {
    pub id: String,
    pub subject_key: String,
    pub subject_kind: String,
    pub observed_at: i64,
    pub reason: String,
    pub action: String,
    pub enforced: bool,
    pub retry_after_secs: i64,
    pub snapshot: Snapshot,
    pub policy: Option<Policy>,
}
fn corrupt() -> StoreError {
    StoreError::Corrupt("invalid request protection state".into())
}
fn revision() -> String {
    format!("{:032x}", rand::random::<u128>())
}
fn reason(value: Option<Reason>) -> &'static str {
    match value {
        Some(Reason::RequestRate) => "request-rate",
        Some(Reason::ShortAbsolute) => "short-absolute",
        Some(Reason::ShortRatio) => "short-ratio",
        Some(Reason::LongAbsolute) => "long-absolute",
        Some(Reason::LongRatio) => "long-ratio",
        Some(Reason::ProbePath) => "probe-path",
        Some(Reason::BotUserAgent) => "bot-user-agent",
        None => "none",
    }
}
fn load(raw: &str, now: i64) -> Result<State, StoreError> {
    if raw.len() > MAX_STATE_BYTES {
        return Err(corrupt());
    }
    let state: State = serde_json::from_str(raw).map_err(|_| corrupt())?;
    if !state.valid(now) {
        return Err(corrupt());
    }
    Ok(state)
}
async fn inventory_lock(tx: &mut Tx) -> Result<(), StoreError> {
    q("INSERT INTO settings(key,value) VALUES('request-protection:inventory-lock','0') ON CONFLICT(key) DO NOTHING").execute_tx(tx).await?;
    q("UPDATE settings SET value=value WHERE key='request-protection:inventory-lock'")
        .execute_tx(tx)
        .await?;
    Ok(())
}
struct AuditDecision<'a> {
    code: &'a str,
    action: &'a str,
    enforced: bool,
    retry: u32,
}
async fn audit(
    tx: &mut Tx,
    key: &str,
    kind: &str,
    now: i64,
    decision: AuditDecision<'_>,
    snapshot: &Snapshot,
    policy: Option<&Policy>,
) -> Result<(), StoreError> {
    // Separate from inventory locking: existing subjects must never acquire the
    // inventory lock after their row lock (expiry cleanup takes the reverse path).
    q("INSERT INTO settings(key,value) VALUES('request-protection:audit-lock','0') ON CONFLICT(key) DO NOTHING").execute_tx(tx).await?;
    q("UPDATE settings SET value=value WHERE key='request-protection:audit-lock'")
        .execute_tx(tx)
        .await?;
    q("DELETE FROM request_protection_event WHERE id IN (SELECT id FROM request_protection_event WHERE observed_at<=?1 ORDER BY observed_at LIMIT 128)").bind(now.saturating_sub(EVENT_RETENTION_SECS)).execute_tx(tx).await?;
    let count = q("SELECT COUNT(*) AS n FROM request_protection_event")
        .fetch_all_tx(tx)
        .await?[0]
        .get_i64("n");
    if count >= EVENT_CAPACITY {
        q("DELETE FROM request_protection_event WHERE id IN (SELECT id FROM request_protection_event ORDER BY observed_at,id LIMIT 128)").execute_tx(tx).await?;
    }
    let counts = serde_json::json!({"snapshot":snapshot,"policy":policy}).to_string();
    q("INSERT INTO request_protection_event(id,subject_key,subject_kind,observed_at,reason,action,enforced,retry_after_secs,counts_json) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9)")
        .bind(revision()).bind(key).bind(kind).bind(now).bind(decision.code).bind(decision.action).bind(i64::from(decision.enforced)).bind(i64::from(decision.retry)).bind(counts).execute_tx(tx).await?;
    Ok(())
}
impl Store {
    /// Bounded cleanup; call from the administrative views and periodic maintenance.
    /// Admission also reclaims expired subjects before allocating a new identity.
    pub async fn prune_request_protection(&self, now: i64) -> Result<(), StoreError> {
        // OFF deployments with no expired data perform no maintenance writes.
        let expired = q("SELECT CAST(CASE WHEN EXISTS(SELECT 1 FROM request_protection_subject WHERE expires_at<=?1) OR EXISTS(SELECT 1 FROM request_protection_event WHERE observed_at<=?2) THEN 1 ELSE 0 END AS BIGINT) AS n")
            .bind(now).bind(now.saturating_sub(EVENT_RETENTION_SECS))
            .fetch_one(&self.backend).await?.get_i64("n");
        if expired == 0 {
            return Ok(());
        }
        let mut tx = self.backend.begin().await?;
        inventory_lock(&mut tx).await?;
        q("DELETE FROM request_protection_subject WHERE subject_key IN (SELECT subject_key FROM request_protection_subject WHERE expires_at<=?1 ORDER BY expires_at LIMIT 128)").bind(now).execute_tx(&mut tx).await?;
        q("DELETE FROM request_protection_event WHERE id IN (SELECT id FROM request_protection_event WHERE observed_at<=?1 ORDER BY observed_at LIMIT 128)").bind(now.saturating_sub(EVENT_RETENTION_SECS)).execute_tx(&mut tx).await?;
        tx.commit().await?;
        Ok(())
    }
    pub async fn request_protection_events(
        &self,
        now: i64,
        before: Option<(i64, &str)>,
        limit: usize,
    ) -> Result<Vec<ProtectionEvent>, StoreError> {
        self.prune_request_protection(now).await?;
        let (at, id) = before.unwrap_or((i64::MAX, ""));
        let rows=q("SELECT id,subject_key,subject_kind,observed_at,reason,action,enforced,retry_after_secs,counts_json FROM request_protection_event WHERE observed_at>?1 AND observed_at<=?2 AND (observed_at<?3 OR (observed_at=?3 AND id<?4)) ORDER BY observed_at DESC,id DESC LIMIT ?5").bind(now.saturating_sub(EVENT_RETENTION_SECS)).bind(now).bind(at).bind(id).bind(limit.clamp(1,250) as i64).fetch_all(&self.backend).await?;
        rows.iter()
            .map(|row| {
                let raw = row.get_string("counts_json");
                if raw.len() > MAX_STATE_BYTES {
                    return Err(corrupt());
                }
                let value: serde_json::Value = serde_json::from_str(&raw).map_err(|_| corrupt())?;
                let snapshot =
                    serde_json::from_value(value.get("snapshot").unwrap_or(&value).clone())
                        .map_err(|_| corrupt())?;
                let policy = value
                    .get("policy")
                    .filter(|v| !v.is_null())
                    .map(|v| serde_json::from_value(v.clone()).map_err(|_| corrupt()))
                    .transpose()?;
                Ok(ProtectionEvent {
                    id: row.get_string("id"),
                    subject_key: row.get_string("subject_key"),
                    subject_kind: row.get_string("subject_kind"),
                    observed_at: row.get_i64("observed_at"),
                    reason: row.get_string("reason"),
                    action: row.get_string("action"),
                    enforced: row.get_i64("enforced") != 0,
                    retry_after_secs: row.get_i64("retry_after_secs"),
                    snapshot,
                    policy,
                })
            })
            .collect()
    }
    /// Caller supplies a trusted transport IP or a server-authenticated account ID.
    /// Internal scanner counters use `probe-path:<IP>` with the same IP validation.
    /// Distinct authority kinds cannot collide. Source IP display metadata is
    /// separately validated; account IDs and tokens never enter these keys.
    pub fn request_protection_subject(
        &self,
        kind: &str,
        value: &str,
    ) -> Result<String, StoreError> {
        self.request_protection_keyer().subject(kind, value)
    }
    /// The subject-key HMAC for callers that compute many keys (write-behind
    /// accounting derives it once instead of once per key).
    pub fn request_protection_keyer(&self) -> SubjectKeyer {
        SubjectKeyer::new(self.key.derive("mw-request-protection-subject-v1"))
    }
    fn protection_location(&self) -> owner::Location {
        match &self.backend {
            crate::backend::Backend::Postgres(pool) => {
                // Per installation: derived from the server key every process of
                // the installation holds (with the database and schema in SQL).
                let id: String = self.key.derive("mw-request-protection-witness-v1")[..16]
                    .iter()
                    .map(|byte| format!("{byte:02x}"))
                    .collect();
                owner::Location::Postgres {
                    pool: pool.clone(),
                    id,
                }
            }
            crate::backend::Backend::Sqlite(live) => {
                let path = live.logical_path();
                let text = path.to_string_lossy();
                // sqlx names an in-memory database `file:sqlx-in-memory-<n>`.
                let memory =
                    text.is_empty() || text.contains(":memory:") || text.starts_with("file:");
                if memory && !live.is_managed() {
                    return owner::Location::Private;
                }
                // The witness belongs to the file, not to the name it was opened
                // by: the whole path is resolved (the store resolves only the
                // parent directory), including a symbolic-link file name and,
                // on Windows, case and short names.
                let mut locations = LOCATIONS
                    .lock()
                    .unwrap_or_else(std::sync::PoisonError::into_inner);
                let fresh = locations
                    .get(path)
                    .filter(|(at, _)| at.elapsed() < LOCATION_TTL)
                    .map(|(_, canonical)| canonical.clone());
                let canonical = match fresh {
                    Some(canonical) => canonical,
                    None => {
                        let canonical = canonical_database_path(path);
                        locations.insert(
                            path.to_path_buf(),
                            (std::time::Instant::now(), canonical.clone()),
                        );
                        canonical
                    }
                };
                canonical.map_or(owner::Location::Unresolved, owner::Location::File)
            }
        }
    }
    /// A new participant for write-behind accounting (its own lock handle; see
    /// `request_protection_owner.rs`). Its holder writes through the `_as`
    /// functions and checks ownership with [`ProtectionParticipant::check`].
    pub async fn request_protection_participant(
        &self,
    ) -> Result<ProtectionParticipant, StoreError> {
        ProtectionParticipant::join(&self.protection_location()).await
    }
    /// Join as a synchronous writer of this database file, once per process.
    /// `Ok` only when joined and acknowledged by any owner (or nothing to join:
    /// PostgreSQL, in-memory). Used at start-up; writes use the same join and
    /// mark themselves when it does not succeed.
    pub async fn request_protection_join(&self) -> Result<(), StoreError> {
        match self.writer_marks().await {
            false => Ok(()),
            true => Err(StoreError::Invalid(
                "request protection witness: not joined",
            )),
        }
    }
    /// Whether a synchronous write must bump [`WRITERS_MARKER`] in its own
    /// transaction: true unless this process holds an acknowledged participant
    /// for the file. A failed join is retried (once at once for a busy
    /// admission lock, then after a delay); while it fails, writes are marked,
    /// never unseen. In-memory databases: never. No statement on a request: the
    /// join runs once per process (again after a lost PostgreSQL session).
    async fn writer_marks(&self) -> bool {
        let location = self.protection_location();
        let registry_key = match &location {
            owner::Location::Shared | owner::Location::Private => return false,
            owner::Location::Unresolved => {
                note_join_failure(
                    &StoreError::Invalid("request protection witness: database path unresolved"),
                    false,
                );
                return true;
            }
            owner::Location::File(path) => format!("file:{}", path.display()),
            owner::Location::Postgres { id, pool } => {
                let options = pool.connect_options();
                format!(
                    "pg:{id}:{}:{}:{:?}",
                    options.get_host(),
                    options.get_port(),
                    options.get_database()
                )
            }
        };
        let writer = WRITERS
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
            .entry(registry_key)
            .or_default()
            .clone();
        let current = || {
            let mut slot = writer
                .participant
                .lock()
                .unwrap_or_else(std::sync::PoisonError::into_inner);
            let participant = match slot.as_ref() {
                Some(WriterSlot::Strong(participant)) => Some(participant.clone()),
                Some(WriterSlot::Weak(participant)) => participant.upgrade(),
                None => None,
            };
            // A dead PostgreSQL witness session (or its runtime gone): mark until joined again.
            let participant = participant.filter(|participant| participant.alive());
            if participant.is_none() {
                *slot = None;
            }
            participant
        };
        if let Some(participant) = current() {
            return !participant.acknowledged();
        }
        let _joining = writer.joining.lock().await;
        if let Some(participant) = current() {
            return !participant.acknowledged();
        }
        let waiting = writer
            .retry_after
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
            .is_some_and(|until| std::time::Instant::now() < until);
        if waiting {
            return true;
        }
        let mut attempt = ProtectionParticipant::join(&location).await;
        if attempt.as_ref().err().is_some_and(owner::transient) {
            tokio::time::sleep(std::time::Duration::from_millis(100)).await;
            attempt = ProtectionParticipant::join(&location).await;
        }
        match attempt {
            Ok(participant) => {
                WITNESS
                    .joins
                    .fetch_add(1, std::sync::atomic::Ordering::Relaxed);
                let marks = !participant.acknowledged();
                let participant = std::sync::Arc::new(participant);
                let slot = if matches!(location, owner::Location::Postgres { .. }) {
                    // Liveness: a dead session is noticed within LIVENESS, and the
                    // next write marks itself and joins again (see pg_owner GRACE).
                    // The task owns the participant: its session ends with the task.
                    let weak = std::sync::Arc::downgrade(&participant);
                    let store = self.clone();
                    tokio::spawn(async move {
                        loop {
                            tokio::time::sleep(pg_owner::LIVENESS).await;
                            if !participant.probe().await {
                                // Tell any owner now: its next check sees the marker.
                                let _ = store.request_protection_bump_marker_now().await;
                                break;
                            }
                        }
                    });
                    WriterSlot::Weak(weak)
                } else {
                    WriterSlot::Strong(participant)
                };
                *writer
                    .participant
                    .lock()
                    .unwrap_or_else(std::sync::PoisonError::into_inner) = Some(slot);
                *writer
                    .retry_after
                    .lock()
                    .unwrap_or_else(std::sync::PoisonError::into_inner) = None;
                marks
            }
            Err(error) => {
                let transient = owner::transient(&error);
                note_join_failure(&error, transient);
                *writer
                    .retry_after
                    .lock()
                    .unwrap_or_else(std::sync::PoisonError::into_inner) = Some(
                    std::time::Instant::now()
                        + if transient {
                            RETRY_TRANSIENT
                        } else {
                            RETRY_PERMANENT
                        },
                );
                true
            }
        }
    }
    /// The writers marker (see [`WRITERS_MARKER`]); `None` when never bumped.
    /// One indexed read; owners call it on their ownership check, never on a request.
    pub async fn request_protection_writers_marker(&self) -> Result<Option<String>, StoreError> {
        let rows = q("SELECT value FROM settings WHERE key='request-protection:unjoined-writes'")
            .fetch_all(&self.backend)
            .await?;
        Ok(rows.first().map(|row| row.get_string("value")))
    }
    /// Read only an existing high-confidence source action before authentication.
    /// This performs one indexed lookup, never admission, expiry cleanup, audit,
    /// state revision, inventory allocation or budget accounting.
    pub async fn request_protection_probe_decision(
        &self,
        kind: &str,
        value: &str,
        policy: &Policy,
        now: i64,
    ) -> Result<Decision, StoreError> {
        if !policy.valid() || now < 0 {
            return Err(corrupt());
        }
        if policy.adaptive_mode == Mode::Off {
            return Ok(Decision::default());
        }
        let key = self.request_protection_subject(kind, value)?;
        let rows = q("SELECT state_json,subject_kind,expires_at FROM request_protection_subject WHERE subject_key=?1")
            .bind(&key)
            .fetch_all(&self.backend)
            .await?;
        let Some(row) = rows.first() else {
            return Ok(Decision::default());
        };
        if row.get_string("subject_kind") != kind {
            return Err(corrupt());
        }
        if row.get_i64("expires_at") <= now {
            return Ok(Decision::default());
        }
        Ok(load(&row.get_string("state_json"), now)?.probe_decision(policy, now))
    }
    /// `None` charges admission once; `Some` records one typed completion signal.
    /// Disabled policies and ignored responses perform no durable reads or writes.
    pub async fn request_protection(
        &self,
        kind: &str,
        value: &str,
        policy: &Policy,
        now: i64,
        signal: Option<Signal>,
    ) -> Result<ProtectionOutcome, StoreError> {
        self.request_protection_with_country(kind, value, policy, now, signal, None)
            .await
    }
    /// Source country is trusted lookup metadata, not an identity. Aggregated
    /// account/admin subjects ignore it; unavailable lookups preserve prior data.
    pub async fn request_protection_with_country(
        &self,
        kind: &str,
        value: &str,
        policy: &Policy,
        now: i64,
        signal: Option<Signal>,
        country: Option<&str>,
    ) -> Result<ProtectionOutcome, StoreError> {
        self.request_protection_with_source(
            kind,
            value,
            policy,
            now,
            signal,
            ProtectionSource { country, ip: None },
        )
        .await
    }
    /// The row keeps its last known source, while each decision event records
    /// only the source actually available for that observation.
    pub async fn request_protection_with_source(
        &self,
        kind: &str,
        value: &str,
        policy: &Policy,
        now: i64,
        signal: Option<Signal>,
        source: ProtectionSource<'_>,
    ) -> Result<ProtectionOutcome, StoreError> {
        let Some(prepared) =
            self.prepare_request_protection(kind, value, policy, now, signal, source)?
        else {
            return Ok(empty_protection_outcome());
        };
        let marks = self.writer_marks().await;
        let mut tx = self.backend.begin().await?;
        if marks {
            bump_writers_marker(&mut tx).await?;
        }
        let outcome = self
            .apply_request_protection(&mut tx, kind, policy, now, signal, source, prepared)
            .await?;
        tx.commit().await?;
        Ok(outcome)
    }

    /// Apply a bounded ordered group under one SQLite writer transaction.
    /// Decisions and transition audits use exactly the ordinary evaluator, in
    /// input order. No result is returned before the shared commit succeeds;
    /// any storage failure rolls back the whole group. This is not a cached
    /// allow, a relaxed budget, or an asynchronous outcome write.
    /// PostgreSQL callers retain their ordinary per-subject transaction path.
    pub async fn request_protection_sqlite_batch(
        &self,
        requests: &[ProtectionObservation<'_>],
    ) -> Result<Vec<ProtectionOutcome>, StoreError> {
        Ok(self
            .request_protection_sqlite_batch_with_state(requests)
            .await?
            .into_iter()
            .map(|(outcome, _)| outcome)
            .collect())
    }

    /// The same ordered group, also returning each subject's committed row
    /// (`None` for an observation that touched no state), so an in-memory
    /// cache can re-seed from what the database now holds.
    pub async fn request_protection_sqlite_batch_with_state(
        &self,
        requests: &[ProtectionObservation<'_>],
    ) -> Result<Vec<(ProtectionOutcome, Option<StoredProtection>)>, StoreError> {
        if !self.uses_sqlite() || requests.len() > 64 {
            return Err(corrupt());
        }
        let marks = self.writer_marks().await;
        self.sqlite_batch(requests, marks, crate::WriteLane::Priority.into())
            .await
    }
    /// The write-behind flush for either backend (see `sqlite_batch` and
    /// `pg_batch`), for a participant that joined when it was created. `lane`
    /// applies to the SQLite group writer; PostgreSQL has no lanes.
    pub async fn request_protection_batch_in(
        &self,
        writer: &ProtectionParticipant,
        requests: &[ProtectionObservation<'_>],
        lane: impl Into<crate::WriteLaneRequest>,
    ) -> Result<Vec<(ProtectionOutcome, Option<StoredProtection>)>, StoreError> {
        if self.uses_sqlite() {
            self.sqlite_batch(requests, !writer.acknowledged(), lane.into())
                .await
        } else {
            self.pg_batch(requests, !writer.acknowledged()).await
        }
    }
    /// `request_protection_sqlite_batch_with_state` for a write-behind
    /// participant, which joined when it was created.
    ///
    /// The group runs on the priority lane of the SQLite group writer
    /// (`MW_SQLITE_WRITER=group`): a write-through of a transition must not wait
    /// behind queued ordinary writes. The timer flush of ordinary observations
    /// uses [`Store::request_protection_sqlite_batch_in`] with the normal lane.
    pub async fn request_protection_sqlite_batch_as(
        &self,
        writer: &ProtectionParticipant,
        requests: &[ProtectionObservation<'_>],
    ) -> Result<Vec<(ProtectionOutcome, Option<StoredProtection>)>, StoreError> {
        self.request_protection_sqlite_batch_in(writer, requests, crate::WriteLane::Priority)
            .await
    }
    /// `request_protection_sqlite_batch_as` on a chosen lane of the SQLite
    /// group writer. Without the writer (`gate`, `off`) the lane changes
    /// nothing: the group is its own transaction, as before.
    pub async fn request_protection_sqlite_batch_in(
        &self,
        writer: &ProtectionParticipant,
        requests: &[ProtectionObservation<'_>],
        lane: impl Into<crate::WriteLaneRequest>,
    ) -> Result<Vec<(ProtectionOutcome, Option<StoredProtection>)>, StoreError> {
        self.sqlite_batch(requests, !writer.acknowledged(), lane.into())
            .await
    }

    /// When every subject of the group has a row, the group is applied set-based:
    /// one SELECT of all rows, the ordinary evaluator in input order in memory
    /// (with each transition's audit event), and one UPDATE of every changed row,
    /// inside one writer transaction. A group with a subject that has no row
    /// keeps the per-observation path, which allocates rows under the inventory
    /// lock and capacity check. Decisions, rows and audit events are the same
    /// either way.
    async fn sqlite_batch(
        &self,
        requests: &[ProtectionObservation<'_>],
        marks: bool,
        lane: crate::WriteLaneRequest,
    ) -> Result<Vec<(ProtectionOutcome, Option<StoredProtection>)>, StoreError> {
        if !self.uses_sqlite() || requests.len() > 64 {
            return Err(corrupt());
        }
        let keyer = self.request_protection_keyer();
        let prepared = requests
            .iter()
            .map(|r| keyer.prepare(r.kind, r.value, r.policy, r.now, r.signal, r.source))
            .collect::<Result<Vec<_>, _>>()?;
        if prepared.iter().all(Option::is_none) {
            return Ok(requests
                .iter()
                .map(|_| (empty_protection_outcome(), None))
                .collect());
        }
        // One write job: a savepoint in the group writer's batch with
        // MW_SQLITE_WRITER=group, otherwise its own transaction, as before.
        crate::backend::write_job!(self.backend, lane, |tx| async {
            if marks {
                bump_writers_marker(tx).await?;
            }
            let outcomes = match set_based_batch(tx, requests, &prepared).await? {
                Some(outcomes) => outcomes,
                None => {
                    let mut outcomes = Vec::with_capacity(requests.len());
                    for (request, prepared) in requests.iter().zip(prepared.iter().cloned()) {
                        outcomes.push(match prepared {
                            Some(prepared) => {
                                let (outcome, stored) = self
                                    .apply_request_protection_with_state(
                                        tx,
                                        request.kind,
                                        request.policy,
                                        request.now,
                                        request.signal,
                                        request.source,
                                        prepared,
                                    )
                                    .await?;
                                (outcome, Some(stored))
                            }
                            None => (empty_protection_outcome(), None),
                        });
                    }
                    outcomes
                }
            };
            Ok::<_, StoreError>(outcomes)
        })
    }

    /// PostgreSQL write-behind flush of a group of at most 64 observations.
    ///
    /// One SELECT of the group's rows (with their revisions), the ordinary
    /// evaluator in input order in memory, and one autocommit
    /// `UPDATE ... FROM json_to_recordset(...) WHERE revision = <read revision>
    /// RETURNING subject_key`: one write statement and one commit per group, and
    /// no row is overwritten that another process changed since the SELECT.
    /// Subjects whose row changed are read and evaluated again (at most three
    /// rounds), so every observation is applied exactly once to the latest row.
    /// The per-observation transactional path (row lock, inventory lock and
    /// capacity check, audit event in the same transaction) takes the
    /// observations of a subject without a row, a group with a transition, a
    /// writer that must bump the marker, and subjects still conflicting after
    /// three rounds.
    async fn pg_batch(
        &self,
        requests: &[ProtectionObservation<'_>],
        marks: bool,
    ) -> Result<Vec<(ProtectionOutcome, Option<StoredProtection>)>, StoreError> {
        if requests.len() > 64 {
            return Err(corrupt());
        }
        let keyer = self.request_protection_keyer();
        let prepared = requests
            .iter()
            .map(|r| keyer.prepare(r.kind, r.value, r.policy, r.now, r.signal, r.source))
            .collect::<Result<Vec<_>, _>>()?;
        let mut outcomes: Vec<Option<(ProtectionOutcome, Option<StoredProtection>)>> = prepared
            .iter()
            .map(|p| p.is_none().then(|| (empty_protection_outcome(), None)))
            .collect();
        let mut todo: Vec<usize> = (0..requests.len())
            .filter(|i| prepared[*i].is_some())
            .collect();
        if marks {
            self.pg_batch_transactional(requests, &prepared, &todo, &mut outcomes, true)
                .await?;
            return Ok(outcomes
                .into_iter()
                .map(|o| o.expect("every observation answered"))
                .collect());
        }
        for _round in 0..3 {
            if todo.is_empty() {
                break;
            }
            let mut keys: Vec<&str> = todo
                .iter()
                .map(|i| prepared[*i].as_ref().expect("prepared").key.as_str())
                .collect();
            keys.sort_unstable();
            keys.dedup();
            let found = q("SELECT subject_key,subject_kind,state_json,expires_at,revision FROM request_protection_subject WHERE subject_key IN (SELECT value FROM json_array_elements_text(?1::json))")
                .bind(serde_json::to_string(&keys).map_err(|_| corrupt())?)
                .fetch_all(&self.backend)
                .await?;
            if found.len() != keys.len() {
                break; // a subject without a row: transactional path below
            }
            let mut first_now: std::collections::HashMap<&str, i64> = Default::default();
            for i in &todo {
                first_now
                    .entry(prepared[*i].as_ref().expect("prepared").key.as_str())
                    .or_insert(requests[*i].now);
            }
            struct PgRow {
                kind: String,
                state: State,
                expires_at: i64,
                updated_at: i64,
                revision: String,
                outcomes: Vec<usize>,
            }
            let mut rows: std::collections::HashMap<String, PgRow> = Default::default();
            for row in &found {
                let key = row.get_string("subject_key");
                let now = *first_now.get(key.as_str()).ok_or_else(corrupt)?;
                let expires_at = row.get_i64("expires_at");
                let state = if expires_at <= now {
                    State::default()
                } else {
                    load(&row.get_string("state_json"), now)?
                };
                rows.insert(
                    key,
                    PgRow {
                        kind: row.get_string("subject_kind"),
                        state,
                        expires_at,
                        updated_at: 0,
                        revision: row.get_string("revision"),
                        outcomes: Vec::new(),
                    },
                );
            }
            let mut round: Vec<(usize, ProtectionOutcome, StoredProtection)> =
                Vec::with_capacity(todo.len());
            let mut transition = false;
            for i in &todo {
                let (request, prepared) = (&requests[*i], prepared[*i].as_ref().expect("prepared"));
                let row = rows.get_mut(&prepared.key).ok_or_else(corrupt)?;
                if row.kind != request.kind {
                    return Err(corrupt());
                }
                let step = evaluate_protection(
                    &mut row.state,
                    &mut row.expires_at,
                    prepared,
                    request.policy,
                    request.now,
                    request.signal,
                    request.source,
                );
                transition |= step.transition;
                row.updated_at = request.now;
                row.outcomes.push(round.len());
                round.push((
                    *i,
                    ProtectionOutcome {
                        subject_key: prepared.key.clone(),
                        decision: step.decision,
                        snapshot: row.state.snapshot(),
                        revision: String::new(),
                    },
                    StoredProtection {
                        state: row.state.clone(),
                        expires_at: row.expires_at,
                        revision: String::new(),
                    },
                ));
            }
            if transition {
                break; // its audit event commits with it: transactional path below
            }
            let mut updates = Vec::with_capacity(rows.len());
            let mut new_revisions: std::collections::HashMap<&str, String> = Default::default();
            for (key, row) in &rows {
                let json = serde_json::to_string(&row.state).map_err(|_| corrupt())?;
                if json.len() > MAX_STATE_BYTES {
                    return Err(corrupt());
                }
                let rev = revision();
                updates.push(serde_json::json!({"k":key,"s":json,"u":row.updated_at,"e":row.expires_at,"r":rev,"o":row.revision}));
                new_revisions.insert(key.as_str(), rev);
            }
            let written = q("UPDATE request_protection_subject AS t SET state_json=u.s,updated_at=u.u,expires_at=u.e,revision=u.r FROM json_to_recordset(?1::json) AS u(k text,s text,u bigint,e bigint,r text,o text) WHERE t.subject_key=u.k AND t.revision=u.o RETURNING t.subject_key")
                .bind(serde_json::Value::Array(updates).to_string())
                .fetch_all(&self.backend)
                .await?;
            let written: std::collections::HashSet<String> = written
                .iter()
                .map(|row| row.get_string("subject_key"))
                .collect();
            if written.len() < rows.len() {
                // Another writer changed a row since the SELECT: an owner must stop
                // owning (it may be a process that never joined the witness).
                WITNESS
                    .cas_conflicts
                    .fetch_add(1, std::sync::atomic::Ordering::Relaxed);
            }
            for (i, mut outcome, mut stored) in round {
                if written.contains(&outcome.subject_key) {
                    let rev = new_revisions
                        .get(outcome.subject_key.as_str())
                        .cloned()
                        .unwrap_or_default();
                    outcome.revision.clone_from(&rev);
                    stored.revision = rev;
                    outcomes[i] = Some((outcome, Some(stored)));
                }
            }
            todo.retain(|i| outcomes[*i].is_none());
        }
        if !todo.is_empty() {
            self.pg_batch_transactional(requests, &prepared, &todo, &mut outcomes, false)
                .await?;
        }
        Ok(outcomes
            .into_iter()
            .map(|o| o.expect("every observation answered"))
            .collect())
    }
    /// The per-observation path for `indices`, in one transaction.
    async fn pg_batch_transactional(
        &self,
        requests: &[ProtectionObservation<'_>],
        prepared: &[Option<PreparedProtection>],
        indices: &[usize],
        outcomes: &mut [Option<(ProtectionOutcome, Option<StoredProtection>)>],
        marks: bool,
    ) -> Result<(), StoreError> {
        let mut tx = self.backend.begin().await?;
        if marks {
            bump_writers_marker(&mut tx).await?;
        }
        let mut answered = Vec::with_capacity(indices.len());
        for i in indices {
            let (request, prepared) = (&requests[*i], prepared[*i].clone().expect("prepared"));
            let (outcome, stored) = self
                .apply_request_protection_with_state(
                    &mut tx,
                    request.kind,
                    request.policy,
                    request.now,
                    request.signal,
                    request.source,
                    prepared,
                )
                .await?;
            answered.push((*i, outcome, stored));
        }
        tx.commit().await?;
        for (i, outcome, stored) in answered {
            outcomes[i] = Some((outcome, Some(stored)));
        }
        Ok(())
    }

    /// Validate one observation without any storage access. `None` means the
    /// observation touches no state (policy off or an ignored signal).
    pub fn request_protection_prepare(
        &self,
        kind: &str,
        value: &str,
        policy: &Policy,
        now: i64,
        signal: Option<Signal>,
        source: ProtectionSource<'_>,
    ) -> Result<Option<PreparedProtection>, StoreError> {
        self.prepare_request_protection(kind, value, policy, now, signal, source)
    }

    /// One indexed read of a subject row, with the same kind and state
    /// validation as the transactional path. `None` when no row exists.
    pub async fn request_protection_load(
        &self,
        key: &str,
        kind: &str,
        now: i64,
    ) -> Result<Option<StoredProtection>, StoreError> {
        let rows = q("SELECT state_json,subject_kind,expires_at,revision FROM request_protection_subject WHERE subject_key=?1")
            .bind(key).fetch_all(&self.backend).await?;
        let Some(row) = rows.first() else {
            return Ok(None);
        };
        if row.get_string("subject_kind") != kind {
            return Err(corrupt());
        }
        let expires_at = row.get_i64("expires_at");
        let state = if expires_at <= now {
            State::default()
        } else {
            load(&row.get_string("state_json"), now)?
        };
        Ok(Some(StoredProtection {
            state,
            expires_at,
            revision: row.get_string("revision"),
        }))
    }

    fn prepare_request_protection(
        &self,
        kind: &str,
        value: &str,
        policy: &Policy,
        now: i64,
        signal: Option<Signal>,
        source: ProtectionSource<'_>,
    ) -> Result<Option<PreparedProtection>, StoreError> {
        if !policy.valid() || now < 0 {
            return Err(corrupt());
        }
        self.request_protection_keyer()
            .prepare(kind, value, policy, now, signal, source)
    }

    #[allow(clippy::too_many_arguments)]
    async fn apply_request_protection(
        &self,
        tx: &mut Tx,
        kind: &str,
        policy: &Policy,
        now: i64,
        signal: Option<Signal>,
        source: ProtectionSource<'_>,
        prepared: PreparedProtection,
    ) -> Result<ProtectionOutcome, StoreError> {
        Ok(self
            .apply_request_protection_with_state(tx, kind, policy, now, signal, source, prepared)
            .await?
            .0)
    }

    #[allow(clippy::too_many_arguments)]
    async fn apply_request_protection_with_state(
        &self,
        tx: &mut Tx,
        kind: &str,
        policy: &Policy,
        now: i64,
        signal: Option<Signal>,
        source: ProtectionSource<'_>,
        prepared: PreparedProtection,
    ) -> Result<(ProtectionOutcome, StoredProtection), StoreError> {
        let key = prepared.key.clone();
        // An existing subject uses its own row lock; independent PostgreSQL
        // subjects need not serialize every request through one global lock.
        let locked =
            q("UPDATE request_protection_subject SET revision=revision WHERE subject_key=?1")
                .bind(&key)
                .execute_tx(tx)
                .await?;
        if locked == 0 {
            inventory_lock(tx).await?;
            q("DELETE FROM request_protection_subject WHERE subject_key IN (SELECT subject_key FROM request_protection_subject WHERE expires_at<=?1 ORDER BY expires_at LIMIT 128)").bind(now).execute_tx(tx).await?;
            let present =
                q("SELECT subject_key FROM request_protection_subject WHERE subject_key=?1")
                    .bind(&key)
                    .fetch_all_tx(tx)
                    .await?;
            if present.is_empty() {
                let count = q("SELECT COUNT(*) AS n FROM request_protection_subject")
                    .fetch_all_tx(tx)
                    .await?[0]
                    .get_i64("n");
                if count >= SUBJECT_CAPACITY {
                    return Err(StoreError::Corrupt(
                        "request protection capacity reached".into(),
                    ));
                }
                let empty = serde_json::to_string(&State::default()).map_err(|_| corrupt())?;
                q("INSERT INTO request_protection_subject(subject_key,subject_kind,state_json,updated_at,expires_at,revision) VALUES(?1,?2,?3,?4,?5,?6)").bind(&key).bind(kind).bind(empty).bind(now).bind(now.saturating_add(i64::from(policy.retention_secs()))).bind(revision()).execute_tx(tx).await?;
            }
            // A concurrent first writer may have inserted it while we waited
            // for inventory admission. Lock that row before reading its state.
            q("UPDATE request_protection_subject SET revision=revision WHERE subject_key=?1")
                .bind(&key)
                .execute_tx(tx)
                .await?;
        }
        let rows=q("SELECT state_json,subject_kind,expires_at FROM request_protection_subject WHERE subject_key=?1").bind(&key).fetch_all_tx(tx).await?;
        let row = rows.first().ok_or_else(corrupt)?;
        if row.get_string("subject_kind") != kind {
            return Err(corrupt());
        }
        let mut expires = row.get_i64("expires_at");
        let mut state = if expires <= now {
            State::default()
        } else {
            load(&row.get_string("state_json"), now)?
        };
        let ProtectionStep {
            decision,
            transition,
        } = evaluate_protection(
            &mut state,
            &mut expires,
            &prepared,
            policy,
            now,
            signal,
            source,
        );
        let snapshot = state.snapshot();
        let rev = revision();
        let json = serde_json::to_string(&state).map_err(|_| corrupt())?;
        if json.len() > MAX_STATE_BYTES {
            return Err(corrupt());
        }
        q("UPDATE request_protection_subject SET state_json=?1,updated_at=?2,expires_at=?3,revision=?4 WHERE subject_key=?5").bind(json).bind(now).bind(expires).bind(&rev).bind(&key).execute_tx(tx).await?;
        if transition {
            let mut event_snapshot = snapshot.clone();
            event_snapshot.source_ip = prepared.observed_ip;
            audit(
                tx,
                &key,
                kind,
                now,
                AuditDecision {
                    code: reason(decision.reason),
                    action: if decision.action == Action::Block {
                        "block"
                    } else {
                        "throttle"
                    },
                    enforced: decision.enforced,
                    retry: decision.retry_after_secs,
                },
                &event_snapshot,
                Some(policy),
            )
            .await?;
        }
        Ok((
            ProtectionOutcome {
                subject_key: key,
                decision,
                snapshot,
                revision: rev.clone(),
            },
            StoredProtection {
                state,
                expires_at: expires,
                revision: rev,
            },
        ))
    }
    /// Live row totals `(subjects, events)` for the admin pagination controls.
    pub async fn request_protection_totals(&self, now: i64) -> Result<(i64, i64), StoreError> {
        let subjects =
            q("SELECT COUNT(*) AS n FROM request_protection_subject WHERE expires_at>?1")
                .bind(now)
                .fetch_all(&self.backend)
                .await?[0]
                .get_i64("n");
        let events = q("SELECT COUNT(*) AS n FROM request_protection_event WHERE observed_at>?1 AND observed_at<=?2")
            .bind(now.saturating_sub(EVENT_RETENTION_SECS))
            .bind(now)
            .fetch_all(&self.backend)
            .await?[0]
            .get_i64("n");
        Ok((subjects, events))
    }
    pub async fn request_protection_rows(
        &self,
        now: i64,
        before: Option<(i64, &str)>,
        limit: usize,
    ) -> Result<Vec<ProtectionRow>, StoreError> {
        self.prune_request_protection(now).await?;
        // Most recently updated first; the key breaks ties so paging is stable.
        let (at, key) = before.unwrap_or((i64::MAX, ""));
        let rows=q("SELECT subject_key,subject_kind,state_json,updated_at,expires_at,revision FROM request_protection_subject WHERE expires_at>?1 AND (updated_at<?2 OR (updated_at=?2 AND subject_key<?3)) ORDER BY updated_at DESC,subject_key DESC LIMIT ?4").bind(now).bind(at).bind(key).bind(limit.clamp(1,250) as i64).fetch_all(&self.backend).await?;
        rows.iter()
            .map(|row| {
                Ok(ProtectionRow {
                    subject_key: row.get_string("subject_key"),
                    subject_kind: row.get_string("subject_kind"),
                    updated_at: row.get_i64("updated_at"),
                    expires_at: row.get_i64("expires_at"),
                    revision: row.get_string("revision"),
                    snapshot: load(&row.get_string("state_json"), now)?.snapshot(),
                })
            })
            .collect()
    }
    pub async fn clear_request_protection(
        &self,
        key: &str,
        expected: &str,
        now: i64,
    ) -> Result<bool, StoreError> {
        let marks = self.writer_marks().await;
        self.clear_unjoined(key, expected, now, marks).await
    }
    /// `clear_request_protection` for a write-behind participant.
    pub async fn clear_request_protection_as(
        &self,
        writer: &ProtectionParticipant,
        key: &str,
        expected: &str,
        now: i64,
    ) -> Result<bool, StoreError> {
        self.clear_unjoined(key, expected, now, !writer.acknowledged())
            .await
    }
    async fn clear_unjoined(
        &self,
        key: &str,
        expected: &str,
        now: i64,
        marks: bool,
    ) -> Result<bool, StoreError> {
        let mut tx = self.backend.begin().await?;
        if marks {
            bump_writers_marker(&mut tx).await?;
        }
        q("UPDATE request_protection_subject SET revision=revision WHERE subject_key=?1")
            .bind(key)
            .execute_tx(&mut tx)
            .await?;
        let rows=q("SELECT subject_kind,state_json,revision FROM request_protection_subject WHERE subject_key=?1").bind(key).fetch_all_tx(&mut tx).await?;
        let Some(row) = rows.first() else {
            return Ok(false);
        };
        if row.get_string("revision") != expected {
            return Ok(false);
        }
        let subject_kind = row.get_string("subject_kind");
        let mut snapshot = load(&row.get_string("state_json"), now)?.snapshot();
        if matches!(subject_kind.as_str(), "account" | "admin") {
            snapshot.source_ip = None;
        }
        audit(
            &mut tx,
            key,
            &subject_kind,
            now,
            AuditDecision {
                code: "manual-clear",
                action: "cleared",
                enforced: false,
                retry: 0,
            },
            &snapshot,
            None,
        )
        .await?;
        q("DELETE FROM request_protection_subject WHERE subject_key=?1")
            .bind(key)
            .execute_tx(&mut tx)
            .await?;
        tx.commit().await?;
        Ok(true)
    }
}
