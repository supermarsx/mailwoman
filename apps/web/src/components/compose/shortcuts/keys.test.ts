// Resolver cases (t127 §4.1, §6.1, §9.2). The layout cases are event shapes
// written from the layout charts; they prove the rule at unit level only. A
// real keyboard on each layout is the reviewer's check.
import { describe, expect, it } from 'vitest';
import { buildKeymap, handleShortcutKey } from './keymap.ts';
import { resolveKey, type Candidate, type ShortcutKeyEvent } from './keys.ts';
import type { CommandId, EditorCommands } from './types.ts';

type Shape = { key: string; code: string; ctrl?: boolean; alt?: boolean; shift?: boolean; meta?: boolean; altGraph?: boolean; composing?: boolean; keyCode?: number };

const event = (shape: Shape): ShortcutKeyEvent => ({
  key: shape.key,
  code: shape.code,
  ctrlKey: shape.ctrl === true,
  altKey: shape.alt === true,
  shiftKey: shape.shift === true,
  metaKey: shape.meta === true,
  isComposing: shape.composing === true,
  keyCode: shape.keyCode ?? 0,
  defaultPrevented: false,
  getModifierState: (name) => name === 'AltGraph' && shape.altGraph === true,
});

const win = buildKeymap({ apple: false, mode: 'html', scopes: ['body', 'composer'] });
const mac = buildKeymap({ apple: true, mode: 'html', scopes: ['body', 'composer'] });
const ids = (found: readonly Candidate[] | null): CommandId[] | null => (found === null ? null : found.map((entry) => entry.id));
const onWin = (shape: Shape): CommandId[] | null => ids(resolveKey(event(shape), win));
const onMac = (shape: Shape): CommandId[] | null => ids(resolveKey(event(shape), mac));
/** AltGr as Windows reports it: Ctrl+Alt, with or without the AltGraph modifier state. */
const altGr = (key: string, code: string, shift = false): Shape[] => [
  { key, code, ctrl: true, alt: true, shift },
  { key, code, ctrl: true, alt: true, shift, altGraph: true },
  // Linux and macOS-style report: AltGraph alone.
  { key, code, shift, altGraph: true },
];

describe('US layout', () => {
  it.each<[string, Shape, CommandId]>([
    ['Ctrl+B', { key: 'b', code: 'KeyB', ctrl: true }, 'format.bold'],
    ['Ctrl+B with Caps Lock', { key: 'B', code: 'KeyB', ctrl: true }, 'format.bold'],
    ['Ctrl+Shift+X', { key: 'X', code: 'KeyX', ctrl: true, shift: true }, 'format.strike'],
    ['Ctrl+E', { key: 'e', code: 'KeyE', ctrl: true }, 'format.code'],
    ['Ctrl+=', { key: '=', code: 'Equal', ctrl: true }, 'format.subscript'],
    ['Ctrl+Shift+=', { key: '+', code: 'Equal', ctrl: true, shift: true }, 'format.superscript'],
    ['Ctrl+\\', { key: '\\', code: 'Backslash', ctrl: true }, 'format.clear'],
    ['Ctrl+Space', { key: ' ', code: 'Space', ctrl: true }, 'format.clear'],
    ['Ctrl+Shift+>', { key: '>', code: 'Period', ctrl: true, shift: true }, 'format.size.grow'],
    ['Ctrl+Shift+<', { key: '<', code: 'Comma', ctrl: true, shift: true }, 'format.size.shrink'],
    ['Ctrl+]', { key: ']', code: 'BracketRight', ctrl: true }, 'format.size.growFine'],
    ['Ctrl+[', { key: '[', code: 'BracketLeft', ctrl: true }, 'format.size.shrinkFine'],
    ['Ctrl+Alt+H', { key: 'h', code: 'KeyH', ctrl: true, alt: true }, 'format.highlight'],
    ['Shift+F3', { key: 'F3', code: 'F3', shift: true }, 'format.case.cycle'],
    ['Ctrl+Alt+0', { key: '0', code: 'Digit0', ctrl: true, alt: true }, 'block.normal'],
    ['Ctrl+Shift+N', { key: 'N', code: 'KeyN', ctrl: true, shift: true }, 'block.normal'],
    ['Ctrl+Alt+3', { key: '3', code: 'Digit3', ctrl: true, alt: true }, 'block.heading3'],
    ['Ctrl+Shift+9', { key: '(', code: 'Digit9', ctrl: true, shift: true }, 'block.quote'],
    ['Ctrl+Alt+Q', { key: 'q', code: 'KeyQ', ctrl: true, alt: true }, 'block.quote'],
    ['Ctrl+Alt+C', { key: 'c', code: 'KeyC', ctrl: true, alt: true }, 'block.code'],
    ['Ctrl+Shift+8', { key: '*', code: 'Digit8', ctrl: true, shift: true }, 'list.bullet'],
    ['Ctrl+Shift+7', { key: '&', code: 'Digit7', ctrl: true, shift: true }, 'list.number'],
    ['Ctrl+M', { key: 'm', code: 'KeyM', ctrl: true }, 'block.indent'],
    ['Ctrl+Shift+M', { key: 'M', code: 'KeyM', ctrl: true, shift: true }, 'block.outdent'],
    ['Ctrl+Shift+L', { key: 'L', code: 'KeyL', ctrl: true, shift: true }, 'align.left'],
    ['Ctrl+Shift+J', { key: 'J', code: 'KeyJ', ctrl: true, shift: true }, 'align.justify'],
    ['Alt+Shift+Up', { key: 'ArrowUp', code: 'ArrowUp', alt: true, shift: true }, 'block.moveUp'],
    ['Ctrl+K', { key: 'k', code: 'KeyK', ctrl: true }, 'insert.link'],
    ['Ctrl+Shift+K', { key: 'K', code: 'KeyK', ctrl: true, shift: true }, 'link.remove'],
    ['Ctrl+Shift+V', { key: 'V', code: 'KeyV', ctrl: true, shift: true }, 'paste.plain'],
    ['Ctrl+Alt+V', { key: 'v', code: 'KeyV', ctrl: true, alt: true }, 'paste.merge'],
    ['Alt+Shift+D', { key: 'D', code: 'KeyD', alt: true, shift: true }, 'insert.dateTime'],
    ['Ctrl+Shift+Space', { key: ' ', code: 'Space', ctrl: true, shift: true }, 'insert.nbsp'],
    ['Ctrl+H', { key: 'h', code: 'KeyH', ctrl: true }, 'edit.findReplace'],
    ['Ctrl+Z', { key: 'z', code: 'KeyZ', ctrl: true }, 'edit.undo'],
    ['Ctrl+Y', { key: 'y', code: 'KeyY', ctrl: true }, 'edit.redo'],
    ['Ctrl+Shift+Z', { key: 'Z', code: 'KeyZ', ctrl: true, shift: true }, 'edit.redo'],
    ['Ctrl+Alt+T', { key: 't', code: 'KeyT', ctrl: true, alt: true }, 'tidy.selection'],
    ['Ctrl+Enter', { key: 'Enter', code: 'Enter', ctrl: true }, 'compose.send'],
    ['Ctrl+Enter on the number pad', { key: 'Enter', code: 'NumpadEnter', ctrl: true }, 'compose.send'],
    ['Ctrl+S', { key: 's', code: 'KeyS', ctrl: true }, 'compose.saveDraft'],
    ['F6', { key: 'F6', code: 'F6' }, 'compose.focusNext'],
    ['Shift+F6', { key: 'F6', code: 'F6', shift: true }, 'compose.focusPrevious'],
    ['Ctrl+/', { key: '/', code: 'Slash', ctrl: true }, 'compose.shortcutsHelp'],
  ])('%s', (_name, shape, id) => {
    expect(onWin(shape)).toEqual([id]);
  });

  it('gives Tab to the list item and the table cell bindings, in that order', () => {
    expect(resolveKey(event({ key: 'Tab', code: 'Tab' }), win)).toEqual([{ id: 'block.indent', when: 'listItem' }, { id: 'table.nextCell', when: 'table' }]);
    expect(resolveKey(event({ key: 'Tab', code: 'Tab', shift: true }), win)).toEqual([{ id: 'block.outdent', when: 'listItem' }, { id: 'table.previousCell', when: 'table' }]);
  });

  it('leaves typing, selection keys, browser keys and system keys alone', () => {
    const untouched: Shape[] = [
      { key: 'a', code: 'KeyA' },
      { key: 'A', code: 'KeyA', shift: true },
      { key: ' ', code: 'Space' },
      { key: '*', code: 'Digit8', shift: true },
      { key: 'Enter', code: 'Enter' },
      { key: 'Enter', code: 'Enter', shift: true },
      { key: 'Backspace', code: 'Backspace' },
      { key: 'Escape', code: 'Escape' },
      // Native selection chords (plan §3.2, dropped rows).
      { key: 'ArrowLeft', code: 'ArrowLeft', ctrl: true, shift: true },
      { key: 'ArrowUp', code: 'ArrowUp', ctrl: true, shift: true },
      { key: 'Home', code: 'Home', shift: true },
      { key: 'End', code: 'End', shift: true },
      { key: 'a', code: 'KeyA', ctrl: true },
      { key: 'c', code: 'KeyC', ctrl: true },
      { key: 'v', code: 'KeyV', ctrl: true },
      { key: 'x', code: 'KeyX', ctrl: true },
      // Browser keys.
      { key: 'f', code: 'KeyF', ctrl: true },
      { key: 't', code: 'KeyT', ctrl: true },
      { key: 'w', code: 'KeyW', ctrl: true },
      { key: 'n', code: 'KeyN', ctrl: true },
      { key: 'l', code: 'KeyL', ctrl: true },
      { key: 'T', code: 'KeyT', ctrl: true, shift: true },
      { key: 'W', code: 'KeyW', ctrl: true, shift: true },
      { key: 'Tab', code: 'Tab', ctrl: true },
      { key: '1', code: 'Digit1', ctrl: true },
      { key: '9', code: 'Digit9', ctrl: true },
      { key: '-', code: 'Minus', ctrl: true },
      { key: 'ArrowLeft', code: 'ArrowLeft', alt: true },
      { key: 'F4', code: 'F4', alt: true },
      { key: 'F5', code: 'F5' },
      { key: 'F11', code: 'F11' },
      { key: 'F12', code: 'F12' },
      { key: 'F3', code: 'F3' },
      // Screen-reader and window-manager chords.
      { key: 'ArrowUp', code: 'ArrowUp', ctrl: true, alt: true },
      { key: 'Insert', code: 'Insert' },
      // The Windows key: Win+. is the emoji panel.
      { key: '.', code: 'Period', meta: true },
      { key: 'b', code: 'KeyB', meta: true },
      { key: 'b', code: 'KeyB', meta: true, ctrl: true },
    ];
    for (const shape of untouched) expect(onWin(shape), JSON.stringify(shape)).toBeNull();
  });

  it('does not treat the font-size keys as indent, and Ctrl+Shift+. without Shift as nothing', () => {
    expect(onWin({ key: '.', code: 'Period', ctrl: true })).toBeNull();
    expect(onWin({ key: ',', code: 'Comma', ctrl: true })).toBeNull();
  });
});

describe('input methods', () => {
  const bold: Shape = { key: 'b', code: 'KeyB', ctrl: true };
  it('never matches while a composition is active', () => {
    expect(onWin({ ...bold, composing: true })).toBeNull();
    expect(onWin({ ...bold, keyCode: 229 })).toBeNull();
    expect(onWin({ key: 'Process', code: 'KeyB', ctrl: true })).toBeNull();
    expect(ids(resolveKey(event(bold), win, true))).toBeNull();
    // Candidate keys of a Japanese or Chinese input method.
    for (const key of ['Enter', 'Tab', ' ', '1', 'F6']) expect(onWin({ key, code: key === ' ' ? 'Space' : key, keyCode: 229 }), key).toBeNull();
    expect(onWin({ key: 'Tab', code: 'Tab', composing: true })).toBeNull();
    expect(onWin({ key: 'Enter', code: 'Enter', ctrl: true, composing: true })).toBeNull();
  });
  it('never matches a dead key or a key somebody else handled', () => {
    expect(onWin({ key: 'Dead', code: 'Quote', ctrl: true, alt: true })).toBeNull();
    expect(onWin({ key: 'Dead', code: 'Digit6', ctrl: true, alt: true })).toBeNull();
    expect(onWin({ key: 'Unidentified', code: 'KeyB', ctrl: true })).toBeNull();
    expect(resolveKey({ ...event(bold), defaultPrevented: true }, win)).toBeNull();
  });
});

describe('AltGr types its character', () => {
  it.each<[string, [string, string, boolean?][]]>([
    ['German', [['@', 'KeyQ'], ['€', 'KeyE'], ['²', 'Digit2'], ['³', 'Digit3'], ['{', 'Digit7'], ['[', 'Digit8'], [']', 'Digit9'], ['}', 'Digit0'], ['\\', 'Minus'], ['~', 'BracketRight'], ['|', 'IntlBackslash'], ['µ', 'KeyM']]],
    ['French AZERTY', [['~', 'Digit2'], ['#', 'Digit3'], ['{', 'Digit4'], ['[', 'Digit5'], ['|', 'Digit6'], ['`', 'Digit7'], ['\\', 'Digit8'], ['^', 'Digit9'], ['@', 'Digit0'], [']', 'Minus'], ['}', 'Equal'], ['€', 'KeyE']]],
    ['Portuguese', [['@', 'Digit2'], ['£', 'Digit3'], ['§', 'Digit4'], ['€', 'Digit5'], ['{', 'Digit7'], ['[', 'Digit8'], [']', 'Digit9'], ['}', 'Digit0'], ['€', 'KeyE']]],
    ['US-International', [['¡', 'Digit1'], ['²', 'Digit2'], ['³', 'Digit3'], ['¤', 'Digit4'], ['€', 'Digit5'], ['¼', 'Digit6'], ['ä', 'KeyQ'], ['©', 'KeyC'], ['þ', 'KeyT'], ['é', 'KeyE'], ['¿', 'Slash'], ['¢', 'KeyC', true]]],
    ['Polish', [['ć', 'KeyC'], ['ą', 'KeyA'], ['ę', 'KeyE'], ['ł', 'KeyL'], ['ż', 'KeyZ'], ['Ć', 'KeyC', true]]],
  ])('%s', (_layout, characters) => {
    for (const [key, code, shift] of characters) {
      for (const shape of altGr(key, code, shift === true)) expect(onWin(shape), `${key} on ${code}`).toBeNull();
    }
  });

  it('is not prevented and does not reach the editor', () => {
    let calls = 0;
    const editor: EditorCommands = { mode: 'html', composing: () => false, inContext: () => { calls += 1; return true; }, can: () => { calls += 1; return true; }, run: () => { calls += 1; return true; } };
    // Portuguese AltGr+2 types @; German AltGr+Q types @.
    for (const init of [{ key: '@', code: 'Digit2' }, { key: '@', code: 'KeyQ' }]) {
      const typed = new KeyboardEvent('keydown', { ...init, ctrlKey: true, altKey: true, cancelable: true });
      expect(handleShortcutKey(typed, win, editor, undefined)).toBe(false);
      expect(typed.defaultPrevented).toBe(false);
    }
    expect(calls).toBe(0);
  });
});

describe('letter bindings follow the printed letter, digit bindings the physical key', () => {
  it('German QWERTZ', () => {
    expect(onWin({ key: 'z', code: 'KeyY', ctrl: true })).toEqual(['edit.undo']);
    expect(onWin({ key: 'y', code: 'KeyZ', ctrl: true })).toEqual(['edit.redo']);
    expect(onWin({ key: '(', code: 'Digit8', ctrl: true, shift: true })).toEqual(['list.bullet']);
    // Shift+7 is `/` on QWERTZ: the physical digit wins over the help key.
    expect(onWin({ key: '/', code: 'Digit7', ctrl: true, shift: true })).toEqual(['list.number']);
    expect(onWin({ key: ')', code: 'Digit9', ctrl: true, shift: true })).toEqual(['block.quote']);
    // No AltGr character on C: the chord runs.
    expect(onWin({ key: 'c', code: 'KeyC', ctrl: true, alt: true })).toEqual(['block.code']);
    // The key at the US `/` position prints `-`: Ctrl+- stays the browser's zoom.
    expect(onWin({ key: '-', code: 'Slash', ctrl: true })).toBeNull();
    // `<` is its own key: Ctrl+Shift+< is `>`.
    expect(onWin({ key: '>', code: 'IntlBackslash', ctrl: true, shift: true })).toEqual(['format.size.grow']);
    // `[` and `]` exist only through AltGr: typed, never font size.
    for (const shape of altGr(']', 'Digit9')) expect(onWin(shape)).toBeNull();
  });
  it('French AZERTY', () => {
    expect(onWin({ key: 'z', code: 'KeyW', ctrl: true })).toEqual(['edit.undo']);
    expect(onWin({ key: 'q', code: 'KeyA', ctrl: true, alt: true })).toEqual(['block.quote']);
    expect(onWin({ key: 'm', code: 'Semicolon', ctrl: true })).toEqual(['block.indent']);
    expect(onWin({ key: 'M', code: 'Semicolon', ctrl: true, shift: true })).toEqual(['block.outdent']);
    // Digits are shifted on AZERTY: the physical key still answers.
    expect(onWin({ key: '8', code: 'Digit8', ctrl: true, shift: true })).toEqual(['list.bullet']);
    expect(onWin({ key: '7', code: 'Digit7', ctrl: true, shift: true })).toEqual(['list.number']);
    // `/` is Shift+`:`.
    expect(onWin({ key: '/', code: 'Period', ctrl: true, shift: true })).toEqual(['compose.shortcutsHelp']);
    // Ctrl+Alt+1 arrives with the key's own character: the character wins, the heading does not run.
    expect(onWin({ key: '&', code: 'Digit1', ctrl: true, alt: true })).toBeNull();
    // A on AZERTY sits on the Q key: Ctrl+A is select all, not a binding.
    expect(onWin({ key: 'a', code: 'KeyQ', ctrl: true })).toBeNull();
  });
  it('Dvorak', () => {
    // V is on the US `.` key, W on the US `,` key.
    expect(onWin({ key: 'V', code: 'Period', ctrl: true, shift: true })).toEqual(['paste.plain']);
    expect(onWin({ key: 'W', code: 'Comma', ctrl: true, shift: true })).toBeNull();
    expect(onWin({ key: 'b', code: 'KeyN', ctrl: true })).toEqual(['format.bold']);
  });
  it('Portuguese', () => {
    expect(onWin({ key: 'b', code: 'KeyB', ctrl: true })).toEqual(['format.bold']);
    expect(onWin({ key: '(', code: 'Digit8', ctrl: true, shift: true })).toEqual(['list.bullet']);
    expect(onWin({ key: '/', code: 'Digit7', ctrl: true, shift: true })).toEqual(['list.number']);
  });
  it('US-International', () => {
    expect(onWin({ key: 'q', code: 'KeyQ', ctrl: true, alt: true, altGraph: true })).toBeNull();
    expect(onWin({ key: 'b', code: 'KeyB', ctrl: true })).toEqual(['format.bold']);
    expect(onWin({ key: '*', code: 'Digit8', ctrl: true, shift: true })).toEqual(['list.bullet']);
  });
  it('Russian: a Cyrillic key acts as the Latin letter printed on it', () => {
    expect(onWin({ key: 'и', code: 'KeyB', ctrl: true })).toEqual(['format.bold']);
    expect(onWin({ key: 'Ч', code: 'KeyX', ctrl: true, shift: true })).toEqual(['format.strike']);
    expect(onWin({ key: 'я', code: 'KeyZ', ctrl: true })).toEqual(['edit.undo']);
    expect(onWin({ key: 'Ю', code: 'Period', ctrl: true, shift: true })).toEqual(['format.size.grow']);
    expect(onWin({ key: '"', code: 'Digit2', ctrl: true, shift: true })).toBeNull();
    expect(onWin({ key: '*', code: 'Digit8', ctrl: true, shift: true })).toEqual(['list.bullet']);
  });
});

describe('Apple platforms', () => {
  it.each<[string, Shape, CommandId]>([
    ['⌘B', { key: 'b', code: 'KeyB', meta: true }, 'format.bold'],
    ['⇧⌘X', { key: 'x', code: 'KeyX', meta: true, shift: true }, 'format.strike'],
    ['⌘\\', { key: '\\', code: 'Backslash', meta: true }, 'format.clear'],
    ['⌃⌘H', { key: 'h', code: 'KeyH', meta: true, ctrl: true }, 'format.highlight'],
    ['⌥⌘C arrives as ç', { key: 'ç', code: 'KeyC', meta: true, alt: true }, 'block.code'],
    ['⌥⌘Q arrives as œ', { key: 'œ', code: 'KeyQ', meta: true, alt: true }, 'block.quote'],
    ['⌥⌘1 arrives as ¡', { key: '¡', code: 'Digit1', meta: true, alt: true }, 'block.heading1'],
    ['⌥⌘0', { key: 'º', code: 'Digit0', meta: true, alt: true }, 'block.normal'],
    ['⇧⌘8', { key: '*', code: 'Digit8', meta: true, shift: true }, 'list.bullet'],
    ['⌥⇧⌘V arrives as ◊', { key: '◊', code: 'KeyV', meta: true, alt: true, shift: true }, 'paste.merge'],
    ['⌃⇧↑', { key: 'ArrowUp', code: 'ArrowUp', ctrl: true, shift: true }, 'block.moveUp'],
    ['⌃⇧↓', { key: 'ArrowDown', code: 'ArrowDown', ctrl: true, shift: true }, 'block.moveDown'],
    ['⇧⌘H', { key: 'h', code: 'KeyH', meta: true, shift: true }, 'edit.findReplace'],
    ['⌘Z', { key: 'z', code: 'KeyZ', meta: true }, 'edit.undo'],
    ['⇧⌘Z', { key: 'z', code: 'KeyZ', meta: true, shift: true }, 'edit.redo'],
    ['⌘Enter', { key: 'Enter', code: 'Enter', meta: true }, 'compose.send'],
    ['⌘S', { key: 's', code: 'KeyS', meta: true }, 'compose.saveDraft'],
    ['⌘/', { key: '/', code: 'Slash', meta: true }, 'compose.shortcutsHelp'],
  ])('%s', (_name, shape, id) => {
    expect(onMac(shape)).toEqual([id]);
  });

  it('leaves Control chords, system keys and the Windows-only bindings alone', () => {
    const untouched: Shape[] = [
      // Control keeps its text meaning: forward, delete, kill, yank, open line.
      { key: 'b', code: 'KeyB', ctrl: true },
      { key: 'd', code: 'KeyD', ctrl: true },
      { key: 'k', code: 'KeyK', ctrl: true },
      { key: 'y', code: 'KeyY', ctrl: true },
      { key: 'z', code: 'KeyZ', ctrl: true },
      { key: 'i', code: 'KeyI', ctrl: true },
      { key: 'u', code: 'KeyU', ctrl: true },
      { key: ' ', code: 'Space', ctrl: true },
      // System keys.
      { key: ' ', code: 'Space', meta: true },
      { key: ' ', code: 'Space', meta: true, ctrl: true },
      { key: 'q', code: 'KeyQ', meta: true },
      { key: 'w', code: 'KeyW', meta: true },
      { key: 'h', code: 'KeyH', meta: true },
      { key: 'm', code: 'KeyM', meta: true },
      { key: 'M', code: 'KeyM', meta: true, shift: true },
      { key: '˙', code: 'KeyH', meta: true, alt: true },
      { key: 'y', code: 'KeyY', meta: true },
      // No Apple key: date, tidy, non-breaking space.
      { key: 'Î', code: 'KeyD', alt: true, shift: true },
      { key: '†', code: 'KeyT', meta: true, alt: true },
      { key: ' ', code: 'Space', meta: true, shift: true },
      // Option+arrows are paragraph navigation; VoiceOver owns Control+Option.
      { key: 'ArrowUp', code: 'ArrowUp', alt: true },
      { key: 'ArrowUp', code: 'ArrowUp', alt: true, shift: true },
      { key: 'ArrowUp', code: 'ArrowUp', ctrl: true, alt: true },
      { key: 'h', code: 'KeyH', ctrl: true, alt: true },
      // Option alone types a character.
      { key: 'ç', code: 'KeyC', alt: true },
      { key: '@', code: 'KeyL', alt: true },
    ];
    for (const shape of untouched) expect(onMac(shape), JSON.stringify(shape)).toBeNull();
  });
});

describe('cost per key (plan §6.4)', () => {
  class CountingMap<K, V> extends Map<K, V> {
    lookups = 0;
    override get(key: K): V | undefined {
      this.lookups += 1;
      return super.get(key);
    }
    override has(key: K): boolean {
      this.lookups += 1;
      return super.has(key);
    }
  }
  const counted = (apple: boolean) => {
    const base = buildKeymap({ apple, mode: 'html', scopes: ['body', 'composer'] });
    const bindings = new CountingMap(base.bindings);
    return { keymap: { ...base, bindings }, bindings };
  };

  it('looks a key up at most twice, and typing not at all', () => {
    const printable = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .,;:!?*_`~"\'-()[]{}#>'];
    for (const apple of [false, true]) {
      const { keymap, bindings } = counted(apple);
      let worst = 0;
      for (let call = 0; call < 100_000; call += 1) {
        const key = printable[call % printable.length]!;
        const before = bindings.lookups;
        resolveKey({ key, code: 'KeyA', ctrlKey: false, metaKey: false, altKey: false, shiftKey: call % 2 === 0 }, keymap);
        worst = Math.max(worst, bindings.lookups - before);
      }
      expect(worst).toBe(0);
      // With a modifier down: one lookup by physical key, one by character.
      for (let call = 0; call < 100_000; call += 1) {
        const key = printable[call % printable.length]!;
        const before = bindings.lookups;
        resolveKey({ key, code: 'KeyA', ctrlKey: !apple, metaKey: apple, altKey: call % 3 === 0, shiftKey: call % 2 === 0 }, keymap);
        worst = Math.max(worst, bindings.lookups - before);
      }
      expect(worst).toBeLessThanOrEqual(2);
    }
  });

  it('asks the editor nothing about a key the table does not list', () => {
    let calls = 0;
    const editor: EditorCommands = {
      mode: 'html',
      composing: () => false,
      inContext: () => { calls += 1; return true; },
      can: () => { calls += 1; return true; },
      run: () => { calls += 1; return true; },
    };
    const { keymap } = counted(false);
    const unbound: KeyboardEventInit[] = [
      { key: 'a', code: 'KeyA' },
      { key: 'A', code: 'KeyA', shiftKey: true },
      { key: 'a', code: 'KeyA', ctrlKey: true },
      { key: 'f', code: 'KeyF', ctrlKey: true },
      { key: 'ArrowDown', code: 'ArrowDown' },
      { key: 'Enter', code: 'Enter' },
      { key: 'F5', code: 'F5' },
    ];
    for (let round = 0; round < 1000; round += 1) {
      for (const init of unbound) {
        const typed = new KeyboardEvent('keydown', { ...init, cancelable: true });
        expect(handleShortcutKey(typed, keymap, editor, undefined)).toBe(false);
        expect(typed.defaultPrevented).toBe(false);
      }
    }
    expect(calls).toBe(0);
  });
});
