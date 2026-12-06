import { describe, expect, it } from 'vitest';
import { historyShortcut } from '../ComposerHistory.tsx';
import { COMPOSE_COMMANDS } from './commands.ts';
import { ariaKeyshortcuts, composeShortcut, displayBindings, helpRows, isApplePlatform, shortcutProps } from './display.ts';
import { HELP_FIXTURE } from './registry.fixture.ts';
import { SHORTCUT_FAMILIES } from './types.ts';

describe('the help list equals the hand-written fixture', () => {
  for (const apple of [false, true]) {
    it(apple ? 'Apple platforms' : 'Windows and Linux', () => {
      const actual = helpRows(apple).map((group) => [group.family, group.rows.map((row) => [row.id, row.bindings])]);
      const expected = SHORTCUT_FAMILIES.map((family) => [family, HELP_FIXTURE[family].map(([id, , win, mac]) => [id, [...(apple ? mac : win)]])]);
      expect(actual).toEqual(expected);
    });
  }

  it('every command outside the help list is a menu entry without a key', () => {
    const listed = new Set(Object.values(HELP_FIXTURE).flat().map(([id]) => id));
    const unlisted = COMPOSE_COMMANDS.filter((command) => !listed.has(command.id));
    expect(unlisted.map((command) => command.id).sort()).toEqual(['tidy.cleanPasted', 'tidy.curlQuotes', 'tidy.emptyParagraphs', 'tidy.matchFont', 'tidy.spaces', 'tidy.straightenQuotes']);
    for (const command of unlisted) expect([...command.win, ...command.mac]).toEqual([]);
  });

  it('counts: the new default bindings of the plan are all present on Windows', () => {
    const count = (family: keyof typeof HELP_FIXTURE): number => HELP_FIXTURE[family].reduce((sum, row) => sum + row[2].length, 0);
    expect({ character: count('character'), paragraph: count('paragraph'), editing: count('editing'), composer: count('composer') }).toEqual({ character: 16, paragraph: 23, editing: 17, composer: 5 });
    const mac = (family: keyof typeof HELP_FIXTURE): number => HELP_FIXTURE[family].reduce((sum, row) => sum + row[3].length, 0);
    expect({ character: mac('character'), paragraph: mac('paragraph'), editing: mac('editing'), composer: mac('composer') }).toEqual({ character: 15, paragraph: 21, editing: 13, composer: 5 });
  });
});

describe('display helpers', () => {
  it('composeShortcut gives the first listed binding, or an empty string', () => {
    expect(composeShortcut('list.bullet', false)).toBe('Ctrl+Shift+8');
    expect(composeShortcut('list.bullet', true)).toBe('⇧⌘8');
    expect(composeShortcut('block.indent', false)).toBe('Tab');
    expect(composeShortcut('format.superscript', false)).toBe('Ctrl+Shift+=');
    expect(composeShortcut('list.check', false)).toBe('');
    expect(composeShortcut('tidy.selection', true)).toBe('');
    expect(composeShortcut('format.code', false, { 'format.code': 'disabled' })).toBe('');
  });

  it('does not list the second spellings', () => {
    expect(displayBindings('format.size.grow', false)).toEqual(['Ctrl+Shift+>']);
    expect(displayBindings('compose.shortcutsHelp', false)).toEqual(['Ctrl+/']);
    expect(displayBindings('format.subscript', true)).toEqual(['⌘=']);
  });

  it('aria-keyshortcuts carries both platform families with ARIA key names', () => {
    expect(ariaKeyshortcuts('format.bold')).toBe('Control+B Meta+B');
    expect(ariaKeyshortcuts('list.bullet')).toBe('Control+Shift+8 Meta+Shift+8');
    expect(ariaKeyshortcuts('format.superscript')).toBe('Control+Shift+Plus Meta+Shift+Plus');
    expect(ariaKeyshortcuts('format.clear')).toBe('Control+\\ Control+Space Meta+\\');
    expect(ariaKeyshortcuts('format.highlight')).toBe('Control+Alt+H Control+Meta+H');
    expect(ariaKeyshortcuts('block.moveUp')).toBe('Alt+Shift+ArrowUp Control+Shift+ArrowUp');
    expect(ariaKeyshortcuts('block.indent')).toBe('Tab Control+M');
    expect(ariaKeyshortcuts('insert.dateTime')).toBe('Alt+Shift+D');
    expect(ariaKeyshortcuts('list.check')).toBe('');
    for (const command of COMPOSE_COMMANDS) {
      for (const value of ariaKeyshortcuts(command).split(' ').filter(Boolean)) {
        expect(value, command.id).toMatch(/^(?:(?:Control|Meta|Alt|Shift)\+)*(?:[A-Z0-9]|[\\\][=<>/]|Plus|Space|Tab|Enter|F\d{1,2}|Arrow(?:Up|Down))$/);
      }
    }
  });

  it('prints what the hand-written undo and redo helper prints', () => {
    for (const apple of [false, true]) {
      expect(composeShortcut('edit.undo', apple)).toBe(historyShortcut('undo', apple));
      expect(composeShortcut('edit.redo', apple)).toBe(historyShortcut('redo', apple));
    }
    expect(ariaKeyshortcuts('edit.undo')).toBe('Control+Z Meta+Z');
    expect(ariaKeyshortcuts('edit.redo')).toBe('Control+Y Control+Shift+Z Meta+Shift+Z');
  });

  it('shortcutProps builds the tooltip and the attributes of a ribbon button', () => {
    expect(shortcutProps('format.strike', 'Strikethrough', false)).toEqual({ 'data-shortcut-command': 'format.strike', 'data-tooltip': 'Strikethrough (Ctrl+Shift+X)', 'aria-keyshortcuts': 'Control+Shift+X Meta+Shift+X' });
    expect(shortcutProps('format.strike', 'Strikethrough', true)['data-tooltip']).toBe('Strikethrough (⇧⌘X)');
    expect(shortcutProps('list.check', 'Checklist', false)).toEqual({ 'data-shortcut-command': 'list.check', 'data-tooltip': 'Checklist' });
    // No key on Apple platforms, a key elsewhere: the tooltip has no binding, the attribute still names the other platform's.
    expect(shortcutProps('insert.dateTime', 'Insert date and time', true)).toEqual({ 'data-shortcut-command': 'insert.dateTime', 'data-tooltip': 'Insert date and time', 'aria-keyshortcuts': 'Alt+Shift+D' });
  });

  it('detects Apple platforms as ComposerHistory does', () => {
    expect(isApplePlatform({ platform: 'MacIntel', userAgent: '' })).toBe(true);
    expect(isApplePlatform({ platform: 'iPhone', userAgent: '' })).toBe(true);
    expect(isApplePlatform({ platform: 'Win32', userAgent: 'Mozilla/5.0 (Windows NT 10.0)' })).toBe(false);
    expect(isApplePlatform({ platform: '', userAgent: '', userAgentData: { platform: 'macOS' } })).toBe(true);
  });
});
