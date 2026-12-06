// The settings model C, user side (t32-admin §2.4 + §2.8, worker f01).
//
// Server contract — `crates/mw-server/src/settings_routes.rs`, session-authed:
//
//   GET    /api/settings        → { settings: { <key>: SettingEntry } }
//   PUT    /api/settings/<key>  ← { value }  → SettingEntry
//                                 403 { code: "setting_locked", lockedBy } when an
//                                 administrator holds the key
//                                 422 { code, error, field } for a refused value
//   DELETE /api/settings/<key>              → SettingEntry (the user's value removed)
//
// An entry is the EFFECTIVE value: the administrator's global, domain, group or
// per-user value, or the user's own one when the policy lets the user override,
// or the built-in default. `locked` says the user cannot change it ("Set by your
// administrator"); `userValue` is the user's stored choice even while it does
// not apply.
//
// This module keeps one shared, reactive copy of the map (loaded once per
// sign-in, refreshed after every write), so every `useSetting` reads the same
// state. Signed out (401) is a normal state: the map is empty and every control
// falls back to its device-local behaviour.
//
// Two states of the map must not be confused (t120 §2.8.1):
//
//   * `settingsLoadStatus() === 'ready'` — a map is on screen. It may be a KEPT
//     copy (this page's memory, or the encrypted record of an earlier visit),
//     and a kept copy holds only the keys of `settingsStaleSafe.ts`: every other
//     key is absent, as it is while the map is loading.
//   * `settingsConfirmed()` — THIS activation's `/api/settings` answer for the
//     current account has been applied. Anything that writes, starts a request
//     on its own, or decides a policy or security behaviour waits for this one.

import { batch, createSignal } from 'solid-js';
import { markSettingsReady, markSettingsConfirmed } from '../perf/sidebarTiming.ts';
import {configureMailLeetspeak} from '../i18n/presentation.ts';
import {configureRegionalSettings} from '../i18n/regional.ts';
import { withBase } from './basePath.ts';
import { apiFetch } from './http.ts';
import { idempotentWrite } from './recovery.ts';
import { preferenceAccount, preferenceAccountIsCurrent, type PreferenceAccount } from './accountPreferenceLifecycle.ts';
import { onLinkedMailboxChange } from './linkedMailboxSession.ts';
import { createSwrCache, scopedKey, swrCachesEnabled } from './swrCache.ts';
import { staleSafeSettings } from './settingsStaleSafe.ts';

/** Where an effective value came from (`SettingSource::as_str` on the server). */
export type SettingSource =
  | 'default'
  | 'envFallback'
  | 'envPin'
  | 'global'
  | 'domain'
  | 'profile'
  | 'group'
  | 'admin_user'
  | 'user';

/** One key's effective value for the signed-in user. */
export interface SettingEntry {
  value: unknown;
  source: SettingSource;
  /** The user cannot change it. */
  locked: boolean;
  /** The scope whose lock decides the value, when a lock does. */
  lockedBy?: SettingSource;
  /** The user's own stored value, even when it does not apply. */
  userValue?: unknown;
  /** Inherited from this linked mailbox's verified primary account. */
  inherited?: boolean;
}

export type SettingsMap = Readonly<Record<string, SettingEntry>>;

export type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;

// t82: a setting write is a PUT of the whole value or a DELETE back to the
// default, both idempotent: retried on a transient failure (`recovery.ts`).
const defaultFetcher: Fetcher = (input, init) => apiFetch(input, { credentials: 'same-origin', ...init, ...idempotentWrite(init, ['PUT', 'DELETE']) });

/**
 * A refused settings request. `code` is the server's machine code
 * (`setting_locked`, `invalidValue`, `unknownSetting`, …) and `field` the JSON
 * pointer of a refused value; the UI maps both to localised text and never
 * shows the server's English.
 */
export class SettingsApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly field: string | null;
  constructor(status: number, code: string, field: string | null) {
    super(`settings request failed: ${status} ${code}`);
    this.name = 'SettingsApiError';
    this.status = status;
    this.code = code;
    this.field = field;
  }
}

const SOURCES: readonly SettingSource[] = [
  'default',
  'envFallback',
  'envPin',
  'global',
  'domain',
  'profile',
  'group',
  'admin_user',
  'user',
];

function isSource(v: unknown): v is SettingSource {
  return typeof v === 'string' && (SOURCES as readonly string[]).includes(v);
}

/** Validate one wire entry; a malformed one is dropped, never trusted. */
export function parseEntry(raw: unknown): SettingEntry | null {
  if (raw === null || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!('value' in r) || !isSource(r['source']) || typeof r['locked'] !== 'boolean') return null;
  const entry: SettingEntry = { value: r['value'], source: r['source'], locked: r['locked'] };
  if (isSource(r['lockedBy'])) entry.lockedBy = r['lockedBy'];
  if ('userValue' in r) entry.userValue = r['userValue'];
  if(r['inherited']===true)entry.inherited=true;
  return entry;
}

async function failure(res: Response): Promise<SettingsApiError> {
  let code = `http${res.status}`;
  let field: string | null = null;
  try {
    const body = (await res.json()) as { code?: unknown; field?: unknown };
    if (typeof body.code === 'string' && body.code !== '') code = body.code;
    if (typeof body.field === 'string') field = body.field;
  } catch {
    /* not JSON: keep the status code */
  }
  return new SettingsApiError(res.status, code, field);
}

const url = (key?: string): string =>
  withBase(key === undefined ? '/api/settings' : `/api/settings/${encodeURIComponent(key)}`);

function mutationHeaders(): Record<string, string> {
  const authority = preferenceAccount()?.storageAuthority;
  return authority ? {'x-mailwoman-storage-authority': authority} : {};
}

/** `GET /api/settings`. */
export async function fetchSettings(fetcher: Fetcher = defaultFetcher): Promise<SettingsMap> {
  const res = await fetcher(url());
  if (!res.ok) throw await failure(res);
  const body = (await res.json()) as { settings?: unknown };
  const out: Record<string, SettingEntry> = {};
  if (body.settings !== null && typeof body.settings === 'object') {
    for (const [key, raw] of Object.entries(body.settings as Record<string, unknown>)) {
      const entry = parseEntry(raw);
      if (entry !== null) out[key] = entry;
    }
  }
  return out;
}

async function entryOrThrow(res: Response): Promise<SettingEntry> {
  if (!res.ok) throw await failure(res);
  const entry = parseEntry(await res.json());
  if (entry === null) throw new SettingsApiError(res.status, 'invalidResponse', null);
  return entry;
}

/** `PUT /api/settings/<key>`. */
export async function putSetting(
  key: string,
  value: unknown,
  fetcher: Fetcher = defaultFetcher,
): Promise<SettingEntry> {
  return entryOrThrow(
    await fetcher(url(key), {
      method: 'PUT',
      headers: { ...mutationHeaders(), 'content-type': 'application/json' },
      body: JSON.stringify({ value }),
    }),
  );
}

/** `DELETE /api/settings/<key>`: back to what the administrator or the default says. */
export async function deleteSetting(key: string, fetcher: Fetcher = defaultFetcher): Promise<SettingEntry> {
  return entryOrThrow(await fetcher(url(key), { method: 'DELETE', headers: mutationHeaders() }));
}

// ── shared state ─────────────────────────────────────────────────────────────

const [settingsMap, setSettingsMap] = createSignal<SettingsMap>({});
configureMailLeetspeak(()=>settingsMap()['appearance.leetspeak']?.value===true);
configureRegionalSettings(()=>settingsMap());
const [settingsStatus, setSettingsStatus] = createSignal<'idle' | 'loading' | 'ready' | 'signed-out' | 'error'>(
  'idle',
);
const [settingsAnswered, setSettingsAnswered] = createSignal(false);

/** What the last `/api/settings` request of the current activation came to. */
export interface SettingsOutcome {
  /** The account the request ran for (null when signed out). */
  owner: PreferenceAccount | null;
  /** `confirmed`: an answer (or a write's answer) was applied. `denied`: 401 or 403. `failed`: anything else. */
  kind: 'confirmed' | 'denied' | 'failed';
}
const outcomeListeners = new Set<(outcome: SettingsOutcome) => void>();
/** Hear every applied answer and every failed request (not reactive; called after the map changed). */
export function observeSettingsOutcome(listener: (outcome: SettingsOutcome) => void): () => void {
  outcomeListeners.add(listener);
  return () => { outcomeListeners.delete(listener); };
}
function announce(kind: SettingsOutcome['kind']): void {
  const outcome = { owner: preferenceAccount(), kind };
  for (const listener of [...outcomeListeners]) {
    try { listener(outcome); } catch { /* a listener's failure stays its own */ }
  }
}

let inflight: Promise<void> | null = null;
let activeFetcher: Fetcher = defaultFetcher;

// t99: the last map each account loaded in this page. Switching to a linked
// mailbox and back used to empty the map and wait for `/api/settings` again
// (~0.6 s for a linked mailbox); now the account's last map shows at once and
// the request refreshes it in place. Keyed by the account and its storage
// authority, so one mailbox's settings never show for another; dropped at
// sign-in and sign-out. Memory only.
const snapshots = createSwrCache<SettingsMap>({ freshMs: 0, maxAgeMs: 30 * 60_000 });
function snapshotKey(account: PreferenceAccount | null): string | null {
  return account ? scopedKey('settings', account.id, account.storageAuthority) : null;
}
function keepSnapshot(map: SettingsMap): void {
  const key = swrCachesEnabled() ? snapshotKey(preferenceAccount()) : null;
  if (key !== null) snapshots.set(key, map);
}
onLinkedMailboxChange((change) => {
  // Sign-in, sign-out (the sign-in context reinstalled): nothing carries over.
  if (change.context === null && change.previous === null) snapshots.clear();
});
/** Forget every kept map (tests). */
export function clearSettingsSnapshots(): void {
  snapshots.clear();
}
let generation = 0;
let loadSequence = 0;
const mutations = new Map<string, Promise<SettingEntry>>();
const revisions = new Map<string, number>();

/** The shared map (reactive). Empty until `loadSettings` settles. */
export function settings(): SettingsMap {
  return settingsMap();
}

/**
 * Where the shared map stands (reactive). `'ready'` says a map is shown; it may
 * be a kept copy limited to the stale-safe keys. Use `settingsConfirmed()` for
 * anything but display.
 */
export function settingsLoadStatus(): 'idle' | 'loading' | 'ready' | 'signed-out' | 'error' {
  return settingsStatus();
}

/**
 * Whether this activation's `/api/settings` answer for the current account has
 * been applied (reactive). False while a kept copy is shown, after a failed
 * first request, and after every account change until the new answer arrives.
 */
export function settingsConfirmed(): boolean {
  return settingsAnswered();
}

/**
 * Show a kept copy read from the encrypted record of an earlier visit, until
 * this activation's answer replaces it. Only for the verified current account,
 * only while the request is still out, and only the stale-safe keys. Returns
 * whether the copy was shown.
 */
export function showKeptSettings(owner: PreferenceAccount, map: unknown): boolean {
  if (!preferenceAccountIsCurrent(owner) || settingsStatus() !== 'loading' || settingsAnswered()) return false;
  if (map === null || typeof map !== 'object' || Array.isArray(map)) return false;
  const parsed: Record<string, SettingEntry> = {};
  for (const [key, raw] of Object.entries(map as Record<string, unknown>)) {
    const entry = parseEntry(raw);
    if (entry !== null) parsed[key] = entry;
  }
  batch(() => {
    setSettingsMap(staleSafeSettings(parsed));
    setSettingsStatus('ready');
  });
  markSettingsReady('kept-disk');
  return true;
}

/**
 * Load the shared map once (later calls reuse the first request until
 * `refresh` is set). A 401 leaves it empty with status `signed-out`.
 */
export function loadSettings(opts: { refresh?: boolean; fetcher?: Fetcher } = {}): Promise<void> {
  if (opts.fetcher !== undefined) activeFetcher = opts.fetcher;
  if (inflight !== null && opts.refresh !== true) return inflight;
  if (settingsStatus() === 'ready' && opts.refresh !== true) return Promise.resolve();
  const current = generation;
  const sequence = ++loadSequence;
  const loadedRevisions = new Map(revisions);
  const pendingKeys = new Set(mutations.keys());
  const kept = swrCachesEnabled() && settingsStatus() !== 'ready' ? (() => {
    const key = snapshotKey(preferenceAccount());
    return key === null ? undefined : snapshots.peek(key);
  })() : undefined;
  if (kept !== undefined) {
    // Shown now, limited to the stale-safe keys; the request below replaces it
    // in place and only its answer makes the map confirmed.
    batch(() => {
      setSettingsMap(staleSafeSettings(kept));
      setSettingsStatus('ready');
    });
    markSettingsReady('kept-ram');
  } else if (settingsStatus() !== 'ready') setSettingsStatus('loading');
  const run = fetchSettings(activeFetcher)
    .then((map) => {
      if (current !== generation || sequence !== loadSequence) return;
      const merged = { ...map };
      for (const [key, revision] of revisions) {
        if (pendingKeys.has(key) || loadedRevisions.get(key) !== revision || mutations.has(key)) {
          const entry = settingsMap()[key];
          if (entry) merged[key] = entry;
          else delete merged[key];
        }
      }
      // A reconnect/focus catch-up should not restart dependent work when the
      // effective document is identical (for example, an appearance-only event).
      batch(() => {
        if(JSON.stringify(merged)!==JSON.stringify(settingsMap()))setSettingsMap(merged);
        keepSnapshot(merged);
        setSettingsStatus('ready');
        setSettingsAnswered(true);
      });
      markSettingsConfirmed();
      announce('confirmed');
    })
    .catch((e: unknown) => {
      if (current !== generation || sequence !== loadSequence) return;
      const status = e instanceof SettingsApiError ? e.status : 0;
      const denied = status === 401 || status === 403;
      batch(() => {
        // A refusal ends any kept copy: the account may no longer read these.
        if (status === 401 || (denied && !settingsAnswered())) setSettingsMap({});
        if (denied) {
          const key = snapshotKey(preferenceAccount());
          if (key !== null) snapshots.invalidate(key);
          setSettingsAnswered(false);
        }
        setSettingsStatus(status === 401 ? 'signed-out' : 'error');
      });
      announce(denied ? 'denied' : 'failed');
    })
    .finally(() => {
      if (inflight === run) inflight = null;
    });
  inflight = run;
  return run;
}

/** A pushed invalidation must not lose a peer change behind our pending PUT. */
export async function refreshSettings():Promise<void> {
  const current=generation;
  await Promise.allSettled([...mutations.values()]);
  if(current===generation)await loadSettings({refresh:true});
}

/** Replace one key's entry in the shared map. */
function store(key: string, entry: SettingEntry): void {
  const next = { ...settingsMap(), [key]: entry };
  setSettingsMap(next);
  // Before the answer the map on screen is a filtered kept copy; it must not
  // replace the account's full kept map.
  if (!settingsAnswered()) return;
  keepSnapshot(next);
  announce('confirmed');
}

/**
 * Write the user's value for `key` and update the shared map. A 403
 * `setting_locked` refreshes the map (the administrator changed something since
 * it loaded) before rethrowing.
 */
function mutateSetting(key: string, operation: (fetcher: Fetcher) => Promise<SettingEntry>): Promise<SettingEntry> {
  const current = generation;
  const owner = preferenceAccount();
  const currentOwner = (): boolean => current === generation && (owner ? preferenceAccountIsCurrent(owner) : preferenceAccount() === null);
  const fetcher = activeFetcher;
  const revision = (revisions.get(key) ?? 0) + 1;
  revisions.set(key, revision);
  const previous = mutations.get(key);
  const execute = async (): Promise<SettingEntry> => {
    // A queued request must never run with another account's session cookie.
    if (!currentOwner()) throw new SettingsApiError(401, 'account_changed', null);
    try {
      const entry = await operation(fetcher);
      if (currentOwner() && revisions.get(key) === revision) store(key, entry);
      return entry;
    } catch (e) {
      if (currentOwner() && revisions.get(key) === revision && e instanceof SettingsApiError && e.code === 'setting_locked') {
        mutations.delete(key);
        void loadSettings({ refresh: true });
      }
      throw e;
    }
  };
  // Preserve user intent on the server too: same-key writes/resets run in order.
  const run = (previous ? previous.catch(() => undefined).then(execute) : execute()).finally(() => {
    if (mutations.get(key) === run) mutations.delete(key);
  });
  mutations.set(key, run);
  return run;
}

export function writeSetting(key: string, value: unknown): Promise<SettingEntry> {
  return mutateSetting(key, fetcher => putSetting(key, value, fetcher));
}

/** Remove the user's value for `key` and update the shared map. */
export function resetSetting(key: string): Promise<SettingEntry> {
  return mutateSetting(key, fetcher => deleteSetting(key, fetcher));
}

/** Forget the shared map (sign-out, tests). */
export function clearSettings(): void {
  generation++;
  mutations.clear();
  revisions.clear();
  inflight = null;
  activeFetcher = defaultFetcher;
  batch(() => {
    setSettingsMap({});
    setSettingsStatus('idle');
    setSettingsAnswered(false);
  });
}
