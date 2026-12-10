import { afterEach, describe, expect, it, vi } from 'vitest';
import { AUTOFORMAT_DEFAULTS } from './autoformat/rules.ts';
import { attachPlainShortcuts, continueList, type PlainShortcutOptions } from './plain.ts';

let area: HTMLTextAreaElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => { detach?.(); area?.remove(); area = undefined; detach = undefined; });

/** `|` is the caret, `{` `}` the selection. */
function mount(text: string, options: PlainShortcutOptions = {}) {
  const made = document.createElement('textarea');
  area = made;
  document.body.append(made);
  const caret = text.indexOf('|');
  const from = caret >= 0 ? caret : text.indexOf('{');
  const to = caret >= 0 ? caret : text.indexOf('}') - 1;
  made.value = text.replace(/[|{}]/g, '');
  made.setSelectionRange(from, to);
  const inputs = vi.fn();
  made.addEventListener('input', inputs);
  detach = attachPlainShortcuts(made, options);
  const key = (init: KeyboardEventInit): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
    made.dispatchEvent(event);
    return event;
  };
  /** The value with the caret or selection marked again. */
  const shown = (): string => {
    const a = made.selectionStart, b = made.selectionEnd, v = made.value;
    return a === b ? `${v.slice(0, a)}|${v.slice(a)}` : `${v.slice(0, a)}{${v.slice(a, b)}}${v.slice(b)}`;
  };
  const type = (character: string): void => {
    const at = made.selectionStart;
    made.setRangeText(character, at, made.selectionEnd, 'end');
    made.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: character, bubbles: true }));
  };
  return { area: made, key, shown, inputs, type };
}

const ENTER = { key: 'Enter', code: 'Enter' };

it('allows pairing and list continuation to be controlled independently', () => {
  const {area,key,shown} = mount('- {one}',{autoPairs:()=>true,continueLists:()=>false});
  expect(key({key:'('}).defaultPrevented).toBe(true);
  expect(shown()).toBe('- ({one})');
  area.setSelectionRange(area.value.length,area.value.length);
  expect(key(ENTER).defaultPrevented).toBe(false);
});

describe('list continuation on Enter', () => {
  it.each<[string, string]>([
    ['- milk|', '- milk\n- |'],
    ['* milk|', '* milk\n* |'],
    ['  + nested|', '  + nested\n  + |'],
    ['1. one|', '1. one\n2. |'],
    ['9) nine|', '9) nine\n10) |'],
    ['intro\n- a\n- b|\nafter', 'intro\n- a\n- b\n- |\nafter'],
    // Enter on an empty item ends the list.
    ['- a\n- |', '- a\n|'],
    ['1. a\n2. |', '1. a\n|'],
  ])('%j', (before, after) => {
    const { key, shown, inputs } = mount(before);
    expect(key(ENTER).defaultPrevented).toBe(true);
    expect(shown()).toBe(after);
    expect(inputs).toHaveBeenCalled();
  });

  it.each<[string, string, KeyboardEventInit?, PlainShortcutOptions?]>([
    ['ordinary text', 'hello|'],
    ['a dash without a space', '-milk|'],
    ['Shift+Enter', '- milk|', { ...ENTER, shiftKey: true }],
    ['during composition', '- milk|', { ...ENTER, isComposing: true }],
    ['an input-method candidate key', '- milk|', { ...ENTER, keyCode: 229 }],
    ['with a selection', '- {milk}'],
    ['the blocks family switched off', '- milk|', ENTER, { families: () => ({ ...AUTOFORMAT_DEFAULTS, blocks: false }) }],
  ])('left to the browser: %s', (_name, before, init, options) => {
    const { key, shown } = mount(before, options);
    expect(key(init ?? ENTER).defaultPrevented).toBe(false);
    expect(shown()).toBe(before);
  });

  it('continueList is a pure function of the text and the caret', () => {
    expect(continueList('- a', 3)).toEqual({ from: 3, to: 3, text: '\n- ' });
    expect(continueList('x\n3. ', 5)).toEqual({ from: 2, to: 5, text: '' });
    expect(continueList('plain', 5)).toBeNull();
  });
});

describe('the plain subset of the command table', () => {
  it.each<[string, string, KeyboardEventInit, string]>([
    ['change case: lower to upper', 'say {hello world} now', { key: 'F3', code: 'F3', shiftKey: true }, 'say {HELLO WORLD} now'],
    ['change case: upper to title', '{HELLO WORLD}', { key: 'F3', code: 'F3', shiftKey: true }, '{Hello World}'],
    ['change case: mixed to lower', '{Hello World}', { key: 'F3', code: 'F3', shiftKey: true }, '{hello world}'],
    ['move line up', 'a\nb|b\nc', { key: 'ArrowUp', code: 'ArrowUp', altKey: true, shiftKey: true }, 'b|b\na\nc'],
    ['move line down', 'a\nb|b\nc', { key: 'ArrowDown', code: 'ArrowDown', altKey: true, shiftKey: true }, 'a\nc\nb|b'],
    ['move two lines down', '{a\nb}\nc', { key: 'ArrowDown', code: 'ArrowDown', altKey: true, shiftKey: true }, 'c\n{a\nb}'],
    ['non-breaking space', '10|kg', { key: ' ', code: 'Space', ctrlKey: true, shiftKey: true }, '10\u00a0|kg'],
    ['date and time', 'on |', { key: 'D', code: 'KeyD', altKey: true, shiftKey: true }, 'on 6 December 2026|'],
  ])('%s', (_name, before, init, after) => {
    const { key, shown } = mount(before, { dateTimeText: () => '6 December 2026' });
    expect(key(init).defaultPrevented).toBe(true);
    expect(shown()).toBe(after);
  });

  it.each<[string, string, KeyboardEventInit]>([
    ['bold', '{a}', { key: 'b', code: 'KeyB', ctrlKey: true }],
    ['underline (view source stays the browser\'s)', '{a}', { key: 'u', code: 'KeyU', ctrlKey: true }],
    ['a list key', 'a|', { key: '*', code: 'Digit8', ctrlKey: true, shiftKey: true }],
    ['Tab', 'a|', { key: 'Tab', code: 'Tab' }],
    ['undo', 'a|', { key: 'z', code: 'KeyZ', ctrlKey: true }],
    ['change case without a selection', 'a|', { key: 'F3', code: 'F3', shiftKey: true }],
    ['move up on the first line', 'a|\nb', { key: 'ArrowUp', code: 'ArrowUp', altKey: true, shiftKey: true }],
    ['move down on the last line', 'a\nb|', { key: 'ArrowDown', code: 'ArrowDown', altKey: true, shiftKey: true }],
    ['find and replace without a bar', 'a|', { key: 'h', code: 'KeyH', ctrlKey: true }],
    ['a link without a host', '{a}', { key: 'k', code: 'KeyK', ctrlKey: true }],
    ['AltGr+Q on a German keyboard', 'a|', { key: '@', code: 'KeyQ', ctrlKey: true, altKey: true }],
  ])('left to the browser: %s', (_name, before, init) => {
    const { key, shown } = mount(before);
    expect(key(init).defaultPrevented).toBe(false);
    expect(shown()).toBe(before);
  });

  it('the composer\'s keys and its link dialog go to the host', () => {
    const calls: string[] = [];
    const host = { busy: () => false, send: () => calls.push('send'), saveDraft: () => calls.push('save'), focusPane: () => calls.push('pane'), openShortcutsHelp: () => calls.push('help'), requestLink: (request: { selectedText: string }) => calls.push(`link:${request.selectedText}`) };
    const openFindReplace = vi.fn();
    const { key } = mount('see {the site}', { host: () => host, openFindReplace });
    expect(key({ key: 'k', code: 'KeyK', ctrlKey: true }).defaultPrevented).toBe(true);
    key({ key: 's', code: 'KeyS', ctrlKey: true });
    key({ key: 'F6', code: 'F6' });
    key({ key: 'h', code: 'KeyH', ctrlKey: true });
    expect(calls).toEqual(['link:the site', 'save', 'pane']);
    expect(openFindReplace).toHaveBeenCalledTimes(1);
  });

  it('nothing runs between compositionstart and compositionend', () => {
    const { area: made, key, shown } = mount('- {milk}');
    made.dispatchEvent(new Event('compositionstart'));
    expect(key({ key: 'F3', code: 'F3', shiftKey: true }).defaultPrevented).toBe(false);
    expect(shown()).toBe('- {milk}');
    made.dispatchEvent(new Event('compositionend'));
    expect(key({ key: 'F3', code: 'F3', shiftKey: true }).defaultPrevented).toBe(true);
  });
});

describe('tidy and typography on text', () => {
  const TIDY = { key: 't', code: 'KeyT', ctrlKey: true, altKey: true };
  it('tidies the user\'s own lines and leaves quoted lines and the signature alone', () => {
    const report = vi.fn();
    const body = 'Hello  there , Ana .  \n\n\n\nBye  now\n\n> their  text , kept\n> more\n\nMine  again\n-- \nAna ,  Sales';
    const { area: made, key } = mount(`|${body}`, { report });
    expect(key(TIDY).defaultPrevented).toBe(true);
    expect(made.value).toBe('Hello there, Ana.\n\nBye now\n\n> their  text , kept\n> more\n\nMine again\n-- \nAna ,  Sales');
    expect(report).toHaveBeenLastCalledWith('Extra spaces removed: 6, Empty paragraphs removed: 2');
  });

  it('with a selection, only the selection', () => {
    const { area: made, key } = mount('a  b\n{c  d}\ne  f');
    key(TIDY);
    expect(made.value).toBe('a  b\nc d\ne  f');
  });

  it('curly quotes while typing only when the user switched typography on', () => {
    const off = mount('|');
    for (const character of '"hi" ...') off.type(character);
    expect(off.area.value).toBe('"hi" ...');
    detach?.(); off.area.remove();
    const on = mount('|', { families: () => ({ ...AUTOFORMAT_DEFAULTS, typography: true }), lang: () => 'en' });
    for (const character of '"it\'s"... a -- b') on.type(character);
    expect(on.shown()).toBe('“it’s”… a – b|');
  });

  it('the feature switch makes the tidy key inert', () => {
    const { area: made, key } = mount('a  b|', { featureOn: (id) => id !== 'format.tidy' });
    expect(key(TIDY).defaultPrevented).toBe(false);
    expect(made.value).toBe('a  b');
  });
});
