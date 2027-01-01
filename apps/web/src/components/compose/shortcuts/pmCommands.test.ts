// Table-driven: a key event through the real resolver and the real ProseMirror
// commands under `richSchema`, to the HTML `htmlFromDoc` sends (plan §9.2, mode R).
import { baseKeymap } from 'prosemirror-commands';
import { history, redo, undo } from 'prosemirror-history';
import { keymap as pmKeymap } from 'prosemirror-keymap';
import { splitListItem } from 'prosemirror-schema-list';
import type { EditorState } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { richSchema } from '../richtext.ts';
import { buildKeymap, handleShortcutKey } from './keymap.ts';
import { createPmShortcutCommands, type PmShortcutOptions } from './pmCommands.ts';
import { composeShortcutPlugin, pmShortcutCommands } from './pmPlugin.ts';
import { pmHtml, pmSelected, pmState } from './pmTestKit.ts';
import type { EditorShortcutUi } from './types.ts';

function mount(markup: string, over: Partial<PmShortcutOptions> = {}, featureOn?: (id: string) => boolean) {
  let state = pmState(markup);
  let steps = 0;
  const commands = createPmShortcutCommands({ state: () => state, dispatch: (tr) => { state = state.apply(tr); if (tr.docChanged) steps += 1; }, ...over });
  const keymap = buildKeymap({ apple: false, mode: 'rich', scopes: ['body', 'composer'], ...(featureOn ? { featureOn } : {}) });
  const key = (init: KeyboardEventInit): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', { ...init, cancelable: true });
    handleShortcutKey(event, keymap, commands, undefined);
    return event;
  };
  return { commands, key, html: () => pmHtml(state), selected: () => pmSelected(state), state: () => state, steps: () => steps, apply: (run: (state: EditorState) => EditorState) => { state = run(state); } };
}

const K = {
  bold: { key: 'b', code: 'KeyB', ctrlKey: true },
  italic: { key: 'i', code: 'KeyI', ctrlKey: true },
  underline: { key: 'u', code: 'KeyU', ctrlKey: true },
  code: { key: 'e', code: 'KeyE', ctrlKey: true },
  strike: { key: 'X', code: 'KeyX', ctrlKey: true, shiftKey: true },
  highlight: { key: 'h', code: 'KeyH', ctrlKey: true, altKey: true },
  caseCycle: { key: 'F3', code: 'F3', shiftKey: true },
  quote: { key: '(', code: 'Digit9', ctrlKey: true, shiftKey: true },
  codeBlock: { key: 'c', code: 'KeyC', ctrlKey: true, altKey: true },
  bullet: { key: '*', code: 'Digit8', ctrlKey: true, shiftKey: true },
  number: { key: '&', code: 'Digit7', ctrlKey: true, shiftKey: true },
  indent: { key: 'm', code: 'KeyM', ctrlKey: true },
  outdent: { key: 'M', code: 'KeyM', ctrlKey: true, shiftKey: true },
  tab: { key: 'Tab', code: 'Tab' },
  shiftTab: { key: 'Tab', code: 'Tab', shiftKey: true },
  up: { key: 'ArrowUp', code: 'ArrowUp', altKey: true, shiftKey: true },
  down: { key: 'ArrowDown', code: 'ArrowDown', altKey: true, shiftKey: true },
  unlink: { key: 'K', code: 'KeyK', ctrlKey: true, shiftKey: true },
  center: { key: 'E', code: 'KeyE', ctrlKey: true, shiftKey: true },
  nbsp: { key: ' ', code: 'Space', ctrlKey: true, shiftKey: true },
  heading2: { key: '2', code: 'Digit2', ctrlKey: true, altKey: true },
  normal: { key: '0', code: 'Digit0', ctrlKey: true, altKey: true },
  sub: { key: '=', code: 'Equal', ctrlKey: true },
  sup: { key: '+', code: 'Equal', ctrlKey: true, shiftKey: true },
  fine: { key: ']', code: 'BracketRight', ctrlKey: true },
  clear: { key: '\\', code: 'Backslash', ctrlKey: true },
} satisfies Record<string, KeyboardEventInit>;

afterEach(() => vi.restoreAllMocks());

describe('key to HTML', () => {
  it.each<[string, string, KeyboardEventInit, string, string?]>([
    ['bold', '<p>a {word} b</p>', K.bold, '<p>a <strong>word</strong> b</p>', 'word'],
    ['bold off', '<p>a <strong>{word}</strong> b</p>', K.bold, '<p>a word b</p>', 'word'],
    ['italic', '<p>{word}</p>', K.italic, '<p><em>word</em></p>', 'word'],
    ['underline', '<p>{word}</p>', K.underline, '<p><u>word</u></p>', 'word'],
    ['inline code', '<p>run {ls} now</p>', K.code, '<p>run <code>ls</code> now</p>', 'ls'],
    ['inline code off', '<p>run <code>{ls}</code> now</p>', K.code, '<p>run ls now</p>', 'ls'],
    ['strikethrough', '<p>{old} new</p>', K.strike, '<p><s>old</s> new</p>', 'old'],
    ['strikethrough off', '<p><s>{old}</s> new</p>', K.strike, '<p>old new</p>', 'old'],
    ['highlight on', '<p>{note} this</p>', K.highlight, '<p><span style="background-color: rgb(255, 255, 0);">note</span> this</p>', 'note'],
    ['highlight off', '<p><span style="background-color: #ffff00">{note}</span> this</p>', K.highlight, '<p>note this</p>', 'note'],
    ['subscript', '<p>H{2}O</p>', K.sub, '<p>H<sub>2</sub>O</p>', '2'],
    ['superscript', '<p>m{2}</p>', K.sup, '<p>m<sup>2</sup></p>', '2'],
    ['font size by 1 pt', '<p>{Hi}</p>', K.fine, '<p><span style="font-size: 12pt;">Hi</span></p>', 'Hi'],
    ['clear formatting', '<p><strong>{Hi}</strong></p>', K.clear, '<p>Hi</p>'],
    ['change case: lower to upper', '<p>{hello world}</p>', K.caseCycle, '<p>HELLO WORLD</p>', 'HELLO WORLD'],
    ['change case: upper to title', '<p>{HELLO WORLD}</p>', K.caseCycle, '<p>Hello World</p>', 'Hello World'],
    ['change case: mixed to lower', '<p>{Hello World}</p>', K.caseCycle, '<p>hello world</p>', 'hello world'],
    ['heading', '<p>Ti|tle</p>', K.heading2, '<h2>Title</h2>'],
    ['normal text', '<h2>Ti|tle</h2>', K.normal, '<p>Title</p>'],
    ['normal text by Ctrl+Shift+N', '<h3>Ti|tle</h3>', { key: 'N', code: 'KeyN', ctrlKey: true, shiftKey: true }, '<p>Title</p>'],
    ['quote on', '<p>a|</p><p>b</p>', K.quote, '<blockquote><p>a</p></blockquote><p>b</p>'],
    ['quote off', '<blockquote><p>a|</p></blockquote>', K.quote, '<p>a</p>'],
    ['quote by Ctrl+Alt+Q', '<p>a|</p>', { key: 'q', code: 'KeyQ', ctrlKey: true, altKey: true }, '<blockquote><p>a</p></blockquote>'],
    ['code paragraph on', '<p>a|</p>', K.codeBlock, '<pre><code>a</code></pre>'],
    ['code paragraph off', '<pre><code>a|</code></pre>', K.codeBlock, '<p>a</p>'],
    ['bulleted list', '<p>a|</p>', K.bullet, '<ul><li><p>a</p></li></ul>'],
    ['bulleted list off', '<ul><li><p>a|</p></li></ul>', K.bullet, '<p>a</p>'],
    ['numbered list', '<p>a|</p>', K.number, '<ol><li><p>a</p></li></ol>'],
    ['bullets to numbers', '<ul><li><p>a|</p></li></ul>', K.number, '<ol><li><p>a</p></li></ol>'],
    ['indent', '<p>a|</p>', K.indent, '<p style="margin-left: 40px;">a</p>'],
    ['outdent', '<p style="margin-left: 80px">a|</p>', K.outdent, '<p style="margin-left: 40px;">a</p>'],
    ['indent follows a right-to-left paragraph', '<p dir="rtl">a|</p>', K.indent, '<p style="margin-right: 40px;" dir="rtl">a</p>'],
    ['a second indent in a right-to-left paragraph', '<p dir="rtl" style="margin-right: 40px">a|</p>', K.indent, '<p style="margin-right: 80px;" dir="rtl">a</p>'],
    ['outdent in a right-to-left paragraph', '<p dir="rtl" style="margin-right: 80px">a|</p>', K.outdent, '<p style="margin-right: 40px;" dir="rtl">a</p>'],
    ['outdent to zero drops the style', '<p dir="rtl" style="margin-right: 40px">a|</p>', K.outdent, '<p dir="rtl">a</p>'],
    ['a right-to-left indent written on the left moves to the start side', '<p dir="rtl" style="margin-left: 40px">a|</p>', K.indent, '<p style="margin-right: 80px;" dir="rtl">a</p>'],
    ['a mixed selection indents each paragraph on its own start side', '<p>{a</p><p dir="rtl">b}</p>', K.indent, '<p style="margin-left: 40px;">a</p><p style="margin-right: 40px;" dir="rtl">b</p>'],
    ['Tab in a list item nests it', '<ul><li><p>a</p></li><li><p>b|</p></li></ul>', K.tab, '<ul><li><p>a</p><ul><li><p>b</p></li></ul></li></ul>'],
    ['Shift+Tab in a nested item lifts it', '<ul><li><p>a</p><ul><li><p>b|</p></li></ul></li></ul>', K.shiftTab, '<ul><li><p>a</p></li><li><p>b</p></li></ul>'],
    ['center', '<p>a|</p>', K.center, '<p style="text-align: center;">a</p>'],
    ['move paragraph up', '<p>a</p><p>b|</p><p>c</p>', K.up, '<p>b</p><p>a</p><p>c</p>'],
    ['move paragraph down', '<p>a</p><p>b|</p><p>c</p>', K.down, '<p>a</p><p>c</p><p>b</p>'],
    ['move two selected paragraphs down', '<p>{a</p><p>b}</p><p>c</p>', K.down, '<p>c</p><p>a</p><p>b</p>', 'a\nb'],
    ['move a list item up inside its list', '<p>x</p><ul><li><p>1</p></li><li><p>2|</p></li></ul>', K.up, '<p>x</p><ul><li><p>2</p></li><li><p>1</p></li></ul>'],
    ['remove link at the caret', '<p>see <a href="https://example.com">the s|ite</a> now</p>', K.unlink, '<p>see the site now</p>'],
    ['remove every link in the selection', '<p>{<a href="https://a.example">a</a> and <a href="https://b.example">b</a>}</p>', K.unlink, '<p>a and b</p>', 'a and b'],
    ['non-breaking space', '<p>10|kg</p>', K.nbsp, '<p>10\u00a0kg</p>'],
  ])('%s', (_name, markup, init, html, selected) => {
    const editor = mount(markup);
    const event = editor.key(init);
    expect(editor.html().replace(/&nbsp;/g, '\u00a0')).toBe(html);
    expect(event.defaultPrevented).toBe(true);
    if (selected !== undefined) expect(editor.selected()).toBe(selected);
    // One command, one transaction that changes the document.
    expect(editor.steps()).toBe(1);
  });

  it.each<[string, string, KeyboardEventInit]>([
    ['change case without a selection', '<p>hel|lo</p>', K.caseCycle],
    ['change case of digits', '<p>{123}</p>', K.caseCycle],
    ['move up at the top', '<p>a|</p><p>b</p>', K.up],
    ['move down at the bottom', '<p>a</p><p>b|</p>', K.down],
    ['move the first list item up out of its list', '<p>x</p><ul><li><p>1|</p></li><li><p>2</p></li></ul>', K.up],
    ['remove link where there is none', '<p>pl|ain</p>', K.unlink],
    ['Tab in a paragraph (focus moves on)', '<p>a|</p>', K.tab],
    ['Shift+Tab in a paragraph', '<p>a|</p>', K.shiftTab],
    ['outdent with nothing to remove', '<p>a|</p>', K.outdent],
    ['a key the table does not list', '<p>a|</p>', { key: 'g', code: 'KeyG', ctrlKey: true }],
    ['typing', '<p>a|</p>', { key: 'x', code: 'KeyX' }],
    ['AltGr+Q on a German keyboard', '<p>a|</p>', { key: '@', code: 'KeyQ', ctrlKey: true, altKey: true }],
    ['AltGr+2 on a Portuguese keyboard', '<p>a|</p>', { key: '@', code: 'Digit2', ctrlKey: true, altKey: true }],
    ['a key during composition', '<p>{a}</p>', { key: 'b', code: 'KeyB', ctrlKey: true, isComposing: true }],
    ['the dialog keys without a ui', '<p>a|</p>', { key: 'k', code: 'KeyK', ctrlKey: true }],
  ])('left alone: %s', (_name, markup, init) => {
    const editor = mount(markup);
    const before = editor.html();
    const event = editor.key(init);
    expect(event.defaultPrevented).toBe(false);
    expect(editor.html()).toBe(before);
    expect(editor.steps()).toBe(0);
  });
});

describe('commands with a caret, a table, a dialog', () => {
  it('a mark at a caret is pending for the next typed text', () => {
    const editor = mount('<p>a|</p>');
    expect(editor.key(K.code).defaultPrevented).toBe(true);
    expect(editor.state().storedMarks?.map((mark) => mark.type.name)).toEqual(['code']);
    editor.key(K.highlight);
    expect(editor.state().storedMarks?.map((mark) => mark.type.name).sort()).toEqual(['code', 'highlight']);
  });

  it('checklist, duplicate paragraph and horizontal line have no key and run by id', () => {
    const editor = mount('<p>a|</p><p>b</p>');
    expect(editor.commands.run('block.duplicate')).toBe(true);
    expect(editor.html()).toBe('<p>a</p><p>a</p><p>b</p>');
    expect(editor.commands.run('insert.rule')).toBe(true);
    expect(editor.html()).toBe('<p>a</p><hr><p>a</p><p>b</p>');
    const last = mount('<p>a|</p>');
    last.commands.run('insert.rule');
    expect(last.html()).toBe('<p>a</p><hr><p><br></p>');
    expect(last.state().selection.$from.parent.type.name).toBe('paragraph');
    expect(last.state().selection.from).toBe(last.state().doc.content.size - 1);
    const check = mount('<p>a|</p>');
    expect(check.commands.run('list.check')).toBe(true);
    expect(check.state().doc.firstChild!.attrs['listStyle']).toBe('check');
    expect(check.state().doc.firstChild!.firstChild!.attrs['checked']).toBe(false);
  });

  it('Tab moves between table cells and adds a row after the last one', () => {
    const editor = mount('<table><tbody><tr><td><p>A|</p></td><td><p>B</p></td></tr><tr><td><p>C</p></td><td><p>D</p></td></tr></tbody></table><p>after</p>');
    expect(editor.commands.inContext('table')).toBe(true);
    expect(editor.key(K.tab).defaultPrevented).toBe(true);
    expect(editor.selected()).toBe('B');
    editor.key(K.tab); editor.key(K.tab);
    expect(editor.selected()).toBe('D');
    editor.key(K.shiftTab);
    expect(editor.selected()).toBe('C');
    editor.key(K.tab);
    expect(editor.key(K.tab).defaultPrevented).toBe(true);
    const table = editor.state().doc.firstChild!;
    expect(table.childCount).toBe(3);
    expect(editor.state().selection.$from.node(2)).toBe(table.child(2));
    const first = mount('<table><tbody><tr><td><p>A|</p></td><td><p>B</p></td></tr></tbody></table>');
    expect(first.key(K.shiftTab).defaultPrevented).toBe(false);
  });

  it('Ctrl+K hands the selection, or the link under the caret, to the link dialog', () => {
    const requestLink = vi.fn();
    const ui: EditorShortcutUi = { requestLink, openFontDialog: vi.fn(), openFindReplace: vi.fn(), report: vi.fn(), dateTimeText: () => '6 December 2026 at 20:30' };
    const first = mount('<p>read {the manual} first</p>', { ui });
    expect(first.key({ key: 'k', code: 'KeyK', ctrlKey: true }).defaultPrevented).toBe(true);
    expect(requestLink).toHaveBeenLastCalledWith({ selectedText: 'the manual' });
    const second = mount('<p>see <a href="https://example.com" title="t">the <strong>s|ite</strong></a></p>', { ui });
    second.key({ key: 'k', code: 'KeyK', ctrlKey: true });
    const edit = requestLink.mock.lastCall![0].edit;
    expect(edit).toMatchObject({ caption: 'the site', href: 'https://example.com', title: 't', newTab: false });
    edit.apply({ caption: 'the site', href: 'https://example.org', title: '', newTab: true });
    expect(second.html()).toBe('<p>see <a href="https://example.org" target="_blank" rel="noopener noreferrer">the <strong>site</strong></a></p>');
    edit.remove();
    expect(second.html()).toBe('<p>see the <strong>site</strong></p>');
    second.key({ key: 'd', code: 'KeyD', ctrlKey: true });
    expect(ui.openFontDialog).toHaveBeenCalledTimes(1);
    second.key({ key: 'h', code: 'KeyH', ctrlKey: true });
    expect(ui.openFindReplace).toHaveBeenCalledTimes(1);
    second.key({ key: 'D', code: 'KeyD', altKey: true, shiftKey: true });
    expect(second.state().doc.textContent).toContain('6 December 2026 at 20:30');
  });

  it('paste as plain text arms one paste and leaves the key to the browser; match-formatting paste goes to the editor', () => {
    const paste = vi.fn();
    const editor = mount('<p>a|</p>', { paste });
    expect(editor.commands.plainPaste.take()).toBe(false);
    expect(editor.key({ key: 'V', code: 'KeyV', ctrlKey: true, shiftKey: true }).defaultPrevented).toBe(false);
    expect(editor.commands.plainPaste.take()).toBe(true);
    expect(editor.commands.plainPaste.take()).toBe(false);
    expect(editor.key({ key: 'v', code: 'KeyV', ctrlKey: true, altKey: true }).defaultPrevented).toBe(true);
    expect(paste).toHaveBeenCalledWith('merge');
  });

  it('a switched-off feature makes its key inert', () => {
    const editor = mount('<p>{a}</p>', {}, (id) => id !== 'format.lists' && id !== 'format.strikethrough');
    expect(editor.key(K.bullet).defaultPrevented).toBe(false);
    expect(editor.key(K.strike).defaultPrevented).toBe(false);
    expect(editor.html()).toBe('<p>a</p>');
  });

  it('undo and redo are the history commands, and one undo takes back one shortcut', () => {
    const editor = mount('<p>{word}</p>');
    editor.key(K.bold);
    editor.key({ key: 'z', code: 'KeyZ', ctrlKey: true });
    expect(editor.html()).toBe('<p>word</p>');
    editor.key({ key: 'y', code: 'KeyY', ctrlKey: true });
    expect(editor.html()).toBe('<p><strong>word</strong></p>');
    editor.key({ key: 'z', code: 'KeyZ', ctrlKey: true });
    editor.key({ key: 'Z', code: 'KeyZ', ctrlKey: true, shiftKey: true });
    expect(editor.html()).toBe('<p><strong>word</strong></p>');
  });
});

describe('the plugin in the editor\'s plugin list', () => {
  function view(markup: string, host?: Parameters<typeof composeShortcutPlugin>[0]) {
    const existing = { Enter: vi.fn(splitListItem(richSchema.nodes['list_item']!)), 'Mod-z': vi.fn(undo), 'Mod-y': vi.fn(redo), 'Mod-b': vi.fn(() => true) };
    const options = host ?? {};
    // The order H-R1 gives: history, the table plugin, then the editor's own keymap and the base keymap.
    const state = pmState(markup, [history(), composeShortcutPlugin(options), pmKeymap(existing), pmKeymap(baseKeymap)]);
    const place = document.createElement('div');
    document.body.append(place);
    const editor = new EditorView(place, { state });
    const press = (init: KeyboardEventInit): KeyboardEvent => {
      const event = new KeyboardEvent('keydown', { ...init, cancelable: true });
      const handled = editor.someProp('handleKeyDown', (handler) => handler(editor, event));
      if (handled) event.preventDefault();
      return event;
    };
    return { editor, press, existing, options, dispose: () => { editor.destroy(); place.remove(); } };
  }

  it('answers its keys first; Enter still reaches the existing keymap', () => {
    const { editor, press, existing, dispose } = view('<ul><li><p>a|</p></li></ul>');
    expect(press({ key: 'Enter', code: 'Enter' }).defaultPrevented).toBe(true);
    expect(existing.Enter).toHaveBeenCalled();
    expect(editor.state.doc.firstChild!.childCount).toBe(2);
    // The table has Ctrl+B: the old entry for it is not reached.
    press({ key: 'b', code: 'KeyB', ctrlKey: true });
    expect(existing['Mod-b']).not.toHaveBeenCalled();
    // Undo is in the table too and runs the same history command.
    press({ key: 'z', code: 'KeyZ', ctrlKey: true });
    expect(editor.state.doc.firstChild!.childCount).toBe(1);
    // A key the table does not list falls through to the plugins after it.
    expect(press({ key: 'a', code: 'KeyA', ctrlKey: true }).defaultPrevented).toBe(true);
    expect(editor.state.selection.from).toBeLessThan(editor.state.selection.to);
    dispose();
  });

  it('composer keys go to the host when there is one, and are left alone when there is none', () => {
    const calls: string[] = [];
    const host = { busy: () => false, send: () => calls.push('send'), saveDraft: () => calls.push('save'), focusPane: () => calls.push('pane'), openShortcutsHelp: () => calls.push('help') };
    const withHost = view('<p>a|</p>', { host: () => host });
    expect(withHost.press({ key: 's', code: 'KeyS', ctrlKey: true }).defaultPrevented).toBe(true);
    withHost.press({ key: 'F6', code: 'F6' });
    expect(calls).toEqual(['save', 'pane']);
    withHost.dispose();
    const without = view('<p>a|</p>');
    expect(without.press({ key: 's', code: 'KeyS', ctrlKey: true }).defaultPrevented).toBe(false);
    without.dispose();
  });

  it('pastes text only after paste-as-plain-text was armed', () => {
    const { editor, options, dispose } = view('<p>a|</p>');
    const data = { getData: (type: string) => (type === 'text/plain' ? 'one\ntwo' : '<b>one</b><p>two</p>') };
    const paste = { clipboardData: data, preventDefault: () => undefined } as unknown as ClipboardEvent;
    const run = (): boolean => editor.someProp('handlePaste', (handler) => handler(editor, paste, editor.state.doc.slice(0, 0), false)) === true;
    expect(run()).toBe(false);
    pmShortcutCommands(editor, options).run('paste.plain');
    expect(run()).toBe(true);
    expect(editor.state.doc.textContent).toBe('aonetwo');
    expect(editor.state.doc.childCount).toBe(2);
    expect(JSON.stringify(editor.state.doc.toJSON())).not.toContain('strong');
    expect(run()).toBe(false);
    dispose();
  });
});
