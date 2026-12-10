//! The **frozen** account-backend seam (plan §2.1, SPEC §6.5).
//!
//! Authored by the scaffolder gate (e0) so every parallel crate — `mw-imap`,
//! `mw-pop3`, `mw-smtp`, `mw-store`, `mw-autoconfig` — compiles against these
//! types from minute one. **Changing anything in this file requires the
//! coordinator to re-broadcast**: the trait and its supporting types are the
//! interchangeability contract between backends and `mw-engine`.
//!
//! Design invariants (plan §1.5/§1.6):
//! - Backends speak only in raw server coordinates ([`MessageRef`],
//!   [`RawMailboxRef`]). They never see the engine's opaque stable ids.
//! - The engine never leaks raw UIDs upward to the JMAP surface.
//! - The backend picks the strongest [`SyncCursor`] its [`BackendCaps`]
//!   support; the engine persists whatever the backend returns.

use std::collections::BTreeSet;
use std::sync::{
    Arc,
    atomic::{AtomicU64, Ordering},
};

use async_trait::async_trait;
use serde::{Deserialize, Serialize};
use tokio::sync::{mpsc, watch};

/// Crate-wide result alias for backend + engine operations.
pub type Result<T> = std::result::Result<T, EngineError>;

#[derive(Debug)]
pub enum DraftAppendError {
    /// The backend can confirm that no copy was created by this request.
    Refused,
    /// The request may have created a copy or its acknowledgement was incomplete.
    Uncertain(EngineError),
}

/// Errors surfaced across the backend seam.
///
/// Kept deliberately coarse at the frozen boundary — concrete backends map
/// their protocol-specific failures onto these variants so `mw-engine` can
/// apply uniform retry/degrade policy (plan §6.1).
#[derive(Debug, thiserror::Error)]
pub enum EngineError {
    /// Malformed or unexpected protocol response from the server.
    #[error("backend protocol error: {0}")]
    Protocol(String),
    /// The upstream no longer recognizes its incremental token. Retry a complete
    /// baseline and reconcile cached membership only after the baseline succeeds.
    #[error("backend sync state expired")]
    SyncReset,
    /// Authentication (LOGIN / SASL) was rejected.
    #[error("authentication failed: {0}")]
    Auth(String),
    /// Transport-level failure (connect/TLS/socket).
    #[error("transport error: {0}")]
    Transport(String),
    /// A local pre-dispatch inspection could not acquire capacity or finish.
    /// SMTP has not been contacted; retry with backoff is safe.
    #[error("message inspection is temporarily busy; nothing was sent")]
    PreDispatchBusy,
    /// Submission content may have been accepted; automatic retry is unsafe.
    #[error("delivery status unknown; check Sent before sending again: {0}")]
    SubmissionUncertain(String),
    /// The requested capability is not advertised by this server.
    #[error("capability not supported: {0}")]
    Unsupported(String),
    /// A referenced mailbox does not exist upstream.
    #[error("mailbox not found: {0}")]
    MailboxNotFound(String),
    /// Persistence failure while reading/writing the local cache.
    #[error("store error: {0}")]
    Store(#[from] mw_store::StoreError),
}

/// The interchangeability seam every account backend implements (plan §2.1).
///
/// `mw-imap` and `mw-pop3` implement this today; future JMAP-passthrough and
/// protocol bridges (V7) implement the same trait. `mw-engine` consumes only
/// the trait, so backends are developed fully in parallel against it.
#[async_trait]
pub trait AccountBackend: Send + Sync {
    /// Start and resume with the backend's opaque sync state.
    fn uses_opaque_sync_cursor(&self) -> bool {
        false
    }

    /// Explicit opt-in for expiring cached MIME with durable remote coordinates.
    /// Local-only, destructive-retrieval and opaque plugin sources default safe.
    fn supports_cached_body_refetch(&self) -> bool {
        false
    }
    /// Probe capabilities & special-use folders; called once per connect.
    async fn capabilities(&self) -> Result<BackendCaps>;

    /// Enumerate mailboxes/folders with role (SPECIAL-USE) + status counts.
    async fn list_mailboxes(&self) -> Result<Vec<RawMailbox>>;

    /// Incremental sync of one mailbox from a persisted cursor; returns changes.
    async fn sync_mailbox(&self, mbox: &RawMailboxRef, cursor: &SyncCursor)
    -> Result<MailboxDelta>;

    /// Explicit user refresh may require a fresh membership/flags baseline.
    /// Providers without a separate baseline operation retain their delta sync.
    async fn reconcile_mailbox(
        &self,
        mbox: &RawMailboxRef,
        cursor: &SyncCursor,
    ) -> Result<MailboxDelta> {
        self.sync_mailbox(mbox, cursor).await
    }

    /// Fetch full raw RFC822 bytes for a set of message refs
    /// (handed to `mw-mime` for parsing inside the render jail).
    async fn fetch_raw(&self, refs: &[MessageRef]) -> Result<Vec<RawMessage>>;

    /// The size in bytes of each message, in `refs` order (`None`: unknown).
    /// Lets the sync size its fetch batches and skip messages above
    /// [`AccountBackend::max_message_bytes`] before downloading them (t63).
    async fn message_sizes(&self, refs: &[MessageRef]) -> Result<Vec<Option<u64>>> {
        Ok(vec![None; refs.len()])
    }

    /// Largest message this backend accepts from its server; a larger one
    /// fails with an error whose text starts with [`MESSAGE_TOO_LARGE`].
    fn max_message_bytes(&self) -> u64 {
        u64::MAX
    }

    /// Flag/keyword changes (server-authoritative per SPEC §15.2).
    async fn store_flags(&self, refs: &[MessageRef], add: &[Flag], remove: &[Flag]) -> Result<()>;

    /// Move messages between mailboxes
    /// (idempotent by stable id; MOVE, or COPY+EXPUNGE fallback).
    async fn move_messages(&self, refs: &[MessageRef], to: &RawMailboxRef) -> Result<MoveOutcome>;

    /// Append a message (e.g. save-to-Sent after SMTP submission).
    async fn append(&self, mbox: &RawMailboxRef, raw: &[u8], flags: &[Flag]) -> Result<MessageRef>;

    /// Import a historical message with its RFC3339 received date. Implementors
    /// must return acknowledged durable coordinates, or refuse before mutation
    /// when that guarantee is unsupported. Never silently discard the date.
    fn supports_dated_import(&self) -> bool {
        false
    }

    /// Append historical mail only when [`Self::supports_dated_import`] is true.
    async fn append_with_date(
        &self,
        mbox: &RawMailboxRef,
        raw: &[u8],
        flags: &[Flag],
        received_at: &str,
    ) -> Result<MessageRef> {
        let _ = (mbox, raw, flags, received_at);
        Err(EngineError::Unsupported("durable dated import".into()))
    }

    async fn append_draft(
        &self,
        mailbox: &RawMailboxRef,
        raw: &[u8],
        flags: &[Flag],
        received_at: &str,
    ) -> std::result::Result<MessageRef, DraftAppendError> {
        self.append_with_date(mailbox, raw, flags, received_at)
            .await
            .map_err(DraftAppendError::Uncertain)
    }

    /// Optional: begin an idle/poll loop feeding a change channel
    /// (IMAP IDLE / POP3 poll). Returns a handle whose drop stops the loop.
    async fn watch(&self, sink: ChangeSink) -> Result<WatchHandle>;

    // ── ACL (RFC 4314) + METADATA (RFC 5464), added 26.13 (t13 plan §6) ──────
    //
    // Additive, model-agnostic transport surface. Backends that do not speak
    // ACL/METADATA inherit the default `EngineError::Unsupported` below and
    // compile unchanged (POP3, plugin/bridge, and any future backend). Only
    // `mw-imap` (t13 E6) overrides them, delegating to the upstream server's
    // ACL/METADATA commands; the engine seam (E7) exposes them on the JMAP
    // method surface. The upstream IMAP server is the real enforcement point —
    // these methods carry the `identifier`+`rights` shape verbatim and do not
    // impose a policy of their own.

    /// GETACL (RFC 4314): list every `identifier`→`rights` grant on `mbox`.
    async fn get_acl(&self, mbox: &RawMailboxRef) -> Result<Vec<AclEntry>> {
        let _ = mbox;
        Err(EngineError::Unsupported("get_acl".into()))
    }

    /// SETACL (RFC 4314): set (replace) `identifier`'s `rights` on `mbox`.
    ///
    /// `rights` is an RFC 4314 rights string (e.g. `"lrswipkxtea"`); the
    /// upstream server is the authority on which bits the caller may grant.
    async fn set_acl(&self, mbox: &RawMailboxRef, identifier: &str, rights: &str) -> Result<()> {
        let _ = (mbox, identifier, rights);
        Err(EngineError::Unsupported("set_acl".into()))
    }

    /// DELETEACL (RFC 4314): remove `identifier`'s entire ACL entry on `mbox`.
    async fn delete_acl(&self, mbox: &RawMailboxRef, identifier: &str) -> Result<()> {
        let _ = (mbox, identifier);
        Err(EngineError::Unsupported("delete_acl".into()))
    }

    /// LISTRIGHTS (RFC 4314): the set of rights `identifier` may be granted on
    /// `mbox` (required + optional rights tokens, server-defined).
    async fn list_rights(&self, mbox: &RawMailboxRef, identifier: &str) -> Result<Vec<String>> {
        let _ = (mbox, identifier);
        Err(EngineError::Unsupported("list_rights".into()))
    }

    /// MYRIGHTS (RFC 4314): the rights string the authenticated user holds on
    /// `mbox`. Drives the web UI's read/write affordance gating (E8).
    async fn my_rights(&self, mbox: &RawMailboxRef) -> Result<String> {
        let _ = mbox;
        Err(EngineError::Unsupported("my_rights".into()))
    }

    /// GETMETADATA (RFC 5464): fetch annotation `entries`. `mbox == None`
    /// targets server-level metadata (the empty mailbox `""`); `Some(_)` targets
    /// a specific mailbox's annotations.
    async fn get_metadata(
        &self,
        mbox: Option<&RawMailboxRef>,
        entries: &[String],
    ) -> Result<Vec<MetadataEntry>> {
        let _ = (mbox, entries);
        Err(EngineError::Unsupported("get_metadata".into()))
    }

    /// SETMETADATA (RFC 5464): set one annotation `entry` to `value`, or remove
    /// it when `value == None` (RFC 5464 NIL). `mbox` scope as in `get_metadata`.
    async fn set_metadata(
        &self,
        mbox: Option<&RawMailboxRef>,
        entry: &str,
        value: Option<&str>,
    ) -> Result<()> {
        let _ = (mbox, entry, value);
        Err(EngineError::Unsupported("set_metadata".into()))
    }

    // ── Folder management and permanent removal, added 26.20 (t28-e17) ───────
    //
    // Additive like the ACL block above: every default is `Unsupported`, so
    // POP3 and plugin/bridge backends compile unchanged and the engine answers
    // `Mailbox/set` on them with `accountNotSupportedByMethod`. Names are full
    // server names (hierarchy delimiter already applied by the caller, which
    // learns it from `hierarchy_delimiter`).

    /// Whether this backend implements the folder verbs below. Sync and cheap:
    /// the engine reads it to build the session's mail account capability, so
    /// a client can hide folder controls on accounts that cannot use them.
    fn manages_mailboxes(&self) -> bool {
        false
    }

    /// The server's hierarchy delimiter (`LIST "" ""`), or `None` for a flat
    /// namespace.
    async fn hierarchy_delimiter(&self) -> Result<Option<char>> {
        Err(EngineError::Unsupported("hierarchy_delimiter".into()))
    }

    /// Hierarchy metadata already observed on this account's connection.
    /// `Some(None)` is an observed flat namespace. Folder mutations still use
    /// the authoritative hierarchy lookup.
    fn cached_hierarchy_delimiter(&self) -> Option<Option<char>> {
        None
    }

    /// How one folder-name segment the user typed is spelt on the server
    /// (t65): IMAP writes it in modified UTF-7 (RFC 3501 §5.1.3) unless the
    /// session has UTF-8 names. The engine stores and compares server
    /// spellings, so a new or renamed folder's name is encoded before the
    /// delimiter joins it to its parent. The default keeps the text as it is.
    fn encode_mailbox_name(&self, name: &str) -> String {
        name.to_string()
    }

    /// The readable form of a server spelling: the inverse of
    /// [`encode_mailbox_name`](Self::encode_mailbox_name), keeping a name that
    /// is not valid in the server's encoding as it is.
    fn decode_mailbox_name(&self, wire: &str) -> String {
        wire.to_string()
    }

    /// The spelling a mailbox the server now names `wire` had before this
    /// session switched to UTF-8 names (t92): IMAP gives the modified UTF-7
    /// form once IMAP4rev2 or UTF8=ACCEPT is enabled, when it differs. The
    /// engine renames a cached row found under it, so the folder keeps its id,
    /// messages and cursor. `None` (the default): names never change spelling.
    fn legacy_mailbox_spelling(&self, wire: &str) -> Option<String> {
        let _ = wire;
        None
    }

    /// CREATE a mailbox with the full server name `name`.
    async fn create_mailbox(&self, name: &str) -> Result<()> {
        let _ = name;
        Err(EngineError::Unsupported("create_mailbox".into()))
    }

    /// RENAME `from` to the full server name `to`. The server moves the
    /// mailbox's children with it (RFC 3501 §6.3.5).
    async fn rename_mailbox(&self, from: &RawMailboxRef, to: &str) -> Result<()> {
        let _ = (from, to);
        Err(EngineError::Unsupported("rename_mailbox".into()))
    }

    /// DELETE a mailbox. The server removes the messages in it.
    async fn delete_mailbox(&self, mbox: &RawMailboxRef) -> Result<()> {
        let _ = mbox;
        Err(EngineError::Unsupported("delete_mailbox".into()))
    }

    /// SUBSCRIBE (`true`) or UNSUBSCRIBE (`false`) a mailbox.
    async fn subscribe(&self, mbox: &RawMailboxRef, subscribed: bool) -> Result<()> {
        let _ = (mbox, subscribed);
        Err(EngineError::Unsupported("subscribe".into()))
    }

    /// The full names of the subscribed mailboxes (`LSUB "" "*"`).
    async fn subscribed_mailboxes(&self) -> Result<Vec<String>> {
        Err(EngineError::Unsupported("subscribed_mailboxes".into()))
    }

    /// Remove messages from the server for good: `\Deleted` + `UID EXPUNGE`.
    ///
    /// Only the named messages may go. A backend that cannot expunge them
    /// without also expunging other messages (IMAP without UIDPLUS, when other
    /// messages in the folder carry `\Deleted`) returns `Unsupported` having
    /// changed nothing, and the engine moves them to Trash instead.
    async fn expunge_messages(&self, refs: &[MessageRef]) -> Result<()> {
        let _ = refs;
        Err(EngineError::Unsupported("expunge_messages".into()))
    }

    // ── Upstream quota, added 26.20 (t39-e7) ─────────────────────────────────
    //
    // Additive like the blocks above. A backend that cannot report quota (POP3,
    // plugin/bridge, IMAP without QUOTA) keeps the `Unsupported` default and
    // `Quota/get` reports only what the administrator configured.

    /// The quota resources that apply to the INBOX (IMAP `GETQUOTAROOT INBOX`,
    /// RFC 9208 / RFC 2087). `Ok(vec![])` means the server supports quota but
    /// sets none for this user.
    async fn quota(&self) -> Result<Vec<QuotaUsage>> {
        Err(EngineError::Unsupported("quota".into()))
    }
}

/// One upstream quota resource (RFC 9208 §5.1). `usage` and `limit` are in the
/// resource's own unit: for `STORAGE` that is 1024 octets, for `MESSAGE` a
/// message count. The engine converts units when it builds JMAP `Quota`
/// objects.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct QuotaUsage {
    /// The quota root name (often `""` or `"User quota"`).
    pub root: String,
    /// The resource name, uppercased (`STORAGE`, `MESSAGE`, `MAILBOX`, …).
    pub resource: String,
    /// Current usage in the resource's unit.
    pub usage: u64,
    /// The limit in the resource's unit.
    pub limit: u64,
}

/// One ACL grant (RFC 4314): an `identifier` (user/group/`anyone`) paired with
/// its rights string. Frozen transport shape shared by the `mw-imap` impl
/// (t13 E6) and the engine seam (E7); serializes directly onto the JMAP surface
/// (no separate JMAP type is required — t13 plan §6 E7).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AclEntry {
    /// RFC 4314 identifier: a username, a group (`-`-prefixed negative rights
    /// included), or a special identifier such as `anyone`.
    pub identifier: String,
    /// RFC 4314 rights string — the subset of `lrswipkxtea` (+ server
    /// extensions) granted to `identifier`.
    pub rights: String,
}

/// One METADATA annotation (RFC 5464): an entry name paired with its value.
/// `value == None` encodes the RFC 5464 NIL (entry absent / removed). Frozen
/// transport shape shared by the `mw-imap` impl (E6) and the engine seam (E7).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MetadataEntry {
    /// RFC 5464 entry name, e.g. `/shared/comment` or `/private/comment`.
    pub entry: String,
    /// Entry value; `None` is the RFC 5464 NIL (no value / removed).
    pub value: Option<String>,
}

/// Feature flags detected from the server so `mw-engine` can degrade (plan §6.1).
///
/// The backend fills these from `CAPABILITY` (IMAP) / `CAPA` (POP3); the engine
/// reads them to choose the strongest [`SyncCursor`] and command variants.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default)]
pub struct BackendCaps {
    /// IMAP4rev2 (RFC 9051) — else fall back to RFC 3501 behaviour.
    pub imap4rev2: bool,
    /// QRESYNC (RFC 7162) — strongest sync ladder rung.
    pub qresync: bool,
    /// CONDSTORE (RFC 7162) — MODSEQ-based delta.
    pub condstore: bool,
    /// UIDPLUS (RFC 4315) — COPYUID/APPENDUID on move/append.
    pub uidplus: bool,
    /// MOVE (RFC 6851) — else COPY + STORE \Deleted + EXPUNGE.
    #[serde(rename = "move")]
    pub r#move: bool,
    /// SPECIAL-USE (RFC 6154) — role attributes on LIST.
    pub special_use: bool,
    /// LIST-STATUS (RFC 5819) — counts folded into LIST.
    pub list_status: bool,
    /// IDLE (RFC 2177) — server-push change notification.
    pub idle: bool,
    /// OBJECTID (RFC 8474) — stable EMAILID/THREADID hints.
    pub objectid: bool,
    /// ESEARCH (RFC 4731) — extended SEARCH return.
    pub esearch: bool,
    /// ENABLE (RFC 5161).
    pub enable: bool,
    /// ID (RFC 2971).
    pub id: bool,
    /// COMPRESS=DEFLATE (RFC 4978) — optional in V1.
    pub compress: bool,
    /// SORT (RFC 5256) — server-side result ordering.
    pub sort: bool,
    /// THREAD=REFERENCES (RFC 5256) — References-based server-side threading.
    pub thread_references: bool,
    /// THREAD=ORDEREDSUBJECT (RFC 5256) — subject-based server-side threading.
    pub thread_orderedsubject: bool,
    /// ACL (RFC 4314) advertised. Detection only — mailbox-rights read/edit UI
    /// is deferred (t12 plan §6); the flag lets callers feature-probe.
    pub acl: bool,
    /// METADATA / METADATA-SERVER (RFC 5464) advertised. Detection only —
    /// annotation read/edit UI is deferred (t12 plan §6).
    pub metadata: bool,
    /// SASL AUTHENTICATE PLAIN.
    pub sasl_plain: bool,
    /// SASL AUTHENTICATE LOGIN.
    pub sasl_login: bool,
    /// SASL AUTHENTICATE XOAUTH2 (Gmail/Outlook).
    pub sasl_xoauth2: bool,
    /// SASL AUTHENTICATE OAUTHBEARER (RFC 7628).
    pub sasl_oauthbearer: bool,
    /// SASL AUTHENTICATE SCRAM-SHA-256 (RFC 7677).
    pub sasl_scram_sha256: bool,
    /// SASL AUTHENTICATE SCRAM-SHA-256-PLUS (RFC 7677, channel-bound).
    pub sasl_scram_sha256_plus: bool,
}

/// Special-use role of a mailbox (RFC 6154), mapped to `mw_jmap::Mailbox.role`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum MailboxRole {
    Inbox,
    Archive,
    Drafts,
    Sent,
    Trash,
    Junk,
    Flagged,
    All,
    /// No special-use role (an ordinary user folder).
    None,
}

/// A backend's own identity for a mailbox — never exposed to the UI.
///
/// The engine maps this to/from an opaque `mw_jmap::Mailbox.id`. For POP3 there
/// is exactly one, `INBOX`, with `uidvalidity == 0`.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct RawMailboxRef {
    /// Server-side mailbox name/path (IMAP hierarchy) or `"INBOX"` for POP3.
    pub name: String,
    /// UIDVALIDITY at resolution time (`0` for POP3, which has none).
    pub uidvalidity: u32,
}

/// A mailbox as enumerated by the backend, with role and status counts.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RawMailbox {
    pub mailbox_ref: RawMailboxRef,
    pub role: MailboxRole,
    /// Parent mailbox name for hierarchy, if any.
    pub parent: Option<String>,
    /// UIDNEXT reported by STATUS/SELECT.
    pub uidnext: u32,
    /// HIGHESTMODSEQ (0 when CONDSTORE is unavailable).
    pub highestmodseq: u64,
    /// Total message count.
    pub total: u32,
    /// Unseen/unread count.
    pub unread: u32,
}

/// A backend-level reference to a single message — never a stable id.
///
/// The engine translates it to/from the opaque `mw_jmap::Email.id`; backends
/// never see stable ids (plan §1.6).
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum MessageRef {
    /// IMAP coordinates: mailbox + UIDVALIDITY + UID.
    Imap {
        mailbox: RawMailboxRef,
        uidvalidity: u32,
        uid: u32,
    },
    /// POP3 coordinate: the UIDL string (RFC 1939 / 2449).
    Pop3 { uidl: String },
    /// Opaque bridge/plugin message ref (V7, R1-residual — parallel to
    /// [`SyncCursor::Plugin`]). A WASM/native bridge backend carries its **native**
    /// message id here losslessly — Microsoft Graph message id, Gmail message id, EWS
    /// `ItemId`(+`ChangeKey`) — instead of smuggling it through one of the IMAP/POP3
    /// coordinates above (e12 previously packed a Gmail id into `Pop3 { uidl }`). The
    /// engine treats `raw` as opaque and round-trips it verbatim through the
    /// `mw-plugin` adapter (WIT `message-ref.raw` passthrough); only the originating
    /// backend interprets it. Additive: `mw-imap`/`mw-pop3` never emit or consume it.
    ///
    /// A `String` (not `Vec<u8>`) is natural for provider ids, and — unlike
    /// `SyncCursor` — `MessageRef` is **externally**-tagged, so a struct variant is not
    /// forced; `{ raw }` mirrors the `SyncCursor::Plugin { opaque }` shape.
    Plugin { raw: String },
}

/// An IMAP system flag or an arbitrary server/JMAP keyword.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum Flag {
    Seen,
    Answered,
    Flagged,
    Deleted,
    Draft,
    Recent,
    /// Any other keyword (`$Forwarded`, `$Junk`, user labels, …).
    Keyword(String),
}

/// Full raw bytes for one message, fetched for MIME parsing in the jail.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RawMessage {
    pub message_ref: MessageRef,
    /// Full RFC822 bytes; parsed by `mw-mime` inside the `mw-render` jail.
    pub raw: Vec<u8>,
    /// Current flags at fetch time.
    pub flags: Vec<Flag>,
    /// INTERNALDATE as RFC3339, when the server supplies it.
    pub internaldate: Option<String>,
}

/// The set of changes an incremental `sync_mailbox` produced.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MailboxDelta {
    /// Newly appeared messages (refs only; bodies fetched via `fetch_raw`).
    pub added: Vec<MessageRef>,
    /// Messages whose flags changed, paired with their new full flag set.
    pub flag_changes: Vec<(MessageRef, Vec<Flag>)>,
    /// Messages that vanished (EXPUNGE / VANISHED / dropped UIDL).
    pub removed: Vec<MessageRef>,
    /// The cursor to persist for the next incremental sync.
    pub next_cursor: SyncCursor,
}

/// Persisted sync position; the backend returns the strongest form it supports
/// and the engine stores it verbatim (plan §1.8).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum SyncCursor {
    /// QRESYNC (RFC 7162): resync via UIDVALIDITY + HIGHESTMODSEQ.
    Qresync {
        uidvalidity: u32,
        highestmodseq: u64,
    },
    /// CONDSTORE (RFC 7162): MODSEQ-based delta.
    Condstore { uidvalidity: u32, modseq: u64 },
    /// Plain UID-window poll: everything at/after `uidnext` is new.
    UidWindow { uidvalidity: u32, uidnext: u32 },
    /// Complete UID membership for servers without QRESYNC. Unlike a UID
    /// window, this survives reconnects and detects expunges as a set difference.
    ImapSnapshot {
        uidvalidity: u32,
        uidnext: u32,
        known_uids: BTreeSet<u32>,
        /// CONDSTORE checkpoint when supported. UID membership still catches
        /// expunges, which CHANGEDSINCE alone cannot report.
        #[serde(default)]
        highestmodseq: Option<u64>,
    },
    /// POP3 UIDL diff: the set of UIDLs already ingested.
    Pop3Uidl { seen: BTreeSet<String> },
    /// Opaque bridge/plugin cursor (plan §3 e8, R1-residual). A WASM/native bridge
    /// backend carries its **native** sync token here losslessly — Graph
    /// `deltaLink`, Gmail `historyId`, EWS `SyncState` — instead of smuggling it
    /// through one of the IMAP/POP3-shaped variants above. The engine persists it
    /// verbatim and never inspects it; only the originating backend interprets
    /// `opaque`. Additive: `mw-imap`/`mw-pop3` never emit or consume it.
    ///
    /// This is a **struct** variant, not a newtype `Plugin(Vec<u8>)`, because the
    /// enum is `#[serde(tag = "kind")]` internally-tagged — serde cannot encode a
    /// newtype variant wrapping a sequence (`Vec<u8>`) into an internally-tagged
    /// form, but a struct field round-trips cleanly through `cursor_to_json`.
    Plugin { opaque: Vec<u8> },
}

/// Result of a `move_messages` call (plan §2.1).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum MoveOutcome {
    /// UIDPLUS present: server reported COPYUID — destination UIDVALIDITY + UIDs
    /// (parallel to the source refs the engine passed in).
    Uidplus { uidvalidity: u32, uids: Vec<u32> },
    /// No UIDPLUS (e.g. some Gmail ops): the engine must re-derive the moved
    /// messages' destination refs by Message-ID.
    RederiveByMessageId,
}

/// Start of the error text a backend returns for a message or response above
/// its size limit (t63). The sync reports such a message and skips it.
pub const MESSAGE_TOO_LARGE: &str = "upstream message exceeds the size limit";

/// A change event emitted by a backend `watch` loop into the engine.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum ChangeEvent {
    /// A mailbox reported activity (IMAP IDLE / POP3 poll); engine should sync.
    MailboxChanged { mailbox: RawMailboxRef },
    /// The upstream connection dropped; engine should reconnect.
    Disconnected,
}

/// The sender half handed to a backend's `watch` loop.
///
/// A backend pushes [`ChangeEvent`]s without blocking on the engine's
/// consumption rate. The engine uses [`ChangeSink::coalescing`] (t63): events
/// arrive from the upstream server (one per IDLE notification) and each costs a
/// resync, so a pending "changed" for a mailbox absorbs further ones for the
/// same mailbox, at most [`MAX_PENDING_MAILBOXES`] distinct mailboxes wait, and
/// a disconnect is one flag. A noisy or hostile server can neither grow memory
/// nor queue more resyncs than there are distinct mailboxes.
/// [`ChangeSink::new`] wraps a plain channel (backend tests).
#[derive(Debug, Clone)]
pub struct ChangeSink {
    inner: SinkInner,
}

#[derive(Debug, Clone)]
enum SinkInner {
    Channel(mpsc::UnboundedSender<ChangeEvent>),
    Coalescing(Arc<SenderGuard>),
}

/// Distinct mailboxes that may wait for a resync at once per watch.
pub const MAX_PENDING_MAILBOXES: usize = 1024;

#[derive(Debug, Default)]
struct ChangeQueue {
    state: std::sync::Mutex<PendingChanges>,
    notify: tokio::sync::Notify,
}

#[derive(Debug, Default)]
struct PendingChanges {
    order: std::collections::VecDeque<RawMailboxRef>,
    names: std::collections::HashSet<String>,
    disconnected: bool,
    senders_gone: bool,
    receiver_gone: bool,
}

/// Dropped when the last clone of a coalescing sink is dropped.
#[derive(Debug)]
struct SenderGuard(Arc<ChangeQueue>);
impl Drop for SenderGuard {
    fn drop(&mut self) {
        if let Ok(mut state) = self.0.state.lock() {
            state.senders_gone = true;
        }
        self.0.notify.notify_one();
    }
}

/// Process counters of the coalescing change queues (diagnostics).
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ChangeQueueStats {
    /// Events queued for a resync.
    pub queued: u64,
    /// Events absorbed by a pending entry for the same mailbox.
    pub coalesced: u64,
    /// Events dropped because MAX_PENDING_MAILBOXES were already waiting
    /// (the periodic catch-up sweep still resyncs).
    pub dropped: u64,
}
static QUEUED: AtomicU64 = AtomicU64::new(0);
static COALESCED: AtomicU64 = AtomicU64::new(0);
static DROPPED: AtomicU64 = AtomicU64::new(0);

/// Process-wide counters of every coalescing change queue.
pub fn change_queue_stats() -> ChangeQueueStats {
    ChangeQueueStats {
        queued: QUEUED.load(Ordering::Relaxed),
        coalesced: COALESCED.load(Ordering::Relaxed),
        dropped: DROPPED.load(Ordering::Relaxed),
    }
}

/// The engine's end of a coalescing sink.
#[derive(Debug)]
pub struct ChangeStream {
    queue: Arc<ChangeQueue>,
}

impl ChangeStream {
    /// The next event: a disconnect first, then pending mailboxes in arrival
    /// order; `None` once every sender is gone and nothing is pending.
    pub async fn recv(&mut self) -> Option<ChangeEvent> {
        loop {
            {
                let mut state = self.queue.state.lock().unwrap_or_else(|p| p.into_inner());
                if std::mem::take(&mut state.disconnected) {
                    return Some(ChangeEvent::Disconnected);
                }
                if let Some(mailbox) = state.order.pop_front() {
                    state.names.remove(&mailbox.name);
                    return Some(ChangeEvent::MailboxChanged { mailbox });
                }
                if state.senders_gone {
                    return None;
                }
            }
            // notify_one stores a permit when nobody waits: no lost wake-up.
            self.queue.notify.notified().await;
        }
    }

    /// Mailboxes waiting now.
    pub fn pending(&self) -> usize {
        self.queue
            .state
            .lock()
            .map(|state| state.order.len())
            .unwrap_or(0)
    }
}

impl Drop for ChangeStream {
    fn drop(&mut self) {
        if let Ok(mut state) = self.queue.state.lock() {
            state.receiver_gone = true;
            state.order.clear();
            state.names.clear();
        }
    }
}

impl ChangeSink {
    /// Wrap a channel sender as a sink (no coalescing; backend tests).
    pub fn new(tx: mpsc::UnboundedSender<ChangeEvent>) -> Self {
        Self {
            inner: SinkInner::Channel(tx),
        }
    }

    /// A coalescing sink and its stream (see the type docs).
    pub fn coalescing() -> (Self, ChangeStream) {
        let queue = Arc::new(ChangeQueue::default());
        (
            Self {
                inner: SinkInner::Coalescing(Arc::new(SenderGuard(queue.clone()))),
            },
            ChangeStream { queue },
        )
    }

    /// Emit a change event; errors only if the engine stopped listening.
    pub fn emit(&self, event: ChangeEvent) -> Result<()> {
        let closed = || EngineError::Transport("change sink closed".into());
        match &self.inner {
            SinkInner::Channel(tx) => tx.send(event).map_err(|_| closed()),
            SinkInner::Coalescing(guard) => {
                let queue = &guard.0;
                {
                    let mut state = queue.state.lock().unwrap_or_else(|p| p.into_inner());
                    if state.receiver_gone {
                        return Err(closed());
                    }
                    match event {
                        ChangeEvent::Disconnected => state.disconnected = true,
                        ChangeEvent::MailboxChanged { mailbox } => {
                            if state.names.contains(&mailbox.name) {
                                COALESCED.fetch_add(1, Ordering::Relaxed);
                                return Ok(());
                            }
                            if state.order.len() >= MAX_PENDING_MAILBOXES {
                                DROPPED.fetch_add(1, Ordering::Relaxed);
                                return Ok(());
                            }
                            QUEUED.fetch_add(1, Ordering::Relaxed);
                            state.names.insert(mailbox.name.clone());
                            state.order.push_back(mailbox);
                        }
                    }
                }
                queue.notify.notify_one();
                Ok(())
            }
        }
    }
}

/// Handle to a running backend `watch` loop.
///
/// Signalling it (or dropping it) tells the loop to terminate — the engine
/// holds this so it can cancel IDLE/poll on logout or reconnect.
#[derive(Debug)]
pub struct WatchHandle {
    stop: watch::Sender<bool>,
    active: Option<std::sync::Arc<std::sync::atomic::AtomicBool>>,
}

impl WatchHandle {
    /// Wrap a stop-signal sender (the backend watches its receiver).
    pub fn new(stop: watch::Sender<bool>) -> Self {
        Self { stop, active: None }
    }

    pub(crate) fn coordinator(
        stop: watch::Sender<bool>,
        active: std::sync::Arc<std::sync::atomic::AtomicBool>,
    ) -> Self {
        Self {
            stop,
            active: Some(active),
        }
    }

    pub(crate) fn active(&self) -> bool {
        self.active
            .as_ref()
            .is_none_or(|active| active.load(std::sync::atomic::Ordering::Acquire))
    }

    /// Signal the backend's watch loop to terminate.
    pub fn stop(&self) {
        let _ = self.stop.send(true);
    }
}

#[cfg(test)]
mod change_queue_tests {
    use super::*;

    fn changed(name: &str) -> ChangeEvent {
        ChangeEvent::MailboxChanged {
            mailbox: RawMailboxRef {
                name: name.into(),
                uidvalidity: 1,
            },
        }
    }

    /// t63 (8): a flood from the upstream server costs at most one pending
    /// resync per distinct mailbox and at most MAX_PENDING_MAILBOXES entries.
    #[tokio::test]
    async fn a_flood_of_change_events_is_coalesced_and_bounded() {
        let (sink, mut stream) = ChangeSink::coalescing();
        let before = change_queue_stats();
        for _ in 0..100_000 {
            sink.emit(changed("INBOX")).unwrap();
        }
        for n in 0..5_000 {
            sink.emit(changed(&format!("hostile-{n}"))).unwrap();
        }
        sink.emit(changed("INBOX")).unwrap();
        assert_eq!(stream.pending(), MAX_PENDING_MAILBOXES);
        let after = change_queue_stats();
        assert!(after.coalesced - before.coalesced >= 100_000 - 1);
        assert!(after.dropped - before.dropped >= 5_000 - (MAX_PENDING_MAILBOXES as u64 - 1));
        // Arrival order, INBOX once.
        assert_eq!(stream.recv().await, Some(changed("INBOX")));
        assert_eq!(stream.recv().await, Some(changed("hostile-0")));
        // Once taken, a mailbox can be queued again.
        sink.emit(changed("INBOX")).unwrap();
        sink.emit(ChangeEvent::Disconnected).unwrap();
        sink.emit(ChangeEvent::Disconnected).unwrap();
        assert_eq!(
            stream.recv().await,
            Some(ChangeEvent::Disconnected),
            "a disconnect goes first"
        );
        let mut rest = 0;
        while stream.pending() > 0 {
            stream.recv().await.unwrap();
            rest += 1;
        }
        assert_eq!(rest, MAX_PENDING_MAILBOXES - 2 + 1);
        drop(sink);
        assert_eq!(stream.recv().await, None, "all senders gone");
    }

    #[tokio::test]
    async fn a_waiting_receiver_is_woken_and_a_dropped_one_closes_the_sink() {
        let (sink, mut stream) = ChangeSink::coalescing();
        let waiter = tokio::spawn(async move { stream.recv().await });
        tokio::task::yield_now().await;
        sink.emit(changed("INBOX")).unwrap();
        assert_eq!(
            tokio::time::timeout(std::time::Duration::from_secs(5), waiter)
                .await
                .unwrap()
                .unwrap(),
            Some(changed("INBOX"))
        );
        assert!(
            sink.emit(changed("INBOX")).is_err(),
            "receiver dropped: the backend stops"
        );
    }
}
