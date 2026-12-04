// FROZEN theme token contract (plan §2.3, SPEC §17.1).
//
// `createThemeContract` fixes the CSS-custom-property NAMES here; each built-in
// theme (e4) is a `createTheme` class that assigns these vars, so runtime
// switching is just a `data-theme` attribute on `:root` (+ `data-accent`,
// `data-density` and the inline `--mw-ui-font` overrides). Component authors
// (e7/e8) and theme authors (e4) both reference `vars.*`; the SAME variables
// are injected into the sanitized message iframe and the print stylesheet so
// mail + chrome theme together. These names are FROZEN — changing one is a coordinator re-broadcast.
//
// zero-runtime: vanilla-extract compiles this to static CSS at build (via the
// vite plugin, wired in vite.config.ts). No arbitrary CSS injection (§7.4).

import { createThemeContract } from '@vanilla-extract/css';

export const vars = createThemeContract({
  color: {
    bg: null,
    bgAlt: null,
    bgSink: null,
    surface: null,
    border: null,
    text: null,
    textDim: null,
    accent: null,
    accentText: null,
    danger: null,
    success: null,
    warning: null,
    link: null,
    selection: null,
    // t32 additions (a deliberate contract broadcast, like every name here).
    // Control and panel boundaries, enforced at 3:1 (`border` stays the
    // decorative divider colour).
    borderStrong: null,
    // Marker colour (unread square, today, active indicators) and its ink.
    signal: null,
    signalText: null,
    // Focus outline colour; `a11y.focusRingColor` carries the same value.
    focus: null,
    // Translucent field behind text laid over a background image, and the
    // text colour on it.
    scrim: null,
    scrimText: null,
  },
  space: {
    0: null,
    1: null,
    2: null,
    3: null,
    4: null,
    5: null,
    6: null,
    7: null,
    8: null,
  },
  radius: {
    sm: null,
    md: null,
    lg: null,
    pill: null,
  },
  elevation: {
    0: null,
    1: null,
    2: null,
    3: null,
  },
  // Rule widths (t32): hair = dividers, rule = control and panel boundaries,
  // heavy = section and top-bar rules.
  border: {
    hair: null,
    rule: null,
    heavy: null,
  },
  texture: {
    // `url(...)` for the Grove themes, `none` elsewhere; gated under
    // reduced-transparency / high-contrast by e4.
    grain: null,
    paper: null,
  },
  font: {
    ui: null,
    reading: null,
    mono: null,
  },
  fontSize: {
    base: null,
  },
  // Font weights (t32): headings `heavy`, small labels `bold`.
  weight: {
    regular: null,
    medium: null,
    bold: null,
    heavy: null,
  },
  // Letter-spacing (t32): `label` for small uppercase labels only.
  tracking: {
    none: null,
    label: null,
  },
  // Line height of the UI text (t32), pinned so the bundled face does not
  // grow line boxes.
  lineHeight: {
    ui: null,
  },
  density: {
    // Row height; driven by the `data-density: compact|cozy|relaxed` attribute.
    rowH: null,
  },
  // Shared accessibility contract (plan §6 e0, SPEC §24, WCAG 2.2). These names
  // are frozen alongside the rest of the contract; components reference
  // `vars.a11y.*` so a11y behaviour is themeable + centrally switchable under
  // reduced-motion / high-contrast (the switches live in themes.css.ts).
  a11y: {
    // Complete `box-shadow` value for the `:focus-visible` ring (theme-tinted,
    // with an inner spacer so it reads on any surface). WCAG 2.2 §2.4.11/2.4.13.
    focusRing: null,
    // Ring thickness on its own, for callers building a custom outline.
    focusRingWidth: null,
    // Colour of the focus ring (theme accent by default).
    focusRingColor: null,
    // Minimum interactive target size — 24×24 CSS px (WCAG 2.2 §2.5.8).
    touchTarget: null,
    // Baseline transition/animation duration; switched to ~0 under
    // prefers-reduced-motion so motion-driven CSS collapses centrally.
    motionDuration: null,
    // Longer/entrance duration (dialogs, expands); also collapses under RM.
    motionDurationSlow: null,
  },
});

/**
 * The frozen `data-theme` values (plan §2.3).
 *
 * Adding a name here is a deliberate broadcast: every entry MUST have a full
 * token pack in `tokens.ts` and a registry entry in `registry.ts` (both are
 * exhaustive `Record<ThemeName, …>`, so the compiler enforces it), and it must
 * satisfy `CONTRAST_PAIRS` in `contrast.ts`.
 *
 * `system` and `schedule` are deliberately NOT members: they are *modes* that
 * resolve to one of these concrete packs, and live in `appearance.ts` as
 * `ThemeMode`. Every `data-theme` value resolves to real token values.
 */
export type ThemeName =
  | 'light'
  | 'dark'
  | 'hc-light'
  | 'hc-dark'
  | 'amoled'
  | 'grove-light'
  | 'grove-dark'
  | 'slate-light'
  | 'slate-dark'
  | 'slate-mist'
  | 'slate-midnight'
  | 'ocean-light'
  | 'ocean-dark'
  | 'plum-light'
  | 'plum-dark'
  // t32 V: the five Bauhaus packs.
  | 'bauhaus-black'
  | 'paper'
  | 'blueprint'
  | 'terminal'
  | 'primary'
  | 'cyberpunk'
  | 'retrowave'
  | 'fight-club'
  | 'nineteen-eighty-four'
  | 'pop-art'
  | 'pastel-de-nata-light'
  | 'pastel-de-nata-dark';

/** The frozen `data-density` values (plan §2.3). */
export type Density = 'compact' | 'cozy' | 'relaxed';
