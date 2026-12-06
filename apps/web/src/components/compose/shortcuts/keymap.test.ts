import { describe, expect, it, vi } from 'vitest';
import { COMPOSE_COMMANDS, code, key } from './commands.ts';
import { buildKeymap, findConflicts, handleShortcutKey } from './keymap.ts';
import { chordIdOf } from './keys.ts';
import { COMMAND_IDS, type CommandId, type ComposeCommand, type ComposeShortcutHost, type EditorCommands } from './types.ts';
import { usCharacter } from './usLayout.ts';

const down = (init: KeyboardEventInit): KeyboardEvent => new KeyboardEvent('keydown', { ...init, cancelable: true });

function editorStub(over: Partial<EditorCommands> = {}): EditorCommands & { ran: CommandId[] } {
  const ran: CommandId[] = [];
  return { mode: 'html', composing: () => false, inContext: () => false, can: () => true, run: (id) => { ran.push(id); return true; }, ran, ...over };
}
function hostStub(over: Partial<ComposeShortcutHost> = {}): ComposeShortcutHost & { calls: string[] } {
  const calls: string[] = [];
  return { busy: () => false, send: () => calls.push('send'), saveDraft: () => calls.push('save'), focusPane: (direction) => calls.push(`focus${direction}`), openShortcutsHelp: () => calls.push('help'), calls, ...over };
}

describe('the registry', () => {
  it('has one row per command id', () => {
    expect(COMPOSE_COMMANDS.map((command) => command.id).sort()).toEqual([...COMMAND_IDS].sort());
  });

  it('has no two commands on one chord in one place, on either platform', () => {
    expect(findConflicts()).toEqual([]);
  });

  it('negative control: a duplicated chord is reported and neither command keeps it', () => {
    const table: ComposeCommand[] = COMPOSE_COMMANDS.map((command) => (command.id === 'format.code' ? { ...command, win: [key('Mod', 'b')], mac: [key('Mod', 'b')] } : command));
    const found = findConflicts(table);
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((conflict) => conflict.chord === 'k:M:b' && [...conflict.commands].sort().join() === 'format.bold,format.code')).toBe(true);
    // Both platforms, both rich body modes.
    expect(new Set(found.map((conflict) => `${conflict.apple}:${conflict.mode}`))).toEqual(new Set(['false:html', 'false:rich', 'true:html', 'true:rich']));
    const keymap = buildKeymap({ apple: false, mode: 'html', scopes: ['body', 'composer'], table });
    expect(keymap.bindings.has('k:M:b')).toBe(false);
    const editor = editorStub();
    const event = down({ key: 'b', code: 'KeyB', ctrlKey: true });
    expect(handleShortcutKey(event, keymap, editor, undefined)).toBe(false);
    expect(event.defaultPrevented).toBe(false);
    expect(editor.ran).toEqual([]);
  });

  it('negative control: a body command on a composer chord is a conflict in the body listener', () => {
    const table: ComposeCommand[] = COMPOSE_COMMANDS.map((command) => (command.id === 'format.code' ? { ...command, win: [key('Mod', 's')] } : command));
    const found = findConflicts(table);
    expect(found.map((conflict) => conflict.chord)).toContain('k:M:s');
    expect(found.every((conflict) => conflict.scopes.includes('body'))).toBe(true);
  });

  it('negative control: one chord in two caret contexts is allowed, the same context twice is not', () => {
    expect(buildKeymap({ apple: false, mode: 'rich', scopes: ['body'] }).bindings.get('k::Tab')).toHaveLength(2);
    const table: ComposeCommand[] = COMPOSE_COMMANDS.map((command) => (command.id === 'table.nextCell' ? { ...command, win: [key('', 'Tab', { when: 'listItem' })] } : command));
    expect(findConflicts(table).map((conflict) => conflict.chord)).toContain('k::Tab');
  });

  it('has no digit-row binding that a character binding of another command would also claim on the US layout', () => {
    for (const apple of [false, true]) {
      const keymap = buildKeymap({ apple, mode: 'html', scopes: ['body', 'composer'] });
      for (const command of COMPOSE_COMMANDS) {
        for (const spec of apple ? command.mac : command.win) {
          if (spec.by !== 'code') continue;
          const character = usCharacter(spec.key, spec.mods.includes('Shift'))!.toLowerCase();
          const twin = keymap.bindings.get(chordIdOf({ mods: spec.mods, by: 'key', key: character }));
          expect(twin?.every((entry) => entry.id === command.id) ?? true, `${command.id} ${spec.key}`).toBe(true);
        }
      }
    }
  });

  it('binds nothing on keys the browser or the system reserves', () => {
    const reserved: [boolean, string][] = [
      [false, 'k:M:t'], [false, 'k:M:w'], [false, 'k:M:n'], [false, 'k:M:l'], [false, 'k:M:f'], [false, 'k:SM:t'], [false, 'k:SM:w'], [false, 'k:M:Tab'], [false, 'k::F5'], [false, 'k::F11'], [false, 'k::F12'],
      [false, 'k:A:ArrowLeft'], [false, 'k:A:ArrowRight'], [false, 'k:A:F4'], [false, 'k:AM:ArrowUp'], [false, 'k:AM:ArrowDown'],
      [true, 'k:M:q'], [true, 'k:M:w'], [true, 'k:M:h'], [true, 'k:M:m'], [true, 'k:M: '], [true, 'k:CM: '], [true, 'k:AM:h'], [true, 'k:M:t'], [true, 'k:M:n'],
      ...Array.from({ length: 9 }, (_, index): [boolean, string] => [false, `c:M:Digit${index + 1}`]),
    ];
    for (const [apple, chord] of reserved) {
      const keymap = buildKeymap({ apple, mode: 'html', scopes: ['body', 'composer'] });
      expect(keymap.bindings.has(chord), `${apple ? 'Apple' : 'Windows'} ${chord}`).toBe(false);
    }
    // Ctrl+Shift+N is listed (Firefox and the desktop shell deliver it) but only as the second binding of Normal text.
    expect(COMPOSE_COMMANDS.find((command) => command.id === 'block.normal')!.win[0]).toEqual(code('Mod+Alt', 'Digit0'));
  });
});

describe('what a listener answers to', () => {
  it('a switched-off feature makes its key inert and leaves the event alone', () => {
    const keymap = buildKeymap({ apple: false, mode: 'html', scopes: ['body', 'composer'], featureOn: (id) => id !== 'format.lists' && id !== 'options.sendShortcut' });
    const editor = editorStub();
    const host = hostStub();
    for (const init of [{ key: '*', code: 'Digit8', ctrlKey: true, shiftKey: true }, { key: 'Enter', code: 'Enter', ctrlKey: true }]) {
      const event = down(init);
      expect(handleShortcutKey(event, keymap, editor, host)).toBe(false);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(editor.ran).toEqual([]);
    expect(host.calls).toEqual([]);
  });

  it('formatting commands do not exist in plain text; composer commands and the plain set do', () => {
    const plain = buildKeymap({ apple: false, mode: 'plain', scopes: ['body', 'composer'] });
    const editor = editorStub({ mode: 'plain' });
    const bold = down({ key: 'b', code: 'KeyB', ctrlKey: true });
    expect(handleShortcutKey(bold, plain, editor, hostStub())).toBe(false);
    expect(bold.defaultPrevented).toBe(false);
    const underline = down({ key: 'u', code: 'KeyU', ctrlKey: true });
    expect(handleShortcutKey(underline, plain, editor, hostStub())).toBe(false);
    expect(underline.defaultPrevented).toBe(false);
    expect([...plain.bindings.values()].flat().map((entry) => entry.id).sort()).toEqual([
      'block.moveDown', 'block.moveUp', 'compose.focusNext', 'compose.focusPrevious', 'compose.saveDraft', 'compose.send', 'compose.shortcutsHelp', 'compose.shortcutsHelp',
      'edit.findReplace', 'format.case.cycle', 'insert.dateTime', 'insert.link', 'insert.nbsp', 'tidy.selection',
    ]);
  });

  it('outside a body (recipients, subject, HTML source) only composer commands exist', () => {
    const root = buildKeymap({ apple: false, mode: null, scopes: ['composer'] });
    expect([...new Set([...root.bindings.values()].flat().map((entry) => entry.id))].sort()).toEqual(['compose.focusNext', 'compose.focusPrevious', 'compose.saveDraft', 'compose.send', 'compose.shortcutsHelp']);
    const host = hostStub();
    for (const init of [{ key: 's', code: 'KeyS', ctrlKey: true }, { key: 'F6', code: 'F6' }, { key: 'F6', code: 'F6', shiftKey: true }, { key: '/', code: 'Slash', ctrlKey: true }, { key: 'Enter', code: 'Enter', ctrlKey: true }]) {
      const event = down(init);
      expect(handleShortcutKey(event, root, undefined, host)).toBe(true);
      expect(event.defaultPrevented).toBe(true);
    }
    expect(host.calls).toEqual(['save', 'focus1', 'focus-1', 'help', 'send']);
  });

  it('the find bar has its own two commands, and Shift+F3 there is not change case', () => {
    const bar = buildKeymap({ apple: false, mode: 'html', scopes: ['findBar'] });
    expect([...bar.bindings.entries()].map(([chord, list]) => `${chord}=${list.map((entry) => entry.id).join()}`).sort()).toEqual(['k::Enter=edit.findNext', 'k::F3=edit.findNext', 'k:S:Enter=edit.findPrevious', 'k:S:F3=edit.findPrevious']);
  });

  it('send is ignored while the composer is busy, and without a host composer keys are left alone', () => {
    const keymap = buildKeymap({ apple: false, mode: 'rich', scopes: ['body', 'composer'] });
    const busy = hostStub({ busy: () => true });
    const send = down({ key: 'Enter', code: 'Enter', ctrlKey: true });
    expect(handleShortcutKey(send, keymap, editorStub(), busy)).toBe(false);
    expect(send.defaultPrevented).toBe(false);
    expect(busy.calls).toEqual([]);
    const save = down({ key: 's', code: 'KeyS', ctrlKey: true });
    expect(handleShortcutKey(save, keymap, editorStub(), undefined)).toBe(false);
    expect(save.defaultPrevented).toBe(false);
  });

  it('Tab runs the command of the caret context and is otherwise left to move focus', () => {
    const keymap = buildKeymap({ apple: false, mode: 'html', scopes: ['body', 'composer'] });
    const inList = editorStub({ inContext: (context) => context === 'listItem' });
    const inTable = editorStub({ inContext: (context) => context === 'table' });
    const elsewhere = editorStub();
    const tab = () => down({ key: 'Tab', code: 'Tab' });
    expect(handleShortcutKey(tab(), keymap, inList, undefined)).toBe(true);
    expect(inList.ran).toEqual(['block.indent']);
    expect(handleShortcutKey(down({ key: 'Tab', code: 'Tab', shiftKey: true }), keymap, inTable, undefined)).toBe(true);
    expect(inTable.ran).toEqual(['table.previousCell']);
    const free = tab();
    expect(handleShortcutKey(free, keymap, elsewhere, undefined)).toBe(false);
    expect(free.defaultPrevented).toBe(false);
    expect(elsewhere.ran).toEqual([]);
    // Ctrl+M indents anywhere.
    expect(handleShortcutKey(down({ key: 'm', code: 'KeyM', ctrlKey: true }), keymap, elsewhere, undefined)).toBe(true);
    expect(elsewhere.ran).toEqual(['block.indent']);
  });

  it('a command that cannot run, or that did nothing, does not take the key', () => {
    const keymap = buildKeymap({ apple: false, mode: 'html', scopes: ['body', 'composer'] });
    const run = vi.fn(() => true);
    const refused = down({ key: 'K', code: 'KeyK', ctrlKey: true, shiftKey: true });
    expect(handleShortcutKey(refused, keymap, editorStub({ can: () => false, run }), undefined)).toBe(false);
    expect(run).not.toHaveBeenCalled();
    expect(refused.defaultPrevented).toBe(false);
    const idle = down({ key: 'K', code: 'KeyK', ctrlKey: true, shiftKey: true });
    expect(handleShortcutKey(idle, keymap, editorStub({ run: () => false }), undefined)).toBe(false);
    expect(idle.defaultPrevented).toBe(false);
  });

  it('paste as plain text runs and leaves the keydown to the browser', () => {
    const keymap = buildKeymap({ apple: false, mode: 'html', scopes: ['body', 'composer'] });
    const editor = editorStub();
    const event = down({ key: 'V', code: 'KeyV', ctrlKey: true, shiftKey: true });
    expect(handleShortcutKey(event, keymap, editor, undefined)).toBe(true);
    expect(editor.ran).toEqual(['paste.plain']);
    expect(event.defaultPrevented).toBe(false);
  });

  it('does not act while the editor says a composition is active', () => {
    const keymap = buildKeymap({ apple: false, mode: 'html', scopes: ['body', 'composer'] });
    const editor = editorStub({ composing: () => true });
    const event = down({ key: 'b', code: 'KeyB', ctrlKey: true });
    expect(handleShortcutKey(event, keymap, editor, hostStub())).toBe(false);
    expect(event.defaultPrevented).toBe(false);
    expect(editor.ran).toEqual([]);
  });

  it('overrides disable a command or move it; a moved command that collides is inactive with its rival', () => {
    const base = { apple: false, mode: 'html' as const, scopes: ['body', 'composer'] as const };
    const off = buildKeymap({ ...base, overrides: { 'format.code': 'disabled' } });
    expect(off.bindings.has('k:M:e')).toBe(false);
    const moved = buildKeymap({ ...base, overrides: { 'format.code': [key('Mod+Alt', 'e')] } });
    expect(moved.bindings.has('k:M:e')).toBe(false);
    expect(moved.bindings.get('k:AM:e')).toEqual([{ id: 'format.code' }]);
    const clash = buildKeymap({ ...base, overrides: { 'format.code': [key('Mod', 'i')] } });
    expect(clash.bindings.has('k:M:i')).toBe(false);
    expect(clash.conflicts).toEqual([{ chord: 'k:M:i', commands: ['format.italic', 'format.code'] }]);
  });
});
