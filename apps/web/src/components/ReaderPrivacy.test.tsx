import { beforeAll, beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@solidjs/testing-library';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createEffect, createSignal, Suspense } from 'solid-js';
import { Reader } from './Reader.tsx';
import { makeClient, mkEmail } from './appHarness.tsx';
import { createAppState } from '../state/store.ts';
import { AppContext } from '../state/context.ts';
import { getCryptoWorker } from '../crypto/index.ts';
import { initSync, sanitizeEmailHtmlReader, sanitizeEmailHtmlReaderSafe } from '../wasm/mw-sanitize/mw_sanitize.js';
import type { RemotePolicy, SignedContent } from '../api/remote-content.ts';
import {clearSettings,loadSettings} from '../api/settings.ts';
import type { Email } from '../api/jmap-types.ts';
import {activateAccountPreferences,suspendAccountPreferences} from '../api/accountPreferenceLifecycle.ts';
import {clearFeatures,loadFeatures} from '../state/features.ts';
import {resetClientPolicy,loadClientPolicy} from '../api/policy.ts';
import type {ComposeInitial} from './compose/reply.ts';
// Unit tests inspect the prepared document; real browser tests exercise the
// opaque frames and their fixed hash-authorized address handler with actual CSP headers.
vi.mock('./DirectReaderFrame.tsx', () => ({ DirectReaderFrame: (props: {html:string;title:string;documentKey?:string;onDisplayed?:(html:string,key:string|undefined)=>void}) => { createEffect(()=>{const html=props.html,key=props.documentKey;setTimeout(()=>props.onDisplayed?.(html,key),0);}); return <iframe class="reader__frame" title={props.title} sandbox="" srcdoc={props.html} />; } }));
beforeAll(() => initSync({ module: readFileSync(resolve('src/wasm/mw-sanitize/mw_sanitize_bg.wasm')) }));
const message = (id: string, html: string): Email => mkEmail(id, { from: [{ name: 'Sender', email:'sender@example.test' }], htmlBody: [{ partId:'1',blobId:null,size:html.length,type:'text/html' }], bodyValues: { '1':{value:html} } });
let policy: RemotePolicy; let granted: boolean; let trackerGranted:boolean; let signFailed: boolean; let requests: { emailId:string; urls?:string[]; parts?:string[]; files?:string[] }[];
let signOverride: ((body: typeof requests[number]) => Promise<Response>) | undefined;
const json = (body:unknown,status=200) => new Response(JSON.stringify(body), {status,headers:{'content-type':'application/json'}});
beforeEach(() => {
  clearFeatures();
  clearSettings();
  policy = { mode:'proxy',trackers:true,cleanLinks:true,allowDirect:false,inlineParts:true,locked:{mode:false,trackers:false,cleanLinks:false} }; granted=false;trackerGranted=false; signFailed=false;requests=[];signOverride=undefined;
  vi.spyOn(getCryptoWorker(),'sanitizeReader').mockImplementation(async r => (r.allowSanitizedHtml?sanitizeEmailHtmlReaderSafe:sanitizeEmailHtmlReader)(r.html,r.blockTrackers,r.cleanLinks));
  vi.stubGlobal('fetch',vi.fn(async(input: RequestInfo | URL,init?:RequestInit) => {
    const url=String(input);
    if(url.includes('/api/rc/stats?')) return json({decodedTrackersReplaced:2,limited:false,windowSecs:3600});
    if(url.endsWith('/api/rc/policy')) return json(policy);
    if(url.endsWith('/api/remote-images/grant')){if(JSON.parse(String(init?.body)).scopeKind==='trackers-single')trackerGranted=true;else granted=true;return json({});}
    if(url.endsWith('/api/remote-images/revoke')){if(JSON.parse(String(init?.body)).scopeKind==='trackers-single')trackerGranted=false;else granted=false;return json({});}
    if(url.endsWith('/api/remote-images/grants')) return json({list:[...(granted?[{scopeKind:'single',scopeValue:'m1',grantedAt:'2026-10-25T00:00:00Z'}]:[]),...(trackerGranted?[{scopeKind:'trackers-single',scopeValue:'m1',grantedAt:'2026-10-25T00:00:00Z'}]:[])]});
    if(url.endsWith('/api/rc/sign')) {
      const body=JSON.parse(String(init?.body)) as typeof requests[number]; requests.push(body);
      if(signOverride)return signOverride(body);
      if(signFailed)return json({error:'refused'},403);
      return json({images:(body.urls??[]).map(url=>({url,src:`/api/rc/i/${body.emailId}.signature`})),parts:(body.parts??[]).map(blobId=>({blobId,src:'/api/rc/p/part.signature'})),files:[],refused:[]} satisfies SignedContent);
    }
    if(init?.body && String(init.body).includes('methodCalls')) {
      const body=JSON.parse(String(init.body)) as {methodCalls:[string,Record<string,unknown>,string][]};
      return json({sessionState:'s',methodResponses:body.methodCalls.map(([method,,tag])=>[method,{accountId:'acct1',state:'s',list:method==='Email/get'?[{id:'m1',mailwomanInlineParts:[{cid:'logo@test',blobId:'m1.2'}]}]:[],notFound:[]},tag])});
    }
    return json({},404);
  }));
});
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
async function open(emails:Email[],onCompose?: (initial:ComposeInitial)=>void,active?:()=>boolean) {
  const client = makeClient({emails}); const original = client.jmap;
  client.jmap = async (request, options) => { const response = await original(request, options); const get = request.methodCalls.find(call => call[0] === 'Email/get'); const ids = get?.[1]['ids']; if (Array.isArray(ids)) for (const invocation of response.methodResponses) if (invocation[0] === 'Email/get') { const body = invocation[1] as {list:Email[]}; body.list = body.list.filter(email => ids.includes(email.id)); } return response; };
  const app=createAppState(client);render(()=> <AppContext.Provider value={app}><Reader active={active?.()??true} {...(onCompose?{onCompose}:{})} /></AppContext.Provider>);
  await app.login({username:'me@example.org',password:'p'});await app.openMessage(emails[0]!.id);await screen.findByRole('toolbar',{name:'Message actions'});return app;
}
const frame=()=>document.querySelector<HTMLIFrameElement>('iframe.reader__frame');
async function chooseLinkAction(name:string):Promise<void>{fireEvent.click(await screen.findByRole('button',{name:'Link options'}));await screen.findByRole('menuitem',{name});await waitFor(()=>expect(screen.getByRole('menuitem',{name})).not.toHaveAttribute('aria-disabled','true'));fireEvent.click(screen.getByRole('menuitem',{name}));}
async function enableMessageLinks():Promise<void>{await waitFor(()=>expect(screen.getByRole('button',{name:'Enable once'})).toBeEnabled());fireEvent.click(screen.getByRole('button',{name:'Enable once'}));}
async function chooseImageAction(name:string):Promise<void>{if(name==='Show images'){await waitFor(()=>expect(screen.getByRole('button',{name})).toBeEnabled());fireEvent.click(screen.getByRole('button',{name}));return;}await waitFor(()=>{const button=screen.getByRole('button',{name:'More image options'});expect(button).toBeEnabled();if(!screen.queryByRole('menuitem',{name}))fireEvent.click(button);expect(screen.getByRole('menuitem',{name})).not.toHaveAttribute('aria-disabled','true');});fireEvent.click(screen.getByRole('menuitem',{name}));}
async function showOriginal():Promise<void>{const button=await screen.findByRole('button',{name:'Show Original HTML'});await waitFor(()=>expect(button).toBeEnabled());fireEvent.click(button);}
async function allowOriginal(enabled=true,cap?:boolean):Promise<void>{await loadFeatures({refresh:true,fetcher:async()=>json({features:{'reading.original_html':{enabled,limits:{},settings:{}}}})});await loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.reader.allowOriginalHtml':{value:true,locked:false,source:'user'},...(cap===undefined?{}:{'cap.reading.original_html':{value:cap,locked:true,source:'global'}})}})});}
describe('Reader signed privacy pipeline',()=>{
  it('updates plain-body typography and keeps HTML messages on the general reader appearance',async()=>{
    const text='Plain <img src="https://sender.example/pixel"> receipt';
    const plain=mkEmail('plain',{htmlBody:[],textBody:[{partId:'text',blobId:null,size:text.length,type:'text/plain'}],bodyValues:{text:{value:text}}});
    const mirrored={...plain,id:'mirrored',htmlBody:plain.textBody??[]};
    const formatted=message('html','<p>Formatted email</p>');
    const html={...formatted,textBody:plain.textBody??[],bodyValues:{...formatted.bodyValues,...plain.bodyValues}};
    const app=await open([plain,mirrored,html]);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('Plain'));
    expect(frame()?.srcdoc).not.toContain('data-mw-plain-text');
    await loadSettings({refresh:true,fetcher:async()=>json({settings:{'compose.layout.plainTextFont':{value:'Noto Sans Light|19|#663399|light',source:'user',locked:false}}})});
    await waitFor(()=>expect(frame()?.srcdoc).toContain('font-size:19px;font-weight:300'));
    const styled=new DOMParser().parseFromString(frame()!.srcdoc,'text/html');
    expect(styled.querySelector('pre')?.textContent).toBe(text);
    expect(styled.querySelector('img')).toBeNull();
    expect(requests).toEqual([]);
    const online=vi.spyOn(navigator,'onLine','get').mockReturnValue(false);
    window.dispatchEvent(new Event('offline'));
    const offline=await screen.findByRole('region',{name:'Message body'});
    const offlineText=offline.querySelector('pre');
    expect(offlineText?.textContent).toBe(text);
    expect(offlineText?.style.fontSize).toBe('19px');
    expect(offlineText?.style.fontWeight).toBe('300');
    expect(offline.querySelector('img')).toBeNull();
    online.mockReturnValue(true);
    window.dispatchEvent(new Event('online'));
    online.mockRestore();
    await app.openMessage(mirrored.id);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('font-size:19px;font-weight:300'));
    await app.openMessage(html.id);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('<p>Formatted email</p>'));
    expect(frame()?.srcdoc).not.toContain('data-mw-plain-text');
    expect(frame()?.srcdoc).not.toContain('#663399');
    expect(requests).toEqual([]);
  });
  it('keeps prepared content and signed images across read-state and tag metadata updates',async()=>{
    const app=await open([message('m1','<p>Stable body</p><img src="https://cdn.example.test/stable.png">')]);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/i/m1.signature'));
    const displayed=frame(),html=displayed!.srcdoc;
    const sanitizations=vi.mocked(getCryptoWorker().sanitizeReader).mock.calls.length,signings=requests.length;
    const previous=app.openEmail();
    await app.markRead(['m1'],true);
    await app.applyTag('m1','project');
    await waitFor(()=>expect(app.openEmail()?.keywords?.['project']).toBe(true));
    expect(app.openEmail()).not.toBe(previous);
    expect(vi.mocked(getCryptoWorker().sanitizeReader)).toHaveBeenCalledTimes(sanitizations);
    expect(requests).toHaveLength(signings);
    expect(frame()).toBe(displayed);expect(frame()!.srcdoc).toBe(html);
  });
  it('drops original HTML consent on same-length body replacement under the same ID', async () => {
    const body = (text: string) => message('m1', '<div data-original-layout="kept">' + text + '</div>');
    const emails = [body('Monday')];
    const app = await open(emails);
    await allowOriginal();
    await showOriginal();
    await waitFor(() => expect(frame()?.srcdoc).toContain('data-original-layout'));
    for (const text of ['Friday', 'Monday']) {
      emails[0] = body(text);
      await app.openMessage('m1');
      await waitFor(() => expect(frame()?.srcdoc).toContain(text));
      expect(frame()?.srcdoc).not.toContain('data-original-layout');
      expect(await screen.findByRole('button', { name: 'Show Original HTML' })).toBeEnabled();
    }
  });
  it('rechecks prepared content when the verified source changes while account and message IDs stay the same',async()=>{
    await open([message('m1','<p>Scoped body</p><img src="https://cdn.example.test/scoped.png">')]);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/i/m1.signature'));
    const previous=requests.length;
    suspendAccountPreferences();activateAccountPreferences('acct1','new-verified-storage-authority');
    await waitFor(()=>expect(requests.length).toBeGreaterThan(previous));
    await waitFor(()=>expect(frame()?.srcdoc).toContain('Scoped body'));
  });
  it.each([true,false])('uses only frame image loading when browser image caching is %s',async enabled=>{
    policy.bodyImageCacheEnabled=enabled;
    await open([message('m1','<p>Image loading</p><img src="https://cdn.example.test/image.png">')]);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/i/m1.signature'));
    expect(requests.some(request=>request.urls?.includes('https://cdn.example.test/image.png'))).toBe(true);
    expect(vi.mocked(fetch).mock.calls.filter(([input])=>String(input).includes('/api/rc/batch'))).toHaveLength(0);
  });
  it('prepares reply images through the authenticated proxy and seeds owned CID attachments',async()=>{
    await loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.replyImages':{value:'allow',locked:false,source:'user'}}})});
    const base=globalThis.fetch,onCompose=vi.fn(),upload=vi.fn();
    vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
      const url=String(input);
      if(url.endsWith('/jmap/session'))return json(await makeClient().session());
      if(url.includes('/api/rc/i/')){const bytes=new Uint8Array(24);bytes.set([137,80,78,71,13,10,26,10]);new DataView(bytes.buffer).setUint32(16,40);new DataView(bytes.buffer).setUint32(20,30);expect(new Headers(init?.headers).get('X-Mailwoman-Account')).toBe('acct1');return new Response(bytes,{headers:{'content-type':'image/png'}});}
      if(url.endsWith('/u')){upload(init);return json({accountId:'acct1',blobId:'reply-image',type:'image/png',size:24});}
      return base(input,init);
    }));
    await open([message('m1','<p>Original text</p><img src="https://cdn.example.test/image.png" width="90" alt="Logo">')],onCompose);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/i/m1.signature'));
    await waitFor(()=>expect(screen.getByTestId('reader-reply')).toBeEnabled());fireEvent.click(screen.getByTestId('reader-reply'));
    await waitFor(()=>expect(onCompose).toHaveBeenCalledOnce());expect(upload).toHaveBeenCalledOnce();
    const initial=onCompose.mock.calls[0]![0] as ComposeInitial;
    expect(initial.inline).toEqual([expect.objectContaining({blobId:'reply-image',type:'image/png',size:24})]);
    expect(initial.bodyHtml).toContain(`cid:${initial.inline![0]!.cid}`);expect(initial.bodyHtml).toContain('Original text');expect(initial.bodyHtml).toContain('width="90"');expect(initial.bodyHtml).not.toMatch(/api\/rc|https:\/\/cdn/);
  });
  it.each(['consent','inactive'] as const)('aborts a held reply image stream when its reader scope changes: %s',async(change)=>{
    await loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.reader.unsafeHtmlMode':{value:'ask',locked:false,source:'user'},'mail.replyImages':{value:'allow',locked:false,source:'user'}}})});
    const base=globalThis.fetch,onCompose=vi.fn(),upload=vi.fn(),cancel=vi.fn(),[active,setActive]=createSignal(true);let signal:AbortSignal|undefined;
    vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
      const url=String(input);
      if(url.includes('/api/rc/i/')){signal=init?.signal??undefined;return new Response(new ReadableStream<Uint8Array>({cancel}),{headers:{'content-type':'image/png'}});}
      if(url.endsWith('/u')){upload();return json({accountId:'acct1',blobId:'stale',type:'image/png',size:24});}
      return base(input,init);
    }));
    await open([message('m1','<script>unsafe()</script><p>Original text</p><img src="https://cdn.example.test/image.png">')],onCompose,active);
    fireEvent.click(await screen.findByRole('button',{name:'Show sanitized HTML'}));await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/i/m1.signature'));
    await waitFor(()=>expect(screen.getByTestId('reader-reply')).toBeEnabled());fireEvent.click(screen.getByTestId('reader-reply'));
    await waitFor(()=>expect(signal).toBeDefined());if(change==='consent')fireEvent.click(screen.getByRole('button',{name:'Show safe text'}));else setActive(false);
    await waitFor(()=>expect(signal?.aborted).toBe(true));await waitFor(()=>expect(cancel).toHaveBeenCalledOnce());
    await waitFor(()=>expect(screen.getByTestId('reader-reply')).toBeEnabled());expect(upload).not.toHaveBeenCalled();expect(onCompose).not.toHaveBeenCalled();
  });
  it('keeps original HTML opt-in and per-message, preserves layout only after selection, and resets on message/capability/authority changes',async()=>{
    const raw='<html lang="pt"><head><style>.layout{display:grid;grid-template-columns:13px 1fr}</style></head><body style="margin:37px;font-family:Georgia"><div class="layout" data-original-layout="kept">Authored layout</div><script>evil()</script><iframe src="https://evil.test"></iframe></body></html>';
    const app=await open([message('m1',raw),message('m2',raw)]);
    expect(screen.queryByRole('button',{name:'Show Original HTML'})).toBeNull();
    await allowOriginal();const show=await screen.findByRole('button',{name:'Show Original HTML'});
    await waitFor(()=>expect(frame()).not.toBeNull());expect(frame()?.srcdoc).not.toContain('data-original-layout');
    fireEvent.click(show);await waitFor(()=>expect(frame()?.srcdoc).toContain('data-original-layout="kept"'));
    expect(frame()?.srcdoc).toContain('grid-template-columns:13px 1fr');expect(frame()?.srcdoc).toContain('margin:37px');expect(frame()?.srcdoc).not.toMatch(/<script|<iframe|evil\(/);
    expect(screen.getByTestId('reader-original-html')).toHaveAttribute('data-state','original');
    fireEvent.click(await screen.findByRole('button',{name:'Back to sanitized view'}));await waitFor(()=>expect(frame()?.srcdoc??'').not.toContain('data-original-layout'));
    await showOriginal();await waitFor(()=>expect(frame()?.srcdoc).toContain('data-original-layout'));
    await app.openMessage('m2');await screen.findByRole('button',{name:'Show Original HTML'});await waitFor(()=>expect(frame()?.srcdoc??'').not.toContain('data-original-layout'));
    await showOriginal();await waitFor(()=>expect(frame()?.srcdoc).toContain('data-original-layout'));
    await allowOriginal(true,false);await waitFor(()=>expect(screen.queryByRole('button',{name:'Back to sanitized view'})).toBeNull());await waitFor(()=>expect(frame()?.srcdoc??'').not.toContain('data-original-layout'));
    await allowOriginal();await showOriginal();await waitFor(()=>expect(frame()?.srcdoc).toContain('data-original-layout'));
    suspendAccountPreferences();activateAccountPreferences('acct1');await waitFor(()=>expect(frame()?.srcdoc??'').not.toContain('data-original-layout'));
  });
  it('keeps original resources and links behind independent consent and never signs tiny or conventional tracking images',async()=>{
    policy.mode='ask';
    const raw='<div data-original-layout="kept"><img src="https://images.test/logo.png"><img src="https://images.test/random.png" style="width:1px;height:1px"><img src="https://track.example.test/random.png"><a href="https://site.test/page?id=7&amp;utm_source=mail">Go</a></div>';
    await open([message('m1',raw)]);await allowOriginal();requests=[];
    await showOriginal();await waitFor(()=>expect(frame()?.srcdoc).toContain('data-original-layout'));
    const body=()=>new DOMParser().parseFromString(frame()?.srcdoc??'','text/html');expect(body().querySelector('img')?.src).toMatch(/^data:/);expect(body().querySelector('a')?.hasAttribute('href')).toBe(false);expect(requests).toEqual([]);
    await chooseImageAction('Show images');
    await waitFor(()=>expect(body().querySelector('img')?.src).toContain('/api/rc/i/m1.signature'));
    expect(requests).toContainEqual({emailId:'m1',urls:['https://images.test/logo.png'],parts:[]});
    await enableMessageLinks();await waitFor(()=>expect(body().querySelector('a')?.getAttribute('href')).toBe('https://site.test/page?id=7'));
    fireEvent.click(screen.getByRole('button',{name:'More image options'}));fireEvent.click(screen.getByRole('menuitem',{name:/Undo/}));
    await waitFor(()=>expect(body().querySelector('img')?.src).toMatch(/^data:/));expect(body().querySelector('a')?.getAttribute('href')).toBe('https://site.test/page?id=7');expect(body().querySelectorAll('img[src^="https://images.test"],img[src^="https://track."]')).toHaveLength(0);
  });
  it('hides original HTML when its feature is disabled or a plain-text security floor applies',async()=>{
    await open([message('m1','<div data-original-layout="kept">Visible</div>')]);await allowOriginal(false);
    expect(screen.queryByRole('button',{name:'Show Original HTML'})).toBeNull();
    await allowOriginal();expect(await screen.findByRole('button',{name:'Show Original HTML'})).toBeEnabled();
    resetClientPolicy();await loadClientPolicy(async()=>json({maxSecurityFloor:'plain-text'}));
    await waitFor(()=>expect(screen.queryByRole('button',{name:'Show Original HTML'})).toBeNull());resetClientPolicy();
  });
  it('immediately revokes original HTML under a hot strict lock and requires selection again after unlock',async()=>{
    await open([message('m1','<div data-original-layout="kept">Authored layout</div><script>unsafe()</script>')]);await allowOriginal();
    const strict=async(locked:boolean)=>loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.reader.allowOriginalHtml':{value:true,locked:false,source:'user'},'mail.reader.unsafeHtmlMode':{value:'strict',locked,source:'global'}}})});
    await strict(false);await showOriginal();await waitFor(()=>expect(frame()?.srcdoc).toContain('data-original-layout="kept"'));
    await strict(true);await waitFor(()=>expect(screen.queryByTestId('reader-original-html')).toBeNull());await waitFor(()=>expect(screen.getByTestId('reader-body-blocked')).toHaveAttribute('data-state','blocked'));
    expect(frame()?.srcdoc).not.toContain('data-original-layout');expect(frame()?.srcdoc).toContain('Authored layout');expect(screen.queryByRole('button',{name:'Show sanitized HTML'})).toBeNull();
    await strict(false);await waitFor(()=>expect(screen.getByRole('button',{name:'Show Original HTML'})).toBeEnabled());expect(frame()?.srcdoc).not.toContain('data-original-layout');expect(screen.getByTestId('reader-original-html')).toHaveAttribute('data-state','sanitized');
    await showOriginal();await waitFor(()=>expect(frame()?.srcdoc).toContain('data-original-layout="kept"'));
  });
  it('keeps tracker consent separate from image display and honors policy revocation in original view',async()=>{
    policy.mode='ask';policy.trackerOverrideAllowed=true;
    await open([message('m1','<div data-original-layout="kept"><img src="https://images.test/logo.png"><img src="https://track.example.test/random.png"></div>')]);await allowOriginal();await showOriginal();await waitFor(()=>expect(frame()?.srcdoc).toContain('data-original-layout'));requests=[];
    await chooseImageAction('Allow trackers for this message');
    await waitFor(()=>expect(trackerGranted).toBe(true));await waitFor(()=>expect(screen.getByRole('button',{name:'Back to sanitized view'})).toBeEnabled());expect(granted).toBe(false);expect(requests).toEqual([]);
    await chooseImageAction('Show images');
    await waitFor(()=>expect(requests.at(-1)?.urls).toEqual(['https://images.test/logo.png','https://track.example.test/random.png']));
    await chooseImageAction('Block trackers again');
    await waitFor(()=>expect(trackerGranted).toBe(false));const parsed=()=>new DOMParser().parseFromString(frame()?.srcdoc??'','text/html');await waitFor(()=>expect(parsed().querySelectorAll('img')[1]?.src).toMatch(/^data:/));expect(parsed().querySelector('img')?.src).toContain('/api/rc/i/');
    policy={...policy,trackerOverrideAllowed:false};await loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.reader.allowOriginalHtml':{value:true,locked:false,source:'user'},'privacy.trackerOverrideAllowed':{value:false,locked:true,source:'global'}}})});await waitFor(()=>expect(screen.getByRole('button',{name:'Show Original HTML'})).toBeEnabled());
    fireEvent.click(screen.getByRole('button',{name:'More image options'}));expect(screen.queryByRole('menuitem',{name:'Allow trackers for this message'})).toBeNull();
  });
  it.each(['empty', 'omitted'] as const)('opens a null-preview message with %s body fields as an ordinary blank message',async fields=>{
    const empty=mkEmail('empty',{subject:'Empty message',preview:null,htmlBody:[],textBody:[],bodyValues:{}});
    if(fields==='omitted'){delete empty.htmlBody;delete empty.textBody;delete empty.bodyValues;}
    const app=await open([message('m1','<p>Previous message body</p>'),empty]);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('Previous message body'));
    await app.openMessage(empty.id);
    await waitFor(()=>{
      expect(app.openEmail()?.id).toBe(empty.id);
      expect(frame()).not.toBeNull();
      const body=new DOMParser().parseFromString(frame()!.srcdoc,'text/html').body;
      expect(body.textContent).toBe('');
    });
    expect(screen.getByRole('toolbar',{name:'Message actions'})).toBeInTheDocument();
    expect(app.readLoading()).toBe(false);
    expect(screen.queryByText('This message could not be loaded. Close the tab and try again.')).toBeNull();
    expect(document.querySelector('.reader__empty')).toBeNull();
    expect(screen.queryByTestId('reader-body-blocked')).toBeNull();
  });

  it('persists exact sender-domain link trust across senders without enabling images or similar domains',async()=>{
    const writes:{key:string;value:unknown}[]=[];
    await loadSettings({refresh:true,fetcher:async(url,init)=>{
      if(init?.method==='PUT'){const value=JSON.parse(String(init.body)).value;writes.push({key:String(url),value});return json({value,locked:false,source:'user'});}
      return json({settings:{'links.trustedSenderDomains':{value:[],locked:false,source:'user'}}});
    }});
    const second=message('m2','<a href="https://safe.test/page">Second</a>');second.from=[{name:'Other',email:'other@example.test'}];
    const third=message('m3','<a href="https://safe.test/page">Third</a>');third.from=[{name:'Other',email:'other@example.test.evil'}];
    const app=await open([message('m1','<a href="https://safe.test/page">First</a>'),second,third]);
    fireEvent.click(await screen.findByRole('button',{name:'Link options'}));fireEvent.click(screen.getByRole('menuitem',{name:'Always allow links from this sender domain'}));
    await waitFor(()=>expect(writes).toEqual([{key:'/api/settings/links.trustedSenderDomains',value:['example.test']}]));
    await app.openMessage('m2');await screen.findByRole('button',{name:'Link options'});await waitFor(()=>expect(new DOMParser().parseFromString(frame()?.srcdoc??'','text/html').querySelector('a')?.hasAttribute('href')).toBe(true));
    await app.openMessage('m3');await screen.findByRole('button',{name:'Link options'});await waitFor(()=>expect(new DOMParser().parseFromString(frame()?.srcdoc??'','text/html').querySelector('a')?.hasAttribute('href')).toBe(false));
    expect(requests).toEqual([]);expect(granted).toBe(false);
  });

  it('persists exact sender link trust separately from image grants and honors a current-message disable',async()=>{
    const writes:unknown[]=[];
    await loadSettings({refresh:true,fetcher:async(_url,init)=>{
      if(init?.method==='PUT'){const value=(JSON.parse(String(init.body)) as {value:unknown}).value;writes.push(value);return json({value,locked:false,source:'user'});}
      return json({settings:{'links.trustedSenders':{value:[],locked:false,source:'user'}}});
    }});
    const other=message('m3','<a href="https://safe.test/page">Other sender</a>');other.from=[{name:'Other',email:'other@example.test'}];
    const app=await open([message('m1','<a href="https://safe.test/page">Page</a>'),message('m2','<a href="https://safe.test/page">Page</a>'),other]);
    fireEvent.click(await screen.findByRole('button',{name:'Link options'}));
    fireEvent.click(screen.getByRole('menuitem',{name:'Always allow links from this sender'}));
    await waitFor(()=>expect(new DOMParser().parseFromString(frame()?.srcdoc??'','text/html').querySelector('a')?.hasAttribute('href')).toBe(true));expect(writes).toEqual([['sender@example.test']]);expect(requests).toEqual([]);expect(granted).toBe(false);
    await chooseLinkAction('Disable links');
    await waitFor(()=>expect(new DOMParser().parseFromString(frame()?.srcdoc??'','text/html').querySelector('a')?.hasAttribute('href')).toBe(false));
    await app.openMessage('m2');await screen.findByRole('button',{name:'Link options'});
    expect(new DOMParser().parseFromString(frame()?.srcdoc??'','text/html').querySelector('a')?.getAttribute('href')).toBe('https://safe.test/page');
    await app.openMessage('m3');await screen.findByRole('button',{name:'Link options'});
    expect(writes).toHaveLength(1);expect(requests).toEqual([]);
  });

  it('revokes sender trust and keeps administrator-locked trust controls read-only',async()=>{
    const writes:unknown[]=[];
    await loadSettings({refresh:true,fetcher:async(_url,init)=>{
      if(init?.method==='PUT'){const value=(JSON.parse(String(init.body)) as {value:unknown}).value;writes.push(value);return json({value,locked:false,source:'user'});}
      return json({settings:{'links.trustedSenders':{value:['sender@example.test'],locked:false,source:'user'}}});
    }});
    await open([message('m1','<a href="https://safe.test/page">Page</a>')]);
    fireEvent.click(await screen.findByRole('button',{name:'Link options'}));fireEvent.click(screen.getByRole('menuitem',{name:'Stop always allowing links from this sender'}));
    await waitFor(()=>expect(new DOMParser().parseFromString(frame()?.srcdoc??'','text/html').querySelector('a')?.hasAttribute('href')).toBe(false));expect(writes).toEqual([[]]);
    await loadSettings({refresh:true,fetcher:async()=>json({settings:{'links.trustedSenders':{value:[],locked:true,source:'global'}}})});
    fireEvent.click(screen.getByRole('button',{name:'Link options'}));const action=screen.getByRole('menuitem',{name:'Always allow links from this sender'});expect(action).toHaveAttribute('aria-disabled','true');fireEvent.click(action);expect(writes).toHaveLength(1);
  });

  it('does not enable old message links after a sender trust write finishes in another authentication generation',async()=>{
    let release!:(response:Response)=>void;let writing=false;
    await loadSettings({refresh:true,fetcher:async(_url,init)=>{
      if(init?.method==='PUT'){writing=true;return new Promise<Response>(resolve=>{release=resolve;});}
      return json({settings:{'links.trustedSenders':{value:[],locked:false,source:'user'}}});
    }});
    await open([message('m1','<a href="https://safe.test/page">Page</a>')]);
    fireEvent.click(await screen.findByRole('button',{name:'Link options'}));fireEvent.click(screen.getByRole('menuitem',{name:'Always allow links from this sender'}));
    await waitFor(()=>expect(writing).toBe(true));suspendAccountPreferences();activateAccountPreferences('acct1');
    release(json({value:['sender@example.test'],locked:false,source:'user'}));
    await waitFor(()=>expect(screen.getByRole('button',{name:'Link options'})).toBeEnabled());
    expect(new DOMParser().parseFromString(frame()?.srcdoc??'','text/html').querySelector('a')?.hasAttribute('href')).toBe(false);
  });

  it('displays sanitized HTML by default without leaving quarantined links preparing forever', async () => {
    vi.mocked(getCryptoWorker().sanitizeReader).mockImplementation(async request=>request.allowSanitizedHtml?'<p>Safe body <a href="https://files.test/report.pdf">Report</a></p>':'<pre data-mw-body-blocked="true">Safe body</pre>');
    await open([message('m1','<script>unsafe()</script><p>Safe body</p>')]);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('Safe body'));
    expect(screen.getByTestId('reader-body-blocked')).toHaveAttribute('data-state','sanitized');
    expect(screen.queryByRole('button',{name:'Preparing links…'})).not.toBeInTheDocument();
    expect(await screen.findByRole('button',{name:'Link options'})).toBeEnabled();
    expect(requests).toEqual([]);
  });
  it('restores safe HTML with image grants and explicit link consent using the real sanitizer',async()=>{
    policy.mode='ask';
    const link='https://files.test/report.pdf',image='https://cdn.example.test/image.png';
    const raw=`<script>unsafe()</script><p onclick="bad()">Readable body</p><img src="${image}"><a href="${link}">Report</a>`;
    await open([message('m1',raw)]);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('Readable body'));
    expect(frame()?.srcdoc).not.toMatch(/<script|onclick|unsafe\(\)|bad\(\)/);
    expect(screen.getByTestId('reader-body-blocked')).toHaveAttribute('data-state','sanitized');
    const enable=await screen.findByRole('button',{name:'Enable once'});
    const show=await screen.findByRole('button',{name:'Show images'});
    expect(requests).toEqual([]);
    const body=()=>new DOMParser().parseFromString(frame()?.srcdoc??'','text/html');
    expect(body().querySelector('img')?.getAttribute('data-mw-ph')).toBe('box');
    expect(body().querySelector('a')?.getAttribute('href')).not.toBe(link);
    fireEvent.click(enable);
    await waitFor(()=>expect(body().querySelector('a')?.getAttribute('href')).toBe(link));
    fireEvent.click(show);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/i/m1.signature'));
    expect(body().querySelector('a')?.getAttribute('href')).toBe(link);
    expect(requests).toContainEqual({emailId:'m1',urls:[image],parts:[]});
    fireEvent.click(await screen.findByRole('button',{name:'More image options'}));fireEvent.click(screen.getByRole('menuitem',{name:/Undo/}));
    await waitFor(()=>expect(body().querySelector('img')?.getAttribute('data-mw-ph')).toBe('box'));
    expect(body().querySelector('a')?.getAttribute('href')).toBe(link);
    expect(await screen.findByRole('button',{name:'Show images'})).toBeEnabled();
    expect(frame()?.getAttribute('sandbox')).toBe('');
  });
  it('keeps restored image-only messages visible under the configured proxy policy',async()=>{
    await open([message('m1','<script>unsafe()</script><img src="https://cdn.example.test/image.png" onerror="bad()">')]);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/i/m1.signature'));
    expect(new DOMParser().parseFromString(frame()!.srcdoc,'text/html').querySelector('img')).not.toBeNull();
    expect(frame()?.srcdoc).not.toMatch(/<script|onerror/);
    expect(screen.getByTestId('reader-body-blocked')).toHaveAttribute('data-state','sanitized');
    expect(await screen.findByTestId('remote-content-bar')).toBeInTheDocument();
  });
  it('revokes restored-body links when safe HTML is hidden or the message changes',async()=>{
    policy.mode='ask';
    await loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.reader.unsafeHtmlMode':{value:'ask',locked:false,source:'user'}}})});
    const raw='<script>unsafe()</script><p>Message</p><a href="https://safe.test/page">Page</a>';
    const app=await open([message('m1',raw),message('m2',raw)]);
    expect(screen.queryByTestId('linked-files-bar')).toBeNull();
    fireEvent.click(await screen.findByRole('button',{name:'Show sanitized HTML'}));
    await enableMessageLinks();
    await screen.findByRole('button',{name:'Link options'});
    fireEvent.click(screen.getByRole('button',{name:'Show safe text'}));
    await waitFor(()=>expect(screen.queryByTestId('linked-files-bar')).toBeNull());
    fireEvent.click(await screen.findByRole('button',{name:'Show sanitized HTML'}));
    expect(await screen.findByRole('button',{name:'Link options'})).toBeEnabled();
    await enableMessageLinks();
    await app.openMessage('m2');
    await screen.findByRole('button',{name:'Show sanitized HTML'});
    expect(screen.queryByTestId('linked-files-bar')).toBeNull();expect(requests).toEqual([]);
  });
  it('does not mistake literal quarantine-marker text for a blocked body', async () => {
    await open([message('m1', '<p>Example: data-mw-body-blocked="true"</p><img src="https://cdn.example.test/image.png">')]);
    await waitFor(() => expect(frame()?.srcdoc).toContain('/api/rc/i/m1.signature'));
    expect(screen.queryByTestId('reader-body-blocked')).not.toBeInTheDocument();
  });
  it('fails closed to escaped text when the sanitizer fails, never signing cached HTML', async () => {
    vi.mocked(getCryptoWorker().sanitizeReader).mockRejectedValue(new Error('worker unavailable'));
    const email = message('m1', '<p>Unchecked cached body</p><img src="https://cdn.example.test/image.png">');
    email.preview = '<script>unsafe text</script>Safe fallback';
    await open([email]);
    await screen.findByTestId('reader-body-blocked');
    await waitFor(() => expect(frame()?.srcdoc).toContain('&lt;script&gt;unsafe text&lt;/script&gt;Safe fallback'));
    expect(frame()?.srcdoc).not.toContain('Unchecked cached body');
    expect(frame()?.srcdoc).not.toContain('cdn.example.test');
    expect(requests).toEqual([]);
    expect(screen.queryByRole('button', { name: /Link options/ })).not.toBeInTheDocument();
  });
  it('keeps resources unavailable when safe restoration fails or strict policy requires text',async()=>{
    const raw='<script>unsafe()</script><img src="https://cdn.test/image.png"><a href="https://safe.test/page">Page</a>';
    vi.mocked(getCryptoWorker().sanitizeReader).mockImplementation(async request=>{
      if(request.allowSanitizedHtml)throw new Error('Safe restoration failed');
      return '<pre data-mw-body-blocked="true">Safe text</pre>';
    });
    await open([message('m1',raw)]);
    await screen.findByText('Some images could not be authorized. The message remains readable with those images blocked.');
    expect(screen.queryByTestId('linked-files-bar')).toBeNull();expect(screen.queryByTestId('remote-content-bar')).toBeNull();expect(requests).toEqual([]);
    await loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.reader.unsafeHtmlMode':{value:'strict',locked:true,source:'global'}}})});
    await waitFor(()=>expect(screen.getByTestId('reader-body-blocked')).toHaveAttribute('data-state','blocked'));
    expect(screen.queryByTestId('linked-files-bar')).toBeNull();expect(screen.queryByTestId('remote-content-bar')).toBeNull();expect(requests).toEqual([]);
  });
  it('nullifies a quarantined body before signing any remote content', async () => {
    vi.mocked(getCryptoWorker().sanitizeReader).mockResolvedValue('<pre data-mw-body-blocked="true">Safe words only</pre>');
    const email = message('m1', '<script>evil()</script><img src="https://cdn.example.test/image.png">');
    const original = email.bodyValues!['1']!.value;
    const app = await open([email]);
    await screen.findByTestId('reader-body-blocked');
    await waitFor(() => expect(frame()?.srcdoc).toContain('Safe words only'));
    expect(frame()?.srcdoc).not.toContain('evil()');
    expect(frame()?.srcdoc).not.toContain('cdn.example.test');
    expect(requests).toEqual([]);
    expect(app.openEmail()?.bodyValues?.['1']?.value).toBe(original);
  });
  it('offers safe HTML in ask mode, keeps resources inert, and resets consent between messages',async()=>{
    await loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.reader.unsafeHtmlMode':{value:'ask',locked:false,source:'user'}}})});
    vi.mocked(getCryptoWorker().sanitizeReader).mockImplementation(async request=>request.allowSanitizedHtml?'<p><strong>Safe formatted words</strong></p>':'<pre data-mw-body-blocked="true">Safe words only</pre>');
    const original='<script>evil()</script><p><strong>Safe formatted words</strong></p><img src="https://cdn.example.test/image.png">';
    const app=await open([message('m1',original),message('m2',original)]);
    fireEvent.click(await screen.findByRole('button',{name:'Show sanitized HTML'}));
    await waitFor(()=>expect(frame()?.srcdoc).toContain('<strong>Safe formatted words</strong>'));
    expect(screen.getByTestId('reader-body-blocked')).toHaveAttribute('data-state','sanitized');
    expect(frame()?.srcdoc).not.toContain('<script');expect(requests).toEqual([]);
    expect(screen.queryByRole('button',{name:/Link options/})).not.toBeInTheDocument();
    expect(app.openEmail()?.bodyValues?.['1']?.value).toBe(original);
    await app.openMessage('m2');await screen.findByRole('button',{name:'Show sanitized HTML'});
    await waitFor(()=>expect(frame()?.srcdoc).not.toContain('<strong>'));
    await app.openMessage('m1');await screen.findByRole('button',{name:'Show sanitized HTML'});
    expect(screen.getByTestId('reader-body-blocked')).toHaveAttribute('data-state','blocked');
  });
  it('honors strict administrator policy and automatically displays only safe output in sanitized mode',async()=>{
    vi.mocked(getCryptoWorker().sanitizeReader).mockImplementation(async request=>request.allowSanitizedHtml?'<p><b>Clean markup</b></p>':'<pre data-mw-body-blocked="true">Clean text</pre>');
    await open([message('m1','<script>bad()</script><b>Clean markup</b>')]);
    const mode=async(value:string)=>loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.reader.unsafeHtmlMode':{value,locked:true,source:'global'}}})});
    await mode('strict');await waitFor(()=>expect(screen.queryByRole('button',{name:'Show sanitized HTML'})).not.toBeInTheDocument());
    expect(frame()?.srcdoc??'').not.toContain('<b>Clean markup</b>');
    await mode('sanitized');await waitFor(()=>expect(frame()?.srcdoc).toContain('<b>Clean markup</b>'));
    expect(screen.queryByRole('button',{name:'Show safe text'})).not.toBeInTheDocument();expect(requests).toEqual([]);
    await mode('strict');await waitFor(()=>expect(frame()?.srcdoc).not.toContain('<b>Clean markup</b>'));
    expect(screen.queryByRole('button',{name:'Show sanitized HTML'})).not.toBeInTheDocument();
  });
  it('does not offer an HTML action while the reader requires plain text',async()=>{
    await loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.reader.unsafeHtmlMode':{value:'ask',locked:false,source:'user'}}})});
    vi.mocked(getCryptoWorker().sanitizeReader).mockResolvedValue('<pre data-mw-body-blocked="true">Safe text</pre>');
    await open([message('m1','<script>blocked()</script>')]);
    await screen.findByRole('button',{name:'Show sanitized HTML'});
    fireEvent.click(screen.getByRole('button',{name:'View: Full'}));fireEvent.click(screen.getByRole('menuitemcheckbox',{name:'Plain text'}));
    await waitFor(()=>expect(screen.queryByRole('button',{name:'Show sanitized HTML'})).not.toBeInTheDocument());
    expect(vi.mocked(getCryptoWorker().sanitizeReader).mock.calls.some(([request])=>request.allowSanitizedHtml)).toBe(false);
    fireEvent.click(screen.getByRole('button',{name:'View: Plain text'}));fireEvent.click(screen.getByRole('menuitemcheckbox',{name:'Full'}));
    await screen.findByRole('button',{name:'Show sanitized HTML'});
  });
  it('discards a late safe-HTML result after leaving its message',async()=>{
    await loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.reader.unsafeHtmlMode':{value:'ask',locked:false,source:'user'}}})});
    let release:(value:string)=>void=()=>{};
    const gate=new Promise<string>(resolve=>{release=resolve;});
    vi.mocked(getCryptoWorker().sanitizeReader).mockImplementation(async request=>request.allowSanitizedHtml?gate:'<pre data-mw-body-blocked="true">Safe text</pre>');
    const app=await open([message('m1','<script>first()</script>'),message('m2','<script>second()</script>')]);
    fireEvent.click(await screen.findByRole('button',{name:'Show sanitized HTML'}));
    await app.openMessage('m2');release('<p>OLD SAFE RESULT</p>');
    await screen.findByRole('button',{name:'Show sanitized HTML'});
    expect(frame()?.srcdoc).not.toContain('OLD SAFE RESULT');expect(requests).toEqual([]);
  });
  it('loads proxy images through signed URLs and maps CID references to the message part',async()=>{
    await open([message('m1','<p>Private body</p><img src="https://cdn.example.test/image.png"><img src="cid:logo@test">')]);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/i/m1.signature'));
    expect(frame()?.srcdoc).toContain('/api/rc/p/part.signature');expect(frame()?.getAttribute('sandbox')).toBe('');
    expect(requests).toContainEqual({emailId:'m1',urls:['https://cdn.example.test/image.png'],parts:['m1.2']});
    expect(JSON.stringify(requests)).not.toContain('Private body');expect(frame()?.srcdoc).not.toContain('/api/image-proxy');
  });
  it.each(['/api/rc/policy','/api/remote-images/grants'])('shows inert text before a delayed %s returns',async endpoint=>{
    const standard=vi.mocked(fetch).getMockImplementation()!;
    let release!:()=>void;
    const gate=new Promise<void>(resolve=>{release=resolve;});
    vi.mocked(fetch).mockImplementation(async(input,init)=>{
      if(String(input).endsWith(endpoint))await gate;
      return standard(input,init);
    });
    try{
      await open([message('m1','<p>Text before media</p><img src="https://cdn.example.test/photo.png"><img src="cid:logo@test">')]);
      await waitFor(()=>expect(frame()?.srcdoc).toContain('Text before media'),{timeout:3000});
      const doc=new DOMParser().parseFromString(frame()!.srcdoc,'text/html');
      expect(doc.querySelector('img[src^="http"],img[src^="cid:"],img[src^="/api/rc/"]')).toBeNull();
      expect(requests).toEqual([]);
      expect(vi.mocked(fetch).mock.calls.some(([,init])=>String(init?.body).includes('rc-parts'))).toBe(false);
    }finally{release();}
    await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/i/m1.signature'));
    expect(requests).toHaveLength(1);
  });

  it('keeps the same inert preview when one privacy check resolves ahead of the other',async()=>{
    const standard=vi.mocked(fetch).getMockImplementation()!;
    let policyReady!:()=>void,grantsReady!:()=>void;
    const p=new Promise<void>(resolve=>{policyReady=resolve;});
    const g=new Promise<void>(resolve=>{grantsReady=resolve;});
    vi.mocked(fetch).mockImplementation(async(input,init)=>{
      if(String(input).endsWith('/api/rc/policy'))await p;
      if(String(input).endsWith('/api/remote-images/grants'))await g;
      return standard(input,init);
    });
    try{
      await open([message('m1','<p>First paint</p><img src="https://cdn.example.test/photo.png">')]);
      await waitFor(()=>expect(frame()?.srcdoc).toContain('First paint'),{timeout:3000});
      const preview=frame()!.srcdoc;
      const changes=vi.fn();
      const observer=new MutationObserver(changes);
      observer.observe(frame()!,{attributes:true,attributeFilter:['srcdoc']});
      try{
        policyReady();
        await new Promise(resolve=>setTimeout(resolve,150));
        expect(frame()?.srcdoc).toBe(preview);
        expect(changes).not.toHaveBeenCalled();
        expect(requests).toEqual([]);
      }finally{observer.disconnect();}
    }finally{policyReady();grantsReady();}
    await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/i/m1.signature'));
  });

  it('makes the body readable while signing is still pending',async()=>{
    let finish!: (response: Response) => void;
    signOverride=()=>new Promise(resolve=>{finish=resolve;});
    const url='https://cdn.example.test/image.png';
    await open([message('m1',`<p>Readable first</p><img src="${url}" alt="An image">`)]);
    await waitFor(()=>expect(frame()?.closest('.reader__content')).toHaveAttribute('aria-busy','false'));
    expect(frame()?.srcdoc).toContain('Readable first');
    expect(frame()?.srcdoc).not.toContain('/api/rc/i/m1.signature');
    expect(requests).toHaveLength(1);
    finish(json({images:[{url,src:'/api/rc/i/m1.signature'}],parts:[],files:[],refused:[]}));
    await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/i/m1.signature'));
    expect(frame()?.closest('.reader__content')).toHaveAttribute('aria-busy','false');
  });
  it('lets the final frame load direct images when an inline part is pending',async()=>{
    policy.mode='direct';policy.allowDirect=true;
    let finish!: (response: Response) => void;
    signOverride=()=>new Promise(resolve=>{finish=resolve;});
    const url='https://cdn.example.test/direct.png';
    await open([message('m1',`<p>Direct images</p><img src="${url}"><img src="cid:logo@test">`)]);
    await waitFor(()=>expect(frame()?.closest('.reader__content')).toHaveAttribute('aria-busy','false'));
    expect(frame()?.srcdoc).not.toContain(`src="${url}"`);
    await waitFor(()=>expect(finish).toBeDefined());
    finish(json({images:[],parts:[{blobId:'m1.2',src:'/api/rc/p/part.signature'}],files:[],refused:[]}));
    await waitFor(()=>expect(frame()?.srcdoc).toContain(`src="${url}"`));
    expect(frame()?.srcdoc).toContain('/api/rc/p/part.signature');
  });
  it('uses the inline MIME mapping already supplied with the message',async()=>{
    const original=globalThis.fetch;
    let metadataRequests=0;
    vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
      if(init?.body&&String(init.body).includes('rc-parts')){
        metadataRequests++;
        const body=JSON.parse(String(init.body)) as {methodCalls:[string,unknown,string][]};
        return json({sessionState:'s',methodResponses:body.methodCalls.map(([method,,tag])=>[method,{accountId:'acct1',state:'s',list:[{id:'m1',mailwomanInlineParts:[]}],notFound:[]},tag])});
      }
      return original(input,init);
    }));
    const email=message('m1','<p>Inline logo</p><img src="cid:logo%40test" alt="Logo">');
    Object.assign(email,{attachments:[{partId:'2',blobId:'m1.2',cid:' <logo@test> ',type:'image/png',name:'logo.png',size:24}]});
    await open([email]);await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/p/part.signature'));
    expect(requests).toContainEqual({emailId:'m1',urls:[],parts:['m1.2']});
    expect(metadataRequests).toBe(0);
  });
  it('resolves inline images through standard nested MIME metadata when the extension is missing',async()=>{
    const original=globalThis.fetch;let standard=0;
    vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
      if(init?.body&&String(init.body).includes('rc-parts')){
        const body=JSON.parse(String(init.body)) as {methodCalls:[string,{properties:string[]},string][]};
        return json({sessionState:'s',methodResponses:body.methodCalls.map(([method,args,tag])=>{
          const fallback=args.properties.includes('bodyStructure');if(fallback)standard++;
          return [method,{accountId:'acct1',state:'s',list:[{id:'m1',...(fallback?{bodyStructure:{subParts:[{cid:'<logo@test>',blobId:'m1.2'}]}}:{})}],notFound:[]},tag];
        })});
      }
      return original(input,init);
    }));
    await open([message('m1','<p>Inline logo</p><img src="cid:logo%40test" alt="Logo">')]);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/p/part.signature'));expect(standard).toBeGreaterThan(0);
  });
  it.each(['block','ask'] as const)('does not sign ungranted remote URLs in %s mode',async mode=>{
    policy.mode=mode;await open([message('m1','<img src="https://cdn.example.test/image.png">')]);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('data-mw-ph='));
    expect(requests).toEqual([]);
  });
  it('honors a message grant in ask mode',async()=>{
    policy.mode='ask';granted=true;await open([message('m1','<img src="https://cdn.example.test/image.png">')]);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/i/m1.signature'));
  });
  async function hostRules(trusted:string[],blocked:string[]):Promise<void>{await loadSettings({refresh:true,fetcher:async()=>json({settings:{'images.trustedHosts':{value:trusted,locked:false,source:'user'},'images.blockedHosts':{value:blocked,locked:false,source:'user'}}})});}
  it('signs only trusted hosts while images are on ask, and never a blocked host in any mode',async()=>{
    policy.mode='ask';await hostRules(['cdn.shop.test'],['ads.shop.test']);
    await open([message('m1','<img src="https://cdn.shop.test/a.png"><img src="https://other.test/b.png"><img src="https://ads.shop.test/c.png">')]);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/i/m1.signature'));
    expect(requests).toEqual([{emailId:'m1',urls:['https://cdn.shop.test/a.png'],parts:[]}].map(r=>expect.objectContaining({urls:r.urls})));
  });
  it('lets a blocked host win over a grant and over proxy mode',async()=>{
    policy.mode='proxy';granted=true;await hostRules(['shop.test'],['ads.shop.test']);
    await open([message('m1','<img src="https://cdn.shop.test/a.png"><img src="https://ads.shop.test/c.png">')]);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/i/m1.signature'));
    expect(requests.at(-1)?.urls).toEqual(['https://cdn.shop.test/a.png']);
  });
  async function undoImages():Promise<void>{fireEvent.click(await screen.findByRole('button',{name:'More image options'}));fireEvent.click(await screen.findByRole('menuitem',{name:/Undo/}));}
  it('Show images -> Undo -> Show images (repeatedly) always reconciles the frame to the granted state',async()=>{
    policy.mode='ask';await open([message('m1','<p>Hi</p><img src="https://cdn.example.test/image.png">')]);
    await waitFor(()=>expect(frame()?.srcdoc).toMatch(/<img[^>]*data-mw-ph=/));
    for(let round=0;round<3;round++){
      await chooseImageAction('Show images');
      await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/i/m1.signature'));expect(frame()?.srcdoc).not.toMatch(/<img[^>]*data-mw-ph=/);
      await undoImages();
      await waitFor(()=>expect(frame()?.srcdoc).toMatch(/<img[^>]*data-mw-ph=/));expect(frame()?.srcdoc).not.toContain('/api/rc/i/');
    }
  });
  it('trusts nothing in block mode',async()=>{
    policy.mode='block';await hostRules(['cdn.shop.test'],[]);
    await open([message('m1','<img src="https://cdn.shop.test/a.png">')]);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('data-mw-ph='));expect(requests).toEqual([]);
  });
  it('keeps refused images blocked while retaining readable text',async()=>{
    signFailed=true;await open([message('m1','<p>Still readable</p><img src="https://cdn.example.test/image.png">')]);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('Still readable'));
    expect(frame()?.srcdoc).not.toContain('/api/rc/i/');expect(await screen.findByRole('alert')).toHaveTextContent('blocked');
  });
  it('does not sign image URLs when no-media is selected during sanitization', async () => {
    let finish: ((html:string)=>void)|undefined;
    vi.mocked(getCryptoWorker().sanitizeReader).mockImplementationOnce(() => new Promise(resolve => { finish=resolve; }));
    const html='<p>Visible text</p><img src="https://cdn.example.test/image.png">';
    await open([message('m1',html)]); await waitFor(()=>expect(finish).toBeDefined());
    fireEvent.click(screen.getByTestId('max-security-switch'));fireEvent.click(screen.getByRole('menuitemcheckbox',{name:'No media'}));
    finish!(sanitizeEmailHtmlReader(html,false,true));
    await waitFor(()=>expect(frame()?.srcdoc).toContain('Visible text'));
    await new Promise(resolve=>setTimeout(resolve,0)); expect(requests).toEqual([]);
    expect(frame()?.srcdoc).not.toContain("img-src");
    fireEvent.click(screen.getByTestId('max-security-switch'));fireEvent.click(screen.getByRole('menuitemcheckbox',{name:'Full'}));
    await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/i/m1.signature'));
  });
  it('discards a delayed signing result after a different message opens',async()=>{
    let resolveOld: ((value:Response)=>void)|undefined;
    signOverride=body=>body.emailId==='m1'?new Promise(resolve=>{resolveOld=resolve;}):Promise.resolve(json({images:[],parts:[],files:[],refused:[]}));
    const app=await open([message('m1','<p>Old secret</p><img src="https://cdn.example.test/image.png">'),message('m2','<p>Current message</p>')]);
    await waitFor(()=>expect(resolveOld).toBeDefined());await app.openMessage('m2');
    await waitFor(()=>expect(frame()?.srcdoc).toContain('Current message'));
    resolveOld!(json({images:[{url:'https://cdn.example.test/image.png',src:'/api/rc/i/old.signature'}],parts:[],files:[],refused:[]}));
    await new Promise(resolve => setTimeout(resolve, 0));expect(frame()?.srcdoc).not.toContain('Old secret');expect(frame()?.srcdoc).not.toContain('old.signature');
  });
});

it('downloads an arbitrary message link only after explicit selection and action', async () => {
  await open([message('m1','<a href="https://files.test/download?id=7">a file</a>')]);
  // t110: the linked-files bar; its menu lists the link, nothing is fetched before a choice.
  const show = await screen.findByRole('button',{name:'Link options'});
  expect(screen.getByTestId('linked-files-bar')).toHaveTextContent('Links in this message');
  expect(requests).toEqual([]);
  fireEvent.click(show);
  fireEvent.click(screen.getByRole('menuitem',{name:'Show files'}));
  expect(requests).toEqual([]);
  fireEvent.click(await screen.findByRole('menuitem',{name:/Download .*files\.test\/download/}));
  await waitFor(()=>expect(requests).toContainEqual({emailId:'m1',files:['https://files.test/download?id=7']}));
});
it('folds the server decoded count into the banner, read once, never as a separate line',async()=>{
  await open([message('m1','<img src="https://cdn.test/image.png">')]);
  await waitFor(()=>expect(screen.getByTestId('remote-content-bar')).toHaveTextContent('Images loaded through the server · 2 trackers removed'),{timeout:5000});
  const stats=vi.mocked(fetch).mock.calls.filter(([u])=>String(u).includes('/api/rc/stats?'));
  expect(stats).toHaveLength(1);
  expect(screen.queryByText(/recently decoded/)).toBeNull();
});

// t110: every notice above the body is the same bar, in one stack and a fixed
// order (list, images, files, attachments); attachments collapse in place.
describe('Reader notice bars',()=>{
  it('places attachments after the message only when the user or admin enables it', async () => {
    await loadSettings({refresh:true,fetcher:async()=>json({settings:{'reader.attachmentsAtEnd':{value:true,locked:true,source:'global'}}})});
    const email={...message('m1','<p>Message before attachments</p>'),hasAttachment:true,attachments:[{partId:'2',blobId:'a1',name:'notes.txt',type:'text/plain',size:2048}]} as Email;
    await open([email]);
    const attachments=await screen.findByTestId('reader-attachments-bar');
    await waitFor(()=>expect(frame()?.srcdoc).toContain('Message before attachments'));
    expect(screen.getByTestId('reader-notice-stack')).not.toContainElement(attachments);
    expect(frame()!.compareDocumentPosition(attachments) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getAllByTestId('reader-attachments-bar')).toHaveLength(1);
  });
  it('stacks the remote-images, linked-files and attachments bars on one frame, in order',async()=>{
    policy.mode='ask';
    const html='<p>Report</p><img src="https://cdn.example.test/image.png"><a href="https://files.example.test/q3/report%20final.pdf">report</a>';
    const email={...message('m1',html),hasAttachment:true,attachments:[{partId:'2',blobId:'a1',name:'notes.txt',type:'text/plain',size:2048},{partId:'3',blobId:'a2',name:'plan.pdf',type:'application/pdf',size:1024*1024}]} as Email;
    await open([email]);
    const stack=await screen.findByTestId('reader-notice-stack');
    await waitFor(()=>expect([...stack.querySelectorAll('[data-notice-bar]')].map(bar=>bar.getAttribute('data-testid'))).toEqual(['message-privacy-bar','reader-attachments-bar']));
    const bars=[...stack.querySelectorAll<HTMLElement>('[data-notice-bar]')];
    expect(new Set(bars.map(bar=>bar.className)).size).toBe(1);
    expect(screen.getByTestId('linked-files-bar')).toHaveTextContent(/One file linked in this message · \u2068files\.example\.test\u2069/);
    fireEvent.click(await screen.findByRole('button',{name:'Link options'}));fireEvent.click(screen.getByRole('menuitem',{name:'Show files'}));
    expect(screen.getByRole('menuitem',{name:/Download \u2068report final\.pdf\u2069 from \u2068files\.example\.test\u2069/})).toBeInTheDocument();
    expect(requests.some(r=>r.files)).toBe(false);
    const attachments=screen.getByTestId('reader-attachments-bar');
    expect(attachments).toHaveTextContent(/^2 attachments · 1 MB/);
    const toggle=screen.getByTestId('reader-attachments-toggle');
    expect(toggle).toHaveAttribute('aria-expanded','false');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded','true');expect(screen.getByTestId('reader-attachments').parentElement).not.toHaveAttribute('hidden');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded','false');expect(toggle).toHaveAccessibleName('Show attachments');
    expect(screen.getByTestId('reader-attachments').parentElement).toHaveAttribute('hidden');
    expect(document.getElementById(toggle.getAttribute('aria-controls')!)).toBe(screen.getByTestId('reader-attachments').parentElement);
  });
});

// t60: the mailbox route's <Suspense> wraps the whole shell. A reader that reads
// a loading resource directly (here the remote-content policy, for the banner)
// suspends it: the shell is swapped for its fallback and back, and every open
// message frame reloads (blank bodies, remote images fetched twice).
describe('Reader under the mailbox Suspense',()=>{
  it('never suspends the shell while the remote-content policy loads',async()=>{
    // A standing grant shows the remote-content bar before the policy arrives.
    policy.mode='ask';granted=true;
    let release:()=>void=()=>{};const gate=new Promise<void>(resolve=>{release=resolve;});
    const base=vi.mocked(fetch).getMockImplementation()!;
    vi.mocked(fetch).mockImplementation(async(input,init)=>{if(String(input).endsWith('/api/rc/policy'))await gate;return base(input,init);});
    const emails=[message('m1','<p>Body text</p><img src="https://cdn.example.test/image.png">')];
    const app=createAppState(makeClient({emails}));
    let fallbacks=0;const Fallback=()=>{fallbacks+=1;return <p>Shell loading</p>;};
    render(()=><Suspense fallback={<Fallback/>}><AppContext.Provider value={app}><p>Shell</p><Reader /></AppContext.Provider></Suspense>);
    await app.login({username:'me@example.org',password:'p'});await app.openMessage('m1');
    await screen.findByRole('toolbar',{name:'Message actions'});
    await new Promise(resolve=>setTimeout(resolve,50));
    expect(screen.getByText('Shell')).toBeInTheDocument();
    release();
    await waitFor(()=>expect(frame()?.srcdoc).toContain('Body text'));
    expect(fallbacks).toBe(0);
  });
});

// t79: a zoom step stores reader.zoom, which replaces the settings map. Neither
// the level nor that write may rebuild the body: the policy is not asked for
// again, nothing is re-signed, the frame keeps its element and its document.
describe('Reader body across zoom steps',()=>{
  it('keeps the same frame and document, and asks for nothing again',async()=>{
    const { setReaderZoom, resetZoom, readerZoom } = await import('./readerZoom.ts');
    const { settings } = await import('../api/settings.ts');
    let policyReads=0;const puts:string[]=[];
    const base=vi.mocked(fetch).getMockImplementation()!;
    vi.mocked(fetch).mockImplementation(async(input,init)=>{
      const url=String(input);
      if(url.endsWith('/api/rc/policy'))policyReads++;
      if(url.includes('/api/settings/')&&init?.method==='PUT'){puts.push(url);return json({value:JSON.parse(String(init.body)).value,source:'user',locked:false});}
      return base(input,init);
    });
    await open([message('m1','<p>Zoom body</p><img src="https://cdn.example.test/image.png">')]);
    await waitFor(()=>expect(frame()?.srcdoc).toContain('/api/rc/i/m1.signature'));
    await new Promise(resolve=>setTimeout(resolve,20));
    const element=frame()!;const doc=element.srcdoc;const reads=policyReads;const signs=requests.length;
    expect(doc).not.toContain('zoom');
    for(const level of [125,150,200,90]){
      setReaderZoom(level);expect(readerZoom()).toBe(level);
      await new Promise(resolve=>setTimeout(resolve,20));
      expect(frame()).toBe(element);expect(frame()!.srcdoc).toBe(doc);
    }
    await waitFor(()=>expect(settings()['reader.zoom']?.value).toBe(90));
    await new Promise(resolve=>setTimeout(resolve,20));
    expect(puts.length).toBeGreaterThan(0);
    expect(frame()).toBe(element);expect(frame()!.srcdoc).toBe(doc);
    expect(policyReads-reads,'policy fetched again').toBe(0);
    expect(requests.length-signs,'content signed again').toBe(0);
    resetZoom();
  });
});
