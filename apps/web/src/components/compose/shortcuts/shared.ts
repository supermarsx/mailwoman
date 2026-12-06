// Small pieces every body mode's command implementation uses (t127).

export type CaseMode = 'lower' | 'upper' | 'title';

/**
 * Shift+F3: the next step of lower → UPPER → Title Case, decided from the
 * selected text (as Word does). Text that is neither all lower nor all upper
 * case goes to lower case. Null when the text has no cased letter.
 */
export function nextCase(text: string): CaseMode | null {
  const lower = text.toLocaleLowerCase();
  const upper = text.toLocaleUpperCase();
  if (lower === upper) return null;
  if (text === lower) return 'upper';
  if (text === upper) return 'title';
  return 'lower';
}

/** `text` in a case mode; Title Case capitalises the first letter of each word. */
export function applyCase(text: string, mode: CaseMode): string {
  if (mode === 'lower') return text.toLocaleLowerCase();
  if (mode === 'upper') return text.toLocaleUpperCase();
  return text.toLocaleLowerCase().replace(/(^|[^\p{L}\p{N}'’])(\p{L})/gu, (_match, lead: string, letter: string) => `${lead}${letter.toLocaleUpperCase()}`);
}

/**
 * Paste as plain text (t127 §5.5). The shortcut does not read the clipboard
 * and does not prevent its keydown: it arms this flag, and the browser's own
 * paste event that follows is inserted as text. The flag is good for one paste
 * and for one second.
 */
export interface PlainPasteFlag {
  arm(now?: number): void;
  /** True once, for the paste that follows an `arm` within the window. */
  take(now?: number): boolean;
}

export const PLAIN_PASTE_WINDOW_MS = 1000;

export function createPlainPasteFlag(clock: () => number = () => Date.now()): PlainPasteFlag {
  let until = 0;
  return {
    arm(now = clock()) {
      until = now + PLAIN_PASTE_WINDOW_MS;
    },
    take(now = clock()) {
      const armed = now <= until;
      until = 0;
      return armed;
    },
  };
}

/**
 * Whether a blockquote is a quoted original rather than a quote the user made
 * with the Quote command. The reply builder writes the original as a styled
 * blockquote (`quote.ts`), a pasted or imported one carries `type`, `cite` or a
 * class; the Quote command writes a bare `<blockquote>`. Commands and
 * autoformat never restructure a quoted original.
 */
export function isQuotedOriginal(quote: Element): boolean {
  return quote.hasAttribute('style') || quote.hasAttribute('class') || quote.hasAttribute('type') || quote.hasAttribute('cite') || quote.querySelector('blockquote') !== null;
}

/** The text direction of a block: its own or an ancestor's `dir`, else the CSS `direction`. */
export function blockDirection(block: HTMLElement): 'ltr' | 'rtl' {
  const marked = block.closest('[dir]')?.getAttribute('dir')?.toLowerCase();
  if (marked === 'rtl' || marked === 'ltr') return marked;
  if (block.style.direction === 'rtl') return 'rtl';
  const computed = block.ownerDocument.defaultView?.getComputedStyle(block).direction;
  return computed === 'rtl' ? 'rtl' : 'ltr';
}
