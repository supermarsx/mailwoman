// t120: a repeat visit shows the folder tree and the restored folder's rows from
// the encrypted record right after the account is verified, and the rules that
// admit that. The record store is the real one (`createVerifiedBootstrap`) over
// a memory backend with a real AES key, so its own admission checks run too;
// the encrypted list store is a memory map. Requests are recorded by the stub
// client by name. Rows are inspected through the backend, not through the slice.
import {createEffect, createRoot} from 'solid-js';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createMailSlice, type MailSlice} from './mail.ts';
import type {Client, Me} from '../../api/client.ts';
import {CAP_MAIL, type JmapRequest, type JmapResponse, type JmapSession, type Mailbox} from '../../api/jmap-types.ts';
import {installLinkedMailbox, setPrimaryMailboxAuthority} from '../../api/linkedMailboxSession.ts';
import {preferenceAccount, suspendAccountPreferences} from '../../api/accountPreferenceLifecycle.ts';
import {accountUiPreferenceStatus, accountUiPreferences, accountUiPreferencesShown, startAccountUiPreferences, type AccountUiPreferences} from '../../api/accountPreferences.ts';
import {clearLinkedMailboxCache} from '../../api/linkedMailboxCache.ts';
import {clearSettings, loadSettings, settingsConfirmed} from '../../api/settings.ts';
import {startKeptSettings} from '../../offline/keptSettings.ts';
import * as bootstrapModule from '../../offline/verifiedBootstrap.ts';
import type {BootstrapBackend, BootstrapRow} from '../../offline/verifiedBootstrap.ts';
import {clearSidebarSnapshots} from '../sidebarSnapshot.ts';
import {rememberView} from '../sessionRestore.ts';

vi.mock('../../api/workspaceMail.ts', () => ({readLinkedMailboxIdentity: vi.fn(), readWorkspaceJmap: vi.fn()}));
vi.mock('../../api/linkedAccounts.ts', () => ({createLinkedAccountsApi: () => ({authorize: vi.fn(), list: async () => ({policy: {enabled: true}, accounts: [], primaryMailbox: null, primaryFallback: false}), setPrimary: async () => undefined, dispose: () => undefined})}));
// The encrypted list store, as a map: [authority, account, kind, key] -> value.
const {lists, listCalls} = vi.hoisted(() => ({lists: new Map<string, unknown>(), listCalls: {get: 0, put: 0, clear: 0}}));
vi.mock('../../offline/persistentMail.ts', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../offline/persistentMail.ts')>();
  const id = (owner: {id: string; storageAuthority?: string}, kind: string, key: string): string => JSON.stringify([owner.storageAuthority, owner.id, kind, key]);
  return {...real, persistentMailStore: () => ({
    get: async (owner: {id: string; storageAuthority?: string}, key: string, kind: string) => { listCalls.get++; const value = lists.get(id(owner, kind, key)); return value === undefined ? undefined : structuredClone(value); },
    put: async (owner: {id: string; storageAuthority?: string}, key: string, kind: string, value: unknown) => { listCalls.put++; lists.set(id(owner, kind, key), structuredClone(value)); },
    clear: async (owner: {id: string; storageAuthority?: string}, predicate?: (key: string, kind: string) => boolean) => {
      listCalls.clear++;
      for (const row of [...lists.keys()]) { const [authority, account, kind, key] = JSON.parse(row) as string[]; if (authority === owner.storageAuthority && account === owner.id && (!predicate || predicate(key!, kind!))) lists.delete(row); }
    },
  })};
});
vi.mock('../../offline/verifiedBootstrap.ts', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../offline/verifiedBootstrap.ts')>();
  const {generateProfileKey} = await import('../../offline/crypto.ts');
  const settingsApi = await import('../../api/settings.ts');
  const {readMailCachePolicy} = await import('../mailCachePolicy.ts');
  const {preferenceAccountIsCurrent} = await import('../../api/accountPreferenceLifecycle.ts');
  const key = generateProfileKey();
  const backend = real.memoryBootstrapBackend(() => key);
  const policy = (): import('../../offline/verifiedBootstrap.ts').RecordedPolicy => { const p = readMailCachePolicy(); return {enabled: p.enabled, mailboxes: p.mailboxes, persistLists: p.persistLists, listRetentionSeconds: p.listRetentionSeconds}; };
  return {...real, verifiedBootstrap: real.createVerifiedBootstrap({backend, confirmed: settingsApi.settingsConfirmed, policy, current: preferenceAccountIsCurrent}), testBackend: backend};
});
const backend = (bootstrapModule as unknown as {testBackend: BootstrapBackend & {rows: Map<string, BootstrapRow>}}).testBackend;
const store = bootstrapModule.verifiedBootstrap;

const PARENT = 'msa1_parent_verified';
const me = (accountId = 'acct-parent', storageAuthority = PARENT): Me => ({accountId, username: 'parent@example.org', storageAuthority});
const discovery = (accountId: string): JmapSession => ({accounts: {[accountId]: {name: 'Mailbox', isPersonal: true, isReadOnly: false, accountCapabilities: {}}}, capabilities: {}, primaryAccounts: {[CAP_MAIL]: accountId}, username: 'parent@example.org',
  apiUrl: '/jmap/api', downloadUrl: '/jmap/download/{accountId}/{blobId}/{name}', uploadUrl: '/jmap/upload/{accountId}', eventSourceUrl: '/jmap/events', state: 's'}) as unknown as JmapSession;
const box = (id: string, extra: Partial<Mailbox> = {}): Mailbox => ({id, name: id, parentId: null, role: null, sortOrder: 1, totalEmails: 2, unreadEmails: 1, ...extra});
const IDS = ['parent-inbox', 'parent-archive', 'parent-work'];
const sidebarRows = (): BootstrapRow[] => [...backend.rows.values()].filter((row) => row.key === 'sidebar');

interface Stub { client: Client; log: string[]; folders: Mailbox[]; user: Me; hold(match: (name: string) => boolean): void; release(): void; pending(): number }
function stub(): Stub {
  const log: string[] = [];
  let held: ((name: string) => boolean) | null = null, waiting: (() => void)[] = [];
  const pass = async (name: string): Promise<void> => { log.push(name); if (held?.(name)) await new Promise<void>((resolve) => { waiting.push(resolve); }); };
  const s: Stub = {
    log, user: me(),
    folders: [box('parent-inbox', {role: 'inbox', sortOrder: 0}), box('parent-work'), box('parent-archive', {role: 'archive'})],
    hold(match) { held = match; },
    release() { held = null; const run = waiting; waiting = []; for (const go of run) go(); },
    pending: () => waiting.length,
    client: undefined as unknown as Client,
  };
  s.client = {
    login: vi.fn(async () => s.user), logout: vi.fn(async () => undefined),
    me: vi.fn(async () => { await pass('me'); return s.user; }),
    session: vi.fn(async () => { await pass('session'); return discovery(s.user.accountId); }),
    jmap: vi.fn(async (body: JmapRequest) => {
      await pass(body.methodCalls.map((call) => call[0]).join('+'));
      return {sessionState: 's', methodResponses: body.methodCalls.map((call): JmapResponse['methodResponses'][number] => {
        if (call[0] === 'Mailbox/get') return [call[0], {accountId: s.user.accountId, state: 'folders-1', list: s.folders}, call[2]];
        const folder = /"inMailbox":"([^"]+)"/.exec(JSON.stringify(body))?.[1] ?? 'parent-inbox', id = `${folder}-message`;
        if (call[0] === 'Email/query') return [call[0], {accountId: s.user.accountId, ids: [id], total: 1, position: 0}, call[2]];
        if (call[0] === 'Email/get') return [call[0], {accountId: s.user.accountId, list: [{id, mailboxIds: {[folder]: true}, subject: id, keywords: {}, from: [], to: [], receivedAt: '2026-10-26T00:00:00Z', preview: id}], notFound: []}, call[2]];
        return [call[0], {}, call[2]];
      })} as JmapResponse;
    }),
    sanitize: vi.fn(async (value) => value), onNetwork: vi.fn(() => () => undefined),
  } as unknown as Client;
  return s;
}
const entries = (values: Record<string, unknown>): Record<string, unknown> => Object.fromEntries(Object.entries(values).map(([key, value]) => [key, {value, source: 'user', locked: false}]));
const settingsWith = (values: Record<string, unknown>): Promise<void> => loadSettings({refresh: true, fetcher: async () => Response.json({settings: entries(values)})});
/** Start this visit's settings request and hold it; the returned function answers it. */
function heldSettings(): (values: Record<string, unknown>) => Promise<void> {
  let answer!: (response: Response) => void;
  const done = loadSettings({refresh: true, fetcher: () => new Promise<Response>((resolve) => { answer = resolve; })});
  return async (values) => { answer(Response.json({settings: entries(values)})); await done; };
}
async function inRoot(body: (mail: MailSlice) => Promise<void>, s: Stub): Promise<void> {
  await createRoot(async (dispose) => {
    try { await body(createMailSlice({client: s.client, showToast: vi.fn()})); } finally { dispose(); }
  });
}
/** A first visit: sign-in mailbox loaded, `parent-work` opened, everything kept that the policy allows. */
async function firstVisit(change?: (s: Stub) => void): Promise<void> {
  const s = stub();
  change?.(s);
  await settingsWith({});
  await inRoot(async (mail) => {
    await mail.init();
    await mail.selectMailbox('parent-work');
    rememberView(PARENT, {id: s.user.accountId, storageAuthority: s.user.storageAuthority!}, {folder: 'parent-work'});
    // The tab goes away: the pending write of the folder tree is flushed.
    window.dispatchEvent(new Event('pagehide'));
    await vi.waitFor(() => expect(sidebarRows()).toHaveLength(1));
  }, s);
}
/** What a reload leaves: nothing in memory, no account, no settings; storage as it was. */
function reload(): void {
  installLinkedMailbox(null); setPrimaryMailboxAuthority(undefined); suspendAccountPreferences();
  clearLinkedMailboxCache(); clearSidebarSnapshots(); clearSettings();
}
const network = (name: string): boolean => name === 'session' || name.includes('Mailbox/get') || name.startsWith('Email/');
/** Hold every read of the record store until the returned function is called. */
function holdRecordReads(): {started: () => boolean; release: () => void} {
  const get = backend.get.bind(backend), waiting: (() => void)[] = [];
  let open = false;
  vi.spyOn(backend, 'get').mockImplementation(async (id) => { if (!open) await new Promise<void>((resolve) => { waiting.push(resolve); }); return get(id); });
  return {started: () => waiting.length > 0, release: () => { open = true; for (const go of waiting.splice(0)) go(); }};
}

let stopKept: () => void;
beforeEach(() => { sessionStorage.clear(); lists.clear(); backend.rows.clear(); listCalls.get = 0; listCalls.put = 0; listCalls.clear = 0; clearSettings(); stopKept = startKeptSettings(); });
afterEach(() => { stopKept(); vi.restoreAllMocks(); reload(); vi.clearAllMocks(); });

describe('repeat visit', () => {
  it('persists each completed first page once across startup and folder switches', async () => {
    await firstVisit();
    expect(lists.size).toBe(2);
    expect(listCalls.put).toBe(2);
  });
  it('shows the stored tree, the restored folder and its stored rows right after verification, with every other answer held', async () => {
    // The first visit's preferences request answers; the repeat visit's stays out.
    let loads = 0;
    const synced: {preferences: AccountUiPreferences; etag: string} = {preferences: {folderPinned: ['parent-work'], analyticsConsent: true}, etag: '"1"'};
    const stopPreferences = startAccountUiPreferences({load: () => ++loads === 1 ? Promise.resolve(synced) : new Promise(() => undefined), save: vi.fn()});
    try {
      await firstVisit();
      reload();
      const answerSettings = heldSettings();
      const s = stub();
      s.hold(network);
      await inRoot(async (mail) => {
        const seen: string[] = [];
        createEffect(() => { seen.push(JSON.stringify([mail.mailboxes().length, mail.selectedMailboxId(), mail.messages().map((value) => value.id)])); });
        const boot = mail.init();
        await vi.waitFor(() => expect(mail.mailboxes().map((value) => value.id)).toEqual(IDS));
        await vi.waitFor(() => expect(mail.messages().map((value) => value.id)).toEqual(['parent-work-message']));
        expect(mail.selectedMailboxId()).toBe('parent-work');
        expect(mail.listLoading()).toBe(false);
        expect(mail.firstFolderSync()).toBe('waiting');
        // Only `me` has answered. Session, the folder list and the first page are held; settings and preferences too.
        expect(s.log.filter((name) => name === 'me')).toHaveLength(1);
        expect(s.pending()).toBeGreaterThanOrEqual(1);
        expect(s.log.some((name) => name.includes('Mailbox/get'))).toBe(false);
        expect(settingsConfirmed()).toBe(false);
        // The sidebar's own preferences are shown from the kept copy, and only those.
        expect(accountUiPreferenceStatus()).toBe('loading');
        expect(accountUiPreferencesShown()).toBe(true);
        expect(accountUiPreferences()).toEqual({folderPinned: ['parent-work']});
        // The tree never showed as empty-then-inbox on the way.
        expect(seen.some((state) => state.includes('"parent-inbox",["parent-inbox-message"]'))).toBe(false);
        await answerSettings({});
        s.release();
        await boot;
        expect(mail.firstFolderSync()).toBe('ready');
        expect(mail.mailboxes().map((value) => value.id)).toEqual(IDS);
        expect(mail.messages().map((value) => value.id)).toEqual(['parent-work-message']);
      }, s);
    } finally { stopPreferences(); }
  });
  it('replaces the stored tree in place when the live list arrives: unchanged boxes keep their object', async () => {
    await firstVisit();
    reload();
    const answerSettings = heldSettings();
    const s = stub();
    s.folders = [s.folders[0]!, {...s.folders[1]!, unreadEmails: 9}, s.folders[2]!];
    s.hold(network);
    await inRoot(async (mail) => {
      const boot = mail.init();
      await vi.waitFor(() => expect(mail.mailboxes()).toHaveLength(3));
      const shown = mail.mailboxes();
      await answerSettings({});
      s.release();
      await boot;
      const live = mail.mailboxes();
      expect(live.map((value) => value.id)).toEqual(IDS);
      expect(live[0]).toBe(shown[0]);
      expect(live[1]).toBe(shown[1]);
      expect(live[2]).not.toBe(shown[2]);
      expect(live[2]!.unreadEmails).toBe(9);
    }, s);
  });
  it('control: with nothing stored the tree waits for the folder list', async () => {
    reload();
    await settingsWith({});
    const s = stub();
    s.hold((name) => name.includes('Mailbox/get'));
    await inRoot(async (mail) => {
      const boot = mail.init();
      await vi.waitFor(() => expect(s.pending()).toBe(1));
      expect(mail.mailboxes()).toEqual([]);
      s.release();
      await boot;
      expect(mail.mailboxes()).toHaveLength(3);
    }, s);
  });
});

describe('admission of the stored tree', () => {
  it.each([
    ['stored lists off', {'mail.cache.persistLists': false}],
    ['folder caching off', {'mail.cache.mailboxes': false}],
    ['caching off', {'mail.cache.enabled': false}],
  ])('takes the stored tree and rows off the screen and deletes the row when this visit confirms %s', async (_name, off) => {
    await firstVisit();
    reload();
    const answerSettings = heldSettings();
    const s = stub();
    s.hold(network);
    await inRoot(async (mail) => {
      const boot = mail.init();
      await vi.waitFor(() => expect(mail.mailboxes()).toHaveLength(3));
      await vi.waitFor(() => expect(mail.messages()).toHaveLength(1));
      await answerSettings(off);
      // Unmounted in one step; the list shows as loading until the live page answers.
      expect(mail.mailboxes()).toEqual([]);
      expect(mail.messages()).toEqual([]);
      expect(mail.listLoading()).toBe(true);
      await vi.waitFor(() => expect(sidebarRows()).toEqual([]));
      s.release();
      await boot;
      expect(mail.mailboxes().map((value) => value.id)).toEqual(IDS);
      await vi.waitFor(() => expect(mail.messages().map((value) => value.id)).toEqual(['parent-work-message']));
      // Nothing is stored again under that policy.
      window.dispatchEvent(new Event('pagehide'));
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(sidebarRows()).toEqual([]);
    }, s);
  });
  it('leaves a live tree on screen when the same confirmation arrives after it, and still deletes the row', async () => {
    await firstVisit();
    reload();
    const answerSettings = heldSettings();
    const s = stub();
    await inRoot(async (mail) => {
      await mail.init();
      expect(mail.mailboxes()).toHaveLength(3);
      expect(mail.messages()).toHaveLength(1);
      await answerSettings({'mail.cache.persistLists': false});
      expect(mail.mailboxes()).toHaveLength(3);
      expect(mail.messages()).toHaveLength(1);
      await vi.waitFor(() => expect(sidebarRows()).toEqual([]));
    }, s);
  });
  it('keeps the stored tree when the settings request fails', async () => {
    await firstVisit();
    reload();
    void loadSettings({refresh: true, fetcher: async () => { throw new Error('offline'); }});
    const s = stub();
    s.hold(network);
    await inRoot(async (mail) => {
      const boot = mail.init();
      await vi.waitFor(() => expect(mail.mailboxes()).toHaveLength(3));
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(mail.mailboxes()).toHaveLength(3);
      expect(sidebarRows()).toHaveLength(1);
      s.release();
      await boot;
    }, s);
  });
  it.each([
    ['another account id on the same authority', me('acct-other', PARENT)],
    ['the same account id under another authority', me('acct-parent', 'msa1_other_verified')],
  ])('shows nothing stored to %s', async (_name, user) => {
    await firstVisit();
    reload();
    heldSettings();
    const s = stub();
    s.user = user;
    s.hold(network);
    await inRoot(async (mail) => {
      const boot = mail.init();
      await vi.waitFor(() => expect(s.pending()).toBeGreaterThanOrEqual(1));
      await new Promise((resolve) => setTimeout(resolve, 30));
      expect(mail.me()?.accountId).toBe(user.accountId);
      expect(mail.mailboxes()).toEqual([]);
      expect(mail.messages()).toEqual([]);
      // The other account's row is not this account's to delete.
      expect(sidebarRows()).toHaveLength(1);
      s.release();
      await boot;
    }, s);
  });
  it('shows nothing when the account changes while the record is being read', async () => {
    await firstVisit();
    reload();
    heldSettings();
    const s = stub();
    s.hold(network);
    const reads = holdRecordReads();
    await inRoot(async (mail) => {
      const boot = mail.init();
      await vi.waitFor(() => expect(reads.started()).toBe(true));
      // The session ends (another sign-in follows) before the read answers.
      suspendAccountPreferences();
      reads.release();
      await new Promise((resolve) => setTimeout(resolve, 30));
      expect(mail.mailboxes()).toEqual([]);
      expect(preferenceAccount()).toBeNull();
      s.release();
      await boot.catch(() => undefined);
      expect(mail.mailboxes()).toEqual([]);
    }, s);
  });
  it('shows nothing when the account changed during the read, even if the store hands the row back', async () => {
    await firstVisit();
    reload();
    heldSettings();
    const s = stub();
    s.hold(network);
    // A store without its own owner check: the row read for the verified account is returned after the account is gone.
    const read = store.read.bind(store);
    let handBack!: () => void, reading = false;
    vi.spyOn(store, 'read').mockImplementation(async (owner) => {
      const record = await read(owner);
      reading = true;
      await new Promise<void>((resolve) => { handBack = resolve; });
      return record;
    });
    await inRoot(async (mail) => {
      const boot = mail.init();
      await vi.waitFor(() => expect(reading).toBe(true));
      suspendAccountPreferences();
      handBack();
      await new Promise((resolve) => setTimeout(resolve, 30));
      expect(mail.mailboxes()).toEqual([]);
      expect(mail.messages()).toEqual([]);
      s.release();
      await boot.catch(() => undefined);
      expect(mail.mailboxes()).toEqual([]);
    }, s);
  });
  it('does not show the stored tree when this visit already confirmed stored lists off before the record was read', async () => {
    await firstVisit();
    reload();
    const answerSettings = heldSettings();
    const s = stub();
    s.hold(network);
    const reads = holdRecordReads();
    await inRoot(async (mail) => {
      const boot = mail.init();
      await vi.waitFor(() => expect(reads.started()).toBe(true));
      // The confirmation's delete is queued behind the read, so the read still returns the row.
      await answerSettings({'mail.cache.persistLists': false});
      reads.release();
      await vi.waitFor(() => expect(sidebarRows()).toEqual([]));
      await new Promise((resolve) => setTimeout(resolve, 30));
      expect(mail.mailboxes()).toEqual([]);
      expect(mail.messages()).toEqual([]);
      s.release();
      await boot;
    }, s);
  });
  it('ignores the stored tree when the live list is on screen first', async () => {
    await firstVisit();
    reload();
    await settingsWith({});
    const s = stub();
    s.folders = s.folders.map((value) => value.id === 'parent-work' ? {...value, name: 'Renamed on the server'} : value);
    const reads = holdRecordReads();
    await inRoot(async (mail) => {
      const names: string[] = [];
      createEffect(() => { names.push(...mail.mailboxes().map((value) => value.name)); });
      await mail.init();
      expect(reads.started()).toBe(true);
      expect(mail.mailboxes().map((value) => value.name)).toContain('Renamed on the server');
      const live = mail.mailboxes();
      reads.release();
      await new Promise((resolve) => setTimeout(resolve, 30));
      expect(mail.mailboxes()).toBe(live);
      expect(names).not.toContain('parent-work');
    }, s);
  });
  it('discards a stored value that is not a valid snapshot and removes its row', async () => {
    const s0 = stub();
    await settingsWith({});
    await inRoot(async (mail) => {
      await mail.init();
      // Written through the store's own gates, with a shape this code does not accept.
      expect(await store.writeSidebar(preferenceAccount()!, {accountId: 'acct-parent', v: 2, boxes: [{id: 'x', name: 'Planted'}], at: Date.now()} as {accountId: string})).toBe(true);
      expect(sidebarRows()).toHaveLength(1);
    }, s0);
    reload();
    heldSettings();
    const s = stub();
    s.hold(network);
    await inRoot(async (mail) => {
      const boot = mail.init();
      await vi.waitFor(() => expect(sidebarRows()).toEqual([]));
      expect(mail.mailboxes()).toEqual([]);
      s.release();
      await boot;
      expect(mail.mailboxes().map((value) => value.name)).not.toContain('Planted');
    }, s);
  });
  it('writes nothing before this visit\'s settings are confirmed: no tree, no list', async () => {
    await firstVisit();
    reload();
    const answerSettings = heldSettings();
    const s = stub();
    s.folders = [...s.folders, box('parent-new')];
    const put = vi.spyOn(backend, 'put');
    const listPuts = listCalls.put;
    await inRoot(async (mail) => {
      await mail.init();
      expect(mail.mailboxes()).toHaveLength(4);
      await mail.selectMailbox('parent-new');
      window.dispatchEvent(new Event('pagehide'));
      await new Promise((resolve) => setTimeout(resolve, 30));
      expect(settingsConfirmed()).toBe(false);
      expect(put).not.toHaveBeenCalled();
      expect(listCalls.put).toBe(listPuts);
      await answerSettings({});
      window.dispatchEvent(new Event('pagehide'));
      await vi.waitFor(() => expect(put.mock.calls.some(([row]) => row.key === 'sidebar')).toBe(true));
      expect(listCalls.put).toBeGreaterThan(listPuts);
    }, s);
  });
});

describe('sign-out', () => {
  it('deletes the stored tree with the session and leaves the encrypted list store as it is left today', async () => {
    await firstVisit();
    reload();
    await settingsWith({});
    const s = stub();
    await inRoot(async (mail) => {
      await mail.init();
      const before = lists.size, clears = listCalls.clear;
      expect(before).toBeGreaterThan(0);
      await mail.logout();
      // The bootstrap rows (kept settings, folder tree, Settings sections) are deleted at sign-out.
      await vi.waitFor(() => expect(backend.rows.size).toBe(0));
      // Recorded behaviour of list snapshots, not changed here: sign-out clears memory and the
      // tab's restore state; the encrypted list store is not purged and is read again only
      // after the same account is verified.
      expect(listCalls.clear).toBe(clears);
      expect(lists.size).toBe(before);
      expect(mail.mailboxes()).toEqual([]);
      expect(mail.messages()).toEqual([]);
    }, s);
  });
});

describe('clear offline data', () => {
  it('deletes every bootstrap row of the account: kept settings, folder tree and every stored Settings section', async () => {
    await firstVisit();
    reload();
    await settingsWith({});
    const s = stub();
    await inRoot(async (mail) => {
      await mail.init();
      const owner = preferenceAccount()!;
      expect(await store.writeSettings(owner, {'appearance.density': {value: 'compact', source: 'user', locked: false}})).toBe(true);
      expect(await store.writeSection(owner, 'labels', [{id: 'l1'}])).toBe(true);
      expect(await store.writeSection(owner, 'signatures', [{id: 's1'}])).toBe(true);
      const keys = new Set([...backend.rows.values()].map((row) => row.key));
      for (const key of ['settings', 'sidebar', 'section:labels', 'section:signatures']) expect(keys.has(key)).toBe(true);
      // What Settings > Offline "Clear offline data" sends once the read cache is purged.
      window.dispatchEvent(new CustomEvent('mw:offline-purge'));
      // The whole store is enumerated: no row of any kind is left.
      await vi.waitFor(() => expect([...backend.rows.values()]).toEqual([]));
    }, s);
  });
});

it('sanitizes a restored message once and ignores HTML kept by earlier releases', async () => {
  const s = stub();
  const {NetworkError} = await import('../../api/client.ts');
  const sanitizer = await import('../../sanitize/index.ts');
  await settingsWith({'mail.cache.keepIndefinitely': true});
  await inRoot(async mail => {
    await mail.init();
    const id = 'restored-message';
    const key = JSON.stringify([s.user.storageAuthority, s.user.accountId, 'message', JSON.stringify(['message', id])]);
    lists.set(key, {kind: 'message', html: 'old', email: {id, keywords: {$seen: true}, htmlBody: [{partId: '1'}], bodyValues: {'1': {value: '<b>body</b>'}}}});
    const strip = vi.spyOn(sanitizer, 'sanitizeStrip').mockResolvedValue('fresh');
    try {
      vi.mocked(s.client.jmap).mockRejectedValueOnce(new NetworkError('offline'));
      await mail.openMessage(id);
      expect(mail.sanitizedHtml()).toBe('fresh');
      expect(strip).toHaveBeenCalledExactlyOnceWith('<b>body</b>');
    } finally { strip.mockRestore(); }
  }, s);
});
