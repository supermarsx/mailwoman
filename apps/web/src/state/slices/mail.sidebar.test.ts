// t120: the folder tree and first page shown from what was kept, and the rules
// that admit it. Requests are recorded by the stub client and the stubbed
// linked-accounts API, by name, in the order they were issued; nothing here
// asks the code under test what it did.
import {createEffect, createRoot} from 'solid-js';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createMailSlice, type MailSlice} from './mail.ts';
import type {Client, Me} from '../../api/client.ts';
import {ApiError} from '../../api/client.ts';
import {CAP_MAIL, type JmapRequest, type JmapResponse, type JmapSession, type Mailbox} from '../../api/jmap-types.ts';
import {activeLinkedMailbox, installLinkedMailbox, setPrimaryMailboxAuthority} from '../../api/linkedMailboxSession.ts';
import {preferenceAccount, suspendAccountPreferences} from '../../api/accountPreferenceLifecycle.ts';
import {accountUiPreferenceStatus, accountUiPreferences, accountUiPreferencesShown, startAccountUiPreferences, type AccountUiPreferences} from '../../api/accountPreferences.ts';
import {clearLinkedMailboxCache} from '../../api/linkedMailboxCache.ts';
import {clearSettings, loadSettings} from '../../api/settings.ts';
import {clearSidebarSnapshots, peekSidebar, sidebarSnapshotStats, type SidebarOwner} from '../sidebarSnapshot.ts';
import {rememberView} from '../sessionRestore.ts';

vi.mock('../../api/workspaceMail.ts', () => ({readLinkedMailboxIdentity: vi.fn(), readWorkspaceJmap: vi.fn()}));
const {log, authorize} = vi.hoisted(() => {
  const log: string[] = [];
  return {log, authorize: vi.fn(async (id: string) => { log.push('authorize'); return {context: {linkId: id, accountId: 'acct-child', storageAuthority: 'msa1_child_verified'}}; })};
});
vi.mock('../../api/linkedAccounts.ts', () => ({createLinkedAccountsApi: () => ({authorize, list: async () => ({policy: {enabled: true}, accounts: [], primaryMailbox: null, primaryFallback: false}), setPrimary: async () => undefined, dispose: () => undefined})}));

const PARENT = 'msa1_parent_verified', CHILD = 'msa1_child_verified';
// Display order: the inbox, then by sort order, then by name.
const PARENT_IDS = ['parent-inbox', 'parent-archive', 'parent-work'], CHILD_IDS = ['child-inbox', 'child-notes'];
const identity = (child: boolean): Me => ({accountId: child ? 'acct-child' : 'acct-parent', username: child ? 'child@example.org' : 'parent@example.org', storageAuthority: child ? CHILD : PARENT});
function discovery(child: boolean): JmapSession {
  const id = identity(child).accountId;
  return {accounts: {[id]: {name: 'Mailbox', isPersonal: true, isReadOnly: false, accountCapabilities: {}}}, capabilities: {}, primaryAccounts: {[CAP_MAIL]: id}, username: identity(child).username,
    apiUrl: '/jmap/api', downloadUrl: '/jmap/download/{accountId}/{blobId}/{name}', uploadUrl: '/jmap/upload/{accountId}', eventSourceUrl: '/jmap/events', state: 's'} as unknown as JmapSession;
}
const box = (id: string, extra: Partial<Mailbox> = {}): Mailbox => ({id, name: id, parentId: null, role: null, sortOrder: 1, totalEmails: 2, unreadEmails: 1, ...extra});
const ownerOf = (child: boolean): SidebarOwner => ({root: PARENT, linkId: child ? 'child-link' : null, accountId: identity(child).accountId, authority: child ? CHILD : PARENT});

interface Gate { hold(match: (name: string) => boolean): void; release(): void; pending(): number }
interface Stub { client: Client; folders: Record<'parent' | 'child', Mailbox[]>; gate: Gate; fail: {mailboxGet?: ApiError} }
/** A client that answers from `folders`, records every request by name, and can hold answers behind a gate. */
function stub(): Stub {
  const folders = {
    parent: [box('parent-inbox', {role: 'inbox', sortOrder: 0}), box('parent-work'), box('parent-archive', {role: 'archive'})],
    child: [box('child-inbox', {role: 'inbox', sortOrder: 0}), box('child-notes')],
  };
  let held: ((name: string) => boolean) | null = null;
  let waiting: (() => void)[] = [];
  const gate: Gate = {
    hold(match) { held = match; },
    release() { held = null; const run = waiting; waiting = []; for (const go of run) go(); },
    pending: () => waiting.length,
  };
  const pass = async (name: string): Promise<void> => { log.push(name); if (held?.(name)) await new Promise<void>((resolve) => { waiting.push(resolve); }); };
  const fail: Stub['fail'] = {};
  const client: Client = {
    login: vi.fn(async () => identity(false)), logout: vi.fn(async () => undefined),
    me: vi.fn(async (options) => { await pass('me'); return identity(!!(options ? options.linkId : activeLinkedMailbox()?.linkId)); }),
    session: vi.fn(async (options) => { await pass('session'); return discovery(!!(options ? options.linkId : activeLinkedMailbox()?.linkId)); }),
    jmap: vi.fn(async (body: JmapRequest) => {
      const kind = activeLinkedMailbox() ? 'child' : 'parent', account = identity(kind === 'child').accountId;
      await pass(body.methodCalls.map((call) => call[0]).join('+'));
      if (fail.mailboxGet && body.methodCalls.some((call) => call[0] === 'Mailbox/get')) throw fail.mailboxGet;
      return {sessionState: 's', methodResponses: body.methodCalls.map((call): JmapResponse['methodResponses'][number] => {
        if (call[0] === 'Mailbox/get') return [call[0], {accountId: account, state: 'folders-1', list: folders[kind]}, call[2]];
        if (call[0] === 'Mailbox/changes') return [call[0], {accountId: account, oldState: 'folders-1', newState: 'folders-1', hasMoreChanges: false, created: [], updated: [], destroyed: []}, call[2]];
        // One message per folder, named after it, so rows say which folder they belong to.
        const folder = /"inMailbox":"([^"]+)"/.exec(JSON.stringify(body))?.[1] ?? `${kind}-inbox`, id = `${folder}-message`;
        if (call[0] === 'Email/query') return [call[0], {accountId: account, ids: [id], total: 1, position: 0}, call[2]];
        if (call[0] === 'Email/get') return [call[0], {accountId: account, list: [{id, mailboxIds: {[folder]: true}, subject: id, keywords: {}, from: [], to: [], receivedAt: '2026-10-26T00:00:00Z', preview: id}], notFound: []}, call[2]];
        return [call[0], {}, call[2]];
      })} as JmapResponse;
    }),
    sanitize: vi.fn(async (value) => value), onNetwork: vi.fn(() => () => undefined),
  } as unknown as Client;
  return {client, folders, gate, fail};
}
const settingsWith = (values: Record<string, unknown>): Promise<void> =>
  loadSettings({refresh: true, fetcher: async () => Response.json({settings: Object.fromEntries(Object.entries(values).map(([key, value]) => [key, {value, source: 'user', locked: false}]))})});
/** Run `body` with a signed-in slice whose sign-in mailbox has been opened and kept. */
async function withMail(body: (mail: MailSlice, s: Stub) => Promise<void>, prepare?: (s: Stub) => void): Promise<void> {
  const s = stub();
  prepare?.(s);
  await createRoot(async (dispose) => {
    try {
      const mail = createMailSlice({client: s.client, showToast: vi.fn()});
      // The settings map is loaded (as the app shell does at verification), so no list waits for the cache policy.
      await settingsWith({});
      await mail.login({username: 'parent', password: 'p'});
      await body(mail, s);
    } finally { dispose(); }
  });
}
const since = (mark: number): string[] => log.slice(mark);
/** What `screens/Mailbox.tsx` records when a folder is opened: the folder a return to the mailbox restores. */
const openFolder = async (mail: MailSlice, child: boolean, folder: string): Promise<void> => {
  await mail.selectMailbox(folder);
  rememberView(PARENT, {id: identity(child).accountId, storageAuthority: child ? CHILD : PARENT}, {folder});
};

beforeEach(() => { log.length = 0; sessionStorage.clear(); clearSettings(); });
afterEach(() => {
  vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks();
  installLinkedMailbox(null); setPrimaryMailboxAuthority(undefined); suspendAccountPreferences();
  clearLinkedMailboxCache(); clearSidebarSnapshots(); clearSettings(); vi.clearAllMocks();
});

describe('what is kept', () => {
  it('keeps the live folder list of a mailbox when it is left, and nothing before a live list exists', async () => {
    await withMail(async (mail) => {
      expect(peekSidebar(ownerOf(false))).toBeUndefined();
      await mail.switchLinkedMailbox('child-link');
      const kept = peekSidebar(ownerOf(false));
      expect(kept?.accountId).toBe('acct-parent');
      expect(kept?.boxes.map((value) => value.id)).toEqual(PARENT_IDS);
      expect(peekSidebar(ownerOf(true))).toBeUndefined();
    });
  });
  it('writes two seconds after the live list changes, not at once', async () => {
    vi.useFakeTimers();
    await withMail(async () => {
      expect(peekSidebar(ownerOf(false))).toBeUndefined();
      await vi.advanceTimersByTimeAsync(1900);
      expect(peekSidebar(ownerOf(false))).toBeUndefined();
      await vi.advanceTimersByTimeAsync(200);
      expect(peekSidebar(ownerOf(false))?.boxes).toHaveLength(3);
    });
  });
  it('keeps nothing when the policy turns folder caching off, and drops what was kept', async () => {
    for (const off of [{'mail.cache.mailboxes': false}, {'mail.cache.enabled': false}]) {
      await withMail(async (mail) => {
        await mail.switchLinkedMailbox('child-link');
        expect(sidebarSnapshotStats().entries).toBe(1);
        await settingsWith(off);
        expect(sidebarSnapshotStats()).toMatchObject({entries: 0, pages: 0});
        await mail.switchLinkedMailbox(null);
        expect(sidebarSnapshotStats()).toMatchObject({entries: 0, pages: 0});
      });
      clearSettings(); clearSidebarSnapshots(); clearLinkedMailboxCache();
    }
  });
  it('drops everything at sign-out and at the next sign-in', async () => {
    await withMail(async (mail) => {
      await mail.switchLinkedMailbox('child-link');
      await mail.switchLinkedMailbox(null);
      expect(sidebarSnapshotStats().entries).toBe(2);
      await mail.logout();
      expect(sidebarSnapshotStats()).toMatchObject({entries: 0, pages: 0});
    });
  });
});

describe('switching to a mailbox whose tree is kept', () => {
  /** Visit the child and come back, so both trees are kept and both identities are younger than 120 s. */
  const visitBoth = async (mail: MailSlice): Promise<void> => { await mail.switchLinkedMailbox('child-link'); await mail.switchLinkedMailbox(null); };

  it('shows the sign-in mailbox without any answer while its identity is fresh; only the first page refresh is sent', async () => {
    await withMail(async (mail, s) => {
      await mail.switchLinkedMailbox('child-link');
      s.gate.hold(() => true);
      const mark = log.length;
      const switching = mail.switchLinkedMailbox(null);
      // Synchronously after the pick, with every answer held: the tree and the
      // selection. No authorize, me, session or Mailbox/get was sent; the one
      // request is the refresh of the folder's first page, which nothing waits for.
      expect(mail.mailboxes().map((value) => value.id)).toEqual(PARENT_IDS);
      expect(mail.folderTreeVerified()).toBe(false);
      expect(mail.firstFolderSync()).toBe('waiting');
      expect(mail.selectedMailboxId()).toBe('parent-inbox');
      expect(since(mark)).toEqual(['Email/query+Email/get']);
      expect(s.gate.pending()).toBe(1);
      expect(mail.switchingMailbox()).toBe(false);
      expect(mail.switchingMailboxTarget()).toBeUndefined();
      s.gate.release();
      await switching;
      await vi.waitFor(() => expect(mail.folderTreeVerified()).toBe(true));
      expect(mail.firstFolderSync()).toBe('ready');
    });
  });
  it('shows a linked mailbox after `authorize` alone while its identity is fresh', async () => {
    await withMail(async (mail, s) => {
      await visitBoth(mail);
      s.gate.hold(() => true);
      const mark = log.length;
      const switching = mail.switchLinkedMailbox('child-link');
      expect(mail.switchingMailboxTarget()).toBe('child-link');
      expect(mail.mailboxes().map((value) => value.id)).toEqual(PARENT_IDS);
      await vi.waitFor(() => expect(mail.mailboxes().map((value) => value.id)).toEqual(CHILD_IDS));
      expect(since(mark).filter((name) => !name.startsWith('Email/'))).toEqual(['authorize']);
      expect(since(mark).some((name) => name.includes('Mailbox/get'))).toBe(false);
      expect(mail.me()?.storageAuthority).toBe(CHILD);
      s.gate.release();
      await switching;
    });
  });
  it('asks exactly authorize, me and session before the tree when the identity is older than 120 s', async () => {
    await withMail(async (mail, s) => {
      await visitBoth(mail);
      const now = Date.now();
      vi.spyOn(Date, 'now').mockImplementation(() => now + 121_000);
      // Hold the folder list and the first page: the tree must not need them.
      s.gate.hold((name) => name.includes('Mailbox/get') || name.startsWith('Email/'));
      const mark = log.length;
      const switching = mail.switchLinkedMailbox('child-link');
      await vi.waitFor(() => expect(mail.mailboxes().map((value) => value.id)).toEqual(CHILD_IDS));
      const before = since(mark).filter((name) => !name.startsWith('Email/'));
      expect([...before].sort()).toEqual(['authorize', 'me', 'session']);
      s.gate.release();
      await switching;
      // The sign-in mailbox has no `authorize`: me and session only.
      vi.mocked(Date.now).mockImplementation(() => now + 300_000);
      s.gate.hold((name) => name.includes('Mailbox/get') || name.startsWith('Email/'));
      const back = log.length;
      const returning = mail.switchLinkedMailbox(null);
      await vi.waitFor(() => expect(mail.mailboxes().map((value) => value.id)).toEqual(PARENT_IDS));
      expect([...since(back).filter((name) => !name.startsWith('Email/'))].sort()).toEqual(['me', 'session']);
      s.gate.release();
      await returning;
    });
  });
  it('control: without a kept tree the destination waits for its folder list', async () => {
    await withMail(async (mail, s) => {
      s.gate.hold((name) => name.includes('Mailbox/get'));
      const mark = log.length;
      const switching = mail.switchLinkedMailbox('child-link');
      await vi.waitFor(() => expect(s.gate.pending()).toBe(1));
      expect(mail.mailboxes()).toEqual([]);
      expect(since(mark)).toContain('Mailbox/get');
      s.gate.release();
      await switching;
      expect(mail.mailboxes().map((value) => value.id)).toEqual(CHILD_IDS);
    });
  });
  it('overlaps a slow switch with one live folder read and publishes after the page', async () => {
    await withMail(async (mail, s) => {
      await visitBoth(mail);
      const mark=log.length;
      s.folders.child=[s.folders.child[0]!,{...s.folders.child[1]!,unreadEmails:17}];
      s.gate.hold(name=>name.startsWith('Email/'));
      const switching=mail.switchLinkedMailbox('child-link');
      try {
        await vi.waitFor(()=>expect(since(mark).some(name=>name.includes('Mailbox/get'))).toBe(true));
        expect(s.gate.pending()).toBeGreaterThan(0);
        expect(mail.mailboxes()[1]?.unreadEmails).not.toBe(17);
      } finally {s.gate.release();}
      await switching;
      await vi.waitFor(()=>expect(mail.mailboxes()[1]?.unreadEmails).toBe(17));
      expect(since(mark).filter(name=>name.includes('Mailbox/get'))).toHaveLength(1);
    });
  });
  it('requests the first page before the live folder list, then replaces the tree in place', async () => {
    await withMail(async (mail, s) => {
      await visitBoth(mail);
      const mark = log.length;
      s.folders.child = [s.folders.child[0]!, {...s.folders.child[1]!, unreadEmails: 7}];
      await mail.switchLinkedMailbox('child-link');
      const shown = mail.mailboxes();
      await vi.waitFor(() => expect(mail.mailboxes()[1]?.unreadEmails).toBe(7));
      const names = since(mark);
      expect(names.findIndex((name) => name.startsWith('Email/query'))).toBeLessThan(names.findIndex((name) => name.includes('Mailbox/get')));
      // The unchanged box is the same object: nothing keyed on it runs again.
      expect(mail.mailboxes()[0]).toBe(shown[0]);
      expect(mail.mailboxes()[1]).not.toBe(shown[1]);
    });
  });
  it('does not change the folder list signal when the live list equals the kept one', async () => {
    await withMail(async (mail, s) => {
      await visitBoth(mail);
      s.gate.hold((name) => name.includes('Mailbox/get'));
      const switching = mail.switchLinkedMailbox('child-link');
      await vi.waitFor(() => expect(mail.mailboxes()).toHaveLength(2));
      let runs = 0;
      createEffect(() => { mail.mailboxes(); runs++; });
      await switching;
      const shown = mail.mailboxes();
      await vi.waitFor(() => expect(s.gate.pending()).toBe(1));
      s.gate.release();
      await vi.waitFor(() => expect(log.filter((name) => name.includes('Mailbox/get')).length).toBeGreaterThanOrEqual(3));
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(mail.mailboxes()).toBe(shown);
      expect(runs).toBe(1);
    });
  });
  it('falls back to the inbox, with its rows, when the kept selection is gone from the live list', async () => {
    await withMail(async (mail, s) => {
      await mail.switchLinkedMailbox('child-link');
      await openFolder(mail, true, 'child-notes');
      expect(mail.messages()[0]?.id).toBe('child-notes-message');
      await mail.switchLinkedMailbox(null);
      s.folders.child = [s.folders.child[0]!];
      await mail.switchLinkedMailbox('child-link');
      await vi.waitFor(() => expect(mail.mailboxes().map((value) => value.id)).toEqual(['child-inbox']));
      await vi.waitFor(() => expect(mail.selectedMailboxId()).toBe('child-inbox'));
      await vi.waitFor(() => expect(mail.messages().map((value) => value.id)).toEqual(['child-inbox-message']));
    });
  });
  it('shows the folder that was open, with its kept first page, in the same flush as the tree', async () => {
    await withMail(async (mail, s) => {
      await openFolder(mail, false, 'parent-work');
      await mail.switchLinkedMailbox('child-link');
      s.gate.hold(() => true);
      const seen: string[] = [];
      createEffect(() => { seen.push(JSON.stringify([mail.mailboxes().length, mail.selectedMailboxId(), mail.messages().map((value) => value.id), mail.listLoading()])); });
      seen.length = 0;
      const switching = mail.switchLinkedMailbox(null);
      // One flush: the tree, the folder and its rows together, and no loading state.
      expect(seen).toEqual([JSON.stringify([3, 'parent-work', ['parent-work-message'], false])]);
      s.gate.release();
      await switching;
    });
  });
});

describe('admission', () => {
  it('does not show a tree kept for another account id, link or authority', async () => {
    await withMail(async (mail, s) => {
      await mail.switchLinkedMailbox('child-link');
      await mail.switchLinkedMailbox(null);
      // The link now resolves to a different account: what was kept for the old one is not used.
      authorize.mockImplementation(async (id: string) => { log.push('authorize'); return {context: {linkId: id, accountId: 'acct-other', storageAuthority: 'msa1_other_verified'}}; });
      vi.mocked(s.client.me).mockImplementation(async () => ({accountId: 'acct-other', username: 'other@example.org', storageAuthority: 'msa1_other_verified'}));
      vi.mocked(s.client.session).mockImplementation(async () => ({...discovery(true), accounts: {'acct-other': {name: 'Mailbox', isPersonal: true, isReadOnly: false, accountCapabilities: {}}}, primaryAccounts: {[CAP_MAIL]: 'acct-other'}}) as unknown as JmapSession);
      const now = Date.now();
      vi.spyOn(Date, 'now').mockImplementation(() => now + 121_000);
      s.gate.hold((name) => name.includes('Mailbox/get'));
      const switching = mail.switchLinkedMailbox('child-link');
      await vi.waitFor(() => expect(s.gate.pending()).toBe(1));
      expect(mail.me()?.accountId).toBe('acct-other');
      expect(mail.mailboxes()).toEqual([]);
      s.gate.release();
      await switching.catch(() => undefined);
    });
  });
  it('shows nothing of the destination before authorize and the identity check have passed', async () => {
    await withMail(async (mail, s) => {
      await mail.switchLinkedMailbox('child-link');
      await mail.switchLinkedMailbox(null);
      const now = Date.now();
      vi.spyOn(Date, 'now').mockImplementation(() => now + 121_000);
      // The identity answers for a different account than `authorize` named: the switch is refused.
      vi.mocked(s.client.me).mockImplementationOnce(async () => ({...identity(true), accountId: 'acct-intruder'}));
      await expect(mail.switchLinkedMailbox('child-link')).rejects.toThrow();
      expect(mail.mailboxes().map((value) => value.id)).toEqual(PARENT_IDS);
      expect(mail.me()?.accountId).toBe('acct-parent');
      expect(mail.switchingMailboxTarget()).toBeUndefined();
    });
  });
  it('does not show a kept tree while folder caching is off', async () => {
    await withMail(async (mail, s) => {
      await mail.switchLinkedMailbox('child-link');
      await mail.switchLinkedMailbox(null);
      // The sign-in mailbox's settings (shown at once from this page's copy) say folders are not cached.
      await settingsWith({'mail.cache.mailboxes': false});
      await mail.switchLinkedMailbox('child-link');
      s.gate.hold((name) => name.includes('Mailbox/get'));
      const switching = mail.switchLinkedMailbox(null);
      await vi.waitFor(() => expect(s.gate.pending()).toBe(1));
      expect(mail.mailboxes()).toEqual([]);
      s.gate.release();
      await switching;
    });
  });
  it('takes a kept tree off the screen when the destination\'s settings turn folder caching off, and leaves a live one', async () => {
    await withMail(async (mail, s) => {
      await openFolder(mail, false, 'parent-work');
      await mail.switchLinkedMailbox('child-link');
      s.gate.hold((name) => name.includes('Mailbox/get') || name.startsWith('Email/'));
      const switching = mail.switchLinkedMailbox(null);
      expect(mail.mailboxes()).toHaveLength(3);
      expect(mail.messages()).toHaveLength(1);
      await settingsWith({'mail.cache.mailboxes': false});
      // Tree and kept rows leave together; the list shows as loading until the live page answers.
      expect(mail.mailboxes()).toEqual([]);
      expect(mail.messages()).toEqual([]);
      expect(mail.listLoading()).toBe(true);
      s.gate.release();
      await switching;
      await vi.waitFor(() => expect(mail.mailboxes()).toHaveLength(3));
      expect(mail.messages().map((value) => value.id)).toEqual(['parent-work-message']);
      // A live tree is not touched by the same change.
      await settingsWith({'mail.cache.mailboxes': true});
      await settingsWith({'mail.cache.mailboxes': false});
      expect(mail.mailboxes()).toHaveLength(3);
      expect(mail.messages()).toHaveLength(1);
    });
  });
  it('never writes a kept tree back: only a list the server answered in this visit is kept', async () => {
    await withMail(async (mail, s) => {
      await mail.switchLinkedMailbox('child-link');
      await mail.switchLinkedMailbox(null);
      const first = peekSidebar(ownerOf(true))!;
      s.gate.hold((name) => name.includes('Mailbox/get'));
      const switching = mail.switchLinkedMailbox('child-link');
      await vi.waitFor(() => expect(mail.mailboxes()).toHaveLength(2));
      await switching;
      // The tree on screen is the kept one (the live list is held). Leaving now must not re-stamp it.
      const now = Date.now();
      vi.spyOn(Date, 'now').mockImplementation(() => now + 60_000);
      const leaving = mail.switchLinkedMailbox(null);
      expect(peekSidebar(ownerOf(true), now)?.at).toBe(first.at);
      s.gate.release();
      await leaving;
    });
  });
  it('drops what was kept for a mailbox the server refuses', async () => {
    await withMail(async (mail) => {
      await mail.switchLinkedMailbox('child-link');
      await mail.switchLinkedMailbox(null);
      expect(peekSidebar(ownerOf(true))).toBeDefined();
      authorize.mockImplementationOnce(async () => { throw new ApiError(403, 'forbidden'); });
      await expect(mail.switchLinkedMailbox('child-link')).rejects.toThrow();
      expect(peekSidebar(ownerOf(true))).toBeUndefined();
      expect(peekSidebar(ownerOf(false))).toBeDefined();
    });
  });
  it('drops the kept tree when the live folder list is refused after it was shown', async () => {
    await withMail(async (mail, s) => {
      await mail.switchLinkedMailbox('child-link');
      await mail.switchLinkedMailbox(null);
      s.fail.mailboxGet = new ApiError(403, 'forbidden');
      await mail.switchLinkedMailbox('child-link');
      await vi.waitFor(() => expect(peekSidebar(ownerOf(true))).toBeUndefined());
      // The server no longer lets this account list the folders: the kept names leave the screen.
      expect(mail.mailboxes()).toEqual([]);
    });
  });
});

describe('kept UI preferences', () => {
  it('displays the kept document on a switch back while the preferences request is still out', async () => {
    const answers: ((value: {preferences: AccountUiPreferences; etag: string}) => void)[] = [];
    const stop = startAccountUiPreferences({load: () => new Promise((resolve) => { answers.push(resolve); }), save: vi.fn()});
    try {
      await withMail(async (mail) => {
        expect(accountUiPreferencesShown()).toBe(false);
        answers.shift()!({preferences: {folderPinned: ['parent-work'], folderCollapsed: ['x'], analyticsConsent: true, markRead: 'never'}, etag: '"1"'});
        await vi.waitFor(() => expect(accountUiPreferenceStatus()).toBe('synced'));
        await mail.switchLinkedMailbox('child-link');
        expect(accountUiPreferences()).toEqual({});
        expect(accountUiPreferencesShown()).toBe(false);
        const switching = mail.switchLinkedMailbox(null);
        // The same flush as the tree: the sidebar's own preferences, and only those.
        expect(mail.mailboxes()).toHaveLength(3);
        expect(accountUiPreferenceStatus()).toBe('loading');
        expect(accountUiPreferencesShown()).toBe(true);
        expect(accountUiPreferences()).toEqual({folderPinned: ['parent-work'], folderCollapsed: ['x']});
        await switching;
        answers.pop()!({preferences: {folderPinned: ['parent-archive'], markRead: 'never'}, etag: '"2"'});
        await vi.waitFor(() => expect(accountUiPreferenceStatus()).toBe('synced'));
        expect(accountUiPreferences()).toEqual({folderPinned: ['parent-archive'], markRead: 'never'});
      });
    } finally { stop(); }
  });
});

describe('folder click', () => {
  it('commits the selection and rows held in memory in one flush and never shows the loading state', async () => {
    await withMail(async (mail, s) => {
      await mail.selectMailbox('parent-work');
      await mail.selectMailbox('parent-inbox');
      s.gate.hold(() => true);
      const seen: {selected: string | null; rows: string[]; loading: boolean}[] = [];
      createEffect(() => { seen.push({selected: mail.selectedMailboxId(), rows: mail.messages().map((value) => value.id), loading: mail.listLoading()}); });
      seen.length = 0;
      const opening = mail.selectMailbox('parent-work');
      expect(seen).toEqual([{selected: 'parent-work', rows: ['parent-work-message'], loading: false}]);
      await new Promise((resolve) => setTimeout(resolve, 30));
      expect(seen.some((state) => state.loading)).toBe(false);
      s.gate.release();
      await opening;
      expect(seen.some((state) => state.loading)).toBe(false);
    });
  });
  it('still serves a revisit from memory when the view asks for the message order after every selection', async () => {
    await withMail(async (mail, s) => {
      // What `screens/Mailbox.tsx` does on each selection: its order effect calls refreshMessageOrder.
      const pick = async (id: string): Promise<void> => { const opening = mail.selectMailbox(id); void mail.refreshMessageOrder(); await opening; };
      await pick('parent-work');
      await pick('parent-inbox');
      s.gate.hold(() => true);
      const mark = log.length;
      const opening = mail.selectMailbox('parent-work');
      void mail.refreshMessageOrder();
      expect(mail.messages().map((value) => value.id)).toEqual(['parent-work-message']);
      expect(mail.listLoading()).toBe(false);
      await vi.waitFor(() => expect(s.gate.pending()).toBeGreaterThan(0));
      // One revalidation of the folder; no second list read and no folder-count read from the order call.
      expect(since(mark)).toHaveLength(1);
      s.gate.release();
      await opening;
    });
  });
  it('re-reads the list when the order request really changed', async () => {
    await withMail(async (mail) => {
      await mail.selectMailbox('parent-work');
      await settingsWith({'mail.messageListOrder': 'oldest'});
      const mark = log.length;
      await mail.refreshMessageOrder();
      expect(since(mark).some((name) => name.startsWith('Email/query'))).toBe(true);
      // The same order asked again is not a change.
      const again = log.length;
      await mail.refreshMessageOrder();
      expect(since(again)).toEqual([]);
    });
  });
  it('on a miss shows the loading state in the same flush as the selection, never the previous rows as those of the new folder', async () => {
    await withMail(async (mail, s) => {
      s.gate.hold((name) => name.startsWith('Email/'));
      const seen: {selected: string | null; rows: string[]; loading: boolean}[] = [];
      createEffect(() => { seen.push({selected: mail.selectedMailboxId(), rows: mail.messages().map((value) => value.id), loading: mail.listLoading()}); });
      seen.length = 0;
      const opening = mail.selectMailbox('parent-work');
      expect(seen).toEqual([{selected: 'parent-work', rows: ['parent-inbox-message'], loading: true}]);
      s.gate.release();
      await opening;
      expect(seen.at(-1)).toEqual({selected: 'parent-work', rows: ['parent-work-message'], loading: false});
      expect(seen.some((state) => state.selected === 'parent-work' && !state.loading && state.rows[0] !== 'parent-work-message')).toBe(false);
    });
  });
  it('counts every first-page load, and only those, for the list to reset its scroll position', async () => {
    await withMail(async (mail) => {
      const start = mail.firstPageEpoch();
      await mail.selectMailbox('parent-work');
      expect(mail.firstPageEpoch()).toBe(start + 1);
      await mail.selectMailbox('parent-inbox');
      await mail.selectMailbox('parent-work');
      expect(mail.firstPageEpoch()).toBe(start + 3);
      // A refresh of what is open, and an order call that changes nothing, are not a new first page.
      await mail.refreshCurrentMailbox();
      await mail.refreshMessageOrder();
      expect(mail.firstPageEpoch()).toBe(start + 3);
    });
  });
});

describe('folder list requests at start', () => {
  it('retains the verified tree on a transient refresh error and clears it on a refusal', async () => {
    await withMail(async (mail, s) => {
      expect(mail.folderTreeVerified()).toBe(true);
      s.fail.mailboxGet=new ApiError(503, 'unavailable');
      await expect(mail.refreshFolders()).rejects.toMatchObject({status:503});
      expect(mail.mailboxes().map(folder=>folder.id)).toEqual(PARENT_IDS);
      expect(mail.folderTreeVerified()).toBe(true);
      s.fail.mailboxGet=new ApiError(403, 'forbidden');
      await expect(mail.refreshFolders()).rejects.toMatchObject({status:403});
      expect(mail.mailboxes()).toEqual([]);
      expect(mail.folderTreeVerified()).toBe(false);
    });
  });

  it('keeps the complete tree during count revalidation and publishes the refreshed tree once', async () => {
    await withMail(async (mail, s) => {
      const request = s.client.jmap;
      s.client.jmap = async (body, options) => {
        const response = await request(body, options);
        response.methodResponses = response.methodResponses.map(call =>
          call[0] === 'Mailbox/changes' ? ['error', {type: 'cannotCalculateChanges'}, call[2]] : call);
        return response;
      };
      const seen: string[][] = [];
      const stop = createRoot(dispose => {
        createEffect(() => { seen.push(mail.mailboxes().map(folder => `${folder.id}:${folder.unreadEmails}`)); });
        return dispose;
      });
      try {
        s.gate.hold(name => name === 'Mailbox/get');
        const refresh = mail.refreshCurrentMailbox();
        await vi.waitFor(() => expect(s.gate.pending()).toBe(1));
        s.folders.parent = [box('parent-inbox', {role: 'inbox', sortOrder: 0, unreadEmails: 9}), box('parent-new')];
        expect(seen).toEqual([PARENT_IDS.map(id => `${id}:1`)]);
        s.gate.release();
        await refresh;
        await vi.waitFor(() => expect(mail.mailboxes().map(folder => folder.id)).toEqual(['parent-inbox', 'parent-new']));
        expect(seen).toEqual([PARENT_IDS.map(id => `${id}:1`), ['parent-inbox:9', 'parent-new:1']]);
      } finally { stop();s.gate.release(); }
    });
  });

  it('sends one Mailbox/get when a count read and a folder reload start while the first one is out', async () => {
    const s = stub();
    await settingsWith({});
    await createRoot(async (dispose) => {
      try {
        const mail = createMailSlice({client: s.client, showToast: vi.fn()});
        s.gate.hold((name) => name.includes('Mailbox/get'));
        const boot = mail.init();
        await vi.waitFor(() => expect(s.gate.pending()).toBe(1));
        // What the app shell does right after verification: a count reconcile and a folder reload.
        const counts = mail.refreshCurrentMailbox();
        const reload = mail.refreshFolders();
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(log.filter((name) => name.includes('Mailbox/get'))).toHaveLength(1);
        s.gate.release();
        await Promise.all([boot, counts, reload]);
        expect(mail.mailboxes().map((value) => value.id)).toEqual(PARENT_IDS);
        expect(log.filter((name) => name.includes('Mailbox/get'))).toHaveLength(1);
        // Later reads ask again: the shared answer is only the first one, while it is out.
        await mail.refreshFolders();
        expect(log.filter((name) => name.includes('Mailbox/get'))).toHaveLength(2);
      } finally { dispose(); }
    });
  });
});

describe('a second switch behind a kept tree', () => {
  it('keeps its own marks when the earlier switch finishes loading', async () => {
    await withMail(async (mail, s) => {
      await mail.switchLinkedMailbox('child-link');
      // Back to the sign-in mailbox: its tree is kept, so the switch is over for the UI while its first page is held.
      s.gate.hold((name) => name.startsWith('Email/') || name.includes('Mailbox/get'));
      const first = mail.switchLinkedMailbox(null);
      expect(mail.switchingMailbox()).toBe(false);
      // The next pick starts at once and waits on `authorize`.
      let allow!: () => void;
      authorize.mockImplementationOnce(async (id: string) => { await new Promise<void>((resolve) => { allow = resolve; }); log.push('authorize'); return {context: {linkId: id, accountId: 'acct-child', storageAuthority: CHILD}}; });
      const second = mail.switchLinkedMailbox('child-link');
      expect(mail.switchingMailboxTarget()).toBe('child-link');
      await vi.waitFor(() => expect(allow).toBeTypeOf('function'));
      // The earlier switch's loads finish now; the marks belong to the later one.
      s.gate.release();
      await first;
      expect(mail.switchingMailbox()).toBe(true);
      expect(mail.switchingMailboxTarget()).toBe('child-link');
      allow();
      await second;
      expect(mail.switchingMailbox()).toBe(false);
      expect(mail.switchingMailboxTarget()).toBeUndefined();
      expect(mail.me()?.storageAuthority).toBe(CHILD);
    });
  });
});

describe('sign-out', () => {
  it('forgets every kept tree when signing out from a linked mailbox', async () => {
    await withMail(async (mail) => {
      await mail.switchLinkedMailbox('child-link');
      await mail.switchLinkedMailbox(null);
      await mail.switchLinkedMailbox('child-link');
      expect(sidebarSnapshotStats().entries).toBe(2);
      await mail.logout();
      expect(sidebarSnapshotStats()).toEqual({entries: 0, bytes: 0, pageMailboxes: 0, pages: 0, pageBytes: 0});
    });
  });
  it('leaves nothing of the tab in memory: tree, first pages and target', async () => {
    await withMail(async (mail) => {
      await mail.switchLinkedMailbox('child-link');
      await mail.switchLinkedMailbox(null);
      await mail.logout();
      expect(mail.mailboxes()).toEqual([]);
      expect(preferenceAccount()).toBeNull();
      expect(sidebarSnapshotStats()).toEqual({entries: 0, bytes: 0, pageMailboxes: 0, pages: 0, pageBytes: 0});
    });
  });
});
