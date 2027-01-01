import {expect,it,vi} from 'vitest';
import type {Email} from '../../api/jmap-types.ts';
import {reconcileHeaders} from './mailPage.ts';

it('retains a 10k-row window on a no-op, indexes once on insertion and preserves all header changes',()=>{
  const before=Array.from({length:10000},(_,i)=>({
    id:String(i),to:[],receivedAt:'2026-01-01T00:00:00Z',subject:'same',from:[{email:'person@example.org',name:'Person'}],
    keywords:{$seen:true},mailboxIds:{inbox:true},preview:'preview',
  } as Email));
  const index=vi.fn(()=>new Map(before.map(row=>[row.id,row])));
  const page=structuredClone(before);
  expect(reconcileHeaders(before,page,index)).toBe(before);
  expect(index).not.toHaveBeenCalled();
  page.unshift({...page[0]!,id:'new'});
  page[40]!.from![0]!.name='Changed';
  page[60]!.keywords={};
  Object.assign(page[80]!,{extension:{category:'work'}});
  const result=reconcileHeaders(before,page,index);
  expect(index).toHaveBeenCalledTimes(1);
  expect(result.filter((row,i)=>row===before[i-1])).toHaveLength(9997);
  for(const i of [0,40,60,80])expect(result[i]).toBe(page[i]);
  expect(page[1]).not.toBe(before[0]);
});
