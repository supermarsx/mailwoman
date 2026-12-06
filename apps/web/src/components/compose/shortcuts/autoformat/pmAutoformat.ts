// Autoformat plugin for the ProseMirror editor (t127-e3, plan §5.2, §5.3).
//
// `handleTextInput` sees every typed character. One outside the trigger set
// returns at once. For a trigger it reads the text of the current block before
// the caret (at most 256 characters, one `textBetween` on the parent node) and
// asks the rule engine. On a match the user's character is dispatched as its
// own transaction first, then the conversion as a second one that closes the
// history group: one undo gives the literal text back, with the caret after it.
// Backspace pressed right after a conversion undoes it the same way.
//
// This is the design of prosemirror-inputrules' `undoInputRule`, written here
// because that package is not a dependency of the app.

import { wrapIn } from 'prosemirror-commands';
import { closeHistory, undo } from 'prosemirror-history';
import type { MarkType, Node as PMNode } from 'prosemirror-model';
import { Plugin, PluginKey, Selection, TextSelection, type Command, type EditorState, type Transaction } from 'prosemirror-state';
import type { EditorView } from 'prosemirror-view';
import { paragraphStyle } from '../../richCommands.ts';
import { applyListStyle, applyStyleDef, enclosingList, setListStart, toggleChecked } from '../../richFormatCommands.ts';
import { resolveStyle, type StyleSet } from '../../styleModel.ts';
import { AUTOFORMAT_WINDOW, autoformat, isAutoformatTrigger, type AutoformatEdit, type AutoformatFamilies, type AutoformatInput, type InlineMark } from './rules.ts';

export interface PmAutoformatOptions {
  families: () => AutoformatFamilies;
  lang?: () => string | undefined;
  styleSet?: () => StyleSet;
  /** Whether the position is inside a quoted original (block rules never restructure one). */
  inQuotedOriginal?: (state: EditorState, pos: number) => boolean;
  /** Counts the reads of block text, for the cost test. */
  onRead?: (characters: number) => void;
}

/** Plugin state: the document as it was with the literal text, while a conversion can still be reverted. */
interface Revertable { literal: PMNode }

export const autoformatKey = new PluginKey<Revertable | null>('composeAutoformat');

const MARKS: Readonly<Record<InlineMark, string>> = { bold: 'strong', italic: 'em', code: 'code', strike: 'strikethrough' };

interface Context { input: AutoformatInput; base: number; blockStart: number; blockEnd: number }

function read(state: EditorState, typed: string, options: PmAutoformatOptions): Context | null {
  const { $from, empty } = state.selection;
  if (!empty || !$from.parent.isTextblock) return null;
  const parent = $from.parent;
  const offset = $from.parentOffset;
  const start = Math.max(0, offset - AUTOFORMAT_WINDOW);
  // One read, of the current block only. A leaf is one character, so offsets in the text are offsets in the block.
  const before = parent.textBetween(start, offset, undefined, (leaf) => (leaf.type.name === 'hard_break' ? '\n' : '￼'));
  options.onRead?.(before.length);
  const marks = state.storedMarks ?? $from.marks();
  const list = enclosingList(state);
  let inQuote = false;
  for (let depth = $from.depth; depth > 0; depth -= 1) if ($from.node(depth).type.name === 'blockquote') inQuote = true;
  const kind = list === null ? null : list.node.attrs['listStyle'] === 'check' ? 'check' : list.node.type.name === 'ordered_list' ? 'ordered' : 'bullet';
  const input: AutoformatInput = {
    before,
    typed,
    atBlockStart: start === 0,
    atBlockEnd: offset === parent.content.size,
    inCode: parent.type.spec.code === true || marks.some((mark) => mark.type.name === 'code'),
    inLink: marks.some((mark) => mark.type.name === 'link'),
    list: kind,
    inQuote,
    paragraph: parent.type.name === 'paragraph',
    lang: options.lang?.(),
    families: options.families(),
  };
  return { input, base: $from.start() + start, blockStart: $from.before(), blockEnd: $from.after() };
}

export function autoformatPlugin(options: PmAutoformatOptions): Plugin<Revertable | null> {
  const own = (tr: Transaction, literal: PMNode): Transaction => tr.setMeta(autoformatKey, { literal } satisfies Revertable);

  /**
   * One conversion as one transaction: `first`, then each command run against
   * the state so far, its steps appended. (Separate transactions would be
   * separate history events when their ranges do not touch, and one undo would
   * then stop half way.)
   */
  function chain(view: EditorView, literal: PMNode, first: Transaction, commands: Command[]): void {
    const state = view.state;
    const tr = first;
    for (const command of commands) {
      const scratch = state.apply(tr);
      // The scratch state's document is `tr.doc`, so the command's steps apply to `tr` as they are.
      command(scratch, (next) => {
        for (const step of next.steps) tr.step(step);
        tr.setSelection(Selection.fromJSON(tr.doc, next.selection.toJSON()));
      });
    }
    view.dispatch(own(closeHistory(tr.scrollIntoView()), literal));
  }

  function structural(view: EditorView, context: Context): boolean {
    return options.inQuotedOriginal?.(view.state, context.blockStart) === true;
  }

  function convert(view: EditorView, context: Context, edit: AutoformatEdit): void {
    // `view.state` now holds the literal text; positions of the literal are `base + offset`.
    const state = view.state;
    const literal = state.doc;
    const at = (offset: number): number => context.base + offset;
    const schema = state.schema;
    if (edit.kind === 'mark') {
      const type: MarkType | undefined = schema.marks[MARKS[edit.mark]];
      if (!type) return;
      const from = at(edit.from);
      const to = at(edit.to);
      const tr = state.tr.delete(to - edit.marker, to).delete(from, from + edit.marker);
      const end = to - 2 * edit.marker;
      tr.addMark(from, end, type.create());
      // What is typed next is not part of the marked text.
      tr.setStoredMarks(tr.doc.resolve(end).marks().filter((mark) => mark.type !== type));
      view.dispatch(own(closeHistory(tr), literal));
      return;
    }
    if (edit.kind === 'text') {
      view.dispatch(own(closeHistory(state.tr.insertText(edit.text, at(edit.from), at(edit.to))), literal));
      return;
    }
    if (edit.kind === 'link') {
      const type = schema.marks['link'];
      if (type) view.dispatch(own(closeHistory(state.tr.addMark(at(edit.from), at(edit.to), type.create({ href: edit.href }))), literal));
      return;
    }
    if (edit.kind === 'block') {
      const strip = state.tr.delete(at(0), at(edit.strip));
      const style = (id: string): Command => (now, dispatch, v) => {
        const def = options.styleSet ? resolveStyle(options.styleSet(), [], id) : undefined;
        return def ? applyStyleDef(def)(now, dispatch, v) : paragraphStyle(id)(now, dispatch, v);
      };
      if (edit.block === 'heading') chain(view, literal, strip, [style(`heading${edit.level}`)]);
      else if (edit.block === 'quote') chain(view, literal, strip, [wrapIn(schema.nodes['blockquote']!)]);
      else if (edit.block === 'bullet') chain(view, literal, strip, [applyListStyle('bullet', 'disc')]);
      else if (edit.block === 'ordered') chain(view, literal, strip, [applyListStyle('ordered', 'decimal'), ...(edit.start === 1 ? [] : [setListStart(edit.start)])]);
      else if (edit.block === 'check') chain(view, literal, strip, [applyListStyle('bullet', 'check'), ...(edit.checked ? [toggleChecked()] : [])]);
    }
  }

  function replaceBlock(view: EditorView, context: Context, block: 'rule' | 'code'): boolean {
    const state = view.state;
    const { schema } = state;
    const paragraph = schema.nodes['paragraph'];
    const target = block === 'rule' ? schema.nodes['horizontal_rule'] : schema.nodes['code_block'];
    if (!paragraph || !target) return false;
    const nodes = block === 'rule' ? [target.create(), paragraph.create()] : [target.create()];
    const tr = state.tr.replaceWith(context.blockStart, context.blockEnd, nodes);
    tr.setSelection(TextSelection.near(tr.doc.resolve(context.blockStart + (block === 'rule' ? 2 : 1))));
    view.dispatch(own(closeHistory(tr.scrollIntoView()), state.doc));
    return true;
  }

  return new Plugin<Revertable | null>({
    key: autoformatKey,
    state: {
      init: () => null,
      apply(tr, value) {
        const meta = tr.getMeta(autoformatKey) as Revertable | undefined;
        if (meta !== undefined) return meta;
        // Anything else that changes the text or moves the caret ends the chance to revert.
        return tr.docChanged || tr.selectionSet ? null : value;
      },
    },
    props: {
      handleTextInput(view, from, to, text) {
        if (view.composing || text.length !== 1 || !isAutoformatTrigger(text)) return false;
        if (from !== to) return false;
        const context = read(view.state, text, options);
        if (!context) return false;
        const edit = autoformat(context.input);
        if (!edit || edit.kind === 'replaceBlock') return false;
        if (edit.kind === 'block' && structural(view, context)) return false;
        // The user's own character first, as its own step.
        view.dispatch(view.state.tr.insertText(text, from, to).scrollIntoView());
        convert(view, context, edit);
        return true;
      },
      handleKeyDown(view, event) {
        if (view.composing || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return false;
        if (event.key === 'Backspace') {
          const pending = autoformatKey.getState(view.state);
          if (!pending) return false;
          // Step back to the literal text (a block conversion may span more than one history event).
          let undone = false;
          for (let step = 0; step < 4 && !view.state.doc.eq(pending.literal); step += 1) {
            if (!undo(view.state, view.dispatch)) break;
            undone = true;
          }
          // Without a history to step back in, Backspace is the browser's.
          return undone;
        }
        if (event.key !== 'Enter') return false;
        const context = read(view.state, 'Enter', options);
        if (!context) return false;
        const edit = autoformat(context.input);
        if (!edit) return false;
        if (edit.kind === 'replaceBlock') return structural(view, context) ? false : replaceBlock(view, context, edit.block);
        // A link at the end of the line: mark it, then let Enter split the block as usual.
        if (edit.kind === 'link') convert(view, context, edit);
        return false;
      },
    },
  });
}
