// t120: `createFolderLayout` keeps `effective`, `policy` and a folder-by-id map in memos instead of recomputing the
// merged order on every call (the sidebar asks once or twice per row). This file computes the previous answers directly
// from `folderPolicy` (the oracle does not read the layout) and checks that the memoised ones match after every kind of
// change: folders added, removed and renamed, the user's pins and order, and the administrator's keys (locked order,
// drag switched off, system folders allowed, force-pinned entries, a default order, alphabetical placement).
import {afterEach,describe,expect,it} from 'vitest';
import {createRoot,createSignal} from 'solid-js';
import {clearSettings,loadSettings} from '../api/settings.ts';
import type {AccountUiPreferences} from '../api/accountPreferences.ts';
import type {DndFolder,DndPolicy} from './folderDnd.ts';
import {effectiveOrder,folderLayoutPolicy,forcePinnedIds,FOLDER_KEYS} from './folderPolicy.ts';
import {createFolderLayout} from './folderLayout.ts';

afterEach(()=>{clearSettings();});

const folder=(id:string,name:string,parentId:string|null,extra:Partial<DndFolder>={}):DndFolder=>({id,name,parentId,role:null,totalEmails:0,unreadEmails:0,...extra});
function fixture():DndFolder[] {
 const boxes:DndFolder[]=[folder('inbox','Inbox',null,{role:'inbox'}),folder('sent','Sent',null,{role:'sent'}),folder('trash','Trash',null,{role:'trash'})];
 let serial=0;
 const add=(parentId:string|null,depth:number):void=>{const id=`u${serial++}`;boxes.push(folder(id,`Folder ${(serial*7)%23}`,parentId));if(depth<2)for(let child=0;child<3;child++)add(id,depth+1);};
 for(let root=0;root<3;root++)add(null,0);
 return boxes;
}
const admin=async(values:Record<string,unknown>):Promise<void>=>{
 const body=Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value,source:'admin',locked:true}]));
 await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:body}),{headers:{'content-type':'application/json'}})});
};

/** The previous computations, written out from `folderPolicy` alone. */
function oracle(folders:readonly DndFolder[],prefs:AccountUiPreferences){
 const layout=folderLayoutPolicy(),forced=new Set(forcePinnedIds(folders,layout.pinnedEntries));
 const effective:AccountUiPreferences={...prefs,folderOrder:effectiveOrder(folders,prefs,layout),folderPinned:[...forced,...(prefs.folderPinned??[]).filter(id=>!forced.has(id))]};
 const policy:DndPolicy={...layout.dnd,enabled:layout.dnd.enabled,forcePinned:forced,pinned:new Set(effective.folderPinned??[])};
 const lockReason=(id:string)=>{
  const f=folders.find(value=>value.id===id);
  if(policy.locked)return 'locked';if(!policy.enabled)return 'disabled';if(forced.has(id))return 'forced';if(f?.role&&!policy.allowSystemFolders)return 'system';return null;
 };
 return {effective,policy,lockReason};
}
const plain=(policy:DndPolicy)=>({...policy,forcePinned:[...policy.forcePinned??[]],pinned:[...policy.pinned??[]]});

describe('createFolderLayout with memoised effective preferences, policy and folder index',()=>{
 it('answers as the direct computation does after every change of folders, preferences and administrator keys',async()=>{
  const [folders,setFolders]=createSignal<DndFolder[]>(fixture());
  const [prefs,setPrefs]=createSignal<AccountUiPreferences>({});
  const {layout,dispose}=createRoot(dispose=>({layout:createFolderLayout({folders,prefs,update:patch=>{setPrefs(value=>({...value,...patch}));}}),dispose}));
  let checks=0;
  const check=():void=>{
   const want=oracle(folders(),prefs());
   expect(layout.effective()).toEqual(want.effective);
   expect(plain(layout.policy())).toEqual(plain(want.policy));
   for(const id of [...folders().map(value=>value.id),'missing'])expect(layout.lockReason(id),id).toBe(want.lockReason(id));
   checks++;
  };
  try{
   await admin({});check();
   setPrefs({folderPinned:['u1','u5'],folderOrder:['u4','u0','gone']});check();
   setFolders(value=>[...value,folder('late','Aardvark',null)]);check();
   setFolders(value=>value.filter(box=>box.id!=='u1'));check();
   setFolders(value=>value.map(box=>box.id==='u4'?{...box,name:'Renamed'}:box));check();
   await admin({[FOLDER_KEYS.pinned]:['role:sent','Folder 14'],[FOLDER_KEYS.order]:['role:trash','Aardvark'],[FOLDER_KEYS.placement]:'alphabetical'});check();
   setPrefs({});check();
   await admin({[FOLDER_KEYS.system]:true,[FOLDER_KEYS.pinned]:['role:inbox']});check();
   await admin({[FOLDER_KEYS.enabled]:false});check();
   await admin({[FOLDER_KEYS.locked]:true,[FOLDER_KEYS.order]:['u0','u2']});check();
   setPrefs({folderPinned:['u0'],folderOrder:['u2']});check();
   // A duplicated id: the first folder of that id answers, as a scan would find it.
   setFolders(value=>[...value,folder('inbox','Second inbox',null)]);check();
   await admin({});check();
  }finally{dispose();}
  expect(checks).toBe(13);
 });
 it('computes the merged order once per change, not once per read',async()=>{
  await admin({});
  const [folders,setFolders]=createSignal<DndFolder[]>(fixture());
  let reads=0;
  const prefs=():AccountUiPreferences=>{reads++;return {folderPinned:['u1']};};
  const {layout,dispose}=createRoot(dispose=>({layout:createFolderLayout({folders,prefs,update:()=>undefined}),dispose}));
  try{
   layout.effective();reads=0;
   const policy=layout.policy(),effective=layout.effective();
   for(const box of folders()){layout.lockReason(box.id);expect(layout.policy()).toBe(policy);expect(layout.effective()).toBe(effective);}
   expect(reads).toBe(0);
   setFolders(value=>[...value,folder('late','Late',null)]);
   for(const box of folders()){layout.lockReason(box.id);layout.effective();}
   expect(reads).toBe(1);
  }finally{dispose();}
 });
});
