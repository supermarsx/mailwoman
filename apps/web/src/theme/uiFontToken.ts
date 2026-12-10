// The interface font setting (t101).
//
// Each font setting (the webmail's Settings > Appearance, the console's My
// preferences) writes its stack to the inline `--mw-ui-font` custom property on
// `:root`, or removes it for the theme's own face. The packs bind `vars.font.ui`
// to `var(--mw-ui-font, <pack face>)`, so every rule that uses the token follows
// the setting: the body, and the surfaces that restate the token on their own
// root (the console frame and sign-in gate, Settings, the modules) and so would
// otherwise pin the pack's face over the inherited one.
import type { ThemeTokens } from './tokens.ts';
import { vars } from './contract.css.ts';

/** The inline override the font settings write on `:root`. */
export const UI_FONT_PROPERTY = '--mw-ui-font';
export const UI_FONT_PRESET_WEIGHT = '--mw-ui-preset-font-weight';
/**
 * Text colour. A pack binds text to `var(--mw-ui-text-active, <pack text>)`, so
 * with no text setting the computed value is the pack's own colour, not a
 * `color-mix()` that only repeats it at 100%. A text colour or the low-contrast
 * setting writes `--mw-ui-text-active: var(--mw-ui-text-mixed)` on `:root`;
 * `--mw-ui-text-mixed` is the pack's mix of the chosen colour (or its own) with
 * its background at `--mw-ui-text-mix`.
 */
export const UI_TEXT_ACTIVE_PROPERTY = '--mw-ui-text-active';
export const UI_TEXT_MIXED_PROPERTY = '--mw-ui-text-mixed';
/** The mix a pack publishes for the text settings to switch on. */
export function textMix(text: string, bg: string): string {
  return `color-mix(in srgb, var(--mw-ui-text-color, ${text}) var(--mw-ui-text-mix, 100%), ${bg})`;
}
/** The text value a pack binds: its own colour unless a text setting is on. */
export function textToken(text: string): string {
  return `var(${UI_TEXT_ACTIVE_PROPERTY}, ${text})`;
}
/** A selected UI surface keeps normal text readable; text selection uses ink. */
export const UI_SELECTION_ACCENT_PERCENT = 16;

/** The token values a pack binds: its own, with the UI face behind the override. */
export function emittedThemeTokens(tokens: ThemeTokens): ThemeTokens {
  return { ...tokens,
    color: {...tokens.color,
      text: textToken(tokens.color.text),
      focus: vars.color.accent,
      selection: `color-mix(in srgb, ${vars.color.accent} ${UI_SELECTION_ACCENT_PERCENT}%, ${vars.color.bg})`,
    },
    a11y: {...tokens.a11y, focusRingColor: vars.color.accent, focusRing: `0 0 0 2px ${vars.color.bg}, 0 0 0 5px ${vars.color.accent}`},
    weight: {...tokens.weight, regular: `var(--mw-ui-font-weight, var(${UI_FONT_PRESET_WEIGHT}, ${tokens.weight.regular}))`, medium: `var(--mw-ui-medium-weight, ${tokens.weight.medium})`, bold: `var(--mw-ui-bold-weight, ${tokens.weight.bold})`, heavy: `var(--mw-ui-heavy-weight, ${tokens.weight.heavy})`},
    font: { ...tokens.font, ui: `var(${UI_FONT_PROPERTY}, ${tokens.font.ui})` } };
}
