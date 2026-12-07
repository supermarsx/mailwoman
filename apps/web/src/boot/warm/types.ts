// Warm-surface registry (t126): shared types. No imports, so any module may
// take these without joining another chunk.

/** A surface the user can open (a pane, a module, a viewer). Free-form, one per registration. */
export type SurfaceId = string;

/**
 * Why a warm-up is asked for, weakest first:
 * `idle` (browser idle after the mailbox is up), `likely` (about to be shown,
 * e.g. a restored tab), `hover` / `focus` (pointer or keyboard is on the
 * control), `pointerdown` (primary button pressed; the click follows),
 * `open` (the user's own request).
 */
export type WarmTrigger = 'idle' | 'likely' | 'hover' | 'focus' | 'pointerdown' | 'open';

/** The separate pieces of work a surface can declare. */
export type WarmPart = 'files' | 'load' | 'catalogs' | 'data' | 'prepare';

export interface WarmSurface {
  id: SurfaceId;
  /** Hashed files to download without executing (hrefs relative to the document, e.g. `./assets/x.js`). */
  files?: () => readonly string[];
  /** Evaluate the chunk: the same dynamic import the lazy component uses. */
  load?: () => Promise<unknown>;
  /** String catalogs to register ahead; the same list the surface asks for at mount. */
  catalogs?: readonly string[];
  /**
   * Optional data read. Runs on hover, focus and pointer-down only (never
   * idle, likely or open) and only once the account's settings are confirmed.
   * Must be deduplicated by the slice or cache it calls, and must honour the signal.
   */
  data?: (signal: AbortSignal) => Promise<unknown>;
  /** Extra warm-up owned by the surface. Must be safe to call again and must honour the signal. */
  prepare?: (signal: AbortSignal) => Promise<unknown>;
  /** Idle order: lower first; undefined = never on idle. */
  idleRank?: number;
  /** What idle may do: download `files` only (default), or also `catalogs` / `load` / `prepare`. */
  idleDepth?: 'files' | 'evaluate';
  /** Extra condition for `idle` and `likely` (capability, feature flag, "a PDF is in view"). */
  when?: () => boolean;
}

/**
 * `warm`: the surface's `load` has completed (or, for a surface without
 * `load`, its files or catalogs have). `data` and `prepare` never make a
 * surface `warm`: they are run again on the next intent.
 */
export type SurfaceWarmState = 'unregistered' | 'cold' | 'queued' | 'warming' | 'warm';

/** Everything the scheduler reads from or asks of its environment. */
export interface WarmHost {
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
  /** Call `fn` in an idle period; returns a cancel function. */
  requestIdle(fn: () => void): () => void;
  /** Whether user input is waiting to be handled (false where unknown). */
  inputPending(): boolean;
  hidden(): boolean;
  /** Call `fn` when the tab is next visible; returns an unsubscribe function. */
  onVisible(fn: () => void): () => void;
  online(): boolean;
  /** Save-Data asked for, or a 2G / slow-2G connection. */
  constrained(): boolean;
  /** `navigator.deviceMemory` in GiB, undefined where not reported. */
  deviceMemory(): number | undefined;
  /** The performance policy came from the server on this page load. */
  policyReady(): boolean;
  /** `web.prefetch.enabled`. */
  prefetchEnabled(): boolean;
  /** `web.prefetch.modules`. */
  prefetchModules(): boolean;
  /** The signed-in account's settings are loaded and belong to this account. */
  settingsConfirmed(): boolean;
  /** Download one file without executing it. */
  prefetchFile(href: string): Promise<unknown>;
  preloadCatalogs(names: readonly string[]): Promise<unknown>;
}

/** Event handlers to spread on the control that opens a surface. */
export interface WarmHandlers {
  onPointerEnter: () => void;
  onPointerLeave: () => void;
  onFocus: () => void;
  onBlur: () => void;
  onPointerDown: (event?: { button?: number }) => void;
}

export interface WarmRegistry {
  /** Add or replace a surface definition. Progress already made for the id is kept. */
  registerSurface(def: WarmSurface): void;
  /**
   * Ask for a warm-up. Resolves (never rejects) when the work this call
   * asked for has settled, was cancelled, or was not allowed.
   */
  warmSurface(id: SurfaceId, trigger: WarmTrigger): Promise<void>;
  surfaceState(id: SurfaceId): SurfaceWarmState;
  /** Handlers for the opening control. The id is looked up at event time, so it may register later. */
  warmHandlers(id: SurfaceId): WarmHandlers;
  /** Queue every surface that has an `idleRank`, one per idle period, lowest rank first. */
  warmIdle(): void;
  /**
   * Sign-out and account switch: cancel queued work and pending dwells, abort
   * the signals of running `data` / `prepare`. Registrations and completed
   * downloads, evaluations and catalogs are kept.
   */
  resetWarm(): void;
  /** Tests: `resetWarm()` and forget every registration and all progress. */
  clearWarm(): void;
}
