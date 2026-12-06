// The find bar's engine over the native editor's existing literal find and
// replace (`nativeHtmlCommands.ts`), the same functions the ribbon popover calls.

import type { NativeHtmlCommands } from '../nativeHtmlCommands.ts';
import type { FindEngine } from './FindReplaceBar.tsx';

export function nativeFindEngine(commands: Pick<NativeHtmlCommands, 'matches' | 'find' | 'replace'>): FindEngine {
  return {
    count: (needle, matchCase) => commands.matches(needle, matchCase).length,
    find: (needle, direction, matchCase) => commands.find(needle, direction, matchCase),
    replace: (needle, replacement, all, matchCase) => commands.replace(needle, replacement, all, matchCase),
  };
}
