import type { ClientTiming, MessageLoad, TimingKind } from './clientTiming.ts';

/** Registry keys shared by Settings and the browser timing collector. */
export const KIND_SETTING: Readonly<Record<TimingKind, string>> = {
  folder: 'observability.clientTiming.folderLoads',
  message: 'observability.clientTiming.messageLoads',
};

let collector: ClientTiming | undefined;
let loadingCollector = false;
let usableAt: number | undefined;

/** Load the collector after the first populated list, keeping its timestamp. */
export function noteMailboxList(loading: boolean, rowCount: number): void {
  if (collector) {
    collector.noteList(loading, rowCount);
    return;
  }
  if (loading || rowCount < 1 || typeof globalThis.performance?.now !== 'function') return;
  if (usableAt === undefined) {
    try { usableAt = performance.now(); } catch { return; }
  }
  if (loadingCollector) return;
  loadingCollector = true;
  void import('./clientTiming.ts').then(({ClientTiming, browserDeps}) => {
    collector = new ClientTiming(browserDeps());
    if (usableAt !== undefined) collector.markUsable(usableAt);
  }).catch(() => undefined).finally(() => { loadingCollector = false; });
}

export function noteFolderSelected(): void {
  collector?.noteFolderSelected();
}

/** A message open began; call `.done(cached)` when its headers and body are set. */
export function beginMessageLoad(): MessageLoad | undefined {
  return collector?.beginMessage();
}
