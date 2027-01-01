import {openDB,type IDBPDatabase} from 'idb';
import {uuidv7} from '../platform/uuid.ts';
import type {PreferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import type {MailCacheKind} from '../state/mailReadCache.ts';
import {decryptJson,encryptJson,generateProfileKey} from './crypto.ts';

export interface PersistentMailStore<T> {
 get(owner:PreferenceAccount,key:string,kind:MailCacheKind,options?:{maxAgeSeconds:number}):Promise<T|undefined>;
 put(owner:PreferenceAccount,key:string,kind:MailCacheKind,value:T,limits:{maxBytes:number;maxEntries:number}):Promise<void>;
 clearKind?(owner:PreferenceAccount,kind:MailCacheKind,destroyed?:ReadonlySet<string>):Promise<void>;
 clear(owner:PreferenceAccount,predicate?:(key:string,kind:MailCacheKind,value?:T)=>boolean):Promise<void>;
}
interface Row {id:string;partition:string;key:string;kind:MailCacheKind;at:number;savedAt?:number;bytes:number;encrypted:Uint8Array}
type Purge=(database:IDBPDatabase)=>Promise<void>;
interface Connection {
 ready:Promise<IDBPDatabase|undefined>;
 purges:{run:Purge;release:()=>void}[];
}
let shared:Connection|undefined;
const keys=new WeakMap<IDBPDatabase,Promise<CryptoKey>>();
const hashKey=async(value:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),byte=>byte.toString(16).padStart(2,'0')).join('');
const markerPrefix='mw-mail-purge-v2:';

/** Do not persist predicates, row IDs, account names or authorities. A unique
 * marker per request prevents simultaneous clears cancelling one another.
 * The lock releases automatically if this tab goes away. */
async function deferPurge(state:Connection,scope:string,run:Purge){
 const marker=markerPrefix+uuidv7();
 let release!:()=>void;
 const done=new Promise<void>(resolve=>{release=resolve;});
 const registered=new Promise<void>(resolve=>{
  async function register(){
   try{localStorage.setItem(marker,await hashKey(scope));}
   catch{/* Storage denied or full: still apply the in-memory purge. */}
   resolve();
   await done;
  }
  if(navigator.locks)void navigator.locks.request(marker,register).catch(register);
  else void register();
 });
 state.purges.push({release,run:async database=>{
  await registered;
  await run(database);
  try{localStorage.removeItem(marker);}catch{/* Best effort. */}
  release();
 }});
 await registered;
}

function pendingMarkers():string[]{
 try{return Object.keys(localStorage).filter(key=>key.startsWith(markerPrefix));}
 catch{return [];}
}

/** Only orphan recovery scans partitions. IDB key cursors skip ciphertext,
 * and hashing takes place outside the read transaction. */
async function recoverPurges(database:IDBPDatabase,markers:string[]){
 let scopes:Map<string,string>|undefined;
 for(const marker of markers){
  async function recover(){
   const digest=localStorage.getItem(marker);
   if(!digest)return;
   if(!scopes){
    scopes=new Map();
    const partitions:string[]=[];
    const tx=database.transaction('entries');
    let cursor=await tx.store.index('partition').openKeyCursor(null,'nextunique');
    while(cursor){partitions.push(cursor.key as string);cursor=await cursor.continue();}
    await tx.done;
    for(const scope of partitions)scopes.set(await hashKey(scope),scope);
   }
   const scope=scopes.get(digest);
   if(scope)await clearPartition(database,scope);
   localStorage.removeItem(marker);
  }
  // Give a surviving tab's predicate priority over the coarser fallback.
  if(navigator.locks)await navigator.locks.request(marker,recover);
  else await recover();
 }
}

/** A v1 tab can keep its connection open indefinitely. Share one v2 request
 * across mail and bootstrap, miss promptly while blocked, and drain pending
 * purges before exposing the upgraded cache. The timeout covers opens queued
 * behind another tab's upgrade, which receive no blocked event of their own.
 * Older builds explicitly opening version 1 cannot reopen after the upgrade. */
function connection():Connection {
 if(shared)return shared;
 let unavailable!:()=>void;
 const blocked=new Promise<undefined>(resolve=>{unavailable=()=>resolve(undefined);});
 const timer=setTimeout(unavailable,1500);
 const reset=()=>{if(shared===state)shared=undefined;};
 const opening=openDB('mailwoman-mail-cache',2,{
  upgrade(database,oldVersion,_version,tx){
   if(oldVersion===0){
    database.createObjectStore('key');
    database.createObjectStore('entries',{keyPath:'id'}).createIndex('partition','partition');
   }
   // ID before bytes preserves the primary-key tie break of the v1 stable sort.
   tx.objectStore('entries').createIndex('lru',['partition','at','id','bytes']);
  },
  blocked:unavailable,
  blocking(_old,_next,event){(event.target as IDBDatabase).close();reset();},
  terminated:reset,
 }).then(async database=>{
  try{
   // Snapshot before draining this tab's purges so a later clear cannot
   // make us wait on a lock whose release depends on this same open.
   const markers=pendingMarkers();
   for(const purge of state.purges)await purge.run(database);
   state.purges.length=0;
   if(markers.length){
    await recoverPurges(database,markers);
    for(const purge of state.purges)await purge.run(database);
    state.purges.length=0;
   }
   state.ready=Promise.resolve(database);
   return database;
  }catch(error){database.close();throw error;}
 }).finally(()=>clearTimeout(timer));
 const state:Connection={ready:Promise.race([opening,blocked]),purges:[]};
 shared=state;
 void opening.catch(()=>{
  // Keep failed markers for recovery, without stranding a live lock.
  for(const purge of state.purges)purge.release();
  reset();
 });
 return state;
}

async function profileKey(database:IDBPDatabase):Promise<CryptoKey>{
 const cached=keys.get(database);
 if(cached)return cached;
 const pending=(async()=>{
  const existing=await database.get('key','aes');if(existing)return existing as CryptoKey;
  // Generate before the transaction; transactions cannot wait for WebCrypto.
  const candidate=await generateProfileKey(),tx=database.transaction('key','readwrite');
  const stored=await tx.store.get('aes') as CryptoKey|undefined;
  if(!stored)await tx.store.put(candidate,'aes');await tx.done;return stored??candidate;
 })();
 keys.set(database,pending);
 try{return await pending;}catch(error){keys.delete(database);throw error;}
}

/** Lazy even when constructed before account verification. */
export function mailCacheConnection(){
 const db=()=>connection().ready;
 async function key(){
  const database=await db();
  if(!database)throw new Error('Mail cache upgrade pending');
  return profileKey(database);
 }
 async function purge(scope:string,run:Purge){
  const state=connection(),ready=state.ready,database=await ready;
  if(database)await run(database);
  else if(state.ready!==ready)await purge(scope,run);
  else await deferPurge(state,scope,run);
 }
 return {db,key,purge};
}

/** Delete without materialising ciphertext, including bootstrap partitions. */
export async function clearPartition(database:IDBPDatabase,scope:string,match?:(id:string)=>boolean){
 const tx=database.transaction('entries','readwrite');
 let cursor=await tx.store.index('partition').openKeyCursor(scope);
 while(cursor){
  if(!match||match(cursor.primaryKey as string))await tx.store.delete(cursor.primaryKey);
  cursor=await cursor.continue();
 }
 await tx.done;
}
/** Encrypted snapshots have caller-controlled retention. Live reads still refresh normally.
 * Each partition uses a verified server-issued storage authority and account ID.
 * Storage is opened lazily after authenticated effective policy permits it. */
export function persistentMailStore<T>():PersistentMailStore<T> {
 let pending:Promise<unknown>=Promise.resolve();
 const {db,purge}=mailCacheConnection();
 const partition=(owner:PreferenceAccount)=>owner.storageAuthority?JSON.stringify([owner.storageAuthority,owner.id]):undefined;
 const id=(scope:string,key:string,kind:MailCacheKind)=>JSON.stringify([scope,kind,key]);
 function serial<R>(run:()=>Promise<R>):Promise<R>{const result=pending.then(run);pending=result.catch(()=>undefined);return result;}
 return {
  get(owner,cacheKey,kind,options){return serial(async()=>{
   const scope=partition(owner);if(!scope||typeof indexedDB==='undefined')return;
   const database=await db();if(!database)return;
   const record=(await database.get('entries',id(scope,await hashKey(cacheKey),kind))??await database.get('entries',id(scope,cacheKey,kind))) as Row|undefined;
   if(!record)return;
   if(options&&Date.now()-(record.savedAt??record.at)>options.maxAgeSeconds*1000){await database.delete('entries',record.id);return;}
   try {
    const payload=await decryptJson<{id:string;key?:string;value:T}>(await profileKey(database),record.encrypted);
    if(payload.id!==record.id||payload.key!==undefined&&payload.key!==cacheKey)return;
    record.savedAt??=record.at;record.at=Date.now();await database.put('entries',record);return payload.value;
   }catch{await database.delete('entries',record.id);return;}
  });},
  put(owner,cacheKey,kind,value,limits){return serial(async()=>{
   const scope=partition(owner);if(!scope||typeof indexedDB==='undefined')return;
   const database=await db();if(!database||limits.maxEntries<1)return;
   const hashed=await hashKey(cacheKey),rowId=id(scope,hashed,kind),encrypted=await encryptJson(await profileKey(database),{id:rowId,key:cacheKey,value});
   if(encrypted.byteLength>limits.maxBytes)return;
   const tx=database.transaction('entries','readwrite');
   await tx.store.delete(id(scope,cacheKey,kind));
   // Retain the newest suffix that fits alongside this write. Once a row
   // doesn't fit, every older row must go too, even a smaller one.
   const range=IDBKeyRange.bound([scope],[scope,[]]);
   let cursor=await tx.store.index('lru').openKeyCursor(range,'prev');
   let count=1,bytes=encrypted.byteLength;
   while(cursor){
    if(cursor.primaryKey!==rowId){
     count++;bytes+=(cursor.key as [string,number,string,number])[3];
     if(count>limits.maxEntries||bytes>limits.maxBytes)await tx.store.delete(cursor.primaryKey);
    }
    cursor=await cursor.continue();
   }
   await tx.store.put({id:rowId,partition:scope,key:hashed,kind,at:Date.now(),savedAt:Date.now(),bytes:encrypted.byteLength,encrypted} satisfies Row);
   await tx.done;
  });},
  clearKind(owner,kind,destroyed){return serial(async()=>{
   const scope=partition(owner);if(!scope||typeof indexedDB==='undefined')return;
   // Both legacy and hashed IDs encode [scope, kind, key]. Policy changes
   // don't need to read ciphertext or unlock the profile key.
   const prefix=JSON.stringify([scope,kind]).slice(0,-1)+',';
   // Register a blocked purge before starting any per-message work. Keep
   // WebCrypto outside the transaction and cap concurrent digest jobs.
   await purge(scope,async database=>{
    const removed=new Set<string>();
    if(destroyed){
     const pending=[...destroyed];
     try{
      while(pending.length)await Promise.all(pending.splice(-32).map(async key=>{
       removed.add(id(scope,key,'message'));
       removed.add(id(scope,await hashKey(key),'message'));
      }));
     }catch{
      // Unknown hashed IDs must not leave permanently deleted mail restorable.
      return clearPartition(database,scope);
     }
    }
    await clearPartition(database,scope,key=>key.startsWith(prefix)||removed.has(key));
   });
  });},
  clear(owner,predicate){return serial(async()=>{
   const scope=partition(owner);if(!scope||typeof indexedDB==='undefined')return;
   await purge(scope,async database=>{
    if(!predicate)return clearPartition(database,scope);
    // Predicates may inspect encrypted values. Decrypt only one at a time,
    // outside a transaction (WebCrypto cannot keep one alive).
    for(const rowId of await database.getAllKeysFromIndex('entries','partition',scope)){
     const row=await database.get('entries',rowId) as Row|undefined;
     if(!row||row.partition!==scope)continue;
     let remove:boolean;
     try{const payload=await decryptJson<{id:string;key?:string;value:T}>(await profileKey(database),row.encrypted);remove=payload.id!==row.id||predicate(payload.key??row.key,row.kind,payload.value);}catch{remove=true;}
     if(remove)await database.delete('entries',row.id);
    }
   });
  });},
 };
}
