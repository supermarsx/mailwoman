import {folderViewValue,folderViewStyle} from './folderViewPreferences.ts';
import {groupMessageRows} from './messageGrouping.ts';
import {messageTimeZone} from './TimeHelpers.tsx';
import {createEffect,on,createMemo,createSignal,For,onCleanup,onMount,Show,untrack,type JSX} from 'solid-js';
import {SelectionBar,type SelectionAction} from './SelectionBar.tsx';
import {ReaderReplyState} from './ReplyState.tsx';
import {createReplyDraftGroups} from './compose/replyDrafts.ts';
import {ConfirmDialog} from '../screens/Admin/shell/ConfirmDialog.tsx';
import * as barCss from './selectionBar.css.ts';
import {useApp} from '../state/context.ts';
import {spamFolderHidden} from '../state/mailFeatures.ts';
import {createConfiguredClient} from '../api/transport.ts';
import {createFolderView} from './folderView.ts';
import {AsyncError,AsyncPending} from './AsyncState.tsx';
import {createInitialSync} from './initialSync.ts';
import {MessageRowContent} from './MessageList.tsx';
import * as rowCss from './messageRow.css.ts';
import * as bulkCss from './bulkBar.css.ts';
import {modifierSelectionEnabled} from './mailInteractions.ts';
import {useActions} from '../keymap/index.ts';
import {preferenceAccount,preferenceAccountIsCurrent} from '../api/accountPreferenceLifecycle.ts';
import {mutateFolderMessages,type FolderMutation} from './folderMutations.ts';
import {startTrashJob} from './emptyTrashJob.ts';
import {permanentDeletePolicy} from './properties/policy.ts';
import {EmptyFolderDialog,useCanEmpty,useEmptyAbility} from './EmptyFolderDialog.tsx';
import {RenameFolderDialog,useCanRename,useRenameContext} from './RenameFolder.tsx';
import {loadCatalog,t} from '../i18n/index.ts';
import type {Email} from '../api/jmap-types.ts';
import * as css from './folderPane.css.ts';
import {ACTION_ICONS} from '../actionIcons.ts';
import {Icon} from './Icon.tsx';

export function FolderPane(props:{onOpenReplyDraft?:(id:string)=>void;mailboxId:string;active:boolean;selecting?:boolean;onSelectionModeChange?:(enabled:boolean)=>void;/** Shown beside a message opened from it (t51): next/previous still walk this list. */companion?:boolean;onOpen:(id:string)=>void;registerRefresh?:(refresh:()=>void)=>void;beforeGlobalAction?:()=>void}):JSX.Element{
 const app=useApp();
 const replyDrafts=createReplyDraftGroups(app.accountId);
 const owner=preferenceAccount(),client=createConfiguredClient(),controller=new AbortController();
 const box=()=>app.mailboxes().find(value=>value.id===props.mailboxId);
 const view=createFolderView(client,props.mailboxId,()=>!!box());
 const manualRefresh=async()=>{await view.load(view.position(),{upstream:true,upstreamMailboxId:box()?.mailwomanSearchQuery===undefined?props.mailboxId:null});if(view.current()&&!view.loading())app.showToast(view.error()?'error':'success',t(view.error()?'mail-context-failed':'mail-folder-check-complete'));};
 const sync=createInitialSync(()=>props.mailboxId,()=>view.load(view.position()));
 const [busy,setBusy]=createSignal(false),[result,setResult]=createSignal(''),[failed,setFailed]=createSignal(false);
 const [confirmDelete,setConfirmDelete]=createSignal<{ids:string[];final:boolean}|null>(null);
 const emptyAbility=useEmptyAbility(),canEmpty=useCanEmpty();const [emptying,setEmptying]=createSignal(false);
 const renameContext=useRenameContext(),canRename=useCanRename();const [renaming,setRenaming]=createSignal(false);let renameButton:HTMLButtonElement|undefined;
 let refreshTimer:ReturnType<typeof setTimeout>|undefined,dirty=false;
 const admitted=()=>!!owner&&preferenceAccountIsCurrent(owner)&&view.current();
 const disabled=()=>busy()||view.loading()||!admitted();
 const role=(name:string)=>app.mailboxes().find(folder=>folder.role===name&&folder.mailwomanSearchQuery===undefined);
 const targets=()=>{const selected=[...view.selection()];if(selected.length)return selected;const focused=viewport?.ownerDocument.activeElement as HTMLElement|null;const id=focused?.closest<HTMLElement>('[data-folder-message]')?.dataset['folderMessage'];return id&&view.messages().some(email=>email.id===id)?[id]:[];};
 async function reconcile(){dirty=false;await Promise.allSettled([view.load(),app.refreshFolders()]);}
 async function run(operation:FolderMutation,ids=targets()):Promise<void>{
  if(disabled()||!ids.length||!owner)return;
  setBusy(true);setResult('');setFailed(false);
  try{
   const outcome=await mutateFolderMessages(client,{accountId:owner.id,mailboxId:props.mailboxId,virtual:box()?.mailwomanSearchQuery!==undefined,ids,operation,current:admitted,signal:controller.signal});
   if(!admitted())return;
   const clearMove=operation.kind==='move'&&outcome.updated.length>0;
   view.retainSelection(clearMove?[]:[...outcome.refused,...outcome.uncertain]);
   if(clearMove)props.onSelectionModeChange?.(false);
   setFailed(outcome.refused.length>0||outcome.uncertain.length>0);
   setResult(t('folder-tabs-result',{updated:outcome.updated.length,refused:outcome.refused.length,skipped:outcome.skipped.length,uncertain:outcome.uncertain.length}));
  }catch{if(admitted()){setFailed(true);setResult(t('folder-tabs-mutation-error'));}}
  finally{if(admitted()){await reconcile();if(admitted())setBusy(false);}}
 }
 function remove():void{
  const ids=targets();if(disabled()||!ids.length)return;
  if(box()?.role==='trash'){
   if(permanentDeletePolicy()==='deny'){app.showToast('error',t('props-delete-denied'));return;}
   props.beforeGlobalAction?.();setConfirmDelete({ids:[...ids],final:false});return;
  }
  const trash=role('trash');if(trash)void run({kind:'move',target:trash.id},ids);
 }
 function confirmPermanent():void{
  const request=confirmDelete();if(!request||!owner||disabled()||box()?.role!=='trash')return;
  const policy=permanentDeletePolicy();
  if(policy==='deny'){setConfirmDelete(null);app.showToast('error',t('props-delete-denied'));return;}
  if(policy==='confirm-twice'&&!request.final){setConfirmDelete({...request,final:true});return;}
  if(startTrashJob(client,{accountId:owner.id,mailboxId:props.mailboxId,ids:request.ids,more:false},{current:admitted,clearSelection:()=>view.retainSelection([]),refresh:async()=>{await reconcile();if(admitted())setBusy(false);}})){setBusy(true);setConfirmDelete(null);}
 }
 // The floating selection bar (t58): the same non-modal bar as the message list, with this pane's own actions.
 const barActions=():SelectionAction[]=>{
  const off=disabled(),out:SelectionAction[]=[
   {id:'read',label:t('mail-mark-read'),icon:'mailRead',disabled:off,run:()=>run({kind:'read',read:true})},
   {id:'unread',label:t('mail-mark-unread'),icon:ACTION_ICONS.markUnread,disabled:off,run:()=>run({kind:'read',read:false})},
  ];
  const archive=role('archive');if(archive)out.push({id:'archive',label:t('mail-archive'),icon:ACTION_ICONS.archive,disabled:off,run:()=>run({kind:'move',target:archive.id})});
  if(box()?.role==='trash'||role('trash'))out.push({id:'delete',label:t(box()?.role==='trash'?'mail-trash-permanent':'mail-delete'),icon:'delete',disabled:off,run:remove});
  out.push({id:'move',label:t('selection-bar-move'),icon:ACTION_ICONS.moveTo,testId:'folder-bulk-move',disabled:off,menu:()=>app.mailboxes().filter(folder=>folder.id!==props.mailboxId&&folder.mailwomanSearchQuery===undefined&&!spamFolderHidden(folder)).map(folder=>({id:`move:${folder.id}`,label:folder.name,icon:'folder' as const,run:()=>run({kind:'move',target:folder.id})}))});
  return out;
 };
 function focusList():void{const rows=viewport?.querySelectorAll<HTMLButtonElement>('[data-folder-message]');if(!rows?.length)return;const last=[...view.selection()].at(-1);([...rows].find(row=>row.dataset['folderMessage']===last)??rows[0])?.focus();}
 onCleanup(()=>{controller.abort();if(refreshTimer)clearTimeout(refreshTimer);});
 onMount(()=>{const stop=app.onRealtimeChange?.(change=>{if(!admitted()||app.linkedMailboxId?.())return;const types=change.changed[owner!.id];if(!types?.Email&&!types?.Mailbox)return;dirty=true;if(refreshTimer)clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>{if(props.active&&!disabled()){dirty=false;void view.load();}},250);});if(stop)onCleanup(stop);});
 // Rows keyed by message id, not by object (t51, as t44 did for MessageList):
 // every reload builds new message objects, and keying by reference remounted
 // every row, so the focused row left the document and focus fell to <body>.
 const grouping=createMemo(()=>groupMessageRows(view.messages(),new Set(),folderViewValue('group',props.mailboxId) as import('./messageOrder.ts').MessageListGroup,72,messageTimeZone(),false));
 const headerAt=(index:number)=>grouping().headers.find(header=>header.index===index);
 createEffect(on(()=>JSON.stringify([folderViewValue('sort',props.mailboxId),folderViewValue('group',props.mailboxId),folderViewValue('filter',props.mailboxId),folderViewValue('filterQuery',props.mailboxId)]),()=>{if(props.active)void view.load(0);},{defer:true}));
 const rowById=createMemo(()=>new Map(view.messages().map(email=>[email.id,email])));
 const rowIds=createMemo(()=>view.messages().map(email=>email.id),undefined,{equals:(a,b)=>a.length===b.length&&a.every((id,i)=>id===b[i])});
 let viewport:HTMLDivElement|undefined;
 let previouslySelecting=props.selecting===true;
 createEffect(()=>{const selecting=props.selecting===true;if(previouslySelecting&&!selecting)view.retainSelection([]);previouslySelecting=selecting;});
 let previouslyActive=props.active;
 onMount(()=>{props.registerRefresh?.(()=>{if(!disabled())void manualRefresh();});void loadCatalog('folder-tabs');void loadCatalog('empty-folder');void loadCatalog('rename-folder');void loadCatalog('selection-bar');void loadCatalog('properties');renameContext();void view.load();});
 createEffect(()=>{if(props.active&&viewport)viewport.scrollTop=view.scroll();});
 createEffect(()=>{const active=props.active;if(active&&!previouslyActive)untrack(()=>{if(!disabled())void view.load();});previouslyActive=active;});
 createEffect(()=>{if(props.active&&!busy()&&dirty){dirty=false;void view.load();}});
 function step(delta:number):boolean{
  if(!(props.active||props.companion)||!view.current())return false;
  if(disabled())return true;
  const rows=view.messages();if(!rows.length)return true;
  const selected=[...view.selection()].at(-1),index=rows.findIndex(row=>row.id===selected);
  const row=rows[index<0?(delta>0?0:rows.length-1):Math.max(0,Math.min(rows.length-1,index+delta))];
  if(row){view.select(row.id);props.onOpen(row.id);}return true;
 }
 useActions({next:()=>step(1),previous:()=>step(-1),refresh:()=>{if(!props.active)return false;if(!disabled())void manualRefresh();return true;},trash:()=>{if(!props.active)return false;remove();return true;},markRead:()=>{if(!props.active)return false;void run({kind:'read',read:true});return true;},markUnread:()=>{if(!props.active)return false;void run({kind:'read',read:false});return true;},archive:()=>{if(!props.active)return false;const archive=role('archive');if(archive)void run({kind:'move',target:archive.id});return true;}});
 function key(event:KeyboardEvent,id:string){
  const rows=viewport?.querySelectorAll<HTMLButtonElement>('[data-folder-message]');if(!rows)return;
  const at=[...rows].findIndex(row=>row.dataset['folderMessage']===id);
  if(event.key==='Escape'&&view.selection().size>0){event.preventDefault();view.retainSelection([]);return;}
  const next=event.key==='ArrowDown'?at+1:event.key==='ArrowUp'?at-1:event.key==='Home'?0:event.key==='End'?rows.length-1:null;
  if(next!==null){event.preventDefault();const target=rows[Math.max(0,Math.min(rows.length-1,next))];target?.focus();if(modifierSelectionEnabled()&&event.shiftKey&&target?.dataset['folderMessage'])view.select(target.dataset['folderMessage'],true);}
 }
 return <div class={`${css.pane} list`} style={folderViewStyle(app.density(),props.mailboxId)} data-list-style={folderViewValue('style',props.mailboxId)} data-view-highlight={folderViewValue('highlight',props.mailboxId)}>
  <header class={css.headingBar}>
   <h2 class={css.title} title={box()?.name}>{box()?.name??t('folder-tabs-unavailable')}</h2>
   <div class={css.actions}>
    <button type="button" class={`btn btn--ghost ${css.button}`} disabled={disabled()} onClick={()=>void manualRefresh()}><Icon name="refresh"/>{t('folder-tabs-refresh')}</button>
    <button type="button" class={`btn btn--ghost ${css.button}`} disabled={disabled()||!view.messages().length} onClick={view.selectAll}><Icon name="bulkSelect"/>{t('folder-tabs-select-page')}</button>
    <Show when={box()&&canRename(box()!)}><button ref={renameButton} type="button" class={`btn btn--ghost ${css.button}`} disabled={!admitted()} onClick={()=>setRenaming(true)}><Icon name="edit"/>{t('rename-folder-action')}</button></Show>
    <Show when={box()&&canEmpty(box()!)}><button type="button" class={`btn btn--ghost ${css.button}`} disabled={disabled()} onClick={()=>setEmptying(true)}><Icon name="emptyFolder"/>{t('empty-folder-action')}</button></Show>
   </div>
  </header>
  <Show when={renaming()&&box()&&renameContext()}>{context=><RenameFolderDialog box={box()!} context={context()} {...(viewport?.ownerDocument&&viewport.ownerDocument!==document?{mount:viewport.ownerDocument.body}:{})} onClose={()=>{setRenaming(false);queueMicrotask(()=>renameButton?.focus());}}/>}</Show>
  <Show when={emptying()&&box()&&emptyAbility()}>{ability=><EmptyFolderDialog box={box()!} ability={ability()} onClose={()=>setEmptying(false)} onEmptied={()=>{view.retainSelection([]);void reconcile();}}/>}</Show>
  <Show when={confirmDelete()} keyed>{request=><ConfirmDialog open title={t(request.final?'props-delete-confirm2-title':'folder-tabs-permanent-title')} body={request.final?t('props-delete-confirm2-body'):t('folder-tabs-permanent-confirm',{count:request.ids.length})} confirmLabel={t(!request.final&&permanentDeletePolicy()==='confirm-twice'?'props-delete-continue':'mail-trash-permanent')} cancelLabel={t('folder-tabs-cancel')} mount={viewport?.ownerDocument.body} onCancel={()=>setConfirmDelete(null)} onConfirm={confirmPermanent}/>}</Show>
  <Show when={result()}><p role={failed()?'alert':'status'}>{result()}</p></Show>
  <Show when={view.error()}><p role="alert">{t('folder-tabs-error')}</p></Show>
  <Show when={view.messages().length===0&&(view.loading()||(!view.error()&&sync.pending()))}><AsyncPending variant="list" quiet message={t('mail-loading')} bounded={!sync.pending()}/></Show>
  <Show when={!view.loading()&&!view.error()&&view.messages().length===0&&sync.failed()}><AsyncError message={t('mail-initial-sync-error')} detail={t('mail-initial-sync-error-help')} onRetry={()=>sync.retry()}/></Show>
  <div class={barCss.paneBody}>
  <div class={css.viewport} classList={{[barCss.listInset]:view.selection().size>0}} ref={viewport} onScroll={event=>view.setScroll(event.currentTarget.scrollTop)}>
   <ul class={css.list} aria-label={box()?.name??t('folder-tabs-unavailable')} aria-busy={view.loading()||(view.messages().length===0&&sync.pending())}>
    <For each={rowIds()}>{(id,index)=>{let last=rowById().get(id)!;const email=():Email=>{const found=rowById().get(id);if(found)last=found;return last;};return <><Show when={headerAt(index())}>{header=><li class={css.confirmation}>{header().label} · {header().count}</li>}</Show><li class={css.row} data-selected={view.selection().has(id)} data-unread={!email().keywords?.['$seen']}>
     <input type="checkbox" disabled={busy()} checked={view.selection().has(id)} aria-label={t('folder-tabs-select',{subject:email().subject??''})} onChange={()=>view.select(id,false,true)}/>
     <button type="button" disabled={busy()} class={`list__row ${rowCss.row} ${css.message}`} classList={{'list__row--unread':!email().keywords?.['$seen'],'list__row--selected':view.selection().has(id),[bulkCss.selectedRow]:view.selection().has(id)}} data-folder-message={id} onKeyDown={event=>key(event,id)} onClick={event=>{const extend=modifierSelectionEnabled()&&event.shiftKey,toggle=modifierSelectionEnabled()&&(event.ctrlKey||event.metaKey);view.select(id,extend,toggle||props.selecting===true);if(!props.selecting&&!extend&&!toggle&&view.current())props.onOpen(id);}}>
      <MessageRowContent folderId={props.mailboxId} email={email()} selected={view.selection().has(id)} replyDraft={replyDrafts().get(id)?.[0]}/>
     </button>
     <Show when={replyDrafts().get(id)&&props.onOpenReplyDraft}><ReaderReplyState compact drafts={replyDrafts().get(id)} onOpen={props.onOpenReplyDraft}/></Show>
    </li></>;}}</For>
   </ul>
   <Show when={!view.loading()&&!view.error()&&view.messages().length===0&&!sync.pending()&&!sync.failed()}><p>{t('folder-tabs-empty')}</p></Show>
  </div>
  <SelectionBar count={view.selection().size} total={view.messages().length} selectAll={view.selectAll} clear={()=>{view.retainSelection([]);props.onSelectionModeChange?.(false);}} actions={barActions()} busy={busy()} returnFocus={focusList} scope={`${props.mailboxId}:${view.position()}`}/>
  </div>
  <footer class={css.footer}>
   <div class={css.pagination}>
    <button type="button" class={`btn ${css.pageButton}`} aria-label={t('folder-tabs-previous')} title={t('folder-tabs-previous')} disabled={disabled()||view.position()===0} onClick={()=>void view.load(Math.max(0,view.position()-100))}><Icon name="chevronLeft"/></button>
    <button type="button" class={`btn ${css.pageButton}`} aria-label={t('folder-tabs-next')} title={t('folder-tabs-next')} disabled={disabled()||(view.total()===null?view.messages().length<100:view.position()+view.messages().length>=view.total()!)} onClick={()=>void view.load(view.position()+100)}><Icon name="chevron"/></button>
   </div>
   <span role="status" class={css.status}>{t('folder-tabs-position',{start:view.messages().length?view.position()+1:0,end:view.position()+view.messages().length,total:view.total()??'?',selected:view.selection().size})}</span>
  </footer>
 </div>;
}
