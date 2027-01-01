import {requestMessageOpen} from '../state/messageOpenRequest.ts';
import {createRoot,createSignal} from 'solid-js';
import {setImmediate as yieldToNode} from 'node:timers/promises';
import {requestUnifiedMailbox,unifiedAvailable,unifiedMailboxActive,setUnifiedVirtualMode,setUnifiedFolderCounts,unifiedFolderRole} from '../state/unifiedMailbox.ts';
import {setAdminLeetspeak} from '../i18n/presentation.ts';
import * as workspaceAttachments from '../realtime/workspaceAttachment.ts';
import {loadFeatures,clearFeatures} from '../state/features.ts';
import {loadSettings,clearSettings,showKeptSettings} from '../api/settings.ts';
import * as folderExport from '../components/properties/folderExport.ts';
import {WORKSPACE_STORAGE_KEY} from '../realtime/workspaceStorage.ts';
import {activateAccountPreferences,preferenceAccount,suspendAccountPreferences} from '../api/accountPreferenceLifecycle.ts';
import { beforeAll, beforeEach, afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {initSync} from '../wasm/mw-sanitize/mw_sanitize.js';
import { render, fireEvent, screen, within, waitFor } from '@solidjs/testing-library';
import { AppContext } from '../state/context.ts';
import { createAppState } from '../state/store.ts';
import { makeClient, mkEmail } from '../components/appHarness.tsx';
import { MailboxScreen } from './Mailbox.tsx';
import { RealtimeContext } from '../realtime/context.ts';
import { createRealtimeController } from '../realtime/controller.ts';
import type { EmailGetResponse, JmapRequest } from '../api/jmap-types.ts';
import { setReadingPane } from '../components/readingPane.ts';
import {accountUiPreferences,setAccountUiPreferences} from '../api/accountPreferences.ts';
import {draftEditorState} from '../api/accountDrafts.ts';
import {requestDraftPreview} from '../components/compose/draftPreview.ts';
import {reportOffline} from '../offline/runtime.ts';
import {folderViewValue} from '../components/folderViewPreferences.ts';

// Workspace cases exercise retained real panes, not cold module delivery. Move
// their Vite transform cost into setup, like Compose.test.tsx; the separate
// LazyMailboxPanes cases retain cold/pending/rejected-import coverage. Preparing
// a reply also quotes the original and needs the sanitizer loaded.
beforeAll(async()=>{
  initSync({module:readFileSync(resolve('src/wasm/mw-sanitize/mw_sanitize_bg.wasm'))});
  await import('../components/Compose.tsx');
  await import('./Settings.tsx');
  await import('../components/compose/RichTextEditor.tsx');
},60_000);
// Nothing reaches the network. Node's fetch refuses a relative URL with a
// TypeError, which the offline client reads as "network down" (isOffline, module
// state); since 15a62f95e every later apiFetch then re-verifies /api/me first and
// fails, and composers disable their draft commands. A test that needs answers
// stubs fetch itself, replacing this one.
beforeEach(()=>{vi.stubGlobal('fetch',vi.fn(async()=>new Response(null,{status:404})));});
afterEach(()=>reportOffline(false));
beforeEach(async()=>{suspendAccountPreferences();localStorage.removeItem(WORKSPACE_STORAGE_KEY);history.replaceState(null,'','#/mail');await new Promise(resolve=>setTimeout(resolve,0));});

// Account-scoped slices unregister observers/dispose children through onCleanup.
// A store created outside render still needs an explicit owner until test end.
const fixtureDisposers:Array<()=>void>=[];
afterEach(async()=>{
  for(const dispose of fixtureDisposers.splice(0))dispose();
  vi.unstubAllGlobals();
  // Let task-update IPC and already-settled callbacks leave the microtask chain.
  await yieldToNode();
});

function setup(attachment=false,draft=false) {
  const first=mkEmail('a');
  if(draft)first.keywords={'$draft':true};
  if(attachment)Object.assign(first,{
    hasAttachment:true,
    textBody:[{partId:'body',type:'text/plain'}],
    bodyValues:{body:{value:'An attached report.',isTruncated:false,isEncodingProblem:false}},
    attachments:[{partId:'2',blobId:'file-a',name:'report.txt',type:'text/plain',size:4}],
  });
  const emails=[first,mkEmail('b')];const client=makeClient({emails});
  const original=client.jmap;
  client.jmap=vi.fn(async (request:JmapRequest)=>{const response=await original(request);for(const [method,args,id] of request.methodCalls){if(/^(AddressBook|ContactCard|ContactGroup|Note)\//.test(method)){const index=response.methodResponses.findIndex(call=>call[2]===id);if(index>=0)response.methodResponses[index]=[method,{accountId:args['accountId'],state:'s',list:[],ids:[],notFound:[]},id];}}const ids=request.methodCalls.find(call=>call[0]==='Email/get')?.[1]['ids'];if(Array.isArray(ids)){for(const call of response.methodResponses)if(call[0]==='Email/get')(call[1] as unknown as EmailGetResponse).list=emails.filter(email=>ids.includes(email.id));}return response;});
  const {app,realtime}=createRoot(dispose=>{
    fixtureDisposers.push(dispose);
    return {app:createAppState(client),realtime:createRealtimeController()};
  });
  const show=()=>render(()=><AppContext.Provider value={app}><RealtimeContext.Provider value={realtime}><MailboxScreen/></RealtimeContext.Provider></AppContext.Provider>);
  return {app,realtime,show,client};
}
/** jsdom does not load an iframe's srcdoc, so the composer's visual editor never becomes ready and a close
 *  that captures its content waits until the editor is disposed. Do what a browser does once the frame
 *  document has loaded, as the editor's own tests do (NativeHtmlVisualEditor.ribbon.test.tsx). */
async function loadVisualEditor(panel:HTMLElement):Promise<void> {
  const frame=await waitFor(()=>{const node=panel.querySelector<HTMLIFrameElement>('iframe[title="Visual editor"]');expect(node).not.toBeNull();return node!;});
  const view=frame.contentWindow as Window&{CSSStyleSheet:typeof CSSStyleSheet};
  if(!view.CSSStyleSheet.prototype.replaceSync)Object.defineProperty(view.CSSStyleSheet.prototype,'replaceSync',{value:()=>{},configurable:true});
  frame.contentDocument!.documentElement.setAttribute('data-mw-native-document','true');fireEvent.load(frame);
}
function mount(attachment=false) {
  const {app,realtime,show}=setup(attachment);
  return {app,realtime,...show()};
}
function supplyLinkedAccount():void {
 vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL)=>{
  const url=new URL(input instanceof Request?input.url:String(input),location.href);
  if(url.pathname==='/api/accounts')return Response.json({primary:{accountId:'acct1',address:'me@example.org',storageAuthority:preferenceAccount()?.storageAuthority??'test-storage-authority-acct1'},accounts:[{id:'child',accountId:'acct2',address:'child@example.org',displayName:'Child',storageAuthority:'child-storage-authority-acct2',status:'ready',revision:'1'}],policy:{enabled:true,maxAccounts:4,supportedAuthentication:['password']}});
  return Response.json({}, {status:404});
 }));
}

describe('retained mailbox workspace',()=>{
  it('collapses list search and quick actions on desktop scrolling and restores them on reversal',async()=>{
    const {app,show}=setup();
    await app.login({username:'me@example.org',password:'p'});
    const {container}=show();
    await screen.findByText('Subject a',{selector:'.list__subject'});
    const viewport=container.querySelector<HTMLElement>('.mail-pane .list__scroll')!;
    const shell=container.querySelector('.workspace-shell')!;
    const search=container.querySelector('.mail-list-search-chrome input');
    let now=performance.now();
    const clock=vi.spyOn(performance,'now').mockImplementation(()=>now);
    onTestFinished(()=>clock.mockRestore());
    const scroll=(top:number)=>{now+=200;viewport.scrollTop=top;fireEvent.scroll(viewport);};
    scroll(100);
    expect(shell).toHaveAttribute('data-mail-list-compact','true');
    expect(screen.getByRole('button',{name:'Show search and actions'})).toBeVisible();
    scroll(65);
    expect(shell).not.toHaveAttribute('data-mail-list-compact');
    expect(container.querySelector('.mail-list-search-chrome input')).toBe(search);
    scroll(130);
    fireEvent.click(screen.getByRole('button',{name:'Show search and actions'}),{detail:1});
    scroll(165);
    expect(shell).not.toHaveAttribute('data-mail-list-compact');
    expect(search).not.toHaveFocus();
    scroll(120);scroll(160);
    expect(shell).toHaveAttribute('data-mail-list-compact','true');
    scroll(0);
    expect(shell).not.toHaveAttribute('data-mail-list-compact');
    await loadSettings({refresh:true,fetcher:async()=>Response.json({settings:{
      'ui.workspace.hideListBarsOnScroll':{value:false,source:'global',locked:true},
    }})});
    onTestFinished(()=>clearSettings());
    scroll(200);
    expect(shell).not.toHaveAttribute('data-mail-list-compact');
  });
  it('uses the normal message reader for the confirmed account copy of a reply draft',async()=>{
    const {app,show}=setup();
    await app.login({username:'me@example.org',password:'p'});
    const owner=preferenceAccount()!;
    const authority={accountId:owner.id,storageAuthority:owner.storageAuthority};
    const cached={id:'reply-draft',...authority,storageAuthority:owner.storageAuthority!,savedAt:1,to:'',subject:'Stored editor copy',bodyHtml:'',bodyText:''};
    const document={...authority,id:cached.id,revision:'r1',emailId:'b',status:'saved',savedAt:1,cleanupPending:false,summary:{},state:draftEditorState(cached)};
    vi.stubGlobal('fetch',vi.fn(async input=>{
      const path=String(input);
      if(path.endsWith('/api/account/drafts/reply-draft'))return Response.json(document);
      if(path.endsWith('/api/account/drafts'))return Response.json({...authority,supported:true,items:[document]});
      return Response.json({}, {status:404});
    }));
    show();
    requestDraftPreview(cached.id);
    expect(await screen.findByRole('heading',{name:'Subject b'})).toBeVisible();
    expect(screen.queryByTestId('draft-preview')).toBeNull();
  });
  it.each([undefined,false])('focuses native compose typing and restores workspace chrome (policy %s)',async value=>{
    const {app,show}=setup();await app.login({username:'me@example.org',password:'p'});
    await loadSettings({refresh:true,fetcher:async()=>Response.json({settings:value===undefined?{}:{
      'mail.compose.focusOnTyping':{value,source:'global',locked:true},
    }})});
    onTestFinished(()=>clearSettings());
    const {container}=show();
    fireEvent.click(await screen.findByRole('button',{name:'Compose'}));
    const pane=await screen.findByRole('region',{name:'Compose message'});
    await loadVisualEditor(pane);
    const frame=pane.querySelector<HTMLIFrameElement>('iframe[title="Visual editor"]')!;
    const editor=frame.contentDocument!.getElementById('mw-native-editor')!;
    const form=pane.querySelector('form')!;
    const chrome=container.querySelector('.workspace-typing-chrome')!;
    const header=within(pane).getByTestId('compose-header-body');
    const subject=within(pane).getByRole('textbox',{name:'Subject'});
    fireEvent.input(subject,{target:{value:'Status roundup'}});
    expect(form).not.toHaveAttribute('data-typing-focus');
    editor.textContent='Writing the update';
    fireEvent.input(editor);
    if(value===false){
      expect(form).not.toHaveAttribute('data-typing-focus');
      expect(chrome).not.toHaveAttribute('data-typing-focus');
      expect(header).not.toHaveAttribute('hidden');
      return;
    }
    expect(form).toHaveAttribute('data-typing-focus','true');
    expect(chrome).toHaveAttribute('data-typing-focus','true');
    expect(header).toHaveAttribute('hidden');
    fireEvent.keyDown(editor,{key:'Escape'});
    expect(form).not.toHaveAttribute('data-typing-focus');
    expect(chrome).not.toHaveAttribute('data-typing-focus');
    expect(header).not.toHaveAttribute('hidden');
    expect(editor.textContent).toBe('Writing the update');
  });
  it('creates a personal template in its own save-only tab and keeps cancellation out of Drafts', async()=>{
    await Promise.all([import('./Templates.tsx'),import('./TemplateDraftPane.tsx')]);
    const {app,realtime,show,client}=setup();
    await app.login({username:'me@example.org',password:'p'});
    const entry=(value:unknown)=>({value,source:'user',locked:false});
    const writes=vi.fn();
    await loadSettings({refresh:true,fetcher:async(input,init)=>{
      if(String(input).endsWith('/api/settings/mail.templates.personal')&&init?.method==='PUT'){
        const content=JSON.parse(String(init.body)) as {value:unknown};writes(content.value);
        return Response.json(entry(content.value));
      }
      return Response.json({settings:{'mail.templates.enabled':entry(true),'mail.templates.allowPersonal':entry(true),'mail.templates.personal':entry([])}});
    }});
    onTestFinished(()=>clearSettings());
    show();
    fireEvent.click(await screen.findByRole('button',{name:'Templates'}));
    const library=await screen.findByRole('tabpanel',{name:'Templates'});
    const add=(await within(library).findAllByRole('button',{name:'Add template'},{timeout:5000})).at(-1)!;
    await waitFor(()=>expect(add).toBeEnabled());
    fireEvent.click(add);
    expect(await screen.findByRole('tab',{name:'New template'})).toHaveAttribute('aria-selected','true');
    const template=within(await screen.findByRole('main',{name:'New template'}));
    expect(template.getByRole('tab',{name:'Message'})).toHaveAttribute('aria-selected','true');
    expect(template.queryByRole('button',{name:'Send'})).toBeNull();
    expect(template.queryByRole('button',{name:'Save to Drafts'})).toBeNull();
    expect(template.getByRole('button',{name:'Save template'})).toBeDisabled();
    fireEvent.input(template.getByLabelText('Template name'),{target:{value:'Do not save'}});
    fireEvent.click(template.getByRole('button',{name:'Cancel'}));
    fireEvent.click(within(await screen.findByRole('alertdialog',{name:'Discard unsaved template changes?'})).getByRole('button',{name:'Discard changes'}));
    await waitFor(()=>expect(realtime.subTabs.activeId()).toBe('surface:acct1:templates'));
    expect(writes).not.toHaveBeenCalled();

    fireEvent.click(add);
    const next=within(await screen.findByRole('main',{name:'New template'}));
    fireEvent.input(next.getByLabelText('Template name'),{target:{value:'Meeting reply'}});
    fireEvent.input(next.getByLabelText('Subject (optional)'),{target:{value:'Meeting recap'}});
    fireEvent.click(next.getByRole('button',{name:'Message type'}));
    fireEvent.click(await screen.findByRole('menuitemradio',{name:'Plain text'}));
    fireEvent.input(await next.findByRole('textbox',{name:'Message text'}),{target:{value:'Thanks for coming.'}});
    expect(await screen.findByRole('tab',{name:'Meeting reply'})).toHaveAttribute('aria-selected','true');
    expect(writes).not.toHaveBeenCalled();
    fireEvent.click(next.getByRole('button',{name:'Save template'}));
    await waitFor(()=>expect(realtime.subTabs.activeId()).toBe('surface:acct1:templates'));
    expect(writes).toHaveBeenCalledExactlyOnceWith([expect.objectContaining({title:'Meeting reply',subject:'Meeting recap',body:'Thanks for coming.'})]);
    expect(within(library).getByRole('button',{name:'Meeting reply'})).toBeVisible();
    expect(vi.mocked(client.jmap).mock.calls.flatMap(([body])=>body.methodCalls).map(([method])=>method)).not.toContain('Email/set');
  }, 30_000);

  async function openUnmanagedDraft(action:'edit'|'delete',withAttachment=false){
    const storageAuthority='test-storage-authority-acct1';
    const draftId='adopted-a';
    const subject='Editable upstream draft';
    const state=draftEditorState({id:draftId,accountId:'acct1',storageAuthority,to:'recipient@example.org',subject,bodyText:'Saved message',bodyHtml:'<p>Saved message</p>',savedAt:1,bodyFormat:'plain',...(withAttachment?{attachments:[{blobId:'file-a',name:'report.txt',size:4,contentType:'text/plain'}]}:{})});
    const record={accountId:'acct1',storageAuthority,id:draftId,emailId:'a',revision:'r1',savedAt:1,status:'saved',cleanupPending:false,summary:{subject},state};
    const adopted=vi.fn(),deleted=vi.fn();
    vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
      const url=new URL(input instanceof Request?input.url:String(input),location.href);
      if(url.pathname==='/api/account/drafts/resolve'){
        expect(url.searchParams.get('emailId')).toBe('a');
        return Response.json({accountId:'acct1',storageAuthority,draft:null});
      }
      if(url.pathname==='/api/account/drafts/adopt'){
        adopted(init?.method,JSON.parse(String(init?.body)));
        return Response.json(record);
      }
      if(withAttachment&&url.pathname==='/api/attachments/policy')return Response.json({previewAllowed:false,downloadAllowed:true,maxBytes:1024,allowedExtensions:[],blockedExtensions:[],warnExtensions:[],allowedMimeTypes:[],blockedMimeTypes:[],warnMimeTypes:[]});
      if(url.pathname===`/api/account/drafts/${draftId}`){
        if(init?.method==='DELETE'){
          deleted(JSON.parse(String(init.body)));
          return Response.json({accountId:'acct1',storageAuthority,deleted:true});
        }
        return Response.json(record);
      }
      if(url.pathname==='/api/session')return Response.json({csrfToken:'test-token'});
      return Response.json({}, {status:404});
    }));
    localStorage.setItem(WORKSPACE_STORAGE_KEY,JSON.stringify({version:2,accountId:'acct1',storageAuthority,tabs:[{id:'mail',kind:'messages',pinned:true},{id:'message:acct1:a',kind:'messages',reference:'a',pinned:false}],activeId:'message:acct1:a',layout:'tabs'}));
    const {app,realtime,show}=setup(false,true);
    await loadSettings({refresh:true,fetcher:async()=>Response.json({settings:{}})});
    onTestFinished(()=>clearSettings());
    await app.login({username:'me@example.org',password:'p'});
    const {container}=show();
    await waitFor(()=>expect(realtime.subTabs.activeId()).toBe('message:acct1:a'));
    const control=await screen.findByTestId(`reader-draft-notice-${action}`);
    const notice=within(screen.getByTestId('reader-draft-notice'));
    const edit=notice.getByRole('button',{name:'Continue editing'});
    const remove=notice.getByRole('button',{name:'Delete draft'});
    expect(edit).toHaveTextContent(/^This is a draft$/);
    expect(remove).toHaveAttribute('title','Delete draft');
    expect(edit.parentElement).toBe(remove.parentElement);
    expect(adopted).not.toHaveBeenCalled();
    fireEvent.click(control);
    expect(await screen.findByDisplayValue(subject)).toBeVisible();
    expect(adopted).toHaveBeenCalledExactlyOnceWith('POST',{emailId:'a'});
    return {realtime,container,subject,deleted};
  }
  it.each(['edit','delete'] as const)('can %s an unmanaged draft opened in its own restored tab',async(action)=>{
    const {realtime,subject,deleted}=await openUnmanagedDraft(action);
    if(action==='delete'){
      const dialog=await screen.findByRole('alertdialog',{name:'Discard this draft?'});
      expect(dialog).toHaveAccessibleDescription(/Editable upstream draft/);
      expect(deleted).not.toHaveBeenCalled();
      fireEvent.click(within(dialog).getByRole('button',{name:'Discard'}));
      await waitFor(()=>expect(deleted).toHaveBeenCalledExactlyOnceWith({expectedRevision:'r1'}));
      await waitFor(()=>expect(screen.queryByDisplayValue(subject)).toBeNull());
      await waitFor(()=>expect(realtime.subTabs.tabs().some(tab=>tab.id==='message:acct1:a')).toBe(false));
    }
  });

  it('keeps the Unified view separate from virtual-account folders and places Notifications above Calendar',async()=>{
    supplyLinkedAccount();const {app,show}=setup();await app.login({username:'me@example.org',password:'p'});
    await loadSettings({refresh:true,fetcher:async()=>Response.json({settings:{'mail.unifiedInbox':{value:true,source:'user',locked:false},'mail.unifiedAccount':{value:true,source:'user',locked:false}}})});
    try{
      const {container}=show();await waitFor(()=>expect(unifiedAvailable()).toBe(true));const nav=screen.getByRole('navigation',{name:'Apps'});const entries=Array.from(nav.querySelectorAll<HTMLElement>('[data-testid]')).map(node=>node.dataset['testid']);expect(entries.indexOf('nav-notifications')).toBeLessThan(entries.indexOf('nav-calendar'));
      requestUnifiedMailbox();await waitFor(()=>expect(container.querySelector('[data-unified-folders]')).not.toBeNull());expect(unifiedMailboxActive()).toBe(true);expect(container.querySelector('[data-folder-region]')).toBeNull();
      setUnifiedFolderCounts({inbox:{total:42,unread:7},sent:{total:4,unread:0}});expect(screen.getByTestId('unified-role-inbox')).toHaveTextContent('7');expect(screen.getByTestId('unified-role-inbox')).toHaveTextContent('42');
      fireEvent.click(screen.getByTestId('unified-role-sent'));expect(unifiedFolderRole()).toBe('sent');
      fireEvent.click(screen.getByRole('button',{name:'Unified mail'}));await waitFor(()=>expect(container.querySelector('[data-unified-folders]')).toBeNull());expect(container.querySelector('[data-folder-region]')).not.toBeNull();
    }finally{setUnifiedVirtualMode(false);setUnifiedFolderCounts({});clearSettings();}
  });
  it.each([[true,false],[false,true]])('configures the Unified view (%s) separately from the virtual account (%s)',async(view,virtual)=>{
    supplyLinkedAccount();const {app,show}=setup();await app.login({username:'me@example.org',password:'p'});
    await loadSettings({refresh:true,fetcher:async()=>Response.json({settings:{'mail.unifiedInbox':{value:view,source:'user',locked:false},'mail.unifiedAccount':{value:virtual,source:'user',locked:false}}})});
    try{
      setUnifiedVirtualMode(false);const {container}=show();await waitFor(()=>expect(unifiedAvailable()).toBe(true));const button=screen.queryByRole('button',{name:'Unified mail'});expect(!!button).toBe(view);
      if(virtual){requestUnifiedMailbox();await waitFor(()=>expect(container.querySelector('[data-unified-folders]')).not.toBeNull());expect(location.hash).toBe('#/unified');}
      else{fireEvent.click(button!);await waitFor(()=>expect(location.hash).toBe('#/unified'));expect(container.querySelector('[data-unified-folders]')).toBeNull();requestUnifiedMailbox();expect(unifiedMailboxActive()).toBe(false);}
    }finally{setUnifiedVirtualMode(false);clearSettings();}
  });
  it('hides the Notifications sidebar entry independently and closes the view when disabled by policy',async()=>{
    const {app,show}=setup();await app.login({username:'me@example.org',password:'p'});
    const config=async(enabled:boolean,sidebar:boolean)=>loadSettings({refresh:true,fetcher:async()=>Response.json({settings:{'notifications.view.enabled':{value:enabled,source:'global',locked:true},'notifications.view.showInSidebar':{value:sidebar,source:'user',locked:false}}})});
    try{
      await config(true,true);show();fireEvent.click(await screen.findByTestId('nav-notifications'));await waitFor(()=>expect(location.hash).toBe('#/notifications'));
      await config(true,false);await waitFor(()=>expect(screen.queryByTestId('nav-notifications')).toBeNull());expect(location.hash).toBe('#/notifications');
      await config(false,true);await waitFor(()=>expect(location.hash).toBe('#/mail'));expect(screen.queryByTestId('nav-notifications')).toBeNull();expect(screen.queryByRole('tab',{name:'Notifications'})).toBeNull();
      history.replaceState(null,'','#/notifications');window.dispatchEvent(new HashChangeEvent('hashchange'));await waitFor(()=>expect(location.hash).toBe('#/mail'));
      await config(true,true);await waitFor(()=>expect(screen.getByTestId('nav-notifications')).toBeVisible());
    }finally{clearSettings();}
  });
  it('applies views.*.name to the attachments, outbox and templates entries and views.*.showCount to their badges',async()=>{
    const {app,show}=setup();await app.login({username:'me@example.org',password:'p'});
    vi.spyOn(app,'cancelableOutbox').mockImplementation(()=>[{id:'o1'},{id:'o2'}] as never);
    vi.spyOn(app,'listAttachmentSidebarCount').mockResolvedValue(3);
    const config=(extra:Record<string,unknown>)=>loadSettings({refresh:true,fetcher:async()=>Response.json({settings:Object.fromEntries(Object.entries({'mail.templates.enabled':true,'mail.templates.personal':[{id:'a',title:'A',body:'x'},{id:'b',title:'B',body:'y'}],'views.attachments.visibility':'notable',...extra}).map(([k,v])=>[k,{value:v,source:'user',locked:false}]))})});
    try{
      await config({'views.attachments.name':'Files','views.outbox.name':'Sending','views.templates.name':'Snippets'});show();
      await screen.findByRole('button',{name:'Files 3'});expect(screen.getByRole('button',{name:'Sending 2'})).toBeVisible();expect(screen.getByRole('button',{name:'Snippets 2'})).toBeVisible();
      await waitFor(()=>expect(screen.getByTestId('badge-attachments')).toHaveTextContent('3'));expect(screen.getByTestId('badge-templates')).toHaveTextContent('2');expect(within(screen.getByRole('button',{name:'Sending 2'})).getByText('2')).toBeVisible();
      await config({'views.attachments.showCount':false,'views.outbox.showCount':false,'views.templates.showCount':false});
      await waitFor(()=>expect(screen.queryByTestId('badge-templates')).toBeNull());expect(screen.queryByTestId('badge-attachments')).toBeNull();expect(within(screen.getByRole('button',{name:'Outbox'})).queryByText('2')).toBeNull();
    }finally{clearSettings();}
  });
  it.each([true,false])('keeps the templates row and its confirmed badge visibility through settings refresh (showCount=%s)',async(showCount)=>{
    const {app,show}=setup();await app.login({username:'me@example.org',password:'p'});
    const entry=(value:unknown)=>({value,source:'user',locked:false});
    const kept={'views.templates.visibility':entry('notable')};
    const initial={...kept,'views.templates.showCount':entry(showCount),'mail.templates.enabled':entry(true),'mail.templates.personal':entry([{id:'a',title:'A',body:'x'}])};
    await loadSettings({refresh:true,fetcher:async()=>Response.json({settings:initial})});
    onTestFinished(()=>clearSettings());
    show();
    const name=showCount?'Templates 1':'Templates';
    const button=await screen.findByRole('button',{name});
    expect(button).toBeEnabled();
    const badge=within(button).queryByTestId('badge-templates');
    if(showCount)expect(badge).toHaveTextContent('1');else expect(badge).toBeNull();
    let reply!:(response:Response)=>void;
    clearSettings();
    const settingsLoad=loadSettings({fetcher:()=>new Promise(resolve=>{reply=resolve;})});
    expect(showKeptSettings(preferenceAccount()!,kept)).toBe(true);
    expect(screen.getByRole('button',{name})).toBe(button);
    expect(button).toBeDisabled();
    expect(within(button).queryByTestId('badge-templates')).toBe(badge);
    reply(Response.json({settings:{...initial,'mail.templates.enabled':entry(false)}}));
    await settingsLoad;
    expect(screen.queryByRole('button',{name:/^Templates(?: \d+(?: \/ \d+)?)?$/})).toBeNull();
  });
  it('keeps a notable Attachments row ready for the active mailbox without borrowing empty counts',async()=>{
    const {app,show}=setup();await app.login({username:'me@example.org',password:'p'});
    await loadSettings({refresh:true,fetcher:async()=>Response.json({settings:{'views.attachments.visibility':{value:'notable',source:'user',locked:false}}})});
    onTestFinished(()=>clearSettings());
    const owner=preferenceAccount()!;
    let finishProbe!:(count:number|null)=>void;
    const probe=vi.spyOn(app,'listAttachmentSidebarCount')
      .mockResolvedValueOnce(0)
      .mockImplementationOnce(()=>new Promise(resolve=>{finishProbe=resolve;}))
      .mockResolvedValue(0);
    show();
    await waitFor(()=>expect(probe).toHaveBeenCalledTimes(1));
    await waitFor(()=>expect(screen.queryByRole('button',{name:/^Attachments(?: \d+(?: \/ \d+)?)?$/})).toBeNull());
    activateAccountPreferences(owner.id,'another-verified-scope');
    const button=await screen.findByRole('button',{name:'Attachments'});
    await waitFor(()=>expect(probe).toHaveBeenCalledTimes(2));
    expect(within(button).queryByTestId('badge-attachments')).toBeNull();
    finishProbe(3);
    await waitFor(()=>expect(within(button).getByTestId('badge-attachments')).toHaveTextContent('3'));
    expect(screen.getByRole('button',{name:'Attachments 3'})).toBe(button);
    activateAccountPreferences(owner.id,owner.storageAuthority);
    expect(screen.queryByRole('button',{name:/^Attachments(?: \d+(?: \/ \d+)?)?$/})).toBeNull();
  });
  it('hides empty sidebar folders, restores them on count changes, and honors per-folder overrides',async()=>{
    const {app,show}=setup();await app.login({username:'me@example.org',password:'p'});
    const extras=[{id:'spam-empty',name:'Spam empty',role:'junk',totalEmails:0},{id:'drafts-empty',name:'Drafts empty',role:'drafts',totalEmails:0},{id:'parent-empty',name:'Empty parent',role:null,totalEmails:0},{id:'child-read',name:'Read child',role:null,totalEmails:2}].map(folder=>({...folder,parentId:folder.id==='child-read'?'parent-empty':null,sortOrder:10,unreadEmails:0}));
    const [boxes,setBoxes]=createSignal([...app.mailboxes(),...extras]);vi.spyOn(app,'mailboxes').mockImplementation(boxes);
    await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{'folders.hideEmpty':{value:true,source:'user',locked:false}}}),{headers:{'content-type':'application/json'}})});
    try{
      const {container}=show();const sidebar=()=>container.querySelector('[data-folder-region]')!;
      await waitFor(()=>expect(sidebar()).not.toBeNull());
      expect(within(sidebar() as HTMLElement).queryByRole('button',{name:/^Spam empty(?: \d+(?: \/ \d+)?)?$/})).toBeNull();
      expect(within(sidebar() as HTMLElement).queryByRole('button',{name:/^Drafts empty(?: \d+(?: \/ \d+)?)?$/})).toBeNull();
      expect(within(sidebar() as HTMLElement).getByRole('button',{name:'Empty parent 0 / 0'})).toBeVisible();
      setBoxes(boxes().map(box=>box.id==='spam-empty'?{...box,totalEmails:1}:box));
      await waitFor(()=>expect(within(sidebar() as HTMLElement).getByRole('button',{name:'Spam empty 0 / 1'})).toBeVisible());
      setBoxes(boxes().map(box=>box.id==='spam-empty'?{...box,totalEmails:0}:box));
      await waitFor(()=>expect(within(sidebar() as HTMLElement).queryByRole('button',{name:/^Spam empty(?: \d+(?: \/ \d+)?)?$/})).toBeNull());
      setAccountUiPreferences({folderProps:{'drafts-empty':{hideWhenEmpty:false}}});
      await waitFor(()=>expect(within(sidebar() as HTMLElement).getByRole('button',{name:'Drafts empty 0 / 0'})).toBeVisible());
    }finally{clearSettings();}
  });

  it('reopens a live reply without persistent storage authority and keeps its unsaved composer',async()=>{
    const {app,realtime,show,client}=setup();vi.mocked(client.login).mockResolvedValue({username:'me@example.org',accountId:'acct1'});
    await app.login({username:'me@example.org',password:'p'});show();
    fireEvent.click(await screen.findByText('Subject a',{selector:'.list__subject'}));
    // Since 0dfd1ae06 the reader chrome shows the list row (inert) while the body loads; Reply acts once the message is open.
    const reply=await screen.findByTestId('reader-reply');await waitFor(()=>expect(app.openEmail()?.id).toBe('a'));await waitFor(()=>expect(reply).toBeEnabled());fireEvent.click(reply);
    await waitFor(()=>expect(realtime.subTabs.activeId()).not.toBe('mail'));const composer=await screen.findByRole('tabpanel',{name:/Re: Subject a/}),id=realtime.subTabs.activeId();
    const header=await within(composer).findByTestId('compose-header');
    const subject=within(header).getByLabelText('Subject');
    fireEvent.input(subject,{target:{value:'Unsaved protected workspace'}});
    realtime.subTabs.activate('mail');
    const viewDraft=await screen.findByTestId('reader-view-draft');await waitFor(()=>expect(viewDraft).toBeEnabled());fireEvent.click(viewDraft);
    const preview=await screen.findByTestId('draft-preview');expect(within(preview).getByRole('heading',{name:'Unsaved protected workspace'})).toBeVisible();
    expect(realtime.subTabs.tabs().some(tab=>tab.id===id)).toBe(true);expect(localStorage.getItem('mw.compose.drafts.v2')??'').not.toContain('Unsaved protected workspace');
    fireEvent.click(within(preview).getByTestId('draft-preview-edit'));await waitFor(()=>expect(realtime.subTabs.activeId()).toBe(id));
    realtime.subTabs.activate('mail');fireEvent.click(within(screen.getByTestId('draft-preview')).getByRole('button',{name:'Close'}));fireEvent.click(screen.getByText('Subject a',{selector:'.list__subject'}));
    await waitFor(()=>expect(document.querySelector('[data-testid="reader-open-draft"]')).not.toBeNull());const control=document.querySelector<HTMLButtonElement>('[data-testid="reader-open-draft"]')!,before=realtime.subTabs.tabs().length;
    expect(control).toHaveAccessibleName('Open draft');fireEvent.click(control);await waitFor(()=>expect(realtime.subTabs.activeId()).toBe(id));expect(realtime.subTabs.tabs()).toHaveLength(before);
    expect(screen.getByRole('tabpanel',{name:'Unsaved protected workspace'})).toBe(composer);
    expect(composer).toContainElement(subject);
    expect(subject).toHaveValue('Unsaved protected workspace');
  });
  it('opens linked mailbox application tabs through actual nav clicks and honors feature policy',async()=>{
    const {app,show}=setup();await app.login({username:'me@example.org',password:'p'});
    vi.spyOn(app,'linkedMailboxId').mockReturnValue('verified-child');
    const {container}=show();
    try{
      for(const name of ['Calendar','Tasks','Notes','Contacts','Keys']){
        const nav=await screen.findByRole('navigation',{name:'Apps'});
        fireEvent.click(within(nav).getByRole('button',{name}));
        await waitFor(()=>expect(location.hash).toBe(`#/${name.toLowerCase()}`));
        expect(screen.getByRole('tab',{name})).toHaveAttribute('aria-selected','true');
        expect(container.querySelector(`[data-surface="${name.toLowerCase()}"]`)).not.toBeNull();
      }
      await loadFeatures({refresh:true,fetcher:async()=>new Response(JSON.stringify({features:{keys:{enabled:false,limits:{},settings:{}}}}))});
      await waitFor(()=>expect(within(screen.getByRole('navigation',{name:'Apps'})).queryByRole('button',{name:'Keys'})).toBeNull());
      await waitFor(()=>expect(location.hash).toBe('#/mail'));
    }finally{clearFeatures();vi.restoreAllMocks();}
  });

  it('attempts a separate composer window when configured and retains its tab if popups are blocked',async()=>{
    const {app,show}=setup();await app.login({username:'me@example.org',password:'p'});
    await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{'mail.composeWindow':{value:'window',source:'user',locked:false}}}),{headers:{'content-type':'application/json'}})});
    const popup=vi.spyOn(window,'open').mockReturnValue(null);
    try{
      show();fireEvent.click(await screen.findByRole('button',{name:/^Compose$/}));
      await waitFor(()=>expect(popup).toHaveBeenCalledTimes(1));
      expect(popup.mock.calls[0]?.[0]).toContain('/workspace-popup.html');
      expect(await screen.findByRole('tab',{name:/^Compose$/})).toBeInTheDocument();
    }finally{popup.mockRestore();}
  });

  it.each([false,true])('keeps one folder region and placeholders for visible rows while custom folders collapsed=%s',async collapsed=>{
    const {app,show}=setup();await app.login({username:'me@example.org',password:'p'});
    const custom=Array.from({length:15},(_,index)=>({id:`custom-${index}`,name:`Project ${index}`,parentId:null,role:null,sortOrder:10+index,totalEmails:0,unreadEmails:0}));
    const initial=[...app.mailboxes(),...custom];
    const [boxes,setBoxes]=createSignal(initial);
    vi.spyOn(app,'mailboxes').mockImplementation(boxes);
    setAccountUiPreferences({folderHidden:['custom-0'],userFoldersCollapsed:collapsed});
    const {container}=show();
    await screen.findByRole('button',{name:'User folders'});
    const region=container.querySelector('[data-folder-region]')!;
    const nav=region.parentElement!;
    // The hairline before Views and queues exists only while user folders do; the rest of the nav is the structure that must not change.
    const navChildren=()=>[...nav.children].filter(child=>child.getAttribute('data-testid')!=='sidebar-secondary-divider').length;
    const children=navChildren();
    const expected=initial.filter(box=>box.role).length+1+(collapsed?0:14);
    expect(region.querySelectorAll('button')).toHaveLength(expected);
    expect(region.querySelector('#sidebar-user-folders')).toHaveProperty('hidden',collapsed);
    setBoxes([]);
    await waitFor(()=>expect(region.querySelectorAll('[data-folder-skeleton]')).toHaveLength(expected));
    expect(container.querySelector('[data-folder-region]')).toBe(region);
    expect(navChildren()).toBe(children);
    expect(region.querySelectorAll('.sidebar__folder-rows:not([hidden])')).toHaveLength(0);
    setBoxes(initial);
    await waitFor(()=>expect(region.querySelector('[data-folder-skeleton]')).toBeNull());
    expect(region.querySelectorAll('button')).toHaveLength(expected);
    expect(navChildren()).toBe(children);
  });

  it('displays folder and workspace labels in leetspeak without persisting transformed titles',async()=>{
    const {app,realtime,show}=setup();await app.login({username:'me@example.org',password:'p'});
    setAdminLeetspeak(true);
    try{
      show();
      const inbox=await screen.findByRole('button',{name:'1n80x 0 / 0'});
      fireEvent.click(inbox);
      expect(app.selectedMailboxId()).toBe('inbox');
      expect(app.mailboxes().find(box=>box.id==='inbox')?.name).toBe('Inbox');
      expect(realtime.subTabs.tabs().find(tab=>tab.id==='mail')?.title).toBe('Mail');
      setAdminLeetspeak(false);
      expect(screen.getByRole('tab',{name:'Mail'})).toBeInTheDocument();
      expect(screen.getByRole('button',{name:'Inbox 0 / 0'})).toBeInTheDocument();
    }finally{setAdminLeetspeak(null);}
  });

  it('collapses user folders independently of system folders and hiding the selected folder returns to Inbox',async()=>{
    const {app,show}=setup();await app.login({username:'me@example.org',password:'p'});
    const boxes=[...app.mailboxes(),{id:'projects',name:'Projects',parentId:null,role:null,sortOrder:5,totalEmails:0,unreadEmails:0}];
    vi.spyOn(app,'mailboxes').mockReturnValue(boxes);
    show();
    const disclosure=await screen.findByRole('button',{name:'User folders'});
    expect(disclosure).toHaveAttribute('aria-expanded','true');
    fireEvent.click(disclosure);
    expect(accountUiPreferences().userFoldersCollapsed).toBe(true);
    expect(screen.queryByRole('button',{name:/^Projects(?: \d+(?: \/ \d+)?)?$/})).toBeNull();
    expect(screen.getByRole('button',{name:'Inbox 0 / 0'})).toBeVisible();
    fireEvent.click(disclosure);
    const projects=screen.getByRole('button',{name:'Projects 0 / 0'});
    fireEvent.click(projects);await waitFor(()=>expect(app.selectedMailboxId()).toBe('projects'));
    fireEvent.keyDown(projects,{key:'F10',shiftKey:true});
    fireEvent.click(await screen.findByRole('menuitem',{name:'Hide from sidebar'}));
    await waitFor(()=>expect(app.selectedMailboxId()).toBe('inbox'));
    expect(screen.queryByRole('button',{name:/^Projects(?: \d+(?: \/ \d+)?)?$/})).toBeNull();
    expect(app.mailboxes().some(box=>box.id==='projects')).toBe(true);
    setAccountUiPreferences({folderHidden:[]});
    expect(screen.getByRole('button',{name:'Projects 0 / 0'})).toBeVisible();
  });
  it('selects messages from the top bar without opening a message',async()=>{
    const {app}=mount();await app.login({username:'me@example.org',password:'p'});
    const toolbar=screen.getByRole('toolbar',{name:'Workspace layout'});
    const select=within(toolbar).getByRole('button',{name:'Select messages'});
    const order=within(toolbar).getByRole('button',{name:'Order by'});
    expect(order.nextElementSibling).toBe(screen.getByTestId('undo-redo'));
    expect(screen.getAllByRole('button',{name:'Order by'})).toHaveLength(1);
    expect(select).toHaveAttribute('aria-pressed','false');
    expect(screen.getAllByRole('button',{name:'Select messages'})).toHaveLength(1);
    fireEvent.click(select);fireEvent.click(await screen.findByText('Subject a',{selector:'.list__subject'}));
    expect(app.selectedIds().has('a')).toBe(true);
    expect(screen.getByRole('tab',{name:'Mail'})).toHaveAttribute('aria-selected','true');
    fireEvent.click(select);expect(app.selectedIds().size).toBe(0);
    fireEvent.dblClick(screen.getByText('Subject a',{selector:'.list__subject'}));
    await waitFor(()=>expect(screen.getByRole('tab',{name:'Subject a'})).toHaveAttribute('aria-selected','true'));
    expect(within(toolbar).queryByRole('button',{name:'Select messages'})).not.toBeInTheDocument();
  });
  it.each(['right','bottom'] as const)('opens notification requests in a full message tab with the %s reading pane configured',async mode=>{
    const {app,realtime,container}=mount();await app.login({username:'me@example.org',password:'p'});
    setReadingPane(mode);
    await waitFor(()=>expect(container.querySelector('.workspace-body')).toHaveAttribute('data-reading-pane',mode));
    requestMessageOpen('a');
    await waitFor(()=>expect(screen.getByRole('tab',{name:'Subject a'})).toHaveAttribute('aria-selected','true'));
    expect(container.querySelector('.workspace-body')).not.toHaveClass('workspace-body--split');
    expect(screen.getByTestId('reading-pane')).not.toBeVisible();
    expect(container.querySelector('.mail-pane')).not.toBeVisible();
    expect(container.querySelector('.workspace-panes')).toHaveAttribute('data-layout','tabs');
    expect(realtime.subTabs.activeId()).toBe('message:acct1:a');
  });
  it('focuses a notification message without putting it below retained tabs in a stacked workspace',async()=>{
    const {app,container}=mount();await app.login({username:'me@example.org',password:'p'});
    fireEvent.click(screen.getByRole('button',{name:'Compose'}));
    const composer=screen.getByRole('tabpanel',{name:'Compose'});
    setAccountUiPreferences({workspaceLayout:'stack'});
    requestMessageOpen('a');
    await waitFor(()=>expect(screen.getByRole('tab',{name:'Subject a'})).toHaveAttribute('aria-selected','true'));
    expect(container.querySelector('.workspace-panes')).toHaveAttribute('data-layout','tabs');
    expect(accountUiPreferences().workspaceLayout).toBe('stack');
    expect(composer).not.toBeVisible();
    fireEvent.click(screen.getByRole('tab',{name:'Compose'}));
    expect(container.querySelector('.workspace-panes')).toHaveAttribute('data-layout','stack');
    requestMessageOpen('a');
    await waitFor(()=>expect(screen.getByRole('tab',{name:'Subject a'})).toHaveAttribute('aria-selected','true'));
    expect(container.querySelector('.workspace-panes')).toHaveAttribute('data-layout','tabs');
    expect(screen.getAllByRole('tab',{name:'Subject a'})).toHaveLength(1);
    fireEvent.click(screen.getByRole('button',{name:'View arrangement'}));
    fireEvent.click(await screen.findByRole('menuitemradio',{name:'Stacked'}));
    expect(container.querySelector('.workspace-panes')).toHaveAttribute('data-layout','stack');
    expect(composer).toBeVisible();
  });
  it.each(['side-by-side','stack'] as const)('opens Compose full size with Settings in the background using %s',async layout=>{
    const {app,container}=mount();await app.login({username:'me@example.org',password:'p'});
    setAccountUiPreferences({workspaceLayout:layout});
    fireEvent.click(screen.getByRole('button',{name:'Settings'}));
    const settings=await screen.findByRole('tabpanel',{name:'Settings'});
    expect(container.querySelector('.workspace-panes')).toHaveAttribute('data-layout','tabs');
    fireEvent.click(screen.getByRole('button',{name:'Compose'}));
    expect(screen.getByRole('tabpanel',{name:'Compose'})).toBeVisible();
    expect(settings).not.toBeVisible();
    expect(screen.getByRole('tab',{name:'Settings'})).toBeVisible();
    expect(container.querySelector('.workspace-panes')).toHaveAttribute('data-pair','false');
    expect(accountUiPreferences().workspaceLayout).toBe(layout);
  });
  it('keeps Settings in its own tab when dragged over a split view',async()=>{
    const {app,container}=mount();await app.login({username:'me@example.org',password:'p'});
    setAccountUiPreferences({workspaceLayout:'side-by-side'});
    fireEvent.click(screen.getByRole('button',{name:'Settings'}));
    const tab=await screen.findByRole('tab',{name:'Settings'});
    const settings=screen.getByRole('tabpanel',{name:'Settings'});
    fireEvent.click(screen.getByRole('button',{name:'Compose'}));
    const data=new Map<string,string>();
    const dataTransfer={get types(){return [...data.keys()];},setData:(type:string,value:string)=>{data.set(type,value);},getData:(type:string)=>data.get(type)??''};
    fireEvent.dragStart(tab,{dataTransfer});
    fireEvent.drop(screen.getByRole('region',{name:'Second view'}),{dataTransfer});
    fireEvent.dragEnd(tab,{dataTransfer});
    expect(container.querySelector('.workspace-panes')).toHaveAttribute('data-pair','false');
    expect(settings).not.toBeVisible();
    expect(screen.getByRole('tabpanel',{name:'Compose'})).toBeVisible();
    fireEvent.click(tab);
    expect(settings).toBeVisible();
    expect(container.querySelector('.workspace-panes')).toHaveAttribute('data-layout','tabs');
  });
  it('restores a previously tiled Settings pane in its own tab',async()=>{
    const {app,container}=mount();
    const settingsId='settings:acct1';
    localStorage.setItem(WORKSPACE_STORAGE_KEY,JSON.stringify({
      version:2,accountId:'acct1',storageAuthority:'test-storage-authority-acct1',
      tabs:[{id:'mail',kind:'messages',pinned:true},{id:settingsId,kind:'settings',pinned:false,split:true}],
      activeId:settingsId,layout:'side-by-side',viewAssignments:[null,settingsId],
    }));
    await loadSettings({refresh:true,fetcher:async()=>Response.json({settings:{}})});
    await app.login({username:'me@example.org',password:'p'});
    const settings=await screen.findByRole('tabpanel',{name:'Settings'});
    fireEvent.click(within(container.querySelector<HTMLElement>('.workspace-bar')!).getByRole('button',{name:'View arrangement'}));
    fireEvent.click(await screen.findByRole('menuitemradio',{name:'Stacked'}));
    expect(container.querySelector('.workspace-panes')).toHaveAttribute('data-layout','tabs');
    fireEvent.click(within(document.getElementById('shell-nav')!).getByRole('button',{name:'Compose'}));
    expect(settings).not.toBeVisible();
    expect(container.querySelector('.workspace-panes')).toHaveAttribute('data-pair','false');
  });
  it('hides message-list and reading-pane controls in full message tabs',async()=>{
    const {app}=mount();await app.login({username:'me@example.org',password:'p'});
    const toggle=()=>screen.queryByRole('button',{name:'Show or hide message list'});
    expect(toggle()).not.toBeInTheDocument();
    fireEvent.dblClick(await screen.findByText('Subject a',{selector:'.list__subject'}));
    await waitFor(()=>expect(screen.getByRole('tab',{name:'Subject a'})).toHaveAttribute('aria-selected','true'));
    expect(toggle()).not.toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Reading pane'})).not.toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Order by'})).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab',{name:'Mail'}));
    expect(toggle()).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab',{name:'Subject a'}));
    expect(toggle()).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Compose'}));
    expect(toggle()).not.toBeInTheDocument();
  });
  it('keeps an explicit module deep link and its parameter over the saved active mail tab',async()=>{
    history.replaceState(null,'','#/contacts/person-7');
    const {app,realtime}=mount();
    localStorage.setItem(WORKSPACE_STORAGE_KEY,JSON.stringify({version:2,accountId:'acct1',storageAuthority:'test-storage-authority-acct1',tabs:[{id:'mail',kind:'messages',pinned:true},{id:'settings:acct1',kind:'settings',pinned:false}],activeId:'settings:acct1',layout:'tabs'}));
    await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{}}),{headers:{'Content-Type':'application/json'}})});
    await app.login({username:'me@example.org',password:'p'});
    await waitFor(()=>expect(screen.getByRole('tab',{name:'Contacts'})).toHaveAttribute('aria-selected','true'));
    expect(location.hash).toBe('#/contacts/person-7');
    // Route activation can precede completion of asynchronous saved-tab restore.
    await waitFor(()=>expect(realtime.subTabs.tabs().some(tab=>tab.id==='settings:acct1')).toBe(true));
  });
  it.each([true,false])('opens an initial module link with no saved tabs when resume is %s',async(resume)=>{
    history.replaceState(null,'','#/contacts/person-7');
    const {app}=mount();
    await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{'mail.resumeTabs':{value:resume,source:'global',locked:true}}}),{headers:{'Content-Type':'application/json'}})});
    await app.login({username:'me@example.org',password:'p'});
    await waitFor(()=>expect(screen.getByRole('tab',{name:'Contacts'})).toHaveAttribute('aria-selected','true'));
    expect(location.hash).toBe('#/contacts/person-7');
  });
  it.each([true,false])('keeps explicit Mail over a saved Contacts tab when resume is %s',async(resume)=>{
    const {app,realtime}=mount();
    localStorage.setItem(WORKSPACE_STORAGE_KEY,JSON.stringify({version:2,accountId:'acct1',storageAuthority:'test-storage-authority-acct1',tabs:[{id:'mail',kind:'messages',pinned:true},{id:'surface:acct1:contacts',kind:'module',reference:'contacts',pinned:false}],activeId:'surface:acct1:contacts',layout:'tabs'}));
    await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{'mail.resumeTabs':{value:resume,source:'global',locked:true}}}),{headers:{'Content-Type':'application/json'}})});
    await app.login({username:'me@example.org',password:'p'});
    await waitFor(()=>expect(realtime.subTabs.activeId()).toBe('mail'));
    await new Promise(resolve=>setTimeout(resolve,0));
    expect(realtime.subTabs.activeId()).toBe('mail');expect(location.hash).toBe('#/mail');
    expect(realtime.subTabs.tabs().some(tab=>tab.title==='Contacts')).toBe(resume);
  });
  it('restores the saved active Contacts tab when there is no explicit initial route',async()=>{
    history.replaceState(null,'',location.pathname);
    const {app,realtime}=mount();
    localStorage.setItem(WORKSPACE_STORAGE_KEY,JSON.stringify({version:2,accountId:'acct1',storageAuthority:'test-storage-authority-acct1',tabs:[{id:'mail',kind:'messages',pinned:true},{id:'surface:acct1:contacts',kind:'module',reference:'contacts',pinned:false}],activeId:'surface:acct1:contacts',layout:'tabs'}));
    await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{}}),{headers:{'Content-Type':'application/json'}})});
    await app.login({username:'me@example.org',password:'p'});
    await waitFor(()=>expect(realtime.subTabs.activeId()).toBe('surface:acct1:contacts'));
  });
  it.each([true,false])('preserves navigation before settings finish loading when resume is %s',async(resume)=>{
    history.replaceState(null,'','#/contacts/person-7');
    const {app,realtime,show}=setup();await app.login({username:'me@example.org',password:'p'});
    let resolve!:(response:Response)=>void;
    const loading=loadSettings({refresh:true,fetcher:()=>new Promise<Response>(done=>{resolve=done;})});
    show();
    fireEvent.click(screen.getByRole('button',{name:'Tasks'}));
    await waitFor(()=>expect(realtime.subTabs.activeId()).toBe('surface:acct1:tasks'));
    resolve(new Response(JSON.stringify({settings:{'mail.resumeTabs':{value:resume,source:'global',locked:true}}}),{headers:{'Content-Type':'application/json'}}));
    await loading;await new Promise(done=>setTimeout(done,0));
    expect(realtime.subTabs.activeId()).toBe('surface:acct1:tasks');expect(location.hash).toBe('#/tasks');
  });
  it('does not overwrite newer user intent when attachment restoration finishes late',async()=>{
    let finish!:(value:Awaited<ReturnType<typeof workspaceAttachments.resolveWorkspaceAttachment>>)=>void;
    const pending=new Promise<Awaited<ReturnType<typeof workspaceAttachments.resolveWorkspaceAttachment>>>(resolve=>{finish=resolve;});
    const resolve=vi.spyOn(workspaceAttachments,'resolveWorkspaceAttachment').mockReturnValue(pending);
    const {app,realtime}=mount();
    localStorage.setItem(WORKSPACE_STORAGE_KEY,JSON.stringify({version:2,accountId:'acct1',storageAuthority:'test-storage-authority-acct1',tabs:[{id:'mail',kind:'messages',pinned:true},{id:'attachment:acct1:file-a',kind:'attachment',reference:'file-a',messageId:'a',pinned:false}],activeId:'attachment:acct1:file-a',layout:'tabs'}));
    await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{}}),{headers:{'Content-Type':'application/json'}})});
    await app.login({username:'me@example.org',password:'p'});
    await waitFor(()=>expect(resolve).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByRole('button',{name:/^Compose$/}));const active=realtime.subTabs.activeId();
    finish({emailId:'a',blobId:'file-a',name:'late.txt',mime:'text/plain',size:4,subject:'old',from:'',receivedAt:'2026-01-01T00:00:00Z'});
    await waitFor(()=>expect(localStorage.getItem(WORKSPACE_STORAGE_KEY)).toContain(active!));
    expect(realtime.subTabs.activeId()).toBe(active);expect(realtime.subTabs.tabs().some(tab=>tab.kind==='attachment')).toBe(false);resolve.mockRestore();
  });
  it('restores only account-owned references and clears retained panes on authority suspension',async()=>{
    const {app,realtime,container}=mount();
    localStorage.setItem(WORKSPACE_STORAGE_KEY,JSON.stringify({version:2,accountId:'acct1',storageAuthority:'test-storage-authority-acct1',tabs:[{id:'mail',kind:'messages',pinned:true},{id:'surface:acct1:contacts',kind:'module',reference:'contacts',pinned:true}],activeId:'surface:acct1:contacts',layout:'tabs'}));
    await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{}}),{headers:{'Content-Type':'application/json'}})});
    await app.login({username:'me@example.org',password:'p'});
    await screen.findByRole('tab',{name:'Contacts'});
    expect(realtime.subTabs.tabs().find(tab=>tab.title==='Contacts')?.pinned).toBe(true);
    const stored=localStorage.getItem(WORKSPACE_STORAGE_KEY)!;expect(stored).not.toContain('Subject');
    suspendAccountPreferences();
    await waitFor(()=>expect(container.querySelector('[data-surface="contacts"]')).toBeNull());
    expect(realtime.subTabs.tabs().filter(tab=>tab.id!=='mail')).toHaveLength(0);
  });
  it('honors disabled resume policy and removes the saved workspace record',async()=>{
    const {app,realtime}=mount();await app.login({username:'me@example.org',password:'p'});
    localStorage.setItem(WORKSPACE_STORAGE_KEY,JSON.stringify({version:2,accountId:'acct1',storageAuthority:'test-storage-authority-acct1',tabs:[{id:'surface:acct1:contacts',kind:'module',reference:'contacts',pinned:false}],activeId:'surface:acct1:contacts',layout:'tabs'}));
    await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{'mail.resumeTabs':{value:false,source:'global',locked:true}}}),{headers:{'Content-Type':'application/json'}})});
    await waitFor(()=>expect(localStorage.getItem(WORKSPACE_STORAGE_KEY)).toBeNull());
    expect(realtime.subTabs.tabs().some(tab=>tab.title==='Contacts')).toBe(false);
  });
  it('retains module panes while routing and closes only the requested tab',async()=>{
    const {app,realtime,container}=mount();await app.login({username:'me@example.org',password:'p'});
    fireEvent.click(screen.getByRole('button',{name:'Contacts'}));
    await screen.findByRole('tab',{name:'Contacts'});
    const contacts=container.querySelector('[data-surface="contacts"]');expect(contacts).not.toBeNull();
    fireEvent.click(screen.getByRole('button',{name:'Tasks'}));
    await screen.findByRole('tab',{name:'Tasks'});
    expect(container.querySelector('[data-surface="contacts"]')).toBe(contacts);
    fireEvent.click(screen.getByRole('tab',{name:'Contacts'}));
    expect(screen.getByRole('tab',{name:'Contacts'})).toHaveAttribute('aria-selected','true');
    expect(screen.queryByRole('button',{name:'Close Tasks'})).toBeNull();
    fireEvent.contextMenu(screen.getByRole('tab',{name:'Tasks'}));
    fireEvent.click(await screen.findByRole('menuitem',{name:'Close'}));
    fireEvent.click(await screen.findByRole('menuitem',{name:'Close Tasks'}));
    await waitFor(()=>expect(realtime.subTabs.tabs().some(tab=>tab.title==='Tasks')).toBe(false));
    expect(container.querySelector('[data-surface="contacts"]')).toBe(contacts);
  });
  it.each([false,true])('opens the selected message export popup and retains its reader and URL when linked=%s',async linked=>{
    const {app,realtime}=mount();await app.login({username:'me@example.org',password:'p'});
    if(linked)vi.spyOn(app,'linkedMailboxId').mockReturnValue('verified-child');
    const save=vi.spyOn(folderExport,'saveBlob').mockImplementation(()=>{});
    const fetcher=vi.fn(async(input:RequestInfo|URL)=>{
      const path=new URL(input instanceof Request?input.url:String(input),location.href).pathname;
      return path==='/api/export/a'?new Response('RAW MESSAGE',{status:200}):new Response(JSON.stringify({}),{headers:{'content-type':'application/json'}});
    });vi.stubGlobal('fetch',fetcher);
    try{
      fireEvent.dblClick(await screen.findByText('Subject a',{selector:'.list__subject'}));
      await within(await screen.findByRole('tabpanel',{name:'Subject a'})).findByRole('heading',{name:'Subject a'});
      const href=location.href,active=realtime.subTabs.activeId();
      fireEvent.click(await screen.findByTestId('reader-export'));
      const dialog=await screen.findByRole('dialog',{name:'Export'});
      expect(within(dialog).getByTestId('export-scope-message')).toBeChecked();
      expect(within(dialog).getByRole('combobox',{name:'Format'})).toHaveValue('eml');
      expect(within(dialog).getByTestId('export-estimate')).toHaveTextContent('1 message, about');
      expect(screen.getByRole('tab',{name:'Subject a'})).toHaveAttribute('aria-selected','true');
      expect(screen.queryByRole('tab',{name:'Settings'})).toBeNull();
      expect(location.href).toBe(href);expect(realtime.subTabs.activeId()).toBe(active);
      fireEvent.click(within(dialog).getByTestId('export-start'));
      await waitFor(()=>expect(save).toHaveBeenCalledOnce());
      expect(fetcher.mock.calls.some(([input])=>String(input).includes('/api/export/a?format=eml'))).toBe(true);
      expect(save.mock.calls[0]?.[1]).toContain('Subject a');
      fireEvent.click(within(dialog).getByTestId('export-close'));
      await waitFor(()=>expect(screen.queryByRole('dialog',{name:'Export'})).toBeNull());
      expect(location.href).toBe(href);expect(realtime.subTabs.activeId()).toBe(active);
    }finally{vi.restoreAllMocks();}
  });
  it('shows the export policy refusal inside the popup without navigating',async()=>{
    const {app,realtime}=mount();await app.login({username:'me@example.org',password:'p'});
    try{
      await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{'export.message.download.enabled':{value:false,source:'global',locked:true}}}),{headers:{'content-type':'application/json'}})});
      fireEvent.dblClick(await screen.findByText('Subject a',{selector:'.list__subject'}));
      const href=location.href,active=realtime.subTabs.activeId();
      fireEvent.click(await screen.findByTestId('reader-export'));
      const dialog=await screen.findByRole('dialog',{name:'Export'});
      expect(within(dialog).getByTestId('export-refusal')).toHaveTextContent('Exporting is switched off by your administrator.');
      expect(within(dialog).getByTestId('export-start')).toBeDisabled();
      expect(screen.queryByRole('tab',{name:'Settings'})).toBeNull();
      expect(location.href).toBe(href);expect(realtime.subTabs.activeId()).toBe(active);
      fireEvent.click(within(dialog).getByTestId('export-close'));
      await waitFor(()=>expect(screen.queryByRole('dialog',{name:'Export'})).toBeNull());
    }finally{clearSettings();vi.restoreAllMocks();}
  });
  it('opens attachments in their own reusable tab without replacing the message reader',async()=>{
    onTestFinished(clearSettings);
    const policy={previewAllowed:true,downloadAllowed:true,maxBytes:1024,allowedExtensions:[],blockedExtensions:[],warnExtensions:[],allowedMimeTypes:[],blockedMimeTypes:[],warnMimeTypes:[]};
    vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL)=>new URL(input instanceof Request?input.url:String(input),location.href).pathname==='/api/attachments/policy'?new Response(JSON.stringify(policy),{status:200,headers:{'content-type':'application/json'}}):new Response(null,{status:404})));
    const {app,realtime,show}=setup(true);
    await app.login({username:'me@example.org',password:'p'});
    await loadSettings({refresh:true,fetcher:async()=>Response.json({settings:{
      'reader.attachmentsCollapsed':{value:false,source:'user',locked:false},
    }})});
    const {container}=show();
    fireEvent.dblClick(await screen.findByText('Subject a',{selector:'.list__subject'}));
    expect(await screen.findByTestId('reader-attachments-toggle')).toHaveAttribute('aria-expanded','true');
    // Allow the real asynchronous policy/import work to finish its Node event turn.
    await yieldToNode();
    // The pending policy strip is deliberately inert; wait for the real controls.
    await waitFor(()=>expect(document.querySelector('[data-policy="ready"]')).toBeInTheDocument());
    // Since 5be47a39e an attachment names itself with aria-label and data-tooltip, not title.
    const thumb=(root:ParentNode)=>waitFor(()=>{const node=root.querySelector<HTMLElement>('[role="option"][aria-label="report.txt"]');expect(node).not.toBeNull();return node!;});
    await thumb(document);
    fireEvent.click(container.querySelector('.sidebar__settings')!);
    await screen.findByRole('tab',{name:'Settings'});
    setAccountUiPreferences({workspaceLayout:'side-by-side'});
    fireEvent.click(screen.getByRole('tab',{name:'Subject a'}));
    expect(container.querySelector('.workspace-panes')).toHaveAttribute('data-layout','side-by-side');
    const reader=await screen.findByRole('tabpanel',{name:'Subject a'});
    fireEvent.click(await thumb(reader));
    expect(screen.getByRole('tab',{name:'report.txt'})).toHaveAttribute('aria-selected','true');
    expect(container.querySelector('.workspace-panes')).toHaveAttribute('data-layout','tabs');
    expect(container.querySelector('[data-tab-id^="settings:"]')).toHaveAttribute('hidden');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab',{name:'Subject a'}));
    fireEvent.click(await thumb(reader));
    expect(realtime.subTabs.tabs().filter(tab=>tab.kind==='attachment')).toHaveLength(1);
    expect(screen.getByRole('tab',{name:'Subject a'})).toBeInTheDocument();
  });
  it('opens independent message tabs and restores each reader without another load',async()=>{
    const {app,realtime,container}=mount();await app.login({username:'me@example.org',password:'p'});
    fireEvent.dblClick(await screen.findByText('Subject a',{selector:'.list__subject'}));
    await waitFor(()=>expect(app.openEmail()?.id).toBe('a'));
    fireEvent.dblClick(screen.getByText('Subject b',{selector:'.list__subject'}));
    await waitFor(()=>expect(app.openEmail()?.id).toBe('b'));
    expect(container.querySelectorAll('.workspace-pane .reader__subject')).toHaveLength(2);
    const first=realtime.subTabs.tabs().find(tab=>tab.title==='Subject a')!;
    fireEvent.click(document.getElementById(`subtab-tab-${first.id}`)!);
    expect(app.openEmail()?.id).toBe('a');
    expect(screen.getByRole('tab',{name:'Subject a'})).toHaveAttribute('aria-selected','true');
  });
  // t74: the reading pane on (default Right): a click shows the message in the
  // one reading pane and adds no tab; a double-click opens its tab, which takes
  // the pane's view (no second Email/get). Pane Off: a click opens the tab.
  it('reading pane on: clicks reuse the reading pane and add no tab; a double-click opens one tab without a second load',async()=>{
    const {app,realtime,show,client}=setup();const {container}=show();await app.login({username:'me@example.org',password:'p'});
    const gets=(id:string)=>vi.mocked(client.jmap).mock.calls.filter(([request])=>request.methodCalls.some(call=>{const ids=call[1]['ids'];return call[0]==='Email/get'&&Array.isArray(ids)&&ids.length===1&&ids[0]===id;})).length;
    const messageTabs=()=>realtime.subTabs.tabs().filter(tab=>tab.kind==='messages'&&tab.id!=='mail');
    const paneSubject=()=>screen.getByTestId('reading-pane').querySelector('.reader__subject')?.textContent;
    fireEvent.click(await screen.findByText('Subject a',{selector:'.list__subject'}),{detail:1});
    await waitFor(()=>expect(paneSubject()).toBe('Subject a'));
    expect(realtime.subTabs.activeId()).toBe('mail');expect(messageTabs()).toHaveLength(0);
    fireEvent.click(screen.getByText('Subject b',{selector:'.list__subject'}),{detail:1});
    await waitFor(()=>expect(paneSubject()).toBe('Subject b'));
    expect(messageTabs()).toHaveLength(0);expect(container.querySelectorAll('[data-testid="reading-pane"]')).toHaveLength(1);
    const loads=gets('b');expect(loads).toBeGreaterThan(0);
    const row=screen.getByText('Subject b',{selector:'.list__subject'});
    fireEvent.click(row,{detail:2});fireEvent.dblClick(row,{detail:2});
    await waitFor(()=>expect(realtime.subTabs.activeId()).toBe('message:acct1:b'));
    expect(messageTabs()).toHaveLength(1);expect(gets('b')).toBe(loads);
    expect(await within(screen.getByRole('tabpanel',{name:'Subject b'})).findByRole('heading',{name:'Subject b'})).toBeInTheDocument();
    // Since 0dfd1ae06 the header shows the list row while the body loads, so
    // the heading comes before the open message.
    await waitFor(()=>expect(app.openEmail()?.id).toBe('b'));
    // Again: the tab is reused, not duplicated.
    fireEvent.dblClick(screen.getByText('Subject b',{selector:'.list__subject'}));
    expect(messageTabs()).toHaveLength(1);
    // A message open in its tab: a single click from the Mail tab goes to that tab, with no second load.
    fireEvent.click(screen.getByRole('tab',{name:'Mail'}));
    fireEvent.click(screen.getByText('Subject b',{selector:'.list__subject'}),{detail:1});
    await waitFor(()=>expect(realtime.subTabs.activeId()).toBe('message:acct1:b'));
    expect(gets('b')).toBe(loads);expect(paneSubject()).toBeUndefined();
    // Return to Mail to open another message in the reading pane.
    fireEvent.click(screen.getByRole('tab',{name:'Mail'}));
    fireEvent.click(screen.getByText('Subject a',{selector:'.list__subject'}),{detail:1});
    await waitFor(()=>expect(realtime.subTabs.activeId()).toBe('mail'));
    await waitFor(()=>expect(paneSubject()).toBe('Subject a'));
    expect(messageTabs()).toHaveLength(1);
  });
  it('context menu opens a reusable message tab while retaining another message in the reading pane',async()=>{
    const {app,realtime,show,client}=setup();show();await app.login({username:'me@example.org',password:'p'});
    const row=(id:string)=>screen.getByText(`Subject ${id}`,{selector:'.list__subject'});
    // Check the requested action's name and visibility directly. A role scan
    // would compute every menu item's accessible name for each of three opens.
    const action=(name:string)=>{
      const item=screen.getByText(name,{selector:'button[role="menuitem"]'});
      expect(item).toBeVisible();
      expect(item).toHaveAccessibleName(name);
      return item;
    };
    const gets=(id:string)=>vi.mocked(client.jmap).mock.calls.filter(([request])=>request.methodCalls.some(call=>{const ids=call[1]['ids'];return call[0]==='Email/get'&&Array.isArray(ids)&&ids.length===1&&ids[0]===id;})).length;
    fireEvent.contextMenu(await screen.findByText('Subject a',{selector:'.list__subject'}));
    fireEvent.click(action('Open message'));
    const pane=screen.getByTestId('reading-pane');
    await waitFor(()=>expect(pane.querySelector('.reader__subject')?.textContent).toBe('Subject a'));
    const originalReader=pane.querySelector('.reader__subject');
    expect(realtime.subTabs.activeId()).toBe('mail');
    fireEvent.contextMenu(row('b'));
    fireEvent.click(action('Open in a new tab'));
    await waitFor(()=>expect(realtime.subTabs.activeId()).toBe('message:acct1:b'));
    await within(screen.getByRole('tabpanel',{name:'Subject b'})).findByRole('heading',{name:'Subject b'});
    const loads=gets('b');expect(loads).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('tab',{name:'Mail'}));
    expect(screen.getByTestId('reading-pane')).toBe(pane);
    expect(pane.querySelector('.reader__subject')).toBe(originalReader);
    expect(originalReader?.textContent).toBe('Subject a');
    fireEvent.contextMenu(row('b'));
    fireEvent.click(action('Open in a new tab'));
    await waitFor(()=>expect(realtime.subTabs.activeId()).toBe('message:acct1:b'));
    expect(realtime.subTabs.tabs().filter(tab=>tab.kind==='messages'&&tab.id!=='mail')).toHaveLength(1);
    expect(gets('b')).toBe(loads);
  });
  it('reading pane off: a click opens the message tab and a second click on it reuses that tab',async()=>{
    try{
      const {app,realtime}=mount();await app.login({username:'me@example.org',password:'p'});setAccountUiPreferences({readerCollapsed:true});setReadingPane('off');
      fireEvent.click(await screen.findByText('Subject a',{selector:'.list__subject'}),{detail:1});
      await waitFor(()=>expect(realtime.subTabs.activeId()).toBe('message:acct1:a'));
      expect(screen.getByTestId('reading-pane')).not.toBeVisible();
      expect(screen.getByRole('tabpanel',{name:'Subject a'})).toBeVisible();
      expect(await screen.findByRole('heading',{name:'Subject a'})).toBeVisible();
      expect(document.querySelector('.mail-pane')).not.toBeVisible();
      fireEvent.click(screen.getByRole('tab',{name:'Mail'}));
      fireEvent.click(screen.getByText('Subject a',{selector:'.list__subject'}),{detail:1});
      await waitFor(()=>expect(realtime.subTabs.activeId()).toBe('message:acct1:a'));
      expect(realtime.subTabs.tabs().filter(tab=>tab.kind==='messages'&&tab.id!=='mail')).toHaveLength(1);
    }finally{setReadingPane('right');}
  });
  it('recovers a saved hidden list from the Mail preview and preserves an intentional hide with a visible recovery control',async()=>{
    const {app,show}=setup();await app.login({username:'me@example.org',password:'p'});
    setReadingPane('right');setAccountUiPreferences({messageListCollapsed:true});
    const {container}=show();
    const list=container.querySelector('.mail-pane')!;
    fireEvent.click(await screen.findByText('Subject a',{selector:'.list__subject'}));
    await waitFor(()=>expect(screen.getByTestId('reading-pane').querySelector('.reader__subject')?.textContent).toBe('Subject a'));
    expect(list).not.toBeVisible();
    const toggle=screen.getByRole('button',{name:'Show or hide message list'});
    expect(toggle).toHaveAttribute('aria-pressed','false');
    fireEvent.click(toggle);
    expect(list).toBeVisible();expect(accountUiPreferences().messageListCollapsed).toBe(false);
    fireEvent.click(toggle);
    expect(list).not.toBeVisible();expect(toggle).toBeVisible();
    expect(accountUiPreferences().messageListCollapsed).toBe(true);
    fireEvent.click(screen.getByRole('button',{name:'Reading pane'}));
    fireEvent.click(screen.getByRole('menuitemradio',{name:'Right'}));
    expect(list).toBeVisible();expect(accountUiPreferences().messageListCollapsed).toBe(false);
    fireEvent.click(toggle);
    fireEvent.click(screen.getByRole('button',{name:'Reading pane'}));
    fireEvent.click(screen.getByRole('menuitemradio',{name:'Bottom'}));
    expect(list).toBeVisible();expect(accountUiPreferences().messageListCollapsed).toBe(false);
    fireEvent.dblClick(screen.getByText('Subject a',{selector:'.list__subject'}));
    await waitFor(()=>expect(screen.getByRole('tab',{name:'Subject a'})).toHaveAttribute('aria-selected','true'));
    expect(screen.queryByRole('button',{name:'Show or hide message list'})).not.toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Reading pane'})).not.toBeInTheDocument();
    setReadingPane('right');
  });
  it.each(['right','bottom'] as const)('fits saved %s pane sizes to the measured workspace and restores them when there is room',async mode=>{
    const {app,show}=setup();await app.login({username:'me@example.org',password:'p'});
    setReadingPane(mode);setAccountUiPreferences({messageListWidth:600,messageListHeight:500,messageListCollapsed:false});
    const {container}=show();
    const body=container.querySelector<HTMLElement>('.workspace-body')!;
    let width=390;let height=300;
    Object.defineProperties(body,{clientWidth:{get:()=>width},clientHeight:{get:()=>height}});
    fireEvent(window,new Event('resize'));
    const separator=screen.getByRole('separator',{name:'Resize message list'});
    const size=Number(separator.getAttribute('aria-valuenow'));
    expect(size).toBeGreaterThan(0);expect(size).toBeLessThan((mode==='bottom'?height:width)-6);
    expect(body.style.getPropertyValue('--list-size')).toBe(`${size}px`);
    expect(separator).toHaveAttribute('aria-orientation',mode==='bottom'?'horizontal':'vertical');
    expect(accountUiPreferences().messageListWidth).toBe(600);
    expect(accountUiPreferences().messageListHeight).toBe(500);
    width=1000;height=800;fireEvent(window,new Event('resize'));
    expect(separator).toHaveAttribute('aria-valuenow',mode==='bottom'?'500':'600');
    expect(body.style.getPropertyValue('--list-size')).toBe(mode==='bottom'?'500px':'600px');
    fireEvent.keyDown(separator,{key:'End'});
    expect(Number(separator.getAttribute('aria-valuenow'))).toBe((mode==='bottom'?height:width)-6-280);
    // Since 761a8ffdd a resize in a folder is saved to that folder's view, not the account default.
    expect(folderViewValue(mode==='bottom'?'listHeight':'listWidth')).toBe((mode==='bottom'?height:width)-6-280);
    setReadingPane('right');
  });
  it('shows bulk actions in the enabled reading pane and advances after a successful delete',async()=>{
    const {app}=mount();await app.login({username:'me@example.org',password:'p'});
    setReadingPane('right');
    fireEvent.click(await screen.findByText('Subject a',{selector:'.list__subject'}));
    await waitFor(()=>expect(app.openEmail()?.id).toBe('a'));
    app.setSelection(['a','b']);
    const summary=await screen.findByTestId('bulk-selection-summary');
    expect(within(summary).getByRole('button',{name:'Delete'})).toBeInTheDocument();
    // Since 0dfd1ae06 the summary uses the selection bar's actions: one read toggle, here Mark unread (both are read).
    expect(within(summary).getByRole('button',{name:'Mark unread'})).toBeInTheDocument();
    expect(within(summary).queryByRole('button',{name:'Mark read'})).toBeNull();
    fireEvent.click(within(summary).getByRole('button',{name:'Cancel'}));
    expect(app.selectedIds().size).toBe(0);
    await app.trashMessage('a');
    await waitFor(()=>expect(app.openEmail()?.id).toBe('b'));
  });
  it('keeps each composer mounted and opens sectioned Settings without a modal',async()=>{
    const {app,realtime}=mount();await app.login({username:'me@example.org',password:'p'});
    // Two composers and Settings stay mounted; a role or label query over them
    // took 2-3 s each on a loaded host (the composer keeps its popover dialogs in
    // the DOM). Find each pane by its tab id, check its accessible name directly,
    // and keep sidebar actions scoped to the navigation.
    const sidebar=within(document.getElementById('shell-nav')!);
    const panel=(id:string)=>document.querySelector<HTMLElement>(`[role="tabpanel"][data-tab-id="${CSS.escape(id)}"]`)!;
    fireEvent.click(sidebar.getByRole('button',{name:/^Compose$/}));
    const first=realtime.subTabs.activeId()!;expect(panel(first)).toHaveAttribute('aria-label','Compose');
    const alpha=within(await within(panel(first)).findByTestId('compose-header')).getByLabelText('Subject');fireEvent.input(alpha,{target:{value:'Draft alpha'}});
    fireEvent.click(sidebar.getByRole('button',{name:/^Compose$/}));
    const second=realtime.subTabs.activeId()!;expect(second).not.toBe(first);expect(panel(second)).toHaveAttribute('aria-label','Compose');
    const beta=await waitFor(()=>{const node=panel(second).querySelector<HTMLInputElement>('.compose__subject input');expect(node).not.toBeNull();return node!;});
    fireEvent.input(beta,{target:{value:'Draft beta'}});
    fireEvent.click(document.getElementById(`subtab-tab-${first}`)!);
    expect(panel(first)).toHaveAttribute('aria-label','Draft alpha');expect(panel(first)).toBeVisible();
    expect(panel(first).contains(alpha)).toBe(true);expect(alpha).toHaveValue('Draft alpha');expect(beta).toHaveValue('Draft beta');
    fireEvent.click(sidebar.getByRole('button',{name:/^Settings$/}));
    const settings=await within(panel(realtime.subTabs.activeId()!)).findByRole('region',{name:'Settings'});
    expect(within(settings).getByRole('navigation',{name:'Settings sections'})).toBeInTheDocument();
    expect(screen.queryByRole('dialog',{name:'Settings'})).not.toBeInTheDocument();
    fireEvent.click(document.getElementById(`subtab-tab-${first}`)!);
    // The same input element, still mounted, keeps the text.
    expect(panel(first)).toHaveAttribute('aria-label','Draft alpha');expect(panel(first)).toBeVisible();
    expect(alpha.isConnected).toBe(true);expect(panel(first).contains(alpha)).toBe(true);expect(alpha).toHaveValue('Draft alpha');
  });
  it.each(['default','ribbon'] as const)('closes the reading-pane message from the %s toolbar and leaves the list open',async layout=>{
    const {app,realtime,show}=setup();show();await app.login({username:'me@example.org',password:'p'});
    app.setLayout(layout);try{setReadingPane('right');
    fireEvent.click(await screen.findByText('Subject a',{selector:'.list__subject'}));
    const pane=screen.getByTestId('reading-pane');await within(pane).findByRole('heading',{name:'Subject a'});
    // The heading shows the list row while the body loads (0dfd1ae06); Close is offered once the message is open.
    fireEvent.click(await screen.findByTestId('workspace-close-message'));
    await waitFor(()=>expect(pane.querySelector('.reader__subject')).toBeNull());
    expect(realtime.subTabs.activeId()).toBe('mail');expect(screen.getByText('Subject a',{selector:'.list__subject'})).toBeVisible();expect(screen.queryByTestId('workspace-close-message')).toBeNull();}finally{app.setLayout('default');}
  });
  it('offers a closing submenu on visible split panes and leaves starred panes open',async()=>{
    const {app,realtime,show}=setup();show();await app.login({username:'me@example.org',password:'p'});
    fireEvent.click(screen.getByRole('button',{name:'Contacts'}));await screen.findByRole('tab',{name:'Contacts'});
    fireEvent.click(screen.getByRole('button',{name:'Tasks'}));await screen.findByRole('tab',{name:'Tasks'});
    setAccountUiPreferences({workspaceLayout:'side-by-side'});
    const contacts=screen.getByRole('tabpanel',{name:'Contacts'}),tasks=screen.getByRole('tabpanel',{name:'Tasks'});
    expect(contacts).toBeVisible();expect(tasks).toBeVisible();
    const contactsId=realtime.subTabs.tabs().find(tab=>tab.title==='Contacts')!.id;realtime.subTabs.togglePin(contactsId);
    fireEvent.contextMenu(tasks);fireEvent.click(screen.getByRole('menuitem',{name:'Close'}));
    expect(screen.getByRole('menuitem',{name:'Close other tabs'})).toHaveAttribute('aria-disabled','true');
    fireEvent.click(screen.getByRole('menuitem',{name:'Close all tabs'}));
    await waitFor(()=>expect(realtime.subTabs.tabs().map(tab=>tab.title)).toEqual(['Mail','Contacts']));
  });
  it('closes current, other and all workspace tabs by shortcut and preserves pinned tabs during bulk close',async()=>{
    const {app,realtime}=mount();
    await app.login({username:'me@example.org',password:'p'});
    const open=async(name:string)=>{
      fireEvent.click(screen.getByRole('button',{name}));
      return screen.findByRole('tab',{name});
    };
    const titles=()=>realtime.subTabs.tabs().map(tab=>tab.title);
    const shortcut=(tab:HTMLElement,key:string,repeat=false)=>fireEvent.keyDown(tab,{key,ctrlKey:true,shiftKey:true,repeat});
    await open('Contacts');
    realtime.subTabs.togglePin(realtime.subTabs.activeId()!);
    const tasks=await open('Tasks');
    shortcut(tasks,'F7',true);
    expect(titles()).toContain('Tasks');
    shortcut(tasks,'F7');
    await waitFor(()=>expect(titles()).toEqual(['Mail','Contacts']));
    await open('Notes');
    const current=await open('Tasks');
    shortcut(current,'F8');
    await waitFor(()=>expect(titles()).toEqual(['Mail','Contacts','Tasks']));
    shortcut(current,'F9');
    await waitFor(()=>expect(titles()).toEqual(['Mail','Contacts']));
  });
  it('a bulk close lists the composers that would lose their message in one dialog: keep, then discard (t50)',async()=>{
    // No storage authority: the composer cannot keep an account draft, so closing it loses the message.
    const {app,realtime,show,client}=setup();const unstored=async()=>({username:'me@example.org',accountId:'acct1'});
    client.login=vi.fn(unstored) as typeof client.login;client.me=vi.fn(unstored) as typeof client.me;show();
    await app.login({username:'me@example.org',password:'p'});
    const sidebar=within(document.getElementById('shell-nav')!);
    fireEvent.click(sidebar.getByRole('button',{name:'Contacts'}));await screen.findByRole('tab',{name:'Contacts'});
    fireEvent.click(sidebar.getByRole('button',{name:/^Compose$/}));
    const composePanel=screen.getByRole('tabpanel',{name:'Compose'});
    fireEvent.input(within(await within(composePanel).findByTestId('compose-header')).getByLabelText('Subject'),{target:{value:'Unstored draft'}});
    await loadVisualEditor(composePanel);
    const composer=realtime.subTabs.activeId()!;
    fireEvent.click(sidebar.getByRole('button',{name:'Tasks'}));await screen.findByRole('tab',{name:'Tasks'});
    fireEvent.contextMenu(screen.getByRole('tab',{name:'Mail'}));fireEvent.click(screen.getByRole('menuitem',{name:'Close'}));
    expect(screen.getByRole('menuitem',{name:'Close tabs to the left'})).toHaveAttribute('aria-disabled','true');
    fireEvent.click(screen.getByRole('menuitem',{name:'Close all tabs'}));
    const dialog=await screen.findByTestId('workspace-tabs-close-dirty');
    expect(within(dialog).getAllByRole('listitem').map(item=>item.textContent)).toEqual(['Unstored draft']);
    expect(screen.queryByTestId('compose-close-confirm')).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button',{name:'Keep them open'}));
    await waitFor(()=>expect(realtime.subTabs.tabs().map(tab=>tab.id)).toEqual(['mail',composer]));
    fireEvent.keyDown(screen.getByRole('tab',{name:'Unstored draft'}),{key:'F9',ctrlKey:true,shiftKey:true});
    fireEvent.click(within(await screen.findByTestId('workspace-tabs-close-dirty')).getByRole('button',{name:'Discard and close'}));
    await waitFor(()=>expect(realtime.subTabs.tabs().map(tab=>tab.id)).toEqual(['mail']));
    expect(screen.queryByTestId('compose-close-confirm')).not.toBeInTheDocument();
  });
  it('restores a message tab when the mailbox mounts signed in (a reload): Mail stays first and the reader loads',async()=>{
    const {app,realtime,show}=setup();
    localStorage.setItem(WORKSPACE_STORAGE_KEY,JSON.stringify({version:2,accountId:'acct1',storageAuthority:'test-storage-authority-acct1',tabs:[{id:'mail',kind:'messages',pinned:true},{id:'message:acct1:a',kind:'messages',reference:'a',pinned:false}],activeId:'message:acct1:a',layout:'tabs'}));
    await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{}}),{headers:{'Content-Type':'application/json'}})});
    await app.login({username:'me@example.org',password:'p'});
    const {container}=show();
    await waitFor(()=>expect(realtime.subTabs.tabs().some(tab=>tab.id==='message:acct1:a')).toBe(true));
    expect(realtime.subTabs.tabs()[0]?.id).toBe('mail');
    await waitFor(()=>expect(container.querySelector('.workspace-pane .reader__subject')?.textContent).toBe('Subject a'));
  });
  it('imports an EML as an editable draft in another composer tab',async()=>{
    const storageAuthority='test-storage-authority-acct1';
    const imported=draftEditorState({id:'ignored',accountId:'acct1',storageAuthority,to:'recipient@example.org',subject:'Imported subject',bodyText:'Message from the file',bodyHtml:'',bodyFormat:'plain',savedAt:1,attachments:[{blobId:'Uattachment',name:'notes.txt',contentType:'text/plain',size:5}]});
    const upload=vi.fn();
    vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
      const path=new URL(input instanceof Request?input.url:String(input),location.href).pathname;
      if(path==='/api/account/drafts/import'){
        upload(init?.method,new Headers(init?.headers).get('content-type'),init?.body);
        return Response.json({accountId:'acct1',storageAuthority,state:imported});
      }
      if(path==='/api/session')return Response.json({csrfToken:'test-token'});
      return Response.json({}, {status:404});
    }));
    const {app,realtime,show}=setup();
    await app.login({username:'me@example.org',password:'p'});
    show();
    fireEvent.click(await screen.findByRole('button',{name:'Compose'}));
    const original=realtime.subTabs.activeId();
    const composer=await screen.findByRole('tabpanel',{name:'Compose'});
    fireEvent.input(within(await within(composer).findByTestId('compose-header')).getByLabelText('Subject'),{target:{value:'My in-progress draft'}});
    const action=await within(composer).findByRole('button',{name:'Import .eml'});
    const picker=action.previousElementSibling as HTMLInputElement;
    const select=vi.spyOn(picker,'click');
    fireEvent.click(action);
    expect(select).toHaveBeenCalledOnce();
    const file=new File(['Subject: Imported subject\r\n\r\nMessage from the file'],'saved.eml',{type:'message/rfc822'});
    fireEvent.change(picker,{target:{files:[file]}});
    expect(await screen.findByDisplayValue('Imported subject')).toBeVisible();
    expect(await screen.findByText('notes.txt')).toBeVisible();
    expect(upload).toHaveBeenCalledExactlyOnceWith('POST','message/rfc822',file);
    expect(realtime.subTabs.activeId()).not.toBe(original);
    fireEvent.click(screen.getByRole('tab',{name:'My in-progress draft'}));
    expect(screen.getByDisplayValue('My in-progress draft')).toBeVisible();
  },15000);
  it('opens a draft attachment in a full workspace tab and keeps the composer',async()=>{
    const {realtime,container}=await openUnmanagedDraft('edit',true);
    const composerId=realtime.subTabs.activeId()!;
    const previousLayout=accountUiPreferences().workspaceLayout;
    setAccountUiPreferences({workspaceLayout:'side-by-side'});
    try{
      const preview=await screen.findByRole('button',{name:/Preview.*report\.txt.*in a new tab/});
      expect(preview.textContent).toBe('');
      fireEvent.click(preview);
      await waitFor(()=>expect(realtime.subTabs.activeId()).toBe('attachment:acct1:file-a'));
      expect(screen.getByRole('tabpanel',{name:'report.txt'})).toBeVisible();
      expect(container.querySelector('.workspace-panes')).toHaveAttribute('data-layout','tabs');
      expect(realtime.subTabs.tabs().some(tab=>tab.id===composerId)).toBe(true);
      expect(accountUiPreferences().workspaceLayout).toBe('side-by-side');
    }finally{setAccountUiPreferences({workspaceLayout:previousLayout??'tabs'});}
  },15000);
});
