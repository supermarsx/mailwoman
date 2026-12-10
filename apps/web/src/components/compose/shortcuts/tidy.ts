// Tidy (t127 §5.4): the text transforms and the report line. Pure functions
// over strings; `nativeTidy.ts`, `pmTidy.ts` and `plain.ts` apply them to their
// own model and decide what is in scope. Tidy never enters the quoted original,
// the signature, `pre` / `code`, or table structure, and one run is one undo
// step.

import { loadCatalog, t } from '../../../i18n/index.ts';
import { curlQuotes, straightenQuotes } from './autoformat/quotes.ts';
import type { CommandId } from './types.ts';

void loadCatalog('compose-shortcuts');

export interface TidyCounts {
  /** Runs of spaces reduced, trailing spaces and spaces before punctuation removed. */
  spaces: number;
  emptyParagraphs: number;
  quotes: number;
  /** Elements or text runs whose font, size or colour was removed. */
  formats: number;
}

export const noCounts = (): TidyCounts => ({ spaces: 0, emptyParagraphs: 0, quotes: 0, formats: 0 });

export type TidyCommand = Extract<CommandId, `tidy.${string}`>;
export const isTidyCommand = (id: CommandId): id is TidyCommand => id.startsWith('tidy.');

/** What each Tidy command does, as steps the adapters run in order. */
export function tidySteps(id: TidyCommand, typography: boolean): ('spaces' | 'emptyParagraphs' | 'matchFont' | 'cleanPasted' | 'curl' | 'straighten')[] {
  switch (id) {
    case 'tidy.spaces': return ['spaces'];
    case 'tidy.emptyParagraphs': return ['emptyParagraphs'];
    case 'tidy.matchFont': return ['matchFont'];
    case 'tidy.cleanPasted': return ['cleanPasted'];
    case 'tidy.curlQuotes': return ['curl'];
    case 'tidy.straightenQuotes': return ['straighten'];
    // The key: the first two entries, and curly quotes when typography is switched on.
    case 'tidy.selection': return typography ? ['spaces', 'emptyParagraphs', 'curl'] : ['spaces', 'emptyParagraphs'];
  }
}

const isFrench = (lang: string | undefined): boolean => (lang ?? '').toLowerCase().split('-')[0] === 'fr';

/**
 * Extra spaces of one run of text: runs of spaces or no-break spaces between
 * words become one space; a space before `, . ; : ! ?` goes (in French a
 * space before `; : ! ?` becomes a narrow no-break space instead); with
 * `trimEnd`, spaces at the end go. Indentation at the start of a line is kept.
 */
export function tidySpaces(text: string, options: { lang?: string | undefined; trimEnd?: boolean } = {}): { text: string; changes: number } {
  let changes = 0;
  const french = isFrench(options.lang);
  let out = text.replace(/(?<=\S)[ \u00a0]{2,}(?=\S)/g, () => { changes += 1; return ' '; });
  // Only where the mark ends a word (a space or the end follows): `:)`, `.5` and `.net` are left alone.
  out = out.replace(/(?<=\S)([ \u00a0\u202f]+)([,.;:!?])(?=\s|$)/g, (match, _space: string, mark: string) => {
    const next = french && mark !== ',' && mark !== '.' ? `\u202f${mark}` : mark;
    if (next !== match) changes += 1;
    return next;
  });
  if (options.trimEnd) out = out.replace(/[ \u00a0]+$/gm, () => { changes += 1; return ''; });
  return { text: out, changes };
}

/** Plain text: runs of two or more blank lines become one; with `edges`, blank lines at the start and end go. */
export function tidyBlankLines(text: string, edges = true): { text: string; changes: number } {
  let changes = 0;
  let out = text.replace(/(\n[ \t]*){3,}/g, (run) => { changes += run.split('\n').length - 3; return '\n\n'; });
  if (edges) {
    out = out.replace(/^(?:[ \t]*\n)+/, (run) => { changes += run.split('\n').length - 1; return ''; });
    out = out.replace(/(?:\n[ \t]*)+$/, (run) => { changes += run.split('\n').length - 1; return ''; });
  }
  return { text: out, changes };
}

export function tidyQuotes(text: string, mode: 'curl' | 'straighten', lang: string | undefined): { text: string; changes: number } {
  const out = mode === 'curl' ? curlQuotes(text, lang) : straightenQuotes(text);
  let changes = 0;
  if (out !== text) {
    // Count the marks that changed; the French style adds a character per quote, so compare by walking the source.
    for (const character of text) if ((mode === 'curl' ? '"\'' : '“”„‘’‚«»').includes(character)) changes += 1;
    if (mode === 'curl') changes -= [...out].filter((character) => character === '"' || character === "'").length;
  }
  return { text: out, changes: Math.max(changes, out === text ? 0 : 1) };
}

/** The status line after a run: what was changed, or that nothing needed changing. */
export function tidyReport(counts: TidyCounts): string {
  const parts: string[] = [];
  if (counts.spaces > 0) parts.push(t('cs-tidy-spaces', { count: counts.spaces }));
  if (counts.emptyParagraphs > 0) parts.push(t('cs-tidy-empty', { count: counts.emptyParagraphs }));
  if (counts.quotes > 0) parts.push(t('cs-tidy-quotes', { count: counts.quotes }));
  if (counts.formats > 0) parts.push(t('cs-tidy-formats', { count: counts.formats }));
  return parts.length === 0 ? t('cs-tidy-nothing') : parts.join(t('cs-tidy-separator'));
}

export const tidyTotal = (counts: TidyCounts): number => counts.spaces + counts.emptyParagraphs + counts.quotes + counts.formats;

/** Style properties a pasted fragment brings and "Clean pasted formatting" drops. Indent margins are kept. */
export const PASTED_PROPERTIES: readonly string[] = ['font-family', 'font-size', 'color', 'background', 'background-color', 'line-height', 'margin-top', 'margin-bottom', 'padding', 'text-indent', 'mso-ansi-font-size'];
/** What "Match message font" drops. */
export const FONT_PROPERTIES: readonly string[] = ['font-family', 'font-size', 'color'];
