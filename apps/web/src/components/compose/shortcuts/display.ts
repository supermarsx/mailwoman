// How a binding is shown (t127 §4.3): `Ctrl+Shift+8` / `⇧⌘8` in tooltips and
// the help dialog, `Control+Shift+8 Meta+Shift+8` in `aria-keyshortcuts`.
// Everything the user sees about a compose shortcut comes through here.
//
// Layout honesty: these are the default bindings. No keyboard-layout API is
// used; the help dialog says in a sentence that a key which types a character
// with Ctrl+Alt (AltGr) on the user's keyboard types that character.

import { COMPOSE_COMMANDS, composeCommand } from './commands.ts';
import { activeBindings } from './keymap.ts';
import type { BindingOverrides, CommandId, ComposeCommand, KeySpec, Modifier } from './types.ts';

/** Same test as `ComposerHistory.isApplePlatform` (not imported: that module is a component). */
export function isApplePlatform(nav: (Pick<Navigator, 'platform' | 'userAgent'> & { userAgentData?: { platform?: string } }) | undefined = typeof navigator === 'undefined' ? undefined : navigator): boolean {
  if (nav === undefined) return false;
  return /Mac|iPhone|iPad|iPod/i.test(nav.userAgentData?.platform || nav.platform || nav.userAgent || '');
}

const KEY_CAPS: Readonly<Record<string, string>> = { ' ': 'Space', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };

/** The cap printed on the key of a binding: `B`, `8`, `Tab`, `↑`, `Space`. */
function keyCap(spec: KeySpec): string {
  if (spec.label !== undefined) return spec.label;
  if (spec.by === 'code') return spec.key.replace(/^(Digit|Key)/, '');
  return KEY_CAPS[spec.key] ?? (spec.key.length === 1 ? spec.key.toUpperCase() : spec.key);
}

// Apple's order of modifier symbols: Control, Option, Shift, Command.
const APPLE_ORDER: readonly Modifier[] = ['Ctrl', 'Alt', 'Shift', 'Mod'];
const APPLE_SYMBOL: Readonly<Record<Modifier, string>> = { Ctrl: '⌃', Alt: '⌥', Shift: '⇧', Mod: '⌘' };
const OTHER_ORDER: readonly Modifier[] = ['Mod', 'Ctrl', 'Alt', 'Shift'];
const OTHER_NAME: Readonly<Record<Modifier, string>> = { Mod: 'Ctrl', Ctrl: 'Ctrl', Alt: 'Alt', Shift: 'Shift' };

/** One binding as the user reads it: `Ctrl+Shift+8`, or `⇧⌘8` on Apple platforms. */
export function displayBinding(spec: KeySpec, apple: boolean): string {
  const cap = keyCap(spec);
  if (apple) return `${APPLE_ORDER.filter((modifier) => spec.mods.includes(modifier)).map((modifier) => APPLE_SYMBOL[modifier]).join('')}${cap}`;
  return [...OTHER_ORDER.filter((modifier) => spec.mods.includes(modifier)).map((modifier) => OTHER_NAME[modifier]), cap].join('+');
}

// ARIA names: a printable character stands for itself, except `+` (the separator) and the space bar.
const ARIA_KEYS: Readonly<Record<string, string>> = { '+': 'Plus', ' ': 'Space' };
const ARIA_ORDER: readonly Modifier[] = ['Ctrl', 'Mod', 'Alt', 'Shift'];

function ariaBinding(spec: KeySpec, apple: boolean): string {
  const name = (modifier: Modifier): string => (modifier === 'Mod' ? (apple ? 'Meta' : 'Control') : modifier === 'Ctrl' ? 'Control' : modifier);
  const cap = spec.by === 'code' ? spec.key.replace(/^(Digit|Key)/, '') : (ARIA_KEYS[spec.key] ?? (spec.key.length === 1 ? spec.key.toUpperCase() : spec.key));
  return [...ARIA_ORDER.filter((modifier) => spec.mods.includes(modifier)).map(name), cap].join('+');
}

const shown = (specs: readonly KeySpec[]): KeySpec[] => specs.filter((spec) => spec.hidden !== true);

function commandOf(target: CommandId | ComposeCommand): ComposeCommand | undefined {
  return typeof target === 'string' ? composeCommand(target) : target;
}

/** Every listed binding of a command on one platform, as display text. Empty when it has no key there. */
export function displayBindings(target: CommandId | ComposeCommand, apple = isApplePlatform(), overrides?: BindingOverrides): string[] {
  const command = commandOf(target);
  if (command === undefined) return [];
  return shown(activeBindings(command, apple, overrides)).map((spec) => displayBinding(spec, apple));
}

/**
 * The shortcut of a command for a tooltip: the first listed binding on this
 * platform (`'Ctrl+Shift+8'`, `'⇧⌘8'`), or `''` when the command has no key
 * here. The one function ribbon code imports.
 */
export function composeShortcut(commandId: CommandId, apple = isApplePlatform(), overrides?: BindingOverrides): string {
  return displayBindings(commandId, apple, overrides)[0] ?? '';
}

/**
 * The `aria-keyshortcuts` value of a command: the bindings of both platform
 * families, space separated (`Control+B Meta+B`), as `ComposerHistory` writes
 * them. `''` when the command has no key anywhere.
 */
export function ariaKeyshortcuts(target: CommandId | ComposeCommand, overrides?: BindingOverrides): string {
  const command = commandOf(target);
  if (command === undefined) return '';
  const values = [
    ...shown(activeBindings(command, false, overrides)).map((spec) => ariaBinding(spec, false)),
    ...shown(activeBindings(command, true, overrides)).map((spec) => ariaBinding(spec, true)),
  ];
  return [...new Set(values)].join(' ');
}

/**
 * Attributes for a ribbon button that runs a command: the tooltip is
 * `label (binding)`, or the label alone when there is no key on this platform.
 */
export function shortcutProps(commandId: CommandId, label: string, apple = isApplePlatform(), overrides?: BindingOverrides): { 'data-shortcut-command': CommandId; 'data-tooltip': string; 'aria-keyshortcuts'?: string } {
  const binding = composeShortcut(commandId, apple, overrides);
  const aria = ariaKeyshortcuts(commandId, overrides);
  return {
    'data-shortcut-command': commandId,
    'data-tooltip': binding === '' ? label : `${label} (${binding})`,
    ...(aria === '' ? {} : { 'aria-keyshortcuts': aria }),
  };
}

/** One row of the help dialog. */
export interface HelpRow {
  id: CommandId;
  labelKey: string;
  /** Display text of each listed binding; empty means "no key" on this platform. */
  bindings: string[];
}

/** The help dialog's rows, grouped by family in registry order. */
export function helpRows(apple = isApplePlatform(), overrides?: BindingOverrides, table: readonly ComposeCommand[] = COMPOSE_COMMANDS): { family: ComposeCommand['family']; rows: HelpRow[] }[] {
  const groups: { family: ComposeCommand['family']; rows: HelpRow[] }[] = [];
  for (const command of table) {
    if (command.noHelp === true) continue;
    let group = groups.find((entry) => entry.family === command.family);
    if (group === undefined) {
      group = { family: command.family, rows: [] };
      groups.push(group);
    }
    group.rows.push({ id: command.id, labelKey: command.labelKey, bindings: displayBindings(command, apple, overrides) });
  }
  return groups;
}
