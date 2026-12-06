// Reading a checksum a user pasted from a download page, a `sha256sum` line or a
// message, and comparing it with the one calculated here. Pure functions.
//
// Only SHA-256 is compared. A value with the length of an MD5, SHA-1 or SHA-512
// digest is named as such, so the user learns why there is no verdict.

export const DIGEST_HEX_LENGTH = 64;
const GROUP = 8;
const HEX = /^[0-9a-f]+$/;
const OTHER_ALGORITHMS: Readonly<Record<number, 'MD5' | 'SHA-1' | 'SHA-512'>> = { 32: 'MD5', 40: 'SHA-1', 128: 'SHA-512' };

export type CompareResult =
  /** Nothing was entered. */
  | { kind: 'empty' }
  /** A complete SHA-256 value was entered and there is no calculated checksum yet. */
  | { kind: 'waiting'; expected: string }
  | { kind: 'match'; expected: string }
  /** `group` is the index (0-7) of the first 8-character group that differs. */
  | { kind: 'mismatch'; expected: string; group: number }
  /** Fewer than 64 hex characters so far. */
  | { kind: 'incomplete'; length: number }
  | { kind: 'other-algorithm'; algorithm: 'MD5' | 'SHA-1' | 'SHA-512' }
  | { kind: 'invalid' };

function base64ToHex(text: string): string | null {
  // 32 bytes are 43 base64 characters plus one '=' of padding (often omitted).
  // 43 hex characters are a SHA-256 value still being typed, not base64.
  if (!/^[A-Za-z0-9+/_-]{43}=?$/.test(text) || /^[0-9a-f]+$/i.test(text)) return null;
  try {
    const binary = atob(text.slice(0, 43).replace(/-/g, '+').replace(/_/g, '/') + '=');
    if (binary.length !== 32) return null;
    let hex = '';
    for (let i = 0; i < binary.length; i++) hex += binary.charCodeAt(i).toString(16).padStart(2, '0');
    return hex;
  } catch {
    return null;
  }
}

/**
 * The pasted text reduced to the digest it states, in lowercase hex where it
 * can be read as one. Accepted forms: plain hex in either case; hex in groups
 * separated by spaces, tabs, line breaks, `:` or `-`; the prefixes `sha256:`,
 * `sha-256:`, `SHA256=` and `sha256-` (Subresource Integrity); the BSD form
 * `SHA256 (name) = <hex>`; a `sha256sum` line `<hex>  name`; and standard or
 * URL-safe base64 of 32 bytes. Text that is none of these is returned trimmed
 * and lowercased, and `compareDigest` reports it as not a SHA-256 value.
 */
export function normalizeExpected(text: string): string {
  let value = text.trim();
  if (value === '') return '';
  const bsd = /^sha-?256\s*\(.*\)\s*=\s*(\S[\s\S]*)$/i.exec(value);
  if (bsd) value = bsd[1]!.trim();
  else value = value.replace(/^sha-?256\s*[:=-]\s*/i, '');
  const decoded = base64ToHex(value);
  if (decoded !== null) return decoded;
  // `sha256sum` output: the digest, then the file name. A leading backslash
  // marks a line whose file name was escaped.
  const first = /^\\?([0-9a-f]+)[ \t]+[ *]?\S/i.exec(value);
  if (first && (first[1]!.length === DIGEST_HEX_LENGTH || OTHER_ALGORITHMS[first[1]!.length] !== undefined)) return first[1]!.toLowerCase();
  const joined = value.replace(/[\s:-]+/g, '').toLowerCase();
  return HEX.test(joined) ? joined : value.toLowerCase();
}

/**
 * Compares the calculated checksum (`actualHex`, or undefined while there is
 * none) with what the user entered. A verdict is given only for a complete
 * SHA-256 value; everything else says what is missing.
 */
export function compareDigest(actualHex: string | undefined, text: string): CompareResult {
  const expected = normalizeExpected(text);
  if (expected === '') return { kind: 'empty' };
  if (!HEX.test(expected)) return { kind: 'invalid' };
  const other = OTHER_ALGORITHMS[expected.length];
  if (other !== undefined) return { kind: 'other-algorithm', algorithm: other };
  if (expected.length < DIGEST_HEX_LENGTH) return { kind: 'incomplete', length: expected.length };
  if (expected.length > DIGEST_HEX_LENGTH) return { kind: 'invalid' };
  if (actualHex === undefined) return { kind: 'waiting', expected };
  const actual = actualHex.toLowerCase();
  if (actual === expected) return { kind: 'match', expected };
  let group = 0;
  while (group < DIGEST_HEX_LENGTH / GROUP - 1 && actual.slice(group * GROUP, (group + 1) * GROUP) === expected.slice(group * GROUP, (group + 1) * GROUP)) group++;
  return { kind: 'mismatch', expected, group };
}

/** `abcdef0123…` as `['abcdef01', '23…']`: groups of 8 characters, for reading and comparing. */
export function groupDigest(hex: string, size = GROUP): string[] {
  const out: string[] = [];
  for (let i = 0; i < hex.length; i += size) out.push(hex.slice(i, i + size));
  return out;
}
