// Where an attachment in the composer came from.
//
// One optional object per attachment. It is information for the Properties
// dialog only: it is never part of `Email/set` (jmapCompose.ts copies blob id,
// name, type and size), and the account-draft API accepts it only once the
// server advertises `attachmentOrigin` — until then `stripOrigins` removes it
// from what is sent, because the server refuses unknown fields.
import type { AttachedFile } from '../../../modules/nextcloud/service.ts';

export const ORIGIN_KINDS = ['upload', 'drop', 'paste', 'forward', 'message', 'cloud', 'replace', 'import'] as const;
export type AttachmentOriginKind = typeof ORIGIN_KINDS[number];

export interface AttachmentOrigin {
  readonly kind: AttachmentOriginKind;
  /** The message the file was taken from; only with `forward` and `message`. */
  readonly emailId?: string;
  /** When the row was added, in epoch seconds. */
  readonly addedAt?: number;
}
export type ComposeAttachment = AttachedFile & { readonly origin?: AttachmentOrigin };

const KEYS = new Set(['kind', 'emailId', 'addedAt']);
const WITH_MESSAGE = new Set<string>(['forward', 'message']);
/** The draft API bounds header-like strings at 512 bytes. */
const MAX_EMAIL_ID_BYTES = 512;
// eslint-disable-next-line no-control-regex -- control characters are exactly what is refused
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
const encoder = new TextEncoder();

/** Strict: the server validates the same shape with unknown fields denied. */
export function isOrigin(value: unknown): value is AttachmentOrigin {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  if (Object.keys(row).some(key => !KEYS.has(key))) return false;
  const kind = row['kind'];
  if (typeof kind !== 'string' || !(ORIGIN_KINDS as readonly string[]).includes(kind)) return false;
  const emailId = row['emailId'];
  if (emailId !== undefined) {
    if (typeof emailId !== 'string' || !WITH_MESSAGE.has(kind)) return false;
    if (emailId === '' || CONTROL.test(emailId) || encoder.encode(emailId).length > MAX_EMAIL_ID_BYTES) return false;
  }
  const addedAt = row['addedAt'];
  if (addedAt !== undefined && (typeof addedAt !== 'number' || !Number.isSafeInteger(addedAt) || addedAt < 0)) return false;
  return true;
}

/** A record for a row created now. `emailId` is kept only for the kinds that name a message. */
export function makeOrigin(kind: AttachmentOriginKind, options: { emailId?: string | undefined; now?: number } = {}): AttachmentOrigin {
  const origin: AttachmentOrigin = {
    kind,
    ...(options.emailId !== undefined && WITH_MESSAGE.has(kind) ? { emailId: options.emailId } : {}),
    addedAt: Math.floor((options.now ?? Date.now()) / 1000),
  };
  return isOrigin(origin) ? origin : { kind };
}

/** The record of a replaced file: kind `replace`, the time the row was first added kept. */
export function replacedOrigin(previous: AttachmentOrigin | undefined, now: number = Date.now()): AttachmentOrigin {
  return { kind: 'replace', addedAt: previous?.addedAt ?? Math.floor(now / 1000) };
}

/** The attachments without any `origin`: what may be sent to a server that does not accept it. */
export function stripOrigins<T extends AttachedFile>(files: readonly T[]): Omit<T, 'origin'>[] {
  return files.map((file) => {
    const { origin: _origin, ...rest } = file as T & { origin?: unknown };
    return rest as Omit<T, 'origin'>;
  });
}

/** The attachments with every malformed `origin` removed; the file itself is always kept. */
export function sanitizeOrigins<T extends AttachedFile>(files: readonly T[]): (Omit<T, 'origin'> & { origin?: AttachmentOrigin })[] {
  return files.map((file) => {
    const { origin, ...rest } = file as T & { origin?: unknown };
    return isOrigin(origin) ? { ...rest, origin } : rest;
  });
}

/** What the Properties dialog needs to word the source line. */
export interface OriginLabel {
  /** `none` when nothing was recorded (older drafts, drafts written by an older client). */
  kind: AttachmentOriginKind | 'none';
  /** The message whose subject completes the line, when there is one. */
  emailId?: string;
  /** When the row was added, in milliseconds since the epoch. */
  addedAtMs?: number;
}
export function originLabel(origin: unknown): OriginLabel {
  if (!isOrigin(origin)) return { kind: 'none' };
  return {
    kind: origin.kind,
    ...(origin.emailId !== undefined ? { emailId: origin.emailId } : {}),
    ...(origin.addedAt !== undefined ? { addedAtMs: origin.addedAt * 1000 } : {}),
  };
}

/** True when every row records when it was added, so "Order added" can be offered. */
export function allHaveAddedAt(files: readonly ComposeAttachment[]): boolean {
  return files.length > 0 && files.every(file => isOrigin(file.origin) && file.origin.addedAt !== undefined);
}

/** The order that sorts rows by the time they were added (stable); rows without a time keep their place at the end. */
export function addedOrder(files: readonly ComposeAttachment[]): number[] {
  const time = (file: ComposeAttachment): number => (isOrigin(file.origin) && file.origin.addedAt !== undefined ? file.origin.addedAt : Number.POSITIVE_INFINITY);
  return files.map((_, i) => i).sort((a, b) => {
    const x = time(files[a]!), y = time(files[b]!);
    return x === y ? a - b : x < y ? -1 : 1;
  });
}
