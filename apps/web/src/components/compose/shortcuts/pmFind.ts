// The find bar's engine over the ProseMirror editor's existing literal find
// and replace (`richCommands.ts`), the same commands the ribbon popover runs.

import type { EditorState, Transaction } from 'prosemirror-state';
import { literalMatches, replaceLiteral, selectLiteral } from '../richCommands.ts';
import type { FindEngine } from './FindReplaceBar.tsx';

export function pmFindEngine(state: () => EditorState | undefined, dispatch: (tr: Transaction) => void): FindEngine {
  return {
    count: (needle, matchCase) => {
      const now = state();
      return now ? literalMatches(now.doc, needle, matchCase).length : 0;
    },
    find: (needle, direction, matchCase) => {
      const now = state();
      return now ? selectLiteral(needle, direction, matchCase)(now, dispatch) : false;
    },
    replace: (needle, replacement, all, matchCase) => {
      const now = state();
      return now ? replaceLiteral(needle, replacement, all, matchCase)(now, dispatch) : false;
    },
  };
}
