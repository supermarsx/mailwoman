// Styles of the checksum block (ChecksumSection.tsx).
import { style } from '@vanilla-extract/css';
import { vars } from '../../theme/contract.css.ts';

const forced = '(forced-colors: active)';
/** The section is the query container: below this width the value shows two groups per line. */
const narrow = '(max-width: 22rem)';

export const section = style({
  display: 'grid', gap: vars.space[3], minInlineSize: 0, containerType: 'inline-size',
  paddingBlockStart: vars.space[3], borderBlockStart: `${vars.border.hair} solid ${vars.color.border}`,
  '@media': { [forced]: { borderColor: 'CanvasText' } },
});
export const heading = style({ margin: 0, fontSize: '1rem', fontWeight: vars.weight.bold, lineHeight: 1.4 });
export const explanation = style({ margin: 0, color: vars.color.textDim, lineHeight: 1.5 });
export const hint = style({ margin: 0, lineHeight: 1.5 });

export const valueRow = style({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: `${vars.space[2]} ${vars.space[4]}`, minInlineSize: 0 });
export const value = style({
  display: 'grid', gridTemplateColumns: 'repeat(4, max-content)', gap: `${vars.space[1]} ${vars.space[3]}`,
  margin: 0, fontFamily: vars.font.mono, fontSize: '0.95em', lineHeight: 1.5,
  unicodeBidi: 'isolate', userSelect: 'all', minInlineSize: 0,
  '@container': { [narrow]: { gridTemplateColumns: 'repeat(2, max-content)' } },
});
export const published = style([value, { color: vars.color.textDim }]);
/** The first group that differs between the two values: marked by an outline and an underline, not by colour alone. */
export const differs = style({
  background: 'transparent', color: 'inherit', fontWeight: vars.weight.bold,
  textDecoration: 'underline', textDecorationThickness: '2px', textUnderlineOffset: '3px',
  outline: `2px solid ${vars.color.danger}`, outlineOffset: '2px',
  '@media': { [forced]: { outlineColor: 'Highlight', forcedColorAdjust: 'none', color: 'CanvasText', background: 'Canvas' } },
});

export const actions = style({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: vars.space[2] });
export const button = style({
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: vars.space[2],
  minBlockSize: vars.a11y.touchTarget, maxInlineSize: '100%',
  ':focus-visible': { outline: `${vars.a11y.focusRingWidth} solid ${vars.color.focus}`, outlineOffset: '2px' },
  '@media': { [forced]: { border: '1px solid ButtonText' } },
});

export const progressRow = style({ display: 'grid', gap: vars.space[2], minInlineSize: 0, flex: '1 1 14rem' });
export const progress = style({ inlineSize: '100%', blockSize: '0.75rem', accentColor: vars.color.accent });
export const progressText = style({ margin: 0, color: vars.color.textDim, fontVariantNumeric: 'tabular-nums' });

export const compare = style({ display: 'grid', gap: vars.space[2], minInlineSize: 0 });
export const compareLabel = style({ fontWeight: vars.weight.medium });
export const compareInput = style({
  boxSizing: 'border-box', inlineSize: '100%', minBlockSize: vars.a11y.touchTarget,
  padding: `${vars.space[2]} ${vars.space[3]}`, fontFamily: vars.font.mono, fontSize: '0.95em',
  color: vars.color.text, background: vars.color.surface,
  border: `${vars.border.rule} solid ${vars.color.borderStrong}`, borderRadius: vars.radius.sm,
  unicodeBidi: 'isolate',
  ':focus-visible': { outline: `${vars.a11y.focusRingWidth} solid ${vars.color.focus}`, outlineOffset: '2px' },
  '@media': { [forced]: { borderColor: 'CanvasText' } },
});

export const status = style({ display: 'grid', gap: vars.space[2], minBlockSize: '1.5em', minInlineSize: 0 });
export const result = style({
  display: 'flex', alignItems: 'flex-start', gap: vars.space[2], margin: 0, lineHeight: 1.5,
  padding: `${vars.space[2]} ${vars.space[3]}`, border: `${vars.border.rule} solid ${vars.color.border}`, borderRadius: vars.radius.sm,
  '@media': { [forced]: { borderColor: 'CanvasText' } },
});
export const resultMatch = style([result, { borderColor: vars.color.success, fontWeight: vars.weight.bold }]);
export const resultMismatch = style([result, { borderColor: vars.color.danger, borderInlineStartWidth: '5px', fontWeight: vars.weight.bold }]);
export const resultNeutral = style([result, { color: vars.color.textDim }]);
export const resultIcon = style({ flexShrink: 0, inlineSize: '1.25rem', blockSize: '1.25rem', marginBlockStart: '0.125rem' });
export const publishedLabel = style({ margin: 0, color: vars.color.textDim });
export const note = style({ margin: 0, color: vars.color.textDim });
