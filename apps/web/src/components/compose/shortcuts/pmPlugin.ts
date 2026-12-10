// The ProseMirror plugin of the shortcut layer (t127-e3; added to the plugin
// list before the editor's own `keymap({…})` by hunk H-R1). `handleKeyDown`
// resolves the key in the compose table; a key the table does not take falls
// through to the plugins after it (Enter, undo and redo of the existing keymap,
// the base keymap, table editing). `handlePaste` serves "paste as plain text".

import { Plugin, PluginKey } from 'prosemirror-state';
import type { EditorView } from 'prosemirror-view';
import { isApplePlatform } from './display.ts';
import { buildKeymap, handleShortcutKey, type ComposeKeymap } from './keymap.ts';
import { createPmShortcutCommands, type PmShortcutCommands, type PmShortcutOptions } from './pmCommands.ts';
import type { ComposeShortcutHost } from './types.ts';

export interface PmShortcutPluginOptions extends Omit<PmShortcutOptions, 'state' | 'dispatch' | 'composing'> {
  featureOn?: (featureId: string) => boolean;
  enabled?: () => boolean;
  /** The chord table; pass a memo so it follows the settings. Default: built once from `featureOn`. */
  keymap?: () => ComposeKeymap;
  /** Composer-scope commands. Absent in the signature and template editors. */
  host?: () => ComposeShortcutHost | undefined;
}

export const composeShortcutKey = new PluginKey('composeShortcuts');

const BOUND = new WeakMap<EditorView, PmShortcutCommands>();

/** The command object of a view (one per view, made on first use). */
export function pmShortcutCommands(view: EditorView, options: PmShortcutPluginOptions): PmShortcutCommands {
  let commands = BOUND.get(view);
  if (!commands) {
    commands = createPmShortcutCommands({ ...options, state: () => view.state, dispatch: (tr) => view.dispatch(tr), composing: () => view.composing });
    BOUND.set(view, commands);
  }
  return commands;
}

export function composeShortcutPlugin(options: PmShortcutPluginOptions = {}): Plugin {
  const fixed = options.keymap ? null : buildKeymap({ apple: isApplePlatform(), mode: 'rich', scopes: ['body', 'composer'], ...(options.featureOn ? { featureOn: options.featureOn } : {}) });
  const keymap = (): ComposeKeymap => options.keymap?.() ?? fixed!;
  return new Plugin({
    key: composeShortcutKey,
    props: {
      handleKeyDown(view, event) {
        return options.enabled?.() !== false && handleShortcutKey(event, keymap(), pmShortcutCommands(view, options), options.host?.());
      },
      handlePaste(view, event) {
        if (!pmShortcutCommands(view, options).plainPaste.take()) return false;
        const text = event.clipboardData?.getData('text/plain') ?? '';
        if (text === '') return false;
        // Line breaks become paragraphs, as a plain-text paste does.
        if (!view.pasteText(text, event)) view.dispatch(view.state.tr.insertText(text).scrollIntoView());
        return true;
      },
    },
  });
}
