import { describe, it, expect } from 'vitest';
import { allowedParts, DATA_TRIGGERS } from './guards.ts';
import { fakeWarmHost, type FakeWarmHost } from './testHost.ts';
import type { WarmSurface, WarmTrigger } from './types.ts';

const load = (): Promise<unknown> => Promise.resolve();
const data = (): Promise<unknown> => Promise.resolve();
const code = { id: 's', files: () => ['./assets/s.js'], load, catalogs: ['s'], data, prepare: load };
const full: WarmSurface = { ...code, idleRank: 1, idleDepth: 'evaluate' };
const parts = (trigger: WarmTrigger, change: (env: FakeWarmHost['env']) => void = () => undefined, def: WarmSurface = full): string[] => {
  const host = fakeWarmHost();
  change(host.env);
  return [...allowedParts(def, trigger, host)].sort();
};
const CODE = ['catalogs', 'files', 'load', 'prepare'];
const SPECULATIVE: WarmTrigger[] = ['idle', 'likely', 'hover', 'focus', 'pointerdown'];

describe('warm guards (t126)', () => {
  it('allows every code part on each trigger when nothing blocks, and data on hover and focus only', () => {
    expect(parts('idle')).toEqual(CODE);
    expect(parts('likely')).toEqual(CODE);
    expect(parts('hover')).toEqual([...CODE, 'data'].sort());
    expect(parts('focus')).toEqual([...CODE, 'data'].sort());
    expect(parts('pointerdown')).toEqual(CODE);
    expect(parts('open')).toEqual(CODE);
    expect(DATA_TRIGGERS).toEqual(['hover', 'focus']);
  });

  it('never returns a part the surface does not declare', () => {
    expect(parts('hover', undefined, { id: 'x', load })).toEqual(['load']);
    expect(parts('hover', undefined, { id: 'x', catalogs: [] })).toEqual([]);
    expect(parts('open', undefined, { id: 'x', data })).toEqual([]);
  });

  it('needs a fresh policy and web.prefetch.enabled for everything speculative', () => {
    for (const trigger of SPECULATIVE) {
      expect(parts(trigger, (env) => { env.policyReady = false; }), trigger).toEqual([]);
      expect(parts(trigger, (env) => { env.prefetchEnabled = false; }), trigger).toEqual([]);
    }
  });

  it('web.prefetch.modules off: idle keeps downloads and catalogs, likely does nothing, intent is unaffected', () => {
    const off = (env: FakeWarmHost['env']): void => { env.prefetchModules = false; };
    expect(parts('idle', off)).toEqual(['catalogs', 'files']);
    expect(parts('likely', off)).toEqual([]);
    expect(parts('hover', off)).toEqual([...CODE, 'data'].sort());
    expect(parts('pointerdown', off)).toEqual(CODE);
  });

  it('Save-Data or 2G blocks all but the evaluation on pointer-down', () => {
    const slow = (env: FakeWarmHost['env']): void => { env.constrained = true; };
    expect(parts('idle', slow)).toEqual([]);
    expect(parts('likely', slow)).toEqual([]);
    expect(parts('hover', slow)).toEqual([]);
    expect(parts('focus', slow)).toEqual([]);
    expect(parts('pointerdown', slow)).toEqual(['load']);
  });

  it('a hidden tab blocks idle and likely only', () => {
    const hidden = (env: FakeWarmHost['env']): void => { env.hidden = true; };
    expect(parts('idle', hidden)).toEqual([]);
    expect(parts('likely', hidden)).toEqual([]);
    expect(parts('hover', hidden)).toEqual([...CODE, 'data'].sort());
    expect(parts('pointerdown', hidden)).toEqual(CODE);
  });

  it('offline blocks idle, likely, hover and focus', () => {
    const offline = (env: FakeWarmHost['env']): void => { env.online = false; };
    for (const trigger of ['idle', 'likely', 'hover', 'focus'] as const) expect(parts(trigger, offline), trigger).toEqual([]);
    expect(parts('pointerdown', offline)).toEqual(CODE);
  });

  it('runs no data warmer before the account settings are confirmed', () => {
    const unconfirmed = (env: FakeWarmHost['env']): void => { env.settingsConfirmed = false; };
    expect(parts('hover', unconfirmed)).toEqual(CODE);
    expect(parts('focus', unconfirmed)).toEqual(CODE);
  });

  it('low device memory limits idle and likely to downloads', () => {
    const low = (env: FakeWarmHost['env']): void => { env.deviceMemory = 2; };
    expect(parts('idle', low)).toEqual(['files']);
    expect(parts('likely', low)).toEqual(['files']);
    expect(parts('hover', low)).toEqual([...CODE, 'data'].sort());
    expect(parts('idle', (env) => { env.deviceMemory = undefined; })).toEqual(CODE);
  });

  it('idle needs a rank, downloads only unless the depth is evaluate, and honours when()', () => {
    expect(parts('idle', undefined, { ...code, idleDepth: 'evaluate' })).toEqual([]);
    expect(parts('idle', undefined, { ...code, idleRank: 1 })).toEqual(['files']);
    expect(parts('idle', undefined, { ...full, idleDepth: 'files' })).toEqual(['files']);
    expect(parts('idle', undefined, { ...full, when: () => false })).toEqual([]);
    expect(parts('likely', undefined, { ...full, when: () => false })).toEqual([]);
    expect(parts('idle', undefined, { ...full, when: () => { throw new Error('x'); } })).toEqual([]);
    expect(parts('hover', undefined, { ...full, when: () => false })).toEqual([...CODE, 'data'].sort());
  });

  it('open is not held back by any guard, and still runs no data warmer', () => {
    expect(parts('open', (env) => {
      env.policyReady = false; env.prefetchEnabled = false; env.prefetchModules = false; env.constrained = true;
      env.hidden = true; env.online = false; env.settingsConfirmed = false; env.deviceMemory = 1;
    })).toEqual(CODE);
  });
});
