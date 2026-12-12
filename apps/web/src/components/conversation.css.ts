import {globalStyle} from '@vanilla-extract/css';
import {vars} from '../theme/contract.css.ts';
globalStyle('.sweep.conversation',{inlineSize:'min(100%, 48rem)'});
globalStyle('.conversation__scroll',{
  maxBlockSize:'min(24rem, 55dvh)',
  overflow:'auto',
  border:`${vars.border.hair} solid ${vars.color.border}`,
});
globalStyle('.conversation__members',{inlineSize:'100%',borderCollapse:'separate',borderSpacing:0});
globalStyle('.conversation__members th, .conversation__members td',{
  paddingBlock:vars.space[2],
  paddingInline:vars.space[3],
  textAlign:'start',
  verticalAlign:'top',
  overflowWrap:'anywhere',
  borderBlockEnd:`${vars.border.hair} solid ${vars.color.border}`,
});
globalStyle('.conversation__members th',{position:'sticky',insetBlockStart:0,zIndex:1,background:vars.color.bgAlt});
globalStyle('.conversation__members td:first-child',{inlineSize:'50%'});
globalStyle('.conversation__members tbody tr:last-child td',{borderBlockEnd:0});
globalStyle('.conversation__members .conversation__subject',{
  display:'inline-block',
  maxInlineSize:'100%',
  textAlign:'start',
  whiteSpace:'normal',
  overflowWrap:'anywhere',
});
globalStyle('.conversation__metadata',{
  display:'flex',
  flexWrap:'wrap',
  alignItems:'center',
  gap:vars.space[1],
  fontSize:'.75rem',
  marginInline:vars.space[2],
});
globalStyle('.conversation__folder',{color:vars.color.textDim,paddingInline:vars.space[1]});
globalStyle('.conversation__marker',{
  display:'inline-flex',alignItems:'center',gap:vars.space[1],
  border:`1px solid ${vars.color.border}`,borderRadius:vars.radius.md,background:vars.color.bg,
  paddingBlock:'2px',paddingInline:vars.space[1],color:vars.color.text,
});
globalStyle('.conversation__marker svg',{inlineSize:'.875rem',blockSize:'.875rem',flexShrink:0});
globalStyle('.conversation__members .conversation__current td',{background:vars.color.bgAlt});
globalStyle('.conversation__members [aria-current="true"]',{borderColor:vars.color.signal});
globalStyle('.conversation__members time',{color:vars.color.textDim});
