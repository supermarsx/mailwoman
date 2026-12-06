// Autoformat while typing: the rule engine (t127 §5.1). Pure: it sees the text
// of the current block before the caret (at most 256 characters) and the
// character just typed, never a DOM node or a ProseMirror document. Each editor
// has a thin adapter that reads that text, asks here, and applies the edit as
// a second undo step after the user's own character.
//
// Cost: `isAutoformatTrigger` is one Set lookup, and a character outside the
// set must not make the adapter read anything. For a trigger the rules look at
// the 256 characters they were given and nothing else.

import { curlyQuote, quoteStyle } from './quotes.ts';

/** The most text of the block before the caret a rule may see. */
export const AUTOFORMAT_WINDOW = 256;

const TRIGGERS: ReadonlySet<string> = new Set([' ', '*', '_', '`', '~', '"', "'", '.', '-', 'Enter']);

/** Whether a typed character (or `'Enter'`) can start a conversion at all. */
export function isAutoformatTrigger(typed: string): boolean {
  return TRIGGERS.has(typed);
}

/** Which rule families are switched on (`compose.feature.format.autoformat*` and the gates they share). */
export interface AutoformatFamilies {
  inline: boolean;
  blocks: boolean;
  links: boolean;
  /** Curly quotes, dashes, ellipsis. Off unless the user turned it on. */
  typography: boolean;
  /** `format.strikethrough`: gates `~~text~~`. */
  strike: boolean;
  /** `format.lists`: gates the list rules. */
  lists: boolean;
  /** `insert.horizontalLine`: gates `---` + Enter. */
  rule: boolean;
}

export const AUTOFORMAT_DEFAULTS: AutoformatFamilies = { inline: true, blocks: true, links: true, typography: false, strike: true, lists: true, rule: true };

export interface AutoformatInput {
  /** Text of the current block before the caret, without the typed character; a hard break is `\n`. At most `AUTOFORMAT_WINDOW` characters. */
  before: string;
  /** One character, or `'Enter'`. */
  typed: string;
  /** `before` begins at the start of the block (it was not cut to the window). */
  atBlockStart: boolean;
  /** Nothing follows the caret in the block (Enter rules need the whole paragraph). */
  atBlockEnd: boolean;
  /** The caret is in `code` or `pre`. */
  inCode: boolean;
  /** The caret is in link text. */
  inLink: boolean;
  /** The kind of list the block is an item of, or null. */
  list: 'bullet' | 'ordered' | 'check' | null;
  /** The block is in a blockquote: a quoted original or a quote of the user's own. */
  inQuote: boolean;
  /** The block is a plain paragraph (not a heading, not `pre`, not a table header). */
  paragraph: boolean;
  /** Language of the text being written (`composeLanguage()`), for quotes. */
  lang?: string | undefined;
  families: AutoformatFamilies;
}

export type InlineMark = 'bold' | 'italic' | 'code' | 'strike';

/**
 * One conversion. Offsets count characters of the literal text `before +
 * typed` (Enter adds no character), from the start of `before`.
 */
export type AutoformatEdit =
  /** `**text**`: drop `marker` characters at both ends of [from, to) and mark what is between. */
  | { kind: 'mark'; mark: InlineMark; from: number; to: number; marker: number }
  /** Drop the first `strip` characters of the block and turn the block into this. */
  | { kind: 'block'; block: 'heading'; level: number; strip: number }
  | { kind: 'block'; block: 'bullet' | 'quote'; strip: number }
  | { kind: 'block'; block: 'ordered'; start: number; strip: number }
  | { kind: 'block'; block: 'check'; checked: boolean; strip: number }
  /** Enter on a paragraph that is only the marker: replace the paragraph. */
  | { kind: 'replaceBlock'; block: 'rule' | 'code' }
  /** Make [from, to) a link. */
  | { kind: 'link'; from: number; to: number; href: string }
  /** Replace [from, to) with `text`. */
  | { kind: 'text'; from: number; to: number; text: string };

const OPENING_CONTEXT = /[\s(["'«“„‘]/;

/** Whether a marker starting at `index` follows the start of the block, whitespace or an opening bracket or quote. */
function opensAt(literal: string, index: number, atBlockStart: boolean): boolean {
  if (index === 0) return atBlockStart;
  return OPENING_CONTEXT.test(literal[index - 1]!);
}

function markRule(literal: string, marker: string, mark: InlineMark, atBlockStart: boolean): AutoformatEdit | null {
  const size = marker.length;
  const close = literal.length - size;
  if (close < size + 1 || !literal.endsWith(marker)) return null;
  const single = size === 1;
  const sign = marker[0]!;
  // A single marker that is half of a double one (`**bold*`) is not a closing marker.
  if (single && literal[close - 1] === sign) return null;
  for (let open = literal.lastIndexOf(marker, close - size - 1); open >= 0; open = open === 0 ? -1 : literal.lastIndexOf(marker, open - 1)) {
    const text = literal.slice(open + size, close);
    // Not across a hard break; the text neither starts nor ends with a space.
    if (text.includes('\n')) return null;
    if (text === '' || /^\s|\s$/.test(text)) continue;
    if (single && (literal[open - 1] === sign || literal[open + 1] === sign)) continue;
    if (text.includes(marker)) continue;
    if (!opensAt(literal, open, atBlockStart)) continue;
    return { kind: 'mark', mark, from: open, to: literal.length, marker: size };
  }
  return null;
}

function inlineRule(input: AutoformatInput, literal: string): AutoformatEdit | null {
  if (input.inCode || input.inLink) return null;
  switch (input.typed) {
    case '*':
      return markRule(literal, '**', 'bold', input.atBlockStart) ?? markRule(literal, '*', 'italic', input.atBlockStart);
    case '_':
      return markRule(literal, '__', 'bold', input.atBlockStart) ?? markRule(literal, '_', 'italic', input.atBlockStart);
    case '`':
      return markRule(literal, '`', 'code', input.atBlockStart);
    case '~':
      return input.families.strike ? markRule(literal, '~~', 'strike', input.atBlockStart) : null;
    default:
      return null;
  }
}

function blockRule(input: AutoformatInput): AutoformatEdit | null {
  const { before } = input;
  if (input.inCode || !input.atBlockStart) return null;
  if (input.typed === 'Enter') {
    if (!input.atBlockEnd || !input.paragraph || input.list !== null) return null;
    if (input.families.rule && (before === '---' || before === '***' || before === '___')) return { kind: 'replaceBlock', block: 'rule' };
    if (before === '```') return { kind: 'replaceBlock', block: 'code' };
    return null;
  }
  // Block-start rules look at 12 characters at most.
  if (input.typed !== ' ' || before.length === 0 || before.length > 12) return null;
  const strip = before.length + 1;
  const check = /^(?:[-*+] )?\[([ xX])\]$/.exec(before);
  if (check && input.families.lists && input.paragraph && (input.list === null || input.list === 'bullet')) return { kind: 'block', block: 'check', checked: check[1] !== ' ', strip };
  // The remaining rules apply to a plain paragraph outside a list only.
  if (!input.paragraph || input.list !== null) return null;
  const heading = /^#{1,6}$/.exec(before);
  if (heading) return { kind: 'block', block: 'heading', level: before.length, strip };
  if (input.families.lists && /^[-*+]$/.test(before)) return { kind: 'block', block: 'bullet', strip };
  const ordered = /^(\d{1,4})[.)]$/.exec(before);
  if (ordered && input.families.lists) return { kind: 'block', block: 'ordered', start: Number(ordered[1]), strip };
  // Never inside a quoted original or an existing quote.
  if (before === '>' && !input.inQuote) return { kind: 'block', block: 'quote', strip };
  return null;
}

const URL_SCHEME = /^https?:\/\/[^\s<>"'`]+$/i;
const URL_WWW = /^www\.[^\s<>"'`/]+\.[^\s<>"'`]+$/i;
const EMAIL = /^[^\s@<>()[\]"'`,;:]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;

/** The link target of a typed token, or null. Only `https:`, `http:` and `mailto:` are produced. */
export function linkTarget(token: string): string | null {
  if ([...token].some((character) => character.charCodeAt(0) < 33 || character.charCodeAt(0) === 127)) return null;
  if (URL_SCHEME.test(token)) return /^https?:\/\/[^/?#]+/i.test(token) ? token : null;
  if (URL_WWW.test(token)) return `https://${token}`;
  if (EMAIL.test(token)) return `mailto:${token}`;
  return null;
}

function linkRule(input: AutoformatInput): AutoformatEdit | null {
  if (input.inCode || input.inLink || (input.typed !== ' ' && input.typed !== 'Enter')) return null;
  const { before } = input;
  let from = Math.max(before.lastIndexOf(' '), before.lastIndexOf('\n'), before.lastIndexOf('\u00a0')) + 1;
  // A token cut by the window is not a whole address.
  if (from === 0 && !input.atBlockStart) return null;
  let to = before.length;
  while (from < to && '(["\'<«“„'.includes(before[from]!)) from += 1;
  // Trailing punctuation belongs to the sentence; a closing bracket only when the address has no opening one.
  for (;;) {
    const last = before[to - 1];
    if (to > from && last !== undefined && '.,;:!?"\'>»”'.includes(last)) to -= 1;
    else if (to > from && last === ')' && !before.slice(from, to - 1).includes('(')) to -= 1;
    else break;
  }
  if (to - from < 4) return null;
  const href = linkTarget(before.slice(from, to));
  return href === null ? null : { kind: 'link', from, to, href };
}

function typographyRule(input: AutoformatInput, literal: string): AutoformatEdit | null {
  if (input.inCode) return null;
  const { before, typed } = input;
  const end = literal.length;
  if (typed === '"' || typed === "'") {
    const style = quoteStyle(input.lang);
    if (style === null) return null;
    const text = curlyQuote(before, typed, style);
    return text === null ? null : { kind: 'text', from: end - 1, to: end, text };
  }
  if (typed === '.') {
    // The third full stop, and not the fourth.
    if (before.endsWith('..') && before[before.length - 3] !== '.') return { kind: 'text', from: end - 3, to: end, text: '…' };
    return null;
  }
  if (typed === '-') {
    // `text---`: an em dash. Three dashes that start the block are the rule marker, and a longer run is a drawn line.
    if (before.endsWith('--') && before.length > 2 && before[before.length - 3] !== '-' && before.slice(0, -2).trim() !== '') return { kind: 'text', from: end - 3, to: end, text: '—' };
    return null;
  }
  if (typed === ' ') {
    // `word -- word`: an en dash. `--flag` has no space after the dashes and never gets here.
    if (/[^\s-] --$/.test(before)) return { kind: 'text', from: end - 3, to: end - 1, text: '–' };
    return null;
  }
  return null;
}

/** The conversion the typed character causes, or null. Call only when `isAutoformatTrigger(typed)`. */
export function autoformat(input: AutoformatInput): AutoformatEdit | null {
  const literal = input.typed === 'Enter' ? input.before : input.before + input.typed;
  const { families } = input;
  if (families.blocks) {
    const block = blockRule(input);
    if (block) return block;
  }
  if (families.inline) {
    const inline = inlineRule(input, literal);
    if (inline) return inline;
  }
  if (families.typography) {
    const typography = typographyRule(input, literal);
    if (typography) return typography;
  }
  if (families.links) {
    const link = linkRule(input);
    if (link) return link;
  }
  return null;
}
