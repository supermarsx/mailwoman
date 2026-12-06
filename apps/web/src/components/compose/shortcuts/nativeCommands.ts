// `EditorCommands` for the native HTML editor (t127-e2): each compose command
// over `NativeHtmlCommands` and `NativeFormat`, the objects the ribbon already
// uses, so a key and its button leave the same markup and the same undo step.
// Operations those objects lack (inline code, strikethrough, highlight toggle,
// moving and duplicating blocks, table cell moves, link removal, direction-aware
// indent) are written here over the DOM range API. No tag or attribute is
// produced that the editor does not already emit (plan §2.4).

import { formatDateTime } from '../../../i18n/format.ts';
import { DEFAULT_LIST_STYLE, INDENT_MAX, INDENT_STEP, type ListKind, type PasteMode } from '../formatModel.ts';
import type { LinkEdit } from '../insert/linkEdit.ts';
import type { NativeFormat } from '../nativeFormatCommands.ts';
import type { NativeHtmlCommands } from '../nativeHtmlCommands.ts';
import { resolveStyle, type StyleSet } from '../styleModel.ts';
import { blockDirection, createPlainPasteFlag, isQuotedOriginal, nextCase, type PlainPasteFlag } from './shared.ts';
import type { BindingContext, CommandId, EditorCommands, EditorShortcutUi } from './types.ts';

const LEAF = 'p,div,li,blockquote,pre,h1,h2,h3,h4,h5,h6,td,th';
const CARET = 'data-mw-native-caret';
export const DEFAULT_HIGHLIGHT = '#ffff00';

export interface NativeShortcutOptions {
  commands: NativeHtmlCommands;
  format: NativeFormat;
  /** Dialogs, the find bar and the status line. Without it the commands that need them cannot run. */
  ui?: EditorShortcutUi;
  /** The editor's own snapshot history. */
  history?: { move(direction: -1 | 1): void };
  /** Paste through the clipboard API in a paste mode (the ribbon's Paste menu path). */
  paste?: (mode: PasteMode) => void;
  styleSet?: () => StyleSet;
  /** The list type the list buttons last used. */
  listStyle?: (kind: ListKind) => string;
  highlightColor?: () => string;
  /** True between `compositionstart` and `compositionend`. */
  composing?: () => boolean;
  /** The Tidy commands (supplied by `nativeTidy.ts`). */
  tidy?: (id: CommandId) => boolean;
  now?: () => Date;
}

export interface NativeShortcutCommands extends EditorCommands {
  readonly plainPaste: PlainPasteFlag;
  /** Indent or outdent following each paragraph's direction (the ribbon buttons can call this too). */
  indent(direction: 1 | -1): boolean;
  canOutdent(): boolean;
}

type Point = [Node, number];

export function createNativeShortcutCommands(options: NativeShortcutOptions): NativeShortcutCommands {
  const { commands, format } = options;
  const plainPaste = createPlainPasteFlag();
  const root = (): HTMLElement | undefined => commands.host();
  const inside = (element: Element | null | undefined): element is HTMLElement => {
    const host = root();
    return !!element && !!host && element !== host && host.contains(element);
  };
  const closest = (selector: string): HTMLElement | null => {
    const found = commands.current()?.closest(selector);
    return inside(found) ? found : null;
  };
  const savedRange = (): Range | null => {
    const host = root();
    const range = commands.range();
    return host && range && host.contains(range.commonAncestorContainer) ? range : null;
  };

  /** Run a DOM change and put the selection back on the same nodes (moving a node resets live ranges). */
  function keepingSelection(change: () => void): void {
    const range = savedRange();
    const start: Point | null = range ? [range.startContainer, range.startOffset] : null;
    const end: Point | null = range ? [range.endContainer, range.endOffset] : null;
    change();
    const host = root();
    if (!host || !start || !end || !host.contains(start[0]) || !host.contains(end[0])) return;
    const next = host.ownerDocument.createRange();
    const clamp = ([node, offset]: Point): Point => [node, Math.min(offset, node.nodeType === 3 ? (node as Text).length : node.childNodes.length)];
    next.setStart(...clamp(start));
    next.setEnd(...clamp(end));
    commands.setRange(next);
  }

  // ---- blocks ------------------------------------------------------------

  /** The leaf blocks the selection touches. */
  function blocks(): HTMLElement[] {
    const host = root();
    const range = savedRange();
    if (!host || !range) return [];
    if (range.collapsed) {
      const block = closest(LEAF);
      return block ? [block] : [];
    }
    return Array.from(host.querySelectorAll<HTMLElement>(LEAF)).filter((block) => range.intersectsNode(block) && !Array.from(block.querySelectorAll(LEAF)).some((child) => range.intersectsNode(child)));
  }

  /** The element whose children are the message's top-level blocks: the editor, or the sanitizer's transparent wrapper. */
  function flowRoot(): HTMLElement | undefined {
    let flow = root();
    for (;;) {
      const only: Element | null | undefined = flow?.children.length === 1 ? flow.firstElementChild : null;
      // No `instanceof`: the editor's nodes belong to the frame's realm.
      if (only && only.classList.contains('mw-email-body')) flow = only as HTMLElement;
      else return flow;
    }
  }

  /** What "move paragraph" moves for a node: its list item, else its top-level block. */
  function unitOf(node: Node | null): HTMLElement | null {
    const flow = flowRoot();
    let element = node?.nodeType === 1 ? (node as Element) : (node?.parentElement ?? null);
    if (!flow || !element || !flow.contains(element) || element === flow) return null;
    const item = element.closest('li');
    if (item && flow.contains(item)) return item as HTMLElement;
    while (element.parentElement && element.parentElement !== flow) element = element.parentElement;
    return element as HTMLElement;
  }

  /** The first and last unit of the selection when they are siblings. */
  function units(): [HTMLElement, HTMLElement] | null {
    const range = savedRange();
    if (!range) return null;
    const first = unitOf(range.startContainer === flowRoot() ? (range.startContainer.childNodes[range.startOffset] ?? null) : range.startContainer);
    const last = range.collapsed ? first : unitOf(range.endContainer);
    return first && last && first.parentElement === last.parentElement ? [first, last] : null;
  }

  function move(direction: 1 | -1, run: boolean): boolean {
    const found = units();
    if (!found) return false;
    const [first, last] = found;
    const neighbour = direction < 0 ? first.previousElementSibling : last.nextElementSibling;
    if (!neighbour) return false;
    if (!run) return true;
    // The neighbour moves to the other side: the selected nodes stay where they are, and so does the selection.
    keepingSelection(() => {
      if (direction < 0) last.after(neighbour);
      else first.before(neighbour);
    });
    commands.commit();
    return true;
  }

  function duplicate(run: boolean): boolean {
    const found = units();
    // An inline image keeps its Content-ID in a map keyed by the element: a clone would be sent without it.
    if (!found || found.some((unit) => unit.querySelector('img') !== null)) return false;
    if (!run) return true;
    const [first, last] = found;
    const copies: Node[] = [];
    for (let node: Element | null = first; node; node = node === last ? null : node.nextElementSibling) {
      const copy = node.cloneNode(true) as Element;
      for (const caret of Array.from(copy.querySelectorAll(`[${CARET}]`))) caret.removeAttribute(CARET);
      copies.push(copy);
    }
    keepingSelection(() => last.after(...copies));
    commands.commit();
    return true;
  }

  // ---- indent (direction aware) --------------------------------------------

  const startSide = (block: HTMLElement): 'margin-left' | 'margin-right' => (blockDirection(block) === 'rtl' ? 'margin-right' : 'margin-left');

  function indent(direction: 1 | -1): boolean {
    const touched = blocks();
    // Left-to-right text and list items: the editor's own path.
    if (touched.every((block) => block.tagName === 'LI' || startSide(block) === 'margin-left')) return format.indent(direction);
    let changed = false;
    const items = touched.filter((block) => block.tagName === 'LI');
    keepingSelection(() => {
      for (const item of direction > 0 ? items : [...items].reverse()) {
        if (direction > 0) changed = format.sinkItem(item) || changed;
        else if (item.parentElement?.matches('ul,ol')) { format.outdentItem(item); changed = true; }
      }
      for (const block of touched) {
        if (block.tagName === 'LI') continue;
        const side = startSide(block);
        const other = side === 'margin-right' ? 'margin-left' : 'margin-right';
        // A right-to-left paragraph indented before this change carries its indent on the left: read it, write it on the start side.
        const legacy = side === 'margin-right' && !block.style.getPropertyValue(side) ? block.style.getPropertyValue(other) : '';
        const level = Math.round((parseFloat(block.style.getPropertyValue(side) || legacy) || 0) / INDENT_STEP);
        const next = Math.max(0, Math.min(INDENT_MAX, level + direction));
        if (next === level && legacy === '') continue;
        if (legacy !== '') block.style.removeProperty(other);
        if (next === 0) block.style.removeProperty(side);
        else block.style.setProperty(side, `${next * INDENT_STEP}px`);
        if (block.getAttribute('style') === '') block.removeAttribute('style');
        changed = true;
      }
    });
    if (changed) commands.commit();
    return changed;
  }

  function canOutdent(): boolean {
    const block = closest(LEAF);
    return !!block && (block.tagName === 'LI' || !!block.style.marginLeft || !!block.style.marginRight);
  }

  // ---- inline tags: code, strikethrough ------------------------------------

  /** Whether every selected run (or the caret) is inside `tag`. */
  function tagOn(tag: string): boolean {
    const range = savedRange();
    if (!range) return false;
    if (range.collapsed) return closest(tag) !== null;
    const runs = commands.selectedText();
    return runs.length > 0 && runs.every(({ node }) => inside(node.parentElement?.closest(tag)));
  }

  function toggleTag(tag: 'code' | 's'): boolean {
    const host = root();
    const range = commands.restore();
    if (!host || !range) return false;
    const doc = host.ownerDocument;
    if (tagOn(tag)) {
      const elements = range.collapsed ? [closest(tag)!] : Array.from(host.querySelectorAll(tag)).filter((element) => range.intersectsNode(element));
      keepingSelection(() => {
        for (const element of elements) element.replaceWith(...Array.from(element.childNodes));
      });
    } else if (range.collapsed) {
      // A pending tag at the caret, as the editor does for a pending style (`serialize` drops it when it stays empty).
      const wrapper = doc.createElement(tag);
      wrapper.setAttribute(CARET, 'true');
      wrapper.textContent = '\u200b';
      range.insertNode(wrapper);
      const caret = doc.createRange();
      caret.selectNodeContents(wrapper);
      caret.collapse(false);
      commands.setRange(caret);
    } else {
      const wrapped: HTMLElement[] = [];
      for (const { node, from, to } of commands.selectedText().reverse()) {
        if (inside(node.parentElement?.closest(tag))) continue;
        const piece = doc.createRange();
        piece.setStart(node, from);
        piece.setEnd(node, to);
        const wrapper = doc.createElement(tag);
        piece.surroundContents(wrapper);
        wrapped.unshift(wrapper);
      }
      if (wrapped.length === 0) return false;
      const selected = doc.createRange();
      selected.setStart(wrapped[0]!, 0);
      selected.setEnd(wrapped[wrapped.length - 1]!, wrapped[wrapped.length - 1]!.childNodes.length);
      commands.setRange(selected);
    }
    commands.commit();
    return true;
  }

  // ---- highlight -------------------------------------------------------------

  const highlighted = (element: Element | null | undefined): HTMLElement | null => {
    for (let node = element ?? null; inside(node); node = node.parentElement) {
      const colour = node.style.backgroundColor;
      if (node.tagName === 'SPAN' && colour && colour !== 'transparent') return node;
    }
    return null;
  };

  function toggleHighlight(): boolean {
    const host = root();
    const range = commands.restore();
    if (!host || !range) return false;
    const runs = range.collapsed ? [] : commands.selectedText();
    const on = range.collapsed ? highlighted(commands.current()) !== null : runs.length > 0 && runs.every(({ node }) => highlighted(node.parentElement) !== null);
    if (!on) {
      commands.inlineStyle('background-color', options.highlightColor?.() ?? DEFAULT_HIGHLIGHT);
      return true;
    }
    const spans = new Set<HTMLElement>();
    if (range.collapsed) spans.add(highlighted(commands.current())!);
    else for (const { node } of runs) spans.add(highlighted(node.parentElement)!);
    keepingSelection(() => {
      for (const span of spans) {
        span.style.removeProperty('background-color');
        if (span.getAttribute('style') === '') span.removeAttribute('style');
        if (span.attributes.length === 0) span.replaceWith(...Array.from(span.childNodes));
      }
    });
    commands.commit();
    return true;
  }

  // ---- styles, lists ---------------------------------------------------------

  function applyStyle(id: string): boolean {
    const def = resolveStyle(options.styleSet?.() ?? 'default', [], id);
    return def ? format.applyStyle(def) : false;
  }

  /** The blockquote around the caret when it is the user's own quote. */
  const ownQuote = (): HTMLElement | null => {
    const quote = closest('blockquote');
    return quote && !isQuotedOriginal(quote) ? quote : null;
  };

  function toggleQuote(run: boolean): boolean {
    const quote = closest('blockquote');
    // Inside a quoted original the command does nothing: it would unwrap or nest the original.
    if (quote && !ownQuote()) return false;
    if (!run) return true;
    return applyStyle(quote ? 'normal' : 'quote');
  }

  const listStyle = (kind: ListKind): string => options.listStyle?.(kind) ?? DEFAULT_LIST_STYLE[kind];

  // ---- tables ----------------------------------------------------------------

  function tableStep(direction: 1 | -1, run: boolean): boolean {
    const cell = closest('td,th');
    const table = cell?.closest('table');
    if (!cell || !table) return false;
    const cells = Array.from(table.querySelectorAll<HTMLElement>('td,th')).filter((entry) => entry.closest('table') === table);
    const target = cells[cells.indexOf(cell) + direction];
    if (target) {
      if (!run) return true;
      const range = table.ownerDocument.createRange();
      range.selectNodeContents(target);
      commands.setRange(range);
      return true;
    }
    // Tab in the last cell adds a row; Shift+Tab in the first cell leaves the table to the browser.
    if (direction < 0 || !commands.canTable('row-after')) return false;
    return run ? commands.table('row-after') : true;
  }

  // ---- links -----------------------------------------------------------------

  function anchors(): HTMLAnchorElement[] {
    const host = root();
    const range = savedRange();
    if (!host || !range) return [];
    const found = new Set<HTMLAnchorElement>();
    const at = closest('a');
    if (at) found.add(at as HTMLAnchorElement);
    if (!range.collapsed) for (const anchor of Array.from(host.querySelectorAll('a'))) if (range.intersectsNode(anchor)) found.add(anchor);
    return [...found];
  }

  /** The hand-over to the link dialog for the link under the caret: the same edit a click on the link opens. */
  function linkEdit(link: HTMLAnchorElement): LinkEdit {
    return {
      caption: link.textContent ?? '',
      href: link.getAttribute('href') ?? '',
      title: link.getAttribute('title') ?? '',
      newTab: link.getAttribute('target') === '_blank',
      apply(next) {
        commands.remember();
        link.setAttribute('href', next.href);
        if (next.title) link.setAttribute('title', next.title);
        else link.removeAttribute('title');
        if (next.newTab && /^https?:/i.test(next.href)) {
          link.setAttribute('target', '_blank');
          link.setAttribute('rel', 'noopener noreferrer');
        } else {
          link.removeAttribute('target');
          link.removeAttribute('rel');
        }
        if (next.caption !== '' && next.caption !== link.textContent) link.textContent = next.caption;
        commands.commit();
      },
      remove() {
        commands.remember();
        link.replaceWith(...Array.from(link.childNodes));
        commands.commit();
      },
    };
  }

  function requestLink(): boolean {
    if (!options.ui) return false;
    const link = closest('a') as HTMLAnchorElement | null;
    // The selection text comes from the frame's own selection, not the parent document's.
    options.ui.requestLink({ selectedText: savedRange()?.toString() ?? '', ...(link ? { edit: linkEdit(link) } : {}) });
    return true;
  }

  function removeLinks(): boolean {
    const found = anchors();
    if (found.length === 0) return false;
    keepingSelection(() => {
      for (const anchor of found) anchor.replaceWith(...Array.from(anchor.childNodes));
    });
    commands.commit();
    return true;
  }

  // ---- inserts ---------------------------------------------------------------

  function insertText(text: string): boolean {
    const host = root();
    if (!host || !commands.restore()) return false;
    commands.insertNode(host.ownerDocument.createTextNode(text));
    return true;
  }

  /** A horizontal line after the caret's top-level block, with the caret in the block after it. */
  function insertRule(): boolean {
    const host = root();
    const flow = flowRoot();
    const range = commands.restore();
    if (!host || !flow || !range) return false;
    const doc = host.ownerDocument;
    const rule = doc.createElement('hr');
    let unit = unitOf(range.startContainer);
    // A list item is not a place for a rule: put it after the list.
    while (unit && unit.parentElement && unit.parentElement !== flow) unit = unit.parentElement;
    if (unit) unit.after(rule);
    else flow.append(rule);
    let next = rule.nextElementSibling;
    if (!next) {
      next = doc.createElement('p');
      next.append(doc.createElement('br'));
      rule.after(next);
    }
    const caret = doc.createRange();
    caret.selectNodeContents(next);
    caret.collapse(true);
    commands.setRange(caret);
    commands.commit();
    return true;
  }

  function cycleCase(run: boolean): boolean {
    const range = savedRange();
    if (!range || range.collapsed) return false;
    const mode = nextCase(range.toString());
    if (mode === null) return false;
    // Replacing text data collapses the live selection: put it back over the same characters.
    if (run) keepingSelection(() => commands.changeCase(mode));
    return true;
  }

  const HEADING = /^block\.heading([1-6])$/;
  const ALIGN = /^align\.(left|center|right|justify)$/;

  function execute(id: CommandId, run: boolean): boolean {
    if (!root()) return false;
    const heading = HEADING.exec(id);
    if (heading) return run ? applyStyle(`heading${heading[1]}`) : true;
    const align = ALIGN.exec(id);
    if (align) return run ? format.setBlock('text-align', align[1]!) : true;
    if (id.startsWith('tidy.')) return options.tidy ? (run ? options.tidy(id) : true) : false;
    switch (id) {
      case 'format.bold': return run ? (commands.exec('bold'), true) : true;
      case 'format.italic': return run ? (commands.exec('italic'), true) : true;
      case 'format.underline': return run ? (commands.exec('underline'), true) : true;
      case 'format.strike': return run ? toggleTag('s') : true;
      case 'format.code': return run ? toggleTag('code') : true;
      case 'format.subscript': return run ? format.toggleEffect('subscript') : true;
      case 'format.superscript': return run ? format.toggleEffect('superscript') : true;
      case 'format.clear': return run ? format.clear('all') : true;
      case 'format.size.grow': return run ? format.stepFont(1) : true;
      case 'format.size.shrink': return run ? format.stepFont(-1) : true;
      case 'format.size.growFine': return run ? format.stepFont(1, true) : true;
      case 'format.size.shrinkFine': return run ? format.stepFont(-1, true) : true;
      case 'format.font.dialog': return options.ui ? (run ? (options.ui.openFontDialog(), true) : true) : false;
      case 'format.highlight': return run ? toggleHighlight() : true;
      case 'format.case.cycle': return cycleCase(run);
      case 'block.normal': return run ? applyStyle('normal') : true;
      case 'block.quote': return toggleQuote(run);
      case 'block.code': return run ? applyStyle(format.currentStyleId() === 'code' ? 'normal' : 'code') : true;
      case 'list.bullet': return run ? format.applyList('bullet', listStyle('bullet')) : true;
      case 'list.number': return run ? format.applyList('ordered', listStyle('ordered')) : true;
      case 'list.check': return run ? format.applyList('bullet', 'check') : true;
      case 'block.indent': return run ? indent(1) : true;
      case 'block.outdent': return run ? indent(-1) : canOutdent();
      case 'block.moveUp': return move(-1, run);
      case 'block.moveDown': return move(1, run);
      case 'block.duplicate': return duplicate(run);
      case 'insert.rule': return run ? insertRule() : true;
      case 'insert.link': return run ? requestLink() : options.ui !== undefined;
      case 'link.remove': return run ? removeLinks() : anchors().length > 0;
      case 'paste.plain': if (run) plainPaste.arm(); return true;
      case 'paste.merge': return options.paste ? (run ? (options.paste('merge'), true) : true) : false;
      case 'insert.dateTime': return run ? insertText(options.ui?.dateTimeText() ?? formatDateTime(options.now?.() ?? new Date(), { dateStyle: 'long', timeStyle: 'short' })) : true;
      case 'insert.nbsp': return run ? insertText('\u00a0') : true;
      case 'edit.findReplace': return options.ui ? (run ? (options.ui.openFindReplace(), true) : true) : false;
      case 'edit.undo': return options.history ? (run ? (options.history.move(-1), true) : true) : false;
      case 'edit.redo': return options.history ? (run ? (options.history.move(1), true) : true) : false;
      case 'table.nextCell': return tableStep(1, run);
      case 'table.previousCell': return tableStep(-1, run);
      default: return false;
    }
  }

  return {
    mode: 'html',
    plainPaste,
    indent,
    canOutdent,
    composing: () => options.composing?.() ?? false,
    inContext: (context: BindingContext) => closest(context === 'listItem' ? 'li' : 'td,th') !== null,
    can: (id) => execute(id, false),
    run: (id) => execute(id, true),
  };
}
