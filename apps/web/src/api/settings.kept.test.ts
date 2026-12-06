// t120 §2.8.1: a map on screen ("ready") is not the same as this visit's answer
// ("confirmed"). A kept copy shows only the stale-safe keys; everything else is
// absent until the answer arrives.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { activateAccountPreferences, preferenceAccount, suspendAccountPreferences } from './accountPreferenceLifecycle.ts';
import {
  clearSettings, clearSettingsSnapshots, loadSettings, observeSettingsOutcome, settings, settingsConfirmed,
  settingsLoadStatus, showKeptSettings, writeSetting, type SettingsOutcome,
} from './settings.ts';
import { setSwrCachesEnabled } from './swrCache.ts';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const entry = (value: unknown) => ({ value, source: 'user', locked: false });
const A = ['account-a', 'msa1_authority_aaaaaaaaaa'] as const;
const B = ['account-b', 'msa1_authority_bbbbbbbbbb'] as const;
const FULL = {
  'appearance.density': entry('compact'),
  'mail.messageListOrder': entry('oldest'),
  'mail.cache.persistLists': entry(true),
  'mail.cache.prefetchEnabled': entry(true),
  'accounts.preloadLinked': entry(true),
  'cap.remote_images': entry(true),
  'assistant.enabled': entry(true),
  'notifications.enabled': entry(true),
};
const SAFE_KEYS = ['appearance.density', 'mail.cache.persistLists', 'mail.messageListOrder'];

function gate() {
  let open!: () => void;
  const opened = new Promise<void>((r) => { open = r; });
  return { opened, open };
}

describe('kept settings are shown filtered and are not confirmed', () => {
  beforeEach(() => { setSwrCachesEnabled(true); clearSettings(); clearSettingsSnapshots(); });
  afterEach(() => { suspendAccountPreferences(); clearSettings(); clearSettingsSnapshots(); setSwrCachesEnabled(false); });

  it('is confirmed only once the request of this activation has answered', async () => {
    activateAccountPreferences(...A);
    const slow = gate();
    const done = loadSettings({ fetcher: async () => { await slow.opened; return json({ settings: FULL }); } });
    expect(settingsLoadStatus()).toBe('loading');
    expect(settingsConfirmed()).toBe(false);
    slow.open();
    await done;
    expect(settingsLoadStatus()).toBe('ready');
    expect(settingsConfirmed()).toBe(true);
    expect(Object.keys(settings()).sort()).toEqual(Object.keys(FULL).sort());
    clearSettings();
    expect(settingsConfirmed()).toBe(false);
  });

  it('switch A -> B -> A with A\'s request held: stale-safe keys at once, confirm-first keys absent, then the full map', async () => {
    activateAccountPreferences(...A);
    await loadSettings({ fetcher: async () => json({ settings: FULL }) });
    clearSettings();
    activateAccountPreferences(...B);
    await loadSettings({ fetcher: async () => json({ settings: {} }) });
    clearSettings();
    activateAccountPreferences(...A);
    const slow = gate();
    const done = loadSettings({ fetcher: async () => { await slow.opened; return json({ settings: { ...FULL, 'appearance.density': entry('cozy') } }); } });
    expect(settingsLoadStatus()).toBe('ready');
    expect(settingsConfirmed()).toBe(false);
    expect(Object.keys(settings()).sort()).toEqual(SAFE_KEYS);
    expect(settings()['appearance.density']?.value).toBe('compact');
    for (const key of ['mail.cache.prefetchEnabled', 'accounts.preloadLinked', 'cap.remote_images', 'assistant.enabled', 'notifications.enabled']) {
      expect(settings()[key]).toBeUndefined();
    }
    slow.open();
    await done;
    expect(settingsConfirmed()).toBe(true);
    expect(Object.keys(settings()).sort()).toEqual(Object.keys(FULL).sort());
    expect(settings()['appearance.density']?.value).toBe('cozy');
  });

  it('a write made while a kept copy is shown does not shrink the account\'s kept map', async () => {
    activateAccountPreferences(...A);
    await loadSettings({ fetcher: async () => json({ settings: FULL }) });
    clearSettings();
    activateAccountPreferences(...B);
    clearSettings();
    activateAccountPreferences(...A);
    const slow = gate();
    const held = loadSettings({ fetcher: async (_url, init) => {
      if (init?.method === 'PUT') return json(entry('cozy'));
      await slow.opened;
      return json({}, 503);
    } });
    await writeSetting('appearance.density', 'cozy');
    expect(settingsConfirmed()).toBe(false);
    slow.open();
    await held;
    expect(settingsLoadStatus()).toBe('error');
    expect(settingsConfirmed()).toBe(false);
    // The kept copy stays on screen when the request merely failed.
    expect(settings()['appearance.density']?.value).toBe('cozy');
    await loadSettings({ refresh: true, fetcher: async () => json({ settings: FULL }) });
    expect(Object.keys(settings()).sort()).toEqual(Object.keys(FULL).sort());
  });

  it('shows a stored copy only for the current account, only while loading, and only its stale-safe keys', async () => {
    activateAccountPreferences(...A);
    const owner = preferenceAccount()!;
    // Nothing is loading yet: refused.
    expect(showKeptSettings(owner, FULL)).toBe(false);
    const slow = gate();
    const done = loadSettings({ fetcher: async () => { await slow.opened; return json({ settings: FULL }); } });
    expect(showKeptSettings({ ...owner, generation: owner.generation + 1 }, FULL)).toBe(false);
    expect(showKeptSettings({ ...owner, id: 'account-b' }, FULL)).toBe(false);
    expect(showKeptSettings(owner, null)).toBe(false);
    expect(settingsLoadStatus()).toBe('loading');
    expect(showKeptSettings(owner, { ...FULL, 'time.displayZone': { value: 'UTC' }, 'appearance.theme': 'not-an-entry' })).toBe(true);
    expect(settingsLoadStatus()).toBe('ready');
    expect(settingsConfirmed()).toBe(false);
    expect(Object.keys(settings()).sort()).toEqual(SAFE_KEYS);
    // Already shown: a second copy is refused.
    expect(showKeptSettings(owner, { 'appearance.density': entry('spacious') })).toBe(false);
    slow.open();
    await done;
    expect(settingsConfirmed()).toBe(true);
    // Confirmed: a stored copy can no longer replace the answer.
    expect(showKeptSettings(owner, { 'appearance.density': entry('spacious') })).toBe(false);
    expect(settings()['appearance.density']?.value).toBe('compact');
  });

  it('a refusal (401, 403) removes the kept copy; another failure leaves it', async () => {
    for (const [status, expected, keeps] of [[403, 'error', false], [401, 'signed-out', false], [503, 'error', true]] as const) {
      clearSettings();
      activateAccountPreferences(...A);
      const owner = preferenceAccount()!;
      const slow = gate();
      const done = loadSettings({ fetcher: async () => { await slow.opened; return json({}, status); } });
      expect(showKeptSettings(owner, FULL)).toBe(true);
      slow.open();
      await done;
      expect(settingsLoadStatus()).toBe(expected);
      expect(settingsConfirmed()).toBe(false);
      expect(Object.keys(settings()).length > 0).toBe(keeps);
      suspendAccountPreferences();
    }
  });

  it('a refusal also drops the account\'s kept map in memory', async () => {
    activateAccountPreferences(...A);
    await loadSettings({ fetcher: async () => json({ settings: FULL }) });
    await loadSettings({ refresh: true, fetcher: async () => json({}, 403) });
    expect(settingsConfirmed()).toBe(false);
    clearSettings();
    const slow = gate();
    const done = loadSettings({ fetcher: async () => { await slow.opened; return json({ settings: {} }); } });
    expect(settingsLoadStatus()).toBe('loading');
    expect(settings()).toEqual({});
    slow.open();
    await done;
  });

  it('announces each outcome with the account it belongs to', async () => {
    const seen: SettingsOutcome[] = [];
    const stop = observeSettingsOutcome((outcome) => seen.push(outcome));
    activateAccountPreferences(...A);
    const owner = preferenceAccount();
    await loadSettings({ fetcher: async (_url, init) => init?.method === 'PUT' ? json(entry('cozy')) : json({ settings: FULL }) });
    await writeSetting('appearance.density', 'cozy');
    await loadSettings({ refresh: true, fetcher: async () => json({}, 503) });
    await loadSettings({ refresh: true, fetcher: async () => json({}, 403) });
    stop();
    await loadSettings({ refresh: true, fetcher: async () => json({ settings: FULL }) });
    expect(seen.map((outcome) => outcome.kind)).toEqual(['confirmed', 'confirmed', 'failed', 'denied']);
    expect(seen.every((outcome) => outcome.owner === owner)).toBe(true);
  });
});
