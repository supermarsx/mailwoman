import { globalStyle } from '@vanilla-extract/css';
import { vars } from '../theme/contract.css.ts';
const desktop='(min-width: 761px)';
const fineDesktop='(min-width: 761px) and (pointer: fine)';
// Navigation chrome behaves like controls; mail and editor content stays selectable.
const chrome=':is(.sidebar, .mail-topbar, .workspace-bar, .subtab-strip, .compose-ribbon__heading, .compose-rt__tabs)';
globalStyle(chrome,{userSelect:'none',WebkitUserSelect:'none'});
globalStyle(`${chrome} :is(input,textarea,[contenteditable]:not([contenteditable="false"]))`,{userSelect:'text',WebkitUserSelect:'text'});
globalStyle('.shell.workspace-shell',{gridTemplateColumns:'var(--folder-width,220px) var(--folder-handle,6px) minmax(0,1fr)' ,gridTemplateRows:'minmax(0,1fr)'});
globalStyle(':root[data-reading-pane] .shell.workspace-shell',{'@media':{[desktop]:{gridTemplateColumns:'var(--folder-width,220px) var(--folder-handle,6px) minmax(0,1fr)' ,gridTemplateRows:'minmax(0,1fr)'}}});
globalStyle(':root[data-reading-pane] .workspace-shell > .sidebar',{'@media':{[desktop]:{gridColumn:'1',gridRow:'1'}}});
globalStyle('.mail-workspace',{display:'flex',flexDirection:'column',minWidth:0,minHeight:0,overflow:'hidden',gridColumn:'3 / -1',gridRow:'1',flex:'1 1 0'});
globalStyle('.mail-workspace[hidden], .mail-workspace [hidden]',{display:'none'});
globalStyle('.workspace-typing-chrome',{display:'grid',gridTemplateRows:'1fr',flexShrink:0,minInlineSize:0,
  transition:'grid-template-rows 180ms ease, opacity 150ms ease',
  '@media':{'(prefers-reduced-motion: reduce)':{transition:'none'}},
});
globalStyle(':root[data-reduced-motion] .workspace-typing-chrome',{transition:'none'});
globalStyle('.workspace-typing-chrome[data-typing-focus]',{gridTemplateRows:'0fr',opacity:0,pointerEvents:'none'});
globalStyle('.workspace-typing-chrome__rows',{minBlockSize:0,minInlineSize:0});
globalStyle('.workspace-typing-chrome[data-typing-focus] > .workspace-typing-chrome__rows',{overflow:'clip'});
globalStyle('.workspace-bar',{display:'flex',alignItems:'center',gap:'2px',padding:'2px 4px',flexShrink:0,borderBlockEnd:`${vars.border.hair} solid ${vars.color.border}`,overflowX:'auto','@media':{[fineDesktop]:{paddingBlock:'1px'}}});
// Compact mail top bar (t38): 24px buttons with 2px padding on a fine pointer,
// so the bar is 27px tall (26px + its rule). Touch keeps the 44px targets.
globalStyle('.workspace-bar .btn',{flex:'none',blockSize:'36px',minHeight:'36px',minWidth:'36px',padding:'4px 6px','@media':{'(pointer: coarse)':{blockSize:'44px',minHeight:'44px',minWidth:'44px'},[fineDesktop]:{blockSize:'24px',minHeight:'24px',minWidth:'24px',padding:'2px 4px',borderRadius:vars.radius.sm}}});
globalStyle('.workspace-bar .btn svg',{'@media':{[fineDesktop]:{width:'16px',height:'16px'}}});
globalStyle('.mail-topbar [data-bar-panel]',{alignItems:'center'});
globalStyle('.workspace-body',{display:'grid',gridTemplateColumns:'minmax(0,1fr)',gridTemplateRows:'minmax(0,1fr)',alignItems:'stretch',minHeight:0,minWidth:0,flex:'1 1 0',overflow:'hidden'});
globalStyle('.workspace-body--split',{gridTemplateColumns:'minmax(0,var(--list-size,340px)) 6px minmax(0,1fr)'});
globalStyle('.workspace-body > :is(.mail-pane,.workspace-panes,.workspace-reading-pane)',{minWidth:0,minHeight:0,maxWidth:'100%',maxHeight:'100%'});
globalStyle(':root[data-reading-pane] .mail-workspace .mail-pane',{gridColumn:'auto',gridRow:'auto',minHeight:0});
globalStyle('.workspace-panes',{display:'grid',gridTemplateColumns:'minmax(0,1fr)',minWidth:0,minHeight:0,overflow:'auto'});
globalStyle('.workspace-panes[data-layout="side-by-side"]',{gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,320px),1fr))',gridAutoRows:'minmax(320px,1fr)'});
globalStyle('.workspace-panes[data-layout="stack"]',{gridTemplateColumns:'minmax(0,1fr)',gridAutoRows:'minmax(300px,1fr)'});
globalStyle('.workspace-pane',{minWidth:0,minHeight:0,overflow:'auto',borderInlineStart:`${vars.border.hair} solid ${vars.color.border}`});
globalStyle('.workspace-shell .mail-workspace .reader, :root[data-reading-pane] .mail-workspace .reader.reader--open',{position:'static',inset:'auto',gridColumn:'auto',gridRow:'auto',height:'100%',width:'100%',maxHeight:'none',minHeight:0,zIndex:'auto',display:'flex'});
globalStyle('.workspace-compose',{height:'100%',minHeight:0,overflow:'auto'});
// The composer is exactly its host's height, not at least it: the message body
// takes the space left over and scrolls inside itself (t37, compose-extras.css).
globalStyle('.workspace-compose > .compose',{width:'100%',maxWidth:'none',height:'100%',maxHeight:'none',border:0,boxShadow:'none'});

globalStyle('.workspace-shell > [role="separator"]',{gridColumn:'2',gridRow:'1'});
globalStyle('.workspace-shell > .sidebar[hidden]',{display:'none'});
globalStyle('.workspace-shell > .module-pane, .workspace-shell > .outbox, .workspace-shell > .attachments-pane',{gridColumn:'3 / -1'});
globalStyle('.workspace-body--split[data-reading-pane="bottom"]',{gridTemplateColumns:'minmax(0,1fr)',gridTemplateRows:'minmax(0,var(--list-size,320px)) 6px minmax(0,1fr)'});
globalStyle('.workspace-panes[data-pair="true"][data-layout="side-by-side"]',{gridTemplateColumns:'var(--tile-first,50%) 6px minmax(0,1fr)',gridTemplateRows:'minmax(0,1fr)',gridAutoRows:'auto'});
globalStyle('.workspace-panes[data-pair="true"][data-layout="stack"]',{gridTemplateColumns:'minmax(0,1fr)',gridTemplateRows:'var(--tile-first,50%) 6px minmax(0,1fr)',gridAutoRows:'auto'});
globalStyle('.workspace-panes[data-pair="false"]:is([data-layout="side-by-side"],[data-layout="stack"])',{gridTemplateColumns:'minmax(0,1fr)',gridTemplateRows:'minmax(0,1fr)',gridAutoRows:'auto'});
globalStyle('.workspace-shell[data-folder-mode="compact"] .sidebar__box-name, .workspace-shell[data-folder-mode="compact"] .sidebar__brand',{'@media':{[desktop]:{display:'none'}}});
// The sidebar head (t89): the title and the account selector start on the
// folder list's line. A folder row is the sidebar's padding plus its own inline
// padding (.sidebar__box, app.css), so the title's text, the selector's avatar
// or address and every folder icon share one inset, while the selector's box
// shares the folder rows' edges. Vertical rhythm on the spacing scale: title ->
// selector space 3; head -> Compose -> folders space 4 (the sidebar's gap).
const folderRowInset='0.6rem';
globalStyle('.workspace-shell > .sidebar',{gap:vars.space[4]});
globalStyle('.workspace-shell .sidebar__head',{gap:vars.space[3],minWidth:0});
globalStyle('.workspace-shell .sidebar__brand',{display:'block',minWidth:0,paddingInline:folderRowInset,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'});
globalStyle('.workspace-shell .sidebar__brand-logo',{verticalAlign:'middle',marginInlineEnd:vars.space[3]});
// The account indicator in the sidebar head (t38 §2.3): the full address with
// an ellipsis, or the switcher filling the width; one letter in compact mode.
globalStyle('.sidebar__account',{display:'flex',alignItems:'center',gap:'2px',minWidth:0,maxWidth:'100%',fontSize:'0.75rem',color:vars.color.textDim});
// The picker's box sits on the folder rows' edges; inside it the avatar starts
// on the folder icon line (the box's border is part of that inset), the chevron
// keeps the same room at the end, and the avatar-to-text gap is space 3.
globalStyle('.sidebar__account[data-variant="full"] [data-account-indicator="picker"]',{gap:vars.space[3],paddingInline:`calc(${folderRowInset} - ${vars.border.rule})`});
globalStyle(':root[dir="rtl"] .sidebar__account [data-account-indicator="picker"][data-linked="true"]',{boxShadow:`inset -4px 0 0 ${vars.color.accent}`});
// One mailbox: the address alone, on the same line as the title.
globalStyle('.sidebar__account[data-variant="full"] [data-account-indicator="plain"]',{flex:'1 1 auto',paddingInline:folderRowInset});
globalStyle('.sidebar__account[data-variant="icon"]',{justifyContent:'center',color:vars.color.text});
// Compact: the one-letter picker sits in the middle of the rail, as the static letter does.
globalStyle('.sidebar__account[data-variant="icon"] [data-account-picker]',{alignItems:'center'});
globalStyle('.sidebar__account > div',{flex:'1 1 auto',minWidth:0});
globalStyle('.sidebar__account select',{flex:'1 1 0',width:'100%',maxWidth:'100%'});
globalStyle('.workspace-shell[data-folder-mode="compact"] .sidebar',{'@media':{[desktop]:{paddingInline:vars.space[1]}}});
globalStyle('.workspace-shell[data-folder-mode="compact"] .sidebar__box',{'@media':{[desktop]:{justifyContent:'center',position:'relative',paddingInline:vars.space[1]}}});
globalStyle('.workspace-shell[data-folder-mode="compact"] .sidebar__badge',{'@media':{[desktop]:{fontSize:'0.65rem',paddingInline:'2px'}}});

globalStyle('.mail-workspace, .workspace-body, .workspace-pane',{position:'relative'});
globalStyle('.workspace-shell[data-folder-mode="compact"] .sidebar__total',{'@media':{[desktop]:{display:'none'}}});
globalStyle('.workspace-show-folders',{position:'fixed',insetBlockStart:vars.space[2],insetInlineStart:vars.space[2],zIndex:40});
globalStyle('.mail-workspace .subtab-strip',{display:'flex',alignItems:'stretch',gap:vars.space[1],overflowX:'auto',flexShrink:0,padding:vars.space[1],borderBlockEnd:`${vars.border.hair} solid ${vars.color.border}`});
globalStyle('.mail-workspace .subtab',{display:'flex',alignItems:'center',flex:'0 0 auto',maxWidth:'min(calc(70vw / var(--mw-ui-zoom, 1)),320px)',gap:'2px',padding:'2px',border:`1px solid ${vars.color.border}`,borderRadius:vars.radius.sm,background:vars.color.bgAlt,color:vars.color.textDim});
globalStyle('.mail-workspace .subtab__label',{minWidth:0,maxWidth:'220px',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',minHeight:'32px',paddingInline:vars.space[2],border:0,background:'transparent',color:'inherit',font:'inherit',textAlign:'start'});
globalStyle('.mail-workspace .subtab--active',{background:vars.color.surface,color:vars.color.text,borderColor:vars.color.accent,boxShadow:`inset 0 3px 0 ${vars.color.accent}`});
globalStyle('.mail-workspace .subtab--active .subtab__label',{fontWeight:vars.weight.bold});
globalStyle('.mail-workspace .subtab__close',{display:'inline-flex',alignItems:'center',justifyContent:'center',flexShrink:0,width:'20px',height:'20px',minWidth:'20px',minHeight:'20px',padding:'3px',border:0,background:'transparent',color:vars.color.textDim,'@media':{'(pointer: coarse)':{width:'32px',height:'32px',minWidth:'32px',minHeight:'32px'}}});
globalStyle('.mail-workspace .subtab__close svg',{width:'10px',height:'10px'});
globalStyle('.mail-workspace .subtab__close:hover',{color:vars.color.danger,background:vars.color.surface});
globalStyle('.mail-workspace .subtab__star',{display:'inline-flex',alignItems:'center',flexShrink:0,paddingInline:'3px',color:vars.color.accent});
globalStyle('.mail-workspace .subtab__star svg',{width:'11px',height:'11px'});

// Column scaffolds belong to the stretched containers, not their content lists.
globalStyle('.mail-workspace .mail-pane', { alignSelf: 'stretch', background: vars.color.bg, borderInlineEnd: `1px solid ${vars.color.border}` });
globalStyle('.mail-workspace .mail-pane > .list', { borderInlineEnd: 0 });
globalStyle('.workspace-panes[data-layout="tabs"]', { gridTemplateRows: 'minmax(0,1fr)' });
globalStyle('.workspace-pane', { alignSelf: 'stretch', background: vars.color.bg });
globalStyle('.workspace-body--split[data-reading-pane="bottom"] > .mail-pane', { borderInlineEnd: 0, borderBlockEnd: `1px solid ${vars.color.border}` });

// Five view arrangements keep the same retained pane elements.
globalStyle('.workspace-layout-modes',{display:'flex',alignItems:'center',gap:'2px',flex:'0 0 auto',paddingInline:'4px',borderInlineStart:`1px solid ${vars.color.border}`,borderInlineEnd:`1px solid ${vars.color.border}`});
globalStyle('.workspace-bar .workspace-layout-mode',{padding:'4px',width:'32px',minWidth:'32px','@media':{'(pointer: coarse)':{width:'44px',minWidth:'44px',minHeight:'44px'},[fineDesktop]:{padding:'2px',width:'24px',minWidth:'24px'}}});
globalStyle('.workspace-layout-mode[aria-pressed="true"]',{background:vars.color.accent,color:vars.color.accentText,borderColor:vars.color.accent});
globalStyle('.workspace-panes[data-pair="true"][data-layout="side-by-side"] > [data-view-slot="0"]',{gridColumn:'1',gridRow:'1'});
globalStyle('.workspace-panes[data-pair="true"][data-layout="side-by-side"] > [data-view-slot="1"]',{gridColumn:'3',gridRow:'1'});
globalStyle('.workspace-panes[data-layout="side-by-side"] > [role="separator"]',{gridColumn:'2',gridRow:'1'});
globalStyle('.workspace-panes[data-pair="true"][data-layout="stack"] > [data-view-slot="0"]',{gridColumn:'1',gridRow:'1'});
globalStyle('.workspace-panes[data-pair="true"][data-layout="stack"] > [data-view-slot="1"]',{gridColumn:'1',gridRow:'3'});
globalStyle('.workspace-panes[data-layout="stack"] > [role="separator"]',{gridColumn:'1',gridRow:'2'});
globalStyle('.workspace-view-empty',{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:vars.space[4],minWidth:0,minHeight:0,color:vars.color.textDim,border:`1px dashed ${vars.color.border}`,textAlign:'center'});
globalStyle('.workspace-panes [data-drop-target="true"]',{outline:`2px solid ${vars.color.accent}`,outlineOffset:'-2px'});
globalStyle('.workspace-panes:is([data-layout="masonry-side-by-side"],[data-layout="masonry-stack"])',{containerType:'inline-size',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,280px),1fr))',gridTemplateRows:'none',gridAutoRows:'minmax(220px,1fr)',gridAutoFlow:'row dense',gap:vars.space[2],padding:vars.space[2],alignContent:'start'});
globalStyle('.workspace-panes:is([data-layout="masonry-side-by-side"],[data-layout="masonry-stack"]) > .workspace-pane',{border:`1px solid ${vars.color.border}`,borderRadius:vars.radius.sm});
globalStyle('.workspace-panes[data-layout="masonry-side-by-side"] > .workspace-pane:nth-of-type(3n+1)',{gridRow:'span 2'});
globalStyle('.workspace-panes[data-layout="masonry-stack"] > .workspace-pane:nth-of-type(3n+1)',{'@container':{'(min-width: 576px)':{gridColumn:'span 2'}}});

// Keep account actions reachable while the folder and application lists scroll.
globalStyle('.sidebar',{overflow:'hidden'});
globalStyle('.sidebar__scroll',{flex:'1 1 auto',minHeight:0,overflowY:'auto',overflowX:'hidden'});
globalStyle('.sidebar__footer',{display:'flex',flexDirection:'column',gap:vars.space[1],flex:'0 0 auto',marginTop:'auto'});
globalStyle('.sidebar__footer .sidebar__settings',{marginInlineStart:0,padding:'0.5rem 0.6rem',justifyContent:'flex-start'});

// Tabs layout, a message opened from a folder tab (t51): the folder list stays
// beside the message, the way the Mail list sits beside its reader, so the row
// that opened it keeps focus. The reading-pane setting picks right or bottom.
globalStyle('.workspace-panes[data-layout="tabs"][data-companion="true"]',{gridTemplateColumns:'minmax(min(240px,40%),2fr) minmax(0,3fr)',gridTemplateRows:'minmax(0,1fr)'});
globalStyle('.workspace-body[data-reading-pane="bottom"] > .workspace-panes[data-layout="tabs"][data-companion="true"]',{gridTemplateColumns:'minmax(0,1fr)',gridTemplateRows:'minmax(min(160px,40%),2fr) minmax(0,3fr)'});
globalStyle('.workspace-panes[data-layout="tabs"] > .workspace-pane[data-companion-list="true"]',{order:-1});

globalStyle('.workspace-layout-modes select',{font:'inherit',color:vars.color.text,background:vars.color.surface,border:`1px solid ${vars.color.border}`,borderRadius:vars.radius.sm,padding:'3px 6px',minWidth:0,maxWidth:'180px'});
globalStyle('.workspace-control-label',{fontSize:'0.72rem',color:vars.color.textDim,marginInlineEnd:'4px',whiteSpace:'nowrap'});
globalStyle('.bulk-selection-summary',{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:vars.space[4],padding:vars.space[4],minHeight:'100%'});
globalStyle('.bulk-selection-actions',{border:0,padding:0,margin:0,display:'flex',flexWrap:'wrap',justifyContent:'center',gap:vars.space[3]});
globalStyle('.list__scroll',{overflowAnchor:'none'});
globalStyle('.list-column-headers',{display:'grid',gridTemplateColumns:'minmax(100px,1fr) minmax(120px,2fr) 110px',padding:'6px 12px',gap:'12px',fontSize:'0.75rem',borderBlockEnd:`1px solid ${vars.color.border}`,color:vars.color.textDim});
globalStyle('.list[data-list-style="table"] .list__row',{display:'grid',gridTemplateColumns:'minmax(100px,1fr) minmax(120px,2fr) 110px',gridTemplateAreas:'none',gridTemplateRows:'auto auto auto',alignItems:'center',columnGap:'12px',padding:'4px 12px',overflow:'hidden'});
globalStyle('.list[data-list-style="table"] .list__line1',{display:'flex',gridArea:'auto',gridColumn:'1',gridRow:'1',minWidth:0});
globalStyle('.list[data-list-style="table"] .list__sender',{gridColumn:'1',gridRow:'1',overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis',minWidth:0});
globalStyle('.list[data-list-style="table"] .list__subject',{gridColumn:'2',gridRow:'1',overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis',minWidth:0,paddingInlineEnd:'8px'});
globalStyle('.list[data-list-style="table"] .list__date',{gridArea:'auto',position:'absolute',insetInlineEnd:'12px',insetBlockStart:'50%',transform:'translateY(-50%)',width:'110px',textAlign:'end',fontSize:'0.7rem'});
globalStyle('.list[data-list-style="table"] .list__preview',{gridColumn:'2',gridRow:'2',marginInlineStart:0,overflow:'hidden',alignSelf:'start'});
globalStyle('.list[data-list-style="table"] .list__subject:has(+ .list__preview)',{maxWidth:'100%'});
globalStyle('.list[data-list-style="table"] .tag-chips',{gridArea:'auto',gridColumn:'2',gridRow:'3',minWidth:0,maxHeight:'14px',overflow:'hidden',whiteSpace:'nowrap',fontSize:'10px',lineHeight:'14px'});

// Structural layout belongs in the stylesheet so strict CSP cannot separate these controls.
globalStyle('.workspace-shell .sidebar__compose-row',{display:'grid',gridTemplateColumns:'minmax(0, 1fr) auto',gap:vars.space[2],alignItems:'stretch',minWidth:0,width:'fit-content',maxWidth:'100%'});
globalStyle('.workspace-shell .sidebar__compose-row > .btn:only-child',{gridColumn:'1 / -1',width:'100%'});
globalStyle('.workspace-shell .sidebar__compose-row > .sidebar__compose',{width:'100%',minWidth:0,overflow:'hidden'});
globalStyle('.workspace-shell .sidebar__create-folder',{flex:'none',paddingInline:vars.space[2]});
globalStyle('.workspace-shell[data-folder-mode="compact"] .sidebar__compose-row',{'@media':{[desktop]:{width:'100%',gridTemplateColumns:'minmax(0, 1fr) minmax(0, 1fr)',gap:'2px'}}});
globalStyle('.workspace-shell[data-folder-mode="compact"] .sidebar__compose-row > .btn',{'@media':{[desktop]:{paddingInline:'2px',width:'100%'}}});
