import { describe, expect, it } from 'vitest';
import { AUTOFORMAT_DEFAULTS, autoformat, isAutoformatTrigger, linkTarget, type AutoformatEdit, type AutoformatInput } from './rules.ts';
import { curlQuotes, straightenQuotes } from './quotes.ts';

const ALL_ON = { ...AUTOFORMAT_DEFAULTS, typography: true };

/** `text` is the literal text: its last character is the one typed. `⏎` at the end means Enter. */
function type(text: string, over: Partial<AutoformatInput> = {}): AutoformatEdit | null {
  const enter = text.endsWith('⏎');
  const before = enter ? text.slice(0, -1) : text.slice(0, -1);
  const typed = enter ? 'Enter' : text.slice(-1);
  return autoformat({ before, typed, atBlockStart: true, atBlockEnd: true, inCode: false, inLink: false, list: null, inQuote: false, paragraph: true, lang: 'en', families: ALL_ON, ...over });
}

describe('triggers', () => {
  it('only ten characters can start a conversion', () => {
    for (const typed of [' ', '*', '_', '`', '~', '"', "'", '.', '-', 'Enter']) expect(isAutoformatTrigger(typed)).toBe(true);
    for (const typed of ['a', 'Z', '1', '#', '>', ')', ',', '/', '@', ':', 'é', 'Tab', 'Backspace', '']) expect(isAutoformatTrigger(typed)).toBe(false);
  });
});

describe('inline marks', () => {
  it.each<[string, AutoformatEdit]>([
    ['**bold**', { kind: 'mark', mark: 'bold', from: 0, to: 8, marker: 2 }],
    ['say **bold**', { kind: 'mark', mark: 'bold', from: 4, to: 12, marker: 2 }],
    ['__bold__', { kind: 'mark', mark: 'bold', from: 0, to: 8, marker: 2 }],
    ['*it*', { kind: 'mark', mark: 'italic', from: 0, to: 4, marker: 1 }],
    ['an _it_', { kind: 'mark', mark: 'italic', from: 3, to: 7, marker: 1 }],
    ['(*it*', { kind: 'mark', mark: 'italic', from: 1, to: 5, marker: 1 }],
    ['run `ls -la`', { kind: 'mark', mark: 'code', from: 4, to: 12, marker: 1 }],
    ['~~gone~~', { kind: 'mark', mark: 'strike', from: 0, to: 8, marker: 2 }],
    ['two words **in bold**', { kind: 'mark', mark: 'bold', from: 10, to: 21, marker: 2 }],
  ])('%s', (text, edit) => {
    expect(type(text)).toEqual(edit);
  });

  it.each<[string, string, Partial<AutoformatInput>?]>([
    ['the first closing star of a bold run', '**bold*'],
    ['arithmetic', '2 * 3 *'],
    ['arithmetic without spaces after', '2 *3 *'],
    ['snake_case', 'snake_case_'],
    ['a marker inside a word', 'file*name*'],
    ['text that starts with a space', '** bold**'],
    ['text that ends with a space', '**bold **'],
    ['empty text', '****'],
    ['an empty code span', '``'],
    ['across a hard break', '**one\ntwo**'],
    ['inside code', '**bold**', { inCode: true }],
    ['inside link text', '**bold**', { inLink: true }],
    ['strikethrough switched off', '~~gone~~', { families: { ...ALL_ON, strike: false } }],
    ['the inline family switched off', '**bold**', { families: { ...ALL_ON, inline: false } }],
    ['a window that cut the opening context', '**bold**', { atBlockStart: false }],
    ['a single tilde', '~gone~'],
  ])('does not fire: %s', (_name, text, over) => {
    expect(type(text, over)).toBeNull();
  });
});

describe('block rules', () => {
  it.each<[string, AutoformatEdit, Partial<AutoformatInput>?]>([
    ['# ', { kind: 'block', block: 'heading', level: 1, strip: 2 }],
    ['### ', { kind: 'block', block: 'heading', level: 3, strip: 4 }],
    ['###### ', { kind: 'block', block: 'heading', level: 6, strip: 7 }],
    ['- ', { kind: 'block', block: 'bullet', strip: 2 }],
    ['* ', { kind: 'block', block: 'bullet', strip: 2 }],
    ['+ ', { kind: 'block', block: 'bullet', strip: 2 }],
    ['1. ', { kind: 'block', block: 'ordered', start: 1, strip: 3 }],
    ['7) ', { kind: 'block', block: 'ordered', start: 7, strip: 3 }],
    ['9999. ', { kind: 'block', block: 'ordered', start: 9999, strip: 6 }],
    ['[ ] ', { kind: 'block', block: 'check', checked: false, strip: 4 }],
    ['[x] ', { kind: 'block', block: 'check', checked: true, strip: 4 }],
    ['- [ ] ', { kind: 'block', block: 'check', checked: false, strip: 6 }],
    ['[ ] ', { kind: 'block', block: 'check', checked: false, strip: 4 }, { list: 'bullet' }],
    ['> ', { kind: 'block', block: 'quote', strip: 2 }],
    ['---⏎', { kind: 'replaceBlock', block: 'rule' }],
    ['***⏎', { kind: 'replaceBlock', block: 'rule' }],
    ['___⏎', { kind: 'replaceBlock', block: 'rule' }],
    ['```⏎', { kind: 'replaceBlock', block: 'code' }],
  ])('%s', (text, edit, over) => {
    expect(type(text, over)).toEqual(edit);
  });

  it.each<[string, string, Partial<AutoformatInput>?]>([
    ['seven hashes', '####### '],
    ['a hash after text', 'issue # '],
    ['a hash when the window does not start the block', '# ', { atBlockStart: false }],
    ['a heading marker in a heading', '# ', { paragraph: false }],
    ['a bullet marker in a list item', '- ', { list: 'bullet' }],
    ['a number in a numbered list', '1. ', { list: 'ordered' }],
    ['a five-digit number', '10000. '],
    ['a check box in a numbered list', '[ ] ', { list: 'ordered' }],
    ['a quote marker inside the quoted original', '> ', { inQuote: true }],
    ['a block rule in code', '- ', { inCode: true }],
    ['list rules with lists switched off', '- ', { families: { ...ALL_ON, lists: false } }],
    ['the block family switched off', '# ', { families: { ...ALL_ON, blocks: false, typography: false, links: false } }],
    ['three dashes with the horizontal line switched off', '---⏎', { families: { ...ALL_ON, rule: false } }],
    ['three dashes with text after the caret', '---⏎', { atBlockEnd: false }],
    ['four dashes', '----⏎'],
    ['dashes after text', 'a ---⏎'],
    ['three dashes in a list item', '---⏎', { list: 'bullet' }],
    ['Enter on ordinary text', 'hello⏎', { families: { ...ALL_ON, links: false } }],
  ])('does not fire: %s', (_name, text, over) => {
    expect(type(text, over)).toBeNull();
  });
});

describe('links', () => {
  it.each<[string, AutoformatEdit]>([
    ['https://example.com ', { kind: 'link', from: 0, to: 19, href: 'https://example.com' }],
    ['see http://example.com/a?b=1#c ', { kind: 'link', from: 4, to: 30, href: 'http://example.com/a?b=1#c' }],
    ['www.example.com ', { kind: 'link', from: 0, to: 15, href: 'https://www.example.com' }],
    ['mail ana@example.com ', { kind: 'link', from: 5, to: 20, href: 'mailto:ana@example.com' }],
    ['https://example.com⏎', { kind: 'link', from: 0, to: 19, href: 'https://example.com' }],
    // Trailing punctuation belongs to the sentence.
    ['read https://example.com/x. ', { kind: 'link', from: 5, to: 26, href: 'https://example.com/x' }],
    ['(see https://example.com/x) ', { kind: 'link', from: 5, to: 26, href: 'https://example.com/x' }],
    ['(https://example.com), ', { kind: 'link', from: 1, to: 20, href: 'https://example.com' }],
    // A bracket that the address opened stays.
    ['https://en.wikipedia.org/wiki/Mail_(disambiguation) ', { kind: 'link', from: 0, to: 51, href: 'https://en.wikipedia.org/wiki/Mail_(disambiguation)' }],
  ])('%s', (text, edit) => {
    expect(type(text)).toEqual(edit);
  });

  it.each<[string, string, Partial<AutoformatInput>?]>([
    ['inside an existing link', 'https://example.com ', { inLink: true }],
    ['inside code', 'https://example.com ', { inCode: true }],
    ['the family switched off', 'https://example.com ', { families: { ...ALL_ON, links: false } }],
    ['another scheme', 'javascript:alert(1) '],
    ['a file path with an option', 'C:\\path --flag '],
    ['a bare word', 'example '],
    ['a scheme without a host', 'https:// '],
    ['www without a domain', 'www. '],
    ['an at sign that is not an address', 'meet @ana '],
    ['an address cut by the window', 'ample.com/long/path ', { atBlockStart: false }],
    ['typing a letter after it', 'https://example.comx'],
  ])('does not fire: %s', (_name, text, over) => {
    expect(type(text, over)).toBeNull();
  });

  it('linkTarget refuses control characters and spaces', () => {
    expect(linkTarget('https://exa\u0007mple.com')).toBeNull();
    expect(linkTarget('https://example.com/a b')).toBeNull();
    expect(linkTarget('ana@example.com')).toBe('mailto:ana@example.com');
  });
});

describe('typography', () => {
  const text = (literal: string, over: Partial<AutoformatInput> = {}): string | null => {
    const edit = type(literal, over);
    return edit?.kind === 'text' ? `${literal.slice(0, edit.from)}${edit.text}${literal.slice(edit.to)}` : edit === null ? null : `!${edit.kind}`;
  };
  it('is off unless switched on', () => {
    for (const literal of ['"', "it'", 'wait..', 'so... no'.slice(0, 5), 'a -- ', 'text---']) expect(type(literal, { families: AUTOFORMAT_DEFAULTS }), literal).toBeNull();
    expect(AUTOFORMAT_DEFAULTS.typography).toBe(false);
  });
  it.each<[string, string, string]>([
    ['en', '"', '“'],
    ['en', 'say "', 'say “'],
    ['en', 'say “hi"', 'say “hi”'],
    ['en', "it'", 'it’'],
    ['en', "'", '‘'],
    ['en-GB', '("', '(“'],
    ['de', '"', '„'],
    ['de', '„Hallo"', '„Hallo“'],
    ['pl', 'tak "', 'tak „'],
    ['fr', '"', '«\u202f'],
    ['fr', '«\u202fBonjour"', '«\u202fBonjour\u202f»'],
    ['ru', '"', '«'],
    ['uk', '«так"', '«так»'],
    ['es', '"', '«'],
    ['it', '«ciao"', '«ciao»'],
    ['pt-PT', '"', '«'],
    ['pt-BR', '"', '“'],
    ['nl', '"', '“'],
    ['en', 'wait...', 'wait…'],
    ['en', 'yes -- ', 'yes – '],
    ['en', 'text---', 'text—'],
    ['en', 'a word ---', 'a word —'],
  ])('%s: %s', (lang, literal, expected) => {
    expect(text(literal, { lang })).toBe(expected);
  });
  it.each<[string, string, Partial<AutoformatInput>?]>([
    ['feet', "5'"],
    ['inches', '12"'],
    ['Japanese', '"', { lang: 'ja' }],
    ['Chinese', '"', { lang: 'zh' }],
    ['Arabic', "'", { lang: 'ar' }],
    ['code', '"', { inCode: true }],
    ['two full stops', 'wait..'],
    ['a fourth full stop', 'wait....'],
    ['an option', 'C:\\path --f'],
    ['two dashes without a word before them', '-- '],
    ['dashes right after a word, then a space', 'word-- '],
    ['three dashes that start the block', '---'],
    ['a drawn line', 'a ----'],
  ])('does not fire: %s', (_name, literal, over) => {
    expect(type(literal, over)).toBeNull();
  });
});

describe('quotes over a text', () => {
  it('curls and straightens', () => {
    expect(curlQuotes('"It\'s 5\' 12" wide," she said.', 'en')).toBe('“It’s 5\' 12" wide,” she said.');
    expect(curlQuotes('Er sagte "ja".', 'de')).toBe('Er sagte „ja“.');
    expect(curlQuotes('Il dit "oui".', 'fr')).toBe('Il dit «\u202foui\u202f».');
    expect(curlQuotes('"x"', 'ja')).toBe('"x"');
    expect(straightenQuotes('“It’s” „ja“ «\u202foui\u202f» «да» ‘a’')).toBe('"It\'s" "ja" "oui" "да" \'a\'');
    const same = 'no quotes here';
    expect(curlQuotes(same, 'en')).toBe(same);
  });
});
