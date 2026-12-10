// The shortcut layer for the plain-text body `<textarea>` (t127 §5.1, §5.2):
// the plain subset of the command table, list continuation on Enter, and Tidy
// over text. This module, `keys.ts`, `keymap.ts` and `commands.ts` are all the
// plain path loads: no ProseMirror, no dialog.
//
// Text is changed through `execCommand('insertText')` where the browser has it,
// so the textarea's own undo stack stays intact; elsewhere through
// `setRangeText` and an `input` event, which keeps the composer's body signal
// in step.

import { formatDateTime } from '../../../i18n/format.ts';
import { autoformat, AUTOFORMAT_DEFAULTS, AUTOFORMAT_WINDOW, isAutoformatTrigger, type AutoformatFamilies } from './autoformat/rules.ts';
import { isApplePlatform } from './display.ts';
import { buildKeymap, handleShortcutKey, type ComposeKeymap } from './keymap.ts';
import { applyCase, nextCase } from './shared.ts';
import { isTidyCommand, noCounts, tidyBlankLines, tidyQuotes, tidyReport, tidySpaces, tidySteps, type TidyCounts } from './tidy.ts';
import type { CommandId, ComposeShortcutHost, EditorCommands } from './types.ts';
import { isPairKey, pairForKey } from '../typedPairs.ts';

export interface PlainShortcutOptions {
  host?: () => ComposeShortcutHost | undefined;
  featureOn?: (featureId: string) => boolean;
  keymap?: () => ComposeKeymap;
  shortcuts?: () => boolean;
  autoPairs?: () => boolean;
  continueLists?: () => boolean;
  families?: () => AutoformatFamilies;
  lang?: () => string | undefined;
  openFindReplace?: () => void;
  report?: (message: string) => void;
  dateTimeText?: () => string;
  now?: () => Date;
}

/** Replace [from, to) of the textarea and leave [selectFrom, selectTo) selected (default: a caret after the text). */
export function replaceText(area: HTMLTextAreaElement, from: number, to: number, text: string, selectFrom = from + text.length, selectTo = selectFrom): void {
  area.focus();
  area.setSelectionRange(from, to);
  const doc = area.ownerDocument;
  let done = false;
  try {
    done = typeof doc.execCommand === 'function' && doc.execCommand('insertText', false, text);
  } catch { done = false; }
  if (!done) {
    area.setRangeText(text, from, to, 'end');
    area.dispatchEvent(new (doc.defaultView ?? window).Event('input', { bubbles: true }));
  }
  area.setSelectionRange(selectFrom, selectTo);
}

export function pairTextareaKey(area: HTMLTextAreaElement, event: KeyboardEvent): boolean {
  if (!isPairKey(event.key)) return false;
  const { selectionStart: from, selectionEnd: to, value } = area;
  const edit = pairForKey(event, from !== to, value.charAt(from - 1), value.charAt(to));
  if (!edit || (edit.kind === 'surround' && area.maxLength >= 0 && value.length + 2 > area.maxLength)) return false;
  event.preventDefault();
  if (edit.kind === 'move') area.setSelectionRange(to + 1, to + 1);
  else replaceText(area, from, to, edit.open + value.slice(from, to) + edit.close, from + 1, to + 1);
  return true;
}

const LIST_LINE = /^(\s*)(?:([-*+])|(\d{1,4})([.)]))(\s+)(.*)$/;

/**
 * Enter in a list line: the next line starts with the next marker; Enter on an
 * item with no text ends the list. Returns the replacement, or null when the
 * line is not a list line.
 */
export function continueList(value: string, caret: number): { from: number; to: number; text: string } | null {
  const lineStart = value.lastIndexOf('\n', caret - 1) + 1;
  const match = LIST_LINE.exec(value.slice(lineStart, caret));
  if (!match) return null;
  const [, indent = '', bullet, number, closer = '', gap = ' ', content = ''] = match;
  // An empty item: the marker goes and the list ends.
  if (content.trim() === '') return { from: lineStart, to: caret, text: '' };
  const marker = bullet ?? `${Number(number) + 1}${closer}`;
  return { from: caret, to: caret, text: `\n${indent}${marker}${gap}` };
}

/** The lines the selection touches: [start of the first, end of the last (before its line break)]. */
function lineSpan(value: string, from: number, to: number): [number, number] {
  const start = value.lastIndexOf('\n', from - 1) + 1;
  // A selection that ends at the start of a line does not include that line.
  const last = to > from && value[to - 1] === '\n' ? to - 1 : to;
  const end = value.indexOf('\n', last);
  return [start, end < 0 ? value.length : end];
}

/** The part of a plain body Tidy may change: up to the signature delimiter, without quoted (`>`) lines. */
function tidyText(text: string, run: (own: string) => string): string {
  const signature = text.search(/^-- $/m);
  const head = signature < 0 ? text : text.slice(0, signature);
  const tail = signature < 0 ? '' : text.slice(signature);
  // Runs of the user's own lines between quoted lines are tidied one by one.
  return head.split(/((?:^>.*(?:\n|$))+)/m).map((part, index) => (index % 2 === 1 ? part : run(part))).join('') + tail;
}

export function createPlainShortcutCommands(area: HTMLTextAreaElement, options: PlainShortcutOptions = {}): EditorCommands & { setComposing(value: boolean): void } {
  let composing = false;
  const selection = (): [number, number] => [area.selectionStart, area.selectionEnd];

  function move(direction: 1 | -1, run: boolean): boolean {
    const value = area.value;
    const [from, to] = selection();
    const [start, end] = lineSpan(value, from, to);
    if (direction < 0) {
      if (start === 0) return false;
      const previous = value.lastIndexOf('\n', start - 2) + 1;
      if (run) {
        const moved = value.slice(start, end);
        const neighbour = value.slice(previous, start - 1);
        replaceText(area, previous, end, `${moved}\n${neighbour}`, from - (start - previous), to - (start - previous));
      }
      return true;
    }
    if (end >= value.length) return false;
    const nextEnd = value.indexOf('\n', end + 1);
    const stop = nextEnd < 0 ? value.length : nextEnd;
    if (run) {
      const moved = value.slice(start, end);
      const neighbour = value.slice(end + 1, stop);
      replaceText(area, start, stop, `${neighbour}\n${moved}`, from + neighbour.length + 1, to + neighbour.length + 1);
    }
    return true;
  }

  function tidy(id: CommandId): boolean {
    if (!isTidyCommand(id)) return false;
    const [from, to] = selection();
    const whole = from === to;
    const source = whole ? area.value : area.value.slice(from, to);
    const counts: TidyCounts = noCounts();
    const lang = options.lang?.();
    const typography = options.families?.().typography ?? false;
    const steps = tidySteps(id, typography);
    const out = tidyText(source, (own) => {
      let text = own;
      for (const step of steps) {
        if (step === 'spaces') { const result = tidySpaces(text, { lang, trimEnd: true }); text = result.text; counts.spaces += result.changes; }
        // Blank lines next to quoted lines and the signature are kept: only runs inside the user's own text shrink.
        else if (step === 'emptyParagraphs') { const result = tidyBlankLines(text, false); text = result.text; counts.emptyParagraphs += result.changes; }
        else if (step === 'curl' || step === 'straighten') { const result = tidyQuotes(text, step, lang); if (result.text !== text) { text = result.text; counts.quotes += result.changes; } }
      }
      return text;
    });
    if (out !== source) replaceText(area, whole ? 0 : from, whole ? area.value.length : to, out, whole ? Math.min(from, out.length) : from, whole ? Math.min(from, out.length) : from + out.length);
    options.report?.(tidyReport(counts));
    return true;
  }

  function execute(id: CommandId, run: boolean): boolean {
    const [from, to] = selection();
    const value = area.value;
    switch (id) {
      case 'format.case.cycle': {
        if (from === to) return false;
        const mode = nextCase(value.slice(from, to));
        if (mode === null) return false;
        if (run) replaceText(area, from, to, applyCase(value.slice(from, to), mode), from, to);
        return true;
      }
      case 'block.moveUp': return move(-1, run);
      case 'block.moveDown': return move(1, run);
      case 'block.duplicate': {
        if (run) {
          const [start, end] = lineSpan(value, from, to);
          replaceText(area, end, end, `\n${value.slice(start, end)}`, from, to);
        }
        return true;
      }
      case 'insert.rule': {
        if (run) {
          const [, end] = lineSpan(value, from, to);
          replaceText(area, end, end, `\n${'-'.repeat(40)}\n`);
        }
        return true;
      }
      case 'insert.link': {
        const host = options.host?.();
        if (!host?.requestLink) return false;
        if (run) host.requestLink({ selectedText: value.slice(from, to) });
        return true;
      }
      case 'insert.dateTime':
        if (run) replaceText(area, from, to, options.dateTimeText?.() ?? formatDateTime(options.now?.() ?? new Date(), { dateStyle: 'long', timeStyle: 'short' }));
        return true;
      case 'insert.nbsp':
        if (run) replaceText(area, from, to, '\u00a0');
        return true;
      case 'edit.findReplace':
        if (!options.openFindReplace) return false;
        if (run) options.openFindReplace();
        return true;
      default:
        if (isTidyCommand(id) && id !== 'tidy.matchFont' && id !== 'tidy.cleanPasted') return run ? tidy(id) : true;
        return false;
    }
  }

  return {
    mode: 'plain',
    composing: () => composing,
    setComposing(value) { composing = value; },
    inContext: () => false,
    can: (id) => execute(id, false),
    run: (id) => execute(id, true),
  };
}

/**
 * Attach the plain-text layer to the body textarea. Returns the disposer.
 * Enter continues a `- `, `* ` or `1. ` list under `format.autoformatBlocks`;
 * curly quotes, dashes and the ellipsis run only when the user switched
 * typography on.
 */
export function attachPlainShortcuts(area: HTMLTextAreaElement, options: PlainShortcutOptions = {}): () => void {
  const commands = createPlainShortcutCommands(area, options);
  const fixed = options.keymap ? null : buildKeymap({ apple: isApplePlatform(), mode: 'plain', scopes: ['body', 'composer'], ...(options.featureOn ? { featureOn: options.featureOn } : {}) });
  const families = (): AutoformatFamilies => options.families?.() ?? AUTOFORMAT_DEFAULTS;

  const onKeyDown = (event: KeyboardEvent): void => {
    if (options.shortcuts?.() !== false && handleShortcutKey(event, options.keymap?.() ?? fixed!, commands, options.host?.())) return;
    if (options.autoPairs?.() && !commands.composing() && pairTextareaKey(area, event)) return;
    if (event.key !== 'Enter' || event.defaultPrevented || event.isComposing || event.keyCode === 229 || commands.composing() || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (options.continueLists?.() === false || !families().blocks || !families().lists || area.selectionStart !== area.selectionEnd) return;
    const next = continueList(area.value, area.selectionStart);
    if (!next) return;
    event.preventDefault();
    replaceText(area, next.from, next.to, next.text);
  };
  const onInput = (event: Event): void => {
    const input = event as InputEvent;
    const typed = input.data;
    if (input.inputType !== 'insertText' || input.isComposing || commands.composing() || typeof typed !== 'string' || typed.length !== 1 || !isAutoformatTrigger(typed)) return;
    const current = families();
    if (!current.typography || area.selectionStart !== area.selectionEnd) return;
    const caret = area.selectionStart;
    const lineStart = area.value.lastIndexOf('\n', caret - 2) + 1;
    const start = Math.max(lineStart, caret - 1 - AUTOFORMAT_WINDOW);
    const edit = autoformat({
      before: area.value.slice(start, caret - 1), typed, atBlockStart: start === lineStart, atBlockEnd: false, inCode: false, inLink: false, list: null, inQuote: false, paragraph: true,
      lang: options.lang?.(), families: { ...current, inline: false, blocks: false, links: false },
    });
    if (edit?.kind === 'text') replaceText(area, start + edit.from, start + edit.to, edit.text, caret - (edit.to - edit.from) + edit.text.length);
  };
  const onCompositionStart = (): void => commands.setComposing(true);
  const onCompositionEnd = (): void => commands.setComposing(false);

  area.addEventListener('keydown', onKeyDown);
  area.addEventListener('input', onInput);
  area.addEventListener('compositionstart', onCompositionStart);
  area.addEventListener('compositionend', onCompositionEnd);
  return () => {
    area.removeEventListener('keydown', onKeyDown);
    area.removeEventListener('input', onInput);
    area.removeEventListener('compositionstart', onCompositionStart);
    area.removeEventListener('compositionend', onCompositionEnd);
  };
}
