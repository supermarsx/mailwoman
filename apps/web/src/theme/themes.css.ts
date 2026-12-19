// Built-in theme registration (plan §3 e4, §2.3).
//
// Each theme binds the token VALUES from `tokens.ts` to the FROZEN contract
// (`contract.css.ts`) under a `:root[data-theme="…"]` selector via
// `createGlobalTheme`, so runtime switching is a single attribute flip. We also
// emit a legacy custom-property bridge (`--bg`, `--text`, …) from the same
// palette so the existing `app.css` components theme WITHOUT a rewrite — token
// migration is opportunistic (plan §1.6), not a gate, and the existing
// selectors / DOM the Playwright specs rely on stay intact.
//
// Import order matters: the per-theme rules and the gating overrides below are
// emitted in source order, so the gating rules (equal specificity,
// `:root[data-theme]`) come last and win on ties.

import { createGlobalTheme, globalStyle } from '@vanilla-extract/css';
import { vars, type ThemeName } from './contract.css.ts';
import { THEMES, type ThemeTokens } from './tokens.ts';
import { ACCENT_IDS } from './accentMath.ts';
import { ACCENT_SHADES } from './accents.ts';
import { LEGACY_COLOR_PROPERTIES } from './publicTokens.ts';
import { emittedThemeTokens, textMix, textToken, UI_TEXT_MIXED_PROPERTY } from './uiFontToken.ts';

/** Legacy `app.css` custom properties, mapped from a theme palette. */
function legacyVars(c: ThemeTokens['color']): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of Object.keys(LEGACY_COLOR_PROPERTIES) as (keyof ThemeTokens['color'])[]) {
    out[LEGACY_COLOR_PROPERTIES[key]] = key === 'text' ? textToken(c.text) : key === 'focus' || key === 'selection' ? vars.color[key] : c[key];
  }
  out[UI_TEXT_MIXED_PROPERTY] = textMix(c.text, c.bg);
  return out;
}

// Default (pre-JS / no data-theme): bind the contract and the legacy bridge to
// Dark, the default pack (t32), so the first frame is dark and components using
// `vars.*` have values before the theme slice sets the attribute. A user who
// chose a light pack sees this for the first frame only; no inline script may
// run before the bundle under the CSP.
createGlobalTheme(':root', vars, emittedThemeTokens(THEMES.dark));
globalStyle(':root', { vars: legacyVars(THEMES.dark.color) });

// Message surfaces can be forced light or dark independently of the app theme.
globalStyle(':root', { vars: {
  '--writing-dark-bg': '#1e1f22', '--writing-dark-text': '#e8e8ea',
  '--writing-light-bg': '#fff', '--writing-light-text': '#1f1f1f',
  '--reader-original-text': '#1c1e21',
  '--syntax-tag': 'light-dark(#07677f, #8bddeb)',
  '--syntax-attribute': 'light-dark(#663598, #ceb5fa)',
  '--syntax-value': 'light-dark(#236324, #b3e39f)',
  '--syntax-entity': 'light-dark(#945011, #ffcb94)',
} });

// Structural tokens for plain-CSS files (`app.css` and the other `.css` files
// cannot read the hashed vanilla-extract names). Each one points at the
// contract variable, so it follows the active pack and the density overrides.
globalStyle(':root', {
  vars: {
    '--radius-sm': vars.radius.sm,
    '--radius-md': vars.radius.md,
    '--radius-lg': vars.radius.lg,
    '--radius-pill': vars.radius.pill,
    '--border-hair': vars.border.hair,
    '--border-rule': vars.border.rule,
    '--border-heavy': vars.border.heavy,
    '--elevation-1': vars.elevation[1],
    '--elevation-2': vars.elevation[2],
    '--elevation-3': vars.elevation[3],
    '--weight-regular': vars.weight.regular,
    '--weight-medium': vars.weight.medium,
    '--weight-bold': vars.weight.bold,
    '--weight-heavy': vars.weight.heavy,
    '--tracking-label': vars.tracking.label,
    '--line-height-ui': vars.lineHeight.ui,
    '--focus-ring': vars.a11y.focusRing,
    '--focus-ring-width': vars.a11y.focusRingWidth,
    '--motion': vars.a11y.motionDuration,
  },
});

// Per-theme: contract vars + the legacy bridge under the same selector.
(Object.keys(THEMES) as ThemeName[]).forEach((name) => {
  const selector = `:root[data-theme="${name}"]`;
  createGlobalTheme(selector, vars, emittedThemeTokens(THEMES[name]));
  globalStyle(selector, { vars: legacyVars(THEMES[name].color) });
});

// ── Named accents (t32 V) ────────────────────────────────────────────────────
// One rule per theme × accent, from the generated `accents.ts`: the slice sets
// `data-accent="<id>"` on :root and this rule swaps in that theme's shade of
// the accent and its ink. Shared focus/selection tokens reference the live
// accent, including custom accents, instead of retaining a pack's fixed colour.
// The legacy bridge names are set too for the plain-CSS components.
// An attribute rule, not an inline property, so the shade can differ per theme
// and a theme switch needs no script.
(Object.keys(ACCENT_SHADES) as ThemeName[]).forEach((name) => {
  for (const id of ACCENT_IDS) {
    const { accent, accentText } = ACCENT_SHADES[name][id];
    globalStyle(`:root[data-theme="${name}"][data-accent="${id}"]`, {
      vars: {
        [vars.color.accent]: accent,
        [vars.color.accentText]: accentText,
        [LEGACY_COLOR_PROPERTIES.accent]: accent,
        [LEGACY_COLOR_PROPERTIES.accentText]: accentText,
      },
    });
  }
});

// ── Unread badge colour (t40) ────────────────────────────────────────────────
// `data-badge="<id>"` on :root, the same plumbing as `data-accent`: one rule per
// theme × named accent from the generated table, whose ink clears 4.5:1 on its
// shade in every pack (accents.test.ts checks every cell). `accent` follows the
// live accent (named, custom or the pack's own), whose ink has the same
// guarantee. Without the attribute the badges keep the pack's signal colour.
// `app.css` reads `--mw-badge` / `--mw-badge-text` with the signal fallback.
(Object.keys(ACCENT_SHADES) as ThemeName[]).forEach((name) => {
  for (const id of ACCENT_IDS) {
    const { accent, accentText } = ACCENT_SHADES[name][id];
    globalStyle(`:root[data-theme="${name}"][data-badge="${id}"]`, {
      vars: { '--mw-badge': accent, '--mw-badge-text': accentText },
    });
  }
});
globalStyle(':root[data-badge="accent"]', {
  vars: {
    '--mw-badge': `var(${LEGACY_COLOR_PROPERTIES.accent})`,
    '--mw-badge-text': `var(${LEGACY_COLOR_PROPERTIES.accentText})`,
  },
});
// `accent-lighter` / `accent-darker` (t85): the slice derives the colour from the
// live accent in script (OKLCH, `badgeDerived.ts`) and sets the two properties
// on :root through the CSSOM; until it has, the badge shows the accent itself.
for (const id of ['accent-lighter', 'accent-darker']) {
  globalStyle(`:root[data-badge="${id}"]`, {
    vars: {
      '--mw-badge': `var(--mw-badge-derived, var(${LEGACY_COLOR_PROPERTIES.accent}))`,
      '--mw-badge-text': `var(--mw-badge-derived-text, var(${LEGACY_COLOR_PROPERTIES.accentText}))`,
    },
  });
}
globalStyle(':root[data-badge], :root[data-theme][data-badge]', {
  '@media': { '(forced-colors: active)': { vars: { '--mw-badge': 'Canvas', '--mw-badge-text': 'CanvasText' } } },
});

// ── Density (plan §2.3 `data-density`) ───────────────────────────────────────
// Overrides row height + base font size; cozy is the default.
globalStyle(':root[data-density="compact"]', {
  vars: { [vars.density.rowH]: '40px', [vars.fontSize.base]: 'var(--mw-ui-font-size, 13px)' },
});
globalStyle(':root[data-density="cozy"]', {
  vars: { [vars.density.rowH]: '56px', [vars.fontSize.base]: 'var(--mw-ui-font-size, 14px)' },
});
globalStyle(':root[data-density="relaxed"]', {
  vars: { [vars.density.rowH]: '68px', [vars.fontSize.base]: 'var(--mw-ui-font-size, 15px)' },
});

// ── Token application over existing chrome (opportunistic, additive) ──────────
// These style existing selectors without changing the DOM. They are emitted
// BEFORE `app.css` in the built stylesheet, so an `app.css` rule of equal
// specificity wins: `app.css` must not restate a property set here.
globalStyle('body', {
  // `vars.font.ui` already resolves the font setting's `--mw-ui-font` override
  // (uiFontToken.ts), as it does for every other rule that uses the token.
  fontFamily: vars.font.ui,
  fontWeight: vars.weight.regular,
  fontSize: vars.fontSize.base,
  lineHeight: vars.lineHeight.ui,
  background: vars.color.bg,
  color: vars.color.text,
  backgroundImage: vars.texture.paper,
  backgroundAttachment: 'fixed',
});
// Headings are heavy; their sizes are left to the components.
globalStyle('h1, h2, h3', { fontWeight: vars.weight.heavy });
// One focus indicator for everything: an outline, which forced-colours mode
// keeps (a box-shadow ring is dropped there). Components that draw their own
// ring with `vars.a11y.focusRing` set `outline: none` on themselves.
globalStyle(':focus-visible', {
  outline: `${vars.a11y.focusRingWidth} solid ${vars.a11y.focusRingColor}`,
  outlineOffset: '2px',
});
globalStyle('.sidebar', { backgroundImage: vars.texture.grain });
globalStyle('.list__row', { minHeight: vars.density.rowH });
globalStyle('::selection', { background: vars.color.accent, color: vars.color.accentText,
  '@media': { '(forced-colors: active)': { background: 'Highlight', color: 'HighlightText', forcedColorAdjust: 'none' } },
});

// Letter-spacing breaks Arabic joining and is not used in Japanese or Chinese
// text, so the label tracking is 0 for those languages. `:root[data-theme]`
// keeps the specificity above the per-pack assignment.
globalStyle(':root[data-theme]:lang(ar), :root[data-theme]:lang(ja), :root[data-theme]:lang(zh)', {
  vars: { [vars.tracking.label]: '0' },
});
globalStyle(':root:lang(ar), :root:lang(ja), :root:lang(zh)', {
  vars: { [vars.tracking.label]: '0' },
});

// ── Texture gating (plan §3 e4) ──────────────────────────────────────────────
// Grove is the only theme with non-`none` textures; force them off under
// reduced-transparency, high-contrast (forced-colors), and data-saver. Runtime
// preference detection supplies data-reduced-texture for media features that
// some browsers cannot parse in stylesheets. Uses
// `:root[data-theme]` (same specificity as the theme selectors) placed LAST so
// it overrides on ties — a lower-specificity `:root` would lose to the grove
// theme's own `:root[data-theme="grove-…"]` texture assignment.
const NONE = { [vars.texture.grain]: 'none', [vars.texture.paper]: 'none' } as const;
globalStyle(':root[data-theme]', {
  '@media': {
    '(forced-colors: active)': { vars: NONE },
  },
});
globalStyle(':root[data-theme][data-reduced-texture]', { vars: NONE });

// ── Reduced motion (plan §6 e0; SPEC §24 — real gap: was ZERO handling) ───────
// Collapse the shared motion-duration tokens to ~0 so every transition/animation
// authored against `vars.a11y.motionDuration(Slow)` becomes instant. Driven by
// BOTH the media query AND the `<html data-reduced-motion>` flag the shell sets
// (rootAttributes.ts), so a user toggle and the OS setting both take effect.
const NO_MOTION = {
  [vars.a11y.motionDuration]: '0.01ms',
  [vars.a11y.motionDurationSlow]: '0.01ms',
} as const;
globalStyle(':root', {
  '@media': { '(prefers-reduced-motion: reduce)': { vars: NO_MOTION } },
});
globalStyle(':root[data-reduced-motion]', { vars: NO_MOTION });
// Belt-and-braces: also neutralise raw CSS animations/transitions under reduced
// motion for elements that don't yet use the tokens (existing chrome).
globalStyle(':where(:root[data-reduced-motion] *):not([data-mw-spinner])', {
  animationDuration: '0.01ms !important',
  animationIterationCount: '1 !important',
  transitionDuration: '0.01ms !important',
});

// ── High contrast (plan §6 e0; SPEC §24) ──────────────────────────────────────
// Thicken the focus ring when the user asks for more contrast
// (`prefers-contrast: more`) or the platform forces colors. Uses the same low
// specificity as the token defaults, placed last so it wins on ties.
const HC_FOCUS = {
  [vars.a11y.focusRingWidth]: '4px',
  [vars.a11y.focusRing]: `0 0 0 2px ${vars.color.bg}, 0 0 0 6px ${vars.color.focus}`,
} as const;
globalStyle(':root, :root[data-theme], :root[data-theme][data-accent]', {
  '@media': {
    '(prefers-contrast: more)': { vars: HC_FOCUS },
    '(forced-colors: active)': { vars: HC_FOCUS },
  },
});

// ── Forced colours (t32-e7) ──────────────────────────────────────────────────
// Under `forced-colors: active` the browser paints system colours, but some
// computed values keep the author colour (Chromium leaves
// `-webkit-text-fill-color` at the theme's text colour), so a checker reads the
// Dark theme's near-white ink against the forced white Canvas. Every colour
// token becomes the matching system colour here, so author and painted colours
// agree. Placed last, on selectors as specific as the theme and accent rules.
const FORCED: Record<keyof ThemeTokens['color'], string> = {
  bg: 'Canvas',
  bgAlt: 'Canvas',
  bgSink: 'Canvas',
  surface: 'Canvas',
  selection: 'Canvas',
  signal: 'Canvas',
  scrim: 'Canvas',
  border: 'CanvasText',
  borderStrong: 'CanvasText',
  text: 'CanvasText',
  textDim: 'CanvasText',
  accent: 'CanvasText',
  accentText: 'CanvasText',
  danger: 'CanvasText',
  success: 'CanvasText',
  warning: 'CanvasText',
  signalText: 'CanvasText',
  scrimText: 'CanvasText',
  link: 'LinkText',
  focus: 'Highlight',
};
const forcedVars: Record<string, string> = { ...legacyVars(FORCED), [LEGACY_COLOR_PROPERTIES.text]: 'CanvasText', [vars.a11y.focusRingColor]: 'Highlight' };
for (const key of Object.keys(FORCED) as (keyof ThemeTokens['color'])[]) forcedVars[vars.color[key]] = FORCED[key];
globalStyle(':root, :root[data-theme], :root[data-theme][data-accent]', {
  '@media': { '(forced-colors: active)': { vars: forcedVars } },
});

// Interface text scale also scales controls expressed in rem.
globalStyle('html', { fontSize: 'calc(16px * var(--mw-ui-scale, 1))', zoom:'var(--mw-ui-zoom, 1)', '@media':{print:{zoom:1,vars:{'--mw-ui-zoom':'1 !important'}}} });
globalStyle('body', { fontWeight: vars.weight.regular });
