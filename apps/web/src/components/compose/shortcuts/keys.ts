// The key resolver (t127 §4.1): a `keydown` to the commands bound to it, or
// null. This file is the only place that decides whether a key event is a
// shortcut at all. Every step is O(1): flag reads, one property read in the US
// layout table, at most two Map lookups, and no allocation other than the two
// chord id strings. No DOM read, no settings read.

import type { BindingContext, CommandId, Modifier } from './types.ts';
import { usCharacter } from './usLayout.ts';

/** The fields of a `KeyboardEvent` the resolver reads. */
export interface ShortcutKeyEvent {
  key: string;
  code: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  isComposing?: boolean;
  keyCode?: number;
  defaultPrevented?: boolean;
  repeat?: boolean;
  getModifierState?: (key: string) => boolean;
}

/** One command bound to a chord; `when` narrows it to a caret context. */
export interface Candidate {
  readonly id: CommandId;
  readonly when?: BindingContext;
}

/** A chord table for one platform, body mode and set of scopes. Built by `buildKeymap`. */
export interface ResolvableKeymap {
  readonly apple: boolean;
  readonly bindings: ReadonlyMap<string, readonly Candidate[]>;
}

const MOD = 1;
const SHIFT = 2;
const ALT = 4;
const CTRL = 8;
/** The modifier part of a chord id, by bit mask, so a keydown builds no modifier string. */
const MODIFIER_IDS: readonly string[] = Array.from({ length: 16 }, (_, bits) => `${bits & CTRL ? 'C' : ''}${bits & ALT ? 'A' : ''}${bits & SHIFT ? 'S' : ''}${bits & MOD ? 'M' : ''}`);

const BIT: Readonly<Record<Modifier, number>> = { Mod: MOD, Shift: SHIFT, Alt: ALT, Ctrl: CTRL };

/** The chord id of a binding: `c:<mods>:<code>` or `k:<mods>:<key>`. */
export function chordIdOf(spec: { mods: readonly Modifier[]; by: 'key' | 'code'; key: string }): string {
  let bits = 0;
  for (const modifier of spec.mods) bits |= BIT[modifier];
  return `${spec.by === 'code' ? 'c' : 'k'}:${MODIFIER_IDS[bits]!}:${spec.key}`;
}

const isAsciiLetter = (character: string): boolean => {
  const point = character.charCodeAt(0);
  return (point >= 97 && point <= 122) || (point >= 65 && point <= 90);
};

/**
 * The commands bound to this keydown, or null when it is not a shortcut. Null
 * always means: do not call `preventDefault`, the key belongs to the browser,
 * the input method or the layout.
 *
 * `composing` is the editor's own flag for the time between `compositionstart`
 * and `compositionend` (some browsers send keydowns there without
 * `isComposing`).
 */
export function resolveKey(event: ShortcutKeyEvent, keymap: ResolvableKeymap, composing = false): readonly Candidate[] | null {
  // 1. Somebody else handled it, or an input method is composing.
  if (event.defaultPrevented === true || event.isComposing === true || event.keyCode === 229 || composing) return null;
  const key = event.key;
  // Dead keys and input-method keys never match.
  if (key === 'Dead' || key === 'Process' || key === 'Unidentified') return null;
  // 2. AltGr is down: the layout is typing a character.
  if (event.getModifierState?.('AltGraph') === true) return null;
  const printable = key.length === 1;
  const shift = event.shiftKey;
  let bits: number;
  if (keymap.apple) {
    // 4. Command is the modifier; Control is a modifier of its own (⌃B, ⌃D, ⌃K keep their text meaning: no row lists them).
    bits = (event.metaKey ? MOD : 0) | (event.ctrlKey ? CTRL : 0);
  } else {
    // 4. The Windows key is never part of a binding.
    if (event.metaKey) return null;
    // 3. Windows reports AltGr as Ctrl+Alt. The layout made a character when the key is not the US
    //    character of that physical key. A Latin letter is not an AltGr character on the layouts
    //    in use, and is what a letter binding matches on AZERTY or Dvorak, so it passes.
    if (event.ctrlKey && event.altKey && printable && !isAsciiLetter(key) && key !== usCharacter(event.code, shift)) return null;
    bits = event.ctrlKey ? MOD : 0;
  }
  if (event.altKey) bits |= ALT;
  // A character typed with no modifier, or with Shift alone, is text. No lookup.
  if (bits === 0 && printable) return null;
  if (shift) bits |= SHIFT;
  const modifiers = MODIFIER_IDS[bits]!;
  // 5. The physical key first (the digit row), then the character.
  const byCode = keymap.bindings.get(`c:${modifiers}:${event.code}`);
  if (byCode !== undefined) return byCode;
  let name: string | undefined = key;
  if (printable) {
    // Option changes the character on Apple platforms (⌥C is ç), and a non-Latin layout has no
    // Latin letter to offer: both take the US character printed on the same key.
    if (key.charCodeAt(0) > 127 || (keymap.apple && event.altKey)) name = usCharacter(event.code, shift) ?? (key.charCodeAt(0) > 127 ? undefined : key);
    if (name === undefined) return null;
    name = name.toLowerCase();
  }
  return keymap.bindings.get(`k:${modifiers}:${name}`) ?? null;
}
