// The checksum block of the sent message: clear space and a heading between it and whatever
// precedes it (signature, quoted reply text), in plain text and in HTML. The bodies are put
// together in the order the Compose send path uses: without quoted text, the editor's body, the
// block, then the automatic signature (applySignature*) when the body holds none; with quoted text
// (reply, forward), the automatic signature first and then the block right above the quote.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '../../api/http.ts';
import { resetFileHashForTests } from '../../files/hash/fileHash.ts';
import { applySignatureHtml, applySignaturePlain, wrapSignature } from './signatureRegion.ts';
import {
  CHECKSUM_TEXT_SEPARATOR, attachmentChecksumBlock, attachmentHashManifest, checksumBlockHtml, checksumBlockText,
  checksumHeading, checksumName, htmlHasQuote, placeChecksumHtml, placeChecksumText, plainQuoteStart,
  type ChecksumRow, type HashFile,
} from './outgoingExtras.ts';

vi.mock('../../api/http.ts', () => ({ apiFetch: vi.fn() }));
vi.mock('../../viewers/attachments.ts', () => ({ buildDownloadUrl: (_template: string, ref: { accountId: string; blobId: string }) => `/jmap/download/${ref.accountId}/${ref.blobId}` }));

const ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
const HELLO = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';
const BODIES: Record<string, string> = { 'blob-abc': 'abc', 'blob-hello': 'hello' };
const FILES: HashFile[] = [
  { name: 'report.pdf', blobId: 'blob-abc', size: 3, contentType: 'application/pdf' },
  { name: 'notes final.txt', blobId: 'blob-hello', size: 5, contentType: 'text/plain' },
];
const ROWS: ChecksumRow[] = [{ name: 'report.pdf', hex: ABC }, { name: 'notes final.txt', hex: HELLO }];
const HEADING = 'SHA-256 checksums';
const signal = (): AbortSignal => new AbortController().signal;

beforeEach(() => {
  resetFileHashForTests(() => null);
  vi.mocked(apiFetch).mockImplementation(async url => new Response(BODIES[String(url).split('/').pop()!] ?? ''));
});
afterEach(() => { vi.clearAllMocks(); resetFileHashForTests(); });

type Position = 'above-quote' | 'below-quote' | 'end';
const ANCHOR = 'On 5 Dec 2026, Bea wrote:';

/** Compose's plain path: without quoted text, `body + "\n\n" + block` and then the automatic signature;
 * with quoted text, the automatic signature first and then the block above the quote. */
function plainMessage(body: string, block: string, autoSignature?: string, quoteAnchor?: string, position: Position = 'end'): string {
  const quoted = block !== '' && plainQuoteStart(body, quoteAnchor) >= 0;
  let text = quoted ? body : placeChecksumText(body, block, quoteAnchor);
  if (autoSignature !== undefined) text = applySignaturePlain(text, autoSignature, { position, quoteAnchor });
  return quoted ? placeChecksumText(text, block, quoteAnchor) : text;
}
/** Compose's rich path, in the same order. */
function htmlMessage(body: string, block: string, autoSignature?: string, quoteAnchor?: string, position: Position = 'end'): HTMLElement {
  const quoted = block !== '' && htmlHasQuote(body, quoteAnchor);
  let html = quoted ? body : body + block;
  if (autoSignature !== undefined) html = applySignatureHtml(html, autoSignature, 'sig', { position, quoteAnchor });
  if (quoted) html = placeChecksumHtml(html, block, quoteAnchor);
  const root = document.createElement('div');
  root.innerHTML = html;
  return root;
}
/** The block's element: the one whose first child is the heading. */
function blockOf(root: HTMLElement): HTMLElement {
  const found = Array.from(root.querySelectorAll('div')).find(el => el.firstElementChild?.textContent === HEADING);
  if (!found) throw new Error('no checksum block');
  return found;
}
const ROW_LINE = /^(.+) — ([0-9a-f]{64})$/;

describe('checksum block in the plain-text body', () => {
  it('has a blank line, a separator line and the heading before one line per file', () => {
    expect(checksumBlockText(ROWS, HEADING).split('\n')).toEqual([
      CHECKSUM_TEXT_SEPARATOR, HEADING, `report.pdf — ${ABC}`, `notes final.txt — ${HELLO}`,
    ]);
    expect(CHECKSUM_TEXT_SEPARATOR).not.toMatch(/^-- ?$/);
  });

  it('is separated from a signature that is in the body', () => {
    const lines = plainMessage('Hello Bea,\n\nthe files.\n\n-- \nAna Lima\nExample Ltd', checksumBlockText(ROWS, HEADING)).split('\n');
    const at = lines.indexOf(CHECKSUM_TEXT_SEPARATOR);
    expect(lines.slice(at - 2, at + 2)).toEqual(['Example Ltd', '', CHECKSUM_TEXT_SEPARATOR, HEADING]);
    expect(lines.slice(at + 2).map(line => ROW_LINE.exec(line)?.slice(1))).toEqual([['report.pdf', ABC], ['notes final.txt', HELLO]]);
  });

  it('is separated from the body when there is no signature', () => {
    const lines = plainMessage('Hello Bea,\n\nthe files.', checksumBlockText(ROWS, HEADING)).split('\n');
    expect(lines.slice(0, 6)).toEqual(['Hello Bea,', '', 'the files.', '', CHECKSUM_TEXT_SEPARATOR, HEADING]);
  });

  it('comes before a signature that the send appends at the end, with the signature spacing after it', () => {
    const text = plainMessage('Hello Bea,', checksumBlockText(ROWS, HEADING), 'Ana Lima');
    expect(text).toBe(`Hello Bea,\n\n${CHECKSUM_TEXT_SEPARATOR}\n${HEADING}\nreport.pdf — ${ABC}\nnotes final.txt — ${HELLO}\n\n\n-- \nAna Lima`);
  });

  it('goes above the quoted text of a reply: after the own text and signature, separated from both', () => {
    const block = checksumBlockText(ROWS, HEADING);
    const body = `Thanks.\n\n-- \nAna Lima\n\n${ANCHOR}\n> Can you send the report?\n> Thanks`;
    expect(plainMessage(body, block, undefined, ANCHOR)).toBe(`Thanks.\n\n-- \nAna Lima\n\n${block}\n\n${ANCHOR}\n> Can you send the report?\n> Thanks`);
  });

  it('goes above the quoted text when nothing was written above it', () => {
    const block = checksumBlockText(ROWS, HEADING);
    expect(placeChecksumText(`${ANCHOR}\n> quoted`, block, ANCHOR)).toBe(`${block}\n\n${ANCHOR}\n> quoted`);
  });

  it('stays at the end when the quote is not found', () => {
    const block = checksumBlockText(ROWS, HEADING);
    expect(placeChecksumText('Hello', block, ANCHOR)).toBe(`Hello\n\n${block}`);
    expect(placeChecksumText('Hello', block, undefined)).toBe(`Hello\n\n${block}`);
  });

  it.each([
    ['above-quote', ['Thanks.', '-- ', CHECKSUM_TEXT_SEPARATOR, ANCHOR]],
    ['below-quote', ['Thanks.', CHECKSUM_TEXT_SEPARATOR, ANCHOR, '-- ']],
    ['end', ['Thanks.', CHECKSUM_TEXT_SEPARATOR, ANCHOR, '-- ']],
  ] as const)('in a reply with the automatic signature %s, the block still sits right above the quote', (position, order) => {
    const lines = plainMessage(`Thanks.\n\n${ANCHOR}\n> quoted`, checksumBlockText(ROWS, HEADING), 'Ana Lima', ANCHOR, position).split('\n');
    const at = order.map(line => lines.indexOf(line));
    expect(at.every(index => index >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(lines[lines.indexOf(ANCHOR) - 1]).toBe('');
    expect(lines[lines.indexOf(ANCHOR) - 2]).toMatch(ROW_LINE);
  });

  it('keeps each checksum whole at the end of its line, and escapes a name that would break the line', () => {
    const text = checksumBlockText([{ name: 'a\nb‮txt.exe', hex: ABC }], HEADING);
    expect(text.split('\n')).toEqual([CHECKSUM_TEXT_SEPARATOR, HEADING, `a\\nb\\u202etxt.exe — ${ABC}`]);
    expect(checksumName('tab\there\r')).toBe('tab\\there\\r');
    expect(checksumName('Résumé — مرحبا.pdf')).toBe('Résumé — مرحبا.pdf');
  });
});

describe('checksum block in the HTML body', () => {
  it('is a block with a top margin, a thin separator and a small heading, in inline styles only', () => {
    const root = document.createElement('div');
    root.innerHTML = checksumBlockHtml(ROWS, HEADING);
    const block = root.firstElementChild as HTMLElement;
    expect(root.children).toHaveLength(1);
    expect(block.style.marginTop).toBe('24px');
    expect(block.style.paddingTop).toBe('12px');
    expect(block.style.borderTop).toBe('1px solid rgb(200, 200, 200)');
    const heading = block.firstElementChild as HTMLElement;
    expect(heading.textContent).toBe(HEADING);
    expect(heading.style.fontWeight).toBe('bold');
    expect(heading.style.fontSize).toBe('13px');
    expect(block.querySelectorAll('[class], style, link')).toHaveLength(0);
    const rows = Array.from(block.children).slice(1);
    expect(rows.map(row => ROW_LINE.exec(row.textContent ?? '')?.slice(1))).toEqual([['report.pdf', ABC], ['notes final.txt', HELLO]]);
    for (const code of block.querySelectorAll('code')) {
      expect(code.textContent).toMatch(/^[0-9a-f]{64}$/);
      expect((code as HTMLElement).style.whiteSpace).toBe('nowrap');
      expect(code.getAttribute('dir')).toBe('ltr');
    }
  });

  it('follows a signature that is in the body', () => {
    const root = htmlMessage(`<p>Hello Bea,</p><p><br></p>${wrapSignature('<p>Ana Lima</p>', 'sig')}`, checksumBlockHtml(ROWS, HEADING));
    const block = blockOf(root);
    expect(block.previousElementSibling?.getAttribute('data-mw-signature')).toBe('sig');
    expect(block.nextElementSibling).toBeNull();
    expect(block.style.marginTop).toBe('24px');
  });

  it('follows the body when there is no signature', () => {
    const root = htmlMessage('<p>Hello Bea,</p><p>the files.</p>', checksumBlockHtml(ROWS, HEADING));
    expect(blockOf(root).previousElementSibling?.textContent).toBe('the files.');
  });

  it('comes before a signature that the send appends at the end', () => {
    const root = htmlMessage('<p>Hello Bea,</p>', checksumBlockHtml(ROWS, HEADING), '<p>Ana Lima</p>');
    const block = blockOf(root);
    const after = Array.from(root.children).slice(Array.from(root.children).indexOf(block) + 1);
    expect(after.at(-1)?.getAttribute('data-mw-signature')).toBe('sig');
  });

  it('goes above the quoted text of a reply, between the signature and the quote', () => {
    const body = `<p>Thanks.</p>${wrapSignature('<p>Ana Lima</p>', 'sig')}<p>${ANCHOR}</p><blockquote><p>Can you send the report?</p></blockquote>`;
    const block = blockOf(htmlMessage(body, checksumBlockHtml(ROWS, HEADING), undefined, ANCHOR));
    expect(block.previousElementSibling?.getAttribute('data-mw-signature')).toBe('sig');
    expect(block.nextElementSibling?.textContent).toBe(ANCHOR);
    expect(block.closest('blockquote')).toBeNull();
    expect(block.style.marginTop).toBe('24px');
    expect(block.querySelector('code')?.textContent).toBe(ABC);
  });

  it('goes above the quote inside the sanitised body wrapper', () => {
    const body = `<div class="mw-email-body"><p>Thanks.</p><div>${ANCHOR}<blockquote><p>quoted</p></blockquote></div></div>`;
    const root = htmlMessage(body, checksumBlockHtml(ROWS, HEADING), undefined, ANCHOR);
    const block = blockOf(root);
    expect(block.parentElement?.classList.contains('mw-email-body')).toBe(true);
    expect(block.previousElementSibling?.textContent).toBe('Thanks.');
    expect(block.nextElementSibling?.textContent?.startsWith(ANCHOR)).toBe(true);
  });

  it('stays at the end of an HTML body whose quote is not found', () => {
    const block = checksumBlockHtml(ROWS, HEADING);
    expect(placeChecksumHtml('<p>Hello</p>', block, ANCHOR)).toBe(`<p>Hello</p>${block}`);
    expect(htmlHasQuote('<p>Hello</p>', ANCHOR)).toBe(false);
    expect(htmlHasQuote('<p>Hello</p>', undefined)).toBe(false);
  });

  it.each([
    ['above-quote', ['Thanks.', 'Ana Lima', HEADING, ANCHOR]],
    ['below-quote', ['Thanks.', HEADING, ANCHOR, 'Ana Lima']],
    ['end', ['Thanks.', HEADING, ANCHOR, 'Ana Lima']],
  ] as const)('in an HTML reply with the automatic signature %s, the block still sits right above the quote', (position, order) => {
    const root = htmlMessage(`<p>Thanks.</p><p>${ANCHOR}</p><blockquote><p>quoted</p></blockquote>`, checksumBlockHtml(ROWS, HEADING), '<p>Ana Lima</p>', ANCHOR, position);
    const text = root.textContent ?? '';
    const at = order.map(part => text.indexOf(part));
    expect(at.every(index => index >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(blockOf(root).nextElementSibling?.textContent).toBe(ANCHOR);
  });

  it('escapes names and the heading', () => {
    const root = document.createElement('div');
    root.innerHTML = checksumBlockHtml([{ name: '<img src=x onerror=1>&"‮.pdf', hex: ABC }], 'A <b>heading</b>');
    expect(root.querySelector('img, b')).toBeNull();
    expect(root.querySelector('span')?.textContent).toBe('<img src=x onerror=1>&"\\u202e.pdf');
    expect(root.querySelector('span')?.getAttribute('dir')).toBe('auto');
  });
});

describe('checksum block from the attachments', () => {
  it('builds both forms in the order of the files, with the heading from the catalog', async () => {
    expect(await checksumHeading()).toBe(HEADING);
    const block = await attachmentChecksumBlock(FILES, '/t', 'acct', signal());
    expect(block.rows).toEqual(ROWS);
    expect(block.text).toBe(checksumBlockText(ROWS, HEADING));
    expect(block.html).toBe(checksumBlockHtml(ROWS, HEADING));
    expect(await attachmentHashManifest(FILES, '/t', 'acct', signal())).toBe(block.text);
  });

  it('adds nothing to the message when there are no attachments', async () => {
    expect(await attachmentChecksumBlock([], '/t', 'acct', signal())).toEqual({ rows: [], text: '', html: '' });
    expect(await attachmentHashManifest([], '/t', 'acct', signal())).toBe('');
    expect(checksumBlockText([], HEADING)).toBe('');
    expect(checksumBlockHtml([], HEADING)).toBe('');
    expect(plainMessage('Hello Bea,\n\n-- \nAna Lima', '')).toBe('Hello Bea,\n\n-- \nAna Lima');
    expect(apiFetch).not.toHaveBeenCalled();
  });
});
