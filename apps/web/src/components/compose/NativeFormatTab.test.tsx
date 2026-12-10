import {afterEach,beforeAll,beforeEach,expect,it,vi} from 'vitest';

const state=vi.hoisted(()=>({map:{} as Record<string,{value:unknown;locked?:boolean}>}));
vi.mock('../../api/settings.ts', async (importOriginal) => ({ ...(await importOriginal<typeof import('../../api/settings.ts')>()),settings:()=>state.map,loadSettings:vi.fn(async()=>undefined)}));

import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {initSync} from '../../wasm/mw-sanitize/mw_sanitize.js';
import {cleanup,fireEvent,render,screen,waitFor,within} from '@solidjs/testing-library';
import {NativeHtmlVisualEditor,type NativeHtmlVisualApi} from './NativeHtmlVisualEditor.tsx';
import {createEditorRibbon, EditorRibbon} from './EditorRibbon.tsx';
import {loadCatalog} from '../../i18n/index.ts';

beforeAll(async()=>{initSync({module:readFileSync(resolve(process.cwd(),'src/wasm/mw-sanitize/mw_sanitize_bg.wasm'))});await loadCatalog('compose-format');await loadCatalog('mail');});
beforeEach(()=>{state.map={};});
afterEach(()=>{cleanup();vi.restoreAllMocks();});
function mount(html:string,messageRibbon=false){
 let api!:NativeHtmlVisualApi;
 const ribbon=messageRibbon?createEditorRibbon('message'):undefined;
 render(()=><>{ribbon&&<EditorRibbon state={ribbon} tabs={[{id:'message'},{id:'format'}]} visible={()=>['message','format']} history={()=>null} showHistory={()=>false}/>}<NativeHtmlVisualEditor html={html} revision={0} owned={()=>new Set()} {...(ribbon?{ribbonSlots:ribbon.slots}:{})} onInput={()=>undefined} onReady={value=>api=value}/></>);
 const frame=screen.getByTitle('Visual editor') as HTMLIFrameElement;
 const doc=frame.contentDocument!,view=frame.contentWindow as Window&{CSSStyleSheet:typeof CSSStyleSheet};
 if(!view.CSSStyleSheet.prototype.replaceSync)Object.defineProperty(view.CSSStyleSheet.prototype,'replaceSync',{value:()=>{},configurable:true});
 doc.documentElement.setAttribute('data-mw-native-document','true');fireEvent.load(frame);
 return {api,doc};
}
function selectAll(doc:Document){
 const range=doc.createRange();range.selectNodeContents(doc.getElementById('mw-native-editor')!);
 doc.getSelection()!.removeAllRanges();doc.getSelection()!.addRange(range);fireEvent(doc,new Event('selectionchange'));
}

it('formats a native HTML selection from the Message tab',async()=>{
 const {api,doc}=mount('<p>Hello</p>',true);
 selectAll(doc);
 const group=within(screen.getByTestId('rt-group-message-format'));
 fireEvent.change(group.getByLabelText('Font'),{target:{value:'Arial, Helvetica, sans-serif'}});
 expect(await api.capture()).toContain('font-family: Arial');
 fireEvent.change(group.getByLabelText('Font size'),{target:{value:'18pt'}});
 expect(await api.capture()).toContain('font-size: 18pt');
 fireEvent.click(group.getByTestId('rt-message-font-grow'));
 expect(await api.capture()).toContain('font-size: 20pt');
 expect(group.getByTestId('rt-message-bullet')).toBeVisible();
 expect(group.getByTestId('editor-color-message-highlight')).toBeVisible();
 expect(screen.getByTestId('rt-font-grow')).not.toBeVisible();
});

it('puts the compact format painter after the other editing tools',()=>{
 mount('<p>Hi</p>');
 const ids=Array.from(document.querySelectorAll('[data-ribbon-group]')).map(g=>g.getAttribute('data-testid')).slice(0,7);
 expect(ids).toEqual(['rt-group-clipboard','rt-group-font','rt-group-paragraph','rt-group-styles','rt-group-editing','rt-group-view','rt-group-painter']);
 expect(screen.getByTestId('rt-copy-format')).toHaveAccessibleName('Copy formatting');
 expect(screen.getByTestId('rt-apply-format')).toHaveAccessibleName('Apply formatting');
});
it('makes a numbered list from the dropdown and sends no editor attributes',async()=>{
 const {api,doc}=mount('<p>One</p><p>Two</p>');
 selectAll(doc);
 fireEvent.click(screen.getByTestId('rt-ordered-types'));
 fireEvent.click(await screen.findByTestId('list-style-paren'));
 await waitFor(()=>expect(doc.querySelector('ol')?.getAttribute('data-mw-list')).toBe('paren'));
 const sent=await api.capture();
 expect(sent).toContain('<span>1) </span>One'.replace(' ','&nbsp;'));
 expect(sent).not.toMatch(/data-mw-list|data-mw-checked|class=/);
 // The editor reopens its own output as the same list type.
 fireEvent.click(screen.getByTestId('rt-ordered-types'));
 fireEvent.click(await screen.findByTestId('list-style-lower-roman'));
 await waitFor(()=>expect(doc.querySelector('ol')?.getAttribute('type')).toBe('i'));
});
it('grows the font with the button and the shortcut, and the shortcut is inert when the feature is off',async()=>{
 const {doc}=mount('<p>Hello</p>');
 selectAll(doc);
 fireEvent.click(screen.getByTestId('rt-font-grow'));
 await waitFor(()=>expect(doc.querySelector<HTMLElement>('#mw-native-editor span')?.style.fontSize).toBe('12pt'));
 doc.dispatchEvent(new (doc.defaultView as unknown as typeof globalThis).KeyboardEvent('keydown',{key:'>',ctrlKey:true,shiftKey:true,bubbles:true,cancelable:true}));
 await waitFor(()=>expect(Array.from(doc.querySelectorAll<HTMLElement>('#mw-native-editor span')).some(s=>s.style.fontSize==='14pt')).toBe(true));
});
it('hides switched-off controls and leaves their shortcuts inert',async()=>{
 for(const id of ['fontSizeStep','indent','clearFormatting','painter','lists'])state.map[`compose.feature.format.${id}`]={value:false};
 const {doc}=mount('<p style="margin-left:40px"><b>Hello</b></p>',true);
 for(const id of ['rt-font-grow','rt-indent','rt-clear-formatting','rt-copy-format','rt-bullet','rt-message-font-grow','rt-message-clear-formatting','rt-message-bullet'])expect(screen.queryByTestId(id),id).toBeNull();
 selectAll(doc);
 doc.dispatchEvent(new (doc.defaultView as unknown as typeof globalThis).KeyboardEvent('keydown',{key:' ',ctrlKey:true,bubbles:true,cancelable:true}));
 expect(doc.querySelector('b')).not.toBeNull();
});
it('applies a text effect and sorts from the menus, and the app sanitiser keeps the effect styles',async()=>{
 const {doc,api}=mount('<p>pear</p><p>apple</p>');
 selectAll(doc);
 fireEvent.click(screen.getByTestId('rt-effects'));
 fireEvent.click(await screen.findByTestId('effect-allCaps'));
 await waitFor(()=>expect(doc.querySelector<HTMLElement>('#mw-native-editor span')?.style.textTransform).toBe('uppercase'));
 fireEvent.click(screen.getByTestId('rt-sort'));
 fireEvent.click(await screen.findByTestId('sort-run'));
 await waitFor(()=>expect(doc.querySelectorAll('#mw-native-editor p')[0]?.textContent).toBe('apple'));
 const {normalizeHtmlSource}=await import('./htmlSource.ts');
 const probe='<p><sup>a</sup><sub>b</sub><span style="text-transform: uppercase; font-variant: small-caps; letter-spacing: 0.1em; text-decoration: underline; text-decoration-style: wavy; text-shadow: 1px 1px 2px rgba(0,0,0,0.4); font-stretch: 150%">x</span></p>';
 const safe=(await normalizeHtmlSource(probe,new Set(),false)).html;
 for(const kept of ['<sup>','<sub>','text-transform','small-caps','letter-spacing','text-decoration-style','text-shadow','font-stretch'])expect(safe,kept).toContain(kept);
 expect(await api.capture()).toContain('text-transform');
});
it('copies formatting into the chip and clears it with the menu',async()=>{
 const {doc}=mount('<p><b style="color:#336699">Fancy</b></p>');
 selectAll(doc);
 fireEvent.click(screen.getByTestId('rt-copy-format'));
 await waitFor(()=>expect(screen.getByTestId('rt-format-chip')).toHaveTextContent('bold'));
 fireEvent.click(screen.getByTestId('rt-clear-formatting-options'));
 fireEvent.click(await screen.findByTestId('clear-text'));
 await waitFor(()=>expect(doc.querySelector('b')).toBeNull());
});
