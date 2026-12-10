import {test,expect} from '@playwright/test';
import {build,preview,loadConfigFromFile,type PreviewServer} from 'vite';
import {revealRibbonControl,selectComposeFormat} from './helpers.ts';
test.describe('compose and settings workspace',()=>{
 test.describe.configure({mode:'default'});
 let server:PreviewServer,origin:string;
 test.beforeAll(async({browserName})=>{
  test.setTimeout(180000);
  const options={outDir:process.env['MW_COMPOSE_FIXTURE_DIR']??`.orchestration/compose-workspace-${browserName}-${process.pid}`,emptyOutDir:true};
  const config=(await loadConfigFromFile({command:'build',mode:'production'}))!.config;
  const plugins=(config.plugins??[]).flat().filter(plugin=>!(plugin&&typeof plugin==='object'&&'name' in plugin&&['mw-boot-script','mw-asset-integrity','mw-bundle-graph'].includes(String(plugin.name))));
  if(!process.env['MW_COMPOSE_FIXTURE_DIR'])await build({...config,configFile:false,logLevel:'warn',build:{...config.build,...options,rollupOptions:{}},plugins:[...plugins,{name:'compose-workspace-fixture',transformIndexHtml:{order:'pre',handler:()=>'<html data-theme="dark"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module" src="/e2e/composeWorkspaceHarness.tsx"></script></body></html>'}}]});
  server=await preview({build:options,preview:{host:'127.0.0.1',port:0}});origin=server.resolvedUrls!.local[0]!;
 });
 test.afterAll(async()=>{if(!server)return;if('closeAllConnections' in server.httpServer)server.httpServer.closeAllConnections();await new Promise<void>(resolve=>server.httpServer.close(()=>resolve()));});
 test('focuses native compose typing and brings controls back on scroll up',async({page})=>{
  await page.setViewportSize({width:390,height:850});
  await page.route('**/api/**',route=>route.fulfill({json:route.request().url().includes('/settings')?{settings:{}}:{}}));
  await page.goto(origin);
  const form=page.locator('form.compose');
  const subject=form.getByRole('textbox',{name:'Subject'});
  const frame=form.getByTitle('Visual editor');
  const editor=form.frameLocator('iframe[title="Visual editor"]').locator('#mw-native-editor');
  await subject.fill('Focused draft');
  await expect(subject).toBeVisible();
  await editor.press('Control+Home');
  await editor.pressSequentially('A focused reply.');
  await expect(form).toHaveAttribute('data-typing-focus','true');
  await expect(subject).toBeHidden();
  await expect(form.getByRole('button',{name:'Show composer controls'})).toBeVisible();
  const bounds=(await frame.boundingBox())!;
  await page.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
  await page.mouse.wheel(0,-120);
  await expect(form).not.toHaveAttribute('data-typing-focus','true');
  await expect(subject).toBeVisible();
  await expect(editor).toContainText('A focused reply.');
 });
 test('highlights HTML source and toggles a live split preview from the ribbon', async ({page}) => {
  await page.setViewportSize({width:1280,height:900});
  await page.route('**/api/**',route=>route.fulfill({json:route.request().url().includes('/settings')?{settings:{}}:{}}));
  await page.goto(origin);
  const form=page.locator('form.compose');
  const split=form.getByRole('button',{name:'Split preview'});
  await revealRibbonControl(page,form,split);
  await split.click();
  const source=form.getByRole('textbox',{name:'HTML source'});
  const frame=form.getByTitle('HTML preview');
  await expect(source).toBeVisible();
  await expect(frame).toBeVisible();
  await source.fill('<p>First line</p>\n<p title="example">Second line</p>\n<!-- Source comment -->');
  const preview=form.frameLocator('iframe[title="HTML preview"]');
  await expect(preview.getByText('Second line')).toBeVisible();
  await expect(form.locator('.html-code-field__comment')).toHaveText('<!-- Source comment -->');
  await expect(form.locator('[data-line-number="3"]')).toHaveText('3');
  const codeBox=(await source.boundingBox())!, previewBox=(await frame.boundingBox())!;
  expect(previewBox.x).toBeGreaterThan(codeBox.x+codeBox.width-2);
  await page.setViewportSize({width:390,height:850});
  await expect.poll(async()=>((await frame.boundingBox())?.y??0)-((await source.boundingBox())?.y??0)).toBeGreaterThan(40);
  await form.getByRole('tab',{name:'Message',exact:true}).click();
  await revealRibbonControl(page,form,split);
  await split.click();
  await expect(frame).toHaveCount(0);
  await expect(source).toHaveValue(/Second line/);
 });
 test('shows different fonts for new mail, replies and plain text', async ({page}) => {
  await page.route('**/api/**', route => route.fulfill({ json: new URL(route.request().url()).pathname === '/api/settings' ? { settings: {
   'compose.layout.defaultFont': {value: 'noto-sans-light|20|#456789', source: 'user', locked: false},
   'compose.layout.replyFont': {value: 'georgia|24|#315b79|bold-italic', source: 'domain', locked: true},
   'compose.layout.plainTextFont': {value: 'courier-new|18||', source: 'user', locked: false},
  } } : {} }));
  await page.goto(origin);
  const form = page.locator('form.compose');
  const editor = form.frameLocator('iframe[title="Visual editor"]').locator('#mw-native-editor');
  await expect(editor).toHaveCSS('font-family', /Noto Sans Light/);
  await expect(editor).toHaveCSS('font-weight', '300');
  await expect(editor).toHaveCSS('font-size', '20px');
  await page.goto(origin + '?font-reply');
  await expect(editor).toHaveCSS('font-family', /Georgia/);
  await expect(editor).toHaveCSS('font-size', '24px');
  await expect(editor).toHaveCSS('font-style', 'italic');
  await expect(editor.locator('blockquote')).not.toHaveCSS('font-family', /Georgia/);
  await selectComposeFormat(page, form, 'plain');
  const body = form.getByRole('textbox', { name: 'Body' });
  await expect(body).toHaveCSS('font-family', /Courier New/);
  await expect(body).toHaveCSS('font-size', '18px');
  await expect(body).toHaveValue(/My reply/);
 });
 test('keeps the selected From identity after an edit in another tab',async({page,context})=>{
  let identities=[
   {id:'personal',name:'Personal',email:'me@example.org',isDefault:true},
   {id:'work',name:'Work',email:'work@example.org',isDefault:false},
  ];
  await context.route('**/api/**',async route=>{
   const request=route.request(),path=new URL(request.url()).pathname;
   if(path==='/api/account/identities'){
    if(request.method()==='POST'){
     const saved=request.postDataJSON() as {id:string;name:string;email:string};
     identities=identities.map(row=>row.id===saved.id?{...row,...saved}:row);
     await route.fulfill({json:{ok:true,id:saved.id}});return;
    }
    await route.fulfill({json:{identities}});return;
   }
   await route.fulfill({json:path==='/api/settings'?{settings:{'mail.showFrom':{value:true,source:'user',locked:false}}}:path==='/api/account/signatures'?{signatures:[]} : {}});
  });
  await page.goto(origin+'?identity-workspace');
  const compose=page.locator('form.compose');
  await expect(compose).toBeVisible();
  const from=compose.locator('.compose__from-row select');
  await from.selectOption('work');
  await expect(from).toHaveValue('work');

  const settings=await context.newPage();
  try{
   await settings.goto(origin+'?settings-workspace&identity-workspace');
   await settings.getByTestId('settings-workspace-pane').evaluate((node:HTMLElement)=>{
    node.style.height='500px';
    node.style.width='100%';
   });
   await settings.getByTestId('identity-base').filter({hasText:'work@example.org'}).getByRole('button',{name:'Edit'}).click();
   await settings.getByLabel('Display name',{exact:true}).fill('Renamed work');
   await settings.getByLabel('Email address',{exact:true}).fill('updated@example.org');
   await settings.getByTestId('identity-save').click();
   await expect(settings.getByTestId('identity-list')).toContainText('updated@example.org');
   await expect(from.locator('option[value="work"]')).toContainText('updated@example.org');
   await expect(from.locator('option[value="work"]')).toContainText('Renamed work');
   await expect(from).toHaveValue('work');
  }finally{await settings.close();}
 });
 test('compose fields and actions are compact, one header toggle works, and body clearing is undoable',async({page,browserName})=>{
  await page.route('**/api/**',route=>route.fulfill({json:route.request().url().includes('/settings')?{settings:{}}:{}}));
  await page.goto(origin+'?compose-workspace');
  const compose=page.locator('form.compose');await expect(compose).toBeVisible();
  const to=compose.getByRole('combobox',{name:'To',exact:true}),subject=compose.getByLabel('Subject',{exact:true});
  await expect(subject).toHaveAttribute('spellcheck', 'true');
  expect((await subject.boundingBox())!.height).toBeLessThanOrEqual(30);
  expect((await to.locator('..').boundingBox())!.height).toBeLessThanOrEqual(32);
  for(const button of await compose.locator('.compose__header .btn').all())expect((await button.boundingBox())!.height).toBeLessThanOrEqual(30);
  const toggle=compose.getByTestId('compose-header-toggle');await expect(compose.locator('[data-testid="compose-header-corner"]')).toHaveCount(0);
  await toggle.click();await expect(compose.getByTestId('compose-header-body')).toBeHidden();
  await toggle.click();await expect(subject).toBeVisible();
  await subject.fill('Compact composer');await to.fill('recipient@example.org');await to.press('Enter');
  const editor=compose.frameLocator('iframe[title="Visual editor"]').locator('#mw-native-editor');
  await expect(editor).toContainText('Mailwoman Team');await expect(editor.locator('strong')).toHaveText('Mailwoman Team');
  const fromToggle=compose.getByRole('button',{name:'From',exact:true});
  if(!await fromToggle.isVisible())await compose.getByTestId('compose-group-recipients').getByRole('button',{name:'More Recipients commands'}).click();
  await fromToggle.click();await subject.click();
  await compose.locator('.compose__from-row select').selectOption('work');
  await expect(editor).toContainText('Work Team');await expect(editor).not.toContainText('Mailwoman Team');
  await compose.locator('.compose__from-row select').selectOption('identity');await expect(editor).toContainText('Mailwoman Team');
  await expect(compose.getByTestId('compose-auto-signature')).toHaveCount(0);
  await editor.press('Control+Home');await editor.pressSequentially('A message before the signature. ');
  const formatTab=compose.getByRole('tab',{name:'Format text',exact:true});
  const messageTab=compose.getByRole('tab',{name:'Message',exact:true});
  const insertTab=compose.getByRole('tab',{name:'Insert',exact:true});
  await formatTab.press('ArrowRight');
  await expect(insertTab).toBeFocused();
  await expect(compose.getByRole('tabpanel', {name:'Insert',exact:true})).toBeVisible();
  await insertTab.press('Home');
  await expect(messageTab).toBeFocused();
  await formatTab.click();
  const clear=compose.getByTestId('compose-clear-body');
  await revealRibbonControl(page,compose.getByRole('tabpanel',{name:'Format text',exact:true}),clear);
  await expect(clear).toBeVisible();await clear.click();
  await expect(editor).toHaveText('');await expect(subject).toHaveValue('Compact composer');
  await page.getByTestId('toast-region').getByRole('button',{name:'Undo',exact:true}).click();
  await expect(editor).toContainText('Mailwoman Team');await expect(editor).toContainText('A message before the signature.');
  await page.screenshot({path:`.orchestration/compose-compact-${browserName}.png`});
 });
 test('embedded Settings scrolls its content without scrolling the workspace pane',async({page})=>{
  await page.route('**/api/**',route=>route.fulfill({json:route.request().url().includes('/settings')?{settings:{}}:{}}));
  for(const width of [1280,390]){
   await page.setViewportSize({width,height:600});await page.goto(origin+'?settings-workspace');
   const pane=page.getByTestId('settings-workspace-pane');await expect(pane).toBeAttached();
   await pane.evaluate(node=>{(node as HTMLElement).style.height='500px';(node as HTMLElement).style.width='100%';});
   await expect(pane).toBeVisible();
   const content=pane.locator('[data-settings-scroll]');await expect(content).toBeVisible();
   await expect.poll(()=>content.evaluate(node=>node.scrollHeight>node.clientHeight)).toBe(true);
   expect(await pane.evaluate(node=>getComputedStyle(node).overflowY)).toBe('hidden');
   expect(await pane.evaluate(node=>node.scrollHeight<=node.clientHeight+1)).toBe(true);
   await content.evaluate(node=>{node.scrollTop=node.scrollHeight;});expect(await content.evaluate(node=>node.scrollTop)).toBeGreaterThan(0);
   expect(await pane.evaluate(node=>node.scrollTop)).toBe(0);
  }
 });

 test('keeps draft saving in the top bar and opens the compact Message ribbon first',async({page})=>{
  await page.route('**/api/**',route=>route.fulfill({json:route.request().url().includes('/settings')?{settings:{}}:{}}));
  await page.route('**/api/account/drafts',route=>route.fulfill({json:{accountId:'acct1',storageAuthority:'compose-fixture-authority',supported:true,items:[]}}));
  await page.goto(origin+'?compose-workspace');
  const compose=page.locator('form.compose');
  const format=compose.locator('[data-ribbon-tab="format"]');
  const message=compose.locator('[data-ribbon-tab="message"]');
  await expect(compose.locator('.compose__header').getByRole('button',{name:'Save to Drafts'})).toBeEnabled();
  await expect(format.getByRole('button',{name:'Save to Drafts',includeHidden:true})).toHaveCount(0);
  await expect(format.getByTestId('rt-group-painter')).toBeAttached();
  const groups=format.locator('[data-ribbon-group]');
  await expect(groups.nth(0)).toHaveAttribute('data-testid','rt-group-clipboard');
  await expect(groups.nth(1)).toHaveAttribute('data-testid','rt-group-font');
  await expect(groups.last()).toHaveAttribute('data-testid','compose-group-clear');
  await expect(message).toBeVisible();
  await expect(format).toBeHidden();
  await expect(message.getByTestId('html-view-group')).toBeAttached();
  const order=await message.locator('[data-ribbon-group]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-testid')));
  expect(order).toEqual(['message-compose-group-signature','compose-message-attach','rt-group-message-format','compose-group-message-type','compose-group-recipients','compose-message-labels','compose-group-drafts','html-view-group']);
  await expect(format.getByTestId('rt-paste').locator('xpath=ancestor::*[@data-ribbon-item][1]')).toHaveAttribute('data-ribbon-item','small');
  const editor=compose.frameLocator('iframe[title="Visual editor"]').locator('#mw-native-editor');
  await editor.fill('Bom dia, gostaria de confirmar se podemos reunir amanhã para falar sobre os próximos passos do projeto.');
  await expect(editor).toHaveAttribute('lang','pt');
  await editor.fill('Hi');
  await expect(editor).not.toHaveAttribute('lang',/./);
 });

 test('shows historical Outbox subjects and opens the scheduled HTML preview at narrow widths',async({page})=>{
  await page.route('**/api/**',route=>route.fulfill({json:route.request().url().includes('/settings')?{settings:{}}:{}}));
  await page.setViewportSize({width:390,height:700});
  await page.goto(origin+'?outbox-workspace');
  const outbox=page.getByRole('region',{name:'Outbox',exact:true});
  const refresh=outbox.getByRole('button',{name:'Refresh'});
  const selection=outbox.getByRole('button',{name:'Selection actions'});
  await expect(refresh).toHaveAttribute('data-tooltip','Refresh');
  await expect(selection).toHaveAttribute('data-tooltip','Selection actions');
  expect((await refresh.boundingBox())!.x).toBeGreaterThan((await selection.boundingBox())!.x);
  await expect(outbox.getByText('Delivered report')).toBeVisible();
  await expect(outbox.getByText('Canceled reminder')).toBeVisible();
  await outbox.getByText('Scheduled report').click();
  const reader=outbox.getByTestId('outbox-reader');
  await expect(reader.getByRole('button',{name:'Edit send time'})).toBeVisible();
  await expect(reader.frameLocator('iframe[title="Message body"]').locator('table strong')).toHaveText('Formatted report');
  await reader.getByRole('button',{name:'Plain text'}).click();
  await expect(reader.getByText('Plain report')).toBeVisible();
  await reader.getByRole('button',{name:'Close',exact:true}).click();
  await expect(outbox.getByText('Scheduled report')).toBeVisible();
 });

});
