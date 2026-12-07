/**
 * The web client's two UUID generators (t132). Nothing else calls
 * `crypto.randomUUID`; ESLint (`eslint.config.js`) reports any other use.
 *
 * - `uuidv7()` — the default for ids and keys. RFC 9562 version 7: a 48-bit
 *   Unix-millisecond timestamp, then a 12-bit counter (`rand_a`, §6.2 method 1),
 *   then 62 random bits. Ids made by one page or worker are strictly increasing
 *   as strings, so they sort and index in creation order.
 *   Never truncate one: its first 12 hex digits are the timestamp, so a prefix
 *   repeats for every id made in the same millisecond.
 * - `randomUuid()` — version 4, all 122 bits random. Use it only where the value
 *   is a secret or capability (a nonce, a drop token), where it leaves for a party
 *   that should not learn its creation time (Content-ID, iCalendar/vCard UID), or
 *   where it is truncated to a prefix. Say which, in a comment at the call.
 */

const HEX = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));
const MAX_MS = 2 ** 48 - 1;
const COUNTER_MAX = 0xfff;

/** Random bytes from `crypto.getRandomValues`; `Math.random` only where that is absent. */
function fillRandom(bytes: Uint8Array): Uint8Array {
  const random = globalThis.crypto;
  if (typeof random?.getRandomValues === 'function') return random.getRandomValues(bytes);
  for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  return bytes;
}

function format(b: Uint8Array): string {
  return `${HEX[b[0]!]}${HEX[b[1]!]}${HEX[b[2]!]}${HEX[b[3]!]}-${HEX[b[4]!]}${HEX[b[5]!]}-`
    + `${HEX[b[6]!]}${HEX[b[7]!]}-${HEX[b[8]!]}${HEX[b[9]!]}-`
    + `${HEX[b[10]!]}${HEX[b[11]!]}${HEX[b[12]!]}${HEX[b[13]!]}${HEX[b[14]!]}${HEX[b[15]!]}`;
}

// Millisecond and counter of the last id from this module instance (one per page or worker).
let lastMs = -1;
let counter = 0;

/** A fresh counter for a new millisecond: random, with its top bit clear so it has room to count up. */
function seedCounter(bytes: Uint8Array): number {
  return ((bytes[6]! & 0x07) << 8) | bytes[7]!;
}

/** A version 7 UUID (see the module comment). `now` is injectable for tests. */
export function uuidv7(now: () => number = Date.now): string {
  const bytes = fillRandom(new Uint8Array(16));
  const read = Math.floor(now());
  const ms = Number.isFinite(read) ? Math.min(Math.max(read, 0), MAX_MS) : 0;
  if (ms > lastMs) {
    lastMs = ms;
    counter = seedCounter(bytes);
  } else if (counter < COUNTER_MAX) {
    // Same millisecond, or the clock moved back: keep the last timestamp and count up.
    counter += 1;
  } else {
    // 4,096 ids in one millisecond: borrow the next one.
    lastMs = Math.min(lastMs + 1, MAX_MS);
    counter = seedCounter(bytes);
  }
  const high = Math.floor(lastMs / 0x10000);
  const low = lastMs % 0x10000;
  bytes[0] = (high >>> 24) & 0xff;
  bytes[1] = (high >>> 16) & 0xff;
  bytes[2] = (high >>> 8) & 0xff;
  bytes[3] = high & 0xff;
  bytes[4] = (low >>> 8) & 0xff;
  bytes[5] = low & 0xff;
  bytes[6] = 0x70 | (counter >>> 8);
  bytes[7] = counter & 0xff;
  bytes[8] = 0x80 | (bytes[8]! & 0x3f);
  return format(bytes);
}

/** A version 4 UUID: `crypto.randomUUID()`, or the same layout from `getRandomValues` where that is absent
 *  (an insecure context or an older engine). */
export function randomUuid(): string {
  const random = globalThis.crypto;
  try {
    if (typeof random?.randomUUID === 'function') return random.randomUUID();
  } catch {
    // Fall through to getRandomValues.
  }
  const bytes = fillRandom(new Uint8Array(16));
  bytes[6] = 0x40 | (bytes[6]! & 0x0f);
  bytes[8] = 0x80 | (bytes[8]! & 0x3f);
  return format(bytes);
}
