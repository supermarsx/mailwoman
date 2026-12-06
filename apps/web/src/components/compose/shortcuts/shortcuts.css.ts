// Styles of the shortcut layer's own surfaces: the find and replace bar, the
// status line and the shortcuts help table. Logical properties throughout, so
// the bar and the dialog mirror under dir=rtl.

import { globalStyle, style } from '@vanilla-extract/css';
import { vars } from '../../../theme/contract.css.ts';

export const bar = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space[1],
  paddingBlock: vars.space[1],
  paddingInline: vars.space[2],
  borderBlockEnd: `1px solid ${vars.color.border}`,
  background: vars.color.bg,
  color: vars.color.text,
});
globalStyle(`${bar} input[type="text"], ${bar} input[type="search"]`, { minInlineSize: '8rem', flex: '1 1 8rem' });
globalStyle(`${bar} label`, { display: 'inline-flex', alignItems: 'center', gap: vars.space[1] });

export const count = style({ fontSize: '.8rem', color: vars.color.textDim, minInlineSize: '6ch' });

/** The polite status line (tidy report, "format applied"). Empty most of the time. */
export const status = style({ display: 'block', fontSize: '.8rem', color: vars.color.textDim, paddingInline: vars.space[2], selectors: { '&:empty': { display: 'none' } } });

export const help = style({ display: 'grid', gap: vars.space[2], maxBlockSize: '70vh', overflowY: 'auto' });
export const helpTable = style({ inlineSize: '100%', borderCollapse: 'collapse' });
globalStyle(`${helpTable} th, ${helpTable} td`, { textAlign: 'start', paddingBlock: vars.space[1], paddingInlineEnd: vars.space[2], borderBlockEnd: `1px solid ${vars.color.border}`, verticalAlign: 'top', fontWeight: vars.weight.regular });
globalStyle(`${helpTable} caption`, { textAlign: 'start', fontWeight: vars.weight.bold, paddingBlock: vars.space[1] });
globalStyle(`${helpTable} kbd`, { display: 'inline-block', paddingInline: vars.space[1], border: `1px solid ${vars.color.borderStrong}`, borderRadius: vars.radius.sm, background: vars.color.bgSink, fontFamily: 'inherit', fontSize: '.85em', whiteSpace: 'nowrap', marginInlineEnd: vars.space[1] });
export const noKey = style({ color: vars.color.textDim });
export const note = style({ fontSize: '.8rem', color: vars.color.textDim, margin: 0 });
