// Native (Tauri) implementation of the `Platform` capability layer (plan §2.1,
// §2.5, §3 e6).
//
// How this module reaches the shell (t31): through `globalThis.__TAURI_INTERNALS__`,
// the IPC object Tauri 2 injects into every webview before page scripts run —
// the same object `@tauri-apps/api` wraps. `@tauri-apps/*` is NOT a dependency of
// `apps/web`, and the shells load the built `apps/web/dist` as is, with no import
// map, so a runtime import of `@tauri-apps/api/core` cannot resolve in the webview
// (it used to be how this module loaded `invoke`, and every call rejected). Using
// the injected object needs no package, and nothing Tauri enters any chunk.
// This module itself is reached ONLY via `index.ts`'s dynamic `import('./tauri.ts')`
// under `isTauri()`, so in a browser it is never even fetched.
//
// The capability surface is intentionally THIN: nearly every method is one
// `invoke('mw_*')` call whose Rust command (e1 desktop / e2 mobile / e4 capture)
// does the real OS work, plus a few `listen('mw://…')` event bridges. The command
// + event names below are the frozen JS↔shell contract for e1/e2/e4.

import { createBrowserPlatform } from './browser.ts';
import {nativeReplayScheduler} from '../offline/nativeReplaySchedule.ts';
import type {
  CapabilityResult,
  NotificationActionEvent,
  NotifyInput,
  Platform,
  PlatformInfo,
  PlatformKind,
  PushSubscriptionInfo,
  PushTransport,
  SelfContainedStatus,
  ShareTargetPayload,
  Unsubscribe,
} from './index.ts';

/** The part of `__TAURI_INTERNALS__` this module uses (Tauri 2). */
interface TauriInternals {
  invoke<T>(cmd: string, args?: Record<string, unknown> | Uint8Array): Promise<T>;
  /** Register a JS callback the shell can call; returns its id. */
  transformCallback<T>(callback: (payload: T) => void, once?: boolean): number;
}

function internals(): TauriInternals {
  const found = (globalThis as { __TAURI_INTERNALS__?: Partial<TauriInternals> }).__TAURI_INTERNALS__;
  if (typeof found?.invoke !== 'function' || typeof found.transformCallback !== 'function') {
    throw new Error('Tauri IPC is not available');
  }
  return found as TauriInternals;
}

/** `invoke` a shell command, returning the typed result. */
async function invoke<T = void>(cmd: string, args?: Record<string, unknown> | Uint8Array): Promise<T> {
  return internals().invoke<T>(cmd, args);
}

/** Optional desktop scheduler commands. Older/mobile shells report unsupported. */
export async function invokeBackground(command:'mw_background_replay_schedule'|'mw_background_replay_complete',args:Record<string,unknown>):Promise<CapabilityResult>{
  try{const result=await invoke<CapabilityResult|null>(command,args);return {supported:result?.supported===true};}catch{return {supported:false};}
}

/**
 * Bridge a Tauri event to the interface's synchronous `Unsubscribe` shape. This is
 * what `@tauri-apps/api/event`'s `listen` does: register the handler as a
 * callback and ask the event plugin to deliver `event` to it; the disposer asks
 * the plugin to stop.
 */
function bridge<T>(event: string, handler: (payload: T) => void, ready?: () => void): Unsubscribe {
  let eventId: number | null = null;
  let disposed = false;
  const unlisten = (id: number): void => {
    void invoke('plugin:event|unlisten', { event, eventId: id }).catch(() => undefined);
  };
  void (async () => {
    const ipc = internals();
    const id = await ipc.invoke<number>('plugin:event|listen', {
      event,
      target: { kind: 'Any' },
      handler: ipc.transformCallback<{ payload: T }>((e) => { if (!disposed) handler(e.payload); }),
    });
    if (disposed) unlisten(id);
    else {
      eventId = id;
      ready?.();
    }
  })().catch(() => {
    /* the shell has no such event source: nothing to bridge. */
  });
  return () => {
    disposed = true;
    if (eventId !== null) unlisten(eventId);
  };
}

function listenForNativeShares(deliver: (payload: ShareTargetPayload) => void): Unsubscribe {
  let disposed = false;
  let draining = false;
  let pending = false;
  const wake = async (): Promise<void> => {
    pending = true;
    if (draining || disposed) return;
    draining = true;
    try {
      while (pending && !disposed) {
        pending = false;
        const row = await invoke<NativeShare | null>('mw_share_take_pending');
        if (row && !disposed) {
          pending = true;
          deliver(decodeNativeShare(row));
        }
      }
    } catch {
      // Older shells have no native share queue.
    } finally {
      draining = false;
    }
  };
  const off = bridge('mw://share-target', () => void wake(), () => void wake());
  return () => { disposed = true; off(); };
}

function listenForOpenedUrls(kind: PlatformKind, deliver: (url: string) => void): Unsubscribe {
  const event = 'mw://open-url';
  let disposed = false;
  if (kind !== 'desktop') {
    let starting = true;
    const observed = new Set<string>();
    const off = bridge<string>(event, url => {
      if (starting) observed.add(url);
      deliver(url);
    }, () => {
      void invoke<unknown>('plugin:deep-link|get_current').then(urls => {
        if (disposed || !Array.isArray(urls)) return;
        for (const url of urls) {
          if (typeof url === 'string' && !observed.has(url)) deliver(url);
        }
      }).catch(() => undefined).finally(() => { starting = false; observed.clear(); });
    });
    return () => { disposed = true; off(); };
  }

  let hasQueue: boolean | undefined;
  let draining = false;
  let pending = false;
  const startupEvents: string[] = [];
  async function drain(): Promise<void> {
    pending = true;
    if (draining || disposed || hasQueue === false) return;
    draining = true;
    try {
      while (pending && !disposed) {
        pending = false;
        const urls = await invoke<unknown>('mw_take_open_urls');
        if (!Array.isArray(urls)) throw new Error('No native URL queue');
        hasQueue = true;
        startupEvents.length = 0;
        for (const url of urls) {
          if (!disposed && typeof url === 'string') deliver(url);
        }
      }
    } catch {
      hasQueue = false;
      if (!disposed) startupEvents.forEach(deliver);
      startupEvents.length = 0;
    } finally {
      draining = false;
    }
  }

  const off = bridge<string>(event, url => {
    if (hasQueue === false) {
      deliver(url);
      return;
    }
    if (hasQueue === undefined && startupEvents.length < 32) startupEvents.push(url);
    void drain();
  }, () => void drain());
  return () => { disposed = true; off(); };
}

interface NativeShare extends Omit<ShareTargetPayload, 'kind' | 'files'> {
  kind?: ShareTargetPayload['kind'];
  files?: { name: string; mime: string; bytesB64?: string }[];
}

export function decodeNativeShare(row: NativeShare): ShareTargetPayload {
  const { files, kind, ...rest } = row;
  let failedFiles = row.failedFiles ?? 0;
  const decoded: NonNullable<ShareTargetPayload['files']> = [];
  for (const {name, mime, bytesB64} of files ?? []) {
    try {
      if (typeof bytesB64 !== 'string') throw new Error('Missing bytes');
      decoded.push({name, mime, bytes: Uint8Array.from(atob(bytesB64), value => value.charCodeAt(0))});
    } catch { failedFiles++; }
  }
  return {...rest, kind: kind === 'open' ? 'open' : 'share', files: decoded, failedFiles};
}

/** Read the shell-injected platform descriptor (`__MW_CONFIG__.platform`). */
function injectedPlatform(): PlatformInfo | null {
  const cfg = (
    globalThis as {
      __MW_CONFIG__?: { platform?: { kind?: unknown; os?: unknown; version?: unknown } };
    }
  ).__MW_CONFIG__;
  const p = cfg?.platform;
  if (!p) return null;
  const kind = p.kind;
  if (kind !== 'desktop' && kind !== 'android' && kind !== 'ios') return null;
  return {
    kind: kind as PlatformKind,
    os: typeof p.os === 'string' ? p.os : 'unknown',
    version: typeof p.version === 'string' ? p.version : '',
  };
}

/** The committed push transport per platform kind (plan §2.3). */
function pushTransportFor(kind: PlatformKind): PushTransport {
  if (kind === 'android') return 'unifiedpush';
  if (kind === 'ios') return 'apns';
  return 'webpush'; // desktop
}

// OS-keychain namespaces (e1's `mw_keychain_*` contract, t7-e1.md): the session
// bearer token and the key-vault-wrap secure store are distinct services in the
// native credential store. The session token is a single fixed-key entry.
const KC_SESSION = 'mailwoman.session';
const KC_SECURE = 'mailwoman.secure';
const KC_SESSION_KEY = 'token';

/**
 * Create the native platform. Composes over the browser fallback (so anything the
 * shell does not back yet still degrades honestly) and overrides each capability
 * with its `mw_*` command / `mw://*` event bridge.
 */
export async function createTauriPlatform(): Promise<Platform> {
  const base = createBrowserPlatform();
  const info = injectedPlatform();
  const kind: PlatformKind = info?.kind ?? 'desktop';

  // The session token, read from the keychain once and then held here, so a
  // request does not cost a keychain read. `undefined` = not read yet. A keychain
  // that cannot be written still keeps the token for this run.
  let token: string | null | undefined;
  async function readToken(): Promise<string | null> {
    if (token === undefined) {
      token = await invoke<string | null>('mw_keychain_get', { service: KC_SESSION, key: KC_SESSION_KEY }).catch(
        () => null,
      );
    }
    return token;
  }

  return {
    ...base,

    platform(): PlatformInfo {
      return info ?? base.platform();
    },

    // ── Auth token store (OS keychain, `mw_keychain_*` service=session). ──
    getSessionToken: readToken,
    setSessionToken: async (value) => {
      token = value;
      await invoke('mw_keychain_set', { service: KC_SESSION, key: KC_SESSION_KEY, value }).catch((err: unknown) => {
        console.warn('the session token could not be stored in the keychain', err);
      });
    },
    clearSessionToken: async () => {
      token = null;
      await invoke('mw_keychain_delete', { service: KC_SESSION, key: KC_SESSION_KEY }).catch(() => undefined);
      await nativeReplayScheduler({locks:globalThis.navigator?.locks,pending:async()=>false,invoke:invokeBackground}).cancel();
    },

    // ── Secure store (OS keychain, `mw_keychain_*` service=secure). ──
    secureGet: (key) => invoke<string | null>('mw_keychain_get', { service: KC_SECURE, key }),
    secureSet: (key, value) => invoke('mw_keychain_set', { service: KC_SECURE, key, value }),
    secureDelete: (key) => invoke('mw_keychain_delete', { service: KC_SECURE, key }),

    // ── Notifications (native, with action buttons) + badge. ──
    notify: (input: NotifyInput) => invoke('mw_notify', { input }),
    onNotificationAction: (cb: (e: NotificationActionEvent) => void): Unsubscribe =>
      bridge<NotificationActionEvent>('mw://notification-action', cb),
    setBadgeCount: (count: number) => invoke('mw_set_badge_count', { count }),

    // ── Deep links / mailto:. ──
    onOpenUrl: cb => listenForOpenedUrls(kind, cb),
    registerMailtoHandler: () => invoke('mw_register_mailto_handler'),

    // ── Screen-capture protection (e4: Win/macOS content-protection, FLAG_SECURE). ──
    setCaptureProtection: (enabled) =>
      invoke<CapabilityResult>('mw_set_capture_protection', { enabled }),

    // ── Biometric app-lock. ──
    biometricAvailable: () => invoke<boolean>('mw_biometric_available'),
    biometricAuthenticate: ({ reason }) =>
      invoke<boolean>('mw_biometric_authenticate', { reason }),

    // ── Share / drag-out. ──
    onShareTarget: listenForNativeShares,
    async startDragOut(files) {
      if (kind !== 'desktop') return;
      const metadata = files.map(file => {
        if (!file.bytes) throw new Error('Missing drag attachment bytes');
        return {name: file.name, size: file.bytes.length};
      });
      const header = new TextEncoder().encode(JSON.stringify(metadata));
      const length = metadata.reduce((total, file) => total + file.size, 0);
      if (!files.length || files.length > 200 || header.length > 65_536 || length > 200 * 1024 * 1024) {
        throw new Error('Drag attachments exceed the allowed size or count');
      }
      // Little-endian header length, UTF-8 metadata, then the attachment bytes.
      const payload = new Uint8Array(4 + header.length + length);
      new DataView(payload.buffer).setUint32(0, header.length, true);
      payload.set(header, 4);
      let offset = 4 + header.length;
      for (const file of files) {
        payload.set(file.bytes!, offset);
        offset += file.bytes!.length;
      }
      await invoke('mw_dragout_start', payload);
    },

    // ── Push (desktop WebPush / Android UnifiedPush / iOS APNs). ──
    pushSubscribe: () => invoke<PushSubscriptionInfo | null>('mw_push_subscribe'),
    pushUnsubscribe: () => invoke('mw_push_unsubscribe'),
    getPushTransport: (): PushTransport | null => pushTransportFor(kind),

    // ── Self-contained lifecycle (desktop only). ──
    selfContainedStatus: () => invoke<SelfContainedStatus>('mw_self_contained_status'),
    startLocalServer: () => invoke('mw_start_local_server'),
    stopLocalServer: () => invoke('mw_stop_local_server'),
  };
}
