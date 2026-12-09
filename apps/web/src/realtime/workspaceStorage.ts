import {workspaceLayout,type WorkspaceLayout,type WorkspaceViewAssignments} from './workspaceLayout.ts';
/** Account-bound tab references only. Bodies, recipients, titles, URLs and keys
 * belong to their existing authorized stores and never enter this record. */
export const WORKSPACE_STORAGE_KEY='mw.workspace.v2';
export const MAX_WORKSPACE_TABS=32;
export type WorkspaceKind='messages'|'composer'|'settings'|'attachment'|'module'|'attachments'|'outbox'|'sharing'|'folder';
export interface WorkspaceReference {id:string;kind:WorkspaceKind;pinned:boolean;reference?:string;messageId?:string;split?:true}
export interface WorkspaceSnapshot {version:2;accountId:string;storageAuthority:string;tabs:WorkspaceReference[];activeId:string;layout:WorkspaceLayout;viewAssignments?:WorkspaceViewAssignments}
const kinds=new Set<WorkspaceKind>(['messages','composer','settings','attachment','module','attachments','outbox','sharing','folder']);
const modules=new Set(['assistant','notifications','calendar','tasks','notes','contacts','keys','templates']);
const identifier=(value:unknown):value is string=>typeof value==='string'&&value.length>0&&value.length<=512&&![...value].some(character=>character.charCodeAt(0)<32||character.charCodeAt(0)===127);
export function parseWorkspace(raw:string,accountId:string,storageAuthority:string):WorkspaceSnapshot|null {
 if(raw.length>65536||!identifier(accountId)||!/^[A-Za-z0-9_-]{16,256}$/.test(storageAuthority))return null;
 try {
  const value:unknown=JSON.parse(raw);if(!value||typeof value!=='object')return null;
  const record=value as Record<string,unknown>;
  if(record.version!==2||record.accountId!==accountId||record.storageAuthority!==storageAuthority||!Array.isArray(record.tabs)||record.tabs.length>MAX_WORKSPACE_TABS)return null;
  const tabs:WorkspaceReference[]=[];const seen=new Set<string>();
  for(const item of record.tabs){
   if(!item||typeof item!=='object')return null;
   const tab=item as Record<string,unknown>;
   if(!identifier(tab.id)||!kinds.has(tab.kind as WorkspaceKind)||typeof tab.pinned!=='boolean'||seen.has(tab.id))return null;
   if(tab.reference!==undefined&&!identifier(tab.reference)||tab.messageId!==undefined&&!identifier(tab.messageId))return null;
   if(tab.kind==='module'&&!modules.has(String(tab.reference)))return null;
   if(['attachment','sharing','folder'].includes(String(tab.kind))&&!tab.reference)return null;
   if(tab.kind==='messages'&&tab.id!=='mail'&&!tab.reference)return null;
   seen.add(tab.id);tabs.push({id:tab.id,kind:tab.kind as WorkspaceKind,pinned:tab.pinned,...(typeof tab.reference==='string'?{reference:tab.reference}:{}),...(typeof tab.messageId==='string'?{messageId:tab.messageId}:{}),...(tab.kind==='attachment'&&tab.split===true?{split:true}:{})});
  }
  const layout=workspaceLayout(record.layout);
  const rawViews=record.viewAssignments;
  const viewId=(id:unknown):string|null=>typeof id==='string'&&tabs.some(tab=>tab.id===id&&tab.kind!=='settings')?id:null;
  const viewAssignments:WorkspaceViewAssignments|undefined=Array.isArray(rawViews)&&rawViews.length===2&&rawViews.every(id=>id===null||(typeof id==='string'&&id!=='mail'&&seen.has(id)))&&(rawViews[0]===null||rawViews[0]!==rawViews[1])?[viewId(rawViews[0]),viewId(rawViews[1])]:undefined;
  return {version:2,accountId,storageAuthority,tabs,activeId:typeof record.activeId==='string'&&seen.has(record.activeId)?record.activeId:'mail',layout,...(viewAssignments?{viewAssignments}:{})};
 }catch{return null;}
}
/** t109: each mailbox's tabs are also kept per browser tab (sessionStorage,
 * keyed by account), so a reload in a linked mailbox, or a switch back to a
 * mailbox, finds its own tabs. The single localStorage record is the last
 * mailbox's, for a new browser tab. A record for another mailbox is left alone:
 * it is that mailbox's, and it can never be read under a different account. */
const sessionKey=(accountId:string):string=>`${WORKSPACE_STORAGE_KEY}:${accountId}`;
function readFrom(store:Storage|undefined,key:string,accountId:string,storageAuthority:string):WorkspaceSnapshot|null {
 const raw=store?.getItem(key);if(raw===null||raw===undefined)return null;
 const value=parseWorkspace(raw,accountId,storageAuthority);
 // Malformed (not merely another mailbox's): dropped.
 if(!value&&parseWorkspace(raw,peekAccount(raw)??'',peekAuthority(raw)??'')===null)store?.removeItem(key);
 return value;
}
function peekAccount(raw:string):string|undefined {try{const value=JSON.parse(raw) as {accountId?:unknown};return typeof value?.accountId==='string'?value.accountId:undefined;}catch{return undefined;}}
function peekAuthority(raw:string):string|undefined {try{const value=JSON.parse(raw) as {storageAuthority?:unknown};return typeof value?.storageAuthority==='string'?value.storageAuthority:undefined;}catch{return undefined;}}
export function readWorkspace(accountId:string,storageAuthority:string):WorkspaceSnapshot|null {
 if(!identifier(accountId))return null;
 try {const value=readFrom(globalThis.sessionStorage,sessionKey(accountId),accountId,storageAuthority);if(value)return value;}catch{/* Storage unavailable. */}
 try {return readFrom(globalThis.localStorage,WORKSPACE_STORAGE_KEY,accountId,storageAuthority);}catch{return null;}
}
export function saveWorkspace(snapshot:WorkspaceSnapshot):void {
 let safe:WorkspaceSnapshot|null=null;
 try {safe=parseWorkspace(JSON.stringify(snapshot),snapshot.accountId,snapshot.storageAuthority);}catch{return;}
 if(!safe)return;
 const raw=JSON.stringify(safe);
 try {globalThis.sessionStorage?.setItem(sessionKey(safe.accountId),raw);}catch{/* Storage denial never prevents navigation. */}
 try {localStorage.setItem(WORKSPACE_STORAGE_KEY,raw);}catch{/* Storage denial never prevents navigation. */}
}
export function clearWorkspace():void {
 try{localStorage.removeItem(WORKSPACE_STORAGE_KEY);}catch{/* Storage unavailable. */}
 try{const store=globalThis.sessionStorage;if(!store)return;const keys:string[]=[];for(let index=0;index<store.length;index++){const key=store.key(index);if(key?.startsWith(`${WORKSPACE_STORAGE_KEY}:`))keys.push(key);}for(const key of keys)store.removeItem(key);}catch{/* Storage unavailable. */}
}
