// Builds the chord table the resolver looks keys up in, and runs a resolved
// key against an editor (t127 §4.1 step 7, §4.2, §4.4). A table is built when
// its inputs change (platform, body mode, feature switches, overrides), never
// per key.

import { COMPOSE_COMMANDS, defaultBindings } from './commands.ts';
import { chordIdOf, resolveKey, type Candidate, type ResolvableKeymap, type ShortcutKeyEvent } from './keys.ts';
import type { BindingOverrides, CommandId, ComposeBodyMode, ComposeCommand, ComposeShortcutHost, EditorCommands, KeySpec, ShortcutScope } from './types.ts';

export interface KeymapOptions {
  apple: boolean;
  /** The body mode, or null where there is no body (the recipient fields, the HTML source textarea). */
  mode: ComposeBodyMode | null;
  /** The scopes this listener serves. A body listener serves `['body', 'composer']`. */
  scopes: readonly ShortcutScope[];
  /** Whether a `compose.feature.<id>` switch is on. Default: every switch on. */
  featureOn?: (featureId: string) => boolean;
  overrides?: BindingOverrides;
  /** The registry (tests pass a changed copy). */
  table?: readonly ComposeCommand[];
}

/** Two commands that would answer to one chord in one place. Both are inactive. */
export interface BindingConflict {
  chord: string;
  commands: readonly CommandId[];
}

export interface ComposeKeymap extends ResolvableKeymap {
  readonly mode: ComposeBodyMode | null;
  readonly conflicts: readonly BindingConflict[];
}

/** The bindings a command has after the user's overrides. */
export function activeBindings(command: ComposeCommand, apple: boolean, overrides?: BindingOverrides): readonly KeySpec[] {
  const override = overrides?.[command.id];
  if (override === 'disabled') return [];
  return override ?? defaultBindings(command, apple);
}

function live(command: ComposeCommand, options: KeymapOptions): boolean {
  if (!options.scopes.includes(command.scope)) return false;
  // Composer-scope commands do not depend on the body mode.
  if (command.scope !== 'composer' && (options.mode === null || !command.modes.includes(options.mode))) return false;
  return (command.gates ?? []).every((gate) => options.featureOn?.(gate) ?? true);
}

/**
 * The chord table for one listener. A chord two commands claim is a conflict:
 * neither gets it (the rule of `keymap/custom.ts`). Two bindings may share a
 * chord only when each names a different caret context (Tab in a list item,
 * Tab in a table cell).
 */
export function buildKeymap(options: KeymapOptions): ComposeKeymap {
  const claimed = new Map<string, Candidate[]>();
  for (const command of options.table ?? COMPOSE_COMMANDS) {
    if (!live(command, options)) continue;
    for (const spec of activeBindings(command, options.apple, options.overrides)) {
      const chord = chordIdOf(spec);
      const list = claimed.get(chord) ?? [];
      // A second spelling of the same command on the same chord adds nothing.
      if (list.some((entry) => entry.id === command.id && entry.when === spec.when)) continue;
      list.push(spec.when === undefined ? { id: command.id } : { id: command.id, when: spec.when });
      claimed.set(chord, list);
    }
  }
  const bindings = new Map<string, readonly Candidate[]>();
  const conflicts: BindingConflict[] = [];
  for (const [chord, list] of claimed) {
    const contexts = list.map((entry) => entry.when);
    const distinct = list.length === 1 || (contexts.every((context) => context !== undefined) && new Set(contexts).size === list.length);
    if (distinct) bindings.set(chord, Object.freeze(list));
    else conflicts.push({ chord, commands: [...new Set(list.map((entry) => entry.id))] });
  }
  return { apple: options.apple, mode: options.mode, bindings, conflicts };
}

const BODY_MODES: readonly (ComposeBodyMode | null)[] = ['html', 'rich', 'plain', null];
/** The scope sets real listeners use: a body listener, the composer root, the find bar. */
const LISTENER_SCOPES: readonly (readonly ShortcutScope[])[] = [['body', 'composer'], ['composer'], ['findBar']];

/** Every conflict of a table on both platform families, in every mode and listener. */
export function findConflicts(table: readonly ComposeCommand[] = COMPOSE_COMMANDS, overrides?: BindingOverrides): (BindingConflict & { apple: boolean; mode: ComposeBodyMode | null; scopes: readonly ShortcutScope[] })[] {
  const found: (BindingConflict & { apple: boolean; mode: ComposeBodyMode | null; scopes: readonly ShortcutScope[] })[] = [];
  for (const apple of [false, true]) {
    for (const mode of BODY_MODES) {
      for (const scopes of LISTENER_SCOPES) {
        const keymap = buildKeymap({ apple, mode, scopes, table, ...(overrides ? { overrides } : {}) });
        for (const conflict of keymap.conflicts) found.push({ ...conflict, apple, mode, scopes });
      }
    }
  }
  return found;
}

const BY_ID = new Map<CommandId, ComposeCommand>(COMPOSE_COMMANDS.map((command) => [command.id, command]));

function runComposerCommand(id: CommandId, host: ComposeShortcutHost): boolean {
  switch (id) {
    case 'compose.send':
      if (host.busy()) return false;
      host.send();
      return true;
    case 'compose.saveDraft':
      host.saveDraft();
      return true;
    case 'compose.focusNext':
      host.focusPane(1);
      return true;
    case 'compose.focusPrevious':
      host.focusPane(-1);
      return true;
    case 'compose.shortcutsHelp':
      host.openShortcutsHelp();
      return true;
    default:
      return false;
  }
}

/**
 * Resolve a keydown and run its command. Returns whether a command ran. The
 * event is `preventDefault`ed only then (and not for a pass-through command);
 * an unbound key, a key whose command cannot run here, and a composer command
 * without a host are left exactly as they arrived.
 */
export function handleShortcutKey(
  event: ShortcutKeyEvent & { preventDefault(): void },
  keymap: ComposeKeymap,
  editor: EditorCommands | undefined,
  host: ComposeShortcutHost | undefined,
): boolean {
  const candidates = resolveKey(event, keymap, editor?.composing() ?? false);
  if (candidates === null) return false;
  for (const candidate of candidates) {
    const command = BY_ID.get(candidate.id);
    if (command === undefined) continue;
    let ran = false;
    if (command.scope === 'composer') {
      if (event.repeat) continue;
      ran = host !== undefined && runComposerCommand(candidate.id, host);
    } else if (editor !== undefined) {
      if (candidate.when !== undefined && !editor.inContext(candidate.when)) continue;
      ran = editor.can(candidate.id) && editor.run(candidate.id);
    }
    if (ran) {
      if (command.passThrough !== true) event.preventDefault();
      return true;
    }
  }
  return false;
}
