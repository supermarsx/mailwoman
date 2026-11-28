import {settings} from '../api/settings.ts';

export const MAIL_SELECT_ALL_MODES=['context','list','message','native'] as const;
export type MailSelectAllMode=typeof MAIL_SELECT_ALL_MODES[number];
export type MailSelectionPane='list'|'reader';
export const isMailSelectAllMode=(value:unknown):value is MailSelectAllMode=>typeof value==='string'&&(MAIL_SELECT_ALL_MODES as readonly string[]).includes(value);
export function mailSelectAllPolicy(){const map=settings(),mode=map['mail.selectAllMode']?.value;return {mode:isMailSelectAllMode(mode)?mode:'context' as MailSelectAllMode,preferHovered:map['mail.selectAllPreferHovered']?.value!==false};}
export function selectAllDestination(mode:MailSelectAllMode,preferHovered:boolean,input:{hovered?:MailSelectionPane|undefined;focused?:MailSelectionPane|undefined;messageAvailable:boolean;listAvailable:boolean}):MailSelectionPane|null{
 const available=(kind:MailSelectionPane)=>kind==='reader'?input.messageAvailable:input.listAvailable;
 if(mode==='native')return null;
 if(mode==='list')return input.listAvailable?'list':null;
 if(mode==='message')return input.messageAvailable?'reader':null;
 if(preferHovered&&input.hovered&&available(input.hovered))return input.hovered;
 if(input.focused&&available(input.focused))return input.focused;
 return input.messageAvailable?'reader':input.listAvailable?'list':null;
}
interface Target {kind:MailSelectionPane;element:()=>HTMLElement|undefined;available:()=>boolean;run:()=>void|Promise<void>;onError?:()=>void}
const targets=new Map<number,Target>(),documents=new Map<Document,()=>void>();
let nextId=0,hovered:number|undefined,focused:number|undefined;
function usable(target:Target):boolean{const node=target.element();return !!node?.isConnected&&!node.closest('[hidden],[inert]')&&node.getClientRects().length>0&&node.ownerDocument.defaultView?.getComputedStyle(node).visibility!=='hidden'&&target.available();}
function find(node:EventTarget|null):number|undefined{if(!node||!('nodeType' in node))return;return [...targets].find(([,target])=>usable(target)&&target.element()!.contains(node as Node))?.[0];}
function editor(event:KeyboardEvent):boolean{return event.composedPath().some(value=>value&&typeof value==='object'&&'nodeType' in value&&(value as Node).nodeType===1&&!!(value as Element).closest('input,textarea,select,[role="dialog"],[role="alertdialog"],dialog,[role="textbox"],[contenteditable]:not([contenteditable="false"])'));}
function keydown(event:KeyboardEvent):void{
 if(event.defaultPrevented||event.isComposing||event.altKey||event.shiftKey||event.ctrlKey===event.metaKey||event.key.toLowerCase()!=='a'||editor(event))return;
 const source=event.target&&'nodeType' in event.target?(event.target as HTMLElement):undefined;
 if(requestMailSelectAll(source)){event.preventDefault();event.stopPropagation();}
}
function attach(doc:Document):void{
 if(documents.has(doc))return;
 const point=(event:Event)=>{hovered=find(event.target);};
 const focus=(event:Event)=>{const id=find(event.target);if(id!==undefined)focused=id;};
 doc.addEventListener('keydown',keydown,true);doc.addEventListener('pointerover',point,true);doc.addEventListener('focusin',focus,true);
 documents.set(doc,()=>{doc.removeEventListener('keydown',keydown,true);doc.removeEventListener('pointerover',point,true);doc.removeEventListener('focusin',focus,true);});
}
/** Reader also calls this for the authenticated Ctrl+A relay from its opaque frame. */
export function requestMailSelectAll(source?:HTMLElement):boolean{
 const policy=mailSelectAllPolicy(),sourceId=find(source??null);
 const valid=[...targets].filter(([,target])=>usable(target));
 const hoveredTarget=hovered===undefined?undefined:targets.get(hovered),focusedTarget=sourceId===undefined?focused===undefined?undefined:targets.get(focused):targets.get(sourceId);
 const kind=selectAllDestination(policy.mode,policy.preferHovered,{hovered:hoveredTarget&&usable(hoveredTarget)?hoveredTarget.kind:undefined,focused:focusedTarget&&usable(focusedTarget)?focusedTarget.kind:undefined,messageAvailable:valid.some(([,target])=>target.kind==='reader'),listAvailable:valid.some(([,target])=>target.kind==='list')});
 if(!kind)return false;
 const preferred=[hovered,sourceId,focused].find(id=>id!==undefined&&valid.some(([key,target])=>key===id&&target.kind===kind));
 const target=valid.find(([id,target])=>target.kind===kind&&(preferred===undefined||id===preferred))?.[1];if(!target)return false;
 try{void Promise.resolve(target.run()).catch(()=>target.onError?.());}catch{target.onError?.();}
 return true;
}
/** List and reader register only while mounted; detached elements keep their listeners. */
export function registerMailSelectAllTarget(target:Target):()=>void{
 const id=++nextId;targets.set(id,target);const node=target.element();
 if(node)attach(node.ownerDocument);
 const point=()=>{hovered=id;const element=target.element();if(element)attach(element.ownerDocument);};
 const focus=()=>{focused=id;const element=target.element();if(element)attach(element.ownerDocument);};
 const leave=()=>{if(hovered===id)hovered=undefined;};
 node?.addEventListener('pointerenter',point);node?.addEventListener('pointerleave',leave);node?.addEventListener('focusin',focus);
 return ()=>{targets.delete(id);node?.removeEventListener('pointerenter',point);node?.removeEventListener('pointerleave',leave);node?.removeEventListener('focusin',focus);if(hovered===id)hovered=undefined;if(focused===id)focused=undefined;if(!targets.size){for(const stop of documents.values())stop();documents.clear();}};
}
