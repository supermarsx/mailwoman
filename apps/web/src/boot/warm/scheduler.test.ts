import { describe, it, expect, beforeEach } from 'vitest';
import { createWarmRegistry, HOVER_DWELL_MS, INTENT_CONCURRENCY } from './scheduler.ts';
import { fakeWarmHost, type FakeWarmHost } from './testHost.ts';
import type { WarmRegistry } from './types.ts';

const flush = async (): Promise<void> => { for (let i = 0; i < 8; i += 1) await Promise.resolve(); };

/** A `load` whose completion the test controls; records each start in `log`. */
function gate(log: string[], name: string) {
  let release: () => void = () => undefined;
  let fail: (error: Error) => void = () => undefined;
  const fn = (): Promise<void> => {
    log.push(name);
    return new Promise<void>((resolve, reject) => { release = resolve; fail = reject; });
  };
  return { fn, release: () => release(), fail: () => fail(new Error('gone')) };
}

describe('warm scheduler (t126)', () => {
  let host: FakeWarmHost;
  let warm: WarmRegistry;
  let log: string[];
  beforeEach(() => { host = fakeWarmHost(); warm = createWarmRegistry(host); log = []; });

  it('does nothing for an id that is not registered', async () => {
    await warm.warmSurface('nope', 'open');
    expect(warm.surfaceState('nope')).toBe('unregistered');
  });

  it('runs load, files and catalogs once and reports the state', async () => {
    const a = gate(log, 'a');
    warm.registerSurface({ id: 'a', load: a.fn, files: () => ['./assets/a.js'], catalogs: ['a1', 'a2'] });
    expect(warm.surfaceState('a')).toBe('cold');
    const done = warm.warmSurface('a', 'pointerdown');
    expect(log).toEqual(['a']); // started in the same task as the event
    expect(warm.surfaceState('a')).toBe('warming');
    a.release();
    await done;
    expect(warm.surfaceState('a')).toBe('warm');
    expect(host.files).toEqual(['./assets/a.js']);
    expect(host.catalogs).toEqual([['a1', 'a2']]);
    await warm.warmSurface('a', 'hover');
    await warm.warmSurface('a', 'open');
    expect(log).toEqual(['a']);
    expect(host.files).toHaveLength(1);
    expect(host.catalogs).toHaveLength(1);
  });

  it('limits intent jobs and starts the queued ones by priority, then by arrival', async () => {
    const gates = ['a', 'b', 'c', 'd', 'e'].map((name) => {
      const g = gate(log, name);
      warm.registerSurface({ id: name, load: g.fn });
      return g;
    });
    expect(INTENT_CONCURRENCY).toBe(2);
    void warm.warmSurface('a', 'hover');
    void warm.warmSurface('b', 'hover');
    void warm.warmSurface('c', 'likely');
    void warm.warmSurface('d', 'hover');
    void warm.warmSurface('e', 'pointerdown');
    expect(log).toEqual(['a', 'b']);
    expect(warm.surfaceState('e')).toBe('queued');
    gates[0]!.release();
    await flush();
    expect(log).toEqual(['a', 'b', 'e']);
    gates[1]!.release();
    await flush();
    expect(log).toEqual(['a', 'b', 'e', 'd']);
    gates[4]!.release();
    await flush();
    expect(log).toEqual(['a', 'b', 'e', 'd', 'c']);
  });

  it('promotes a queued surface when a stronger trigger arrives', async () => {
    const gates = ['a', 'b', 'c', 'd'].map((name) => {
      const g = gate(log, name);
      warm.registerSurface({ id: name, load: g.fn });
      return g;
    });
    void warm.warmSurface('a', 'hover');
    void warm.warmSurface('b', 'hover');
    void warm.warmSurface('c', 'hover');
    void warm.warmSurface('d', 'likely');
    void warm.warmSurface('d', 'pointerdown');
    gates[0]!.release();
    await flush();
    expect(log).toEqual(['a', 'b', 'd']);
  });

  it('starts an open at once, over the limit', () => {
    for (const name of ['a', 'b', 'c']) warm.registerSurface({ id: name, load: gate(log, name).fn });
    void warm.warmSurface('a', 'hover');
    void warm.warmSurface('b', 'hover');
    void warm.warmSurface('c', 'open');
    expect(log).toEqual(['a', 'b', 'c']);
  });

  it('a hover or focus shorter than the dwell starts nothing', () => {
    warm.registerSurface({ id: 'a', load: gate(log, 'a').fn });
    const h = warm.warmHandlers('a');
    h.onPointerEnter();
    host.advance(HOVER_DWELL_MS - 1);
    h.onPointerLeave();
    host.advance(1000);
    h.onFocus();
    host.advance(HOVER_DWELL_MS - 1);
    h.onBlur();
    host.advance(1000);
    expect(log).toEqual([]);
    expect(warm.surfaceState('a')).toBe('cold');
  });

  it('a hover that lasts the dwell starts the warm-up; handlers may be made before registration', () => {
    const h = warm.warmHandlers('a');
    warm.registerSurface({ id: 'a', load: gate(log, 'a').fn });
    h.onPointerEnter();
    host.advance(HOVER_DWELL_MS);
    expect(log).toEqual(['a']);
  });

  it('pointer-down starts at once for the primary button only', () => {
    warm.registerSurface({ id: 'a', load: gate(log, 'a').fn });
    const h = warm.warmHandlers('a');
    h.onPointerDown({ button: 2 });
    h.onPointerDown({ button: 1 });
    expect(log).toEqual([]);
    h.onPointerDown({ button: 0 });
    expect(log).toEqual(['a']);
  });

  it('leaving while the job is still queued removes it and aborts nothing that started', async () => {
    const gates = ['a', 'b', 'c'].map((name) => {
      const g = gate(log, name);
      warm.registerSurface({ id: name, load: g.fn });
      return g;
    });
    void warm.warmSurface('a', 'hover');
    void warm.warmSurface('b', 'hover');
    const h = warm.warmHandlers('c');
    h.onPointerEnter();
    host.advance(HOVER_DWELL_MS);
    expect(warm.surfaceState('c')).toBe('queued');
    h.onPointerLeave();
    expect(warm.surfaceState('c')).toBe('cold');
    gates[0]!.release();
    await flush();
    expect(log).toEqual(['a', 'b']);
    // Leaving a surface that already started changes nothing.
    warm.warmHandlers('b').onPointerLeave();
    expect(warm.surfaceState('b')).toBe('warming');
  });

  it('runs data on a press with a signal, and the press joins a hover read still running', async () => {
    const signals: AbortSignal[] = [];
    let release: () => void = () => undefined;
    warm.registerSurface({
      id: 'a',
      data: (signal) => { signals.push(signal); return new Promise<void>((resolve) => { release = resolve; }); },
    });
    const press = warm.warmSurface('a', 'pointerdown');
    expect(signals).toHaveLength(1);
    expect(signals[0]?.aborted).toBe(false);
    void warm.warmSurface('a', 'hover');
    void warm.warmSurface('a', 'pointerdown');
    expect(signals).toHaveLength(1);
    release();
    await press;
  });

  it('never runs data on idle, likely or open, even with every guard open and idle drained', async () => {
    let calls = 0;
    warm.registerSurface({
      id: 'a', idleRank: 1, idleDepth: 'evaluate', load: () => Promise.resolve(), catalogs: ['a'],
      data: () => { calls += 1; return Promise.resolve(); },
    });
    for (let round = 0; round < 3; round += 1) {
      void warm.warmSurface('a', 'idle');
      void warm.warmSurface('a', 'likely');
      void warm.warmSurface('a', 'open');
      while (host.runIdle()) await flush();
    }
    warm.warmIdle();
    while (host.runIdle()) await flush();
    expect(calls).toBe(0);
    await warm.warmSurface('a', 'pointerdown');
    expect(calls).toBe(1);
  });

  it('runs data on hover with a signal, not on idle, likely or open, and not twice at once', async () => {
    const signals: AbortSignal[] = [];
    let release: () => void = () => undefined;
    warm.registerSurface({
      id: 'a', idleRank: 1, idleDepth: 'evaluate',
      data: (signal) => { signals.push(signal); return new Promise<void>((resolve) => { release = resolve; }); },
    });
    void warm.warmSurface('a', 'likely');
    void warm.warmSurface('a', 'open');
    void warm.warmSurface('a', 'idle');
    while (host.runIdle()) await flush();
    expect(signals).toHaveLength(0);
    const first = warm.warmSurface('a', 'hover');
    void warm.warmSurface('a', 'focus');
    expect(signals).toHaveLength(1);
    release();
    await first;
    // Not remembered: the next intent reads again (the slice or cache deduplicates).
    void warm.warmSurface('a', 'focus');
    expect(signals).toHaveLength(2);
    expect(warm.surfaceState('a')).toBe('warming');
  });

  it('runs no data warmer before settings are confirmed', () => {
    let calls = 0;
    host.env.settingsConfirmed = false;
    warm.registerSurface({ id: 'a', data: () => { calls += 1; return Promise.resolve(); } });
    void warm.warmSurface('a', 'hover');
    void warm.warmSurface('a', 'pointerdown');
    expect(calls).toBe(0);
  });

  it('a failed or throwing part is not remembered and does not stop the others', async () => {
    let attempts = 0;
    warm.registerSurface({
      id: 'a', catalogs: ['a'],
      load: () => { attempts += 1; return attempts === 1 ? Promise.reject(new Error('gone')) : Promise.resolve(); },
      prepare: () => { throw new Error('sync'); },
    });
    await warm.warmSurface('a', 'hover');
    expect(warm.surfaceState('a')).toBe('cold');
    expect(host.catalogs).toHaveLength(1);
    await warm.warmSurface('a', 'hover');
    expect(attempts).toBe(2);
    expect(warm.surfaceState('a')).toBe('warm');
    expect(host.catalogs).toHaveLength(1);
  });

  it('idle: one job per idle period, lowest rank first', async () => {
    for (const [name, rank] of [['c', 3], ['a', 1], ['b', 2]] as const) {
      warm.registerSurface({ id: name, idleRank: rank, idleDepth: 'evaluate', load: () => { log.push(name); return Promise.resolve(); } });
    }
    warm.registerSurface({ id: 'never', load: () => { log.push('never'); return Promise.resolve(); } });
    warm.warmIdle();
    expect(log).toEqual([]);
    expect(host.pendingIdle()).toBe(1);
    host.runIdle();
    expect(log).toEqual(['a']);
    expect(host.pendingIdle()).toBe(0);
    await flush();
    expect(host.pendingIdle()).toBe(1);
    host.runIdle();
    await flush();
    host.runIdle();
    await flush();
    expect(log).toEqual(['a', 'b', 'c']);
    expect(host.pendingIdle()).toBe(0);
    expect(warm.surfaceState('never')).toBe('cold');
  });

  it('idle waits while input is pending and while an intent job runs', async () => {
    const intent = gate(log, 'intent');
    warm.registerSurface({ id: 'intent', load: intent.fn });
    warm.registerSurface({ id: 'bg', idleRank: 1, idleDepth: 'evaluate', load: () => { log.push('bg'); return Promise.resolve(); } });
    host.env.inputPending = true;
    warm.warmIdle();
    host.runIdle();
    expect(log).toEqual([]);
    expect(host.pendingIdle()).toBe(1); // asked for another period
    host.env.inputPending = false;
    void warm.warmSurface('intent', 'hover');
    host.runIdle();
    expect(log).toEqual(['intent']);
    expect(host.pendingIdle()).toBe(0);
    intent.release();
    await flush();
    expect(host.pendingIdle()).toBe(1);
    host.runIdle();
    expect(log).toEqual(['intent', 'bg']);
  });

  it('idle is held while the tab is hidden and resumes when it is visible', async () => {
    warm.registerSurface({ id: 'bg', idleRank: 1, idleDepth: 'evaluate', load: () => { log.push('bg'); return Promise.resolve(); } });
    host.env.hidden = true;
    warm.warmIdle();
    host.runIdle();
    expect(log).toEqual([]);
    expect(host.pendingIdle()).toBe(0);
    expect(warm.surfaceState('bg')).toBe('queued');
    host.becomeVisible();
    expect(host.pendingIdle()).toBe(1);
    host.runIdle();
    await flush();
    expect(log).toEqual(['bg']);
  });

  it('idle decides what is allowed when the job starts', async () => {
    warm.registerSurface({ id: 'bg', idleRank: 1, idleDepth: 'evaluate', files: () => ['./assets/bg.js'], load: () => { log.push('bg'); return Promise.resolve(); } });
    warm.warmIdle();
    host.env.constrained = true;
    host.runIdle();
    await flush();
    expect(log).toEqual([]);
    expect(host.files).toEqual([]);
    expect(warm.surfaceState('bg')).toBe('cold');
    host.env.constrained = false;
    host.env.prefetchModules = false;
    warm.warmIdle();
    host.runIdle();
    await flush();
    expect(log).toEqual([]);
    expect(host.files).toEqual(['./assets/bg.js']);
  });

  it('a hover promotes a surface waiting for idle; leaving while queued puts it back', async () => {
    const gates = ['a', 'b'].map((name) => { const g = gate(log, name); warm.registerSurface({ id: name, load: g.fn }); return g; });
    warm.registerSurface({ id: 'bg', idleRank: 1, idleDepth: 'evaluate', load: () => { log.push('bg'); return Promise.resolve(); } });
    warm.warmIdle();
    void warm.warmSurface('a', 'hover');
    void warm.warmSurface('b', 'hover');
    const h = warm.warmHandlers('bg');
    h.onPointerEnter();
    host.advance(HOVER_DWELL_MS);
    h.onPointerLeave();
    gates[0]!.release();
    gates[1]!.release();
    await flush();
    expect(log).toEqual(['a', 'b']);
    while (host.runIdle()) await flush();
    expect(log).toEqual(['a', 'b', 'bg']);
  });

  it('resetWarm cancels dwells and queued work, aborts running signals, keeps registrations and finished code', async () => {
    const signals: AbortSignal[] = [];
    const a = gate(log, 'a');
    warm.registerSurface({ id: 'done', load: () => Promise.resolve() });
    await warm.warmSurface('done', 'hover');
    warm.registerSurface({ id: 'a', load: a.fn, prepare: (signal) => { signals.push(signal); return new Promise(() => undefined); } });
    warm.registerSurface({ id: 'b', load: gate(log, 'b').fn });
    warm.registerSurface({ id: 'c', load: gate(log, 'c').fn });
    warm.registerSurface({ id: 'bg', idleRank: 1, idleDepth: 'evaluate', load: gate(log, 'bg').fn });
    void warm.warmSurface('a', 'hover');
    void warm.warmSurface('b', 'hover');
    const queued = warm.warmSurface('c', 'hover');
    warm.warmIdle();
    warm.warmHandlers('c').onFocus();
    warm.resetWarm();
    await queued; // settled by the reset
    expect(signals[0]!.aborted).toBe(true);
    expect(warm.surfaceState('c')).toBe('cold');
    expect(warm.surfaceState('bg')).toBe('cold');
    expect(warm.surfaceState('done')).toBe('warm');
    host.advance(1000);
    expect(host.runIdle()).toBe(false);
    expect(log).toEqual(['a', 'b']);
    // The limit is free again after a reset, and late completions do not disturb it.
    void warm.warmSurface('c', 'hover');
    expect(log).toEqual(['a', 'b', 'c']);
    a.release();
    await flush();
    warm.clearWarm();
    expect(warm.surfaceState('done')).toBe('unregistered');
  });
});
