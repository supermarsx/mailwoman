// t71: switching mailboxes must not take the mailbox shell down. The mailbox
// renders under the route's <Suspense> (LazyRoute); the account control's
// linked-mailbox list is re-fetched on every switch (the control is keyed on
// the mailbox's preference account), and reading it while it loads used to
// suspend that boundary, swapping the whole shell for a "Loading…" card.
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {fireEvent,render,waitFor} from '@solidjs/testing-library';
import {batch,Suspense} from 'solid-js';
import {reportOffline} from '../../offline/runtime.ts';
import {clearSettings,loadSettings} from '../../api/settings.ts';
import {accountUiPreferenceStatus} from '../../api/accountPreferences.ts';
import {WORKSPACE_STORAGE_KEY} from '../../realtime/workspaceStorage.ts';
import {activateAccountPreferences,suspendAccountPreferences} from '../../api/accountPreferenceLifecycle.ts';
import {invalidateLinkedAccounts} from '../../api/linkedMailboxSession.ts';
import {AppContext} from '../../state/context.ts';
import {createAppState} from '../../state/store.ts';
import {makeClient,mkEmail} from '../appHarness.tsx';
import {MailboxScreen} from '../../screens/Mailbox.tsx';
import {RealtimeContext} from '../../realtime/context.ts';
import {createRealtimeController} from '../../realtime/controller.ts';

const AUTHORITY='test-storage-authority-acct1';
const CHILD_AUTHORITY='child-storage-authority-acct2';
const linked={primary:{accountId:'acct1',address:'me@example.org',storageAuthority:AUTHORITY},
  accounts:[{id:'link-1',accountId:'acct2',address:'child@example.org',displayName:'Child',storageAuthority:CHILD_AUTHORITY,status:'ready',revision:'1'}],
  policy:{enabled:true,maxAccounts:4,supportedAuthentication:['password']}};

beforeEach(async()=>{reportOffline(false);suspendAccountPreferences();localStorage.removeItem(WORKSPACE_STORAGE_KEY);history.replaceState(null,'','#/mail');await new Promise(resolve=>setTimeout(resolve,0));});
afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();});

/** /api/accounts answers only when released, so the in-flight state is observable. */
function stubAccounts(status?:(init:RequestInit)=>Promise<Response>,inventory=linked,preferences?:(init:RequestInit)=>Promise<Response>){
  const identity={username:'me@example.org',accountId:'acct1',storageAuthority:AUTHORITY};
  const waiting:(()=>void)[]=[];
  let hold=false;
  vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL,_init?:RequestInit)=>{
    const url=new URL(input instanceof Request?input.url:String(input),location.href);
    if(url.pathname==='/api/me')return Response.json(identity);
    if(url.pathname==='/jmap/session')return Response.json(await makeClient().session());
    if(url.pathname==='/api/mail/status'&&status)return status(_init??{});
    if(url.pathname==='/api/account/preferences'&&preferences)return preferences(_init??{});
    if(url.pathname==='/api/accounts'){
      if(hold)await new Promise<void>(resolve=>waiting.push(resolve));
      return new Response(JSON.stringify(inventory),{status:200,headers:{'content-type':'application/json'}});
    }
    if(/^\/api\/accounts\/[^/]+\/switch$/.test(url.pathname))return new Response('{}',{status:409});
    if(url.pathname.startsWith('/api/settings'))return new Response(JSON.stringify({settings:{}}),{status:200,headers:{'content-type':'application/json'}});
    return new Response(null,{status:404});
  }));
  return {hold(on:boolean){hold=on;},release(){for(const resolve of waiting.splice(0))resolve();}};
}
async function mount(){
  const client=makeClient({emails:[mkEmail('a')]});
  let app!:ReturnType<typeof createAppState>;
  let fallbacks=0;
  const Fallback=()=>{fallbacks++;return <p data-testid="route-fallback">Loading…</p>;};
  const view=render(()=>{app=createAppState(client);const realtime=createRealtimeController();return <AppContext.Provider value={app}><RealtimeContext.Provider value={realtime}>
    <Suspense fallback={<Fallback/>}><MailboxScreen/></Suspense>
  </RealtimeContext.Provider></AppContext.Provider>;});
  await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{}}),{headers:{'Content-Type':'application/json'}})});
  await app.login({username:'me@example.org',password:'p'});
  await waitFor(()=>expect(view.container.querySelector('[data-account-picker] button')).not.toBeNull());
  return {app,...view,fallbacks:()=>fallbacks};
}

describe('the account control while its list reloads',()=>{
  it('shows measured counts for the unopened account and active folders without switching mailboxes',async()=>{
    const requests:{link:string|null;id:string;authority:string|null}[]=[];
    let release!:()=>void;const pending=new Promise<void>(resolve=>{release=resolve;});
    stubAccounts(async init=>{
      const headers=new Headers(init.headers),id=JSON.parse(String(init.body)).accountId as string;
      requests.push({link:headers.get('x-mailwoman-link'),id,authority:headers.get('x-mailwoman-storage-authority')});
      await pending;
      const unread=id==='acct1'?6:46+requests.filter(call=>call.id===id).length;
      return Response.json({accountId:id,upstream:true,folders:[
        {name:'Archive',role:'archive',unread:4,total:83},{name:'Work',role:null,unread:2,total:19},
        {name:'Junk E-mail',role:'junk',unread:1,total:5},{name:'INBOX',role:'inbox',unread,total:70},
      ],notificationFolders:id==='acct2'?[{id:'work',name:'Work'}]:[]});
    },{...linked,accounts:[...linked.accounts,{...linked.accounts[0]!,id:'link-2',accountId:'acct3',storageAuthority:'third-storage-authority-acct3'},
      {...linked.accounts[0]!,id:'disabled',accountId:'blocked',status:'disabled'},{...linked.accounts[0]!,id:'expired',accountId:'renew',status:'reauthRequired'}]});
    const {app,container}=await mount();
    await loadSettings({refresh:true,fetcher:async()=>Response.json({settings:{'accounts.showConnectionStatus':{value:false,locked:false,source:'user'},'mail.folderCounts':{value:'both',locked:false,source:'user'}}})});
    const picker=container.querySelector<HTMLButtonElement>('button[data-account-indicator="picker"]')!;
    picker.click();
    await waitFor(()=>expect(requests).toEqual(expect.arrayContaining([
      {link:null,id:'acct1',authority:AUTHORITY},{link:'link-1',id:'acct2',authority:CHILD_AUTHORITY},
    ])));
    release();
    const child=()=>document.querySelector('[data-mailbox-item][data-link="link-1"]');
    await waitFor(()=>expect(child()?.querySelector('[data-mailbox-unread]')?.firstChild?.textContent).toBe('47'));
    expect(child()?.querySelector('[data-mailbox-connection]')).toBeNull();
    expect(document.querySelector('[data-mailbox-menu] [role="menuitem"]')).toBeNull();
    expect(child()).not.toHaveAttribute('data-tooltip');
    expect(child()).not.toHaveAttribute('aria-description');
    expect(child()).not.toHaveAttribute('title');
    await loadSettings({refresh:true,fetcher:async()=>Response.json({settings:{
      'accounts.showFolderCountsOnHover':{value:true,locked:false,source:'user'},
      'mail.folderCounts':{value:'both',locked:false,source:'user'},
    }})});
    expect(child()).toHaveAccessibleDescription(/Inbox.*47.*unread.*70.*total.*Spam.*1.*unread.*5.*total.*Work.*2.*unread.*19.*total/s);
    expect(child()?.getAttribute('data-tooltip')?.split('\n')).toEqual([
      expect.stringContaining('Inbox'),expect.stringContaining('Spam'),expect.stringContaining('Work'),
    ]);
    expect(child()).toHaveAttribute('data-tooltip-hover-delay','750');
    expect(child()).not.toHaveAccessibleDescription(/Archive/);
    expect(document.querySelector('[data-mailbox-item][data-link=""]')).not.toHaveAccessibleDescription(/Work/);
    fireEvent.keyDown(document.activeElement!,{key:'Escape'});
    picker.click();
    await waitFor(()=>expect(child()?.querySelector('[data-mailbox-unread]')?.firstChild?.textContent).toBe('48'));
    expect(requests.map(call=>call.id).sort()).toEqual(['acct1','acct1','acct2','acct2','acct3','acct3']);
    expect(picker).toHaveAttribute('aria-expanded','true');
    await waitFor(()=>expect(container.querySelector('[data-folder-id="archive"] .sidebar__badge')?.textContent).toMatch(/4\s*\/\s*83/));
    expect(app.linkedMailboxId()).toBeNull();expect(app.accountId()).toBe('acct1');
    expect(vi.mocked(fetch).mock.calls.some(([url])=>String(url).endsWith('/switch'))).toBe(false);
  });
  it('a refetch of the linked-mailbox list keeps the shell and the picker',async()=>{
    const accounts=stubAccounts();
    const {container,fallbacks}=await mount();
    const shell=container.querySelector('.workspace-shell')!;
    const before=fallbacks();
    accounts.hold(true);
    invalidateLinkedAccounts();
    await new Promise(resolve=>setTimeout(resolve,20));
    expect(container.querySelector('[data-testid="route-fallback"]')).toBeNull();
    expect(container.querySelector('.workspace-shell')).toBe(shell);
    expect(container.querySelector('button[data-account-indicator="picker"]')).not.toBeNull();
    accounts.release();
    await new Promise(resolve=>setTimeout(resolve,0));
    expect(fallbacks()).toBe(before);
  });

  it('a mailbox switch (a new preference account) keeps the shell, and the picker stands in with the last list',async()=>{
    const accounts=stubAccounts();
    const {container,fallbacks}=await mount();
    const shell=container.querySelector('.workspace-shell')!;
    const head=container.querySelector('.sidebar__account')!;
    const before=fallbacks();
    accounts.hold(true);
    // What switchLinkedMailbox does to the preference account: the control
    // remounts under the child mailbox and fetches its list again.
    activateAccountPreferences('acct2',CHILD_AUTHORITY);
    await new Promise(resolve=>setTimeout(resolve,20));
    expect(container.querySelector('[data-testid="route-fallback"]')).toBeNull();
    expect(container.querySelector('.workspace-shell')).toBe(shell);
    expect(container.querySelector('.sidebar__account')).toBe(head);
    // The list verified for the same sign-in mailbox, not the plain address.
    expect(container.querySelector('button[data-account-indicator="picker"]')).not.toBeNull();
    accounts.release();
    await waitFor(()=>expect(container.querySelector('button[data-account-indicator="picker"]')).not.toBeNull());
    expect(fallbacks()).toBe(before);
  });

  it('waits for both preference reads before showing sidebar counts and tools',async()=>{
    let releasePreferences!: (response:Response)=>void;
    let releaseSettings!: (response:Response)=>void;
    const settingsResponse=new Promise<Response>(resolve=>{releaseSettings=resolve;});
    stubAccounts(undefined,linked,async init=>{
      if(new Headers(init.headers).get('x-mailwoman-storage-authority')===CHILD_AUTHORITY)
        return new Promise(resolve=>{releasePreferences=resolve;});
      return Response.json({version:1,preferences:{folderSidebarMode:'compact'}},{headers:{etag:'"parent"'}});
    });
    const {container}=await mount();
    try{
      await waitFor(()=>expect(container.querySelector('.workspace-shell')).toHaveAttribute('data-folder-mode','compact'));
      const sidebar=container.querySelector('.sidebar')!;
      const settingsRead=batch(()=>{
        clearSettings();
        activateAccountPreferences('acct2',CHILD_AUTHORITY);
        return loadSettings({fetcher:async()=> (await settingsResponse).clone()});
      });
      expect(sidebar).toHaveAttribute('aria-busy','true');
      expect(sidebar.querySelector('[data-folder-region], .sidebar__compose')).toBeNull();
      await waitFor(()=>expect(releasePreferences).toBeTypeOf('function'));
      releasePreferences(Response.json({version:1,preferences:{folderSidebarMode:'expanded'}},{headers:{etag:'"child"'}}));
      await waitFor(()=>expect(accountUiPreferenceStatus()).toBe('synced'));
      expect(container.querySelector('.workspace-shell')).toHaveAttribute('data-folder-mode','compact');
      expect(sidebar.querySelector('[data-folder-region], .sidebar__compose')).toBeNull();
      releaseSettings(Response.json({settings:{
        'mail.folderCounts':{value:'none',locked:false,source:'user'},
        'mail.showCreateFolderButton':{value:true,locked:false,source:'user'},
      }}));
      await settingsRead;
      await waitFor(()=>expect(sidebar).toHaveAttribute('aria-busy','false'));
      expect(container.querySelector('.workspace-shell')).toHaveAttribute('data-folder-mode','expanded');
      expect(sidebar.querySelector('[data-folder-region] [data-folder-id]')).not.toBeNull();
      expect(sidebar.querySelector('[data-folder-region] .sidebar__badge')).toBeNull();
      expect(sidebar.querySelector('.sidebar__create-folder')).not.toBeNull();
    }finally{clearSettings();}
  },20_000);
});

// t143: after a long idle the first read after wake can fail in transit. The
// picker (the only way to the other linked mailboxes) must not turn into the
// plain address for that, and the list is read again once the network is back.
describe('the account control after a list read failed in transit',()=>{
  function accountsInTransit(){
    const answer=vi.mocked(fetch).getMockImplementation()!;
    let down=false;
    const reads=()=>vi.mocked(fetch).mock.calls.filter(([input])=>new URL(String(input),location.href).pathname==='/api/accounts').length;
    vi.mocked(fetch).mockImplementation(async(input,init)=>{
      if(down&&new URL(String(input),location.href).pathname==='/api/accounts')throw new TypeError('Failed to fetch');
      return answer(input,init);
    });
    return {down(value:boolean){down=value;},reads};
  }
  const picker=(container:HTMLElement)=>container.querySelector('button[data-account-indicator="picker"]');

  it('keeps the picker when the list is read again and that read fails',async()=>{
    stubAccounts();
    const {container}=await mount();
    const network=accountsInTransit();
    network.down(true);
    const before=network.reads();
    invalidateLinkedAccounts();
    await waitFor(()=>expect(network.reads()).toBeGreaterThan(before));
    await new Promise(resolve=>setTimeout(resolve,20));
    expect(picker(container)).not.toBeNull();
  });

  it('keeps the picker through a mailbox switch whose list read fails, and reads it again when the browser is online',async()=>{
    stubAccounts();
    const {container}=await mount();
    const network=accountsInTransit();
    network.down(true);
    const before=network.reads();
    activateAccountPreferences('acct2',CHILD_AUTHORITY);
    await waitFor(()=>expect(network.reads()).toBeGreaterThan(before));
    await new Promise(resolve=>setTimeout(resolve,20));
    expect(picker(container)).not.toBeNull();
    const failed=network.reads();
    network.down(false);
    window.dispatchEvent(new Event('online'));
    await waitFor(()=>expect(network.reads()).toBeGreaterThan(failed));
    await new Promise(resolve=>setTimeout(resolve,20));
    expect(picker(container)).not.toBeNull();
  });

  it('shows no list after a refusal (an ended session is not a failure in transit)',async()=>{
    stubAccounts();
    const {container}=await mount();
    const answer=vi.mocked(fetch).getMockImplementation()!;
    vi.mocked(fetch).mockImplementation(async(input,init)=>new URL(String(input),location.href).pathname==='/api/accounts'
      ?Response.json({code:'unauthorized'},{status:401}):answer(input,init));
    invalidateLinkedAccounts();
    await waitFor(()=>expect(picker(container)).toBeNull());
  });
});
