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
const WITH_DATA = [...CODE, 'data'].sort();
const SPECULATIVE: WarmTrigger[] = ['idle', 'likely', 'hover', 'focus', 'pointerdown'];

describe('warm guards (t126)', () => {
  it('allows every code part on each trigger when nothing blocks, and data on hover, focus and press only', () => {
    expect(parts('idle')).toEqual(CODE);
    expect(parts('likely')).toEqual(CODE);
    expect(parts('hover')).toEqual(WITH_DATA);
    expect(parts('focus')).toEqual(WITH_DATA);
    expect(parts('pointerdown')).toEqual(WITH_DATA);
    expect(parts('open')).toEqual(CODE);
    expect([...DATA_TRIGGERS].sort()).toEqual(['focus', 'hover', 'pointerdown']);
  });

  it('never runs a data warmer on idle, likely or open, whatever the host allows', () => {
    const generous = (env: FakeWarmHost['env']): void => {
      env.policyReady = true; env.prefetchEnabled = true; env.prefetchModules = true; env.constrained = false;
      env.hidden = false; env.online = true; env.settingsConfirmed = true; env.deviceMemory = 64;
    };
    for (const trigger of ['idle', 'likely', 'open'] as const) {
      expect(DATA_TRIGGERS, trigger).not.toContain(trigger);
      expect(parts(trigger, generous), trigger).not.toContain('data');
      expect(parts(trigger, generous, { ...full, when: () => true }), trigger).not.toContain('data');
      // A surface that declares nothing but data gets nothing at all.
      expect(parts(trigger, generous, { id: 'd', data, idleRank: 1, idleDepth: 'evaluate' }), trigger).toEqual([]);
    }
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
    expect(parts('hover', off)).toEqual(WITH_DATA);
    expect(parts('pointerdown', off)).toEqual(WITH_DATA);
  });

  it('Save-Data or 2G blocks all but the evaluation on pointer-down (no data read either)', () => {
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
    expect(parts('hover', hidden)).toEqual(WITH_DATA);
    expect(parts('pointerdown', hidden)).toEqual(WITH_DATA);
  });

  it('offline blocks idle, likely, hover and focus, and the data read on pointer-down', () => {
    const offline = (env: FakeWarmHost['env']): void => { env.online = false; };
    for (const trigger of ['idle', 'likely', 'hover', 'focus'] as const) expect(parts(trigger, offline), trigger).toEqual([]);
    expect(parts('pointerdown', offline)).toEqual(CODE);
  });

  it('runs no data warmer before the account settings are confirmed', () => {
    const unconfirmed = (env: FakeWarmHost['env']): void => { env.settingsConfirmed = false; };
    expect(parts('hover', unconfirmed)).toEqual(CODE);
    expect(parts('focus', unconfirmed)).toEqual(CODE);
    expect(parts('pointerdown', unconfirmed)).toEqual(CODE);
  });

  it('low device memory limits idle and likely to downloads', () => {
    const low = (env: FakeWarmHost['env']): void => { env.deviceMemory = 2; };
    expect(parts('idle', low)).toEqual(['files']);
    expect(parts('likely', low)).toEqual(['files']);
    expect(parts('hover', low)).toEqual(WITH_DATA);
    expect(parts('idle', (env) => { env.deviceMemory = undefined; })).toEqual(CODE);
  });

  it('idle needs a rank, downloads only unless the depth is evaluate, and honours when()', () => {
    expect(parts('idle', undefined, { ...code, idleDepth: 'evaluate' })).toEqual([]);
    expect(parts('idle', undefined, { ...code, idleRank: 1 })).toEqual(['files']);
    expect(parts('idle', undefined, { ...full, idleDepth: 'files' })).toEqual(['files']);
    expect(parts('idle', undefined, { ...full, when: () => false })).toEqual([]);
    expect(parts('likely', undefined, { ...full, when: () => false })).toEqual([]);
    expect(parts('idle', undefined, { ...full, when: () => { throw new Error('x'); } })).toEqual([]);
    expect(parts('hover', undefined, { ...full, when: () => false })).toEqual(WITH_DATA);
  });

  it('open is not held back by any guard, and still runs no data warmer', () => {
    expect(parts('open', (env) => {
      env.policyReady = false; env.prefetchEnabled = false; env.prefetchModules = false; env.constrained = true;
      env.hidden = true; env.online = false; env.settingsConfirmed = false; env.deviceMemory = 1;
    })).toEqual(CODE);
  });
});
