import {byteLength} from '../api/utf8Size.ts';
import type {PreferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import type {MailCachePolicy} from './mailCachePolicy.ts';
import type {PersistentMailStore} from '../offline/persistentMail.ts';
export type MailCacheKind='mailbox'|'message';
export type PrefetchTrigger='hover'|'focus'|'idle';
/** The part of a cache policy recorded with stored data that can admit a read of a stored list. */
export interface RecordedListPolicy {enabled:boolean;mailboxes:boolean;persistLists:boolean;listRetentionSeconds:number}
export interface PrefetchOptions {trigger:PrefetchTrigger;folderId?:string;folderRole?:string}
type Loader<T>=(signal:AbortSignal)=>Promise<T>;
interface Entry<T>{previews?:WeakSet<object>;value:T;at:number;bytes:number;kind:MailCacheKind;key:string}
interface Hint {options:PrefetchOptions;timer?:ReturnType<typeof setTimeout> | undefined}
interface Job<T>{key:string;kind:MailCacheKind;owner:PreferenceAccount;loader:Loader<T>;controller:AbortController;promise:Promise<T>;resolve:(value:T)=>void;reject:(error:unknown)=>void;speculative:boolean;started:boolean;hints:Set<Hint>;options?:PrefetchOptions | undefined;epoch:number;waiters:number;publish:boolean}
const aborted=()=>new DOMException('Mail cache request cancelled','AbortError');
const priority=(kind:MailCacheKind,request:PrefetchOptions|undefined)=>(request?.trigger==='idle'?0:4)+(kind==='message'?2:0);
const sameOwner=(a:PreferenceAccount|null,b:PreferenceAccount|null)=>a===b||!!a&&!!b&&a.id===b.id&&a.generation===b.generation&&a.storageAuthority===b.storageAuthority;
/** Bounded session cache with optional encrypted, account-scoped offline snapshots.
 * All requests use caller-supplied authenticated transport. */
export function createMailReadCache<T>(options:{policy:()=>MailCachePolicy;currentOwner:()=>PreferenceAccount|null;now?:()=>number;canPrefetch?:()=>boolean;persistent?:PersistentMailStore<T>;persistenceResolved?:()=>boolean}){
 const now=options.now??Date.now;
 const entries=new Map<string,Entry<T>>(),jobs=new Map<string,Job<T>>();
 const detached=new Set<Job<T>>();
 let nextExpiry=Infinity;
 let bytes=0,epoch=0,restoreEpoch=0,disposed=false,owner=options.currentOwner(),fingerprint='',persistenceFingerprint='';
 const id=(key:string,kind:MailCacheKind)=>JSON.stringify([kind,key]);
 const enabled=(kind:MailCacheKind,p:MailCachePolicy)=>p.enabled&&(kind==='mailbox'?p.mailboxes:p.messages);
 const durable=(kind:MailCacheKind,p:MailCachePolicy)=>enabled(kind,p)&&(kind==='mailbox'?p.persistLists:p.keepIndefinitely);
 function remove(key:string){const entry=entries.get(key);if(entry){bytes-=entry.bytes;entries.delete(key);}}
 function clearHints(job:Job<T>){
  for(const hint of job.hints)if(hint.timer!==undefined)clearTimeout(hint.timer);
  job.hints.clear();
 }
 function cancel(job:Job<T>){clearHints(job);job.controller.abort();if(jobs.get(id(job.key,job.kind))===job)jobs.delete(id(job.key,job.kind));job.reject(aborted());}
 function clear(){epoch++;restoreEpoch++;entries.clear();bytes=0;nextExpiry=Infinity;for(const job of new Set([...jobs.values(),...detached]))cancel(job);detached.clear();}
 function syncPolicy(){
  const next=options.currentOwner(),policy=options.policy(),stamp=JSON.stringify(policy);
  const changedOwner=!sameOwner(owner,next);
  if(changedOwner){clear();owner=next;}
  if(changedOwner)persistenceFingerprint='';
  if(options.persistenceResolved?.()!==false){
   const persistentStamp=JSON.stringify([policy.enabled,policy.mailboxes,policy.messages,policy.keepIndefinitely,policy.persistLists]);
   if(persistenceFingerprint!==persistentStamp&&owner&&options.persistent){
    const store=options.persistent;
    const disallowed=(['mailbox','message'] as const).filter(kind=>!durable(kind,policy));
    if(disallowed.length===2)void store.clear(owner).catch(()=>undefined);
    else if(disallowed.length){
     const kind=disallowed[0]!;
     void (store.clearKind?.(owner,kind)??store.clear(owner,(_key,k)=>k===kind)).catch(()=>undefined);
    }
   }
   persistenceFingerprint=persistentStamp;
  }
  if(fingerprint!==stamp){
   // A first list can arrive while authenticated settings are still loading.
   // Promote that bounded session snapshot once effective storage policy permits it.
   if(owner&&options.persistent&&options.persistenceResolved?.()!==false)for(const entry of entries.values())if(durable(entry.kind,policy))void options.persistent.put(owner,entry.key,entry.kind,entry.value,policy).catch(()=>undefined);
   invalidate(undefined,{abort:false});fingerprint=stamp;
  }
  return policy;
 }
 function admitted(captured:PreferenceAccount){return !disposed&&sameOwner(captured,options.currentOwner())&&sameOwner(captured,owner);}
 function trim(p:MailCachePolicy){
  // LRU order changes on reads. Track an expiry lower bound separately so
  // a viewport of warm entries need not scan the cache for every row.
  const time=now();
  if(time>nextExpiry){
   nextExpiry=Infinity;
   for(const [key,e] of entries){
    const expiry=e.at+p.maxAgeSeconds*1000;
    if(time>expiry)remove(key);
    else nextExpiry=Math.min(nextExpiry,expiry);
   }
  }
  while(entries.size>p.maxEntries||bytes>p.maxBytes){const first=entries.keys().next().value;if(first===undefined)break;remove(first);}}
 function lookup(captured:PreferenceAccount,key:string,kind:MailCacheKind,p:MailCachePolicy){
  if(!admitted(captured)||!enabled(kind,p))return;
  trim(p);const cacheKey=id(key,kind),entry=entries.get(cacheKey);if(!entry)return;
  entries.delete(cacheKey);entries.set(cacheKey,entry);
  return entry;
 }
 function peek(captured:PreferenceAccount,key:string,kind:MailCacheKind):{value:T;fresh:boolean}|undefined{
  const p=syncPolicy(),entry=lookup(captured,key,kind,p);
  if(!entry)return;
  const value=structuredClone(entry.value);
  // A reader may display this private copy synchronously before load().
  // Track it on this entry only, so replacement or eviction revokes reuse.
  if(kind==='message'&&value&&typeof value==='object')(entry.previews??=new WeakSet()).add(value);
  return {value,fresh:now()-entry.at<=p.freshSeconds*1000};
 }
 function store(job:Pick<Job<T>,'publish'|'epoch'|'owner'|'controller'|'kind'|'key'>,value:T){
  const p=syncPolicy();if(!job.publish||job.epoch!==epoch||!admitted(job.owner)||job.controller.signal.aborted||!enabled(job.kind,p))return;
  let copy:T,size:number;try{copy=structuredClone(value);size=byteLength(JSON.stringify(copy));}catch{return;}
  if(size>p.maxBytes)return;
  if(durable(job.kind,p)&&options.persistenceResolved?.()!==false&&options.persistent)void options.persistent.put(job.owner,job.key,job.kind,copy,p).catch(()=>undefined);
  const cacheKey=id(job.key,job.kind);remove(cacheKey);
  const at=now();
  nextExpiry=Math.min(nextExpiry,at+p.maxAgeSeconds*1000);
  entries.set(cacheKey,{value:copy,at,bytes:size,kind:job.kind,key:job.key});bytes+=size;trim(p);
 }
 function speculativeAllowed(kind:MailCacheKind,o:PrefetchOptions,p:MailCachePolicy){
  if(!enabled(kind,p)||!p.prefetchEnabled||(kind==='message'&&!p.preloadMessages))return false;
  if(o.trigger==='hover'&&!p.hoverEnabled||o.trigger==='focus'&&!p.focusEnabled||o.trigger==='idle'&&!p.idleEnabled)return false;
  if(o.folderId&&p.excludedFolders.includes(`id:${o.folderId}`)||o.folderRole&&p.excludedFolders.includes(`role:${o.folderRole}`))return false;
  if(options.canPrefetch&&!options.canPrefetch())return false;
  if(typeof navigator!=='undefined'&&(navigator.onLine===false||(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData))return false;
  return typeof document==='undefined'||document.visibilityState!=='hidden';
 }
 function start(job:Job<T>){
  if(job.started)return;job.started=true;
  (async()=>{if(!admitted(job.owner)||job.controller.signal.aborted||job.epoch!==epoch)throw aborted();return await job.loader(job.controller.signal);})().then(value=>{
   if(!admitted(job.owner)||job.controller.signal.aborted||job.epoch!==epoch)throw aborted();
   store(job,value);if(job.controller.signal.aborted||job.epoch!==epoch)throw aborted();job.resolve(value);
  }).catch(job.reject).finally(()=>{clearHints(job);detached.delete(job);if(jobs.get(id(job.key,job.kind))===job)jobs.delete(id(job.key,job.kind));pump();});
 }
 function pump(){
  const p=syncPolicy();if(disposed)return;
  if([...jobs.values(),...detached].some(job=>!job.speculative))return;
  let running=[...jobs.values()].filter(job=>job.started).length;
  for(const job of [...jobs.values()].sort((a,b)=>priority(b.kind,b.options)-priority(a.kind,a.options))){
   if(job.started||!job.options)continue;
   if(!speculativeAllowed(job.kind,job.options,p)||!admitted(job.owner)){cancel(job);continue;}
   if(running>=p.maxConcurrency)break;running++;start(job);
  }
 }
 function make(captured:PreferenceAccount,key:string,kind:MailCacheKind,loader:Loader<T>,speculative:boolean):Job<T>{
  let resolve!:(value:T)=>void,reject!:(error:unknown)=>void;
  const promise=new Promise<T>((yes,no)=>{resolve=yes;reject=no;});promise.catch(()=>undefined);
  const job:Job<T>={key,kind,owner:captured,loader,controller:new AbortController(),promise,resolve,reject,speculative,started:false,hints:new Set(),epoch,waiters:0,publish:true};
  jobs.set(id(key,kind),job);return job;
 }
 function load(captured:PreferenceAccount,key:string,kind:MailCacheKind,loader:Loader<T>,request:{force?:boolean;signal?:AbortSignal;preview?:object|undefined}={}):Promise<T>{
  const p=syncPolicy();if(!admitted(captured)||request.signal?.aborted)return Promise.reject(aborted());
  if(!request.force){
   const hit=lookup(captured,key,kind,p);
   if(hit&&now()-hit.at<=p.freshSeconds*1000){
    if(request.preview&&hit.previews?.delete(request.preview))return Promise.resolve(request.preview as T);
    return Promise.resolve(structuredClone(hit.value));
   }
  }
  const existing=jobs.get(id(key,kind));
  for(const job of [...jobs.values()])if(job.speculative&&job!==existing)cancel(job);
  const job=existing??make(captured,key,kind,loader,false);job.speculative=false;
  // A queued hint has not sent anything yet. Use foreground priority and
  // request the body lease on this same read. Already running work is shared.
  if(!job.started)job.loader=loader;
  clearHints(job);start(job);
  job.waiters++;
  return new Promise<T>((resolve,reject)=>{
   let done=false;
   const finish=()=>{if(done)return false;done=true;request.signal?.removeEventListener('abort',onAbort);job.waiters--;return true;};
   const onAbort=()=>{if(!finish())return;reject(aborted());if(job.waiters===0&&!job.speculative)cancel(job);};
   request.signal?.addEventListener('abort',onAbort,{once:true});
   job.promise.then(value=>{if(finish())resolve(structuredClone(value));},error=>{if(finish())reject(error);});
  });
 }
 // The viewport may have queued this same message for idle warming before
 // pointer or keyboard intent arrives. Each hint owns its own dwell and
 // cancellation, but all share a single request and queue slot.
 function addHint(job:Job<T>,request:PrefetchOptions,p:MailCachePolicy):()=>void{
  const hint:Hint={options:request};
  job.hints.add(hint);
  function reconsider(){
   if(job.started||!job.speculative||job.controller.signal.aborted)return;
   job.options=undefined;
   for(const candidate of job.hints){
    if(candidate.timer!==undefined)continue;
    job.options=candidate.options;
    if(job.options.trigger!=='idle')break;
   }
   pump();
  }
  if(!job.started)hint.timer=setTimeout(()=>{
   hint.timer=undefined;
   reconsider();
  },request.trigger==='idle'?p.idleDelayMs:p.dwellMs);
  return ()=>{
   if(!job.hints.delete(hint))return;
   if(hint.timer!==undefined)clearTimeout(hint.timer);
   if(!job.hints.size){cancel(job);pump();}
   else reconsider();
  };
 }
 function queuedPriority(job:Job<T>):number{
  for(const hint of job.hints)if(hint.options.trigger!=='idle')return priority(job.kind,hint.options);
  return priority(job.kind,{trigger:'idle'});
 }
 function prefetch(captured:PreferenceAccount,key:string,kind:MailCacheKind,loader:Loader<T>,request:PrefetchOptions):()=>void{
  const p=syncPolicy();if(!admitted(captured)||!speculativeAllowed(kind,request,p))return ()=>undefined;
  trim(p);
  const cacheKey=id(key,kind),entry=entries.get(cacheKey);
  if(entry){entries.delete(cacheKey);entries.set(cacheKey,entry);}
  if(entry&&now()-entry.at<=p.freshSeconds*1000)return ()=>undefined;
  const existing=jobs.get(cacheKey);
  if(existing)return existing.speculative?addHint(existing,request,p):()=>undefined;
  const queued=[...jobs.values()].filter(job=>job.speculative&&!job.started);
  if(queued.length>=p.maxQueued){
   // Idle folder warming must leave room for bodies and actual pointer/focus hints.
   const displaced=queued.find(job=>queuedPriority(job)<priority(kind,request));
   if(!displaced)return ()=>undefined;
   cancel(displaced);
  }
  return addHint(make(captured,key,kind,loader,true),request,p);
 }
 function invalidate(predicate?:(key:string,kind:MailCacheKind)=>boolean,request:{abort?:boolean}={}){
  restoreEpoch++;
  for(const [key,entry] of entries)if(!predicate||predicate(entry.key,entry.kind))remove(key);
  for(const job of [...jobs.values()])if(!predicate||predicate(job.key,job.kind)){
   if(request.abort!==false||job.speculative)cancel(job);
   else{job.publish=false;jobs.delete(id(job.key,job.kind));detached.add(job);}
  }
 }
 function dispose(){disposed=true;clear();}
 /** `recordedPolicy` (t120): the cache policy stored with data already on disk, as it was confirmed when that data
  * was written. While this visit's policy is not resolved yet it admits the READ of a stored list, bounded by the
  * recorded retention, and nothing else: no write, no message body, and no read once the resolved policy says otherwise. */
 async function restore(captured:PreferenceAccount,key:string,kind:MailCacheKind,request:{recordedPolicy?:RecordedListPolicy}={}):Promise<T|undefined>{
  const p=syncPolicy(),generation=restoreEpoch;
  if(!admitted(captured))return;
  const recorded=recordedRead(kind,p,request.recordedPolicy);
  if(!recorded&&(!durable(kind,p)||options.persistenceResolved?.()===false))return;
  try{
   const value=recorded?await options.persistent?.get(captured,key,kind,{maxAgeSeconds:recorded.listRetentionSeconds})
    :kind==='mailbox'&&!p.keepIndefinitely?await options.persistent?.get(captured,key,kind,{maxAgeSeconds:p.listRetentionSeconds}):await options.persistent?.get(captured,key,kind);
   const current=syncPolicy();
   if(generation!==restoreEpoch||!admitted(captured))return;
   // The policy may have been resolved during the read: then it alone decides.
   if(options.persistenceResolved?.()===false?!recordedRead(kind,current,recorded):!durable(kind,current))return;
   return value;
  }catch{return;}
 }
 function recordedRead(kind:MailCacheKind,p:MailCachePolicy,recorded:RecordedListPolicy|undefined):RecordedListPolicy|undefined{
  if(kind!=='mailbox'||!recorded||options.persistenceResolved?.()!==false)return;
  if(recorded.enabled!==true||recorded.mailboxes!==true||recorded.persistLists!==true||!Number.isFinite(recorded.listRetentionSeconds)||recorded.listRetentionSeconds<=0)return;
  // What is shown of this visit's settings so far can only narrow the read.
  return p.enabled&&p.mailboxes?recorded:undefined;
 }
 // A late mutation response still owns its original disk partition, but
 // cannot evict in-memory entries or cancel jobs belonging to a later login.
 function purgeDestroyed(keys:ReadonlySet<string>,captured=options.currentOwner()):Promise<void>{
  const predicate=(key:string,kind:MailCacheKind)=>kind==='mailbox'||keys.has(key);
  if(!captured||!options.persistent?.clearKind)return purge(predicate,captured);
  if(sameOwner(captured,options.currentOwner()))invalidate(predicate,{abort:false});
  return options.persistent.clearKind(captured,'mailbox',keys).catch(()=>undefined);
 }
 function purge(predicate?:(key:string,kind:MailCacheKind,value?:T)=>boolean,captured=options.currentOwner()):Promise<void>{
  if(sameOwner(captured,options.currentOwner()))invalidate(predicate,{abort:false});
  return captured&&options.persistent?options.persistent.clear(captured,predicate).catch(()=>undefined):Promise.resolve();
 }
 /** `since`: a `generation()` read when the value's request was sent. When the cache was
  * invalidated or cleared after it (a mutation, a refresh, an owner or policy change), the
  * value may predate that change and is not kept, like an in-flight load's result. */
 function remember(captured:PreferenceAccount,key:string,kind:MailCacheKind,value:T,since?:number):void{syncPolicy();if(since!==undefined&&since!==restoreEpoch)return;store({publish:true,epoch,owner:captured,controller:new AbortController(),kind,key},value);}
 return {peek,load,prefetch,remember,generation:()=>restoreEpoch,invalidate,clear,purge,purgeDestroyed,restore,dispose,syncPolicy,stats:()=>({entries:entries.size,bytes,queued:[...jobs.values()].filter(j=>!j.started).length,inflight:[...jobs.values()].filter(j=>j.started).length})};
}
