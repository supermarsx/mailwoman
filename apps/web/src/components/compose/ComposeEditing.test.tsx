import { fireEvent, render, screen, within } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { RichTextEditor } from './RichTextEditor.tsx';
import { NativeHtmlVisualEditor } from './NativeHtmlVisualEditor.tsx';
import { HtmlCodeField } from './HtmlCodeField.tsx';

const stores = vi.hoisted(() => ({ settings: () => ({} as Record<string, { value: boolean }>) }));
vi.mock('../../api/settings.ts', async original => ({
  ...await original<typeof import('../../api/settings.ts')>(), settings: () => stores.settings(),
}));

beforeAll(() => {
  Object.defineProperty(Range.prototype,'getClientRects',{configurable:true,value:()=>[]});
  Object.defineProperty(Range.prototype,'getBoundingClientRect',{configurable:true,value:()=>({left:0,right:0,top:0,bottom:0,width:0,height:0})});
});
afterEach(() => { stores.settings = () => ({}); });

it('formats from the rich editor keyboard and context menu, and applies locked preferences immediately', async () => {
  const [values,setValues] = createSignal<Record<string,{value:boolean;locked?:true}>>({});
  stores.settings = values;
  render(() => <RichTextEditor initialHtml="<p>Text</p>" ariaLabel="Body" onChange={() => undefined}/>);
  const editor = screen.getByRole('textbox',{name:'Body'});
  const bold = screen.getByTestId('rt-bold');
  fireEvent.keyDown(editor,{key:'b',code:'KeyB',ctrlKey:true});
  expect(bold).toHaveAttribute('aria-pressed','true');
  fireEvent.contextMenu(editor,{clientX:25,clientY:30});
  const menu = await screen.findByRole('menu',{name:'Formatting'});
  fireEvent.click(await within(menu).findByRole('menuitem',{name:'Italic'}));
  expect(screen.getByTestId('rt-italic')).toHaveAttribute('aria-pressed','true');
  setValues({
    'mail.compose.officeShortcuts': {value:false,locked:true},
    'mail.compose.formattingContextMenu': {value:false,locked:true},
  });
  fireEvent.keyDown(editor,{key:'b',code:'KeyB',ctrlKey:true});
  expect(bold).toHaveAttribute('aria-pressed','true');
  fireEvent.contextMenu(editor,{clientX:25,clientY:30});
  expect(screen.queryByRole('menu',{name:'Formatting'})).toBeNull();
});

it('keeps new lines inside a rich list item when continuation is disabled', () => {
  stores.settings = () => ({'mail.compose.continueLists':{value:false}});
  const change = vi.fn();
  render(() => <RichTextEditor initialHtml="<ol><li><p>First</p></li></ol>" ariaLabel="Body" onChange={change}/>);
  fireEvent.keyDown(screen.getByRole('textbox',{name:'Body'}),{key:'Enter',code:'Enter'});
  const html = change.mock.lastCall?.[0] as string;
  expect(html).toContain('<br>');
  expect(html.match(/<li\b/g)).toHaveLength(1);
});

it('handles visual format actions inside its iframe and keeps a bracketed selection intact', async () => {
  const change = vi.fn();
  render(() => <NativeHtmlVisualEditor html="<p>Topic</p>" revision={0} owned={() => new Set()} onInput={change} onReady={() => undefined}/>);
  const frame = screen.getByTitle('Visual editor') as HTMLIFrameElement;
  const doc = frame.contentDocument!;
  const view = frame.contentWindow as Window & { CSSStyleSheet: typeof CSSStyleSheet };
  if (!view.CSSStyleSheet.prototype.replaceSync) Object.defineProperty(view.CSSStyleSheet.prototype,'replaceSync',{configurable:true,value:() => undefined});
  doc.documentElement.setAttribute('data-mw-native-document','true');
  const exec = vi.fn(() => true);
  Object.defineProperty(doc,'execCommand',{configurable:true,value:exec});
  fireEvent.load(frame);
  const editor = doc.getElementById('mw-native-editor')!;
  editor.focus();
  const selection = doc.getSelection()!;
  selection.selectAllChildren(editor.querySelector('p')!);
  fireEvent.keyDown(editor,{key:'b',code:'KeyB',ctrlKey:true});
  expect(exec).toHaveBeenLastCalledWith('bold',false,undefined);
  fireEvent.contextMenu(editor,{clientX:20,clientY:22});
  fireEvent.click(await within(await screen.findByRole('menu',{name:'Formatting'})).findByRole('menuitem',{name:'Underline'}));
  expect(exec).toHaveBeenLastCalledWith('underline',false,undefined);
  fireEvent.keyDown(editor,{key:'('});
  expect(selection.toString()).toBe('Topic');
  expect(change.mock.lastCall?.[0]).toContain('(Topic)');
});

it('offers text actions in HTML source and respects the auto-pairs preference', async () => {
  const [source,setSource] = createSignal('Topic');
  const [pairs,setPairs] = createSignal(true);
  stores.settings = () => ({'mail.compose.autoPairs': {value:pairs()}});
  render(() => <HtmlCodeField source={source()} busy={false} maxLength={100} onInput={setSource} inputRef={() => undefined}/>);
  const area = screen.getByRole('textbox',{name:'HTML source'}) as HTMLTextAreaElement;
  area.setSelectionRange(0,5);
  fireEvent.keyDown(area,{key:'"'});
  expect(area).toHaveValue('"Topic"');
  expect([area.selectionStart,area.selectionEnd]).toEqual([1,6]);
  fireEvent.keyDown(area,{key:'F10',shiftKey:true});
  const menu = await screen.findByRole('menu',{name:'Formatting'});
  expect(within(menu).queryByRole('menuitem',{name:'Bold'})).toBeNull();
  fireEvent.click(within(menu).getByRole('menuitem',{name:'Select all'}));
  expect([area.selectionStart,area.selectionEnd]).toEqual([0,7]);
  setPairs(false);
  fireEvent.keyDown(area,{key:'['});
  expect(area).toHaveValue('"Topic"');
});
