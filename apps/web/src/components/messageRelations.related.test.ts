import {describe,expect,it,vi} from 'vitest';
import {CAP_MAIL_RELATIONS,type JmapRequest,type JmapResponse,type JmapSession} from '../api/jmap-types.ts';
import {mkEmail} from './appHarness.tsx';
import {fetchRelatedMessages} from './messageRelations.ts';

const original=mkEmail('source',{threadId:'original',keywords:{$answered:true,$forwarded:true}});
const scopedSession=(capabilities:Record<string,unknown>)=>({capabilities,accounts:{acct:{accountCapabilities:capabilities}}} as unknown as JmapSession);
const signal=()=>new AbortController().signal;
const historical=(members:ReturnType<typeof mkEmail>[]):JmapResponse=>({sessionState:'s',methodResponses:[
 ['Email/get',{accountId:'acct',list:[{id:'source',messageId:['source@example.org']}]},'self'],
 ['Thread/get',{accountId:'acct',list:[{id:'original',emailIds:members.map(member=>member.id)}]},'thread'],
 ['Email/get',{accountId:'acct',list:members},'members'],
]});

describe('related-message badge lookups',()=>{
 it('loads confirmed cross-thread forwards and keeps deduplicated historical results',async()=>{
  const across=mkEmail('across',{threadId:'different',subject:'Sent copy',sentAt:'2026-03-02T00:00:00Z'});
  const old=mkEmail('old',{subject:'Fwd: Plans',mailboxIds:{sent:true},references:['source@example.org'],sentAt:'2026-03-01T00:00:00Z'});
  const unrelated=mkEmail('not-in-relation',{subject:'Fwd: Other'});
  const draft=mkEmail('draft',{keywords:{$draft:true}});
  const client={session:vi.fn(async()=>scopedSession({[CAP_MAIL_RELATIONS]:{}})),jmap:vi.fn(async(body:JmapRequest):Promise<JmapResponse>=>{
   if(!body.using.includes(CAP_MAIL_RELATIONS))return historical([old,across]);
   return {sessionState:'s',methodResponses:[
    ['MailRelation/get',{accountId:'acct',emailIds:['across','old','draft'],hasMore:true},'relations'],
    ['Email/get',{accountId:'acct',list:[across,old,draft,unrelated]},'sent'],
   ]};
  })};
  const found=await fetchRelatedMessages(client,'acct',original,'forwards',new Set(['sent']),signal());
  expect(found).toEqual({messages:[across,old],hasMore:true});
  const batch=client.jmap.mock.calls.find(([body])=>body.using.includes(CAP_MAIL_RELATIONS))?.[0];
  expect(batch?.methodCalls).toEqual([
   ['MailRelation/get',{accountId:'acct',emailId:'source',kind:'forwarded'},'relations'],
   ['Email/get',expect.objectContaining({accountId:'acct','#ids':{resultOf:'relations',name:'MailRelation/get',path:'/emailIds'}}),'sent'],
  ]);
 });

 it('uses only scoped thread references for sessions without the native extension',async()=>{
  const reply=mkEmail('reply',{references:['source@example.org'],mailboxIds:{sent:true}});
  const client={session:vi.fn(async()=>scopedSession({})),jmap:vi.fn(async(_body:JmapRequest)=>historical([reply]))};
  await expect(fetchRelatedMessages(client,'acct',original,'replies',new Set(['sent']),signal())).resolves.toEqual({messages:[reply],hasMore:false});
  expect(client.jmap).toHaveBeenCalledOnce();
  expect(client.jmap.mock.calls[0]?.[0].using).not.toContain(CAP_MAIL_RELATIONS);
 });
});
