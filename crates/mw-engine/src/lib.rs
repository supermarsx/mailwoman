#![forbid(unsafe_code)]
//! `mw-engine` — the orchestrator that drives account backends
//! (`mw-imap`, `mw-pop3`, …) and presents the JMAP surface `apps/web`
//! already consumes (plan §0, SPEC §6.5).
//!
//! In V1 this crate owns the sync engine, the UID↔stable-id map, and
//! engine-side JWZ threading. The scaffolder (e0) authors only the frozen
//! [`backend`] seam; the orchestration itself is filled in by e6.

mod attachment_metadata;
mod gmail_search;
mod header_metadata;
mod header_projection;
mod index_publication;
mod mail_data_publication;
mod mail_projection_proof;
mod query_plan;
mod request_scope;
mod unread_count_shortcut;
pub use index_publication::{
    AccountIndexErasure, IndexPublicationReceipt, JournalStartup, PublicationAck,
    PublicationOptions, PublicationStatus,
};
pub use mail_data_publication::{
    PreparedMailOptions, PreparedMailStatus, PreparedMetadataBytes, PreparedMetadataCandidate,
};
pub use mw_search::uses_advanced_search;
pub use query_plan::QueryPlanStatus;
pub use unread_count_shortcut::UnreadCountShortcutStatus;
#[cfg(test)]
mod index_publication_tests;
pub use attachment_metadata::encode_message_envelope;
pub mod account;
pub mod acl;
pub mod backend;
pub mod calendar_hint;
pub mod change;
pub mod dispatcher;
pub mod engine;
pub mod focus;
pub mod folder_roles;
mod header_privacy;
pub mod identity;
mod initial_sync;
mod mailbox_status;
mod mentions;
pub use mailbox_status::FolderStatus;
pub mod jmap;
pub mod maintenance;
pub mod mapping;
pub mod meta;
mod mime_search;
pub mod pim;
pub mod query;
pub mod rules;
mod search_fallback;
pub mod search_index;
pub mod search_ram;
/// A8 (26.19): opt-in cosine re-rank of `Email/query` hits. Inert unless a
/// deployment attaches an [`search_semantic::EmbeddingProvider`] AND the request
/// carries `filter.semantic == true`.
pub mod search_semantic;
pub mod security;
pub mod sieve_jmap;
mod sieve_scripts;
pub mod state;
pub mod strip;
pub mod submission;
pub mod sync_health;
pub mod thread;
pub mod v6;
pub mod v7;

pub use account::{AccountPolicy, AccountRuntime, MailSubmitter};
pub use backend::{
    AccountBackend, BackendCaps, ChangeEvent, ChangeSink, EngineError, Flag, MailboxDelta,
    MailboxRole, MessageRef, MoveOutcome, RawMailbox, RawMailboxRef, RawMessage, Result,
    SyncCursor, WatchHandle,
};
pub use engine::{BlobData, Engine};
pub use jmap::session_json;
pub use mw_search::WriterOptions as SearchWriterOptions;

// ── V2 frozen types (§2.1/§2.2) authored by e0; logic filled by e9/e10. ──
pub use change::{ChangeOp, ChangeRecord, ChangeType, Changes, StateChange, StateToken};
pub use identity::Identity;
pub use meta::{EmailMeta, Tag};
pub use query::{Comparator, EmailFilter, SavedSearch, SortProperty};
// ── A8 (26.19): the embedding seam `mw-server` injects at mount. ──
pub use search_semantic::{EmbeddingProvider, RerankReport};
pub use submission::{EmailSubmission, UndoStatus};

// ── V3 frozen PIM types (§2.1) authored by e0; logic filled by e8. ──
pub use pim::types::{
    AddressBook, Alert, Anniversary, Calendar, CalendarEvent, CalendarShare, ContactCard,
    ContactEmail, ContactGroup, ContactName, ContactValue, EventLocation, Note, NoteLink,
    Participant, Task,
};

// ── V4 frozen crypto/security types (§2.1) authored by e0; logic filled by e6.
// Re-exported from `mw-crypto` (single source of truth, plan §1.5) so the engine,
// the mock, and the WASM boundary emit byte-identical shapes. ──
pub use security::types::{
    AttachmentRisk, AuthVerdict, CryptoKey, DlpRule, DlpVerdict, MailRule, ReceivedHop,
    SecurityVerdict, SignatureVerdict,
};

// ── V6 additive wiring (§3 e10): cache-aside + zero-access opacity + audit feed.
// Inert until e11 attaches a Cache / posture source / audit feed. The mw-cache
// types are re-exported so the mount site + engine share one contract. ──
pub use v6::{
    AccountPosture, AccountPostureSource, AuditEvent, AuditFeed, Cache, CacheClass,
    PlaintextDerived, StandardPosture, V6Hooks,
};

// ── V7 additive wiring (§3 e8): plugin-backed backends, the GAL address-book
// source, the Assist/MCP hook, and the bridge optional-capability preference.
// Inert until e14 (MOUNT) calls `attach_v7`/`register_plugin_backend`, so the
// non-plugin/non-directory + SQLite-default path is byte-unchanged. The
// `mw-directory` GAL types are re-exported so the mount site + engine share one
// contract (single source of truth). ──
pub use v7::{
    AssistHook, BridgeCalendar, BridgeCalendarInfo, BridgeCapabilitySource, BridgeCaps,
    BridgeEventDelta, BridgeEventInfo, BridgeFocusedSync, BridgeReaction, BridgeReactions,
    BridgeRecall, BridgeRoomInfo, BridgeTaskDelta, BridgeTaskInfo, BridgeTasks, BridgeVoteTally,
    BridgeVoting, DirectorySource, FocusedState, GalEntry, RecallOutcome, SpamHook, SpamVerdict,
    V7Hooks,
};
