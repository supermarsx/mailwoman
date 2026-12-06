import {openDB,type IDBPDatabase} from 'idb';
import type {PreferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import type {MailCacheKind} from '../state/mailReadCache.ts';
import {decryptJson,encryptJson,generateProfileKey} from './crypto.ts';

export interface PersistentMailStore<T> {
 get(owner:PreferenceAccount,key:string,kind:MailCacheKind,options?:{maxAgeSeconds:number}):Promise<T|undefined>;
 put(owner:PreferenceAccount,key:string,kind:MailCacheKind,value:T,limits:{maxBytes:number;maxEntries:number}):Promise<void>;
 clear(owner:PreferenceAccount,predicate?:(key:string,kind:MailCacheKind,value?:T)=>boolean):Promise<void>;
}
interface Row {id:string;partition:string;key:string;kind:MailCacheKind;at:number;savedAt?:number;bytes:number;encrypted:Uint8Array}
/** The encrypted mail cache database and its AES key, opened on first use. Each
 * caller holds its own connection; the stored key is the same for all of them
 * (the first writer wins inside one transaction). */
export function mailCacheConnection():{db:()=>Promise<IDBPDatabase>;key:()=>Promise<CryptoKey>} {
 let opening:Promise<IDBPDatabase>|undefined;
 let encryptionKey:Promise<CryptoKey>|undefined;
 const db=()=>opening??=openDB('mailwoman-mail-cache',1,{upgrade(database){
  database.createObjectStore('key');
  database.createObjectStore('entries',{keyPath:'id'}).createIndex('partition','partition');
 }});
 const key=()=>encryptionKey??=(async()=>{
  const database=await db();
  const existing=await database.get('key','aes');if(existing)return existing as CryptoKey;
  // Generate before the transaction; transactions cannot wait for WebCrypto.
  const candidate=await generateProfileKey(),tx=database.transaction('key','readwrite');
  const stored=await tx.store.get('aes') as CryptoKey|undefined;
  if(!stored)await tx.store.put(candidate,'aes');await tx.done;return stored??candidate;
 })();
 return {db,key};
}
/** Encrypted snapshots have caller-controlled retention. Live reads still refresh normally.
 * Each partition uses a verified server-issued storage authority and account ID.
 * Storage is opened lazily after authenticated effective policy permits it. */
export function persistentMailStore<T>():PersistentMailStore<T> {
 let pending:Promise<unknown>=Promise.resolve();
 const {db,key}=mailCacheConnection();
 const partition=(owner:PreferenceAccount)=>owner.storageAuthority?JSON.stringify([owner.storageAuthority,owner.id]):undefined;
 const id=(scope:string,key:string,kind:MailCacheKind)=>JSON.stringify([scope,kind,key]);
 const hashKey=async(value:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),byte=>byte.toString(16).padStart(2,'0')).join('');
 function serial<R>(run:()=>Promise<R>):Promise<R>{const result=pending.then(run);pending=result.catch(()=>undefined);return result;}
 return {
  get(owner,cacheKey,kind,options){return serial(async()=>{
   const scope=partition(owner);if(!scope||typeof indexedDB==='undefined')return;
   const database=await db(),record=(await database.get('entries',id(scope,await hashKey(cacheKey),kind))??await database.get('entries',id(scope,cacheKey,kind))) as Row|undefined;
   if(!record)return;
   if(options&&Date.now()-(record.savedAt??record.at)>options.maxAgeSeconds*1000){await database.delete('entries',record.id);return;}
   try {
    const payload=await decryptJson<{id:string;key?:string;value:T}>(await key(),record.encrypted);
    if(payload.id!==record.id||payload.key!==undefined&&payload.key!==cacheKey)return;
    record.savedAt??=record.at;record.at=Date.now();await database.put('entries',record);return payload.value;
   }catch{await database.delete('entries',record.id);return;}
  });},
  put(owner,cacheKey,kind,value,limits){return serial(async()=>{
   const scope=partition(owner);if(!scope||typeof indexedDB==='undefined')return;
   const hashed=await hashKey(cacheKey),rowId=id(scope,hashed,kind),encrypted=await encryptJson(await key(),{id:rowId,key:cacheKey,value});
   if(encrypted.byteLength>limits.maxBytes)return;
   const database=await db(),tx=database.transaction('entries','readwrite');
   await tx.store.delete(id(scope,cacheKey,kind));
   const rows=(await tx.store.index('partition').getAll(scope) as Row[]).filter(row=>row.id!==rowId).sort((a,b)=>a.at-b.at);
   let bytes=rows.reduce((total,row)=>total+row.bytes,encrypted.byteLength);
   while(rows.length>=limits.maxEntries||bytes>limits.maxBytes){const row=rows.shift();if(!row)break;bytes-=row.bytes;await tx.store.delete(row.id);}
   await tx.store.put({id:rowId,partition:scope,key:hashed,kind,at:Date.now(),savedAt:Date.now(),bytes:encrypted.byteLength,encrypted} satisfies Row);
   await tx.done;
  });},
  clear(owner,predicate){return serial(async()=>{
   const scope=partition(owner);if(!scope||typeof indexedDB==='undefined')return;
   const database=await db(),rows=await database.getAllFromIndex('entries','partition',scope) as Row[];
   for(const row of rows){
    let remove=!predicate;
    if(predicate){
     try{const payload=await decryptJson<{id:string;key?:string;value:T}>(await key(),row.encrypted);remove=payload.id!==row.id||predicate(payload.key??row.key,row.kind,payload.value);}catch{remove=true;}
    }
    if(remove)await database.delete('entries',row.id);
   }
  });},
 };
}
