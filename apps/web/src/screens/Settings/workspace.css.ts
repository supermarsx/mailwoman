import { globalStyle, style } from '@vanilla-extract/css';
import { vars } from '../../theme/contract.css.ts';
export const root=style({containerType:'inline-size',containerName:'settings-workspace',display:'flex',flexDirection:'column',flex:'1 1 0',height:'100%',minWidth:0,minHeight:0,overflow:'hidden'});
// Settings owns its navigation/content scrollports, including in detached windows.
globalStyle('.workspace-pane:not([hidden]):has([data-settings-workspace]), .detached-workspace__content:has([data-settings-workspace])',{display:'flex',flexDirection:'column',overflow:'hidden'});
export const panel=style({maxWidth:'none',maxHeight:'none',height:'100%',padding:vars.space[4],border:0,boxShadow:'none',overflow:'hidden',gap:vars.space[4],'@container':{'settings-workspace (max-width: 760px)':{padding:vars.space[2],gap:vars.space[2]}}});
export const body=style({display:'grid',gridTemplateColumns:'minmax(9rem,12rem) minmax(0,1fr)',gap:vars.space[5],minHeight:0,flex:1,overflow:'hidden','@container':{'settings-workspace (max-width: 760px)':{gridTemplateColumns:'minmax(0,1fr)',gridTemplateRows:'auto minmax(0,1fr)',gap:vars.space[2]}}});
export const legacy=style({display:'contents'});
export const search=style({inlineSize:'100%',minInlineSize:0,userSelect:'text',WebkitUserSelect:'text'});
export const navRoot=style({display:'flex',flexDirection:'column',gap:vars.space[2],minInlineSize:0,minBlockSize:0,overflow:'hidden',userSelect:'none',WebkitUserSelect:'none'});
export const navHeader=style({display:'flex',flexDirection:'column',gap:vars.space[2],flex:'0 0 auto',minInlineSize:0,'@container':{'settings-workspace (max-width: 760px)':{display:'grid',gridTemplateColumns:'auto minmax(0,1fr)',alignItems:'center'}}});
export const navTitle=style({fontSize:'0.875rem',fontWeight:vars.weight.bold,whiteSpace:'nowrap'});
globalStyle(`${navHeader} input`,{blockSize:'32px',minBlockSize:'32px',fontSize:'0.8125rem','@media':{'(pointer: coarse)':{blockSize:'44px',minBlockSize:'44px'}}});
export const nav=style({display:'flex',flexDirection:'column',gap:vars.space[1],overflow:'auto',alignItems:'stretch',minBlockSize:0,flex:'1 1 0','@container':{'settings-workspace (max-width: 760px)':{display:'none'}}});
export const sectionPicker=style({display:'none',inlineSize:'100%',minInlineSize:0,justifyContent:'start','@container':{'settings-workspace (max-width: 760px)':{display:'flex',blockSize:'32px',minBlockSize:'32px',padding:'3px 8px',fontSize:'0.8125rem',gap:vars.space[2]}}});
globalStyle(`${sectionPicker} > span`,{flex:'1 1 auto',minInlineSize:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',textAlign:'start'});
globalStyle(`${sectionPicker} > svg`,{inlineSize:'16px',blockSize:'16px',flex:'0 0 auto'});
globalStyle(`${navRoot} > ${sectionPicker}`,{display:'none',inlineSize:'100%',maxInlineSize:'100%','@container':{'settings-workspace (max-width: 760px)':{display:'flex',padding:'3px 8px',fontSize:'0.8125rem',lineHeight:'1.25','@media':{'(pointer: coarse)':{blockSize:'44px',minBlockSize:'44px'}}}}});
// Desktop categories retain labelled groups; narrow workspaces use the picker.
export const group=style({display:'flex',flexDirection:'column',gap:vars.space[1],selectors:{'& + &':{marginBlockStart:vars.space[3]}}});
const label={fontSize:'0.7rem',fontWeight:vars.weight.bold,textTransform:'uppercase',letterSpacing:vars.tracking.label,color:vars.color.textDim,selectors:{':lang(ar) &, :lang(ja) &, :lang(zh) &':{textTransform:'none',letterSpacing:vars.tracking.none}}} as const;
export const groupHeading=style({...label,padding:`0 ${vars.space[2]}`,whiteSpace:'nowrap'});
export const crumb=style({...label,margin:0});
globalStyle(`${nav} button`,{display:'flex',alignItems:'center',gap:vars.space[2],textAlign:'start',padding:vars.space[2],whiteSpace:'nowrap',background:'transparent',color:vars.color.text,border:`1px solid transparent`});
globalStyle(`${nav} button svg`,{flex:'0 0 auto',inlineSize:'16px',blockSize:'16px'});
globalStyle(`${nav} button[aria-current="page"]`,{borderColor:vars.color.borderStrong,background:vars.color.surface});
export const content=style({minWidth:0,minHeight:0,overflow:'auto',display:'flex',flexDirection:'column',gap:vars.space[5],selectors:{'&[hidden]':{display:'none'}},'@container':{'settings-workspace (max-width: 760px)':{gap:vars.space[3]}}});
// Retained sections and their cards keep natural height inside this one scrollport.
globalStyle(`${content} > *`,{flexShrink:0});
export const appearance=style({selectors:{'&:not([hidden])':{display:'flex',flexDirection:'column',gap:vars.space[6]}}});

export const searchResults=style({
  boxSizing:'border-box',inlineSize:'100%',maxInlineSize:'68rem',marginInline:'auto',
  padding:`${vars.space[2]} ${vars.space[1]} ${vars.space[5]}`,display:'grid',gap:vars.space[4],
});
export const searchResultsHeader=style({
  display:'flex',alignItems:'start',justifyContent:'space-between',gap:vars.space[3],flexWrap:'wrap',
});
export const searchResultsTitle=style({fontSize:'1.25rem',margin:0,overflowWrap:'anywhere'});
export const searchResultsStatus=style({fontSize:'0.875rem',color:vars.color.textDim,margin:`${vars.space[1]} 0 0`});
export const searchResultList=style({
  listStyle:'none',margin:0,padding:0,border:`1px solid ${vars.color.border}`,borderRadius:vars.radius.md,background:vars.color.surface,
});
globalStyle(`${searchResultList} > li + li`,{borderBlockStart:`1px solid ${vars.color.border}`});
export const searchResult=style({
  display:'grid',gridTemplateColumns:'auto minmax(0,1fr) auto',alignItems:'start',gap:vars.space[3],padding:vars.space[3],
  border:0,borderRadius:vars.radius.md,background:'transparent',color:vars.color.text,inlineSize:'100%',
  textAlign:'start',cursor:'pointer',whiteSpace:'normal',
  selectors:{'&:hover, &:focus-visible':{background:vars.color.bgAlt},'&:focus-visible':{outlineOffset:'-2px'}},
});
globalStyle(`${searchResult} svg`,{inlineSize:'1rem',blockSize:'1rem',flexShrink:0});
export const searchResultIcon=style({
  display:'grid',placeItems:'center',inlineSize:'2rem',blockSize:'2rem',borderRadius:vars.radius.sm,
  color:vars.color.textDim,border:`1px solid ${vars.color.border}`,
});
export const searchResultText=style({display:'grid',gap:vars.space[1],minInlineSize:0,overflowWrap:'anywhere'});
export const searchResultLocation=style({
  fontSize:'0.875rem',color:vars.color.textDim,display:'flex',flexWrap:'wrap',gap:`2px ${vars.space[1]}`,
});
export const searchLocationPart=style({display:'flex',gap:vars.space[1],alignItems:'center',minInlineSize:0});
globalStyle(`${searchLocationPart} svg`,{inlineSize:'.75rem',blockSize:'.75rem'});
export const searchResultDescription=style({fontSize:'0.875rem',color:vars.color.textDim});

// The embedded workspace must override the legacy modal's later-loaded 520px cap.
globalStyle(`${root} > section`,{maxWidth:'none',maxHeight:'none',minWidth:0,minHeight:0,width:'100%',height:'100%',boxSizing:'border-box',padding:vars.space[4],border:0,boxShadow:'none',overflow:'hidden',gap:vars.space[4],'@container':{'settings-workspace (max-width: 760px)':{padding:vars.space[2],gap:vars.space[2]}}});
