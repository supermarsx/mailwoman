import {beforeEach,afterEach,expect,it,vi} from 'vitest';
import {createRoot,createSignal} from 'solid-js';
import {waitFor} from '@solidjs/testing-library';
import {activateAccountPreferences,suspendAccountPreferences,preferenceAccount} from '../../api/accountPreferenceLifecycle.ts';
import {registerLiveReplyDraft} from './liveReplyDrafts.ts';
import {draftEditorState,localAccountDraft,type AccountDraftDocument} from '../../api/accountDrafts.ts';
import {createReplyDraftGroups,createReplyDraftIndex,discardReplyDraft} from './replyDrafts.ts';
import type {MailboxChange,StateChange} from '../../contracts/push.ts';
import {clearDrafts,deleteDraft,saveDraft,listDrafts,type StoredDraft} from './drafts-store.ts';
const authority='test-storage-authority-a';
const draft=(id:string,over:Partial<StoredDraft>={}):StoredDraft=>({id,accountId:'a',storageAuthority:authority,to:'person@example.org',subject:'Reply',bodyHtml:'<p>Reply text</p>',bodyText:'Reply text',savedAt:1,source:{emailId:'message',keyword:'$answered'},...over});
const remote=(id:string,over:Partial<AccountDraftDocument>={}):AccountDraftDocument=>({id,accountId:'a',storageAuthority:authority,revision:'r1',emailId:'server-draft',savedAt:2,status:'saved',cleanupPending:false,summary:{source:{emailId:'message',keyword:'$answered'}},...over});
vi.mock('../../api/websocketActions.ts',async original=>({...await original<typeof import('../../api/websocketActions.ts')>(),websocketAction:vi.fn(async()=>undefined)}));
const events=vi.hoisted(()=>({state:new Set<(event:StateChange)=>void>(),mailbox:new Set<(event:MailboxChange)=>void>()}));
vi.mock('../../realtime/context.ts',async original=>({...await original<typeof import('../../realtime/context.ts')>(),useRealtime:()=>({
 onStateChange:(callback:(event:StateChange)=>void)=>{events.state.add(callback);return()=>events.state.delete(callback);},
 onMailboxChange:(callback:(event:MailboxChange)=>void)=>{events.mailbox.add(callback);return()=>events.mailbox.delete(callback);},
})}));
let dispose:()=>void;
beforeEach(()=>{clearDrafts();localStorage.clear();activateAccountPreferences('a',authority);vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify({accountId:'a',storageAuthority:authority,supported:true,items:[]}))));});
afterEach(()=>{dispose?.();suspendAccountPreferences();vi.unstubAllGlobals();vi.restoreAllMocks();vi.useRealTimers();});
function index(){return createRoot(stop=>{dispose=stop;const [account,setAccount]=createSignal<string|null>('a');return {value:createReplyDraftIndex(account),setAccount};});}
function groups(){return createRoot(stop=>{dispose=stop;const account=()=> 'a';return {value:createReplyDraftGroups(account),first:createReplyDraftIndex(account)};});}
const list=(items:AccountDraftDocument[])=>Response.json({accountId:'a',storageAuthority:authority,supported:true,items});
it('updates pending state on save/delete without falsely treating a draft or forward as answered',async()=>{
 const state=index();saveDraft(draft('reply'));expect(state.value().get('message')?.id).toBe('reply');
 saveDraft(draft('forward',{source:{emailId:'other',keyword:'$forwarded'}}));const legacy=draft('legacy');delete legacy.source;saveDraft(legacy);
 expect([...state.value().keys()]).toEqual(['message']);deleteDraft('reply','a',authority);expect(state.value().size).toBe(0);
 await waitFor(()=>expect(vi.mocked(fetch)).toHaveBeenCalledTimes(1));clearDrafts();expect(state.value().size).toBe(0);
});
it('persists exact source metadata through local and restored account draft state',()=>{
 const saved=draft('reply');saveDraft(saved);expect(listDrafts('a',authority)[0]?.source).toEqual(saved.source);
 const restored=localAccountDraft(remote('reply',{state:draftEditorState(saved)}));expect(restored.source).toEqual(saved.source);
 saveDraft(draft('invalid',{source:{emailId:'',keyword:'$answered'}}));expect(listDrafts('a',authority)).toHaveLength(1);
});
it('prefers a live reply without persistence and falls back to its saved copy when closed',()=>{
 const state=index(),release=registerLiveReplyDraft(preferenceAccount()!,'live',{emailId:'message',keyword:'$answered'});
 try{expect(state.value().get('message')?.id).toBe('live');expect(listDrafts('a',authority)).toEqual([]);saveDraft(draft('saved',{savedAt:Date.now()+1000}));expect(state.value().get('message')?.id).toBe('live');}
 finally{release();}
 expect(state.value().get('message')?.id).toBe('saved');
 const old=registerLiveReplyDraft(preferenceAccount()!,'previous',{emailId:'other',keyword:'$answered'});
 activateAccountPreferences('a','replacement-storage-authority');expect(state.value().size).toBe(0);old();
});
it('includes remote-only own-account replies and prefers the current local source for the same draft',async()=>{
 vi.stubGlobal('fetch',vi.fn(async()=>list([remote('remote'),remote('foreign',{storageAuthority:'other-storage-authority'}),remote('legacy',{summary:{}}),remote('no-copy',{emailId:null})])));
 const state=index();await waitFor(()=>expect(state.value().get('message')?.id).toBe('remote'));
 saveDraft(draft('remote',{source:{emailId:'new-message',keyword:'$answered'}}));expect(state.value().has('message')).toBe(false);expect(state.value().get('new-message')?.id).toBe('remote');
});
it('drops late remote metadata after account authority changes or a local deletion',async()=>{
 let release!:(response:Response)=>void;vi.stubGlobal('fetch',vi.fn(()=>new Promise<Response>(resolve=>{release=resolve;})));
 const state=index();await waitFor(()=>expect(fetch).toHaveBeenCalledOnce());deleteDraft('late','a',authority);
 release(new Response(JSON.stringify({accountId:'a',storageAuthority:authority,supported:true,items:[remote('late')]})));await new Promise(resolve=>setTimeout(resolve,0));expect(state.value().size).toBe(0);
 saveDraft(draft('local'));expect(state.value().size).toBe(1);activateAccountPreferences('a','replacement-storage-authority');expect(state.value().size).toBe(0);
 state.setAccount('b');expect(state.value().size).toBe(0);
});

it('groups distinct reply copies, deduplicates saved/live IDs and keeps live-only labels private',async()=>{
 vi.stubGlobal('fetch',vi.fn(async()=>list([
  remote('remote',{savedAt:5,summary:{subject:'Remote copy',source:{emailId:'message',keyword:'$answered'}}}),
  remote('same',{savedAt:1,summary:{subject:'Earlier subject',source:{emailId:'message',keyword:'$answered'}}}),
 ])));
 saveDraft(draft('same',{savedAt:2,subject:'Saved subject'}));
 saveDraft(draft('local',{savedAt:6_000,subject:'Local copy'}));
 const state=groups();
 await waitFor(()=>expect(state.value().get('message')?.map(item=>item.id)).toEqual(['local','remote','same']));
 const release=registerLiveReplyDraft(preferenceAccount()!,'same',{emailId:'message',keyword:'$answered'});
 const releasePrivate=registerLiveReplyDraft(preferenceAccount()!,'private',{emailId:'message',keyword:'$answered'});
 try{
  const replies=state.value().get('message')!;
  expect(new Set(replies.slice(0,2).map(item=>item.id))).toEqual(new Set(['same','private']));
  expect(replies.slice(2).map(item=>item.id)).toEqual(['local','remote']);
  expect(replies.find(item=>item.id==='same')?.subject).toBe('Saved subject');
  expect(replies.find(item=>item.id==='private')).not.toHaveProperty('subject');
  expect(state.first().get('message')).toEqual(replies[0]);
  expect(fetch).toHaveBeenCalledOnce();
 }finally{release();releasePrivate();}
});

it('keeps recovery data but removes reply links for a missing backing message or tombstone',async()=>{
 vi.stubGlobal('fetch',vi.fn(async()=>list([
  remote('moved',{backingDraftPresent:false}),remote('remote-only-moved',{backingDraftPresent:false}),
  remote('newer',{backingDraftPresent:false}),remote('ready'),
 ])));
 saveDraft(draft('moved',{serverRevision:'r1'}));
 saveDraft(draft('tombstoned',{serverRevision:'r1'}));
 saveDraft(draft('newer',{serverRevision:'r2'}));
 saveDraft(draft('recoverable',{serverRevision:'r1',serverStatus:'uncertain'}));
 saveDraft(draft('unconfirmed',{serverStatus:'uncertain'}));
 saveDraft(draft('local'));
 const state=groups();
 await waitFor(()=>expect(state.value().get('message')?.map(item=>item.id)).toEqual(['ready','local']));
 expect(listDrafts('a',authority).map(item=>item.id)).toContain('moved');
 expect(listDrafts('a',authority).map(item=>item.id)).toContain('tombstoned');
 const release=registerLiveReplyDraft(preferenceAccount()!,'moved',{emailId:'message',keyword:'$answered'});
 try{expect(state.first().get('message')?.id).toBe('ready');}finally{release();}
});
it('discards an unconfirmed reply with the exact save operation',async()=>{
 saveDraft(draft('unconfirmed',{serverStatus:'uncertain',serverOperationId:'operation-a'}));
 const request=vi.fn(async(_input:unknown,init?:RequestInit)=>init?.method==='DELETE'
  ?Response.json({accountId:'a',storageAuthority:authority,deleted:true})
  :Response.json(remote('unconfirmed',{status:'uncertain',revision:null,emailId:null,operationId:'operation-a'})));
 vi.stubGlobal('fetch',request);
 await discardReplyDraft(preferenceAccount()!,{id:'unconfirmed',emailId:'message',savedAt:1,serverStatus:'uncertain',serverOperationId:'operation-a'});
 expect(request.mock.calls[0]?.[0]).toContain('/unconfirmed?reconcile=false');
 expect(JSON.parse(String(request.mock.calls[1]?.[1]?.body))).toEqual({expectedRevision:null,expectedOperationId:'operation-a'});
 expect(listDrafts('a',authority)).toEqual([]);
});

it('uses the confirmed account revision for a saved reply even with an older recovery mirror',async()=>{
 saveDraft(draft('stale',{serverRevision:'r1',serverStatus:'saved'}));
 const latest=remote('stale',{revision:'r2',summary:{subject:'Updated remotely',source:{emailId:'message',keyword:'$answered'}}});
 const request=vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
  if(init?.method==='DELETE')return Response.json({accountId:'a',storageAuthority:authority,deleted:true});
  return String(input).endsWith('/stale')?Response.json(latest):list([latest]);
 });
 vi.stubGlobal('fetch',request);
 const state=groups();
 await waitFor(()=>expect(state.first().get('message')).toMatchObject({serverRevision:'r2',subject:'Updated remotely'}));
 await discardReplyDraft(preferenceAccount()!,state.first().get('message')!);
 expect(JSON.parse(String(request.mock.calls.find(call=>call[1]?.method==='DELETE')?.[1]?.body))).toEqual({expectedRevision:'r2'});
 expect(state.first().size).toBe(0);
});

it('shares a fresh, account-scoped realtime refresh across reply controls while keeping state on transient errors',async()=>{
 vi.useFakeTimers();
 vi.spyOn(document,'hidden','get').mockReturnValue(false);
 const fetcher=vi.fn<()=>Promise<Response>>().mockImplementationOnce(async()=>list([remote('remote')]))
  .mockImplementationOnce(async()=>new Response(null,{status:503}))
  .mockImplementation(async()=>list([]));
 vi.stubGlobal('fetch',fetcher);
 const state=groups();await vi.advanceTimersByTimeAsync(1);
 expect(state.first().get('message')?.id).toBe('remote');expect(fetcher).toHaveBeenCalledOnce();
 function changed(accountId:string):void {for(const handler of events.state)handler({'@type':'StateChange',changed:{[accountId]:{Email:'e1'}}});}
 function mailboxChanged(storageAuthority:string):void {for(const handler of events.mailbox)handler({'@type':'MailboxChange',link:null,storageAuthority,changed:{AccountDraft:'d1'}});}
 changed('another');mailboxChanged('another-authority');
 await vi.advanceTimersByTimeAsync(500);expect(fetcher).toHaveBeenCalledOnce();
 changed('a');changed('a');window.dispatchEvent(new Event('focus'));
 await vi.advanceTimersByTimeAsync(1500);
 expect(fetcher).toHaveBeenCalledTimes(2);
 expect(state.first().get('message')?.id).toBe('remote');
 await vi.advanceTimersByTimeAsync(30_001);
 mailboxChanged(authority);
 await vi.advanceTimersByTimeAsync(250);
 expect(fetcher).toHaveBeenCalledTimes(3);
 expect(state.value().size).toBe(0);expect(state.first().size).toBe(0);
});

it('discards a local reply without a network request',async()=>{
 saveDraft(draft('local'));await discardReplyDraft(preferenceAccount()!,{id:'local',emailId:'message',savedAt:1});
 expect(listDrafts('a',authority)).toEqual([]);expect(fetch).not.toHaveBeenCalled();
});
it('delegates a live reply to its composer and reports when it could not discard',async()=>{
 const discard=vi.fn<()=>Promise<boolean>>().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
 const release=registerLiveReplyDraft(preferenceAccount()!,'live',{emailId:'message',keyword:'$answered'},discard);
 const remove=()=>discardReplyDraft(preferenceAccount()!,{id:'live',emailId:'message',savedAt:1});
 try{
  await expect(remove()).rejects.toThrow('draftDiscardPending');
  await expect(remove()).resolves.toBeUndefined();
  expect(discard).toHaveBeenCalledTimes(2);
  expect(fetch).not.toHaveBeenCalled();
 }finally{release();}
});
it('uses the captured remote revision and refuses a newer copy',async()=>{
 const request=vi.fn(async(_input:unknown,init?:RequestInit)=>new Response(JSON.stringify(init?.method==='DELETE'?{accountId:'a',storageAuthority:authority,deleted:true}:remote('remote'))));vi.stubGlobal('fetch',request);
 await discardReplyDraft(preferenceAccount()!,{id:'remote',emailId:'message',savedAt:1,serverRevision:'r1',serverStatus:'saved'});
 expect(JSON.parse(String(request.mock.calls.find(call=>call[1]?.method==='DELETE')?.[1]?.body))).toEqual({expectedRevision:'r1'});
 request.mockClear();await expect(discardReplyDraft(preferenceAccount()!,{id:'remote',emailId:'message',savedAt:1,serverRevision:'old'})).rejects.toThrow('draftConflict');
 expect(request.mock.calls.some(call=>call[1]?.method==='DELETE')).toBe(false);
});
it('can discard a confirmed reply after a failed attempt to replace it',async()=>{
 const request=vi.fn(async(_input:unknown,init?:RequestInit)=>init?.method==='DELETE'
  ?Response.json({accountId:'a',storageAuthority:authority,deleted:true})
  :Response.json(remote('remote',{status:'refused'})));
 vi.stubGlobal('fetch',request);
 await discardReplyDraft(preferenceAccount()!,{id:'remote',emailId:'message',savedAt:1,serverRevision:'r1',serverStatus:'refused'});
 expect(request.mock.calls.some(call=>call[1]?.method==='DELETE')).toBe(true);
});
it('clears a stale reply marker if the account already removed its exact draft',async()=>{
 saveDraft(draft('gone',{serverRevision:'r1'}));
 const request=vi.fn(async()=>new Response(JSON.stringify({code:'draftNotFound'}),{status:404}));vi.stubGlobal('fetch',request);
 await discardReplyDraft(preferenceAccount()!,{id:'gone',emailId:'message',savedAt:1,serverRevision:'r1'});
 expect(listDrafts('a',authority)).toEqual([]);expect(request).toHaveBeenCalledOnce();
});
it('keeps new recovery edits when the server confirms the older draft was discarded',async()=>{
 saveDraft(draft('remote',{serverRevision:'r1'}));
 let finish!:(response:Response)=>void;
 const request=vi.fn(async(_input:unknown,init?:RequestInit)=>init?.method==='DELETE'
  ?new Promise<Response>(resolve=>{finish=resolve;})
  :Response.json(remote('remote')));
 vi.stubGlobal('fetch',request);
 const pending=discardReplyDraft(preferenceAccount()!,{id:'remote',emailId:'message',savedAt:1,serverRevision:'r1'});
 await waitFor(()=>expect(finish).toBeDefined());
 saveDraft(draft('remote',{serverRevision:'r1',savedAt:2,subject:'Edited during discard'}));
 finish(Response.json({accountId:'a',storageAuthority:authority,deleted:true}));
 await expect(pending).resolves.toBeUndefined();
 expect(listDrafts('a',authority)[0]?.subject).toBe('Edited during discard');
});
it('does not discard under a replaced account authority or after a local revision changes',async()=>{
 const owner=preferenceAccount()!;saveDraft(draft('local',{serverRevision:'r2'}));
 await expect(discardReplyDraft(owner,{id:'local',emailId:'message',savedAt:1,serverRevision:'r1'})).rejects.toThrow('draftConflict');
 activateAccountPreferences('a','replacement-storage-authority');
 await expect(discardReplyDraft(owner,{id:'local',emailId:'message',savedAt:1})).rejects.toThrow('accountChanged');expect(fetch).not.toHaveBeenCalled();
});
