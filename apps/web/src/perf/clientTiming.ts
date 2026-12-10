// Browser load-time collection for signed-in sessions (admin Observability >
// Client load times). Server side: `crates/mw-server/src/client_timing.rs`.
//
// Once per page load, after the mailbox list has shown rows (so never on the
// sign-in or any anonymous screen), this reads Navigation Timing, paint timing,
// largest contentful paint and the app's own "time to usable", and sends ONE
// small beacon:
//
//   POST /api/client-timing  { device?: 'desktop'|'mobile',
//                              metrics: [{ name, ms }] }
//
// Interactions are measured too, from the user's intent to the painted result, and
// batched into one beacon every few seconds (same endpoint, same shape):
//   folderLoadCold / folderLoadCached   pick a folder -> its list is painted
//   messageLoadCold / messageLoadCached open a message -> reader data is set
//   messageReadableCold / Cached        open a message -> readable frame is painted
//   messageImagesCold / Cached          open a message -> requested images settle
// "Cached" means the browser already held the data (read cache or prefetch);
// "cold" waited on the network. Each is also a performance.measure (`mw:folder`,
// `mw:message`) for DevTools. No folder or message id, name or kind is sent.
//
// Nothing else is sent: no URL, path, account, address, user agent or clock
// time. The server keeps only counts in fixed histograms.
//
// It sends nothing when the server's `/api/policy` says collection is off, when
// this session is not in the admin-set sample, when Do Not Track or Global
// Privacy Control is on (as the analytics tag does), when the browser lacks
// `performance`, or when anything throws. It never blocks the UI and never throws.

import { apiFetch } from '../api/http.ts';
import { withBase } from '../api/basePath.ts';
import { loadClientPolicy, clientPolicy } from '../api/policy.ts';
import { settings } from '../api/settings.ts';
import { takeRateReport } from '../api/rateAware.ts';
import { KIND_SETTING } from './clientTimingHooks.ts';

export type TimingMetric =
  | 'timeToUsable' | 'ttfb' | 'dcl' | 'load' | 'fcp' | 'lcp' | 'folderOpen'
  | 'folderLoadCold' | 'folderLoadCached' | 'messageLoadCold' | 'messageLoadCached'
  | 'messageReadableCold' | 'messageReadableCached' | 'messageImagesCold' | 'messageImagesCached';
/** The two interaction feature sets; each has its own admin default and user switch. */
export type TimingKind = 'folder' | 'message';
export interface TimingSample { name: TimingMetric; ms: number }
export interface TimingPayload { device?: 'desktop' | 'mobile'; metrics: TimingSample[] }

/** The server clamps to this; the client does the same so nothing is lost to a 400. */
export const MAX_MS = 120_000;
const ENDPOINT = '/api/client-timing';

export interface Deps {
  /** Milliseconds since navigation start (`performance.now()`). */
  now(): number;
  /** Current performance entries by type; may throw when unsupported. */
  entries(type: string): PerformanceEntry[];
  supported(): boolean;
  /** 0 <= r < 1. */
  random(): number;
  privacySignal(): boolean;
  device(): 'desktop' | 'mobile' | undefined;
  /** Run `fn` once the page has loaded and the main thread is idle. */
  whenSettled(fn: () => void): void;
  /** Run `fn` when the page is being hidden or closed. */
  onHide(fn: () => void): void;
  policy(): Promise<{ enabled: boolean; sampleRatePercent: number; folderLoads?: boolean; messageLoads?: boolean; progressiveMessageLoads?: boolean }>;
  /** The person's own switch for a feature set (live: Settings can change it any time). */
  kindEnabled(kind: TimingKind): boolean;
  /** Run `fn` after the next frame has been painted. */
  afterPaint(fn: () => void): void;
  /** Run `fn` once after `ms`. */
  later(fn: () => void, ms: number): void;
  /** Record a DevTools measure; may do nothing. */
  measure(name: string, startMs: number, endMs: number): void;
  send(payload: TimingPayload, keepalive?: boolean): Promise<void>;
  /** Largest contentful paint (ms) or null. */
  lcp(): number | null;
}

function round(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
  return Math.min(MAX_MS, Math.round(value));
}

export function browserDeps(): Deps {
  let lcpMs: number | null = null;
  try {
    if (typeof PerformanceObserver !== 'undefined') {
      const observer = new PerformanceObserver((list) => {
        const last = list.getEntries().at(-1);
        if (last !== undefined) lcpMs = last.startTime;
      });
      observer.observe({ type: 'largest-contentful-paint', buffered: true });
    }
  } catch {
    // LCP is optional.
  }
  return {
    now: () => performance.now(),
    entries: (type) => performance.getEntriesByType(type),
    supported: () => typeof performance !== 'undefined' && typeof performance.now === 'function' && typeof performance.getEntriesByType === 'function',
    random: () => Math.random(),
    privacySignal: () => {
      const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
      return nav.doNotTrack === '1' || nav.globalPrivacyControl === true;
    },
    device: () => {
      const hinted = (navigator as Navigator & { userAgentData?: { mobile?: boolean } }).userAgentData?.mobile;
      if (hinted === true) return 'mobile';
      if (typeof matchMedia !== 'function') return hinted === false ? 'desktop' : undefined;
      return matchMedia('(max-width: 820px)').matches ? 'mobile' : 'desktop';
    },
    whenSettled: (fn) => {
      const idle = (): void => {
        const ric = (globalThis as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
        if (typeof ric === 'function') ric(fn, { timeout: 3000 });
        else setTimeout(fn, 1000);
      };
      if (document.readyState === 'complete') idle();
      else addEventListener('load', () => setTimeout(idle, 0), { once: true });
    },
    onHide: (fn) => addEventListener('pagehide', fn, { once: true }),
    kindEnabled: (kind) => settings()[KIND_SETTING[kind]]?.value !== false,
    afterPaint: (fn) => {
      if (typeof requestAnimationFrame !== 'function') { setTimeout(fn, 0); return; }
      requestAnimationFrame(() => setTimeout(fn, 0));
    },
    later: (fn, ms) => { setTimeout(fn, ms); },
    measure: (name, startMs, endMs) => {
      try {
        if (typeof performance.measure === 'function') performance.measure(name, { start: startMs, end: endMs });
      } catch {
        // DevTools only.
      }
    },
    policy: async () => {
      await loadClientPolicy();
      return clientPolicy().clientTiming ?? { enabled: false, sampleRatePercent: 0 };
    },
    send: async (payload, keepalive) => {
      const rate = takeRateReport();
      await apiFetch(withBase(ENDPOINT), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        // t106: how many 429s this page saw, retried and gave up on since the last report (counts only).
        body: JSON.stringify({ ...payload, ...(rate !== null ? { rate } : {}) }),
        ...(keepalive ? { keepalive: true } : {}),
      });
    },
    lcp: () => lcpMs,
  };
}

/** Collect the page-load metrics that exist now. Only whitelisted names, integer ms. */
export function collectLoadMetrics(deps: Deps, usableMs: number | null): TimingSample[] {
  const out: TimingSample[] = [];
  const push = (name: TimingMetric, value: unknown): void => {
    const ms = round(value);
    if (ms !== null) out.push({ name, ms });
  };
  push('timeToUsable', usableMs);
  try {
    const nav = deps.entries('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (nav !== undefined) {
      push('ttfb', nav.responseStart);
      if (nav.domContentLoadedEventEnd > 0) push('dcl', nav.domContentLoadedEventEnd);
      if (nav.loadEventEnd > 0) push('load', nav.loadEventEnd);
    }
  } catch {
    // Navigation Timing unavailable: the other metrics still go.
  }
  try {
    const fcp = deps.entries('paint').find((entry) => entry.name === 'first-contentful-paint');
    if (fcp !== undefined) push('fcp', fcp.startTime);
  } catch {
    // Paint Timing unavailable.
  }
  const lcp = deps.lcp();
  if (lcp !== null) push('lcp', lcp);
  return out;
}

/** Handle for one message open. Share it only with the view that owns that open. */
export interface MessageLoad {
  done(cached: boolean): void;
  presented(): void;
  images(progress: {total: number; pending: number}): void;
  cancel(): void;
}
const noopMessage: MessageLoad = { done() {}, presented() {}, images() {}, cancel() {} };
/** Most samples held for one beacon (the server accepts 16) and how long they wait. */
const MAX_QUEUE = 12;
const BATCH_MS = 5000;

export class ClientTiming {
  private usableMs: number | null = null;
  private sent = false;
  private armed = false;
  private folderStart: number | null = null;
  private folderSawLoading = false;
  private folderFresh = false;
  private messageSeq = 0;
  private queue: TimingSample[] = [];
  private queueTimer = false;
  private kinds: Record<TimingKind, boolean> = { folder: false, message: false };
  private progressiveMessages = false;
  private decision: Promise<boolean> | null = null;

  constructor(private readonly deps: Deps) {}

  /** The list has shown rows for the first time this page load. */
  markUsable(at?: number): void {
    try {
      if (this.usableMs !== null || !this.deps.supported()) return;
      this.usableMs = round(at ?? this.deps.now());
      if (this.usableMs === null || this.deps.privacySignal()) return;
      // Ask now, so the decision is known when the page is hidden.
      this.decision = this.decide();
      this.deps.onHide(() => void this.flush(true));
      this.deps.whenSettled(() => void this.flush());
      this.armed = true;
    } catch {
      this.armed = false;
    }
  }

  /** The list's loading state and row count changed (call from an effect). */
  noteList(loading: boolean, rowCount: number): void {
    try {
      if (this.usableMs === null && !loading && rowCount > 0) this.markUsable();
      if (this.folderStart === null) return;
      if (this.folderFresh) {
        // First report after the pick: rows already there and no fetch = cached.
        this.folderFresh = false;
        if (loading) this.folderSawLoading = true;
        else if (rowCount > 0) this.finishFolder(false);
        else this.folderStart = null; // empty folder, nothing to compare
      } else if (loading) this.folderSawLoading = true;
      else if (this.folderSawLoading) this.finishFolder(true);
    } catch {
      // Measurement must never reach the UI.
    }
  }

  /** The user picked a folder after the first usable list. A new pick restarts the clock. */
  noteFolderSelected(): void {
    try {
      this.folderStart = null;
      if (!this.armed || !this.deps.kindEnabled('folder')) return;
      this.folderStart = this.deps.now();
      this.folderSawLoading = false;
      this.folderFresh = true;
    } catch {
      // ignore
    }
  }

  private finishFolder(cold: boolean): void {
    const start = this.folderStart;
    this.folderStart = null;
    if (start === null) return;
    // Painted, not merely set: the rows must have reached the screen.
    this.deps.afterPaint(() => this.record('folder', cold ? 'folderLoadCold' : 'folderLoadCached', 'mw:folder', start));
  }

  /**
   * Capture data availability separately from frame presentation and image
   * completion. Newer opens supersede measurements still waiting to paint.
   */
  beginMessage(): MessageLoad {
    try {
      const seq = ++this.messageSeq;
      if (!this.armed || !this.deps.kindEnabled('message')) return noopMessage;
      const start = this.deps.now();
      let cached: boolean | undefined;
      let readable = false;
      let imagesFinished = false;
      let imagesReady = false;
      const current = () => seq === this.messageSeq;
      const stage = (name: TimingMetric, measure: string, progressive = false): void => {
        try {
          this.deps.afterPaint(() => {
            if (current()) this.record('message', name, measure, start, progressive);
          });
        } catch { /* Measurement must not reach the reader. */ }
      };
      const recordImages = () => stage(cached ? 'messageImagesCached' : 'messageImagesCold', 'mw:message-images', true);
      return {
        done: (fromCache) => {
          if (!current() || cached !== undefined) return;
          cached = fromCache;
          stage(cached ? 'messageLoadCached' : 'messageLoadCold', 'mw:message');
        },
        presented: () => {
          if (!current() || cached === undefined || readable) return;
          readable = true;
          stage(cached ? 'messageReadableCached' : 'messageReadableCold', 'mw:message-readable', true);
          if (imagesReady) recordImages();
        },
        images: ({total, pending}) => {
          if (!current() || cached === undefined || imagesFinished || pending !== 0 || !Number.isSafeInteger(total) || total < 0) return;
          imagesFinished = true;
          if (total === 0) return;
          imagesReady = true;
          if (readable) recordImages();
        },
        cancel: () => { if (current()) this.messageSeq++; },
      };
    } catch {
      return noopMessage;
    }
  }

  private record(kind: TimingKind, name: TimingMetric, measure: string, start: number, progressive = false): void {
    try {
      const end = this.deps.now();
      this.deps.measure(measure, start, end);
      const ms = round(end - start);
      if (ms === null || !this.kinds[kind] || !this.deps.kindEnabled(kind) || progressive && !this.progressiveMessages) return;
      if (this.queue.length >= MAX_QUEUE) return;
      this.queue.push({ name, ms });
      if (!this.queueTimer) {
        this.queueTimer = true;
        this.deps.later(() => { this.queueTimer = false; void this.drain(); }, BATCH_MS);
      }
    } catch {
      // ignore
    }
  }

  private async drain(keepalive = false): Promise<void> {
    const batch = this.queue.splice(0, MAX_QUEUE);
    await this.post(batch, keepalive);
  }

  private decide(): Promise<boolean> {
    return this.deps.policy().then(
      (p) => {
        const on = p.enabled && p.sampleRatePercent > 0 && this.deps.random() * 100 < p.sampleRatePercent;
        // An older server sends no flags and would refuse the new names: off.
        this.kinds = { folder: on && p.folderLoads === true, message: on && p.messageLoads === true };
        this.progressiveMessages = p.progressiveMessageLoads === true;
        return on;
      },
      () => false,
    );
  }

  private async post(metrics: TimingSample[], keepalive = false): Promise<void> {
    try {
      if (metrics.length === 0 || this.decision === null || !(await this.decision)) return;
      const payload: TimingPayload = { metrics };
      const device = this.deps.device();
      if (device !== undefined) payload.device = device;
      await this.deps.send(payload, keepalive);
    } catch {
      // A lost beacon is fine.
    }
  }

  private async flush(keepalive = false): Promise<void> {
    const load = this.sent ? [] : collectLoadMetrics(this.deps, this.usableMs);
    this.sent = true;
    await Promise.all([this.post(load, keepalive), this.drain(keepalive)]);
  }
}
