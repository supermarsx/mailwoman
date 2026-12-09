import {afterEach,expect,it,vi} from 'vitest';
import {activateAccountPreferences,preferenceAccount,suspendAccountPreferences} from '../api/accountPreferenceLifecycle.ts';
import {setPrimaryMailboxAuthority} from '../api/linkedMailboxSession.ts';
import {listedWorkspaceMailboxes,probeWorkspaceMailbox,type FolderStatus,type WorkspaceMailbox} from '../api/workspaceMail.ts';
import type {Mailbox} from '../api/jmap-types.ts';
import {accountHealth,clearAccountHealth,reconcileLinkedHealth,reportAccountHealth} from './accountHealth.ts';
import {displayedFolderCounts,folderSnapshot,observedInboxUnread,OFFLINE_CONFIRM_MS,retryMailboxStatus,watchMailboxStatus} from './mailboxStatus.ts';

vi.mock('../api/workspaceMail.ts',async original=>({...await original<typeof import('../api/workspaceMail.ts')>(),probeWorkspaceMailbox:vi.fn()}));
const probe=vi.mocked(probeWorkspaceMailbox);
const root='msa1_primary_authority';
const inbox=(unread:number|null):FolderStatus=>({name:'INBOX',role:'inbox',total:52,unread});
const baseline=()=>({boxes:[],push:null});
const handles:ReturnType<typeof watchMailboxStatus>[]=[];
function targets(n:number):WorkspaceMailbox[]{
  setPrimaryMailboxAuthority(root);activateAccountPreferences('primary',root);
  const list={primary:{address:'p',accountId:'primary',storageAuthority:root},policy:{enabled:true,maxAccounts:16,supportedAuthentication:['password']},
    accounts:Array.from({length:n},(_,i)=>({id:'link'+i,accountId:'acct'+i,storageAuthority:'msa1_linked_authority_'+i,
      displayName:'Link '+i,status:'ready' as const,revision:'1'}))};
  return listedWorkspaceMailboxes(list,null,preferenceAccount()!);
}
function watch(items:WorkspaceMailbox[]){
  const handle=watchMailboxStatus(items,baseline);handles.push(handle);return handle;
}
afterEach(()=>{
  for(const handle of handles.splice(0))handle.dispose();
  clearAccountHealth();setPrimaryMailboxAuthority(undefined);suspendAccountPreferences();probe.mockReset();vi.restoreAllMocks();vi.useRealTimers();
});
it('bounds concurrent checks across mounted pickers and drops responses after the last subscriber leaves',async()=>{
  const items=targets(5);
  const waiting:{signal:AbortSignal;resolve:(folders:FolderStatus[])=>void}[]=[];
  probe.mockImplementation(async(_target,signal)=>new Promise(resolve=>waiting.push({signal,resolve})));
  const first=watch(items),second=watch(items);
  second.refresh();expect(probe).toHaveBeenCalledTimes(3);
  first.dispose();expect(waiting[0]!.signal.aborted).toBe(false);
  waiting[0]!.resolve([inbox(8)]);
  await vi.waitFor(()=>expect(probe).toHaveBeenCalledTimes(4));
  expect(folderSnapshot(root,null,'primary',root)?.folders[0]?.unread).toBe(8);
  second.dispose();
  expect(waiting.slice(1).every(request=>request.signal.aborted)).toBe(true);
  for(const request of waiting.slice(1))request.resolve([inbox(999)]);
  await new Promise(resolve=>setTimeout(resolve,0));
  expect(accountHealth().some(row=>row.snapshot?.folders[0]?.unread===999)).toBe(false);
  expect(probe).toHaveBeenCalledTimes(4);
});
it('pauses periodic checks in hidden tabs and retries errors on returning or manually refreshing',async()=>{
  vi.useFakeTimers();const items=targets(2);
  const hidden=vi.spyOn(document,'hidden','get').mockReturnValue(false);
  probe.mockImplementation(async target=>{
    if(target.linkId==='link0')throw Object.assign(new Error('bad credentials'),{status:502,code:'mailStatusAuthFailed'});
    if(target.linkId==='link1')throw new TypeError('unreachable');
    return [inbox(null)];
  });
  const watcher=watch(items);
  // link1's failure in transit is checked once more before it is shown (t143).
  await vi.advanceTimersByTimeAsync(OFFLINE_CONFIRM_MS+1);
  expect(accountHealth().find(row=>row.linkId==='link0')?.state).toBe('auth-expired');
  reportAccountHealth({accountId:items[1]!.accountId,storageAuthority:items[1]!.storageAuthority,username:'Other'},'link0','online');
  expect(accountHealth().find(row=>row.linkId==='link0')?.state).toBe('auth-expired');
  expect(accountHealth().find(row=>row.linkId==='link1')?.state).toBe('offline');
  expect(accountHealth().find(row=>row.linkId===null)?.state).toBe('online');
  expect(observedInboxUnread(folderSnapshot(root,null,'primary',root),null)).toBeNull();
  hidden.mockReturnValue(true);await vi.advanceTimersByTimeAsync(60_000);expect(probe).toHaveBeenCalledTimes(4);
  hidden.mockReturnValue(false);probe.mockResolvedValue([inbox(9)]);
  document.dispatchEvent(new Event('visibilitychange'));await vi.advanceTimersByTimeAsync(1);
  expect(accountHealth().every(row=>row.state==='online')).toBe(true);
  watcher.refresh();await vi.advanceTimersByTimeAsync(1);expect(probe).toHaveBeenCalledTimes(10);
  await vi.advanceTimersByTimeAsync(60_000);expect(probe).toHaveBeenCalledTimes(13);
  retryMailboxStatus(accountHealth().find(row=>row.linkId==='link1')!);
  await vi.advanceTimersByTimeAsync(1);expect(probe).toHaveBeenCalledTimes(14);expect(probe.mock.lastCall?.[0].linkId).toBe('link1');
  reconcileLinkedHealth(root,[]);
  expect(folderSnapshot(root,'link1','acct1',items[2]!.storageAuthority)).toBeUndefined();
});
it('aborts on an authority change even when the caller still holds its old watcher',async()=>{
  const items=targets(1),requests:{signal:AbortSignal;resolve:(folders:FolderStatus[])=>void}[]=[];
  probe.mockImplementation(async(_target,signal)=>new Promise(resolve=>requests.push({signal,resolve})));
  watch(items);activateAccountPreferences('secondary','msa1_other_authority');
  expect(requests.every(request=>request.signal.aborted)).toBe(true);
  for(const request of requests)request.resolve([inbox(29)]);
  await new Promise(resolve=>setTimeout(resolve,0));expect(accountHealth()).toHaveLength(0);
});
it('retries a failed mailbox while still checking another mailbox, coalescing duplicate retry clicks',async()=>{
  const items=targets(2);
  let releaseSlow!:(rows:FolderStatus[])=>void,releaseRetry!:(rows:FolderStatus[])=>void;
  let attempts=0;
  probe.mockImplementation(async target=>{
    if(target.linkId==='link0')return new Promise(resolve=>{releaseSlow=resolve;});
    if(target.linkId==='link1'){
      if(++attempts<=2)throw new TypeError('Unavailable');
      return new Promise(resolve=>{releaseRetry=resolve;});
    }
    return [inbox(1)];
  });
  const watcher=watch(items);
  // Shown offline once the confirming check fails as well (t143).
  await vi.waitFor(()=>expect(accountHealth().find(row=>row.linkId==='link1')?.state).toBe('offline'),{timeout:OFFLINE_CONFIRM_MS+3_000});
  const failed=accountHealth().find(row=>row.linkId==='link1')!;
  retryMailboxStatus(failed);retryMailboxStatus(failed);
  expect(attempts).toBe(3);expect(watcher.checking()).toBe(true);
  releaseRetry([inbox(18)]);releaseSlow([inbox(24)]);
  await vi.waitFor(()=>expect(watcher.checking()).toBe(false));
  expect(folderSnapshot(root,'link1','acct1',items[2]!.storageAuthority)?.folders[0]?.unread).toBe(18);
});
it('distinguishes disabled protocols from expired linked access and ignores obsolete target fences',async()=>{
  const items=targets(4);
  probe.mockImplementation(async target=>{
    if(target.linkId==='link0')throw Object.assign(new Error(),{status:403,code:'feature_disabled'});
    if(target.linkId==='link1')throw Object.assign(new Error(),{status:409,code:'linkedAccountReauthenticationRequired'});
    if(target.linkId==='link2')throw Object.assign(new Error(),{status:409,code:'accountChanged'});
    if(target.linkId==='link3')throw Object.assign(new Error(),{status:409});
    return [inbox(5)];
  });
  const watcher=watch(items);
  await vi.waitFor(()=>expect(watcher.checking()).toBe(false));
  expect(accountHealth().find(row=>row.linkId==='link0')?.state).toBe('degraded');
  expect(accountHealth().find(row=>row.linkId==='link1')?.state).toBe('auth-expired');
  expect(accountHealth().some(row=>row.linkId==='link2'||row.linkId==='link3')).toBe(false);
});
it('preserves newer pushes, local folder writes and unknown unread counts',()=>{
  const box:Mailbox={id:'inbox',name:'Inbox',mailwomanUpstreamName:'INBOX',role:'inbox',parentId:null,sortOrder:0,totalEmails:4,unreadEmails:1};
  const oldPush={unread:3},newPush={unread:3};
  const snapshot={boxes:[box],push:oldPush,folders:[inbox(11)]};
  expect(observedInboxUnread(snapshot,oldPush)).toBe(11);
  expect(observedInboxUnread(snapshot,newPush)).toBe(3);
  expect(displayedFolderCounts([box],snapshot,newPush)[0]).toMatchObject({totalEmails:52,unreadEmails:3});
  const newer={...box,unreadEmails:19};
  expect(displayedFolderCounts([newer],snapshot,newPush)[0]).toBe(newer);
  const pop={...snapshot,push:null,folders:[inbox(null)]};
  expect(observedInboxUnread(pop,null)).toBeNull();
  expect(displayedFolderCounts([box],pop,null)[0]).toMatchObject({totalEmails:52,unreadEmails:1});
});
it('a check that fails in transit once, as after a laptop wakes, raises no offline warning (t143)',async()=>{
  vi.useFakeTimers();const items=targets(1);
  let calls=0;
  probe.mockImplementation(async()=>{if(++calls<=2)throw new TypeError('Failed to fetch');return [inbox(3)];});
  watch(items);
  await vi.advanceTimersByTimeAsync(1);
  expect(accountHealth().some(row=>row.state==='offline')).toBe(false);
  await vi.advanceTimersByTimeAsync(OFFLINE_CONFIRM_MS);
  expect(accountHealth().every(row=>row.state==='online')).toBe(true);
  expect(accountHealth().some(row=>row.state==='offline')).toBe(false);
});
it('confirms temporary failures together after returning to an idle tab without changing healthy mailbox status',async()=>{
  vi.useFakeTimers();const items=targets(2);
  const hidden=vi.spyOn(document,'hidden','get').mockReturnValue(false);
  probe.mockResolvedValue([inbox(3)]);
  const watcher=watch(items);
  await vi.advanceTimersByTimeAsync(1);
  expect(accountHealth().map(row=>row.state)).toEqual(['online','online','online']);
  hidden.mockReturnValue(true);document.dispatchEvent(new Event('visibilitychange'));
  await vi.advanceTimersByTimeAsync(5*60_000);

  const failed=new Set<string>();
  probe.mockImplementation(async target=>{
    if(target.linkId===null||failed.has(target.linkId))return [inbox(7)];
    failed.add(target.linkId);
    const failure=target.linkId==='link0'?{status:502,code:'mailStatusUnavailable'}:{status:409,code:'outcomeUnknown'};
    throw Object.assign(new Error('Temporary status failure'),failure);
  });
  hidden.mockReturnValue(false);document.dispatchEvent(new Event('visibilitychange'));
  await vi.advanceTimersByTimeAsync(1);
  const count=(linkId:string)=>probe.mock.calls.filter(([target])=>target.linkId===linkId).length;
  expect(accountHealth().map(row=>row.state)).toEqual(['online','online','online']);
  expect(count('link0')).toBe(2);expect(count('link1')).toBe(2);
  watcher.refresh();watcher.refresh();
  await vi.advanceTimersByTimeAsync(OFFLINE_CONFIRM_MS-2);
  expect(count('link0')).toBe(2);expect(count('link1')).toBe(2);
  await vi.advanceTimersByTimeAsync(2);
  expect(count('link0')).toBe(3);expect(count('link1')).toBe(3);
  expect(accountHealth().map(row=>row.state)).toEqual(['online','online','online']);
  expect(folderSnapshot(root,'link0','acct0',items[1]!.storageAuthority)?.folders[0]?.unread).toBe(7);
});
it('honours retry-after for a rate-limited mailbox and reports a confirmed temporary failure',async()=>{
  vi.useFakeTimers();const items=targets(2);
  probe.mockImplementation(async target=>{
    if(target.linkId==='link0')throw Object.assign(new Error('rate limited'),{status:429,retryAfterSecs:8});
    if(target.linkId==='link1')throw Object.assign(new Error('bad credentials'),{status:502,code:'mailStatusAuthFailed'});
    return [inbox(3)];
  });
  watch(items);
  await vi.advanceTimersByTimeAsync(1);
  expect(accountHealth().find(row=>row.linkId==='link0')?.state).toBeUndefined();
  expect(accountHealth().find(row=>row.linkId==='link1')?.state).toBe('auth-expired');
  await vi.advanceTimersByTimeAsync(7_998);
  expect(probe.mock.calls.filter(([target])=>target.linkId==='link0')).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(2);
  expect(probe.mock.calls.filter(([target])=>target.linkId==='link0')).toHaveLength(2);
  expect(accountHealth().find(row=>row.linkId==='link0')?.state).toBe('degraded');
});
it('confirms an expired request deadline before reporting a linked mailbox unavailable',async()=>{
  vi.useFakeTimers();const items=targets(1);
  let attempts=0;
  probe.mockImplementation(async (target,signal)=>{
    if(target.linkId===null||++attempts>1)return [inbox(7)];
    return new Promise((_resolve,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}));
  });
  watch(items);
  await vi.advanceTimersByTimeAsync(25_000);
  expect(attempts).toBe(1);
  expect(accountHealth().find(row=>row.linkId==='link0')?.state).toBeUndefined();
  await vi.advanceTimersByTimeAsync(OFFLINE_CONFIRM_MS);
  expect(attempts).toBe(2);
  expect(folderSnapshot(root,'link0','acct0',items[1]!.storageAuthority)?.folders[0]?.unread).toBe(7);
});
it.each(['hide the tab','dispose the watcher'])('drops a pending confirmation when we %s',async(action)=>{
  vi.useFakeTimers();const items=targets(1);
  const hidden=vi.spyOn(document,'hidden','get').mockReturnValue(false);
  probe.mockImplementation(async target=>{
    if(target.linkId==='link0')throw Object.assign(new Error('Unavailable'),{status:503});
    return [inbox(3)];
  });
  const watcher=watch(items);
  await vi.advanceTimersByTimeAsync(1);
  const linkedAttempts=()=>probe.mock.calls.filter(([target])=>target.linkId==='link0');
  if(action==='hide the tab'){
    hidden.mockReturnValue(true);document.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(100);
    probe.mockResolvedValue([inbox(7)]);
    hidden.mockReturnValue(false);document.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(1);
    expect(linkedAttempts()).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(OFFLINE_CONFIRM_MS);
    expect(linkedAttempts()).toHaveLength(2);
  }else{
    watcher.dispose();
    await vi.advanceTimersByTimeAsync(OFFLINE_CONFIRM_MS);
    expect(linkedAttempts()).toHaveLength(1);
    expect(accountHealth().find(row=>row.linkId==='link0')?.state).toBeUndefined();
  }
});
it('shows a mailbox offline at once when the browser reports no network',async()=>{
  vi.useFakeTimers();const items=targets(1);
  const online=vi.spyOn(navigator,'onLine','get').mockReturnValue(false);
  watch(items);
  await vi.advanceTimersByTimeAsync(1);
  expect(probe).not.toHaveBeenCalled();
  expect(accountHealth().every(row=>row.state==='offline')).toBe(true);
  online.mockRestore();
});
