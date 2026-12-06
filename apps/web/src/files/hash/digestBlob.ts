// The read loop shared by the worker and the calling-thread fallback: a Blob is
// read one slice at a time and fed to the incremental hasher, so at most one
// slice of the file is in memory at any moment whatever its size. Nothing here
// calls `arrayBuffer()` on the whole Blob.
import { createSha256 } from './sha256.ts';

/** Slice size in the worker. */
export const WORKER_CHUNK_BYTES = 4 * 1024 * 1024;
/** Slice size when the loop has to run on the calling thread: small enough that one slice hashes in a few milliseconds. */
export const INLINE_CHUNK_BYTES = 512 * 1024;

export interface DigestBlobOptions {
  chunkBytes: number;
  /** Asked before every slice; true stops the loop with an `AbortError`. */
  cancelled?: () => boolean;
  /** Called after every slice with the bytes hashed so far and the Blob's size. */
  onProgress?: (doneBytes: number, totalBytes: number) => void;
  /** Awaited between slices (the fallback yields to the event loop here). */
  pause?: () => Promise<void>;
}

export function abortError(): DOMException {
  return new DOMException('The checksum calculation was cancelled.', 'AbortError');
}

/** Lowercase hex SHA-256 of `blob`. Rejects with an `AbortError` when cancelled, or with the read error. */
export async function digestBlob(blob: Blob, options: DigestBlobOptions): Promise<string> {
  const total = blob.size;
  const hasher = createSha256();
  let done = 0;
  while (done < total) {
    if (options.cancelled?.()) throw abortError();
    const end = Math.min(done + options.chunkBytes, total);
    const bytes = new Uint8Array(await blob.slice(done, end).arrayBuffer());
    // A file-backed Blob whose file changed on disk can return fewer bytes than
    // its size promised. A digest of something else than the stated bytes would
    // be worse than none.
    if (bytes.length !== end - done) throw new Error('The file changed while it was being read.');
    hasher.update(bytes);
    done = end;
    options.onProgress?.(done, total);
    if (done < total && options.pause) await options.pause();
  }
  if (options.cancelled?.()) throw abortError();
  return hasher.digestHex();
}
