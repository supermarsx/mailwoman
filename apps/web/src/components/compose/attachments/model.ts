// The composer's attachment list as data: ordering, renaming, totals and limits.
//
// Everything here is a pure function over a read-only array. Rows are addressed
// by position, never by blob id: a draft save rebinds blob ids, and one blob id
// can appear twice. A reordering is expressed as an `order` (the old index that
// each new position holds), so the selection can follow it (selection.ts).
import { attachmentDecision, type AttachmentPolicy } from '../../../api/attachmentPolicy.ts';
import type { AttachedFile } from '../../../modules/nextcloud/service.ts';

/**
 * The engine refuses a composition whose regular attachments total more than
 * this many raw bytes (`crates/mw-engine/src/jmap.rs:3174`, error
 * `COMPOSE_TOO_LARGE`). The account capability `maxSizeAttachmentsPerEmail`
 * (`crates/mw-engine/src/folders.rs:165`) advertises 50,000,000, which is not
 * what is enforced; this constant mirrors the enforced value until the two
 * share one source.
 */
export const COMPOSE_TOTAL_LIMIT_BYTES = 32 * 1024 * 1024;
/** From this share of the limit on, the summary warns. */
export const NEAR_LIMIT_RATIO = 0.8;
/** Longest file name the composer accepts, in UTF-8 bytes (the draft API allows 512; file systems commonly 255). */
export const MAX_NAME_BYTES = 255;

export type SortKey = 'name' | 'size' | 'type';
export type SortDirection = 'asc' | 'desc';
export type LimitState = 'ok' | 'near' | 'over';

// ── Ordering ─────────────────────────────────────────────────────────────────

const identity = (length: number): number[] => Array.from({ length }, (_, i) => i);
const inRange = (length: number, index: number): boolean => Number.isInteger(index) && index >= 0 && index < length;

/** True when `order` leaves every row where it is. */
export function isIdentity(order: readonly number[], length: number): boolean {
  return order.length === length && order.every((from, to) => from === to);
}

/** The list rearranged: position `i` of the result holds `list[order[i]]`. Indices outside the list are skipped. */
export function permute<T>(list: readonly T[], order: readonly number[]): T[] {
  const out: T[] = [];
  for (const from of order) if (inRange(list.length, from)) out.push(list[from]!);
  return out;
}

/** The order that takes the row at `from` to position `to` (both clamped into the list). */
export function moveOrder(length: number, from: number, to: number): number[] {
  const order = identity(length);
  if (!inRange(length, from)) return order;
  const target = Math.min(length - 1, Math.max(0, Math.trunc(to)));
  order.splice(target, 0, order.splice(from, 1)[0]!);
  return order;
}

export function move<T>(list: readonly T[], from: number, to: number): T[] {
  return permute(list, moveOrder(list.length, from, to));
}
export function moveBy<T>(list: readonly T[], index: number, delta: number): T[] {
  return move(list, index, index + delta);
}
export function toFirst<T>(list: readonly T[], index: number): T[] {
  return move(list, index, 0);
}
export function toLast<T>(list: readonly T[], index: number): T[] {
  return move(list, index, list.length - 1);
}
export function reverseOrder(length: number): number[] {
  return identity(length).reverse();
}
export function reverse<T>(list: readonly T[]): T[] {
  return [...list].reverse();
}

/** `name` split at its extension: `report.final.pdf` → `report.final` + `.pdf`. A leading dot is part of the stem (`.gitignore`), and a trailing dot is not an extension. */
export function splitExtension(name: string): { stem: string; extension: string } {
  const dot = name.lastIndexOf('.');
  if (dot <= 0 || dot === name.length - 1) return { stem: name, extension: '' };
  return { stem: name.slice(0, dot), extension: name.slice(dot) };
}

const collators = new Map<string, Intl.Collator>();
function collator(locale: string | undefined): Intl.Collator {
  const id = locale ?? '';
  let found = collators.get(id);
  if (!found) {
    try { found = new Intl.Collator(locale, { numeric: true }); }
    catch { found = new Intl.Collator(undefined, { numeric: true }); }
    collators.set(id, found);
  }
  return found;
}

/**
 * The order that sorts `list`. Stable: rows that compare equal keep their
 * relative order in both directions. Names use the locale's collation with
 * numeric ordering ("file 2" before "file 10"); `type` is the extension, then
 * the name. A row of unknown size (`size <= 0`) sorts as the smallest.
 */
export function sortOrder(list: readonly AttachedFile[], key: SortKey, direction: SortDirection = 'asc', locale?: string): number[] {
  const text = collator(locale);
  const sign = direction === 'desc' ? -1 : 1;
  const size = (file: AttachedFile): number => Math.max(0, file.size);
  const compare = (a: AttachedFile, b: AttachedFile): number => {
    if (key === 'size') return size(a) - size(b);
    if (key === 'type') {
      const byType = text.compare(splitExtension(a.name).extension, splitExtension(b.name).extension);
      if (byType !== 0) return byType;
    }
    return text.compare(a.name, b.name);
  };
  return identity(list.length).sort((x, y) => sign * compare(list[x]!, list[y]!) || x - y);
}

export function sortBy<T extends AttachedFile>(list: readonly T[], key: SortKey, direction: SortDirection = 'asc', locale?: string): T[] {
  return permute(list, sortOrder(list, key, direction, locale));
}

// ── Row edits ────────────────────────────────────────────────────────────────

/**
 * Whether position `index` still holds the row an action was aimed at. Blob ids
 * are deliberately not compared: a draft save rebinds them while a menu or a
 * rename field is open.
 */
export function sameRow(list: readonly AttachedFile[], index: number, row: Pick<AttachedFile, 'name' | 'size'>): boolean {
  const current = list[index];
  return current !== undefined && current.name === row.name && current.size === row.size;
}

export function removeOrder(length: number, indices: Iterable<number>): number[] {
  const gone = new Set(indices);
  return identity(length).filter(index => !gone.has(index));
}
export function removeAt<T>(list: readonly T[], index: number): T[] {
  return permute(list, removeOrder(list.length, [index]));
}
/** Only `name` changes: blob id, size and type stay, nothing is uploaded again. */
export function renameAt<T extends AttachedFile>(list: readonly T[], index: number, name: string): T[] {
  return list.map((file, i) => (i === index ? { ...file, name } : file));
}
export function replaceAt<T>(list: readonly T[], index: number, next: T): T[] {
  return list.map((file, i) => (i === index ? next : file));
}

// ── Totals and the message limit ─────────────────────────────────────────────

export interface Totals { count: number; bytes: number; /** Rows whose size is not known (`size <= 0`); `bytes` is then a lower bound. */ unknown: number }
export function totals(list: readonly Pick<AttachedFile, 'size'>[]): Totals {
  let bytes = 0, unknown = 0;
  for (const file of list) {
    if (Number.isFinite(file.size) && file.size > 0) bytes += file.size;
    else unknown++;
  }
  return { count: list.length, bytes, unknown };
}

export function limitState(bytes: number, limit: number = COMPOSE_TOTAL_LIMIT_BYTES): LimitState {
  if (!(limit > 0)) return 'ok';
  if (bytes > limit) return 'over';
  return bytes >= limit * NEAR_LIMIT_RATIO ? 'near' : 'ok';
}

/** Size of `bytes` inside the message: base64 (4 characters per 3 bytes) in 76-character lines ending in CRLF. An estimate; part headers are not counted. */
export function encodedEstimate(bytes: number): number {
  if (!(bytes > 0)) return 0;
  const characters = Math.ceil(bytes / 3) * 4;
  return characters + Math.ceil(characters / 76) * 2;
}

// ── Names ────────────────────────────────────────────────────────────────────

export type NameRefusal = 'empty' | 'control' | 'separator' | 'reserved' | 'bidi' | 'long' | 'blocked';
export interface NameContext {
  /** The row's present name. */
  current: string;
  /** Names of the other rows. */
  others?: readonly string[];
  policy?: AttachmentPolicy | null | undefined;
  contentType?: string | null;
  size?: number;
}
export type NameCheck =
  | { ok: false; reason: NameRefusal }
  | {
      ok: true;
      /** The name to store (trimmed; trailing dots removed). */
      name: string;
      unchanged: boolean;
      /** Set when the extension differs from the present one: the file is not converted. */
      extension: { from: string; to: string } | null;
      /** Another row has this name (compared without case). Allowed; the archive numbers duplicates. */
      duplicate: boolean;
      /** The attachment policy flags the new name (allowed, with a warning). */
      flagged: boolean;
    };

// Cc: C0, DEL and C1. The draft API rejects these in a file name.
// eslint-disable-next-line no-control-regex -- control characters are exactly what is refused
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
const SEPARATOR = /[/\\]/;
const RESERVED = /[:*?"<>|]/;
// Embeddings, overrides and isolates can show a name whose real extension is hidden.
const BIDI = /[‪-‮⁦-⁩]/;
const encoder = new TextEncoder();

/** Bytes of `text` in UTF-8, the unit of the name limit. */
export function utf8Length(text: string): number {
  return encoder.encode(text).length;
}

/** `name` as it would be stored: surrounding white space and trailing dots and spaces removed. */
export function tidyName(name: string): string {
  return name.trim().replace(/[ .]+$/, '');
}

/**
 * Checks a new name for a row. Refusals name one reason each; a name that is
 * accepted may still carry notes (changed extension, duplicate, policy flag)
 * that the rename field shows before it commits.
 */
export function validateName(next: string, context: NameContext): NameCheck {
  // A control character is refused wherever it stands, also at the ends where trimming would hide it.
  if (CONTROL.test(next)) return { ok: false, reason: 'control' };
  const name = tidyName(next);
  if (name === '') return { ok: false, reason: 'empty' };
  if (SEPARATOR.test(name)) return { ok: false, reason: 'separator' };
  if (RESERVED.test(name)) return { ok: false, reason: 'reserved' };
  if (BIDI.test(name)) return { ok: false, reason: 'bidi' };
  if (utf8Length(name) > MAX_NAME_BYTES) return { ok: false, reason: 'long' };
  let flagged = false;
  if (context.policy) {
    const decision = attachmentDecision(context.policy, { name, mime: context.contentType ?? 'application/octet-stream', size: Math.max(0, context.size ?? 0) });
    if (!decision.allowed) return { ok: false, reason: 'blocked' };
    flagged = decision.warning;
  }
  const from = splitExtension(context.current).extension, to = splitExtension(name).extension;
  const folded = name.toLowerCase();
  return {
    ok: true,
    name,
    unchanged: name === context.current,
    extension: from.toLowerCase() === to.toLowerCase() ? null : { from, to },
    duplicate: (context.others ?? []).some(other => other.toLowerCase() === folded),
    flagged,
  };
}

/** `name` with the extension it had before: what "Keep" in the extension warning commits. */
export function withExtension(name: string, extension: string): string {
  return `${splitExtension(tidyName(name)).stem}${extension}`;
}
