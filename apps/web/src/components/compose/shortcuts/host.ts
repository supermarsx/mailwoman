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

function focusPaneTarget(target: HTMLElement | (() => void)): boolean {
  if (typeof target === 'function') { target(); return true; }
  const choices = target.matches(FOCUSABLE) ? [target] : target.querySelectorAll<HTMLElement>(FOCUSABLE);
  for (const control of choices) {
    if (control.closest('[hidden],[inert],[aria-hidden="true"]')) continue;
    control.focus();
    if (control.ownerDocument.activeElement === control) return true;
  }
  return false;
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
      for (let n = 0; n < present.length; n++) {
        const pane = present[(next + direction * n + present.length) % present.length]!;
        if (focusPaneTarget(panes[pane]!)) return;
      }
    },
    openShortcutsHelp: options.openShortcutsHelp,
    ...(options.requestLink ? { requestLink: options.requestLink } : {}),
  };
}

/** Whether the key was pressed inside a menu or a dialog of the composer: those get no shortcut (as `keymap/dispatcher.ts`). */
export function inModalSurface(target: EventTarget | null, root?: HTMLElement): boolean {
  const element = target !== null && (target as Node).nodeType === 1 ? (target as Element) : null;
  if (root && !root.contains(element)) return true;
  const surface = element?.closest('[role="menu"],[role="dialog"],[role="alertdialog"],dialog[open],[aria-modal="true"],[role="search"],[role="listbox"],input[type="password"]');
  // The composer itself is a dialog outside the workspace. Its child dialogs
  // and popups still own their keys, including Escape and Ctrl+Enter.
  return surface != null && surface !== root && (!root || root.contains(surface));
}

export interface ComposeKeysOptions {
  host: () => ComposeShortcutHost | undefined;
  root?: () => HTMLElement | undefined;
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
    if (inModalSurface(event.target, options.root?.())) return false;
    return handleShortcutKey(event, options.keymap?.() ?? fixed!, undefined, options.host());
  };
}
