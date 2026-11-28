import {style,globalStyle} from '@vanilla-extract/css';
import {vars} from '../../theme/contract.css.ts';
export const panel=style({display:'flex',flexDirection:'column',gap:vars.space[3],padding:vars.space[4],border:`1px solid ${vars.color.borderStrong}`,background:vars.color.surface,minWidth:0});
export const heading=style({display:'flex',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:vars.space[3]});
export const note=style({color:vars.color.textDim,fontSize:'0.8rem',margin:0});
export const metrics=style({display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:vars.space[3],margin:0});
export const metric=style({padding:vars.space[3],border:`1px solid ${vars.color.borderStrong}`});
export const charts=style({display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,240px),1fr))',gap:vars.space[4]});
export const tableWrap=style({overflowX:'auto'});
export const table=style({width:'100%',borderCollapse:'collapse',textAlign:'start'});

globalStyle(`${metric} dt`,{color:vars.color.textDim,fontSize:"0.8rem"});
globalStyle(`${metric} dd`,{fontSize:"1.3rem",fontWeight:700,margin:0});
globalStyle(`${table} th, ${table} td`,{padding:vars.space[2],borderBottom:`1px solid ${vars.color.borderStrong}`});
globalStyle(`${table} small`,{display:"block",fontWeight:400,color:vars.color.textDim});
