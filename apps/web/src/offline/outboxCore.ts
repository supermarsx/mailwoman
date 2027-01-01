import {rememberReplay} from './replayCache.ts';
import {recordPendingIds,resolvePendingIds} from './pendingObjects.ts';
import {spamClassification,spamKeywordPatch,type SpamClassification} from '../state/spamClassification.ts';
// Offline outbound queue (contract store `mw-outbox`, plan §2.5): capture
// mutations made while the network is down, then drain them FIFO on reconnect →
// JMAP → reconcile against the set/submission response.
//
// An item leaves the queue in one of three ways: the server applied it (it is
// deleted), the user removed it (`removeQueued` before it was sent,
// `discardOutbound` after it failed), or it is given up on — state `failed`,
// which no drain touches again until the user asks (`retryOutbound`). A drain
// only ever replays `queued` items, so a refused item is not re-sent on every
// reconnect.
//
// ── BOUNDARY vs e7's Outbox (documented for e7) ────────────────────────────
// THIS queue = the OFFLINE REPLAY queue. It holds mutations (send / flag / move
// / draft) captured while the browser was offline and re-applies them verbatim
// once the connection returns. It is engine/client-side and empties on replay.
//
// e7's Outbox = the SUBMISSION Outbox (`EmailSubmission/query`) — the visible,
// server-held list of messages awaiting send-later / inside the undo-send hold
// window. That is server state, not a local replay log.
//
// They meet at exactly one point: a message COMPOSED while offline is queued
// here as a `send` item; when replayed it becomes a normal `EmailSubmission` and
// (if send-later) then appears in e7's Outbox. Keep the two counts separate —
// `offlineQueuePending` (this) vs the submission Outbox size (e7).

import type {Client} from '../api/client.ts';
import {ApiError,NetworkError,terminalActionError} from '../api/errors.ts';
import {draftCreateSpec,sendEnvelope,type DraftInput} from '../api/jmapCompose.ts';
import {request,responseFor,updateEmails} from '../api/jmapWire.ts';
import {TrackingUnavailable,withTrackingPixel} from '../api/trackingPixel.ts';
import type {TrackingToken} from '../api/tracking.ts';
import {
  CAP_CORE,
  CAP_MAIL,
  type EmailSetResponse,
  type EmailSubmissionSetResponse,
  type Id,
  type JmapRequest,
  type JmapResponse,
} from '../api/jmap-types.ts';
import type { OutboundItem, OutboundType } from '../contracts/offline.ts';
import { uuidv7 } from '../platform/uuid.ts';

/**
 * How many times an item is replayed when the replay itself errors (an HTTP 5xx,
 * an expired session, a JMAP method-level error) before it is marked `failed`.
 * A refusal of the item — the server answered and said no — is not retried at
 * all: asking again gets the same answer.
 */
export const MAX_ATTEMPTS = 3;

/**
 * A queue row as this module stores it: the frozen contract's `OutboundItem`
 * plus two optional fields the contract has no place for. Rows written before
 * these existed simply lack them (`attempts` reads as 0).
 */
export interface QueuedItem extends OutboundItem {
  /** Replays that errored so far (see MAX_ATTEMPTS). */
  attempts?: number;
  /** Why the last replay did not apply: the server's SetError, or the error thrown. */
  lastError?: string;
  preparedRequest?:JmapRequest;
  trackingToken?:string;
  linkId?:string|null;
  serverBase?:string;
  replayVersion?:number;
  cacheBase?:string;
  idempotencyKey?:string;
  /** Undefined for legacy schedules whose delivery history is unknown. */
  scheduleDispatchStarted?: boolean;
  scheduleExpired?: 'unsent' | 'unconfirmed';
}

// ── Per-type payloads. `payload` is `unknown` in the frozen contract; these are
//    the shapes this module reads back when building the replay request. ──
export interface FlagPayload {
  accountId: Id;
  emailId: Id;
  keyword: string;
  value: boolean;
  previousValue?:boolean;
}
export interface MovePayload {
  accountId: Id;
  emailId: Id;
  mailboxIds: Record<Id, boolean>;
  seen?: boolean;
  previousMailboxIds?:Record<Id,boolean>;
  classification?: SpamClassification;
  previousClassification?: SpamClassification;
}
export interface SendPayload {
  /** A cached From profile that needs server authorization before replay. */
  resolveSender?: boolean;
  accountId: Id;
  draft: DraftInput;
  /** Record opens (t29-e12): the token is minted and its image appended when
   *  the item is replayed, not when it is queued. */
  track?: boolean;
  /** Originals to mark `$answered` / `$forwarded` once the replayed send is
   *  accepted (a send queued offline has no other chance to mark them). */
  sources?: { emailId: Id; keyword: '$answered' | '$forwarded' }[];
}
export interface DraftPayload {
  accountId: Id;
  draft: DraftInput;
}

export function outboundSendAt(item: OutboundItem): string | undefined {
  return item.type === 'send' ? (item.payload as Partial<SendPayload> | null)?.draft?.sendAt : undefined;
}

export function canRescheduleOutbound(item: QueuedItem): boolean {
  return outboundSendAt(item) !== undefined && item.scheduleDispatchStarted === false;
}

function expiredSchedule(sendAt: string): boolean {
  return !(Date.parse(sendAt) > Date.now());
}
/** A PIM mutation captured offline (plan §1.8): the built JMAP request is stored
 *  verbatim and replayed on reconnect; `callId` names the mutation response whose
 *  `notCreated`/`notUpdated`/`notDestroyed` decide whether it applied. */
export interface PimPayload {
  request: JmapRequest;
  callId: string;
  callIds?:string[];
}

/** The set-shaped response a replayed PIM mutation is reconciled against. */
interface PimSetResponse {
  created?: Record<string, unknown> | null;
  updated?: Record<string, unknown> | null;
  destroyed?: string[] | null;
  notCreated?: Record<string, unknown> | null;
  notUpdated?: Record<string, unknown> | null;
  notDestroyed?: Record<string, unknown> | null;
}

/** Persistence for the queue. Injected so unit tests avoid a real IndexedDB. */
export interface OutboxStore {
  add(item: OutboundItem): Promise<void>;
  put(item: OutboundItem): Promise<void>;
  /** All items, oldest first (FIFO). */
  all(): Promise<OutboundItem[]>;
  delete(id: string): Promise<void>;
}

const MAIL_USING = [CAP_CORE, CAP_MAIL];

function newId(): string {
  return uuidv7();
}

/** Append a mutation to the queue (state `queued`). */
export async function enqueueOutbound(
  store: OutboxStore,
  input: { type: OutboundType; payload: unknown;context?:{linkId:string|null;serverBase:string;cacheBase:string;idempotencyKey?:string} },
): Promise<OutboundItem> {
  const item: QueuedItem = {
    id: newId(),
    type: input.type,
    payload: input.payload,
    createdAt: Date.now(),
    state: 'queued',
    ...input.context,
  };
  if (outboundSendAt(item) !== undefined) item.scheduleDispatchStarted = false;
  await store.add(item);
  return item;
}

/** Build the JMAP request that replays one queued item. */
export function outboundToRequest(item: OutboundItem): JmapRequest {
  switch (item.type) {
    case 'flag': {
      const p = item.payload as FlagPayload;
      return request(MAIL_USING, [
        [
          'Email/set',
          { accountId: p.accountId, update: { [p.emailId]: { [`keywords/${p.keyword}`]: p.value ? true : null } } },
          'set',
        ],
      ]);
    }
    case 'move': {
      const p = item.payload as MovePayload;
      return request(MAIL_USING, [
        ['Email/set', { accountId: p.accountId, update: { [p.emailId]: { mailboxIds: p.mailboxIds, ...(p.seen===undefined?{}:{'keywords/$seen':p.seen?true:null}), ...spamKeywordPatch(p.classification,p.previousClassification) } } }, 'set'],
      ]);
    }
    case 'draft': {
      const p = item.payload as DraftPayload;
      return request(MAIL_USING, [
        [
          'Email/set',
          {
            accountId: p.accountId,
            create: {
              draft: draftCreateSpec(p.draft),
            },
          },
          'set',
        ],
      ]);
    }
    case 'send': {
      const p = item.payload as SendPayload;
      return sendEnvelope(p.accountId, p.draft);
    }
    case 'pim': {
      // Replay the captured PIM request verbatim (Calendar/Task/Note/Contact set).
      return (item.payload as PimPayload).request;
    }
  }
}

/** Build a `pim` outbound item's payload from a prepared JMAP mutation request. */
export function pimOutbound(request: JmapRequest, callId: string): PimPayload {
  return { request, callId };
}

/** Queue a PIM mutation for offline replay (plan §1.8 outbound queue `type:"pim"`). */
export function enqueuePimMutation(
  store: OutboxStore,
  request: JmapRequest,
  callId: string,
): Promise<OutboundItem> {
  return enqueueOutbound(store, { type: 'pim', payload: pimOutbound(request, callId) });
}

/**
 * Why the server did not apply a replayed item, from the response: the
 * SetError's description when there is one, else its type. `null` when the
 * response carries no SetError for the item (it simply is not in `created` /
 * `updated`).
 */
export function outboundRejection(item: OutboundItem, res: JmapResponse): string | null {
  const reason = (err: { type?: string; description?: string | null } | undefined): string | null => {
    if (err === undefined) return null;
    if (typeof err.description === 'string' && err.description.length > 0) return err.description;
    return typeof err.type === 'string' ? err.type : null;
  };
  try {
    switch (item.type) {
      case 'flag':
      case 'move': {
        const p = item.payload as FlagPayload | MovePayload;
        return reason(responseFor<EmailSetResponse>(res, 'set').notUpdated?.[p.emailId]);
      }
      case 'draft':
        return reason(responseFor<EmailSetResponse>(res, 'set').notCreated?.['draft']);
      case 'send':
        return (
          reason(responseFor<EmailSetResponse>(res, 'set').notCreated?.['draft']) ??
          reason(responseFor<EmailSubmissionSetResponse>(res, 'submit').notCreated?.['send'])
        );
      case 'pim':
        return null;
    }
  } catch (err) {
    // A method-level error for the call (`responseFor` throws on those).
    return err instanceof Error ? err.message : null;
  }
}

/** Did the server actually apply the replayed item? Reconciles vs the response. */
export function outboundApplied(item: OutboundItem, res: JmapResponse): boolean {
  switch (item.type) {
    case 'flag':
    case 'move': {
      const r = responseFor<EmailSetResponse>(res, 'set');
      const p = item.payload as FlagPayload | MovePayload;
      return (
        r.updated !== null &&
        p.emailId in r.updated &&
        !(r.notUpdated !== null && p.emailId in r.notUpdated)
      );
    }
    case 'draft': {
      const r = responseFor<EmailSetResponse>(res, 'set');
      return r.created !== null && 'draft' in r.created;
    }
    case 'send': {
      const r = responseFor<EmailSubmissionSetResponse>(res, 'submit');
      const created = r.created?.['send'];
      return created != null && !r.notCreated?.['send'] &&
        (outboundSendAt(item) === undefined || (typeof created.id === 'string' && created.id.length > 0));
    }
    case 'pim': {
      const p = item.payload as PimPayload;
      let r: PimSetResponse;
      try {
        r = responseFor<PimSetResponse>(res, p.callId);
      } catch {
        // Missing response or a JMAP method-level error → the item didn't apply.
        return false;
      }
      const empty = (m: Record<string, unknown> | null | undefined): boolean =>
        m === null || m === undefined || Object.keys(m).length === 0;
      if(!empty(r.notCreated)||!empty(r.notUpdated)||!empty(r.notDestroyed))return false;
      return (p.callIds??[p.callId]).every(id=>{const answer=res.methodResponses.find(row=>row[2]===id);if(!answer||answer[0]==='error')return false;const value=answer[1] as PimSetResponse;return empty(value.notCreated)&&empty(value.notUpdated)&&empty(value.notDestroyed);});
    }
  }
}

export interface DrainResult {
  /** Applied by the server and removed from the queue. */
  sent: number;
  /** Given up on in this drain (now state `failed`; kept until retried or discarded). */
  failed: number;
  /** A replayed schedule was accepted with a server submission ID. */
  scheduledAccepted?: true;
}

/**
 * Drain the queue FIFO. Only `queued` items are replayed. For each:
 *  - applied → delete it, count `sent`;
 *  - the server answered and refused it → `failed` at once, with the reason;
 *  - the replay errored (not a network failure) → one more attempt recorded;
 *    `failed` once MAX_ATTEMPTS is reached, otherwise left `queued` for the
 *    next drain (and in neither count);
 *  - the network is still down → nothing recorded, and STOP, preserving FIFO
 *    order for the next reconnect. Being offline is not an attempt.
 *
 * Only one drain runs at a time. Two callers fire together on every reconnect
 * (the client's first successful request and the browser's `online` event);
 * each would read the queue before the other had deleted anything, and every
 * queued send went out twice. A call made while a drain of the same store is
 * running gets that drain's result. Across tabs, which share the IndexedDB
 * queue, a Web Lock does the same job where the browser has one: a tab that
 * finds the lock taken skips its drain, since the holder is draining the same
 * rows.
 */
export function drainOutbox(
  store: OutboxStore,
  client: Client,
  tracking: DrainTracking,
  active: () => boolean = () => true,
  signal?: AbortSignal,
): Promise<DrainResult> {
  const running = draining.get(store);
  if (running !== undefined) return running;
  if (editingSchedules.has(store)) return Promise.resolve({ sent: 0, failed: 0 });
  const run = withQueueLock(() => drainOnce(store, client, tracking, active, signal), { sent: 0, failed: 0 })
    .finally(() => draining.delete(store));
  draining.set(store, run);
  return run;
}

/** The drain in flight for each store, if any. */
const draining = new WeakMap<OutboxStore, Promise<DrainResult>>();
const editingSchedules = new WeakSet<OutboxStore>();

/** Name of the cross-tab lock held for the length of a drain. */
const DRAIN_LOCK = 'mw-outbox-drain';

/** The slice of the Web Locks API used here (absent in jsdom and older WebViews). */
interface LockManagerLike {
  request<T>(name: string, options: { ifAvailable: boolean }, callback: (lock: unknown) => Promise<T>): Promise<T>;
}

async function withQueueLock<T>(task: () => Promise<T>, unavailable: T): Promise<T> {
  const locks =
    typeof navigator !== 'undefined' ? (navigator as { locks?: LockManagerLike }).locks : undefined;
  if (locks === undefined) return task();
  return locks.request(DRAIN_LOCK, { ifAvailable: true }, (lock) =>
    lock === null ? Promise.resolve(unavailable) : task(),
  );
}

/** The open-tracking calls a replayed tracked send makes (a test seam). */
export interface DrainTracking {
  resolveSender?(email: string, signal?: AbortSignal): Promise<string | null>;
  mint(subject: string, to: string[]): Promise<TrackingToken>;
  bind(token: string, emailId: string): Promise<boolean>;
}



async function drainOnce(store: OutboxStore, client: Client, tracking: DrainTracking, active: () => boolean, signal?: AbortSignal): Promise<DrainResult> {
  const pending = ((await store.all()) as QueuedItem[]).filter((i) => i.state === 'queued');
  let sent = 0;
  let failed = 0;
  let scheduledAccepted = false;
  for (const item of pending) {
    if (!active()) break;
    try {
      const sendAt = outboundSendAt(item);
      if (sendAt !== undefined && expiredSchedule(sendAt)) {
        await markExpiredSchedule(store, item);
        failed += 1;
        continue;
      }

      // A tracked send mints its token now. If none can be minted the item is
      // refused (below), never sent untracked; no network stops the drain.
      let request: JmapRequest;
      let token: string | null = null;
      const send = item.type === 'send' ? (item.payload as SendPayload) : null;
      // Resolve before any upload, tracking side effect or submission. Preserve
      // the prepared envelope across retries with the same idempotency key.
      let draft = send?.draft;
      if (send?.resolveSender && !item.preparedRequest) {
        if (!tracking.resolveSender) throw new Error('Sender verification unavailable');
        const identityId = await tracking.resolveSender(send.draft.from.email, signal);
        if (!active()) break;
        draft = {...send.draft};
        delete draft.identityId;
        if (identityId !== null) draft.identityId = identityId;
      }
      if(item.preparedRequest){request=item.preparedRequest;token=item.trackingToken??null;}
      else if (send !== null && send.track === true) {
        const tracked = await withTrackingPixel(draft!, (subject, to) => tracking.mint(subject, to));
        request = sendEnvelope(send.accountId, tracked.draft);
        token = tracked.token;
        item.preparedRequest=request;item.trackingToken=token;await store.put(item);
      } else if (send?.resolveSender) {
        request = sendEnvelope(send.accountId, draft!);
        item.preparedRequest = request;
        await store.put(item);
      } else {
        request = outboundToRequest(item);
      }
      if (!active()) break;
      if((item.type==='flag'||item.type==='move')&&(item.storageAuthority!==undefined||'previousValue' in (item.payload as object)||'previousMailboxIds' in (item.payload as object))){
        const p=item.payload as FlagPayload|MovePayload;
        const live=await client.jmap({using:MAIL_USING,methodCalls:[['Email/get',{accountId:p.accountId,ids:[p.emailId],properties:['id','mailboxIds','keywords']},'baseline']]},{offlineReplay:true,...(signal?{signal}:{})});
        if(live.sessionState==='offline'||live.methodResponses.some(row=>row[1]['mailwomanOffline']===true))throw new NetworkError('Server verification is unavailable');
        const result=responseFor<{state:string;accountId:string;list:{id:string;keywords?:Record<string,boolean>;mailboxIds?:Record<string,boolean>}[]}>(live,'baseline');
        const email=result.list?.find(row=>row.id===p.emailId);
        if(result.accountId!==p.accountId||!email||typeof result.state!=='string')throw new Error('Queued message is no longer available');
        const boxes=(value:Record<string,boolean>|undefined)=>JSON.stringify(Object.keys(value??{}).filter(id=>value?.[id]).sort());
        const move = p as MovePayload;
        const currentSpam = spamClassification(email.keywords);
        const matchesSpam = (value: SpamClassification | undefined) => !value
          || (value.junk === currentSpam.junk && value.notJunk === currentSpam.notJunk);
        const already=item.type==='flag'?email.keywords?.[(p as FlagPayload).keyword]===((p as FlagPayload).value||undefined):boxes(email.mailboxIds)===boxes(move.mailboxIds)&&(move.seen===undefined||email.keywords?.['$seen']===(move.seen||undefined))&&matchesSpam(move.classification);
        if(already){await store.delete(item.id);sent++;continue;}
        const same=item.type==='flag'?typeof (p as FlagPayload).previousValue==='boolean'&&(email.keywords?.[(p as FlagPayload).keyword]===true)===(p as FlagPayload).previousValue:!!move.previousMailboxIds&&boxes(email.mailboxIds)===boxes(move.previousMailboxIds)&&(matchesSpam(move.previousClassification)||(move.classification!==undefined&&matchesSpam(move.classification)));
        if(!same){await store.put({...item,state:'failed',lastError:'stateMismatch: the message changed on the server; the server version was kept'} as QueuedItem);failed++;continue;}
        if(item.type==='move'&&move.classification) {
          // Use the live spelling as an IMAP peer may change only the case.
          const update = request.methodCalls[0]![1]['update'] as Record<Id, Record<string, unknown>>;
          Object.assign(update[p.emailId]!,spamKeywordPatch(move.classification,currentSpam));
        }
        request.methodCalls[0]![1]['ifInState']=result.state;
      }
      if(!active())break;
      request=await resolvePendingIds(item,request);
      if (!active()) break;
      if (sendAt !== undefined) {
        // The schedule may have expired while preparing the request. Record
        // dispatch intent before calling the server so a lost response never
        // enables automatic rescheduling with a new idempotency key.
        if (expiredSchedule(sendAt)) {
          await markExpiredSchedule(store, item);
          failed += 1;
          continue;
        }
        if (item.scheduleDispatchStarted !== true) {
          const dispatching: QueuedItem = { ...item, scheduleDispatchStarted: true };
          await store.put(dispatching);
          if (!active()) break;
          if (expiredSchedule(sendAt)) {
            await markExpiredSchedule(store, item);
            failed += 1;
            continue;
          }
          item.scheduleDispatchStarted = true;
        }
      }
      const res = await client.jmap(request, { offlineReplay:true,...(signal?{signal}:{}),idempotencyKey:item.type==='flag'||item.type==='move'?false:item.idempotencyKey??`mw-outbox-${item.id}-${item.replayVersion??0}` });
      if(res.sessionState==='offline'||res.sessionState==='offline-pending'||res.methodResponses.some(row=>row[1]['mailwomanOffline']===true||row[1]['mailwomanQueued']===true))throw new NetworkError('Replay has no server acknowledgement');
      if (outboundApplied(item, res)) {
        if(item.storageAuthority)await recordPendingIds(item,res);
        await rememberReplay(item,request,res);
        await store.delete(item.id);
        sent += 1;
        if (sendAt !== undefined) scheduledAccepted = true;
        if (send !== null && send.sources !== undefined && send.sources.length > 0 && active()) {
          const patches: Record<Id, Record<string, unknown>> = {};
          for (const source of send.sources) patches[source.emailId] = { [`keywords/${source.keyword}`]: true };
          try { await client.jmap(updateEmails(send.accountId, patches, false)); } catch { /* the message went out; only the mark is missing */ }
        }
        if (token !== null) {
          const emailId = responseFor<EmailSetResponse>(res, 'set').created?.['draft']?.id;
          if (emailId !== undefined && active()) await tracking.bind(token, emailId);
        }
      } else {
        const lastError = outboundRejection(item, res);
        const refused: QueuedItem = {
          ...item,
          state: 'failed',
          attempts: (item.attempts ?? 0) + 1,
          ...(lastError !== null ? { lastError } : {}),
        };
        await store.put(refused);
        failed += 1;
      }
    } catch (err) {
      if(!active())break;
      // A reconnect must not replay a completed or ambiguously dispatched WS
      // action. Retain it for explicit user reconciliation, not automatic drain.
      if(terminalActionError(err)){
        const refused: QueuedItem = {...item,state:'failed',attempts:(item.attempts??0)+1,lastError:err instanceof Error?err.message:'Check the action result before retrying.'};
        await store.put(refused);
        failed+=1;continue;
      }
      if (!active() || err instanceof NetworkError || (err instanceof ApiError&&[401,403].includes(err.status))) break;
      if (err instanceof TrackingUnavailable) {
        if (err.reason === 'network') break;
        const refused: QueuedItem = {
          ...item,
          state: 'failed',
          attempts: (item.attempts ?? 0) + 1,
          lastError: err.message,
        };
        await store.put(refused);
        failed += 1;
        continue;
      }
      const attempts = (item.attempts ?? 0) + 1;
      const gaveUp = attempts >= MAX_ATTEMPTS;
      const errored: QueuedItem = {
        ...item,
        state: gaveUp ? 'failed' : 'queued',
        attempts,
        lastError: err instanceof Error ? err.message : String(err),
      };
      await store.put(errored);
      if (gaveUp) failed += 1;
    }
  }
  return scheduledAccepted ? { sent, failed, scheduledAccepted: true } : { sent, failed };
}

function markExpiredSchedule(store: OutboxStore, item: QueuedItem): Promise<void> {
  return store.put({
    ...item,
    state: 'failed',
    scheduleExpired: canRescheduleOutbound(item) ? 'unsent' : 'unconfirmed',
  } as QueuedItem);
}

/** The items the queue has given up on, oldest first. */
export async function failedOutbound(store: OutboxStore): Promise<QueuedItem[]> {
  return ((await store.all()) as QueuedItem[]).filter((i) => i.state === 'failed');
}

/**
 * Take an item out of the queue before it has been sent (offline undo). Returns
 * `true` if it was still there and is now gone; `false` if it is not in the
 * queue any more — it was already replayed, so the caller has to reverse the
 * change on the server instead.
 */
export async function removeQueued(store: OutboxStore, id: string): Promise<boolean> {
  const present = (await store.all()).some((i) => i.id === id);
  if (present) await store.delete(id);
  return present;
}

/** Put a failed item back in line with a fresh attempt count. No-op for an id
 *  that is not a failed item. Returns whether anything was re-queued. */
export async function retryOutbound(store: OutboxStore, id: string): Promise<boolean> {
  const item = ((await store.all()) as QueuedItem[]).find((i) => i.id === id && i.state === 'failed');
  if (item === undefined || item.scheduleExpired !== undefined) return false;
  const { lastError: _dropped, ...rest } = item;
  // Keep the original key when retrying a schedule whose server outcome may
  // be unknown. An accepted request must return the same submission ID.
  const requeued: QueuedItem = {
    ...rest,
    state: 'queued',
    attempts: 0,
    ...(outboundSendAt(item) === undefined ? { replayVersion: (item.replayVersion ?? 0) + 1 } : {}),
  };
  await store.put(requeued);
  return true;
}

/** Change the time of a local schedule only before dispatch has ever started. */
export function rescheduleOutbound(store: OutboxStore, id: string, sendAt: string, active: () => boolean): Promise<boolean> {
  return editSchedule(store, async () => {
    const item = ((await store.all()) as QueuedItem[]).find((row) => row.id === id);
    if (item === undefined || !canRescheduleOutbound(item) || !active() || expiredSchedule(sendAt)) return false;
    const { lastError: _error, scheduleExpired: _expired, preparedRequest: _prepared, trackingToken: _token, ...row } = item;
    const payload = item.payload as SendPayload;
    await store.put({ ...row, state: 'queued', attempts: 0, payload: { ...payload, draft: { ...payload.draft, sendAt } } } as QueuedItem);
    return true;
  });
}

/** Cancel a local schedule without racing the foreground or background drain. */
export function cancelScheduledOutbound(store: OutboxStore, id: string, active: () => boolean): Promise<boolean> {
  return editSchedule(store, async () => {
    const item = ((await store.all()) as QueuedItem[]).find((row) => row.id === id);
    if (item === undefined || !canRescheduleOutbound(item) || !active()) return false;
    await store.delete(id);
    return true;
  });
}

function editSchedule(store: OutboxStore, edit: () => Promise<boolean>): Promise<boolean> {
  if (draining.has(store) || editingSchedules.has(store)) return Promise.resolve(false);
  editingSchedules.add(store);
  return withQueueLock(edit, false).finally(() => editingSchedules.delete(store));
}

/** Drop a failed item for good. The change it carried is not applied. */
export async function discardOutbound(store: OutboxStore, id: string): Promise<void> {
  await store.delete(id);
}

/** In-memory queue: the unit-test fake and the graceful fallback when IDB is absent. */
export function memoryOutboxStore(seed: OutboundItem[] = []): OutboxStore {
  const items = new Map<string, OutboundItem>(seed.map((i) => [i.id, i]));
  return {
    async add(item) {
      items.set(item.id, item);
    },
    async put(item) {
      items.set(item.id, item);
    },
    async all() {
      return [...items.values()].sort((a, b) => a.createdAt - b.createdAt);
    },
    async delete(id) {
      items.delete(id);
    },
  };
}
