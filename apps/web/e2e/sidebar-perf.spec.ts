// t120: sidebar, folder-click and mailbox-switch timings on the production
// build, served by this spec's own `vite preview` with every API request
// answered by the stub backend in `sidebar-perf.fixture.ts`. A local,
// documented gate (not run by CI). Run through `scripts/perf/t120-sidebar.mjs`
// (repo root), which sets the environment below and writes the summary, or:
//
//   pnpm exec playwright test -c e2e/sidebar-perf.config.ts --project=chromium
//
// Environment:
//   MW_SIDEBAR_PERF_OUT         directory for one raw JSON file per test (default: none written)
//   MW_SIDEBAR_PERF_SIZES       folder counts, default "50,500,2000"
//   MW_SIDEBAR_PERF_ITERATIONS  measured iterations per scenario, default 15 (after 2 warm-ups)
//   MW_SIDEBAR_PERF_LATENCY     injected delay per endpoint in ms, default 150
//   MW_SIDEBAR_PERF_ORDER       "reverse" runs the tests in the opposite order
//   MW_SIDEBAR_PERF_SKIP_BUILD  "1" reuses the build in .orchestration/sidebar-perf-chromium
//
// Two clocks are recorded for every sample and compared:
//   * the oracle: the probe in the page (an observer of the document,
//     independent of the app's code) and the backend's request log;
//   * the app's own `mw:*` measures (src/perf/sidebarTiming.ts).
import {test,expect,type Browser,type BrowserContext,type Page} from '@playwright/test';
import {build,preview,type PreviewServer} from 'vite';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createBackend,probe,world,type Account,type FixtureControl,type FixtureOptions,type Measure,type Probe,type RequestRecord,type Seen,type World} from './sidebar-perf.fixture.ts';

const SIZES=(process.env['MW_SIDEBAR_PERF_SIZES']??'50,500,2000').split(',').map(Number).filter(value=>value>=20);
const ITERATIONS=Number(process.env['MW_SIDEBAR_PERF_ITERATIONS']??15),WARMUPS=2;
const LATENCY=Number(process.env['MW_SIDEBAR_PERF_LATENCY']??150);
const OUT=process.env['MW_SIDEBAR_PERF_OUT'];
const REVERSE=process.env['MW_SIDEBAR_PERF_ORDER']==='reverse';
const BUILD_DIR='.orchestration/sidebar-perf-chromium';
// How long one wait may take. A first switch to a 2,000-folder mailbox takes longer than 20 s on the code this was written against.
const WAIT_MS=120_000;

export interface Sample {scenario:string;folders:number;bootstrap:'seed'|'absent';iteration:number;warmup:boolean;metrics:Record<string,number|null>;sources:Record<string,string>;requests:string[];longTasks:number;dom:{added:number;removed:number}}

const backend=createBackend();
let server:PreviewServer,origin:string,chromium='';
test.beforeAll(async()=>{
  test.setTimeout(600_000);
  if(!process.env['MW_SIDEBAR_PERF_SKIP_BUILD'])await build({logLevel:'warn',build:{outDir:BUILD_DIR,emptyOutDir:true}});
  // The stub backend goes in front of the preview server's own handlers (its SPA fallback would answer /api/** with the page).
  server=await preview({logLevel:'warn',build:{outDir:BUILD_DIR},preview:{host:'127.0.0.1',port:0,strictPort:false,proxy:{}},
    plugins:[{name:'sidebar-perf-backend',configurePreviewServer(preview){preview.middlewares.use(backend.middleware);preview.httpServer.on('upgrade',backend.upgrade);}}]});
  origin=server.resolvedUrls!.local[0]!;
});
test.afterAll(async()=>{
  if(!server)return;
  backend.stop();
  if('closeAllConnections' in server.httpServer)server.httpServer.closeAllConnections();
  await new Promise<void>(resolve=>server.httpServer.close(()=>resolve()));
});

declare global {interface Window {__sidebarProbe:Probe}}
type Snapshot=ReturnType<Probe['snapshot']>&{origin:number;requests:number};
const options=(bootstrap:'seed'|'absent'):FixtureOptions=>({bootstrap,latency:LATENCY});
const folderSelector=(id:string):string=>`.sidebar [data-folder-id="${id}"]`;
const round=(value:number|null|undefined):number|null=>value===null||value===undefined||!Number.isFinite(value)?null:Math.round(value*10)/10;
const diff=(end:number|null|undefined,start:number|null|undefined):number|null=>end===null||end===undefined||start===null||start===undefined?null:round(end-start);
const named=(item:RequestRecord):string=>`${item.calls?`jmap:${item.calls.join('+')}`:`${item.method} ${item.path}`}${item.link?` (${item.link})`:''}`;

/** What the page did, for the message of a failed wait. */
const diagnostics=new WeakMap<Page,()=>Promise<string>>();
async function need<T>(page:Page,value:T|null|undefined,what:string):Promise<T> {
  if(value===null||value===undefined)throw new Error([`${what} was not seen.`,await diagnostics.get(page)?.()].join(String.fromCharCode(10)));
  return value;
}
async function open(browser:Browser,w:World,bootstrap:'seed'|'absent'):Promise<{context:BrowserContext;page:Page;control:FixtureControl}> {
  const context=await browser.newContext({serviceWorkers:'block'});
  const page=await context.newPage();
  const control=backend.start(options(bootstrap),w);
  await page.addInitScript(probe);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(`pageerror: ${error.message}`));
  page.on('console',message=>{if(message.type()==='error')errors.push(`console: ${message.text().slice(0,300)}`);});
  diagnostics.set(page,async()=>[`unanswered paths: ${[...control.unknownPaths].join(', ')}`,`requests: ${control.requests.map(named).join(', ')}`,`errors: ${errors.join(' || ')}`,
    `page text: ${(await page.evaluate(()=>document.body?.innerText??'').catch(()=>'(unreadable)')).split(/[ \t\r\n]+/).join(' ').slice(0,600)}`].join(String.fromCharCode(10)));
  return {context,page,control};
}
async function settled(page:Page,control:FixtureControl):Promise<void> {
  expect(await page.evaluate(wait=>window.__sidebarProbe.idle(250,wait),WAIT_MS),'page fetches settle').toBe(true);
  expect(await control.quiet(250,WAIT_MS),'backend requests settle').toBe(true);
}
const snapshot=async(page:Page,control:FixtureControl):Promise<Snapshot>=>({...await page.evaluate(()=>({...window.__sidebarProbe.snapshot(),origin:window.__sidebarProbe.origin})),requests:control.requests.length});
/** What happened since `before`, between two page times: requests the backend received, long tasks, node counts, and the app's measures. */
async function since(page:Page,control:FixtureControl,before:Snapshot,from:number,until:number):Promise<{requests:RequestRecord[];longTasks:number;dom:{added:number;removed:number};measures:Measure[]}> {
  const seen=await page.evaluate(({before,from})=>{
    const p=window.__sidebarProbe,now=p.snapshot();
    return {longTasks:p.longTasks.slice(before.longTasks).length,dom:{added:now.added-before.added,removed:now.removed-before.removed},measures:p.measures().filter(item=>item.start>=from-1)};
  },{before,from});
  return {...seen,requests:control.requests.slice(before.requests).filter(item=>item.received>=before.origin+from&&item.received<=before.origin+until)};
}
const measure=(list:Measure[],name:string):Measure|undefined=>list.find(item=>item.name===name);
const detail=(item:Measure|undefined,key:string):string=>String((item?.detail as Record<string,unknown>|null|undefined)?.[key]??'');

function save(name:string,samples:Sample[],control:FixtureControl):void {
  if(!OUT)return;
  mkdirSync(OUT,{recursive:true});
  writeFileSync(join(OUT,`${name}.json`),JSON.stringify({chromium,samples,unknownPaths:[...control.unknownPaths].sort(),unknownMethods:[...control.unknownMethods].sort()},null,1));
}

/** One page load (or reload) as the oracle saw it. `first` is the backend's request count before the load began. */
async function bootSample(page:Page,control:FixtureControl,scenario:string,w:World,bootstrap:'seed'|'absent',iteration:number,first:number):Promise<Sample> {
  const seen=await page.evaluate(async()=>{const p=window.__sidebarProbe;return {tree:await p.boot.tree,rows:await p.boot.rows};});
  const tree=await need(page,seen.tree,'The folder tree'),rows=await need(page,seen.rows,'A message row');
  await settled(page,control);
  const data=await page.evaluate(()=>{const p=window.__sidebarProbe;return {origin:p.origin,fetches:p.fetches.map(item=>({...item})),measures:p.measures(),longTasks:p.longTasks.length,dom:{...p.dom}};});
  const mine=control.requests.slice(first);
  // "Account verified", from outside: the backend released the last answer that named the account
  // before the tree showed (the bootstrap answer, or `/api/me` when the client asked for it too).
  const answered=mine.filter(item=>item.released!==null&&item.status===200&&item.link===null&&(item.path==='/api/me'||item.path==='/api/bootstrap')&&item.released-data.origin<=tree.at);
  const verified=answered.length?Math.max(...answered.map(item=>item.released!))-data.origin:null;
  const settings=mine.find(item=>item.path==='/api/settings'&&item.released!==null);
  const ready=measure(data.measures,'mw:sidebar-ready');
  // Clock check: a page fetch cannot end before the backend released its answer; this is that gap for the bootstrap request.
  const bootstrapFetch=data.fetches.find(item=>item.path==='/api/bootstrap'),bootstrapRecord=mine.find(item=>item.path==='/api/bootstrap');
  return {scenario,folders:w.folders,bootstrap,iteration,warmup:iteration<WARMUPS,
    metrics:{
      nav_tree:round(tree.at),nav_rows_painted:round(rows.painted),
      verified_tree:diff(tree.at,verified),verified_tree_frame:diff(tree.frame,verified),verified_rows_painted:diff(rows.painted,verified),
      // R1: how long after verification this visit's own settings answer was released (null: it came with the bootstrap answer).
      verified_settings:settings&&verified!==null?round(settings.released!-data.origin-verified):null,
      mark_sidebar_ready:round(ready?.duration),
      mark_start_minus_probe:diff(ready?.start,verified),
      // The app's end instant against the row being attached, and against the frame that showed it.
      mark_end_minus_probe:ready?diff(ready.start+ready.duration,tree.at):null,
      mark_end_minus_probe_frame:ready?diff(ready.start+ready.duration,tree.frame):null,
      clock_fetch_end_minus_release:bootstrapFetch?.end!=null&&bootstrapRecord?.released!=null?round(bootstrapFetch.end-(bootstrapRecord.released-data.origin)):null,
    },
    sources:{sidebar:detail(ready,'source'),kind:detail(ready,'kind')},
    requests:verified===null?[]:mine.filter(item=>item.received>=data.origin+verified&&item.received<=data.origin+tree.at).map(named),
    longTasks:data.longTasks,dom:{added:data.dom.added,removed:data.dom.removed}};
}

async function waitForStoredLists(page:Page):Promise<void> {
  await expect.poll(()=>page.evaluate(async()=>{
    if(!(await indexedDB.databases()).some(database=>database.name==='mailwoman-mail-cache'))return 0;
    const database=await new Promise<IDBDatabase>((resolve,reject)=>{const request=indexedDB.open('mailwoman-mail-cache');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
    try{return await new Promise<number>((resolve,reject)=>{const request=database.transaction('entries').objectStore('entries').count();request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}finally{database.close();}
  }),{timeout:10_000}).toBeGreaterThan(0);
}

type Click={t0:number;sync:number;seen:Record<string,Seen|null>};
async function folderClick(page:Page,control:FixtureControl,scenario:string,w:World,iteration:number,id:string):Promise<Sample> {
  const before=await snapshot(page,control);
  const click:Click=await page.evaluate(({selector,id,wait})=>window.__sidebarProbe.click(selector,{highlight:['highlight',id],rows:['rows',id]},wait),{selector:folderSelector(id),id,wait:WAIT_MS});
  const highlight=await need(page,click.seen['highlight'],`The highlight of ${id}`),rows=await need(page,click.seen['rows'],`Rows of ${id}`);
  // The app's row measure is recorded after a frame; let it land before reading.
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>setTimeout(resolve,30))));
  const after=await since(page,control,before,click.t0,rows.at);
  await settled(page,control);
  const markHighlight=measure(after.measures,'mw:folder-highlight'),markRows=measure(after.measures,'mw:folder-rows');
  return {scenario,folders:w.folders,bootstrap:'seed',iteration,warmup:iteration<WARMUPS,
    metrics:{
      click_highlight_frame:diff(highlight.frame,click.t0),click_highlight_painted:diff(highlight.painted,click.t0),
      click_rows_at:diff(rows.at,click.t0),click_rows_painted:diff(rows.painted,click.t0),
      // Script time of the click itself: the selection change, flushed synchronously.
      click_sync:round(click.sync),
      mark_folder_highlight:round(markHighlight?.duration),mark_folder_rows:round(markRows?.duration),
      mark_highlight_minus_probe:markHighlight?diff(markHighlight.duration,highlight.frame-click.t0):null,
      mark_rows_minus_probe:markRows?diff(markRows.duration,rows.painted-click.t0):null,
    },
    sources:{rows:detail(markRows,'source')},requests:after.requests.map(named),longTasks:after.longTasks,dom:after.dom};
}

async function switchClick(page:Page,control:FixtureControl,scenario:string,w:World,iteration:number,target:Account):Promise<Sample> {
  await page.locator('[data-account-indicator="picker"]').first().click();
  const item=`[data-mailbox-item][data-link="${target.linkId??''}"]`;
  await expect(page.locator(item).first()).toBeVisible();
  const before=await snapshot(page,control),inbox=`${target.prefix}-inbox`;
  const click:Click=await page.evaluate(({item,inbox,wait})=>window.__sidebarProbe.click(item,{ack:['ack',''],tree:['tree',inbox],rows:['rows',inbox]},wait),{item,inbox,wait:WAIT_MS});
  const tree=await need(page,click.seen['tree'],`The folder tree of ${target.prefix}`),rows=await need(page,click.seen['rows'],`Rows of ${target.prefix}`),ack=click.seen['ack'];
  const after=await since(page,control,before,click.t0,tree.at);
  await settled(page,control);
  const markAck=measure(after.measures,'mw:mailbox-switch-ack'),markSwitch=measure(after.measures,'mw:mailbox-switch'),ready=measure(after.measures,'mw:sidebar-ready');
  return {scenario,folders:w.folders,bootstrap:'seed',iteration,warmup:iteration<WARMUPS,
    metrics:{
      click_ack_frame:diff(ack?.frame,click.t0),click_tree:diff(tree.at,click.t0),click_tree_frame:diff(tree.frame,click.t0),click_rows_painted:diff(rows.painted,click.t0),
      click_sync:round(click.sync),
      mark_switch_ack:round(markAck?.duration),mark_switch:round(markSwitch?.duration),mark_sidebar_ready:round(ready?.duration),
      mark_ack_minus_probe:markAck&&ack?diff(markAck.duration,ack.frame-click.t0):null,
      mark_switch_minus_probe:markSwitch?diff(markSwitch.duration,tree.at-click.t0):null,
      mark_switch_minus_probe_frame:markSwitch?diff(markSwitch.duration,tree.frame-click.t0):null,
    },
    sources:{sidebar:detail(ready,'source'),kind:detail(ready,'kind')},requests:after.requests.map(named),longTasks:after.longTasks,dom:after.dom};
}

/** Custom folders whose rows are in the document: not below a collapsed parent. */
function visibleCustom(account:Account):string[] {
  const collapsed=new Set((account.preferences['folderCollapsed'] as string[]|undefined)??[]),byId=new Map(account.boxes.map(box=>[box.id,box]));
  const hidden=(id:string):boolean=>{for(let parent=byId.get(id)?.parentId??null;parent!==null;parent=byId.get(parent)?.parentId??null)if(collapsed.has(parent))return true;return false;};
  return account.boxes.filter(box=>box.role===null&&!hidden(box.id)).map(box=>box.id);
}

const TOTAL=WARMUPS+ITERATIONS;
const plan:{name:string;run:(browser:Browser,folders:number)=>Promise<void>}[]=[];

for(const bootstrap of ['seed','absent'] as const)plan.push({name:`boot-${bootstrap}`,run:async(browser,count)=>{
  const samples:Sample[]=[];let last:FixtureControl|undefined;
  for(let iteration=0;iteration<TOTAL;iteration++){
    const w=world(count),{context,page,control}=await open(browser,w,bootstrap);last=control;
    try{
      // Cold: a new browser context, nothing stored, nothing in the HTTP cache.
      await page.goto(origin);
      samples.push(await bootSample(page,control,'cold-load',w,bootstrap,iteration,0));
      // Warm: the same tab reloaded with its storage (and the stored list pages) kept.
      await waitForStoredLists(page);
      const first=control.requests.length;
      await page.reload();
      samples.push(await bootSample(page,control,'warm-reload',w,bootstrap,iteration,first));
    }finally{await context.close();}
  }
  save(`boot-${bootstrap}-${count}`,samples,last!);
}});

plan.push({name:'folder-click',run:async(browser,count)=>{
  const w=world(count),{context,page,control}=await open(browser,w,'seed'),samples:Sample[]=[];
  try{
    await page.goto(origin);await bootSample(page,control,'boot',w,'seed',0,0);
    const custom=visibleCustom(w.primary);
    expect(custom.length).toBeGreaterThanOrEqual(TOTAL+2);
    // Miss: a folder this page has never opened; its first page comes from the network.
    for(let iteration=0;iteration<TOTAL;iteration++)samples.push(await folderClick(page,control,'folder-click-miss',w,iteration,custom[iteration]!));
    // RAM hit: two folders opened a moment ago, alternately.
    const pair=[custom[0]!,custom[1]!];
    await folderClick(page,control,'prime',w,0,pair[1]!);
    for(let iteration=0;iteration<TOTAL;iteration++)samples.push(await folderClick(page,control,'folder-click-ram',w,iteration,pair[iteration%2]!));
    // Disk hit: after a reload the RAM tier is empty and the tab reopens the folder it had; the other one is read from the encrypted store.
    await waitForStoredLists(page);
    for(let iteration=0;iteration<TOTAL;iteration++){
      const first=control.requests.length;
      await page.reload();await bootSample(page,control,'boot',w,'seed',0,first);
      samples.push(await folderClick(page,control,'folder-click-disk',w,iteration,pair[(iteration+1)%2]!));
    }
  }finally{await context.close();}
  save(`folder-click-${count}`,samples,control);
}});

plan.push({name:'mailbox-switch',run:async(browser,count)=>{
  const samples:Sample[]=[];let last:FixtureControl|undefined;
  for(let iteration=0;iteration<TOTAL;iteration++){
    const w=world(count),{context,page,control}=await open(browser,w,'seed'),linked=w.linked[0]!;last=control;
    try{
      await page.goto(origin);await bootSample(page,control,'boot',w,'seed',0,0);
      // First visit of the linked mailbox on this page: nothing kept for it.
      samples.push(await switchClick(page,control,'switch-linked-first',w,iteration,linked));
      // Back to the sign-in mailbox, left a moment ago (identity younger than 120 s).
      samples.push(await switchClick(page,control,'switch-back-primary',w,iteration,w.primary));
      // To the linked mailbox again, left a moment ago.
      samples.push(await switchClick(page,control,'switch-linked-within-120s',w,iteration,linked));
      await switchClick(page,control,'return',w,iteration,w.primary);
      // The same switch once the kept identity is older than 120 s (the page's Date.now moved forward, nothing else).
      await page.evaluate(()=>window.__sidebarProbe.skew(121_000));
      samples.push(await switchClick(page,control,'switch-linked-after-120s',w,iteration,linked));
    }finally{await context.close();}
  }
  save(`mailbox-switch-${count}`,samples,last!);
}});

plan.push({name:'count-delta',run:async(browser,count)=>{
  const w=world(count),{context,page,control}=await open(browser,w,'seed'),samples:Sample[]=[];
  try{
    await page.goto(origin);await bootSample(page,control,'boot',w,'seed',0,0);
    const custom=visibleCustom(w.primary).filter(id=>(w.primary.boxes.find(box=>box.id===id)?.unreadEmails??0)>0);
    for(let iteration=0;iteration<TOTAL;iteration++){
      const id=custom[iteration%custom.length]!;
      const text=await page.evaluate(selector=>document.querySelector(`${selector} .sidebar__badge`)?.textContent??'',folderSelector(id));
      const before=await snapshot(page,control);
      const watching=page.evaluate(({id,text,wait})=>window.__sidebarProbe.watch('badge',`${id}|${text}`,wait),{id,text,wait:WAIT_MS});
      const pushed=control.pushCountChange(w.primary,id)-before.origin;
      const seen=await need(page,await watching,`A changed badge on ${id}`);
      // The answer that carried the changed folder: the last Mailbox/get released before the badge moved.
      const answered=control.requests.slice(before.requests).filter(item=>item.calls?.includes('Mailbox/get')&&item.released!==null&&item.released-before.origin<=seen.at).at(-1);
      const after=await since(page,control,before,pushed,seen.at);
      await settled(page,control);
      samples.push({scenario:'count-delta',folders:count,bootstrap:'seed',iteration,warmup:iteration<WARMUPS,
        metrics:{push_badge:diff(seen.at,pushed),response_badge:answered?diff(seen.at,answered.released!-before.origin):null,response_badge_frame:answered?diff(seen.frame,answered.released!-before.origin):null},
        sources:{},requests:after.requests.map(named),longTasks:after.longTasks,dom:after.dom});
    }
  }finally{await context.close();}
  save(`count-delta-${count}`,samples,control);
}});

const cases=SIZES.flatMap(count=>plan.map(item=>({count,item})));
for(const {count,item} of REVERSE?cases.reverse():cases){
  test(`${item.name} at ${count} folders`,async({browser})=>{
    test.setTimeout(3_600_000);
    chromium=browser.version();
    await item.run(browser,count);
  });
}
