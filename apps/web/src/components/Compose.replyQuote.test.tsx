// t144: the quoted original of a reply, reply-all or forward, end to end in the
// composer: what each editor shows, what switching to plain text gives, and
// what is sent. The quote is built by the real quote module and the real
// sanitizer (WASM), as the reader builds it.
import { allowSendChecks } from './compose/sendChecksTestSettings.ts';
import { chooseComposeFormat } from './compose/nativeHtmlTestHarness.ts';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor } from '@solidjs/testing-library';
import { Compose } from './Compose.tsx';
import { makeClient } from './appHarness.tsx';
import { createAppState } from '../state/store.ts';
import { AppContext } from '../state/context.ts';
import { clearDrafts } from './compose/drafts-store.ts';
import { quoteForForward, quoteForReply } from './compose/quote.ts';
import { withoutImagePlaceholders } from './compose/htmlSource.ts';
import { textFromDoc, docFromHtml } from './compose/richtext.ts';
import type { ComposeImageOffer, ComposeInitial } from './compose/reply.ts';
import * as attachmentDownload from '../viewers/attachments.ts';
import * as sandbox from '../viewers/sandbox.ts';
import { reportOffline } from '../offline/runtime.ts';

beforeEach(async () => { clearDrafts(); localStorage.clear(); await allowSendChecks(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

/** What the reader hands the quote: sanitised HTML whose inline image is a
 *  part this reply does not own yet, and whose remote image is blocked. */
const ORIGINAL = '<div class="mw-email-body"><p>Hello <b>there</b>, see the plan.</p>'
  + '<p><img src="cid:logo" alt="Logo" width="120" height="40"><img alt="Chart" src="mw-rc:1" data-mw-rc="1" data-mw-rc-url="https://cdn.example/c.png"><img src="mw-rc:2" width="1" height="1" data-mw-rc="2" data-mw-tracker=""></p>'
  + '<blockquote><p>older</p></blockquote><p>Second paragraph</p></div>';
const ATTRIBUTION = 'On 1 Jan, Alice wrote:';
const FORWARD = ['---- Forwarded message ----', 'From: Alice'];

type Mode = 'reply' | 'reply-all' | 'forward';
async function initialFor(mode: Mode, source: { html?: string; text?: string }, over: Partial<ComposeInitial> = {}): Promise<ComposeInitial> {
  const quote = mode === 'forward' ? await quoteForForward(source, FORWARD) : await quoteForReply(source, ATTRIBUTION);
  return {
    mode, to: 'alice@example.org', cc: mode === 'reply-all' ? 'bob@example.org' : '', subject: 'Re: plan',
    bodyHtml: quote.html, bodyText: quote.text, inReplyTo: [], references: [], attachments: [], quotesDecrypted: false,
    source: { emailId: 'm1', keyword: mode === 'forward' ? '$forwarded' : '$answered' }, ...over,
  };
}
async function open(initial: ComposeInitial) {
  const client = makeClient();
  const app = createAppState(client);
  const onClose = vi.fn();
  await app.login({ username: 'me@example.org', password: 'p' });
  render(() => <AppContext.Provider value={app}><Compose onClose={onClose} initial={initial} /></AppContext.Provider>);
  return { client, onClose };
}
async function nativeEditor(): Promise<HTMLElement> {
  const frame = await screen.findByTitle('Visual editor') as HTMLIFrameElement;
  let editor: HTMLElement | null = null;
  await waitFor(() => { editor = frame.contentDocument?.getElementById('mw-native-editor') ?? null; expect(editor?.querySelector('p')).toBeTruthy(); });
  return editor!;
}
async function send(client: ReturnType<typeof makeClient>, onClose: ReturnType<typeof vi.fn>): Promise<string> {
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1), { timeout: 5000 });
  const request = vi.mocked(client.jmap).mock.calls.map((call) => call[0]).find((r) => r.methodCalls.some((m) => m[0] === 'EmailSubmission/set'))!;
  const draft = (request.methodCalls[0]![1] as { create: { draft: { bodyValues: { body: { value: string } } } } }).create.draft;
  return draft.bodyValues.body.value;
}
/** The plain body once the text form has caught up with the editor. */
async function plainBody(): Promise<string> {
  await chooseComposeFormat('plain');
  return (screen.getByLabelText('Body') as HTMLTextAreaElement).value;
}

describe('the quoted original in the visual editor', () => {
  for (const mode of ['reply', 'reply-all', 'forward'] as const) {
    it(`${mode}: images the reply does not carry show as the reader's placeholders, and leave without any placeholder`, async () => {
      const { client, onClose } = await open(await initialFor(mode, { html: ORIGINAL }));
      const editor = await nativeEditor();
      await waitFor(() => expect(editor.querySelectorAll('img[data-mw-ph]')).toHaveLength(2));
      const [logo, chart] = Array.from(editor.querySelectorAll('img'));
      expect(logo!.getAttribute('data-mw-ph')).toBe('sized');
      expect(logo!.getAttribute('alt')).toBe('Logo');
      expect(chart!.getAttribute('data-mw-ph')).toBe('box');
      expect(editor.querySelectorAll('img[src], img[srcset]')).toHaveLength(0);
      // The tracker is not shown in the reader, so it is not in the quote.
      expect(editor.querySelectorAll('img[width="1"]')).toHaveLength(0);
      const sent = await send(client, onClose);
      expect(sent).not.toMatch(/<img|data-mw-|mw-rc|cdn\.example|cid:|\/api\/rc\//);
      expect(sent).toContain('LogoChart');
      expect(sent).toContain('Hello <b>there</b>, see the plan.');
      expect(sent).toContain(mode === 'forward' ? FORWARD[0]! : ATTRIBUTION);
    }, 30_000);
  }

  it('the original stays quoted when the reply is switched to plain text: answer lines, attribution, markers, nested level', async () => {
    const { client, onClose } = await open(await initialFor('reply', { html: ORIGINAL }));
    await nativeEditor();
    const plain = await waitFor(async () => { const value = await plainBody(); expect(value).toContain('> Hello'); return value; });
    expect(plain).toBe('\n\nOn 1 Jan, Alice wrote:\n> Hello there, see the plan.\n>\n>> older\n> Second paragraph');
    expect(await send(client, onClose)).toBe(plain);
  }, 30_000);

  it('a plain-text original is quoted line by line, in the editor and as text', async () => {
    await open(await initialFor('reply-all', { text: 'line one\n> earlier\n\nline four' }));
    const editor = await nativeEditor();
    expect(editor.querySelector('blockquote')?.textContent).toContain('line one');
    const plain = await waitFor(async () => { const value = await plainBody(); expect(value).toContain('> line one'); return value; });
    expect(plain).toBe('\n\nOn 1 Jan, Alice wrote:\n> line one\n>> earlier\n>\n> line four');
  }, 30_000);

  it('a forward keeps its own room above the header when switched to plain text', async () => {
    await open(await initialFor('forward', { html: ORIGINAL }));
    await nativeEditor();
    const plain = await waitFor(async () => { const value = await plainBody(); expect(value).toContain(FORWARD[0]!); return value; });
    expect(plain.startsWith(`\n\n${FORWARD[0]}\n${FORWARD[1]}\n`)).toBe(true);
    expect(plain).toContain('> older');
  }, 30_000);

  it('Include images replaces the placeholders with the reply\'s own inline copies', async () => {
    const included = await quoteForReply({ html: ORIGINAL.replace('cid:logo', 'cid:r1@mailwoman'), ownedCids: new Set(['r1@mailwoman']) }, ATTRIBUTION);
    const imageOffer: ComposeImageOffer = {
      domain: 'example.org', canTrust: false, anchor: ATTRIBUTION, kind: 'reply',
      include: vi.fn().mockResolvedValue({ bodyHtml: included.html, bodyText: included.text, inline: [{ cid: 'r1@mailwoman', blobId: 'b1', name: 'logo.png', type: 'image/png', size: 3 }] }),
      trust: vi.fn().mockResolvedValue(undefined),
    };
    const { client, onClose } = await open({ ...await initialFor('reply', { html: ORIGINAL }), imageOffer });
    let editor = await nativeEditor();
    await waitFor(() => expect(editor.querySelectorAll('img[data-mw-ph]')).toHaveLength(2));
    fireEvent.click(screen.getByTestId('image-offer-include'));
    await waitFor(() => expect(imageOffer.include).toHaveBeenCalledOnce());
    await waitFor(async () => { editor = await nativeEditor(); expect(editor.querySelectorAll('img[data-mw-ph]')).toHaveLength(1); });
    // The remote image the server did not copy stays a placeholder; the copied part is the reply's own.
    expect(editor.querySelector('img[data-mw-ph]')?.getAttribute('alt')).toBe('Chart');
    expect(editor.textContent?.match(/see the plan/g)).toHaveLength(1);
    const sent = await send(client, onClose);
    expect(sent).toContain('src="cid:r1@mailwoman"');
    expect(sent).not.toMatch(/data-mw-|mw-rc|cdn\.example/);
    expect(sent.match(/<img/g)).toHaveLength(1);
  }, 30_000);

  it.each([
    ['image-only', '<p><img src="cid:logo" alt="" width="120" height="40"></p>'],
    ['styled', '<style>p { color: red }</style><p>Styled original <img src="cid:logo" alt="" width="120" height="40"></p>'],
  ])('Include images previews the uploaded part in a reply with %s content after typing an answer', async (_kind, html) => {
    const dataUrl = 'data:image/png;base64,AAAA';
    const session = await makeClient().session();
    reportOffline(false);
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) =>
      String(input).endsWith('/jmap/session') ? Response.json(session) : new Response(null, { status: 404 }),
    ));
    vi.stubGlobal('URL', Object.assign(class extends URL {}, { revokeObjectURL: vi.fn() }));
    const download = vi.spyOn(attachmentDownload, 'fetchObjectUrl').mockResolvedValue('blob:reply-image');
    vi.spyOn(sandbox, 'blobUrlToDataUrl').mockResolvedValue(dataUrl);
    const cid = 'copied@mailwoman';
    const included = await quoteForReply({ html: html.replace('cid:logo', `cid:${cid}`), ownedCids: new Set([cid]) }, ATTRIBUTION);
    const imageOffer: ComposeImageOffer = {
      domain: 'example.org', canTrust: false, anchor: ATTRIBUTION, kind: 'reply',
      include: vi.fn().mockResolvedValue({ bodyHtml: included.html, bodyText: included.text, inline: [{ cid, blobId: 'b1', name: 'logo.png', type: 'image/png', size: 3 }] }),
      trust: vi.fn().mockResolvedValue(undefined),
    };
    const { client, onClose } = await open({ ...await initialFor('reply', { html }), imageOffer });
    const editor = await nativeEditor();
    await waitFor(() => expect(editor.querySelector('blockquote img[data-mw-ph]')).toBeTruthy());
    editor.querySelector('p')!.textContent = 'Typed answer';
    fireEvent.input(editor);
    fireEvent.click(screen.getByTestId('image-offer-include'));
    await waitFor(() => expect(imageOffer.include).toHaveBeenCalledOnce());
    await waitFor(() => {
      expect(download).toHaveBeenCalledOnce();
      expect(editor.querySelector('blockquote img')?.getAttribute('src')).toBe(dataUrl);
    });
    expect(editor.textContent).toContain('Typed answer');
    expect(editor.textContent?.match(/Alice wrote:/g)).toHaveLength(1);
    const sent = await send(client, onClose);
    expect(sent).toContain(`src="cid:${cid}"`);
    expect(sent).toContain('Typed answer');
  }, 30_000);
});

describe('the quoted original in the structured editor', () => {
  it('keeps alt text for a placeholder and writes the quote behind markers as text', async () => {
    const quote = await quoteForReply({ html: ORIGINAL }, ATTRIBUTION);
    const doc = docFromHtml(quote.html);
    // Blocks are joined by blank lines here, so the two answer paragraphs are four newlines.
    expect(textFromDoc(doc)).toBe('\n\n\n\nOn 1 Jan, Alice wrote:\n\n> Hello there, see the plan.\n>\n> LogoChart\n>\n>> older\n>\n> Second paragraph');
    const { client, onClose } = await open(await initialFor('reply', { html: ORIGINAL }));
    await chooseComposeFormat('rich');
    const editor = await screen.findByTestId('compose-richtext');
    await waitFor(() => expect(editor.querySelector('blockquote')?.textContent).toContain('LogoChart'));
    const sent = await send(client, onClose);
    expect(sent).not.toMatch(/<img|data-mw-/);
    expect(sent).toContain('older');
  }, 30_000);
});

describe('the sent document', () => {
  it('replaces a source-less image with its alt text, drops one without, and leaves real images alone', () => {
    expect(withoutImagePlaceholders('<p>a<img alt="Chart" width="20"><img alt=""><img><img src="cid:x@y" alt="Own"></p>')).toBe('<p>aChart<img src="cid:x@y" alt="Own"></p>');
    // Without a placeholder the fragment is returned as it was, byte for byte.
    const kept = '<p style="color:red">no <b>placeholder</b><img src="cid:x@y"></p>';
    expect(withoutImagePlaceholders(kept)).toBe(kept);
  });
});
