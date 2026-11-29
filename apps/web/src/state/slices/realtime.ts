// Realtime slice (plan §3 e6). Owns the WebSocket/EventSource push client
// (contracts/push.ts, §2.2), the connection-status model, the sub-tab strip,
// and the change reconciler — all bundled in a `RealtimeController`. This slice
// constructs the app-wide controller, registers it as the `useRealtime()`
// singleton so components resolve it, bridges the fetch layer's offline signal
// into the connection model, and surfaces connection status + push lifecycle on
// `AppState`. It does NOT auto-connect: the app calls `startRealtime()` once a
// session exists, keeping construction inert under jsdom (which has no
// WebSocket/EventSource) so the existing web tests are unaffected.

import type { Accessor } from 'solid-js';
import {
  createRealtimeController,
  type RealtimeController,
  type RealtimeControllerOptions,
} from '../../realtime/controller.ts';
import { setGlobalRealtime } from '../../realtime/context.ts';
import type { ConnectionState } from '../../realtime/connection.ts';
import type { PushTransport, StateChange } from '../../contracts/push.ts';
import type { ChangedType } from '../../realtime/changes.ts';
import { createLinkedLive } from '../../realtime/linkedLive.ts';
import {
  activeLinkedMailbox,
  invalidateLinkedAccounts,
  primaryMailboxAuthority,
} from '../../api/linkedMailboxSession.ts';
import type { SliceContext } from './context.ts';

export interface RealtimeSlice {
  /** The live push connection status, for the connection-status toast (§2.2). */
  connectionState: Accessor<ConnectionState>;
  /** The transport currently carrying pushes (ws / sse / poll / offline). */
  pushTransport: Accessor<PushTransport>;
  /** Open the push transport + begin reacting to `StateChange` (call post-login). */
  startRealtime(): void;
  /** Tear the push transport down (logout / teardown). */
  stopRealtime(): void;
  /** Force a reconnect from the top of the transport ladder (toast action). */
  reconnectRealtime(): void;
  /** Subscribe to decoded `StateChange`s (integration wires the changes refetch). */
  onRealtimeChange(handler: (change: StateChange) => void): () => void;
  /**
   * The live Inbox unread count of a mailbox that is not open (t46): `null` =
   * the sign-in mailbox, a string = a link id, with the storage authority the
   * caller holds for that link. `null` while not known. Reactive.
   */
  mailboxUnread(linkId: string | null, storageAuthority?: string): number | null;
  mailboxUnreadObservation(linkId:string|null,storageAuthority?:string):Readonly<{unread:number}>|null;
}

export interface RealtimeSliceOptions extends RealtimeControllerOptions {
  /** The open linked mailbox moved (t46): refetch these datatypes. */
  onActiveLinkedChanged?: (types: ChangedType[]) => void;
  onMailboxChanged?: (frame: import('../../contracts/push.ts').MailboxChange) => void;
}

/**
 * Wire a Service-Worker push wake (`{type:'mw-push-wake'}`, posted by
 * `public/sw.js` on a Web Push message) to a realtime resync. The wake is
 * OPAQUE (no content, plan §2.3) — it only means "something changed" — so we
 * resync the healthy connection in place, or reconnect a dropped transport. This is the
 * completing hop for background delivery: a backgrounded tab whose WS/SSE has
 * dropped still refetches when a push arrives (the primary foreground path is
 * the live WS/SSE `StateChange`; this is its background backup). Returns a
 * cleanup fn. Browser-only + guarded so jsdom (no `serviceWorker`) is inert.
 */
export function wireServiceWorkerWake(
  controller: Pick<RealtimeController, 'reconnect'> & Partial<Pick<RealtimeController,'connection'|'reconciler'>>,
  target: EventTarget | undefined = typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator
    ? navigator.serviceWorker
    : undefined,
  onCatchUp?: () => void,
): () => void {
  if (target === undefined) return () => undefined;
  let lastWake=-Infinity;
  const onMessage = (event: Event): void => {
    const data = (event as MessageEvent).data as { type?: string } | null;
    if(data?.type!=='mw-push-wake'||Date.now()-lastWake<1000)return;
    lastWake=Date.now();
    const state=controller.connection?.state();
    if(state==='online'||state==='degraded'){controller.reconciler?.resync();onCatchUp?.();}
    else if(state!=='idle'&&state!=='auth-expired'&&state!=='connecting')controller.reconnect();
  };
  target.addEventListener('message', onMessage);
  return () => target.removeEventListener('message', onMessage);
}

export function createRealtimeSlice(
  ctx: SliceContext,
  opts: RealtimeSliceOptions = {},
): RealtimeSlice {
  const controller: RealtimeController = createRealtimeController(opts);
  // Register as the app-wide singleton so components using `useRealtime()`
  // without an explicit provider resolve this controller.
  setGlobalRealtime(controller);

  // A Web Push wake (opaque) → resync, so a backgrounded tab refetches (V5 e9).
  wireServiceWorkerWake(controller,undefined,opts.onCatchUp);

  // Bridge the fetch layer's network signal into the connection model: a dropped
  // request marks the push connection offline before the socket layer notices,
  // and the next request that gets through takes that mark back off. Without
  // the second half a socket that stayed open left "You are offline" up for
  // good, because only a push report cleared it.
  ctx.client.onNetwork((up) => {
    if (up) controller.connection.setReachable();
    else controller.connection.setOffline();
  });

  // A 401 on an authenticated request means the session ended under the user
  // (expired, revoked, or the account was disabled). The socket layer cannot
  // see that — a refused WebSocket/EventSource is just a drop — so the fetch
  // layer reports it. The model ignores it unless a session's transport is up.
  ctx.client.onUnauthenticated?.(() => controller.connection.setAuthExpired());

  // Linked mailboxes (t46) ride the same stream: the open one refetches like
  // the sign-in mailbox does, the others keep a live unread count.
  const linkedLive = createLinkedLive({
    active: () => {
      const active = activeLinkedMailbox();
      return active ? { linkId: active.linkId, storageAuthority: active.storageAuthority } : null;
    },
    primaryAuthority: primaryMailboxAuthority,
    onActiveChanged: (types) => opts.onActiveLinkedChanged?.(types),
    // The server's authority for the open link moved: re-list the links so the
    // picker and the open context are re-verified.
    onAuthorityMismatch: invalidateLinkedAccounts,
  });
  controller.onMailboxChange?.((frame) => {linkedLive.apply(frame);opts.onMailboxChanged?.(frame);});

  return {
    connectionState: controller.connection.state,
    pushTransport: controller.connection.transport,
    startRealtime: () => controller.start(),
    stopRealtime: () => {
      controller.stop();
      linkedLive.reset();
    },
    reconnectRealtime: () => controller.reconnect(),
    onRealtimeChange: (handler) => controller.onStateChange(handler),
    mailboxUnread: (linkId, storageAuthority) => linkedLive.unread(linkId, storageAuthority),
    mailboxUnreadObservation:linkedLive.observation,
  };
}
