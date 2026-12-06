// Test fixture for the native editor's shortcut layer: an editable element in
// a frame document (as the real editor has), the real `NativeHtmlCommands` and
// `NativeFormat`, and a history that records what the editor's `emit` records.
// Markup markers: `|` is the caret, `{` and `}` the ends of a selection.
import { vi } from 'vitest';
import { createNativeFormat } from '../nativeFormatCommands.ts';
import { createNativeHtmlCommands } from '../nativeHtmlCommands.ts';

export interface NativeKit {
  frame: HTMLIFrameElement;
  doc: Document;
  host: HTMLElement;
  commands: ReturnType<typeof createNativeHtmlCommands>;
  format: ReturnType<typeof createNativeFormat>;
  /** Snapshots, newest last; the first is the loaded document. */
  history: string[];
  html(): string;
  selected(): string;
  exec: ReturnType<typeof vi.fn>;
  dispose(): void;
}

export function placeSelection(host: HTMLElement): Range | null {
  const doc = host.ownerDocument;
  const walker = doc.createTreeWalker(host, 4);
  const marks: Record<string, [Text, number]> = {};
  const texts: Text[] = [];
  let node: Node | null;
  while ((node = walker.nextNode())) texts.push(node as Text);
  for (const text of texts) {
    for (;;) {
      const at = text.data.search(/[|{}]/);
      if (at < 0) break;
      marks[text.data[at]!] = [text, at];
      text.deleteData(at, 1);
    }
  }
  const range = doc.createRange();
  if (marks['|']) {
    range.setStart(...marks['|']);
    range.collapse(true);
  } else if (marks['{'] && marks['}']) {
    range.setStart(...marks['{']);
    range.setEnd(...marks['}']);
  } else return null;
  return range;
}

export function nativeKit(markup: string): NativeKit {
  const frame = document.createElement('iframe');
  document.body.append(frame);
  const doc = frame.contentDocument!;
  const host = doc.createElement('div');
  host.id = 'mw-native-editor';
  host.contentEditable = 'true';
  host.tabIndex = 0;
  doc.body.append(host);
  // Through a template of the frame's document, so the nodes are the frame's own.
  const template = doc.createElement('template');
  template.innerHTML = markup;
  host.append(template.content);
  const history: string[] = [];
  const record = (): void => {
    if (history[history.length - 1] !== host.innerHTML) history.push(host.innerHTML);
  };
  const commands = createNativeHtmlCommands({ root: () => host, change: record, selection: () => undefined });
  const format = createNativeFormat(commands);
  const exec = vi.fn(() => true);
  Object.defineProperty(doc, 'execCommand', { value: exec, configurable: true });
  const range = placeSelection(host);
  record();
  if (range) commands.setRange(range);
  return {
    frame, doc, host, commands, format, history, exec,
    html: () => host.innerHTML,
    selected: () => commands.range()?.toString() ?? '',
    dispose: () => frame.remove(),
  };
}

/** A keydown on the frame's document, as the editor's listener receives it. */
export function press(doc: Document, init: KeyboardEventInit): KeyboardEvent {
  const view = doc.defaultView!;
  const event = new view.KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
  (doc.getElementById('mw-native-editor') ?? doc.body).dispatchEvent(event);
  return event;
}
