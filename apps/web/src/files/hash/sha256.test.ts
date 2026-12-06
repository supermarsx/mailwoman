import { describe, expect, it } from 'vitest';
import { webcrypto } from 'node:crypto';
import { bitLengthWords, createSha256, sha256Hex } from './sha256.ts';

const ascii = (text: string): Uint8Array => Uint8Array.from(text, ch => ch.charCodeAt(0));
const hex = (bytes: ArrayBuffer): string => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
const oracle = async (bytes: Uint8Array): Promise<string> => hex(await webcrypto.subtle.digest('SHA-256', bytes));

/** Deterministic bytes (xorshift32), so a failure names a reproducible input. */
function pattern(length: number, seed: number): Uint8Array {
  const out = new Uint8Array(length);
  let x = seed | 1;
  for (let i = 0; i < length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; out[i] = x & 0xff; }
  return out;
}

describe('sha256: published vectors (FIPS 180-4 / NIST examples)', () => {
  it.each([
    ['', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
    ['abc', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
    ['abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq', '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1'],
    ['abcdefghbcdefghicdefghijdefghijkefghijklfghijklmghijklmnhijklmnoijklmnopjklmnopqklmnopqrlmnopqrsmnopqrstnopqrstu', 'cf5b16a778af8380036ce59e7b0492370b249b11e8f07a51afac45037afee9d1'],
  ])('hashes %j', (input, expected) => {
    expect(sha256Hex(ascii(input))).toBe(expected);
  });

  it('hashes one million "a", fed in uneven pieces', () => {
    const hasher = createSha256();
    const piece = new Uint8Array(7919).fill(0x61);
    let left = 1_000_000;
    while (left > 0) { const n = Math.min(left, piece.length); hasher.update(piece.subarray(0, n)); left -= n; }
    expect(hasher.digestHex()).toBe('cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0');
  });
});

describe('sha256: against WebCrypto', () => {
  it('agrees at the padding edges and around the block size', async () => {
    for (const length of [0, 1, 55, 56, 57, 63, 64, 65, 119, 120, 121, 127, 128, 129, 191, 192, 193]) {
      const input = pattern(length, 0x9e3779b9 + length);
      expect(sha256Hex(input), `length ${length}`).toBe(await oracle(input));
    }
  });

  it('agrees on 300 pseudo-random inputs of 0 to 70,000 bytes', async () => {
    let x = 0x2545f491;
    for (let i = 0; i < 300; i++) {
      x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
      const length = i < 4 ? i : (x >>> 0) % 70_001;
      const input = pattern(length, x);
      expect(sha256Hex(input), `input ${i}, length ${length}`).toBe(await oracle(input));
    }
  });

  it('gives the same digest for every split point of a 200-byte input', async () => {
    const input = pattern(200, 7);
    const expected = await oracle(input);
    for (let split = 0; split <= 200; split++) {
      const hasher = createSha256();
      hasher.update(input.subarray(0, split));
      hasher.update(input.subarray(split));
      expect(hasher.digestHex(), `split at ${split}`).toBe(expected);
    }
  });

  it('gives the same digest for a multi-chunk split with empty and one-byte pieces', async () => {
    const input = pattern(10_000, 99);
    const hasher = createSha256();
    const sizes = [0, 1, 63, 1, 0, 64, 65, 127, 129, 1000, 3, 4096];
    let offset = 0;
    for (let i = 0; offset < input.length; i++) {
      const n = Math.min(sizes[i % sizes.length]!, input.length - offset);
      hasher.update(input.subarray(offset, offset + n));
      offset += n;
    }
    expect(hasher.digestHex()).toBe(await oracle(input));
  });

  it('reads a view with a byte offset, not its whole buffer', async () => {
    const backing = pattern(4096, 5);
    const view = new Uint8Array(backing.buffer, 100, 1000);
    expect(sha256Hex(view)).toBe(await oracle(view));
  });

  it('can report a digest and then take more input', async () => {
    const input = pattern(300, 11);
    const hasher = createSha256();
    hasher.update(input.subarray(0, 100));
    expect(hasher.digestHex()).toBe(await oracle(input.subarray(0, 100)));
    expect(hasher.digestHex()).toBe(await oracle(input.subarray(0, 100)));
    hasher.update(input.subarray(100));
    expect(hasher.digestHex()).toBe(await oracle(input));
  });
});

describe('sha256: length counter', () => {
  it('splits the bit length into two 32-bit words', () => {
    expect(bitLengthWords(0)).toEqual([0, 0]);
    expect(bitLengthWords(3)).toEqual([0, 24]);
    expect(bitLengthWords(0x1fffffff)).toEqual([0, 0xfffffff8]);
    // 512 MiB is 2^32 bits: the first length that needs the high word.
    expect(bitLengthWords(0x20000000)).toEqual([1, 0]);
    expect(bitLengthWords(2 ** 32 + 5)).toEqual([8, 40]);
    expect(bitLengthWords(2 ** 40)).toEqual([2048, 0]);
  });
});
