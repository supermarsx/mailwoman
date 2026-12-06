// t120 gate 5c: which Settings sections keep their last answer, and what a kept
// copy may do. The record store is the real one over a memory backend; rows are
// inspected through the backend.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'solid-js';
import { activateAccountPreferences, preferenceAccount, preferenceAccountIsCurrent, suspendAccountPreferences } from '../../api/accountPreferenceLifecycle.ts';
import { setSwrCachesEnabled } from '../../api/swrCache.ts';
import { generateProfileKey } from '../../offline/crypto.ts';
import { createVerifiedBootstrap, memoryBootstrapBackend, type RecordedPolicy } from '../../offline/verifiedBootstrap.ts';
import { clearKeptSections, createKeptResource, SECTION_KEEP, SECTION_NEVER } from './sectionKeep.ts';
import { SETTINGS_CATEGORIES } from './settingsCategories.ts';

const state = vi.hoisted(() => ({ confirmed: true, enabled: true, persistLists: true }));
vi.mock('../../api/settings.ts', async (original) => ({
  ...(await original<typeof import('../../api/settings.ts')>()),
  settingsConfirmed: () => state.confirmed,
}));
vi.mock('../../state/mailCachePolicy.ts', async (original) => {
  const actual = await original<typeof import('../../state/mailCachePolicy.ts')>();
  return { ...actual, readMailCachePolicy: () => ({ ...actual.DEFAULT_MAIL_CACHE_POLICY, enabled: state.enabled, persistLists: state.persistLists && state.confirmed }) };
});

const A = ['account-a', 'msa1_authority_aaaaaaaaaa'] as const;
const B = ['account-b', 'msa1_authority_bbbbbbbbbb'] as const;
const LIST = [{ name: 'Work', html: '<p>Regards</p>' }, { name: 'Home', html: '' }];

function rig() {
  const key = generateProfileKey();
  const backend = memoryBootstrapBackend(() => key);
  const policy = (): RecordedPolicy => ({ enabled: state.enabled, mailboxes: true, persistLists: state.persistLists, listRetentionSeconds: 86400 });
  const store = createVerifiedBootstrap({ backend, confirmed: () => state.confirmed, policy, current: preferenceAccountIsCurrent });
  return { backend, store };
}
function gate<T>() {
  let release!: (value: T) => void;
  let fail!: (error: unknown) => void;
  const promise = new Promise<T>((resolve, reject) => { release = resolve; fail = reject; });
  return { promise, release, fail };
}
function mount<T>(run: () => T): { value: T; dispose: () => void } {
  return createRoot((dispose) => ({ value: run(), dispose }));
}
const settle = async (): Promise<void> => { for (let i = 0; i < 20; i++) await new Promise((resolve) => setTimeout(resolve, 0)); };

describe('section keep list', () => {
  it('classifies every Settings section exactly once', () => {
    const ids = SETTINGS_CATEGORIES.flatMap((category) => category.sections.map((section) => section.id));
    const keep = new Set<string>(Object.keys(SECTION_KEEP));
    expect(ids.filter((id) => !keep.has(id) && !(id in SECTION_NEVER))).toEqual([]);
    expect(ids.filter((id) => keep.has(id) && id in SECTION_NEVER)).toEqual([]);
    expect([...keep, ...Object.keys(SECTION_NEVER)].filter((id) => !ids.includes(id))).toEqual([]);
  });

  // Written out here, not derived from the module.
  it.each(['security', 'linked-accounts', 'access', 'privacy', 'nextcloud'])('never keeps %s', (id) => {
    expect(id in SECTION_KEEP).toBe(false);
    expect(SECTION_NEVER[id]).toBe('sensitive');
  });

  it.each(Object.entries(SECTION_KEEP))('the %s validator rejects a secret-named field and a non-list', (_id, spec) => {
    const row = { id: 'x', name: 'x', email: 'x@example.test' };
    expect(spec.validate([row])).toBe(true);
    for (const field of ['password', 'apiToken', 'clientSecret', 'recoveryCodes', 'sessionId', 'privateKey']) {
      expect(spec.validate([{ ...row, [field]: 'value' }])).toBe(false);
    }
    expect(spec.validate({ rows: [row] })).toBe(false);
    expect(spec.validate([null])).toBe(false);
  });
});

describe('kept section resource', () => {
  let r: ReturnType<typeof rig>;
  beforeEach(() => { setSwrCachesEnabled(true); clearKeptSections(); Object.assign(state, { confirmed: true, enabled: true, persistLists: true }); r = rig(); activateAccountPreferences(...A); });
  afterEach(() => { suspendAccountPreferences(); clearKeptSections(); setSwrCachesEnabled(false); });

  /** One visit that reads `list` and leaves it in memory and in the store. */
  async function firstVisit(list: unknown = LIST): Promise<void> {
    const first = mount(() => createKeptResource('signatures', async () => list, r.store));
    await settle();
    first.dispose();
  }

  it('without a kept copy behaves like a plain resource', async () => {
    const held = gate<typeof LIST>();
    const { value: [list, actions], dispose } = mount(() => createKeptResource('signatures', () => held.promise, r.store));
    await settle();
    expect(list.loading).toBe(true);
    expect(actions.refreshing()).toBe(false);
    held.release(LIST);
    await settle();
    expect(list()).toEqual(LIST);
    expect(list.loading).toBe(false);
    expect(actions.confirmed()).toBe(true);
    expect(r.backend.rows.size).toBe(1);
    dispose();
  });

  it.each([['memory', false], ['the encrypted store (a reload)', true]] as const)('shows the last answer from %s while the request is held, read-only, then the new answer', async (_name, reload) => {
    await firstVisit();
    if (reload) clearKeptSections();
    const held = gate<typeof LIST>();
    const read = vi.fn(() => held.promise);
    const { value: [list, actions], dispose } = mount(() => createKeptResource('signatures', read, r.store));
    await settle();
    expect(read).toHaveBeenCalledTimes(1);
    expect(list()).toEqual(LIST);
    expect(list.loading).toBe(false);
    expect(actions.refreshing()).toBe(true);
    expect(actions.confirmed()).toBe(false);
    const shown = list();
    held.release(LIST.map((row) => ({ ...row })));
    await settle();
    // An equal answer leaves the value on screen untouched.
    expect(list()).toBe(shown);
    expect(actions.refreshing()).toBe(false);
    expect(actions.confirmed()).toBe(true);
    dispose();
  });

  it('replaces the kept copy when the answer differs', async () => {
    await firstVisit();
    const next = [{ name: 'Only', html: '' }];
    const { value: [list], dispose } = mount(() => createKeptResource('signatures', async () => next, r.store));
    await settle();
    expect(list()).toEqual(next);
    dispose();
    clearKeptSections();
    const held = gate<typeof next>();
    const again = mount(() => createKeptResource('signatures', () => held.promise, r.store));
    await settle();
    expect(again.value[0]()).toEqual(next);
    again.dispose();
  });

  it('stays read-only with the kept copy when the request fails', async () => {
    await firstVisit();
    const held = gate<typeof LIST>();
    const { value: [list, actions], dispose } = mount(() => createKeptResource('signatures', () => held.promise, r.store));
    await settle();
    held.fail(new Error('offline'));
    await settle();
    expect(list()).toEqual(LIST);
    expect(list.error).toBeUndefined();
    expect(actions.refreshing()).toBe(true);
    dispose();
  });

  it('shows nothing of account A to account B', async () => {
    await firstVisit();
    suspendAccountPreferences();
    activateAccountPreferences(...B);
    const held = gate<typeof LIST>();
    const { value: [list, actions], dispose } = mount(() => createKeptResource('signatures', () => held.promise, r.store));
    await settle();
    expect(list.loading).toBe(true);
    expect(actions.refreshing()).toBe(false);
    dispose();
  });

  it('writes nothing to the store before this visit confirms its settings, and shows the stored copy meanwhile', async () => {
    await firstVisit();
    clearKeptSections();
    state.confirmed = false;
    const saved = [...r.backend.rows.values()][0]!.savedAt;
    const { value: [list], dispose } = mount(() => createKeptResource('signatures', async () => [{ name: 'New', html: '' }], r.store));
    await settle();
    expect(list()).toEqual([{ name: 'New', html: '' }]);
    expect([...r.backend.rows.values()][0]!.savedAt).toBe(saved);
    dispose();
  });

  it('a kept copy falls back to loading when caching is off', async () => {
    await firstVisit();
    const held = gate<typeof LIST>();
    const { value: [list, actions], dispose } = mount(() => createKeptResource('signatures', () => held.promise, r.store));
    await settle();
    expect(list()).toEqual(LIST);
    state.enabled = false;
    expect(list.loading).toBe(true);
    expect(actions.refreshing()).toBe(false);
    dispose();
  });

  it('does not keep an answer with a secret-named field, and removes the copy stored before it', async () => {
    await firstVisit();
    expect(r.backend.rows.size).toBe(1);
    await firstVisit([{ name: 'Work', token: 'abc' }]);
    expect(r.backend.rows.size).toBe(0);
    const held = gate<typeof LIST>();
    const { value: [list], dispose } = mount(() => createKeptResource('signatures', () => held.promise, r.store));
    await settle();
    expect(list.loading).toBe(true);
    dispose();
  });

  it('removes a stored copy that fails the section validator without showing it', async () => {
    const owner = preferenceAccount()!;
    await r.store.writeSection(owner, 'signatures', [{ name: 'Work', password: 'x' }]);
    const held = gate<typeof LIST>();
    const { value: [list], dispose } = mount(() => createKeptResource('signatures', () => held.promise, r.store));
    await settle();
    expect(list.loading).toBe(true);
    expect(r.backend.rows.size).toBe(0);
    dispose();
  });

  it('keeps nothing where the module caches are off (the unit-test default)', async () => {
    setSwrCachesEnabled(false);
    await firstVisit();
    expect(r.backend.rows.size).toBe(0);
  });
});
