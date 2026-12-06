// t120 R11: the Reader's remote-content and link-trust gates read `settingsConfirmed()`, not
// `settingsLoadStatus()==='ready'`. A kept copy of earlier settings makes the status 'ready'
// before this visit's answer; these tests hold the map 'ready' with the keys present while
// confirmation is withheld, so a gate that read the status instead would open.
// (The stale-safe allowlist keeps these keys out of a real kept copy; this checks the second
// layer on its own.)
import { beforeAll, beforeEach, afterEach, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@solidjs/testing-library';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createEffect } from 'solid-js';
import { Reader } from './Reader.tsx';
import { makeClient, mkEmail } from './appHarness.tsx';
import { createAppState } from '../state/store.ts';
import { AppContext } from '../state/context.ts';
import { getCryptoWorker } from '../crypto/index.ts';
import { initSync, sanitizeEmailHtmlReader, sanitizeEmailHtmlReaderSafe } from '../wasm/mw-sanitize/mw_sanitize.js';
import type { RemotePolicy } from '../api/remote-content.ts';
import { clearSettings, loadSettings, settingsLoadStatus } from '../api/settings.ts';
import type { Email } from '../api/jmap-types.ts';
import { clearFeatures, loadFeatures } from '../state/features.ts';

const gate = vi.hoisted(() => ({ set: (_value: boolean) => {} }));
vi.mock('../api/settings.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/settings.ts')>();
  const { createSignal } = await import('solid-js');
  const [withheld, setWithheld] = createSignal(false);
  gate.set = setWithheld;
  // The real module, with this visit's confirmation withheld on demand.
  return { ...actual, settingsConfirmed: () => !withheld() && actual.settingsConfirmed() };
});
vi.mock('./DirectReaderFrame.tsx', () => ({ DirectReaderFrame: (props: {html:string;title:string;documentKey?:string;onDisplayed?:(html:string,key:string|undefined)=>void}) => { createEffect(()=>{const html=props.html,key=props.documentKey;setTimeout(()=>props.onDisplayed?.(html,key),0);}); return <iframe class="reader__frame" title={props.title} sandbox="" srcdoc={props.html} />; } }));
beforeAll(() => initSync({ module: readFileSync(resolve('src/wasm/mw-sanitize/mw_sanitize_bg.wasm')) }));

const json = (body:unknown,status=200) => new Response(JSON.stringify(body), {status,headers:{'content-type':'application/json'}});
const message = (id: string, html: string): Email => mkEmail(id, { from: [{ name: 'Sender', email:'sender@example.test' }], htmlBody: [{ partId:'1',blobId:null,size:html.length,type:'text/html' }], bodyValues: { '1':{value:html} } });
const frame=()=>document.querySelector<HTMLIFrameElement>('iframe.reader__frame');
const linkHref=()=>new DOMParser().parseFromString(frame()?.srcdoc??'','text/html').querySelector('a')?.hasAttribute('href');
const policy: RemotePolicy = { mode:'proxy',trackers:true,cleanLinks:true,allowDirect:false,inlineParts:true,locked:{mode:false,trackers:false,cleanLinks:false} };

beforeEach(() => {
  clearFeatures();clearSettings();gate.set(false);
  vi.spyOn(getCryptoWorker(),'sanitizeReader').mockImplementation(async r => (r.allowSanitizedHtml?sanitizeEmailHtmlReaderSafe:sanitizeEmailHtmlReader)(r.html,r.blockTrackers,r.cleanLinks));
  vi.stubGlobal('fetch',vi.fn(async(input: RequestInfo | URL) => {
    const url=String(input);
    if(url.includes('/api/rc/stats?')) return json({decodedTrackersReplaced:0,limited:false,windowSecs:3600});
    if(url.endsWith('/api/rc/policy')) return json(policy);
    if(url.endsWith('/api/remote-images/grants')) return json({list:[]});
    if(url.endsWith('/api/rc/sign')) return json({images:[],parts:[],files:[],refused:[]});
    return json({},404);
  }));
});
afterEach(()=>{gate.set(false);vi.restoreAllMocks();vi.unstubAllGlobals();});

async function open(emails:Email[]) {
  const app=createAppState(makeClient({emails}));
  render(()=> <AppContext.Provider value={app}><Reader active /></AppContext.Provider>);
  await app.login({username:'me@example.org',password:'p'});await app.openMessage(emails[0]!.id);
  await screen.findByRole('toolbar',{name:'Message actions'});
  return app;
}

it('offers original HTML only once this visit\'s settings are confirmed, not while a ready map is unconfirmed', async () => {
  const raw='<html><body><div data-original-layout="kept">Authored layout</div></body></html>';
  await open([message('m1',raw)]);
  await waitFor(()=>expect(frame()).not.toBeNull());
  gate.set(true);
  await loadFeatures({refresh:true,fetcher:async()=>json({features:{'reading.original_html':{enabled:true,limits:{},settings:{}}}})});
  await loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.reader.allowOriginalHtml':{value:true,locked:false,source:'user'}}})});
  await new Promise((done)=>setTimeout(done,20));
  expect(settingsLoadStatus()).toBe('ready');
  expect(screen.queryByRole('button',{name:'Show Original HTML'})).toBeNull();
  // Confirmation arrives: the same map now opens the gate.
  gate.set(false);
  expect(await screen.findByRole('button',{name:'Show Original HTML'})).toBeInTheDocument();
});

it('does not apply a stored sender-domain link trust while a ready map is unconfirmed', async () => {
  await loadSettings({refresh:true,fetcher:async()=>json({settings:{'links.trustedSenderDomains':{value:['example.test'],locked:false,source:'user'}}})});
  gate.set(true);
  await open([message('m1','<a href="https://safe.test/page">First</a>')]);
  await screen.findByRole('button',{name:'Link options'});
  await waitFor(()=>expect(frame()).not.toBeNull());
  expect(settingsLoadStatus()).toBe('ready');
  await new Promise((done)=>setTimeout(done,20));
  expect(linkHref()).toBe(false);
  gate.set(false);
  await waitFor(()=>expect(linkHref()).toBe(true));
});
