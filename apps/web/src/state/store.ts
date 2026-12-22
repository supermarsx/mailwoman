import {currentAssistPolicy} from './assistPolicyProvider.ts';
import {setActiveFolderViewId} from '../components/folderViewPreferences.ts';
import {createPreferenceRefresh} from '../realtime/preferenceSync.ts';
import {networkCoordinationMode} from '../worker/networkProxy.ts';
import {syncPolicy} from '../offline/syncPolicy.ts';
import {configureOfflinePolicy} from '../offline/runtime.ts';
import {seedOfflineHttp} from '../offline/httpCache.ts';
import {settings,settingsConfirmed} from '../api/settings.ts';
import {accountUiPreferences} from '../api/accountPreferences.ts';
import {preferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import {identityChange,notifyIdentityChange,startIdentityChanges} from '../api/identityChanges.ts';
import {createFamilyIncomingMail} from '../realtime/familyIncomingMail.ts';
import {activeLinkedMailbox} from '../api/linkedMailboxSession.ts';
import {createIncomingMail,type IncomingMail} from '../realtime/incomingMail.ts';
import { startMailboxSessionActivity } from '../api/sessionActivity.ts';
import {accountScopedSlice,accountScopedFetcher} from './accountScopedSlice.ts';
import { startAccountUiPreferences } from '../api/accountPreferences.ts';
// Store composition root (plan §3 e0 store-slices refactor).
//
// `AppState`'s public shape (accessors + actions) is FROZEN by this refactor so
// components and the web tests do not change. The implementation is split into
// disjoint slices under `state/slices/` — `mail` (session + mail, e7), and the
// currently-empty `tags`/`outbox`/`realtime`/`offline`/`theme` seams the other
// web executors fill. This module wires the store "core" (network status +
// toasts) and composes every slice into `AppState`.

import { createEffect, createSignal, on, onCleanup, type Accessor } from 'solid-js';
import type { Client } from '../api/client.ts';
import { t, loadCatalog } from '../i18n/index.ts';
import type { SliceContext } from './slices/context.ts';
import { createMailSlice, type MailSlice } from './slices/mail.ts';
import { createTagsSlice, type TagsSlice } from './slices/tags.ts';
import { createOutboxSlice, type OutboxSlice } from './slices/outbox.ts';
import { createRealtimeSlice, type RealtimeSlice } from './slices/realtime.ts';
import { createOfflineSlice, type OfflineSlice } from './slices/offline.ts';
import { createThemeSlice, type ThemeSlice } from './slices/theme.ts';
import { bindAppearanceToAccount } from '../api/prefs.ts';
import { toast as toasts, toasts as shownToasts } from '../components/toast/index.ts';
import { createCalendarSlice, type CalendarSlice } from './slices/calendar.ts';
import { createTasksSlice, type TasksSlice } from './slices/tasks.ts';
import { createNotesSlice, type NotesSlice } from './slices/notes.ts';
import { createContactsSlice, type ContactsSlice } from './slices/contacts.ts';
import { createKeysSlice, type KeysSlice } from './slices/keys.ts';
import { createAssistSlice, type AssistSlice } from './slices/assist.ts';
import { createDirectorySlice, type DirectorySlice } from './slices/directory.ts';
import { createNextcloudSlice, type NextcloudSlice } from './slices/nextcloud.ts';
import { AssistService } from '../modules/assist/service.ts';
import type { Fetcher as DirectoryFetcher } from '../modules/directory/service.ts';
import type { Fetcher as NextcloudFetcher } from '../modules/nextcloud/service.ts';
import { broadcastChannelAvailable, openStoreChannel } from '../worker/broadcast.ts';
import { broadcastEnvelope } from '../worker/protocol.ts';
import type { WorkerEnvelope } from '../contracts/worker.ts';

export type ToastKind = 'info' | 'success' | 'warning' | 'error';
/** t91: a stable id (a repeat replaces the toast) and an action button. */
export interface ToastExtra {
  id?: string;
  action?: { label: string; run: () => void | Promise<void> };
}
export interface Toast {
  kind: ToastKind;
  message: string;
}

/** The cross-cutting store-core API (connection status + transient toast). */
export interface StoreCoreApi {
  online: Accessor<boolean>;
  /** The newest toast on screen (components/toast), or null. */
  toast: Accessor<Toast | null>;
  /** Raise a toast through the shared toast store; `ttlMs` overrides the tone's time. */
  showToast(kind: ToastKind, message: string, ttlMs?: number, extra?: ToastExtra): void;
}

/**
 * `AppState` is the store core composed with every slice's public interface.
 * Each web executor owns its slice's shape in `slices/*.ts`; this intersection
 * is the only place they meet, so they never collide on the field list.
 */
export type AppState = StoreCoreApi &
  MailSlice &
  TagsSlice &
  OutboxSlice &
  RealtimeSlice &
  OfflineSlice &
  ThemeSlice &
  // ── V3 PIM slices (plan §2.5). Additive — the V2 accessors above are
  // unchanged, preserving the frozen `AppState` public shape. ──
  CalendarSlice &
  TasksSlice &
  NotesSlice &
  ContactsSlice &
  // ── V4 crypto/security slice (plan §2.5). Additive — the accessors above are
  // unchanged, preserving the frozen `AppState` public shape. e0 stub; e2 fills. ──
  KeysSlice & {
    // ── V7 last-mile mailbox integrations (plan §2.7/§14, e14b). Namespaced so
    // their rich APIs don't collide with the flat accessors above; each is inert
    // (hidden) until its backend is configured, keeping the disabled path unchanged.
    onIncomingMail?(handler:(batch:IncomingMail)=>void):()=>void;
    readonly assist: AssistSlice;
    readonly directory: DirectorySlice;
    readonly nextcloud: NextcloudSlice;
  };

/** Optional transport doubles for the V7 mailbox slices (injected by tests; production
 *  defaults to same-origin services so the mailbox behaves identically). */
export interface AppStateDeps {
  readonly assistService?: AssistService;
  readonly directoryFetcher?: DirectoryFetcher;
  readonly nextcloudFetcher?: NextcloudFetcher;
}

function createStoreCore(client: Client): StoreCoreApi {
  // The network toasts below are `mail` catalog strings and can be raised
  // before any mail screen has mounted (a failed request on the login screen),
  // so the catalog is requested here rather than left to the first screen.
  void loadCatalog('mail');
  const [online, setOnline] = createSignal(true);

  // The toasts live in the shared toast store (components/toast), which the
  // admin console uses too; this keeps the slices' `showToast` seam.
  function showToast(kind: ToastKind, message: string, ttlMs?: number, extra?: ToastExtra): void {
    toasts.show(kind, message, { ...(ttlMs === undefined ? {} : { duration: ttlMs }), ...(extra?.id !== undefined ? { id: extra.id } : {}), ...(extra?.action !== undefined ? { action: extra.action } : {}) });
  }
  const toast = (): Toast | null => {
    const newest = shownToasts().at(-1);
    return newest === undefined ? null : { kind: newest.tone, message: newest.message };
  };

  // One toast for the network state: "lost" stays until the network is back
  // (or the user closes it), and "back" replaces it by the same id.
  let wasOffline = false;
  client.onNetwork((up) => {
    setOnline(up);
    if (!up) {
      wasOffline = true;
      toasts.error(t('mail-net-lost'), { id: 'network', duration: Infinity });
    } else if (wasOffline) {
      wasOffline = false;
      toasts.success(t('mail-net-back'), { id: 'network' });
    }
  });

  return { online, toast, showToast };
}

/** A light peer-tab state-sync over the `mw-store` BroadcastChannel (plan §2.6).
 *  This tab posts a ping after each mutation; a peer's ping calls `onRemote`
 *  (which refetches). A real `BroadcastChannel` never echoes to the sender, so
 *  tabs don't loop. Absent the API (jsdom / private windows) this is inert. The
 *  full SharedWorker store proxy (worker/proxy.ts) is a deliberate follow-up. */
function createPeerSync(onRemote: () => void): { publish(): void } {
  if (networkCoordinationMode()!=='local'||!broadcastChannelAvailable()) return { publish: () => undefined };
  const port = openStoreChannel();
  if (port === null) return { publish: () => undefined };
  port.onmessage = (ev: { data: unknown }): void => {
    const env = ev.data as WorkerEnvelope;
    if (env !== null && typeof env === 'object' && env.kind === 'broadcast' && env.method === 'state') {
      onRemote();
    }
  };
  return { publish: () => port.postMessage(broadcastEnvelope({ type: 'refetch' })) };
}

export function createAppState(client: Client, deps: AppStateDeps = {}): AppState {
  const core = createStoreCore(client);
  const ctx: SliceContext = { client, showToast: core.showToast };

  // Independent slices first (no cross-slice deps).
  const tags = createTagsSlice(ctx);
  const theme = createThemeSlice(ctx);
  // No preference request runs until authentication supplies the effective
  // account. Both transports suspend before any cookie-changing request.
  bindAppearanceToAccount(theme);
  startAccountUiPreferences();
  createEffect(()=>{
    const owner=preferenceAccount(),map=settings(),ui=accountUiPreferences();
    if(!owner||!settingsConfirmed())return;
    const value=(key:string,local:number|undefined,fallback:number)=>Number(map[key]?.locked?map[key]?.value:local??map[key]?.value??fallback);
    configureOfflinePolicy({enabled:map['offline.enabled']?.value===true,budgetMb:value('offline.budgetMb',ui.offlineBudgetMb,250),retentionDays:value('offline.retentionDays',ui.offlineRetentionDays,30),eviction:(map['offline.eviction']?.locked?map['offline.eviction']?.value:ui.eviction??map['offline.eviction']?.value??'lru') as 'lru'|'oldest'|'manual'},owner);
    void seedOfflineHttp(owner,'/api/settings',{settings:map}).catch(()=>undefined);
  });
  createEffect(()=>{
    const owner=preferenceAccount(),map=settings(),ready=settingsConfirmed(),online=core.online();
    if(!owner?.storageAuthority||!ready||!online||map['offline.enabled']?.value!==true)return;
    const policy=syncPolicy(map),controller=new AbortController();onCleanup(()=>controller.abort());
    void import('../offline/synchronize.ts').then(({synchronizeOffline})=>synchronizeOffline(client,owner,policy,controller.signal)).catch(()=>undefined);
  });
  startMailboxSessionActivity();
  const outbox = accountScopedSlice(ctx,createOutboxSlice);
  onCleanup(startIdentityChanges());
  createEffect(on(identityChange,owner=>{
    if(owner&&owner===preferenceAccount())void outbox.loadIdentities({ifStarted:true}).catch(()=>undefined);
  },{defer:true}));
  const submissionAccepted = (): void => { void outbox.refreshOutbox(true).catch(() => undefined); };
  const offline = createOfflineSlice({ ...ctx, submissionAccepted });

  // V3 PIM slices (plan §2.5): independent seams, mock-backed until e10.
  const calendar = accountScopedSlice(ctx,createCalendarSlice);
  const tasks = accountScopedSlice(ctx,createTasksSlice);
  const notes = accountScopedSlice(ctx,createNotesSlice);
  const contacts = createContactsSlice(ctx);

  // V4 crypto/security slice (plan §2.5): mock-backed + worker-stub until e8.
  const keys = accountScopedSlice(ctx,createKeysSlice);

  // V7 mailbox integrations (plan §2.7/§14, e14b): Assist (AI), directory/GAL, and
  // Nextcloud files. Each stays hidden until its backend is configured (loadConfig /
  // ensureEnabled probes), so an unconfigured deployment's compose/read UX is
  // unchanged. Transports are injectable for tests; production uses same-origin.
  const assist = accountScopedSlice(ctx,bound=>createAssistSlice(bound,deps.assistService??new AssistService(accountScopedFetcher())));
  const directory = accountScopedSlice(ctx,()=>createDirectorySlice(accountScopedFetcher(deps.directoryFetcher)));
  const nextcloud = createNextcloudSlice(deps.nextcloudFetcher);

  // Late-bound so the mail slice can broadcast before the peer channel exists.
  let publishPeerSync: () => void = () => undefined;

  // Mail slice gets the V2 integration seams: offline queue routing, live
  // network status, the reduced offline search, and the peer-sync broadcast.
  const mailCtx: SliceContext = {
    ...ctx,
    archiveAssistant:()=>{const policy=currentAssistPolicy();return policy?{service:assist.service,policy,onDisclosure:value=>assist.recordDisclosure('assistant',value)}:undefined;},
    online: core.online,
    enqueueOffline: offline.enqueueOffline,
    dequeueOffline: offline.dequeueOffline,
    searchOffline: offline.searchOffline,
    broadcastChange: () => publishPeerSync(),
    submissionAccepted,
  };
  const mail = createMailSlice(mailCtx);
  const incomingListeners=new Set<(batch:IncomingMail)=>void>();
  const incoming=createIncomingMail({client,accountId:mail.accountId,mailboxes:mail.mailboxes,deliver:batch=>{for(const listener of incomingListeners)listener(batch);}});


  // Realtime push (plan §2.2): the controller's reconciler fires `onChanged`
  // for the datatypes that actually moved → refetch the live list / outbox.
  // `startRealtime()`/`stopRealtime()` are driven by App around the session.
  // Push refreshes have no awaiting UI. Keep the last Outbox rows on a transport
  // interruption; explicit refresh callers still receive errors, and transport
  // authentication handling continues to invalidate an expired session.
  const familyIncoming=createFamilyIncomingMail({activeLink:()=>activeLinkedMailbox()?.linkId??null,deliver:batch=>{for(const listener of incomingListeners)listener(batch);}});
  const preferenceRefresh=createPreferenceRefresh();
  onCleanup(()=>preferenceRefresh.dispose());
  const realtime = createRealtimeSlice(ctx, {
    onMailboxChanged:frame=>{
      if(frame.changed.Email!==undefined||frame.changed.Mailbox!==undefined)familyIncoming.changed(frame.link,frame.storageAuthority);
      const owner=preferenceAccount();
      if(frame.changed.Identity!==undefined&&owner?.storageAuthority===frame.storageAuthority&&frame.link===(activeLinkedMailbox()?.linkId??null))notifyIdentityChange(owner,false);
    },
    onCatchUp:reason=>{preferenceRefresh.caughtUp(reason==='open');incoming.changed();familyIncoming.changed();void mail.refreshCurrentMailbox();notifyIdentityChange(preferenceAccount(),false);},
    onChanged: (accountId, types, first) => {
      if(types.includes('Settings')){if(first)preferenceRefresh.atLoad('frame');else preferenceRefresh.changed();}
      if (accountId !== mail.accountId()) return;
      if(types.includes('Email'))incoming.changed();
      // A Mailbox change may be a folder created, renamed or deleted on another
      // device (t39 L8): read the folder list again, which also refreshes the
      // open folder. An Email-only change refreshes the open folder.
      if (types.includes('Mailbox')||types.includes('Email')) void mail.refreshCurrentMailbox();
      if (types.includes('EmailSubmission')) void outbox.refreshOutbox(true).catch(() => undefined);
    },
    // An open linked mailbox (t46) arrives on the same stream, already matched
    // to the verified link and its storage authority.
    onActiveLinkedChanged: (types) => {
      if(types.includes('Settings'))preferenceRefresh.changed();
      if(types.includes('Email'))incoming.changed();
      if (types.includes('Email') || types.includes('Mailbox')) void mail.refreshCurrentMailbox();
      if (types.includes('EmailSubmission')) void outbox.refreshOutbox(true).catch(() => undefined);
    },
  });

  createEffect(()=>setActiveFolderViewId(mail.selectedMailboxId()??undefined));

  // Peer-tab sync: an inbound peer ping refetches the current mailbox.
  publishPeerSync = createPeerSync(() => void mail.refreshCurrentMailbox()).publish;

  return {
    online: core.online,
    toast: core.toast,
    showToast: core.showToast,
    ...mail,
    ...tags,
    ...outbox,
    ...realtime,
    async logout(reason: 'user' | 'expired' = 'user') {
      // Stop monitoring before revoking the session: pending requests and push
      // disconnects during an intentional sign-out are not session expiry.
      incoming.stop();familyIncoming.stop();realtime.stopRealtime();
      await mail.logout(reason);
      if(reason==='user')core.showToast('success',t('common-signed-out'));
    },
    startRealtime(){incoming.start();familyIncoming.start();realtime.startRealtime();},
    stopRealtime(){incoming.stop();familyIncoming.stop();realtime.stopRealtime();},
    onIncomingMail(handler){incomingListeners.add(handler);return()=>incomingListeners.delete(handler);},
    ...offline,
    ...theme,
    ...calendar,
    ...tasks,
    ...notes,
    ...contacts,
    ...keys,
    assist,
    directory,
    nextcloud,
  };
}

export { extractHtmlBody } from './slices/mail.ts';
