// t120 §2.8.2 / §2.3: what the verified-bootstrap store admits. The store runs
// against a memory backend with a real AES-GCM key (jsdom has no IndexedDB);
// rows are inspected and planted through the backend, not through the module
// under test, so "deleted unread" is observed from outside.
import {beforeEach,describe,expect,it} from 'vitest';
import type {PreferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import {decryptJson,encryptJson,generateProfileKey} from './crypto.ts';
import {BOOTSTRAP_LIMITS,clearVerifiedBootstrap,createVerifiedBootstrap,memoryBootstrapBackend,type BootstrapRow,type RecordedPolicy} from './verifiedBootstrap.ts';

const AUTHORITY='msa1_authority_aaaaaaaaaa';
const entry=(value:unknown)=>({value,source:'user' as const,locked:false});
const ALLOW:RecordedPolicy={enabled:true,mailboxes:true,persistLists:true,listRetentionSeconds:86400};
const MAP={'appearance.density':entry('compact'),'mail.cache.persistLists':entry(true),'mail.cache.prefetchEnabled':entry(true),'cap.remote_images':entry(true),'assistant.enabled':entry(true)};
const TREE={v:1,accountId:'a',boxes:[{id:'inbox',name:'Inbox'}],at:1};

function setup(){
 const keyPromise=generateProfileKey();
 const backend=memoryBootstrapBackend(()=>keyPromise);
 const state={owner:{id:'a',generation:1,storageAuthority:AUTHORITY} as PreferenceAccount,confirmed:true,policy:{...ALLOW},now:1_000_000_000_000};
 const store=createVerifiedBootstrap({backend,confirmed:()=>state.confirmed,policy:()=>state.policy,current:owner=>owner.id===state.owner.id&&owner.generation===state.owner.generation,now:()=>state.now});
 const scope=JSON.stringify(['verified-bootstrap',1,AUTHORITY,'a']);
 const rowId=(name:string)=>JSON.stringify([scope,name]);
 /** Plant a row as another writer (or an attacker with the key) would. */
 async function plant(name:string,payload:Record<string,unknown>,options:{id?:string;partition?:string}={}):Promise<BootstrapRow> {
  const id=options.id??rowId(name);
  const encrypted=await encryptJson(await keyPromise,{id,v:1,accountId:'a',authority:AUTHORITY,policy:ALLOW,at:state.now,...payload});
  const row:BootstrapRow={id,partition:options.partition??scope,key:name,kind:'bootstrap',at:state.now,savedAt:state.now,bytes:encrypted.byteLength,encrypted};
  backend.rows.set(id,row);return row;
 }
 const decrypt=async(name:string)=>decryptJson<Record<string,unknown>>(await keyPromise,backend.rows.get(rowId(name))!.encrypted);
 return {backend,state,store,rowId,plant,decrypt,scope};
}
type Rig=ReturnType<typeof setup>;
let rig:Rig;
beforeEach(()=>{rig=setup();});

describe('verified bootstrap: writes',()=>{
 it('stores only stale-safe settings, with the confirmed policy inside the encrypted payload',async()=>{
  expect(await rig.store.writeSettings(rig.state.owner,MAP)).toBe(true);
  const payload=await rig.decrypt('settings');
  expect(Object.keys(payload['value'] as object).sort()).toEqual(['appearance.density','mail.cache.persistLists']);
  expect(payload['policy']).toEqual(ALLOW);
  expect(payload['accountId']).toBe('a');
  expect(payload['authority']).toBe(AUTHORITY);
  // Nothing of the map is readable in the stored row without the key.
  const stored=new TextDecoder('latin1').decode(rig.backend.rows.get(rig.rowId('settings'))!.encrypted);
  expect(stored).not.toContain('compact');
 });

 it('writes the same map and policy once',async()=>{
  expect(await rig.store.writeSettings(rig.state.owner,MAP)).toBe(true);
  expect(await rig.store.writeSettings(rig.state.owner,{...MAP})).toBe(false);
  expect(await rig.store.writeSettings(rig.state.owner,{...MAP,'appearance.density':entry('cozy')})).toBe(true);
 });

 it.each([
  ['settings are not confirmed',(r:Rig)=>{r.state.confirmed=false;}],
  ['the confirmed policy turns caching off',(r:Rig)=>{r.state.policy.enabled=false;}],
  ['the confirmed policy turns list persistence off',(r:Rig)=>{r.state.policy.persistLists=false;}],
  ['the account is no longer current',(r:Rig)=>{r.state.owner={...r.state.owner,generation:2};}],
  ['the policy is malformed',(r:Rig)=>{r.state.policy.listRetentionSeconds=5;}],
 ] as const)('refuses every write when %s',async(_name,change)=>{
  const owner=rig.state.owner;
  change(rig);
  expect(await rig.store.writeSettings(owner,MAP)).toBe(false);
  expect(await rig.store.writeSidebar(owner,TREE)).toBe(false);
  expect(await rig.store.writeSection(owner,'labels',[{id:'l1'}])).toBe(false);
  expect(rig.backend.rows.size).toBe(0);
 });

 it('refuses a write without a storage authority',async()=>{
  const owner={id:'a',generation:1} as PreferenceAccount;
  expect(await rig.store.writeSettings(owner,MAP)).toBe(false);
  expect(rig.backend.rows.size).toBe(0);
 });

 it('needs the mailboxes switch for the sidebar only',async()=>{
  rig.state.policy.mailboxes=false;
  expect(await rig.store.writeSidebar(rig.state.owner,TREE)).toBe(false);
  expect(await rig.store.writeSettings(rig.state.owner,MAP)).toBe(true);
 });

 it('refuses a sidebar snapshot of another account and one over its size bound',async()=>{
  expect(await rig.store.writeSidebar(rig.state.owner,{...TREE,accountId:'b'})).toBe(false);
  const big={...TREE,boxes:[{id:'x',name:'n'.repeat(BOOTSTRAP_LIMITS.sidebarBytes)}]};
  expect(await rig.store.writeSidebar(rig.state.owner,big)).toBe(false);
  expect(rig.backend.rows.size).toBe(0);
 });

 it('does not write when confirmation is lost while the row is being encrypted',async()=>{
  const key=rig.backend.key;
  rig.backend.key=async()=>{const value=await key();rig.state.confirmed=false;return value;};
  expect(await rig.store.writeSettings(rig.state.owner,MAP)).toBe(false);
  expect(rig.backend.rows.size).toBe(0);
 });
});

describe('verified bootstrap: reads',()=>{
 it('returns the stored settings, sidebar and recorded policy before this visit confirms anything',async()=>{
  await rig.store.writeSettings(rig.state.owner,MAP);
  await rig.store.writeSidebar(rig.state.owner,TREE);
  // A new visit: nothing is confirmed, the policy function must not be consulted for a read.
  rig.state.confirmed=false;rig.state.policy={enabled:false,mailboxes:false,persistLists:false,listRetentionSeconds:3600};
  const record=await rig.store.read(rig.state.owner);
  expect(record).toMatchObject({v:1,accountId:'a',policy:ALLOW,sidebar:TREE});
  expect(Object.keys(record!.settings).sort()).toEqual(['appearance.density','mail.cache.persistLists']);
 });

 it('returns nothing and deletes nothing for an account that is not the verified current one',async()=>{
  await rig.store.writeSettings(rig.state.owner,MAP);
  const stale=rig.state.owner;
  rig.state.owner={...stale,generation:2};
  expect(await rig.store.read(stale)).toBeUndefined();
  expect(rig.backend.rows.size).toBe(1);
 });

 it('returns nothing when the account changes during the read',async()=>{
  await rig.store.writeSettings(rig.state.owner,MAP);
  const owner=rig.state.owner,get=rig.backend.get;
  rig.backend.get=async id=>{const row=await get(id);rig.state.owner={...owner,generation:2};return row;};
  expect(await rig.store.read(owner)).toBeUndefined();
 });

 it('does not read another account\'s or another authority\'s rows',async()=>{
  await rig.store.writeSettings(rig.state.owner,MAP);
  for(const other of [{id:'b',generation:1,storageAuthority:AUTHORITY},{id:'a',generation:1,storageAuthority:'msa1_authority_bbbbbbbbbb'}] as PreferenceAccount[]){
   rig.state.owner=other;
   expect(await rig.store.read(other)).toBeUndefined();
  }
  expect(rig.backend.rows.size).toBe(1);
 });

 it.each([
  ['a recorded policy with caching off',{policy:{...ALLOW,enabled:false}}],
  ['a recorded policy with list persistence off',{policy:{...ALLOW,persistLists:false}}],
  ['no recorded policy',{policy:undefined}],
  ['a malformed recorded policy',{policy:{...ALLOW,listRetentionSeconds:'forever'}}],
  ['another account id inside the payload',{accountId:'b'}],
  ['another authority inside the payload',{authority:'msa1_authority_bbbbbbbbbb'}],
  ['another version',{v:2}],
  ['an age beyond the recorded retention',{at:1_000_000_000_000-86400_000-1}],
  ['a date in the future',{at:1_000_000_000_000+BOOTSTRAP_LIMITS.futureSkewMs+1}],
  ['no date',{at:undefined}],
  ['a settings value that is not a map of entries',{value:{'appearance.density':'compact'}}],
 ] as const)('deletes a settings row with %s without returning it',async(_name,payload)=>{
  await rig.plant('settings',{value:{'appearance.density':entry('compact')},...payload});
  expect(await rig.store.read(rig.state.owner)).toBeUndefined();
  expect(rig.backend.rows.size).toBe(0);
 });

 it('deletes a row copied from another account\'s partition (payload id does not match)',async()=>{
  const foreign=JSON.stringify([JSON.stringify(['verified-bootstrap',1,AUTHORITY,'b']),'settings']);
  const row=await rig.plant('settings',{value:{'appearance.density':entry('compact')}},{id:foreign});
  rig.backend.rows.delete(foreign);
  rig.backend.rows.set(rig.rowId('settings'),{...row,id:rig.rowId('settings')});
  expect(await rig.store.read(rig.state.owner)).toBeUndefined();
  expect(rig.backend.rows.size).toBe(0);
 });

 it('deletes a row that does not decrypt and an oversize row',async()=>{
  await rig.store.writeSettings(rig.state.owner,MAP);
  const row=rig.backend.rows.get(rig.rowId('settings'))!;
  const corrupted=row.encrypted.slice();corrupted[corrupted.length-1]=corrupted[corrupted.length-1]!^1;
  rig.backend.rows.set(row.id,{...row,encrypted:corrupted});
  expect(await rig.store.read(rig.state.owner)).toBeUndefined();
  expect(rig.backend.rows.size).toBe(0);
  rig.backend.rows.set(row.id,{...row,encrypted:new Uint8Array(BOOTSTRAP_LIMITS.settingsBytes+1)});
  // A new activation of the same account (a new owner object) reads again.
  expect(await rig.store.read({...rig.state.owner})).toBeUndefined();
  expect(rig.backend.rows.size).toBe(0);
 });

 it('deletes a sidebar row whose recorded policy had folder caching off, and keeps the settings row',async()=>{
  await rig.store.writeSettings(rig.state.owner,MAP);
  await rig.plant('sidebar',{policy:{...ALLOW,mailboxes:false},value:TREE});
  const record=await rig.store.read(rig.state.owner);
  expect(record?.sidebar).toBeUndefined();
  expect(Object.keys(record!.settings)).toContain('appearance.density');
  expect([...rig.backend.rows.keys()]).toEqual([rig.rowId('settings')]);
 });

 it('deletes a sidebar row holding another account\'s snapshot',async()=>{
  await rig.plant('sidebar',{value:{...TREE,accountId:'b'}});
  expect(await rig.store.read(rig.state.owner)).toBeUndefined();
  expect(rig.backend.rows.size).toBe(0);
 });

 it('drops a stored key that is not on the allowlist instead of showing it',async()=>{
  await rig.plant('settings',{value:{'appearance.density':entry('compact'),'cap.remote_images':entry(true)}});
  const record=await rig.store.read(rig.state.owner);
  expect(Object.keys(record!.settings)).toEqual(['appearance.density']);
 });

 it('shares one read between the callers of one activation, until a row of the account changes',async()=>{
  await rig.store.writeSettings(rig.state.owner,MAP);
  await rig.store.writeSidebar(rig.state.owner,TREE);
  let gets=0;const get=rig.backend.get;
  rig.backend.get=async id=>{gets++;return get(id);};
  const [first,second]=await Promise.all([rig.store.read(rig.state.owner),rig.store.read(rig.state.owner)]);
  expect(first).toBe(second);
  expect(gets).toBe(2);
  expect(await rig.store.read(rig.state.owner)).toBe(first);
  expect(gets).toBe(2);
  await rig.store.writeSettings(rig.state.owner,{...MAP,'appearance.density':entry('cozy')});
  expect((await rig.store.read(rig.state.owner))?.settings['appearance.density']?.value).toBe('cozy');
  expect(gets).toBe(4);
  // The shared result is not handed to a caller whose account is no longer current.
  const stale=rig.state.owner;rig.state.owner={...stale,generation:2};
  expect(await rig.store.read(stale)).toBeUndefined();
 });

 it('removeSidebar deletes the folder snapshot and keeps the settings row',async()=>{
  await rig.store.writeSettings(rig.state.owner,MAP);
  await rig.store.writeSidebar(rig.state.owner,TREE);
  await rig.store.removeSidebar({id:'a',storageAuthority:AUTHORITY});
  const record=await rig.store.read(rig.state.owner);
  expect(record?.sidebar).toBeUndefined();
  expect(Object.keys(record!.settings)).toContain('appearance.density');
 });

 it('remove deletes the settings and sidebar rows and lets the same map be written again',async()=>{
  await rig.store.writeSettings(rig.state.owner,MAP);
  await rig.store.writeSidebar(rig.state.owner,TREE);
  await rig.store.remove({id:'a',storageAuthority:AUTHORITY});
  expect(rig.backend.rows.size).toBe(0);
  expect(await rig.store.read(rig.state.owner)).toBeUndefined();
  expect(await rig.store.writeSettings(rig.state.owner,MAP)).toBe(true);
 });
});

describe('verified bootstrap: Settings sections',()=>{
 const LABELS=[{id:'l1',name:'Work'}];

 it('keeps and returns a section answer; other accounts and authorities see nothing',async()=>{
  expect(await rig.store.writeSection(rig.state.owner,'labels',LABELS)).toBe(true);
  expect((await rig.store.readSection(rig.state.owner,'labels'))?.value).toEqual(LABELS);
  expect(Object.keys(await rig.store.readSections(rig.state.owner))).toEqual(['labels']);
  for(const other of [{id:'b',generation:1,storageAuthority:AUTHORITY},{id:'a',generation:1,storageAuthority:'msa1_authority_bbbbbbbbbb'}] as PreferenceAccount[]){
   rig.state.owner=other;
   expect(await rig.store.readSection(other,'labels')).toBeUndefined();
   expect(await rig.store.readSections(other)).toEqual({});
  }
 });

 it('refuses a malformed section id and an answer over the per-section bound',async()=>{
  expect(await rig.store.writeSection(rig.state.owner,'../labels',LABELS)).toBe(false);
  expect(await rig.store.writeSection(rig.state.owner,'Labels',LABELS)).toBe(false);
  expect(await rig.store.writeSection(rig.state.owner,'labels','x'.repeat(BOOTSTRAP_LIMITS.sectionBytes))).toBe(false);
  expect(rig.backend.rows.size).toBe(0);
 });

 it('an answer over the bound also removes the smaller copy stored before it',async()=>{
  await rig.store.writeSection(rig.state.owner,'labels',LABELS);
  expect(await rig.store.writeSection(rig.state.owner,'labels','x'.repeat(BOOTSTRAP_LIMITS.sectionBytes))).toBe(false);
  expect(rig.backend.rows.size).toBe(0);
 });

 it.each([
  ['under a recorded policy without persistence',{policy:{...ALLOW,persistLists:false}}],
  ['too old',{at:1_000_000_000_000-86400_000-1}],
  ['of another account',{accountId:'b'}],
 ] as const)('deletes a stored section %s unread',async(_name,payload)=>{
  await rig.plant('section:labels',{value:LABELS,...payload});
  expect(await rig.store.readSection(rig.state.owner,'labels')).toBeUndefined();
  expect(rig.backend.rows.size).toBe(0);
  await rig.plant('section:labels',{value:LABELS,...payload});
  expect(await rig.store.readSections(rig.state.owner)).toEqual({});
  expect(rig.backend.rows.size).toBe(0);
 });

 it('drops the oldest-written sections when the account\'s sections exceed their total',async()=>{
  const blob=(seed:number)=>Array.from({length:10000},(_,i)=>`${seed}-${i}-${(i*2654435761%4294967296).toString(36)}`);
  const names=Array.from({length:14},(_,i)=>`section-${String.fromCharCode(97+i)}`);
  for(const [index,name] of names.entries()){rig.state.now+=1000;expect(await rig.store.writeSection(rig.state.owner,name,blob(index))).toBe(true);}
  const kept=Object.keys(await rig.store.readSections(rig.state.owner)).sort();
  const bytes=[...rig.backend.rows.values()].reduce((total,row)=>total+row.bytes,0);
  expect(bytes).toBeLessThanOrEqual(BOOTSTRAP_LIMITS.sectionsTotalBytes);
  expect(kept.length).toBeLessThan(names.length);
  // The newest are the ones that stay.
  expect(kept).toEqual(names.slice(names.length-kept.length));
 });

 it('removeSections deletes one section or all, and leaves the boot rows alone',async()=>{
  await rig.store.writeSettings(rig.state.owner,MAP);
  await rig.store.writeSection(rig.state.owner,'labels',LABELS);
  await rig.store.writeSection(rig.state.owner,'signatures',[{id:'s'}]);
  await rig.store.removeSections({id:'a',storageAuthority:AUTHORITY},'labels');
  expect(Object.keys(await rig.store.readSections(rig.state.owner))).toEqual(['signatures']);
  await rig.store.removeSections({id:'a',storageAuthority:AUTHORITY});
  expect(await rig.store.rowIds({id:'a',storageAuthority:AUTHORITY})).toEqual([rig.rowId('settings')]);
  await rig.store.remove({id:'a',storageAuthority:AUTHORITY});
  expect(await rig.store.rowIds({id:'a',storageAuthority:AUTHORITY})).toEqual([]);
 });
});

describe('verified bootstrap: clearing an account',()=>{
 it('clearVerifiedBootstrap leaves zero rows of the account (settings, sidebar, sections, unknown rows) and every other account\'s rows',async()=>{
  const owner={id:'a',storageAuthority:AUTHORITY};
  await rig.store.writeSettings(rig.state.owner,MAP);
  await rig.store.writeSidebar(rig.state.owner,TREE);
  await rig.store.writeSection(rig.state.owner,'labels',[{id:'l1',name:'Work'}]);
  await rig.store.writeSection(rig.state.owner,'signatures',[{id:'s'}]);
  // A row a later version might add, and rows of another account and of another authority.
  await rig.plant('future-row',{value:1});
  const other=await rig.plant('settings',{value:{}},{id:'other-account',partition:JSON.stringify(['verified-bootstrap',1,AUTHORITY,'b'])});
  const otherAuthority=await rig.plant('settings',{value:{}},{id:'other-authority',partition:JSON.stringify(['verified-bootstrap',1,'msa1_other_bbbbbbbbbb','a'])});
  expect((await rig.store.rowIds(owner)).length).toBe(5);
  await clearVerifiedBootstrap(owner,rig.store);
  // Enumerate the whole store, not through the module's own row list.
  const left=[...rig.backend.rows.values()].filter(row=>row.partition===rig.scope);
  expect(left).toEqual([]);
  expect([...rig.backend.rows.keys()].sort()).toEqual([other.id,otherAuthority.id].sort());
  // Nothing is read back afterwards, and the same map can be stored again.
  expect(await rig.store.read(rig.state.owner)).toBeUndefined();
  expect(await rig.store.writeSettings(rig.state.owner,MAP)).toBe(true);
 });
});
