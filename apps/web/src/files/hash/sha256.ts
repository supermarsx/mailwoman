// Incremental SHA-256 (FIPS 180-4) in plain TypeScript, with no imports.
//
// WebCrypto's `crypto.subtle.digest` takes the whole input as one buffer, so a
// file has to be in memory twice to be hashed with it and nothing can report
// progress or stop half-way. This module takes the input in pieces of any size,
// split at any offset, and keeps 64 bytes of pending input plus the 64-word
// message schedule. `crypto.subtle` stays the oracle in sha256.test.ts.

const K = new Int32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const INITIAL = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];

export interface Sha256 {
  /** Adds `bytes` to the message. The array is read, never kept. */
  update(bytes: Uint8Array): void;
  /** Lowercase hex digest of everything added so far. Does not end the hasher: more input may follow. */
  digestHex(): string;
}

/** One 64-byte block of `p` starting at `o`, folded into `state`. `w` is the reused schedule. */
function compress(state: Int32Array, w: Int32Array, p: Uint8Array, o: number): void {
  for (let i = 0; i < 16; i++, o += 4) w[i] = (p[o]! << 24) | (p[o + 1]! << 16) | (p[o + 2]! << 8) | p[o + 3]!;
  for (let i = 16; i < 64; i++) {
    const x = w[i - 15]!, y = w[i - 2]!;
    const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
    const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
    w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) | 0;
  }
  let a = state[0]!, b = state[1]!, c = state[2]!, d = state[3]!, e = state[4]!, f = state[5]!, g = state[6]!, h = state[7]!;
  for (let i = 0; i < 64; i++) {
    const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    const t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[i]! + w[i]!) | 0;
    const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
  }
  state[0] = (state[0]! + a) | 0; state[1] = (state[1]! + b) | 0; state[2] = (state[2]! + c) | 0; state[3] = (state[3]! + d) | 0;
  state[4] = (state[4]! + e) | 0; state[5] = (state[5]! + f) | 0; state[6] = (state[6]! + g) | 0; state[7] = (state[7]! + h) | 0;
}

/**
 * The message length in bits as the two 32-bit words the padding ends with
 * (`[high, low]`). The byte count is a double, exact up to 2^53 bytes; the bit
 * count is split without ever forming it, so inputs over 512 MiB (2^32 bits)
 * carry into the high word correctly.
 */
export function bitLengthWords(byteLength: number): [number, number] {
  return [Math.floor(byteLength / 0x20000000) >>> 0, ((byteLength % 0x20000000) * 8) >>> 0];
}

export function createSha256(): Sha256 {
  const state = Int32Array.from(INITIAL);
  const w = new Int32Array(64);
  const pending = new Uint8Array(64);
  let pendingLength = 0;
  let total = 0;
  return {
    update(bytes) {
      const length = bytes.length;
      total += length;
      let offset = 0;
      if (pendingLength > 0) {
        const take = Math.min(64 - pendingLength, length);
        pending.set(bytes.subarray(0, take), pendingLength);
        pendingLength += take;
        offset = take;
        if (pendingLength < 64) return;
        compress(state, w, pending, 0);
        pendingLength = 0;
      }
      for (; offset + 64 <= length; offset += 64) compress(state, w, bytes, offset);
      if (offset < length) {
        pending.set(bytes.subarray(offset), 0);
        pendingLength = length - offset;
      }
    },
    digestHex() {
      // Pad a copy, so the hasher itself can still take more input.
      const s = state.slice();
      const tail = new Uint8Array(pendingLength < 56 ? 64 : 128);
      tail.set(pending.subarray(0, pendingLength));
      tail[pendingLength] = 0x80;
      const [high, low] = bitLengthWords(total);
      const view = new DataView(tail.buffer);
      view.setUint32(tail.length - 8, high);
      view.setUint32(tail.length - 4, low);
      for (let o = 0; o < tail.length; o += 64) compress(s, w, tail, o);
      let hex = '';
      for (let i = 0; i < 8; i++) hex += (s[i]! >>> 0).toString(16).padStart(8, '0');
      return hex;
    },
  };
}

/** SHA-256 of one buffer, for callers that already hold all the bytes. */
export function sha256Hex(bytes: Uint8Array): string {
  const hasher = createSha256();
  hasher.update(bytes);
  return hasher.digestHex();
}
