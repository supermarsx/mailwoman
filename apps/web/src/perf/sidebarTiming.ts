// Local User Timing measures for the folder sidebar, folder clicks and mailbox
// switches (t120). They exist for DevTools and for the measurement spec
// `e2e/sidebar-perf.spec.ts`; read them with
// `performance.getEntriesByType('measure')`.
//
//   mw:sidebar-ready       account verified -> the first frame with the folder tree attached
//                          detail { source: 'snapshot-ram'|'snapshot-disk'|'network',
//                                   kind: 'boot'|'switch' }
//   mw:folder-highlight    folder click -> the frame that shows the row as selected
//   mw:folder-rows         folder click -> the frame after the list's rows were set
//                          detail { source: 'ram'|'disk'|'network' }
//   mw:mailbox-switch-ack  mailbox pick -> the frame that shows the switch in progress
//   mw:mailbox-switch      mailbox pick -> the first frame with the destination's folder tree
//
// Nothing here is sent anywhere: no request, no storage, and none of these are
// part of the `/api/client-timing` beacon (perf/clientTiming.ts). `detail`
// carries only the fixed words above: no ids, names, addresses or counts.
// At most KEEP of this module's measures stay in the performance timeline.
// Every entry point is wrapped: measuring never throws and never changes what
// the app does.

export type SidebarSource = 'snapshot-ram' | 'snapshot-disk' | 'network';
export type SidebarKind = 'boot' | 'switch';
export type FolderRowsSource = 'ram' | 'disk' | 'network';

export const SIDEBAR_MEASURES = ['mw:sidebar-ready', 'mw:folder-highlight', 'mw:folder-rows', 'mw:mailbox-switch-ack', 'mw:mailbox-switch'] as const;
export type SidebarMeasure = typeof SIDEBAR_MEASURES[number];

/** Measures kept in the timeline; it is pruned back to this when it reaches twice as many. */
export const KEEP = 50;
/** Frames a highlight or acknowledgement is waited for before the click is forgotten. */
const MAX_FRAMES = 120;
/** A mailbox pick older than this when an account is verified belongs to an earlier, abandoned switch. */
const STALE_MS = 60_000;

export interface SidebarTimingDeps {
  now(): number;
  /** Run `fn` at the next animation frame (or soon, where there are no frames). */
  frame(fn: () => void): void;
  /** Run `fn` after the next frame has been painted. */
  afterPaint(fn: () => void): void;
  measure(name: SidebarMeasure, start: number, end: number, detail: Readonly<Record<string, string>> | undefined): void;
  clear(name: SidebarMeasure): void;
}

interface Kept { name: SidebarMeasure; start: number; end: number; detail: Readonly<Record<string, string>> | undefined }

export function browserSidebarDeps(): SidebarTimingDeps {
  const frame = (fn: () => void): void => {
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => fn());
    else setTimeout(fn, 0);
  };
  return {
    now: () => performance.now(),
    frame,
    afterPaint: (fn) => frame(() => setTimeout(fn, 0)),
    measure: (name, start, end, detail) => { performance.measure(name, { start, end, ...(detail ? { detail } : {}) }); },
    clear: (name) => { performance.clearMeasures(name); },
  };
}

export class SidebarTiming {
  private kept: Kept[] = [];
  private verified: { at: number; kind: SidebarKind; switchStart: number | null } | null = null;
  private source: SidebarSource | null = null;
  private switchStart: number | null = null;
  private ackSeq = 0;
  /** The verification whose tree is being waited for, so repeated reports start one wait. */
  private treeWait: object | null = null;
  private clickSeq = 0;
  private click: { at: number; seq: number; rows: boolean } | null = null;

  constructor(private readonly deps: SidebarTimingDeps) {}

  /** The account was verified (boot: `me()` answered; switch: the destination's identity was validated). */
  accountVerified(kind: SidebarKind): void {
    try {
      const at = this.deps.now(), started = this.switchStart;
      this.switchStart = null;
      // A pick that never reached verification (refused, superseded) is not this switch's start.
      this.verified = { at, kind, switchStart: kind === 'switch' && started !== null && at - started < STALE_MS ? started : null };
      this.source = null;
      this.click = null;
    } catch { /* measuring never reaches the app */ }
  }

  /**
   * A folder list for the verified account is about to be set, and where it came
   * from. The first one counts. Call it BEFORE the list is set: the effect that
   * reports the tree runs inside the setter.
   */
  foldersSet(source: SidebarSource): void {
    if (this.verified !== null && this.source === null) this.source = source;
  }

  /**
   * The sidebar is to show an enabled folder tree (call from an effect).
   * `attached` says whether a folder row is in the document. The measure ends
   * on the first animation frame that has one, never inside the task that
   * inserted it: a large tree is mounted in one long task, and nothing can be
   * seen or clicked before that task ends.
   */
  treeShown(attached: () => boolean = () => true): void {
    try {
      const verified = this.verified, source = this.source;
      if (verified === null || source === null || this.treeWait === verified) return;
      this.treeWait = verified;
      this.awaitFrame(attached, () => this.verified === verified, (end) => {
        this.verified = null;
        this.source = null;
        this.record('mw:sidebar-ready', verified.at, end, { source, kind: verified.kind });
        if (verified.switchStart !== null) this.record('mw:mailbox-switch', verified.switchStart, end, undefined);
      }, () => { if (this.treeWait === verified) this.treeWait = null; });
    } catch { /* ignore */ }
  }

  /** The user picked a folder. `highlighted` says whether its row shows as selected. */
  folderClicked(highlighted: () => boolean): void {
    try {
      const click = { at: this.deps.now(), seq: ++this.clickSeq, rows: false };
      this.click = click;
      this.awaitFrame(highlighted, () => click.seq === this.clickSeq, (end) => this.record('mw:folder-highlight', click.at, end, undefined));
    } catch { /* ignore */ }
  }

  /** The clicked folder's list was set from `source`. The first one after a click counts. */
  folderRows(source: FolderRowsSource): void {
    try {
      const click = this.click;
      if (click === null || click.rows) return;
      click.rows = true;
      this.deps.afterPaint(() => {
        try { this.record('mw:folder-rows', click.at, this.deps.now(), { source }); } catch { /* ignore */ }
      });
    } catch { /* ignore */ }
  }

  /** The user picked another mailbox. `acknowledged` says whether the picker shows the switch. */
  switchClicked(acknowledged: () => boolean): void {
    try {
      const at = this.deps.now(), seq = ++this.ackSeq;
      this.switchStart = at;
      this.awaitFrame(acknowledged, () => seq === this.ackSeq, (end) => this.record('mw:mailbox-switch-ack', at, end, undefined));
    } catch { /* ignore */ }
  }

  /** The switch failed or was refused: nothing more is measured for it. */
  switchEnded(): void {
    this.switchStart = null;
  }

  /** The measures this module holds, oldest first (tests). */
  entries(): readonly Readonly<Kept>[] {
    return this.kept;
  }

  private awaitFrame(ready: () => boolean, current: () => boolean, done: (end: number) => void, gaveUp?: () => void): void {
    let frames = 0;
    const step = (): void => {
      try {
        if (!current()) return;
        if (ready()) { done(this.deps.now()); return; }
        if (++frames < MAX_FRAMES) this.deps.frame(step);
        else gaveUp?.();
      } catch { /* ignore */ }
    };
    this.deps.frame(step);
  }

  private record(name: SidebarMeasure, start: number, end: number, detail: Readonly<Record<string, string>> | undefined): void {
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return;
    this.deps.measure(name, start, end, detail);
    this.kept.push({ name, start, end, detail });
    if (this.kept.length < KEEP * 2) return;
    // Prune: the timeline has no "remove one entry", so drop this module's
    // names and write the newest KEEP back with their original times.
    this.kept = this.kept.slice(-KEEP);
    for (const known of SIDEBAR_MEASURES) this.deps.clear(known);
    for (const entry of this.kept) this.deps.measure(entry.name, entry.start, entry.end, entry.detail);
  }
}

let shared: SidebarTiming | null | undefined;
function instance(): SidebarTiming | null {
  if (shared !== undefined) return shared;
  try {
    shared = typeof performance !== 'undefined' && typeof performance.now === 'function' && typeof performance.measure === 'function'
      ? new SidebarTiming(browserSidebarDeps()) : null;
  } catch {
    shared = null;
  }
  return shared;
}

export function markAccountVerified(kind: SidebarKind): void { instance()?.accountVerified(kind); }
export function markFoldersSet(source: SidebarSource): void { instance()?.foldersSet(source); }
export function markSidebarTreeShown(attached?: () => boolean): void { instance()?.treeShown(attached); }
export function markFolderClicked(highlighted: () => boolean): void { instance()?.folderClicked(highlighted); }
export function markFolderRows(source: FolderRowsSource): void { instance()?.folderRows(source); }
export function markSwitchClicked(acknowledged: () => boolean): void { instance()?.switchClicked(acknowledged); }
export function markSwitchEnded(): void { instance()?.switchEnded(); }
/** Tests: forget the page's state. */
export function resetSidebarTiming(): void { shared = undefined; }
