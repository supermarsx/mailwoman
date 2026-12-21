// The verified-bootstrap record (t120 §2.8.2): what a repeat visit may show
// right after the account is verified, before this visit's settings answer.
//
// Stored in the existing encrypted mail cache database (`mailwoman-mail-cache`,
// same AES key), in rows of their own partition, so the mail read cache's entry
// and byte bounds never count or evict them and its purges never decrypt them:
//
//   settings row   the stale-safe part of the last confirmed settings map
//   sidebar row    the folder tree snapshot (written by the mail slice)
//   section rows   the last confirmed answer of the Settings sections that
//                  `screens/Settings/sectionKeep.ts` allows, one row each
//
// Every row carries, inside the encrypted payload, the account id, the storage
// authority and the cache policy that was confirmed when it was written.
//
// Admission rules:
//   * a READ may run before this visit's settings are confirmed, but only for
//     the account that was just verified (`preferenceAccountIsCurrent`), and the
//     owner is checked again after every await;
//   * a row is returned only when its recorded policy allowed persistence
//     (`enabled && persistLists`, and `mailboxes` for the sidebar), it is not
//     older than the recorded `listRetentionSeconds`, it names this account and
//     authority, and it is within its size bound. Any other row is deleted
//     without its content being returned;
//   * a WRITE needs `settingsConfirmed()` for the current account and a
//     confirmed policy that allows persistence. The recorded policy never
//     authorises a write.
import type {PreferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import {preferenceAccountIsCurrent} from '../api/accountPreferenceLifecycle.ts';
import {parseEntry,settingsConfirmed,type SettingEntry,type SettingsMap} from '../api/settings.ts';
import {staleSafeSettings} from '../api/settingsStaleSafe.ts';
import {readMailCachePolicy} from '../state/mailCachePolicy.ts';
import {decryptJson,encryptJson} from './crypto.ts';
import {clearPartition,mailCacheConnection} from './persistentMail.ts';

/** The cache policy recorded with a row: what was confirmed when it was written. */
export interface RecordedPolicy {enabled:boolean;mailboxes:boolean;persistLists:boolean;listRetentionSeconds:number}
export interface VerifiedBootstrapRecord {
 v:1;
 accountId:string;
 /** The policy of the newest row returned. Reads of stored data only. */
 policy:RecordedPolicy;
 /** Stale-safe settings entries; empty when no settings row was admitted. */
 settings:SettingsMap;
 /** The sidebar snapshot as stored; its shape is validated by its owner. */
 sidebar?:unknown;
 /** When the newest row returned was written (ms). */
 at:number;
}
export interface KeptSection {value:unknown;at:number}
export type BootstrapOwner=Pick<PreferenceAccount,'id'|'storageAuthority'>;

export interface BootstrapRow {id:string;partition:string;key:string;kind:'bootstrap';at:number;savedAt:number;bytes:number;encrypted:Uint8Array}
/** Storage seam: IndexedDB in the app, memory in unit tests (jsdom has none). */
export interface BootstrapBackend {
 available():boolean;
 ready?():Promise<boolean>;
 purge?(partition:string,sectionsOnly:boolean):Promise<void>;
 key():Promise<CryptoKey>;
 get(id:string):Promise<BootstrapRow|undefined>;
 put(row:BootstrapRow):Promise<void>;
 delete(id:string):Promise<void>;
 partition(partition:string):Promise<BootstrapRow[]>;
}
export interface VerifiedBootstrapOptions {
 backend:BootstrapBackend;
 confirmed:()=>boolean;
 policy:()=>RecordedPolicy;
 current:(owner:PreferenceAccount)=>boolean;
 now?:()=>number;
}

export const BOOTSTRAP_LIMITS=Object.freeze({
 settingsBytes:256*1024,
 sidebarBytes:1536*1024,
 sectionBytes:256*1024,
 sectionsTotalBytes:2*1024*1024,
 /** Bounds of `mail.cache.listRetentionSeconds` in the registry. */
 minRetentionSeconds:3600,
 maxRetentionSeconds:94608000,
 /** A row dated further ahead than this was not written by this clock. */
 futureSkewMs:5*60_000,
});
const SECTION_ID=/^[a-z][a-z0-9-]{0,63}$/;

interface Payload {id:string;v:1;accountId:string;authority:string;policy:RecordedPolicy;at:number;value:unknown}

function validPolicy(raw:unknown):RecordedPolicy|undefined {
 if(raw===null||typeof raw!=='object')return;
 const p=raw as Record<string,unknown>;
 if(typeof p['enabled']!=='boolean'||typeof p['mailboxes']!=='boolean'||typeof p['persistLists']!=='boolean')return;
 const seconds=p['listRetentionSeconds'];
 if(typeof seconds!=='number'||!Number.isInteger(seconds)||seconds<BOOTSTRAP_LIMITS.minRetentionSeconds||seconds>BOOTSTRAP_LIMITS.maxRetentionSeconds)return;
 return {enabled:p['enabled'],mailboxes:p['mailboxes'],persistLists:p['persistLists'],listRetentionSeconds:seconds};
}
const persists=(policy:RecordedPolicy):boolean=>policy.enabled&&policy.persistLists;

function settingsValue(raw:unknown):SettingsMap|undefined {
 if(raw===null||typeof raw!=='object'||Array.isArray(raw))return;
 const out:Record<string,SettingEntry>={};
 for(const [key,value] of Object.entries(raw as Record<string,unknown>)){
  const entry=parseEntry(value);
  // A malformed entry means the row was not written by this code.
  if(entry===null)return;
  out[key]=entry;
 }
 // A key that left the allowlist since the row was written is not shown.
 return staleSafeSettings(out);
}

export interface VerifiedBootstrap {
 /** The admitted rows for the verified current account; callable before settings are confirmed.
  * Callers of one activation (same `owner` object) share one read until a row of the account changes. */
 read(owner:PreferenceAccount):Promise<VerifiedBootstrapRecord|undefined>;
 /** Keep the stale-safe part of the confirmed map. False when refused or unchanged. */
 writeSettings(owner:PreferenceAccount,map:SettingsMap):Promise<boolean>;
 /** Keep the sidebar snapshot (`snapshot.accountId` must be the owner's). False when refused. */
 writeSidebar(owner:PreferenceAccount,snapshot:{accountId:string}):Promise<boolean>;
 /** Delete the settings and sidebar rows of this account. */
 remove(owner:BootstrapOwner):Promise<void>;
 /** Delete the sidebar row only (folder caching turned off, list persistence still on). */
 removeSidebar(owner:BootstrapOwner):Promise<void>;
 /** The admitted stored answer of one Settings section. */
 readSection(owner:PreferenceAccount,section:string):Promise<KeptSection|undefined>;
 /** Every admitted stored section answer of this account. */
 readSections(owner:PreferenceAccount):Promise<Record<string,KeptSection>>;
 /** Keep one section's confirmed answer. False when refused. */
 writeSection(owner:PreferenceAccount,section:string,value:unknown):Promise<boolean>;
 /** Delete one stored section, or all of this account's. */
 removeSections(owner:BootstrapOwner,section?:string):Promise<void>;
 /** Delete every row of this account: settings, sidebar, every section, and any row this version does not know. */
 clear(owner:BootstrapOwner):Promise<void>;
 /** Row ids of this account (store scans in tests and audits). */
 rowIds(owner:BootstrapOwner):Promise<string[]>;
}

export function createVerifiedBootstrap(options:VerifiedBootstrapOptions):VerifiedBootstrap {
 const {backend}=options,now=options.now??(()=>Date.now());
 let pending:Promise<unknown>=Promise.resolve();
 const lastSettings=new Map<string,string>();
 // One read per activation: the settings wiring and the mail slice both ask right after verification.
 const reads=new WeakMap<PreferenceAccount,{epoch:number;result:Promise<VerifiedBootstrapRecord|undefined>}>();
 const epochs=new Map<string,number>();
 const changed=(scope:string):void=>{epochs.set(scope,(epochs.get(scope)??0)+1);};
 function serial<R>(run:()=>Promise<R>):Promise<R>{const result=pending.then(run);pending=result.catch(()=>undefined);return result;}
 const partition=(owner:BootstrapOwner):string|undefined=>owner.storageAuthority&&backend.available()?JSON.stringify(['verified-bootstrap',1,owner.storageAuthority,owner.id]):undefined;
 const rowId=(scope:string,name:string):string=>JSON.stringify([scope,name]);
 const sectionName=(section:string):string=>`section:${section}`;

 /** Decrypt and admit one row; a row that fails is deleted and nothing of it is returned. */
 async function admit(owner:PreferenceAccount,row:BootstrapRow|undefined,maxBytes:number,needsMailboxes:boolean):Promise<Payload|undefined> {
  if(!row)return;
  const reject=async():Promise<undefined>=>{await backend.delete(row.id).catch(()=>undefined);return undefined;};
  if(row.encrypted.byteLength>maxBytes)return reject();
  let payload:Payload;
  try{payload=await decryptJson<Payload>(await backend.key(),row.encrypted);}catch{return reject();}
  if(payload===null||typeof payload!=='object'||payload.id!==row.id||payload.v!==1||payload.accountId!==owner.id||payload.authority!==owner.storageAuthority)return reject();
  const policy=validPolicy(payload.policy);
  if(!policy||!persists(policy)||(needsMailboxes&&!policy.mailboxes))return reject();
  const age=now()-payload.at;
  if(typeof payload.at!=='number'||!Number.isFinite(payload.at)||age>policy.listRetentionSeconds*1000||age<-BOOTSTRAP_LIMITS.futureSkewMs)return reject();
  return {...payload,policy};
 }

 /** The confirmed policy when a write is allowed for `owner` right now. */
 function writable(owner:PreferenceAccount,needsMailboxes:boolean):RecordedPolicy|undefined {
  if(!options.current(owner)||!options.confirmed())return;
  const policy=validPolicy(options.policy());
  if(!policy||!persists(policy)||(needsMailboxes&&!policy.mailboxes))return;
  return policy;
 }

 async function store(owner:PreferenceAccount,name:string,value:unknown,maxBytes:number,needsMailboxes:boolean):Promise<BootstrapRow|undefined> {
  const scope=partition(owner),policy=writable(owner,needsMailboxes);
  if(!scope||!policy||!owner.storageAuthority)return;
  if(backend.ready&&!await backend.ready())return;
  const id=rowId(scope,name),at=now();
  const encrypted=await encryptJson(await backend.key(),{id,v:1,accountId:owner.id,authority:owner.storageAuthority,policy,at,value} satisfies Payload);
  if(encrypted.byteLength>maxBytes){await backend.delete(id).catch(()=>undefined);return;}
  // The account, the confirmation and the policy can all change during the awaits above.
  if(!writable(owner,needsMailboxes))return;
  const row:BootstrapRow={id,partition:scope,key:name,kind:'bootstrap',at,savedAt:at,bytes:encrypted.byteLength,encrypted};
  await backend.put(row);
  changed(scope);
  return row;
 }

 return {
  read(owner){
   const scope=partition(owner);
   if(!scope||!options.current(owner))return Promise.resolve(undefined);
   const epoch=epochs.get(scope)??0,shared=reads.get(owner);
   if(shared&&shared.epoch===epoch)return shared.result.then(record=>options.current(owner)?record:undefined);
   const result=serial(async()=>{
   if(!options.current(owner))return;
   // A blocked upgrade is temporary. Do not memoize that miss for the activation.
   if(backend.ready&&!await backend.ready()){reads.delete(owner);return;}
   if(!options.current(owner))return;
   // Another tab, or the age check below, may have deleted the row since the last write.
   lastSettings.delete(scope);
   const [settingsRow,sidebarRow]=await Promise.all([backend.get(rowId(scope,'settings')),backend.get(rowId(scope,'sidebar'))]);
   if(!options.current(owner))return;
   const [settings,sidebar]=await Promise.all([admit(owner,settingsRow,BOOTSTRAP_LIMITS.settingsBytes,false),admit(owner,sidebarRow,BOOTSTRAP_LIMITS.sidebarBytes,true)]);
   if(!options.current(owner))return;
   let map:SettingsMap|undefined;
   if(settings){
    map=settingsValue(settings.value);
    if(!map)await backend.delete(settings.id).catch(()=>undefined);
    // What is stored now: an equal map under an equal policy need not be written again.
    else lastSettings.set(scope,JSON.stringify([settings.policy,map]));
   }
   let tree:unknown;
   if(sidebar){
    const value=sidebar.value as {accountId?:unknown}|null;
    if(value!==null&&typeof value==='object'&&value.accountId===owner.id)tree=value;
    else await backend.delete(sidebar.id).catch(()=>undefined);
   }
   if(!options.current(owner))return;
   const rows=[map&&settings,tree!==undefined?sidebar:undefined].filter((row):row is Payload=>!!row).sort((a,b)=>b.at-a.at);
   const newest=rows[0];
   if(!newest)return;
   return {v:1,accountId:owner.id,policy:newest.policy,settings:map??{},...(tree!==undefined?{sidebar:tree}:{}),at:newest.at} satisfies VerifiedBootstrapRecord;
   });
   reads.set(owner,{epoch,result});
   // A failed read is not shared with the next caller.
   result.catch(()=>{if(reads.get(owner)?.result===result)reads.delete(owner);});
   return result;
  },
  writeSettings(owner,map){return serial(async()=>{
   const scope=partition(owner),policy=writable(owner,false);
   if(!scope||!policy)return false;
   const value=staleSafeSettings(map),signature=JSON.stringify([policy,value]);
   // The same map and policy as the stored row: nothing to write.
   if(lastSettings.get(scope)===signature)return false;
   const row=await store(owner,'settings',value,BOOTSTRAP_LIMITS.settingsBytes,false);
   if(!row)return false;
   lastSettings.set(scope,signature);
   return true;
  });},
  writeSidebar(owner,snapshot){return serial(async()=>{
   if(snapshot===null||typeof snapshot!=='object'||snapshot.accountId!==owner.id)return false;
   return !!await store(owner,'sidebar',snapshot,BOOTSTRAP_LIMITS.sidebarBytes,true);
  });},
  remove(owner){return serial(async()=>{
   const scope=partition(owner);if(!scope)return;
   lastSettings.delete(scope);changed(scope);
   await Promise.all([backend.delete(rowId(scope,'settings')),backend.delete(rowId(scope,'sidebar'))]);
  });},
  removeSidebar(owner){return serial(async()=>{
   const scope=partition(owner);if(!scope)return;
   changed(scope);
   await backend.delete(rowId(scope,'sidebar'));
  });},
  readSection(owner,section){return serial(async()=>{
   const scope=partition(owner);
   if(!scope||!SECTION_ID.test(section)||!options.current(owner))return;
   const payload=await admit(owner,await backend.get(rowId(scope,sectionName(section))),BOOTSTRAP_LIMITS.sectionBytes,false);
   if(!payload||!options.current(owner))return;
   return {value:payload.value,at:payload.at};
  });},
  readSections(owner){return serial(async()=>{
   const out:Record<string,KeptSection>={};
   const scope=partition(owner);
   if(!scope||!options.current(owner))return out;
   for(const row of await backend.partition(scope)){
    if(!row.key.startsWith('section:'))continue;
    const section=row.key.slice('section:'.length);
    if(!SECTION_ID.test(section)||row.id!==rowId(scope,row.key)){await backend.delete(row.id).catch(()=>undefined);continue;}
    const payload=await admit(owner,row,BOOTSTRAP_LIMITS.sectionBytes,false);
    if(!options.current(owner))return {};
    if(payload)out[section]={value:payload.value,at:payload.at};
   }
   return out;
  });},
  writeSection(owner,section,value){return serial(async()=>{
   const scope=partition(owner);
   if(!scope||!SECTION_ID.test(section)||value===undefined)return false;
   const row=await store(owner,sectionName(section),value,BOOTSTRAP_LIMITS.sectionBytes,false);
   if(!row)return false;
   // Oldest-written sections go first when the account's sections exceed their total.
   const others=(await backend.partition(scope)).filter(other=>other.key.startsWith('section:')&&other.id!==row.id).sort((a,b)=>a.savedAt-b.savedAt);
   let bytes=others.reduce((total,other)=>total+other.bytes,row.bytes);
   while(bytes>BOOTSTRAP_LIMITS.sectionsTotalBytes){const oldest=others.shift();if(!oldest)break;bytes-=oldest.bytes;await backend.delete(oldest.id);}
   return true;
  });},
  removeSections(owner,section){return serial(async()=>{
   const scope=partition(owner);if(!scope)return;
   if(section!==undefined){await backend.delete(rowId(scope,sectionName(section)));return;}
   if(backend.purge)return backend.purge(scope,true);
   for(const row of await backend.partition(scope))if(row.key.startsWith('section:'))await backend.delete(row.id);
  });},
  clear(owner){return serial(async()=>{
   const scope=partition(owner);if(!scope)return;
   lastSettings.delete(scope);changed(scope);
   // The named rows first, so they go even when the partition scan fails part way.
   await Promise.all([backend.delete(rowId(scope,'settings')),backend.delete(rowId(scope,'sidebar'))]);
   if(backend.purge)return backend.purge(scope,false);
   for(const row of await backend.partition(scope))await backend.delete(row.id);
  });},
  rowIds(owner){return serial(async()=>{
   const scope=partition(owner);
   return scope?(await backend.partition(scope)).map(row=>row.id):[];
  });},
 };
}

/** IndexedDB backend over the mail cache database (`entries` store, `partition` index). */
export function indexedDbBootstrapBackend():BootstrapBackend {
 const {db,key,purge}=mailCacheConnection();
 return {
  available:()=>typeof indexedDB!=='undefined',
  ready:async()=>!!await db(),
  key,
  async get(id){return await (await db())?.get('entries',id) as BootstrapRow|undefined;},
  async put(row){await (await db())?.put('entries',row);},
  async delete(id){
   // Bootstrap IDs encode [partition, name]. Defer only well-formed IDs;
   // malformed rows encountered during a live scan can be deleted directly.
   let parsed:unknown;
   try{parsed=JSON.parse(id);}catch{/* Damaged metadata. */}
   if(Array.isArray(parsed)&&typeof parsed[0]==='string'){
    await purge(parsed[0],database=>database.delete('entries',id));
   }else await (await db())?.delete('entries',id);
  },
  async partition(partition){return (await (await db())?.getAllFromIndex('entries','partition',partition)??[]) as BootstrapRow[];},
  async purge(scope,sectionsOnly){
   const sectionPrefix=JSON.stringify([scope,'section:']).slice(0,-2);
   await purge(scope,database=>clearPartition(database,scope,sectionsOnly?id=>id.startsWith(sectionPrefix):undefined));
  },
 };
}

/** A memory backend with a real AES key (unit tests). */
export function memoryBootstrapBackend(key:()=>Promise<CryptoKey>):BootstrapBackend&{rows:Map<string,BootstrapRow>} {
 const rows=new Map<string,BootstrapRow>();
 return {
  rows,
  available:()=>true,
  key,
  async get(id){return rows.get(id);},
  async put(row){rows.set(row.id,row);},
  async delete(id){rows.delete(id);},
  async partition(partition){return [...rows.values()].filter(row=>row.partition===partition);},
 };
}

function confirmedPolicy():RecordedPolicy {
 const policy=readMailCachePolicy();
 return {enabled:policy.enabled,mailboxes:policy.mailboxes,persistLists:policy.persistLists,listRetentionSeconds:policy.listRetentionSeconds};
}

/** The app's record store. */
export const verifiedBootstrap:VerifiedBootstrap=createVerifiedBootstrap({
 backend:indexedDbBootstrapBackend(),
 confirmed:settingsConfirmed,
 policy:confirmedPolicy,
 current:preferenceAccountIsCurrent,
});

/**
 * Delete every verified-bootstrap row of `owner` (kept settings, folder tree, Settings sections).
 * Used by "Clear offline data", sign-out, unlinking a mailbox, a confirmed policy that turns
 * caching or list persistence off, and a refused settings request.
 */
export function clearVerifiedBootstrap(owner:BootstrapOwner,store:VerifiedBootstrap=verifiedBootstrap):Promise<void> {
 return store.clear(owner);
}
