// SHA-256 checksums of files the user holds (attachments, uploads), computed on
// request and off the main thread.
//
//   const hex = await hashBlob(blob, { key: { accountId, blobId, size: blob.size }, signal, onProgress });
//
// The Blob is read in slices by one module worker (hash.worker.ts) that is
// created on first use and terminated after 30 s without work. Where a worker
// cannot be created or cannot take the Blob (a test environment, a policy that
// blocks workers), the same loop runs on the calling thread in 512 KiB slices
// with a yield to the event loop between them.
//
// Results are kept in memory only, never on disk: a digest is derived from mail
// content, and what may be stored on the device is the mail cache policy's
// decision. The cache is emptied whenever the signed-in account or the active
// mailbox changes.
//
// A checksum is information for the user. Nothing in the client may use it to
// decide whether a file is allowed, previewed, downloaded or sent.
import { onLinkedMailboxChange } from '../../api/linkedMailboxSession.ts';
import type { HashWorkerRequest, HashWorkerResponse } from './hash.worker.ts';

/** Names the bytes a digest belongs to. Blob ids name immutable content (a message part or a sealed upload). */
export interface HashKey { accountId: string; blobId: string; size: number }
export type HashProgress = (doneBytes: number, totalBytes: number) => void;
export interface HashBlobOptions { key?: HashKey | undefined; signal?: AbortSignal | undefined; onProgress?: HashProgress | undefined }

/** Bytes already in hand (a Blob the page holds): a details surface starts the calculation without asking up to this size. */
export const AUTO_LOCAL_MAX_BYTES = 64 * 1024 * 1024;
/** Bytes that must be downloaded first: started without asking up to this size, behind a button above it. */
export const AUTO_FETCH_MAX_BYTES = 8 * 1024 * 1024;

const CACHE_ENTRIES = 256;

function abortError(): DOMException {
  return new DOMException('The checksum calculation was cancelled.', 'AbortError');
}
const WORKER_IDLE_MS = 30_000;
const HEX_DIGEST = /^[0-9a-f]{64}$/;

// ── Cache ────────────────────────────────────────────────────────────────────

const cache = new Map<string, string>();
/** Bumped by `clearDigestCache`, so a job that was running across a sign-out does not write into the next session's cache. */
let cacheGeneration = 0;
const cacheId = (key: HashKey): string => `${key.accountId}\u0000${key.blobId}\u0000${key.size}`;

function remember(id: string, hex: string): void {
  cache.delete(id);
  cache.set(id, hex);
  if (cache.size > CACHE_ENTRIES) cache.delete(cache.keys().next().value!);
}

/** The digest computed earlier in this session for exactly this account, blob id and size, if any. */
export function cachedDigest(key: HashKey): string | undefined {
  const id = cacheId(key);
  const hex = cache.get(id);
  if (hex !== undefined) remember(id, hex);
  return hex;
}

/**
 * Stores a digest a caller already computed over these exact bytes. Anything
 * that is not 64 lowercase hex characters is ignored.
 */
export function seedDigest(key: HashKey, hex: string): void {
  if (HEX_DIGEST.test(hex)) remember(cacheId(key), hex);
}

/** Forgets every digest and detaches running jobs from the cache. Called on sign-in, sign-out and mailbox switch. */
export function clearDigestCache(): void {
  cacheGeneration++;
  cache.clear();
  inflight.clear();
}

onLinkedMailboxChange(() => clearDigestCache());

// ── Worker ───────────────────────────────────────────────────────────────────

/** The part of `Worker` this module uses. */
export interface HashWorkerLike {
  postMessage(message: HashWorkerRequest): void;
  terminate(): void;
  onmessage: ((event: { data: HashWorkerResponse }) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onmessageerror: ((event: unknown) => void) | null;
}

class WorkerUnavailable extends Error {}

const defaultWorkerFactory = (): HashWorkerLike | null =>
  typeof Worker === 'undefined' ? null
    : new Worker(new URL('./hash.worker.ts', import.meta.url), { type: 'module' }) as unknown as HashWorkerLike;

let workerFactory: () => HashWorkerLike | null = defaultWorkerFactory;
let worker: HashWorkerLike | null = null;
/** Set when the worker could not be created or failed; the fallback is used from then on. */
let workerBroken = false;
let idleTimer: ReturnType<typeof setTimeout> | undefined;
let nextJobId = 1;
const workerJobs = new Map<number, { resolve: (hex: string) => void; reject: (error: unknown) => void; onProgress: HashProgress }>();

function dropWorker(broken: boolean): void {
  clearTimeout(idleTimer);
  idleTimer = undefined;
  if (broken) workerBroken = true;
  try { worker?.terminate(); } catch { /* already gone */ }
  worker = null;
  const waiting = [...workerJobs.values()];
  workerJobs.clear();
  // Jobs the worker never answered are run again by the fallback.
  for (const job of waiting) job.reject(new WorkerUnavailable());
}

function ensureWorker(): HashWorkerLike | null {
  if (workerBroken) return null;
  if (worker) return worker;
  let created: HashWorkerLike | null;
  try { created = workerFactory(); } catch { created = null; }
  if (!created) { workerBroken = true; return null; }
  created.onmessage = ({ data }) => {
    const job = workerJobs.get(data.id);
    if (!job) return;
    if ('done' in data) { job.onProgress(data.done, data.total); return; }
    workerJobs.delete(data.id);
    if ('hex' in data) job.resolve(data.hex);
    else if ('cancelled' in data) job.reject(abortError());
    else job.reject(new Error(data.error));
    scheduleIdleStop();
  };
  created.onerror = () => dropWorker(true);
  created.onmessageerror = () => dropWorker(true);
  worker = created;
  return created;
}

function scheduleIdleStop(): void {
  clearTimeout(idleTimer);
  idleTimer = undefined;
  if (workerJobs.size > 0 || !worker) return;
  idleTimer = setTimeout(() => { if (workerJobs.size === 0) dropWorker(false); }, WORKER_IDLE_MS);
}

function runInWorker(blob: Blob, signal: AbortSignal, onProgress: HashProgress): Promise<string> {
  const target = ensureWorker();
  if (!target) return Promise.reject(new WorkerUnavailable());
  const id = nextJobId++;
  return new Promise<string>((resolve, reject) => {
    workerJobs.set(id, { resolve, reject, onProgress });
    clearTimeout(idleTimer);
    idleTimer = undefined;
    try {
      target.postMessage({ id, blob });
    } catch {
      // A browser that cannot clone this Blob into a worker (DataCloneError).
      workerJobs.delete(id);
      scheduleIdleStop();
      reject(new WorkerUnavailable());
      return;
    }
    signal.addEventListener('abort', () => {
      if (!workerJobs.delete(id)) return;
      try { worker?.postMessage({ id, cancel: true }); } catch { /* worker gone */ }
      scheduleIdleStop();
      reject(abortError());
    }, { once: true });
  });
}

// ── Fallback on the calling thread ───────────────────────────────────────────

function yieldToEventLoop(): Promise<void> {
  const scheduler = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  if (typeof scheduler?.yield === 'function') return scheduler.yield();
  if (typeof MessageChannel === 'undefined') return new Promise(resolve => setTimeout(resolve, 0));
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => { channel.port1.close(); resolve(); };
    channel.port2.postMessage(null);
  });
}

async function run(blob: Blob, signal: AbortSignal, onProgress: HashProgress): Promise<string> {
  try {
    return await runInWorker(blob, signal, onProgress);
  } catch (error) {
    if (!(error instanceof WorkerUnavailable)) throw error;
  }
  // Loaded only when it is needed, so the hasher is not part of the chunk that
  // imports this service: with a working worker the page never loads it.
  const { digestBlob, INLINE_CHUNK_BYTES } = await import('./digestBlob.ts');
  return digestBlob(blob, { chunkBytes: INLINE_CHUNK_BYTES, cancelled: () => signal.aborted, onProgress, pause: yieldToEventLoop });
}

// ── Service ──────────────────────────────────────────────────────────────────

interface SharedJob { promise: Promise<string>; controller: AbortController; subscribers: number; listeners: Set<HashProgress> }
/** Jobs in progress by cache id: identical concurrent requests share one read of the file. */
const inflight = new Map<string, SharedJob>();

/**
 * Lowercase hex SHA-256 of `blob`.
 *
 * With a `key` whose `size` equals `blob.size`, a digest computed earlier in
 * this session is returned without reading the Blob, the result is kept for
 * later calls, and concurrent calls with the same key share one job. A key
 * whose size differs from the Blob's is ignored (the Blob is hashed, nothing is
 * cached), so a digest is never filed under bytes it does not describe.
 *
 * Rejects with a `DOMException` named `AbortError` when `signal` fires; a
 * shared job stops once every caller waiting on it has aborted.
 */
export function hashBlob(blob: Blob, options: HashBlobOptions = {}): Promise<string> {
  const { signal, onProgress } = options;
  if (signal?.aborted) return Promise.reject(abortError());
  const id = options.key && options.key.size === blob.size ? cacheId(options.key) : undefined;
  if (id !== undefined) {
    const hit = cache.get(id);
    if (hit !== undefined) { remember(id, hit); return Promise.resolve(hit); }
  }
  let job = id === undefined ? undefined : inflight.get(id);
  if (!job) {
    const controller = new AbortController();
    const listeners = new Set<HashProgress>();
    const generation = cacheGeneration;
    const notify: HashProgress = (done, total) => {
      for (const listener of [...listeners]) { try { listener(done, total); } catch { /* a listener's error is its own */ } }
    };
    const created: SharedJob = { controller, listeners, subscribers: 0, promise: Promise.resolve('') };
    created.promise = run(blob, controller.signal, notify).then((hex) => {
      if (id !== undefined && generation === cacheGeneration) remember(id, hex);
      return hex;
    }).finally(() => { if (id !== undefined && inflight.get(id) === created) inflight.delete(id); });
    created.promise.catch(() => { /* every caller gets its own rejection below */ });
    if (id !== undefined) inflight.set(id, created);
    job = created;
  }
  const shared = job;
  shared.subscribers++;
  if (onProgress) shared.listeners.add(onProgress);
  return new Promise<string>((resolve, reject) => {
    const leave = (): void => {
      if (onProgress) shared.listeners.delete(onProgress);
      signal?.removeEventListener('abort', onAbort);
    };
    const onAbort = (): void => {
      leave();
      shared.subscribers--;
      if (shared.subscribers === 0) {
        if (id !== undefined && inflight.get(id) === shared) inflight.delete(id);
        shared.controller.abort();
      }
      reject(abortError());
    };
    signal?.addEventListener('abort', onAbort, { once: true });
    shared.promise.then((hex) => { leave(); resolve(hex); }, (error: unknown) => { leave(); reject(error); });
  });
}

/** Test seam: replaces how the worker is created (null restores the default) and forgets worker and cache state. */
export function resetFileHashForTests(factory: (() => HashWorkerLike | null) | null = null): void {
  dropWorker(false);
  workerBroken = false;
  workerFactory = factory ?? defaultWorkerFactory;
  clearDigestCache();
}
