export interface DraftPresentationScope {
  accountId: string;
  storageAuthority: string;
  draftId: string;
}

export interface EditorScroll {
  top: number;
  left: number;
}

export interface SourcePosition extends EditorScroll {
  start: number;
  end: number;
  direction: 'forward' | 'backward' | 'none';
}

export interface VisualPosition extends EditorScroll {
  bookmark?: {start: number; end: number; answer?: boolean};
}

export interface DraftPresentation {
  view: 'visual' | 'source';
  split: boolean;
  source?: SourcePosition;
  preview?: EditorScroll;
  visual?: VisualPosition;
  zoom?: number;
  markers?: boolean;
  ribbon?: DraftRibbonTab;
}

const RIBBON_TABS = ['message', 'format', 'insert', 'table', 'picture', 'security', 'delivery', 'layout'] as const;
export type DraftRibbonTab = typeof RIBBON_TABS[number];
export const NATIVE_EDITOR_ZOOM_LEVELS = [75, 100, 125, 150, 200];

const KEY = 'mw.compose.presentation.v1';
const MAX_ENTRIES = 128;
type Entry = [string, unknown];
const scopeKey = ({accountId, storageAuthority, draftId}: DraftPresentationScope) =>
  JSON.stringify([accountId, storageAuthority, draftId]);
const position = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100_000_000;

function scroll(value: unknown): EditorScroll | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const {top, left} = value as Record<string, unknown>;
  if (position(top) && position(left)) return {top, left};
  return undefined;
}

function validate(value: unknown): DraftPresentation | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const {view, split, source, preview, visual, zoom, markers, ribbon} = value as Record<string, unknown>;
  if ((view !== 'visual' && view !== 'source') || typeof split !== 'boolean') return undefined;
  const result: DraftPresentation = {view, split};
  if (typeof zoom === 'number' && NATIVE_EDITOR_ZOOM_LEVELS.includes(zoom)) result.zoom = zoom;
  if (typeof markers === 'boolean') result.markers = markers;
  if (typeof ribbon === 'string' && (RIBBON_TABS as readonly string[]).includes(ribbon)) result.ribbon = ribbon as DraftRibbonTab;
  const previewScroll = scroll(preview);
  if (previewScroll) result.preview = previewScroll;
  const visualScroll = scroll(visual);
  if (visualScroll) {
    result.visual = visualScroll;
    const bookmark = (visual as Record<string, unknown>).bookmark;
    if (bookmark && typeof bookmark === 'object') {
      const {start, end, answer} = bookmark as Record<string, unknown>;
      if (position(start) && position(end) && start <= end) {
        result.visual.bookmark = {start: Math.trunc(start), end: Math.trunc(end), ...(answer === true ? {answer: true} : {})};
      }
    }
  }
  const sourceScroll = scroll(source);
  if (sourceScroll) {
    const {start, end, direction} = source as Record<string, unknown>;
    if (position(start) && position(end) && start <= end && (direction === 'forward' || direction === 'backward' || direction === 'none')) {
      result.source = {...sourceScroll, start: Math.trunc(start), end: Math.trunc(end), direction};
    }
  }
  return result;
}

function read(): Entry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw || raw.length > 200_000) return [];
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.slice(0, MAX_ENTRIES).filter((entry): entry is Entry =>
      Array.isArray(entry) && entry.length === 2 && typeof entry[0] === 'string' && entry[0].length <= 1200);
  } catch {
    return [];
  }
}

function write(entries: Entry[]): void {
  try {
    if (entries.length === 0) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
  } catch { /* Editing remains available with browser storage disabled. */ }
}

export function readDraftPresentation(scope: DraftPresentationScope): DraftPresentation | undefined {
  const key = scopeKey(scope);
  return validate(read().find(([id]) => id === key)?.[1]);
}

export function writeDraftPresentation(scope: DraftPresentationScope, state: DraftPresentation): void {
  const key = scopeKey(scope);
  const safe = validate(state);
  if (safe) write([[key, safe], ...read().filter(([id]) => id !== key)]);
}

export function removeDraftPresentation(scope: DraftPresentationScope): void {
  const key = scopeKey(scope);
  const entries = read();
  const remaining = entries.filter(([id]) => id !== key);
  if (entries.length !== remaining.length) write(remaining);
}

export function clearDraftPresentation(): void {
  write([]);
}
