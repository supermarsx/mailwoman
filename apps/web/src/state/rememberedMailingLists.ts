import {createSignal} from 'solid-js';
import {offlineVault,type OfflineVault} from '../offline/vault.ts';
import {observePreferenceAccount,preferenceAccount,preferenceAccountIsCurrent,type PreferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import {listActions,mailingListCommands,mailingListId,mailingListName,unsubscribeMethods} from '../api/mailingList.ts';
export interface RememberedMailingList {id:string;name:string;sender:string;headers:string;receivedAt:string|null;seenAt:number}
const MAX=500;
/** Save only parsed list commands, never arbitrary message headers or content. */
export function normalizeRememberedList(raw:string,sender:string,receivedAt?:string|null):RememberedMailingList|null{
 const commands=mailingListCommands(raw),listId=mailingListId(raw),methods=unsubscribeMethods(raw);
 sender=sender.trim().toLowerCase();if(!sender||sender.length>320||/[\r\n<>]/.test(sender)||!listId&&!methods.web&&!methods.mail)return null;
 const name=mailingListName(raw)??listId??sender;
 const headers=[...(listId?[`List-Id: <${listId}>`]:[]),...listActions.flatMap(action=>{const links=commands.actions[action];return links?.length?[`List-${action}: ${links.map(link=>`<${link.href}>`).join(', ')}`]:[];}),...(commands.postingForbidden?['List-Post: NO']:[]),...(methods.oneClick?['List-Unsubscribe-Post: List-Unsubscribe=One-Click']:[])].join('\r\n');
 if(headers.length>24000)return null;
 return {id:(listId??sender).toLowerCase(),name,sender,headers,receivedAt:receivedAt&&Number.isFinite(Date.parse(receivedAt))?receivedAt:null,seenAt:Date.now()};
}
const namespace=(owner:PreferenceAccount)=>JSON.stringify(['remembered-mailing-lists',owner.storageAuthority,owner.id]);
function valid(value:unknown):value is RememberedMailingList{if(!value||typeof value!=='object')return false;const row=value as RememberedMailingList;return typeof row.id==='string'&&row.id.length<=320&&typeof row.name==='string'&&row.name.length<=320&&typeof row.sender==='string'&&typeof row.headers==='string'&&row.headers.length<=24000&&typeof row.seenAt==='number'&&Number.isFinite(row.seenAt)&&(row.receivedAt===null||typeof row.receivedAt==='string')&&normalizeRememberedList(row.headers,row.sender,row.receivedAt)?.id===row.id;}
/** Private browser registry; absence of private storage keeps this session only. */
export function createRememberedMailingLists(vault:()=>Promise<OfflineVault>=offlineVault){
 const[rows,setRows]=createSignal<RememberedMailingList[]>([]),[persistent,setPersistent]=createSignal(false);let pending:Promise<unknown>=Promise.resolve();
 const serial=<T>(run:()=>Promise<T>):Promise<T>=>{const result=pending.then(run);pending=result.catch(()=>undefined);return result;};
 const stop=observePreferenceAccount(owner=>{setRows([]);setPersistent(false);if(!owner?.storageAuthority)return;void serial(async()=>{try{const store=await vault();if(!preferenceAccountIsCurrent(owner))return;const stored=await store.list<unknown>(namespace(owner));if(!preferenceAccountIsCurrent(owner))return;setRows(stored.flatMap(record=>valid(record.value)?[record.value]:[]).sort((a,b)=>b.seenAt-a.seenAt).slice(0,MAX));setPersistent(true);}catch{/* Session-only list remains usable. */}});});
 return {rows,persistent,dispose:stop,
  remember(account:string,headers:string,sender:string,receivedAt?:string|null):Promise<void>{const owner=preferenceAccount(),entry=normalizeRememberedList(headers,sender,receivedAt);if(!owner||owner.id!==account||!entry)return Promise.resolve();return serial(async()=>{
   if(!preferenceAccountIsCurrent(owner))return;const previous=rows().find(row=>row.id===entry.id);if(previous&&previous.headers===entry.headers&&previous.sender===entry.sender&&previous.receivedAt===entry.receivedAt)return;
   if(previous?.receivedAt&&(!entry.receivedAt||Date.parse(previous.receivedAt)>Date.parse(entry.receivedAt)))return;
   setRows([entry,...rows().filter(row=>row.id!==entry.id)].slice(0,MAX));if(!owner.storageAuthority)return;
   try{const store=await vault();if(!preferenceAccountIsCurrent(owner))return;const saved=await store.put(namespace(owner),entry.id,entry,{maxBytes:2*1024*1024,maxEntries:MAX,retentionDays:1095,eviction:'lru'});if(preferenceAccountIsCurrent(owner))setPersistent(saved);}catch{if(preferenceAccountIsCurrent(owner))setPersistent(false);}
  });},
  forget(id:string):Promise<void>{const owner=preferenceAccount();if(!owner)return Promise.resolve();return serial(async()=>{if(!preferenceAccountIsCurrent(owner))return;setRows(rows().filter(row=>row.id!==id));if(!owner.storageAuthority)return;try{const store=await vault();if(preferenceAccountIsCurrent(owner))await store.remove(namespace(owner),id);}catch{if(preferenceAccountIsCurrent(owner))setPersistent(false);}});},
 };
}
export const rememberedMailingLists=createRememberedMailingLists();
