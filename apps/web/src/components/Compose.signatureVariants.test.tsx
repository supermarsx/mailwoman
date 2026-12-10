import { allowSendChecks } from './compose/sendChecksTestSettings.ts';
import {chooseComposeFormat} from './compose/nativeHtmlTestHarness.ts';
import {beforeEach,afterEach,expect,it,vi} from 'vitest';
import {render,screen,fireEvent,waitFor} from '@solidjs/testing-library';
import {Compose} from './Compose.tsx';
import {makeClient} from './appHarness.tsx';
import {AppContext} from '../state/context.ts';
import {createAppState} from '../state/store.ts';
import {clearDrafts,flushDrafts,listDrafts,saveDraft} from './compose/drafts-store.ts';
import type {Identity,JmapRequest,JmapResponse} from '../api/jmap-types.ts';
import type {ComposeInitial} from './compose/reply.ts';
import {t} from '../i18n/index.ts';
import {createRoot} from 'solid-js';
import {SettingsService} from '../screens/Settings/service.ts';
import {setImmediate as yieldToNode} from 'node:timers/promises';
const disposers:(()=>void)[]=[];
const primary=(over:Partial<Identity>={}):Identity=>({id:'primary',name:'Primary',email:'me@example.org',replyTo:null,sentMailboxId:null,signatureHtml:'<p>NEW BRAND</p>',signatureText:'NEW BRAND',signatureFormat:'html',replySignatureHtml:'<table cellpadding="13"><tr><td>REPLY BRAND</td></tr></table>',replySignatureText:'REPLY BRAND',replySignatureFormat:'html',...over});
const initial=(mode:ComposeInitial['mode']='reply'):ComposeInitial=>({mode,to:'alice@example.org',cc:'',subject:'Re: Topic',bodyHtml:'<p>Answer</p>',bodyText:'Answer',inReplyTo:[],references:[],attachments:[],quotesDecrypted:false,...(mode==='reply'||mode==='reply-all'?{source:{emailId:'original',keyword:'$answered' as const}}:{})});
beforeEach(async()=>{localStorage.clear();clearDrafts();await flushDrafts();await allowSendChecks();vi.stubGlobal('fetch',vi.fn(async()=>new Response('{}',{status:404})));});
afterEach(async()=>{for(const dispose of disposers.splice(0))dispose();vi.unstubAllGlobals();await yieldToNode();});
async function open(identities:Identity[],seed?:ComposeInitial,resumeDraftId?:string,format:'plain'|'html'='plain',prepareRecipient=true){
 const client=makeClient({identities}),app=createRoot(dispose=>{disposers.push(dispose);return createAppState(client);}),close=vi.fn();await app.login({username:'me@example.org',password:'p'});await app.loadIdentities();
 render(()=><AppContext.Provider value={app}><Compose onClose={close} {...(seed?{initial:seed}:{})} {...(resumeDraftId?{resumeDraftId}:{})}/></AppContext.Provider>);
 await chooseComposeFormat(format);if(prepareRecipient&&!seed&&!resumeDraftId)fireEvent.input(screen.getByLabelText('To'),{target:{value:'alice@example.org'}});
 return {client,close};
}
it('keeps an automatic signature and its inline image out of recovery until the user composes a message',async()=>{
 const logo='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
 const json=(value:unknown)=>new Response(JSON.stringify(value),{headers:{'content-type':'application/json'}});
 vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL)=>{
  const url=String(input);
  if(url.endsWith('/jmap/session'))return json(await makeClient().session());
  if(url.endsWith('/u'))return json({accountId:'acct1',blobId:'signature-upload',type:'image/png',size:68});
  return new Response('{}',{status:404});
 }));
 Object.assign(URL,{createObjectURL:vi.fn(()=>'blob:signature-preview'),revokeObjectURL:vi.fn()});
 await open([primary({signatureHtml:`<p>NEW BRAND<img src="data:image/png;base64,${logo}"></p>`})],undefined,undefined,'html',false);
 const frame=await screen.findByTitle('Visual editor') as HTMLIFrameElement;
 const drafts=()=>listDrafts('acct1','test-storage-authority-acct1');
 await waitFor(()=>expect(frame.contentDocument?.querySelector('#mw-native-editor img')).toBeTruthy());
 expect(drafts()).toEqual([]);
 fireEvent.input(screen.getByLabelText('Subject'),{target:{value:'My message'}});
 await waitFor(()=>expect(drafts()[0]?.subject).toBe('My message'));
 expect(drafts()[0]?.inline).toEqual([expect.objectContaining({blobId:'signature-upload'})]);
});
it('retains the signature-only draft when the user opted into saving empty drafts',async()=>{
 await allowSendChecks({'mail.saveEmptyDrafts':{value:true,source:'user',locked:false}});
 await open([primary()],undefined,undefined,'html',false);
 await waitFor(()=>expect(listDrafts('acct1','test-storage-authority-acct1')[0]?.bodyHtml).toContain('NEW BRAND'));
});
it('skips a manually inserted signature and keeps an explicitly selected sending identity',async()=>{
 await allowSendChecks({'mail.showFrom':{value:true,source:'user',locked:false}});
 await open([primary({signatureHtml:null,signatureText:null}),primary({id:'other',email:'other@example.org'})],undefined,undefined,'html',false);
 const frame=await screen.findByTitle('Visual editor') as HTMLIFrameElement;
 const drafts=()=>listDrafts('acct1','test-storage-authority-acct1');
 fireEvent.click(screen.getByRole('tab',{name:'Insert'}));
 fireEvent.click(await screen.findByTestId('signature-menu'));
 fireEvent.click(screen.getByTestId('signature-at-cursor'));
 await waitFor(()=>expect(frame.contentDocument?.getElementById('mw-native-editor')).toHaveTextContent(/REPLY BRAND|NEW BRAND/));
 expect(drafts()).toEqual([]);
 fireEvent.change(await screen.findByLabelText('From'),{target:{value:'other'}});
 await waitFor(()=>expect(drafts()[0]?.identityId).toBe('other'));
});
async function send(state:Awaited<ReturnType<typeof open>>):Promise<string>{fireEvent.click(screen.getByRole('button',{name:'Send'}));await waitFor(()=>expect(state.close).toHaveBeenCalledOnce());const request=vi.mocked(state.client.jmap).mock.calls.map(call=>call[0]).find(item=>item.methodCalls.some(call=>call[0]==='EmailSubmission/set'))!;const create=request.methodCalls.find(call=>call[0]==='Email/set')![1]['create'] as Record<string,{bodyValues:{body:{value:string}}}>;return create['draft']!.bodyValues.body.value;}
it.each(['reply','reply-all'] as const)('uses the reply assignment for %s with the default sending identity',async mode=>{const state=await open([primary()],initial(mode));await waitFor(()=>expect((screen.getByLabelText('Body') as HTMLTextAreaElement).value).toContain('REPLY BRAND'));const body=await send(state);expect(body).toContain('REPLY BRAND');expect(body).not.toContain('NEW BRAND');});
it.each([undefined,'forward'] as const)('uses the new-message assignment outside reply context: %s',async mode=>{const state=await open([primary()],mode?initial(mode):undefined);const body=await send(state);expect(body).toContain('NEW BRAND');expect(body).not.toContain('REPLY BRAND');});
it('starts a plain message above the signature with a writable space and caret at the top',async()=>{
 await open([primary({signatureHtml:null,signatureText:'NEW BRAND',signatureFormat:'plain'})]);
 const field=screen.getByLabelText('Body') as HTMLTextAreaElement;
 await waitFor(()=>expect(field.value).toContain('NEW BRAND'));
 expect(field.value).toMatch(/^\n{2,}-- \nNEW BRAND$/);
 expect(field.selectionStart).toBe(0);
});
it('keeps an explicit no-reply assignment empty',async()=>{const state=await open([primary({replySignatureHtml:null,replySignatureText:null,replySignatureFormat:'plain'})],initial());expect(screen.queryByTestId('compose-auto-signature')).toBeNull();expect(await send(state)).toBe('Answer');});
it('selects an unassigned account signature from the Message ribbon without switching From',async()=>{
 await allowSendChecks({'mail.showFrom':{value:true,source:'user',locked:false}});
 const signature={name:'Support desk',body:'Support desk team',format:'plain',isDefault:false};
 vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL)=>{
  const url=typeof input==='string'?input:input instanceof URL?input.href:input.url;
  return url.endsWith('/api/account/signatures')?Response.json({signatures:[signature]}):new Response('{}',{status:404});
 }));
 const noSignature={signatureHtml:null,signatureText:null};
 const state=await open([primary(noSignature),primary({...noSignature,id:'other',email:'other@example.org'})]);
 const from=await screen.findByRole('combobox',{name:t('mail-compose-from')});
 fireEvent.change(from,{target:{value:'other'}});
 fireEvent.input(screen.getByLabelText('Subject'),{target:{value:'Support update'}});
 fireEvent.click(screen.getByRole('button',{name:'Signature'}));
 fireEvent.click(await screen.findByRole('menuitemradio',{name:/Support desk/}));
 await waitFor(()=>expect((screen.getByLabelText('Body') as HTMLTextAreaElement).value).toContain('Support desk team'));
 expect(await send(state)).toContain('Support desk team');
 const creation=vi.mocked(state.client.jmap).mock.calls.flatMap(([request])=>request.methodCalls)
  .find(([method])=>method==='EmailSubmission/set');
 expect(creation?.[1]).toMatchObject({create:{send:{identityId:'other',envelope:{mailFrom:{email:'other@example.org'}}}}});
});
it('refreshes the identity in an open draft after Settings confirms an update',async()=>{
 await allowSendChecks({'mail.showFrom':{value:true,source:'user',locked:false}});
 const noSignature={signatureHtml:null,signatureText:null};
 const identities=[primary(noSignature),primary({...noSignature,id:'other',name:'Other',email:'other@example.org'})];
 const {client}=await open(identities);
 const jmap=vi.mocked(client.jmap).getMockImplementation()!;
 vi.mocked(client.jmap).mockImplementation(async request=>structuredClone(await jmap(request)));
 const field=()=>document.querySelector<HTMLSelectElement>('.compose__from-row select');
 if(!field())fireEvent.click(screen.getByRole('button',{name:'From'}));
 const from=await waitFor(()=>{expect(field()).not.toBeNull();return field()!;});
 fireEvent.change(from,{target:{value:'other'}});
 expect(from).toHaveValue('other');
 const body=screen.getByLabelText('Body') as HTMLTextAreaElement;
 fireEvent.input(body,{target:{value:'Still editing this draft'}});
 const fetcher=vi.fn(async(_input:string,init?:RequestInit)=>{
  if(init?.method!=='POST')return Response.json({identities});
  const updated=JSON.parse(String(init.body)) as {id:string;name:string;email:string};
  identities[1]={...identities[1]!,...updated};
  return Response.json({ok:true,id:updated.id});
 });
 await new SettingsService(fetcher).upsertIdentity({id:'other',name:'Updated identity',email:'updated@example.org'});
 await waitFor(()=>expect(from.selectedOptions[0]).toHaveTextContent('Updated identity'));
 expect(from).toHaveValue('other');
 expect(body).toHaveValue('Still editing this draft');
 expect((await new SettingsService(fetcher).listIdentities()).find(identity=>identity.id==='other')?.email).toBe('updated@example.org');
},20_000);
it('sends edits to the actual signature and does not restore a signature removed from the body',async()=>{
 const state=await open([primary()],initial());const body=screen.getByLabelText('Body') as HTMLTextAreaElement;
 await waitFor(()=>expect(body.value).toContain('REPLY BRAND'));
 fireEvent.input(body,{target:{value:'Answer\n\n-- \nEdited signature'}});
 expect(await send(state)).toBe('Answer\n\n-- \nEdited signature');
});
it('keeps the whole body empty after the clear-body button removes the assigned signature',async()=>{
 const state=await open([primary()],initial());await waitFor(()=>expect((screen.getByLabelText('Body') as HTMLTextAreaElement).value).toContain('REPLY BRAND'));
 fireEvent.click(screen.getByTestId('compose-clear-body'));expect(screen.getByLabelText('Body')).toHaveValue('');
 expect(await send(state)).toBe('');
});
it('inherits the new assignment when reply fields are absent on an old server',async()=>{const id=primary();delete id.replySignatureHtml;delete id.replySignatureText;delete id.replySignatureFormat;const state=await open([id],initial());const body=await send(state);expect(body).toContain('NEW BRAND');expect(body).not.toContain('REPLY BRAND');});
it('uses a reply-only assignment when the new-message signature is explicitly empty',async()=>{const state=await open([primary({signatureHtml:null,signatureText:null,signatureFormat:'plain'})],initial());const body=await send(state);expect(body).toContain('REPLY BRAND');expect(body).not.toContain('NEW BRAND');});
it('uses the reply assignment after restoring saved source metadata',async()=>{saveDraft({id:'restored',accountId:'acct1',storageAuthority:'test-storage-authority-acct1',to:'alice@example.org',subject:'Saved',bodyHtml:'<p>Saved answer</p>',bodyText:'Saved answer',savedAt:1,source:{emailId:'original',keyword:'$answered'}});const state=await open([primary()],undefined,'restored');const body=await send(state);expect(body).toContain('REPLY BRAND');expect(body).not.toContain('NEW BRAND');});
it('changes the automatic reply signature with the selected sending identity',async()=>{const state=await open([primary(),primary({id:'other',name:'Other',email:'other@example.org',replySignatureHtml:null,replySignatureText:'OTHER REPLY',replySignatureFormat:'plain'})],initial());fireEvent.click(screen.getByRole('button',{name:'From'}));{const chip=screen.queryByTestId('compose-from-chip');if(chip)fireEvent.click(chip);}fireEvent.change(await screen.findByLabelText('From'),{target:{value:'other'}});await waitFor(()=>expect((screen.getByLabelText('Body') as HTMLTextAreaElement).value).toContain('OTHER REPLY'));const body=await send(state);expect(body).toContain('OTHER REPLY');expect(body).not.toContain('REPLY BRAND');});
it('lets a manually selected new variant replace the automatic reply variant without duplication',async()=>{const state=await open([primary()],initial());fireEvent.click(screen.getByRole('tab',{name:'Insert'}));fireEvent.click(await screen.findByTestId('signature-menu'));expect(screen.getByTestId('signature-choice-primary')).toHaveTextContent('New messages');expect(screen.getByTestId('signature-choice-primary:reply')).toHaveTextContent('Replies');fireEvent.click(screen.getByTestId('signature-choice-primary'));await waitFor(()=>expect(screen.queryByTestId('compose-auto-signature')).toBeNull());const body=await send(state);expect(body.match(/NEW BRAND/g)).toHaveLength(1);expect(body).not.toContain('REPLY BRAND');});
it('puts writable lines above the assigned HTML signature and preserves its layout when sending',async()=>{
 const state=await open([primary()],initial(),undefined,'html');const frame=await screen.findByTitle('Visual editor') as HTMLIFrameElement;
 const table=await waitFor(()=>{const signature=frame.contentDocument?.querySelector('#mw-native-editor table');expect(signature).toBeTruthy();return signature!;});
 let signature:Element=table;
 while(!signature.previousElementSibling && signature.parentElement && signature.parentElement.id!=='mw-native-editor')signature=signature.parentElement;
 expect(signature.previousElementSibling?.outerHTML,signature.parentElement?.innerHTML).toBe('<p><br></p>');
 expect(signature.previousElementSibling?.previousElementSibling?.outerHTML).toBe('<p><br></p>');
 const body=await send(state);expect(body).toContain('REPLY BRAND');expect(body).toContain('cellpadding="13"');expect(body).not.toContain('NEW BRAND');
});
it('refuses a late signature upload after the sending identity changes',async()=>{
 const logo='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
 vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL)=>String(input).endsWith('/jmap/session')?new Response(JSON.stringify(await makeClient().session()),{headers:{'content-type':'application/json'}}):new Response('{}',{status:404})));
 Object.assign(URL,{createObjectURL:vi.fn(()=>'blob:signature-preview'),revokeObjectURL:vi.fn()});
 let complete!:(response:Response)=>void;const original=globalThis.fetch;
 vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>String(input).endsWith('/u')?new Promise<Response>(resolve=>{complete=resolve;}):original(input,init)));
 const state=await open([primary({replySignatureHtml:`<p>REPLY BRAND<img src="data:image/png;base64,${logo}"></p>`}),primary({id:'other',name:'Other',email:'other@example.org',replySignatureHtml:null,replySignatureText:'OTHER REPLY',replySignatureFormat:'plain'})],initial(),undefined,'html');
 await waitFor(()=>expect(complete).toBeDefined());
 fireEvent.click(screen.getByRole('button',{name:'From'}));{const chip=screen.queryByTestId('compose-from-chip');if(chip)fireEvent.click(chip);}fireEvent.change(await screen.findByLabelText('From'),{target:{value:'other'}});
 complete(new Response(JSON.stringify({accountId:'acct1',blobId:'signature-upload',type:'image/png',size:68}),{headers:{'content-type':'application/json'}}));
 const frame=screen.getByTitle('Visual editor') as HTMLIFrameElement;
 await waitFor(()=>expect(frame.contentDocument?.getElementById('mw-native-editor')?.textContent).toContain('OTHER REPLY'));
 expect(frame.contentDocument?.getElementById('mw-native-editor')?.textContent).not.toContain('REPLY BRAND');expect(state.close).not.toHaveBeenCalled();expect(vi.mocked(state.client.jmap).mock.calls.some(call=>call[0].methodCalls.some(method=>method[0]==='EmailSubmission/set'))).toBe(false);
});
it.each(['ready','failed','changed'] as const)('waits for the original identity request before a fast reply Send: %s',async outcome=>{
 const client=makeClient({identities:[primary({email:' ME@EXAMPLE.ORG '})]}),app=createAppState(client),close=vi.fn();await app.login({username:'me@example.org',password:'p'});
 const original=client.jmap;let release!:(value:JmapResponse)=>void,reject!:(cause:Error)=>void,captured!:JmapRequest,calls=0;
 client.jmap=vi.fn(async(request:JmapRequest,options?:{signal?:AbortSignal})=>{
  if(request.methodCalls.some(call=>call[0]==='Identity/get')){captured=request;calls++;return new Promise<JmapResponse>((resolve,fail)=>{release=resolve;reject=fail;});}
  return original(request,options);
 });
 render(()=><AppContext.Provider value={app}><Compose onClose={close} initial={initial()}/></AppContext.Provider>);await chooseComposeFormat('plain');
 await waitFor(()=>expect(release).toBeDefined());const submit=screen.getByRole('button',{name:'Send'});fireEvent.click(submit);await waitFor(()=>expect(submit).toBeDisabled());
 expect(calls).toBe(1);expect(vi.mocked(client.jmap).mock.calls.some(call=>call[0].methodCalls.some(method=>method[0]==='EmailSubmission/set'))).toBe(false);
 if(outcome==='changed'){fireEvent.click(screen.getByRole('button',{name:'From'}));{const chip=screen.queryByTestId('compose-from-chip');if(chip)fireEvent.click(chip);}fireEvent.change(await screen.findByLabelText('From'),{target:{value:'__custom_from__'}});}
 if(outcome==='failed')reject(new Error('Offline'));else release(await original(captured));
 if(outcome==='ready'){
  await waitFor(()=>expect(close).toHaveBeenCalledOnce());const request=vi.mocked(client.jmap).mock.calls.map(call=>call[0]).find(item=>item.methodCalls.some(call=>call[0]==='EmailSubmission/set'))!;const draft=(request.methodCalls.find(call=>call[0]==='Email/set')![1]['create'] as Record<string,{bodyValues:{body:{value:string}}}>)['draft']!;expect(draft.bodyValues.body.value).toContain('REPLY BRAND');expect(draft.bodyValues.body.value).not.toContain('NEW BRAND');
 }else{
  await waitFor(()=>expect(screen.getByRole('button',{name:'Send'})).toBeEnabled());expect(close).not.toHaveBeenCalled();expect(screen.getByRole('alert')).toHaveTextContent(t(outcome==='failed'?'mail-compose-identities-failed':'mail-compose-send-failed'));expect(vi.mocked(client.jmap).mock.calls.some(call=>call[0].methodCalls.some(method=>method[0]==='EmailSubmission/set'))).toBe(false);
 }
});

it.each(['above-quote','end'] as const)('sends the automatic signature at the configured %s position',async position=>{
 await allowSendChecks({'mail.signaturePosition':{value:position,source:'user',locked:false}});
 const state=await open([primary()],{...initial(),bodyText:'Original message\nQuoted content',bodyHtml:'<p>Original message</p><blockquote>Quoted content</blockquote>'});
 const field=screen.getByLabelText(t('mail-compose-body')) as HTMLTextAreaElement;
 await waitFor(()=>expect(field.value).toContain('REPLY BRAND'));
 fireEvent.input(field,{target:{value:`My answer\n\n${field.value}`}});
 const result=await send(state);expect(result.indexOf('REPLY BRAND')).toBeGreaterThan(result.indexOf('My answer'));
 if(position==='above-quote')expect(result.indexOf('REPLY BRAND')).toBeLessThan(result.indexOf('Original message'));
 else expect(result.indexOf('REPLY BRAND')).toBeGreaterThan(result.indexOf('Quoted content'));
});
