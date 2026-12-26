import {composerHeader} from './compose/recipientTestUtils.ts';
import {chooseComposeFormat} from './compose/nativeHtmlTestHarness.ts';
import {afterEach,beforeAll,expect,it,vi} from 'vitest';
import {render,fireEvent,screen,waitFor,within} from '@solidjs/testing-library';
import {Compose} from './Compose.tsx';
import {ApiError,NetworkError} from '../api/errors.ts';
import {makeClient} from './appHarness.tsx';
import {createAppState} from '../state/store.ts';
import {AppContext} from '../state/context.ts';
import {clearSettings,loadSettings} from '../api/settings.ts';
import {toast} from './toast/toast.ts';
import {RealtimeContext} from '../realtime/context.ts';
import {createRealtimeController} from '../realtime/controller.ts';
import type {StateChange} from '../contracts/push.ts';
const json=(value:unknown)=>new Response(JSON.stringify(value),{headers:{'content-type':'application/json'}});
beforeAll(async()=>{await import('./compose/RichTextEditor.tsx');},60000);
afterEach(()=>{vi.unstubAllGlobals();clearSettings();toast.clear();});
it.each(['deleted','already-removed','conflict','retry','lost-confirmation','in-progress','uncertain-save'])('deletes the current account draft with its saved revision (%s)',async(scenario)=>{
 const closed=vi.fn();const removals:unknown[]=[];let releaseDelete:(()=>void)|undefined;
 let beforeClose:(()=>Promise<boolean>)|undefined;
 const writes:Record<string,unknown>[]=[];let state:Record<string,unknown>|undefined;
 const fetcher=vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
  const path=String(input);
  if(path.endsWith('/api/session'))return json({csrfToken:'csrf'});
  if(path.endsWith('/api/account/drafts'))return json({accountId:'acct1',storageAuthority:'test-storage-authority-acct1',supported:true,items:scenario==='in-progress'?[{id:'other-draft',revision:'other-revision',status:'saved',summary:{subject:'Other draft'}}]:[]});
  if(path.includes('/api/account/drafts/')&&init?.method==='DELETE'){
   removals.push(JSON.parse(String(init.body)));
   if(scenario==='conflict'||scenario==='already-removed')return Response.json({code:'draftConflict'},{status:409});
   if(scenario==='retry'&&removals.length===1)return Response.json({code:'draftDiscardPending'},{status:409});
   if(scenario==='lost-confirmation')throw new TypeError('Connection dropped');
   if(scenario==='in-progress')await new Promise<void>(resolve=>{releaseDelete=resolve;});
   return json({accountId:'acct1',storageAuthority:'test-storage-authority-acct1',deleted:true});
  }
  if(path.includes('/api/account/drafts/')&&init?.method==='GET'){
   if(scenario==='uncertain-save'&&path.endsWith('?reconcile=false'))return json({accountId:'acct1',storageAuthority:'test-storage-authority-acct1',id:path.split('/').at(-1)?.split('?')[0],revision:'revision-one',status:'uncertain',operationId:writes[1]?.operationId,summary:{}});
   if(scenario==='lost-confirmation'||scenario==='already-removed')return Response.json({code:'draftNotFound'},{status:404});
   const other=path.endsWith('/other-draft');
   if(!other)return Response.json({code:'draftStateUnavailable'},{status:503});
   return json({accountId:'acct1',storageAuthority:'test-storage-authority-acct1',id:'other-draft',revision:'other-revision',emailId:'upstream-message',savedAt:1,status:'saved',cleanupPending:false,summary:{subject:'Other draft'},state:{...state,subject:'Other draft'}});
  }
  if(path.includes('/api/account/drafts/')&&init?.method==='PUT'){
   const request=JSON.parse(String(init.body)) as {state:Record<string,unknown>};writes.push(request);state=request.state;
   if(scenario==='uncertain-save'&&writes.length===2)return Response.json({code:'draftSaveUncertain'},{status:409});
   return json({accountId:'acct1',storageAuthority:'test-storage-authority-acct1',id:path.split('/').at(-1),revision:'revision-one',emailId:'upstream-message',savedAt:1,status:'saved',cleanupPending:false,summary:{subject:state.subject},state});
  }
  return json({});
 });
 vi.stubGlobal('fetch',fetcher);
 const app=createAppState(makeClient());await app.login({username:'me@example.org',password:'p'});
 await loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.draftSaveMode':{value:'manual',source:'user',locked:false}}})});
 const success=vi.spyOn(toast,'success');const view=render(()=><AppContext.Provider value={app}><Compose embedded onClose={closed} registerBeforeClose={handler=>{beforeClose=handler;}}/></AppContext.Provider>);
 const actions=within(view.container.querySelector<HTMLElement>('.compose__header')!);
 const draftActions=within(screen.getByTestId('compose-group-drafts'));
 // Keep label resolution out of the editor ribbon and open draft drawer.
 fireEvent.input(await composerHeader().findByLabelText('To'),{target:{value:'unfinished'}});
 fireEvent.input(composerHeader().getByLabelText('Subject'),{target:{value:'Remote editable'}});
 await waitFor(()=>expect(actions.getByRole('button',{name:'Save to Drafts'})).toBeEnabled());
 fireEvent.click(actions.getByRole('button',{name:'Save to Drafts'}));
 await waitFor(()=>expect(screen.getByTestId('account-draft-status')).toHaveTextContent('Saved to account Drafts'));
 expect(writes).toHaveLength(1);expect(state?.to).toBe('unfinished');expect(state?.subject).toBe('Remote editable');expect(success).not.toHaveBeenCalled();
 const saveCall=fetcher.mock.calls.find(call=>String(call[0]).includes('/api/account/drafts/')&&call[1]?.method==='PUT');
 expect(new Headers(saveCall?.[1]?.headers).get('x-mailwoman-storage-authority')).toBe('test-storage-authority-acct1');success.mockRestore();
 if(scenario==='uncertain-save'){
  fireEvent.input(composerHeader().getByLabelText('Subject'),{target:{value:'More edits'}});
  fireEvent.click(actions.getByRole('button',{name:'Save to Drafts'}));
  await waitFor(()=>expect(screen.getByTestId('account-draft-status')).toHaveAttribute('data-severity','warning'));
  expect(writes).toHaveLength(2);
 }
 fireEvent.click(actions.getByRole('button',{name:'Discard'}));
 expect(removals).toHaveLength(0);expect(closed).not.toHaveBeenCalled();expect(actions.getByRole('button',{name:'Send'})).toBeDisabled();
 // A themed modal (t42): labelled alertdialog, the safe choice focused, Esc cancels.
 const dialog=await screen.findByRole('alertdialog',{name:'Discard this draft?'});
 expect(dialog).toHaveAttribute('aria-modal','true');expect(dialog).toHaveAccessibleDescription(scenario==='uncertain-save'?/More edits/:/Remote editable/);
 await waitFor(()=>expect(within(dialog).getByRole('button',{name:'Keep editing'})).toHaveFocus());
 fireEvent.keyDown(dialog,{key:'Escape'});expect(screen.queryByRole('alertdialog')).toBeNull();expect(closed).not.toHaveBeenCalled();
 fireEvent.click(actions.getByRole('button',{name:'Discard'}));
 fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Keep editing'}));expect(closed).not.toHaveBeenCalled();
 fireEvent.click(actions.getByRole('button',{name:'Discard'}));
 const progress=vi.spyOn(toast,'info');
 const dismiss=vi.spyOn(toast,'dismiss');
 fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Discard'}));
 if(scenario==='in-progress'){
  await waitFor(()=>expect(releaseDelete).toBeDefined());
  expect(progress).toHaveBeenCalledWith(expect.any(String),expect.objectContaining({busy:true,testId:'draft-discard-progress'}));
  await expect(beforeClose!()).resolves.toBe(false);
  fireEvent.click(draftActions.getByRole('button',{name:/^Drafts$/}));
  fireEvent.click(await within(screen.getByTestId('compose-drafts')).findByRole('button',{name:/^[^A-Za-z]*Other draft/}));
  expect(composerHeader().getByLabelText('Subject')).toHaveValue('Remote editable');
  expect(closed).not.toHaveBeenCalled();
  releaseDelete!();
 }
 if(scenario==='conflict'){
  const kept=within(screen.getByRole('alertdialog'));
  expect(await kept.findByRole('alert')).toHaveTextContent('Another device changed this draft');
  expect(removals).toEqual([{expectedRevision:'revision-one'}]);expect(closed).not.toHaveBeenCalled();
  expect(composerHeader().getByLabelText('Subject')).toHaveValue('Remote editable');
  fireEvent.click(kept.getByRole('button',{name:'Keep editing'}));
  expect(actions.getByRole('button',{name:'Send'})).toBeEnabled();
  progress.mockRestore();dismiss.mockRestore();return;
 }
 if(scenario==='retry'){
  const kept=within(screen.getByRole('alertdialog'));
  expect(await kept.findByRole('alert')).toHaveTextContent('Draft removal could not be confirmed');
  expect(closed).not.toHaveBeenCalled();
  fireEvent.click(kept.getByRole('button',{name:'Discard'}));
 }
 await waitFor(()=>expect(closed).toHaveBeenCalledTimes(1));
 expect(dismiss).toHaveBeenCalledWith(progress.mock.results[0]?.value);
 progress.mockRestore();dismiss.mockRestore();
 expect(removals).toEqual(Array.from({length:scenario==='retry'?2:1},()=>({expectedRevision:'revision-one',...(scenario==='uncertain-save'?{expectedOperationId:writes[1]?.operationId}:{})})));
 const removal=fetcher.mock.calls.find(call=>call[1]?.method==='DELETE');
 expect(new Headers(removal?.[1]?.headers).get('x-mailwoman-storage-authority')).toBe('test-storage-authority-acct1');
 const deletedId=String(removal?.[0]).split('/').at(-1);
 expect(listDrafts('acct1','test-storage-authority-acct1').some(draft=>draft.id===deletedId)).toBe(false);
 expect(fetcher.mock.calls.filter(call=>String(call[0])===String(removal?.[0])&&call[1]?.method==='GET')).toHaveLength(['retry','lost-confirmation','already-removed'].includes(scenario)?1:0);

});
import {clearDrafts,flushDrafts,listDrafts,saveDraft} from './compose/drafts-store.ts';
it('deletes the account copy of a recovery draft when the account list fails',async()=>{
 const authority={accountId:'acct1',storageAuthority:'test-storage-authority-acct1'};
 const removed=vi.fn();
 vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
  const path=String(input);
  if(path.endsWith('/api/session'))return json({csrfToken:'csrf'});
  if(path.endsWith('/api/account/drafts'))return Response.json({code:'draftStateUnavailable'},{status:503});
  if(path.endsWith('/api/account/drafts/recovered-draft')&&init?.method==='DELETE'){
   removed(JSON.parse(String(init.body)));
   return json({...authority,deleted:true});
  }
  return json({});
 }));
 const app=createAppState(makeClient());await app.login({username:'me@example.org',password:'p'});
 const subject='Account draft in browser recovery';
 saveDraft({...authority,id:'recovered-draft',serverRevision:'recovery-revision',subject,to:'',bodyText:'',bodyHtml:'',bodyFormat:'plain',savedAt:1});
 render(()=><AppContext.Provider value={app}><Compose embedded onClose={()=>{}}/></AppContext.Provider>);
 const actions=within(screen.getByTestId('compose-group-drafts'));
 fireEvent.click(await actions.findByRole('button',{name:'Drafts'}));
 const drawer=within(await screen.findByTestId('compose-drafts'));
 fireEvent.click(await drawer.findByRole('tab',{name:/Account drafts/i}));
 await drawer.findByText('Account drafts could not be loaded.');
 fireEvent.click(await drawer.findByRole('tab',{name:/Local drafts/}));
 fireEvent.click(await drawer.findByRole('button',{name:/More actions for .*Account draft in browser recovery/}));
 fireEvent.click(drawer.getByRole('menuitem',{name:'Discard'}));
 const confirm=within(await screen.findByTestId('drafts-popup-confirm'));
 expect(confirm.getByText(/removed from your account Drafts folder/)).toBeVisible();
 expect(removed).not.toHaveBeenCalled();
 fireEvent.click(confirm.getByRole('button',{name:'Discard'}));
 await waitFor(()=>expect(removed).toHaveBeenCalledExactlyOnceWith({expectedRevision:'recovery-revision'}));
 await waitFor(()=>expect(listDrafts(authority.accountId,authority.storageAuthority).some(row=>row.id==='recovered-draft')).toBe(false));
},15_000);
it('allows an explicit Save to Drafts for an empty composer while automatic saving skips it',async()=>{
 clearDrafts();await flushDrafts();
 const writes:unknown[]=[];
 const authority={accountId:'acct1',storageAuthority:'test-storage-authority-acct1'};
 vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
  const path=String(input);
  if(path.endsWith('/api/session'))return json({csrfToken:'csrf'});
  if(path.endsWith('/api/account/drafts'))return json({...authority,supported:true,items:[]});
  if(path.includes('/api/account/drafts/')&&init?.method==='PUT'){
   const {state}=JSON.parse(String(init.body));writes.push(state);
   return json({...authority,id:path.split('/').at(-1),revision:'explicit-save',emailId:'upstream-message',savedAt:1,status:'saved',cleanupPending:false,summary:{},state});
  }
  return json({});
 }));
 const app=createAppState(makeClient());await app.login({username:'me@example.org',password:'p'});
 await loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.draftSaveMode':{value:'manual',source:'user',locked:false}}})});
 render(()=><AppContext.Provider value={app}><Compose embedded onClose={()=>{}}/></AppContext.Provider>);
 const header=within(document.querySelector<HTMLElement>('.compose__header')!);
 const save=await header.findByRole('button',{name:'Save to Drafts'});
 expect(listDrafts(authority.accountId,authority.storageAuthority)).toEqual([]);
 fireEvent.click(save);
 await waitFor(()=>expect(writes).toEqual([expect.objectContaining({to:'',subject:'',bodyText:''})]));
});

it('captures each input character in browser recovery without waiting for the server debounce',async()=>{
 vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL)=>String(input).endsWith('/api/account/drafts')?json({accountId:'acct1',storageAuthority:'test-storage-authority-acct1',supported:true,items:[]}):json({})));
 const app=createAppState(makeClient());await app.login({username:'me@example.org',password:'p'});
 await loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.draftSaveMode':{value:'manual',source:'user',locked:false}}})});
 render(()=><AppContext.Provider value={app}><Compose embedded onClose={()=>{}}/></AppContext.Provider>);
 await chooseComposeFormat('plain');
 const body=screen.getByLabelText('Body');
 for(const value of ['one','one🙂','one🙂  \nnext']){fireEvent.input(body,{target:{value}});expect(listDrafts('acct1','test-storage-authority-acct1')[0]?.bodyText).toBe(value);}
 const subject=await screen.findByLabelText('Subject');
 for(const value of ['a','ab','ab🙂','ab🙂  ']){
  fireEvent.input(subject,{target:{value}});
  expect(listDrafts('acct1','test-storage-authority-acct1')[0]?.subject).toBe(value);
 }
 fireEvent.input(subject,{target:{value:''}});expect(listDrafts('acct1','test-storage-authority-acct1')[0]?.subject).toBe('');
});

it.each(['accepted','uncertain','offline-before-send'])('keeps autosave paused through send preparation and reports the final outcome (%s)',async(outcome)=>{
 clearDrafts();await flushDrafts();
 const {reportOffline}=await import('../offline/runtime.ts');
 const closed=vi.fn();const writes:Record<string,unknown>[]=[];let finishSave:(()=>void)|undefined,finishSend:(()=>void)|undefined;
 vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
  const path=String(input);
  if(path.endsWith('/api/account/drafts'))return json({accountId:'acct1',storageAuthority:'test-storage-authority-acct1',supported:true,items:[]});
  if(path.includes('/api/account/drafts/')&&init?.method==='PUT'){
   const request=JSON.parse(String(init.body));writes.push(request);
   if(writes.length===1)await new Promise<void>(resolve=>{finishSave=resolve;});
   return json({accountId:'acct1',storageAuthority:'test-storage-authority-acct1',id:path.split('/').at(-1),revision:`r${writes.length}`,emailId:'stored-draft',savedAt:1,status:'saved',cleanupPending:false,summary:{},state:request.state});
  }
  return json({});
 }));
 const app=createAppState(makeClient());await app.login({username:'me@example.org',password:'p'});
 await loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.draftSaveMode':{value:'realtime',source:'user',locked:false},'mail.draftDebounceMs':{value:500,source:'user',locked:false}}})});
 const send=vi.spyOn(app,'sendMessage').mockImplementation(async()=>await new Promise<void>((resolve,reject)=>{finishSend=()=>{
  if(outcome==='uncertain')reject(new ApiError(503,'Acknowledgement lost',{code:'outcomeUnknown'}));
  else if(outcome==='offline-before-send')reject(new NetworkError('Offline before submission','offline'));
  else resolve();
 };}));
 const view=render(()=><AppContext.Provider value={app}><Compose embedded onClose={closed}/></AppContext.Provider>);
 try{
  await chooseComposeFormat('plain');fireEvent.input(await screen.findByLabelText('To'),{target:{value:'you@example.org'}});
  fireEvent.input(screen.getByLabelText('Subject'),{target:{value:'First version'}});fireEvent.input(screen.getByLabelText('Body'),{target:{value:'A message to send'}});
  await waitFor(()=>expect(finishSave).toBeDefined());
  fireEvent.input(screen.getByLabelText('Subject'),{target:{value:'Final version'}});
  fireEvent.click(within(view.container.querySelector<HTMLElement>('.compose__header')!).getByRole('button',{name:'Send'}));
  expect(send).not.toHaveBeenCalled();finishSave!();
  await waitFor(()=>expect(send).toHaveBeenCalledOnce());expect(send).toHaveBeenCalledWith(expect.objectContaining({subject:'Final version',accountDraft:expect.objectContaining({revision:'r1'})}));
  reportOffline(true);reportOffline(false);await new Promise(resolve=>setTimeout(resolve,750));
  expect(writes).toHaveLength(1);
  expect(screen.queryByText(/A message may or may not have been delivered/)).not.toBeInTheDocument();
  finishSend!();
  if(outcome==='uncertain'){
   await waitFor(()=>expect(listDrafts('acct1','test-storage-authority-acct1').some(draft=>draft.sendOutcomeUnknown===true)).toBe(true));
   fireEvent.input(screen.getByLabelText('Subject'),{target:{value:'Keep my changed text locally'}});
   await new Promise(resolve=>setTimeout(resolve,750));expect(writes).toHaveLength(1);
   fireEvent.click(within(view.container.querySelector<HTMLElement>('.compose__header')!).getByRole('button',{name:'Send'}));
   const dialog=await screen.findByRole('alertdialog',{name:'Delivery status unknown'});
   expect(within(dialog).getByText(/Check Sent/)).toBeVisible();fireEvent.click(within(dialog).getByRole('button',{name:'Cancel'}));
   expect(send).toHaveBeenCalledOnce();expect(closed).not.toHaveBeenCalled();
  }else if(outcome==='offline-before-send'){
   await waitFor(()=>expect(within(view.container.querySelector<HTMLElement>('.compose__header')!).getByRole('button',{name:'Send'})).toBeEnabled());
   expect(listDrafts('acct1','test-storage-authority-acct1').some(draft=>draft.sendOutcomeUnknown===true)).toBe(false);
   expect(closed).not.toHaveBeenCalled();
  }else await waitFor(()=>expect(closed).toHaveBeenCalledOnce());
 }finally{finishSave?.();finishSend?.();reportOffline(false);view.unmount();}
},20000);

// t129: what Send presents to the server after a save or a discard did not succeed.
// `respond` answers the nth request of a method with a revision (a saved document) or a response.
async function t129Composer(respond:(method:string,count:number)=>string|Response){
 clearDrafts();await flushDrafts();
 const counts:Record<string,number>={};let state:unknown;
 vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
  const path=String(input);
  if(path.endsWith('/api/session'))return json({csrfToken:'csrf'});
  if(path.endsWith('/api/account/drafts'))return json({accountId:'acct1',storageAuthority:'test-storage-authority-acct1',supported:true,items:[]});
  if(path.includes('/api/account/drafts/')){
   const method=init?.method??'GET';const count=counts[method]=(counts[method]??0)+1;
   if(method==='PUT')state=(JSON.parse(String(init!.body)) as {state:unknown}).state;
   const answer=respond(method,count);
   return typeof answer==='string'?json({accountId:'acct1',storageAuthority:'test-storage-authority-acct1',id:path.split('/').at(-1),revision:answer,emailId:'stored-draft',savedAt:1,status:'saved',cleanupPending:false,summary:{},state}):answer;
  }
  return json({});
 }));
 const app=createAppState(makeClient());await app.login({username:'me@example.org',password:'p'});
 await loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.draftSaveMode':{value:'manual',source:'user',locked:false}}})});
 const send=vi.spyOn(app,'sendMessage').mockImplementation(async()=>undefined as never);
 const closed=vi.fn();
 const view=render(()=><AppContext.Provider value={app}><Compose embedded onClose={closed}/></AppContext.Provider>);
 await chooseComposeFormat('plain');
 fireEvent.input(await screen.findByLabelText('To'),{target:{value:'you@example.org'}});
 fireEvent.input(screen.getByLabelText('Subject'),{target:{value:'First version'}});
 fireEvent.input(screen.getByLabelText('Body'),{target:{value:'A message to send'}});
 const header=within(view.container.querySelector<HTMLElement>('.compose__header')!);
 const saveNow=async()=>{await waitFor(()=>expect(header.getByRole('button',{name:'Save to Drafts'})).toBeEnabled());fireEvent.click(header.getByRole('button',{name:'Save to Drafts'}));};
 await saveNow();
 await waitFor(()=>expect(screen.getByTestId('account-draft-status')).toHaveTextContent('Saved to account Drafts'));
 return {send,closed,header,saveNow,counts,view};
}
const refusedSave=()=>Response.json({code:'draftPreparationRefused'},{status:422});

it.each(['clean','dirty','removed','unconfirmed'])('syncs backing draft changes without losing local edits (%s)',async scenario=>{
 clearDrafts();await flushDrafts();
 const listeners=new Set<(change:StateChange)=>void>();
 const realtime={...createRealtimeController(),onStateChange:(callback:(change:StateChange)=>void)=>{
  listeners.add(callback);return()=>listeners.delete(callback);
 }};
 const accountId='acct1',storageAuthority='test-storage-authority-acct1';
 let remote:Record<string,unknown>|undefined;
 let writes=0,loads=0;
 vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
  const path=String(input);
  if(path.endsWith('/api/session'))return json({csrfToken:'csrf'});
  if(path.endsWith('/api/account/drafts'))return json({accountId,storageAuthority,supported:true,items:remote?[remote]:[]});
  if(path.includes('/api/account/drafts/')){
   if(init?.method==='PUT'){
    writes++;
    const request=JSON.parse(String(init.body)) as {state:Record<string,unknown>;operationId:string};
    remote={accountId,storageAuthority,id:path.split('/').at(-1),revision:'r1',emailId:'old',savedAt:1,status:'saved',cleanupPending:false,summary:{},state:request.state,operationId:request.operationId};
    if(scenario==='unconfirmed')return Response.json({code:'draftSaveUncertain'},{status:409});
   }else if(init?.method==='GET')loads++;
   return json(remote);
  }
  return json({});
 }));
 const app=createAppState(makeClient());await app.login({username:'me@example.org',password:'p'});
 await loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.draftSaveMode':{value:'manual',source:'user',locked:false}}})});
 const view=render(()=><AppContext.Provider value={app}><RealtimeContext.Provider value={realtime}><Compose embedded onClose={()=>undefined}/></RealtimeContext.Provider></AppContext.Provider>);
 const now=Date.now.bind(Date);
 let restoreClock:(()=>void)|undefined;
 try{
  await chooseComposeFormat('plain');
  fireEvent.input(screen.getByLabelText('Subject'),{target:{value:'Original'}});
  fireEvent.input(screen.getByLabelText('Body'),{target:{value:'First body'}});
  const header=within(view.container.querySelector<HTMLElement>('.compose__header')!);
  const saveButton=await header.findByRole('button',{name:'Save to Drafts'});
  await waitFor(()=>expect(saveButton).toBeEnabled());
  fireEvent.click(saveButton);
  await waitFor(()=>expect(screen.getByTestId('account-draft-status')).toHaveTextContent('Saved to account Drafts'));
  if(scenario==='unconfirmed'){
   expect(loads).toBe(1);
   expect(writes).toBe(1);
   expect(screen.getByLabelText('Body')).toHaveValue('First body');
   return;
  }
  await waitFor(()=>expect(listeners.size).toBe(1));
  if(scenario!=='clean')fireEvent.input(screen.getByLabelText('Body'),{target:{value:'Local edits'}});
  remote=scenario==='removed'?{...remote!,backingDraftPresent:false}:{...remote!,revision:'r2',emailId:'new',state:{...remote!.state as object,subject:'Other device',bodyText:'Updated body',bodyHtml:'<p>Updated body</p>'}};
  const clock=vi.spyOn(Date,'now').mockImplementation(()=>now()+31_000);
  restoreClock=()=>clock.mockRestore();
  for(const listener of listeners)listener({'@type':'StateChange',changed:{[accountId]:{Email:'second'}}});
  if(scenario==='removed'){
   await waitFor(()=>expect(screen.getByTestId('account-draft-status')).toHaveTextContent('This draft was removed from account Drafts'),{timeout:4000});
   expect(screen.getByLabelText('Body')).toHaveValue('Local edits');
   expect(loads).toBe(0);
  }else if(scenario==='dirty'){
   await waitFor(()=>expect(screen.getByTestId('account-draft-status')).toHaveTextContent('Another device changed this draft'));
   expect(screen.getByLabelText('Subject')).toHaveValue('Original');
   expect(screen.getByLabelText('Body')).toHaveValue('Local edits');
   expect(loads).toBe(1);
  }else{
   await waitFor(()=>expect(screen.getByLabelText('Subject')).toHaveValue('Other device'));
   expect(screen.getByLabelText('Body')).toHaveValue('Updated body');
   expect(loads).toBe(1);
  }
  expect(writes).toBe(1);
 }finally{restoreClock?.();view.unmount();}
},20000);

it('sends with the saved revision after a refused save',async()=>{
 const {send,closed,header,saveNow,counts,view}=await t129Composer((method,count)=>method==='PUT'&&count>1?refusedSave():'r1');
 try{
  fireEvent.input(screen.getByLabelText('Subject'),{target:{value:'Second version'}});await saveNow();
  await waitFor(()=>expect(screen.getByTestId('account-draft-status')).toHaveAttribute('data-severity','danger'));
  fireEvent.click(header.getByRole('button',{name:'Send'}));
  await waitFor(()=>expect(send).toHaveBeenCalledOnce());
  // The text on screen is sent, with the reference to the copy the server still holds.
  expect(send).toHaveBeenCalledWith(expect.objectContaining({subject:'Second version',accountDraft:expect.objectContaining({revision:'r1'})}));
  await waitFor(()=>expect(closed).toHaveBeenCalledOnce());expect(counts.PUT).toBe(2);
 }finally{view.unmount();}
},20000);

it('sends local text after a conflict without authorizing removal of the other device’s revision',async()=>{
 const {send,header,saveNow,counts,view}=await t129Composer((method,count)=>{
  if(method==='GET')return 'r2';
  if(method==='PUT'&&count===2)return Response.json({code:'draftConflict'},{status:409});
  return method==='PUT'&&count>2?refusedSave():'r1';
 });
 try{
  fireEvent.input(screen.getByLabelText('Subject'),{target:{value:'Second version'}});await saveNow();
  await waitFor(()=>expect(screen.getByTestId('account-draft-status')).toHaveAttribute('data-severity','warning'));
  expect(counts.PUT).toBe(2);
  expect(counts.GET).toBeUndefined();
  fireEvent.click(header.getByRole('button',{name:'Send'}));
  await waitFor(()=>expect(send).toHaveBeenCalledOnce());
  expect(send).toHaveBeenCalledWith(expect.objectContaining({subject:'Second version',accountDraft:expect.objectContaining({revision:'r1'})}));
 }finally{view.unmount();}
},20000);

// t130, user decision "drafts state and sending are different": a failed
// discard no longer blocks Send. The text on screen is sent once, naming the
// saved revision, and the server completes the discard after the send.
it('sends once after a failed discard',async()=>{
 const {send,closed,header,counts,view}=await t129Composer(method=>method==='DELETE'?Response.json({code:'draftDiscardPending'},{status:409}):'r1');
 try{
  fireEvent.click(header.getByRole('button',{name:'Discard'}));
  fireEvent.click(within(await screen.findByRole('alertdialog',{name:'Discard this draft?'})).getByRole('button',{name:'Discard'}));
  const kept=within(screen.getByRole('alertdialog'));
  expect(await kept.findByRole('alert')).toHaveTextContent('Draft removal could not be confirmed');
  fireEvent.click(kept.getByRole('button',{name:'Keep editing'}));
  await waitFor(()=>expect(screen.queryByRole('alertdialog')).toBeNull());
  expect(counts.DELETE).toBe(1);expect(screen.getByLabelText('Body')).toHaveValue('A message to send');
  fireEvent.click(header.getByRole('button',{name:'Send'}));
  await waitFor(()=>expect(send).toHaveBeenCalledOnce());
  expect(send).toHaveBeenCalledWith(expect.objectContaining({subject:'First version',accountDraft:expect.objectContaining({revision:'r1'})}));
  await waitFor(()=>expect(closed).toHaveBeenCalledOnce());
  expect(send).toHaveBeenCalledOnce();expect(counts.DELETE).toBe(1);
 }finally{view.unmount();}
},20000);
