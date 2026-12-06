import {afterEach, describe, expect, it} from 'vitest';
import type {JmapRequest, JmapResponse, Mailbox} from '../api/jmap-types.ts';
import {installLinkedMailbox} from '../api/linkedMailboxSession.ts';
import {folderCachePredicate} from './folderCache.ts';
import {
  SIDEBAR_LIMITS, clearSidebarSnapshots, dropFirstPages, dropSidebar, makeSidebarSnapshot, parseSidebarSnapshot, peekFirstPage, peekSidebar,
  displayKeptPreferences, dropSidebarMailbox, onSyncedPreferences, providePreferencesDisplay, reconcileBoxes, rememberFirstPage, rememberSidebar,
  reportSyncedPreferences, sidebarPreferences, sidebarSnapshotStats, type SidebarOwner, type SidebarSnapshot,
} from './sidebarSnapshot.ts';
import type {AccountUiPreferences} from '../api/accountPreferences.ts';

const owner: SidebarOwner = {root: 'root-authority-0001', linkId: null, accountId: 'acct', authority: 'root-authority-0001'};
const box = (id: string, extra: Partial<Mailbox> = {}): Mailbox => ({id, name: `Folder ${id}`, parentId: null, role: null, sortOrder: 0, totalEmails: 3, unreadEmails: 1, ...extra});
const snap = (boxes: Mailbox[] = [box('inbox', {role: 'inbox'}), box('b')], extra: Partial<SidebarSnapshot> = {}): SidebarSnapshot =>
  ({...makeSidebarSnapshot('acct', boxes, 'state-1', {folderPinned: ['b']}, 1000), ...extra});
/** A tree shaped like the measurement fixture: 4 levels, rights on every box. */
function tree(n: number): Mailbox[] {
  return Array.from({length: n}, (_, i) => box(`mb-${String(i).padStart(5, '0')}`, {
    name: `Project folder ${i} — quarterly reports`, parentId: i % 4 === 0 ? null : `mb-${String(i - 1).padStart(5, '0')}`, sortOrder: i,
    totalEmails: 1000 + i, unreadEmails: i % 7, isSubscribed: true,
    myRights: {mayReadItems: true, mayAddItems: true, mayRemoveItems: true, maySetSeen: true, maySetKeywords: true, mayCreateChild: true, mayRename: true, mayDelete: true, maySubmit: true},
  }));
}
const request = (mailboxId: string): JmapRequest => ({using: [], methodCalls: [['Email/query', {accountId: 'acct', filter: {inMailbox: mailboxId}}, 'q']]});
const response = (label: string): JmapResponse => ({sessionState: label, methodResponses: [['Email/query', {accountId: 'acct', ids: []}, 'q']]});

afterEach(() => clearSidebarSnapshots());

describe('validation', () => {
  it('accepts a well formed snapshot for the same account', () => {
    const value = JSON.parse(JSON.stringify(snap())) as unknown;
    expect(parseSidebarSnapshot(value, 'acct')).toEqual(snap());
  });
  it.each([
    ['another account', (s: Record<string, unknown>) => { s['accountId'] = 'other'; }],
    ['a wrong version', (s: Record<string, unknown>) => { s['v'] = 2; }],
    ['a missing version', (s: Record<string, unknown>) => { delete s['v']; }],
    ['boxes that are not an array', (s: Record<string, unknown>) => { s['boxes'] = {0: box('a')}; }],
    ['a box without an id', (s: Record<string, unknown>) => { (s['boxes'] as Record<string, unknown>[])[1]!['id'] = undefined; }],
    ['a box with a numeric id', (s: Record<string, unknown>) => { (s['boxes'] as Record<string, unknown>[])[1]!['id'] = 7; }],
    ['a box with an empty id', (s: Record<string, unknown>) => { (s['boxes'] as Record<string, unknown>[])[1]!['id'] = ''; }],
    ['a null box', (s: Record<string, unknown>) => { (s['boxes'] as unknown[])[1] = null; }],
    ['a duplicate id', (s: Record<string, unknown>) => { (s['boxes'] as Record<string, unknown>[])[1]!['id'] = 'inbox'; }],
    ['a name that is not text', (s: Record<string, unknown>) => { (s['boxes'] as Record<string, unknown>[])[0]!['name'] = {html: '<b>'}; }],
    ['a negative count', (s: Record<string, unknown>) => { (s['boxes'] as Record<string, unknown>[])[0]!['unreadEmails'] = -1; }],
    ['a count that is text', (s: Record<string, unknown>) => { (s['boxes'] as Record<string, unknown>[])[0]!['totalEmails'] = '3'; }],
    ['a parent that is a number', (s: Record<string, unknown>) => { (s['boxes'] as Record<string, unknown>[])[0]!['parentId'] = 3; }],
    ['preferences that are an array', (s: Record<string, unknown>) => { s['preferences'] = ['x']; }],
    ['a state that is not text', (s: Record<string, unknown>) => { s['mailboxState'] = 5; }],
    ['a time that is not a number', (s: Record<string, unknown>) => { s['at'] = 'now'; }],
  ])('rejects %s whole', (_name, damage) => {
    const value = JSON.parse(JSON.stringify(snap())) as Record<string, unknown>;
    damage(value);
    expect(parseSidebarSnapshot(value, 'acct')).toBeUndefined();
  });
  it.each([null, undefined, 'text', 4, [], [snap()]])('rejects the non-object %j', (value) => {
    expect(parseSidebarSnapshot(value, 'acct')).toBeUndefined();
  });
  it('rejects a snapshot over the per-entry size and one read for an empty account id', () => {
    expect(parseSidebarSnapshot(snap([box('inbox', {name: 'x'.repeat(SIDEBAR_LIMITS.entryBytes)})]), 'acct')).toBeUndefined();
    expect(parseSidebarSnapshot({...snap(), accountId: ''}, '')).toBeUndefined();
  });
});

describe('kept preferences', () => {
  const full: AccountUiPreferences = {
    analyticsConsent: true, analyticsTagConsent: 'provider:abc', keyboardPreset: 'gmail', markRead: 'on-open', markReadDelayMs: 0,
    offlineBudgetMb: 500, offlineRetentionDays: 30, eviction: 'lru', folderNestMode: 'server', pinnedAttachments: [{emailId: 'e', blobId: 'b'}],
    folderSidebarMode: 'compact', folderSidebarWidth: 280, folderPinned: ['a'], folderCollapsed: ['b'], folderSort: {_top: {by: 'name', dir: 'asc'}},
    folderIcons: {a: 'star'}, folderHidden: ['c'], userFoldersCollapsed: true, readingPane: 'bottom',
    folderProps: {a: {hideWhenEmpty: true, folderColour: '#112233', notes: 'private note', notifications: 'off', markMovedRead: true, replyIdentity: 'id-1', markReadDelayMs: 5}, b: {notes: 'only a note'}},
  };
  it('keeps what the sidebar and layout are drawn from and nothing that could act', () => {
    expect(sidebarPreferences(full)).toEqual({
      folderSidebarMode: 'compact', folderSidebarWidth: 280, folderPinned: ['a'], folderCollapsed: ['b'], folderSort: {_top: {by: 'name', dir: 'asc'}},
      folderIcons: {a: 'star'}, folderHidden: ['c'], userFoldersCollapsed: true, readingPane: 'bottom',
      folderProps: {a: {hideWhenEmpty: true, folderColour: '#112233'}},
    });
  });
  it('applies the same reduction when a snapshot is built, stored and read back', () => {
    const built = makeSidebarSnapshot('acct', [box('inbox')], undefined, full, 5);
    expect(built.preferences).toEqual(sidebarPreferences(full));
    // A stored value written by other code, or changed in storage, is reduced again when read.
    const read = parseSidebarSnapshot({v: 1, accountId: 'acct', boxes: [box('inbox')], at: 5, preferences: full}, 'acct');
    expect(read?.preferences).toEqual(sidebarPreferences(full));
    for (const key of ['analyticsConsent', 'analyticsTagConsent', 'keyboardPreset', 'markRead', 'markReadDelayMs', 'offlineBudgetMb', 'eviction', 'folderNestMode', 'pinnedAttachments']) {
      expect(read?.preferences).not.toHaveProperty(key);
    }
  });
});

describe('RAM tier', () => {
  it('returns the snapshot only for the exact server, sign-in, link, account and authority', () => {
    expect(rememberSidebar(owner, snap())).toBe(true);
    expect(peekSidebar(owner)).toEqual(snap());
    for (const other of [{...owner, root: 'root-authority-0002'}, {...owner, linkId: 'link'}, {...owner, accountId: 'other'}, {...owner, authority: 'root-authority-0002'}]) {
      expect(peekSidebar(other)).toBeUndefined();
    }
  });
  it('does not store a snapshot that names another account, and forgets the earlier one', () => {
    rememberSidebar(owner, snap());
    expect(rememberSidebar(owner, snap(undefined, {accountId: 'other'}))).toBe(false);
    expect(peekSidebar(owner)).toBeUndefined();
  });
  it('hands out a copy: changing what was read or written does not change the entry', () => {
    const written = snap();
    rememberSidebar(owner, written);
    written.boxes[0]!.name = 'changed after write';
    const read = peekSidebar(owner)!;
    expect(read.boxes[0]!.name).toBe('Folder inbox');
    read.boxes[0]!.name = 'changed after read';
    expect(peekSidebar(owner)!.boxes[0]!.name).toBe('Folder inbox');
  });
  it('does not store an entry over 1 MiB and removes the earlier entry for that owner', () => {
    rememberSidebar(owner, snap());
    expect(rememberSidebar(owner, snap([box('inbox', {name: 'x'.repeat(SIDEBAR_LIMITS.entryBytes)})]))).toBe(false);
    expect(peekSidebar(owner)).toBeUndefined();
    expect(sidebarSnapshotStats()).toMatchObject({entries: 0, bytes: 0});
  });
  it('stores a 2,000-folder tree and reports its size', () => {
    const boxes = tree(2000);
    expect(rememberSidebar(owner, snap(boxes))).toBe(true);
    const bytes = sidebarSnapshotStats().bytes;
    // Measured 2026-12-06 with this shape: 720,888 bytes (about 360 per folder; 179,638 at 500).
    expect(bytes).toBeGreaterThan(400_000);
    expect(bytes).toBeLessThan(SIDEBAR_LIMITS.entryBytes);
    expect(peekSidebar(owner)!.boxes).toHaveLength(2000);
  });
  it('keeps at most 17 entries, dropping the least recently used', () => {
    const at = (i: number): SidebarOwner => ({...owner, linkId: `link-${i}`});
    for (let i = 0; i < 17; i++) rememberSidebar(at(i), snap());
    expect(peekSidebar(at(0))).toBeDefined(); // touched: now the most recent
    rememberSidebar(at(17), snap());
    expect(sidebarSnapshotStats().entries).toBe(17);
    expect(peekSidebar(at(1))).toBeUndefined();
    expect(peekSidebar(at(0))).toBeDefined();
    expect(peekSidebar(at(17))).toBeDefined();
  });
  it('keeps at most 8 MiB in total', () => {
    const big = snap([box('inbox', {name: 'x'.repeat(900 * 1024)})]);
    for (let i = 0; i < 12; i++) expect(rememberSidebar({...owner, linkId: `link-${i}`}, big)).toBe(true);
    const stats = sidebarSnapshotStats();
    expect(stats.bytes).toBeLessThanOrEqual(SIDEBAR_LIMITS.totalBytes);
    expect(stats.entries).toBe(9);
    expect(peekSidebar({...owner, linkId: 'link-0'})).toBeUndefined();
    expect(peekSidebar({...owner, linkId: 'link-11'})).toBeDefined();
  });
  it('drops an entry not touched for 24 hours, and keeps one that was', () => {
    rememberSidebar(owner, snap(), 0);
    expect(peekSidebar(owner, SIDEBAR_LIMITS.idleMs)).toBeDefined();
    expect(peekSidebar(owner, 2 * SIDEBAR_LIMITS.idleMs)).toBeDefined();
    expect(peekSidebar(owner, 3 * SIDEBAR_LIMITS.idleMs + 1)).toBeUndefined();
    expect(sidebarSnapshotStats().entries).toBe(0);
  });
  it('forgets one mailbox on request and everything on sign-in or sign-out', () => {
    const linked: SidebarOwner = {...owner, linkId: 'link', accountId: 'child', authority: 'child-authority-0001'};
    rememberSidebar(owner, snap());
    rememberSidebar(linked, snap(undefined, {accountId: 'child'}));
    rememberFirstPage(owner, request('inbox'), response('a'));
    rememberFirstPage(linked, request('inbox'), response('b'));
    dropSidebar(linked);
    expect(peekSidebar(linked)).toBeUndefined();
    expect(peekFirstPage(linked, request('inbox'))).toBeUndefined();
    expect(peekSidebar(owner)).toBeDefined();
    expect(peekFirstPage(owner, request('inbox'))).toBeDefined();
    // A switch keeps the entries: one side of the change is a linked mailbox.
    installLinkedMailbox({linkId: 'link', accountId: 'child', storageAuthority: 'child-authority-0001'});
    expect(peekSidebar(owner)).toBeDefined();
    installLinkedMailbox(null);
    expect(peekSidebar(owner)).toBeDefined();
    // Sign-in and sign-out install "none" over "none".
    installLinkedMailbox(null);
    expect(peekSidebar(owner)).toBeUndefined();
    expect(peekFirstPage(owner, request('inbox'))).toBeUndefined();
    expect(sidebarSnapshotStats()).toEqual({entries: 0, bytes: 0, pageMailboxes: 0, pages: 0, pageBytes: 0});
  });
});

describe('drop by link', () => {
  it('forgets every account kept under one sign-in and link, and nothing else', () => {
    const first: SidebarOwner = {...owner, linkId: 'link', accountId: 'child', authority: 'child-authority-0001'};
    const second: SidebarOwner = {...owner, linkId: 'link', accountId: 'child-2', authority: 'child-authority-0002'};
    const similar: SidebarOwner = {...owner, linkId: 'link-2', accountId: 'child', authority: 'child-authority-0001'};
    rememberSidebar(owner, snap());
    rememberSidebar(first, snap(undefined, {accountId: 'child'}));
    rememberSidebar(second, snap(undefined, {accountId: 'child-2'}));
    rememberSidebar(similar, snap(undefined, {accountId: 'child'}));
    rememberFirstPage(first, request('inbox'), response('a'));
    rememberFirstPage(similar, request('inbox'), response('b'));
    dropSidebarMailbox(owner.root, 'link');
    expect(peekSidebar(first)).toBeUndefined();
    expect(peekSidebar(second)).toBeUndefined();
    expect(peekFirstPage(first, request('inbox'))).toBeUndefined();
    expect(peekSidebar(similar)).toBeDefined();
    expect(peekFirstPage(similar, request('inbox'))).toBeDefined();
    expect(peekSidebar(owner)).toBeDefined();
    dropSidebarMailbox(owner.root, null);
    expect(peekSidebar(owner)).toBeUndefined();
    expect(peekSidebar(similar)).toBeDefined();
  });
});

describe('preferences port', () => {
  const account = {id: 'acct', generation: 1, storageAuthority: 'root-authority-0001'};
  afterEach(() => providePreferencesDisplay(undefined));
  it('displays nothing when no sync is running, and passes the call through when one is', () => {
    expect(displayKeptPreferences(account, {folderPinned: ['a']})).toBe(false);
    const calls: unknown[] = [];
    providePreferencesDisplay((who, document) => { calls.push([who, document]); return who.id === 'acct'; });
    expect(displayKeptPreferences(account, {folderPinned: ['a']})).toBe(true);
    expect(displayKeptPreferences({...account, id: 'other'}, {})).toBe(false);
    expect(calls).toHaveLength(2);
    providePreferencesDisplay(() => { throw new Error('gone'); });
    expect(displayKeptPreferences(account, {})).toBe(false);
  });
  it('tells listeners each synced document until they unsubscribe', () => {
    const seen: unknown[] = [];
    const stop = onSyncedPreferences((who, document) => { seen.push([who.id, document]); });
    const failing = onSyncedPreferences(() => { throw new Error('listener'); });
    reportSyncedPreferences(account, {folderPinned: ['a']});
    stop();
    reportSyncedPreferences(account, {folderPinned: ['b']});
    failing();
    expect(seen).toEqual([['acct', {folderPinned: ['a']}]]);
  });
});

describe('first pages', () => {
  it('returns a page only for the exact owner and request, as a copy', () => {
    rememberFirstPage(owner, request('inbox'), response('one'));
    expect(peekFirstPage(owner, request('inbox'))).toEqual(response('one'));
    expect(peekFirstPage(owner, request('other'))).toBeUndefined();
    expect(peekFirstPage({...owner, accountId: 'other'}, request('inbox'))).toBeUndefined();
    expect(peekFirstPage({...owner, linkId: 'link'}, request('inbox'))).toBeUndefined();
    const read = peekFirstPage(owner, request('inbox'))!;
    read.sessionState = 'changed';
    expect(peekFirstPage(owner, request('inbox'))!.sessionState).toBe('one');
  });
  it('keeps the 8 most recently used folders of a mailbox', () => {
    for (let i = 0; i < 8; i++) rememberFirstPage(owner, request(`f${i}`), response(`r${i}`));
    expect(peekFirstPage(owner, request('f0'))).toBeDefined();
    rememberFirstPage(owner, request('f8'), response('r8'));
    expect(sidebarSnapshotStats().pages).toBe(8);
    expect(peekFirstPage(owner, request('f1'))).toBeUndefined();
    expect(peekFirstPage(owner, request('f0'))).toBeDefined();
  });
  it('keeps at most 2 MiB per mailbox and does not store a single page over it', () => {
    const heavy = (label: string): JmapResponse => ({sessionState: label + 'x'.repeat(900 * 1024), methodResponses: []});
    for (let i = 0; i < 3; i++) rememberFirstPage(owner, request(`f${i}`), heavy(`r${i}`));
    expect(sidebarSnapshotStats().pageBytes).toBeLessThanOrEqual(SIDEBAR_LIMITS.pageBytesPerMailbox);
    expect(peekFirstPage(owner, request('f0'))).toBeUndefined();
    expect(peekFirstPage(owner, request('f2'))).toBeDefined();
    expect(rememberFirstPage(owner, request('f2'), {sessionState: 'x'.repeat(SIDEBAR_LIMITS.pageBytesPerMailbox + 1), methodResponses: []})).toBe(false);
    expect(peekFirstPage(owner, request('f2'))).toBeUndefined();
  });
  it('keeps at most 8 MiB of pages across mailboxes, dropping the least recently used mailbox', () => {
    const heavy: JmapResponse = {sessionState: 'x'.repeat(1900 * 1024), methodResponses: []};
    for (let i = 0; i < 6; i++) rememberFirstPage({...owner, linkId: `link-${i}`}, request('inbox'), heavy);
    const stats = sidebarSnapshotStats();
    expect(stats.pageBytes).toBeLessThanOrEqual(SIDEBAR_LIMITS.pageBytesTotal);
    expect(stats.pageMailboxes).toBe(4);
    expect(peekFirstPage({...owner, linkId: 'link-0'}, request('inbox'))).toBeUndefined();
    expect(peekFirstPage({...owner, linkId: 'link-5'}, request('inbox'))).toBeDefined();
  });
  it('drops the pages of a mailbox not touched for 24 hours', () => {
    rememberFirstPage(owner, request('inbox'), response('one'), 0);
    expect(peekFirstPage(owner, request('inbox'), SIDEBAR_LIMITS.idleMs + 1)).toBeUndefined();
    expect(sidebarSnapshotStats().pages).toBe(0);
  });
  it('drops one folder with the read cache folder predicate and leaves the others', () => {
    rememberFirstPage(owner, request('inbox'), response('a'));
    rememberFirstPage(owner, request('sidebar'), response('b'));
    const predicate = folderCachePredicate('sidebar', []);
    dropFirstPages(owner, (text) => predicate(text, 'mailbox'));
    expect(peekFirstPage(owner, request('sidebar'))).toBeUndefined();
    expect(peekFirstPage(owner, request('inbox'))).toBeDefined();
  });
});

describe('reconcileBoxes', () => {
  it('returns the previous array itself when the live list is equal', () => {
    const previous = tree(50);
    const live = JSON.parse(JSON.stringify(previous)) as Mailbox[];
    expect(reconcileBoxes(previous, live)).toBe(previous);
  });
  it('treats a different key order and an absent optional field as equal', () => {
    const previous = [box('a', {myRights: {mayReadItems: true, mayRename: false}})];
    const live = [{unreadEmails: 1, totalEmails: 3, sortOrder: 0, role: null, parentId: null, name: 'Folder a', id: 'a', myRights: {mayReadItems: true, mayRename: false}, mailwomanPath: undefined} as unknown as Mailbox];
    expect(reconcileBoxes(previous, live)).toBe(previous);
  });
  it('keeps every unchanged box object and replaces only the changed one', () => {
    const previous = tree(20);
    const live = JSON.parse(JSON.stringify(previous)) as Mailbox[];
    live[7] = {...live[7]!, unreadEmails: 99};
    const out = reconcileBoxes(previous, live);
    expect(out).not.toBe(previous);
    expect(out).toHaveLength(20);
    out.forEach((value, index) => { if (index === 7) expect(value).toBe(live[7]); else expect(value).toBe(previous[index]); });
  });
  it.each([
    ['name', {name: 'Renamed'}], ['parent', {parentId: 'mb-00000'}], ['role', {role: 'archive'}], ['total', {totalEmails: 4}],
    ['rights', {myRights: {mayReadItems: true, mayRename: false}}], ['upstream name', {mailwomanUpstreamName: 'INBOX.x'}], ['sort order', {sortOrder: 9}],
  ] as [string, Partial<Mailbox>][])('replaces a box whose %s changed', (_name, change) => {
    const previous = [box('mb-00000'), box('a', {myRights: {mayReadItems: true, mayRename: true}})];
    const live = [previous[0]!, {...previous[1]!, ...change}];
    const out = reconcileBoxes(previous, live);
    expect(out[0]).toBe(previous[0]);
    expect(out[1]).toBe(live[1]);
  });
  it('drops a box the live list no longer has and adds a new one, in live order', () => {
    const previous = [box('a'), box('b'), box('c')];
    const live = [box('c'), box('d'), box('a')];
    const out = reconcileBoxes(previous, live);
    expect(out.map((value) => value.id)).toEqual(['c', 'd', 'a']);
    expect(out[0]).toBe(previous[2]);
    expect(out[1]).toBe(live[1]);
    expect(out[2]).toBe(previous[0]);
  });
  it('returns a new array when only the order changed, and the live list when nothing was shown', () => {
    const previous = [box('a'), box('b')];
    const out = reconcileBoxes(previous, [previous[1]!, previous[0]!]);
    expect(out).not.toBe(previous);
    expect(out).toEqual([previous[1], previous[0]]);
    const live = [box('x')];
    expect(reconcileBoxes([], live)).toBe(live);
  });
});

describe('read cache keys', () => {
  it('a folder whose id is "sidebar" does not match another folder by accident', () => {
    // The persistent tier is not a read-cache entry (it is the verified-bootstrap
    // record), so no read-cache key carries the word; this holds the rule in place.
    const predicate = folderCachePredicate('sidebar', []);
    expect(predicate(JSON.stringify(request('sidebar')), 'mailbox')).toBe(true);
    expect(predicate(JSON.stringify(request('inbox')), 'mailbox')).toBe(false);
    expect(predicate(JSON.stringify(request('sidebar-2')), 'mailbox')).toBe(false);
  });
});
