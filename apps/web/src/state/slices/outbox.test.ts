import {notifyEvent} from '../../realtime/notificationEvents.ts';
vi.mock('../../realtime/notificationEvents.ts',()=>({notifyEvent:vi.fn()}));
import { describe, it, expect, vi } from 'vitest';
import { createRoot } from 'solid-js';
import { createOutboxSlice, outboxStateOf, type OutboxSlice, type OutboxSubmission } from './outbox.ts';
import type { SliceContext } from './context.ts';
import type { Client } from '../../api/client.ts';
import {
  CAP_MAIL,
  CAP_SUBMISSION,
  type EmailSubmission,
  type Identity,
  type JmapRequest,
  type JmapResponse,
  type JmapSession,
} from '../../api/jmap-types.ts';

const SESSION: JmapSession = {
  capabilities: {},
  accounts: { acct1: { name: 'T', isPersonal: true, isReadOnly: false, accountCapabilities: {} } },
  primaryAccounts: { [CAP_MAIL]: 'acct1' },
  username: 'me@example.org',
  apiUrl: '/a', downloadUrl: '/d', uploadUrl: '/u', eventSourceUrl: '/e', state: 's0',
};

function sub(id: string, over: Partial<OutboxSubmission> = {}): OutboxSubmission {
  return { id, emailId: `e-${id}`, identityId: null, sendAt: null, undoStatus: 'pending', mailwomanHoldSeconds: 10, ...over };
}

/** The entry for one id in an `EmailSubmission/set` update response. */
type SetResult = { updated: Partial<OutboxSubmission> | null } | { notUpdated: { type: string; description?: string } };

/**
 * What the engine answers a release with when the mail server accepted the
 * message: the object `release_submission` builds in
 * `crates/mw-engine/src/jmap.rs` (the `updated` entry of `submission_set`).
 */
const RELEASED_AND_SENT: SetResult = {
  updated: {
    undoStatus: 'final', sendAt: null, mailwomanHoldSeconds: 0, mailwomanHold: null,
    mailwomanFailed: false, mailwomanAttempts: 0, mailwomanLastError: null, mailwomanNextAttemptAt: null,
  },
};
/** The same, when the mail server accepted nothing: released, pending, backing off. */
const RELEASED_NOT_ACCEPTED: SetResult = {
  updated: {
    undoStatus: 'pending', sendAt: null, mailwomanHoldSeconds: 0, mailwomanHold: null,
    mailwomanFailed: false, mailwomanAttempts: 1, mailwomanLastError: 'transport error: connection refused',
    mailwomanNextAttemptAt: '2026-01-01T00:00:30Z',
  },
};
/** `cancel_submission` / `release_submission` on a row that is no longer pending. */
const REFUSED_FINAL: SetResult = {
  notUpdated: { type: 'serverFail', description: 'backend protocol error: submission a is final and cannot be released' },
};
/** A cancel that took effect: `submission_set` inserts `null` for the id. */
const CANCELED: SetResult = { updated: null };

const IDENTITY: Identity = {
  id: 'id1', name: 'Work', email: 'work@example.org', replyTo: null,
  signatureHtml: '<b>W</b>', signatureText: 'Cheers', sentMailboxId: 'sent',
};

function makeClient(
  subs: EmailSubmission[],
  setResult: SetResult = CANCELED,
): { client: Client; jmap: ReturnType<typeof vi.fn> } {
  const jmap = vi.fn(async (body: JmapRequest): Promise<JmapResponse> => {
    const names = body.methodCalls.map((c) => c[0]);
    if (names.includes('EmailSubmission/set')) {
      const call = body.methodCalls[0]!;
      const id = Object.keys((call[1] as { update: Record<string, unknown> }).update)[0]!;
      const result =
        'updated' in setResult
          ? { accountId: 'acct1', updated: { [id]: setResult.updated } }
          : { accountId: 'acct1', updated: {}, notUpdated: { [id]: setResult.notUpdated } };
      return { methodResponses: [['EmailSubmission/set', result, call[2]]], sessionState: 's' };
    }
    if (names.includes('Email/get')) {
      const call = body.methodCalls[0]!;
      const ids = (call[1] as { ids: string[] }).ids;
      const list = ids.map((id) => ({ id, subject: `Subject of ${id}`, to: [{ name: null, email: `${id}@example.net` }] }));
      return { methodResponses: [['Email/get', { accountId: 'acct1', state: 's', list, notFound: [] }, call[2]]], sessionState: 's' };
    }
    if (names.includes('EmailSubmission/query')) {
      return {
        methodResponses: [
          ['EmailSubmission/query', { accountId: 'acct1', ids: subs.map((s) => s.id) }, 'q'],
          ['EmailSubmission/get', { accountId: 'acct1', state: 's', list: subs, notFound: [] }, 'g'],
        ],
        sessionState: 's',
      };
    }
    if (names.includes('Identity/get')) {
      return { methodResponses: [['Identity/get', { accountId: 'acct1', state: 's', list: [IDENTITY], notFound: [] }, 'i']], sessionState: 's' };
    }
    return { methodResponses: body.methodCalls.map((c) => [c[0], {}, c[2]] as JmapResponse['methodResponses'][number]), sessionState: 's' };
  });
  const client = {
    login: vi.fn(), logout: vi.fn(), me: vi.fn(),
    session: vi.fn(async () => SESSION),
    jmap, sanitize: vi.fn(async (h: string) => h), onNetwork: vi.fn(() => () => undefined),
  } as unknown as Client;
  return { client, jmap };
}

function withOutbox(
  subs: EmailSubmission[],
  run: (o: OutboxSlice, ctx: { jmap: ReturnType<typeof vi.fn>; toast: ReturnType<typeof vi.fn> }) => Promise<void>,
  setResult: SetResult = CANCELED,
): Promise<void> {
  const { client, jmap } = makeClient(subs, setResult);
  const toast = vi.fn();
  const ctx: SliceContext = { client, showToast: toast };
  return createRoot(async (dispose) => {
    const o = createOutboxSlice(ctx);
    await run(o, { jmap, toast });
    dispose();
  });
}

describe('outboxStateOf', () => {
  it('does not report an uncertain attempt as sent or waiting', () => {
    expect(outboxStateOf(sub('unknown', { undoStatus: 'final', mailwomanDeliveryUncertain: true }))).toBe('uncertain');
  });
  const now = Date.UTC(2026, 0, 1);
  it('classifies canceled / final / scheduled / holding', () => {
    expect(outboxStateOf(sub('a', { undoStatus: 'canceled' }), now)).toBe('canceled');
    expect(outboxStateOf(sub('b', { undoStatus: 'final' }), now)).toBe('sent');
    expect(outboxStateOf(sub('c', { sendAt: new Date(now + 3_600_000).toISOString() }), now)).toBe('scheduled');
    expect(outboxStateOf(sub('d', { sendAt: null }), now)).toBe('holding');
    expect(outboxStateOf(sub('e', { sendAt: new Date(now - 1000).toISOString() }), now)).toBe('holding');
  });

  it('classifies a manual hold as held whatever its times say, and only while pending', () => {
    const later = new Date(now + 3_600_000).toISOString();
    expect(outboxStateOf(sub('a', { mailwomanHold: 'manual' }), now)).toBe('held');
    expect(outboxStateOf(sub('b', { mailwomanHold: 'manual', sendAt: later }), now)).toBe('held');
    expect(outboxStateOf(sub('c', { mailwomanHold: null, sendAt: later }), now)).toBe('scheduled');
    expect(outboxStateOf(sub('d', { mailwomanHold: 'manual', undoStatus: 'canceled' }), now)).toBe('canceled');
    expect(outboxStateOf(sub('e', { mailwomanHold: 'manual', undoStatus: 'final' }), now)).toBe('sent');
  });

  it('tells a submission the engine gave up on from one the user canceled', () => {
    expect(outboxStateOf(sub('a', { undoStatus: 'canceled', mailwomanFailed: true }), now)).toBe('failed');
    expect(outboxStateOf(sub('b', { undoStatus: 'canceled', mailwomanFailed: false }), now)).toBe('canceled');
  });
});

describe('outbox slice', () => {
  it.each([false,true])('opts into the native in-flight filter only when advertised (%s)', async supported => {
    const {client,jmap}=makeClient([]);
    if(supported)vi.mocked(client.session).mockResolvedValue({...SESSION,accounts:{
      acct1:{...SESSION.accounts['acct1']!,accountCapabilities:{[CAP_SUBMISSION]:{mailwomanIncludeInFlight:true}}},
    }});
    await createRoot(async dispose=>{
      try {
        await createOutboxSlice({client,showToast:vi.fn()}).refreshOutbox();
        const request=jmap.mock.calls[0]?.[0] as JmapRequest;
        expect(request.methodCalls.find(([, , tag])=>tag==='qp')?.[1]['filter']).toEqual({undoStatus:'pending',...(supported?{mailwomanIncludeInFlight:true}:{})});
      } finally { dispose(); }
    });
  });
  it('shows loading during cold discovery and clears it when discovery fails',async()=>{
    const {client}=makeClient([]);let reject!:(reason:Error)=>void;
    vi.mocked(client.session).mockImplementation(()=>new Promise((_resolve,failed)=>{reject=failed;}));
    await createRoot(async dispose=>{try{
      const outbox=createOutboxSlice({client,showToast:vi.fn()});
      const pending=outbox.refreshOutbox();
      const failure=new Error('Session unavailable');
      const refused=expect(pending).rejects.toBe(failure);
      expect(outbox.outboxLoading()).toBe(true);
      reject(failure);await refused;
      expect(outbox.outboxLoading()).toBe(false);
    }finally{dispose();}});
  });
  it('loads the submission queue', async () => {
    await withOutbox([sub('a'), sub('b', { undoStatus: 'final' })], async (o) => {
      await o.refreshOutbox();
      expect(o.outbox().map((s) => s.id)).toEqual(['a', 'b']);
    });
  });

  it('coalesces overlapping reads and refreshes once after an accepted change', async () => {
    const { client, jmap } = makeClient([]);
    const later = sub('later', { sendAt: new Date(Date.now() + 3_600_000).toISOString() });
    const fallback = jmap.getMockImplementation()!;
    let queries = 0;
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    jmap.mockImplementation(async (request: JmapRequest) => {
      if (request.methodCalls[0]?.[0] !== 'EmailSubmission/query') return fallback(request);
      if (++queries === 1) {
        await gate;
        return fallback(request);
      }
      return { sessionState: 's', methodResponses: [['EmailSubmission/get', { list: [later] }, 'g']] };
    });
    await createRoot(async dispose => {
      try {
        const o = createOutboxSlice({ client, showToast: vi.fn() });
        const reading = o.refreshOutbox();
        expect(o.refreshOutbox()).toBe(reading);
        expect(o.refreshOutbox(true)).toBe(reading);
        expect(o.refreshOutbox(true)).toBe(reading);
        release();
        await reading;
        expect(queries).toBe(2);
        expect(o.outbox()).toEqual([later]);
      } finally { dispose(); }
    });
  });

  it('finds older pending submissions beyond the recent activity and first pending page', async () => {
    const older = sub('older', { sendAt: new Date(Date.now() + 3_600_000).toISOString() });
    const first = sub('first');
    const final = sub('sent', { undoStatus: 'final' });
    const { client, jmap } = makeClient([]);
    const fallback = jmap.getMockImplementation()!;
    jmap.mockImplementation(async (request: JmapRequest) => {
      const query = request.methodCalls.find(([, , id]) => id === 'qp');
      if (!query) return fallback(request);
      const position = (query[1] as { position: number }).position;
      const row = position === 0 ? first : older;
      const methodResponses: JmapResponse['methodResponses'] = [
        ['EmailSubmission/query', { accountId: 'acct1', position, total: 2, ids: [row.id] }, 'qp'],
        ['EmailSubmission/get', { accountId: 'acct1', list: [row] }, 'gp'],
      ];
      if (position === 0) methodResponses.push(['EmailSubmission/get', { accountId: 'acct1', list: [first, final] }, 'g']);
      return { sessionState: 's', methodResponses };
    });
    await createRoot(async dispose => {
      try {
        const o = createOutboxSlice({ client, showToast: vi.fn() });
        await o.refreshOutbox();
        expect(o.outbox().map(row => row.id)).toEqual(['first', 'older', 'sent']);
        expect(o.outboxMessages()[older.emailId]?.subject).toBe('Subject of e-older');
      } finally { dispose(); }
    });
  });

  it('exposes the waiting submissions (held, scheduled, holding) as cancelable', async () => {
    await withOutbox(
      [
        sub('hold'),
        sub('sched', { sendAt: new Date(Date.now() + 3_600_000).toISOString() }),
        sub('held', { mailwomanHold: 'manual' }),
        sub('done', { undoStatus: 'final' }),
        sub('gone', { undoStatus: 'canceled' }),
      ],
      async (o) => {
        await o.refreshOutbox();
        expect(o.cancelableOutbox().map((s) => s.id)).toEqual(['hold', 'sched', 'held']);
      },
    );
  });

  it('loads subject and recipients for waiting and historical rows', async () => {
    await withOutbox([sub('held', { mailwomanHold: 'manual' }), sub('done', { undoStatus: 'final', mailwomanSentEmailId:'filed-copy' }), sub('stopped', {undoStatus:'canceled'})], async (o, { jmap }) => {
      await o.refreshOutbox();
      expect(o.outboxMessages()).toEqual({
        'e-held': { subject: 'Subject of e-held', to: [{ name: null, email: 'e-held@example.net' }] },
        'filed-copy': { subject: 'Subject of filed-copy', to: [{ name: null, email: 'filed-copy@example.net' }] },
        'e-stopped': { subject: 'Subject of e-stopped', to: [{ name: null, email: 'e-stopped@example.net' }] },
      });
      const emailGet = jmap.mock.calls
        .map((call) => (call[0] as JmapRequest).methodCalls[0]!)
        .find((c) => c[0] === 'Email/get');
      expect((emailGet![1] as { ids: string[] }).ids).toEqual(['e-held','filed-copy','e-stopped']);
    });
  });

  it('protects the shared message when a failed send has a pending replacement', async () => {
    const failed = sub('failed', {undoStatus:'canceled',mailwomanFailed:true});
    await withOutbox([failed, sub('replacement', {emailId:failed.emailId})], async (o, {jmap}) => {
      await o.refreshOutbox();
      jmap.mockClear();
      await expect(o.deleteOutbox(failed.id)).resolves.toBe(false);
      await expect(o.sendOutboxAgain(failed.id)).resolves.toBe(false);
      expect(jmap).not.toHaveBeenCalled();
    });
  });

  it('cancel sends undoStatus: canceled and marks the row canceled once the server accepts', async () => {
    await withOutbox([sub('a')], async (o, { jmap, toast }) => {
      await o.refreshOutbox();
      jmap.mockClear();
      await o.cancelOutbox('a');
      const call = (jmap.mock.calls[0]![0] as JmapRequest).methodCalls[0]!;
      expect(call[0]).toBe('EmailSubmission/set');
      expect((call[1] as { update: unknown }).update).toEqual({ a: { undoStatus: 'canceled' } });
      expect(o.outbox()[0]!.undoStatus).toBe('canceled');
      expect(toast).toHaveBeenCalledWith('info', 'Send canceled');
    });
  });

  it('discarding a held row says the message was not sent', async () => {
    await withOutbox([sub('a', { mailwomanHold: 'manual' })], async (o, { toast }) => {
      await o.refreshOutbox();
      await o.cancelOutbox('a');
      expect(outboxStateOf(o.outbox()[0]!)).toBe('canceled');
      expect(toast).toHaveBeenCalledWith('info', 'Discarded. The message was not sent.');
    });
  });

  it('reloads after an interrupted cancellation and leaves a still-pending send visible', async () => {
    await withOutbox([sub('a')], async (o, {jmap, toast}) => {
      await o.refreshOutbox();
      jmap.mockClear().mockRejectedValueOnce(new Error('Connection interrupted'));
      await o.cancelOutbox('a');
      expect(o.outbox()[0]!.undoStatus).toBe('pending');
      expect(jmap.mock.calls[1]![0].methodCalls[0][0]).toBe('EmailSubmission/query');
      expect(toast).toHaveBeenCalledWith('error', expect.stringContaining('Could not confirm cancellation'));
    });
  });

  it('a cancel the server refuses leaves the row alone and says why', async () => {
    await withOutbox(
      [sub('a')],
      async (o, { toast }) => {
        await o.refreshOutbox();
        await o.cancelOutbox('a');
        expect(o.outbox()[0]!.undoStatus).toBe('pending');
        expect(toast).toHaveBeenCalledTimes(1);
        expect(toast.mock.calls[0]![0]).toBe('error');
        expect(toast.mock.calls[0]![1]).toContain('is final and cannot be');
      },
      REFUSED_FINAL,
    );
  });

  it('release sends the release patch and shows the row as sent when the server says so', async () => {
    await withOutbox(
      [sub('a', { mailwomanHold: 'manual', mailwomanOrigin: { kind: 'apiKey', name: 'abcd' } })],
      async (o, { jmap }) => {
        await o.refreshOutbox();
        expect(outboxStateOf(o.outbox()[0]!)).toBe('held');
        jmap.mockClear();
        await o.sendOutboxNow('a');
        const call = (jmap.mock.calls[0]![0] as JmapRequest).methodCalls[0]!;
        expect((call[1] as { update: unknown }).update).toEqual({ a: { sendAt: null, mailwomanHoldSeconds: 0 } });
        expect(outboxStateOf(o.outbox()[0]!)).toBe('sent');
        expect(o.outbox()[0]!.mailwomanHold).toBeNull();
        // The origin is not in the update and must survive it.
        expect(o.outbox()[0]!.mailwomanOrigin).toEqual({ kind: 'apiKey', name: 'abcd' });
        expect(notifyEvent).toHaveBeenCalledWith('sent','Sent','success','submission:a:sent');
      },
      RELEASED_AND_SENT,
    );
  });

  it('a release the mail server did not accept is not reported as sent', async () => {
    await withOutbox(
      [sub('a', { mailwomanHold: 'manual' })],
      async (o, { toast }) => {
        await o.refreshOutbox();
        await o.sendOutboxNow('a');
        const row = o.outbox()[0]!;
        expect(row.undoStatus).toBe('pending');
        expect(outboxStateOf(row)).toBe('holding');
        expect(row.mailwomanLastError).toContain('connection refused');
        expect(toast).toHaveBeenCalledTimes(1);
        expect(toast.mock.calls[0]![0]).toBe('error');
        expect(toast.mock.calls[0]![1]).toContain('connection refused');
      },
      RELEASED_NOT_ACCEPTED,
    );
  });

  it.each(['sending','uncertain'] as const)('reports a Send now response as %s even with final undoStatus', async state => {
    vi.mocked(notifyEvent).mockClear();
    const updated={undoStatus:'final' as const,mailwomanHold:null,mailwomanSending:state==='sending',mailwomanDeliveryUncertain:state==='uncertain'};
    await withOutbox([sub('a',{mailwomanHold:'manual'})],async o=>{
      await o.refreshOutbox();
      await o.sendOutboxNow('a');
      expect(outboxStateOf(o.outbox()[0]!)).toBe(state);
      expect(o.cancelableOutbox()).toEqual([]);
      if(state==='sending')expect(notifyEvent).not.toHaveBeenCalled();
      else expect(notifyEvent).toHaveBeenCalledExactlyOnceWith('failed',expect.stringContaining('Check Sent'),'error','submission:a:uncertain');
    },{updated});
  });

  it('checks a lost Send now response and announces the confirmed uncertain state once', async () => {
    vi.mocked(notifyEvent).mockClear();
    const rows=[sub('a',{mailwomanHold:'manual'})];
    await withOutbox(rows,async (o,{jmap,toast})=>{
      await o.refreshOutbox();
      jmap.mockImplementationOnce(async()=>{
        rows[0]=sub('a',{undoStatus:'final',mailwomanDeliveryUncertain:true});
        throw new Error('Connection lost');
      });
      await o.sendOutboxNow('a');
      expect(outboxStateOf(o.outbox()[0]!)).toBe('uncertain');
      expect(toast).not.toHaveBeenCalled();
      expect(notifyEvent).toHaveBeenCalledExactlyOnceWith('failed',expect.stringContaining('Check Sent'),'error','submission:a:uncertain');
    });
  });

  it('checks the final status of a known send outside recent Outbox history', async () => {
    vi.mocked(notifyEvent).mockClear();
    const rows=[sub('old',{undoStatus:'final',mailwomanSending:true})];
    await withOutbox(rows,async (o,{jmap})=>{
      await o.refreshOutbox();
      rows.splice(0,rows.length);
      const original=jmap.getMockImplementation()!;
      jmap.mockImplementation(async (request:JmapRequest)=>{
        const call=request.methodCalls[0];
        if(call?.[0]==='EmailSubmission/get'&&call[2]==='finished'){
          expect(call[1]['ids']).toEqual(['old']);
          return {methodResponses:[['EmailSubmission/get',{accountId:'acct1',list:[sub('old',{undoStatus:'final'})]},'finished']],sessionState:'s'};
        }
        return original(request);
      });
      await o.refreshOutbox();
      expect(outboxStateOf(o.outbox()[0]!)).toBe('sent');
      expect(notifyEvent).toHaveBeenCalledExactlyOnceWith('sent','Sent','success','submission:old:sent');
    });
  });

  it('a release the server refuses changes nothing and says why', async () => {
    await withOutbox(
      [sub('a', { mailwomanHold: 'manual' })],
      async (o, { toast }) => {
        await o.refreshOutbox();
        await o.sendOutboxNow('a');
        expect(outboxStateOf(o.outbox()[0]!)).toBe('held');
        expect(toast.mock.calls[0]![0]).toBe('error');
        expect(toast.mock.calls[0]![1]).toContain('cannot be released');
      },
      REFUSED_FINAL,
    );
  });

  it('identifies an uncertain message without making it cancelable', async () => {
    await withOutbox([sub('unknown', {undoStatus: 'final', mailwomanDeliveryUncertain: true})], async (o) => {
      await o.refreshOutbox();
      expect(o.outboxMessages()['e-unknown']?.subject).toBe('Subject of e-unknown');
      expect(outboxStateOf(o.outbox()[0]!)).toBe('uncertain');
    });
  });

  it('announces an ambiguous result only after the send stops being active', async () => {
    const rows=[sub('active')];
    vi.mocked(notifyEvent).mockClear();
    await withOutbox(rows,async o=>{
      await o.refreshOutbox();
      rows[0]=sub('active',{undoStatus:'final',mailwomanSending:true});
      await o.refreshOutbox();
      expect(outboxStateOf(o.outbox()[0]!)).toBe('sending');
      expect(o.cancelableOutbox()).toEqual([]);
      expect(notifyEvent).not.toHaveBeenCalled();
      rows[0]=sub('active',{undoStatus:'final',mailwomanDeliveryUncertain:true});
      await o.refreshOutbox();
      await o.refreshOutbox();
      expect(notifyEvent).toHaveBeenCalledExactlyOnceWith('failed',expect.stringContaining('Check Sent'),'error','submission:active:uncertain');
    });
  });

  it('loads sending identities', async () => {
    await withOutbox([], async (o) => {
      await o.loadIdentities();
      expect(o.identities().map((i) => i.email)).toEqual(['work@example.org']);
    });
  });
  it('keeps the confirmed identities from the newer read when an older read completes last',async()=>{
    await withOutbox([],async(o,{jmap})=>{
      await o.loadIdentities();
      let finish!:(response:JmapResponse)=>void;
      jmap.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
      const old=o.loadIdentities({strict:true});
      await vi.waitFor(()=>expect(finish).toBeTypeOf('function'));
      const changed={...IDENTITY,name:'Updated sender'};
      jmap.mockResolvedValueOnce({methodResponses:[['Identity/get',{accountId:'acct1',list:[changed]},'i']],sessionState:'s'});
      await o.loadIdentities({strict:true});
      finish({methodResponses:[['Identity/get',{accountId:'acct1',list:[IDENTITY]},'i']],sessionState:'s'});
      await old;
      expect(o.identities()).toEqual([changed]);
    });
  });
  it('does not confirm an empty picker while a newer refresh is still resolving identities',async()=>{
    await withOutbox([],async(o,{jmap})=>{
      let finishFirst!:(response:JmapResponse)=>void;
      let finishLatest!:(response:JmapResponse)=>void;
      jmap.mockImplementationOnce(()=>new Promise(resolve=>{finishFirst=resolve;}));
      const first=o.loadIdentities({strict:true});
      await vi.waitFor(()=>expect(finishFirst).toBeTypeOf('function'));
      jmap.mockImplementationOnce(()=>new Promise(resolve=>{finishLatest=resolve;}));
      const refresh=o.loadIdentities({ifStarted:true});
      await vi.waitFor(()=>expect(finishLatest).toBeTypeOf('function'));
      const confirmed=vi.fn();
      void first.then(confirmed);
      finishFirst({methodResponses:[['Identity/get',{accountId:'acct1',list:[]},'i']],sessionState:'s'});
      await new Promise(resolve=>setTimeout(resolve,0));
      expect(confirmed).not.toHaveBeenCalled();
      finishLatest({methodResponses:[['Identity/get',{accountId:'acct1',list:[IDENTITY]},'i']],sessionState:'s'});
      await Promise.all([first,refresh]);
      expect(o.identities()).toEqual([IDENTITY]);
    });
  });
  it('rejects strict identity loading on transient failure while preserving the last confirmed identities',async()=>{
    await withOutbox([],async(o,{jmap})=>{
      await o.loadIdentities();jmap.mockRejectedValueOnce(new Error('Offline'));
      await expect(o.loadIdentities({strict:true})).rejects.toThrow('Offline');expect(o.identities()[0]?.id).toBe(IDENTITY.id);
      jmap.mockResolvedValueOnce({methodResponses:[['Identity/get',{accountId:'acct1'},'i']],sessionState:'s'});await expect(o.loadIdentities({strict:true})).rejects.toThrow('Invalid Identity/get response');expect(o.identities()[0]?.id).toBe(IDENTITY.id);
      jmap.mockResolvedValueOnce({methodResponses:[['Identity/get',{accountId:'other',list:[]},'i']],sessionState:'s'});await expect(o.loadIdentities({strict:true})).rejects.toThrow('Invalid Identity/get response');
      jmap.mockRejectedValueOnce(new Error('Offline'));await o.loadIdentities();expect(o.identities()).toEqual([IDENTITY]);
    });
  });
  it('keeps an explicitly unsupported Identity/get compatible with strict discovery',async()=>{
    await withOutbox([],async(o,{jmap})=>{jmap.mockResolvedValueOnce({methodResponses:[['error',{type:'unknownMethod'},'i']],sessionState:'s'});await expect(o.loadIdentities({strict:true})).resolves.toBeUndefined();expect(o.identities()).toEqual([]);});
  });
});
