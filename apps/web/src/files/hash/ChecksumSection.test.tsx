import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
import { webcrypto } from 'node:crypto';
import { ChecksumSection } from './ChecksumSection.tsx';
import { cachedDigest, resetFileHashForTests, seedDigest, type HashKey } from './fileHash.ts';

const MIB = 1024 * 1024;
const hexOf = (bytes: ArrayBuffer): string => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
const oracle = async (bytes: Uint8Array): Promise<string> => hexOf(await webcrypto.subtle.digest('SHA-256', bytes));
const BYTES = Uint8Array.from({ length: 5000 }, (_, i) => (i * 31 + 7) & 0xff);
const KEY: HashKey = { accountId: 'acct-1', blobId: 'blob-1', size: BYTES.length };

/** A Blob stand-in that records its reads; with `gated` every read waits for `release()`. */
function fakeBlob(bytes: Uint8Array, options: { size?: number; gated?: boolean; fail?: boolean } = {}) {
  let release: () => void = () => {};
  const gate = options.gated ? new Promise<void>((resolve) => { release = resolve; }) : Promise.resolve();
  const reads: number[] = [];
  const control = { fail: options.fail === true };
  const blob = {
    size: options.size ?? bytes.length,
    slice(start: number, end: number) {
      reads.push(start);
      return { arrayBuffer: async () => { await gate; if (control.fail) throw new Error('read failed'); return bytes.slice(start, end).buffer; } };
    },
  } as unknown as Blob;
  return { blob, reads, release: () => release(), control };
}

const section = (): HTMLElement => screen.getByTestId('file-checksum');
const shownValue = (): string => [...screen.getByTestId('file-checksum-value').children].map(el => el.textContent).join('');
const result = (): HTMLElement | null => screen.queryByTestId('file-checksum-result');
const paste = (text: string): void => { fireEvent.input(screen.getByLabelText('Compare with a published checksum'), { target: { value: text } }); };

beforeEach(() => resetFileHashForTests(() => null));
afterEach(() => { cleanup(); resetFileHashForTests(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('ChecksumSection', () => {
  it('names the block, explains it in one line, and asks for the file when it has neither bytes nor a way to get them', () => {
    render(() => <ChecksumSection size={1234}/>);
    expect(screen.getByRole('heading', { level: 4, name: 'SHA-256 checksum' })).toBeTruthy();
    expect(section().getAttribute('aria-labelledby')).toBe(screen.getByRole('heading').id);
    expect(section().textContent).toContain('It does not show that the file is safe or who made it.');
    expect(screen.getByTestId('file-checksum-needs-file').textContent).toBe('Open or download the file to calculate its checksum.');
    expect(section().textContent).not.toMatch(/unavailable/i);
    expect(section().querySelectorAll('button')).toHaveLength(0);
    cleanup();
    render(() => <ChecksumSection size={1} headingLevel={3}/>);
    expect(screen.getByRole('heading', { level: 3, name: 'SHA-256 checksum' })).toBeTruthy();
  });

  it('calculates by itself for bytes in hand, shows 8 groups of 8 and keeps the result for the key', async () => {
    const source = fakeBlob(BYTES);
    render(() => <ChecksumSection size={BYTES.length} blob={source.blob} cacheKey={KEY}/>);
    await waitFor(() => expect(section().dataset['state']).toBe('done'));
    const value = screen.getByTestId('file-checksum-value');
    expect(value.children).toHaveLength(8);
    expect(shownValue()).toBe(await oracle(BYTES));
    expect(value.getAttribute('dir')).toBe('ltr');
    expect(screen.getByTestId('file-checksum-note').textContent).toBe('Checksum ready');
    expect(cachedDigest(KEY)).toBe(shownValue());
  });

  it('shows a known or cached checksum at once, without reading the file', async () => {
    const digest = await oracle(BYTES);
    const source = fakeBlob(BYTES);
    render(() => <ChecksumSection size={BYTES.length} blob={source.blob} digest={digest}/>);
    expect(shownValue()).toBe(digest);
    cleanup();
    seedDigest(KEY, digest);
    render(() => <ChecksumSection size={BYTES.length} blob={source.blob} cacheKey={KEY}/>);
    expect(shownValue()).toBe(digest);
    expect(source.reads).toHaveLength(0);
    cleanup();
    // A digest that is not 64 lowercase hex characters is not shown as one.
    render(() => <ChecksumSection size={BYTES.length} digest="not-a-digest"/>);
    expect(screen.queryByTestId('file-checksum-value')).toBeNull();
  });

  it('waits for a click above the automatic limit, shows progress with Cancel, and Cancel stops the read', async () => {
    const source = fakeBlob(BYTES, { size: 65 * MIB, gated: true });
    render(() => <ChecksumSection size={65 * MIB} blob={source.blob}/>);
    await Promise.resolve();
    expect(section().dataset['state']).toBe('idle');
    expect(source.reads).toHaveLength(0);
    const calculate = screen.getByRole('button', { name: 'Calculate' });
    calculate.focus();
    fireEvent.click(calculate);
    const cancel = await screen.findByRole('button', { name: 'Cancel' });
    await waitFor(() => expect(document.activeElement).toBe(cancel));
    const bar = screen.getByRole('progressbar', { name: 'Checksum calculation progress' });
    expect(bar.getAttribute('max')).toBe(String(65 * MIB));
    expect(screen.getByTestId('file-checksum-progress').textContent).toBe('0 bytes of 65 MB');
    expect(screen.getByTestId('file-checksum-note').textContent).toBe('Calculating checksum');
    await waitFor(() => expect(source.reads).toHaveLength(1));
    fireEvent.click(cancel);
    const again = await screen.findByRole('button', { name: 'Calculate' });
    await waitFor(() => expect(document.activeElement).toBe(again));
    expect(screen.queryByRole('progressbar')).toBeNull();
    source.release();
    await new Promise(resolve => setTimeout(resolve, 30));
    expect(source.reads).toHaveLength(1);
    expect(section().dataset['state']).toBe('idle');
  });

  it('fetches small files by itself, and larger ones only behind a button that names the size', async () => {
    const small = vi.fn(async (_signal: AbortSignal) => fakeBlob(BYTES).blob);
    render(() => <ChecksumSection size={BYTES.length} load={small}/>);
    await waitFor(() => expect(section().dataset['state']).toBe('done'));
    expect(small).toHaveBeenCalledTimes(1);
    expect(shownValue()).toBe(await oracle(BYTES));
    cleanup();

    const large = vi.fn(async (_signal: AbortSignal) => fakeBlob(BYTES).blob);
    render(() => <ChecksumSection size={48 * MIB} load={large}/>);
    await Promise.resolve();
    expect(large).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Download and calculate (48 MB)' }));
    await waitFor(() => expect(section().dataset['state']).toBe('done'));
    expect(large).toHaveBeenCalledTimes(1);
    expect(shownValue()).toBe(await oracle(BYTES));
    cleanup();

    const manual = vi.fn(async (_signal: AbortSignal) => fakeBlob(BYTES).blob);
    render(() => <ChecksumSection size={BYTES.length} load={manual} autoLoad={false} loadLabelBytes={2 * MIB}/>);
    await Promise.resolve();
    expect(manual).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Download and calculate (2 MB)' })).toBeTruthy();
  });

  it('aborts the fetch when Cancel is pressed during the download, and when the block is removed', async () => {
    const signals: AbortSignal[] = [];
    const never = (signal: AbortSignal): Promise<Blob> => { signals.push(signal); return new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))); };
    render(() => <ChecksumSection size={BYTES.length} load={never}/>);
    await waitFor(() => expect(signals).toHaveLength(1));
    expect(screen.getByTestId('file-checksum-progress').textContent).toBe('Downloading the file…');
    expect(screen.getByRole('progressbar').hasAttribute('value')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(signals[0]!.aborted).toBe(true);
    await waitFor(() => expect(section().dataset['state']).toBe('idle'));
    // Cancelled, so it does not start again by itself.
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(signals).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /^Download and calculate/ }));
    await waitFor(() => expect(signals).toHaveLength(2));
    cleanup();
    expect(signals[1]!.aborted).toBe(true);
  });

  it('reports a file that cannot be read and offers Retry', async () => {
    const source = fakeBlob(BYTES, { fail: true });
    render(() => <ChecksumSection size={BYTES.length} blob={source.blob}/>);
    expect((await screen.findByRole('alert')).textContent).toBe('Could not read the file to calculate the checksum.');
    expect(screen.queryByTestId('file-checksum-value')).toBeNull();
    source.control.fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(section().dataset['state']).toBe('done'));
    expect(shownValue()).toBe(await oracle(BYTES));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('copies the 64 lowercase characters without spaces and says so', async () => {
    const digest = await oracle(BYTES);
    const writeText = vi.fn(async (_text: string) => {});
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    render(() => <ChecksumSection size={BYTES.length} digest={digest}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Copy checksum' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(digest));
    await waitFor(() => expect(screen.getByTestId('file-checksum-note').textContent).toBe('Copied'));
    writeText.mockRejectedValueOnce(new Error('denied'));
    fireEvent.click(screen.getByRole('button', { name: 'Copy checksum' }));
    await waitFor(() => expect(screen.getByTestId('file-checksum-note').textContent).toBe('Could not copy to the clipboard.'));
  });

  it('answers a pasted checksum with a plain match or no match, in one status region', async () => {
    const digest = await oracle(BYTES);
    render(() => <ChecksumSection size={BYTES.length} digest={digest}/>);
    expect(result()).toBeNull();
    const status = section().querySelectorAll('[role="status"]');
    expect(status).toHaveLength(1);
    const input = screen.getByLabelText('Compare with a published checksum');
    expect(input.getAttribute('aria-describedby')).toBe(status[0]!.id);
    for (const [name, value] of [['autocomplete', 'off'], ['spellcheck', 'false'], ['dir', 'ltr'], ['inputmode', 'text']] as const) expect(input.getAttribute(name)).toBe(value);

    paste(`${digest.toUpperCase()}  setup.exe`);
    expect(result()!.dataset['result']).toBe('match');
    expect(result()!.textContent).toBe('Match. This file has exactly the published bytes.');
    expect(result()!.querySelector('svg')).not.toBeNull();
    expect(status[0]!.contains(result())).toBe(true);
    expect(section().querySelector('[data-differs]')).toBeNull();

    const other = `${digest.slice(0, 16)}${digest[16] === '0' ? '1' : '0'}${digest.slice(17)}`;
    paste(other);
    expect(result()!.dataset['result']).toBe('mismatch');
    expect(result()!.textContent).toBe('No match. This file differs from the published checksum.');
    expect(result()!.querySelector('svg')).not.toBeNull();
    // The first differing group (the third) is marked in both values.
    const marked = [...section().querySelectorAll('[data-differs]')];
    expect(marked.map(el => el.textContent)).toEqual([digest.slice(16, 24), other.slice(16, 24)]);
    expect(screen.getByTestId('file-checksum-value').children[2]).toBe(marked[0]);
    expect(screen.getByTestId('file-checksum-published').children[2]).toBe(marked[1]);
    expect(shownValue()).toBe(digest);
  });

  it('gives no verdict for incomplete, other-algorithm and unreadable input', async () => {
    const digest = await oracle(BYTES);
    render(() => <ChecksumSection size={BYTES.length} digest={digest}/>);
    paste(digest.slice(0, 39));
    expect(result()!.textContent).toBe('Incomplete: 39 of 64 characters.');
    paste(digest.slice(0, 40));
    expect(result()!.textContent).toBe('This value has the length of SHA-1, not SHA-256. Only SHA-256 is compared here.');
    paste(digest.slice(0, 32));
    expect(result()!.textContent).toContain('MD5');
    paste(digest + digest);
    expect(result()!.textContent).toContain('SHA-512');
    paste('hello');
    expect(result()!.textContent).toBe('Not a SHA-256 value.');
    expect(section().querySelector('[data-differs]')).toBeNull();
    paste('');
    expect(result()).toBeNull();
  });

  it('keeps a value pasted before the checksum exists and gives the verdict when it is ready', async () => {
    const digest = await oracle(BYTES);
    const source = fakeBlob(BYTES, { gated: true });
    render(() => <ChecksumSection size={BYTES.length} blob={source.blob}/>);
    paste(digest);
    expect(result()!.dataset['result']).toBe('waiting');
    expect(result()!.textContent).toBe('The result appears when the checksum has been calculated.');
    source.release();
    await waitFor(() => expect(result()!.dataset['result']).toBe('match'));
    expect((screen.getByLabelText('Compare with a published checksum') as HTMLInputElement).value).toBe(digest);
    // The verdict is the announcement; "Checksum ready" is not added to it.
    expect(screen.queryByTestId('file-checksum-note')).toBeNull();
  });

  it('starts when the bytes arrive after the block was shown', async () => {
    const { createSignal } = await import('solid-js');
    const [blob, setBlob] = createSignal<Blob>();
    render(() => <ChecksumSection size={BYTES.length} blob={blob()}/>);
    expect(screen.getByTestId('file-checksum-needs-file')).toBeTruthy();
    setBlob(fakeBlob(BYTES).blob);
    await waitFor(() => expect(section().dataset['state']).toBe('done'));
    expect(shownValue()).toBe(await oracle(BYTES));
  });
});
