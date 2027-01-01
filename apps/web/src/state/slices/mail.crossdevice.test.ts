import type {JmapCallOptions} from '../../api/client.ts';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRoot } from 'solid-js';
import { createMailSlice, type MailSlice } from './mail.ts';
import type { SliceContext } from './context.ts';
import { DEFAULT_PREFS, savePrefs } from '../../screens/Settings/prefs.ts';
import type { Client, Me } from '../../api/client.ts';
import { CAP_MAIL, type Email, type JmapRequest, type JmapResponse, type JmapSession, type Mailbox } from '../../api/jmap-types.ts';

vi.mock('../../api/accountPreferences.ts', () => { let value: Record<string, unknown> = {}; return { accountUiPreferences: () => value, setAccountUiPreferences: (patch: Record<string, unknown>) => { value = {...value, ...patch}; } }; });

// Open readers follow changes made on another device (t39 L8). The fake server
// keeps the messages; "another device" edits that copy directly, then the push
// path (refreshCurrentMailbox) runs, as the realtime StateChange makes it run.

let BOXES: Mailbox[] = [
  { id: 'inbox', name: 'Inbox', parentId: null, role: 'inbox', sortOrder: 0, totalEmails: 0, unreadEmails: 0 },
  { id: 'archive', name: 'Archive', parentId: null, role: 'archive', sortOrder: 1, totalEmails: 0, unreadEmails: 0 },
  { id: 'trash', name: 'Trash', parentId: null, role: 'trash', sortOrder: 2, totalEmails: 0, unreadEmails: 0 },
];
const SESSION: JmapSession = {
  capabilities: {}, accounts: { acct1: { name: 'T', isPersonal: true, isReadOnly: false, accountCapabilities: {} } },
  primaryAccounts: { [CAP_MAIL]: 'acct1' }, username: 'me@example.org', apiUrl: '/jmap/api', downloadUrl: '/d', uploadUrl: '/u', eventSourceUrl: '/e', state: 's0',
};
const msg = (id: string): Email => ({ id, mailboxIds: { inbox: true }, from: [{ name: null, email: `${id}@example.org` }], to: [{ name: null, email: 'me@example.org' }], subject: `Subject ${id}`, receivedAt: '2026-01-01T00:00:00Z', preview: id, keywords: { $seen: true } }) as Email;

function server(seed: Email[]) {
  const store = new Map(seed.map((e) => [e.id, structuredClone(e)]));
  const jmap = vi.fn(async (body: JmapRequest): Promise<JmapResponse> => {
    const out: JmapResponse['methodResponses'] = [];
    let queried: string[] = [];
    for (const [name, args, callId] of body.methodCalls) {
      if (name === 'Mailbox/get') out.push(['Mailbox/get', { accountId: 'acct1', state: 's', list: BOXES, notFound: [] }, callId]);
      else if (name === 'Email/query') {
        const inMailbox = (args['filter'] as { inMailbox?: string } | undefined)?.inMailbox;
        queried = [...store.values()].filter((e) => inMailbox === undefined || e.mailboxIds?.[inMailbox]).map((e) => e.id);
        out.push(['Email/query', { accountId: 'acct1', ids: queried, total: queried.length }, callId]);
      } else if (name === 'Email/get') {
        const ids = (args['ids'] as string[] | undefined) ?? queried;
        out.push(['Email/get', { accountId: 'acct1', state: 's', list: ids.filter((id) => store.has(id)).map((id) => structuredClone(store.get(id)!)), notFound: ids.filter((id) => !store.has(id)) }, callId]);
      } else if (name === 'Email/set') {
        const update = (args['update'] ?? {}) as Record<string, Record<string, unknown>>;
        for (const [id, patch] of Object.entries(update)) if (patch['mailboxIds']) store.get(id)!.mailboxIds = patch['mailboxIds'] as Record<string, boolean>;
        out.push(['Email/set', { accountId: 'acct1', updated: Object.fromEntries(Object.keys(update).map((id) => [id, null])) }, callId]);
      } else out.push([name, {}, callId]);
    }
    return { methodResponses: out, sessionState: 's' };
  });
  const client = {
    login: vi.fn(async (): Promise<Me> => ({ username: 'me@example.org', accountId: 'acct1' })), logout: vi.fn(async () => undefined),
    me: vi.fn(async (): Promise<Me> => ({ username: 'me@example.org', accountId: 'acct1' })), session: vi.fn(async () => SESSION),
    jmap, sanitize: vi.fn(async (h: string) => h), onNetwork: vi.fn(() => () => undefined),
  } as unknown as Client;
  return { client, store };
}

async function withSlice(seed: Email[], run: (mail: MailSlice, s: ReturnType<typeof server>) => Promise<void>): Promise<void> {
  const s = server(seed);
  const ctx: SliceContext = { client: s.client, showToast: vi.fn() };
  await createRoot(async (dispose) => {
    const mail = createMailSlice(ctx);
    await mail.login({ username: 'me@example.org', password: 'p' });
    await run(mail, s);
    dispose();
  });
}

const BASE_BOXES = [...BOXES];
beforeEach(() => { localStorage.clear(); savePrefs(DEFAULT_PREFS); BOXES = [...BASE_BOXES]; });

describe('open messages follow another device', () => {
  it('a flag and a move made elsewhere reach the open reader; the move is a notice, the body stays', async () => {
    await withSlice([msg('a')], async (mail, s) => {
      const view = mail.createReaderView();
      await view.openMessage('a');
      s.store.get('a')!.keywords = { $seen: true, $flagged: true };
      s.store.get('a')!.mailboxIds = { archive: true };
      await mail.refreshCurrentMailbox();
      await vi.waitFor(() => expect(view.remoteChange()).toEqual({ kind: 'moved', mailboxIds: { archive: true } }));
      expect(view.openEmail()?.keywords?.['$flagged']).toBe(true);
      expect(view.openEmail()?.id).toBe('a');
      view.dispose();
    });
  });

  it('a message deleted elsewhere stays open with a notice', async () => {
    await withSlice([msg('a')], async (mail, s) => {
      const view = mail.createReaderView();
      await view.openMessage('a');
      s.store.delete('a');
      await mail.refreshCurrentMailbox();
      await vi.waitFor(() => expect(view.remoteChange()).toEqual({ kind: 'deleted' }));
      expect(view.openEmail()?.id).toBe('a');
      view.dispose();
    });
  });

  it("this window's own move is not reported as a change from elsewhere", async () => {
    await withSlice([msg('a')], async (mail, s) => {
      const view = mail.createReaderView();
      await view.openMessage('a');
      await mail.archiveMessage('a');
      expect(s.store.get('a')!.mailboxIds).toEqual({ archive: true });
      await mail.refreshCurrentMailbox();
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(view.remoteChange()).toBeNull();
      expect(view.openEmail()?.mailboxIds).toEqual({ archive: true });
      view.dispose();
    });
  });

  it('a folder created, then deleted, on another device appears and leaves the folder list', async () => {
    await withSlice([msg('a')], async (mail) => {
      BOXES = [...BOXES, { id: 'new', name: 'Projects', parentId: null, role: null, sortOrder: 9, totalEmails: 0, unreadEmails: 0 }];
      await mail.refreshFolders();
      await vi.waitFor(() => expect(mail.mailboxes().map((b) => b.name)).toContain('Projects'));
      BOXES = BOXES.filter((b) => b.id !== 'new');
      await mail.refreshFolders();
      await vi.waitFor(() => expect(mail.mailboxes().map((b) => b.name)).not.toContain('Projects'));
      expect(mail.mailboxes().map((b) => b.id)).toEqual(expect.arrayContaining(['inbox', 'archive', 'trash']));
    });
  });
});

it('shows new mail without waiting for a slow folder-count request',async()=>{
 await withSlice([msg('old')],async(mail,s)=>{
  const original=s.client.jmap;let release!:(value:JmapResponse)=>void;let held:JmapRequest|undefined;
  s.client.jmap=vi.fn((request:JmapRequest,options?:JmapCallOptions):Promise<JmapResponse>=>{if(!held&&request.methodCalls.some(([method])=>method==='Mailbox/changes'||method==='Mailbox/get')){held=request;return new Promise<JmapResponse>(resolve=>{release=resolve;});}return original(request,options);});
  s.store.set('new',msg('new'));const refreshing=mail.refreshCurrentMailbox();
  try{await vi.waitFor(()=>expect(mail.messages().map(row=>row.id)).toContain('new'));}finally{if(held)release(await original(held));await refreshing;}
 });
});
it('an explicit full refresh pulls upstream before replacing the visible list',async()=>{
 await withSlice([msg('old')],async(mail,s)=>{
  const refresh=vi.fn(async()=>{s.store.set('arrived',msg('arrived'));});s.client.refreshMailbox=refresh;
  await mail.refreshCurrentMailbox({upstream:true});expect(refresh).toHaveBeenCalledWith('acct1','inbox');expect(mail.messages().map(row=>row.id)).toContain('arrived');
 });
});

it('advances an unchanged folder cursor without fetching an empty folder list',async()=>{
 await withSlice([msg('old')],async(mail,s)=>{
  const original=s.client.jmap, cursors:string[]=[];
  const boxes=mail.mailboxes();
  s.client.jmap=vi.fn(async(request:JmapRequest,options?:JmapCallOptions):Promise<JmapResponse>=>{
   const changes=request.methodCalls.find(([method])=>method==='Mailbox/changes');
   if(!changes)return original(request,options);
   const since=String(changes[1]['sinceState']);cursors.push(since);
   return {sessionState:'s',methodResponses:[['Mailbox/changes',{accountId:'acct1',oldState:since,newState:'after',created:[],updated:[],destroyed:[],hasMoreChanges:false},changes[2]]]};
  });
  await mail.refreshCurrentMailbox();await mail.refreshCurrentMailbox();
  await vi.waitFor(()=>expect(cursors).toEqual(['s','after']));
  expect(vi.mocked(s.client.jmap).mock.calls.flatMap(([request])=>request.methodCalls).filter(([method])=>method==='Mailbox/get')).toHaveLength(0);
  expect(mail.mailboxes()).toBe(boxes);expect(mail.messages().map(row=>row.id)).toEqual(['old']);
 });
});

it('retries a failed pushed-list update without a second push or manual refresh',async()=>{
 await withSlice([msg('old')],async(mail,s)=>{
  const original=s.client.jmap;let failed=false;
  s.client.jmap=vi.fn(async(request:JmapRequest,options?:JmapCallOptions):Promise<JmapResponse>=>{if(!failed&&request.methodCalls.some(([method])=>method==='Email/query'||method==='Email/queryChanges')){failed=true;throw new Error('temporary query failure');}return original(request,options);});
  s.store.set('arrived',msg('arrived'));await mail.refreshCurrentMailbox();
  expect(failed).toBe(true);await vi.waitFor(()=>expect(mail.messages().map(row=>row.id)).toContain('arrived'),{timeout:2500});
 });
});

it('keeps unchanged rows mounted on a network refresh and replaces only edited headers',async()=>{
  await withSlice([msg('a'),msg('b'),msg('c')],async(mail,s)=>{
    const original=mail.messages();
    expect(original).toHaveLength(3);
    await mail.refreshCurrentMailbox();
    expect(mail.messages()).toBe(original);
    s.store.get('b')!.keywords={$seen:true,$flagged:true};
    await mail.refreshCurrentMailbox();
    const updated=mail.messages();
    expect(updated[0]).toBe(original[0]);
    expect(updated[1]).not.toBe(original[1]);
    expect(updated[1]?.keywords?.['$flagged']).toBe(true);
    expect(updated[2]).toBe(original[2]);
    s.store.delete('a');
    await mail.refreshCurrentMailbox();
    expect(mail.messages()).toHaveLength(2);
    expect(mail.messages()[0]).toBe(updated[1]);
    expect(mail.messages()[1]).toBe(updated[2]);
  });
});

it('cancels a superseded reader refresh and ignores its late deletion notice',async()=>{
  await withSlice([msg('a')],async(mail,s)=>{
    const view=mail.createReaderView();
    await view.openMessage('a');
    const original=s.client.jmap;
    let signal:AbortSignal|undefined,finish!:(res:JmapResponse)=>void;
    s.client.jmap=vi.fn(async(request:JmapRequest,options?:JmapCallOptions):Promise<JmapResponse>=>{
      if(!signal&&request.methodCalls.some(([method,,id])=>method==='Email/get'&&id==='s')){
        signal=options?.signal;
        return new Promise(resolve=>{finish=resolve;});
      }
      return original(request,options);
    });
    await mail.refreshCurrentMailbox();
    expect(signal?.aborted).toBe(false);
    s.store.get('a')!.keywords={$seen:true,$flagged:true};
    await mail.refreshCurrentMailbox();
    expect(signal?.aborted).toBe(true);
    await vi.waitFor(()=>expect(view.openEmail()?.keywords?.['$flagged']).toBe(true));
    finish({sessionState:'old',methodResponses:[['Email/get',{accountId:'acct1',list:[],notFound:['a']},'s']]});
    await new Promise(resolve=>setTimeout(resolve,0));
    expect(view.remoteChange()).toBeNull();
    view.dispose();
  });
});
