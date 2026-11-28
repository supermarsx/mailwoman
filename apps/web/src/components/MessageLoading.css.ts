import {style,keyframes} from '@vanilla-extract/css';
import {vars} from '../theme/contract.css.ts';

/** Reader-only spacing; compact loading labels elsewhere keep their own layout. */
export const loading=style({selectors:{'&[data-visible="true"]':{
  margin:'0.5rem 1rem',paddingBlock:'0.375rem',gap:vars.space[2],
  maxInlineSize:'calc(100% - 2rem)',fontSize:'0.9rem',lineHeight:1.5,
}}});
const sweep=keyframes({from:{transform:'translateX(-100%)'},to:{transform:'translateX(100%)'}});
const travel=keyframes({from:{transform:'translateX(-110%)'},to:{transform:'translateX(410%)'}});
const appear=keyframes({from:{opacity:0},to:{opacity:1}});
export const root=style({display:'flow-root',minInlineSize:0,minBlockSize:'14rem'});
export const skeleton=style({display:'flex',flexDirection:'column',gap:'1.125rem',inlineSize:'calc(100% - 2rem)',maxInlineSize:'44rem',boxSizing:'border-box',margin:'1rem',paddingBlock:vars.space[2],animation:`${appear} 140ms ease-out`,'@media':{'(prefers-reduced-motion: reduce)':{animation:'none'}}});
export const status=style({display:'flex',alignItems:'center',gap:vars.space[2],fontSize:'.75rem',lineHeight:1.4,color:vars.color.textDim});
export const spinner=style({inlineSize:'.8rem',blockSize:'.8rem',flexShrink:0,color:vars.color.accent});
export const track=style({blockSize:'2px',inlineSize:'100%',overflow:'hidden',background:`color-mix(in srgb, ${vars.color.textDim} 8%, transparent)`,'@media':{'(forced-colors: active)':{background:'Canvas',borderBlockEnd:'1px solid GrayText'}}});
export const activity=style({display:'block',blockSize:'100%',inlineSize:'24%',background:vars.color.accent,opacity:.65,animation:`${travel} 2.1s ease-in-out infinite`,selectors:{':root[dir="rtl"] &':{animationDirection:'reverse'}},'@media':{'(prefers-reduced-motion: reduce)':{animation:'none'},'(forced-colors: active)':{background:'Highlight',opacity:1}}});
export const copy=style({display:'flex',flexDirection:'column',gap:'1.5rem',position:'relative',overflow:'hidden',paddingBlock:vars.space[2],selectors:{'&::after':{content:'""',position:'absolute',insetBlock:0,insetInline:0,pointerEvents:'none',background:`linear-gradient(105deg, transparent 20%, color-mix(in srgb, ${vars.color.surface} 65%, transparent) 50%, transparent 80%)`,animation:`${sweep} 2.1s ease-in-out infinite`}},'@media':{'(prefers-reduced-motion: reduce)':{selectors:{'&::after':{display:'none'}}},'(forced-colors: active)':{selectors:{'&::after':{display:'none'}}}}});
export const paragraph=style({display:'flex',flexDirection:'column',gap:'.65rem',selectors:{'&:last-child':{inlineSize:'38%',minInlineSize:'6rem'}}});
export const line=style({display:'block',blockSize:'.55rem',inlineSize:'96%',borderRadius:vars.radius.sm,background:`color-mix(in srgb, ${vars.color.textDim} 12%, ${vars.color.surface})`,selectors:{'&:nth-child(4n+1)':{inlineSize:'83%'},'&:nth-child(4n+3)':{inlineSize:'91%'},'&:last-child':{inlineSize:'62%'}},'@media':{'(forced-colors: active)':{background:'GrayText'}}});
