import {loadSettings} from '../../api/settings.ts';
import {readLinkedMailboxIdentity,readWorkspaceJmap} from '../../api/workspaceMail.ts';
import type {LinkedMailboxList} from '../../api/linkedAccounts.ts';
import {clearLinkedMailboxCache} from '../../api/linkedMailboxCache.ts';
import {createRoot} from 'solid-js';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {createMailSlice} from './mail.ts';
import type {Client,Me} from '../../api/client.ts';
import {CAP_MAIL,type JmapRequest,type JmapResponse,type JmapSession} from '../../api/jmap-types.ts';
import {activeLinkedMailbox,installLinkedMailbox,setPrimaryMailboxAuthority} from '../../api/linkedMailboxSession.ts';
import {activateAccountPreferences,preferenceAccount,suspendAccountPreferences} from '../../api/accountPreferenceLifecycle.ts';
vi.mock('../../api/workspaceMail.ts',()=>({readLinkedMailboxIdentity:vi.fn(),readWorkspaceJmap:vi.fn()}));
const {authorize}=vi.hoisted(()=>({authorize:vi.fn(async(id:string)=>({context:{linkId:id,accountId:'same',storageAuthority:'msa1_child_verified'}}))}));
// `list` is what mail.ts asks at sign-in for the mailbox to open first (t40): no
// link is marked, so the sign-in mailbox opens and these tests switch by hand.
vi.mock('../../api/linkedAccounts.ts',()=>({createLinkedAccountsApi:()=>({authorize,list:async()=>({policy:{enabled:true},accounts:[],primaryMailbox:null,primaryFallback:false}),setPrimary:async()=>undefined,dispose:()=>undefined})}));
afterEach(()=>{installLinkedMailbox(null);setPrimaryMailboxAuthority(undefined);suspendAccountPreferences();vi.clearAllMocks();});
const identity=(child:boolean):Me=>({accountId:'same',username:child?'child@example.org':'parent@example.org',storageAuthority:child?'msa1_child_verified':'msa1_parent_verified'});
function discovery(child:boolean):JmapSession{return {accounts:{same:{name:'Mailbox',isPersonal:true,isReadOnly:false,accountCapabilities:{}}},capabilities:{},primaryAccounts:{[CAP_MAIL]:'same'},username:identity(child).username,apiUrl:'/jmap/api',downloadUrl:'/jmap/download/{accountId}/{blobId}/{name}',uploadUrl:'/jmap/upload/same',eventSourceUrl:'/events',state:'s'};}
function transport():Client{return {
  login:vi.fn(async()=>identity(false)),logout:vi.fn(async()=>undefined),
  me:vi.fn(async(options)=>identity(!!(options?options.linkId:activeLinkedMailbox()?.linkId))),
  session:vi.fn(async(options)=>discovery(!!(options?options.linkId:activeLinkedMailbox()?.linkId))),
  jmap:vi.fn(async(body:JmapRequest)=>({sessionState:'s',methodResponses:body.methodCalls.map((call):JmapResponse['methodResponses'][number]=>{
    const kind=activeLinkedMailbox()?'child':'parent';
    if(call[0]==='Mailbox/get')return [call[0],{accountId:'same',state:'s',list:[{id:`${kind}-inbox`,name:'Inbox',role:'inbox',sortOrder:0,totalEmails:1,unreadEmails:1}]},call[2]];
    if(call[0]==='Email/query')return [call[0],{accountId:'same',ids:[`${kind}-message`],total:1,position:0},call[2]];
    if(call[0]==='Email/get')return [call[0],{accountId:'same',list:[{id:`${kind}-message`,mailboxIds:{[`${kind}-inbox`]:true},subject:kind,keywords:{},from:[],to:[],receivedAt:'2026-10-26T00:00:00Z',preview:kind}]},call[2]];
    return [call[0],{},call[2]];
  })})),sanitize:vi.fn(async value=>value),onNetwork:vi.fn(()=>()=>undefined),
};}
describe('mailbox switching publication',()=>{
  it('keeps lazy attachment requests fenced before dispatch and after an account switch',async()=>{
    const client=transport(),respond=vi.mocked(client.jmap).getMockImplementation()!;
    let finish!: (value:JmapResponse)=>void;
    vi.mocked(client.jmap).mockImplementation((request,options)=>request.methodCalls[0]?.[2]==='aq'
      ? new Promise(resolve=>{finish=resolve;})
      : respond(request,options));
    await createRoot(async dispose=>{try{
      const mail=createMailSlice({client,showToast:vi.fn()});
      await mail.login({username:'parent',password:'p'});
      const beforeDispatch=mail.listAttachmentsPage(0);
      activateAccountPreferences('same','msa1_other_verified');
      await expect(beforeDispatch).rejects.toThrow();
      expect(finish).toBeUndefined();
      const count=mail.listAttachmentSidebarCount();
      const refused=expect(count).rejects.toThrow();
      await vi.waitFor(()=>expect(finish).toBeTypeOf('function'));
      activateAccountPreferences('same','msa1_parent_verified');
      finish({sessionState:'s',methodResponses:[
        ['Email/query',{accountId:'same',ids:['parent-message'],position:0},'aq'],
        ['Email/get',{accountId:'same',list:[{id:'parent-message',attachments:[{blobId:'parent-file'}]}]},'ag'],
      ]});
      await refused;
    }finally{dispose();}});
  });
  it('makes the authenticated shell available before the initial folders arrive',async()=>{
    const client=transport();
    const respond=vi.mocked(client.jmap).getMockImplementation()!;
    let release!:()=>void;
    vi.mocked(client.jmap).mockImplementationOnce(async (request,options)=>{
      await new Promise<void>(resolve=>{release=resolve;});
      return respond(request,options);
    });
    await createRoot(async dispose=>{try{
      const mail=createMailSlice({client,showToast:vi.fn()});
      const boot=mail.init();
      await vi.waitFor(()=>expect(release).toBeTypeOf('function'));
      expect(mail.authChecked()).toBe(true);
      expect(mail.listLoading()).toBe(true);
      release();
      await boot;
      expect(mail.messages()[0]?.subject).toBe('parent');
    }finally{dispose();}});
  });
  it('installs verified child state and restores primary without replacing its login',async()=>{
    const client=transport();
    await createRoot(async dispose=>{try{
      const mail=createMailSlice({client,showToast:vi.fn()});
      await mail.login({username:'parent',password:'parent-pass'});
      expect(mail.messages()[0]?.subject).toBe('parent');
      await mail.switchLinkedMailbox('child-link');
      expect(mail.me()?.username).toBe('child@example.org');expect(mail.messages()[0]?.subject).toBe('child');
      expect(preferenceAccount()?.storageAuthority).toBe('msa1_child_verified');
      await mail.switchLinkedMailbox(null);
      expect(mail.me()?.username).toBe('parent@example.org');expect(mail.messages()[0]?.subject).toBe('parent');
      expect(client.login).toHaveBeenCalledOnce();expect(client.logout).not.toHaveBeenCalled();
    }finally{dispose();}});
  });
  it('publishes the pending destination until a switch succeeds or fails',async()=>{
    const client=transport();let release!:(value:JmapSession)=>void;
    await createRoot(async dispose=>{try{
      const mail=createMailSlice({client,showToast:vi.fn()});await mail.login({username:'parent',password:'p'});
      vi.mocked(client.session).mockImplementationOnce(()=>new Promise(resolve=>{release=resolve;}));
      const switching=mail.switchLinkedMailbox('child-link','Work mailbox');
      expect(mail.switchingMailbox()).toBe(true);expect(mail.switchingMailboxName()).toBe('Work mailbox');
      expect(mail.switchingMailboxTarget()).toBe('child-link');
      await vi.waitFor(()=>expect(client.session).toHaveBeenCalledTimes(2));release(discovery(true));await switching;
      expect(mail.switchingMailbox()).toBe(false);expect(mail.switchingMailboxName()).toBeNull();
      expect(mail.switchingMailboxTarget()).toBeUndefined();
      mail.clearMailCache();vi.mocked(client.session).mockRejectedValueOnce(new Error('Offline'));
      const returning=mail.switchLinkedMailbox(null);expect(mail.switchingMailboxName()).toBe('parent@example.org');
      expect(mail.switchingMailboxTarget()).toBeNull();
      await expect(returning).rejects.toThrow('Offline');expect(mail.switchingMailboxName()).toBeNull();expect(mail.switchingMailbox()).toBe(false);
      expect(mail.switchingMailboxTarget()).toBeUndefined();
    }finally{dispose();}});
  });
  it('does not replace the current mailbox when effective child identity mismatches',async()=>{
    const client=transport();
    await createRoot(async dispose=>{try{
      const mail=createMailSlice({client,showToast:vi.fn()});await mail.login({username:'parent',password:'p'});
      vi.mocked(client.me).mockResolvedValue({...identity(true),storageAuthority:'msa1_foreign_verified'});
      await expect(mail.switchLinkedMailbox('child-link')).rejects.toThrow();
      expect(mail.me()?.username).toBe('parent@example.org');expect(mail.messages()[0]?.subject).toBe('parent');expect(activeLinkedMailbox()).toBeNull();
    }finally{dispose();}});
  });
  it('cannot publish delayed child discovery after logout',async()=>{
    const client=transport();let release!:(value:JmapSession)=>void;
    await createRoot(async dispose=>{try{
      const mail=createMailSlice({client,showToast:vi.fn()});await mail.login({username:'parent',password:'p'});
      vi.mocked(client.session).mockImplementationOnce(()=>new Promise(resolve=>{release=resolve;}));
      const selecting=mail.switchLinkedMailbox('child-link');const rejected=expect(selecting).rejects.toMatchObject({name:'AbortError'});
      await vi.waitFor(()=>expect(client.session).toHaveBeenCalledTimes(2));await mail.logout();release(discovery(true));await rejected;
      expect(mail.me()).toBeNull();expect(mail.messages()).toEqual([]);expect(activeLinkedMailbox()).toBeNull();
    }finally{dispose();}});
  });

  it('coalesces overlapping Events badge reads and discards counts from the previous mailbox',async()=>{
    const client=transport();
    const original=vi.mocked(client.jmap).getMockImplementation()!;
    const counts=(total:number,unread:number):JmapResponse=>({sessionState:'s',methodResponses:[
      ['Email/query',{accountId:'same',ids:[],position:0,total},'all'],
      ['Email/query',{accountId:'same',ids:[],position:0,total:unread},'unread'],
    ]});
    let defer=false,signal:AbortSignal|undefined,release!:(value:JmapResponse)=>void;
    vi.mocked(client.jmap).mockImplementation(async(body,options)=>{
      if(body.methodCalls[0]?.[2]!=='all')return original(body,options);
      if(activeLinkedMailbox())return counts(4,2);
      if(!defer)return counts(2,1);
      signal=options?.signal;
      return new Promise(resolve=>{release=resolve;});
    });
    await createRoot(async dispose=>{try{
      const mail=createMailSlice({client,showToast:vi.fn()});
      await mail.login({username:'parent',password:'p'});
      await mail.refreshEventsCounts();
      expect(mail.eventsCounts()).toEqual({total:2,unread:1});

      defer=true;
      const delayed=mail.refreshEventsCounts();
      expect(mail.refreshEventsCounts()).toBe(delayed);
      expect(vi.mocked(client.jmap).mock.calls.filter(([body])=>body.methodCalls[0]?.[2]==='all')).toHaveLength(2);
      await mail.switchLinkedMailbox('child-link');
      expect(signal?.aborted).toBe(true);
      expect(mail.eventsCounts()).toBeNull();
      await mail.refreshEventsCounts();
      expect(mail.eventsCounts()).toEqual({total:4,unread:2});
      release(counts(99,99));
      await delayed;
      expect(mail.eventsCounts()).toEqual({total:4,unread:2});
    }finally{dispose();}});
  });
});

it('uses a warm verified identity only after fresh linked authorization and refreshes cached rows',async()=>{
 const client=transport();await createRoot(async dispose=>{try{
 const mail=createMailSlice({client,showToast:vi.fn()});await mail.login({username:'parent',password:'p'});await mail.switchLinkedMailbox('child-link');await mail.switchLinkedMailbox(null);
 vi.mocked(client.me).mockClear();vi.mocked(client.session).mockClear();authorize.mockClear();
 const respond=vi.mocked(client.jmap).getMockImplementation()!;
 let release!:()=>void;
 vi.mocked(client.jmap).mockImplementation(async (request,options)=>{
  if(activeLinkedMailbox()&&request.methodCalls[0]?.[0]==='Email/query'){
   await new Promise<void>(resolve=>{release=resolve;});
  }
  return respond(request,options);
 });
 const switched=mail.switchLinkedMailbox('child-link');
 await vi.waitFor(()=>expect(release).toBeTypeOf('function'));
 expect(authorize).toHaveBeenCalledWith('child-link');expect(client.me).not.toHaveBeenCalled();expect(client.session).not.toHaveBeenCalled();
 expect(mail.messages()[0]?.subject).toBe('child');
 expect(mail.listLoading()).toBe(false);
 release();
 await switched;
 }finally{dispose();}});
});
it('never publishes warm child data when fresh authorization refuses it',async()=>{
 const client=transport();await createRoot(async dispose=>{try{
 const mail=createMailSlice({client,showToast:vi.fn()});await mail.login({username:'parent',password:'p'});await mail.switchLinkedMailbox('child-link');await mail.switchLinkedMailbox(null);
 authorize.mockRejectedValueOnce(new Error('Link revoked'));await expect(mail.switchLinkedMailbox('child-link')).rejects.toThrow('Link revoked');expect(mail.me()?.username).toBe('parent@example.org');expect(mail.messages()[0]?.subject).toBe('parent');
 }finally{dispose();}});
});

it('preloads scoped linked headers without publishing them and respects a disabled preload policy',async()=>{
 const client=transport();await createRoot(async dispose=>{try{
 const mail=createMailSlice({client,showToast:vi.fn()});await mail.login({username:'parent',password:'p'});
 const policy=async(value:boolean)=>loadSettings({refresh:true,fetcher:async()=>Response.json({settings:{'accounts.preloadLinked':{value,source:'user',locked:false}}})});
 await policy(true);
 vi.mocked(readLinkedMailboxIdentity).mockResolvedValue({user:identity(true),discovery:discovery(true)});
 vi.mocked(readWorkspaceJmap).mockImplementation(async(target,body)=>{expect(target.linkId).toBe('child-link');expect(activeLinkedMailbox()).toBeNull();return {sessionState:'s',methodResponses:body.methodCalls.map(call=>call[0]==='Mailbox/get'?[call[0],{accountId:'same',state:'s',list:[{id:'child-inbox',role:'inbox'}]},call[2]]:call[0]==='Email/query'?[call[0],{accountId:'same',ids:[],position:0,total:0},call[2]]:[call[0],{accountId:'same',list:[]},call[2]])};});
 const list:LinkedMailboxList={primary:{accountId:'same',address:'parent@example.org',storageAuthority:'msa1_parent_verified'},accounts:[{id:'child-link',accountId:'same',displayName:'Child',storageAuthority:'msa1_child_verified',status:'ready',revision:'1'}],policy:{enabled:true,maxAccounts:4,supportedAuthentication:['password']}};
 await mail.preloadLinkedMailboxes(list);expect(readWorkspaceJmap).toHaveBeenCalledTimes(2);
 expect(vi.mocked(readWorkspaceJmap).mock.calls.map(call=>call[3])).toEqual([false,false]);
 expect(mail.me()?.username).toBe('parent@example.org');expect(mail.messages()[0]?.subject).toBe('parent');
 clearLinkedMailboxCache();vi.mocked(readWorkspaceJmap).mockClear();await policy(false);await mail.preloadLinkedMailboxes(list);expect(readWorkspaceJmap).not.toHaveBeenCalled();
 }finally{dispose();}});
});

it('preloads two linked mailboxes concurrently and lets a slow mailbox hold only its own slot',async()=>{
 const client=transport();
 await createRoot(async dispose=>{try{
  const mail=createMailSlice({client,showToast:vi.fn()});
  await mail.login({username:'parent',password:'p'});clearLinkedMailboxCache();
  await loadSettings({refresh:true,fetcher:async()=>Response.json({settings:{'accounts.preloadLinked':{value:true,source:'user',locked:false}}})});
  const list:LinkedMailboxList={
   primary:{accountId:'same',address:'parent@example.org',storageAuthority:'msa1_parent_verified'},
   accounts:['a','b','c'].map(id=>({id,accountId:id,displayName:id,storageAuthority:`msa1_${id}`,status:'ready',revision:'1'})),
   policy:{enabled:true,maxAccounts:4,supportedAuthentication:['password']},
  };
  const release=new Map<string,()=>void>();
  let finishing=false;
  const load=vi.mocked(readLinkedMailboxIdentity);
  load.mockImplementation(async id=>{
   if(!finishing)await new Promise<void>(resolve=>{release.set(id,resolve);});
   throw new Error('Mailbox temporarily unavailable');
  });
  const preloading=mail.preloadLinkedMailboxes(list);
  try{
   await vi.waitFor(()=>expect([...release.keys()]).toEqual(['a','b']));
   await mail.preloadLinkedMailboxes(list);
   expect(load).toHaveBeenCalledTimes(2);
   release.get('b')?.();
   await vi.waitFor(()=>expect([...release.keys()]).toEqual(['a','b','c']));
   expect(mail.messages()[0]?.subject).toBe('parent');
   expect(activeLinkedMailbox()).toBeNull();
  }finally{
   finishing=true;
   for(const finish of release.values())finish();
   await preloading;
  }
 }finally{dispose();}});
});

it('opens verified folders during preload and obtains the first page under fresh linked authority',async()=>{
 const client=transport();
 await createRoot(async dispose=>{try{
  const mail=createMailSlice({client,showToast:vi.fn()});
  await mail.login({username:'parent',password:'p'});clearLinkedMailboxCache();
  await loadSettings({refresh:true,fetcher:async()=>Response.json({settings:{'accounts.preloadLinked':{value:true,source:'user',locked:false}}})});
  const account={id:'child-link',accountId:'same',displayName:'Child',storageAuthority:'msa1_child_verified',status:'ready' as const,revision:'1'};
  const list:LinkedMailboxList={primary:{accountId:'same',address:'parent@example.org',storageAuthority:'msa1_parent_verified'},accounts:[account],policy:{enabled:true,maxAccounts:4,supportedAuthentication:['password']}};
  vi.mocked(readLinkedMailboxIdentity).mockResolvedValue({user:identity(true),discovery:discovery(true)});
  let speculativeSignal:AbortSignal|undefined,releaseSpeculative!:(value:JmapResponse)=>void;
  vi.mocked(readWorkspaceJmap).mockImplementation(async(_target,body,signal)=>{
    if(body.methodCalls[0]?.[0]==='Mailbox/get')return {sessionState:'s',methodResponses:[['Mailbox/get',{accountId:'same',state:'folders',list:[{id:'child-inbox',name:'Child inbox',role:'inbox'}]},'c0']]};
    speculativeSignal=signal;return new Promise(resolve=>{releaseSpeculative=resolve;});
  });
  const preloading=mail.preloadLinkedMailboxes(list);
  await vi.waitFor(()=>expect(speculativeSignal).toBeDefined());
  expect(mail.messages()[0]?.subject).toBe('parent');
  const original=vi.mocked(client.jmap).getMockImplementation()!;
  let releasePage!:()=>void;
  vi.mocked(client.jmap).mockClear().mockImplementation(async(body,opts)=>{
    if(!releasePage&&body.methodCalls.some(([method])=>method==='Email/query'))await new Promise<void>(resolve=>{releasePage=resolve;});
    return original(body,opts);
  });
  vi.mocked(client.me).mockClear();vi.mocked(client.session).mockClear();
  const switching=mail.switchLinkedMailbox('child-link');
  await vi.waitFor(()=>expect(releasePage).toBeTypeOf('function'));
  expect(authorize).toHaveBeenCalledWith('child-link');expect(mail.me()?.storageAuthority).toBe(account.storageAuthority);
  expect(mail.mailboxes()[0]?.name).toBe('Child inbox');expect(mail.messages()).toEqual([]);
  expect(client.me).not.toHaveBeenCalled();expect(client.session).not.toHaveBeenCalled();
  expect(vi.mocked(client.jmap).mock.calls.flatMap(([body])=>body.methodCalls).some(([method])=>method==='Mailbox/get')).toBe(false);
  expect(speculativeSignal!.aborted).toBe(true);
  releaseSpeculative({sessionState:'s',methodResponses:[]});await preloading;
  releasePage();await switching;expect(mail.messages()[0]?.subject).toBe('child');
  await vi.waitFor(()=>expect(mail.mailboxes()[0]?.name).toBe('Inbox'));
  const methods=vi.mocked(client.jmap).mock.calls.flatMap(([body])=>body.methodCalls.map(([method])=>method));
  expect(methods.filter(method=>method==='Email/query')).toHaveLength(1);
  expect(methods.filter(method=>method==='Mailbox/get')).toHaveLength(1);
 }finally{dispose();}});
});
