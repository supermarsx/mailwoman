import {describe, expect, it} from 'vitest';
import type {Email} from '../api/jmap-types.ts';
import {indexThreadSummaries, indexVisualRows} from './messageListIndexes.ts';
import {groupThreads, threadKey} from './threads.ts';
import {mentionsAny} from '../modules/mentions/metadata.ts';

const own = [' me@example.test ', 'alias@example.test'];
function fixture(n:number):Email[] {
  return Array.from({length:n}, (_,i)=>({
    id:String(i), from:[], to:[], subject:'Sample', preview:'', threadId:String(Math.floor(i/3)),
    receivedAt:'2026-01-01T00:00:00Z', mailboxIds:{inbox:true},
    keywords:i%3===0?{$answered:true}:i%3===1?{$forwarded:true}:{},
    ...(i%11===2?{mailwomanMentions:['ALIAS@example.test']}:{}),
  } as Email));
}

describe('message list indexes',()=>{
  it('combines markers on separate members and preserves list and selection order',()=>{
    const messages=fixture(6);
    const summaries=indexThreadSummaries(messages, own);
    expect(summaries.get('0')).toEqual({ids:['0','1','2'],answered:true,forwarded:true,mentioned:true});
    expect(summaries.get('1')?.mentioned).toBe(false);
    const rows=groupThreads(messages,new Set(['0']));
    const {ids,positions}=indexVisualRows(rows);
    expect(ids).toEqual(['h:0','m:0','m:1','m:2','h:1']);
    expect([...positions.values()]).toEqual([0,1,2,3,4]);
  });

  it('drops stale flags and positions when members disappear',()=>{
    const messages=fixture(6).slice(2);
    const summaries=indexThreadSummaries(messages, []);
    expect(summaries.get('0')).toEqual({ids:['2'],answered:false,forwarded:false,mentioned:false});
    const {positions}=indexVisualRows(groupThreads(messages,new Set()));
    expect(positions.has('h:0')).toBe(false);
    expect(positions.get('m:2')).toBe(0);
    expect(positions.get('h:1')).toBe(1);
  });

  it.runIf(process.env['MW_LIST_BENCH']==='1')('compares derived index costs without rendering or grouping',()=>{
    const messages=fixture(50000);
    for(const enabled of [false,true]){
      const rows=groupThreads(messages,new Set(),enabled);
      const oldId=(row:typeof rows[number])=>row.kind==='head'?'h:'+row.key:'m:'+row.email.id;
      const before=()=>{
        const threads=new Map(messages.map(m=>[m.id,threadKey(m)]));
        const answered=new Set(messages.filter(m=>m.keywords?.['$answered']===true).map(threadKey));
        const mentioned=new Set(messages.filter(m=>mentionsAny(m.mailwomanMentions,own)).map(threadKey));
        const forwarded=new Set(messages.filter(m=>m.keywords?.['$forwarded']===true).map(threadKey));
        const members=new Map<string,string[]>();
        for(const m of messages){
          const key=threadKey(m),ids=members.get(key);
          if(ids)ids.push(m.id);else members.set(key,[m.id]);
        }
        return [threads,answered,mentioned,forwarded,members,new Map(rows.map(r=>[oldId(r),r])),rows.map(oldId)];
      };
      const after=()=>[enabled?indexThreadSummaries(messages,own):undefined,indexVisualRows(rows)];
      const times=[[] as number[],[] as number[]];
      for(let i=0;i<17;i++)for(const arm of i%2?[1,0]:[0,1]){
        const start=performance.now();
        if(arm)after();else before();
        if(i>=4)times[arm]!.push(performance.now()-start);
      }
      console.log('50k messages, no reply drafts, conversations:',enabled,'median ms before/after:',times.map(t=>t.sort((a,b)=>a-b)[6]));
    }
  },30000);
});
