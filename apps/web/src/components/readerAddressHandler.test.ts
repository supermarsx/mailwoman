import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {expect,it,vi} from 'vitest';
import {normalizeContactAddress} from '../modules/contacts/contactAddress.ts';
const source=readFileSync(resolve(__dirname,'../../../../crates/mw-server/src/reader-address-handler.js'),'utf8');
function handler(fontFace?: typeof FontFace){
 const parent={postMessage:vi.fn()};const port={start:vi.fn(),postMessage:vi.fn(),close:vi.fn()};
 const listeners=new Map<string,(event:Record<string,unknown>)=>void>();
 let context:((event:Record<string,unknown>)=>void)|undefined;
 const documentListeners=new Map<string,(event?:Record<string,unknown>)=>void>();
 const doc={readyState:'loading',body:document.createElement('body'),querySelectorAll:()=>[],removeEventListener:(type:string)=>documentListeners.delete(type),addEventListener:(type:string,fn:typeof context)=>{if(type==='contextmenu')context=fn;else if(fn){const previous=documentListeners.get(type);documentListeners.set(type,event=>{previous?.(event);fn(event as never);});}},caretPositionFromPoint:()=>null as {offsetNode:Text;offset:number}|null,createRange:()=>({setStart:vi.fn(),setEnd:vi.fn(),getClientRects:()=>[{left:0,right:999,top:0,bottom:999}]})};
 const fonts={add:vi.fn()};
 new Function('document','parent','addEventListener','removeEventListener','FontFace',source)(Object.assign(doc,{fonts}),parent,(type:string,fn:(event:Record<string,unknown>)=>void)=>listeners.set(type,fn),(type:string)=>listeners.delete(type),fontFace);
 const init={source:parent,origin:'null',data:{type:'mw-reader-address-init',nonce:'a'.repeat(48),revision:1},ports:[port]};
 const anchor=document.createElement('a');
 const event={isTrusted:true,defaultPrevented:false,target:anchor,clientX:12,clientY:20,preventDefault:vi.fn()};
 return {parent,port,listeners,init,anchor,event,doc,fonts,documentListeners,context:()=>context!(event)};
}
it('installs only validated byte-backed fonts in the current styled plain-text document',async()=>{
 const create=vi.fn();
 const fontFace=function(this:{load:()=>Promise<unknown>},...args:unknown[]){create(...args);this.load=async()=>this;} as unknown as typeof FontFace;
 const h=handler(fontFace);h.listeners.get('message')!(h.init);
 const port=h.port as typeof h.port&{onmessage:(event:{data:unknown})=>void};
 const data=new ArrayBuffer(48);new DataView(data).setUint32(0,0x774f4632);
 const font={type:'plain-font',nonce:'a'.repeat(48),revision:1,faces:[{data,unicodeRange:'U+0000-00FF'}]};
 port.onmessage({data:font});expect(create).not.toHaveBeenCalled();
 h.doc.body.innerHTML='<pre data-mw-plain-text>Plain</pre>';
 port.onmessage({data:{...font,revision:2}});
 port.onmessage({data:{...font,faces:[{data:'https://external.test/font',unicodeRange:'U+0000-00FF'}]}});
 port.onmessage({data:{...font,faces:[{data,unicodeRange:'invalid'}]}});
 expect(create).not.toHaveBeenCalled();
 port.onmessage({data:font});
 expect(create).toHaveBeenCalledExactlyOnceWith('Noto Sans Light',data,expect.objectContaining({unicodeRange:'U+0000-00FF',weight:'100 900'}));
 await vi.waitFor(()=>expect(h.fonts.add).toHaveBeenCalledTimes(1));
});
it('requires the opaque parent authenticated one-shot channel and a trusted real context gesture',()=>{
 const h=handler();h.anchor.href='mailto:Case@EXAMPLE.ORG';
 h.context();expect(h.event.preventDefault).not.toHaveBeenCalled();
 const initialize=h.listeners.get('message')!;
 initialize({...h.init,source:{}});initialize({...h.init,origin:'https://mail.example'});initialize({...h.init,data:{...h.init.data,nonce:'bad'}});expect(h.port.start).not.toHaveBeenCalled();
 initialize(h.init);expect(h.port.start).toHaveBeenCalledOnce();expect(h.listeners.has('message')).toBe(false);
 h.event.isTrusted=false;h.context();expect(h.event.preventDefault).not.toHaveBeenCalled();
 h.event.isTrusted=true;h.context();expect(h.event.preventDefault).toHaveBeenCalledOnce();expect(h.port.postMessage).toHaveBeenCalledWith({type:'address-context',nonce:'a'.repeat(48),revision:1,address:'Case@example.org',x:12,y:20});
 h.listeners.get('pagehide')!({});expect(h.port.close).toHaveBeenCalledOnce();
});
it('matches shared canonical mailbox validation for aliases, quoted/EAI/literals and refuses action injection',()=>{
 const h=handler();h.listeners.get('message')!(h.init);
 for(const candidate of ['Case+tag@EXAMPLE.ORG','"First Last"@EXAMPLE.ORG','José@EXAMPLE.ORG','a@[127.0.0.1]','a@[IPv6:::1]','not an address','a@example.org,b@example.org','a@example.org\r\nbcc:x@y.org','a@exa;mple.org','a@.example.org']){
  h.anchor.setAttribute('data-mw-contact-address',candidate);const previous=h.port.postMessage.mock.calls.length;h.context();const expected=normalizeContactAddress(candidate);
  if(expected)expect(h.port.postMessage.mock.calls.at(-1)?.[0]).toMatchObject({address:expected});else expect(h.port.postMessage).toHaveBeenCalledTimes(previous);
 }
});
it('ignores mailto header actions and preserves ordinary non-email context menus',()=>{
 const h=handler();h.listeners.get('message')!(h.init);
 h.anchor.href='mailto:A@EXAMPLE.ORG?bcc=hidden@example.org';h.context();expect(h.port.postMessage.mock.calls[0]?.[0]).toMatchObject({address:'A@example.org'});
 h.port.postMessage.mockClear();h.event.preventDefault.mockClear();
 for(const value of ['https://example.org','javascript:evil()','mailto:a@example.org,b@example.org','mailto:a%0Ab@example.org']){h.anchor.setAttribute('href',value);h.context();}
 expect(h.port.postMessage).not.toHaveBeenCalled();expect(h.event.preventDefault).not.toHaveBeenCalled();
});

it('preserves native web URL context instead of treating URL userinfo as an email local part',()=>{
 const h=handler();h.listeners.get('message')!(h.init);
 const text=document.createTextNode('Visit https://person@example.org today');
 h.doc.caretPositionFromPoint=()=>({offsetNode:text,offset:22});h.context();
 expect(h.port.postMessage).not.toHaveBeenCalled();expect(h.event.preventDefault).not.toHaveBeenCalled();
});

it('announces readable content after DOM parsing without waiting for image load, and removes pending listeners on replacement',()=>{
 const h=handler();h.listeners.get('message')!(h.init);
 expect(h.port.postMessage).not.toHaveBeenCalled();
 h.documentListeners.get('DOMContentLoaded')!();
 expect(h.port.postMessage).toHaveBeenCalledWith({type:'displayed',nonce:'a'.repeat(48),revision:1});
 h.listeners.get('pagehide')!({});expect(h.documentListeners.has('DOMContentLoaded')).toBe(false);
 const loaded=handler();loaded.doc.readyState='complete';loaded.listeners.get('message')!(loaded.init);
 expect(loaded.port.postMessage).toHaveBeenCalledWith({type:'displayed',nonce:'a'.repeat(48),revision:1});
});

it('only trusted clicks and Enter activate in-app compose over the authenticated channel',()=>{
 const h=handler();h.anchor.setAttribute('data-mw-contact-address','Case@example.org');
 h.listeners.get('message')!(h.init);
 const click={...h.event,type:'click',button:0};
 h.documentListeners.get('click')!(click as never);
 expect(h.port.postMessage).toHaveBeenCalledWith(expect.objectContaining({type:'address-context',address:'Case@example.org',compose:true}));
 h.port.postMessage.mockClear();h.documentListeners.get('click')!({...click,isTrusted:false} as never);expect(h.port.postMessage).not.toHaveBeenCalled();
 h.documentListeners.get('keydown')!({...h.event,type:'keydown',key:'Enter'} as never);expect(h.port.postMessage).toHaveBeenCalledWith(expect.objectContaining({compose:true}));
});

it('relays only trusted noneditable Ctrl+A after the parent enables routing',()=>{
 const h=handler();h.listeners.get('message')!(h.init);
 const key={...h.event,stopPropagation:vi.fn(),type:'keydown',key:'a',ctrlKey:true,metaKey:false,shiftKey:false,altKey:false,isComposing:false};
 h.documentListeners.get('keydown')!(key as never);expect(h.port.postMessage).not.toHaveBeenCalled();
 const port=h.port as typeof h.port&{onmessage:(event:{data:unknown})=>void};
 port.onmessage({data:{type:'select-policy',nonce:'wrong',revision:1,enabled:true}});h.documentListeners.get('keydown')!(key as never);expect(h.port.postMessage).not.toHaveBeenCalled();
 port.onmessage({data:{type:'select-policy',nonce:'a'.repeat(48),revision:1,enabled:true}});
 for(const patch of [{isTrusted:false},{altKey:true},{shiftKey:true},{metaKey:true},{isComposing:true},{target:document.createElement('input')}])h.documentListeners.get('keydown')!({...key,...patch} as never);
 expect(h.port.postMessage).not.toHaveBeenCalled();h.documentListeners.get('keydown')!(key as never);
 expect(h.port.postMessage).toHaveBeenCalledWith({type:'select-all-request',nonce:'a'.repeat(48),revision:1});expect(key.preventDefault).toHaveBeenCalledOnce();
 port.onmessage({data:{type:'select-policy',nonce:'a'.repeat(48),revision:1,enabled:false}});h.port.postMessage.mockClear();h.documentListeners.get('keydown')!(key as never);expect(h.port.postMessage).not.toHaveBeenCalled();
});

it('accepts only a current nonce-bound fixed body selection command',()=>{
 const h=handler();h.listeners.get('message')!(h.init);
 const range={selectNodeContents:vi.fn()},selection={removeAllRanges:vi.fn(),addRange:vi.fn()};
 const create=vi.spyOn(h.doc,'createRange').mockReturnValue(range as never),get=vi.spyOn(window,'getSelection').mockReturnValue(selection as never);
 const port=h.port as typeof h.port&{onmessage:(event:{data:unknown})=>void};
 for(const data of [{type:'select-body',nonce:'wrong',revision:1},{type:'select-body',nonce:'a'.repeat(48),revision:2},{type:'execute',nonce:'a'.repeat(48),revision:1}])port.onmessage({data});
 expect(create).not.toHaveBeenCalled();port.onmessage({data:{type:'select-body',nonce:'a'.repeat(48),revision:1,selector:'html'}});
 expect(range.selectNodeContents).toHaveBeenCalledWith(h.doc.body);expect(selection.removeAllRanges).toHaveBeenCalledOnce();expect(selection.addRange).toHaveBeenCalledWith(range);get.mockRestore();create.mockRestore();
});
