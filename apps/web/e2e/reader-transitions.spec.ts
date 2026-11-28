import {test,expect} from '@playwright/test';
import {build,preview,loadConfigFromFile,type PreviewServer} from 'vite';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import type {JmapRequest} from '../src/api/jmap-types.ts';

let server:PreviewServer,origin:string;
test.beforeAll(async({browserName})=>{
 test.setTimeout(180000);
 const options={outDir:`.orchestration/reader-transitions-${browserName}`,emptyOutDir:true};
 const config=(await loadConfigFromFile({command:'build',mode:'production'}))!.config;
 const plugins=(config.plugins??[]).flat().filter(plugin=>!(plugin&&typeof plugin==='object'&&'name' in plugin&&['mw-boot-script','mw-asset-integrity','mw-bundle-graph'].includes(String(plugin.name))));
 if(!process.env['MW_READER_TRANSITIONS_SKIP_BUILD'])await build({...config,configFile:false,logLevel:'warn',build:{...config.build,...options,rollupOptions:{}},plugins:[...plugins,{name:'body-prefetch-fixture',transformIndexHtml:{order:'pre',handler:()=>'<html data-theme="dark"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module" src="/e2e/readerTransitionsHarness.tsx"></script></body></html>'}}]});
 server=await preview({build:options,preview:{host:'127.0.0.1',port:0}});origin=server.resolvedUrls!.local[0]!;
});
test.afterAll(async()=>{if(!server)return;if('closeAllConnections' in server.httpServer)server.httpServer.closeAllConnections();await new Promise<void>(resolve=>server.httpServer.close(()=>resolve()));});

test('cold, delayed and cached reader opens keep their loading surface and frame stable',async({page,browserName})=>{
 test.setTimeout(60000);await page.emulateMedia({reducedMotion:'reduce'});
 const frames:string[]=[],bodyReads:string[]=[],waiting=new Set<string>();
 const held=new Map<string,{promise:Promise<void>;release:()=>void}>();
 const hold=(id:string)=>{let release=()=>{};const promise=new Promise<void>(resolve=>{release=resolve;});held.set(id,{promise,release});};
 const release=(id:string)=>{held.get(id)?.release();held.delete(id);};
 const messages=Array.from({length:2},(_,index)=>({id:`m${index}`,subject:`Stable message ${index}`,mailboxIds:{inbox:true},from:[{name:'Morgan Taylor',email:'morgan@example.test'}],to:[{name:'Reader',email:'reader@example.test'}],receivedAt:'2026-11-28T10:00:00Z',preview:'A preview available before the message body.',keywords:{},hasAttachment:false}));
 await page.addInitScript(()=>{
  addEventListener('message',event=>{const data=event.data;if(data?.type==='mw-reader-frame'){const html=String(data.html??'');let hash=0;for(let index=0;index<html.length;index++)hash=(hash*31+html.charCodeAt(index))|0;console.debug('READER_FRAME_TRACE',JSON.stringify({epoch:Math.round(performance.timeOrigin+performance.now()),revision:data.revision,swap:data.swap,body:/Complete body m[01]/.exec(html)?.[0],size:html.length,hash}));}});
  if(window!==window.top)return;
  const scope=window as unknown as {readerTrace:unknown[];readerPhase:string};scope.readerTrace=[];scope.readerPhase='idle';
  const ids=new WeakMap<Element,number>();let next=0,last='';const id=(node:Element|null)=>node?ids.get(node)??(ids.set(node,++next),next):0;
  const sample=()=>{
   const root=document.querySelector('.reader'),header=root?.querySelector('.reader__header')??null,subject=root?.querySelector('.reader__subject,.reader__pending-subject')??null,loader=root?.querySelector('[data-testid="viewer-loading"]')??null,frame=root?.querySelector('iframe.reader__frame')??null;
   if(root){const state={phase:scope.readerPhase,header:id(header),subject:id(subject),text:subject?.textContent,headerHeight:Math.round(header?.getBoundingClientRect().height??0),loader:id(loader),loaderVisible:loader?.getAttribute('data-visible'),loaderPainted:!!loader&&loader.getClientRects().length>0&&getComputedStyle(loader).visibility!=='hidden',loaders:root.querySelectorAll('[data-testid="viewer-loading"]').length,frame:id(frame),frameHidden:frame?.getAttribute('aria-hidden'),framePending:frame?.classList.contains('reader__frame--pending'),empty:[...root.querySelectorAll('.reader__empty')].map(node=>node.textContent),loaderTop:Math.round(loader?.getBoundingClientRect().top??0)};const signature=JSON.stringify(state);if(signature!==last){last=signature;scope.readerTrace.push({at:Math.round(performance.now()),epoch:Math.round(performance.timeOrigin+performance.now()),...state});}}
   requestAnimationFrame(sample);
  };requestAnimationFrame(sample);
 });
 page.on('console',message=>{if(message.text().startsWith('READER_FRAME_TRACE'))frames.push(message.text());});
 await page.route('**/api/**',route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/api/settings')return route.fulfill({json:{settings:{'mail.cache.preloadMessages':{value:false,source:'user',locked:false},'reader.loading':{value:'skeleton',source:'user',locked:false},'reader.loadingDelayMs':{value:80,source:'user',locked:false}}}});
  if(path==='/api/rc/policy')return route.fulfill({json:{mode:'block',trackers:true,cleanLinks:true,allowDirect:false,locked:{mode:false,trackers:false,cleanLinks:false}}});
  if(path==='/api/remote-images/grants')return route.fulfill({json:{list:[]}});
  return route.fulfill({json:{}});
 });
 const handler=readFileSync('../../crates/mw-server/src/reader-address-handler.js','utf8').replace(/\r\n?/g,'\n');
 const bridge=readFileSync('../../crates/mw-server/src/remote-frame.js','utf8').replace(/\r\n?/g,'\n').replace('__MW_PARENT_ORIGIN__','null').replace('__MW_ADDRESS_HANDLER_SOURCE__',JSON.stringify(handler)).replace('__MW_ADDRESS_HANDLER_HASH__',JSON.stringify(createHash('sha256').update(handler).digest('base64')));
 await page.route('**/api/rc/frame*',route=>route.fulfill({contentType:'text/html',body:`<!doctype html><html><head><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}</style></head><body><script>${bridge}</script></body></html>`}));
 await page.route('**/fixture-jmap',async route=>{
  const request=route.request().postDataJSON() as JmapRequest;
  for(const [method,args] of request.methodCalls)if(method==='Email/get'&&args['fetchHTMLBodyValues']){const id=String((args['ids'] as string[])[0]);bodyReads.push(id);const gate=held.get(id);if(gate){waiting.add(id);await gate.promise;}}
  await route.fulfill({json:{sessionState:'s',methodResponses:request.methodCalls.map(([method,args,tag])=>[method,method==='Mailbox/get'?{accountId:'acct1',state:'s',list:[{id:'inbox',name:'Inbox',role:'inbox',parentId:null,sortOrder:0,totalEmails:2,unreadEmails:2}],notFound:[]}:method==='Email/query'?{accountId:'acct1',queryState:'q',position:0,total:2,ids:messages.map(message=>message.id)}:method==='Email/get'?{accountId:'acct1',state:'s',list:messages.filter(message=>!Array.isArray(args['ids'])||args['ids'].includes(message.id)).map(message=>args['fetchHTMLBodyValues']?{...message,htmlBody:[{partId:'body',blobId:'body-blob',size:100,type:'text/html'}],bodyValues:{body:{value:`<p>Complete body ${message.id}</p><p>Readable text belongs in the same stable message surface.</p>`}}}:message),notFound:[]}:{list:[]},tag])}});
 });
 const phase=async(value:string)=>page.evaluate(value=>{(window as unknown as {readerPhase:string}).readerPhase=value;},value);
 const body=()=>page.frameLocator('iframe.reader__frame').frameLocator('iframe').locator('body');
 const shown=async(id:string)=>{await expect(body()).toContainText(`Complete body ${id}`);await expect(page.locator('iframe.reader__frame')).toHaveAttribute('aria-hidden','false');await expect(page.locator('iframe.reader__frame')).toBeVisible();await page.waitForTimeout(100);};
 try{
  hold('m0');await page.goto(origin);await phase('cold');await page.locator('.list__row[data-email-id="m0"]').click();await expect.poll(()=>waiting.has('m0')).toBe(true);await expect(page.getByTestId('viewer-loading')).toHaveAttribute('data-visible','true');await page.locator('.reader').screenshot({path:`.orchestration/reader-transition-${browserName}-cold.png`});
  release('m0');await shown('m0');await page.locator('.reader').screenshot({path:`.orchestration/reader-transition-${browserName}-shown.png`});
  const header=await page.locator('.reader__header').elementHandle(),frame=await page.locator('iframe.reader__frame').elementHandle();
  hold('m1');await phase('delayed');await page.locator('.list__row[data-email-id="m1"]').click();await expect.poll(()=>waiting.has('m1')).toBe(true);await expect(page.getByTestId('viewer-loading')).toHaveAttribute('data-visible','true');await page.locator('.reader').screenshot({path:`.orchestration/reader-transition-${browserName}-switching.png`});release('m1');await shown('m1');
  expect(await header!.evaluate(node=>node.isConnected)).toBe(true);expect(await frame!.evaluate(node=>node.isConnected)).toBe(true);
  hold('m0');waiting.delete('m0');await phase('cached');await page.locator('.list__row[data-email-id="m0"]').click();await expect.poll(()=>waiting.has('m0')).toBe(true);await shown('m0');await page.locator('.reader').screenshot({path:`.orchestration/reader-transition-${browserName}-cached.png`});
  expect(await frame!.evaluate(node=>node.isConnected)).toBe(true);await expect(page.locator('.reader')).not.toContainText('No content');
  const trace=await page.evaluate(()=>(window as unknown as {readerTrace:{phase:string;header:number;subject:number;headerHeight:number;loader:number;loaderTop:number;loaderVisible?:string;loaderPainted:boolean;text?:string}[]}).readerTrace);
  const cold=trace.filter(row=>row.phase==='cold'&&row.header>0&&row.text==='Stable message 0');
  expect([...new Set(cold.map(row=>row.header))],'cold opening should update one header in place').toHaveLength(1);
  expect([...new Set(cold.map(row=>row.subject))],'cold opening should update one subject in place').toHaveLength(1);
  const heights=cold.map(row=>row.headerHeight);expect(Math.max(...heights)-Math.min(...heights),'header layout should not jump when body metadata arrives').toBeLessThanOrEqual(2);
  expect([...new Set(cold.map(row=>row.loader).filter(Boolean))],'one loading surface must span fetching, sanitization and frame presentation').toHaveLength(1);
  const loaderTops=cold.filter(row=>row.loader>0&&row.loaderPainted&&row.loaderVisible==='true').map(row=>row.loaderTop);expect(Math.max(...loaderTops)-Math.min(...loaderTops),'loading surface should keep its position when the skeleton becomes visible').toBeLessThanOrEqual(2);
  expect(trace.filter(row=>row.phase==='cached'&&row.loaderVisible==='true'&&row.loaderPainted),'cached body refresh should not show a loading skeleton').toEqual([]);
 }finally{for(const id of held.keys())release(id);const trace=await page.evaluate(()=>(window as unknown as {readerTrace:unknown[]}).readerTrace);const result=JSON.stringify({trace,frames,bodyReads},null,2);writeFileSync(`.orchestration/reader-transitions-${browserName}.json`,result);await test.info().attach('reader-transitions',{body:Buffer.from(result),contentType:'application/json'});await page.unrouteAll({behavior:'wait'});}
});

test('compact reader badges align and preserve full authentication help for mouse and keyboard',async({page,browserName})=>{
 // Keep this UI fixture's authenticated JMAP requests in the intercepted page.
 await page.addInitScript(()=>{Object.defineProperty(window,'SharedWorker',{value:undefined,configurable:true});Object.defineProperty(window,'BroadcastChannel',{value:undefined,configurable:true});});
 const email={id:'badge-message',blobId:'raw-badges',subject:'Compact security badges',mailboxIds:{inbox:true},from:[{name:'Morgan Taylor',email:'morgan@example.test'}],to:[],receivedAt:'2026-11-28T10:00:00Z',preview:'Header badges',keywords:{},hasAttachment:false};
 const verdict={emailId:email.id,auth:{dkim:{result:'none',domain:null,selector:null},spf:{result:'none',domain:null},dmarc:{result:'none',policy:null,aligned:false},arc:{result:'none',chainLength:0}},received:[],signature:null,encryption:{kind:'none',isEncrypted:false,decryptsClientSide:false},attachments:[],anomalies:[],plainLanguage:'DMARC not present; authentication was not checked.'};
 await page.route('**/api/**',route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/api/settings')return route.fulfill({json:{settings:Object.fromEntries(Object.entries({'mail.cache.preloadMessages':false,'mail.badge.density':'compact','mail.badge.auth':'always','mail.badge.spam':'always'}).map(([key,value])=>[key,{value,source:'user',locked:false}]))}});
  if(path==='/api/rc/policy')return route.fulfill({json:{mode:'block',trackers:true,cleanLinks:true,allowDirect:false,inlineParts:false,locked:{mode:false,trackers:false,cleanLinks:false}}});
  if(path==='/api/remote-images/grants')return route.fulfill({json:{list:[]}});
  return route.fulfill({json:{}});
 });
 await page.route('**/d',route=>route.fulfill({contentType:'message/rfc822',body:'From: Morgan Taylor <morgan@example.test>\r\nX-Spam-Status: No, score=-0.5 required=5.0 tests=NONE\r\n\r\nBody'}));
 await page.route('**/jmap/api',route=>{const request=route.request().postDataJSON() as JmapRequest;return route.fulfill({json:{sessionState:'s',methodResponses:request.methodCalls.map(([method,,tag])=>[method,{accountId:'acct1',state:'s',list:method==='SecurityVerdict/get'?[verdict]:[],notFound:[]},tag])}});});
 await page.route('**/fixture-jmap',route=>{
  const request=route.request().postDataJSON() as JmapRequest;
  return route.fulfill({json:{sessionState:'s',methodResponses:request.methodCalls.map(([method,args,tag])=>[method,method==='Mailbox/get'?{accountId:'acct1',state:'s',list:[{id:'inbox',name:'Inbox',role:'inbox',parentId:null,sortOrder:0,totalEmails:1,unreadEmails:1}],notFound:[]}:method==='Email/query'?{accountId:'acct1',queryState:'q',position:0,total:1,ids:[email.id]}:method==='Email/get'?{accountId:'acct1',state:'s',list:[args['fetchHTMLBodyValues']?{...email,htmlBody:[{partId:'body',blobId:'body-blob',size:30,type:'text/html'}],bodyValues:{body:{value:'<p>Compact security badge fixture.</p>'}}}:email],notFound:[]}:{list:[]},tag])}});
 });
 await page.goto(origin);await page.locator('.list__row').click();
 const auth=page.getByTestId('reader-auth-badge'),spam=page.locator('.spam-score__chip');
 await expect(auth).toBeVisible();await expect(spam).toBeVisible();await expect(auth.locator('.mw-badge__label')).toHaveText('DMARC —');await expect(auth).toHaveAttribute('data-tone','neutral');
 const centers=await auth.evaluate((node,selector)=>{const other=document.querySelector(selector)!;const first=node.getBoundingClientRect(),second=other.getBoundingClientRect();return {auth:first.top+first.height/2,spam:second.top+second.height/2,authHeight:first.height,spamHeight:second.height};},'.spam-score__chip');
 expect(Math.abs(centers.auth-centers.spam)).toBeLessThanOrEqual(1);
 await auth.hover();await expect(page.getByRole('tooltip')).toContainText('DMARC not present');await page.locator('.reader__subject').hover();await auth.focus();await expect(page.getByRole('tooltip')).toContainText('DMARC not present');
 await auth.click();const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();await expect(dialog).toContainText('DMARC');await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);await expect(auth).toBeFocused();
 await page.locator('.reader__header').screenshot({path:`.orchestration/reader-badges-${browserName}.png`});writeFileSync(`.orchestration/reader-badge-centers-${browserName}.json`,JSON.stringify(centers));await test.info().attach('badge-centers',{body:Buffer.from(JSON.stringify(centers)),contentType:'application/json'});
});
