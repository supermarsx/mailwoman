import {keyframes,style} from '@vanilla-extract/css';
import {vars} from '../theme/contract.css.ts';
export const folderDropTarget=style({outline:`2px solid ${vars.color.accent}`,outlineOffset:'-2px',background:vars.color.surface});

const settle = keyframes({
  '0%': {opacity:0,translate:'0 -8px',scale:'.8'},
  '32%': {opacity:1,translate:'0 0',scale:'1'},
  '65%': {opacity:1,translate:'0 0',scale:'1'},
  '100%': {opacity:0,translate:'0 3px',scale:'.9'},
});
const highlight = keyframes({
  '0%, 100%': {opacity:0},
  '25%': {opacity:1},
});

export const arrivalAnchor=style({position:'relative'});
export const folderArrival=style({
  position:'absolute',
  inset:0,
  pointerEvents:'none',
  borderRadius:vars.radius.sm,
  background:`color-mix(in srgb, currentColor 12%, transparent)`,
  animation:`${highlight} calc(2 * ${vars.a11y.motionDurationSlow}) ease-out both`,
  selectors:{':root[data-reduced-motion] &':{display:'none'}},
  '@media':{'(prefers-reduced-motion: reduce)':{display:'none'}},
});
export const arrivalIcon=style({
  position:'absolute',
  insetBlockStart:'calc(50% - .625rem)',
  insetInlineStart:'.65rem',
  display:'grid',
  placeItems:'center',
  inlineSize:'1.25rem',
  blockSize:'1.25rem',
  borderRadius:vars.radius.sm,
  background:vars.color.surface,
  color:vars.color.accent,
  animation:`${settle} calc(2 * ${vars.a11y.motionDurationSlow}) cubic-bezier(.2,.7,.3,1) both`,
});
