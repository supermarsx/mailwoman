import {style,globalStyle} from '@vanilla-extract/css';
import {vars} from '../theme/contract.css.ts';
export const pane=style({display:'flex',flexDirection:'column',height:'100%',minHeight:0,minWidth:0});
const toolbar=style({display:'flex',alignItems:'center',gap:vars.space[2],padding:`${vars.space[1]} ${vars.space[2]}`,flexWrap:'wrap',flexShrink:0});
export const headingBar=style([toolbar,{borderBlockEnd:`${vars.border.hair} solid ${vars.color.border}`}]);
export const footer=style([toolbar,{borderBlockStart:`${vars.border.hair} solid ${vars.color.border}`}]);
export const title=style({margin:0,fontSize:'1rem',minWidth:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'});
export const actions=style({display:'flex',alignItems:'center',flexWrap:'wrap',gap:vars.space[1]});
export const pagination=style([actions,{flexWrap:'nowrap'}]);
export const button=style({selectors:{'&&':{minHeight:32,padding:`0 ${vars.space[2]}`,gap:vars.space[1]}},'@media':{'(pointer: coarse)':{selectors:{'&&':{minHeight:44}}}}});
export const pageButton=style([button,{selectors:{'&&&':{minWidth:32,padding:0,justifyContent:'center'}},'@media':{'(pointer: coarse)':{selectors:{'&&&':{minWidth:44}}}}}]);
export const status=style({fontSize:'0.8rem',color:vars.color.textDim,fontVariantNumeric:'tabular-nums'});
export const confirmation=style({padding:'.5rem',border:`2px solid ${vars.color.warning}`,background:vars.color.surface,color:vars.color.text});
export const viewport=style({overflow:'auto',flex:'1 1 0',minHeight:0,padding:0});
export const list=style({listStyle:'none',margin:0,padding:0});
export const row=style({display:'flex',alignItems:'center',minWidth:0,position:'relative'});
export const message=style({minWidth:0,flex:'1 1 0',selectors:{'&&':{height:'auto',minHeight:'calc(var(--mail-row-line, 18px) * 2 + var(--mail-preview-line, 16px) + var(--mail-row-padding, 7px) * 2 + var(--mail-row-gap, 2px) * 2)'},'&:focus-visible':{outline:`2px solid ${vars.color.focus}`,outlineOffset:-2}}});

globalStyle(`${row} > input`,{flexShrink:0,marginInline:'.5rem'});
