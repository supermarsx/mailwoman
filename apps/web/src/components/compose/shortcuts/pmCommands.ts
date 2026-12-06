// `EditorCommands` for the ProseMirror editor (t127-e3). Each compose command
// maps to the command the ribbon already runs (`richFormatCommands.ts`,
// `richCommands.ts`, prosemirror-commands), so a key and its button produce the
// same document. Written here: highlight toggle, change-case cycle, moving and
// duplicating blocks, link removal, direction-aware indent. No schema change.
//
// (Named pmCommands, not richCommands: `compose/richCommands.ts` exists.)

import { toggleMark } from 'prosemirror-commands';
import { redo, undo } from 'prosemirror-history';
import type { Mark, MarkType, Node as PMNode, ResolvedPos } from 'prosemirror-model';
import { TextSelection, type Command, type EditorState, type Transaction } from 'prosemirror-state';
import { addRowAfter, goToNextCell } from 'prosemirror-tables';
import { formatDateTime } from '../../../i18n/format.ts';
import { DEFAULT_LIST_STYLE, INDENT_MAX, INDENT_STEP, type ListKind, type PasteMode } from '../formatModel.ts';
import type { LinkEdit } from '../insert/linkEdit.ts';
import { applyColor, changeCase, paragraphStyle, selectedTable } from '../richCommands.ts';
import { applyListStyle, applyStyleDef, clearFormatting, enclosingList, liftItem, setAlignment, sinkItem, stepFontSizeCommand, toggleEffect } from '../richFormatCommands.ts';
import { resolveStyle, type StyleSet } from '../styleModel.ts';
import { createPlainPasteFlag, nextCase, type PlainPasteFlag } from './shared.ts';
import type { BindingContext, CommandId, EditorCommands, EditorShortcutUi } from './types.ts';

export const DEFAULT_HIGHLIGHT = '#ffff00';
const TEXT_BLOCKS = ['paragraph', 'heading'];

export interface PmShortcutOptions {
  state: () => EditorState | undefined;
  dispatch: (tr: Transaction) => void;
  ui?: EditorShortcutUi;
  /** Paste through the clipboard API in a paste mode (the ribbon's Paste menu path). */
  paste?: (mode: PasteMode) => void;
  /** The active style set; headings and Normal use its definitions. Without it they use the plain block types. */
  styleSet?: () => StyleSet;
  listStyle?: (kind: ListKind) => string;
  highlightColor?: () => string;
  composing?: () => boolean;
  /** The Tidy commands (supplied by `pmTidy.ts`). */
  tidy?: (id: CommandId) => boolean;
  now?: () => Date;
}

export interface PmShortcutCommands extends EditorCommands {
  readonly plainPaste: PlainPasteFlag;
  /** Indent or outdent following each paragraph's direction (the ribbon buttons can call this too). */
  indent(direction: 1 | -1): Command;
  canOutdent(state: EditorState): boolean;
}

/** The range of the link the position is in. */
export function linkAround(state: EditorState, pos: number): { from: number; to: number; mark: Mark } | null {
  const type = state.schema.marks['link'];
  if (!type) return null;
  const $pos = state.doc.resolve(pos);
  const parent = $pos.parent;
  if (!parent.isTextblock) return null;
  const start = $pos.start();
  let found: { from: number; to: number; mark: Mark } | null = null;
  let run: { from: number; to: number; mark: Mark } | null = null;
  parent.forEach((node, offset) => {
    const mark = type.isInSet(node.marks);
    const from = start + offset;
    const to = from + node.nodeSize;
    if (mark && run && run.to === from && run.mark.eq(mark)) run.to = to;
    else run = mark ? { from, to, mark } : null;
    if (run && pos >= run.from && pos <= run.to) found = run;
  });
  return found;
}

const isRtl = ($pos: ResolvedPos, node: PMNode): boolean => {
  if (node.attrs['dir'] === 'rtl') return true;
  if (node.attrs['dir'] === 'ltr') return false;
  for (let depth = $pos.depth; depth >= 0; depth -= 1) {
    const styles = $pos.node(depth).attrs['emailStyles'] as Record<string, string> | null | undefined;
    if (styles?.['direction']) return styles['direction'] === 'rtl';
  }
  return false;
};

/**
 * Indent (`1`) or outdent (`-1`). A list item changes level. A left-to-right
 * paragraph moves its `indent` attribute, which the schema writes as
 * `margin-left`. A right-to-left paragraph is indented from its start side:
 * the schema has no attribute for that, so the indent is carried as the
 * `margin-right` of the paragraph's kept inline styles, which round-trips.
 */
export function directionalIndent(direction: 1 | -1): Command {
  return (state, dispatch) => {
    if (enclosingList(state)) return direction > 0 ? sinkItem(state, dispatch) : liftItem(state, dispatch);
    const tr = state.tr;
    let changed = false;
    state.doc.nodesBetween(state.selection.from, state.selection.to, (node, pos) => {
      if (!TEXT_BLOCKS.includes(node.type.name)) return true;
      const email = (node.attrs['emailStyles'] as Record<string, string> | null) ?? {};
      const attribute = Number(node.attrs['indent']) || 0;
      const rtl = isRtl(state.doc.resolve(pos), node);
      const rest = Object.fromEntries(Object.entries(email).filter(([property]) => property !== 'margin-left' && property !== 'margin-right'));
      const styles = (extra: Record<string, string>): Record<string, string> | null => {
        const next = { ...rest, ...extra };
        return Object.keys(next).length > 0 ? next : null;
      };
      if (!rtl) {
        const next = Math.max(0, Math.min(INDENT_MAX, attribute + direction));
        const carried = 'margin-left' in email;
        if (next === attribute && !(carried && direction < 0)) return false;
        const right = email['margin-right'];
        tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: next, emailStyles: styles(right === undefined ? {} : { 'margin-right': right }) });
        changed = true;
        return false;
      }
      const px = /^(\d+(?:\.\d+)?)px$/.exec(email['margin-right'] ?? '');
      // An indent made before this change sits in the `indent` attribute (the left side): read it, write it on the start side.
      const level = px ? Math.round(Number(px[1]) / INDENT_STEP) : attribute;
      const next = Math.max(0, Math.min(INDENT_MAX, level + direction));
      if (next === level && attribute === 0 && !('margin-left' in email)) return false;
      tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: 0, emailStyles: styles(next > 0 ? { 'margin-right': `${next * INDENT_STEP}px` } : {}) });
      changed = true;
      return false;
    });
    if (changed) dispatch?.(tr);
    return changed;
  };
}

/** The sibling blocks the selection covers: list items inside one list, else top-level blocks. */
function blockRun(state: EditorState): { depth: number; start: number; end: number; index: number; parent: PMNode; count: number } | null {
  const { $from, $to } = state.selection;
  let depth = -1;
  for (let d = $from.depth; d > 0; d -= 1) {
    if ($from.node(d).type.name === 'list_item' && d <= $to.depth && $from.node(d - 1) === $to.node(d - 1)) { depth = d; break; }
  }
  if (depth < 0) {
    depth = 1;
    // A wrapper that holds the whole message is not a block to move.
    while (depth < $from.depth && $from.node(depth).type.name === 'email_container') depth += 1;
  }
  if ($from.depth < depth || $to.depth < depth || $from.node(depth - 1) !== $to.node(depth - 1)) return null;
  const index = $from.index(depth - 1);
  return { depth, start: $from.before(depth), end: $to.after(depth), index, parent: $from.node(depth - 1), count: $to.index(depth - 1) - index + 1 };
}

function moveBlocks(direction: 1 | -1): Command {
  return (state, dispatch) => {
    const run = blockRun(state);
    if (!run) return false;
    const neighbourIndex = direction < 0 ? run.index - 1 : run.index + run.count;
    if (neighbourIndex < 0 || neighbourIndex >= run.parent.childCount) return false;
    if (!dispatch) return true;
    const neighbour = run.parent.child(neighbourIndex);
    const nodes: PMNode[] = [];
    for (let i = run.index; i < run.index + run.count; i += 1) nodes.push(run.parent.child(i));
    const tr = state.tr;
    if (direction < 0) tr.replaceWith(run.start - neighbour.nodeSize, run.end, [...nodes, neighbour]);
    else tr.replaceWith(run.start, run.end + neighbour.nodeSize, [neighbour, ...nodes]);
    const shift = direction * neighbour.nodeSize;
    tr.setSelection(TextSelection.create(tr.doc, state.selection.anchor + shift, state.selection.head + shift));
    dispatch(tr.scrollIntoView());
    return true;
  };
}

const duplicateBlocks: Command = (state, dispatch) => {
  const run = blockRun(state);
  if (!run) return false;
  if (dispatch) {
    const nodes: PMNode[] = [];
    for (let i = run.index; i < run.index + run.count; i += 1) nodes.push(run.parent.child(i));
    dispatch(state.tr.insert(run.end, nodes));
  }
  return true;
};

const insertRule: Command = (state, dispatch) => {
  const rule = state.schema.nodes['horizontal_rule'];
  const paragraph = state.schema.nodes['paragraph'];
  if (!rule || !paragraph) return false;
  const { $from } = state.selection;
  if ($from.depth < 1) return false;
  let depth = 1;
  while (depth < $from.depth && $from.node(depth).type.name === 'email_container') depth += 1;
  const at = $from.after(depth);
  if (dispatch) {
    const tr = state.tr.insert(at, rule.create());
    const after = at + 1;
    if (after >= tr.doc.resolve(after).end(depth - 1)) tr.insert(after, paragraph.create());
    tr.setSelection(TextSelection.near(tr.doc.resolve(after + 1)));
    dispatch(tr.scrollIntoView());
  }
  return true;
};

export function createPmShortcutCommands(options: PmShortcutOptions): PmShortcutCommands {
  const plainPaste = createPlainPasteFlag();
  const mark = (state: EditorState, name: string): MarkType | undefined => state.schema.marks[name];

  const style = (id: string): Command => (state, dispatch, view) => {
    const def = options.styleSet ? resolveStyle(options.styleSet(), [], id) : undefined;
    return def ? applyStyleDef(def)(state, dispatch, view) : paragraphStyle(id)(state, dispatch, view);
  };

  const highlight: Command = (state, dispatch) => {
    const type = mark(state, 'highlight');
    if (!type) return false;
    const { from, to, empty, $from } = state.selection;
    const on = empty ? !!type.isInSet(state.storedMarks ?? $from.marks()) : state.doc.rangeHasMark(from, to, type);
    return applyColor('highlight', on ? '' : (options.highlightColor?.() ?? DEFAULT_HIGHLIGHT))(state, dispatch);
  };

  const cycleCase: Command = (state, dispatch) => {
    const { from, to, empty } = state.selection;
    if (empty) return false;
    const mode = nextCase(state.doc.textBetween(from, to, '\n'));
    if (mode === null) return false;
    // `changeCase` replaces the text, which collapses the mapped selection: select the same range again.
    return changeCase(mode)(state, dispatch ? (tr) => dispatch(tr.setSelection(TextSelection.create(tr.doc, Math.min(from, tr.doc.content.size), Math.min(to, tr.doc.content.size)))) : undefined);
  };

  const removeLink: Command = (state, dispatch) => {
    const type = mark(state, 'link');
    if (!type) return false;
    const { from, to, empty } = state.selection;
    const range = empty ? linkAround(state, from) : state.doc.rangeHasMark(from, to, type) ? { from, to } : null;
    if (!range) return false;
    dispatch?.(state.tr.removeMark(range.from, range.to, type));
    return true;
  };

  function linkEdit(found: { from: number; to: number; mark: Mark }, caption: string): LinkEdit {
    const { from, to } = found;
    return {
      caption,
      href: String(found.mark.attrs['href'] ?? ''),
      title: String(found.mark.attrs['title'] ?? ''),
      newTab: found.mark.attrs['newTab'] === true,
      apply(next) {
        const state = options.state();
        const type = state?.schema.marks['link'];
        if (!state || !type) return;
        const made = type.create({ href: next.href, title: next.title === '' ? null : next.title, newTab: next.newTab });
        let tr = state.tr.removeMark(from, to, type);
        if (next.caption !== caption && next.caption !== '') {
          const kept = (state.doc.nodeAt(from)?.marks ?? []).filter((entry) => entry.type !== type);
          tr = tr.replaceWith(from, to, state.schema.text(next.caption, [...kept, made]));
        } else tr = tr.addMark(from, to, made);
        options.dispatch(tr);
      },
      remove() {
        const state = options.state();
        const type = state?.schema.marks['link'];
        if (state && type) options.dispatch(state.tr.removeMark(from, to, type));
      },
    };
  }

  const requestLink: Command = (state, dispatch) => {
    if (!options.ui) return false;
    if (dispatch) {
      const { from, to } = state.selection;
      const found = linkAround(state, from);
      options.ui.requestLink({ selectedText: state.doc.textBetween(from, to, ' '), ...(found ? { edit: linkEdit(found, state.doc.textBetween(found.from, found.to)) } : {}) });
    }
    return true;
  };

  const insertText = (text: () => string): Command => (state, dispatch) => {
    dispatch?.(state.tr.insertText(text()).scrollIntoView());
    return true;
  };

  /** Tab: the next cell; in the last cell a new row first (when the table may grow). */
  const nextCell: Command = (state, dispatch) => {
    if (goToNextCell(1)(state, dispatch)) return true;
    if (!selectedTable(state) || !addRowAfter(state)) return false;
    if (dispatch) {
      let grown: EditorState | undefined;
      addRowAfter(state, (tr) => { grown = state.apply(tr); dispatch(tr); });
      if (grown) goToNextCell(1)(grown, dispatch);
    }
    return true;
  };

  const act = (run: () => void, available = true): Command => (_state, dispatch) => {
    if (!available) return false;
    if (dispatch) run();
    return true;
  };

  const listStyle = (kind: ListKind): string => options.listStyle?.(kind) ?? DEFAULT_LIST_STYLE[kind];
  const toggle = (name: string): Command => (state, dispatch) => {
    const type = mark(state, name);
    return type ? toggleMark(type)(state, dispatch) : false;
  };

  function command(id: CommandId): Command | null {
    const heading = /^block\.heading([1-6])$/.exec(id);
    if (heading) return style(`heading${heading[1]}`);
    const align = /^align\.(left|center|right|justify)$/.exec(id);
    if (align) return setAlignment(align[1]!);
    if (id.startsWith('tidy.')) return act(() => { options.tidy?.(id); }, options.tidy !== undefined);
    switch (id) {
      case 'format.bold': return toggle('strong');
      case 'format.italic': return toggle('em');
      case 'format.underline': return toggle('underline');
      case 'format.strike': return toggle('strikethrough');
      case 'format.code': return toggle('code');
      case 'format.subscript': return toggleEffect('subscript');
      case 'format.superscript': return toggleEffect('superscript');
      case 'format.clear': return clearFormatting('all');
      case 'format.size.grow': return stepFontSizeCommand(1);
      case 'format.size.shrink': return stepFontSizeCommand(-1);
      case 'format.size.growFine': return stepFontSizeCommand(1, true);
      case 'format.size.shrinkFine': return stepFontSizeCommand(-1, true);
      case 'format.font.dialog': return act(() => options.ui?.openFontDialog(), options.ui !== undefined);
      case 'format.highlight': return highlight;
      case 'format.case.cycle': return cycleCase;
      case 'block.normal': return style('normal');
      case 'block.quote': return paragraphStyle('quote');
      case 'block.code': return paragraphStyle('code');
      case 'list.bullet': return applyListStyle('bullet', listStyle('bullet'));
      case 'list.number': return applyListStyle('ordered', listStyle('ordered'));
      case 'list.check': return applyListStyle('bullet', 'check');
      case 'block.indent': return directionalIndent(1);
      case 'block.outdent': return directionalIndent(-1);
      case 'block.moveUp': return moveBlocks(-1);
      case 'block.moveDown': return moveBlocks(1);
      case 'block.duplicate': return duplicateBlocks;
      case 'insert.rule': return insertRule;
      case 'insert.link': return requestLink;
      case 'link.remove': return removeLink;
      case 'paste.plain': return act(() => plainPaste.arm());
      case 'paste.merge': return act(() => options.paste?.('merge'), options.paste !== undefined);
      case 'insert.dateTime': return insertText(() => options.ui?.dateTimeText() ?? formatDateTime(options.now?.() ?? new Date(), { dateStyle: 'long', timeStyle: 'short' }));
      case 'insert.nbsp': return insertText(() => '\u00a0');
      case 'edit.findReplace': return act(() => options.ui?.openFindReplace(), options.ui !== undefined);
      case 'edit.undo': return undo;
      case 'edit.redo': return redo;
      case 'table.nextCell': return nextCell;
      case 'table.previousCell': return goToNextCell(-1);
      default: return null;
    }
  }

  const execute = (id: CommandId, run: boolean): boolean => {
    const state = options.state();
    const found = command(id);
    if (!state || !found) return false;
    return found(state, run ? options.dispatch : undefined);
  };

  return {
    mode: 'rich',
    plainPaste,
    indent: directionalIndent,
    canOutdent: (state) => directionalIndent(-1)(state),
    composing: () => options.composing?.() ?? false,
    inContext(context: BindingContext) {
      const state = options.state();
      if (!state) return false;
      return context === 'listItem' ? enclosingList(state) !== null : selectedTable(state) !== null;
    },
    can: (id) => execute(id, false),
    run: (id) => execute(id, true),
  };
}
