import {attachDomMentions,MENTION_FRAME_STYLE} from '../../modules/mentions/domMentions.ts';
import type {MentionSource} from '../../modules/mentions/mentionSource.ts';
import {createEffect,createMemo,createSignal,on,onCleanup,onMount,useContext,type JSX} from 'solid-js';
import {attachTypingFocusGestures,type TypingFocusGestures} from './typingFocus.ts';
import {AppContext} from '../../state/context.ts';
import type {ComposeBackground} from '../../theme/appearance.ts';
import {cssColorHex,readableColor,surfaceTone,toggledBackground,UNREADABLE_BELOW,contrastRatio} from './messageBackground.ts';
import {t} from '../../i18n/index.ts';
import {editorBodyBytes} from './editorCounts.ts';
import {cleanEmbeddedImageFilename, EMBEDDED_IMAGE_FILENAME} from './inlineImages.ts';
import {ensureBundledFontPreview} from './nativeFontPreview.ts';
import {fontCss,type DefaultFontOptions} from './fontPreferences.ts';
import {nativeHtmlBody,normalizeHtmlSource} from './htmlSource.ts';
import {HTML_MESSAGE_FONT} from './htmlMessage.ts';
import {BLOCKED_IMAGE_STYLE,blockedImageKind} from '../../viewers/imagePlaceholders.ts';
import * as css from './nativeHtmlEditor.css.ts';
import {NativeHtmlRibbon} from './NativeHtmlRibbon.tsx';
import {stripEditorMarkers} from './htmlMessage.ts';
import {createNativeHtmlCommands} from './nativeHtmlCommands.ts';
import {createNativeFormat,type NativePaint} from './nativeFormatCommands.ts';
import {createPainter} from './FormatControls.tsx';
import {composeFeatureOn,useComposeFeature} from './composeFeatures.ts';
import {mergeFormatting,type PasteMode} from './formatModel.ts';
import {isStyleSet,type StyleSet} from './styleModel.ts';
import {autoPairsOn,continueListsOn,officeShortcutsOn} from './editingPreferences.ts';
import {isBrowserFormatKey,isPairKey,pairForKey} from './typedPairs.ts';
import {createEditorContextMenu} from './editorContextMenu.ts';
import {attachNativeShortcuts,forwardKeyToFrame,type NativeShortcutAttachment} from './shortcuts/attachNative.ts';
import {bodyKeymap} from './shortcuts/features.ts';
import {ComposeShortcutLayer,type ShortcutLayerApi} from './shortcuts/ComposeShortcutLayer.tsx';
import {nativeFindEngine} from './shortcuts/nativeFind.ts';
import {settings} from '../../api/settings.ts';
import {materializeLists,dematerializeLists} from './listMarkers.ts';
import LIST_CSS from './compose-lists.css?raw';
import type {EditorSlots} from './EditorRibbon.tsx';
import type {RichTextApi} from './RichTextEditor.tsx';
import type {VisualPosition} from './draftPresentation.ts';

export interface NativeHtmlBookmark {start:number;end:number;answer?:boolean}
interface NativeViewOptions {
 zoom:()=>number;setZoom:(value:number)=>void;markers:()=>boolean;setMarkers:(value:boolean)=>void;
 contentReady:()=>boolean;position:()=>VisualPosition|undefined;focusOnRestore:()=>boolean;onPosition:()=>void;
}
export interface NativeHtmlVisualApi {capture:()=>Promise<string>;focus:()=>void;insertHtml:(html:string)=>void;refreshImages:()=>void;undo:()=>void;redo:()=>void;historyDepth:()=>{undo:number;redo:number};bookmark:()=>NativeHtmlBookmark|null;position:()=>VisualPosition|undefined}
import type {LinkEdit} from './insert/linkEdit.ts';
const FRAME_DOCUMENT='<!doctype html><html data-mw-native-document="true"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'none\'; style-src \'none\'; img-src data:; font-src data:; connect-src \'none\'; base-uri \'none\'; form-action \'none\'"></head><body></body></html>';

/** An editor-specific isolation contract: the parent may edit this same-origin
 * document, while sandbox and CSP prohibit every child script. Message viewers
 * keep their separate opaque-origin sandbox. Clipboard/drop HTML is sanitized
 * before insertion, so it cannot briefly load resources before being cleaned. */
export function NativeHtmlVisualEditor(props:{mentions?:MentionSource;html:string;revision:number;htmlLimit?:number;reply?:boolean;spellcheckLanguage?:()=>string|undefined;owned:()=>ReadonlySet<string>;embedded?:boolean;preview?:(cid:string)=>Promise<string|null>;upload?:(files:File[])=>Promise<{cid:string;alt:string}[]>;ribbonSlots?:()=>EditorSlots;externalHistory?:boolean;bookmark?:NativeHtmlBookmark;onLinkClick?:(edit:LinkEdit)=>void;onLinkRequest?:(selectedText:string)=>void;onInput:(html:string)=>void;onReady:(api:NativeHtmlVisualApi)=>void;viewOptions?:NativeViewOptions;typingGestures?:TypingFocusGestures|undefined} & DefaultFontOptions):JSX.Element {
 let frame!:HTMLIFrameElement,editor:HTMLDivElement|undefined,disposed=false,documentRevision=0,changed=false,focusPending=false;
 let styles:string[]=[],viewTimer:ReturnType<typeof setTimeout>|undefined,viewSheet:CSSStyleSheet|undefined,viewSheetDoc:Document|undefined;let undoListeners=()=>{};let pending:Promise<void>=Promise.resolve();let editRevision=0;
 let restoredView=false;
 const originals=new WeakMap<Element,Map<string,string>>();
 const [ready,setReady]=createSignal(false);
 createEffect(()=>{
  const language=props.spellcheckLanguage?.();
  if(!ready()||!editor)return;
  for(const node of [editor,editor.ownerDocument.documentElement]){
   if(language)node.setAttribute('lang',language);
   else node.removeAttribute('lang');
  }
 });
 const [failed,setFailed]=createSignal(false);
 const [error,setError]=createSignal(''),[version,setVersion]=createSignal(0),[historyIndex,setHistoryIndex]=createSignal(0),[historyLength,setHistoryLength]=createSignal(1),[api,setApi]=createSignal<RichTextApi|null>(null);
 const app=useContext(AppContext);
 const [localBackground,setLocalBackground]=createSignal<ComposeBackground>('theme');
 const [localMarkers,setLocalMarkers]=createSignal(false),[localZoom,setLocalZoom]=createSignal(100);
 const markers=()=>props.viewOptions?.markers()??localMarkers();
 const zoom=()=>props.viewOptions?.zoom()??localZoom();
 const setZoom=(value:number)=>(props.viewOptions?.setZoom??setLocalZoom)(value);
 const toggleMarkers=()=>(props.viewOptions?.setMarkers??setLocalMarkers)(!markers());
 const background=():ComposeBackground=>app?app.appearancePrefs().composeBackground:localBackground();
 const appTone=():'dark'|'light'=>app?.appearance()==='dark'?'dark':'light';
 const dark=()=>surfaceTone(background(),appTone())==='dark';
 const toggleBackground=()=>{const next=toggledBackground(background(),appTone());if(app)app.setAppearancePrefs({composeBackground:next});else setLocalBackground(next);};
 let history:string[]=[];
 const commands=createNativeHtmlCommands({root:()=>editor,change:()=>emit(),selection:()=>setVersion(value=>value+1),replaceNode:(from,to)=>{const original=originals.get(from);if(original)originals.set(to,original);}});
 const format=createNativeFormat(commands);
 const indentOn=useComposeFeature('format.indent');
 const keyBindings=createMemo(()=>bodyKeymap('html',composeFeatureOn));
 let shortcutLayer:ShortcutLayerApi|undefined;
 let shortcuts:NativeShortcutAttachment|undefined;
 const [fontRequest,setFontRequest]=createSignal(0);
 const [linkRequest,setLinkRequest]=createSignal(0);
 const styleSet=():StyleSet=>{const value=settings()['compose.styles.defaultSet']?.value;return isStyleSet(value)?value:'default';};
 const painter=createPainter<NativePaint>({capture:()=>format.capture(),apply:value=>format.applyPaint(value)});
 const textMenu=createEditorContextMenu({
  scope:()=>String(documentRevision),ownerDocument:()=>frame?.ownerDocument,
  commands:()=>shortcuts?.commands,selected:()=>Boolean(commands.range()&&!commands.range()?.collapsed),
  focus:focusEditor,clipboard:action=>clipboard(action),
  selectAll:()=>{if(editor){const range=editor.ownerDocument.createRange();range.selectNodeContents(editor);commands.setRange(range);}},
 });
 let finishReady!:()=>void;
 const admitted=new Promise<void>(resolve=>{finishReady=resolve;});
 function answerBlock():HTMLParagraphElement|null {return props.reply?editor?.querySelector(':scope > p, :scope > .mw-email-body > p')??null:null;}
 function focusEditor():void {if(!editor||!ready()){focusPending=true;return;}focusPending=false;if(props.reply&&!commands.range()){const range=editor.ownerDocument.createRange();range.selectNodeContents(answerBlock()??editor);range.collapse(true);commands.setRange(range);}else commands.restore();editor.focus({preventScroll:true});}
 function bookmark():NativeHtmlBookmark|null {const range=commands.range();if(!range||!editor)return null;const before=range.cloneRange();before.selectNodeContents(editor);before.setEnd(range.startContainer,range.startOffset);const answer=answerBlock();return {start:before.toString().length,end:before.toString().length+range.toString().length,...(answer&&answer.contains(range.commonAncestorContainer)&&!(answer.textContent??'').replace(/\u200b/g,'').trim()?{answer:true}:{})};}
 function restoreBookmark(value:NativeHtmlBookmark,focus=true):void {if(!editor)return;const answer=value.answer?answerBlock():null;if(answer){const range=editor.ownerDocument.createRange();range.selectNodeContents(answer);range.collapse(true);commands.setRange(range,focus);return;}const walker=editor.ownerDocument.createTreeWalker(editor,4),nodes:Text[]=[];let node:Node|null;while((node=walker.nextNode()))nodes.push(node as Text);const locate=(position:number,nextBoundary:boolean):[Node,number]=>{for(const node of nodes){if(position<node.length||(position===node.length&&!nextBoundary))return [node,position];position-=node.length;}return [editor!,editor!.childNodes.length];};const range=editor.ownerDocument.createRange();range.setStart(...locate(value.start,true));range.setEnd(...locate(value.end,value.start===value.end));commands.setRange(range,focus);}
 function viewPosition():VisualPosition|undefined {
  if(!editor||!restoredView)return undefined;
  const scroll=editor.ownerDocument.scrollingElement,selection=bookmark();
  return {top:scroll?.scrollTop??0,left:scroll?.scrollLeft??0,...(selection?{bookmark:selection}:{})};
 }
 function restoreViewPosition():void {
  const options=props.viewOptions;
  if(restoredView||!editor||!options?.contentReady())return;
  restoredView=true;
  const position=options.position();
  if(!position)return;
  if(position.bookmark) {
   const active=frame.ownerDocument.activeElement===frame&&editor.ownerDocument.activeElement===editor;
   restoreBookmark(position.bookmark,options.focusOnRestore()||active);
  }
  const scroll=editor.ownerDocument.scrollingElement;
  if(scroll){scroll.scrollTop=position.top;scroll.scrollLeft=position.left;}
 }
 function serialize():string {
  if(!editor)return props.html;
  // Restoring a CID on a detached node still starts an image load when the
  // node belongs to the live frame. Keep the serialization in template content.
  const template=editor.ownerDocument.createElement('template');
  const clone=template.content.ownerDocument.importNode(editor,true);
  const nodes=Array.from(editor.querySelectorAll('*')),copies=Array.from(clone.querySelectorAll('*'));
  nodes.forEach((node,index)=>{const copy=copies[index];if(!copy)return;for(const [name,value] of originals.get(node)??[]){if(name.startsWith('style:'))(copy as HTMLElement).style.setProperty(name.slice(6),value);else copy.setAttribute(name,value);}});
  for(const answer of clone.querySelectorAll('[data-mw-native-answer]'))answer.removeAttribute('data-mw-native-answer');
  for(const shown of clone.querySelectorAll('[data-mw-vc]'))shown.removeAttribute('data-mw-vc');
  for(const placeholder of clone.querySelectorAll('[data-mw-ph]'))placeholder.removeAttribute('data-mw-ph');
  for(const caret of clone.querySelectorAll('[data-mw-native-caret]')){caret.removeAttribute('data-mw-native-caret');const text=caret.firstChild;if(text?.nodeType===3&&text.textContent?.startsWith('\u200b'))text.textContent=text.textContent.slice(1);if(!caret.textContent&&!caret.children.length)caret.remove();}
  materializeLists(clone);for(const item of Array.from(clone.querySelectorAll('[data-mw-checked],[data-mw-style-id]'))){item.removeAttribute('data-mw-checked');item.removeAttribute('data-mw-style-id');}
  return styles.map(style=>`<style>${style}</style>`).join('')+clone.innerHTML;
 }
 function record(value:string):void {if(history[historyIndex()]===value)return;history=history.slice(0,historyIndex()+1);history.push(value);if(history.length>101)history.shift();setHistoryIndex(history.length-1);setHistoryLength(history.length);}
 function emit():void {if(!disposed){editRevision++;changed=true;scheduleViewColors();const value=serialize();record(value);props.onInput(value);setVersion(value=>value+1);}}
 function moveHistory(direction:number):void {const next=historyIndex()+direction;if(next<0||next>=history.length)return;const selected=bookmark();setHistoryIndex(next);loadDocument(history[next]);if(selected)restoreBookmark(selected);changed=true;props.onInput(serialize());setVersion(value=>value+1);}
 function previewImages(revision:number):void {
  if(!props.preview||!editor)return;
  for(const image of editor.querySelectorAll<HTMLImageElement>('img')){
   const src=originals.get(image)?.get('src')??'';if(!/^cid:/i.test(src))continue;
   const cid=src.slice(4);if(!props.owned().has(cid))continue;
   void props.preview(cid).then(preview=>{if(disposed||revision!==documentRevision||!image.isConnected||!preview||!/^data:image\/(png|jpeg|gif|webp);base64,[a-z0-9+/]+=*$/i.test(preview))return;image.src=preview;},()=>undefined);
  }
 }

 // View-only automatic text colour (like Outlook): text whose colour does not
 // contrast with what is behind it (a shaded cell, a highlight, the dark or
 // light surface) is shown in a readable colour. The colour lives in a separate
 // sheet keyed by a `data-mw-vc` index that `serialize` and copy strip, so the
 // HTML that is sent or saved never carries it.
 function applyViewColors():void {
  viewTimer=undefined;
  if(disposed||!editor)return;
  const doc=editor.ownerDocument,view=doc.defaultView;if(!view)return;
  for(const shown of editor.querySelectorAll('[data-mw-vc]'))shown.removeAttribute('data-mw-vc');
  const surface=cssColorHex(view.getComputedStyle(doc.body).backgroundColor)??(dark()?'#1e1f22':'#ffffff');
  const rules:string[]=[],index=new Map<string,number>();
  const behind=(element:Element):string=>{for(let node:Element|null=element;node&&node!==doc.body;node=node.parentElement){const found=cssColorHex(view.getComputedStyle(node).backgroundColor);if(found)return found;}return surface;};
  const walker=doc.createTreeWalker(editor,4);let text:Node|null;const seen=new Set<Element>();
  while((text=walker.nextNode())){
   const element=text.parentElement;if(!element||seen.has(element)||!(text.textContent??'').trim())continue;
   seen.add(element);
   const color=cssColorHex(view.getComputedStyle(element).color);if(!color)continue;
   const background=behind(element);
   if(contrastRatio(color,background)>=UNREADABLE_BELOW)continue;
   const shown=readableColor(color,background);if(!shown)continue;
   let slot=index.get(shown);if(slot===undefined){slot=rules.length;index.set(shown,slot);rules.push(`[data-mw-vc="${slot}"]{color:${shown} !important}`);}
   element.setAttribute('data-mw-vc',String(slot));
  }
  if(viewSheetDoc!==doc){viewSheet=undefined;viewSheetDoc=doc;}
  if(!viewSheet){const Sheet=(view as Window&{CSSStyleSheet:typeof CSSStyleSheet}).CSSStyleSheet;viewSheet=new Sheet();doc.adoptedStyleSheets=[...doc.adoptedStyleSheets,viewSheet];}
  while(viewSheet.cssRules.length)viewSheet.deleteRule(0);rules.forEach(rule=>viewSheet!.insertRule(rule,viewSheet!.cssRules.length));
 }
 function scheduleViewColors():void {if(viewTimer===undefined)viewTimer=setTimeout(applyViewColors,120);}
 function installStyles(doc:Document):void {
  const view=doc.defaultView as (Window&{CSSStyleSheet:typeof CSSStyleSheet})|null;
  if(view){
   const host=frame.ownerDocument.defaultView?.getComputedStyle(frame);
   const color=host?.color||'inherit';
   const typography=Object.entries(fontCss(props.defaultFont?.()??{})).map(([key,value])=>`${key}:${value};`).join('');
   const quote=typography
    ? `:where(#mw-native-editor :is(blockquote,.mw-quote-body,p:has(+ :is(blockquote,.mw-quote-body)))){font:${HTML_MESSAGE_FONT};color:${color}}` : '';
   const sheet=new view.CSSStyleSheet();
   sheet.replaceSync([
    `html,body{margin:0;min-height:100%;background:${host?.backgroundColor||'transparent'};color:${color};color-scheme:${dark()?'dark':'light'}}`,
    `html{height:100%}body{box-sizing:border-box;height:100%;padding:calc(.6rem - 1px) calc(.7rem - 1px);font:${HTML_MESSAGE_FONT}}`,
    `#mw-native-editor{box-sizing:border-box;min-height:100%;outline:0;${typography}}img{max-width:100%;height:auto}`,
    quote, BLOCKED_IMAGE_STYLE, LIST_CSS, MENTION_FRAME_STYLE,
    styles.join('\n').replace(/url\([^)]*\bcid:[^)]*\)/gi,'none'),
    markers()?'#mw-native-editor :is(p,li,h1,h2,h3,h4,h5,h6)::after{content:"¶";opacity:.5}':'',
   ].join('\n'));
   doc.adoptedStyleSheets=viewSheet&&viewSheetDoc===doc?[sheet,viewSheet]:[sheet];
  }
  scheduleViewColors();
 }
 function loadDocument(value=props.html):void {
  const doc=frame.contentDocument;if(!doc||!editor)return;
  const revision=++documentRevision;
  changed=false;
  commands.resetSelection();
  const body=nativeHtmlBody(stripEditorMarkers(value));dematerializeLists(body);
  styles=Array.from(body.querySelectorAll('style')).map(style=>style.textContent??'');
  body.querySelectorAll('style').forEach(style=>style.remove());
  const inlineStyles=Array.from(body.querySelectorAll<HTMLElement>('[style]')).map(element=>[element,element.getAttribute('style')??''] as const);
  const remembered=new Map<Element,Map<string,string>>();
  for(const element of body.querySelectorAll<HTMLElement>('*')){
   const original=new Map<string,string>();
   for(const name of ['src','background']){const value=element.getAttribute(name);if(value&&/^cid:/i.test(value)){original.set(name,value);element.removeAttribute(name);}}
   for(const name of Array.from(element.style)){const value=element.style.getPropertyValue(name);if(/url\([^)]*\bcid:/i.test(value))original.set(`style:${name==='background'?'background-image':name==='list-style'?'list-style-image':name}`,name==='background'?element.style.backgroundImage:name==='list-style'?element.style.listStyleImage:value);}
   if(original.size)remembered.set(element,original);
  }
  inlineStyles.forEach(([element])=>element.removeAttribute('style'));
  editor.replaceChildren(...Array.from(body.childNodes).map(node=>doc.importNode(node,true)));
  const imported=Array.from(editor.querySelectorAll<HTMLElement>('*'));
  const source=Array.from(body.querySelectorAll<HTMLElement>('*'));
  const stored=new Map(inlineStyles);
  source.forEach((element,index)=>{const target=imported[index];if(!target)return;const style=stored.get(element);if(style!==undefined)target.style.cssText=style.replace(/url\([^)]*\bcid:[^)]*\)/gi,'none');const original=remembered.get(element);if(original)originals.set(target,original);});
  // An image with nothing to show (a quoted original's blocked or held-back
  // picture) looks as the reader shows it: the same placeholder box. View only:
  // `serialize` and copy drop the marker, and the send path omits the image.
  for(const image of editor.querySelectorAll('img'))if(!originals.has(image)&&!image.getAttribute('src')?.trim()&&!image.getAttribute('srcset')?.trim())image.setAttribute('data-mw-ph',blockedImageKind(image).kind);
  // CSSOM installation works under the inherited application CSP without
  // permitting inline style/script markup in the child document.
  installStyles(doc);
  previewImages(revision);
  setVersion(value=>value+1);
 }
 function insert(event:ClipboardEvent|DragEvent):void {
  event.preventDefault();const data='clipboardData'in event?event.clipboardData:event.dataTransfer;
  if(!data||!editor)return;
  const clipboardHtml=data.getData('text/html'),plain=data.getData('text/plain'),files=Array.from(data.files??[]);
  if(!clipboardHtml&&!plain&&!files.length)return;
  const doc=editor.ownerDocument,selection=doc.getSelection(),range=selection?.rangeCount?selection.getRangeAt(0).cloneRange():null,revision=documentRevision,edit=editRevision;
  pending=pending.catch(()=>undefined).then(async()=>{
   setFailed(false);
   const escape=(value:string)=>value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
   if(props.htmlLimit&&clipboardHtml&&editorBodyBytes(clipboardHtml)>props.htmlLimit)throw new Error('HTML too large');
   let raw=clipboardHtml||`<p>${escape(plain).replace(/\n/g,'<br>')}</p>`;
   // An image copied from a page or a message comes with its markup, whose
   // remote source the policy removes: the image file is what is inserted.
   const imagesOnly=files.length>0&&files.every(file=>file.type.startsWith('image/'))&&(clipboardHtml?(new window.DOMParser().parseFromString(clipboardHtml,'text/html').body.textContent??'').trim()==='':!plain.trim());
   if(imagesOnly||(!clipboardHtml&&!plain&&files.length)){
    if(files.some(file=>!['image/png','image/jpeg','image/gif','image/webp'].includes(file.type)))throw new Error('Unsupported image');
    if(props.upload){const images=await props.upload(files);if(!images.length)throw new Error('Image upload failed');raw=images.map(image=>`<img src="cid:${escape(image.cid)}" alt="${escape(image.alt)}">`).join('');}
    else if(props.embedded){
     const imageTag=(src:string,file:File):string=>{
      const name=cleanEmbeddedImageFilename(file.name);
      return `<img src="${escape(src)}" alt="${escape(file.name)}"${name ? ` ${EMBEDDED_IMAGE_FILENAME}="${escape(name)}"` : ''}>`;
     };
     if(props.htmlLimit&&files.reduce((bytes,file)=>bytes+Math.ceil(file.size/3)*4+editorBodyBytes(imageTag(`data:${file.type};base64,`,file)),editorBodyBytes(serialize()))>props.htmlLimit)throw new Error('Image too large');
     const images=await Promise.all(files.map(file=>new Promise<string>((resolve,reject)=>{if(file.size>(props.htmlLimit??1024*1024)){reject(new Error('Image too large'));return;}const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file);})));
     raw=images.map((src,index)=>imageTag(src,files[index]!)).join('');
    }
    else throw new Error('Image upload unavailable');
   }
   const safe=await normalizeHtmlSource(raw,props.owned(),props.embedded===true);
   if(disposed||revision!==documentRevision||!editor)return;
   const current=commands.range();
   if(edit!==editRevision||(range&&current&&(range.compareBoundaryPoints(0,current)!==0||range.compareBoundaryPoints(2,current)!==0))){setError(t('mail-editor-selection-changed'));return;}
   editor.focus();
   // Import allowlisted nodes without a child-realm HTML string sink. That
   // document intentionally has no Trusted Types policy or executable script.
   const parsed=nativeHtmlBody(safe.html);styles.push(...Array.from(parsed.querySelectorAll('style')).map(style=>style.textContent??''));parsed.querySelectorAll('style').forEach(style=>style.remove());
   const remembered=new Map<Element,Map<string,string>>();
   for(const element of parsed.querySelectorAll<HTMLElement>('*')){
    const original=new Map<string,string>();
    for(const name of ['src','background']){const value=element.getAttribute(name);if(value&&/^cid:/i.test(value)){original.set(name,value);element.removeAttribute(name);}}
    for(const name of Array.from(element.style)){const value=element.style.getPropertyValue(name);if(/url\([^)]*\bcid:/i.test(value)){original.set(`style:${name==='background'?'background-image':name==='list-style'?'list-style-image':name}`,name==='background'?element.style.backgroundImage:name==='list-style'?element.style.listStyleImage:value);element.style.setProperty(name,value.replace(/url\([^)]*\bcid:[^)]*\)/gi,'none'));}}
    if(original.size)remembered.set(element,original);
   }
   const source=Array.from(parsed.querySelectorAll<HTMLElement>('*')),inlineStyles=source.map(element=>element.getAttribute('style'));
   source.forEach(element=>element.removeAttribute('style'));
   const fragment=doc.createDocumentFragment();fragment.append(...Array.from(parsed.childNodes).map(node=>doc.importNode(node,true)));
   const targets=Array.from(fragment.querySelectorAll<HTMLElement>('*'));
   targets.forEach((element,index)=>{const style=inlineStyles[index];if(style!==null&&style!==undefined)element.style.cssText=style.replace(/url\([^)]*\bcid:[^)]*\)/gi,'none');const original=source[index]?remembered.get(source[index]!):undefined;if(original)originals.set(element,original);});
   const last=fragment.lastChild;if(!last)return;
   const insertion=range&&editor.contains(range.commonAncestorContainer)?range:doc.createRange();
   if(insertion!==range){insertion.selectNodeContents(editor);insertion.collapse(false);}
   insertion.deleteContents();insertion.insertNode(fragment);insertion.setStartAfter(last);insertion.collapse(true);selection?.removeAllRanges();selection?.addRange(insertion);
   installStyles(doc);previewImages(revision);commands.remember();emit();
  });
  void pending.catch(()=>{if(!disposed)setFailed(true);});
 }
 /** The caret for an insertion from outside the frame: the user's last one, or
  * with none yet, where the user writes: above a quoted original (its first
  * paragraph), else the end. */
 function restoreForInsert():void {
  if(editor&&!commands.range()){const answer=editor.querySelector('blockquote,.mw-quote-body')?editor.querySelector(':scope > p'):null;if(answer){const range=editor.ownerDocument.createRange();range.selectNodeContents(answer);range.collapse(true);commands.setRange(range);}}
  commands.restore();
 }
 function imageFiles(files:File[]):void {restoreForInsert();insert({preventDefault(){},clipboardData:{files,getData:()=>''}} as unknown as ClipboardEvent);}
 async function performClipboard(action:'copy'|'cut'|'paste',mode:PasteMode='keep'):Promise<void> {
  const host=editor;if(!host)return;commands.restore();const revision=documentRevision,range=commands.range();
  try{
   if(action!=='paste'){if(!host.ownerDocument.execCommand(action))throw new Error('Clipboard unavailable');commands.remember();return;}
   const clipboard=frame.ownerDocument.defaultView?.navigator.clipboard;if(!clipboard)throw new Error('Clipboard unavailable');let html='',plain='';
   if(clipboard.read){const items=await clipboard.read();const item=items.find(item=>item.types.includes('text/html')||item.types.includes('text/plain'));if(!item)throw new Error('No text');const type=item.types.includes('text/html')?'text/html':'text/plain',blob=await item.getType(type);if(blob.size>(type==='text/html'?(props.htmlLimit??786432):786432))throw new Error('Too large');const value=await blob.text();if(type==='text/html')html=value;else plain=value;}else plain=await clipboard.readText();
   const current=commands.range();if(disposed||revision!==documentRevision||!range||!current||range.compareBoundaryPoints(0,current)!==0||range.compareBoundaryPoints(2,current)!==0){setError(t('mail-editor-selection-changed'));return;}
   if(plain.length>786432)throw new Error('Too large');commands.restore();{const merged=(()=>{if(mode!=='merge'||!html)return html;const parsed=new window.DOMParser().parseFromString(html,'text/html');mergeFormatting(parsed.body);return parsed.body.innerHTML;})();const text=plain||(html?new window.DOMParser().parseFromString(html,'text/html').body.textContent??'':'');insert({preventDefault(){},clipboardData:{files:[],getData:(type:string)=>type==='text/html'?(mode==='text'?'':merged):(mode==='text'?text:plain)}} as unknown as ClipboardEvent);};setError('');
  }catch(error){if(!disposed)setError(t('mail-editor-clipboard-unavailable'));if(action==='paste')throw error;}
 }
 function clipboard(action:'copy'|'cut'|'paste',mode:PasteMode='keep'):Promise<void>{const prior=pending,work=performClipboard(action,mode);if(action==='paste'){pending=Promise.all([prior,work]).then(()=>undefined);void pending.catch(()=>undefined);}return work.catch(()=>undefined);}
 function pairKey(event:KeyboardEvent):boolean {
  if(!isPairKey(event.key)||!autoPairsOn()||shortcuts?.commands.composing())return false;
  commands.remember();
  const range=commands.range(),doc=editor?.ownerDocument;
  if(!range||!doc||commands.current()?.closest('code,pre'))return false;
  const {startContainer,endContainer,startOffset,endOffset}=range;
  const before=startContainer.nodeType===3?(startContainer.textContent??'').charAt(startOffset-1):'';
  const after=endContainer.nodeType===3?(endContainer.textContent??'').charAt(endOffset):'';
  const edit=pairForKey(event,!range.collapsed,before,after);
  if(!edit)return false;
  if(edit.kind==='move'){
   range.setStart(endContainer,endOffset+1);range.collapse(true);commands.setRange(range);
  }else if(range.collapsed){
   const pair=doc.createTextNode(edit.open+edit.close);range.insertNode(pair);range.setStart(pair,1);range.collapse(true);
   commands.setRange(range);commands.commit();
  }else{
   const end=range.cloneRange(),start=range.cloneRange(),close=doc.createTextNode(edit.close),open=doc.createTextNode(edit.open);
   end.collapse(false);end.insertNode(close);start.collapse(true);start.insertNode(open);
   range.setStartAfter(open);range.setEndBefore(close);commands.setRange(range);commands.commit();
  }
  return true;
 }
 function addListLineBreak(doc:Document):boolean {
  if(continueListsOn())return false;
  commands.remember();
  const range=commands.range(),item=commands.current()?.closest('li');
  if(!range||!item?.contains(range.commonAncestorContainer))return false;
  const line=doc.createElement('br');
  range.deleteContents();range.insertNode(line);range.setStartAfter(line);range.collapse(true);
  commands.setRange(range);commands.commit();return true;
 }
 function loaded():void {
  const doc=frame.contentDocument;if(!doc||disposed||doc.documentElement.getAttribute('data-mw-native-document')!=='true')return;
  if(editor?.ownerDocument===doc&&editor.isConnected)return;
  undoListeners();restoredView=false;editor=doc.createElement('div');editor.id='mw-native-editor';editor.contentEditable='true';editor.tabIndex=0;editor.setAttribute('role','textbox');editor.setAttribute('aria-multiline','true');editor.setAttribute('aria-label',t('mail-compose-body'));editor.style.zoom=String(zoom()/100);doc.body.replaceChildren(editor);
  const input=()=>{commands.remember();emit();};const paste=(event:ClipboardEvent)=>insert(shortcuts?.pasteEvent(event)??event);const drop=(event:Event)=>{const dragEvent=event as DragEvent;const range=doc.caretRangeFromPoint?.(dragEvent.clientX,dragEvent.clientY);if(range){const selection=doc.getSelection();selection?.removeAllRanges();selection?.addRange(range);}insert(dragEvent);};
  const before=(event:Event)=>{const type=(event as InputEvent).inputType;if(['insertFromPaste','insertFromDrop'].includes(type))event.preventDefault();if(type==='historyUndo'||type==='historyRedo'){event.preventDefault();moveHistory(type==='historyUndo'?-1:1);}};
  const key=(event:KeyboardEvent)=>{
   if(event.defaultPrevented||event.isComposing||shortcuts?.commands.composing())return;
   if(event.ctrlKey||event.metaKey||event.altKey||event.key==='Tab'||event.key==='ContextMenu'||event.key==='F10')commands.remember();
   if(editor)textMenu.onKeyDown(event,editor,frame);
   if(event.defaultPrevented)return;
   if(event.key==='Escape'&&painter.sticky()){painter.cancel();event.preventDefault();return;}
   if((!officeShortcutsOn()&&isBrowserFormatKey(event))||pairKey(event)){event.preventDefault();return;}
   if(event.key==='Enter'&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.shiftKey&&addListLineBreak(doc)){event.preventDefault();return;}
   if(!officeShortcutsOn()&&event.key==='Tab'&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&indentOn()&&commands.current()?.closest('li')){event.preventDefault();commands.remember();format.indent(event.shiftKey?-1:1);return;}
   if(!(event.ctrlKey||event.metaKey)||event.altKey)return;if(event.key.toLowerCase()==='z'||event.key.toLowerCase()==='y'){event.preventDefault();moveHistory(event.key.toLowerCase()==='y'||event.shiftKey?1:-1);}};
  const contextMenu=(event:MouseEvent)=>{if(editor&&editor.contains(event.target as Node)){commands.remember();textMenu.open(event,editor,frame);}};
  const positionChanged=()=>{if(restoredView)props.viewOptions?.onPosition();};
  const selection=()=>{commands.remember();positionChanged();};
  doc.addEventListener('scroll',positionChanged,{passive:true});
  const click=(event:Event)=>{const target=event.target as Element|null;
   const item=typeof target?.closest==='function'?target.closest('li[data-mw-checked]'):null;
   if(item&&item.parentElement?.getAttribute('data-mw-list')==='check'){const box=item.getBoundingClientRect(),x=(event as MouseEvent).clientX,rtl=doc.defaultView?.getComputedStyle(item).direction==='rtl';if(rtl?x>box.right:x<box.left){event.preventDefault();commands.remember();format.toggleChecked(item as HTMLElement);return;}}
   const anchor=typeof target?.closest==='function'?target.closest('a'):null;
   if(anchor){event.preventDefault();const pointer=event as MouseEvent;if(props.onLinkClick&&pointer.button===0&&!pointer.ctrlKey&&!pointer.metaKey){const link=anchor as HTMLAnchorElement;props.onLinkClick({caption:link.textContent??'',href:link.getAttribute('href')??'',title:link.getAttribute('title')??'',newTab:link.getAttribute('target')==='_blank',apply(next){commands.remember();link.setAttribute('href',next.href);if(next.title)link.setAttribute('title',next.title);else link.removeAttribute('title');if(next.newTab&&/^https?:/i.test(next.href)){link.setAttribute('target','_blank');link.setAttribute('rel','noopener noreferrer');}else{link.removeAttribute('target');link.removeAttribute('rel');}if(next.caption!==''&&next.caption!==link.textContent)link.textContent=next.caption;emit();},remove(){commands.remember();link.replaceWith(...Array.from(link.childNodes));emit();}});}}};
  const focus=(event:Event)=>{if(editor&&event.target&&editor.contains(event.target as Node)&&doc.activeElement!==editor)editor.focus({preventScroll:true});};
  const copy=(event:ClipboardEvent)=>{const selection=doc.getSelection();if(!editor||!event.clipboardData||!selection?.rangeCount||selection.isCollapsed)return;const range=selection.getRangeAt(0);if(!editor.contains(range.commonAncestorContainer))return;const inert=doc.implementation.createHTMLDocument(''),container=inert.createElement('div');container.append(inert.importNode(range.cloneContents(),true));container.querySelectorAll('[data-mw-vc]').forEach(shown=>shown.removeAttribute('data-mw-vc'));container.querySelectorAll('[data-mw-ph]').forEach(placeholder=>placeholder.removeAttribute('data-mw-ph'));const sourceImages=Array.from(editor.querySelectorAll('img')).filter(image=>range.intersectsNode(image));Array.from(container.querySelectorAll('img')).forEach((image,index)=>{const source=sourceImages[index];const src=source?originals.get(source)?.get('src'):undefined;if(src)image.setAttribute('src',src);});event.clipboardData.setData('text/html',styles.map(style=>`<style>${style}</style>`).join('')+container.innerHTML);event.clipboardData.setData('text/plain',selection.toString());event.preventDefault();if(event.type==='cut'){doc.execCommand('delete');emit();}};
  doc.addEventListener('input',input);doc.addEventListener('paste',paste);doc.addEventListener('drop',drop);doc.addEventListener('beforeinput',before);doc.addEventListener('click',click);doc.addEventListener('pointerdown',focus);doc.addEventListener('copy',copy);doc.addEventListener('cut',copy);doc.addEventListener('selectionchange',selection);doc.addEventListener('keydown',key);const release=()=>{if(painter.sticky()&&!doc.getSelection()?.isCollapsed){commands.remember();painter.apply();}};doc.addEventListener('mouseup',release);
  doc.addEventListener('contextmenu',contextMenu);
  const stopMentions=props.mentions&&editor?attachDomMentions(editor,props.mentions,emit):()=>undefined;
  const stopTypingFocus=props.typingGestures?attachTypingFocusGestures(doc,props.typingGestures):undefined;
  shortcuts=attachNativeShortcuts(doc,{
   commands,format,enabled:officeShortcutsOn,keymap:keyBindings,styleSet,
   forward:forwardKeyToFrame(frame),paste:mode=>void clipboard('paste',mode),
   ui:{
    requestLink:request=>shortcutLayer?.ui.requestLink(request),
    openFontDialog:()=>setFontRequest(value=>value+1),openFindReplace:()=>shortcutLayer?.ui.openFindReplace(),
    report:message=>shortcutLayer?.ui.report(message),dateTimeText:()=>shortcutLayer?.ui.dateTimeText()??'',
   },
  });
  undoListeners=()=>{shortcuts?.detach();shortcuts=undefined;stopTypingFocus?.();stopMentions();textMenu.close(false);doc.removeEventListener('contextmenu',contextMenu);doc.removeEventListener('mouseup',release);doc.removeEventListener('input',input);doc.removeEventListener('paste',paste);doc.removeEventListener('drop',drop);doc.removeEventListener('beforeinput',before);doc.removeEventListener('click',click);doc.removeEventListener('pointerdown',focus);doc.removeEventListener('copy',copy);doc.removeEventListener('cut',copy);doc.removeEventListener('selectionchange',selection);doc.removeEventListener('keydown',key);doc.removeEventListener('scroll',positionChanged);};
  loadDocument();history=[props.html];setHistoryIndex(0);setHistoryLength(1);if(props.bookmark)restoreBookmark(props.bookmark);restoreViewPosition();setReady(true);finishReady();if(focusPending)focusEditor();
 }
 createEffect(()=>{version();if(editor)void ensureBundledFontPreview(editor);});
 createEffect(on(()=>props.revision,()=>{if(ready()){const prior=bookmark();loadDocument();record(props.html);if(prior)restoreBookmark(prior);restoreViewPosition();}},{defer:true}));
 createEffect(()=>{background();app?.theme();app?.appearance();markers();props.defaultFont?.();if(ready())queueMicrotask(()=>{if(!disposed&&editor){installStyles(editor.ownerDocument);void ensureBundledFontPreview(editor);}});});
 createEffect(()=>{const value=zoom();if(ready()&&editor)editor.style.zoom=String(value/100);});
 onMount(()=>{const root=frame.ownerDocument.documentElement,observer=new MutationObserver(()=>{if(!disposed&&editor)installStyles(editor.ownerDocument);});observer.observe(root,{attributes:true});onCleanup(()=>observer.disconnect());});
 onMount(()=>{const editorApi:NativeHtmlVisualApi={async capture(){await admitted;let latest:Promise<void>;do{latest=pending;await latest;}while(latest!==pending);if(disposed)throw new DOMException('Editor closed','AbortError');return changed?serialize():stripEditorMarkers(props.html);},focus:focusEditor,refreshImages:()=>previewImages(documentRevision),undo:()=>moveHistory(-1),redo:()=>moveHistory(1),historyDepth:()=>({undo:historyIndex(),redo:historyLength()-historyIndex()-1}),bookmark,position:viewPosition,insertHtml:value=>{restoreForInsert();insert({preventDefault(){},clipboardData:{files:[],getData:(type:string)=>type==='text/html'?value:''}} as unknown as ClipboardEvent);}};setApi({...editorApi,appendHtml:value=>{commands.restore();insert({preventDefault(){},clipboardData:{files:[],getData:(type:string)=>type==='text/html'?value:''}} as unknown as ClipboardEvent);},setHtml:value=>{pending=normalizeHtmlSource(value,props.owned(),props.embedded===true).then(safe=>{if(disposed)return;loadDocument(safe.html);emit();});void pending.catch(()=>setFailed(true));}});props.onReady(editorApi);});
 onCleanup(()=>{disposed=true;if(viewTimer!==undefined)clearTimeout(viewTimer);finishReady();undoListeners();});
 return <div class={css.visual}><NativeHtmlRibbon defaultFont={props.defaultFont} saveFont={props.saveFont} canSaveFont={props.canSaveFont} commands={commands} version={version} ready={ready} {...(props.ribbonSlots?{ribbonSlots:props.ribbonSlots}:{})} {...(props.externalHistory===undefined?{}:{externalHistory:props.externalHistory})} history={api} fontDialogRequest={fontRequest} linkDialogRequest={linkRequest} format={format} painter={painter} clipboard={clipboard} images={imageFiles} canImages={Boolean(props.upload||props.embedded)} report={setError} zoom={setZoom} view={()=>({dark:dark(),markers:markers(),zoom:zoom()})} toggleView={kind=>{if(kind==='dark')toggleBackground();else toggleMarkers();}}/>
  <ComposeShortcutLayer engine={nativeFindEngine(commands)} focusBody={focusEditor} version={version}
    register={layer=>{shortcutLayer=layer;}} openFontDialog={()=>setFontRequest(value=>value+1)}
    requestLink={({selectedText,edit})=>{if(edit&&props.onLinkClick)props.onLinkClick(edit);else if(props.onLinkRequest)props.onLinkRequest(selectedText);else setLinkRequest(value=>value+1);}}/>
  <iframe ref={frame} class={css.frame} data-surface={background()} title={t('mail-compose-html-visual')} sandbox="allow-same-origin" referrerPolicy="no-referrer" srcdoc={FRAME_DOCUMENT} onLoad={loaded}/>
  {textMenu.menu()}<span role="status">{error()|| (failed()?t('mail-compose-html-failed'):'')}</span></div>;
}
