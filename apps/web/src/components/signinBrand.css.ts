import { style } from '@vanilla-extract/css';

export const backdropHost = style({ position: 'relative', isolation: 'isolate' });
export const backdrop = style({
  position: 'absolute', inset: 0, inlineSize: '100%', blockSize: '100%',
  objectFit: 'cover', objectPosition: 'center', pointerEvents: 'none', zIndex: -1,
});
const mark = style({ display: 'block', marginBlockEnd: '0.75rem', objectFit: 'contain' });
export const logo = style([mark, { maxInlineSize: 'min(100%, 12rem)', maxBlockSize: '6rem' }]);
export const icon = style([mark, { inlineSize: '3rem', blockSize: '3rem' }]);
