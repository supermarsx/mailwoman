// Autoformat in the native editor: typed characters (as `beforeinput` + the
// browser's insertion + `input`) to the resulting HTML, the undo step and the
// Backspace revert (plan §5.2, §9.2), and the per-keystroke cost (§5.3, §6.4).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { nativeKit, type NativeKit } from '../nativeTestKit.ts';
import { attachNativeAutoformat, type NativeAutoformatOptions } from './nativeAutoformat.ts';
import { AUTOFORMAT_DEFAULTS } from './rules.ts';

let kit: NativeKit | undefined;
afterEach(() => { kit?.dispose(); kit = undefined; vi.restoreAllMocks(); });

const ZWSP = '\u200b';
const CARET_SPAN = `<span data-mw-native-caret="true">${ZWSP}</span>`;

function mount(markup: string, over: Partial<NativeAutoformatOptions<string>> = {}) {
  const made = nativeKit(markup);
  kit = made;
  const { doc, host, commands } = made;
  const view = doc.defaultView!;
  // The editor's own `input` listener, registered first: it records the literal text.
  doc.addEventListener('input', () => commands.commit());
  const reads: number[] = [];
  const revert = vi.fn();
  const auto = attachNativeAutoformat<string>(doc, { commands, format: made.format, families: () => AUTOFORMAT_DEFAULTS, bookmark: () => `literal:${host.innerHTML}`, revert, onRead: (size) => reads.push(size), ...over });
  const fire = (name: string, inputType: string, data: string | null, composing = false): void => {
    host.dispatchEvent(new view.InputEvent(name, { inputType, data, isComposing: composing, bubbles: true, cancelable: name === 'beforeinput' }));
  };
  /** What the browser does for one typed character. */
  function insert(character: string): void {
    const selection = doc.getSelection()!;
    let node = selection.anchorNode!;
    let offset = selection.anchorOffset;
    if (node.nodeType !== 3) {
      const element = node as Element;
      const at = element.childNodes[offset];
      if (at && at.nodeName === 'BR' && element.childNodes.length === 1) at.remove();
      const text = doc.createTextNode('');
      element.insertBefore(text, element.childNodes[offset] ?? null);
      node = text;
      offset = 0;
    }
    (node as Text).insertData(offset, character);
    selection.collapse(node, offset + 1);
  }
  function type(text: string, how: { inputType?: string; composing?: boolean } = {}): void {
    for (const character of text) {
      if (character === '\n') {
        fire('beforeinput', 'insertParagraph', null);
        const selection = doc.getSelection()!;
        const anchor = selection.anchorNode!;
        const block = (anchor.nodeType === 1 ? (anchor as Element) : anchor.parentElement!).closest('p,li,div,h1,h2,h3,pre')!;
        const fresh = doc.createElement(block.tagName === 'LI' ? 'li' : 'p');
        fresh.append(doc.createElement('br'));
        block.after(fresh);
        selection.collapse(fresh, 0);
        fire('input', 'insertParagraph', null);
      } else {
        fire('beforeinput', how.inputType ?? 'insertText', character, how.composing);
        insert(character);
        fire('input', how.inputType ?? 'insertText', character, how.composing);
      }
    }
  }
  const backspace = (): KeyboardEvent => {
    const event = new view.KeyboardEvent('keydown', { key: 'Backspace', code: 'Backspace', bubbles: true, cancelable: true });
    host.dispatchEvent(event);
    return event;
  };
  return { kit: made, auto, type, backspace, reads, revert, html: () => made.html() };
}

describe('conversions', () => {
  it.each<[string, string, string, string]>([
    ['bold', '<p>|</p>', '**bold**', `<p><b>bold</b>${CARET_SPAN}</p>`],
    ['bold with underscores', '<p>|</p>', '__bold__', `<p><b>bold</b>${CARET_SPAN}</p>`],
    ['italic in a sentence', '<p>say |</p>', '*it*', `<p>say <i>it</i>${CARET_SPAN}</p>`],
    ['italic with underscores', '<p>an |</p>', '_it_', `<p>an <i>it</i>${CARET_SPAN}</p>`],
    ['inline code', '<p>run |</p>', '`ls -la`', `<p>run <code>ls -la</code>${CARET_SPAN}</p>`],
    ['strikethrough', '<p>|</p>', '~~gone~~', `<p><s>gone</s>${CARET_SPAN}</p>`],
    ['bold before text that follows the caret', '<p>|, then</p>', '**now**', '<p><b>now</b>, then</p>'],
    ['bullet list', '<p>|</p>', '- ', '<ul><li><br></li></ul>'],
    ['bullet list with a star, keeping the text after the caret', '<p>|milk</p>', '* ', '<ul><li>milk</li></ul>'],
    ['numbered list', '<p>|</p>', '1. ', '<ol><li><br></li></ol>'],
    ['numbered list from 7', '<p>|</p>', '7) ', '<ol start="7"><li><br></li></ol>'],
    ['check list', '<p>|</p>', '[ ] ', '<ul data-mw-list="check"><li data-mw-checked="false"><br></li></ul>'],
    ['ticked check list', '<p>|</p>', '[x] ', '<ul data-mw-list="check"><li data-mw-checked="true"><br></li></ul>'],
    ['check box in a bullet item turns the list into a check list', '<ul><li>a</li><li>|</li></ul>', '[ ] ', '<ul data-mw-list="check"><li data-mw-checked="false">a</li><li data-mw-checked="false"><br></li></ul>'],
    ['horizontal line', '<p>a</p><p>|</p>', '---\n', '<p>a</p><hr><p><br></p>'],
    ['horizontal line from stars', '<p>|</p>', '***\n', '<hr><p><br></p>'],
    ['link', '<p>see |</p>', 'https://example.com ', '<p>see <a href="https://example.com">https://example.com</a> </p>'],
    ['www link', '<p>|</p>', 'www.example.com ', '<p><a href="https://www.example.com">www.example.com</a> </p>'],
    ['e-mail link, the full stop left out', '<p>write to |</p>', 'ana@example.com. ', '<p>write to <a href="mailto:ana@example.com">ana@example.com</a>. </p>'],
    ['link on Enter', '<p>|</p>', 'https://example.com\n', '<p><a href="https://example.com">https://example.com</a></p><p><br></p>'],
  ])('%s', (_name, markup, typed, html) => {
    const { type, html: now, kit: made } = mount(markup);
    type(typed);
    expect(now()).toBe(html);
    // The step before the conversion is the literal text: one undo gives it back.
    const literal = made.history[made.history.length - 2]!;
    expect(literal).not.toBe(html);
    expect(literal.replace(/<[^>]+>/g, '')).toContain(typed.replace('\n', '').trimEnd());
  });

  it('headings, quote and code paragraph go through the style commands', () => {
    const heading = mount('<p>|Title</p>');
    heading.type('## ');
    expect(heading.kit.host.firstElementChild!.tagName).toBe('H2');
    expect(heading.kit.host.textContent).toBe('Title');
    heading.kit.dispose();
    const quote = mount('<p>|</p>');
    quote.type('> ');
    expect(quote.kit.host.querySelector('blockquote > p')).not.toBeNull();
    expect(quote.kit.host.textContent).toBe('');
    quote.kit.dispose();
    const code = mount('<p>|</p>');
    code.type('```\n');
    expect(code.kit.host.children).toHaveLength(1);
    expect(code.kit.host.firstElementChild!.tagName).toBe('PRE');
  });

  it('what is typed after a conversion is not inside the new element', () => {
    const { type, kit: made } = mount('<p>|</p>');
    type('**bold** and more');
    expect(made.host.querySelector('b')!.textContent).toBe('bold');
    expect(made.host.textContent!.replace(ZWSP, '')).toBe('bold and more');
  });

  it('typography is off by default and follows the language when on', () => {
    const off = mount('<p>|</p>');
    off.type('"so... yes -- no"');
    expect(off.html()).toBe('<p>"so... yes -- no"</p>');
    off.kit.dispose();
    const families = () => ({ ...AUTOFORMAT_DEFAULTS, typography: true });
    const en = mount('<p>|</p>', { families });
    en.type('"so... yes -- it\'s text---ok"');
    expect(en.html()).toBe('<p>“so… yes – it’s text—ok”</p>');
    en.kit.dispose();
    const de = mount('<p>|</p>', { families, lang: () => 'de' });
    de.type('"ja"');
    expect(de.html()).toBe('<p>„ja“</p>');
    de.kit.dispose();
    const ja = mount('<p>|</p>', { families, lang: () => 'ja' });
    ja.type('"x"');
    expect(ja.html()).toBe('<p>"x"</p>');
  });
});

describe('must not fire', () => {
  it.each<[string, string, string, string]>([
    ['inside code', '<p><code>|</code></p>', '**bold**', '<p><code>**bold**</code></p>'],
    ['inside a code paragraph', '<pre>|</pre>', '- ', '<pre>- </pre>'],
    ['inside link text', '<p><a href="https://example.com">|</a></p>', '*it*', '<p><a href="https://example.com">*it*</a></p>'],
    ['a list marker in an existing list', '<ul><li>|</li></ul>', '- ', '<ul><li>- </li></ul>'],
    ['a quote marker in a quote', '<blockquote><p>|</p></blockquote>', '> ', '<blockquote><p>&gt; </p></blockquote>'],
    ['a block rule in the quoted original', '<blockquote style="margin: 0px;"><p>|</p></blockquote>', '# ', '<blockquote style="margin: 0px;"><p># </p></blockquote>'],
    ['a block rule in the signature', '<div data-mw-signature="s1"><p>|</p></div>', '- ', '<div data-mw-signature="s1"><p>- </p></div>'],
    ['snake_case', '<p>|</p>', 'snake_case_name', '<p>snake_case_name</p>'],
    ['arithmetic', '<p>|</p>', '2 * 3 * 4', '<p>2 * 3 * 4</p>'],
    ['a path with an option', '<p>|</p>', 'C:\\path --flag ', '<p>C:\\path --flag </p>'],
    ['a heading marker in a heading', '<h2>|</h2>', '# ', '<h2># </h2>'],
    ['a marker in a table cell', '<table><tbody><tr><td>|</td></tr></tbody></table>', '- ', '<table><tbody><tr><td>- </td></tr></tbody></table>'],
  ])('%s', (_name, markup, typed, html) => {
    const { type, html: now } = mount(markup);
    type(typed);
    expect(now()).toBe(html);
  });

  it('a link keeps the closing bracket out', () => {
    const { type, html } = mount('<p>|</p>');
    type('(see https://example.com/x) ');
    expect(html()).toBe('<p>(see <a href="https://example.com/x">https://example.com/x</a>) </p>');
  });

  it('paste, drop, spell-check replacement and composition text are never converted', () => {
    for (const inputType of ['insertFromPaste', 'insertFromDrop', 'insertReplacementText', 'insertCompositionText']) {
      const { type, html, reads, kit: made } = mount('<p>|</p>');
      type('**bold**', { inputType });
      expect(html(), inputType).toBe('<p>**bold**</p>');
      expect(reads).toEqual([]);
      made.dispose();
    }
    const composing = mount('<p>|</p>');
    composing.type('**bold**', { composing: true });
    expect(composing.html()).toBe('<p>**bold**</p>');
    composing.kit.dispose();
    const flagged = mount('<p>|</p>', { composing: () => true });
    flagged.type('- ');
    expect(flagged.html()).toBe('<p>- </p>');
    expect(flagged.reads).toEqual([]);
  });

  it('a switched-off family', () => {
    const { type, html } = mount('<p>|</p>', { families: () => ({ ...AUTOFORMAT_DEFAULTS, inline: false, links: false }) });
    type('**bold** www.example.com ');
    expect(html()).toBe('<p>**bold** www.example.com </p>');
  });
});

describe('undo and Backspace', () => {
  it('Backspace right after a conversion reverts it once; the next Backspace is the browser\'s', () => {
    const { type, backspace, revert, auto } = mount('<p>|</p>');
    type('**bold**');
    expect(auto.pendingRevert()).toBe('literal:<p>**bold**</p>');
    const first = backspace();
    expect(first.defaultPrevented).toBe(true);
    expect(revert).toHaveBeenCalledTimes(1);
    expect(revert).toHaveBeenCalledWith('literal:<p>**bold**</p>');
    const second = backspace();
    expect(second.defaultPrevented).toBe(false);
    expect(revert).toHaveBeenCalledTimes(1);
    expect(auto.pendingRevert()).toBeNull();
  });

  it('typing a letter, or moving the caret, in between disables the revert', () => {
    const typed = mount('<p>|</p>');
    typed.type('**bold**x');
    expect(typed.backspace().defaultPrevented).toBe(false);
    expect(typed.revert).not.toHaveBeenCalled();
    typed.kit.dispose();
    const moved = mount('<p>|</p>');
    moved.type('**bold**');
    moved.kit.doc.getSelection()!.collapse(moved.kit.host.querySelector('b')!.firstChild, 1);
    expect(moved.backspace().defaultPrevented).toBe(false);
    expect(moved.revert).not.toHaveBeenCalled();
  });

  it('a Backspace with a modifier, or without a conversion before it, is left alone', () => {
    const { type, kit: made, revert } = mount('<p>|</p>');
    type('plain');
    const view = made.doc.defaultView!;
    const event = new view.KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true });
    made.host.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    type(' **b**');
    const word = new view.KeyboardEvent('keydown', { key: 'Backspace', ctrlKey: true, bubbles: true, cancelable: true });
    made.host.dispatchEvent(word);
    expect(word.defaultPrevented).toBe(false);
    expect(revert).not.toHaveBeenCalled();
  });

  it('each conversion is exactly one history step after the literal text', () => {
    const { type, kit: made } = mount('<p>|</p>');
    type('7. ');
    expect(made.history.slice(-2)).toEqual(['<p>7. </p>', '<ol start="7"><li><br></li></ol>']);
    type('**b**');
    expect(made.history.slice(-2).map((html) => html.replace(/<[^>]+>|\u200b/g, ''))).toEqual(['**b**', 'b']);
  });
});

describe('cost per keystroke', () => {
  const big = (blocks: number): string => `${'<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>'.repeat(blocks)}<p>The last one|</p>`;

  it('a character outside the trigger set reads nothing; a trigger reads the block once', () => {
    const { type, reads, kit: made } = mount(big(50));
    const walker = vi.spyOn(made.doc, 'createTreeWalker');
    const query = vi.spyOn(made.host, 'querySelectorAll');
    type('abcXYZ019,;:!?()#>/@');
    expect(reads).toEqual([]);
    expect(walker).not.toHaveBeenCalled();
    type(' ');
    expect(reads).toHaveLength(1);
    expect(walker).toHaveBeenCalledTimes(1);
    expect(query).not.toHaveBeenCalled();
  });

  it('the size of the document does not change what a keystroke reads', () => {
    const measure = (blocks: number): { reads: number[]; walked: number } => {
      const { type, reads, kit: made } = mount(big(blocks));
      let walked = 0;
      const original = made.doc.createTreeWalker.bind(made.doc);
      vi.spyOn(made.doc, 'createTreeWalker').mockImplementation((root, show, filter) => {
        const walker = original(root, show, filter);
        const previous = walker.previousNode.bind(walker);
        walker.previousNode = () => { walked += 1; return previous(); };
        return walker;
      });
      type(' and *more* text. ');
      const result = { reads: [...reads], walked };
      made.dispose();
      return result;
    };
    const small = measure(0);
    const large = measure(20_000);
    expect(large).toEqual(small);
    expect(small.reads.length).toBeGreaterThan(0);
    expect(Math.max(...small.reads)).toBeLessThanOrEqual(256);
  });

  it('never reads more than 256 characters of a long paragraph, and block rules do not fire on a cut window', () => {
    const { type, reads, html } = mount(`<p>${'x'.repeat(5000)}|</p>`);
    type(' ');
    expect(reads).toEqual([256]);
    expect(html()).toContain('x ');
  });
});
