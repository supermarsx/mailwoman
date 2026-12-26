import {globalStyle,style} from '@vanilla-extract/css';
import {vars} from '../../../theme/contract.css.ts';

export const examples=style({display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%, 7.5rem),1fr))',gap:vars.space[2]});
export const option=style({
  display:'grid',gap:vars.space[2],alignContent:'start',padding:vars.space[2],minInlineSize:0,
  border:`1px solid ${vars.color.border}`,borderRadius:vars.radius.md,background:vars.color.bgAlt,
  color:vars.color.text,font:'inherit',fontSize:'0.875rem',whiteSpace:'normal',cursor:'pointer',
  selectors:{
    '&[aria-pressed=true]':{borderColor:vars.color.accent,boxShadow:`inset 0 0 0 1px ${vars.color.accent}`,fontWeight:600},
    '&:disabled':{cursor:'default'},
    '&:focus-visible':{outline:`2px solid ${vars.a11y.focusRingColor}`,outlineOffset:'2px'},
  },
});
const surface=style({position:'relative',isolation:'isolate',overflow:'hidden',background:vars.color.bgSink});
export const swatch=style([surface,{display:'block',blockSize:'3rem',borderRadius:vars.radius.sm}]);
export const layout=style({display:'flex',flexWrap:'wrap',gap:vars.space[4],alignItems:'stretch'});
export const figure=style({margin:0,flex:'1.2 1 17rem',minInlineSize:0,display:'flex',flexDirection:'column',gap:vars.space[1],fontSize:'0.8125rem',color:vars.color.textDim});
export const scene=style([surface,{display:'grid',placeItems:'center',borderRadius:vars.radius.md,minBlockSize:'13rem',flex:1,padding:vars.space[4]}]);
export const image=style({position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',zIndex:-1});
export const card=style({display:'grid',gap:vars.space[2],background:vars.color.surface,color:vars.color.text,padding:vars.space[4],borderRadius:vars.radius.md,inlineSize:'min(100%,12rem)',overflowWrap:'anywhere',boxShadow:vars.elevation[2]});
export const mockField=style({blockSize:'1.25rem',border:`1px solid ${vars.color.border}`,borderRadius:vars.radius.sm});
export const mockButton=style({blockSize:'1.25rem',background:vars.color.accent,borderRadius:vars.radius.sm});
export const controls=style({display:'grid',gap:vars.space[2],flex:'1 1 16rem',minInlineSize:0,fontSize:'0.875rem'});
globalStyle(`${controls} input[type=range]`,{display:'block',width:'100%',accentColor:vars.color.accent,margin:0});
export const palette=style({display:'flex',flexWrap:'wrap',gap:vars.space[2]});
export const color=style({display:'grid',gap:vars.space[1],flex:'1 1 4.5rem',minInlineSize:0,fontSize:'0.8125rem'});
globalStyle(`${color} input[type=color]`,{width:'100%',minWidth:0,padding:0,blockSize:'2.25rem',cursor:'pointer'});
export const note=style({color:vars.color.textDim,fontSize:'0.8125rem'});
export const code=style({whiteSpace:'pre-wrap',overflowWrap:'anywhere',userSelect:'all',background:vars.color.bgSink,padding:vars.space[3],borderRadius:vars.radius.sm});
