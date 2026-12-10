import { globalStyle, style } from '@vanilla-extract/css';
import { vars } from '../../theme/contract.css.ts';

export const split = style({ display: 'inline-flex', alignItems: 'stretch', blockSize: '100%' });
export const triggerLabel = style({
  display: 'inline-flex', alignItems: 'center', gap: vars.space[1], maxInlineSize: '100%',
});
globalStyle(`${triggerLabel} > svg`, { inlineSize: '.75em', blockSize: '.75em', flexShrink: 0 });
export const menu = style({
  inlineSize: 'min(20rem, calc(100vw / var(--mw-ui-zoom, 1) - 2rem))',
  maxBlockSize: 'calc(70vh / var(--mw-ui-zoom, 1))', overflow: 'auto',
});
export const heading = style({ margin: 0, padding: '.35rem .6rem .1rem', fontSize: '.72rem', fontWeight: 'var(--weight-bold)', opacity: 0.75 });
export const rule = style({ margin: '.25rem 0', border: 0, borderTop: `1px solid ${vars.color.border}` });
export const choice = style({ display: 'grid', gridTemplateColumns: '1rem 1fr auto', alignItems: 'center', columnGap: '.4rem', width: '100%', textAlign: 'start' });
export const preview = style({ gridColumn: '2 / 4', fontSize: '.72rem', opacity: 0.7, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' });
export const badge = style({ fontSize: '.68rem', padding: '0 .35rem', borderRadius: vars.radius.sm, border: `1px solid ${vars.color.border}` });
export const chip = style({ display: 'flex', alignItems: 'center', gap: '.5rem', padding: '.25rem .5rem', fontSize: '.8rem', border: `1px solid ${vars.color.border}`, borderRadius: vars.radius.sm });
export const dialogBody = style({ display: 'grid', gridTemplateColumns: 'minmax(11rem, 14rem) 1fr', gap: vars.space[3], minHeight: '22rem', width: 'min(60rem, calc(92vw / var(--mw-ui-zoom, 1)))' });
export const list = style({ listStyle: 'none', margin: 0, padding: 0, overflow: 'auto', maxHeight: 'calc(60vh / var(--mw-ui-zoom, 1))' });
export const row = style({ display: 'grid', gap: '.1rem', width: '100%', textAlign: 'start' });
export const editorPane = style({ minWidth: 0, overflow: 'auto', maxHeight: 'calc(70vh / var(--mw-ui-zoom, 1))' });

export const scrim=style({position:'fixed',inset:0,zIndex:2000,background:vars.color.scrim,display:'grid',placeItems:'center',padding:'1rem'});
export const manager=style({background:vars.color.surface,borderRadius:vars.radius.sm,padding:'1rem',width:'min(64rem,calc(96vw / var(--mw-ui-zoom, 1)))',maxHeight:'calc(90vh / var(--mw-ui-zoom, 1))',overflow:'auto'});
