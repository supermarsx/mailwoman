import {test,expect,type Page} from '@playwright/test';
import {build,preview,loadConfigFromFile,type PreviewServer} from 'vite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import type {JmapRequest} from '../src/api/jmap-types.ts';

let server:PreviewServer,origin:string;
test.beforeAll(async({browserName})=>{
 test.setTimeout(180000);
 const options={outDir:`.orchestration/remote-image-reader-${browserName}`,emptyOutDir:true};
 const config=(await loadConfigFromFile({command:'build',mode:'production'}))!.config;
 const plugins=(config.plugins??[]).flat().filter(plugin=>!(plugin&&typeof plugin==='object'&&'name' in plugin&&['mw-boot-script','mw-asset-integrity','mw-bundle-graph'].includes(String(plugin.name))));
 if(!process.env['MW_REMOTE_IMAGE_SKIP_BUILD'])await build({...config,configFile:false,logLevel:'warn',build:{...config.build,...options,rollupOptions:{}},plugins:[...plugins,{name:'remote-image-reader-fixture',transformIndexHtml:{order:'pre',handler:()=>'<html data-theme="dark"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module" src="/e2e/remote-image-readerHarness.tsx"></script></body></html>'}}]});
 server=await preview({build:options,preview:{host:'127.0.0.1',port:0}});origin=server.resolvedUrls!.local[0]!;
});
test.afterAll(async()=>{if(!server)return;if('closeAllConnections' in server.httpServer)server.httpServer.closeAllConnections();await new Promise<void>(resolve=>server.httpServer.close(()=>resolve()));});

async function routeReaderFrame(page: Page): Promise<void> {
 const handler=readFileSync('../../crates/mw-server/src/reader-address-handler.js','utf8').replace(/\r\n?/g,'\n');
 const bridge=readFileSync('../../crates/mw-server/src/remote-frame.js','utf8').replace(/\r\n?/g,'\n').replace('__MW_PARENT_ORIGIN__','null').replace('__MW_ADDRESS_HANDLER_SOURCE__',JSON.stringify(handler)).replace('__MW_ADDRESS_HANDLER_HASH__',JSON.stringify(createHash('sha256').update(handler).digest('base64')));
 await page.route('**/api/rc/frame*',route=>route.fulfill({contentType:'text/html',body:`<!doctype html><html><head><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}</style></head><body><script>${bridge}</script></body></html>`}));
}

for(const cacheEnabled of [true,false])test(`rapid message navigation avoids duplicate loads and honors zero retries with image cache ${cacheEnabled}`,async({page})=>{
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
 const batches:string[]=[],imageRequests=new Map<string,number>(),frames:string[]=[];let blockedRequests=0;
 let releaseSigning!:()=>void;
 const signingGate=new Promise<void>(resolve=>{releaseSigning=resolve;});
 await page.route('https://blocked.example.test/**',route=>{blockedRequests++;return route.abort();});
 await page.addInitScript(()=>addEventListener('message',event=>{const data=event.data;if(data?.type==='mw-reader-frame'){const html=String(data.html??'');let hash=0;for(let i=0;i<html.length;i++)hash=(hash*31+html.charCodeAt(i))|0;console.debug('IMAGE_FRAME_TRACE',JSON.stringify({revision:data.revision,swap:data.swap,body:/m[0-2] image/.exec(html)?.[0],size:html.length,hash}));}}));
 page.on('console',message=>{if(message.text().startsWith('IMAGE_FRAME_TRACE'))frames.push(message.text());});
 try{
 const messages=Array.from({length:3},(_,index)=>({id:`m${index}`,subject:`Image burst ${index}`,mailboxIds:{inbox:true},from:[{name:'Sender',email:'sender@example.test'}],to:[],receivedAt:'2026-11-28T10:00:00Z',preview:'Image fixture',keywords:{},hasAttachment:false}));
 await page.route('**/api/**',async route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/api/rc/batch'){batches.push(path);return route.fulfill({json:{results:[]}});}
  if(path==='/api/rc/policy')return route.fulfill({json:{mode:'proxy',trackers:true,cleanLinks:true,allowDirect:false,bodyImageCacheEnabled:cacheEnabled,imageRetryAttempts:0,locked:{mode:false,trackers:false,cleanLinks:false}}});
  if(path==='/api/rc/sign'){const data=route.request().postDataJSON() as {emailId:string;urls:string[]};if(data.emailId==='m0')await signingGate;return route.fulfill({json:{images:data.urls.filter(url=>new URL(url).hostname==='images.example.test').map(url=>({url,src:`/api/rc/i/${url.split('/').at(-1)}`})),parts:[],files:[],refused:data.urls.filter(url=>new URL(url).hostname==='blocked.example.test').map(url=>({url,reason:'blocked_host'}))}});}
  if(path.startsWith('/api/rc/i/')){imageRequests.set(path,(imageRequests.get(path)??0)+1);if(path.endsWith('-7'))return route.fulfill({status:503,body:'Image proxy busy'});return route.fulfill({contentType:'image/png',headers:{'cache-control':'private, no-store','cross-origin-resource-policy':'cross-origin'},body:png});}
  if(path==='/api/rc/stats')return route.fulfill({json:{decodedTrackersReplaced:0,limited:false,windowSecs:3600,imagesLoaded:7,imagesFailed:1}});
  if(path==='/api/remote-images/grants')return route.fulfill({json:{list:[]}});
  if(path==='/api/settings')return route.fulfill({json:{settings:{'mail.cache.preloadMessages':{value:false,source:'user',locked:false}}}});
  return route.fulfill({json:{}});
 });
 await routeReaderFrame(page);
 await page.route('**/fixture-jmap',route=>{
  const request=route.request().postDataJSON() as JmapRequest;
  return route.fulfill({json:{sessionState:'s',methodResponses:request.methodCalls.map(([method,args,tag])=>[method,method==='Mailbox/get'?{accountId:'acct1',state:'s',list:[{id:'inbox',name:'Inbox',role:'inbox',parentId:null,sortOrder:0,totalEmails:3,unreadEmails:3}],notFound:[]}:method==='Email/query'?{accountId:'acct1',queryState:'q',position:0,total:3,ids:messages.map(message=>message.id)}:method==='Email/get'?{accountId:'acct1',state:'s',list:messages.filter(message=>!Array.isArray(args['ids'])||args['ids'].includes(message.id)).map(message=>args['fetchHTMLBodyValues']?{...message,htmlBody:[{partId:'body',blobId:'body-blob',size:100,type:'text/html'}],bodyValues:{body:{value:`<p>Body for ${message.id}</p>`+Array.from({length:8},(_,index)=>index===0?`<img alt="${message.id} image 0" width="40" height="40" src="https://blocked.example.test/${message.id}-fallback" srcset="https://blocked.example.test/${message.id}-fallback 1x, https://images.example.test/${message.id}-0 2x">`:`<img alt="${message.id} image ${index}" width="40" height="40" src="https://images.example.test/${message.id}-${index}">`).join('')}}}:message),notFound:[]}:{list:[]},tag])}});
 });
 await page.goto(origin);await page.getByText('Image burst 0',{exact:true}).click();
 const body=page.frameLocator('iframe.reader__frame').frameLocator('iframe');
 await expect(page.locator('.reader__content')).toHaveAttribute('aria-busy','false');
 await expect(body.getByText('Body for m0')).toBeVisible();
 await expect(body.getByRole('img',{name:'m0 image 1'})).toBeVisible();
 expect(imageRequests.size).toBe(0);
 releaseSigning();
 const images=()=>body.locator('img');
 await expect.poll(()=>images().evaluateAll(nodes=>nodes.filter(node=>(node as HTMLImageElement).naturalWidth>0).length).catch(()=>0)).toBe(7);
 const first=page.frameLocator('iframe.reader__frame').frameLocator('iframe').getByAltText('m0 image 0');await expect(first).toHaveAttribute('src',/\/api\/rc\/i\/m0-0/);await expect(first).not.toHaveAttribute('data-mw-ph',/.+/);expect(blockedRequests).toBe(0);
 const failedImage=body.getByAltText('m0 image 7');
 await expect(failedImage).toHaveAttribute('data-mw-image-state','error');
 await failedImage.hover();
 await expect(body.getByRole('tooltip')).toContainText('Images linked to trackers may stay blocked even when remote images are allowed.');
 await page.getByText('Image burst 1',{exact:true}).click();await page.getByText('Image burst 2',{exact:true}).click();
 await expect.poll(()=>images().evaluateAll(nodes=>nodes.filter(node=>(node as HTMLImageElement).naturalWidth>0&&node.getAttribute('alt')?.startsWith('m2')).length).catch(()=>0)).toBe(7);
 expect(batches).toEqual([]);expect(imageRequests.size).toBeGreaterThanOrEqual(16);expect([...imageRequests.entries()].filter(([,count])=>count>1)).toEqual([]);
 await page.waitForTimeout(1500);expect(blockedRequests).toBe(0);expect(batches).toEqual([]);expect([...imageRequests.entries()].filter(([,count])=>count>1)).toEqual([]);
 }finally{releaseSigning();await test.info().attach('image-loads',{body:Buffer.from(JSON.stringify({batches,frames,imageRequests:[...imageRequests]},null,2)),contentType:'application/json'});}
});

test('delivery report scrolls independently and its compact header resets when everything fits', async ({page}) => {
  await page.setViewportSize({width: 1100, height: 480});
  const message = {id: 'report', blobId: 'report-blob', subject: 'Undelivered mail', mailboxIds: {inbox: true},
    from: [{name: 'Mail delivery', email: 'postmaster@example.test'}], to: [{email: 'reader@example.test'}],
    receivedAt: '2026-11-28T10:00:00Z', preview: 'A recipient could not be reached.', keywords: {},
    htmlBody: [{partId: 'body', blobId: 'body-blob', size: 100, type: 'text/html'}],
    bodyValues: {body: {value: '<p>A recipient could not be reached.</p>'}}, hasAttachment: false};
  const report = {reportingMta: 'mx.example.test', envelopeId: null, arrivalDate: null,
    recipients: Array.from({length: 4}, (_, index) => ({finalRecipient: `missing-${index}@example.test`, addressType: 'rfc822',
      originalRecipient: null, action: 'failed', status: '5.1.1', diagnostic: 'Recipient missing', remoteMta: null, lastAttempt: null, retryUntil: null}))};
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/rc/policy') return route.fulfill({json: {mode: 'proxy', trackers: true, cleanLinks: true, allowDirect: false, locked: {mode: false, trackers: false, cleanLinks: false}}});
    if (path === '/api/mail/delivery-status') return route.fulfill({json: {report}});
    return route.fulfill({json: {}});
  });
  await page.route('**/d', route => route.fulfill({contentType: 'message/rfc822', body: 'Content-Type: multipart/report; report-type=delivery-status\r\n\r\nDelivery report'}));
  await routeReaderFrame(page);
  await page.route('**/fixture-jmap', route => {
    const request = route.request().postDataJSON() as JmapRequest;
    return route.fulfill({json: {sessionState: 's', methodResponses: request.methodCalls.map(([method, , tag]) => [method,
      method === 'Mailbox/get' ? {accountId: 'acct1', state: 's', list: [{id: 'inbox', name: 'Inbox', role: 'inbox', parentId: null, sortOrder: 0, totalEmails: 1, unreadEmails: 1}], notFound: []}
      : method === 'Email/query' ? {accountId: 'acct1', queryState: 'q', position: 0, total: 1, ids: [message.id]}
      : method === 'Email/get' ? {accountId: 'acct1', state: 's', list: [message], notFound: []} : {list: []}, tag])}});
  });

  await page.goto(origin);
  await page.getByText(message.subject, {exact: true}).click();
  const reader = page.locator('.reader--open');
  const status = reader.getByRole('region', {name: 'Delivery status report'});
  const header = reader.getByTestId('reader-header-details');
  await expect(status).toBeVisible();
  await expect(reader.locator('.reader__header .delivery-status')).toHaveCount(0);
  await reader.evaluate(node => { node.scrollTop = 90; });
  await expect(header).toBeHidden();
  await expect(status).toBeVisible();

  await page.setViewportSize({width: 1100, height: 1800});
  await expect.poll(() => reader.evaluate(node => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(1);
  await expect(header).toBeVisible();
});
