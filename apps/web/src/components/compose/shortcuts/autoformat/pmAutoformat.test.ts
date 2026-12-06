// Autoformat in the ProseMirror editor: typed characters through the plugin's
// `handleTextInput` / `handleKeyDown` to the HTML `htmlFromDoc` sends, the undo
// step, the Backspace revert, and the per-keystroke cost.
import { baseKeymap } from 'prosemirror-commands';
import { history, undo } from 'prosemirror-history';
import { keymap } from 'prosemirror-keymap';
import { Node as PMNode } from 'prosemirror-model';
import { TextSelection } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { htmlFromDoc } from '../../richtext.ts';
import { pmState } from '../pmTestKit.ts';
import { autoformatKey, autoformatPlugin, type PmAutoformatOptions } from './pmAutoformat.ts';
import { AUTOFORMAT_DEFAULTS } from './rules.ts';

const disposers: (() => void)[] = [];
afterEach(() => { for (const dispose of disposers.splice(0)) dispose(); vi.restoreAllMocks(); });

function mount(markup: string, over: Partial<PmAutoformatOptions> = {}) {
  const reads: number[] = [];
  const state = pmState(markup, [history(), autoformatPlugin({ families: () => AUTOFORMAT_DEFAULTS, onRead: (size) => reads.push(size), ...over }), keymap(baseKeymap)]);
  const place = document.createElement('div');
  document.body.append(place);
  const view = new EditorView(place, { state });
  disposers.push(() => { view.destroy(); place.remove(); });
  const press = (key: string, init: KeyboardEventInit = {}): boolean => view.someProp('handleKeyDown', (handler) => handler(view, new KeyboardEvent('keydown', { key, ...init, cancelable: true }))) === true;
  function type(text: string): void {
    for (const character of text) {
      if (character === '\n') { press('Enter'); continue; }
      const { from, to } = view.state.selection;
      const handled = view.someProp('handleTextInput', (handler) => handler(view, from, to, character, () => view.state.tr.insertText(character, from, to)));
      if (handled !== true) view.dispatch(view.state.tr.insertText(character, from, to));
    }
  }
  return { view, type, press, reads, html: () => htmlFromDoc(view.state.doc), caret: () => view.state.selection.from };
}

describe('conversions', () => {
  it.each<[string, string, string, string]>([
    ['bold', '<p>|</p>', '**bold**', '<p><strong>bold</strong></p>'],
    ['bold with underscores', '<p>|</p>', '__bold__', '<p><strong>bold</strong></p>'],
    ['italic in a sentence', '<p>say |</p>', '*it*', '<p>say <em>it</em></p>'],
    ['italic with underscores', '<p>an |</p>', '_it_', '<p>an <em>it</em></p>'],
    ['inline code', '<p>run |</p>', '`ls -la`', '<p>run <code>ls -la</code></p>'],
    ['strikethrough', '<p>|</p>', '~~gone~~', '<p><s>gone</s></p>'],
    ['bold before text that follows the caret', '<p>|, then</p>', '**now**', '<p><strong>now</strong>, then</p>'],
    ['bold around other formatting', '<p>**a <em>b</em> c|</p>', '**', '<p><strong>a </strong><em><strong>b</strong></em><strong> c</strong></p>'],
    ['bullet list', '<p>|</p>', '- ', '<ul><li><p><br></p></li></ul>'],
    ['bullet list with a star, keeping the text after the caret', '<p>|milk</p>', '* ', '<ul><li><p>milk</p></li></ul>'],
    ['numbered list', '<p>|</p>', '1. ', '<ol><li><p><br></p></li></ol>'],
    ['numbered list from 7', '<p>|</p>', '7) ', '<ol start="7"><li><p><br></p></li></ol>'],
    ['quote', '<p>|</p>', '> ', '<blockquote><p><br></p></blockquote>'],
    ['heading', '<p>|Title</p>', '## ', '<h2>Title</h2>'],
    ['horizontal line', '<p>a</p><p>|</p>', '---\n', '<p>a</p><hr><p><br></p>'],
    ['horizontal line from stars', '<p>|</p>', '***\n', '<hr><p><br></p>'],
    ['code paragraph', '<p>|</p>', '```\n', '<pre><code></code></pre>'],
    ['link', '<p>see |</p>', 'https://example.com ', '<p>see <a href="https://example.com">https://example.com</a> </p>'],
    ['www link', '<p>|</p>', 'www.example.com ', '<p><a href="https://www.example.com">www.example.com</a> </p>'],
    ['e-mail link, the full stop left out', '<p>write to |</p>', 'ana@example.com. ', '<p>write to <a href="mailto:ana@example.com">ana@example.com</a>. </p>'],
    ['link on Enter', '<p>|</p>', 'https://example.com\n', '<p><a href="https://example.com">https://example.com</a></p><p><br></p>'],
  ])('%s', (_name, markup, typed, html) => {
    const { type, html: now, view } = mount(markup);
    const start = htmlFromDoc(view.state.doc);
    type(typed);
    expect(now()).toBe(html);
    // One undo gives the literal text back (for Enter rules: the paragraph with the marker).
    undo(view.state, view.dispatch);
    const literal = view.state.doc.textContent;
    expect(literal).toContain(typed.replace('\n', '').trimEnd());
    expect(now()).not.toBe(start);
  });

  it('check lists carry the check state on the item', () => {
    const open = mount('<p>|</p>');
    open.type('[ ] ');
    expect(open.view.state.doc.firstChild!.attrs['listStyle']).toBe('check');
    expect(open.view.state.doc.firstChild!.firstChild!.attrs['checked']).toBe(false);
    const ticked = mount('<p>|</p>');
    ticked.type('[x] ');
    expect(ticked.view.state.doc.firstChild!.firstChild!.attrs['checked']).toBe(true);
    const inList = mount('<ul><li><p>a</p></li><li><p>|</p></li></ul>');
    inList.type('[ ] ');
    expect(inList.view.state.doc.firstChild!.attrs['listStyle']).toBe('check');
    expect(inList.view.state.doc.textContent).toBe('a');
  });

  it('what is typed after a conversion is not marked', () => {
    const { type, html } = mount('<p>|</p>');
    type('**bold** and `code` more');
    expect(html()).toBe('<p><strong>bold</strong> and <code>code</code> more</p>');
  });

  it('typography is off by default and follows the language when on', () => {
    const off = mount('<p>|</p>');
    off.type('"so... yes -- no"');
    expect(off.html()).toBe('<p>"so... yes -- no"</p>');
    const families = () => ({ ...AUTOFORMAT_DEFAULTS, typography: true });
    const en = mount('<p>|</p>', { families });
    en.type('"so... yes -- it\'s text---ok"');
    expect(en.html()).toBe('<p>“so… yes – it’s text—ok”</p>');
    const fr = mount('<p>|</p>', { families, lang: () => 'fr' });
    fr.type('"oui"');
    expect(fr.html()).toBe('<p>«\u202foui\u202f»</p>');
    const zh = mount('<p>|</p>', { families, lang: () => 'zh' });
    zh.type('"x"');
    expect(zh.html()).toBe('<p>"x"</p>');
  });
});

describe('must not fire', () => {
  it.each<[string, string, string, string]>([
    ['inside inline code', '<p><code>x|</code></p>', '**bold**', '<p><code>x**bold**</code></p>'],
    ['inside a code paragraph', '<pre><code>|</code></pre>', '- ', '<pre><code>- </code></pre>'],
    ['inside link text', '<p><a href="https://example.com">x |y</a></p>', '*it*', '<p><a href="https://example.com">x *it*y</a></p>'],
    ['a list marker in an existing list', '<ul><li><p>|</p></li></ul>', '- ', '<ul><li><p>- </p></li></ul>'],
    ['a quote marker in a quote', '<blockquote><p>|</p></blockquote>', '> ', '<blockquote><p>&gt; </p></blockquote>'],
    ['snake_case', '<p>|</p>', 'snake_case_name', '<p>snake_case_name</p>'],
    ['arithmetic', '<p>|</p>', '2 * 3 * 4', '<p>2 * 3 * 4</p>'],
    ['a path with an option', '<p>|</p>', 'C:\\path --flag ', '<p>C:\\path --flag </p>'],
    ['a heading marker in a heading', '<h2>|</h2>', '# x', '<h2># x</h2>'],
    ['a link with its closing bracket left out', '<p>|</p>', '(see https://example.com/x) ', '<p>(see <a href="https://example.com/x">https://example.com/x</a>) </p>'],
  ])('%s', (_name, markup, typed, html) => {
    const { type, html: now } = mount(markup);
    type(typed);
    expect(now()).toBe(html);
  });

  it('a block rule in the quoted original, when the editor says where that is', () => {
    const { type, html } = mount('<blockquote><p>|</p></blockquote>', { inQuotedOriginal: () => true });
    type('# x');
    expect(html()).toBe('<blockquote><p># x</p></blockquote>');
  });

  it('text that is not one typed character, a selection, and composition', () => {
    const { view, reads, html } = mount('<p>|</p>');
    const input = (text: string, from = view.state.selection.from, to = view.state.selection.to): boolean => view.someProp('handleTextInput', (handler) => handler(view, from, to, text, () => view.state.tr.insertText(text, from, to))) === true;
    // A spell-check replacement or an input-method commit arrives as more than one character.
    expect(input('**bold**')).toBe(false);
    expect(input('- ')).toBe(false);
    expect(reads).toEqual([]);
    view.dispatch(view.state.tr.insertText('ab'));
    view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 1, 3)));
    expect(input(' ', 1, 3)).toBe(false);
    Object.defineProperty(view, 'composing', { value: true, configurable: true });
    view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 3)));
    expect(input(' ')).toBe(false);
    expect(reads).toEqual([]);
    expect(html()).toBe('<p>ab</p>');
  });

  it('a switched-off family', () => {
    const { type, html } = mount('<p>|</p>', { families: () => ({ ...AUTOFORMAT_DEFAULTS, inline: false, links: false }) });
    type('**bold** www.example.com ');
    expect(html()).toBe('<p>**bold** www.example.com </p>');
  });
});

describe('undo and Backspace', () => {
  it('one undo restores the literal text with the caret after it', () => {
    const { type, view, html, caret } = mount('<p>|</p>');
    type('say **bold**');
    undo(view.state, view.dispatch);
    expect(html()).toBe('<p>say **bold**</p>');
    expect(caret()).toBe(1 + 'say **bold**'.length);
  });

  it('Backspace right after a conversion does the same, once; the next one is an ordinary Backspace', () => {
    const { type, press, view, html, caret } = mount('<p>|</p>');
    type('say **bold**');
    expect(autoformatKey.getState(view.state)).not.toBeNull();
    expect(press('Backspace')).toBe(true);
    expect(html()).toBe('<p>say **bold**</p>');
    expect(caret()).toBe(1 + 'say **bold**'.length);
    expect(autoformatKey.getState(view.state)).toBeNull();
    // Not taken by the plugin: the editor deletes one character.
    expect(press('Backspace')).toBe(false);
    // The rule does not fire again for that text by itself.
    expect(html()).toBe('<p>say **bold**</p>');
  });

  it('a block conversion is reverted in one Backspace too', () => {
    for (const [typed, literal] of [['7. ', '<p>7. </p>'], ['[x] ', '<p>[x] </p>'], ['## ', '<p>## </p>'], ['> ', '<p>&gt; </p>']] as const) {
      const { type, press, html } = mount('<p>|</p>');
      type(typed);
      expect(html()).not.toBe(literal);
      expect(press('Backspace'), typed).toBe(true);
      expect(html(), typed).toBe(literal);
    }
  });

  it('typing a letter, or moving the caret, in between disables the revert', () => {
    const typed = mount('<p>|</p>');
    typed.type('**bold**x');
    expect(typed.press('Backspace')).toBe(false);
    expect(typed.html()).toBe('<p><strong>bold</strong>x</p>');
    const moved = mount('<p>|</p>');
    moved.type('**bold**');
    moved.view.dispatch(moved.view.state.tr.setSelection(TextSelection.create(moved.view.state.doc, 2)));
    expect(moved.press('Backspace')).toBe(false);
    expect(moved.html()).toBe('<p><strong>bold</strong></p>');
  });

  it('a Backspace with a modifier is left alone', () => {
    const { type, press, html } = mount('<p>|</p>');
    type('**bold**');
    expect(press('Backspace', { ctrlKey: true })).toBe(false);
    expect(html()).toBe('<p><strong>bold</strong></p>');
  });
});

describe('cost per keystroke', () => {
  const big = (blocks: number): string => `${'<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>'.repeat(blocks)}<p>The last one|</p>`;

  it('a character outside the trigger set reads nothing; a trigger reads the block once and walks no document', () => {
    const { type, reads } = mount(big(50));
    const between = vi.spyOn(PMNode.prototype, 'textBetween');
    const descendants = vi.spyOn(PMNode.prototype, 'descendants');
    const nodesBetween = vi.spyOn(PMNode.prototype, 'nodesBetween');
    type('abcXYZ019,;:!?()#>/@');
    expect(reads).toEqual([]);
    expect(between).not.toHaveBeenCalled();
    type(' ');
    expect(reads).toHaveLength(1);
    expect(between).toHaveBeenCalledTimes(1);
    expect(descendants).not.toHaveBeenCalled();
    // `textBetween` itself walks the one block it is called on.
    expect(nodesBetween.mock.contexts.every((node) => (node as PMNode).isTextblock)).toBe(true);
  });

  it('the size of the document does not change what a keystroke reads', () => {
    const measure = (blocks: number): number[] => {
      const { type, reads } = mount(big(blocks));
      type(' and *more* text. ');
      return [...reads];
    };
    const small = measure(0);
    const large = measure(20_000);
    expect(large).toEqual(small);
    expect(small.length).toBeGreaterThan(0);
  }, 120_000);

  it('never reads more than 256 characters of a long paragraph', () => {
    const { type, reads } = mount(`<p>${'x'.repeat(5000)}|</p>`);
    type(' ');
    expect(reads).toEqual([256]);
  });
});
