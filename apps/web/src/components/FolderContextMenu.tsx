import {CreateFolderDialog,CleanupFolderDialog} from './FolderMaintenance.tsx';
import {assign} from 'solid-js/web';
import {createMemo,createRenderEffect,createSignal,getOwner,onCleanup,onMount,runWithOwner,Show,type JSX} from 'solid-js';
import {useApp} from '../state/context.ts';
import {accountUiPreferences,setAccountUiPreferences} from '../api/accountPreferences.ts';
import {observePreferenceAccount,preferenceAccount,preferenceAccountIsCurrent} from '../api/accountPreferenceLifecycle.ts';
import type {Mailbox} from '../api/jmap-types.ts';
import {loadCatalog,t} from '../i18n';
import {EmptyFolderDialog,useCanEmpty,useEmptyAbility} from './EmptyFolderDialog.tsx';
import {createContextMenu,type ContextAction} from './ContextMenu.tsx';
import {ACTION_ICONS} from '../actionIcons.ts';
import {FolderRenameField,prefersRenameDialog,RenameFolderDialog,useCanRename,useRenameContext} from './RenameFolder.tsx';
import {DeleteFolderDialog} from './DeleteFolder.tsx';
import {canDeleteFolder} from '../api/deleteFolder.ts';
import {canDeleteTree} from '../api/folderStructure.ts';
import {createConfiguredClient} from '../api/transport.ts';
import {orderedFolders} from '../screens/Settings/folderPreferenceModel.ts';
import {descendantsOf,isSystemFolder,moveWithinSiblings,rolledUnread,siblingsOf,sortKey} from './folderTree.ts';
import {folderActivity,loadFolderActivity} from './folderActivity.ts';
import {folderOrderLockAction,folderPositionLockAction,folderSortAction} from './folderSortAction.ts';
import type {FolderLayout} from './folderLayout.ts';
import {placementForKey} from './folderDnd.ts';
import {folderLayoutPolicy} from './folderPolicy.ts';
import {runMarkAllRead} from './folderOps.ts';
import {DeleteTreeDialog,TransferDialog} from './FolderBulkDialogs.tsx';
import {useActions} from '../keymap/index.ts';
import * as renameCss from './renameFolder.css.ts';
import * as css from './contextMenu.css.ts';
import * as dndCss from './folderDnd.css.ts';
import {Icon} from './Icon.tsx';
import {isPropertiesShortcut,openFolderProperties} from './properties/host.tsx';
import {folderDialogEnabled} from './properties/policy.ts';
// i18n: the ids this file shows live in these catalogs, which load with it.
void loadCatalog('folder-dnd'); void loadCatalog('properties');
void loadCatalog('folder-select');void loadCatalog('folder-tabs');void loadCatalog('empty-folder');
void loadCatalog('retention');void loadCatalog('rename-folder');
export function FolderContextMenu(props:{box:Mailbox;layout?:FolderLayout;/** ARIA tree attributes for the row (role, level, selected, expanded, roving tabindex), spread on the row element. */treeItem?:Record<string,string|number|boolean|undefined>;children:JSX.Element;onOpen:()=>void;onOpenTab?:()=>void;onHidden?:()=>void;onSettings:()=>void;/** Opens Settings > Retention with a rule started for this folder. */onRetention?:()=>void;onShare:()=>void;canShare:()=>boolean;onProbe:()=>void;/** Nesting level in the folder tree (0: top). */depth?:number;/** Folders picked with the marquee; a menu opened on one of several offers bulk actions. */selection?:()=>ReadonlySet<string>;/** Drag-and-drop binding of the row (the shared folder arrangement). */dnd?:{rowProps:(id:string)=>Record<string,unknown>;dropVars:(id:string)=>Record<string,string>};/** Why the folder cannot be dragged, shown as a tooltip on the row. */lockHint?:()=>string|undefined;/** Opens the Move-to dialog of the folder arrangement; absent when arranging is off. */onArrange?:()=>void}):JSX.Element {
 const app=useApp(),ability=useEmptyAbility(),renameContext=useRenameContext();
 const snapshotOnly=()=>!app.folderTreeVerified();
 let row:HTMLDivElement|undefined;
 // Keep the ARIA and drag bindings independent. A combined JSX spread proxies
 // all props (including children) whenever focus, selection or a drop changes.
 const dragProps=createMemo(()=>props.dnd?.rowProps(props.box.id));
 function bindRow(element:HTMLDivElement):void {
  row=element;
  const previousTree={},previousDrag={};
  createRenderEffect(()=>assign(element,props.treeItem,false,true,previousTree,true));
  createRenderEffect(()=>assign(element,dragProps(),false,true,previousDrag,true));
 }
 // Preload the same abilities for immediate keyboard and pointer access. The
 // expensive action state belongs only to rows the user interacts with.
 onMount(()=>{ability();renameContext();});
 const owner=getOwner();
 const [actions,setActions]=createSignal<ReturnType<typeof createFolderActions>>();
 function activate(){
  const current=actions();
  if(current)return current;
  // Event handlers run outside Solid's owner. Tie dialogs, menu effects and
  // shortcut registrations to this row, including when its account switches.
  const next=runWithOwner(owner,createFolderActions)!;
  setActions(next);
  return next;
 }
 function onKeyDown(event:KeyboardEvent):void {
  if(actions()?.renaming()==='inline')return;
  if(event.key==='ContextMenu'||(event.shiftKey&&event.key==='F10')){
   props.onProbe();
   activate().context.keydown(event);
  }else if(!snapshotOnly()&&isPropertiesShortcut(event)&&folderDialogEnabled()&&row?.contains(document.activeElement)){
   const box=app.mailboxes().find(value=>value.id===props.box.id);
   if(box){event.preventDefault();openFolderProperties(box);}
  }
 }
 function createFolderActions(){
 const client=createConfiguredClient();
 const [creating,setCreating]=createSignal(false),[cleaning,setCleaning]=createSignal(false);
 const [empty,setEmpty]=createSignal(false),[deleting,setDeleting]=createSignal(false),[deletingTree,setDeletingTree]=createSignal(false),[transfer,setTransfer]=createSignal<'copy'|'move'|null>(null);
 const canEmpty=useCanEmpty(),canRename=useCanRename();
 const [renaming,setRenaming]=createSignal<'inline'|'dialog'|null>(null);
 // Rename (t65): inline in the list, a modal on phones and in the compact rail.
 function startRename():void {const box=app.mailboxes().find(value=>value.id===props.box.id);if(snapshotOnly()||!box||!canRename(box)||renaming())return;setRenaming(prefersRenameDialog(row)?'dialog':'inline');}
 function endRename():void {setRenaming(null);queueMicrotask(()=>row?.querySelector<HTMLElement>('.sidebar__box')?.focus());}
 // F2 on a focused folder; every other surface declines so the key does what it did.
 useActions({renameFolder:()=>{if(snapshotOnly()||!row||!row.contains(document.activeElement)||renaming())return false;const box=app.mailboxes().find(value=>value.id===props.box.id);if(!box||!canRename(box))return false;startRename();return true;}});
 async function selectThen(run:()=>void):Promise<void>{const owner=preferenceAccount();if(!owner)return;await app.selectMailbox(props.box.id);if(preferenceAccountIsCurrent(owner)&&app.selectedMailboxId()===props.box.id)run();}
 function loadActivity():void {const owner=preferenceAccount(),accountId=app.accountId();if(!owner||!accountId)return;void loadFolderActivity(client,accountId,app.mailboxes().filter(value=>!value.role&&value.mailwomanSearchQuery===undefined).map(value=>value.id),()=>preferenceAccountIsCurrent(owner)&&app.accountId()===accountId);}
 const context=createContextMenu({preferenceKey:'folder',label:()=>props.box.name,scope:()=>`${app.accountId()}:${preferenceAccount()?.generation}:${props.box.id}`,actions:()=>{
  const owner=preferenceAccount();if(!owner||owner.id!==app.accountId())return [];
  const box=app.mailboxes().find(value=>value.id===props.box.id);if(!box)return [];
  const rows:ContextAction[]=[{id:'open',label:t('mail-context-open-folder'),icon:'folder',run:props.onOpen}];
  if(props.onOpenTab)rows.push({id:'open-tab',label:t('folder-tabs-open'),icon:ACTION_ICONS.openFolderTab,run:props.onOpenTab});
  if(snapshotOnly())return rows;
  const pinned=accountUiPreferences().folderPinned??[],starred=accountUiPreferences().folderStarred??[];
  const boxes=app.mailboxes(),subs=descendantsOf(boxes,box.id),system=isSystemFolder(box),ability=renameContext();
  const canArrange=!!props.onArrange&&!system&&(!props.layout||props.layout.lockReason(box.id)===null);
  // Several folders picked with the marquee: mark all of them read at once.
  {const picked=props.selection?.()??new Set<string>();
   if(picked.size>1&&picked.has(box.id)){
    const chosen=boxes.filter(value=>picked.has(value.id)),blocked=chosen.every(value=>value.myRights?.maySetSeen===false||value.mailwomanSearchQuery!==undefined),idle=chosen.every(value=>value.unreadEmails===0);
    rows.push({id:'mark-read-selected',label:t('folder-select-mark-read',{count:chosen.length}),icon:ACTION_ICONS.markSelectedFoldersRead,disabled:blocked||idle,run:()=>{const account=preferenceAccount(),accountId=app.accountId();if(!account||!accountId||account.id!==accountId)return;void runMarkAllRead({app,client,accountId,current:()=>preferenceAccountIsCurrent(account)&&app.accountId()===accountId},t('folder-select-count',{count:chosen.length}),chosen.filter(value=>value.myRights?.maySetSeen!==false&&value.mailwomanSearchQuery===undefined).map(value=>value.id));}});}}
  // Mark all as read: this folder, or with its subfolders (a choice when there are any).
  {const own=box.unreadEmails,all=rolledUnread(boxes,box.id),blocked=box.myRights?.maySetSeen===false||box.mailwomanSearchQuery!==undefined;
   const run=(include:boolean)=>()=>{const account=preferenceAccount(),accountId=app.accountId();if(!account||!accountId||account.id!==accountId)return;void runMarkAllRead({app,client,accountId,current:()=>preferenceAccountIsCurrent(account)&&app.accountId()===accountId},box.name,include?[box.id,...subs.map(value=>value.id)]:[box.id]);};
   const title=blocked?t('folder-ops-read-unavailable'):all===0?t('folder-ops-no-unread'):undefined;
   rows.push(subs.length>0
    ?{id:'mark-read',label:t('folder-ops-mark-read'),icon:ACTION_ICONS.markFolderRead,disabled:blocked||all===0,...(title?{title}:{}),children:[{id:'mark-read:this',label:t('folder-ops-this-folder'),icon:ACTION_ICONS.markRead,disabled:own===0,run:run(false)},{id:'mark-read:all',label:t('folder-ops-with-subfolders'),icon:ACTION_ICONS.markFolderRead,run:run(true)}],run:()=>{}}
    :{id:'mark-read',label:t('folder-ops-mark-read'),icon:ACTION_ICONS.markFolderRead,disabled:blocked||own===0,...(title?{title}:{}),run:run(false)});}
  rows.push({id:'pin',label:t(pinned.includes(box.id)?'mail-unpin':'mail-pin'),icon:'pin',run:()=>{const current=accountUiPreferences().folderPinned??[];setAccountUiPreferences({folderPinned:current.includes(box.id)?current.filter(id=>id!==box.id):[...current,box.id]});}},
   {id:'star',label:t(starred.includes(box.id)?'folder-star-remove':'folder-star-add'),icon:starred.includes(box.id)?ACTION_ICONS.folderUnstar:ACTION_ICONS.folderStar,run:()=>{const current=accountUiPreferences().folderStarred??[];setAccountUiPreferences({folderStarred:current.includes(box.id)?current.filter(id=>id!==box.id):[...current,box.id]});}},
   {id:'layout',label:t('folder-dnd-layout-link'),icon:'preferences',run:props.onSettings},
   ...(canArrange?[{id:'arrange',label:t('folder-dnd-arrange-menu'),icon:ACTION_ICONS.arrangeFolders,run:props.onArrange!}]:[]),
   {id:'refresh',label:t('mail-context-refresh'),icon:'refresh',run:()=>selectThen(()=>{void app.refreshCurrentMailbox({upstream:true});})});
  const manages=ability?.manages===true&&box.mailwomanSearchQuery===undefined;
  if(manages&&box.myRights?.mayCreateChild===true)rows.push({id:'create-folder',label:t('folder-ops-new-subfolder'),icon:'folderPlus',separatorBefore:true,run:()=>{setCreating(true);}});
  if(canRename(box))rows.push({id:'rename',label:t('rename-folder-action'),icon:'edit',run:startRename});
  if(subs.some(value=>value.parentId===box.id))rows.push(folderSortAction(box.id,t('folder-ops-sort-subfolders'),()=>loadActivity()));
  if(canEmpty(box))rows.push({id:'cleanup',label:t('folder-cleanup'),icon:ACTION_ICONS.cleanupFolder,separatorBefore:true,run:()=>{setCleaning(true);}});
  // Any real folder (t45): ordinary folders move to Trash, Trash and Junk empty for good.
  if(canEmpty(box))rows.push({id:'empty',label:t('empty-folder-action'),icon:ACTION_ICONS.emptyFolder,run:()=>{if(app.mailboxes().some(value=>value.id===box.id)&&canEmpty(box))setEmpty(true);}});
  if(folderDialogEnabled())rows.push({id:'properties',label:t('props-menu-properties'),icon:'info',separatorBefore:true,run:()=>{openFolderProperties(box,{...(canEmpty(box)?{onEmpty:()=>setEmpty(true)}:{}),...(canRename(box)?{onRename:startRename}:{}),...(props.onRetention&&box.mailwomanSearchQuery===undefined?{onRetention:props.onRetention}:{}),onRefresh:()=>void selectThen(()=>{void app.refreshCurrentMailbox({upstream:true});}),...(canArrange?{onMove:props.onArrange!}:{}),...(box.myRights?.maySetSeen!==false&&box.mailwomanSearchQuery===undefined&&box.unreadEmails>0?{onMarkRead:()=>{const account=preferenceAccount(),accountId=app.accountId();if(!account||!accountId||account.id!==accountId)return;void runMarkAllRead({app,client,accountId,current:()=>preferenceAccountIsCurrent(account)&&app.accountId()===accountId},box.name,[box.id]);}}:{})});}});
  rows.push({id:'settings',label:t('mail-context-folder-settings'),icon:'settings',separatorBefore:true,run:props.onSettings});
  if(props.onRetention&&box.mailwomanSearchQuery===undefined)rows.push({id:'retention',label:t('retention-context-action'),icon:'archive',run:props.onRetention});
  if(box.role!=='inbox')rows.push({id:'hide',label:t('mail-context-hide-folder'),icon:ACTION_ICONS.hideFolder,run:()=>{
   const hidden=accountUiPreferences().folderHidden??[];
   if(!hidden.includes(box.id))setAccountUiPreferences({folderHidden:[...hidden,box.id]});
   props.onHidden?.();
  }});
  if(box.mailwomanSearchQuery===undefined&&props.canShare())rows.push({id:'sharing',label:t('mail-nav-sharing'),icon:'users',run:()=>selectThen(props.onShare)});
  // The second-level menu: structural and whole-folder actions.
  if(box.mailwomanSearchQuery===undefined){
   const sysTitle=t('folder-ops-system-folder');
   const folderOrder=props.layout?.arranger.visual()??orderedFolders(boxes,accountUiPreferences());
   const arranged=folderOrder.find(value=>value.id===box.id)??box;
   const siblings=siblingsOf(folderOrder.filter(value=>value.mailwomanSearchQuery===undefined),arranged,props.layout?.anchored()?{}:{sorts:accountUiPreferences().folderSort,activity:folderActivity(app.accountId())});
   const at=siblings.findIndex(value=>value.id===box.id);
   const shiftBlocked=(direction:'up'|'down')=>{
    if(system||accountUiPreferences().folderOrderLocked===true||folderLayoutPolicy().locked)return true;
    if(direction==='up'?at<=0:at<0||at>=siblings.length-1)return true;
    const policy=props.layout?.policy();
    return !!policy?.positionLocked?.size&&!placementForKey(folderOrder,box.id,direction,policy).ok;
   };
   const shift=(direction:'up'|'down')=>()=>{
    if(shiftBlocked(direction))return;
    const next=moveWithinSiblings(accountUiPreferences().folderOrder??[],siblings.map(value=>value.id),box.id,direction);if(!next)return;
    const parent=arranged.parentId??null;
    setAccountUiPreferences({folderOrder:next,folderSort:{...accountUiPreferences().folderSort,[sortKey(parent)]:{by:'custom',dir:'asc'}}});
   };
   const more:ContextAction[]=[];
   const deletable=canDeleteFolder(box,boxes,ability),tree=!deletable&&subs.length>0&&canDeleteTree(box,boxes,ability);
   more.push({id:'delete-folder',label:t(tree?'folder-ops-delete-with-subfolders':'delete-folder-action'),icon:'delete',disabled:!deletable&&!tree,...(system?{title:sysTitle}:!deletable&&!tree?{title:t('folder-ops-delete-unavailable')}:{}),run:()=>{const target=app.mailboxes().find(value=>value.id===box.id);if(!target)return;if(canDeleteFolder(target,app.mailboxes(),renameContext()))setDeleting(true);else if(canDeleteTree(target,app.mailboxes(),renameContext()))setDeletingTree(true);}});
   const readable=box.myRights?.mayReadItems!==false;
   more.push({id:'copy-all',label:t('folder-ops-copy-all-menu'),icon:ACTION_ICONS.copyAllMessages,separatorBefore:true,disabled:!readable,...(readable?{}:{title:t('folder-ops-read-unavailable')}),run:()=>{setTransfer('copy');}},
    {id:'move-all',label:t('folder-ops-move-all-menu'),icon:ACTION_ICONS.moveAllMessages,disabled:!readable||box.myRights?.mayRemoveItems===false,...(box.myRights?.mayRemoveItems===false?{title:t('folder-ops-move-unavailable')}:{}),run:()=>{setTransfer('move');}});
   more.push({id:'move-up',label:t('folder-ops-move-up'),icon:'chevronUp',disabled:shiftBlocked('up'),...(system?{title:sysTitle}:{}),run:shift('up')},
    {id:'move-down',label:t('folder-ops-move-down'),icon:'chevronDown',disabled:shiftBlocked('down'),...(system?{title:sysTitle}:{}),run:shift('down')});
   if(props.layout&&!system)more.push(folderPositionLockAction(props.layout,box.id),folderOrderLockAction(props.layout));
   rows.push({id:'more',label:t('folder-ops-more'),icon:'more',separatorBefore:true,children:more,run:()=>{}});
  }
  return rows;
 },onError:()=>app.showToast('error',t('mail-context-failed'))});
 onCleanup(observePreferenceAccount(()=>{setDeletingTree(false);setTransfer(null);context.close(false);setEmpty(false);setRenaming(null);setDeleting(false);setCreating(false);setCleaning(false);}));
 return {context,renaming,dialogs: <>
  <Show when={creating()}><CreateFolderDialog parentId={props.box.id} onClose={()=>setCreating(false)}/></Show>
  <Show when={cleaning()}><CleanupFolderDialog box={props.box} onClose={()=>setCleaning(false)}/></Show>
  <Show when={renaming()==='inline'&&renameContext()}>{value=><FolderRenameField box={app.mailboxes().find(item=>item.id===props.box.id)??props.box} context={value()} onDone={endRename}/>}</Show>
  {context.menu()}
  <Show when={deletingTree()&&renameContext()}>{value=><DeleteTreeDialog box={app.mailboxes().find(item=>item.id===props.box.id)??props.box} context={value()} onClose={()=>setDeletingTree(false)}/>}</Show>
  <Show when={transfer()}>{mode=><TransferDialog box={app.mailboxes().find(item=>item.id===props.box.id)??props.box} mode={mode()} onClose={()=>setTransfer(null)}/>}</Show>
  <Show when={deleting()&&renameContext()}>{value=><DeleteFolderDialog box={props.box} context={value()} onClose={()=>{setDeleting(false);queueMicrotask(()=>row?.querySelector<HTMLElement>('.sidebar__box')?.focus());}}/>}</Show>
  <Show when={renaming()==='dialog'&&renameContext()}>{value=><RenameFolderDialog box={app.mailboxes().find(item=>item.id===props.box.id)??props.box} context={value()} onClose={endRename}/>}</Show>
  <Show when={empty()&&ability()}>{value=><EmptyFolderDialog box={app.mailboxes().find(item=>item.id===props.box.id)??props.box} ability={value()} onClose={()=>setEmpty(false)}/>}</Show>
 </>};
 }
 return <div ref={bindRow} class={css.folderRow} style={{'--folder-depth':String(props.depth??0),...(props.dnd?.dropVars(props.box.id)??{})}} title={props.lockHint?.()} data-handles={accountUiPreferences().folderGrabHandles??'hover'}
  data-context-open={actions()?.context.isOpen()?'true':undefined}
  classList={{[renameCss.editing]:actions()?.renaming()==='inline'}}
  onFocusIn={()=>activate()}
  onContextMenu={event=>{if(actions()?.renaming()==='inline')return;props.onProbe();activate().context.open(event);}}
  onKeyDown={onKeyDown}>
  <Show when={dragProps()?.draggable===true}><span class={dndCss.handle} data-testid="folder-grab-handle" aria-hidden="true" title={t('folder-dnd-handle-hint')}><Icon name="grip"/></span></Show>
  {props.children}
  {actions()?.dialogs}
 </div>;
}
