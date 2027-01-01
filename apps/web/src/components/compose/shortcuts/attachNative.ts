// Wires the shortcut layer to the native HTML editor's document (t127-e2;
// called from `NativeHtmlVisualEditor.loaded()` by hunk H-N1). One `keydown`
// listener on the frame's document, composition tracking, the autoformat
// adapter, and the paste shim for "paste as plain text". Nothing is added to
// the parent document.
//
// Attach after the editor's own listeners: its `keydown` handler runs first, and
// a key it handled arrives here `defaultPrevented` and is left alone; its
// `input` handler records the literal text before autoformat converts it.

import { attachNativeAutoformat, type NativeAutoformat, type NativeAutoformatOptions } from './autoformat/nativeAutoformat.ts';
import { isApplePlatform } from './display.ts';
import { buildKeymap, handleShortcutKey, type ComposeKeymap } from './keymap.ts';
import { resolveKey } from './keys.ts';
import { activeBindings } from '../../../keymap/dispatcher.ts';
import { chordId, chordOf } from '../../../keymap/chords.ts';
import { createNativeShortcutCommands, type NativeShortcutCommands, type NativeShortcutOptions } from './nativeCommands.ts';
import type { ComposeShortcutHost } from './types.ts';

export interface NativeAttachOptions<Bookmark = unknown> extends Omit<NativeShortcutOptions, 'composing'> {
  enabled?: () => boolean;
  /** Whether a `compose.feature.<id>` switch is on. Read when the keymap is built. */
  featureOn?: (featureId: string) => boolean;
  /** The chord table; pass a memo so it follows the settings. Default: built once from `featureOn`. */
  keymap?: () => ComposeKeymap;
  /** Composer-scope commands (send, save, F6, help). Absent in the signature and template editors. */
  host?: () => ComposeShortcutHost | undefined;
  /** Autoformat while typing; omit to leave it off. */
  autoformat?: Omit<NativeAutoformatOptions<Bookmark>, 'commands' | 'format' | 'composing' | 'styleSet'>;
  /**
   * Keys that belong to listeners in the parent document and cannot reach them
   * from inside the frame (Alt+H, Ctrl+F1, Esc): called for those when nothing
   * here handled them. `forwardKeyToFrame` is the usual value.
   */
  forward?: (event: KeyboardEvent) => void;
}

export interface NativeShortcutAttachment<Bookmark = unknown> {
  detach(): void;
  commands: NativeShortcutCommands;
  autoformat: NativeAutoformat<Bookmark> | null;
  /** Wrap a paste event: after "paste as plain text" its HTML reads as empty, once. */
  pasteEvent<E extends ClipboardEvent>(event: E): E;
}

/** Whether an unhandled key in the frame is one the parent document's listeners answer. */
export function isParentKey(event: Pick<KeyboardEvent, 'key' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey'>): boolean {
  if (event.key === 'Escape') return !event.altKey && !event.ctrlKey && !event.metaKey;
  if (event.key === 'F1') return event.ctrlKey && !event.altKey && !event.metaKey;
  return event.key.toLowerCase() === 'h' && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
}

function workspaceCloseKey(event: KeyboardEvent): boolean {
  if (event.altKey || event.ctrlKey === event.metaKey) return false;
  const action = activeBindings().get(chordId(chordOf(event)));
  return action === 'closeTab' || action === 'closeOtherTabs' || action === 'closeAllTabs';
}

/** Re-dispatch a key of the frame's document on the frame element, so listeners of the parent document see it. */
export function forwardKeyToFrame(frame: HTMLElement): (event: KeyboardEvent) => void {
  return (event) => {
    const view = frame.ownerDocument.defaultView;
    if (!view || frame.closest('[hidden],[inert],[aria-hidden="true"]')) return;
    const copy = new view.KeyboardEvent('keydown', { key: event.key, code: event.code, altKey: event.altKey, ctrlKey: event.ctrlKey, metaKey: event.metaKey, shiftKey: event.shiftKey, repeat: event.repeat, bubbles: true, cancelable: true });
    if (!frame.dispatchEvent(copy)) event.preventDefault();
  };
}

export function attachNativeShortcuts<Bookmark = unknown>(doc: Document, options: NativeAttachOptions<Bookmark>): NativeShortcutAttachment<Bookmark> {
  let composing = false;
  const commands = createNativeShortcutCommands({ ...options, composing: () => composing });
  const fixed = options.keymap ? null : buildKeymap({ apple: isApplePlatform(), mode: 'html', scopes: ['body', 'composer'], ...(options.featureOn ? { featureOn: options.featureOn } : {}) });
  const keymap = (): ComposeKeymap => options.keymap?.() ?? fixed!;

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || composing || event.getModifierState('AltGraph')) return;
    const enabled = options.enabled?.() !== false;
    const host = options.host?.();
    if (enabled && handleShortcutKey(event, keymap(), commands, host)) return;
    if (!options.forward) return;
    // The iframe has no bubbling path to the compose form. Only pass known
    // parent commands, so ordinary editor keystrokes stay in this document.
    const composer = enabled && !host && (event.ctrlKey || event.metaKey || event.key === 'F6')
      && resolveKey(event, keymap())?.some(candidate => candidate.id.startsWith('compose.'));
    if (composer || isParentKey(event) || workspaceCloseKey(event)) options.forward(event);
  };
  const onCompositionStart = (): void => { composing = true; };
  const onCompositionEnd = (): void => { composing = false; };

  doc.addEventListener('keydown', onKeyDown);
  doc.addEventListener('compositionstart', onCompositionStart);
  doc.addEventListener('compositionend', onCompositionEnd);
  const autoformat = options.autoformat
    ? attachNativeAutoformat<Bookmark>(doc, { ...options.autoformat, commands: options.commands, format: options.format, composing: () => composing, ...(options.styleSet ? { styleSet: options.styleSet } : {}) })
    : null;

  return {
    commands,
    autoformat,
    detach() {
      doc.removeEventListener('keydown', onKeyDown);
      doc.removeEventListener('compositionstart', onCompositionStart);
      doc.removeEventListener('compositionend', onCompositionEnd);
      autoformat?.detach();
    },
    pasteEvent(event) {
      if (!commands.plainPaste.take()) return event;
      const data = event.clipboardData;
      // The shim shape the editor's own paste path already uses.
      return { preventDefault: () => event.preventDefault(), clipboardData: { files: [], getData: (type: string) => (type === 'text/html' ? '' : (data?.getData('text/plain') ?? '')) } } as unknown as typeof event;
    },
  };
}
