import { style } from '@vanilla-extract/css';
import { vars } from '../theme/contract.css.ts';

export const tooltip = style({
  position: 'fixed', zIndex: 21000, inset: 'auto', margin: 0,
  maxWidth: 'min(22rem, calc(calc(100vw / var(--mw-ui-zoom, 1)) - 16px))', maxHeight: 'calc(calc(100vh / var(--mw-ui-zoom, 1)) - 16px)',
  overflow: 'auto', overflowWrap: 'anywhere', whiteSpace: 'pre-line',
  padding: `${vars.space[2]} ${vars.space[3]}`,
  color: vars.color.text, background: vars.color.surface,
  border: `${vars.border.rule} solid ${vars.color.borderStrong}`,
  borderRadius: vars.radius.sm, boxShadow: vars.elevation[2],
  fontFamily: vars.font.ui, fontSize: '0.8125rem', lineHeight: 1.45,
  pointerEvents: 'auto',
  userSelect: 'none', WebkitUserSelect: 'none',
});

// A bubble opened by keyboard focus has no pointer over it, so it need not be
// hoverable (WCAG 1.4.13 is about pointer-triggered content). It lets taps and
// clicks through to whatever it covers, such as the phone's menu button under a
// focused tab's close button (t93). It becomes hoverable once a pointer hovers
// its control.
export const passive = style({ pointerEvents: 'none' });
