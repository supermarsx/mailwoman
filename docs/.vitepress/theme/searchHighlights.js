// Carry the actual matched terms (including prefix and fuzzy hits) from the
// local preview into its section. Keep queries out of URLs and stored pages.
export function installSearchHighlights(renderedPath){
 const name='mw-manual-hit';
 if(!window.CSS?.highlights||!window.Highlight)return;
 let pending,frame,selected;
 function clear(){
  cancelAnimationFrame(frame);
  CSS.highlights.delete(name);
  selected?.removeAttribute('data-search-hit');
  selected=undefined;
 }
 function show(){
  if(!pending||location.pathname!==pending.pathname||location.hash!==pending.hash)return;
  const {hash,terms}=pending;
  pending=undefined;
  let heading;
  try{heading=document.getElementById(decodeURIComponent(hash.slice(1)));}catch{return;}
  if(!heading?.closest('.VPDoc .vp-doc'))return;
  selected=heading;
  heading.setAttribute('data-search-hit','');
  const pattern=new RegExp(terms.map(term=>term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'giu');
  const hits=new Highlight();
  let budget=25000;
  for(let block=heading;block&&hits.size<100&&budget>0;block=block.nextElementSibling){
   if(block!==heading&&/^H[1-6]$/.test(block.tagName))break;
   const walker=document.createTreeWalker(block,NodeFilter.SHOW_TEXT);
   for(let node;hits.size<100&&budget-->0&&(node=walker.nextNode());){
    if(node.parentElement.closest('button,script,style,[aria-hidden="true"],.header-anchor'))continue;
    for(const match of node.data.matchAll(pattern)){
     const range=new Range();
     range.setStart(node,match.index);
     range.setEnd(node,match.index+match[0].length);
     hits.add(range);
     if(hits.size>=100)break;
    }
   }
  }
  if(!hits.size)return;
  CSS.highlights.set(name,hits);
  // VitePress scrolls to the section heading first. A matching row may be
  // hundreds of lines deeper in a reference table.
  frame=requestAnimationFrame(()=>{
   const first=hits.values().next().value;
   const rect=first.getBoundingClientRect();
   if(rect.bottom>innerHeight||rect.top<60)
    first.startContainer.parentElement?.scrollIntoView({block:'center',inline:'nearest'});
  });
 }
 function navigate(){
  // A click can emit hashchange before the destination page has mounted.
  if(renderedPath()!==location.pathname)return;
  clear();
  frame=requestAnimationFrame(show);
 }
 function select(event){
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.isComposing)return;
  const byKey=event.type==='keydown';
  if(byKey&&(event.key!=='Enter'||event.target.id!=='localsearch-input'))return;
  const link=byKey?document.querySelector('#localsearch-list .result.selected'):event.target.closest?.('#localsearch-list .result');
  if(!link?.hash)return;
  const terms=new Set();
  for(const mark of link.querySelectorAll('mark')){
   const text=mark.textContent.trim();
   if(text&&text.length<=64)terms.add(text);
   if(terms.size===16)break;
  }
  if(!terms.size)return;
  pending={pathname:link.pathname,hash:link.hash,terms:[...terms].sort((a,b)=>b.length-a.length)};
  if(location.pathname===link.pathname)navigate();
 }
 function dismiss(event){
  if(event.key==='Escape'){pending=undefined;clear();}
 }
 document.addEventListener('click',select,true);
 document.addEventListener('keydown',select,true);
 document.addEventListener('keydown',dismiss);
 window.addEventListener('hashchange',navigate);
 return {navigate,dispose(){
  clear();
  document.removeEventListener('click',select,true);
  document.removeEventListener('keydown',select,true);
  document.removeEventListener('keydown',dismiss);
  window.removeEventListener('hashchange',navigate);
 }};
}
