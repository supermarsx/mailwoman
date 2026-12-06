// Styles of the composer's attachment list (ComposeAttachments.tsx, AttachmentRow.tsx)
// and of its Properties dialog. Existing theme tokens only.
import { style } from '@vanilla-extract/css';
import { vars } from '../../../theme/contract.css.ts';

const forced = '(forced-colors: active)';
const coarse = '(pointer: coarse)';
const fine = '(hover: hover) and (pointer: fine)';
/** Touch target on a coarse pointer (WCAG 2.5.5). */
const COARSE_TARGET = '44px';
const accentWash = `color-mix(in srgb, ${vars.color.accent} 12%, ${vars.color.bgAlt})`;
const ring = { outline: `${vars.a11y.focusRingWidth} solid ${vars.color.focus}`, outlineOffset: '1px' } as const;

export const root = style({ display: 'grid', gap: vars.space[1], minInlineSize: 0, margin: `${vars.space[1]} 0` });

// ── Summary line ─────────────────────────────────────────────────────────────

export const summary = style({
  display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: `${vars.space[1]} ${vars.space[3]}`,
  minInlineSize: 0, fontSize: '0.875em', color: vars.color.textDim,
});
export const summaryText = style({ fontVariantNumeric: 'tabular-nums' });
/** Near or over the message limit: an icon and words, never colour alone. */
export const limitNote = style({
  display: 'inline-flex', alignItems: 'center', gap: vars.space[1], color: vars.color.text, fontWeight: vars.weight.medium,
  selectors: {
    '[data-limit="near"] &': { color: vars.color.warning },
    '[data-limit="over"] &': { color: vars.color.danger },
  },
  '@media': { [forced]: { color: 'CanvasText' } },
});
export const selectedNote = style({ display: 'inline-flex', alignItems: 'center', gap: vars.space[2], color: vars.color.text, fontVariantNumeric: 'tabular-nums' });
export const summaryActions = style({ display: 'inline-flex', alignItems: 'center', gap: vars.space[1], marginInlineStart: 'auto' });
export const control = style({
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: vars.space[1], flex: 'none',
  minInlineSize: vars.a11y.touchTarget, minBlockSize: vars.a11y.touchTarget,
  ':focus-visible': ring,
  '@media': { [coarse]: { minInlineSize: COARSE_TARGET, minBlockSize: COARSE_TARGET }, [forced]: { border: '1px solid ButtonText' } },
});

// ── The list ─────────────────────────────────────────────────────────────────

export const list = style({
  display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: vars.space[1],
  listStyle: 'none', margin: 0, padding: '2px', minInlineSize: 0, maxBlockSize: '7rem', overflow: 'auto',
  selectors: {
    // List view: one row per file, at most ten rows before the list scrolls.
    '[data-view="list"] &': { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', alignItems: 'stretch', maxBlockSize: 'calc(10 * 2.25rem)' },
  },
  '@media': { [coarse]: { selectors: { '[data-view="list"] &': { maxBlockSize: `calc(10 * (${COARSE_TARGET} + 2px))` } } } },
});
export const row = style({
  position: 'relative', display: 'inline-flex', alignItems: 'center', gap: vars.space[1],
  boxSizing: 'border-box', maxInlineSize: '100%', minInlineSize: 0, padding: `1px ${vars.space[2]}`,
  border: `${vars.border.hair} solid ${vars.color.border}`, borderRadius: vars.radius.sm, background: vars.color.bgAlt, color: vars.color.text,
  cursor: 'default',
  selectors: {
    '&:hover': { borderColor: vars.color.accent },
    '&:focus-visible': ring,
    '&:focus-within': { borderColor: vars.color.accent },
    // Selected: a wash, a thicker start edge and the ticked box, so it does not rest on colour alone.
    '&[data-selected="true"]': { background: accentWash, borderColor: vars.color.accent, boxShadow: `inset 3px 0 0 ${vars.color.accent}` },
    '[dir="rtl"] &[data-selected="true"]': { boxShadow: `inset -3px 0 0 ${vars.color.accent}` },
    '&[data-dragging="true"]': { opacity: 0.55 },
    // Where a dragged row would land: a bar on that edge of the hovered row.
    '&[data-drop="before"]::before, &[data-drop="after"]::after': {
      content: '""', position: 'absolute', insetBlock: '-2px', inlineSize: '3px', background: vars.color.accent, borderRadius: '2px', pointerEvents: 'none',
    },
    '&[data-drop="before"]::before': { insetInlineStart: '-4px' },
    '&[data-drop="after"]::after': { insetInlineEnd: '-4px' },
    '[data-view="list"] &': { display: 'flex', inlineSize: '100%' },
    '[data-view="list"] &[data-drop="before"]::before, [data-view="list"] &[data-drop="after"]::after': { insetBlock: 'auto', insetInline: 0, inlineSize: 'auto', blockSize: '3px' },
    '[data-view="list"] &[data-drop="before"]::before': { insetBlockStart: '-3px' },
    '[data-view="list"] &[data-drop="after"]::after': { insetBlockEnd: '-3px' },
    '&[data-over="true"]': { borderColor: vars.color.danger },
  },
  '@media': {
    [coarse]: { minBlockSize: COARSE_TARGET },
    [forced]: {
      border: '1px solid ButtonText',
      selectors: {
        '&[data-selected="true"]': { outline: '2px solid Highlight', outlineOffset: '-3px', boxShadow: 'none', background: 'Canvas' },
        '&[data-drop="before"]::before, &[data-drop="after"]::after': { background: 'Highlight', forcedColorAdjust: 'none' },
        '&[data-over="true"]': { borderStyle: 'dashed' },
      },
    },
  },
});
export const grip = style({
  display: 'inline-flex', flex: 'none', color: vars.color.textDim, cursor: 'grab',
  '@media': { [coarse]: { display: 'none' } },
});
/** The selection box. On a fine pointer it shows on hover, on focus and while anything is selected; on a coarse pointer always. */
export const check = style({
  flex: 'none', margin: 0, inlineSize: '1rem', blockSize: '1rem', accentColor: vars.color.accent,
  ':focus-visible': ring,
  '@media': {
    [fine]: {
      opacity: 0,
      selectors: {
        [`${row}:hover &, ${row}:focus-within &, &:checked, [data-selecting="true"] &`]: { opacity: 1 },
      },
    },
    [coarse]: { inlineSize: '1.375rem', blockSize: '1.375rem' },
  },
});
export const typeIcon = style({ display: 'inline-flex', flex: 'none', color: vars.color.textDim });
/** The name alone in its own element; it gives way first when the row is narrow. */
export const name = style({
  flex: '0 1 auto', minInlineSize: '3ch', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', unicodeBidi: 'isolate',
  selectors: { '[data-view="list"] &': { flex: '1 1 auto' } },
});
/** Declared type, a column of the list view only. */
export const type = style({
  display: 'none', flex: 'none', inlineSize: '9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: vars.color.textDim, unicodeBidi: 'isolate',
  selectors: { '[data-view="list"] &': { display: 'block' } },
  '@media': { '(max-width: 40rem)': { selectors: { '[data-view="list"] &': { display: 'none' } } } },
});
/** Never truncated: the name ellipsises, the size does not. */
export const size = style({
  flex: 'none', whiteSpace: 'nowrap', color: vars.color.textDim, fontSize: '0.875em', fontVariantNumeric: 'tabular-nums', unicodeBidi: 'isolate',
  selectors: { '[data-view="list"] &': { minInlineSize: '5.5rem', textAlign: 'end' } },
});
export const overMark = style({ display: 'inline-flex', flex: 'none', color: vars.color.danger, '@media': { [forced]: { color: 'CanvasText' } } });
export const rowButtons = style({ display: 'inline-flex', alignItems: 'center', flex: 'none' });

// ── Rename ───────────────────────────────────────────────────────────────────

export const rename = style({ display: 'grid', gap: vars.space[1], flex: '1 1 14rem', minInlineSize: '8rem' });
export const renameInput = style({
  boxSizing: 'border-box', inlineSize: '100%', minBlockSize: vars.a11y.touchTarget, padding: `1px ${vars.space[2]}`,
  font: 'inherit', color: vars.color.text, background: vars.color.surface,
  border: `${vars.border.rule} solid ${vars.color.borderStrong}`, borderRadius: vars.radius.sm, unicodeBidi: 'plaintext',
  ':focus-visible': ring,
  selectors: { '&[aria-invalid="true"]': { borderColor: vars.color.danger } },
  '@media': { [coarse]: { minBlockSize: COARSE_TARGET }, [forced]: { borderColor: 'CanvasText' } },
});
export const renameNote = style({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: vars.space[2], margin: 0, fontSize: '0.875em', lineHeight: 1.4, whiteSpace: 'normal' });
export const renameError = style([renameNote, { color: vars.color.danger, fontWeight: vars.weight.medium, '@media': { [forced]: { color: 'CanvasText' } } }]);

// ── Properties dialog ────────────────────────────────────────────────────────

export const properties = style({ display: 'grid', gap: vars.space[4], minInlineSize: 0, padding: vars.space[4] });
export const facts = style({
  display: 'grid', gridTemplateColumns: 'minmax(8rem, max-content) minmax(0, 1fr)', gap: `${vars.space[2]} ${vars.space[4]}`, margin: 0,
  '@media': { '(max-width: 30rem)': { gridTemplateColumns: 'minmax(0, 1fr)', rowGap: 0 } },
});
export const factLabel = style({ margin: 0, color: vars.color.textDim });
export const factValue = style({
  margin: 0, minInlineSize: 0, overflowWrap: 'anywhere',
  '@media': { '(max-width: 30rem)': { marginBlockEnd: vars.space[2] } },
});
export const factName = style({ unicodeBidi: 'isolate', fontWeight: vars.weight.medium });
export const factNote = style({ display: 'flex', alignItems: 'flex-start', gap: vars.space[1], margin: `${vars.space[1]} 0 0`, fontWeight: vars.weight.medium });
export const fileList = style({ display: 'grid', gap: vars.space[1], listStyle: 'none', margin: 0, padding: 0, maxBlockSize: '14rem', overflow: 'auto' });
export const fileListRow = style({ display: 'flex', gap: vars.space[3], justifyContent: 'space-between', minInlineSize: 0 });
export const fileListName = style({ minInlineSize: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', unicodeBidi: 'isolate' });
export const dialogActions = style({ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: vars.space[2] });
export const dialogButton = style({
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: vars.space[2], minBlockSize: vars.a11y.touchTarget,
  ':focus-visible': ring,
  '@media': { [coarse]: { minBlockSize: COARSE_TARGET }, [forced]: { border: '1px solid ButtonText' } },
});
export const inlineButton = style([dialogButton, { marginInlineStart: vars.space[2] }]);
