import {beforeAll,afterEach,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {initSync} from '../../wasm/mw-sanitize/mw_sanitize.js';
import {embedReplyImages,type ReplyImageOptions} from './replyImages.ts';
import {quoteForReply} from './quote.ts';
import {referencedCids} from './inlineImages.ts';
import type {signContent} from '../../api/remote-content.ts';
import type {apiFetch} from '../../api/http.ts';
beforeAll(()=>initSync({module:readFileSync('src/wasm/mw-sanitize/mw_sanitize_bg.wasm')}));
afterEach(()=>vi.useRealTimers());
const remote='https://images.example.org/logo.png';
const image=(id='0',url=remote)=>`<span hidden data-mw-rc="${id}" data-mw-rc-url="${url}"></span>`;
function png(width=40,height=30):Response{const bytes=new Uint8Array(24);bytes.set([137,80,78,71,13,10,26,10]);const view=new DataView(bytes.buffer);view.setUint32(16,width);view.setUint32(20,height);return new Response(bytes,{headers:{'content-type':'image/png'}});}
function options(over:Partial<ReplyImageOptions>={}){
 const sign=vi.fn<typeof signContent>().mockResolvedValue({images:[{url:remote,src:'/api/rc/i/valid.signature'}],parts:[],files:[],refused:[]});
 const fetcher=vi.fn<typeof apiFetch>().mockImplementation(async()=>png());let count=0;
 const upload=vi.fn<ReplyImageOptions['upload']>().mockImplementation(async file=>({cid:`reply-${++count}@mailwoman`,blobId:`blob${count}`,type:file.type,name:file.name,size:file.size}));
 return {emailId:'message',accountId:'account',cidParts:{},allowRemote:true,allowInline:true,blockTrackers:true,current:()=>true,sign,fetcher,upload,...over};
}
it('deduplicates img/table/CSS sources and quotes their uploaded CIDs with authored layout intact',async()=>{
 const o=options(),result=await embedReplyImages(`<style>.logo{background-image:url( "mw-rc:0" )}</style><table background="mw-rc:0" cellpadding="7"><tr><td><img src="mw-rc:0" width="90" alt="Logo">Reply text</td></tr></table>${image()}`,o);
 expect(o.sign).toHaveBeenCalledExactlyOnceWith('message',{urls:[remote],parts:[]},'account',expect.objectContaining({retry:false,signal:expect.any(AbortSignal)}));expect(o.fetcher).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('/api/rc/i/valid.signature'),expect.objectContaining({redirect:'error',headers:{'X-Mailwoman-Account':'account'}}));expect(o.upload).toHaveBeenCalledOnce();
 expect(result.inline).toHaveLength(1);expect(result.omitted).toBe(0);expect(result.html.match(/cid:reply-1@mailwoman/g)).toHaveLength(3);expect(result.html).toContain('width="90"');expect(result.html).toContain('alt="Logo"');expect(result.html).not.toMatch(/api\/rc|mw-rc:|images\.example/);
 const quote=await quoteForReply({html:result.html,ownedCids:new Set(result.inline.map(value=>value.cid))},'Alice wrote:');expect(quote.html).toContain('cellpadding="7"');expect(quote.html).toContain('background-image');expect(referencedCids(quote.html)).toEqual(['reply-1@mailwoman']);expect(quote.text).toContain('Reply text');
});
it('keeps owned image-only quotes and leaves other image references inert',async()=>{
 const result=await embedReplyImages(`<img src="mw-rc:0">${image()}`,options());
 expect((await quoteForReply({html:result.html,ownedCids:new Set(result.inline.map(value=>value.cid))},'Alice wrote:')).html).toContain('src="cid:reply-1@mailwoman"');
 expect(await quoteForReply({html:'<img src="https://evil.example/image">'},'Alice wrote:')).toEqual({html:'',text:''});
 const quote=await quoteForReply({html:'<img src="cid:unowned@mailwoman">'},'Alice wrote:');
 const doc=new DOMParser().parseFromString(quote.html,'text/html');
 expect(doc.querySelectorAll('img')).toHaveLength(1);
 expect(doc.querySelector('img[src], img[srcset]')).toBeNull();
 expect(quote.html).not.toContain('cid:unowned@mailwoman');
});
it('does not fetch blocked remote resources, known trackers, foreign CIDs or existing private URLs',async()=>{
 const o=options({allowRemote:false,allowInline:false}),result=await embedReplyImages(`<p>Keep this text</p><img src="mw-rc:0"><img src="cid:foreign"><table background="https://evil.example/a"><tr><td style="background:url(/api/rc/i/old.secret)">Cell</td></tr></table>${image()}`,o);
 expect(o.sign).not.toHaveBeenCalled();expect(o.fetcher).not.toHaveBeenCalled();expect(result.html).toContain('Keep this text');expect(result.html).not.toMatch(/mw-rc|api\/rc|evil\.example|cid:foreign/);expect(result.inline).toEqual([]);
 const track=options();await embedReplyImages('<img src="mw-rc:0"><span hidden data-mw-rc="0" data-mw-rc-url="https://track.example/a" data-mw-tracker></span>',track);expect(track.sign).not.toHaveBeenCalled();
});
it('accepts authorized inline PNG parts while refusing foreign signed routes and partial failures',async()=>{
 const o=options({cidParts:{logo:'part'},sign:vi.fn<typeof signContent>().mockResolvedValue({images:[{url:remote,src:'https://evil.example/image'}],parts:[{blobId:'part',src:'/api/rc/p/part.signature'}],files:[],refused:[]})});
 const result=await embedReplyImages(`<p>Keep text</p><img src="mw-rc:0"><img src="cid:logo">${image()}`,o);expect(o.fetcher).toHaveBeenCalledOnce();expect(vi.mocked(o.fetcher).mock.calls[0]?.[0]).toContain('/api/rc/p/');expect(result.inline).toHaveLength(1);expect(result.omitted).toBe(1);expect(result.html).toContain('Keep text');expect(result.html).not.toContain('/api/rc/');
});
it('keeps message-owned inline images when authorization for remote images is refused',async()=>{
 const sign=vi.fn<typeof signContent>().mockImplementation(async(_message,refs)=>{
  if(refs.urls?.length)throw new Error('Remote image consent was refused');
  return {images:[],parts:[{blobId:'part',src:'/api/rc/p/part.signature'}],files:[],refused:[]};
 });
 const o=options({cidParts:{logo:'part'},sign});
 const result=await embedReplyImages(`<img src="mw-rc:0"><img src="cid:logo">${image()}`,o);
 expect(o.fetcher).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('/api/rc/p/part.signature'),expect.anything());
 expect(result.inline).toHaveLength(1);
 expect(result.omitted).toBe(1);
});
it('reauthorizes only the remote image whose temporary failure was cached',async()=>{
 vi.useFakeTimers();
 const sign=vi.fn<typeof signContent>().mockImplementation(async(_message,_refs,_account,opts)=>({
  images:[{url:remote,src:opts?.retry?'/api/rc/i/fresh.signature':'/api/rc/i/old.signature'}],
  parts:[],files:[],refused:[],
 }));
 const o=options({sign,fetcher:vi.fn<typeof apiFetch>().mockImplementation(async url=>String(url).includes('old.signature')
  ?new Response('upstream timed out',{status:504,headers:{'cache-control':'private, max-age=60','x-mw-remote-content':'failed','x-mw-remote-retryable':'1'}})
  :png())});
 const work=embedReplyImages(`<img src="mw-rc:0">${image()}`,o);
 await vi.advanceTimersByTimeAsync(500);
 const result=await work;
 expect(sign).toHaveBeenCalledTimes(2);
 expect(sign).toHaveBeenLastCalledWith('message',{urls:[remote]},'account',expect.objectContaining({retry:true,signal:expect.any(AbortSignal)}));
 expect(o.fetcher).toHaveBeenCalledTimes(2);
 expect(result.inline).toHaveLength(1);
 expect(result.omitted).toBe(0);
});
it('drops server tracker substitutes, tiny decoded trackers and non-PNG responses without losing text',async()=>{
 for(const response of [new Response('blocked',{headers:{'content-type':'image/svg+xml'}}),png(1,1),new Response(new Uint8Array(24),{headers:{'content-type':'image/png','x-mw-remote-content':'tracker'}})]){
  const o=options({fetcher:vi.fn<typeof apiFetch>().mockResolvedValue(response)}),result=await embedReplyImages(`<p>Text remains</p><img src="mw-rc:0">${image()}`,o);expect(o.upload).not.toHaveBeenCalled();expect(result.inline).toEqual([]);expect(result.omitted).toBe(1);expect(result.html).toContain('Text remains');expect(result.html).not.toContain('/api/rc/');
 }
});
it('cancels rejected response bodies instead of leaving uncounted downloads running',async()=>{
 const cancel=vi.fn(),response=new Response(new ReadableStream<Uint8Array>({cancel}),{headers:{'content-type':'image/png','x-mw-remote-content':'tracker'}});
 const o=options({fetcher:vi.fn<typeof apiFetch>().mockResolvedValue(response)});
 const result=await embedReplyImages(`<p>Keep text</p><img src="mw-rc:0">${image()}`,o);
 expect(cancel).toHaveBeenCalledOnce();expect(result.omitted).toBe(1);expect(o.upload).not.toHaveBeenCalled();expect(result.html).toContain('Keep text');
});
it.each([429,503])('honors Retry-After and embeds an image after a transient %i',async status=>{
 vi.useFakeTimers();
 const cancelled=vi.fn();
 const response=new Response(new ReadableStream({cancel:cancelled}),{status,headers:{'retry-after':'5'}});
 const o=options({fetcher:vi.fn<typeof apiFetch>().mockResolvedValueOnce(response).mockImplementation(async()=>png())});
 const work=embedReplyImages(`<img src="mw-rc:0">${image()}`,o);
 await vi.advanceTimersByTimeAsync(4999);
 expect(o.fetcher).toHaveBeenCalledOnce();
 expect(cancelled).toHaveBeenCalledOnce();
 await vi.advanceTimersByTimeAsync(1);
 const result=await work;
 expect(o.fetcher).toHaveBeenCalledTimes(2);
 expect(o.upload).toHaveBeenCalledOnce();
 expect(result.omitted).toBe(0);
});
it('keeps the reply and stops retrying when Retry-After exceeds the image deadline',async()=>{
 vi.useFakeTimers();
 const o=options({imageLoadBudgetMs:1000,fetcher:vi.fn<typeof apiFetch>().mockResolvedValue(new Response(null,{status:429,headers:{'retry-after':'5'}}))});
 const work=embedReplyImages(`<p>Text remains</p><img src="mw-rc:0">${image()}`,o);
 await vi.advanceTimersByTimeAsync(1000);
 const result=await work;
 expect(result.omitted).toBe(1);
 expect(result.html).toContain('Text remains');
 expect(o.fetcher).toHaveBeenCalledOnce();
});
it('never uploads or publishes into a changed account after a late image response',async()=>{
 let current=true,release!:(response:Response)=>void;const o=options({current:()=>current,fetcher:vi.fn<typeof apiFetch>().mockImplementation(()=>new Promise(resolve=>{release=resolve;}))});const work=embedReplyImages(`<img src="mw-rc:0">${image()}`,o);await vi.waitFor(()=>expect(o.fetcher).toHaveBeenCalledOnce());current=false;release(png());await expect(work).rejects.toMatchObject({name:'AbortError'});expect(o.upload).not.toHaveBeenCalled();
});
it('bounds the complete preparation deadline even if an image never responds',async()=>{
 vi.useFakeTimers();const o=options({fetcher:vi.fn<typeof apiFetch>().mockImplementation(()=>new Promise(()=>{}))});const work=embedReplyImages(`<p>Keep reply</p><img src="mw-rc:0">${image()}`,o);await vi.advanceTimersByTimeAsync(90_001);const result=await work;expect(result.html).toContain('Keep reply');expect(result.inline).toEqual([]);expect(result.omitted).toBe(1);expect(o.upload).not.toHaveBeenCalled();
});
it('uses only two image workers for a large signed batch',async()=>{
 const urls=Array.from({length:8},(_,index)=>`https://images.example.org/${index}.png`);let active=0,peak=0;
 const o=options({sign:vi.fn<typeof signContent>().mockResolvedValue({images:urls.map((url,index)=>({url,src:`/api/rc/i/image${index}.signature`})),parts:[],files:[],refused:[]}),fetcher:vi.fn<typeof apiFetch>().mockImplementation(async()=>{peak=Math.max(peak,++active);await new Promise(resolve=>setTimeout(resolve,5));active--;return png();})});
 const result=await embedReplyImages(urls.map((url,index)=>`<img src="mw-rc:${index}">${image(String(index),url)}`).join(''),o);expect(result.inline).toHaveLength(8);expect(peak).toBe(2);
});

it('copies a 23-image reply when each proxy response takes longer than twelve seconds',async()=>{
 vi.useFakeTimers();
 const urls=Array.from({length:23},(_,index)=>`https://images.example.org/slow-${index}.png`);
 const o=options({
  imageLoadBudgetMs:90_000,
  sign:vi.fn<typeof signContent>().mockResolvedValue({images:urls.map((url,index)=>({url,src:`/api/rc/i/slow${index}.signature`})),parts:[],files:[],refused:[]}),
  fetcher:vi.fn<typeof apiFetch>().mockImplementation(()=>new Promise(resolve=>setTimeout(()=>resolve(png()),13_000))),
 });
 const work=embedReplyImages(urls.map((url,index)=>`<img src="mw-rc:${index}">${image(String(index),url)}`).join(''),o);
 await vi.advanceTimersByTimeAsync(13_000*12+1);
 const result=await work;
 expect(result.inline).toHaveLength(23);
 expect(result.omitted).toBe(0);
 expect(o.upload).toHaveBeenCalledTimes(23);
});

it('uses the configured per-image timeout and continues after a stalled image',async()=>{
 vi.useFakeTimers();
 const other='https://images.example.org/other.png';
 const o=options({
  imageLoadBudgetMs:2_000,
  sign:vi.fn<typeof signContent>().mockResolvedValue({images:[{url:remote,src:'/api/rc/i/stalled.signature'},{url:other,src:'/api/rc/i/good.signature'}],parts:[],files:[],refused:[]}),
  fetcher:vi.fn<typeof apiFetch>().mockImplementation(url=>String(url).includes('stalled')?new Promise(()=>{}):Promise.resolve(png())),
 });
 const work=embedReplyImages(`<img src="mw-rc:0"><img src="mw-rc:1">${image()}${image('1',other)}`,o);
 await vi.advanceTimersByTimeAsync(2_001);
 const result=await work;
 expect(result.inline).toHaveLength(1);
 expect(result.omitted).toBe(1);
});
