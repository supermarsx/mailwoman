import {afterEach,beforeAll,beforeEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor,within} from '@solidjs/testing-library';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {Reader} from './Reader.tsx';
import {MessageList} from './MessageList.tsx';
import {getKeymap} from '../keymap/index.ts';
import {makeClient,mkEmail} from './appHarness.tsx';
import {createAppState} from '../state/store.ts';
import {AppContext} from '../state/context.ts';
import {clearSettings,loadSettings} from '../api/settings.ts';
import {initSync,sanitizeEmailHtmlReader} from '../wasm/mw-sanitize/mw_sanitize.js';
import {getCryptoWorker} from '../crypto/index.ts';
import type {ComposeInitial} from './compose/reply.ts';

beforeAll(()=>initSync({module:readFileSync(resolve('src/wasm/mw-sanitize/mw_sanitize_bg.wasm'))}));
vi.mock('./security/SpamScore.tsx',()=>({SpamScore:()=>null}));
vi.mock('./security/DeliveryStatus.tsx',()=>({DeliveryStatus:()=>null}));

// The reader's Reply / Reply all / Forward / Download / Print actions follow the
// mail.allow* settings (the toolbar's own item list is covered by
// ReaderToolbar.mailFeatures.test.tsx; this runs the whole Reader).

const EMAIL=mkEmail('m1',{blobId:'m1',subject:'Plans',htmlBody:[{partId:'1',blobId:null,size:0,type:'text/html'}],bodyValues:{'1':{value:'<p>Body</p>'}}});
const apply=(values:Record<string,boolean>,source:'global'|'user'='global')=>loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value,source,locked:source==='global'}]))}),{headers:{'content-type':'application/json'}})});

async function open(values:Record<string,boolean>){
  const client=makeClient({emails:[EMAIL]});
  const app=createAppState(client);const onCompose=vi.fn<(initial:ComposeInitial)=>void>();
  render(()=><AppContext.Provider value={app}><Reader onCompose={onCompose}/></AppContext.Provider>);
  await app.login({username:'me@example.org',password:'p'});
  await apply(values);
  await app.openMessage('m1');
  const toolbar=await screen.findByRole('toolbar',{name:'Message actions'});
  return {app,onCompose,toolbar};
}

describe('Reader and the mail feature settings',()=>{
  beforeEach(()=>{clearSettings();vi.stubGlobal('fetch',vi.fn(async()=>new Response('{}',{status:404})));});
  afterEach(()=>{cleanup();clearSettings();vi.restoreAllMocks();vi.unstubAllGlobals();});

  it('does not reply to a stale preview or a reader hidden in a retained workspace',async()=>{
    const {toolbar,onCompose}=await open({});
    const reader=toolbar.closest<HTMLElement>('.reader')!;
    const row=document.createElement('button');
    row.className='list__row';
    row.dataset['emailId']='different';
    document.body.append(row);
    try {
      row.focus();
      const actions=['reply','replyAll','forward'];
      for (const action of actions) expect(getKeymap().run(action),action).toBe(false);
      reader.hidden=true;
      row.blur();
      for (const action of actions) expect(getKeymap().run(action),action).toBe(false);
      expect(onCompose).not.toHaveBeenCalled();
      reader.hidden=false;
      expect(getKeymap().run('replyAll')).toBe(true);
      await waitFor(()=>expect(onCompose).toHaveBeenCalledTimes(1));
      expect(onCompose.mock.calls[0]![0].mode).toBe('reply-all');
    } finally { row.remove(); }
  });

  it('opens the focused row through its host before the reader prepares a reply',async()=>{
    const app=createAppState(makeClient({emails:[EMAIL]}));
    const onCompose=vi.fn<(initial:ComposeInitial)=>void>();
    const open=vi.fn(async(id:string)=>{await app.openMessage(id);});
    const {container}=render(()=><AppContext.Provider value={app}>
      <MessageList onOpenMessage={open} onCompose={onCompose}/>
      <Reader onCompose={onCompose}/>
    </AppContext.Provider>);
    await app.login({username:'me@example.org',password:'p'});
    await apply({});
    const row=await waitFor(()=>{
      const target=container.querySelector<HTMLButtonElement>('.list__row[data-email-id="m1"]');
      expect(target).toBeTruthy();
      return target!;
    });
    row.focus();
    expect(getKeymap().run('reply')).toBe(true);
    expect(open).toHaveBeenCalledWith('m1');
    await waitFor(()=>expect(onCompose).toHaveBeenCalledTimes(1));
    expect(onCompose.mock.calls[0]![0].mode).toBe('reply');
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('does not open a focused draft for reply or send spam commands when hidden by policy',async()=>{
    const draft={...EMAIL,keywords:{$draft:true}};
    const app=createAppState(makeClient({emails:[draft]}));
    const onCompose=vi.fn<(initial:ComposeInitial)=>void>();
    const open=vi.fn();
    const spam=vi.spyOn(app,'markSpam').mockResolvedValue(undefined);
    const {container}=render(()=><AppContext.Provider value={app}>
      <MessageList onOpenMessage={open} onCompose={onCompose}/>
    </AppContext.Provider>);
    await app.login({username:'me@example.org',password:'p'});
    await apply({'mail.showSpam':false});
    const row=container.querySelector<HTMLButtonElement>('.list__row[data-email-id="m1"]')!;
    row.focus();
    for (const action of ['reply','replyAll','forward','spam']) expect(getKeymap().run(action),action).toBe(false);
    expect(open).not.toHaveBeenCalled();
    expect(spam).not.toHaveBeenCalled();
  });

  it('declines reply shortcuts blocked by policy',async()=>{
    const {onCompose}=await open({'mail.allowReply':false,'mail.allowForward':false});
    for (const action of ['reply','replyAll','forward']) expect(getKeymap().run(action),action).toBe(false);
    expect(onCompose).not.toHaveBeenCalled();
  });

  it('offers Reply, Reply all and Forward by default and hands the composer a reply',async()=>{
    const {toolbar,onCompose}=await open({});
    for(const name of ['Reply','Reply all','Forward'])expect(within(toolbar).getByRole('button',{name})).toBeInTheDocument();
    fireEvent.click(within(toolbar).getByRole('button',{name:'Reply'}));
    await waitFor(()=>expect(onCompose).toHaveBeenCalledTimes(1));
  });

  it('removes Reply and Reply all when mail.allowReply is off, keeping Forward usable',async()=>{
    const {toolbar,onCompose}=await open({'mail.allowReply':false});
    expect(within(toolbar).queryByRole('button',{name:'Reply'})).toBeNull();
    expect(within(toolbar).queryByRole('button',{name:'Reply all'})).toBeNull();
    fireEvent.click(within(toolbar).getByRole('button',{name:'Forward'}));
    await waitFor(()=>expect(onCompose).toHaveBeenCalledTimes(1));
    expect((onCompose.mock.calls[0]![0] as ComposeInitial).mode).toBe('forward');
  });

  it('removes Forward when mail.allowForward is off, keeping Reply',async()=>{
    const {toolbar}=await open({'mail.allowForward':false});
    expect(within(toolbar).queryByRole('button',{name:'Forward'})).toBeNull();
    expect(within(toolbar).getByRole('button',{name:'Reply'})).toBeInTheDocument();
  });

  it('removes Print and message export when mail.allowPrint and mail.allowDownload are off',async()=>{
    const {toolbar}=await open({});
    const present=(id:string)=>toolbar.querySelector(`[data-reader-item="${id}"]`)!==null;
    expect(present('print')).toBe(true);expect(present('export')).toBe(true);
    cleanup();
    const off=await open({'mail.allowPrint':false,'mail.allowDownload':false});
    const gone=(id:string)=>off.toolbar.querySelector(`[data-reader-item="${id}"]`)===null;
    expect(gone('print')).toBe(true);expect(gone('export')).toBe(true);
  });

  it('translates the open message only while assistant body sharing is allowed',async()=>{
    vi.spyOn(getCryptoWorker(),'sanitizeReader').mockImplementation(async request=>sanitizeEmailHtmlReader(request.html,request.blockTrackers,request.cleanLinks));
    const {app,toolbar}=await open({'assistant.allowReadBody':true});
    const action=()=>toolbar.querySelector('[data-reader-item="translate-message"]');
    expect(action()).toBeNull();
    vi.spyOn(app.assist.service,'getConfig').mockResolvedValue({availability:'enabled',capabilities:['assistant'],endpointHost:'provider.example',includeE2ee:false,includeAttachments:false});
    const invoke=vi.spyOn(app.assist.service,'invoke').mockResolvedValue({text:'Traduction',actions:[],disclosure:{endpointHost:'provider.example',sent:['your prompt','1 message excerpt(s)'],withheld:[]}});
    await app.assist.loadConfig();
    await waitFor(()=>expect(action()).toBeInTheDocument());
    const frame=await screen.findByTitle('Message body') as HTMLIFrameElement;
    fireEvent.click(within(toolbar).getByRole('button',{name:'More actions'}));
    fireEvent.click(await screen.findByRole('menuitem',{name:'Translate message with AI'}));
    const dialog=await screen.findByRole('dialog',{name:'Translate message with AI'});
    expect(invoke).not.toHaveBeenCalled();
    const translate=within(dialog).getByRole('button',{name:'Translate'});
    await waitFor(()=>expect(translate).toBeEnabled(),{timeout:8000});
    fireEvent.click(translate);
    expect(await within(dialog).findByText('Traduction')).toBeVisible();
    expect(invoke.mock.calls[0]?.[0].context[0]?.text).toBe('Plans\n\nBody');
    fireEvent.click(within(dialog).getByRole('button',{name:'Close'}));
    const token=new URLSearchParams(new URL(frame.src).hash.slice(1)).get('token');
    const bridge=vi.spyOn(frame.contentWindow!,'postMessage');
    const report=(type:string,revision?:number)=>fireEvent(window,new MessageEvent('message',{
      source:frame.contentWindow,origin:'null',data:{type,token,revision},
    }));
    report('mw-reader-ready');
    const rendered=bridge.mock.calls.filter(([message])=>message?.type==='mw-reader-frame').at(-1);
    expect(rendered).toBeDefined();
    report('mw-reader-displayed',rendered?.[0].revision);
    await apply({'assistant.allowReadBody':true,'assistant.autoTranslateMessages':true});
    expect(invoke).toHaveBeenCalledOnce();
    await apply({'assistant.allowReadBody':true,'assistant.autoTranslateMessages':true},'user');
    await waitFor(()=>expect(screen.getByText('AI translation')).toBeVisible());
    expect(invoke).toHaveBeenCalledTimes(2);
    expect(invoke.mock.calls[1]?.[0].prompt).toContain('MW_ALREADY_IN_TARGET_LANGUAGE');
    await apply({'assistant.allowReadBody':false,'assistant.autoTranslateMessages':true},'user');
    await waitFor(()=>expect(screen.queryByRole('dialog',{name:'Translate message with AI'})).toBeNull());
    expect(screen.queryByText('AI translation')).toBeNull();
    expect(action()).toBeNull();
  },15000);
});
