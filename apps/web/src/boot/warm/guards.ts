// Warm-surface registry (t126): the one place that decides which parts of a
// surface may be warmed for a trigger. Pure: everything is read through the
// host, so the table below is what the tests check row by row.
//
// | condition                    | idle            | likely       | hover / focus | pointerdown        | open |
// |------------------------------|-----------------|--------------|---------------|--------------------|------|
// | fresh policy, prefetch on    | required        | required     | required      | required           | -    |
// | `web.prefetch.modules`       | load, prepare   | required     | -             | -                  | -    |
// | Save-Data or 2G              | block           | block        | block         | `load` only        | -    |
//   (`data` is listed in DATA_TRIGGERS for hover, focus and pointerdown only;
//    idle, likely and open never get it, whatever the host says.)
// | tab hidden                   | block           | block        | -             | -                  | -    |
// | offline                      | block           | block        | block         | `data` blocked     | -    |
// | settings confirmed           | (no data)       | (no data)    | for `data`    | for `data`         | (no data) |
// | deviceMemory <= 2 GiB        | `files` only    | `files` only | -             | -                  | -    |
// | surface `when()`             | required        | required     | -             | -                  | -    |
//
// `data` runs on hover, focus and pointer-down (a press), never on idle,
// likely or open (user decisions 2026-12-06, t126 Q4 and the 21:40 UTC
// amendment). On pointer-down it also needs a connection that is online and
// not Save-Data/2G: the press only buys ~100 ms, and on a constrained link a
// read the user may not open is not worth its bytes.
// `open` is the user's own request and is not held back by any of these.

import type { WarmHost, WarmPart, WarmSurface, WarmTrigger } from './types.ts';

/** Triggers on which a surface's `data` warmer may run. */
export const DATA_TRIGGERS: readonly WarmTrigger[] = Object.freeze(['hover', 'focus', 'pointerdown'] as const);

/** At or below this many GiB of device memory, idle and likely warming download only. */
export const LOW_MEMORY_GIB = 2;

function when(def: WarmSurface): boolean {
  if (!def.when) return true;
  try { return def.when() === true; } catch { return false; }
}

/** The parts of `def` that `trigger` may run now. Empty when nothing is allowed. */
export function allowedParts(def: WarmSurface, trigger: WarmTrigger, host: WarmHost): Set<WarmPart> {
  const declared: Record<WarmPart, boolean> = {
    files: def.files !== undefined,
    load: def.load !== undefined,
    catalogs: def.catalogs !== undefined && def.catalogs.length > 0,
    data: def.data !== undefined,
    prepare: def.prepare !== undefined,
  };
  const out = new Set<WarmPart>();
  const add = (...parts: WarmPart[]): void => { for (const part of parts) if (declared[part]) out.add(part); };

  if (trigger === 'open') { add('files', 'load', 'catalogs', 'prepare'); return out; }
  if (!host.policyReady() || !host.prefetchEnabled()) return out;

  const constrained = host.constrained();
  const data = (): void => {
    if (DATA_TRIGGERS.includes(trigger) && !constrained && host.online() && host.settingsConfirmed()) add('data');
  };
  if (trigger === 'pointerdown') {
    add('load');
    if (!constrained) add('files', 'catalogs', 'prepare');
    data();
    return out;
  }
  if (constrained || !host.online()) return out;

  if (trigger === 'hover' || trigger === 'focus') {
    add('files', 'load', 'catalogs', 'prepare');
    data();
    return out;
  }

  if (host.hidden() || !when(def)) return out;
  const lowMemory = (host.deviceMemory() ?? Number.POSITIVE_INFINITY) <= LOW_MEMORY_GIB;

  if (trigger === 'likely') {
    if (!host.prefetchModules()) return out;
    add('files');
    if (!lowMemory) add('load', 'catalogs', 'prepare');
    return out;
  }

  // idle
  if (def.idleRank === undefined) return out;
  add('files');
  if (lowMemory || def.idleDepth !== 'evaluate') return out;
  add('catalogs');
  if (host.prefetchModules()) add('load', 'prepare');
  return out;
}
