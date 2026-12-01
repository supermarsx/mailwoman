import {afterEach,expect,it,vi} from 'vitest';
import {activateAccountPreferences,preferenceAccount,suspendAccountPreferences} from './accountPreferenceLifecycle.ts';
import {apiFetch} from './http.ts';
import {probeWorkspaceMailbox,readWorkspaceNotifications,readLinkedMailboxIdentity,transferWorkspaceMessage,workspaceMessages,updateWorkspaceMessages,workspaceEffectiveSettings,replayWorkspaceFolders,type WorkspaceMailbox} from './workspaceMail.ts';
import type {Email,Mailbox} from './jmap-types.ts';

vi.mock('./http.ts',()=>({apiFetch:vi.fn()}));
const mock=vi.mocked(apiFetch);
function unopened():WorkspaceMailbox {
 activateAccountPreferences('primary','primary_authority_1234');
 return {owner:preferenceAccount()!,linkId:'unopened',accountId:'other',label:'Other',storageAuthority:'other_authority_1234',current:false};
}
it('preserves unknown upstream counters and verifies the targeted account',async()=>{
 const target=unopened(),signal=new AbortController().signal;
 const folders=[{name:'INBOX',role:'inbox',total:93,unread:null},{name:'Other',role:null,total:null,unread:null}];
 mock.mockResolvedValueOnce(Response.json({upstream:true,accountId:'other',folders}));
 await expect(probeWorkspaceMailbox(target,signal)).resolves.toEqual(folders);
 expect(mock).toHaveBeenCalledWith('/api/mail/status',expect.objectContaining({mailboxTarget:target,method:'POST',signal,pace:'background',body:JSON.stringify({accountId:'other'})}));
 mock.mockResolvedValueOnce(Response.json({upstream:true,accountId:'primary',folders}));
 await expect(probeWorkspaceMailbox(target,signal)).rejects.toThrow();
 mock.mockResolvedValueOnce(Response.json({code:'mailStatusAuthFailed'},{status:502}));
 await expect(probeWorkspaceMailbox(target,signal)).rejects.toMatchObject({name:'ApiError',status:502,code:'mailStatusAuthFailed'});
});
it('requires the proxy to answer the authenticated Mailbox/get for the unopened account',async()=>{
 const target=unopened(),signal=new AbortController().signal;
 const fallback=()=>mock.mockResolvedValueOnce(Response.json({accountId:'other',upstream:false}));
 fallback();
 mock.mockResolvedValueOnce(Response.json({methodResponses:[['Mailbox/get',{accountId:'other',list:[{id:'f',name:'Boîte',role:'inbox',unreadEmails:7,totalEmails:15}]},'folders']]}));
 await expect(probeWorkspaceMailbox(target,signal)).resolves.toEqual([{id:'f',name:'Boîte',role:'inbox',total:15,unread:7}]);
 const request=mock.mock.calls[1]!;
 expect(request[0]).toBe('/jmap/api');expect(request[1]).toMatchObject({mailboxTarget:target,method:'POST',signal,pace:'background'});
 expect(JSON.parse(String(request[1]?.body)).methodCalls[0]).toMatchObject(['Mailbox/get',{accountId:'other'},'folders']);
 for(const row of [['Mailbox/get',{accountId:'primary',list:[]},'folders'],['Email/get',{accountId:'other',list:[]},'folders'],['Mailbox/get',{accountId:'other',list:[]},'wrong']]){
  fallback();mock.mockResolvedValueOnce(Response.json({methodResponses:[row]}));
  await expect(probeWorkspaceMailbox(target,signal)).rejects.toThrow();
 }
 fallback();mock.mockResolvedValueOnce(Response.json({methodResponses:[['error',{type:'forbidden'},'folders']]}));
 await expect(probeWorkspaceMailbox(target,signal)).rejects.toMatchObject({status:403});
 fallback();mock.mockResolvedValueOnce(Response.json({code:'linkedAccountReauthenticationRequired'},{status:409}));
 await expect(probeWorkspaceMailbox(target,signal)).rejects.toMatchObject({name:'ApiError',status:409,code:'linkedAccountReauthenticationRequired'});
 fallback();mock.mockResolvedValueOnce(Response.json({methodResponses:[['error',{type:'forbidden',code:'feature_disabled'},'folders']]}));
 await expect(probeWorkspaceMailbox(target,signal)).rejects.toMatchObject({name:'ApiError',status:403,code:'feature_disabled'});
});
it('keeps Smart Archive settings and membership replay bound to the source and refuses later user moves',async()=>{
 activateAccountPreferences('account','primary_authority_1234');const source:WorkspaceMailbox={linkId:'linked-b',accountId:'b',storageAuthority:'linked_authority_12345',owner:preferenceAccount()!,label:'Other',current:false};
 const signal=new AbortController().signal;
 mock.mockImplementation(async(path,init)=>{expect(init).toMatchObject({mailboxTarget:source,signal,redirect:'error'});if(path.endsWith('/api/settings'))return Response.json({settings:{'mail.smartArchive.enabled':{value:false,locked:true,source:'global'}}});const body=JSON.parse(String(init?.body));if(body.methodCalls[0][0]==='Email/get')return Response.json({methodResponses:[['Email/get',{accountId:'b',list:[{id:'same',mailboxIds:{work:true}}]},'smart-replay-get']]});expect(body.methodCalls[0][1]).toMatchObject({accountId:'b',update:{same:{mailboxIds:{inbox:true,label:true}}}});return Response.json({methodResponses:[['Email/set',{updated:{same:null}},'smart-replay-set']]});});
 expect((await workspaceEffectiveSettings(source,signal))['mail.smartArchive.enabled']).toMatchObject({value:false,locked:true});
 await replayWorkspaceFolders(source,[{id:'same',expected:{work:true},folders:{inbox:true,label:true}}],signal);
 mock.mockClear();mock.mockResolvedValue(Response.json({methodResponses:[['Email/get',{accountId:'b',list:[{id:'same',mailboxIds:{movedElsewhere:true}}]},'smart-replay-get']]}));
 await expect(replayWorkspaceFolders(source,[{id:'same',expected:{work:true},folders:{inbox:true}}],signal)).rejects.toThrow('moved');expect(mock).toHaveBeenCalledOnce();
});
it('keeps inactive identity probes scoped, abortable and out of durable offline clients',async()=>{
 activateAccountPreferences('account','primary_authority_1234');
 const signal=new AbortController().signal;
 mock.mockImplementation(async(path,init)=>{expect(init).toMatchObject({mailboxContext:'linked-b',cache:'no-store',redirect:'error',pace:'background',promptStepUp:false,signal});return Response.json(path.endsWith('/api/me')?{accountId:'b',storageAuthority:'linked_authority_12345'}:{state:'session'});});
 expect(await readLinkedMailboxIdentity('linked-b',signal)).toMatchObject({user:{accountId:'b'},discovery:{state:'session'}});expect(mock).toHaveBeenCalledTimes(2);
 mock.mockImplementation(async()=>{const response=Response.json({state:'foreign'});vi.spyOn(response,'json').mockImplementation(async()=>{activateAccountPreferences('other','foreign_authority_1234');return {state:'foreign'};});return response;});
 await expect(readLinkedMailboxIdentity('linked-b',signal)).rejects.toMatchObject({name:'AbortError'});
});
it('keeps query totals, unread totals and keyword writes bound to their source account',async()=>{
 activateAccountPreferences('account','primary_authority_1234');const owner=preferenceAccount()!;
 const source:WorkspaceMailbox={linkId:'linked-b',accountId:'b',storageAuthority:'linked_authority_12345',owner,label:'Other',current:false};
 const boxes=[{id:'inbox',role:'inbox',myRights:{maySetKeywords:true,maySetSeen:true,mayRemoveItems:true}},{id:'trash',role:'trash',myRights:{mayAddItems:true}}] as unknown as Mailbox[];
 mock.mockImplementation(async(_url,init)=>{expect(init?.mailboxTarget).toBe(source);const request=JSON.parse(String(init?.body));
  if(request.methodCalls[0][0]==='Email/set'){expect(request.methodCalls[0][1]).toMatchObject({accountId:'b',update:{same:{'keywords/$seen':true}}});return Response.json({methodResponses:[['Email/set',{updated:{same:null},notUpdated:{refused:{type:'forbidden'}}},'update']]});}
  expect(request.methodCalls[0][1]).toMatchObject({accountId:'b',calculateTotal:true,sort:[{property:'subject',isAscending:true},{property:'receivedAt',isAscending:false}]});
  return Response.json({methodResponses:[['Email/query',{ids:['same'],position:0,total:7},'query'],['Email/get',{list:[{id:'same',mailboxIds:{inbox:true},keywords:{}}]},'rows'],['Email/query',{total:4},'unread']]});
 });
 const result=await workspaceMessages(source,boxes,'inbox','',0,new AbortController().signal,'subject');expect(result).toMatchObject({total:7,unread:4,next:1});
 expect(await updateWorkspaceMessages(source,boxes,[{id:'same',mailboxIds:{inbox:true}} as unknown as Email],'read',new AbortController().signal)).toEqual(['same']);
});
afterEach(()=>{mock.mockReset();suspendAccountPreferences();});

function scenario(receipt:object,moveConfirmed=true){
 activateAccountPreferences('a','primary_authority_1234');
 const owner=preferenceAccount()!;
 const source:WorkspaceMailbox={linkId:null,accountId:'a',storageAuthority:'primary_authority_1234',owner,label:'Primary',current:true};
 const target:WorkspaceMailbox={linkId:'linked-b',accountId:'b',storageAuthority:'linked_authority_12345',owner,label:'Other',current:false};
 const mutations:string[]=[];
 mock.mockImplementation(async (url,init)=>{
  const mailbox=init?.mailboxTarget;
  if(url.includes('/api/import/formats'))return Response.json({engineMode:true,available:true,maxBytes:1024});
  if(url.includes('/api/export/')){
   expect(mailbox).toBe(source);
   return new Response('Subject: Test\r\n\r\nBody');
  }
  if(url.includes('/api/import/eml')){
   expect(mailbox).toBe(target);
   mutations.push('import');
   return Response.json(receipt);
  }
  const request=JSON.parse(String(init?.body)) as {methodCalls:[string,Record<string,unknown>,string][]};
  const [method,args,id]=request.methodCalls[0]!;
  expect(args['accountId']).toBe(mailbox?.accountId);
  if(method==='Mailbox/get')return Response.json({methodResponses:[[method,{list:mailbox===source?[
   {id:'inbox',role:'inbox',myRights:{mayRemoveItems:true}},
   {id:'trash',role:'trash',myRights:{mayAddItems:true}},
  ]:[{id:'work',myRights:{mayAddItems:true}}]},id]]});
  if(method==='Email/get')return Response.json({methodResponses:[[method,{state:'s1',list:[{id:'m',blobId:'raw',mailboxIds:{inbox:true}}]},id]]});
  expect(mailbox).toBe(source);
  expect(args).toMatchObject({ifInState:'s1',update:{m:{mailboxIds:{trash:true}}}});
  mutations.push('trash');
  return Response.json({methodResponses:[[method,moveConfirmed?{updated:{m:null}}:{notUpdated:{m:{type:'stateMismatch'}}},id]]});
 });
 const run=()=>transferWorkspaceMessage({source,target,emailId:'m',folderId:'work',move:true,signal:new AbortController().signal,allowed:()=>true});
 return {run,mutations};
}

it('moves the original only after the other mailbox confirms the durable import',async()=>{
 const {run,mutations}=scenario({imported:1,failed:0,total:1,mailboxId:'work'});
 await expect(run()).resolves.toBe('moved');
 expect(mutations).toEqual(['import','trash']);
});

it('leaves the source alone when the import acknowledgement is ambiguous',async()=>{
 const {run,mutations}=scenario({imported:1,failed:0,total:1,mailboxId:'unexpected'});
 await expect(run()).resolves.toBe('import-unconfirmed');
 expect(mutations).toEqual(['import']);
});

it('reports a confirmed copy separately from an unconfirmed source update',async()=>{
 const {run,mutations}=scenario({imported:1,failed:0,total:1,mailboxId:'work'},false);
 await expect(run()).resolves.toBe('source-unconfirmed');
 expect(mutations).toEqual(['import','trash']);
});

it('uses supported flat filters for both the unified page and its unread count',async()=>{
 activateAccountPreferences('account','primary_authority_1234');const owner=preferenceAccount()!;
 const target:WorkspaceMailbox={linkId:null,accountId:'a',storageAuthority:'primary_authority_1234',owner,label:'Primary',current:true};
 const boxes=[{id:'inbox',role:'inbox'},{id:'archive',role:'archive'},{id:'hidden',role:'trash'}] as unknown as Mailbox[];
 mock.mockImplementation(async(_url,init)=>{const body=JSON.parse(String(init?.body));const [query,,unread]=body.methodCalls;expect(query[1].filter).toEqual({inMailboxes:['inbox','archive']});expect(unread[1].filter).toEqual({inMailboxes:['inbox','archive'],notKeyword:'$seen'});return Response.json({methodResponses:[['Email/query',{ids:[],position:0,total:0},'query'],['Email/get',{list:[]},'rows'],['Email/query',{total:0},'unread']]});});
 expect(await workspaceMessages(target,boxes,'all','',0,new AbortController().signal,'newest',false,['inbox','archive'])).toMatchObject({total:0,unread:0,next:null});
 expect(mock).toHaveBeenCalledTimes(1);
 expect(await workspaceMessages(target,boxes,'trash','',0,new AbortController().signal,'newest',false,['inbox'])).toMatchObject({rows:[],next:null});expect(mock).toHaveBeenCalledTimes(1);
});

it('loads an inactive account policy through its verified target and rejects late owner changes',async()=>{
 activateAccountPreferences('account','primary_authority_1234');const owner=preferenceAccount()!;
 const target:WorkspaceMailbox={linkId:'linked-b',accountId:'b',storageAuthority:'linked_authority_12345',owner,label:'Other',current:false};
 mock.mockImplementation(async(path,init)=>{expect(path).toBe('/api/account/notifications');expect(init).toMatchObject({mailboxTarget:target,cache:'no-store',redirect:'error'});return Response.json({enabled:true,rules:[],quietHours:{enabled:false}});});
 expect((await readWorkspaceNotifications(target)).enabled).toBe(true);
 mock.mockImplementation(async()=>{const response=Response.json({enabled:true});vi.spyOn(response,'json').mockImplementation(async()=>{activateAccountPreferences('other','foreign_authority_1234');return {enabled:true};});return response;});
 await expect(readWorkspaceNotifications(target)).rejects.toMatchObject({name:'AbortError'});
});
