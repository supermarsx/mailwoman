import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,waitFor} from '@solidjs/testing-library';
import {AppContext} from '../state/context.ts';
import type {AppState} from '../state/store.ts';
import type {Email} from '../api/jmap-types.ts';
import type {AttachmentPolicy} from '../api/attachmentPolicy.ts';
import {AttachmentsPane} from './Reader.tsx';
import {activateAccountPreferences,suspendAccountPreferences} from '../api/accountPreferenceLifecycle.ts';
import {getPlatform,setPlatform} from '../platform/index.ts';
const policy:AttachmentPolicy={previewAllowed:true,downloadAllowed:true,maxBytes:0,allowedExtensions:[],blockedExtensions:[],warnExtensions:[],allowedMimeTypes:[],blockedMimeTypes:[],warnMimeTypes:[]};
const file={blobId:'file',name:'invoice.pdf',type:'application/pdf',size:100,disposition:'attachment'};
const inline={blobId:'inline',name:'logo.png',type:'image/png',size:50,disposition:'inline',cid:'logo@example.org'};
let release!:(value:AttachmentPolicy)=>void;
beforeEach(()=>{vi.stubGlobal('fetch',vi.fn((input:RequestInfo|URL)=>String(input).endsWith('/api/attachments/policy')?new Promise<Response>(resolve=>{release=value=>resolve(new Response(JSON.stringify(value),{status:200,headers:{'content-type':'application/json'}}));}):Promise.resolve(new Response('',{status:404}))));});
afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.clearAllMocks();});
function mount(parts:unknown[]){const onOpen=vi.fn();const app={accountId:()=> 'account',downloadUrl:()=> 'https://mail.example/d/{accountId}/{blobId}/{name}?type={type}',showToast:vi.fn(),openMessage:vi.fn(),nextcloud:{enabled:()=>false,ensureEnabled:async()=>{},service:{}}} as unknown as AppState;const email={id:'message',hasAttachment:true,attachments:parts} as unknown as Email;const view=render(()=><AppContext.Provider value={app}><AttachmentsPane email={email} onOpenAttachment={onOpen}/></AppContext.Provider>);fireEvent.click(view.getByTestId('reader-attachments-toggle'));return{...view,onOpen};}
describe('attachment policy staging',()=>{
 it('retains mixed file and inline group geometry and disclosure while authorization arrives',async()=>{const view=mount([file,inline]);const pending=view.container.querySelector('[data-policy="pending"]')!;expect(pending).not.toBeNull();expect(pending).toHaveProperty('inert',true);const group=view.getByTestId('reader-attachments-inline') as HTMLDetailsElement;const summary=group.querySelector('summary');expect(group.open).toBe(false);expect(pending.querySelectorAll('.mw-thumbs')).toHaveLength(2);expect(pending.querySelectorAll('.mw-thumb')).toHaveLength(2);expect(pending.querySelectorAll('.mw-thumb-wrap')).toHaveLength(2);fireEvent.click(pending.querySelector('.mw-thumb')!);expect(view.onOpen).not.toHaveBeenCalled();expect(pending.querySelector('[draggable="true"]')).toBeNull();expect(pending.querySelector('img')).toBeNull();release(policy);await waitFor(()=>expect(view.container.querySelector('[data-policy="ready"]')).toBe(pending));expect(pending).toHaveProperty('inert',false);expect(view.getByTestId('reader-attachments-inline')).toBe(group);expect(group.querySelector('summary')).toBe(summary);expect(group.open).toBe(false);expect(pending.querySelectorAll('.mw-thumbs')).toHaveLength(2);expect(pending.querySelectorAll('.mw-thumb')).toHaveLength(2);});
 it('keeps the inline-only disclosure open before and after policy arrives',async()=>{const view=mount([inline]);const group=view.getByTestId('reader-attachments-inline') as HTMLDetailsElement;expect(group.open).toBe(true);expect(view.container.querySelectorAll('.mw-thumbs')).toHaveLength(1);release(policy);await waitFor(()=>expect(view.container.querySelector('[data-policy="ready"]')).not.toBeNull());expect(view.getByTestId('reader-attachments-inline')).toBe(group);expect(group.open).toBe(true);expect(view.container.querySelectorAll('.mw-thumbs')).toHaveLength(1);});
 it('keeps file-only messages free of an empty inline group',async()=>{const view=mount([file]);expect(view.queryByTestId('reader-attachments-inline')).toBeNull();expect(view.container.querySelectorAll('.mw-thumbs')).toHaveLength(1);release(policy);await waitFor(()=>expect(view.container.querySelector('[data-policy="ready"]')).not.toBeNull());expect(view.queryByTestId('reader-attachments-inline')).toBeNull();expect(view.container.querySelectorAll('.mw-thumbs')).toHaveLength(1);});

 it('offers native drag only after authorization and fetches through the download policy',async()=>{
  const browser=getPlatform();
  const startDragOut=vi.fn(async()=>undefined);
  setPlatform({...browser,platform:()=>({...browser.platform(),kind:'desktop'}),startDragOut});
  activateAccountPreferences('account');
  const settingsFetch=globalThis.fetch;
  const blob={size:3,arrayBuffer:async()=>Uint8Array.of(1,2,3).buffer};
  const fetcher=vi.fn((input:RequestInfo|URL)=>String(input).includes('/d/account/')
   ? Promise.resolve(Object.assign(new Response(),{blob:async()=>blob}))
   : settingsFetch(input));
  vi.stubGlobal('fetch',fetcher);
  try{
   const view=mount([file,{...inline,disposition:'attachment',cid:null}]);
   expect(view.queryByTestId('attachment-drag-desktop')).toBeNull();
   await waitFor(()=>expect(fetcher.mock.calls.some(([input])=>String(input).endsWith('/api/attachments/policy'))).toBe(true));
   release({...policy,warnMimeTypes:['image/png']});
   const handle=await view.findByTestId('attachment-drag-desktop');
   expect(view.getAllByTestId('attachment-drag-desktop')).toHaveLength(1);
   for(const [type,clientX] of [['pointerdown',1],['pointermove',10]] as const){
    const event=new MouseEvent(type,{bubbles:true,clientX,buttons:1});
    Object.defineProperties(event,{pointerId:{value:1},pointerType:{value:'mouse'}});
    fireEvent(handle,event);
   }
   await waitFor(()=>expect(fetcher.mock.calls.some(([input])=>String(input).includes('/d/account/'))).toBe(true));
   const request=new URL(String(fetcher.mock.calls.find(([input])=>String(input).includes('/d/account/'))?.[0]));
   expect(request.searchParams.get('download')).toBe('true');
   expect(request.searchParams.get('emailId')).toBe('message');
   await waitFor(()=>expect(startDragOut).toHaveBeenCalledExactlyOnceWith([{name:'invoice.pdf',mime:'application/pdf',bytes:Uint8Array.of(1,2,3)}]));
  }finally{
   setPlatform(browser);
   suspendAccountPreferences();
  }
 });

 it('hides the native drag handle when Windows computer policy disables it',async()=>{
  const browser=getPlatform();
  setPlatform({...browser,platform:()=>({...browser.platform(),kind:'desktop'})});
  vi.stubGlobal('__MW_CONFIG__',{windowsPolicy:{disableAttachmentDragOut:true}});
  try{
   const view=mount([file]);
   release(policy);
   await waitFor(()=>expect(view.container.querySelector('[data-policy="ready"]')).not.toBeNull());
   expect(view.queryByTestId('attachment-drag-desktop')).toBeNull();
  }finally{
   setPlatform(browser);
  }
 });
});
