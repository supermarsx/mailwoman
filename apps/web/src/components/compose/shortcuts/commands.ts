// The compose command registry (t127): every command the composer answers to
// from the keyboard, with its default bindings on both platform families. The
// resolver, the ribbon tooltips, `aria-keyshortcuts` and the help dialog are all
// derived from this table; nothing else lists a compose binding.
//
// How a binding is matched is chosen per row and is deliberate:
//  - letters by the character the layout produces (`key`), so an AZERTY, QWERTZ
//    or Dvorak user presses the key printed with that letter, as the browser's
//    own Ctrl+C / Ctrl+V do;
//  - the digit row by the physical key (`code`), because the character under
//    Shift is `*`, `(`, `_` or `8` depending on the layout;
//  - `> < = + \ [ ] /` by character: a punctuation key sits elsewhere on other
//    layouts (the US `/` key is `-` on QWERTZ, where Ctrl+- is the browser's
//    zoom; the US `.` key is `V` on Dvorak).

import type { CommandId, ComposeBodyMode, ComposeCommand, KeySpec, Modifier, ShortcutFamily } from './types.ts';

const mods = (text: string): readonly Modifier[] => (text === '' ? [] : (text.split('+') as Modifier[]));
/** A binding matched by `event.key`. */
export const key = (modifiers: string, value: string, extra: Partial<Pick<KeySpec, 'when' | 'hidden' | 'label'>> = {}): KeySpec => ({ mods: mods(modifiers), by: 'key', key: value, ...extra });
/** A binding matched by `event.code`. */
export const code = (modifiers: string, value: string, extra: Partial<Pick<KeySpec, 'when' | 'hidden' | 'label'>> = {}): KeySpec => ({ mods: mods(modifiers), by: 'code', key: value, ...extra });

const RICH: readonly ComposeBodyMode[] = ['html', 'rich'];
const ALL: readonly ComposeBodyMode[] = ['html', 'rich', 'plain'];
const HIDDEN = { hidden: true } as const;

type Row = Omit<ComposeCommand, 'labelKey' | 'family' | 'win' | 'mac'> & { win?: readonly KeySpec[]; mac?: readonly KeySpec[]; both?: readonly KeySpec[] };

function family(name: ShortcutFamily, rows: readonly Row[]): ComposeCommand[] {
  return rows.map(({ both, win, mac, ...rest }) => ({
    ...rest,
    family: name,
    labelKey: `cs-cmd-${rest.id.replace(/\./g, '-')}`,
    win: win ?? both ?? [],
    mac: mac ?? both ?? [],
  }));
}

const heading = (level: number): Row => ({
  id: `block.heading${level}` as CommandId,
  scope: 'body',
  modes: RICH,
  gates: ['format.stylesRibbon'],
  both: [code('Mod+Alt', `Digit${level}`)],
});

export const COMPOSE_COMMANDS: readonly ComposeCommand[] = [
  ...family('character', [
    { id: 'format.bold', scope: 'body', modes: RICH, both: [key('Mod', 'b')] },
    { id: 'format.italic', scope: 'body', modes: RICH, both: [key('Mod', 'i')] },
    { id: 'format.underline', scope: 'body', modes: RICH, both: [key('Mod', 'u')] },
    { id: 'format.strike', scope: 'body', modes: RICH, gates: ['format.strikethrough'], both: [key('Mod+Shift', 'x')] },
    { id: 'format.code', scope: 'body', modes: RICH, both: [key('Mod', 'e')] },
    // `=` under Shift is `+` on the US layout; elsewhere `=` itself can be a shifted key.
    { id: 'format.subscript', scope: 'body', modes: RICH, gates: ['format.subscript'], both: [key('Mod', '='), key('Mod+Shift', '=', HIDDEN)] },
    { id: 'format.superscript', scope: 'body', modes: RICH, gates: ['format.superscript'], both: [key('Mod+Shift', '+', { label: '=' }), key('Mod', '+', HIDDEN)] },
    // Ctrl+Space is "select the previous input source" on macOS, and Cmd+Space never reaches a page.
    { id: 'format.clear', scope: 'body', modes: RICH, gates: ['format.clearFormatting'], win: [key('Mod', '\\'), key('Mod', ' ')], mac: [key('Mod', '\\')] },
    { id: 'format.size.grow', scope: 'body', modes: RICH, gates: ['format.fontSizeStep'], both: [key('Mod+Shift', '>'), key('Mod+Shift', '.', HIDDEN)] },
    { id: 'format.size.shrink', scope: 'body', modes: RICH, gates: ['format.fontSizeStep'], both: [key('Mod+Shift', '<'), key('Mod+Shift', ',', HIDDEN)] },
    { id: 'format.size.growFine', scope: 'body', modes: RICH, gates: ['format.fontSizeStep'], both: [key('Mod', ']')] },
    { id: 'format.size.shrinkFine', scope: 'body', modes: RICH, gates: ['format.fontSizeStep'], both: [key('Mod', '[')] },
    { id: 'format.font.dialog', scope: 'body', modes: RICH, gates: ['format.fontDialog'], both: [key('Mod', 'd')] },
    // Cmd+Option+H is "Hide Others" on macOS.
    { id: 'format.highlight', scope: 'body', modes: RICH, win: [key('Mod+Alt', 'h')], mac: [key('Ctrl+Mod', 'h')] },
    { id: 'format.case.cycle', scope: 'body', modes: ALL, both: [key('Shift', 'F3')] },
  ]),
  ...family('paragraph', [
    { id: 'block.normal', scope: 'body', modes: RICH, gates: ['format.stylesRibbon'], both: [code('Mod+Alt', 'Digit0'), key('Mod+Shift', 'n')] },
    heading(1), heading(2), heading(3), heading(4), heading(5), heading(6),
    { id: 'block.quote', scope: 'body', modes: RICH, both: [code('Mod+Shift', 'Digit9'), key('Mod+Alt', 'q')] },
    { id: 'block.code', scope: 'body', modes: RICH, both: [key('Mod+Alt', 'c')] },
    { id: 'list.bullet', scope: 'body', modes: RICH, gates: ['format.lists'], both: [code('Mod+Shift', 'Digit8')] },
    { id: 'list.number', scope: 'body', modes: RICH, gates: ['format.lists'], both: [code('Mod+Shift', 'Digit7')] },
    { id: 'list.check', scope: 'body', modes: RICH, gates: ['format.lists'] },
    // Cmd+M minimises the window on macOS: Apple platforms have Tab in a list and the ribbon.
    { id: 'block.indent', scope: 'body', modes: RICH, gates: ['format.indent'], win: [key('', 'Tab', { when: 'listItem' }), key('Mod', 'm')], mac: [key('', 'Tab', { when: 'listItem' })] },
    { id: 'block.outdent', scope: 'body', modes: RICH, gates: ['format.indent'], win: [key('Shift', 'Tab', { when: 'listItem' }), key('Mod+Shift', 'm')], mac: [key('Shift', 'Tab', { when: 'listItem' })] },
    { id: 'align.left', scope: 'body', modes: RICH, both: [key('Mod+Shift', 'l')] },
    { id: 'align.center', scope: 'body', modes: RICH, both: [key('Mod+Shift', 'e')] },
    { id: 'align.right', scope: 'body', modes: RICH, both: [key('Mod+Shift', 'r')] },
    { id: 'align.justify', scope: 'body', modes: RICH, both: [key('Mod+Shift', 'j')] },
    // Option+Up/Down is paragraph navigation on macOS; Ctrl+Alt+arrows belong to screen readers and window managers.
    { id: 'block.moveUp', scope: 'body', modes: ALL, win: [key('Alt+Shift', 'ArrowUp')], mac: [key('Ctrl+Shift', 'ArrowUp')] },
    { id: 'block.moveDown', scope: 'body', modes: ALL, win: [key('Alt+Shift', 'ArrowDown')], mac: [key('Ctrl+Shift', 'ArrowDown')] },
    { id: 'block.duplicate', scope: 'body', modes: ALL },
    { id: 'insert.rule', scope: 'body', modes: ALL, gates: ['insert.horizontalLine'] },
  ]),
  ...family('editing', [
    { id: 'insert.link', scope: 'body', modes: ALL, gates: ['insert.link'], both: [key('Mod', 'k')] },
    { id: 'link.remove', scope: 'body', modes: RICH, gates: ['insert.link'], both: [key('Mod+Shift', 'k')] },
    { id: 'paste.plain', scope: 'body', modes: RICH, passThrough: true, both: [key('Mod+Shift', 'v')] },
    { id: 'paste.merge', scope: 'body', modes: RICH, gates: ['format.pasteOptions'], win: [key('Mod+Alt', 'v')], mac: [key('Alt+Shift+Mod', 'v')] },
    // Option+Shift+D types a character on macOS and Ctrl+Cmd+D is Look Up: no Apple key.
    { id: 'insert.dateTime', scope: 'body', modes: ALL, gates: ['insert.dateStamp'], win: [key('Alt+Shift', 'd')], mac: [] },
    // Option+Space is the system's own non-breaking space on macOS.
    { id: 'insert.nbsp', scope: 'body', modes: ALL, win: [key('Mod+Shift', ' ')], mac: [] },
    { id: 'edit.findReplace', scope: 'body', modes: ALL, win: [key('Mod', 'h')], mac: [key('Mod+Shift', 'h')] },
    { id: 'edit.findNext', scope: 'findBar', modes: ALL, both: [key('', 'F3'), key('', 'Enter')] },
    { id: 'edit.findPrevious', scope: 'findBar', modes: ALL, both: [key('Shift', 'F3'), key('Shift', 'Enter')] },
    { id: 'edit.undo', scope: 'body', modes: RICH, both: [key('Mod', 'z')] },
    { id: 'edit.redo', scope: 'body', modes: RICH, win: [key('Mod', 'y'), key('Mod+Shift', 'z')], mac: [key('Mod+Shift', 'z')] },
    { id: 'table.nextCell', scope: 'body', modes: RICH, both: [key('', 'Tab', { when: 'table' })] },
    { id: 'table.previousCell', scope: 'body', modes: RICH, both: [key('Shift', 'Tab', { when: 'table' })] },
    { id: 'table.rowsColumns', scope: 'body', modes: RICH },
    { id: 'tidy.selection', scope: 'body', modes: ALL, gates: ['format.tidy'], win: [key('Mod+Alt', 't')], mac: [] },
    { id: 'tidy.spaces', scope: 'body', modes: ALL, gates: ['format.tidy'], noHelp: true },
    { id: 'tidy.emptyParagraphs', scope: 'body', modes: ALL, gates: ['format.tidy'], noHelp: true },
    { id: 'tidy.matchFont', scope: 'body', modes: RICH, gates: ['format.tidy'], noHelp: true },
    { id: 'tidy.cleanPasted', scope: 'body', modes: RICH, gates: ['format.tidy'], noHelp: true },
    { id: 'tidy.curlQuotes', scope: 'body', modes: ALL, gates: ['format.tidy'], noHelp: true },
    { id: 'tidy.straightenQuotes', scope: 'body', modes: ALL, gates: ['format.tidy'], noHelp: true },
  ]),
  ...family('composer', [
    // Off unless the user turns `compose.feature.options.sendShortcut` on.
    { id: 'compose.send', scope: 'composer', modes: ALL, gates: ['options.sendShortcut'], both: [key('Mod', 'Enter')] },
    { id: 'compose.saveDraft', scope: 'composer', modes: ALL, both: [key('Mod', 's')] },
    { id: 'compose.focusNext', scope: 'composer', modes: ALL, both: [key('', 'F6')] },
    { id: 'compose.focusPrevious', scope: 'composer', modes: ALL, both: [key('Shift', 'F6')] },
    // `/` is a shifted key on AZERTY and others: both forms are accepted.
    { id: 'compose.shortcutsHelp', scope: 'composer', modes: ALL, both: [key('Mod', '/'), key('Mod+Shift', '/', HIDDEN)] },
  ]),
];

const BY_ID: ReadonlyMap<CommandId, ComposeCommand> = new Map(COMPOSE_COMMANDS.map((command) => [command.id, command]));

export function composeCommand(id: CommandId): ComposeCommand | undefined {
  return BY_ID.get(id);
}

/** The default bindings of a command on one platform family. */
export function defaultBindings(command: ComposeCommand, apple: boolean): readonly KeySpec[] {
  return apple ? command.mac : command.win;
}
