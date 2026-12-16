import {globalStyle,keyframes,style} from '@vanilla-extract/css';
import {vars} from '../theme/contract.css.ts';

// Clip to the old viewport independently of the virtual scroll extent.
export const departures = style({
  position:'absolute',
  pointerEvents:'none',
  userSelect:'none',
  zIndex:1,
  overflow:'hidden',
});

export const departure = style({
  position:'absolute',
  insetInline:0,
  overflow:'hidden',
  background:vars.color.bg,
  transformOrigin:'top center',
});

const pulse = keyframes({
  '0%, 100%':{opacity:.55},
  '45%':{opacity:1},
});
globalStyle(`${departure} span`,{animation:`${pulse} 320ms ease-in-out both`});
