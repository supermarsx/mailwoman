import {afterEach,describe,expect,it,vi} from 'vitest';
import {createMailReadCache} from './mailReadCache.ts';
import {DEFAULT_MAIL_CACHE_POLICY} from './mailCachePolicy.ts';
import type {PreferenceAccount} from '../api/accountPreferenceLifecycle.ts';
function setup(){let owner:PreferenceAccount|null={id:'a',generation:1,storageAuthority:'authority-a'};let policy={...DEFAULT_MAIL_CACHE_POLICY,prefetchEnabled:true,dwellMs:10,maxBytes:1000};let time=0;const cache=createMailReadCache<string>({policy:()=>policy,currentOwner:()=>owner,now:()=>time,canPrefetch:()=>true});return {cache,owner:()=>owner!,switch:()=>{owner={id:'a',generation:2,storageAuthority:'authority-b'};cache.syncPolicy();},policy:(patch:Partial<typeof policy>)=>{policy={...policy,...patch};cache.syncPolicy();},time:(n:number)=>{time=n;}};}
afterEach(()=>vi.useRealTimers());
describe('bounded session mail cache',()=>{
 it.each(['hover','focus'] as const)('promotes a queued idle message on %s and keeps one read across hint cancellation',async trigger=>{
  vi.useFakeTimers();
  const s=setup(),loader=vi.fn(async()=> 'body');
  s.policy({maxQueued:1});
  const dropIdle=s.cache.prefetch(s.owner(),'a','message',loader,{trigger:'idle'});
  const leave=s.cache.prefetch(s.owner(),'a','message',loader,{trigger});
  expect(s.cache.stats().queued).toBe(1);
  dropIdle();
  await vi.advanceTimersByTimeAsync(9);
  expect(loader).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(loader).toHaveBeenCalledTimes(1);
  leave();
  expect(s.cache.peek(s.owner(),'a','message')?.value).toBe('body');
 });
 it('prioritizes the focused message once capacity frees and aborts only when all hints leave',async()=>{
  vi.useFakeTimers();
  const s=setup();
  let release!:()=>void;
  s.cache.prefetch(s.owner(),'busy','message',()=>new Promise(resolve=>{release=()=>resolve('busy');}),{trigger:'hover'});
  await vi.advanceTimersByTimeAsync(10);
  const earlier=vi.fn(async()=> 'earlier');
  const loader=vi.fn((_signal:AbortSignal)=>new Promise<string>(()=>undefined));
  s.cache.prefetch(s.owner(),'earlier','message',earlier,{trigger:'idle'});
  const dropIdle=s.cache.prefetch(s.owner(),'a','message',loader,{trigger:'idle'});
  const blur=s.cache.prefetch(s.owner(),'a','message',loader,{trigger:'focus'});
  await vi.advanceTimersByTimeAsync(1500);
  expect(loader).not.toHaveBeenCalled();
  release();
  await vi.advanceTimersByTimeAsync(0);
  expect(loader).toHaveBeenCalledTimes(1);
  expect(earlier).not.toHaveBeenCalled();
  const signal=loader.mock.calls[0]![0];
  blur();
  expect(signal.aborted).toBe(false);
  dropIdle();
  expect(signal.aborted).toBe(true);
  expect(earlier).toHaveBeenCalledTimes(1);
 });
 it('keeps the original idle deadline after a brief hover leaves',async()=>{
  vi.useFakeTimers();
  const s=setup(),loader=vi.fn(async()=> 'body');
  s.cache.prefetch(s.owner(),'a','message',loader,{trigger:'idle'});
  await vi.advanceTimersByTimeAsync(100);
  const leave=s.cache.prefetch(s.owner(),'a','message',loader,{trigger:'hover'});
  await vi.advanceTimersByTimeAsync(5);
  leave();
  await vi.advanceTimersByTimeAsync(1394);
  expect(loader).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(loader).toHaveBeenCalledTimes(1);
 });
 it('expires by insertion time even after LRU reordering without scanning on each warm hint',()=>{
  let clock=0;
  const now=vi.fn(()=>clock);
  const owner=setup().owner();
  const cache=createMailReadCache<string>({policy:()=>DEFAULT_MAIL_CACHE_POLICY,currentOwner:()=>owner,now});
  cache.remember(owner,'old','message','old');
  clock=2000;
  for(let i=0;i<30;i++)cache.remember(owner,String(i),'message','body');
  now.mockClear();
  cache.prefetch(owner,'old','message',async()=> 'body',{trigger:'idle'});
  expect(now.mock.calls.length).toBeLessThan(5);
  clock=300000;
  expect(cache.peek(owner,'old','message')?.value).toBe('old');
  clock++;
  expect(cache.peek(owner,'0','message')?.value).toBe('body');
  expect(cache.stats().entries).toBe(30);
  expect(cache.peek(owner,'old','message')).toBeUndefined();
 });
 it('gives body preloading room when idle folder warming fills the queue',async()=>{
  vi.useFakeTimers();const s=setup();s.policy({maxQueued:1,idleDelayMs:10});
  const folder=vi.fn(async()=> 'folder'),body=vi.fn(async()=> 'body');
  s.cache.prefetch(s.owner(),'folder','mailbox',folder,{trigger:'idle'});
  s.cache.prefetch(s.owner(),'message','message',body,{trigger:'idle'});
  await vi.advanceTimersByTimeAsync(10);
  expect(folder).not.toHaveBeenCalled();expect(body).toHaveBeenCalledOnce();
  expect(s.cache.peek(s.owner(),'message','message')?.value).toBe('body');
 });
 it('keeps speculative work behind a foreground read after mutation eviction',async()=>{
  vi.useFakeTimers();const s=setup();let done!:(value:string)=>void;
  const read=s.cache.load(s.owner(),'reading','message',()=>new Promise(resolve=>{done=resolve;}));
  await Promise.resolve();s.cache.invalidate(undefined,{abort:false});
  const background=vi.fn(async()=> 'prefetched');s.cache.prefetch(s.owner(),'next','mailbox',background,{trigger:'hover'});
  await vi.advanceTimersByTimeAsync(20);expect(background).not.toHaveBeenCalled();
  done('current');await expect(read).resolves.toBe('current');await vi.advanceTimersByTimeAsync(0);
  expect(background).toHaveBeenCalledTimes(1);
 });

 it('mutation eviction lets a foreground waiter finish but prevents stale cache publication',async()=>{const s=setup();let done!:(v:string)=>void;const read=s.cache.load(s.owner(),'a','mailbox',()=>new Promise(resolve=>{done=resolve;}));await Promise.resolve();s.cache.invalidate(undefined,{abort:false});done('old');await expect(read).resolves.toBe('old');expect(s.cache.stats().entries).toBe(0);});
 it('remember keeps no value whose request predates an invalidation',()=>{const s=setup();const before=s.cache.generation();s.cache.invalidate(undefined,{abort:false});s.cache.remember(s.owner(),'a','mailbox','old',before);expect(s.cache.stats().entries).toBe(0);const now=s.cache.generation();s.cache.remember(s.owner(),'a','mailbox','new',now);expect(s.cache.peek(s.owner(),'a','mailbox')?.value).toBe('new');});

 it('serves immutable fresh snapshots, expires TTL and evicts least recently used entries',async()=>{const s=setup();s.policy({maxEntries:2});await s.cache.load(s.owner(),'a','mailbox',async()=> 'A');await s.cache.load(s.owner(),'b','mailbox',async()=> 'B');expect(s.cache.peek(s.owner(),'a','mailbox')?.value).toBe('A');await s.cache.load(s.owner(),'c','mailbox',async()=> 'C');expect(s.cache.peek(s.owner(),'b','mailbox')).toBeUndefined();s.time(31000);expect(s.cache.peek(s.owner(),'a','mailbox')?.fresh).toBe(false);s.time(301000);expect(s.cache.peek(s.owner(),'a','mailbox')).toBeUndefined();});
 it('enforces bytes and refuses oversized entries without evicting useful data',async()=>{const s=setup();s.policy({maxBytes:12});await s.cache.load(s.owner(),'a','mailbox',async()=> 'small');await s.cache.load(s.owner(),'large','mailbox',async()=> 'x'.repeat(50));expect(s.cache.stats().bytes).toBe(7);expect(s.cache.peek(s.owner(),'large','mailbox')).toBeUndefined();});
 it('does not publish stale authority results even when transport ignores abort',async()=>{const s=setup();let done!:(v:string)=>void;const read=s.cache.load(s.owner(),'a','mailbox',()=>new Promise(resolve=>{done=resolve;}));await Promise.resolve();s.switch();done('secret');await expect(read).rejects.toMatchObject({name:'AbortError'});expect(s.cache.stats().entries).toBe(0);});
 it('invalidation cancels late pre-mutation reads',async()=>{const s=setup();let done!:(v:string)=>void;const read=s.cache.load(s.owner(),'a','mailbox',()=>new Promise(resolve=>{done=resolve;}));await Promise.resolve();s.cache.invalidate(key=>key==='a');done('old');await expect(read).rejects.toMatchObject({name:'AbortError'});expect(s.cache.peek(s.owner(),'a','mailbox')).toBeUndefined();});
 it('deduplicates consumers and aborts underlying transport only after the last waiter leaves',async()=>{const s=setup(),a=new AbortController(),b=new AbortController();let signal!:AbortSignal;const loader=vi.fn((value:AbortSignal)=>{signal=value;return new Promise<string>(()=>undefined);});const one=s.cache.load(s.owner(),'a','mailbox',loader,{signal:a.signal});const two=s.cache.load(s.owner(),'a','mailbox',loader,{signal:b.signal});await Promise.resolve();expect(loader).toHaveBeenCalledTimes(1);a.abort();await expect(one).rejects.toMatchObject({name:'AbortError'});expect(signal.aborted).toBe(false);b.abort();await expect(two).rejects.toMatchObject({name:'AbortError'});expect(signal.aborted).toBe(true);});
 it('promotes matching prefetch, cancels unrelated work, and ignores obsolete hover cancellation',async()=>{vi.useFakeTimers();const s=setup();let done!:(v:string)=>void;const loader=vi.fn(()=>new Promise<string>(resolve=>{done=resolve;}));const stop=s.cache.prefetch(s.owner(),'a','mailbox',loader,{trigger:'hover'});await vi.advanceTimersByTimeAsync(10);const other=vi.fn(async()=> 'other');s.cache.prefetch(s.owner(),'b','mailbox',other,{trigger:'hover'});const read=s.cache.load(s.owner(),'a','mailbox',loader);stop();done('fresh');await expect(read).resolves.toBe('fresh');await vi.advanceTimersByTimeAsync(20);expect(loader).toHaveBeenCalledTimes(1);expect(other).not.toHaveBeenCalled();});
 it('honors exclusions, body disable, trigger policy, queue caps and immediate disable',async()=>{vi.useFakeTimers();const s=setup(),loader=vi.fn(async()=> 'value');s.policy({maxQueued:1,idleEnabled:false,preloadMessages:false});s.cache.prefetch(s.owner(),'trash','mailbox',loader,{trigger:'hover',folderRole:'trash'});s.cache.prefetch(s.owner(),'body','message',loader,{trigger:'hover'});s.cache.prefetch(s.owner(),'idle','mailbox',loader,{trigger:'idle'});expect(s.cache.stats().queued).toBe(0);s.cache.prefetch(s.owner(),'a','mailbox',loader,{trigger:'focus'});s.cache.prefetch(s.owner(),'b','mailbox',loader,{trigger:'focus'});expect(s.cache.stats().queued).toBe(1);s.policy({prefetchEnabled:false});await vi.advanceTimersByTimeAsync(30);expect(loader).not.toHaveBeenCalled();expect(s.cache.stats().queued).toBe(0);});
 it('limits concurrent background reads and starts queued work only when capacity frees',async()=>{vi.useFakeTimers();const s=setup();let done!:(v:string)=>void;const first=vi.fn(()=>new Promise<string>(resolve=>{done=resolve;})),second=vi.fn(async()=> 'two');s.cache.prefetch(s.owner(),'a','mailbox',first,{trigger:'hover'});s.cache.prefetch(s.owner(),'b','mailbox',second,{trigger:'hover'});await vi.advanceTimersByTimeAsync(10);expect(first).toHaveBeenCalledTimes(1);expect(second).not.toHaveBeenCalled();done('one');await vi.advanceTimersByTimeAsync(0);expect(second).toHaveBeenCalledTimes(1);});
});
