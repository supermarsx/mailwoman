import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {expect,it,vi} from 'vitest';

const source=readFileSync(resolve(__dirname,'../../../../crates/mw-server/src/reader-address-handler.js'),'utf8');

function frame(html:string){
 const doc=document.implementation.createHTMLDocument('Message');doc.body.innerHTML=html;
 Object.defineProperty(doc,'readyState',{value:'complete'});
 const parent={postMessage:vi.fn()},port={start:vi.fn(),postMessage:vi.fn(),close:vi.fn(),onmessage:null as null|((event:{data:unknown})=>void)};
 const listeners=new Map<string,(event:unknown)=>void>();
 const start=(prefixes:string[]=[],imageRetryPolicy:{attempts:number;delayMs:number}|null={attempts:4,delayMs:500})=>{
  new Function('document','parent','addEventListener','removeEventListener',source)(doc,parent,(type:string,listener:(event:unknown)=>void)=>listeners.set(type,listener),(type:string)=>listeners.delete(type));
  listeners.get('message')!({source:parent,origin:'null',data:{type:'mw-reader-address-init',nonce:'a'.repeat(48),revision:1,prefixes,imageRetryPolicy},ports:[port]});
 };
 return {doc,start,close:()=>listeners.get('pagehide')!({}),port};
}
function resource(image:HTMLImageElement,complete:boolean,width:number){
 Object.defineProperty(image,'complete',{configurable:true,value:complete});
 Object.defineProperty(image,'naturalWidth',{configurable:true,value:width});
}
const mutations=async()=>{await Promise.resolve();await Promise.resolve();};
const progress=(f:ReturnType<typeof frame>)=>f.port.postMessage.mock.calls.map(call=>call[0] as Record<string,unknown>).filter(value=>value.type==='image-progress').at(-1);

it('reports consistent live admitted-image totals across cache, failures, retries and source removal',async()=>{
 const empty='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
 const f=frame(`<img src="/slow"><img src="/cached"><img src="/failed"><img src="${empty}"><img src="mw-rc:0"><img>`);
 const [slow,cached,failed,blocked]=Array.from(f.doc.images);resource(slow!,false,0);resource(cached!,true,32);resource(failed!,true,0);resource(blocked!,true,1);f.start();await mutations();
 expect(progress(f)).toEqual({type:'image-progress',nonce:'a'.repeat(48),revision:1,loaded:1,failed:1,pending:1,total:3});
 resource(slow!,true,64);slow!.dispatchEvent(new Event('load'));await mutations();expect(progress(f)).toMatchObject({loaded:2,failed:1,pending:0,total:3});
 resource(failed!,false,0);failed!.src='/retry';await mutations();expect(progress(f)).toMatchObject({loaded:2,failed:0,pending:1,total:3});
 resource(failed!,true,48);failed!.dispatchEvent(new Event('load'));failed!.dispatchEvent(new Event('load'));await mutations();expect(progress(f)).toMatchObject({loaded:3,failed:0,pending:0,total:3});
 slow!.remove();cached!.removeAttribute('src');await mutations();expect(progress(f)).toMatchObject({loaded:1,failed:0,pending:0,total:1});
 failed!.remove();await mutations();expect(progress(f)).toMatchObject({loaded:0,failed:0,pending:0,total:0});
 f.close();
});

it('batches burst image updates and ignores queued reports from a replaced document',async()=>{
 const f=frame('<img src="/one"><img src="/two">');const [one,two]=Array.from(f.doc.images);resource(one!,false,0);resource(two!,false,0);f.start();await mutations();f.port.postMessage.mockClear();
 resource(one!,true,20);resource(two!,true,20);one!.dispatchEvent(new Event('load'));two!.dispatchEvent(new Event('load'));await mutations();
 expect(f.port.postMessage.mock.calls.filter(call=>call[0].type==='image-progress')).toHaveLength(1);
 expect(progress(f)).toMatchObject({loaded:2,failed:0,pending:0,total:2});
 f.port.postMessage.mockClear();resource(one!,false,0);one!.src='/retry';await Promise.resolve();f.close();await mutations();expect(progress(f)).toBeUndefined();
});

it('keeps sender sizing and styles while slow, then settles load/error without waiting to display text',()=>{
 const f=frame('<p>Readable now</p><img src="/slow" width="640" height="320" style="width:50%;aspect-ratio:2;background:red"><img src="/failure" alt="Banner">');
 const [slow,failed]=Array.from(f.doc.images);resource(slow!,false,0);resource(failed!,false,0);
 const authored=slow!.getAttribute('style');f.start();
 expect(f.port.postMessage).toHaveBeenCalledWith(expect.objectContaining({type:'displayed'}));
 expect(slow!.dataset.mwImageState).toBe('loading');expect(slow!.hasAttribute('data-mw-image-unsized')).toBe(false);
 expect(slow!.getAttribute('width')).toBe('640');expect(slow!.getAttribute('height')).toBe('320');expect(slow!.getAttribute('style')).toBe(authored);
 expect(failed!.hasAttribute('data-mw-image-unsized')).toBe(true);
 resource(slow!,true,640);slow!.dispatchEvent(new Event('load'));
 resource(failed!,true,0);failed!.dispatchEvent(new Event('error'));
 expect(slow!.dataset.mwImageState).toBe('loaded');expect(failed!.dataset.mwImageState).toBe('error');
 expect(failed!.hasAttribute('data-mw-image-unsized')).toBe(false);expect(slow!.getAttribute('style')).toBe(authored);f.close();
});

it('recognizes cached success/failure and empty images without animating them',()=>{
 const f=frame('<img src="/cached"><img src="/broken"><img><img src="/tiny" width="1" height="1">');
 const [cached,broken,empty,tiny]=Array.from(f.doc.images);resource(cached!,true,20);resource(broken!,true,0);resource(tiny!,false,0);f.start();
 expect(cached!.dataset.mwImageState).toBe('loaded');expect(broken!.dataset.mwImageState).toBe('error');expect(empty!.dataset.mwImageState).toBeUndefined();
 expect(tiny!.dataset.mwImageState).toBe('loading');expect(tiny!.hasAttribute('data-mw-image-unsized')).toBe(false);f.close();
});

it('handles in-place retry, cached source changes and dynamically inserted images',async()=>{
 const f=frame('<img src="/failed" width="120" height="60">');const image=f.doc.images[0]!;resource(image,true,0);f.start();
 resource(image,false,0);image.src='/retry';await mutations();expect(image.dataset.mwImageState).toBe('loading');
 resource(image,true,120);image.dispatchEvent(new Event('load'));expect(image.dataset.mwImageState).toBe('loaded');
 image.src='/cached';await mutations();expect(image.dataset.mwImageState).toBe('loaded');
 const inserted=f.doc.createElement('img');resource(inserted,false,0);inserted.src='/new';f.doc.body.append(inserted);await mutations();expect(inserted.dataset.mwImageState).toBe('loading');
 image.removeAttribute('src');await mutations();expect(image.dataset.mwImageState).toBeUndefined();f.close();
});

it('disconnects image events and queued retry mutations when a message document is replaced',async()=>{
 const old=frame('<img src="/old">');const image=old.doc.images[0]!;resource(image,false,0);old.start();image.src='/old-retry';old.close();
 const next=frame('<img src="/new">');const current=next.doc.images[0]!;resource(current,false,0);next.start();
 resource(image,true,100);image.dispatchEvent(new Event('load'));await mutations();
 expect(image.dataset.mwImageState).toBe('loading');expect(current.dataset.mwImageState).toBe('loading');expect(old.port.close).toHaveBeenCalledOnce();next.close();
});


it('bounds inline-part retries and leaves remote-image classification and retries to the parent',()=>{
 vi.useFakeTimers();
 try{
  const f=frame('<img src="https://mail.test/api/rc/p/part.sig"><img src="https://mail.test/api/rc/i/image.sig"><img src="https://other.test/image">');
  const images=Array.from(f.doc.images);images.forEach(image=>resource(image,true,0));
  f.start(['https://mail.test/api/rc/p/','https://mail.test/api/rc/i/']);
  const writes=images.map(image=>vi.spyOn(image,'setAttribute'));
  for(let attempt=0;attempt<6;attempt++){images.forEach(image=>image.dispatchEvent(new Event('error')));vi.advanceTimersByTime(10000);}
  expect(writes[0]!.mock.calls.filter(([key])=>key==='src')).toHaveLength(4);
  expect(writes[1]!.mock.calls.filter(([key])=>key==='src')).toHaveLength(0);
  expect(writes[2]!.mock.calls.filter(([key])=>key==='src')).toHaveLength(0);
  f.close();
 }finally{vi.useRealTimers();}
});

it('recovers inline failures observed before the bridge starts and cancels pending retries on replacement',()=>{
 vi.useFakeTimers();
 try{
  const f=frame('<img src="https://mail.test/api/rc/p/part.sig">');const image=f.doc.images[0]!;resource(image,true,0);const writes=vi.spyOn(image,'setAttribute');
  f.start(['https://mail.test/api/rc/p/']);
  image.dispatchEvent(new Event('error'));image.dispatchEvent(new Event('error'));
  vi.advanceTimersByTime(1200);expect(writes.mock.calls.filter(([key])=>key==='src')).toHaveLength(1);
  image.dispatchEvent(new Event('error'));f.close();vi.advanceTimersByTime(20000);expect(writes.mock.calls.filter(([key])=>key==='src')).toHaveLength(1);
 }finally{vi.useRealTimers();}
});


it('does not retry any failed image when the authenticated policy disables retries',()=>{
 vi.useFakeTimers();
 try{
  const f=frame('<img src="https://mail.test/api/rc/p/part.sig"><img src="https://mail.test/api/rc/i/image.sig">');
  const images=Array.from(f.doc.images);images.forEach(image=>resource(image,true,0));
  const writes=images.map(image=>vi.spyOn(image,'setAttribute'));
  f.start(['https://mail.test/api/rc/p/','https://mail.test/api/rc/i/'],{attempts:0,delayMs:500});
  for(let round=0;round<6;round++){images.forEach(image=>image.dispatchEvent(new Event('error')));vi.advanceTimersByTime(60000);}
  for(const write of writes)expect(write.mock.calls.filter(([key])=>key==='src')).toHaveLength(0);
  f.close();
 }finally{vi.useRealTimers();}
});

it('revokes scheduled inline retries immediately and accepts policy only on the current authenticated port',()=>{
 vi.useFakeTimers();
 try{
  const f=frame('<img src="https://mail.test/api/rc/p/part.sig">');const image=f.doc.images[0]!;resource(image,true,0);
  const write=vi.spyOn(image,'setAttribute');f.start(['https://mail.test/api/rc/p/'],{attempts:3,delayMs:500});
  f.port.onmessage!({data:{type:'retry-policy',nonce:'wrong',revision:1,policy:{attempts:0,delayMs:500}}});
  vi.advanceTimersByTime(1000);expect(write.mock.calls.filter(([key])=>key==='src')).toHaveLength(1);
  image.dispatchEvent(new Event('error'));
  f.port.onmessage!({data:{type:'retry-policy',nonce:'a'.repeat(48),revision:1,policy:{attempts:0,delayMs:500}}});
  vi.advanceTimersByTime(60000);expect(write.mock.calls.filter(([key])=>key==='src')).toHaveLength(1);
  f.close();
 }finally{vi.useRealTimers();}
});

it.each([0,403,413,415,429,503])('handles inline response status %i without retrying permanent failures',status=>{
 vi.useFakeTimers();
 try{
  const f=frame('<img src="https://mail.test/api/rc/p/part.sig">');
  const image=f.doc.images[0]!;
  resource(image,true,0);
  vi.stubGlobal('performance',{getEntriesByName:(name:string)=>name===image.src?[{responseStatus:status}]:[]});
  const writes=vi.spyOn(image,'setAttribute');
  f.start(['https://mail.test/api/rc/p/']);
  image.dispatchEvent(new Event('error'));
  vi.advanceTimersByTime(1200);
  expect(writes.mock.calls.filter(([key])=>key==='src')).toHaveLength([403,413,415].includes(status)?0:1);
  f.close();
 }finally{vi.unstubAllGlobals();vi.useRealTimers();}
});
