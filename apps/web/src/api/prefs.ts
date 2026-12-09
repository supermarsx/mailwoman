import { storageAuthorityHeaders } from './storageAuthority.ts';
// Per-user appearance sync (t19 e13, SPEC §17.3 — "all synced server-side per
// user"). Until now theme/density/accent lived in `localStorage` only, and the
// theme slice said so in a comment; this module is the transport that closes it.
//
// The seam is the one t19-e6 left behind in `state/slices/theme.ts`:
// `appearancePrefs()` (one serializable object), `setAppearancePrefs(partial)`
// (re-validates through `parseAppearancePrefs`, so a bad field from the wire
// degrades instead of corrupting), and `subscribePrefs(fn)` (fires after every
// change). Nothing else in the theme layer changes, and this file is the only
// place that knows the appearance preferences ever leave the device.
//
// Server contract — `crates/mw-server/src/prefs_routes.rs`, the same
// session-authed `/api/account/*` surface as signatures/identities/notifications
// (t16 e18), so the account is the SESSION's and is never in the body:
//
//   GET    /api/account/appearance → { appearance, updatedAt, deploymentDefault }
//   PUT    /api/account/appearance ← { appearance }        → { ok, updatedAt }
//   DELETE /api/account/appearance                          → { ok, updatedAt }
//
// The stored object is opaque to the server: it stamps `updatedAt` from its own
// clock, caps the size, and requires a JSON object — the field names are this
// side's business.
//
// ## Which value wins
//
// Prefs are edited on more than one device, so "sync" has to answer a conflict
// question. This module keeps a MARK in `localStorage` — the last state it knows
// the server has (`{ updatedAt, prefs }`) — and reconciles once, at `start()`:
//
//   * server has nothing            → push this device's set (first-time seed);
//   * this device never synced      → adopt the server's (a new device joining an
//                                     account takes that account's appearance);
//   * local differs from the mark
//     AND the server has not moved
//     since that mark               → push (offline edits are NOT clobbered by a
//                                     stale server value — the case that makes
//                                     naive "server always wins" lose work);
//   * otherwise                     → adopt the server's.
//
// After that one reconcile it is last-write-wins, which is the honest description
// of a preference blob with no field-level merge: two devices editing appearance
// within the same session, the later PUT stands. Nothing is silently reverted on
// the losing device's screen — it keeps rendering what it has until it next
// starts up. `updatedAt` is a server-clock ordering signal and a display value;
// a client clock never decides anything here.
//
// A failed push never touches local state: `localStorage` remains the source of
// truth, the status goes to `local-only`/`error`, and the next change retries.
// Signed out (401) is a normal state, not an error — the app is fully usable with
// device-local preferences.

import { withBase } from './basePath.ts';
import { apiFetch } from './http.ts';
import { idempotentWrite } from './recovery.ts';
import { onPageHide, pendingWrite } from './unloadFlush.ts';
import { defaultAppearance, parseAppearancePrefs, FONT_STACKS, isBadgeColor, type AppearancePrefs, type BadgeColor, type UiFont } from '../theme/appearance.ts';
import { observePreferenceAccount, preferenceAccount } from './accountPreferenceLifecycle.ts';
import { functionalAllowed, onConsentChange } from '../cookies/runtime.ts';

/** The subset of the theme slice this module drives (t19-e6's sync seam). */
export interface AppearancePrefsSeam {
  appearancePrefs(): AppearancePrefs;
  setAppearancePrefs(next: Partial<AppearancePrefs>): void;
  subscribePrefs(fn: (prefs: AppearancePrefs) => void): () => void;
}

/** The deployment-wide default (admin › Appearance). A DEFAULT, not a policy. */
export interface DeploymentAppearance {
  theme: string;
  font?: UiFont;
  badgeColor?: BadgeColor;
  brandName: string;
  accent: string | null;
}

/** `GET /api/account/appearance`. */
export interface StoredAppearance {
  /** The account's stored object, or `null` when it has never saved one. */
  appearance: unknown | null;
  /** Server-clock ms when it was stored, or `null`. */
  updatedAt: number | null;
  deploymentDefault: DeploymentAppearance;
}

export type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;

// t82: the appearance PUT replaces the whole document: retried on a transient
// failure (`recovery.ts`); a keepalive send from pagehide is not.
const defaultFetcher: Fetcher = (input, init) =>
  apiFetch(input, { credentials: 'same-origin', ...init, ...idempotentWrite(init) });

/** Raised on a non-2xx appearance request; `status` separates 401 from failure. */
export class AppearanceSyncError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'AppearanceSyncError';
    this.status = status;
  }
}

// Sub-path hosting (t20 B4): root-absolute in source, prefixed at call time.
// `withBase` is the identity function at the origin root.
const ENDPOINT = '/api/account/appearance';

/** The three appearance calls. Injectable so the sync unit-tests without a server. */
export interface AppearancePrefsApi {
  load(): Promise<StoredAppearance>;
  /** `keepalive` lets the PUT outlive the page (sent from `pagehide`). */
  save(prefs: AppearancePrefs, options?: { keepalive?: boolean }): Promise<number | null>;
  /** Forget the account's stored appearance (falls back to the deployment default). */
  reset(): Promise<void>;
}

async function jsonOrThrow<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = `request failed with ${res.status}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (typeof body.error === 'string' && body.error !== '') detail = body.error;
    } catch {
      /* non-JSON body — keep the generic message */
    }
    throw new AppearanceSyncError(res.status, detail);
  }
  return (await res.json()) as T;
}

const DEFAULT_DEPLOYMENT: DeploymentAppearance = {
  theme: '',
  brandName: '',
  accent: null,
};

/** Narrow an untrusted `GET` body. A malformed field reads as "nothing stored"
 *  rather than throwing — an unusable response must not break the app's theme. */
function parseStored(body: unknown): StoredAppearance {
  const b = (body ?? {}) as Partial<StoredAppearance>;
  const raw = b.appearance;
  const d = (b.deploymentDefault ?? {}) as Partial<DeploymentAppearance>;
  return {
    // Only an object can round-trip into a preference set; anything else is
    // treated as absent so the client falls back to its own defaults.
    appearance: typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? raw : null,
    updatedAt: typeof b.updatedAt === 'number' && Number.isFinite(b.updatedAt) ? b.updatedAt : null,
    deploymentDefault: {
      theme: typeof d.theme === 'string' ? d.theme : DEFAULT_DEPLOYMENT.theme,
      font: typeof d.font === 'string' && Object.hasOwn(FONT_STACKS, d.font) ? d.font as UiFont : 'default',
      badgeColor: isBadgeColor(d.badgeColor) ? d.badgeColor : 'default',
      brandName: typeof d.brandName === 'string' ? d.brandName : DEFAULT_DEPLOYMENT.brandName,
      accent: typeof d.accent === 'string' && d.accent !== '' ? d.accent : null,
    },
  };
}

export function createAppearancePrefsApi(fetcher: Fetcher = defaultFetcher): AppearancePrefsApi {
  return {
    async load() {
      return parseStored(await jsonOrThrow<unknown>(await fetcher(withBase(ENDPOINT), {headers:storageAuthorityHeaders()})));
    },
    async save(prefs, options) {
      const res = await fetcher(withBase(ENDPOINT), {
        method: 'PUT',
        headers: { ...storageAuthorityHeaders(), 'content-type': 'application/json' },
        body: JSON.stringify({ appearance: prefs }),
        ...(options?.keepalive === true ? { keepalive: true } : {}),
      });
      const body = await jsonOrThrow<{ updatedAt?: number }>(res);
      return typeof body.updatedAt === 'number' ? body.updatedAt : null;
    },
    async reset() {
      await jsonOrThrow<unknown>(await fetcher(withBase(ENDPOINT), { method: 'DELETE', headers:storageAuthorityHeaders() }));
    },
  };
}

// ── The sync ─────────────────────────────────────────────────────────────────

/**
 * `idle` before `start()`; `loading` during the reconcile; `synced` once the
 * server holds this device's set; `local-only` when there is no session (401/403)
 * — a normal state, preferences simply stay on the device; `error` when a request
 * failed for any other reason.
 */
export type SyncStatus = 'idle' | 'loading' | 'synced' | 'local-only' | 'error';

/** The last state this device knows the server has. */
interface SyncMark {
  updatedAt: number | null;
  /** Serialized prefs, compared as a string so field order cannot matter. */
  prefs: string;
}

const MARK_KEY = 'mw.theme.sync';

function readMark(key = MARK_KEY): SyncMark | null {
  if (!key || typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const m = JSON.parse(raw) as Partial<SyncMark>;
    if (typeof m.prefs !== 'string') return null;
    return { updatedAt: typeof m.updatedAt === 'number' ? m.updatedAt : null, prefs: m.prefs };
  } catch {
    return null;
  }
}

/** The prefs an account last agreed with the server on this device, if any. */
function markedPrefs(key: string): AppearancePrefs | null {
  const mark = key ? readMark(key) : null;
  if (mark === null) return null;
  try {
    return parseAppearancePrefs(JSON.parse(mark.prefs));
  } catch {
    return null;
  }
}

function writeMark(mark: SyncMark, key = MARK_KEY): void {
  if (!key || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(mark));
  } catch {
    /* private mode / quota — the mark is an optimization, not correctness */
  }
}

/** A write the page was sending when it went away (see `flushOnHide`). `base`
 *  is the server stamp the device last agreed with, so the next start can tell
 *  whether the server has moved on since. */
interface PendingWrite { prefs: string; base: number | null }

const parsePending = (raw: unknown): PendingWrite | null => {
  const p = raw as Partial<PendingWrite> | null;
  return p && typeof p.prefs === 'string' ? { prefs: p.prefs, base: typeof p.base === 'number' ? p.base : null } : null;
};
const readPending = (key: string): PendingWrite | null => pendingWrite(key, parsePending).read();
const writePending = (key: string, value: PendingWrite | null): void => pendingWrite(key, parsePending).write(value);

/** Drop the mark, so the next `start()` reconciles as a device that never synced. */
export function clearSyncMark(key = MARK_KEY): void {
  if (!key || typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

export interface AppearanceSyncOptions {
  api?: AppearancePrefsApi;
  /** Production uses one mark per verified account, never the previous account mark. */
  markKey?: () => string;
  allowed?: () => boolean;
  /** Account binding resets local state; an old mark must not seed those defaults. */
  serverWins?: boolean;
  /** Coalescing window for pushes, ms. A theme gallery produces bursts of
   *  changes as the user browses; only the settled value needs to travel. */
  debounceMs?: number;
}

export interface AppearanceSync {
  /** Reconcile with the server, then keep pushing changes. Safe to await. */
  start(): Promise<void>;
  /** Adopt a committed peer update without echoing it as another write. */
  refresh(): Promise<void>;
  /** Unsubscribe and discard queued writes before an authentication transition. */
  stop(): void;
  status(): SyncStatus;
  /** Server-clock ms of the last value we know the server has, or `null`. */
  lastSyncedAt(): number | null;
  /** The deployment default from the last successful load, or `null`. */
  deploymentDefault(): DeploymentAppearance | null;
  /** Send a pending push now and wait for it. */
  flush(): Promise<void>;
  /** Forget the account's stored appearance; local preferences are untouched. */
  reset(): Promise<void>;
  /** Observe status changes. Returns an unsubscribe. */
  subscribeStatus(fn: (status: SyncStatus) => void): () => void;
}

/** No session — preferences legitimately stay device-local. */
function isSignedOut(e: unknown): boolean {
  return e instanceof AppearanceSyncError && (e.status === 401 || e.status === 403);
}

export function createAppearanceSync(
  prefs: AppearancePrefsSeam,
  options: AppearanceSyncOptions = {},
): AppearanceSync {
  const api = options.api ?? createAppearancePrefsApi();
  const debounceMs = options.debounceMs ?? 600;

  const markKey = options.markKey ?? (() => MARK_KEY);
  const allowed = options.allowed ?? (() => true);
  let generation = 0;
  let active = false;
  let loaded = false;
  let status: SyncStatus = 'idle';
  let mark: SyncMark | null = readMark(markKey());
  let deployment: DeploymentAppearance | null = null;
  let unsubscribe: (() => void) | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let flight: Promise<void> | undefined;
  let queued = false;
  let queuedKeepalive = false;
  let exitWrite: PendingWrite | null = null;
  // Counts local edits so an edit made WHILE the initial GET is in flight is not
  // overwritten by the response it raced.
  let localEdits = 0;
  let applyingRemote = false;

  const statusListeners = new Set<(s: SyncStatus) => void>();

  function setStatus(next: SyncStatus): void {
    if (next === status) return;
    status = next;
    for (const fn of statusListeners) fn(next);
  }

  const serialize = (p: AppearancePrefs): string => JSON.stringify(p);

  /** Record what the server now holds, so we neither re-push it nor mistake it
   *  for an unsynced local edit at the next start. */
  function markSynced(p: AppearancePrefs, updatedAt: number | null): void {
    mark = { updatedAt, prefs: serialize(p) };
    writeMark(mark, markKey());
  }

  function rememberExitWrite(value: PendingWrite | null): void {
    exitWrite = value;
    writePending(markKey(), value);
  }

  function acknowledgeExitWrite(payload: string, updatedAt: number | null): void {
    if (!exitWrite) return;
    const stored = readPending(markKey());
    if (stored?.prefs !== exitWrite.prefs || stored.base !== exitWrite.base) {
      exitWrite = null;
      return;
    }
    // An older write can complete while a newer edit is waiting to leave the
    // page. Carry forward the acknowledged baseline and keep the newer edit.
    rememberExitWrite(exitWrite.prefs === payload ? null : { ...exitWrite, base: updatedAt });
  }

  async function saveCurrent(epoch: number, keepalive: boolean): Promise<void> {
    const current = prefs.appearancePrefs();
    const payload = serialize(current);
    // Already up there (including the value we just adopted FROM the server —
    // this is what stops an adopt from echoing straight back as a write).
    if (mark !== null && mark.prefs === payload) {
      acknowledgeExitWrite(payload, mark.updatedAt);
      setStatus('synced');
      return;
    }
    try {
      const updatedAt = await api.save(current, keepalive ? { keepalive: true } : undefined);
      if (epoch !== generation || !active || !allowed()) return;
      markSynced(current, updatedAt);
      acknowledgeExitWrite(payload, updatedAt);
      setStatus('synced');
    } catch (e) {
      if (epoch !== generation || !active || !allowed()) return;
      // The mark is deliberately NOT advanced: the next change retries, and the
      // user's on-screen preferences are never rolled back by a failed write.
      setStatus(isSignedOut(e) ? 'local-only' : 'error');
    }
  }

  function push(keepalive = false): Promise<void> {
    if (!active || !loaded || !allowed()) return Promise.resolve();
    if (flight) {
      queued = true;
      queuedKeepalive ||= keepalive;
      return flight;
    }
    const epoch = generation;
    // The PUT replaces the full preference blob. Send the latest edit only
    // after its predecessor finishes, so an older value cannot land last.
    const run = async (): Promise<void> => {
      let nextKeepalive = keepalive;
      try {
        do {
          queued = false;
          queuedKeepalive = false;
          await saveCurrent(epoch, nextKeepalive);
          nextKeepalive = queuedKeepalive;
        } while (epoch === generation && active && allowed() && queued);
      } finally {
        if (epoch === generation) flight = undefined;
      }
    };
    flight = run();
    return flight;
  }

  function schedulePush(): void {
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      void push();
    }, debounceMs);
  }

  // A pick made less than `debounceMs` before a reload or a closed tab would be
  // lost with the timer. When the page is hidden or left, send the pending
  // write at once with `keepalive`, so the browser completes it after the
  // page is gone. `sendBeacon` is not usable: it cannot carry the
  // storage-authority and CSRF headers, and it only POSTs.
  //
  // The browser may still drop that request (Chromium did in a live run: the
  // PUT left on every reload, the server got 4 of 6). So the write is also
  // kept in localStorage and sent by the next `start()`, unless the server has
  // taken a newer value since.
  function flushOnHide(): void {
    if (!active || !allowed() || (timer === undefined && !flight)) return;
    const waiting = timer !== undefined || queued;
    clearTimeout(timer);
    timer = undefined;
    rememberExitWrite({ prefs: serialize(prefs.appearancePrefs()), base: mark?.updatedAt ?? null });
    // An in-flight PUT may still land. Keep its replay record, without
    // issuing another request for the same value during page teardown.
    if (waiting) void push(true);
  }
  let stopHide: (() => void) | null = null;
  function listenForHide(on: boolean): void {
    if (on === (stopHide !== null)) return;
    if (on) stopHide = onPageHide(flushOnHide);
    else { stopHide?.(); stopHide = null; }
  }

  async function start(): Promise<void> {
    if (unsubscribe !== null || !allowed()) return; // idempotent
    active = true;
    listenForHide(true);
    loaded = false;
    const initial = prefs.appearancePrefs();
    const epoch = ++generation;
    mark = readMark(markKey());
    setStatus('loading');
    localEdits = 0;
    unsubscribe = prefs.subscribePrefs(() => {
      if(applyingRemote)return;
      localEdits += 1;
      schedulePush();
    });

    let stored: StoredAppearance;
    try {
      stored = await api.load();
      if (epoch !== generation || !active || !allowed()) return;
    } catch (e) {
      if (epoch !== generation || !active || !allowed()) return;
      setStatus(isSignedOut(e) ? 'local-only' : 'error');
      return;
    }
    loaded = true;
    deployment = stored.deploymentDefault;

    // Older account blobs have no font field. Adopt the admin default only if
    // the user has not changed the font while this request was in flight.
    const storedFont = (stored.appearance as Partial<AppearancePrefs> | null)?.font;
    if (storedFont === undefined && initial.font === 'default' && prefs.appearancePrefs().font === initial.font && deployment.font) {
      if (stored.appearance !== null) {
        stored = { ...stored, appearance: { ...stored.appearance as Partial<AppearancePrefs>, font: deployment.font } };
      } else {
        prefs.setAppearancePrefs({ font: deployment.font });
      }
    }

    // The same for the unread badge colour (t40).
    const storedBadge = (stored.appearance as Partial<AppearancePrefs> | null)?.badgeColor;
    if (storedBadge === undefined && initial.badgeColor === 'default' && prefs.appearancePrefs().badgeColor === initial.badgeColor && deployment.badgeColor && deployment.badgeColor !== 'default') {
      if (stored.appearance !== null) {
        stored = { ...stored, appearance: { ...stored.appearance as Partial<AppearancePrefs>, badgeColor: deployment.badgeColor } };
      } else {
        prefs.setAppearancePrefs({ badgeColor: deployment.badgeColor });
      }
    }

    // A write the previous page was sending as it went away: send it again,
    // unless the server has a newer value (that write landed, or another
    // device wrote since).
    const left = readPending(markKey());
    if (left !== null) {
      const serverNewer = stored.updatedAt !== null && (left.base === null ? stored.appearance !== null : stored.updatedAt > left.base);
      if (!serverNewer && localEdits === 0) {
        try {
          prefs.setAppearancePrefs(JSON.parse(left.prefs) as Partial<AppearancePrefs>);
          exitWrite = left;
          await push();
          return;
        } catch {
          /* unreadable: reconcile as usual */
        }
      }
      rememberExitWrite(null);
    }

    const local = prefs.appearancePrefs();
    const editedDuringLoad = localEdits > 0;
    const neverSynced = mark === null || options.serverWins === true;
    const localDiffersFromMark = mark !== null && mark.prefs !== serialize(local);
    const serverMovedSinceMark =
      mark !== null &&
      stored.updatedAt !== null &&
      (mark.updatedAt === null || stored.updatedAt > mark.updatedAt);

    const adopt =
      stored.appearance !== null &&
      !editedDuringLoad &&
      (neverSynced || !localDiffersFromMark || serverMovedSinceMark);

    if (editedDuringLoad && stored.appearance !== null) {
      const changed = Object.fromEntries(Object.entries(local).filter(([key, value]) => JSON.stringify(initial[key as keyof AppearancePrefs]) !== JSON.stringify(value)));
      prefs.setAppearancePrefs({...stored.appearance as Partial<AppearancePrefs>, ...changed});
      await push();
      return;
    }
    if (adopt) {
      // Re-validated by the slice, so a field the server holds but this build no
      // longer understands falls back rather than corrupting the set.
      prefs.setAppearancePrefs(stored.appearance as Partial<AppearancePrefs>);
      markSynced(prefs.appearancePrefs(), stored.updatedAt);
      setStatus('synced');
      return;
    }
    // Nothing stored, unsynced local edits the server has not superseded, or an
    // edit that raced the load: this device's set is the newer one.
    await push();
  }

  return {
    start,
    async refresh() {
      if(!active||!loaded||!allowed())return;
      const epoch=generation;
      await flight;
      if(timer!==undefined&&mark?.prefs===serialize(prefs.appearancePrefs())){clearTimeout(timer);timer=undefined;}
      if(epoch!==generation||!active||!allowed()||flight||timer!==undefined||mark?.prefs!==serialize(prefs.appearancePrefs()))return;
      const edits=localEdits;
      try {
        const stored=await api.load();
        if(epoch!==generation||!active||!allowed()||edits!==localEdits||timer!==undefined)return;
        deployment=stored.deploymentDefault;
        applyingRemote=true;
        try{
          const remote=parseAppearancePrefs(stored.appearance);
          if((stored.appearance as Partial<AppearancePrefs>|null)?.font===undefined&&deployment.font)remote.font=deployment.font;
          if(serialize(remote)!==serialize(prefs.appearancePrefs()))prefs.setAppearancePrefs(remote);
        }finally{applyingRemote=false;}
        markSynced(prefs.appearancePrefs(),stored.updatedAt);
        setStatus('synced');
      }catch(e){if(epoch===generation&&active)setStatus(isSignedOut(e)?'local-only':'error');}
    },
    stop() {
      generation += 1;
      active = false;
      loaded = false;
      flight = undefined;
      queued = false;
      queuedKeepalive = false;
      exitWrite = null;
      listenForHide(false);
      unsubscribe?.();
      unsubscribe = null;
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
        // The next request may carry a different cookie. Never flush here.
      }
      deployment = null;
      setStatus('idle');
    },
    status: () => status,
    lastSyncedAt: () => mark?.updatedAt ?? null,
    deploymentDefault: () => deployment,
    async flush() {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
        await push();
      } else {
        await flight;
      }
    },
    async reset() {
      if (!active || !allowed()) return;
      const epoch = generation;
      try {
        await api.reset();
        if (epoch !== generation || !active || !allowed()) return;
        clearSyncMark(markKey());
        mark = null;
        setStatus('synced');
      } catch (e) {
        if (epoch === generation && active && allowed()) setStatus(isSignedOut(e) ? 'local-only' : 'error');
      }
    },
    subscribeStatus(fn) {
      statusListeners.add(fn);
      return () => statusListeners.delete(fn);
    },
  };
}

// ── Process-wide singleton ───────────────────────────────────────────────────
//
// The sync belongs to the app, not to the Settings dialog: a second device
// should adopt the account's appearance at BOOT, not the first time someone
// opens Settings. `startAppearanceSync` is therefore idempotent and callable
// from wherever the app starts — the earliest caller wins and every later call
// (including Settings mounting) just returns the running instance.

let singleton: AppearanceSync | null = null;

/**
 * Start the app-wide appearance sync, or return the one already running.
 * Safe to call any number of times and from any number of places.
 */
export function startAppearanceSync(
  prefs: AppearancePrefsSeam,
  options: AppearanceSyncOptions = {},
): AppearanceSync {
  if (singleton === null) {
    singleton = createAppearanceSync(prefs, options);
    void singleton.start();
  }
  return singleton;
}

/** The running sync, or `null` when none has been started. */
export function appearanceSync(): AppearanceSync | null {
  return singleton;
}

/** Tear the singleton down (tests, and a full sign-out). */
export function stopAppearanceSync(): void {
  singleton?.stop();
  singleton = null;
}

/** Bind once at app creation; authentication requests suspend before cookie changes. */
let accountBindingDispose: (() => void) | undefined;
export function bindAppearanceToAccount(prefs: AppearancePrefsSeam): () => void {
  accountBindingDispose?.();
  stopAppearanceSync();
  const sync = createAppearanceSync(prefs, {
    markKey: () => preferenceAccount()?.storageAuthority?`${MARK_KEY}:v2:${encodeURIComponent(preferenceAccount()!.storageAuthority!)}`:'',
    // Syncing appearance to the account is a functional feature: it waits for the
    // visitor's cookie consent when the administrator has the consent control on.
    allowed: () => preferenceAccount() !== null && functionalAllowed(),
    serverWins: true,
  });
  singleton = sync;
  // Whether an account has been seen since this page loaded. Before the first
  // one, `null` only means the session has not been resolved yet: resetting
  // then painted every reload in the Dark defaults until the server answered
  // (t52), so the look this device last showed is kept until the account is known.
  let seen = false;
  const unsubscribe = observePreferenceAccount(account => {
    sync.stop();
    if (account === null && !seen) return;
    seen ||= account !== null;
    // A missing preference on another account must not inherit the old
    // account's look. An account this device has synced before starts from
    // what it last agreed with the server; the server still wins in `start()`.
    const key = account?.storageAuthority ? `${MARK_KEY}:v2:${encodeURIComponent(account.storageAuthority)}` : '';
    prefs.setAppearancePrefs(markedPrefs(key) ?? defaultAppearance());
    if (account) void sync.start();
  });
  const stopConsent = onConsentChange(() => {
    if (preferenceAccount() === null) return;
    if (functionalAllowed()) void sync.start(); else sync.stop();
  });
  accountBindingDispose = () => { unsubscribe(); stopConsent(); sync.stop(); if (singleton === sync) singleton = null; };
  return accountBindingDispose;
}
