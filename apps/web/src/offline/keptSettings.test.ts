// t120 gate 5a: with a stored record and a settings request that never
// resolves, the map is 'ready' but not confirmed, holds only allowlisted keys,
// and the cache policy reports no prefetch and no persistent writes. The real
// settings module, cache policy and record store run here; only the network
// (the fetcher) and IndexedDB (a memory backend) are replaced.
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {activateAccountPreferences,preferenceAccount,preferenceAccountIsCurrent,suspendAccountPreferences} from '../api/accountPreferenceLifecycle.ts';
import {clearSettings,loadSettings,settings,settingsConfirmed,settingsLoadStatus,writeSetting} from '../api/settings.ts';
import {readMailCachePolicy} from '../state/mailCachePolicy.ts';
import {generateProfileKey} from './crypto.ts';
import {showStoredSettings,startKeptSettings} from './keptSettings.ts';
import {createVerifiedBootstrap,memoryBootstrapBackend} from './verifiedBootstrap.ts';

const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json'}});
const entry=(value:unknown)=>({value,source:'user' as const,locked:false});
const A=['account-a','msa1_authority_aaaaaaaaaa'] as const;
const B=['account-b','msa1_authority_bbbbbbbbbb'] as const;
const FULL={
 'appearance.density':entry('compact'),'mail.messageListOrder':entry('oldest'),
 'mail.cache.enabled':entry(true),'mail.cache.mailboxes':entry(true),'mail.cache.persistLists':entry(true),
 'mail.cache.prefetchEnabled':entry(true),'mail.cache.keepIndefinitely':entry(true),'mail.cache.preloadHeaders':entry(true),
 'accounts.preloadLinked':entry(true),'cap.remote_images':entry(true),'assistant.enabled':entry(true),'notifications.enabled':entry(true),
};
const SAFE=['appearance.density','mail.cache.enabled','mail.cache.mailboxes','mail.cache.persistLists','mail.messageListOrder'];

function rig(){
 const key=generateProfileKey();
 const backend=memoryBootstrapBackend(()=>key);
 const store=createVerifiedBootstrap({backend,confirmed:settingsConfirmed,current:preferenceAccountIsCurrent,policy:()=>{const p=readMailCachePolicy();return {enabled:p.enabled,mailboxes:p.mailboxes,persistLists:p.persistLists,listRetentionSeconds:p.listRetentionSeconds};}});
 return {backend,store,stop:startKeptSettings(store)};
}
const settle=async()=>{for(let i=0;i<20;i++)await new Promise(resolve=>setTimeout(resolve,0));};
/** One visit that confirms `map` for A and leaves its rows in the store. */
async function firstVisit(r:ReturnType<typeof rig>,map:Record<string,unknown>=FULL):Promise<void> {
 activateAccountPreferences(...A);
 await loadSettings({fetcher:async()=>json({settings:map})});
 await vi.waitFor(()=>expect(r.backend.rows.size).toBe(1));
 // A reload: the page's memory is gone, the encrypted rows are not.
 suspendAccountPreferences();clearSettings();
}

describe('kept settings across a reload',()=>{
 let r:ReturnType<typeof rig>;
 beforeEach(()=>{clearSettings();r=rig();});
 afterEach(()=>{r.stop();suspendAccountPreferences();clearSettings();});

 it('with the settings request held: ready, not confirmed, allowlisted keys only, no prefetch and no persistent write',async()=>{
  await firstVisit(r);
  activateAccountPreferences(...A);
  const owner=preferenceAccount()!;
  let release!:(response:Response)=>void;
  const request=loadSettings({fetcher:()=>new Promise<Response>(resolve=>{release=resolve;})});
  expect(settingsLoadStatus()).toBe('loading');
  expect(await showStoredSettings(owner,r.store)).toBe(true);
  expect(settingsLoadStatus()).toBe('ready');
  expect(settingsConfirmed()).toBe(false);
  expect(Object.keys(settings()).sort()).toEqual(SAFE);
  expect(readMailCachePolicy()).toMatchObject({enabled:true,mailboxes:true,prefetchEnabled:false,persistLists:false,keepIndefinitely:false});
  // Nothing may be written under the recorded policy.
  const before=[...r.backend.rows.values()].map(row=>row.savedAt);
  expect(await r.store.writeSettings(owner,{...settings(),'appearance.density':entry('cozy')})).toBe(false);
  expect(await r.store.writeSidebar(owner,{accountId:owner.id})).toBe(false);
  expect(await r.store.writeSection(owner,'labels',[])).toBe(false);
  expect([...r.backend.rows.values()].map(row=>row.savedAt)).toEqual(before);
  release(json({settings:{...FULL,'appearance.density':entry('spacious')}}));
  await request;
  expect(settingsConfirmed()).toBe(true);
  expect(Object.keys(settings()).sort()).toEqual(Object.keys(FULL).sort());
  expect(readMailCachePolicy()).toMatchObject({prefetchEnabled:true,persistLists:true,keepIndefinitely:true});
  await settle();
  expect((await r.store.read({...owner}))?.settings['appearance.density']?.value).toBe('spacious');
 });

 it('never puts a key outside the allowlist on disk',async()=>{
  await firstVisit(r);
  activateAccountPreferences(...A);
  const record=await r.store.read(preferenceAccount()!);
  expect(Object.keys(record!.settings).sort()).toEqual(SAFE);
 });

 it('shows nothing of account A to account B',async()=>{
  await firstVisit(r);
  activateAccountPreferences(...B);
  const request=loadSettings({fetcher:()=>new Promise<Response>(()=>undefined)});
  expect(await showStoredSettings(preferenceAccount()!,r.store)).toBe(false);
  expect(settingsLoadStatus()).toBe('loading');
  expect(settings()).toEqual({});
  void request;
 });

 it('does not show a stored copy that arrives after the answer, or after the account changed',async()=>{
  await firstVisit(r);
  activateAccountPreferences(...A);
  const owner=preferenceAccount()!;
  await loadSettings({fetcher:async()=>json({settings:{'appearance.density':entry('cozy')}})});
  expect(await showStoredSettings(owner,r.store)).toBe(false);
  expect(settings()['appearance.density']?.value).toBe('cozy');
  suspendAccountPreferences();clearSettings();
  activateAccountPreferences(...B);
  void loadSettings({fetcher:()=>new Promise<Response>(()=>undefined)});
  expect(await showStoredSettings(owner,r.store)).toBe(false);
  expect(settings()).toEqual({});
 });

 it.each([
  ['caching turned off',{'mail.cache.enabled':entry(false)}],
  ['list persistence turned off',{'mail.cache.persistLists':entry(false)}],
 ])('confirmed settings with %s delete the stored rows',async(_name,change)=>{
  await firstVisit(r);
  activateAccountPreferences(...A);
  const owner=preferenceAccount()!;
  await r.store.writeSection(owner,'labels',[]).catch(()=>false);
  let release!:(response:Response)=>void;
  const request=loadSettings({fetcher:()=>new Promise<Response>(resolve=>{release=resolve;})});
  expect(await showStoredSettings(owner,r.store)).toBe(true);
  release(json({settings:{...FULL,...change}}));
  await request;await settle();
  expect(r.backend.rows.size).toBe(0);
 });

 it('a refused settings request deletes the stored rows; a failed one keeps them',async()=>{
  await firstVisit(r);
  activateAccountPreferences(...A);
  await loadSettings({fetcher:async()=>json({},503)});await settle();
  expect(r.backend.rows.size).toBe(1);
  await loadSettings({refresh:true,fetcher:async()=>json({},403)});await settle();
  expect(r.backend.rows.size).toBe(0);
 });

 it.each([
  ['a 401',async()=>loadSettings({refresh:true,fetcher:async()=>json({},401)})],
  ['a 403',async()=>loadSettings({refresh:true,fetcher:async()=>json({},403)})],
  ['caching turned off',async()=>loadSettings({refresh:true,fetcher:async()=>json({settings:{...FULL,'mail.cache.enabled':entry(false)}})})],
  ['list persistence turned off',async()=>loadSettings({refresh:true,fetcher:async()=>json({settings:{...FULL,'mail.cache.persistLists':entry(false)}})})],
 ])('%s leaves zero rows of the account: kept settings, folder tree and every Settings section',async(_name,trigger)=>{
  activateAccountPreferences(...A);
  const owner=preferenceAccount()!;
  await loadSettings({fetcher:async()=>json({settings:FULL})});await settle();
  expect(await r.store.writeSidebar(owner,{accountId:owner.id})).toBe(true);
  expect(await r.store.writeSection(owner,'labels',[{id:'l1'}])).toBe(true);
  expect(await r.store.writeSection(owner,'signatures',[{id:'s1'}])).toBe(true);
  expect(r.backend.rows.size).toBe(4);
  await trigger();await settle();
  // The whole store is enumerated, not the module's own list of rows.
  expect([...r.backend.rows.values()]).toEqual([]);
 });

 it('keeps a stale-safe write and ignores one outside the allowlist',async()=>{
  activateAccountPreferences(...A);
  const owner=preferenceAccount()!;
  await loadSettings({fetcher:async(_url,init)=>init?.method==='PUT'?json(entry(JSON.parse(String(init.body)).value)):json({settings:FULL})});
  await settle();
  await writeSetting('appearance.density','cozy');await settle();
  expect((await r.store.read({...owner}))?.settings['appearance.density']?.value).toBe('cozy');
  const saved=[...r.backend.rows.values()][0]!.savedAt;
  await writeSetting('cap.remote_images',false);await settle();
  expect([...r.backend.rows.values()][0]!.savedAt).toBe(saved);
 });

 it('folder caching turned off deletes the folder snapshot and keeps the settings row',async()=>{
  activateAccountPreferences(...A);
  const owner=preferenceAccount()!;
  await loadSettings({fetcher:async()=>json({settings:FULL})});await settle();
  expect(await r.store.writeSidebar(owner,{accountId:owner.id})).toBe(true);
  await loadSettings({refresh:true,fetcher:async()=>json({settings:{...FULL,'mail.cache.mailboxes':entry(false)}})});await settle();
  const record=await r.store.read({...owner});
  expect(record?.sidebar).toBeUndefined();
  expect(record?.settings['mail.cache.mailboxes']?.value).toBe(false);
 });
});
