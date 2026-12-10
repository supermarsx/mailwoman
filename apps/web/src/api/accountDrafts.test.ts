import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {accountDraftApi,draftEditorState} from './accountDrafts.ts';
import {activateAccountPreferences,suspendAccountPreferences,preferenceAccount} from './accountPreferenceLifecycle.ts';
import {apiFetch} from './http.ts';
import {ApiError} from './errors.ts';
import {prepareLocalFiles} from '../offline/localFiles.ts';
vi.mock('./http.ts',()=>({apiFetch:vi.fn()}));
vi.mock('./jmap.ts',()=>({uploadBlob:vi.fn()}));
vi.mock('./transport.ts',()=>({
 createConfiguredClient:()=>({session:async()=>({uploadUrl:'/jmap/upload/{accountId}'})}),
}));
vi.mock('../offline/localFiles.ts',()=>({
 prepareLocalFiles:vi.fn(async()=>{throw new Error('Offline attachment is unavailable for this account');}),
}));
const authority='test-draft-list-authority';
const result=()=>new Response(JSON.stringify({accountId:'a',storageAuthority:authority,supported:true,items:[]}));
beforeEach(()=>{vi.useFakeTimers();activateAccountPreferences('a',authority);vi.mocked(apiFetch).mockReset();});
afterEach(()=>{suspendAccountPreferences();vi.useRealTimers();});
it('shares concurrent and recently completed list reads across readers and composers',async()=>{
 let finish!:(value:Response)=>void;
 vi.mocked(apiFetch).mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));
 const owner=preferenceAccount()!,calls=Array.from({length:20},()=>accountDraftApi(owner).list());
 expect(apiFetch).toHaveBeenCalledOnce();finish(result());await Promise.all(calls);
 await accountDraftApi(owner).list();expect(apiFetch).toHaveBeenCalledOnce();
});
it('cancels one consumer without aborting another readers shared request',async()=>{
 let finish!:(value:Response)=>void;
 vi.mocked(apiFetch).mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));
 const owner=preferenceAccount()!,abort=new AbortController();
 const first=accountDraftApi(owner,abort.signal).list(),second=accountDraftApi(owner).list();
 abort.abort();await expect(first).rejects.toMatchObject({name:'AbortError'});
 expect(vi.mocked(apiFetch).mock.calls[0]![1]?.signal?.aborted).toBe(false);
 finish(result());await second;expect(apiFetch).toHaveBeenCalledOnce();
});
it('honors Retry-After without retrying on every newly opened message',async()=>{
 vi.mocked(apiFetch).mockResolvedValue(new Response(JSON.stringify({code:'rateLimited'}),{status:429,headers:{'Retry-After':'60'}}));
 const owner=preferenceAccount()!;
 await expect(accountDraftApi(owner).list()).rejects.toThrow('rateLimited');
 await vi.advanceTimersByTimeAsync(30_000);
 for(let i=0;i<10;i++)await expect(accountDraftApi(owner).list()).rejects.toThrow('rateLimited');
 expect(apiFetch).toHaveBeenCalledOnce();
 vi.mocked(apiFetch).mockResolvedValue(result());await vi.advanceTimersByTimeAsync(30_001);
 await accountDraftApi(owner).list();expect(apiFetch).toHaveBeenCalledTimes(2);
});
it('drops cached summaries on a successful draft mutation and account replacement',async()=>{
 vi.mocked(apiFetch).mockImplementation(async(_url,options)=>options?.method==='DELETE'
  ?Response.json({accountId:'a',storageAuthority:authority,deleted:true}):result());
 const owner=preferenceAccount()!;
 await accountDraftApi(owner).list();await accountDraftApi(owner).discard('draft','r1');await accountDraftApi(owner).list();
 expect(apiFetch).toHaveBeenCalledTimes(3);
 activateAccountPreferences('a','replacement-draft-authority');
 await expect(accountDraftApi(owner).list()).rejects.toThrow('accountChanged');
});
it.each([
 new TypeError('Connection dropped'),
 new ApiError(409,'Action outcome unknown',{code:'outcomeUnknown'}),
])('confirms an ambiguous discard with an account-scoped lookup (%s)',async(error)=>{
 vi.mocked(apiFetch)
  .mockRejectedValueOnce(error)
  .mockResolvedValueOnce(Response.json({code:'draftNotFound'},{status:404}));
 await expect(accountDraftApi(preferenceAccount()!).discard('draft','r1')).resolves.toEqual({deleted:true});
 expect(apiFetch).toHaveBeenLastCalledWith(expect.stringMatching(/\/drafts\/draft$/),expect.objectContaining({method:'GET',headers:expect.objectContaining({'x-mailwoman-storage-authority':authority})}));
});
it('preserves a discard failure if the draft still exists',async()=>{
 vi.mocked(apiFetch)
  .mockResolvedValueOnce(Response.json({code:'draftDiscardPending'},{status:409}))
  .mockResolvedValueOnce(Response.json({accountId:'a',storageAuthority:authority,id:'draft',revision:'r2'}));
 await expect(accountDraftApi(preferenceAccount()!).discard('draft','r1')).rejects.toMatchObject({code:'draftDiscardPending'});
 expect(apiFetch).toHaveBeenCalledTimes(2);
});
it('fences a first save that has not reached the account yet',async()=>{
 vi.mocked(apiFetch)
  .mockResolvedValueOnce(Response.json({code:'draftNotFound'},{status:404}))
  .mockResolvedValueOnce(Response.json({accountId:'a',storageAuthority:authority,deleted:true}));
 await expect(accountDraftApi(preferenceAccount()!).discardUnconfirmed('draft',null,'operation-one')).resolves.toMatchObject({deleted:true});
 const deleteOptions=vi.mocked(apiFetch).mock.calls[1]?.[1];
 expect(deleteOptions?.method).toBe('DELETE');
 expect(JSON.parse(String(deleteOptions?.body))).toEqual({expectedRevision:null,expectedOperationId:'operation-one'});
});
it('reports a missing local attachment before dispatching the save',async()=>{
 const owner=preferenceAccount()!;
 const state=draftEditorState({
  id:'draft',accountId:owner.id,storageAuthority:authority,savedAt:1,to:'',subject:'Draft',
  bodyHtml:'',bodyText:'',attachments:[{blobId:'mw-local:missing',name:'notes.txt',size:10,contentType:'text/plain'}],
 });
 await expect(accountDraftApi(owner).save('draft','save-one',null,state))
  .rejects.toMatchObject({code:'draftPreparationRefused'});
 expect(prepareLocalFiles).toHaveBeenCalledOnce();
 expect(apiFetch).not.toHaveBeenCalled();
});
