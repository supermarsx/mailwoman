// Tidy for the native HTML editor (t127 §5.4). Scope: the selection, or the
// user's own text when nothing is selected. Never the quoted original, the
// signature, `pre` / `code`. One run commits once.

import type { NativeHtmlCommands } from '../nativeHtmlCommands.ts';
import { isQuotedOriginal } from './shared.ts';
import { FONT_PROPERTIES, PASTED_PROPERTIES, isTidyCommand, noCounts, tidyQuotes, tidyReport, tidySpaces, tidySteps, tidyTotal, type TidyCounts } from './tidy.ts';
import type { CommandId } from './types.ts';

const LEAF = 'p,div,li,blockquote,pre,h1,h2,h3,h4,h5,h6,td,th';
const SIGNATURE = '[data-mw-signature]';

export interface NativeTidyOptions {
  commands: NativeHtmlCommands;
  lang?: () => string | undefined;
  /** Whether curly quotes are switched on (`format.autoformatTypography`): the key then curls quotes too. */
  typography?: () => boolean;
  report?: (message: string) => void;
}

/** Whether a node is in a region Tidy leaves alone. */
export function tidyProtected(node: Node, root: HTMLElement): boolean {
  for (let element = node.nodeType === 1 ? (node as Element) : node.parentElement; element && element !== root; element = element.parentElement) {
    if (element.matches(`pre,code,${SIGNATURE}`)) return true;
    if (element.tagName === 'BLOCKQUOTE' && isQuotedOriginal(element)) return true;
  }
  return false;
}

export function createNativeTidy(options: NativeTidyOptions): (id: CommandId) => boolean {
  const { commands } = options;
  return (id) => {
    const root = commands.host();
    if (!root || !isTidyCommand(id)) return false;
    const doc = root.ownerDocument;
    const saved = commands.range();
    const range = saved && !saved.collapsed && root.contains(saved.commonAncestorContainer) ? saved : null;
    const inScope = (node: Node): boolean => (range === null || range.intersectsNode(node)) && !tidyProtected(node, root);
    const counts: TidyCounts = noCounts();
    const lang = options.lang?.();

    const texts = (): Text[] => {
      const walker = doc.createTreeWalker(root, 4);
      const found: Text[] = [];
      let node: Node | null;
      while ((node = walker.nextNode())) if (inScope(node)) found.push(node as Text);
      return found;
    };
    const elements = (selector: string): HTMLElement[] => Array.from(root.querySelectorAll<HTMLElement>(selector)).filter(inScope);
    const isLastText = (text: Text): boolean => {
      const block = text.parentElement?.closest(LEAF);
      if (!block) return false;
      const walker = doc.createTreeWalker(block, 4);
      let last: Node | null = null;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) last = node;
      return last === text;
    };
    const dropStyles = (properties: readonly string[]): void => {
      for (const element of elements('[style]')) {
        let changed = false;
        for (const property of properties) if (element.style.getPropertyValue(property) !== '') { element.style.removeProperty(property); changed = true; }
        if (changed) counts.formats += 1;
        if (element.getAttribute('style') === '') element.removeAttribute('style');
      }
      for (const font of elements('font')) { font.replaceWith(...Array.from(font.childNodes)); counts.formats += 1; }
      for (const span of elements('span')) if (span.attributes.length === 0) span.replaceWith(...Array.from(span.childNodes));
    };

    for (const step of tidySteps(id, options.typography?.() ?? false)) {
      if (step === 'spaces') {
        for (const text of texts()) {
          const result = tidySpaces(text.data, { lang, trimEnd: isLastText(text) });
          if (result.changes > 0) { text.data = result.text; counts.spaces += result.changes; }
        }
      } else if (step === 'curl' || step === 'straighten') {
        for (const text of texts()) {
          const result = tidyQuotes(text.data, step, lang);
          if (result.text !== text.data) { text.data = result.text; counts.quotes += result.changes; }
        }
      } else if (step === 'emptyParagraphs') {
        const empty = (element: Element | null): element is HTMLElement => !!element && element.matches('p,div') && (element.textContent ?? '').replace(/[\s\u200b]/g, '') === '' && !element.querySelector('img,hr,table,input');
        const blocks = elements('p,div').filter((block) => empty(block));
        const removed = new Set<Element>();
        for (const block of blocks) {
          if (removed.has(block)) continue;
          // The run of empty siblings that starts here.
          const run: HTMLElement[] = [block];
          for (let next = block.nextElementSibling; empty(next) && inScope(next); next = next.nextElementSibling) run.push(next);
          if (empty(block.previousElementSibling) && inScope(block.previousElementSibling)) continue;
          const after = run[run.length - 1]!.nextElementSibling;
          // The spacing in front of a signature or a quoted original belongs to it.
          const guarded = after !== null && (after.matches(SIGNATURE) || (after.tagName === 'BLOCKQUOTE' && isQuotedOriginal(after)));
          const edge = range !== null && (block.previousElementSibling === null || !range.intersectsNode(block.previousElementSibling) || after === null || !range.intersectsNode(after));
          const keep = guarded ? run.length : edge ? 0 : 1;
          for (const extra of run.slice(keep)) { removed.add(extra); extra.remove(); counts.emptyParagraphs += 1; }
        }
      } else dropStyles(step === 'matchFont' ? FONT_PROPERTIES : PASTED_PROPERTIES);
    }
    if (tidyTotal(counts) > 0) {
      if (saved && root.contains(saved.commonAncestorContainer)) commands.setRange(saved);
      commands.commit();
    }
    options.report?.(tidyReport(counts));
    return true;
  };
}
