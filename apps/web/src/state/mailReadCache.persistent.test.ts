import {expect,it,vi} from 'vitest';
import {createMailReadCache} from './mailReadCache.ts';
import {DEFAULT_MAIL_CACHE_POLICY} from './mailCachePolicy.ts';
import type {PersistentMailStore} from '../offline/persistentMail.ts';
import type {PreferenceAccount} from '../api/accountPreferenceLifecycle.ts';

function setup(enabled=true){
 let owner:PreferenceAccount={id:'a',generation:1,storageAuthority:'realm-a'};
 let policy={...DEFAULT_MAIL_CACHE_POLICY,keepIndefinitely:enabled};
 const rows=new Map<string,string>();
 const id=(o:PreferenceAccount,key:string)=>JSON.stringify([o.storageAuthority,o.id,key]);
 const store:PersistentMailStore<string>={get:vi.fn(async(o,key)=>rows.get(id(o,key))),put:vi.fn(async(o,key,_kind,value)=>{rows.set(id(o,key),value);}),clear:vi.fn(async(o,predicate)=>{for(const key of rows.keys()){const [realm,account,k]=JSON.parse(key) as string[];if(realm===o.storageAuthority&&account===o.id&&(!predicate||predicate(k!,'message')))rows.delete(key);}})};
 const make=()=>createMailReadCache<string>({policy:()=>policy,currentOwner:()=>owner,persistent:store});
 return {make,owner:()=>owner,store,rows,policy:(on:boolean)=>{policy={...policy,keepIndefinitely:on};},switch:()=>{owner={id:'a',generation:2,storageAuthority:'realm-b'};}};
}
it('never touches durable storage unless explicitly enabled',async()=>{
 const s=setup(false),cache=s.make();await cache.load(s.owner(),'mail','message',async()=> 'secret');
 expect(await cache.restore(s.owner(),'mail','message')).toBeUndefined();expect(s.store.put).not.toHaveBeenCalled();expect(s.store.get).not.toHaveBeenCalled();
});
it('survives disposal and a new session without age expiry, but still loads fresh online data',async()=>{
 const s=setup(),first=s.make();await first.load(s.owner(),'mail','message',async()=> 'saved');first.dispose();
 const second=s.make();expect(await second.restore(s.owner(),'mail','message')).toBe('saved');
 expect(await second.load(s.owner(),'mail','message',async()=> 'fresh')).toBe('fresh');expect(s.store.clear).not.toHaveBeenCalled();
});
it('does not restore a different storage authority or late results from a switched account',async()=>{
 const s=setup(),cache=s.make();await cache.load(s.owner(),'mail','message',async()=> 'secret');
 let resolve!:(v:string)=>void;vi.mocked(s.store.get).mockImplementationOnce(()=>new Promise(r=>{resolve=r;}));
 const result=cache.restore(s.owner(),'mail','message');s.switch();resolve('secret');expect(await result).toBeUndefined();
 expect(await cache.restore(s.owner(),'mail','message')).toBeUndefined();
});
it('removes saved copies when disabled and fences a restore racing manual purge',async()=>{
 const s=setup(),cache=s.make();await cache.load(s.owner(),'mail','message',async()=> 'secret');
 let resolve!:(v:string)=>void;vi.mocked(s.store.get).mockImplementationOnce(()=>new Promise(r=>{resolve=r;}));
 const result=cache.restore(s.owner(),'mail','message');await cache.purge();resolve('secret');expect(await result).toBeUndefined();expect(s.rows.size).toBe(0);
 await cache.load(s.owner(),'mail','message',async()=> 'new');s.policy(false);cache.syncPolicy();await Promise.resolve();expect(s.rows.size).toBe(0);
});
it('handles blocked storage as a cache miss without breaking an online read',async()=>{
 const s=setup(),cache=s.make();vi.mocked(s.store.put).mockRejectedValue(new Error('quota'));vi.mocked(s.store.get).mockRejectedValue(new Error('blocked'));
 await expect(cache.load(s.owner(),'mail','message',async()=> 'online')).resolves.toBe('online');expect(await cache.restore(s.owner(),'mail','message')).toBeUndefined();
});

it('retains lists by default without enabling durable bodies, and passes a bounded retention lease',async()=>{
 const owner={id:'a',generation:1,storageAuthority:'realm-a'},saved=new Map<string,string>();
 const store:PersistentMailStore<string>={get:vi.fn(async(_owner,key)=>saved.get(key)),put:vi.fn(async(_owner,key,_kind,value)=>{saved.set(key,value);}),clear:vi.fn(async()=>{})};
 let policy={...DEFAULT_MAIL_CACHE_POLICY};
 const first=createMailReadCache<string>({policy:()=>policy,currentOwner:()=>owner,persistent:store});
 await first.load(owner,'inbox','mailbox',async()=> 'list');await first.load(owner,'body','message',async()=> 'body');first.dispose();
 expect(saved.get('inbox')).toBe('list');expect(saved.has('body')).toBe(false);
 const second=createMailReadCache<string>({policy:()=>policy,currentOwner:()=>owner,persistent:store});
 expect(await second.restore(owner,'inbox','mailbox')).toBe('list');expect(store.get).toHaveBeenCalledWith(owner,'inbox','mailbox',{maxAgeSeconds:2592000});
 let finish!:(value:string)=>void;vi.mocked(store.get).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
 const pending=second.restore(owner,'inbox','mailbox');policy={...policy,persistLists:false};second.syncPolicy();finish('obsolete');expect(await pending).toBeUndefined();expect(await second.restore(owner,'inbox','mailbox')).toBeUndefined();
});
it('does not restore or persist lists when disabled, even if body storage is indefinite',async()=>{
 const owner={id:'a',generation:1,storageAuthority:'realm-a'};
 const store:PersistentMailStore<string>={get:vi.fn(async()=> 'saved'),put:vi.fn(async()=>{}),clear:vi.fn(async()=>{})};
 const policy={...DEFAULT_MAIL_CACHE_POLICY,keepIndefinitely:true,persistLists:false};
 const cache=createMailReadCache<string>({policy:()=>policy,currentOwner:()=>owner,persistent:store});
 await cache.load(owner,'inbox','mailbox',async()=> 'online');expect(await cache.restore(owner,'inbox','mailbox')).toBeUndefined();expect(store.put).not.toHaveBeenCalled();expect(store.get).not.toHaveBeenCalled();
});

// t120: a policy recorded with stored data admits the read of a stored list before this visit's policy is resolved.
function unresolved(){
 const owner:PreferenceAccount={id:'a',generation:1,storageAuthority:'realm-a'};
 const state={resolved:false,policy:{...DEFAULT_MAIL_CACHE_POLICY,persistLists:false,keepIndefinitely:false,prefetchEnabled:false}};
 const store:PersistentMailStore<string>={get:vi.fn(async()=> 'stored list'),put:vi.fn(async()=>{}),clear:vi.fn(async()=>{})};
 const cache=createMailReadCache<string>({policy:()=>state.policy,currentOwner:()=>owner,persistent:store,persistenceResolved:()=>state.resolved});
 const recorded={enabled:true,mailboxes:true,persistLists:true,listRetentionSeconds:7200};
 return {owner,state,store,cache,recorded};
}
it('reads a stored list under the recorded policy while the policy is unresolved, bounded by the recorded retention',async()=>{
 const s=unresolved();
 expect(await s.cache.restore(s.owner,'inbox','mailbox')).toBeUndefined();expect(s.store.get).not.toHaveBeenCalled();
 expect(await s.cache.restore(s.owner,'inbox','mailbox',{recordedPolicy:s.recorded})).toBe('stored list');
 expect(s.store.get).toHaveBeenCalledWith(s.owner,'inbox','mailbox',{maxAgeSeconds:7200});
 // A read is all it admits: nothing is written or purged while unresolved.
 await s.cache.load(s.owner,'inbox','mailbox',async()=> 'online');
 expect(s.store.put).not.toHaveBeenCalled();expect(s.store.clear).not.toHaveBeenCalled();
});
it('does not read a message body, another account, or under a recorded policy that did not allow stored lists',async()=>{
 const s=unresolved();
 expect(await s.cache.restore(s.owner,'body','message',{recordedPolicy:s.recorded})).toBeUndefined();
 expect(await s.cache.restore({id:'b',generation:1,storageAuthority:'realm-a'},'inbox','mailbox',{recordedPolicy:s.recorded})).toBeUndefined();
 expect(await s.cache.restore({...s.owner,storageAuthority:'realm-b'},'inbox','mailbox',{recordedPolicy:s.recorded})).toBeUndefined();
 for(const off of [{enabled:false},{mailboxes:false},{persistLists:false},{listRetentionSeconds:0},{listRetentionSeconds:Number.NaN}])
  expect(await s.cache.restore(s.owner,'inbox','mailbox',{recordedPolicy:{...s.recorded,...off}})).toBeUndefined();
 expect(s.store.get).not.toHaveBeenCalled();
});
it('lets the settings shown so far narrow the recorded read, and the resolved policy replace it',async()=>{
 const s=unresolved();
 s.state.policy={...s.state.policy,mailboxes:false};
 expect(await s.cache.restore(s.owner,'inbox','mailbox',{recordedPolicy:s.recorded})).toBeUndefined();
 s.state.policy={...s.state.policy,mailboxes:true,enabled:false};
 expect(await s.cache.restore(s.owner,'inbox','mailbox',{recordedPolicy:s.recorded})).toBeUndefined();
 expect(s.store.get).not.toHaveBeenCalled();
 // Resolved with stored lists off: the recorded policy admits nothing.
 s.state.policy={...s.state.policy,enabled:true,persistLists:false};s.state.resolved=true;
 expect(await s.cache.restore(s.owner,'inbox','mailbox',{recordedPolicy:s.recorded})).toBeUndefined();
 expect(s.store.get).not.toHaveBeenCalled();
 // Resolved with stored lists on: the ordinary read, with the resolved retention.
 s.state.policy={...s.state.policy,persistLists:true};
 expect(await s.cache.restore(s.owner,'inbox','mailbox',{recordedPolicy:s.recorded})).toBe('stored list');
 expect(s.store.get).toHaveBeenLastCalledWith(s.owner,'inbox','mailbox',{maxAgeSeconds:DEFAULT_MAIL_CACHE_POLICY.listRetentionSeconds});
});
it('drops a recorded read when the policy is resolved against it during the read',async()=>{
 const s=unresolved();let finish!:(value:string)=>void;
 vi.mocked(s.store.get).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
 const pending=s.cache.restore(s.owner,'inbox','mailbox',{recordedPolicy:s.recorded});
 s.state.resolved=true;finish('stored list');
 expect(await pending).toBeUndefined();
});

it('uses key-only policy cleanup once per change and clears the partition when both kinds are disabled',()=>{
 const s=setup(false),clearKind=s.store.clearKind=vi.fn(async()=>{});
 const cache=s.make();
 cache.syncPolicy();cache.syncPolicy();
 expect(clearKind).toHaveBeenCalledExactlyOnceWith(s.owner(),'message');
 expect(s.store.clear).not.toHaveBeenCalled();
 cache.dispose();
 const disabled=createMailReadCache<string>({policy:()=>({...DEFAULT_MAIL_CACHE_POLICY,enabled:false}),currentOwner:s.owner,persistent:s.store});
 disabled.syncPolicy();
 expect(s.store.clear).toHaveBeenCalledExactlyOnceWith(s.owner());
 disabled.dispose();
});

it('purges the issuing partition after a switch without evicting the new session',async()=>{
 const s=setup(),cache=s.make(),original=s.owner();
 await cache.load(original,'same','message',async()=>'old');
 await cache.load(original,'other','message',async()=>'other');
 s.switch();
 await cache.load(s.owner(),'same','message',async()=>'new');
 await cache.load(s.owner(),'folder','mailbox',async()=>'new list');
 const generation=cache.generation(),keys=new Set(['same']);
 await cache.purgeDestroyed(keys,original);
 expect(await s.store.get(original,'same','message')).toBeUndefined();
 expect(await s.store.get(original,'other','message')).toBe('other');
 const clearKind=s.store.clearKind=vi.fn(async()=>{});
 await cache.purgeDestroyed(keys,original);
 expect(clearKind).toHaveBeenCalledExactlyOnceWith(original,'mailbox',keys);
 await cache.purge(undefined,original);
 expect(await s.store.get(original,'other','message')).toBeUndefined();
 expect(cache.generation()).toBe(generation);
 expect(cache.peek(s.owner(),'same','message')?.value).toBe('new');
 expect(cache.peek(s.owner(),'folder','mailbox')?.value).toBe('new list');
 expect(await cache.restore(s.owner(),'same','message')).toBe('new');
 expect(await cache.restore(s.owner(),'folder','mailbox')).toBe('new list');
 cache.dispose();
});
