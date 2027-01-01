import {describe,expect,it} from 'vitest';
import {entryMatches,forcePinnedIds,mergeOrder} from './folderPolicy.ts';
const f=(id:string,name:string,extra:Record<string,unknown>={})=>({id,name,parentId:null as string|null,role:null as string|null,totalEmails:0,unreadEmails:0,...extra});
const folders=[f('1','Inbox',{role:'inbox'}),f('2','Support',{mailwomanPath:'Shared/Support'}),f('3','Zed'),f('4','Alpha'),f('5','Sent',{role:'sent'})];
describe('folder policy entries',()=>{
 it('matches roles, paths and plain names, ignoring case',()=>{
  expect(entryMatches('role:inbox',folders[0]!)).toBe(true);
  expect(entryMatches('shared/support',folders[1]!)).toBe(true);
  expect(entryMatches('support',folders[1]!)).toBe(true);
  expect(entryMatches('Other/Support',folders[1]!)).toBe(false);
 });
 it('lists force-pinned ids in entry order and skips entries without a folder',()=>{
  expect(forcePinnedIds(folders,['role:sent','missing','Shared/Support'])).toEqual(['5','2']);
 });
});
describe('merging the stored order with the server folders',()=>{
 it('keeps the stored order, ignores unknown ids and appends new folders at the end',()=>{
  expect(mergeOrder(folders,['4','gone','1'],[],'end')).toEqual(['4','1','2','3','5']);
 });
 it('slots new folders alphabetically among their siblings when asked',()=>{
  const out=mergeOrder([f('a','Beta'),f('b','Delta'),f('c','Alpha'),f('d','Charlie')],['a','b'],[],'alphabetical');
  expect(out).toEqual(['c','a','d','b']);
 });
 it('starts from the admin template when the user has no order of their own',()=>{
  expect(mergeOrder(folders,undefined,['role:sent','Alpha'],'end')).toEqual(['5','4','1','2','3']);
  expect(mergeOrder(folders,['3'],['role:sent'],'end')).toEqual(['3','1','2','4','5']);
 });
});

it('bounds folder ID reads when placing hundreds of new siblings into a partial order',()=>{
 let reads=0;
 const folders=Array.from({length:500},(_,i)=>({
  ...f(String(i),'Folder '+(500-i)),parentId:String(i%12),
  get id(){reads++;return String(i);},
 }));
 const order=mergeOrder(folders,Array.from({length:250},(_,i)=>String(i)),[],'alphabetical');
 expect(reads).toBeLessThanOrEqual(6*folders.length);
 expect(new Set(order).size).toBe(500);
 expect(order.filter(id=>Number(id)<250)).toEqual(Array.from({length:250},(_,i)=>String(i)));
});

it('matches sequential sibling insertion for interleaved manual order, ties and new parent groups',()=>{
 const collator=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
 const names=['Team 11','team 2','Team 1','Alpha','Beta','Beta','Zulu'];
 for(let trial=0;trial<32;trial++){
  const rows=Array.from({length:35},(_,i)=>f(String(i),names[(i*3+trial)%names.length]!,{parentId:i%5?String((i+trial)%6):null}));
  const known=rows.filter((_,i)=>i%(2+trial%5)===0);
  const expected=known.slice();
  for(const row of rows.filter(row=>!known.includes(row)).sort((a,b)=>collator.compare(a.name,b.name))){
   const siblings=expected.filter(item=>item.parentId===row.parentId);
   const next=siblings.find(item=>collator.compare(item.name,row.name)>0);
   const at=next?expected.indexOf(next):siblings.length?expected.indexOf(siblings.at(-1)!)+1:expected.length;
   expected.splice(at,0,row);
  }
  const saved=['missing',...known.map(row=>row.id),known[0]!.id];
  expect(mergeOrder(rows,saved,[],'alphabetical')).toEqual(expected.map(row=>row.id));
 }
});
