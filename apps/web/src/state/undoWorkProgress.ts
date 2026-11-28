import {observePreferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import {toast} from '../components/toast/toast.ts';
import {t} from '../i18n/index.ts';

export interface UndoWorkGroup {advance:(done:number,failed:number)=>void}
let sequence=0;
export async function withUndoWorkGroup(total:number,run:(group:UndoWorkGroup)=>Promise<void>,current:()=>boolean,parent?:UndoWorkGroup):Promise<void>{
 if(!current())return;
 if(parent){await run(parent);return;}
 const id=`mail-undo-work:${++sequence}`;let done=0,failed=0,closed=false;
 const publish=():void=>{if(!closed&&current())toast.info(t('mail-undo-work-progress',{done,total}),{id,busy:true,persistent:true,duration:Infinity,testId:'mail-undo-progress',onClose:()=>{closed=true;}});};
 publish();const stop=observePreferenceAccount(()=>{if(!current())toast.dismiss(id);});
 try{await run({advance:(completed,refused)=>{done=Math.min(total,done+completed);failed=Math.min(total-done,failed+refused);publish();}});}
 finally{
  stop();
  if(!current())toast.dismiss(id);
  else if(!closed){
   failed=Math.max(failed,total-done);
   const message=failed?done?t('mail-undo-work-partial',{count:done,total,failed}):t('mail-undo-work-failed',{count:total}):t('mail-undo-work-done',{count:done});
   toast[failed?done?'warning':'error':'info'](message,{id,testId:'mail-undo-result'});
  }
 }
}
/** One entry contributes only confirmed restores. A failed entry cannot erase
 * progress already completed by another entry in the same rapid-action group. */
export async function runUndoWork(count:number,run:(report?:(completed:number)=>void)=>Promise<void>,current:()=>boolean,parent?:UndoWorkGroup):Promise<void>{
 await withUndoWorkGroup(count,async group=>{
  let done=0,reported=false;
  const report=(completed:number):void=>{if(!Number.isSafeInteger(completed)||completed<done||completed>count)return;reported=true;group.advance(completed-done,0);done=completed;};
  try{await run(report);if(!reported)report(count);}
  finally{group.advance(0,count-done);}
 },current,parent);
}
