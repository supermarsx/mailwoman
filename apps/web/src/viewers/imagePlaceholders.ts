// Placeholders for images that show no picture: a blocked remote image in the
// reader, and the same image in the quoted original of a reply or forward.
// One look and one classification for both, so a quote shows what the reader
// showed. Attributes and CSS only; nothing here loads anything.
import { readerStyleDeclarations } from './readerAppearance.ts';

const PH_GIF = `img[data-mw-ph][src^="data:"][src*="R0lGODlhAQABAI"]`;
// A placeholder whose real source was just patched in (Show images) keeps its box
// while the shimmer runs, so the layout does not collapse and re-expand.
const PH_LOADING = 'img[data-mw-ph][data-mw-image-state="loading"]';
const PH_ANY = `img[data-mw-ph]:not([src]),${PH_GIF},${PH_LOADING}`;
const PH_CROSS =
  'linear-gradient(to top right,transparent calc(50% - .75px),rgba(127,127,127,.45) 50%,transparent calc(50% + .75px)),' +
  'linear-gradient(to bottom right,transparent calc(50% - .75px),rgba(127,127,127,.45) 50%,transparent calc(50% + .75px))';
const phKind = (kind: string): string => `img[data-mw-ph="${kind}"]:not([src]),img[data-mw-ph="${kind}"][src^="data:"][src*="R0lGODlhAQABAI"],img[data-mw-ph="${kind}"][data-mw-image-state="loading"]`;

/**
 * Placeholder for an image that is blocked or has nothing to load (the default
 * safe mode). Pure CSS on the `<img>` itself: the element and its position in the
 * document never change, so the in-place hot patcher (which addresses body
 * elements by index and later sets `src`) keeps working. The rules match only
 * while the image has NO `src` (or still the transparent blocked GIF); once a
 * signed source is patched in they stop matching and the picture takes over.
 * No `data:` URL is used (the no-media CSP forbids it); the generic-image look is
 * a gradient cross. The `data-mw-image-state="loading"` shimmer still wins on top.
 *
 *   hidden  tracker-sized (<= 2px) or display:none / visibility:hidden: invisible
 *   sized   width and height declared: that box (aspect-ratio set inline)
 *   partial one dimension declared: the other follows a 2:1 ratio
 *   box     nothing declared: a default 160x80 box
 *   min     a declared dimension <= 16px (spacer/icon): space kept, no chrome
 *   deco    alt="" and nothing declared: collapses to a 1px dot, as a spacer would
 */
export const BLOCKED_IMAGE_STYLE =
  `${PH_ANY}{display:inline-block;box-sizing:border-box;max-width:100%;overflow:hidden;vertical-align:middle;` +
  'border:1px dashed var(--mw-color-border,rgba(127,127,127,.5));border-radius:4px;' +
  'background-color:var(--mw-color-surface,#f3f4f6);color:var(--mw-color-text-dim,#6b7280);' +
  'font:12px/18px ui-sans-serif,system-ui,sans-serif;padding:2px 6px;text-align:start;unicode-bidi:plaintext}' +
  `img[data-mw-ph]:not([src]):not([alt]),img[data-mw-ph]:not([src])[alt=""],${PH_GIF}:not([alt]),${PH_GIF}[alt=""]{background-image:${PH_CROSS}}` +
  `${phKind('box')}{min-width:160px;min-height:80px;height:auto}` +
  `${phKind('partial')}{aspect-ratio:2/1;height:auto;min-width:24px;min-height:12px}` +
  `${phKind('min')}{border:0;background:var(--mw-color-surface,rgba(127,127,127,.15));padding:0;font-size:0;min-width:2px;min-height:2px}` +
  `${phKind('deco')}{border:0;background:none;padding:0;width:1px;height:1px;min-width:0}` +
  `${phKind('hidden')}{visibility:hidden;border:0;background:none;padding:0}`;

type Dim = { px: number } | { pct: number } | null;
function parseDim(value: string | null | undefined): Dim {
  const m = /^\s*(\d+(?:\.\d+)?)\s*(px|%)?\s*(?:!important)?\s*$/i.exec(value ?? '');
  if (!m) return null;
  const n = Number(m[1]);
  return m[2] === '%' ? { pct: n } : { px: n };
}
function styleProp(style: string, name: string): string | null {
  let found: string | null = null;
  for (const part of readerStyleDeclarations(style)) {
    const at = part.indexOf(':');
    if (at > 0 && part.slice(0, at).trim().toLowerCase() === name) found = part.slice(at + 1).trim();
  }
  return found;
}

/** The placeholder kind of `img` (see BLOCKED_IMAGE_STYLE), from its declared
 *  size, visibility and alt text, and the `aspect-ratio` a `sized` box takes. */
export function blockedImageKind(img: Element): { kind: string; ratio?: string } {
  const style = img.getAttribute('style') ?? '';
  const w = parseDim(styleProp(style, 'width') ?? img.getAttribute('width'));
  const h = parseDim(styleProp(style, 'height') ?? img.getAttribute('height'));
  const hiddenStyle = /^none$/i.test(styleProp(style, 'display') ?? '') || /^(?:hidden|collapse)$/i.test(styleProp(style, 'visibility') ?? '');
  const wpx = w && 'px' in w ? w.px : null, hpx = h && 'px' in h ? h.px : null;
  if (hiddenStyle || (wpx !== null && wpx <= 2 && (hpx === null || hpx <= 2)) || (wpx === null && hpx !== null && hpx <= 2)) return { kind: 'hidden' };
  if ((wpx !== null && wpx <= 16) || (hpx !== null && hpx <= 16)) return { kind: 'min' };
  if (w && h) return wpx !== null && hpx !== null ? { kind: 'sized', ratio: `aspect-ratio:${wpx}/${hpx}` } : { kind: 'sized' };
  if (w || h) return { kind: 'partial' };
  return { kind: img.getAttribute('alt') === '' ? 'deco' : 'box' };
}
