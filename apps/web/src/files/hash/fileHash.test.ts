import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Blob as NodeBlob } from 'node:buffer';
import { webcrypto } from 'node:crypto';
import { installLinkedMailbox } from '../../api/linkedMailboxSession.ts';
import { INLINE_CHUNK_BYTES, WORKER_CHUNK_BYTES } from './digestBlob.ts';
import { createHashWorkerHandler, type HashWorkerRequest, type HashWorkerResponse } from './hash.worker.ts';
import { AUTO_FETCH_MAX_BYTES, AUTO_LOCAL_MAX_BYTES, cachedDigest, clearDigestCache, hashBlob, resetFileHashForTests, seedDigest, type HashKey, type HashWorkerLike } from './fileHash.ts';

const MIB = 1024 * 1024;
const hexOf = (bytes: ArrayBuffer): string => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
const oracle = async (bytes: Uint8Array): Promise<string> => hexOf(await webcrypto.subtle.digest('SHA-256', bytes));

function pattern(length: number, seed = 1): Uint8Array {
  const out = new Uint8Array(length);
  let x = seed | 1;
  for (let i = 0; i < length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; out[i] = x & 0xff; }
  return out;
}

/** Stands in for a Blob and records how it was read. */
class RecordingBlob {
  readonly size: number;
  readonly slices: [number, number][] = [];
  wholeReads = 0;
  failAtSlice = -1;
  constructor(private readonly bytes: Uint8Array) { this.size = bytes.length; }
  slice(start: number, end: number): { arrayBuffer(): Promise<ArrayBuffer> } {
    const index = this.slices.push([start, end]) - 1;
    return { arrayBuffer: async () => {
      if (index === this.failAtSlice) throw new Error('read failed');
      return this.bytes.slice(start, end).buffer;
    } };
  }
  async arrayBuffer(): Promise<ArrayBuffer> { this.wholeReads++; return this.bytes.slice().buffer; }
  get blob(): Blob { return this as unknown as Blob; }
  get largestSlice(): number { return Math.max(0, ...this.slices.map(([a, b]) => b - a)); }
}

const key = (blobId: string, size: number, accountId = 'acct-1'): HashKey => ({ accountId, blobId, size });
const aborted = { name: 'AbortError' };

/** A worker whose other side is the real handler of hash.worker.ts, on the same thread. */
function fakeWorker(options: { failClone?: boolean; silent?: boolean } = {}): HashWorkerLike & { terminated: boolean; received: HashWorkerRequest[] } {
  const worker: HashWorkerLike & { terminated: boolean; received: HashWorkerRequest[] } = {
    onmessage: null, onerror: null, onmessageerror: null, terminated: false, received: [],
    postMessage(message) {
      if (options.failClone && 'blob' in message) throw new DOMException('The object could not be cloned.', 'DataCloneError');
      worker.received.push(message);
      if (!options.silent) queueMicrotask(() => handle(message));
    },
    terminate() { worker.terminated = true; },
  };
  const handle = createHashWorkerHandler(message => queueMicrotask(() => { if (!worker.terminated) worker.onmessage?.({ data: message }); }));
  return worker;
}

beforeEach(() => resetFileHashForTests(() => null));
afterEach(() => { vi.useRealTimers(); resetFileHashForTests(); });

describe('hashBlob on the calling thread (no worker available)', () => {
  it('reads the Blob in slices of at most 512 KiB and never as a whole', async () => {
    const bytes = pattern(3 * MIB + 12_345);
    const source = new RecordingBlob(bytes);
    const progress: [number, number][] = [];
    const hex = await hashBlob(source.blob, { onProgress: (done, total) => progress.push([done, total]) });
    expect(hex).toBe(await oracle(bytes));
    expect(source.wholeReads).toBe(0);
    expect(source.largestSlice).toBe(INLINE_CHUNK_BYTES);
    expect(source.slices).toHaveLength(Math.ceil(bytes.length / INLINE_CHUNK_BYTES));
    expect(progress.length).toBe(source.slices.length);
    for (let i = 1; i < progress.length; i++) expect(progress[i]![0]).toBeGreaterThan(progress[i - 1]![0]);
    expect(progress.at(-1)).toEqual([bytes.length, bytes.length]);
  });

  it('hashes an empty Blob without reading it', async () => {
    const source = new RecordingBlob(new Uint8Array(0));
    expect(await hashBlob(source.blob)).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(source.slices).toHaveLength(0);
  });

  it('hashes a real Blob (the one from Node; the jsdom Blob has no arrayBuffer)', async () => {
    const bytes = pattern(700_000, 3);
    expect(await hashBlob(new NodeBlob([bytes]) as unknown as Blob)).toBe(await oracle(bytes));
  });

  it('rejects with AbortError and reads nothing when the signal fired before the call', async () => {
    const source = new RecordingBlob(pattern(MIB));
    const controller = new AbortController();
    controller.abort();
    await expect(hashBlob(source.blob, { signal: controller.signal, key: key('b1', MIB) })).rejects.toMatchObject(aborted);
    expect(source.slices).toHaveLength(0);
    expect(cachedDigest(key('b1', MIB))).toBeUndefined();
  });

  it('stops within one slice of an abort and caches nothing', async () => {
    const source = new RecordingBlob(pattern(4 * MIB));
    const controller = new AbortController();
    const pending = hashBlob(source.blob, { signal: controller.signal, key: key('b2', 4 * MIB), onProgress: () => controller.abort() });
    await expect(pending).rejects.toMatchObject(aborted);
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(source.slices.length).toBeLessThanOrEqual(2);
    expect(cachedDigest(key('b2', 4 * MIB))).toBeUndefined();
    // The same key can be asked again and now completes.
    expect(await hashBlob(source.blob, { key: key('b2', 4 * MIB) })).toBe(await oracle(pattern(4 * MIB)));
  });

  it('ignores an abort that arrives after the result', async () => {
    const bytes = pattern(100_000);
    const controller = new AbortController();
    const hex = await hashBlob(new RecordingBlob(bytes).blob, { signal: controller.signal, key: key('b3', bytes.length) });
    controller.abort();
    expect(cachedDigest(key('b3', bytes.length))).toBe(hex);
  });

  it('runs one job for two calls with the same key, and serves later calls from the cache with zero reads', async () => {
    const bytes = pattern(2 * MIB);
    const first = new RecordingBlob(bytes), second = new RecordingBlob(bytes), third = new RecordingBlob(bytes);
    const k = key('shared', bytes.length);
    const seen: number[] = [];
    const [a, b] = await Promise.all([hashBlob(first.blob, { key: k }), hashBlob(second.blob, { key: k, onProgress: done => seen.push(done) })]);
    expect(a).toBe(await oracle(bytes));
    expect(b).toBe(a);
    expect(first.slices).toHaveLength(4);
    expect(second.slices).toHaveLength(0);
    expect(seen.at(-1)).toBe(bytes.length);
    expect(await hashBlob(third.blob, { key: k })).toBe(a);
    expect(third.slices).toHaveLength(0);
    expect(cachedDigest(k)).toBe(a);
  });

  it('keeps a shared job running for the caller that did not abort', async () => {
    const bytes = pattern(2 * MIB);
    const k = key('two', bytes.length);
    const controller = new AbortController();
    const leaving = hashBlob(new RecordingBlob(bytes).blob, { key: k, signal: controller.signal });
    const staying = hashBlob(new RecordingBlob(bytes).blob, { key: k });
    controller.abort();
    await expect(leaving).rejects.toMatchObject(aborted);
    expect(await staying).toBe(await oracle(bytes));
  });

  it('separates accounts, blob ids and sizes', async () => {
    const bytes = pattern(1000);
    const hex = await hashBlob(new RecordingBlob(bytes).blob, { key: key('same', 1000, 'acct-1') });
    expect(cachedDigest(key('same', 1000, 'acct-1'))).toBe(hex);
    expect(cachedDigest(key('same', 1000, 'acct-2'))).toBeUndefined();
    expect(cachedDigest(key('other', 1000, 'acct-1'))).toBeUndefined();
    expect(cachedDigest(key('same', 1001, 'acct-1'))).toBeUndefined();
  });

  it('does not cache under a key whose size is not the Blob size', async () => {
    const bytes = pattern(1000);
    const source = new RecordingBlob(bytes);
    expect(await hashBlob(source.blob, { key: key('wrong', 999) })).toBe(await oracle(bytes));
    expect(cachedDigest(key('wrong', 999))).toBeUndefined();
    expect(cachedDigest(key('wrong', 1000))).toBeUndefined();
    // Nor is a digest cached for 999 bytes handed out for these 1000.
    seedDigest(key('wrong', 999), 'a'.repeat(64));
    expect(await hashBlob(new RecordingBlob(bytes).blob, { key: key('wrong', 999) })).toBe(await oracle(bytes));
  });

  it('a failed read rejects that call and does not poison the next', async () => {
    const bytes = pattern(2 * MIB);
    const broken = new RecordingBlob(bytes);
    broken.failAtSlice = 1;
    const k = key('flaky', bytes.length);
    await expect(hashBlob(broken.blob, { key: k })).rejects.toThrow('read failed');
    expect(cachedDigest(k)).toBeUndefined();
    expect(await hashBlob(new RecordingBlob(bytes).blob, { key: k })).toBe(await oracle(bytes));
  });

  it('rejects when a slice returns fewer bytes than the Blob size promised', async () => {
    const short = { size: 1000, slice: () => ({ arrayBuffer: async () => new ArrayBuffer(10) }) } as unknown as Blob;
    await expect(hashBlob(short)).rejects.toThrow(/changed/);
  });
});

describe('digest cache', () => {
  const hex = (n: number): string => n.toString(16).padStart(64, '0');

  it('keeps 256 entries and evicts the least recently used at 257', () => {
    for (let i = 0; i < 256; i++) seedDigest(key(`b${i}`, i), hex(i));
    expect(cachedDigest(key('b0', 0))).toBe(hex(0)); // b0 is now the most recently used
    seedDigest(key('b256', 256), hex(256));
    expect(cachedDigest(key('b0', 0))).toBe(hex(0));
    expect(cachedDigest(key('b1', 1))).toBeUndefined();
    expect(cachedDigest(key('b2', 2))).toBe(hex(2));
    expect(cachedDigest(key('b256', 256))).toBe(hex(256));
  });

  it('accepts only 64 lowercase hex characters as a seed', () => {
    seedDigest(key('x', 1), 'ABCDEF'.padEnd(64, '0'));
    seedDigest(key('y', 1), 'abc');
    expect(cachedDigest(key('x', 1))).toBeUndefined();
    expect(cachedDigest(key('y', 1))).toBeUndefined();
  });

  it('is emptied by clearDigestCache, and a job that was running does not refill it', async () => {
    seedDigest(key('kept', 5), hex(5));
    const bytes = pattern(2 * MIB);
    const k = key('running', bytes.length);
    const pending = hashBlob(new RecordingBlob(bytes).blob, { key: k });
    clearDigestCache();
    expect(cachedDigest(key('kept', 5))).toBeUndefined();
    expect(await pending).toBe(await oracle(bytes));
    expect(cachedDigest(k)).toBeUndefined();
  });

  it('is emptied when the signed-in account or the active mailbox changes', () => {
    seedDigest(key('kept', 5), hex(5));
    installLinkedMailbox(null);
    expect(cachedDigest(key('kept', 5))).toBeUndefined();
  });

  it('exposes the automatic-start limits', () => {
    expect(AUTO_LOCAL_MAX_BYTES).toBe(64 * MIB);
    expect(AUTO_FETCH_MAX_BYTES).toBe(8 * MIB);
  });
});

describe('hashBlob through the worker', () => {
  it('posts the Blob itself and reads it in 4 MiB slices', async () => {
    const worker = fakeWorker();
    resetFileHashForTests(() => worker);
    const bytes = pattern(9 * MIB + 7);
    const source = new RecordingBlob(bytes);
    const progress: number[] = [];
    const hex = await hashBlob(source.blob, { key: key('w1', bytes.length), onProgress: done => progress.push(done) });
    expect(hex).toBe(await oracle(bytes));
    expect(worker.received).toHaveLength(1);
    expect((worker.received[0] as { blob: Blob }).blob).toBe(source.blob);
    expect(source.wholeReads).toBe(0);
    expect(source.largestSlice).toBe(WORKER_CHUNK_BYTES);
    expect(source.slices).toHaveLength(3);
    expect(progress.at(-1)).toBe(bytes.length);
    expect(cachedDigest(key('w1', bytes.length))).toBe(hex);
  });

  it('sends a cancel message and rejects with AbortError', async () => {
    const worker = fakeWorker({ silent: true });
    resetFileHashForTests(() => worker);
    const controller = new AbortController();
    const pending = hashBlob(new RecordingBlob(pattern(1000)).blob, { signal: controller.signal });
    controller.abort();
    await expect(pending).rejects.toMatchObject(aborted);
    expect(worker.received.at(-1)).toMatchObject({ cancel: true });
  });

  it('falls back to the calling thread when the Blob cannot be cloned into the worker', async () => {
    const worker = fakeWorker({ failClone: true });
    resetFileHashForTests(() => worker);
    const bytes = pattern(MIB);
    const source = new RecordingBlob(bytes);
    expect(await hashBlob(source.blob)).toBe(await oracle(bytes));
    expect(source.largestSlice).toBe(INLINE_CHUNK_BYTES);
  });

  it('falls back when the worker cannot be created, and when it fails while a job is waiting', async () => {
    resetFileHashForTests(() => { throw new Error('blocked by policy'); });
    const bytes = pattern(MIB);
    expect(await hashBlob(new RecordingBlob(bytes).blob)).toBe(await oracle(bytes));

    const worker = fakeWorker({ silent: true });
    resetFileHashForTests(() => worker);
    const source = new RecordingBlob(bytes);
    const pending = hashBlob(source.blob);
    worker.onerror?.(new Event('error'));
    expect(await pending).toBe(await oracle(bytes));
    expect(worker.terminated).toBe(true);
    expect(source.largestSlice).toBe(INLINE_CHUNK_BYTES);
  });

  it('terminates the worker after 30 s without work and creates a new one on the next call', async () => {
    vi.useFakeTimers();
    const workers: ReturnType<typeof fakeWorker>[] = [];
    resetFileHashForTests(() => { const w = fakeWorker(); workers.push(w); return w; });
    const bytes = pattern(1000);
    await hashBlob(new RecordingBlob(bytes).blob);
    expect(workers).toHaveLength(1);
    vi.advanceTimersByTime(29_000);
    expect(workers[0]!.terminated).toBe(false);
    await hashBlob(new RecordingBlob(bytes).blob);
    vi.advanceTimersByTime(29_000);
    expect(workers[0]!.terminated).toBe(false);
    vi.advanceTimersByTime(2_000);
    expect(workers[0]!.terminated).toBe(true);
    await hashBlob(new RecordingBlob(bytes).blob);
    expect(workers).toHaveLength(2);
  });
});

describe('hash.worker message handler', () => {
  const settle = async (posted: HashWorkerResponse[], count: number): Promise<void> => {
    await vi.waitFor(() => expect(posted.filter(m => 'hex' in m || 'error' in m || 'cancelled' in m)).toHaveLength(count));
  };

  it('runs jobs one at a time in the order received', async () => {
    const posted: HashWorkerResponse[] = [];
    const handle = createHashWorkerHandler(message => posted.push(message), { chunkBytes: 1000 });
    const a = pattern(2500, 1), b = pattern(10, 2);
    const first = new RecordingBlob(a), second = new RecordingBlob(b);
    handle({ id: 1, blob: first.blob });
    handle({ id: 2, blob: second.blob });
    expect(second.slices).toHaveLength(0);
    await settle(posted, 2);
    const results = posted.filter((m): m is { id: number; hex: string } => 'hex' in m);
    expect(results).toEqual([{ id: 1, hex: await oracle(a) }, { id: 2, hex: await oracle(b) }]);
    expect(first.largestSlice).toBe(1000);
    expect(first.wholeReads + second.wholeReads).toBe(0);
  });

  it('removes a queued job on cancel without reading it, and stops a running one', async () => {
    const posted: HashWorkerResponse[] = [];
    const handle = createHashWorkerHandler(message => posted.push(message), { chunkBytes: 100 });
    const running = new RecordingBlob(pattern(100_000)), queued = new RecordingBlob(pattern(500));
    handle({ id: 1, blob: running.blob });
    handle({ id: 2, blob: queued.blob });
    handle({ id: 2, cancel: true });
    handle({ id: 1, cancel: true });
    await settle(posted, 2);
    expect(posted).toContainEqual({ id: 1, cancelled: true });
    expect(posted).toContainEqual({ id: 2, cancelled: true });
    expect(queued.slices).toHaveLength(0);
    expect(running.slices.length).toBeLessThan(5);
    // The handler still works afterwards.
    handle({ id: 3, blob: queued.blob });
    await settle(posted, 3);
    expect(posted.at(-1)).toEqual({ id: 3, hex: await oracle(pattern(500)) });
  });

  it('posts progress at most every 100 ms, and always the final one', async () => {
    const posted: HashWorkerResponse[] = [];
    let clock = 0;
    const handle = createHashWorkerHandler(message => posted.push(message), { chunkBytes: 100, now: () => (clock += 30) });
    handle({ id: 7, blob: new RecordingBlob(pattern(2000)).blob });
    await settle(posted, 1);
    const progress = posted.filter((m): m is { id: number; done: number; total: number } => 'done' in m);
    expect(progress.length).toBeGreaterThan(2);
    expect(progress.length).toBeLessThan(10); // 20 slices, one post per four at 30 ms each
    expect(progress.at(-1)).toEqual({ id: 7, done: 2000, total: 2000 });
  });

  it('reports a read error with its message and continues with the next job', async () => {
    const posted: HashWorkerResponse[] = [];
    const handle = createHashWorkerHandler(message => posted.push(message), { chunkBytes: 100 });
    const broken = new RecordingBlob(pattern(1000));
    broken.failAtSlice = 2;
    handle({ id: 1, blob: broken.blob });
    handle({ id: 2, blob: new RecordingBlob(pattern(50)).blob });
    await settle(posted, 2);
    expect(posted).toContainEqual({ id: 1, error: 'read failed' });
    expect(posted.at(-1)).toEqual({ id: 2, hex: await oracle(pattern(50)) });
  });
});
