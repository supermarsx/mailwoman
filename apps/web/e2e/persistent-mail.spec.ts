import {test,expect,type Page} from '@playwright/test';
import {build} from 'esbuild';

declare const fixture:typeof import('../src/offline/persistentMail.ts')
 & typeof import('../src/offline/crypto.ts')
 & Pick<typeof import('../src/offline/verifiedBootstrap.ts'),'indexedDbBootstrapBackend'|'verifiedBootstrap'>;

async function loadFixture(page:Page){
 const bundle=await build({
  stdin:{contents:`export * from './persistentMail.ts';
   export * from './crypto.ts';
   export {indexedDbBootstrapBackend,verifiedBootstrap} from './verifiedBootstrap.ts';`,resolveDir:'src/offline'},
  loader:{'.ftl':'text'},define:{'import.meta':'testMeta'},banner:{js:'const testMeta={env:{},glob:()=>({})};'},
  bundle:true,format:'iife',globalName:'fixture',write:false,
 });
 await page.route('http://localhost/**',route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}));
 await page.goto('http://localhost/');
 await page.addScriptTag({content:bundle.outputFiles[0]!.text});
}
test.beforeEach(async({page})=>loadFixture(page));

test('key-only eviction respects byte and entry limits, ties, replacements and partitions',async({page})=>{
 const result=await page.evaluate(async()=>{
  const store=fixture.persistentMailStore<string>(),owner={storageAuthority:'test-storage-authority',generation:1,id:'a'};
  const other={...owner,storageAuthority:'different-authority'};
  const limits={maxBytes:100000,maxEntries:3};
  const db=(await fixture.mailCacheConnection().db())!;
  const rows=()=>db.getAllFromIndex('entries','partition',JSON.stringify([owner.storageAuthority,owner.id]));
  await store.put(other,'private-1','message','other',limits);
  for(let i=1;i<=3;i++)await store.put(owner,'private-'+i,'message','v',limits);
  const initial=await rows();
  for(const entry of initial)await db.put('entries',{...entry,at:1});
  const bytes=initial[0].bytes;
  const original=IDBIndex.prototype.getAll;
  let scans=0;
  IDBIndex.prototype.getAll=function(...args){scans++;return original.apply(this,args);};
  try{
   await store.put(owner,'private-4','message','v',limits);
   await store.put(owner,'private-4','message','new',{...limits,maxBytes:bytes*2+2});
   await store.put(owner,'private-5','message','too large',{...limits,maxBytes:bytes});
  }finally{IDBIndex.prototype.getAll=original;}
  const retained=await rows();
  const value=await store.get(owner,'private-4','message');
  await store.clear(owner,k=>k==='private-4');
  const afterPredicate=(await rows()).length;
  await store.clear(owner);
  return {scans,value,afterPredicate,afterClear:(await rows()).length,other:await store.get(other,'private-1','message'),
   retained:retained.length,exact:retained.reduce((sum,row)=>sum+row.bytes,0)===bytes*2+2,
   newest:retained.some(row=>row.id===initial[2].id),
   private:retained.every(row=>!row.id.includes('private-')&&row.encrypted instanceof Uint8Array&&/^[a-f0-9]{64}$/.test(row.key))};
 });
 expect(result).toEqual({scans:0,value:'new',afterPredicate:1,afterClear:0,other:'other',retained:2,exact:true,newest:true,private:true});
});

test('a blocked v1 upgrade misses promptly, preserves the key and replays scoped purges',async({page})=>{
 const result=await page.evaluate(async()=>{
  const old=await new Promise<IDBDatabase>((resolve,reject)=>{
   const request=indexedDB.open('mailwoman-mail-cache',1);
   request.onupgradeneeded=()=>{
    request.result.createObjectStore('key');
    request.result.createObjectStore('entries',{keyPath:'id'}).createIndex('partition','partition');
   };
   request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });
  const owner={storageAuthority:'test-storage-authority',generation:1,id:'a'};
  const partition=JSON.stringify([owner.storageAuthority,owner.id]),secret=await fixture.generateProfileKey();
  const bootstrap=JSON.stringify(['verified-bootstrap',1,owner.storageAuthority,owner.id]);
  const records=await Promise.all(['keep','remove','sidebar','section:privacy'].map(async(key,i)=>{
   const id=i<2?JSON.stringify([partition,'mailbox',key]):JSON.stringify([bootstrap,key]);
   const encrypted=await fixture.encryptJson(secret,{id,value:key});
   return {id,partition:i<2?partition:bootstrap,key,kind:i<2?'mailbox':'bootstrap',at:10,bytes:encrypted.byteLength,encrypted};
  }));
  const tx=old.transaction(['entries','key'],'readwrite');
  tx.objectStore('key').put(secret,'aes');
  for(const record of records)tx.objectStore('entries').put(record);
  await new Promise<void>(resolve=>{tx.oncomplete=()=>resolve();});
  const store=fixture.persistentMailStore(),backend=fixture.indexedDbBootstrapBackend();
  const start=performance.now();
  const miss=await store.get(owner,'keep','mailbox')===undefined;
  await store.clear(owner,k=>k==='remove');
  await fixture.verifiedBootstrap.removeSections(owner);
  const blocked=performance.now()-start;
  old.close();
  const cache=fixture.mailCacheConnection();
  while(!await cache.db())await new Promise(resolve=>setTimeout(resolve,10));
  const db=(await cache.db())!;
  const kept=await store.get(owner,'keep','mailbox');
  const removed=await store.get(owner,'remove','mailbox')===undefined;
  const savedAt=(await db.get('entries',records[0]!.id)).savedAt;
  await store.put(owner,'keep','mailbox','updated',{maxEntries:1,maxBytes:10000});
  const rows=await db.getAllFromIndex('entries','partition',partition);
  const preserved=(await backend.partition(bootstrap)).map(row=>row.key);
  await fixture.verifiedBootstrap.clear(owner);
  return {miss,blocked,kept,removed,savedAt,version:db.version,updated:await store.get(owner,'keep','mailbox'),
   hashed:rows.length===1&&!rows[0].id.includes('keep'),preserved,cleared:(await backend.partition(bootstrap)).length};
 });
 expect(result.blocked).toBeLessThan(2500);
 expect(result).toMatchObject({miss:true,kept:'keep',removed:true,savedAt:10,version:2,updated:'updated',hashed:true,preserved:['sidebar'],cleared:0});
});

test('closing a blocked cleanup tab only revokes the marked partition on the next open',async({page,context})=>{
 const owner={storageAuthority:'private-authority',generation:1,id:'private-account'};
 await page.evaluate(async owner=>{
  const old=await new Promise<IDBDatabase>((resolve,reject)=>{
   const request=indexedDB.open('mailwoman-mail-cache',1);
   request.onupgradeneeded=()=>{
    request.result.createObjectStore('key');
    request.result.createObjectStore('entries',{keyPath:'id'}).createIndex('partition','partition');
   };
   request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });
  Object.assign(window,{holdOpen:old});
  const secret=await fixture.generateProfileKey();
  const rows=await Promise.all([owner.id,'other'].map(async account=>{
   const partition=JSON.stringify([owner.storageAuthority,account]),key='private-key';
   const id=JSON.stringify([partition,'mailbox',key]);
   const encrypted=await fixture.encryptJson(secret,{id,value:account});
   return {id,partition,key,kind:'mailbox',at:10,bytes:encrypted.byteLength,encrypted};
  }));
  const tx=old.transaction(['entries','key'],'readwrite');
  tx.objectStore('key').put(secret,'aes');
  for(const row of rows)tx.objectStore('entries').put(row);
  await new Promise<void>(resolve=>{tx.oncomplete=()=>resolve();});
 },owner);
 const waiting=await context.newPage();
 await loadFixture(waiting);
 const pending=await waiting.evaluate(async owner=>{
  await fixture.persistentMailStore().clear(owner,key=>key==='private-key');
  return Object.entries(localStorage).filter(([name])=>name.startsWith('mw-mail-purge-v2:'));
 },owner);
 expect(pending).toHaveLength(1);
 expect(pending[0]![1]).toMatch(/^[a-f0-9]{64}$/);
 expect(JSON.stringify(pending)).not.toContain('private-');
 await waiting.close();
 await page.close();
 const next=await context.newPage();
 await loadFixture(next);
 const result=await next.evaluate(async owner=>{
  const store=fixture.persistentMailStore();
  const revoked=await store.get(owner,'private-key','mailbox')===undefined;
  const kept=await store.get({...owner,id:'other'},'private-key','mailbox');
  return {revoked,kept,markers:Object.keys(localStorage).filter(name=>name.startsWith('mw-mail-purge-v2:'))};
 },owner);
 expect(result).toEqual({revoked:true,kept:'other',markers:[]});
});

test('policy cleanup removes legacy and hashed body keys without reading ciphertext',async({page})=>{
 const result=await page.evaluate(async()=>{
  const store=fixture.persistentMailStore<string>(),owner={storageAuthority:'realm',generation:1,id:'a"b'};
  const other={...owner,storageAuthority:'other'};
  const limits={maxBytes:100000,maxEntries:4};
  await store.put(owner,'same','message','body',limits);
  await store.put(owner,'same','mailbox','list',limits);
  await store.put(other,'same','message','other',limits);
  const db=(await fixture.mailCacheConnection().db())!;
  const partition=JSON.stringify([owner.storageAuthority,owner.id]);
  const legacy=JSON.stringify([partition,'message','old']);
  await db.put('entries',{partition,id:legacy,kind:'message',encrypted:new Uint8Array()});
  const get=IDBObjectStore.prototype.get;
  let reads=0;
  IDBObjectStore.prototype.get=function(key){reads++;return get.call(this,key);};
  try{await store.clearKind!(owner,'message');}finally{IDBObjectStore.prototype.get=get;}
  return [reads,await db.countFromIndex('entries','partition',partition),
   await store.get(owner,'same','mailbox'),await store.get(other,'same','message')];
 });
 expect(result).toEqual([0,1,'list','other']);
});

test('bulk destruction expires lists and matching legacy and hashed bodies without reading other bodies',async({page})=>{
 const result=await page.evaluate(async()=>{
  const store=fixture.persistentMailStore<string>(),owner={storageAuthority:'realm',generation:1,id:'a'};
  const limits={maxBytes:100000,maxEntries:20};
  for(const key of ['0','31','65','keep'])await store.put(owner,key,'message',key,limits);
  await store.put(owner,'folder','mailbox','list',limits);
  const db=(await fixture.mailCacheConnection().db())!;
  const partition=JSON.stringify([owner.storageAuthority,owner.id]);
  await db.put('entries',{partition,id:JSON.stringify([partition,'message','32']),kind:'message',encrypted:new Uint8Array()});
  const get=IDBObjectStore.prototype.get;
  let reads=0;
  IDBObjectStore.prototype.get=function(key){reads++;return get.call(this,key);};
  try{await store.clearKind!(owner,'mailbox',new Set(Array.from({length:66},(_,i)=>String(i))));}
  finally{IDBObjectStore.prototype.get=get;}
  return [reads,await db.countFromIndex('entries','partition',partition),await store.get(owner,'keep','message')];
 });
 expect(result).toEqual([0,1,'keep']);
});

test('a failed digest during permanent deletion clears only the issuing cache partition',async({page})=>{
 const result=await page.evaluate(async()=>{
  const store=fixture.persistentMailStore<string>(),owner={storageAuthority:'realm',generation:1,id:'a'};
  const other={...owner,storageAuthority:'other'},limits={maxBytes:100000,maxEntries:4};
  await store.put(owner,'same','message','body',limits);
  await store.put(owner,'folder','mailbox','list',limits);
  await store.put(other,'same','message','other',limits);
  const digest=SubtleCrypto.prototype.digest;
  SubtleCrypto.prototype.digest=async()=>{throw new Error('Digest failed');};
  try{await store.clearKind!(owner,'mailbox',new Set(['same']));}
  finally{SubtleCrypto.prototype.digest=digest;}
  const db=(await fixture.mailCacheConnection().db())!;
  return [await db.countFromIndex('entries','partition',JSON.stringify([owner.storageAuthority,owner.id])),
   await store.get(other,'same','message')];
 });
 expect(result).toEqual([0,'other']);
});
