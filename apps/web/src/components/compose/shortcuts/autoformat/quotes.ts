// Typographic quotes per language (t127 §5.1). Pure text functions shared by
// autoformat while typing and by the Tidy commands.

export interface QuoteStyle {
  /** Opening and closing double quote, with any inner spacing the language uses. */
  double: readonly [string, string];
  single: readonly [string, string];
}

const NNBSP = '\u202f';

const ENGLISH: QuoteStyle = { double: ['“', '”'], single: ['‘', '’'] };
const LOW_HIGH: QuoteStyle = { double: ['„', '“'], single: ['‚', '‘'] };
const GUILLEMETS: QuoteStyle = { double: ['«', '»'], single: ['“', '”'] };
const FRENCH: QuoteStyle = { double: [`«${NNBSP}`, `${NNBSP}»`], single: ['“', '”'] };

const STYLES: Readonly<Record<string, QuoteStyle | null>> = {
  en: ENGLISH,
  nl: ENGLISH,
  'pt-br': ENGLISH,
  de: LOW_HIGH,
  pl: LOW_HIGH,
  fr: FRENCH,
  ru: { double: ['«', '»'], single: ['„', '“'] },
  uk: { double: ['«', '»'], single: ['„', '“'] },
  es: GUILLEMETS,
  it: GUILLEMETS,
  pt: GUILLEMETS,
  // No curly quotes: these scripts have their own marks, typed from the keyboard.
  ja: null,
  zh: null,
  ar: null,
};

/** The quote style of a language tag (`pt-BR`, `de`, `en-GB`); null where quotes are left as typed. */
export function quoteStyle(lang: string | undefined): QuoteStyle | null {
  const tag = (lang ?? '').toLowerCase();
  if (tag in STYLES) return STYLES[tag]!;
  const base = tag.split('-')[0]!;
  return base in STYLES ? STYLES[base]! : ENGLISH;
}

const LETTER = /[\p{L}\p{N}]/u;
const OPENS_AFTER = /[\s([{–—«“„‘‚\u202f/-]/;

/**
 * What a straight quote typed after `before` becomes, or null to keep it.
 * A quote right after a digit is a unit (5' 12") and stays straight.
 */
export function curlyQuote(before: string, quote: '"' | "'", style: QuoteStyle): string | null {
  const previous = before.slice(-1);
  if (previous !== '' && /\p{N}/u.test(previous)) return null;
  // An apostrophe inside a word.
  if (quote === "'" && previous !== '' && LETTER.test(previous)) return '’';
  const pair = quote === '"' ? style.double : style.single;
  const opening = previous === '' || OPENS_AFTER.test(previous);
  return pair[opening ? 0 : 1];
}

/** Every straight quote of `text` curled for the language. Text that needs no change is returned as is. */
export function curlQuotes(text: string, lang: string | undefined): string {
  const style = quoteStyle(lang);
  if (style === null || !/["']/.test(text)) return text;
  let out = '';
  for (const character of text) {
    if (character === '"' || character === "'") out += curlyQuote(out, character, style) ?? character;
    else out += character;
  }
  return out;
}

/** Curly quotes and guillemets back to straight quotes (the inverse of `curlQuotes` for every style). */
export function straightenQuotes(text: string): string {
  return text
    .replace(/«\u202f?|\u202f?»|[“”„]/g, '"')
    .replace(/[‘’‚]/g, "'");
}
