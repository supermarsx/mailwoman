import { globalStyle, style } from '@vanilla-extract/css';
import { vars } from '../../../theme/contract.css.ts';

export const list = style({ display: 'grid', gap: vars.space[4], minInlineSize: 0 });

export const toolbar = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'space-between',
  alignItems: 'end',
  gap: vars.space[3],
  minInlineSize: 0,
});

export const search = style({
  display: 'grid',
  gap: vars.space[1],
  flex: '1 1 14rem',
  maxInlineSize: '24rem',
  minInlineSize: 0,
  margin: 0,
});
globalStyle(`${search} input[type="search"]`, { inlineSize: '100%', minInlineSize: 0 });
globalStyle(`${search} > label`, { fontSize: '0.8rem', color: vars.color.textDim });

export const createActions = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[2],
  minInlineSize: 0,
});

export const table = style({
  border: `${vars.border.hair} solid ${vars.color.border}`,
  borderRadius: vars.radius.md,
  minInlineSize: 0,
});
globalStyle(`${table} :is(th, td)`, { paddingInline: vars.space[3], verticalAlign: 'middle' });
globalStyle(`${table} tbody tr:last-child > td`, { borderBlockEnd: 'none' });

export const domainLink = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[2],
  maxInlineSize: '100%',
  minInlineSize: 0,
  minBlockSize: vars.a11y.touchTarget,
  color: vars.color.text,
  fontWeight: vars.weight.medium,
  textDecoration: 'none',
  overflowWrap: 'anywhere',
  borderRadius: vars.radius.sm,
  selectors: {
    '&:hover': { color: vars.color.link, textDecoration: 'underline', textUnderlineOffset: '0.2em' },
    '&:focus-visible': { outline: 'none', boxShadow: vars.a11y.focusRing },
  },
  '@media': {
    '(forced-colors: active)': {
      selectors: { '&:focus-visible': { outline: `${vars.a11y.focusRingWidth} solid Highlight` } },
    },
  },
});
globalStyle(`${domainLink} > svg`, { flexShrink: 0, color: vars.color.textDim });

export const secondary = style({ color: vars.color.textDim, fontSize: '0.8rem', lineHeight: 1.4 });
export const preference = style([secondary, { fontWeight: vars.weight.medium }]);

export const status = style({
  display: 'flex',
  alignItems: 'start',
  flexDirection: 'column',
  gap: vars.space[1],
});

export const statusBadge = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[1],
  paddingBlock: '2px',
  paddingInline: vars.space[2],
  border: `${vars.border.hair} solid ${vars.color.border}`,
  borderRadius: vars.radius.sm,
  background: vars.color.bgAlt,
  color: vars.color.text,
  fontSize: '0.78rem',
  selectors: {
    '&::before': {
      content: "''",
      inlineSize: '0.4rem',
      blockSize: '0.4rem',
      flexShrink: 0,
      borderRadius: '50%',
      background: vars.color.textDim,
    },
    '&[data-enabled="true"]::before': { background: vars.color.success },
  },
});

export const aliases = style({
  margin: 0,
  padding: 0,
  listStyle: 'none',
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[1],
  minInlineSize: 0,
  overflowWrap: 'anywhere',
});
globalStyle(`${aliases} li`, {
  minInlineSize: 0,
  paddingInline: vars.space[2],
  paddingBlock: '2px',
  borderRadius: vars.radius.sm,
  background: vars.color.bgAlt,
  color: vars.color.textDim,
  fontSize: '0.78rem',
});

export const connection = style({ minInlineSize: 0 });
globalStyle(`${connection} > summary`, { cursor: 'pointer', lineHeight: 1.5 });

export const protocols = style({
  display: 'inline-flex',
  flexWrap: 'wrap',
  gap: vars.space[1],
  marginInlineEnd: vars.space[2],
  verticalAlign: 'middle',
});
globalStyle(`${protocols} > span`, {
  fontSize: '0.72rem',
  paddingInline: vars.space[1],
  background: vars.color.bgAlt,
  borderRadius: vars.radius.sm,
});

export const connectionDetail = style([secondary, {
  marginBlock: vars.space[2],
  overflowWrap: 'anywhere',
}]);

export const actions = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space[1],
});
export const rowAction = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.space[1],
  minInlineSize: vars.a11y.touchTarget,
  minBlockSize: vars.a11y.touchTarget,
  fontSize: '0.8rem',
  textAlign: 'start',
  selectors: {
    [`${table} &`]: { inlineSize: vars.a11y.touchTarget, padding: 0 },
  },
});
globalStyle(`${rowAction} svg`, { flexShrink: 0 });
globalStyle(`${table} ${rowAction} > span`, { display: 'none' });

export const cards = style({ padding: 0, margin: 0, listStyle: 'none', display: 'grid', gap: vars.space[2] });
export const card = style({
  display: 'grid',
  gap: vars.space[2],
  minInlineSize: 0,
  padding: vars.space[3],
  border: `${vars.border.hair} solid ${vars.color.border}`,
  borderRadius: vars.radius.md,
  background: vars.color.surface,
});
export const cardHeader = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: vars.space[1],
  minInlineSize: 0,
});
globalStyle(`${cardHeader} > ${status}`, { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' });
export const cardFields = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 10rem), 1fr))',
  gap: vars.space[2],
  margin: 0,
});
globalStyle(`${cardFields} > div`, { minInlineSize: 0 });
globalStyle(`${cardFields} dt`, {
  fontSize: '0.78rem',
  fontWeight: vars.weight.medium,
  marginBlockEnd: vars.space[1],
  color: vars.color.textDim,
});
globalStyle(`${cardFields} dd`, { margin: 0, minInlineSize: 0 });
globalStyle(`${card} > ${actions}`, {
  borderBlockStart: `${vars.border.hair} solid ${vars.color.border}`,
  paddingBlockStart: vars.space[1],
});
