import {afterEach,expect,it,vi} from 'vitest';
import {readMailCachePolicy} from './mailCachePolicy.ts';
const state=vi.hoisted(()=>({ready:true,kept:false,values:{} as Record<string,{value:unknown}>}));
vi.mock('../api/settings.ts', async (importOriginal) => ({ ...(await importOriginal<typeof import('../api/settings.ts')>()),settings:()=>state.values,settingsLoadStatus:()=>state.ready||state.kept?'ready':'loading',settingsConfirmed:()=>state.ready}));
afterEach(()=>{state.ready=true;state.kept=false;state.values={};});
it('rejects invalid limits and never prefetches before authenticated settings are ready',()=>{state.values={'mail.cache.maxConcurrency':{value:999},'mail.cache.prefetchEnabled':{value:true}};state.ready=false;expect(readMailCachePolicy().maxConcurrency).toBe(1);expect(readMailCachePolicy().prefetchEnabled).toBe(false);state.ready=true;expect(readMailCachePolicy().prefetchEnabled).toBe(true);});
it('clamps freshness to maximum age and honors explicit exclusions',()=>{state.values={'mail.cache.freshSeconds':{value:100},'mail.cache.maxAgeSeconds':{value:5},'mail.cache.excludedFolders':{value:['id:private']}};const policy=readMailCachePolicy();expect(policy.freshSeconds).toBe(5);expect(policy.excludedFolders).toEqual(['id:private']);});
it('keeps durable body storage off unless authenticated policy explicitly enables it',()=>{expect(readMailCachePolicy().keepIndefinitely).toBe(false);state.values={'mail.cache.keepIndefinitely':{value:true}};state.ready=false;expect(readMailCachePolicy().keepIndefinitely).toBe(false);state.ready=true;expect(readMailCachePolicy().keepIndefinitely).toBe(true);});

it('preloads folder lists and bodies by default and supports explicitly preloading additional headers',()=>{const policy=readMailCachePolicy();expect(policy.prefetchEnabled).toBe(true);expect(policy.preloadHeaders).toBe(false);expect(policy.idleEnabled).toBe(true);expect(policy.preloadMessages).toBe(true);state.values={'mail.cache.preloadHeaders':{value:true},'mail.cache.prefetchEnabled':{value:false}};expect(readMailCachePolicy().preloadHeaders).toBe(true);expect(readMailCachePolicy().prefetchEnabled).toBe(false);});

it('persists lists and uses deltas by default only after effective policy is ready',()=>{expect(readMailCachePolicy()).toMatchObject({persistLists:true,listRetentionSeconds:2592000,deltaUpdates:true,keepIndefinitely:false});state.ready=false;expect(readMailCachePolicy().persistLists).toBe(false);state.ready=true;state.values={'mail.cache.persistLists':{value:false},'mail.cache.deltaUpdates':{value:false},'mail.cache.listRetentionSeconds':{value:94608000}};expect(readMailCachePolicy()).toMatchObject({persistLists:false,deltaUpdates:false,listRetentionSeconds:94608000});});

it('a kept copy that is shown but not confirmed authorises reads only',()=>{
 state.ready=false;state.kept=true;
 state.values={'mail.cache.enabled':{value:true},'mail.cache.mailboxes':{value:true},'mail.cache.persistLists':{value:true},'mail.cache.prefetchEnabled':{value:true},'mail.cache.keepIndefinitely':{value:true},'mail.cache.maxAgeSeconds':{value:600}};
 expect(readMailCachePolicy()).toMatchObject({enabled:true,mailboxes:true,maxAgeSeconds:600,prefetchEnabled:false,persistLists:false,keepIndefinitely:false});
 state.values={'mail.cache.enabled':{value:false}};
 expect(readMailCachePolicy().enabled).toBe(false);
 state.ready=true;state.values={'mail.cache.prefetchEnabled':{value:true},'mail.cache.keepIndefinitely':{value:true}};
 expect(readMailCachePolicy()).toMatchObject({prefetchEnabled:true,persistLists:true,keepIndefinitely:true});
});
