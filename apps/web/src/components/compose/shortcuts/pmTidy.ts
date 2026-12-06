// Tidy for the ProseMirror editor (t127 §5.4). Scope: the selection, or the
// user's own text when nothing is selected. Never code, and never a region the
// editor names as protected (the quoted original, the signature). One run is one
// transaction, so one undo step.

import type { Node as PMNode } from 'prosemirror-model';
import type { EditorState, Transaction } from 'prosemirror-state';
import { isTidyCommand, noCounts, tidyQuotes, tidyReport, tidySpaces, tidySteps, tidyTotal, type TidyCounts } from './tidy.ts';
import type { CommandId } from './types.ts';

export interface PmTidyOptions {
  state: () => EditorState | undefined;
  dispatch: (tr: Transaction) => void;
  lang?: () => string | undefined;
  typography?: () => boolean;
  report?: (message: string) => void;
  /**
   * Whether a position is in the quoted original or the signature. Without it
   * every blockquote is left alone: the document has no mark that tells a
   * quoted original from a quote the user made.
   */
  protect?: (state: EditorState, pos: number) => boolean;
}

const FONT_MARKS = ['fontFamily', 'fontSize', 'textColor'];
const PASTED_MARKS = [...FONT_MARKS, 'highlight'];
const PASTED_STYLES = ['font-family', 'font-size', 'color', 'background-color', 'line-height'];

export function createPmTidy(options: PmTidyOptions): (id: CommandId) => boolean {
  return (id) => {
    const state = options.state();
    if (!state || !isTidyCommand(id)) return false;
    const { from, to, empty } = state.selection;
    const start = empty ? 0 : from;
    const end = empty ? state.doc.content.size : to;
    const lang = options.lang?.();
    const counts: TidyCounts = noCounts();
    const tr = state.tr;
    const protectedAt = (pos: number): boolean => {
      if (options.protect) return options.protect(state, pos);
      const $pos = state.doc.resolve(pos);
      for (let depth = $pos.depth; depth > 0; depth -= 1) if ($pos.node(depth).type.name === 'blockquote') return true;
      return false;
    };
    /** Text runs in scope, last first, so replacing one does not move the others. */
    const runs = (): { node: PMNode; pos: number; last: boolean }[] => {
      const found: { node: PMNode; pos: number; last: boolean }[] = [];
      tr.doc.nodesBetween(Math.min(start, tr.doc.content.size), Math.min(end, tr.doc.content.size), (node, pos, parent, index) => {
        if (node.type.spec.code) return false;
        if (!node.isText) return true;
        if (node.marks.some((mark) => mark.type.name === 'code') || protectedAt(Math.min(pos, state.doc.content.size))) return false;
        found.push({ node, pos, last: parent !== null && index === parent.childCount - 1 });
        return false;
      });
      return found.reverse();
    };
    const rewrite = (change: (text: string, last: boolean) => { text: string; changes: number }, tally: 'spaces' | 'quotes'): void => {
      for (const { node, pos, last } of runs()) {
        // Only the part of the run inside the selection.
        const a = Math.max(pos, start);
        const b = Math.min(pos + node.nodeSize, end);
        if (b <= a) continue;
        const source = node.text!.slice(a - pos, b - pos);
        const result = change(source, last && b === pos + node.nodeSize);
        if (result.text === source) continue;
        if (result.text === '') tr.delete(a, b);
        else tr.replaceWith(a, b, state.schema.text(result.text, node.marks));
        counts[tally] += result.changes;
      }
    };

    for (const step of tidySteps(id, options.typography?.() ?? false)) {
      if (step === 'spaces') rewrite((text, last) => tidySpaces(text, { lang, trimEnd: last }), 'spaces');
      else if (step === 'curl' || step === 'straighten') rewrite((text) => tidyQuotes(text, step, lang), 'quotes');
      else if (step === 'emptyParagraphs') {
        // Top-level runs of empty paragraphs: keep one. With a selection, a run at its edge goes entirely.
        const doc = tr.doc;
        const limit = Math.min(end, doc.content.size);
        const blocks: { from: number; to: number; blank: boolean; inside: boolean; name: string }[] = [];
        doc.forEach((node, offset) => {
          blocks.push({ from: offset, to: offset + node.nodeSize, blank: node.type.name === 'paragraph' && node.content.size === 0, inside: offset < limit && offset + node.nodeSize > start, name: node.type.name });
        });
        const guards = (block: { from: number; name: string } | undefined): boolean => {
          if (!block) return false;
          // The spacing in front of a quoted original or a signature belongs to it.
          return options.protect ? options.protect(state, Math.min(block.from + 1, state.doc.content.size)) : block.name === 'blockquote';
        };
        const removals: [number, number][] = [];
        for (let index = 0; index < blocks.length; index += 1) {
          if (!blocks[index]!.blank || !blocks[index]!.inside) continue;
          let last = index;
          while (blocks[last + 1]?.blank && blocks[last + 1]!.inside) last += 1;
          const before = blocks[index - 1];
          const after = blocks[last + 1];
          const edge = !empty && (!before || !before.inside || !after || !after.inside);
          const keep = guards(after) ? last - index + 1 : edge ? 0 : 1;
          for (let at = index + keep; at <= last; at += 1) removals.push([blocks[at]!.from, blocks[at]!.to]);
          index = last;
        }
        // Never leave the document without a block.
        let left = blocks.length;
        for (const [a, b] of removals.reverse()) {
          if (left <= 1) break;
          tr.delete(a, b);
          left -= 1;
          counts.emptyParagraphs += 1;
        }
      } else {
        const marks = step === 'matchFont' ? FONT_MARKS : PASTED_MARKS;
        const a = Math.min(start, tr.doc.content.size);
        const b = Math.min(end, tr.doc.content.size);
        for (const name of marks) {
          const type = state.schema.marks[name];
          if (type && tr.doc.rangeHasMark(a, b, type)) { tr.removeMark(a, b, type); counts.formats += 1; }
        }
        if (step === 'cleanPasted') {
          tr.doc.nodesBetween(a, b, (node, pos) => {
            const email = node.attrs['emailStyles'] as Record<string, string> | null | undefined;
            if (!node.isTextblock || !email || !PASTED_STYLES.some((property) => property in email)) return true;
            const kept = Object.fromEntries(Object.entries(email).filter(([property]) => !PASTED_STYLES.includes(property)));
            tr.setNodeMarkup(pos, undefined, { ...node.attrs, emailStyles: Object.keys(kept).length > 0 ? kept : null });
            counts.formats += 1;
            return false;
          });
        }
      }
    }
    if (tidyTotal(counts) > 0 && tr.docChanged) options.dispatch(tr);
    options.report?.(tidyReport(counts));
    return true;
  };
}
