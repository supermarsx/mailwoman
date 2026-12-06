// Warm-surface registry (t126): the app's one registry, on the browser host.
//
//   import { registerSurface, warmSurface, warmHandlers } from '../boot/warm/registry.ts';
//
//   registerSurface({ id: 'settings', load: loadSettingsPane, catalogs: SETTINGS_PANE_CATALOGS,
//                     idleRank: 3, idleDepth: 'evaluate' });
//   export const prefetchSettingsPane = (t: 'hover' | 'focus' | 'idle') => warmSurface('settings', t);
//   // on the control that opens it (warm on pointer-down, open on click):
//   <button {...warmHandlers('settings')} onClick={openSettings}>
//
// Nothing here runs until a caller registers a surface and triggers it.

import { browserWarmHost } from './host.ts';
import { createWarmRegistry } from './scheduler.ts';
import type { WarmHost } from './types.ts';

export type {
  SurfaceId, SurfaceWarmState, WarmHandlers, WarmHost, WarmPart, WarmRegistry, WarmSurface, WarmTrigger,
} from './types.ts';
export { HOVER_DWELL_MS, INTENT_CONCURRENCY } from './scheduler.ts';
export { DATA_TRIGGERS } from './guards.ts';

const host: WarmHost = browserWarmHost();
const registry = createWarmRegistry(host);

export const registerSurface = registry.registerSurface;
export const warmSurface = registry.warmSurface;
export const surfaceState = registry.surfaceState;
export const warmHandlers = registry.warmHandlers;
export const warmIdle = registry.warmIdle;
export const resetWarm = registry.resetWarm;
export const clearWarm = registry.clearWarm;

/**
 * Replace parts of the host: the app supplies `settingsConfirmed` (data
 * warmers stay off until it does); tests supply fakes. Returns a function
 * that puts the previous values back.
 */
export function configureWarm(overrides: Partial<WarmHost>): () => void {
  const previous: Partial<WarmHost> = {};
  for (const key of Object.keys(overrides) as (keyof WarmHost)[]) {
    (previous as Record<string, unknown>)[key] = host[key];
  }
  Object.assign(host, overrides);
  return () => { Object.assign(host, previous); };
}
