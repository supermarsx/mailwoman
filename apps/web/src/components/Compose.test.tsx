import { allowSendChecks, SEND_CHECKS_OFF } from './compose/sendChecksTestSettings.ts';
import {webcrypto} from 'node:crypto';
import {setImmediate as yieldToNode} from 'node:timers/promises';
import {chooseComposeFormat,structuredComposeEditor} from './compose/nativeHtmlTestHarness.ts';
import {htmlMessageDocument} from './compose/htmlMessage.ts';
import {CHECKSUM_TEXT_SEPARATOR} from './compose/outgoingExtras.ts';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {initSync} from '../wasm/mw-sanitize/mw_sanitize.js';
import { saveDraft, listDrafts,clearDrafts } from './compose/drafts-store.ts';
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@solidjs/testing-library';
import { createRoot, createSignal, Suspense } from 'solid-js';
import { composerButton, composerHeader, recipientList } from './compose/recipientTestUtils.ts';
import { Compose } from './Compose.tsx';
import { renderWithApp, makeClient } from './appHarness.tsx';
import { createAppState } from '../state/store.ts';
import { AppContext } from '../state/context.ts';
import { AssistService } from '../modules/assist/index.ts';
import {setAdminLeetspeak} from '../i18n/presentation.ts';
import { isolate, stripIsolates, t } from '../i18n/index.ts';
import type { Identity, JmapRequest } from '../api/jmap-types.ts';
import { resetClientPolicy } from '../api/policy.ts';
import { clearSessionCache } from '../api/sessionCache.ts';
import { reportOffline } from '../offline/runtime.ts';
import { clearSettings, loadSettings } from '../api/settings.ts';
import {clearFeatures,loadFeatures} from '../state/features.ts';
import {draftEditorState} from '../api/accountDrafts.ts';
import { SettingsService } from '../screens/Settings/service.ts';

// Resolved UI mocks can keep consecutive cases entirely in microtasks. Yield
// to Node's event loop so Vitest can receive the task-update IPC acknowledgements
// the parent has already sent, rather than timing them out after 60 seconds.
afterEach(async()=>{setAdminLeetspeak(null);await yieldToNode();});

// Direct custom-client fixtures need the same lifetime as renderWithApp stores.
const directStoreDisposers: Array<() => void> = [];
afterEach(()=>{for(const dispose of directStoreDisposers.splice(0))dispose();});
function createOwnedAppState(...args:Parameters<typeof createAppState>):ReturnType<typeof createAppState> {
  return createRoot(dispose=>{directStoreDisposers.push(dispose);return createAppState(...args);});
}

// ── V7 (e14b) integration doubles ────────────────────────────────────────────
function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

/** A directory fetcher: one person + one distribution group; group expands to 2 leaves. */
const directoryFetcher = async (input: string): Promise<Response> => {
  // The composer's mount probe (b4a9efdd8) asks the status route; a 404 here turns the directory off again.
  if (input.includes('/api/directory/status')) return json({ configured: true });
  if (input.includes('/api/directory/search')) {
    return json({
      entries: [
        { dn: 'cn=alice', displayName: 'Alice Example', mail: 'alice@corp.example', isGroup: false },
        { dn: 'cn=team', displayName: 'Team All', mail: 'team@corp.example', isGroup: true },
      ],
      page: 0,
      hasMore: false,
    });
  }
  if (input.includes('/api/directory/group/')) {
    return json({
      members: [
        { dn: 'cn=bob', displayName: 'Bob', mail: 'bob@corp.example', isGroup: false },
        { dn: 'cn=carol', displayName: 'Carol', mail: 'carol@corp.example', isGroup: false },
      ],
    });
  }
  return json({}, 404);
};

/** An Assist gateway that reports enabled with the composer/dictation capabilities. */
function enabledAssistService(): AssistService {
  return new AssistService(async (input: string) => {
    if (input.includes('/api/assist/config')) {
      return json({
        availability: 'enabled',
        capabilities: ['grammar', 'draft', 'dictation'],
        endpoint_host: 'assist.local',
        include_e2ee: false,
        include_attachments: false,
      });
    }
    return json({}, 404);
  });
}

/** A Nextcloud fetcher: one file to attach; attach materialises a blob. */
const nextcloudFetcher = async (input: string): Promise<Response> => {
  if (input.includes('/api/account/nextcloud')) {
    return json({ accountId: 'acct1', instances: [{id: 'cloud', name: 'Cloud'}], links: [{instanceId: 'cloud', ready: true}] });
  }
  if (input.includes('/api/nextcloud/files')) {
    return json({
      entries: [
        { name: 'report.pdf', path: '/report.pdf', isDir: false, size: 2048, modified: null, contentType: 'application/pdf' },
      ],
    });
  }
  if (input.includes('/api/nextcloud/attach')) {
    return json({ attachments: [{ name: 'report.pdf', blobId: 'blob-1', size: 2048, contentType: 'application/pdf' }] });
  }
  return json({}, 404);
};

const IDENTITIES: Identity[] = [
  { id: 'id1', name: 'Personal', email: 'me@example.org', replyTo: null, signatureHtml: null, signatureText: 'Sent from Mailwoman', sentMailboxId: 'sent' },
  { id: 'id2', name: 'Work', email: 'work@corp.example', replyTo: null, signatureHtml: null, signatureText: null, sentMailboxId: 'sent' },
  // A stored HTML signature holding what the composer's schema does not allow.
  {
    id: 'id3',
    name: 'Markup',
    email: 'markup@corp.example',
    replyTo: null,
    signatureHtml:
      '<p style="position:fixed">Regards, <a href="javascript:alert(1)">me</a><img src="https://t.example/p.gif" width="1" height="1"></p><script>alert(2)</script>',
    signatureText: null,
    sentMailboxId: 'sent',
  },
];

function filePicker(label: string): HTMLInputElement {
  const inputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[type="file"]'))
    .filter(input => input.getAttribute('aria-label') === label);
  expect(inputs).toHaveLength(1);
  return inputs[0]!;
}

describe('Compose', () => {
  it.each([false,true])('routes shortcuts only to the active composer with current preferences (embedded=%s)', async embedded => {
    const [active,setActive]=createSignal(true);
    const close=vi.fn();
    renderWithApp(() => <Compose embedded={embedded} active={active()} onClose={close}/>);
    const subject=composerHeader().getByLabelText('Subject');
    const form=subject.closest('form')!;
    const submit=vi.spyOn(form,'requestSubmit').mockImplementation(()=>undefined);
    const key=(init:KeyboardEventInit)=>{
      const event=new KeyboardEvent('keydown',{bubbles:true,cancelable:true,...init});
      subject.dispatchEvent(event);
      return event;
    };
    const send={key:'Enter',code:'Enter',ctrlKey:true};
    const save={key:'s',code:'KeyS',ctrlKey:true};
    const optIn={'compose.feature.options.sendShortcut':{value:true,source:'user',locked:false}};
    key(send);
    expect(submit).not.toHaveBeenCalled();
    expect(key(save).defaultPrevented).toBe(true);
    expect(key({key:'k',ctrlKey:true}).defaultPrevented).toBe(false);
    await allowSendChecks(optIn);
    key({...send,repeat:true});
    key({...send,isComposing:true});
    fireEvent.compositionStart(subject);
    key(send);
    fireEvent.compositionEnd(subject);
    setActive(false);
    key(send);
    key({key:'Escape'});
    expect(key(save).defaultPrevented).toBe(false);
    expect(submit).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
    setActive(true);
    expect(key(send).defaultPrevented).toBe(true);
    expect(submit).toHaveBeenCalledTimes(1);
    for (const setting of ['shortcuts.enabled','mail.compose.officeShortcuts']) {
      await allowSendChecks({...optIn,[setting]:{value:false,source:'global',locked:true}});
      expect(key(save).defaultPrevented).toBe(false);
      key(send);
      expect(submit).toHaveBeenCalledTimes(1);
    }
  });

  // The composer's own JMAP client uses the global fetch; a case that does not stub it gets a
  // network failure, which marks the module-level offline state. Offline, every API request first
  // waits for a revalidation that belongs to the earlier case's app, so reset it for each case.
  beforeEach(async () => { localStorage.clear();clearDrafts();reportOffline(false); await allowSendChecks(); });
  afterEach(() => clearSettings());

  /**
   * Pay for the rich editor's chunk HERE, not inside a `findBy` (t22-e10 flake).
   *
   * `Compose` reaches its editor through `lazy(() => import(…))`, so the first
   * `await structuredComposeEditor()` in this file was waiting on a
   * real dynamic import of the ~286 kB ProseMirror module. `findBy*` carries its
   * OWN 1 000 ms ceiling, independent of the 5 000 ms test timeout — so this was
   * never a test-timeout problem, and raising `testTimeout` would not have moved
   * it. In a full-suite run that import competes with ~128 other files for the
   * transform pipeline (and with whatever else is on the host), which is why the
   * spec was green in isolation and red under load.
   *
   * Establishing that it is the IMPORT and not the editor: with this hook in
   * place the whole file passes with the `findBy` budget starved to **1 ms**.
   * Without it, at 1 ms, exactly one test fails — the first one to await the
   * editor — with `Unable to find an element by: [data-testid="compose-richtext"]`,
   * which is the failure seen in the wild. The second await was always warm.
   *
   * So the fix is not a bigger budget. It moves the cold, contended cost out of
   * an assertion budget and into a hook with a generous one, and every `findBy`
   * in this file keeps its 1 s fast-fail — a genuinely missing element still
   * fails in a second.
   */
  beforeAll(async () => {
    initSync({module:readFileSync(resolve(process.cwd(),'src/wasm/mw-sanitize/mw_sanitize_bg.wasm'))});
    await Promise.all([
      import('./compose/RichTextEditor.tsx'),
      import('./compose/insert/PictureFileDialog.tsx'),
    ]);
  }, 60_000);

  it('keeps the core To/Subject/Body labels + Send button (e2e contract)', async () => {
    renderWithApp(() => <Compose onClose={() => undefined} />);
    await chooseComposeFormat('plain');
    expect(composerHeader().getByLabelText('To')).toBeInTheDocument();
    expect(composerHeader().getByLabelText('Subject')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Body' })).toBeInTheDocument();
    expect(composerButton('Send')).toBeInTheDocument();
  });

  it.each([false,true])('runs the EML actions from the Drafts ribbon in either layout (centralized=%s)', async centralized => {
    const target=document.createElement('div');document.body.append(target);
    const authority='test-storage-authority-acct1';
    const imported=draftEditorState({id:'source',accountId:'acct1',storageAuthority:authority,savedAt:1,to:'',subject:'Imported',
      bodyFormat:'plain',bodyText:'Imported body',bodyHtml:'',attachments:[]});
    const onImport=vi.fn();
    const requests:string[]=[];
    const client=makeClient();
    reportOffline(false);
    vi.stubGlobal('fetch',async (input:RequestInfo|URL,init?:RequestInit)=>{
      if(String(input).endsWith('/jmap/session'))return json(await client.session());
      if(String(input).endsWith('/api/account/drafts'))return json({accountId:'acct1',storageAuthority:authority,supported:true,items:[]});
      if(String(input).endsWith('/api/account/drafts/import')){
        requests.push('import');
        return json({accountId:'acct1',storageAuthority:authority,state:imported});
      }
      if(String(input).endsWith('/api/account/drafts/export')){
        requests.push(JSON.parse(String(init?.body)).subject);
        return new Response('Subject: Current\r\n\r\nDraft',{headers:{'content-type':'message/rfc822'}});
      }
      return json({});
    });
    const BrowserURL=URL;
    vi.stubGlobal('URL',class extends BrowserURL {
      static override createObjectURL=vi.fn(()=>'blob:draft-eml');
      static override revokeObjectURL=vi.fn();
    });
    const click=vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});
    const app=createOwnedAppState(client);
    await app.login({username:'me@example.org',password:'p'});
    const result=render(()=><AppContext.Provider value={app}><Compose embedded {...(centralized?{ribbonMount:target}:{})} onClose={()=>undefined} onImportDraft={onImport}/></AppContext.Provider>);
    try {
      await chooseComposeFormat('plain');
      const ribbon=screen.getByTestId('compose-group-drafts');
      const topBar=centralized?target.querySelector('.compose-ribbon__heading'):result.container.querySelector('.compose__header');
      const save=await within(topBar as HTMLElement).findByRole('button',{name:'Save to Drafts'});
      expect(save).toBeEnabled();
      expect(within(ribbon).queryByRole('button',{name:'Save to Drafts'})).toBeNull();
      fireEvent.input(composerHeader().getByLabelText('Subject'),{target:{value:'Current'}});
      const download=within(ribbon).getByRole('button',{name:'Download .eml'});
      expect(download).toBeEnabled();
      fireEvent.click(download);
      await waitFor(()=>expect(requests).toEqual(['Current']));
      await waitFor(()=>expect(click).toHaveBeenCalledOnce());
      const file=new File(['Subject: Imported\r\n\r\nImported body'],'draft.eml',{type:'message/rfc822'});
      const upload=within(ribbon).getByRole('button',{name:'Import .eml'});
      expect(upload).toBeEnabled();
      fireEvent.click(upload);
      fireEvent.change(ribbon.querySelector('input[type="file"]')!,{target:{files:[file]}});
      await waitFor(()=>expect(requests).toEqual(['Current','import']));
      await waitFor(()=>expect(onImport).toHaveBeenCalledWith(expect.objectContaining({subject:'Imported'})));
      expect(composerHeader().getByLabelText('Subject')).toHaveValue('Current');
    } finally {result.unmount();target.remove();click.mockRestore();vi.unstubAllGlobals();reportOffline(false);}
  });

  it('updates the native spellcheck language across plain, rich and visual HTML modes',async()=>{
    renderWithApp(()=> <Compose onClose={()=>undefined}/>);
    await chooseComposeFormat('plain');
    fireEvent.input(screen.getByRole('textbox', { name: 'Body' }),{target:{value:'Bom dia, gostaria de confirmar se podemos reunir amanhã para falar sobre os próximos passos do projeto.'}});
    await waitFor(()=>expect(screen.getByRole('textbox', { name: 'Body' })).toHaveAttribute('lang','pt'),{timeout:3000});
    const rich=await structuredComposeEditor();
    expect(rich).toHaveAttribute('lang','pt');
    await chooseComposeFormat('html');
    const frame=await screen.findByTitle('Visual editor') as HTMLIFrameElement;
    await waitFor(()=>expect(frame.contentDocument?.getElementById('mw-native-editor')).toHaveAttribute('lang','pt'));
    const panel=screen.getByTestId('html-view-group').closest('[data-ribbon-tab="message"]')!;
    expect(Array.from(panel.querySelectorAll('[data-ribbon-group]')).at(-1)).toHaveAttribute('data-testid','html-view-group');
  });

  it('sends from the centralized ribbon and keeps the editor mounted across tab changes',async()=>{
    const target=document.createElement('div');document.body.append(target);
    const {app,result}=renderWithApp(()=><Compose embedded ribbonMount={target} onClose={()=>{}}/>);
    const send=vi.spyOn(app,'sendMessage').mockResolvedValue(undefined);
    try {
      await app.login({username:'me@example.org',password:'p'});
      await chooseComposeFormat('plain');
      expect(target.querySelector('[data-bar="composerRibbon"]')).not.toBeNull();
      expect(document.querySelector('.compose__header')).toBeNull();
      fireEvent.input(composerHeader().getByLabelText('To'),{target:{value:'alice@example.test'}});
      fireEvent.input(composerHeader().getByLabelText('Subject'),{target:{value:'Ribbon send'}});
      fireEvent.click(screen.getByRole('tab',{name:'Insert'}));
      fireEvent.click(screen.getByRole('tab',{name:'Format text'}));
      expect(composerHeader().getByLabelText('Subject')).toHaveValue('Ribbon send');
      fireEvent.click(screen.getByRole('tab',{name:'Message'}));
      const button=screen.getByRole('button',{name:'Send'}) as HTMLButtonElement;
      expect(target.contains(button)).toBe(true);expect(button.form).toBe(document.querySelector('form.compose'));
      fireEvent.click(button);await waitFor(()=>expect(send).toHaveBeenCalledWith(expect.objectContaining({subject:'Ribbon send'})));
    } finally {result.unmount();target.remove();}
  });

  it('starts a reply from the identity the original was sent to and explains why', async () => {
    const initial = { mode: 'reply' as const, to: 'alice@outside.test', cc: '', subject: 'Re: Plans', bodyText: 'Q', bodyHtml: '<p>Q</p>', inReplyTo: [], references: [], attachments: [], quotesDecrypted: false, received: { to: ['Work <WORK+news@corp.example>'], cc: [] } };
    const { app } = renderWithApp(() => <Compose onClose={() => undefined} initial={initial} />, { identities: IDENTITIES });
    await app.loadIdentities();
    const hint = await screen.findByTestId('compose-from-hint');
    expect(hint).toHaveTextContent('work@corp.example');
    expect(hint).toHaveTextContent('because it matched To');
    // Status updates may replace the hint while the async lookup resolves.
    fireEvent.click(within(screen.getByTestId('compose-from-hint')).getByRole('button', { name: /from/i }));
    fireEvent.click(within(screen.getByTestId('compose-status-detail')).getByRole('button', { name: 'Change' }));
    expect(await composerHeader().findByLabelText('From')).toHaveValue('id2');
  });
  it('names the Delivered-To header when it chose the identity, ahead of what To says', async () => {
    const initial = { mode: 'reply' as const, to: 'alice@outside.test', cc: '', subject: 'Re: Plans', bodyText: 'Q', bodyHtml: '<p>Q</p>', inReplyTo: [], references: [], attachments: [], quotesDecrypted: false, received: { to: ['me@example.org'], cc: [], headers: { 'delivered-to': ['work+invoices@corp.example'] } } };
    const { app } = renderWithApp(() => <Compose onClose={() => undefined} initial={initial} />, { identities: IDENTITIES });
    await app.loadIdentities();
    const hint = await screen.findByTestId('compose-from-hint');
    expect(stripIsolates(hint.textContent ?? '')).toContain('Replying from work@corp.example because it matched Delivered-To');
    // Status updates may replace the hint while the async lookup resolves.
    fireEvent.click(within(screen.getByTestId('compose-from-hint')).getByRole('button', { name: /from/i }));
    fireEvent.click(within(screen.getByTestId('compose-status-detail')).getByRole('button', { name: 'Change' }));
    expect(await composerHeader().findByLabelText('From')).toHaveValue('id2');
  });
  it('uses the default From for an unconfigured X-Original-To on a saved identity’s domain', async () => {
    const initial = { mode: 'reply' as const, to: 'alice@outside.test', cc: '', subject: 'Re: Plans', bodyText: 'Q', bodyHtml: '<p>Q</p>', inReplyTo: [], references: [], attachments: [], quotesDecrypted: false, received: { to: ['list@outside.test'], cc: [], headers: { 'x-original-to': ['unconfigured@corp.example'] } } };
    const { app } = renderWithApp(() => <Compose onClose={() => undefined} initial={initial} />, { identities: IDENTITIES });
    await app.loadIdentities();
    fireEvent.click(composerButton('From'));
    expect(await composerHeader().findByLabelText('From')).toHaveValue('id1');
  });
  it('waits for the saved Reply from preference before choosing an identity from X-Original-To', async () => {
    clearSettings();
    const initial = { mode: 'reply' as const, to: 'alice@outside.test', cc: '', subject: 'Re: Plans', bodyText: 'Q', bodyHtml: '<p>Q</p>', inReplyTo: [], references: [], attachments: [], quotesDecrypted: false, received: { to: [], cc: [], headers: { 'x-original-to': ['work@corp.example'] } } };
    const { app } = renderWithApp(() => <Compose onClose={() => undefined} initial={initial} />, { identities: IDENTITIES });
    await app.loadIdentities();
    fireEvent.click(composerButton('From'));
    const from = await composerHeader().findByLabelText('From');
    expect(from).toHaveValue('id1');
    await allowSendChecks({ 'mail.replyFromMode': { value: 'default', source: 'user', locked: false } });
    expect(from).toHaveValue('id1');
  });
  it.each([
    { savedProfile: false, authority: 'verified', selected: 'virtual' },
    { savedProfile: false, authority: 'upstream', selected: 'id1' },
    { savedProfile: false, authority: 'refused', selected: 'id1' },
    { savedProfile: true, authority: 'verified', selected: 'saved-alias' },
    { savedProfile: true, authority: 'upstream', selected: 'saved-alias' },
    { savedProfile: true, authority: 'refused', selected: 'id1' },
  ])('uses the right reply address ($savedProfile saved profile, $authority authority)', async ({ savedProfile, authority, selected }) => {
    const alias = 'inbox+project@corp.example';
    const initial = { mode: 'reply' as const, to: 'alice@outside.test', cc: '', subject: 'Re: Plans', bodyText: 'Q', bodyHtml: '<p>Q</p>', inReplyTo: [], references: [], attachments: [], quotesDecrypted: false, received: { to: [], cc: [], headers: { 'x-original-to': [alias] } } };
    const resolve = vi.fn(() => authority === 'refused' ? json({ code: 'forbiddenFrom' }, 403) : json({ email: alias, identityId: null, authority }));
    const fetcher = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/api/account/sender/resolve')) return resolve();
      if (url.endsWith('/api/me')) return json({ accountId: 'acct1', username: 'me@example.org', storageAuthority: 'test-storage-authority-acct1' });
      return json({}, init?.method === 'POST' ? 405 : 404);
    });
    vi.stubGlobal('fetch', fetcher);
    try {
      const profile = { ...IDENTITIES[1]!, id:'saved-alias', email:alias, name:'Saved reply profile' };
      const identities = savedProfile ? [...IDENTITIES,{...profile,submissionIdentityId:null}] : [...IDENTITIES];
      const app = createOwnedAppState(makeClient({ identities }));
      await app.login({ username: 'me@example.org', password: 'p' });
      await app.loadIdentities();
      await allowSendChecks({ 'mail.replyFrom.useVirtualIdentity': { value: !savedProfile, source: 'user', locked: false }, 'realtime.actions.preferWebSocket': { value: false, source: 'user', locked: false } });
      render(() => <AppContext.Provider value={app}><Compose onClose={() => undefined} initial={initial}/></AppContext.Provider>);
      await waitFor(() => expect(resolve).toHaveBeenCalledOnce(), { timeout: 2500 });
      await waitFor(() => expect(composerButton('Send')).toBeEnabled(), { timeout: 2500 });
      expect(app.identities()).toEqual(identities);
      expect(fetcher.mock.calls.some(([url]) => url.includes('/api/account/identities'))).toBe(false);
      if (selected === 'virtual') {
        expect(composerHeader().getByLabelText(/^From address for this message/)).toHaveValue(alias);
        identities.push(profile);
        await app.loadIdentities({ strict:true });
        await waitFor(() => expect(composerHeader().queryByLabelText(/^From address for this message/)).toBeNull());
        fireEvent.click(composerButton('From'));
        expect(await composerHeader().findByLabelText('From')).toHaveValue('saved-alias');
      } else {
        expect(composerHeader().queryByLabelText(/^From address for this message/)).toBeNull();
        fireEvent.click(composerButton('From'));
        expect(composerHeader().getByLabelText('From')).toHaveValue(selected);
        if (selected === 'id1') expect(screen.queryByTestId('compose-from-hint')?.textContent ?? '').not.toContain(alias);
      }
    } finally { vi.unstubAllGlobals(); }
  }, 15_000);
  it('offers the sending identities once loaded', async () => {
    const { app } = renderWithApp(() => <Compose onClose={() => undefined} />, { identities: IDENTITIES });
    await app.loadIdentities();
    fireEvent.click(composerButton('From'));
    const select = await composerHeader().findByLabelText('From');
    expect(select).toBeInTheDocument();
    // Scope to the From select — the signature picker (W12) also renders an
    // option named after each identity's signature.
    expect(within(select).getByRole('option', { name: /Work/ })).toBeInTheDocument();
    expect(within(select).getByRole('option', { name: /Personal/ })).toBeInTheDocument();
  });

  it('updates the live From snapshot after Settings saves without changing a manually selected sender', async () => {
    let identities = IDENTITIES.map((row, index) => ({ ...row, isDefault: index === 0 }));
    const client = makeClient();
    const otherJmap = client.jmap;
    client.jmap = async (body, options) => {
      if (body.methodCalls.some(([method]) => method === 'Identity/get')) {
        return { methodResponses: [['Identity/get', {accountId:'acct1', list: identities.map(row => ({...row}))}, 'i']], sessionState:'s' };
      }
      return otherJmap(body, options);
    };
    const service = new SettingsService(async (url, init) => {
      if (url.endsWith('/default')) {
        identities = identities.map(row => ({ ...row, isDefault: row.id === 'id2' }));
        return json({ ok: true });
      }
      if (init?.method !== 'POST') return json({ identities });
      const saved = JSON.parse(String(init.body)) as { id: string; email: string; name: string };
      identities = identities.map(row => row.id === saved.id ? { ...row, ...saved } : row);
      return json({ ok: true, id: saved.id });
    });
    const app = createOwnedAppState(client);
    await app.login({username:'me@example.org',password:'p'});
    await app.loadIdentities();
    const send = vi.spyOn(app, 'sendMessage').mockResolvedValue(undefined);
    const view = render(() => <AppContext.Provider value={app}><Compose onClose={() => undefined}/></AppContext.Provider>);
    fireEvent.click(composerButton('From'));
    const select = await composerHeader().findByLabelText('From') as HTMLSelectElement;
    expect(select).toHaveValue('id1');
    expect(select.querySelector('option[value=""]')).toBeNull();
    await service.makeIdentityDefault('id2');
    await waitFor(() => expect(select).toHaveValue('id2'));
    fireEvent.change(select, { target:{ value:'id1' } });

    await service.upsertIdentity({ id:'id1', name:'Updated personal', email:'updated@example.org' });
    await within(select).findByRole('option', { name:/Updated personal.*updated@example.org/ });
    expect(within(select).queryByRole('option', { name:/Personal.*me@example.org/ })).toBeNull();
    expect(select).toHaveValue('id1');
    expect(await service.listIdentities()).toContainEqual(expect.objectContaining({ id:'id1', email:'updated@example.org' }));

    expect(select).toHaveValue('id1');
    saveDraft({ id:'restored-sender', accountId:'acct1', storageAuthority:'test-storage-authority-acct1',
      identityId:'id1', bodyFormat:'plain', bodyText:'Saved text', bodyHtml:'', to:'friend@corp.example',
      subject:'Saved draft', savedAt:Date.now() });
    view.unmount();
    render(() => <AppContext.Provider value={app}><Compose resumeDraftId="restored-sender" onClose={() => undefined}/></AppContext.Provider>);
    fireEvent.click(composerButton('From'));
    const restored = await composerHeader().findByLabelText('From');
    await waitFor(() => expect(restored).toHaveValue('id1'));
    expect(within(restored).getByRole('option', { name:/Updated personal.*updated@example.org/ })).toBeVisible();
    fireEvent.change(restored, { target:{ value:'id2' } });
    fireEvent.input(composerHeader().getByLabelText('To'), { target:{value:'friend@corp.example'} });
    fireEvent.input(screen.getByRole('textbox', { name:'Subject' }), { target:{value:'Use the new default'} });
    fireEvent.click(composerButton('Send'));
    await waitFor(() => expect(send).toHaveBeenCalledWith(expect.objectContaining({
      identity: expect.objectContaining({ id:'id2', email:'work@corp.example' }),
    })));
  });

  it('confirms a custom sender with Enter and moves to To without submitting',{ timeout: 20_000 }, async()=>{
    const {app}=renderWithApp(()=><Compose onClose={()=>undefined}/>);
    await app.login({username:'me@example.org',password:'p'});
    const send=vi.spyOn(app,'sendMessage').mockResolvedValue(undefined);
    fireEvent.click(composerButton('From'));
    fireEvent.change(composerHeader().getByLabelText('From'),{target:{value:'__custom_from__'}});
    const from=composerHeader().getByLabelText(/^From address for this message/) as HTMLInputElement;
    from.focus();fireEvent.input(from,{target:{value:'unfinished@'}});fireEvent.keyDown(from,{key:'Enter'});
    expect(from).toHaveFocus();
    fireEvent.input(from,{target:{value:'δοκιμή@παράδειγμα.δοκιμή'}});fireEvent.keyDown(from,{key:'Enter'});
    expect(composerHeader().getByLabelText('To')).toHaveFocus();expect(send).not.toHaveBeenCalled();
  });

  it('submits internationalized sender and recipients unchanged without browser email validation blocking SMTPUTF8',{ timeout: 20_000 }, async()=>{
    const {app}=renderWithApp(()=><Compose onClose={()=>undefined}/>);
    await app.login({username:'me@example.org',password:'p'});
    const send=vi.spyOn(app,'sendMessage').mockResolvedValue(undefined);
    fireEvent.click(composerButton('From'));
    fireEvent.change(composerHeader().getByLabelText('From'),{target:{value:'__custom_from__'}});
    const from=composerHeader().getByLabelText(/^From address for this message/) as HTMLInputElement;
    fireEvent.input(from,{target:{value:'δοκιμή@παράδειγμα.δοκιμή'}});
    fireEvent.input(composerHeader().getByLabelText('To'),{target:{value:'用户@例子.测试'}});
    expect(from.checkValidity()).toBe(true);
    fireEvent.click(composerButton('Send'));
    await waitFor(()=>expect(send).toHaveBeenCalledWith(expect.objectContaining({fromOverride:'δοκιμή@παράδειγμα.δοκιμή',to:'用户@例子.测试'})));
  });

  it('refuses invalid custom senders even when a submit event bypasses browser validation',async()=>{
    const {app}=renderWithApp(()=><Compose onClose={()=>undefined}/>);
    await app.login({username:'me@example.org',password:'p'});
    const send=vi.spyOn(app,'sendMessage').mockResolvedValue(undefined);
    fireEvent.click(composerButton('From'));
    fireEvent.change(composerHeader().getByLabelText('From'),{target:{value:'__custom_from__'}});
    const from=composerHeader().getByLabelText(/^From address for this message/) as HTMLInputElement;
    fireEvent.input(from,{target:{value:'a@example.org,b@example.org'}});
    fireEvent.input(composerHeader().getByLabelText('To'),{target:{value:'you@example.org'}});
    fireEvent.submit(from.form!);
    await screen.findByText('Enter one valid email address for the sender.');
    expect(send).not.toHaveBeenCalled();
  });

  it('expands a quick reply without losing its draft or external-recipient safeguard', async () => {
    await allowSendChecks({ 'mail.externalRecipientWarning': { value: 'warn', source: 'user', locked: false } });
    const { app } = renderWithApp(() => <Compose embedded initial={{ compact: true, mode: 'reply', to: 'alice@outside.test', cc: '', subject: 'Re: Plans', bodyText: 'Quoted text', bodyHtml: '<p>Quoted text</p>', inReplyTo: ['original@example.org'], references: [], attachments: [], quotesDecrypted: false }} onClose={() => undefined} />, { identities: IDENTITIES });
    await app.login({ username: 'me@example.org', password: 'p' });
    expect(screen.queryByTestId('compose-header')).toBeNull();
    expect(screen.queryByRole('textbox',{name:'To'})).toBeNull();
    expect(screen.getByRole('region', { name: 'Quick reply' })).toHaveTextContent('alice@outside.test');
    expect(screen.getByText(/1 outside trusted domains: .*outside.test/)).toBeVisible();
    await chooseComposeFormat((screen.getByTestId('format-toggle') as HTMLButtonElement).value==='plain'?'rich':'plain');
    fireEvent.input(screen.getByRole('textbox', { name: 'Body' }), { target: { value: 'My quick reply\nQuoted text' } });
    fireEvent.click(screen.getByRole('button', { name: 'Edit recipients and subject' }));
    expect(recipientList(composerHeader().getByLabelText('To'))).toBe('alice@outside.test');
    expect(composerHeader().getByLabelText('Subject')).toHaveValue('Re: Plans');
    expect(screen.getByRole('textbox', { name: 'Body' })).toHaveValue('My quick reply\nQuoted text');
  });

  it('sends via the chosen identity', async () => {
    const { app } = renderWithApp(() => <Compose onClose={() => undefined} />, { identities: IDENTITIES });
    await app.login({ username: 'me@example.org', password: 'p' });
    await app.loadIdentities();

    fireEvent.input(composerHeader().getByLabelText('To'), { target: { value: 'you@example.org' } });
    fireEvent.click(composerButton('From'));
    fireEvent.change(await composerHeader().findByLabelText('From'), { target: { value: 'id2' } });
    fireEvent.click(composerButton('Send'));

    // The compose flow completes (draft + submission built with the identity)
    // and surfaces the undo-send toast rather than an error.
    await waitFor(() => expect(app.pendingUndo()?.actionLabel).toBe('Undo'));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('waits for original attachment bytes and includes their hashes in the message body',async()=>{
    let finish!:(response:Response)=>void;
    const base=mockUploadFetch();vi.stubGlobal('crypto',webcrypto);
    vi.stubGlobal('fetch',vi.fn((input:RequestInfo|URL)=>String(input)==='/d'?new Promise<Response>(resolve=>{finish=resolve;}):base(input)));
    const client=makeClient();const app=createOwnedAppState(client);
    render(()=><AppContext.Provider value={app}><Compose initial={{mode:'new',to:'you@example.org',cc:'',subject:'hashes',bodyHtml:'',bodyText:'Hello',inReplyTo:[],references:[],attachments:[{name:'file.txt',blobId:'original',size:3,contentType:'text/plain'}],quotesDecrypted:false}} onClose={()=>undefined}/></AppContext.Provider>);
    await app.login({username:'me@example.org',password:'p'});
    await chooseComposeFormat('plain');
    fireEvent.click(screen.getByLabelText('Include SHA-256 hashes of attached files'));
    await waitFor(()=>expect(finish).toBeTypeOf('function'));
    fireEvent.click(composerButton('Send'));expect(sendCount(client)).toBe(0);
    finish(new Response('abc'));
    await waitFor(()=>expect(screen.queryByTestId('compose-hash-status')).toBeNull());
    fireEvent.click(composerButton('Send'));
    await waitFor(()=>expect(sendCount(client)).toBe(1));
    expect(JSON.stringify(sentBody(client))).toContain('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    const draft=(sentRequest(client).methodCalls[0]![1].create as Record<string,Record<string,unknown>>).draft!;
    expect(draft.attachments).toEqual([expect.objectContaining({blobId:'original',name:'file.txt'})]);
  });

  it('sends the checksums of an HTML message as a separate block with spacing, a separator and a heading, not as preformatted text',async()=>{
    let finish!:(response:Response)=>void;
    reportOffline(false); // a failed request in an earlier test can leave the client offline, and the session is then never read
    const base=mockUploadFetch();vi.stubGlobal('crypto',webcrypto);
    vi.stubGlobal('fetch',vi.fn((input:RequestInfo|URL)=>String(input)==='/d'?new Promise<Response>(resolve=>{finish=resolve;}):base(input)));
    const client=makeClient();const app=createOwnedAppState(client);
    render(()=><AppContext.Provider value={app}><Compose initial={{mode:'new',to:'you@example.org',cc:'',subject:'hashes',bodyHtml:'',bodyText:'Hello',inReplyTo:[],references:[],attachments:[{name:'file.txt',blobId:'original',size:3,contentType:'text/plain'}],quotesDecrypted:false}} onClose={()=>undefined}/></AppContext.Provider>);
    await app.login({username:'me@example.org',password:'p'});
    await chooseComposeFormat('html');
    const frame=await screen.findByTitle('Visual editor') as HTMLIFrameElement;
    await waitFor(()=>expect(frame.contentDocument?.getElementById('mw-native-editor')).not.toBeNull());
    const editor=frame.contentDocument!.getElementById('mw-native-editor')!;
    editor.innerHTML='<p>Hello</p>';fireEvent.input(editor);
    // The option may still be on from an earlier composer in this file; click it only when it is off.
    const hashes=screen.getByLabelText('Include SHA-256 hashes of attached files') as HTMLInputElement;if(!hashes.checked)fireEvent.click(hashes);
    await waitFor(()=>expect(finish).toBeTypeOf('function'),{timeout:10_000});
    finish(new Response('abc'));
    await waitFor(()=>expect(screen.queryByTestId('compose-hash-status')).toBeNull());
    fireEvent.click(composerButton('Send'));
    await waitFor(()=>expect(sendCount(client)).toBe(1));
    const value=(sentBody(client) as {body:{value:string}}).body.value;
    const doc=new DOMParser().parseFromString(value,'text/html');
    expect(doc.querySelector('pre')).toBeNull();
    const heading=Array.from(doc.body.querySelectorAll('div')).find(el=>el.textContent==='SHA-256 checksums')!;
    expect(heading).toBeDefined();
    const block=heading.parentElement as HTMLElement;
    expect(block.style.marginTop).toBe('24px');
    expect(block.style.borderTop).toBe('1px solid rgb(200, 200, 200)');
    expect(block.textContent).toContain('file.txt — ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(block.querySelector('code')?.textContent).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(doc.body.textContent!.indexOf('Hello')).toBeLessThan(doc.body.textContent!.indexOf('SHA-256 checksums'));
  },20_000);

  /** A reply with one attached file and checksums on, sent after `write` filled the body; returns the sent body value. */
  async function sendReplyWithChecksums(format:'plain'|'html',write:()=>Promise<void>|void):Promise<string>{
    let finish!:(response:Response)=>void;
    reportOffline(false); // a failed request in an earlier test can leave the client offline, and the session is then never read
    const base=mockUploadFetch();vi.stubGlobal('crypto',webcrypto);
    vi.stubGlobal('fetch',vi.fn((input:RequestInfo|URL)=>String(input)==='/d'?new Promise<Response>(resolve=>{finish=resolve;}):base(input)));
    const client=makeClient();const app=createOwnedAppState(client);
    render(()=><AppContext.Provider value={app}><Compose initial={{mode:'reply',to:'you@example.org',cc:'',subject:'Re: report',bodyHtml:'',bodyText:`${QUOTE_HEADER}\n> Can you send the report?`,inReplyTo:[],references:[],attachments:[{name:'file.txt',blobId:'original',size:3,contentType:'text/plain'}],quotesDecrypted:false}} onClose={()=>undefined}/></AppContext.Provider>);
    await app.login({username:'me@example.org',password:'p'});
    await chooseComposeFormat(format);
    await write();
    // The option may still be on from an earlier composer in this file; click it only when it is off.
    const hashes=screen.getByLabelText('Include SHA-256 hashes of attached files') as HTMLInputElement;if(!hashes.checked)fireEvent.click(hashes);
    await waitFor(()=>expect(finish).toBeTypeOf('function'),{timeout:10_000});
    finish(new Response('abc'));
    await waitFor(()=>expect(screen.queryByTestId('compose-hash-status')).toBeNull());
    fireEvent.click(composerButton('Send'));
    await waitFor(()=>expect(sendCount(client)).toBe(1));
    return (sentBody(client) as {body:{value:string}}).body.value;
  }
  const QUOTE_HEADER='On 5 Dec 2026, Bea wrote:';
  const ABC_HEX='ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';

  it('puts the checksums of a plain-text reply above the quoted text, after the own text',async()=>{
    const text=await sendReplyWithChecksums('plain',()=>{
      fireEvent.input(screen.getByRole('textbox', { name: 'Body' }),{target:{value:`Here it is.\n\n${QUOTE_HEADER}\n> Can you send the report?`}});
    });
    expect(text).toContain(`Here it is.\n\n${CHECKSUM_TEXT_SEPARATOR}\nSHA-256 checksums\nfile.txt — ${ABC_HEX}\n\n${QUOTE_HEADER}\n> Can you send the report?`);
  },20_000);

  it('puts the checksums of an HTML reply above the quoted text, after the own text',async()=>{
    const value=await sendReplyWithChecksums('html',async()=>{
      const frame=await screen.findByTitle('Visual editor') as HTMLIFrameElement;
      await waitFor(()=>expect(frame.contentDocument?.getElementById('mw-native-editor')).not.toBeNull());
      const editor=frame.contentDocument!.getElementById('mw-native-editor')!;
      editor.innerHTML=`<p>Here it is.</p><p>${QUOTE_HEADER}</p><blockquote><p>Can you send the report?</p></blockquote>`;
      fireEvent.input(editor);
    });
    const doc=new DOMParser().parseFromString(value,'text/html');
    expect(doc.querySelector('pre')).toBeNull();
    const block=Array.from(doc.body.querySelectorAll('div')).find(el=>el.firstElementChild?.textContent==='SHA-256 checksums')!;
    expect(block).toBeDefined();
    expect(block.nextElementSibling?.textContent).toBe(QUOTE_HEADER);
    expect(block.closest('blockquote')).toBeNull();
    const text=doc.body.textContent!;
    expect(text.indexOf('Here it is.')).toBeLessThan(text.indexOf('SHA-256 checksums'));
    expect(text.indexOf(ABC_HEX)).toBeLessThan(text.indexOf('Can you send the report?'));
  },20_000);

  it('persists the actual reply pane destination across draft resume without main reader context',async()=>{
    const client=makeClient();const app=createOwnedAppState(client);await app.login({username:'me@example.org',password:'p'});
    const target=app.mailboxes().find(box=>box.role==='inbox')!;expect(target).toBeDefined();
    await loadSettings({refresh:true,fetcher:async()=>json({settings:{...SEND_CHECKS_OFF,'mail.replyCopyToOriginal':{value:true,source:'user',locked:false}}})});
    const mounted=render(()=><AppContext.Provider value={app}><Compose initial={{mode:'reply',to:'you@example.org',cc:'',subject:'reply',bodyHtml:'',bodyText:'Hello',inReplyTo:[],references:[],attachments:[],quotesDecrypted:false,source:{emailId:'different-reader-pane',keyword:'$answered'},sourceMailboxId:target.id,sourceMailboxIds:[target.id]}} onClose={()=>undefined}/></AppContext.Provider>);
    await waitFor(()=>expect(listDrafts('acct1','test-storage-authority-acct1').some(draft=>draft.sentMailboxId===target.id)).toBe(true),{timeout:3000});
    const saved=listDrafts('acct1','test-storage-authority-acct1').find(draft=>draft.sentMailboxId===target.id)!;mounted.unmount();
    render(()=><AppContext.Provider value={app}><Compose resumeDraftId={saved.id} onClose={()=>undefined}/></AppContext.Provider>);
    await waitFor(()=>expect(recipientList(composerHeader().getByLabelText('To'))).toBe('you@example.org'));
    await structuredComposeEditor();
    fireEvent.click(composerButton('Send'));await waitFor(()=>expect(sendCount(client)).toBe(1));
    const submit=sentRequest(client).methodCalls.find(call=>call[0]==='EmailSubmission/set')![1];
    expect(submit.onSuccessUpdateEmail).toEqual({'#send':{mailboxIds:{[target.id]:true},'keywords/$draft':null}});
    clearSettings();
  });

  it('applies identity Bcc defaults while preserving a user edit',async()=>{
    const {app}=renderWithApp(()=><Compose onClose={()=>undefined}/>,{identities:IDENTITIES.map((identity,index)=>({...identity,autoBcc:index===0?'audit@example.org':'archive@example.org'}))});
    await app.login({username:'me@example.org',password:'p'});await app.loadIdentities();
    const fields=within(screen.getByTestId('compose-header-body'));
    fireEvent.click(composerButton('From'));
    fireEvent.change(fields.getByLabelText('From'),{target:{value:'id1'}});
    expect(recipientList(fields.getByLabelText('Bcc'))).toBe('audit@example.org');
    fireEvent.change(fields.getByLabelText('From'),{target:{value:'id2'}});
    expect(recipientList(fields.getByLabelText('Bcc'))).toBe('archive@example.org');
    fireEvent.input(fields.getByLabelText('Bcc'),{target:{value:'personal@example.org'}});
    fireEvent.change(fields.getByLabelText('From'),{target:{value:'id1'}});
    // The typed address joins the default chip in the box; switching identity keeps the user's edit.
    expect(recipientList(fields.getByLabelText('Bcc'))).toBe('archive@example.org, personal@example.org');
  });

  it('switches the Send button to Schedule when a send-later time is set', () => {
    renderWithApp(() => <Compose onClose={() => undefined} />);
    const later = screen.getByLabelText('Send later');
    fireEvent.input(later, { target: { value: '2099-01-01T09:00' } });
    expect(screen.getByRole('button', { name: 'Schedule' })).toBeInTheDocument();
  });

  // ── V7 (e14b): GAL / Assist / Nextcloud last-mile mailbox integration ────────

  it('surfaces GAL autocomplete in the recipient field when a directory is configured', async () => {
    const { app } = renderWithApp(() => <Compose onClose={() => undefined} />, {
      deps: { directoryFetcher },
    });
    app.directory.setEnabled(true);
    fireEvent.input(composerHeader().getByLabelText('To'), { target: { value: 'ali' } });
    const listbox = await screen.findByRole('listbox', { name: 'Directory matches' });
    expect(within(listbox).getByText('Alice Example')).toBeInTheDocument();
    // Picking a person inserts their directory address as a recipient.
    fireEvent.click(within(listbox).getByText('Alice Example'));
    expect(recipientList(composerHeader().getByLabelText('To'))).toContain('alice@corp.example');
  });

  it('expands a distribution group to its leaf recipients before send', async () => {
    const { app } = renderWithApp(() => <Compose onClose={() => undefined} />, {
      deps: { directoryFetcher },
    });
    app.directory.setEnabled(true);
    fireEvent.input(composerHeader().getByLabelText('To'), { target: { value: 'team' } });
    const listbox = await screen.findByRole('listbox', { name: 'Directory matches' });
    fireEvent.click(within(listbox).getByText('Team All'));

    // The group is addressed and the expand-before-send control appears.
    const panel = await screen.findByTestId('group-expand');
    fireEvent.click(within(panel).getByRole('button', { name: /who is actually in this/i }));
    await within(panel).findByTestId('member-count');
    fireEvent.click(within(panel).getByRole('button', { name: /Replace group with 2 recipients/i }));

    const to = recipientList(composerHeader().getByLabelText('To'));
    expect(to).toContain('bob@corp.example');
    expect(to).toContain('carol@corp.example');
    expect(to).not.toContain('team@corp.example');
  });

  it('shows the inline Assist composer tools when the gateway is enabled', async () => {
    const { app } = renderWithApp(() => <Compose onClose={() => undefined} />, {
      deps: { assistService: enabledAssistService() },
    });
    await app.assist.loadConfig();
    expect(await screen.findByTestId('compose-assist')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', {name:'Insert'}));
    // The tools open under the ribbon's Assist button (t38: nothing adds a fourth row).
    const assist = within(screen.getByTestId('compose-assist')).getAllByRole('button')[0]!;
    expect(assist).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(assist);
    expect(assist).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Fix grammar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Proofread subject' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveAttribute('spellcheck', 'true');
  });

  // The composer passes the draft's provenance and the Drafts mailbox id, so the
  // server's redaction and folder ceiling see the right labels.
  for (const quotesDecrypted of [false, true]) {
    it(`labels the composer tools' context ${quotesDecrypted ? 'e2ee-decrypted for a draft quoting decrypted mail' : 'plain for an ordinary draft'}`, async () => {
      const sent: Array<{ input: { context: Array<{ kind: string; folder: string }> } }> = [];
      const service = new AssistService(async (input: string, init?: RequestInit) => {
        if (input.includes('/api/assist/config')) {
          return json({ availability: 'enabled', capabilities: ['grammar'], endpoint_host: 'assist.local', include_e2ee: true, include_attachments: false });
        }
        if (input.includes('/api/assist/invoke')) {
          sent.push(JSON.parse(String(init?.body ?? '{}')) as (typeof sent)[number]);
          return json({ text: 'Fixed.', disclosure: { endpoint_host: 'assist.local', sent: [], withheld: [] } });
        }
        return json({}, 404);
      });
      const initial = { mode: 'reply' as const, to: 'alice@outside.test', cc: '', subject: 'Re: Plans', bodyText: 'Quoted text', bodyHtml: '<p>Quoted text</p>', inReplyTo: [], references: [], attachments: [], quotesDecrypted };
      const { app } = renderWithApp(() => <Compose onClose={() => undefined} initial={initial} />, { deps: { assistService: service } });
      await app.assist.loadConfig();
      fireEvent.click(screen.getByRole('tab', { name: 'Insert' }));
      fireEvent.click(within(await screen.findByTestId('compose-assist')).getAllByRole('button')[0]!);
      fireEvent.click(screen.getByRole('button', { name: 'Fix grammar' }));
      await waitFor(() => expect(sent).toHaveLength(1));
      const item = sent[0]!.input.context[0]!;
      expect(item.kind).toBe(quotesDecrypted ? 'e2ee-decrypted' : 'plain');
      expect(item.folder).toBe(app.draftsMailboxId() ?? '');
    });
  }

  // A composition quoting decrypted mail is never stored (Compose.reply.test.tsx
  // "is never written to the local drafts store"), so a reopened draft holds only
  // text that was stored as ordinary mail and is labelled plain.
  it('labels a reopened saved draft plain', async () => {
    const sent: Array<{ input: { context: Array<{ kind: string; text: string }> } }> = [];
    const service = new AssistService(async (input: string, init?: RequestInit) => {
      if (input.includes('/api/assist/config')) {
        return json({ availability: 'enabled', capabilities: ['grammar'], endpoint_host: 'assist.local', include_e2ee: false, include_attachments: false });
      }
      if (input.includes('/api/assist/invoke')) {
        sent.push(JSON.parse(String(init?.body ?? '{}')) as (typeof sent)[number]);
        return json({ text: 'Fixed.', disclosure: { endpoint_host: 'assist.local', sent: [], withheld: [] } });
      }
      return json({}, 404);
    });
    saveDraft({ id: 'reopen-assist', accountId: 'acct1', storageAuthority: 'test-storage-authority-acct1', bodyFormat: 'plain', to: 'you@example.org', subject: 'Reopened', bodyText: 'Saved words', bodyHtml: '', savedAt: 1 });
    const { app } = renderWithApp(() => <Compose resumeDraftId="reopen-assist" onClose={() => undefined} />, { deps: { assistService: service } });
    await app.login({ username: 'me@example.org', password: 'p' });
    await app.assist.loadConfig();
    fireEvent.click(screen.getByRole('tab', { name: 'Insert' }));
    fireEvent.click(within(await screen.findByTestId('compose-assist')).getAllByRole('button')[0]!);
    fireEvent.click(screen.getByRole('button', { name: 'Fix grammar' }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]!.input.context[0]).toMatchObject({ kind: 'plain', text: expect.stringContaining('Saved words') });
  }, 30_000);

  it('withholds a draft quoting decrypted mail when decrypted content is not allowed', async () => {
    const invoked: string[] = [];
    const service = new AssistService(async (input: string) => {
      if (input.includes('/api/assist/config')) {
        return json({ availability: 'enabled', capabilities: ['grammar'], endpoint_host: 'assist.local', include_e2ee: false, include_attachments: false });
      }
      if (input.includes('/api/assist/invoke')) invoked.push(input);
      return json({}, 404);
    });
    const initial = { mode: 'reply' as const, to: 'alice@outside.test', cc: '', subject: 'Re: Plans', bodyText: 'Quoted text', bodyHtml: '<p>Quoted text</p>', inReplyTo: [], references: [], attachments: [], quotesDecrypted: true };
    const { app } = renderWithApp(() => <Compose onClose={() => undefined} initial={initial} />, { deps: { assistService: service } });
    await app.assist.loadConfig();
    fireEvent.click(screen.getByRole('tab', { name: 'Insert' }));
    fireEvent.click(within(await screen.findByTestId('compose-assist')).getAllByRole('button')[0]!);
    fireEvent.click(screen.getByRole('button', { name: 'Fix grammar' }));
    expect(await screen.findByText(/may contain text from an encrypted message/)).toBeInTheDocument();
    expect(invoked).toEqual([]);
  });

  it('attaches a Nextcloud file into the composer', async () => {
    const { app } = renderWithApp(() => <Compose onClose={() => undefined} />, {
      deps: { nextcloudFetcher },
    });
    await app.login({ username: 'me@example.org', password: 'p' });
    app.nextcloud.setEnabled(true);
    fireEvent.click(screen.getByRole('tab', {name:'Insert'}));
    fireEvent.click(await screen.findByRole('button', { name: 'Attach from Nextcloud' }));
    // The picker lists the linked Nextcloud; select the file then attach it.
    const file = await screen.findByText('report.pdf');
    fireEvent.click(file);
    fireEvent.click(await screen.findByRole('button', { name: /Attach 1 file/i }));
    const list = await screen.findByTestId('compose-attachments');
    expect(within(list).getByText('report.pdf')).toBeInTheDocument();
  });

  it('opens the signing-key unlock panel when the sign toggle is switched on', async () => {
    renderWithApp(() => <Compose onClose={() => undefined} />);
    fireEvent.input(composerHeader().getByLabelText('To'), { target: { value: 'you@example.org' } });
    // Enabling the sign toggle while the signing key is locked prompts to unlock
    // it (once per composer) rather than sending silently unsigned.
    fireEvent.click(await screen.findByTestId('sign-toggle'));
    expect(await screen.findByTestId('compose-sign-unlock')).toBeInTheDocument();
    expect(screen.getByTestId('sign-passphrase')).toBeInTheDocument();
  });

  // ── 26.15 (§1): new-file local blob upload ───────────────────────────────────

  /** A global-`fetch` double for the composer's OWN `jmapClient` (created via
   *  `createConfiguredClient()`, which uses the global `fetch`): serves the
   *  session probe (uploadUrl + a small `maxSizeUpload`) and the per-account
   *  upload endpoint. The harness `app` still uses its own fake client. */
  function mockUploadFetch(): ReturnType<typeof vi.fn> {
    return vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/jmap/session')) {
        return json({
          capabilities: { 'urn:ietf:params:jmap:core': { maxSizeUpload: 20 } },
          accounts: {},
          primaryAccounts: {},
          username: 'me@example.org',
          apiUrl: '/jmap/api',
          downloadUrl: '/d',
          uploadUrl: '/jmap/upload/{accountId}',
          eventSourceUrl: '/e',
          state: 's0',
        });
      }
      if (url.includes('/jmap/upload/')) {
        return json({ accountId: 'acct1', blobId: 'Ublob-file-1', type: 'text/plain', size: 5 });
      }
      return json({}, 404);
    });
  }

  afterEach(() => vi.unstubAllGlobals());

  it('uploads a locally-picked file and adds it as an attachment', async () => {
    vi.stubGlobal('fetch', mockUploadFetch());
    const { app } = renderWithApp(() => <Compose onClose={() => undefined} />, { identities: IDENTITIES });
    await app.login({ username: 'me@example.org', password: 'p' });

    const input = (await waitFor(() => filePicker('Attach a file'))) as HTMLInputElement;
    // The picker enables once the session probe lands (uploadUrl + accountId).
    await waitFor(() => expect(input.disabled).toBe(false));
    const selectFile = vi.spyOn(input, 'click').mockImplementation(() => undefined);
    fireEvent.click(screen.getByRole('button', {name:'Attach a file'}));
    expect(selectFile).toHaveBeenCalledOnce();
    selectFile.mockRestore();

    const file = new File(['hello'], 'note.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [file] } });

    const list = await screen.findByTestId('compose-attachments');
    expect(within(list).getByText('note.txt')).toBeInTheDocument();
  });

  it('the Attach file button applies the attachment policy: a blocked type is refused and nothing is uploaded', async () => {
    const base = mockUploadFetch();
    const policy = { previewAllowed: true, downloadAllowed: true, maxBytes: 0, allowedExtensions: [], blockedExtensions: ['exe'], warnExtensions: [], allowedMimeTypes: [], blockedMimeTypes: [], warnMimeTypes: [] };
    const spy = vi.fn((input: RequestInfo | URL) => String(input).includes('/api/attachments/policy') ? Promise.resolve(new Response(JSON.stringify(policy), { status: 200, headers: { 'content-type': 'application/json' } })) : base(input));
    vi.stubGlobal('fetch', spy);
    const { app } = renderWithApp(() => <Compose onClose={() => undefined} />, { identities: IDENTITIES });
    await app.login({ username: 'me@example.org', password: 'p' });
    fireEvent.click(screen.getByRole('tab', { name: 'Insert' }));
    const input = (await waitFor(() => filePicker('Attach a file'))) as HTMLInputElement;
    await waitFor(() => expect(input.disabled).toBe(false));
    // The composer mounts before this login, so its mount-time policy read is fenced off by the
    // authority change (52f13d629/15a62f95e); the pick itself loads the policy before deciding.
    fireEvent.change(input, { target: { files: [new File(['MZ'], 'setup.exe', { type: 'application/x-msdownload' }), new File(['hi'], 'note.txt', { type: 'text/plain' })] } });
    const list = await screen.findByTestId('compose-attachments');
    expect(within(list).getByText('note.txt')).toBeInTheDocument();
    expect(within(list).queryByText('setup.exe')).toBeNull();
    expect(await screen.findByText(/not allowed by the attachment policy/)).toBeInTheDocument();
    expect(spy.mock.calls.some((c) => String(c[0]).includes('/api/attachments/policy'))).toBe(true);
    expect(spy.mock.calls.filter((c) => String(c[0]).includes('/jmap/upload/'))).toHaveLength(1);
  });

  it('keeps the composer open while an attachment upload is pending', async () => {
    const baseFetch=mockUploadFetch();let finish!:(response:Response)=>void;
    vi.stubGlobal('fetch',vi.fn((input:RequestInfo|URL)=>String(input).includes('/jmap/upload/')?new Promise<Response>(resolve=>{finish=resolve;}):baseFetch(input)));
    const close=vi.fn();const {app}=renderWithApp(()=><Compose onClose={close}/>,{identities:IDENTITIES});
    await app.login({username:'me@example.org',password:'p'});
    const input=await waitFor(() => filePicker('Attach a file'));await waitFor(()=>expect(input).toBeEnabled());
    fireEvent.change(input,{target:{files:[new File(['hello'],'pending.txt',{type:'text/plain'})]}});
    await waitFor(()=>expect(finish).toBeTypeOf('function'));
    fireEvent.click(screen.getByRole('button',{name:/^Close$/}));expect(close).not.toHaveBeenCalled();
    finish(json({accountId:'acct1',blobId:'Ublob-file-1',type:'text/plain',size:5}));
    expect(await screen.findByText('pending.txt')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:/^Close$/}));await waitFor(()=>expect(close).toHaveBeenCalledOnce());
  });

  it('does not upload the next file after its composer is disposed while an upload rejects', async () => {
    const baseFetch=mockUploadFetch();let rejectUpload!:(error:Error)=>void;
    const fetcher=vi.fn((input:RequestInfo|URL)=>String(input).includes('/jmap/upload/')?new Promise<Response>((_resolve,reject)=>{rejectUpload=reject;}):baseFetch(input));
    vi.stubGlobal('fetch',fetcher);
    const {app,result}=renderWithApp(()=><Compose onClose={()=>undefined}/>,{identities:IDENTITIES});
    await app.login({username:'me@example.org',password:'p'});
    const input=await waitFor(() => filePicker('Attach a file'));await waitFor(()=>expect(input).toBeEnabled());
    fireEvent.change(input,{target:{files:[new File(['one'],'one.txt'),new File(['two'],'two.txt')]}});
    await waitFor(()=>expect(rejectUpload).toBeTypeOf('function'));
    result.unmount();
    rejectUpload(new Error('Mailbox changed'));
    await new Promise(resolve=>setTimeout(resolve,0));
    expect(fetcher.mock.calls.filter(call=>String(call[0]).includes('/jmap/upload/'))).toHaveLength(1);
  });

  it('refuses a file larger than the upload limit and never uploads it', async () => {
    const fetchSpy = mockUploadFetch();
    vi.stubGlobal('fetch', fetchSpy);
    const { app } = renderWithApp(() => <Compose onClose={() => undefined} />, { identities: IDENTITIES });
    await app.login({ username: 'me@example.org', password: 'p' });

    fireEvent.click(screen.getByRole('tab', {name:'Insert'}));
    const input = (await waitFor(() => filePicker('Attach a file'))) as HTMLInputElement;
    await waitFor(() => expect(input.disabled).toBe(false));

    // The mocked session caps uploads at 20 bytes; this file is over it.
    const big = new File(['x'.repeat(64)], 'big.bin', { type: 'application/octet-stream' });
    fireEvent.change(input, { target: { files: [big] } });

    const attach = screen.getByTestId('compose-attach');
    expect(await within(attach).findByRole('alert')).toHaveTextContent(/maximum upload size/i);
    // Nothing attached, and the upload endpoint was never hit (only the probe).
    expect(screen.queryByTestId('compose-attachments')).toBeNull();
    const uploadCalls = fetchSpy.mock.calls.filter((c) => String(c[0]).includes('/jmap/upload/'));
    expect(uploadCalls).toHaveLength(0);
  });

  it('inserts an original Nextcloud share description even with leetspeak interface enabled (t39)', async () => {
    vi.stubGlobal('fetch', mockUploadFetch());
    const calls: string[] = [];
    const cloud = async (input: string, init?: RequestInit): Promise<Response> => {
      calls.push(`${init?.method ?? 'GET'} ${input.split('?')[0]}`);
      if (input.endsWith('/api/nextcloud/upload')) return json({ transfer: 'e'.repeat(32), path: '/Mail attachments/big.bin', chunkBytes: 32 });
      if (input.includes('/finish')) return json({ path: '/Mail attachments/big.bin', name: 'big.bin', size: 64 });
      if (input.includes('/api/nextcloud/share-link')) return json({ url: 'https://cloud.example/s/Tok', expiresAt: '2026-12-31', passwordProtected: true });
      if (init?.method === 'PUT') return new Response(null, { status: 204 });
      return nextcloudFetcher(input);
    };
    const { app } = renderWithApp(() => <Compose onClose={() => undefined} />, { identities: IDENTITIES, deps: { nextcloudFetcher: cloud } });
    await app.login({ username: 'me@example.org', password: 'p' });
    app.nextcloud.setEnabled(true);
    await chooseComposeFormat('plain');
    fireEvent.click(screen.getByRole('tab', { name: 'Insert' }));
    const input = (await waitFor(() => filePicker('Attach a file'))) as HTMLInputElement;
    await waitFor(() => expect(input.disabled).toBe(false));
    fireEvent.change(input, { target: { files: [new File(['x'.repeat(64)], 'big.bin')] } });
    // No size refusal: the share-link panel takes the file instead.
    const panel = await screen.findByTestId('compose-share-link');
    expect(within(screen.getByTestId('compose-attach')).queryByRole('alert')).toBeNull();
    const go = within(panel).getByRole('button', { name: 'Upload and insert link' });
    await waitFor(() => expect(go).toBeEnabled());
    setAdminLeetspeak(true);expect(t('nextcloud-share-body-password')).not.toBe('The link is password-protected.');
    fireEvent.click(go);
    await waitFor(() => expect(screen.queryByTestId('compose-share-link')).toBeNull());
    const body = screen.getByLabelText(t('mail-compose-body')) as HTMLTextAreaElement;
    expect(body.value).toContain('big.bin (0 MB): https://cloud.example/s/Tok');
    expect(body.value).toContain('The link works until 2026-12-31. The link is password-protected.');
    expect(calls.filter((call) => call.startsWith('PUT'))).toHaveLength(2);
    expect(screen.queryByTestId('compose-attachments')).toBeNull();
  });

  it('is unchanged when Assist is disabled and no directory/Nextcloud is configured', async () => {
    renderWithApp(() => <Compose onClose={() => undefined} />);
    // Type a recipient — contacts autocomplete still works; NO directory GAL, no
    // Assist tools, no Nextcloud affordance render (disabled-path regression).
    fireEvent.input(composerHeader().getByLabelText('To'), { target: { value: 'someone' } });
    // Give any probe/debounce a chance; nothing gated should appear.
    await waitFor(() => expect(composerHeader().getByLabelText('To')).toBeInTheDocument());
    expect(screen.queryByTestId('compose-gal')).toBeNull();
    expect(screen.queryByRole('listbox', { name: 'Directory matches' })).toBeNull();
    expect(screen.queryByTestId('compose-assist')).toBeNull();
    expect(screen.queryByTestId('compose-nextcloud')).toBeNull();
    // The core composer contract is intact.
    expect(composerButton('Send')).toBeInTheDocument();
  });

  // ── 26.16 (W1): rich-text editor + plain-text / format=flowed toggle ─────────

  it('defaults to visual native HTML with the full ribbon and source view, then switches to plain text', async () => {
    renderWithApp(() => <Compose onClose={() => undefined} />);
    expect(await screen.findByTitle('Visual editor')).toBeInTheDocument();
    expect(screen.getByRole('tab',{name:'Message'})).toHaveAttribute('aria-selected','true');
    expect(screen.getByTestId('rt-message-bold')).toBeInTheDocument();
    expect(screen.getByTestId('format-toggle')).toHaveValue('html');
    expect(screen.getByRole('tab',{name:'Visual editor'})).toHaveAttribute('aria-selected','true');
    expect(screen.getByRole('tab',{name:'HTML source'})).toBeInTheDocument();
    for(const group of ['rt-group-font','rt-group-paragraph','rt-group-insert','rt-group-table'])expect(document.querySelector(`[data-testid="${group}"]`)).not.toBeNull();
    await chooseComposeFormat('plain');
    expect(screen.queryByTestId('compose-richtext')).toBeNull();
    expect((screen.getByRole('textbox', { name: 'Body' }) as HTMLElement).tagName).toBe('TEXTAREA');
  });
  it('keeps the plain-text-only feature gate when new composers default to HTML',async()=>{
    const {app}=renderWithApp(()=><Compose onClose={()=>undefined}/>);
    await app.login({username:'me@example.org',password:'p'});
    try{
      await loadFeatures({refresh:true,fetcher:async()=>json({features:{'compose.rich_text':{enabled:false,limits:{},settings:{}}}})});
      await waitFor(()=>expect(screen.queryByTitle('Visual editor')).toBeNull());
      expect(screen.queryByTestId('format-toggle')).toBeNull();
      const body=screen.getByRole('textbox', { name: 'Body' });expect(body.tagName).toBe('TEXTAREA');
      const send=vi.spyOn(app,'sendMessage').mockResolvedValue(undefined);
      fireEvent.input(body,{target:{value:'Literal <b>plain</b>'}});fireEvent.input(composerHeader().getByLabelText('To'),{target:{value:'you@example.org'}});
      fireEvent.click(composerButton('Send'));
      await waitFor(()=>expect(send).toHaveBeenCalledWith(expect.objectContaining({htmlBody:'',textBody:'Literal <b>plain</b>'})));
    }finally{clearFeatures();}
  });

  it('round-trips generated markup through HTML source and keeps plain text separate', {timeout: 15_000}, async()=>{
    renderWithApp(()=><Compose embedded onClose={()=>undefined}/>);
    await structuredComposeEditor();
    await chooseComposeFormat('html');
    const frame=await screen.findByTitle('Visual editor') as HTMLIFrameElement;
    const view=frame.contentWindow as (Window&{CSSStyleSheet:typeof CSSStyleSheet})|null;
    if(view&&!view.CSSStyleSheet.prototype.replaceSync)Object.defineProperty(view.CSSStyleSheet.prototype,'replaceSync',{value:()=>{},configurable:true});
    frame.contentDocument!.documentElement.setAttribute('data-mw-native-document','true');fireEvent.load(frame);
    fireEvent.click(await screen.findByRole('tab',{name:'HTML source'}));
    fireEvent.input(await screen.findByRole('textbox',{name:'HTML source'}),{target:{value:'<h2>Heading</h2><p><strong>Bold</strong> text</p>'}});
    await chooseComposeFormat('rich');
    const editor=await structuredComposeEditor();
    expect(editor.querySelector('h2')).toHaveTextContent('Heading');
    expect(editor.querySelector('strong')).toHaveTextContent('Bold');
    await chooseComposeFormat('html');
    const again=await screen.findByTitle('Visual editor') as HTMLIFrameElement;
    const againView=again.contentWindow as (Window&{CSSStyleSheet:typeof CSSStyleSheet})|null;
    if(againView&&!againView.CSSStyleSheet.prototype.replaceSync)Object.defineProperty(againView.CSSStyleSheet.prototype,'replaceSync',{value:()=>{},configurable:true});
    again.contentDocument!.documentElement.setAttribute('data-mw-native-document','true');fireEvent.load(again);
    fireEvent.click(await screen.findByRole('tab',{name:'HTML source'}));
    expect(await screen.findByRole('textbox',{name:'HTML source'})).toHaveValue('<h2>Heading</h2><p><strong>Bold</strong> text</p>');
    await chooseComposeFormat('plain');
    expect(await screen.findByLabelText('Body')).toHaveValue('Heading\n\nBold text');
    expect(screen.queryByRole('button',{name:/^Close$/})).toBeNull();
    expect(screen.queryByRole('button',{name:'Cancel'})).toBeNull();
  });

  it('round-trips the body text between plain and rich modes', async () => {
    renderWithApp(() => <Compose onClose={() => undefined} />);
    await structuredComposeEditor();
    await chooseComposeFormat((screen.getByTestId('format-toggle') as HTMLButtonElement).value==='plain'?'rich':'plain'); // rich -> plain
    fireEvent.input(screen.getByRole('textbox', { name: 'Body' }), { target: { value: 'hello\nworld' } });
    await chooseComposeFormat((screen.getByTestId('format-toggle') as HTMLButtonElement).value==='plain'?'rich':'plain'); // plain -> rich (seeds editor)
    await structuredComposeEditor();
    await chooseComposeFormat((screen.getByTestId('format-toggle') as HTMLButtonElement).value==='plain'?'rich':'plain'); // rich -> plain
    expect((screen.getByRole('textbox', { name: 'Body' }) as HTMLTextAreaElement).value).toBe('hello\nworld');
  });

  // ── The send payload, whole ─────────────────────────────────────────────────

  /** A composer over a client whose calls the test can read back. */
  async function composeWithClient(opts: Parameters<typeof makeClient>[0] = {},format:'rich'|'html'|null='rich') {
    const client = makeClient(opts);
    const app = createOwnedAppState(client);
    await app.login({ username: 'me@example.org', password: 'p' });
    const onClose = vi.fn();
    render(() => (
      <AppContext.Provider value={app}>
        <Compose onClose={onClose} />
      </AppContext.Provider>
    ));
    if(format==='html')await chooseComposeFormat('html');else if(format==='rich')await structuredComposeEditor();
    return { client, app, onClose };
  }

  /** How many compose+submit requests the client was handed. */
  function sendCount(client: ReturnType<typeof makeClient>): number {
    return vi
      .mocked(client.jmap)
      .mock.calls.filter((c) => c[0].methodCalls.some((m) => m[0] === 'EmailSubmission/set' && 'create' in m[1]))
      .length;
  }

  /** The body the one send carried. */
  it('requires renewed confirmation when external recipients change before sending', async () => {
    const { client, app } = await composeWithClient({ identities: IDENTITIES });
    await app.loadIdentities();
    await allowSendChecks({
      'mail.externalRecipientWarning': { value: 'confirm', source: 'global', locked: true },
      'mail.trustedRecipientDomains': { value: ['partner.test'], source: 'global', locked: true },
    });
    await fillPlain('Hello', 'recipient@outside.test');
    fireEvent.click(composerButton('Send'));
    // The status bar can replace its nodes as Send settles. Check the live error in each retry.
    await waitFor(() => expect(within(screen.getByTestId('compose-status-error'))
      .getByText('Review and confirm the external recipients before sending.')).toBeVisible());
    expect(sendCount(client)).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Mark reviewed' }));
    expect(screen.getByTestId('compose-status-external')).toHaveTextContent('External recipients reviewed');
    fireEvent.input(composerHeader().getByLabelText('To'), { target: { value: 'different@outside.test' } });
    expect(screen.getByRole('button', { name: 'Mark reviewed' })).toBeInTheDocument();
    fireEvent.click(composerButton('Send'));
    await waitFor(() => expect(composerButton('Send')).toBeEnabled());
    expect(sendCount(client)).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Mark reviewed' }));
    fireEvent.click(composerButton('Send'));
    await waitFor(() => expect(sendCount(client)).toBe(1));
  });

  function sentBody(client: ReturnType<typeof makeClient>): unknown {
    const create = sentRequest(client).methodCalls[0]![1]['create'] as Record<string, Record<string, unknown>>;
    return create['draft']!['bodyValues'];
  }

  it('sends captured native HTML as a complete document with authored formatting inside its body',async()=>{
    const {client,onClose}=await composeWithClient();
    await chooseComposeFormat('html');
    const frame=await screen.findByTitle('Visual editor') as HTMLIFrameElement;
    await waitFor(()=>expect(frame.contentDocument?.getElementById('mw-native-editor')).not.toBeNull());
    const editor=frame.contentDocument!.getElementById('mw-native-editor')!;
    editor.innerHTML='<p style="font-family:Georgia;font-size:18px;color:#123456"><strong>Olá, formatted mail</strong></p><table cellpadding="8"><tbody><tr><td>Cell</td></tr></tbody></table>';
    fireEvent.input(editor);
    fireEvent.input(composerHeader().getByLabelText('To'),{target:{value:'you@example.org'}});
    fireEvent.click(composerButton('Send'));
    await waitFor(()=>expect(onClose).toHaveBeenCalledOnce());
    const value=(sentBody(client) as {body:{value:string}}).body.value;
    const doc=new DOMParser().parseFromString(value,'text/html');
    expect(doc.doctype?.name).toBe('html');
    expect(doc.head.querySelector('meta[charset]')?.getAttribute('charset')).toBe('utf-8');
    expect(doc.body.querySelector('strong')?.textContent).toBe('Olá, formatted mail');
    expect(doc.body.querySelector('p')?.style.fontFamily).toBe('Georgia');
    expect(doc.body.querySelector('p')?.style.fontSize).toBe('18px');
    expect(doc.body.querySelector('table')?.getAttribute('cellpadding')).toBe('8');
    expect(doc.querySelector('[contenteditable],script,meta[http-equiv]')).toBeNull();
    const create=sentRequest(client).methodCalls[0]![1]['create'] as Record<string,Record<string,unknown>>;
    expect(create['draft']!['htmlBody']).toEqual([{partId:'body',type:'text/html'}]);
    expect(create['draft']!['textBody']).toBeUndefined();
  });

  /** Fill To / Subject / Body in plain-text mode. */
  async function fillPlain(body: string, to = 'you@example.org'): Promise<void> {
    await chooseComposeFormat('plain');
    fireEvent.input(composerHeader().getByLabelText('To'), { target: { value: to } });
    fireEvent.input(composerHeader().getByLabelText('Subject'), { target: { value: 'Hi' } });
    const field=screen.getByRole('textbox', { name: 'Body' }) as HTMLTextAreaElement;
    const signature=field.value.match(/(?:^|\n)-- \n[\s\S]*$/)?.[0]?.trimStart();
    fireEvent.input(field, { target: { value: signature?`${body}\n\n${signature}`:body } });
  }

  /** The one compose+submit request the client was handed. */
  function sentRequest(client: ReturnType<typeof makeClient>): JmapRequest {
    const sends = vi
      .mocked(client.jmap)
      .mock.calls.map((c) => c[0])
      .filter((r) => r.methodCalls.some((m) => m[0] === 'EmailSubmission/set' && 'create' in m[1]));
    expect(sends).toHaveLength(1);
    return sends[0]!;
  }

  // Precondition for the t29-e12 cases below: a server that is neither this
  // server's engine nor has open tracking on gets no send options at all.
  it('offers no receipt or tracking control where the server can do neither, and sends exactly the typed body', async () => {
    // An identity with no signature: the sending identity's signature is appended
    // automatically (f004990c), and this case is about the typed body alone.
    const { client, app } = await composeWithClient({ identities: IDENTITIES.map((identity) => ({ ...identity, signatureText: null })) });
    expect(screen.queryByTestId('compose-request-receipt')).toBeNull();
    expect(screen.getByTestId('compose-request-delivery')).toBeDisabled();
    expect(screen.queryByTestId('opt-tracking')).toBeNull();
    expect(screen.queryByTestId('opt-receipt')).toBeNull();

    await chooseComposeFormat((screen.getByTestId('format-toggle') as HTMLButtonElement).value==='plain'?'rich':'plain'); // plain text
    fireEvent.input(composerHeader().getByLabelText('To'), { target: { value: 'you@example.org' } });
    fireEvent.input(composerHeader().getByLabelText('Subject'), { target: { value: 'Hi' } });
    fireEvent.input(screen.getByRole('textbox', { name: 'Body' }), { target: { value: 'plain body' } });
    fireEvent.click(composerButton('Send'));
    await waitFor(() => expect(app.pendingUndo()?.actionLabel).toBe('Undo'));

    expect(sentRequest(client).methodCalls).toEqual([
      [
        'Email/set',
        {
          accountId: 'acct1',
          create: {
            draft: {
              mailboxIds: { inbox: true },
              keywords: { $draft: true, $seen: true },
              from: [{ name: 'Personal', email: 'me@example.org' }],
              to: [{ name: null, email: 'you@example.org' }],
              subject: 'Hi',
              textBody: [{ partId: 'body', type: 'text/plain' }],
              bodyValues: { body: { value: 'plain body' } },
            },
          },
        },
        'set',
      ],
      [
        'EmailSubmission/set',
        {
          accountId: 'acct1',
          create: {
            send: {
              emailId: '#draft',
              envelope: { mailFrom: { email: 'me@example.org' }, rcptTo: [{ email: 'you@example.org' }] },
              identityId: 'id1',
              mailwomanHoldSeconds: 10,
            },
          },
        },
        'submit',
      ],
    ]);
  });

  // ── Send later ───────────────────────────────────────────────────────────────

  it('offers no send-later time earlier than the next minute', () => {
    const now = Date.now();
    renderWithApp(() => <Compose onClose={() => undefined} />);
    const min = screen.getByLabelText('Send later').getAttribute('min');
    expect(min).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(new Date(min!).getTime()).toBeGreaterThan(now);
    expect(new Date(min!).getTime()).toBeLessThanOrEqual(Date.now() + 60_000);
  });

  it('schedules a future time: the submission carries it and the composer closes', async () => {
    const { client, onClose } = await composeWithClient();
    await fillPlain('later');
    fireEvent.input(screen.getByLabelText('Send later'), { target: { value: '2099-01-01T09:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'Schedule' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    const send = (sentRequest(client).methodCalls[1]![1]['create'] as Record<string, Record<string, unknown>>)['send']!;
    expect(send).toEqual({
      emailId: '#draft',
      envelope: { mailFrom: { email: 'me@example.org' }, rcptTo: [{ email: 'you@example.org' }] },
      sendAt: new Date('2099-01-01T09:00').toISOString(),
      mailwomanHoldSeconds: 0,
    });
  });

  it('refuses a past send-later time: says so, sends nothing, stays open', async () => {
    const { client, onClose } = await composeWithClient();
    await fillPlain('later');
    const later = screen.getByLabelText('Send later') as HTMLInputElement;
    fireEvent.input(later, { target: { value: '2001-01-01T09:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'Schedule' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Choose a send time in the future, or clear the field to send now.',
    );
    expect(sendCount(client)).toBe(0);
    expect(onClose).not.toHaveBeenCalled();
    // The field keeps what was typed, so it can be corrected.
    expect(later.value).toBe('2001-01-01T09:00');
  });

  it('refuses a time that passed while the composer was open (the field minimum is stale)', async () => {
    const { client, onClose } = await composeWithClient();
    await fillPlain('later');
    const later = screen.getByLabelText('Send later') as HTMLInputElement;
    // What a long-open composer looks like: the minimum was computed long ago,
    // so the browser's own range check accepts a time that is now in the past.
    // The field re-applies its minimum when its value changes (d75c8ad56), so age it after typing.
    fireEvent.input(later, { target: { value: '2001-01-01T09:00' } });
    later.setAttribute('min', '2000-01-01T00:00');
    expect(later.validity.valid).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Schedule' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Choose a send time in the future, or clear the field to send now.',
    );
    expect(sendCount(client)).toBe(0);
    expect(onClose).not.toHaveBeenCalled();
  });

  // ── A refused send ───────────────────────────────────────────────────────────

  it('shows why the server refused the draft and keeps the composer open', async () => {
    const { client, onClose } = await composeWithClient();
    const answer = vi.mocked(client.jmap).getMockImplementation()!;
    vi.mocked(client.jmap).mockImplementation(async (body, opts) => {
      if (!body.methodCalls.some((m) => m[0] === 'EmailSubmission/set' && 'create' in m[1])) return answer(body, opts);
      // The engine's shape for a draft it will not store (mw-engine jmap.rs,
      // `InvalidProperty::set_error`).
      return {
        methodResponses: [
          [
            'Email/set',
            {
              accountId: 'acct1',
              created: null,
              notCreated: {
                draft: { type: 'invalidProperties', properties: ['from'], description: 'from: "a b": contains whitespace' },
              },
            },
            'set',
          ],
          ['EmailSubmission/set', { accountId: 'acct1', created: null, notCreated: { send: { type: 'invalidProperties' } } }, 'submit'],
        ],
        sessionState: 's',
      };
    });
    await fillPlain('hello');
    fireEvent.click(composerButton('Send'));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      `The server refused this message: ${isolate('from: "a b": contains whitespace')}. Nothing was sent.`,
    );
    expect(sendCount(client)).toBe(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Compose message' })).toBeInTheDocument();
    expect((screen.getByRole('textbox', { name: 'Body' }) as HTMLTextAreaElement).value).toBe('hello');
  });

  it('names a recipient that is not an address, sends nothing, stays open', async () => {
    const { client, onClose } = await composeWithClient();
    await fillPlain('hello', 'you@example.org, bob');
    fireEvent.click(composerButton('Send'));
    expect(await screen.findByRole('alert')).toHaveTextContent(`This is not an email address: ${isolate('bob')}`);
    expect(sendCount(client)).toBe(0);
    expect(onClose).not.toHaveBeenCalled();
  });

  // ── The identity signature ───────────────────────────────────────────────────

  it('appends the identity HTML signature safely without requiring the visual schema', { timeout: 20_000 }, async () => {
    const { client, app, onClose } = await composeWithClient({ identities: IDENTITIES });
    await app.loadIdentities();
    fireEvent.click(composerButton('From'));
    fireEvent.change(await composerHeader().findByLabelText('From'), { target: { value: 'id3' } });
    await fillPlain('hi');
    await chooseComposeFormat((screen.getByTestId('format-toggle') as HTMLButtonElement).value==='plain'?'rich':'plain');
    await structuredComposeEditor();
    fireEvent.click(composerButton('Send'));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    const body=(sentBody(client) as {body:{value:string}}).body.value;
    expect(body).toMatch(/<p>hi(?:<br>|<\/p>)/);expect(body.match(/Regards/g)).toHaveLength(1);
    expect(body).not.toMatch(/<script|javascript:|position:fixed|https:\/\/t.example/);
  });

  for(const how of ['auto','picker'] as const)it(`preserves native HTML signature layout through ${how} insertion and sending`,{ timeout: 20_000 }, async()=>{
    const signature:Identity={...IDENTITIES[0]!,id:'native',signatureFormat:'html',signatureText:'Native brand',signatureHtml:'<style>.brand td{padding:18px;font-family:Georgia}</style><table class="brand" width="480" cellpadding="12"><tr><td><font face="Georgia" size="4">Native brand</font></td></tr></table>'};
    const {client,app,onClose}=await composeWithClient({identities:[signature]},'html');await app.loadIdentities();
    fireEvent.click(composerButton('From'));fireEvent.change(await composerHeader().findByLabelText('From'),{target:{value:'native'}});
    fireEvent.input(composerHeader().getByLabelText('To'),{target:{value:'you@example.org'}});
    fireEvent.input(composerHeader().getByLabelText('Subject'),{target:{value:'Hi'}});
    await chooseComposeFormat('html');
    if(how==='picker'){
      fireEvent.click(screen.getByRole('tab',{name:'Insert'}));fireEvent.click(await screen.findByTestId('signature-menu'));fireEvent.click(await screen.findByTestId('signature-choice-native'));
    }
    const frame=await screen.findByTitle('Visual editor') as HTMLIFrameElement;
    await waitFor(()=>expect(frame.contentDocument?.querySelector('table')?.getAttribute('width')).toBe('480'));
    const editor=frame.contentDocument!.getElementById('mw-native-editor')!;
    editor.insertAdjacentHTML('afterbegin','<p>Existing message</p>');fireEvent.input(editor);
    fireEvent.click(composerButton('Send'));await waitFor(()=>expect(onClose).toHaveBeenCalledOnce());
    const value=(sentBody(client) as {body:{value:string}}).body.value;
    expect(value).toContain('Existing message');expect(value.match(/Native brand/g)).toHaveLength(1);expect(value).toContain('width="480"');expect(value).toContain('cellpadding="12"');expect(value).toContain('class="brand"');expect(value).toContain('face="Georgia"');expect(value).toMatch(/padding:\s*18px/);
  });

  it('appends a text-only signature literally to plain text', { timeout: 20_000 }, async () => {
    const { client, app, onClose } = await composeWithClient({ identities: IDENTITIES });
    await app.loadIdentities();
    fireEvent.click(composerButton('From'));
    fireEvent.change(await composerHeader().findByLabelText('From'), { target: { value: 'id1' } });
    await fillPlain('hi');
    await waitFor(()=>expect((screen.getByRole('textbox', { name: 'Body' }) as HTMLTextAreaElement).value).toContain('Sent from Mailwoman'));
    fireEvent.click(composerButton('Send'));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(sentBody(client)).toEqual({ body: { value: 'hi\n\n-- \nSent from Mailwoman' } });
  });

  it('No signature in the menu suppresses the automatic signature before any insertion', { timeout: 20_000 }, async () => {
    const {client,app,onClose}=await composeWithClient({identities:IDENTITIES});
    await app.loadIdentities();
    fireEvent.click(composerButton('From'));
    fireEvent.change(await composerHeader().findByLabelText('From'),{target:{value:'id1'}});
    await fillPlain('hi');
    expect((screen.getByRole('textbox', { name: 'Body' }) as HTMLTextAreaElement).value).toContain('Sent from Mailwoman');
    fireEvent.click(screen.getByRole('tab',{name:'Insert'}));
    expect(await screen.findByTestId('signature-primary')).toHaveAttribute('aria-pressed','true');
    fireEvent.click(screen.getByTestId('signature-menu'));
    const none=await screen.findByTestId('signature-none');expect(none).toBeEnabled();fireEvent.click(none);
    await waitFor(()=>expect(screen.queryByTestId('compose-auto-signature')).toBeNull());
    expect((screen.getByRole('textbox', { name: 'Body' }) as HTMLTextAreaElement).value).toBe('hi');
    fireEvent.click(composerButton('Send'));
    await waitFor(()=>expect(onClose).toHaveBeenCalledOnce());
    expect(sentBody(client)).toEqual({body:{value:'hi'}});
  });

  it('choosing another identity signature replaces the sender automatic signature', { timeout: 20_000 }, async () => {
    const {client,app,onClose}=await composeWithClient({identities:IDENTITIES.map(id=>id.id==='id2'?{...id,signatureText:'Work signature'}:id)});
    await app.loadIdentities();
    fireEvent.click(composerButton('From'));
    fireEvent.change(await composerHeader().findByLabelText('From'),{target:{value:'id1'}});
    await fillPlain('hi');
    expect((screen.getByRole('textbox', { name: 'Body' }) as HTMLTextAreaElement).value).toContain('Sent from Mailwoman');
    fireEvent.click(screen.getByRole('tab',{name:'Insert'}));fireEvent.click(await screen.findByTestId('signature-menu'));
    fireEvent.click(await screen.findByTestId('signature-choice-id2'));
    await waitFor(()=>expect((screen.getByRole('textbox', { name: 'Body' }) as HTMLTextAreaElement).value).toContain('Work signature'));
    expect(screen.queryByTestId('compose-auto-signature')).toBeNull();
    fireEvent.click(composerButton('Send'));await waitFor(()=>expect(onClose).toHaveBeenCalledOnce());
    // The picker leaves two writable lines above the delimiter (bbab536a3).
    expect(sentBody(client)).toEqual({body:{value:'hi\n\n\n-- \nWork signature'}});
  });

  it('does not append a signature the picker already put in the body', async () => {
    const { client, app, onClose } = await composeWithClient({ identities: IDENTITIES });
    await app.loadIdentities();
    fireEvent.click(composerButton('From'));
    fireEvent.change(await composerHeader().findByLabelText('From'), { target: { value: 'id1' } });
    await fillPlain('hi');
    expect((screen.getByRole('textbox', { name: 'Body' }) as HTMLTextAreaElement).value).toContain('Sent from Mailwoman');
    fireEvent.click(screen.getByRole('tab', {name:'Insert'}));
    const picker = await screen.findByTestId('compose-signature');
    fireEvent.click(within(picker).getByTestId('signature-menu'));
    fireEvent.click(await screen.findByTestId('signature-choice-id1'));
    await waitFor(()=>expect(screen.queryByTestId('compose-auto-signature')).toBeNull());
    expect(screen.queryByTestId('compose-auto-signature')).toBeNull();
    fireEvent.click(composerButton('Send'));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(sentBody(client)).toEqual({
      // One signature, with the picker's two writable lines above the delimiter (bbab536a3).
      body: { value: 'hi\n\n\n-- \nSent from Mailwoman' },
    });
  });

  it('keeps the editable signature inside the body when signing is enabled', async () => {
    const { app } = await composeWithClient({ identities: IDENTITIES });
    await app.loadIdentities();
    fireEvent.click(composerButton('From'));
    fireEvent.change(await composerHeader().findByLabelText('From'), { target: { value: 'id1' } });
    fireEvent.input(composerHeader().getByLabelText('To'), { target: { value: 'you@example.org' } });
    await chooseComposeFormat('plain');
    await waitFor(()=>expect((screen.getByRole('textbox', { name: 'Body' }) as HTMLTextAreaElement).value).toContain('Sent from Mailwoman'));
    fireEvent.click(await screen.findByTestId('sign-toggle'));
    expect((screen.getByRole('textbox', { name: 'Body' }) as HTMLTextAreaElement).value).toContain('Sent from Mailwoman');
  });

  // ── W9 / W10 / W12: drawers + signature picker ───────────────────────────────

  it('typing in the body does not suspend anything outside the crypto panel', async () => {
    // The shell renders the mailbox under a Suspense boundary (LazyRoute in
    // App.tsx). The crypto panel's DLP scan goes pending on every body change;
    // if that reached the outer boundary, the composer would leave the document
    // mid-keystroke and the field being typed in would lose focus.
    const app = createOwnedAppState(makeClient());
    render(() => (
      <AppContext.Provider value={app}>
        <Suspense fallback={<p data-testid="outer-fallback" />}>
          <Compose onClose={() => undefined} />
        </Suspense>
      </AppContext.Provider>
    ));
    await app.login({ username: 'me@example.org', password: 'p' });
    await chooseComposeFormat((screen.getByTestId('format-toggle') as HTMLButtonElement).value==='plain'?'rich':'plain'); // plain text
    const body = screen.getByRole('textbox', { name: 'Body' });
    expect(screen.queryByTestId('outer-fallback')).toBeNull();

    fireEvent.input(body, { target: { value: 'h' } });
    // Checked at once: the scan is pending right now.
    expect(screen.queryByTestId('outer-fallback')).toBeNull();
    expect(body.isConnected).toBe(true);
    fireEvent.input(composerHeader().getByLabelText('To'), { target: { value: 'you@example.org' } });
    expect(screen.queryByTestId('outer-fallback')).toBeNull();
    expect(body.isConnected).toBe(true);
  });

  it('opens the Drafts drawer from the ribbon', () => {
    renderWithApp(() => <Compose onClose={() => undefined} />);
    fireEvent.click(screen.getByTestId('open-drafts'));
    expect(screen.getByTestId('compose-drafts')).toBeInTheDocument();
  });

  it('resumes the owned format, identity and attachments without duplicating its signature', async () => {
    saveDraft({id:'resume-owned',accountId:'acct1',storageAuthority:'test-storage-authority-acct1',identityId:'id1',bodyFormat:'plain',insertedSignatures:['id1'],
      to:'you@example.org',subject:'Resumed',bodyText:'Hi\n\n-- \nSent from Mailwoman',bodyHtml:'',savedAt:1,
      attachments:[{name:'saved.pdf',blobId:'saved-upload',size:42,contentType:'application/pdf'}]});
    saveDraft({id:'foreign',accountId:'other',storageAuthority:'test-storage-authority-other',to:'private@example.org',subject:'Foreign private',bodyText:'private',bodyHtml:'',savedAt:2});
    const {app,client,onClose}=await composeWithClient({identities:IDENTITIES},null);
    await app.loadIdentities();
    fireEvent.click(screen.getByTestId('open-drafts'));
    expect(screen.queryByTestId('draft-resume-foreign')).toBeNull();
    fireEvent.click(await screen.findByTestId('draft-resume-resume-owned'));
    await waitFor(()=>expect(screen.getByTestId('format-toggle')).toHaveValue('plain'));
    fireEvent.click(composerButton('From'));
    expect(composerHeader().getByLabelText('From')).toHaveValue('id1');
    expect(screen.getByTestId('compose-attachments')).toHaveTextContent('saved.pdf');
    fireEvent.click(composerButton('Send'));
    await waitFor(()=>expect(onClose).toHaveBeenCalledTimes(1));
    const request=sentRequest(client);
    const draft=(request.methodCalls[0]![1]['create'] as Record<string,Record<string,unknown>>)['draft']!;
    expect(draft['bodyValues']).toEqual({body:{value:'Hi\n\n-- \nSent from Mailwoman'}});
    expect(draft['attachments']).toEqual([{blobId:'saved-upload',type:'application/pdf',name:'saved.pdf',size:42,disposition:'attachment'}]);
    expect(listDrafts('acct1','test-storage-authority-acct1')).toEqual([]);
    expect(listDrafts('other','test-storage-authority-other')).toHaveLength(1);
  });

  it('inserts a chosen signature into the plain-text body', async () => {
    const { app } = renderWithApp(() => <Compose onClose={() => undefined} />, { identities: IDENTITIES });
    await app.loadIdentities();
    await chooseComposeFormat((screen.getByTestId('format-toggle') as HTMLButtonElement).value==='plain'?'rich':'plain'); // plain text
    fireEvent.click(screen.getByRole('tab', {name:'Insert'}));
    const picker = await screen.findByTestId('compose-signature');
    fireEvent.click(within(picker).getByTestId('signature-menu'));
    fireEvent.click(await screen.findByTestId('signature-choice-id1'));
    await waitFor(()=>expect(screen.queryByTestId('compose-auto-signature')).toBeNull());
    await waitFor(()=>expect((screen.getByRole('textbox', { name: 'Body' }) as HTMLTextAreaElement).value).toContain('Sent from Mailwoman'));
  });

  it('applies the configured letter width to the editor, recovery copy and outgoing HTML',async()=>{
    const {client,onClose}=await composeWithClient({},'html');
    await allowSendChecks({
      'mail.compose.letterLayout':{value:true,source:'user',locked:false},
      'mail.compose.letterWidth':{value:570,source:'global',locked:true},
    });
    const frame=await screen.findByTitle('Visual editor') as HTMLIFrameElement;
    await waitFor(()=>expect(frame.closest<HTMLElement>('.compose-letter')?.style.getPropertyValue('--compose-letter-width')).toBe('570px'));
    await waitFor(()=>expect(frame.contentDocument?.getElementById('mw-native-editor')).not.toBeNull());
    fireEvent.input(composerHeader().getByLabelText('To'),{target:{value:'you@example.org'}});
    fireEvent.input(composerHeader().getByLabelText('Subject'),{target:{value:'Letter'}});
    const editor=frame.contentDocument!.getElementById('mw-native-editor')!;
    editor.insertAdjacentHTML('afterbegin','<p>Dear Sam,</p>');fireEvent.input(editor);
    await waitFor(()=>{
      const saved=listDrafts('acct1','test-storage-authority-acct1')[0]?.bodyHtml;
      expect(saved).toContain('Dear Sam,');
      expect(saved).toContain('max-width:570px');
    });
    fireEvent.click(composerButton('Send'));
    await waitFor(()=>expect(onClose).toHaveBeenCalledOnce());
    const html=(sentBody(client) as {body:{value:string}}).body.value;
    expect(html).toContain('Dear Sam,');
    expect(html).toMatch(/max-width:\s*570px/);
  });

  it.each(['html','rich'] as const)('resumes an explicit %s draft in its saved editor without losing native layout',async editorMode=>{
    saveDraft({id:'editor-mode',accountId:'acct1',storageAuthority:'test-storage-authority-acct1',bodyFormat:'html',editorMode,to:'you@example.org',subject:'Saved editor',bodyText:'Saved native signature',bodyHtml:'<table width="480" cellpadding="12"><tr><td><font face="Georgia">Saved native signature</font></td></tr></table>',savedAt:1});
    const {client,onClose}=await composeWithClient({},null);fireEvent.click(screen.getByTestId('open-drafts'));fireEvent.click(await screen.findByTestId('draft-resume-editor-mode'));
    if(editorMode==='html'){
      // Resuming a different draft remounts the keyed iframe; query its current document.
      await waitFor(()=>expect((screen.getByTitle('Visual editor') as HTMLIFrameElement).contentDocument?.getElementById('mw-native-editor')).toHaveTextContent('Saved native signature'));
      expect(screen.getByRole('tab',{name:'Visual editor'})).toHaveAttribute('aria-selected','true');
      fireEvent.click(composerButton('Send'));await waitFor(()=>expect(onClose).toHaveBeenCalledOnce());
      const value=(sentBody(client) as {body:{value:string}}).body.value;expect(value).toContain('width="480"');expect(value).toContain('cellpadding="12"');expect(value).toContain('face="Georgia"');
    }else{expect(await structuredComposeEditor()).toBeVisible();expect(screen.queryByTitle('Visual editor')).not.toBeInTheDocument();}
  });

  // ── t29-e12: read receipt, open tracking, inline images ──────────────────────

  describe('send options and inline images (t29-e12)', () => {
    /** The composer's own fetches: the session probe (engine capability when
     *  asked), `/api/policy`, the upload endpoint and the open-tracking routes. */
    function serverFetch(opts: { engine: boolean; openTracking: boolean }): ReturnType<typeof vi.fn> {
      return vi.fn(async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.includes('/jmap/session')) {
          return json({
            capabilities: {
              'urn:ietf:params:jmap:core': { maxSizeUpload: 1_000_000 },
              ...(opts.engine ? { 'urn:mailwoman:security': {} } : {}),
            },
            accounts: {},
            primaryAccounts: {},
            username: 'me@example.org',
            apiUrl: '/jmap/api',
            downloadUrl: '/jmap/download/{accountId}/{blobId}/{name}?type={type}',
            uploadUrl: '/jmap/upload/{accountId}',
            eventSourceUrl: '/e',
            state: 's0',
          });
        }
        if (url.endsWith('/api/policy')) {
          return json({ maxSecurityFloor: null, capturePolicy: 'off', openTracking: opts.openTracking });
        }
        if (url.includes('/jmap/upload/')) {
          return json({ accountId: 'acct1', blobId: 'Gimg1', type: 'image/png', size: 4 });
        }
        if (url.endsWith('/api/track/open') && init?.method === 'POST') {
          return json({ token: 'tok', url: 'https://mail.example/t/tok.gif' });
        }
        if (url.includes('/api/track/open/') && init?.method === 'PUT') return new Response(null, { status: 204 });
        return json({}, 404);
      });
    }

    beforeEach(() => resetClientPolicy());
    afterEach(() => {
      resetClientPolicy();
      vi.unstubAllGlobals();
    });

    function draftOf(client: ReturnType<typeof makeClient>): Record<string, unknown> {
      const req = sentRequest(client);
      return (req.methodCalls[0]![1]['create'] as Record<string, Record<string, unknown>>)['draft']!;
    }

    function fillAndSend(): void {
      fireEvent.input(composerHeader().getByLabelText('To'), { target: { value: 'you@example.org' } });
      fireEvent.input(composerHeader().getByLabelText('Subject'), { target: { value: 'Hi' } });
      fireEvent.click(composerButton('Send'));
    }

    it('enforces a locked read-receipt default at send time even after a synthetic toggle',async()=>{
      vi.stubGlobal('fetch',serverFetch({engine:true,openTracking:false}));
      const {client,app}=await composeWithClient();
      await loadSettings({refresh:true,fetcher:async()=>json({settings:{...SEND_CHECKS_OFF,'mail.requestReadReceipt':{value:true,source:'global',locked:true}}})});
      const receipt=await screen.findByTestId('compose-request-receipt');
      expect(receipt).toBeChecked();expect(receipt).toBeDisabled();
      fireEvent.change(receipt,{target:{checked:false}});fillAndSend();
      await waitFor(()=>expect(app.pendingUndo()?.actionLabel).toBe('Undo'));
      expect(draftOf(client).mailwomanRequestReadReceipt).toBe(true);clearSettings();
    });

    it("on this server's engine the receipt request is offered, off, and sent only when ticked", async () => {
      vi.stubGlobal('fetch', serverFetch({ engine: true, openTracking: false }));
      const { client, app } = await composeWithClient();
      const receipt = (await screen.findByTestId('compose-request-receipt')) as HTMLInputElement;
      expect(receipt.checked).toBe(false);
      expect(screen.getByText(/may ask them, send one without asking, or ignore the request/)).toBeInTheDocument();
      expect(screen.queryByTestId('compose-track-opens')).toBeNull();

      fireEvent.click(receipt);
      fillAndSend();
      await waitFor(() => expect(app.pendingUndo()?.actionLabel).toBe('Undo'));
      expect(draftOf(client)['mailwomanRequestReadReceipt']).toBe(true);
    });

    it('open tracking is offered only when the server records opens, and not for a signed message', async () => {
      vi.stubGlobal('fetch', serverFetch({ engine: false, openTracking: true }));
      await composeWithClient();
      const track = (await screen.findByTestId('compose-track-opens')) as HTMLInputElement;
      expect(track.checked).toBe(false);
      expect(screen.getByText(/does not prove the message was read/)).toBeInTheDocument();
      // No engine: no receipt option.
      expect(screen.queryByTestId('compose-request-receipt')).toBeNull();

      fireEvent.input(composerHeader().getByLabelText('To'), { target: { value: 'you@example.org' } });
      fireEvent.click(await screen.findByTestId('sign-toggle'));
      await waitFor(() => expect(screen.queryByTestId('compose-track-opens')).toBeNull());
    });

    it('initializes tracking once when its setting arrives, then keeps the per-message choice',async()=>{
      vi.stubGlobal('fetch',serverFetch({engine:false,openTracking:true}));
      await composeWithClient();const toggle=await screen.findByTestId('compose-track-opens');expect(toggle).not.toBeChecked();
      await loadSettings({refresh:true,fetcher:async()=>json({settings:{...SEND_CHECKS_OFF,'mail.openTracking':{value:true,source:'user',locked:false}}})});
      expect(toggle).toBeChecked();
      await loadSettings({refresh:true,fetcher:async()=>json({settings:{...SEND_CHECKS_OFF,'mail.openTracking':{value:false,source:'user',locked:false}}})});
      expect(toggle).toBeChecked();fireEvent.click(toggle);expect(toggle).not.toBeChecked();
      await loadSettings({refresh:true,fetcher:async()=>json({settings:{...SEND_CHECKS_OFF,'mail.openTracking':{value:true,source:'user',locked:false}}})});expect(toggle).not.toBeChecked();
    });

    it('does not overwrite a manual tracking choice when defaults load late',async()=>{
      vi.stubGlobal('fetch',serverFetch({engine:false,openTracking:true}));await composeWithClient();
      const toggle=await screen.findByTestId('compose-track-opens');fireEvent.click(toggle);expect(toggle).toBeChecked();
      await loadSettings({refresh:true,fetcher:async()=>json({settings:{...SEND_CHECKS_OFF,'mail.openTracking':{value:false,source:'global',locked:false}}})});expect(toggle).toBeChecked();
    });

    it.each([
      {value:false,stored:true,locked:false,expected:true},
      {value:true,stored:false,locked:false,expected:false},
      {value:false,stored:true,locked:true,expected:false},
      {value:true,stored:false,locked:true,expected:true},
    ])('restores tracking $stored with default $value and lock $locked',async({value,stored,locked,expected})=>{
      const fetchSpy=serverFetch({engine:false,openTracking:true});vi.stubGlobal('fetch',fetchSpy);
      saveDraft({id:'tracking-draft',accountId:'acct1',storageAuthority:'test-storage-authority-acct1',bodyFormat:'html',editorMode:'rich',to:'you@example.org',subject:'Saved tracking',bodyText:'Saved body',bodyHtml:'<p>Saved body</p>',openTracking:stored,savedAt:1});
      const {app}=await composeWithClient();
      await loadSettings({refresh:true,fetcher:async()=>json({settings:{...SEND_CHECKS_OFF,'mail.openTracking':{value,source:'global',locked}}})});
      fireEvent.click(screen.getByTestId('open-drafts'));fireEvent.click(await screen.findByTestId('draft-resume-tracking-draft'));
      // Opening a saved draft first keeps the current one, so the resume lands a few ticks later (d0c8a6f90).
      await waitFor(()=>expect(composerHeader().getByLabelText('Subject')).toHaveValue('Saved tracking'));
      const toggle=await screen.findByTestId('compose-track-opens');expect((toggle as HTMLInputElement).checked).toBe(expected);expect((toggle as HTMLInputElement).disabled).toBe(locked);
      if(locked){fireEvent.change(toggle,{target:{checked:!value}});fillAndSend();await waitFor(()=>expect(app.pendingUndo()?.actionLabel).toBe('Undo'));expect(fetchSpy.mock.calls.filter(call=>String(call[0]).endsWith('/api/track/open')&&call[1]?.method==='POST')).toHaveLength(value?1:0);}
    // Measured 4-9 s on this host: the resume captures the open editor, stores it, then renders the saved draft.
    },20_000);

    it.each(['capability','feature','policy','plain'] as const)('never requests a token when tracking is denied by %s',async denied=>{
      const fetchSpy=serverFetch({engine:false,openTracking:denied!=='policy'});vi.stubGlobal('fetch',fetchSpy);
      const {app}=await composeWithClient();
      await loadSettings({refresh:true,fetcher:async()=>json({settings:{...SEND_CHECKS_OFF,'mail.openTracking':{value:true,source:'global',locked:true},...(denied==='capability'?{'cap.compose.open_tracking':{value:false,source:'global',locked:true}}:{})}})});
      if(denied==='feature')await loadFeatures({refresh:true,fetcher:async()=>json({features:{'compose.open_tracking':{enabled:false}}})});
      if(denied==='plain')await chooseComposeFormat('plain');
      expect(screen.queryByTestId('compose-track-opens')).toBeNull();fillAndSend();await waitFor(()=>expect(app.pendingUndo()?.actionLabel).toBe('Undo'));
      expect(fetchSpy.mock.calls.some(call=>String(call[0]).endsWith('/api/track/open')&&call[1]?.method==='POST')).toBe(false);clearFeatures();
    });

    it('a tracked send carries the image from the minted URL after the body', { timeout: 20_000 }, async () => {
      const fetchSpy = serverFetch({ engine: false, openTracking: true });
      vi.stubGlobal('fetch', fetchSpy);
      const { client, app } = await composeWithClient();
      await screen.findByTestId('compose-track-opens');
      await chooseComposeFormat((screen.getByTestId('format-toggle') as HTMLButtonElement).value==='plain'?'rich':'plain'); // plain text
      fireEvent.input(screen.getByRole('textbox', { name: 'Body' }), { target: { value: 'tracked' } });
      await chooseComposeFormat((screen.getByTestId('format-toggle') as HTMLButtonElement).value==='plain'?'rich':'plain');
      await structuredComposeEditor();
      fireEvent.click(await screen.findByTestId('compose-track-opens'));
      fillAndSend();
      await waitFor(() => expect(app.pendingUndo()?.actionLabel).toBe('Undo'));
      expect(draftOf(client)['bodyValues']).toEqual({
        body: { value: htmlMessageDocument('<p>tracked</p><img src="https://mail.example/t/tok.gif" width="1" height="1" alt="">') },
      });
      await waitFor(() =>
        expect(fetchSpy.mock.calls.some((c) => String(c[0]).endsWith('/api/track/open/tok'))).toBe(true),
      );
    });

    it('an image placed in the body is uploaded, shown from a local preview, and sent as an inline part', { timeout: 20_000 }, async () => {
      vi.stubGlobal('fetch', serverFetch({ engine: true, openTracking: false }));
      const createObjectURL = vi.fn(() => 'blob:preview-1');
      const revokeObjectURL = vi.fn();
      Object.assign(URL, { createObjectURL, revokeObjectURL });
      const { client, app } = await composeWithClient();
      await structuredComposeEditor();
      await waitFor(() => expect(screen.queryByTestId('compose-request-receipt')).not.toBeNull());
      fireEvent.click(screen.getByRole('tab',{name:'Insert'}));
      const input = (await waitFor(() => filePicker('Picture from file…'))) as HTMLInputElement;

      fireEvent.change(input, { target: { files: [new File(['PNG'], 'chart.png', { type: 'image/png' })] } });
      fireEvent.click(await screen.findByTestId('insert-picture-dialog-apply'));
      const shown = await waitFor(() => {
        const img = screen.getByTestId('compose-richtext').querySelector('img.compose-rt__img');
        expect(img).not.toBeNull();
        return img!;
      });
      expect(shown.getAttribute('src')).toBe('blob:preview-1');

      fillAndSend();
      await waitFor(() => expect(app.pendingUndo()?.actionLabel).toBe('Undo'));
      const draft = draftOf(client);
      const attachments = draft['attachments'] as { cid: string }[];
      expect(attachments).toEqual([
        { blobId: 'Gimg1', cid: attachments[0]!.cid, disposition: 'inline', type: 'image/png', name: 'chart.png' },
      ]);
      expect(attachments[0]!.cid).toMatch(/@mailwoman$/);
      const body = (draft['bodyValues'] as { body: { value: string } }).body.value;
      expect(body).toContain(`<img src="cid:${attachments[0]!.cid}" alt="chart.png">`);
      expect(body).not.toContain('blob:');
    });

    // t49: a signature keeps its images embedded; in a message each one is an inline part.
    const LOGO = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const LOGO_IDENTITY: Identity = {
      id: 'id4', name: 'Logo', email: 'logo@corp.example', replyTo: null,
      signatureHtml: `<p>Regards</p><p><img src="data:image/png;base64,${LOGO}" alt="logo.png" data-mw-filename="Brand artwork.png"></p>`,
      signatureText: 'Regards', sentMailboxId: 'sent',
    };
    for (const how of ['picker', 'auto'] as const) {
      it(`sends a signature's embedded image as an inline part (${how})`, async () => {
        clearSessionCache();
        reportOffline(false);
        const fetcher = serverFetch({ engine: true, openTracking: false });
        vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
          String(input).endsWith('/api/me') ? Promise.resolve(json({ accountId: 'acct1', username: 'me@example.org' })) : fetcher(input, init));
        Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:preview-sig'), revokeObjectURL: vi.fn() });
        const { client, app } = await composeWithClient({ identities: [LOGO_IDENTITY] }, 'html');
        await app.loadIdentities();
        await waitFor(() => expect(filePicker('Attach a file')).toBeEnabled());
        if (how === 'picker') {
          fireEvent.click(screen.getByRole('tab', { name: 'Insert' }));
          const picker = await screen.findByTestId('compose-signature');
          fireEvent.click(within(picker).getByTestId('signature-menu'));
          fireEvent.click(await screen.findByTestId('signature-choice-id4'));
        } else {
          fireEvent.click(composerButton('From'));
          fireEvent.change(await composerHeader().findByLabelText('From'), { target: { value: 'id4' } });
        }
        const frame = await screen.findByTitle('Visual editor') as HTMLIFrameElement;
        await waitFor(() => expect(frame.contentDocument?.querySelector('#mw-native-editor img')).toBeTruthy());
        fillAndSend();
        await waitFor(() => expect(app.pendingUndo()?.actionLabel).toBe('Undo'));
        const draft = draftOf(client);
        const attachments = draft['attachments'] as { cid: string }[];
        expect(attachments).toEqual([{ blobId: 'Gimg1', cid: attachments[0]!.cid, disposition: 'inline', type: 'image/png', name: 'Brand artwork.png' }]);
        const body = (draft['bodyValues'] as { body: { value: string } }).body.value;
        const image = new DOMParser().parseFromString(body, 'text/html').querySelector('img');
        expect(image?.getAttribute('src')).toBe(`cid:${attachments[0]!.cid}`);
        expect(image?.getAttribute('alt')).toBe('logo.png');
        expect(image?.hasAttribute('data-mw-filename')).toBe(false);
        expect(body).not.toContain('data:');
      // Measured 4-7 s on this host: a visual HTML editor, the signature image upload and a send.
      },20_000);
    }

    it('refuses an SVG for the body and uploads nothing', async () => {
      const fetchSpy = serverFetch({ engine: true, openTracking: false });
      vi.stubGlobal('fetch', fetchSpy);
      await composeWithClient();
      await structuredComposeEditor();
      await waitFor(() => expect(screen.queryByTestId('compose-request-receipt')).not.toBeNull());
      fireEvent.click(screen.getByRole('tab',{name:'Insert'}));
      const input = (await waitFor(() => filePicker('Picture from file…'))) as HTMLInputElement;
      fireEvent.change(input, { target: { files: [new File(['<svg/>'], 'x.svg', { type: 'image/svg+xml' })] } });
      fireEvent.click(await screen.findByTestId('insert-picture-dialog-apply'));
      expect(await screen.findByText(/cannot be placed in the text/)).toBeInTheDocument();
      expect(fetchSpy.mock.calls.filter((c) => String(c[0]).includes('/jmap/upload/'))).toHaveLength(0);
    });
  });
});
