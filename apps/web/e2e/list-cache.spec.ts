import {test,expect} from '@playwright/test';
import {build,preview,loadConfigFromFile,type PreviewServer} from 'vite';
import type {JmapRequest} from '../src/api/jmap-types.ts';

let server:PreviewServer,origin:string;
test.beforeAll(async({browserName})=>{
 test.setTimeout(180000);
 const options={outDir:`.orchestration/list-cache-${browserName}`,emptyOutDir:true};
 const config=(await loadConfigFromFile({command:'build',mode:'production'}))!.config;
 const plugins=(config.plugins??[]).flat().filter(plugin=>!(plugin&&typeof plugin==='object'&&'name' in plugin&&['mw-boot-script','mw-asset-integrity','mw-bundle-graph'].includes(String(plugin.name))));
 if(!process.env['MW_LIST_CACHE_SKIP_BUILD'])await build({...config,configFile:false,logLevel:'warn',build:{...config.build,...options,rollupOptions:{}},plugins:[...plugins,{name:'list-cache-fixture',transformIndexHtml:{order:'pre',handler:()=>'<html data-theme="dark"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module" src="/e2e/listCacheHarness.tsx"></script></body></html>'}}]});
 server=await preview({build:options,preview:{host:'127.0.0.1',port:0}});origin=server.resolvedUrls!.local[0]!;
});
test.afterAll(async()=>{if(!server)return;if('closeAllConnections' in server.httpServer)server.httpServer.closeAllConnections();await new Promise<void>(resolve=>server.httpServer.close(()=>resolve()));});


async function rows(page:import('@playwright/test').Page){return page.evaluate(async()=>{if(!(await indexedDB.databases()).some(database=>database.name==='mailwoman-mail-cache'))return [];const database=await new Promise<IDBDatabase>((resolve,reject)=>{const request=indexedDB.open('mailwoman-mail-cache');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});try{return await new Promise<{kind:string;key:string;savedAt:number}[]>((resolve,reject)=>{const request=database.transaction('entries').objectStore('entries').getAll();request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}finally{database.close();}});}
test('encrypted lists survive reload, paint before delta, fetch changed headers and obey per-user disable',async({page})=>{
 test.setTimeout(60000);let phase=1,fullQueries=0,deltaQueries=0,persist=true,delta=true,release=()=>{};const gets:string[][]=[];
 const gate=new Promise<void>(resolve=>{release=resolve;});
 const messages=[{id:'m1',subject:'Initial subject',mailboxIds:{inbox:true},from:[{email:'sender@example.test'}],to:[],receivedAt:'2026-11-28T10:00:00Z',preview:'Private preview text',keywords:{},hasAttachment:false},{id:'m2',subject:'Unchanged subject',mailboxIds:{inbox:true},from:[{email:'sender@example.test'}],to:[],receivedAt:'2026-11-28T09:00:00Z',preview:'Private second preview',keywords:{},hasAttachment:false}];
 await page.route('**/api/**',route=>route.fulfill({json:route.request().url().includes('/settings')?{settings:{'mail.cache.prefetchEnabled':{value:false,source:'user',locked:false},'mail.cache.persistLists':{value:persist,source:'user',locked:false},'mail.cache.deltaUpdates':{value:delta,source:'user',locked:false}}}:{}}));
 await page.route('**/fixture-jmap',async route=>{
  const request=route.request().postDataJSON() as JmapRequest,responses=[];
  for(const [method,args,tag] of request.methodCalls){
   let value:unknown={state:'s',list:[]};const state=phase===1?'1':'2';
   if(method==='Mailbox/get')value={accountId:'acct1',state:'b1',notFound:[],list:[{id:'inbox',name:'Inbox',role:'inbox',parentId:null,sortOrder:0,totalEmails:2,unreadEmails:2}]};
   if(method==='Email/query'){fullQueries++;value={accountId:'acct1',queryState:`q${state}`,canCalculateChanges:true,position:0,total:2,ids:['m1','m2']};}
   if(method==='Email/queryChanges'){deltaQueries++;if(phase===2)await gate;value={accountId:'acct1',oldQueryState:args['sinceQueryState'],newQueryState:'q2',removed:[],added:[],total:2};}
   if(method==='Email/changes')value={accountId:'acct1',oldState:args['sinceState'],newState:'e2',created:[],updated:['m1'],destroyed:[],hasMoreChanges:false};
   if(method==='Email/get'){const ids=(args['ids']??['m1','m2']) as string[];if(phase>1)gets.push(ids);value={accountId:'acct1',state:`e${state}`,list:messages.filter(message=>ids.includes(message.id)).map(message=>phase>1&&message.id==='m1'?{...message,subject:'Updated subject'}:message),notFound:[]};}
   responses.push([method,value,tag]);
  }
  await route.fulfill({json:{sessionState:'s',methodResponses:responses}});
 });
 await page.goto(origin);await expect(page.getByText('Initial subject',{exact:true})).toBeVisible();
 await expect.poll(async()=>(await rows(page)).filter(row=>row.kind==='mailbox').length).toBeGreaterThan(0);
 const saved=await rows(page);expect(saved.every(row=>/^[a-f0-9]{64}$/.test(row.key))).toBe(true);expect(JSON.stringify(saved)).not.toContain('Private preview text');
 phase=2;fullQueries=0;await page.reload();
 await expect(page.getByText('Initial subject',{exact:true})).toBeVisible();await expect.poll(()=>deltaQueries).toBe(1);expect(fullQueries).toBe(0);
 release();await expect(page.getByText('Updated subject',{exact:true})).toBeVisible();await expect(page.getByText('Unchanged subject',{exact:true})).toBeVisible();expect(gets).toEqual([['m1']]);expect(fullQueries).toBe(0);
 delta=false;await page.getByRole('button',{name:'Refresh cache settings'}).click();await page.waitForTimeout(150);await page.getByRole('button',{name:'Open Inbox'}).click();await expect.poll(()=>fullQueries).toBe(1);
 persist=false;await page.getByRole('button',{name:'Refresh cache settings'}).click();await expect.poll(async()=>(await rows(page)).filter(row=>row.kind==='mailbox').length).toBe(0);
 fullQueries=0;await page.reload();await expect(page.getByText('Updated subject',{exact:true})).toBeVisible();expect(fullQueries).toBe(1);expect((await rows(page)).filter(row=>row.kind==='mailbox')).toHaveLength(0);
});

test('legacy snapshots preserve their original saved time across LRU reads',async({page})=>{
 test.setTimeout(60000);
 await page.route('**/api/**',route=>route.fulfill({json:route.request().url().includes('/settings')?{settings:{'mail.cache.prefetchEnabled':{value:false,source:'user',locked:false}}}:{}}));
 await page.route('**/fixture-jmap',route=>{const request=route.request().postDataJSON() as JmapRequest;return route.fulfill({json:{sessionState:'s',methodResponses:request.methodCalls.map(([method,,tag])=>[method,method==='Mailbox/get'?{accountId:'acct1',state:'b',list:[{id:'inbox',name:'Inbox',role:'inbox',parentId:null,sortOrder:0,totalEmails:0,unreadEmails:0}],notFound:[]}:method==='Email/query'?{accountId:'acct1',queryState:'q',canCalculateChanges:true,position:0,total:0,ids:[]}:method==='Email/get'?{accountId:'acct1',state:'e',list:[],notFound:[]}:{state:'s',list:[]},tag])}});});
 await page.goto(origin);await expect(page.getByRole('button',{name:'Open Inbox'})).toBeVisible();
 await expect.poll(async()=>{try{await page.evaluate(()=>((window as unknown as {listCacheProbe:{put:()=>Promise<void>}}).listCacheProbe.put()));return true;}catch{return false;}}).toBe(true);
 const at=await page.evaluate(async()=>{const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('legacy-fixture-list'))),byte=>byte.toString(16).padStart(2,'0')).join('');const database=await new Promise<IDBDatabase>(resolve=>{const request=indexedDB.open('mailwoman-mail-cache');request.onsuccess=()=>resolve(request.result);});const transaction=database.transaction('entries','readwrite'),store=transaction.objectStore('entries');const entries=await new Promise<{key:string;at:number;savedAt?:number}[]>(resolve=>{const request=store.getAll();request.onsuccess=()=>resolve(request.result);});const entry=entries.find(row=>row.key===hash)!;const at=entry.at;delete entry.savedAt;store.put(entry);await new Promise<void>(resolve=>{transaction.oncomplete=()=>resolve();});database.close();return at;});
 const unexpected:string[]=[];page.on('request',request=>{if(request.url().includes('unwanted.invalid'))unexpected.push(request.url());});
 expect(await page.evaluate(()=>((window as unknown as {listCacheProbe:{planBody:()=>Promise<string[]>}}).listCacheProbe.planBody()))).toEqual(['work']);
 expect(await page.evaluate(()=>(window as unknown as {bodyRuleScriptRan?:boolean}).bodyRuleScriptRan)).toBeUndefined();await page.waitForTimeout(100);expect(unexpected).toEqual([]);
 await page.clock.setFixedTime(at+5000);expect(await page.evaluate(()=>((window as unknown as {listCacheProbe:{get:()=>Promise<unknown>}}).listCacheProbe.get()))).toEqual({marker:'legacy'});
 await page.clock.setFixedTime(at+11000);expect(await page.evaluate(()=>((window as unknown as {listCacheProbe:{get:()=>Promise<unknown>}}).listCacheProbe.get()))).toBeUndefined();
});
