// The US-QWERTY character of each of the 47 printing keys, by `event.code`:
// `[unshifted, shifted]`. Used for two things only:
//  - to tell a real Ctrl+Alt chord from AltGr typing a character (Windows
//    reports AltGr as Ctrl+Alt): the layout made a character when `event.key`
//    is not what this table says for that key;
//  - to give a non-Latin layout (Cyrillic, Greek, Hebrew, Arabic) the Latin
//    letter printed on the same key, so Ctrl+И acts as Ctrl+B.
// A plain object: one property read, no Map lookup, no allocation.

const row = (codes: string, plain: string, shifted: string): [string, readonly [string, string]][] =>
  codes.split(' ').map((code, index) => [code, [plain[index]!, shifted[index]!] as const]);

const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

export const US_LAYOUT: Readonly<Record<string, readonly [string, string]>> = Object.freeze(
  Object.fromEntries([
    ...row('Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0', '1234567890', '!@#$%^&*()'),
    ...[...LETTERS].map((letter) => [`Key${letter.toUpperCase()}`, [letter, letter.toUpperCase()] as const] as [string, readonly [string, string]]),
    ...row('Minus Equal BracketLeft BracketRight Backslash Semicolon Quote Backquote Comma Period Slash', "-=[]\\;'`,./", '_+{}|:"~<>?'),
  ]),
);

/** The US character of a physical key for the given Shift state, or undefined for a key outside the table. */
export function usCharacter(code: string, shift: boolean): string | undefined {
  const entry = US_LAYOUT[code];
  return entry === undefined ? undefined : entry[shift ? 1 : 0];
}
