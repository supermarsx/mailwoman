import { uuidv7 } from '../platform/uuid.ts';
import {createSignal,onCleanup,type JSX} from 'solid-js';
import {observePreferenceAccount,preferenceAccount,preferenceAccountIsCurrent,type PreferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import type {AppState} from '../state/store.ts';
import type {MatchingMessageAction,MatchingMessageSnapshot} from '../state/slices/mail.ts';
import {BULK_ACTION_LABELS,type BulkActionId} from '../state/bulkActionLayout.ts';
import {smartArchivePolicy} from '../state/smartArchive.ts';
import {mailFeature} from '../state/mailFeatures.ts';
import {isNativeAuth} from '../api/serverAddress.ts';
import {downloadMatchingMessages} from '../api/matchingMessageExport.ts';
import {ConfirmDialog} from '../screens/Admin/shell/ConfirmDialog.tsx';
import {toast} from './toast/toast.ts';
import {t,loadCatalog} from '../i18n';
import type {SelectionAction} from './SelectionBar.tsx';
void loadCatalog('mail');void loadCatalog('common');
type Preset=MatchingMessageAction|'download';
interface Task {owner:PreferenceAccount;cancel:()=>void}
const [task,setTask]=createSignal<Task>();
export const matchingMessageBusy=():boolean=>!!task();
observePreferenceAccount(()=>{const active=task();if(active&&!preferenceAccountIsCurrent(active.owner)){active.cancel();setTask(undefined);}});

/** One job spans the immutable complete query, independent of the visible list window. */
export function createMatchingMessageActions(app:AppState){
 const [review,setReview]=createSignal<{action:Preset;snapshot:MatchingMessageSnapshot;scope:string}|null>(null);
 let controller:AbortController|undefined,resolveReview:((value:boolean)=>void)|undefined;
 const answer=(value:boolean)=>{setReview(null);resolveReview?.(value);resolveReview=undefined;};
 const label=(action:Preset)=>t(BULK_ACTION_LABELS[`all-${action}` as BulkActionId]);
 onCleanup(()=>{controller?.abort();answer(false);});
 async function run(action:Preset):Promise<void>{
  const owner=preferenceAccount();if(!owner||matchingMessageBusy()||app.accountId()!==owner.id)return;
  const abort=new AbortController();controller=abort;
  const mine:Task={owner,cancel:()=>{abort.abort();answer(false);}};setTask(mine);
  const id=`bulk-matching:${owner.id}:${uuidv7()}`;
  const scope=app.searchActive()?t('mail-bulk-matching-search',{query:app.search()}):t('mail-bulk-matching-folder',{folder:app.mailboxes().find(box=>box.id===app.selectedMailboxId())?.name??''});
  let total=0,processed=0,completed=0,started=false,cancelled=false;
  const current=()=>preferenceAccountIsCurrent(owner)&&app.accountId()===owner.id;
  const progress=(message:string)=>toast.info(message,{id,busy:true,duration:Infinity,testId:'bulk-matching-progress',action:{label:t('mail-bulk-all-cancel'),run:mine.cancel}});
  try{
   progress(t('mail-bulk-all-prepare',{count:0}));
   const snapshot=await app.captureMatchingMessages(abort.signal,count=>progress(t('mail-bulk-all-prepare',{count})));
   total=snapshot.messages.length;if(!total){toast.info(t('mail-bulk-all-no-results'),{id});return;}
   if(action==='delete'||action==='spam'){
    const allowed=await new Promise<boolean>(resolve=>{resolveReview=resolve;setReview({action,snapshot,scope});});
    if(!allowed){toast.dismiss(id);return;}
   }
   await snapshot.verify(abort.signal);
   if(action==='download'){
    await downloadMatchingMessages(snapshot.messages.map(message=>message.id),snapshot.current,abort.signal);
    if(current())toast.success(t('mail-bulk-all-download-started',{count:total}),{id});return;
   }
   started=true;
   for(let offset=0;offset<total;offset+=100){
    if(abort.signal.aborted||!snapshot.current()){cancelled=true;break;}
    const batch=snapshot.messages.slice(offset,offset+100);
    const accepted=await app.applyMatchingMessageBatch(action,batch);
    if(!current())return;
    processed+=batch.length;completed+=accepted.length;
    progress(t('mail-bulk-all-running',{action:label(action),done:processed,total}));
   }
   if(!current())return;
   if(cancelled||abort.signal.aborted)toast.info(t('mail-bulk-all-cancelled',{action:label(action),done:processed,total}),{id});
   else {const text=t('mail-bulk-all-result',{action:label(action),done:completed,failed:total-completed});if(completed===total)toast.success(text,{id});else toast.warning(text,{id});}
  }catch{
   if(!current()){toast.dismiss(id);return;}
   if(abort.signal.aborted)toast.info(t('mail-bulk-all-cancelled',{action:label(action),done:processed,total}),{id});
   else toast.error(t(started?'mail-bulk-all-result':action==='download'?'mail-bulk-all-download-failed':'mail-bulk-all-changed',started?{action:label(action),done:completed,failed:total-completed}:{}),{id});
  }finally{answer(false);if(controller===abort)controller=undefined;if(task()===mine)setTask(undefined);}
 }
 const actions=():SelectionAction[]=>{
  const out:SelectionAction[]=[];
  const add=(action:Preset,icon:SelectionAction['icon'])=>out.push({id:`all-${action}`,label:label(action),icon,requiresSelection:false,testId:`bulk-all-${action}`,run:()=>run(action)});
  const writable=(role:string)=>app.mailboxes().some(box=>box.role===role&&box.myRights?.mayAddItems!==false);
  if(writable('archive'))add('archive','archive');
  if(smartArchivePolicy().enabled)add('smart-archive','smartArchive');
  if(writable('trash'))add('delete','delete');
  if(mailFeature('allowDownload')){add('download','download');if(isNativeAuth())Object.assign(out[out.length-1]!,{disabled:true,title:t('mail-bulk-all-download-native')});}
  add('read','mailRead');add('unread','mail');
  if(mailFeature('showSpam')&&writable('junk'))add('spam','spam');
  return out;
 };
 const dialogs=():JSX.Element=><ConfirmDialog open={review()!==null} title={t('mail-bulk-all-confirm-title')} body={review()?t('mail-bulk-all-confirm-body',{action:label(review()!.action),count:review()!.snapshot.messages.length,scope:review()!.scope}):''} confirmLabel={t('mail-bulk-all-confirm',{count:review()?.snapshot.messages.length??0})} danger onConfirm={()=>answer(true)} onCancel={()=>answer(false)}/>;
 return {actions,dialogs};
}
