import {createConnectionStability} from './connectionStability.ts';
import {batch,createSignal} from 'solid-js';
import {primaryMailboxAuthority} from '../api/linkedMailboxSession.ts';
import type {Me} from '../api/client.ts';
import type {FolderStatus} from '../api/workspaceMail.ts';
import type {Mailbox} from '../api/jmap-types.ts';
export type AccountHealthState='unknown'|'online'|'syncing'|'offline'|'degraded'|'auth-expired';
export interface ProbeBaseline {boxes:readonly Mailbox[];push:Readonly<{unread:number}>|null}
export interface FolderSnapshot extends ProbeBaseline {folders:readonly FolderStatus[]}
export interface AccountHealth {id:string;root:string;accountId:string;authority:string;linkId:string|null;label:string;state:AccountHealthState;updatedAt:number;retryAt?:number;unstable?:boolean;snapshot?:FolderSnapshot;probeFailure?:AccountHealthState}
const [records,setRecords]=createSignal<readonly AccountHealth[]>([]);
export const accountHealth=records;
const stability=new Map<string,{authority:string;unstable:boolean;tracker:ReturnType<typeof createConnectionStability>}>();
function forgetStability(id:string):void{const entry=stability.get(id);stability.delete(id);entry?.tracker.reset();}
function pruneStability():void{const ids=new Set(records().map(row=>row.id));for(const id of stability.keys())if(!ids.has(id))forgetStability(id);}
function observeStability(id:string,authority:string,state:AccountHealthState):boolean{
 let entry=stability.get(id);
 if(entry&&entry.authority!==authority){forgetStability(id);entry=undefined;}
 if(!entry){
  const created={authority,unstable:false,tracker:createConnectionStability(value=>{
   if(stability.get(id)!==created)return;
   created.unstable=value;
   setRecords(rows=>rows.map(row=>row.id===id&&row.authority===authority?{...row,unstable:value}:row));
  })};entry=created;stability.set(id,entry);
 }
 if(state==='unknown'||state==='auth-expired')entry.tracker.reset();
 else if(state!=='syncing')entry.tracker.observe(state==='online');
 return entry.unstable;
}

export function reportAccountHealth(owner:Me,linkId:string|null,state:AccountHealthState,retrySeconds?:number,probe?:{root:string;snapshot?:FolderSnapshot}):void{
 const authority=owner.storageAuthority;if(!authority)return;
 batch(()=>{
 const root=probe?.root??primaryMailboxAuthority()??authority,id=JSON.stringify([root,linkId?'linked':'primary',linkId??owner.accountId]);
 const old=records().find(row=>row.id===id&&row.accountId===owner.accountId&&row.authority===authority);
 const probeFailure=probe?(state==='online'?undefined:state):old?.probeFailure;
 // An engine-local JMAP read can succeed while provider authentication is broken.
 const effective=state==='online'&&probeFailure?probeFailure:state;
 const unstable=observeStability(id,authority,effective);
 const value:AccountHealth={unstable,id,root,accountId:owner.accountId,authority,linkId,label:owner.username,state:effective,updatedAt:Date.now(),...(retrySeconds?{retryAt:Date.now()+Math.min(86400,Math.max(1,retrySeconds))*1000}:{})};
 setRecords(previous=>{
  if(old?.state===effective&&old.unstable===unstable&&old.probeFailure===probeFailure&&!retrySeconds&&!probe?.snapshot)return previous;
  const kept=effective==='auth-expired'?undefined:probe?.snapshot??old?.snapshot;
  return [{...value,...(kept?{snapshot:kept}:{}),...(probeFailure?{probeFailure}:{})},...previous.filter(row=>row.id!==id)].slice(0,64);
 });pruneStability();
 });
}
export function clearAccountHealth():void{for(const id of stability.keys())forgetStability(id);setRecords([]);}

export function reconcileLinkedHealth(root:string,accounts:readonly {id:string;accountId:string;storageAuthority?:string;displayName:string;address?:string;status:string}[]):void{
 const ids=new Set(accounts.filter(row=>row.status!=='disabled').map(row=>row.id));
 setRecords(previous=>previous.filter(row=>row.root!==root||row.linkId===null||ids.has(row.linkId)));pruneStability();
 for(const account of accounts){
  if(account.status==='disabled')continue;
  const previous=records().find(row=>row.root===root&&row.linkId===account.id);
  // A saved, usable credential is not evidence of a successful mailbox request.
  const same=previous?.authority===(account.storageAuthority??'')&&previous.accountId===account.accountId;
  const state:AccountHealthState=account.status==='reauthRequired'?'auth-expired':!same||previous?.state==='auth-expired'&&!previous.probeFailure?'unknown':previous.state;
  if(same&&previous.state===state)continue;
  if(previous)forgetStability(previous.id);
  const value:AccountHealth={id:JSON.stringify([root,'linked',account.id]),root,accountId:account.accountId,authority:account.storageAuthority??'',linkId:account.id,label:account.displayName||account.address||account.accountId,state,updatedAt:Date.now()};
  setRecords(rows=>[value,...rows.filter(row=>!(row.root===root&&row.linkId===account.id))].slice(0,64));
 }
}
