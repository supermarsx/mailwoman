import { activateAccountPreferences } from './accountPreferenceLifecycle.ts';
beforeEach(() => activateAccountPreferences('one', 'msa1_test_authority_one'));
// Per-user appearance sync (t19 e13, SPEC §17.3).
//
// Driven through the REAL theme slice rather than a stand-in seam: the thing
// worth proving is that a server payload survives the slice's re-validation and
// lands on `:root`, which a fake `appearancePrefs()` would not exercise.
//
// The conflict rules in `api/prefs.ts` are the reason this file is long — each
// branch of the reconcile is a case where a user could lose a setting, so each
// one is pinned by name.

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  AppearanceSyncError,
  clearSyncMark,
  createAppearancePrefsApi,
  createAppearanceSync,
  startAppearanceSync,
  stopAppearanceSync,
  type AppearancePrefsApi,
  type StoredAppearance,
} from './prefs.ts';
import { createThemeSlice, type ThemeSlice } from '../state/slices/theme.ts';
import type { SliceContext } from '../state/slices/context.ts';
import type { AppearancePrefs } from '../theme/appearance.ts';

const ctx = { client: {}, showToast: vi.fn() } as unknown as SliceContext;

function slice(): ThemeSlice {
  return createThemeSlice(ctx);
}

const DEPLOYMENT = { theme: 'grove-light', brandName: 'Mailwoman', accent: null };

it('adopts live peer appearance changes without writing them back',async()=>{
  const app=slice(),fixture=fakeApi({appearance:{theme:'grove-light',chosen:true},updatedAt:1000,deploymentDefault:DEPLOYMENT});
  const sync=createAppearanceSync(app,{api:fixture.api});
  try{
    await sync.start();
    vi.spyOn(fixture.api,'load').mockResolvedValue({appearance:{theme:'dark',chosen:true,density:'compact'},updatedAt:2000,deploymentDefault:DEPLOYMENT});
    await sync.refresh();
    expect(app.appearancePrefs().density).toBe('compact');expect(app.appearancePrefs().theme).toBe('dark');expect(document.documentElement.dataset['theme']).toBe('dark');expect(sync.lastSyncedAt()).toBe(2000);
    await sync.flush();expect(fixture.saved).toHaveLength(0);
  }finally{sync.stop();}
});

it('does not overwrite an appearance edit made during a live refresh',async()=>{
  const app=slice(),fixture=fakeApi({appearance:{theme:'grove-light',chosen:true},updatedAt:1000,deploymentDefault:DEPLOYMENT});
  const sync=createAppearanceSync(app,{api:fixture.api});
  try{
    await sync.start();let finish!:(value:StoredAppearance)=>void;
    vi.spyOn(fixture.api,'load').mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));
    const refresh=sync.refresh();await Promise.resolve();
    app.setAppearancePrefs({density:'relaxed'});
    finish({appearance:{density:'compact'},updatedAt:2000,deploymentDefault:DEPLOYMENT});await refresh;
    expect(app.appearancePrefs().density).toBe('relaxed');
  }finally{sync.stop();}
});

/** A recording stand-in for the three HTTP calls. */
function fakeApi(initial: StoredAppearance | Error): {
  api: AppearancePrefsApi;
  saved: AppearancePrefs[];
  resets: number;
  failSave: (e: Error | null) => void;
} {
  const saved: AppearancePrefs[] = [];
  let saveError: Error | null = null;
  const state = { resets: 0 };
  const api: AppearancePrefsApi = {
    load: async () => {
      if (initial instanceof Error) throw initial;
      return initial;
    },
    save: async (prefs) => {
      if (saveError !== null) throw saveError;
      saved.push(prefs);
      return 5_000;
    },
    reset: async () => {
      state.resets += 1;
    },
  };
  return {
    api,
    saved,
    get resets() {
      return state.resets;
    },
    failSave: (e) => {
      saveError = e;
    },
  };
}

const stored = (appearance: unknown, updatedAt: number | null): StoredAppearance => ({
  appearance,
  updatedAt,
  deploymentDefault: DEPLOYMENT,
});

/** Seed the mark as if this device had already synced `prefs` at `updatedAt`. */
function seedMark(prefs: AppearancePrefs, updatedAt: number): void {
  localStorage.setItem('mw.theme.sync', JSON.stringify({ updatedAt, prefs: JSON.stringify(prefs) }));
}

describe('appearance prefs API', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('GETs the account endpoint and narrows the response', async () => {
    // The parameters are declared even where they are unused: `vi.fn` infers the
    // recorded call tuple from the implementation's signature, so a zero-arg
    // implementation records `[]` and every `mock.calls` index below stops
    // type-checking.
    const fetcher = vi.fn(
      async (_url: string, _init?: RequestInit) =>
        new Response(
          JSON.stringify({
            appearance: { mode: 'fixed', theme: 'ocean-dark' },
            updatedAt: 42,
            deploymentDefault: { theme: 'grove-light', brandName: 'Acme', accent: '#123456' },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
    );
    const got = await createAppearancePrefsApi(fetcher).load();

    expect(fetcher).toHaveBeenCalledWith('/api/account/appearance', {headers:{'x-mailwoman-storage-authority':'msa1_test_authority_one'}});
    expect(got.appearance).toEqual({ mode: 'fixed', theme: 'ocean-dark' });
    expect(got.updatedAt).toBe(42);
    expect(got.deploymentDefault.brandName).toBe('Acme');
    expect(got.deploymentDefault.accent).toBe('#123456');
  });

  it('PUTs the whole preference object and DELETEs on reset', async () => {
    const fetcher = vi.fn(
      async (_url: string, _init?: RequestInit) =>
        new Response(JSON.stringify({ ok: true, updatedAt: 9 }), { status: 200 }),
    );
    const api = createAppearancePrefsApi(fetcher);
    const s = slice();

    expect(await api.save(s.appearancePrefs())).toBe(9);
    const put = fetcher.mock.calls[0]?.[1];
    expect(put?.method).toBe('PUT');
    expect(JSON.parse(String(put?.body))).toEqual({ appearance: s.appearancePrefs() });

    await api.reset();
    expect(fetcher.mock.calls[1]?.[1]?.method).toBe('DELETE');
  });

  it('treats a non-object appearance as nothing stored', async () => {
    // A scalar or array could never round-trip into a preference set; reading it
    // as "absent" keeps a junk value from reaching the slice at all.
    for (const junk of ['nope', 7, [], null]) {
      const fetcher = async (): Promise<Response> =>
        new Response(JSON.stringify({ appearance: junk, deploymentDefault: DEPLOYMENT }), {
          status: 200,
        });
      expect((await createAppearancePrefsApi(fetcher).load()).appearance).toBeNull();
    }
  });

  it('raises AppearanceSyncError carrying the status', async () => {
    const fetcher = async (): Promise<Response> =>
      new Response(JSON.stringify({ error: 'nope' }), { status: 401 });
    await expect(createAppearancePrefsApi(fetcher).load()).rejects.toMatchObject({
      name: 'AppearanceSyncError',
      status: 401,
      message: 'nope',
    });
  });
});

describe('administrator font defaults', () => {
  beforeEach(() => localStorage.clear());

  it.each([null, { theme: 'light', chosen: true }])('hydrates accounts with no stored font (%j)', async appearance => {
    const app = slice();
    const fixture = fakeApi({ ...stored(appearance, null), deploymentDefault: { ...DEPLOYMENT, font: 'inter' } });
    const sync = createAppearanceSync(app, { api: fixture.api });
    await sync.start();
    expect(app.uiFont()).toBe('inter');
    sync.stop();
  });

  it('preserves the account font on another device', async () => {
    const app = slice();
    const fixture = fakeApi({ ...stored({ font: 'mono' }, 100), deploymentDefault: { ...DEPLOYMENT, font: 'inter' } });
    const sync = createAppearanceSync(app, { api: fixture.api });
    await sync.start();
    expect(app.uiFont()).toBe('mono');
    sync.stop();
  });
});

describe('appearance sync — the reconcile at start', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });
  afterEach(() => {
    stopAppearanceSync();
    vi.useRealTimers();
  });

  it('seeds the server when the account has nothing stored', async () => {
    const s = slice();
    s.setTheme('plum-dark');
    const f = fakeApi(stored(null, null));

    const sync = createAppearanceSync(s, { api: f.api, debounceMs: 0 });
    await sync.start();

    expect(f.saved).toHaveLength(1);
    expect(f.saved[0]?.theme).toBe('plum-dark');
    expect(sync.status()).toBe('synced');
  });

  it('adopts the account value on a device that has never synced', async () => {
    const s = slice();
    expect(s.theme()).not.toBe('ocean-dark');
    const f = fakeApi(stored({ mode: 'fixed', theme: 'ocean-dark', density: 'compact' }, 100));

    await createAppearanceSync(s, { api: f.api, debounceMs: 0 }).start();

    expect(s.theme()).toBe('ocean-dark');
    expect(s.density()).toBe('compact');
    // …and it reaches the DOM, not just the signals.
    expect(document.documentElement.getAttribute('data-theme')).toBe('ocean-dark');
  });

  it('adopting does not echo straight back as a write', async () => {
    const s = slice();
    const f = fakeApi(stored({ mode: 'fixed', theme: 'slate-dark' }, 100));

    await createAppearanceSync(s, { api: f.api, debounceMs: 0 }).start();

    // The adopt goes through `setAppearancePrefs`, which fires `subscribePrefs`.
    // Without the mark comparison that would immediately PUT the value we were
    // just handed — a write amplification loop across every device.
    expect(f.saved).toHaveLength(0);
  });

  it('keeps an offline edit the server has not superseded', async () => {
    const s = slice();
    const synced = s.appearancePrefs();
    seedMark(synced, 100);
    // The user changed the theme while this device could not reach the server.
    s.setTheme('grove-dark');

    // The server still holds what it held at the mark.
    const f = fakeApi(stored({ ...synced }, 100));
    const sync = createAppearanceSync(s, { api: f.api, debounceMs: 0 });
    await sync.start();

    // The local edit is pushed, NOT overwritten by the stale server value.
    expect(s.theme()).toBe('grove-dark');
    expect(f.saved).toHaveLength(1);
    expect(f.saved[0]?.theme).toBe('grove-dark');
  });

  it('takes the other device value when the server moved after this mark', async () => {
    const s = slice();
    const synced = s.appearancePrefs();
    seedMark(synced, 100);
    s.setTheme('grove-dark');

    // Another device wrote AFTER our mark: last write wins, and it is not ours.
    const f = fakeApi(stored({ mode: 'fixed', theme: 'amoled' }, 250));
    await createAppearanceSync(s, { api: f.api, debounceMs: 0 }).start();

    expect(s.theme()).toBe('amoled');
    expect(f.saved).toHaveLength(0);
  });

  it('does not overwrite an edit made while the load was in flight', async () => {
    const s = slice();
    let release!: () => void;
    const gate = new Promise<void>((r) => {
      release = r;
    });
    const saved: AppearancePrefs[] = [];
    const api: AppearancePrefsApi = {
      load: async () => {
        await gate;
        return stored({ mode: 'fixed', theme: 'ocean-light' }, 100);
      },
      save: async (p) => {
        saved.push(p);
        return 1;
      },
      reset: async () => undefined,
    };

    const pending = createAppearanceSync(s, { api, debounceMs: 0 }).start();
    s.setTheme('plum-dark'); // the user picks a theme mid-request
    release();
    await pending;

    // The response lost the race it started, so the user's pick stands.
    expect(s.theme()).toBe('plum-dark');
    expect(saved.at(-1)?.theme).toBe('plum-dark');
  });
});

describe('appearance sync — pushing changes', () => {
  beforeEach(() => {
    localStorage.clear();
  });
  afterEach(() => {
    stopAppearanceSync();
    vi.useRealTimers();
  });

  it('coalesces a burst of gallery clicks into one write', async () => {
    vi.useFakeTimers();
    const s = slice();
    const f = fakeApi(stored(null, null));
    const sync = createAppearanceSync(s, { api: f.api, debounceMs: 600 });
    await sync.start();
    f.saved.length = 0;

    s.setTheme('slate-light');
    s.setTheme('ocean-light');
    s.setTheme('plum-light');
    expect(f.saved).toHaveLength(0);

    vi.advanceTimersByTime(600);
    await vi.runAllTimersAsync();

    expect(f.saved).toHaveLength(1);
    expect(f.saved[0]?.theme).toBe('plum-light');
  });

  it('flush() sends a pending change immediately', async () => {
    const s = slice();
    const f = fakeApi(stored(null, null));
    const sync = createAppearanceSync(s, { api: f.api, debounceMs: 10_000 });
    await sync.start();
    f.saved.length = 0;

    s.setDensity('relaxed');
    await sync.flush();

    expect(f.saved).toHaveLength(1);
    expect(f.saved[0]?.density).toBe('relaxed');
  });

  it('finishes the first PUT before sending the latest debounced value', async () => {
    vi.useFakeTimers();
    const s = slice();
    const initial = s.appearancePrefs();
    let server = initial;
    let release!: () => void;
    const first = new Promise<void>(resolve => { release = resolve; });
    const save = vi.fn(async (prefs: AppearancePrefs) => {
      if (prefs.theme === 'ocean-dark') await first;
      server = prefs;
      return prefs.theme === 'ocean-dark' ? 101 : 102;
    });
    const sync = createAppearanceSync(s, { api: { load: async () => stored(initial, 100), save, reset: async () => undefined }, debounceMs: 600 });
    try {
      await sync.start();
      s.setTheme('ocean-dark');
      await vi.advanceTimersByTimeAsync(600);
      s.setTheme('plum-dark');
      await vi.advanceTimersByTimeAsync(600);
      expect(save.mock.calls.map(([prefs]) => prefs.theme)).toEqual(['ocean-dark']);
      release();
      await sync.flush();
      expect(save.mock.calls.map(([prefs]) => prefs.theme)).toEqual(['ocean-dark', 'plum-dark']);
      expect(server.theme).toBe('plum-dark');
    } finally { sync.stop(); }
  });

  it('stop() discards queued writes before authentication can change', async () => {
    const s = slice();
    const f = fakeApi(stored(null, null));
    const sync = createAppearanceSync(s, { api: f.api, debounceMs: 10_000 });
    await sync.start();
    f.saved.length = 0;

    s.setAccentId('green');
    sync.stop();
    await sync.flush();

    expect(f.saved.some(value => value.accentId === 'green')).toBe(false);
  });

  it('a signed-out session is local-only, not an error, and changes nothing', async () => {
    const s = slice();
    s.setTheme('grove-dark');
    const f = fakeApi(new AppearanceSyncError(401, 'unauthorized'));

    const sync = createAppearanceSync(s, { api: f.api, debounceMs: 0 });
    await sync.start();

    expect(sync.status()).toBe('local-only');
    // The app stays fully usable on device-local preferences.
    expect(s.theme()).toBe('grove-dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('grove-dark');
  });

  it('a failed push leaves local prefs alone and retries on the next change', async () => {
    const s = slice();
    const f = fakeApi(stored(null, null));
    f.failSave(new Error('network down'));

    const sync = createAppearanceSync(s, { api: f.api, debounceMs: 0 });
    await sync.start();
    expect(sync.status()).toBe('error');
    expect(f.saved).toHaveLength(0);

    // The mark was NOT advanced past the failure, so the next change carries the
    // whole current set up rather than assuming the earlier one landed.
    f.failSave(null);
    s.setTheme('slate-dark');
    await sync.flush();

    expect(f.saved).toHaveLength(1);
    expect(f.saved[0]?.theme).toBe('slate-dark');
    expect(sync.status()).toBe('synced');
  });

  it('reset() clears the account value and the local mark, not the current look', async () => {
    const s = slice();
    s.setTheme('ocean-dark');
    const f = fakeApi(stored(null, null));
    const sync = createAppearanceSync(s, { api: f.api, debounceMs: 0 });
    await sync.start();

    await sync.reset();

    expect(f.resets).toBe(1);
    expect(localStorage.getItem('mw.theme.sync')).toBeNull();
    // "Forget it server-side" is not "change what I am looking at".
    expect(s.theme()).toBe('ocean-dark');
  });

  it('exposes the deployment default from the load', async () => {
    const s = slice();
    const sync = createAppearanceSync(s, { api: fakeApi(stored(null, null)).api, debounceMs: 0 });
    expect(sync.deploymentDefault()).toBeNull();
    await sync.start();
    expect(sync.deploymentDefault()?.theme).toBe('grove-light');
  });
});

describe('the app-wide singleton', () => {
  beforeEach(() => {
    localStorage.clear();
    stopAppearanceSync();
  });
  afterEach(() => stopAppearanceSync());

  it('starts once however many callers ask for it', async () => {
    const s = slice();
    let loads = 0;
    const api: AppearancePrefsApi = {
      load: async () => {
        loads += 1;
        return stored(null, null);
      },
      save: async () => 1,
      reset: async () => undefined,
    };

    const a = startAppearanceSync(s, { api, debounceMs: 0 });
    const b = startAppearanceSync(s, { api, debounceMs: 0 });
    await a.flush();

    // Settings mounting must not restart a sync the app already booted.
    expect(b).toBe(a);
    expect(loads).toBe(1);
  });

  it('clearSyncMark makes the next start reconcile as a fresh device', async () => {
    const s = slice();
    seedMark(s.appearancePrefs(), 100);
    clearSyncMark();
    expect(localStorage.getItem('mw.theme.sync')).toBeNull();

    const f = fakeApi(stored({ mode: 'fixed', theme: 'hc-dark' }, 50));
    await createAppearanceSync(s, { api: f.api, debounceMs: 0 }).start();

    // No mark ⇒ adopt, even though the server value predates the old mark.
    expect(s.theme()).toBe('hc-dark');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// The e2e isolation leak this models (t24-e13).
//
// Appearance syncs PER ACCOUNT, and every engine-mode Playwright spec signs in as
// the same account — so the account's stored appearance is shared mutable state
// between tests, and a fresh browser context does not clear it because the state
// is on the server.
//
// That is how `theming.spec.ts:55` and `:158` failed: they expected `amoled` /
// `ocean-light` after a reload and got `grove-dark` with `data-density=compact` —
// exactly what the first test in that file leaves on the account.
//
// The product is behaving correctly at every step; the tests were sharing state.
// These pin the leak and the fix at the level of the real sync module, since the
// e2e-level proof needs the engine stack.
describe('cross-test appearance leak on a shared account (t24-e13)', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });
  afterEach(() => {
    stopAppearanceSync();
    vi.useRealTimers();
  });

  /** A fresh browser context: new localStorage, so no sync mark. */
  function freshContext(): void {
    localStorage.clear();
  }

  it('RED: a later test adopts the earlier test’s theme after a reload', async () => {
    // Test A (theming.spec.ts:21) picked grove-dark; its PUT reached the account.
    const accountHolds = stored({ mode: 'fixed', theme: 'grove-dark', density: 'compact' }, 100);

    // Test B starts in a fresh context and picks amoled…
    freshContext();
    const b = slice();
    b.setTheme('amoled');
    expect(b.theme()).toBe('amoled');

    // …then reloads promptly. The 600 ms debounce means B's own PUT never got
    // away, so on the next boot this device still has no mark.
    localStorage.removeItem('mw.theme.sync');
    const afterReload = slice();
    await createAppearanceSync(afterReload, { api: fakeApi(accountHolds).api, debounceMs: 0 }).start();

    // The account's leftover wins — this is the failure, reproduced.
    expect(afterReload.theme()).toBe('grove-dark');
    expect(afterReload.density()).toBe('compact');
  });

  it('GREEN: resetting the account first lets the test’s own pick survive', async () => {
    // What `resetAccountAppearance()` produces: the account has nothing stored.
    const accountCleared = stored(null, null);

    freshContext();
    const b = slice();
    b.setTheme('amoled');

    localStorage.removeItem('mw.theme.sync');
    const afterReload = slice();
    afterReload.setTheme('amoled'); // the reload re-reads mw.theme.prefs
    const f = fakeApi(accountCleared);
    await createAppearanceSync(afterReload, { api: f.api, debounceMs: 0 }).start();

    // "server has nothing → push this device's set": the pick stands, and is
    // seeded to the account rather than overwritten by it.
    expect(afterReload.theme()).toBe('amoled');
    expect(f.saved.at(-1)?.theme).toBe('amoled');
  });
});
describe('authenticated appearance generation boundaries', () => {
 beforeEach(()=>localStorage.clear());
 it('adopts saved account state after local defaults were reset despite an existing sync mark', async()=>{
  const s=slice();s.setTheme('amoled');const account=s.appearancePrefs();seedMark(account,100);s.setTheme('grove-light');
  const api=fakeApi(stored(account,100));const sync=createAppearanceSync(s,{api:api.api,serverWins:true});await sync.start();expect(s.theme()).toBe('amoled');expect(api.saved).toHaveLength(0);sync.stop();
 });
 it('ignores a delayed load after suspension and never seeds it back',async()=>{
  const s=slice();let resolve!:(value:StoredAppearance)=>void;const save=vi.fn(async()=>1);const sync=createAppearanceSync(s,{api:{load:()=>new Promise(r=>{resolve=r;}),save,reset:async()=>{}}});
  const pending=sync.start();sync.stop();s.setTheme('grove-light');resolve(stored({mode:'fixed',theme:'amoled'},1));await pending;expect(s.theme()).toBe('grove-light');expect(save).not.toHaveBeenCalled();
 });
});

describe('a pick made just before the page goes away (t39 C7)', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
  });

  function recordingApi(): { api: AppearancePrefsApi; calls: { prefs: AppearancePrefs; keepalive: boolean }[] } {
    const calls: { prefs: AppearancePrefs; keepalive: boolean }[] = [];
    return {
      calls,
      api: {
        load: async () => stored(null, null),
        save: async (prefs, options) => {
          calls.push({ prefs, keepalive: options?.keepalive === true });
          return 7_000;
        },
        reset: async () => undefined,
      },
    };
  }

  it('sends the pending write with keepalive on pagehide, before the debounce ends', async () => {
    const s = slice();
    const f = recordingApi();
    const sync = createAppearanceSync(s, { api: f.api, debounceMs: 600 });
    await sync.start();
    f.calls.length = 0;
    vi.useFakeTimers();
    s.setTheme('ocean-dark');
    window.dispatchEvent(new Event('pagehide'));
    expect(f.calls).toEqual([{ prefs: s.appearancePrefs(), keepalive: true }]);
    // The debounce timer was taken over: no second write when it would have fired.
    await vi.advanceTimersByTimeAsync(1_000);
    expect(f.calls).toHaveLength(1);
    sync.stop();
  });

  it('does the same when the tab becomes hidden', async () => {
    const s = slice();
    const f = recordingApi();
    const sync = createAppearanceSync(s, { api: f.api, debounceMs: 600 });
    await sync.start();
    f.calls.length = 0;
    s.setTheme('plum-dark');
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(f.calls.map((c) => [c.prefs.theme, c.keepalive])).toEqual([['plum-dark', true]]);
    sync.stop();
  });

  it('sends nothing on pagehide with no pending write, or after stop', async () => {
    const s = slice();
    const f = recordingApi();
    const sync = createAppearanceSync(s, { api: f.api, debounceMs: 600 });
    await sync.start();
    f.calls.length = 0;
    window.dispatchEvent(new Event('pagehide'));
    s.setTheme('ocean-dark');
    sync.stop();
    window.dispatchEvent(new Event('pagehide'));
    expect(f.calls).toHaveLength(0);
  });

  it('the API puts keepalive on the PUT only when asked', async () => {
    const fetcher = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify({ updatedAt: 1 }), { status: 200 }));
    const api = createAppearancePrefsApi(fetcher);
    const s = slice();
    await api.save(s.appearancePrefs(), { keepalive: true });
    await api.save(s.appearancePrefs());
    expect(fetcher.mock.calls[0]?.[1]?.keepalive).toBe(true);
    expect(fetcher.mock.calls[1]?.[1]?.keepalive).toBeUndefined();
  });
});

describe('a write the browser dropped on the way out (t39 C7, Chromium)', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.useRealTimers());

  function droppingApi(server: { appearance: unknown; updatedAt: number | null }): { api: AppearancePrefsApi; saved: AppearancePrefs[] } {
    const saved: AppearancePrefs[] = [];
    return {
      saved,
      api: {
        load: async () => stored(server.appearance, server.updatedAt),
        // The keepalive PUT never reaches the server; a normal one does.
        save: async (prefs, options) => {
          if (options?.keepalive === true) return new Promise<number | null>(() => undefined);
          saved.push(prefs);
          server.appearance = prefs; server.updatedAt = 9_000;
          return 9_000;
        },
        reset: async () => undefined,
      },
    };
  }

  it('sends it at the next start when the server has not moved', async () => {
    const server = { appearance: null as unknown, updatedAt: null as number | null };
    const first = slice();
    const f = droppingApi(server);
    const a = createAppearanceSync(first, { api: f.api, debounceMs: 600 });
    await a.start();
    f.saved.length = 0;
    first.setTheme('ocean-dark');
    window.dispatchEvent(new Event('pagehide'));
    a.stop();
    expect(f.saved).toHaveLength(0);

    // The reloaded page: its slice starts from the defaults, as after a reload.
    const second = slice();
    await createAppearanceSync(second, { api: f.api, debounceMs: 600, serverWins: true }).start();
    expect(f.saved.map((p) => p.theme)).toEqual(['ocean-dark']);
    expect(second.theme()).toBe('ocean-dark');
  });

  it('replays a normal PUT that was already in flight when the page unloaded', async () => {
    vi.useFakeTimers();
    const first = slice();
    const original = first.appearancePrefs();
    const markKey = () => 'mw.theme.in-flight-reload';
    const sent = vi.fn((_prefs: AppearancePrefs) => new Promise<number>(() => undefined));
    const a = createAppearanceSync(first, { api: { load: async () => stored(original, 100), save: sent, reset: async () => undefined }, markKey });
    await a.start();
    first.setTheme('ocean-dark');
    await vi.advanceTimersByTimeAsync(600);
    expect(sent.mock.calls.map(([prefs]) => prefs.theme)).toEqual(['ocean-dark']);
    window.dispatchEvent(new Event('pagehide'));
    expect(sent).toHaveBeenCalledOnce();
    a.stop();

    const f = fakeApi(stored(original, 100));
    const second = slice();
    const b = createAppearanceSync(second, {api: f.api, markKey, serverWins: true});
    try {
      await b.start();
      expect(f.saved.map(prefs => prefs.theme)).toEqual(['ocean-dark']);
      expect(second.theme()).toBe('ocean-dark');
      expect(localStorage.getItem(`${markKey()}:pending`)).toBeNull();
    } finally { b.stop(); }
  });

  it('keeps the newer exit edit when the preceding PUT is acknowledged during pagehide', async () => {
    vi.useFakeTimers();
    const first = slice();
    const original = first.appearancePrefs();
    const markKey = () => 'mw.theme.queued-reload';
    let finish!: (stamp: number) => void;
    let server = stored(original, 100);
    const save = vi.fn(async (prefs: AppearancePrefs, options?: {keepalive?: boolean}) => {
      if (options?.keepalive) return new Promise<number>(() => undefined);
      const stamp = await new Promise<number>(resolve => { finish = resolve; });
      server = stored(prefs, stamp);
      return stamp;
    });
    const a = createAppearanceSync(first, { api: { load: async () => server, save, reset: async () => undefined }, markKey });
    await a.start();
    first.setTheme('ocean-dark');
    await vi.advanceTimersByTimeAsync(600);
    first.setTheme('plum-dark');
    window.dispatchEvent(new Event('pagehide'));
    expect(save).toHaveBeenCalledOnce();
    finish(101);
    await vi.advanceTimersByTimeAsync(0);
    expect(save.mock.calls.map(([prefs, options]) => [prefs.theme, options?.keepalive])).toEqual([['ocean-dark', undefined], ['plum-dark', true]]);
    a.stop();

    const f = fakeApi(server);
    const second = slice();
    const b = createAppearanceSync(second, {api: f.api, markKey, serverWins: true});
    try {
      await b.start();
      expect(f.saved.map(prefs => prefs.theme)).toEqual(['plum-dark']);
      expect(second.theme()).toBe('plum-dark');
    } finally { b.stop(); }
  });

  it('adopts the server instead when it took a newer value since', async () => {
    const server = { appearance: null as unknown, updatedAt: null as number | null };
    const first = slice();
    const f = droppingApi(server);
    const a = createAppearanceSync(first, { api: f.api, debounceMs: 0 });
    await a.start();
    await new Promise((r) => setTimeout(r, 0));
    const base = server.updatedAt;
    first.setTheme('ocean-dark');
    a.stop();
    // Pending written as if the page went away mid-debounce.
    localStorage.setItem('mw.theme.sync:pending', JSON.stringify({ prefs: JSON.stringify(first.appearancePrefs()), base }));
    server.appearance = { ...first.appearancePrefs(), theme: 'plum-dark' };
    server.updatedAt = (base ?? 0) + 1;
    f.saved.length = 0;
    const second = slice();
    await createAppearanceSync(second, { api: f.api, debounceMs: 600, serverWins: true }).start();
    expect(f.saved).toHaveLength(0);
    expect(second.theme()).toBe('plum-dark');
  });
});
