import {afterEach,expect,it,vi} from 'vitest';
import {createRoot} from 'solid-js';
import {createMailSlice,type MailSlice} from './mail.ts';
import type {Client} from '../../api/client.ts';
import {CAP_MAIL,type Email,type JmapRequest,type JmapResponse} from '../../api/jmap-types.ts';
import {suspendAccountPreferences} from '../../api/accountPreferenceLifecycle.ts';
import {clearUndoHistory} from '../undoHistory.ts';

afterEach(()=>{suspendAccountPreferences();clearUndoHistory();});
function server(options:{omitTotal?:boolean;refuse?:string}={}){
 const emails=new Map<string,Email>(Array.from({length:125},(_,index)=>{const id=`m${index}`;return [id,{id,subject:`${index<75?'Project':'Other'} ${index}`,mailboxIds:{inbox:true},from:[{name:'Sender',email:'sender@example.test'}],to:[],receivedAt:new Date(Date.UTC(2026,10,28)-index*1000).toISOString(),preview:'Header',keywords:{}} satisfies Email] as const;}));
 const calls:JmapRequest[]=[],positions:number[]=[];let revision=0;
 const boxes=['inbox','archive','trash','junk'].map((role,index)=>({id:role,name:role,parentId:null,role,sortOrder:index,totalEmails:125,unreadEmails:125}));
 const filter=(message:Email,value:Record<string,unknown>):boolean=>value['operator']==='AND'?(value['conditions'] as Record<string,unknown>[]).every(condition=>filter(message,condition)):(!value['inMailbox']||message.mailboxIds[String(value['inMailbox'])]===true)&&(!value['text']||message.subject?.includes(String(value['text']))===true);
 const client:Client={login:async()=>({username:'reader@example.test',accountId:'acct1',storageAuthority:'matching-test-authority'}),logout:async()=>{},me:async()=>({username:'reader@example.test',accountId:'acct1',storageAuthority:'matching-test-authority'}),session:async()=>({capabilities:{},accounts:{acct1:{name:'Fixture',isPersonal:true,isReadOnly:false,accountCapabilities:{}}},primaryAccounts:{[CAP_MAIL]:'acct1'},username:'reader@example.test',apiUrl:'/jmap/api',downloadUrl:'/d',uploadUrl:'/u',eventSourceUrl:'/e',state:'s'}),sanitize:async html=>html,onNetwork:()=>()=>{},jmap:vi.fn(async(request):Promise<JmapResponse>=>{
  calls.push(structuredClone(request));let ids:string[]=[];const responses:JmapResponse['methodResponses']=[];
  for(const [method,args,tag] of request.methodCalls){
   let result:Record<string,unknown>={};
   if(method==='Mailbox/get')result={accountId:'acct1',state:'s',list:boxes,notFound:[]};
   else if(method==='Email/query'){const all=[...emails.values()].filter(message=>filter(message,args['filter'] as Record<string,unknown>??{}));const position=Number(args['position']??0),limit=Number(args['limit']??50);positions.push(position);ids=all.slice(position,position+limit).map(message=>message.id);result={accountId:'acct1',queryState:`q${revision}`,position,ids,...(options.omitTotal?{}:{total:all.length})};}
   else if(method==='Email/get'){const requested=Array.isArray(args['ids'])?args['ids'] as string[]:ids;result={accountId:'acct1',state:'s',list:requested.flatMap(id=>emails.has(id)?[emails.get(id)!]:[]),notFound:[]};}
   else if(method==='Email/set'){const updated:Record<string,unknown>={},notUpdated:Record<string,unknown>={};for(const [id,patch] of Object.entries(args['update'] as Record<string,Record<string,unknown>>??{})){if(id===options.refuse){notUpdated[id]={type:'forbidden'};continue;}const original=emails.get(id);if(!original){notUpdated[id]={type:'notFound'};continue;}let message:Email={...original,keywords:{...original.keywords}};for(const [path,value] of Object.entries(patch)){if(path==='mailboxIds')message={...message,mailboxIds:value as Record<string,boolean>};else if(path.startsWith('keywords/')){if(value===null)delete message.keywords![path.slice(9)];else message.keywords![path.slice(9)]=value===true;}}emails.set(id,message);updated[id]=null;}result={accountId:'acct1',oldState:'s',newState:'s',updated,notUpdated};}
   responses.push([method,result,tag]);
  }
  return {sessionState:'s',methodResponses:responses};
 })};
 return {client,emails,calls,positions,change:()=>{revision++;}};
}
async function run(fixture:ReturnType<typeof server>,body:(mail:MailSlice)=>Promise<void>){await createRoot(async dispose=>{try{const mail=createMailSlice({client:fixture.client,showToast:vi.fn()});await mail.login({username:'reader@example.test',password:'fixture'});await body(mail);}finally{dispose();}});}
it('selects all matching rows from position zero after a window jump and retains offscreen action targets',async()=>{
 const fixture=server();await run(fixture,async mail=>{await mail.loadMore({position:50});fixture.positions.length=0;const range=mail.loadedRange();expect(await mail.selectAllMatchingMessages(new AbortController().signal)).toBe(125);expect(fixture.positions).toEqual([0,50,100,0]);expect(mail.loadedRange()).toEqual(range);expect(mail.listMessages()).toHaveLength(50);expect(mail.selectedIds().size).toBe(125);expect(mail.actionTargets()).toHaveLength(125);});
});
it('captures the complete current search and keeps paging when the server omits a total',async()=>{
 const fixture=server({omitTotal:true});await run(fixture,async mail=>{await mail.searchMessages('Project');fixture.positions.length=0;const snapshot=await mail.captureMatchingMessages(new AbortController().signal);expect(snapshot.messages).toHaveLength(75);expect(snapshot.messages.every(message=>message.subject?.startsWith('Project'))).toBe(true);expect(fixture.positions).toEqual([0,50,75]);await snapshot.verify(new AbortController().signal);});
});
it('rejects a changing query and cancellation without replacing the prior selection',async()=>{
 const fixture=server();await run(fixture,async mail=>{mail.setSelection(['m1']);await expect(mail.selectAllMatchingMessages(new AbortController().signal,count=>{if(count===50)fixture.change();})).rejects.toMatchObject({name:'MailQueryInconsistent',reason:'matching-query-changed'});expect([...mail.selectedIds()]).toEqual(['m1']);const abort=new AbortController();await expect(mail.selectAllMatchingMessages(abort.signal,()=>abort.abort())).rejects.toMatchObject({name:'AbortError'});expect([...mail.selectedIds()]).toEqual(['m1']);expect(fixture.calls.some(request=>request.methodCalls.some(call=>call[0]==='Email/set'))).toBe(false);});
});
it('refuses verification after the active folder or search changes',async()=>{
 const fixture=server();await run(fixture,async mail=>{const snapshot=await mail.captureMatchingMessages(new AbortController().signal);await mail.searchMessages('Other');expect(snapshot.current()).toBe(false);await expect(snapshot.verify(new AbortController().signal)).rejects.toMatchObject({name:'AbortError'});});
});
it('applies read and relocation batches to unloaded headers and reports refused IDs accurately',async()=>{
 const fixture=server({refuse:'m60'});await run(fixture,async mail=>{await mail.loadMore({position:50});const snapshot=await mail.captureMatchingMessages(new AbortController().signal),batch=snapshot.messages.slice(0,100);const read=await mail.applyMatchingMessageBatch('read',batch);expect(read).toHaveLength(99);expect(read).not.toContain('m60');expect(fixture.emails.get('m0')?.keywords?.['$seen']).toBe(true);expect(fixture.emails.get('m60')?.keywords?.['$seen']).not.toBe(true);const moved=await mail.applyMatchingMessageBatch('archive',batch);expect(moved).toHaveLength(99);expect(moved).not.toContain('m60');expect(fixture.emails.get('m0')?.mailboxIds['archive']).toBe(true);expect(fixture.emails.get('m60')?.mailboxIds['inbox']).toBe(true);});
});
