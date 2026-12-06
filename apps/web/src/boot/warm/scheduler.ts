// Warm-surface registry (t126): the queue. Pure; the environment is the
// injected host (types.ts `WarmHost`), the permission table is guards.ts.
//
// Rules:
// - Priority: open > pointerdown > focus = hover > likely > idle. A stronger
//   trigger for a surface that is still queued promotes it.
// - Intent work (everything but idle): at most INTENT_CONCURRENCY jobs at
//   once; `open` starts at once regardless.
// - Idle work: one job per idle period, lowest `idleRank` first, not while
//   input is pending, not while an intent job runs, held while the tab is
//   hidden. What idle may do is decided when the job starts, not when queued.
// - Hover and focus wait HOVER_DWELL_MS; leaving before that starts nothing,
//   and leaving while still queued removes the job.
// - Finished downloads, evaluations and catalogs are remembered and not
//   repeated; `data` and `prepare` run again on a later intent, never twice
//   at the same time. A failed part is not remembered, so a later trigger
//   tries it again. Started work is not interrupted; `data` and `prepare`
//   get a signal that `resetWarm()` aborts.

import { allowedParts } from './guards.ts';
import type {
  SurfaceId, SurfaceWarmState, WarmHandlers, WarmHost, WarmPart, WarmRegistry, WarmSurface, WarmTrigger,
} from './types.ts';

/** How long the pointer or focus must rest on a control before warming starts. */
export const HOVER_DWELL_MS = 60;
/** Intent jobs running at once (`open` is not counted against it). */
export const INTENT_CONCURRENCY = 2;

const PRIORITY: Readonly<Record<WarmTrigger, number>> = { idle: 0, likely: 1, hover: 2, focus: 2, pointerdown: 3, open: 4 };
const REMEMBERED: ReadonlySet<WarmPart> = new Set<WarmPart>(['files', 'load', 'catalogs']);

interface Job {
  id: SurfaceId;
  trigger: WarmTrigger;
  /** Decided at request time for intent triggers, at start for idle. */
  parts: Set<WarmPart>;
  /** The surface was waiting for idle before an intent trigger promoted it. */
  fromIdle: boolean;
  seq: number;
  controller: AbortController;
  waiters: (() => void)[];
}

interface Entry {
  def: WarmSurface;
  done: Set<WarmPart>;
  running: Set<WarmPart>;
  queued: Job | null;
}

type DwellKind = 'hover' | 'focus';

export function createWarmRegistry(host: WarmHost): WarmRegistry {
  const entries = new Map<SurfaceId, Entry>();
  const dwells = new Map<string, unknown>();
  const active = new Set<Job>();
  let seq = 0;
  let epoch = 0;
  let runningIntent = 0;
  let runningIdle = false;
  let cancelIdle: (() => void) | null = null;
  let stopWaitingForVisible: (() => void) | null = null;

  const settle = (job: Job): void => { for (const resolve of job.waiters.splice(0)) resolve(); };
  const waitFor = (job: Job): Promise<void> => new Promise<void>((resolve) => { job.waiters.push(resolve); });

  function wanted(entry: Entry, trigger: WarmTrigger): Set<WarmPart> {
    const parts = allowedParts(entry.def, trigger, host);
    for (const part of [...parts]) {
      if (entry.running.has(part) || (REMEMBERED.has(part) && entry.done.has(part))) parts.delete(part);
    }
    return parts;
  }

  function runPart(def: WarmSurface, part: WarmPart, signal: AbortSignal): Promise<unknown> {
    try {
      switch (part) {
        case 'files': return Promise.all((def.files?.() ?? []).map((href) => host.prefetchFile(href)));
        case 'load': return Promise.resolve(def.load?.());
        case 'catalogs': return Promise.resolve(host.preloadCatalogs(def.catalogs ?? []));
        case 'data': return Promise.resolve(def.data?.(signal));
        case 'prepare': return Promise.resolve(def.prepare?.(signal));
      }
    } catch (error) {
      return Promise.reject(error);
    }
  }

  function start(entry: Entry, job: Job): void {
    if (entry.queued === job) entry.queued = null;
    const idle = job.trigger === 'idle';
    const startedIn = epoch;
    if (idle) runningIdle = true; else runningIntent += 1;
    active.add(job);
    const work = [...job.parts].map((part) => {
      entry.running.add(part);
      return runPart(entry.def, part, job.controller.signal).then(
        () => { if (REMEMBERED.has(part)) entry.done.add(part); },
        // Speculative work: a failure (offline, a chunk removed by a deploy,
        // an aborted read) is not reported; the surface loads on demand.
        () => undefined,
      ).then(() => { entry.running.delete(part); });
    });
    void Promise.all(work).then(() => {
      active.delete(job);
      if (startedIn === epoch) { if (idle) runningIdle = false; else runningIntent -= 1; }
      settle(job);
      pump();
    });
  }

  function nextIntent(): [Entry, Job] | null {
    let best: [Entry, Job] | null = null;
    for (const entry of entries.values()) {
      const job = entry.queued;
      if (!job || job.trigger === 'idle') continue;
      if (!best || PRIORITY[job.trigger] > PRIORITY[best[1].trigger]
        || (PRIORITY[job.trigger] === PRIORITY[best[1].trigger] && job.seq < best[1].seq)) best = [entry, job];
    }
    return best;
  }

  function nextIdle(): [Entry, Job] | null {
    let best: [Entry, Job] | null = null;
    for (const entry of entries.values()) {
      const job = entry.queued;
      if (!job || job.trigger !== 'idle') continue;
      const rank = entry.def.idleRank ?? Number.POSITIVE_INFINITY;
      const bestRank = best ? best[0].def.idleRank ?? Number.POSITIVE_INFINITY : Number.POSITIVE_INFINITY;
      if (!best || rank < bestRank || (rank === bestRank && job.seq < best[1].seq)) best = [entry, job];
    }
    return best;
  }

  function onIdle(): void {
    cancelIdle = null;
    if (runningIntent > 0 || runningIdle) return; // pump() runs again when that job ends
    if (host.inputPending()) { pump(); return; }
    if (host.hidden()) {
      stopWaitingForVisible ??= host.onVisible(() => {
        stopWaitingForVisible?.();
        stopWaitingForVisible = null;
        pump();
      });
      return;
    }
    const next = nextIdle();
    if (!next) return;
    const [entry, job] = next;
    entry.queued = null;
    job.parts = wanted(entry, 'idle');
    if (job.parts.size === 0) { settle(job); pump(); return; }
    start(entry, job);
  }

  function pump(): void {
    for (;;) {
      const next = nextIntent();
      if (!next) break;
      if (runningIntent >= INTENT_CONCURRENCY && next[1].trigger !== 'open') break;
      start(next[0], next[1]);
    }
    if (runningIntent === 0 && !runningIdle && cancelIdle === null && stopWaitingForVisible === null && nextIdle()) {
      cancelIdle = host.requestIdle(onIdle);
    }
  }

  const newJob = (id: SurfaceId, trigger: WarmTrigger, parts: Set<WarmPart>): Job =>
    ({ id, trigger, parts, fromIdle: trigger === 'idle', seq: seq++, controller: new AbortController(), waiters: [] });

  function warmSurface(id: SurfaceId, trigger: WarmTrigger): Promise<void> {
    const entry = entries.get(id);
    if (!entry) return Promise.resolve();
    if (trigger === 'idle') {
      if (entry.def.idleRank === undefined) return Promise.resolve();
      entry.queued ??= newJob(id, 'idle', new Set());
      const waiting = waitFor(entry.queued);
      pump();
      return waiting;
    }
    const parts = wanted(entry, trigger);
    if (parts.size === 0) return Promise.resolve();
    let job = entry.queued;
    if (job) {
      if (PRIORITY[trigger] > PRIORITY[job.trigger]) job.trigger = trigger;
      for (const part of parts) job.parts.add(part);
    } else {
      job = newJob(id, trigger, parts);
      entry.queued = job;
    }
    const waiting = waitFor(job);
    pump();
    return waiting;
  }

  function cancelDwell(key: string): void {
    const handle = dwells.get(key);
    if (handle === undefined) return;
    dwells.delete(key);
    host.clearTimeout(handle);
  }

  function warmHandlers(id: SurfaceId): WarmHandlers {
    const enter = (kind: DwellKind) => (): void => {
      const key = `${kind}:${id}`;
      cancelDwell(key);
      dwells.set(key, host.setTimeout(() => { dwells.delete(key); void warmSurface(id, kind); }, HOVER_DWELL_MS));
    };
    const leave = (kind: DwellKind) => (): void => {
      cancelDwell(`${kind}:${id}`);
      const entry = entries.get(id);
      const job = entry?.queued;
      if (!entry || !job || job.trigger !== kind) return;
      if (job.fromIdle) { job.trigger = 'idle'; job.parts = new Set(); pump(); return; }
      entry.queued = null;
      job.controller.abort();
      settle(job);
    };
    return {
      onPointerEnter: enter('hover'),
      onPointerLeave: leave('hover'),
      onFocus: enter('focus'),
      onBlur: leave('focus'),
      onPointerDown: (event) => {
        if (event && typeof event.button === 'number' && event.button !== 0) return;
        void warmSurface(id, 'pointerdown');
      },
    };
  }

  function surfaceState(id: SurfaceId): SurfaceWarmState {
    const entry = entries.get(id);
    if (!entry) return 'unregistered';
    if (entry.running.size > 0) return 'warming';
    if (entry.queued) return 'queued';
    const warm = entry.def.load ? entry.done.has('load') : entry.done.size > 0;
    return warm ? 'warm' : 'cold';
  }

  function resetWarm(): void {
    epoch += 1;
    runningIntent = 0;
    runningIdle = false;
    for (const key of [...dwells.keys()]) cancelDwell(key);
    cancelIdle?.();
    cancelIdle = null;
    stopWaitingForVisible?.();
    stopWaitingForVisible = null;
    for (const entry of entries.values()) {
      const job = entry.queued;
      if (!job) continue;
      entry.queued = null;
      job.controller.abort();
      settle(job);
    }
    for (const job of active) job.controller.abort();
  }

  return {
    registerSurface(def) {
      const existing = entries.get(def.id);
      if (existing) existing.def = def;
      else entries.set(def.id, { def, done: new Set(), running: new Set(), queued: null });
    },
    warmSurface,
    surfaceState,
    warmHandlers,
    warmIdle() {
      for (const entry of entries.values()) if (entry.def.idleRank !== undefined) void warmSurface(entry.def.id, 'idle');
    },
    resetWarm,
    clearWarm() {
      resetWarm();
      entries.clear();
    },
  };
}
