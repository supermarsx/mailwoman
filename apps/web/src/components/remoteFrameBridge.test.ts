// t68: the /api/rc/frame bridge (crates/mw-server/src/remote-frame.js) takes a
// body only from the app origin, with its token, and only from the window that
// holds it or that window's opener (a detached workspace window is rendered by
// the main window). Another same-origin window or a cross-origin sender holding
// the token is refused.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it, vi } from 'vitest';

const handler = readFileSync(resolve(__dirname, '../../../../crates/mw-server/src/reader-address-handler.js'), 'utf8').replace(/\r\n?/g,'\n');
const source = readFileSync(resolve(__dirname, '../../../../crates/mw-server/src/remote-frame.js'), 'utf8').replace('__MW_PARENT_ORIGIN__','null').replace('__MW_ADDRESS_HANDLER_SOURCE__',JSON.stringify(handler)).replace('__MW_ADDRESS_HANDLER_HASH__',JSON.stringify('fixed-handler-hash'));
const ORIGIN = 'https://mail.example.org';
const TOKEN = 'abcdefghijklmnop1234';

interface Posted { data: { type: string; token: string; revision?: number }; origin: string }
function bridge(options: { opener?: object | null; openerThrows?: boolean } = {}) {
  const posted: Posted[] = [];
  const parent: Record<string, unknown> = { postMessage: (data: Posted['data'], origin: string) => posted.push({ data, origin }) };
  if (options.openerThrows) Object.defineProperty(parent, 'opener', { get() { throw new Error('SecurityError'); } });
  else parent['opener'] = options.opener ?? null;
  let listener: ((event: { origin: string; source: unknown; data: unknown }) => void) | undefined;
  const replaced: string[] = [];
  const sandboxes:string[]=[];
  const frames:Record<string,unknown>[]=[];const afters:unknown[]=[];const removed:unknown[]=[];
  const channels:{port1:{onmessage:((event:{data:unknown})=>void)|null;start:ReturnType<typeof vi.fn>;close:ReturnType<typeof vi.fn>;postMessage:ReturnType<typeof vi.fn>};port2:object}[]=[];
  class Channel {port1={onmessage:null as ((event:{data:unknown})=>void)|null,start:vi.fn(),close:vi.fn(),postMessage:vi.fn()};port2={};constructor(){channels.push(this);}}
  const frame = (): Record<string, unknown> => {
    const element: Record<string, unknown> = { srcdoc: '', style: {},contentWindow:{postMessage:vi.fn()},clientWidth:500,clientHeight:400,getBoundingClientRect:()=>({left:0,top:0}), setAttribute(name:string,value:string) {if(name==='sandbox')sandboxes.push(value);}, addEventListener() {},
      cloneNode: () => frame(), after(next: unknown) { afters.push(next); }, remove() { removed.push(element); }, replaceWith: (next: { srcdoc: string }) => { replaced.push(next.srcdoc); } };
    frames.push(element);
    return element;
  };
  const document = { referrer: '', createElement: frame, body: { append() {} } };
  const location = { hash: `#token=${TOKEN}&origin=${encodeURIComponent(ORIGIN)}`, origin: ORIGIN, search: '', href: ORIGIN + '/api/rc/frame?x=1#t' };
  new Function('location', 'parent', 'document', 'addEventListener','MessageChannel', source)(location, parent, document,
    (type: string, handler: typeof listener) => { if (type === 'message') listener = handler; },Channel);
  const send = (from: unknown, data: unknown, origin = ORIGIN) => listener!({ origin, source: from, data });
  return { parent, posted, replaced, send, sandboxes,frames,channels,afters,removed };
}
const body = (html = '<p>hi</p>') => ({ type: 'mw-reader-frame', token: TOKEN, html, revision: 1 });

it('holds app-owned font bytes for the matching child revision and refuses stale or unauthorized font messages',()=>{
 const frame=bridge();frame.send(frame.parent,body('<pre data-mw-plain-text>Plain</pre>'));
 const font={type:'mw-reader-plain-font',token:TOKEN,revision:1,faces:[{data:new ArrayBuffer(64),unicodeRange:'U+0000-00FF'}]};
 frame.send(frame.parent,font);
 frame.send({}, {...font,faces:[]});
 frame.send(frame.parent,{...font,token:'invalid',faces:[]});
 frame.send(frame.parent,{...font,revision:2,faces:[]});
 const child=frame.frames.at(-1)!.contentWindow as {postMessage:ReturnType<typeof vi.fn>};
 frame.send(child,{type:'mw-reader-address-ready'},'null');
 const init=child.postMessage.mock.calls[0]![0] as {nonce:string};
 expect(frame.channels[0]!.port1.postMessage).toHaveBeenCalledExactlyOnceWith({type:'plain-font',nonce:init.nonce,revision:1,faces:font.faces});
 frame.send(frame.parent,{...body(),revision:2});
 frame.send(frame.parent,font);
 expect(frame.channels[0]!.port1.postMessage).toHaveBeenCalledTimes(1);
});

it('forwards image progress only from the authenticated current child with consistent bounded counts',()=>{
 const frame=bridge();frame.send(frame.parent,body());
 const child=frame.frames.at(-1)!.contentWindow as {postMessage:ReturnType<typeof vi.fn>};frame.send(child,{type:'mw-reader-address-ready'},'null');
 const init=child.postMessage.mock.calls[0]![0] as {nonce:string;revision:number};const port=frame.channels[0]!.port1;
 const value={...init,type:'image-progress',loaded:2,failed:1,pending:3,total:6};const before=frame.posted.length;
 for(const data of [{...value,nonce:'wrong'},{...value,revision:2},{...value,total:7},{...value,loaded:-1},{...value,pending:NaN},{...value,failed:0.5},{...value,total:1_000_001}])port.onmessage!({data});
 expect(frame.posted).toHaveLength(before);port.onmessage!({data:value});expect(frame.posted.at(-1)).toEqual({data:{type:'mw-reader-image-progress',token:TOKEN,revision:1,loaded:2,failed:1,pending:3,total:6},origin:ORIGIN});
 frame.send(frame.parent,{...body(),revision:2});const count=frame.posted.length;port.onmessage!({data:value});expect(frame.posted).toHaveLength(count);
});

it('announces itself to its parent and takes a body from the parent', () => {
  const frame = bridge();
  expect(frame.posted).toEqual([{ data: { type: 'mw-reader-ready', token: TOKEN }, origin: ORIGIN }]);
  frame.send(frame.parent, body());
  expect(frame.replaced).toHaveLength(1);expect(frame.replaced[0]).toContain('<p>hi</p>');
});

it('takes a body from the opener of a detached window, and answers its ping', () => {
  const main = {};
  const frame = bridge({ opener: main });
  frame.send(main, { type: 'mw-reader-ping', token: TOKEN });
  expect(frame.posted).toHaveLength(2);
  frame.send(main, body('<p>detached</p>'));
  expect(frame.replaced).toHaveLength(1);expect(frame.replaced[0]).toContain('<p>detached</p>');
});

it('refuses another same-origin window, a wrong token and a cross-origin sender', () => {
  const main = {}, stranger = {};
  const frame = bridge({ opener: main });
  frame.send(stranger, body('<p>stranger</p>'));
  frame.send(stranger, { type: 'mw-reader-ping', token: TOKEN });
  frame.send(null, body('<p>no source</p>'));
  frame.send(main, { ...body('<p>bad token</p>'), token: 'zzzzzzzzzzzzzzzzzzzz' });
  frame.send(main, body('<p>cross origin</p>'), 'https://evil.example');
  frame.send(frame.parent, body('<p>cross origin parent</p>'), 'null');
  expect(frame.replaced).toEqual([]);
  expect(frame.posted).toHaveLength(1);
});

it('refuses everything but its parent when it has no readable opener', () => {
  const stranger = {};
  for (const frame of [bridge({ opener: null }), bridge({ openerThrows: true })]) {
    frame.send(stranger, body('<p>stranger</p>'));
    frame.send(frame.parent, body());
    expect(frame.replaced).toHaveLength(1);expect(frame.replaced[0]).toContain('<p>hi</p>');
  }
});

it('permits only popups after authenticated explicit consent and revokes them on the next document',()=>{
 const frame=bridge();expect(frame.sandboxes).toEqual(['']);
 frame.send({}, {...body(),linksEnabled:true});expect(frame.sandboxes).toEqual(['']);
 frame.send(frame.parent,{...body(),linksEnabled:true});expect(frame.sandboxes.at(-1)).toBe('allow-scripts allow-popups allow-popups-to-escape-sandbox');
 frame.send(frame.parent,{...body(),revision:2,linksEnabled:'true'});expect(frame.sandboxes.at(-1)).toBe('allow-scripts');
 frame.send(frame.parent,{...body(),revision:3});expect(frame.sandboxes.at(-1)).toBe('allow-scripts');
 expect(frame.sandboxes.every(tokens=>!tokens.includes('allow-same-origin')&&!tokens.includes('allow-top-navigation'))).toBe(true);
});

it('preserves layout but removes sender scripts/handlers and replaces permissive script policies with only the fixed hash',()=>{
 const frame=bridge();
 frame.send(frame.parent,body('<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; script-src * \'unsafe-inline\'; script-src-elem *"><style>.logo{padding:9px}</style><table class="logo" onclick="evil()"><tr><td>A</td></tr></table><script>evil()</script>'));
 const doc=new DOMParser().parseFromString(frame.replaced[0]!, 'text/html');
 expect(doc.querySelector('table')?.className).toBe('logo');expect(doc.querySelector('style')?.textContent).toBe('.logo{padding:9px}');
 expect(doc.querySelector('[onclick]')).toBeNull();expect(doc.querySelectorAll('script')).toHaveLength(1);expect(doc.querySelector('script')?.textContent).toBe(handler);
 expect(doc.querySelector('meta')?.getAttribute('content')).toBe("default-src 'none'; img-src data:; script-src 'sha256-fixed-handler-hash'; script-src-attr 'none'");
});

it('binds address events to the exact opaque child, fresh document channel, nonce and revision, and closes replaced ports',()=>{
 const bridgeFrame=bridge();bridgeFrame.send(bridgeFrame.parent,body());
 const child=bridgeFrame.frames.at(-1)!.contentWindow as {postMessage:ReturnType<typeof vi.fn>};
 bridgeFrame.send({}, {type:'mw-reader-address-ready'},'null');expect(bridgeFrame.channels).toHaveLength(0);
 bridgeFrame.send(child,{type:'mw-reader-address-ready'},ORIGIN);expect(bridgeFrame.channels).toHaveLength(0);
 bridgeFrame.send(child,{type:'mw-reader-address-ready'},'null');expect(bridgeFrame.channels).toHaveLength(1);
 const init=child.postMessage.mock.calls[0]![0] as {nonce:string;revision:number};
 const port=bridgeFrame.channels[0]!.port1;
 const value={type:'address-context',...init,address:'A@example.org',x:20,y:30};value.type='address-context';
 const before=bridgeFrame.posted.length;
 for(const data of [{...value,nonce:'wrong'},{...value,revision:2},{...value,x:501},{...value,y:NaN}])port.onmessage!({data});
 expect(bridgeFrame.posted).toHaveLength(before);
 port.onmessage!({data:value});expect(bridgeFrame.posted.at(-1)?.data).toMatchObject({type:'mw-reader-address-context',address:'A@example.org',revision:1,x:20,y:30});
 bridgeFrame.send(bridgeFrame.parent,{...body(),revision:2});expect(port.close).toHaveBeenCalledOnce();
 const count=bridgeFrame.posted.length;port.onmessage!({data:value});expect(bridgeFrame.posted).toHaveLength(count);
});

it('accepts parsed-body readiness only through the current authenticated channel and acknowledges each document once',()=>{
 const frame=bridge();frame.send(frame.parent,body());
 const child=frame.frames.at(-1)!.contentWindow as {postMessage:ReturnType<typeof vi.fn>};
 frame.send(child,{type:'mw-reader-address-ready'},'null');
 const init=child.postMessage.mock.calls[0]![0] as {nonce:string;revision:number};const port=frame.channels[0]!.port1;
 const parsed={...init,type:'displayed'};
 port.onmessage!({data:{...parsed,nonce:'wrong'}});port.onmessage!({data:{...parsed,revision:2}});
 expect(frame.posted.filter(value=>value.data.type==='mw-reader-displayed')).toHaveLength(0);
 port.onmessage!({data:parsed});port.onmessage!({data:parsed});
 expect(frame.posted.filter(value=>value.data.type==='mw-reader-displayed')).toEqual([{data:{type:'mw-reader-displayed',token:TOKEN,revision:1},origin:ORIGIN}]);
 frame.send(frame.parent,{...body(),revision:2});port.onmessage!({data:parsed});
 expect(frame.posted.filter(value=>value.data.type==='mw-reader-displayed')).toHaveLength(1);
});

function ready(frame:ReturnType<typeof bridge>,html='<p>hi</p>'){
 frame.send(frame.parent,body(html));
 const child=frame.frames.at(-1)!.contentWindow as {postMessage:ReturnType<typeof vi.fn>};frame.send(child,{type:'mw-reader-address-ready'},'null');
 return {child,init:child.postMessage.mock.calls.at(-1)![0] as {nonce:string;revision:number;prefixes:string[]},port:frame.channels.at(-1)!.port1 as unknown as {onmessage:(e:{data:unknown})=>void}};
}
it('tells the document which signed handle prefixes it may patch toward',()=>{
 const frame=bridge();const {init}=ready(frame);
 expect(init.prefixes).toEqual([`${ORIGIN}/api/rc/i/`,`${ORIGIN}/api/rc/p/`]);
});
it('relays a parent hot patch to the current document over its port, and its result back',()=>{
 const frame=bridge();const {init,port}=ready(frame);
 const channel=frame.channels[0]!.port1 as unknown as {postMessage?:ReturnType<typeof vi.fn>};channel.postMessage=vi.fn();
 const ops=[{s:'b',i:0,a:'src',v:`${ORIGIN}/api/rc/i/a`}];
 frame.send(frame.parent,{type:'mw-reader-patch',token:TOKEN,revision:1,id:4,ops});
 expect(channel.postMessage).toHaveBeenCalledWith({type:'patch',nonce:init.nonce,revision:1,id:4,ops});
 port.onmessage({data:{type:'patch-result',nonce:init.nonce,revision:1,id:4,ok:true}});
 expect(frame.posted.at(-1)).toEqual({data:{type:'mw-reader-patched',token:TOKEN,revision:1,id:4,ok:true},origin:ORIGIN});
 port.onmessage({data:{type:'patch-result',nonce:'wrong',revision:1,id:4,ok:true}});
 expect(frame.posted.filter(p=>p.data.type==='mw-reader-patched')).toHaveLength(1);
});
it('refuses patches from strangers, wrong tokens, stale revisions and malformed operations',()=>{
 const frame=bridge();ready(frame);
 const channel=frame.channels[0]!.port1 as unknown as {postMessage?:ReturnType<typeof vi.fn>};channel.postMessage=vi.fn();
 const good={type:'mw-reader-patch',token:TOKEN,revision:1,id:1,ops:[{s:'b',i:0,a:'src',v:'x'}]};
 frame.send({},good);frame.send(frame.parent,good,'https://evil.test');frame.send(frame.parent,{...good,token:'other'});
 expect(channel.postMessage).not.toHaveBeenCalled();expect(frame.posted.filter(p=>p.data.type==='mw-reader-patched')).toHaveLength(0);
 for(const bad of [{...good,revision:9},{...good,ops:[{s:'x',i:0,a:'src',v:'x'}]},{...good,ops:[{s:'b',i:0,a:'href',v:'x'}]},{...good,ops:[{s:'b',i:0,a:'src',v:5}]},{...good,ops:'no'},{...good,id:'1'}])
  frame.send(frame.parent,bad);
 expect(channel.postMessage).not.toHaveBeenCalled();
 expect(frame.posted.filter(p=>p.data.type==='mw-reader-patched').every(p=>(p.data as unknown as {ok:boolean}).ok===false)).toBe(true);
});
it('swaps a same-message refresh in beside the shown document and only commits when it has loaded',()=>{
 const frame=bridge();ready(frame);const shown=frame.frames.at(-1)!;
 frame.send(frame.parent,{...body('<p>next</p>'),revision:2,swap:true,linksEnabled:true});
 const next=frame.frames.at(-1)!;
 expect(frame.afters).toEqual([next]);expect(frame.replaced).toHaveLength(1);
 expect(frame.sandboxes.at(-1)).toBe('allow-scripts allow-popups allow-popups-to-escape-sandbox');
 expect(shown).not.toBe(next);expect(frame.removed).toHaveLength(0);
 expect(frame.posted.some(p=>p.data.type==='mw-reader-displayed'&&p.data.revision===2)).toBe(false);
});

it('forwards bounded scroll positions only from the current authenticated document port',()=>{
 const h=bridge();h.send(h.parent,body());const child=h.frames.at(-1)!.contentWindow as {postMessage:ReturnType<typeof vi.fn>};h.send(child,{type:'mw-reader-address-ready'},'null');
 const init=child.postMessage.mock.calls[0]![0] as {nonce:string;revision:number};const port=h.channels[0]!.port1;
 const value={type:'scroll',nonce:init.nonce,x:0,y:120};const before=h.posted.length;
 for(const data of [{...value,nonce:'wrong'},{...value,y:-1},{...value,y:NaN},{...value,y:1e7},{...value,maxY:-1},{...value,maxY:Infinity}])port.onmessage!({data});
 expect(h.posted).toHaveLength(before);port.onmessage!({data:value});expect(h.posted.at(-1)).toEqual({data:{type:'mw-reader-scroll',token:TOKEN,revision:1,y:120},origin:ORIGIN});
 port.onmessage!({data:{...value,y:0,maxY:0}});expect(h.posted.at(-1)).toEqual({data:{type:'mw-reader-scroll',token:TOKEN,revision:1,y:0,maxY:0},origin:ORIGIN});
 h.send(h.parent,{...body(),revision:2});const count=h.posted.length;port.onmessage!({data:value});expect(h.posted).toHaveLength(count);
});


it('forwards retry policy only from the trusted parent for the current document',()=>{
 const h=bridge();h.send(h.parent,{...body(),imageRetryPolicy:{attempts:3,delayMs:5000}});
 const child=h.frames.at(-1)!.contentWindow as {postMessage:ReturnType<typeof vi.fn>};h.send(child,{type:'mw-reader-address-ready'},'null');
 const init=child.postMessage.mock.calls[0]![0] as {nonce:string;imageRetryPolicy:unknown};
 expect(init.imageRetryPolicy).toEqual({attempts:3,delayMs:5000});
 const port=h.channels[0]!.port1 as unknown as {postMessage:ReturnType<typeof vi.fn>};port.postMessage=vi.fn();
 const policy={type:'mw-reader-image-retry-policy',token:TOKEN,revision:1,policy:{attempts:0,delayMs:5000}};
 h.send({},policy);h.send(h.parent,policy,'https://evil.test');h.send(h.parent,{...policy,token:'wrong'});h.send(h.parent,{...policy,revision:2});h.send(h.parent,{...policy,policy:{attempts:100,delayMs:1}});
 expect(port.postMessage).not.toHaveBeenCalled();
 h.send(h.parent,policy);expect(port.postMessage).toHaveBeenCalledWith({type:'retry-policy',nonce:init.nonce,revision:1,policy:policy.policy});
});
