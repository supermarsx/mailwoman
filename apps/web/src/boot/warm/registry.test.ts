import { describe, it, expect, afterEach, vi } from 'vitest';
import { applyWebPerformance, resetWebPerformance } from '../performancePolicy.ts';
import { browserWarmHost } from './host.ts';
import { clearWarm, configureWarm, registerSurface, surfaceState, warmHandlers, warmSurface } from './registry.ts';

function connection(value: unknown): void {
  Object.defineProperty(navigator, 'connection', { configurable: true, value });
}

describe('warm registry on the browser host (t126)', () => {
  afterEach(() => {
    clearWarm();
    resetWebPerformance();
    connection(undefined);
    vi.useRealTimers();
  });

  it('reads the existing prefetch switches from the performance policy', () => {
    const host = browserWarmHost();
    expect(host.policyReady()).toBe(false);
    applyWebPerformance({});
    expect([host.policyReady(), host.prefetchEnabled(), host.prefetchModules()]).toEqual([true, true, false]);
    applyWebPerformance({ prefetchEnabled: false, prefetchModules: true });
    expect([host.prefetchEnabled(), host.prefetchModules()]).toEqual([false, true]);
  });

  it('treats Save-Data and 2G as constrained, like idlePrefetch', () => {
    const host = browserWarmHost();
    expect(host.constrained()).toBe(false);
    connection({ saveData: true });
    expect(host.constrained()).toBe(true);
    connection({ effectiveType: 'slow-2g' });
    expect(host.constrained()).toBe(true);
    connection({ effectiveType: '2g' });
    expect(host.constrained()).toBe(true);
    connection({ effectiveType: '3g', saveData: false });
    expect(host.constrained()).toBe(false);
  });

  it('warms nothing speculative before the policy arrives or with prefetch turned off', async () => {
    let loads = 0;
    registerSurface({ id: 'pane', load: () => { loads += 1; return Promise.resolve(); } });
    await warmSurface('pane', 'hover');
    await warmSurface('pane', 'pointerdown');
    applyWebPerformance({ prefetchEnabled: false });
    await warmSurface('pane', 'hover');
    expect(loads).toBe(0);
    applyWebPerformance({});
    await warmSurface('pane', 'hover');
    expect(loads).toBe(1);
    expect(surfaceState('pane')).toBe('warm');
  });

  it('keeps data warmers off until the app supplies settingsConfirmed', async () => {
    let reads = 0;
    applyWebPerformance({});
    registerSurface({ id: 'pane', data: () => { reads += 1; return Promise.resolve(); } });
    await warmSurface('pane', 'hover');
    expect(reads).toBe(0);
    const restore = configureWarm({ settingsConfirmed: () => true });
    await warmSurface('pane', 'hover');
    expect(reads).toBe(1);
    restore();
    await warmSurface('pane', 'hover');
    expect(reads).toBe(1);
  });

  it('handlers use real timers for the dwell', () => {
    vi.useFakeTimers();
    let loads = 0;
    applyWebPerformance({});
    registerSurface({ id: 'pane', load: () => { loads += 1; return Promise.resolve(); } });
    const handlers = warmHandlers('pane');
    handlers.onPointerEnter();
    vi.advanceTimersByTime(30);
    handlers.onPointerLeave();
    vi.advanceTimersByTime(200);
    expect(loads).toBe(0);
    handlers.onFocus();
    vi.advanceTimersByTime(60);
    expect(loads).toBe(1);
  });
});
