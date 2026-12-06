// @vitest-environment node
// Node's own Blob is used here: it can be read back (`arrayBuffer`) and can be a part of another Blob.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildZip, buildZipFromBlobs, crc32, crc32OfBlob, crc32Update, ZIP_FORMAT_MAX_BYTES, ZIP_FORMAT_MAX_ENTRIES, type ZipBlobEntry, type ZipEntry } from './zipStore.ts';

const enc = new TextEncoder();
const bytesOf = async (blob: Blob): Promise<Uint8Array> => new Uint8Array(await blob.arrayBuffer());
const sample = (): ZipEntry[] => [
  { name: 'a.txt', data: enc.encode('hello') },
  { name: 'dir/Résumé final.pdf', data: new Uint8Array([0, 1, 2, 3, 255]) },
  { name: 'empty', data: new Uint8Array(0) },
];
function pattern(length: number): Uint8Array {
  const out = new Uint8Array(length);
  let x = 7;
  for (let i = 0; i < length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; out[i] = x & 0xff; }
  return out;
}
/** Reads the archive back: names, sizes, CRCs and data of every entry, through the central directory. */
function readZip(zip: Uint8Array): { name: string; crc: number; data: Uint8Array }[] {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  const end = zip.length - 22;
  expect(view.getUint32(end, true)).toBe(0x06054b50);
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const out: { name: string; crc: number; data: Uint8Array }[] = [];
  for (let i = 0; i < count; i++) {
    expect(view.getUint32(at, true)).toBe(0x02014b50);
    const crc = view.getUint32(at + 16, true), size = view.getUint32(at + 24, true), nameLength = view.getUint16(at + 28, true), local = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(zip.subarray(at + 46, at + 46 + nameLength));
    expect(view.getUint32(local, true)).toBe(0x04034b50);
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    out.push({ name, crc, data: zip.subarray(start, start + size) });
    at += 46 + nameLength;
  }
  return out;
}

describe('crc32', () => {
  it('matches the standard check value', () => {
    expect(crc32(enc.encode('123456789'))).toBe(0xcbf43926);
    expect(crc32(new Uint8Array(0))).toBe(0);
  });
  it('gives the same value when the bytes arrive in pieces', () => {
    const data = pattern(100_000);
    for (const cuts of [[0], [1], [50_000], [1, 2, 3, 99_999], [33_333, 66_666]]) {
      let crc = 0, from = 0;
      for (const cut of [...cuts, data.length]) { crc = crc32Update(crc, data.subarray(from, cut)); from = cut; }
      expect(crc).toBe(crc32(data));
    }
  });
  it('reads a Blob in slices no larger than the chunk and gives the same value', async () => {
    const data = pattern(10_000);
    const sizes: number[] = [];
    const blob = { size: data.length, slice: (a: number, b: number) => ({ arrayBuffer: async () => { sizes.push(b - a); return data.slice(a, b).buffer; } }) } as unknown as Blob;
    expect(await crc32OfBlob(blob, undefined, 4096)).toBe(crc32(data));
    expect(sizes).toEqual([4096, 4096, 1808]);
    expect(await crc32OfBlob(new Blob([data as BlobPart]))).toBe(crc32(data));
    expect(await crc32OfBlob(new Blob([]))).toBe(0);
  });
  it('stops reading when the signal fires', async () => {
    const controller = new AbortController();
    let reads = 0;
    const blob = { size: 30, slice: () => ({ arrayBuffer: async () => { reads++; controller.abort(); return new ArrayBuffer(10); } }) } as unknown as Blob;
    await expect(crc32OfBlob(blob, controller.signal, 10)).rejects.toMatchObject({ name: 'AbortError' });
    expect(reads).toBe(1);
  });
});

describe('buildZip', () => {
  it('writes the same bytes as before the Blob entry point was added', async () => {
    const zip = await bytesOf(buildZip(sample()));
    expect(zip.length).toBe(324);
    // Recorded from the writer at 4525eceed, before this file existed.
    expect(createHash('sha256').update(zip).digest('hex')).toBe('3a1bda9633efe69cf1ca0f0edacf89ec3939de2de36925c3c39c44e9c294b3a0');
  });
  it('can be read back entry by entry', async () => {
    const entries = readZip(await bytesOf(buildZip(sample())));
    expect(entries.map(entry => entry.name)).toEqual(['a.txt', 'dir/Résumé final.pdf', 'empty']);
    expect(new TextDecoder().decode(entries[0]!.data)).toBe('hello');
    expect([...entries[1]!.data]).toEqual([0, 1, 2, 3, 255]);
    for (const entry of entries) expect(entry.crc).toBe(crc32(entry.data));
  });
  it('refuses more entries than the 16-bit count holds, and accepts exactly that many', () => {
    const empty = new Uint8Array(0);
    const entries = Array.from({ length: ZIP_FORMAT_MAX_ENTRIES + 1 }, (_, i) => ({ name: `${i}`, data: empty }));
    expect(() => buildZip(entries)).toThrow(RangeError);
    expect(buildZip(entries.slice(0, ZIP_FORMAT_MAX_ENTRIES)).size).toBeGreaterThan(0);
  });
  it('refuses 4 GiB before reading a byte', () => {
    // A stand-in with a faked length: indexing it would throw, so the guard must run before the CRC.
    const huge = new Proxy({ length: ZIP_FORMAT_MAX_BYTES + 1 }, { get: (target, key) => { if (key === 'length') return target.length; throw new Error('read'); } }) as unknown as Uint8Array;
    expect(() => buildZip([{ name: 'huge.bin', data: huge }])).toThrow(RangeError);
  });
});

describe('buildZipFromBlobs', () => {
  it('writes exactly what buildZip writes for the same input', async () => {
    const entries = [...sample(), { name: 'big.bin', data: pattern(300_000) }];
    const fromBlobs: ZipBlobEntry[] = [];
    for (const entry of entries) { const blob = new Blob([entry.data as BlobPart]); fromBlobs.push({ name: entry.name, blob, crc: await crc32OfBlob(blob, undefined, 65_536) }); }
    const a = await bytesOf(buildZip(entries)), b = await bytesOf(buildZipFromBlobs(fromBlobs));
    expect(b.length).toBe(a.length);
    expect(Buffer.from(b).equals(Buffer.from(a))).toBe(true);
  });
  it('refuses a file or a total of 4 GiB (sizes faked) and too many entries, without reading', () => {
    const fake = (size: number): Blob => new Proxy({ size }, { get: (target, key) => { if (key === 'size') return target.size; throw new Error('read'); } }) as unknown as Blob;
    expect(() => buildZipFromBlobs([{ name: 'a', blob: fake(ZIP_FORMAT_MAX_BYTES + 1), crc: 0 }])).toThrow(RangeError);
    expect(() => buildZipFromBlobs([{ name: 'a', blob: fake(3 * 1024 ** 3), crc: 0 }, { name: 'b', blob: fake(2 * 1024 ** 3), crc: 0 }])).toThrow(RangeError);
    const small = new Blob([]);
    expect(() => buildZipFromBlobs(Array.from({ length: ZIP_FORMAT_MAX_ENTRIES + 1 }, (_, i) => ({ name: `${i}`, blob: small, crc: 0 })))).toThrow(RangeError);
  });
});
