#![forbid(unsafe_code)]
//! `mw-search` — the engine-side full-text index (plan §0.1, §1.1, SPEC §23).
//!
//! Tantivy-backed, written at the single `Engine::ingest` choke point and
//! re-keyed at `store.relocate_message`/`delete_message`. Query operators
//! (`from/to/subject/body/text/has:attachment/filename/before/after/in/
//! is:unread/larger/smaller/tag/pinned`, boolean) parse into a Tantivy query;
//! the searcher returns ordered stable ids. Text terms also support fuzzy
//! (`helo~`, `helo~2` → `FuzzyTermQuery`) and prefix/wildcard (`proj*` →
//! `RegexQuery`) matching (SPEC §10.4). **p95 < 50 ms over 100k** is the
//! timing-harness gate (SPEC §23, `tests/bench.rs`).
//!
//! ## Layering
//! The [`IndexDoc`] DTO is the frozen seam the engine (e9) ingests — a plain
//! struct so this crate stays decoupled from `mw-engine`. [`parse_query`]
//! turns operator text into a [`SearchQuery`]; [`Index::search`] runs it and
//! returns `stableId`s in sort order.

mod mime_metadata;
mod publication;
mod query;
mod sealed_directory;
pub mod timing;
pub use mime_metadata::MimeMetadataQuery;
pub use publication::{PublicationChange, PublicationOwnerClaim, PublicationReceipt};
mod list_projection;
mod projection_observation;
#[cfg(test)]
mod publication_contract_tests;
pub use list_projection::{ListProjection, MAX_LIST_PROJECTION_IDS, RecipientProjection};
/// A8 (26.19): cosine re-rank of an already-retrieved lexical hit list, behind the
/// opt-in `semantic` flag. Pure vector math over `std` — retrieval is untouched, so
/// the default search path is byte-identical to 26.18.
pub mod rerank;

pub use query::{
    Clause, Expr, IdSet, KW_PRIORITY_HIGH, KW_PRIORITY_LOW, Metadata, Sort, SortField, TextField,
    normalize_sender_domain,
};
pub use query::{KW_FOLLOWUP_ACTIVE, KW_FOLLOWUP_COMPLETED};
pub use query::{unavailable_gmail_search, uses_advanced_search};
pub use rerank::{cosine, rerank_by_cosine};

use std::ops::Bound;
use std::path::Path;
use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};

use serde::{Deserialize, Serialize};
use tantivy::collector::{Count, DocSetCollector, TopDocs};
use tantivy::directory::MmapDirectory;
use tantivy::query::{
    AllQuery, BooleanQuery, EmptyQuery, FuzzyTermQuery, Occur, PhraseQuery, Query, RangeQuery,
    RegexQuery, TermQuery,
};
use tantivy::schema::OwnedValue;
use tantivy::schema::document::{DeserializeError, DocumentDeserialize, DocumentDeserializer};
use tantivy::schema::{
    FAST, Field, INDEXED, IndexRecordOption, STORED, STRING, Schema, TEXT, TantivyDocument, Value,
};
use tantivy::{Index as TantivyIndex, IndexReader, IndexWriter, Order, ReloadPolicy, Term};

/// One document to index, derived from a parsed message at `Engine::ingest`.
///
/// This is a plain DTO (not a `mw-jmap`/engine type) so e1 can build the index
/// in parallel without depending on the engine crate (plan §3 e1). The engine
/// fills one of these per message and hands it across the seam.
#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct IndexDoc {
    /// The store's opaque `stable_id` — the index's primary key (plan §1.4).
    pub stable_id: String,
    pub account_id: String,
    pub mailbox_id: String,
    pub from: String,
    /// Parsed mailbox addresses, without display names; full-address glob index.
    #[serde(default)]
    pub from_addresses: Vec<String>,
    #[serde(default)]
    pub address_version: u8,
    #[serde(default)]
    pub to_addresses: Vec<String>,
    #[serde(default)]
    pub cc_addresses: Vec<String>,
    /// Domains extracted from parsed From mailboxes, separately from display text.
    #[serde(default)]
    pub from_domains: Vec<String>,
    pub to: String,
    pub cc: String,
    pub subject: String,
    pub body: String,
    /// `receivedAt` as a Unix timestamp (seconds), for `before:`/`after:`.
    pub date: i64,
    /// Date header, falling back to received time for legacy/undated messages.
    #[serde(default)]
    pub sent_at: Option<i64>,
    #[serde(default)]
    pub from_address: Option<String>,
    pub has_attachment: bool,
    /// JMAP keywords (labels + system flags) — backs `tag:`/`is:unread`.
    pub keywords: Vec<String>,
    pub size: u64,
    /// Attachment filenames — backs `filename:`.
    pub filenames: Vec<String>,
    /// Engine-local pin flag (plan §1.5) — backs `pinned:`.
    pub pinned: bool,
    /// W19 (t16): decoded text of the message's text/* attachments, concatenated.
    /// Indexed into the same `body` field so `body:` and bare full-text search match
    /// attachment content (binary formats like PDF/DOCX are not extracted here).
    /// `#[serde(default)]` so an index doc written before this field still loads.
    #[serde(default)]
    pub attachment_text: String,
    /// t78: the message's calendar content (an invitation, reply, cancellation or
    /// calendar file), read once at ingest. Backs the `hasCalendar` filter, the
    /// Events view and its row hint. `None` for a message with no calendar part.
    /// `#[serde(default)]` so an index doc written before this field still loads.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub calendar: Option<CalendarHint>,
    /// t94: the first header that marks the message as list, bulk or automated
    /// mail (`list-unsubscribe`, `list-id`, `precedence` with `bulk`/`list`/`junk`,
    /// or `auto-submitted` other than `no`), read once at ingest so the Focused
    /// inbox needs no body fetch. `None` when the message carries none of them.
    /// `#[serde(default)]` so an index doc written before this field still loads.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub list_signal: Option<String>,
    /// Internal content witness for metadata-only publication. Legacy documents
    /// have no witness and must be rebuilt from current owned source first.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub source_content_ref: Option<String>,
    /// The bounded publication retained headers but could not read full MIME.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub content_incomplete: bool,
    /// Bounded MIME search terms. An empty value was projected from available
    /// source; a missing field belongs to an index built before this projection.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mime_search: Option<Vec<String>>,
}

const INCOMPLETE_CONTENT_TERM: &str = "$mw:content:partial";

fn importance_rank(doc: &IndexDoc) -> u64 {
    if doc.keywords.iter().any(|key| key == KW_PRIORITY_HIGH) {
        2
    } else if doc.keywords.iter().any(|key| key == KW_PRIORITY_LOW) {
        0
    } else {
        1
    }
}

#[derive(PartialEq, Eq, PartialOrd, Ord)]
enum SortValue {
    Number(i128),
    Text(String),
}

fn sort_value(doc: &IndexDoc, sort: Sort) -> SortValue {
    match sort.field {
        SortField::ReceivedAt => SortValue::Number(doc.date.into()),
        SortField::SentAt => SortValue::Number(doc.sent_at.unwrap_or(doc.date).into()),
        SortField::Importance => SortValue::Number(importance_rank(doc).into()),
        SortField::Size => SortValue::Number(doc.size.into()),
        SortField::From => SortValue::Text(doc.from.to_lowercase()),
        SortField::Subject => SortValue::Text(doc.subject.to_lowercase()),
        SortField::GroupReceived | SortField::GroupSent => {
            use chrono::Datelike;
            let stamp = if sort.field == SortField::GroupSent {
                doc.sent_at.unwrap_or(doc.date)
            } else {
                doc.date
            };
            let day = chrono::DateTime::from_timestamp(stamp, 0)
                .map(|instant| {
                    instant
                        .with_timezone(&sort.time_zone.unwrap_or(chrono_tz::UTC))
                        .date_naive()
                        .num_days_from_ce()
                })
                .unwrap_or(i32::MIN);
            SortValue::Number(day.into())
        }
        SortField::GroupFrom => {
            let first = doc.from.split(',').next().unwrap_or("");
            let fallback = first
                .split_once('<')
                .and_then(|(_, rest)| rest.split_once('>'))
                .map(|(address, _)| address)
                .unwrap_or(first);
            SortValue::Text(
                doc.from_address
                    .as_deref()
                    .unwrap_or(fallback)
                    .trim()
                    .to_lowercase(),
            )
        }
        SortField::GroupSubject => {
            let mut subject = doc.subject.trim();
            while let Some((prefix, rest)) = subject.split_once(':') {
                if !matches!(
                    prefix.trim().to_ascii_lowercase().as_str(),
                    "re" | "fw" | "fwd"
                ) {
                    break;
                }
                subject = rest.trim_start();
            }
            SortValue::Text(subject.trim().to_lowercase())
        }
        SortField::GroupSize => SortValue::Number(match doc.size {
            0..=25599 => 0,
            25600..=102399 => 1,
            102400..=1048575 => 2,
            1048576..=10485759 => 3,
            _ => 4,
        }),
    }
}

/// The calendar summary of one message (t78): what an Events row shows and what
/// the `hasCalendar` / `calendarEndAfter` filters read. Built by the engine from
/// the first calendar part (`mw_ics::read_calendar_message`), never from text
/// that merely mentions an `.ics` file.
#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct CalendarHint {
    /// The iTIP `METHOD`, upper-cased (`REQUEST`, `REPLY`, `CANCEL`, `COUNTER`,
    /// `PUBLISH`, ...); `None` for a plain calendar file.
    pub method: Option<String>,
    /// The first event's `SEQUENCE`; above 0 on a REQUEST means an update.
    #[serde(default)]
    pub sequence: i64,
    /// The first event's `SUMMARY`.
    #[serde(default)]
    pub title: String,
    /// The first event's start, JSCalendar `LocalDateTime` or a date.
    #[serde(default)]
    pub start: String,
    /// The first event's `timeZone` (IANA), when it has one.
    #[serde(default)]
    pub time_zone: Option<String>,
    /// A date-only (all-day) event.
    #[serde(default)]
    pub show_without_time: bool,
    /// The first event's `STATUS`, lower-cased (`confirmed`, `cancelled`, ...).
    #[serde(default)]
    pub status: String,
    /// The first event's start in Unix seconds (UTC), when readable.
    #[serde(default)]
    pub start_utc: Option<i64>,
    /// The last second any occurrence of the events can still be running, in
    /// Unix seconds; `i64::MAX` for a recurring event. Backs "upcoming only".
    #[serde(default)]
    pub end_utc: Option<i64>,
    /// How many VEVENTs the part holds.
    #[serde(default)]
    pub events: usize,
}

/// A parsed operator query (plan §0.1) plus its result ordering.
///
/// Build via [`parse_query`] (from operator text) or [`SearchQuery::all`];
/// set ordering with [`SearchQuery::with_sort`]. `raw` preserves the source
/// text for logging/round-tripping.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SearchQuery {
    /// The raw operator text as typed (`from:a subject:"hi" has:attachment`).
    pub raw: String,
    /// Parsed boolean AST.
    pub expr: Expr,
    /// Result ordering (defaults to `receivedAt` desc).
    pub sort: Sort,
}

impl Default for SearchQuery {
    fn default() -> Self {
        SearchQuery::all()
    }
}

impl SearchQuery {
    /// A match-everything query in default (`receivedAt` desc) order.
    pub fn all() -> Self {
        SearchQuery {
            raw: String::new(),
            expr: Expr::All,
            sort: Sort::default(),
        }
    }

    /// Override the result ordering.
    pub fn with_sort(mut self, sort: Sort) -> Self {
        self.sort = sort;
        self
    }
}

/// Parse operator text into a [`SearchQuery`] (plan §0.1). Empty text matches
/// everything.
///
/// Two separate guarantees, and they are worth keeping apart because this
/// function once claimed the first and was relied on for the second:
///
/// * **Malformed input returns [`SearchError::Parse`]** rather than panicking.
///   Exercised by `fuzz/fuzz_targets/search_query.rs`.
/// * **Hostile input cannot take the process down.** That is not a property of
///   returning `Err` — the parser is recursive descent, and until 26.20 deeply
///   nested input exhausted the thread's stack, which aborts the process and
///   cannot be caught by any caller. What holds this is `query::MAX_DEPTH`, not
///   the fuzzer and not the error type.
///
/// Text handed here is caller-supplied and unbounded (`Email/query`'s
/// `filter.text` arrives straight off the wire), so both matter.
pub fn parse_query(text: &str) -> Result<SearchQuery> {
    let expr = query::parse_expr(text).map_err(SearchError::Parse)?;
    Ok(SearchQuery {
        raw: text.to_string(),
        expr,
        sort: Sort::default(),
    })
}

#[derive(Debug, thiserror::Error)]
pub enum SearchError {
    #[error("tantivy error: {0}")]
    Tantivy(String),
    #[error("query parse error: {0}")]
    Parse(String),
    #[error("io error: {0}")]
    Io(String),
    #[error("index source working-set limit exceeded")]
    OversizedPublicationSource,
}

impl From<tantivy::TantivyError> for SearchError {
    fn from(e: tantivy::TantivyError) -> Self {
        SearchError::Tantivy(e.to_string())
    }
}

impl From<std::io::Error> for SearchError {
    fn from(e: std::io::Error) -> Self {
        SearchError::Io(e.to_string())
    }
}

pub type Result<T> = std::result::Result<T, SearchError>;

/// We store the stable ID first. Stop there for ID-only reads, leaving the
/// potentially large JSON snapshot (including body and attachments) untouched.
struct FirstStoredField(Option<(Field, OwnedValue)>);

impl DocumentDeserialize for FirstStoredField {
    fn deserialize<'de, D: DocumentDeserializer<'de>>(
        mut deserializer: D,
    ) -> std::result::Result<Self, DeserializeError> {
        Ok(Self(deserializer.next_field()?))
    }
}

fn stored_id(
    searcher: &tantivy::Searcher,
    addr: tantivy::DocAddress,
    stable_id: Field,
) -> Result<Option<String>> {
    let FirstStoredField(first) = searcher.doc(addr)?;
    if let Some((field, OwnedValue::Str(id))) = first
        && field == stable_id
    {
        return Ok(Some(id));
    }
    // Handle a different field order or missing ID just as a full read would.
    let td: TantivyDocument = searcher.doc(addr)?;
    Ok(td
        .get_first(stable_id)
        .and_then(|v| v.as_str())
        .map(str::to_owned))
}

fn ordered_ids(
    searcher: &tantivy::Searcher,
    addrs: &[tantivy::DocAddress],
    stable_id: Field,
) -> Result<Vec<String>> {
    // A shuffled scan can decompress the same store block once per hit.
    // Skip the permutation for short pages and already-local scans.
    if addrs.len() < 128 || addrs.is_sorted() || addrs.iter().rev().is_sorted() {
        let mut ids = Vec::with_capacity(addrs.len());
        for &addr in addrs {
            if let Some(id) = stored_id(searcher, addr, stable_id)? {
                ids.push(id);
            }
        }
        return Ok(ids);
    }
    let mut ranks: Vec<_> = (0..addrs.len()).collect();
    ranks.sort_unstable_by_key(|&rank| addrs[rank]);
    let mut ids = vec![None; addrs.len()];
    for rank in ranks {
        ids[rank] = stored_id(searcher, addrs[rank], stable_id)?;
    }
    Ok(ids.into_iter().flatten().collect())
}

/// Resolved schema field handles (built once at open).
struct Fields {
    stable_id: Field,
    account_id: Field,
    mailbox: Field,
    from: Field,
    to: Field,
    cc: Field,
    subject: Field,
    body: Field,
    filename: Field,
    keywords: Field,
    from_sort: Field,
    subject_sort: Field,
    date: Field,
    sent_at: Field,
    importance: Field,
    size: Field,
    has_attachment: Field,
    pinned: Field,
    doc_json: Field,
    has_calendar: Field,
    calendar_end: Field,
    bulk: Field,
    from_domain: Field,
}

/// Fast-field names used for sorting (must match the schema below).
const F_DATE: &str = "date";
const F_SENT_AT: &str = "sent_at";
const F_IMPORTANCE: &str = "importance";
const F_SIZE: &str = "size";
const F_FROM_SORT: &str = "from_sort";
const F_SUBJECT_SORT: &str = "subject_sort";

/// Cap for an unbounded (`limit == 0`) search, bounding the collector heap.
pub const MAX_HITS: usize = 100_000;

/// What [`Index::search_hits`] returns: the ids, and whether the cap cut them
/// short (26.20 t22-e2, finding V9).
///
/// The flag exists so that a *count* derived from `ids` can be published only
/// when it is a real count. `ids.len()` is always truthful about how many ids
/// are in hand; it is truthful about how many **matched** only when `truncated`
/// is false.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct SearchHits {
    /// Matching stable ids, in the query's sort order, at most the cap.
    pub ids: Vec<String>,
    /// `true` when at least one further document matched and was not returned.
    pub truncated: bool,
}

fn compatible_address_schema(actual: &Schema, expected: &Schema) -> bool {
    if actual == expected {
        return true;
    }
    let mut legacy = Schema::builder();
    for (_, entry) in expected.fields() {
        legacy.add_field(entry.clone());
    }
    for name in ["from_address_glob", "to_address_glob", "cc_address_glob"] {
        legacy.add_text_field(name, STRING);
    }
    *actual == legacy.build()
}

fn build_schema() -> (Schema, Fields) {
    let mut sb = Schema::builder();
    let stable_id = sb.add_text_field("stable_id", STRING | STORED);
    let account_id = sb.add_text_field("account_id", STRING);
    let mailbox = sb.add_text_field("mailbox", STRING);
    let from = sb.add_text_field("from", TEXT);
    let to = sb.add_text_field("to", TEXT);
    let cc = sb.add_text_field("cc", TEXT);
    let subject = sb.add_text_field("subject", TEXT);
    let body = sb.add_text_field("body", TEXT);
    let filename = sb.add_text_field("filename", TEXT);
    let keywords = sb.add_text_field("keywords", STRING);
    // Raw, lowercased, fast string columns used purely for `from`/`subject` sort.
    let from_sort = sb.add_text_field(F_FROM_SORT, STRING | FAST);
    let subject_sort = sb.add_text_field(F_SUBJECT_SORT, STRING | FAST);
    let date = sb.add_i64_field(F_DATE, INDEXED | FAST);
    let size = sb.add_u64_field(F_SIZE, INDEXED | FAST);
    let has_attachment = sb.add_u64_field("has_attachment", INDEXED);
    let pinned = sb.add_u64_field("pinned", INDEXED);
    let doc_json = sb.add_text_field("doc_json", STORED);
    // t78: calendar content. Added after the fields above, so an index written
    // before t78 has a different schema; `Index::open` rebuilds such an index
    // (see `clear_index_files`) and start-up reconciliation refills it.
    let has_calendar = sb.add_u64_field("has_calendar", INDEXED);
    let calendar_end = sb.add_i64_field("calendar_end", INDEXED);
    // t94: list/bulk header signal. Added after the t78 fields, so an index from
    // before t94 is cleared and refilled the same way (the backfill).
    let bulk = sb.add_u64_field("bulk", INDEXED);
    // Exact address domains; schema comparison triggers normal startup backfill.
    let from_domain = sb.add_text_field("from_domain", STRING);
    let sent_at = sb.add_i64_field(F_SENT_AT, FAST);
    let importance = sb.add_u64_field(F_IMPORTANCE, FAST);
    // Full-address terms use the existing keywords field; no schema reset is
    // needed. Per-document coverage markers drive safe source backfill.
    let schema = sb.build();
    let fields = Fields {
        stable_id,
        account_id,
        mailbox,
        from,
        to,
        cc,
        subject,
        body,
        filename,
        keywords,
        from_sort,
        subject_sort,
        date,
        size,
        has_attachment,
        pinned,
        doc_json,
        has_calendar,
        calendar_end,
        bulk,
        from_domain,
        sent_at,
        importance,
    };
    (schema, fields)
}

/// Process-wide count of Tantivy index commits, incremented on the one line
/// that calls `IndexWriter::commit` (the private `Index::commit_writer`).
///
/// Read it with [`commit_count`]. It exists so a caller's batching claim can be
/// checked against what the index did rather than against how the caller was
/// written — see `Index::commit_writer` for why the placement matters.
static INDEX_COMMITS: AtomicU64 = AtomicU64::new(0);

/// Index commits performed by this process so far, across every [`Index`].
///
/// Intended for assertions of the form "this operation commits once regardless
/// of how many documents it touches": snapshot before, snapshot after, compare
/// the difference. The counter is global and monotonic, so a test that reads it
/// must run without a concurrent indexing thread — the workspace gate is
/// `--test-threads=1`, which satisfies that.
pub fn commit_count() -> u64 {
    INDEX_COMMITS.load(Ordering::Relaxed)
}

// t60: read-only process-wide counters for the bulk-operation benchmark.
static DOCUMENTS_WRITTEN: AtomicU64 = AtomicU64::new(0);
static BODY_BYTES_WRITTEN: AtomicU64 = AtomicU64::new(0);
static HITS_MATERIALISED: AtomicU64 = AtomicU64::new(0);

/// Cumulative `(documents written, body + attachment text bytes in them, stored
/// hits read by ordered searches)` for this process. A document written is one
/// full replacement: every field, including the body, is tokenised again.
pub fn write_and_hit_counts() -> (u64, u64, u64) {
    (
        DOCUMENTS_WRITTEN.load(Ordering::Relaxed),
        BODY_BYTES_WRITTEN.load(Ordering::Relaxed),
        HITS_MATERIALISED.load(Ordering::Relaxed),
    )
}

const DEFAULT_WRITER_MEMORY_BYTES: usize = 50_000_000;
const MIN_WRITER_MEMORY_PER_WORKER: usize = 15_000_000;

/// Explicit constructor options; ordinary constructors retain their defaults.
#[derive(Debug, Clone, Copy)]
pub struct WriterOptions {
    pub indexing_workers: Option<usize>,
    pub memory_budget_bytes: usize,
}
impl Default for WriterOptions {
    fn default() -> Self {
        Self {
            indexing_workers: None,
            memory_budget_bytes: DEFAULT_WRITER_MEMORY_BYTES,
        }
    }
}
/// The exact configuration passed to Tantivy's writer constructor.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WriterConfiguration {
    pub indexing_workers: usize,
    pub memory_budget_bytes: usize,
}
impl WriterOptions {
    /// Validate without allocating an index or writer.
    pub fn validate(self) -> Result<()> {
        if !(MIN_WRITER_MEMORY_PER_WORKER..=128_000_000).contains(&self.memory_budget_bytes)
            || self.indexing_workers.is_some_and(|n| {
                !(1..=8).contains(&n) || self.memory_budget_bytes / n < MIN_WRITER_MEMORY_PER_WORKER
            })
        {
            return Err(SearchError::Tantivy(
                "writer options require 15..128 MB, 1..8 workers and at least 15 MB per worker"
                    .into(),
            ));
        }
        Ok(())
    }
    fn resolve(self, available: usize) -> Result<WriterConfiguration> {
        self.validate()?;
        // Locked Tantivy0.27 Index::writer algorithm: cap at8, then reduce
        // worker count if the per-thread allocation would be below15MB.
        let indexing_workers = self.indexing_workers.unwrap_or_else(|| {
            let mut count = available.clamp(1, 8);
            if self.memory_budget_bytes / count < MIN_WRITER_MEMORY_PER_WORKER {
                count = (self.memory_budget_bytes / MIN_WRITER_MEMORY_PER_WORKER).max(1);
            }
            count
        });
        Ok(WriterConfiguration {
            indexing_workers,
            memory_budget_bytes: self.memory_budget_bytes,
        })
    }
}

#[cfg(test)]
#[path = "writer_options_tests.rs"]
mod writer_options_tests;

/// The search index handle: open once per store data dir, mutate at ingest /
/// relocate / delete, query on `Email/query`.
pub struct Index {
    inner: TantivyIndex,
    reader: IndexReader,
    writer: Mutex<IndexWriter>,
    writer_configuration: WriterConfiguration,
    fields: Fields,
    doc_fetches: AtomicU64,
    list_projection_searches: AtomicU64,
    list_projection_doc_reads: AtomicU64,
    publication_poisoned: AtomicBool,
    publication_owner: AtomicBool,
    unowned_projection: projection_observation::Observation,
    #[cfg(test)]
    publication_fault: Mutex<Option<publication::PublicationFault>>,
    #[cfg(test)]
    publication_lock_hook: Mutex<Option<std::sync::Arc<std::sync::Barrier>>>,
}

impl Index {
    pub fn account_address_doc_count(&self, account: &str) -> Result<u64> {
        let query = BooleanQuery::new(vec![
            (Occur::Must, term_query(self.fields.account_id, account)),
            (
                Occur::Must,
                term_query(self.fields.keywords, "$mw:address:v1"),
            ),
        ]);
        self.reader
            .searcher()
            .search(&query, &Count)
            .map(|n| n as u64)
            .map_err(Into::into)
    }
    /// Open (or create) the index under the store's protected data dir. The
    /// index holds plaintext-derived terms and is documented as auto-excluded
    /// from the V6 zero-access surface (plan §6 risk #3).
    pub fn open(data_dir: &Path) -> Result<Self> {
        std::fs::create_dir_all(data_dir)?;
        let (schema, fields) = build_schema();
        let dir = MmapDirectory::open(data_dir)
            .map_err(|e| SearchError::Io(format!("open index dir: {e}")))?;
        // An index written under an older schema (before t78 added the calendar
        // fields) cannot be opened with this one. It holds nothing the store does
        // not: clear it, and the engine's start-up reconciliation (document count
        // against stored messages) rebuilds it from the store.
        if TantivyIndex::exists(&dir)
            .map_err(|e| SearchError::Io(format!("read index dir: {e}")))?
        {
            let stale =
                !compatible_address_schema(&TantivyIndex::open(dir.clone())?.schema(), &schema);
            if stale {
                drop(dir);
                clear_index_files(data_dir)?;
                return Self::open_fresh(data_dir, schema, fields);
            }
        }
        let inner = if TantivyIndex::exists(&dir).map_err(|e| SearchError::Io(e.to_string()))? {
            TantivyIndex::open(dir)?
        } else {
            TantivyIndex::open_or_create(dir, schema)?
        };
        Self::from_index(inner, fields)
    }

    /// Open a persistent index whose metadata and segments are authenticated
    /// ciphertext. Existing plaintext index files migrate before opening.
    pub fn open_sealed(data_dir: &Path, key: mw_store::ServerKey) -> Result<Self> {
        Self::open_sealed_with_writer_options(data_dir, key, WriterOptions::default())
    }

    /// Persistent authenticated encryption with explicit bounded writer options.
    pub fn open_sealed_with_writer_options(
        data_dir: &Path,
        key: mw_store::ServerKey,
        options: WriterOptions,
    ) -> Result<Self> {
        options.validate()?;
        std::fs::create_dir_all(data_dir)?;
        let dir = sealed_directory::SealedDirectory::open(data_dir, key.clone())?;
        let (schema, fields) = build_schema();
        if TantivyIndex::exists(&dir).map_err(|e| SearchError::Io(e.to_string()))?
            && !compatible_address_schema(&TantivyIndex::open(dir.clone())?.schema(), &schema)
        {
            drop(dir);
            clear_index_files(data_dir)?;
            let dir = sealed_directory::SealedDirectory::open(data_dir, key)?;
            return Self::from_index_with_writer_options(
                TantivyIndex::open_or_create(dir, schema)?,
                fields,
                options,
            );
        }
        let inner = if TantivyIndex::exists(&dir).map_err(|e| SearchError::Io(e.to_string()))? {
            TantivyIndex::open(dir)?
        } else {
            TantivyIndex::open_or_create(dir, schema)?
        };
        Self::from_index_with_writer_options(inner, fields, options)
    }

    fn open_fresh(data_dir: &Path, schema: Schema, fields: Fields) -> Result<Self> {
        let dir = MmapDirectory::open(data_dir)
            .map_err(|e| SearchError::Io(format!("open index dir: {e}")))?;
        let inner = TantivyIndex::open_or_create(dir, schema)?;
        Self::from_index(inner, fields)
    }

    /// Open an ephemeral in-RAM index (tests + the 100k timing harness).
    pub fn open_in_ram() -> Result<Self> {
        Self::open_in_ram_with_writer_options(WriterOptions::default())
    }

    /// Copy one account from one committed reader into a private RAM index.
    /// The limit covers retained index files and bounds the input per build.
    pub fn account_ram_snapshot(
        &self,
        account: &str,
        limit: usize,
    ) -> Result<Option<(Self, usize)>> {
        let source = self.reader.searcher();
        let query = self.account_query(account);
        if source.search(&query, &Count)? > limit / 64 {
            return Ok(None);
        }
        let mut addresses: Vec<_> = source
            .search(&query, &DocSetCollector)?
            .into_iter()
            .collect();
        if addresses.is_empty() {
            return Ok(None);
        }
        addresses.sort_unstable_by_key(|address| (address.segment_ord, address.doc_id));
        let directory = tantivy::directory::RamDirectory::create();
        let (schema, fields) = build_schema();
        let index = Self::from_index_with_writer_options(
            TantivyIndex::create(directory.clone(), schema, Default::default())?,
            fields,
            WriterOptions {
                indexing_workers: Some(1),
                memory_budget_bytes: 16_000_000,
            },
        )?;
        {
            let mut writer = index.lock_writer()?;
            let mut input = 0usize;
            for address in addresses {
                let doc: TantivyDocument = source.doc(address)?;
                let raw = doc
                    .get_first(self.fields.doc_json)
                    .and_then(|value| value.as_str())
                    .ok_or_else(|| {
                        SearchError::Io("missing source document for RAM index".into())
                    })?;
                input = input.saturating_add(raw.len());
                if input > limit || directory.total_mem_usage() > limit {
                    return Ok(None);
                }
                let doc: IndexDoc = serde_json::from_str(raw)
                    .map_err(|error| SearchError::Io(format!("RAM index source: {error}")))?;
                if doc.account_id != account {
                    return Ok(None);
                }
                writer.add_document(index.to_document(&doc)?)?;
            }
            index.commit_writer(&mut writer)?;
        }
        index.reload_reader()?;
        let bytes = directory.total_mem_usage();
        Ok((bytes <= limit).then_some((index, bytes)))
    }

    /// Build a private, disposable index from a stream of distinct messages.
    /// The reader opens on the completed document set after one commit.
    pub fn open_in_ram_from_documents(docs: impl IntoIterator<Item = IndexDoc>) -> Result<Self> {
        let index = Self::open_in_ram_with_writer_options(WriterOptions {
            indexing_workers: Some(1),
            ..WriterOptions::default()
        })?;
        {
            let mut writer = index.lock_writer()?;
            let mut docs = docs.into_iter().peekable();
            if docs.peek().is_some() {
                for doc in docs {
                    writer.add_document(index.to_document(&doc)?)?;
                }
                index.commit_writer(&mut writer)?;
            }
        }
        index.reload_reader()?;
        Ok(index)
    }

    /// Diagnostic/custom wiring with explicit bounded writer resources.
    pub fn open_in_ram_with_writer_options(options: WriterOptions) -> Result<Self> {
        options.validate()?;
        let (schema, fields) = build_schema();
        let inner = TantivyIndex::create_in_ram(schema);
        Self::from_index_with_writer_options(inner, fields, options)
    }

    fn from_index(inner: TantivyIndex, fields: Fields) -> Result<Self> {
        Self::from_index_with_writer_options(inner, fields, WriterOptions::default())
    }

    fn from_index_with_writer_options(
        inner: TantivyIndex,
        fields: Fields,
        options: WriterOptions,
    ) -> Result<Self> {
        let available = if options.indexing_workers.is_none() {
            std::thread::available_parallelism()?.get()
        } else {
            1
        };
        let writer_configuration = options.resolve(available)?;
        let writer: IndexWriter = inner.writer_with_num_threads::<TantivyDocument>(
            writer_configuration.indexing_workers,
            writer_configuration.memory_budget_bytes,
        )?;
        let reader = inner
            .reader_builder()
            .reload_policy(ReloadPolicy::Manual)
            .try_into()?;
        Ok(Index {
            inner,
            reader,
            writer: Mutex::new(writer),
            writer_configuration,
            fields,
            doc_fetches: AtomicU64::new(0),
            list_projection_searches: AtomicU64::new(0),
            list_projection_doc_reads: AtomicU64::new(0),
            publication_poisoned: AtomicBool::new(false),
            publication_owner: AtomicBool::new(false),
            unowned_projection: Default::default(),
            #[cfg(test)]
            publication_fault: Mutex::new(None),
            #[cfg(test)]
            publication_lock_hook: Mutex::new(None),
        })
    }

    pub fn writer_configuration(&self) -> WriterConfiguration {
        self.writer_configuration
    }

    fn lock_writer(&self) -> Result<std::sync::MutexGuard<'_, IndexWriter>> {
        if self.publication_is_poisoned() {
            return Err(SearchError::Io(
                "index publication requires recovery".into(),
            ));
        }
        #[cfg(test)]
        if let Some(hook) = self.publication_lock_hook.lock().unwrap().take() {
            hook.wait();
        }
        let writer = timing::measure(timing::Stage::WriterLockWait, 0, || {
            self.writer
                .lock()
                .map_err(|_| SearchError::Io("index writer poisoned".to_string()))
        })?;
        if self.publication_is_poisoned() {
            return Err(SearchError::Io(
                "index publication requires recovery".into(),
            ));
        }
        Ok(writer)
    }

    /// **The single `IndexWriter::commit` call site in this crate.** Every
    /// mutating method routes its commit through here so [`commit_count`] is a
    /// true count of index commits rather than a count of calls to a public
    /// batch method (26.20 `t22-e3s`).
    ///
    /// The distinction is load-bearing and is why the counter lives on this line
    /// and not on [`Index::upsert_batch`]: a caller that hands 500 documents to
    /// `upsert_batch` while the implementation commits per document would read
    /// `1` from a method-level counter and `500` from this one. Only the second
    /// number describes what the index actually did.
    ///
    /// A commit here is a Tantivy segment commit — the expensive part of the
    /// write path. `Email/set` over a large id set must produce exactly one.
    fn commit_writer(&self, writer: &mut IndexWriter) -> Result<()> {
        self.commit_writer_opstamp(writer).map(|_| ())
    }
    fn commit_writer_opstamp(&self, writer: &mut IndexWriter) -> Result<u64> {
        INDEX_COMMITS.fetch_add(1, Ordering::Relaxed);
        Ok(timing::measure(timing::Stage::Commit, 0, || {
            writer.commit()
        })?)
    }

    fn to_document(&self, doc: &IndexDoc) -> Result<TantivyDocument> {
        let f = &self.fields;
        let mut td = TantivyDocument::default();
        td.add_text(f.stable_id, &doc.stable_id);
        td.add_text(f.account_id, &doc.account_id);
        td.add_text(f.mailbox, &doc.mailbox_id);
        td.add_text(f.from, &doc.from);
        if doc.content_incomplete {
            td.add_text(f.keywords, INCOMPLETE_CONTENT_TERM);
        }
        if doc.address_version >= 1 {
            td.add_text(f.keywords, "$mw:address:v1");
        }
        if doc.keywords.iter().any(|keyword| {
            !keyword.is_empty() && !keyword.starts_with('$') && keyword != KW_FOLLOWUP_COMPLETED
        }) {
            td.add_text(f.keywords, query::HAS_USER_LABEL);
        }
        for (prefix, addresses) in [
            ("$mw:address:from:", &doc.from_addresses),
            ("$mw:address:to:", &doc.to_addresses),
            ("$mw:address:cc:", &doc.cc_addresses),
        ] {
            for address in addresses {
                let address = address.trim();
                if !address.is_empty()
                    && address.len() <= 1024
                    && !address.chars().any(char::is_control)
                {
                    td.add_text(f.keywords, format!("{prefix}{}", address.to_lowercase()));
                }
            }
        }
        for domain in doc
            .from_domains
            .iter()
            .filter_map(|d| normalize_sender_domain(d))
        {
            td.add_text(f.from_domain, domain);
        }
        td.add_text(f.to, &doc.to);
        td.add_text(f.cc, &doc.cc);
        td.add_text(f.subject, &doc.subject);
        td.add_text(f.body, &doc.body);
        // W19: index attachment text into the `body` field too (Tantivy allows
        // multiple values per field), so it is searchable via `body:` and the
        // all-fields default without a schema change.
        if !doc.attachment_text.is_empty() {
            td.add_text(f.body, &doc.attachment_text);
        }
        for name in &doc.filenames {
            td.add_text(f.filename, name);
        }
        for kw in &doc.keywords {
            if !kw.starts_with("$mw:address:")
                && !kw.starts_with(mime_metadata::PREFIX)
                && kw != INCOMPLETE_CONTENT_TERM
            {
                td.add_text(f.keywords, kw);
            }
        }
        if let Some(terms) = &doc.mime_search {
            td.add_text(f.keywords, mime_metadata::COVERAGE);
            for term in terms.iter().map(String::as_str).filter(|term| {
                term.starts_with(mime_metadata::PREFIX)
                    && *term != mime_metadata::COVERAGE
            }) {
                td.add_text(f.keywords, term);
            }
        }
        td.add_text(f.from_sort, doc.from.to_lowercase());
        td.add_text(f.subject_sort, doc.subject.to_lowercase());
        td.add_i64(f.date, doc.date);
        td.add_i64(f.sent_at, doc.sent_at.unwrap_or(doc.date));
        td.add_u64(f.importance, importance_rank(doc));
        td.add_u64(f.size, doc.size);
        td.add_u64(f.has_attachment, u64::from(doc.has_attachment));
        td.add_u64(f.pinned, u64::from(doc.pinned));
        td.add_u64(f.has_calendar, u64::from(doc.calendar.is_some()));
        if let Some(end) = doc.calendar.as_ref().and_then(|c| c.end_utc) {
            td.add_i64(f.calendar_end, end);
        }
        td.add_u64(f.bulk, u64::from(doc.list_signal.is_some()));
        let json = serde_json::to_string(doc)
            .map_err(|e| SearchError::Io(format!("serialize IndexDoc: {e}")))?;
        td.add_text(f.doc_json, json);
        Ok(td)
    }

    /// Delete-then-add so a stable id is never duplicated (Tantivy has no
    /// in-place update). Caller commits + reloads.
    fn write_one(&self, writer: &IndexWriter, doc: &IndexDoc) -> Result<()> {
        writer.delete_term(Term::from_field_text(self.fields.stable_id, &doc.stable_id));
        let td = self.to_document(doc)?;
        DOCUMENTS_WRITTEN.fetch_add(1, Ordering::Relaxed);
        BODY_BYTES_WRITTEN.fetch_add(
            (doc.body.len() + doc.attachment_text.len()) as u64,
            Ordering::Relaxed,
        );
        writer.add_document(td)?;
        Ok(())
    }

    /// Add or replace a document (called at `Engine::ingest`).
    pub fn upsert(&self, doc: &IndexDoc) -> Result<()> {
        let _change = self.unowned_projection.begin();
        {
            let mut w = self.lock_writer()?;
            self.write_one(&w, doc)?;
            self.commit_writer(&mut w)?;
        }
        self.reload_reader()?;
        Ok(())
    }

    /// Bulk add/replace with a **single** commit and a single reader reload,
    /// however many documents are passed — used by the store's initial
    /// re-index, by `Email/set` over a multi-id update (26.20), and by the 100k
    /// timing harness.
    ///
    /// Prefer this to a loop over [`Index::upsert`]: the per-document cost is
    /// the segment commit, not the document write, so N calls to `upsert` are
    /// roughly N times the cost of one `upsert_batch` of N documents.
    /// [`commit_count`] distinguishes the two.
    pub fn upsert_batch(&self, docs: &[IndexDoc]) -> Result<()> {
        let _change = self.unowned_projection.begin();
        {
            let mut w = self.lock_writer()?;
            for doc in docs {
                self.write_one(&w, doc)?;
            }
            self.commit_writer(&mut w)?;
        }
        self.reload_reader()?;
        Ok(())
    }

    /// Delete a document by stable id (called at `store.delete_message`).
    pub fn delete(&self, stable_id: &str) -> Result<()> {
        let _change = self.unowned_projection.begin();
        {
            let mut w = self.lock_writer()?;
            w.delete_term(Term::from_field_text(self.fields.stable_id, stable_id));
            self.commit_writer(&mut w)?;
        }
        self.reload_reader()?;
        Ok(())
    }

    /// Delete several documents by stable id with a **single** commit and a
    /// single reader reload. An id that is not indexed is ignored.
    pub fn delete_batch(&self, stable_ids: &[String]) -> Result<()> {
        let _change = self.unowned_projection.begin();
        if stable_ids.is_empty() {
            return Ok(());
        }
        {
            let mut w = self.lock_writer()?;
            for id in stable_ids {
                w.delete_term(Term::from_field_text(self.fields.stable_id, id));
            }
            self.commit_writer(&mut w)?;
        }
        self.reload_reader()?;
        Ok(())
    }

    /// Delete every document of one account with a single commit, whichever
    /// mailbox each was indexed under (including a mailbox that no longer
    /// exists). Returns how many documents the account had.
    ///
    /// A commit only marks documents deleted: their terms and stored text stay
    /// in the segment files until the segment is merged. This method is for
    /// removing an account's text from the directory, so after the commit it
    /// merges every remaining segment into one, which rewrites them without the
    /// deleted documents, and then has Tantivy delete the files no segment
    /// uses. That rewrite reads and writes the whole index, every account's
    /// documents included; it is the cost of the text being gone when this
    /// returns rather than at some later merge.
    pub fn delete_account(&self, account_id: &str) -> Result<u64> {
        let had = self.account_doc_count(account_id)?;
        if had == 0 {
            return Ok(0);
        }
        self.delete_account_physical(account_id)
    }

    /// Physical-erasure barrier. Even zero live documents can have tombstoned
    /// segments left by a prior failed merge/GC, so retries still perform cleanup.
    pub fn delete_account_physical(&self, account_id: &str) -> Result<u64> {
        let _change = self.unowned_projection.begin();
        self.delete_account_physical_impl(account_id)
    }

    /// Same physical cleanup contract; capability only distinguishes the
    /// Engine owner's account-local publication observation.
    pub fn delete_account_physical_owned(
        &self,
        owner: &PublicationOwnerClaim,
        account_id: &str,
    ) -> Result<u64> {
        owner.check(self)?;
        self.delete_account_physical_impl(account_id)
    }

    fn delete_account_physical_impl(&self, account_id: &str) -> Result<u64> {
        use tantivy::directory::Directory;
        let mut w = self.lock_writer()?;
        // Refresh while holding the writer: legacy callers can release its
        // mutex after commit but before reader reload. Count is advisory only;
        // the tombstone is always committed, including zero-count retries.
        if let Err(error) = self.reload_reader() {
            self.poison_publication();
            return Err(error);
        }
        let had = self.account_doc_count(account_id)?;
        let retired: Vec<_> = self
            .inner
            .directory()
            .list_managed_files()
            .into_iter()
            .filter(|path| {
                path.file_name()
                    .and_then(|name| name.to_str())
                    .is_some_and(|name| {
                        let stem = name.split('.').next().unwrap_or("");
                        stem.len() == 32 && stem.bytes().all(|byte| byte.is_ascii_hexdigit())
                    })
            })
            .collect();
        w.delete_term(Term::from_field_text(self.fields.account_id, account_id));
        if let Err(error) = self.commit_writer(&mut w) {
            self.poison_publication();
            return Err(error);
        }
        // Reload before each step that deletes files: the reader maps the
        // segment files it searches, and a mapped file cannot be removed on
        // Windows.
        if let Err(error) = self.reload_reader() {
            self.poison_publication();
            return Err(error);
        }
        let segments = match self.inner.searchable_segment_ids() {
            Ok(segments) => segments,
            Err(error) => {
                self.poison_publication();
                return Err(error.into());
            }
        };
        if !segments.is_empty() {
            if let Err(error) = w.merge(&segments).wait() {
                self.poison_publication();
                return Err(error.into());
            }
            if let Err(error) = self.reload_reader() {
                self.poison_publication();
                return Err(error);
            }
        }
        let gc = match w.garbage_collect_files().wait() {
            Ok(gc) => gc,
            Err(error) => {
                self.poison_publication();
                return Err(error.into());
            }
        };
        if !gc.failed_to_delete_files.is_empty() {
            self.poison_publication();
            return Err(SearchError::Io(
                "physical index cleanup is pending retained readers".into(),
            ));
        }
        for path in retired {
            if !matches!(self.inner.directory().exists(&path), Ok(false)) {
                self.poison_publication();
                return Err(SearchError::Io(
                    "retired index files remain after physical cleanup".into(),
                ));
            }
        }
        Ok(had)
    }

    fn account_query(&self, account_id: &str) -> TermQuery {
        TermQuery::new(
            Term::from_field_text(self.fields.account_id, account_id),
            IndexRecordOption::Basic,
        )
    }

    /// The number of live documents indexed for one account.
    pub fn account_doc_count(&self, account_id: &str) -> Result<u64> {
        let searcher = self.reader.searcher();
        let n = searcher.search(&self.account_query(account_id), &Count)?;
        Ok(n as u64)
    }

    /// Count documents with complete content for the account. Older indexes
    /// carry no partial-content term, so their documents remain readable.
    pub fn account_content_doc_count(&self, account_id: &str) -> Result<u64> {
        let searcher = self.reader.searcher();
        let marker = Term::from_field_text(self.fields.keywords, INCOMPLETE_CONTENT_TERM);
        if searcher.doc_freq(&marker)? == 0 {
            return Ok(searcher.search(&self.account_query(account_id), &Count)? as u64);
        }
        let query = BooleanQuery::new(vec![
            (Occur::Must, Box::new(self.account_query(account_id))),
            (
                Occur::MustNot,
                term_query(self.fields.keywords, INCOMPLETE_CONTENT_TERM),
            ),
        ]);
        Ok(searcher.search(&query, &Count)? as u64)
    }

    pub fn incomplete_content_doc_count(&self) -> Result<u64> {
        let query = term_query(self.fields.keywords, INCOMPLETE_CONTENT_TERM);
        Ok(self.reader.searcher().search(query.as_ref(), &Count)? as u64)
    }

    /// Every account id that has at least one live document, sorted.
    ///
    /// Read from the `account_id` term dictionary of each segment. A dictionary
    /// keeps a term until its segment is merged, even when every document
    /// carrying it has been deleted, so each candidate is confirmed with
    /// [`Index::account_doc_count`].
    pub fn indexed_account_ids(&self) -> Result<Vec<String>> {
        let searcher = self.reader.searcher();
        let mut candidates = std::collections::BTreeSet::new();
        for segment in searcher.segment_readers() {
            let inverted = segment.inverted_index(self.fields.account_id)?;
            let mut terms = inverted.terms().stream()?;
            while terms.advance() {
                candidates.insert(String::from_utf8_lossy(terms.key()).into_owned());
            }
        }
        let mut ids = Vec::with_capacity(candidates.len());
        for id in candidates {
            if self.account_doc_count(&id)? > 0 {
                ids.push(id);
            }
        }
        Ok(ids)
    }

    /// The stable ids of every live document indexed for one account, in no
    /// particular order and without the [`MAX_HITS`] cap `search` applies.
    pub fn account_stable_ids(&self, account_id: &str) -> Result<Vec<String>> {
        let searcher = self.reader.searcher();
        let addrs = searcher.search(&self.account_query(account_id), &DocSetCollector)?;
        let mut addrs: Vec<_> = addrs.into_iter().collect();
        addrs.sort_unstable();
        ordered_ids(&searcher, &addrs, self.fields.stable_id)
    }

    /// Certify each owned message ID and its search projections against one
    /// live searcher generation, without loading stored bodies or JSON.
    pub fn account_membership_matches(
        &self,
        account_id: &str,
        stable_ids: &[String],
    ) -> Result<bool> {
        use std::collections::{HashMap, HashSet};
        use tantivy::{DocSet, TERMINATED};

        let searcher = self.reader.searcher();
        let account = self.account_query(account_id);
        if searcher.search(&account, &Count)? != stable_ids.len() {
            return Ok(false);
        }
        if stable_ids.is_empty() {
            return Ok(true);
        }
        let with_search_metadata = BooleanQuery::new(vec![
            (Occur::Must, Box::new(account)),
            (
                Occur::Must,
                term_query(self.fields.keywords, "$mw:address:v1"),
            ),
            (
                Occur::Must,
                term_query(self.fields.keywords, mime_metadata::COVERAGE),
            ),
        ]);
        let projected = searcher.search(&with_search_metadata, &DocSetCollector)?;
        if projected.len() != stable_ids.len() {
            return Ok(false);
        }
        let mut by_segment = HashMap::<_, HashSet<_>>::new();
        for address in projected {
            by_segment
                .entry(address.segment_ord)
                .or_default()
                .insert(address.doc_id);
        }
        let mut segments = Vec::with_capacity(by_segment.len());
        for (ordinal, remaining) in by_segment {
            let inverted = searcher
                .segment_reader(ordinal)
                .inverted_index(self.fields.stable_id)?;
            segments.push((inverted, remaining));
        }
        for id in stable_ids {
            let term = Term::from_field_text(self.fields.stable_id, id);
            let mut found = false;
            for (inverted, remaining) in &mut segments {
                if remaining.is_empty() {
                    continue;
                }
                let Some(mut postings) = inverted.read_postings(&term, IndexRecordOption::Basic)?
                else {
                    continue;
                };
                while postings.doc() != TERMINATED {
                    if remaining.remove(&postings.doc()) {
                        if found {
                            return Ok(false);
                        }
                        found = true;
                    }
                    postings.advance();
                }
            }
            if !found {
                return Ok(false);
            }
        }
        Ok(true)
    }

    /// Re-key a document onto a new mailbox after a stable-id-preserving move
    /// (called at `store.relocate_message`, plan §1.4). Preserves every other
    /// field by reconstructing from the stored `doc_json`.
    pub fn relocate(&self, stable_id: &str, new_mailbox_id: &str) -> Result<()> {
        let Some(mut doc) = self.fetch_doc(stable_id)? else {
            return Ok(()); // Nothing indexed under this id yet — no-op.
        };
        doc.mailbox_id = new_mailbox_id.to_string();
        self.upsert(&doc)
    }

    /// Reconstruct the [`IndexDoc`] stored under `stable_id`, if present.
    ///
    /// Public since 26.19 (A8): the semantic re-rank derives a message's embedding
    /// input from the text this index already holds, rather than re-reading and
    /// re-parsing the message from the store. `None` means nothing is indexed
    /// under that id.
    pub fn fetch_doc(&self, stable_id: &str) -> Result<Option<IndexDoc>> {
        let searcher = self.reader.searcher();
        let q = TermQuery::new(
            Term::from_field_text(self.fields.stable_id, stable_id),
            IndexRecordOption::Basic,
        );
        self.doc_fetches.fetch_add(1, Ordering::Relaxed);
        let hits = searcher.search(&q, &TopDocs::with_limit(1).order_by_score())?;
        let Some((_, addr)) = hits.first() else {
            return Ok(None);
        };
        let td: TantivyDocument = searcher.doc(*addr)?;
        let Some(json) = td.get_first(self.fields.doc_json).and_then(|v| v.as_str()) else {
            return Ok(None);
        };
        Ok(serde_json::from_str(json).ok())
    }

    /// Actual single-document index searches performed by this handle. A
    /// fixed-size diagnostic counter; reading it never queries or changes mail.
    pub fn doc_fetch_count(&self) -> u64 {
        self.doc_fetches.load(Ordering::Relaxed)
    }

    /// Run a parsed query, returning matching stable ids in sort order. `limit`
    /// of `0` means "all matches" (capped at [`MAX_HITS`]).
    ///
    /// **This signature cannot tell you whether the cap was reached.** Callers
    /// that publish a count derived from the result — a JMAP `total`, a
    /// "N results" line — must use [`Index::search_hits`] instead and honour its
    /// [`SearchHits::truncated`] flag. See that method for what goes wrong
    /// otherwise (26.20 t22-e2, finding V9).
    pub fn search(&self, query: &SearchQuery, limit: usize) -> Result<Vec<String>> {
        Ok(self.search_hits(query, limit)?.ids)
    }

    /// Run a parsed query and report **whether the cap cut the result short**
    /// (26.20 t22-e2, finding V9).
    ///
    /// [`Index::search`] silently returns at most [`MAX_HITS`] ids for
    /// `limit == 0`, and a caller that publishes `ids.len()` as a total then
    /// tells the client `100000` for a 200 000-document index — the number is
    /// wrong, is indistinguishable from a correct one, and is the number a
    /// client pages against. Measured at 200 000 docs: `total: 100000`, no
    /// error, no flag. A truncated count is worse than an absent one, because
    /// an absent one is visibly absent.
    ///
    /// Truncation is detected by collecting **one document past the cap** and
    /// reporting whether it arrived — the same lookahead trick
    /// `Store::changes_since_limited` uses, for the same reason: it costs one
    /// extra heap entry rather than a second full pass, and it cannot disagree
    /// with the result it describes. The extra id is never returned.
    ///
    /// `truncated` is about **the cap**, whichever cap applied: with an explicit
    /// `limit` it means "more matched than you asked for" (ordinary paging), and
    /// with `limit == 0` it means "more matched than this index will ever
    /// return", which is the one that must never become a published total.
    pub fn search_hits(&self, query: &SearchQuery, limit: usize) -> Result<SearchHits> {
        self.search_hits_ordered(query, limit, &[])
    }

    /// Compound order for grouped/paginated lists. The primary fast-field
    /// collector retains the existing cap; tie breakers reuse stored documents
    /// already read for each result rather than issuing per-message queries.
    pub fn search_hits_ordered(
        &self,
        query: &SearchQuery,
        limit: usize,
        then: &[Sort],
    ) -> Result<SearchHits> {
        let search_timer = timing::read_timer(timing::Read::HitSearch);
        let compound = !then.is_empty()
            || matches!(
                query.sort.field,
                SortField::GroupReceived
                    | SortField::GroupSent
                    | SortField::GroupFrom
                    | SortField::GroupSubject
                    | SortField::GroupSize
            );
        let searcher = self.reader.searcher();
        let compiled = compile(&query.expr, &self.fields);
        let cap = if limit == 0 { MAX_HITS } else { limit };
        // One past the cap: if it comes back, the cap was binding.
        let probe = if !compound { cap } else { MAX_HITS }.saturating_add(1);
        let order = if query.sort.ascending {
            Order::Asc
        } else {
            Order::Desc
        };

        let mut addrs: Vec<tantivy::DocAddress> = match query.sort.field {
            SortField::ReceivedAt | SortField::GroupReceived => searcher
                .search(
                    &compiled,
                    &TopDocs::with_limit(probe).order_by_fast_field::<i64>(F_DATE, order),
                )?
                .into_iter()
                .map(|(_, a)| a)
                .collect(),
            SortField::Size | SortField::GroupSize => searcher
                .search(
                    &compiled,
                    &TopDocs::with_limit(probe).order_by_fast_field::<u64>(F_SIZE, order),
                )?
                .into_iter()
                .map(|(_, a)| a)
                .collect(),
            SortField::SentAt | SortField::GroupSent => searcher
                .search(
                    &compiled,
                    &TopDocs::with_limit(probe).order_by_fast_field::<i64>(F_SENT_AT, order),
                )?
                .into_iter()
                .map(|(_, address)| address)
                .collect(),
            SortField::Importance => searcher
                .search(
                    &compiled,
                    &TopDocs::with_limit(probe).order_by_fast_field::<u64>(F_IMPORTANCE, order),
                )?
                .into_iter()
                .map(|(_, address)| address)
                .collect(),
            SortField::From | SortField::GroupFrom => searcher
                .search(
                    &compiled,
                    &TopDocs::with_limit(probe).order_by_string_fast_field(F_FROM_SORT, order),
                )?
                .into_iter()
                .map(|(_, a)| a)
                .collect(),
            SortField::Subject | SortField::GroupSubject => searcher
                .search(
                    &compiled,
                    &TopDocs::with_limit(probe).order_by_string_fast_field(F_SUBJECT_SORT, order),
                )?
                .into_iter()
                .map(|(_, a)| a)
                .collect(),
        };

        let truncated = addrs.len() > cap;
        if !compound {
            addrs.truncate(cap);
        }
        let loaded = addrs.len() as u64;
        HITS_MATERIALISED.fetch_add(loaded, Ordering::Relaxed);
        let load_timer = timing::read_timer(timing::Read::HitDocLoad);
        if !compound {
            let ids = ordered_ids(&searcher, &addrs, self.fields.stable_id)?;
            load_timer.finish(true, loaded);
            search_timer.finish(true, loaded);
            return Ok(SearchHits { ids, truncated });
        }
        // Compound ordering is fully determined below, including ID ties.
        // Read in store order to reuse decompressed blocks.
        addrs.sort_unstable();
        let mut keyed = Vec::with_capacity(addrs.len());
        let sorts: Vec<_> = std::iter::once(query.sort)
            .chain(then.iter().copied())
            .collect();
        for addr in addrs {
            let td: TantivyDocument = searcher.doc(addr)?;
            if let Some(id) = td.get_first(self.fields.stable_id).and_then(|v| v.as_str()) {
                let raw = td
                    .get_first(self.fields.doc_json)
                    .and_then(|value| value.as_str())
                    .ok_or_else(|| SearchError::Io("missing sort document".into()))?;
                let doc: IndexDoc = serde_json::from_str(raw)
                    .map_err(|error| SearchError::Io(format!("sort document: {error}")))?;
                keyed.push((
                    id.to_string(),
                    sorts
                        .iter()
                        .map(|sort| sort_value(&doc, *sort))
                        .collect::<Vec<_>>(),
                ));
            }
        }
        load_timer.finish(true, loaded);
        keyed.sort_by(|a, b| {
            for (index, sort) in sorts.iter().enumerate() {
                let order = a.1[index].cmp(&b.1[index]);
                let order = if sort.ascending {
                    order
                } else {
                    order.reverse()
                };
                if !order.is_eq() {
                    return order;
                }
            }
            a.0.cmp(&b.0)
        });
        let ids = keyed.into_iter().take(cap).map(|(id, _)| id).collect();
        search_timer.finish(true, loaded);
        Ok(SearchHits { ids, truncated })
    }

    /// The number of documents `query` matches, counted without loading any
    /// stored document and without the [`MAX_HITS`] cap (t50hp-e31). The
    /// sort is ignored.
    pub fn count(&self, query: &SearchQuery) -> Result<u64> {
        let searcher = self.reader.searcher();
        let compiled = compile(&query.expr, &self.fields);
        Ok(searcher.search(&compiled, &Count)? as u64)
    }

    fn reload_reader(&self) -> Result<()> {
        timing::measure(timing::Stage::ReaderReload, 0, || self.reader.reload())?;
        Ok(())
    }

    /// Force any pending writes to be visible to subsequent searches.
    pub fn reload(&self) -> Result<()> {
        let _change = self.unowned_projection.begin();
        self.reload_reader()?;
        Ok(())
    }

    /// The number of live (committed, non-deleted) documents.
    pub fn num_docs(&self) -> u64 {
        self.reader.searcher().num_docs()
    }

    /// Access the underlying Tantivy index (schema introspection/tests).
    pub fn tantivy(&self) -> &TantivyIndex {
        // An escaping raw Index can acquire writers with no observable end.
        // Keep its existing API, but never certify a prepared-result hit again.
        self.unowned_projection.unsupported();
        &self.inner
    }

    /// Scalar only, no Searcher/query operation. None means a direct mutation
    /// is in flight or raw Index ownership cannot be observed safely.
    pub fn unowned_projection_stamp(&self) -> Option<u64> {
        self.unowned_projection.stamp()
    }
}

// ---------------------------------------------------------------------------
// AST → Tantivy query compilation
// ---------------------------------------------------------------------------

/// Replicate Tantivy's `default` tokenizer (split on non-alphanumeric,
/// lowercase, drop tokens > 40 bytes) so query terms match indexed terms.
fn tokenize(s: &str) -> Vec<String> {
    s.split(|c: char| !c.is_alphanumeric())
        .filter(|t| !t.is_empty() && t.len() <= 40)
        .map(|t| t.to_lowercase())
        .collect()
}

fn compile(expr: &Expr, f: &Fields) -> Box<dyn Query> {
    match expr {
        Expr::All => Box::new(AllQuery),
        Expr::Clause(c) => clause_query(c, f),
        Expr::And(children) => {
            let subs = children
                .iter()
                .map(|e| (Occur::Must, compile(e, f)))
                .collect();
            Box::new(BooleanQuery::new(subs))
        }
        Expr::Or(children) => {
            let subs = children
                .iter()
                .map(|e| (Occur::Should, compile(e, f)))
                .collect();
            Box::new(BooleanQuery::new(subs))
        }
        Expr::Not(inner) => negate(compile(inner, f)),
    }
}

/// `NOT q` — a must-not needs a positive clause to select the candidate set.
fn negate(q: Box<dyn Query>) -> Box<dyn Query> {
    Box::new(BooleanQuery::new(vec![
        (Occur::Must, Box::new(AllQuery) as Box<dyn Query>),
        (Occur::MustNot, q),
    ]))
}

fn text_field(f: &Fields, tf: TextField) -> Vec<Field> {
    match tf {
        TextField::From => vec![f.from],
        TextField::To => vec![f.to],
        TextField::Cc => vec![f.cc],
        TextField::Subject => vec![f.subject],
        TextField::Body => vec![f.body],
        TextField::Filename => vec![f.filename],
        TextField::All => vec![f.from, f.to, f.cc, f.subject, f.body, f.filename],
    }
}

fn clause_query(c: &Clause, f: &Fields) -> Box<dyn Query> {
    match c {
        Clause::Text {
            field,
            value,
            phrase,
        } => {
            let tokens = tokenize(value);
            if tokens.is_empty() {
                return Box::new(EmptyQuery);
            }
            fan_out(text_field(f, *field), |fld| {
                field_text_query(fld, &tokens, *phrase)
            })
        }
        Clause::Fuzzy {
            field,
            value,
            distance,
        } => {
            let tokens = tokenize(value);
            if tokens.is_empty() {
                return Box::new(EmptyQuery);
            }
            fan_out(text_field(f, *field), |fld| {
                fuzzy_field_query(fld, &tokens, *distance)
            })
        }
        Clause::Proximity {
            field,
            left,
            right,
            distance,
            ordered,
        } => {
            let left = tokenize(left);
            let right = tokenize(right);
            let ([left], [right]) = (left.as_slice(), right.as_slice()) else {
                return Box::new(EmptyQuery);
            };
            fan_out(text_field(f, *field), |field| {
                let left = Term::from_field_text(field, left);
                let right = Term::from_field_text(field, right);
                if *ordered || left == right {
                    let distance = (*distance).min(query::MAX_PROXIMITY_GAP) as usize;
                    let gaps = (1..=distance + 1)
                        .map(|gap| {
                            let query = PhraseQuery::new_with_offset(vec![
                                (0, left.clone()),
                                (gap, right.clone()),
                            ]);
                            (Occur::Should, Box::new(query) as Box<dyn Query>)
                        })
                        .collect();
                    Box::new(BooleanQuery::new(gaps))
                } else {
                    // Trying both orientations keeps the distance symmetric despite
                    // the phrase scorer's extra cost for a transposition.
                    Box::new(BooleanQuery::new(
                        vec![(left.clone(), right.clone()), (right, left)]
                            .into_iter()
                            .map(|(first, second)| {
                                let mut query = PhraseQuery::new(vec![first, second]);
                                query.set_slop(*distance);
                                (Occur::Should, Box::new(query) as Box<dyn Query>)
                            })
                            .collect(),
                    ))
                }
            })
        }
        Clause::Wildcard { field, value } => {
            let pattern = wildcard_pattern(value);
            if pattern.is_empty() {
                return Box::new(EmptyQuery);
            }
            if value.contains('@')
                && matches!(
                    field,
                    TextField::From | TextField::To | TextField::Cc | TextField::All
                )
            {
                let prefixes = match field {
                    TextField::From => vec!["$mw:address:from:"],
                    TextField::To => vec!["$mw:address:to:"],
                    TextField::Cc => vec!["$mw:address:cc:"],
                    _ => vec!["$mw:address:from:", "$mw:address:to:", "$mw:address:cc:"],
                };
                Box::new(BooleanQuery::new(
                    prefixes
                        .into_iter()
                        .map(|prefix| {
                            (
                                Occur::Should,
                                wildcard_field_query(
                                    f.keywords,
                                    &format!("{}{}", wildcard_pattern(prefix), pattern),
                                ),
                            )
                        })
                        .collect(),
                ))
            } else {
                fan_out(text_field(f, *field), |field| {
                    wildcard_field_query(field, &pattern)
                })
            }
        }
        Clause::FromDomain(domain) => match normalize_sender_domain(domain) {
            Some(domain) => term_query(f.from_domain, &domain),
            None => Box::new(EmptyQuery),
        },
        Clause::MimeMetadata(value) => value.term().map_or_else(
            || Box::new(EmptyQuery) as Box<dyn Query>,
            |term| term_query(f.keywords, &term),
        ),
        Clause::Address { field, value } => {
            let prefix = match field {
                TextField::From => "$mw:address:from:",
                TextField::To => "$mw:address:to:",
                _ => return Box::new(EmptyQuery),
            };
            term_query(
                f.keywords,
                &format!("{prefix}{}", value.trim().to_lowercase()),
            )
        }
        Clause::SelfAddress(_) => Box::new(EmptyQuery),
        Clause::Keyword(kw) => term_query(f.keywords, kw),
        Clause::NotKeyword(kw) => negate(term_query(f.keywords, kw)),
        Clause::Mailbox(m) | Clause::MailboxName(m) => term_query(f.mailbox, m),
        Clause::Metadata { field, present } => {
            let query = match field {
                Metadata::UserLabels => term_query(f.keywords, query::HAS_USER_LABEL),
                Metadata::Snoozed | Metadata::Muted => Box::new(EmptyQuery),
            };
            if *present { query } else { negate(query) }
        }
        Clause::HasAttachment(b) => u64_term(f.has_attachment, u64::from(*b)),
        Clause::Pinned(b) => u64_term(f.pinned, u64::from(*b)),
        Clause::FollowUp => Box::new(BooleanQuery::new(vec![
            (
                Occur::Must,
                Box::new(BooleanQuery::new(vec![
                    (
                        Occur::Should,
                        term_query(f.keywords, query::KW_FOLLOWUP_ACTIVE),
                    ),
                    (Occur::Should, term_query(f.keywords, "$flagged")),
                ])) as Box<dyn Query>,
            ),
            (
                Occur::MustNot,
                term_query(f.keywords, query::KW_FOLLOWUP_COMPLETED),
            ),
        ])),
        Clause::Mention(address) => term_query(
            f.keywords,
            &format!("$mw-mention:{}", address.trim().to_ascii_lowercase()),
        ),
        Clause::HasCalendar(b) => u64_term(f.has_calendar, u64::from(*b)),
        Clause::Bulk(b) => u64_term(f.bulk, u64::from(*b)),
        Clause::CalendarEndAfter(at) => Box::new(RangeQuery::new(
            Bound::Included(Term::from_field_i64(f.calendar_end, *at)),
            Bound::Unbounded,
        )),
        Clause::DateRange { after, before } => {
            let lower = after
                .map(|v| Bound::Included(Term::from_field_i64(f.date, v)))
                .unwrap_or(Bound::Unbounded);
            let upper = before
                .map(|v| Bound::Excluded(Term::from_field_i64(f.date, v)))
                .unwrap_or(Bound::Unbounded);
            if matches!(
                (lower.as_ref(), upper.as_ref()),
                (Bound::Unbounded, Bound::Unbounded)
            ) {
                return Box::new(EmptyQuery);
            }
            Box::new(RangeQuery::new(lower, upper))
        }
        Clause::SizeRange { larger, smaller } => {
            let lower = larger
                .map(|v| Bound::Excluded(Term::from_field_u64(f.size, v)))
                .unwrap_or(Bound::Unbounded);
            let upper = smaller
                .map(|v| Bound::Excluded(Term::from_field_u64(f.size, v)))
                .unwrap_or(Bound::Unbounded);
            if matches!(
                (lower.as_ref(), upper.as_ref()),
                (Bound::Unbounded, Bound::Unbounded)
            ) {
                return Box::new(EmptyQuery);
            }
            Box::new(RangeQuery::new(lower, upper))
        }
        Clause::IdSet(set) => {
            if set.is_empty() {
                return Box::new(EmptyQuery);
            }
            let ids: Vec<&str> = set.ids().iter().map(String::as_str).collect();
            list_projection::projection_id_query(f.stable_id, &ids)
        }
        Clause::Account(account) => term_query(f.account_id, account),
    }
}

/// Fan a per-field query builder across one or more fields: a single field
/// yields that query directly; several (the `TextField::All` set) are OR'd.
fn fan_out(fields: Vec<Field>, mut make: impl FnMut(Field) -> Box<dyn Query>) -> Box<dyn Query> {
    let mut per_field: Vec<(Occur, Box<dyn Query>)> = fields
        .into_iter()
        .map(|fld| (Occur::Should, make(fld)))
        .collect();
    if per_field.len() == 1 {
        per_field.pop().expect("len == 1").1
    } else {
        Box::new(BooleanQuery::new(per_field))
    }
}

fn field_text_query(field: Field, tokens: &[String], phrase: bool) -> Box<dyn Query> {
    if phrase && tokens.len() > 1 {
        let terms = tokens
            .iter()
            .map(|t| Term::from_field_text(field, t))
            .collect();
        Box::new(PhraseQuery::new(terms))
    } else if tokens.len() == 1 {
        Box::new(TermQuery::new(
            Term::from_field_text(field, &tokens[0]),
            IndexRecordOption::WithFreqs,
        ))
    } else {
        // Multiple tokens, not a phrase: require all (AND).
        let subs = tokens
            .iter()
            .map(|t| {
                (
                    Occur::Must,
                    Box::new(TermQuery::new(
                        Term::from_field_text(field, t),
                        IndexRecordOption::WithFreqs,
                    )) as Box<dyn Query>,
                )
            })
            .collect();
        Box::new(BooleanQuery::new(subs))
    }
}

/// Typo-tolerant query for one field: a `FuzzyTermQuery` per token (usually a
/// single token), AND'd together. Transpositions count as one edit.
fn fuzzy_field_query(field: Field, tokens: &[String], distance: u8) -> Box<dyn Query> {
    let fuzzy = |t: &str| -> Box<dyn Query> {
        Box::new(FuzzyTermQuery::new(
            Term::from_field_text(field, t),
            distance,
            true,
        ))
    };
    if tokens.len() == 1 {
        fuzzy(&tokens[0])
    } else {
        let subs = tokens
            .iter()
            .map(|t| (Occur::Must, fuzzy(t)))
            .collect::<Vec<_>>();
        Box::new(BooleanQuery::new(subs))
    }
}

/// Translate a user wildcard term into a Tantivy `RegexQuery` pattern that
/// matches a whole indexed term: `*` becomes `.*`, repeated
/// wildcards collapse, letters are lowercased and punctuation is escaped.
/// Address fields retain punctuation; ordinary text fields remain tokenized.
fn wildcard_pattern(value: &str) -> String {
    let mut out = String::new();
    let mut previous_star = false;
    for c in value.chars() {
        if c == '*' {
            if !previous_star {
                out.push_str(".*");
            }
            previous_star = true;
        } else {
            previous_star = false;
            if c.is_alphanumeric() {
                out.extend(c.to_lowercase());
            } else {
                out.push('\\');
                out.push(c);
            }
        }
    }
    out
}

/// Prefix/wildcard query for one field. A malformed pattern (rejected by the
/// FST regex compiler) degrades to an empty match rather than an error.
fn wildcard_field_query(field: Field, pattern: &str) -> Box<dyn Query> {
    match RegexQuery::from_pattern(pattern, field) {
        Ok(q) => Box::new(q),
        Err(_) => Box::new(EmptyQuery),
    }
}

fn term_query(field: Field, value: &str) -> Box<dyn Query> {
    Box::new(TermQuery::new(
        Term::from_field_text(field, value),
        IndexRecordOption::Basic,
    ))
}

/// Remove the files of a Tantivy index from `data_dir`, and nothing else: the
/// two meta files, Tantivy's lock files and segment files (`<32 hex>.<ext>`,
/// `<32 hex>.<n>.del`). Used when the index on disk has an older schema (t78).
fn clear_index_files(data_dir: &Path) -> Result<()> {
    fn is_segment_file(name: &str) -> bool {
        let (stem, _) = name.split_once('.').unwrap_or((name, ""));
        stem.len() == 32 && stem.bytes().all(|b| b.is_ascii_hexdigit()) && name.len() > 33
    }
    for entry in std::fs::read_dir(data_dir)? {
        let entry = entry?;
        if !entry.file_type()?.is_file() {
            continue;
        }
        let name = entry.file_name();
        let Some(name) = name.to_str() else { continue };
        let ours = name == "meta.json"
            || name == ".managed.json"
            || (name.starts_with(".tantivy-") && name.ends_with(".lock"))
            || is_segment_file(name);
        if ours {
            std::fs::remove_file(entry.path())?;
        }
    }
    Ok(())
}

fn u64_term(field: Field, value: u64) -> Box<dyn Query> {
    Box::new(TermQuery::new(
        Term::from_field_u64(field, value),
        IndexRecordOption::Basic,
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn store_order_reads_preserve_rank_cap_and_compound_ties() {
        let make_doc = |i: i64| {
            let date = i * 59 % 257;
            let mut item = doc(&format!("id-{date:03}"), "Report", "alice@example.com");
            item.date = date;
            item.size = (date % 3) as u64;
            item
        };
        let index = Index::open_in_ram_from_documents((0..130).map(make_doc)).unwrap();
        index
            .upsert_batch(&(130..257).map(make_doc).collect::<Vec<_>>())
            .unwrap();
        for limit in [1, 127, 128, 200, 257, 300] {
            let hits = index.search_hits(&SearchQuery::all(), limit).unwrap();
            let expected: Vec<_> = (0..257)
                .rev()
                .take(limit)
                .map(|d| format!("id-{d:03}"))
                .collect();
            assert_eq!(hits.ids, expected);
            assert_eq!(hits.truncated, limit < 257);
        }
        let query = SearchQuery::all().with_sort(Sort {
            field: SortField::Size,
            ..Sort::default()
        });
        let hits = index
            .search_hits_ordered(&query, 123, &[Sort::received_desc()])
            .unwrap();
        let mut dates: Vec<_> = (0..257).collect();
        dates.sort_by_key(|d| std::cmp::Reverse((d % 3, *d)));
        let expected: Vec<_> = dates
            .into_iter()
            .take(123)
            .map(|d| format!("id-{d:03}"))
            .collect();
        assert_eq!(hits.ids, expected);
        assert!(hits.truncated);
    }

    #[test]
    fn id_only_reads_never_treat_another_stored_field_as_an_id() {
        let index = Index::open_in_ram().unwrap();
        {
            let mut writer = index.lock_writer().unwrap();
            for id in [None, Some("actual-id")] {
                let mut td = TantivyDocument::default();
                td.add_text(index.fields.doc_json, "not-an-id");
                if let Some(id) = id {
                    td.add_text(index.fields.stable_id, id);
                }
                writer.add_document(td).unwrap();
            }
            index.commit_writer(&mut writer).unwrap();
        }
        index.reload_reader().unwrap();
        assert_eq!(
            index.search_hits(&SearchQuery::all(), 2).unwrap().ids,
            ["actual-id"]
        );
    }

    #[test]
    #[ignore = "cargo test -p mw-search --lib benchmark_hit_locality -- --ignored --nocapture"]
    fn benchmark_hit_locality() {
        let index = Index::open_in_ram_from_documents((0..4096).map(|i| {
            let mut item = doc(&i.to_string(), "Report", "alice@example.com");
            item.date = i * 1597 % 4096;
            item.size = i as u64;
            item.body = format!("Quarterly sales report for division {i}. ").repeat(48);
            item
        }))
        .unwrap();
        let searcher = index.reader.searcher();
        for field in [SortField::ReceivedAt, SortField::Size] {
            let query = SearchQuery::all().with_sort(Sort {
                field,
                ..Sort::received_desc()
            });
            let expected = index.search_hits(&query, 4096).unwrap().ids;
            assert_eq!(expected.len(), 4096);
            let before = searcher.doc_store_cache_stats();
            let mut times = Vec::new();
            for _ in 0..7 {
                let start = std::time::Instant::now();
                let hits = index.search_hits(&query, 4096).unwrap();
                times.push(start.elapsed());
                assert_eq!(hits.ids, expected);
            }
            times.sort();
            let misses = searcher.doc_store_cache_stats().cache_misses - before.cache_misses;
            eprintln!(
                "{field:?} median {:?}, {} misses/search",
                times[3],
                misses / 7
            );
        }
    }

    #[test]
    fn encrypted_index_migrates_reopens_and_rejects_tampering() {
        let dir = std::env::temp_dir().join(format!(
            "mw-sealed-search-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let key = mw_store::ServerKey::generate();
        {
            let index = Index::open(&dir).unwrap();
            index
                .upsert(&doc("secret", "uniquesecretphrase", "person@example.org"))
                .unwrap();
        }
        {
            let index = Index::open_sealed(&dir, key.clone()).unwrap();
            assert_eq!(
                index
                    .search(&parse_query("uniquesecretphrase").unwrap(), 10)
                    .unwrap(),
                vec!["secret"]
            );
        }
        for entry in std::fs::read_dir(&dir).unwrap().flatten() {
            let name = entry.file_name().to_string_lossy().into_owned();
            if name.ends_with(".lock") {
                continue;
            }
            let bytes = std::fs::read(entry.path()).unwrap();
            assert!(bytes.starts_with(b"MWB1"), "{name}");
            assert!(!bytes.windows(18).any(|w| w == b"uniquesecretphrase"));
        }
        assert!(Index::open_sealed(&dir, mw_store::ServerKey::generate()).is_err());
        {
            let index = Index::open_sealed(&dir, key.clone()).unwrap();
            assert_eq!(
                index
                    .search(&parse_query("uniquesecretphrase").unwrap(), 10)
                    .unwrap(),
                vec!["secret"]
            );
        }
        let path = dir.join("meta.json");
        let mut bytes = std::fs::read(&path).unwrap();
        let last = bytes.len() - 1;
        bytes[last] ^= 1;
        std::fs::write(path, bytes).unwrap();
        assert!(Index::open_sealed(&dir, key).is_err());
        assert!(dir.starts_with(std::env::temp_dir()));
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn sender_domain_matches_only_exact_address_domains_and_composes() {
        let idx = Index::open_in_ram().unwrap();
        let mut docs = Vec::new();
        for (id, domain) in [
            ("exact", "Example.ORG"),
            ("sub", "sub.example.org"),
            ("suffix", "example.org.evil"),
            ("prefix", "evil-example.org"),
            ("other", "elsewhere.org"),
        ] {
            let mut document = doc(id, "report", "pretend@example.org real@elsewhere.org");
            document.from_domains = vec![domain.into()];
            docs.push(document);
        }
        idx.upsert_batch(&docs).unwrap();
        let run = |query| idx.search(&parse_query(query).unwrap(), 100).unwrap();
        assert_eq!(run("from-domain:example.org"), vec!["exact"]);
        assert_eq!(run("from-domain:EXAMPLE.ORG subject:report"), vec!["exact"]);
        assert_eq!(
            run("from-domain:example.org -subject:report"),
            Vec::<String>::new()
        );
        let mut either = run("from-domain:example.org OR from-domain:elsewhere.org");
        either.sort();
        assert_eq!(either, vec!["exact", "other"]);
    }

    fn doc(id: &str, subject: &str, from: &str) -> IndexDoc {
        IndexDoc {
            stable_id: id.to_string(),
            account_id: "acct".to_string(),
            mailbox_id: "INBOX".to_string(),
            from: from.to_string(),
            subject: subject.to_string(),
            body: subject.to_string(),
            ..IndexDoc::default()
        }
    }

    fn seeded() -> Index {
        let idx = Index::open_in_ram().expect("open ram index");
        idx.upsert_batch(&[
            doc("m1", "Quarterly report ready", "alice@example.com"),
            doc("m2", "Project status update", "bob@acme.org"),
            doc("m3", "Lunch on Friday", "carol@vendor.net"),
        ])
        .expect("index");
        idx
    }

    #[test]
    fn account_scoped_delete_count_and_listing() {
        let idx = Index::open_in_ram().expect("open ram index");
        let of = |id: &str, account: &str, mailbox: &str| IndexDoc {
            account_id: account.to_string(),
            mailbox_id: mailbox.to_string(),
            ..doc(id, "Quarterly report ready", "alice@example.com")
        };
        idx.upsert_batch(&[
            of("a1", "acct-a", "mb1"),
            of("a2", "acct-a", "mb-gone"),
            of("b1", "acct-b", "mb1"),
        ])
        .expect("index");
        assert_eq!(idx.account_doc_count("acct-a").unwrap(), 2);
        assert_eq!(idx.account_doc_count("acct-b").unwrap(), 1);
        assert_eq!(idx.indexed_account_ids().unwrap(), ["acct-a", "acct-b"]);
        let mut ids = idx.account_stable_ids("acct-a").unwrap();
        ids.sort();
        assert_eq!(ids, ["a1", "a2"]);

        // One commit for the whole account, whatever mailbox a document names.
        let before = commit_count();
        assert_eq!(idx.delete_account("acct-a").unwrap(), 2);
        assert_eq!(commit_count() - before, 1);
        assert_eq!(idx.account_doc_count("acct-a").unwrap(), 0);
        assert!(idx.fetch_doc("a2").unwrap().is_none());
        // The other account is untouched, and an absent account commits nothing.
        assert_eq!(idx.account_doc_count("acct-b").unwrap(), 1);
        assert_eq!(idx.indexed_account_ids().unwrap(), ["acct-b"]);
        // An account whose documents are deleted without a merge is not listed
        // either, though its term is still in the segment's dictionary.
        idx.delete_batch(&["b1".to_string()]).unwrap();
        assert!(idx.indexed_account_ids().unwrap().is_empty());
        idx.upsert(&of("b2", "acct-b", "mb1")).unwrap();
        assert_eq!(idx.indexed_account_ids().unwrap(), ["acct-b"]);
        let before = commit_count();
        assert_eq!(idx.delete_account("acct-a").unwrap(), 0);
        assert_eq!(commit_count() - before, 0);
    }

    /// Every byte of every file under `dir`.
    fn dir_bytes(dir: &std::path::Path) -> Vec<u8> {
        let mut out = Vec::new();
        for entry in std::fs::read_dir(dir).unwrap() {
            let path = entry.unwrap().path();
            if path.is_file() {
                out.extend(std::fs::read(&path).unwrap_or_default());
            }
        }
        out
    }

    fn has(haystack: &[u8], needle: &str) -> bool {
        haystack
            .windows(needle.len())
            .any(|w| w == needle.as_bytes())
    }

    #[test]
    fn delete_account_removes_the_accounts_text_from_the_directory() {
        let dir = std::env::temp_dir().join(format!(
            "mw-search-purge-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let idx = Index::open(&dir).expect("open disk index");
        let of = |id: &str, account: &str, subject: &str| IndexDoc {
            account_id: account.to_string(),
            ..doc(id, subject, "alice@example.com")
        };
        // Two accounts in one commit, so they share a segment, and the account
        // being deleted is a small part of it: the case a plain delete leaves on
        // disk, because one deleted document in twenty-one is below the ratio at
        // which Tantivy merges a segment on its own.
        let mut docs = vec![of("a1", "acct-a", "zqxjkvalpha report")];
        for i in 0..20 {
            docs.push(of(&format!("b{i}"), "acct-b", "wpfhgybravo report"));
        }
        idx.upsert_batch(&docs).expect("index");
        let before = dir_bytes(&dir);
        assert!(
            has(&before, "zqxjkvalpha"),
            "the scan can find indexed text"
        );
        assert!(has(&before, "wpfhgybravo"));

        assert_eq!(idx.delete_account("acct-a").unwrap(), 1);

        let after = dir_bytes(&dir);
        assert!(
            !has(&after, "zqxjkvalpha"),
            "the deleted account's text is gone"
        );
        assert!(has(&after, "wpfhgybravo"), "the other account's is not");
        assert_eq!(idx.account_doc_count("acct-b").unwrap(), 20);
        assert!(idx.fetch_doc("b1").unwrap().is_some());

        drop(idx);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn delete_batch_commits_once() {
        let idx = seeded();
        let before = commit_count();
        idx.delete_batch(&["m1".to_string(), "m3".to_string(), "absent".to_string()])
            .unwrap();
        assert_eq!(commit_count() - before, 1);
        assert_eq!(idx.num_docs(), 1);
        assert!(idx.fetch_doc("m2").unwrap().is_some());
        let before = commit_count();
        idx.delete_batch(&[]).unwrap();
        assert_eq!(commit_count() - before, 0);
    }

    fn find(idx: &Index, q: &str) -> Vec<String> {
        let query = parse_query(q).expect("parse");
        let mut ids = idx.search(&query, 0).expect("search");
        ids.sort();
        ids
    }

    #[test]
    fn fuzzy_tolerates_a_typo() {
        let idx = seeded();
        // One-edit typo (`reprot` -> `report`) still matches.
        assert_eq!(find(&idx, "subject:reprot~"), vec!["m1".to_string()]);
        // A transposition counts as a single edit.
        assert_eq!(find(&idx, "subject:qaurterly~"), vec!["m1".to_string()]);
        // Two edits need an explicit distance.
        assert_eq!(find(&idx, "subject:proejct~2"), vec!["m2".to_string()]);
        // Distance 0 is exact: the typo no longer matches.
        assert!(find(&idx, "subject:reprot~0").is_empty());
    }

    #[test]
    fn wildcard_matches_prefix_and_middle() {
        let idx = seeded();
        // Prefix.
        assert_eq!(find(&idx, "subject:proj*"), vec!["m2".to_string()]);
        // Trailing-wildcard prefix on a field operator.
        assert_eq!(find(&idx, "from:ali*"), vec!["m1".to_string()]);
        // `*` in the middle of a term.
        assert_eq!(find(&idx, "subject:qu*ly"), vec!["m1".to_string()]);
        // Bare-term wildcard fans across all text fields.
        assert_eq!(find(&idx, "quarter*"), vec!["m1".to_string()]);
    }

    #[test]
    fn exact_terms_still_match() {
        let idx = seeded();
        assert_eq!(find(&idx, "subject:report"), vec!["m1".to_string()]);
        assert!(find(&idx, "subject:reprot").is_empty());
        assert_eq!(find(&idx, "subject:project"), vec!["m2".to_string()]);
    }

    #[test]
    fn attachment_text_is_searchable_via_body() {
        let idx = Index::open_in_ram().expect("open ram index");
        let mut d = doc("a1", "Invoice", "biller@example.com");
        d.attachment_text = "netsuite purchaseorder 4471 grand total".to_string();
        idx.upsert(&d).expect("index");
        // A term that appears ONLY in the attachment text still matches.
        assert_eq!(find(&idx, "purchaseorder"), vec!["a1".to_string()]);
        assert_eq!(find(&idx, "body:netsuite"), vec!["a1".to_string()]);
        // A term in neither body nor attachment does not match.
        assert!(find(&idx, "unrelatedterm").is_empty());
    }

    /// 26.20 t22-e2 (V9). The cap is reported, not hidden.
    ///
    /// [`MAX_HITS`] is 100 000, so proving the *production* cap here would mean
    /// indexing 100 001 documents in a unit test. The mechanism under test is
    /// not the constant — it is "collect one past the cap and report whether it
    /// arrived" — and that mechanism is identical for any cap, so this drives it
    /// through the explicit `limit`, which takes the same code path with a
    /// smaller number. The `limit == 0` leg then pins that an *uncapped* search
    /// over a corpus far below `MAX_HITS` reports `truncated: false`, which is
    /// the half a caller depends on to publish a total at all.
    #[test]
    fn a_capped_search_says_it_was_capped() {
        let idx = seeded(); // 3 documents

        // Cap binding: 2 of 3 asked for, one more matched.
        let all = SearchQuery {
            raw: String::new(),
            expr: Expr::All,
            sort: Sort::received_desc(),
        };
        let two = idx.search_hits(&all, 2).expect("search");
        assert_eq!(two.ids.len(), 2, "the cap is honoured");
        assert!(
            two.truncated,
            "a third document matched and was not returned — a caller publishing \
             ids.len() as a total would be publishing 2 for a corpus of 3"
        );

        // Cap exactly reached but NOT binding: 3 of 3. This is the boundary the
        // lookahead exists to get right — `ids.len() == cap` alone cannot tell
        // these two cases apart, which is why the probe asks for cap + 1.
        let three = idx.search_hits(&all, 3).expect("search");
        assert_eq!(three.ids.len(), 3);
        assert!(
            !three.truncated,
            "exactly `cap` matches is a complete result, not a truncated one"
        );

        // Uncapped over a small corpus: complete, and safe to count.
        let unbounded = idx.search_hits(&all, 0).expect("search");
        assert_eq!(unbounded.ids.len(), 3);
        assert!(!unbounded.truncated);

        // The legacy signature returns exactly the capped ids and nothing about
        // the cap — which is precisely why V9 was invisible.
        assert_eq!(idx.search(&all, 2).expect("search"), two.ids);
    }

    fn temp_dir(tag: &str) -> std::path::PathBuf {
        std::env::temp_dir().join(format!(
            "mw-search-{tag}-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ))
    }

    fn calendar(end_utc: i64) -> Option<CalendarHint> {
        Some(CalendarHint {
            method: Some("REQUEST".into()),
            title: "Review".into(),
            start: "2026-11-03T10:00:00".into(),
            end_utc: Some(end_utc),
            events: 1,
            ..Default::default()
        })
    }

    /// t78: `has:calendar`, `HasCalendar(false)` and the upcoming bound, and
    /// the hint survives a relocate (rebuilt from `doc_json`).
    #[test]
    fn calendar_clauses_select_calendar_documents() {
        let idx = Index::open_in_ram().unwrap();
        idx.upsert_batch(&[
            IndexDoc {
                calendar: calendar(2_000),
                ..doc("past", "Old", "a@x")
            },
            IndexDoc {
                calendar: calendar(i64::MAX),
                ..doc("weekly", "Standup", "a@x")
            },
            doc("plain", "invite.ics mentioned", "a@x"),
        ])
        .unwrap();
        assert_eq!(find(&idx, "has:calendar"), vec!["past", "weekly"]);
        assert_eq!(find(&idx, "has:invitation"), vec!["past", "weekly"]);
        let run = |expr: Expr| {
            let mut ids = idx
                .search(
                    &SearchQuery {
                        raw: String::new(),
                        expr,
                        sort: Sort::default(),
                    },
                    0,
                )
                .unwrap();
            ids.sort();
            ids
        };
        assert_eq!(run(Expr::Clause(Clause::HasCalendar(false))), vec!["plain"]);
        assert_eq!(
            run(Expr::Clause(Clause::CalendarEndAfter(3_000))),
            vec!["weekly"]
        );
        assert_eq!(
            run(Expr::Clause(Clause::CalendarEndAfter(1_000))),
            vec!["past", "weekly"]
        );
        idx.relocate("weekly", "elsewhere").unwrap();
        assert_eq!(
            idx.fetch_doc("weekly").unwrap().unwrap().calendar,
            calendar(i64::MAX)
        );
        assert_eq!(
            run(Expr::Clause(Clause::HasCalendar(true))),
            vec!["past", "weekly"]
        );
    }

    /// t78: an index written under the schema before the calendar fields is
    /// cleared and reopened under the current one, rather than refusing to
    /// open (which kept the server's index in RAM on every start). Files that
    /// are not Tantivy's stay.
    #[test]
    fn an_index_with_an_older_schema_is_cleared_and_reopened() {
        let dir = temp_dir("schema");
        std::fs::create_dir_all(&dir).unwrap();
        {
            let mut sb = Schema::builder();
            let id = sb.add_text_field("stable_id", STRING | STORED);
            let old = TantivyIndex::create_in_dir(&dir, sb.build()).unwrap();
            let mut w: IndexWriter = old.writer(15_000_000).unwrap();
            let mut td = TantivyDocument::default();
            td.add_text(id, "old");
            w.add_document(td).unwrap();
            w.commit().unwrap();
        }
        std::fs::write(dir.join("notes.txt"), b"keep").unwrap();
        let idx = Index::open(&dir).expect("an older schema reopens");
        assert_eq!(
            idx.num_docs(),
            0,
            "the old documents are gone; the engine refills it"
        );
        idx.upsert(&IndexDoc {
            calendar: calendar(5),
            ..doc("new", "Hi", "a@x")
        })
        .unwrap();
        assert_eq!(find(&idx, "has:calendar"), vec!["new"]);
        drop(idx);
        assert!(dir.join("notes.txt").exists());
        // Reopening the current schema keeps what it holds.
        let again = Index::open(&dir).unwrap();
        assert_eq!(again.num_docs(), 1);
        drop(again);
        let _ = std::fs::remove_dir_all(&dir);
    }
    /// t94: the list/bulk header signal is stored on the document and backs the
    /// engine-built `Bulk` clause; it survives a relocation.
    #[test]
    fn list_signal_is_stored_and_selects_bulk_documents() {
        let idx = Index::open_in_ram().unwrap();
        idx.upsert(&IndexDoc {
            list_signal: Some("list-unsubscribe".into()),
            ..doc("news", "Weekly", "news@shop.example")
        })
        .unwrap();
        idx.upsert(&doc("person", "Lunch", "ana@example.net"))
            .unwrap();
        let run = |expr: Expr| {
            idx.search(
                &SearchQuery {
                    raw: String::new(),
                    expr,
                    sort: Sort::default(),
                },
                0,
            )
            .unwrap()
        };
        assert_eq!(run(Expr::Clause(Clause::Bulk(true))), vec!["news"]);
        assert_eq!(run(Expr::Clause(Clause::Bulk(false))), vec!["person"]);
        idx.relocate("news", "elsewhere").unwrap();
        assert_eq!(
            idx.fetch_doc("news")
                .unwrap()
                .unwrap()
                .list_signal
                .as_deref(),
            Some("list-unsubscribe")
        );
        assert_eq!(idx.fetch_doc("person").unwrap().unwrap().list_signal, None);
    }

    /// t94: an index written under the t78 schema (no `bulk` field) is stale
    /// too, so it is cleared and refilled from the store: the backfill.
    #[test]
    fn an_index_without_the_bulk_field_is_cleared() {
        let dir = temp_dir("schema-t94");
        std::fs::create_dir_all(&dir).unwrap();
        {
            let (schema, _) = build_schema();
            let mut sb = Schema::builder();
            for (_, entry) in schema.fields() {
                if entry.name() != "bulk" {
                    sb.add_field(entry.clone());
                }
            }
            let old = TantivyIndex::create_in_dir(&dir, sb.build()).unwrap();
            let mut w: IndexWriter = old.writer(15_000_000).unwrap();
            w.commit().unwrap();
        }
        let idx = Index::open(&dir).expect("a t78 index reopens");
        assert!(idx.inner.schema().get_field("bulk").is_ok());
        drop(idx);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn sender_domain_schema_upgrade_clears_old_documents_then_accepts_backfill() {
        let dir = temp_dir("schema-sender-domain");
        std::fs::create_dir_all(&dir).unwrap();
        {
            let (schema, _) = build_schema();
            let mut builder = Schema::builder();
            for (_, entry) in schema.fields() {
                if entry.name() != "from_domain" {
                    builder.add_field(entry.clone());
                }
            }
            let old = TantivyIndex::create_in_dir(&dir, builder.build()).unwrap();
            let mut writer: IndexWriter = old.writer(15_000_000).unwrap();
            let mut document = TantivyDocument::default();
            document.add_text(old.schema().get_field("stable_id").unwrap(), "old");
            writer.add_document(document).unwrap();
            writer.commit().unwrap();
        }
        let idx = Index::open(&dir).unwrap();
        assert_eq!(idx.num_docs(), 0);
        let mut rebuilt = doc("rebuilt", "report", "alice@example.org");
        rebuilt.from_domains = vec!["example.org".into()];
        idx.upsert(&rebuilt).unwrap();
        assert_eq!(find(&idx, "from-domain:example.org"), vec!["rebuilt"]);
        drop(idx);
        let reopened = Index::open(&dir).unwrap();
        assert_eq!(find(&reopened, "from-domain:example.org"), vec!["rebuilt"]);
        drop(reopened);
        let _ = std::fs::remove_dir_all(&dir);
    }

    /// t50hp-e31: the engine-built id-set and account clauses select exactly
    /// their documents, under AND, OR and NOT, on both sides of the small/large
    /// id-set threshold; Count equals the uncapped hit count and loads no
    /// stored document.
    #[test]
    fn id_set_and_account_clauses_select_exactly_and_count_matches() {
        let idx = Index::open_in_ram().unwrap();
        let mut docs = Vec::new();
        for i in 0..80 {
            docs.push(IndexDoc {
                account_id: if i % 2 == 0 {
                    "acct-a".into()
                } else {
                    "acct-b".into()
                },
                date: i,
                ..doc(
                    &format!("m{i:02}"),
                    if i % 3 == 0 { "alpha" } else { "beta" },
                    "x@example.org",
                )
            });
        }
        idx.upsert_batch(&docs).unwrap();
        let q = |expr: Expr| SearchQuery {
            raw: String::new(),
            expr,
            sort: Sort::default(),
        };
        let run = |expr: Expr| {
            let mut ids = idx.search(&q(expr), 0).unwrap();
            ids.sort();
            ids
        };
        let ids = |range: std::ops::Range<i64>| -> Vec<String> {
            range.map(|i| format!("m{i:02}")).collect()
        };
        let set = |v: Vec<String>| Expr::Clause(Clause::IdSet(IdSet::new(v)));
        let account = |a: &str| Expr::Clause(Clause::Account(a.into()));
        let text = |v: &str| {
            Expr::Clause(Clause::Text {
                field: TextField::Subject,
                value: v.into(),
                phrase: false,
            })
        };
        // Small (<= 32, OR of terms) and large (term set) forms.
        for n in [0i64, 1, 5, 32, 33, 60] {
            let want = ids(0..n);
            assert_eq!(run(set(want.clone())), want, "{n} ids");
            assert_eq!(idx.count(&q(set(want.clone()))).unwrap(), n as u64);
        }
        // Unknown ids and duplicates are harmless.
        assert_eq!(
            run(set(vec!["m01".into(), "m01".into(), "nope".into()])),
            vec!["m01"]
        );
        // Under AND / OR / NOT, with the account term.
        let first40 = ids(0..40);
        let in_a: Vec<String> = (0..40)
            .filter(|i| i % 2 == 0)
            .map(|i| format!("m{i:02}"))
            .collect();
        assert_eq!(
            run(Expr::And(vec![account("acct-a"), set(first40.clone())])),
            in_a
        );
        let alpha_or_set: Vec<String> = {
            let mut v: Vec<String> = (0..80)
                .filter(|i| i % 3 == 0 || *i < 2)
                .map(|i| format!("m{i:02}"))
                .collect();
            v.sort();
            v
        };
        assert_eq!(
            run(Expr::Or(vec![text("alpha"), set(ids(0..2))])),
            alpha_or_set
        );
        let not_set: Vec<String> = ids(40..80);
        assert_eq!(run(Expr::Not(Box::new(set(first40.clone())))), not_set);
        assert_eq!(
            run(Expr::And(vec![
                account("acct-b"),
                Expr::Not(Box::new(set(first40)))
            ])),
            (40..80)
                .filter(|i| i % 2 == 1)
                .map(|i| format!("m{i:02}"))
                .collect::<Vec<_>>()
        );
        assert!(run(account("acct-none")).is_empty());
        assert!(run(set(Vec::new())).is_empty());
        assert_eq!(run(Expr::Not(Box::new(set(Vec::new())))).len(), 80);
        // Count: equal to the hit count, no document loads.
        let before = idx.doc_fetch_count();
        let (_, _, hits_before) = write_and_hit_counts();
        assert_eq!(idx.count(&q(account("acct-a"))).unwrap(), 40);
        assert_eq!(idx.count(&q(Expr::All)).unwrap(), 80);
        assert_eq!(idx.count(&q(Expr::Not(Box::new(Expr::All)))).unwrap(), 0);
        assert_eq!(idx.doc_fetch_count(), before);
        assert_eq!(write_and_hit_counts().2, hits_before);
        assert_eq!(
            format!("{:?}", IdSet::new(vec!["secret-id".into()])),
            "IdSet(1 ids)"
        );
    }
}

#[cfg(test)]
#[path = "address_glob_tests.rs"]
mod address_glob_tests;
