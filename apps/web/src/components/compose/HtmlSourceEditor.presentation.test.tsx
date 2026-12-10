import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { initSync } from '../../wasm/mw-sanitize/mw_sanitize.js';
import { writeDraftPresentation } from './draftPresentation.ts';
import HtmlSourceEditor from './HtmlSourceEditor.tsx';
import type { RichTextApi } from './RichTextEditor.tsx';

const draft = { accountId:'alpha', storageAuthority:'test-storage-authority-alpha', draftId:'draft-a' };
const html = Array.from({length:60}, (_, index) => `<p>Line ${index}: ${'editor text '.repeat(24)}</p>`).join('\n');

beforeAll(() => initSync({ module: readFileSync(resolve('src/wasm/mw-sanitize/mw_sanitize_bg.wasm')) }));
afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

function openEditor(scope = draft) {
  let editor!: RichTextApi;
  const view = render(() => <HtmlSourceEditor initialHtml={html} owned={() => new Set()}
    presentationScope={scope} onChange={() => {}} onReady={api => { editor=api; }} />);
  return {...view, whenReady: () => editor.whenReady?.(), focusEditor: () => editor.focus()};
}

const sourceField = () => screen.findByRole<HTMLTextAreaElement>('textbox', { name:'HTML source' });
const splitControl = () => screen.getByRole('button', { name:'Split preview' });

function loadPreviewDocument(): Document {
  const frame = screen.getByTitle('HTML preview') as HTMLIFrameElement;
  const doc = frame.contentDocument!;
  doc.documentElement.setAttribute('data-mw-source-preview-document', '');
  Object.defineProperty(doc, 'scrollingElement', { value:doc.documentElement, configurable:true });
  fireEvent.load(frame);
  return doc;
}

function loadVisualDocument(): Document {
  const frame = screen.getByTitle('Visual editor') as HTMLIFrameElement;
  const doc = frame.contentDocument!;
  const view = frame.contentWindow as Window & { CSSStyleSheet: typeof CSSStyleSheet };
  if (!view.CSSStyleSheet.prototype.replaceSync) {
    Object.defineProperty(view.CSSStyleSheet.prototype, 'replaceSync', { value:() => {}, configurable:true });
  }
  doc.documentElement.setAttribute('data-mw-native-document', 'true');
  Object.defineProperty(doc, 'scrollingElement', { value:doc.documentElement, configurable:true });
  fireEvent.load(frame);
  return doc;
}

it('reopens the same saved draft with split preview, selection, and both panes scrolled as before', async () => {
  const first = openEditor();
  loadVisualDocument();
  await first.whenReady();
  fireEvent.click(splitControl());
  const source = await sourceField();
  await waitFor(() => expect(splitControl()).toHaveAttribute('aria-pressed', 'true'));
  const preview = loadPreviewDocument();

  source.focus();
  source.setSelectionRange(25, 76, 'backward');
  fireEvent.select(source);
  source.scrollTop = 188;
  source.scrollLeft = 104;
  fireEvent.scroll(source);
  preview.documentElement.scrollTop = 216;
  preview.documentElement.scrollLeft = 42;
  fireEvent.scroll(preview);
  first.unmount();

  const resumed = openEditor();
  const restored = await sourceField();
  expect(restored).toHaveValue(html);
  expect(splitControl()).toHaveAttribute('aria-pressed', 'true');
  const restoredPreview = loadPreviewDocument();
  await waitFor(() => {
    expect([restored.selectionStart, restored.selectionEnd, restored.selectionDirection]).toEqual([25, 76, 'backward']);
    expect([restored.scrollTop, restored.scrollLeft]).toEqual([188, 104]);
    expect([restoredPreview.documentElement.scrollTop, restoredPreview.documentElement.scrollLeft]).toEqual([216, 42]);
  });
  resumed.unmount();
});

it('keeps source-only presentation separate across drafts, accounts, and storage authorities', async () => {
  const first = openEditor();
  loadVisualDocument();
  await first.whenReady();
  fireEvent.click(screen.getByRole('tab', { name:'HTML source' }));
  await sourceField();
  first.unmount();

  for (const scope of [
    { ...draft, draftId:'draft-b' },
    { ...draft, accountId:'beta' },
    { ...draft, storageAuthority:'test-storage-authority-other' },
  ]) {
    const other = openEditor(scope);
    expect(screen.getByRole('tab', { name:'Visual editor' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByRole('textbox', { name:'HTML source' })).toBeNull();
    expect(splitControl()).toHaveAttribute('aria-pressed', 'false');
    other.unmount();
  }

  const resumed = openEditor();
  await sourceField();
  expect(screen.getByRole('tab', { name:'HTML source' })).toHaveAttribute('aria-selected', 'true');
  expect(splitControl()).toHaveAttribute('aria-pressed', 'false');
  expect(screen.queryByTitle('HTML preview')).toBeNull();
  resumed.unmount();
});

it('restores zoom, ribbon, visual scroll, and a bookmark without stealing focus', async () => {
  writeDraftPresentation(draft, {view:'visual', split:false, zoom:150, ribbon:'insert', visual:{top:112,left:37,bookmark:{start:3,end:8}}});
  const first = openEditor();
  expect(screen.getByRole('tab', {name:'Insert'})).toHaveAttribute('aria-selected', 'true');
  const visual = loadVisualDocument();
  await waitFor(() => {
    expect(visual.querySelector<HTMLElement>('#mw-native-editor')?.style.zoom).toBe('1.5');
    expect([visual.documentElement.scrollTop, visual.documentElement.scrollLeft]).toEqual([112, 37]);
  });
  expect(visual.activeElement).not.toBe(visual.querySelector('#mw-native-editor'));
  first.focusEditor();
  await waitFor(() => expect(visual.getSelection()?.toString()).toBe('e 0: '));
  visual.documentElement.scrollTop=184;
  visual.documentElement.scrollLeft=56;
  fireEvent.scroll(visual);
  fireEvent.click(screen.getByRole('tab', {name:'Format text'}));
  const zoom = screen.getByRole('combobox', {name:'Editor zoom'});
  expect(zoom).toHaveValue('150');
  fireEvent.change(zoom, {target:{value:'125'}});
  fireEvent.click(screen.getByRole('tab', {name:'Insert'}));
  first.unmount();

  const resumed = openEditor();
  expect(screen.getByRole('tab', {name:'Insert'})).toHaveAttribute('aria-selected', 'true');
  const restoredVisual = loadVisualDocument();
  await waitFor(() => {
    expect(restoredVisual.querySelector<HTMLElement>('#mw-native-editor')?.style.zoom).toBe('1.25');
    expect([restoredVisual.documentElement.scrollTop, restoredVisual.documentElement.scrollLeft]).toEqual([184, 56]);
  });
  fireEvent.click(screen.getByRole('tab', {name:'Format text'}));
  expect(screen.getByRole('combobox', {name:'Editor zoom'})).toHaveValue('125');
  resumed.unmount();
});
