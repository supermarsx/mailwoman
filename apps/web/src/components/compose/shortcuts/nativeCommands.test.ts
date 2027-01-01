// Table-driven: a key event through the real resolver and the real native
// commands, to the resulting HTML and selection (plan §9.2, mode H).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearSettings, loadSettings } from '../../../api/settings.ts';
import { attachNativeShortcuts, forwardKeyToFrame, type NativeAttachOptions } from './attachNative.ts';
import { nativeKit, press, type NativeKit } from './nativeTestKit.ts';
import type { EditorShortcutUi } from './types.ts';

let kit: NativeKit | undefined;
afterEach(() => { kit?.dispose(); kit = undefined; vi.restoreAllMocks(); });

function mount(markup: string, over: Partial<NativeAttachOptions> = {}) {
  kit = nativeKit(markup);
  const attachment = attachNativeShortcuts(kit.doc, { commands: kit.commands, format: kit.format, ...over });
  return { kit, attachment, key: (init: KeyboardEventInit) => press(kit!.doc, init) };
}

const K = {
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
} satisfies Record<string, KeyboardEventInit>;

describe('key to HTML', () => {
  it.each<[string, string, KeyboardEventInit, string, string?]>([
    ['inline code wraps the selection', '<p>run {ls} now</p>', K.code, '<p>run <code>ls</code> now</p>', 'ls'],
    ['inline code unwraps', '<p>run <code>{ls}</code> now</p>', K.code, '<p>run ls now</p>', 'ls'],
    ['inline code unwraps at a caret inside it', '<p>run <code>l|s</code> now</p>', K.code, '<p>run ls now</p>'],
    ['strikethrough wraps', '<p>{old} new</p>', K.strike, '<p><s>old</s> new</p>', 'old'],
    ['strikethrough unwraps', '<p><s>{old}</s> new</p>', K.strike, '<p>old new</p>', 'old'],
    ['strikethrough across formatting wraps each run', '<p>{a <b>b</b> c}</p>', K.strike, '<p><s>a </s><b><s>b</s></b><s> c</s></p>', 'a b c'],
    ['highlight on', '<p>{note} this</p>', K.highlight, '<p><span style="background-color: rgb(255, 255, 0);">note</span> this</p>', 'note'],
    ['highlight off', '<p><span style="background-color: rgb(255, 255, 0);">{note}</span> this</p>', K.highlight, '<p>note this</p>', 'note'],
    ['highlight off keeps the other styles of the span', '<p><span style="color: red; background-color: yellow;">{note}</span></p>', K.highlight, '<p><span style="color: red;">note</span></p>', 'note'],
    ['change case: lower to upper', '<p>{hello world}</p>', K.caseCycle, '<p>HELLO WORLD</p>', 'HELLO WORLD'],
    ['change case: upper to title', '<p>{HELLO WORLD}</p>', K.caseCycle, '<p>Hello World</p>', 'Hello World'],
    ['change case: mixed to lower', '<p>{Hello World}</p>', K.caseCycle, '<p>hello world</p>', 'hello world'],
    ['bulleted list', '<p>a|</p>', K.bullet, '<ul><li>a</li></ul>'],
    ['numbered list', '<p>a|</p>', K.number, '<ol><li>a</li></ol>'],
    ['bulleted list off', '<ul><li>a|</li></ul>', K.bullet, '<p>a</p>'],
    ['bullets to numbers', '<ul><li>a|</li></ul>', K.number, '<ol><li>a</li></ol>'],
    ['indent', '<p>a|</p>', K.indent, '<p style="margin-left: 40px;">a</p>'],
    ['outdent', '<p style="margin-left: 80px;">a|</p>', K.outdent, '<p style="margin-left: 40px;">a</p>'],
    ['indent follows a right-to-left paragraph', '<p dir="rtl">a|</p>', K.indent, '<p dir="rtl" style="margin-right: 40px;">a</p>'],
    ['indent follows an inherited direction', '<div dir="rtl"><p>a|</p></div>', K.indent, '<div dir="rtl"><p style="margin-right: 40px;">a</p></div>'],
    ['outdent in a right-to-left paragraph', '<p dir="rtl" style="margin-right: 80px;">a|</p>', K.outdent, '<p dir="rtl" style="margin-right: 40px;">a</p>'],
    ['outdent to zero drops the style', '<p dir="rtl" style="margin-right: 40px;">a|</p>', K.outdent, '<p dir="rtl">a</p>'],
    ['a right-to-left indent written on the left moves to the start side', '<p dir="rtl" style="margin-left: 40px;">a|</p>', K.indent, '<p dir="rtl" style="margin-right: 80px;">a</p>'],
    ['a mixed selection indents each paragraph on its own start side', '<p>{a</p><p dir="rtl">b}</p>', K.indent, '<p style="margin-left: 40px;">a</p><p dir="rtl" style="margin-right: 40px;">b</p>'],
    ['Tab in a list item nests it', '<ul><li>a</li><li>b|</li></ul>', K.tab, '<ul><li>a<ul><li>b</li></ul></li></ul>'],
    ['Shift+Tab in a nested item lifts it', '<ul><li>a<ul><li>b|</li></ul></li></ul>', K.shiftTab, '<ul><li>a</li><li>b</li></ul>'],
    ['center', '<p>a|</p>', K.center, '<p style="text-align: center;">a</p>'],
    ['move paragraph up', '<p>a</p><p>b|</p><p>c</p>', K.up, '<p>b</p><p>a</p><p>c</p>'],
    ['move paragraph down', '<p>a</p><p>b|</p><p>c</p>', K.down, '<p>a</p><p>c</p><p>b</p>'],
    ['move two selected paragraphs down', '<p>{a</p><p>b}</p><p>c</p>', K.down, '<p>c</p><p>a</p><p>b</p>', 'ab'],
    ['move a list item up inside its list', '<p>x</p><ul><li>1</li><li>2|</li></ul>', K.up, '<p>x</p><ul><li>2</li><li>1</li></ul>'],
    ['move inside the sanitizer wrapper', '<div class="mw-email-body"><p>a</p><p>b|</p></div>', K.up, '<div class="mw-email-body"><p>b</p><p>a</p></div>'],
    ['remove link at the caret', '<p>see <a href="https://example.com">the s|ite</a> now</p>', K.unlink, '<p>see the site now</p>'],
    ['remove every link in the selection', '<p>{<a href="https://a.example">a</a> and <a href="https://b.example">b</a>}</p>', K.unlink, '<p>a and b</p>', 'a and b'],
    ['non-breaking space', '<p>10|kg</p>', K.nbsp, '<p>10\u00a0kg</p>'],
  ])('%s', (_name, markup, init, html, selected) => {
    const { kit, key } = mount(markup);
    const before = kit.history.length;
    const event = key(init);
    expect(kit.html().replace(/&nbsp;/g, '\u00a0')).toBe(html);
    expect(event.defaultPrevented).toBe(true);
    if (selected !== undefined) expect(kit.selected()).toBe(selected);
    // One command, one undo step.
    expect(kit.history.length).toBe(before + 1);
  });

  it.each<[string, string, KeyboardEventInit]>([
    ['change case without a selection', '<p>hel|lo</p>', K.caseCycle],
    ['change case of digits', '<p>{123}</p>', K.caseCycle],
    ['quote inside a quoted original', '<p>On Monday Ana wrote:</p><blockquote style="margin: 0px;"><p>ori|ginal</p></blockquote>', K.quote],
    ['move up at the top', '<p>a|</p><p>b</p>', K.up],
    ['move down at the bottom', '<p>a</p><p>b|</p>', K.down],
    ['move the first list item up out of its list', '<p>x</p><ul><li>1|</li><li>2</li></ul>', K.up],
    ['remove link where there is none', '<p>pl|ain</p>', K.unlink],
    ['Tab in a paragraph (focus moves on)', '<p>a|</p>', K.tab],
    ['Shift+Tab in a paragraph', '<p>a|</p>', K.shiftTab],
    ['outdent with nothing to remove', '<p>a|</p>', K.outdent],
    ['Shift+Tab in the first table cell', '<table><tbody><tr><td>A|</td><td>B</td></tr></tbody></table>', K.shiftTab],
    ['a key the table does not list', '<p>a|</p>', { key: 'g', code: 'KeyG', ctrlKey: true }],
    ['typing', '<p>a|</p>', { key: 'x', code: 'KeyX' }],
    ['AltGr+Q on a German keyboard', '<p>a|</p>', { key: '@', code: 'KeyQ', ctrlKey: true, altKey: true }],
    ['a key during composition', '<p>a|</p>', { key: 'b', code: 'KeyB', ctrlKey: true, isComposing: true }],
  ])('left alone: %s', (_name, markup, init) => {
    const { kit, key } = mount(markup);
    const before = kit.html();
    const event = key(init);
    expect(event.defaultPrevented).toBe(false);
    expect(kit.html()).toBe(before);
    expect(kit.history).toHaveLength(1);
    expect(kit.exec).not.toHaveBeenCalled();
  });
});

describe('commands through the editor\'s own paths', () => {
  it('bold, italic and underline run the ribbon\'s command', () => {
    const { kit, key } = mount('<p>{word}</p>');
    for (const [letter, command] of [['b', 'bold'], ['i', 'italic'], ['u', 'underline']] as const) {
      const event = key({ key: letter, code: `Key${letter.toUpperCase()}`, ctrlKey: true });
      expect(event.defaultPrevented).toBe(true);
      expect(kit.exec).toHaveBeenLastCalledWith(command, false, undefined);
    }
  });

  it('headings and normal text use the style set; the code paragraph toggles', () => {
    const { kit, key } = mount('<p>Ti|tle</p>');
    key({ key: '2', code: 'Digit2', ctrlKey: true, altKey: true });
    expect(kit.host.firstElementChild!.tagName).toBe('H2');
    key({ key: '0', code: 'Digit0', ctrlKey: true, altKey: true });
    expect(kit.host.firstElementChild!.tagName).toBe('P');
    key({ key: 'N', code: 'KeyN', ctrlKey: true, shiftKey: true });
    expect(kit.host.firstElementChild!.tagName).toBe('P');
    key(K.codeBlock);
    expect(kit.host.firstElementChild!.tagName).toBe('PRE');
    key(K.codeBlock);
    expect(kit.host.firstElementChild!.tagName).toBe('P');
    expect(kit.host.textContent).toBe('Title');
  });

  it('quote wraps the paragraph with the Quote style and unwraps it again; Ctrl+Alt+Q is the same command', () => {
    const { kit, key } = mount('<p>a|</p><p>b</p>');
    expect(key(K.quote).defaultPrevented).toBe(true);
    expect(kit.host.querySelector('blockquote > p')!.textContent).toBe('a');
    expect(kit.host.querySelectorAll('blockquote')).toHaveLength(1);
    expect(kit.host.lastElementChild!.outerHTML).toBe('<p>b</p>');
    expect(key({ key: 'q', code: 'KeyQ', ctrlKey: true, altKey: true }).defaultPrevented).toBe(true);
    expect(kit.host.querySelector('blockquote')).toBeNull();
    expect(kit.host.textContent).toBe('ab');
    expect(kit.history).toHaveLength(3);
  });

  it('font size, subscript, superscript and clear formatting', () => {
    const { kit, key } = mount('<p>{Hi}</p>');
    key({ key: ']', code: 'BracketRight', ctrlKey: true });
    expect(kit.host.querySelector<HTMLElement>('span')!.style.fontSize).toBe('12pt');
    key({ key: '>', code: 'Period', ctrlKey: true, shiftKey: true });
    expect(Array.from(kit.host.querySelectorAll<HTMLElement>('span')).map((span) => span.style.fontSize)).toContain('14pt');
    key({ key: '=', code: 'Equal', ctrlKey: true });
    expect(kit.host.querySelector('sub')).not.toBeNull();
    key({ key: '+', code: 'Equal', ctrlKey: true, shiftKey: true });
    expect(kit.host.querySelector('sub')).toBeNull();
    expect(kit.host.querySelector('sup')).not.toBeNull();
    key({ key: '\\', code: 'Backslash', ctrlKey: true });
    expect(kit.html()).toBe('<p>Hi</p>');
  });

  it('a pending inline code at a caret is a marked, empty element', () => {
    const { kit, key } = mount('<p>a|</p>');
    key(K.code);
    const pending = kit.host.querySelector('code[data-mw-native-caret]')!;
    expect(pending.textContent).toBe('\u200b');
    const caret = kit.commands.range()!.startContainer;
    expect(caret === pending || caret.parentElement === pending).toBe(true);
  });

  it('checklist, duplicate paragraph and horizontal line have no key and run by id', () => {
    const { kit, attachment } = mount('<p>a|</p><p>b</p>');
    expect(attachment.commands.run('block.duplicate')).toBe(true);
    expect(kit.html()).toBe('<p>a</p><p>a</p><p>b</p>');
    expect(attachment.commands.run('insert.rule')).toBe(true);
    expect(kit.html()).toBe('<p>a</p><hr><p>a</p><p>b</p>');
    expect(attachment.commands.run('list.check')).toBe(true);
    expect(kit.host.querySelector('ul[data-mw-list="check"] > li[data-mw-checked="false"]')!.textContent).toBe('a');
  });

  it('a horizontal line at the end gets a paragraph after it for the caret', () => {
    const { kit, attachment } = mount('<ul><li>a|</li></ul>');
    attachment.commands.run('insert.rule');
    expect(kit.html()).toBe('<ul><li>a</li></ul><hr><p><br></p>');
    expect(kit.commands.range()!.startContainer).toBe(kit.host.lastElementChild);
  });

  it('a paragraph with an inline image is not duplicated', () => {
    const { attachment } = mount('<p>a|<img alt="x"></p>');
    expect(attachment.commands.can('block.duplicate')).toBe(false);
  });

  it('Tab moves between table cells and adds a row after the last one', () => {
    const { kit, key } = mount('<table><tbody><tr><td>A|</td><td>B</td></tr><tr><td>C</td><td>D</td></tr></tbody></table>');
    expect(key(K.tab).defaultPrevented).toBe(true);
    expect(kit.selected()).toBe('B');
    key(K.tab); key(K.tab);
    expect(kit.selected()).toBe('D');
    key(K.shiftTab);
    expect(kit.selected()).toBe('C');
    key(K.tab);
    expect(key(K.tab).defaultPrevented).toBe(true);
    expect(kit.host.querySelectorAll('tr')).toHaveLength(3);
    expect(kit.commands.current()!.closest('tr')).toBe(kit.host.querySelectorAll('tr')[2]);
  });

  it('Ctrl+K hands the frame\'s selection, or the link under the caret, to the link dialog', () => {
    const requestLink = vi.fn();
    const ui: EditorShortcutUi = { requestLink, openFontDialog: vi.fn(), openFindReplace: vi.fn(), report: vi.fn(), dateTimeText: () => '6 December 2026 at 20:30' };
    const first = mount('<p>read {the manual} first</p>', { ui });
    expect(first.key({ key: 'k', code: 'KeyK', ctrlKey: true }).defaultPrevented).toBe(true);
    expect(requestLink).toHaveBeenLastCalledWith({ selectedText: 'the manual' });
    first.kit.dispose();
    const second = mount('<p>see <a href="https://example.com" title="t">the s|ite</a></p>', { ui });
    second.key({ key: 'k', code: 'KeyK', ctrlKey: true });
    const edit = requestLink.mock.lastCall![0].edit;
    expect(edit).toMatchObject({ caption: 'the site', href: 'https://example.com', title: 't', newTab: false });
    edit.apply({ caption: 'our site', href: 'https://example.org', title: '', newTab: true });
    expect(second.kit.html()).toBe('<p>see <a href="https://example.org" target="_blank" rel="noopener noreferrer">our site</a></p>');
    edit.remove();
    expect(second.kit.html()).toBe('<p>see our site</p>');
    // Dialog keys of the same ui.
    second.key({ key: 'd', code: 'KeyD', ctrlKey: true });
    expect(ui.openFontDialog).toHaveBeenCalledTimes(1);
    second.key({ key: 'h', code: 'KeyH', ctrlKey: true });
    expect(ui.openFindReplace).toHaveBeenCalledTimes(1);
    second.key({ key: 'D', code: 'KeyD', altKey: true, shiftKey: true });
    expect(second.kit.host.textContent).toContain('6 December 2026 at 20:30');
  });

  it('without a ui the dialog keys are left to the browser', () => {
    const { key } = mount('<p>a|</p>');
    for (const init of [{ key: 'k', code: 'KeyK', ctrlKey: true }, { key: 'd', code: 'KeyD', ctrlKey: true }, { key: 'h', code: 'KeyH', ctrlKey: true }]) expect(key(init).defaultPrevented).toBe(false);
  });

  it('paste as plain text arms one paste and leaves the key to the browser', () => {
    const { attachment, key } = mount('<p>a|</p>');
    const data = { getData: (type: string) => (type === 'text/html' ? '<b>rich</b>' : 'rich') };
    const paste = { preventDefault: vi.fn(), clipboardData: data } as unknown as ClipboardEvent;
    expect(attachment.pasteEvent(paste)).toBe(paste);
    expect(key({ key: 'V', code: 'KeyV', ctrlKey: true, shiftKey: true }).defaultPrevented).toBe(false);
    const shim = attachment.pasteEvent(paste);
    expect(shim.clipboardData!.getData('text/html')).toBe('');
    expect(shim.clipboardData!.getData('text/plain')).toBe('rich');
    // Once.
    expect(attachment.pasteEvent(paste)).toBe(paste);
  });

  it('match-formatting paste and undo/redo go to the editor\'s own functions', () => {
    const paste = vi.fn();
    const move = vi.fn();
    const { key } = mount('<p>a|</p>', { paste, history: { move } });
    expect(key({ key: 'v', code: 'KeyV', ctrlKey: true, altKey: true }).defaultPrevented).toBe(true);
    expect(paste).toHaveBeenCalledWith('merge');
    key({ key: 'z', code: 'KeyZ', ctrlKey: true });
    key({ key: 'y', code: 'KeyY', ctrlKey: true });
    key({ key: 'Z', code: 'KeyZ', ctrlKey: true, shiftKey: true });
    expect(move.mock.calls).toEqual([[-1], [1], [1]]);
  });
});

describe('listener rules', () => {
  it('a switched-off feature makes its key inert', () => {
    const { kit, key } = mount('<p>a|</p>', { featureOn: (id) => id !== 'format.lists' && id !== 'format.indent' });
    expect(key(K.bullet).defaultPrevented).toBe(false);
    expect(key(K.indent).defaultPrevented).toBe(false);
    expect(kit.html()).toBe('<p>a</p>');
  });

  it('nothing runs between compositionstart and compositionend', () => {
    const { kit, key } = mount('<p>{a}</p>');
    kit.doc.dispatchEvent(new (kit.doc.defaultView!.Event)('compositionstart'));
    expect(key(K.code).defaultPrevented).toBe(false);
    expect(key(K.tab).defaultPrevented).toBe(false);
    expect(kit.html()).toBe('<p>a</p>');
    kit.doc.dispatchEvent(new (kit.doc.defaultView!.Event)('compositionend'));
    expect(key(K.code).defaultPrevented).toBe(true);
  });

  it('a key the editor already handled is not handled again', () => {
    const { kit } = mount('<p>{a}</p>');
    const event = new (kit.doc.defaultView!.KeyboardEvent)('keydown', { ...K.code, bubbles: true, cancelable: true });
    event.preventDefault();
    kit.host.dispatchEvent(event);
    expect(kit.html()).toBe('<p>a</p>');
  });

  it('adds no listener to the parent document, and removes its own on detach', () => {
    const parent = vi.spyOn(document, 'addEventListener');
    const { kit, attachment, key } = mount('<p>{a}</p>');
    expect(parent).not.toHaveBeenCalled();
    attachment.detach();
    expect(key(K.code).defaultPrevented).toBe(false);
    expect(kit.html()).toBe('<p>a</p>');
  });

  it('bridges only active frame commands, with IME and repeat state preserved', () => {
    const frame = document.createElement('iframe');
    const parent = vi.fn((event:KeyboardEvent) => event.preventDefault());
    frame.addEventListener('keydown',parent);
    let enabled=true;
    const {key}=mount('<p>a|</p>',{forward:forwardKeyToFrame(frame),enabled:()=>enabled});
    const save={key:'s',code:'KeyS',ctrlKey:true};
    expect(key(save).defaultPrevented).toBe(true);
    key({...save,isComposing:true});
    key({key:'s',code:'KeyS'});
    key({key:'F7',ctrlKey:true});
    key({key:'F7',ctrlKey:true,shiftKey:true,altKey:true});
    enabled=false;
    key(save);
    for(const name of ['F7','F8','F9']) key({key:name,ctrlKey:true,shiftKey:true,repeat:true});
    frame.hidden=true;
    key({key:'F7',ctrlKey:true,shiftKey:true});
    expect(parent.mock.calls.map(([event])=>[event.key,event.repeat])).toEqual([['s',false],['F7',true],['F8',true],['F9',true]]);
  });

  it('respects customized workspace close chords without handing typing or formatting to the parent', async () => {
    const forward=vi.fn();
    const {key}=mount('<p>a|</p>',{forward});
    try {
      await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{
        'shortcuts.closeTab':{value:'Ctrl+Shift+F2',source:'user',locked:false},
        'shortcuts.closeOtherTabs':{value:'Ctrl+B',source:'user',locked:false},
        'shortcuts.closeAllTabs':{value:'x',source:'user',locked:false},
      }}),{headers:{'content-type':'application/json'}})});
      key({key:'F7',ctrlKey:true,shiftKey:true});
      key({key:'F2',metaKey:true,shiftKey:true});
      key({key:'F2',ctrlKey:true,shiftKey:true});
      key({key:'b',code:'KeyB',ctrlKey:true});
      key({key:'x',code:'KeyX'});
      expect(forward.mock.calls.map(([event])=>event.key)).toEqual(['F2','F2']);
    } finally {clearSettings();}
  });

  it('forwards Alt+H, Ctrl+F1 and an unconsumed Esc to the parent, and composer keys to the host', () => {
    const forward = vi.fn();
    const calls: string[] = [];
    const host = { busy: () => false, send: () => calls.push('send'), saveDraft: () => calls.push('save'), focusPane: (direction: 1 | -1) => calls.push(`pane${direction}`), openShortcutsHelp: () => calls.push('help') };
    const { key } = mount('<p>a|</p>', { forward, host: () => host });
    key({ key: 'h', code: 'KeyH', altKey: true });
    key({ key: 'F1', code: 'F1', ctrlKey: true });
    key({ key: 'Escape', code: 'Escape' });
    key({ key: 'a', code: 'KeyA' });
    expect(forward.mock.calls.map(([event]) => event.key)).toEqual(['h', 'F1', 'Escape']);
    expect(key({ key: 's', code: 'KeyS', ctrlKey: true }).defaultPrevented).toBe(true);
    key({ key: 'F6', code: 'F6' });
    key({ key: '/', code: 'Slash', ctrlKey: true });
    key({ key: 'Enter', code: 'Enter', ctrlKey: true });
    expect(calls).toEqual(['save', 'pane1', 'help', 'send']);
    expect(forward).toHaveBeenCalledTimes(3);
  });
});
