import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AttachmentPolicy } from '../../../api/attachmentPolicy.ts';
import { apiFetch } from '../../../api/http.ts';
import { readLocalAttachment } from '../../../viewers/attachments.ts';
import * as facts from './facts.ts';
import { HEAD_BYTES, blobKind, imageDimensions, inspectBlob, loadBlob, policyVerdict, sniffType, typeMismatch } from './facts.ts';

vi.mock('../../../api/http.ts', () => ({ apiFetch: vi.fn() }));
vi.mock('../../../api/transport.ts', () => ({ transportBase: () => '' }));
vi.mock('../../../viewers/attachments.ts', () => ({
  buildDownloadUrl: (_template: string, ref: { accountId: string; blobId: string }) => `https://mail.example/jmap/download/${ref.accountId}/${ref.blobId}`,
  readLocalAttachment: vi.fn(),
}));
vi.mock('../../../files/hash/fileHash.ts', () => ({ hashBlob: vi.fn() }));
afterEach(() => { vi.resetAllMocks(); });

const bytes = (...values: number[]): Uint8Array => new Uint8Array(values);
const ascii = (text: string): number[] => [...text].map(letter => letter.charCodeAt(0));
const pad = (head: number[], length: number): Uint8Array => { const out = new Uint8Array(length); out.set(head); return out; };
/** A complete 1×1 PNG file. */
const PNG_1X1 = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='), letter => letter.charCodeAt(0));
const policy = (over: Partial<AttachmentPolicy> = {}): AttachmentPolicy => ({
  previewAllowed: true, downloadAllowed: true, maxBytes: 0, allowedExtensions: [], blockedExtensions: [], warnExtensions: [],
  allowedMimeTypes: [], blockedMimeTypes: [], warnMimeTypes: [], ...over,
});
/** Stands in for a Blob (jsdom's has no `arrayBuffer`) and records what was read. */
function fakeBlob(data: Uint8Array): { blob: Blob; reads: [number, number][] } {
  const reads: [number, number][] = [];
  const blob = { size: data.length, slice: (a: number, b: number) => ({ arrayBuffer: async () => { reads.push([a, b]); return data.slice(a, b).buffer; } }) } as unknown as Blob;
  return { blob, reads };
}

describe('sniffType', () => {
  it.each([
    ['pdf', bytes(...ascii('%PDF-1.7\n'))],
    ['png', PNG_1X1],
    ['jpeg', bytes(0xff, 0xd8, 0xff, 0xe0, 0, 16)],
    ['gif', bytes(...ascii('GIF89a'), 1, 0, 1, 0)],
    ['gif', bytes(...ascii('GIF87a'), 1, 0, 1, 0)],
    ['webp', bytes(...ascii('RIFF'), 0, 0, 0, 0, ...ascii('WEBPVP8 '))],
    ['zip', bytes(0x50, 0x4b, 3, 4, 20, 0)],
    ['zip', bytes(0x50, 0x4b, 5, 6, 0, 0)],
    ['gzip', bytes(0x1f, 0x8b, 8, 0)],
    ['exe', bytes(0x4d, 0x5a, 0x90, 0)],
  ] as const)('recognises %s', (type, data) => {
    expect(sniffType(data)).toBe(type);
  });
  it.each([
    [bytes()], [bytes(0x25, 0x50, 0x44)], [bytes(...ascii('plain text'))], [bytes(...ascii('GIF88a'))],
    [bytes(...ascii('RIFF'), 0, 0, 0, 0, ...ascii('WAVE'))], [bytes(0x50, 0x4b, 7, 8)], [bytes(0xff, 0xd8)],
  ])('names nothing for %j', (data) => {
    expect(sniffType(data)).toBeNull();
  });
});

describe('typeMismatch', () => {
  it('is false when the bytes are what the extension says', () => {
    expect(typeMismatch('a.pdf', 'pdf')).toBe(false);
    expect(typeMismatch('photo.JPG', 'jpeg')).toBe(false);
    expect(typeMismatch('report.docx', 'zip')).toBe(false);
    expect(typeMismatch('logs.tgz', 'gzip')).toBe(false);
    expect(typeMismatch('setup.exe', 'exe')).toBe(false);
  });
  it('is true when the extension names another detected type', () => {
    expect(typeMismatch('invoice.pdf', 'exe')).toBe(true);
    expect(typeMismatch('photo.png', 'jpeg')).toBe(true);
    expect(typeMismatch('report.docx', 'pdf')).toBe(true);
  });
  it('is true for a Windows executable under any other extension, and silent otherwise', () => {
    expect(typeMismatch('notes.txt', 'exe')).toBe(true);
    expect(typeMismatch('README', 'exe')).toBe(true);
    expect(typeMismatch('bundle.xpi', 'zip')).toBe(false);
    expect(typeMismatch('notes.txt', null)).toBe(false);
    expect(typeMismatch('a.pdf', null)).toBe(false);
  });
});

describe('imageDimensions', () => {
  it('reads a 1×1 PNG', () => {
    expect(imageDimensions(PNG_1X1)).toEqual({ width: 1, height: 1 });
  });
  it('reads a PNG header with larger sizes and refuses a cut one', () => {
    const head = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, ...ascii('IHDR'), 0, 0, 0x07, 0x80, 0, 0, 0x04, 0x38];
    expect(imageDimensions(bytes(...head))).toEqual({ width: 1920, height: 1080 });
    expect(imageDimensions(bytes(...head.slice(0, 20)))).toBeNull();
  });
  it('reads a GIF', () => {
    expect(imageDimensions(bytes(...ascii('GIF89a'), 0x40, 0x01, 0xf0, 0x00))).toEqual({ width: 320, height: 240 });
  });
  it('reads a JPEG whose frame header follows other segments', () => {
    const app0 = [0xff, 0xe0, 0, 4, 0x4a, 0x46];
    const table = [0xff, 0xc4, 0, 4, 1, 2];
    const frame = [0xff, 0xc2, 0, 17, 8, 0x02, 0x58, 0x03, 0x20, 3, 0, 0, 0];
    expect(imageDimensions(bytes(0xff, 0xd8, ...app0, ...table, 0xff, ...frame))).toEqual({ width: 800, height: 600 });
    expect(imageDimensions(bytes(0xff, 0xd8, ...app0))).toBeNull();
    expect(imageDimensions(bytes(0xff, 0xd8, 0xff, 0xda, 0, 2, 0, 0, 0, 0, 0))).toBeNull();
  });
  it('reads the three WebP forms', () => {
    const riff = [...ascii('RIFF'), 0, 0, 0, 0, ...ascii('WEBP')];
    expect(imageDimensions(pad([...riff, ...ascii('VP8X'), 10, 0, 0, 0, 0, 0, 0, 0, 0x1f, 0x03, 0, 0x57, 0x02, 0], 30))).toEqual({ width: 800, height: 600 });
    expect(imageDimensions(pad([...riff, ...ascii('VP8 '), 0, 0, 0, 0, 0, 0, 0, 0x9d, 0x01, 0x2a, 0x20, 0x03, 0x58, 0x02], 30))).toEqual({ width: 800, height: 600 });
    // VP8L: 14 bits of width-1 (799) then 14 bits of height-1 (599), little-endian.
    const packed = 799 | (599 << 14);
    expect(imageDimensions(pad([...riff, ...ascii('VP8L'), 0, 0, 0, 0, 0x2f, packed & 0xff, (packed >> 8) & 0xff, (packed >> 16) & 0xff, (packed >> 24) & 0xff], 30))).toEqual({ width: 800, height: 600 });
  });
  it('has nothing for other types', () => {
    expect(imageDimensions(bytes(...ascii('%PDF-1.7')))).toBeNull();
    expect(imageDimensions(bytes())).toBeNull();
  });
});

describe('inspectBlob', () => {
  it('reads only the head of the file and reports type, mismatch and size', async () => {
    const data = pad([...PNG_1X1], HEAD_BYTES + 5000);
    const { blob, reads } = fakeBlob(data);
    expect(await inspectBlob(blob, 'picture.jpg')).toEqual({ detected: 'png', mismatch: true, dimensions: { width: 1, height: 1 } });
    expect(reads).toEqual([[0, HEAD_BYTES]]);
  });
  it('reports nothing for an unrecognised file', async () => {
    expect(await inspectBlob(fakeBlob(bytes(...ascii('hello'))).blob, 'hello.txt')).toEqual({ detected: null, mismatch: false, dimensions: null });
  });
  it('does not read after an abort', async () => {
    const controller = new AbortController();
    controller.abort();
    const { blob, reads } = fakeBlob(PNG_1X1);
    await expect(inspectBlob(blob, 'a.png', controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
    expect(reads).toEqual([]);
  });
});

describe('where the bytes are', () => {
  it('tells a staged file from a server blob', () => {
    expect(blobKind('mw-local:1234')).toBe('local');
    expect(blobKind('Uabc')).toBe('server');
    expect(blobKind('x-mw-local:1')).toBe('server');
  });
  it('reads a staged file from this device', async () => {
    const staged = new Blob(['x']);
    vi.mocked(readLocalAttachment).mockResolvedValue(staged);
    expect(await loadBlob({ blobId: 'mw-local:1', name: 'a', contentType: null }, { accountId: 'acct', downloadUrl: '/t' })).toBe(staged);
    expect(apiFetch).not.toHaveBeenCalled();
  });
  it('fetches a server blob through the save-to-disk URL and passes the signal', async () => {
    const response = { ok: true, status: 200, blob: async () => 'the blob' } as unknown as Response;
    vi.mocked(apiFetch).mockResolvedValue(response);
    const signal = new AbortController().signal;
    expect(await loadBlob({ blobId: 'B1', name: 'a.pdf', contentType: 'application/pdf' }, { accountId: 'acct', downloadUrl: '/t' }, signal)).toBe('the blob');
    expect(apiFetch).toHaveBeenCalledWith('https://mail.example/jmap/download/acct/B1?download=true', { credentials: 'same-origin', signal });
  });
  it('rejects on a refusal, without an account, and when aborted', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ ok: false, status: 403 } as Response);
    const row = { blobId: 'B1', name: 'a', contentType: null };
    await expect(loadBlob(row, { accountId: 'acct', downloadUrl: '/t' })).rejects.toThrow('403');
    await expect(loadBlob(row, { accountId: null, downloadUrl: '/t' })).rejects.toThrow('unavailable');
    await expect(loadBlob(row, { accountId: 'acct', downloadUrl: null })).rejects.toThrow('unavailable');
    const controller = new AbortController();
    controller.abort();
    await expect(loadBlob(row, { accountId: 'acct', downloadUrl: '/t' }, controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
    expect(apiFetch).toHaveBeenCalledTimes(1);
  });
});

describe('policyVerdict', () => {
  it('reports allowed, flagged, blocked, and unknown without a policy', () => {
    const rules = policy({ blockedExtensions: ['exe'], warnExtensions: ['js'], maxBytes: 100 });
    expect(policyVerdict(rules, { name: 'a.txt', size: 5, contentType: 'text/plain' })).toBe('allowed');
    expect(policyVerdict(rules, { name: 'a.js', size: 5, contentType: null })).toBe('flagged');
    expect(policyVerdict(rules, { name: 'a.exe', size: 5, contentType: null })).toBe('blocked');
    expect(policyVerdict(rules, { name: 'a.txt', size: 101, contentType: null })).toBe('blocked');
    expect(policyVerdict(null, { name: 'a.exe', size: 5, contentType: null })).toBe('unknown');
    expect(policyVerdict(undefined, { name: 'a.exe', size: 5, contentType: null })).toBe('unknown');
  });
});

describe('hashing', () => {
  it('is the shared service, not a second implementation', async () => {
    const shared = await import('../../../files/hash/fileHash.ts');
    expect(facts.hashBlob).toBe(shared.hashBlob);
  });
});
