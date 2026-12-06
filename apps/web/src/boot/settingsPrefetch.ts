// The Settings pane ahead of its first open (t120 §2.8.3), as a surface of the
// warm registry (t126, `boot/warm/`): hovering or focusing a control that opens
// Settings, pressing it, or an idle period, loads the pane's chunk (with its
// three lazy sections) and registers every string catalog the pane asks for
// when it mounts. No request to the API is made here.
//
// The registry applies the gates: a performance policy from this page load,
// `web.prefetch.enabled`, no Save-Data / 2G, online; `web.prefetch.modules` for
// idle. This module holds no dynamic import: the loader is handed in by the
// entry (`boot/idlePrefetch.ts`), which is where the chunk plan keeps them.
import { registerSurface, warmSurface } from './warm/registry.ts';

/**
 * Every catalog `screens/Settings.tsx` asks for on mount. The pane and the
 * prefetch read this one list, so they cannot drift apart.
 */
export const SETTINGS_PANE_CATALOGS = [
  'mail', 'workspace-mail', 'resilience', 'settings', 'regional', 'linked-accounts', 'mail-transfer', 'retention',
  'assist', 'receipts', 'packages', 'labels', 'appearance', 'settings-policy', 'color-picker', 'nextcloud', 'reader',
  'privacy', 'original-html-settings', 'security',
] as const;

export const SETTINGS_SURFACE = 'settings';

/** Register the pane with the loader of its chunk. Called once by the entry. */
export function registerSettingsPane(load: () => Promise<unknown>): void {
  registerSurface({ id: SETTINGS_SURFACE, load, catalogs: SETTINGS_PANE_CATALOGS });
}

/** Ask for the pane to be warmed; resolves when that work settled or was not allowed. */
export function prefetchSettingsPane(trigger: 'hover' | 'focus' | 'idle'): Promise<void> {
  return warmSurface(SETTINGS_SURFACE, trigger);
}
