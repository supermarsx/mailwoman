import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
import { webcrypto } from 'node:crypto';
import { AttachmentDetailsButton, type AttachmentDetails } from './AttachmentDetails.tsx';
import { AttachmentPreviewActions, detailsWithLoad } from './AttachmentPreviewActions.tsx';
import {clearSettings,loadSettings} from '../api/settings.ts';
import { groupHex, parsePdfDate, viewerDetailsFrom } from './attachmentDetails.ts';
import { cachedDigest, resetFileHashForTests } from '../files/hash/fileHash.ts';

const apiFetchMock = vi.hoisted(() => vi.fn());
vi.mock('../api/http.ts', async (original) => ({ ...await original<typeof import('../api/http.ts')>(), apiFetch: apiFetchMock }));

const DIGEST = '0123456789abcdef'.repeat(4);
const details = (over: Partial<AttachmentDetails> = {}): AttachmentDetails => ({
  name: 'Quarterly report.pdf', mime: 'application/pdf', size: 1_234_567, digest: DIGEST, type: 'PDF document', extension: 'pdf', detected: 'application/pdf', ...over,
});
const BYTES = Uint8Array.from({ length: 3000 }, (_, i) => (i * 17 + 3) & 0xff);
const oracle = async (bytes: Uint8Array): Promise<string> => [...new Uint8Array(await webcrypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
/** jsdom's Blob has no arrayBuffer(); this has the two members the hashing loop reads. */
const fakeBlob = (bytes: Uint8Array): Blob => ({ size: bytes.length, slice: (a: number, b: number) => ({ arrayBuffer: async () => bytes.slice(a, b).buffer }) }) as unknown as Blob;
const openDialog = async (): Promise<HTMLElement> => { fireEvent.click(screen.getByRole('button', { name: 'File details' })); return screen.findByRole('dialog'); };
const shownValue = async (): Promise<string> => [...(await screen.findByTestId('file-checksum-value')).children].map(el => el.textContent).join('');

beforeEach(() => { resetFileHashForTests(() => null); apiFetchMock.mockReset(); });
afterEach(() => { cleanup(); clearSettings(); resetFileHashForTests(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('formatting', () => {
  it('groups a checksum into 8-character blocks', () => {
    expect(groupHex(DIGEST)).toHaveLength(8);
    expect(groupHex(DIGEST)[0]).toBe('01234567');
    expect(groupHex('abcdef', 4)).toEqual(['abcd', 'ef']);
    expect(groupHex('')).toEqual([]);
  });
  it('reads PDF dates, with and without a zone, and refuses anything else', () => {
    expect(parsePdfDate("D:20240131120000+01'00'")).toBe('2024-01-31T12:00:00+01:00');
    expect(parsePdfDate('D:20240131120000Z')).toBe('2024-01-31T12:00:00Z');
    expect(parsePdfDate('D:2024')).toBe('2024-01-01T00:00:00Z');
    expect(parsePdfDate('yesterday')).toBeNull();
    expect(parsePdfDate('D:20241341250000')).toBeNull();
    expect(parsePdfDate(42)).toBeNull();
  });
  it('bounds what a viewer frame reports', () => {
    expect(viewerDetailsFrom({ pages: 3, producer: 'Acme‮PDF\n', creator: 'x'.repeat(500), created: 'D:20240131120000Z', pdfVersion: '1.7', extra: 'ignored' })).toEqual({ pages: 3, producer: 'Acme PDF', creator: 'x'.repeat(200), created: '2024-01-31T12:00:00Z', pdfVersion: '1.7' });
    expect(viewerDetailsFrom({ pages: -1, producer: 7, created: 'nope' })).toEqual({});
    expect(viewerDetailsFrom(null)).toEqual({});
  });
});

describe('AttachmentDetailsButton', () => {
  it.each(['icons','labels','icons-labels'])('keeps an accessible name in %s presentation',async style=>{
    await loadSettings({fetcher:async()=>new Response(JSON.stringify({settings:{'reader.attachmentActionStyle':{value:style,source:'user',locked:false}}}))});
    render(()=><AttachmentDetailsButton details={details()}/>);
    const button=screen.getByRole('button',{name:'File details'});
    expect(button.textContent).toBe(style==='icons'?'':'File details');
    expect(button.querySelector('svg')!==null).toBe(style!=='labels');
  });

  it('is a labelled button with a tooltip that opens a modal dialog and returns focus on Escape', async () => {
    render(() => <AttachmentDetailsButton details={details()}/>);
    const button = screen.getByRole('button', { name: 'File details' });
    expect(button.getAttribute('title')).toBe('Show file details and SHA-256 checksum');
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('dialog')).toBeNull();
    button.focus();
    fireEvent.click(button);
    const dialog = await screen.findByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).not.toBeNull();
    expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)?.textContent).toBe('File details');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(dialog.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(button);
  });

  it('lists name, type, MIME and size, and shows a given SHA-256 checksum in groups with its one-line explanation', async () => {
    render(() => <AttachmentDetailsButton details={details()}/>);
    const dialog = await openDialog();
    const value = await screen.findByTestId('file-checksum-value');
    const text = dialog.textContent ?? '';
    for (const expected of ['Quarterly report.pdf', 'PDF document', 'application/pdf', '1.2 MB', '1,234,567 bytes', 'SHA-256 checksum', 'It does not show that the file is safe or who made it.', 'Compare with a published checksum']) expect(text).toContain(expected);
    expect(text).not.toMatch(/fingerprint/i);
    const groups = [...value.children].map(span => span.textContent);
    expect(groups).toHaveLength(8);
    expect(groups.join('')).toBe(DIGEST);
    expect(value.textContent).toBe(groupHex(DIGEST).join(' '));
    // It is a definition list: terms and values pair up.
    expect(dialog.querySelectorAll('dl > dt').length).toBe(dialog.querySelectorAll('dl > dd').length);
  });

  it('shows the PDF facts its viewer reported, and omits the ones it did not', async () => {
    render(() => <AttachmentDetailsButton details={details({ extra: { pages: 12, producer: 'Skia/PDF m120', created: '2024-01-31T12:00:00Z', pdfVersion: '1.4', passwordRequired: false } })}/>);
    const text = (await openDialog()).textContent ?? '';
    for (const expected of ['Pages', '12', 'Producer', 'Skia/PDF m120', 'Created', 'PDF version', '1.4', 'No password was asked for']) expect(text).toContain(expected);
    expect(text).not.toContain('Created with');
    cleanup();
    render(() => <AttachmentDetailsButton details={details({ extra: { pages: 1, passwordRequired: true } })}/>);
    expect((await openDialog()).textContent).toContain('A password was required to open it');
  });

  it('copies the file name and the checksum (plain hex, no spaces) and says so', async () => {
    const writeText = vi.fn(async (_text: string) => {});
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    render(() => <AttachmentDetailsButton details={details()}/>);
    const dialog = await openDialog();
    fireEvent.click(await screen.findByRole('button', { name: 'Copy checksum' }));
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith(DIGEST));
    await waitFor(() => expect(screen.getByTestId('file-checksum-note').textContent).toBe('Copied'));
    fireEvent.click(screen.getByRole('button', { name: 'Copy file name' }));
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith('Quarterly report.pdf'));
    await waitFor(() => expect(dialog.querySelector('.attachment-details__status')?.textContent).toBe('Copied to the clipboard.'));
  });

  it('reports a clipboard that refuses, and never calls a checksum that was not calculated "unavailable"', async () => {
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: vi.fn(async () => { throw new Error('denied'); }) } });
    render(() => <AttachmentDetailsButton details={details({ digest: null })}/>);
    const dialog = await openDialog();
    expect((await screen.findByTestId('file-checksum-needs-file')).textContent).toBe('Open or download the file to calculate its checksum.');
    expect(dialog.textContent).not.toMatch(/unavailable|secure browser/i);
    expect(screen.queryByRole('button', { name: 'Copy checksum' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Copy file name' }));
    await waitFor(() => expect(dialog.querySelector('.attachment-details__status')?.textContent).toBe('Could not copy to the clipboard.'));
  });

  it('calculates the checksum from the bytes it is given, only once the dialog is open', async () => {
    const slice = vi.fn((a: number, b: number) => ({ arrayBuffer: async () => BYTES.slice(a, b).buffer }));
    const blob = { size: BYTES.length, slice } as unknown as Blob;
    const cacheKey = { accountId: 'acct-1', blobId: 'part.2', size: BYTES.length };
    render(() => <AttachmentDetailsButton details={details({ digest: undefined, size: BYTES.length, blob, cacheKey })}/>);
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(slice).not.toHaveBeenCalled();
    await openDialog();
    expect(await shownValue()).toBe(await oracle(BYTES));
    expect(cachedDigest(cacheKey)).toBe(await oracle(BYTES));
    // Opening it again reads nothing.
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    slice.mockClear();
    await openDialog();
    expect(await shownValue()).toBe(await oracle(BYTES));
    expect(slice).not.toHaveBeenCalled();
  });

  it('keeps a checksum the caller brought for its cache key', async () => {
    const cacheKey = { accountId: 'acct-1', blobId: 'part.3', size: 1_234_567 };
    render(() => <AttachmentDetailsButton details={details({ cacheKey })}/>);
    await openDialog();
    expect(await shownValue()).toBe(DIGEST);
    expect(cachedDigest(cacheKey)).toBe(DIGEST);
  });

  it('stops a running calculation when the dialog closes', async () => {
    let signal: AbortSignal | undefined;
    const load = (s: AbortSignal): Promise<Blob> => { signal = s; return new Promise((_resolve, reject) => s.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))); };
    render(() => <AttachmentDetailsButton details={details({ digest: null, size: 1000, load })}/>);
    const dialog = await openDialog();
    await waitFor(() => expect(signal).toBeDefined());
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(signal!.aborted).toBe(true);
  });

  it('traps Tab inside the dialog and closes from its close button', async () => {
    render(() => <AttachmentDetailsButton details={details()}/>);
    const dialog = await openDialog();
    await screen.findByRole('button', { name: 'Copy checksum' });
    const focusable = [...dialog.querySelectorAll<HTMLElement>('button, input')];
    expect(focusable.length).toBeGreaterThanOrEqual(4);
    focusable.at(-1)!.focus();
    fireEvent.keyDown(dialog, { key: 'Tab' });
    expect(document.activeElement).toBe(focusable[0]);
    fireEvent.click(focusable[0]!.getAttribute('aria-label') === 'Close' ? focusable[0]! : screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('detailsWithLoad (what the preview toolbar hands the dialog)', () => {
  const POLICY_URL = 'https://mail.example/jmap/download/a/b/report.pdf?emailId=m1&download=true';

  it('adds nothing when the Download button is not offered', () => {
    const given = details({ digest: null });
    expect(detailsWithLoad(given, POLICY_URL, false)).toBe(given);
  });

  it('adds nothing when the caller already has the checksum, the bytes or its own loader', () => {
    for (const given of [details(), details({ digest: null, blob: fakeBlob(BYTES) }), details({ digest: null, load: async () => fakeBlob(BYTES) })]) expect(detailsWithLoad(given, POLICY_URL, true)).toBe(given);
  });

  it('adds nothing for an address it cannot fetch (a staged local attachment)', () => {
    const given = details({ digest: null });
    expect(detailsWithLoad(given, 'mw-local:abc', true)).toBe(given);
  });

  it('fetches exactly the download address, with the signal, and only on a click for a network address', async () => {
    const result = detailsWithLoad(details({ digest: null }), POLICY_URL, true);
    expect(result.autoLoad).toBe(false);
    const blob = fakeBlob(BYTES);
    apiFetchMock.mockResolvedValueOnce({ ok: true, status: 200, blob: async () => blob });
    const controller = new AbortController();
    expect(await result.load!(controller.signal)).toBe(blob);
    expect(apiFetchMock).toHaveBeenCalledTimes(1);
    expect(apiFetchMock).toHaveBeenCalledWith(POLICY_URL, { signal: controller.signal });
    apiFetchMock.mockResolvedValueOnce({ ok: false, status: 403, blob: async () => blob });
    await expect(result.load!(controller.signal)).rejects.toThrow('403');
  });

  it('lets bytes the page already holds (an object URL) follow the automatic limit', () => {
    expect(detailsWithLoad(details({ digest: null }), 'blob:https://mail.example/1234', true).autoLoad).toBe(true);
    expect(detailsWithLoad(details({ digest: null }), '/jmap/download/a/b/c?download=true', true).autoLoad).toBe(false);
  });
});

describe('AttachmentPreviewActions', () => {
  const POLICY_URL = 'https://mail.example/jmap/download/a/b/report.pdf?emailId=m1&download=true';
  const open = async (): Promise<HTMLElement> => { fireEvent.click(await screen.findByTestId('attachment-details-button')); return screen.findByRole('dialog'); };

  it('does not fetch anything for the checksum until the user presses the button, then shows it', async () => {
    apiFetchMock.mockResolvedValue({ ok: true, status: 200, blob: async () => fakeBlob(BYTES) });
    render(() => <AttachmentPreviewActions url={POLICY_URL} name="report.pdf" canDownload={true} details={details({ digest: null })}/>);
    const dialog = await open();
    const button = await screen.findByRole('button', { name: 'Download and calculate (1.2 MB)' });
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(apiFetchMock).not.toHaveBeenCalled();
    expect(dialog.textContent).not.toMatch(/unavailable/i);
    fireEvent.click(button);
    expect(await shownValue()).toBe(await oracle(BYTES));
    expect(apiFetchMock).toHaveBeenCalledTimes(1);
    expect(apiFetchMock.mock.calls[0]![0]).toBe(POLICY_URL);
  });

  it('offers no way to fetch the bytes when the file may not be downloaded', async () => {
    render(() => <AttachmentPreviewActions url={POLICY_URL} name="report.pdf" canDownload={false} details={details({ digest: null })}/>);
    const dialog = await open();
    expect((await screen.findByTestId('file-checksum-needs-file')).textContent).toBe('Open or download the file to calculate its checksum.');
    expect(dialog.querySelector('[data-testid="file-checksum"] button')).toBeNull();
    expect(apiFetchMock).not.toHaveBeenCalled();
  });
});
