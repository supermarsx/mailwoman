import type {Accessor} from 'solid-js';
import {accountUiPreferences,setAccountUiPreferences} from '../api/accountPreferences.ts';
import {t} from '../i18n';
import type {ContextAction} from './ContextMenu.tsx';
import {FOLDER_SORT_BYS,sortFor,sortKey,type FolderSortBy,type FolderSortDir} from './folderTree.ts';
import {folderLayoutPolicy} from './folderPolicy.ts';
import type {FolderLayout} from './folderLayout.ts';

export function folderOrderLockAction(layout:FolderLayout):ContextAction {
 const locked=layout.orderLocked(),admin=layout.layout().locked;
 return {id:'order-lock',label:t(locked?'folder-dnd-unlock-order':'folder-dnd-lock-order'),icon:locked?'unlock':'lock',disabled:admin,
  ...(admin?{title:t('folder-dnd-locked-hint')}:{}),run:()=>layout.setOrderLocked(!layout.orderLocked())};
}
export function folderPositionLockAction(layout:FolderLayout,id:string):ContextAction {
 const locked=layout.positionLocks().has(id),admin=layout.layout().locked;
 return {id:'position-lock',label:t(locked?'folder-dnd-unlock-position':'folder-dnd-lock-position'),icon:locked?'unlock':'lock',disabled:admin,
  ...(admin?{title:t('folder-dnd-locked-hint')}:{}),run:()=>layout.setPositionLocked(id,!layout.positionLocks().has(id))};
}
/** "Sort subfolders by" for one parent (null: the top level): a by-choice group and a direction group. Each choice is saved per parent in the account preferences. */
export function folderSortAction(parentId:string|null,label:string,onDate:Accessor<void>|(()=>void)):ContextAction {
 const current=()=>sortFor(accountUiPreferences().folderSort,parentId);
 const blocked=()=>accountUiPreferences().folderOrderLocked===true||folderLayoutPolicy().locked;
 function save(next:{by?:FolderSortBy;dir?:FolderSortDir}):void {
  if(blocked())return;
  const now=current(),merged={by:next.by??now.by,dir:next.dir??now.dir};
  setAccountUiPreferences({folderSort:{...accountUiPreferences().folderSort,[sortKey(parentId)]:merged}});
  if(merged.by==='date')onDate();
 }
 const by:ContextAction[]=FOLDER_SORT_BYS.map(value=>({id:`sort:by:${value}`,label:t(`folder-ops-sort-${value}`),icon:'sort',radio:true,checked:current().by===value,current:current().by===value,run:()=>save({by:value})}));
 const dir:ContextAction[]=(['asc','desc'] as const).map((value,index)=>({id:`sort:dir:${value}`,label:t(`folder-ops-sort-${value}`),icon:value==='asc'?'chevronUp':'chevronDown',radio:true,checked:current().dir===value,current:current().dir===value,...(index===0?{separatorBefore:true}:{}),run:()=>save({dir:value})}));
 return {id:'sort',label,icon:'sort',disabled:blocked(),children:[...by,...dir],run:()=>{}};
}
