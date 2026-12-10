import type {DefaultFontOptions} from './fontPreferences.ts';
import type {MentionSource} from '../../modules/mentions/mentionSource.ts';
import {createEffect,createSignal,createUniqueId,on,onCleanup,onMount,Show,type JSX} from 'solid-js';
import {normalizeHtmlSource} from './htmlSource.ts';
import {NativeHtmlVisualEditor,type NativeHtmlVisualApi} from './NativeHtmlVisualEditor.tsx';
import type {RichTextApi} from './RichTextEditor.tsx';
import {createEditorRibbon,EditorRibbon,EDITOR_TABS,type EditorSlots} from './EditorRibbon.tsx';
import {RibbonGroup,RibbonItem} from '../bars/index.ts';
import {InRibbonSlot} from './ribbonParts.tsx';
import {Icon} from '../Icon.tsx';
import {HtmlCodeField} from './HtmlCodeField.tsx';
import {HtmlSourcePreview} from './HtmlSourcePreview.tsx';
import {readDraftPresentation,writeDraftPresentation,type DraftPresentationScope,type DraftRibbonTab,type EditorScroll,type SourcePosition,type VisualPosition} from './draftPresentation.ts';
import {t} from '../../i18n/index.ts';
import * as css from './nativeHtmlEditor.css.ts';
/** Source editing preserves native email layout through the HTML allowlist. Never renders raw HTML; `onChange` also gives the source as typed.
 * `externalText` (the composer's plain body) is reconciled in; `embedded` keeps raster `data:` images (signatures). */
import type {LinkEdit} from './insert/linkEdit.ts';
import type {TypingFocusGestures} from './typingFocus.ts';
export default function HtmlSourceEditor(props:{mentions?:MentionSource;initialHtml:string;htmlLimit?:number;reply?:boolean;spellcheckLanguage?:()=>string|undefined;externalText?:()=>string;owned:()=>ReadonlySet<string>;embedded?:boolean;preview?:(cid:string)=>Promise<string|null>;upload?:(files:File[])=>Promise<{cid:string;alt:string}[]>;ribbonSlots?:()=>EditorSlots;externalHistory?:boolean;onLinkClick?:(edit:LinkEdit)=>void;onLinkRequest?:(selectedText:string)=>void;onChange:(html:string,text:string,source:string)=>void;onReady:(api:RichTextApi)=>void;presentationScope?:DraftPresentationScope|undefined;canSavePresentation?:()=>boolean;ribbonTab?:()=>DraftRibbonTab;restoreRibbonTab?:(tab:DraftRibbonTab)=>void;typingGestures?:TypingFocusGestures|undefined} & DefaultFontOptions):JSX.Element {
 const scope=props.presentationScope;
 const saved=scope?readDraftPresentation(scope):undefined;
 let sourcePosition:SourcePosition|undefined=saved?.source;
 let previewPosition:EditorScroll|undefined=saved?.preview;
 let visualPosition:VisualPosition|undefined=saved?.visual;
 let focusVisualOnRestore=false;
 let viewSaveTimer:ReturnType<typeof setTimeout>|undefined;
 const [focusPending,setFocusPending]=createSignal(false);const [source,setSource]=createSignal(props.initialHtml);const [processing,setProcessing]=createSignal(false);const [failed,setFailed]=createSignal(false);let field!:HTMLTextAreaElement;let lastText=props.externalText?.()??'';
 let revision=0,disposed=false,pending:Promise<void>=Promise.resolve();
 const [view,setView]=createSignal<'visual'|'source'>(saved?.view??'visual');const [normalized,setNormalized]=createSignal('');const [visualRevision,setVisualRevision]=createSignal(0);const [visual,setVisual]=createSignal<NativeHtmlVisualApi>();
 const [contentReady,setContentReady]=createSignal(false);
 const [splitPreview,setSplitPreview]=createSignal(saved?.split??false);
 const [zoom,setZoom]=createSignal(saved?.zoom??100);
 const [markers,setMarkers]=createSignal(saved?.markers??false);
 const splitVisible=()=>view()==='source'&&splitPreview();
 const viewId=createUniqueId();
 const own=props.ribbonSlots===undefined?createEditorRibbon():undefined;
 const slots=()=>props.ribbonSlots?.()??own?.slots()??{};
 const ribbonTab=()=>props.ribbonTab?.()??own?.tab();
 function collectSourcePosition():void {
  if(view()!=='source'||!field)return;
  sourcePosition={start:field.selectionStart,end:field.selectionEnd,direction:field.selectionDirection,top:field.scrollTop,left:field.scrollLeft};
 }
 function flushPresentation():void {
  if(viewSaveTimer===undefined)return;
  clearTimeout(viewSaveTimer);viewSaveTimer=undefined;
  if(!scope||props.canSavePresentation?.()===false)return;
  if(view()==='visual')visualPosition=visual()?.position()??visualPosition;
  const ribbon=ribbonTab();
  writeDraftPresentation(scope,{view:view(),split:splitPreview(),zoom:zoom(),markers:markers(),
   ...(sourcePosition?{source:sourcePosition}:{}),...(previewPosition?{preview:previewPosition}:{}),
   ...(visualPosition?{visual:visualPosition}:{}),...(ribbon?{ribbon}:{})});
 }
 function queuePresentation():void {
  if(!scope||props.canSavePresentation?.()===false||viewSaveTimer!==undefined)return;
  viewSaveTimer=setTimeout(flushPresentation,150);
 }
 createEffect(on(()=>[view(),splitPreview(),zoom(),markers(),ribbonTab()],queuePresentation,{defer:true}));
 onMount(()=>{
  if(saved?.ribbon){
   if(props.restoreRibbonTab)props.restoreRibbonTab(saved.ribbon);
   else if(saved.ribbon==='format'||saved.ribbon==='insert'||saved.ribbon==='table')own?.setTab(saved.ribbon);
  }
  if(scope)window.addEventListener('pagehide',flushPresentation);
 });
 onCleanup(()=>{flushPresentation();if(scope)window.removeEventListener('pagehide',flushPresentation);});
 onCleanup(()=>{disposed=true;revision++;});
 function publish(value:string,updateVisual=true):void{
  const current=++revision;setProcessing(true);setFailed(false);
  pending=normalizeHtmlSource(value,props.owned(),props.embedded===true,props.externalText!==undefined).then(result=>{
   if(disposed||current!==revision)return;
   lastText=result.text;setNormalized(result.html);setContentReady(true);if(updateVisual)setVisualRevision(current=>current+1);props.onChange(result.html,lastText,value);
  }).catch(error=>{if(!disposed&&current===revision)setFailed(true);throw error;}).finally(()=>{if(!disposed&&current===revision)setProcessing(false);});
  // A textarea edit has no awaiting caller; save/send await the same promise.
  void pending.catch(()=>undefined);
 }
 async function settle():Promise<void>{let latest:Promise<void>;do{latest=pending;try{await latest;}catch(error){if(latest===pending)throw error;}}while(latest!==pending);}
 async function whenReady():Promise<void>{await settle();if(view()==='visual'&&visual()){const value=await visual()!.capture();const safe=await normalizeHtmlSource(value,props.owned(),props.embedded===true);if(safe.html!==normalized()){setSource(value);publish(value,false);await settle();}}}
 function replace(value:string):void{setSource(value);publish(value);}
 function activateView(next:'visual'|'source'):void {
  collectSourcePosition();
  visualPosition=visual()?.position()??visualPosition;
  focusVisualOnRestore=next==='visual';
  setVisual(undefined);setView(next);
 }
 async function changeView(next:'visual'|'source'):Promise<void>{if(next===view())return;try{await whenReady();if(!disposed)activateView(next);}catch{if(disposed)return;setFailed(true);if(next==='source')activateView(next);}}
 function toggleSplitPreview():void {
  const enable=!splitVisible();
  setSplitPreview(enable);
  if(enable)void changeView('source');
 }
 function tabKey(event:KeyboardEvent):void{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const group=event.currentTarget as HTMLElement,next=event.key==='Home'?'visual':event.key==='End'?'source':view()==='visual'?'source':'visual';void changeView(next).then(()=>{if(view()===next)group.querySelector<HTMLElement>(`[data-view="${next}"]`)?.focus();});}
 onMount(()=>{publish(source());props.onReady({setHtml:replace,appendHtml:value=>replace(source()+value),insertHtml:(value:string)=>{if(view()==='visual'&&visual()){visual()!.insertHtml(value);return;}if(view()==='source'&&field){const from=field.selectionStart??source().length,to=field.selectionEnd??from;replace(source().slice(0,from)+value+source().slice(to));}else replace(source()+value);},whenReady,focus:()=>{if(view()==='visual')setFocusPending(true);else field.focus();},refreshImages:()=>visual()?.refreshImages(),undo:()=>visual()?.undo(),redo:()=>visual()?.redo(),historyDepth:()=>visual()?.historyDepth()??{undo:0,redo:0}});});
 createEffect(()=>{if(focusPending()&&!processing()&&visual()){setFocusPending(false);visual()!.focus();}});
 createEffect(()=>{const external=props.externalText;if(external===undefined)return;const value=external();if(value!==lastText){lastText=value;replace(`<p>${value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>')}</p>`);}});
 return <div class={`compose-source ${css.root}`}>
  <Show when={own}>{state=><EditorRibbon state={state()} tabs={EDITOR_TABS.map(id=>({id}))} visible={()=>EDITOR_TABS} history={()=>{const api=visual();return api?{...api,setHtml:replace,appendHtml:value=>replace(source()+value)}:null;}} showHistory={()=>!props.externalHistory}/>}</Show>
  <Show when={slots().htmlView} keyed>{target=><InRibbonSlot target={target}><RibbonGroup label={t('mail-compose-format-html')} priority={85} icon="fileCode" testId="html-view-group"><RibbonItem size="large"><div class={css.views} role="tablist" aria-label={t('mail-compose-format-html')} onKeyDown={tabKey}>
   <button id={`${viewId}-visual`} type="button" class={`compose-rt__btn ${css.viewTab}`} role="tab" data-view="visual" aria-controls={`${viewId}-panel`} aria-selected={view()==='visual'} tabIndex={view()==='visual'?0:-1} onMouseDown={event=>event.preventDefault()} onClick={()=>void changeView('visual')}><Icon name="eye"/>{t('mail-compose-html-visual')}</button>
   <button id={`${viewId}-source`} type="button" class={`compose-rt__btn ${css.viewTab}`} role="tab" data-view="source" aria-controls={`${viewId}-panel`} aria-selected={view()==='source'} tabIndex={view()==='source'?0:-1} onMouseDown={event=>event.preventDefault()} onClick={()=>void changeView('source')}><Icon name="fileCode"/>{t('mail-compose-html-source')}</button>
  </div></RibbonItem>
  <RibbonItem size="large">
    <button type="button" class={`compose-rt__btn ${css.viewTab}`} aria-pressed={splitVisible()}
      aria-controls={`${viewId}-panel`} onMouseDown={event=>event.preventDefault()} onClick={toggleSplitPreview}>
      <Icon name="layoutColumns"/>{t('mail-compose-html-split-preview')}
    </button>
  </RibbonItem></RibbonGroup></InRibbonSlot>}</Show>
  <div class={css.panel} role="tabpanel" id={`${viewId}-panel`} aria-labelledby={`${viewId}-${view()}`}>
    <Show when={view()==='source'} fallback={<NativeHtmlVisualEditor typingGestures={props.typingGestures} defaultFont={props.defaultFont} saveFont={props.saveFont} canSaveFont={props.canSaveFont} viewOptions={{zoom, setZoom, markers, setMarkers, contentReady, position:()=>visualPosition, focusOnRestore:()=>focusVisualOnRestore, onPosition:queuePresentation}} {...(props.spellcheckLanguage?{spellcheckLanguage:props.spellcheckLanguage}:{})} {...(props.mentions?{mentions:props.mentions}:{})} {...(props.onLinkClick?{onLinkClick:props.onLinkClick}:{})} {...(props.onLinkRequest?{onLinkRequest:props.onLinkRequest}:{})} {...(props.htmlLimit===undefined?{}:{htmlLimit:props.htmlLimit})} {...(props.reply===undefined?{}:{reply:props.reply})} html={normalized()} revision={visualRevision()} owned={props.owned} {...(props.embedded===undefined?{}:{embedded:props.embedded})} {...(props.preview?{preview:props.preview}:{})} {...(props.upload?{upload:props.upload}:{})} ribbonSlots={slots} {...(props.externalHistory===undefined?{}:{externalHistory:props.externalHistory})} onReady={setVisual} onInput={value=>{setSource(value);publish(value,false);}}/>}>
      <p class={css.sourceHelp}>{t('mail-compose-html-help')}</p>
      <div class={css.sourcePanes} classList={{[css.splitPanes]:splitVisible()}}>
        <HtmlCodeField source={source()} busy={processing()} maxLength={props.htmlLimit??786432} inputRef={area=>{field=area;}} onInput={replace}
          position={()=>sourcePosition} onPosition={()=>{collectSourcePosition();queuePresentation();}}/>
        <Show when={splitVisible()}>
          <div class={css.previewPane}>
            <HtmlSourcePreview html={normalized()} owned={props.owned} ready={()=>!processing()}
              scrollPosition={()=>previewPosition} onScrollPosition={scroll=>{previewPosition=scroll;queuePresentation();}}
              {...(props.embedded===undefined?{}:{embedded:props.embedded})}
              {...(props.preview?{preview:props.preview}:{})} defaultFont={props.defaultFont}/>
          </div>
        </Show>
      </div>
    </Show>
  </div>
  <span role="status">{failed()?t('mail-compose-html-failed'):processing()?t('mail-compose-html-processing'):''}</span><Show when={failed()}><button type="button" class="btn" onClick={()=>publish(source())}>{t('common-retry')}</button></Show>
 </div>;
}
