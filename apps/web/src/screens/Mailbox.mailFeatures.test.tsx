import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor,within} from '@solidjs/testing-library';
import {AppContext} from '../state/context.ts';
import {createAppState} from '../state/store.ts';
import {makeClient,mkEmail,MAILBOXES} from '../components/appHarness.tsx';
import {MailboxScreen} from './Mailbox.tsx';
import {RealtimeContext} from '../realtime/context.ts';
import {createRealtimeController} from '../realtime/controller.ts';
import {clearSettings,loadSettings} from '../api/settings.ts';
import {suspendAccountPreferences} from '../api/accountPreferenceLifecycle.ts';
import {WORKSPACE_STORAGE_KEY} from '../realtime/workspaceStorage.ts';
import type {JmapRequest,Mailbox} from '../api/jmap-types.ts';

// The mail.showSpam and mail.closeOnDelete settings, through the whole mailbox
// screen: the Junk folder leaves the folder list, and a message open in a tab
// closes (or stays) when it is deleted.

const MAILBOXES_WITH_JUNK:Mailbox[]=[...MAILBOXES,{id:'junk',name:'Junk',parentId:null,role:'junk',sortOrder:3,totalEmails:0,unreadEmails:0}];
const apply=(values:Record<string,boolean|string>)=>loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value,source:'global',locked:true}]))}),{headers:{'content-type':'application/json'}})});

beforeEach(async()=>{suspendAccountPreferences();clearSettings();localStorage.removeItem(WORKSPACE_STORAGE_KEY);history.replaceState(null,'','#/mail');await new Promise(resolve=>setTimeout(resolve,0));});
afterEach(()=>{cleanup();clearSettings();});

async function mount(values:Record<string,boolean|string>){
  const client=makeClient({emails:[mkEmail('a'),mkEmail('b')],mailboxes:MAILBOXES_WITH_JUNK});
  const app=createAppState(client);const realtime=createRealtimeController();
  await apply(values);
  await app.login({username:'me@example.org',password:'p'});
  render(()=><AppContext.Provider value={app}><RealtimeContext.Provider value={realtime}><MailboxScreen/></RealtimeContext.Provider></AppContext.Provider>);
  await screen.findByText('Subject a',{selector:'.list__subject'});
  return {app,realtime,client};
}
const messageTab=(realtime:ReturnType<typeof createRealtimeController>)=>realtime.subTabs.tabs().find(tab=>tab.id==='message:acct1:a');
async function openTab(realtime:ReturnType<typeof createRealtimeController>){
  fireEvent.dblClick(screen.getByText('Subject a',{selector:'.list__subject'}));
  await waitFor(()=>expect(messageTab(realtime)).toBeDefined());
  await screen.findByRole('heading',{name:'Subject a'});
}

describe('Mailbox and mail.showSpam',()=>{
  it('lists the Junk folder by default',async()=>{
    await mount({});
    expect(screen.queryAllByText('Junk').length).toBeGreaterThan(0);
  });
  it('hides the Junk folder when the setting is off, keeping the other folders',async()=>{
    await mount({'mail.showSpam':false});
    await waitFor(()=>expect(screen.queryAllByText('Junk')).toHaveLength(0));
    expect(screen.queryAllByText('Archive').length).toBeGreaterThan(0);
  });
  it('asks the server for the folder without $junk messages only when the setting is off',async()=>{
    const queryFilters=(client:ReturnType<typeof makeClient>)=>vi.mocked(client.jmap).mock.calls.flatMap(call=>(call[0] as JmapRequest).methodCalls.filter(method=>method[0]==='Email/query').map(method=>method[1]['filter'] as Record<string,unknown>)).filter(filter=>filter['inMailbox']==='inbox');
    const on=await mount({});
    expect(queryFilters(on.client).length).toBeGreaterThan(0);
    for(const filter of queryFilters(on.client))expect(filter['notKeyword']).toBeUndefined();
    cleanup();
    const off=await mount({'mail.showSpam':false});
    expect(queryFilters(off.client).length).toBeGreaterThan(0);
    for(const filter of queryFilters(off.client))expect(filter['notKeyword']).toBe('$junk');
  });
});

describe('Mailbox move targets and mail.showSpam',()=>{
  let values:Record<string,boolean|string>={};
  const selectOne=()=>mount(values);
  // Since 0dfd1ae06 the reading pane's selection summary carries the same
  // bulk-* test ids as the list's selection bar: query inside the bar.
  const bar=async()=>within(await screen.findByTestId('bulk-bar'));
  const moveTargets=async()=>{
    fireEvent.click(await screen.findByRole('button',{name:'Select messages'}));
    fireEvent.click(await screen.findByText('Subject a',{selector:'.list__subject'}));
    fireEvent.click(await (await bar()).findByTestId('bulk-move'));
    return within(await screen.findByRole('menu')).getAllByRole('menuitem').map(item=>item.textContent?.trim());
  };
  const rowMenu=async()=>{
    fireEvent.contextMenu(await screen.findByText('Subject a',{selector:'.list__subject'}));
    const menu=await screen.findByRole('menu');
    const mark=within(menu).queryByRole('menuitem',{name:'Mark as'});
    if(mark)fireEvent.click(mark);
    return screen.getAllByRole('menuitem').map(item=>item.textContent?.trim());
  };
  it('exits selection mode after a move even when the reader is set to keep',async()=>{
    const {app}=await mount({'mail.afterMove':'keep'});
    await moveTargets();
    fireEvent.click(screen.getByRole('menuitem',{name:'Junk'}));
    await waitFor(()=>expect(screen.getByRole('button',{name:'Select messages'})).toHaveAttribute('aria-pressed','false'));
    expect(app.selectedIds().size).toBe(0);
    expect(screen.queryByTestId('bulk-bar')).toBeNull();
    fireEvent.click(screen.getByText('Subject b',{selector:'.list__subject'}));
    expect(app.selectedIds().size).toBe(0);
  });
  it('offers Junk as a bulk move target and a Mark spam row by default',async()=>{
    values={};await selectOne();
    expect(await moveTargets()).toContain('Junk');
    cleanup();
    await selectOne();
    expect((await rowMenu()).some(label=>/spam/i.test(label??''))).toBe(true);
  });
  it('offers a bulk Mark spam action by default and drops it when the setting is off',async()=>{
    const select=async()=>{fireEvent.click(await screen.findByRole('button',{name:'Select messages'}));fireEvent.click(await screen.findByText('Subject a',{selector:'.list__subject'}));};
    values={};await selectOne();await select();
    await waitFor(()=>expect(within(screen.getByTestId('bulk-bar')).queryByTestId('bulk-delete')).not.toBeNull());
    expect(within(screen.getByTestId('bulk-bar')).queryByTestId('bulk-spam')).not.toBeNull();
    cleanup();
    values={'mail.showSpam':false};await selectOne();await select();
    await waitFor(()=>expect(within(screen.getByTestId('bulk-bar')).queryByTestId('bulk-delete')).not.toBeNull());
    expect(within(screen.getByTestId('bulk-bar')).queryByTestId('bulk-spam')).toBeNull();
  });
  it('leaves Junk out of the bulk move menu and the row menu when the setting is off',async()=>{
    values={'mail.showSpam':false};await selectOne();
    const targets=await moveTargets();
    expect(targets).toContain('Archive');
    expect(targets).not.toContain('Junk');
    cleanup();
    await selectOne();
    const rows=await rowMenu();
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.some(label=>/spam/i.test(label??''))).toBe(false);
  });
});

describe('Mailbox and mail.closeOnDelete',()=>{
  it('closes the message tab of a deleted message by default',async()=>{
    const {app,realtime}=await mount({});
    await openTab(realtime);
    await app.trashMessage('a');
    await waitFor(()=>expect(messageTab(realtime)).toBeUndefined());
  });
  it('keeps the message tab open when the setting is off',async()=>{
    const {app,realtime}=await mount({'mail.closeOnDelete':false});
    await openTab(realtime);
    await app.trashMessage('a');
    await waitFor(()=>expect(screen.queryByText('Subject a',{selector:'.list__subject'})).toBeNull());
    await new Promise(resolve=>setTimeout(resolve,100));
    expect(messageTab(realtime)).toBeDefined();
  });
});

it('provides contextual sidebar actions for every PIM view, Attachments and Outbox',async()=>{
 await mount({});
 for(const label of ['Calendar','Tasks','Notes','Contacts','Keys','Attachments','Outbox']){
  const buttons=screen.getAllByRole('button',{name:label});
  const target=buttons.find(button=>button.classList.contains('sidebar__box'))!;
  expect(target).toBeDefined();fireEvent.contextMenu(target);
  expect(await screen.findByRole('menuitem',{name:'Open'})).toBeVisible();
  expect(screen.getByRole('menuitem',{name:'Open in a new tab'})).toBeVisible();
  expect(screen.getByRole('menuitem',{name:'Refresh'})).toBeVisible();
  if(['Calendar','Tasks','Notes','Contacts','Keys'].includes(label))expect(screen.getByRole('menuitem',{name:'New item'})).toBeVisible();
  fireEvent.keyDown(screen.getByRole('menu'),{key:'Escape'});
 }
});

describe('after moving a message',()=>{
 it.each(['keep','close','next'] as const)('applies %s to a real message tab',async mode=>{
  const {app,realtime}=await mount({'mail.afterMove':mode});await openTab(realtime);await app.moveMessage('a','archive');
  await waitFor(()=>expect(messageTab(realtime)!==undefined).toBe(mode==='keep'));
  if(mode==='next')await waitFor(()=>expect(realtime.subTabs.activeId()).toBe('message:acct1:b'));
 });
});

it('binds search, sorting and workspace actions to the ribbon without duplicate side controls',async()=>{
 const {app}=await mount({'mail.showRibbonCompose':true});app.setLayout('ribbon');
 const ribbon=document.querySelector<HTMLElement>('[data-bar=mailRibbon]')!;await waitFor(()=>expect(ribbon).toBeInTheDocument());
 expect(document.querySelector('[data-bar=mailTopBar]')).toBeNull();expect(document.querySelector('.sidebar__compose')).toBeNull();expect(document.querySelector('.sidebar__logout')).toBeNull();
 expect(ribbon.querySelector('[role=search]')).toBeInTheDocument();expect(ribbon.querySelector('[data-testid=search-guided-toggle]')).toBeInTheDocument();
 expect(ribbon.querySelector('[data-testid=list-order-menu]')).toBeInTheDocument();
 expect(within(ribbon).getByRole('button',{name:'Compose'})).toBeInTheDocument();expect(within(ribbon).getByRole('button',{name:'Log out'})).toBeInTheDocument();
 fireEvent.dblClick(screen.getByText('Subject a',{selector:'.list__subject'}));
 await waitFor(()=>expect(within(ribbon).getByRole('button',{name:'Reply'})).toBeInTheDocument());
 const move=within(ribbon).getByRole('button',{name:'Move to…'});expect(move).toHaveAttribute('aria-haspopup','menu');
 fireEvent.click(move);fireEvent.click(await screen.findByRole('menuitem',{name:'Archive'}));
 await waitFor(()=>expect(app.messages().some(message=>message.id==='a')).toBe(false));
});

it('honours hidden and menu-only action preferences inside Command Ribbon',async()=>{
 const {app,realtime}=await mount({'reader.actions.forward':'hidden','reader.actions.reply':'menu'});app.setLayout('ribbon');await openTab(realtime);
 const ribbon=document.querySelector<HTMLElement>('[data-bar=mailRibbon]')!;
 expect(within(ribbon).queryByRole('button',{name:'Reply'})).toBeNull();expect(within(ribbon).queryByRole('button',{name:'Forward'})).toBeNull();
 fireEvent.click(within(ribbon).getByRole('button',{name:'More actions'}));
 expect(await screen.findByRole('menuitem',{name:'Reply'})).toBeVisible();expect(screen.queryByRole('menuitem',{name:'Forward'})).toBeNull();
});

it('opens the on-demand Outbox pane without replacing the retained mailbox list',async()=>{
 const {realtime}=await mount({});const subject=screen.getByText('Subject a',{selector:'.list__subject'});
 fireEvent.click(screen.getByRole('button',{name:/^Outbox$/}));
 await waitFor(()=>expect(realtime.subTabs.tabs().some(tab=>tab.id==='surface:acct1:outbox')).toBe(true));
 expect(await screen.findByText('Nothing waiting to send')).toBeVisible();expect(subject.isConnected).toBe(true);
});

it('keeps ribbon sidebar controls independent from the ribbon and other layouts',async()=>{
 const {app}=await mount({'mail.showCreateFolderButton':true});
 app.setLayout('ribbon');
 const button=(name:string)=>document.querySelector('.sidebar__'+name);
 for(const id of ['compose','create-folder','settings','logout'])expect(button(id)).toBeNull();
 await apply({'mail.showRibbonSidebarCreateFolder':true,'mail.showRibbonSidebarSettings':true});
 expect(button('compose')).toBeNull();
 expect(button('create-folder')).toHaveAccessibleName('Create folder');
 expect(button('settings')).toBeInTheDocument();
 expect(button('logout')).toBeNull();
 await apply({'mail.showRibbonSidebarCompose':true,'mail.showRibbonSidebarLogout':true});
 expect(button('compose')).toHaveAccessibleName('Compose');
 expect(button('create-folder')).toBeNull();
 expect(button('settings')).toBeNull();
 expect(button('logout')).toHaveAccessibleName('Log out');
 expect(document.querySelector('[data-bar=mailRibbon] .sidebar__compose')).toBeNull();
});

it.each(['pinned','auto'])('opens the %s ribbon Search tab before focusing its input',async mode=>{
 const {app}=await mount({'ui.bar.mailRibbon':mode});
 app.setLayout('ribbon');
 const box=document.querySelector<HTMLInputElement>('.mail-search__input')!;
 expect(box.closest('[hidden],[inert]')).not.toBeNull();
 fireEvent.keyDown(document.body,{key:'/'});
 await waitFor(()=>expect(box).toHaveFocus());
 expect(box.closest('[hidden],[inert]')).toBeNull();
 expect(document.getElementById('ribbon-tab-search')).toHaveAttribute('aria-selected','true');
});
