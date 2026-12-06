// Tests only: a recording host for the warm registry. Timers and idle periods
// are run by hand; every environment answer is a field the test can change.

import type { WarmHost } from './types.ts';

export interface FakeWarmHost extends WarmHost {
  env: {
    inputPending: boolean; hidden: boolean; online: boolean; constrained: boolean;
    deviceMemory: number | undefined; policyReady: boolean; prefetchEnabled: boolean;
    prefetchModules: boolean; settingsConfirmed: boolean;
  };
  /** Files asked for and catalog lists asked for, in order. */
  files: string[];
  catalogs: (readonly string[])[];
  /** Idle callbacks requested and not yet run or cancelled. */
  pendingIdle(): number;
  /** Run one idle period. False when none was requested. */
  runIdle(): boolean;
  /** Advance the timers by `ms`. */
  advance(ms: number): void;
  /** Report the tab visible to whoever is waiting for it. */
  becomeVisible(): void;
}

export function fakeWarmHost(): FakeWarmHost {
  const env: FakeWarmHost['env'] = {
    inputPending: false, hidden: false, online: true, constrained: false, deviceMemory: 8,
    policyReady: true, prefetchEnabled: true, prefetchModules: true, settingsConfirmed: true,
  };
  let now = 0;
  let handles = 0;
  const timers = new Map<number, { at: number; fn: () => void }>();
  const idle: (() => void)[] = [];
  const visible = new Set<() => void>();
  const files: string[] = [];
  const catalogs: (readonly string[])[] = [];
  return {
    env, files, catalogs,
    setTimeout(fn, ms) { handles += 1; timers.set(handles, { at: now + ms, fn }); return handles; },
    clearTimeout(handle) { timers.delete(handle as number); },
    requestIdle(fn) {
      idle.push(fn);
      return () => { const at = idle.indexOf(fn); if (at >= 0) idle.splice(at, 1); };
    },
    inputPending: () => env.inputPending,
    hidden: () => env.hidden,
    onVisible(fn) { visible.add(fn); return () => { visible.delete(fn); }; },
    online: () => env.online,
    constrained: () => env.constrained,
    deviceMemory: () => env.deviceMemory,
    policyReady: () => env.policyReady,
    prefetchEnabled: () => env.prefetchEnabled,
    prefetchModules: () => env.prefetchModules,
    settingsConfirmed: () => env.settingsConfirmed,
    prefetchFile(href) { files.push(href); return Promise.resolve(true); },
    preloadCatalogs(names) { catalogs.push(names); return Promise.resolve(); },
    pendingIdle: () => idle.length,
    runIdle() { const fn = idle.shift(); if (!fn) return false; fn(); return true; },
    advance(ms) {
      now += ms;
      for (const [handle, timer] of [...timers]) if (timer.at <= now && timers.delete(handle)) timer.fn();
    },
    becomeVisible() { env.hidden = false; for (const fn of [...visible]) fn(); },
  };
}
