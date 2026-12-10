// Minimal hand-authored JMAP (RFC 8620/8621) types for the surface Mailwoman V0 uses.
// Mirrors what mw-jmap emits; intentionally partial.

export type Id = string;
export type UtcDate = string;

/** Standard JMAP capability URNs used by V0. */
export const CAP_CORE = 'urn:ietf:params:jmap:core';
export const CAP_MAIL = 'urn:ietf:params:jmap:mail';
export const CAP_SUBMISSION = 'urn:ietf:params:jmap:submission';
export const CAP_MAIL_RELATIONS = 'urn:mailwoman:params:jmap:mail-relations';

export interface Account {
  name: string;
  isPersonal: boolean;
  isReadOnly: boolean;
  accountCapabilities: Record<string, unknown>;
}

export interface JmapSession {
  capabilities: Record<string, unknown>;
  accounts: Record<Id, Account>;
  primaryAccounts: Record<string, Id>;
  username: string;
  apiUrl: string;
  downloadUrl: string;
  uploadUrl: string;
  eventSourceUrl: string;
  state: string;
}

export interface EmailAddress {
  name: string | null;
  email: string;
}

export interface EmailBodyPart {
  name?:string|null;
  cid?:string|null;
  disposition?:string|null;
  subParts?:EmailBodyPart[];
  partId: string | null;
  blobId: string | null;
  size: number;
  type: string;
  charset?: string | null;
}

export interface EmailBodyValue {
  value: string;
  isEncodingProblem?: boolean;
  isTruncated?: boolean;
}

export interface Mailbox {
  /** Native upstream path for owned special-folder configuration. */
  mailwomanUpstreamName?: string;
  /** The full upstream path in readable form (modified UTF-7 decoded, t92). */
  mailwomanPath?: string;
  id: Id;
  name: string;
  parentId: Id | null;
  role: string | null;
  sortOrder: number;
  totalEmails: number;
  unreadEmails: number;
  /** RFC 8621 section 2: whether the folder is subscribed. */
  isSubscribed?: boolean;
  /** Set on a saved-search / search folder (V2 §2.1); absent on real mailboxes. */
  mailwomanSearchQuery?: string;
  /** RFC 8621 §2 `myRights` (read for Rename, t65, and Empty folder, t45). */
  myRights?: MailboxRights;
}

export interface MailboxRights {
  mayReadItems?: boolean;
  mayAddItems?: boolean;
  mayRemoveItems?: boolean;
  maySetSeen?: boolean;
  maySetKeywords?: boolean;
  mayCreateChild?: boolean;
  mayRename?: boolean;
  mayDelete?: boolean;
  maySubmit?: boolean;
}

export interface Email {
  id: Id;
  /** The raw RFC 5322 message blob (for EML export / download). */
  blobId?: Id;
  mailboxIds: Record<Id, boolean>;
  from: EmailAddress[] | null;
  to: EmailAddress[] | null;
  /** `Cc`, `Bcc` and `Reply-To`. Available on list rows when header
   *  preloading is enabled, and always requested for the open message. */
  cc?: EmailAddress[] | null;
  bcc?: EmailAddress[] | null;
  replyTo?: EmailAddress[] | null;
  subject: string | null;
  receivedAt: UtcDate;
  /** The `Date` header, when the message has a readable one. */
  sentAt?: UtcDate | null;
  /** `Message-ID`, `In-Reply-To` and `References` as lists of ids without
   *  angle brackets (RFC 8621 §4.1.2.3). `null` when the header is absent or
   *  is not a list of ids; the key itself is absent on a message the engine
   *  stored before it returned these. */
  messageId?: string[] | null;
  inReplyTo?: string[] | null;
  references?: string[] | null;
  /** Delivery headers (`header:<Name>:asAddresses:all`): one address list per
   *  instance of the header, newest first. Included when preloading headers. */
  'header:Delivered-To:asAddresses:all'?: EmailAddress[][] | null;
  'header:X-Original-To:asAddresses:all'?: EmailAddress[][] | null;
  'header:Envelope-To:asAddresses:all'?: EmailAddress[][] | null;
  'header:X-Forwarded-To:asAddresses:all'?: EmailAddress[][] | null;
  'header:Resent-To:asAddresses:all'?: EmailAddress[][] | null;
  /** Optional message headers as text (`OPTIONAL_HEADER_PROPERTIES`); null when absent. */
  'header:Expires:asText'?: string | null;
  'header:Expiry-Date:asText'?: string | null;
  'header:Reply-By:asText'?: string | null;
  'header:Sensitivity:asText'?: string | null;
  'header:Supersedes:asText'?: string | null;
  /** Native MIME reports null when a message has no readable body text. */
  preview: string | null;
  htmlBody?: EmailBodyPart[];
  textBody?: EmailBodyPart[];
  bodyValues?: Record<string, EmailBodyValue>;
  // ── V2 additions (frozen §2.1). All optional so V1 fetches stay valid; e7
  // adds them to HEADER_PROPERTIES / BODY_PROPERTIES as it lands the UX. ──
  /** Labels + system keywords (`$seen/$flagged/$answered/$draft/…`). */
  keywords?: Record<string, boolean>;
  threadId?: Id;
  /** Engine-local metadata surfaced as Email props (plan §1.5). */
  pinned?: boolean;
  snoozedUntil?: UtcDate | null;
  followUpAt?: UtcDate | null;
  hasAttachment?: boolean;
  size?: number;
  /** t78: the message's calendar summary, from the server's index. Asked for
   *  only by the Events view's list (`listMailbox` on `EVENTS_VIEW_ID`); `null`
   *  when the message carries no calendar content. */
  mailwomanCalendar?: CalendarHint | null;
  /** t94: the server's Focused / Other decision (list headers, known senders,
   *  threads you took part in, keywords). Absent from a server that does not
   *  know it (a proxied upstream); the client heuristic applies then. */
  mailwomanFocus?: FocusDecision | null;
  /** The authentication summary of a message the server has already checked (the
   *  security panel computes and caches it): `null` when it has not, and absent
   *  from a server that does not know it. A list row shows a brand logo only
   *  when this says DMARC aligned and DKIM passed for that brand. */
  mailwomanAuth?: ListAuthSummary | null;
  /** The sender's priority from X-Priority / Importance / Priority / X-MSMail-Priority; absent means normal. */
  mailwomanPriority?: 'high' | 'low';
  /** Canonical addresses explicitly mentioned in the authored body; index-derived, never inferred from To/Cc. */
  mailwomanMentions?: string[];
}

/** What a list row needs of the full authentication verdict. */
export interface ListAuthSummary {
  dkim: { result: string; domain: string | null };
  dmarc: { result: string; aligned: boolean };
}

/** Why the server put a message in Focused or Other (t94). */
export interface FocusDecision {
  tab: 'focused' | 'other';
  reason: 'listHeader' | 'contact' | 'correspondent' | 'thread' | 'keyword' | 'default';
  /** For `listHeader`: which header (`list-unsubscribe`, `list-id`, `precedence`, `auto-submitted`). */
  header?: string;
}

/** What the server read from a message's first calendar part (t78). */
export interface CalendarHint {
  /** iTIP METHOD, upper-cased; `null` for a plain calendar file. */
  method: string | null;
  sequence?: number;
  title?: string;
  /** JSCalendar LocalDateTime (`2026-11-03T10:00:00`) or a date. */
  start?: string;
  timeZone?: string | null;
  showWithoutTime?: boolean;
  status?: string;
  /** The first event's start, Unix seconds (UTC). */
  startUtc?: number | null;
  /** The last second an occurrence can still run; huge for a recurring event. */
  endUtc?: number | null;
  events?: number;
}

// ── Method-call argument / response shapes ──────────────────────────────────

export interface MailboxGetArgs {
  accountId: Id;
  ids: Id[] | null;
  properties?: string[] | null;
}
export interface MailboxGetResponse {
  mailwomanInitialSync?: 'ready' | 'syncing' | 'retrying' | 'failed';
  mailwomanFolderRoleGuard?: boolean;
  mailwomanRoleMappingProblems?: {role:string;reason:string}[];
  accountId: Id;
  state: string;
  list: Mailbox[];
  notFound: Id[];
}

/**
 * The frozen `Email/query` filter set (§2.1). Any full-text/attachment field
 * (`text`/`from`/`to`/`cc`/`subject`/`body`/`filename`/`hasAttachment`) routes
 * to `mw-search` engine-side; a pure `inMailbox` filter stays the SQL fast path.
 */
export interface FilterCondition {
  inMailbox?: Id;
  inMailboxOtherThan?: Id[];
  text?: string;
  from?: string;
  to?: string;
  cc?: string;
  subject?: string;
  body?: string;
  hasKeyword?: string;
  notKeyword?: string;
  hasAttachment?: boolean;
  before?: UtcDate;
  after?: UtcDate;
  minSize?: number;
  maxSize?: number;
  /** Attachment filename substring. */
  filename?: string;
  /** V7 Assist (§14.3): opt-in semantic (embedding) re-ranking of the text query.
   *  Omitted for an ordinary keyword search; set only when the user enables the
   *  semantic-search toggle (gated on the `search-semantic` Assist capability). */
  semantic?: boolean;
}
/** Frozen `Email/query` sort properties (§2.1); default is `receivedAt` desc. */
export type SortProperty = 'receivedAt' | 'sentAt' | 'importance' | 'size' | 'from' | 'subject';
export interface Comparator {
  property: SortProperty | string;
  isAscending?: boolean;
  timeZone?: string;
}
export interface EmailQueryArgs {
  accountId: Id;
  filter?: FilterCondition;
  sort?: Comparator[];
  /** Zero-based offset of the first id to return (RFC 8620 §5.5). Ignored by the
   *  server when `anchor` is given. */
  position?: number;
  /** Page from the position of this id in the query result rather than from an
   *  absolute offset, so a concurrent insert above the window does not shift the
   *  page under the reader. `anchorOffset` is applied relative to it (default 0).
   *  Mutually exclusive with `position`; when both are sent the server honours
   *  `anchor`. */
  anchor?: Id;
  anchorOffset?: number;
  limit?: number;
  /** Ask the server to count the whole query. Costs a `COUNT(*)` server-side, so
   *  request it for the FIRST page of a query and not for its continuations —
   *  the total does not change as you page through it. */
  calculateTotal?: boolean;
}
export interface EmailQueryResponse {
  canCalculateChanges?: boolean;
  accountId: Id;
  queryState: string;
  ids: Id[];
  position: number;
  /**
   * The size of the WHOLE query, present only when the server both was asked for
   * it (`calculateTotal`) and could produce an honest one. It is legitimately
   * ABSENT when the query ran through the search index and the index truncated
   * the hit set, because a truncated count is a wrong count (t22 V9).
   *
   * Absent therefore means "unknown", never "zero" and never "the page you got".
   * Clients must carry the unknown through rather than substituting the loaded
   * page length — an `aria-setsize` or scrollbar derived from the page is the
   * exact defect paging exists to remove.
   */
  total?: number;
}

export interface EmailGetArgs {
  accountId: Id;
  ids: Id[] | null;
  properties?: string[] | null;
  fetchHTMLBodyValues?: boolean;
  fetchTextBodyValues?: boolean;
  maxBodyValueBytes?: number;
  /** Explicit reader intent; background prefetch and header sync omit this. */
  mailwomanBodyUse?: boolean;
}
export interface EmailGetResponse {
  accountId: Id;
  state: string;
  list: Email[];
  notFound: Id[];
}

export interface EmailCreate {
  mailboxIds: Record<Id, boolean>;
  from?: EmailAddress[];
  to?: EmailAddress[];
  cc?: EmailAddress[];
  bcc?: EmailAddress[];
  /** Message ids without angle brackets (RFC 8621 §4.1.2.3). */
  inReplyTo?: string[];
  references?: string[];
  subject?: string;
  htmlBody?: Array<{ partId: string; type: string }>;
  bodyValues?: Record<string, { value: string }>;
  keywords?: Record<string, boolean>;
}
export interface SetError {
  type: string;
  description?: string | null;
  /** RFC 8620 §5.3: the properties at fault, sent with `invalidProperties`. */
  properties?: string[];
}
export interface EmailSetArgs {
  accountId: Id;
  create?: Record<string, EmailCreate>;
  update?: Record<Id, Record<string, unknown>>;
  destroy?: Id[];
}
export interface EmailSetResponse {
  accountId: Id;
  oldState: string | null;
  newState: string;
  created: Record<string, Partial<Email> & { id: Id }> | null;
  updated: Record<Id, unknown> | null;
  destroyed: Id[] | null;
  notCreated: Record<string, SetError> | null;
  notUpdated: Record<Id, SetError> | null;
  notDestroyed: Record<Id, SetError> | null;
}

export interface EmailSubmissionCreate {
  emailId: string;
  identityId?: string | null;
  envelope?: {
    mailFrom: { email: string };
    rcptTo: Array<{ email: string }>;
  } | null;
}
export interface EmailSubmissionSetArgs {
  accountId: Id;
  create?: Record<string, EmailSubmissionCreate>;
  onSuccessUpdateEmail?: Record<string, Record<string, unknown>> | null;
}
export interface EmailSubmissionSetResponse {
  accountId: Id;
  created: Record<string, { id: Id }> | null;
  notCreated: Record<string, SetError> | null;
  /** The server-set properties of each updated id (`null` when none). Present
   *  when the call carried an `update` (RFC 8620 §5.3). */
  updated?: Record<Id, Partial<EmailSubmission> | null> | null;
  notUpdated?: Record<Id, SetError> | null;
}

// ── V2: the real, persisted EmailSubmission (§2.1) — undo-send / send-later /
//    the visible Outbox (`EmailSubmission/query`). ──
export type UndoStatus = 'pending' | 'final' | 'canceled';
/** What created a submission, when it was not the owner's own client. */
export interface SubmissionOrigin {
  /** `apiKey` (name = the key's prefix) or `oauthClient` (name = the client id). */
  kind: string;
  name: string;
}
/**
 * A submission as `EmailSubmission/get` returns it. The `mailwoman*` fields
 * after `mailwomanHoldSeconds` are the engine's hold and retry state
 * (`crates/mw-engine/src/jmap.rs`, `submission_json`); they are optional because
 * a JMAP server that is not the engine (proxy mode) does not send them.
 */
export interface EmailSubmission {
  id: Id;
  emailId: Id;
  identityId: Id | null;
  /** Scheduled send time for send-later; `null` = fire after the hold window. */
  sendAt: UtcDate | null;
  undoStatus: UndoStatus;
  /** Engine-held delay before SMTP dispatch (the undo-send window), in seconds. */
  mailwomanHoldSeconds: number;
  /** When the engine will send it (`sendAt`, else created + hold). */
  mailwomanDueAt?: UtcDate | null;
  /** `"manual"` while the submission waits for the owner to release it. */
  mailwomanHold?: 'manual' | null;
  mailwomanOrigin?: SubmissionOrigin | null;
  /** The engine stopped trying; nothing was delivered. Reported with `canceled`. */
  mailwomanFailed?: boolean;
  /** The attempt may have delivered; never automatically retry. */
  mailwomanDeliveryUncertain?: boolean;
  mailwomanSending?: boolean;
  /** Attempts in which the mail server accepted nothing. */
  mailwomanAttempts?: number;
  /** The latest failure. On a sent row: what went wrong filing the copy. */
  mailwomanLastError?: string | null;
  mailwomanNextAttemptAt?: string | null;
  /** Where the copy goes once sent: a folder, `skip` (none is kept), or `null` (the default Sent folder). */
  mailwomanSentCopy?: { skip?: boolean; mailboxId?: Id } | null;
  /** The filed Sent message when its ID differs from the submission's original email. */
  mailwomanSentEmailId?: Id | null;
}
export interface EmailSubmissionGetResponse {
  accountId: Id;
  state: string;
  list: EmailSubmission[];
  notFound: Id[];
}
export interface EmailSubmissionQueryResponse {
  accountId: Id;
  queryState: string;
  ids: Id[];
  position: number;
  total?: number;
}

// ── V2: sending identities (§2.1) — multiple from-addresses + signatures. ──
export interface Identity {
  id: Id;
  /** Compose profile's verified submission ID. Null requires a fresh sender-authority check. */
  submissionIdentityId?: Id | null;
  name: string;
  email: string;
  replyTo: string | null;
  organization?: string | null;
  autoBcc?: string | null;
  pgpKeyId?: string | null;
  signatureHtml: string | null;
  signatureText: string | null;
  signatureFormat?: 'plain'|'rich'|'html';
  replySignatureHtml?: string|null;
  replySignatureText?: string|null;
  replySignatureFormat?: 'plain'|'rich'|'html';
  sentMailboxId: Id | null;
  /** Extension: the account's default sender (exactly one). Absent on servers without it. */
  isDefault?: boolean;
  /** Extension: set on a variant, the id of its base identity. Fields are already the effective values. */
  variantOf?: Id;
  /** Extension: display label of a variant. */
  label?: string;
}
export interface IdentityGetResponse {
  accountId: Id;
  state: string;
  list: Identity[];
  notFound: Id[];
}

// ── V2: real state + changes (§2.1). Shape shared by Email/changes,
//    Mailbox/changes, EmailSubmission/changes. ──
export interface ChangesResponse {
  accountId: Id;
  oldState: string;
  newState: string;
  created: Id[];
  updated: Id[];
  destroyed: Id[];
  hasMoreChanges: boolean;
}
export interface QueryChangesResponse {
  accountId: Id;
  oldQueryState: string;
  newQueryState: string;
  removed: Id[];
  added: Array<{ id: Id; index: number }>;
}

// ── Request / Response envelope ─────────────────────────────────────────────

export type MethodName =
  | 'Mailbox/get'
  | 'Mailbox/changes'
  | 'Email/query'
  | 'Email/queryChanges'
  | 'Email/get'
  | 'Email/set'
  | 'Email/changes'
  | 'EmailSubmission/set'
  | 'EmailSubmission/get'
  | 'EmailSubmission/query'
  | 'EmailSubmission/changes'
  | 'Identity/get'
  | 'Identity/query';

export type Invocation = [name: string, args: Record<string, unknown>, callId: string];

export interface JmapRequest {
  using: string[];
  methodCalls: Invocation[];
  createdIds?: Record<string, Id>;
}

export interface JmapResponse {
  methodResponses: Invocation[];
  sessionState: string;
  createdIds?: Record<string, Id>;
}
