// What the Properties dialog can say about one attached file, and how its bytes
// are read. Loaded with the dialog, not with the composer.
//
// No hashing here: SHA-256 checksums are `files/hash/fileHash.ts` (re-exported
// below) and the dialog renders `ChecksumSection`.
import { attachmentDecision, attachmentPolicyUrl, type AttachmentPolicy } from '../../../api/attachmentPolicy.ts';
import { apiFetch } from '../../../api/http.ts';
import type { AttachedFile } from '../../../modules/nextcloud/service.ts';
import { buildDownloadUrl, readLocalAttachment } from '../../../viewers/attachments.ts';
import { splitExtension } from './model.ts';

export { hashBlob, type HashKey } from '../../../files/hash/fileHash.ts';

// ── Where the bytes are ──────────────────────────────────────────────────────

const LOCAL_PREFIX = 'mw-local:';
/** `local`: staged on this device until the account is online. `server`: an uploaded blob or a message part. */
export type BlobKind = 'local' | 'server';
export function blobKind(blobId: string): BlobKind {
  return blobId.startsWith(LOCAL_PREFIX) ? 'local' : 'server';
}

export interface BlobSource {
  accountId: string | null | undefined;
  /** The session's download URL template. */
  downloadUrl: string | null | undefined;
}

/**
 * The bytes of an attached file. A staged file is read from this device; a
 * server blob goes through the `download=true` form of `/jmap/download`, the
 * request the server refuses when `mail.allowDownload` is off. Rejects when the
 * file cannot be read; the caller decides what to tell the user.
 */
export async function loadBlob(file: Pick<AttachedFile, 'blobId' | 'name' | 'contentType'>, source: BlobSource, signal?: AbortSignal): Promise<Blob> {
  signal?.throwIfAborted();
  if (blobKind(file.blobId) === 'local') return readLocalAttachment(file.blobId, signal);
  if (!source.downloadUrl || !source.accountId) throw new Error('Attachment download is unavailable');
  const url = attachmentPolicyUrl(
    buildDownloadUrl(source.downloadUrl, { accountId: source.accountId, blobId: file.blobId, name: file.name, mime: file.contentType ?? 'application/octet-stream' }),
    undefined, false, false, true,
  );
  const response = await apiFetch(url, { credentials: 'same-origin', ...(signal ? { signal } : {}) });
  if (!response.ok) throw new Error(`Attachment download failed: ${response.status}`);
  const blob = await response.blob();
  signal?.throwIfAborted();
  return blob;
}

// ── Policy ───────────────────────────────────────────────────────────────────

/** The attachment policy's verdict on a row: the only verdict the client has (there is no scan result). `unknown` without a policy. */
export type PolicyVerdict = 'allowed' | 'flagged' | 'blocked' | 'unknown';
export function policyVerdict(policy: AttachmentPolicy | null | undefined, file: Pick<AttachedFile, 'name' | 'size' | 'contentType'>): PolicyVerdict {
  if (!policy) return 'unknown';
  const decision = attachmentDecision(policy, { name: file.name, mime: file.contentType ?? 'application/octet-stream', size: Math.max(0, file.size) });
  if (!decision.allowed) return 'blocked';
  return decision.warning ? 'flagged' : 'allowed';
}

// ── Detected type ────────────────────────────────────────────────────────────

export type SniffedType = 'pdf' | 'png' | 'jpeg' | 'gif' | 'webp' | 'zip' | 'gzip' | 'exe';

const starts = (bytes: Uint8Array, signature: readonly number[], offset = 0): boolean =>
  bytes.length >= offset + signature.length && signature.every((value, i) => bytes[offset + i] === value);

/** The file type its first bytes show, for the few types worth naming; `null` for anything else. */
export function sniffType(bytes: Uint8Array): SniffedType | null {
  if (starts(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return 'pdf';                                   // %PDF-
  if (starts(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
  if (starts(bytes, [0xff, 0xd8, 0xff])) return 'jpeg';
  if (starts(bytes, [0x47, 0x49, 0x46, 0x38]) && (bytes[4] === 0x37 || bytes[4] === 0x39) && bytes[5] === 0x61) return 'gif'; // GIF87a / GIF89a
  if (starts(bytes, [0x52, 0x49, 0x46, 0x46]) && starts(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return 'webp';                  // RIFF….WEBP
  if (starts(bytes, [0x50, 0x4b, 0x03, 0x04]) || starts(bytes, [0x50, 0x4b, 0x05, 0x06])) return 'zip';                       // also Office and OpenDocument files
  if (starts(bytes, [0x1f, 0x8b, 0x08])) return 'gzip';
  if (starts(bytes, [0x4d, 0x5a])) return 'exe';                                                      // MZ: Windows executable or library
  return null;
}

const EXTENSION_TYPE: Readonly<Record<string, SniffedType>> = {
  pdf: 'pdf', png: 'png', jpg: 'jpeg', jpeg: 'jpeg', jpe: 'jpeg', gif: 'gif', webp: 'webp',
  zip: 'zip', docx: 'zip', xlsx: 'zip', pptx: 'zip', docm: 'zip', xlsm: 'zip', pptm: 'zip', odt: 'zip', ods: 'zip', odp: 'zip', epub: 'zip', jar: 'zip', apk: 'zip',
  gz: 'gzip', tgz: 'gzip',
  exe: 'exe', dll: 'exe', scr: 'exe', sys: 'exe',
};

/**
 * True when the content differs from what the file name says: the extension
 * names one of the detected types and the bytes are another, or the bytes are a
 * Windows executable under any other extension.
 */
export function typeMismatch(name: string, detected: SniffedType | null): boolean {
  if (detected === null) return false;
  const expected = EXTENSION_TYPE[splitExtension(name.trim()).extension.slice(1).toLowerCase()];
  if (expected === undefined) return detected === 'exe';
  return expected !== detected;
}

// ── Image dimensions, from the header ────────────────────────────────────────

export interface Dimensions { width: number; height: number }

const u16be = (b: Uint8Array, o: number): number => (b[o]! << 8) | b[o + 1]!;
const u16le = (b: Uint8Array, o: number): number => b[o]! | (b[o + 1]! << 8);
const u24le = (b: Uint8Array, o: number): number => b[o]! | (b[o + 1]! << 8) | (b[o + 2]! << 16);
const u32be = (b: Uint8Array, o: number): number => ((b[o]! << 24) | (b[o + 1]! << 16) | (b[o + 2]! << 8) | b[o + 3]!) >>> 0;
const size = (width: number, height: number): Dimensions | null => (width > 0 && height > 0 ? { width, height } : null);

function jpegDimensions(b: Uint8Array): Dimensions | null {
  let offset = 2;
  while (offset + 9 <= b.length) {
    if (b[offset] !== 0xff) return null;
    const marker = b[offset + 1]!;
    if (marker === 0xff) { offset++; continue; }                       // fill byte
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) { offset += 2; continue; }
    // Start-of-frame markers carry the size; C4, C8 and CC are tables, not frames.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) return size(u16be(b, offset + 7), u16be(b, offset + 5));
    if (marker === 0xd9 || marker === 0xda) return null;               // image data began without a frame header
    const length = u16be(b, offset + 2);
    if (length < 2) return null;
    offset += 2 + length;
  }
  return null;
}

function webpDimensions(b: Uint8Array): Dimensions | null {
  if (b.length < 30) return null;
  const chunk = String.fromCharCode(b[12]!, b[13]!, b[14]!, b[15]!);
  if (chunk === 'VP8X') return size(u24le(b, 24) + 1, u24le(b, 27) + 1);
  if (chunk === 'VP8L' && b[20] === 0x2f) {
    const bits = (b[21]! | (b[22]! << 8) | (b[23]! << 16) | (b[24]! << 24)) >>> 0;
    return size((bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1);
  }
  if (chunk === 'VP8 ' && b[23] === 0x9d && b[24] === 0x01 && b[25] === 0x2a) return size(u16le(b, 26) & 0x3fff, u16le(b, 28) & 0x3fff);
  return null;
}

/**
 * Width and height of a PNG, GIF, JPEG or WebP image, read from its header
 * bytes without decoding the picture. `null` for another type, or when the
 * bytes given stop before the size (a JPEG keeps it after its metadata).
 */
export function imageDimensions(bytes: Uint8Array): Dimensions | null {
  switch (sniffType(bytes)) {
    case 'png': return bytes.length >= 24 && starts(bytes, [0x49, 0x48, 0x44, 0x52], 12) ? size(u32be(bytes, 16), u32be(bytes, 20)) : null;
    case 'gif': return bytes.length >= 10 ? size(u16le(bytes, 6), u16le(bytes, 8)) : null;
    case 'jpeg': return jpegDimensions(bytes);
    case 'webp': return webpDimensions(bytes);
    default: return null;
  }
}

/** How much of a file is read for the detected type and the image size. */
export const HEAD_BYTES = 256 * 1024;
/** A server file above this is inspected only after the user asks ("Show details"). */
export const AUTO_DETAILS_MAX_BYTES = 8 * 1024 * 1024;

export interface Inspection { detected: SniffedType | null; mismatch: boolean; dimensions: Dimensions | null }

/** Reads the first `HEAD_BYTES` of a Blob in hand and reports what they show. */
export async function inspectBlob(blob: Blob, name: string, signal?: AbortSignal): Promise<Inspection> {
  signal?.throwIfAborted();
  const head = new Uint8Array(await blob.slice(0, Math.min(blob.size, HEAD_BYTES)).arrayBuffer());
  signal?.throwIfAborted();
  const detected = sniffType(head);
  return { detected, mismatch: typeMismatch(name, detected), dimensions: imageDimensions(head) };
}
