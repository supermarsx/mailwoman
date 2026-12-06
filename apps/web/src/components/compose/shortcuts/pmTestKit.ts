// Test fixture for the ProseMirror side of the shortcut layer: a state built
// from HTML under `richSchema`, with `|` for the caret and `{` `}` for the ends
// of a selection.
import { history } from 'prosemirror-history';
import { EditorState, TextSelection, type Plugin } from 'prosemirror-state';
import { docFromHtml, htmlFromDoc } from '../richtext.ts';

export function pmState(markup: string, plugins: Plugin[] = [history()]): EditorState {
  let state = EditorState.create({ doc: docFromHtml(markup), plugins });
  const found: Record<string, number> = {};
  for (const marker of ['}', '|', '{']) {
    let at = -1;
    state.doc.descendants((node, pos) => {
      if (at < 0 && node.isText) {
        const index = node.text!.indexOf(marker);
        if (index >= 0) at = pos + index;
      }
      return at < 0;
    });
    if (at < 0) continue;
    state = state.apply(state.tr.delete(at, at + 1).setMeta('addToHistory', false));
    found[marker] = at;
    // A marker removed in front of an earlier found one shifts it.
    for (const other of Object.keys(found)) if (other !== marker && found[other]! > at) found[other] = found[other]! - 1;
  }
  const anchor = found['|'] ?? found['{'];
  if (anchor === undefined) return state;
  const head = found['|'] ?? found['}'] ?? anchor;
  return state.apply(state.tr.setSelection(TextSelection.create(state.doc, anchor, head)).setMeta('addToHistory', false));
}

export const pmHtml = (state: EditorState): string => htmlFromDoc(state.doc);
export const pmSelected = (state: EditorState): string => state.doc.textBetween(state.selection.from, state.selection.to, '\n');
