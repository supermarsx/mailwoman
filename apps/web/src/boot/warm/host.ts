// Warm-surface registry (t126): the browser host. Reads the existing switches
// (`web.prefetch.enabled`, `web.prefetch.modules` through performancePolicy.ts)
// and the same Save-Data / 2G condition as idlePrefetch.ts `prefetchAllowed`.

import { preloadCatalogs } from '../../i18n/catalog.ts';
import { prefetchFile } from '../chunkRetry.ts';
import { webPerformancePolicy, webPerformanceReady } from '../performancePolicy.ts';
import type { WarmHost } from './types.ts';

/** `requestIdleCallback` timeout, and the timer used where it is missing (as idlePrefetch.ts). */
export const IDLE_TIMEOUT_MS = 4000;
export const IDLE_FALLBACK_MS = 1500;

interface HostNavigator {
  onLine?: boolean;
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
  scheduling?: { isInputPending?: () => boolean };
}
interface IdleGlobals {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (handle: number) => void;
}
const nav = (): HostNavigator => (typeof navigator === 'undefined' ? {} : navigator as unknown as HostNavigator);

export function browserWarmHost(): WarmHost {
  return {
    setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
    clearTimeout: (handle) => { globalThis.clearTimeout(handle as ReturnType<typeof globalThis.setTimeout>); },
    requestIdle(fn) {
      const g = globalThis as unknown as IdleGlobals;
      if (typeof g.requestIdleCallback === 'function') {
        const handle = g.requestIdleCallback(fn, { timeout: IDLE_TIMEOUT_MS });
        return () => { g.cancelIdleCallback?.(handle); };
      }
      const handle = globalThis.setTimeout(fn, IDLE_FALLBACK_MS);
      return () => { globalThis.clearTimeout(handle); };
    },
    inputPending() {
      try { return nav().scheduling?.isInputPending?.() === true; } catch { return false; }
    },
    hidden: () => typeof document !== 'undefined' && document.visibilityState === 'hidden',
    onVisible(fn) {
      if (typeof document === 'undefined') return () => undefined;
      const listener = (): void => { if (document.visibilityState !== 'hidden') fn(); };
      document.addEventListener('visibilitychange', listener);
      return () => { document.removeEventListener('visibilitychange', listener); };
    },
    online: () => nav().onLine !== false,
    constrained() {
      const connection = nav().connection;
      return connection?.saveData === true || connection?.effectiveType === 'slow-2g' || connection?.effectiveType === '2g';
    },
    deviceMemory: () => { const value = nav().deviceMemory; return typeof value === 'number' ? value : undefined; },
    policyReady: () => webPerformanceReady(),
    prefetchEnabled: () => webPerformancePolicy().prefetchEnabled,
    prefetchModules: () => webPerformancePolicy().prefetchModules,
    // Until the app supplies its check (registry.ts `configureWarm`), no data warmer runs.
    settingsConfirmed: () => false,
    prefetchFile: (href) => prefetchFile(new URL(href, document.baseURI).href),
    preloadCatalogs: (names) => preloadCatalogs(names),
  };
}
