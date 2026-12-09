import {createSignal} from 'solid-js';
import {observePreferenceAccount,preferenceAccountIsCurrent} from '../api/accountPreferenceLifecycle.ts';
import {probeWorkspaceMailbox,type WorkspaceMailbox} from '../api/workspaceMail.ts';
import type {Mailbox} from '../api/jmap-types.ts';
import {accountHealth,reportAccountHealth,type AccountHealthState,type FolderSnapshot,type ProbeBaseline} from './accountHealth.ts';
import {registerMailboxStatusRetry} from './mailboxStatusRetry.ts';

const INTERVAL_MS=60_000;
const TIMEOUT_MS=25_000;
const CONCURRENCY=3;
/** Give temporary failures during reconnect a confirming check before
 * publishing a mailbox health change. */
export const OFFLINE_CONFIRM_MS=3_000;
type Baseline=(target:WorkspaceMailbox)=>ProbeBaseline;

function failureState(error:unknown):AccountHealthState|null {
  const detail=error as {status?:number;code?:string;name?:string}|null;
  // The target fence can also report a bare 409 when either scope header is obsolete.
  if(detail?.status===409&&(!detail.code||detail.code==='accountChanged'))return null;
  if(detail?.code==='feature_disabled'||detail?.code==='linkedBackendUnsupported')return 'degraded';
  if(detail?.status===401||detail?.status===403||detail?.code==='mailStatusAuthFailed'||detail?.code==='linkedAccountReauthenticationRequired')return 'auth-expired';
  return navigator.onLine===false||error instanceof TypeError||detail?.name==='NetworkError'?'offline':'degraded';
}

function confirmationDelay(error:unknown,state:AccountHealthState|null,timedOut:boolean):number|undefined {
  if(navigator.onLine===false)return undefined;
  const detail=error as {status?:number;code?:string;retryAfterSecs?:number}|null;
  if(state==='degraded'&&(detail?.code==='feature_disabled'||detail?.code==='linkedBackendUnsupported'))return undefined;
  const transientStatus=detail?.status===429||detail?.status===502||detail?.status===503||detail?.status===504;
  const transientAction=detail?.code==='outcomeUnknown'||detail?.code==='actionNotDispatched'||detail?.code==='actionNotDispatchedBusy';
  if(!timedOut&&state!=='offline'&&!(state==='degraded'&&(transientStatus||transientAction)))return undefined;
  return Math.max(OFFLINE_CONFIRM_MS,(detail?.retryAfterSecs??0)*1000);
}

function monitor(targets:readonly WorkspaceMailbox[]){
  const subscribers=new Set<{baseline:Baseline}>();
  const owner=targets[0]!.owner;
  const root=targets[0]!.storageAuthority;
  let disposed=false;
  type Sweep={controller:AbortController;covered:Set<WorkspaceMailbox>;pending:Set<WorkspaceMailbox>;active:Set<WorkspaceMailbox>};
  let flight:Sweep|undefined;
  const [checking,setChecking]=createSignal(false);
  // Keep the last confirmed state while the next check is pending.
  const unconfirmed=new Set<WorkspaceMailbox>();
  const confirmTimers=new Map<WorkspaceMailbox,ReturnType<typeof setTimeout>>();

  function stopSweep():void {
    flight?.controller.abort();
    flight=undefined;
    for(const timer of confirmTimers.values())clearTimeout(timer);
    confirmTimers.clear();unconfirmed.clear();
    setChecking(false);
  }
  async function check(target:WorkspaceMailbox,controller:AbortController):Promise<void>{
    const subscriber=subscribers.values().next().value;
    if(!subscriber)return;
    const baseline=subscriber.baseline(target);
    const identity={accountId:target.accountId,storageAuthority:target.storageAuthority,username:target.label};
    const current=()=>!controller.signal.aborted&&preferenceAccountIsCurrent(owner);
    const request=new AbortController();
    const abort=()=>request.abort();
    controller.signal.addEventListener('abort',abort,{once:true});
    const timer=setTimeout(abort,TIMEOUT_MS);
    try {
      if(navigator.onLine===false)throw new TypeError('Offline');
      const folders=await probeWorkspaceMailbox(target,request.signal);
      if(request.signal.aborted)throw new DOMException('Mailbox status check ended','AbortError');
      unconfirmed.delete(target);
      if(current())reportAccountHealth(identity,target.linkId,'online',undefined,{root,snapshot:{...baseline,folders}});
    } catch(error){
      const state=request.signal.aborted?'degraded':failureState(error);
      if(!current())return;
      const delay=confirmationDelay(error,state,request.signal.aborted);
      if(delay!==undefined&&!unconfirmed.has(target)){
        unconfirmed.add(target);
        confirmTimers.set(target,setTimeout(()=>{confirmTimers.delete(target);refresh(target.linkId);},delay));
        return;
      }
      unconfirmed.delete(target);
      if(state)reportAccountHealth(identity,target.linkId,state,undefined,{root});
    } finally {clearTimeout(timer);controller.signal.removeEventListener('abort',abort);}
  }
  function dispatch(sweep:Sweep):void {
    if(sweep!==flight)return;
    if(document.hidden||!preferenceAccountIsCurrent(owner)){stopSweep();return;}
    while(sweep.active.size<CONCURRENCY&&sweep.pending.size){
      const target=sweep.pending.values().next().value!;
      sweep.pending.delete(target);
      sweep.active.add(target);
      void check(target,sweep.controller).finally(()=>{sweep.active.delete(target);dispatch(sweep);});
    }
    if(!sweep.active.size){flight=undefined;setChecking(false);}
  }
  function refresh(onlyLink?:string|null):void {
    if(disposed||!preferenceAccountIsCurrent(owner)||document.hidden)return;
    const sweep=flight??={controller:new AbortController(),covered:new Set(),pending:new Set(),active:new Set()};
    for(const target of targets){
      if(onlyLink!==undefined&&onlyLink!==target.linkId)continue;
      // A bulk refresh joins the current check. A targeted retry may repeat a
      // completed target while other mailboxes from the sweep are still pending.
      if(confirmTimers.has(target)||sweep.active.has(target)||sweep.pending.has(target)||(onlyLink===undefined&&sweep.covered.has(target)))continue;
      sweep.pending.add(target);
      sweep.covered.add(target);
    }
    setChecking(true);
    dispatch(sweep);
  }
  const timer=setInterval(refresh,INTERVAL_MS);
  const visible=()=>{if(document.hidden)stopSweep();else refresh();};
  document.addEventListener('visibilitychange',visible);
  window.addEventListener('online',visible);
  const stop=observePreferenceAccount(()=>{if(!preferenceAccountIsCurrent(owner))dispose();});
  function dispose():void {
    if(disposed)return;
    disposed=true;
    stopSweep();
    clearInterval(timer);
    stop();
    document.removeEventListener('visibilitychange',visible);
    window.removeEventListener('online',visible);
    subscribers.clear();
  }
  return {targets,subscribers,checking,refresh,dispose};
}

let shared:{key:string;value:ReturnType<typeof monitor>}|undefined;
export function retryMailboxStatus(row:{root:string;linkId:string|null;accountId:string;authority:string}):void {
  const tracker=shared?.value;
  if(tracker?.targets[0]?.storageAuthority===row.root&&tracker.targets.some(target=>target.linkId===row.linkId&&target.accountId===row.accountId&&target.storageAuthority===row.authority))tracker.refresh(row.linkId);
}
registerMailboxStatusRetry(retryMailboxStatus);
/** Each tab has one bounded sweep of its currently authorized inventory, shared by its pickers. */
export function watchMailboxStatus(targets:readonly WorkspaceMailbox[],baseline:Baseline){
  const owner=targets[0]?.owner;
  if(!owner||!preferenceAccountIsCurrent(owner))return {checking:()=>false,refresh:()=>{},dispose:()=>{}};
  const key=JSON.stringify([owner.generation,targets.map(target=>[target.linkId,target.accountId,target.storageAuthority])]);
  const first=key!==shared?.key;
  if(first){shared?.value.dispose();shared={key,value:monitor(targets)};}
  const subscription={baseline};
  const tracker=shared!.value;
  tracker.subscribers.add(subscription);
  if(first)tracker.refresh();
  return {checking:tracker.checking,refresh:tracker.refresh,dispose:()=>{
    tracker.subscribers.delete(subscription);
    if(!tracker.subscribers.size&&shared?.value===tracker){tracker.dispose();shared=undefined;}
  }};
}

export function folderSnapshot(root:string|undefined,linkId:string|null,accountId:string,authority:string|undefined):FolderSnapshot|undefined {
  if(!root||!authority)return undefined;
  return accountHealth().find(row=>row.root===root&&row.linkId===linkId&&row.accountId===accountId&&row.authority===authority)?.snapshot;
}

/** Only overlay a probe on the local folder versions that it actually observed.
 * A later JMAP refresh or optimistic write already has fresher counts. */
export function displayedFolderCounts(boxes:readonly Mailbox[],snapshot:FolderSnapshot|undefined,push:ProbeBaseline['push']):readonly Mailbox[]{
  if(!snapshot?.boxes.length)return boxes;
  const baseline=new Set(snapshot.boxes);
  const statuses=new Map(snapshot.folders.map(folder=>[folder.id===undefined?'name:'+folder.name:'id:'+folder.id,folder]));
  return boxes.map(box=>{
    if(!baseline.has(box)||box.mailwomanSearchQuery!==undefined)return box;
    const name=box.mailwomanUpstreamName??(box.parentId==null?box.name:undefined);
    const folder=statuses.get('id:'+box.id)??(name===undefined?undefined:statuses.get('name:'+name));
    const pushed=box.role==='inbox'&&push&&push!==snapshot.push?push.unread:null;
    if(!folder&&pushed===null)return box;
    return {...box,totalEmails:folder?.total??box.totalEmails,unreadEmails:pushed??folder?.unread??box.unreadEmails};
  });
}

export function observedInboxUnread(snapshot:FolderSnapshot|undefined,push:ProbeBaseline['push']):number|null {
  if(push&&push!==snapshot?.push)return push.unread;
  return snapshot?.folders.find(folder=>folder.role==='inbox')?.unread??push?.unread??null;
}
