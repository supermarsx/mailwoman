// The admin console's own appearance (t32-cfg DC5, F22): theme, accent and mode.
//
// The console no longer borrows the webmail theme read-only. An admin picks any
// of the built-in themes, any of the ten accents (or the theme's own), and a
// mode: light, dark, or match the system. The mode chooses the light or dark
// variant of the picked theme's pack (`variantFor`), so "match the system" stays
// inside the pack the admin chose. The webmail allowed-themes policy does not
// apply here (DC5).
//
// The signed-in console injects its account preferences store and starts at Dark.
// The browser store below remains available to standalone consumers and tests.
// Theme, accent, mode, density and font all travel through the injected store.

import { createSignal, type Accessor } from 'solid-js';
import type { ThemeName } from '../../../theme/contract.css.ts';
import { FONT_STACKS, parseAppearancePrefs, resolveThemeName, type AppearancePrefs, type UiFont } from '../../../theme/appearance.ts';
import { DEFAULT_DARK_THEME, isThemeName, themeEntry, variantFor } from '../../../theme/registry.ts';
import { isAccentId, type AccentId } from '../../../theme/accentMath.ts';
import { applyDerivedLink } from '../../../theme/accentLink.ts';
import { applyCustomAccent, customAccentValue } from '../../../theme/customAccent.ts';
import { prefersDarkScheme, syncRootAppearance, watchColorScheme } from '../../../shell/rootAttributes.ts';

export type AdminThemeMode = 'light' | 'dark' | 'system';
export const ADMIN_THEME_MODES: readonly AdminThemeMode[] = ['light', 'dark', 'system'];

export interface AdminAppearancePrefs {
  theme: ThemeName;
  /** A named accent, or `''` for the theme's own. */
  accent: AccentId | '';
  customAccent?: string;
  mode: AdminThemeMode;
  density?: 'compact' | 'cozy' | 'relaxed';
  font?: UiFont;
}

/** Where the console's choice is kept in this browser. */
export const ADMIN_APPEARANCE_KEY = 'mw.admin.appearance';
/** The webmail's appearance blob (`state/slices/theme.ts`), read only for the default. */
export const WEBMAIL_APPEARANCE_KEY = 'mw.theme.prefs';

/** Validate an untrusted stored value. Returns null when it is not a usable choice. */
export function parseAdminAppearance(raw: unknown): AdminAppearancePrefs | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const o = raw as Record<string, unknown>;
  if (!isThemeName(o['theme'])) return null;
  const mode = ADMIN_THEME_MODES.includes(o['mode'] as AdminThemeMode) ? (o['mode'] as AdminThemeMode) : themeEntry(o['theme']).appearance;
  const accent = isAccentId(o['accent']) ? o['accent'] : '';
  return { theme: o['theme'], accent, mode, ...(customAccentValue(o['customAccent']) ? {customAccent: customAccentValue(o['customAccent'])} : {}),
    ...(['compact','cozy','relaxed'].includes(String(o['density'])) ? { density: o['density'] as 'compact' | 'cozy' | 'relaxed' } : {}),
    ...(typeof o['font'] === 'string' && o['font'] in FONT_STACKS ? { font: o['font'] as UiFont } : {}),
  };
}

/** The default: this browser's webmail theme when one was chosen, else Dark. */
export function defaultAdminAppearance(webmail: AppearancePrefs | null, systemDark: boolean, now: Date = new Date()): AdminAppearancePrefs {
  if (webmail === null || !webmail.chosen) {
    return { theme: DEFAULT_DARK_THEME, accent: webmail?.accentId ?? '', mode: 'dark' };
  }
  const theme = resolveThemeName(webmail, { systemDark, now });
  const mode: AdminThemeMode = webmail.mode === 'fixed' ? themeEntry(theme).appearance : 'system';
  return { theme, accent: webmail.accentId, mode };
}

/** The pack painted for `prefs`, given the OS colour scheme. */
export function resolveAdminTheme(prefs: AdminAppearancePrefs, systemDark: boolean): ThemeName {
  const appearance = prefs.mode === 'system' ? (systemDark ? 'dark' : 'light') : prefs.mode;
  return variantFor(prefs.theme, appearance);
}

/** The persistence seam: localStorage now, the per-account endpoint later (e71b). */
export interface AdminAppearanceStore {
  load(): AdminAppearancePrefs | null;
  save(prefs: AdminAppearancePrefs | null): void;
}

function readJson(key: string): unknown {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

export const localAppearanceStore: AdminAppearanceStore = {
  load: () => parseAdminAppearance(readJson(ADMIN_APPEARANCE_KEY)),
  save(prefs) {
    try {
      if (prefs === null) localStorage.removeItem(ADMIN_APPEARANCE_KEY);
      else localStorage.setItem(ADMIN_APPEARANCE_KEY, JSON.stringify(prefs));
    } catch {
      // Private mode or a full quota: the choice applies for this page only.
    }
  },
};

/** This browser's webmail appearance, or null when none is stored. */
export function readWebmailAppearance(): AppearancePrefs | null {
  const raw = readJson(WEBMAIL_APPEARANCE_KEY);
  return raw === null ? null : parseAppearancePrefs(raw);
}

export interface AdminAppearanceController {
  /** The current choice (the default until the admin picks). */
  prefs: Accessor<AdminAppearancePrefs>;
  /** The pack on `data-theme` now. */
  resolved: Accessor<ThemeName>;
  /** True once the admin made a choice (false = following the webmail theme or Dark). */
  chosen: Accessor<boolean>;
  /** Pick a theme. Outside `system` mode the mode follows the theme's appearance. */
  setTheme(theme: ThemeName): void;
  setAccent(accent: AccentId | ''): void;
  setCustomAccent(value: string): void;
  setMode(mode: AdminThemeMode): void;
  setDensity(density: 'compact' | 'cozy' | 'relaxed'): void;
  setFont(font: UiFont): void;
  /** Apply a server snapshot without writing it back. */
  hydrate(prefs: AdminAppearancePrefs | null): void;
  /** Forget the choice and follow the webmail theme again. */
  reset(): void;
  dispose(): void;
}

export interface AdminAppearanceOptions {
  store?: AdminAppearanceStore;
  webmail?: () => AppearancePrefs | null;
}

function apply(theme: ThemeName, accent: AccentId | '', webmail: AppearancePrefs | null, prefs: AdminAppearancePrefs): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  if (accent !== '') root.setAttribute('data-accent', accent);
  else root.removeAttribute('data-accent');
  applyCustomAccent(root, prefs.customAccent ?? '', theme);
  applyDerivedLink(root, theme, accent, prefs.customAccent ?? '');
  syncRootAppearance(themeEntry(theme).appearance);
  // Density and font: this browser's webmail preference, read-only (unchanged by e71a).
  root.setAttribute('data-density', prefs.density ?? webmail?.density ?? 'cozy');
  const font = prefs.font ?? webmail?.font ?? 'default';
  const stack = FONT_STACKS[font];
  if (stack) root.style.setProperty('--mw-ui-font', stack);
  else root.style.removeProperty('--mw-ui-font');
  if (font === 'noto-sans-light') root.style.setProperty('--mw-ui-preset-font-weight', '300');
  else root.style.removeProperty('--mw-ui-preset-font-weight');
}

/** Apply the console's appearance to `:root` and keep it applied. */
export function createAdminAppearance(opts: AdminAppearanceOptions = {}): AdminAppearanceController {
  const store = opts.store ?? localAppearanceStore;
  const webmail = opts.webmail ?? readWebmailAppearance;
  const [systemDark, setSystemDark] = createSignal(prefersDarkScheme());
  const stored = store.load();
  const [chosen, setChosen] = createSignal(stored !== null);
  const [prefs, setPrefs] = createSignal<AdminAppearancePrefs>(stored ?? defaultAdminAppearance(webmail(), systemDark()));
  const resolved = (): ThemeName => resolveAdminTheme(prefs(), systemDark());

  const sync = (): void => apply(resolved(), prefs().accent, webmail(), prefs());
  sync();
  const stop = watchColorScheme((dark) => {
    setSystemDark(dark);
    if (!chosen()) setPrefs(defaultAdminAppearance(webmail(), dark));
    sync();
  });

  function commit(next: AdminAppearancePrefs): void {
    setPrefs(next);
    setChosen(true);
    store.save(next);
    sync();
  }

  return {
    prefs,
    resolved,
    chosen,
    setTheme(theme) {
      const p = prefs();
      commit({ ...p, theme, mode: p.mode === 'system' ? 'system' : themeEntry(theme).appearance });
    },
    setAccent(accent) {
      const next = {...prefs(), accent};
      delete next.customAccent;
      commit(next);
    },
    setCustomAccent(value) { commit({ ...prefs(), customAccent: customAccentValue(value) }); },
    setMode(mode) {
      commit({ ...prefs(), mode });
    },
    setDensity(density) { commit({ ...prefs(), density }); },
    setFont(font) { commit({ ...prefs(), font }); },
    hydrate(next) {
      setChosen(next !== null);
      setPrefs(next ?? defaultAdminAppearance(webmail(), systemDark()));
      sync();
    },
    reset() {
      store.save(null);
      setChosen(false);
      setPrefs(defaultAdminAppearance(webmail(), systemDark()));
      sync();
    },
    dispose: stop,
  };
}
