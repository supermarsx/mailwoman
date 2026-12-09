import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor,within} from '@solidjs/testing-library';
import {MessageList} from './MessageList.tsx';
import {makeClient,mkEmail} from './appHarness.tsx';
import {createAppState} from '../state/store.ts';
import {AppContext} from '../state/context.ts';
import {suspendAccountPreferences} from '../api/accountPreferenceLifecycle.ts';
import {createSignal} from 'solid-js';
import {loadPrefs,savePrefs} from '../screens/Settings/prefs.ts';
import * as transport from '../api/transport.ts';
const interactionPolicy=vi.hoisted(()=>({modifiers:true,drag:true}));
vi.mock('./mailInteractions.ts',()=>({modifierSelectionEnabled:()=>interactionPolicy.modifiers,dragToFolderEnabled:()=>interactionPolicy.drag}));
afterEach(()=>{cleanup();localStorage.clear();interactionPolicy.modifiers=true;interactionPolicy.drag=true;vi.restoreAllMocks();});
it('opens snooze and labels in separate second-level menus',async()=>{
 const app=createAppState(makeClient({emails:[mkEmail('nested',{subject:'Nested actions'})]}));
 app.tags=()=>[{id:'work',name:'Work',color:'#112233',icon:'tag'},{id:'follow-up',name:'Follow up',color:'#6b4c91',icon:'flag'}];
 render(()=><AppContext.Provider value={app}><MessageList/></AppContext.Provider>);
 await app.login({username:'me@example.org',password:'p'});await waitFor(()=>expect(app.messages()).toHaveLength(1));
 const snooze=vi.spyOn(app,'snoozeMessage').mockResolvedValue(),tag=vi.spyOn(app,'applyTag').mockResolvedValue();
 const row=screen.getByText('Nested actions').closest('button')!;
 fireEvent.contextMenu(row);const parent=screen.getByRole('menuitem',{name:'Snooze'});expect(parent).toHaveAttribute('aria-haspopup','menu');
 expect(document.querySelector('[data-action-id^="snooze:"]')).toBeNull();fireEvent.click(parent);
 // Since 2a80a8943 the first entry is "Custom…" (a picker); choose the first preset time.
 fireEvent.click(document.querySelector<HTMLButtonElement>('[data-action-id^="snooze:"]:not([data-action-id="snooze:custom"])')!);expect(snooze).toHaveBeenCalledWith('nested',expect.any(String));
 fireEvent.contextMenu(row);fireEvent.click(screen.getByRole('menuitem',{name:'Label'}));
 const work=screen.getByRole('menuitemcheckbox',{name:'Work'});
 const followUp=screen.getByRole('menuitemcheckbox',{name:'Follow up'});
 expect(work.querySelector('span[style]')).toHaveStyle({backgroundColor:'rgb(17, 34, 51)'});
 expect(followUp.querySelector('span[style]')).toHaveStyle({backgroundColor:'rgb(107, 76, 145)'});
 fireEvent.click(work);expect(tag).toHaveBeenCalledWith('nested','work');
});
it('shows the finished mark alongside the paperclip and reopens the follow-up from the row menu',async()=>{
 const completed='mw-followup-completed';
 const client=makeClient({emails:[mkEmail('done',{subject:'Finished message',hasAttachment:true,keywords:{[completed]:true}})]});
 const jmap=client.jmap;
 client.jmap=async request=>{
  const response=await jmap(request);
  const update=request.methodCalls.find(([method])=>method==='Email/set');
  if(update)response.methodResponses.unshift(['Email/set',{accountId:'acct1',updated:{done:null}},update[2]]);
  return response;
 };
 const app=createAppState(client);
 render(()=><AppContext.Provider value={app}><MessageList/></AppContext.Provider>);
 await app.login({username:'me@example.org',password:'p'});
 const badge=await screen.findByRole('img',{name:'Follow-up finished'});
 const row=badge.closest('button')!;
 expect(badge.parentElement?.querySelector('[aria-label="Has attachment"]')).not.toBeNull();
 fireEvent.contextMenu(row);
 fireEvent.click(screen.getByRole('menuitem',{name:'Mark as not finished'}));
 await waitFor(()=>expect(app.messages()[0]?.keywords?.['$flagged']).toBe(true));
 expect(app.messages()[0]?.keywords?.[completed]).toBeUndefined();
 expect(screen.queryByTestId('msg-finished-mark')).toBeNull();
 fireEvent.contextMenu(row);
 expect(screen.getByRole('menuitem',{name:'Mark as finished'})).toBeVisible();
});
it('right-click targets its message without changing selection, and account suspension dismisses',async()=>{
 const app=createAppState(makeClient({emails:[mkEmail('a',{subject:'Context A'}),mkEmail('b',{subject:'Context B'})]}));
 render(()=><AppContext.Provider value={app}><MessageList/></AppContext.Provider>);await app.login({username:'me@example.org',password:'p'});await waitFor(()=>expect(app.messages()).toHaveLength(2));
 app.setSelection(['a']);const open=vi.spyOn(app,'openMessage'),read=vi.spyOn(app,'markRead').mockResolvedValue();const row=screen.getByText('Context B').closest('button')!;fireEvent.contextMenu(row);expect(row).toHaveAttribute('data-context-open','true');expect(screen.getByText('Context A').closest('button')).toHaveClass('list__row--selected');expect(open).not.toHaveBeenCalled();expect([...app.selectedIds()]).toEqual(['a']);fireEvent.click(screen.getByRole('menuitem',{name:'Mark as'}));fireEvent.click(screen.getByRole('menuitem',{name:'Mark unread'}));expect(read).toHaveBeenCalledWith('b',false);expect(row).not.toHaveAttribute('data-context-open');expect([...app.selectedIds()]).toEqual(['a']);
 fireEvent.keyDown(row,{key:'ContextMenu'});expect(screen.getByRole('menu')).toBeInTheDocument();await app.refreshCurrentMailbox();expect(screen.getByRole('menu')).toBeInTheDocument();suspendAccountPreferences();expect(screen.queryByRole('menu')).toBeNull();fireEvent.contextMenu(row);expect(screen.queryByRole('menu')).toBeNull();
});
it('uses one list skeleton for initial loading without a duplicate status overlay',()=>{
 const app=createAppState(makeClient()),[loading,setLoading]=createSignal(true);app.listLoading=loading;
 render(()=><AppContext.Provider value={app}><MessageList/></AppContext.Provider>);
 expect(screen.getByTestId('async-pending').querySelector('[data-skeleton="messages"]')).not.toBeNull();expect(document.querySelector('.list__loading')).toBeNull();expect(document.querySelector('.list__empty')).toBeNull();
 setLoading(false);expect(screen.queryByTestId('async-pending')).toBeNull();expect(document.querySelector('.list__empty')).not.toBeNull();
});

it('Delete uses the focused row or selection, honors disabled shortcuts, and ignores repeats',async()=>{
 const app=createAppState(makeClient({emails:[mkEmail('a',{subject:'Delete A'}),mkEmail('b',{subject:'Delete B'})]}));
 render(()=><AppContext.Provider value={app}><MessageList/></AppContext.Provider>);
 await app.login({username:'me@example.org',password:'p'});
 await waitFor(()=>expect(app.messages()).toHaveLength(2));
 await app.openMessage('a');
 const trash=vi.spyOn(app,'trashMessage').mockResolvedValue();
 const row=screen.getByText('Delete B').closest('button')!;
 row.focus();fireEvent.keyDown(row,{key:'Delete'});
 expect(trash).toHaveBeenLastCalledWith(['b']);
 app.setSelection(['a']);fireEvent.keyDown(row,{key:'Delete'});
 expect(trash).toHaveBeenLastCalledWith(['a']);expect(trash).toHaveBeenCalledTimes(2);
 fireEvent.keyDown(row,{key:'Delete',repeat:true});expect(trash).toHaveBeenCalledTimes(2);
 savePrefs({...loadPrefs(),keyboardPreset:'off'});fireEvent.keyDown(row,{key:'Delete'});
 expect(trash).toHaveBeenCalledTimes(2);
});

it('supports discontiguous modifier clicks, contiguous ranges and Shift arrows without opening messages',async()=>{
 const app=createAppState(makeClient({emails:[mkEmail('a',{subject:'Select A'}),mkEmail('b',{subject:'Select B'}),mkEmail('c',{subject:'Select C'})]}));
 render(()=><AppContext.Provider value={app}><MessageList/></AppContext.Provider>);await app.login({username:'me@example.org',password:'p'});
 await waitFor(()=>expect(app.messages()).toHaveLength(3));const open=vi.spyOn(app,'openMessage');
 const row=(name:string)=>screen.getByText(name).closest('button')!;
 fireEvent.click(row('Select A'),{ctrlKey:true});fireEvent.click(row('Select C'),{ctrlKey:true});expect([...app.selectedIds()]).toEqual(['a','c']);
 fireEvent.click(row('Select A'),{shiftKey:true});expect(new Set(app.selectedIds())).toEqual(new Set(['a','b','c']));
 app.clearSelection();fireEvent.click(row('Select A'),{ctrlKey:true});row('Select A').focus();fireEvent.keyDown(row('Select A'),{key:'ArrowDown',shiftKey:true});
 expect(new Set(app.selectedIds())).toEqual(new Set(['a','b']));expect(open).not.toHaveBeenCalled();
});
it('effective policy disables modifier selection and dragging while ordinary opening remains available',async()=>{
 interactionPolicy.modifiers=false;interactionPolicy.drag=false;
 const app=createAppState(makeClient({emails:[mkEmail('a',{subject:'Policy A'})]}));
 render(()=><AppContext.Provider value={app}><MessageList/></AppContext.Provider>);await app.login({username:'me@example.org',password:'p'});
 await waitFor(()=>expect(app.messages()).toHaveLength(1));const open=vi.spyOn(app,'openMessage').mockResolvedValue();const row=screen.getByText('Policy A').closest('button')!;
 expect(row).toHaveAttribute('draggable','false');fireEvent.click(row,{ctrlKey:true});expect(open).toHaveBeenCalledWith('a');expect(app.selectedIds().size).toBe(0);
});
it('context searches use the indicated sender or subject as typed field values',async()=>{
 const app=createAppState(makeClient({emails:[mkEmail('a',{subject:'Quoted " OR from:other',from:[{email:'sender@example.org',name:'Name'}]})]}));
 render(()=><AppContext.Provider value={app}><MessageList/></AppContext.Provider>);await app.login({username:'me@example.org',password:'p'});
 await waitFor(()=>expect(app.messages()).toHaveLength(1));const search=vi.spyOn(app,'searchMessageField').mockResolvedValue();vi.spyOn(app,'supportsFromDomainSearch').mockReturnValue(true);const row=screen.getByText('Quoted " OR from:other').closest('button')!;
 fireEvent.contextMenu(row);fireEvent.click(screen.getByRole('menuitem',{name:'Search related messages'}));fireEvent.click(screen.getByRole('menuitem',{name:'Search this sender'}));expect(search).toHaveBeenLastCalledWith('from','sender@example.org');
 fireEvent.contextMenu(row);fireEvent.click(screen.getByRole('menuitem',{name:'Search related messages'}));fireEvent.click(screen.getByRole('menuitem',{name:'Search messages from this domain'}));expect(search).toHaveBeenLastCalledWith('from-domain','example.org');
 fireEvent.contextMenu(row);fireEvent.click(screen.getByRole('menuitem',{name:'Search related messages'}));fireEvent.click(screen.getByRole('menuitem',{name:'Search the same subject'}));expect(search).toHaveBeenLastCalledWith('subject','Quoted " OR from:other');
});
it.each(['folder','search'] as const)('opens a conversation from the %s result context menu',async surface=>{
 const threadId=`conversation-${surface}`;
 const current=mkEmail('context-current',{threadId,subject:'Conversation message'});
 const earlier=mkEmail('context-earlier',{threadId,subject:'Earlier conversation',mailboxIds:{archive:true}});
 const client=makeClient();
 const fallback=client.jmap;
 const jmap=vi.fn<typeof client.jmap>(async (request,options)=>{
  const [method,,tag]=request.methodCalls[0]!;
  if(method==='Thread/get')return {sessionState:'s',methodResponses:[[method,{accountId:'acct1',list:[{id:threadId,emailIds:[earlier.id,current.id]}]},tag]]};
  if(tag==='members')return {sessionState:'s',methodResponses:[[method,{accountId:'acct1',list:[current,earlier]},tag]]};
  return fallback(request,options);
 });
 client.jmap=jmap;
 vi.spyOn(transport,'createConfiguredClient').mockReturnValue(client);
 const app=createAppState(makeClient({emails:[current]}));
 render(()=><AppContext.Provider value={app}><MessageList/></AppContext.Provider>);
 await app.login({username:'me@example.org',password:'p'});
 if(surface==='search'){
  await app.searchMessageField('subject',current.subject!);
  expect(app.searchActive()).toBe(true);
 }
 const row=(await screen.findByText('Conversation message')).closest('button')!;
 fireEvent.contextMenu(row);
 const view=await screen.findByRole('menuitem',{name:'View conversation'});
 if(surface==='search'){
  fireEvent.click(screen.getByRole('menuitem',{name:'Search related messages'}));
  const submenu=screen.getAllByRole('menu').at(-1)!;
  fireEvent.click(within(submenu).getByRole('menuitem',{name:'View conversation'}));
 }else fireEvent.click(view);
 const dialog=await screen.findByRole('dialog',{name:'View conversation'});
 const table=await within(dialog).findByRole('table');
 expect(within(table).getByRole('button',{name:current.subject!})).toHaveAttribute('aria-current','true');
 expect(within(table).getByText('Archive')).toBeVisible();
 const open=vi.spyOn(app,'openMessage').mockResolvedValue();
 fireEvent.click(within(table).getByRole('button',{name:earlier.subject!}));
 expect(open).toHaveBeenCalledWith(earlier.id);
 const conversationCalls=jmap.mock.calls.flatMap(([request])=>request.methodCalls.filter(([, ,tag])=>tag==='thread'||tag==='members'));
 expect(conversationCalls.map(([method])=>method)).toEqual(['Thread/get','Email/get']);
});
it.each([undefined,'single-context-thread'])('offers no conversation in either menu for %s',async threadId=>{
 const client=makeClient();
 const fallback=client.jmap;
 const thread=vi.fn(async ():ReturnType<typeof fallback>=>({sessionState:'s',methodResponses:[['Thread/get',{
  accountId:'acct1',list:[{id:threadId,emailIds:['single']}],
 },'thread']]}));
 client.jmap=(request,options)=>request.methodCalls[0]?.[0]==='Thread/get'?thread():fallback(request,options);
 vi.spyOn(transport,'createConfiguredClient').mockReturnValue(client);
 const app=createAppState(makeClient({emails:[mkEmail('single',{subject:'Single message',...(threadId?{threadId}:{})})]}));
 render(()=><AppContext.Provider value={app}><MessageList/></AppContext.Provider>);
 await app.login({username:'me@example.org',password:'p'});
 fireEvent.contextMenu((await screen.findByText('Single message')).closest('button')!);
 await waitFor(()=>expect(thread).toHaveBeenCalledTimes(threadId?1:0));
 expect(screen.queryByRole('menuitem',{name:'View conversation'})).toBeNull();
 fireEvent.click(screen.getByRole('menuitem',{name:'Search related messages'}));
 expect(screen.queryByRole('menuitem',{name:'View conversation'})).toBeNull();
});
it('an action chosen from a row menu that re-renders the row gives focus back to that row\'s More actions',async()=>{
 const app=createAppState(makeClient({emails:[mkEmail('a',{subject:'Focus A'}),mkEmail('b',{subject:'Focus B'})]}));
 render(()=><AppContext.Provider value={app}><MessageList/></AppContext.Provider>);await app.login({username:'me@example.org',password:'p'});
 await waitFor(()=>expect(app.messages()).toHaveLength(2));
 const more=()=>screen.getByText('Focus B').closest('.list__slot')!.querySelector<HTMLElement>('.msg-more__toggle')!;const before=more();
 before.focus();fireEvent.click(before);fireEvent.click(screen.getByRole('menuitem',{name:'Flag for follow-up'}));
 // Since e4b573678 "Flag for follow-up" opens its choices; pick the first preset time.
 fireEvent.click(document.querySelector<HTMLButtonElement>('[data-action-id^="followup:"]:not([data-action-id="followup:custom"])')!);
 await waitFor(()=>expect(app.messages().find(m=>m.id==='b')?.followUpAt).toBeTruthy());
 expect(screen.queryByRole('menu')).toBeNull();await Promise.resolve();
 // The follow-up patch changes the row's message; rows are keyed by message id (t44),
 // so the same row and opener stay in the document and keep focus.
 expect(before.isConnected).toBe(true);await waitFor(()=>expect(more()).toHaveFocus());expect(more()).toBe(before);
});
