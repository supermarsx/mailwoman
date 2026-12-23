import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor, within } from '@solidjs/testing-library';
import { Suspense } from 'solid-js';
import { Reader } from './Reader.tsx';
import { makeClient, mkEmail } from './appHarness.tsx';
import { createAppState, type AppState } from '../state/store.ts';
import { AppContext } from '../state/context.ts';
import type { ComposeInitial } from './compose/reply.ts';
import type { Email, Mailbox, Identity, JmapRequest, JmapResponse } from '../api/jmap-types.ts';
import { formatDateTime } from '../i18n/format.ts';
import { clearSettings, loadSettings } from '../api/settings.ts';
import {saveDraft,deleteDraft} from './compose/drafts-store.ts';
import { getCryptoWorker } from '../crypto/index.ts';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { initSync, sanitizeEmailHtmlReader } from '../wasm/mw-sanitize/mw_sanitize.js';
import * as relations from './messageRelations.ts';
beforeAll(() => initSync({ module: readFileSync(resolve('src/wasm/mw-sanitize/mw_sanitize_bg.wasm')) }));
// These tests count threading downloads; spam-header fetching has its own suite.
const inlineCompose=vi.hoisted(()=>vi.fn());
vi.mock('./Compose.tsx',()=>({Compose:(props:{initial:ComposeInitial})=>{inlineCompose(props.initial);return null;}}));
vi.mock('./security/SpamScore.tsx', () => ({ SpamScore: () => <div data-testid="reader-spam-score-slot" /> }));
vi.mock('./security/DeliveryStatus.tsx', () => ({
  DeliveryStatus: (props: {emailId: string}) => props.emailId === 'delivery-report'
    ? <section aria-label="Delivery status"><details><summary>Failed recipient</summary></details></section> : null,
}));

// Reply / Reply all / Forward from the reader toolbar: what the composer is
// handed. The reader's own requests outside the app client (security verdict,
// image grants, the raw-message download) go through `fetch`, stubbed below;
// only the download answers.

const RAW_HEADERS =
  'Message-ID: <orig@example.org>\r\nReferences: <root@example.org>\r\nSubject: Plans\r\n\r\nbody\r\n';

/** The attribution date, formatted the way the reader formats it. */
const shownDate = (iso: string): string => formatDateTime(iso);

const IDENTITIES: Identity[] = [
  { id: 'id1', name: 'Me', email: 'me@example.org', replyTo: null, signatureHtml: null, signatureText: null, sentMailboxId: null },
  { id: 'id2', name: 'Work', email: 'alias@corp.example', replyTo: null, signatureHtml: null, signatureText: null, sentMailboxId: null },
];

const ORIGINAL: Email = mkEmail('m1', {
  blobId: 'm1',
  from: [{ name: 'Alice Example', email: 'alice@example.org' }],
  to: [
    { name: 'Me', email: 'me@example.org' },
    { name: 'Bob', email: 'bob@example.org' },
  ],
  cc: [
    { name: null, email: 'carol@example.org' },
    { name: null, email: 'alias@corp.example' },
  ],
  subject: 'Re: Plans',
  sentAt: '2026-03-04T10:30:00Z',
  receivedAt: '2026-03-04T10:31:00Z',
  htmlBody: [{ partId: '1', blobId: null, size: 0, type: 'text/html' }],
  bodyValues: {
    '1': {
      value:
        '<p>See you <b>there</b>.</p><img src="http://tracker.example/pixel.gif" width="1" height="1">' +
        '<p style="background:url(http://tracker.example/bg.png)">Second paragraph</p>',
    },
  },
});

let downloads: string[] = [];
let downloadStatus = 200;

async function openReader(
  email: Email,
  opts: { mailboxes?: Mailbox[]; identities?: Identity[]; ownKey?: boolean; contactKeys?: Record<string, unknown>[];onOpenReplyDraft?:(id:string)=>void; additionalEmails?:Email[] } = {},
): Promise<{ app: AppState; onCompose: ReturnType<typeof vi.fn<(i: ComposeInitial) => void>> }> {
  const emails = [email, ...(opts.additionalEmails ?? [])];
  const client = makeClient({ emails, identities: opts.identities ?? IDENTITIES, ...(opts.mailboxes?{mailboxes:opts.mailboxes}:{}) });
  if (opts.additionalEmails?.length) {
    const base = client.jmap;
    client.jmap = vi.fn(async (body: JmapRequest, options?: {signal?: AbortSignal}) => {
      const result = await base(body, options);
      const ids = body.methodCalls.find(([method]) => method === 'Email/get')?.[1].ids;
      const emailGet = result.methodResponses.find(([method]) => method === 'Email/get');
      if (emailGet && Array.isArray(ids)) emailGet[1].list = emails.filter(message => ids.includes(message.id));
      return result;
    });
  }
  if (opts.ownKey === true) {
    const base = client.jmap;
    client.jmap = vi.fn(async (body: JmapRequest, o?: { signal?: AbortSignal }): Promise<JmapResponse> => {
      if (!body.methodCalls.some((c) => c[0].startsWith('CryptoKey/'))) return base(body, o);
      const key = { id: 'k1', kind: 'pgp', isOwn: true, addresses: ['me@example.org'], encryptedPrivateBackup: 'BUNDLE', publicKeyArmored: null };
      const list = [key, ...(opts.contactKeys ?? [])];
      return {
        methodResponses: body.methodCalls.map((c) => [c[0], { accountId: 'acct1', ids: list.map((k) => k.id), list, notFound: [] }, c[2]]),
        sessionState: 's',
      };
    }) as typeof client.jmap;
  }
  const app = createAppState(client);
  const onCompose = vi.fn<(i: ComposeInitial) => void>();
  render(() => (
    <AppContext.Provider value={app}>
      <div class="workspace-pane"><Reader onCompose={onCompose} {...(opts.onOpenReplyDraft?{onOpenReplyDraft:opts.onOpenReplyDraft}:{})} /></div>
    </AppContext.Provider>
  ));
  await app.login({ username: 'me@example.org', password: 'p' });
  await app.loadIdentities();
  await app.openMessage(email.id);
  await screen.findByRole('toolbar', { name: 'Message actions' });
  return { app, onCompose };
}

async function click(name: 'Reply' | 'Reply all' | 'Forward', onCompose: ReturnType<typeof vi.fn>): Promise<ComposeInitial> {
  const toolbar = screen.getByRole('toolbar', { name: 'Message actions' });
  fireEvent.click(within(toolbar).getByRole('button', { name }));
  await waitFor(() => expect(onCompose).toHaveBeenCalledTimes(1));
  return onCompose.mock.calls[0]![0] as ComposeInitial;
}

describe('Reader: opening a message suspends nothing around it', () => {
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('the list beside the reader stays the same mounted node while the verdict and grants load', async () => {
    // Every request the reader makes outside the app client is held open, so
    // its resources are pending for as long as this test looks.
    const held: Array<(r: Response) => void> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>((resolve) => held.push(resolve))),
    );
    let fallbacks = 0;
    const Fallback = () => {
      fallbacks += 1;
      return <p data-testid="screen-pending" />;
    };
    const client = makeClient({ emails: [ORIGINAL], identities: IDENTITIES });
    const app = createAppState(client);
    // The mailbox screen as App.tsx mounts it: one Suspense boundary (LazyRoute)
    // around the list and the reader.
    render(() => (
      <AppContext.Provider value={app}>
        <Suspense fallback={<Fallback />}>
          <ul data-testid="list-stand-in">
            <li>row</li>
          </ul>
          <Reader />
        </Suspense>
      </AppContext.Provider>
    ));
    await app.login({ username: 'me@example.org', password: 'p' });
    const list = screen.getByTestId('list-stand-in');

    await app.openMessage('m1');
    await screen.findByRole('toolbar', { name: 'Message actions' });
    // Precondition: the reader did start its own requests and they are still out.
    expect(held.length).toBeGreaterThan(0);
    expect(fallbacks).toBe(0);
    expect(screen.queryByTestId('screen-pending')).toBeNull();
    expect(screen.getByTestId('list-stand-in')).toBe(list);
    expect(list.isConnected).toBe(true);

    // And nothing is swapped when they come back.
    for (const resolve of held.splice(0)) resolve(new Response('[]', { status: 200 }));
    await waitFor(() => expect(screen.getByTitle('Message body')).toBeInTheDocument());
    expect(fallbacks).toBe(0);
    expect(screen.getByTestId('list-stand-in')).toBe(list);
  });
});

describe('Reader: Reply, Reply all, Forward', () => {
  it('places receipts in the shared badge row and hides sent classifications by default',async()=>{
    clearSettings();await openReader({...ORIGINAL,mailboxIds:{sent:true}},{mailboxes:[{id:'sent',name:'Sent',parentId:null,role:'sent',sortOrder:0,totalEmails:1,unreadEmails:0}]});
    const receipt=await screen.findByRole('button',{name:'Receipts'});expect(receipt.closest('.reader__metadata-line')).not.toBeNull();expect(screen.queryByTestId('reader-auth-skeleton')).toBeNull();expect(screen.queryByTestId('reader-auth-badge')).toBeNull();
  });
  it('opens the marked reply and forward relations from compact metadata badges',async()=>{
    const ordinary=mkEmail('ordinary');
    const sent=mkEmail('forward-sent',{subject:'Fwd: Plans',threadId:'unrelated-thread',to:[{name:'Bob',email:'bob@example.org'}]});
    const lookup=vi.spyOn(relations,'fetchRelatedMessages').mockImplementation(async(_client,_account,_email,kind)=>({
      messages:kind==='forwards'?[sent]:[],hasMore:false,
    }));
    const {app}=await openReader({...ORIGINAL,keywords:{$answered:true,$forwarded:true}},{additionalEmails:[ordinary,sent]});
    expect(lookup).not.toHaveBeenCalled();
    const forwarded=screen.getByRole('button',{name:'Show related forwards'});
    const answered=screen.getByRole('button',{name:'Show related replies'});
    expect(forwarded).toHaveTextContent('Forwarded');
    expect(answered).toHaveTextContent('Answered');
    expect(answered).toHaveClass('mw-badge');
    expect(forwarded).toHaveClass('mw-badge');
    expect(answered.closest('.reader__metadata-line')).toBe(forwarded.closest('.reader__metadata-line'));
    expect(forwarded.nextElementSibling).toBe(screen.getByTestId('reader-spam-score-slot'));
    expect(screen.queryByTestId('reader-reply-state')).toBeNull();
    fireEvent.click(answered);
    const replies=await screen.findByRole('dialog',{name:'Related replies'});
    await waitFor(()=>expect(within(replies).queryByRole('status')).toBeNull());
    fireEvent.click(within(replies).getByRole('button',{name:'Close'}));
    fireEvent.click(forwarded);
    const forwards=await screen.findByRole('dialog',{name:'Related forwards'});
    const subject=await within(forwards).findByRole('button',{name:'Fwd: Plans'});
    expect(within(forwards).getByRole('cell',{name:'Bob'})).toBeInTheDocument();
    fireEvent.click(subject);
    await waitFor(()=>expect(app.openEmail()?.id).toBe(sent.id));
    expect(screen.queryByRole('dialog',{name:'Related forwards'})).toBeNull();
    expect(lookup.mock.calls.map(call=>call[3])).toEqual(['replies','forwards']);
    await app.openMessage(ordinary.id);
    await waitFor(()=>expect(screen.queryByRole('button',{name:'Show related forwards'})).not.toBeInTheDocument());
    expect(screen.queryByRole('button',{name:'Show related replies'})).not.toBeInTheDocument();
  });
  it('shows a pending reply and opens its saved draft without claiming it was already replied to',async()=>{
    const open=vi.fn();await openReader(ORIGINAL,{onOpenReplyDraft:open});
    saveDraft({id:'pending-reply',accountId:'acct1',storageAuthority:'test-storage-authority-acct1',to:'alice@example.org',subject:'Reply',bodyHtml:'<p>Draft</p>',bodyText:'Draft',savedAt:1,source:{emailId:ORIGINAL.id,keyword:'$answered'}});
    const state=await screen.findByTestId('reader-reply-state');expect(state).toHaveTextContent('Reply in progress');expect(state).not.toHaveTextContent('Replied');
    fireEvent.click(within(state).getByRole('button',{name:'Open draft'}));expect(open).toHaveBeenCalledWith('pending-reply');
    const table=within(state).getByRole('table',{name:'Reply in progress'});
    open.mockClear();fireEvent.click(within(table).getByRole('button',{name:'Reply'}));expect(open).toHaveBeenCalledExactlyOnceWith('pending-reply');
    deleteDraft('pending-reply','acct1','test-storage-authority-acct1');await waitFor(()=>expect(screen.queryByTestId('reader-reply-state')).toBeNull());
  });
  beforeEach(() => {
    vi.spyOn(getCryptoWorker(), 'sanitizeReader').mockImplementation(async r => sanitizeEmailHtmlReader(r.html, r.blockTrackers, r.cleanLinks));
    localStorage.clear();
    downloads = [];
    downloadStatus = 200;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.startsWith('/d')) {
          downloads.push(url);
          return new Response(downloadStatus === 200 ? RAW_HEADERS : 'no', { status: downloadStatus });
        }
        return new Response('{}', { status: 404 });
      }),
    );
  });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('shows the three actions first in the toolbar, as labelled buttons, and the Cc line', async () => {
    await openReader(ORIGINAL);
    const buttons = within(screen.getByRole('toolbar', { name: 'Message actions' })).getAllByRole('button');
    expect(buttons.slice(0, 3).map((b) => b.textContent)).toEqual(['Reply', 'Reply all', 'Forward']);
    expect(buttons.slice(0, 3).every((b) => b.tabIndex === 0 && !(b as HTMLButtonElement).disabled)).toBe(true);
    const cc = screen.getByText('Cc', { selector: '.reader__address-label' }).closest<HTMLElement>('.reader__address-line')!;
    const addresses = within(cc).getAllByRole('button');
    expect(addresses.map(button => button.getAttribute('title'))).toEqual(['carol@example.org', 'alias@corp.example']);
    expect(addresses.every(button => button.getAttribute('aria-haspopup') === 'dialog' && button.tabIndex === 0)).toBe(true);
    expect(screen.getByTestId('reader-header-details')).toBeVisible();
    expect(screen.queryByRole('button',{name:'Show header'})).toBeNull();
  });

  it('automatically hides header details after opt-in, allows revealing them and respects an admin opt-out',async()=>{
    await openReader(ORIGINAL);
    const apply=(value:boolean,locked=false)=>loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{'reader.autoHideHeader':{value,source:locked?'global':'user',locked}}}),{headers:{'content-type':'application/json'}})});
    try{
      await apply(true);
      const details=screen.getByTestId('reader-header-details');expect(details).not.toBeVisible();
      expect(screen.getByRole('heading',{name:ORIGINAL.subject!})).toBeVisible();expect(screen.getByRole('toolbar',{name:'Message actions'})).toBeVisible();
      const show=screen.getByRole('button',{name:'Show header'});
      const subjectRow=screen.getByRole('heading',{name:ORIGINAL.subject!}).parentElement;
      expect(show.parentElement).toBe(subjectRow);
      expect(subjectRow?.contains(screen.getByRole('toolbar',{name:'Message actions'}))).toBe(false);
      expect(show).toHaveAttribute('aria-expanded','false');fireEvent.click(show);
      expect(details).toBeVisible();fireEvent.click(screen.getByRole('button',{name:'Hide header'}));expect(details).not.toBeVisible();
      await apply(false,true);expect(details).toBeVisible();expect(screen.queryByRole('button',{name:'Show header'})).toBeNull();
    }finally{clearSettings();}
  });

  it('compacts on reader and workspace scrolling, protects focused recipients and resets for the next message',async()=>{
    clearSettings();
    const next=mkEmail('m2',{subject:'Next message'});
    const {app}=await openReader(ORIGINAL,{additionalEmails:[next]});
    const details=screen.getByTestId('reader-header-details');
    const reader=details.closest<HTMLElement>('.reader')!;
    const pane=reader.closest<HTMLElement>('.workspace-pane')!;
    const scroll=(node:HTMLElement,y:number)=>{node.scrollTop=y;fireEvent.scroll(node);};
    scroll(reader,7);scroll(reader,4);scroll(reader,11);
    expect(details).toBeVisible();
    const recipient=within(details).getAllByRole('button').find(button=>button.title==='carol@example.org')!;
    recipient.focus();
    scroll(reader,92);
    expect(details).toBeVisible();expect(document.activeElement).toBe(recipient);
    recipient.blur();
    expect(details).not.toBeVisible();
    expect(reader).toHaveAttribute('data-scroll-hide-attachments');
    expect(reader).toHaveAttribute('data-scroll-hide-images');
    expect(reader).toHaveAttribute('data-scroll-hide-links');
    scroll(reader,70);
    expect(details).toBeVisible();expect(reader).toHaveClass('reader--scroll-header');
    expect(reader).not.toHaveAttribute('data-scroll-hide-attachments');
    scroll(pane,135);expect(details).not.toBeVisible();
    fireEvent.click(screen.getByRole('button',{name:'Show header'}));
    expect(reader).not.toHaveAttribute('data-scroll-hide-attachments');
    scroll(pane,160);expect(details).toBeVisible();
    scroll(pane,100);scroll(pane,125);expect(details).not.toBeVisible();
    await app.openMessage(next.id);
    await screen.findByRole('heading',{name:'Next message'});
    expect(screen.getByTestId('reader-header-details')).toBeVisible();
    expect(reader).not.toHaveAttribute('data-scroll-hide-links');
    expect(reader).not.toHaveClass('reader--scroll-header');
  });

  it('uses independent effective scroll preferences and respects the legacy locked header setting',async()=>{
    clearSettings();
    await openReader(ORIGINAL);
    const details=screen.getByTestId('reader-header-details');
    const reader=details.closest<HTMLElement>('.reader')!;
    const scroll=(y:number)=>{reader.scrollTop=y;fireEvent.scroll(reader);};
    const entry=(value:boolean,locked=false)=>({value,source:locked?'global':'user',locked});
    const apply=(entries:Record<string,ReturnType<typeof entry>>)=>loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:entries}),{headers:{'content-type':'application/json'}})});
    try {
      await apply({'reader.autoHideHeader':entry(false,true),'reader.scrollHideRemoteImages':entry(false,true)});
      scroll(96);expect(details).toBeVisible();
      expect(reader).not.toHaveAttribute('data-scroll-hide-images');expect(reader).toHaveAttribute('data-scroll-hide-links');
      scroll(50);
      await apply({'reader.autoHideHeader':entry(false,true),'reader.scrollHideHeader':entry(true,true),'reader.scrollHideAttachments':entry(false),'reader.scrollHideLinkedFiles':entry(false)});
      scroll(120);expect(details).not.toBeVisible();
      expect(reader).toHaveAttribute('data-scroll-hide-images');expect(reader).not.toHaveAttribute('data-scroll-hide-attachments');expect(reader).not.toHaveAttribute('data-scroll-hide-links');
      scroll(75);
      await apply({'reader.scrollHideHeader':entry(false,true)});
      scroll(180);expect(details).toBeVisible();
    } finally { clearSettings(); }
  });

  it('restores the recipients on upward scroll inside the current authenticated message frame',async()=>{
    clearSettings();
    await openReader(ORIGINAL);
    const frame=await screen.findByTitle('Message body') as HTMLIFrameElement;
    const details=screen.getByTestId('reader-header-details');
    const token=new URLSearchParams(new URL(frame.src).hash.slice(1)).get('token');
    const post=vi.spyOn(frame.contentWindow!,'postMessage');
    const send=(data:Record<string,unknown>)=>fireEvent(window,new MessageEvent('message',{source:frame.contentWindow,origin:'null',data:{...data,token}}));
    send({type:'mw-reader-ready'});
    const sentRevision=()=>post.mock.calls.map(call=>call[0]).filter((m):m is {type:string;revision:number}=>m?.type==='mw-reader-frame').at(-1)?.revision;
    await waitFor(()=>expect(sentRevision()).toBeGreaterThan(0));
    const revision=sentRevision();
    send({type:'mw-reader-scroll',revision:0,y:96});expect(details).toBeVisible();
    send({type:'mw-reader-scroll',revision,y:96});expect(details).not.toBeVisible();
    send({type:'mw-reader-scroll',revision,y:93});expect(details).not.toBeVisible();
    send({type:'mw-reader-scroll',revision,y:70});expect(details).toBeVisible();
    expect(within(details).getByTitle('carol@example.org')).toBeVisible();
    send({type:'mw-reader-scroll',revision,y:96,maxY:96});expect(details).not.toBeVisible();
    send({type:'mw-reader-scroll',revision,y:0,maxY:0});expect(details).toBeVisible();
    send({type:'mw-reader-scroll',revision,y:35,maxY:96});expect(details).toBeVisible();
    send({type:'mw-reader-scroll',revision,y:80,maxY:160});expect(details).not.toBeVisible();
    fireEvent.click(screen.getByRole('button',{name:'Show header'}));expect(details).toBeVisible();
    fireEvent.click(screen.getByRole('button',{name:'Hide header'}));
    send({type:'mw-reader-scroll',revision,y:0,maxY:0});expect(details).not.toBeVisible();
  });

  it('keeps delivery report details in the scrolling content when the header compacts', async () => {
    await openReader(mkEmail('delivery-report', {subject:'Undelivered mail'}));
    const report = await screen.findByRole('region', {name:'Delivery status'});
    const header = screen.getByTestId('reader-header-details');
    const reader = header.closest<HTMLElement>('.reader')!;
    expect(reader.querySelector('header')).not.toContainElement(report);
    const recipient = within(report).getByText('Failed recipient').closest('details')!;
    recipient.open = true;
    reader.scrollTop = 90;
    fireEvent.scroll(reader);
    expect(header).not.toBeVisible();
    expect(report).toBeVisible();
    expect(recipient.open).toBe(true);
  });

  it('offers quick reply only after opt-in and preserves the standard reply metadata', async () => {
    const { onCompose } = await openReader(ORIGINAL);
    expect(screen.queryByRole('button', { name: 'Quick reply' })).toBeNull();
    try {
      await loadSettings({ refresh: true, fetcher: async () => new Response(JSON.stringify({ settings: { 'mail.quickReply': { value: true, source: 'user', locked: false } } }), { headers: { 'content-type': 'application/json' } }) });
      fireEvent.click(screen.getByRole('button', { name: 'Quick reply' }));
      await waitFor(() => expect(inlineCompose).toHaveBeenCalledTimes(1));
      expect(onCompose).not.toHaveBeenCalled();
      expect(inlineCompose.mock.calls[0]?.[0]).toMatchObject({ compact: true, mode: 'reply', to: 'Alice Example <alice@example.org>', inReplyTo: ['orig@example.org'], source: { emailId: 'm1', keyword: '$answered' } });
    } finally { clearSettings(); }
  });

  it('Reply: the author only, one Re:, the thread ids from the raw message, the sanitised body quoted', async () => {
    const { onCompose } = await openReader(ORIGINAL);
    const initial = await click('Reply', onCompose);
    expect(downloads).toHaveLength(1);
    expect(initial).toEqual({
      mode: 'reply',
      to: 'Alice Example <alice@example.org>',
      cc: '',
      subject: 'Re: Plans',
      bodyHtml: expect.stringMatching(new RegExp(`^<p><br></p><p><br></p><p>On ${shownDate('2026-03-04T10:30:00Z')}, Alice Example wrote:</p><blockquote style="[^"]*max-width:100%"><div class="mw-quote-body"><p>See you <b>there</b>.</p><p>Second paragraph</p></div></blockquote>$`)),
      bodyText:
        `\n\nOn ${shownDate('2026-03-04T10:30:00Z')}, Alice Example wrote:\n` +
        '> See you there.\n> Second paragraph',
      inReplyTo: ['orig@example.org'],
      references: ['root@example.org', 'orig@example.org'],
      attachments: [],
      quotesDecrypted: false,
      received: expect.anything(),
      imageOffer: expect.objectContaining({ domain: 'example.org' }),
      source: { emailId: 'm1', keyword: '$answered' },
      sourceMailboxId: 'inbox',
      sourceMailboxIds: ['inbox'],
    });
  });

  it.each([
    ['gmail', /^On .+ at .+, Alice Example <alice@example.org> wrote:$/, '---------- Forwarded message ----------', ['From', 'Date', 'Subject', 'To', 'Cc']],
    ['apple-mail', /^On .+, at .+, Alice Example <alice@example.org> wrote:$/, 'Begin forwarded message:', ['From', 'Subject', 'Date', 'To', 'Cc']],
    ['thunderbird', /^Alice Example wrote on .+ at .+:$/, '---------- Forwarded message ----------', ['Subject', 'Date', 'From', 'To', 'Cc']],
  ] as const)('uses the %s preference for replies and inline forwards', async (style, expectedReply, heading, fields) => {
    const { onCompose } = await openReader({ ...ORIGINAL, bcc: [{ name: null, email: 'private@example.org' }] });
    await loadSettings({ refresh: true, fetcher: async () => new Response(JSON.stringify({
      settings: { 'mail.quoteStyle': { value: style, source: 'user', locked: false } },
    }), { headers: { 'content-type': 'application/json' } }) });
    try {
      const reply = await click('Reply', onCompose);
      const attribution = reply.bodyText.split('\n')[2];
      expect(attribution).toMatch(expectedReply);
      expect(reply.bodyHtml).toContain('<blockquote');
      expect(reply.imageOffer).toMatchObject({ anchor: attribution, kind: 'reply' });
      expect(reply.inReplyTo).toEqual(['orig@example.org']);
      onCompose.mockClear();

      const forward = await click('Forward', onCompose);
      const lines = forward.bodyText.trimStart().split('\n');
      expect(lines[0]).toBe(heading);
      expect(lines.slice(1, 6).map(line => line.split(':')[0])).toEqual(fields);
      expect(forward.bodyHtml).toContain('Alice Example &lt;alice@example.org&gt;');
      expect(forward.bodyText).not.toContain('private@example.org');
      expect(forward.imageOffer).toMatchObject({ anchor: heading, kind: 'tail' });
    } finally { clearSettings(); }
  });

  it('Reply all: the other To and Cc recipients, without any of the user’s own addresses', async () => {
    const { onCompose } = await openReader(ORIGINAL);
    const initial = await click('Reply all', onCompose);
    expect({ to: initial.to, cc: initial.cc }).toEqual({
      to: 'Alice Example <alice@example.org>, Bob <bob@example.org>',
      cc: 'carol@example.org',
    });
    expect(`${initial.to} ${initial.cc}`).not.toMatch(/me@example\.org|alias@corp\.example/);
  });

  it('Reply all honours Reply-To', async () => {
    const { onCompose } = await openReader({
      ...ORIGINAL,
      replyTo: [{ name: 'The List', email: 'list@example.org' }],
    });
    const initial = await click('Reply all', onCompose);
    expect(initial.to).toBe('The List <list@example.org>, Bob <bob@example.org>');
  });

  it('keeps the active mailbox and its aliases when the administrator turns off Reply All filtering', async () => {
    const { onCompose } = await openReader(ORIGINAL);
    await loadSettings({refresh:true,fetcher:async()=>Response.json({
      settings:{'mail.replyAll.excludeOwnAddresses':{value:false,source:'global',locked:true}},
    })});
    const initial=await click('Reply all',onCompose);
    expect(initial.to).toContain('me@example.org');
    expect(initial.cc).toContain('alias@corp.example');
  });

  it('uses the ids Email/get returned, when it returns them, without downloading the message', async () => {
    const { onCompose } = await openReader({
      ...ORIGINAL,
      messageId: ['from-get@example.org'],
      references: ['r1@example.org'],
    });
    const initial = await click('Reply', onCompose);
    expect(downloads).toEqual([]);
    expect({ inReplyTo: initial.inReplyTo, references: initial.references }).toEqual({
      inReplyTo: ['from-get@example.org'],
      references: ['r1@example.org', 'from-get@example.org'],
    });
  });

  it('takes null from Email/get as the answer: no download, no thread ids, and it says so', async () => {
    const { app, onCompose } = await openReader({ ...ORIGINAL, messageId: null, inReplyTo: null, references: null });
    const initial = await click('Reply', onCompose);
    expect(downloads).toEqual([]);
    expect({ inReplyTo: initial.inReplyTo, references: initial.references }).toEqual({ inReplyTo: [], references: [] });
    expect(app.toast()?.message).toBe(
      'The ID of the original message could not be read. This reply will not be threaded with it.',
    );
  });

  it('with no References, a single In-Reply-To id is the chain and several are not', async () => {
    const one = await openReader({ ...ORIGINAL, messageId: ['m@x'], references: null, inReplyTo: ['p@x'] });
    expect((await click('Reply', one.onCompose)).references).toEqual(['p@x', 'm@x']);
    cleanup();
    const two = await openReader({ ...ORIGINAL, messageId: ['m@x'], references: null, inReplyTo: ['p@x', 'q@x'] });
    expect((await click('Reply', two.onCompose)).references).toEqual(['m@x']);
  });

  it('when the original id cannot be read, the reply opens without thread ids and says so', async () => {
    downloadStatus = 500;
    const { app, onCompose } = await openReader(ORIGINAL);
    const initial = await click('Reply', onCompose);
    expect({ inReplyTo: initial.inReplyTo, references: initial.references }).toEqual({ inReplyTo: [], references: [] });
    expect(app.toast()?.message).toBe(
      'The ID of the original message could not be read. This reply will not be threaded with it.',
    );
  });

  it('forwards the original message blob without quoting its body when attachment format is selected', async () => {
    const {onCompose} = await openReader({...ORIGINAL, size: 1234});
    try {
    await loadSettings({refresh: true, fetcher: async () => new Response(JSON.stringify({settings: {'mail.forwardMode': {value: 'attachment', source: 'global', locked: true}}}), {headers: {'content-type': 'application/json'}})});
    const initial = await click('Forward', onCompose);
    expect(initial).toMatchObject({bodyHtml: '', bodyText: '', quotesDecrypted: false, inReplyTo: [], references: [], attachments: [{name: 'message.eml', blobId: 'm1', size: 1234, contentType: 'message/rfc822'}], source: {emailId: 'm1', keyword: '$forwarded'}});
    expect(downloads).toEqual([]);
    } finally { clearSettings(); }
  });

  it.each([['deny', false], ['allow', false], ['ask', true]])('mail.replyImages=%s: offer shown=%s, and nothing is fetched for the quote', async (value, offered) => {
    const {loadSettings} = await import('../api/settings.ts');
    await loadSettings({refresh: true, fetcher: async () => new Response(JSON.stringify({settings: {'mail.replyImages': {value, source: 'global', locked: false}}}), {headers: {'content-type': 'application/json'}})});
    const { onCompose } = await openReader(ORIGINAL);
    const initial = await click('Reply', onCompose);
    expect(initial.imageOffer !== undefined).toBe(offered);
    expect(initial.bodyHtml).not.toContain('<img');
    await loadSettings({refresh: true, fetcher: async () => new Response(JSON.stringify({settings: {}}), {headers: {'content-type': 'application/json'}})});
  });

  it('Forward: no recipients, one Fwd:, the header block, the attachments by blob id, no thread ids', async () => {
    const withFiles = {
      ...ORIGINAL,
      subject: 'Fwd: Plans',
      attachments: [
        { partId: '2', blobId: 'm1.2', size: 1234, type: 'application/pdf', name: 'plan.pdf' },
        { partId: '3', blobId: 'm1.3', size: 9, type: '', name: null },
        { partId: '4', blobId: null, size: 1, type: 'text/plain', name: 'no-blob.txt' },
      ],
    } as Email;
    const { onCompose } = await openReader(withFiles);
    const initial = await click('Forward', onCompose);
    expect(downloads).toEqual([]);
    const header =
      '---------- Forwarded message ----------<br>' +
      'From: Alice Example &lt;alice@example.org&gt;<br>' +
      `Date: ${shownDate('2026-03-04T10:30:00Z')}<br>` +
      'Subject: Fwd: Plans<br>' +
      'To: Me &lt;me@example.org&gt;, Bob &lt;bob@example.org&gt;<br>' +
      'Cc: carol@example.org, alias@corp.example';
    expect(initial).toEqual({
      mode: 'forward',
      to: '',
      cc: '',
      subject: 'Fwd: Plans',
      bodyHtml: `<p><br></p><p><br></p><p>${header}</p><div class="mw-quote-body"><p>See you <b>there</b>.</p><p>Second paragraph</p></div>`,
      bodyText:
        '\n\n---------- Forwarded message ----------\n' +
        'From: Alice Example <alice@example.org>\n' +
        `Date: ${shownDate('2026-03-04T10:30:00Z')}\n` +
        'Subject: Fwd: Plans\n' +
        'To: Me <me@example.org>, Bob <bob@example.org>\n' +
        'Cc: carol@example.org, alias@corp.example\n\n' +
        'See you there.\nSecond paragraph',
      inReplyTo: [],
      references: [],
      attachments: [
        { name: 'plan.pdf', blobId: 'm1.2', size: 1234, contentType: 'application/pdf' },
        { name: '(unnamed)', blobId: 'm1.3', size: 9, contentType: null },
      ],
      // The original holds an image and the default policy asks first.
      imageOffer: expect.objectContaining({ domain: 'example.org', canTrust: true }),
      received: expect.anything(),
      quotesDecrypted: false,
      source: { emailId: 'm1', keyword: '$forwarded' },
    });
  });

  it('an encrypted message that has not been decrypted is quoted as nothing', async () => {
    const armored = {
      ...ORIGINAL,
      bodyValues: { '1': { value: '<pre>-----BEGIN PGP MESSAGE-----\nabc\n-----END PGP MESSAGE-----</pre>' } },
    };
    const { onCompose } = await openReader(armored);
    expect(screen.getByTestId('reader-decrypt')).toBeInTheDocument();
    const initial = await click('Reply', onCompose);
    expect({ bodyHtml: initial.bodyHtml, bodyText: initial.bodyText, quotesDecrypted: initial.quotesDecrypted }).toEqual({
      bodyHtml: '',
      bodyText: '',
      quotesDecrypted: false,
    });
  });

  it('once decrypted, the quote is the decrypted text and is marked as such', async () => {
    const armored = {
      ...ORIGINAL,
      bodyValues: { '1': { value: '<pre>-----BEGIN PGP MESSAGE-----\nabc\n-----END PGP MESSAGE-----</pre>' } },
    };
    const { app, onCompose } = await openReader(armored, { ownKey: true });
    await app.loadKeys();
    fireEvent.input(screen.getByTestId('decrypt-passphrase'), { target: { value: 'pw' } });
    fireEvent.click(screen.getByTestId('decrypt-submit'));
    await waitFor(() => expect(screen.queryByTestId('reader-decrypt')).toBeNull());

    const initial = await click('Reply', onCompose);
    expect(initial.quotesDecrypted).toBe(true);
    expect(initial.bodyHtml).toBe(
      `<p><br></p><p><br></p><p>On ${shownDate('2026-03-04T10:30:00Z')}, Alice Example wrote:</p>` +
        '<blockquote style="margin:0 0 0 .8em;padding:0 0 0 1em;border-left:2px solid #c8c8c8;max-width:100%"><p>STUB decrypted body</p></blockquote>',
    );
    expect(initial.bodyHtml).not.toContain('BEGIN PGP MESSAGE');
  });

  it('a decrypted body survives an update of the same open message (mark read, flag)', async () => {
    // t33-e10: the automatic mark-read patches the open message (a new object,
    // same id) about a second after it opens. The reader reset its decrypted
    // body on that, so the passphrase prompt came back over the plaintext. Any
    // keyword write does the same; flagging is the one this harness answers.
    const armored = {
      ...ORIGINAL,
      bodyValues: { '1': { value: '<pre>-----BEGIN PGP MESSAGE-----\nabc\n-----END PGP MESSAGE-----</pre>' } },
    };
    const { app } = await openReader(armored, { ownKey: true });
    await app.loadKeys();
    fireEvent.input(screen.getByTestId('decrypt-passphrase'), { target: { value: 'pw' } });
    fireEvent.click(screen.getByTestId('decrypt-submit'));
    await waitFor(() => expect(screen.queryByTestId('reader-decrypt')).toBeNull());

    const before = app.openEmail();
    await app.flagMessage('m1', true);
    await waitFor(() => expect(app.openEmail()).not.toBe(before));
    expect(app.openEmail()?.id).toBe('m1');
    expect(screen.queryByTestId('reader-decrypt')).toBeNull();
  });
  it('verifies against every live key of the sender, not just the first (key rotation)', async () => {
    const armored = {
      ...ORIGINAL,
      bodyValues: { '1': { value: '<pre>-----BEGIN PGP MESSAGE-----\nabc\n-----END PGP MESSAGE-----</pre>' } },
    };
    const contact = (id: string, over: Record<string, unknown>): Record<string, unknown> => ({
      id,
      kind: 'pgp',
      isOwn: false,
      addresses: ['alice@example.org'],
      publicKeyArmored: `ARMOR-${id}`,
      encryptedPrivateBackup: null,
      trust: 'tofu',
      expiresAt: null,
      ...over,
    });
    const decrypt = vi.spyOn(getCryptoWorker(), 'decrypt');
    try {
      const { app } = await openReader(armored, {
        ownKey: true,
        contactKeys: [
          contact('old', {}),
          contact('new', { trust: 'verified' }),
          contact('revoked', { trust: 'revoked' }),
          contact('expired', { expiresAt: '2020-01-01T00:00:00Z' }),
          contact('other', { addresses: ['mallory@example.org'] }),
        ],
      });
      await app.loadKeys();
      fireEvent.input(screen.getByTestId('decrypt-passphrase'), { target: { value: 'pw' } });
      fireEvent.click(screen.getByTestId('decrypt-submit'));
      await waitFor(() => expect(decrypt).toHaveBeenCalledTimes(1));
      const req = decrypt.mock.calls[0]![0];
      expect(req.signerPublicKeys).toEqual(['ARMOR-old', 'ARMOR-new']);
      expect(req.signerPublicKey).toBeUndefined();
    } finally {
      decrypt.mockRestore();
    }
  });
});
