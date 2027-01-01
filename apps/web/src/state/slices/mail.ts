import type {createSentRecipients} from '../sentRecipients.ts';
import {markAccountVerified,markFoldersSet,markFolderRows} from '../../perf/sidebarTiming.ts';
import {folderViewValue,folderViewFilter} from '../../components/folderViewPreferences.ts';
import {notifyEvent} from '../../realtime/notificationEvents.ts';
import {clearLinkedMailboxCache,hasLinkedMailbox,hasLinkedMailboxIdentity,rememberLinkedMailbox,peekLinkedMailbox,linkedMailboxCachedPage} from '../../api/linkedMailboxCache.ts';
import {clearSidebarSnapshots,displayKeptPreferences,dropSidebarMailbox,makeSidebarSnapshot,onSyncedPreferences,parseSidebarSnapshot,peekFirstPage,peekSidebar,reconcileBoxes,rememberFirstPage,rememberSidebar,sidebarPreferences,type SidebarOwner,type SidebarSnapshot} from '../sidebarSnapshot.ts';
import {readLinkedMailboxIdentity,readWorkspaceJmap,type WorkspaceMailbox} from '../../api/workspaceMail.ts';
import type {LinkedMailboxList} from '../../api/linkedAccounts.ts';
import {finishFederatedLogout} from '../../api/federatedLogout.ts';
import {publishSharedView,readSharedView,observeSharedViews} from '../../worker/networkProxy.ts';
import {collectionDelta} from '../../realtime/collectionDelta.ts';
import {captureQuery,queryAccumulator,queryIdentity,reconcileQuery,queryResponse,type QuerySnapshot} from '../../realtime/queryDelta.ts';
import {setUnifiedStartup} from '../unifiedMailbox.ts';
import {accountUiPreferences,type AccountUiPreferences} from '../../api/accountPreferences.ts';
import {appliedOverride} from '../../components/properties/folderOverrides.ts';
import {permanentDeletePolicy} from '../../components/properties/policy.ts';
import {emptyTrash,TRASH_LIMIT} from '../../api/emptyTrash.ts';
import {afterMoveMode,messageMotion,messagesMoved,moveNeighbour,type MovedMessages} from '../moveEvents.ts';
import {messagesTrashed} from '../trashEvents.ts';
import {resolveSender} from '../../api/senderResolution.ts';
import {newIdempotencyKey} from '../../api/recovery.ts';
import { rememberSuccessfulSigninIfAllowed } from '../../api/rememberedSignins.ts';
import { activateAccountPreferences, suspendAccountPreferences, preferenceAccount, preferenceAccountIsCurrent, observePreferenceAccount, type PreferenceAccount } from '../../api/accountPreferenceLifecycle.ts';
import {activeLinkedMailbox,installLinkedMailbox,setPrimaryMailboxAuthority} from '../../api/linkedMailboxSession.ts';
import {forgetSession,rememberActiveMailbox,restoreMailbox,restoreView} from '../sessionRestore.ts';
import {isTransientRefusal,retryWhileUnreachable} from '../bootRetry.ts';
import { swrCachesEnabled } from '../../api/swrCache.ts';
import {createLinkedAccountsApi} from '../../api/linkedAccounts.ts';
import {validateLinkedAccountContext} from '../../api/linkedAccountContext.ts';
import { createMessageView, type MessageView } from './messageView.ts';
import { toastTarget } from '../../components/toast/context.ts';
// Mail slice: session/auth, mailbox list, message list + reader, compose+send,
// and — new in V2 (plan §3 e7, §1.5) — the modern-mail UX that mutates the
// message list: tags (keywords), pins, snooze, follow-up, archive/trash/move/
// spam, sweep, the shared 10-second undo primitive, and the focused-inbox
// derivation. The V1 session+mail behaviour is preserved verbatim; the
// V2 surface is additive.

import { batch,createSignal, createMemo, createEffect, getOwner, onCleanup, untrack, type Accessor } from 'solid-js';
import {onPageHide} from '../../api/unloadFlush.ts';
import {createMailReadCache, type PrefetchTrigger, type RecordedListPolicy} from '../mailReadCache.ts';
import {persistentMailStore} from '../../offline/persistentMail.ts';
import {folderCachePredicate} from '../folderCache.ts';
import {readMailCachePolicy} from '../mailCachePolicy.ts';
import {mergeMailPage,reconcileHeaders} from './mailPage.ts';
import {keyedAttempt} from '../../api/recovery.ts';
import { ApiError, NetworkError, PasswordChangeRequired, type Client, type LoginInput, type Me } from '../../api/client.ts';
import {
  emailGetFull,
  emailBodyUse,
  invalidRecipients,
  listMailbox,
  eventsViewCounts,
  EVENTS_VIEW_ID,
  mailboxGet,
  parseRecipients,
  responseFor,
  searchEmails,
  sendEnvelope,
  setEmailKeyword,
  setEmailMeta,
  updateEmails,
  COUNTS_CALL_ID,
  type DraftInput,
} from '../../api/jmap.ts';
import { bindTrackingToken, withTrackingPixel } from '../../api/tracking.ts';
import {messageSort} from '../messageSort.ts';
import {displayTimeZone} from '../../i18n/timezones.ts';
import { attachmentPolicyUrl } from '../../api/attachmentPolicy.ts';
import {
  buildDownloadUrl,
  fetchObjectUrl,
  type AttachmentPage,
  type AttachmentItem,
} from '../../viewers/attachments.ts';
import {
  CAP_MAIL, CAP_CORE, CAP_MAIL_RELATIONS, CAP_SUBMISSION,
  type Email,
  type EmailGetResponse,
  type EmailQueryResponse,
  type EmailSetResponse,
  type EmailSubmissionSetResponse,
  type FilterCondition,
  type Id,
  type Identity,
  type JmapRequest,
  type JmapResponse,
  type JmapSession,
  type Mailbox,
  type MailboxGetResponse,
  type SetError,
} from '../../api/jmap-types.ts';
import { t, isolate, loadCatalog } from '../../i18n/index.ts';
import { EMPTY_QUERY, excludedSearchMailboxes, offlineQueryOf, parseQuery, serializeQuery, serverQueryText, setField, setScope } from '../../search/searchQuery.ts';
import { clearDrafts,hydrateDrafts } from '../../components/compose/drafts-store.ts';
import { purgeShellCaches } from '../../sw/purge.ts';
import { toast } from '../../components/toast/index.ts';
import { reportBoundaryError } from '../../observability/clientErrors.ts';
import type { SliceContext } from './context.ts';
import { createFocusedSenders } from '../focusedSenders.ts';
import type { FocusedSender } from '../../api/focusedSenders.ts';
import { currentMarkReadPolicy, decideMarkRead } from './readPolicy.ts';
import { settings, settingsLoadStatus, settingsConfirmed, loadSettings, writeSetting } from '../../api/settings.ts';
import { mailFeature } from '../mailFeatures.ts';
import { classifyKeywords, isSpamMessage, NOT_SPAM, spamClassification, spamKeywordPatch, spamRecoveryInbox, type SpamClassification } from '../spamClassification.ts';
import { effectiveRecallSeconds } from '../sendDelay.ts';
import { recallQueued, sendQueuedNow, type QueuedSend } from '../queuedSend.ts';
import type { MessageLoad } from '../../perf/clientTiming.ts';
import { beginMessageLoad } from '../../perf/clientTimingHooks.ts';
import { prefetchSanitized, sanitizeStrip, setSanitizeFallbacks } from '../../sanitize/index.ts';
import {eligibleSmartArchiveFolders,needsSmartArchiveReview,planSmartArchive,replacesArchive,selectedSmartArchiveGroups,smartArchivePolicy,type SmartArchiveStrategy} from '../smartArchive.ts';
import {requestSmartArchive} from '../smartArchiveRequest.ts';
import { clearUndoHistory, recordUndoable, undoOnly, undoBusy, undoReplaying, UndoUnavailable } from '../undoHistory.ts';
import {runUndoWork,withUndoWorkGroup,type UndoWorkGroup} from '../undoWorkProgress.ts';

/**
 * Rows fetched per page. The list used to request exactly this many ids and
 * nothing else, ever — so a folder's 51st message could not be reached from the
 * UI at all, however far the virtualized list was scrolled. It is now the page
 * size of an append-on-scroll cursor.
 */
export const PAGE_SIZE = 50;
/** `mail.list.pageSize` (20 to 200); `PAGE_SIZE` until the setting is known. */
const pageSize = (): number => { const v = Number(settings()['mail.list.pageSize']?.value); return Number.isInteger(v) && v >= 20 && v <= 200 ? v : PAGE_SIZE; };

/** Which query the list is currently showing, so a page N can repeat it. */
type PageSource =
  | { readonly kind: 'mailbox'; readonly mailboxId: Id; readonly upcoming?: boolean }
  | { readonly kind: 'search'; readonly filter: FilterCondition };

/** Immutable membership captured from the entire current folder/search query. */
export type MatchingMessageAction='archive'|'smart-archive'|'delete'|'read'|'unread'|'spam';
export interface MatchingMessageSnapshot {
 readonly accountId:Id;
 readonly messages:readonly Email[];
 readonly queryState:string;
 readonly filter?:FilterCondition;
 current():boolean;
 verify(signal:AbortSignal):Promise<void>;
}

type CachedMailRead = {kind:'mailbox';response:JmapResponse}
  | {kind:'message';email:Email|null;html:string|null};

/** A list, range or matching-message query that failed a consistency check. It is an
 * internal signal, not user text: every caller shows its own localised message instead
 * (mail-select-range-failed, mail-select-all-failed, mail-bulk-all-changed, the list
 * error state) or hands the error to the client error reporter. `reason` is a code. */
type MailQueryInconsistency='invalid-list-response'|'no-active-query'|'range-endpoint-changed'|'order-changed'|'range-changed'|'range-incomplete'|'range-endpoints-moved'|'matching-needs-online-query'|'query-unavailable'|'matching-incomplete'|'matching-query-changed'|'matching-count-changed'|'matching-batch-invalid'|'matching-batch-active';
export class MailQueryInconsistent extends Error{
 constructor(readonly reason:MailQueryInconsistency){super(reason);this.name='MailQueryInconsistent';}
}

/** A failed JMAP invocation is not a reusable list snapshot. Validate before
 * publication, so retrying a query cannot restore an error as cached rows. */
function mailboxReadResponse(response:JmapResponse,account:string):Extract<CachedMailRead,{kind:'mailbox'}>{
 const query=responseFor<EmailQueryResponse>(response,'q'),page=responseFor<EmailGetResponse>(response,'g');
 if(query.accountId!==account||page.accountId!==account||!Array.isArray(query.ids)||query.ids.some(id=>typeof id!=='string')||!Array.isArray(page.list)||page.list.some(email=>!email||typeof email.id!=='string'))throw new MailQueryInconsistent('invalid-list-response');
 return {kind:'mailbox',response};
}

/** How long sign-in waits for the linked-mailbox list before opening the sign-in account. */
/** The persistent tier of the sidebar snapshot (the verified-bootstrap record). */
interface SidebarStore {
  read(owner:PreferenceAccount):Promise<{policy:RecordedListPolicy;sidebar?:unknown}|undefined>;
  writeSidebar(owner:PreferenceAccount,snapshot:SidebarSnapshot):Promise<boolean>;
  removeSidebar(owner:PreferenceAccount):Promise<void>;
  /** Sign-out and "Clear offline data": every stored bootstrap row of the account. */
  removeAll(owner:{id:string;storageAuthority:string}):Promise<void>;
}
// The encrypted verified-bootstrap record: it admits a read only for the verified
// current account under the policy recorded with the row, and a write only once
// this visit's settings are confirmed and allow stored lists.
// The module is loaded at first use, not with this file: it reads the settings
// module when it is evaluated, and many tests replace that module with a part of it.
let bootstrapModule:Promise<typeof import('../../offline/verifiedBootstrap.ts')>|undefined;
const bootstrap=()=>(bootstrapModule??=import('../../offline/verifiedBootstrap.ts')).then(module=>module.verifiedBootstrap);
const sidebarStore:SidebarStore={
  read:owner=>bootstrap().then(store=>store.read(owner)),
  writeSidebar:(owner,snapshot)=>bootstrap().then(store=>store.writeSidebar(owner,snapshot)),
  removeSidebar:owner=>bootstrap().then(store=>store.removeSidebar(owner)),
  removeAll:owner=>bootstrap().then(store=>store.clear(owner)),
};
/** This visit's `/api/settings` answer was applied. A kept settings map makes the status `'ready'` earlier; it never counts here. */
const settingsAreConfirmed=():boolean=>settingsConfirmed();
/** How long the folder list waits after a change before it is kept, and how often counts alone reach the disk. */
const SIDEBAR_WRITE_MS=2000,SIDEBAR_COUNT_STORE_MS=30_000;
const FIRST_MAILBOX_WAIT_MS = 1500;

/** The toast id of the pending undo; a new undo replaces the one on screen. */
const UNDO_TOAST_ID = 'mail-undo';

/** A dismissable, time-boxed reversible action (the 10-second undo, §1.5). */
export interface PendingUndo {
  label: string;
  /** Label for the action button (`Undo` by default; `Cancel` for undo-send). */
  actionLabel: string;
  /** Reverses the action; resolves once reversed. */
  run: (progress?:UndoWorkGroup) => Promise<void>;
  managesUndoProgress?:boolean;
  /** Epoch ms when the window would end if the toast is never paused. */
  expiresAt: number;
  /** The global undo history entry (state/undoHistory.ts) this toast belongs to, when one was recorded. */
  historyId?: number;
}

/** Which sweep to run against a sender's mail (Outlook-style, §1.5). */
export type SweepStrategy = 'all' | 'block' | 'keep-latest' | 'older-than';

/** The two-tab focused inbox destinations (§1.5). */
export type InboxTab = 'focused' | 'other';

/** The compose/send input (grown for identities + send-later + undo-send). */
export interface SendInput {
  /** Close the editor on acceptance. Other callers can await reconciled folder state. */
  backgroundRefresh?: boolean;
  sentMailboxId?: Id;
  /** The composer's Reply-To choice: addresses, or '' to send none. Absent = the identity's own. */
  replyTo?: string;
  /** Do not keep a copy of the sent message (the Sent copy is removed once the submission succeeds). */
  skipSentCopy?: boolean;
  followUpAt?: string;
  /** Extra headers to write (Options > Message options); the engine accepts a fixed set. */
  headers?: [string, string][];
  accountDraft?:{id:string;revision:string};
  /** The recipient field as typed: `addr` or `Name <addr>` entries, `,`/`;`-separated. */
  to: string;
  /** `Cc` and `Bcc` recipient fields, in the same syntax as `to`. */
  cc?: string;
  bcc?: string;
  /** Threading of a reply: the answered message's id, and the thread's ids
   *  oldest first — both without angle brackets. */
  inReplyTo?: string[];
  references?: string[];
  subject: string;
  /** The body, sent exactly as given. Nothing is appended here — the composer
   *  adds the identity's signature itself, because only it knows whether the
   *  body is ciphertext or a clear-signed block that must not be altered. */
  htmlBody: string;
  textBody?: string;
  importance?: 'high'|'normal'|'low';
  tagIds?: string[];
  /** Send as this identity (its from-address); `null` = the account's own. */
  identity?: Identity | null;
  /** One-message alias, resolved against current server authority before submission. */
  fromOverride?: string;
  /** Send-later: ISO 8601 UTC time, which must be in the future; omitted/null =
   *  send now (with undo window). */
  sendAt?: string | null;
  /** Undo-send window in seconds; default 10. Ignored when `sendAt` is set. */
  holdSeconds?: number;
  /** V7 (§18.4): server-materialised blob attachments (e.g. from Nextcloud). */
  attachments?: { blobId: Id; name: string; type: string; size?: number }[];
  /** Images the body shows by `cid:` (t29-e12), already limited to the ones it
   *  refers to. */
  inline?: { blobId: Id; cid: string; disposition: 'inline'; type: string; name: string }[];
  /** Ask the recipient's mail program for a read receipt (t29-e12). */
  requestReadReceipt?: boolean;
  requestDeliveryReceipt?: boolean;
  /** Record when the message is opened (t29-e12): a token is minted and its
   *  image appended to the body just before the send — at replay time for a
   *  send queued offline. If no token can be minted the send is refused, never
   *  sent untracked. The composer offers this only when `/api/policy` says
   *  `openTracking` and the message is neither encrypted nor signed. */
  openTracking?: boolean;
  /** The message this send answers or forwards. Once the server has accepted
   *  the submission it is given `keyword`; cancelling the send within the undo
   *  window takes the keyword off again. */
  source?: { emailId: Id; keyword: '$answered' | '$forwarded' };
  sources?: { emailId: Id; keyword: '$answered' | '$forwarded' }[];
}

/** The mail/session portion of `AppState` (accessors + actions). */
export interface MailSlice {
  linkedMailboxId:Accessor<string|null>;
  switchingMailbox:Accessor<boolean>;
  switchingMailboxName:Accessor<string|null>;
  /** t120: the mailbox a switch is heading to, from the pick until the switch ends
   *  (either way): a link id, `null` for the sign-in account, `undefined` when idle. */
  switchingMailboxTarget:Accessor<string|null|undefined>;
  /** t120: counts first-page loads (a folder selection, a search, a forced re-read; never a background refresh
   *  or paging). A click whose rows are in memory never shows the loading state, so the list resets its scroll
   *  position on this instead of on the end of loading. */
  firstPageEpoch:Accessor<number>;
  switchLinkedMailbox(linkId:string|null,label?:string):Promise<void>;
  preloadLinkedMailboxes(list:LinkedMailboxList):Promise<void>;
  me: Accessor<Me | null>;
  authChecked: Accessor<boolean>;
  mailboxes: Accessor<Mailbox[]>;
  folderTreeVerified: Accessor<boolean>;
  firstFolderSync: Accessor<'waiting' | 'ready' | 'probe' | undefined>;
  selectedMailboxId: Accessor<Id | null>;
  /** t78: the Events view's counts (total, unread), for its sidebar badge; `null` until read. */
  eventsCounts: Accessor<{ total: number; unread: number } | null>;
  refreshEventsCounts(): Promise<void>;
  /** t78: the Events view lists only events that have not ended yet. */
  eventsUpcoming: Accessor<boolean>;
  setEventsUpcoming(on: boolean): Promise<void>;
  messages: Accessor<Email[]>;
  listLoading: Accessor<boolean>;
  openEmail: Accessor<Email | null>;
  sanitizedHtml: Accessor<string | null>;
  readLoading: Accessor<boolean>;
  readTiming?: Accessor<MessageLoad | undefined>;
  accountId: Accessor<string | null>;
  sentMailboxId: Accessor<Id | null>;
  draftsMailboxId: Accessor<Id | null>;
  /** JMAP `downloadUrl` template for blob/attachment/EML fetches (from session). */
  downloadUrl: Accessor<string | null>;
  supportsFromDomainSearch: Accessor<boolean>;

  // ── V2 integration (t4-e13): search, attachments, export, push refetch ──
  /** Current search query string (empty when browsing a mailbox). */
  search: Accessor<string>;
  /** True while the list shows search results rather than a mailbox. */
  searchActive: Accessor<boolean>;
  /** Run an `Email/query` search (engine → mw-search); offline uses the reduced
   *  cached-header search. Empty query clears back to the current mailbox. The
   *  optional `semantic` flag (V7 §14.3) requests embedding re-ranking; it is only
   *  ever set when the Assist semantic-search toggle is on. */
  searchMessages(query: string, opts?: { semantic?: boolean;scopeMailboxId?:Id;baseQuery?:string }): Promise<void>;
  /** Start or refine a search from a message (t88): with a search active the
   *  field is set in the current query (replacing the same field), else a new
   *  search starts. `in` takes a mailbox id and sets the folder scope. The value
   *  is written as one quoted operator value, so its text cannot become
   *  operators (`subject:"a \" OR from:x"`). */
  searchMessageField(field:'from'|'from-domain'|'subject'|'in',value:string):Promise<void>;
  /** Clear search and reload the selected mailbox. */
  clearSearch(): Promise<void>;
  /** Refetch the current mailbox list in place (push/peer-sync), preserving the
   *  open message + selection (unlike `selectMailbox`). No-op during search. */
  refreshCurrentMailbox(options?:{upstream?:boolean}): Promise<void>;
  /** Reapply message ordering to the current mailbox or search result window. */
  refreshMessageOrder(): Promise<void>;
  refreshFolders(): Promise<void>;
  /** Show these folders as having no unread mail before the server answers (mark all as read); the next folder refresh replaces the guess. */
  clearFolderUnread(ids: readonly string[]): void;
  // ── Paging (t22-e4) ─────────────────────────────────────────────────────
  /**
   * How many messages the CURRENT query matches, or `null` when the server did
   * not or could not calculate one (see `EmailQueryResponse.total`). It is the
   * size of the query, NOT of `messages()` — with one page loaded out of a
   * 20 000-message folder this reads 20000 while `messages()` holds 50.
   *
   * `null` means unknown and must be carried through as unknown; substituting
   * the loaded row count is what made `aria-setsize` announce "1 of 50" in a
   * 20 000-message folder.
   */
  total: Accessor<number | null>;
  /**
   * Which slice of the query `messages()` currently holds, as half-open query
   * indices `[start, end)`. Value-compared, so a refresh that lands the same
   * window does not notify.
   *
   * Rows removed locally (archive, sweep, trash) shrink `end` without a refetch,
   * and `total` is not adjusted for them — both reflect the last thing the
   * server actually said.
   */
  loadedRange: Accessor<{ start: number; end: number }>;
  /** Whether any of the current query remains unfetched. */
  hasMore: Accessor<boolean>;
  /**
   * True while an APPEND page is in flight. Distinct from `listLoading`, which
   * means the list is being replaced and blanks it: a scroll must never blank
   * the rows the reader is looking at.
   */
  loadingMore: Accessor<boolean>;
  /**
   * Append the next page, or fetch a bounded visible window by query position.
   * Existing rows remain until the replacement arrives. Safe to call from a
   * scroll handler: it is a no-op — with no signal written, so no row rebuild —
   * when a fetch is already in flight or the query is exhausted.
   */
  loadMore(window?:{position?:number;limit?:number}): Promise<void>;
  /** True when the last older-messages page failed (after one automatic retry); the list shows a Retry row. */
  loadMoreFailed: Accessor<boolean>;

  /** Load every attachment across the account for the Attachments module. */
  listAttachments(): Promise<AttachmentItem[]>;
  listAttachmentsPage(position: number): Promise<AttachmentPage>;
  listAttachmentSidebarCount(): Promise<number | null>;
  /** Export the open message as an `.eml` and trigger a browser download. */
  exportMessage(id?: Id): Promise<void>;

  // ── V2 derived views ──
  /** List rows to show: snoozed hidden, pinned floated to the top. */
  visibleMessages: Accessor<Email[]>;
  focusedMessages: Accessor<Email[]>;
  otherMessages: Accessor<Email[]>;
  snoozedMessages: Accessor<Email[]>;
  followUps: Accessor<Email[]>;
  /** The rows the message list renders: `visibleMessages` normally, or the
   *  focused/other split when the two-tab focused inbox is enabled. */
  listMessages: Accessor<Email[]>;
  inboxTab: Accessor<InboxTab>;
  setInboxTab(tab: InboxTab): void;
  /** Opt-in two-tab focused inbox, the user preference `mail.focusedInbox`
   *  (off by default so the list shows everything; an administrator can set
   *  the default or lock it). The split applies only while Inbox is open. */
  focusedInbox: Accessor<boolean>;
  /** Store the preference (refused while an administrator locks it). */
  setFocusedInbox(on: boolean): void;
  /** The preference is on, Inbox is open and no search is active: the list is
   *  split and the header shows the Focused / Other tabs. */
  focusedInboxShown: Accessor<boolean>;

  // ── V2 message mutations (each with a 10s undo) ──
  applyTag(id: Id, keyword: string): Promise<void>;
  removeTag(id: Id, keyword: string): Promise<void>;
  tagMessages(ids: readonly Id[], keyword: string, on: boolean, displayName?: string): Promise<void>;
  pinMessage(id: Id, pinned: boolean): Promise<void>;
  snoozeMessage(id: Id, untilIso: string): Promise<void>;
  unsnoozeMessage(id: Id): Promise<void>;
  setFollowUp(id: Id, atIso: string | null): Promise<void>;
  completeFollowUp(id:Id):Promise<void>;
  // The relocations and the read/flag marks take one id or many. Many ids are
  // ONE `Email/set` request (t28-e16), and one undo puts every message back.
  archiveMessage(ids: Id | readonly Id[], options?:{standard?:boolean}): Promise<void>;
  smartArchiveMessage(ids: Id | readonly Id[], strategy?:SmartArchiveStrategy): Promise<void>;
  trashMessage(ids: Id | readonly Id[], knownEmails?: readonly Email[], options?: {moveOnly?:boolean}): Promise<void>;
  registerTrashDeleteConfirmation(ask:(count:number,step:'confirm'|'continue'|'final')=>Promise<boolean>):()=>void;
  moveMessage(ids: Id | readonly Id[], mailboxId: Id): Promise<void>;
  markSpam(ids: Id | readonly Id[]): Promise<void>;
  markNotSpam(ids: Id | readonly Id[]): Promise<void>;
  /** Set or clear `$seen` (read / unread). */
  markRead(ids: Id | readonly Id[], read: boolean): Promise<void>;
  /** Set or clear `$flagged`: the IMAP `\Flagged` flag, not a follow-up reminder. */
  flagMessage(ids: Id | readonly Id[], flagged: boolean): Promise<void>;
  /** Set or clear the answered (`$answered`) or forwarded (`$forwarded`) mark by hand; undoable. */
  markReplyState(ids: Id | readonly Id[], keyword: '$answered' | '$forwarded', on: boolean): Promise<void>;

  // ── Selection (t28-e16): which list messages a bulk action applies to ──
  /** The selected messages, limited to those still in the list. */
  selectedIds: Accessor<ReadonlySet<Id>>;
  /** Replace the selection. */
  setSelection(ids: Iterable<Id>, headers?: readonly Email[]): void;
  /** Resolve an inclusive range in the current query without moving its visible window. */
  resolveSelectionRange(from: Id, to: Id, signal: AbortSignal): Promise<readonly Email[]>;
  /** Enumerate every matching row from position zero without moving the list window. */
  captureMatchingMessages(signal:AbortSignal,onProgress?:(count:number,total:number|null)=>void):Promise<MatchingMessageSnapshot>;
  /** Full-query selection retains offscreen headers for ordinary selected actions. */
  selectAllMatchingMessages(signal:AbortSignal,onProgress?:(count:number,total:number|null)=>void):Promise<number>;
  /** Apply a bounded known-header batch through the normal undo/review workflows. */
  applyMatchingMessageBatch(action:MatchingMessageAction,messages:readonly Email[]):Promise<readonly Id[]>;
  /** Add `ids` to the selection, or remove them when all are already in it. */
  toggleSelection(ids: readonly Id[]): void;
  /** Select every message the list shows (`listMessages`). */
  selectAllInView(): void;
  clearSelection(): void;
  /** What a message action applies to: the selection when there is one, else
   *  the open message, else nothing. In list order. */
  actionTargets(): Id[];

  // ── V2 sweep ──
  sweepPreview(fromEmail: string, strategy: SweepStrategy, olderThanDays?: number): Email[];
  executeSweep(fromEmail: string, strategy: SweepStrategy, olderThanDays?: number): Promise<void>;
  blockedSenders: Accessor<string[]>;

  // ── Focused inbox per-sender overrides (t94, stored on the server) ──
  /** The user's "always move" choices, by sender (Settings lists them). */
  focusedSenders: Accessor<FocusedSender[]>;
  /** The tab the user chose for this sender, if any. */
  senderFocus(email: string): InboxTab | undefined;
  /** "Always move to Focused / Other": every message from the sender moves at
   *  once; the toast offers to undo. */
  alwaysMoveSender(email: string, dest: InboxTab): Promise<void>;
  /** Drop one override; the automatic rules decide again. */
  removeSenderFocus(email: string): Promise<void>;

  // ── V2 undo primitive (shared by all reversible actions) ──
  pendingUndo: Accessor<PendingUndo | null>;
  undoNow(): Promise<void>;
  dismissUndo(): void;

  init(): Promise<void>;
  login(input: LoginInput): Promise<void>;
  logout(reason?: 'user' | 'expired'): Promise<void>;
  selectMailbox(id: Id): Promise<void>;
  prefetchMailbox(id: Id, trigger: PrefetchTrigger): () => void;
  prefetchMessage(id: Id, trigger: PrefetchTrigger): () => void;
  clearMailCache(): void;
  /** Drop only the cached reads of one folder (its list requests and the messages known to be in it). */
  clearFolderCache(mailboxId: Id): void;
  mailCacheStats(): {entries:number;bytes:number;queued:number;inflight:number};
  createReaderView(): MessageView;
  setActiveReader(view: MessageView | null): void;
  openMessage(id: Id): Promise<void>;
  closeMessage(): void;
  recipientHistory(factory:typeof createSentRecipients): ReturnType<typeof createSentRecipients>;
  sendMessage(input: SendInput): Promise<void>;
}

/** What a refused create says about itself: the server's description when it
 *  gave one (`to: "bob": no @`), otherwise the bare error type. */
function setErrorReason(err: SetError): string {
  return typeof err.description === 'string' && err.description.length > 0 ? err.description : err.type;
}

/** The registry key of the Focused inbox preference (boolean, default off). */
export const FOCUSED_INBOX_SETTING = 'mail.focusedInbox';

function roleOf(mailboxes: Mailbox[], role: string): Id | null {
  return mailboxes.find((m) => m.role === role)?.id ?? null;
}

/** Bulk-sender heuristic for the focused/other split when the server sent no
 *  decision (`mailwomanFocus`, t94), e.g. a proxied upstream. */
const BULK_RE = /(no-?reply|newsletter|notifications?|marketing|updates?|digest|mailer|automated|do-?not-?reply)/i;

function heuristicTab(email: Email): InboxTab {
  const addr = email.from?.[0];
  const hay = `${addr?.name ?? ''} ${addr?.email ?? ''}`;
  return BULK_RE.test(hay) ? 'other' : 'focused';
}

const BLOCK_KEY = 'mw.blocked.v1';

function loadList(key: string): string[] {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    if (raw != null) return JSON.parse(raw) as string[];
  } catch {
    /* ignore */
  }
  return [];
}

export function createMailSlice(ctx: SliceContext): MailSlice {
  const { client, showToast } = ctx;
  setSanitizeFallbacks({ server: (html) => client.sanitize(html) });

  const [me, setMe] = createSignal<Me | null>(null);
  const [switchingMailbox,setSwitchingMailbox]=createSignal(false);
  const [switchingMailboxName,setSwitchingMailboxName]=createSignal<string|null>(null);
  const [switchingMailboxTarget,setSwitchingMailboxTarget]=createSignal<string|null|undefined>(undefined);
  let primaryIdentity:Me|null=null;
  let querySnapshot:QuerySnapshot|undefined;
  const [authChecked, setAuthChecked] = createSignal(false);
  const [accountId, setAccountId] = createSignal<string | null>(null);
  const [mailboxes, setMailboxes] = createSignal<Mailbox[]>([]);
  const [selectedMailboxId, setSelectedMailboxId] = createSignal<Id | null>(null);
  // t120: folders by id, for the lookups that run per folder or per list row.
  const mailboxById = createMemo(() => new Map(mailboxes().map((box) => [box.id, box])));
  const [eventsCounts, setEventsCounts] = createSignal<{ total: number; unread: number } | null>(null);
  let eventsCountRead: { controller: AbortController; promise: Promise<void> } | undefined;
  const [eventsUpcoming, setEventsUpcomingSignal] = createSignal(false);
  const [messages, setMessages] = createSignal<Email[]>([]);
  // Pending writes project into every list response. Once acknowledged, only
  // already-started generations are fenced; the next new read is authoritative.
  interface RelocationProjection {token:symbol;mailboxIds:Record<Id,true>;sourceKey:string;throughGeneration:number|null}
  const relocations=new Map<Id,RelocationProjection>();
  const [listLoading, setListLoading] = createSignal(false);
  const [firstPageEpoch, setFirstPageEpoch] = createSignal(0);
  const [legacyOpenEmail, setOpenEmail] = createSignal<Email | null>(null);
  const [legacySanitizedHtml, setSanitizedHtml] = createSignal<string | null>(null);
  const [legacyReadLoading, setReadLoading] = createSignal(false);
  const [legacyReadTiming, setReadTiming] = createSignal<MessageLoad>();
  function cancelLegacyReadTiming(): void {
    legacyReadTiming()?.cancel();
    setReadTiming(undefined);
  }
  const readerViews = new Set<MessageView>();
  const [activeReader, setActiveReaderSignal] = createSignal<MessageView | null>(null);
  const openEmail = (): Email | null => activeReader() ? activeReader()!.openEmail() : legacyOpenEmail();
  const sanitizedHtml = (): string | null => activeReader() ? activeReader()!.sanitizedHtml() : legacySanitizedHtml();
  const readLoading = (): boolean => activeReader()?.readLoading() ?? legacyReadLoading();
  const readTiming = (): MessageLoad | undefined => {
    const active = activeReader();
    return active ? active.readTiming?.() : legacyOpenEmail() ? legacyReadTiming() : undefined;
  };
  const cacheOwner=()=>{const owner=preferenceAccount();return owner?.id===accountId()?owner:null;};
  // t120: the folder list on screen, for the current account: a kept snapshot
  // (display only, until the live list replaces it in place) or the live list.
  let treeFrom:'snapshot-ram'|'snapshot-disk'|'live'|null=null;
  const [verifiedFolderOwner,setVerifiedFolderOwner]=createSignal<PreferenceAccount|null>(null);
  const folderTreeVerified=()=>{
    const owner=verifiedFolderOwner();
    return owner!==null&&owner===preferenceAccount()&&owner.id===accountId();
  };
  const [folderSyncBaseline,setFolderSyncBaseline]=createSignal<{owner:PreferenceAccount;status:'waiting'|'ready'|'probe'}>();
  const firstFolderSync=()=>{
    const baseline=folderSyncBaseline();
    return baseline&&baseline.owner===preferenceAccount()&&baseline.owner.id===accountId()?baseline.status:undefined;
  };
  function resolveFirstFolderSync(owner:PreferenceAccount,value?:MailboxGetResponse):void {
    if(!preferenceAccountIsCurrent(owner)||firstFolderSync()!=='waiting')return;
    // A standard JMAP backend has no initial-sync extension.
    const status=value&&(value.mailwomanInitialSync===undefined||value.mailwomanInitialSync==='ready')?'ready':'probe';
    setFolderSyncBaseline({owner,status});
  }
  /** The list rows on screen came from a kept page and no live answer has followed yet. */
  let rowsKept=false;
  /** No live first page has been applied for this account since it became current. */
  let firstListPending=true;
  /** The view opened from a snapshot, and whether that open failed. */
  let snapshotOpen:{owner:PreferenceAccount;done:Promise<{ok:true}|{ok:false;error:unknown}>}|null=null;
  /** The cache policy stored with the snapshot on disk: it admits reads of stored lists until this visit's settings are confirmed. */
  let recordedPolicy:{owner:PreferenceAccount;policy:RecordedListPolicy}|null=null;
  let keptPreferences:{owner:PreferenceAccount;document:AccountUiPreferences}|null=null;
  let syncedPreferences:{owner:PreferenceAccount;document:AccountUiPreferences}|null=null;
  let sidebarWriteTimer:ReturnType<typeof setTimeout>|undefined;
  let sidebarStored={shape:'',at:0};
  /** The request of the first page last loaded, and the source it was loaded for. */
  let firstPageKey:{source:PageSource;key:string}|null=null;
  const readCache=createMailReadCache<CachedMailRead>({policy:readMailCachePolicy,currentOwner:cacheOwner,persistent:persistentMailStore<CachedMailRead>(),persistenceResolved:settingsAreConfirmed,
    canPrefetch:()=>!switchingMailbox()&&!isOffline()&&!listLoading()&&!loadingMore()});
  const bodyUseRequests=new Map<string,number>();
  const pendingBodyUse=new Map<string,{controller:AbortController;renewal:Promise<void>}>();
  let bodyUseGeneration=0;
  function resetBodyUse():void {
    bodyUseGeneration++;
    bodyUseRequests.clear();
    for(const entry of pendingBodyUse.values())entry.controller.abort();
    pendingBodyUse.clear();
  }
  // Compose supplies its lazy history factory on first use. The mail
  // session owns the result across composers and clears it on account changes.
  let sentHistory:ReturnType<typeof createSentRecipients>|undefined;
  const stopCacheAuthority=observePreferenceAccount(()=>{
    sentHistory?.clear();
    treeFrom=null;rowsKept=false;firstListPending=true;snapshotOpen=null;recordedPolicy=null;keptPreferences=null;syncedPreferences=null;firstPageKey=null;
    clearTimeout(sidebarWriteTimer);sidebarWriteTimer=undefined;sidebarStored={shape:'',at:0};
    readCache.syncPolicy();
    resetBodyUse();
    relocations.clear();
    eventsCountRead?.controller.abort();
    eventsCountRead=undefined;
    setEventsCounts(null);
  });
  createEffect(()=>{if(!readMailCachePolicy().enabled)clearLinkedMailboxCache();readCache.syncPolicy();});
  const purgeOfflineCache=()=>{sentHistory?.clear();clearLinkedMailboxCache();clearSidebarSnapshots();const owner=preferenceAccount();if(owner?.storageAuthority)void sidebarStore.removeAll({id:owner.id,storageAuthority:owner.storageAuthority}).catch(()=>undefined);void readCache.purge();};
  if(typeof window!=='undefined')window.addEventListener('mw:offline-purge',purgeOfflineCache);
  if(getOwner())onCleanup(()=>{stopCacheAuthority();clearTimeout(sidebarWriteTimer);eventsCountRead?.controller.abort();resetBodyUse();readCache.dispose();if(typeof window!=='undefined')window.removeEventListener('mw:offline-purge',purgeOfflineCache);});
  const messageCacheKey=(id:Id)=>JSON.stringify(['message',id]);
  function cachedMessage(id:Id):Extract<CachedMailRead,{kind:'message'}>|undefined {
    const owner=cacheOwner();if(!owner)return;
    const value=readCache.peek(owner,messageCacheKey(id),'message')?.value;
    return value?.kind==='message'?value:undefined;
  }
  async function restoredMessage(id:Id):Promise<Extract<CachedMailRead,{kind:'message'}>|undefined> {
    const owner=cacheOwner();if(!owner)return;
    const value=await readCache.restore(owner,messageCacheKey(id),'message');
    if(value?.kind!=='message'||!value.email||value.email.id!==id)return;
    // Reapply the current sanitizer instead of trusting HTML saved by an older release.
    const html=await sanitizeStrip(extractHtmlBody(value.email));
    if(cacheOwner()!==owner)return;
    return {...value,html};
  }
  async function fetchFullMessage(account:string,id:Id,signal:AbortSignal,background=false):Promise<CachedMailRead> {
    const bodyUseScope=bodyUseGeneration;
    const response=await jmapCall(emailGetFull(account,id,1_000_000,!background),background?{signal,pace:'background'}:{signal});
    const email=responseFor<EmailGetResponse>(response,'g').list[0]??null;
    signal.throwIfAborted();
    if(email&&missingBodyValues(email)){
      if(background)throw new SpeculativeBodyMissing();
      throw new Error(t('common-error-retry-help'));
    }
    if(email&&!background&&!signal.aborted&&bodyUseScope===bodyUseGeneration)rememberBodyUse(account,id);
    const body=email?extractHtmlBody(email):'';
    // Queue the awaited fallback before warming the reader mode. On a
    // one-worker device the low-priority warmup can otherwise start first.
    const stripped=email?sanitizeStrip(body):null;
    if(body)prefetchSanitized({op:'reader',html:body,blockTrackers:false,cleanLinks:true});
    return {kind:'message',email,html:await stripped};
  }
  async function loadFullMessage(account:string,id:Id,signal:AbortSignal,preview?:object):Promise<Extract<CachedMailRead,{kind:'message'}>> {
    const owner=cacheOwner();
    const bodyUseScope=bodyUseGeneration;
    let fetched=false;
    const fetch=(s:AbortSignal)=>{fetched=true;return fetchFullMessage(account,id,s);};
    const reload=()=>owner?readCache.load(owner,messageCacheKey(id),'message',fetch,{signal,force:true}):fetch(signal);
    let value:CachedMailRead;
    try{value=owner?await readCache.load(owner,messageCacheKey(id),'message',fetch,
      {signal,preview,force:readMailCachePolicy().refreshOnOpen}):await fetch(signal);}
    catch(error){
      if(!(error instanceof SpeculativeBodyMissing)||signal.aborted||isOffline())throw error;
      // A failed speculative read has no cached result. A forced reader
      // load bypasses stale entries and joins any foreground retry already underway.
      value=await reload();
    }
    if(value.kind!=='message')throw new Error(t('mail-toast-load-more-failed'));
    if(value.email&&(missingBodyValues(value.email)||(!fetched&&missingAttachmentMetadata(value.email)))&&!isOffline()&&!signal.aborted){
      const refreshed=await reload();if(refreshed.kind!=='message')throw new Error(t('common-error-retry-help'));value=refreshed;
    }
    if(!fetched&&value.email&&!isOffline()&&!signal.aborted&&bodyUseScope===bodyUseGeneration&&!bodyUseFresh(account,id)){
      if(needsBodyForResources(value.email))await renewBodyUse(account,id);
      else setTimeout(()=>{
        if(!signal.aborted&&bodyUseScope===bodyUseGeneration&&!isOffline())void renewBodyUse(account,id).catch(()=>undefined);
      },0);
    }
    return value;
  }
  class SpeculativeBodyMissing extends Error{}
  function missingBodyValues(email:Email):boolean{
    return [...(email.htmlBody??[]),...(email.textBody??[])].some(part=>part.size>0&&part.partId!==null&&typeof email.bodyValues?.[part.partId]?.value!=='string');
  }
  function missingAttachmentMetadata(email:Email):boolean {
    const parts=(email as Email & {attachments?: {blobId?: string | null}[]}).attachments;
    if (!Array.isArray(parts) || parts.length === 0) return email.hasAttachment === true;
    return parts.some(part=>typeof part?.blobId !== 'string' || part.blobId.length === 0);
  }
  function needsBodyForResources(email:Email):boolean {
    // The stripped fallback hides some remote references that the full reader
    // can still authorize. Inspect the raw HTML part before publishing it.
    for(const part of email.htmlBody??[]){
      const body=part.partId===null?undefined:email.bodyValues?.[part.partId]?.value;
      if(body!==undefined)return /<(?:img|source|video|audio)\b|\b(?:src|srcset|poster|background)\s*=|url\s*\(/i.test(body);
    }
    return false;
  }
  function bodyUseFresh(account:string,id:Id):boolean{
    const previous=bodyUseRequests.get(JSON.stringify([account,id]));
    const age=previous===undefined?-1:Date.now()-previous;
    return age>=0&&age<3600000;
  }
  function rememberBodyUse(account:string,id:Id):void{
    const key=JSON.stringify([account,id]);
    if(bodyUseRequests.size>=512&&!bodyUseRequests.has(key))bodyUseRequests.delete(bodyUseRequests.keys().next().value!);
    bodyUseRequests.set(key,Date.now());
  }
  function cachedForReader(id:Id):Extract<CachedMailRead,{kind:'message'}>|undefined{
    const value=cachedMessage(id),account=accountId();
    if(value?.email&&!isOffline()&&(missingBodyValues(value.email)||missingAttachmentMetadata(value.email)))return;
    // The bounded CID/remote-content authorizer needs a server-side source.
    // Paint resource-free cached text immediately; hydrate media after renewal.
    if(value?.email&&!isOffline()&&account&&!bodyUseFresh(account,id)&&needsBodyForResources(value.email))return;
    return value;
  }
  async function renewBodyUse(account:string,id:Id):Promise<void>{
    const key=JSON.stringify([account,id]);
    if(bodyUseFresh(account,id))return;
    const pending=pendingBodyUse.get(key);if(pending)return pending.renewal;
    const scope=bodyUseGeneration;
    const controller=new AbortController();
    // Shared intent may serve several panes; closing one must not abort another.
    // Transport deadlines still bound this small request.
    const renewal=jmapCall(emailBodyUse(account,id),{signal:controller.signal,pace:'background'}).then(response=>{
      if(controller.signal.aborted||scope!==bodyUseGeneration)return;
      const result=responseFor<EmailGetResponse>(response,'body-use');
      if(!result.list.some(email=>email.id===id))throw new Error(t('common-error-retry-help'));
      rememberBodyUse(account,id);
    }).finally(()=>{if(pendingBodyUse.get(key)?.controller===controller)pendingBodyUse.delete(key);});
    pendingBodyUse.set(key,{controller,renewal});return renewal;
  }
  function prefetchMailbox(id:Id,trigger:PrefetchTrigger):()=>void {
    const owner=cacheOwner(),account=accountId(),box=mailboxById().get(id);
    if(!owner||!account||!box||id===EVENTS_VIEW_ID)return ()=>undefined;
    const request=pageRequest(account,{kind:'mailbox',mailboxId:id},0,pageSize(),true);
    return readCache.prefetch(owner,JSON.stringify(request),'mailbox',async signal=>mailboxReadResponse(await jmapCall(request,{signal,pace:'background'}),account),
      {trigger,folderId:id,...(box.role?{folderRole:box.role}:{})});
  }
  function prefetchMessage(id:Id,trigger:PrefetchTrigger):()=>void {
    const owner=cacheOwner(),account=accountId();
    if(!owner||!account||!listIndex().has(id))return ()=>undefined;
    const selected=selectedMailboxId(),box=selected===null?undefined:mailboxById().get(selected);
    return readCache.prefetch(owner,messageCacheKey(id),'message',signal=>fetchFullMessage(account,id,signal,true),
      {trigger,...(box?{folderId:box.id,...(box.role?{folderRole:box.role}:{})}:{})});
  }
  function setActiveReader(view: MessageView | null): void {
    activeReader()?.setActive(false);cancelMarkRead();setActiveReaderSignal(view);view?.setActive(true);
  }
  function createReaderView(): MessageView {
    const view = createMessageView({
      account: accountId,
      cached:(_account,id)=>cachedForReader(id),
      async load(account, id, signal, preview) {
        try {
          if (isOffline()) throw new NetworkError('offline');
          return await loadFullMessage(account,id,signal,preview);
        } catch (error) {
          if (!(error instanceof NetworkError)) {if(error instanceof ApiError&&[401,403,404].includes(error.status)){readCache.clear();forgetSidebar();}throw error;}
          const cached=cachedMessage(id)??await restoredMessage(id);if(cached)return cached;
          const email=messages().find(message=>message.id===id) ?? null;
          return {email,html:email ? await sanitizeStrip(extractHtmlBody(email)) : null};
        }
      },
      readDelay(email) {
        const decision=decideMarkRead(currentMarkReadPolicy(),{kind:'open',email,mailboxId:searchActive() ? null : selectedMailboxId()});
        return decision.mark ? decision.delayMs : null;
      },
      markRead(id) {void writeKeyword('$seen',new Map([[id,true]]),{quiet:true});},
    });
    const dispose=view.dispose;
    view.dispose=()=>{readerViews.delete(view);if(activeReader()===view) setActiveReader(null);dispose();};
    readerViews.add(view);return view;
  }
  const [exactFromDomain,setExactFromDomain]=createSignal(false);
  const supportsFromDomainSearch=()=>exactFromDomain()||isOffline();
  const [downloadUrl, setDownloadUrl] = createSignal<string | null>(null);
  const [search, setSearch] = createSignal('');
  const [searchActive, setSearchActive] = createSignal(false);

  const isOffline = (): boolean => ctx.online?.() === false;

  // ── paging state (t22-e4) ────────────────────────────────────────────────
  const [total, setTotal] = createSignal<number | null>(null);
  const [loadedStart, writeLoadedStart] = createSignal(0);
  // A distant window retains selected headers for bulk actions, without putting
  // those off-screen selections into the rendered window or its page cursor.
  const [windowIds, setWindowIds] = createSignal<ReadonlySet<Id> | null>(null);
  const windowMessages = createMemo(() => {
    const ids=windowIds();return ids===null?messages():messages().filter(message=>ids.has(message.id));
  });
  function setLoadedStart(position:number):void {writeLoadedStart(position);if(position===0)setWindowIds(null);}
  const [loadingMore, setLoadingMore] = createSignal(false);
  const [loadMoreFailed, setLoadMoreFailed] = createSignal(false);
  let loadMoreAutoRetried = false;
  let loadMoreRetryTimer: ReturnType<typeof setTimeout> | undefined;
  /** Set once a page comes back short: the query has no more rows to give. */
  const [exhausted, setExhausted] = createSignal(true);
  /** The query `loadMore` repeats. `null` before the first list load. */
  const [pageSource, setPageSource] = createSignal<PageSource | null>(null);
  // A full raw page may render no rows while a move is pending. Still advance
  // past that server window rather than repeatedly requesting the same rows.
  let nextServerPosition=0;
  // Server rows of the loaded pages that are never shown (junk, notFound): the next page starts after them.
  let hiddenRows=0;

  // Value-compared for the same reason `virtual.ts`'s `sameWindow` exists: this
  // is read by the virtualizer, and an equal-but-fresh object every tick would
  // re-notify it. `createMemo`'s default `equals` is reference identity, which a
  // freshly built object never satisfies.
  const loadedRange = createMemo(
    () => ({ start: loadedStart(), end: loadedStart() + windowMessages().length }),
    undefined,
    { equals: (a, b) => a.start === b.start && a.end === b.end },
  );

  const hasMore = (): boolean => {
    if (pageSource() === null || exhausted()) return false;
    const t = total();
    // Unknown total: keep going until a short page proves otherwise.
    return t === null || loadedRange().end < t;
  };

  // ── fetch generation guard + abort (t22-e4, L5) ──────────────────────────
  // Every list fetch takes a monotonically increasing generation, and ONLY the
  // newest generation may write `messages` / `total` / `listLoading`. A response
  // from an older generation is dropped, including its `finally` and including
  // its failure.
  //
  // Without this, two list fetches resolving out of order leave the previous
  // folder's rows under the newly selected one with `listLoading` already false
  // — no spinner, no error, wrong mail on screen. It needed two mailbox switches
  // in flight to reproduce before paging; with append-on-scroll every scroll is
  // another racing fetch, so the guard is a precondition of the feature and not
  // a hardening pass over it.
  let listGeneration = 0;
  let inFlight: AbortController | undefined;

  interface ListRequest {
    readonly gen: number;
    readonly signal: AbortSignal;
  }

  function beginListRequest(): ListRequest {
    // Supersede whatever was running: its signal aborts, so a transport that
    // honours it drops the socket, and its generation can no longer win.
    inFlight?.abort();
    const controller = new AbortController();
    inFlight = controller;
    listGeneration += 1;
    for(const [id,move] of relocations)if(move.throughGeneration!==null&&move.throughGeneration<listGeneration)relocations.delete(id);
    // The superseded request's `finally` will not run its own cleanup (it is no
    // longer current), so clear the append flag here or a replace that lands
    // during an append leaves it stuck true. `listLoading` needs no equivalent:
    // only `loadFirstPage` supersedes a `loadFirstPage`, and it re-sets it.
    setLoadingMore(false);
    return { gen: listGeneration, signal: controller.signal };
  }
  const isCurrent = (req: ListRequest): boolean => req.gen === listGeneration;
  const sourceKey=(source:PageSource|null):string=>JSON.stringify(source);
  /** `mail.showSpam` off: `$junk` messages stay out of a folder list even when it comes from the offline read cache, which may predate the keyword (nothing is deleted). */
  function withoutHiddenSpam(rows:Email[]):Email[]{
    return mailFeature('showSpam')?rows:rows.filter(email=>email.keywords?.['$junk']!==true);
  }
  function projectRows(rows:Email[],source:PageSource,req:ListRequest):Email[] {
    if(relocations.size===0)return rows;
    const key=sourceKey(source);
    const scopes=source.kind==='search'?parseQuery(source.filter.text??'').terms.filter(term=>term.kind==='field'&&term.op==='in'):[];
    return rows.flatMap(email=>{
      const move=relocations.get(email.id);
      if(!move||(move.throughGeneration!==null&&req.gen>move.throughGeneration))return [email];
      if(source.kind==='mailbox'){
        if(source.mailboxId===EVENTS_VIEW_ID?move.sourceKey===key:!move.mailboxIds[source.mailboxId])return [];
      }else{
        if(move.sourceKey===key||source.filter.inMailbox&&!move.mailboxIds[source.filter.inMailbox]||source.filter.inMailboxOtherThan?.some(id=>move.mailboxIds[id]))return [];
        if(scopes.some(term=>term.kind==='field'&&(term.negated?Boolean(move.mailboxIds[term.value]):!move.mailboxIds[term.value])))return [];
      }
      return [{...email,mailboxIds:move.mailboxIds}];
    });
  }
  /**
   * Email/get can answer fewer rows than Email/query named (an id that was moved
   * or expunged between the two calls, or a get that dropped some). Ask once more
   * for just the missing ids and merge them back in query order; ids that are
   * still absent are genuinely gone and `ingestPage` counts them as hidden.
   * A failure here keeps the original response: the page must not fail for it.
   */
  async function fillMissing(res: JmapResponse, request: JmapRequest, signal: AbortSignal): Promise<JmapResponse> {
    try {
      const q = responseFor<EmailQueryResponse>(res, 'q').ids;
      const g = responseFor<EmailGetResponse>(res, 'g');
      if (!Array.isArray(q) || q.length <= g.list.length) return res;
      const have = new Set(g.list.map((m) => m.id));
      const missing = q.filter((id) => !have.has(id));
      if (missing.length === 0) return res;
      const get = request.methodCalls.find((c) => c[2] === 'g');
      if (get === undefined) return res;
      const retry = await jmapCall({ ...request, methodCalls: [['Email/get', { accountId: get[1]['accountId'], ids: missing, properties: get[1]['properties'] }, 'g']] }, { signal });
      const extra = new Map(responseFor<EmailGetResponse>(retry, 'g').list.map((m) => [m.id, m] as const));
      if (extra.size === 0) return res;
      const byId = new Map(g.list.map((m) => [m.id, m] as const));
      const list = q.flatMap((id) => { const m = byId.get(id) ?? extra.get(id); return m === undefined ? [] : [m]; });
      return { ...res, methodResponses: res.methodResponses.map((r) => (r[2] === 'g' ? [r[0], { ...(r[1] as object), list }, r[2]] as typeof r : r)) };
    } catch { return res; }
  }

  /**
   * Read one list response. The page's size is the QUERY's (`q.ids`), not the
   * number of rows Email/get returned: a `notFound` id (deleted between the two
   * calls) or a hidden `$junk` row shortens `list` without the query being
   * short, and treating that as the end hid every message after it. `hidden` is
   * the count of server rows that will never be shown (junk, notFound); it
   * offsets the next position and the reported total so both stay in the
   * units of `messages`.
   */
  function ingestPage(res: JmapResponse, src: PageSource, req: ListRequest): { page: Email[]; serverLen: number; hidden: number; relocated: number } {
    const got = responseFor<EmailGetResponse>(res, 'g').list;
    let ids: unknown;
    try { ids = responseFor<EmailQueryResponse>(res, 'q').ids; } catch { ids = undefined; }
    const serverLen = Array.isArray(ids) ? Math.max(ids.length, got.length) : got.length;
    const shown = withoutHiddenSpam(got);
    const page = projectRows(shown, src, req);
    return { page, serverLen, hidden: serverLen - shown.length, relocated: shown.length - page.length };
  }
  function endListRequest(req: ListRequest): void {
    if (isCurrent(req)) inFlight = undefined;
  }

  // `jmapCall(body, { signal })` cancels for real: the transport threads the
  // signal into `fetch` and rethrows the abort reason rather than a
  // `NetworkError`, so a superseded query does not register as going offline.
  const jmapCall: Client['jmap'] = async (request,options) => {
    const mutation=request.methodCalls.some(([method])=>method.endsWith('/set')||method.endsWith('/import'));
    const mutationOwner=mutation?cacheOwner():null;
    if(mutation)readCache.invalidate(undefined,{abort:false});
    try{
      const response=await client.jmap(request,options);
      const destroyed=new Set<string>();let removedFolder=false;
      for(const [method,result] of response.methodResponses){
        if(method==='Email/set'&&Array.isArray(result['destroyed']))for(const id of result['destroyed'])if(typeof id==='string')destroyed.add(messageCacheKey(id));
        if(method==='Mailbox/set'&&Array.isArray(result['destroyed'])&&result['destroyed'].length>0)removedFolder=true;
      }
      if(removedFolder)await readCache.purge(undefined,mutationOwner);
      else if(destroyed.size)await readCache.purgeDestroyed(destroyed,mutationOwner);
      return response;
    }finally{if(mutation&&mutationOwner===cacheOwner())readCache.invalidate(undefined,{abort:false});}
  };

  const [inboxTab, setInboxTab] = createSignal<InboxTab>('focused');
  // `mail.focusedInbox` lives in the shared settings map, so a change made in
  // Settings (or a refreshed administrator default or lock) applies at once.
  const focusedInbox = (): boolean => settings()[FOCUSED_INBOX_SETTING]?.value === true;
  function setFocusedInbox(on: boolean): void {
    if (settings()[FOCUSED_INBOX_SETTING]?.locked === true || focusedInbox() === on) return;
    writeSetting(FOCUSED_INBOX_SETTING, on).catch(() => undefined);
  }
  const [pendingUndo, setPendingUndo] = createSignal<PendingUndo | null>(null);
  let undoToastId:string|undefined;
  const undoNotices=new Map<string,PendingUndo>();
  const focusedSenders = createFocusedSenders();
  const [blocked, setBlocked] = createSignal<string[]>(loadList(BLOCK_KEY));

  // ── undo primitive ──────────────────────────────────────────────────────
  // The pending action is shown as a toast with the action button and the
  // seconds left (components/toast). The toast's clock is the undo window:
  // it stops while the toast is hovered or focused, except for undo-send,
  // whose window is the engine's hold and ends regardless (`hardDeadline`).
  async function runUndo(p: PendingUndo,progress?:UndoWorkGroup): Promise<void> {
    if(undoBusy())return;
    // Through the global history when the action is in it, so Undo/Redo agree with the toast.
    if (p.historyId !== undefined && (await undoOnly(p.historyId,progress)) !== null) return;
    const pending=p.managesUndoProgress?undefined:toast.info(t('mail-undo-working'),{busy:true,persistent:true,duration:Infinity,testId:'mail-undo-progress'});
    try {
      await p.run(progress);
    } catch {
      if(!p.managesUndoProgress)showToast('error', t('mail-undo-failed'));
    } finally {if(pending)toast.dismiss(pending);}
  }
  function showUndo(
    label: string,
    run: (report?:(completed:number)=>void) => Promise<void>,
    ttlMs = 10_000,
    actionLabel = t('mail-undo-action'),
    hardDeadline = false,
    notice: {id?:string;tone?:'info'|'warning';secondary?:{label:string;run:()=>void|Promise<void>};defer?:boolean;count?:number} = {},
    redo?: () => Promise<void>,
  ): PendingUndo | undefined {
    // A replay from the global history raises no toast of its own and records nothing.
    if (undoReplaying()) return;
    if (redo !== undefined) void loadCatalog('undo');
    const current=captureMailAuthority();
    const execute:PendingUndo['run']=notice.count===undefined?()=>run():progress=>runUndoWork(notice.count!,run,current,progress);
    const entry: PendingUndo = { label, actionLabel, run:execute, expiresAt: Date.now() + ttlMs,managesUndoProgress:notice.count!==undefined };
    const id=notice.id??`${UNDO_TOAST_ID}:${newIdempotencyKey()}`;
    // The global history (Undo/Redo buttons) records the same action; the toast's Undo goes through it.
    const recorded = redo === undefined ? null : recordUndoable({
      label, accountId: accountId(), undo: execute, redo,managesUndoProgress:entry.managesUndoProgress===true,
      onSettled: () => toast.dismiss(id),
    });
    if (recorded !== null) entry.historyId = recorded.id;
    if(notice.defer)return entry;
    displayUndo(entry,id,ttlMs,hardDeadline,notice);
    return entry;
  }
  function displayUndo(entry:PendingUndo,id:string,ttlMs=10_000,hardDeadline=false,notice:{tone?:'info'|'warning';secondary?:{label:string;run:()=>void|Promise<void>};closed?:()=>void}={}):void {
    setPendingUndo(entry);
    undoNotices.set(id,entry);
    undoToastId=id;
    toast[notice.tone??'info'](entry.label, {
      id,
      duration: ttlMs,
      countdown: true,
      pausable: !hardDeadline,
      action: { label: entry.actionLabel, run: () => runUndo(entry) },
      ...(notice.secondary?{secondaryAction:notice.secondary}:{}),
      onClose: () => {
        notice.closed?.();
        undoNotices.delete(id);
        if(pendingUndo()===entry){const latest=[...undoNotices].at(-1);undoToastId=latest?.[0];setPendingUndo(latest?.[1]??null);}
      },
    });
  }
  function dismissUndo(): void {
    if(undoToastId)toast.dismiss(undoToastId);
  }
  function clearUndoNotices():void{for(const group of moveNotices.values())toast.dismiss(group.id);moveNotices.clear();for(const id of [...undoNotices.keys()])toast.dismiss(id);undoNotices.clear();undoToastId=undefined;setPendingUndo(null);}
  onCleanup(clearUndoNotices);
  async function undoNow(): Promise<void> {
    const p = pendingUndo();
    dismissUndo();
    if (p === undefined || p === null) return;
    await runUndo(p);
  }

  let matchingHeaders:{account:Id;values:Map<Id,Email>}|undefined;
  const matchingBatches=new Set<string>();
  // ── message-list helpers ─────────────────────────────────────────────────
  // Key by the immutable list snapshot, so a replacement or account switch
  // cannot reuse the previous list's rows. Single lookups need no index.
  const indexes = new WeakMap<Email[], Map<Id, Email>>();
  function listIndex(): Map<Id,Email> {
    const rows = messages();
    let index = indexes.get(rows);
    if (!index) {
      index = new Map();
      for (const row of rows) index.set(row.id, row);
      indexes.set(rows, index);
    }
    return index;
  }

  function patchMessages(patches: ReadonlyMap<Id, Partial<Email>>): void {
    if (!patches.size) return;
    batch(() => {
      const known = matchingHeaders?.account === accountId() ? matchingHeaders.values : undefined;
      const open = legacyOpenEmail();
      for (const [id, patch] of patches) {
        const header = known?.get(id);
        if (header) known?.set(id, {...header, ...patch});
        if (open?.id === id) setOpenEmail({...open, ...patch});
        for (const view of readerViews) view.patch(id, patch);
      }
      setMessages(rows => {
        let next: Email[] | undefined;
        for (let i=0; i<rows.length; i++) {
          const row = rows[i]!;
          const patch = patches.get(row.id);
          if (!patch) continue;
          next ??= rows.slice();
          next[i] = {...row, ...patch};
        }
        return next ?? rows;
      });
    });
  }
  function patchMessage(id: Id, patch: Partial<Email>): void {
    patchMessages(new Map([[id,patch]]));
  }

  /** The message with `id` as the list (or, failing that, the reader) holds it. */
  function findEmail(id: Id, index?: ReadonlyMap<Id, Email>): Email | null {
    const listed = index ? index.get(id) : messages().find((m) => m.id === id);
    if (listed !== undefined) return listed;
    for(const view of readerViews) {const email=view.openEmail();if(email?.id===id) return email;}
    const open = openEmail();
    return open !== null && open.id === id ? open : matchingHeaders?.account===accountId()?matchingHeaders.values.get(id)??null:null;
  }

  /** One id or many, as a duplicate-free array. */
  function asIds(ids: Id | readonly Id[]): Id[] {
    return typeof ids === 'string' ? [ids] : [...new Set(ids)];
  }

  interface Taken {
    email: Email;
    index: number;
  }

  // The virtual list reserves one slot per unfetched message. Keep that tail
  // stable across local moves and rollback, even before queryChanges arrives.
  // Retained off-window headers are outside the paging cursor.
  function replaceMovedRows(next: Email[]): void {
    const before = windowMessages().length;
    batch(() => {
      setMessages(next);
      const delta = windowMessages().length - before;
      if (delta) setTotal(count => count === null ? null : Math.max(0, count + delta));
    });
  }

  /** Remove messages from the current list, returning each with its index for undo. */
  function takeFromList(ids: readonly Id[], keepOpen=false, trash=false): Taken[] {
    const want = new Set(ids);
    const msgs = messages();
    const taken: Taken[] = [];
    msgs.forEach((email, index) => {
      if (want.has(email.id)) taken.push({ email, index });
    });
    if (taken.length === 0) return taken;
    const account=accountId();
    if(trash&&account!==null)messageMotion({kind:'deleting',accountId:account,ids:taken.map(item=>item.email.id)});
    replaceMovedRows(msgs.filter((m) => !want.has(m.id)));
    const open = openEmail();
    if (!keepOpen && open !== null && want.has(open.id)) closeMessage();
    return taken;
  }
  /** Put taken messages back at their original indices (lowest first, so each
   *  index means what it meant when the message was taken). */
  function restoreToList(taken: readonly Taken[]): void {
    if (taken.length === 0) return;
    const msgs = messages();
    // The caller supplies distinct original positions in increasing order.
    // Merge rather than scanning and splicing the array once per message.
    const present = new Set(msgs.map(row => row.id));
    const out: Email[] = [];
    let cursor = 0;
    for (const {email,index} of taken) {
      if (present.has(email.id)) continue;
      while (cursor < msgs.length && out.length < index) out.push(msgs[cursor++]!);
      out.push(email);
      present.add(email.id);
    }
    while (cursor < msgs.length) out.push(msgs[cursor++]!);
    replaceMovedRows(out);
  }

  // ── folder counts (t28-e16) ──────────────────────────────────────────────
  function sortMailboxes(boxes: Mailbox[]): Mailbox[] {
    return [...boxes].sort((a, b) => {
      if (a.role === 'inbox') return -1;
      if (b.role === 'inbox') return 1;
      if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
      return a.name.localeCompare(b.name);
    });
  }

  function captureMailAuthority(): () => boolean {
    const acct = accountId();
    const authority = preferenceAccount();
    return () => acct !== null && accountId() === acct && authority !== null && preferenceAccountIsCurrent(authority);
  }

  // Overlapping writes cannot order their piggyback snapshots. Once the last
  // write settles, fetch a fresh snapshot instead of applying an older reply.
  let countGeneration = -1;
  let countWrites = 0;
  let countVersion = 0;
  let mailboxState:string|undefined;
  let countsDirty = false;
  let countRead: Promise<void> | null = null;
  function countScope(): void {
    const generation = preferenceAccount()?.generation ?? -1;
    if (generation !== countGeneration) {
      countGeneration = generation;
      mailboxState=undefined;
      countWrites = 0;
      countVersion++;
      countsDirty = false;
      countRead = null;
    }
  }
  function readFolderCounts(res: JmapResponse, callId: string): MailboxGetResponse | undefined {
    const found = res.methodResponses.find(m => m[0] === 'Mailbox/get' && m[2] === callId);
    const value = found?.[1] as Partial<MailboxGetResponse> | undefined;
    const list = value?.list;
    if (value?.accountId !== accountId() || !Array.isArray(list) || list.some(b =>
      !b || typeof b.id !== 'string' || !Number.isSafeInteger(b.unreadEmails) || b.unreadEmails < 0 ||
      !Number.isSafeInteger(b.totalEmails) || b.totalEmails < 0)) return undefined;
    return value as MailboxGetResponse;
  }
  function applyCounts(res: JmapResponse): boolean {
    const value = readFolderCounts(res, COUNTS_CALL_ID);
    if (!value) return false;
    const byId = new Map(value.list.map(b => [b.id, b]));
    setMailboxes(boxes => boxes.map(b => {
      const fresh = byId.get(b.id);
      if (!fresh) return b;
      // A rename (t65), here or on another device, keeps the id: the name,
      // nesting and rights follow it, so the tree, tabs and counts stay put.
      const renamed = typeof fresh.name === 'string' && fresh.name !== b.name;
      const moved = (fresh.parentId === null || typeof fresh.parentId === 'string') && fresh.parentId !== b.parentId;
      const upstream = typeof fresh.mailwomanUpstreamName === 'string' && fresh.mailwomanUpstreamName !== b.mailwomanUpstreamName;
      const rights = fresh.myRights !== undefined && JSON.stringify(fresh.myRights) !== JSON.stringify(b.myRights);
      if (fresh.unreadEmails === b.unreadEmails && fresh.totalEmails === b.totalEmails && !renamed && !moved && !upstream && !rights) return b;
      return {
        ...b, unreadEmails: fresh.unreadEmails, totalEmails: fresh.totalEmails,
        ...(renamed ? { name: fresh.name } : {}),
        ...(moved ? { parentId: fresh.parentId } : {}),
        ...(upstream ? { mailwomanUpstreamName: fresh.mailwomanUpstreamName!, ...(typeof fresh.mailwomanPath === 'string' ? { mailwomanPath: fresh.mailwomanPath } : {}) } : {}),
        ...(rights ? { myRights: fresh.myRights! } : {}),
      };
    }));
    return true;
  }
  async function reconcileCounts(): Promise<void> {
    countScope();
    countsDirty = true;
    if (countWrites > 0) return;
    if (countRead) return countRead;
    const current = captureMailAuthority();
    const acct = accountId();
    if (!current() || acct === null || isOffline()) return;
    const read = (async () => {
      while (current() && countsDirty && countWrites === 0) {
        countsDirty = false;
        const version = countVersion;
        const since=mailboxState;
        try {
          const delta=since?await collectionDelta('Mailbox',acct,since,[CAP_CORE,CAP_MAIL],jmapCall):undefined;
          if(!current())return;
          if(delta&&mailboxState!==since){countsDirty=true;continue;}
          if(delta&&delta.changed.length===0&&delta.destroyed.length===0){
            if(version===countVersion&&countWrites===0)mailboxState=delta.state;
            else countsDirty=true;
            continue;
          }
          const request=mailboxGet(acct);
          if(delta)request.methodCalls[0]![1]['ids']=delta.changed;
          const shared:Promise<JmapResponse>|undefined=delta?undefined:firstFoldersFor(acct);
          const response:JmapResponse=await (shared??jmapCall(request));
          if (!current()) return;
          if(delta&&mailboxState!==since){countsDirty=true;continue;}
          if (version === countVersion && countWrites === 0) {
            const value=readFolderCounts(response,'c0');
            if(!value)return;
            let next=value.list;
            if(delta){
              const returned=new Set(value.list.map(box=>box.id));
              if(delta.changed.length!==returned.size||delta.changed.some(id=>!returned.has(id))){
                // A changed folder may have been removed before its get. Retry
                // once from a full list instead of showing an incomplete delta.
                mailboxState=undefined;countsDirty=true;continue;
              }
              const byId=new Map(mailboxes().map(box=>[box.id,box]));
              for(const id of delta.destroyed)byId.delete(id);
              for(const box of value.list)byId.set(box.id,box);
              next=[...byId.values()];
            }
            await publishFolderList(sortMailboxes(next),delta?.state??value.state);
          } else countsDirty = true;
        } catch(error) {
          if(current())refusedFolders(error);
          return; // Retain the tree during transient failures.
        }
      }
    })();
    countRead = read;
    try { await read; } finally { if (countRead === read) countRead = null; }
  }
  function beginCountWrite(): (response?: JmapResponse) => Promise<void> {
    countScope();
    const current = captureMailAuthority();
    if (countWrites > 0) countsDirty = true;
    countWrites++;
    countVersion++;
    return async response => {
      if (!current()) return;
      countWrites--;
      if (!countsDirty && response && applyCounts(response)) return;
      countsDirty = true;
      if (countWrites === 0) await reconcileCounts();
    };
  }

  /** Move the unread badges as if each message in `emails` became `seen`, before
   *  the server answers (and offline, where it does not). `applyCounts` replaces
   *  the guess with the server's numbers when they come. */
  function shiftUnread(emails: readonly Email[], seen: boolean): void {
    const delta = new Map<Id, number>();
    for (const e of emails) {
      // The caller already excluded unchanged rows, including on rollback.
      for (const [box, inBox] of Object.entries(e.mailboxIds ?? {})) {
        if (inBox) delta.set(box, (delta.get(box) ?? 0) + (seen ? -1 : 1));
      }
    }
    if (delta.size === 0) return;
    setMailboxes((boxes) =>
      boxes.map((b) => {
        const d = delta.get(b.id);
        return d === undefined ? b : { ...b, unreadEmails: Math.max(0, b.unreadEmails + d) };
      }),
    );
  }

  function clearFolderUnread(ids: readonly string[]): void {
    const set = new Set(ids);
    setMailboxes((boxes) => boxes.map((b) => (set.has(b.id) && b.unreadEmails > 0 ? { ...b, unreadEmails: 0 } : b)));
  }

  /** The ids of `ids` that an `updateEmails` response did not update: those in
   *  `notUpdated`, or all of them when the `Email/set` call itself failed. */
  function refusedUpdates(res: JmapResponse, ids: readonly Id[]): Set<Id> {
    const found = res.methodResponses.find((m) => m[2] === 'set');
    if (found === undefined) return new Set();
    if (found[0] === 'error') return new Set(ids);
    const notUpdated = (found[1] as Partial<EmailSetResponse>).notUpdated;
    if (!notUpdated) return new Set();
    const requested = new Set(ids);
    return new Set(Object.keys(notUpdated).filter(id => requested.has(id)));
  }

  // Large selections still have one optimistic transition and one undo.
  // Only the last batch's Mailbox/get represents the resulting counts.
  async function sendUpdates(account:Id, patches:Record<Id,Record<string,unknown>>):Promise<JmapResponse> {
    const ids=Object.keys(patches);
    const limit=5000; // mw-engine jmap_core::MAX_OBJECTS
    if(ids.length<=limit) return jmapCall(updateEmails(account,patches));
    const current=captureMailAuthority();
    const refused: Record<Id,unknown>=Object.create(null);
    let last:JmapResponse|undefined;
    for(let start=0; start<ids.length; start+=limit){
      if(!current())throw new UndoUnavailable();
      const chunk=ids.slice(start,start+limit);
      try {
        last=await jmapCall(updateEmails(account,Object.fromEntries(chunk.map(id=>[id,patches[id]!])),start+chunk.length===ids.length));
        const response=last.methodResponses.find(row=>row[2]==='set');
        if(!response) throw new Error(t('mail-toast-update-failed'));
        if(response[0]==='error'){
          for(const id of ids.slice(start))refused[id]=response[1];
          break;
        }
        const failures=(response[1] as Partial<EmailSetResponse>).notUpdated;
        if(failures) for(const id of chunk) if(Object.hasOwn(failures,id))refused[id]=failures[id];
      } catch(error) {
        if(!start||!current())throw error;
        // Already accepted batches stay committed. Reconcile counts after a
        // transport failure rather than publishing an earlier count snapshot.
        for(const id of ids.slice(start))refused[id]={type:'serverFail'};
        last=undefined;
        break;
      }
    }
    const counts=last?.methodResponses.filter(row=>row[2]===COUNTS_CALL_ID)??[];
    return {sessionState:last?.sessionState??'',methodResponses:[['Email/set',{accountId:account,notUpdated:refused},'set'],...counts]};
  }

  /** Why the server refused a set: the first `notUpdated` type (and description), or the method error's type. Empty when it said nothing. */
  function refusalReason(res: JmapResponse): string {
    const found = res.methodResponses.find((m) => m[2] === 'set');
    if (found === undefined) return '';
    const body = found[1] as { type?: unknown; description?: unknown; notUpdated?: Record<string, { type?: unknown; description?: unknown }> | null };
    const one = found[0] === 'error' ? body : Object.values(body.notUpdated ?? {})[0];
    if (one === undefined || typeof one.type !== 'string') return '';
    return typeof one.description === 'string' && one.description !== '' ? `${one.type}: ${one.description}` : one.type;
  }
  /** A failed move is never silent: its reason is in the toast and reaches the client error reporter. */
  function reportMoveFailure(error: unknown, kind: string, target: Id): string {
    const reason = error instanceof Error ? (error.name !== 'Error' ? error.name : error.message) : String(error);
    try { reportBoundaryError(error instanceof Error ? error : new Error(`${kind}: ${reason}`), (roleOf(mailboxes(), 'trash') === target ? 'mail/trash' : 'mail/move')); } catch { /* reporting never blocks the toast */ }
    return reason;
  }

  // ── selection (t28-e16) ──────────────────────────────────────────────────
  const [selection, setSelectionRaw] = createSignal<ReadonlySet<Id>>(new Set());
  // Limited to what the list holds, so a message archived elsewhere, or dropped
  // by a refresh, is neither counted in the bulk bar nor acted on.
  const selectedIds = createMemo<ReadonlySet<Id>>(() => {
    const raw = selection();
    if (raw.size === 0) return raw;
    const present = new Set<Id>();
    for (const m of messages()) if (raw.has(m.id)) present.add(m.id);
    return present;
  });
  const selectionTopic=()=>`selection:${JSON.stringify(pageSource())}`;
  const stopSelectionSync=observeSharedViews(view=>{if(view.topic===selectionTopic()&&Array.isArray(view.value)&&view.value.length<=10000&&view.value.every(id=>typeof id==='string'))setSelectionRaw(new Set(view.value));});
  if(getOwner())onCleanup(stopSelectionSync);
  let selectionRevision=0;
  createEffect(()=>{const owner=preferenceAccount(),topic=selectionTopic(),revision=++selectionRevision;if(!owner?.storageAuthority)return;void readSharedView(topic).then(value=>{if(selectionRevision===revision&&preferenceAccountIsCurrent(owner)&&topic===selectionTopic()&&Array.isArray(value)&&value.length<=10000&&value.every(id=>typeof id==='string'))setSelectionRaw(new Set(value));});});
  function shareSelection():void{selectionRevision++;void publishSharedView(selectionTopic(),[...selection()]);}
  function setSelection(ids: Iterable<Id>,headers:readonly Email[]=[]): void {
    const selected=new Set(ids);
    batch(()=>{
      if(headers.length){
        // Selected headers remain available to bulk actions, outside the visible page.
        if(windowIds()===null)setWindowIds(new Set(windowMessages().map(message=>message.id)));
        const held=new Set(messages().map(message=>message.id));
        setMessages([...messages(),...headers.filter(message=>selected.has(message.id)&&!held.has(message.id))]);
      }
      setSelectionRaw(selected);
    });shareSelection();
  }
  function toggleSelection(ids: readonly Id[]): void {
    if (listLoading()) return;
    if (ids.length === 0) return;
    const current = selectedIds();
    const next = new Set(current);
    if (ids.every((id) => current.has(id))) for (const id of ids) next.delete(id);
    else for (const id of ids) next.add(id);
    setSelectionRaw(next);shareSelection();
  }
  function clearSelection(): void {
    if (selection().size > 0) {setSelectionRaw(new Set<Id>());shareSelection();}
  }
  function selectAllInView(): void {
    if (listLoading()) return;
    setSelection(listMessages().map((m) => m.id));
  }
  function actionTargets(): Id[] {
    const sel = selectedIds();
    if (sel.size > 0) return messages().filter((m) => sel.has(m.id)).map((m) => m.id);
    const open = openEmail();
    return open !== null ? [open.id] : [];
  }

  // ── read / flagged marks, batched (t28-e16) ──────────────────────────────
  /**
   * Write one keyword for many messages in ONE request. `changes` maps each id
   * to the value wanted; ids already in that state, or not loaded, are skipped.
   * The list and the unread badges change first; ids the server refuses (or all
   * of them, when the request fails) are put back. Resolves to the number of
   * messages changed: 0 when there was nothing to do or the write failed.
   *
   * `quiet` is for writes the user did not ask for (mark-read on open): a
   * failure is put back without a toast.
   */
  async function writeKeyword(
    keyword: string,
    changes: ReadonlyMap<Id, boolean>,
    opts: { quiet?: boolean; accepted?: Set<Id> } = {},
  ): Promise<number> {
    const acct = accountId();
    const current = captureMailAuthority();
    if (acct === null || !current()) return 0;
    const touched: { before: Email; on: boolean }[] = [];
    const index = changes.size > 1 ? listIndex() : undefined;
    for (const [id, on] of changes) {
      const before = findEmail(id,index);
      if (before === null || (before.keywords?.[keyword] === true) === on) continue;
      touched.push({ before, on });
    }
    if (touched.length === 0) return 0;

    const withKeyword = (email: Email, on: boolean): Record<string, boolean> => {
      const keywords = { ...(email.keywords ?? {}) };
      if (on) keywords[keyword] = true;
      else delete keywords[keyword];
      return keywords;
    };
    function apply(items: readonly {before:Email; on:boolean}[], rollback:boolean): void {
      const patches = new Map<Id,Partial<Email>>();
      const read:Email[] = [], unread:Email[] = [];
      const live = rollback && items.length > 1 ? listIndex() : undefined;
      for (const {before,on} of items) {
        const next = rollback ? !on : on;
        // A later operation may have changed another keyword while we waited.
        const row = rollback ? findEmail(before.id,live) ?? before : before;
        patches.set(before.id,{keywords:withKeyword(row,next)});
        if (keyword === '$seen') (next ? read : unread).push(before);
      }
      batch(() => {
        if (read.length) shiftUnread(read,true);
        if (unread.length) shiftUnread(unread,false);
        patchMessages(patches);
      });
    }
    apply(touched,false);
    const putBack = (items: typeof touched) => apply(items,true);

    if (isOffline() && ctx.enqueueOffline) {
      for (const { before, on } of touched) {
        if (!current()) return 0;
        await ctx.enqueueOffline('flag', { accountId: acct, emailId: before.id, keyword, value: on, previousValue:before.keywords?.[keyword]===true });
      }
      if (opts.accepted && current()) for (const {before} of touched) opts.accepted.add(before.id);
      return current() ? touched.length : 0;
    }

    const ids = touched.map((x) => x.before.id);
    const patches: Record<Id, Record<string, unknown>> = {};
    for (const { before, on } of touched) patches[before.id] = { [`keywords/${keyword}`]: on ? true : null };
    const finishCounts = beginCountWrite();
    let res: JmapResponse;
    try {
      res = await sendUpdates(acct, patches);
    } catch {
      if(!current())return 0;
      putBack(touched);
      await finishCounts();
      if (!current()) return 0;
      if (opts.quiet !== true) showToast('error', t('mail-toast-update-failed'));
      return 0;
    }
    if(!current())return 0;
    const refused = refusedUpdates(res, ids);
    if (refused.size > 0) {
      putBack(touched.filter((x) => refused.has(x.before.id)));
      if (opts.quiet !== true) showToast('error', t('mail-toast-update-refused', { count: refused.size }));
    }
    await finishCounts(res);
    if (!current()) return 0;
    ctx.broadcastChange?.();
    if (opts.accepted) for (const id of ids) if (!refused.has(id)) opts.accepted.add(id);
    return touched.length - refused.size;
  }

  /** Each id's current state of `keyword`, for an undo to restore. */
  function keywordSnapshot(ids: readonly Id[], keyword: string): Map<Id, boolean> {
    const out = new Map<Id, boolean>();
    const index = ids.length > 1 ? listIndex() : undefined;
    for (const id of ids) {
      const email = findEmail(id,index);
      if (email !== null) out.set(id, email.keywords?.[keyword] === true);
    }
    return out;
  }

  /** A keyword change the user asked for over `ids`, with the shared undo. */
  async function markWithUndo(
    ids: readonly Id[],
    keyword: string,
    on: boolean,
    label: (count: number) => string,
  ): Promise<void> {
    const current = captureMailAuthority();
    const prior = keywordSnapshot(ids, keyword);
    const accepted = new Set<Id>();
    const written = await writeKeyword(keyword, new Map(ids.map((id) => [id, on])), {accepted});
    if (written === 0 || !current()) return;
    for (const id of prior.keys()) if (!accepted.has(id)) prior.delete(id);
    showUndo(label(written), async () => {
      if(!current())return;
      await writeKeywordById(keyword, prior);
    }, 10_000, t('mail-undo-action'), false, {}, async () => {
      if(!current())throw new UndoUnavailable();
      await writeKeywordById(keyword, new Map([...accepted].map((id) => [id, on])));
    });
  }

  /** A keyword change for the undo history: messages the list holds go through `writeKeyword` (list, badges); the rest straight to the server, and a message that no longer exists fails the undo. */
  async function writeKeywordById(keyword: string, changes: ReadonlyMap<Id, boolean>): Promise<void> {
    const acct = accountId();
    if (acct === null) throw new UndoUnavailable();
    const loaded = new Map<Id, boolean>(), absent = new Map<Id, boolean>();
    const index = changes.size > 1 ? listIndex() : undefined;
    for (const [id, on] of changes) (findEmail(id,index) !== null ? loaded : absent).set(id, on);
    if (loaded.size > 0) await writeKeyword(keyword, loaded);
    if (absent.size === 0) return;
    if (isOffline() && ctx.enqueueOffline) {
      for (const [id, on] of absent) await ctx.enqueueOffline('flag', { accountId: acct, emailId: id, keyword, value: on });
      return;
    }
    const patches: Record<Id, Record<string, unknown>> = {};
    for (const [id, on] of absent) patches[id] = { [`keywords/${keyword}`]: on ? true : null };
    const finishCounts = beginCountWrite();
    let res: JmapResponse;
    try { res = await sendUpdates(acct, patches); } catch (error) { await finishCounts(); throw error; }
    const refused = refusedUpdates(res, Object.keys(patches));
    await finishCounts(res);
    if (refused.size === absent.size && loaded.size === 0) throw new UndoUnavailable(t('undo-reason-gone'));
    ctx.broadcastChange?.();
  }

  async function markRead(ids: Id | readonly Id[], read: boolean): Promise<void> {
    const list = asIds(ids);
    // Marking the open message unread must not be undone a moment later by the
    // mark-read-on-open timer still running for it.
    const open = openEmail();
    if (!read && open !== null && list.includes(open.id)) cancelMarkRead();
    await markWithUndo(list, '$seen', read, (count) =>
      read ? t('mail-toast-marked-read', { count }) : t('mail-toast-marked-unread', { count }),
    );
  }

  async function flagMessage(ids: Id | readonly Id[], flagged: boolean): Promise<void> {
    const list=asIds(ids),index=list.length>1?listIndex():undefined;
    const snapshots=flagged?list.map(id=>({id,email:findEmail(id,index)})):[];
    if(flagged&&snapshots.some(item=>item.email?.keywords?.['mw-followup-completed'])){
      const before=snapshots.filter((item):item is {id:Id;email:Email}=>item.email!=null);
      const authority=captureMailAuthority(),written:typeof before=[];let failed=0;
      for(const item of before){if(!authority())return;try{await writeFollowUp(item.id,item.email.followUpAt??null,false,true);written.push(item);}catch{failed++;}}
      if(!authority())return;
      if(failed)showToast('error',t('mail-toast-update-refused',{count:failed}));
      if(written.length===0)return;
      showUndo(t('mail-toast-flagged',{count:written.length}),async()=>{for(const item of written){if(!authority())return;await writeFollowUp(item.id,item.email.followUpAt??null,item.email.keywords?.['mw-followup-completed']===true,item.email.keywords?.['$flagged']===true);}},10_000,t('mail-undo-action'),false,{},async()=>{for(const item of written){if(!authority())return;await writeFollowUp(item.id,item.email.followUpAt??null,false,true);}});
      return;
    }
    await markWithUndo(list, '$flagged', flagged, (count) =>
      flagged ? t('mail-toast-flagged', { count }) : t('mail-toast-unflagged', { count }),
    );
  }

  async function markReplyState(ids: Id | readonly Id[], keyword: '$answered' | '$forwarded', on: boolean): Promise<void> {
    const key = keyword === '$answered' ? (on ? 'mail-toast-marked-answered' : 'mail-toast-marked-unanswered') : (on ? 'mail-toast-marked-forwarded' : 'mail-toast-marked-not-forwarded');
    await markWithUndo(asIds(ids), keyword, on, (count) => t(key, { count }));
  }

  // ── mark read on open (t28-e16, D-16) ────────────────────────────────────
  // One pending timer at most: opening another message, closing the reader,
  // switching folder or signing out cancels it, so only a message that stayed
  // on screen for the whole delay is marked. The decision is `readPolicy.ts`'s.
  let markReadTimer: ReturnType<typeof setTimeout> | undefined;
  function cancelMarkRead(): void {
    if (markReadTimer !== undefined) clearTimeout(markReadTimer);
    markReadTimer = undefined;
  }
  function scheduleMarkRead(email: Email): void {
    cancelMarkRead();
    const decision = decideMarkRead(currentMarkReadPolicy(), {
      kind: 'open',
      email,
      mailboxId: searchActive() ? null : selectedMailboxId(),
    });
    if (!decision.mark) return;
    const fire = (): void => {
      markReadTimer = undefined;
      if (openEmail()?.id !== email.id) return;
      void writeKeyword('$seen', new Map([[email.id, true]]), { quiet: true });
    };
    if (decision.delayMs === 0) fire();
    else markReadTimer = setTimeout(fire, decision.delayMs);
  }

  // ── raw mutators (no undo) ───────────────────────────────────────────────
  // Route a mutation to the offline replay queue when the network is down;
  // otherwise send it directly and notify peer tabs to refetch (multi-window).
  async function rawKeyword(id: Id, keyword: string, on: boolean): Promise<void> {
    const acct = accountId();
    if (acct === null) return;
    const current = findEmail(id);
    const keywords = { ...(current?.keywords ?? {}) };
    if (on) keywords[keyword] = true;
    else delete keywords[keyword];
    patchMessage(id, { keywords });
    if (isOffline() && ctx.enqueueOffline) {
      await ctx.enqueueOffline('flag', { accountId: acct, emailId: id, keyword, value: on,previousValue:current?.keywords?.[keyword]===true });
      return;
    }
    await jmapCall(setEmailKeyword(acct, id, keyword, on));
    ctx.broadcastChange?.();
  }
  async function rawMeta(id: Id, patch: Partial<Email>): Promise<void> {
    const acct = accountId();
    if (acct === null) return;
    patchMessage(id, patch);
    if(isOffline()){
      if(!ctx.enqueueOffline)throw new Error(t('mail-offline'));
      await ctx.enqueueOffline('pim',{request:setEmailMeta(acct,id,patch),callId:'set'});return;
    }
    await jmapCall(setEmailMeta(acct, id, patch));
    ctx.broadcastChange?.();
  }

  // ── tags ─────────────────────────────────────────────────────────────────
  async function tagMessages(ids: readonly Id[],keyword:string,on:boolean,displayName=keyword):Promise<void> {
    if(!/^[a-zA-Z0-9_-]{1,255}$/.test(keyword))return;
    await markWithUndo(ids,keyword,on,count=>t(on?'mail-toast-labels-added':'mail-toast-labels-removed',{count,label:isolate(toastTarget(displayName,keyword))}));
  }
  async function applyTag(id: Id, keyword: string): Promise<void> {
    await rawKeyword(id, keyword, true);
    showUndo(t('mail-toast-label-added'), () => rawKeyword(id, keyword, false), 10_000, t('mail-undo-action'), false, {}, () => rawKeyword(id, keyword, true));
  }
  async function removeTag(id: Id, keyword: string): Promise<void> {
    await rawKeyword(id, keyword, false);
    showUndo(t('mail-toast-label-removed'), () => rawKeyword(id, keyword, true), 10_000, t('mail-undo-action'), false, {}, () => rawKeyword(id, keyword, false));
  }

  // ── pin / snooze / follow-up ──────────────────────────────────────────────
  async function pinMessage(id: Id, pinned: boolean): Promise<void> {
    const target = toastTarget(findEmail(id)?.subject, t('mail-no-subject'));
    const prev = messages().find((m) => m.id === id)?.pinned ?? false;
    await rawMeta(id, { pinned });
    showUndo(pinned ? t('mail-toast-pinned', { target }) : t('mail-toast-unpinned', { target }), () => rawMeta(id, { pinned: prev }), 10_000, t('mail-undo-action'), false, {}, () => rawMeta(id, { pinned }));
  }
  async function snoozeMessage(id: Id, untilIso: string): Promise<void> {
    const prev = messages().find((m) => m.id === id)?.snoozedUntil ?? null;
    await rawMeta(id, { snoozedUntil: untilIso });
    showUndo(t('mail-toast-snoozed'), () => rawMeta(id, { snoozedUntil: prev }), 10_000, t('mail-undo-action'), false, {}, () => rawMeta(id, { snoozedUntil: untilIso }));
  }
  async function unsnoozeMessage(id: Id): Promise<void> {
    await rawMeta(id, { snoozedUntil: null });
  }
  let followUpSequence=0;
  const followUpOperations=new Map<Id,number>();
  async function writeFollowUp(id:Id,at:string|null,completed:boolean,flagged:boolean):Promise<void>{
    const acct=accountId();if(!acct)return;
    const owner=preferenceAccount(),operation=++followUpSequence;
    if(followUpOperations.size>=2000)followUpOperations.delete(followUpOperations.keys().next().value!);
    followUpOperations.set(id,operation);
    const current=()=>accountId()===acct&&preferenceAccount()?.generation===owner?.generation&&followUpOperations.get(id)===operation;
    const previous=findEmail(id);if(!previous)return;
    const restore=()=>{if(!current())return;const keywords={...findEmail(id)?.keywords};for(const key of ['$flagged','mw-followup-completed']){if(previous.keywords?.[key])keywords[key]=true;else delete keywords[key];}patchMessage(id,{followUpAt:previous.followUpAt??null,keywords});};
    const keywords={...previous.keywords};
    if(completed)keywords['mw-followup-completed']=true;else delete keywords['mw-followup-completed'];
    if(flagged)keywords['$flagged']=true;else delete keywords['$flagged'];
    patchMessage(id,{followUpAt:at,keywords});
    if(isOffline()){
      try{
        if(!ctx.enqueueOffline)throw new Error(t('mail-offline'));
        const baseline=await client.jmap({using:[CAP_CORE,CAP_MAIL],methodCalls:[['Email/get',{accountId:acct,ids:[id],properties:['id','keywords']},'followup-baseline']]});
        if(!current())throw new UndoUnavailable();
        const state=responseFor<EmailGetResponse>(baseline,'followup-baseline').state;
        if(!state)throw new Error(t('mail-offline'));
        const request=updateEmails(acct,{[id]:{followUpAt:at,'keywords/mw-followup-completed':completed?true:null,'keywords/$flagged':flagged?true:null}});
        request.methodCalls[0]![1]['ifInState']=state;
        await ctx.enqueueOffline('pim',{request,callId:'set'});
      }catch(error){restore();throw error;}
      return;
    }
    try{
      const response=await jmapCall(updateEmails(acct,{[id]:{followUpAt:at,'keywords/mw-followup-completed':completed?true:null,'keywords/$flagged':flagged?true:null}}));
      const result=response.methodResponses?.find(call=>call[0]==='Email/set');
      if(!result||result[1]['notUpdated']&&Object.prototype.hasOwnProperty.call(result[1]['notUpdated'],id))throw new Error(t('mail-toast-update-failed'));
      ctx.broadcastChange?.();
    }catch(error){restore();throw error;}
  }
  async function setFollowUp(id: Id, atIso: string | null): Promise<void> {
    const previous=findEmail(id);if(!previous)return;
    const before={at:previous.followUpAt??null,done:previous.keywords?.['mw-followup-completed']===true,flag:previous.keywords?.['$flagged']===true};
    const after={at:atIso,done:false,flag:atIso!==null};
    const account=accountId(),generation=preferenceAccount()?.generation;
    const pending=writeFollowUp(id,after.at,after.done,after.flag),operation=followUpOperations.get(id);await pending;
    if(account!==accountId()||generation!==preferenceAccount()?.generation||followUpOperations.get(id)!==operation)return;
    showUndo(t(atIso?'mail-toast-follow-up-set':'mail-toast-follow-up-cleared'),()=>writeFollowUp(id,before.at,before.done,before.flag),10_000,t('mail-undo-action'),false,{},()=>writeFollowUp(id,after.at,after.done,after.flag));
  }
  async function completeFollowUp(id:Id):Promise<void>{
    const previous=findEmail(id);if(!previous)return;
    const before={at:previous.followUpAt??null,done:previous.keywords?.['mw-followup-completed']===true,flag:previous.keywords?.['$flagged']===true};
    const account=accountId(),generation=preferenceAccount()?.generation;
    const pending=writeFollowUp(id,null,true,false),operation=followUpOperations.get(id);await pending;
    if(account!==accountId()||generation!==preferenceAccount()?.generation||followUpOperations.get(id)!==operation)return;
    showUndo(t('mail-toast-follow-up-finished'),()=>writeFollowUp(id,before.at,before.done,before.flag),10_000,t('mail-undo-action'),false,{},()=>writeFollowUp(id,null,true,false));
  }

  // ── archive / trash / move / spam ─────────────────────────────────────────
  interface MoveNotice {id:string;at:number;pending:number;total:number;completed:number;entries:PendingUndo[];closed:boolean}
  const moveNotices=new Map<string,MoveNotice>();
  /** Rapid gestures share a notice, but keep their independent server writes and history entries. */
  function beginMoveNotice(key:string,count:number,message:(count:number)=>string):MoveNotice {
    let group=moveNotices.get(key);
    if(!group||group.closed||Date.now()-group.at>1500){
      group={id:`mail-move:${newIdempotencyKey()}`,at:Date.now(),pending:0,total:0,completed:0,entries:[],closed:false};
      moveNotices.set(key,group);
    }
    group.at=Date.now();group.pending++;group.total+=count;
    const active=group;
    // An older Undo must not remain active while this group is still changing.
    const previous=undoNotices.get(group.id);undoNotices.delete(group.id);
    if(previous&&pendingUndo()===previous){const latest=[...undoNotices].at(-1);undoToastId=latest?.[0];setPendingUndo(latest?.[1]??null);}
    toast.info(message(group.total),{id:group.id,busy:true,persistent:true,duration:Infinity,testId:'mail-move-progress',onClose:()=>{active.closed=true;if(moveNotices.get(key)===active)moveNotices.delete(key);}});
    return group;
  }
  /**
   * Move `ids` to `targetMailboxId` with the shared undo. Online, every id goes
   * in ONE `Email/set` (t28-e16); offline, each is queued as its own move (the
   * replay queue's unit). Rows leave the list at once; ids the server refuses,
   * or all of them when the request fails, come back.
   */
  async function relocateWithUndo(
    ids: readonly Id[],
    targetMailboxId: Id,
    label: (count: number) => string,
    progress = false,
    onMoved?: (ids:readonly Id[])=>void,
    knownEmails: readonly Email[] = [],
    keepOpen = false,
    classification?: SpamClassification,
  ): Promise<void> {
    const acct = accountId();
    const current = captureMailAuthority();
    const source = pageSource();
    const origin=sourceKey(source);
    if (acct === null || !current()) return;
    const folder=isolate(mailboxes().find(box=>box.id===targetMailboxId)?.name??t('mail-folder-fallback'));
    const listed=listIndex();
    const knownById=new Map(knownEmails.map(email=>[email.id,email]));
    const requested=[...new Set(ids)];
    const toMove=requested.filter(id=>{
      if(classification)return true;
      // The reader can show the optimistic destination while a prior move
      // is still in flight. Only settled membership is a same-folder move.
      if(relocations.get(id)?.throughGeneration===null)return true;
      const email=listed.get(id)??knownById.get(id)??findEmail(id,listed);
      return email?.mailboxIds?.[targetMailboxId]!==true;
    });
    const alreadyThere=requested.length-toMove.length;
    if(alreadyThere){
      toast.info(t('mail-toast-already-in-folder',{count:alreadyThere,folder}),{testId:'mail-move-already-in-folder'});
    }
    if(!toMove.length)return;
    const role=mailboxes().find(box=>box.id===targetMailboxId)?.role;
    // The message open in the reader, when the list does not hold it (opened from search, a thread, a link, or
    // while the list reloads) is still moved: it joins the move as an off-list
    // item (index -1) that undo gives back to the server but not to the list.
    let taken = takeFromList(toMove,keepOpen,role==='trash');
    const offList = toMove.filter((id) => !listed.has(id));
    if (offList.length > 0) {
      const open = openEmail();
      for (const id of offList) {
        const known = open !== null && open.id === id ? open : knownById.get(id)??(keepOpen?findEmail(id,listed):null);
        if (known !== null) taken.push({ email: known, index: -1 });
        if (!keepOpen && known !== null && open !== null && open.id === id) closeMessage();
      }
    }
    if (taken.length === 0) return;
    const markMovedRead=appliedOverride('markMovedRead',targetMailboxId,accountUiPreferences().folderProps)===true;
    const destination = { [targetMailboxId]: true };
    const movedKeywords = (email: Email) => {
      const keywords = markMovedRead ? { ...email.keywords, $seen: true } : email.keywords ?? {};
      return classification ? classifyKeywords(keywords, classification) : keywords;
    };
    const originallyTaken=taken;
    const restore = (items: readonly Taken[]) => {
      if(!current()||sourceKey(pageSource())!==origin)return;
      const allowed=items.filter(item=>!relocations.has(item.email.id)||relocations.get(item.email.id)?.token===token);
      const present=new Set(messages().map(email=>email.id)),returning=new Set(allowed.map(item=>item.email.id));
      const absent=originallyTaken.filter(item=>item.index>=0&&!present.has(item.email.id)&&!returning.has(item.email.id));let removedBefore=0;
      restoreToList([...allowed].filter(item=>item.index>=0).sort((a,b)=>a.index-b.index).map(item=>{
        while(absent[removedBefore]&&absent[removedBefore]!.index<item.index)removedBefore++;
        return {...item,index:item.index-removedBefore};
      }));
    };
    const total=taken.length;
    const noticeKey=JSON.stringify([acct,preferenceAccount()?.generation,origin,targetMailboxId,label(1)]);
    const noticeGroup=undoReplaying()?undefined:beginMoveNotice(noticeKey,total,count=>t(offlineNoticeKey(),{count,folder}));
    function offlineNoticeKey():string {
      if(isOffline()&&ctx.enqueueOffline)return 'mail-toast-move-queueing';
      return role==='trash'?'mail-toast-deleting':role==='archive'?'mail-toast-archiving':role==='junk'?'mail-toast-marking-spam':'mail-toast-moving';
    }
    const progressId=noticeGroup?.id;
    let refusedCount=0;
    const offline=isOffline()&&!!ctx.enqueueOffline;
    const token=Symbol();
    if(!offline)for(const {email} of taken)relocations.set(email.id,{token,mailboxIds:{[targetMailboxId]:true},sourceKey:origin,throughGeneration:null});
    const clearProjection=(items:readonly Taken[]):Taken[]=>{
      const owned=items.filter(item=>relocations.get(item.email.id)?.token===token);
      for(const {email} of owned)relocations.delete(email.id);
      return owned;
    };
    const queuedOffline=new Set<Id>();
    const stopObserving=progressId?observePreferenceAccount(()=>{if(!current())toast.dismiss(progressId);}):()=>{};
    const fail=(message:string):void=>{if(progress)toast.error(message,{testId:'mail-move-result'});else showToast('error',message);};
    try {
    const queue = ctx;
    // The id of each queued move, when the move was queued and the queue says
    // which item it became (a context without the offline slice says nothing).
    const queuedIds = new Map<Id, string>();
    if (isOffline() && queue.enqueueOffline) {
      for (const { email } of taken) {
        if (!current()) return;
        const queued = await queue.enqueueOffline('move', {
          accountId: acct,
          emailId: email.id,
          previousMailboxIds:email.mailboxIds,
          mailboxIds: { [targetMailboxId]: true },
          ...(markMovedRead?{seen:true}:{}),
          ...(classification?{classification,previousClassification:spamClassification(email.keywords)}:{}),
        });
        queuedOffline.add(email.id);
        if (typeof queued === 'string') queuedIds.set(email.id, queued);
      }
    } else {
      const patches: Record<Id, Record<string, unknown>> = {};
      for (const { email } of taken) patches[email.id] = { mailboxIds: destination,...(markMovedRead?{'keywords/$seen':true}:{}),...(classification?spamKeywordPatch(classification,spamClassification(email.keywords)):{}) };
      // An open reader follows its own window's move at once (t39 L8): the
      // push that comes back must not read as a change from elsewhere.
      const followReaders = (items: readonly Taken[], back: boolean): void => {
        for (const { email } of items) {
          if(back&&relocations.has(email.id)&&relocations.get(email.id)?.token!==token)continue;
          for (const view of readerViews) view.patch(email.id, { mailboxIds: back ? email.mailboxIds : destination,...(markMovedRead||classification?{keywords:back?(email.keywords??{}):movedKeywords(email)}:{}) });
        }
      };
      followReaders(taken, false);
      const finishCounts = beginCountWrite();
      let res: JmapResponse;
      try {
        res = await sendUpdates(acct, patches);
      } catch (error) {
        if (!current()) return;
        const reason = reportMoveFailure(error, 'move', targetMailboxId);
        const restored=clearProjection(taken);
        followReaders(restored, true);
        restore(restored);
        await finishCounts();
        if (!current()) return;
        fail(reason === '' ? t('mail-toast-move-failed') : t('mail-toast-move-failed-reason', { reason }));
        return;
      }
      if (!current()) return;
      const refused = refusedUpdates(res, Object.keys(patches));
      for(const {email} of taken){const move=relocations.get(email.id);if(move?.token===token)move.throughGeneration=listGeneration;}
      if (refused.size > 0) {
        refusedCount=refused.size;
        const restored=clearProjection(taken.filter((x) => refused.has(x.email.id)));
        followReaders(restored, true);
        restore(restored);
        taken = taken.filter((x) => !refused.has(x.email.id));
        const why = refusalReason(res);
        if (why !== '') reportMoveFailure(new Error(`move refused: ${why}`), 'refused', targetMailboxId);
        if(!progressId)showToast('error', why === '' ? t('mail-toast-update-refused', { count: refused.size }) : t('mail-toast-update-refused-reason', { count: refused.size, reason: why }));
      }
      await finishCounts(res);
      if (!current()) return;
      ctx.broadcastChange?.();
      if (taken.length === 0) {if(progressId){const why = refusalReason(res);fail(why === '' ? t('mail-toast-update-refused',{count:refusedCount}) : t('mail-toast-update-refused-reason',{count:refusedCount,reason:why}));}return;}
    }
    if (!current()) return;
    const moved = taken;
    if(!offline&&moved.length&&!undoReplaying())messageMotion({kind:'arrived',accountId:acct,folderId:targetMailboxId,trash:role==='trash'});
    if (classification) {
      patchMessages(new Map(moved.map(({email}) => [email.id, {mailboxIds:destination,keywords:movedKeywords(email)}])));
      if (source?.kind==='mailbox' && source.mailboxId===targetMailboxId) {
        restore(moved.map(item=>({...item,email:{...item.email,mailboxIds:destination,keywords:movedKeywords(item.email)}})));
      }
    }
    onMoved?.(moved.map(item=>item.email.id));
    const completed=progressId&&refusedCount>0?t('mail-toast-move-partial',{count:moved.length,total,failed:refusedCount,folder}):progressId&&offline?t('mail-toast-move-queued',{count:moved.length,folder}):label(moved.length);
    const undoEntry=showUndo(completed, async (report) => {
      if (!current()) return;
      // Still waiting in the offline queue: take it out, and the server never
      // hears of the move.
      const back: Taken[] = [];
      const reverse: Taken[] = [];
      for (const item of moved) {
        if (!current()) return;
        const queuedId = queuedIds.get(item.email.id);
        if (queuedId !== undefined && queue.dequeueOffline && (await queue.dequeueOffline(queuedId))) back.push(item);
        else reverse.push(item);
      }
      // The rest reached the server, or are queued where they cannot be taken
      // back: move each message to where it was. Offline, that goes into the
      // queue too, behind the original, so the pair nets out on reconnect.
      if (!current()) return;
      if (reverse.length > 0) {
        if (isOffline() && queue.enqueueOffline) {
          for (const { email } of reverse) {
            if (!current()) return;
            await queue.enqueueOffline('move', { accountId: acct, emailId: email.id, previousMailboxIds:destination, mailboxIds: email.mailboxIds,...(markMovedRead?{seen:email.keywords?.['$seen']===true}:{}),...(classification?{classification:spamClassification(email.keywords),previousClassification:classification}:{}) });
          }
        } else {
          const patches: Record<Id, Record<string, unknown>> = {};
          for (const { email } of reverse) patches[email.id] = { mailboxIds: email.mailboxIds,...(markMovedRead?{'keywords/$seen':email.keywords?.['$seen']===true?true:null}:{}),...spamKeywordPatch(classification?spamClassification(email.keywords):undefined) };
          const finishCounts = beginCountWrite();
          let response: JmapResponse;
          try { response = await sendUpdates(acct, patches); }
          catch { await finishCounts(); throw new Error(t('mail-toast-move-failed')); }
          if (!current()) return;
          const refused = refusedUpdates(response, Object.keys(patches));
          await finishCounts(response);
          if (!current()) return;
          for (let i = reverse.length - 1; i >= 0; i--) if (refused.has(reverse[i]!.email.id)) reverse.splice(i, 1);
          // Every message was moved or deleted elsewhere since: nothing to put back.
          if (reverse.length === 0 && back.length === 0) throw new UndoUnavailable(t('undo-reason-moved'));
          if (refused.size > 0&&!report) showToast('error', t('mail-toast-update-refused', { count: refused.size }));
          ctx.broadcastChange?.();
        }
      }
      if (!current()) return;
      for (const { email } of [...back, ...reverse]) for (const view of readerViews) view.patch(email.id, { mailboxIds: email.mailboxIds,...(markMovedRead?{keywords:email.keywords}:{}) });
      clearProjection([...back,...reverse]);
      if (classification) {
        patchMessages(new Map([...back,...reverse].map(({email}) => [email.id, {mailboxIds:email.mailboxIds,keywords:email.keywords??{}}])));
        if (selectedMailboxId()===targetMailboxId) {
          takeFromList([...back,...reverse].filter(({email})=>!email.mailboxIds[targetMailboxId]).map(({email})=>email.id),true);
        }
      }
      restore([...back, ...reverse]);
      report?.(back.length+reverse.length);
    },10_000,t('mail-undo-action'),false,progressId?{count:moved.length,id:progressId,defer:true,tone:refusedCount>0?'warning':'info'}:{count:moved.length},async()=>{if(!current())throw new UndoUnavailable();await moveIdsAgain(moved.map(item=>item.email.id),targetMailboxId,markMovedRead,classification);});
    if(noticeGroup&&undoEntry){noticeGroup.entries.push(undoEntry);noticeGroup.completed+=moved.length;}
    } catch(error) {
      if(!progressId)throw error;
      if(current()){if(offline)restore(taken.filter(item=>!queuedOffline.has(item.email.id)));fail(t('mail-toast-move-failed'));}
    } finally {
      stopObserving();
      if(noticeGroup){
        noticeGroup.pending--;
        if(!current())toast.dismiss(noticeGroup.id);
        else if(noticeGroup.pending===0){
          if(!noticeGroup.entries.length)toast.dismiss(noticeGroup.id);
          else if(!noticeGroup.closed){
            const failed=noticeGroup.total-noticeGroup.completed;
            const labelText=failed?t('mail-toast-move-partial',{count:noticeGroup.completed,total:noticeGroup.total,failed,folder}):offline?t('mail-toast-move-queued',{count:noticeGroup.completed,folder}):label(noticeGroup.completed);
            const entries=[...noticeGroup.entries];
            const currentUndo=captureMailAuthority(),undoCount=noticeGroup.completed;
            displayUndo({label:labelText,actionLabel:t('mail-undo-action'),expiresAt:Date.now()+10_000,managesUndoProgress:true,run:parent=>withUndoWorkGroup(undoCount,async progress=>{for(const entry of entries.reverse())await runUndo(entry,progress);},currentUndo,parent)},noticeGroup.id,10_000,false,{tone:failed?'warning':'info',closed:()=>{noticeGroup.closed=true;if(moveNotices.get(noticeKey)===noticeGroup)moveNotices.delete(noticeKey);}});
          }
        }
      }
    }
  }
  /** Repeat a move for the undo history's Redo: straight to the server (the messages may be in another folder's list now), leaving the rows of the current list. */
  async function moveIdsAgain(ids: readonly Id[], targetMailboxId: Id,markMovedRead=false,classification?:SpamClassification): Promise<void> {
    const current = captureMailAuthority();
    const acct = accountId();
    if (acct === null) throw new UndoUnavailable();
    if (isOffline() && ctx.enqueueOffline) {
      for (const id of ids) {
        if (!current()) throw new UndoUnavailable();
        const email = findEmail(id, listIndex());
        await ctx.enqueueOffline('move', { accountId: acct, emailId: id, previousMailboxIds:email?.mailboxIds,mailboxIds: { [targetMailboxId]: true },...(markMovedRead?{seen:true}:{}),...(classification?{classification,previousClassification:spamClassification(email?.keywords)}:{}) });
      }
      if (!current()) throw new UndoUnavailable();
      takeFromList(ids);
      return;
    }
    const patches: Record<Id, Record<string, unknown>> = {};
    for (const id of ids) patches[id] = { mailboxIds: { [targetMailboxId]: true },...(markMovedRead?{'keywords/$seen':true}:{}),...(classification?spamKeywordPatch(classification,spamClassification(findEmail(id, listIndex())?.keywords)):{}) };
    const finishCounts = beginCountWrite();
    let res: JmapResponse;
    try { res = await sendUpdates(acct, patches); } catch (error) { await finishCounts(); throw error; }
    const refused = refusedUpdates(res, ids);
    await finishCounts(res);
    if (!current()) throw new UndoUnavailable();
    if (refused.size === ids.length) throw new UndoUnavailable(t('undo-reason-moved'));
    if (!classification || selectedMailboxId()!==targetMailboxId) takeFromList(ids.filter((id) => !refused.has(id)));
    if (classification) for (const id of ids) {
      const email = findEmail(id);
      if (email && !refused.has(id)) patchMessage(id, { mailboxIds: { [targetMailboxId]: true }, keywords: classifyKeywords(markMovedRead?{...email.keywords,$seen:true}:email.keywords, classification) });
    }
    for (const id of ids) for (const view of readerViews) if (!refused.has(id)) view.patch(id, { mailboxIds: { [targetMailboxId]: true },...(markMovedRead?{keywords:{...(view.openEmail()?.keywords??{}),$seen:true}}:{}) });
    ctx.broadcastChange?.();
  }
  const smartArchiveFlights=new Map<string,Promise<void>>();
  function smartArchiveMessage(ids:Id|readonly Id[],strategy?:SmartArchiveStrategy):Promise<void>{
    const key=JSON.stringify([accountId(),preferenceAccount()?.generation,asIds(ids).sort(),strategy??smartArchivePolicy().strategy]);
    const existing=smartArchiveFlights.get(key);if(existing)return existing;
    const task=performSmartArchive(ids,strategy).finally(()=>{if(smartArchiveFlights.get(key)===task)smartArchiveFlights.delete(key);});
    smartArchiveFlights.set(key,task);return task;
  }
  async function performSmartArchive(ids:Id|readonly Id[],strategy?:SmartArchiveStrategy,onMoved?:(ids:readonly Id[])=>void):Promise<void>{
    const policy=smartArchivePolicy(),current=captureMailAuthority(),account=accountId(),owner=preferenceAccount();
    if(!policy.enabled){showToast('info',t('mail-smart-archive-disabled'));return;}
    if(!current()||!account||!owner)return;
    const targets=asIds(ids);if(!targets.length)return;
    const planning=toast.info(t('mail-smart-archive-planning'),{busy:true,persistent:true,duration:Infinity});
    const stopObserving=observePreferenceAccount(()=>{if(!current())toast.dismiss(planning);});
    try{
      const known=targets.map(id=>findEmail(id,listIndex())).filter((email):email is Email=>email!==null);
      const knownIds=new Set(known.map(email=>email.id));
      const missing=targets.filter(id=>!knownIds.has(id));
      if(missing.length){
        const result=responseFor<EmailGetResponse>(await jmapCall({using:[CAP_CORE,CAP_MAIL],methodCalls:[['Email/get',{accountId:account,ids:missing,properties:['id','from','subject','preview','threadId','receivedAt','mailboxIds','keywords'],fetchHTMLBodyValues:false,fetchTextBodyValues:false,mailwomanBodyUse:false},'smart-input']]}),'smart-input');
        if(!current()||result.accountId!==account)return;
        const wanted=new Set(missing);
        known.push(...result.list.filter(email=>wanted.delete(email.id)));
      }
      if(known.length!==targets.length){showToast('error',t('mail-context-failed'));return;}
      const {createSmartArchiveRuleSaver}=await import('../smartArchiveRemember.ts');
      if(!current())return;
      let groups=await planSmartArchive(known,mailboxes(),policy,strategy??policy.strategy,account,async request=>{
        if(!current())throw new DOMException('Account changed','AbortError');
        const response=await jmapCall(request);if(!current())throw new DOMException('Account changed','AbortError');return response;
      },ctx.archiveAssistant?.(),owner.storageAuthority?{storageAuthority:owner.storageAuthority,current,rememberRule:createSmartArchiveRuleSaver(owner,account,owner.storageAuthority),readBody:async message=>{
        if(!current())return null;
        const body=responseFor<EmailGetResponse>(await jmapCall(emailGetFull(account,message.id,1_000_000,false)),'g');
        if(!current()||body.accountId!==account)return null;
        return body.list.find(value=>value.id===message.id)??null;
      }}:undefined);
      toast.dismiss(planning);
      if(!current())return;
      if(!groups.length){showToast('info',t('mail-smart-archive-no-destination'));return;}
      const originalGroups=groups;
      if(needsSmartArchiveReview(groups,policy)){
        const reviewed=await requestSmartArchive(owner,groups);if(!reviewed||!current())return;groups=selectedSmartArchiveGroups(originalGroups,reviewed);
      }else groups=selectedSmartArchiveGroups(originalGroups);
      if(!groups.length)return;
      const stillAllowed=(group:typeof groups[number],latest=smartArchivePolicy())=>eligibleSmartArchiveFolders(mailboxes(),latest,latest.fallback==='archive'||!!group.ruleId).some(box=>box.id===group.target)&&group.candidates.some(candidate=>candidate.id===group.target);
      const latest=smartArchivePolicy();
      if((strategy??policy.strategy)==='ai-context'){const assistant=ctx.archiveAssistant?.();if(!assistant?.policy.enabled||!assistant.policy.allowArchive)return;}
      if(!latest.enabled||!current())return;
      if(groups.some(group=>!stillAllowed(group,latest))){showToast('error',t('mail-smart-archive-folder-changed'));return;}
      const destinations=new Map<string,string[]>();
      for(const group of groups)destinations.set(group.target,[...(destinations.get(group.target)??[]),...group.ids]);
      for(const [target,messageIds] of destinations){
        const fresh=smartArchivePolicy();if(!current()||!fresh.enabled)return;
        if(groups.some(group=>group.target===target&&!stillAllowed(group,fresh))){showToast('error',t('mail-smart-archive-folder-changed'));return;}
        if((strategy??policy.strategy)==='ai-context'){const assistant=ctx.archiveAssistant?.();if(!assistant?.policy.enabled||!assistant.policy.allowArchive)return;}
        const folder=mailboxes().find(box=>box.id===target)?.name??'';
        await relocateWithUndo(messageIds,target,count=>t('mail-smart-archive-done',{count,folder}),false,onMoved,known);
      }
      const skipped=targets.length-groups.reduce((total,group)=>total+group.ids.length,0);
      if(skipped&&current())showToast('info',t('mail-smart-archive-skipped',{count:skipped}));
    }catch{if(current())showToast('error',t((strategy??policy.strategy)==='ai-context'?'mail-smart-archive-ai-failed':'mail-context-failed'));}
    finally{stopObserving();toast.dismiss(planning);}
  }
  async function archiveMessage(ids: Id | readonly Id[],options?:{standard?:boolean}): Promise<void> {
    if(!options?.standard&&replacesArchive()){await smartArchiveMessage(ids);return;}
    const target = roleOf(mailboxes(), 'archive');
    if (target === null) {
      showToast('error', t('mail-toast-no-archive-folder'));
      return;
    }
    await relocateWithUndo(asIds(ids), target, (count) =>
      count === 1 ? t('mail-toast-archived') : t('mail-toast-archived-count', { count }),
    );
  }
  let askTrashDelete: Parameters<MailSlice['registerTrashDeleteConfirmation']>[0]|undefined;
  const registerTrashDeleteConfirmation:MailSlice['registerTrashDeleteConfirmation'] = ask => {
    askTrashDelete=ask;
    return ()=>{if(askTrashDelete===ask)askTrashDelete=undefined;};
  };

  async function deleteFromTrash(account:Id,folder:Id,ids:Id[],current:()=>boolean):Promise<void> {
    const controller=new AbortController();
    const notice=toast.info(t('mail-toast-deleting',{count:ids.length}),{busy:true,persistent:true,duration:Infinity});
    const unobserve=observePreferenceAccount(()=>{if(!current()){controller.abort();toast.dismiss(notice);}});
    const deleted:Id[]=[];
    try {
      const result=await emptyTrash({jmap:jmapCall},{accountId:account,mailboxId:folder,ids,more:false},{
        current,signal:controller.signal,stopRequested:()=>isOffline()||permanentDeletePolicy()==='deny',
      },undefined,{permanent:true,onDeleted:ids=>deleted.push(...ids)});
      if(!current())return;
      if(deleted.length){
        takeFromList(deleted,false,true);
        const destroyed=new Set(deleted);
        for(const view of readerViews){
          const id=view.openEmail()?.id;
          if(id&&destroyed.has(id))view.reconcile(id,null);
        }
        ctx.broadcastChange?.();
      }
      void refreshCurrentMailbox();
      const {stopped,...counts}=result;
      if(stopped)showToast('error',t('mail-trash-stopped',counts));
      else if(counts.skipped)toast.info(t('mail-trash-progress',counts));
      else showToast('success',t('props-bulk-delete-done',{count:counts.deleted}));
    } finally {unobserve();toast.dismiss(notice);}
  }

  async function trashMessage(ids: Id | readonly Id[], knownEmails?: readonly Email[], options?: {moveOnly?:boolean}): Promise<void> {
    const target = roleOf(mailboxes(), 'trash');
    if (target === null) {
      showToast('error', t('mail-toast-no-trash-folder'));
      return;
    }
    const account=accountId(),mailboxId=selectedMailboxId(),sort=folderViewValue('sort',selectedMailboxId()??undefined),order=listMessages().map(message=>message.id);
    let moving=asIds(ids);
    if(account&&!options?.moveOnly){
      const known=new Map(knownEmails?.map(email=>[email.id,email]));
      const listed=listIndex();
      const permanent=moving.filter(id=>relocations.get(id)?.throughGeneration!==null&&
        (findEmail(id,listed)??known.get(id))?.mailboxIds?.[target]===true);
      if(permanent.length){
        const current=captureMailAuthority(),ask=askTrashDelete;
        await loadCatalog('properties');
        if(!current())return;
        const policy=permanentDeletePolicy();
        if(policy==='deny'){showToast('error',t('props-delete-denied'));return;}
        if(!ask||!current()||isOffline()||permanent.length>TRASH_LIMIT){showToast('error',t('props-delete-failed'));return;}
        if(!await ask(permanent.length,policy==='confirm-twice'?'continue':'confirm')||!current()||roleOf(mailboxes(),'trash')!==target)return;
        if((policy==='confirm-twice'||permanentDeletePolicy()==='confirm-twice')&&
           (!await ask(permanent.length,'final')||!current()||roleOf(mailboxes(),'trash')!==target))return;
        if(permanentDeletePolicy()==='deny'){showToast('error',t('props-delete-denied'));return;}
        if(isOffline()){showToast('error',t('props-delete-failed'));return;}
        await deleteFromTrash(account,target,permanent,current);
        if(!current())return;
        const destroyedCandidates=new Set(permanent);
        moving=moving.filter(id=>!destroyedCandidates.has(id));
      }
    }
    await relocateWithUndo(moving, target, (count) =>
      count === 1 ? t('mail-toast-trashed') : t('mail-toast-trashed-count', { count }),
      true,
      moved=>{if(account)messagesTrashed({accountId:account,mailboxId,sort,ids:moved,order});},
      knownEmails,
    );
  }
  async function markSpam(ids: Id | readonly Id[]): Promise<void> {
    const target = roleOf(mailboxes(), 'junk');
    if (target === null) {
      showToast('error', t('mail-toast-no-spam-folder'));
      return;
    }
    await relocateWithUndo(asIds(ids), target, (count) =>
      count === 1 ? t('mail-toast-marked-spam') : t('mail-toast-marked-spam-count', { count }),
    );
  }
  async function markNotSpam(ids: Id | readonly Id[]): Promise<void> {
    const boxes = mailboxes();
    const inbox = spamRecoveryInbox(boxes);
    if (!inbox) {
      showToast('error', t('mail-toast-no-spam-recovery-inbox'));
      return;
    }
    const messages = asIds(ids).map(id=>findEmail(id,listIndex())).filter((email): email is Email => email!==null && isSpamMessage(email, boxes));
    await relocateWithUndo(messages.map(email=>email.id), inbox.id, count =>
      count === 1 ? t('mail-toast-marked-not-spam') : t('mail-toast-marked-not-spam-count', { count }),
    false, undefined, messages, true, NOT_SPAM);
  }
  async function moveMessage(ids: Id | readonly Id[], mailboxId: Id): Promise<void> {
    const event:MovedMessages={accountId:accountId()??'',mailboxId:selectedMailboxId(),sort:folderViewValue('sort',selectedMailboxId()??undefined),ids:[],order:listMessages().map(email=>email.id),mode:afterMoveMode()};
    const initialSelection=selection(),initialSource=sourceKey(pageSource());
    const legacyId=activeReader()===null?legacyOpenEmail()?.id:undefined;
    const box = mailboxes().find((m) => m.id === mailboxId);
    await relocateWithUndo(asIds(ids), mailboxId, (count) => {
      if (box === undefined) return count === 1 ? t('mail-toast-moved') : t('mail-toast-moved-count', { count });
      const folder = isolate(box.name);
      return count === 1 ? t('mail-toast-moved-to', { folder }) : t('mail-toast-moved-to-count', { folder, count });
    },true,moved=>{
      event.ids=moved;
      // Optimistic removal only hides selected rows. Forget the original
      // selection on success so undo or refresh cannot resurrect it.
      if(selection()===initialSelection && sourceKey(pageSource())===initialSource) clearSelection();
      patchMessages(new Map(moved.map(id=>[id,{mailboxIds:{[mailboxId]:true}}])));
      if(event.mode!=='keep'&&legacyId&&moved.includes(legacyId)&&activeReader()===null&&legacyOpenEmail()?.id===legacyId){
        const sameFolder=event.mailboxId===selectedMailboxId()&&event.sort===(folderViewValue('sort',selectedMailboxId()??undefined));
        const next=sameFolder?moveNeighbour(legacyId,event,new Set(listMessages().map(email=>email.id))):undefined;
        if(next)void openMessage(next);else closeMessage();
      }
      messagesMoved(event);
    },[],true);
  }

  // ── sweep ─────────────────────────────────────────────────────────────────
  function sweepMatches(fromEmail: string, strategy: SweepStrategy, olderThanDays?: number): Email[] {
    const target = fromEmail.trim().toLowerCase();
    const fromSender = messages().filter((m) => (m.from?.[0]?.email ?? '').toLowerCase() === target);
    // Newest-first (the list is already receivedAt-desc, but be explicit).
    const byDate = [...fromSender].sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
    switch (strategy) {
      case 'keep-latest':
        return byDate.slice(1);
      case 'older-than': {
        const days = olderThanDays ?? 30;
        const cutoff = Date.now() - days * 86_400_000;
        return byDate.filter((m) => new Date(m.receivedAt).getTime() < cutoff);
      }
      case 'all':
      case 'block':
      default:
        return byDate;
    }
  }
  function sweepPreview(fromEmail: string, strategy: SweepStrategy, olderThanDays?: number): Email[] {
    return sweepMatches(fromEmail, strategy, olderThanDays);
  }
  async function executeSweep(fromEmail: string, strategy: SweepStrategy, olderThanDays?: number): Promise<void> {
    const acct = accountId();
    if (acct === null) return;
    const trash = roleOf(mailboxes(), 'trash');
    if (trash === null) {
      showToast('error', t('mail-toast-no-trash-folder'));
      return;
    }
    const victims = sweepMatches(fromEmail, strategy, olderThanDays);
    if (victims.length === 0) {
      showToast('info', t('mail-toast-sweep-nothing'));
      return;
    }
    // Use the ordinary move path for count reconciliation, partial failures
    // and Undo. Keep each request within the engine's maxObjectsInSet.
    const current = captureMailAuthority();
    const ids = victims.filter(message=>!message.mailboxIds[trash]).map(message => message.id);
    let moved = 0;
    if (ids.length) {
      await relocateWithUndo(ids,trash,count=>t('mail-toast-swept',{count}),true,accepted=>{ moved=accepted.length; });
    }
    if (!current() || (ids.length && !moved)) return;
    if (strategy === 'block') {
      const target = fromEmail.trim().toLowerCase();
      if (!blocked().includes(target)) {
        const next = [...blocked(), target];
        setBlocked(next);
        try {
          globalThis.localStorage?.setItem(BLOCK_KEY, JSON.stringify(next));
        } catch {
          /* ignore */
        }
      }
    }

  }

  // ── focused inbox (t94) ───────────────────────────────────────────────────
  // The user's own choice wins, then the server's rules (list headers, known
  // senders, threads you took part in, keywords), then the keyword heuristic.
  const senderOf = (email: Email): string => (email.from?.[0]?.email ?? '').trim().toLowerCase();
  function classify(email: Email): InboxTab {
    return focusedSenders.overrides()[senderOf(email)] ?? email.mailwomanFocus?.tab ?? heuristicTab(email);
  }
  function senderFocus(address: string): InboxTab | undefined {
    return focusedSenders.overrides()[address.trim().toLowerCase()];
  }
  async function alwaysMoveSender(address: string, dest: InboxTab): Promise<void> {
    const key = address.trim().toLowerCase();
    if (key === '') return;
    const previous = focusedSenders.overrides()[key] ?? null;
    try {
      await focusedSenders.set(key, dest);
    } catch {
      showToast('error', t('mail-focus-save-failed'));
      return;
    }
    showUndo(t(dest === 'focused' ? 'mail-focus-moved-focused' : 'mail-focus-moved-other', { sender: key }), async () => {
      await focusedSenders.set(key, previous);
    });
  }
  async function removeSenderFocus(address: string): Promise<void> {
    await focusedSenders.set(address, null);
  }

  // ── derived views ─────────────────────────────────────────────────────────
  const visibleMessages = createMemo<Email[]>(() => {
    const now = Date.now();
    const shown = windowMessages().filter((m) => {
      const s = m.snoozedUntil;
      return s == null || new Date(s).getTime() <= now;
    });
    // Stable partition: pinned first, order otherwise preserved.
    const pinned = shown.filter((m) => m.pinned === true);
    const rest = shown.filter((m) => m.pinned !== true);
    return [...pinned, ...rest];
  });
  const focusedMessages = createMemo<Email[]>(() => visibleMessages().filter((m) => classify(m) === 'focused'));
  const otherMessages = createMemo<Email[]>(() => visibleMessages().filter((m) => classify(m) === 'other'));
  const snoozedMessages = createMemo<Email[]>(() => {
    const now = Date.now();
    return messages().filter((m) => m.snoozedUntil != null && new Date(m.snoozedUntil).getTime() > now);
  });
  const followUps = createMemo<Email[]>(() =>
    messages()
      .filter((m) => m.followUpAt != null)
      .sort((a, b) => (a.followUpAt ?? '').localeCompare(b.followUpAt ?? '')),
  );
  // The Focused / Other split is an Inbox view: other folders and search
  // results always list every message.
  const focusedInboxShown = createMemo<boolean>(() =>
    focusedInbox() && !searchActive() && mailboxById().get(selectedMailboxId() ?? '')?.role === 'inbox');
  const listMessages = createMemo<Email[]>(() => {
    if (!focusedInboxShown()) return visibleMessages();
    return inboxTab() === 'focused' ? focusedMessages() : otherMessages();
  });

  // ── V1 session + mail behaviour (unchanged) ───────────────────────────────
  let latestFolderReload = 0;
  async function reloadFolders(refreshSelected: boolean, afterPage?:Promise<{ok:boolean}>): Promise<void> {
    if (refreshSelected) readCache.invalidate(undefined,{abort:false});
    const acct = accountId();
    const owner=preferenceAccount(),current=captureMailAuthority();
    if (acct === null || !owner || !current()) return;
    // Saving, sending and discarding a draft can each start a reload.
    // An older reply must not put a removed draft back in the counters.
    const reload = ++latestFolderReload;
    const value=await fullFolderResponse(owner,acct,firstFoldersFor(acct)??jmapCall(mailboxGet(acct)));
    // A held page must keep its own selection until its rows are settled.
    // Refusals are still handled immediately by fullFolderResponse.
    if (afterPage && !(await afterPage).ok) return;
    if (!current() || reload !== latestFolderReload) return;
    countScope();
    if(!value)return;
    const opening=publishFolderList(sortMailboxes(value.list),value.state);
    if(opening)await opening;
    else if(selectedMailboxId()&&refreshSelected)await refreshCurrentList(false,true);
  }

  function refreshFolders(): Promise<void> {
    return reloadFolders(true);
  }

  // ── t120: sidebar snapshot ────────────────────────────────────────────────
  // Admission, in one place. A snapshot is shown only (1) for the account that
  // `client.me()` (boot) or `authorize` + identity validation (switch) has just
  // verified, (2) when it names that account and was kept under that account's
  // server, sign-in authority, link and storage authority, (3) while the cache
  // policy allows folder lists to be kept, and (4) never over a list already on
  // screen for the account. It is display only: the live `Mailbox/get` always
  // follows and replaces it in place, and nothing is written back from it.
  const sidebarCacheAllowed=():boolean=>{const policy=readMailCachePolicy();return policy.enabled&&policy.mailboxes;};
  function sidebarOwnerOf(owner:PreferenceAccount|null):SidebarOwner|null {
    const root=primaryIdentity?.storageAuthority;
    return owner?.storageAuthority&&root?{root,linkId:activeLinkedMailbox()?.linkId??null,accountId:owner.id,authority:owner.storageAuthority}:null;
  }
  /** Keep the folder list on screen (RAM now; the encrypted record when its own gates allow). */
  function writeSidebarSnapshot():void {
    clearTimeout(sidebarWriteTimer);sidebarWriteTimer=undefined;
    const owner=cacheOwner(),key=sidebarOwnerOf(owner),boxes=mailboxes();
    // Only a list the server answered in this visit is kept: a snapshot on screen is never written back.
    if(!owner||!key||treeFrom!=='live'||boxes.length===0||!sidebarCacheAllowed())return;
    const preferences=syncedPreferences?.owner===owner?syncedPreferences.document:keptPreferences?.owner===owner?keptPreferences.document:undefined;
    const snapshot=makeSidebarSnapshot(owner.id,boxes,mailboxState,preferences,Date.now());
    if(!rememberSidebar(key,snapshot)){
      // Over the per-entry size: not kept in either tier, and an older stored tree must not outlive it.
      void sidebarStore.removeSidebar(owner).catch(()=>undefined);
      return;
    }
    if(!settingsAreConfirmed()||!readMailCachePolicy().persistLists)return;
    // Names, nesting and preferences reach the disk with the next write; counts alone at most every 30 s.
    const shape=JSON.stringify([boxes.map(box=>[box.id,box.name,box.parentId,box.role,box.sortOrder]),preferences??null]),now=Date.now();
    if(shape===sidebarStored.shape&&now-sidebarStored.at<SIDEBAR_COUNT_STORE_MS)return;
    const before=sidebarStored;
    sidebarStored={shape,at:now};
    void sidebarStore.writeSidebar(owner,snapshot).then(stored=>{if(!stored&&sidebarStored.shape===shape&&sidebarStored.at===now)sidebarStored=before;},()=>undefined);
  }
  /** Publish the full tree and its selection together, preserving unaffected rows. */
  function publishFolderList(boxes:Mailbox[],state:string):Promise<void>|undefined {
    const selected=selectedMailboxId();
    return batch(()=>{
      treeFrom='live';
      mailboxState=state;
      markFoldersSet('network');
      setVerifiedFolderOwner(preferenceAccount());
      setMailboxes(previous=>reconcileBoxes(previous,boxes));
      scheduleSidebarWrite();
      // Events is a virtual view and does not appear in the server folder list.
      if(!selected||selected===EVENTS_VIEW_ID||boxes.some(box=>box.id===selected))return undefined;
      const fallback=boxes.find(box=>box.role==='inbox')??boxes[0];
      if(fallback)return selectMailbox(fallback.id);
      setSelectedMailboxId(null);setMessages([]);setPageSource(null);
      return Promise.resolve();
    });
  }
  /** The server refused this mailbox (401, 403) or it is gone (404): nothing kept for it stays, in memory or stored. */
  function forgetSidebar():void {
    const owner=preferenceAccount(),root=primaryIdentity?.storageAuthority;
    if(root)dropSidebarMailbox(root,activeLinkedMailbox()?.linkId??null);
    if(owner)void sidebarStore.removeSidebar(owner).catch(()=>undefined);
  }
  /** Clear this mailbox's tree when the server refuses access. */
  function refusedFolders(error:unknown):void {
    if(!(error instanceof ApiError)||![401,403,404].includes(error.status))return;
    forgetSidebar();
    if(treeFrom!==null)clearSidebarTree();
  }
  function scheduleSidebarWrite():void {
    if(sidebarWriteTimer===undefined&&treeFrom==='live')sidebarWriteTimer=setTimeout(writeSidebarSnapshot,SIDEBAR_WRITE_MS);
  }
  createEffect(()=>{mailboxes();settingsAreConfirmed();untrack(scheduleSidebarWrite);});
  const stopSyncedPreferences=onSyncedPreferences((owner,document)=>{
    if(!preferenceAccountIsCurrent(owner))return;
    syncedPreferences={owner,document:sidebarPreferences(document)};
    scheduleSidebarWrite();
  });
  if(getOwner())onCleanup(stopSyncedPreferences);
  if(getOwner())onCleanup(onPageHide(()=>{if(sidebarWriteTimer!==undefined)writeSidebarSnapshot();}));
  function clearSidebarTree():void {
    batch(()=>{
      treeFrom=null;
      mailboxState=undefined;
      countVersion++;
      setVerifiedFolderOwner(null);
      setMailboxes([]);
      if(rowsKept){rowsKept=false;setMessages([]);setTotal(null);if(inFlight!==undefined)setListLoading(true);}
    });
  }
  // Caching turned off: nothing kept in memory stays, and a tree that is still
  // the snapshot leaves the screen. Before this visit's settings are confirmed
  // only the stored tree's recorded policy admitted it; once they are confirmed
  // and disagree (plan §2.2 step 4), it is unmounted here and the stored row is
  // deleted by `offline/keptSettings.ts`.
  createEffect(()=>{
    const confirmed=settingsAreConfirmed(),policy=readMailCachePolicy();
    const memory=policy.enabled&&policy.mailboxes,disk=memory&&policy.persistLists;
    untrack(()=>{
      if(!memory)clearSidebarSnapshots();
      if(confirmed)recordedPolicy=null;
      if(treeFrom==='snapshot-ram'&&!memory||treeFrom==='snapshot-disk'&&(!memory||confirmed&&!disk))clearSidebarTree();
    });
  });
  /** Show `snapshot` for `authority`. Returns whether it was shown. */
  function applySidebarSnapshot(authority:PreferenceAccount,snapshot:SidebarSnapshot,source:'snapshot-ram'|'snapshot-disk'):boolean {
    if(!preferenceAccountIsCurrent(authority)||snapshot.accountId!==authority.id||accountId()!==authority.id||treeFrom!==null||snapshot.boxes.length===0||!sidebarCacheAllowed())return false;
    batch(()=>{
      countScope();
      markFoldersSet(source);
      setMailboxes(sortMailboxes(snapshot.boxes));
      treeFrom=source;
      if(snapshot.preferences&&displayKeptPreferences(authority,snapshot.preferences))keptPreferences={owner:authority,document:snapshot.preferences};
    });
    return true;
  }
  /** Read the stored tree for the account that was just verified and show it, unless the live list came first. */
  async function showStoredSidebar(authority:PreferenceAccount):Promise<void> {
    if(!authority.storageAuthority||treeFrom!==null)return;
    let record:{policy:RecordedListPolicy;sidebar?:unknown}|undefined;
    try{record=await sidebarStore.read(authority);}catch{return;}
    if(!preferenceAccountIsCurrent(authority)||!record||record.sidebar===undefined||treeFrom!==null)return;
    const policy=record.policy;
    // The store admits a row only under a recorded policy that allowed it; this visit's confirmed policy, once known, decides.
    if(!policy.enabled||!policy.mailboxes||!policy.persistLists)return;
    if(settingsAreConfirmed()){const now=readMailCachePolicy();if(!now.enabled||!now.mailboxes||!now.persistLists)return;}
    const snapshot=parseSidebarSnapshot(record.sidebar,authority.id);
    if(!snapshot){void sidebarStore.removeSidebar(authority).catch(()=>undefined);return;}
    if(!settingsAreConfirmed())recordedPolicy={owner:authority,policy};
    if(applySidebarSnapshot(authority,snapshot,'snapshot-disk')){
      openSnapshotView(authority);
      // A first visit to this mailbox in the page, shown from the stored tree: the switch is over for the picker and the sidebar.
      if(switchDestination?.owner===authority&&switchDestination.turn===switchTurn)batch(()=>{setSwitchingMailbox(false);setSwitchingMailboxName(null);setSwitchingMailboxTarget(undefined);});
    }else if(recordedPolicy?.owner===authority&&treeFrom!=='snapshot-disk')recordedPolicy=null;
  }
  /** t109: open the folder (and search) this mailbox had before a reload, when it still exists; otherwise the inbox, quietly. */
  async function openRestoredView(authority:PreferenceAccount,boxes:Mailbox[]):Promise<void> {
    const restored = restoreView(primaryIdentity?.storageAuthority, authority, activeLinkedMailbox()?.linkId ?? null);
    const folder = (restored?.folder !== undefined ? boxes.find((m) => m.id === restored.folder) : undefined)
      ?? boxes.find((m) => m.role === 'inbox') ?? boxes[0];
    if (folder === undefined) return;
    if (folder.id === restored?.folder && restored.search !== undefined) {
      setSelectedMailboxId(folder.id);
      await searchMessages(restored.search);
      return;
    }
    await selectMailbox(folder.id);
  }
  /** Open the restored view over a snapshot tree; `loadMailboxes` reads the outcome when the live list arrives. */
  function openSnapshotView(authority:PreferenceAccount):void {
    const done=openRestoredView(authority,mailboxes()).then(()=>({ok:true as const}),(error:unknown)=>({ok:false as const,error}));
    snapshotOpen={owner:authority,done};
  }

  /** The first `Mailbox/get` of this activation while it is out: a count read or a folder reload that starts
   *  meanwhile takes its answer instead of asking again (a page load used to send three). */
  let firstFolders:{owner:PreferenceAccount;acct:string;response:Promise<JmapResponse>}|null=null;
  const firstFoldersFor=(acct:string):Promise<JmapResponse>|undefined=>{const owner=preferenceAccount();return firstFolders!==null&&firstFolders.owner===owner&&firstFolders.acct===acct?firstFolders.response:undefined;};
  async function fullFolderResponse(owner:PreferenceAccount,acct:string,response:Promise<JmapResponse>):Promise<MailboxGetResponse|undefined>{
    let value:MailboxGetResponse|undefined;
    try {
      const received=responseFor<MailboxGetResponse>(await response,'c0');
      if(received.accountId===acct&&Array.isArray(received.list)&&!received.notFound?.length)value=received;
      return value;
    }catch(error){if(preferenceAccountIsCurrent(owner))refusedFolders(error);throw error;}
    finally{resolveFirstFolderSync(owner,value);}
  }
  let lastVerifiedSession:JmapSession|undefined;
  async function loadMailboxes(verifiedSession?:JmapSession,kept?:SidebarSnapshot): Promise<void> {
    const authority = preferenceAccount();
    if (authority === null) return;
    const current = () => preferenceAccountIsCurrent(authority);
    if(firstFolderSync()===undefined)setFolderSyncBaseline({owner:authority,status:'waiting'});
    // Load the destination's cache policy alongside folder discovery.
    void loadSettings().catch(() => undefined);
    // A native shell learns its JMAP address from the session: there the stored
    // tree waits for it, so a click on a kept folder is sent to the right place.
    const native=(globalThis as {__MW_CONFIG__?:{native?:boolean}}).__MW_CONFIG__?.native===true;
    if(!kept&&!(native&&!verifiedSession))void showStoredSidebar(authority);
    const session = verifiedSession??await client.session().catch(error=>{resolveFirstFolderSync(authority);throw error;});
    if (!current()) return;
    lastVerifiedSession=session;
    setDownloadUrl(session.downloadUrl);
    setExactFromDomain((session.capabilities['urn:mailwoman:search'] as {exactFromDomain?:boolean}|undefined)?.exactFromDomain===true);
    const primary = session.primaryAccounts[CAP_MAIL];
    const acct = primary ?? Object.keys(session.accounts)[0] ?? null;
    if(acct!==accountId()&&treeFrom!==null)clearSidebarTree();
    setAccountId(acct);
    if (acct === null) {
      setMailboxes([]);
      return;
    }
    if(kept&&applySidebarSnapshot(authority,kept,'snapshot-ram')){
      // A tree kept in this page (a switch): the first page is requested first,
      // as before, and the live folder list follows it and replaces the tree in
      // place, choosing a fallback when the selected folder is gone.
      openSnapshotView(authority);
      const page=snapshotOpen!.done;
      const previousReload=latestFolderReload;
      // Give a fast first page priority. On a slow switch, overlap the live
      // folder request with it instead of paying a second network round trip.
      // A newer refresh (including a mutation) already covers this activation.
      const refresh=()=>{
        if(current()&&latestFolderReload===previousReload)
          void reloadFolders(false,page).catch(()=>undefined);
      };
      const timer=setTimeout(refresh,150);
      const outcome=await page;
      clearTimeout(timer);
      if(!current())return;
      if(!outcome.ok){resolveFirstFolderSync(authority);throw outcome.error;}
      refresh();
      return;
    }
    if(!kept&&native&&!verifiedSession)void showStoredSidebar(authority);
    let value:MailboxGetResponse|undefined;
    const first={owner:authority,acct,response:jmapCall(mailboxGet(acct))};
    first.response.catch(()=>undefined);
    firstFolders=first;
    try{value=await fullFolderResponse(authority,acct,first.response);}
    finally{if(firstFolders===first)firstFolders=null;}
    if (!current()) return;
    countScope();
    if(!value)return;
    const boxes = sortMailboxes(value.list);
    const fallback=publishFolderList(boxes,value.state);
    if(fallback){await fallback;return;}
    const opened=snapshotOpen?.owner===authority?snapshotOpen.done:null;
    if(opened===null){await openRestoredView(authority,boxes);return;}
    const outcome=await opened;
    if(!current())return;
    if(!outcome.ok)throw outcome.error;
    if(selectedMailboxId()===null)await openRestoredView(authority,boxes);
  }

  // ── list fetching + paging (t22-e4) ──────────────────────────────────────
  // Every entry point below has the same shape: a SYNCHRONOUS prelude that
  // records intent (which mailbox, search or not) in call order, then an async
  // payload behind the generation guard. Intent must not be guarded — the user's
  // last click is the current selection regardless of which fetch resolves — and
  // the payload must be, because the network does not preserve call order.

  /** The one-round-trip request for a window of `src`. */
  function pageRequest(
    acct: string,
    src: PageSource,
    position: number,
    limit: number,
    calculateTotal: boolean,
  ): JmapRequest {
    const page = { position, calculateTotal };
    // t78: "upcoming only" is evaluated at each request, so a page fetched later
    // drops an event that has ended since the first one.
    const request = src.kind === 'mailbox'
      ? listMailbox(acct, src.mailboxId, limit, page, {
        ...(src.upcoming === true ? { calendarEndAfter: new Date().toISOString() } : {}),
        // `mail.showSpam` off: `$junk` messages stay out of every folder list (nothing is deleted).
        ...(mailFeature('showSpam') ? {} : { notKeyword: '$junk' }),
      })
      : searchEmails(acct, src.filter, limit, page);
    const order=folderViewValue('sort',selectedMailboxId()??undefined);
    const sort=messageSort(order,folderViewValue('group',selectedMailboxId()??undefined),displayTimeZone(settings()['time.displayZone']?.value));
    for(const call of request.methodCalls)if(call[0]==='Email/query'){
      call[1]['sort']=sort;
      const filter=folderViewFilter(src.kind==='mailbox'?src.mailboxId:undefined);
      if(filter)call[1]['filter']={operator:'AND',conditions:[...(call[1]['filter']?[call[1]['filter']]:[]),filter]};
    }
    return request;
  }

  async function resolveSelectionRange(from:Id,to:Id,signal:AbortSignal):Promise<readonly Email[]> {
    const acct=accountId(),source=pageSource(),authority=captureMailAuthority();
    const scope=()=>JSON.stringify([pageSource(),folderViewValue('sort',selectedMailboxId()??undefined),folderViewValue('group',selectedMailboxId()??undefined),folderViewFilter(selectedMailboxId()??undefined),settings()['time.displayZone']?.value,inboxTab(),focusedInboxShown()]);
    const captured=scope();
    const check=()=>{if(signal.aborted||!authority()||scope()!==captured)throw new DOMException('Selection superseded','AbortError');};
    check();if(acct===null||source===null)throw new MailQueryInconsistent('no-active-query');
    const template=pageRequest(acct,source,0,pageSize(),false);
    const anchored=async(id:Id):Promise<EmailQueryResponse>=>{
      const request=structuredClone(template);request.methodCalls=request.methodCalls.filter(call=>call[0]==='Email/query');
      const args=request.methodCalls[0]![1];delete args['position'];Object.assign(args,{anchor:id,anchorOffset:0,limit:1});
      const result=responseFor<EmailQueryResponse>(await jmapCall(request,{signal}),'q');check();
      if(result.accountId!==acct||result.ids.length!==1||result.ids[0]!==id||!Number.isSafeInteger(result.position)||result.position<0||typeof result.queryState!=='string')throw new MailQueryInconsistent('range-endpoint-changed');
      return result;
    };
    const [first,last]=await Promise.all([anchored(from),anchored(to)]);check();
    if(first.queryState!==last.queryState)throw new MailQueryInconsistent('order-changed');
    const start=Math.min(first.position,last.position),end=Math.max(first.position,last.position),headers:Email[]=[],seen=new Set<Id>();
    for(let position=start;position<=end;){
      check();const request=structuredClone(template),limit=Math.min(pageSize(),end-position+1);
      Object.assign(request.methodCalls.find(call=>call[0]==='Email/query')![1],{position,limit});
      const response=await jmapCall(request,{signal});check();
      const query=responseFor<EmailQueryResponse>(response,'q'),page=responseFor<EmailGetResponse>(response,'g');
      if(query.accountId!==acct||page.accountId!==acct||query.queryState!==first.queryState||query.position!==position||query.ids.length===0||query.ids.length>limit||page.notFound?.length)throw new MailQueryInconsistent('range-changed');
      const byId=new Map(page.list.map(message=>[message.id,message]));
      for(const id of query.ids){const message=byId.get(id);if(!message||seen.has(id))throw new MailQueryInconsistent('range-incomplete');seen.add(id);headers.push(message);}
      position+=query.ids.length;
    }
    if(headers[0]?.id!==(first.position<=last.position?from:to)||headers.at(-1)?.id!==(first.position<=last.position?to:from))throw new MailQueryInconsistent('range-endpoints-moved');
    return headers.filter(message=>(!message.snoozedUntil||new Date(message.snoozedUntil).getTime()<=Date.now())&&(!focusedInboxShown()||classify(message)===inboxTab()));
  }

  async function captureMatchingMessages(signal:AbortSignal,onProgress?:(count:number,total:number|null)=>void):Promise<MatchingMessageSnapshot>{
    const account=accountId(),source=pageSource(),authority=captureMailAuthority();
    const scope=()=>JSON.stringify([pageSource(),folderViewValue('sort',selectedMailboxId()??undefined),folderViewValue('group',selectedMailboxId()??undefined),folderViewFilter(selectedMailboxId()??undefined),settings()['time.displayZone']?.value,inboxTab(),focusedInboxShown()]);
    const captured=scope();
    const current=()=>!signal.aborted&&authority()&&scope()===captured;
    const check=()=>{if(!current())throw new DOMException('Matching message scope changed','AbortError');};
    check();if(!account||!source||isOffline())throw new MailQueryInconsistent('matching-needs-online-query');
    const template=pageRequest(account,source,0,pageSize(),false),headers:Email[]=[],seen=new Set<Id>();
    let position=0,queryState:string|undefined,total:number|null=null;
    for(;;){
      check();const request=structuredClone(template),queryCall=request.methodCalls.find(call=>call[0]==='Email/query');
      if(!queryCall)throw new MailQueryInconsistent('query-unavailable');
      Object.assign(queryCall[1],{position,limit:pageSize(),calculateTotal:true});
      const response=await jmapCall(request,{signal});check();
      const query=responseFor<EmailQueryResponse>(response,'q'),page=responseFor<EmailGetResponse>(response,'g');
      if(query.accountId!==account||page.accountId!==account||typeof query.queryState!=='string'||query.position!==position||query.ids.length>pageSize()||page.notFound?.length)throw new MailQueryInconsistent('matching-incomplete');
      if(queryState!==undefined&&query.queryState!==queryState)throw new MailQueryInconsistent('matching-query-changed');
      queryState=query.queryState;
      if(query.total!==undefined){if(!Number.isSafeInteger(query.total)||query.total<0||total!==null&&query.total!==total)throw new MailQueryInconsistent('matching-count-changed');total=query.total;}
      const byId=new Map(page.list.map(message=>[message.id,message]));
      for(const id of query.ids){const message=byId.get(id);if(!message||seen.has(id))throw new MailQueryInconsistent('matching-incomplete');seen.add(id);headers.push(message);}
      position+=query.ids.length;onProgress?.(position,total);
      if(total!==null&&position>total)throw new MailQueryInconsistent('matching-count-changed');
      if(total!==null&&position===total)break;
      if(query.ids.length===0){if(total!==null&&position!==total)throw new MailQueryInconsistent('matching-incomplete');break;}
    }
    check();const state=queryState!;
    const queryCall=template.methodCalls.find(call=>call[0]==='Email/query')!;
    const filter=queryCall[1]['filter'] as FilterCondition|undefined;
    const messages=headers.filter(message=>(!message.snoozedUntil||new Date(message.snoozedUntil).getTime()<=Date.now())&&(!focusedInboxShown()||classify(message)===inboxTab()));
    return {accountId:account,messages,queryState:state,...(filter?{filter:structuredClone(filter)}:{}),current,
      verify:async verifySignal=>{check();if(verifySignal.aborted)throw new DOMException('Matching message scope changed','AbortError');const request=structuredClone(template);request.methodCalls=request.methodCalls.filter(call=>call[0]==='Email/query');Object.assign(request.methodCalls[0]![1],{position:0,limit:0,calculateTotal:true});const response=await jmapCall(request,{signal:verifySignal});check();const query=responseFor<EmailQueryResponse>(response,'q');if(query.accountId!==account||query.queryState!==state||total!==null&&query.total!==total)throw new MailQueryInconsistent('matching-query-changed');}};
  }
  async function applyMatchingMessageBatch(action:MatchingMessageAction,headers:readonly Email[]):Promise<readonly Id[]>{
    const account=accountId(),owner=preferenceAccount(),current=captureMailAuthority();
    if(!account||!owner||!current()||headers.length===0)return [];
    if(headers.length>100||new Set(headers.map(message=>message.id)).size!==headers.length)throw new MailQueryInconsistent('matching-batch-invalid');
    const key=JSON.stringify([account,owner.generation]);if(matchingBatches.has(key))throw new MailQueryInconsistent('matching-batch-active');
    matchingBatches.add(key);const known={account,values:new Map(headers.map(message=>[message.id,message]))};matchingHeaders=known;
    const ids=headers.map(message=>message.id),accepted=new Set<Id>(),moved=(values:readonly Id[])=>{for(const id of values)accepted.add(id);};
    try{
      if(action==='read'||action==='unread'){
        await markRead(ids,action==='read');if(!current())return [];
        return ids.filter(id=>(findEmail(id)?.keywords?.['$seen']===true)===(action==='read'));
      }
      if(action==='smart-archive'){await performSmartArchive(ids,undefined,moved);return current()?[...accepted]:[];}
      const role=action==='delete'?'trash':action==='spam'?'junk':'archive',target=roleOf(mailboxes(),role);
      if(!target)return [];
      const mailboxId=selectedMailboxId(),sort=folderViewValue('sort',mailboxId??undefined),order=listMessages().map(message=>message.id);
      await relocateWithUndo(ids,target,count=>t(role==='trash'?'mail-toast-trashed-count':role==='junk'?'mail-toast-marked-spam-count':'mail-toast-archived-count',{count}),role==='trash',values=>{moved(values);if(role==='trash')messagesTrashed({accountId:account,mailboxId,sort,ids:[...values],order});},headers);
      return current()?[...accepted]:[];
    }finally{if(matchingHeaders===known)matchingHeaders=undefined;matchingBatches.delete(key);}
  }
  async function selectAllMatchingMessages(signal:AbortSignal,onProgress?:(count:number,total:number|null)=>void):Promise<number>{
    const snapshot=await captureMatchingMessages(signal,onProgress);await snapshot.verify(signal);
    if(!snapshot.current())throw new DOMException('Matching message scope changed','AbortError');
    setSelection(snapshot.messages.map(message=>message.id),snapshot.messages);return snapshot.messages.length;
  }

  /** The query total a list response reported, or `null` when it reported none. */
  function pageTotal(res: JmapResponse): number | null {
    const q = responseFor<EmailQueryResponse>(res, 'q');
    return typeof q.total === 'number' ? q.total : null;
  }

  /**
   * Replace the list with the first page of `src`.
   *
   * If this request is superseded before it resolves, its response is dropped
   * whole: no rows written, no spinner cleared, no error raised. That is the
   * whole of the stale-response fix — the newer selection's fetch is the only
   * one that can write, whichever order the two come back in.
   */
  function reconcileEmptyDrafts(request:JmapRequest, response:JmapResponse):void {
    const query=request.methodCalls.find(call=>call[0]==='Email/query')?.[1];
    const filter=query?.['filter'] as FilterCondition|undefined;
    if(!filter?.inMailbox || Object.keys(filter).length!==1 || (query?.['position']??0)!==0)return;
    const folder=mailboxById().get(filter.inMailbox);
    if(folder?.role!=='drafts'||(!folder.totalEmails&&!folder.unreadEmails))return;
    // Only a live, unfiltered first page proves the whole folder is empty.
    // Hidden rows, filtered views and cached previews are not evidence.
    const result=responseFor<EmailQueryResponse>(response,'q');
    if(result.ids.length || result.total!==0 || result.position!==0)return;
    setMailboxes(boxes=>boxes.map(box=>box.id===folder.id?{...box,totalEmails:0,unreadEmails:0}:box));
    scheduleSidebarWrite();
  }

  async function loadFirstPage(acct: string, src: PageSource): Promise<void> {
    let req!:ListRequest,request!:JmapRequest,key!:string,owner=null as PreferenceAccount|null,cached=undefined as JmapResponse|undefined;
    let networkChecked=false;
    const apply=(res:JmapResponse)=>{querySnapshot=captureQuery(request,res);const {page,serverLen,hidden,relocated}=ingestPage(res,src,req);setMessages(cached&&res!==cached?reconcileHeaders(messages(),page,listIndex):page);setLoadedStart(0);nextServerPosition=serverLen;hiddenRows=hidden;const t=pageTotal(res);setTotal(relocated>0?null:t===null?null:Math.max(0,t-hidden));setExhausted(serverLen<pageSize());};
    // t120: the stored tree's recorded policy admits the read of this folder's
    // stored first page before this visit's settings are confirmed. It admits
    // nothing else: no write, no prefetch, nothing that is not already on disk.
    const recorded=():RecordedListPolicy|undefined=>{const account=cacheOwner();return account&&recordedPolicy?.owner===account&&!settingsAreConfirmed()?recordedPolicy.policy:undefined;};
    // What a click shows in one flush with the selection: the request, a page
    // held in memory when there is one, and the loading state. On a miss the
    // loading state is set here and not a frame later: the previous folder's
    // rows must never be seen as the new folder's (the view closes messages
    // that vanish from the open folder's list).
    const prelude=():void=>{
      request=pageRequest(acct,src,0,pageSize(),true);owner=cacheOwner();key=JSON.stringify(request);
      firstPageKey={source:src,key};
      const hit=owner?readCache.peek(owner,key,'mailbox')?.value:undefined;
      const area=firstListPending&&sidebarCacheAllowed()?sidebarOwnerOf(owner):null;
      cached=hit?.kind==='mailbox'?hit.response:area?peekFirstPage(area,request)??linkedMailboxCachedPage(area.root,area.linkId,acct,area.authority,request):undefined;
      if(cached){try{mailboxReadResponse(cached,acct);apply(cached);rowsKept=true;markFolderRows('ram');}catch{cached=undefined;void readCache.purge((savedKey,kind)=>kind==='mailbox'&&savedKey===key);}}
      setListLoading(!cached);
    };
    // The wait for the cache policy stays only where nothing says what it was:
    // no kept settings and no recorded policy.
    const wait=settingsLoadStatus()!=='ready'&&recorded()===undefined;
    batch(()=>{
      setPageSource(src);
      req=beginListRequest();
      setFirstPageEpoch(epoch=>epoch+1);
      if(wait)setListLoading(true);else prelude();
    });
    if(wait){
      const settingsRequest = loadSettings();
      // loadSettings can restore the verified account's settings synchronously.
      // When it does, paint cached rows while its network refresh is in flight.
      if (settingsLoadStatus() !== 'ready') {
        let policyWait: ReturnType<typeof setTimeout> | undefined;
        try {
          await Promise.race([settingsRequest, new Promise<void>(resolve => {
            policyWait = setTimeout(resolve, 1000);
          })]);
        } finally {
          clearTimeout(policyWait);
        }
      }
      if(!isCurrent(req)){endListRequest(req);return;}
      batch(prelude);
    }
    try {
      // Durable metadata is painted before its authenticated delta refresh.
      if(!cached&&owner){
        const policy=recorded();
        const saved=await readCache.restore(owner,key,'mailbox',policy?{recordedPolicy:policy}:undefined);if(!isCurrent(req))return;
        if(saved?.kind==='mailbox'){
          try{mailboxReadResponse(saved.response,acct);cached=saved.response;batch(()=>{apply(saved.response);rowsKept=true;setListLoading(false);});markFolderRows('disk');}catch{void readCache.purge((savedKey,kind)=>kind==='mailbox'&&savedKey===key);}
        }
      }
      let res:JmapResponse;
      // A mutation or refresh that invalidates the cache while this request is in
      // flight makes its response older than the change: it is shown, not kept.
      readCache.syncPolicy();const cacheGeneration=readCache.generation();
      if(owner){const result=await readCache.load(owner,key,'mailbox',async signal=>{
        const baseline=cached&&readMailCachePolicy().deltaUpdates?captureQuery(request,cached):undefined;
        const delta=baseline?await reconcileQuery(baseline,jmapCall,signal):undefined;
        if(signal.aborted||!isCurrent(req))throw new DOMException('List refresh superseded','AbortError');
        const response=delta?queryResponse(delta):await jmapCall(request,{signal});networkChecked=true;
        return mailboxReadResponse(response,acct);
      },{signal:req.signal,force:readMailCachePolicy().refreshOnOpen});if(result.kind!=='mailbox')throw new Error(t('mail-toast-load-more-failed'));res=result.response;}
      else {res=await jmapCall(request,{signal:req.signal});networkChecked=true;}
      if (!isCurrent(req)) return;
      // load already retained the validated page (including a joined prefetch).
      // Only a successful missing-header repair produces a new snapshot.
      const loaded = res;
      res=await fillMissing(res,request,req.signal);
      if (!isCurrent(req)) return;
      batch(()=>{apply(res);if(networkChecked)reconcileEmptyDrafts(request,res);rowsKept=false;firstListPending=false;});
      markFolderRows('network');
      if(owner && res !== loaded)readCache.remember(owner,key,'mailbox',mailboxReadResponse(res,acct),cacheGeneration);
      if(networkChecked&&src.kind==='mailbox')window.dispatchEvent(new CustomEvent('mw:mail-network-checked',{detail:{accountId:acct}}));
    } catch (err) {
      // A superseded request's failure is not the user's problem: the request
      // that replaced it owns the outcome, including the error surface.
      if (!isCurrent(req)) return;
      if(err instanceof NetworkError){
        if(cached)return;
        const saved=owner?await readCache.restore(owner,key,'mailbox'):undefined;
        if(!isCurrent(req))return;
        if(saved?.kind==='mailbox'){try{mailboxReadResponse(saved.response,acct);apply(saved.response);return;}catch{void readCache.purge((savedKey,kind)=>kind==='mailbox'&&savedKey===key);}}
      }
      if(err instanceof ApiError&&[401,403,404].includes(err.status)){readCache.clear();forgetSidebar();}
      // Retained rows belong to the previous folder and must not become active
      // under the newly selected folder after a failed request.
      rowsKept=false;
      setMessages([]);
      setTotal(null);
      setExhausted(true);
      throw err;
    } finally {
      if (isCurrent(req)) setListLoading(false);
      endListRequest(req);
      finishPendingRefresh();
    }
  }

  async function loadMore(requestedWindow?:{position?:number;limit?:number}): Promise<void> {
    const acct = accountId();
    const src = pageSource();
    // Every refusal below returns WITHOUT writing a signal, so a scroll that
    // cannot page costs nothing and rebuilds nothing.
    if (acct === null || src === null) return;
    const requestedPosition=requestedWindow?.position,knownCount=total();
    const jump=requestedPosition!==undefined;
    if(requestedPosition!==undefined&&(!Number.isSafeInteger(requestedPosition)||requestedPosition<0||(knownCount!==null&&requestedPosition>knownCount)))return;
    if(requestedWindow?.limit!==undefined&&(!Number.isSafeInteger(requestedWindow.limit)||requestedWindow.limit<1))return;
    if (listLoading() || loadingMore() || (!jump&&!hasMore())) return;
    clearTimeout(loadMoreRetryTimer);
    const position = requestedPosition ?? ([...relocations.values()].some(move=>move.throughGeneration===null)?Math.max(loadedRange().end+hiddenRows,nextServerPosition):loadedRange().end+hiddenRows);
    const size = Math.max(1,Math.min(pageSize(),Math.round(requestedWindow?.limit??pageSize())));
    const req = beginListRequest();
    setLoadingMore(true);
    setLoadMoreFailed(false);
    // Watchdog: a page request that never settles must not leave the skeleton up forever.
    const watchdog = setTimeout(() => { if (isCurrent(req)) inFlight?.abort(); }, 15_000);
    try {
      const pageReq = pageRequest(acct, src, position, size, jump);
      let res = await jmapCall(pageReq, { signal: req.signal });
      if (!isCurrent(req)) return;
      res = await fillMissing(res, pageReq, req.signal);
      if (!isCurrent(req)) return;
      querySnapshot=captureQuery(pageReq,res,querySnapshot);
      const { page, serverLen, hidden: newHidden, relocated } = ingestPage(res, src, req);
      const before = messages();
      const beforeWindow=windowMessages();
      const {nextWindow,next}=mergeMailPage(before,beforeWindow,page,jump,selectedIds());
      batch(()=>{
      if(jump){setLoadedStart(position);setWindowIds(new Set(page.map(message=>message.id)));hiddenRows=0;}
      else if(windowIds()!==null)setWindowIds(new Set([...windowIds()!,...page.map(message=>message.id)]));
      setMessages(next);
      nextServerPosition=position+serverLen;
      hiddenRows+=newHidden;
      // Continuations do not ask for a total; keep the one the query reported
      // (less the rows this page showed to be hidden).
      const t = pageTotal(res);
      if(relocated>0)setTotal(null);
      else if (t !== null) setTotal(Math.max(0, t - hiddenRows));
      else if (newHidden > 0 && total() !== null) setTotal(Math.max(0, total()! - newHidden));
      // A page that ADDS NOTHING ends the query, not just a short one.
      //
      // A continuation can come back full-size and yet hold only ids already
      // loaded — the query's window shifted under the reader between requests.
      // Nothing is appended, so `loadedRange().end` does not move, so the next
      // request is byte-identical to the one that just returned. Asking again
      // cannot make a page that added nothing add something, and with `hasMore`
      // left true an append-on-scroll caller re-issues that request on every
      // scroll event for as long as the user keeps scrolling — an unbounded
      // request loop whose only symptom is "the list feels slow".
      //
      // The test is `nextWindow === beforeWindow` — did the MESSAGE array move — and it must
      // stay that. The tempting rewrite is to compare a rendered row count, and
      // that version is wrong on a shape most fixtures do not contain: a page
      // that folds entirely into conversations already on screen adds messages
      // while leaving the visible row count unchanged, so a rows-based test ends
      // the query on a folder that is one large thread. That is a worse bug than
      // the loop this guards, and it is the version written first.
      const knownTotal=t??total();
      const done = (requestedWindow?.limit!==undefined&&knownTotal!==null?position+serverLen>=knownTotal||serverLen===0:serverLen<size) || (nextWindow === beforeWindow&&relocated===0&&newHidden===0);
      setExhausted(done);
      // The query ended short of the reported total (server clamped the page,
      // rows hidden or moved): drop the unfetched tail, or its skeleton rows
      // would stay on screen with no request behind them.
      if (done) setTotal(loadedRange().end);
      loadMoreAutoRetried = false;
      });
    } catch {
      // It must not throw: this runs from a scroll handler. One automatic retry
      // after a short backoff, then a Retry row (`loadMoreFailed`).
      if (isCurrent(req)) {
        if (!loadMoreAutoRetried) {
          loadMoreAutoRetried = true;
          loadMoreRetryTimer = setTimeout(() => void loadMore(requestedWindow), 2000);
        } else {
          loadMoreAutoRetried = false;
          setLoadMoreFailed(true);
          showToast('error', t('mail-toast-load-more-failed'));
        }
      }
    } finally {
      clearTimeout(watchdog);
      if (isCurrent(req)) setLoadingMore(false);
      endListRequest(req);
      finishPendingRefresh();
    }
  }

  async function selectMailbox(id: Id): Promise<void> {
    // t120: the selection and the synchronous part of the list load commit in
    // one flush, so a click whose rows are in memory shows the highlight and
    // the rows together and never mounts the loading state.
    let opening:Promise<void>|undefined;
    batch(()=>{
      setSelectedMailboxId(id);
      setSearchActive(false);
      setSearch('');
      cancelMarkRead();
      clearSelection();
      cancelLegacyReadTiming();
      setOpenEmail(null);
      setSanitizedHtml(null);
      const acct = accountId();
      if (acct !== null) opening = loadFirstPage(acct, id === EVENTS_VIEW_ID && eventsUpcoming() ? { kind: 'mailbox', mailboxId: id, upcoming: true } : { kind: 'mailbox', mailboxId: id });
    });
    await opening;
  }

  async function setEventsUpcoming(on: boolean): Promise<void> {
    setEventsUpcomingSignal(on);
    if (selectedMailboxId() === EVENTS_VIEW_ID && !searchActive()) await selectMailbox(EVENTS_VIEW_ID);
  }

  /** Read the Events view's total and unread counts: two `Email/query`s with no ids. */
  function refreshEventsCounts(): Promise<void> {
    const acct = accountId();
    const current = captureMailAuthority();
    if (acct === null || !current()) return Promise.resolve();
    if (eventsCountRead) return eventsCountRead.promise;
    const controller = new AbortController();
    const promise = jmapCall(eventsViewCounts(acct), {signal: controller.signal}).then(response => {
      if (controller.signal.aborted || !current()) return;
      const all = responseFor<EmailQueryResponse>(response, 'all');
      const unread = responseFor<EmailQueryResponse>(response, 'unread');
      if (all.accountId !== acct || unread.accountId !== acct) return;
      setEventsCounts(typeof all.total === 'number' && typeof unread.total === 'number'
        ? { total: all.total, unread: unread.total } : null);
    }).catch(() => {
      // Retain the current account's last counts during transient failures.
    }).finally(() => {
      if (eventsCountRead?.controller === controller) eventsCountRead = undefined;
    });
    eventsCountRead = { controller, promise };
    return promise;
  }

  async function readFromCache(id: Id, current:()=>boolean, probe?: MessageLoad): Promise<void> {
    const saved=await restoredMessage(id);if(!current())return;
    const cached = saved?.email??messages().find((m) => m.id === id) ?? null;
    // restoredMessage already sanitizes the original body with today's policy.
    // Only the list fallback still needs a pass through the sanitizer.
    const html=saved?.email ? saved.html : cached !== null ? await sanitizeStrip(extractHtmlBody(cached)) : null;
    if(!current())return;
    if(cached)probe?.done(true);
    setOpenEmail(cached);
    setSanitizedHtml(html);
    if (cached !== null) scheduleMarkRead(cached);
  }

  let legacyReadGeneration=0;
  let legacyReadController:AbortController|undefined;
  async function openMessage(id:Id):Promise<void>{
    const acct=accountId();if(acct===null)return;
    cancelMarkRead();const generation=++legacyReadGeneration;legacyReadController?.abort();
    const controller=new AbortController();legacyReadController=controller;const current=captureMailAuthority();
    const refresh=openEmail()?.id===id;
    if(!refresh){legacyReadTiming()?.cancel();setReadTiming(beginMessageLoad());}
    const probe=refresh?undefined:legacyReadTiming();
    const cached=refresh?{email:openEmail()!,html:sanitizedHtml()}:cachedForReader(id);
    if(cached?.email)probe?.done(true);
    batch(()=>{setOpenEmail(cached?.email??null);setSanitizedHtml(cached?.html??null);setReadLoading(!cached);});
    try{
      if(isOffline()&&client.offlineReads!==true){if(!cached)await readFromCache(id,()=>generation===legacyReadGeneration&&current()&&!controller.signal.aborted,probe);return;}
      const value=await loadFullMessage(acct,id,controller.signal,cached);
      if(generation!==legacyReadGeneration||!current())return;
      if(value.email)probe?.done(false);
      batch(()=>{setOpenEmail(value.email);setSanitizedHtml(value.html);setReadLoading(false);});if(value.email)scheduleMarkRead(value.email);
    }catch(error){
      if(generation!==legacyReadGeneration||!current()||controller.signal.aborted)return;
      if(error instanceof NetworkError){if(cached){setOpenEmail(cached.email);setSanitizedHtml(cached.html);}else await readFromCache(id,()=>generation===legacyReadGeneration&&current()&&!controller.signal.aborted,probe);}
      else{readCache.clear();cancelLegacyReadTiming();setOpenEmail(null);setSanitizedHtml(null);throw error;}
    }finally{if(generation===legacyReadGeneration){legacyReadController=undefined;setReadLoading(false);}}
  }

  function closeMessage(): void {
    legacyReadGeneration++;legacyReadController?.abort();legacyReadController=undefined;
    cancelLegacyReadTiming();
    cancelMarkRead();
    setOpenEmail(null);
    setSanitizedHtml(null);
  }

  // ── V2 integration: push/peer refetch, search, attachments, export ────────
  let readerSync:AbortController|undefined;
  onCleanup(()=>readerSync?.abort());
  /** Re-read the state of every open message (t39 L8): after a change pushed
   *  from another device, each reader follows its message's keywords and is
   *  told when it was moved or is gone, instead of showing a stale copy. */
  async function syncOpenMessages(): Promise<void> {
    // A later push supersedes the whole reader snapshot. Abort the old read
    // and also guard transports that can still deliver a late reply.
    readerSync?.abort();
    const acct = accountId();
    if (acct === null || isOffline()) return;
    const views = [...readerViews].filter((view) => view.openEmail() !== null);
    const ids = [...new Set(views.map((view) => view.openEmail()!.id))];
    if (ids.length === 0) return;
    const current = captureMailAuthority();
    const request=new AbortController();
    readerSync=request;
    let found: Email[];
    let missing: Id[];
    try {
      const res = await jmapCall({
        using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail'],
        methodCalls: [['Email/get', { accountId: acct, ids, properties: ['id', 'keywords', 'mailboxIds'] }, 's']],
      },{signal:request.signal});
      const got = responseFor<EmailGetResponse & { notFound?: Id[] }>(res, 's');
      found = got.list;
      missing = got.notFound ?? [];
    } catch {
      return; // Transient: the next push or refresh tries again.
    } finally {
      if(readerSync===request)readerSync=undefined;
    }
    if (request.signal.aborted || !current() || accountId() !== acct) return;
    const listed=new Map(found.map(row=>[row.id,row])),absent=new Set(missing);
    for (const view of views) {
      const id = view.openEmail()?.id;
      if (id === undefined) continue;
      const email = listed.get(id);
      if (email !== undefined) view.reconcile(id, { keywords: email.keywords ?? {}, mailboxIds: email.mailboxIds ?? {} });
      else if (absent.has(id)) view.reconcile(id, null);
    }
  }

  async function refreshCurrentMailbox(options:{upstream?:boolean}={}): Promise<void> {
    if(options.upstream){
      const account=accountId(),current=captureMailAuthority();if(!account)return;
      const source=pageSource(),mailbox=source?.kind==='mailbox'&&source.mailboxId!==EVENTS_VIEW_ID&&mailboxes().find(box=>box.id===source.mailboxId)?.mailwomanSearchQuery===undefined?source.mailboxId:null;
      try{await client.refreshMailbox?.(account,mailbox);}catch{if(current())ctx.showToast('error',t('mail-context-failed'));return;}
      if(!current())return;querySnapshot=undefined;mailboxState=undefined;
    }
    const current=captureMailAuthority();
    return refreshCurrentList(options.upstream===true,false,options.upstream?ok=>{if(current())ctx.showToast(ok?'success':'error',t(ok?'mail-folder-check-complete':'mail-context-failed'));}:undefined);
  }

  function refreshMessageOrder(): Promise<void> {
    // t120: the view calls this whenever an input of the order may have changed,
    // which includes every folder selection. When the first-page request for
    // what is open is the one already loaded or in flight, the order did not
    // change: a second read would only empty the read cache and repeat the load.
    const acct=accountId(),source=pageSource();
    if(acct!==null&&source!==null){
      const key=JSON.stringify(pageRequest(acct,source,0,pageSize(),true));
      if(firstPageKey?.source===source&&firstPageKey.key===key)return Promise.resolve();
      // The list is about to be re-read with this request.
      firstPageKey={source,key};
    }
    return refreshCurrentList(true);
  }

  let refreshRetry:ReturnType<typeof setTimeout>|undefined,refreshFailures=0;
  if(getOwner())onCleanup(()=>{if(refreshRetry)clearTimeout(refreshRetry);});
  let pendingListRefresh=false;
  function finishPendingRefresh():void{if(!pendingListRefresh||listLoading()||loadingMore())return;pendingListRefresh=false;queueMicrotask(()=>void refreshCurrentList(false));}

  async function refreshCurrentList(includeSearch: boolean,countsCurrent=false,onChecked?:((ok:boolean)=>void)|undefined): Promise<void> {
    if(refreshRetry){clearTimeout(refreshRetry);refreshRetry=undefined;}
    readCache.invalidate(undefined,{abort:false});
    const cacheGeneration=readCache.generation();
    const current = captureMailAuthority();
    void syncOpenMessages();
    if(!countsCurrent)void reconcileCounts();
    if (!current()) return;
    const acct = accountId();
    const src = pageSource();
    if (acct === null) return;
    if (src === null) return;
    // Push refreshes can wait for current work. An explicit order/group change
    // supersedes the old query, including an append, so it cannot mix pages
    // from two different arrangements or silently lose the user's choice.
    if (listLoading() || loadingMore()) {if(includeSearch){if(onChecked){try{await loadFirstPage(acct,src);if(current())onChecked(true);}catch{if(current())onChecked(false);}}else await loadFirstPage(acct,src);}else pendingListRefresh=true;return;}
    const range = loadedRange();
    const loaded = Math.max(pageSize(), range.end - range.start + hiddenRows);
    const req = beginListRequest();
    try {
      const refreshReq = pageRequest(acct, src, range.start, loaded, true);
      const query=refreshReq.methodCalls.find(call=>call[0]==='Email/query')?.[1];
      let delta:QuerySnapshot|undefined;
      if(readMailCachePolicy().deltaUpdates&&range.start===0&&querySnapshot&&query&&queryIdentity(querySnapshot.query)===queryIdentity(query)){
        delta=await reconcileQuery(querySnapshot,jmapCall,req.signal);
        if(!isCurrent(req))return;
      }
      let res:JmapResponse;
      if(delta){querySnapshot=delta;res=queryResponse(delta);}
      else {
        // Invalid/expired cursors and unsupported delta methods reset the
        // baseline. Fetch bounded chunks rather than one enormous Email/get.
        querySnapshot=undefined;
        let merged:QuerySnapshot|undefined;
        const append=queryAccumulator(),held=new Set<Id>();
        const rows:Email[]=[],ids:Id[]=[];let first:JmapResponse|undefined,position=range.start,finished=false;
        for(let step=0;step<1024;step++){
          const request=pageRequest(acct,src,position,Math.min(pageSize(),loaded-ids.length),true);
          let page=await jmapCall(request,{signal:req.signal});if(!isCurrent(req))return;
          page=await fillMissing(page,request,req.signal);if(!isCurrent(req))return;
          const q=responseFor<EmailQueryResponse>(page,'q'),got=responseFor<EmailGetResponse>(page,'g');
          if(first&&q.canCalculateChanges&&responseFor<EmailQueryResponse>(first,'q').queryState!==q.queryState)throw new Error(t('mail-toast-load-more-failed'));
          first??=page;merged=append(request,page);
          const fresh=q.ids.filter(id=>!held.has(id));
          for(const row of got.list)if(!held.has(row.id))rows.push(row);
          for(const id of fresh){held.add(id);ids.push(id);}
          position+=q.ids.length;
          if(ids.length>=loaded||q.ids.length<Number(request.methodCalls.find(call=>call[0]==='Email/query')?.[1]['limit'])||fresh.length===0||(q.total!==undefined&&position>=q.total)){finished=true;break;}
        }
        if(!first||!finished)throw new Error(t('mail-toast-load-more-failed'));
        querySnapshot=merged;
        res={...first,methodResponses:first.methodResponses.map(row=>row[2]==='q'?[row[0],{...row[1],ids},row[2]]:row[2]==='g'?[row[0],{...row[1],list:rows},row[2]]:row)};
      }
      if (!isCurrent(req)) return;
      const { page, serverLen, hidden, relocated } = ingestPage(res, src, req);
      batch(()=>{
        reconcileEmptyDrafts(refreshReq,res);
        const before=messages(),window=windowIds();
        let next=page;
        if(window){
          const ids=new Set(page.map(message=>message.id));
          const retained=before.filter(message=>!window.has(message.id)&&selectedIds().has(message.id)&&!ids.has(message.id));
          if(retained.length)next=page.concat(retained);
          if(ids.size!==window.size||page.some(message=>!window.has(message.id)))setWindowIds(ids);
        }
        const rows=reconcileHeaders(before,next,listIndex);
        // Keep the next delta on the same references as the mounted rows.
        // Never feed projected, filtered or retained headers to the cursor.
        if(querySnapshot&&next===page&&page===querySnapshot.rows&&page!==rows)querySnapshot={...querySnapshot,rows};
        setMessages(rows);
        setLoadedStart(range.start);
      });
      nextServerPosition=range.start+serverLen;
      hiddenRows=hidden;
      const reportedTotal = pageTotal(res);
      setTotal(relocated>0||reportedTotal===null?null:Math.max(0,reportedTotal-hidden));
      setExhausted(serverLen < loaded);refreshFailures=0;onChecked?.(true);
      const owner=cacheOwner();
      if(owner&&range.start===0&&querySnapshot){
        const initial=pageRequest(acct,src,0,pageSize(),true);
        const snapshot={...querySnapshot,ids:querySnapshot.ids.slice(0,pageSize()),rows:querySnapshot.rows.slice(0,pageSize())};
        readCache.remember(owner,JSON.stringify(initial),'mailbox',mailboxReadResponse(queryResponse(snapshot),acct),cacheGeneration);
      }
      if(src.kind==='mailbox')window.dispatchEvent(new CustomEvent('mw:mail-network-checked',{detail:{accountId:acct}}));
    } catch {
      // A pushed state has already been acknowledged by the reconciler. Retry a
      // transient list failure ourselves rather than waiting for a second mail.
      if(isCurrent(req)){
        onChecked?.(false);
        refreshFailures++;
        const retry=():void=>{
          refreshRetry=undefined;
          if(!current()||accountId()!==acct||pageSource()!==src)return;
          if(ctx.online?.()===false){refreshRetry=setTimeout(retry,30000);return;}
          void refreshCurrentList(includeSearch);
        };
        refreshRetry=setTimeout(retry,Math.min(30000,1000*2**Math.min(refreshFailures-1,5)));
      }
    } finally {
      endListRequest(req);
      finishPendingRefresh();
    }
  }

  async function clearSearch(): Promise<void> {
    clearSelection();
    setSearch('');
    setSearchActive(false);
    const cur = selectedMailboxId();
    if (cur !== null) await selectMailbox(cur);
  }

  async function searchMessages(query: string, opts?: { semantic?: boolean;scopeMailboxId?:Id;baseQuery?:string }): Promise<void> {
    const acct = accountId();
    if (acct === null) return;
    setSearch(query);
    clearSelection();
    if (query.trim() === '') {
      await clearSearch();
      return;
    }
    const scopeMailboxId=opts?.scopeMailboxId&&mailboxes().some(box=>box.id===opts.scopeMailboxId)?opts.scopeMailboxId:undefined;
    const baseQuery=scopeMailboxId&&typeof opts?.baseQuery==='string'?opts.baseQuery:query;
    // `mail.showSpam` off: the Junk folder and `$junk` messages stay out of results (nothing is deleted).
    const spamHidden=!mailFeature('showSpam');
    const excluded=[...excludedSearchMailboxes(parseQuery(query),mailboxes()),...(spamHidden?mailboxes().filter(box=>box.role==='junk').map(box=>box.id):[])];
    // Offline: the reduced substring search over the cached header slice. It is
    // not a server query, so there is nothing to page: the cached slice IS the
    // whole result, which is why `total` may honestly be the row count here and
    // nowhere else.
    if (isOffline() && ctx.searchOffline && !client.offlineReads) {
      const req=beginListRequest();
      const hits = ctx.searchOffline({...offlineQueryOf(baseQuery,mailboxes()),...(scopeMailboxId?{inMailbox:scopeMailboxId}:{}),...(excluded.length?{inMailboxOtherThan:excluded}:{}),...(spamHidden?{notKeyword:'$junk'}:{})});
      const projected=projectRows(hits,{kind:'search',filter:{text:serverQueryText(baseQuery,mailboxes()),...(scopeMailboxId?{inMailbox:scopeMailboxId}:{}),...(excluded.length?{inMailboxOtherThan:excluded}:{})}},req);
      setPageSource(null);hiddenRows=0;
      setMessages(projected);
      setLoadedStart(0);
      setTotal(projected.length);
      setExhausted(true);
      setSearchActive(true);
      setListLoading(false);endListRequest(req);
      return;
    }
    // Intent before payload: the list is showing search results from the moment
    // the user asks, not from the moment the network agrees.
    setSearchActive(true);
    // The whole operator string rides `filter.text`; the engine routes it to
    // mw-search, which parses `from:`/`subject:`/`larger:`/… itself (§2.1). The
    // semantic flag (V7 §14.3) is added only when the Assist toggle is on.
    const text=serverQueryText(baseQuery, mailboxes());
    const filter: FilterCondition = {
      // `in:` names (as the filter bar writes them) become mailbox ids here.
      ...(text.trim()?{text}:{}),
      ...(scopeMailboxId?{inMailbox:scopeMailboxId}:{}),
      ...(excluded.length?{inMailboxOtherThan:excluded}:{}),
      ...(spamHidden?{notKeyword:'$junk'}:{}),
      ...(opts?.semantic === true ? { semantic: true } : {}),
    };
    await loadFirstPage(acct, { kind: 'search', filter });
  }

  /** Message metadata goes into the query as one quoted, escaped operator
   *  value (searchQuery.ts quote()), never as raw query text. */
  async function searchMessageField(field:'from'|'from-domain'|'subject'|'in',value:string):Promise<void> {
    if(field==='from-domain'&&!supportsFromDomainSearch())return;
    const acct=accountId();
    if(acct===null||!value.trim()||value.length>4096||[...value].some(character=>character.charCodeAt(0)<32||character.charCodeAt(0)===127))return;
    const base=searchActive()?parseQuery(search()):EMPTY_QUERY;
    let next;
    if(field==='in'){
      const box=mailboxes().find(m=>m.id===value);if(!box)return;
      next=setScope(base,box,mailboxes());
    } else next=setField(base,field,value.trim());
    // Metadata is always written quoted, so a subject such as `a OR b` stays one phrase.
    next={terms:next.terms.map(term=>term.kind==='field'&&term.op===field&&field!=='in'?{...term,quoted:true}:term)};
    await searchMessages(serializeQuery(next));
  }

  async function readAttachmentInventory<T>(
    read: (inventory: typeof import('../../viewers/attachmentInventory.ts'), accountId: Id) => Promise<T>,
    unavailable: T,
  ): Promise<T> {
    const acct = accountId();
    if (acct === null) return unavailable;
    const current = captureMailAuthority();
    const inventory = await import('../../viewers/attachmentInventory.ts');
    if (!current()) throw new Error(t('common-attach-account-changed'));
    const value = await read(inventory, acct);
    if (!current()) throw new Error(t('common-attach-account-changed'));
    return value;
  }

  function listAttachments(): Promise<AttachmentItem[]> {
    return readAttachmentInventory((inventory, acct) => inventory.loadAttachments(client, acct), []);
  }

  function listAttachmentsPage(position: number): Promise<AttachmentPage> {
    return readAttachmentInventory((inventory, acct) => inventory.loadAttachmentPage(client, acct, position), {items: [], position, nextPosition: null});
  }

  function listAttachmentSidebarCount(): Promise<number | null> {
    return readAttachmentInventory((inventory, acct) => inventory.loadAttachmentSidebarCount(client, acct), null);
  }

  function triggerDownload(objectUrl: string, name: string): void {
    if (typeof document === 'undefined') return;
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
  }

  async function exportMessage(id?: Id): Promise<void> {
    if (!mailFeature('allowDownload')) { showToast('error', t('mail-feature-off')); return; }
    const email = id ? findEmail(id) : openEmail();
    const url = downloadUrl();
    const acct = accountId();
    if (email === null || acct === null || url === null) return;
    const blobId = email.blobId;
    if (blobId === undefined || blobId === '') {
      showToast('error', t('mail-toast-export-nothing'));
      return;
    }
    const base = (email.subject ?? 'message').replace(/[^\w.-]+/g, '_').slice(0, 80);
    const name = `${base.length > 0 ? base : 'message'}.eml`;
    try {
      const dl = attachmentPolicyUrl(buildDownloadUrl(url, { accountId: acct, blobId, name, mime: 'message/rfc822' }), undefined, false, false, true);
      const objectUrl = await fetchObjectUrl(dl);
      triggerDownload(objectUrl, name);
      showToast('success', t('mail-toast-exported'));
    } catch {
      showToast('error', t('mail-toast-export-failed'));
    }
  }

  async function sendMessage(input: SendInput): Promise<void> {
    const acct = accountId();
    const user = me();
    if (acct === null || user === null) throw new Error(t('mail-send-not-signed-in'));
    if (!mailFeature('allowSend')) throw new Error(t('mail-send-disabled'));
    const authority = preferenceAccount();
    const sendAuthorityCurrent = () => accountId() === acct && me() === user && (authority === null || preferenceAccountIsCurrent(authority));
    const requireCurrent = () => { if (!sendAuthorityCurrent()) throw new Error(t('mail-compose-account-changed')); };
    const sources = input.sources ?? (input.source ? [input.source] : []);
    const sourceBefore=new Map(sources.map(source=>[source.emailId,findEmail(source.emailId)?.keywords?.[source.keyword]===true]));
    const drafts = roleOf(mailboxes(), 'drafts') ?? selectedMailboxId();
    if (drafts === null) throw new Error(t('mail-send-no-draft-folder'));
    const sent = input.sentMailboxId ?? roleOf(mailboxes(), 'sent');
    if(input.sentMailboxId!==undefined&&!mailboxes().some(box=>box.id===input.sentMailboxId&&box.myRights?.mayAddItems!==false))throw new Error(t('mail-send-copy-folder-unavailable'));

    // Refuse what the server would refuse (`Email/set` rejects a draft whose
    // `to`, `cc` or `bcc` holds anything but mailboxes, and a submission with
    // no recipient at all), naming the entries, before a request is made or —
    // offline — before the send is queued to fail on reconnect.
    const cc = input.cc ?? '';
    const bcc = input.bcc ?? '';
    const everyone = [input.to, cc, bcc].join(',');
    if (parseRecipients(everyone).length === 0) throw new Error(t('mail-send-no-recipient'));
    const bad = invalidRecipients(everyone);
    if (bad.length > 0) {
      throw new Error(t('mail-send-bad-recipient', { count: bad.length, addresses: isolate(bad.join(', ')) }));
    }

    const identity = input.identity ?? null;
    const addressToResolve = input.fromOverride ?? (identity?.submissionIdentityId === null ? identity.email : undefined);
    // The resolver supplies a provider identity where required. A deferred native
    // sender goes through submission unchanged for the mail server to enforce.
    const deferSender = addressToResolve !== undefined && input.fromOverride === undefined && isOffline() && !!ctx.enqueueOffline;
    const resolved = addressToResolve === undefined || deferSender ? null : await resolveSender(addressToResolve, authority);
    requireCurrent();
    const useSavedProfile = input.fromOverride === undefined;
    const fromEmail = resolved?.email ?? identity?.email ?? user.username;
    const fromName = useSavedProfile ? identity?.name ?? null : null;
    const senderIdentityId = deferSender ? undefined : resolved === null ? identity?.submissionIdentityId ?? identity?.id : resolved.identityId;
    const replyTo = input.replyTo !== undefined ? input.replyTo : useSavedProfile ? identity?.replyTo : null;
    const organization = useSavedProfile ? identity?.organization : null;
    if (replyTo && invalidRecipients(replyTo).length > 0) throw new Error(t('mail-send-bad-recipient', { count: invalidRecipients(replyTo).length, addresses: isolate(replyTo) }));

    // A scheduled send carries no undo hold, so a `sendAt` that is unreadable
    // or already past would leave at once and could not be cancelled. It is
    // refused here; only a time in the future zeroes the hold.
    let scheduled = false;
    if (input.sendAt != null && input.sendAt.length > 0) {
      const at = new Date(input.sendAt).getTime();
      if (Number.isNaN(at) || at <= Date.now()) throw new Error(t('mail-send-later-past'));
      scheduled = true;
    }
    const holdSeconds = scheduled ? 0 : (input.holdSeconds ?? effectiveRecallSeconds());
    const submissionCapabilities = lastVerifiedSession?.accounts[acct]?.accountCapabilities?.[CAP_SUBMISSION];
    const relationSupport=lastVerifiedSession?.capabilities?.[CAP_MAIL_RELATIONS]!==undefined&&
      lastVerifiedSession.accounts[acct]?.accountCapabilities?.[CAP_MAIL_RELATIONS]!==undefined;
    const sourceRelations=relationSupport&&!input.skipSentCopy?
      [...new Map(sources.filter(source=>source.emailId).map(source=>[`${source.keyword}:${source.emailId}`,source])).values()].slice(0,100):[];
    const strictSchedule = scheduled && typeof submissionCapabilities === 'object' && submissionCapabilities !== null
      && 'mailwomanRequireFutureSendAt' in submissionCapabilities && submissionCapabilities.mailwomanRequireFutureSendAt === true;

    const draft: DraftInput = {
      ...(input.accountDraft?{accountDraft:input.accountDraft}:{}),
      ...(sourceRelations.length?{sourceRelations}:{}),
      from: { name: fromName, email: fromEmail },
      ...(replyTo?.trim() ? { replyTo: parseRecipients(replyTo) } : {}),
      ...(organization ? { organization } : {}),
      draftMailboxId: drafts,
      to: input.to,
      ...(cc.trim() !== '' ? { cc } : {}),
      ...(bcc.trim() !== '' ? { bcc } : {}),
      ...(input.inReplyTo !== undefined && input.inReplyTo.length > 0 ? { inReplyTo: input.inReplyTo } : {}),
      ...(input.references !== undefined && input.references.length > 0 ? { references: input.references } : {}),
      subject: input.subject,
      ...(input.importance ? {importance:input.importance} : {}),
      ...(input.tagIds?.length ? {tagIds:input.tagIds} : {}),
      htmlBody: input.htmlBody,
      ...(input.textBody !== undefined ? {textBody: input.textBody} : {}),
      holdSeconds,
      ...(sent !== null && input.skipSentCopy !== true ? { sentMailboxId: sent } : {}),
      ...(input.skipSentCopy === true ? { skipSentCopy: true } : {}),
      ...(input.followUpAt !== undefined && input.skipSentCopy !== true ? { followUpAt: input.followUpAt } : {}),
      ...(input.headers !== undefined && input.headers.length > 0 ? { headers: input.headers } : {}),
      ...(senderIdentityId ? { identityId: senderIdentityId } : {}),
      ...(scheduled ? { sendAt: input.sendAt! } : {}),
      ...(strictSchedule ? { requireFutureSendAt: true } : {}),
      ...(input.attachments !== undefined && input.attachments.length > 0
        ? { attachments: input.attachments }
        : {}),
      ...(input.inline !== undefined && input.inline.length > 0 ? { inline: input.inline } : {}),
      ...(input.requestReadReceipt === true ? { requestReadReceipt: true } : {}),
      ...(input.requestDeliveryReceipt === true ? { requestDeliveryReceipt: true } : {}),
    };
    const track = input.openTracking === true && input.textBody === undefined;

    // Offline: queue the send for replay on reconnect (drainOutbox → sendEnvelope).
    // A tracked send is queued without its image; the replay mints the token.
    if (isOffline() && ctx.enqueueOffline) {
      await ctx.enqueueOffline('send', { accountId: acct, draft, ...(deferSender ? { resolveSender: true } : {}), ...(track ? { track: true } : {}), ...(sources.length > 0 ? { sources } : {}) });
      if (!sendAuthorityCurrent()) return;
      showToast('info', t('mail-toast-send-queued'));
      return;
    }

    let outgoing = draft;
    let trackingToken: string | null = null;
    if (track) {
      try {
        const tracked = await withTrackingPixel(draft);
        outgoing = tracked.draft;
        trackingToken = tracked.token;
      } catch {
        throw new Error(t('mail-send-tracking-failed'));
      }
    }

    requireCurrent();
    const envelope=sendEnvelope(acct,outgoing);
    const res=await keyedAttempt(JSON.stringify(['mail-send',acct,authority?.storageAuthority??user.username,envelope]),key=>jmapCall(envelope,{idempotencyKey:key})).catch((error:unknown)=>{
      // Only a failure of the actual submission can leave delivery uncertain.
      // The transport can also reject while still waiting to go online.
      if(error instanceof NetworkError&&(error.reason==='server'||error.reason==='network')){
        throw new ApiError(503,error.message,{code:'outcomeUnknown'});
      }
      throw error;
    });
    if (!sendAuthorityCurrent()) return;
    ctx.broadcastChange?.();
    const setRes = responseFor<EmailSetResponse>(res, 'set');
    // A refused create throws, so the composer stays open and shows why.
    const draftRefused = setRes.notCreated?.['draft'];
    if (draftRefused !== undefined) {
      throw new Error(t('mail-send-draft-refused', { reason: isolate(setErrorReason(draftRefused)) }));
    }
    const subRes = responseFor<EmailSubmissionSetResponse>(res, 'submit');
    const sendRefused = subRes.notCreated?.['send'];
    if (sendRefused !== undefined) {
      throw new Error(t('mail-send-submission-refused', { reason: isolate(setErrorReason(sendRefused)) }));
    }
    const confirmedId = subRes.created?.['send']?.id;
    const submissionId = typeof confirmedId === 'string' && confirmedId.length > 0 ? confirmedId : null;
    if (scheduled) {
      if (submissionId === null) throw new Error(t('mail-send-schedule-unconfirmed'));
      ctx.submissionAccepted?.();
    }
    if(submissionId&&res.methodResponses.some(([method,value,tag])=>method==='Email/set'&&tag!=='draft'&&Object.keys((value as Partial<EmailSetResponse>).notUpdated??{}).length>0))showToast('error',t('mail-send-copy-failed'));

    // Bind the tracking token to the Email the send created. The Email keeps
    // its id when it is filed into Sent, which is where the count is read.
    if (trackingToken !== null) {
      const emailId = setRes.created?.['draft']?.id;
      const bound = emailId !== undefined && (await bindTrackingToken(trackingToken, emailId));
      if (!sendAuthorityCurrent()) return;
      if (!bound) showToast('error', t('mail-toast-tracking-not-bound'));
    }

    // Mark the original answered / forwarded. This is done when the submission
    // is accepted, not when SMTP has taken the message: the engine holds every
    // send for the undo window (or until its scheduled time), and nothing tells
    // the client when it leaves. A send cancelled from the toast below clears
    // the mark; a scheduled send cancelled later from the Outbox does not.
    // The send itself has succeeded, so a failure here is not reported as one.
    async function markSources(on:boolean):Promise<void> {
      if(!sources.length||!sendAuthorityCurrent())return;
      if(!input.sources&&input.source){await rawKeyword(input.source.emailId,input.source.keyword,on||sourceBefore.get(input.source.emailId)===true);return;}
      const patches:Record<Id,Record<string,unknown>>={};
      for(const source of sources)patches[source.emailId]={[`keywords/${source.keyword}`]:on||sourceBefore.get(source.emailId)===true?true:null};
      await jmapCall(updateEmails(acct!,patches,false));ctx.broadcastChange?.();
    }
    if(sources.length) {
      try {
        await markSources(true);
      } catch {
        // The message went out; only the mark is missing.
      }
    }

    if (!sendAuthorityCurrent()) return;
    if (scheduled) {
      notifyEvent('queued',t('mail-toast-send-scheduled'),'success');
    } else if (submissionId !== null) {
      // Queued: the engine holds the submission for `holdSeconds` (the user's
      // recall window; 0 sends at once and shows no countdown). Undo is a
      // server-side compare-and-set: a send already claimed is refused and the
      // toast says so; a recalled message reopens as a draft (queuedSend.ts).
      const queued: QueuedSend = {
        accountId: acct, submissionId, holdSeconds, input, call: jmapCall,
        ...(typeof setRes.created?.['draft']?.id === 'string' ? { emailId: setRes.created['draft'].id } : {}),
        current: sendAuthorityCurrent, onRecalled: () => markSources(false),
      };
      if (holdSeconds > 0) {
        await loadCatalog('send-delay');
        notifyEvent('queued',t('send-queued'),'info',`submission:${submissionId}:queued`,()=>showUndo(
          t('send-queued'),
          async () => { await recallQueued(queued); },
          holdSeconds * 1000,
          t('send-queued-undo'),
          true,
          {secondary: { label: t('send-queued-now'), run: async () => { await sendQueuedNow(queued); } }},
        ));
      } else {await loadCatalog('send-delay');notifyEvent('queued',t('send-queued'),'success');}
    } else {
      notifyEvent('sent',t('mail-toast-sent'),'success');
    }

    // Recalled or scheduled submissions may never reach Sent.
    if(sendAuthorityCurrent()&&!input.skipSentCopy)sentHistory?.submitted(scheduled||submissionId?null:everyone);

    // Sending changes mailbox data, not the user's navigation. A post-send
    // refresh must retain the reading pane, search, selection and loaded window.
    // The accepted submission is never reported as failed because refreshing did.
    // Release the composer on acceptance. reloadFolders captures the authority
    // and request sequence before its first await, so stale results cannot win.
    const refreshed=refreshFolders().catch(()=>{/* Push/catch-up will retry reconciliation. */});
    if(!input.backgroundRefresh)await refreshed;
  }

  // Forced password change (t27, OH-1). While the account's admin flag is set
  // the server answers every JMAP request with 403, so a flagged session is
  // recorded (`me()` carries `passwordChangeRequired`, which the shell renders
  // as the change screen) and no mail is loaded for it.
  const mustChangePassword = (user: Me): boolean => user.passwordChangeRequired === true;
  function holdForPasswordChange(): void {
    setMe((user) => (user === null || mustChangePassword(user) ? user : { ...user, passwordChangeRequired: true }));
  }

  // The flag can also be set while a session is open: the next request is then
  // refused, and the client reports it here.
  client.onPasswordChangeRequired?.(holdForPasswordChange);

  /**
   * The mailbox to open first (t40 e): the owner's marked link when the server
   * still lists it as ready, else the sign-in account. Never an authority: the
   * link opens through `switchLinkedMailbox`, with every check that implies.
   */
  async function firstMailbox(): Promise<{linkId: string | null; fallback: boolean}> {
    const api = createLinkedAccountsApi();
    const listed = api.list();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      // Never hold the first paint on this: a slow answer opens the sign-in
      // account, and a fallback notice it carries is still shown when it lands.
      const late = new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), FIRST_MAILBOX_WAIT_MS); });
      const value = await Promise.race([listed, late]);
      if (value === null) {
        void listed.then((slow) => { if (slow.primaryFallback === true) void noteFirstMailboxFallback(true); }, () => undefined).finally(api.dispose);
        return {linkId: null, fallback: false};
      }
      api.dispose();
      if(value.virtualPrimary){setUnifiedStartup(true);return {linkId:null,fallback:false};}
      return {linkId: value.policy.enabled ? value.primaryMailbox ?? null : null, fallback: value.primaryFallback === true};
    } catch {
      api.dispose();
      return {linkId: null, fallback: false};
    } finally {
      clearTimeout(timer);
    }
  }
  /** Tell the user once that the marked mailbox is gone, and clear the mark. */
  async function noteFirstMailboxFallback(clear: boolean): Promise<void> {
    await loadCatalog('linked-accounts').catch(() => undefined);
    showToast('info', t('linked-accounts-first-fallback'));
    if (!clear) return;
    const api = createLinkedAccountsApi();
    try { await api.setPrimary(null); } catch { /* the next sign-in reports it again */ } finally { api.dispose(); }
  }

  /** Open a linked mailbox while the page loads (a reload in it, or the mailbox
   *  marked to open first). t143: a reload sends many requests at once, and the
   *  first of them may meet a server that is restarting (502/503/504, a refused
   *  connection) or refusing for load (429). Neither says anything about the link,
   *  but the switch failed on it and the page fell back to the sign-in account,
   *  forgetting which mailbox was open. Those failures are now repeated with
   *  backoff (about a minute in all, as the session check above); a refusal of the
   *  link itself (404, 409, a changed account) still falls back at once. */
  async function openLinkedAtLoad(linkId: string): Promise<void> {
    const owner = preferenceAccount();
    await retryWhileUnreachable(async () => {
      if (!owner || !preferenceAccountIsCurrent(owner)) return;
      await switchLinkedMailbox(linkId);
    }, {retryable: error => !!owner && preferenceAccountIsCurrent(owner) && isTransientRefusal(error)});
  }

  /** Load mail for a new session, unless the server holds it at the change screen. */
  async function loadMailFor(user: Me): Promise<void> {
    if (mustChangePassword(user)) return;
    // t99: the sign-in account's JMAP session is read alongside the first-mailbox
    // lookup rather than after it; it is kept (api/sessionCache.ts), so
    // loadMailboxes below finds it or the request already in flight.
    if (swrCachesEnabled() && activeLinkedMailbox() === null) void client.session().catch(() => undefined);
    // t109: a reload (or a link) names the mailbox this tab had open. It opens
    // through the same authorization as a switch; a link that is gone or off
    // opens the sign-in account, with a notice.
    const restoring = restoreMailbox(user.storageAuthority);
    if (restoring !== undefined) {
      if (restoring.linkId !== null) {
        const owner = preferenceAccount();
        try {
          await openLinkedAtLoad(restoring.linkId);
        } catch (error) {
          // A verified child can fail while reading its folders. Keep the
          // verified selection, or the pending restore on a transport failure,
          // so Retry can reopen the same mailbox.
          if (activeLinkedMailbox()?.linkId === restoring.linkId || isTransientRefusal(error)) throw error;
        }
        if (activeLinkedMailbox() || (owner && !preferenceAccountIsCurrent(owner))) return;
        rememberActiveMailbox(user.storageAuthority, null);
        void loadCatalog('linked-accounts').catch(() => undefined).then(() => showToast('info', t('linked-accounts-restore-fallback')));
      }
      try {
        await loadMailboxes();
      } catch (err) {
        if (!(err instanceof PasswordChangeRequired)) throw err;
        holdForPasswordChange();
      }
      return;
    }
    const first = await firstMailbox();
    if (first.linkId !== null) {
      try {
        await openLinkedAtLoad(first.linkId);
        if (activeLinkedMailbox()?.linkId === first.linkId) return;
      } catch {
        // Fall through to the sign-in account below.
      }
      void noteFirstMailboxFallback(false);
    } else if (first.fallback) {
      void noteFirstMailboxFallback(true);
    }
    rememberActiveMailbox(user.storageAuthority, null);
    try {
      await loadMailboxes();
    } catch (err) {
      // `/api/me` did not carry the flag but the first mail request was refused
      // for it. That is the hold, not a boot or sign-in failure.
      if (!(err instanceof PasswordChangeRequired)) throw err;
      holdForPasswordChange();
    }
  }

  async function init(): Promise<void> {
    const draftsReady = hydrateDrafts();
    installLinkedMailbox(null);
    setPrimaryMailboxAuthority(undefined);
    suspendAccountPreferences();
    cancelLegacyReadTiming();
    for (const view of readerViews) view.closeMessage();
    try {
      // A restart answers 502/503/504 or refuses the connection; neither says the
      // session ended, so wait it out. Only a 401 below is the signed-out answer.
      const user = await retryWhileUnreachable(() => client.me());
      markAccountVerified('boot');
      primaryIdentity=user;
      setPrimaryMailboxAuthority(user.storageAuthority);
      void rememberSuccessfulSigninIfAllowed(user.username);
      setMe(user);
      setAccountId(user.accountId);
      activateAccountPreferences(user.accountId,user.storageAuthority);
      setListLoading(!mustChangePassword(user));
      // Fetch the verified account's mailbox while local draft recovery finishes.
      // Keep the shell gated so a restored editor always sees its saved draft.
      // Observe an early request failure immediately, then surface it below.
      let failed=false;
      const opening = loadMailFor(user);
      void opening.catch(()=>{failed=true;});
      await draftsReady;
      try {
        // A refusal may already be known when local recovery finishes. Let
        // the catch below clear the account before the shell can observe it.
        if(!failed)setAuthChecked(true);
        await opening;
      } finally {
        if (pageSource() === null) setListLoading(false);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setMe(null);
      } else {
        throw err;
      }
    } finally {
      setAuthChecked(true);
    }
  }

  async function login(input: LoginInput): Promise<void> {
    clearLinkedMailboxCache();clearSidebarSnapshots();
    installLinkedMailbox(null);
    setPrimaryMailboxAuthority(undefined);
    suspendAccountPreferences();
    for (const view of readerViews) view.closeMessage();
    const user = await client.login(input);
    markAccountVerified('boot');
    primaryIdentity=user;
    setPrimaryMailboxAuthority(user.storageAuthority);
    void rememberSuccessfulSigninIfAllowed(user.username);
    setMe(user);
    setAccountId(user.accountId);
    activateAccountPreferences(user.accountId,user.storageAuthority);
    await loadMailFor(user);
  }

  async function logout(reason: 'user' | 'expired' = 'user'): Promise<void> {
    // t120: the encrypted bootstrap rows (kept settings, folder tree, Settings sections) go with the session;
    // the owner is captured before the session is dropped.
    const leaving=preferenceAccount();
    if(leaving?.storageAuthority){const owner={id:leaving.id,storageAuthority:leaving.storageAuthority};void sidebarStore.removeAll(owner).catch(()=>undefined);}
    // Explicit, as for the linked cache: a sign-out from a linked mailbox is not a "none to none" change.
    clearLinkedMailboxCache();clearSidebarSnapshots();
    installLinkedMailbox(null);
    setPrimaryMailboxAuthority(undefined);
    primaryIdentity=null;
    suspendAccountPreferences();
    for (const view of readerViews) view.closeMessage();
    let destination: string | void;
    try {
      destination = await client.logout();
    } finally {
      setMe(null);
      setAccountId(null);
      setMailboxes([]);
      setMessages([]);
      setSelectedMailboxId(null);
      cancelMarkRead();
      setSelectionRaw(new Set<Id>());
      setOpenEmail(null);
      setSanitizedHtml(null);
      // Drop the paging cursor too, and supersede anything in flight so a fetch
      // issued as the previous user cannot land rows after the session ended.
      beginListRequest();
      setPageSource(null);
      setTotal(null);
      setLoadedStart(0);
      setExhausted(true);
      setListLoading(false);
      clearUndoNotices();
      clearUndoHistory();
      // What this browser holds for the account outside the store: the
      // composer's auto-saved drafts (plaintext in localStorage) and the
      // service worker's caches. The worker deletes its caches itself when it
      // sees the logout request, but only for a page it controls; this covers
      // the page it does not (see sw/purge.ts). Not awaited: it cannot fail and
      // the signed-out screen should not wait on Cache Storage.
      clearDrafts();
      // t109: what this tab kept to restore after a reload goes with the session.
      forgetSession();
      void purgeShellCaches();
    }
    if (reason === 'user') finishFederatedLogout(destination);
  }

  const linkedCacheLimits=()=>{const policy=readMailCachePolicy();return {maxBytes:policy.maxBytes,maxEntries:policy.maxEntries};};
  let preloading=false;
  async function preloadLinkedMailboxes(list:LinkedMailboxList):Promise<void>{
    if(preloading||settings()['accounts.preloadLinked']?.value!==true||!readMailCachePolicy().enabled||!list.policy.enabled)return;
    const owner=preferenceAccount(),root=primaryIdentity?.storageAuthority;if(!owner?.storageAuthority||root!==list.primary.storageAuthority)return;
    preloading=true;const request=new AbortController(),off=observePreferenceAccount(()=>{if(!preferenceAccountIsCurrent(owner))request.abort();});
    const allowed=()=>!request.signal.aborted&&preferenceAccountIsCurrent(owner)&&settings()['accounts.preloadLinked']?.value===true&&readMailCachePolicy().enabled;
    const accounts=list.accounts.values();
    const preloadNext=async ():Promise<void>=>{
      while(allowed()){
        const next=accounts.next();
        if(next.done)return;
        const account=next.value;
        if(account.status!=='ready'||!account.storageAuthority||account.id===(activeLinkedMailbox()?.linkId??null)||hasLinkedMailbox(root,account.id,account.accountId,account.storageAuthority))continue;
        try{
          const {user,discovery}=await readLinkedMailboxIdentity(account.id,request.signal);
          const context={linkId:account.id,accountId:account.accountId,storageAuthority:account.storageAuthority};validateLinkedAccountContext(context,user,discovery);
          if(!allowed())break;
          const target:WorkspaceMailbox={...context,owner,label:account.displayName,current:false};
          const folders=await readWorkspaceJmap(target,mailboxGet(account.accountId),request.signal,false);
          if(!allowed())break;
          const call=folders.methodResponses.find(row=>row[2]==='c0');
          if(call?.[0]!=='Mailbox/get'||call[1]['accountId']!==account.accountId)continue;
          const boxes=responseFor<MailboxGetResponse>(folders,'c0').list;
          if(!Array.isArray(boxes)||boxes.some(box=>!box||typeof box.id!=='string'))continue;
          // A user may select this authorized account while its first page is loading.
          // Its verified folder list can already open the sidebar.
          const snapshot={user,discovery,context,folders};
          rememberLinkedMailbox(root,account.id,snapshot,linkedCacheLimits());
          const inbox=boxes.find(box=>box.role==='inbox')??boxes[0];
          if(!inbox)continue;
          const page=pageRequest(account.accountId,{kind:'mailbox',mailboxId:inbox.id},0,pageSize(),true);
          const response=await readWorkspaceJmap(target,page,request.signal,false);
          if(allowed()){
            mailboxReadResponse(response,account.accountId);
            rememberLinkedMailbox(root,account.id,{...snapshot,page:{request:page,response}},linkedCacheLimits());
          }
        }catch{/* A failed preload never changes the selected mailbox or its UI. */}
      }
    };
    // Let another account warm up if one provider is slow, without issuing
    // requests for the entire inventory at once.
    try{await Promise.all([preloadNext(),preloadNext()]);}
    finally{off();preloading=false;}
  }

  let switchTurn=0;
  /** The account the latest switch arrived at, while that switch is still loading. */
  let switchDestination:{owner:PreferenceAccount|null;turn:number}|null=null;
  async function switchLinkedMailbox(linkId:string|null,label?:string):Promise<void> {
    if(switchingMailbox()||linkId===(activeLinkedMailbox()?.linkId??null))return;
    const owner=preferenceAccount();
    if(!owner?.storageAuthority||!primaryIdentity?.storageAuthority)throw new Error(t('linked-accounts-changed'));
    const current=()=>preferenceAccountIsCurrent(owner);
    const sourceUser=me(),source=pageSource();
    // t120: what this mailbox shows is kept for the way back: the folder tree
    // now (its pending write would be dropped with the account), and the first
    // page of the folder that is open.
    writeSidebarSnapshot();
    if(readMailCachePolicy().enabled&&sourceUser?.storageAuthority&&lastVerifiedSession&&source?.kind==='mailbox'&&loadedStart()===0&&messages().length){
      const ids=messages().slice(0,pageSize()).map(email=>email.id);
      const leaving=sidebarCacheAllowed()&&!rowsKept?sidebarOwnerOf(cacheOwner()):null;
      if(leaving)rememberFirstPage(leaving,pageRequest(sourceUser.accountId,source,0,pageSize(),true),{sessionState:lastVerifiedSession.state,methodResponses:[['Email/query',{accountId:sourceUser.accountId,ids,position:0,total:total()??undefined,canCalculateChanges:false},'q'],['Email/get',{accountId:sourceUser.accountId,state:'cached',list:messages().slice(0,pageSize()),notFound:[]},'g']]});
      rememberLinkedMailbox(primaryIdentity.storageAuthority,activeLinkedMailbox()?.linkId??null,{user:sourceUser,discovery:lastVerifiedSession,context:activeLinkedMailbox(),folders:{sessionState:lastVerifiedSession.state,methodResponses:[['Mailbox/get',{accountId:sourceUser.accountId,state:mailboxState??'cached',list:mailboxes()},'c0']]},page:{request:pageRequest(sourceUser.accountId,source,0,pageSize(),true),response:{sessionState:lastVerifiedSession.state,methodResponses:[['Email/query',{accountId:sourceUser.accountId,ids,position:0,total:total()??undefined,canCalculateChanges:false},'q'],['Email/get',{accountId:sourceUser.accountId,state:'cached',list:messages().slice(0,pageSize()),notFound:[]},'g']]}}},linkedCacheLimits());
    }
    const api=createLinkedAccountsApi(),root=primaryIdentity.storageAuthority,turn=++switchTurn;
    // Set before anything is awaited: the picker marks the destination on the
    // next frame. The target names the pick only; no destination data is involved.
    batch(()=>{setSwitchingMailboxTarget(linkId);setSwitchingMailboxName(label??(linkId===null?primaryIdentity!.username:null));setSwitchingMailbox(true);});
    try {
      // t120: a linked mailbox's identity is read together with `authorize`
      // unless a copy younger than 120 s is held. The server checks each of the
      // three requests on its own (the preload path already reads identity
      // without `authorize`); nothing is used or shown until `authorize` has
      // answered and the identity has been validated against it below.
      const early=linkId!==null&&!(readMailCachePolicy().enabled&&hasLinkedMailboxIdentity(root,linkId))?Promise.all([client.me({linkId}),client.session({linkId})]):null;
      early?.catch(()=>undefined);
      const selected=linkId===null?null:(await api.authorize(linkId)).context;
      if(!current())throw new DOMException('Mailbox changed','AbortError');
      if(selected&&selected.linkId!==linkId)throw new Error(t('linked-accounts-changed'));
      // t99: both endpoints of the target are read at once (each is ~0.35 s for
      // a linked mailbox); both are still verified below before anything shows.
      const warm=readMailCachePolicy().enabled?peekLinkedMailbox(root,linkId,selected?.accountId??primaryIdentity.accountId,selected?.storageAuthority??primaryIdentity.storageAuthority):undefined;
      const [user,discovery]=warm?[warm.user,warm.discovery]:await (early??Promise.all([client.me({linkId}),client.session({linkId})]));
      if(!current())throw new DOMException('Mailbox changed','AbortError');
      if(selected)validateLinkedAccountContext(selected,user,discovery);
      else if(user.accountId!==primaryIdentity.accountId||user.storageAuthority!==primaryIdentity.storageAuthority
        ||discovery.primaryAccounts[CAP_MAIL]!==user.accountId||!discovery.accounts[user.accountId])throw new Error(t('linked-accounts-changed'));
      markAccountVerified('switch');
      // t120: the destination is verified. Its kept folder tree, when one is held
      // for exactly this server, sign-in, link, account and authority, is shown
      // in the same flush as the change of mailbox, so the sidebar does not pass
      // through its loading state; the live folder list follows either way.
      let kept:SidebarSnapshot|undefined;
      if(sidebarCacheAllowed()&&user.storageAuthority){
        kept=peekSidebar({root,linkId,accountId:user.accountId,authority:user.storageAuthority});
        if(!kept&&warm){
          // A preloaded mailbox not opened in this page yet: its verified folder list (younger than 120 s).
          // It came from the server in this page and was checked when it was kept; it was never stored.
          try{kept=makeSidebarSnapshot(user.accountId,responseFor<MailboxGetResponse>(warm.folders,'c0').list,undefined,undefined,warm.at);}catch{kept=undefined;}
        }
      }
      let opening:Promise<void>|undefined;
      batch(()=>{
        suspendAccountPreferences();
        cancelLegacyReadTiming();
        for(const view of readerViews)view.closeMessage();
        setActiveReader(null);cancelMarkRead();clearUndoNotices();clearUndoHistory();beginListRequest();
        setMailboxes([]);setMessages([]);setSelectedMailboxId(null);setSelectionRaw(new Set<Id>());
        setOpenEmail(null);setSanitizedHtml(null);setDownloadUrl(null);setExactFromDomain(false);setSearch('');setSearchActive(false);
        setPageSource(null);setTotal(null);setLoadedStart(0);setExhausted(true);setListLoading(false);setLoadingMore(false);
        installLinkedMailbox(selected);setMe(user);setAccountId(user.accountId);
        activateAccountPreferences(user.accountId,user.storageAuthority);
        switchDestination={owner:preferenceAccount(),turn};
        rememberActiveMailbox(root,linkId);
        // Runs up to its first request inside this flush: with a kept tree that is
        // the tree, the restored selection and, when held, the folder's first page.
        opening=loadMailboxes(discovery,kept);
        // The destination is on screen: the switch is over for the picker and the
        // sidebar, while the live folder list and first page are still on their way.
        if(treeFrom==='snapshot-ram'){setSwitchingMailbox(false);setSwitchingMailboxName(null);setSwitchingMailboxTarget(undefined);}
      });
      await opening;
    }catch(error){
      // Access to the destination was refused, or it is gone: nothing kept for it stays.
      if(error instanceof ApiError&&[401,403,404].includes(error.status))dropSidebarMailbox(root,linkId);
      throw error;
    }finally{
      api.dispose();
      // With a kept tree the switch is over for the UI before its loads finish, and
      // the next one may have started: only the latest switch clears the marks.
      if(turn===switchTurn)batch(()=>{setSwitchingMailbox(false);setSwitchingMailboxName(null);setSwitchingMailboxTarget(undefined);});
    }
  }

  return {
    linkedMailboxId:()=>activeLinkedMailbox()?.linkId??null,
    switchingMailbox,
    switchingMailboxName,
    switchingMailboxTarget,
    firstPageEpoch,
    switchLinkedMailbox,
    preloadLinkedMailboxes,
    me,
    authChecked,
    mailboxes,
    folderTreeVerified,
    firstFolderSync,
    selectedMailboxId,
    eventsCounts,
    refreshEventsCounts,
    eventsUpcoming,
    setEventsUpcoming,
    messages,
    listLoading,
    openEmail,
    sanitizedHtml,
    readLoading,
    readTiming,
    accountId,
    sentMailboxId: () => roleOf(mailboxes(), 'sent'),
    draftsMailboxId: () => roleOf(mailboxes(), 'drafts'),
    downloadUrl,
    supportsFromDomainSearch,
    search,
    searchActive,
    searchMessages,
    searchMessageField,
    clearSearch,
    refreshCurrentMailbox,
    refreshMessageOrder,
    refreshFolders,
    clearFolderUnread,

    total,
    loadedRange,
    hasMore,
    loadingMore,
    loadMore,
    loadMoreFailed,

    listAttachments,
    listAttachmentsPage,
    listAttachmentSidebarCount,
    exportMessage,

    visibleMessages,
    focusedMessages,
    otherMessages,
    snoozedMessages,
    followUps,
    listMessages,
    inboxTab,
    setInboxTab,
    focusedInbox,
    setFocusedInbox,
    focusedInboxShown,

    applyTag,
    tagMessages,
    removeTag,
    pinMessage,
    snoozeMessage,
    unsnoozeMessage,
    setFollowUp,
    completeFollowUp,
    archiveMessage,
    smartArchiveMessage,
    trashMessage,
    registerTrashDeleteConfirmation,
    moveMessage,
    markSpam,
    markNotSpam,
    markRead,
    flagMessage,
    markReplyState,

    selectedIds,
    setSelection,
    resolveSelectionRange,
    captureMatchingMessages,
    selectAllMatchingMessages,
    applyMatchingMessageBatch,
    toggleSelection,
    selectAllInView,
    clearSelection,
    actionTargets,

    sweepPreview,
    executeSweep,
    blockedSenders: blocked,

    focusedSenders: focusedSenders.rows,
    senderFocus,
    alwaysMoveSender,
    removeSenderFocus,

    pendingUndo,
    undoNow,
    dismissUndo,

    init,
    login,
    logout,
    selectMailbox,
    clearMailCache:purgeOfflineCache,
    clearFolderCache:(mailboxId:Id)=>{void readCache.purge(folderCachePredicate(mailboxId,messages().filter(message=>message.mailboxIds[mailboxId]).map(message=>message.id)));},
    mailCacheStats:()=>readCache.stats(),
    prefetchMailbox,
    prefetchMessage,
    createReaderView,
    setActiveReader,
    openMessage,
    closeMessage,
    recipientHistory:factory=>sentHistory??=factory(client),
    sendMessage,
  };
}

/** Pick the HTML body value to sanitize, falling back to escaped text/preview. */
export function extractHtmlBody(email: Email): string {
  const parts = email.htmlBody ?? [];
  const values = email.bodyValues ?? {};
  for (const part of parts) {
    if (part.partId !== null) {
      const v = values[part.partId];
      if (v !== undefined) return v.value;
    }
  }
  const text = email.textBody
    ?.map((p) => (p.partId !== null ? (values[p.partId]?.value ?? '') : ''))
    .join('\n');
  const fallback = text && text.length > 0 ? text : (email.preview ?? '');
  return `<pre>${escapeHtml(fallback)}</pre>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
