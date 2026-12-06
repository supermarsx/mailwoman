import {describe,expect,it} from 'vitest';
import {hiddenFromNavigation,indexById,rowIndex,sameFolder,samePlace,withAncestors} from './folderIndex.ts';
import {folderIsHidden} from '../Settings/folderPreferenceModel.ts';

type Box={id:string;name:string;parentId:string|null;role:string|null;totalEmails:number;unreadEmails:number;[key:string]:unknown};
const box=(id:string,parentId:string|null=null,extra:Record<string,unknown>={}):Box=>({id,name:id.toUpperCase(),parentId,role:null,totalEmails:1,unreadEmails:0,...extra});

describe('folder index',()=>{
 it('finds every folder by id and keeps the first of a repeated id, as a list scan would',()=>{
  const first=box('a'),second={...box('a'),name:'second'},other=box('b');
  const index=indexById([first,other,second]);
  expect(index.size).toBe(2);expect(index.get('a')).toBe(first);expect(index.get('b')).toBe(other);expect(index.get('missing')).toBeUndefined();
  const list=[first,other,second];
  for(const id of ['a','b','missing'])expect(index.get(id)).toBe(list.find(value=>value.id===id));
 });
 it('indexes the rows of several sections by folder id',()=>{
  const system=[{box:box('inbox'),depth:0,hasChildren:false,expanded:false}];
  const custom=[{box:box('work'),depth:0,hasChildren:true,expanded:true},{box:box('q3','work'),depth:1,hasChildren:false,expanded:false}];
  const index=rowIndex(system,custom);
  expect([...index.keys()]).toEqual(['inbox','work','q3']);
  expect(index.get('q3')).toBe(custom[1]);expect(index.get('work')?.expanded).toBe(true);
  expect(rowIndex().size).toBe(0);
 });
 it('compares the place of a row by depth, children and expansion only',()=>{
  const place={depth:1,hasChildren:true,expanded:false};
  expect(samePlace(place,{...place})).toBe(true);
  expect(samePlace(undefined,undefined)).toBe(true);
  expect(samePlace(place,undefined)).toBe(false);
  expect(samePlace(place,{...place,depth:2})).toBe(false);
  expect(samePlace(place,{...place,hasChildren:false})).toBe(false);
  expect(samePlace(place,{...place,expanded:true})).toBe(false);
 });
 it('treats a copy of a folder as the same folder and any changed, added or removed field as a different one',()=>{
  const folder=box('a',null,{myRights:{mayReadItems:true,maySetSeen:true},mailwomanPath:'A'});
  expect(sameFolder(folder,folder)).toBe(true);
  expect(sameFolder(folder,JSON.parse(JSON.stringify(folder)))).toBe(true);
  expect(sameFolder(folder,{...folder,unreadEmails:1})).toBe(false);
  expect(sameFolder(folder,{...folder,name:'B'})).toBe(false);
  expect(sameFolder(folder,{...folder,parentId:'x'})).toBe(false);
  expect(sameFolder(folder,{...folder,myRights:{mayReadItems:true,maySetSeen:false}})).toBe(false);
  expect(sameFolder(folder,{...folder,myRights:{mayReadItems:true}})).toBe(false);
  expect(sameFolder(folder,{...folder,extra:1})).toBe(false);
  const {mailwomanPath:_dropped,...without}=folder;
  expect(sameFolder(folder,without as typeof folder)).toBe(false);
  expect(sameFolder(folder,undefined)).toBe(false);expect(sameFolder(undefined,undefined)).toBe(true);
  expect(sameFolder({...folder,role:null},{...folder,role:undefined} as unknown as typeof folder)).toBe(false);
 });
 it('collects ids with their ancestors and stops on a cycle or a missing parent',()=>{
  const boxes=[box('a'),box('b','a'),box('c','b'),box('d'),box('x','y'),box('y','x'),box('orphan','gone')];
  const index=indexById(boxes);
  expect([...withAncestors(index,['c'])].sort()).toEqual(['a','b','c']);
  expect([...withAncestors(index,['c','d','missing'])].sort()).toEqual(['a','b','c','d']);
  expect([...withAncestors(index,['x'])].sort()).toEqual(['x','y']);
  expect([...withAncestors(index,['orphan'])]).toEqual(['orphan']);
  expect(withAncestors(index,[]).size).toBe(0);
 });
 it('hides the same folders as folderIsHidden: a hidden folder, what is below it, never the inbox, and it ends on a cycle',()=>{
  const boxes=[box('inbox',null,{role:'inbox'}),box('sub','inbox'),box('deep','sub'),box('a'),box('b','a'),box('c','b'),box('d'),box('x','y'),box('y','x'),box('orphan','gone'),box('self','self')];
  const index=indexById(boxes);
  for(const hidden of [[],['a'],['b'],['inbox'],['inbox','sub'],['x'],['gone'],['self'],['d','c','missing'],['a','b','c','d','x','y','orphan','self','sub','deep','inbox']]){
   const expected=boxes.filter(folder=>folderIsHidden(folder,boxes,{folderHidden:hidden})).map(folder=>folder.id);
   expect(boxes.filter(folder=>hiddenFromNavigation(folder,index,new Set(hidden))).map(folder=>folder.id),JSON.stringify(hidden)).toEqual(expected);
  }
  expect(boxes.filter(folder=>hiddenFromNavigation(folder,index,new Set(['inbox','sub']))).map(folder=>folder.id)).toEqual(['sub','deep']);
  // A folder shown under a visual parent: the walk starts from that parent and continues through the stored ones.
  const moved={...box('d'),parentId:'c'};
  for(const hidden of [['a'],['d'],['c'],['x']])expect(hiddenFromNavigation(moved,index,new Set(hidden)),JSON.stringify(hidden)).toBe(folderIsHidden(moved,boxes,{folderHidden:hidden}));
  expect(hiddenFromNavigation(moved,index,new Set(['a']))).toBe(true);
 });
});
