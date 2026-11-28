import {test,expect} from '@playwright/test';
import {build,preview,loadConfigFromFile,type PreviewServer} from 'vite';
let server:PreviewServer,origin:string;
test.beforeAll(async({browserName})=>{
 test.setTimeout(180000);
 const options={outDir:`.orchestration/assistant-${browserName}`,emptyOutDir:true};
 const config=(await loadConfigFromFile({command:'build',mode:'production'}))!.config;
 const plugins=(config.plugins??[]).flat().filter(plugin=>!(plugin&&typeof plugin==='object'&&'name' in plugin&&['mw-boot-script','mw-asset-integrity','mw-bundle-graph'].includes(String(plugin.name))));
 await build({...config,configFile:false,logLevel:'warn',build:{...config.build,...options,rollupOptions:{}},plugins:[...plugins,{name:'assistant-fixture',transformIndexHtml:{order:'pre',handler:()=>'<html data-theme="dark"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module" src="/e2e/assistantHarness.tsx"></script></body></html>'}}]});
 server=await preview({build:options,preview:{host:'127.0.0.1',port:0}});origin=server.resolvedUrls!.local[0]!;
});
test.afterAll(async()=>{if(!server)return;if('closeAllConnections' in server.httpServer)server.httpServer.closeAllConnections();await new Promise<void>(resolve=>server.httpServer.close(()=>resolve()));});
test('assistant shares only selected previews and applies typed actions after confirmation',async({page,browserName})=>{
 const invocations:Record<string,unknown>[]=[],actions:unknown[]=[],writes:unknown[]=[];
 const values:Record<string,unknown>={'assistant.enabled':true,'assistant.instructions':'Keep answers concise.','assistant.contextLimit':10,'assistant.historyLimit':12,'assistant.includeMessageContext':true,'assistant.allowSearch':true,'assistant.allowArchive':true,'assistant.allowSettings':true,'assistant.allowIndexing':false,'assistant.allowTriggers':false,'assistant.archiveInstructions':'Keep projects together.','assistant.archiveRules':[],'assistant.triggers':[],'reader.zoom':100};
 await page.route('**/api/settings**',route=>{
  const request=route.request();if(request.method()==='PUT'){const key=decodeURIComponent(new URL(request.url()).pathname.split('/').at(-1)!);const value=(request.postDataJSON() as {value:unknown}).value;values[key]=value;writes.push({key,value});return route.fulfill({json:{value,source:'user',locked:false}});}
  return route.fulfill({json:{settings:Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value,source:'user',locked:false}]))}});
 });
 await page.route('**/api/assist/invoke',route=>{invocations.push(route.request().postDataJSON() as Record<string,unknown>);return route.fulfill({json:{text:'Here is a suggested action.',disclosure:{endpoint_host:'provider.test',sent:['message previews'],withheld:[]},actions:[{id:'a1',tool:'mail.archive',summary:'Archive Phoenix budget',would_send:false,arguments:{ids:['m1']}}]}});});
 await page.route('**/fixture-action',route=>{actions.push(route.request().postDataJSON());return route.fulfill({json:{ok:true}});});
 await page.goto(origin);await expect(page.getByRole('heading',{name:'AI assistant'})).toBeVisible();
 await page.getByLabel('Message the AI assistant').fill('Archive this project email');await page.getByLabel('Message the AI assistant').press('Enter');
 await expect(page.getByTestId('proposed-action')).toBeVisible();expect(actions).toHaveLength(0);
 const input=invocations[0]!['input'] as {prompt:string;context:{text:string}[]};expect(input.prompt).toContain('Keep answers concise.');expect(input.context).toHaveLength(1);expect(input.context[0]!.text).toContain('Phoenix budget');expect(JSON.stringify(input)).not.toContain('Personal receipt');
 await page.getByRole('button',{name:'Review',exact:true}).click();const dialog=page.getByRole('alertdialog');await expect(dialog).toContainText('mail.archive');await expect(dialog).toContainText('m1');expect(actions).toHaveLength(0);await dialog.screenshot({path:`.orchestration/assistant-review-${browserName}.png`});await dialog.getByRole('button',{name:'Confirm action',exact:true}).click();await expect.poll(()=>actions.length).toBe(1);
 await page.getByRole('button',{name:'Continue with these results'}).click();await expect.poll(()=>invocations.length).toBe(2);await expect(page.getByTestId('proposed-action')).toHaveCount(2);expect(actions).toHaveLength(1);
 await page.screenshot({path:`.orchestration/assistant-workspace-${browserName}-dark.png`,fullPage:true});
 await page.getByRole('button',{name:'Toggle preferences'}).click();await expect(page.getByLabel('Allow rebuilding my search index')).not.toBeChecked();
 await page.getByRole('tab',{name:'Archiving policies',exact:true}).click();await page.getByRole('button',{name:'Add archiving rule'}).click();await page.getByLabel('Instructions',{exact:true}).first().fill('Use folders for the project mentioned in the preview.');await page.getByRole('button',{name:'Save rules',exact:true}).first().click();await expect.poll(()=>writes.length).toBe(1);expect(writes[0]).toMatchObject({key:'assistant.archiveRules',value:[{enabled:false,match:'all'}]});
 await page.screenshot({path:`.orchestration/assistant-settings-${browserName}-dark.png`,fullPage:true});
 await page.evaluate(()=>{document.documentElement.dataset['theme']='light';});await page.screenshot({path:`.orchestration/assistant-settings-${browserName}-light.png`,fullPage:true});
});

test('incoming triggers respect cooldown, settings proposals require review, and permission grants cannot be self-modified',async({page})=>{
 const writes:unknown[]=[],invocations:unknown[]=[];
 const rule={id:'recap',enabled:true,name:'Recap',event:'incoming',prompt:'Recap the incoming messages.',cooldownMinutes:30};
 const values:Record<string,unknown>={'assistant.enabled':true,'assistant.includeMessageContext':true,'assistant.allowArchive':false,'assistant.allowSettings':true,'assistant.allowTriggers':true,'assistant.triggers':[rule],'assistant.archiveRules':[],'reader.zoom':100};
 await page.route('**/api/settings**',route=>{const request=route.request();if(request.method()==='PUT'){const key=decodeURIComponent(new URL(request.url()).pathname.split('/').at(-1)!);const value=(request.postDataJSON() as {value:unknown}).value;values[key]=value;writes.push({key,value});return route.fulfill({json:{value,source:'user',locked:false}});}return route.fulfill({json:{settings:Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value,source:'user',locked:key==='assistant.allowArchive'||key==='assistant.archiveRules'}]))}});});
 await page.route('**/api/assist/invoke',route=>{invocations.push(route.request().postDataJSON());return route.fulfill({json:{text:'Try increasing your reading zoom.',disclosure:{endpoint_host:'provider.test',sent:['selected previews'],withheld:[]},actions:[{id:'bad',tool:'settings.set',summary:'Grant myself archive access',would_send:false,arguments:{key:'assistant.allowArchive',value:true}},{id:'good',tool:'settings.set',summary:'Use 250% reader zoom',would_send:false,arguments:{key:'reader.zoom',value:250}}]}});});
 await page.goto(origin);await expect(page.getByRole('heading',{name:'AI assistant'})).toBeVisible();
 await page.getByRole('button',{name:'Simulate incoming mail'}).click();await expect.poll(()=>invocations.length).toBe(1);await expect(page.getByTestId('proposed-action')).toHaveCount(2);expect(writes).toHaveLength(0);
 await page.getByTestId('proposed-action').first().getByRole('button',{name:'Review',exact:true}).click();await expect(page.getByRole('alertdialog')).toHaveCount(0);await expect(page.getByRole('status')).toContainText('unavailable');expect(writes).toHaveLength(0);
 await page.getByTestId('proposed-action').nth(1).getByRole('button',{name:'Review',exact:true}).click();const dialog=page.getByRole('alertdialog');await expect(dialog).toContainText('Current value: 100');await expect(dialog).toContainText('New value: 250');expect(writes).toHaveLength(0);await dialog.getByRole('button',{name:'Confirm action'}).click();await expect.poll(()=>writes.length).toBe(1);expect(writes[0]).toEqual({key:'reader.zoom',value:250});
 await page.getByRole('button',{name:'Simulate incoming mail'}).click();await page.getByRole('button',{name:'Run Recap',exact:true}).click();await expect(page.getByRole('status')).toContainText('minimum interval');expect(invocations).toHaveLength(1);
 await page.getByRole('button',{name:'Toggle preferences'}).click();await expect(page.getByLabel('Allow archive proposals and AI Smart Archive')).toBeDisabled();await page.getByRole('tab',{name:'Archiving policies',exact:true}).click();await expect(page.getByRole('button',{name:'Add archiving rule'})).toBeDisabled();
});

test('private chats retain independent histories and a floating chat accepts real form submissions',async({page})=>{
 const requests:string[]=[];
 const values={'assistant.enabled':true,'assistant.chatHistory':true,'assistant.allowFloating':true,'assistant.streaming':true};
 await page.route('**/api/settings**',route=>route.fulfill({json:{settings:Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value,source:'user',locked:false}]))}}));
 await page.route('**/api/assist/invoke',route=>{const body=route.request().postDataJSON() as {input:{prompt:string}};requests.push(body.input.prompt);return route.fulfill({json:{text:`Response ${requests.length}`,disclosure:{endpoint_host:'provider.test',sent:[],withheld:[]},actions:[]}});});
 await page.goto(origin);const input=()=>page.getByRole('textbox',{name:'Message the AI assistant'});
 await input().fill('First private thread');await input().press('Enter');await expect(page.getByText('Response 1',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'New chat',exact:true}).click();await input().fill('Second private thread');await input().press('Enter');await expect(page.getByText('Response 2',{exact:true})).toBeVisible();
 await page.getByRole('tab',{name:'First private thread',exact:true}).click();await expect(page.getByText('Response 1',{exact:true})).toBeVisible();await expect(page.getByText('Response 2',{exact:true})).toBeHidden();
 await page.getByText('Private chat history',{exact:true}).click();await expect(page.getByRole('button',{name:'Reopen',exact:true})).toHaveCount(2);
 await page.reload();await expect(page.getByRole('tab',{name:'First private thread',exact:true})).toBeVisible();await expect(page.getByRole('tab',{name:'Second private thread',exact:true})).toBeVisible();
 const popupPromise=page.waitForEvent('popup');await page.getByRole('button',{name:'Float or reattach chat',exact:true}).click();const popup=await popupPromise;
 await popup.getByRole('textbox',{name:'Message the AI assistant'}).fill('Floating form submission');await popup.getByRole('button',{name:'Ask',exact:true}).click();await expect(popup.getByText('Response 3',{exact:true})).toBeVisible();expect(popup.isClosed()).toBe(false);expect(requests).toHaveLength(3);
 await popup.getByRole('button',{name:'Float or reattach chat',exact:true}).click();await expect(page.getByText('Response 3',{exact:true})).toBeVisible();
});

test('agent confirmation skipping requires the admin ceiling and stops at the step budget',async({page})=>{
 const actions:unknown[]=[];let calls=0;
 const values:Record<string,unknown>={'assistant.enabled':true,'assistant.chatHistory':false,'assistant.allowArchive':true,'assistant.agentMode':true,'assistant.skipConfirmations':true,'assistant.allowBypass':false,'assistant.agentMaxSteps':2,'assistant.includeMessageContext':true};
 await page.route('**/api/settings**',route=>route.fulfill({json:{settings:Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value,source:'user',locked:false}]))}}));
 await page.route('**/api/assist/invoke',route=>{calls++;return route.fulfill({json:{text:'Archive recommendation',disclosure:{endpoint_host:'provider.test',sent:[],withheld:[]},actions:[{id:`a${calls}`,tool:'mail.archive',summary:'Archive Phoenix',would_send:false,arguments:{ids:['m1']}}]}});});
 await page.route('**/fixture-action',route=>{actions.push(route.request().postDataJSON());return route.fulfill({json:{ok:true}});});
 await page.goto(origin);await page.getByRole('textbox',{name:'Message the AI assistant'}).fill('Organize my inbox');await page.getByRole('textbox',{name:'Message the AI assistant'}).press('Enter');await expect(page.getByRole('alertdialog')).toBeVisible();expect(actions).toHaveLength(0);
 values['assistant.allowBypass']=true;await page.reload();calls=0;
 await page.getByRole('textbox',{name:'Message the AI assistant'}).fill('Organize my inbox');await page.getByRole('textbox',{name:'Message the AI assistant'}).press('Enter');await expect.poll(()=>actions.length).toBe(2);await expect(page.getByRole('status')).toContainText('step limit');expect(calls).toBe(2);await expect(page.getByRole('alertdialog')).toHaveCount(0);
});
