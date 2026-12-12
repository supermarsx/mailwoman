import {createMemo} from 'solid-js';
import {canMoveFolder,moveFolderTo} from '../api/folderStructure.ts';
import {preferenceAccount,preferenceAccountIsCurrent} from '../api/accountPreferenceLifecycle.ts';
import type {Mailbox} from '../api/jmap-types.ts';
import type {RenameAbility} from '../api/renameFolder.ts';
import type {AccountUiPreferences} from '../api/accountPreferences.ts';
import {recordUndoable,undoOnly} from '../state/undoHistory.ts';
import {isolate,loadCatalog,t} from '../i18n';
import {toast} from './toast/toast.ts';
import {createFolderArranger} from './folderArrange.ts';
import {type DndFolder,type DndPolicy,type DropProblem} from './folderDnd.ts';
import {effectiveOrder,folderLayoutPolicy,forcePinnedIds} from './folderPolicy.ts';
import {createFolderDnd,type FolderDndOptions} from './useFolderDnd.ts';
import {siblingsOf,treeRows} from './folderTree.ts';
/**
 * Everything the sidebar and the Settings folder list share about arranging folders: the effective policy (admin
 * keys + the user's own switch), the arranger (preferences, server move, undo, toast) and the drag-and-drop binding.
 * Both surfaces call this, so their behaviour cannot diverge.
 */
export interface FolderLayoutOptions {
 folders:()=>readonly DndFolder[];
 prefs:()=>AccountUiPreferences;
 update:(patch:AccountUiPreferences)=>void;
 /** Move one folder on the server; absent when the account cannot (then every nest is an arrangement only). */
 moveOnServer?:(id:string,parentId:string|null)=>Promise<boolean>;
 /** Whether the account may change the folder hierarchy right now. */
 serverAvailable?:()=>boolean;
 accountId?:()=>string|null;
 activity?:()=>ReadonlyMap<string,number>|undefined;
}
export function createFolderLayout(o:FolderLayoutOptions){
 const layout=createMemo(folderLayoutPolicy);
 const orderLocked=createMemo(()=>o.prefs().folderOrderLocked===true);
 const storedPositionLocks=createMemo(()=>o.prefs().folderPositionLocks);
 /** The folders by id, for the per-row questions below (the first folder of an id wins, as a `find` would). */
 const byId=createMemo(()=>{const map=new Map<string,DndFolder>();for(const folder of o.folders())if(!map.has(folder.id))map.set(folder.id,folder);return map;});
 const positionLocks=createMemo(()=>new Set(Object.keys(storedPositionLocks()??{}).filter(id=>{
  const folder=byId().get(id);
  const index=storedPositionLocks()?.[id];
  return folder&&!folder.role&&folder.mailwomanSearchQuery===undefined&&index!==undefined&&Number.isInteger(index)&&index>=0&&index<5000;
 })));
 const forced=createMemo(()=>new Set(forcePinnedIds(o.folders(),layout().pinnedEntries)));
 /** The stored preferences with the admin's default order and force-pins applied. A memo: the sidebar reads it (through
  * `policy` and `lockReason`) once per row, and each computation merges the whole order. */
 const effective=createMemo(():AccountUiPreferences=>{
  const prefs=o.prefs(),pinned=[...forced(),...(prefs.folderPinned??[]).filter(id=>!forced().has(id))];
  return {...prefs,folderOrder:effectiveOrder(o.folders(),prefs,layout()),folderPinned:pinned};
 });
 const policy=createMemo(():DndPolicy=>({
  ...layout().dnd,locked:layout().locked||orderLocked(),forcePinned:forced(),pinned:new Set(effective().folderPinned??[]),
  ...(positionLocks().size?{positionLocked:positionLocks()}:{}),
 }));
 const anchored=()=>orderLocked()||positionLocks().size>0;
 const sortOptions=()=>({sorts:orderLocked()?undefined:o.prefs().folderSort,activity:o.activity?.(),positions:orderLocked()?undefined:o.prefs().folderPositionLocks});
 function displayOrder(folders:DndFolder[]):DndFolder[] {
  const rows=treeRows(folders,()=>true,sortOptions()).map(row=>row.box);
  const seen=new Set(rows.map(box=>box.id));
  return [...rows,...folders.filter(box=>!seen.has(box.id))];
 }
 const problemText=(problem:'server'|'collision'|DropProblem,name?:string):string=>problem==='locked'&&orderLocked()&&!layout().locked
  ?t('folder-dnd-order-locked-hint')
  :t(`folder-dnd-problem-${problem}`,{name:isolate(name??'')});
 const arranger=createFolderArranger({
  folders:o.folders,prefs:effective,update:o.update,policy,
  displayOrder:folders=>anchored()?displayOrder(folders):folders,
  disregardPins:orderLocked,
  serverMoveAllowed:()=>!!o.moveOnServer&&(o.serverAvailable?.()??true)&&layout().allowServerMove&&layout().dnd.allowNesting,
  moveOnServer:(id,parent)=>o.moveOnServer?.(id,parent)??Promise.resolve(false),
  accountId:()=>o.accountId?.()??null,
  label:(count,name)=>count===1?t('folder-dnd-moved',{name:isolate(name)}):t('folder-dnd-moved-many',{count}),
  failed:(problem,name)=>{toast.error(problemText(problem,name));},
  record:action=>{
   const entry=recordUndoable(action);
   toast.success(action.label,{action:{label:t('folder-dnd-undo'),run:()=>{if(entry)void undoOnly(entry.id);else void action.undo();}}});
  },
 });
 function setOrderLocked(locked:boolean):void {
  if(locked===orderLocked()||layout().locked)return;
  o.update({folderOrderLocked:locked,...(locked?{folderOrder:displayOrder(arranger.visual()).map(folder=>folder.id),folderSort:{}}:{})});
 }
 function setPositionLocked(id:string,locked:boolean):void {
  if(layout().locked)return;
  const folders=arranger.visual(),folder=folders.find(value=>value.id===id);
  if(!folder||folder.role||folder.mailwomanSearchQuery!==undefined)return;
  const next={...o.prefs().folderPositionLocks};
  if(locked){
   const siblings=siblingsOf(folders,folder,sortOptions());
   const index=siblings.findIndex(value=>value.id===id);
   if(index<0||index>=5000)return;
   o.update({folderPositionLocks:{...next,[id]:index}});
   return;
  }
  delete next[id];
  o.update({folderPositionLocks:next});
 }
 /** Settings and sidebar both start the catalog once. */
 void loadCatalog('folder-dnd');
 /** Why a folder cannot be dragged, or null when it can. */
 function lockReason(id:string):'locked'|'order-locked'|'position-locked'|'disabled'|'forced'|'system'|null {
  const p=policy(),f=byId().get(id);
  if(layout().locked)return 'locked';
  if(orderLocked())return 'order-locked';
  if(positionLocks().has(id))return 'position-locked';
  if(!p.enabled)return 'disabled';
  if(forced().has(id))return 'forced';
  if(f?.role&&!p.allowSystemFolders)return 'system';
  return null;
 }
 const dnd=(rest:Omit<FolderDndOptions,'folders'|'policy'|'canDrag'|'onMove'|'onRefused'|'describe'>&{canDrag?:(id:string)=>boolean})=>createFolderDnd({
  label:id=>arranger.visual().find(f=>f.id===id)?.name??'',
  ...rest,folders:arranger.visual,policy,canDrag:id=>lockReason(id)===null&&(rest.canDrag?.(id)??true),
  onMove:(moving,placement)=>{arranger.place(moving,placement);},
  onRefused:problem=>{toast.error(problemText(problem));},
  describe:(move,name)=>t(`folder-dnd-announce-${move}`,{name:isolate(name)}),
 });
 return {layout,forced,effective,policy,arranger,dnd,lockReason,problemText,orderLocked,positionLocks,anchored,setOrderLocked,setPositionLocked,sortOptions};
}
export type FolderLayout=ReturnType<typeof createFolderLayout>;
/** The server half of a folder move (JMAP Mailbox/set parentId; IMAP-backed accounts RENAME on the engine side). */
export function serverFolderMover(app:{mailboxes:()=>Mailbox[];refreshFolders:()=>Promise<unknown>},ability:()=>RenameAbility|null,client:Parameters<typeof moveFolderTo>[0]){
 return async(id:string,parent:string|null):Promise<boolean>=>{
  const owner=preferenceAccount();
  if(!owner||!preferenceAccountIsCurrent(owner))return false;
  const box=app.mailboxes().find(value=>value.id===id);
  if(!box||!canMoveFolder(box,app.mailboxes(),ability(),parent))return false;
  const result=await moveFolderTo(client,owner.id,id,parent,{current:()=>preferenceAccountIsCurrent(owner)});
  await app.refreshFolders().catch(()=>undefined);
  return result.ok;
 };
}
