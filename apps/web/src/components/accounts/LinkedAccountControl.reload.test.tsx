// t143-reload: a reload (F5) while a linked mailbox is open must open that same
// mailbox again AND keep the mailbox switcher with every mailbox in it. This runs
// the real client stack (createClient + session cache + offline wrapper + apiFetch)
// against a fetch stub that answers the way the server does: no
// x-mailwoman-link header = the sign-in account, with one = that linked mailbox;
// /api/accounts refuses a link header (primaryContextRequired) and checks the
// storage authority it is asked for.
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {render,waitFor} from '@solidjs/testing-library';
import {Suspense} from 'solid-js';
import {reportOffline} from '../../offline/runtime.ts';
import {clearSettings,loadSettings} from '../../api/settings.ts';
import {suspendAccountPreferences} from '../../api/accountPreferenceLifecycle.ts';
import {activeLinkedMailbox,installLinkedMailbox,setPrimaryMailboxAuthority} from '../../api/linkedMailboxSession.ts';
import {WORKSPACE_STORAGE_KEY} from '../../realtime/workspaceStorage.ts';
import {AppContext} from '../../state/context.ts';
import {createAppState} from '../../state/store.ts';
import {createClient} from '../../api/client.ts';
import {ApiError} from '../../api/errors.ts';
import {adoptBootstrap,clearBootstrap} from '../../api/bootstrap.ts';
import * as websocketActions from '../../api/websocketActions.ts';
import {withSessionCache} from '../../api/sessionCache.ts';
import {withOfflineClient} from '../../offline/client.ts';
import {makeClient,mkEmail} from '../appHarness.tsx';
import {MailboxScreen} from '../../screens/Mailbox.tsx';
import {RealtimeContext} from '../../realtime/context.ts';
import {createRealtimeController} from '../../realtime/controller.ts';
import {SESSION_RESTORE_KEY,rememberActiveMailbox} from '../../state/sessionRestore.ts';
import {CAP_MAIL,type JmapRequest} from '../../api/jmap-types.ts';

const AUTHORITY='test-storage-authority-acct1';
const CHILD_AUTHORITY='child-storage-authority-acct2';
const primary={username:'me@example.org',accountId:'acct1',storageAuthority:AUTHORITY};
const child={username:'child@example.org',accountId:'acct2',storageAuthority:CHILD_AUTHORITY};
const inventory={primary:{accountId:'acct1',address:'me@example.org',storageAuthority:AUTHORITY},
  accounts:[
    {id:'link-1',accountId:'acct2',address:'child@example.org',displayName:'Child',storageAuthority:CHILD_AUTHORITY,status:'ready',revision:'1'},
    {id:'link-2',accountId:'acct3',address:'third@example.org',displayName:'Third',storageAuthority:'third-storage-authority-acct3',status:'ready',revision:'1'},
  ],
  policy:{enabled:true,maxAccounts:4,supportedAuthentication:['password']},primaryMailbox:null,primaryFallback:false};
const session=(accountId:string)=>({capabilities:{[CAP_MAIL]:{}},accounts:{[accountId]:{name:accountId,isPersonal:true,isReadOnly:false,accountCapabilities:{[CAP_MAIL]:{}}}},
  primaryAccounts:{[CAP_MAIL]:accountId},username:accountId,apiUrl:'/jmap/api',downloadUrl:'/download/{accountId}/{blobId}/{name}?type={type}',uploadUrl:'/upload/{accountId}/',eventSourceUrl:'/events',state:'s'});

interface Seen {path:string;method:string;link:string|null;authority:string|null;status:number}
/** Answers to give before the normal one: `${path} ${link}` -> statuses, used in order. */
type Faults=Record<string,number[]>;
function server(faults:Faults={}){
  const seen:Seen[]=[];
  const mail=makeClient({emails:[mkEmail('a')]});
  vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
    const url=new URL(input instanceof Request?input.url:String(input),location.href);
    const headers=new Headers(init?.headers);
    const link=headers.get('x-mailwoman-link'),method=(init?.method??'GET').toUpperCase();
    const who=link===null?primary:link==='link-1'?child:null;
    const answer=(response:Response)=>{seen.push({path:url.pathname,method,link,authority:headers.get('x-mailwoman-storage-authority'),status:response.status});return response;};
    const fault=faults[`${url.pathname} ${link??'-'}`]?.shift();
    if(fault!==undefined)return answer(Response.json({code:fault===429?'rateLimited':'unavailable'},{status:fault,headers:fault===429?{'retry-after':'1'}:{}}));
    if(link!==null&&!who)return answer(Response.json({code:'linkedAccountReauthenticationRequired'},{status:409}));
    if(url.pathname==='/api/me')return answer(Response.json(who));
    if(url.pathname==='/jmap/session')return answer(Response.json(session(who!.accountId)));
    if(url.pathname==='/jmap/api'){
      const body=await mail.jmap(JSON.parse(String(init?.body)) as JmapRequest);
      return answer(new Response(JSON.stringify(body).replaceAll('"acct1"',JSON.stringify(who!.accountId)),{headers:{'content-type':'application/json'}}));
    }
    if(url.pathname==='/api/accounts'){
      if(link!==null)return answer(Response.json({code:'primaryContextRequired'},{status:403}));
      if(headers.get('x-mailwoman-storage-authority')!==AUTHORITY)return answer(Response.json({code:'storageAuthorityRequired'},{status:428}));
      return answer(Response.json(inventory));
    }
    const switching=/^\/api\/accounts\/([^/]+)\/switch$/.exec(url.pathname);
    if(switching){
      if(link!==null)return answer(Response.json({code:'primaryContextRequired'},{status:403}));
      if(switching[1]!=='link-1')return answer(Response.json({code:'notFound'},{status:404}));
      return answer(Response.json({context:{linkId:'link-1',accountId:'acct2',storageAuthority:CHILD_AUTHORITY}}));
    }
    if(url.pathname.startsWith('/api/settings'))return answer(Response.json({settings:{}}));
    return answer(new Response(null,{status:404}));
  }));
  return seen;
}
/** A page load: a new app state over the real client stack, then init(). */
async function load(preferWebSocket=false){
  const client=withOfflineClient(withSessionCache(createClient(),''),()=>`${location.origin}/reload`);
  let app!:ReturnType<typeof createAppState>;
  const view=render(()=>{app=createAppState(client);const realtime=createRealtimeController();return <AppContext.Provider value={app}><RealtimeContext.Provider value={realtime}>
    <Suspense fallback={<p>Loading…</p>}><MailboxScreen/></Suspense>
  </RealtimeContext.Provider></AppContext.Provider>;});
  await loadSettings({refresh:true,fetcher:async()=>Response.json({settings:preferWebSocket?{
    'realtime.actions.preferWebSocket':{value:true,source:'user',locked:false},
  }:{}})});
  await app.init();
  return {app,...view};
}
const picker=(container:HTMLElement)=>container.querySelector('button[data-account-indicator="picker"]');

beforeEach(async()=>{
  reportOffline(false);suspendAccountPreferences();installLinkedMailbox(null);setPrimaryMailboxAuthority(undefined);
  localStorage.removeItem(WORKSPACE_STORAGE_KEY);sessionStorage.removeItem(SESSION_RESTORE_KEY);
  history.replaceState(null,'','/#/mail');await new Promise(resolve=>setTimeout(resolve,0));
});
afterEach(()=>{clearSettings();clearBootstrap();installLinkedMailbox(null);sessionStorage.removeItem(SESSION_RESTORE_KEY);vi.unstubAllGlobals();vi.restoreAllMocks();});

describe('a reload while a linked mailbox is open',()=>{
  it('opens the same linked mailbox and keeps the switcher with every mailbox (tab record)',async()=>{
    const seen=server();
    rememberActiveMailbox(AUTHORITY,'link-1');
    const {app,container}=await load();
    await waitFor(()=>expect(app.linkedMailboxId()).toBe('link-1'));
    expect(activeLinkedMailbox()?.accountId).toBe('acct2');
    await waitFor(()=>expect(picker(container)).not.toBeNull(),{timeout:3000});
    (picker(container) as HTMLButtonElement).click();
    await waitFor(()=>expect(document.querySelectorAll('[data-mailbox-item]').length).toBe(3));
    // The list is always read as the sign-in account, never in the linked context.
    expect(seen.filter(row=>row.path==='/api/accounts').every(row=>row.link===null&&row.authority===AUTHORITY)).toBe(true);
  });

  it('opens the same linked mailbox from the address bar and keeps the switcher',async()=>{
    server();
    history.replaceState(null,'','/?mailbox=link-1#/mail');
    const {app,container}=await load();
    await waitFor(()=>expect(app.linkedMailboxId()).toBe('link-1'));
    await waitFor(()=>expect(picker(container)).not.toBeNull(),{timeout:3000});
  });

  it('restores a linked URL and keeps the inventory when the action socket loses acknowledgements',async()=>{
    const seen=server();
    history.replaceState(null,'','/?mailbox=link-1&folder=inbox#/mail');
    adoptBootstrap(Promise.resolve(Response.json({v:1,sections:{
      me:{status:200,body:primary},
      jmapSession:{status:200,body:session(primary.accountId)},
      accounts:{status:200,body:inventory},
    }})));
    const controlRequests:string[]=[];
    vi.spyOn(websocketActions,'websocketAction').mockImplementation(async (input,init)=>{
      if(input==='/api/accounts'||input.endsWith('/switch')||(input==='/jmap/session'&&new Headers(init?.headers).has('x-mailwoman-link'))){
        controlRequests.push(input);
        throw new ApiError(409,'Lost action acknowledgement',{code:'outcomeUnknown'});
      }
      return undefined;
    });
    const {app,container}=await load(true);
    expect(app.linkedMailboxId()).toBe('link-1');
    expect(JSON.parse(sessionStorage.getItem(SESSION_RESTORE_KEY)!).active).toBe('link-1');
    await waitFor(()=>expect(picker(container)).not.toBeNull(),{timeout:3000});
    (picker(container) as HTMLButtonElement).click();
    await waitFor(()=>expect(document.querySelectorAll('[data-mailbox-item]')).toHaveLength(3));
    expect(controlRequests).toEqual([]);
    expect(seen).toContainEqual(expect.objectContaining({path:'/api/accounts/link-1/switch',link:null,status:200}));
    expect(seen).toContainEqual(expect.objectContaining({path:'/jmap/session',link:'link-1',status:200}));
    expect(seen).toContainEqual(expect.objectContaining({path:'/api/accounts',link:null,authority:AUTHORITY,status:200}));
  },15_000);

  // The server or a proxy in front of it answers a reload's burst with a refusal
  // that says nothing about the link (a restart, a rate limit). The link must not
  // be given up for that: it opens once the server answers.
  const transient:[string,Faults][]=[
    ['a restart (503) on the linked identity',{'/api/me link-1':[503,503]}],
    ['a rate limit (429) on the linked session',{'/jmap/session link-1':[429]}],
    ['an unreachable server on the link switch',{'/api/accounts/link-1/switch -':[502,502,502,502,502]}],
  ];
  for(const [what,faults] of transient){
    it(`keeps the linked mailbox through ${what}`,async()=>{
      server(structuredClone(faults));
      rememberActiveMailbox(AUTHORITY,'link-1');
      const {app,container}=await load();
      await waitFor(()=>expect(app.linkedMailboxId()).toBe('link-1'),{timeout:15_000});
      await waitFor(()=>expect(picker(container)).not.toBeNull(),{timeout:3000});
      expect(JSON.parse(sessionStorage.getItem(SESSION_RESTORE_KEY)!).active).toBe('link-1');
    },30_000);
  }

  it('shows the switcher when the first list read of the page fails',async()=>{
    const seen=server({'/api/accounts -':[503,503]});
    rememberActiveMailbox(AUTHORITY,'link-1');
    const {app,container}=await load();
    await waitFor(()=>expect(app.linkedMailboxId()).toBe('link-1'),{timeout:15_000});
    await waitFor(()=>expect(picker(container)).not.toBeNull(),{timeout:15_000});
    expect(seen.filter(row=>row.path==='/api/accounts'&&row.status===503)).toHaveLength(2);
  },30_000);
});
