import { style, globalStyle } from '@vanilla-extract/css';
import { vars } from '../../../theme/contract.css.ts';

export const dialogForm = style({ width: 'min(34rem, 100%)' });
globalStyle(`${dialogForm} .mw-insert-actions`, { display: 'flex', justifyContent: 'flex-end', gap: vars.space[2] });
globalStyle(`${dialogForm} .mw-insert-row`, { display: 'flex', gap: vars.space[2], flexWrap: 'wrap', alignItems: 'end' });
globalStyle(`${dialogForm} .mw-insert-row > *`, { flex: '1 1 8rem', minWidth: 0 });
globalStyle(`${dialogForm} .mw-insert-check`, { display: 'flex', flexDirection: 'row', alignItems: 'center', gap: vars.space[2] });
globalStyle(`${dialogForm} .mw-insert-check input:not([type='checkbox'], [type='radio'])`, { width: 'auto' });
globalStyle(`${dialogForm} .mw-insert-warn`, { margin: 0, fontSize: '.8rem', color: vars.color.warning });
globalStyle(`${dialogForm} .mw-insert-preview`, { border: `1px solid ${vars.color.border}`, borderRadius: vars.radius.sm, padding: vars.space[2], overflow: 'auto', maxHeight: '12rem', background: '#ffffff', color: '#222222' });
globalStyle(`${dialogForm} .mw-insert-grid`, { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(5.5rem, 1fr))', gap: vars.space[2], maxHeight: '18rem', overflow: 'auto' });
globalStyle(`${dialogForm} .mw-insert-thumb`, { display: 'grid', gap: '.2rem', padding: '.25rem', border: `2px solid transparent`, borderRadius: vars.radius.sm, background: 'transparent', cursor: 'pointer', font: 'inherit', color: 'inherit', textAlign: 'start' });
globalStyle(`${dialogForm} .mw-insert-thumb[aria-pressed="true"]`, { borderColor: vars.color.accent });
globalStyle(`${dialogForm} .mw-insert-thumb img`, { width: '100%', height: '4.5rem', objectFit: 'cover', borderRadius: vars.radius.sm, background: vars.color.surface });
globalStyle(`${dialogForm} .mw-insert-thumb span`, { fontSize: '.7rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' });

globalStyle(`${dialogForm} h2`, { margin: 0, fontSize: '1rem' });
globalStyle(`${dialogForm} p`, { margin: 0 });
globalStyle(`${dialogForm} .mw-insert-note`, { fontSize: '.8rem', color: 'inherit' });
globalStyle(`${dialogForm} .mw-insert-list`, { listStyle: 'none', margin: 0, padding: 0, maxHeight: '9rem', overflow: 'auto' });
globalStyle(`${dialogForm} .mw-insert-option`, { width: '100%', textAlign: 'start' });
globalStyle(`${dialogForm} .mw-insert-thumb-ph`, { height: '4.5rem', display: 'grid', placeItems: 'center' });
globalStyle(`${dialogForm} .mw-insert-fieldset`, { border: 0, padding: 0, margin: 0 });
globalStyle(`${dialogForm} .mw-insert-fieldset legend`, { fontSize: '.8rem', padding: 0 });
globalStyle(`${dialogForm} .mw-insert-swatches`, { gap: '4px' });
// More specific than the generic insert-row flex rule; colors stay reactive.
globalStyle(`${dialogForm} .mw-insert-swatches > button`, { flex: '0 0 1.6rem', width: '1.6rem', height: '1.6rem', borderRadius: vars.radius.sm });
globalStyle(`${dialogForm} .mw-insert-custom`, { flex: '0 0 2rem', width: '2rem', padding: 0 });

export const pictureLabel = style({ fontWeight: 'var(--weight-bold)', cursor: 'pointer' });

export const cropDialogBox = style({ position: 'relative', alignSelf: 'start', maxHeight: '18rem', overflow: 'hidden', touchAction: 'none', cursor: 'crosshair', userSelect: 'none' });
globalStyle(`${cropDialogBox} img`, { display: 'block', maxWidth: '100%', maxHeight: '18rem', userSelect: 'none' });
globalStyle(`${cropDialogBox} .mw-crop-sel`, { position: 'absolute', boxSizing: 'border-box', border: '2px solid #ffffff', outline: '1px solid #000000', boxShadow: '0 0 0 9999px rgba(0,0,0,.45)', pointerEvents: 'none' });

export const symbolGrid = style({ display: 'grid', gridTemplateColumns: 'repeat(8, 2rem)', gap: '2px', padding: '4px' });

export const shapeGallery = style({ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: vars.space[1] });
globalStyle(`${shapeGallery} button`, { display: 'grid', placeItems: 'center', padding: '.25rem', border: `1px solid ${vars.color.border}`, borderRadius: vars.radius.sm, background: vars.color.bg, cursor: 'pointer' });
globalStyle(`${shapeGallery} button[aria-pressed="true"]`, { borderColor: vars.color.accent, outline: `2px solid ${vars.color.accent}` });

export const dropOverlay = style({
  position: 'fixed', inset: 0, zIndex: 1400, display: 'grid', placeItems: 'center', padding: vars.space[4],
  background: vars.color.scrim, pointerEvents: 'none',
});
export const dropCard = style({
  display: 'grid', gap: vars.space[2], justifyItems: 'center', textAlign: 'center', padding: vars.space[5],
  border: `3px dashed ${vars.color.accent}`, borderRadius: vars.radius.md, background: vars.color.bg, color: vars.color.text,
  maxWidth: 'min(32rem, 100%)', boxShadow: vars.elevation[2],
});
globalStyle(`${dropCard} p`, { margin: 0 });
globalStyle(`${dropCard} button`, { pointerEvents: 'auto' });
globalStyle(`${dropCard} .mw-drop-note`, { fontSize: '.85rem', color: vars.color.textDim });
globalStyle(`${dropCard} .mw-drop-bad`, { fontSize: '.85rem', color: vars.color.warning });
