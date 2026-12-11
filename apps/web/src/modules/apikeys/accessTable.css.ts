import { createContainer, globalStyle, style } from '@vanilla-extract/css';
import { vars } from '../../theme/contract.css.ts';
import { ghost, input, meta } from './styles.css.ts';

export const actions = style({ display: 'flex', flexWrap: 'wrap', gap: vars.space[2] });
export const headerAction = style({
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: vars.space[2],
});
export const filters = style({
  display: 'flex', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: vars.space[3],
});
export const types = style({
  display: 'flex', flexWrap: 'wrap', gap: vars.space[1], padding: vars.space[1],
  border: `1px solid ${vars.color.border}`, borderRadius: vars.radius.md, background: vars.color.bgAlt,
});
export const typeButton = style({
  display: 'inline-flex', alignItems: 'center', gap: vars.space[2],
  minBlockSize: vars.a11y.touchTarget, padding: `${vars.space[1]} ${vars.space[2]}`,
  color: vars.color.text, font: 'inherit', fontSize: '.85rem', cursor: 'pointer',
  border: '1px solid transparent', borderRadius: vars.radius.md, background: 'transparent',
  selectors: {
    '&:hover': { background: vars.color.surface },
    '&[aria-pressed="true"]': { background: vars.color.surface, borderColor: vars.color.borderStrong, fontWeight: vars.weight.bold },
  },
});
export const count = style([meta, {
  paddingInline: vars.space[1], minInlineSize: '1.25rem', boxSizing: 'border-box', textAlign: 'center',
  background: vars.color.bgSink, borderRadius: vars.radius.md, fontVariantNumeric: 'tabular-nums',
}]);
export const searchFilters = style({
  display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: vars.space[2], flex: '1 1 17rem',
  justifyContent: 'flex-end',
});
globalStyle(`.${searchFilters} > span`, { flex: '1 1 9rem', minInlineSize: 0, maxInlineSize: '21rem' });
export const searchInput = style({ inlineSize: '100%', minInlineSize: 0, boxSizing: 'border-box' });
export const statusFilter = style([input, { maxInlineSize: '100%', cursor: 'pointer' }]);

const tableContainer = createContainer();
const compact = `${tableContainer} (max-width: 42rem)`;
export const frame = style({
  containerName: tableContainer, containerType: 'inline-size', minInlineSize: 0,
  border: `1px solid ${vars.color.border}`, borderRadius: vars.radius.md, overflow: 'clip',
});
export const table = style({
  inlineSize: '100%', borderCollapse: 'collapse', textAlign: 'start', tableLayout: 'fixed',
  '@container': { [compact]: { display: 'block' } },
});
export const head = style({
  '@container': { [compact]: {
    position: 'absolute', inlineSize: '1px', blockSize: '1px', overflow: 'hidden', clipPath: 'inset(50%)',
  } },
});
globalStyle(`.${head} [data-key-column="identity"]`, { inlineSize: '25%' });
globalStyle(`.${head} [data-key-column="status"]`, { inlineSize: '12%' });
globalStyle(`.${head} [data-key-column="permissions"]`, { inlineSize: '23%' });
globalStyle(`.${head} [data-key-column="actions"]`, { inlineSize: '12%', textAlign: 'end' });
globalStyle(`.${table} > tbody`, { '@container': { [compact]: { display: 'block' } } });

export const row = style({
  '@container': { [compact]: {
    display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) auto',
    gridTemplateAreas: '"identity identity status" "permissions permissions permissions" "last-used expires actions"',
    alignItems: 'start', gap: vars.space[2], padding: vars.space[3],
  } },
});
export const cell = style({
  padding: `${vars.space[3]} ${vars.space[2]}`, verticalAlign: 'top', textAlign: 'start',
  fontSize: '.85rem', fontWeight: vars.weight.regular, overflowWrap: 'anywhere', minInlineSize: 0,
  selectors: {
    '&:first-child': { paddingInlineStart: vars.space[3] },
    '&:last-child': { paddingInlineEnd: vars.space[3], textAlign: 'end' },
  },
  '@container': { [compact]: { padding: 0, selectors: {
    '&:first-child': { paddingInlineStart: 0 },
    '&:last-child': { paddingInlineEnd: 0 },
    '&[data-key-column="status"]': { justifySelf: 'end' },
    '&[data-key-column="actions"]': { alignSelf: 'end' },
  } } },
});
for (const column of ['identity', 'status', 'permissions', 'last-used', 'expires', 'actions']) {
  globalStyle(`.${cell}[data-key-column="${column}"]`, { '@container': { [compact]: { gridArea: column } } });
}
export const mobileLabel = style([meta, {
  display: 'none', fontWeight: vars.weight.bold,
  '@container': { [compact]: { display: 'block', marginBlockEnd: vars.space[1] } },
}]);
export const identity = style({ display: 'flex', alignItems: 'flex-start', gap: vars.space[2], minInlineSize: 0 });
export const identityText = style({ display: 'grid', gap: vars.space[1], minInlineSize: 0 });
export const keyIcon = style({
  display: 'grid', placeItems: 'center', inlineSize: '2rem', blockSize: '2rem', flexShrink: 0,
  background: vars.color.bgAlt, color: vars.color.textDim, border: `1px solid ${vars.color.border}`, borderRadius: vars.radius.md,
});
export const badge = style({
  display: 'inline-block', padding: `2px ${vars.space[1]}`, background: vars.color.bgAlt,
  border: '1px solid currentColor', borderRadius: vars.radius.md,
  fontSize: '.75rem', fontWeight: vars.weight.bold, whiteSpace: 'normal',
});
export const statusActive = style({ color: vars.color.success });
export const statusExpired = style({ color: vars.color.warning });
export const statusRevoked = style({ color: vars.color.danger });
export const date = style({ display: 'grid', gap: vars.space[1] });
export const permissionSummary = style({ cursor: 'pointer', lineHeight: 1.5, minBlockSize: vars.a11y.touchTarget });
export const permissionList = style([meta, { display: 'grid', gap: vars.space[1], margin: 0, paddingInlineStart: vars.space[4] }]);
export const revoke = style([ghost, { fontSize: '.8rem', padding: `${vars.space[1]} ${vars.space[2]}` }]);
export const empty = style({
  display: 'grid', justifyItems: 'center', textAlign: 'center', gap: vars.space[2],
  padding: vars.space[5], background: vars.color.bgAlt, border: `1px solid ${vars.color.border}`, borderRadius: vars.radius.md,
});
export const results = style([meta, { margin: 0 }]);
