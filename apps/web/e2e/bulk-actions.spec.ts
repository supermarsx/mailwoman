import {test,expect} from '@playwright/test';
import {build,preview,loadConfigFromFile,type PreviewServer} from 'vite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import type {Email,JmapRequest} from '../src/api/jmap-types.ts';
let server:PreviewServer,origin:string;
test.beforeAll(async({browserName})=>{
 test.setTimeout(180000);const options={outDir:`.orchestration/bulk-actions-${browserName}`,emptyOutDir:true};
 const config=(await loadConfigFromFile({command:'build',mode:'production'}))!.config;
 const plugins=(config.plugins??[]).flat().filter(plugin=>!(plugin&&typeof plugin==='object'&&'name'in plugin&&['mw-boot-script','mw-asset-integrity','mw-bundle-graph'].includes(String(plugin.name))));
 if(!process.env['MW_BULK_SKIP_BUILD'])await build({...config,configFile:false,logLevel:'warn',build:{...config.build,...options,rollupOptions:{}},plugins:[...plugins,{name:'bulk-fixture',transformIndexHtml:{order:'pre',handler:()=>'<html data-theme="dark"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module" src="/e2e/bulkActionsHarness.tsx"></script></body></html>'}}]});
 server=await preview({build:options,preview:{host:'127.0.0.1',port:0}});origin=server.resolvedUrls!.local[0]!;
});
test.afterAll(async()=>{if(!server)return;if('closeAllConnections'in server.httpServer)server.httpServer.closeAllConnections();await new Promise<void>(resolve=>server.httpServer.close(()=>resolve()));});
test('real search Ctrl+A keeps offscreen targets, reader text selection wins when hovered, and All delete confirms the exact query',async({page})=>{
 test.setTimeout(90000);
 const emails=new Map<string,Email>(Array.from({length:125},(_,index)=>[`m${index}`,{id:`m${index}`,subject:`${index<75?'Project':'Other'} ${index}`,mailboxIds:{inbox:true},from:[{name:'Morgan',email:'morgan@example.test'}],to:[],receivedAt:new Date(Date.UTC(2026,10,28)-index*1000).toISOString(),preview:'List preview',keywords:{}}]));
 const writes:{ids:string[];patch:Record<string,unknown>}[]=[],positions:number[]=[];
 await page.addInitScript(()=>{Object.defineProperty(window,'SharedWorker',{value:undefined,configurable:true});Object.defineProperty(window,'BroadcastChannel',{value:undefined,configurable:true});});
 await page.route('**/api/**',route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/api/settings')return route.fulfill({json:{settings:Object.fromEntries(Object.entries({'mail.cache.preloadMessages':false,'mail.bulkActions':['quick:archive','quick:read','more:all-delete'],'mail.selectAllMode':'context','mail.selectAllPreferHovered':true}).map(([key,value])=>[key,{value,source:'global',locked:true}]))}});
  if(path==='/api/rc/policy')return route.fulfill({json:{mode:'block',trackers:true,cleanLinks:true,allowDirect:false,locked:{}}});
  if(path==='/api/remote-images/grants')return route.fulfill({json:{list:[]}});
  return route.fulfill({json:{}});
 });
 const handler=readFileSync('../../crates/mw-server/src/reader-address-handler.js','utf8').replace(/\r\n?/g,'\n');
 const bridge=readFileSync('../../crates/mw-server/src/remote-frame.js','utf8').replace(/\r\n?/g,'\n').replace('__MW_PARENT_ORIGIN__','null').replace('__MW_ADDRESS_HANDLER_SOURCE__',JSON.stringify(handler)).replace('__MW_ADDRESS_HANDLER_HASH__',JSON.stringify(createHash('sha256').update(handler).digest('base64')));
 await page.route('**/api/rc/frame*',route=>route.fulfill({contentType:'text/html',body:`<!doctype html><html><head><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}</style></head><body><script>${bridge}</script></body></html>`}));
 const matches=(message:Email,value:Record<string,unknown>):boolean=>value['operator']==='AND'?(value['conditions']as Record<string,unknown>[]).every(condition=>matches(message,condition)):(!value['inMailbox']||!!message.mailboxIds[String(value['inMailbox'])])&&(!value['text']||message.subject!.includes(String(value['text'])));
 await page.route('**/fixture-jmap',async route=>{
  const request=route.request().postDataJSON()as JmapRequest;let ids:string[]=[];
  const responses=request.methodCalls.map(([method,args,tag])=>{
   let result:Record<string,unknown>={list:[]};
   if(method==='Mailbox/get')result={accountId:'acct1',state:'s',list:['inbox','archive','trash','junk'].map((role,index)=>({id:role,name:role,parentId:null,role,sortOrder:index,totalEmails:125,unreadEmails:125})),notFound:[]};
   if(method==='Email/query'){const all=[...emails.values()].filter(message=>matches(message,(args['filter']as Record<string,unknown>)??{})),position=Number(args['position']??0);positions.push(position);ids=all.slice(position,position+Number(args['limit']??50)).map(message=>message.id);result={accountId:'acct1',queryState:'q',position,total:all.length,ids};}
   if(method==='Email/get'){const requested=Array.isArray(args['ids'])?args['ids']as string[]:ids;result={accountId:'acct1',state:'s',list:requested.flatMap(id=>{const message=emails.get(id);return message?[args['fetchHTMLBodyValues']?{...message,htmlBody:[{partId:'body',blobId:'body',size:100,type:'text/html'}],bodyValues:{body:{value:'<p>Full message body selection starts here.</p><p>Every paragraph belongs in the selection.</p>'}}}:message]:[];}),notFound:[]};}
   if(method==='Email/set'){const updated:Record<string,null>={};for(const[id,patch]of Object.entries(args['update']as Record<string,Record<string,unknown>>??{})){writes.push({ids:[id],patch});const message=emails.get(id)!;if(patch['mailboxIds'])message.mailboxIds=patch['mailboxIds']as Record<string,boolean>;for(const[key,value]of Object.entries(patch))if(key.startsWith('keywords/')){message.keywords??={};if(value===null)delete message.keywords[key.slice(9)];else message.keywords[key.slice(9)]=value===true;}updated[id]=null;}result={accountId:'acct1',oldState:'s',newState:'s',updated};}
   return[method,result,tag];
  });await route.fulfill({json:{sessionState:'s',methodResponses:responses}});
 });
 await page.goto(origin);const row=page.locator('.list__row[data-email-id="m0"]');await expect(row).toBeVisible();
 await row.click();const body=page.frameLocator('iframe.reader__frame').frameLocator('iframe').locator('body');await expect(body).toContainText('Full message body');await expect(page.locator('iframe.reader__frame')).toHaveAttribute('aria-hidden','false');
 await row.focus();await page.locator('.reader').hover();await page.keyboard.press('Control+a');
 await expect.poll(()=>body.evaluate(()=>getSelection()?.toString())).toContain('Every paragraph belongs');await expect(page.getByTestId('bulk-count')).toHaveCount(0);
 await row.hover();await body.click();await row.hover();await page.keyboard.press('Control+a');
 await expect(page.getByTestId('bulk-count')).toContainText('125');
 await page.getByTestId('bulk-read').click();await expect.poll(()=>new Set(writes.filter(entry=>entry.patch['keywords/$seen']===true).flatMap(entry=>entry.ids)).size).toBe(125);
 await page.getByTestId('bulk-clear').click();
 const search=page.locator('input[type="search"]').first();await search.fill('Project');await search.press('Enter');await expect(page.getByTestId('fixture-scope')).toContainText('::ready::75');
 await search.press('Control+a');await expect(search).toHaveJSProperty('selectionStart',0);await expect(search).toHaveJSProperty('selectionEnd',7);await expect(page.getByTestId('bulk-count')).toHaveCount(0);
 const project=page.locator('.list__row[data-email-id="m0"]');await project.click({modifiers:['Control']});
 await page.getByTestId('bulk-more').click();await page.getByRole('menuitem',{name:'Delete all matching messages'}).click();
 const dialog=page.getByRole('alertdialog');await expect(dialog).toContainText('75');expect(writes.some(entry=>entry.patch['mailboxIds'])).toBe(false);await dialog.getByRole('button',{name:/75/}).click({timeout:10000});
 await expect.poll(()=>new Set(writes.filter(entry=>(entry.patch['mailboxIds']as Record<string,boolean>|undefined)?.['trash']).flatMap(entry=>entry.ids)).size).toBe(75);
 expect([...emails.values()].filter(message=>message.subject!.startsWith('Other')).every(message=>message.mailboxIds['inbox'])).toBe(true);expect(positions.some(position=>position>=50)).toBe(true);
});
