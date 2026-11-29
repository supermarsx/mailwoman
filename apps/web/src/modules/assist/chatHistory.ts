import {offlineVault,type OfflineVault} from '../../offline/vault.ts';
import {preferenceAccountIsCurrent,type PreferenceAccount} from '../../api/accountPreferenceLifecycle.ts';
import type {ChatMessage,ContextItem} from './types.ts';
export interface ChatHistoryItem {scope:string;item:ContextItem;bodyAccess?:boolean}
export interface ChatSnapshot {messages:ChatMessage[];history:ChatHistoryItem[]}
export interface SavedChat {id:string;title:string;updatedAt:number;snapshot:ChatSnapshot}
const namespace=(owner:PreferenceAccount)=>JSON.stringify(['assistant-history',owner.storageAuthority??'',owner.id]);
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
function valid(row:unknown,account:string):row is SavedChat{
 if(!object(row)||typeof row['id']!=='string'||row['id'].length>128||typeof row['title']!=='string'||row['title'].length>80||typeof row['updatedAt']!=='number'||!Number.isFinite(row['updatedAt'])||!object(row['snapshot']))return false;
 const snapshot=row['snapshot'];
 if(!Array.isArray(snapshot['messages'])||snapshot['messages'].length>100||!Array.isArray(snapshot['history'])||snapshot['history'].length>30)return false;
 return snapshot['messages'].every(message=>object(message)&&typeof message['id']==='string'&&['user','assistant'].includes(String(message['role']))&&typeof message['text']==='string'&&message['text'].length<=32000&&(!message['actions']||Array.isArray(message['actions'])&&message['actions'].length<=8))&&snapshot['history'].every(record=>object(record)&&typeof record['scope']==='string'&&object(record['item'])&&record['item']['account']===account&&typeof record['item']['folder']==='string'&&typeof record['item']['text']==='string'&&record['item']['text'].length<=12000&&['plain','e2ee-decrypted','attachment'].includes(String(record['item']['kind'])));
}
/** Content is encrypted by the existing private vault. No plaintext fallback. */
export function chatHistory(owner:PreferenceAccount,vault:()=>Promise<OfflineVault>=offlineVault,allowed:()=>boolean=()=>true){
 const current=()=>preferenceAccountIsCurrent(owner);
 return {
  async list(days:number):Promise<SavedChat[]>{const store=await vault();if(!current())return [];const rows=await store.list<unknown>(namespace(owner));if(!current())return [];const cutoff=Date.now()-days*86400000;const result:SavedChat[]=[];for(const row of rows){if(valid(row.value,owner.id)&&row.value.updatedAt>=cutoff)result.push(row.value);else if(current())await store.remove(namespace(owner),row.key);}return result.sort((a,b)=>b.updatedAt-a.updatedAt).slice(0,100);},
  async save(row:SavedChat,days:number):Promise<boolean>{if(!current()||!allowed())return false;const store=await vault();if(!current()||!allowed())return false;const saved=await store.put(namespace(owner),row.id,row,{maxBytes:4*1024*1024,maxEntries:100,retentionDays:days,eviction:'lru'});if(current()&&!allowed()){await store.remove(namespace(owner),row.id);return false;}return saved;},
  async remove(id:string):Promise<void>{const store=await vault();if(current())await store.remove(namespace(owner),id);},
  async clear():Promise<void>{const store=await vault();if(current())await store.clear(namespace(owner));},
 };
}
