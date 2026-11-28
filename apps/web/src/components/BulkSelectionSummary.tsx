import {createSignal,For,Show,onCleanup} from 'solid-js';
import {useApp} from '../state/context.ts';
import {t,loadCatalog} from '../i18n';
import {Icon} from './Icon.tsx';
import {createMailSelectionActions} from './mailSelectionActions.ts';
import {matchingMessageBusy} from './matchingMessageActions.tsx';
import {createContextMenu,type ContextAction} from './ContextMenu.tsx';
import type {SelectionAction} from './SelectionBar.tsx';
void loadCatalog('properties');void loadCatalog('selection-bar');

/** The large selection view uses the same authorized, configured actions as the list. */
export function BulkSelectionSummary(props:{onCancel:()=>void}){
 const app=useApp(),model=createMailSelectionActions(app),ids=()=>[...app.selectedIds()];
 const [busy,setBusy]=createSignal(false),[items,setItems]=createSignal<ContextAction[]>([]);
 const controller=new AbortController();onCleanup(()=>controller.abort());
 const disabled=()=>busy()||model.busy()||matchingMessageBusy();
 const menu=createContextMenu({label:()=>t('selection-bar-more'),scope:()=>JSON.stringify([app.accountId(),app.selectedMailboxId(),app.searchActive(),app.search?.(),ids()]),actions:items,onError:()=>app.showToast('error',t('mail-bulk-transfer-failed'))});
 const convert=(action:SelectionAction):ContextAction=>({id:action.id,label:action.label,icon:action.icon,disabled:disabled()||action.disabled===true,...(action.menu?{children:action.menu()}:{}),run:()=>action.run?.()});
 function activate(action:SelectionAction,button:HTMLButtonElement):void{if(disabled()||action.disabled)return;if(action.menu){setItems(action.menu());menu.openBelow(button);}else void action.run?.();}
 async function selectMatching():Promise<void>{
  if(disabled())return;setBusy(true);
  try{const snapshot=await app.captureMatchingMessages(controller.signal);await snapshot.verify(controller.signal);if(snapshot.current())app.setSelection(snapshot.messages.map(message=>message.id),snapshot.messages);}
  catch{if(!controller.signal.aborted)app.showToast('error',t('mail-select-all-failed'));}
  finally{if(!controller.signal.aborted)setBusy(false);}
 }
 const quick=()=>model.actions().filter(action=>action.placement!=='more'),more=()=>model.actions().filter(action=>action.placement==='more');
 return <div class="bulk-selection-summary" data-testid="bulk-selection-summary">
  <h2>{t('mail-bulk-selected',{count:ids().length})}</h2>
  <button type="button" class="btn btn--ghost" disabled={disabled()} onClick={()=>void selectMatching()}>{app.searchActive()?t('mail-bulk-select-matching'):t('mail-bulk-select-folder',{folder:app.mailboxes().find(box=>box.id===app.selectedMailboxId())?.name??''})}</button>
  <fieldset class="bulk-selection-actions" disabled={disabled()}><For each={quick()}>{action=><button type="button" class="btn" data-testid={action.testId} disabled={action.disabled} onClick={event=>activate(action,event.currentTarget)}><Icon name={action.icon}/>{action.label}</button>}</For>
   <Show when={more().length}><button type="button" class="btn btn--ghost" aria-haspopup="menu" onClick={event=>{setItems(more().map(convert));menu.openBelow(event.currentTarget);}}><Icon name="more"/>{t('selection-bar-more')}</button></Show>
  </fieldset>
  <button type="button" class="btn btn--ghost" onClick={()=>{controller.abort();app.clearSelection();props.onCancel();}}>{t('mail-cancel')}</button>
  {menu.menu()}
 </div>;
}
