import {WorkspaceViewPreferences} from './WorkspaceViewPreferences.tsx';
import {SearchInput} from '../../components/SearchInput.tsx';
import {SettingsSubtabs} from './SettingsSubtabs.tsx';
import {createEffect, createMemo, createSignal, For, onCleanup, onMount, Show, useContext, type Accessor, type JSX} from 'solid-js';
import {AppContext} from '../../state/context.ts';
import {QuotaDetails} from '../../components/QuotaMeter.tsx';
import {FolderIconPicker} from './FolderIconPicker.tsx';
import {FolderRoles} from './FolderRoles.tsx';
import {FolderCountPreferences} from './FolderCountPreferences.tsx';
import {PropertiesPreferences} from './PropertiesPreferences.tsx';
import {isPropertiesShortcut,openFolderProperties} from '../../components/properties/host.tsx';
import {folderDialogEnabled} from '../../components/properties/policy.ts';
import {FocusedInboxPreference} from './FocusedInboxPreference.tsx';
import {FocusedSenders} from './FocusedSenders.tsx';
import {Icon} from '../../components/Icon.tsx';
import {SelectionBar,type SelectionAction} from '../../components/SelectionBar.tsx';
import * as bulkCss from '../../components/selectionBar.css.ts';
import {useLeaveConfirm} from '../../components/confirm.tsx';
import {CreateFolderDialog} from '../../components/FolderMaintenance.tsx';
import {useRenameContext} from '../../components/RenameFolder.tsx';
import {createContextMenu, type ContextAction} from '../../components/ContextMenu.tsx';
import {createFolderLayout, serverFolderMover} from '../../components/folderLayout.ts';
import {arrangedOnly, placementForKey, type DndFolder, type KeyMove} from '../../components/folderDnd.ts';
import {folderPositionLockAction} from '../../components/folderSortAction.ts';
import {folderActivity} from '../../components/folderActivity.ts';
import {treeRows} from '../../components/folderTree.ts';
import {FolderNestDialog} from '../../components/FolderNestDialog.tsx';
import {FolderMoveToDialog} from '../../components/FolderMoveToDialog.tsx';
import {FolderArrangeCard} from './FolderArrangeCard.tsx';
import {BulkDeleteFoldersDialog} from '../../components/BulkDeleteFoldersDialog.tsx';
import {deletePlan,setFoldersSubscribed} from '../../api/folderBulkDelete.ts';
import {toast} from '../../components/toast/toast.ts';
import {BulkEmptyFoldersDialog} from '../../components/BulkEmptyFoldersDialog.tsx';
import {useEmptyAbility} from '../../components/EmptyFolderDialog.tsx';
import {canEmpty} from '../../api/emptyFolder.ts';
import {applyClick} from '../../components/folderSelectionModel.ts';
import {createConfiguredClient} from '../../api/transport.ts';
import * as dndCss from '../../components/folderDnd.css.ts';
import type {Tag} from '../../state/slices/tags.ts';
import {accountUiPreferences, accountUiPreferenceStatus, retryAccountUiPreferences, setAccountUiPreferences, type AccountUiPreferences, type FolderIcon} from '../../api/accountPreferences.ts';
import {observePreferenceAccount, preferenceAccount, preferenceAccountIsCurrent} from '../../api/accountPreferenceLifecycle.ts';
import {t, loadCatalog} from '../../i18n';
import {createSettingsNavigation, type SettingsNavigation} from './navigation.tsx';
import {folderIcon, folderIsHidden, folderPathLabel, shownFolderIds, type PreferenceFolder} from './folderPreferenceModel.ts';
import {ColorField} from '../../components/color/ColorPicker.tsx';
import {allowedOverrides} from '../../components/properties/policy.ts';
import {folderColour,folderColourOverride,isFolderColour,withOverride} from '../../components/properties/folderOverrides.ts';
import {LockNote} from './LockNote.tsx';
import {useSetting} from './useSetting.ts';
import {ToggleRow} from './layout/rows.tsx';
import {ControlRow} from './layout/SettingRow.tsx';
import {SettingsCard} from './layout/SettingsCard.tsx';
import * as css from './styles.css.ts';
import * as folderCss from './FolderPreferences.css.ts';
// i18n: the ids this file shows live in these catalogs, which load with it.
void loadCatalog('properties');
export interface FolderPreferencesProps {
 folders: Accessor<readonly PreferenceFolder[]>;
 preferences?: Accessor<AccountUiPreferences>;
 onChange?: (patch:AccountUiPreferences)=>void;
 navigation?: SettingsNavigation;
 tags?: Accessor<readonly Tag[]>;
 onRolesSaved?:()=>Promise<void>;
}
function FolderIconEditor(props:{folder:PreferenceFolder;prefs:Accessor<AccountUiPreferences>;update:(patch:AccountUiPreferences)=>void;navigation:SettingsNavigation;tags:Accessor<readonly Tag[]>;local:boolean}):JSX.Element {
 const owner=preferenceAccount();const [pending,setPending]=createSignal(false);
 const [draft,setDraft]=createSignal<FolderIcon|''>(props.prefs().folderIcons?.[props.folder.id]??'');
 const [labels,setLabels]=createSignal(props.prefs().folderLabels?.[props.folder.id]??[]);
 const originalColour=()=>props.prefs().folderProps?.[props.folder.id]?.folderColour??null;
 const [colour,setColour]=createSignal(originalColour());
 const canColour=()=>allowedOverrides().includes('folderColour')&&!folderColourOverride(undefined).locked;
 const previewColour=()=>canColour()?colour()??folderColour(props.folder.id,undefined):folderColour(props.folder.id,props.prefs().folderProps);
 const snapshot=()=>JSON.stringify([draft(),[...labels()].sort(),canColour()?colour():originalColour()]);const [baseline,setBaseline]=createSignal(snapshot());
 const choices=()=>[...new Set([...props.tags().map(tag=>tag.id),...labels()])];
 const LeaveDialog=useLeaveConfirm(props.navigation,()=>snapshot()!==baseline(),()=>t(pending()?'settings-folders-leave-pending':'settings-folders-discard'));
 createEffect(()=>{if(pending()&&accountUiPreferenceStatus()==='synced'&&owner&&preferenceAccountIsCurrent(owner)){setBaseline(snapshot());void props.navigation.navigate({section:'folders'});}});
 function save():void {
  if(!props.local&&(!owner||!preferenceAccountIsCurrent(owner)))return;
  const icons={...props.prefs().folderIcons};const selected=draft();
  if(selected)icons[props.folder.id]=selected;else delete icons[props.folder.id];
  const folderLabels={...props.prefs().folderLabels};if(labels().length)folderLabels[props.folder.id]=labels();else delete folderLabels[props.folder.id];
  const colourPatch=canColour()&&colour()!==originalColour()?{folderProps:withOverride(props.prefs().folderProps,props.folder.id,{folderColour:colour()??undefined})}:{};
  props.update({folderIcons:icons,...colourPatch,...(props.prefs().folderLabels?.[props.folder.id]||choices().length||Object.keys(folderLabels).length?{folderLabels}:{})});if(props.local){setBaseline(snapshot());void props.navigation.navigate({section:'folders'});}else setPending(true);
 }
 return <section class={css.section} aria-label={t('settings-folders-edit',{name:props.folder.name})}>
  <h3 class={css.heading}>{t('settings-folders-edit',{name:props.folder.name})}</h3>
  <p class={css.meta}>{t('settings-folders-icon-help')}</p>
  <div class={css.field}><span>{t('settings-folders-icon',{name:props.folder.name})}</span>
   <FolderIconPicker label={t('settings-folders-icon',{name:props.folder.name})} value={draft()} disabled={pending()} automaticIcon={folderIcon(props.folder,{})} onChange={setDraft}/>
  </div>
  <Show when={allowedOverrides().includes('folderColour')}>
   <ColorField label={t('settings-folder-colour')} value={colour()} fallback="#3366cc" emptyLabel={t('color-picker-default')} disabled={pending()||!canColour()} onChange={setColour}/>
  </Show>
  <p style={{color:previewColour()}}><Icon name={draft()||folderIcon(props.folder,{})}/> {props.folder.name}</p>
  <Show when={choices().length}><fieldset class={css.section}><legend>{t('settings-folder-labels')}</legend><p class={css.meta}>{t('settings-folder-labels-help')}</p><For each={choices()}>{id=><label class={css.check}><input class={css.checkbox} type="checkbox" checked={labels().includes(id)} disabled={pending()||(!labels().includes(id)&&labels().length>=32)} onChange={event=>setLabels(value=>event.currentTarget.checked?[...value,id]:value.filter(label=>label!==id))}/>{props.tags().find(tag=>tag.id===id)?.name??id}</label>}</For></fieldset></Show>
  <Show when={pending()}><p role="status">{t(`settings-folders-sync-${accountUiPreferenceStatus()}`)}</p><Show when={accountUiPreferenceStatus()==='error'}><button class={css.ghost} onClick={()=>void retryAccountUiPreferences()}>{t('settings-folders-retry')}</button></Show></Show>
  <div class={css.actions}><button type="button" class={css.ghost} onClick={()=>void props.navigation.navigate({section:'folders'})}>{t('settings-folders-back')}</button><button type="button" class={css.button} disabled={pending()||snapshot()===baseline()} onClick={save}>{t('settings-folders-save')}</button></div>
  <LeaveDialog/>
 </section>;
}
export function FolderPreferences(props:FolderPreferencesProps):JSX.Element {
 const defaultColour=useSetting<string>('folders.colour','',(v):v is string=>v===''||isFolderColour(v));
 const unified=useSetting<boolean>('mail.unifiedInbox',false);
 const unifiedAccount=useSetting<boolean>('mail.unifiedAccount',false);
 const transfers=useSetting<boolean>('mail.crossAccountTransfer',false);
 const collapsible=useSetting<boolean>('folders.userSectionCollapsible',true);
 const hideEmpty=useSetting<boolean>('folders.hideEmpty',false,(value):value is boolean=>typeof value==='boolean');
 const navigation=props.navigation??createSettingsNavigation({section:'folders'});
 const app=useContext(AppContext),owner=preferenceAccount();
 const ability=!props.onChange&&app?useRenameContext():()=>null;
 const [ownerCurrent,setOwnerCurrent]=createSignal(!!owner&&preferenceAccountIsCurrent(owner));
 const current=()=>!!props.onChange||(ownerCurrent()&&app?.accountId()===owner?.id);
 onMount(()=>{void loadCatalog('settings');void loadCatalog('quota');if(!props.onChange&&app)void loadCatalog('mail');});
 const prefs=()=>props.preferences?.()??accountUiPreferences();
 const update=(patch:AccountUiPreferences):void=>{if(current())(props.onChange??setAccountUiPreferences)(patch);};
 // One arrangement model for the sidebar and this list (components/folderLayout.ts): order, visual parents, pins, admin policy.
 const layout=createFolderLayout({
  folders:()=>props.folders() as unknown as readonly DndFolder[],prefs,update,accountId:()=>owner?.id??null,activity:()=>folderActivity(owner?.id),
  ...(!props.onChange&&app?{moveOnServer:serverFolderMover(app as never,ability,createConfiguredClient()),serverAvailable:()=>ability()?.manages===true}:{}),
 });
 const folders=createMemo(()=>layout.arranger.visual() as unknown as PreferenceFolder[]);
 const editing=()=>props.folders().find(folder=>navigation.route().editor?.kind==='edit'&&navigation.route().editor?.id===folder.id);
 const [query,setQuery]=createSignal(''),[selected,setSelected]=createSignal<ReadonlySet<string>>(new Set<string>());
 const [moveTo,setMoveTo]=createSignal<string[]|null>(null),[bulkDelete,setBulkDelete]=createSignal<string[]|null>(null),[bulkEmpty,setBulkEmpty]=createSignal<string[]|null>(null);
 const [anchor,setAnchor]=createSignal<string|null>(null),[rangeAdded,setRangeAdded]=createSignal<readonly string[]>([]);let wrapEl:HTMLDivElement|undefined;
 const [creating,setCreating]=createSignal<{parentId?:string}>(),[menuFolder,setMenuFolder]=createSignal<string>();
 const pinned=(id:string)=>prefs().folderPinned?.includes(id)??false;
 function parentPath(folder:PreferenceFolder):string {
  const parts:string[]=[],seen=new Set([folder.id]);let parent=props.folders().find(value=>value.id===folder.parentId);
  while(parent&&!seen.has(parent.id)){seen.add(parent.id);parts.unshift(parent.name);parent=props.folders().find(value=>value.id===parent?.parentId);}
  return parts.join(' / ');
 }
 const locationLabel=(folder:PreferenceFolder):string=>parentPath(folder)||(folderPathLabel(folder)!==folder.name?folderPathLabel(folder):'');
 const visible=createMemo(()=>{const search=query().trim().toLocaleLowerCase();return folders().filter(folder=>!search||[folderPathLabel(folder),parentPath(folder),folder.name].some(value=>value.toLocaleLowerCase().includes(search)));});
 const selectedFolders=()=>folders().filter(folder=>selected().has(folder.id));
 const filtering=()=>query().trim()!=='';
 const rowsAll=createMemo(()=>treeRows(folders() as unknown as DndFolder[],()=>true,{...(layout.anchored()?{}:layout.sortOptions()),collapsed:new Set(prefs().folderCollapsed??[])}));
 const tableRows=createMemo(()=>filtering()?visible().map(box=>({box:box as unknown as DndFolder,depth:0,hasChildren:false,expanded:false})):rowsAll());
 function setExpanded(id:string,expanded:boolean):void {const next=new Set(prefs().folderCollapsed??[]);if(expanded)next.delete(id);else next.add(id);update({folderCollapsed:[...next]});}
 const dnd=layout.dnd({rows:()=>rowsAll().map(row=>({id:row.box.id,depth:row.depth,hasChildren:row.hasChildren,expanded:row.expanded})),selected,scroller:()=>wrapEl,indent:()=>20,canDrag:()=>!filtering()&&current(),onExpand:id=>setExpanded(id,true)});
 const keyOk=(id:string,move:KeyMove):boolean=>current()&&placementForKey(layout.arranger.visual(),id,move,layout.policy()).ok;
 function keyMove(id:string,move:KeyMove):void {const result=placementForKey(layout.arranger.visual(),id,move,layout.policy());if(result.ok)layout.arranger.place([id],result.placement);}
 const arranged=createMemo(()=>new Set(arrangedOnly(props.folders() as unknown as DndFolder[],prefs().folderParent)));
 const starred=(id:string)=>prefs().folderStarred?.includes(id)??false;
 function star(id:string):void {const ids=(prefs().folderStarred??[]).filter(value=>value!==id);update({folderStarred:starred(id)?ids:[...ids,id]});}
 const lockedReason=(id:string)=>{const reason=layout.lockReason(id);return reason==='locked'||reason==='order-locked'||reason==='position-locked'||reason==='forced'?reason:null;};
 const lockHint=(id:string)=>{const reason=lockedReason(id);return reason?t(`folder-dnd-${reason}-hint`):undefined;};
 const lockReason=layout.lockReason;
 function pin(id:string):void {if(layout.forced().has(id))return;const ids=(prefs().folderPinned??[]).filter(value=>value!==id);update({folderPinned:pinned(id)?ids:[...ids,id]});}
 function toggle(id:string):void {if(!current())return;setSelected(value=>{const next=new Set(value);if(next.has(id))next.delete(id);else next.add(id);return next;});}
 function setVisibility(targets:readonly PreferenceFolder[],show:boolean):void {
  let hidden=[...(prefs().folderHidden??[])];
  if(show)for(const folder of targets)hidden=shownFolderIds(folder,props.folders(),hidden);
  else hidden=[...new Set([...hidden,...targets.filter(folder=>folder.role!=='inbox').map(folder=>folder.id)])];
  const inboxIds=new Set(props.folders().filter(folder=>folder.role==='inbox').map(folder=>folder.id));
  update({folderHidden:hidden.filter(id=>!inboxIds.has(id))});
 }
 /** Bulk delete and subscribe change the mail server, so they need a signed-in mailbox account that manages its folders. */
 const emptyAbility=!props.onChange&&app?useEmptyAbility():()=>null;
 const emptiable=()=>{const a=emptyAbility();return !!a&&!!app&&app.mailboxes().some(box=>selected().has(box.id)&&canEmpty(box,app.mailboxes(),a));};
 /** Click on a row checkbox: toggles it, or with Shift selects the range from the last clicked row in the order shown. */
 function pick(id:string,event:MouseEvent):void {
  if(!current())return;
  const next=applyClick({selected:selected(),anchor:anchor(),rangeAdded:rangeAdded()},tableRows().map(row=>row.box.id),id,{shift:event.shiftKey,toggle:true});
  setSelected(next.selected);setAnchor(next.anchor);setRangeAdded(next.rangeAdded);
 }
 const userFolders=()=>folders().filter(folder=>!folder.role&&(folder as unknown as {mailwomanSearchQuery?:string}).mailwomanSearchQuery===undefined);
 const serverOk=()=>!props.onChange&&!!app&&ability()?.manages===true&&current();
 const deletable=()=>app?deletePlan(app.mailboxes().filter(box=>selected().has(box.id)),app.mailboxes(),ability()).roots.length>0:false;
 async function subscribe(targets:readonly PreferenceFolder[],value:boolean):Promise<void> {
  const accountId=app?.accountId();if(!app||!owner||!accountId||!current())return;
  const ids=targets.map(folder=>folder.id);
  try{
   const result=await setFoldersSubscribed(createConfiguredClient(),owner.id,ids,value,{current:()=>preferenceAccountIsCurrent(owner)&&app.accountId()===owner.id});
   await app.refreshFolders().catch(()=>undefined);
   if(result.failed.length)toast.error(t('settings-folders-subscribe-partial',{done:result.updated.length,failed:result.failed.length}));
   else toast.success(t(value?'settings-folders-subscribed':'settings-folders-unsubscribed',{count:result.updated.length}));
  }catch{toast.error(t('settings-folders-subscribe-failed'));}
 }
 function setPinned(targets:readonly PreferenceFolder[],value:boolean):void {
  const ids=new Set(prefs().folderPinned??[]);for(const folder of targets)if(value)ids.add(folder.id);else ids.delete(folder.id);
  update({folderPinned:[...ids]});
 }
 const bulkActions=createMemo<SelectionAction[]>(()=>[
  {id:'move',label:t('folder-dnd-selected-move'),icon:'folder',disabled:selectedFolders().some(folder=>!!lockReason(folder.id)),run:()=>{setMoveTo(selectedFolders().map(folder=>folder.id));}},
  {id:'pin',label:t('settings-folders-pin-selected'),icon:'pin',run:()=>setPinned(selectedFolders(),true)},
  {id:'unpin',label:t('settings-folders-unpin-selected'),icon:'pin',run:()=>setPinned(selectedFolders(),false)},
  {id:'show',label:t('settings-folders-show-selected'),icon:'eye',run:()=>setVisibility(selectedFolders(),true)},
  {id:'hide',label:t('settings-folders-hide-selected'),icon:'eyeOff',disabled:selectedFolders().every(folder=>folder.role==='inbox'),run:()=>setVisibility(selectedFolders(),false)},
  ...(serverOk()?[
   {id:'subscribe',testId:'bulk-subscribe',label:t('settings-folders-subscribe-selected'),icon:'check' as const,run:()=>subscribe(selectedFolders(),true)},
   {id:'unsubscribe',testId:'bulk-unsubscribe',label:t('settings-folders-unsubscribe-selected'),icon:'close' as const,run:()=>subscribe(selectedFolders(),false)},
   {id:'empty',testId:'bulk-empty',label:t('folder-bar-empty'),icon:'delete' as const,disabled:!emptiable(),title:emptiable()?undefined:t('folder-ops-move-unavailable'),run:()=>{setBulkEmpty(selectedFolders().map(folder=>folder.id));}},
   {id:'delete',testId:'bulk-delete',label:t('settings-folders-delete-selected'),icon:'delete' as const,disabled:!deletable(),title:deletable()?undefined:t('settings-folders-bulk-delete-none'),run:()=>{setBulkDelete(selectedFolders().map(folder=>folder.id));}},
  ]:[]),
 ]);
 const context=createContextMenu({label:()=>t('settings-folders-actions'),scope:()=>`${owner?.id}:${owner?.generation}:${ownerCurrent()}:${menuFolder()}`,actions:()=>{
  const folder=folders().find(value=>value.id===menuFolder());if(!folder||!current())return [];
  const actions:ContextAction[]=[
   {id:'select',label:t('settings-folders-select',{name:folder.name}),icon:'check',checked:selected().has(folder.id),run:()=>toggle(folder.id)},
   {id:'up',label:t('settings-folders-up',{name:folder.name}),icon:'chevronUp',disabled:!keyOk(folder.id,'up'),run:()=>keyMove(folder.id,'up')},
   {id:'down',label:t('settings-folders-down',{name:folder.name}),icon:'chevronDown',disabled:!keyOk(folder.id,'down'),run:()=>keyMove(folder.id,'down')},
   {id:'indent',label:t('folder-dnd-indent',{name:folder.name}),icon:'chevron',disabled:!keyOk(folder.id,'indent'),run:()=>keyMove(folder.id,'indent')},
   {id:'outdent',label:t('folder-dnd-outdent',{name:folder.name}),icon:'chevronUp',disabled:!keyOk(folder.id,'outdent'),run:()=>keyMove(folder.id,'outdent')},
   {id:'move-to',label:t('folder-dnd-arrange-menu'),icon:'folder',disabled:lockReason(folder.id)!==null,run:()=>{setMoveTo([folder.id]);}},
   {id:'star',label:t(starred(folder.id)?'folder-star-remove':'folder-star-add'),icon:starred(folder.id)?'starOutline':'star',run:()=>star(folder.id)},
   {id:'pin',label:t('settings-folders-pin',{name:folder.name}),icon:'pin',checked:pinned(folder.id)||layout.forced().has(folder.id),disabled:layout.forced().has(folder.id),run:()=>pin(folder.id)},
   {id:'visibility',label:t(folderIsHidden(folder,props.folders(),prefs())?'settings-folders-show':'settings-folders-hide',{name:folder.name}),icon:folderIsHidden(folder,props.folders(),prefs())?'eyeOff':'eye',disabled:folder.role==='inbox',run:()=>setVisibility([folder],folderIsHidden(folder,props.folders(),prefs()))},
  ];
  if(!folder.role&&folder.mailwomanSearchQuery===undefined)actions.push(folderPositionLockAction(layout,folder.id));
  {const live=app?.mailboxes().find(box=>box.id===folder.id);if(live&&folderDialogEnabled())actions.push({id:'properties',label:t('props-menu-properties'),icon:'info',separatorBefore:true,run:()=>{openFolderProperties(live,lockReason(folder.id)===null?{onMove:()=>setMoveTo([folder.id])}:undefined);}});}
  if(ability()?.manages&&app?.mailboxes().find(box=>box.id===folder.id)?.myRights?.mayCreateChild===true)actions.push({id:'create',label:t('folder-create'),icon:'folder',separatorBefore:true,run:()=>{setCreating({parentId:folder.id});}});
  return actions;
 }});
 onCleanup(observePreferenceAccount(()=>{setOwnerCurrent(!!owner&&preferenceAccountIsCurrent(owner));setSelected(new Set<string>());dnd.end();setCreating(undefined);context.close(false);}));
 onMount(()=>{void loadCatalog('folder-dnd');});
 createEffect(()=>{
  const ids=new Set(folders().map(folder=>folder.id));
  setSelected(value=>{const valid=new Set([...value].filter(id=>ids.has(id)));return valid.size===value.size?value:valid;});
  if(dnd.dragging().some(id=>!ids.has(id)))dnd.end();
  if(menuFolder()&&!ids.has(menuFolder()!))context.close(false);
  ability();
 });
 const rowCounts=(folder:PreferenceFolder):string=>{
  const counts=folder as PreferenceFolder&{totalEmails?:number;unreadEmails?:number};
  return typeof counts.totalEmails==='number'?t('settings-folders-counts',{unread:counts.unreadEmails??0,total:counts.totalEmails}):'';
 };
 return <Show when={editing()} keyed fallback={<div data-testid="folder-preferences">
  <SettingsSubtabs section="folders" label="settings-folders-title" navigation={navigation} tabs={[
   {id:'manager',label:'settings-folders-list-card',cards:['folders-card-list'],content:<>
  <SettingsCard id="folders-card-list" wide title={t('settings-folders-list-card')} actions={<Show when={!props.onChange&&app&&ability()?.manages&&current()}><button type="button" class={css.button} onClick={()=>setCreating({})}><Icon name="plus"/>{t('folder-create')}</button></Show>}>
  <div class={folderCss.tools}>
   <label class={folderCss.search}><Icon name="search"/><SearchInput class={css.input}  aria-label={t('settings-folders-search')} placeholder={t('settings-folders-search')} value={query()} onInput={event=>setQuery(event.currentTarget.value)}/></label>
   <button type="button" class="btn btn--ghost" disabled={!current()||!visible().length} onClick={()=>setSelected(value=>new Set([...value,...visible().map(folder=>folder.id)]))}>{t('settings-folders-select-visible')}</button>
   <button type="button" class="btn btn--ghost" disabled={!current()||!folders().length} onClick={()=>setSelected(new Set(folders().map(folder=>folder.id)))}>{t('settings-folders-select-all')}</button>
   <button type="button" class="btn btn--ghost" data-testid="select-user-folders" disabled={!current()||!userFolders().length} onClick={()=>{setSelected(new Set(userFolders().map(folder=>folder.id)));setAnchor(null);}}>{t('settings-folders-select-user')}</button>
  </div>
  <p class={css.meta}>{t('settings-folders-order-help')}</p>
  <p class={folderCss.srOnly} role="status" aria-live="polite">{dnd.announcement()}</p>
  <div class={folderCss.wrap} classList={{[bulkCss.listInset]:selectedFolders().length>0}} ref={wrapEl} role="region" aria-label={t('settings-folders-table')} tabIndex={0}><table class={folderCss.table}><thead><tr><th class={folderCss.selectCell}><input type="checkbox" aria-label={t('settings-folders-select-visible')} disabled={!current()||!visible().length} checked={visible().length>0&&visible().every(folder=>selected().has(folder.id))} ref={input=>createEffect(()=>{input.indeterminate=visible().some(folder=>selected().has(folder.id))&&!visible().every(folder=>selected().has(folder.id));})} onChange={event=>{const checked=event.currentTarget.checked;setSelected(value=>{const next=new Set(value);for(const folder of visible())if(checked)next.add(folder.id);else next.delete(folder.id);return next;});}}/></th><th>{t('settings-folders-name')}</th><th class={folderCss.location}>{t('settings-folders-location')}</th><th>{t('settings-folders-actions')}</th></tr></thead><tbody>
   <For each={tableRows()}>{row=>{const folder=row.box as unknown as PreferenceFolder;const hidden=()=>folderIsHidden(folder,props.folders(),prefs());return <tr {...dnd.rowProps(folder.id)} style={{'--folder-indent':'1.25rem',...dnd.dropVars(folder.id)}} data-folder-id={folder.id} data-depth={row.depth} data-selected={selected().has(folder.id)||undefined} onKeyDown={event=>{if(folderDialogEnabled()&&isPropertiesShortcut(event)){const live=app?.mailboxes().find(box=>box.id===folder.id);if(live){event.preventDefault();openFolderProperties(live);return;}}dnd.key(event,folder.id);}} onContextMenu={event=>{setMenuFolder(folder.id);context.open(event);}}>
    <td class={folderCss.selectCell}><input type="checkbox" aria-label={t('settings-folders-select',{name:folder.name})} disabled={!current()} checked={selected().has(folder.id)} onClick={event=>pick(folder.id,event)} onChange={()=>undefined}/></td>
    <td><div class={folderCss.name} style={{'padding-inline-start':`${row.depth*1.25}rem`}}>
     <Show when={row.hasChildren} fallback={<span class={folderCss.twistySpacer}/>}><button type="button" class={`btn btn--ghost ${folderCss.twisty}`} aria-expanded={row.expanded} aria-label={t(row.expanded?'folder-ops-collapse':'folder-ops-expand',{name:folder.name})} onClick={()=>setExpanded(folder.id,!row.expanded)}><Icon name={row.expanded?'chevronDown':'chevron'}/></button></Show>
     <button type="button" class={`btn btn--ghost ${folderCss.drag}`} disabled={!current()||!!lockReason(folder.id)||filtering()} title={lockHint(folder.id)??t('settings-folders-drag',{name:folder.name})} aria-label={t('settings-folders-drag',{name:folder.name})}><Icon name="sort"/></button><Icon name={folderIcon(folder,prefs())} style={{color:folderColour(folder.id,prefs().folderProps)}}/><span class={folderCss.folderName} style={{color:folderColour(folder.id,prefs().folderProps)}} title={folderPathLabel(folder)}>{folder.name}</span><Show when={pinned(folder.id)||layout.forced().has(folder.id)}><Icon name="pin"/></Show><Show when={starred(folder.id)}><span class="sidebar__box-star" aria-hidden="true"><Icon name="star"/></span><span class={folderCss.srOnly}>{t('folder-star-starred')}</span></Show><Show when={lockedReason(folder.id)}><span class={dndCss.lockIcon} data-testid="folder-lock" title={lockHint(folder.id)}><Icon name="lock"/><span class={folderCss.srOnly}>{t('folder-dnd-locked-row')}</span></span></Show></div>
     <div class={folderCss.metadata}><Show when={locationLabel(folder)}><span class={folderCss.mobileLocation}>{locationLabel(folder)}</span></Show><span>{t(hidden()?'settings-folders-hidden':'settings-folders-visible')}</span><Show when={rowCounts(folder)}><span>{rowCounts(folder)}</span></Show><Show when={prefs().folderLabels?.[folder.id]?.length}><span>{prefs().folderLabels?.[folder.id]?.map(id=>props.tags?.().find(tag=>tag.id===id)?.name??id).join(', ')}</span></Show><Show when={arranged().has(folder.id)}><span class={folderCss.badge} data-testid="arranged-only" title={t('folder-dnd-arranged-only-help',{path:folderPathLabel(folder)})}>{t('folder-dnd-arranged-only')}</span><Show when={!props.onChange&&ability()?.manages}><button type="button" class="btn btn--ghost" disabled={!current()} onClick={()=>void layout.arranger.applyToServer(folder.id)}>{t('folder-dnd-apply-server')}</button></Show></Show></div></td>
    <td class={folderCss.location}><span title={locationLabel(folder)}>{locationLabel(folder)||t('settings-folders-root')}</span></td>
    <td><div class={folderCss.actions}>
     <button type="button" class="btn btn--ghost" disabled={!current()} title={t('settings-folders-edit',{name:folder.name})} aria-label={t('settings-folders-edit',{name:folder.name})} onClick={()=>void navigation.navigate({section:'folders',editor:{kind:'edit',id:folder.id}})}><Icon name="edit"/></button>
     <button type="button" class={`btn btn--ghost ${folderCss.secondaryAction}`} disabled={!current()||layout.forced().has(folder.id)} title={t('settings-folders-pin',{name:folder.name})} aria-label={t('settings-folders-pin',{name:folder.name})} aria-pressed={pinned(folder.id)||layout.forced().has(folder.id)} onClick={()=>pin(folder.id)}><Icon name="pin"/></button>
     <button type="button" class={`btn btn--ghost ${folderCss.secondaryAction}`} disabled={!current()} title={t('folder-star-toggle',{name:folder.name})} aria-label={t('folder-star-toggle',{name:folder.name})} aria-pressed={starred(folder.id)} onClick={()=>star(folder.id)}><Icon name={starred(folder.id)?'star':'starOutline'}/></button>
     <button type="button" class={`btn btn--ghost ${folderCss.secondaryAction}`} disabled={!current()||folder.role==='inbox'} title={t(hidden()?'settings-folders-show':'settings-folders-hide',{name:folder.name})} aria-label={t(hidden()?'settings-folders-show':'settings-folders-hide',{name:folder.name})} onClick={()=>setVisibility([folder],hidden())}><Icon name={hidden()?'eyeOff':'eye'}/></button>
     <button type="button" class="btn btn--ghost" disabled={!current()} aria-label={t('settings-folders-more',{name:folder.name})} title={t('settings-folders-more',{name:folder.name})} aria-haspopup="menu" aria-expanded={context.isOpen()&&menuFolder()===folder.id} onClick={event=>{setMenuFolder(folder.id);context.toggleBelow(event.currentTarget);}}><Icon name="more"/></button>
     <button type="button" class={`btn btn--ghost ${folderCss.keyboardAction}`} aria-label={t('settings-folders-up',{name:folder.name})} disabled={!keyOk(folder.id,'up')} onClick={()=>keyMove(folder.id,'up')}><Icon name="chevronUp"/></button>
     <button type="button" class={`btn btn--ghost ${folderCss.keyboardAction}`} aria-label={t('settings-folders-down',{name:folder.name})} disabled={!keyOk(folder.id,'down')} onClick={()=>keyMove(folder.id,'down')}><Icon name="chevronDown"/></button>
     <button type="button" class={`btn btn--ghost ${folderCss.keyboardAction}`} aria-label={t('folder-dnd-indent',{name:folder.name})} disabled={!keyOk(folder.id,'indent')} onClick={()=>keyMove(folder.id,'indent')}><Icon name="chevron"/></button>
     <button type="button" class={`btn btn--ghost ${folderCss.keyboardAction}`} aria-label={t('folder-dnd-outdent',{name:folder.name})} disabled={!keyOk(folder.id,'outdent')} onClick={()=>keyMove(folder.id,'outdent')}><Icon name="chevronUp"/></button>
    </div></td>
   </tr>;}}</For>
   <Show when={!visible().length}><tr><td colSpan={4} class={folderCss.empty}>{t('settings-folders-empty')}</td></tr></Show>
  </tbody></table></div>
  <div class={folderCss.floatingActions}>
   <SelectionBar count={selectedFolders().length} countLabel={t('settings-folders-selected',{count:selectedFolders().length})} announcement={t('settings-folders-selected',{count:selectedFolders().length})} label={t('folder-bar-label')} testId="settings-folder-selection-bar" total={folders().length} selectAll={()=>setSelected(new Set(folders().map(folder=>folder.id)))} clear={()=>setSelected(new Set<string>())} scope={`${owner?.id}:${owner?.generation}`} actions={bulkActions()} returnFocus={()=>wrapEl?.focus()}/>
  </div>
  </SettingsCard>
   </>},
   {id:'sidebar',label:'settings-folders-title',cards:['folders-card-display','folders-card-counts'],content:<>
  <SettingsCard id="folders-card-display" title={t('settings-folders-title')} description={t('settings-folders-help')}>
  <ToggleRow id="folders-user-section-collapsible" label={t('settings-folders-user-section-collapsible')} help={t('settings-folders-user-section-collapsible-help')} handle={collapsible}/>
  <ControlRow controlId="folders-collapse-user" label={t('settings-folders-collapse-user')} help={t('settings-folders-collapse-user-help')} note={<p role="status" class={css.meta}>{t(`settings-folders-sync-${props.onChange?'synced':accountUiPreferenceStatus()}`)}</p>}>{describedBy=>
   <input id="folders-collapse-user" type="checkbox" checked={collapsible.value()&&prefs().userFoldersCollapsed===true} disabled={!current()||!collapsible.value()} aria-describedby={describedBy()} onChange={event=>update({userFoldersCollapsed:event.currentTarget.checked})}/>
  }</ControlRow>
  <ControlRow controlId="folders-colour" label={t('settings-folders-colour')} help={t('settings-folders-colour-help')} note={<><LockNote id="folders-colour-lock" locked={defaultColour.locked()}/><Show when={defaultColour.error()}><span role="alert">{defaultColour.error()}</span></Show></>}>{describedBy=>
   <ColorField id="folders-colour" describedBy={describedBy()} label={t('settings-folders-colour')} value={defaultColour.value()||null} fallback="#3366cc" emptyLabel={t('color-picker-default')} disabled={defaultColour.locked()||defaultColour.saving()} onChange={value=>void defaultColour.set(value??'')}/>
  }</ControlRow>
  <ToggleRow id="folders-unified-account" label={t('unified-mail-virtual-account')} help={t('unified-mail-virtual-account-help')} handle={unifiedAccount}/>
  <ToggleRow id="folders-unified-inbox" label={t('unified-mail-view-setting')} help={t('unified-mail-setting-help')} handle={unified}/>
  <ToggleRow id="folders-cross-account-transfer" label={t('workspace-transfer-title')} help={t('workspace-transfer-setting-help')} handle={transfers}/>
  <ToggleRow id="folders-hide-empty" label={t('settings-folders-hide-empty')} help={t('settings-folders-hide-empty-help')} handle={hideEmpty}/>
  </SettingsCard>
<Show when={!props.onChange}><FolderCountPreferences/></Show></>},
   {id:'views',label:'workspace-view-properties',cards:['workspace-views-card'],content:<WorkspaceViewPreferences/>},
   {id:'arrangement',label:'folder-dnd-arrange-title',cards:['folders-arrange-card'],content:<FolderArrangeCard layout={layout} prefs={prefs} update={update} disabled={!current()}/>},
   {id:'roles',label:'settings-folder-role-title',cards:['folders-card-roles'],content:<Show when={!props.onChange}><FolderRoles folders={props.folders} {...(props.onRolesSaved?{onSaved:props.onRolesSaved}:{})}/></Show>},
   {id:'focus',label:'settings-focused-inbox',cards:['folders-card-focused','focused-inbox-preference','focused-senders'],content:<><Show when={!props.onChange}><FocusedInboxPreference><Show when={app}>{state=><FocusedSenders senders={state().focusedSenders} onRemove={email=>state().removeSenderFocus(email)}/>}</Show></FocusedInboxPreference></Show></>},
   {id:'properties',label:'properties-card',cards:['folders-card-properties'],content:<Show when={!props.onChange}><PropertiesPreferences/></Show>},
   {id:'storage',label:'quota-details-title',cards:['folders-card-quota'],content:<SettingsCard id="folders-card-quota" title={t('quota-details-title')}><QuotaDetails accountId={app?.accountId()??null} refresh={props.folders()}/></SettingsCard>},
  ]}/>
  {context.menu()}
  <FolderNestDialog arranger={layout.arranger} nameOf={id=>props.folders().find(folder=>folder.id===id)?.name??''}/>
  <Show when={bulkDelete()&&serverOk()&&app?bulkDelete():null}>{ids=><BulkDeleteFoldersDialog ids={ids()} context={ability} onDone={deleted=>setSelected(value=>new Set([...value].filter(id=>!deleted.includes(id))))} onClose={()=>setBulkDelete(null)}/>}</Show>
  <Show when={bulkEmpty()&&serverOk()&&emptyAbility()}>{a=><BulkEmptyFoldersDialog ids={bulkEmpty()!} ability={a()} onClose={()=>setBulkEmpty(null)}/>}</Show>
  <Show when={moveTo()}>{ids=><FolderMoveToDialog moving={ids()} arranger={layout.arranger} policy={layout.policy} onClose={()=>setMoveTo(null)}/>}</Show>
  <Show when={creating()}>{value=><CreateFolderDialog {...(value().parentId?{parentId:value().parentId!}:{})} onClose={()=>setCreating(undefined)}/>}</Show>
 </div>}>{folder=><FolderIconEditor folder={folder} prefs={prefs} update={update} navigation={navigation} tags={props.tags??(()=>[])} local={!!props.onChange}/>}</Show>;
}
