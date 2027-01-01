import {createEffect} from 'solid-js';
import {linkedAccountsRevision} from '../api/linkedMailboxSession.ts';
import {createIncomingMail,type IncomingMail} from './incomingMail.ts';
import {workspaceMailboxes,readWorkspaceJmap,type WorkspaceMailbox} from '../api/workspaceMail.ts';
import {observePreferenceAccount,preferenceAccountIsCurrent} from '../api/accountPreferenceLifecycle.ts';

/** Inactive owned accounts keep their own change cursor; unread-count increases
 * alone never trigger a notification. Requests use the verified target context. */
export function createFamilyIncomingMail(options:{activeLink:()=>string|null;deliver:(batch:IncomingMail)=>void}):{start:()=>void;stop:()=>void;changed:(link?:string|null,authority?:string)=>void}{
 let active=false,epoch=0,off:(()=>void)|undefined;
 let catalogLoaded=false,catalogLoading=false;
 const entries=new Map<string,{target:WorkspaceMailbox;monitor:ReturnType<typeof createIncomingMail>;abort:AbortController;refresh:()=>void}>();
 function clear():void{epoch++;for(const entry of entries.values()){entry.abort.abort();entry.monitor.stop();}entries.clear();}
 async function load():Promise<void>{
  clear();catalogLoaded=false;catalogLoading=true;const generation=epoch;
  try{
   const targets=await workspaceMailboxes(options.activeLink());
   if(!active||generation!==epoch)return;
   for(const target of targets.filter(target=>!target.current)){
    const abort=new AbortController();
    const current=():boolean=>active&&generation===epoch&&preferenceAccountIsCurrent(target.owner)&&!abort.signal.aborted;
    const jmap=(body:Parameters<typeof readWorkspaceJmap>[1])=>readWorkspaceJmap(target,body,abort.signal);
    // Inactive accounts have no live folder list. The incoming-mail cursor
    // fetches Mailbox/get for unknown folders only when it has new messages
    // to classify. Never gate an empty delta on a full folder inventory.
    const monitor=createIncomingMail({
     owner:()=>target.owner,accountId:()=>target.accountId,client:{jmap},mailboxes:()=>[],
     deliver:batch=>{if(current())options.deliver({...batch,target});},
    });
    const refresh=()=>{if(current())monitor.changed();};
    entries.set(target.linkId??'',{target,monitor,abort,refresh});
    // Queue one catch-up behind the seed. Further invalidations share the
    // cursor's busy/pending loop, including changes during metadata reads.
    monitor.start();refresh();
   }
   catalogLoaded=true;
  }catch{/* No unverified target or stale account is allowed to deliver. */}finally{if(generation===epoch)catalogLoading=false;}
 }
 createEffect(()=>{linkedAccountsRevision();if(active)void load();});
 return {
  start(){if(active)return;active=true;off=observePreferenceAccount(()=>{void load();});},
  stop(){active=false;off?.();off=undefined;clear();},
  changed(link,authority){if(active&&!catalogLoaded&&!catalogLoading&&entries.size===0){void load();return;}for(const entry of entries.values())if((link===undefined||entry.target.linkId===link)&&(!authority||entry.target.storageAuthority===authority))entry.refresh();},
 };
}
