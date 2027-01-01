import {createSentRecipients} from '../sentRecipients.ts';
import {ApiError,NetworkError,type JmapCallOptions} from '../../api/client.ts';
import {onMessagesMoved} from '../moveEvents.ts';
import {onMessagesTrashed} from '../trashEvents.ts';
import { clearSanitizeCache } from '../../sanitize/index.ts';
import {resolveSender} from '../../api/senderResolution.ts';
import { suspendAccountPreferences } from '../../api/accountPreferenceLifecycle.ts';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot, createComputed } from 'solid-js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createMailSlice, extractHtmlBody, type MailSlice } from './mail.ts';
import { clearSettings, loadSettings, type Fetcher } from '../../api/settings.ts';
import type { SliceContext } from './context.ts';
import { isolate } from '../../i18n/index.ts';
import {toast as toastStore,toasts} from '../../components/toast/toast.ts';
import * as draftStore from '../../components/compose/drafts-store.ts';
import { listDrafts, saveDraft } from '../../components/compose/drafts-store.ts';
import type { Client, Me } from '../../api/client.ts';
import {
  CAP_MAIL,
  type Email,
  type JmapRequest,
  type JmapResponse,
  type JmapSession,
  type Mailbox,
  type EmailBodyPart,
} from '../../api/jmap-types.ts';

const folderPreferences=vi.hoisted(()=>({value:{} as Record<string,unknown>}));
vi.mock('../../api/accountPreferences.ts',async importOriginal=>({...await importOriginal<typeof import('../../api/accountPreferences.ts')>(),accountUiPreferences:()=>folderPreferences.value}));
beforeEach(()=>{folderPreferences.value={};});
vi.mock('../../api/senderResolution.ts',()=>({resolveSender:vi.fn()}));
// t94: the per-sender overrides live on the server; these tests stub that API.
vi.mock('../../api/focusedSenders.ts',()=>({loadFocusedSenders:vi.fn(async()=>[]),saveFocusedSender:vi.fn(async()=>undefined),importFocusedSenders:vi.fn(async()=>[])}));
import {saveFocusedSender} from '../../api/focusedSenders.ts';

// ── fixtures ────────────────────────────────────────────────────────────────
const MAILBOXES: Mailbox[] = [
  { id: 'inbox', name: 'Inbox', parentId: null, role: 'inbox', sortOrder: 0, totalEmails: 0, unreadEmails: 0 },
  { id: 'archive', name: 'Archive', parentId: null, role: 'archive', sortOrder: 1, totalEmails: 0, unreadEmails: 0 },
  { id: 'trash', name: 'Trash', parentId: null, role: 'trash', sortOrder: 2, totalEmails: 0, unreadEmails: 0 },
  { id: 'junk', name: 'Spam', parentId: null, role: 'junk', sortOrder: 3, totalEmails: 0, unreadEmails: 0 },
];

/** A complete `EmailBodyPart` — the JMAP shape requires blobId + size. */
function part(partId: string, type: string): EmailBodyPart {
  return { partId, blobId: `b-${partId}`, size: 1, type };
}

function email(id: string, over: Partial<Email> = {}): Email {
  return {
    id,
    mailboxIds: { inbox: true },
    from: [{ name: null, email: `${id}@example.org` }],
    to: [{ name: null, email: 'me@example.org' }],
    subject: `Subject ${id}`,
    receivedAt: '2026-01-01T00:00:00Z',
    preview: `preview ${id}`,
    keywords: {},
    ...over,
  };
}

const SESSION: JmapSession = {
  capabilities: {},
  accounts: { acct1: { name: 'T', isPersonal: true, isReadOnly: false, accountCapabilities: {} } },
  primaryAccounts: { [CAP_MAIL]: 'acct1' },
  username: 'me@example.org',
  apiUrl: '/jmap/api',
  downloadUrl: '/d',
  uploadUrl: '/u',
  eventSourceUrl: '/e',
  state: 's0',
};

/** A fake JMAP client whose inbox listing returns `seed()`. */
function makeClient(
  seed: () => Email[],
  boxes: Mailbox[] = MAILBOXES,
): { client: Client; jmap: ReturnType<typeof vi.fn> } {
  const jmap = vi.fn(async (body: JmapRequest): Promise<JmapResponse> => {
    const names = body.methodCalls.map((c) => c[0]);
    if (names.includes('Mailbox/get')) {
      return { methodResponses: body.methodCalls.map(call => call[0] === 'Mailbox/get'
        ? ['Mailbox/get', { accountId: 'acct1', state: 's', list: boxes, notFound: [] }, call[2]]
        : [call[0], { accountId: 'acct1' }, call[2]]), sessionState: 's' };
    }
    const subUpdate = body.methodCalls.find((c) => c[0] === 'EmailSubmission/set' && 'update' in (c[1] as object));
    if (subUpdate !== undefined) {
      const ids = Object.keys((subUpdate[1] as { update: Record<string, unknown> }).update);
      return { methodResponses: [['EmailSubmission/set', { accountId: 'acct1', updated: Object.fromEntries(ids.map((id) => [id, null])) }, subUpdate[2]]], sessionState: 's' };
    }
    if (names.includes('EmailSubmission/set')) {
      return {
        methodResponses: [
          ['Email/set', { accountId: 'acct1', created: { draft: { id: 'draft1' } }, notCreated: null }, 'set'],
          ['EmailSubmission/set', { accountId: 'acct1', created: { send: { id: 'sub1' } }, notCreated: null }, 'submit'],
        ],
        sessionState: 's',
      };
    }
    if (names.includes('Email/get')) {
      return {
        methodResponses: [
          ['Email/query', { accountId: 'acct1', ids: seed().map((e) => e.id) }, 'q'],
          ['Email/get', { accountId: 'acct1', state: 's', list: seed(), notFound: [] }, 'g'],
        ],
        sessionState: 's',
      };
    }
    // Email/set mutations + EmailSubmission cancel: echo an empty ok per call.
    return { methodResponses: body.methodCalls.map((c) => [c[0], {}, c[2]] as JmapResponse['methodResponses'][number]), sessionState: 's' };
  });
  const client: Client = {
    login: vi.fn(async (): Promise<Me> => ({ username: 'me@example.org', accountId: 'acct1' })),
    logout: vi.fn(async () => undefined),
    me: vi.fn(async (): Promise<Me> => ({ username: 'me@example.org', accountId: 'acct1' })),
    session: vi.fn(async () => SESSION),
    jmap,
    sanitize: vi.fn(async (h: string) => h),
    onNetwork: vi.fn(() => () => undefined),
  };
  return { client, jmap };
}

async function withInbox(
  seed: Email[],
  run: (mail: MailSlice, ctx: { toast: ReturnType<typeof vi.fn>; jmap: ReturnType<typeof vi.fn>; client: Client; setSeed: (e: Email[]) => void }) => Promise<void>,
): Promise<void> {
  let current = seed;
  const { client, jmap } = makeClient(() => current);
  const toast = vi.fn();
  const ctx: SliceContext = { client, showToast: toast };
  await createRoot(async (dispose) => {
    const mail = createMailSlice(ctx);
    await mail.login({ username: 'me@example.org', password: 'p' });
    await run(mail, { toast, jmap, client, setSeed: (e) => (current = e) });
    dispose();
  });
}

/**
 * As `withInbox`, but with the OPTIONAL `SliceContext` seams populated — the
 * offline queue, the offline search, and the peer-tab broadcast. A slice built
 * without them takes the direct/online path, which is what every test above
 * exercises; these are the branches that only exist once `store.ts` wires the
 * offline slice in. (t19-e12)
 */
async function withDeps(
  seed: Email[],
  deps: Omit<SliceContext, 'client' | 'showToast'>,
  run: (
    mail: MailSlice,
    ctx: {
      toast: ReturnType<typeof vi.fn>;
      jmap: ReturnType<typeof vi.fn>;
      client: Client;
      setSeed: (e: Email[]) => void;
    },
  ) => Promise<void>,
): Promise<void> {
  let current = seed;
  const { client, jmap } = makeClient(() => current);
  const toast = vi.fn();
  const ctx: SliceContext = { client, showToast: toast, ...deps };
  await createRoot(async (dispose) => {
    const mail = createMailSlice(ctx);
    await mail.login({ username: 'me@example.org', password: 'p' });
    await run(mail, { toast, jmap, client, setSeed: (e) => (current = e) });
    dispose();
  });
}

/** Boot a slice against an account whose mailbox list is missing some roles. */
async function withBoxes(
  seed: Email[],
  boxes: Mailbox[],
  run: (mail: MailSlice, ctx: { toast: ReturnType<typeof vi.fn> }) => Promise<void>,
): Promise<void> {
  const { client } = makeClient(() => seed, boxes);
  const toast = vi.fn();
  await createRoot(async (dispose) => {
    const mail = createMailSlice({ client, showToast: toast });
    await mail.login({ username: 'me@example.org', password: 'p' });
    await run(mail, { toast });
    dispose();
  });
}

/** Mailboxes minus the named roles, to drive the refusal paths. */
function withoutRoles(...roles: string[]): Mailbox[] {
  return MAILBOXES.filter((m) => !roles.includes(m.role ?? ''));
}

// ── tests ───────────────────────────────────────────────────────────────────
describe('mail slice — list + pins', () => {
  it('clears stale Drafts counters after a live empty listing, including after a folder refresh', async () => {
    const drafts:Mailbox={...MAILBOXES[0]!,id:'d',name:'Drafts',role:'drafts',totalEmails:2,unreadEmails:1};
    const {client,jmap}=makeClient(()=>[],[...MAILBOXES,drafts]);
    const original=jmap.getMockImplementation()!;
    let confirmed=false;
    jmap.mockImplementation(async (request:JmapRequest)=>{
      const response=await original(request) as JmapResponse;
      const query=response.methodResponses.find(call=>call[0]==='Email/query');
      if(query&&confirmed)Object.assign(query[1],{total:0,position:0});
      return response;
    });
    await createRoot(async dispose=>{
      const mail=createMailSlice({client,showToast:vi.fn()});
      await mail.login({username:'me@example.org',password:'p'});
      const folder=()=>mail.mailboxes().find(box=>box.id==='d');
      await mail.selectMailbox('d');
      expect(folder()?.totalEmails).toBe(2);
      confirmed=true;
      await mail.refreshFolders();
      expect(folder()).toMatchObject({totalEmails:0,unreadEmails:0});
      dispose();
    });
  });

  it('ignores a draft save count that arrives after the discard refresh',async()=>{
    await withInbox([],async(mail,{jmap})=>{
      const response=(n:number):JmapResponse=>({methodResponses:[['Mailbox/get',{accountId:'acct1',state:String(n),
        list:[...MAILBOXES,{...MAILBOXES[0],id:'d',role:'drafts',totalEmails:n}],notFound:[]},'c0']],sessionState:'s'});
      let finish!:(value:JmapResponse)=>void;
      jmap.mockImplementationOnce(()=>new Promise<JmapResponse>(resolve=>{finish=resolve;}));
      const saving=mail.refreshFolders();
      await vi.waitFor(()=>expect(finish).toBeDefined());
      jmap.mockResolvedValueOnce(response(0));
      await mail.refreshFolders();
      finish(response(1));
      await saving;
      expect(mail.mailboxes().find(box=>box.id==='d')?.totalEmails).toBe(0);
    });
  });

  it('publishes one list snapshot per bulk keyword change and one for refused rows',async()=>{
    const seed=Array.from({length:200},(_,i)=>email('id'+i));
    await withInbox(seed,async(mail,{jmap})=>{
      const untouched=mail.messages()[199];
      const updates:number[]=[];
      const stop = createRoot(dispose => {
        createComputed(()=>{updates.push(mail.messages().filter(row=>row.keywords?.['$seen']).length);});
        return dispose;
      });
      jmap.mockResolvedValueOnce({methodResponses:[['Email/set',{notUpdated:{id1:{type:'forbidden'},id5:{type:'notFound'}}},'set']],sessionState:'s'});
      try {
        await mail.markRead(seed.slice(0,100).map(row=>row.id),true);
      } finally {
        stop();
      }
      expect(updates).toEqual([0,100,98]);
      expect(mail.messages()[199]).toBe(untouched);
      expect(mail.messages()[1]?.keywords?.['$seen']).toBeUndefined();
      expect(mail.messages()[2]?.keywords?.['$seen']).toBe(true);
    });
  });
  it('rolls back only the failed keyword when another write succeeded meanwhile',async()=>{
    await withInbox([email('a'),email('b')],async(mail,{jmap})=>{
      let release!:(r:JmapResponse)=>void;
      jmap.mockImplementationOnce(()=>new Promise<JmapResponse>(resolve=>{release=resolve;}));
      const pending=mail.markRead(['a','b'],true);
      await mail.flagMessage('a',true);
      release({methodResponses:[['Email/set',{notUpdated:{a:{type:'forbidden'}}},'set']],sessionState:'s'});
      await pending;
      expect(mail.messages()[0]?.keywords).toEqual({$flagged:true});
      expect(mail.messages()[1]?.keywords).toEqual({$seen:true});
      jmap.mockClear();
      await mail.undoNow();
      const write=(jmap.mock.calls[0]?.[0] as JmapRequest).methodCalls.find(call=>call[0]==='Email/set');
      expect(Object.keys(write![1]['update'] as object)).toEqual(['b']);
    });
  });
  it('loads the inbox on login', async () => {
    await withInbox([email('a'), email('b')], async (mail) => {
      expect(mail.messages().map((m) => m.id)).toEqual(['a', 'b']);
      expect(mail.selectedMailboxId()).toBe('inbox');
    });
  });

  it('floats pinned messages to the top, preserving order otherwise', async () => {
    await withInbox([email('a'), email('b', { pinned: true }), email('c')], async (mail) => {
      expect(mail.visibleMessages().map((m) => m.id)).toEqual(['b', 'a', 'c']);
    });
  });

  it('pinMessage reorders and offers an undo that reverts', async () => {
    await withInbox([email('a'), email('b')], async (mail) => {
      await mail.pinMessage('b', true);
      expect(mail.visibleMessages()[0]!.id).toBe('b');
      expect(mail.pendingUndo()?.label).toContain('Pinned message');
      expect(mail.pendingUndo()?.label).toContain('Subject b');
      await mail.undoNow();
      expect(mail.visibleMessages().map((m) => m.id)).toEqual(['a', 'b']);
    });
  });
});

describe('mail slice — tags', () => {
  it('applyTag adds the keyword and undo removes it', async () => {
    await withInbox([email('a')], async (mail) => {
      await mail.applyTag('a', 'work');
      expect(mail.messages()[0]!.keywords?.['work']).toBe(true);
      expect(mail.pendingUndo()?.label).toBe('Label added');
      await mail.undoNow();
      expect(mail.messages()[0]!.keywords?.['work']).toBeUndefined();
    });
  });

  it('removeTag deletes the keyword and undo restores it', async () => {
    await withInbox([email('a', { keywords: { work: true } })], async (mail) => {
      await mail.removeTag('a', 'work');
      expect(mail.messages()[0]!.keywords?.['work']).toBeUndefined();
      await mail.undoNow();
      expect(mail.messages()[0]!.keywords?.['work']).toBe(true);
    });
  });
});

describe('mail slice — snooze', () => {
  it('hides a snoozed message from the visible list and resurfaces on unsnooze', async () => {
    await withInbox([email('a'), email('b')], async (mail) => {
      const future = new Date(Date.now() + 3_600_000).toISOString();
      await mail.snoozeMessage('a', future);
      expect(mail.visibleMessages().map((m) => m.id)).toEqual(['b']);
      expect(mail.snoozedMessages().map((m) => m.id)).toEqual(['a']);
      await mail.unsnoozeMessage('a');
      expect(mail.visibleMessages().map((m) => m.id)).toContain('a');
    });
  });

  it('treats an elapsed snooze time as visible again', async () => {
    const past = new Date(Date.now() - 1000).toISOString();
    await withInbox([email('a', { snoozedUntil: past })], async (mail) => {
      expect(mail.visibleMessages().map((m) => m.id)).toEqual(['a']);
    });
  });
});

describe('mail slice — sweep', () => {
  const bulk = [
    email('m1', { from: [{ name: null, email: 'news@shop.example' }], receivedAt: '2026-03-01T00:00:00Z' }),
    email('m2', { from: [{ name: null, email: 'news@shop.example' }], receivedAt: '2026-02-01T00:00:00Z' }),
    email('m3', { from: [{ name: null, email: 'news@shop.example' }], receivedAt: '2026-01-01T00:00:00Z' }),
    email('keep', { from: [{ name: null, email: 'friend@example.org' }] }),
  ];

  it('previews all mail from a sender', async () => {
    await withInbox(bulk, async (mail) => {
      expect(mail.sweepPreview('news@shop.example', 'all').map((m) => m.id)).toEqual(['m1', 'm2', 'm3']);
    });
  });

  it('keep-latest previews everything but the newest', async () => {
    await withInbox(bulk, async (mail) => {
      expect(mail.sweepPreview('news@shop.example', 'keep-latest').map((m) => m.id)).toEqual(['m2', 'm3']);
    });
  });

  it('executes a sweep, removing the victims, and undo restores them', async () => {
    await withInbox(bulk, async (mail,{jmap}) => {
      const writes=()=>jmap.mock.calls.flatMap(([body])=>(body as JmapRequest).methodCalls.filter(call=>call[0]==='Email/set'));
      await mail.executeSweep('news@shop.example', 'all');
      expect(writes()).toHaveLength(1);
      expect(Object.keys(writes()[0]![1]['update'] as object)).toEqual(['m1','m2','m3']);
      expect(mail.messages().map((m) => m.id)).toEqual(['keep']);
      expect(mail.pendingUndo()?.label).toContain('Swept 3');
      await mail.undoNow();
      expect(writes()).toHaveLength(2);
      expect(mail.messages().map((m) => m.id)).toEqual(['m1', 'm2', 'm3', 'keep']);
    });
  });

  it('uses one undo across bounded sweep requests and preserves rows rejected by the server',async()=>{
    const seed=Array.from({length:5002},(_,i)=>email('msg'+i,{from:[{name:null,email:'news@shop.example'}]}));
    await withInbox(seed,async(mail,{jmap})=>{
      jmap.mockClear();
      const writes=()=>jmap.mock.calls.flatMap(([body])=>(body as JmapRequest).methodCalls.filter(call=>call[0]==='Email/set')
        .map(call=>Object.keys(call[1]['update'] as object).length));
      jmap.mockResolvedValueOnce({methodResponses:[['Email/set',{notUpdated:{msg2:{type:'forbidden'}}},'set']],sessionState:'s'});
      await mail.executeSweep('news@shop.example','all');
      expect(writes()).toEqual([5000,2]);
      expect(mail.messages().map(row=>row.id)).toEqual(['msg2']);
      await mail.undoNow();
      expect(writes()).toEqual([5000,2,5000,1]);
      const batches=jmap.mock.calls.map(([body])=>(body as JmapRequest).methodCalls)
        .filter(calls=>calls.some(([method])=>method==='Email/set'));
      expect(batches.map(calls=>calls.filter(([method])=>method==='Mailbox/get').length)).toEqual([0,1,0,1]);
      expect(mail.messages().map(row=>row.id)).toEqual(seed.map(row=>row.id));
    });
  });
  it('block strategy records the sender in the blocklist', async () => {
    await withInbox(bulk, async (mail) => {
      await mail.executeSweep('news@shop.example', 'block');
      expect(mail.blockedSenders()).toContain('news@shop.example');
    });
  });
});

describe('mail slice — focused / unified inbox', () => {
  it('splits bulk senders into Other by heuristic', async () => {
    const seed = [
      email('person', { from: [{ name: 'A Person', email: 'a@example.org' }] }),
      email('news', { from: [{ name: null, email: 'newsletter@shop.example' }] }),
    ];
    await withInbox(seed, async (mail) => {
      expect(mail.focusedMessages().map((m) => m.id)).toEqual(['person']);
      expect(mail.otherMessages().map((m) => m.id)).toEqual(['news']);
    });
  });

  it('listMessages shows everything until the mail.focusedInbox preference is on (t73)', async () => {
    const seed = [
      email('person', { from: [{ name: 'A Person', email: 'a@example.org' }] }),
      email('news', { from: [{ name: null, email: 'newsletter@shop.example' }] }),
    ];
    const focused = (entry: Record<string, unknown> | null) => loadSettings({
      refresh: true,
      fetcher: (async () => new Response(JSON.stringify({ settings: entry ? { 'mail.focusedInbox': entry } : {} }), { status: 200 })) as Fetcher,
    });
    try {
      await withInbox(seed, async (mail) => {
        expect(mail.focusedInbox()).toBe(false);
        expect(mail.focusedInboxShown()).toBe(false);
        expect(mail.listMessages().map((m) => m.id)).toEqual(['person', 'news']);
        await focused({ value: false, source: 'default', locked: false });
        expect(mail.listMessages().map((m) => m.id)).toEqual(['person', 'news']);
        await focused({ value: true, source: 'user', locked: false });
        expect(mail.focusedInboxShown()).toBe(true);
        expect(mail.listMessages().map((m) => m.id)).toEqual(['person']);
        mail.setInboxTab('other');
        expect(mail.listMessages().map((m) => m.id)).toEqual(['news']);
      });
    } finally {
      clearSettings();
    }
  });

  it('setFocusedInbox stores the preference and does nothing while an administrator locks it (t73)', async () => {
    const puts: Array<{ url: string; body: unknown }> = [];
    const load = (locked: boolean) => loadSettings({
      refresh: true,
      fetcher: (async (url: string, init?: RequestInit) => {
        if (init?.method === 'PUT') {
          puts.push({ url, body: JSON.parse(String(init.body)) });
          return new Response(JSON.stringify({ value: true, source: 'user', locked: false }), { status: 200 });
        }
        return new Response(JSON.stringify({ settings: { 'mail.focusedInbox': { value: false, source: locked ? 'global' : 'default', locked } } }), { status: 200 });
      }) as Fetcher,
    });
    try {
      await withInbox([email('person')], async (mail) => {
        await load(true);
        mail.setFocusedInbox(true);
        await Promise.resolve();
        expect(puts).toEqual([]);
        expect(mail.focusedInbox()).toBe(false);
        await load(false);
        mail.setFocusedInbox(true);
        await vi.waitFor(() => expect(mail.focusedInbox()).toBe(true));
        expect(puts).toHaveLength(1);
        expect(puts[0]!.url).toMatch(/\/api\/settings\/mail\.focusedInbox$/);
        expect(puts[0]!.body).toEqual({ value: true });
      });
    } finally {
      clearSettings();
    }
  });

  it('the server decision (mailwomanFocus) wins over the keyword heuristic (t94)', async () => {
    const seed = [
      email('list', { from: [{ name: 'Ana', email: 'ana@example.net' }], mailwomanFocus: { tab: 'other', reason: 'listHeader', header: 'list-id' } }),
      email('known', { from: [{ name: null, email: 'notifications@team.example' }], mailwomanFocus: { tab: 'focused', reason: 'contact' } }),
      email('plain', { from: [{ name: null, email: 'newsletter@shop.example' }] }),
    ];
    await withInbox(seed, async (mail) => {
      expect(mail.focusedMessages().map((m) => m.id)).toEqual(['known']);
      expect(mail.otherMessages().map((m) => m.id)).toEqual(['list', 'plain']);
    });
  });

  it('Always move to Focused moves every message from the sender at once and undo restores it (t94)', async () => {
    vi.mocked(saveFocusedSender).mockClear();
    const seed = [
      email('n1', { from: [{ name: null, email: 'Newsletter@Shop.example' }] }),
      email('n2', { from: [{ name: null, email: 'newsletter@shop.example' }], mailwomanFocus: { tab: 'other', reason: 'listHeader' } }),
      email('p', { from: [{ name: null, email: 'a@example.org' }] }),
    ];
    await withInbox(seed, async (mail) => {
      expect(mail.otherMessages().map((m) => m.id)).toEqual(['n1', 'n2']);
      const moving = mail.alwaysMoveSender('newsletter@shop.example', 'focused');
      // Moved before the server answers.
      expect(mail.focusedMessages().map((m) => m.id)).toEqual(['n1', 'n2', 'p']);
      await moving;
      expect(vi.mocked(saveFocusedSender)).toHaveBeenCalledWith('newsletter@shop.example', 'focused');
      expect(mail.senderFocus('NEWSLETTER@shop.example')).toBe('focused');
      expect(mail.focusedSenders().map((r) => [r.email, r.tab])).toEqual([['newsletter@shop.example', 'focused']]);
      expect(mail.pendingUndo()?.label).toBe('Messages from newsletter@shop.example now go to Focused.');
      await mail.undoNow();
      expect(vi.mocked(saveFocusedSender)).toHaveBeenLastCalledWith('newsletter@shop.example', null);
      expect(mail.otherMessages().map((m) => m.id)).toEqual(['n1', 'n2']);
      expect(mail.senderFocus('newsletter@shop.example')).toBeUndefined();
    });
  });

  it('a refused save puts the messages back and says so (t94)', async () => {
    vi.mocked(saveFocusedSender).mockRejectedValueOnce(new Error('503'));
    await withInbox([email('p', { from: [{ name: null, email: 'a@example.org' }] })], async (mail) => {
      await mail.alwaysMoveSender('a@example.org', 'other');
      expect(mail.focusedMessages().map((m) => m.id)).toEqual(['p']);
      expect(mail.senderFocus('a@example.org')).toBeUndefined();
      expect(mail.pendingUndo()).toBeNull();
    });
  });
});

describe('mail slice — undo-send', () => {
  beforeEach(() => localStorage.clear());

  it('learns direct recipients but waits for Sent for recallable submissions',async()=>{
    await withInbox([email('a')],async(mail,{jmap})=>{
      await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{}}))});
      const history=mail.recipientHistory(createSentRecipients);
      const send={to:'June Rivera <june@example.org>',cc:'copy@example.org',subject:'Hi',htmlBody:'<p>x</p>',holdSeconds:0};
      await mail.sendMessage(send);
      expect(history.people()).toEqual([]);
      const accepted=()=>jmap.mockResolvedValueOnce({methodResponses:[
        ['Email/set',{accountId:'acct1',created:{draft:{id:'draft1'}}},'set'],
        ['EmailSubmission/set',{accountId:'acct1',created:null,notCreated:null},'submit'],
      ],sessionState:'s'});
      accepted();
      await mail.sendMessage({...send,skipSentCopy:true});
      expect(history.people()).toEqual([]);
      accepted();
      await mail.sendMessage(send);
      expect(history.people()).toEqual([{name:'June Rivera',email:'june@example.org'},{name:null,email:'copy@example.org'}]);
    });
  });

  it('sending shows a Cancel toast; cancel calls EmailSubmission/set canceled', async () => {
    await withInbox([email('a')], async (mail, { jmap }) => {
      await mail.sendMessage({ to: 'you@example.org', subject: 'Hi', htmlBody: '<p>x</p>', holdSeconds: 10 });
      const undo = mail.pendingUndo();
      expect(undo?.label).toBe('Message queued — sends in');
      expect(undo?.actionLabel).toBe('Undo');

      jmap.mockClear();
      await mail.undoNow();
      const cancelCall = jmap.mock.calls.find((call) => {
        const body = call[0] as JmapRequest;
        return body.methodCalls.some((c) => c[0] === 'EmailSubmission/set' && 'update' in c[1]);
      });
      expect(cancelCall).toBeDefined();
    });
  });

  it('send-later shows a scheduled toast, not an undo window', async () => {
    toastStore.clear();
    await withInbox([email('a')], async (mail) => {
      await mail.sendMessage({
        to: 'you@example.org',
        subject: 'Later',
        htmlBody: '<p>x</p>',
        sendAt: new Date(Date.now() + 3_600_000).toISOString(),
      });
      expect(mail.pendingUndo()).toBeNull();
      expect(toasts()).toEqual(expect.arrayContaining([expect.objectContaining({tone:'success',message:'Scheduled to send',testId:'notification-queued'})]));
    });
  });
});

/** The compose+submit requests among everything the fake client was handed. */
function sendRequests(jmap: ReturnType<typeof vi.fn>): JmapRequest[] {
  return jmap.mock.calls
    .map((call) => call[0] as JmapRequest)
    .filter((r) => r.methodCalls.some((c) => c[0] === 'EmailSubmission/set' && 'create' in c[1]));
}

/** The whole request `sendMessage` builds for the test inbox (no Drafts or Sent
 *  folder, so the draft is held in the selected mailbox and nothing is moved). */
function expectedSend(over: {
  to: unknown;
  rcptTo: unknown;
  body?: string;
  send?: Record<string, unknown>;
}): JmapRequest['methodCalls'] {
  return [
    [
      'Email/set',
      {
        accountId: 'acct1',
        create: {
          draft: {
            mailboxIds: { inbox: true },
            keywords: { $draft: true, $seen: true },
            from: [{ name: null, email: 'me@example.org' }],
            to: over.to,
            subject: 'Hi',
            htmlBody: [{ partId: 'body', type: 'text/html' }],
            bodyValues: { body: { value: over.body ?? '<p>x</p>' } },
          },
        },
      },
      'set',
    ],
    [
      'EmailSubmission/set',
      {
        accountId: 'acct1',
        create: {
          send: {
            emailId: '#draft',
            envelope: { mailFrom: { email: 'me@example.org' }, rcptTo: over.rcptTo },
            ...(over.send ?? { mailwomanHoldSeconds: 10 }),
          },
        },
      },
      'submit',
    ],
  ];
}

describe('mail slice — what a send puts on the wire', () => {
  beforeEach(() => localStorage.clear());

  it('addresses a display-name recipient by name in To and by bare address in rcptTo', async () => {
    await withInbox([email('a')], async (mail, { jmap }) => {
      jmap.mockClear();
      await mail.sendMessage({
        to: 'Alice Example <alice@example.org>, bob@example.org',
        subject: 'Hi',
        htmlBody: '<p>x</p>',
      });
      const sends = sendRequests(jmap);
      expect(sends).toHaveLength(1);
      expect(sends[0]!.methodCalls).toEqual(
        expectedSend({
          to: [
            { name: 'Alice Example', email: 'alice@example.org' },
            { name: null, email: 'bob@example.org' },
          ],
          rcptTo: [{ email: 'alice@example.org' }, { email: 'bob@example.org' }],
        }),
      );
    });
  });

  it('uses a one-message alias without changing or submitting the selected native identity', async () => {
    vi.mocked(resolveSender).mockResolvedValue({email:'alias@example.org',identityId:null,authority:'upstream'});
    await withInbox([email('a')],async(mail,{jmap})=>{
      jmap.mockClear();
      await mail.sendMessage({to:'you@example.org',subject:'Alias',htmlBody:'<p>x</p>',fromOverride:'alias@example.org',identity:{id:'old-id',name:'Old',email:'me@example.org',replyTo:null,signatureHtml:null,signatureText:null,sentMailboxId:null}});
      const request=sendRequests(jmap)[0]!;
      const draft=(request.methodCalls[0]![1]['create'] as Record<string,Record<string,unknown>>)['draft']!;
      expect(draft.from).toEqual([{name:null,email:'alias@example.org'}]);
      const submission=(request.methodCalls[1]![1]['create'] as Record<string,Record<string,unknown>>)['send']!;
      expect(submission.identityId).toBeUndefined();
      expect(submission.envelope).toMatchObject({mailFrom:{email:'alias@example.org'}});
    });
  });

  it('stops before creating an email when the typed sender is refused', async () => {
    vi.mocked(resolveSender).mockRejectedValue(new Error('forbiddenFrom'));
    await withInbox([email('a')],async(mail,{jmap})=>{
      jmap.mockClear();
      await expect(mail.sendMessage({to:'you@example.org',subject:'Alias',htmlBody:'',fromOverride:'other@example.org'})).rejects.toThrow('forbiddenFrom');
      expect(sendRequests(jmap)).toHaveLength(0);
    });
  });

  it('uses the verified provider ID for a saved profile and keeps the configured display name', async () => {
    await withInbox([email('a')], async (mail, { jmap }) => {
      jmap.mockClear();
      await mail.sendMessage({
        to: 'you@example.org', subject: 'Work reply', htmlBody: '<p>Already signed</p>',
        identity: {
          id: 'saved-work', submissionIdentityId: 'provider-1', name: 'Work team',
          email: 'alias@example.org', replyTo: null, signatureHtml: null, signatureText: null, sentMailboxId: null,
        },
      });
      const request = sendRequests(jmap)[0]!;
      const emailCreate = request.methodCalls[0]![1]['create'] as Record<string, Record<string, unknown>>;
      const submissionCreate = request.methodCalls[1]![1]['create'] as Record<string, Record<string, unknown>>;
      expect(emailCreate['draft']?.['from']).toEqual([{ name: 'Work team', email: 'alias@example.org' }]);
      expect(submissionCreate['send']?.['identityId']).toBe('provider-1');
    });
  });

  it('honors a sender resolution refusal for a saved profile without a provider identity ID', async () => {
    vi.mocked(resolveSender).mockRejectedValue(new Error('forbiddenFrom'));
    await withInbox([email('a')], async (mail, { jmap }) => {
      jmap.mockClear();
      await expect(mail.sendMessage({
        to: 'you@example.org', subject: 'Work reply', htmlBody: '<p>x</p>',
        identity: {
          id: 'saved-work', submissionIdentityId: null, name: 'Work team',
          email: 'alias@example.org', replyTo: null, signatureHtml: null, signatureText: null, sentMailboxId: null,
        },
      })).rejects.toThrow('forbiddenFrom');
      expect(resolveSender).toHaveBeenLastCalledWith('alias@example.org', expect.anything());
      expect(sendRequests(jmap)).toHaveLength(0);
    });
  });

  it('leaves authorization of a saved From to the mail server when the resolver defers it', async () => {
    vi.mocked(resolveSender).mockResolvedValue({email:'alias@example.org',identityId:null,authority:'upstream'});
    await withInbox([email('a')], async (mail, { jmap, toast }) => {
      jmap.mockClear();
      toast.mockClear();
      jmap.mockImplementationOnce(async () => ({
        sessionState:'s',
        methodResponses:[
          ['Email/set',{accountId:'acct1',created:{draft:{id:'draft1'}}},'set'],
          ['EmailSubmission/set',{accountId:'acct1',notCreated:{send:{type:'forbiddenFrom',description:'From address refused'}}},'submit'],
        ],
      }));
      await expect(mail.sendMessage({
        to:'you@example.org',subject:'Work reply',htmlBody:'<p>Text</p>',
        identity:{
          id:'saved-work',submissionIdentityId:null,name:'Work team',
          email:'alias@example.org',replyTo:'replies@example.org',signatureHtml:null,signatureText:null,sentMailboxId:null,
        },
      })).rejects.toThrow('From address refused');
      const sends=sendRequests(jmap);
      expect(sends).toHaveLength(1);
      const [emailSet,submissionSet]=sends[0]!.methodCalls;
      expect(emailSet?.[1]).toMatchObject({create:{draft:{
        from:[{name:'Work team',email:'alias@example.org'}],
        replyTo:[{name:null,email:'replies@example.org'}],
      }}});
      expect(submissionSet?.[1]).toMatchObject({create:{send:{envelope:{mailFrom:{email:'alias@example.org'}}}}});
      expect(submissionSet?.[1]).not.toHaveProperty('create.send.identityId');
      expect(mail.pendingUndo()).toBeNull();
      expect(toast).not.toHaveBeenCalled();
    });
  });

  it('sends the body exactly as given: the slice appends no signature', async () => {
    const identity = {
      id: 'id1',
      name: 'Me',
      email: 'me@example.org',
      replyTo: 'Replies <reply@example.org>',
      organization: 'Example Company',
      signatureHtml: '<img src="https://t.example/p.gif"><p>Sig</p>',
      signatureText: 'Sig',
      sentMailboxId: null,
    };
    await withInbox([email('a')], async (mail, { jmap }) => {
      jmap.mockClear();
      await mail.sendMessage({ to: 'you@example.org', subject: 'Hi', htmlBody: '<p>x</p>', identity });
      const sends = sendRequests(jmap);
      expect(sends).toHaveLength(1);
      const draft = (sends[0]!.methodCalls[0]![1]['create'] as Record<string, Record<string, unknown>>)['draft']!;
      expect(draft['bodyValues']).toEqual({ body: { value: '<p>x</p>' } });
      expect(draft['replyTo']).toEqual([{ name: 'Replies', email: 'reply@example.org' }]);
      expect(draft['header:Organization:asText']).toBe('Example Company');
    });
  });

  it('carries Cc, Bcc and the reply thread ids: on the draft, and every recipient in rcptTo', async () => {
    await withInbox([email('a')], async (mail, { jmap }) => {
      jmap.mockClear();
      await mail.sendMessage({
        to: 'alice@example.org',
        cc: 'Bob <bob@example.org>',
        bcc: 'carol@example.org',
        inReplyTo: ['orig@example.org'],
        references: ['root@example.org', 'orig@example.org'],
        subject: 'Hi',
        htmlBody: '<p>x</p>',
      });
      const sends = sendRequests(jmap);
      expect(sends).toHaveLength(1);
      const expected = expectedSend({
        to: [{ name: null, email: 'alice@example.org' }],
        rcptTo: [{ email: 'alice@example.org' }, { email: 'bob@example.org' }, { email: 'carol@example.org' }],
      });
      const draft = (expected[0]![1]['create'] as Record<string, Record<string, unknown>>)['draft']!;
      draft['cc'] = [{ name: 'Bob', email: 'bob@example.org' }];
      draft['bcc'] = [{ name: null, email: 'carol@example.org' }];
      draft['inReplyTo'] = ['orig@example.org'];
      draft['references'] = ['root@example.org', 'orig@example.org'];
      expect(sends[0]!.methodCalls).toEqual(expected);
    });
  });

  it('marks the original $answered once the reply is accepted, and unmarks it when the send is cancelled', async () => {
    await withInbox([email('orig')], async (mail, { jmap, client }) => {
      // A storage authority, so the cancelled message reopens as a stored draft.
      vi.mocked(client.login).mockResolvedValueOnce({ username: 'me@example.org', accountId: 'acct1', storageAuthority: 'msa1_answered_test_authority' });
      await mail.login({ username: 'me@example.org', password: 'p' });
      jmap.mockClear();
      await mail.sendMessage({
        to: 'you@example.org',
        subject: 'Re: Hi',
        htmlBody: '<p>x</p>',
        source: { emailId: 'orig', keyword: '$answered' },
      });
      const requests = jmap.mock.calls.map((c) => c[0] as JmapRequest);
      // The send first, then the mark.
      expect(requests[0]!.methodCalls.map((c) => c[0])).toEqual(['Email/set', 'EmailSubmission/set']);
      expect(requests[1]!.methodCalls).toEqual([
        ['Email/set', { accountId: 'acct1', update: { orig: { 'keywords/$answered': true } } }, 'set'],
      ]);

      jmap.mockClear();
      // t130: after the cancel, the queued message (draft1) is checked and removed from Drafts.
      const original = jmap.getMockImplementation()!;
      jmap.mockImplementation(async (request: JmapRequest): Promise<JmapResponse> => {
        const [first] = request.methodCalls;
        if (first?.[0] === 'EmailSubmission/get') {
          return { methodResponses: [
            ['EmailSubmission/get', { accountId: 'acct1', list: [{ id: 'sub1', emailId: 'draft1', undoStatus: 'canceled' }] }, 'subs'],
            ['Email/get', { accountId: 'acct1', list: [{ id: 'draft1', keywords: { $draft: true } }] }, 'kw'],
          ], sessionState: 's' };
        }
        if (first?.[0] === 'Email/set' && first[1]['destroy'] !== undefined) {
          return { methodResponses: [['Email/set', { accountId: 'acct1', destroyed: ['draft1'] }, 'd']], sessionState: 's' };
        }
        return original(request);
      });
      await mail.undoNow();
      const after = jmap.mock.calls.map((c) => (c[0] as JmapRequest).methodCalls);
      expect(after).toEqual([
        [['EmailSubmission/set', { accountId: 'acct1', update: { sub1: { undoStatus: 'canceled' } } }, 'set']],
        [['Email/set', { accountId: 'acct1', update: { orig: { 'keywords/$answered': null } } }, 'set']],
        [
          ['EmailSubmission/get', { accountId: 'acct1', ids: null }, 'subs'],
          ['Email/get', { accountId: 'acct1', ids: ['draft1'], properties: ['id', 'keywords'] }, 'kw'],
        ],
        [['Email/set', { accountId: 'acct1', destroy: ['draft1'] }, 'd']],
      ]);
    });
  });

  it('marks a forwarded original $forwarded', async () => {
    await withInbox([email('orig')], async (mail, { jmap }) => {
      jmap.mockClear();
      await mail.sendMessage({
        to: 'you@example.org',
        subject: 'Fwd: Hi',
        htmlBody: '<p>x</p>',
        source: { emailId: 'orig', keyword: '$forwarded' },
      });
      const marks = jmap.mock.calls
        .map((c) => (c[0] as JmapRequest).methodCalls)
        .filter((calls) => calls.length === 1 && calls[0]![0] === 'Email/set' && 'update' in calls[0]![1]);
      expect(marks).toEqual([
        [['Email/set', { accountId: 'acct1', update: { orig: { 'keywords/$forwarded': true } } }, 'set']],
      ]);
    });
  });

  it('a send without a source marks nothing', async () => {
    await withInbox([email('orig')], async (mail, { jmap }) => {
      jmap.mockClear();
      await mail.sendMessage({ to: 'you@example.org', subject: 'Hi', htmlBody: '<p>x</p>' });
      const updates = jmap.mock.calls
        .map((c) => (c[0] as JmapRequest).methodCalls)
        .filter((calls) => calls.some((c) => c[0] === 'Email/set' && 'update' in c[1]));
      expect(updates).toEqual([]);
    });
  });

  it('marks bulk forwards together only after acceptance and undo preserves prior forwarded flags',async()=>{
    await withInbox([email('one'),{...email('two'),keywords:{$forwarded:true}}],async(mail,{jmap})=>{
      jmap.mockClear();await mail.sendMessage({to:'you@example.org',subject:'Two originals',htmlBody:'',sources:[{emailId:'one',keyword:'$forwarded'},{emailId:'two',keyword:'$forwarded'}]});
      const sets=()=>jmap.mock.calls.flatMap(call=>{
        const calls=(call[0] as JmapRequest).methodCalls;
        const updates=calls.filter(method=>method[0]==='Email/set'&&'update' in method[1]);
        if(updates.length)expect(calls).toEqual(updates);
        return updates;
      });
      expect(sets()).toHaveLength(1);expect(sets()[0]?.[1]['update']).toEqual({one:{'keywords/$forwarded':true},two:{'keywords/$forwarded':true}});
      jmap.mockClear();await mail.undoNow();expect(sets()).toHaveLength(1);expect(sets()[0]?.[1]['update']).toEqual({one:{'keywords/$forwarded':null},two:{'keywords/$forwarded':true}});
    });
  });

  it('sends a message whose only recipient is in Bcc', async () => {
    await withInbox([email('a')], async (mail, { jmap }) => {
      jmap.mockClear();
      await mail.sendMessage({ to: '', bcc: 'carol@example.org', subject: 'Hi', htmlBody: '<p>x</p>' });
      const sends = sendRequests(jmap);
      expect(sends).toHaveLength(1);
      const expected = expectedSend({ to: [], rcptTo: [{ email: 'carol@example.org' }] });
      (expected[0]![1]['create'] as Record<string, Record<string, unknown>>)['draft']!['bcc'] = [
        { name: null, email: 'carol@example.org' },
      ];
      expect(sends[0]!.methodCalls).toEqual(expected);
    });
  });

  it('refuses a Cc or Bcc entry that is not an address, names it, and makes no request', async () => {
    await withInbox([email('a')], async (mail, { jmap }) => {
      jmap.mockClear();
      await expect(
        mail.sendMessage({ to: 'you@example.org', cc: 'bob', bcc: 'carol@', subject: 'Hi', htmlBody: '<p>x</p>' }),
      ).rejects.toThrow(`These are not email addresses: ${isolate('bob, carol@')}`);
      expect(jmap).not.toHaveBeenCalled();
    });
  });

  it('queues an offline reply with its Cc, Bcc and thread ids', async () => {
    const enqueueOffline = vi.fn(async () => undefined);
    await withDeps([email('a')], { online: () => false, enqueueOffline }, async (mail) => {
      await mail.sendMessage({
        to: 'alice@example.org',
        cc: 'bob@example.org',
        bcc: 'carol@example.org',
        inReplyTo: ['orig@example.org'],
        references: ['orig@example.org'],
        subject: 'Re: Hi',
        htmlBody: '<p>x</p>',
      });
      expect(enqueueOffline).toHaveBeenCalledTimes(1);
      expect(enqueueOffline).toHaveBeenCalledWith('send', {
        accountId: 'acct1',
        draft: {
          from: { name: null, email: 'me@example.org' },
          draftMailboxId: 'inbox',
          to: 'alice@example.org',
          cc: 'bob@example.org',
          bcc: 'carol@example.org',
          inReplyTo: ['orig@example.org'],
          references: ['orig@example.org'],
          subject: 'Re: Hi',
          htmlBody: '<p>x</p>',
          holdSeconds: 10,
        },
      });
    });
  });

  it('refuses an entry that is not an address, names it, and makes no request', async () => {
    await withInbox([email('a')], async (mail, { jmap }) => {
      jmap.mockClear();
      await expect(
        mail.sendMessage({ to: 'you@example.org, bob, Al <al@x.org> junk', subject: 'Hi', htmlBody: '<p>x</p>' }),
      ).rejects.toThrow(`These are not email addresses: ${isolate('bob, Al <al@x.org> junk')}`);
      expect(jmap).not.toHaveBeenCalled();
      expect(mail.pendingUndo()).toBeNull();
    });
  });

  it('refuses a recipient field with no entries', async () => {
    await withInbox([email('a')], async (mail, { jmap }) => {
      jmap.mockClear();
      await expect(mail.sendMessage({ to: ' , ; ', subject: 'Hi', htmlBody: '<p>x</p>' })).rejects.toThrow(
        'Add at least one recipient.',
      );
      expect(jmap).not.toHaveBeenCalled();
    });
  });

  it('does not queue a send with a bad recipient while offline', async () => {
    const enqueueOffline = vi.fn(async () => undefined);
    await withDeps([email('a')], { online: () => false, enqueueOffline }, async (mail) => {
      await expect(mail.sendMessage({ to: 'bob', subject: 'Hi', htmlBody: '<p>x</p>' })).rejects.toThrow(
        `This is not an email address: ${isolate('bob')}`,
      );
      expect(enqueueOffline).not.toHaveBeenCalled();
    });
  });
});

describe('mail slice — send later', () => {
  beforeEach(() => localStorage.clear());

  it('a future sendAt rides the submission with the undo hold zeroed', async () => {
    const at = new Date(Date.now() + 3_600_000).toISOString();
    const submissionAccepted = vi.fn();
    await withDeps([email('a')], { submissionAccepted }, async (mail, { jmap }) => {
      jmap.mockClear();
      await mail.sendMessage({ to: 'you@example.org', subject: 'Hi', htmlBody: '<p>x</p>', sendAt: at });
      const sends = sendRequests(jmap);
      expect(sends).toHaveLength(1);
      expect(submissionAccepted).toHaveBeenCalledOnce();
      expect(sends[0]!.methodCalls).toEqual(
        expectedSend({
          to: [{ name: null, email: 'you@example.org' }],
          rcptTo: [{ email: 'you@example.org' }],
          send: { sendAt: at, mailwomanHoldSeconds: 0 },
        }),
      );
    });
  });

  it('requires a submission ID before reporting a schedule as confirmed', async () => {
    const submissionAccepted = vi.fn();
    await withDeps([email('a')], { submissionAccepted }, async (mail, { jmap }) => {
      const original = jmap.getMockImplementation()!;
      jmap.mockImplementation(async (request: JmapRequest) => {
        const reply = await original(request) as JmapResponse;
        reply.methodResponses = reply.methodResponses.map(call =>
          call[2] === 'submit' ? ['EmailSubmission/set', { created: null }, 'submit'] : call,
        );
        return reply;
      });
      await expect(mail.sendMessage({
        to: 'you@example.org', subject: 'Hi', htmlBody: '<p>x</p>',
        sendAt: new Date(Date.now() + 3_600_000).toISOString(),
      })).rejects.toThrow('The server did not confirm the schedule.');
      expect(submissionAccepted).not.toHaveBeenCalled();
    });
  });

  it.each([
    ['a past time', () => new Date(Date.now() - 60_000).toISOString()],
    ['an unreadable time', () => 'tomorrow-ish'],
  ])('refuses %s instead of sending at once with no undo window', async (_name, make) => {
    await withInbox([email('a')], async (mail, { jmap, toast }) => {
      // Precondition: the same call with a future time does send.
      await mail.sendMessage({
        to: 'you@example.org',
        subject: 'Hi',
        htmlBody: '<p>x</p>',
        sendAt: new Date(Date.now() + 3_600_000).toISOString(),
      });
      expect(sendRequests(jmap)).toHaveLength(1);

      jmap.mockClear();
      toast.mockClear();
      await expect(
        mail.sendMessage({ to: 'you@example.org', subject: 'Hi', htmlBody: '<p>x</p>', sendAt: make() }),
      ).rejects.toThrow('The send time is not in the future. Nothing was sent.');
      expect(jmap).not.toHaveBeenCalled();
      expect(toast).not.toHaveBeenCalled();
      expect(mail.pendingUndo()).toBeNull();
    });
  });
});

describe('mail slice — a refused send', () => {
  beforeEach(() => localStorage.clear());

  /** The response shapes are the engine's: `Email/set` answers a draft it will
   *  not store with `invalidProperties` + `properties` + `description`
   *  (crates/mw-engine/src/jmap.rs, `InvalidProperty::set_error`). */
  function refusedDraft(): JmapResponse {
    return {
      methodResponses: [
        [
          'Email/set',
          {
            accountId: 'acct1',
            created: null,
            notCreated: {
              draft: { type: 'invalidProperties', properties: ['to'], description: 'to: "a@b@c": more than one @' },
            },
          },
          'set',
        ],
        [
          'EmailSubmission/set',
          { accountId: 'acct1', created: null, notCreated: { send: { type: 'invalidProperties' } } },
          'submit',
        ],
      ],
      sessionState: 's',
    };
  }
  function refusedSubmission(): JmapResponse {
    return {
      methodResponses: [
        ['Email/set', { accountId: 'acct1', created: { draft: { id: 'draft1' } }, notCreated: null }, 'set'],
        [
          'EmailSubmission/set',
          {
            accountId: 'acct1',
            created: null,
            notCreated: {
              send: { type: 'invalidProperties', properties: ['sendAt'], description: 'sendAt: is in the past' },
            },
          },
          'submit',
        ],
      ],
      sessionState: 's',
    };
  }

  it('a draft the server refuses is an error carrying the server reason, not a sent message', async () => {
    await withInbox([email('a')], async (mail, { jmap, toast }) => {
      // Precondition: with the default response the same send succeeds.
      await mail.sendMessage({ to: 'you@example.org', subject: 'Hi', htmlBody: '<p>x</p>' });
      expect(mail.pendingUndo()?.label).toBe('Message queued — sends in');
      mail.dismissUndo();
      toast.mockClear();

      jmap.mockImplementationOnce(async () => refusedDraft());
      await expect(
        mail.sendMessage({ to: 'you@example.org', subject: 'Hi', htmlBody: '<p>x</p>' }),
      ).rejects.toThrow(
        `The server refused this message: ${isolate('to: "a@b@c": more than one @')}. Nothing was sent.`,
      );
      expect(mail.pendingUndo()).toBeNull();
      expect(toast).not.toHaveBeenCalled();
    });
  });

  it('a submission the server refuses (a past sendAt) is an error too', async () => {
    await withInbox([email('a')], async (mail, { jmap, toast }) => {
      toast.mockClear();
      jmap.mockImplementationOnce(async () => refusedSubmission());
      await expect(
        mail.sendMessage({
          to: 'you@example.org',
          subject: 'Hi',
          htmlBody: '<p>x</p>',
          sendAt: new Date(Date.now() + 5_000).toISOString(),
        }),
      ).rejects.toThrow(
        `The server refused to send this message: ${isolate('sendAt: is in the past')}. Nothing was sent.`,
      );
      expect(mail.pendingUndo()).toBeNull();
      expect(toast).not.toHaveBeenCalled();
    });
  });

  it('falls back to the error type when the server gives no description', async () => {
    await withInbox([email('a')], async (mail, { jmap }) => {
      jmap.mockImplementationOnce(async () => ({
        methodResponses: [
          ['Email/set', { accountId: 'acct1', created: null, notCreated: { draft: { type: 'overQuota' } } }, 'set'],
          ['EmailSubmission/set', { accountId: 'acct1', created: null, notCreated: null }, 'submit'],
        ],
        sessionState: 's',
      }));
      await expect(
        mail.sendMessage({ to: 'you@example.org', subject: 'Hi', htmlBody: '<p>x</p>' }),
      ).rejects.toThrow(`The server refused this message: ${isolate('overQuota')}. Nothing was sent.`);
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// t19-e12 (tag 26.19). Everything below covers branches the suite above did not
// reach: relocation and its refusals, the sweep edges, reading a message, the
// search round trip, session lifecycle, the offline seams, and the pure body
// extractor that feeds the sandboxed reader iframe.
// ═════════════════════════════════════════════════════════════════════════════

describe('mail slice — archive / trash / spam / move', () => {
  it.each(['keep','next','previous','close'] as const)('applies the %s reader setting after a successful explicit move',async mode=>{
    await withInbox([email('a'),email('b'),email('c')],async(mail,{jmap})=>{
      const original=jmap.getMockImplementation()!;jmap.mockImplementation(async(request:JmapRequest)=>{const result=await original(request);if(!request.methodCalls.some(([method])=>method==='Email/query'))for(const [method,args] of request.methodCalls)if(method==='Email/get'&&Array.isArray(args['ids']))for(const row of result.methodResponses)if(row[0]==='Email/get')(row[1] as {list:Email[]}).list=(row[1] as {list:Email[]}).list.filter(email=>(args['ids'] as string[]).includes(email.id));return result;});
      await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{'mail.afterMove':{value:mode,source:'global',locked:true}}}))});
      await mail.openMessage('b');const events:unknown[]=[];const stop=onMessagesMoved(event=>events.push(event));
      try{await mail.moveMessage('b','archive');await vi.waitFor(()=>expect(mail.openEmail()?.id??null).toBe(mode==='keep'?'b':mode==='next'?'c':mode==='previous'?'a':null));
       if(mode==='keep')expect(mail.openEmail()?.mailboxIds).toEqual({archive:true});
       expect(events).toEqual([expect.objectContaining({ids:['b'],mode,order:['a','b','c']})]);
      }finally{stop();clearSettings();}
    });
  });
  it('clears the whole selection after a move and keeps it cleared on undo',async()=>{
    await withInbox([email('a'),email('b'),email('c')],async mail=>{
      mail.setSelection(['a','b','c']);
      await mail.moveMessage(['a','b'],'archive');
      expect([...mail.selectedIds()]).toEqual([]);
      await mail.undoNow();
      expect([...mail.selectedIds()]).toEqual([]);
    });
  });
  it('preserves a new selection made while a move is pending',async()=>{
    await withInbox([email('a'),email('b')],async mail=>{
      mail.setSelection(['a']);
      const moving=mail.moveMessage('a','archive');
      mail.setSelection(['b']);
      await moving;
      expect([...mail.selectedIds()]).toEqual(['b']);
    });
  });
  it('keeps the reader open and emits no navigation event when a move is refused',async()=>{
    await withInbox([email('a'),email('b')],async(mail,{jmap})=>{
      await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{'mail.afterMove':{value:'close',source:'user',locked:false}}}))});
      await mail.openMessage('a');const events:unknown[]=[];const stop=onMessagesMoved(event=>events.push(event));const original=jmap.getMockImplementation()!;
      jmap.mockImplementation(request=>request.methodCalls.some(([method]:[string])=>method==='Email/set')?Promise.resolve({methodResponses:[['Email/set',{notUpdated:{a:{type:'forbidden'}}},'set']],sessionState:'s'}):original(request));
      mail.setSelection(['a']);
      try{await mail.moveMessage('a','archive');expect([...mail.selectedIds()]).toEqual(['a']);expect(mail.openEmail()?.id).toBe('a');expect(events).toEqual([]);}finally{stop();clearSettings();}
    });
  });

  beforeEach(()=>toastStore.clear());
  it('moves the open message to Trash when the list no longer holds it, instead of silently doing nothing',async()=>{
    await withInbox([email('a'),email('b')],async(mail,{jmap})=>{
      await mail.openMessage('a');
      const original=jmap.getMockImplementation()!;
      jmap.mockImplementation((request:JmapRequest)=>{
        if(request.methodCalls.some(([method])=>method==='Email/query'))return Promise.resolve({methodResponses:[['Email/query',{accountId:'acct1',ids:['b'],total:1},'q'],['Email/get',{accountId:'acct1',state:'s',list:[email('b')],notFound:[]},'g']],sessionState:'s'} as JmapResponse);
        return original(request);
      });
      await mail.refreshCurrentMailbox();
      expect(mail.openEmail()?.id).toBe('a');
      expect(mail.messages().map(item=>item.id)).toEqual(['b']);
      jmap.mockClear();
      await mail.trashMessage('a');
      const set=jmap.mock.calls.map(c=>c[0] as JmapRequest).flatMap(r=>r.methodCalls).find(([m,args])=>m==='Email/set'&&args['update']);
      expect(set).toBeTruthy();
      expect(Object.keys((set![1]['update'] as Record<string,unknown>))).toEqual(['a']);
    });
  });
  it.each(['before-pending','before-acknowledgement','during-pending'] as const)('does not resurrect a moved row from a refresh started %s',async timing=>{
    await withInbox([email('a'),email('b')],async(mail,{jmap})=>{
      const original=jmap.getMockImplementation()!;
      let releaseRead!:(value:JmapResponse)=>void,releaseWrite!:(value:JmapResponse)=>void;
      jmap.mockImplementation((request:JmapRequest)=>{
        if(request.methodCalls.some(([method,args])=>method==='Email/set'&&args['update']))return new Promise<JmapResponse>(resolve=>{releaseWrite=resolve;});
        if(request.methodCalls.some(([method])=>method==='Email/query'))return new Promise<JmapResponse>(resolve=>{releaseRead=resolve;});
        return original(request);
      });
      let refreshing:Promise<void>|undefined;
      if(timing!=='during-pending'){
        refreshing=mail.refreshCurrentMailbox();await vi.waitFor(()=>expect(releaseRead).toBeTypeOf('function'));
      }
      const moving=mail.trashMessage('a');expect(mail.messages().map(item=>item.id)).toEqual(['b']);
      try{
        if(timing==='during-pending'){
          refreshing=mail.refreshCurrentMailbox();await vi.waitFor(()=>expect(releaseRead).toBeTypeOf('function'));
        }
        if(timing==='before-acknowledgement'){
          releaseWrite({methodResponses:[['Email/set',{accountId:'acct1',updated:{a:null}},'set']],sessionState:'s'});await moving;
        }
        releaseRead({methodResponses:[['Email/query',{accountId:'acct1',ids:['a','b'],total:2},'q'],['Email/get',{accountId:'acct1',state:'old',list:[email('a'),email('b')],notFound:[]},'g']],sessionState:'s'});
        await refreshing;
        expect(mail.messages().map(item=>item.id)).toEqual(['b']);
      }finally{
        releaseWrite({methodResponses:[['Email/set',{accountId:'acct1',updated:{a:null}},'set']],sessionState:'s'});await moving;
      }
      // A genuinely new read after the acknowledgement is authoritative. A
      // later server-side move back must not be hidden by a timer/tombstone.
      jmap.mockImplementation(original);await mail.refreshCurrentMailbox();
      expect(mail.messages().map(item=>item.id)).toEqual(['a','b']);
    });
  });
  it('projects pending mailbox metadata and membership across folder and search queries',async()=>{
    await withInbox([email('a'),email('b')],async(mail,{jmap})=>{
      const original=jmap.getMockImplementation()!;let release!:(value:JmapResponse)=>void;
      jmap.mockImplementation((request:JmapRequest)=>request.methodCalls.some(([method,args])=>method==='Email/set'&&args['update'])?new Promise<JmapResponse>(resolve=>{release=resolve;}):original(request));
      const moving=mail.moveMessage('a','archive');
      try{
        await mail.selectMailbox('archive');
        expect(mail.messages().find(item=>item.id==='a')?.mailboxIds).toEqual({archive:true});
        await mail.selectMailbox('inbox');expect(mail.messages().map(item=>item.id)).toEqual(['b']);
        await mail.searchMessages('in:Inbox');expect(mail.messages().map(item=>item.id)).toEqual(['b']);
        await mail.searchMessages('some other query');
        expect(mail.messages().find(item=>item.id==='a')?.mailboxIds).toEqual({archive:true});
      }finally{release({methodResponses:[['Email/set',{accountId:'acct1',updated:{a:null}},'set']],sessionState:'s'});await moving;}
    });
  });
  it.each(['refused','transport'] as const)('restores only failed rows after a stale refresh during a %s move',async failure=>{
    await withInbox([email('a'),email('b'),email('c')],async(mail,{jmap})=>{
      const original=jmap.getMockImplementation()!;let resolve!:(value:JmapResponse)=>void,reject!:(error:Error)=>void;
      jmap.mockImplementation((request:JmapRequest)=>request.methodCalls.some(([method,args])=>method==='Email/set'&&args['update'])?new Promise<JmapResponse>((done,fail)=>{resolve=done;reject=fail;}):original(request));
      const moving=mail.moveMessage(['a','b'],'archive');
      // Repeat the same folder query with a different PageSource object.
      await mail.selectMailbox('inbox');expect(mail.messages().map(item=>item.id)).toEqual(['c']);
      if(failure==='transport')reject(new Error('connection failed'));
      else resolve({methodResponses:[['Email/set',{accountId:'acct1',updated:{a:null},notUpdated:{b:{type:'forbidden'}}},'set']],sessionState:'s'});
      await moving;
      expect(mail.messages().map(item=>item.id)).toEqual(failure==='transport'?['a','b','c']:['b','c']);
      if(failure==='refused'){
        jmap.mockImplementation(original);await mail.undoNow();
        expect(mail.messages().map(item=>item.id)).toEqual(['a','b','c']);
        await mail.refreshCurrentMailbox();expect(mail.messages().map(item=>item.id)).toEqual(['a','b','c']);
      }
    });
  });
  it.each(['accepted','rejected'] as const)('clears a pending projection on an account authority switch and ignores its later %s result',async outcome=>{
    await withInbox([email('a'),email('b')],async(mail,{jmap,client,setSeed})=>{
      const original=jmap.getMockImplementation()!;let release!:(value:JmapResponse)=>void,reject!:(error:Error)=>void;
      jmap.mockImplementation((request:JmapRequest)=>request.methodCalls.some(([method,args])=>method==='Email/set'&&args['update'])?new Promise<JmapResponse>((resolve,fail)=>{release=resolve;reject=fail;}):original(request));
      const moving=mail.trashMessage('a');
      setSeed([email('a',{mailboxIds:{archive:true}}),email('b')]);
      vi.mocked(client.login).mockResolvedValueOnce({username:'other@example.net',accountId:'acct1',storageAuthority:'msa1_other_verified_authority'});
      await mail.login({username:'other@example.net',password:'p'});
      expect(mail.messages().map(item=>item.id)).toEqual(['a','b']);
      const reader=mail.createReaderView();await reader.openMessage('a');
      expect(reader.openEmail()?.mailboxIds).toEqual({archive:true});
      if(outcome==='rejected')reject(new Error('old account request failed'));
      else release({methodResponses:[['Email/set',{accountId:'acct1',updated:{a:null}},'set']],sessionState:'s'});
      await moving;
      expect(mail.messages().map(item=>item.id)).toEqual(['a','b']);expect(mail.pendingUndo()).toBeNull();
      expect(reader.openEmail()?.mailboxIds).toEqual({archive:true});reader.dispose();
    });
  });
  it('advances a fully suppressed pending page and rebases the cursor after acknowledgement',async()=>{
    const all=Array.from({length:120},(_,index)=>email(`page-${index}`));
    await withInbox(all.slice(0,50),async(mail,{jmap})=>{
      const original=jmap.getMockImplementation()!;let release!:(value:JmapResponse)=>void;let committed=false;
      const positions:number[]=[];
      jmap.mockImplementation((request:JmapRequest)=>{
        if(request.methodCalls.some(([method,args])=>method==='Email/set'&&args['update']))return new Promise<JmapResponse>(resolve=>{release=resolve;});
        const query=request.methodCalls.find(([method])=>method==='Email/query');if(!query)return original(request);
        const position=Number(query[1]['position']??0),limit=Number(query[1]['limit']??50);positions.push(position);
        const source=committed?all.slice(50):all,page=source.slice(position,position+limit);
        return Promise.resolve({methodResponses:[['Email/query',{accountId:'acct1',ids:page.map(item=>item.id),total:source.length},'q'],['Email/get',{accountId:'acct1',state:'s',list:page,notFound:[]},'g']],sessionState:'s'} as JmapResponse);
      });
      const moving=mail.trashMessage(all.slice(0,50).map(item=>item.id));
      await mail.refreshCurrentMailbox();expect(mail.messages()).toHaveLength(0);expect(mail.hasMore()).toBe(true);expect(mail.total()).toBeNull();
      await mail.loadMore();expect(positions).toEqual([0,50]);expect(mail.messages().map(item=>item.id)).toEqual(all.slice(50,100).map(item=>item.id));
      committed=true;release({methodResponses:[['Email/set',{accountId:'acct1',updated:Object.fromEntries(all.slice(0,50).map(item=>[item.id,null]))},'set']],sessionState:'s'});await moving;
      await mail.loadMore();expect(positions).toEqual([0,50,50]);
      expect(mail.messages().map(item=>item.id)).toEqual(all.slice(50).map(item=>item.id));expect(mail.hasMore()).toBe(false);
    });
  });
  it('shows a counted destination spinner during Trash and replaces that same toast with Undo',async()=>{
    await withInbox([email('a'),email('b')],async(mail,{jmap})=>{
      let finish!:(value:JmapResponse)=>void;
      jmap.mockImplementationOnce(()=>new Promise<JmapResponse>(resolve=>{finish=resolve;}));
      const moving=mail.trashMessage(['a','b']);
      const progress=toasts().find(item=>item.testId==='mail-move-progress')!;
      expect(progress).toMatchObject({busy:true,persistent:true,duration:Infinity});
      expect(progress.message).toBe('Deleting 2 messages…');
      finish({methodResponses:[['Email/set',{accountId:'acct1',updated:{a:null,b:null}},'set']],sessionState:'s'});
      await moving;
      expect(toasts()).toHaveLength(1);
      expect(toasts()[0]).toMatchObject({id:progress.id,busy:false,persistent:false,action:{label:'Undo'}});
      mail.dismissUndo();expect(toasts()).toHaveLength(0);
    });
  });
  it('confirms an attempted same-folder move without changing the list or offering Undo',async()=>{
    await withInbox([email('a'),email('b')],async(mail,{jmap})=>{
      const calls=jmap.mock.calls.length;
      await mail.moveMessage(['a','b'],'inbox');
      expect(jmap).toHaveBeenCalledTimes(calls);
      expect(mail.messages().map(item=>item.id)).toEqual(['a','b']);
      expect(mail.pendingUndo()).toBeNull();
      expect(toasts()).toHaveLength(1);
      expect(toasts()[0]).toMatchObject({testId:'mail-move-already-in-folder'});
      expect(toasts()[0]?.message).toMatch(/2 messages are already in .*Inbox/);
    });
  });
  it('moves only messages outside the destination in a mixed selection',async()=>{
    await withInbox([email('stays',{mailboxIds:{archive:true}}),email('moves')],async(mail,{jmap})=>{
      await mail.moveMessage(['stays','moves'],'archive');
      const set=jmap.mock.calls.flatMap(([request])=>request.methodCalls).find(([method])=>method==='Email/set');
      expect(set?.[1]['update']).toEqual({moves:{mailboxIds:{archive:true}}});
      expect(mail.messages().map(item=>item.id)).toEqual(['stays']);
      expect(toasts().some(item=>item.testId==='mail-move-already-in-folder')).toBe(true);
      expect(mail.pendingUndo()).not.toBeNull();
    });
  });
  it('replaces partial move progress with one warning and Undo only for the successful subset',async()=>{
    await withInbox([email('a'),email('b')],async(mail,{jmap,toast})=>{
      jmap.mockImplementationOnce(async()=>({methodResponses:[['Email/set',{accountId:'acct1',updated:{a:null},notUpdated:{b:{type:'forbidden'}}},'set']],sessionState:'s'}));
      await mail.moveMessage(['a','b'],'archive');
      expect(toasts()).toHaveLength(1);expect(toasts()[0]).toMatchObject({tone:'warning',busy:false,action:{label:'Undo'}});
      expect(toasts()[0]?.message).toContain('1 of 2');expect(toasts()[0]?.message).toContain('Archive');
      expect(toast).not.toHaveBeenCalled();expect(mail.messages().map(item=>item.id)).toEqual(['b']);
      await mail.undoNow();expect(mail.messages().map(item=>item.id).sort()).toEqual(['a','b']);
    });
  });
  it('dismisses an in-flight move on account transition and refuses stale completion',async()=>{
    await withInbox([email('a')],async(mail,{jmap})=>{
      let finish!:(value:JmapResponse)=>void;
      jmap.mockImplementationOnce(()=>new Promise<JmapResponse>(resolve=>{finish=resolve;}));
      const moving=mail.trashMessage('a');expect(toasts().some(item=>item.busy)).toBe(true);
      suspendAccountPreferences();expect(toasts()).toHaveLength(0);
      finish({methodResponses:[['Email/set',{accountId:'acct1',updated:{a:null}},'set']],sessionState:'s'});
      await moving;expect(toasts()).toHaveLength(0);expect(mail.pendingUndo()).toBeNull();
    });
  });
  it('turns transport failure into one error and restores the removed row',async()=>{
    await withInbox([email('a')],async(mail,{jmap,toast})=>{
      jmap.mockRejectedValueOnce(new Error('offline'));
      await mail.trashMessage('a');expect(toasts()).toHaveLength(1);
      expect(toasts()[0]).toMatchObject({tone:'error',busy:false,testId:'mail-move-result'});
      expect(toast).not.toHaveBeenCalled();expect(mail.messages().map(item=>item.id)).toEqual(['a']);
    });
  });
  const cases = [
    ['archiveMessage', 'archive', 'Archived'],
    ['trashMessage', 'trash', 'Moved to Trash'],
    ['markSpam', 'junk', 'Marked as spam'],
  ] as const;

  it('moves junk to the Inbox and changes both spam keywords in one write, with undo',async()=>{
    const junk=email('junk-mail',{mailboxIds:{junk:true},keywords:{$Junk:true,project:true}});
    await withInbox([junk,email('regular')],async(mail,{jmap})=>{
      jmap.mockClear();
      await mail.markNotSpam(['junk-mail','regular']);
      const updates=()=>jmap.mock.calls.flatMap(([body])=>(body as JmapRequest).methodCalls).filter(call=>call[0]==='Email/set').map(call=>call[1]['update']);
      expect(updates()).toEqual([{'junk-mail':{mailboxIds:{inbox:true},'keywords/$Junk':null,'keywords/$junk':null,'keywords/$notjunk':true}}]);
      expect(mail.messages().find(item=>item.id==='junk-mail')?.keywords).toEqual({project:true,$notjunk:true});
      expect(mail.pendingUndo()?.label).toBe('Marked as not spam');
      await mail.undoNow();
      expect(updates()[1]).toEqual({'junk-mail':{mailboxIds:{junk:true},'keywords/$junk':true,'keywords/$notjunk':null}});
    });
  });

  for (const [method, role, label] of cases) {
    it(`${method} removes the row and offers an undo that puts it back where it was`, async () => {
      await withInbox([email('a'), email('b'), email('c')], async (mail, { jmap }) => {
        jmap.mockClear();
        await mail[method]('b');
        // Removed from the list optimistically, before any server confirmation.
        expect(mail.messages().map((m) => m.id)).toEqual(['a', 'c']);

        // The move names the destination mailbox, not just "somewhere else".
        const move = jmap.mock.calls
          .map((call) => call[0] as JmapRequest)
          .flatMap((body) => body.methodCalls)
          .find((c) => c[0] === 'Email/set');
        expect(JSON.stringify(move)).toContain(role);

        expect(mail.pendingUndo()?.label).toBe(label);
        await mail.undoNow();
        // Restored at its ORIGINAL index — an undo that appends would silently
        // reorder the list the user is looking at.
        expect(mail.messages().map((m) => m.id)).toEqual(['a', 'b', 'c']);
      });
    });
  }

  it('refuses and explains when the destination folder does not exist', async () => {
    for (const [method, missing, message] of [
      ['archiveMessage', 'archive', 'No Archive folder'],
      ['trashMessage', 'trash', 'No Trash folder is configured. Choose one in Settings > Folders.'],
      ['markSpam', 'junk', 'No Spam folder'],
    ] as const) {
      await withBoxes([email('a')], withoutRoles(missing), async (mail, { toast }) => {
        await mail[method]('a');
        expect(toast).toHaveBeenCalledWith('error', message);
        // The message must still be there — a refusal that also loses the row
        // would be worse than the missing folder.
        expect(mail.messages().map((m) => m.id)).toEqual(['a']);
        expect(mail.pendingUndo()).toBeNull();
      });
    }
  });

  it('moveMessage names the target folder in its undo label', async () => {
    await withInbox([email('a')], async (mail) => {
      await mail.moveMessage('a', 'archive');
      expect(mail.messages()).toEqual([]);
      expect(mail.pendingUndo()?.label).toContain('Archive');
    });
  });

  it('moveMessage falls back to a generic label for an id it cannot name', async () => {
    // The destination id always comes from the rendered mailbox list, so an
    // unknown id is a programming error rather than a user path. What matters
    // is that it degrades to a generic label instead of rendering "undefined"
    // in the undo toast — and that the move is still undoable.
    await withInbox([email('a')], async (mail) => {
      await mail.moveMessage('a', 'no-such-box');
      expect(mail.pendingUndo()?.label).toBe('Moved to folder');
      await mail.undoNow();
      expect(mail.messages().map((m) => m.id)).toEqual(['a']);
    });
  });

  it('relocating an id that is not in the list is a no-op, not a crash', async () => {
    await withInbox([email('a')], async (mail) => {
      await mail.archiveMessage('ghost');
      expect(mail.messages().map((m) => m.id)).toEqual(['a']);
      expect(mail.pendingUndo()).toBeNull();
    });
  });
});

describe('mail slice — follow-ups', () => {
  it('finishes a reminder and ordinary flag together, then undo restores both',async()=>{
    await withInbox([email('a',{followUpAt:'2026-09-01T09:00:00Z',keywords:{$flagged:true,custom:true}})],async mail=>{
      await mail.completeFollowUp('a');
      expect(mail.messages()[0]).toMatchObject({followUpAt:null,keywords:{'mw-followup-completed':true,custom:true}});
      expect(mail.messages()[0]?.keywords?.['$flagged']).toBeUndefined();expect(mail.followUps()).toEqual([]);
      await mail.undoNow();expect(mail.messages()[0]).toMatchObject({followUpAt:'2026-09-01T09:00:00Z',keywords:{$flagged:true,custom:true}});
      expect(mail.messages()[0]?.keywords?.['mw-followup-completed']).toBeUndefined();
    });
  });
  it('reopens a finished message when it is flagged again and undo restores completion',async()=>{
    await withInbox([email('a',{keywords:{'mw-followup-completed':true}})],async mail=>{
      await mail.flagMessage('a',true);expect(mail.messages()[0]?.keywords).toEqual({$flagged:true});
      await mail.undoNow();expect(mail.messages()[0]?.keywords).toEqual({'mw-followup-completed':true});
    });
  });

  it('setFollowUp lists the message under follow-ups and undo clears it', async () => {
    await withInbox([email('a'), email('b')], async (mail) => {
      await mail.setFollowUp('a', '2026-09-01T09:00:00Z');
      expect(mail.followUps().map((m) => m.id)).toEqual(['a']);
      expect(mail.pendingUndo()?.label).toBe('Follow-up set');
      await mail.undoNow();
      expect(mail.followUps()).toEqual([]);
    });
  });

  it('clearing a follow-up uses its own label, and undo restores the time', async () => {
    await withInbox([email('a', { followUpAt: '2026-09-01T09:00:00Z' })], async (mail) => {
      expect(mail.followUps().map((m) => m.id)).toEqual(['a']);
      await mail.setFollowUp('a', null);
      expect(mail.followUps()).toEqual([]);
      expect(mail.pendingUndo()?.label).toBe('Follow-up cleared');
      await mail.undoNow();
      expect(mail.followUps().map((m) => m.id)).toEqual(['a']);
    });
  });
});

describe('mail slice — sweep edges', () => {
  const day = 86_400_000;
  const at = (msAgo: number): string => new Date(Date.now() - msAgo).toISOString();
  const aged = [
    email('new', { from: [{ name: null, email: 'news@shop.example' }], receivedAt: at(1 * day) }),
    email('old', { from: [{ name: null, email: 'news@shop.example' }], receivedAt: at(60 * day) }),
  ];

  it('older-than keeps anything inside the window', async () => {
    await withInbox(aged, async (mail) => {
      expect(mail.sweepPreview('news@shop.example', 'older-than', 30).map((m) => m.id)).toEqual([
        'old',
      ]);
      // A window wider than the oldest message matches nothing.
      expect(mail.sweepPreview('news@shop.example', 'older-than', 365)).toEqual([]);
    });
  });

  it('older-than defaults to 30 days when no window is given', async () => {
    await withInbox(aged, async (mail) => {
      expect(mail.sweepPreview('news@shop.example', 'older-than').map((m) => m.id)).toEqual(['old']);
    });
  });

  it('matches the sender case-insensitively and ignores surrounding space', async () => {
    await withInbox(aged, async (mail) => {
      expect(mail.sweepPreview('  NEWS@Shop.Example  ', 'all')).toHaveLength(2);
    });
  });

  it('says so instead of silently doing nothing when nothing matches', async () => {
    await withInbox(aged, async (mail, { toast }) => {
      await mail.executeSweep('nobody@example.org', 'all');
      expect(toast).toHaveBeenCalledWith('info', 'Nothing to sweep');
      expect(mail.messages()).toHaveLength(2);
      expect(mail.pendingUndo()).toBeNull();
    });
  });

  it('refuses a sweep with no Trash folder rather than deleting outright', async () => {
    await withBoxes(aged, withoutRoles('trash'), async (mail, { toast }) => {
      await mail.executeSweep('news@shop.example', 'all');
      expect(toast).toHaveBeenCalledWith('error', 'No Trash folder is configured. Choose one in Settings > Folders.');
      expect(mail.messages()).toHaveLength(2);
    });
  });

  it('undo restores swept messages at their original positions', async () => {
    const mixed = [
      email('keep1'),
      email('s1', { from: [{ name: null, email: 'news@shop.example' }] }),
      email('keep2'),
      email('s2', { from: [{ name: null, email: 'news@shop.example' }] }),
    ];
    await withInbox(mixed, async (mail) => {
      await mail.executeSweep('news@shop.example', 'all');
      expect(mail.messages().map((m) => m.id)).toEqual(['keep1', 'keep2']);
      await mail.undoNow();
      expect(mail.messages().map((m) => m.id)).toEqual(['keep1', 's1', 'keep2', 's2']);
    });
  });

  it('does not record the same blocked sender twice', async () => {
    await withInbox(aged, async (mail) => {
      await mail.executeSweep('news@shop.example', 'block');
      await mail.executeSweep('news@shop.example', 'block');
      expect(mail.blockedSenders().filter((s) => s === 'news@shop.example')).toHaveLength(1);
    });
  });
});

describe('mail slice — reading a message', () => {
  const withBody = email('a', {
    htmlBody: [part('1', 'text/html')],
    bodyValues: { '1': { value: '<p>hello</p>', isEncodingProblem: false, isTruncated: false } },
  } as Partial<Email>);

  it('opens a message and sanitizes its body before exposing it', async () => {
    await withInbox([withBody], async (mail, { client }) => {
      await mail.openMessage('a');
      expect(mail.openEmail()?.id).toBe('a');
      // The reader NEVER renders raw remote HTML: everything it shows has been
      // through the sanitizer seam.
      expect(client.sanitize).toHaveBeenCalledWith('<p>hello</p>');
      expect(mail.sanitizedHtml()).toBe('<p>hello</p>');
      expect(mail.readLoading()).toBe(false);
    });
  });

  it('closeMessage drops the open message and its sanitized body together', async () => {
    await withInbox([withBody], async (mail) => {
      await mail.openMessage('a');
      mail.closeMessage();
      expect(mail.openEmail()).toBeNull();
      // Leaving the sanitized HTML behind would flash the previous message into
      // the reader the next time it mounts.
      expect(mail.sanitizedHtml()).toBeNull();
    });
  });

  it('reads from the cached list without a fetch when offline', async () => {
    await withDeps([withBody], { online: () => false }, async (mail, { jmap, client }) => {
      jmap.mockClear();
      await mail.openMessage('a');
      expect(mail.openEmail()?.id).toBe('a');
      expect(jmap).not.toHaveBeenCalled();
      // Offline bodies use the same sanitization boundary as online reads.
      expect(client.sanitize).toHaveBeenCalledWith('<p>hello</p>');
      expect(mail.sanitizedHtml()).toContain('hello');
    });
  });

  it('fails closed when offline body sanitization fails', async () => {
    await withDeps([withBody], {online:()=>false}, async(mail,{client})=>{
      clearSanitizeCache(); // the inbox prefetch has already sanitised this body
      vi.mocked(client.sanitize).mockRejectedValueOnce(new Error('sanitizer unavailable'));
      await expect(mail.openMessage('a')).rejects.toThrow('sanitizer unavailable');
      expect(mail.openEmail()).toBeNull();expect(mail.sanitizedHtml()).toBeNull();
    });
  });

  it('offline read of an id that is not cached yields nothing, not a stale body', async () => {
    await withDeps([withBody], { online: () => false }, async (mail) => {
      await mail.openMessage('missing');
      expect(mail.openEmail()).toBeNull();
      expect(mail.sanitizedHtml()).toBeNull();
    });
  });

  it('selectMailbox clears the open message, the search and its results', async () => {
    await withInbox([withBody], async (mail) => {
      await mail.openMessage('a');
      await mail.searchMessages('hello');
      expect(mail.searchActive()).toBe(true);

      await mail.selectMailbox('archive');
      expect(mail.selectedMailboxId()).toBe('archive');
      expect(mail.openEmail()).toBeNull();
      expect(mail.sanitizedHtml()).toBeNull();
      expect(mail.searchActive()).toBe(false);
      expect(mail.search()).toBe('');
    });
  });
});

describe('mail slice — search', () => {
  it('excludes Trash in all-folder server queries and strips the opt-in before transport',async()=>{
    await withInbox([email('a')],async(mail,{jmap})=>{
      const filter=()=>{const requests=jmap.mock.calls.map(call=>call[0] as JmapRequest);return requests.flatMap(request=>request.methodCalls).filter(call=>call[0]==='Email/query').at(-1)?.[1]['filter'];};
      await mail.searchMessages('hello');expect(filter()).toEqual({text:'hello',inMailboxOtherThan:['trash']});
      await mail.searchMessages('hello include:trash');expect(filter()).toEqual({text:'hello'});
      await mail.searchMessages('in:Trash hello');expect(filter()).toEqual({text:'in:trash hello'});
      await mail.searchMessages('include:trash');expect(filter()).toEqual({});
    });
  });
  it('runs a query, marks search active, and clearing restores the mailbox', async () => {
    await withInbox([email('a')], async (mail) => {
      await mail.searchMessages('subject:hi');
      expect(mail.search()).toBe('subject:hi');
      expect(mail.searchActive()).toBe(true);
      await mail.clearSearch();
      expect(mail.search()).toBe('');
      expect(mail.searchActive()).toBe(false);
    });
  });

  it('an empty query clears instead of searching for nothing', async () => {
    await withInbox([email('a')], async (mail) => {
      await mail.searchMessages('   ');
      expect(mail.searchActive()).toBe(false);
      expect(mail.search()).toBe('');
    });
  });

  it('adds the semantic flag only when the caller asks for it', async () => {
    await withInbox([email('a')], async (mail, { jmap }) => {
      jmap.mockClear();
      await mail.searchMessages('hi');
      expect(JSON.stringify(jmap.mock.calls)).not.toContain('semantic');

      jmap.mockClear();
      await mail.searchMessages('hi', { semantic: true });
      expect(JSON.stringify(jmap.mock.calls)).toContain('semantic');
    });
  });

  it('uses the cached offline index instead of the server when offline', async () => {
    const offlineHit = [email('cached')];
    const searchOffline = vi.fn(() => offlineHit);
    await withDeps([email('a')], { online: () => false, searchOffline }, async (mail, { jmap }) => {
      jmap.mockClear();
      await mail.searchMessages('anything');
      expect(searchOffline).toHaveBeenCalledWith({ text: 'anything',inMailboxOtherThan:['trash'] });
      expect(mail.messages().map((m) => m.id)).toEqual(['cached']);
      expect(jmap).not.toHaveBeenCalled();
      expect(mail.searchActive()).toBe(true);
    });
  });

  it('checks upstream for new mail before reconciling and reports successful completion',async()=>{
    await withInbox([email('a')],async(mail,{client,toast,setSeed})=>{
      const check=vi.fn(async()=>{});client.refreshMailbox=check;toast.mockClear();setSeed([email('a'),email('b')]);
      await mail.refreshCurrentMailbox({upstream:true});
      expect(check).toHaveBeenCalledWith(mail.accountId(),'inbox');expect(mail.messages().map(message=>message.id)).toEqual(['a','b']);
      expect(toast).toHaveBeenCalledWith('success','Folder checked for new mail.');
    });
  });
  it('does not report a successful folder check when the upstream check fails',async()=>{
    await withInbox([email('a')],async(mail,{client,toast})=>{
      client.refreshMailbox=vi.fn(async()=>{throw new Error('offline');});toast.mockClear();
      await mail.refreshCurrentMailbox({upstream:true});expect(toast).toHaveBeenCalledWith('error',expect.any(String));
      expect(toast).not.toHaveBeenCalledWith('success','Folder checked for new mail.');
    });
  });
  it('refreshCurrentMailbox reloads in place, keeping the open message', async () => {
    await withInbox([email('a')], async (mail, { setSeed }) => {
      await mail.openMessage('a');
      setSeed([email('a'), email('b')]);
      await mail.refreshCurrentMailbox();
      expect(mail.messages().map((m) => m.id)).toEqual(['a', 'b']);
      // Unlike selectMailbox, a background refetch must not close the reader.
      expect(mail.openEmail()?.id).toBe('a');
    });
  });
});

describe('mail slice — offline mutation queue', () => {
  it('queues a relocation instead of calling JMAP, and still updates the list', async () => {
    const enqueueOffline = vi.fn(async () => undefined);
    await withDeps(
      [email('a'), email('b')],
      { online: () => false, enqueueOffline },
      async (mail, { jmap }) => {
        jmap.mockClear();
        await mail.archiveMessage('a');
        expect(jmap).not.toHaveBeenCalled();
        expect(enqueueOffline).toHaveBeenCalledWith('move', {
          accountId: 'acct1',
          emailId: 'a',
          previousMailboxIds:{inbox:true},
          mailboxIds: { archive: true },
        });
        // The row leaves the list immediately — the queue is a transport detail,
        // not something the user should have to wait on.
        expect(mail.messages().map((m) => m.id)).toEqual(['b']);
      },
    );
  });

  it('undoing an offline move takes it out of the queue: nothing is sent, the row returns', async () => {
    const enqueueOffline = vi.fn(async () => 'q1');
    const dequeueOffline = vi.fn(async () => true);
    await withDeps(
      [email('a'), email('b')],
      { online: () => false, enqueueOffline, dequeueOffline },
      async (mail, { jmap, toast }) => {
        jmap.mockClear();
        await mail.archiveMessage('a');
        // Precondition: the move was queued and the row is gone.
        expect(enqueueOffline).toHaveBeenCalledTimes(1);
        expect(mail.messages().map((m) => m.id)).toEqual(['b']);

        await mail.undoNow();

        expect(dequeueOffline).toHaveBeenCalledWith('q1');
        expect(enqueueOffline).toHaveBeenCalledTimes(1);
        expect(jmap).not.toHaveBeenCalled();
        expect(mail.messages().map((m) => m.id)).toEqual(['a', 'b']);
        expect(toast).not.toHaveBeenCalled();
      },
    );
  });

  it('undoing an offline move that was already replayed queues the reverse move', async () => {
    const enqueueOffline = vi.fn(async () => 'q1');
    const dequeueOffline = vi.fn(async () => false);
    await withDeps(
      [email('a'), email('b')],
      { online: () => false, enqueueOffline, dequeueOffline },
      async (mail, { jmap }) => {
        jmap.mockClear();
        await mail.archiveMessage('a');
        await mail.undoNow();
        expect(enqueueOffline.mock.calls).toEqual([
          ['move', { accountId: 'acct1', emailId: 'a', previousMailboxIds:{inbox:true}, mailboxIds: { archive: true } }],
          ['move', { accountId: 'acct1', emailId: 'a', previousMailboxIds:{archive:true}, mailboxIds: { inbox: true } }],
        ]);
        expect(jmap).not.toHaveBeenCalled();
        expect(mail.messages().map((m) => m.id)).toEqual(['a', 'b']);
      },
    );
  });

  it('with a queue that cannot take items back, an offline undo still queues the reverse move', async () => {
    // The shape `SliceContext` declares today: resolves to nothing, no dequeue.
    const enqueueOffline = vi.fn(async () => undefined);
    await withDeps([email('a'), email('b')], { online: () => false, enqueueOffline }, async (mail, { jmap, toast }) => {
      jmap.mockClear();
      await mail.trashMessage('a');
      await mail.undoNow();
      expect(enqueueOffline.mock.calls).toEqual([
        ['move', { accountId: 'acct1', emailId: 'a', previousMailboxIds:{inbox:true}, mailboxIds: { trash: true } }],
        ['move', { accountId: 'acct1', emailId: 'a', previousMailboxIds:{trash:true}, mailboxIds: { inbox: true } }],
      ]);
      expect(jmap).not.toHaveBeenCalled();
      expect(mail.messages().map((m) => m.id)).toEqual(['a', 'b']);
      expect(toast).not.toHaveBeenCalledWith('error', 'Could not undo');
    });
  });

  it('announces only confirmed local trash with the original list order',async()=>{
    const receive=vi.fn();const stop=onMessagesTrashed(receive);
    try{await withDeps([email('a'),email('b')],{online:()=>true},async mail=>{
      await mail.trashMessage('a');
      expect(receive).toHaveBeenCalledWith({accountId:'acct1',mailboxId:'inbox',sort:'newest',ids:['a'],order:['a','b']});
    });}finally{stop();}
  });
  it('uses the effective sort order in the server query',async()=>{
    await withDeps([email('a')],{online:()=>true},async(mail,{jmap})=>{
      await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{'mail.messageListOrder':{value:'sender',source:'global',locked:false}}}),{headers:{'content-type':'application/json'}})});
      jmap.mockClear();await mail.refreshCurrentMailbox();
      const query=jmap.mock.calls.flatMap(([request])=>(request as JmapRequest).methodCalls).find(call=>call[0]==='Email/query');
      expect(query?.[1]['sort']).toEqual([{property:'from',isAscending:true},{property:'receivedAt',isAscending:false}]);
    });
  });
  it('marks messages read in the same move and restores each original read status on undo',async()=>{
    await withDeps([email('a'),email('b',{keywords:{$seen:true,custom:true}})],{online:()=>true},async(mail,{jmap})=>{
      folderPreferences.value={folderProps:{archive:{markMovedRead:true}}};
      await mail.archiveMessage(['a','b']);
      const sets=()=>jmap.mock.calls.flatMap(([request])=>(request as JmapRequest).methodCalls).filter(call=>call[0]==='Email/set');
      expect(sets().at(-1)?.[1]['update']).toEqual({a:{mailboxIds:{archive:true},'keywords/$seen':true},b:{mailboxIds:{archive:true},'keywords/$seen':true}});
      jmap.mockClear();await mail.undoNow();
      expect(sets().at(-1)?.[1]['update']).toEqual({a:{mailboxIds:{inbox:true},'keywords/$seen':null},b:{mailboxIds:{inbox:true},'keywords/$seen':true}});
      expect(mail.messages().find(row=>row.id==='a')?.keywords).toEqual({});
      expect(mail.messages().find(row=>row.id==='b')?.keywords).toEqual({$seen:true,custom:true});
    });
  });
  it('queues the read change with an offline move and restores it in the reverse move',async()=>{
    const enqueueOffline=vi.fn(async()=>undefined);
    await withDeps([email('a')],{online:()=>false,enqueueOffline},async mail=>{
      folderPreferences.value={folderProps:{archive:{markMovedRead:true}}};
      await mail.archiveMessage('a');expect(enqueueOffline).toHaveBeenLastCalledWith('move',{accountId:'acct1',emailId:'a',previousMailboxIds:{inbox:true},mailboxIds:{archive:true},seen:true});
      await mail.undoNow();expect(enqueueOffline).toHaveBeenLastCalledWith('move',{accountId:'acct1',emailId:'a',previousMailboxIds:{archive:true},mailboxIds:{inbox:true},seen:false});
    });
  });
  it('online, undo moves the message back on the server and tells peer tabs', async () => {
    const broadcastChange = vi.fn();
    await withDeps([email('a'), email('b')], { online: () => true, broadcastChange }, async (mail, { jmap }) => {
      await mail.archiveMessage('a');
      jmap.mockClear();
      broadcastChange.mockClear();
      await mail.undoNow();
      // One request: the move back, then the folder counts it changed (t28-e16).
      expect(jmap.mock.calls.map((c) => (c[0] as JmapRequest).methodCalls)).toEqual([
        [
          ['Email/set', { accountId: 'acct1', update: { a: { mailboxIds: { inbox: true } } } }, 'set'],
          ['Mailbox/get', { accountId: 'acct1', ids: null }, 'mb'],
        ],
      ]);
      expect(broadcastChange).toHaveBeenCalledTimes(1);
      expect(mail.messages().map((m) => m.id)).toEqual(['a', 'b']);
    });
  });

  it('queues a send and says so rather than reporting it sent', async () => {
    const enqueueOffline = vi.fn(async () => undefined);
    await withDeps([email('a')], { online: () => false, enqueueOffline }, async (mail, { toast }) => {
      await mail.sendMessage({ to: 'you@example.org', subject: 'Hi', htmlBody: '<p>x</p>' });
      expect(enqueueOffline).toHaveBeenCalledWith(
        'send',
        expect.objectContaining({ accountId: 'acct1' }),
      );
      expect(toast).toHaveBeenCalledWith('info', 'Queued — will send when back online');
      // No undo window: there is nothing to cancel yet.
      expect(mail.pendingUndo()).toBeNull();
    });
  });

  it('tells peer tabs to refetch after a send', async () => {
    const broadcastChange = vi.fn();
    await withDeps([email('a')], { broadcastChange }, async (mail) => {
      await mail.sendMessage({ to: 'you@example.org', subject: 'Hi', htmlBody: '<p>x</p>' });
      expect(broadcastChange).toHaveBeenCalled();
    });
  });
});

describe('mail slice — session lifecycle', () => {
  it('logout clears every piece of account state', async () => {
    await withInbox([email('a')], async (mail, { client }) => {
      await mail.openMessage('a');
      await mail.pinMessage('a', true);
      await mail.logout();

      expect(client.logout).toHaveBeenCalled();
      expect(mail.me()).toBeNull();
      expect(mail.mailboxes()).toEqual([]);
      expect(mail.messages()).toEqual([]);
      expect(mail.selectedMailboxId()).toBeNull();
      expect(mail.openEmail()).toBeNull();
      expect(mail.sanitizedHtml()).toBeNull();
      // A pending undo would otherwise fire a mutation against the account the
      // user just left.
      expect(mail.pendingUndo()).toBeNull();
    });
  });

  it('logout removes the composer drafts stored in this browser', async () => {
    localStorage.clear();
    await withInbox([email('a')], async (mail) => {
      saveDraft({ id: 'd1', accountId: 'account-a',storageAuthority:'test-storage-authority-a', to: 'you@example.org', subject: 'Unsent', bodyHtml: '<p>x</p>', bodyText: 'x', savedAt: 1 });
      // Draft recovery is immediately visible through the composer facade, never plaintext localStorage.
      expect(listDrafts('account-a','test-storage-authority-a').map((d) => d.id)).toEqual(['d1']);
      expect(localStorage.getItem('mw.compose.drafts.v2')).toBeNull();

      await mail.logout();

      expect(listDrafts('account-a','test-storage-authority-a')).toEqual([]);
      expect(localStorage.getItem('mw.compose.drafts.v2')).toBeNull();
    });
  });

  describe('logout and the service-worker caches', () => {
    /** A Cache Storage holding two Mailwoman caches and one that is not ours. */
    function stubCaches(): { names: string[]; deleted: string[] } {
      const state = { names: ['mw-shell-v1', 'mw-assets-v2', 'someone-else'], deleted: [] as string[] };
      vi.stubGlobal('caches', {
        keys: async () => [...state.names],
        delete: async (name: string) => {
          state.deleted.push(name);
          state.names = state.names.filter((n) => n !== name);
          return true;
        },
      });
      return state;
    }
    afterEach(() => vi.unstubAllGlobals());

    it('deletes every mw- cache, and only those', async () => {
      const cacheStorage = stubCaches();
      await withInbox([email('a')], async (mail) => {
        // Precondition: nothing is deleted by signing in or loading mail.
        expect(cacheStorage.deleted).toEqual([]);
        await mail.logout();
        await vi.waitFor(() => expect(cacheStorage.deleted.sort()).toEqual(['mw-assets-v2', 'mw-shell-v1']));
        expect(cacheStorage.names).toEqual(['someone-else']);
      });
    });

    it('still does so, and still clears drafts, when the logout request fails', async () => {
      localStorage.clear();
      const cacheStorage = stubCaches();
      await withInbox([email('a')], async (mail, { client }) => {
        saveDraft({ id: 'd1', accountId: 'account-a',storageAuthority:'test-storage-authority-a', to: '', subject: 'Unsent', bodyHtml: '', bodyText: '', savedAt: 1 });
        vi.mocked(client.logout).mockRejectedValueOnce(new Error('offline'));
        await expect(mail.logout()).rejects.toThrow('offline');
        expect(mail.me()).toBeNull();
        expect(listDrafts('account-a','test-storage-authority-a')).toEqual([]);
        await vi.waitFor(() => expect(cacheStorage.deleted.sort()).toEqual(['mw-assets-v2', 'mw-shell-v1']));
      });
    });
  });

  it('dismissUndo drops the action without running it', async () => {
    await withInbox([email('a'), email('b')], async (mail) => {
      await mail.archiveMessage('a');
      mail.dismissUndo();
      expect(mail.pendingUndo()).toBeNull();
      await mail.undoNow(); // no-op — nothing pending
      expect(mail.messages().map((m) => m.id)).toEqual(['b']);
    });
  });
});

describe('mail slice — user-facing strings', () => {
  // `scripts/i18n/no-hardcoded-strings.mjs` scans `.tsx` only, so nothing else
  // stops a literal toast from being added to this slice.
  const source = readFileSync(resolve(process.cwd(), 'src/state/slices/mail.ts'), 'utf8');
  const quoted = String.raw`(?:'[^']*'|"[^"]*"|\`[^\`]*\`)`;

  it.each([
    ['a toast message', new RegExp(String.raw`showToast\(\s*'[a-z]+',\s*${quoted}`, 'g')],
    ['an undo label', new RegExp(String.raw`showUndo\(\s*${quoted}`, 'g')],
    ['a thrown message', new RegExp(String.raw`throw\s+new Error\(\s*${quoted}`, 'g')],
    ['a default action label', new RegExp(String.raw`actionLabel\s*=\s*${quoted}`, 'g')],
    ['a relocation label', new RegExp(String.raw`relocateWithUndo\([^)]*,\s*${quoted}\s*\)`, 'g')],
  ])('has no string literal as %s', (_what, pattern) => {
    expect(source.match(pattern) ?? []).toEqual([]);
  });

  it('the patterns above do match the literal forms they guard against', () => {
    // Without this, a typo in a pattern would make the guard pass on anything.
    const sample = [
      "showToast('error', 'No Trash folder');",
      "showUndo('Label added', () => undefined);",
      'throw new Error(`draft rejected: ${x}`);',
      "function showUndo(a, b, ttlMs = 1, actionLabel = 'Undo') {}",
      "await relocateWithUndo(id, target, 'Archived');",
    ].join('\n');
    expect(sample.match(new RegExp(String.raw`showToast\(\s*'[a-z]+',\s*${quoted}`, 'g'))).toHaveLength(1);
    expect(sample.match(new RegExp(String.raw`showUndo\(\s*${quoted}`, 'g'))).toHaveLength(1);
    expect(sample.match(new RegExp(String.raw`throw\s+new Error\(\s*${quoted}`, 'g'))).toHaveLength(1);
    expect(sample.match(new RegExp(String.raw`actionLabel\s*=\s*${quoted}`, 'g'))).toHaveLength(1);
    expect(sample.match(new RegExp(String.raw`relocateWithUndo\([^)]*,\s*${quoted}\s*\)`, 'g'))).toHaveLength(1);
  });

  it('a move names the destination folder, and a sweep counts in the plural', async () => {
    await withInbox([email('a'), email('b'), email('c')], async (mail) => {
      await mail.moveMessage('a', 'archive');
      expect(mail.pendingUndo()?.label).toBe(`Moved to ${isolate('Archive')}`);
      expect(mail.pendingUndo()?.actionLabel).toBe('Undo');
      await mail.moveMessage('b', 'no-such-mailbox');
      expect(mail.pendingUndo()?.label).toBe('Moved to folder');
    });
    const from = [{ name: null, email: 'bulk@example.org' }];
    await withInbox([email('x', { from }), email('y', { from })], async (mail) => {
      await mail.executeSweep('bulk@example.org', 'all');
      expect(mail.pendingUndo()?.label).toBe('Swept 2 messages');
    });
    await withInbox([email('x', { from })], async (mail) => {
      await mail.executeSweep('bulk@example.org', 'all');
      expect(mail.pendingUndo()?.label).toBe('Swept 1 message');
    });
  });
});

describe('extractHtmlBody', () => {
  // Pure, and load-bearing: its return value becomes the reader iframe's
  // srcdoc. The escaping branch is the one that must not regress.
  const base = email('x');
  it('keeps an attachment-only DMARC report readable when the wire preview is null or absent', () => {
    const report: Email & { attachments: Array<EmailBodyPart & { name: string }> } = { ...base, preview: null, htmlBody: [], textBody: [], bodyValues: {}, attachments: [{ ...part('report', 'application/gzip'), name: 'example.org!20261103.xml.gz' }] };
    expect(extractHtmlBody(report)).toBe('<pre></pre>');
    const missing: Partial<Email> = { ...report }; delete missing.preview;
    expect(extractHtmlBody(missing as Email)).toBe('<pre></pre>');
  });

  it('prefers the HTML part when the message has one', () => {
    expect(
      extractHtmlBody({
        ...base,
        htmlBody: [part('1', 'text/html')],
        bodyValues: { '1': { value: '<p>hi</p>', isEncodingProblem: false, isTruncated: false } },
      } as Email),
    ).toBe('<p>hi</p>');
  });

  it('falls back to the text part, escaped inside a pre block', () => {
    expect(
      extractHtmlBody({
        ...base,
        textBody: [part('1', 'text/plain')],
        bodyValues: {
          '1': { value: 'plain & simple', isEncodingProblem: false, isTruncated: false },
        },
      } as Email),
    ).toBe('<pre>plain &amp; simple</pre>');
  });

  it('escapes markup in the text part so it cannot become live HTML', () => {
    // A text/plain body containing markup must render as VISIBLE text. Without
    // the escape this string reaches the iframe srcdoc as a real element.
    const out = extractHtmlBody({
      ...base,
      textBody: [part('1', 'text/plain')],
      bodyValues: {
        '1': {
          value: '<img src=x onerror=alert(1)>',
          isEncodingProblem: false,
          isTruncated: false,
        },
      },
    } as Email);
    expect(out).toBe('<pre>&lt;img src=x onerror=alert(1)&gt;</pre>');
    expect(out).not.toContain('<img');
  });

  it('escapes the preview fallback too, when there is no body at all', () => {
    expect(extractHtmlBody({ ...base, preview: 'a < b & c' } as Email)).toBe(
      '<pre>a &lt; b &amp; c</pre>',
    );
  });

  it('skips an HTML part whose body value was not fetched', () => {
    // `Email/get` can return the part list without the value (truncation, a
    // partial fetch). Returning `undefined` here would render "undefined".
    expect(
      extractHtmlBody({
        ...base,
        htmlBody: [part('1', 'text/html')],
        bodyValues: {},
        preview: 'fallback',
      } as Email),
    ).toBe('<pre>fallback</pre>');
  });
});

describe('attachment-only report message loading', () => {
  it('opens a native DMARC report in a retained reader and preserves its compressed report attachment', async () => {
    const report = { ...email('dmarc-report', { preview: null, subject: 'Report domain: example.org Submitter: reporter.example', htmlBody: [], textBody: [], bodyValues: {} }), attachments: [{ ...part('report', 'application/gzip'), name: 'reporter.example!example.org!20261103.xml.gz' }] };
    // Native mw-jmap serializes preview:None as null when MIME has no body text.
    await withInbox([report], async (mail, { client }) => {
      const view = mail.createReaderView();
      try {
        await view.openMessage(report.id);
        expect(view.error()).toBeUndefined();
        expect(view.readLoading()).toBe(false);
        expect(view.openEmail()?.id).toBe(report.id);
        expect(view.sanitizedHtml()).toBe('<pre></pre>');
        expect(client.sanitize).toHaveBeenCalledWith('<pre></pre>');
        expect((view.openEmail() as typeof report | null)?.attachments).toEqual(report.attachments);
      } finally { view.dispose(); }
    });
  });
});

describe('mail slice — receipt, inline images and open tracking (t29-e12)', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  /** `fetch` for the open-tracking routes: mint answers `mint`, bind answers `bind`. */
  function trackingFetch(mint: Response | Error, bind = 204): ReturnType<typeof vi.fn> {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = String(input);
      if (url === '/api/track/open' && init?.method === 'POST') {
        if (mint instanceof Error) throw mint;
        return mint;
      }
      if (url.startsWith('/api/track/open/') && init?.method === 'PUT') return new Response(null, { status: bind });
      return new Response('{}', { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  }
  const minted = (): Response =>
    new Response(JSON.stringify({ token: 'tok123', url: 'https://mail.example/t/tok123.gif' }), { status: 200 });

  it('carries the receipt request and the inline images on the draft create', async () => {
    await withInbox([email('a')], async (mail, { jmap }) => {
      jmap.mockClear();
      await mail.sendMessage({
        to: 'you@example.org',
        subject: 'Hi',
        htmlBody: '<p>x<img src="cid:c1@mailwoman" alt="a.png"></p>',
        requestReadReceipt: true,
        inline: [{ blobId: 'b1', cid: 'c1@mailwoman', disposition: 'inline', type: 'image/png', name: 'a.png' }],
      });
      const [req] = sendRequests(jmap);
      expect(req!.methodCalls[0]![1]['create']).toEqual({
        draft: {
          mailboxIds: { inbox: true },
          keywords: { $draft: true, $seen: true, $mailwomanReadReceiptRequested: true },
          from: [{ name: null, email: 'me@example.org' }],
          to: [{ name: null, email: 'you@example.org' }],
          subject: 'Hi',
          htmlBody: [{ partId: 'body', type: 'text/html' }],
          bodyValues: { body: { value: '<p>x<img src="cid:c1@mailwoman" alt="a.png"></p>' } },
          mailwomanRequestReadReceipt: true,
          attachments: [{ blobId: 'b1', cid: 'c1@mailwoman', disposition: 'inline', type: 'image/png', name: 'a.png' }],
        },
      });
    });
  });

  it('without the options the create is the same object as before', async () => {
    await withInbox([email('a')], async (mail, { jmap }) => {
      jmap.mockClear();
      await mail.sendMessage({ to: 'you@example.org', subject: 'Hi', htmlBody: '<p>x</p>', requestReadReceipt: false });
      expect(sendRequests(jmap)[0]!.methodCalls).toEqual(
        expectedSend({ to: [{ name: null, email: 'you@example.org' }], rcptTo: [{ email: 'you@example.org' }] }),
      );
    });
  });

  it('a tracked send mints a token, appends its image after the body, and binds the created Email', async () => {
    const fetchMock = trackingFetch(minted());
    await withInbox([email('a')], async (mail, { jmap, toast }) => {
      jmap.mockClear();
      await mail.sendMessage({ to: 'you@example.org', bcc: 'b@example.org', subject: 'Hi', htmlBody: '<p>x</p>', openTracking: true });
      const mint = fetchMock.mock.calls.find((c) => (c[1] as RequestInit | undefined)?.method === 'POST')!;
      expect(JSON.parse(String((mint[1] as RequestInit).body))).toEqual({ subject: 'Hi', to: ['you@example.org', 'b@example.org'] });
      const draft = (sendRequests(jmap)[0]!.methodCalls[0]![1]['create'] as Record<string, Record<string, unknown>>)['draft']!;
      expect(draft['bodyValues']).toEqual({
        body: { value: '<p>x</p><img src="https://mail.example/t/tok123.gif" width="1" height="1" alt="">' },
      });
      const bind = fetchMock.mock.calls.find((c) => (c[1] as RequestInit | undefined)?.method === 'PUT')!;
      expect(String(bind[0])).toBe('/api/track/open/tok123');
      expect(JSON.parse(String((bind[1] as RequestInit).body))).toEqual({ emailId: 'draft1' });
      expect(toast).not.toHaveBeenCalledWith('error', expect.anything());
    });
  });

  it('does not mint a tracking image for an explicitly plain message', async () => {
    const fetchMock = trackingFetch(minted());
    await withInbox([email('a')], async (mail, {jmap}) => {
      jmap.mockClear();
      await mail.sendMessage({to:'you@example.org',subject:'plain',htmlBody:'',textBody:'literal <b> & text',openTracking:true});
      const draft=(sendRequests(jmap)[0]!.methodCalls[0]![1]['create'] as Record<string,Record<string,unknown>>)['draft']!;
      expect(draft['textBody']).toEqual([{partId:'body',type:'text/plain'}]);
      expect(draft['bodyValues']).toEqual({body:{value:'literal <b> & text'}});
      expect(draft['htmlBody']).toBeUndefined();
      expect(fetchMock.mock.calls.filter(([url])=>String(url).includes('/api/track/open'))).toHaveLength(0);
    });
  });

  it('refuses dispatch when account authority changes during token minting', async () => {
    let release!: (response:Response)=>void;
    let entered!: ()=>void;
    const started=new Promise<void>(resolve=>{entered=resolve;});
    vi.stubGlobal('fetch',vi.fn(async()=>{entered();return new Promise<Response>(resolve=>{release=resolve;});}));
    await withInbox([email('a')], async (mail,{jmap})=>{
      jmap.mockClear();
      const pending=mail.sendMessage({to:'you@example.org',subject:'held',htmlBody:'<p>private</p>',openTracking:true});
      const rejected=expect(pending).rejects.toThrow('different sign-in');
      await started;
      suspendAccountPreferences();
      release(minted());
      await rejected;
      expect(sendRequests(jmap)).toEqual([]);
    });
  });

  it('when no token can be minted nothing is sent', async () => {
    trackingFetch(new Response(JSON.stringify({ error: 'publicUrlRequired' }), { status: 409 }));
    await withInbox([email('a')], async (mail, { jmap }) => {
      jmap.mockClear();
      await expect(
        mail.sendMessage({ to: 'you@example.org', subject: 'Hi', htmlBody: '<p>x</p>', openTracking: true }),
      ).rejects.toThrow('Opens cannot be recorded right now');
      expect(sendRequests(jmap)).toEqual([]);
    });
  });

  it('a bind the server refuses is reported; the send itself stands', async () => {
    trackingFetch(minted(), 404);
    await withInbox([email('a')], async (mail, { jmap, toast }) => {
      jmap.mockClear();
      await mail.sendMessage({ to: 'you@example.org', subject: 'Hi', htmlBody: '<p>x</p>', openTracking: true });
      expect(sendRequests(jmap)).toHaveLength(1);
      expect(toast).toHaveBeenCalledWith('error', 'The message was sent, but its opens will not be recorded.');
    });
  });

  it('an offline tracked send is queued without an image and mints nothing yet', async () => {
    const fetchMock = trackingFetch(minted());
    const enqueueOffline = vi.fn(async () => undefined);
    await withDeps([email('a')], { online: () => false, enqueueOffline }, async (mail) => {
      await mail.sendMessage({ to: 'you@example.org', subject: 'Hi', htmlBody: '<p>x</p>', openTracking: true });
      expect(enqueueOffline).toHaveBeenCalledWith('send', {
        accountId: 'acct1',
        draft: {
          from: { name: null, email: 'me@example.org' },
          draftMailboxId: 'inbox',
          to: 'you@example.org',
          subject: 'Hi',
          htmlBody: '<p>x</p>',
          holdSeconds: 10,
        },
        track: true,
      });
      expect(fetchMock.mock.calls.filter(([url])=>String(url).includes('/api/track/open'))).toHaveLength(0);
    });
  });
});

describe('search folder catalogue refresh', () => {
 it('adds virtual folders without resetting selection and falls back after deletion', async () => {
  await withInbox([], async (mail, {jmap}) => {
   await mail.selectMailbox('archive');
   const virtual: Mailbox = {...MAILBOXES[0]!, id:'saved-invoices', name:'Invoices',role:null,mailwomanSearchQuery:'{"subject":"invoice"}'};
   const reply = (boxes: Mailbox[]): JmapResponse => ({methodResponses:[['Mailbox/get',{accountId:'acct1',state:'s',list:boxes,notFound:[]},'c0']],sessionState:'s'});
   jmap.mockResolvedValueOnce(reply([...MAILBOXES, virtual]));
   await mail.refreshFolders();
   expect(mail.mailboxes().some(box => box.id === virtual.id)).toBe(true);
   expect(mail.selectedMailboxId()).toBe('archive');
   await mail.selectMailbox(virtual.id);
   jmap.mockResolvedValueOnce(reply(MAILBOXES));
   await mail.refreshFolders();
   expect(mail.selectedMailboxId()).toBe('inbox');
  });
 });
});

// Session discovery and folder reads may finish after a newer authority wins.
describe('mail bootstrap authority', () => {
  it('marks an independently loaded reader without replacing the main folder list', async () => {
    await withInbox([email('main')],async(mail,{jmap})=>{
      const reader=mail.createReaderView();
      jmap.mockResolvedValueOnce({sessionState:'s',methodResponses:[['Email/get',{accountId:'acct1',state:'s',list:[email('other-folder',{mailboxIds:{archive:true}})],notFound:[]},'g']]});
      await reader.openMessage('other-folder');
      expect(mail.messages().map(item=>item.id)).toEqual(['main']);
      await mail.markRead('other-folder',true);
      expect(jmap.mock.calls.some(call=>(call[0] as JmapRequest).methodCalls.some(method=>method[0]==='Email/set'&&JSON.stringify(method[1]).includes('other-folder')))).toBe(true);
      expect(reader.openEmail()?.keywords?.['$seen']).toBe(true);
      expect(mail.selectedMailboxId()).toBe('inbox');
      reader.dispose();
    });
  });
  it('ignores session discovery that finishes after logout', async () => {
    const {client, jmap} = makeClient(() => []);
    let release!: (value:JmapSession) => void;
    const discovery = new Promise<JmapSession>(resolve => { release=resolve; });
    client.session = vi.fn(() => discovery);
    await createRoot(async dispose => {
      try {
        const mail=createMailSlice({client,showToast:vi.fn()});
        const loading=mail.login({username:'me@example.org',password:'p'});
        await vi.waitFor(() => expect(client.session).toHaveBeenCalledOnce());
        await mail.logout();
        release(SESSION);
        await loading;
        expect(mail.accountId()).toBeNull();
        expect(mail.mailboxes()).toEqual([]);
        expect(jmap).not.toHaveBeenCalled();
      } finally { dispose(); }
    });
  });
  it('ignores old folders after a same-ID different-authority login', async () => {
    const {client,jmap}=makeClient(() => []);
    let release!: (value:JmapResponse) => void;
    const folders=new Promise<JmapResponse>(resolve => { release=resolve; });
    jmap.mockImplementationOnce(() => folders);
    await createRoot(async dispose => {
      try {
        const mail=createMailSlice({client,showToast:vi.fn()});
        const old=mail.login({username:'old@example.org',password:'p'});
        await vi.waitFor(() => expect(jmap).toHaveBeenCalledOnce());
        client.login=vi.fn(async()=>({username:'new@example.org',accountId:'acct1',storageAuthority:'msa1_new_verified_authority'}));
        await mail.login({username:'new@example.org',password:'p'});
        const current=mail.mailboxes();
        release({methodResponses:[['Mailbox/get',{accountId:'acct1',state:'old',list:[{...MAILBOXES[0],id:'foreign',name:'Old realm'}],notFound:[]},'c0']],sessionState:'old'});
        await old;
        expect(mail.me()?.username).toBe('new@example.org');
        expect(mail.mailboxes()).toEqual(current);
        expect(mail.selectedMailboxId()).not.toBe('foreign');
      } finally { dispose(); }
    });
  });
});

describe('session mail cache integration',()=>{
 it('turns a queued idle hint into a single foreground read including the body lease',async()=>{
  const message=email('clicked',{htmlBody:[part('body','text/html')],bodyValues:{body:{value:'<p>Open<img src="cid:test"></p>'}}});
  await withInbox([message],async(mail,{jmap})=>{
   await loadSettings({refresh:true,fetcher:async()=>Response.json({settings:{
    'mail.cache.prefetchEnabled':{value:true,source:'user',locked:false},
    'mail.cache.preloadMessages':{value:true,source:'user',locked:false},
    'mail.cache.idleEnabled':{value:true,source:'user',locked:false},
   }})});
   mail.clearMailCache();jmap.mockClear();
   const stop=mail.prefetchMessage('clicked','idle');
   expect(mail.mailCacheStats().queued).toBe(1);
   const reader=mail.createReaderView();
   const opening=reader.openMessage('clicked');
   stop();
   await opening;
   expect(reader.openEmail()?.id).toBe('clicked');
   const reads=jmap.mock.calls.flatMap(([body])=>(body as JmapRequest).methodCalls.filter(call=>call[0]==='Email/get'));
   expect(reads.map(call=>call[1]['mailwomanBodyUse'])).toEqual([true]);
   reader.dispose();
  });
 });
 it('refreshes incomplete cached attachment metadata for the open reader even with refresh on open disabled',async()=>{
  const incomplete={...email('attachment',{hasAttachment:true}),attachments:[]};
  const complete={...incomplete,attachments:[part('pdf','application/pdf')]};
  await withInbox([incomplete],async(mail,{jmap,setSeed})=>{
   await loadSettings({refresh:true,fetcher:async()=>Response.json({settings:{
    'mail.cache.prefetchEnabled':{value:true,source:'user',locked:false},
    'mail.cache.dwellMs':{value:0,source:'user',locked:false},
    'mail.cache.refreshOnOpen':{value:false,source:'user',locked:false},
   }})});
   const stop=mail.prefetchMessage('attachment','hover');
   await vi.waitFor(()=>expect(mail.mailCacheStats().entries).toBe(1));
   stop();setSeed([complete]);jmap.mockClear();
   const reader=mail.createReaderView();
   await reader.openMessage('attachment');
   expect(reader.openEmail()).toMatchObject({attachments:complete.attachments});
   expect(mail.openEmail()).toBeNull();
   const reads=jmap.mock.calls.flatMap(([body])=>(body as JmapRequest).methodCalls.filter(call=>call[0]==='Email/get'));
   expect(reads.map(call=>call[1]['mailwomanBodyUse'])).toEqual([true]);
   reader.dispose();
  });
 });
 it('paints a default-policy prefetched body immediately while foreground refresh is pending',async()=>{
  const message=email('snappy',{htmlBody:[part('body','text/html')],bodyValues:{body:{value:'<p>Ready before the click</p>'}}});
  await withInbox([message],async(mail,{jmap})=>{
   await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{'mail.cache.dwellMs':{value:0,source:'user',locked:false}}}))});
   mail.clearMailCache();const stop=mail.prefetchMessage('snappy','hover');
   await vi.waitFor(()=>expect(mail.mailCacheStats().entries).toBe(1));stop();
   let finish!:(value:JmapResponse)=>void;
   jmap.mockImplementationOnce(()=>new Promise<JmapResponse>(resolve=>{finish=resolve;}));
   const opening=mail.openMessage('snappy');
   expect(mail.sanitizedHtml()).toContain('Ready before the click');
   expect(mail.readLoading()).toBe(false);
   await vi.waitFor(()=>expect(finish).toBeDefined());
   finish({methodResponses:[['Email/get',{accountId:'acct1',list:[message]},'g']],sessionState:'s'});
   await opening;
  });
 });
 it('shares one foreground body read when two readers promote a metadata-only prefetch',async()=>{
  const metadata=email('expired',{htmlBody:[part('body','text/html')]});
  await withInbox([metadata],async(mail,{jmap,setSeed})=>{
   await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{
    'mail.cache.prefetchEnabled':{value:true,source:'user',locked:false},'mail.cache.preloadMessages':{value:true,source:'user',locked:false},
    'mail.cache.dwellMs':{value:0,source:'user',locked:false},'mail.cache.refreshOnOpen':{value:false,source:'user',locked:false},
   }}))});
   let finish!:(value:JmapResponse)=>void;jmap.mockClear();jmap.mockImplementationOnce(()=>new Promise<JmapResponse>(resolve=>{finish=resolve;}));
   const stop=mail.prefetchMessage('expired','hover');await vi.waitFor(()=>expect(mail.mailCacheStats().inflight).toBe(1));
   setSeed([{...metadata,bodyValues:{body:{value:'<p>Restored content</p>'}}}]);
   const view=mail.createReaderView();
   const opening=mail.openMessage('expired'),other=view.openMessage('expired');
   finish({methodResponses:[['Email/get',{accountId:'acct1',list:[metadata]},'g']],sessionState:'s'});
   await Promise.all([opening,other]);stop();expect(mail.sanitizedHtml()).toContain('Restored content');
   expect(view.sanitizedHtml()).toContain('Restored content');view.dispose();
   const gets=jmap.mock.calls.flatMap(([body])=>(body as JmapRequest).methodCalls.filter(call=>call[0]==='Email/get'));
   expect(gets.map(call=>call[1]['mailwomanBodyUse'])).toEqual([false,true]);
   expect(mail.mailCacheStats().entries).toBe(1);
  });
 });
 it.each(['cid:logo','https://example.test/image.png'])('restores the server body before publishing cached HTML media (%s)',async source=>{
  const message=email('media',{htmlBody:[part('body','text/html')],bodyValues:{body:{value:`<p>Hello</p><img src="${source}">`}}});
  await withInbox([message],async(mail,{jmap})=>{
   await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{
    'mail.cache.prefetchEnabled':{value:true,source:'user',locked:false},'mail.cache.preloadMessages':{value:true,source:'user',locked:false},
    'mail.cache.dwellMs':{value:0,source:'user',locked:false},'mail.cache.refreshOnOpen':{value:false,source:'user',locked:false},
   }}))});
   mail.clearMailCache();
   const stop=mail.prefetchMessage('media','hover');await vi.waitFor(()=>expect(mail.mailCacheStats().entries).toBe(1));stop();
   let finish!:(value:JmapResponse)=>void;
   jmap.mockClear();jmap.mockImplementationOnce(()=>new Promise<JmapResponse>(resolve=>{finish=resolve;}));
   const opening=mail.openMessage('media');
   await vi.waitFor(()=>expect(jmap).toHaveBeenCalledTimes(1));
   expect((jmap.mock.calls[0]![0] as JmapRequest).methodCalls[0]![1]['mailwomanBodyUse']).toBe(true);
   expect(mail.sanitizedHtml()).toBeNull();
   finish({methodResponses:[['Email/get',{accountId:'acct1',list:[{id:'media'}]},'body-use']],sessionState:'s'});
   await opening;expect(mail.sanitizedHtml()).toContain('Hello');
   jmap.mockClear();await mail.openMessage('media');
   expect(jmap.mock.calls.flatMap(([body])=>(body as JmapRequest).methodCalls).some(call=>call[2]==='body-use')).toBe(false);
  });
 });
 it('opens a cached text body without waiting for a shared background retention renewal',async()=>{
  const message=email('text',{textBody:[part('body','text/plain')],bodyValues:{body:{value:'Ready to read'}}});
  await withInbox([message],async(mail,{jmap})=>{
   await loadSettings({refresh:true,fetcher:async()=>Response.json({settings:{
    'mail.cache.prefetchEnabled':{value:true,source:'user',locked:false},
    'mail.cache.dwellMs':{value:0,source:'user',locked:false},
    'mail.cache.refreshOnOpen':{value:false,source:'user',locked:false},
   }})});
   mail.clearMailCache();
   const stop=mail.prefetchMessage('text','hover');
   await vi.waitFor(()=>expect(mail.mailCacheStats().entries).toBe(1));stop();
   let reject!: (error:Error)=>void;
   jmap.mockClear();
   jmap.mockImplementationOnce(()=>new Promise<JmapResponse>((_,refuse)=>{reject=refuse;}));
   const reader=mail.createReaderView();
   await Promise.all([mail.openMessage('text'),reader.openMessage('text')]);
   expect(reader.sanitizedHtml()).toContain('Ready to read');
   expect(reader.readLoading()).toBe(false);
   await vi.waitFor(()=>expect(jmap).toHaveBeenCalledOnce());
   expect((jmap.mock.calls[0]![0] as JmapRequest).methodCalls[0]![2]).toBe('body-use');
   expect(jmap.mock.calls[0]![1]).toMatchObject({pace:'background'});
   reject(new Error('retention temporarily unavailable'));
   await new Promise(resolve=>setTimeout(resolve,0));
   expect(reader.error()).toBeUndefined();
   expect(reader.sanitizedHtml()).toContain('Ready to read');
   reader.dispose();
   jmap.mockClear();
   jmap.mockImplementationOnce(()=>new Promise<JmapResponse>(()=>undefined));
   await mail.openMessage('text');
   await vi.waitFor(()=>expect(jmap).toHaveBeenCalledOnce());
   const renewal=(jmap.mock.calls[0]![1] as JmapCallOptions).signal;
   expect(renewal?.aborted).toBe(false);
   await mail.logout();
   expect(renewal?.aborted).toBe(true);
  });
 });
 it('prefetches full messages without opening, marking read, receipt, or signing operations',async()=>{
  await withInbox([email('a')],async(mail,{jmap})=>{
   await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{'mail.cache.prefetchEnabled':{value:true,source:'user',locked:false},'mail.cache.preloadMessages':{value:true,source:'user',locked:false},'mail.cache.dwellMs':{value:0,source:'user',locked:false}}}))});
   mail.clearMailCache();jmap.mockClear();const stop=mail.prefetchMessage('a','hover');
   await vi.waitFor(()=>expect(mail.mailCacheStats().entries).toBe(1));
   expect(mail.openEmail()).toBeNull();
   expect(jmap.mock.calls.flatMap(([body])=>(body as JmapRequest).methodCalls.map(([method])=>method))).toEqual(['Email/get']);
   expect((jmap.mock.calls[0]![0] as JmapRequest).methodCalls[0]![1]['mailwomanBodyUse']).toBe(false);
   stop();mail.clearMailCache();expect(mail.mailCacheStats().entries).toBe(0);
  });
 });
 it('reuses the refreshed first page on a folder revisit without any open reader',async()=>{
  await withInbox([email('old')],async(mail,{jmap,setSeed})=>{
   const respond=jmap.getMockImplementation()!;
   jmap.mockImplementation(async (request:JmapRequest)=>{
    const response:JmapResponse=await respond(request);
    const query=response.methodResponses.find(row=>row[0]==='Email/query');
    if(query)Object.assign(query[1],{canCalculateChanges:true,queryState:'q2'});
    return response;
   });
   setSeed([email('updated')]);
   await mail.refreshCurrentMailbox();
   expect(mail.messages().map(v=>v.id)).toEqual(['updated']);
   setSeed([email('other')]);await mail.selectMailbox('archive');
   setSeed([email('newest')]);
   const loading=mail.selectMailbox('inbox');
   expect(mail.messages().map(v=>v.id)).toEqual(['updated']);
   expect(mail.listLoading()).toBe(false);
   await loading;
   expect(mail.messages().map(v=>v.id)).toEqual(['newest']);
  });
 });
 it('paints the requested cached folder without inert loading while refresh is delayed',async()=>{
  await withInbox([email('inbox-old')],async(mail,{jmap,setSeed})=>{
   setSeed([email('archive')]);await mail.selectMailbox('archive');
   let finish!:(response:JmapResponse)=>void;
   jmap.mockImplementationOnce(()=>new Promise<JmapResponse>(resolve=>{finish=resolve;}));
   const loading=mail.selectMailbox('inbox');
   expect(mail.messages().map(v=>v.id)).toEqual(['inbox-old']);expect(mail.listLoading()).toBe(false);
   await Promise.resolve();
   finish({methodResponses:[['Email/query',{accountId:'acct1',ids:['fresh'],total:1},'q'],['Email/get',{accountId:'acct1',list:[email('fresh')]},'g']],sessionState:'s'});
   await loading;expect(mail.messages().map(v=>v.id)).toEqual(['fresh']);
  });
 });
 it('marks messages answered or forwarded by hand through the keyword path',async()=>{
  await withInbox([email('a'),email('b')],async(mail,{jmap})=>{
   await mail.selectMailbox('inbox');
   jmap.mockClear();
   await mail.markReplyState(['a','b'],'$answered',true);
   const patches=jmap.mock.calls.flatMap(call=>(call[0] as JmapRequest).methodCalls.filter(c=>c[0]==='Email/set'));
   expect(JSON.stringify(patches)).toContain('keywords/$answered');
   expect(mail.messages().every(message=>message.keywords?.['$answered']===true)).toBe(true);
   await mail.markReplyState('a','$forwarded',true);
   expect(mail.messages().find(message=>message.id==='a')?.keywords?.['$forwarded']).toBe(true);
   await mail.markReplyState('a','$forwarded',false);
   expect(mail.messages().find(message=>message.id==='a')?.keywords?.['$forwarded']).toBeUndefined();
   await mail.markReplyState('a','$answered',false);
   expect(mail.messages().find(message=>message.id==='a')?.keywords?.['$answered']).toBeUndefined();
   expect(mail.messages().find(message=>message.id==='b')?.keywords?.['$answered']).toBe(true);
  });
 });
 it('invalidates optimistic mutations without aborting an unrelated foreground response',async()=>{
  await withInbox([email('a')],async(mail,{jmap})=>{
   let finish!:(response:JmapResponse)=>void;
   jmap.mockImplementationOnce(()=>new Promise<JmapResponse>(resolve=>{finish=resolve;}));
   // The list request is sent after the stored first-page read (0dfd1ae06): wait
   // for it, so the held response is the list's and not the flag's Email/set.
   const loading=mail.selectMailbox('archive');await vi.waitFor(()=>expect(finish).toBeDefined());
   await mail.flagMessage('a',true);
   finish({methodResponses:[['Email/query',{accountId:'acct1',ids:['b']},'q'],['Email/get',{accountId:'acct1',list:[email('b')]},'g']],sessionState:'s'});
   await loading;expect(mail.messages().map(v=>v.id)).toEqual(['b']);expect(mail.mailCacheStats().entries).toBe(0);
  });
 });
 it('offline search supersedes an older online response',async()=>{
  let online=true;
  await withDeps([email('a')],{online:()=>online,searchOffline:()=>[email('offline')]},async(mail,{jmap})=>{
   let finish!:(response:JmapResponse)=>void;jmap.mockImplementationOnce(()=>new Promise<JmapResponse>(resolve=>{finish=resolve;}));
   // Wait until the online request is in flight before going offline.
   const previous=mail.searchMessages('older');await vi.waitFor(()=>expect(finish).toBeDefined());online=false;await mail.searchMessages('newer');
   finish({methodResponses:[['Email/query',{accountId:'acct1',ids:['old']},'q'],['Email/get',{accountId:'acct1',list:[email('old')]},'g']],sessionState:'s'});
   await previous;expect(mail.messages().map(v=>v.id)).toEqual(['offline']);expect(mail.listLoading()).toBe(false);
  });
 });
 it('uses an explicit current-account sent-copy folder and rejects unknown destinations before submission',async()=>{
  await withInbox([email('a')],async(mail,{jmap})=>{
   await mail.sendMessage({to:'recipient@example.org',subject:'Hi',htmlBody:'Hello',sentMailboxId:'archive'});
   const submission=jmap.mock.calls.find(([request])=>(request as JmapRequest).methodCalls.some(([method])=>method==='EmailSubmission/set'))?.[0] as JmapRequest;
   expect(submission.methodCalls.find(([method])=>method==='EmailSubmission/set')?.[1]['onSuccessUpdateEmail']).toEqual({'#send':{mailboxIds:{archive:true},'keywords/$draft':null}});
   jmap.mockClear();await expect(mail.sendMessage({to:'recipient@example.org',subject:'Hi',htmlBody:'Hello',sentMailboxId:'unknown'})).rejects.toThrow();expect(jmap).not.toHaveBeenCalled();
  });
 });
});

it('reconciles a successful send in place without clearing the reader or selected rows',async()=>{
 await withInbox([email('a'),email('b')],async(mail)=>{
  await mail.openMessage('a');mail.setSelection(['b']);
  const selected=[...mail.selectedIds()];await mail.sendMessage({to:'you@example.org',subject:'Hi',htmlBody:'hello',holdSeconds:0});
  expect(mail.openEmail()?.id).toBe('a');expect([...mail.selectedIds()]).toEqual(selected);
 });
});
it('releases the composer while post-send folder reconciliation is still pending',async()=>{
 await withInbox([email('a')],async(mail,{jmap})=>{
  const initial=jmap.getMockImplementation()!;
  let release!:()=>void;
  const gate=new Promise<void>(resolve=>{release=resolve;});
  let waiting=false,accepted=false;
  jmap.mockImplementation(async (request:JmapRequest)=>{
   if(request.methodCalls.some(call=>call[0]==='Mailbox/get')){
    waiting=true;
    await gate;
   }
   return initial(request);
  });
  const sending=mail.sendMessage({to:'you@example.org',subject:'Hi',htmlBody:'hello',holdSeconds:0,backgroundRefresh:true}).then(()=>{accepted=true;});
  try {
   await vi.waitFor(()=>expect(waiting).toBe(true));
   expect(accepted).toBe(true);
  } finally {release();await sending;}
 });
});
it('does not turn an accepted send into a failed send when post-send reconciliation fails',async()=>{
 await withInbox([email('a')],async(mail,{jmap})=>{
  const initial=jmap.getMockImplementation()!;let submitted=false;
  jmap.mockImplementation(async (request:JmapRequest)=>{if(submitted)throw new Error('refresh failed');const response=await initial(request);if(request.methodCalls.some(call=>call[0]==='EmailSubmission/set'))submitted=true;return response;});
  await expect(mail.sendMessage({to:'you@example.org',subject:'Hi',htmlBody:'hello',holdSeconds:0})).resolves.toBeUndefined();
  expect(submitted).toBe(true);
 });
});

it('retains the send idempotency key after an unacknowledged submission',async()=>{
 await withInbox([email('a')],async(mail,{client})=>{
  const initial=client.jmap,keys:Array<string|false|undefined>=[];let fail=true;
  client.jmap=vi.fn(async(request:JmapRequest,options?:JmapCallOptions)=>{
   if(request.methodCalls.some(call=>call[0]==='EmailSubmission/set')){keys.push(options?.idempotencyKey);if(fail){fail=false;throw new ApiError(503,'Acknowledgement lost',{code:'outcomeUnknown'});}}
   return initial(request,options);
  });
  const input={to:'you@example.org',subject:'Only once',htmlBody:'hello',holdSeconds:0};
  await expect(mail.sendMessage(input)).rejects.toMatchObject({code:'outcomeUnknown'});await mail.sendMessage(input);
  expect(keys).toHaveLength(2);expect(keys[0]).toBeTruthy();expect(keys[1]).toBe(keys[0]);
 });
});
it.each(['offline','network'] as const)('reports an actual submission failure by transport outcome (%s)',async reason=>{
 await withInbox([email('a')],async(mail,{jmap})=>{
  const initial=jmap.getMockImplementation()!;
  const failure=new NetworkError('Submission transport unavailable',reason);
  jmap.mockImplementation(async (request:JmapRequest)=>{
   if(request.methodCalls.some(([method])=>method==='EmailSubmission/set'))throw failure;
   return initial(request);
  });
  const send=mail.sendMessage({to:'you@example.org',subject:'Hi',htmlBody:'hello',holdSeconds:0});
  if(reason==='offline')await expect(send).rejects.toBe(failure);
  else await expect(send).rejects.toMatchObject({code:'outcomeUnknown'});
 });
});

it('starts mailbox discovery during recovery but keeps the shell gated until drafts are ready',async()=>{
 const {client,jmap}=makeClient(()=>[email('a')]);
 let resume!:()=>void;
 const blocked=new Promise<void>(resolve=>{resume=resolve;});
 const hydrate=vi.spyOn(draftStore,'hydrateDrafts').mockReturnValueOnce(blocked);
 await createRoot(async dispose=>{
  const mail=createMailSlice({client,showToast:vi.fn()});
  const boot=mail.init();
  try {
   await vi.waitFor(()=>expect(jmap.mock.calls.some(([request])=>(request as JmapRequest).methodCalls.some(call=>call[0]==='Mailbox/get'))).toBe(true));
   expect(mail.authChecked()).toBe(false);
   resume();
   await boot;
   expect(mail.authChecked()).toBe(true);
  } finally {resume();hydrate.mockRestore();dispose();}
 });
});

it('does not expose a refused account when discovery fails during draft recovery',async()=>{
 const {client}=makeClient(()=>[]);
 const session=vi.fn().mockRejectedValue(new ApiError(401,'signed out'));
 let resume!:()=>void;
 const blocked=new Promise<void>(resolve=>{resume=resolve;});
 const hydrate=vi.spyOn(draftStore,'hydrateDrafts').mockReturnValueOnce(blocked);
 await createRoot(async dispose=>{
  const mail=createMailSlice({client:{...client,session},showToast:vi.fn()});
  const exposed=vi.fn();
  createComputed(()=>{if(mail.authChecked()&&mail.me())exposed();});
  const boot=mail.init();
  try{
   await vi.waitFor(()=>expect(session).toHaveBeenCalled());
   resume();
   await boot;
   expect(mail.authChecked()).toBe(true);
   expect(mail.me()).toBeNull();
   expect(exposed).not.toHaveBeenCalled();
  }finally{resume();hydrate.mockRestore();dispose();}
 });
});
