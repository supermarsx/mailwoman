// The checksum manifest and the shared digest cache (files/hash/fileHash.ts):
// a rename or a change of order must not download the attachments again.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '../../api/http.ts';
import { cachedDigest, resetFileHashForTests } from '../../files/hash/fileHash.ts';
import { CHECKSUM_TEXT_SEPARATOR, attachmentHashManifest, type HashFile } from './outgoingExtras.ts';

vi.mock('../../api/http.ts', () => ({ apiFetch: vi.fn() }));
vi.mock('../../viewers/attachments.ts', () => ({ buildDownloadUrl: (_template: string, ref: { accountId: string; blobId: string }) => `/jmap/download/${ref.accountId}/${ref.blobId}` }));

const ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
const HELLO = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';
const HEAD = `${CHECKSUM_TEXT_SEPARATOR}\nSHA-256 checksums`;
const BODIES:Record<string, string> = { 'blob-abc': 'abc', 'blob-hello': 'hello' };
const file = (name: string, blobId: string, size: number): HashFile => ({ name, blobId, size, contentType: null });
const signal = (): AbortSignal => new AbortController().signal;

beforeEach(() => {
  resetFileHashForTests(() => null);
  vi.mocked(apiFetch).mockImplementation(async url => new Response(BODIES[String(url).split('/').pop()!] ?? ''));
});
afterEach(() => { vi.clearAllMocks(); resetFileHashForTests(); });

describe('attachment checksum manifest and the shared digest cache', () => {
  it('downloads nothing when the attachments are renamed and reordered', async () => {
    const first = await attachmentHashManifest([file('a.txt', 'blob-abc', 3), file('b.txt', 'blob-hello', 5)], '/t', 'acct', signal());
    expect(first).toBe(`${HEAD}\na.txt — ${ABC}\nb.txt — ${HELLO}`);
    expect(apiFetch).toHaveBeenCalledTimes(2);
    vi.mocked(apiFetch).mockClear();
    const second = await attachmentHashManifest([file('b.txt', 'blob-hello', 5), file('Résumé final.txt', 'blob-abc', 3)], '/t', 'acct', signal());
    expect(second).toBe(`${HEAD}\nb.txt — ${HELLO}\nRésumé final.txt — ${ABC}`);
    expect(apiFetch).not.toHaveBeenCalled();
  });
  it('keeps the digest in the shared service, not in a cache of its own', async () => {
    await attachmentHashManifest([file('a.txt', 'blob-abc', 3)], '/t', 'acct', signal());
    expect(cachedDigest({ accountId: 'acct', blobId: 'blob-abc', size: 3 })).toBe(ABC);
    resetFileHashForTests(() => null);
    await attachmentHashManifest([file('a.txt', 'blob-abc', 3)], '/t', 'acct', signal());
    expect(apiFetch).toHaveBeenCalledTimes(2);
  });
  it('reuses a digest only for the same account, blob id and size', async () => {
    await attachmentHashManifest([file('a.txt', 'blob-abc', 3)], '/t', 'acct', signal());
    expect(apiFetch).toHaveBeenCalledTimes(1);
    await attachmentHashManifest([file('a.txt', 'blob-abc', 3)], '/t', 'other-account', signal());
    expect(apiFetch).toHaveBeenCalledTimes(2);
    // Another declared size for the same blob id: read again, and refused because the bytes are 3 long.
    await expect(attachmentHashManifest([file('a.txt', 'blob-abc', 4)], '/t', 'acct', signal())).rejects.toThrow('size changed');
    expect(apiFetch).toHaveBeenCalledTimes(3);
  });
  it('always reads a file whose size is not known', async () => {
    await attachmentHashManifest([file('a.txt', 'blob-abc', 0)], '/t', 'acct', signal());
    await attachmentHashManifest([file('a.txt', 'blob-abc', 0)], '/t', 'acct', signal());
    expect(apiFetch).toHaveBeenCalledTimes(2);
  });
  it('still refuses a file over the limit when its digest is cached', async () => {
    await attachmentHashManifest([file('b.txt', 'blob-hello', 5)], '/t', 'acct', signal());
    await expect(attachmentHashManifest([file('b.txt', 'blob-hello', 5)], '/t', 'acct', signal(), 4)).rejects.toThrow('limit');
  });
  it('refuses on the declared length before reading the body', async () => {
    const cancel = vi.fn(async () => undefined), arrayBuffer = vi.fn();
    vi.mocked(apiFetch).mockResolvedValue({ ok: true, body: { cancel }, headers: new Headers({ 'content-length': '11' }), arrayBuffer } as unknown as Response);
    await expect(attachmentHashManifest([file('a.bin', 'blob-x', 0)], '/t', 'acct', signal(), 10)).rejects.toThrow('limit');
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(arrayBuffer).not.toHaveBeenCalled();
  });
  it('does not answer from the cache after cancellation', async () => {
    await attachmentHashManifest([file('a.txt', 'blob-abc', 3)], '/t', 'acct', signal());
    const controller = new AbortController();
    controller.abort();
    await expect(attachmentHashManifest([file('a.txt', 'blob-abc', 3)], '/t', 'acct', controller.signal)).rejects.toThrow();
  });
});
