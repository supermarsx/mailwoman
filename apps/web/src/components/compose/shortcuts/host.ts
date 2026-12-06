// Composer-scope shortcuts (t127 §3.4, §4.2): the host object Compose.tsx builds
// (hunk H-C1) and the one `keydown` handler of the compose root. The body
// listeners call the same host, so Ctrl+S or F6 works with focus in the body
// (the native editor's frame included) and in every other field.

import { isApplePlatform } from './display.ts';
import { buildKeymap, handleShortcutKey, type ComposeKeymap } from './keymap.ts';
import type { ComposePane, ComposeShortcutHost } from './types.ts';

/** F6 order. A pane that is absent (no attachments, a hidden ribbon) is skipped. */
export const PANE_ORDER: readonly ComposePane[] = ['recipients', 'subject', 'ribbon', 'body', 'attachments', 'status'];

export interface ComposeHostOptions {
  /** The compose form: Ctrl+Enter submits it, which is the Send button's path with every send check. */
  form: () => HTMLFormElement | null | undefined;
  busy: () => boolean;
  saveDraft: () => void;
  /** Each pane's element (focus goes to it, or to the first focusable control in it) or a function that focuses it. */
  panes: () => Partial<Record<ComposePane, HTMLElement | (() => void) | null | undefined>>;
  /** Which pane has focus now; default: the pane whose element contains the active element. */
  currentPane?: () => ComposePane | null;
  openShortcutsHelp: () => void;
  requestLink?: (request: { selectedText: string }) => void;
}

const FOCUSABLE = 'input:not([disabled]):not([type=hidden]),textarea:not([disabled]),select:not([disabled]),button:not([disabled]),[contenteditable="true"],[tabindex]:not([tabindex="-1"]),iframe';

function focusPaneTarget(target: HTMLElement | (() => void)): void {
  if (typeof target === 'function') { target(); return; }
  const inner = target.matches(FOCUSABLE) ? target : target.querySelector<HTMLElement>(FOCUSABLE);
  (inner ?? target).focus();
}

export function createComposeShortcutHost(options: ComposeHostOptions): ComposeShortcutHost {
  const current = (): ComposePane | null => {
    if (options.currentPane) return options.currentPane();
    const panes = options.panes();
    for (const pane of PANE_ORDER) {
      const target = panes[pane];
      if (target && typeof target !== 'function' && target.contains(target.ownerDocument.activeElement)) return pane;
    }
    return null;
  };
  return {
    busy: options.busy,
    send() {
      options.form()?.requestSubmit();
    },
    saveDraft: options.saveDraft,
    focusPane(direction) {
      const panes = options.panes();
      const present = PANE_ORDER.filter((pane) => panes[pane] !== null && panes[pane] !== undefined);
      if (present.length === 0) return;
      const at = current();
      const index = at === null ? -1 : present.indexOf(at);
      const next = index < 0 ? (direction > 0 ? 0 : present.length - 1) : (index + direction + present.length) % present.length;
      focusPaneTarget(panes[present[next]!]!);
    },
    openShortcutsHelp: options.openShortcutsHelp,
    ...(options.requestLink ? { requestLink: options.requestLink } : {}),
  };
}

/** Whether the key was pressed inside a menu or a dialog of the composer: those get no shortcut (as `keymap/dispatcher.ts`). */
export function inModalSurface(target: EventTarget | null): boolean {
  const element = target !== null && (target as Node).nodeType === 1 ? (target as Element) : null;
  return element?.closest('[role="menu"],dialog[open],[aria-modal="true"]') != null;
}

export interface ComposeKeysOptions {
  host: () => ComposeShortcutHost | undefined;
  featureOn?: (featureId: string) => boolean;
  keymap?: () => ComposeKeymap;
}

/**
 * The compose root's `keydown` handler: composer-scope commands only. A key a
 * body listener already handled arrives `defaultPrevented` and is skipped.
 * Returns whether a command ran.
 */
export function composeKeys(options: ComposeKeysOptions): (event: KeyboardEvent) => boolean {
  const fixed = options.keymap ? null : buildKeymap({ apple: isApplePlatform(), mode: null, scopes: ['composer'], ...(options.featureOn ? { featureOn: options.featureOn } : {}) });
  return (event) => {
    if (inModalSurface(event.target)) return false;
    return handleShortcutKey(event, options.keymap?.() ?? fixed!, undefined, options.host());
  };
}
