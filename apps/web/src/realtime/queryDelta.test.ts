import {expect,it,vi} from 'vitest';
import {captureQuery,queryAccumulator,reconcileQuery,type QuerySnapshot} from './queryDelta.ts';
import type {Client} from '../api/client.ts';
import type {Email,JmapRequest,JmapResponse} from '../api/jmap-types.ts';
const row=(id:string):Email=>({id,subject:id,keywords:{}} as Email);
const snapshot=(values=['a','b','c']):QuerySnapshot=>({using:['urn:ietf:params:jmap:mail'],accountId:'account',query:{accountId:'account',filter:{inMailbox:'inbox'},limit:50},properties:['id','subject','keywords'],queryState:'q1',emailState:'e1',ids:values,rows:values.map(row),total:values.length});
const deltas=(removed:string[],added:{id:string;index:number}[],updated:string[],total:number):JmapResponse=>({sessionState:'s',methodResponses:[['Email/queryChanges',{accountId:'account',oldQueryState:'q1',newQueryState:'q2',removed,added,total},'delta-query'],['Email/changes',{accountId:'account',oldState:'e1',newState:'e2',created:[],updated,destroyed:[],hasMoreChanges:false},'delta-emails']]});
function api(...responses:JmapResponse[]){const call=vi.fn<Client['jmap']>();for(const response of responses)call.mockResolvedValueOnce(response);return call;}
const get=(rows:Email[]):JmapResponse=>({sessionState:'s',methodResponses:[['Email/get',{accountId:'account',state:'e2',list:rows,notFound:[]},'delta-get']]});
it('reuses the verified snapshot when the cursor, total and complete page are unchanged',async()=>{
 const baseline=snapshot(),unchanged=deltas([],[],[],3);
 unchanged.methodResponses[0]![1]['newQueryState']=baseline.queryState;
 unchanged.methodResponses[1]![1]['newState']=baseline.emailState;
 const call=api(unchanged);
 expect(await reconcileQuery(baseline,call)).toBe(baseline);
 expect(call).toHaveBeenCalledTimes(1);
});
it('updates only changed rows and inserts/removes using the new query indices',async()=>{
 const baseline=snapshot(),changed={...row('c'),keywords:{$seen:true}};
 const call=api(deltas(['b'],[{id:'new',index:0}],['c'],3),get([row('new'),changed]));
 const next=await reconcileQuery(baseline,call);
 expect(next?.ids).toEqual(['new','a','c']);expect(next?.rows[1]).toBe(baseline.rows[0]);expect(next?.rows[2]?.keywords).toEqual({$seen:true});
 expect(call.mock.calls[1]?.[0].methodCalls[0]?.[1]['ids']).toEqual(['new','c']);
 expect(call.mock.calls.flatMap(args=>args[0].methodCalls).some(([method])=>method==='Email/query')).toBe(false);
 expect(baseline.ids).toEqual(['a','b','c']);
});
it('requests a fresh baseline after cannotCalculateChanges without modifying old data',async()=>{
 const baseline=snapshot(),call=api({sessionState:'s',methodResponses:[['error',{type:'cannotCalculateChanges'},'delta-query']]});
 expect(await reconcileQuery(baseline,call)).toBeUndefined();expect(baseline.queryState).toBe('q1');
});
it('requires a fresh query when a cached search delta reports index warming instead of publishing empty rows',async()=>{
 const baseline={...snapshot(),query:{...snapshot().query,filter:{text:'hello'}}};
 const call=api({sessionState:'s',methodResponses:[['error',{type:'serverFail',code:'searchIndexWarming',retryAfterSeconds:2},'delta-query']]});
 expect(await reconcileQuery(baseline,call)).toBeUndefined();expect(baseline.ids).toEqual(['a','b','c']);expect(baseline.rows).toHaveLength(3);
});
it('handles new mail when the cached folder was empty',async()=>{
 const call=api(deltas([],[{id:'new',index:0}],[],1),get([row('new')]));
 expect((await reconcileQuery(snapshot([]),call))?.ids).toEqual(['new']);
});
it('recovers an empty cached search after index repair even when the mail cursor is unchanged',async()=>{
 const baseline={...snapshot([]),query:{...snapshot([]).query,filter:{text:'hello'}}};
 const changed=deltas([],[],[],1);
 changed.methodResponses[0]![1]['newQueryState']='q1';
 changed.methodResponses[1]![1]['newState']='e1';
 const call=api(changed,{sessionState:'e1',methodResponses:[['Email/query',{accountId:'account',queryState:'q1',position:0,ids:['recovered']},'delta-tail']]},get([row('recovered')]));
 const result=await reconcileQuery(baseline,call);
 expect(result?.ids).toEqual(['recovered']);expect(result?.rows.map(email=>email.id)).toEqual(['recovered']);expect(result?.total).toBe(1);
 expect(call.mock.calls[0]?.[0].methodCalls[0]?.[1]).toMatchObject({filter:{text:'hello'},calculateTotal:true,sinceQueryState:'q1'});
 expect(call.mock.calls[1]?.[0].methodCalls[0]?.[1]).toMatchObject({filter:{text:'hello'},position:0,limit:1});
 expect(call.mock.calls[2]?.[0].methodCalls[0]?.[1]['ids']).toEqual(['recovered']);expect(baseline.ids).toEqual([]);
});
it('fetches just the missing tail when removals pull uncached rows into view',async()=>{
 const baseline={...snapshot(),query:{...snapshot().query,limit:3},total:5};
 const call=api(deltas(['b'],[],[],4),{sessionState:'s',methodResponses:[['Email/query',{accountId:'account',queryState:'q2',position:2,ids:['d']},'delta-tail']]},get([row('d')]));
 expect((await reconcileQuery(baseline,call))?.ids).toEqual(['a','c','d']);
 expect(call.mock.calls[1]?.[0].methodCalls[0]?.[1]).toMatchObject({position:2,limit:1});
});
it('rejects a disappearing added message and duplicate or invalid insertion indices',async()=>{
 expect(await reconcileQuery(snapshot(),api(deltas([],[{id:'new',index:0}],[],4),get([])))).toBeUndefined();
 expect(await reconcileQuery(snapshot(),api(deltas([],[{id:'new',index:-1}],[],4)))).toBeUndefined();
});
it('only extends a baseline with contiguous pages from the same query state',()=>{
 const request={using:[],methodCalls:[['Email/query',{accountId:'account',position:3,limit:3},'q'],['Email/get',{accountId:'account'},'g']]} as JmapRequest;
 const response={sessionState:'s',methodResponses:[['Email/query',{queryState:'q2',canCalculateChanges:true,ids:['d']},'q'],['Email/get',{state:'e2',list:[row('d')]},'g']]} as JmapResponse;
 expect(captureQuery(request,response,snapshot())).toBeUndefined();
});
it('reuses unchanged windows and replaces sparse updates without mutating prior headers',async()=>{
 const before=snapshot(Array.from({length:10000},(_,index)=>String(index)));
 const offscreen=await reconcileQuery(before,api(deltas([],[],['another'],10000)));
 expect(offscreen?.ids).toBe(before.ids);
 expect(offscreen?.rows).toBe(before.rows);
 expect(offscreen?.emailState).toBe('e2');
 const changed={...row('9000'),keywords:{$seen:true}};
 const call=api(deltas([],[],['9000','another'],10000),get([changed]));
 const next=await reconcileQuery(before,call);
 expect(next?.ids).toBe(before.ids);
 expect(next?.rows[9000]).toBe(changed);
 expect(next?.rows[8999]).toBe(before.rows[8999]);
 expect(before.rows[9000]?.keywords).toEqual({});
 expect(call.mock.calls[1]?.[0].methodCalls[0]?.[1]['ids']).toEqual(['9000']);
});
it('merges a full batch of interleaved insertions and moved rows against the new positions',async()=>{
 const original=Array.from({length:20000},(_,i)=>'id-'+i);
 const before=snapshot(original);
 const removed=original.slice(0,1000);
 const added=removed.map((id,i)=>({id:i%2?id:'new-'+i,index:i*20}));
 const expected=original.slice(1000);
 for(const {id,index} of added)expected.splice(index,0,id);
 const fresh=added.filter((_,i)=>!(i%2)).map(item=>row(item.id));
 const next=await reconcileQuery(before,api(deltas(removed,added,[],20000),get(fresh.reverse())));
 expect(next?.ids).toEqual(expected);
 expect(next?.rows.map(r=>r.id)).toEqual(expected);
 expect(before.ids[0]).toBe('id-0');
});
it('falls back for duplicate indices, missing updated rows and wrong-account continuations',async()=>{
 expect(await reconcileQuery(snapshot(),api(deltas([],[{id:'x',index:0},{id:'y',index:0}],[],5)))).toBeUndefined();
 expect(await reconcileQuery(snapshot(),api(deltas([],[],['b'],3),get([])))).toBeUndefined();
 const tail:JmapResponse={sessionState:'s',methodResponses:[['Email/query',{accountId:'other',queryState:'q2',position:2,ids:['d']},'delta-tail']]};
 expect(await reconcileQuery(snapshot(),api(deltas(['b'],[],[],3),tail))).toBeUndefined();
 const page=deltas([],[],[],3);
 page.methodResponses[1]![1]['hasMoreChanges']=true;
 const more:JmapResponse={sessionState:'s',methodResponses:[['Email/changes',{accountId:'other',oldState:'e2',newState:'e3',created:[],updated:[],destroyed:[]},'delta-emails']]};
 expect(await reconcileQuery(snapshot(),api(page,more))).toBeUndefined();
});
it('builds a contiguous refresh without changing source pages and rejects cursor drift',()=>{
 const append=queryAccumulator();
 const page=(position:number,id:string,state='q1')=>{
  const request={using:[],methodCalls:[['Email/query',{accountId:'account',position,limit:1},'q'],['Email/get',{accountId:'account'},'g']]} as JmapRequest;
  const response={sessionState:'s',methodResponses:[['Email/query',{queryState:state,canCalculateChanges:true,ids:[id]},'q'],['Email/get',{state:'e1',list:[row(id)]},'g']]} as JmapResponse;
  return {result:append(request,response),response};
 };
 const first=page(0,'a');
 const second=page(1,'b');
 expect(second.result?.ids).toEqual(['a','b']);
 expect(second.result?.rows.map(item=>item.id)).toEqual(['a','b']);
 expect(first.response.methodResponses[0]![1]['ids']).toEqual(['a']);
 expect(page(2,'c','q2').result).toBeUndefined();
 expect(page(3,'d').result).toBeUndefined();
});
