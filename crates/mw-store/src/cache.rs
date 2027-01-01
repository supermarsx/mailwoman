//! V1 message-cache repository (plan §2.3) layered over the existing [`Store`].
//!
//! These methods back `mw-engine`'s sync engine and JMAP surface: configured
//! accounts, mailbox/folder state, the cached message index keyed by
//! `(account, mailbox, UIDVALIDITY, UID)`, sealed bodies/envelopes, JWZ thread
//! roots, the POP3 UIDL set, and per-mailbox sync cursors.
//!
//! Design constraint (plan §1.9, §5): `mw-store` must **not** depend on
//! `mw-engine` (that would cycle — `mw-engine` depends on `mw-store`). So every
//! engine-owned value crosses this seam as an **opaque** primitive: flags as a
//! JSON `&str`, the sync cursor as a JSON `&str`, mailbox role as a plain
//! string, the envelope as raw bytes. The store assigns the opaque
//! `stable_id`/`thread_id`/`blob_ref` tokens and never interprets engine JSON.
//!
//! Stable-id scheme (plan §1.6): `stable_id` is an opaque random 256-bit token
//! (`seal::random_token`), allocated once when a message is first seen and
//! preserved across re-sync. On UIDVALIDITY change the same token is carried to
//! the message's new `(uidvalidity, uid)` by matching
//! `(message_id, internaldate, size)` within the mailbox.

use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet};

// As in header_envelope, + prevents SQLite from scanning the account index
// for bounded ID batches. Account columns and bound values are both TEXT.
const MESSAGE_MEMBERSHIP_SELECTS: [&str; 3] = [
    "SELECT stable_id, mailbox_id, flags_json FROM messages WHERE stable_id=?2 AND account_id=?1",
    "SELECT stable_id, mailbox_id, flags_json FROM messages WHERE +account_id=?1 AND stable_id IN (SELECT value FROM json_each(?2))",
    "SELECT stable_id, mailbox_id, flags_json FROM messages WHERE account_id=?1 AND stable_id IN (SELECT value FROM json_array_elements_text(?2::json))",
];

#[cfg(test)]
#[path = "message_ingest_history_tests.rs"]
mod ingest_history_tests;
#[cfg(test)]
#[path = "message_delete_source_tests.rs"]
mod message_delete_source_tests;

#[cfg(test)]
#[path = "message_batch_ownership_tests.rs"]
mod batch_ownership_tests;
#[cfg(test)]
#[path = "hot_route_read_tests.rs"]
mod hot_route_read_tests;
#[cfg(test)]
#[path = "message_meta_projection_tests.rs"]
mod message_meta_projection_tests;

#[path = "message_body_batch.rs"]
mod message_body_batch;

const MESSAGE_BODY_EXPIRED_SQL: &str = "SELECT m.stable_id FROM messages m JOIN message_body_cache_lease l ON l.stable_id=m.stable_id WHERE m.account_id=?1 AND m.mailbox_id=?2 AND m.uidvalidity=?3 AND m.uid=?4 AND m.blob_ref IS NULL AND l.blob_ref=?5 AND l.uidvalidity=m.uidvalidity AND l.uid=m.uid";
const ACCOUNT_MAILBOXES_SQL: &str = "SELECT a.username AS account_username, CASE WHEN a.backend_kind='ews' THEN 'ews' ELSE a.kind END AS account_kind, m.id, m.account_id, m.name, m.role, m.uidvalidity, m.uidnext, m.highestmodseq, m.total, m.unread, m.parent_id
    FROM accounts a LEFT JOIN mailboxes m ON m.account_id=a.id WHERE a.id=?1";
pub(crate) const FOCUS_SENT_SQL: &str =
    "WITH sent AS (SELECT id FROM mailboxes WHERE account_id=?1 AND role='sent' ORDER BY name LIMIT 1),
     page AS (SELECT m.stable_id,m.thread_id,m.account_id,m.internaldate,m.uid FROM messages m
              WHERE m.mailbox_id=(SELECT id FROM sent)
              ORDER BY m.internaldate DESC NULLS LAST,m.uid DESC,m.stable_id LIMIT ?2)
     SELECT s.id AS sent_id,p.stable_id,CASE WHEN p.account_id=?1 THEN p.thread_id END AS owned_thread_id,
            p.internaldate,p.uid
     FROM sent s LEFT JOIN page p ON 1=1";

use chrono::Utc;

use crate::backend::Dialect;
use crate::focus_contacts::SentRecipients;
use crate::{Row, Store, StoreError, q, seal};

/// Effective upstream kind, including providers projected from backend_kind.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AccountKind {
    Imap,
    Pop3,
    /// Effective provider kind projected from the additive backend discriminator.
    Ews,
}

impl AccountKind {
    pub(crate) fn as_str(self) -> &'static str {
        match self {
            AccountKind::Imap => "imap",
            AccountKind::Pop3 => "pop3",
            AccountKind::Ews => "ews",
        }
    }

    fn parse(s: &str) -> Result<Self, StoreError> {
        match s {
            "imap" => Ok(AccountKind::Imap),
            "pop3" => Ok(AccountKind::Pop3),
            "ews" => Ok(AccountKind::Ews),
            other => Err(StoreError::Corrupt(format!(
                "unknown account kind {other:?}"
            ))),
        }
    }
}

/// Parameters to create a configured account. Credentials are sealed with the
/// existing [`crate::ServerKey`]; only `username` is stored in the clear (it is
/// already visible in the session and needed for reconnect/display).
#[derive(Debug, Clone)]
pub struct NewAccount<'a> {
    pub kind: AccountKind,
    pub host: &'a str,
    pub port: u16,
    pub tls: &'a str,
    pub username: &'a str,
    /// Opaque JSON the engine owns (leave-on-server policy, poll interval, …).
    pub sync_policy_json: &'a str,
}

/// A configured account row (credentials are never returned here — use
/// [`Store::account_credentials`]).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Account {
    pub id: String,
    pub kind: AccountKind,
    pub host: String,
    pub port: u16,
    pub tls: String,
    pub username: String,
    pub sync_policy_json: String,
}

/// Upsert parameters for a mailbox/folder, keyed by `(account, name,
/// uidvalidity)`.
#[derive(Debug, Clone)]
pub struct MailboxUpsert<'a> {
    pub account_id: &'a str,
    pub name: &'a str,
    /// Special-use role as an opaque lowercase string (engine maps to/from
    /// `mw_jmap::Mailbox.role`); `None` for an ordinary folder.
    pub role: Option<&'a str>,
    pub uidvalidity: u32,
    pub uidnext: u32,
    pub highestmodseq: u64,
    /// The server's own MESSAGES / UNSEEN figures (STATUS), stored as
    /// `upstream_total` / `upstream_unseen`. They never write
    /// [`Mailbox::total`] / [`Mailbox::unread`], which count cached rows and
    /// are maintained only by the row writes themselves (t50hp-e26).
    pub total: u32,
    pub unread: u32,
    pub parent_id: Option<&'a str>,
}

/// A mailbox/folder row.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Mailbox {
    pub id: String,
    pub account_id: String,
    pub name: String,
    pub role: Option<String>,
    pub uidvalidity: u32,
    pub uidnext: u32,
    pub highestmodseq: u64,
    /// Messages cached in this folder, and how many of them are unread
    /// (flags without `Seen`, see `flags_json_is_unread`). Exact: every write
    /// that inserts, deletes, moves or re-flags a row adjusts them in the same
    /// transaction, and a sync's STATUS never overwrites them (t50hp-e26).
    pub total: u32,
    pub unread: u32,
    pub parent_id: Option<String>,
}

/// A page and its counters observed together for one owned mailbox.
pub struct OwnedMailboxPage {
    pub ids: Vec<String>,
    pub total: u64,
    pub unread: Option<u64>,
    pub counters: crate::SessionStateCounters,
}

/// Message coordinates and local metadata observed with an owned mailbox page.
/// Header envelopes are loaded separately so a warm page can use its cache.
pub struct OwnedMailboxListPage {
    pub page: OwnedMailboxPage,
    pub messages: Vec<OwnedMailboxListMessage>,
    pub zero_access: bool,
}

pub struct OwnedMailboxListMessage {
    pub message: Message,
    pub meta: Option<crate::StoredMeta>,
    pub data_revision: Option<String>,
}

pub struct AccountMailboxSnapshot {
    pub username: String,
    pub mailboxes: Vec<Mailbox>,
    pub counters: Option<crate::SessionStateCounters>,
    pub synced: HashSet<String>,
    pub saved_searches: Vec<crate::SavedSearchRow>,
    pub settings_revision: crate::settings_policy::SettingsReadRevision,
}

/// Upsert parameters for one cached message.
#[derive(Debug, Clone)]
pub struct MessageUpsert<'a> {
    pub account_id: &'a str,
    pub mailbox_id: &'a str,
    pub uid: u32,
    pub uidvalidity: u32,
    pub message_id: Option<&'a str>,
    pub thread_id: Option<&'a str>,
    /// INTERNALDATE as RFC3339 (used for sort + identity match).
    pub internaldate: Option<&'a str>,
    pub size: u64,
    /// Opaque JSON array of flags the engine owns.
    pub flags_json: &'a str,
    /// Parsed-envelope plaintext, sealed at rest here (`None` leaves it unset).
    pub envelope: Option<&'a [u8]>,
    /// Reference into `bodies` for the sealed raw/parsed body, if stored.
    pub blob_ref: Option<&'a str>,
}

/// A cached message row (envelope bytes fetched separately via
/// [`Store::get_envelope`] so listing stays cheap).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Message {
    pub stable_id: String,
    pub account_id: String,
    pub mailbox_id: String,
    pub uid: u32,
    pub uidvalidity: u32,
    pub message_id: Option<String>,
    pub thread_id: Option<String>,
    pub internaldate: Option<String>,
    pub size: u64,
    pub flags_json: String,
    pub blob_ref: Option<String>,
    /// Authoritative opaque cache identity, changed transactionally by database triggers.
    pub cache_revision: String,
}

/// Transactional result of a cached-body ingest. Cache-only replays need not
/// advance the client-visible mail change log.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct MessageIngestOutcome {
    pub stable_id: String,
    pub existed: bool,
    pub changed: bool,
    /// The Email state of the change row this ingest wrote, when it wrote one.
    pub email_state: Option<u64>,
    /// Role of the target mailbox, read by the owner check inside the
    /// transaction (`None` for opaque provider ids and for a mailbox without
    /// a role).
    pub mailbox_role: Option<String>,
    /// The thread id the row was written with.
    pub thread_id: Option<String>,
}

/// Thread assignment made inside the ingest transaction, so the `threads` row
/// commits with the message (or not at all) instead of in a commit of its own.
#[derive(Clone, Copy)]
pub struct IngestThread<'a> {
    /// JWZ root Message-ID computed by the engine.
    pub root: &'a str,
    /// The root is a Message-ID this process generated for this message, so a
    /// row for it normally does not exist: insert first, read only on conflict.
    pub generated_root: bool,
    /// Encodes the envelope for a thread id. Called only when the resolved id
    /// differs from the candidate in `MessageUpsert::thread_id`.
    pub envelope_for: &'a (dyn Fn(&str) -> Vec<u8> + Send + Sync),
}

impl IngestThread<'_> {
    /// A fresh thread id, as [`Store::assign_thread`] makes for a new root.
    pub fn new_thread_id() -> String {
        seal::random_token()
    }
}

/// What `put_body_tx` established about the body in this transaction.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum BodyCheck {
    /// Nothing: the message write checks the body itself.
    Unchecked,
    /// The account's body row exists in this transaction, and the per-account
    /// lock is held. `inserted`: this transaction wrote it, so no collection
    /// candidate can exist for it (`body_gc_candidate` references `bodies`).
    Ensured { inserted: bool },
}

/// The thread id for `thread.root` inside the ingest transaction: the existing
/// row's id, or `candidate` inserted as a new row. Same result as
/// [`Store::assign_thread`], without a commit of its own. On PostgreSQL the
/// caller holds the per-account body lock, which every ingest and every
/// message delete of the account also takes, so the read and the insert do
/// not race a writer of the same account.
async fn resolve_thread_tx(
    tx: &mut crate::backend::Tx,
    account_id: &str,
    thread: &IngestThread<'_>,
    candidate: Option<&str>,
) -> Result<String, StoreError> {
    let generated;
    let candidate = match candidate {
        Some(candidate) => candidate,
        None => {
            generated = seal::random_token();
            &generated
        }
    };
    let select = async |tx: &mut crate::backend::Tx| {
        q("SELECT thread_id FROM threads WHERE account_id = ?1 AND root_message_id = ?2")
            .bind(account_id)
            .bind(thread.root)
            .fetch_opt_scalar_string_tx(tx)
            .await
    };
    if !thread.generated_root
        && let Some(existing) = select(tx).await?
    {
        return Ok(existing);
    }
    let inserted = q(
        "INSERT INTO threads (thread_id, account_id, root_message_id) VALUES (?1, ?2, ?3)
         ON CONFLICT(account_id, root_message_id) DO NOTHING RETURNING thread_id",
    )
    .bind(candidate)
    .bind(account_id)
    .bind(thread.root)
    .fetch_all_tx(tx)
    .await?;
    if let Some(row) = inserted.first() {
        return Ok(row.get_string("thread_id"));
    }
    select(tx)
        .await?
        .ok_or_else(|| StoreError::Corrupt("thread row vanished during ingest".into()))
}

struct OpaqueIngestTarget {
    uid: u32,
    previous_alias: Option<String>,
    message: Option<Row>,
}

/// How many odd UIDs after the derived one an engine-local ingest tries.
const LOCAL_UID_PROBES: u32 = 64;

/// A UID free at `(account, mailbox, uidvalidity 0)` for the row `stable_id`
/// moving there, starting at `seed` (t134). A move that has no server-assigned
/// UID keeps the row engine-local rather than guessing a server UID, and two
/// moved rows whose seeds collide get different UIDs instead of failing on the
/// unique index. The row's own coordinate counts as free. The caller holds the
/// account lock (PostgreSQL advisory lock, SQLite single writer).
pub(crate) async fn free_local_uid(
    tx: &mut crate::backend::Tx,
    account_id: &str,
    mailbox_id: &str,
    stable_id: &str,
    seed: u32,
) -> Result<u32, StoreError> {
    let mut uid = if seed == 0 { 1 } else { seed };
    for _ in 0..LOCAL_UID_PROBES {
        let holder = q("SELECT stable_id FROM messages
             WHERE account_id = ?1 AND mailbox_id = ?2 AND uidvalidity = 0 AND uid = ?3")
        .bind(account_id)
        .bind(mailbox_id)
        .bind(i64::from(uid))
        .fetch_opt_scalar_string_tx(tx)
        .await?;
        match holder {
            None => return Ok(uid),
            Some(id) if id == stable_id => return Ok(uid),
            Some(_) => uid = uid.wrapping_add(2) | 1,
        }
    }
    Err(StoreError::Corrupt(
        "no free local UID in the mailbox".into(),
    ))
}

/// The coordinate for an engine-local message (uidvalidity 0: a local draft
/// or Sent copy, an `Email/import`, a POP3 message). Its UID is derived from
/// a 31-bit hash (Message-ID, bytes or UIDL), so two different messages can
/// derive the same one (t134). The row found there is this message only when
/// its Message-ID and size match; otherwise the next odd UID is tried, so a
/// different message is never written over that row. A re-ingest of the same
/// message walks the same sequence and finds its own row again. Callers hold
/// the account's ingest lock, so the free slot cannot be taken concurrently.
/// UIDs stay odd, hence non-zero, and within 32 bits.
async fn local_ingest_target(
    tx: &mut crate::backend::Tx,
    m: &MessageUpsert<'_>,
) -> Result<(u32, Option<Row>), StoreError> {
    let mut uid = m.uid;
    for _ in 0..LOCAL_UID_PROBES {
        let row = q(
            "SELECT stable_id, flags_json, message_id, size FROM messages
             WHERE account_id = ?1 AND mailbox_id = ?2 AND uidvalidity = 0 AND uid = ?3",
        )
        .bind(m.account_id)
        .bind(m.mailbox_id)
        .bind(i64::from(uid))
        .fetch_all_tx(tx)
        .await?
        .into_iter()
        .next();
        match row {
            None => return Ok((uid, None)),
            Some(row)
                if row.get_opt_string("message_id").as_deref() == m.message_id
                    && row.get_i64("size") == to_i64(m.size) =>
            {
                return Ok((uid, Some(row)));
            }
            Some(_) => uid = uid.wrapping_add(2) | 1,
        }
    }
    Err(StoreError::Corrupt(
        "no free local UID in the mailbox".into(),
    ))
}

async fn opaque_ingest_target(
    tx: &mut crate::backend::Tx,
    m: &MessageUpsert<'_>,
    opaque_id: &str,
) -> Result<OpaqueIngestTarget, StoreError> {
    let alias = q("SELECT p.stable_id, m.mailbox_id FROM pop3_uidl p
        LEFT JOIN messages m ON m.stable_id=p.stable_id AND m.account_id=p.account_id
                            AND m.uidvalidity=0
        WHERE p.account_id=?1 AND p.uidl=?2")
    .bind(m.account_id)
    .bind(opaque_id)
    .fetch_all_tx(tx)
    .await?
    .into_iter()
    .next();
    let previous_alias = alias.as_ref().map(|row| row.get_string("stable_id"));
    let source = alias
        .as_ref()
        .and_then(|row| row.get_opt_string("mailbox_id"));
    let source_mailbox = source.as_deref().unwrap_or(m.mailbox_id);
    let expected_mailboxes = if source_mailbox == m.mailbox_id { 1 } else { 2 };
    if crate::publication_mutations::lock_mailboxes(tx, m.account_id, source_mailbox, m.mailbox_id)
        .await?
        != expected_mailboxes
    {
        return Err(StoreError::NotFound);
    }

    let message = if let (Some(stable_id), Some(source)) = (&previous_alias, &source) {
        Some(
            q("SELECT stable_id, mailbox_id, uid, flags_json FROM messages
                WHERE account_id=?1 AND stable_id=?2 AND mailbox_id=?3 AND uidvalidity=0")
            .bind(m.account_id)
            .bind(stable_id)
            .bind(source)
            .fetch_all_tx(tx)
            .await?
            .into_iter()
            .next()
            .ok_or(StoreError::SourceChanged)?,
        )
    } else {
        None
    };
    if source.as_deref() == Some(m.mailbox_id)
        && let Some(existing) = &message
    {
        return Ok(OpaqueIngestTarget {
            uid: u32_from(existing, "uid"),
            previous_alias,
            message,
        });
    }

    // The destination lock makes probing and insertion one allocation. An
    // occupied numeric coordinate never establishes opaque provider identity.
    for probe in 0..128 {
        let uid = (m.uid | 1).wrapping_add(probe * 2);
        let occupied = q("SELECT stable_id FROM messages
             WHERE account_id=?1 AND mailbox_id=?2 AND uidvalidity=0 AND uid=?3")
        .bind(m.account_id)
        .bind(m.mailbox_id)
        .bind(i64::from(uid))
        .fetch_opt_scalar_string_tx(tx)
        .await?
        .is_some();
        if !occupied {
            return Ok(OpaqueIngestTarget {
                uid,
                previous_alias,
                message,
            });
        }
    }
    Err(StoreError::Corrupt(
        "no free pseudo-UID for the opaque message".into(),
    ))
}

async fn publish_opaque_alias(
    tx: &mut crate::backend::Tx,
    account_id: &str,
    opaque_id: &str,
    stable_id: &str,
    previous_alias: Option<&str>,
) -> Result<(), StoreError> {
    let written = if let Some(previous) = previous_alias {
        q("UPDATE pop3_uidl SET stable_id=?3 WHERE account_id=?1 AND uidl=?2 AND stable_id=?4")
            .bind(account_id)
            .bind(opaque_id)
            .bind(stable_id)
            .bind(previous)
            .execute_tx(tx)
            .await?
    } else {
        q(
            "INSERT INTO pop3_uidl(account_id,uidl,stable_id) VALUES (?1,?2,?3)
           ON CONFLICT(account_id,uidl) DO NOTHING",
        )
        .bind(account_id)
        .bind(opaque_id)
        .bind(stable_id)
        .execute_tx(tx)
        .await?
    };
    if written != 1 {
        return Err(StoreError::SourceChanged);
    }
    Ok(())
}

fn same_ingest_flags(left: &str, right: &str) -> bool {
    if left == right {
        return true;
    }
    let values = |json: &str| -> Option<BTreeSet<String>> {
        let flags: Vec<serde_json::Value> = serde_json::from_str(json).ok()?;
        flags
            .into_iter()
            .map(|flag| serde_json::to_string(&flag).ok())
            .collect()
    };
    matches!((values(left), values(right)), (Some(left), Some(right)) if left == right)
}

/// The backend coordinates a `stable_id` currently maps to (plan §1.6). The
/// engine translates these to/from [`mw_engine::backend::MessageRef`]; the store
/// never sees the enum.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct MessageLocation {
    pub mailbox_id: String,
    pub uidvalidity: u32,
    pub uid: u32,
}

/// The current source row for the relocation CAS and the folder coordinates
/// used to address that same move upstream.
pub struct MessageMoveCoordinates {
    pub message: Message,
    pub source_name: String,
    pub destination_name: String,
    pub destination_uidvalidity: u32,
}

// ---- batch-lookup plumbing (26.20 t22-e1) ----------------------------------
//
// A batch getter takes N ids and must issue ONE statement, not N. The query
// layer authors SQL as `&'static str` (see `backend::q`), so an `IN (?1, …, ?n)`
// list — whose text depends on N — cannot be built at all, and a per-arity
// pre-generated table would just move the loop. Instead the whole id list
// crosses as ONE text parameter holding a JSON array, and the database expands
// it back into rows:
//
//   SQLite   `json_each(?1)`                     → column `value`
//   Postgres `json_array_elements_text(?1::json)` → column `value`
//
// Both are core, always-available functions (SQLite has had JSON1 compiled in by
// default since 3.38 and sqlx bundles far newer; `json_array_elements_text` has
// been in Postgres since 9.3), so this adds no dependency and no extension. The
// two strings are the only per-dialect divergence, selected by
// `Backend::dialect()` exactly like `autocomplete_contacts` selects LIKE/ILIKE.
//
// Why not a delimited string with `string_to_array`: ids reach these methods
// straight from a JMAP request body, so a caller-supplied id containing the
// delimiter would silently split into two lookups. JSON encodes the boundary.

/// Encode a batch of ids as the single JSON-array text parameter the batch
/// getters bind (see the module note above).
pub(crate) fn id_list_json(ids: &[String]) -> String {
    serde_json::to_string(ids).expect("a Vec<String> always serializes")
}

/// Index a batch result set by its `stable_id` column, then project it back onto
/// the caller's id order.
///
/// Returning `Vec<Option<T>>` positionally — rather than a map, or a `Vec<T>` of
/// whatever the database happened to return — is what makes a batch getter a
/// drop-in for the loop it replaces: element `i` is exactly what
/// `get_x(&ids[i])` would have produced, holes included, and a repeated id
/// yields the same value at each of its positions.
pub(crate) fn project_in_order<T: Clone>(
    ids: &[String],
    found: HashMap<String, T>,
) -> Vec<Option<T>> {
    ids.iter().map(|id| found.get(id).cloned()).collect()
}

/// Whether an opaque `flags_json` value denotes an UNREAD message.
///
/// **This is the one place `mw-store` looks inside engine-owned JSON**, and it is
/// a deliberate, narrow exception to the seam rule at the top of this module
/// (t22 OQ-13). The alternative — recomputing `unread` with a `COUNT(*)` per
/// query — puts a full mailbox scan back on precisely the path 26.20 exists to
/// bound, and the counter has to be maintained by whoever performs the write.
///
/// The contract is exact and deliberately narrow: a message is read iff its
/// flags array contains the JSON **string** `"Seen"`, which is what
/// `mw_engine::mapping::flags_to_json` emits for `Flag::Seen` (serde's default
/// enum encoding; a custom keyword is an object, `{"Keyword":"$Junk"}`, and can
/// never collide). Anything that does not parse as a JSON array counts as
/// unread, mirroring `flags_from_json`'s `unwrap_or_default` — a corrupt value
/// must not fail a flag write.
pub(crate) fn flags_json_is_unread(flags_json: &str) -> bool {
    !serde_json::from_str::<Vec<serde_json::Value>>(flags_json)
        .map(|flags| flags.iter().any(|f| f.as_str() == Some("Seen")))
        .unwrap_or(false)
}

/// Move one mailbox's cached-row counters by `total` and `unread`, inside the
/// caller's transaction (t50hp-e26). No statement when both are zero. The
/// clamp at zero only keeps a `u32` read from wrapping; with every row write
/// maintaining the counters it is never reached.
pub(crate) async fn shift_counters_tx(
    tx: &mut crate::backend::Tx,
    account_id: &str,
    mailbox_id: &str,
    total: i64,
    unread: i64,
) -> Result<(), StoreError> {
    if total == 0 && unread == 0 {
        return Ok(());
    }
    q("UPDATE mailboxes SET
         total = CASE WHEN total + ?3 < 0 THEN 0 ELSE total + ?3 END,
         unread = CASE WHEN unread + ?4 < 0 THEN 0 ELSE unread + ?4 END
       WHERE id = ?1 AND account_id = ?2")
    .bind(mailbox_id)
    .bind(account_id)
    .bind(total)
    .bind(unread)
    .execute_tx(tx)
    .await?;
    Ok(())
}

// Small casts: SQLite stores signed 64-bit integers; UIDs/counts are u32 and
// MODSEQ/size are u64 (well within i64 for any real mailbox).
fn to_i64(v: u64) -> i64 {
    v as i64
}
fn u32_from(row: &Row, col: &str) -> u32 {
    row.get_i64(col) as u32
}
fn u64_from(row: &Row, col: &str) -> u64 {
    row.get_i64(col) as u64
}

impl Store {
    /// Repair historical raw IMAP INTERNALDATE values before SQL's lexical ordering.
    /// Each batch is bounded and updates compare the original value, so concurrent sync wins.
    pub async fn normalize_cached_imap_dates(&self, account_id: &str) -> Result<u64, StoreError> {
        let mut after = String::new();
        let mut changed = 0;
        loop {
            let rows=q("SELECT stable_id, internaldate FROM messages WHERE account_id = ?1 AND stable_id > ?2 AND internaldate LIKE '%-%-% %:%:% %' ORDER BY stable_id LIMIT 256")
                .bind(account_id).bind(&after).fetch_all(&self.backend).await?;
            if rows.is_empty() {
                break;
            }
            for row in rows {
                let id = row.get_string("stable_id");
                let original = row.get_string("internaldate");
                after = id.clone();
                let Ok(date) =
                    chrono::DateTime::parse_from_str(original.trim(), "%d-%b-%Y %H:%M:%S %z")
                else {
                    continue;
                };
                let normalized = date
                    .with_timezone(&chrono::Utc)
                    .to_rfc3339_opts(chrono::SecondsFormat::Secs, true);
                changed+=q("UPDATE messages SET internaldate = ?1 WHERE stable_id = ?2 AND account_id = ?3 AND internaldate = ?4")
                    .bind(&normalized).bind(&id).bind(account_id).bind(&original).execute(&self.backend).await?;
            }
        }
        Ok(changed)
    }

    // ---- accounts -------------------------------------------------------

    /// Create a configured account, sealing its credentials. Returns the new id.
    pub async fn create_account(
        &self,
        acct: &NewAccount<'_>,
        creds: &crate::Credentials,
    ) -> Result<String, StoreError> {
        if acct.kind == AccountKind::Ews {
            return Err(StoreError::Corrupt(
                "provider account requires verified enrollment".into(),
            ));
        }
        let id = seal::random_token();
        let sealed = self.key.seal(&crate::encode_creds(creds))?;
        q(
            "INSERT INTO accounts (id, kind, host, port, tls, username, sealed_creds, sync_policy_json)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
        )
        .bind(&id)
        .bind(acct.kind.as_str())
        .bind(acct.host)
        .bind(acct.port as i64)
        .bind(acct.tls)
        .bind(acct.username)
        .bind(sealed)
        .bind(acct.sync_policy_json)
        .execute(&self.backend)
        .await?;
        Ok(id)
    }

    /// The id of the account whose normalised identity matches, if one exists.
    ///
    /// An account's identity is `(kind, host, port, username)` with the host and
    /// username compared case-insensitively and a trailing `.` ignored on the host.
    /// Migration `0028` puts a unique index over exactly this expression, so at
    /// most one row can match. Case folding is **ASCII-only** on both backends:
    /// SQLite's built-in `lower()` folds only ASCII, and Postgres' `lower()` folds
    /// by locale, so the Postgres statements spell the ASCII fold out with
    /// `translate`. The two backends therefore agree on which identities are equal.
    pub async fn account_id_by_identity(
        &self,
        kind: AccountKind,
        host: &str,
        port: u16,
        username: &str,
    ) -> Result<Option<String>, StoreError> {
        let sql = match self.backend.dialect() {
            Dialect::Sqlite => {
                "SELECT id FROM accounts
                 WHERE backend_kind = 'mail' AND kind = ?1 AND rtrim(lower(host), '.') = rtrim(lower(?2), '.')
                   AND port = ?3 AND lower(username) = lower(?4)"
            }
            Dialect::Postgres => {
                "SELECT id FROM accounts
                 WHERE backend_kind = 'mail' AND kind = ?1
                   AND rtrim(translate(host, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), '.')
                     = rtrim(translate(?2, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), '.')
                   AND port = ?3
                   AND translate(username, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz')
                     = translate(?4, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz')"
            }
        };
        Ok(q(sql)
            .bind(kind.as_str())
            .bind(host)
            .bind(port as i64)
            .bind(username)
            .fetch_opt_scalar_string(&self.backend)
            .await?)
    }

    /// Record a login for an account identity, returning the account's id.
    ///
    /// If an account with the same normalised identity exists (see
    /// [`Store::account_id_by_identity`]), its credentials are re-sealed from
    /// `creds` and its `tls` and `sync_policy_json` refreshed; its id, and so every
    /// row keyed by it (second factors included), is kept. Otherwise a new account
    /// is created. Call it only with credentials the upstream has just accepted:
    /// it overwrites the stored ones.
    ///
    /// Two concurrent first logins for one identity cannot both insert: the
    /// `0028` unique index turns the loser's insert into a no-op, and the loser
    /// then updates the winner's row.
    pub async fn upsert_account_by_identity(
        &self,
        acct: &NewAccount<'_>,
        creds: &crate::Credentials,
    ) -> Result<String, StoreError> {
        if acct.kind == AccountKind::Ews {
            return Err(StoreError::Corrupt(
                "provider account requires verified enrollment".into(),
            ));
        }
        let sealed = self.key.seal(&crate::encode_creds(creds))?;
        for _ in 0..2 {
            if let Some(id) = self
                .account_id_by_identity(acct.kind, acct.host, acct.port, acct.username)
                .await?
            {
                q("UPDATE accounts SET tls = ?2, sealed_creds = ?3, sync_policy_json = ?4 WHERE id = ?1")
                    .bind(&id)
                    .bind(acct.tls)
                    .bind(sealed.clone())
                    .bind(acct.sync_policy_json)
                    .execute(&self.backend)
                    .await?;
                return Ok(id);
            }
            let id = seal::random_token();
            let inserted = q(
                "INSERT INTO accounts (id, kind, host, port, tls, username, sealed_creds, sync_policy_json)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
                 ON CONFLICT DO NOTHING",
            )
            .bind(&id)
            .bind(acct.kind.as_str())
            .bind(acct.host)
            .bind(acct.port as i64)
            .bind(acct.tls)
            .bind(acct.username)
            .bind(sealed.clone())
            .bind(acct.sync_policy_json)
            .execute(&self.backend)
            .await?;
            if inserted == 1 {
                return Ok(id);
            }
            // A concurrent login inserted the identity first: loop to update it.
        }
        Err(StoreError::Corrupt(
            "account identity neither found nor insertable".into(),
        ))
    }

    /// Fetch an account by id.
    pub async fn get_account(&self, id: &str) -> Result<Account, StoreError> {
        let row = q(
            "SELECT id, CASE WHEN backend_kind='ews' THEN 'ews' ELSE kind END AS kind, host, port, tls, username, sync_policy_json FROM accounts WHERE id = ?1",
        )
        .bind(id)
        .fetch_optional(&self.backend)
        .await?
        .ok_or(StoreError::NotFound)?;
        Self::account_from_row(&row)
    }

    /// List all configured accounts (no credentials).
    pub async fn list_accounts(&self) -> Result<Vec<Account>, StoreError> {
        let rows = q(
            "SELECT id, CASE WHEN backend_kind='ews' THEN 'ews' ELSE kind END AS kind, host, port, tls, username, sync_policy_json FROM accounts ORDER BY id",
        )
        .fetch_all(&self.backend)
        .await?;
        rows.iter().map(Self::account_from_row).collect()
    }

    /// Update an account's opaque sync-policy JSON.
    pub async fn update_sync_policy(&self, id: &str, policy_json: &str) -> Result<(), StoreError> {
        for _ in 0..8 {
            let row = q("SELECT sync_policy_json FROM accounts WHERE id = ?1")
                .bind(id)
                .fetch_optional(&self.backend)
                .await?
                .ok_or(StoreError::NotFound)?;
            let old = row.get_string("sync_policy_json");
            let rejected = serde_json::from_str::<serde_json::Value>(&old)
                .ok()
                .is_some_and(|p| {
                    p.get("credential_rejected")
                        .and_then(serde_json::Value::as_bool)
                        == Some(true)
                });
            let next = if rejected {
                let mut policy: serde_json::Value = serde_json::from_str(policy_json)
                    .map_err(|_| StoreError::Corrupt("invalid account policy".into()))?;
                policy
                    .as_object_mut()
                    .ok_or_else(|| StoreError::Corrupt("invalid account policy".into()))?
                    .insert("credential_rejected".into(), true.into());
                policy.to_string()
            } else {
                policy_json.to_owned()
            };
            if q(
                "UPDATE accounts SET sync_policy_json = ?2 WHERE id = ?1 AND sync_policy_json = ?3",
            )
            .bind(id)
            .bind(next)
            .bind(old)
            .execute(&self.backend)
            .await?
                == 1
            {
                return Ok(());
            }
        }
        Err(StoreError::Corrupt(
            "account policy changed concurrently".into(),
        ))
    }

    /// Open the sealed credentials for an account.
    pub async fn account_credentials(&self, id: &str) -> Result<crate::Credentials, StoreError> {
        self.account_credentials_with_revision(id)
            .await
            .map(|(credentials, _)| credentials)
    }

    /// Read credentials and their opaque revision from the same database snapshot.
    pub async fn account_credentials_with_revision(
        &self,
        id: &str,
    ) -> Result<(crate::Credentials, Vec<u8>), StoreError> {
        let row = q("SELECT sealed_creds FROM accounts WHERE id = ?1")
            .bind(id)
            .fetch_optional(&self.backend)
            .await?
            .ok_or(StoreError::NotFound)?;
        self.decode_account_credentials_with_revision(row.get_blob("sealed_creds"))
    }

    /// Shared pure decoder for one already owner-scoped source observation.
    /// Sealed bytes ARE the existing opaque CAS revision, not a raw/body hash.
    pub(crate) fn decode_account_credentials_with_revision(
        &self,
        revision: Vec<u8>,
    ) -> Result<(crate::Credentials, Vec<u8>), StoreError> {
        let credentials = crate::decode_creds(&self.key.open(&revision)?)?;
        Ok((credentials, revision))
    }

    /// Opaque randomized sealed-credential revision; never expose or log it.
    pub async fn account_credential_revision(&self, id: &str) -> Result<Vec<u8>, StoreError> {
        let row = q("SELECT sealed_creds FROM accounts WHERE id = ?1")
            .bind(id)
            .fetch_optional(&self.backend)
            .await?
            .ok_or(StoreError::NotFound)?;
        Ok(row.get_blob("sealed_creds"))
    }

    /// Mark only the rejected credential revision, preserving concurrent policy edits.
    pub async fn reject_account_credential_revision(
        &self,
        id: &str,
        revision: &[u8],
    ) -> Result<bool, StoreError> {
        for _ in 0..8 {
            let row = q("SELECT sealed_creds, sync_policy_json FROM accounts WHERE id = ?1")
                .bind(id)
                .fetch_optional(&self.backend)
                .await?
                .ok_or(StoreError::NotFound)?;
            if row.get_blob("sealed_creds") != revision {
                return Ok(false);
            }
            let old = row.get_string("sync_policy_json");
            let mut policy: serde_json::Value = serde_json::from_str(&old)
                .map_err(|_| StoreError::Corrupt("invalid account policy".into()))?;
            let object = policy
                .as_object_mut()
                .ok_or_else(|| StoreError::Corrupt("invalid account policy".into()))?;
            object.insert("credential_rejected".into(), true.into());
            if q("UPDATE accounts SET sync_policy_json = ?2 WHERE id = ?1 AND sealed_creds = ?3 AND sync_policy_json = ?4")
                .bind(id).bind(policy.to_string()).bind(revision.to_vec()).bind(old)
                .execute(&self.backend).await? == 1 { return Ok(true); }
        }
        Err(StoreError::Corrupt(
            "account policy changed concurrently".into(),
        ))
    }

    pub(crate) fn account_from_row(row: &Row) -> Result<Account, StoreError> {
        Ok(Account {
            id: row.get_string("id"),
            kind: AccountKind::parse(row.get_string("kind").as_str())?,
            host: row.get_string("host"),
            port: u32_from(row, "port") as u16,
            tls: row.get_string("tls"),
            username: row.get_string("username"),
            sync_policy_json: row.get_string("sync_policy_json"),
        })
    }

    // ---- mailboxes ------------------------------------------------------

    /// Upsert a mailbox by `(account, name, uidvalidity)`, returning its stable
    /// opaque id. Upstream counts/uidnext/highestmodseq/role/parent are
    /// refreshed on conflict; the id is preserved.
    ///
    /// The cached-row counters `total`/`unread` start at zero and are left
    /// alone on conflict (t50hp-e26). Writing the server's UNSEEN here and then
    /// applying the same upstream change again as a row delta counted it twice.
    pub async fn upsert_mailbox(&self, m: &MailboxUpsert<'_>) -> Result<String, StoreError> {
        let id = seal::random_token();
        let row = q(
            "INSERT INTO mailboxes
                 (id, account_id, name, role, uidvalidity, uidnext, highestmodseq, total, unread, upstream_total, upstream_unseen, parent_id)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 0, 0, ?8, ?9, ?10)
             ON CONFLICT(account_id, name, uidvalidity) DO UPDATE SET
                 role = excluded.role,
                 uidnext = excluded.uidnext,
                 highestmodseq = excluded.highestmodseq,
                 upstream_total = excluded.upstream_total,
                 upstream_unseen = excluded.upstream_unseen,
                 parent_id = excluded.parent_id
             RETURNING id",
        )
        .bind(&id)
        .bind(m.account_id)
        .bind(m.name)
        .bind(m.role)
        .bind(m.uidvalidity as i64)
        .bind(m.uidnext as i64)
        .bind(to_i64(m.highestmodseq))
        .bind(m.total as i64)
        .bind(m.unread as i64)
        .bind(m.parent_id)
        .fetch_one(&self.backend)
        .await?;
        Ok(row.get_string("id"))
    }

    /// List an account's mailboxes ordered by name.
    pub async fn list_mailboxes(&self, account_id: &str) -> Result<Vec<Mailbox>, StoreError> {
        let rows = q(
            "SELECT id, account_id, name, role, uidvalidity, uidnext, highestmodseq, total, unread, parent_id
             FROM mailboxes WHERE account_id = ?1 ORDER BY name",
        )
        .bind(account_id)
        .fetch_all(&self.backend)
        .await?;
        Ok(rows.iter().map(Self::mailbox_from_row).collect())
    }

    /// Names and roles for an account's selected mailbox IDs, in display order.
    pub async fn selected_mailbox_names(
        &self,
        account_id: &str,
        ids: &[&str],
    ) -> Result<Vec<(String, String, Option<String>)>, StoreError> {
        if ids.is_empty() {
            return Ok(Vec::new());
        }
        let sql = match self.backend.dialect() {
            Dialect::Sqlite => "SELECT id, name, role FROM mailboxes
                WHERE account_id=?1 AND id IN (SELECT value FROM json_each(?2)) ORDER BY name",
            Dialect::Postgres => "SELECT id, name, role FROM mailboxes
                WHERE account_id=?1 AND id IN (SELECT value FROM json_array_elements_text(?2::json)) ORDER BY name",
        };
        let rows = q(sql)
            .bind(account_id)
            .bind(serde_json::to_string(ids).expect("a slice of strings serializes"))
            .fetch_all(&self.backend)
            .await?;
        Ok(rows
            .iter()
            .map(|row| {
                (
                    row.get_string("id"),
                    row.get_string("name"),
                    row.get_opt_string("role"),
                )
            })
            .collect())
    }

    /// The account's login username and its mailboxes ([`Store::list_mailboxes`]
    /// order) in **one** statement (t34-e12). Errors with `NotFound` when the
    /// account does not exist, exactly as [`Store::get_account`] does, so a
    /// caller that read the two separately keeps its error. Both come from the
    /// same snapshot; the mailboxes are scoped to the account by the join.
    pub async fn account_username_and_mailboxes(
        &self,
        account_id: &str,
    ) -> Result<(String, Vec<Mailbox>), StoreError> {
        static SQL: std::sync::OnceLock<String> = std::sync::OnceLock::new();
        let rows = q(SQL.get_or_init(|| format!("{ACCOUNT_MAILBOXES_SQL} ORDER BY m.name")))
            .bind(account_id)
            .fetch_all(&self.backend)
            .await?;
        Self::decode_account_mailboxes(&rows)
    }

    /// Fetch folders, saved searches and the folder-role settings revision
    /// with optional response state and sync cursors in one snapshot. As with
    /// `native_personal_saved_searches`, only native engine callers with
    /// authoritative account access may use this.
    pub async fn account_mailbox_snapshot(
        &self,
        account_id: &str,
        with_state: bool,
        with_cursors: bool,
    ) -> Result<AccountMailboxSnapshot, StoreError> {
        let rows = q(Self::account_mailboxes_sql(with_state, with_cursors))
            .bind(account_id)
            .bind(crate::identity_principal::native_personal_owner(account_id))
            .fetch_all(&self.backend)
            .await?;
        let mut folders = Vec::new();
        let mut saved_searches = Vec::new();
        let mut synced = HashSet::new();
        let mut counters = Vec::new();
        let mut settings_revision = None;
        for row in rows {
            match row.get_string("family").as_str() {
                "folder" => folders.push(row),
                "search" => saved_searches.push(crate::personal_records::saved_search(&row)),
                "settings" => settings_revision = Some(row.get_i64("state")),
                "cursor" => {
                    synced.insert(row.get_string("type"));
                }
                _ => counters.push(row),
            }
        }
        let (username, mailboxes) = Self::decode_account_mailboxes(&folders)?;
        let counters = with_state.then(|| crate::state_counters::read_session_states(counters));
        let settings_revision = self.settings_revision_from_snapshot(
            self.request_settings_revision().or(settings_revision),
        );
        Ok(AccountMailboxSnapshot {
            username,
            mailboxes,
            counters,
            synced,
            saved_searches,
            settings_revision,
        })
    }

    fn account_mailboxes_sql(with_state: bool, with_cursors: bool) -> &'static str {
        static SQL: std::sync::OnceLock<[String; 4]> = std::sync::OnceLock::new();
        let queries = SQL.get_or_init(|| {
            let counters = crate::state_counters::session_states_sql();
            const EMPTY_RECORD: &str = "NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL";
            let combined = |with_state: bool, with_cursors: bool| {
                let mut sql = format!("WITH folders AS ({ACCOUNT_MAILBOXES_SQL})
                    SELECT 'folder' AS family, '' AS type, CAST(0 AS BIGINT) AS state,
                           folders.*, NULL AS owner_subject, NULL AS query_json, CAST(NULL AS BIGINT) AS as_folder
                    FROM folders
                    UNION ALL SELECT 'search', '', CAST(0 AS BIGINT),
                           NULL,NULL,s.id,NULL,s.name,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
                           s.owner_subject,s.query_json,s.as_folder
                    FROM personal_saved_search s WHERE s.owner_subject=?2 AND EXISTS (SELECT 1 FROM folders)
                    UNION ALL SELECT 'settings', '', n, {EMPTY_RECORD}
                    FROM settings_revision WHERE id=1 AND EXISTS (SELECT 1 FROM folders)");
                if with_state {
                    sql.push_str(&format!(" UNION ALL SELECT family,type,state,{EMPTY_RECORD}
                        FROM ({counters}) counters WHERE EXISTS (SELECT 1 FROM folders)"));
                }
                if with_cursors {
                    sql.push_str(&format!(" UNION ALL SELECT 'cursor', mailbox_id, CAST(0 AS BIGINT), {EMPTY_RECORD}
                        FROM sync_state WHERE account_id=?1 AND cursor_json IS NOT NULL
                        AND EXISTS (SELECT 1 FROM folders)"));
                }
                sql.push_str(" ORDER BY name,id");
                sql
            };
            [
                combined(false, false),
                combined(false, true),
                combined(true, false),
                combined(true, true),
            ]
        });
        &queries[2 * usize::from(with_state) + usize::from(with_cursors)]
    }

    fn decode_account_mailboxes(rows: &[Row]) -> Result<(String, Vec<Mailbox>), StoreError> {
        let first = rows.first().ok_or(StoreError::NotFound)?;
        // `get_account` refuses an account whose kind it cannot parse; so does this.
        AccountKind::parse(first.get_string("account_kind").as_str())?;
        let username = first.get_string("account_username");
        let mailboxes = rows
            .iter()
            .filter(|row| row.get_opt_string("id").is_some())
            .map(Self::mailbox_from_row)
            .collect();
        Ok((username, mailboxes))
    }

    /// Fetch one mailbox by id.
    pub async fn get_mailbox(&self, id: &str) -> Result<Mailbox, StoreError> {
        let row = q(
            "SELECT id, account_id, name, role, uidvalidity, uidnext, highestmodseq, total, unread, parent_id
             FROM mailboxes WHERE id = ?1",
        )
        .bind(id)
        .fetch_optional(&self.backend)
        .await?
        .ok_or(StoreError::NotFound)?;
        Ok(Self::mailbox_from_row(&row))
    }

    /// [`Store::get_mailbox`] plus whether the owning account is zero-access,
    /// from the same statement (t50hp-e26: the unread-count shortcut must not
    /// answer for an account whose index is withheld). Fail closed: an
    /// enabled row, or any row that is not explicitly disabled, is zero-access.
    pub async fn get_mailbox_with_zero_access(
        &self,
        id: &str,
    ) -> Result<(Mailbox, bool), StoreError> {
        let row = q(
            "SELECT m.id, m.account_id, m.name, m.role, m.uidvalidity, m.uidnext, m.highestmodseq, m.total, m.unread, m.parent_id,
                    CAST(CASE WHEN z.account_id IS NULL THEN 0 WHEN z.enabled=0 THEN 0 ELSE 1 END AS BIGINT) AS zero_access
             FROM mailboxes m LEFT JOIN zeroaccess_accounts z ON z.account_id = m.account_id
             WHERE m.id = ?1",
        )
        .bind(id)
        .fetch_optional(&self.backend)
        .await?
        .ok_or(StoreError::NotFound)?;
        Ok((
            Self::mailbox_from_row(&row),
            row.get_i64("zero_access") != 0,
        ))
    }

    /// Refresh a mailbox's upstream position and the server's own MESSAGES /
    /// UNSEEN figures. The cached-row counters are not written (t50hp-e26).
    pub async fn update_mailbox_counts(
        &self,
        id: &str,
        uidnext: u32,
        highestmodseq: u64,
        upstream_total: u32,
        upstream_unseen: u32,
    ) -> Result<(), StoreError> {
        q(
            "UPDATE mailboxes SET uidnext = ?2, highestmodseq = ?3, upstream_total = ?4, upstream_unseen = ?5 WHERE id = ?1",
        )
        .bind(id)
        .bind(uidnext as i64)
        .bind(to_i64(highestmodseq))
        .bind(upstream_total as i64)
        .bind(upstream_unseen as i64)
        .execute(&self.backend)
        .await?;
        Ok(())
    }

    /// Set (or clear) a mailbox's special-use role string.
    pub async fn set_mailbox_role(&self, id: &str, role: Option<&str>) -> Result<(), StoreError> {
        q("UPDATE mailboxes SET role = ?2 WHERE id = ?1")
            .bind(id)
            .bind(role)
            .execute(&self.backend)
            .await?;
        Ok(())
    }

    /// Handle a UIDVALIDITY change (plan §1.6): bump the mailbox's UIDVALIDITY
    /// and drop its stale sync cursor so the engine performs a full re-sync. The
    /// message rows are kept in place; re-syncing upserts carry each existing
    /// `stable_id` onto its new `(uidvalidity, uid)` via the identity heuristic
    /// in [`Store::upsert_message`].
    pub async fn revalidate_mailbox(
        &self,
        mailbox_id: &str,
        new_uidvalidity: u32,
    ) -> Result<(), StoreError> {
        let mut tx = self.backend.begin().await?;
        q("UPDATE mailboxes SET uidvalidity = ?2, uidnext = 0, highestmodseq = 0 WHERE id = ?1")
            .bind(mailbox_id)
            .bind(new_uidvalidity as i64)
            .execute_tx(&mut tx)
            .await?;
        q("DELETE FROM sync_state WHERE mailbox_id = ?1")
            .bind(mailbox_id)
            .execute_tx(&mut tx)
            .await?;
        tx.commit().await?;
        Ok(())
    }

    /// Follow an upstream RENAME (26.20 t28-e17): the mailbox named `old_name`
    /// becomes `new_name`, and so does the prefix of every descendant —
    /// `old_name` + `delimiter` + rest becomes `new_name` + `delimiter` + rest,
    /// which is what the server did to the children (RFC 3501 §6.3.5). Rows
    /// keep their ids, so messages, cursors and change history stay attached.
    /// Returns the ids renamed, the mailbox itself first. `delimiter == None`
    /// (a flat namespace) renames the one row.
    pub async fn rename_mailbox_tree(
        &self,
        account_id: &str,
        old_name: &str,
        new_name: &str,
        delimiter: Option<char>,
    ) -> Result<Vec<String>, StoreError> {
        // A single statement keeps the selection and rename atomic. Compare
        // literal prefixes (not LIKE patterns) and use SQL character offsets
        // so that multibyte names and delimiters retain their full suffix.
        let rows = if let Some(delimiter) = delimiter {
            q(
                "UPDATE mailboxes SET name = ?3 || substr(name, length(?2) + 1)
               WHERE account_id = ?1 AND (name = ?2 OR substr(name, 1, length(?4)) = ?4)
               RETURNING id, name",
            )
            .bind(account_id)
            .bind(old_name)
            .bind(new_name)
            .bind(format!("{old_name}{delimiter}"))
            .fetch_all(&self.backend)
            .await?
        } else {
            q("UPDATE mailboxes SET name = ?3 WHERE account_id = ?1 AND name = ?2 RETURNING id, name")
                .bind(account_id)
                .bind(old_name)
                .bind(new_name)
                .fetch_all(&self.backend)
                .await?
        };
        let mut ids = Vec::with_capacity(rows.len());
        for row in rows {
            let id = row.get_string("id");
            if row.get_string("name") == new_name {
                ids.insert(0, id);
            } else {
                ids.push(id);
            }
        }
        Ok(ids)
    }

    /// Drop a mailbox row after an upstream DELETE (26.20 t28-e17). Its
    /// messages and sync cursor go with it through the foreign keys; the
    /// engine removes the messages one by one first, so their embeddings,
    /// unread counts, index entries and change rows are handled by the same
    /// path as any other removal. Deleting a mailbox that is not there is a
    /// no-op.
    pub async fn delete_mailbox(&self, id: &str) -> Result<(), StoreError> {
        let mut tx = self.backend.begin().await?;
        // Match message-upsert lock order: mailbox first, then its messages.
        q("UPDATE mailboxes SET id=id WHERE id=?1")
            .bind(id)
            .execute_tx(&mut tx)
            .await?;
        q("DELETE FROM sync_state WHERE mailbox_id = ?1")
            .bind(id)
            .execute_tx(&mut tx)
            .await?;
        q("DELETE FROM messages WHERE mailbox_id = ?1")
            .bind(id)
            .execute_tx(&mut tx)
            .await?;
        q("UPDATE mailboxes SET parent_id = NULL WHERE parent_id = ?1")
            .bind(id)
            .execute_tx(&mut tx)
            .await?;
        q("DELETE FROM mailboxes WHERE id = ?1")
            .bind(id)
            .execute_tx(&mut tx)
            .await?;
        tx.commit().await?;
        Ok(())
    }

    fn mailbox_from_row(row: &Row) -> Mailbox {
        Mailbox {
            id: row.get_string("id"),
            account_id: row.get_string("account_id"),
            name: row.get_string("name"),
            role: row.get_opt_string("role"),
            uidvalidity: u32_from(row, "uidvalidity"),
            uidnext: u32_from(row, "uidnext"),
            highestmodseq: u64_from(row, "highestmodseq"),
            total: u32_from(row, "total"),
            unread: u32_from(row, "unread"),
            parent_id: row.get_opt_string("parent_id"),
        }
    }

    // ---- messages -------------------------------------------------------

    /// Upsert a cached message, allocating a stable id on first sight and
    /// preserving it thereafter. Resolution order (plan §1.6):
    ///
    /// 1. Existing row at `(account, mailbox, uidvalidity, uid)` → update in
    ///    place.
    /// 2. Else, when `message_id` + `internaldate` are present, an existing row
    ///    in the same mailbox with matching `(message_id, internaldate, size)`
    ///    → re-key it onto the new `(uidvalidity, uid)`, preserving `stable_id`
    ///    (this is the UIDVALIDITY-change / re-sync path).
    /// 3. Else insert a fresh row with a newly allocated `stable_id`.
    ///
    /// Returns the message's stable id.
    pub async fn upsert_message(&self, m: &MessageUpsert<'_>) -> Result<String, StoreError> {
        self.upsert_message_with_status(m).await.map(|(id, _)| id)
    }

    /// As `upsert_message`, also reporting whether an exact coordinate or a
    /// surviving identity was already cached. The result is determined in the
    /// same transaction as the upsert so reset resyncs do not rerun ingest rules.
    pub async fn upsert_message_with_status(
        &self,
        m: &MessageUpsert<'_>,
    ) -> Result<(String, bool), StoreError> {
        let tx = self.backend.begin().await?;
        self.upsert_message_tx(m, tx, false)
            .await
            .map(|outcome| (outcome.stable_id, outcome.existed))
    }

    /// Store the immutable MIME body and attach it atomically against background GC.
    pub async fn upsert_message_with_body(
        &self,
        m: &MessageUpsert<'_>,
        raw: &[u8],
    ) -> Result<(String, bool), StoreError> {
        self.upsert_body(m, raw, false, false, None)
            .await
            .map(|outcome| (outcome.stable_id, outcome.existed))
    }

    /// Engine ingestion atomically records real Email and Mailbox changes with
    /// the message. An identical retry repairs indexing without growing history.
    pub async fn ingest_message_with_body(
        &self,
        m: &MessageUpsert<'_>,
        raw: &[u8],
    ) -> Result<MessageIngestOutcome, StoreError> {
        self.ingest_message_with_index_debt(m, raw, false).await
    }

    pub async fn ingest_message_with_index_debt(
        &self,
        m: &MessageUpsert<'_>,
        raw: &[u8],
        defer_index: bool,
    ) -> Result<MessageIngestOutcome, StoreError> {
        self.upsert_body(m, raw, true, defer_index, None).await
    }

    /// PostgreSQL: a message whose Message-ID this engine generated for it (a
    /// saved draft) in one transaction of two statements (t121-p5 D8): the
    /// per-account lock (with the thread row of its root, if any), then one
    /// statement that locks the account and mailbox, stores the body, takes a
    /// free UID, writes the thread row, the message, the counters, the list
    /// envelope, the Email and Mailbox change rows from the head rows and the
    /// index journal row. The second statement's snapshot is taken after the
    /// lock, which every ingest, delete and change writer of the account takes
    /// first, so its plain reads see every earlier writer.
    ///
    /// `Ok(None)` when this shape does not apply and nothing was written: not
    /// PostgreSQL, a non-odd local UID, no free local UID, a row already at
    /// the server coordinates, or a thread row that changed between the two
    /// statements. The caller then runs the general ingest.
    pub async fn ingest_new_message(
        &self,
        m: &MessageUpsert<'_>,
        raw: &[u8],
        defer_index: bool,
        thread: Option<IngestThread<'_>>,
    ) -> Result<Option<MessageIngestOutcome>, StoreError> {
        if self.backend.dialect() != Dialect::Postgres
            || (m.uidvalidity == 0 && m.uid.is_multiple_of(2))
            || m.uid == 0
        {
            return Ok(None);
        }
        let blob_ref = self.body_reference(m.account_id, raw);
        let sealed_body = self.key.seal(raw)?;
        let stable_id = seal::random_token();
        let mut tx = self.backend.begin().await?;
        let lock = q("SELECT (SELECT thread_id FROM threads WHERE account_id=?1 AND root_message_id=?2) AS thread
                      FROM (SELECT pg_advisory_xact_lock(hashtextextended(?1,719304))) l")
            .bind(m.account_id)
            .bind(thread.as_ref().map(|t| t.root))
            .fetch_all_tx(&mut tx)
            .await?;
        // The thread id the envelope carries: the root's row, else the
        // caller's candidate for a new row.
        let thread_id = match &thread {
            None => None,
            Some(_) => lock
                .first()
                .and_then(|row| row.get_opt_string("thread"))
                .or_else(|| m.thread_id.map(str::to_owned)),
        };
        let reencoded = match (&thread, thread_id.as_deref()) {
            (Some(t), Some(id)) if m.thread_id != Some(id) && m.envelope.is_some() => {
                Some((t.envelope_for)(id))
            }
            _ => None,
        };
        let envelope = reencoded.as_deref().or(m.envelope);
        let sealed_envelope = envelope.map(|bytes| self.key.seal(bytes)).transpose()?;
        let list_envelope = match envelope {
            Some(bytes) => {
                crate::header_envelope::seal_projection(&self.key, m.account_id, &stable_id, bytes)?
            }
            None => None,
        };
        let unread = i64::from(flags_json_is_unread(m.flags_json));
        let now = chrono::Utc::now().to_rfc3339();
        let rows = q("WITH acc AS MATERIALIZED (SELECT id FROM accounts WHERE id=?1 FOR KEY SHARE),
             mb AS MATERIALIZED (SELECT id, role FROM mailboxes WHERE id=?2 AND account_id=?1 AND EXISTS (SELECT 1 FROM acc) FOR UPDATE),
             body AS (INSERT INTO bodies(blob_ref,account_id,sealed_bytes) SELECT ?12, ?1, ?13 FROM mb
                      ON CONFLICT(blob_ref) DO NOTHING RETURNING account_id),
             owned AS MATERIALIZED (SELECT 1 AS ok FROM mb WHERE EXISTS (SELECT 1 FROM body)
                      OR EXISTS (SELECT 1 FROM bodies WHERE blob_ref=?12 AND account_id=?1)),
             gc AS (DELETE FROM body_gc_candidate WHERE blob_ref=?12 AND EXISTS (SELECT 1 FROM owned)
                      AND NOT EXISTS (SELECT 1 FROM body) RETURNING 1),
             slot AS MATERIALIZED (SELECT u.uid FROM (
                        SELECT g, CASE WHEN ?18 = 0 THEN ((?4 + 2 * g) % 4294967296) | 1 ELSE ?4 END AS uid
                        FROM generate_series(0, CASE WHEN ?18 = 0 THEN 63 ELSE 0 END) g) u
                      WHERE EXISTS (SELECT 1 FROM owned)
                        AND NOT EXISTS (SELECT 1 FROM messages x WHERE x.account_id=?1 AND x.mailbox_id=?2
                                        AND x.uidvalidity=?18 AND x.uid=u.uid)
                      ORDER BY u.g LIMIT 1),
             th AS (INSERT INTO threads(thread_id,account_id,root_message_id) SELECT ?6, ?1, ?7 FROM slot
                      WHERE ?7 IS NOT NULL ON CONFLICT(account_id,root_message_id) DO NOTHING RETURNING thread_id),
             thok AS MATERIALIZED (SELECT 1 AS ok FROM slot WHERE ?7 IS NULL
                      OR EXISTS (SELECT 1 FROM th WHERE thread_id=?6)
                      OR EXISTS (SELECT 1 FROM threads WHERE account_id=?1 AND root_message_id=?7 AND thread_id=?6)),
             msg AS (INSERT INTO messages(stable_id,account_id,mailbox_id,uid,uidvalidity,message_id,thread_id,internaldate,size,flags_json,envelope_json,blob_ref)
                      SELECT ?3, ?1, ?2, slot.uid, ?18, ?5, ?6, ?8, ?9, ?10, ?11, ?12 FROM slot, thok
                      ON CONFLICT(account_id,mailbox_id,uidvalidity,uid) DO NOTHING RETURNING stable_id, uid),
             cnt AS (UPDATE mailboxes SET total=total+1, unread=unread+?14
                      WHERE id=?2 AND account_id=?1 AND EXISTS (SELECT 1 FROM msg) RETURNING 1),
             env AS (INSERT INTO message_list_envelope(stable_id,account_id,sealed_envelope) SELECT ?3, ?1, ?15 FROM msg
                      WHERE ?15 IS NOT NULL ON CONFLICT(stable_id) DO UPDATE SET account_id=excluded.account_id,sealed_envelope=excluded.sealed_envelope RETURNING 1),
             he AS (INSERT INTO change_heads(account_id,type,head) SELECT ?1, 'Email', 1 FROM msg
                      ON CONFLICT(account_id,type) DO UPDATE SET head=change_heads.head+1 RETURNING head),
             hm AS (INSERT INTO change_heads(account_id,type,head) SELECT ?1, 'Mailbox', 1 FROM msg
                      ON CONFLICT(account_id,type) DO UPDATE SET head=change_heads.head+1 RETURNING head),
             ch AS (INSERT INTO changes(account_id,type,state,stable_id,op,at)
                      SELECT ?1, 'Email', he.head, ?3, 'created', ?16 FROM he
                      UNION ALL SELECT ?1, 'Mailbox', hm.head, ?2, 'updated', ?16 FROM hm RETURNING 1),
             jr AS (INSERT INTO index_publication_journal(account_id,stable_id,mode) SELECT ?1, ?3, 'reconcile' FROM msg
                      WHERE ?17 = 1 RETURNING 1)
             SELECT CAST((SELECT count(*) FROM mb) AS BIGINT) AS mailbox, (SELECT role FROM mb) AS role,
                    CAST((SELECT count(*) FROM owned) AS BIGINT) AS owned, (SELECT uid FROM msg) AS uid,
                    (SELECT head FROM he) AS email_state,
                    CAST((SELECT count(*) FROM gc) + (SELECT count(*) FROM cnt) + (SELECT count(*) FROM env)
                         + (SELECT count(*) FROM ch) + (SELECT count(*) FROM jr) AS BIGINT) AS side")
            .bind(m.account_id) // 1
            .bind(m.mailbox_id) // 2
            .bind(&stable_id) // 3
            .bind(i64::from(m.uid)) // 4
            .bind(m.message_id) // 5
            .bind(thread_id.as_deref()) // 6
            .bind(thread.as_ref().map(|t| t.root)) // 7
            .bind(m.internaldate) // 8
            .bind(to_i64(m.size)) // 9
            .bind(m.flags_json) // 10
            .bind(sealed_envelope) // 11
            .bind(&blob_ref) // 12
            .bind(sealed_body) // 13
            .bind(unread) // 14
            .bind(list_envelope) // 15
            .bind(&now) // 16
            .bind(i64::from(defer_index)) // 17
            .bind(i64::from(m.uidvalidity)) // 18
            .fetch_all_tx(&mut tx)
            .await?;
        let row = rows.first().ok_or(StoreError::NotFound)?;
        if row.get_i64("mailbox") == 0 || row.get_i64("owned") == 0 {
            // A missing or foreign mailbox, or a body reference held by
            // another account: refused like the general ingest. Rolled back.
            return Err(StoreError::NotFound);
        }
        let Some(_uid) = row.get_opt_i64("uid") else {
            // No free UID, a row at the server coordinates, or a thread row
            // that changed: nothing written (rolled back), general path.
            return Ok(None);
        };
        let mailbox_role = row.get_opt_string("role");
        let email_state = row
            .get_opt_i64("email_state")
            .and_then(|state| u64::try_from(state).ok());
        tx.commit().await?;
        Ok(Some(MessageIngestOutcome {
            stable_id,
            existed: false,
            changed: true,
            email_state,
            mailbox_role,
            thread_id,
        }))
    }

    /// As [`Store::ingest_message_with_index_debt`], with the thread row
    /// resolved (read or inserted) inside the same transaction.
    pub async fn ingest_message_threaded(
        &self,
        m: &MessageUpsert<'_>,
        raw: &[u8],
        defer_index: bool,
        thread: Option<IngestThread<'_>>,
    ) -> Result<MessageIngestOutcome, StoreError> {
        self.upsert_body(m, raw, true, defer_index, thread).await
    }

    /// Opaque provider IDs establish identity independently of numeric coordinates.
    /// Publish that association in the same transaction as the body and message.
    pub async fn ingest_opaque_message_with_index_debt(
        &self,
        m: &MessageUpsert<'_>,
        opaque_id: &str,
        raw: &[u8],
        defer_index: bool,
    ) -> Result<MessageIngestOutcome, StoreError> {
        self.ingest_opaque_message_threaded(m, opaque_id, raw, defer_index, None)
            .await
    }

    /// As [`Store::ingest_opaque_message_with_index_debt`], with the thread
    /// row resolved inside the same transaction.
    pub async fn ingest_opaque_message_threaded(
        &self,
        m: &MessageUpsert<'_>,
        opaque_id: &str,
        raw: &[u8],
        defer_index: bool,
        thread: Option<IngestThread<'_>>,
    ) -> Result<MessageIngestOutcome, StoreError> {
        if m.uidvalidity != 0 || opaque_id.is_empty() {
            return Err(StoreError::Invalid("opaque message coordinates"));
        }
        // Opaque coordinates are ineligible for refetchable-body leases.
        let blob_ref = self.body_reference(m.account_id, raw);
        let sealed = self.prepare_body_seal(m.account_id, raw, &blob_ref).await?;
        let mut tx = self.backend.begin().await?;
        let body = self
            .put_body_tx(m.account_id, &blob_ref, raw, sealed, false, &mut tx)
            .await?;
        let message = MessageUpsert {
            blob_ref: Some(&blob_ref),
            ..m.clone()
        };
        let outcome = self
            .upsert_message_in_tx(&message, &mut tx, true, Some(opaque_id), body, thread)
            .await?;
        if defer_index {
            crate::publication_mutations::record_index_debt(
                &mut tx,
                m.account_id,
                std::slice::from_ref(&outcome.stable_id),
                "reconcile",
            )
            .await?;
        }
        tx.commit().await?;
        Ok(outcome)
    }

    pub(crate) async fn prepare_message_body(
        &self,
        m: &MessageUpsert<'_>,
        raw: &[u8],
    ) -> Result<(Option<String>, Option<Vec<u8>>), StoreError> {
        let blob_ref = self.body_reference(m.account_id, raw);
        // An engine-local message (UIDVALIDITY 0, or no UID) never has a body
        // lease: `register_refetchable_cached_body` refuses those coordinates,
        // so the expiry read below cannot match. Its body is sealed without
        // asking whether a copy exists; `put_body_tx` checks again inside the
        // transaction and keeps an existing copy.
        if m.uidvalidity == 0 || m.uid == 0 {
            return Ok((Some(blob_ref.clone()), Some(self.key.seal(raw)?)));
        }
        // A header/full-sync replay must not refill an intentionally expired
        // immutable body and immediately expire it again. Changed content or
        // coordinates still get a normal cache fill; explicit reader refills use
        // cache_refetched_message_body and bypass this background suppression.
        let expired = q(MESSAGE_BODY_EXPIRED_SQL)
            .bind(m.account_id)
            .bind(m.mailbox_id)
            .bind(i64::from(m.uidvalidity))
            .bind(i64::from(m.uid))
            .bind(&blob_ref)
            .fetch_optional(&self.backend)
            .await?
            .is_some();
        if expired {
            return Ok((None, None));
        }
        let sealed = self.prepare_body_seal(m.account_id, raw, &blob_ref).await?;
        Ok((Some(blob_ref), sealed))
    }

    pub(crate) async fn upsert_prepared_body_tx(
        &self,
        m: &MessageUpsert<'_>,
        raw: &[u8],
        prepared: (Option<String>, Option<Vec<u8>>),
        record_changes: bool,
        tx: &mut crate::backend::Tx,
    ) -> Result<MessageIngestOutcome, StoreError> {
        self.upsert_prepared_body_threaded_tx(m, raw, prepared, record_changes, tx, None)
            .await
    }

    async fn upsert_prepared_body_threaded_tx(
        &self,
        m: &MessageUpsert<'_>,
        raw: &[u8],
        prepared: (Option<String>, Option<Vec<u8>>),
        record_changes: bool,
        tx: &mut crate::backend::Tx,
        thread: Option<IngestThread<'_>>,
    ) -> Result<MessageIngestOutcome, StoreError> {
        let (blob_ref, sealed) = prepared;
        if let Some(blob_ref) = blob_ref {
            let body = self
                .put_body_tx(m.account_id, &blob_ref, raw, sealed, false, tx)
                .await?;
            self.upsert_message_in_tx(
                &MessageUpsert {
                    blob_ref: Some(&blob_ref),
                    ..m.clone()
                },
                tx,
                record_changes,
                None,
                body,
                thread,
            )
            .await
        } else {
            // An identical background replay preserves an expired body's cleaned
            // envelope, including a concurrent explicit reader refill.
            self.upsert_message_in_tx(
                &MessageUpsert {
                    blob_ref: None,
                    envelope: None,
                    ..m.clone()
                },
                tx,
                record_changes,
                None,
                BodyCheck::Unchecked,
                thread,
            )
            .await
        }
    }

    async fn upsert_body(
        &self,
        m: &MessageUpsert<'_>,
        raw: &[u8],
        record_changes: bool,
        defer_index: bool,
        thread: Option<IngestThread<'_>>,
    ) -> Result<MessageIngestOutcome, StoreError> {
        let prepared = self.prepare_message_body(m, raw).await?;
        let mut tx = self.backend.begin().await?;
        let outcome = self
            .upsert_prepared_body_threaded_tx(m, raw, prepared, record_changes, &mut tx, thread)
            .await?;
        if defer_index {
            crate::publication_mutations::record_index_debt(
                &mut tx,
                m.account_id,
                std::slice::from_ref(&outcome.stable_id),
                "reconcile",
            )
            .await?;
        }
        tx.commit().await?;
        Ok(outcome)
    }

    async fn upsert_message_tx(
        &self,
        m: &MessageUpsert<'_>,
        mut tx: crate::backend::Tx,
        skip_unchanged: bool,
    ) -> Result<MessageIngestOutcome, StoreError> {
        let outcome = self
            .upsert_message_in_tx(m, &mut tx, skip_unchanged, None, BodyCheck::Unchecked, None)
            .await?;
        tx.commit().await?;
        Ok(outcome)
    }

    async fn upsert_message_in_tx(
        &self,
        m: &MessageUpsert<'_>,
        tx: &mut crate::backend::Tx,
        skip_unchanged: bool,
        opaque_id: Option<&str>,
        body: BodyCheck,
        thread: Option<IngestThread<'_>>,
    ) -> Result<MessageIngestOutcome, StoreError> {
        // `put_body_tx` already took the per-account body lock in this
        // transaction and confirmed the body row of this account.
        let body = if m.blob_ref.is_some() {
            body
        } else {
            BodyCheck::Unchecked
        };
        if body == BodyCheck::Unchecked {
            crate::background_maintenance::lock_body_account(tx, m.account_id).await?;
        }
        crate::header_envelope::lock_parent(tx, m.account_id).await?;
        if let Some(blob) = m.blob_ref {
            if body == BodyCheck::Unchecked
                && q("SELECT blob_ref FROM bodies WHERE blob_ref=?1 AND account_id=?2")
                    .bind(blob)
                    .bind(m.account_id)
                    .fetch_opt_scalar_string_tx(tx)
                    .await?
                    .is_none()
            {
                return Err(StoreError::NotFound);
            }
            if body != (BodyCheck::Ensured { inserted: true }) {
                q("DELETE FROM body_gc_candidate WHERE blob_ref=?1")
                    .bind(blob)
                    .execute_tx(tx)
                    .await?;
            }
        }
        let allocated;
        let mut mailbox_role = None;
        let (m, existing, previous_alias) = if let Some(opaque_id) = opaque_id {
            let target = opaque_ingest_target(tx, m, opaque_id).await?;
            allocated = MessageUpsert {
                uid: target.uid,
                ..m.clone()
            };
            (&allocated, target.message, target.previous_alias)
        } else {
            // A missing mailbox and a foreign one have the same outcome. The
            // statement also locks the mailbox row and reads its role.
            let Some(mailbox) =
                q("UPDATE mailboxes SET id=id WHERE id=?1 AND account_id=?2 RETURNING role")
                    .bind(m.mailbox_id)
                    .bind(m.account_id)
                    .fetch_all_tx(tx)
                    .await?
                    .into_iter()
                    .next()
            else {
                return Err(StoreError::NotFound);
            };
            mailbox_role = mailbox.get_opt_string("role");
            let existing = if m.uidvalidity == 0 {
                // Engine-local coordinate: the UID is a hash and may repeat.
                let (uid, row) = local_ingest_target(tx, m).await?;
                allocated = MessageUpsert { uid, ..m.clone() };
                row
            } else {
                allocated = m.clone();
                q("SELECT stable_id, flags_json FROM messages
                 WHERE account_id = ?1 AND mailbox_id = ?2 AND uidvalidity = ?3 AND uid = ?4")
                .bind(m.account_id)
                .bind(m.mailbox_id)
                .bind(m.uidvalidity as i64)
                .bind(m.uid as i64)
                .fetch_all_tx(tx)
                .await?
                .into_iter()
                .next()
            };
            let m = &allocated;

            // Identity match across a UIDVALIDITY change.
            let existing = match existing {
                Some(row) => Some(row),
                None => match (m.message_id, m.internaldate) {
                    (Some(mid), Some(date)) => q("SELECT stable_id, flags_json FROM messages
                         WHERE account_id = ?1 AND mailbox_id = ?2 AND message_id = ?3
                           AND internaldate = ?4 AND size = ?5 AND uidvalidity != ?6
                         LIMIT 1")
                    .bind(m.account_id)
                    .bind(m.mailbox_id)
                    .bind(mid)
                    .bind(date)
                    .bind(to_i64(m.size))
                    .bind(m.uidvalidity as i64)
                    .fetch_all_tx(tx)
                    .await?
                    .into_iter()
                    .next(),
                    _ => None,
                },
            };
            (m, existing, None)
        };
        // The thread row, after the mailbox lock and before the message row
        // (lock order: body lock, account, mailbox, thread, message).
        let resolved_thread;
        let reencoded;
        let threaded;
        let m = match &thread {
            None => m,
            Some(thread) => {
                resolved_thread = resolve_thread_tx(tx, m.account_id, thread, m.thread_id).await?;
                reencoded = (m.thread_id != Some(resolved_thread.as_str()) && m.envelope.is_some())
                    .then(|| (thread.envelope_for)(&resolved_thread));
                threaded = MessageUpsert {
                    thread_id: Some(&resolved_thread),
                    envelope: reencoded.as_deref().or(m.envelope),
                    ..m.clone()
                };
                &threaded
            }
        };
        // Existing opaque IDs can follow a provider move between mailboxes.
        let source_mailbox = opaque_id
            .and(existing.as_ref())
            .map(|row| row.get_string("mailbox_id"))
            .filter(|source| source != m.mailbox_id);
        let previous_unread = existing
            .as_ref()
            .map(|row| flags_json_is_unread(&row.get_string("flags_json")));
        let (stable_id, existed) = match existing {
            Some(row) => (row.get_string("stable_id"), true),
            None => (seal::random_token(), false),
        };
        if existed && skip_unchanged {
            let previous = q("SELECT mailbox_id,uid,uidvalidity,message_id,thread_id,internaldate,size,flags_json,blob_ref,envelope_json FROM messages WHERE stable_id=?1 AND account_id=?2")
                .bind(&stable_id).bind(m.account_id).fetch_all_tx(tx).await?;
            if let Some(previous) = previous.first() {
                let same_fields = previous.get_string("mailbox_id") == m.mailbox_id
                    && previous.get_i64("uid") == i64::from(m.uid)
                    && previous.get_i64("uidvalidity") == i64::from(m.uidvalidity)
                    && previous.get_opt_string("message_id").as_deref() == m.message_id
                    && previous.get_opt_string("thread_id").as_deref() == m.thread_id
                    && previous.get_opt_string("internaldate").as_deref() == m.internaldate
                    && previous.get_i64("size") == to_i64(m.size)
                    && same_ingest_flags(&previous.get_string("flags_json"), m.flags_json)
                    && m.blob_ref.is_none_or(|blob| {
                        previous.get_opt_string("blob_ref").as_deref() == Some(blob)
                    });
                // Ciphertexts have randomized nonces. Compare plaintext only
                // when every cheap field matches; missing input means preserve.
                let same_envelope = if same_fields {
                    match m.envelope {
                        None => true,
                        Some(incoming) => match previous.opt_blob_slice("envelope_json") {
                            Some(sealed) => self.key.open(sealed).is_ok_and(|plaintext| {
                                plaintext.as_slice() == incoming || matches!(
                                    (serde_json::from_slice::<serde_json::Value>(&plaintext), serde_json::from_slice::<serde_json::Value>(incoming)),
                                    (Ok(left), Ok(right)) if left == right
                                )
                            }),
                            None => false,
                        },
                    }
                } else {
                    false
                };
                if same_fields && same_envelope {
                    if let Some(opaque_id) = opaque_id {
                        publish_opaque_alias(
                            tx,
                            m.account_id,
                            opaque_id,
                            &stable_id,
                            previous_alias.as_deref(),
                        )
                        .await?;
                    }
                    return Ok(MessageIngestOutcome {
                        stable_id,
                        existed,
                        changed: false,
                        email_state: None,
                        mailbox_role,
                        thread_id: m.thread_id.map(str::to_owned),
                    });
                }
            }
        }
        let sealed_env = m.envelope.map(|bytes| self.key.seal(bytes)).transpose()?;
        // Upsert the full row under the resolved stable_id.
        q("INSERT INTO messages
                 (stable_id, account_id, mailbox_id, uid, uidvalidity, message_id, thread_id,
                  internaldate, size, flags_json, envelope_json, blob_ref)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)
             ON CONFLICT(stable_id) DO UPDATE SET
                 mailbox_id = excluded.mailbox_id,
                 uid = excluded.uid,
                 uidvalidity = excluded.uidvalidity,
                 message_id = excluded.message_id,
                 thread_id = excluded.thread_id,
                 internaldate = excluded.internaldate,
                 size = excluded.size,
                 flags_json = excluded.flags_json,
                 envelope_json = COALESCE(excluded.envelope_json, messages.envelope_json),
                 blob_ref = COALESCE(excluded.blob_ref, messages.blob_ref)")
        .bind(&stable_id)
        .bind(m.account_id)
        .bind(m.mailbox_id)
        .bind(m.uid as i64)
        .bind(m.uidvalidity as i64)
        .bind(m.message_id)
        .bind(m.thread_id)
        .bind(m.internaldate)
        .bind(to_i64(m.size))
        .bind(m.flags_json)
        .bind(sealed_env)
        .bind(m.blob_ref)
        .execute_tx(tx)
        .await?;
        if let Some(opaque_id) = opaque_id {
            publish_opaque_alias(
                tx,
                m.account_id,
                opaque_id,
                &stable_id,
                previous_alias.as_deref(),
            )
            .await?;
        }
        let now_unread = flags_json_is_unread(m.flags_json);
        let (total_delta, unread_delta) = if let Some(source) = &source_mailbox {
            shift_counters_tx(
                tx,
                m.account_id,
                source,
                -1,
                -i64::from(previous_unread.unwrap_or(false)),
            )
            .await?;
            (1, i64::from(now_unread))
        } else {
            (
                i64::from(previous_unread.is_none()),
                i64::from(now_unread) - i64::from(previous_unread.unwrap_or(false)),
            )
        };
        shift_counters_tx(tx, m.account_id, m.mailbox_id, total_delta, unread_delta).await?;

        let mut email_state = None;
        if skip_unchanged {
            crate::header_envelope::refresh_tx(tx, &self.key, m.account_id, &stable_id, m.envelope)
                .await?;
            let now = chrono::Utc::now().to_rfc3339();
            for (kind, id, op) in [
                (
                    "Email",
                    stable_id.as_str(),
                    if existed { "updated" } else { "created" },
                ),
                ("Mailbox", m.mailbox_id, "updated"),
            ]
            .into_iter()
            .chain(
                source_mailbox
                    .as_deref()
                    .map(|source| ("Mailbox", source, "updated")),
            ) {
                let rows = crate::v2::record_change_row(
                    self.backend.dialect(),
                    m.account_id,
                    kind,
                    id,
                    op,
                    &now,
                )
                .fetch_all_tx(tx)
                .await?;
                if kind == "Email" {
                    email_state = rows
                        .first()
                        .and_then(|row| u64::try_from(row.get_i64("state")).ok());
                }
            }
        }
        if !skip_unchanged {
            crate::header_envelope::refresh_tx(tx, &self.key, m.account_id, &stable_id, m.envelope)
                .await?;
        }
        Ok(MessageIngestOutcome {
            stable_id,
            existed,
            changed: true,
            email_state,
            mailbox_role,
            thread_id: m.thread_id.map(str::to_owned),
        })
    }

    /// Fetch a message row by stable id.
    pub async fn get_message(&self, stable_id: &str) -> Result<Message, StoreError> {
        let row = q(
            "SELECT stable_id, account_id, mailbox_id, uid, uidvalidity, message_id, thread_id,
                    internaldate, size, flags_json, blob_ref, cache_revision
             FROM messages WHERE stable_id = ?1",
        )
        .bind(stable_id)
        .fetch_optional(&self.backend)
        .await?
        .ok_or(StoreError::NotFound)?;
        Ok(Self::message_from_row(&row))
    }

    /// Read the owned message revision and its full envelope in one snapshot
    /// before repairing a missing reader projection.
    pub async fn get_account_message_with_envelope(
        &self,
        account_id: &str,
        stable_id: &str,
    ) -> Result<(Message, Option<Vec<u8>>), StoreError> {
        let row = q(
            "SELECT stable_id, account_id, mailbox_id, uid, uidvalidity, message_id, thread_id,
                    internaldate, size, flags_json, blob_ref, cache_revision, envelope_json
             FROM messages WHERE account_id = ?1 AND stable_id = ?2",
        )
        .bind(account_id)
        .bind(stable_id)
        .fetch_optional(&self.backend)
        .await?
        .ok_or(StoreError::NotFound)?;
        let envelope = row
            .opt_blob_slice("envelope_json")
            .map(|sealed| self.key.open(sealed))
            .transpose()?;
        Ok((Self::message_from_row(&row), envelope))
    }

    pub async fn message_move_coordinates(
        &self,
        account_id: &str,
        stable_id: &str,
        destination_id: &str,
    ) -> Result<MessageMoveCoordinates, StoreError> {
        let row = q(
            "SELECT m.stable_id, m.account_id, m.mailbox_id, m.uid, m.uidvalidity,
                    m.message_id, m.thread_id, m.internaldate, m.size, m.flags_json,
                    m.blob_ref, m.cache_revision, src.name AS source_name,
                    dest.name AS destination_name, dest.uidvalidity AS destination_uidvalidity
             FROM messages m
             JOIN mailboxes src ON src.id = m.mailbox_id AND src.account_id = m.account_id
             JOIN mailboxes dest ON dest.id = ?3 AND dest.account_id = m.account_id
             WHERE m.stable_id = ?2 AND m.account_id = ?1",
        )
        .bind(account_id)
        .bind(stable_id)
        .bind(destination_id)
        .fetch_optional(&self.backend)
        .await?
        .ok_or(StoreError::NotFound)?;
        Ok(MessageMoveCoordinates {
            message: Self::message_from_row(&row),
            source_name: row.get_string("source_name"),
            destination_name: row.get_string("destination_name"),
            destination_uidvalidity: u32_from(&row, "destination_uidvalidity"),
        })
    }

    /// Fetch a whole page of message rows in **one** statement (26.20 t22-e1).
    ///
    /// The batch form of [`Store::get_message`]: the returned vector is the same
    /// length as `stable_ids` and positionally aligned with it, where `None` is
    /// the id that [`Store::get_message`] would have answered with
    /// [`StoreError::NotFound`]. Ordering, duplicates and holes are all
    /// preserved, so `get_messages(ids)` is interchangeable with
    /// `ids.map(get_message)` as a *sequence*.
    ///
    /// `Email/get` for a 50-id page previously issued 50 of these round trips
    /// (150 store statements across the three getters, inside 163 for the
    /// request). It issues one here, whatever the page size. That is invisible on
    /// SQLite and worth ~12× on Postgres, where every one of those awaits was a
    /// network round trip.
    ///
    /// An empty slice issues **no** statement.
    pub async fn get_messages(
        &self,
        stable_ids: &[String],
    ) -> Result<Vec<Option<Message>>, StoreError> {
        if stable_ids.is_empty() {
            return Ok(Vec::new());
        }
        let sql = match self.backend.dialect() {
            Dialect::Sqlite => {
                "SELECT stable_id, account_id, mailbox_id, uid, uidvalidity, message_id, thread_id,
                        internaldate, size, flags_json, blob_ref, cache_revision
                 FROM messages WHERE stable_id IN (SELECT value FROM json_each(?1))"
            }
            Dialect::Postgres => {
                "SELECT stable_id, account_id, mailbox_id, uid, uidvalidity, message_id, thread_id,
                        internaldate, size, flags_json, blob_ref, cache_revision
                 FROM messages
                 WHERE stable_id IN (SELECT value FROM json_array_elements_text(?1::json))"
            }
        };
        let rows = q(sql)
            .bind(id_list_json(stable_ids))
            .fetch_all(&self.backend)
            .await?;
        let found: HashMap<String, Message> = rows
            .iter()
            .map(|r| {
                let m = Self::message_from_row(r);
                (m.stable_id.clone(), m)
            })
            .collect();
        Ok(project_in_order(stable_ids, found))
    }

    /// Account-scoped batch read for authenticated message projections. Foreign
    /// IDs are absent before any envelope decryption; order/duplicates survive.
    pub async fn get_account_messages(
        &self,
        account_id: &str,
        stable_ids: &[String],
    ) -> Result<Vec<Option<Message>>, StoreError> {
        if stable_ids.is_empty() {
            return Ok(Vec::new());
        }
        let sql = match self.backend.dialect() {
            Dialect::Sqlite => {
                "SELECT stable_id, account_id, mailbox_id, uid, uidvalidity, message_id, thread_id,
                        internaldate, size, flags_json, blob_ref, cache_revision
                 FROM messages WHERE +account_id=?2 AND stable_id IN (SELECT value FROM json_each(?1))"
            }
            Dialect::Postgres => {
                "SELECT stable_id, account_id, mailbox_id, uid, uidvalidity, message_id, thread_id,
                        internaldate, size, flags_json, blob_ref, cache_revision
                 FROM messages
                 WHERE account_id=?2 AND stable_id IN (SELECT value FROM json_array_elements_text(?1::json))"
            }
        };
        let rows = q(sql)
            .bind(id_list_json(stable_ids))
            .bind(account_id)
            .fetch_all(&self.backend)
            .await?;
        let found: HashMap<String, Message> = rows
            .iter()
            .map(|r| {
                let m = Self::message_from_row(r);
                (m.stable_id.clone(), m)
            })
            .collect();
        Ok(project_in_order(stable_ids, found))
    }

    /// Fetch Email/set source rows and the mailbox names needed for upstream flags
    /// from the same snapshot. A missing mailbox name is left for the caller's
    /// normal per-message error handling.
    pub async fn email_update_sources(
        &self,
        account_id: &str,
        stable_ids: &[String],
    ) -> Result<Vec<(Message, Option<String>)>, StoreError> {
        use std::borrow::Cow;
        let (variant, ids) = match stable_ids {
            [] => return Ok(Vec::new()),
            [id] => (0, Cow::Borrowed(id.as_str())),
            _ => (
                if self.backend.dialect() == Dialect::Sqlite {
                    1
                } else {
                    2
                },
                Cow::Owned(id_list_json(stable_ids)),
            ),
        };
        static SQL: std::sync::OnceLock<[String; 3]> = std::sync::OnceLock::new();
        let sql = &SQL.get_or_init(|| {
            [
                "m.account_id = ?2 AND m.stable_id = ?1",
                "+m.account_id = ?2 AND m.stable_id IN (SELECT value FROM json_each(?1))",
                "m.account_id = ?2 AND m.stable_id IN (SELECT value FROM json_array_elements_text(?1::json))",
            ]
            .map(|id_filter| {
                format!(
                    "SELECT m.stable_id, m.account_id, m.mailbox_id, m.uid, m.uidvalidity,
                        m.message_id, m.thread_id, m.internaldate, m.size, m.flags_json,
                        m.blob_ref, m.cache_revision, mb.name AS source_name
                 FROM messages m
                 LEFT JOIN mailboxes mb ON mb.id = m.mailbox_id AND mb.account_id = m.account_id
                                       AND m.uidvalidity <> 0
                 WHERE {id_filter}"
                )
            })
        })[variant];
        let rows = q(sql)
            .bind(ids.as_ref())
            .bind(account_id)
            .fetch_all(&self.backend)
            .await?;
        Ok(rows
            .iter()
            .map(|row| {
                (
                    Self::message_from_row(row),
                    row.get_opt_string("source_name"),
                )
            })
            .collect())
    }

    /// Current mailbox and flags for a narrow Email/get readback. The account
    /// predicate also applies to the single-ID lookup following a mutation.
    pub async fn account_message_memberships(
        &self,
        account_id: &str,
        stable_ids: &[String],
    ) -> Result<HashMap<String, (String, String)>, StoreError> {
        self.message_membership_snapshot(account_id, stable_ids, false)
            .await
            .map(|(memberships, _)| memberships)
    }

    /// Fetch membership readback and its JMAP state in the same snapshot.
    pub async fn account_message_memberships_with_state(
        &self,
        account_id: &str,
        stable_ids: &[String],
    ) -> Result<
        (
            HashMap<String, (String, String)>,
            crate::SessionStateCounters,
        ),
        StoreError,
    > {
        self.message_membership_snapshot(account_id, stable_ids, true)
            .await
    }

    async fn message_membership_snapshot(
        &self,
        account_id: &str,
        stable_ids: &[String],
        with_state: bool,
    ) -> Result<
        (
            HashMap<String, (String, String)>,
            crate::SessionStateCounters,
        ),
        StoreError,
    > {
        use std::borrow::Cow;
        if stable_ids.len() > 5000 {
            return Err(StoreError::Invalid(
                "message projection batch exceeds 5000 IDs",
            ));
        }
        let selection = match stable_ids {
            [] if !with_state => {
                return Ok((
                    HashMap::new(),
                    crate::state_counters::read_session_states([]),
                ));
            }
            [id] => (0, Cow::Borrowed(id.as_str())),
            _ => (
                if self.backend.dialect() == Dialect::Sqlite {
                    1
                } else {
                    2
                },
                Cow::Owned(id_list_json(stable_ids)),
            ),
        };
        let (variant, ids) = selection;
        static WITH_STATE: std::sync::OnceLock<[String; 3]> = std::sync::OnceLock::new();
        let sql = if with_state {
            &WITH_STATE.get_or_init(|| {
                MESSAGE_MEMBERSHIP_SELECTS.map(|select| {
                    format!(
                        "SELECT 'member' AS family, '' AS type, CAST(NULL AS BIGINT) AS state,
                        stable_id, mailbox_id, flags_json FROM ({select}) members
                 UNION ALL SELECT family,type,state,NULL,NULL,NULL FROM ({}) counters",
                        crate::state_counters::session_states_sql(),
                    )
                })
            })[variant]
        } else {
            MESSAGE_MEMBERSHIP_SELECTS[variant]
        };
        let rows = q(sql)
            .bind(account_id)
            .bind(ids.as_ref())
            .fetch_all(&self.backend)
            .await?;
        let mut members = HashMap::with_capacity(stable_ids.len());
        let mut counters = Vec::new();
        for row in rows {
            if with_state && row.get_string("family") != "member" {
                counters.push(row);
            } else {
                members.insert(
                    row.get_string("stable_id"),
                    (row.get_string("mailbox_id"), row.get_string("flags_json")),
                );
            }
        }
        Ok((
            members,
            crate::state_counters::read_session_states(counters),
        ))
    }

    // A single reader open should seek the stable_id primary key. Without
    // planner statistics SQLite can otherwise scan every row in the account
    // for an IN (json_each(...)) containing just one ID.
    fn message_metadata_query(
        &self,
        account_id: &str,
        ids: &[String],
        posture: bool,
    ) -> crate::backend::Sql {
        macro_rules! select {
            ($flag:literal, $join:literal, $predicate:literal) => {
                concat!(
                    "SELECT m.stable_id,m.account_id,m.mailbox_id,m.uid,m.uidvalidity,m.message_id,
                            m.thread_id,m.internaldate,m.size,m.flags_json,m.blob_ref,m.cache_revision,
                            mm.stable_id AS meta_stable_id,mm.pinned,mm.snoozed_until,mm.follow_up_at",
                    $flag,
                    " FROM messages m LEFT JOIN message_meta mm ON mm.stable_id=m.stable_id",
                    $join,
                    " WHERE ", $predicate
                )
            };
        }
        macro_rules! statement {
            ($predicate:literal) => {
                if posture {
                    select!(
                        ",CAST(CASE WHEN z.account_id IS NULL THEN 0 WHEN z.enabled=0 THEN 0 ELSE 1 END AS BIGINT) AS zero_access",
                        " LEFT JOIN zeroaccess_accounts z ON z.account_id=m.account_id",
                        $predicate
                    )
                } else {
                    select!("", "", $predicate)
                }
            };
        }
        if let [id] = ids {
            return q(statement!("m.account_id=?2 AND m.stable_id=?1"))
                .bind(id)
                .bind(account_id);
        }
        let sql = match self.backend.dialect() {
            Dialect::Sqlite => {
                statement!("+m.account_id=?2 AND m.stable_id IN(SELECT value FROM json_each(?1))")
            }
            Dialect::Postgres => {
                statement!(
                    "m.account_id=?2 AND m.stable_id IN(SELECT value FROM json_array_elements_text(?1::json))"
                )
            }
        };
        q(sql).bind(id_list_json(ids)).bind(account_id)
    }

    /// Fresh owned message coordinates and optional local metadata in one read.
    /// No envelope/body payload is selected or decrypted. Missing metadata stays
    /// None; duplicate IDs and missing/foreign rows retain positional semantics.
    /// Existing single-purpose getters remain unchanged for other callers.
    pub async fn get_account_messages_with_metas(
        &self,
        account_id: &str,
        stable_ids: &[String],
    ) -> Result<Vec<Option<(Message, Option<crate::StoredMeta>)>>, StoreError> {
        if stable_ids.len() > 5000 {
            return Err(StoreError::Invalid(
                "message projection batch exceeds 5000 IDs",
            ));
        }
        if stable_ids.is_empty() {
            return Ok(Vec::new());
        }
        let rows = self
            .message_metadata_query(account_id, stable_ids, false)
            .fetch_all(&self.backend)
            .await?;
        let found = rows.iter().map(Self::message_with_meta_from_row).collect();
        Ok(project_in_order(stable_ids, found))
    }

    pub(crate) fn message_with_meta_from_row(
        row: &Row,
    ) -> (String, (Message, Option<crate::StoredMeta>)) {
        let message = Self::message_from_row(row);
        let metadata = row
            .get_opt_string("meta_stable_id")
            .map(|_| crate::StoredMeta {
                pinned: row.get_i64("pinned") != 0,
                snoozed_until: row.get_opt_string("snoozed_until"),
                follow_up_at: row.get_opt_string("follow_up_at"),
            });
        (message.stable_id.clone(), (message, metadata))
    }

    /// [`Store::get_account_messages_with_metas`] plus the owning account's
    /// zero-access flag, read in the **same statement** (t34-e12).
    ///
    /// The flag is `Some(true)` when the account has a `zeroaccess_accounts`
    /// row whose `enabled` is anything but `0` (fail closed: a malformed value
    /// counts as zero-access), `Some(false)` when it has no row or `enabled=0`,
    /// and `None` when no requested row is owned by `account_id`, because then
    /// the statement returned no row to carry it. The flag is the same answer
    /// `get_zeroaccess` gives, at the same snapshot as the rows it accompanies,
    /// so an engine whose posture source is this Store needs no separate posture
    /// read for the page.
    pub async fn get_account_messages_with_metas_and_posture(
        &self,
        account_id: &str,
        stable_ids: &[String],
    ) -> Result<
        (
            Vec<Option<(Message, Option<crate::StoredMeta>)>>,
            Option<bool>,
        ),
        StoreError,
    > {
        if stable_ids.len() > 5000 {
            return Err(StoreError::Invalid(
                "message projection batch exceeds 5000 IDs",
            ));
        }
        if stable_ids.is_empty() {
            return Ok((Vec::new(), None));
        }
        let rows = self
            .message_metadata_query(account_id, stable_ids, true)
            .fetch_all(&self.backend)
            .await?;
        // Every row is owned by `account_id` (the WHERE clause), so they all
        // carry the same flag; any row answering zero-access wins regardless.
        let zero_access =
            (!rows.is_empty()).then(|| rows.iter().any(|row| row.get_i64("zero_access") != 0));
        let found = rows.iter().map(Self::message_with_meta_from_row).collect();
        Ok((project_in_order(stable_ids, found), zero_access))
    }

    /// Open a whole page of sealed envelopes in **one** statement (26.20 t22-e1).
    ///
    /// The batch form of [`Store::get_envelope`], positionally aligned with
    /// `stable_ids` exactly as [`Store::get_messages`] is. `None` covers **both**
    /// of the single getter's negative answers — no such message, and a message
    /// with no stored envelope — because every caller (`Engine::build_email`,
    /// the snippet path) already collapses them: with no envelope bytes it falls
    /// back to re-parsing the sealed body. Callers that must tell the two apart
    /// have the row itself from [`Store::get_messages`], which is `None` only in
    /// the first case.
    ///
    /// Each envelope is opened under the store [`crate::ServerKey`] as it is
    /// mapped; a seal failure fails the whole batch rather than being silently
    /// projected to `None`.
    pub async fn get_envelopes(
        &self,
        stable_ids: &[String],
    ) -> Result<Vec<Option<Vec<u8>>>, StoreError> {
        if stable_ids.is_empty() {
            return Ok(Vec::new());
        }
        let sql = match self.backend.dialect() {
            Dialect::Sqlite => {
                "SELECT stable_id, envelope_json FROM messages
                 WHERE stable_id IN (SELECT value FROM json_each(?1))"
            }
            Dialect::Postgres => {
                "SELECT stable_id, envelope_json FROM messages
                 WHERE stable_id IN (SELECT value FROM json_array_elements_text(?1::json))"
            }
        };
        let rows = q(sql)
            .bind(id_list_json(stable_ids))
            .fetch_all(&self.backend)
            .await?;
        let mut found: HashMap<String, Vec<u8>> = HashMap::with_capacity(rows.len());
        for r in &rows {
            if let Some(sealed) = r.opt_blob_slice("envelope_json") {
                found.insert(r.get_string("stable_id"), self.key.open(sealed)?);
            }
        }
        Ok(project_in_order(stable_ids, found))
    }

    /// Account-scoped batch read for authenticated message projections. Foreign
    /// IDs are absent before any envelope decryption; order/duplicates survive.
    pub async fn get_account_envelopes(
        &self,
        account_id: &str,
        stable_ids: &[String],
    ) -> Result<Vec<Option<Vec<u8>>>, StoreError> {
        if stable_ids.is_empty() {
            return Ok(Vec::new());
        }
        if let [id] = stable_ids {
            return Ok(vec![self.get_account_envelope(account_id, id).await?]);
        }
        let sql = match self.backend.dialect() {
            Dialect::Sqlite => {
                "SELECT stable_id, envelope_json FROM messages
                 WHERE +account_id=?2 AND stable_id IN (SELECT value FROM json_each(?1))"
            }
            Dialect::Postgres => {
                "SELECT stable_id, envelope_json FROM messages
                 WHERE account_id=?2 AND stable_id IN (SELECT value FROM json_array_elements_text(?1::json))"
            }
        };
        let rows = q(sql)
            .bind(id_list_json(stable_ids))
            .bind(account_id)
            .fetch_all(&self.backend)
            .await?;
        let mut found: HashMap<String, Vec<u8>> = HashMap::with_capacity(rows.len());
        for r in &rows {
            if let Some(sealed) = r.opt_blob_slice("envelope_json") {
                found.insert(r.get_string("stable_id"), self.key.open(sealed)?);
            }
        }
        Ok(project_in_order(stable_ids, found))
    }

    /// Count cached message rows directly. Also used where callers need a
    /// count independent of the maintained mailbox counter.
    ///
    /// An exact `COUNT(*)`, answered from an index without touching the table on
    /// both backends — and on both it is the **two-column**
    /// `idx_messages_mailbox_date` from 0002 that gets chosen, not 0023's wider
    /// covering index: a count needs no ordering, so the narrower index wins.
    /// Measured with and without 0023 present: Postgres `Index Only Scan`,
    /// 4.2 ms at 20 000; SQLite `USING COVERING INDEX`, 17 ms at 20 000 and
    /// 143 ms at 200 000.
    pub async fn count_messages_in_mailbox(&self, mailbox_id: &str) -> Result<u64, StoreError> {
        let n = q("SELECT COUNT(*) FROM messages WHERE mailbox_id = ?1")
            .bind(mailbox_id)
            .fetch_scalar_i64(&self.backend)
            .await?;
        Ok(n.max(0) as u64)
    }

    /// Map backend coordinates → stable id.
    pub async fn stable_id_for(
        &self,
        account_id: &str,
        mailbox_id: &str,
        uidvalidity: u32,
        uid: u32,
    ) -> Result<Option<String>, StoreError> {
        Ok(q("SELECT stable_id FROM messages
             WHERE account_id = ?1 AND mailbox_id = ?2 AND uidvalidity = ?3 AND uid = ?4")
        .bind(account_id)
        .bind(mailbox_id)
        .bind(uidvalidity as i64)
        .bind(uid as i64)
        .fetch_opt_scalar_string(&self.backend)
        .await?)
    }

    /// Map stable id → backend coordinates (mailbox + UIDVALIDITY + UID).
    pub async fn message_location(
        &self,
        stable_id: &str,
    ) -> Result<Option<MessageLocation>, StoreError> {
        let row = q("SELECT mailbox_id, uidvalidity, uid FROM messages WHERE stable_id = ?1")
            .bind(stable_id)
            .fetch_optional(&self.backend)
            .await?;
        Ok(row.map(|r| MessageLocation {
            mailbox_id: r.get_string("mailbox_id"),
            uidvalidity: u32_from(&r, "uidvalidity"),
            uid: u32_from(&r, "uid"),
        }))
    }

    /// Stable ids in a mailbox for `Email/query`, newest first (INTERNALDATE
    /// desc, UID desc, then `stable_id` as a total-order tie-break), with
    /// `limit`/`offset` paging.
    ///
    /// The sort is **total** (26.20 t22-e1): `(internaldate, uid)` is unique in
    /// every mailbox a real server produces, but nothing enforces it, and under
    /// `OFFSET` paging a non-deterministic order between two ties can show one
    /// row on two pages and drop another entirely. `stable_id` last matches
    /// `idx_messages_mailbox_page` (0023) column for column, so the total order
    /// costs no sort.
    ///
    /// A non-positive `limit` returns empty **without issuing a statement**: the
    /// paged callers clamp a client's `limit` and a clamp that lands on 0 should
    /// cost nothing, not a round trip that can only return nothing. A negative
    /// `offset` is clamped to 0 (SQLite treats a negative OFFSET as 0, Postgres
    /// rejects it — the clamp makes the two agree).
    ///
    /// # `internaldate IS NULL`: `NULLS LAST`, and why (26.20 t22-e2)
    ///
    /// t22-e1 measured this and left the reasoning here rather than fixing it,
    /// because the fix needs a migration. t22-e2 shipped both halves in one
    /// commit — this `ORDER BY` and `0025_message_paging_nulls_last.sql`. The
    /// reasoning stays here, extended, because `.orchestration/` is not tracked
    /// and a maintainer who later "simplifies" the `NULLS LAST` away needs to
    /// find out from this comment rather than from a bug report.
    ///
    /// **What was wrong.** The two backends disagreed about where undated
    /// messages sort. Under a bare `ORDER BY … DESC`, SQLite puts NULLs **last**
    /// and Postgres puts them **first**, so the same mailbox paged differently —
    /// measured with two undated rows among 20 000: SQLite's page 1 started at
    /// the newest dated message, Postgres' page 1 started with the two undated
    /// ones, above everything, permanently.
    ///
    /// This is reachable, not theoretical: `mw-pop3` supplies `internaldate:
    /// None` for **every** message it ingests, and `mw-imap`'s is an `Option`
    /// too, so any mailbox mixing POP3-ingested and dated messages hits it.
    ///
    /// **Why `LAST` and not `FIRST`.** `NULLS LAST` is the direction that
    /// *removes* a divergence instead of adding one, because there is a **third**
    /// order in play and it already agreed with SQLite. The search path sorts on
    /// `unix_secs(received_at)` with `unwrap_or(0)`
    /// (`crates/mw-engine/src/search_index.rs`), so an absent date becomes epoch
    /// 0 and an undated message sorts LAST under `receivedAt desc`. A Postgres
    /// deployment therefore showed the same user's undated mail at the **bottom**
    /// of a folder when they typed in the search box and at the **top** when they
    /// did not — same folder, same session, same messages. `NULLS LAST` makes
    /// SQL-on-Postgres, SQL-on-SQLite and the search path give one answer.
    /// `NULLS FIRST` would have made three orders out of two by moving SQLite and
    /// leaving the search path behind.
    ///
    /// It also matters beyond the ordering itself: `anchor`/`anchorOffset` ("the
    /// position of this id in this mailbox's order", see
    /// [`Store::message_position_in_mailbox`]) is only definable once the order
    /// is, and that positional query has to encode the same null rule in a
    /// `WHERE` clause.
    ///
    /// **The migration is not optional and not separable.** Postgres' index
    /// ordering for a `DESC` column is `NULLS FIRST`, so 0023's index does not
    /// satisfy this `ORDER BY`. The index is still **chosen** — it stays the
    /// access path and stays in the plan, which is exactly what makes this a
    /// silent failure — but Postgres re-adds a Sort over every row the scan
    /// produces. Measured on live PG 16, 20 000 rows at a deep offset: 15.5 ms
    /// with the old `ORDER BY`, **71.2 ms (4.6×)** with this `ORDER BY` against
    /// 0023's index, 16.7 ms with 0025's redefined index. SQLite needs no
    /// migration at all — no `NULLS FIRST/LAST` clause exists on its
    /// `CREATE INDEX`, and its `DESC` index is already NULLS-last, so the plan
    /// and the output are unchanged there.
    ///
    /// `postgres_deep_offset_page_uses_the_covering_index` asserts the plan
    /// contains no `Sort Method`, and **fails on the half-shipped version** — the
    /// `ORDER BY` without 0025. That is the guard; do not weaken it to
    /// "the index is still used", which the broken version also satisfies.
    pub async fn list_message_ids(
        &self,
        mailbox_id: &str,
        limit: i64,
        offset: i64,
    ) -> Result<Vec<String>, StoreError> {
        if limit <= 0 {
            return Ok(Vec::new());
        }
        Ok(q("SELECT stable_id FROM messages WHERE mailbox_id = ?1
             ORDER BY internaldate DESC NULLS LAST, uid DESC, stable_id
             LIMIT ?2 OFFSET ?3")
        .bind(mailbox_id)
        .bind(limit)
        .bind(offset.max(0))
        .fetch_all_scalar_string(&self.backend)
        .await?)
    }

    /// Fetch an offset page and its exact total from the same
    /// snapshot. A missing or foreign mailbox returns no page, while an owned
    /// mailbox with no messages (or an offset past the end) returns an empty page.
    pub async fn owned_mailbox_message_page(
        &self,
        account_id: &str,
        mailbox_id: &str,
        limit: i64,
        offset: i64,
    ) -> Result<Option<(Vec<String>, u64)>, StoreError> {
        Ok(self
            .owned_mailbox_message_page_inner(account_id, mailbox_id, limit, offset, false)
            .await?
            .map(|page| (page.ids, page.total)))
    }

    /// Fetch the page, total, and request-local session counters in one SQL
    /// snapshot, so the state cannot advance past the rows it accompanies.
    pub async fn owned_mailbox_message_page_with_state(
        &self,
        account_id: &str,
        mailbox_id: &str,
        limit: i64,
        offset: i64,
    ) -> Result<Option<(Vec<String>, u64, crate::SessionStateCounters)>, StoreError> {
        Ok(self
            .owned_mailbox_page_snapshot(account_id, mailbox_id, limit, offset)
            .await?
            .map(|page| (page.ids, page.total, page.counters)))
    }

    pub async fn owned_mailbox_page_snapshot(
        &self,
        account_id: &str,
        mailbox_id: &str,
        limit: i64,
        offset: i64,
    ) -> Result<Option<OwnedMailboxPage>, StoreError> {
        self.owned_mailbox_message_page_inner(account_id, mailbox_id, limit, offset, true)
            .await
    }

    /// Fetch the ordered page, its current owned message rows, posture and
    /// counters in one statement. The mailbox border and message ownership
    /// are checked in SQL. Even an empty window yields a row for the counters.
    pub async fn owned_mailbox_list_page(
        &self,
        account_id: &str,
        mailbox_id: &str,
        limit: i64,
        offset: i64,
    ) -> Result<Option<OwnedMailboxListPage>, StoreError> {
        static SQL: std::sync::OnceLock<String> = std::sync::OnceLock::new();
        let rows = q(SQL.get_or_init(|| format!(
            "WITH owned AS (
                SELECT m.id, CAST(m.total AS BIGINT) AS state, CAST(m.unread AS BIGINT) AS unread,
                       CAST(CASE WHEN z.account_id IS NULL OR z.enabled=0 THEN 0 ELSE 1 END AS BIGINT) AS zero_access
                FROM mailboxes m LEFT JOIN zeroaccess_accounts z ON z.account_id=m.account_id
                WHERE m.account_id=?1 AND m.id=?2
            ), page AS (
                SELECT stable_id,account_id,mailbox_id,uid,uidvalidity,message_id,thread_id,internaldate,size,flags_json,blob_ref,cache_revision
                FROM messages WHERE account_id=?1 AND mailbox_id=(SELECT id FROM owned)
                ORDER BY internaldate DESC NULLS LAST, uid DESC, stable_id LIMIT ?3 OFFSET ?4
            )
            SELECT * FROM (
                SELECT 'page' AS family, '' AS type, owned.state, owned.unread, owned.zero_access,
                       p.stable_id,p.account_id,p.mailbox_id,p.uid,p.uidvalidity,p.message_id,p.thread_id,p.internaldate,
                       p.size,p.flags_json,p.blob_ref,p.cache_revision,mm.stable_id AS meta_stable_id,mm.pinned,mm.snoozed_until,mm.follow_up_at,d.data_revision
                FROM owned LEFT JOIN page p ON 1=1 LEFT JOIN message_meta mm ON mm.stable_id=p.stable_id
                LEFT JOIN mail_data_rows d ON d.stable_id=p.stable_id AND d.account_id=p.account_id
                UNION ALL SELECT family,type,state,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL
                FROM ({}) counters WHERE EXISTS (SELECT 1 FROM owned)
            ) result ORDER BY internaldate DESC NULLS LAST, uid DESC NULLS LAST, stable_id, family, type",
            crate::state_counters::session_states_sql(),
        )))
        .bind(account_id)
        .bind(mailbox_id)
        .bind(limit.max(0))
        .bind(offset.max(0))
        .fetch_all(&self.backend)
        .await?;
        let mut counters = Vec::new();
        let mut ids = Vec::new();
        let mut messages = Vec::new();
        let mut mailbox = None;
        for row in rows {
            if row.get_string("family") == "page" {
                let zero_access = row.get_i64("zero_access") != 0;
                let total = row.get_i64("state").max(0) as u64;
                let unread = (!zero_access)
                    .then(|| {
                        row.get_opt_i64("unread")
                            .and_then(|value| u64::try_from(value).ok())
                    })
                    .flatten();
                mailbox = Some((total, unread, zero_access));
                if row.get_opt_string("stable_id").is_some() {
                    let (id, (message, meta)) = Self::message_with_meta_from_row(&row);
                    ids.push(id);
                    messages.push(OwnedMailboxListMessage {
                        message,
                        meta,
                        data_revision: row.get_opt_string("data_revision"),
                    });
                }
            } else {
                counters.push(row);
            }
        }
        Ok(
            mailbox.map(|(total, unread, zero_access)| OwnedMailboxListPage {
                page: OwnedMailboxPage {
                    ids,
                    total,
                    unread,
                    counters: crate::state_counters::read_session_states(counters),
                },
                messages,
                zero_access,
            }),
        )
    }

    async fn owned_mailbox_message_page_inner(
        &self,
        account_id: &str,
        mailbox_id: &str,
        limit: i64,
        offset: i64,
        with_state: bool,
    ) -> Result<Option<OwnedMailboxPage>, StoreError> {
        static SQL: std::sync::OnceLock<[String; 2]> = std::sync::OnceLock::new();
        let sql = SQL.get_or_init(|| {
            // Message writes maintain total in the same transaction. Read it
            // with the page so both describe the same cached mailbox snapshot.
            let page = "WITH owned AS (
                SELECT m.id, CAST(m.total AS BIGINT) AS state,
                       CASE WHEN NOT EXISTS (SELECT 1 FROM zeroaccess_accounts z WHERE z.account_id=m.account_id AND z.enabled<>0)
                            THEN CAST(m.unread AS BIGINT) ELSE NULL END AS unread
                FROM mailboxes m WHERE m.account_id=?1 AND m.id=?2
            ), page AS (
                SELECT stable_id, internaldate, uid FROM messages
                WHERE mailbox_id=(SELECT id FROM owned)
                ORDER BY internaldate DESC NULLS LAST, uid DESC, stable_id
                LIMIT ?3 OFFSET ?4
            )";
            let source = "FROM owned LEFT JOIN page p ON 1=1";
            let order = "ORDER BY internaldate DESC NULLS LAST, uid DESC, type";
            [
                format!("{page} SELECT p.stable_id AS type, owned.state {source} {order}"),
                format!("{page} SELECT family,type,state,unread FROM (
                    SELECT 'page' AS family, p.stable_id AS type, owned.state, p.internaldate, p.uid, owned.unread {source}
                    UNION ALL SELECT family,type,state,NULL,NULL,NULL FROM ({}) counters
                    WHERE EXISTS (SELECT 1 FROM owned)
                ) result {order}", crate::state_counters::session_states_sql()),
            ]
        });
        let rows = q(&sql[usize::from(with_state)])
            .bind(account_id)
            .bind(mailbox_id)
            .bind(limit.max(0))
            .bind(offset.max(0))
            .fetch_all(&self.backend)
            .await?;
        let mut counters = crate::SessionStateCounters {
            mail: HashMap::new(),
            pim: HashMap::new(),
            crypto: HashMap::new(),
        };
        if !with_state {
            return Ok(rows.first().map(|first| OwnedMailboxPage {
                ids: rows
                    .iter()
                    .filter_map(|row| row.get_opt_string("type"))
                    .collect(),
                total: first.get_i64("state").max(0) as u64,
                unread: None,
                counters,
            }));
        }
        let mut ids = Vec::new();
        let mut total = None;
        let mut unread = None;
        for row in rows {
            let state = row.get_i64("state").max(0) as u64;
            let map = match row.get_string("family").as_str() {
                "page" => {
                    total = Some(state);
                    unread = row
                        .get_opt_i64("unread")
                        .and_then(|value| u64::try_from(value).ok());
                    ids.extend(row.get_opt_string("type"));
                    continue;
                }
                "mail" => &mut counters.mail,
                "pim" => &mut counters.pim,
                "crypto" => &mut counters.crypto,
                _ => return Err(StoreError::Invalid("unknown counter family")),
            };
            map.insert(row.get_string("type"), state);
        }
        Ok(total.map(|total| OwnedMailboxPage {
            ids,
            total,
            unread,
            counters,
        }))
    }

    /// The account's Sent mailbox (the first `role='sent'` mailbox in
    /// [`Store::list_mailboxes`] order) with the ids of its newest `limit`
    /// messages ([`Store::list_message_ids`] order) and, for each, its thread id
    /// when the message is owned by `account_id` (the filter
    /// [`Store::get_account_messages`] applies), in **one** statement
    /// (t34-e12: the Focus sent scan was three). `None` when the account has no
    /// Sent mailbox.
    pub async fn focus_sent_scan(
        &self,
        account_id: &str,
        limit: i64,
    ) -> Result<Option<SentRecipients>, StoreError> {
        static SQL: std::sync::OnceLock<String> = std::sync::OnceLock::new();
        let rows = q(SQL.get_or_init(|| {
            format!("{FOCUS_SENT_SQL} ORDER BY internaldate DESC NULLS LAST,uid DESC,stable_id")
        }))
        .bind(account_id)
        .bind(limit.max(0))
        .fetch_all(&self.backend)
        .await?;
        Ok(Self::decode_focus_sent(&rows))
    }

    pub(crate) fn decode_focus_sent(rows: &[Row]) -> Option<SentRecipients> {
        let sent = rows.first()?.get_string("sent_id");
        let page = rows
            .iter()
            .filter_map(|row| {
                row.get_opt_string("stable_id")
                    .map(|id| (id, row.get_opt_string("owned_thread_id")))
            })
            .collect();
        Some((sent, page))
    }

    /// The zero-based position of `stable_id` in the mailbox order
    /// [`Store::list_message_ids`] returns, or `None` when the id is not in that
    /// mailbox. The `anchor`/`anchorOffset` primitive of `Email/query`
    /// (26.20 t22-e2).
    ///
    /// Resolve the anchor and count its predecessors in a single snapshot.
    /// Each count covers a disjoint range of idx_messages_mailbox_page
    /// (mailbox_id, internaldate DESC NULLS LAST, uid DESC, stable_id ASC).
    /// Separate ranges let the database stop at the anchor even with many
    /// identical dates. Deep anchors still require counting earlier entries.
    pub async fn message_position_in_mailbox(
        &self,
        mailbox_id: &str,
        stable_id: &str,
    ) -> Result<Option<u64>, StoreError> {
        let row = q("SELECT CASE WHEN a.internaldate IS NULL THEN
                (SELECT COUNT(*) FROM messages WHERE mailbox_id=a.mailbox_id AND internaldate IS NOT NULL)
              + (SELECT COUNT(*) FROM messages WHERE mailbox_id=a.mailbox_id AND internaldate IS NULL AND uid>a.uid)
              + (SELECT COUNT(*) FROM messages WHERE mailbox_id=a.mailbox_id AND internaldate IS NULL AND uid=a.uid AND stable_id<a.stable_id)
            ELSE
                (SELECT COUNT(*) FROM messages WHERE mailbox_id=a.mailbox_id AND internaldate>a.internaldate)
              + (SELECT COUNT(*) FROM messages WHERE mailbox_id=a.mailbox_id AND internaldate=a.internaldate AND uid>a.uid)
              + (SELECT COUNT(*) FROM messages WHERE mailbox_id=a.mailbox_id AND internaldate=a.internaldate AND uid=a.uid AND stable_id<a.stable_id)
            END FROM messages a WHERE a.mailbox_id=?1 AND a.stable_id=?2")
            .bind(mailbox_id)
            .bind(stable_id)
            .fetch_optional(&self.backend)
            .await?;
        Ok(row.map(|row| row.get_i64_idx(0).max(0) as u64))
    }

    /// Replace a message's opaque flags JSON (server-authoritative, SPEC §15.2)
    /// **and keep the mailbox's stored `unread` counter true** (26.20 t22-e1,
    /// finding V8).
    ///
    /// Before this, `mailboxes.unread` was only ever written by a sync
    /// (`upsert_mailbox`/`update_mailbox_counts`, from the server's own numbers).
    /// A local `Email/set` that marked messages read moved no counter at all:
    /// measured, 551 successful `$seen` sets over a 20 000-message folder left
    /// `Mailbox/get` still reporting `unreadEmails: 20000`. Every unread badge
    /// and every "1–N of M" built on that field was wrong from the first message
    /// a user read until the next full sync.
    ///
    /// **The invariant lives here, in the write path**, rather than in a
    /// `COUNT(*)` at read time (t22 OQ-13): recounting puts a full mailbox scan
    /// back on exactly the path this tag exists to bound, and it would have to be
    /// paid by every reader instead of by the one writer that changed something.
    /// The same reasoning applies to [`Store::relocate_message`] and
    /// [`Store::delete_message`], which maintain it too — a counter that only one
    /// of the three paths maintains is still wrong, just less often.
    ///
    /// Delegate single-message writes to the same atomic batch path so they
    /// coordinate with concurrent batches and source-CAS moves. A missing id
    /// retains the original `NotFound` result.
    pub async fn set_flags(&self, stable_id: &str, flags_json: &str) -> Result<(), StoreError> {
        let written = self
            .set_flags_batch(&[(stable_id.to_owned(), flags_json.to_owned())])
            .await?;
        if written[0] {
            Ok(())
        } else {
            Err(StoreError::NotFound)
        }
    }

    /// Apply a whole page of flag writes in a **bounded** number of statements,
    /// keeping every touched mailbox's `unread` counter true (26.20 t22-e1).
    ///
    /// `updates` is `(stable_id, flags_json)` pairs. The returned vector is
    /// positionally aligned with it: `true` where the id named a stored message
    /// and its flags were written, `false` where no such message exists — the
    /// batch equivalent of [`Store::set_flags`]'s [`StoreError::NotFound`], and
    /// what a caller needs to fill JMAP's `notUpdated`. A missing id is skipped,
    /// not an error, because one bad id in a 500-id `Email/set` must not discard
    /// the other 499.
    ///
    /// **Three statements for 500 ids** in one mailbox — a read of the old
    /// state, one JSON-joined `UPDATE`, and one counter update per mailbox
    /// actually affected. Transaction admission and PostgreSQL parent/source
    /// locking add statements. The original loop took 1 500 data statements via
    /// [`Store::set_flags`] in a loop. That difference is the whole reason this
    /// exists: `Email/set` over a large selection is the single most expensive
    /// measured operation in this tag, and per-message store round trips are the
    /// part of it that lives on this side of the seam.
    ///
    /// Duplicate ids resolve **last-wins**, decided in Rust before the statement
    /// is built rather than left to whichever row the JSON join happens to
    /// match, so the result does not depend on the database's evaluation order.
    ///
    /// The old-state read, message updates and unread deltas share one owned
    /// transaction. A counter failure rolls back the flags and derived source
    /// revisions too; success is returned only after commit. No caller/upstream
    /// work runs inside this transaction. PostgreSQL locks parents and messages
    /// before computing deltas; a concurrent source relocation during lock
    /// discovery returns `SourceChanged` before any write.
    pub async fn set_flags_batch(
        &self,
        updates: &[(String, String)],
    ) -> Result<Vec<bool>, StoreError> {
        Ok(self.set_flags_batch_inner(updates, None).await?.0)
    }

    /// [`Store::set_flags_batch`] for ids of one account, with the Email change
    /// rows of the written ids appended IN THE SAME TRANSACTION (W11): N rows at
    /// one new state, as [`Store::record_changes`] writes them, so no other
    /// device can see the flags without their change, and a cancelled caller
    /// cannot leave one without the other. Returns the per-id result and the
    /// new Email state (`None` when no id was written, so nothing was
    /// recorded). Ids of another account are reported as not written.
    pub async fn set_flags_batch_recorded(
        &self,
        account_id: &str,
        updates: &[(String, String)],
        op: &str,
    ) -> Result<(Vec<bool>, Option<u64>), StoreError> {
        self.set_flags_batch_inner(updates, Some((account_id, op)))
            .await
    }

    async fn set_flags_batch_inner(
        &self,
        updates: &[(String, String)],
        record: Option<(&str, &str)>,
    ) -> Result<(Vec<bool>, Option<u64>), StoreError> {
        if updates.is_empty() {
            return Ok((Vec::new(), None));
        }
        // Last-wins, and the ids in request order for the id-list parameter.
        let mut desired: HashMap<&str, &str> = HashMap::with_capacity(updates.len());
        for (id, flags) in updates {
            desired.insert(id.as_str(), flags.as_str());
        }
        let ids: Vec<String> = desired.keys().map(|id| (*id).to_string()).collect();

        // One write job (a savepoint in the group writer's batch with
        // MW_SQLITE_WRITER=group, otherwise its own transaction, as before).
        if self.backend.dialect() == Dialect::Postgres {
            return self
                .set_flags_batch_pg(updates, &desired, &ids, record)
                .await;
        }
        crate::backend::write_job!(
            self.backend,
            crate::backend::WriteLane::Normal,
            |tx| async {
                // PostgreSQL follows the same account -> mailbox -> message lock order
                // as source-CAS moves/deletes. Discovery is only a lock plan: recheck it
                // after locking, before using any flags to calculate unread deltas.
                let planned = if self.backend.dialect() == Dialect::Postgres {
                    let rows = q("SELECT stable_id,account_id,mailbox_id FROM messages WHERE stable_id IN (SELECT value FROM json_array_elements_text(?1::json))")
                .bind(id_list_json(&ids)).fetch_all_tx(tx).await?;
                    let locations: std::collections::BTreeMap<String, (String, String)> = rows
                        .iter()
                        .map(|r| {
                            (
                                r.get_string("stable_id"),
                                (r.get_string("account_id"), r.get_string("mailbox_id")),
                            )
                        })
                        .collect();
                    let accounts: std::collections::BTreeSet<&str> =
                        locations.values().map(|(a, _)| a.as_str()).collect();
                    for account in accounts {
                        crate::background_maintenance::lock_body_account(tx, account).await?;
                        crate::header_envelope::lock_parent(tx, account).await?;
                    }
                    let mailboxes: std::collections::BTreeSet<(&str, &str)> = locations
                        .values()
                        .map(|(a, m)| (a.as_str(), m.as_str()))
                        .collect();
                    for (account, mailbox) in mailboxes {
                        q("SELECT id FROM mailboxes WHERE account_id=?1 AND id=?2 FOR UPDATE")
                            .bind(account)
                            .bind(mailbox)
                            .fetch_all_tx(tx)
                            .await?;
                    }
                    Some(locations)
                } else {
                    None
                };

                // (1) the stored state of every id: which mailbox it counts towards and
                // whether it is counting right now.
                let sql = match self.backend.dialect() {
            Dialect::Sqlite => {
                "SELECT stable_id, account_id, mailbox_id, flags_json FROM messages
                 WHERE stable_id IN (SELECT value FROM json_each(?1))"
            }
            Dialect::Postgres => {
                "SELECT stable_id, account_id, mailbox_id, flags_json FROM messages
                 WHERE stable_id IN (SELECT value FROM json_array_elements_text(?1::json)) ORDER BY stable_id FOR UPDATE"
            }
        };
                let rows = q(sql).bind(id_list_json(&ids)).fetch_all_tx(tx).await?;

                if let Some(planned) = planned {
                    let current: std::collections::BTreeMap<String, (String, String)> = rows
                        .iter()
                        .map(|r| {
                            (
                                r.get_string("stable_id"),
                                (r.get_string("account_id"), r.get_string("mailbox_id")),
                            )
                        })
                        .collect();
                    if current != planned {
                        return Err(StoreError::SourceChanged);
                    }
                }

                // Net unread delta per mailbox, and which ids actually exist.
                let mut delta: HashMap<String, i64> = HashMap::new();
                let mut present: HashSet<String> = HashSet::with_capacity(rows.len());
                for r in &rows {
                    let stable_id = r.get_string("stable_id");
                    let Some(flags) = desired.get(stable_id.as_str()) else {
                        continue;
                    };
                    let was_unread = flags_json_is_unread(&r.get_string("flags_json"));
                    match (was_unread, flags_json_is_unread(flags)) {
                        (true, false) => *delta.entry(r.get_string("mailbox_id")).or_default() -= 1,
                        (false, true) => *delta.entry(r.get_string("mailbox_id")).or_default() += 1,
                        _ => {}
                    }
                    present.insert(stable_id);
                }
                if let Some((account_id, _)) = record {
                    // Only this account's rows: a foreign id is not written.
                    let foreign: HashSet<String> = rows
                        .iter()
                        .filter(|r| r.get_string("account_id") != account_id)
                        .map(|r| r.get_string("stable_id"))
                        .collect();
                    if !foreign.is_empty() {
                        present.retain(|id| !foreign.contains(id));
                        delta.clear();
                        for r in &rows {
                            let stable_id = r.get_string("stable_id");
                            let Some(flags) = desired.get(stable_id.as_str()) else {
                                continue;
                            };
                            if !present.contains(&stable_id) {
                                continue;
                            }
                            match (
                                flags_json_is_unread(&r.get_string("flags_json")),
                                flags_json_is_unread(flags),
                            ) {
                                (true, false) => {
                                    *delta.entry(r.get_string("mailbox_id")).or_default() -= 1
                                }
                                (false, true) => {
                                    *delta.entry(r.get_string("mailbox_id")).or_default() += 1
                                }
                                _ => {}
                            }
                        }
                    }
                }
                if present.is_empty() {
                    return Ok((updates.iter().map(|_| false).collect(), None));
                }

                // (2) one UPDATE for the whole page, joined against the pairs encoded as
                // a JSON array of two-element arrays. Reverse order plus a first-seen
                // filter IS the last-wins rule, applied here rather than left to the
                // join. The JSON is ours, not stored data, so it is always well formed.
                let mut emitted: HashSet<&str> = HashSet::with_capacity(present.len());
                let mut pairs: Vec<[&str; 2]> = Vec::with_capacity(present.len());
                for (id, flags) in updates.iter().rev() {
                    if present.contains(id.as_str()) && emitted.insert(id.as_str()) {
                        pairs.push([id.as_str(), flags.as_str()]);
                    }
                }
                let payload = serde_json::to_string(&pairs).expect("pairs always serialize");
                let sql = match self.backend.dialect() {
                    // `UPDATE … FROM` (SQLite 3.33+, Postgres always) so the id list is
                    // expanded ONCE. As a correlated subquery per row it would re-parse
                    // the whole payload for every message in the page.
                    Dialect::Sqlite => {
                        "UPDATE messages SET flags_json = j.f
                 FROM (SELECT json_extract(value, '$[0]') AS id,
                              json_extract(value, '$[1]') AS f
                       FROM json_each(?1)) j
                 WHERE messages.stable_id = j.id"
                    }
                    Dialect::Postgres => {
                        "UPDATE messages SET flags_json = j.f
                 FROM (SELECT x ->> 0 AS id, x ->> 1 AS f
                       FROM json_array_elements(?1::json) x) j
                 WHERE messages.stable_id = j.id"
                    }
                };
                q(sql).bind(payload).execute_tx(tx).await?;

                // (3) one counter statement per mailbox that actually changed. The floor
                // is a `CASE` rather than `MAX`/`GREATEST`, which are not the same
                // function in the two dialects.
                for (mailbox_id, d) in delta {
                    if d == 0 {
                        continue;
                    }
                    q("UPDATE mailboxes
                 SET unread = CASE WHEN unread + ?2 < 0 THEN 0 ELSE unread + ?2 END
                 WHERE id = ?1")
                    .bind(&mailbox_id)
                    .bind(d)
                    .execute_tx(tx)
                    .await?;
                }

                // W11: the change rows of the written ids, same transaction. On
                // PostgreSQL the per-account lock that serialises the change log
                // (lock_body_account, 719304) is already held above.
                let state = match record {
                    Some((account_id, op)) => {
                        let mut written: Vec<String> = Vec::with_capacity(present.len());
                        let mut seen = HashSet::with_capacity(present.len());
                        for (id, _) in updates {
                            if present.contains(id.as_str()) && seen.insert(id.as_str()) {
                                written.push(id.clone());
                            }
                        }
                        let rows = crate::v2::record_changes_insert(
                            self.backend.dialect(),
                            account_id,
                            "Email",
                            &written,
                            op,
                        )
                        .fetch_all_tx(tx)
                        .await?;
                        rows.first().map(|r| r.get_i64_idx(0) as u64)
                    }
                    None => None,
                };
                Ok::<_, StoreError>((
                    updates
                        .iter()
                        .map(|(id, _)| present.contains(id.as_str()))
                        .collect(),
                    state,
                ))
            }
        )
    }

    /// PostgreSQL form of `set_flags_batch_inner`: the same locks in the same
    /// order and the same writes, in two statements inside one transaction
    /// (round trips: BEGIN, lock, write, COMMIT).
    /// 1. Lock: the location of every id (the lock plan), the per-account
    ///    advisory lock (also the change-log lock), the accounts FOR KEY SHARE,
    ///    the planned mailboxes FOR UPDATE, then the messages FOR UPDATE with
    ///    their current flags. Each step runs as an InitPlan of the next, so the
    ///    order is account -> mailbox -> message as in source-CAS moves and
    ///    deletes. A message whose current mailbox is not among the locked ones
    ///    (moved since the plan) fails the call with `SourceChanged` before any
    ///    write, as the separate-statement form did.
    /// 2. Write: one statement with the flag UPDATE, the unread counter UPDATE
    ///    and (W11) the change rows, `RETURNING` the new state. The state comes
    ///    from the account's Email head row (`UPDATE … RETURNING` under the
    ///    row lock, t121-e5), after the locks of statement 1.
    async fn set_flags_batch_pg(
        &self,
        updates: &[(String, String)],
        desired: &HashMap<&str, &str>,
        ids: &[String],
        record: Option<(&str, &str)>,
    ) -> Result<(Vec<bool>, Option<u64>), StoreError> {
        crate::backend::write_job!(
            self.backend,
            crate::backend::WriteLane::Normal,
            |tx| async {
                let rows = q("WITH ids AS (SELECT value AS id FROM json_array_elements_text(?1::json)),
                 loc AS MATERIALIZED (SELECT stable_id, account_id, mailbox_id FROM messages WHERE stable_id IN (SELECT id FROM ids)),
                 adv AS MATERIALIZED (SELECT pg_advisory_xact_lock(hashtextextended(a.account_id,719304)) FROM (SELECT DISTINCT account_id FROM loc ORDER BY account_id) a),
                 acc AS MATERIALIZED (SELECT id FROM accounts WHERE id IN (SELECT account_id FROM loc) AND (SELECT count(*) FROM adv) >= 0 ORDER BY id FOR KEY SHARE),
                 mb AS MATERIALIZED (SELECT id FROM mailboxes WHERE (account_id, id) IN (SELECT account_id, mailbox_id FROM loc) AND (SELECT count(*) FROM acc) >= 0 ORDER BY id FOR UPDATE)
                 SELECT m.stable_id, m.account_id, m.mailbox_id, m.flags_json,
                        CAST(CASE WHEN m.mailbox_id IN (SELECT id FROM mb) THEN 1 ELSE 0 END AS BIGINT) AS planned
                 FROM messages m WHERE m.stable_id IN (SELECT id FROM ids) AND (SELECT count(*) FROM mb) >= 0
                 ORDER BY m.stable_id FOR UPDATE OF m")
                .bind(id_list_json(ids))
                .fetch_all_tx(tx)
                .await?;
                if rows.iter().any(|r| r.get_i64("planned") != 1) {
                    return Err(StoreError::SourceChanged);
                }
                let mut delta: HashMap<String, i64> = HashMap::new();
                let mut present: HashSet<String> = HashSet::with_capacity(rows.len());
                for r in &rows {
                    let stable_id = r.get_string("stable_id");
                    let Some(flags) = desired.get(stable_id.as_str()) else {
                        continue;
                    };
                    if record
                        .is_some_and(|(account_id, _)| r.get_string("account_id") != account_id)
                    {
                        continue;
                    }
                    match (
                        flags_json_is_unread(&r.get_string("flags_json")),
                        flags_json_is_unread(flags),
                    ) {
                        (true, false) => *delta.entry(r.get_string("mailbox_id")).or_default() -= 1,
                        (false, true) => *delta.entry(r.get_string("mailbox_id")).or_default() += 1,
                        _ => {}
                    }
                    present.insert(stable_id);
                }
                if present.is_empty() {
                    return Ok((updates.iter().map(|_| false).collect(), None));
                }
                let mut emitted: HashSet<&str> = HashSet::with_capacity(present.len());
                let mut pairs: Vec<[&str; 2]> = Vec::with_capacity(present.len());
                for (id, flags) in updates.iter().rev() {
                    if present.contains(id.as_str()) && emitted.insert(id.as_str()) {
                        pairs.push([id.as_str(), flags.as_str()]);
                    }
                }
                let mut written: Vec<String> = Vec::with_capacity(present.len());
                let mut seen: HashSet<&str> = HashSet::with_capacity(present.len());
                for (id, _) in updates {
                    if present.contains(id.as_str()) && seen.insert(id.as_str()) {
                        written.push(id.clone());
                    }
                }
                let deltas: Vec<(String, i64)> =
                    delta.into_iter().filter(|(_, d)| *d != 0).collect();
                let payload = serde_json::to_string(&pairs).expect("pairs always serialize");
                let deltas = serde_json::to_string(&deltas).expect("deltas always serialize");
                let now = chrono::Utc::now().to_rfc3339();
                let (account_id, op) = record.unwrap_or(("", ""));
                let row = q("WITH j AS (SELECT x ->> 0 AS id, x ->> 1 AS f FROM json_array_elements(?1::json) x),
                 upd AS (UPDATE messages SET flags_json = j.f FROM j WHERE messages.stable_id = j.id RETURNING messages.stable_id),
                 cnt AS (UPDATE mailboxes SET unread = CASE WHEN unread + d.delta < 0 THEN 0 ELSE unread + d.delta END
                         FROM (SELECT x ->> 0 AS id, CAST(x ->> 1 AS BIGINT) AS delta FROM json_array_elements(?2::json) x) d
                         WHERE mailboxes.id = d.id RETURNING 1),
                 h AS (INSERT INTO change_heads (account_id, type, head) SELECT ?3, 'Email', 1 WHERE ?7 = 1
                       ON CONFLICT (account_id, type) DO UPDATE SET head = change_heads.head + 1 RETURNING head),
                 ch AS (INSERT INTO changes (account_id, type, state, stable_id, op, at)
                        SELECT ?3, 'Email', h.head, w.value, ?5, ?6
                        FROM h, json_array_elements_text(?4::json) w
                        RETURNING state)
                 SELECT CAST((SELECT count(*) FROM upd) AS BIGINT) AS n,
                        CAST((SELECT count(*) FROM cnt) AS BIGINT) AS c,
                        (SELECT MAX(state) FROM ch) AS state")
                .bind(payload)
                .bind(deltas)
                .bind(account_id)
                .bind(id_list_json(&written))
                .bind(op)
                .bind(now)
                .bind(i64::from(record.is_some()))
                .fetch_all_tx(tx)
                .await?;
                let state = row
                    .first()
                    .and_then(|r| r.get_opt_i64("state"))
                    .map(|s| s as u64);
                Ok::<_, StoreError>((
                    updates
                        .iter()
                        .map(|(id, _)| present.contains(id.as_str()))
                        .collect(),
                    state,
                ))
            }
        )
    }

    /// Assign a message to a thread.
    pub async fn set_thread(&self, stable_id: &str, thread_id: &str) -> Result<(), StoreError> {
        q("UPDATE messages SET thread_id = ?2 WHERE stable_id = ?1")
            .bind(stable_id)
            .bind(thread_id)
            .execute(&self.backend)
            .await?;
        Ok(())
    }

    /// Delete a cached message (EXPUNGE/VANISHED/dropped UIDL), along with any
    /// content-derived data keyed on its stable id.
    ///
    /// The A8 embedding (0022) is dropped here rather than at the three call sites
    /// that destroy messages today (the IMAP removal sweep, `Email/set` destroy, and
    /// the source drop after a cross-account move). Wiring those individually is the
    /// version that silently misses the fourth one somebody adds later; this is the
    /// single choke point they all pass through, so the guarantee does not depend on
    /// that list staying complete.
    ///
    /// **Embedding first, deliberately.** An embedding is a lossy but partially
    /// invertible projection of the message's text, so "the user deleted it" has to
    /// mean the vector is gone too. Dropping the `messages` row first would leave an
    /// orphan vector behind on a transient failure of the second statement — the exact
    /// retention defect this call exists to close. In this order a failure leaves the
    /// message intact and the caller retries; there is no state where the vector
    /// outlives the message.
    /// **Counters (26.20 t22-e1, t39, t50hp-e26).** The row leaves its
    /// mailbox's `total`, and its `unread` when it was unread, in the same
    /// transaction as the delete, decided by the flags the `DELETE` returns.
    pub async fn delete_message(&self, stable_id: &str) -> Result<(), StoreError> {
        // One transaction (t50hp-e26): the embedding, the row and its counter
        // shift commit together, so neither the vector nor a counter can
        // outlive the row. The owning mailbox is locked before the row, the
        // order every ingest and flag write uses.
        let mut tx = self.backend.begin().await?;
        let Some(owner) = q("SELECT account_id, mailbox_id FROM messages WHERE stable_id = ?1")
            .bind(stable_id)
            .fetch_all_tx(&mut tx)
            .await?
            .into_iter()
            .next()
        else {
            // Deleting a message that is not there stays a no-op, not an error.
            tx.commit().await?;
            return Ok(());
        };
        let (account, mailbox) = (
            owner.get_string("account_id"),
            owner.get_string("mailbox_id"),
        );
        crate::publication_mutations::lock_mailboxes(&mut tx, &account, &mailbox, &mailbox).await?;
        q("DELETE FROM message_embeddings WHERE stable_id = ?1")
            .bind(stable_id)
            .execute_tx(&mut tx)
            .await?;
        let deleted = q(
            "DELETE FROM messages WHERE stable_id = ?1 AND mailbox_id = ?2
             RETURNING flags_json",
        )
        .bind(stable_id)
        .bind(&mailbox)
        .fetch_all_tx(&mut tx)
        .await?;
        if let Some(row) = deleted.first() {
            let unread = i64::from(flags_json_is_unread(&row.get_string("flags_json")));
            shift_counters_tx(&mut tx, &account, &mailbox, -1, -unread).await?;
        }
        tx.commit().await?;
        Ok(())
    }

    /// Delete only the source identity observed by synchronization. Same-source
    /// flag/body changes remain eligible; moves and rekeys do not. Counters use
    /// the flags returned by the actual deletion, never the caller's snapshot.
    /// Email destruction and Mailbox update history commit atomically with it.
    pub async fn delete_synced_message_if_source(
        &self,
        expected: &Message,
    ) -> Result<bool, StoreError> {
        self.delete_synced_message_with_index_debt(expected, false)
            .await
    }

    pub async fn delete_synced_message_with_index_debt(
        &self,
        expected: &Message,
        defer_index: bool,
    ) -> Result<bool, StoreError> {
        let mut tx = self.backend.begin().await?;
        // Ingest locks mailbox before message. Match that order on PostgreSQL
        // without a no-op write; SQLite's first DELETE obtains its writer lock.
        // The account's change-log lock comes first, as in ingest and the
        // mailbox paths: the Email/Mailbox rows below allocate the next state,
        // which races `record_change` and ingest without it (t54).
        if self.backend.dialect() == Dialect::Postgres {
            crate::background_maintenance::lock_body_account(&mut tx, &expected.account_id).await?;
            q("SELECT id FROM mailboxes WHERE id=?1 AND account_id=?2 FOR UPDATE")
                .bind(&expected.mailbox_id)
                .bind(&expected.account_id)
                .fetch_opt_scalar_string_tx(&mut tx)
                .await?;
        }
        let rows = q("DELETE FROM messages WHERE stable_id=?1 AND account_id=?2
            AND mailbox_id=?3 AND uidvalidity=?4 AND uid=?5 RETURNING mailbox_id,flags_json")
        .bind(&expected.stable_id)
        .bind(&expected.account_id)
        .bind(&expected.mailbox_id)
        .bind(expected.uidvalidity as i64)
        .bind(expected.uid as i64)
        .fetch_all_tx(&mut tx)
        .await?;
        let Some(row) = rows.first() else {
            tx.commit().await?;
            return Ok(false);
        };
        if defer_index {
            crate::publication_mutations::record_index_debt(
                &mut tx,
                &expected.account_id,
                std::slice::from_ref(&expected.stable_id),
                "delete",
            )
            .await?;
        }
        let mailbox = row.get_string("mailbox_id");
        q("DELETE FROM message_embeddings WHERE stable_id=?1 AND account_id=?2")
            .bind(&expected.stable_id)
            .bind(&expected.account_id)
            .execute_tx(&mut tx)
            .await?;
        q("UPDATE mailboxes SET total=CASE WHEN total>0 THEN total-1 ELSE 0 END WHERE id=?1 AND account_id=?2")
            .bind(&mailbox).bind(&expected.account_id).execute_tx(&mut tx).await?;
        if flags_json_is_unread(&row.get_string("flags_json")) {
            q("UPDATE mailboxes SET unread=unread-1 WHERE id=?1 AND account_id=?2 AND unread>0")
                .bind(&mailbox)
                .bind(&expected.account_id)
                .execute_tx(&mut tx)
                .await?;
        }
        let now = chrono::Utc::now().to_rfc3339();
        for (kind, id, op) in [
            ("Email", expected.stable_id.as_str(), "destroyed"),
            ("Mailbox", mailbox.as_str(), "updated"),
        ] {
            crate::v2::record_change_row(
                self.backend.dialect(),
                &expected.account_id,
                kind,
                id,
                op,
                &now,
            )
            .fetch_all_tx(&mut tx)
            .await?;
        }
        tx.commit().await?;
        Ok(true)
    }

    /// Move a message to a new mailbox **preserving its `stable_id`** (plan
    /// §1.4). This is the single move path in V2: it updates the `messages` row
    /// in place at the new `(mailbox_id, uidvalidity, uid)`, so `message_meta`,
    /// tags, and the search index all stay keyed on the same id. Replaces the V1
    /// delete+reinsert in `Engine::move_email` (jmap.rs:435), which minted a new
    /// id and broke tag/meta/index keying.
    ///
    /// The single move path in V2: an in-place UPDATE that preserves the row's
    /// `stable_id`. `message_meta`, `tags`, and the engine's search index all key
    /// on that id, so they survive the move untouched (the engine re-keys the
    /// index's stored `mailboxId` separately). Returns [`StoreError::NotFound`]
    /// if no row carries `stable_id`.
    ///
    /// **Counters (26.20 t22-e1, t39, t50hp-e26).** A move between two
    /// mailboxes takes one from the source's `total` and adds one to the
    /// destination's, and an unread message carries its unread count with it,
    /// in the same transaction as the re-key. `NotFound` changes nothing.
    pub async fn relocate_message(
        &self,
        stable_id: &str,
        new_mailbox_id: &str,
        new_uid: u32,
        new_uidvalidity: u32,
    ) -> Result<(), StoreError> {
        // One transaction (t50hp-e26): both mailboxes are locked before the row
        // is re-keyed, and the counters move with the flags the UPDATE itself
        // returns, so a concurrent flag write or move cannot be counted on the
        // wrong side. A row that moved between the read and the lock is
        // retried against its new source.
        for _ in 0..4 {
            let mut tx = self.backend.begin().await?;
            let Some(current) =
                q("SELECT account_id, mailbox_id FROM messages WHERE stable_id = ?1")
                    .bind(stable_id)
                    .fetch_all_tx(&mut tx)
                    .await?
                    .into_iter()
                    .next()
            else {
                tx.commit().await?;
                return Err(StoreError::NotFound);
            };
            let (account, from) = (
                current.get_string("account_id"),
                current.get_string("mailbox_id"),
            );
            crate::publication_mutations::lock_mailboxes(&mut tx, &account, &from, new_mailbox_id)
                .await?;
            let moved = q(
                "UPDATE messages SET mailbox_id = ?2, uid = ?3, uidvalidity = ?4
                 WHERE stable_id = ?1 AND mailbox_id = ?5 RETURNING flags_json",
            )
            .bind(stable_id)
            .bind(new_mailbox_id)
            .bind(new_uid as i64)
            .bind(new_uidvalidity as i64)
            .bind(&from)
            .fetch_all_tx(&mut tx)
            .await?;
            let Some(row) = moved.first() else {
                tx.commit().await?;
                continue;
            };
            if from != new_mailbox_id {
                let unread = i64::from(flags_json_is_unread(&row.get_string("flags_json")));
                shift_counters_tx(&mut tx, &account, &from, -1, -unread).await?;
                shift_counters_tx(&mut tx, &account, new_mailbox_id, 1, unread).await?;
            }
            tx.commit().await?;
            return Ok(());
        }
        Err(StoreError::NotFound)
    }

    fn message_from_row(row: &Row) -> Message {
        Message {
            stable_id: row.get_string("stable_id"),
            account_id: row.get_string("account_id"),
            mailbox_id: row.get_string("mailbox_id"),
            uid: u32_from(row, "uid"),
            uidvalidity: u32_from(row, "uidvalidity"),
            message_id: row.get_opt_string("message_id"),
            thread_id: row.get_opt_string("thread_id"),
            internaldate: row.get_opt_string("internaldate"),
            size: u64_from(row, "size"),
            flags_json: row.get_string("flags_json"),
            blob_ref: row.get_opt_string("blob_ref"),
            cache_revision: row.get_string("cache_revision"),
        }
    }

    // ---- bodies (sealed at rest) ---------------------------------------

    /// Seal and store an immutable body once per account/content pair. A keyed,
    /// account-bound reference prevents both cross-account correlation and an
    /// ever-growing duplicate blob on every authoritative resync.
    pub async fn put_body(&self, account_id: &str, plaintext: &[u8]) -> Result<String, StoreError> {
        let (reference, sealed) = self.prepare_body(account_id, plaintext).await?;
        let mut tx = self.backend.begin().await?;
        self.put_body_tx(account_id, &reference, plaintext, sealed, true, &mut tx)
            .await?;
        tx.commit().await?;
        Ok(reference)
    }

    /// Refill an expired cache only if the message still has the coordinates and
    /// revision for which the backend returned bytes. Local originals never use
    /// this entry point; the engine fences it with backend refetch capability.
    pub async fn cache_refetched_message_body(
        &self,
        message: &Message,
        raw: &[u8],
    ) -> Result<bool, StoreError> {
        if message.uidvalidity == 0 || message.uid == 0 {
            return Ok(false);
        }
        let (reference, sealed) = self.prepare_body(&message.account_id, raw).await?;
        let mut tx = self.backend.begin().await?;
        self.put_body_tx(&message.account_id, &reference, raw, sealed, false, &mut tx)
            .await?;
        let n=q("UPDATE messages SET blob_ref=?1 WHERE stable_id=?2 AND account_id=?3 AND mailbox_id=?4 AND uidvalidity=?5 AND uid=?6 AND cache_revision=?7")
            .bind(&reference).bind(&message.stable_id).bind(&message.account_id).bind(&message.mailbox_id).bind(i64::from(message.uidvalidity)).bind(i64::from(message.uid)).bind(&message.cache_revision).execute_tx(&mut tx).await?;
        if n > 0 {
            q("DELETE FROM body_gc_candidate WHERE blob_ref=?1")
                .bind(&reference)
                .execute_tx(&mut tx)
                .await?;
        }
        tx.commit().await?;
        Ok(n > 0)
    }

    // Hashing and normally sealing happen before taking the database write lock.
    fn body_reference(&self, account_id: &str, plaintext: &[u8]) -> String {
        use sha2::{Digest, Sha256};
        let account_key = seal::hmac_sha256(
            &self.key.derive("mw-body-reference-v1"),
            account_id.as_bytes(),
        );
        let tag = seal::hmac_sha256(&account_key, &Sha256::digest(plaintext));
        tag.iter().map(|byte| format!("{byte:02x}")).collect()
    }
    async fn prepare_body(
        &self,
        account_id: &str,
        plaintext: &[u8],
    ) -> Result<(String, Option<Vec<u8>>), StoreError> {
        let reference = self.body_reference(account_id, plaintext);
        let sealed = self
            .prepare_body_seal(account_id, plaintext, &reference)
            .await?;
        Ok((reference, sealed))
    }
    async fn prepare_body_seal(
        &self,
        account_id: &str,
        plaintext: &[u8],
        reference: &str,
    ) -> Result<Option<Vec<u8>>, StoreError> {
        let exists = q("SELECT blob_ref FROM bodies WHERE blob_ref=?1 AND account_id=?2")
            .bind(reference)
            .bind(account_id)
            .fetch_optional(&self.backend)
            .await?
            .is_some();
        Ok(if exists {
            None
        } else {
            Some(self.key.seal(plaintext)?)
        })
    }
    /// Ensure the account's body row inside `tx` (taking the per-account body
    /// lock). The result says whether the row is known to exist for this
    /// account, and whether this call inserted it; a conflicting row of another
    /// account leaves it `Unchecked`, and the message write then refuses.
    async fn put_body_tx(
        &self,
        account_id: &str,
        blob_ref: &str,
        plaintext: &[u8],
        prepared: Option<Vec<u8>>,
        lease: bool,
        tx: &mut crate::backend::Tx,
    ) -> Result<BodyCheck, StoreError> {
        crate::background_maintenance::lock_body_account(tx, account_id).await?;
        let mut check = BodyCheck::Ensured { inserted: false };
        if q("SELECT blob_ref FROM bodies WHERE blob_ref=?1 AND account_id=?2")
            .bind(blob_ref)
            .bind(account_id)
            .fetch_opt_scalar_string_tx(tx)
            .await?
            .is_none()
        {
            // GC may have removed an old unreferenced copy since prepare_body.
            let sealed = match prepared {
                Some(bytes) => bytes,
                None => self.key.seal(plaintext)?,
            };
            let inserted = q("INSERT INTO bodies(blob_ref,account_id,sealed_bytes) VALUES(?1,?2,?3) ON CONFLICT(blob_ref) DO NOTHING").bind(blob_ref).bind(account_id).bind(sealed).execute_tx(tx).await? == 1;
            check = if inserted {
                BodyCheck::Ensured { inserted: !lease }
            } else {
                BodyCheck::Unchecked
            };
        }
        if lease {
            q("INSERT INTO body_gc_candidate(blob_ref,first_seen) VALUES(?1,?2) ON CONFLICT(blob_ref) DO UPDATE SET first_seen=excluded.first_seen").bind(blob_ref).bind(Utc::now().timestamp()).execute_tx(tx).await?;
        }
        Ok(check)
    }

    /// Open a stored body blob.
    pub async fn get_body(&self, blob_ref: &str) -> Result<Option<Vec<u8>>, StoreError> {
        let row = q("SELECT sealed_bytes FROM bodies WHERE blob_ref = ?1")
            .bind(blob_ref)
            .fetch_optional(&self.backend)
            .await?;
        match row {
            // Decrypted in place: one buffer per body read, not two (t55).
            Some(r) => Ok(Some(self.key.open_owned(r.get_blob("sealed_bytes"))?)),
            None => Ok(None),
        }
    }

    /// Read a body only when its sealed length fits the plaintext limit. The
    /// predicate executes in the database before transferring the blob. Missing,
    /// oversized and other-account bodies all return `None`.
    pub async fn get_body_limited(
        &self,
        account_id: &str,
        blob_ref: &str,
        limit: usize,
    ) -> Result<Option<Vec<u8>>, StoreError> {
        // XChaCha20-Poly1305 stores a 24-byte nonce and a 16-byte tag.
        let sealed_limit = i64::try_from(limit.saturating_add(40)).unwrap_or(i64::MAX);
        let row = q("SELECT sealed_bytes FROM bodies WHERE account_id = ?1 AND blob_ref = ?2 AND length(sealed_bytes) <= ?3")
            .bind(account_id).bind(blob_ref).bind(sealed_limit).fetch_optional(&self.backend).await?;
        match row {
            Some(row) => {
                let bytes = self.key.open_owned(row.get_blob("sealed_bytes"))?;
                Ok((bytes.len() <= limit).then_some(bytes))
            }
            None => Ok(None),
        }
    }

    /// Open a message's sealed envelope bytes (for `Email/get` without
    /// re-parsing), if one was stored.
    pub async fn get_envelope(&self, stable_id: &str) -> Result<Option<Vec<u8>>, StoreError> {
        let row = q("SELECT envelope_json FROM messages WHERE stable_id = ?1")
            .bind(stable_id)
            .fetch_optional(&self.backend)
            .await?
            .ok_or(StoreError::NotFound)?;
        match row.opt_blob_slice("envelope_json") {
            Some(bytes) => Ok(Some(self.key.open(bytes)?)),
            None => Ok(None),
        }
    }

    /// Replace derived envelope metadata only while its immutable source still
    /// belongs to this account/message. A concurrent body replacement or delete
    /// must never receive a projection computed from the previous raw bytes.
    pub async fn repair_message_envelope(
        &self,
        account_id: &str,
        stable_id: &str,
        expected_blob_ref: &str,
        envelope: &[u8],
    ) -> Result<bool, StoreError> {
        let sealed = self.key.seal(envelope)?;
        let mut tx = self.backend.begin().await?;
        crate::background_maintenance::lock_body_account(&mut tx, account_id).await?;
        crate::header_envelope::lock_parent(&mut tx, account_id).await?;
        let updated=q("UPDATE messages SET envelope_json=?1 WHERE account_id=?2 AND stable_id=?3 AND blob_ref=?4")
            .bind(sealed)
            .bind(account_id)
            .bind(stable_id)
            .bind(expected_blob_ref)
            .execute_tx(&mut tx)
            .await? == 1;
        if updated {
            crate::header_envelope::refresh_tx(
                &mut tx,
                &self.key,
                account_id,
                stable_id,
                Some(envelope),
            )
            .await?;
        }
        tx.commit().await?;
        Ok(updated)
    }

    /// Merge a derived projection only while the caller's complete message
    /// revision still matches. This also fences concurrent flags and metadata.
    pub async fn repair_message_envelope_revision(
        &self,
        account_id: &str,
        stable_id: &str,
        expected_blob_ref: &str,
        expected_revision: &str,
        envelope: &[u8],
    ) -> Result<bool, StoreError> {
        if q("SELECT stable_id FROM messages WHERE account_id=?1 AND stable_id=?2 AND blob_ref=?3 AND cache_revision=?4")
            .bind(account_id).bind(stable_id).bind(expected_blob_ref).bind(expected_revision)
            .fetch_optional(&self.backend).await?.is_none() {
            return Ok(false);
        }
        let sealed = self.key.seal(envelope)?;
        let mut tx = self.backend.begin().await?;
        crate::background_maintenance::lock_body_account(&mut tx, account_id).await?;
        crate::header_envelope::lock_parent(&mut tx, account_id).await?;
        let updated=q("UPDATE messages SET envelope_json=?1 WHERE account_id=?2 AND stable_id=?3 AND blob_ref=?4 AND cache_revision=?5")
            .bind(sealed).bind(account_id).bind(stable_id).bind(expected_blob_ref).bind(expected_revision)
            .execute_tx(&mut tx).await? == 1;
        if updated {
            crate::header_envelope::refresh_tx(
                &mut tx,
                &self.key,
                account_id,
                stable_id,
                Some(envelope),
            )
            .await?;
        }
        tx.commit().await?;
        Ok(updated)
    }

    /// Cached message octets and count for the administrator's Quota/get
    /// meters. Uploads and upstream storage have separate accounting.
    pub async fn cached_message_usage(&self, account_id: &str) -> Result<(u64, u64), StoreError> {
        let row = q(
            "SELECT CAST(COALESCE(SUM(m.size), 0) AS BIGINT) AS octets, COUNT(*) AS messages
             FROM messages m JOIN mailboxes b ON b.id=m.mailbox_id
             WHERE m.account_id=?1 AND b.account_id=?1",
        )
        .bind(account_id)
        .fetch_one(&self.backend)
        .await?;
        Ok((u64_from(&row, "octets"), u64_from(&row, "messages")))
    }

    // ---- threads --------------------------------------------------------

    /// One metadata read for Thread/get across all owned folders. A specific
    /// conversation must not walk every message in the account. Both the row
    /// and its folder must belong to this account, even after a broken import.
    pub async fn thread_email_ids(
        &self,
        account_id: &str,
        ids: Option<&[String]>,
    ) -> Result<BTreeMap<String, Vec<String>>, StoreError> {
        macro_rules! members {
            ($index:literal, $predicate:literal) => {
                concat!(
                    "SELECT m.thread_id, m.internaldate, m.stable_id FROM messages m ",
                    $index,
                    " WHERE m.account_id=?1 AND m.thread_id ",
                    $predicate,
                    " AND EXISTS (SELECT 1 FROM mailboxes b WHERE b.id=m.mailbox_id AND b.account_id=?1)"
                )
            };
        }
        let query = match (ids, self.backend.dialect()) {
            (Some([]), _) => return Ok(BTreeMap::new()),
            (None, _) => q(members!("", "IS NOT NULL")).bind(account_id),
            (Some([id]), dialect) => {
                let sql = match dialect {
                    Dialect::Sqlite => members!("INDEXED BY idx_messages_thread", "=?2"),
                    Dialect::Postgres => members!("", "=?2"),
                };
                q(sql).bind(account_id).bind(id)
            }
            (Some(ids), dialect) => {
                let sql = match dialect {
                    Dialect::Sqlite => members!(
                        "INDEXED BY idx_messages_thread",
                        "IN (SELECT value FROM json_each(?2))"
                    ),
                    Dialect::Postgres => members!(
                        "",
                        "IN (SELECT value FROM json_array_elements_text(?2::json))"
                    ),
                };
                q(sql).bind(account_id).bind(id_list_json(ids))
            }
        };
        // Preserve the engine's string ordering across database collations,
        // including undated messages first and stable ID as the tie breaker.
        let mut threads = BTreeMap::<String, Vec<(String, String)>>::new();
        for row in query.fetch_all(&self.backend).await? {
            threads
                .entry(row.get_string("thread_id"))
                .or_default()
                .push((
                    row.get_opt_string("internaldate").unwrap_or_default(),
                    row.get_string("stable_id"),
                ));
        }
        Ok(threads
            .into_iter()
            .map(|(id, mut members)| {
                members.sort_unstable();
                (id, members.into_iter().map(|(_, sid)| sid).collect())
            })
            .collect())
    }

    /// Look up (or create) the thread id for a root Message-ID within an
    /// account. The engine computes JWZ roots; the store persists the mapping.
    pub async fn assign_thread(
        &self,
        account_id: &str,
        root_message_id: &str,
    ) -> Result<String, StoreError> {
        if let Some(existing) = self.thread_for_root(account_id, root_message_id).await? {
            return Ok(existing);
        }
        let thread_id = seal::random_token();
        let row = q(
            "INSERT INTO threads (thread_id, account_id, root_message_id) VALUES (?1, ?2, ?3)
             ON CONFLICT(account_id, root_message_id) DO UPDATE SET root_message_id = excluded.root_message_id
             RETURNING thread_id",
        )
        .bind(&thread_id)
        .bind(account_id)
        .bind(root_message_id)
        .fetch_one(&self.backend)
        .await?;
        Ok(row.get_string("thread_id"))
    }

    /// Read-only: the JWZ root Message-ID already recorded for a stored message,
    /// looked up by that message's own Message-ID within an account (joins
    /// `messages` → `threads`). Used by the engine's incremental JWZ ingest to
    /// converge a newly-arriving reply onto the thread its referenced ancestors
    /// already belong to, without re-threading history (new-ingest-only). Keyed
    /// off the existing `message_id` column (indexed by `idx_messages_message_id`)
    /// so no migration is required. Returns `None` when no stored message carries
    /// that Message-ID or it is not yet threaded.
    pub async fn thread_root_for_message_id(
        &self,
        account_id: &str,
        message_id: &str,
    ) -> Result<Option<String>, StoreError> {
        Ok(q("SELECT t.root_message_id FROM messages m \
             JOIN threads t ON m.thread_id = t.thread_id \
             WHERE m.account_id = ?1 AND m.message_id = ?2 LIMIT 1")
        .bind(account_id)
        .bind(message_id)
        .fetch_opt_scalar_string(&self.backend)
        .await?)
    }

    /// Look up an existing thread id by its root Message-ID.
    pub async fn thread_for_root(
        &self,
        account_id: &str,
        root_message_id: &str,
    ) -> Result<Option<String>, StoreError> {
        Ok(
            q("SELECT thread_id FROM threads WHERE account_id = ?1 AND root_message_id = ?2")
                .bind(account_id)
                .bind(root_message_id)
                .fetch_opt_scalar_string(&self.backend)
                .await?,
        )
    }

    /// Number of `threads` rows of an account (tests and diagnostics).
    pub async fn thread_row_count(&self, account_id: &str) -> Result<u64, StoreError> {
        let n = q("SELECT CAST(COUNT(*) AS BIGINT) AS n FROM threads WHERE account_id = ?1")
            .bind(account_id)
            .fetch_scalar_i64(&self.backend)
            .await?;
        Ok(u64::try_from(n).unwrap_or(0))
    }

    // ---- pop3 uidl ------------------------------------------------------

    /// Record that a POP3 UIDL has been ingested, mapped to a stable id.
    pub async fn record_uidl(
        &self,
        account_id: &str,
        uidl: &str,
        stable_id: &str,
    ) -> Result<(), StoreError> {
        q(
            "INSERT INTO pop3_uidl (account_id, uidl, stable_id) VALUES (?1, ?2, ?3)
             ON CONFLICT(account_id, uidl) DO UPDATE SET stable_id = excluded.stable_id",
        )
        .bind(account_id)
        .bind(uidl)
        .bind(stable_id)
        .execute(&self.backend)
        .await?;
        Ok(())
    }

    /// The set of UIDLs already ingested for an account (the POP3 sync cursor's
    /// `seen` set — feed it back to the backend to diff against LIST/UIDL).
    pub async fn seen_uidls(&self, account_id: &str) -> Result<BTreeSet<String>, StoreError> {
        let rows = q("SELECT uidl FROM pop3_uidl WHERE account_id = ?1")
            .bind(account_id)
            .fetch_all_scalar_string(&self.backend)
            .await?;
        Ok(rows.into_iter().collect())
    }

    /// Forget an ingested UIDL once its message has left the maildrop, so it is
    /// no longer part of the [`Store::seen_uidls`] set.
    pub async fn forget_uidl(&self, account_id: &str, uidl: &str) -> Result<(), StoreError> {
        q("DELETE FROM pop3_uidl WHERE account_id = ?1 AND uidl = ?2")
            .bind(account_id)
            .bind(uidl)
            .execute(&self.backend)
            .await?;
        Ok(())
    }

    /// Map a POP3 UIDL back to its stable id.
    pub async fn stable_id_for_uidl(
        &self,
        account_id: &str,
        uidl: &str,
    ) -> Result<Option<String>, StoreError> {
        Ok(
            q("SELECT stable_id FROM pop3_uidl WHERE account_id = ?1 AND uidl = ?2")
                .bind(account_id)
                .bind(uidl)
                .fetch_opt_scalar_string(&self.backend)
                .await?,
        )
    }

    // ---- sync state -----------------------------------------------------

    /// Persist a mailbox's opaque sync cursor JSON (the engine serializes
    /// `mw_engine::backend::SyncCursor`; the store keeps it verbatim).
    pub async fn save_cursor(
        &self,
        account_id: &str,
        mailbox_id: &str,
        cursor_json: &str,
    ) -> Result<(), StoreError> {
        let now = Utc::now().to_rfc3339();
        q(
            "INSERT INTO sync_state (account_id, mailbox_id, cursor_json, last_sync_at)
             VALUES (?1, ?2, ?3, ?4)
             ON CONFLICT(account_id, mailbox_id) DO UPDATE SET
                 cursor_json = excluded.cursor_json,
                 last_sync_at = excluded.last_sync_at",
        )
        .bind(account_id)
        .bind(mailbox_id)
        .bind(cursor_json)
        .bind(now)
        .execute(&self.backend)
        .await?;
        Ok(())
    }

    /// Load a mailbox's persisted sync cursor JSON, if any.
    /// The mailbox ids of `account_id` that have a stored sync cursor: the
    /// set [`Store::load_cursor`] answers `Some` for, in one statement
    /// (t34-e12: `Mailbox/get`'s `mailwomanSynced` no longer reads per mailbox).
    pub async fn mailboxes_with_cursor(
        &self,
        account_id: &str,
    ) -> Result<HashSet<String>, StoreError> {
        Ok(q("SELECT mailbox_id FROM sync_state WHERE account_id = ?1 AND cursor_json IS NOT NULL")
            .bind(account_id)
            .fetch_all(&self.backend)
            .await?
            .iter()
            .map(|row| row.get_string("mailbox_id"))
            .collect())
    }

    pub async fn load_cursor(
        &self,
        account_id: &str,
        mailbox_id: &str,
    ) -> Result<Option<String>, StoreError> {
        Ok(
            q("SELECT cursor_json FROM sync_state WHERE account_id = ?1 AND mailbox_id = ?2")
                .bind(account_id)
                .bind(mailbox_id)
                .fetch_opt_scalar_string(&self.backend)
                .await?,
        )
    }
}

#[cfg(test)]
mod tests {
    include!("flags_batch_transaction_tests.rs");
    include!("message_body_batch_tests.rs");
    include!("mailbox_counter_tests.rs");
    use super::*;
    use crate::{Credentials, ServerKey, Store};

    async fn store() -> Store {
        Store::open_in_memory(ServerKey::generate()).await.unwrap()
    }

    fn creds() -> Credentials {
        Credentials {
            username: "imap-user".into(),
            password: "hunter2".into(),
        }
    }

    /// A fresh account. The username carries a random suffix because the live
    /// Postgres legs share one database across tests and runs, and 0028 allows
    /// one account row per `(kind, host, port, username)`.
    async fn seed_account(s: &Store) -> String {
        let username = format!("imap-user-{}", seal::random_token());
        s.create_account(
            &NewAccount {
                kind: AccountKind::Imap,
                host: "imap.example.org",
                port: 993,
                tls: "implicit",
                username: &username,
                sync_policy_json: r#"{"keep":true}"#,
            },
            &creds(),
        )
        .await
        .unwrap()
    }

    #[tokio::test]
    async fn rejected_credential_revision_preserves_policy_and_cannot_reject_replacement() {
        let s = store().await;
        let id = seed_account(&s).await;
        let old = s.account_credential_revision(&id).await.unwrap();
        assert!(
            s.reject_account_credential_revision(&id, &old)
                .await
                .unwrap()
        );
        let account = s.get_account(&id).await.unwrap();
        let policy: serde_json::Value = serde_json::from_str(&account.sync_policy_json).unwrap();
        assert_eq!(policy["keep"], true);
        assert_eq!(policy["credential_rejected"], true);
        s.update_sync_policy(&id, r#"{"keep":true,"unrelated":1}"#)
            .await
            .unwrap();
        assert!(
            s.get_account(&id)
                .await
                .unwrap()
                .sync_policy_json
                .contains("credential_rejected")
        );
        s.upsert_account_by_identity(
            &NewAccount {
                kind: account.kind,
                host: &account.host,
                port: account.port,
                tls: &account.tls,
                username: &account.username,
                sync_policy_json: r#"{"keep":true}"#,
            },
            &creds(),
        )
        .await
        .unwrap();
        assert_ne!(s.account_credential_revision(&id).await.unwrap(), old);
        assert!(
            !s.reject_account_credential_revision(&id, &old)
                .await
                .unwrap()
        );
        assert!(
            !s.get_account(&id)
                .await
                .unwrap()
                .sync_policy_json
                .contains("credential_rejected")
        );
    }

    async fn seed_mailbox(s: &Store, account_id: &str, name: &str, uidvalidity: u32) -> String {
        s.upsert_mailbox(&MailboxUpsert {
            account_id,
            name,
            role: Some("inbox"),
            uidvalidity,
            uidnext: 1,
            highestmodseq: 0,
            total: 0,
            unread: 0,
            parent_id: None,
        })
        .await
        .unwrap()
    }

    async fn assert_opaque_ingest_identity(s: &Store) {
        let account = seed_account(s).await;
        let other_account = seed_account(s).await;
        let inbox = seed_mailbox(s, &account, "Inbox", 0).await;
        let archive = seed_mailbox(s, &account, "Archive", 0).await;
        let foreign = seed_mailbox(s, &other_account, "Inbox", 0).await;
        let cached = MessageUpsert {
            account_id: &account,
            mailbox_id: &inbox,
            uid: 9,
            uidvalidity: 0,
            message_id: Some("<same-header@example.test>"),
            thread_id: None,
            internaldate: Some("2024-12-03T11:04:01Z"),
            size: 3,
            flags_json: "[]",
            envelope: None,
            blob_ref: None,
        };
        let legacy = s
            .ingest_message_with_index_debt(&cached, b"one", false)
            .await
            .unwrap();
        s.record_uidl(&account, "first", &legacy.stable_id)
            .await
            .unwrap();
        let second = s
            .ingest_opaque_message_with_index_debt(&cached, "second", b"two", true)
            .await
            .unwrap();
        assert_ne!(legacy.stable_id, second.stable_id);
        assert!(!second.existed);
        let legacy_row = s.get_message(&legacy.stable_id).await.unwrap();
        let second_row = s.get_message(&second.stable_id).await.unwrap();
        assert_ne!(legacy_row.uid, second_row.uid);
        assert_eq!(legacy_row.uid, cached.uid);
        assert_eq!(
            s.get_body(legacy_row.blob_ref.as_deref().unwrap())
                .await
                .unwrap()
                .as_deref(),
            Some(b"one".as_slice())
        );
        assert_eq!(
            s.get_body(second_row.blob_ref.as_deref().unwrap())
                .await
                .unwrap()
                .as_deref(),
            Some(b"two".as_slice())
        );
        assert_eq!(
            s.register_refetchable_cached_body(&account, &second.stable_id)
                .await
                .unwrap(),
            0
        );

        let retry = s
            .ingest_opaque_message_with_index_debt(&cached, "second", b"two", true)
            .await
            .unwrap();
        assert_eq!(retry.stable_id, second.stable_id);
        assert!(retry.existed);
        assert!(!retry.changed);
        let first = s
            .ingest_opaque_message_with_index_debt(&cached, "first", b"one", false)
            .await
            .unwrap();
        assert_eq!(first.stable_id, legacy.stable_id);

        let destination = MessageUpsert {
            mailbox_id: &archive,
            ..cached.clone()
        };
        let unrelated = s
            .ingest_opaque_message_with_index_debt(&destination, "third", b"old", false)
            .await
            .unwrap();
        let moved = s
            .ingest_opaque_message_with_index_debt(&destination, "second", b"two", false)
            .await
            .unwrap();
        assert_eq!(moved.stable_id, second.stable_id);
        assert!(moved.existed && moved.changed);
        let moved_row = s.get_message(&moved.stable_id).await.unwrap();
        assert_eq!(moved_row.mailbox_id, archive);
        assert_ne!(
            moved_row.uid,
            s.get_message(&unrelated.stable_id).await.unwrap().uid
        );
        assert_eq!(
            s.stable_id_for_uidl(&account, "second").await.unwrap(),
            Some(moved.stable_id)
        );
        assert_eq!(
            (
                s.get_mailbox(&inbox).await.unwrap().total,
                s.get_mailbox(&archive).await.unwrap().total
            ),
            (1, 2)
        );
        assert_eq!(
            (
                s.get_mailbox(&inbox).await.unwrap().unread,
                s.get_mailbox(&archive).await.unwrap().unread
            ),
            (1, 2)
        );

        let foreign_message = MessageUpsert {
            account_id: &other_account,
            mailbox_id: &foreign,
            ..cached.clone()
        };
        let foreign_row = s
            .ingest_message_with_index_debt(&foreign_message, b"far", false)
            .await
            .unwrap();
        s.record_uidl(&account, "stale", &foreign_row.stable_id)
            .await
            .unwrap();
        let repaired = s
            .ingest_opaque_message_with_index_debt(&cached, "stale", b"new", true)
            .await
            .unwrap();
        assert_ne!(repaired.stable_id, foreign_row.stable_id);
        let unchanged = s.get_message(&foreign_row.stable_id).await.unwrap();
        assert_eq!(unchanged.account_id, other_account);
        assert_eq!(
            s.get_body(unchanged.blob_ref.as_deref().unwrap())
                .await
                .unwrap()
                .as_deref(),
            Some(b"far".as_slice())
        );
        assert_eq!(
            s.stable_id_for_uidl(&account, "stale").await.unwrap(),
            Some(repaired.stable_id)
        );

        let historical_mailbox = seed_mailbox(s, &account, "Historical", 90).await;
        let historical = MessageUpsert {
            mailbox_id: &historical_mailbox,
            uid: 15,
            uidvalidity: 90,
            ..cached.clone()
        };
        let historical = s
            .ingest_message_with_index_debt(&historical, b"old", false)
            .await
            .unwrap();
        let opaque = MessageUpsert {
            mailbox_id: &historical_mailbox,
            uid: 15,
            ..cached
        };
        let opaque = s
            .ingest_opaque_message_with_index_debt(&opaque, "distinct", b"new", true)
            .await
            .unwrap();
        assert_ne!(opaque.stable_id, historical.stable_id);
        assert_eq!(
            s.get_message(&historical.stable_id)
                .await
                .unwrap()
                .uidvalidity,
            90
        );
    }

    #[tokio::test]
    async fn sqlite_opaque_ingest_preserves_ids_and_avoids_coordinate_collisions() {
        assert_opaque_ingest_identity(&store().await).await;
    }

    #[tokio::test]
    async fn postgres_opaque_ingest_preserves_ids_and_avoids_coordinate_collisions() {
        let Some(s) = live_pg("opaque message identity").await else {
            return;
        };
        assert_opaque_ingest_identity(&s).await;
    }

    /// t134: engine-local messages (uidvalidity 0) carry a pseudo-UID derived
    /// from a 31-bit hash, so two different messages can arrive at the same
    /// `(mailbox, 0, uid)`. The second must get its own row; it must never
    /// take over the first one's `stable_id`, envelope and body.
    async fn assert_local_pseudo_uid_collision_keeps_both(s: &Store) {
        let account = seed_account(s).await;
        let drafts = seed_mailbox(s, &account, "Drafts", 0).await;
        let first = MessageUpsert {
            account_id: &account,
            mailbox_id: &drafts,
            uid: 7,
            uidvalidity: 0,
            message_id: Some("<first@local.test>"),
            thread_id: None,
            internaldate: Some("2026-12-08T10:00:00Z"),
            size: 5,
            flags_json: "[]",
            envelope: None,
            blob_ref: None,
        };
        let second = MessageUpsert {
            message_id: Some("<second@local.test>"),
            internaldate: Some("2026-12-08T10:00:01Z"),
            size: 6,
            ..first.clone()
        };
        let a = s
            .ingest_message_with_index_debt(&first, b"first", false)
            .await
            .unwrap();
        let b = s
            .ingest_message_with_index_debt(&second, b"second", false)
            .await
            .unwrap();
        assert_ne!(
            a.stable_id, b.stable_id,
            "the second local message replaced the first"
        );
        assert!(!b.existed);

        let a_row = s.get_message(&a.stable_id).await.unwrap();
        let b_row = s.get_message(&b.stable_id).await.unwrap();
        assert_eq!(a_row.message_id.as_deref(), Some("<first@local.test>"));
        assert_eq!(a_row.uid, 7);
        assert_eq!(
            s.get_body(a_row.blob_ref.as_deref().unwrap())
                .await
                .unwrap()
                .as_deref(),
            Some(b"first".as_slice())
        );
        assert_eq!(b_row.message_id.as_deref(), Some("<second@local.test>"));
        assert_eq!(
            s.get_body(b_row.blob_ref.as_deref().unwrap())
                .await
                .unwrap()
                .as_deref(),
            Some(b"second".as_slice())
        );
        // Still an engine-local coordinate: uidvalidity 0, non-zero odd UID.
        assert_eq!(b_row.uidvalidity, 0);
        assert_ne!(b_row.uid, a_row.uid);
        assert_eq!(b_row.uid % 2, 1);
        assert_eq!(s.get_mailbox(&drafts).await.unwrap().total, 2);

        // Re-ingesting the same message (same Message-ID and size) at the
        // derived pseudo-UID stays idempotent for both of them.
        let again_a = s
            .ingest_message_with_index_debt(&first, b"first", false)
            .await
            .unwrap();
        let again_b = s
            .ingest_message_with_index_debt(&second, b"second", false)
            .await
            .unwrap();
        assert_eq!(
            (again_a.stable_id.as_str(), again_a.existed),
            (a.stable_id.as_str(), true)
        );
        assert_eq!(
            (again_b.stable_id.as_str(), again_b.existed),
            (b.stable_id.as_str(), true)
        );
        assert_eq!(s.get_message(&b.stable_id).await.unwrap().uid, b_row.uid);
        assert_eq!(s.get_mailbox(&drafts).await.unwrap().total, 2);

        // A third message at the same derived UID takes a third coordinate.
        let third = MessageUpsert {
            message_id: Some("<third@local.test>"),
            size: 5,
            ..first.clone()
        };
        let c = s
            .ingest_message_with_index_debt(&third, b"third", false)
            .await
            .unwrap();
        assert!(!c.existed);
        let mut uids = HashSet::new();
        for id in [&a.stable_id, &b.stable_id, &c.stable_id] {
            uids.insert(s.get_message(id).await.unwrap().uid);
        }
        assert_eq!(uids.len(), 3);
        assert_eq!(s.get_mailbox(&drafts).await.unwrap().total, 3);

        // Synced rows (uidvalidity != 0) keep plain coordinate identity.
        let inbox = seed_mailbox(s, &account, "INBOX", 9).await;
        let synced = MessageUpsert {
            mailbox_id: &inbox,
            uidvalidity: 9,
            ..first.clone()
        };
        let x = s
            .ingest_message_with_index_debt(&synced, b"first", false)
            .await
            .unwrap();
        let replaced = MessageUpsert {
            message_id: Some("<other@sync.test>"),
            ..synced.clone()
        };
        let y = s
            .ingest_message_with_index_debt(&replaced, b"other", false)
            .await
            .unwrap();
        assert_eq!(x.stable_id, y.stable_id);
    }

    /// t134: a move without a server-assigned UID keeps the row engine-local
    /// (uidvalidity 0). Two such rows whose pseudo-UID seeds collide must both
    /// move, at different UIDs, and the moved rows must keep their content.
    async fn assert_local_relocation_takes_a_free_uid(s: &Store) {
        let account = seed_account(s).await;
        let first_box = seed_mailbox(s, &account, "Drafts", 0).await;
        let second_box = seed_mailbox(s, &account, "Outbox", 0).await;
        let target = seed_mailbox(s, &account, "Trash", 100).await;
        let local = |mailbox, message_id| MessageUpsert {
            account_id: &account,
            mailbox_id: mailbox,
            uid: 7,
            uidvalidity: 0,
            message_id: Some(message_id),
            thread_id: None,
            internaldate: Some("2026-12-08T10:00:00Z"),
            size: 5,
            flags_json: "[]",
            envelope: None,
            blob_ref: None,
        };
        let a = s
            .ingest_message_with_index_debt(&local(&first_box, "<a@local.test>"), b"aaaaa", false)
            .await
            .unwrap();
        let b = s
            .ingest_message_with_index_debt(&local(&second_box, "<b@local.test>"), b"bbbbb", false)
            .await
            .unwrap();
        for id in [&a.stable_id, &b.stable_id] {
            let current = s.get_message(id).await.unwrap();
            let moved = s
                .relocate_message_with_index_debt_state(&current, &target, 7, 0, false)
                .await
                .expect("a colliding engine-local move must not fail on the unique index");
            assert!(moved.is_some());
        }
        let ra = s.get_message(&a.stable_id).await.unwrap();
        let rb = s.get_message(&b.stable_id).await.unwrap();
        assert_eq!(
            (ra.mailbox_id.as_str(), rb.mailbox_id.as_str()),
            (target.as_str(), target.as_str())
        );
        assert_eq!((ra.uidvalidity, rb.uidvalidity), (0, 0));
        assert_ne!(ra.uid, rb.uid);
        assert!(ra.uid % 2 == 1 && rb.uid % 2 == 1);
        assert_eq!(ra.message_id.as_deref(), Some("<a@local.test>"));
        assert_eq!(rb.message_id.as_deref(), Some("<b@local.test>"));
        assert_eq!(s.get_mailbox(&target).await.unwrap().total, 2);
        // Moving a row within its own mailbox keeps its own coordinate.
        let again = s
            .relocate_message_with_index_debt_state(&rb, &target, 7, 0, false)
            .await
            .unwrap();
        assert!(again.is_some());
        assert_eq!(s.get_message(&b.stable_id).await.unwrap().uid, rb.uid);
        // A server-assigned coordinate is used as given.
        let back = s
            .relocate_message_with_index_debt_state(&ra, &first_box, 41, 100, false)
            .await
            .unwrap();
        assert!(back.is_some());
        let ra = s.get_message(&a.stable_id).await.unwrap();
        assert_eq!((ra.uidvalidity, ra.uid), (100, 41));
    }

    #[tokio::test]
    async fn sqlite_local_relocation_takes_a_free_uid() {
        assert_local_relocation_takes_a_free_uid(&store().await).await;
    }

    #[tokio::test]
    async fn postgres_local_relocation_takes_a_free_uid() {
        let Some(s) = live_pg("local relocation UID").await else {
            return;
        };
        assert_local_relocation_takes_a_free_uid(&s).await;
    }

    #[tokio::test]
    async fn sqlite_local_message_pseudo_uid_collision_keeps_both() {
        assert_local_pseudo_uid_collision_keeps_both(&store().await).await;
    }

    #[tokio::test]
    async fn postgres_local_message_pseudo_uid_collision_keeps_both() {
        let Some(s) = live_pg("local pseudo-UID collision").await else {
            return;
        };
        assert_local_pseudo_uid_collision_keeps_both(&s).await;
    }

    #[tokio::test]
    async fn migration_0002_applies_over_0001() {
        // open_in_memory runs both migrations; V0 API must still work too.
        let s = store().await;
        s.set_setting("theme", "grove-dark").await.unwrap();
        assert_eq!(
            s.get_setting("theme").await.unwrap().as_deref(),
            Some("grove-dark")
        );
        assert!(s.list_accounts().await.unwrap().is_empty());
    }

    #[tokio::test]
    async fn account_crud_and_sealed_credentials() {
        let s = store().await;
        let id = seed_account(&s).await;

        let got = s.get_account(&id).await.unwrap();
        assert_eq!(got.kind, AccountKind::Imap);
        assert_eq!(got.host, "imap.example.org");
        assert_eq!(got.port, 993);
        assert!(got.username.starts_with("imap-user-"), "{}", got.username);

        // Credentials open only through the store's key.
        assert_eq!(s.account_credentials(&id).await.unwrap(), creds());

        s.update_sync_policy(&id, r#"{"keep":false}"#)
            .await
            .unwrap();
        assert_eq!(
            s.get_account(&id).await.unwrap().sync_policy_json,
            r#"{"keep":false}"#
        );

        assert_eq!(s.list_accounts().await.unwrap().len(), 1);
    }

    #[tokio::test]
    async fn account_password_not_in_plaintext_at_rest() {
        let s = store().await;
        let id = seed_account(&s).await;
        let sealed = q("SELECT sealed_creds FROM accounts WHERE id = ?1")
            .bind(&id)
            .fetch_one(s.backend())
            .await
            .unwrap()
            .get_blob("sealed_creds");
        assert!(!sealed.windows(7).any(|w| w == b"hunter2"));
    }

    #[tokio::test]
    async fn mailbox_upsert_is_idempotent_by_key() {
        let s = store().await;
        let account_id = seed_account(&s).await;
        let id1 = seed_mailbox(&s, &account_id, "INBOX", 100).await;

        // Same (account, name, uidvalidity) → same id, refreshed upstream
        // figures; the cached-row counters stay with the rows (t50hp-e26).
        let id2 = s
            .upsert_mailbox(&MailboxUpsert {
                account_id: &account_id,
                name: "INBOX",
                role: Some("inbox"),
                uidvalidity: 100,
                uidnext: 42,
                highestmodseq: 9,
                total: 5,
                unread: 2,
                parent_id: None,
            })
            .await
            .unwrap();
        assert_eq!(id1, id2);

        let mb = s.get_mailbox(&id1).await.unwrap();
        assert_eq!(mb.uidnext, 42);
        assert_eq!(mb.highestmodseq, 9);
        assert_eq!((mb.total, mb.unread), (0, 0), "no cached rows");
        assert_eq!(s.folder_stats(&id1).await.unwrap().upstream_total, 5);

        s.update_mailbox_counts(&id1, 50, 12, 6, 1).await.unwrap();
        let mb = s.get_mailbox(&id1).await.unwrap();
        assert_eq!(
            (mb.uidnext, mb.highestmodseq, mb.total, mb.unread),
            (50, 12, 0, 0)
        );
        assert_eq!(s.folder_stats(&id1).await.unwrap().upstream_total, 6);

        s.set_mailbox_role(&id1, None).await.unwrap();
        assert_eq!(s.get_mailbox(&id1).await.unwrap().role, None);

        assert_eq!(s.list_mailboxes(&account_id).await.unwrap().len(), 1);
    }

    fn msg<'a>(
        account_id: &'a str,
        mailbox_id: &'a str,
        uid: u32,
        uidvalidity: u32,
        message_id: &'a str,
        internaldate: &'a str,
    ) -> MessageUpsert<'a> {
        MessageUpsert {
            account_id,
            mailbox_id,
            uid,
            uidvalidity,
            message_id: Some(message_id),
            thread_id: None,
            internaldate: Some(internaldate),
            size: 1024,
            flags_json: r#"["Seen"]"#,
            envelope: None,
            blob_ref: None,
        }
    }

    #[tokio::test]
    async fn envelope_revision_repair_preserves_concurrent_unknown_metadata_and_flags() {
        let store = store().await;
        let account = seed_account(&store).await;
        let mailbox = seed_mailbox(&store, &account, "INBOX", 100).await;
        let body = store.put_body(&account, b"immutable raw").await.unwrap();
        let mut row = msg(
            &account,
            &mailbox,
            1,
            100,
            "<revision@example.org>",
            "2026-01-01T00:00:00Z",
        );
        row.blob_ref = Some(&body);
        row.envelope = Some(br#"{"subject":"kept","unknown":"before"}"#);
        let id = store.upsert_message(&row).await.unwrap();
        let stale = store.get_message(&id).await.unwrap();
        let current = br#"{"subject":"kept","unknown":"concurrent"}"#;
        store
            .repair_message_envelope(&account, &id, &body, current)
            .await
            .unwrap();
        assert!(
            !store
                .repair_message_envelope_revision(
                    &account,
                    &id,
                    &body,
                    &stale.cache_revision,
                    br#"{"bodyValues":{"1":{"value":"stale"}}}"#
                )
                .await
                .unwrap()
        );
        assert_eq!(store.get_envelope(&id).await.unwrap().unwrap(), current);
        let before_flags = store.get_message(&id).await.unwrap();
        store.set_flags(&id, "[\"Seen\"]").await.unwrap();
        assert!(
            !store
                .repair_message_envelope_revision(
                    &account,
                    &id,
                    &body,
                    &before_flags.cache_revision,
                    current
                )
                .await
                .unwrap()
        );
        let fresh = store.get_message(&id).await.unwrap();
        let merged =
            br#"{"subject":"kept","unknown":"concurrent","bodyValues":{"1":{"value":"fresh"}}}"#;
        assert!(
            !store
                .repair_message_envelope_revision(
                    "foreign",
                    &id,
                    &body,
                    &fresh.cache_revision,
                    merged
                )
                .await
                .unwrap()
        );
        assert!(
            store
                .repair_message_envelope_revision(
                    &account,
                    &id,
                    &body,
                    &fresh.cache_revision,
                    merged
                )
                .await
                .unwrap()
        );
        assert_eq!(store.get_envelope(&id).await.unwrap().unwrap(), merged);
    }

    #[tokio::test]
    async fn envelope_repair_is_sealed_and_fenced_to_account_and_current_body() {
        let s = store().await;
        let account = seed_account(&s).await;
        let mailbox = seed_mailbox(&s, &account, "INBOX", 100).await;
        let body = s.put_body(&account, b"original raw").await.unwrap();
        let old = br#"{"subject":"old"}"#;
        let new = br#"{"subject":"corrected"}"#;
        let mut row = msg(
            &account,
            &mailbox,
            1,
            100,
            "<repair@example.org>",
            "2026-01-01T00:00:00Z",
        );
        row.envelope = Some(old);
        row.blob_ref = Some(&body);
        let id = s.upsert_message(&row).await.unwrap();
        let before = s.get_message(&id).await.unwrap();
        assert!(
            !s.repair_message_envelope("foreign-account", &id, &body, new)
                .await
                .unwrap()
        );
        assert!(
            !s.repair_message_envelope(&account, &id, "obsolete-body", new)
                .await
                .unwrap()
        );
        assert_eq!(
            s.get_envelope(&id).await.unwrap().as_deref(),
            Some(old.as_slice())
        );
        assert!(
            s.repair_message_envelope(&account, &id, &body, new)
                .await
                .unwrap()
        );
        let mut after = s.get_message(&id).await.unwrap();
        assert_ne!(after.cache_revision, before.cache_revision);
        // Repair changes the cache identity, while preserving message metadata.
        after.cache_revision = before.cache_revision.clone();
        assert_eq!(after, before);
        assert_eq!(
            s.get_envelope(&id).await.unwrap().as_deref(),
            Some(new.as_slice())
        );
        let sealed = q("SELECT envelope_json FROM messages WHERE stable_id=?1")
            .bind(&id)
            .fetch_one(&s.backend)
            .await
            .unwrap()
            .get_opt_blob("envelope_json")
            .unwrap();
        assert!(!sealed.windows(new.len()).any(|part| part == new));
        // A concurrent re-ingest changes the raw source. Its new projection wins.
        let replacement = s.put_body(&account, b"replacement raw").await.unwrap();
        row.blob_ref = Some(&replacement);
        row.envelope = Some(old);
        s.upsert_message(&row).await.unwrap();
        assert!(
            !s.repair_message_envelope(&account, &id, &body, new)
                .await
                .unwrap()
        );
        assert_eq!(
            s.get_envelope(&id).await.unwrap().as_deref(),
            Some(old.as_slice())
        );
    }

    #[tokio::test]
    async fn message_stable_id_is_allocated_once_and_preserved() {
        let s = store().await;
        let account_id = seed_account(&s).await;
        let mailbox_id = seed_mailbox(&s, &account_id, "INBOX", 100).await;

        let m = msg(
            &account_id,
            &mailbox_id,
            5,
            100,
            "<a@x>",
            "2026-07-01T10:00:00Z",
        );
        let id1 = s.upsert_message(&m).await.unwrap();
        // Re-ingesting the exact same coordinates keeps the id.
        let id2 = s.upsert_message(&m).await.unwrap();
        assert_eq!(id1, id2);

        // Forward + reverse map round-trip.
        assert_eq!(
            s.stable_id_for(&account_id, &mailbox_id, 100, 5)
                .await
                .unwrap(),
            Some(id1.clone())
        );
        let loc = s.message_location(&id1).await.unwrap().unwrap();
        assert_eq!(
            loc,
            MessageLocation {
                mailbox_id: mailbox_id.clone(),
                uidvalidity: 100,
                uid: 5
            }
        );
    }

    #[tokio::test]
    async fn stable_id_survives_uidvalidity_change() {
        let s = store().await;
        let account_id = seed_account(&s).await;
        let mailbox_id = seed_mailbox(&s, &account_id, "INBOX", 100).await;

        let id_before = s
            .upsert_message(&msg(
                &account_id,
                &mailbox_id,
                5,
                100,
                "<keep@x>",
                "2026-07-01T10:00:00Z",
            ))
            .await
            .unwrap();

        // Server reports a new UIDVALIDITY: re-key the mailbox, then re-sync.
        s.revalidate_mailbox(&mailbox_id, 200).await.unwrap();
        assert_eq!(s.get_mailbox(&mailbox_id).await.unwrap().uidvalidity, 200);
        assert!(
            s.load_cursor(&account_id, &mailbox_id)
                .await
                .unwrap()
                .is_none()
        );

        // Same message reappears under new (uidvalidity, uid); identity match
        // (message-id + internaldate + size) carries the stable id.
        let id_after = s
            .upsert_message(&msg(
                &account_id,
                &mailbox_id,
                9,
                200,
                "<keep@x>",
                "2026-07-01T10:00:00Z",
            ))
            .await
            .unwrap();
        assert_eq!(id_before, id_after);

        // And the row now lives at the new coordinates.
        let loc = s.message_location(&id_after).await.unwrap().unwrap();
        assert_eq!((loc.uidvalidity, loc.uid), (200, 9));
        // The old coordinates no longer resolve.
        assert_eq!(
            s.stable_id_for(&account_id, &mailbox_id, 100, 5)
                .await
                .unwrap(),
            None
        );
    }

    #[tokio::test]
    async fn distinct_messages_get_distinct_ids() {
        let s = store().await;
        let account_id = seed_account(&s).await;
        let mailbox_id = seed_mailbox(&s, &account_id, "INBOX", 100).await;
        let a = s
            .upsert_message(&msg(
                &account_id,
                &mailbox_id,
                1,
                100,
                "<a@x>",
                "2026-07-01T10:00:00Z",
            ))
            .await
            .unwrap();
        let b = s
            .upsert_message(&msg(
                &account_id,
                &mailbox_id,
                2,
                100,
                "<b@x>",
                "2026-07-02T10:00:00Z",
            ))
            .await
            .unwrap();
        assert_ne!(a, b);
    }

    #[tokio::test]
    async fn list_message_ids_sorted_newest_first_with_paging() {
        let s = store().await;
        let account_id = seed_account(&s).await;
        let mailbox_id = seed_mailbox(&s, &account_id, "INBOX", 100).await;

        let old = s
            .upsert_message(&msg(
                &account_id,
                &mailbox_id,
                1,
                100,
                "<1@x>",
                "2026-07-01T00:00:00Z",
            ))
            .await
            .unwrap();
        let mid = s
            .upsert_message(&msg(
                &account_id,
                &mailbox_id,
                2,
                100,
                "<2@x>",
                "2026-07-05T00:00:00Z",
            ))
            .await
            .unwrap();
        let new = s
            .upsert_message(&msg(
                &account_id,
                &mailbox_id,
                3,
                100,
                "<3@x>",
                "2026-07-09T00:00:00Z",
            ))
            .await
            .unwrap();

        let all = s.list_message_ids(&mailbox_id, 100, 0).await.unwrap();
        assert_eq!(all, vec![new.clone(), mid.clone(), old.clone()]);

        // Paging: limit 1, offset 1 → the middle one.
        assert_eq!(
            s.list_message_ids(&mailbox_id, 1, 1).await.unwrap(),
            vec![mid]
        );
    }

    /// 26.20 t22-e1. The batch getters must be interchangeable with the loop
    /// they replace **as a sequence**, not as a set: `Email/get` answers ids in
    /// the order the client asked for them, so a batch method that returns "the
    /// rows the database happened to produce" is a different method with the same
    /// name. The request order here is deliberately not insertion order and
    /// deliberately contains a repeat and a hole, both of which a set comparison
    /// would wave through.
    ///
    /// The body is shared with the live-Postgres leg below, because the SQL
    /// these methods issue is **per dialect** (`json_each` against
    /// `json_array_elements_text`): a contract asserted on SQLite alone says
    /// nothing about the statement Postgres actually runs.
    #[tokio::test]
    async fn batch_getters_equal_the_loop_they_replace_as_a_sequence() {
        assert_batch_getters_match_the_loop(&store().await).await;
    }

    async fn assert_batch_getters_match_the_loop(s: &Store) {
        let account_id = seed_account(s).await;
        let mailbox_id = seed_mailbox(s, &account_id, "INBOX", 100).await;

        let mut ids = Vec::new();
        for (uid, date) in [
            (1, "2026-07-01T10:00:00Z"),
            (2, "2026-07-02T10:00:00Z"),
            (3, "2026-07-03T10:00:00Z"),
        ] {
            let mut m = msg(&account_id, &mailbox_id, uid, 100, "<b@x>", date);
            let env = format!(r#"{{"subject":"s{uid}"}}"#);
            // Only the middle message carries an envelope, so `None` in the
            // result covers both of its meanings.
            if uid == 2 {
                m.envelope = Some(env.as_bytes());
            }
            ids.push(s.upsert_message(&m).await.unwrap());
        }

        // Reverse insertion order, one id twice, one that was never stored.
        let asked: Vec<String> = vec![
            ids[2].clone(),
            ids[0].clone(),
            "no-such-message".into(),
            ids[0].clone(),
            ids[1].clone(),
        ];

        let mut one_by_one = Vec::new();
        for id in &asked {
            one_by_one.push(s.get_message(id).await.ok());
        }
        assert_eq!(s.get_messages(&asked).await.unwrap(), one_by_one);
        // Spelled out, in case the loop above ever stops being the oracle: the
        // answer tracks the REQUEST order, and the hole is positional.
        let batch = s.get_messages(&asked).await.unwrap();
        assert_eq!(batch[0].as_ref().unwrap().uid, 3);
        assert_eq!(batch[1].as_ref().unwrap().uid, 1);
        assert!(batch[2].is_none());
        assert_eq!(batch[3].as_ref().unwrap().uid, 1);
        assert_eq!(batch[4].as_ref().unwrap().uid, 2);

        let mut envs = Vec::new();
        for id in &asked {
            envs.push(s.get_envelope(id).await.ok().flatten());
        }
        assert_eq!(s.get_envelopes(&asked).await.unwrap(), envs);
        assert_eq!(
            s.get_envelopes(&asked).await.unwrap()[4].as_deref(),
            Some(br#"{"subject":"s2"}"#.as_slice()),
            "the one message with a sealed envelope opens through the batch path"
        );

        // The third getter lives in `v2.rs` but is the same contract and the same
        // per-dialect SQL, so it is asserted on whichever backend runs this.
        s.upsert_message_meta(
            &ids[0],
            &crate::StoredMeta {
                pinned: true,
                ..Default::default()
            },
        )
        .await
        .unwrap();
        let mut metas = Vec::new();
        for id in &asked {
            metas.push(s.get_message_meta(id).await.unwrap());
        }
        assert_eq!(s.get_message_metas(&asked).await.unwrap(), metas);
        assert!(
            s.get_message_metas(&asked).await.unwrap()[1]
                .as_ref()
                .unwrap()
                .pinned
        );

        // An empty request is an empty answer and issues no statement.
        assert!(s.get_messages(&[]).await.unwrap().is_empty());
        assert!(s.get_envelopes(&[]).await.unwrap().is_empty());
        assert!(s.get_message_metas(&[]).await.unwrap().is_empty());

        assert_eq!(s.count_messages_in_mailbox(&mailbox_id).await.unwrap(), 3);
        assert_eq!(s.count_messages_in_mailbox("nope").await.unwrap(), 0);
    }

    /// 26.20 t22-e1, finding V8. The stored `unread` counter has to survive
    /// **every** local write path, so this asserts exact values across a flag
    /// write, a move and a delete — plus the no-op cases, which is where a
    /// counter maintained by a happy-path-only fix drifts.
    ///
    /// Shared with the live-Postgres leg below: the delete path reads the row it
    /// removed with `DELETE … RETURNING`, which is not the same code in the two
    /// engines even though it is the same SQL.
    /// t39 (found by t39-e1): a JMAP move left the message counted in the
    /// source's `totalEmails` (and missing from the destination's) until the
    /// next upstream resync; a delete left it in the total too.
    #[tokio::test]
    async fn total_counter_follows_a_move_and_a_delete() {
        let s = &store().await;
        let account_id = seed_account(s).await;
        let inbox = seed_mailbox(s, &account_id, "INBOX", 100).await;
        let archive = seed_mailbox(s, &account_id, "Archive", 100).await;
        let mut ids = Vec::new();
        for (uid, mid) in [(1u32, "<t1@x>"), (2, "<t2@x>")] {
            let mut m = msg(&account_id, &inbox, uid, 100, mid, "2026-07-01T10:00:00Z");
            m.flags_json = "[]";
            ids.push(s.upsert_message(&m).await.unwrap());
        }
        s.update_mailbox_counts(&inbox, 3, 0, 2, 2).await.unwrap();
        let counts = async |id: &str| {
            let m = s.get_mailbox(id).await.unwrap();
            (m.unread, m.total)
        };
        s.relocate_message(&ids[0], &archive, 7, 100).await.unwrap();
        assert_eq!(counts(&inbox).await, (1, 1), "the source loses it");
        assert_eq!(counts(&archive).await, (1, 1), "the destination gains it");
        // Same mailbox: not a move.
        s.relocate_message(&ids[0], &archive, 8, 100).await.unwrap();
        assert_eq!(counts(&archive).await, (1, 1));
        // A missing message moves nothing.
        assert!(s.relocate_message("nope", &inbox, 9, 100).await.is_err());
        assert_eq!(
            (counts(&inbox).await, counts(&archive).await),
            ((1, 1), (1, 1))
        );
        // A delete takes it out of the total; the total never goes below zero.
        s.delete_message(&ids[0]).await.unwrap();
        assert_eq!(counts(&archive).await, (0, 0));
        s.update_mailbox_counts(&inbox, 3, 0, 0, 0).await.unwrap();
        s.delete_message(&ids[1]).await.unwrap();
        assert_eq!(counts(&inbox).await, (0, 0));
    }

    #[tokio::test]
    async fn unread_counter_holds_across_flag_write_move_and_delete() {
        assert_unread_invariant(&store().await).await;
    }

    async fn assert_unread_invariant(s: &Store) {
        let account_id = seed_account(s).await;
        let inbox = seed_mailbox(s, &account_id, "INBOX", 100).await;
        let archive = seed_mailbox(s, &account_id, "Archive", 100).await;

        async fn unread(s: &Store, mailbox_id: &str) -> u32 {
            s.get_mailbox(mailbox_id).await.unwrap().unread
        }

        let mut ids = Vec::new();
        // Distinct Message-IDs: same `(message_id, internaldate, size)` in one
        // mailbox is the UIDVALIDITY-change identity match, which would fold
        // these three into one row.
        for (uid, mid) in [(1u32, "<u1@x>"), (2, "<u2@x>"), (3, "<u3@x>")] {
            let mut m = msg(&account_id, &inbox, uid, 100, mid, "2026-07-01T10:00:00Z");
            m.flags_json = "[]";
            ids.push(s.upsert_message(&m).await.unwrap());
        }
        // The ingests counted three unread messages; a STATUS does not move it.
        s.update_mailbox_counts(&inbox, 4, 0, 30, 30).await.unwrap();
        assert_eq!(unread(s, &inbox).await, 3);

        // ---- flag write -----------------------------------------------------
        s.set_flags(&ids[0], r#"["Seen"]"#).await.unwrap();
        assert_eq!(unread(s, &inbox).await, 2, "reading a message decrements");
        // Re-setting the same state must not decrement twice — the delta is on
        // the transition, not on the write.
        s.set_flags(&ids[0], r#"["Seen","Flagged"]"#).await.unwrap();
        assert_eq!(unread(s, &inbox).await, 2);
        // An unrelated keyword on a still-unread message moves nothing.
        s.set_flags(&ids[1], r#"["Flagged"]"#).await.unwrap();
        assert_eq!(unread(s, &inbox).await, 2);
        // Marking it unread again puts it back.
        s.set_flags(&ids[0], r#"["Flagged"]"#).await.unwrap();
        assert_eq!(unread(s, &inbox).await, 3);
        // A custom keyword is `{"Keyword":"…"}`, never the bare string `"Seen"`,
        // so nothing here can be mistaken for the seen flag.
        s.set_flags(&ids[0], r#"[{"Keyword":"$SeenByAssistant"}]"#)
            .await
            .unwrap();
        assert_eq!(unread(s, &inbox).await, 3);
        // A flags value the engine could never write must not fail the write or
        // move the counter off its own arithmetic: unparseable counts as unread.
        s.set_flags(&ids[0], "not json").await.unwrap();
        assert_eq!(unread(s, &inbox).await, 3);
        s.set_flags(&ids[0], "[]").await.unwrap();
        assert_eq!(unread(s, &inbox).await, 3);

        // A write to a message that does not exist is still an error, and still
        // moves no counter.
        assert!(matches!(
            s.set_flags("nope", r#"["Seen"]"#).await,
            Err(StoreError::NotFound)
        ));
        assert_eq!(unread(s, &inbox).await, 3);

        // ---- move -----------------------------------------------------------
        s.relocate_message(&ids[1], &archive, 7, 100).await.unwrap();
        assert_eq!(unread(s, &inbox).await, 2, "the source loses it");
        assert_eq!(unread(s, &archive).await, 1, "the destination gains it");
        // A read message carries nothing across a move.
        s.set_flags(&ids[2], r#"["Seen"]"#).await.unwrap();
        assert_eq!(unread(s, &inbox).await, 1);
        s.relocate_message(&ids[2], &archive, 8, 100).await.unwrap();
        assert_eq!(unread(s, &inbox).await, 1);
        assert_eq!(unread(s, &archive).await, 1);
        // A "move" that does not change mailbox is not a move.
        s.relocate_message(&ids[1], &archive, 9, 100).await.unwrap();
        assert_eq!(unread(s, &archive).await, 1);
        // A move of a message that is not there changes neither counter.
        assert!(matches!(
            s.relocate_message("nope", &archive, 10, 100).await,
            Err(StoreError::NotFound)
        ));
        assert_eq!((unread(s, &inbox).await, unread(s, &archive).await), (1, 1));

        // ---- delete ---------------------------------------------------------
        // ids[2] is read and lives in Archive: deleting it leaves the counter.
        s.delete_message(&ids[2]).await.unwrap();
        assert_eq!(unread(s, &archive).await, 1);
        // ids[1] is unread and lives in Archive: deleting it takes the counter
        // down with it.
        s.delete_message(&ids[1]).await.unwrap();
        assert_eq!(unread(s, &archive).await, 0);
        // Deleting something that is already gone is a no-op, counter included.
        s.delete_message(&ids[1]).await.unwrap();
        assert_eq!(unread(s, &archive).await, 0);

        // ---- the floor ------------------------------------------------------
        // `unread` is read back as u32, so a counter driven below zero would not
        // read as -1 but as ~4 billion. ids[0] is unread in INBOX; force the
        // stored counter to 0 first and confirm the delete cannot underflow it.
        s.update_mailbox_counts(&inbox, 4, 0, 1, 0).await.unwrap();
        s.delete_message(&ids[0]).await.unwrap();
        assert_eq!(unread(s, &inbox).await, 0);
    }

    /// 26.20 t22-e1. `set_flags_batch` must be the loop it replaces — same rows
    /// written, same counter arithmetic — while costing a bounded number of
    /// statements. Two mailboxes, because the counter is per-mailbox and a
    /// single-folder fixture would pass a version that adds every delta to
    /// whichever mailbox it saw first.
    #[tokio::test]
    async fn set_flags_batch_matches_the_loop_and_maintains_every_counter() {
        assert_batch_flag_write(&store().await).await;
    }

    async fn assert_batch_flag_write(s: &Store) {
        let account_id = seed_account(s).await;
        let inbox = seed_mailbox(s, &account_id, "INBOX", 100).await;
        let archive = seed_mailbox(s, &account_id, "Archive", 100).await;

        let mut inbox_ids = Vec::new();
        for (uid, mid) in [(1u32, "<a1@x>"), (2, "<a2@x>"), (3, "<a3@x>")] {
            let mut m = msg(&account_id, &inbox, uid, 100, mid, "2026-07-01T10:00:00Z");
            m.flags_json = "[]";
            inbox_ids.push(s.upsert_message(&m).await.unwrap());
        }
        let mut archive_ids = Vec::new();
        for (uid, mid) in [(4u32, "<b1@x>"), (5, "<b2@x>")] {
            let mut m = msg(&account_id, &archive, uid, 100, mid, "2026-07-01T10:00:00Z");
            m.flags_json = "[]";
            archive_ids.push(s.upsert_message(&m).await.unwrap());
        }
        s.update_mailbox_counts(&inbox, 4, 0, 3, 3).await.unwrap();
        s.update_mailbox_counts(&archive, 6, 0, 2, 2).await.unwrap();

        // Two mailboxes at once; one id repeated with conflicting flags (the
        // LAST must win); one id that names nothing; one write that does not
        // change the read state at all.
        let updates: Vec<(String, String)> = vec![
            (inbox_ids[0].clone(), r#"["Seen"]"#.into()),
            (inbox_ids[1].clone(), r#"["Seen"]"#.into()),
            (inbox_ids[1].clone(), r#"["Flagged"]"#.into()), // later: still unread
            (archive_ids[0].clone(), r#"["Seen"]"#.into()),
            ("no-such-message".into(), r#"["Seen"]"#.into()),
        ];
        let written = s.set_flags_batch(&updates).await.unwrap();
        assert_eq!(
            written,
            vec![true, true, true, true, false],
            "the answer is positional, and only the unknown id is false"
        );

        assert_eq!(
            s.get_message(&inbox_ids[0]).await.unwrap().flags_json,
            r#"["Seen"]"#
        );
        assert_eq!(
            s.get_message(&inbox_ids[1]).await.unwrap().flags_json,
            r#"["Flagged"]"#,
            "duplicate ids resolve last-wins, not database-order-wins"
        );
        assert_eq!(
            s.get_message(&inbox_ids[2]).await.unwrap().flags_json,
            "[]",
            "a message not named in the batch is untouched"
        );
        assert_eq!(
            s.get_message(&archive_ids[1]).await.unwrap().flags_json,
            "[]"
        );

        // One read in INBOX (ids[1] ended up `\Flagged`, still unread), one in
        // Archive. Both counters move, each by its own amount.
        assert_eq!(s.get_mailbox(&inbox).await.unwrap().unread, 2);
        assert_eq!(s.get_mailbox(&archive).await.unwrap().unread, 1);

        // Idempotent: replaying the same batch moves nothing.
        s.set_flags_batch(&updates).await.unwrap();
        assert_eq!(s.get_mailbox(&inbox).await.unwrap().unread, 2);
        assert_eq!(s.get_mailbox(&archive).await.unwrap().unread, 1);

        // Back to unread, in both directions at once.
        let back: Vec<(String, String)> = vec![
            (inbox_ids[0].clone(), "[]".into()),
            (archive_ids[0].clone(), "[]".into()),
            (archive_ids[1].clone(), r#"["Seen"]"#.into()),
        ];
        assert_eq!(s.set_flags_batch(&back).await.unwrap(), vec![true; 3]);
        assert_eq!(s.get_mailbox(&inbox).await.unwrap().unread, 3);
        assert_eq!(
            s.get_mailbox(&archive).await.unwrap().unread,
            1,
            "+1 and -1 in one mailbox in one batch nets to zero"
        );

        // Degenerate inputs.
        assert!(s.set_flags_batch(&[]).await.unwrap().is_empty());
        assert_eq!(
            s.set_flags_batch(&[("nope".into(), "[]".into())])
                .await
                .unwrap(),
            vec![false]
        );
        assert_eq!(s.get_mailbox(&inbox).await.unwrap().unread, 3);
    }

    /// 26.20 t22-e1. `LIMIT`/`OFFSET` reaching SQL is what makes a page cheap
    /// (V10), so the degenerate arguments have to behave rather than reach the
    /// database as something a backend interprets differently — Postgres rejects
    /// a negative `OFFSET` outright, SQLite reads it as 0.
    #[tokio::test]
    async fn list_message_ids_paging_edges_and_total_order() {
        let s = store().await;
        let account_id = seed_account(&s).await;
        let mailbox_id = seed_mailbox(&s, &account_id, "INBOX", 100).await;

        // Two messages sharing an (internaldate, uid) is what a total order is
        // for: the pair below is identical on every column the sort used to name.
        let mut tied = Vec::new();
        for i in 0..2 {
            let mut m = msg(
                &account_id,
                &mailbox_id,
                9,
                100 + i, // distinct uidvalidity keeps the row unique, not the sort
                "<tie@x>",
                "2026-07-05T00:00:00Z",
            );
            m.message_id = Some(if i == 0 { "<tie-a@x>" } else { "<tie-b@x>" });
            tied.push(s.upsert_message(&m).await.unwrap());
        }
        tied.sort();

        // Page 1 then page 2 of size 1 must together be both rows, exactly once
        // each — the property `OFFSET` paging silently loses without a total
        // order.
        let first = s.list_message_ids(&mailbox_id, 1, 0).await.unwrap();
        let second = s.list_message_ids(&mailbox_id, 1, 1).await.unwrap();
        let mut paged = [first, second].concat();
        paged.sort();
        assert_eq!(paged, tied);

        // Degenerate arguments.
        assert!(
            s.list_message_ids(&mailbox_id, 0, 0)
                .await
                .unwrap()
                .is_empty()
        );
        assert!(
            s.list_message_ids(&mailbox_id, -1, 0)
                .await
                .unwrap()
                .is_empty()
        );
        assert_eq!(
            s.list_message_ids(&mailbox_id, 10, -5).await.unwrap().len(),
            2
        );
        // Past the end is empty, not an error.
        assert!(
            s.list_message_ids(&mailbox_id, 10, 99)
                .await
                .unwrap()
                .is_empty()
        );
    }

    /// Seed a folder that mixes dated and undated mail — the shape `mw-pop3`
    /// produces, since it supplies `internaldate: None` for every message it
    /// ingests — and return `(mailbox_id, dated_newest_first, undated_uid_desc)`.
    async fn seed_mixed_dates(
        s: &Store,
        account_id: &str,
        name: &str,
    ) -> (String, Vec<String>, Vec<String>) {
        let mailbox_id = seed_mailbox(s, account_id, name, 100).await;
        // Dated, inserted oldest-first so insertion order cannot be mistaken for
        // sort order.
        let mut dated = Vec::new();
        for uid in 1..=3u32 {
            let date = format!("2026-07-0{uid}T00:00:00Z");
            let m = msg(account_id, &mailbox_id, uid, 100, "<d@x>", &date);
            dated.push(s.upsert_message(&m).await.unwrap());
        }
        dated.reverse(); // newest first

        let mut undated = Vec::new();
        for uid in [91u32, 92] {
            let mut m = msg(account_id, &mailbox_id, uid, 100, "<u@x>", "unused");
            m.internaldate = None;
            undated.push(s.upsert_message(&m).await.unwrap());
        }
        undated.reverse(); // uid DESC, matching the tie-break among undated rows
        (mailbox_id, dated, undated)
    }

    /// 26.20 t22-e2. Undated mail sorts **last**, on whichever backend this runs
    /// against — the divergence `NULLS LAST` + migration 0025 exist to remove.
    ///
    /// Before 26.20 this assertion had two different right answers: SQLite put
    /// the undated rows at the end and Postgres put them at the front, from the
    /// same `ORDER BY … DESC` over the same rows. The test is written to be run
    /// verbatim on both backends for exactly that reason — a SQLite-only version
    /// of it passed on `master`, which is what let the divergence survive.
    async fn assert_undated_mail_sorts_last(s: &Store) {
        let account_id = seed_account(s).await;
        let (mailbox_id, dated, undated) = seed_mixed_dates(s, &account_id, "INBOX").await;

        let listed = s.list_message_ids(&mailbox_id, 100, 0).await.unwrap();
        let expected: Vec<String> = dated.iter().chain(undated.iter()).cloned().collect();
        assert_eq!(
            listed, expected,
            "dated newest-first, then undated — on Postgres before 0025 the two \
             undated rows led the folder instead, permanently and above everything"
        );

        // The same order under paging: an ordering that only holds for an
        // unbounded read is not the ordering a client pages through.
        let mut paged = Vec::new();
        for offset in (0..5).step_by(2) {
            paged.extend(s.list_message_ids(&mailbox_id, 2, offset).await.unwrap());
        }
        assert_eq!(paged, expected);
    }

    /// Run with cargo test -p mw-store --lib mailbox_anchor_benchmark -- --ignored --nocapture
    #[tokio::test]
    #[ignore = "local SQLite paging diagnostic"]
    async fn mailbox_anchor_benchmark() {
        let s = store().await;
        let account = seed_account(&s).await;
        let mailbox = seed_mailbox(&s, &account, "INBOX", 100).await;
        // Repeated dates, with the oldest 100 messages undated.
        q(
            "WITH RECURSIVE seq(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM seq WHERE n<30000)
           INSERT INTO messages(stable_id,account_id,mailbox_id,uid,uidvalidity,internaldate)
           SELECT printf('anchor-%08d',n),?1,?2,n,100,
                  CASE WHEN n>100 THEN datetime(1700000000+n/10,'unixepoch') END FROM seq",
        )
        .bind(&account)
        .bind(&mailbox)
        .execute(s.backend())
        .await
        .unwrap();
        for offset in [0, 14999, 29999] {
            let id = s
                .list_message_ids(&mailbox, 1, offset)
                .await
                .unwrap()
                .pop()
                .unwrap();
            let (position, stats) = crate::pool_telemetry::measure_queries(
                s.message_position_in_mailbox(&mailbox, &id),
            )
            .await;
            assert_eq!(position.unwrap(), Some(offset as u64));
            let mut timings = [0; 31];
            for sample in &mut timings {
                let start = std::time::Instant::now();
                let position = s.message_position_in_mailbox(&mailbox, &id).await.unwrap();
                *sample = start.elapsed().as_micros();
                assert_eq!(position, Some(offset as u64));
            }
            timings.sort_unstable();
            println!(
                "anchor offset={offset} reads={} median_us={}",
                stats.read.calls, timings[15]
            );
        }
    }

    /// 26.20 t22-e2. `message_position_in_mailbox` answers the question
    /// `list_message_ids` answers, for one row, without reading the folder.
    ///
    /// The instrument is **agreement with the listing at every index**, not a
    /// hand-written expected number: a positional query whose `WHERE` clause
    /// encodes the null rule differently from the `ORDER BY` returns a position
    /// that names a different row than the page starting there, and a
    /// spot-checked index in the dated middle of the folder would not notice.
    async fn assert_anchor_position_matches_the_listing(s: &Store) {
        let account_id = seed_account(s).await;
        let (mailbox_id, _, _) = seed_mixed_dates(s, &account_id, "INBOX").await;
        // Exercise the stable-id tie break for dated and undated anchors
        // with equal UIDs from distinct UIDVALIDITY generations.
        q(
            "INSERT INTO messages(stable_id,account_id,mailbox_id,uid,uidvalidity,internaldate)
           SELECT stable_id || '-tie',account_id,mailbox_id,uid,101,internaldate
           FROM messages WHERE mailbox_id=?1",
        )
        .bind(&mailbox_id)
        .execute(s.backend())
        .await
        .unwrap();
        let listed = s.list_message_ids(&mailbox_id, 100, 0).await.unwrap();
        assert_eq!(listed.len(), 10);

        for (i, id) in listed.iter().enumerate() {
            let (position, stats) = crate::pool_telemetry::measure_queries(
                s.message_position_in_mailbox(&mailbox_id, id),
            )
            .await;
            assert_eq!(stats.read.calls, 1);
            assert_eq!(
                position.unwrap(),
                Some(i as u64),
                "position of {id} must match its index including undated rows and ties"
            );
            // The paired property a client actually uses: paging from the
            // reported position starts at the anchor.
            assert_eq!(
                s.list_message_ids(&mailbox_id, 1, i as i64)
                    .await
                    .unwrap()
                    .first(),
                Some(id)
            );
        }

        // Not in this mailbox → no position, which is JMAP's `anchorNotFound`.
        assert_eq!(
            s.message_position_in_mailbox(&mailbox_id, "no-such-id")
                .await
                .unwrap(),
            None
        );
        let (other, _, _) = seed_mixed_dates(s, &account_id, "Archive").await;
        assert_eq!(
            s.message_position_in_mailbox(&other, &listed[0])
                .await
                .unwrap(),
            None,
            "a real id in the wrong mailbox is not found, not position 0"
        );
    }

    #[tokio::test]
    async fn sqlite_undated_mail_sorts_last_and_anchors_agree() {
        assert_undated_mail_sorts_last(&store().await).await;
        assert_anchor_position_matches_the_listing(&store().await).await;
    }

    /// 26.20 t22-e2, the half that could not be proved on SQLite. Postgres is the
    /// backend whose default this changes, and its `COUNT(*)` predicate is the
    /// one that has to agree with a `NULLS LAST` index rather than with SQLite's
    /// natural order.
    #[tokio::test]
    async fn postgres_undated_mail_sorts_last_and_anchors_agree() {
        let Some(s) = live_pg("NULLS LAST ordering + anchor position").await else {
            return;
        };
        assert_undated_mail_sorts_last(&s).await;
        assert_anchor_position_matches_the_listing(&s).await;
    }

    /// Open the live-Postgres store for the env-gated legs, or explain why they
    /// are not running. `DATABASE_URL_PG` / `MW_TEST_PG`, the same convention as
    /// `tests/backend_parity.rs`.
    async fn live_pg(what: &str) -> Option<Store> {
        let Some(dsn) = std::env::var("DATABASE_URL_PG")
            .ok()
            .or_else(|| std::env::var("MW_TEST_PG").ok())
            .filter(|s| !s.trim().is_empty())
        else {
            eprintln!(
                "[mw-store] t22-e1 {what}: Postgres path SKIPPED (set DATABASE_URL_PG or \
                 MW_TEST_PG to a live postgres:16 to run it). The SQLite path still asserted."
            );
            return None;
        };
        Some(
            Store::open_postgres(&dsn, ServerKey::generate())
                .await
                .expect("DATABASE_URL_PG is set but Postgres is not reachable"),
        )
    }

    /// 26.20 t22-e1. The batch getters and the unread counter, on the backend
    /// whose SQL differs.
    ///
    /// Four things here exist only on this path and are untested by every SQLite
    /// assertion above: the `?1::json` cast plus `json_array_elements_text` that
    /// expands the id list, the `UPDATE … FROM json_array_elements` join behind
    /// `set_flags_batch`, `DELETE … RETURNING` as Postgres implements it, and the
    /// `unread` column arriving as `BIGINT` rather than `INTEGER`.
    #[tokio::test]
    async fn postgres_batch_getters_and_unread_counter() {
        let Some(s) = live_pg("batch getters + unread counter").await else {
            return;
        };
        assert_batch_getters_match_the_loop(&s).await;
        assert_unread_invariant(&s).await;
        assert_batch_flag_write(&s).await;
    }

    /// 26.20 t22-e1, per-backend half 1 of 2 (V10). An index that exists but is
    /// not chosen is worth nothing, so this asserts the **plan**, and it asserts
    /// it at a **deep offset** — page 1 was already fast before 0023, and an
    /// assertion written at `OFFSET 0` proves nothing on either backend.
    ///
    /// The negative control is the load-bearing half: the same query with 0023
    /// dropped must get the bad plan back. Without it, this test passes on a
    /// planner that ignores the index entirely.
    #[tokio::test]
    async fn sqlite_page_query_uses_the_covering_index_and_sorts_nothing() {
        // Each leg gets its OWN database, and the control drops 0023's index
        // before any statement runs against it. Dropping the index mid-store and
        // re-explaining does not work: the plan text comes from bytecode built at
        // prepare time, and sqlx's per-connection statement cache hands the same
        // compiled statement back, so the control silently re-reads the plan it
        // was supposed to disprove.
        async fn plan(drop_0023: bool) -> String {
            let s = store().await;
            if drop_0023 {
                q("DROP INDEX idx_messages_mailbox_page")
                    .execute(s.backend())
                    .await
                    .unwrap();
            }
            let account_id = seed_account(&s).await;
            let mailbox_id = seed_mailbox(&s, &account_id, "INBOX", 100).await;
            // SQLite's planner chooses from the schema and the query shape, not
            // from table statistics (no ANALYZE has run), so 40 rows exercise the
            // same decision 20 000 would.
            for uid in 1..=40u32 {
                let date = format!("2026-07-01T00:{uid:02}:00Z");
                let m = msg(&account_id, &mailbox_id, uid, 100, "<p@x>", &date);
                s.upsert_message(&m).await.unwrap();
            }
            // The `NULLS LAST` is load-bearing in this string: it must be the
            // statement `list_message_ids` issues, or the plan asserted below is
            // a plan for code that no longer exists. On SQLite the clause is
            // free (0025's SQLite half is an explained no-op) and this assertion
            // is what proves it — the covering index still answers the page with
            // nothing left to sort.
            let rows = q("EXPLAIN QUERY PLAN
                 SELECT stable_id FROM messages WHERE mailbox_id = ?1
                 ORDER BY internaldate DESC NULLS LAST, uid DESC, stable_id
                 LIMIT 5 OFFSET 30")
            .bind(&mailbox_id)
            .fetch_all(s.backend())
            .await
            .unwrap();
            rows.iter()
                .map(|r| r.get_string("detail"))
                .collect::<Vec<_>>()
                .join(" | ")
        }

        let with_index = plan(false).await;
        assert!(
            with_index.contains("idx_messages_mailbox_page"),
            "0023's index must be the one chosen; plan was: {with_index}"
        );
        assert!(
            with_index.contains("COVERING INDEX"),
            "the page query selects only indexed columns, so it must not touch \
             the table; plan was: {with_index}"
        );
        assert!(
            !with_index.contains("TEMP B-TREE"),
            "the index carries both sort terms in the queried direction, so there \
             is nothing left to sort; plan was: {with_index}"
        );

        // Negative control: without 0023 the sort comes back.
        let without_index = plan(true).await;
        assert!(
            without_index.contains("TEMP B-TREE"),
            "with 0023 dropped the planner must fall back to sorting — if it does \
             not, this test proves nothing about the index. Plan was: \
             {without_index}"
        );
    }

    /// 26.20 t22-e1, per-backend half 2 of 2 (V10). The Postgres half had to be
    /// written differently from the plan's original phrasing twice over.
    ///
    /// First, the offset: at `OFFSET 0` Postgres already answers a real `LIMIT`
    /// in 0.405 ms from the **0002** index, so "the plan gains a sort when 0023
    /// is dropped" is not even true there. At a deep offset it is.
    ///
    /// Second — and this is not in the plan document — the **corpus**. Three
    /// properties of it decide the plan, and each was found by a run that
    /// disagreed with the previous one:
    ///
    /// * **Selectivity.** Where the target mailbox is 100 % of `messages`, which
    ///   is what a single-folder benchmark builds and what the scale verifier
    ///   measured, Postgres picks Seq Scan + Sort at a deep offset **with or
    ///   without** 0023 — a predicate matching every row cannot be served better
    ///   by an index, and the seq scan wins on cost honestly. Hence the second
    ///   mailbox: the folder under test is 20 % of the table.
    /// * **Id width.** `stable_id` is 64 characters in production, and index
    ///   entries that wide cost enough to flip the planner's arithmetic. Seeding
    ///   short ids makes this test pass for the wrong reason.
    /// * **The visibility map.** An Index Only Scan over a table that has never
    ///   been vacuumed is one heap fetch per row, so `ANALYZE` alone leaves
    ///   Postgres preferring the Seq Scan. Autovacuum is what makes a live
    ///   deployment the vacuumed case; a table bulk-loaded a millisecond ago is
    ///   the artificial one, so this vacuums before measuring.
    ///
    /// Each of those produced a *failing* run of this test against an index that
    /// was doing its job, which is the argument for stating them here rather
    /// than tuning the assertion until it passed.
    ///
    /// Runs only against a live server (`DATABASE_URL_PG` / `MW_TEST_PG`, the
    /// same convention as `tests/backend_parity.rs`); prints why it did not run
    /// otherwise, rather than passing silently.
    #[tokio::test]
    async fn postgres_deep_offset_page_uses_the_covering_index() {
        let Some(s) = live_pg("deep-offset plan").await else {
            return;
        };
        let account_id = seed_account(&s).await;
        let mailbox_id = seed_mailbox(&s, &account_id, "INBOX", 100).await;
        let other_id = seed_mailbox(&s, &account_id, "Archive", 100).await;

        // 20 000 rows in the folder under test and 80 000 in a neighbour, each in
        // ONE statement, with ids the width the store really mints (the account
        // id is itself a 64-character token, so `id || n` is production-shaped
        // and unique across concurrent runs).
        //
        // The seed runs with `session_replication_role = replica` (SET LOCAL, this
        // transaction only), which skips the row-level triggers on `messages`.
        // With them, the mail-data trigger's per-row upsert of the account's one
        // `mail_data_accounts` / `mail_data_outbox` row makes a 100 000-row
        // statement quadratic (measured: 2 000 rows 1.2 s, 8 000 rows 11.4 s;
        // this seed took 11-30+ minutes). Nothing asserted below reads what the
        // triggers write: the plans are of `messages` and its index only. The
        // rows are removed the same way before the account is deleted.
        let crate::backend::Backend::Postgres(pool) = s.backend() else {
            unreachable!("opened via open_postgres")
        };
        async fn without_row_triggers(pool: &sqlx::PgPool, statements: &[(&str, &[&str])]) {
            use sqlx::Executor as _;
            let mut tx = pool.begin().await.unwrap();
            tx.execute("SET LOCAL session_replication_role = replica")
                .await
                .expect(
                    "the deep-offset seed needs a role allowed to set session_replication_role",
                );
            for (sql, args) in statements {
                let mut query = sqlx::query(sql);
                for arg in *args {
                    query = query.bind(*arg);
                }
                query.execute(&mut *tx).await.expect("seed statement");
            }
            tx.commit().await.unwrap();
        }
        without_row_triggers(
            pool,
            &[
                (
                    "INSERT INTO messages
                        (stable_id, account_id, mailbox_id, uid, uidvalidity, internaldate, size, flags_json)
                     SELECT $1 || n::text, $2, $3, n, 100, to_char(n, 'FM00000000'), 0, '[]'
                     FROM generate_series(1, 20000) AS n",
                    &[account_id.as_str(), account_id.as_str(), mailbox_id.as_str()],
                ),
                (
                    "INSERT INTO messages
                        (stable_id, account_id, mailbox_id, uid, uidvalidity, internaldate, size, flags_json)
                     SELECT 'other-' || $1 || n::text, $2, $3, n, 100, to_char(n, 'FM00000000'), 0, '[]'
                     FROM generate_series(1, 80000) AS n",
                    &[account_id.as_str(), account_id.as_str(), other_id.as_str()],
                ),
            ],
        )
        .await;
        // VACUUM builds the visibility map an Index Only Scan needs, and cannot
        // run through the extended protocol (it would be inside an implicit
        // transaction), so it goes out on the simple-query path — the same
        // reasoning as `Store::reclaim_note_metadata_residue`.
        {
            use sqlx::Executor as _;
            pool.execute("VACUUM ANALYZE messages").await.unwrap();
        }

        async fn plan(s: &Store, mailbox_id: &str) -> String {
            // `NULLS LAST` here is not decoration — it is the statement
            // `list_message_ids` issues since 26.20 t22-e2, and it is the reason
            // 0025 redefines the index. EXPLAIN the old `ORDER BY` and this test
            // passes against an index the running code cannot use.
            let rows = q("EXPLAIN (ANALYZE, BUFFERS)
                 SELECT stable_id FROM messages WHERE mailbox_id = ?1
                 ORDER BY internaldate DESC NULLS LAST, uid DESC, stable_id
                 LIMIT 50 OFFSET 19950")
            .bind(mailbox_id)
            .fetch_all(s.backend())
            .await
            .unwrap();
            rows.iter()
                .map(|r| r.get_string_idx(0))
                .collect::<Vec<_>>()
                .join("\n")
        }

        // Collect both plans BEFORE asserting: a failed assertion must not leave
        // a shared database without the index.
        let with_index = plan(&s, &mailbox_id).await;
        q("DROP INDEX idx_messages_mailbox_page")
            .execute(s.backend())
            .await
            .unwrap();
        q("ANALYZE messages").execute(s.backend()).await.unwrap();
        let without_index = plan(&s, &mailbox_id).await;
        // Restore 0025's definition, not 0023's. Recreating the `NULLS FIRST`
        // form here would leave the shared database with an index the running
        // code silently sorts around — the exact half-shipped state this test
        // exists to catch, installed by the test itself.
        q("CREATE INDEX IF NOT EXISTS idx_messages_mailbox_page
             ON messages (mailbox_id, internaldate DESC NULLS LAST, uid DESC, stable_id)")
        .execute(s.backend())
        .await
        .unwrap();
        // The seeded rows go the way they came (the per-row delete trigger has
        // the same quadratic cost); the account cascade then takes the rest.
        without_row_triggers(
            pool,
            &[(
                "DELETE FROM messages WHERE account_id = $1",
                &[account_id.as_str()],
            )],
        )
        .await;
        q("DELETE FROM accounts WHERE id = ?1")
            .bind(&account_id)
            .execute(s.backend())
            .await
            .unwrap();

        assert!(
            with_index.contains("idx_messages_mailbox_page"),
            "0023's index must be the one chosen at a deep offset; plan was:\n{with_index}"
        );
        assert!(
            !with_index.contains("Seq Scan"),
            "a deep-offset page must not fall back to a sequential scan; plan was:\n{with_index}"
        );
        assert!(
            !with_index.contains("Sort Method"),
            "the index carries both sort terms in the queried direction, so a \
             deep-offset page must not sort at all; plan was:\n{with_index}"
        );
        assert!(
            without_index.contains("Seq Scan") && without_index.contains("Sort Method"),
            "negative control: with 0023 dropped the deep-offset page must go back \
             to scanning and sorting — if it does not, this test proves nothing \
             about the index. Plan was:\n{without_index}"
        );
    }

    #[tokio::test]
    async fn cached_message_usage_includes_all_owned_folders_and_no_other_account() {
        async fn check(s: &Store) {
            let account = seed_account(s).await;
            let foreign = seed_account(s).await;
            let inbox = seed_mailbox(s, &account, "Inbox", 100).await;
            let archive = seed_mailbox(s, &account, "Archive", 100).await;
            let other = seed_mailbox(s, &foreign, "Inbox", 100).await;
            assert_eq!(s.cached_message_usage(&account).await.unwrap(), (0, 0));
            for (uid, owner, folder, size) in [
                (1, &account, &inbox, 3_000_000_000),
                (2, &account, &archive, 2_000_000_000),
                (3, &foreign, &other, 27),
                (4, &account, &inbox, 0),
            ] {
                let mut row = msg(owner, folder, uid, 100, "<quota@test>", "2025-01-02");
                row.size = size;
                s.upsert_message(&row).await.unwrap();
            }
            assert_eq!(
                s.cached_message_usage(&account).await.unwrap(),
                (5_000_000_000, 3)
            );
            assert_eq!(s.cached_message_usage(&foreign).await.unwrap(), (27, 1));
        }
        check(&store().await).await;
        if let Some(pg) = live_pg("cached quota usage").await {
            check(&pg).await;
        }
    }

    #[tokio::test]
    async fn thread_email_ids_filter_by_account_and_order_across_folders() {
        async fn check(s: &Store) {
            let account = seed_account(s).await;
            let foreign = seed_account(s).await;
            let inbox = seed_mailbox(s, &account, "Inbox", 100).await;
            let archive = seed_mailbox(s, &account, "Archive", 100).await;
            let other = seed_mailbox(s, &foreign, "Inbox", 100).await;
            let mut ids = Vec::new();
            for (uid, owner, folder, thread, date) in [
                (1, &account, &inbox, Some("same"), Some("2025-01-02")),
                (2, &account, &archive, Some("same"), Some("2025-01-02")),
                (3, &account, &archive, Some("same"), None),
                (4, &account, &archive, Some("second"), Some("2025-01-01")),
                (5, &foreign, &other, Some("same"), Some("2025-01-01")),
                (6, &account, &inbox, None, None),
            ] {
                let mid = format!("<{uid}@test>");
                let mut row = msg(owner, folder, uid, 100, &mid, "");
                row.thread_id = thread;
                row.internaldate = date;
                ids.push(s.upsert_message(&row).await.unwrap());
            }
            ids[..2].sort();
            let expected = vec![ids[2].clone(), ids[0].clone(), ids[1].clone()];
            let single = s
                .thread_email_ids(&account, Some(&["same".into()]))
                .await
                .unwrap();
            assert_eq!(single, BTreeMap::from([("same".into(), expected)]));
            let all = s.thread_email_ids(&account, None).await.unwrap();
            assert_eq!(all.len(), 2);
            assert_eq!(all["same"], single["same"]);
            assert_eq!(all["second"], [ids[3].clone()]);
            let wanted = ["second", "same", "unknown", "second"].map(String::from);
            assert_eq!(
                s.thread_email_ids(&account, Some(&wanted)).await.unwrap(),
                all
            );
            assert!(
                s.thread_email_ids(&account, Some(&[]))
                    .await
                    .unwrap()
                    .is_empty()
            );
        }
        check(&store().await).await;
        if let Some(pg) = live_pg("thread membership").await {
            check(&pg).await;
        }
    }

    #[tokio::test]
    async fn flags_thread_and_delete() {
        let s = store().await;
        let account_id = seed_account(&s).await;
        let mailbox_id = seed_mailbox(&s, &account_id, "INBOX", 100).await;
        let id = s
            .upsert_message(&msg(
                &account_id,
                &mailbox_id,
                7,
                100,
                "<f@x>",
                "2026-07-01T10:00:00Z",
            ))
            .await
            .unwrap();

        s.set_flags(&id, r#"["Seen","Flagged"]"#).await.unwrap();
        assert_eq!(
            s.get_message(&id).await.unwrap().flags_json,
            r#"["Seen","Flagged"]"#
        );
        assert!(matches!(
            s.set_flags("nope", "[]").await,
            Err(StoreError::NotFound)
        ));

        let thread_id = s.assign_thread(&account_id, "<f@x>").await.unwrap();
        s.set_thread(&id, &thread_id).await.unwrap();
        assert_eq!(
            s.get_message(&id).await.unwrap().thread_id.as_deref(),
            Some(thread_id.as_str())
        );

        s.delete_message(&id).await.unwrap();
        assert!(matches!(
            s.get_message(&id).await,
            Err(StoreError::NotFound)
        ));
    }

    /// S3 (26.19): an expunged message must not leave its content-derived embedding
    /// behind. **Fails against the pre-fix code**, on the first assertion:
    /// `delete_message_embedding` had no production caller at all, so the vector
    /// survived the message indefinitely — until an operator happened to run the
    /// account-wide escape hatch.
    #[tokio::test]
    async fn deleting_a_message_drops_its_embedding() {
        let s = store().await;
        let account_id = seed_account(&s).await;
        let mailbox_id = seed_mailbox(&s, &account_id, "INBOX", 100).await;

        let doomed = s
            .upsert_message(&msg(
                &account_id,
                &mailbox_id,
                1,
                100,
                "<a@x>",
                "2026-07-01T10:00:00Z",
            ))
            .await
            .unwrap();
        let kept = s
            .upsert_message(&msg(
                &account_id,
                &mailbox_id,
                2,
                100,
                "<b@x>",
                "2026-07-01T11:00:00Z",
            ))
            .await
            .unwrap();

        s.put_message_embedding(&doomed, &account_id, "m", &[0.5, 0.25])
            .await
            .unwrap();
        s.put_message_embedding(&kept, &account_id, "m", &[0.25, 0.5])
            .await
            .unwrap();
        assert_eq!(s.count_message_embeddings(&account_id).await.unwrap(), 2);

        s.delete_message(&doomed).await.unwrap();

        assert!(
            s.get_message_embedding(&doomed).await.unwrap().is_none(),
            "an expunged message's embedding must not outlive it — a vector is a \
             partially invertible projection of the message text"
        );
        // Control: ONLY the expunged message's vector went. A blanket wipe would
        // satisfy the assertion above while silently destroying the rest of the
        // account's cache.
        assert!(
            s.get_message_embedding(&kept).await.unwrap().is_some(),
            "another message's embedding is untouched"
        );
        assert_eq!(s.count_message_embeddings(&account_id).await.unwrap(), 1);

        // Deleting a message that never had an embedding is still a no-op, not an
        // error: most deployments never configure Assist at all.
        s.delete_message(&kept).await.unwrap();
        assert_eq!(s.count_message_embeddings(&account_id).await.unwrap(), 0);
    }

    #[tokio::test]
    async fn identical_bodies_are_reused_without_reencrypting_and_remain_account_private() {
        let s = store().await;
        let first = seed_account(&s).await;
        let second = seed_account(&s).await;
        let body = b"From: sender@example.test\r\n\r\nUnchanged message";
        let id = s.put_body(&first, body).await.unwrap();
        let ciphertext = q("SELECT sealed_bytes FROM bodies WHERE blob_ref=?1")
            .bind(&id)
            .fetch_one(s.backend())
            .await
            .unwrap()
            .get_blob("sealed_bytes");
        for _ in 0..20 {
            assert_eq!(s.put_body(&first, body).await.unwrap(), id);
        }
        assert_eq!(
            q("SELECT sealed_bytes FROM bodies WHERE blob_ref=?1")
                .bind(&id)
                .fetch_one(s.backend())
                .await
                .unwrap()
                .get_blob("sealed_bytes"),
            ciphertext
        );
        assert_ne!(s.put_body(&second, body).await.unwrap(), id);
        assert_ne!(s.put_body(&first, b"Changed message").await.unwrap(), id);
        assert_eq!(
            q("SELECT COUNT(*) FROM bodies")
                .fetch_scalar_i64(s.backend())
                .await
                .unwrap(),
            3
        );
        assert_eq!(s.get_body(&id).await.unwrap().unwrap(), body);
    }

    #[tokio::test]
    async fn concurrent_ingestion_cannot_duplicate_an_identical_body() {
        let s = store().await;
        let account = seed_account(&s).await;
        let mut tasks = tokio::task::JoinSet::new();
        for _ in 0..8 {
            let s = s.clone();
            let account = account.clone();
            tasks.spawn(async move { s.put_body(&account, b"Concurrent body").await.unwrap() });
        }
        let mut ids = std::collections::BTreeSet::new();
        while let Some(result) = tasks.join_next().await {
            ids.insert(result.unwrap());
        }
        assert_eq!(ids.len(), 1);
        assert_eq!(
            q("SELECT COUNT(*) FROM bodies")
                .fetch_scalar_i64(s.backend())
                .await
                .unwrap(),
            1
        );
    }

    #[tokio::test]
    async fn bodies_and_envelope_are_sealed_at_rest() {
        let s = store().await;
        let account_id = seed_account(&s).await;
        let mailbox_id = seed_mailbox(&s, &account_id, "INBOX", 100).await;

        let blob_ref = s
            .put_body(&account_id, b"From: a\r\n\r\nsecret-body")
            .await
            .unwrap();
        assert_eq!(
            s.get_body(&blob_ref).await.unwrap().unwrap(),
            b"From: a\r\n\r\nsecret-body"
        );
        assert!(s.get_body("missing").await.unwrap().is_none());

        // Raw blob is ciphertext, not the plaintext body.
        let raw = q("SELECT sealed_bytes FROM bodies WHERE blob_ref = ?1")
            .bind(&blob_ref)
            .fetch_one(s.backend())
            .await
            .unwrap()
            .get_blob("sealed_bytes");
        assert!(!raw.windows(11).any(|w| w == b"secret-body"));

        let mut m = msg(
            &account_id,
            &mailbox_id,
            3,
            100,
            "<e@x>",
            "2026-07-01T10:00:00Z",
        );
        let env = br#"{"subject":"private-subject"}"#;
        m.envelope = Some(env);
        m.blob_ref = Some(&blob_ref);
        let id = s.upsert_message(&m).await.unwrap();

        assert_eq!(s.get_envelope(&id).await.unwrap().unwrap(), env);
        assert_eq!(
            s.get_message(&id).await.unwrap().blob_ref.as_deref(),
            Some(blob_ref.as_str())
        );

        let sealed_env = q("SELECT envelope_json FROM messages WHERE stable_id = ?1")
            .bind(&id)
            .fetch_one(s.backend())
            .await
            .unwrap()
            .get_opt_blob("envelope_json");
        assert!(
            !sealed_env
                .unwrap()
                .windows(15)
                .any(|w| w == b"private-subject")
        );
    }

    #[tokio::test]
    async fn threads_assign_is_idempotent() {
        let s = store().await;
        let account_id = seed_account(&s).await;
        let t1 = s.assign_thread(&account_id, "<root@x>").await.unwrap();
        let t2 = s.assign_thread(&account_id, "<root@x>").await.unwrap();
        assert_eq!(t1, t2);
        assert_eq!(
            s.thread_for_root(&account_id, "<root@x>").await.unwrap(),
            Some(t1)
        );
        assert_eq!(
            s.thread_for_root(&account_id, "<other@x>").await.unwrap(),
            None
        );
    }

    #[tokio::test]
    async fn pop3_uidl_set_tracking() {
        let s = store().await;
        let account_id = s
            .create_account(
                &NewAccount {
                    kind: AccountKind::Pop3,
                    host: "pop.example.org",
                    port: 995,
                    tls: "implicit",
                    username: "pop-user",
                    sync_policy_json: "{}",
                },
                &creds(),
            )
            .await
            .unwrap();

        s.record_uidl(&account_id, "UID-A", "stable-a")
            .await
            .unwrap();
        s.record_uidl(&account_id, "UID-B", "stable-b")
            .await
            .unwrap();
        // Re-record updates the mapping without duplicating.
        s.record_uidl(&account_id, "UID-A", "stable-a")
            .await
            .unwrap();

        let seen = s.seen_uidls(&account_id).await.unwrap();
        assert_eq!(seen.len(), 2);
        assert!(seen.contains("UID-A") && seen.contains("UID-B"));
        assert_eq!(
            s.stable_id_for_uidl(&account_id, "UID-B")
                .await
                .unwrap()
                .as_deref(),
            Some("stable-b")
        );
        assert_eq!(
            s.stable_id_for_uidl(&account_id, "UID-Z").await.unwrap(),
            None
        );

        // Forgetting one leaves the other.
        s.forget_uidl(&account_id, "UID-A").await.unwrap();
        let seen = s.seen_uidls(&account_id).await.unwrap();
        assert_eq!(seen.into_iter().collect::<Vec<_>>(), vec!["UID-B"]);
        assert_eq!(
            s.stable_id_for_uidl(&account_id, "UID-A").await.unwrap(),
            None
        );
    }

    #[tokio::test]
    async fn sync_cursor_round_trip_is_opaque() {
        let s = store().await;
        let account_id = seed_account(&s).await;
        let mailbox_id = seed_mailbox(&s, &account_id, "INBOX", 100).await;

        assert!(
            s.load_cursor(&account_id, &mailbox_id)
                .await
                .unwrap()
                .is_none()
        );
        let cursor = r#"{"kind":"qresync","uidvalidity":100,"highestmodseq":42}"#;
        s.save_cursor(&account_id, &mailbox_id, cursor)
            .await
            .unwrap();
        assert_eq!(
            s.load_cursor(&account_id, &mailbox_id)
                .await
                .unwrap()
                .as_deref(),
            Some(cursor)
        );
        // Overwrite.
        let cursor2 = r#"{"kind":"condstore","uidvalidity":100,"modseq":99}"#;
        s.save_cursor(&account_id, &mailbox_id, cursor2)
            .await
            .unwrap();
        assert_eq!(
            s.load_cursor(&account_id, &mailbox_id)
                .await
                .unwrap()
                .as_deref(),
            Some(cursor2)
        );
    }

    #[tokio::test]
    async fn rename_mailbox_tree_handles_literal_unicode_prefixes_and_flat_names() {
        let s = store().await;
        let owner = seed_account(&s).await;
        let parent = seed_mailbox(&s, &owner, "À_%", 7).await;
        let child = seed_mailbox(&s, &owner, "À_%·東京", 8).await;
        let other = seed_mailbox(&s, &owner, "À12·東京", 9).await;
        let ids = s
            .rename_mailbox_tree(&owner, "À_%", "新", Some('·'))
            .await
            .unwrap();
        assert_eq!(ids, [parent.clone(), child.clone()]);
        assert_eq!(s.get_mailbox(&child).await.unwrap().name, "新·東京");
        assert_eq!(s.get_mailbox(&other).await.unwrap().name, "À12·東京");
        assert_eq!(
            s.rename_mailbox_tree(&owner, "新", "Done", None)
                .await
                .unwrap(),
            [parent]
        );
        assert_eq!(s.get_mailbox(&child).await.unwrap().name, "新·東京");
    }

    /// 26.20 t28-e17: a rename carries the descendants' prefixes and keeps
    /// every id, and leaves a sibling that merely shares the prefix alone.
    #[tokio::test]
    async fn rename_mailbox_tree_renames_children_and_keeps_ids() {
        let s = store().await;
        let account_id = seed_account(&s).await;
        let work = seed_mailbox(&s, &account_id, "Work", 7).await;
        let child = seed_mailbox(&s, &account_id, "Work.Q3", 8).await;
        let grandchild = seed_mailbox(&s, &account_id, "Work.Q3.Done", 9).await;
        let lookalike = seed_mailbox(&s, &account_id, "Workshop", 10).await;
        let message = s
            .upsert_message(&msg(
                &account_id,
                &child,
                1,
                8,
                "m@x",
                "2026-07-01T09:00:00Z",
            ))
            .await
            .unwrap();

        let renamed = s
            .rename_mailbox_tree(&account_id, "Work", "Jobs", Some('.'))
            .await
            .unwrap();
        assert_eq!(renamed.first(), Some(&work), "the mailbox itself first");
        assert_eq!(renamed.len(), 3, "{renamed:?}");

        let name = |id: String| {
            let s = &s;
            async move { s.get_mailbox(&id).await.unwrap().name }
        };
        assert_eq!(name(work).await, "Jobs");
        assert_eq!(name(child.clone()).await, "Jobs.Q3");
        assert_eq!(name(grandchild).await, "Jobs.Q3.Done");
        assert_eq!(name(lookalike).await, "Workshop");
        assert_eq!(s.get_message(&message).await.unwrap().mailbox_id, child);
    }

    /// 26.20 t28-e17: dropping a mailbox removes its row, its messages and its
    /// cursor, and un-parents (does not delete) a child row.
    #[tokio::test]
    async fn delete_mailbox_drops_row_messages_and_cursor() {
        let s = store().await;
        let account_id = seed_account(&s).await;
        let doomed = seed_mailbox(&s, &account_id, "Old", 7).await;
        let kept = seed_mailbox(&s, &account_id, "INBOX", 8).await;
        let message = s
            .upsert_message(&msg(
                &account_id,
                &doomed,
                1,
                7,
                "m@x",
                "2026-07-01T09:00:00Z",
            ))
            .await
            .unwrap();
        s.save_cursor(&account_id, &doomed, "{}").await.unwrap();
        // Precondition: everything is there.
        assert!(s.get_message(&message).await.is_ok());
        assert!(s.load_cursor(&account_id, &doomed).await.unwrap().is_some());

        s.delete_mailbox(&doomed).await.unwrap();
        assert!(matches!(
            s.get_mailbox(&doomed).await,
            Err(StoreError::NotFound)
        ));
        assert!(s.get_message(&message).await.is_err());
        assert!(s.load_cursor(&account_id, &doomed).await.unwrap().is_none());
        assert!(s.get_mailbox(&kept).await.is_ok());
        // A second delete is a no-op.
        s.delete_mailbox(&doomed).await.unwrap();
    }
}
