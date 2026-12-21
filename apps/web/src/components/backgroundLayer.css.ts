import { keyframes, style } from '@vanilla-extract/css';

const drift = keyframes({
  from: {transform:'scale(1.22) translate(-5%, -4%)'},
  to: {transform:'scale(1.22) translate(5%, 4%)'},
});
export const clip = style({
  position:'absolute', inset:0, overflow:'hidden', pointerEvents:'none', zIndex:-1,
  '@media':{'(forced-colors: active)':{display:'none'}},
});
export const layer = style({
  position:'absolute', inset:0,
  '@media':{'(prefers-reduced-motion: no-preference)':{
    selectors:{'&[data-animated="true"]':{animation:`${drift} 18s ease-in-out infinite alternate`}},
  }},
});
