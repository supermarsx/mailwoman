import { history, undo } from 'prosemirror-history';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createNativeTidy } from './nativeTidy.ts';
import { nativeKit, type NativeKit } from './nativeTestKit.ts';
import { pmHtml, pmState } from './pmTestKit.ts';
import { createPmTidy } from './pmTidy.ts';
import { tidyBlankLines, tidyQuotes, tidyReport, tidySpaces, tidySteps } from './tidy.ts';

let kit: NativeKit | undefined;
afterEach(() => { kit?.dispose(); kit = undefined; });

describe('text transforms', () => {
  it('extra spaces', () => {
    expect(tidySpaces('one  two\u00a0\u00a0 three')).toEqual({ text: 'one two three', changes: 2 });
    expect(tidySpaces('wait , what ?  yes .')).toEqual({ text: 'wait, what? yes.', changes: 4 });
    expect(tidySpaces('end   ', { trimEnd: true })).toEqual({ text: 'end', changes: 1 });
    expect(tidySpaces('end  ')).toEqual({ text: 'end  ', changes: 0 });
    // Indentation, emoticons, decimals and names that start with a dot are kept.
    for (const kept of ['    indented', 'hi :)', 'costs .5 more', 'the .net file', 'a b']) expect(tidySpaces(kept).text).toBe(kept);
  });
  it('French keeps a narrow no-break space before ; : ! ?', () => {
    expect(tidySpaces('Quoi ? Oui ! Voici : a , b .', { lang: 'fr' }).text).toBe('Quoi\u202f? Oui\u202f! Voici\u202f: a, b.');
    expect(tidySpaces('Quoi\u202f?', { lang: 'fr' }).changes).toBe(0);
  });
  it('blank lines', () => {
    expect(tidyBlankLines('\n\na\n\n\n\nb\n \n\n')).toEqual({ text: 'a\n\nb', changes: 7 });
    expect(tidyBlankLines('a\n\nb')).toEqual({ text: 'a\n\nb', changes: 0 });
    expect(tidyBlankLines('\na\n\n\n\nb\n', false).text).toBe('\na\n\nb\n');
  });
  it('quotes both ways, with a count', () => {
    expect(tidyQuotes('"a" and \'b\'', 'curl', 'en')).toEqual({ text: '“a” and ‘b’', changes: 4 });
    expect(tidyQuotes('“a” «b»', 'straighten', 'en')).toEqual({ text: '"a" "b"', changes: 4 });
    expect(tidyQuotes('plain', 'curl', 'en').changes).toBe(0);
    expect(tidyQuotes('"x"', 'curl', 'ja')).toEqual({ text: '"x"', changes: 0 });
  });
  it('the key runs spaces and empty paragraphs, and curls quotes only when typography is on', () => {
    expect(tidySteps('tidy.selection', false)).toEqual(['spaces', 'emptyParagraphs']);
    expect(tidySteps('tidy.selection', true)).toEqual(['spaces', 'emptyParagraphs', 'curl']);
  });
  it('the report names what changed', () => {
    expect(tidyReport({ spaces: 3, emptyParagraphs: 2, quotes: 0, formats: 0 })).toBe('Extra spaces removed: 3, Empty paragraphs removed: 2');
    expect(tidyReport({ spaces: 0, emptyParagraphs: 0, quotes: 0, formats: 0 })).toBe('Nothing to tidy.');
  });
});

describe('native editor', () => {
  const QUOTED = '<p>On Monday Ana wrote:</p><blockquote style="margin: 0px;"><p>their  text , kept</p><p><br></p><p><br></p></blockquote>';
  const SIGNATURE = '<div data-mw-signature="s1"><p>--  Ana ,  Sales</p></div>';
  function mount(markup: string, typography = false) {
    kit = nativeKit(markup);
    const report = vi.fn();
    const tidy = createNativeTidy({ commands: kit.commands, lang: () => 'en', typography: () => typography, report });
    return { kit, tidy, report };
  }

  it('tidies the user\'s own text and leaves the quoted original, the signature and code alone', () => {
    const { kit: made, tidy, report } = mount(`<p>Hello  there , Ana .  </p><p><br></p><p><br></p><p><br></p><p>See <code>a  b</code> and <b>this  </b></p><pre>x  y</pre><p><br></p><p><br></p>${SIGNATURE}${QUOTED}`);
    expect(tidy('tidy.selection')).toBe(true);
    expect(made.html()).toBe(`<p>Hello there, Ana.</p><p><br></p><p>See <code>a  b</code> and <b>this</b></p><pre>x  y</pre><p><br></p><p><br></p>${SIGNATURE}${QUOTED}`);
    expect(report).toHaveBeenLastCalledWith('Extra spaces removed: 5, Empty paragraphs removed: 2');
    // One run, one undo step.
    expect(made.history).toHaveLength(2);
  });

  it('with a selection, only the selection; empty paragraphs at its edges go', () => {
    const { kit: made, tidy } = mount('<p>a  b</p><p>{<br></p><p>c  d</p><p><br></p><p>e}</p><p>f  g</p>');
    tidy('tidy.selection');
    expect(made.html()).toBe('<p>a  b</p><p>c d</p><p><br></p><p>e</p><p>f  g</p>');
  });

  it('curls quotes with the key only when typography is on, and by menu entry either way', () => {
    const off = mount('<p>"quote" it\'s</p>');
    off.tidy('tidy.selection');
    expect(off.kit.html()).toBe('<p>"quote" it\'s</p>');
    expect(off.report).toHaveBeenLastCalledWith('Nothing to tidy.');
    expect(off.kit.history).toHaveLength(1);
    off.tidy('tidy.curlQuotes');
    expect(off.kit.html()).toBe('<p>“quote” it’s</p>');
    off.tidy('tidy.straightenQuotes');
    expect(off.kit.html()).toBe('<p>"quote" it\'s</p>');
    off.kit.dispose();
    const on = mount('<p>"quote"</p>', true);
    on.tidy('tidy.selection');
    expect(on.kit.html()).toBe('<p>“quote”</p>');
  });

  it('match message font drops font, size and colour; clean pasted formatting also backgrounds and spacing, keeping structure and indent', () => {
    const font = mount('<p style="margin-left: 40px;"><span style="font-family: Arial; font-size: 20pt; color: red; font-weight: bold;">a</span> <font face="Times">b</font> <a href="https://example.com"><b>c</b></a></p>');
    font.tidy('tidy.matchFont');
    expect(font.kit.html()).toBe('<p style="margin-left: 40px;"><span style="font-weight: bold;">a</span> b <a href="https://example.com"><b>c</b></a></p>');
    font.kit.dispose();
    const pasted = mount('<p style="margin-left: 40px; line-height: 3; margin-top: 20px;"><span style="background-color: yellow; font-size: 9px;">a</span><i>b</i></p><ul><li style="color: blue;">c</li></ul>');
    pasted.tidy('tidy.cleanPasted');
    expect(pasted.kit.html()).toBe('<p style="margin-left: 40px;">a<i>b</i></p><ul><li>c</li></ul>');
  });
});

describe('rich editor', () => {
  function mount(markup: string, typography = false, protect?: Parameters<typeof createPmTidy>[0]['protect']) {
    let state = pmState(markup, [history()]);
    let steps = 0;
    const report = vi.fn();
    const dispatch = (tr: Parameters<Parameters<typeof createPmTidy>[0]['dispatch']>[0]): void => { state = state.apply(tr); steps += 1; };
    const tidy = createPmTidy({ state: () => state, dispatch, lang: () => 'en', typography: () => typography, report, ...(protect ? { protect } : {}) });
    return { tidy, report, html: () => pmHtml(state).replace(/&nbsp;/g, '\u00a0'), steps: () => steps, undo: () => undo(state, dispatch) };
  }

  it('tidies the user\'s own text in one step and leaves quotes and code alone', () => {
    const editor = mount('<p>Hello \u00a0there , Ana .\u00a0 </p><p></p><p></p><p></p><p>See <code>a \u00a0b</code> and <strong>this\u00a0 </strong></p><pre><code>x \u00a0y</code></pre><p></p><p></p><blockquote><p>their \u00a0text , kept</p></blockquote>');
    expect(editor.tidy('tidy.selection')).toBe(true);
    expect(editor.html()).toBe('<p>Hello there, Ana.</p><p><br></p><p>See <code>a \u00a0b</code> and <strong>this</strong></p><pre><code>x \u00a0y</code></pre><p><br></p><p><br></p><blockquote><p>their \u00a0text , kept</p></blockquote>');
    expect(editor.report).toHaveBeenLastCalledWith('Extra spaces removed: 5, Empty paragraphs removed: 2');
    expect(editor.steps()).toBe(1);
    editor.undo();
    expect(editor.html()).toContain('Hello \u00a0there , Ana .');
  });

  it('with a selection, only the selection', () => {
    const editor = mount('<p>a \u00a0b</p><p>{c \u00a0d</p><p>e \u00a0f}</p><p>g \u00a0h</p>');
    editor.tidy('tidy.spaces');
    expect(editor.html()).toBe('<p>a \u00a0b</p><p>c d</p><p>e f</p><p>g \u00a0h</p>');
  });

  it('quotes, fonts and a region the editor protects', () => {
    const quotes = mount('<p>"quote" it\'s</p>');
    quotes.tidy('tidy.selection');
    expect(quotes.html()).toBe('<p>"quote" it\'s</p>');
    expect(quotes.steps()).toBe(0);
    quotes.tidy('tidy.curlQuotes');
    expect(quotes.html()).toBe('<p>“quote” it’s</p>');
    quotes.tidy('tidy.straightenQuotes');
    expect(quotes.html()).toBe('<p>"quote" it\'s</p>');
    const font = mount('<p><span style="font-size: 20pt"><strong>a</strong></span> <span style="color: #ff0000">b</span></p>');
    font.tidy('tidy.matchFont');
    expect(font.html()).toBe('<p><strong>a</strong> b</p>');
    const guarded = mount('<p>mine \u00a0here</p><p>signature \u00a0here</p>', false, (state, pos) => state.doc.resolve(pos).parent.textContent.startsWith('signature'));
    guarded.tidy('tidy.spaces');
    expect(guarded.html()).toBe('<p>mine here</p><p>signature \u00a0here</p>');
  });
});
