// Autoformat adapter for the native HTML editor (t127-e2, plan §5.2, §5.3).
//
// `beforeinput` decides: for a typed character outside the trigger set it does
// nothing at all; for a trigger it reads the text of the current block before
// the caret once (at most 256 characters) and asks the rule engine. The `input`
// event that follows applies the edit, after the editor's own `input` listener
// has recorded the literal text as a history step, and commits once, so one
// Ctrl+Z gives the literal text back. One Backspace right after a conversion
// does the same through `revert`.
//
// Never converted: paste, drop, spell-check replacement, composition text, and
// anything typed while an input method is composing.

import { CHECKED_ATTRIBUTE, LIST_ATTRIBUTE } from '../../listMarkers.ts';
import type { NativeFormat } from '../../nativeFormatCommands.ts';
import type { NativeHtmlCommands } from '../../nativeHtmlCommands.ts';
import { resolveStyle, type StyleSet } from '../../styleModel.ts';
import { isQuotedOriginal } from '../shared.ts';
import { AUTOFORMAT_WINDOW, autoformat, isAutoformatTrigger, type AutoformatEdit, type AutoformatFamilies, type AutoformatInput, type InlineMark } from './rules.ts';

const LEAF = 'p,div,li,blockquote,pre,h1,h2,h3,h4,h5,h6,td,th';
const CARET = 'data-mw-native-caret';
// `SIGNATURE_ATTR` of signatureRegion.ts, not imported: that module loads the ProseMirror schema.
const SIGNATURE_ATTR = 'data-mw-signature';
const MARK_TAG: Readonly<Record<InlineMark, string>> = { bold: 'b', italic: 'i', code: 'code', strike: 's' };

export interface NativeAutoformatOptions<Bookmark = unknown> {
  commands: NativeHtmlCommands;
  format: NativeFormat;
  families: () => AutoformatFamilies;
  /** Language of the text being written, for quotes. */
  lang?: () => string | undefined;
  styleSet?: () => StyleSet;
  /** True between `compositionstart` and `compositionend`. */
  composing?: () => boolean;
  /** The editor's caret bookmark; taken after the literal character, before the conversion. */
  bookmark?: () => Bookmark | null;
  /** Step the history back once and restore `bookmark` (the editor's `moveHistory(-1)` + `restoreBookmark`). */
  revert?: (bookmark: Bookmark | null) => void;
  /** Counts the reads of block text, for the cost test. */
  onRead?: (characters: number) => void;
}

export interface NativeAutoformat<Bookmark = unknown> {
  detach(): void;
  /** The bookmark of the literal text when the last history step is a conversion nothing followed; else null. */
  pendingRevert(): Bookmark | null;
}

/** A run of `before`: `start` is its offset in `before`, `nodeStart` its offset in the text node. */
interface Segment { node: Text; start: number; nodeStart: number; length: number }
interface Piece { node: Text; nodeStart: number; length: number }
interface Pending {
  edit: AutoformatEdit;
  typed: string;
  block: HTMLElement;
  before: string;
  segments: Segment[];
  caret: Node;
}

const elementOf = (node: Node | null): Element | null => (node?.nodeType === 1 ? (node as Element) : (node?.parentElement ?? null));

export function attachNativeAutoformat<Bookmark = unknown>(doc: Document, options: NativeAutoformatOptions<Bookmark>): NativeAutoformat<Bookmark> {
  const { commands, format } = options;
  let pending: Pending | null = null;
  let reverting: { bookmark: Bookmark | null; node: Node | null; offset: number } | null = null;

  const host = (): HTMLElement | undefined => commands.host();

  /** The one read of a trigger: the block's text before the caret, newest first, cut at the window. */
  function read(typed: string): { input: AutoformatInput; block: HTMLElement; segments: Segment[]; caret: Node } | null {
    const root = host();
    const selection = doc.getSelection();
    if (!root || !selection || !selection.isCollapsed || !selection.anchorNode || !root.contains(selection.anchorNode)) return null;
    const anchor = selection.anchorNode;
    const block = elementOf(anchor)?.closest<HTMLElement>(LEAF);
    if (!block || block === root || !root.contains(block)) return null;
    const pieces: (Piece | null)[] = [];
    let before = '';
    let complete = true;
    const walker = doc.createTreeWalker(block, 5);
    if (anchor.nodeType === 3) {
      const text = anchor as Text;
      const slice = text.data.slice(Math.max(0, selection.anchorOffset - AUTOFORMAT_WINDOW), selection.anchorOffset);
      before = slice;
      pieces.push({ node: text, nodeStart: selection.anchorOffset - slice.length, length: slice.length });
      if (slice.length < selection.anchorOffset) complete = false;
      walker.currentNode = text;
    } else {
      // The caret sits between child nodes: start before the child at the caret.
      const next = anchor.childNodes[selection.anchorOffset];
      if (next) walker.currentNode = next;
      else {
        let last: Node = anchor;
        while (last.lastChild) last = last.lastChild;
        walker.currentNode = last;
        if (last !== anchor && last.nodeType === 3) {
          const text = last as Text;
          const slice = text.data.slice(-AUTOFORMAT_WINDOW);
          before = slice;
          pieces.push({ node: text, nodeStart: text.length - slice.length, length: slice.length });
          if (slice.length < text.length) complete = false;
        } else if (last !== anchor && (last as Element).tagName === 'BR' && last.previousSibling) {
          before = '\n';
          pieces.push(null);
        }
      }
    }
    while (complete && before.length < AUTOFORMAT_WINDOW) {
      const node = walker.previousNode();
      if (!node || node === block) break;
      if (node.nodeType === 3) {
        const text = node as Text;
        const room = AUTOFORMAT_WINDOW - before.length;
        const slice = text.data.slice(Math.max(0, text.length - room));
        before = slice + before;
        pieces.unshift({ node: text, nodeStart: text.length - slice.length, length: slice.length });
        if (slice.length < text.length) complete = false;
      } else if ((node as Element).tagName === 'BR') {
        before = `\n${before}`;
        pieces.unshift(null);
      }
    }
    // A full window may have more text in front of it: it does not start the block.
    if (before.length >= AUTOFORMAT_WINDOW) complete = false;
    options.onRead?.(before.length);
    // Offsets of the segments in `before`.
    const segments: Segment[] = [];
    let at = 0;
    for (const piece of pieces) {
      if (piece === null) { at += 1; continue; }
      segments.push({ node: piece.node, start: at, nodeStart: piece.nodeStart, length: piece.length });
      at += piece.length;
    }
    const element = elementOf(anchor)!;
    const item = block.tagName === 'LI' ? block : null;
    const list = item?.parentElement ?? null;
    let atBlockEnd = false;
    if (typed === 'Enter') {
      const rest = doc.createRange();
      rest.selectNodeContents(block);
      rest.setStart(anchor, selection.anchorOffset);
      atBlockEnd = rest.toString().replace(/\u200b/g, '') === '';
    }
    const input: AutoformatInput = {
      before,
      typed,
      atBlockStart: complete,
      atBlockEnd,
      inCode: element.closest('code,pre') !== null,
      inLink: element.closest('a') !== null,
      list: list === null ? null : list.getAttribute(LIST_ATTRIBUTE) === 'check' ? 'check' : list.tagName === 'OL' ? 'ordered' : 'bullet',
      inQuote: element.closest('blockquote') !== null,
      paragraph: block.tagName === 'P' || block.tagName === 'DIV' || block.tagName === 'LI',
      lang: options.lang?.(),
      families: options.families(),
    };
    return { input, block, segments, caret: anchor };
  }

  function onBeforeInput(event: Event): void {
    pending = null;
    reverting = null;
    const input = event as InputEvent;
    if (input.isComposing || options.composing?.()) return;
    let typed: string;
    if (input.inputType === 'insertText' && typeof input.data === 'string' && input.data.length === 1) typed = input.data;
    else if (input.inputType === 'insertParagraph') typed = 'Enter';
    else return;
    // The whole cost of a character that is not a trigger.
    if (!isAutoformatTrigger(typed)) return;
    const context = read(typed);
    if (!context) return;
    const edit = autoformat(context.input);
    if (edit) pending = { edit, typed, block: context.block, before: context.input.before, segments: context.segments, caret: context.caret };
  }

  /** The DOM point of an offset of the literal text, from the segments read before the input. */
  function point(job: Pending, offset: number, typedAt: [Text, number] | null, bias: 'start' | 'end' = 'end'): [Text, number] | null {
    if (offset >= job.before.length && typedAt) return [typedAt[0], typedAt[1] + (offset - job.before.length)];
    // At the seam of two runs, `start` takes the beginning of the later one, `end` the end of the earlier one.
    for (const segment of job.segments) {
      const last = segment.start + segment.length;
      if (offset >= segment.start && (bias === 'start' ? offset < last : offset <= last)) return [segment.node, segment.nodeStart + (offset - segment.start)];
    }
    return null;
  }

  function setCaret(node: Node, offset: number): void {
    const range = doc.createRange();
    range.setStart(node, offset);
    range.collapse(true);
    commands.setRange(range);
  }

  /** Put the caret after `element` in a pending span, so what is typed next is not inside it. */
  function caretAfter(element: Element): void {
    const next = element.nextSibling;
    if (next && next.nodeType === 3 && (next as Text).length > 0) { setCaret(next, 0); return; }
    const span = doc.createElement('span');
    span.setAttribute(CARET, 'true');
    span.textContent = '\u200b';
    element.after(span);
    setCaret(span.firstChild!, 1);
  }

  function stripStart(block: HTMLElement, count: number): boolean {
    const walker = doc.createTreeWalker(block, 4);
    let left = count;
    let node: Node | null;
    while (left > 0 && (node = walker.nextNode())) {
      const text = node as Text;
      const take = Math.min(left, text.length);
      text.deleteData(0, take);
      left -= take;
    }
    if (left > 0) return false;
    if ((block.textContent ?? '') === '' && !block.querySelector('br,img,hr')) block.append(doc.createElement('br'));
    return true;
  }

  function caretAtStart(block: HTMLElement): void {
    const range = doc.createRange();
    range.selectNodeContents(block);
    range.collapse(true);
    commands.setRange(range);
  }

  function makeList(job: Pending, edit: Extract<AutoformatEdit, { kind: 'block' }>): boolean {
    const block = job.block;
    const check = edit.block === 'check';
    if (block.tagName === 'LI') {
      // `[ ] ` in a bullet item: the list becomes a checklist.
      const list = block.parentElement;
      if (!check || !list || list.tagName !== 'UL') return false;
      list.setAttribute(LIST_ATTRIBUTE, 'check');
      list.style.removeProperty('list-style-type');
      if (list.getAttribute('style') === '') list.removeAttribute('style');
      for (const item of Array.from(list.children)) if (item.tagName === 'LI' && !item.hasAttribute(CHECKED_ATTRIBUTE)) item.setAttribute(CHECKED_ATTRIBUTE, 'false');
      block.setAttribute(CHECKED_ATTRIBUTE, edit.block === 'check' && edit.checked ? 'true' : 'false');
      caretAtStart(block);
      commands.commit();
      return true;
    }
    const list = doc.createElement(edit.block === 'ordered' ? 'ol' : 'ul');
    if (edit.block === 'ordered' && edit.start !== 1) list.setAttribute('start', String(edit.start));
    if (check) list.setAttribute(LIST_ATTRIBUTE, 'check');
    const item = doc.createElement('li');
    if (edit.block === 'check') item.setAttribute(CHECKED_ATTRIBUTE, edit.checked ? 'true' : 'false');
    while (block.firstChild) item.append(block.firstChild);
    list.append(item);
    block.replaceWith(list);
    caretAtStart(item);
    commands.commit();
    return true;
  }

  function apply(job: Pending): boolean {
    const root = host();
    const selection = doc.getSelection();
    if (!root || !selection || !selection.isCollapsed || !selection.anchorNode) return false;
    const { edit } = job;
    const style = (id: string): boolean => {
      const def = resolveStyle(options.styleSet?.() ?? 'default', [], id);
      return def ? format.applyStyle(def) : false;
    };
    if (edit.kind === 'replaceBlock') {
      // Enter split the paragraph: `job.block` is the marker paragraph, the caret is in the new one.
      const fresh = elementOf(selection.anchorNode)?.closest<HTMLElement>(LEAF);
      if (!job.block.isConnected || !fresh || fresh === job.block || (job.block.textContent ?? '').replace(/\u200b/g, '') !== job.before) return false;
      if (edit.block === 'rule') {
        job.block.replaceWith(doc.createElement('hr'));
        caretAtStart(fresh);
        commands.commit();
        return true;
      }
      job.block.remove();
      caretAtStart(fresh);
      return style('code');
    }
    // Where the typed character landed. A space at the end of a block may arrive as a no-break space.
    let typedAt: [Text, number] | null = null;
    if (job.typed !== 'Enter') {
      const anchor = selection.anchorNode;
      const offset = selection.anchorOffset - 1;
      if (anchor.nodeType !== 3 || offset < 0) return false;
      const landed = (anchor as Text).data[offset];
      if (landed !== job.typed && !(job.typed === ' ' && landed === '\u00a0')) return false;
      if (job.caret.nodeType === 3 && job.caret !== anchor) return false;
      typedAt = [anchor as Text, offset];
    }
    if (edit.kind === 'block') {
      if (!job.block.isConnected || !stripStart(job.block, edit.strip)) return false;
      caretAtStart(job.block);
      if (edit.block === 'heading') return style(`heading${edit.level}`);
      if (edit.block === 'quote') return style('quote');
      return makeList(job, edit);
    }
    if (edit.kind === 'link') {
      const from = point(job, edit.from, typedAt, 'start');
      const to = point(job, edit.to, typedAt);
      // An address that runs through formatting is left as typed.
      if (!from || !to || from[0] !== to[0] || !from[0].isConnected || from[0].data.slice(from[1], to[1]) !== job.before.slice(edit.from, edit.to)) return false;
      const caretNode = selection.anchorNode;
      const caretOffset = selection.anchorOffset;
      const sameNode = caretNode === from[0];
      const range = doc.createRange();
      range.setStart(from[0], from[1]);
      range.setEnd(to[0], to[1]);
      const anchor = doc.createElement('a');
      anchor.setAttribute('href', edit.href);
      range.surroundContents(anchor);
      // The text after the link is a new text node; the caret keeps its distance from the link's end.
      if (sameNode && anchor.nextSibling) setCaret(anchor.nextSibling, caretOffset - to[1]);
      else setCaret(caretNode, caretOffset);
      commands.commit();
      return true;
    }
    if (edit.kind === 'text') {
      const from = point(job, edit.from, typedAt, 'start');
      const to = point(job, edit.to, typedAt);
      if (!from || !to || !typedAt || from[0] !== to[0] || from[0] !== typedAt[0]) return false;
      from[0].replaceData(from[1], to[1] - from[1], edit.text);
      setCaret(typedAt[0], typedAt[1] + 1 - (to[1] - from[1]) + edit.text.length);
      commands.commit();
      return true;
    }
    // A mark: the markers go, the text between them is wrapped.
    const open = point(job, edit.from, typedAt, 'start');
    const close = point(job, edit.to - edit.marker, typedAt);
    const end = point(job, edit.to, typedAt);
    if (!open || !close || !end || close[0] !== end[0]) return false;
    // Closing marker first, so the opening offsets stay valid.
    close[0].deleteData(close[1], edit.marker);
    open[0].deleteData(open[1], edit.marker);
    const closeOffset = close[0] === open[0] ? close[1] - edit.marker : close[1];
    const inner = doc.createRange();
    inner.setStart(open[0], open[1]);
    inner.setEnd(close[0], closeOffset);
    const tag = MARK_TAG[edit.mark];
    const wrappers: HTMLElement[] = [];
    if (open[0] === close[0]) {
      const wrapper = doc.createElement(tag);
      inner.surroundContents(wrapper);
      wrappers.push(wrapper);
    } else {
      // The text runs through other formatting: wrap each text run on its own.
      const walker = doc.createTreeWalker(job.block, 4);
      const runs: [Text, number, number][] = [];
      let node: Node | null;
      while ((node = walker.nextNode())) {
        if (!inner.intersectsNode(node)) continue;
        const text = node as Text;
        const start = text === open[0] ? open[1] : 0;
        const stop = text === close[0] ? closeOffset : text.length;
        if (stop > start) runs.push([text, start, stop]);
      }
      for (const [text, start, stop] of runs.reverse()) {
        const piece = doc.createRange();
        piece.setStart(text, start);
        piece.setEnd(text, stop);
        const wrapper = doc.createElement(tag);
        piece.surroundContents(wrapper);
        wrappers.unshift(wrapper);
      }
    }
    if (wrappers.length === 0) return false;
    caretAfter(wrappers[wrappers.length - 1]!);
    commands.commit();
    return true;
  }

  function onInput(): void {
    const job = pending;
    pending = null;
    if (!job) return;
    // The literal text is the editor's last history step; the bookmark belongs to it.
    const bookmark = options.bookmark?.() ?? null;
    const block = job.block;
    // A quoted original is never restructured.
    const quote = block.closest('blockquote');
    const structural = job.edit.kind === 'block' || job.edit.kind === 'replaceBlock';
    // Block rules never restructure a quoted original or a signature.
    if (structural && ((quote && isQuotedOriginal(quote)) || block.closest(`[${SIGNATURE_ATTR}]`))) return;
    if (!apply(job)) return;
    const selection = doc.getSelection();
    reverting = { bookmark, node: selection?.anchorNode ?? null, offset: selection?.anchorOffset ?? 0 };
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (!reverting || event.key !== 'Backspace' || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.isComposing || event.defaultPrevented) return;
    const selection = doc.getSelection();
    const state = reverting;
    reverting = null;
    // Only right after the conversion: the caret has not moved.
    if (!options.revert || !selection || !selection.isCollapsed || selection.anchorNode !== state.node || selection.anchorOffset !== state.offset) return;
    event.preventDefault();
    options.revert(state.bookmark);
  }

  doc.addEventListener('beforeinput', onBeforeInput);
  doc.addEventListener('input', onInput);
  doc.addEventListener('keydown', onKeyDown);
  return {
    detach() {
      doc.removeEventListener('beforeinput', onBeforeInput);
      doc.removeEventListener('input', onInput);
      doc.removeEventListener('keydown', onKeyDown);
    },
    pendingRevert: () => reverting?.bookmark ?? null,
  };
}
