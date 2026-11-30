import {test,expect} from '@playwright/test';
import {build,preview,loadConfigFromFile,type PreviewServer} from 'vite';
import type {JmapRequest} from '../src/api/jmap-types.ts';
let server:PreviewServer,origin:string;
test.beforeAll(async({browserName})=>{
 test.setTimeout(180000);const options={outDir:`.orchestration/search-text-${browserName}`,emptyOutDir:true};const config=(await loadConfigFromFile({command:'build',mode:'production'}))!.config;
 const plugins=(config.plugins??[]).flat().filter(plugin=>!(plugin&&typeof plugin==='object'&&'name'in plugin&&['mw-boot-script','mw-asset-integrity','mw-bundle-graph'].includes(String(plugin.name))));
 if(!process.env['MW_SEARCH_TEXT_SKIP_BUILD'])await build({...config,configFile:false,logLevel:'warn',build:{...config.build,...options,rollupOptions:{}},plugins:[...plugins,{name:'search-text-fixture',transformIndexHtml:{order:'pre',handler:()=>'<html data-theme="dark"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module" src="/e2e/searchTextHarness.tsx"></script></body></html>'}}]});
 server=await preview({build:options,preview:{host:'127.0.0.1',port:0}});origin=server.resolvedUrls!.local[0]!;
});
test.afterAll(async()=>{if(!server)return;if('closeAllConnections'in server.httpServer)server.httpServer.closeAllConnections();await new Promise<void>(resolve=>server.httpServer.close(()=>resolve()));});
for(const cache of [true,false])test(`typing, replacing and rapidly resubmitting search text stays responsive with list cache ${cache}`,async({page})=>{
 test.setTimeout(45000);const queries:string[]=[],failed:string[]=[];let release=()=>{},hold=true,warming=true;const gate=new Promise<void>(resolve=>{release=resolve;});
 await page.addInitScript(()=>{Object.defineProperty(window,'SharedWorker',{value:undefined,configurable:true});Object.defineProperty(window,'BroadcastChannel',{value:undefined,configurable:true});});
 const email={id:'one',subject:'A responsive result',mailboxIds:{inbox:true},from:[{name:'Sender',email:'sender@example.test'}],to:[],receivedAt:'2026-11-28T12:00:00Z',preview:'Header',keywords:{}};
 await page.route('**/api/**',route=>new URL(route.request().url()).pathname==='/api/settings'?route.fulfill({json:{settings:Object.fromEntries(Object.entries({'mail.cache.enabled':cache,'mail.cache.preloadMessages':false,'mail.cache.persistLists':cache,'mail.cache.deltaUpdates':false}).map(([key,value])=>[key,{value,source:'global',locked:false}]))}}):route.fulfill({json:{}}));
 page.on('requestfailed',request=>{if(request.url().endsWith('/fixture-jmap'))failed.push(request.failure()?.errorText??'failed');});
 await page.route('**/fixture-jmap',async route=>{
  const request=route.request().postDataJSON()as JmapRequest,query=request.methodCalls.find(call=>call[0]==='Email/query'),text=String((query?.[1]['filter']as Record<string,unknown>|undefined)?.['text']??'');
  if(query){queries.push(text);if(hold&&text.includes('slow-owner'))await gate;}
  if(query&&warming&&text.includes('warming-query')){await route.fulfill({json:{sessionState:'s',methodResponses:[['error',{type:'serverFail',code:'searchIndexWarming',description:'Index warming',retryAfterSeconds:2},query[2]],['Email/get',{accountId:'acct1',state:'s',list:[],notFound:[]},'g']]}});return;}
  const position=Number(query?.[1]['position']??0),ids=position===0?['one']:[];
  await route.fulfill({json:{sessionState:'s',methodResponses:request.methodCalls.map(([method,,tag])=>[method,method==='Mailbox/get'?{accountId:'acct1',state:'s',list:[{id:'inbox',name:'Inbox',role:'inbox',parentId:null,sortOrder:0,totalEmails:1,unreadEmails:1}],notFound:[]}:method==='Email/query'?{accountId:'acct1',queryState:'q',position,total:1,ids}:method==='Email/get'?{accountId:'acct1',state:'s',list:ids.length?[email]:[],notFound:[]}:{list:[]},tag])}}).catch(()=>{});
 });
 try{
  await page.goto(origin);await expect(page.locator('.list__row')).toBeVisible();const input=page.getByRole('searchbox',{name:'Search mail'}),state=page.getByTestId('fixture-scope');
  const filters=page.getByTestId('search-guided-toggle'), submit=page.getByTestId('search-submit');
  await expect(filters).toBeVisible();await expect(submit).toHaveCount(0);
  const idleWidth=(await input.boundingBox())!.width;await input.focus();
  await expect(filters).toHaveCount(0);await expect.poll(async()=>(await input.boundingBox())!.width).toBeGreaterThan(idleWidth);
  await input.fill('slow-owner');await input.press('Enter');await expect.poll(()=>queries.includes('slow-owner')).toBe(true);const before=Number(await page.getByTestId('heartbeat').textContent());
  for(const value of ['»@»name»','*@*name*','from:*@*name*','subject:"unfinished','hello OR (world','latest-value']){await input.fill(value);await input.press('Enter');await expect(input).toHaveValue(value);}
  await expect(state).toContainText('latest-value in:Inbox::ready::1');await expect.poll(async()=>Number(await page.getByTestId('heartbeat').textContent())).toBeGreaterThan(before);
  await expect.poll(()=>failed.length).toBeGreaterThan(0);
  hold=false;release();await expect(state).toContainText('latest-value in:Inbox::ready::1');
  const at=queries.length;await input.fill('latest');await input.press('End');await input.pressSequentially('-typed',{delay:15});await expect(state).toContainText('latest-typed in:Inbox::ready::1');expect(queries.slice(at).filter(value=>value==='latest-typed')).toHaveLength(1);
  await input.blur();await expect(filters).toBeVisible();await expect(submit).toHaveCount(0);
  await input.fill('A');await input.press('Enter');await input.fill('B');await input.press('Enter');await input.fill('A');await input.press('Enter');await expect(state).toContainText('A in:Inbox::ready::1');await page.getByRole('button',{name:'Clear',exact:true}).click();await expect(input).toHaveValue('');await expect(state).toContainText('::ready::1');expect(queries.length).toBeLessThan(25);
  await input.fill('warming-query');await input.press('Enter');const error=page.getByRole('alert');await expect(error).toContainText(/warming|search-index-warming/);await expect(page.locator('.list__empty')).toContainText(/not available|search-results-unavailable/);await expect(state).toContainText('::ready::');
  await error.getByRole('button').click();await expect.poll(()=>queries.filter(value=>value==='warming-query').length).toBe(2);await expect(error).toBeVisible();warming=false;await error.getByRole('button').click();await expect(state).toContainText('warming-query in:Inbox::ready::1');await expect(error).toHaveCount(0);
  const count=queries.length,oversized='»'.repeat(2049);await input.fill(oversized);await input.press('Enter');await expect(input).toHaveValue(oversized);await expect(input).toHaveAttribute('aria-invalid','true');await expect(page.getByRole('alert')).toContainText(/4[,\s]?096|search-query-too-long/);expect(queries.length).toBe(count);await input.fill('recovered');await input.press('Enter');await expect(state).toContainText('recovered in:Inbox::ready::1');
 }finally{hold=false;release();await page.unrouteAll({behavior:'wait'});}
});

test('production client search cancellation preserves a concurrent mutation ACK and the shared socket',async({page})=>{
 test.setTimeout(45000);let sockets=0,closed=0,mutation=0,slow=0,releaseMutation=()=>{},releaseSearch=()=>{};
 const identity={username:'reader@example.test',accountId:'acct1',storageAuthority:'search-text-fixture-authority'},settings={settings:Object.fromEntries(Object.entries({'realtime.actions.preferWebSocket':true,'mail.cache.preloadMessages':false,'mail.cache.persistLists':false,'mail.cache.deltaUpdates':false}).map(([key,value])=>[key,{value,source:'user',locked:false}]))};
 const email={id:'one',subject:'A responsive result',mailboxIds:{inbox:true},from:[{name:'Sender',email:'sender@example.test'}],to:[],receivedAt:'2026-11-28T12:00:00Z',preview:'Header',keywords:{} as Record<string,boolean>};
 const boxes=[{id:'inbox',name:'Inbox',role:'inbox',parentId:null,sortOrder:0,totalEmails:1,unreadEmails:1}];
 const answer=(path:string,body?:string):unknown=>{
  if(path==='/api/settings')return settings;if(['/api/login','/api/me'].includes(path))return identity;
  if(path==='/jmap/session')return{capabilities:{},accounts:{acct1:{name:'Fixture',isPersonal:true,isReadOnly:false,accountCapabilities:{}}},primaryAccounts:{'urn:ietf:params:jmap:mail':'acct1'},username:identity.username,apiUrl:'/jmap/api',downloadUrl:'/d',uploadUrl:'/u',eventSourceUrl:'/e',state:'s'};
  if(path!=='/jmap/api')return{};
  const request=JSON.parse(body!)as JmapRequest;return{sessionState:'s',methodResponses:request.methodCalls.map(([method,args,tag])=>{if(method==='Email/set'){const update=args['update']as Record<string,Record<string,unknown>>;for(const patch of Object.values(update))if(patch['keywords/$seen']===true)email.keywords['$seen']=true;return[method,{accountId:'acct1',updated:{one:null}},tag];}return[method,method==='Mailbox/get'?{accountId:'acct1',state:'s',list:boxes,notFound:[]}:method==='Email/query'?{accountId:'acct1',queryState:'q',position:0,total:1,ids:['one']}:method==='Email/get'?{accountId:'acct1',state:'s',list:[email],notFound:[]}:{list:[]},tag];})};
 };
 await page.addInitScript(()=>{Object.defineProperty(window,'SharedWorker',{value:undefined,configurable:true});Object.defineProperty(window,'BroadcastChannel',{value:undefined,configurable:true});});
 await page.route('**/api/**',route=>route.fulfill({json:answer(new URL(route.request().url()).pathname,route.request().postData()??undefined)}));
 await page.route('**/jmap/session',route=>route.fulfill({json:answer('/jmap/session')}));
 await page.route('**/jmap/api',route=>route.fulfill({json:answer('/jmap/api',route.request().postData()!)}));
 await page.routeWebSocket('**/jmap/actions',socket=>{
  sockets++;socket.send(JSON.stringify({type:'ready',protocol:'mailwoman-actions-v1'}));socket.onClose(()=>{closed++;});socket.onMessage(raw=>{const frame=JSON.parse(String(raw))as{id:string;path:string;body?:string};const value=answer(frame.path,frame.body),ack=()=>socket.send(JSON.stringify({id:frame.id,status:200,headers:{'content-type':'application/json'},body:JSON.stringify(value),actionOutcome:'completed'}));
   if(frame.body){const request=JSON.parse(frame.body)as JmapRequest;if(request.methodCalls?.some(call=>call[0]==='Email/set')){mutation++;releaseMutation=ack;return;}if(request.methodCalls?.some(call=>call[0]==='Email/query'&&String((call[1]['filter']as Record<string,unknown>|undefined)?.['text']??'').includes('slow-owner'))){slow++;releaseSearch=ack;return;}}
   ack();
  });
 });
 try{
  await page.goto(`${origin}?socket`);const row=page.locator('.list__row[data-email-id="one"]');await expect(row).toBeVisible();await page.context().addCookies([{url:origin,name:'mw_csrf',value:'fixture-proof'}]);
  await row.click({modifiers:['Control']});await page.getByTestId('bulk-read').click();await expect.poll(()=>mutation).toBe(1);const baseline=sockets,baselineClosed=closed;
  const input=page.getByRole('searchbox',{name:'Search mail'});await input.fill('slow-owner');await input.press('Enter');await expect.poll(()=>slow).toBe(1);await input.fill('latest-value');await input.press('Enter');
  await expect(page.getByTestId('fixture-scope')).toContainText('latest-value in:Inbox::ready::1');expect(sockets).toBe(baseline);expect(closed).toBe(baselineClosed);
  releaseSearch();releaseMutation();await expect(page.getByTestId('toast-region')).not.toContainText('failed');await expect(page.locator('.list__row[data-email-id="one"]')).toBeVisible();
 }finally{releaseSearch();releaseMutation();}
});
