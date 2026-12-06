// Module worker that hashes Blobs for fileHash.ts. A Blob posted here is passed
// by reference (structured clone does not copy its bytes); the worker reads it
// in 4 MiB slices. One job runs at a time, in the order received.
//
// Messages in:  { id, blob }            start (or queue) a job
//               { id, cancel: true }    stop it; a queued job is removed unstarted
// Messages out: { id, done, total }     progress, at most every 100 ms
//               { id, hex }             finished
//               { id, cancelled: true } stopped by a cancel message
//               { id, error }           the Blob could not be read
import { digestBlob, WORKER_CHUNK_BYTES } from './digestBlob.ts';

export type HashWorkerRequest = { id: number; blob: Blob } | { id: number; cancel: true };
export type HashWorkerResponse =
  | { id: number; done: number; total: number }
  | { id: number; hex: string }
  | { id: number; cancelled: true }
  | { id: number; error: string };

const PROGRESS_INTERVAL_MS = 100;

/** The worker's message handler, separate from `self` so it can be driven in a unit test. */
export function createHashWorkerHandler(
  post: (message: HashWorkerResponse) => void,
  options: { chunkBytes?: number; now?: () => number } = {},
): (message: HashWorkerRequest) => void {
  const chunkBytes = options.chunkBytes ?? WORKER_CHUNK_BYTES;
  const now = options.now ?? (() => performance.now());
  const queue: { id: number; blob: Blob }[] = [];
  const cancelled = new Set<number>();
  let running: number | null = null;

  async function drain(): Promise<void> {
    if (running !== null) return;
    for (let job = queue.shift(); job !== undefined; job = queue.shift()) {
      const { id, blob } = job;
      running = id;
      let lastPost = now();
      try {
        const hex = await digestBlob(blob, {
          chunkBytes,
          cancelled: () => cancelled.has(id),
          onProgress: (done, total) => {
            const at = now();
            if (at - lastPost < PROGRESS_INTERVAL_MS && done < total) return;
            lastPost = at;
            post({ id, done, total });
          },
        });
        post({ id, hex });
      } catch (error) {
        if (cancelled.has(id)) post({ id, cancelled: true });
        else post({ id, error: error instanceof Error ? error.message : String(error) });
      }
      cancelled.delete(id);
      running = null;
    }
  }

  return (message) => {
    if ('cancel' in message) {
      const queued = queue.findIndex(job => job.id === message.id);
      if (queued >= 0) { queue.splice(queued, 1); post({ id: message.id, cancelled: true }); }
      else if (running === message.id) cancelled.add(message.id);
      return;
    }
    queue.push({ id: message.id, blob: message.blob });
    void drain();
  };
}

// Wire the handler only inside a worker; importing this file from a test or
// from the page defines nothing on the global scope.
const scope = globalThis as unknown as { WorkerGlobalScope?: unknown; postMessage(message: HashWorkerResponse): void; onmessage: ((event: MessageEvent<HashWorkerRequest>) => void) | null };
if (typeof scope.WorkerGlobalScope !== 'undefined' && typeof document === 'undefined') {
  const handle = createHashWorkerHandler(message => scope.postMessage(message));
  scope.onmessage = (event) => handle(event.data);
}
