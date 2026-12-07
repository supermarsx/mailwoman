// t120: `treeRows` builds its children-by-parent map once instead of filtering the folder list once per folder. This file
// keeps the previous implementation as the oracle and checks that both give the same rows (the same folder objects,
// depths and flags) on a varied list: nesting four deep, system folders with and without a parent, a self-parent, a
// cycle, a missing parent, an empty-string parent, every sort choice and direction, collapsed folders and root filters.
import {describe,expect,it} from 'vitest';
import {sortFor,sortSiblings,treeRows,type FolderSort,type TreeFolder,type TreeRow} from './folderTree.ts';

/** The implementation before t120, unchanged. */
function treeRowsBefore<T extends TreeFolder>(boxes:readonly T[],isRoot:(box:T)=>boolean,options:{sorts?:Record<string,FolderSort>|undefined;collapsed?:ReadonlySet<string>;activity?:ReadonlyMap<string,number>|undefined}={}):TreeRow<T>[] {
 const byId=new Map(boxes.map(box=>[box.id,box])),rows:TreeRow<T>[]=[],seen=new Set<string>();
 const kids=(parent:string):T[]=>sortSiblings(boxes.filter(box=>box.parentId===parent&&box.id!==parent&&!box.role),sortFor(options.sorts,parent),options.activity);
 const walk=(box:T,depth:number):void=>{
  if(seen.has(box.id))return;seen.add(box.id);
  const children=kids(box.id).filter(child=>!seen.has(child.id)),expanded=!options.collapsed?.has(box.id);
  rows.push({box,depth,hasChildren:children.length>0,expanded:children.length>0&&expanded});
  if(expanded)for(const child of children)walk(child,depth+1);
 };
 const roots=boxes.filter(box=>isRoot(box)&&(box.role||!box.parentId||!byId.has(box.parentId)));
 const system=roots.filter(box=>box.role),custom=sortSiblings(roots.filter(box=>!box.role),sortFor(options.sorts,null),options.activity);
 for(const box of [...system,...custom])walk(box,0);
 return rows;
}

const box=(id:string,name:string,parentId:string|null,extra:Partial<TreeFolder>={}):TreeFolder=>({id,name,parentId,role:null,totalEmails:0,unreadEmails:0,...extra});
/** System folders, then four levels of user folders (names and counts out of id order), then the odd cases. */
function fixture():TreeFolder[] {
 const boxes:TreeFolder[]=[
  box('inbox','Inbox',null,{role:'inbox',unreadEmails:3,totalEmails:10}),
  box('sent','Sent',null,{role:'sent'}),
  box('drafts','Drafts','inbox',{role:'drafts'}),
  box('trash','Trash',null,{role:'trash',totalEmails:4}),
 ];
 let serial=0;
 const add=(parentId:string|null,depth:number):void=>{
  const id=`u${serial++}`;
  boxes.push(box(id,`${String.fromCharCode(90-(serial*7)%26)} folder ${serial}`,parentId,{unreadEmails:(serial*3)%5,totalEmails:(serial*11)%13}));
  if(depth<3)for(let child=0;child<3;child++)add(id,depth+1);
 };
 for(let root=0;root<4;root++)add(null,0);
 boxes.push(
  box('under-inbox','Under inbox','inbox',{unreadEmails:2}),
  box('self','Self','self'),
  box('cycle-a','Cycle A','cycle-b'),box('cycle-b','Cycle B','cycle-a'),
  box('orphan','Orphan','gone'),
  box('empty-parent','Empty parent',''),
  box('archive','Archive','u0',{role:'archive'}),
 );
 return boxes;
}
const SORTS:(Record<string,FolderSort>|undefined)[]=[
 undefined,
 {_top:{by:'name',dir:'asc'}},
 {_top:{by:'unread',dir:'desc'},u0:{by:'name',dir:'desc'},u1:{by:'total',dir:'asc'}},
 {_top:{by:'custom',dir:'desc'},u0:{by:'date',dir:'asc'},u5:{by:'date',dir:'desc'}},
 {_top:{by:'bogus' as FolderSort['by'],dir:'asc'},inbox:{by:'name',dir:'desc'}},
];
const COLLAPSED:(ReadonlySet<string>|undefined)[]=[undefined,new Set(['u0']),new Set(['u1','u14','inbox','cycle-a'])];
const ROOTS:((box:TreeFolder)=>boolean)[]=[()=>true,box=>box.id!=='u0',box=>!!box.role];

describe('treeRows with the children-by-parent map',()=>{
 it('gives the same rows as the previous implementation on every combination of sort, collapse and root filter',()=>{
  const boxes=fixture(),activity=new Map(boxes.map((value,index)=>[value.id,(index*37)%11]));
  let compared=0;
  for(const sorts of SORTS)for(const collapsed of COLLAPSED)for(const isRoot of ROOTS)for(const withActivity of [false,true]){
   const options={sorts,...(collapsed?{collapsed}:{}),activity:withActivity?activity:undefined};
   const before=treeRowsBefore(boxes,isRoot,options),after=treeRows(boxes,isRoot,options);
   expect(after.length).toBe(before.length);
   after.forEach((row,index)=>{const old=before[index]!;expect(row.box).toBe(old.box);expect(row).toEqual(old);});
   compared++;
  }
  expect(compared).toBe(SORTS.length*COLLAPSED.length*ROOTS.length*2);
 });
 it('lists the odd cases the way it did: a missing or empty-string parent makes a root, a self-parent and a cycle are not shown, a system child is not nested',()=>{
  const rows=treeRows(fixture(),()=>true),keys=rows.map(row=>row.box.id);
  expect(keys).toContain('orphan');expect(keys).toContain('empty-parent');
  expect(keys).not.toContain('self');expect(keys).not.toContain('cycle-a');expect(keys).not.toContain('cycle-b');
  expect(rows.find(row=>row.box.id==='archive')?.depth).toBe(0);
  expect(rows.find(row=>row.box.id==='under-inbox')?.depth).toBe(1);
 });
});
