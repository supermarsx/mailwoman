import { uuidv7 } from '../../platform/uuid.ts';
import {DraftSaveError,type AccountDraftDocument,type DraftEditorState} from '../../api/accountDrafts.ts';
export type DraftSaveMode='realtime'|'periodic'|'manual';
export type DraftSaveStatus='idle'|'pending'|'saving'|'saved'|'error'|'uncertain'|'conflict'|'removed'|'unsupported';
export interface DraftSavePolicy {mode:DraftSaveMode;debounceMs:number;intervalSecs:number}
export interface DraftSaveTransport {load?(id:string):Promise<AccountDraftDocument>;cleanup?(id:string):Promise<AccountDraftDocument>;save(id:string,operation:string,revision:string|null,state:DraftEditorState):Promise<AccountDraftDocument>}
interface DraftSnapshot {
 state: DraftEditorState;
 key: string;
}
/** One serial writer per composer. Reconcile ambiguous saves before another write. */
export function createDraftAutosave(options:{id:string;transport:DraftSaveTransport;current:()=>boolean;status:(value:DraftSaveStatus)=>void;failure:(code:string)=>void;saved:(before:DraftEditorState,document:AccountDraftDocument)=>void;updated?:(document:AccountDraftDocument)=>void;beforeRefresh?:()=>Promise<boolean>;operation?:()=>string}){
 let id=options.id,revision:string|null=null,latest:DraftSnapshot|undefined,lastSaved='',busy=false,halted=false,disposed=false,suspended=false;
 let policy:DraftSavePolicy={mode:'realtime',debounceMs:1000,intervalSecs:30};
 let timer:ReturnType<typeof setTimeout>|undefined,retryTimer:ReturnType<typeof setTimeout>|undefined,retryCount=0;
 let attempted:{state:DraftEditorState;operation:string}|undefined,lastFailure='';
 let conflict=false,refreshQueued=false,reading=false;
 const waiters:Array<()=>void>=[];
 const active=()=>!disposed&&options.current();
 const emit=(status:DraftSaveStatus)=>{if(active())options.status(status);};
 function retry(delay=30_000){
  if(retryTimer!==undefined||!active()||suspended||busy||!halted||!options.transport.load)return;
  const wait=Math.max(delay,Math.min(300_000,30_000*2**Math.min(retryCount++,4)));
  retryTimer=setTimeout(()=>{retryTimer=undefined;void flush();},wait);
 }
 function schedule(){
  clearTimeout(timer);timer=undefined;
  if(halted){retry();return;}
  if(!active()||suspended||busy||conflict||!latest||latest.key===lastSaved||policy.mode==='manual')return;
  timer=setTimeout(()=>{timer=undefined;void flush();},policy.mode==='periodic'?policy.intervalSecs*1000:policy.debounceMs);
 }
 async function flush():Promise<boolean>{
  clearTimeout(timer);timer=undefined;
  if(reading&&active()&&!suspended){
   await new Promise<void>(resolve=>waiters.push(resolve));
   return flush();
  }
  if(!active()||suspended||busy||conflict||!latest||halted&&!options.transport.load)return false;
  clearTimeout(retryTimer);retryTimer=undefined;
  busy=true;let accepted=false,retryDelay=30_000;
  try{
   if(halted){
    try{
     let document=await options.transport.load!(id);
     if(!active())return false;
     if(document.id===id&&document.status==='saved'&&document.backingDraftPresent===false){
      stopForRemoval();
      return false;
     }
     if(document.cleanupPending&&document.status==='saved'&&options.transport.cleanup)document=await options.transport.cleanup(id);
     if(!active())return false;
     if(document.id!==id||document.cleanupPending||document.status!=='saved'&&document.status!=='refused')throw new DraftSaveError('draftSaveUncertain');
     if(document.status==='saved'&&(!document.state||!document.revision))throw new DraftSaveError('draftSaveUncertain');
     if(document.status==='refused'&&document.revision!==revision){markConflict();return false;}
     if(document.status==='saved'&&document.state&&document.revision){
      // A confirmed older save may have rebound upload IDs. Keep every newer
      // editor field; translate only the matching immutable attachment references.
      let acknowledged=false;
      if(attempted&&(document.operationId===attempted.operation||!document.operationId&&stateKey(attempted.state)===stateKey(document.state))){
       confirm(attempted.state,document);acknowledged=true;
      }
      else if(document.revision!==revision){
       if(!acceptRemote(document))return false;
       halted=false;retryCount=0;lastFailure='';
       return true;
      }
      else lastSaved=stateKey(document.state);
      if(latest?.key===lastSaved){if(!acknowledged)options.saved(document.state,document);halted=false;retryCount=0;lastFailure='';emit('saved');return true;}
     }
     halted=false;attempted=undefined;
    }catch(error){
     // An absent initial claim is safe: the server's atomic revision/operation
     // fence still serializes it against an earlier request arriving late.
     if(error instanceof DraftSaveError&&error.code==='draftNotFound'&&revision===null){halted=false;attempted=undefined;}else throw error;
    }
   }
   if(!latest)return false;
   if(latest.key===lastSaved){accepted=true;emit('saved');return true;}
   const snapshot=structuredClone(latest.state);
   const operation=options.operation?.()??uuidv7();
   attempted={state:snapshot,operation};emit('saving');
   const document=await options.transport.save(id,operation,revision,snapshot);
   if(!active())return false;
   if(document.id!==id||document.status!=='saved'||!document.revision||!document.state)throw new DraftSaveError('draftSaveUncertain');
   confirm(snapshot,document);
   if(document.cleanupPending){halted=true;emit('error');options.failure('draftCleanupPending');return false;}
   accepted=true;attempted=undefined;retryCount=0;lastFailure='';emit(latest&&latest.key!==lastSaved?'pending':'saved');return true;
  }catch(error){
   if(!active())return false;
   const code=error instanceof DraftSaveError?error.code:'draftSaveUncertain';
   if(code==='draftConflict'){
    markConflict();
    return false;
   }
   if(code==='draftSourceChanged'){
    stopForRemoval();
    return false;
   }
   retryDelay=error instanceof DraftSaveError?error.retryAfterMs:30_000;
   const refused=['draftPreparationRefused','invalidDraft','invalidDraftState','protectedDraftUnsupported','draftLimit','upstreamDraftsUnavailable','draftSaveRefused','draftCapacityBusy','storageAuthorityRequired','storageAuthorityUnavailable'];
   halted=!refused.includes(code);
   emit(halted?'uncertain':code==='upstreamDraftsUnavailable'?'unsupported':'error');if(lastFailure!==code){lastFailure=code;options.failure(code);}return false;
  }finally{
   finishActivity();
   if(halted)retry(retryDelay);else if(accepted)schedule();
  }
 }
 function finishActivity(){
  busy=false;
  for(const done of waiters.splice(0))done();
  if(refreshQueued)queueMicrotask(()=>void refresh());
 }
 function markConflict(){
  conflict=true;halted=false;attempted=undefined;
  clearTimeout(timer);clearTimeout(retryTimer);retryTimer=undefined;
  emit('conflict');
  if(lastFailure!=='draftConflict'){lastFailure='draftConflict';options.failure('draftConflict');}
 }
 function markRemoved(expectedRevision:string|null){
  if(!active()||!expectedRevision||revision!==expectedRevision||busy&&!reading||halted)return;
  stopForRemoval();
 }
 function stopForRemoval(){
  conflict=true;
  halted=false;attempted=undefined;
  clearTimeout(timer);clearTimeout(retryTimer);retryTimer=undefined;
  emit('removed');
 }
 function acceptRemote(document:AccountDraftDocument):boolean {
  if(document.id!==id||document.status!=='saved'||!document.revision||!document.state||document.cleanupPending)return false;
  const key=stateKey(document.state);
  if(latest&&latest.key!==lastSaved&&latest.key!==key){markConflict();return false;}
  revision=document.revision;
  lastSaved=key;
  latest={state:structuredClone(document.state),key};
  options.updated?.(document);
  emit('saved');
  return true;
 }
 async function refresh():Promise<void>{
  if(!active()||!revision||conflict||!options.transport.load){refreshQueued=false;return;}
  if(busy||suspended){refreshQueued=true;return;}
  refreshQueued=false;
  if(halted){retry();return;}
  busy=true;reading=true;
  try{
   const document=await options.transport.load(id);
   if(!active())return;
   if(document.revision!==revision&&options.beforeRefresh&&!await options.beforeRefresh())return;
   if(!active())return;
   if(suspended){refreshQueued=true;return;}
   if(document.id===id&&document.status==='saved'&&document.backingDraftPresent===false){
    markRemoved(revision);
    return;
   }
   if(document.id!==id||document.status!=='saved'||!document.state||document.cleanupPending)return;
   if(document.revision!==revision)acceptRemote(document);
   else if(!lastSaved){
    lastSaved=stateKey(document.state);
    if(latest?.key===lastSaved)emit('saved');
   }
  }catch(error){
   if(active()&&!suspended&&error instanceof DraftSaveError&&error.code==='draftNotFound')markRemoved(revision);
  }finally{
   reading=false;
   finishActivity();
   schedule();
  }
 }
 function confirm(snapshot:DraftEditorState,document:AccountDraftDocument){
  revision=document.revision;
  const replacements=new Map<string,{blobId:string;size:number}>();
  snapshot.attachments.forEach((file,index)=>{const saved=document.state?.attachments[index];if(saved&&saved.name===file.name)replacements.set(file.blobId,saved);});
  snapshot.inline.forEach(file=>{const saved=document.state?.inline.find(value=>value.cid===file.cid);if(saved)replacements.set(file.blobId,saved);});
  if(latest&&replacements.size>0){
   const state={
    ...latest.state,
    attachments:latest.state.attachments.map(file=>({...file,...pick(replacements.get(file.blobId))})),
    inline:latest.state.inline.map(file=>({...file,...pick(replacements.get(file.blobId))})),
   };
   latest={state,key:stateKey(state)};
  }
  lastSaved=stateKey(document.state);options.saved(snapshot,document);
 }
 function update(state:DraftEditorState):boolean{
  if(!active())return false;
  const key=stateKey(state);
  const confirmed=!!revision&&key===lastSaved&&!conflict&&!halted;
  if(latest?.key===key)return confirmed;
  latest={state:structuredClone(state),key};
  if(!busy&&!halted&&!conflict)emit(key===lastSaved?'saved':'pending');
  if(halted){retry();return false;}
  if(policy.mode!=='periodic'||timer===undefined)schedule();
  return confirmed;
 }
 function configure(value:DraftSavePolicy){policy={mode:value.mode,debounceMs:Math.max(500,Math.min(10000,value.debounceMs)),intervalSecs:Math.max(5,Math.min(3600,value.intervalSecs))};schedule();}
 function resume(document:AccountDraftDocument){
  clearTimeout(timer);clearTimeout(retryTimer);retryTimer=undefined;
  id=document.id;revision=document.revision;
  conflict=false;
  latest=document.state?{state:structuredClone(document.state),key:stateKey(document.state)}:undefined;
  lastSaved=document.status==='saved'?latest?.key??'':'';
  if(document.status==='saved'&&document.backingDraftPresent===false){
   stopForRemoval();
   return;
  }
  halted=document.status==='uncertain'||document.cleanupPending;
  emit(halted?'uncertain':document.status==='saved'?'saved':'error');
  if(halted)retry();
 }
 function dispose(){disposed=true;clearTimeout(timer);clearTimeout(retryTimer);latest=undefined;}
 return {seedUncertain:()=>{halted=true;emit('uncertain');retry();},settled:()=>busy&&!reading?new Promise<void>(resolve=>waiters.push(resolve)):Promise.resolve(),suspend:(value:boolean)=>{suspended=value;if(value){clearTimeout(timer);clearTimeout(retryTimer);retryTimer=undefined;}else{if(refreshQueued)void refresh();schedule();}},seedRevision:(value:string|null,confirmed?:DraftEditorState)=>{revision=value;if(confirmed){const key=stateKey(confirmed);lastSaved=key;latest={state:structuredClone(confirmed),key};emit('saved');}},
  /** The revision this writer would present to the server now: the last confirmed save, or one read back while reconciling. */
  revision:()=>revision,operation:()=>attempted?.operation,update,configure,flush,resume,dispose,refresh,markRemoved,hasConfirmedState:()=>lastSaved!=='',hasPending:()=>!!latest&&latest.key!==lastSaved,isBusy:()=>busy&&!reading};
}
function pick(value:{blobId:string;size:number}|undefined):{blobId?:string;size?:number}{return value?{blobId:value.blobId,size:value.size}:{};}

function stateKey(value:DraftEditorState|undefined):string{
 if(!value)return '';
 const normalized={
  ...value,
  noticeIds:value.noticeIds??[],
  attachPublicKey:value.attachPublicKey??false,
  includeFileHashes:value.includeFileHashes??false,
  attachments:value.attachments.map(file=>({...file,contentType:file.contentType??null})),
 };
 return JSON.stringify(normalized,(_key,entry:unknown)=>entry!==null&&typeof entry==='object'&&!Array.isArray(entry)?Object.fromEntries(Object.entries(entry).sort(([a],[b])=>a.localeCompare(b))):entry);
}
