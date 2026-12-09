import {afterEach, expect, it, vi} from 'vitest';
import {createAccountPreferencesSync,normalizeAccountUiPreferences, PreferenceConflict, type AccountUiPreferences, type AccountPreferencesApi} from './accountPreferences.ts';
function deferred<T>() {let resolve!:(value:T)=>void;const promise=new Promise<T>(r=>{resolve=r;});return {promise,resolve};}
const owner={id:'a',generation:1};
afterEach(()=>vi.useRealTimers());
it('does not lose a peer invalidation arriving during a preference load',async()=>{
 vi.useFakeTimers();
 const initial=deferred<{preferences:AccountUiPreferences;etag:string}>(),publish=vi.fn();
 const load=vi.fn().mockImplementationOnce(()=>initial.promise).mockResolvedValue({preferences:{workspaceLayout:'stack'},etag:'"2"'});
 const save=vi.fn(),sync=createAccountPreferencesSync({load,save},publish,vi.fn(),()=>true);
 try{
  sync.bind(owner);await sync.refresh();await sync.refresh();expect(load).toHaveBeenCalledTimes(1);
  initial.resolve({preferences:{workspaceLayout:'tabs'},etag:'"1"'});
  await vi.advanceTimersByTimeAsync(0);
  expect(load).toHaveBeenCalledTimes(2);expect(publish.mock.calls.at(-1)?.[0]).toEqual({workspaceLayout:'stack'});
  expect(save).not.toHaveBeenCalled();
 }finally{sync.dispose();}
});
it('ignores old account loads and acknowledgements after rebinding',async()=>{
 const save=vi.fn();const publish=vi.fn();
 const old=deferred<{preferences:AccountUiPreferences;etag:string}>();let calls=0;
 const next=createAccountPreferencesSync({load:()=>++calls===1?old.promise:Promise.resolve({preferences:{direction:'rtl'},etag:'"2"'}),save},publish,vi.fn(),()=>true);
 next.bind(owner);next.bind({id:'b',generation:2});await Promise.resolve();old.resolve({preferences:{folderPinned:['private-a']},etag:'"1"'});await Promise.resolve();
 expect(publish.mock.calls.at(-1)?.[0]).toEqual({direction:'rtl'});next.dispose();
});
it('drops queued writes synchronously on signout',async()=>{
 vi.useFakeTimers();const save=vi.fn();const sync=createAccountPreferencesSync({load:async()=>({preferences:{},etag:'"0"'}),save},vi.fn(),vi.fn(),()=>true);
 sync.bind(owner);await Promise.resolve();sync.update({markRead:'never'});sync.bind(null);await vi.advanceTimersByTimeAsync(1000);expect(save).not.toHaveBeenCalled();sync.dispose();
});
it('merges another device fields after a CAS conflict, keeping only local edits',async()=>{
 vi.useFakeTimers();let loads=0;const saved:AccountUiPreferences[]=[];
 const api:AccountPreferencesApi={load:async()=>({preferences:++loads===1?{direction:'ltr'}:{direction:'rtl',workspaceLayout:'stack'},etag:`"${loads}"`}),save:async(value,etag)=>{saved.push(value);if(etag==='"1"')throw new PreferenceConflict();return {preferences:value,etag:'"3"'};}};
 const publish=vi.fn();const sync=createAccountPreferencesSync(api,publish,vi.fn(),()=>true);sync.bind(owner);await Promise.resolve();sync.update({markRead:'never'});await sync.flush();await vi.advanceTimersByTimeAsync(500);expect(saved.at(-1)).toEqual({direction:'rtl',workspaceLayout:'stack',markRead:'never'});expect(publish.mock.calls.at(-1)?.[0]).toEqual(saved.at(-1));sync.dispose();
});
it('preserves an edit made while saving and ignores a late old-account acknowledgement',async()=>{
 const pending=deferred<{preferences:AccountUiPreferences;etag:string}>();const publish=vi.fn();const sync=createAccountPreferencesSync({load:async()=>({preferences:{},etag:'"0"'}),save:()=>pending.promise},publish,vi.fn(),()=>true);
 sync.bind(owner);await Promise.resolve();sync.update({direction:'ltr'});const first=sync.flush();sync.update({direction:'rtl'});pending.resolve({preferences:{direction:'ltr'},etag:'"1"'});await first;expect(publish.mock.calls.at(-1)?.[0]).toEqual({direction:'rtl'});sync.bind(null);expect(publish.mock.calls.at(-1)?.[0]).toEqual({});sync.dispose();
});
it('does not spin retry writes after a network failure',async()=>{
 vi.useFakeTimers();const save=vi.fn(async()=>{throw new Error('offline');});const sync=createAccountPreferencesSync({load:async()=>({preferences:{},etag:'"0"'}),save},vi.fn(),vi.fn(),()=>true);sync.bind(owner);await Promise.resolve();sync.update({direction:'rtl'});await vi.advanceTimersByTimeAsync(5000);expect(save).toHaveBeenCalledOnce();sync.dispose();
});
it('does not publish a saved response from a different authenticated generation', async () => {
 const pending=deferred<{preferences:AccountUiPreferences;etag:string}>();const publish=vi.fn();
 const sync=createAccountPreferencesSync({load:async()=>({preferences:{},etag:'"0"'}),save:()=>pending.promise},publish,vi.fn(),()=>true);
 sync.bind(owner);await Promise.resolve();sync.update({folderPinned:['a-private']});const write=sync.flush();
 sync.bind({id:'b',generation:2});await Promise.resolve();pending.resolve({preferences:{folderPinned:['a-private']},etag:'"1"'});await write;
 expect(publish.mock.calls.at(-1)?.[0]).toEqual({});sync.dispose();
});
it('merges different-folder icon edits across devices and preserves explicit automatic resets',async()=>{
 vi.useFakeTimers();let loads=0;const writes:AccountUiPreferences[]=[];
 const sync=createAccountPreferencesSync({load:async()=>({preferences:{folderIcons:++loads===1?{a:'star',b:'flag'}:{a:'star',b:'clock',c:'lock'}},etag:`"${loads}"`}),save:async(value,etag)=>{writes.push(value);if(etag==='"1"')throw new PreferenceConflict();return {preferences:value,etag:'"3"'};}},vi.fn(),vi.fn(),()=>true);
 sync.bind(owner);await Promise.resolve();sync.update({folderIcons:{b:'flag'}});await sync.flush();await vi.advanceTimersByTimeAsync(500);
 expect(writes.at(-1)?.folderIcons).toEqual({b:'clock',c:'lock'});sync.dispose();
});
it('merges separate tag edits after conflicts and drops old-account edits',async()=>{
 vi.useFakeTimers();let loads=0;const writes:AccountUiPreferences[]=[];const label=(name:string)=>({name,color:'#112233',icon:'tag' as const});
 const sync=createAccountPreferencesSync({load:async()=>({preferences:{tags:++loads===1?{a:label('A'),b:label('B')}:{a:label('A'),b:label('Other device'),c:label('C')}},etag:`"${loads}"`}),save:async(value,etag)=>{writes.push(value);if(etag==='"1"')throw new PreferenceConflict();return {preferences:value,etag:'"3"'};}},vi.fn(),vi.fn(),()=>true);
 sync.bind(owner);await Promise.resolve();sync.update({tags:{a:label('Edited A'),b:label('B')}});await sync.flush();await vi.advanceTimersByTimeAsync(500);
 expect(writes.at(-1)?.tags).toEqual({a:label('Edited A'),b:label('Other device'),c:label('C')});
 sync.update({tags:{a:label('Private A')}});sync.bind({id:'other',generation:2});await Promise.resolve();await vi.advanceTimersByTimeAsync(500);expect(writes).toHaveLength(2);sync.dispose();
});
it('merges folder-label assignments independently across devices',async()=>{
 vi.useFakeTimers();let loads=0;const writes:AccountUiPreferences[]=[];
 const sync=createAccountPreferencesSync({load:async()=>({preferences:{folderLabels:++loads===1?{inbox:['work'],archive:['old']}:{inbox:['work'],archive:['remote'],other:['new']}},etag:`"${loads}"`}),save:async(value,etag)=>{writes.push(value);if(etag==='"1"')throw new PreferenceConflict();return {preferences:value,etag:'"3"'};}},vi.fn(),vi.fn(),()=>true);
 sync.bind(owner);await Promise.resolve();sync.update({folderLabels:{archive:['old']}});await sync.flush();await vi.advanceTimersByTimeAsync(500);expect(writes.at(-1)?.folderLabels).toEqual({archive:['remote'],other:['new']});sync.dispose();
});
it('a change made inside the 400 ms debounce is sent with keepalive when the page goes away, and replayed by the next page if that write was dropped (t67)',async()=>{
 vi.useFakeTimers();localStorage.clear();
 const realm={id:'a',generation:1,storageAuthority:'realm-aaaaaaaaaaaaaaaa'};
 const sent:{value:AccountUiPreferences;etag:string;keepalive:boolean}[]=[];
 // The browser drops the keepalive PUT: the server keeps etag "0".
 const dropped:AccountPreferencesApi={load:async()=>({preferences:{direction:'ltr'},etag:'"0"'}),save:(value,etag,options)=>{sent.push({value,etag,keepalive:options?.keepalive===true});return new Promise(()=>undefined);}};
 const first=createAccountPreferencesSync(dropped,vi.fn(),vi.fn(),()=>true);
 first.bind(realm);await vi.advanceTimersByTimeAsync(0);
 first.update({markRead:'never'});
 window.dispatchEvent(new Event('pagehide'));
 expect(sent).toEqual([{value:{direction:'ltr',markRead:'never'},etag:'"0"',keepalive:true}]);
 await vi.advanceTimersByTimeAsync(1000);expect(sent).toHaveLength(1);
 first.dispose();
 // The next page: the server is still at "0", so the pick is sent again.
 const writes:{value:AccountUiPreferences;etag:string}[]=[];const publish=vi.fn();
 const next=createAccountPreferencesSync({load:async()=>({preferences:{direction:'ltr'},etag:'"0"'}),save:async(value,etag)=>{writes.push({value,etag});return {preferences:value,etag:'"1"'};}},publish,vi.fn(),()=>true);
 next.bind({...realm,generation:2});await vi.advanceTimersByTimeAsync(0);
 expect(writes).toEqual([{value:{direction:'ltr',markRead:'never'},etag:'"0"'}]);
 expect(publish.mock.calls.at(-1)?.[0]).toEqual({direction:'ltr',markRead:'never'});
 expect(localStorage.getItem('mw.account-prefs:v1:realm-aaaaaaaaaaaaaaaa:pending')).toBeNull();
 next.dispose();
});
it('replays the surviving edit when an older PUT advances the ETag after pagehide',async()=>{
 vi.useFakeTimers();localStorage.clear();
 const realm={id:'a',generation:1,storageAuthority:'realm-cccccccccccccccc'};
 let server:{preferences:AccountUiPreferences;etag:string}={preferences:{direction:'ltr'},etag:'"0"'};
 const predecessor=deferred<typeof server>();
 const save=vi.fn(()=>predecessor.promise);
 const first=createAccountPreferencesSync({load:async()=>server,save},vi.fn(),vi.fn(),()=>true);
 first.bind(realm);await vi.advanceTimersByTimeAsync(0);
 first.update({direction:'rtl'});const writing=first.flush();
 first.update({markRead:'never'});
 window.dispatchEvent(new Event('pagehide'));
 expect(save).toHaveBeenCalledOnce();
 const pendingKey='mw.account-prefs:v1:realm-cccccccccccccccc:pending';
 expect(JSON.parse(localStorage.getItem(pendingKey)!)).toEqual({patch:{direction:'rtl',markRead:'never'},base:'"0"'});
 server={preferences:{direction:'rtl'},etag:'"1"'};
 predecessor.resolve(server);await writing;
 expect(JSON.parse(localStorage.getItem(pendingKey)!)).toEqual({patch:{markRead:'never'},base:'"1"'});
 first.dispose();

 const replay=vi.fn(async(preferences:AccountUiPreferences)=>({preferences,etag:'"2"'}));
 const next=createAccountPreferencesSync({load:async()=>server,save:replay},vi.fn(),vi.fn(),()=>true);
 try{
  next.bind({...realm,generation:2});await vi.advanceTimersByTimeAsync(0);
  expect(replay).toHaveBeenCalledExactlyOnceWith({direction:'rtl',markRead:'never'},'"1"',undefined);
  expect(localStorage.getItem(pendingKey)).toBeNull();
 }finally{next.dispose();}
});
it('a left-over write is not replayed once the server has moved on (t67)',async()=>{
 vi.useFakeTimers();localStorage.clear();
 localStorage.setItem('mw.account-prefs:v1:realm-bbbbbbbbbbbbbbbb:pending',JSON.stringify({patch:{markRead:'never'},base:'"0"'}));
 const save=vi.fn();
 const sync=createAccountPreferencesSync({load:async()=>({preferences:{markRead:'on-open'},etag:'"5"'}),save},vi.fn(),vi.fn(),()=>true);
 sync.bind({id:'b',generation:1,storageAuthority:'realm-bbbbbbbbbbbbbbbb'});await vi.advanceTimersByTimeAsync(1000);
 expect(save).not.toHaveBeenCalled();
 expect(localStorage.getItem('mw.account-prefs:v1:realm-bbbbbbbbbbbbbbbb:pending')).toBeNull();
 sync.dispose();
});

it('keeps hide-empty overrides boolean and distinguishes false from inheritance',()=>{
 const raw={folderProps:{hide:{hideWhenEmpty:true},show:{hideWhenEmpty:false},inherit:{notes:'Keep note'},invalid:{hideWhenEmpty:'false',compactBadge:false}}} as unknown as AccountUiPreferences;
 const normalized=normalizeAccountUiPreferences(raw);
 expect(normalized.folderProps).toEqual({hide:{hideWhenEmpty:true},show:{hideWhenEmpty:false},inherit:{notes:'Keep note'},invalid:{compactBadge:false}});
 expect(raw.folderProps?.invalid?.hideWhenEmpty).toBe('false');
});
it('round-trips per-folder hide-empty choices through account preference synchronization',async()=>{
 vi.useFakeTimers();const publish=vi.fn(),save=vi.fn(async(preferences:AccountUiPreferences)=>({preferences,etag:'"1"'}));
 const sync=createAccountPreferencesSync({load:async()=>({preferences:{folderProps:{inbox:{hideWhenEmpty:false}}},etag:'"0"'}),save},publish,vi.fn(),()=>true);
 sync.bind(owner);await vi.advanceTimersByTimeAsync(0);
 expect(publish.mock.calls.at(-1)?.[0].folderProps.inbox.hideWhenEmpty).toBe(false);
 sync.update({folderProps:{inbox:{hideWhenEmpty:false},empty:{hideWhenEmpty:true}}});
 await vi.advanceTimersByTimeAsync(500);
 expect(save).toHaveBeenCalledWith({folderProps:{inbox:{hideWhenEmpty:false},empty:{hideWhenEmpty:true}}},'"0"',undefined);
 expect(publish.mock.calls.at(-1)?.[0].folderProps.empty.hideWhenEmpty).toBe(true);
 sync.dispose();
});

// t120: the last synced document is displayed until this visit's request answers.
it('displays a kept document while the request is pending, without basing a save on it',async()=>{
 vi.useFakeTimers();
 const pending=deferred<{preferences:AccountUiPreferences;etag:string}>(),publish=vi.fn(),report=vi.fn(),shown=vi.fn();
 const save=vi.fn(async(preferences:AccountUiPreferences)=>({preferences,etag:'"2"'}));
 const sync=createAccountPreferencesSync({load:()=>pending.promise,save},publish,report,()=>true,undefined,shown);
 sync.bind(owner);
 expect(shown.mock.calls.at(-1)?.[0]).toBe(false);
 expect(sync.showKept(owner,{folderPinned:['kept'],folderCollapsed:['c'],folderSidebarWidth:300})).toBe(true);
 expect(publish.mock.calls.at(-1)?.[0]).toEqual({folderPinned:['kept'],folderCollapsed:['c'],folderSidebarWidth:300});
 expect(report.mock.calls.at(-1)?.[0]).toBe('loading');
 expect(shown.mock.calls.at(-1)?.[0]).toBe(true);
 // An edit before the answer is displayed over the kept copy and waits for the etag.
 sync.update({folderCollapsed:['c','d']});
 expect(publish.mock.calls.at(-1)?.[0]).toEqual({folderPinned:['kept'],folderCollapsed:['c','d'],folderSidebarWidth:300});
 await vi.advanceTimersByTimeAsync(1000);
 expect(save).not.toHaveBeenCalled();
 pending.resolve({preferences:{folderPinned:['server'],direction:'rtl'},etag:'"1"'});
 await vi.advanceTimersByTimeAsync(500);
 // The save is the server document plus the edit: no kept-only field is written back.
 expect(save).toHaveBeenCalledWith({folderPinned:['server'],direction:'rtl',folderCollapsed:['c','d']},'"1"',undefined);
 expect(publish.mock.calls.at(-1)?.[0]).toEqual({folderPinned:['server'],direction:'rtl',folderCollapsed:['c','d']});
 sync.dispose();
});
it('rebases icon edits made over a kept document onto the answer',async()=>{
 vi.useFakeTimers();
 const pending=deferred<{preferences:AccountUiPreferences;etag:string}>(),publish=vi.fn();
 const save=vi.fn(async(preferences:AccountUiPreferences)=>({preferences,etag:'"2"'}));
 const sync=createAccountPreferencesSync({load:()=>pending.promise,save},publish,vi.fn(),()=>true);
 sync.bind(owner);sync.showKept(owner,{folderIcons:{a:'star'}});
 sync.update({folderIcons:{a:'star',b:'flag'}});
 expect(publish.mock.calls.at(-1)?.[0]).toEqual({folderIcons:{a:'star',b:'flag'}});
 pending.resolve({preferences:{folderIcons:{a:'clock',c:'lock'}},etag:'"1"'});
 await vi.advanceTimersByTimeAsync(500);
 expect(save).toHaveBeenCalledWith({folderIcons:{a:'clock',b:'flag',c:'lock'}},'"1"',undefined);
 sync.dispose();
});
it('refuses a kept document for another owner, after the answer, or of the wrong shape',async()=>{
 const pending=deferred<{preferences:AccountUiPreferences;etag:string}>(),publish=vi.fn(),shown=vi.fn();
 const bound={id:'a',generation:1,storageAuthority:'authority-aaaaaaaa'};
 const sync=createAccountPreferencesSync({load:()=>pending.promise,save:vi.fn()},publish,vi.fn(),()=>true,undefined,shown);
 sync.bind(bound);
 const doc:AccountUiPreferences={folderPinned:['private']};
 expect(sync.showKept({...bound,id:'b'},doc)).toBe(false);
 expect(sync.showKept({...bound,generation:2},doc)).toBe(false);
 expect(sync.showKept({...bound,storageAuthority:'authority-bbbbbbbb'},doc)).toBe(false);
 expect(sync.showKept({id:'a',generation:1},doc)).toBe(false);
 expect(sync.showKept(bound,['x'] as unknown as AccountUiPreferences)).toBe(false);
 expect(sync.showKept(bound,null as unknown as AccountUiPreferences)).toBe(false);
 expect(publish.mock.calls.every(call=>JSON.stringify(call[0])==='{}')).toBe(true);
 expect(shown.mock.calls.every(call=>call[0]===false)).toBe(true);
 pending.resolve({preferences:{direction:'rtl'},etag:'"1"'});await Promise.resolve();await Promise.resolve();
 expect(shown.mock.calls.at(-1)?.[0]).toBe(true);
 expect(sync.showKept(bound,doc)).toBe(false);
 expect(publish.mock.calls.at(-1)?.[0]).toEqual({direction:'rtl'});
 sync.dispose();
});
it('drops a kept document and its shown mark when the account changes',async()=>{
 const publish=vi.fn(),shown=vi.fn(),report=vi.fn();
 const sync=createAccountPreferencesSync({load:()=>new Promise(()=>undefined),save:vi.fn()},publish,report,()=>true,undefined,shown);
 sync.bind(owner);sync.showKept(owner,{folderPinned:['a-private']});
 sync.bind({id:'b',generation:2});
 expect(publish.mock.calls.at(-1)?.[0]).toEqual({});
 expect(shown.mock.calls.at(-1)?.[0]).toBe(false);
 expect(report.mock.calls.at(-1)?.[0]).toBe('loading');
 sync.bind(null);
 expect(shown.mock.calls.at(-1)?.[0]).toBe(false);
 sync.dispose();
});
it('does not let the caller change a kept document after handing it over',()=>{
 const publish=vi.fn(),doc:AccountUiPreferences={folderPinned:['one']};
 const sync=createAccountPreferencesSync({load:()=>new Promise(()=>undefined),save:vi.fn()},publish,vi.fn(),()=>true);
 sync.bind(owner);sync.showKept(owner,doc);doc.folderPinned!.push('two');
 sync.update({direction:'rtl'});
 expect(publish.mock.calls.at(-1)?.[0]).toEqual({folderPinned:['one'],direction:'rtl'});
 sync.dispose();
});
it('revalidates the held document with its etag and keeps it on a 304 (t135)',async()=>{
 const load=vi.fn<AccountPreferencesApi['load']>()
  .mockResolvedValueOnce({preferences:{direction:'rtl'},etag:'"7"'})
  .mockResolvedValueOnce('unchanged')
  .mockResolvedValueOnce({preferences:{direction:'ltr'},etag:'"8"'});
 const publish=vi.fn(),report=vi.fn(),save=vi.fn(async(value:AccountUiPreferences,etag:string)=>({preferences:value,etag:etag==='"8"'?'"9"':'"x"'}));
 const sync=createAccountPreferencesSync({load,save},publish,report,()=>true);
 try{
  sync.bind(owner);await vi.waitFor(()=>expect(report).toHaveBeenLastCalledWith('synced'));
  expect(load).toHaveBeenNthCalledWith(1,undefined);
  await sync.refresh();
  expect(load).toHaveBeenNthCalledWith(2,'"7"');
  expect(publish.mock.calls.at(-1)?.[0]).toEqual({direction:'rtl'});
  expect(report).toHaveBeenLastCalledWith('synced');
  await sync.refresh();
  expect(load).toHaveBeenNthCalledWith(3,'"7"');
  expect(publish.mock.calls.at(-1)?.[0]).toEqual({direction:'ltr'});
  // The etag of the 200 answer is the one the next save names.
  sync.update({markRead:'never'});await sync.flush();
  expect(save).toHaveBeenCalledWith({direction:'ltr',markRead:'never'},'"8"',undefined);
 }finally{sync.dispose();}
});
it('loads without a validator after a conflict dropped the etag (t135)',async()=>{
 let loads=0;
 const load=vi.fn<AccountPreferencesApi['load']>(async()=>({preferences:{direction:'ltr'},etag:`"${++loads}"`}));
 const sync=createAccountPreferencesSync({load,save:async()=>{throw new PreferenceConflict();}},vi.fn(),vi.fn(),()=>true);
 try{
  sync.bind(owner);await vi.waitFor(()=>expect(load).toHaveBeenCalledTimes(1));await Promise.resolve();
  sync.update({markRead:'never'});await sync.flush();
  expect(load).toHaveBeenNthCalledWith(2,undefined);
 }finally{sync.dispose();}
});
