import { createContextMenu, type ContextAction } from '../ContextMenu.tsx';
import type { IconName } from '../Icon.tsx';
import { loadCatalog, t } from '../../i18n/index.ts';
import { composeFeatureOn } from './composeFeatures.ts';
import { formattingContextMenuOn, officeShortcutsOn } from './editingPreferences.ts';
import { composeCommand } from './shortcuts/commands.ts';
import { composeShortcut } from './shortcuts/display.ts';
import { replaceText } from './shortcuts/plain.ts';
import type { CommandId, EditorCommands } from './shortcuts/types.ts';

const formatting: [CommandId, IconName][] = [
  ['format.bold', 'bold'], ['format.italic', 'italic'], ['format.underline', 'underline'],
  ['format.strike', 'strike'], ['format.highlight', 'paint'], ['format.clear', 'clearFormat'],
];
const paragraph: [CommandId, IconName][] = [
  ['list.bullet', 'bulletList'], ['list.number', 'numberList'], ['align.left', 'alignLeft'],
  ['align.center', 'alignCenter'], ['align.right', 'alignRight'], ['align.justify', 'alignJustify'],
];
const editing: [CommandId, IconName][] = [
  ['insert.link', 'link'], ['format.case.cycle', 'textEffects'], ['edit.findReplace', 'search'],
];

type ClipboardAction = 'cut' | 'copy' | 'paste';
interface EditorMenuOptions {
  scope: () => string;
  ownerDocument: () => Document | undefined;
  commands: () => EditorCommands | undefined;
  selected: () => boolean;
  focus: () => void;
  selectAll: () => void;
  clipboard: (action: ClipboardAction) => void | Promise<void>;
  onError?: () => void;
}

export function createTextareaContextMenu(area: () => HTMLTextAreaElement | undefined, report: (message: string) => void) {
  return createEditorContextMenu({
    scope: () => 'textarea',
    ownerDocument: () => area()?.ownerDocument,
    commands: () => undefined,
    selected: () => { const field = area(); return !!field && field.selectionStart !== field.selectionEnd; },
    focus: () => area()?.focus(),
    selectAll: () => { area()?.focus(); area()?.select(); },
    onError: () => report(t('mail-editor-clipboard-unavailable')),
    clipboard: async action => {
      const field = area(), clipboard = field?.ownerDocument.defaultView?.navigator.clipboard;
      if (!field || !clipboard) throw new Error('Clipboard unavailable');
      const { selectionStart: from, selectionEnd: to, value } = field;
      const stillCurrent = () => field.isConnected && area() === field && field.value === value &&
        field.selectionStart === from && field.selectionEnd === to;
      if (action === 'paste') {
        const text = await clipboard.readText();
        if (!stillCurrent()) { report(t('mail-editor-selection-changed')); return; }
        const limit = field.maxLength < 0 ? 786432 : field.maxLength;
        if (value.length - (to - from) + text.length > limit) throw new Error('Clipboard content is too large');
        replaceText(field, from, to, text);
      } else {
        await clipboard.writeText(value.slice(from, to));
        if (action === 'cut') {
          if (!stillCurrent()) { report(t('mail-editor-selection-changed')); return; }
          replaceText(field, from, to, '');
        }
      }
      report('');
    },
  });
}

export function createEditorContextMenu(options: EditorMenuOptions) {
  void loadCatalog('compose-shortcuts');
  function actions(): ContextAction[] {
    if (!formattingContextMenuOn()) return [];
    const clipboard = (['cut', 'copy', 'paste'] as const).map(action => ({
      id: action, label: t(`mail-editor-${action}`), icon: action, disabled: action !== 'paste' && !options.selected(),
      run: () => options.clipboard(action),
    }));
    const editor = options.commands();
    const rows = (items: [CommandId, IconName][]): ContextAction[] => items.flatMap(([id, icon]) => {
      const command = composeCommand(id);
      if (!editor || !command?.modes.includes(editor.mode) || command.gates?.some(gate => !composeFeatureOn(gate))) return [];
      const shortcut = officeShortcutsOn() ? composeShortcut(id) : '';
      return [{ id, icon, label: t(command.labelKey), ...(shortcut ? { title: shortcut } : {}),
        disabled: !editor.can(id), run: () => { options.focus(); editor.run(id); } }];
    });
    const group = (items: ContextAction[]): ContextAction[] => items.length
      ? [{ ...items[0]!, separatorBefore: true }, ...items.slice(1)]
      : [];
    return [...clipboard, ...group(rows(formatting)), ...group(rows(paragraph)), ...group(rows(editing)),
      { id: 'select-all', label: t('mail-editor-select-all'), icon: 'selectAll', separatorBefore: true, run: options.selectAll }];
  }
  const menu = createContextMenu({ ...options, label: () => t('mail-compose-rt-toolbar'), actions, restoreFocus: options.focus });
  function open(event: MouseEvent | KeyboardEvent, trigger: HTMLElement, frame?: HTMLIFrameElement): void {
    if (!formattingContextMenuOn() || event.defaultPrevented) return;
    const rect = trigger.getBoundingClientRect();
    const offset = frame?.getBoundingClientRect();
    const pointer = event.type === 'contextmenu' && 'clientX' in event && (event.clientX !== 0 || event.clientY !== 0);
    event.preventDefault();
    event.stopPropagation();
    menu.openAt({
      trigger: frame ?? trigger,
      x: (pointer ? event.clientX : rect.left) + (offset?.left ?? 0),
      y: (pointer ? event.clientY : rect.top) + (offset?.top ?? 0),
    });
  }
  return { ...menu, open, onKeyDown: (event: KeyboardEvent, trigger: HTMLElement, frame?: HTMLIFrameElement) => {
    if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) open(event, trigger, frame);
  } };
}
