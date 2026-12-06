// "Download all as archive" for the composer's attachment list, and the same
// for a selection of it.
//
// The plan is made from what the list already knows (names, sizes, policy), so
// a request over the caps is refused before any byte is fetched and there is
// never a partial archive. The archive is store-only (viewers/zipStore.ts);
// the caps are the reader's (200 files, 200 MiB), far below the 65,535-entry
// and 4 GiB bounds of the format written there.
import type { AttachmentPolicy } from '../../../api/attachmentPolicy.ts';
import type { AttachedFile } from '../../../modules/nextcloud/service.ts';
import { ZIP_MAX_BYTES, ZIP_MAX_FILES } from '../../messageAttachmentDownload.ts';
import { buildZipFromBlobs, crc32OfBlob, type ZipBlobEntry } from '../../../viewers/zipStore.ts';
import { loadBlob, policyVerdict, type BlobSource } from './facts.ts';
import { splitExtension } from './model.ts';

export { ZIP_MAX_BYTES, ZIP_MAX_FILES };

/** `none`: no row may be saved. `files` / `bytes`: over the cap, nothing is downloaded. */
export type ArchiveRefusal = 'none' | 'files' | 'bytes';
export interface ArchiveEntry {
  /** Position of the row in the list. */
  index: number;
  file: AttachedFile;
  /** The name the file is saved under (unsafe characters replaced, duplicates numbered). */
  name: string;
}
export interface ArchivePlan {
  /** The files to save, in list order. */
  entries: ArchiveEntry[];
  /** Rows the attachment policy blocks; left out. */
  blocked: number;
  /** Rows the attachment policy flags (executables and the like); left out, as the reader's "Download all" does. */
  flagged: number;
  /** Known bytes of `entries` (a lower bound when a size is unknown). */
  bytes: number;
  /** One allowed file is saved as it is, without an archive. */
  single: boolean;
  archiveName: string;
  refusal: ArchiveRefusal | null;
}
export interface ArchiveOptions {
  policy?: AttachmentPolicy | null | undefined;
  /** The message subject, for the archive's name. */
  subject?: string;
  /** Positions to include (a selection); every row when omitted. List order is kept either way. */
  indices?: readonly number[];
  maxFiles?: number;
  maxBytes?: number;
}

const MAX_ENTRY_NAME = 120;
/** A file name safe on the common file systems: path separators, reserved and control characters replaced. The extension survives the length cut. */
export function safeEntryName(name: string): string {
  // eslint-disable-next-line no-control-regex -- control characters are what is being replaced
  const clean = name.replace(/[/\\:*?"<>|\u0000-\u001f\u007f]+/g, '_').trim();
  if (clean === '' || /^\.+$/.test(clean)) return 'attachment';
  if (clean.length <= MAX_ENTRY_NAME) return clean;
  const { stem, extension } = splitExtension(clean);
  return extension.length <= 16 ? `${stem.slice(0, MAX_ENTRY_NAME - extension.length)}${extension}` : clean.slice(0, MAX_ENTRY_NAME);
}

/** Names made unique without regard to case (Windows and macOS extract case-insensitively): a repeat gets ` (2)`, ` (3)` before its extension. */
export function uniqueNames(names: readonly string[]): string[] {
  const taken = new Set<string>();
  return names.map((name) => {
    let candidate = name;
    const { stem, extension } = splitExtension(name);
    for (let n = 2; taken.has(candidate.toLowerCase()); n++) candidate = `${stem} (${n})${extension}`;
    taken.add(candidate.toLowerCase());
    return candidate;
  });
}

/** `<subject> attachments.zip`, or `attachments.zip` without a subject. */
export function archiveFileName(subject: string | undefined): string {
  // eslint-disable-next-line no-control-regex -- control characters are what is being replaced
  const clean = (subject ?? '').replace(/[/\\:*?"<>|\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+/, '').slice(0, 80).trim();
  return clean ? `${clean} attachments.zip` : 'attachments.zip';
}

/** What "Download all as archive" (or "Download selected as archive") would save. Reads nothing. */
export function planArchive(files: readonly AttachedFile[], options: ArchiveOptions = {}): ArchivePlan {
  const wanted = options.indices ? new Set(options.indices) : null;
  const allowed: { index: number; file: AttachedFile }[] = [];
  let blocked = 0, flagged = 0, bytes = 0;
  files.forEach((file, index) => {
    if (wanted && !wanted.has(index)) return;
    const verdict = policyVerdict(options.policy, file);
    if (verdict === 'blocked') { blocked++; return; }
    if (verdict === 'flagged') { flagged++; return; }
    allowed.push({ index, file });
    if (file.size > 0) bytes += file.size;
  });
  const names = uniqueNames(allowed.map(item => safeEntryName(item.file.name)));
  const entries = allowed.map((item, i) => ({ ...item, name: names[i]! }));
  const refusal: ArchiveRefusal | null = entries.length === 0 ? 'none'
    : entries.length > (options.maxFiles ?? ZIP_MAX_FILES) ? 'files'
    : bytes > (options.maxBytes ?? ZIP_MAX_BYTES) ? 'bytes'
    : null;
  return { entries, blocked, flagged, bytes, single: entries.length === 1, archiveName: archiveFileName(options.subject), refusal };
}

export type ArchiveFailure = 'refused' | 'file' | 'bytes';
/** `refused`: the plan carried a refusal. `file`: one file could not be read (`fileName`). `bytes`: the files turned out larger than the cap. Nothing was saved in any case. */
export class ArchiveError extends Error {
  constructor(readonly failure: ArchiveFailure, readonly fileName?: string) {
    super(`archive: ${failure}`);
    this.name = 'ArchiveError';
  }
}

export interface ArchiveContext extends BlobSource {
  signal?: AbortSignal;
  maxBytes?: number;
  /** Test seams; the defaults read through `loadBlob` and save through a download link. */
  load?: (file: AttachedFile, signal?: AbortSignal) => Promise<Blob>;
  save?: (blob: Blob, name: string) => void;
}
export interface ArchiveResult { kind: 'file' | 'zip'; name: string; count: number }

function saveFile(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  const revoke = URL.revokeObjectURL.bind(URL);
  link.href = url; link.download = name; link.rel = 'noopener';
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => revoke(url), 10_000);
}

const isAbort = (error: unknown): boolean => error instanceof Error && error.name === 'AbortError';

/**
 * Carries out a plan: reads each file as a Blob, computes its CRC-32 in slices,
 * and saves one ZIP whose parts are those Blobs (or the single file as it is).
 * Rejects with an `ArchiveError`, or with the abort reason when `signal` fires;
 * in both cases nothing has been saved.
 */
export async function downloadComposeArchive(plan: ArchivePlan, context: ArchiveContext): Promise<ArchiveResult> {
  if (plan.refusal) throw new ArchiveError('refused');
  const { signal } = context;
  const load = context.load ?? ((file: AttachedFile, s?: AbortSignal) => loadBlob(file, context, s));
  const save = context.save ?? saveFile;
  const cap = context.maxBytes ?? ZIP_MAX_BYTES;
  const parts: ZipBlobEntry[] = [];
  let total = 0;
  for (const entry of plan.entries) {
    signal?.throwIfAborted();
    let blob: Blob;
    try {
      blob = await load(entry.file, signal);
    } catch (error) {
      if (signal?.aborted || isAbort(error)) throw error;
      throw new ArchiveError('file', entry.file.name);
    }
    total += blob.size;
    // Declared sizes can be unknown or wrong; the cap holds for the bytes actually read.
    if (total > cap) throw new ArchiveError('bytes');
    if (plan.single) {
      signal?.throwIfAborted();
      save(blob, entry.name);
      return { kind: 'file', name: entry.name, count: 1 };
    }
    let crc: number;
    try {
      crc = await crc32OfBlob(blob, signal);
    } catch (error) {
      if (signal?.aborted || isAbort(error)) throw error;
      throw new ArchiveError('file', entry.file.name);
    }
    parts.push({ name: entry.name, blob, crc });
  }
  signal?.throwIfAborted();
  save(buildZipFromBlobs(parts), plan.archiveName);
  return { kind: 'zip', name: plan.archiveName, count: parts.length };
}
