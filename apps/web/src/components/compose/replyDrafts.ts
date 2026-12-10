import {createEffect,createMemo,createSignal,onCleanup,type Accessor} from 'solid-js';
import {observePreferenceAccount,preferenceAccount,preferenceAccountIsCurrent,type PreferenceAccount} from '../../api/accountPreferenceLifecycle.ts';
import {accountDraftApi,DraftSaveError,type AccountDraftDocument} from '../../api/accountDrafts.ts';
import {activeLinkedMailbox} from '../../api/linkedMailboxSession.ts';
import {useRealtime} from '../../realtime/context.ts';
import type {RealtimeController} from '../../realtime/controller.ts';
import {DRAFTS_CHANGED,listDrafts,deleteDraft,isDraftSource,type DraftChange} from './drafts-store.ts';
import {liveReplyDrafts} from './liveReplyDrafts.ts';

export interface ReplyDraft {id:string;emailId:string;savedAt:number;subject?:string;serverRevision?:string|null;serverStatus?:string}

const REFRESH_INTERVAL_MS=15_000;
const EDITOR_POLL_MS=30_000;
const REMOTE_TIMEOUT_MS=10_000;
type RemoteDrafts={items:readonly AccountDraftDocument[];missing:ReadonlyMap<string,string>};
const remoteWatches=new WeakMap<PreferenceAccount,ReturnType<typeof watchRemoteDrafts>>();

export function connectAccountDraftWatch(owner:PreferenceAccount,realtime:RealtimeController,editor=false){
  let watch=remoteWatches.get(owner);
  if(!watch){watch=watchRemoteDrafts(owner,realtime);remoteWatches.set(owner,watch);}
  onCleanup(watch.retain(editor));
  return watch;
}

/** One account summary for all mounted readers, reply controls and message lists. */
function watchRemoteDrafts(owner:PreferenceAccount,realtime:RealtimeController){
  const [snapshot,setSnapshot]=createSignal<RemoteDrafts|null>(null);
  let users=0,editors=0,lastAttempt=-Infinity,queued=false,disposed=false;
  let timer:ReturnType<typeof setTimeout>|undefined,controller:AbortController|undefined;
  let editorPoll:ReturnType<typeof setInterval>|undefined;
  const current=()=>!disposed&&preferenceAccountIsCurrent(owner);
  function schedule():void{
    if(!queued||timer!==undefined||controller||document.hidden||!current())return;
    timer=setTimeout(()=>{
      timer=undefined;
      if(document.hidden||!current())return;
      queued=false;
      void read(true);
    },Math.max(250,lastAttempt+REFRESH_INTERVAL_MS-Date.now()));
  }
  function refresh():void{queued=true;schedule();}
  async function read(force:boolean):Promise<void>{
    const request=new AbortController();controller=request;lastAttempt=Date.now();
    const timeout=setTimeout(()=>request.abort(),REMOTE_TIMEOUT_MS);
    // Capture only known server revisions before the read so an editor save
    // that finishes while the list is loading cannot be treated as removed.
    const revisions=new Map(listDrafts(owner.id,owner.storageAuthority).flatMap(draft=>draft.serverRevision?[[draft.id,draft.serverRevision] as const]:[]));
    try{
      const result=await accountDraftApi(owner,request.signal).list({refresh:force});
      if(!current()||controller!==request||request.signal.aborted)return;
      const items=result.items.filter(draft=>draft.accountId===owner.id&&draft.storageAuthority===owner.storageAuthority);
      const byId=new Map(items.map(item=>[item.id,item]));
      const complete=result.supported&&items.length===result.items.length;
      const missing=new Map<string,string>();
      for(const [id,revision] of revisions){
        const item=byId.get(id);
        if(item?item.backingDraftPresent===false&&item.revision===revision:complete)missing.set(id,revision);
      }
      setSnapshot({items,missing});
    }catch{/* Keep the last confirmed account summary and local recovery copies. */}
    finally{
      clearTimeout(timeout);
      if(controller===request){controller=undefined;schedule();}
    }
  }
  function clear():void{
    clearTimeout(timer);timer=undefined;queued=false;
    controller?.abort();controller=undefined;
    setSnapshot(null);
  }
  const offState=realtime.onStateChange?.(change=>{
    const types=change.changed[owner.id];
    if(!activeLinkedMailbox()&&(types?.Email!==undefined||types?.Mailbox!==undefined))refresh();
  });
  const offMailbox=realtime.onMailboxChange?.(frame=>{
    if(frame.link===(activeLinkedMailbox()?.linkId??null)&&frame.storageAuthority===owner.storageAuthority
      &&(frame.changed.Email!==undefined||frame.changed.Mailbox!==undefined))refresh();
  });
  const visible=()=>{if(!document.hidden)refresh();};
  window.addEventListener('focus',visible);
  window.addEventListener('online',visible);
  document.addEventListener('visibilitychange',visible);
  void read(false);
  return {owner,snapshot,clear,retain:(editor:boolean)=>{
    users++;
    if(editor&&++editors===1)editorPoll=setInterval(visible,EDITOR_POLL_MS);
    return ()=>{
      if(editor&&--editors===0){clearInterval(editorPoll);editorPoll=undefined;}
      if(--users)return;
      disposed=true;
      clear();offState?.();offMailbox?.();
      window.removeEventListener('focus',visible);
      window.removeEventListener('online',visible);
      document.removeEventListener('visibilitychange',visible);
      remoteWatches.delete(owner);
    };
  }};
}

/** Only explicit source metadata identifies a pending reply. Subjects/thread ids
 * are not evidence that an arbitrary draft answers this particular message. */
export function createReplyDraftGroups(account:Accessor<string|null>):Accessor<ReadonlyMap<string,readonly ReplyDraft[]>> {
  const realtime=useRealtime();
  const removed=new Set<string>();
  const [revision,bump]=createSignal(0),[authority,refreshAuthority]=createSignal(0),[watch,setWatch]=createSignal<ReturnType<typeof watchRemoteDrafts>>();
  const changed=(event?:Event)=>{
    const change=event instanceof CustomEvent?event.detail as DraftChange|undefined:undefined,owner=preferenceAccount();
    if(change?.kind==='clear')watch()?.clear();
    else if(change?.accountId===account()&&change.storageAuthority===owner?.storageAuthority){if(change.kind==='delete'&&change.id)removed.add(change.id);else if(change.kind==='save'&&change.id)removed.delete(change.id);}
    bump(value=>value+1);
  };
  window.addEventListener(DRAFTS_CHANGED,changed);window.addEventListener('storage',changed);
  const unwatch=observePreferenceAccount(()=>{changed();refreshAuthority(value=>value+1);});
  onCleanup(()=>{unwatch();window.removeEventListener(DRAFTS_CHANGED,changed);window.removeEventListener('storage',changed);});
  createEffect(()=>{
    authority();const id=account(),owner=preferenceAccount();removed.clear();setWatch(undefined);
    if(!id||!owner?.storageAuthority||owner.id!==id)return;
    setWatch(connectAccountDraftWatch(owner,realtime));
  });
  return createMemo(()=>{
    revision();const id=account(),owner=preferenceAccount(),index=new Map<string,ReplyDraft[]>();
    if(!id||!owner||owner.id!==id||!preferenceAccountIsCurrent(owner))return index;
    const byId=new Map<string,ReplyDraft>(),tracker=watch();
    const remote=tracker?.owner===owner?tracker.snapshot():undefined;
    const local=listDrafts(id,owner.storageAuthority),localIds=new Set(local.map(draft=>draft.id));
    for(const draft of remote?.items??[])if(!removed.has(draft.id)&&draft.backingDraftPresent!==false&&!localIds.has(draft.id)&&isDraftSource(draft.summary.source)&&draft.summary.source.keyword==='$answered'){
      byId.set(draft.id,{id:draft.id,emailId:draft.summary.source.emailId,savedAt:draft.savedAt*1000,serverRevision:draft.revision,serverStatus:draft.status,...(draft.summary.subject?{subject:draft.summary.subject}:{})});
    }
    for(const draft of local){
      if(draft.source?.keyword!=='$answered')continue;
      // Suppress a confirmed stale mirror without deleting its recovery data.
      if(draft.serverRevision&&remote?.missing.get(draft.id)===draft.serverRevision&&draft.serverStatus!=='uncertain'&&draft.serverStatus!=='refused')continue;
      byId.set(draft.id,{id:draft.id,emailId:draft.source.emailId,savedAt:draft.savedAt,...(draft.subject?{subject:draft.subject}:{}),...(draft.serverRevision?{serverRevision:draft.serverRevision}:{}),...(draft.serverStatus?{serverStatus:draft.serverStatus}:{})});
    }
    const active=new Set<string>();
    // Live-only replies may be private. Keep an existing saved label but
    // never read new message contents from an active composer.
    for(const draft of liveReplyDrafts(owner)){
      const saved=byId.get(draft.id);
      active.add(draft.id);
      byId.set(draft.id,{...saved,id:draft.id,emailId:draft.emailId,savedAt:Math.max(draft.savedAt,saved?.savedAt??0)});
    }
    for(const draft of byId.values()){
      const group=index.get(draft.emailId);
      if(group)group.push(draft);else index.set(draft.emailId,[draft]);
    }
    for(const group of index.values())group.sort((a,b)=>Number(active.has(b.id))-Number(active.has(a.id))||b.savedAt-a.savedAt||a.id.localeCompare(b.id));
    return index;
  });
}

export function createReplyDraftIndex(account:Accessor<string|null>):Accessor<ReadonlyMap<string,ReplyDraft>> {
  const groups=createReplyDraftGroups(account);
  return createMemo(()=>new Map([...groups()].flatMap(([email,drafts])=>drafts[0]?[[email,drafts[0]] as const]:[])));
}

/** Discard exactly the copy the reader offered, never a newer account revision.
 * Active composers own their writer and cleanup, including unsaved private replies. */
export async function discardReplyDraft(owner:PreferenceAccount,draft:ReplyDraft):Promise<void>{
 if(!preferenceAccountIsCurrent(owner)||!owner.storageAuthority)throw new Error('accountChanged');
 const live=liveReplyDrafts(owner).find(value=>value.id===draft.id&&value.emailId===draft.emailId);
 if(live){if(!await live.discard?.())throw new DraftSaveError('draftDiscardPending');return;}
 if(draft.serverStatus==='uncertain'||draft.serverStatus==='refused')throw new Error('draftConflict');
 const local=listDrafts(owner.id,owner.storageAuthority).find(value=>value.id===draft.id);
 if(local&&(local.serverRevision!==draft.serverRevision||local.savedAt!==draft.savedAt||local.source?.emailId!==draft.emailId||local.source.keyword!=='$answered'))throw new Error('draftConflict');
 if(draft.serverRevision!==undefined){
  const api=accountDraftApi(owner);
  const remote=await api.load(draft.id).catch((error:unknown)=>{
   if(error instanceof DraftSaveError&&error.code==='draftNotFound')return undefined;
   throw error;
  });
  if(remote){
   if(remote.id!==draft.id||remote.revision!==draft.serverRevision||remote.summary.source?.emailId!==draft.emailId||remote.summary.source.keyword!=='$answered')throw new Error('draftConflict');
   if(!(await api.discard(draft.id,draft.serverRevision)).deleted)throw new Error('draftDiscardPending');
  }
 }else if(!local)throw new Error('draftMissing');
 if(!preferenceAccountIsCurrent(owner))throw new Error('accountChanged');
 const latest=listDrafts(owner.id,owner.storageAuthority).find(value=>value.id===draft.id);
 if(latest&&(latest.savedAt!==draft.savedAt||latest.serverRevision!==draft.serverRevision))throw new Error('draftConflict');
 deleteDraft(draft.id,owner.id,owner.storageAuthority);
}
