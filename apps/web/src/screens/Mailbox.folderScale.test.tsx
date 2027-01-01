// t120: the folder tree at 500 and 2,000 folders. Work is counted, not timed (jsdom timing says nothing about a
// browser): scans over folder-sized arrays, DOM queries, and the rows a change touches. The oracles are wrappers
// around Array.prototype / Element.prototype and a MutationObserver; none of them reads the code under test.
//
// Measured with this file, before the id indexes (b88a5f4c9) -> after t120-e3/e3r (3c1cbf9c2, 5d0ef4d92, and the
// memoised folder layout + children-by-parent tree rows in components/folderLayout.ts and folderTree.ts):
//                                   500 folders              2,000 folders
//   selection change   scans        49,631 -> 9              232,171 -> 5        (2,000 before: measured without a focused row)
//                      DOM queries  1,181 -> 2               not finished in 15 min -> 2
//                      rows touched 393 (all) -> 2           1,893 (all) -> 2
//   equal list         scans        22,035 -> 1              103,532 -> 1
//                      mutations    520 -> 0                 2,506 -> 0
//   one changed count  scans        22,036 -> 19             103,533 -> 17
//                      rows touched 393 (all) -> 1           1,893 (all) -> 1
//                      rows re-created                       0 (asserted)
// Intermediate step (after 3c1cbf9c2, before the folderLayout/folderTree change): one changed count 1,977 / 9,475 scans,
// from `lockReason` (twice per row, each rebuilding the merged order) and `treeRows` (one list filter per folder).
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {createSignal} from 'solid-js';
import {cleanup,fireEvent,render,screen,waitFor} from '@solidjs/testing-library';
import {AppContext} from '../state/context.ts';
import {createAppState} from '../state/store.ts';
import {makeClient,mkEmail,MAILBOXES} from '../components/appHarness.tsx';
import {MailboxScreen} from './Mailbox.tsx';
import {RealtimeContext} from '../realtime/context.ts';
import {createRealtimeController} from '../realtime/controller.ts';
import {clearSettings,loadSettings} from '../api/settings.ts';
import {activateAccountPreferences,preferenceAccount,suspendAccountPreferences} from '../api/accountPreferenceLifecycle.ts';
import {accountUiPreferenceStatus,accountUiPreferencesShown,setAccountUiPreferences,startAccountUiPreferences} from '../api/accountPreferences.ts';
import {displayKeptPreferences} from '../state/sidebarSnapshot.ts';
import {WORKSPACE_STORAGE_KEY} from '../realtime/workspaceStorage.ts';
import type {JmapRequest,Mailbox} from '../api/jmap-types.ts';
import type {AppState} from '../state/store.ts';
import * as warm from '../boot/warm/registry.ts';

// Counts the display-name formatting and the count-badge tooltips the screen computes, as a measure of how many rows
// re-compute their tree attributes and their counts. The functions themselves are unchanged (the originals are called).
const presentation=vi.hoisted(()=>({calls:0,badgeTips:0}));
vi.mock('../i18n/presentation.ts',async importOriginal=>{
 const actual=await importOriginal<typeof import('../i18n/presentation.ts')>();
 return {...actual,displayText:(text:string|null|undefined):string=>{presentation.calls++;return actual.displayText(text);}};
});
vi.mock('../i18n',async importOriginal=>{
 const actual=await importOriginal<typeof import('../i18n')>();
 return {...actual,t:(...args:Parameters<typeof actual.t>)=>{
  if(/^mail-badge-(unread|drafts|total|both)$/.test(args[0]))presentation.badgeTips++;
  return actual.t(...args);
 }};
});

/** `count` folders: the three system folders, then user folders nested four levels (1 + 3 + 9 + 27 per root). */
function tree(count:number):Mailbox[] {
 const boxes:Mailbox[]=MAILBOXES.map(box=>({...box}));let serial=0;
 const add=(parentId:string|null,depth:number):void=>{
  if(boxes.length>=count)return;
  const id=`f${serial++}`;
  boxes.push({id,name:`Folder ${id}`,parentId,role:null,sortOrder:10+serial,totalEmails:serial%7,unreadEmails:serial%5===0?3:0});
  if(depth<3)for(let child=0;child<3;child++)add(id,depth+1);
 };
 while(boxes.length<count)add(null,0);
 return boxes;
}
const PINNED=['f0','f1','f2','f5','f40','f41','f42','f80','f81','f82'];
const COLLAPSED=['f120','f160','f200'];
const settle=(ms=0):Promise<void>=>new Promise(resolve=>setTimeout(resolve,ms));
const region=():HTMLElement=>document.querySelector<HTMLElement>('aside.sidebar [data-folder-region]')!;
const rowOf=(id:string):HTMLElement=>region().querySelector<HTMLElement>(`[role="treeitem"][data-treeitem-key="${id}"]`)!;
const buttonOf=(id:string):HTMLElement=>region().querySelector<HTMLElement>(`[data-folder-id="${id}"]`)!;

beforeEach(async()=>{suspendAccountPreferences();clearSettings();localStorage.removeItem(WORKSPACE_STORAGE_KEY);history.replaceState(null,'','#/mail');await settle();});
afterEach(()=>{cleanup();clearSettings();});

/** Mounts the screen over a server whose every Mailbox/get answer is a fresh copy of `server` (as a network answer is). */
async function mount(server:Mailbox[],wrap:(app:AppState)=>AppState=app=>app){
 const client=makeClient({emails:[mkEmail('a')],mailboxes:server});const original=client.jmap;
 client.jmap=(async(request:JmapRequest)=>{
  const response=await original(request);
  for(const call of response.methodResponses)if(call[0]==='Mailbox/get')(call[1] as {list:Mailbox[]}).list=server.map(box=>({...box}));
  return response;
 }) as typeof client.jmap;
 const app=wrap(createAppState(client));const realtime=createRealtimeController();
 await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{}}),{headers:{'content-type':'application/json'}})});
 await app.login({username:'me@example.org',password:'p'});
 render(()=><AppContext.Provider value={app}><RealtimeContext.Provider value={realtime}><MailboxScreen/></RealtimeContext.Provider></AppContext.Provider>);
 await screen.findByText('Subject a',{selector:'.list__subject'},{timeout:300_000});
 const known=new Set(server.map(box=>box.id)),pinned=PINNED.filter(id=>known.has(id));
 setAccountUiPreferences({folderPinned:pinned,folderCollapsed:COLLAPSED.filter(id=>known.has(id))});
 await waitFor(()=>expect(region().querySelectorAll('[data-pinned-folder-id]').length).toBe(pinned.length),{timeout:300_000});
 await settle(50);
 return app;
}

interface Work {scans:number;queries:number}
/** Counts scans (find, findIndex, some, includes, indexOf, filter) over arrays of at least `floor` items and DOM queries while `run` is in progress. */
async function counted(floor:number,run:()=>Promise<void>):Promise<Work> {
 const work:Work={scans:0,queries:0};
 const names=['find','findIndex','some','includes','indexOf','filter'] as const;
 const proto=Array.prototype as unknown as Record<string,(...args:unknown[])=>unknown>;
 const kept=names.map(name=>proto[name]!);
 names.forEach((name,index)=>{const original=kept[index]!;proto[name]=function(this:unknown[],...args:unknown[]){if(this.length>=floor)work.scans++;return original.apply(this,args);};});
 const query=Element.prototype.querySelectorAll;
 Element.prototype.querySelectorAll=function(this:Element,selector:string){work.queries++;return query.call(this,selector);} as typeof query;
 try{await run();}
 finally{names.forEach((name,index)=>{proto[name]=kept[index]!;});Element.prototype.querySelectorAll=query;}
 return work;
}
/** The tree rows (by key) and the count badges that any mutation touched while `run` was in progress. */
async function touched(run:()=>Promise<void>):Promise<{rows:Set<string>;badges:number;records:number}> {
 const records:MutationRecord[]=[];
 const observer=new MutationObserver(list=>{records.push(...list);});
 observer.observe(region(),{subtree:true,childList:true,attributes:true,characterData:true});
 try{await run();records.push(...observer.takeRecords());}finally{observer.disconnect();}
 const rows=new Set<string>(),badges=new Set<Element>();
 for(const record of records){
  const element=record.target instanceof Element?record.target:record.target.parentElement;
  const row=element?.closest<HTMLElement>('[role="treeitem"]');if(row)rows.add(row.dataset['treeitemKey']??row.dataset['treeitemId']??'?');
  const badge=element?.closest('.sidebar__badge');if(badge)badges.add(badge);
  for(const node of record.addedNodes)if(node instanceof Element&&node.matches('.sidebar__badge'))badges.add(node);
 }
 return {rows,badges:badges.size,records:records.length};
}

// Bounds, set from the measured values above; they only go down. None of them grows with the folder count: a
// per-row scan adds 383 (500) or 1,893 (2,000) and does not fit any of them.
// A selection change scans a constant number of folder-sized arrays and makes a constant number of DOM queries.
const SELECTION_SCANS=12,SELECTION_QUERIES=4;
// An equal list scans nothing per folder; a changed count scans a constant number of folder-sized arrays.
const EQUAL_LIST_SCANS=4,CHANGED_LIST_SCANS=24;
// Reads of the open folder's id by the screen during one selection change: a constant, not one or more per row.
const SELECTION_READS=20;
// Display-name formatting during a selection change with the tab stop moving (see the tab stop test).
const DISPLAY_TEXT_CALLS=24;
// Count-badge tooltips computed for one changed count.
const BADGE_TIPS=4;

describe.each([500,2000])('folder tree at %i folders',count=>{
 it('a selection change, a one-count change and an equal list each touch a bounded number of rows',async()=>{
  // Reads of the open folder's id made from the screen's own file (the slice reads its own signal, and the message
  // list and other components their own way): a row that reads it itself adds one or more per row.
  let selectionReads=0;
  const fromScreen=():boolean=>(new Error().stack??'').split(String.fromCharCode(10))[3]?.includes('Mailbox.tsx')===true;
  const server=tree(count);const app=await mount(server,inner=>({...inner,selectedMailboxId:()=>{if(fromScreen())selectionReads++;return inner.selectedMailboxId();}}));
  const total=region().querySelectorAll('[data-folder-id]').length;
  // Every folder is in the tree except what the three collapsed folders hide.
  expect(total).toBeGreaterThan(count-200);

  // The three changes run first and are checked together, so one run reports every count.
  // 1. Selection change.
  // A row has focus, as it does after a click: the roving tab stop then follows that row.
  const target='f300';expect(buttonOf(target)).not.toBeNull();
  rowOf('archive').focus();await settle(20);
  let selection!:Awaited<ReturnType<typeof touched>>;
  selectionReads=0;
  const work=await counted(Math.floor(count/4),async()=>{
   selection=await touched(async()=>{
    await app.selectMailbox(target);
    await waitFor(()=>expect(buttonOf(target).classList.contains('sidebar__box--active')).toBe(true),{timeout:120_000});
    await settle(20);
   });
  });
  const reads=selectionReads;
  const selected=[rowOf(target).getAttribute('aria-selected'),rowOf('inbox').getAttribute('aria-selected'),region().querySelectorAll('.sidebar__box--active').length];
  // 2. An equal list (fresh objects, same content).
  let equal!:Awaited<ReturnType<typeof touched>>;
  presentation.badgeTips=0;
  const equalWork=await counted(Math.floor(count/4),async()=>{equal=await touched(async()=>{await app.refreshFolders();await settle(20);});});
  const equalTips=presentation.badgeTips;
  // 3. One changed unread count. Every row element is the same node afterwards (no row is re-created).
  const nodes=():Map<string,Element>=>new Map([...region().querySelectorAll<HTMLElement>('[role="treeitem"]')].map(row=>[row.dataset['treeitemKey']??'?',row] as const));
  const nodesBefore=nodes();
  const changed='f304',at=server.findIndex(box=>box.id===changed);
  expect(server[at]!.unreadEmails).toBe(3);
  server[at]={...server[at]!,unreadEmails:4};
  let delta!:Awaited<ReturnType<typeof touched>>;
  presentation.badgeTips=0;
  const deltaWork=await counted(Math.floor(count/4),async()=>{
   delta=await touched(async()=>{
    await app.refreshFolders();
    await waitFor(()=>expect(buttonOf(changed).querySelector('.sidebar__badge')?.textContent).toContain('4'),{timeout:120_000});
    await settle(20);
   });
  });
  const deltaTips=presentation.badgeTips,nodesAfter=nodes();
  const recreated=[...nodesBefore].filter(([key,row])=>nodesAfter.get(key)!==row).map(([key])=>key);
  console.info(`[folderScale ${count}] selection: scans=${work.scans} queries=${work.queries} reads=${reads} rows=${selection.rows.size} records=${selection.records}`
   +` | equal list: scans=${equalWork.scans} records=${equal.records} rows=${equal.rows.size}`
   +` | one count: scans=${deltaWork.scans} records=${delta.records} rows=${delta.rows.size} badges=${delta.badges}`
   +` | badge tooltips: equal=${equalTips} one count=${deltaTips} | re-created rows=${recreated.length}`);

  expect(selected).toEqual(['true','false',1]);
  expect([...selection.rows].sort()).toEqual(['inbox',target].sort());
  expect(work.scans).toBeLessThanOrEqual(SELECTION_SCANS);
  expect(work.queries).toBeLessThanOrEqual(SELECTION_QUERIES);
  expect(reads).toBeLessThanOrEqual(SELECTION_READS);
  expect(equal.records).toBe(0);
  expect(equalWork.scans).toBeLessThanOrEqual(EQUAL_LIST_SCANS);
  expect([...delta.rows]).toEqual([changed]);
  expect(delta.badges).toBe(1);
  expect(deltaWork.scans).toBeLessThanOrEqual(CHANGED_LIST_SCANS);
  expect(nodesAfter.size).toBe(nodesBefore.size);
  expect(recreated).toEqual([]);
  // Count tooltips computed: none for an equal list, a constant for one changed count (not one per row).
  expect(equalTips).toBe(0);
  expect(deltaTips).toBeLessThanOrEqual(BADGE_TIPS);
 },900_000);
});

it('shares each count description with its badge and indexes a large starred list once',async()=>{
 const server=tree(240);
 const app=await mount(server);
 const changed='f34',at=server.findIndex(box=>box.id===changed);
 const starred=server.filter(box=>!box.role).map(box=>box.id);
 const work=await counted(160,async()=>{
  setAccountUiPreferences({folderStarred:starred,folderProps:{[changed]:{counters:'total',compactBadge:false}}});
  await settle(30);
 });
 const button=buttonOf(changed);
 const badge=button.querySelector('.sidebar__badge')!;
 expect(button.querySelector('.sidebar__box-star')).not.toBeNull();
 presentation.badgeTips=0;
 server[at]={...server[at]!,unreadEmails:1,totalEmails:12};
 await app.refreshFolders();
 await settle(20);
 console.info(`[folderScale starred] preference scans=${work.scans} changed count formats=${presentation.badgeTips}`);
 expect(badge.textContent).toBe('12');
 expect(button.getAttribute('aria-description')).toContain(badge.getAttribute('aria-label'));
 expect(presentation.badgeTips).toBe(1);
 expect(work.scans).toBeLessThanOrEqual(32);
},120_000);

describe('the tree tab stop on a selection change',()=>{
 it('moves with the open folder while no row has had focus, and re-computes a bounded number of rows',async()=>{
  const app=await mount(tree(500));
  expect(rowOf('inbox').getAttribute('tabindex')).toBe('0');
  presentation.calls=0;
  await app.selectMailbox('f300');
  await waitFor(()=>expect(buttonOf('f300').classList.contains('sidebar__box--active')).toBe(true),{timeout:120_000});
  await settle(20);
  const calls=presentation.calls;console.info(`[folderScale tab stop] displayText calls=${calls}`);
  expect(rowOf('f300').getAttribute('tabindex')).toBe('0');expect(rowOf('inbox').getAttribute('tabindex')).toBe('-1');
  expect(region().querySelectorAll('[role="treeitem"][tabindex="0"]').length).toBe(1);
  // Two rows (the folder left and the folder opened) and the rest of the screen: a constant, not one per row (383).
  expect(calls).toBeLessThanOrEqual(DISPLAY_TEXT_CALLS);
 },300_000);
});

describe('folder rows across a list replacement',()=>{
 it('keeps the focused row, its element and the scroll position when the list is replaced by an equal one and by one with a changed count',async()=>{
  const server=tree(60);const app=await mount(server);
  const scroller=document.querySelector<HTMLElement>('aside.sidebar .sidebar__scroll')!;
  const row=rowOf('f20'),button=buttonOf('f20');
  row.focus();expect(document.activeElement).toBe(row);
  scroller.scrollTop=140;
  await app.refreshFolders();await settle(20);
  expect(rowOf('f20')).toBe(row);expect(buttonOf('f20')).toBe(button);
  expect(document.activeElement).toBe(row);expect(scroller.scrollTop).toBe(140);
  const at=server.findIndex(box=>box.id==='f20');server[at]={...server[at]!,unreadEmails:9};
  await app.refreshFolders();
  await waitFor(()=>expect(buttonOf('f20').querySelector('.sidebar__badge')?.textContent).toContain('9'));
  expect(rowOf('f20')).toBe(row);expect(buttonOf('f20')).toBe(button);
  expect(document.activeElement).toBe(row);expect(scroller.scrollTop).toBe(140);
  expect(row.getAttribute('tabindex')).toBe('0');
 },120_000);
 it('moves focus to the fallback row only when the focused row was the one removed',async()=>{
  const server=tree(60);const app=await mount(server);
  await app.selectMailbox('f20');
  await waitFor(()=>expect(buttonOf('f20').classList.contains('sidebar__box--active')).toBe(true));
  // Focus elsewhere in the tree: removing the selected folder leaves it alone.
  const other=rowOf('f30');other.focus();
  server.splice(server.findIndex(box=>box.id==='f20'),1);
  await app.refreshFolders();
  await waitFor(()=>expect(region().querySelector('[data-folder-id="f20"]')).toBeNull());
  await waitFor(()=>expect(buttonOf('inbox').classList.contains('sidebar__box--active')).toBe(true));
  await settle(20);
  expect(document.activeElement).toBe(other);
  // Focus on the selected row itself: when it is removed, focus goes to the fallback (the inbox), not to <body>.
  await app.selectMailbox('f31');
  await waitFor(()=>expect(buttonOf('f31').classList.contains('sidebar__box--active')).toBe(true));
  rowOf('f31').focus();expect(document.activeElement).toBe(rowOf('f31'));
  server.splice(server.findIndex(box=>box.id==='f31'),1);
  await app.refreshFolders();
  await waitFor(()=>expect(region().querySelector('[data-folder-id="f31"]')).toBeNull());
  await waitFor(()=>expect(buttonOf('inbox').classList.contains('sidebar__box--active')).toBe(true));
  await settle(20);
  expect(region().contains(document.activeElement)).toBe(true);
  expect(document.activeElement===rowOf('inbox')||document.activeElement===buttonOf('inbox')).toBe(true);
 },120_000);
});

describe('the folder tree while a picked mailbox is being verified',()=>{
 it('keeps the rows of the mailbox being left, dimmed and busy, and clears the mark when the pick is refused',async()=>{
  const [target,setTarget]=createSignal<string|null|undefined>(undefined);
  await mount(tree(30),app=>({...app,switchingMailboxTarget:target}));
  const nav=document.querySelector<HTMLElement>('aside.sidebar .sidebar__nav')!,row=rowOf('f3');
  expect(nav).toHaveAttribute('aria-busy','false');expect(nav).not.toHaveAttribute('data-switching');
  setTarget('link-a');
  expect(nav).toHaveAttribute('aria-busy','true');expect(nav).toHaveAttribute('data-switching','true');
  expect(rowOf('f3')).toBe(row);expect(document.querySelector('aside.sidebar [data-folder-region] .async-pending,aside.sidebar [aria-busy="true"] [data-folder-id]')).not.toBeNull();
  setTarget(undefined);
  expect(nav).toHaveAttribute('aria-busy','false');expect(nav).not.toHaveAttribute('data-switching');expect(rowOf('f3')).toBe(row);
  // A target that is the open mailbox (the verified change has happened) is not "being left".
  setTarget(null);
  expect(nav).not.toHaveAttribute('data-switching');
 },120_000);
});

describe('the folder tree after a change of mailbox',()=>{
 it('never paints the unfiltered first tree while the account preferences are loading',async()=>{
  startAccountUiPreferences()();
  let answer!:(value:{preferences:{folderHidden:string[]};etag:string})=>void;
  const stop=startAccountUiPreferences({
   load:()=>new Promise(resolve=>{answer=resolve;}),
   save:async(preferences,etag)=>({preferences,etag}),
  });
  try{
   const app=createAppState(makeClient({emails:[mkEmail('a')],mailboxes:tree(30)}));
   const realtime=createRealtimeController();
   await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{}}),{headers:{'content-type':'application/json'}})});
   await app.login({username:'me@example.org',password:'p'});
   expect(app.mailboxes()).toHaveLength(30);
   expect(accountUiPreferenceStatus()).toBe('loading');
   render(()=><AppContext.Provider value={app}><RealtimeContext.Provider value={realtime}><MailboxScreen/></RealtimeContext.Provider></AppContext.Provider>);
   const sidebar=document.querySelector<HTMLElement>('aside.sidebar')!;
   expect(sidebar).toHaveAttribute('aria-busy','true');
   expect(sidebar.querySelector('[data-folder-id]')).toBeNull();
   answer({preferences:{folderHidden:['f1']},etag:'"1"'});
   await waitFor(()=>expect(buttonOf('inbox')).toBeInTheDocument());
   expect(sidebar).toHaveAttribute('aria-busy','false');
   expect(sidebar.querySelector('[data-folder-id="f1"]')).toBeNull();
   expect(sidebar.querySelector('[data-folder-id="f2"]')).toBeNull();
  }finally{stop();}
 },120_000);

 it('waits for the preferences request without a kept copy, and shows the tree from the kept copy while that request is still pending',async()=>{
  // The preferences transport is the test's: the first read answers, every later one stays pending.
  startAccountUiPreferences()();
  let reads=0;
  const stop=startAccountUiPreferences({
   load:()=>reads++===0?Promise.resolve({preferences:{},etag:'"1"'}):new Promise(()=>undefined),
   save:async(preferences,etag)=>({preferences,etag}),
  });
  try{
   await mount(tree(30));
   const sidebar=():HTMLElement=>document.querySelector<HTMLElement>('aside.sidebar')!;
   expect(sidebar().querySelectorAll('[data-folder-id]').length).toBeGreaterThan(20);
   const before=preferenceAccount()!,readsBefore=reads;
   suspendAccountPreferences();activateAccountPreferences(before.id,before.storageAuthority);
   await waitFor(()=>expect(accountUiPreferenceStatus()).toBe('loading'));
   expect(reads).toBe(readsBefore+1);expect(accountUiPreferencesShown()).toBe(false);
   await waitFor(()=>expect(sidebar().querySelectorAll('[data-folder-id]').length).toBe(0));
   expect(sidebar()).toHaveAttribute('aria-busy','true');
   await settle(100);
   expect(sidebar().querySelectorAll('[data-folder-id]').length).toBe(0);
   // The kept copy of this account's last synced preferences is displayed: the tree is back, with that copy applied.
   expect(displayKeptPreferences(preferenceAccount()!,{folderCollapsed:['f1']})).toBe(true);
   expect(accountUiPreferencesShown()).toBe(true);
   await waitFor(()=>expect(sidebar().querySelectorAll('[data-folder-id]').length).toBeGreaterThan(5));
   expect(sidebar()).toHaveAttribute('aria-busy','false');
   expect(rowOf('f1')).toHaveAttribute('aria-expanded','false');
   expect(region().querySelector('[data-folder-id="f2"]')).toBeNull();
   // The request has still not answered.
   expect(accountUiPreferenceStatus()).toBe('loading');expect(reads).toBe(readsBefore+1);
  }finally{stop();}
 },120_000);
});

describe('re-reading the message list for its order',()=>{
 it('does not happen when a folder is opened, and happens once when the order in effect changes',async()=>{
  const refresh=vi.fn(async()=>undefined);
  const app=await mount(tree(30),inner=>({...inner,refreshMessageOrder:refresh}));
  await settle(50);refresh.mockClear();
  for(const id of ['f3','archive','f7','inbox']){
   await app.selectMailbox(id);
   await waitFor(()=>expect(buttonOf(id).classList.contains('sidebar__box--active')).toBe(true));
   await settle(20);
  }
  expect(refresh).not.toHaveBeenCalled();
  await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{'mail.messageListOrder':{value:'oldest',source:'user',locked:false}}}),{headers:{'content-type':'application/json'}})});
  await waitFor(()=>expect(refresh).toHaveBeenCalledTimes(1));
  await settle(50);expect(refresh).toHaveBeenCalledTimes(1);
 },120_000);
});

describe('the Settings button of the sidebar',()=>{
 it('warms the Settings pane on hover and focus after the dwell and on pointer-down, and not for a hover that leaves',async()=>{
  // The registry is the app's own; the test stands in for its host gates and for the pane's chunk.
  const restore=warm.configureWarm({policyReady:()=>true,prefetchEnabled:()=>true,prefetchModules:()=>true,online:()=>true,constrained:()=>false,hidden:()=>false,inputPending:()=>false,preloadCatalogs:async()=>undefined});
  const load=vi.fn(async()=>undefined);
  try{
   await mount(tree(10));
   // A cold surface with the test's loader; after the mount, because the app's entry registers the real pane loader under the same id.
   const cold=():void=>{warm.clearWarm();warm.registerSurface({id:'settings',load});load.mockClear();};
   const button=document.querySelector<HTMLElement>('aside.sidebar .sidebar__settings')!;
   const dwell=():Promise<void>=>settle(warm.HOVER_DWELL_MS+60);
   // pointerenter / pointerleave themselves (the library's helpers send pointerover / pointerout).
   const pointer=(type:'pointerenter'|'pointerleave'):void=>{button.dispatchEvent(new MouseEvent(type,{bubbles:false}));};
   cold();
   pointer('pointerenter');pointer('pointerleave');await dwell();
   expect(load).not.toHaveBeenCalled();expect(warm.surfaceState('settings')).toBe('cold');
   pointer('pointerenter');await dwell();
   expect(load).toHaveBeenCalledTimes(1);expect(warm.surfaceState('settings')).toBe('warm');
   cold();
   fireEvent.focus(button);await dwell();
   expect(load).toHaveBeenCalledTimes(1);
   cold();
   fireEvent.pointerDown(button,{button:0});await settle(20);
   expect(load).toHaveBeenCalledTimes(1);
  }finally{restore();warm.clearWarm();}
 },120_000);
 it('does the same for the Settings button of the ribbon, which the shell listens for',async()=>{
  const restore=warm.configureWarm({policyReady:()=>true,prefetchEnabled:()=>true,prefetchModules:()=>true,online:()=>true,constrained:()=>false,hidden:()=>false,inputPending:()=>false,preloadCatalogs:async()=>undefined});
  const load=vi.fn(async()=>undefined);
  const app=await mount(tree(10));
  try{
   app.setLayout('ribbon');
   // The Settings group is on the ribbon's View tab.
   fireEvent.click(await waitFor(()=>{const tab=document.getElementById('ribbon-tab-view');expect(tab).not.toBeNull();return tab!;},{timeout:20_000}));
   const button=await waitFor(()=>{const node=document.querySelector<HTMLElement>('[data-testid="ribbon-group-settings"] button');expect(node).not.toBeNull();return node!;},{timeout:20_000});
   const cold=():void=>{warm.clearWarm();warm.registerSurface({id:'settings',load});load.mockClear();};
   const dwell=():Promise<void>=>settle(warm.HOVER_DWELL_MS+60);
   const inside=button.querySelector<HTMLElement>('svg,span')??button;
   // Mouse events under the pointer names: jsdom has no PointerEvent, and the library's stand-in drops relatedTarget.
   const over=(node:Element,from:Element):void=>{node.dispatchEvent(new MouseEvent('pointerover',{bubbles:true,relatedTarget:from}));};
   const out=(node:Element,to:Element):void=>{node.dispatchEvent(new MouseEvent('pointerout',{bubbles:true,relatedTarget:to}));};
   cold();
   // Onto the button and off it again within the dwell: nothing is loaded.
   over(inside,document.body);out(inside,document.body);await dwell();
   expect(load).not.toHaveBeenCalled();
   // Onto the button, then between its icon and label: still on it.
   over(inside,document.body);out(inside,button);await dwell();
   expect(load).toHaveBeenCalledTimes(1);
   cold();
   fireEvent.focusIn(button);await dwell();
   expect(load).toHaveBeenCalledTimes(1);
   cold();
   fireEvent.pointerDown(inside,{button:0});await settle(20);
   expect(load).toHaveBeenCalledTimes(1);
   // Other controls of the ribbon do not warm Settings.
   cold();
   const other=[...document.querySelectorAll<HTMLElement>('[data-testid^="ribbon-group-"] button')].find(node=>!node.closest('[data-testid="ribbon-group-settings"]'));
   expect(other).toBeDefined();
   over(other!,document.body);fireEvent.pointerDown(other!,{button:0});await dwell();
   expect(load).not.toHaveBeenCalled();
  }finally{app.setLayout('default');restore();warm.clearWarm();}
 },120_000);
});
