// t120: what the folder sidebar last showed for a mailbox, kept so a repeat
// visit or a mailbox switch can show the tree before `Mailbox/get` answers.
//
// Display only. A snapshot is never the authority for anything: the live folder
// list always follows and replaces it in place (`reconcileBoxes`). This module
// holds the RAM tier (across the mailboxes of one sign-in) and the validation
// shared with the persistent tier (`offline/verifiedBootstrap.ts`). It decides
// nothing about policy or identity: the caller (`state/slices/mail.ts`) reads
// and writes only for an account it has verified and only while the cache
// policy allows it, and clears this module when the policy turns caching off.
import type {AccountUiPreferences} from '../api/accountPreferences.ts';
import type {PreferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import type {JmapRequest, JmapResponse, Mailbox} from '../api/jmap-types.ts';
import {offlineServerBase} from '../offline/cacheScope.ts';
import {onLinkedMailboxChange} from '../api/linkedMailboxSession.ts';

export interface SidebarSnapshot {
  v: 1;
  accountId: string;
  /** The `Mailbox/get` state the boxes were read at, when known. */
  mailboxState?: string;
  /** The folder list as received (names, parents, roles, counts, rights). */
  boxes: Mailbox[];
  /** The account's UI preferences document as last synced, when it was. */
  preferences?: AccountUiPreferences;
  at: number;
}

/** Which mailbox of which sign-in a RAM entry belongs to. */
export interface SidebarOwner {
  /** Storage authority of the sign-in account. */
  root: string;
  /** The linked mailbox, or null for the sign-in account itself. */
  linkId: string | null;
  accountId: string;
  /** Storage authority of the mailbox. */
  authority: string;
}

export const SIDEBAR_LIMITS = Object.freeze({
  entries: 17,
  entryBytes: 1024 * 1024,
  totalBytes: 8 * 1024 * 1024,
  idleMs: 24 * 60 * 60 * 1000,
  pagesPerMailbox: 8,
  pageBytesPerMailbox: 2 * 1024 * 1024,
  pageBytesTotal: 8 * 1024 * 1024,
});

const encoder = new TextEncoder();
const byteLength = (text: string): number => encoder.encode(text).length;
const ownerKey = (owner: SidebarOwner): string => JSON.stringify([offlineServerBase(), owner.root, owner.linkId, owner.accountId, owner.authority]);
const plainObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const count = (value: unknown): boolean => value === undefined || (Number.isSafeInteger(value) && (value as number) >= 0);
const text = (value: unknown): boolean => value === undefined || value === null || typeof value === 'string';

function validBox(value: unknown): value is Mailbox {
  if (!plainObject(value)) return false;
  // The id and the name are required; every other field, when present, must be of its type.
  return typeof value['id'] === 'string' && value['id'] !== '' && typeof value['name'] === 'string'
    && text(value['parentId']) && text(value['role'])
    && count(value['totalEmails']) && count(value['unreadEmails'])
    && (value['sortOrder'] === undefined || typeof value['sortOrder'] === 'number')
    && (value['myRights'] === undefined || plainObject(value['myRights']));
}

/**
 * The snapshot in `value` when every part of it is well formed and it belongs
 * to `accountId`; otherwise undefined. Nothing is repaired or partly accepted:
 * a wrong version, another account, a box without a string id, a duplicate id
 * or a value over the per-entry size all reject the whole snapshot.
 */
export function parseSidebarSnapshot(value: unknown, accountId: string, knownBytes?: number): SidebarSnapshot | undefined {
  if (!plainObject(value) || value['v'] !== 1 || typeof accountId !== 'string' || accountId === '' || value['accountId'] !== accountId) return undefined;
  const boxes = value['boxes'], at = value['at'], state = value['mailboxState'], preferences = value['preferences'];
  if (!Array.isArray(boxes) || typeof at !== 'number' || !Number.isFinite(at)) return undefined;
  if (state !== undefined && typeof state !== 'string') return undefined;
  if (preferences !== undefined && !plainObject(preferences)) return undefined;
  const seen = new Set<string>();
  for (const box of boxes) {
    if (!validBox(box) || seen.has(box.id)) return undefined;
    seen.add(box.id);
  }
  let bytes = knownBytes;
  if (bytes === undefined) {
    try { bytes = byteLength(JSON.stringify(value)); } catch { return undefined; }
  }
  if (bytes > SIDEBAR_LIMITS.entryBytes) return undefined;
  return {
    v: 1, accountId, boxes: boxes as Mailbox[], at,
    ...(state !== undefined ? {mailboxState: state} : {}),
    ...(preferences !== undefined ? {preferences: sidebarPreferences(preferences as AccountUiPreferences)} : {}),
  };
}

// The part of the account's UI preferences document a snapshot keeps: what the
// sidebar and the layout around it are drawn from. Everything else waits for
// this visit's answer, as it does while the document is loading, because a kept
// value there could act instead of only showing: analytics consent, what marks
// a message read, offline storage budgets, the keyboard preset, what a folder
// drag does, per-folder notification and reply choices.
const KEPT_PREFERENCES = [
  'direction', 'workspaceLayout', 'folderSidebarMode', 'folderSidebarWidth', 'messageListWidth', 'messageListHeight', 'readingPane',
  'messageListCollapsed', 'readerCollapsed', 'workspaceSplitRatio', 'folderPinned', 'folderOrder', 'userFoldersCollapsed', 'folderHidden',
  'folderIcons', 'tags', 'folderLabels', 'folderSort', 'folderCollapsed', 'folderParent', 'folderStarred', 'folderGrabHandles',
  'folderOrderLocked', 'folderPositionLocks',
] as const satisfies readonly (keyof AccountUiPreferences)[];
const KEPT_FOLDER_PROPS = ['view', 'hideWhenEmpty', 'counters', 'badgeColour', 'folderColour', 'compactBadge', 'sort', 'threading', 'previewLines'] as const;

/** `document` reduced to the keys a snapshot may keep and show before the preferences request answers. */
export function sidebarPreferences(document: AccountUiPreferences): AccountUiPreferences {
  const source = document as Record<string, unknown>, out: Record<string, unknown> = {};
  for (const key of KEPT_PREFERENCES) if (source[key] !== undefined) out[key] = source[key];
  const props = document.folderProps;
  if (plainObject(props)) {
    const kept: Record<string, Record<string, unknown>> = {};
    for (const [id, value] of Object.entries(props)) {
      if (!plainObject(value)) continue;
      const row: Record<string, unknown> = {};
      for (const key of KEPT_FOLDER_PROPS) if (value[key] !== undefined) row[key] = value[key];
      if (Object.keys(row).length > 0) kept[id] = row;
    }
    if (Object.keys(kept).length > 0) out['folderProps'] = kept;
  }
  return out as AccountUiPreferences;
}

/** Build a snapshot value from what the sidebar shows now. */
export function makeSidebarSnapshot(accountId: string, boxes: readonly Mailbox[], mailboxState: string | undefined, preferences: AccountUiPreferences | undefined, at: number): SidebarSnapshot {
  return {v: 1, accountId, boxes: [...boxes], at, ...(mailboxState !== undefined ? {mailboxState} : {}), ...(preferences !== undefined ? {preferences: sidebarPreferences(preferences)} : {})};
}

// ── Preferences port ────────────────────────────────────────────────────────
// `api/accountPreferences.ts` owns the document; the mail slice owns the
// snapshot that keeps a copy of it. They meet here so neither imports the
// other: the sync reports each synced document and offers to display a kept
// one, and the slice listens and asks. With no sync started (or the module
// replaced in a test) nothing is reported and nothing is displayed.
type KeptDisplay = (owner: PreferenceAccount, document: AccountUiPreferences) => boolean;
type SyncedListener = (owner: PreferenceAccount, document: AccountUiPreferences) => void;
let keptDisplay: KeptDisplay | undefined;
const syncedListeners = new Set<SyncedListener>();
/** The running preferences sync registers how a kept document is displayed (undefined when it stops). */
export function providePreferencesDisplay(display: KeptDisplay | undefined): void { keptDisplay = display; }
/** Display the kept document for `owner` until its preferences request answers. False when refused or no sync runs. */
export function displayKeptPreferences(owner: PreferenceAccount, document: AccountUiPreferences): boolean {
  try { return keptDisplay?.(owner, document) ?? false; } catch { return false; }
}
/** The preferences sync reports the document the server just confirmed for `owner`. */
export function reportSyncedPreferences(owner: PreferenceAccount, document: AccountUiPreferences): void {
  for (const listener of [...syncedListeners]) { try { listener(owner, document); } catch { /* a listener's failure stays its own */ } }
}
export function onSyncedPreferences(listener: SyncedListener): () => void {
  syncedListeners.add(listener);
  return () => { syncedListeners.delete(listener); };
}

// ── RAM tier ────────────────────────────────────────────────────────────────
// Entries are held as JSON text: the byte size is exact, a reader always gets
// its own copy, and nothing the app later does to a box can reach the entry.
interface Row { text: string; bytes: number; touched: number }
const rows = new Map<string, Row>();
let total = 0;

function removeRow(key: string): void {
  const row = rows.get(key);
  if (row) { total -= row.bytes; rows.delete(key); }
}

/**
 * Keep `snapshot` for `owner`. Returns whether it was stored: a snapshot for
 * another account, an invalid one, or one over the per-entry size is not, and
 * any earlier entry for the owner is removed in that case.
 */
export function rememberSidebar(owner: SidebarOwner, snapshot: SidebarSnapshot, now: number = Date.now()): boolean {
  const key = ownerKey(owner);
  removeRow(key);
  if (snapshot.accountId !== owner.accountId) return false;
  let text: string;
  try { text = JSON.stringify(snapshot); } catch { return false; }
  const bytes = byteLength(text);
  if (bytes > SIDEBAR_LIMITS.entryBytes) return false;
  if (!parseSidebarSnapshot(snapshot, owner.accountId, bytes)) return false;
  rows.set(key, {text, bytes, touched: now});
  total += bytes;
  while (rows.size > SIDEBAR_LIMITS.entries || total > SIDEBAR_LIMITS.totalBytes) {
    const first = rows.keys().next().value;
    if (first === undefined) break;
    removeRow(first);
  }
  return rows.has(key);
}

/**
 * The snapshot kept for exactly this owner (server, sign-in authority, link,
 * account id and mailbox authority all equal), or undefined. An entry not read
 * or written for 24 hours, or one that no longer validates, is removed.
 */
export function peekSidebar(owner: SidebarOwner, now: number = Date.now()): SidebarSnapshot | undefined {
  const key = ownerKey(owner), row = rows.get(key);
  if (!row) return undefined;
  if (now - row.touched > SIDEBAR_LIMITS.idleMs) { removeRow(key); return undefined; }
  let value: SidebarSnapshot | undefined;
  try { value = parseSidebarSnapshot(JSON.parse(row.text), owner.accountId, row.bytes); } catch { value = undefined; }
  if (!value) { removeRow(key); return undefined; }
  row.touched = now;
  rows.delete(key);
  rows.set(key, row);
  return value;
}

/** Forget one mailbox (its access was refused, or it is gone): tree and pages. */
export function dropSidebar(owner: SidebarOwner): void {
  const key = ownerKey(owner);
  removeRow(key);
  removePages(key);
}

/** Forget one mailbox of a sign-in whatever account it resolved to (its access was refused before it could be identified). */
export function dropSidebarMailbox(root: string, linkId: string | null): void {
  const prefix = JSON.stringify([offlineServerBase(), root, linkId]).slice(0, -1) + ',';
  for (const key of [...rows.keys()]) if (key.startsWith(prefix)) removeRow(key);
  for (const key of [...pages.keys()]) if (key.startsWith(prefix)) removePages(key);
}

/** Forget everything (sign-in, sign-out, caching turned off). */
export function clearSidebarSnapshots(): void {
  rows.clear();
  total = 0;
  pages.clear();
  pageTotal = 0;
}

export function sidebarSnapshotStats(): {entries: number; bytes: number; pageMailboxes: number; pages: number; pageBytes: number} {
  let count = 0;
  for (const set of pages.values()) count += set.rows.size;
  return {entries: rows.size, bytes: total, pageMailboxes: pages.size, pages: count, pageBytes: pageTotal};
}

// ── First pages per mailbox ─────────────────────────────────────────────────
// The read cache's RAM tier belongs to one owner and is emptied when the owner
// changes, so it cannot serve a switch back. These are the first pages of the
// folders last opened in each mailbox, shown on return and then refreshed like
// any cached page.
interface PageRow { text: string; bytes: number }
interface PageSet { rows: Map<string, PageRow>; bytes: number; touched: number }
const pages = new Map<string, PageSet>();
let pageTotal = 0;

function removePages(key: string): void {
  const set = pages.get(key);
  if (set) { pageTotal -= set.bytes; pages.delete(key); }
}
function removePage(set: PageSet, request: string): void {
  const row = set.rows.get(request);
  if (row) { set.bytes -= row.bytes; pageTotal -= row.bytes; set.rows.delete(request); }
}

/** Keep the first page answered for `request` in this mailbox. */
export function rememberFirstPage(owner: SidebarOwner, request: JmapRequest, response: JmapResponse, now: number = Date.now()): boolean {
  const key = ownerKey(owner);
  let id: string, text: string;
  try { id = JSON.stringify(request); text = JSON.stringify(response); } catch { return false; }
  const bytes = byteLength(text);
  let set = pages.get(key);
  if (set) removePage(set, id);
  if (bytes > SIDEBAR_LIMITS.pageBytesPerMailbox) { if (set && set.rows.size === 0) removePages(key); return false; }
  if (!set) { set = {rows: new Map(), bytes: 0, touched: now}; }
  pages.delete(key);
  pages.set(key, set);
  set.touched = now;
  set.rows.set(id, {text, bytes});
  set.bytes += bytes;
  pageTotal += bytes;
  while (set.rows.size > SIDEBAR_LIMITS.pagesPerMailbox || set.bytes > SIDEBAR_LIMITS.pageBytesPerMailbox) {
    const first = set.rows.keys().next().value;
    if (first === undefined) break;
    removePage(set, first);
  }
  while (pages.size > SIDEBAR_LIMITS.entries || pageTotal > SIDEBAR_LIMITS.pageBytesTotal) {
    const first = pages.keys().next().value;
    if (first === undefined) break;
    removePages(first);
  }
  return pages.get(key)?.rows.has(id) === true;
}

/** The kept first page for exactly this owner and request, as a fresh copy. */
export function peekFirstPage(owner: SidebarOwner, request: JmapRequest, now: number = Date.now()): JmapResponse | undefined {
  const key = ownerKey(owner), set = pages.get(key);
  if (!set) return undefined;
  if (now - set.touched > SIDEBAR_LIMITS.idleMs) { removePages(key); return undefined; }
  let id: string;
  try { id = JSON.stringify(request); } catch { return undefined; }
  const row = set.rows.get(id);
  if (!row) return undefined;
  set.touched = now;
  set.rows.delete(id);
  set.rows.set(id, row);
  pages.delete(key);
  pages.set(key, set);
  try { return JSON.parse(row.text) as JmapResponse; } catch { removePage(set, id); return undefined; }
}

/** Forget one folder's kept pages in a mailbox (`match` sees each request's JSON). */
export function dropFirstPages(owner: SidebarOwner, match: (request: string) => boolean): void {
  const key = ownerKey(owner), set = pages.get(key);
  if (!set) return;
  for (const id of [...set.rows.keys()]) if (match(id)) removePage(set, id);
  if (set.rows.size === 0) removePages(key);
}

// Sign-in and sign-out install "no linked mailbox" over "no linked mailbox";
// a switch always has one of the two set. Same rule as `linkedMailboxCache`.
onLinkedMailboxChange((change) => { if (!change.context && !change.previous) clearSidebarSnapshots(); });

// ── In-place reconcile ──────────────────────────────────────────────────────
function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}
function sameBox(a: Mailbox, b: Mailbox): boolean {
  const left = a as unknown as Record<string, unknown>, right = b as unknown as Record<string, unknown>;
  const keys = Object.keys(left).filter((key) => left[key] !== undefined);
  let other = 0;
  for (const key of Object.keys(right)) if (right[key] !== undefined) other++;
  if (keys.length !== other) return false;
  for (const key of keys) if (!sameValue(left[key], right[key])) return false;
  return true;
}

/**
 * `next` (the live list, already in display order) with every box that equals
 * the one shown before replaced by that earlier object, so whatever is keyed on
 * the object does not run again. Returns `previous` itself when the two lists
 * are equal box for box and in the same order.
 */
export function reconcileBoxes(previous: readonly Mailbox[], next: readonly Mailbox[]): Mailbox[] {
  if (previous.length === 0) return next as Mailbox[];
  const before = new Map<string, Mailbox>();
  for (const box of previous) before.set(box.id, box);
  let same = previous.length === next.length;
  const out = next.map((box, index) => {
    const old = before.get(box.id);
    const kept = old !== undefined && (old === box || sameBox(old, box)) ? old : box;
    if (same && previous[index] !== kept) same = false;
    return kept;
  });
  return same ? previous as Mailbox[] : out;
}
