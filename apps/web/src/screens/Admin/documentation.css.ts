import { globalStyle, style } from '@vanilla-extract/css';
import { vars } from '../../theme/contract.css.ts';

export const root = style({ minInlineSize: 0 });
export const header = style({ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: vars.space[3], marginBlockEnd: vars.space[4] });
globalStyle(`${header} h1`, { margin: 0 });
export const layout = style({
  display: 'grid', gridTemplateColumns: 'minmax(15rem, 21rem) minmax(0, 1fr)', gap: vars.space[5], alignItems: 'start',
  '@media': { 'screen and (max-width: 930px)': { gridTemplateColumns: 'minmax(0, 1fr)' } },
});
export const sidebar = style({ display: 'grid', minInlineSize: 0, gap: vars.space[2], position: 'sticky', insetBlockStart: vars.space[4],
  '@media': { 'screen and (max-width: 930px)': { position: 'static' } },
});
export const search = style({
  padding: `${vars.space[2]} ${vars.space[3]}`, minInlineSize: 0, font: 'inherit', color: vars.color.text, background: vars.color.bg,
  border: `${vars.border.hair} solid ${vars.color.borderStrong}`, borderRadius: vars.radius.md,
});
export const navigation = style({
  display: 'grid', gridTemplateColumns:'minmax(0, 1fr)', gap: vars.space[3], padding: vars.space[2], overflow: 'auto', overscrollBehavior: 'contain',
  maxBlockSize: 'min(70vh, 38rem)', border: `${vars.border.hair} solid ${vars.color.borderStrong}`, borderRadius: vars.radius.md,
  '@media': { 'screen and (max-width: 930px)': { maxBlockSize: '16rem' } },
});
export const groupHeading = style({ margin: `${vars.space[1]} ${vars.space[2]}`, fontSize: '0.95rem', fontWeight: vars.weight.bold, textTransform: 'capitalize' });
export const links = style({ listStyle: 'none', margin: 0, padding: 0 });
globalStyle(`${links} a`, { display: 'block', padding: `${vars.space[1]} ${vars.space[2]}`, borderRadius: vars.radius.md });
globalStyle(`${links} a[aria-current="page"]`, { background: vars.color.bgAlt, color: vars.color.text, fontWeight: vars.weight.bold });
export const article = style({ minInlineSize: 0, maxInlineSize: '78ch', lineHeight: 1.65, overflowWrap: 'anywhere' });
globalStyle(`${article} > :first-child`, { marginBlockStart: 0 });
globalStyle(`${article} [data-manual-anchor]`, { scrollMarginBlockStart: vars.space[4] });
globalStyle(`${article} pre`, { padding: vars.space[3], overflowX: 'auto', overscrollBehaviorInline: 'contain', background: vars.color.bgAlt, borderRadius: vars.radius.md });
globalStyle(`${article} :not(pre) > code`, { paddingInline: vars.space[1], background: vars.color.bgAlt, borderRadius: vars.radius.sm });
globalStyle(`${article} img`, { display: 'block', maxInlineSize: '100%', blockSize: 'auto', marginBlock: vars.space[3] });
globalStyle(`${article} table`, { display: 'block', borderCollapse: 'collapse', overflowX: 'auto', maxInlineSize: '100%' });
globalStyle(`${article} :is(th, td)`, { padding: vars.space[2], border: `${vars.border.hair} solid ${vars.color.borderStrong}`, textAlign: 'start' });
globalStyle(`${article} blockquote`, { borderInlineStart: `${vars.border.heavy} solid ${vars.color.borderStrong}`, paddingInlineStart: vars.space[3], marginInlineStart: 0 });
export const outline = style({ padding:vars.space[2], background:vars.color.bgAlt, borderRadius:vars.radius.md });
globalStyle(`${outline} summary`, { cursor:'pointer', fontWeight:vars.weight.bold });
globalStyle(`${outline} li[data-nested="true"]`, { paddingInlineStart:vars.space[3], fontSize:'.93em' });
export const results = style({ listStyle:'none', padding:0, margin:0, minInlineSize:0 });
globalStyle(`${results} a`, {
  display:'grid', gap:vars.space[1], padding:vars.space[2], color:vars.color.text,
  textDecoration:'none', lineHeight:1.45, fontSize:'.9rem', overflowWrap:'anywhere',
  borderBlockStart:`${vars.border.hair} solid ${vars.color.border}`,
});
globalStyle(`${results} small`, { color:vars.color.textDim, fontWeight:vars.weight.bold });
globalStyle(`${results} a:is(:hover,:focus-visible,[aria-current]), ${outline} a[aria-current]`, { background:vars.color.bgAlt });
globalStyle(`${results} mark, ${article} [data-current-item]`, {
  background:'color-mix(in srgb, currentColor 14%, transparent)', color:'inherit',
  outline:`${vars.border.hair} solid ${vars.color.borderStrong}`, outlineOffset:'1px',
});
globalStyle(`${results} mark`, { fontWeight:vars.weight.bold, outline:'none' });
globalStyle(`${article} tr[data-current-item] td`, { background:'color-mix(in srgb, currentColor 12%, transparent)' });
globalStyle(`${navigation} > section`, { minInlineSize:0, overflowWrap:'anywhere' });
