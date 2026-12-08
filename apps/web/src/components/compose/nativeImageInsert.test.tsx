// t144: an image inserted in the visual HTML editor (Insert > Picture, paste,
// drop) lands where the user writes. It used to be appended to the end of the
// document's source, under a reply's or forward's quoted original, so on a
// long message nothing seemed to happen.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {render,screen,fireEvent,waitFor} from '@solidjs/testing-library';
import {beforeAll,expect,it,vi} from 'vitest';
import HtmlSourceEditor from './HtmlSourceEditor.tsx';
import type {RichTextApi} from './RichTextEditor.tsx';
import {initSync} from '../../wasm/mw-sanitize/mw_sanitize.js';
beforeAll(()=>initSync({module:readFileSync(resolve(process.cwd(),'src/wasm/mw-sanitize/mw_sanitize_bg.wasm'))}));

const REPLY='<p><br></p><p><br></p><p>On 1 Jan, Alice wrote:</p><blockquote><div class="mw-quote-body"><p>A long original.</p></div></blockquote>';
const OWNED=new Set(['pic@mailwoman']);
async function mount(initial:string,upload?:(files:File[])=>Promise<{cid:string;alt:string}[]>){
 const change=vi.fn();let api!:RichTextApi;
 render(()=><HtmlSourceEditor initialHtml={initial} reply owned={()=>OWNED} externalText={()=>''} {...(upload?{upload}:{})} onChange={change} onReady={value=>api=value}/>);
 const frame=screen.getByTitle('Visual editor') as HTMLIFrameElement;
 const view=frame.contentWindow as (Window&{CSSStyleSheet:typeof CSSStyleSheet})|null;
 if(view&&!view.CSSStyleSheet.prototype.replaceSync)Object.defineProperty(view.CSSStyleSheet.prototype,'replaceSync',{value:()=>{},configurable:true});
 frame.contentDocument!.documentElement.setAttribute('data-mw-native-document','true');
 fireEvent.load(frame);
 await api.whenReady!();
 const editor=await waitFor(()=>{const found=frame.contentDocument!.getElementById('mw-native-editor');expect(found?.querySelector('p')).toBeTruthy();return found!;});
 return {api,change,editor};
}
const lastHtml=(change:ReturnType<typeof vi.fn>)=>change.mock.calls.at(-1)![0] as string;
const before=(html:string,a:string,b:string)=>html.indexOf(a)>=0&&html.indexOf(a)<html.indexOf(b);

it('Insert picture puts the image at the caret in a reply, above the quote',async()=>{
 const {api,change,editor}=await mount(REPLY);
 const first=editor.querySelector(':scope > p')!,doc=editor.ownerDocument;
 first.textContent='See this: ';
 const range=doc.createRange();range.selectNodeContents(first);range.collapse(false);doc.getSelection()!.removeAllRanges();doc.getSelection()!.addRange(range);
 doc.dispatchEvent(new Event('selectionchange'));
 api.insertHtml!('<img src="cid:pic@mailwoman" alt="chart.png">',true);
 await waitFor(()=>expect(editor.querySelector('img')).not.toBeNull());
 expect(editor.querySelector('blockquote img')).toBeNull();
 await api.whenReady!();
 expect(before(lastHtml(change),'cid:pic@mailwoman','<blockquote')).toBe(true);
});

it('with no caret in the editor, a reply\'s image goes into the answer paragraph, not under the quote',async()=>{
 const {api,change,editor}=await mount(REPLY);
 editor.ownerDocument.getSelection()?.removeAllRanges();
 api.insertHtml!('<img src="cid:pic@mailwoman" alt="chart.png">',true);
 await waitFor(()=>expect(editor.querySelector('img')).not.toBeNull());
 expect(editor.querySelector(':scope > p')!.querySelector('img')).not.toBeNull();
 await api.whenReady!();
 expect(before(lastHtml(change),'cid:pic@mailwoman','On 1 Jan')).toBe(true);
});

it('a new message without a quote still takes the image at its end when there is no caret',async()=>{
 const {api,change,editor}=await mount('<p>Hello</p>');
 editor.ownerDocument.getSelection()?.removeAllRanges();
 api.insertHtml!('<img src="cid:pic@mailwoman" alt="chart.png">',true);
 await waitFor(()=>expect(editor.querySelector('img')).not.toBeNull());
 await api.whenReady!();
 expect(before(lastHtml(change),'Hello','cid:pic@mailwoman')).toBe(true);
});

it('pasting an image copied from a page uploads the image file instead of the markup whose source the policy removes',async()=>{
 const upload=vi.fn(async(files:File[])=>files.map(()=>({cid:'pic@mailwoman',alt:'copied.png'})));
 const {api,change,editor}=await mount(REPLY,upload);
 const file=new File(['PNG'],'copied.png',{type:'image/png'});
 const event=new Event('paste',{bubbles:true,cancelable:true}) as ClipboardEvent;
 Object.defineProperty(event,'clipboardData',{value:{files:[file],getData:(type:string)=>type==='text/html'?'<meta charset="utf-8"><img src="https://example.test/picture.png">':''}});
 editor.querySelector(':scope > p')!.dispatchEvent(event);
 await waitFor(()=>expect(upload).toHaveBeenCalledWith([file]));
 await waitFor(()=>expect(editor.querySelector('img[alt="copied.png"]')).not.toBeNull());
 await api.whenReady!();
 expect(lastHtml(change)).toContain('cid:pic@mailwoman');
 expect(lastHtml(change)).not.toContain('example.test');
});
