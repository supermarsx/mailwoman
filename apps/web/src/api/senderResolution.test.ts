import {beforeEach,describe,expect,it,vi} from 'vitest';
import {activateAccountPreferences,preferenceAccount,suspendAccountPreferences} from './accountPreferenceLifecycle.ts';
import {resolveSender} from './senderResolution.ts';
const request=vi.hoisted(()=>vi.fn());
vi.mock('./http.ts',()=>({apiFetch:request}));
const loadCatalog=vi.hoisted(()=>vi.fn(async(_catalog:string)=>{}));
vi.mock('../i18n/index.ts',()=>({loadCatalog,t:(key:string)=>key,isolate:(value:string)=>value}));
describe('one-message sender resolution',()=>{
 beforeEach(()=>{request.mockReset();loadCatalog.mockClear();suspendAccountPreferences();activateAccountPreferences('a','0123456789abcdef');});
 it('carries the account authority when resolving a sender without a saved identity',async()=>{
  request.mockResolvedValue(new Response(JSON.stringify({email:'alias@example.org',identityId:null})));
  expect(await resolveSender('alias@example.org',preferenceAccount())).toEqual({email:'alias@example.org',identityId:null});
  expect(loadCatalog).not.toHaveBeenCalled();
  expect(request).toHaveBeenCalledWith('/api/account/sender/resolve',expect.objectContaining({method:'POST',body:'{"email":"alias@example.org"}',headers:expect.objectContaining({'x-mailwoman-storage-authority':'0123456789abcdef'})}));
 });
 it('uses an exact upstream identity for proxies',async()=>{
  request.mockResolvedValue(new Response(JSON.stringify({email:'alias@example.org',identityId:'upstream-1'})));
  expect((await resolveSender('alias@example.org',preferenceAccount())).identityId).toBe('upstream-1');
 });
 it('keeps verified and deferred upstream answers distinct',async()=>{
  const email='alias@example.org';
  for(const authority of ['verified','upstream'] as const){
   request.mockResolvedValueOnce(Response.json({email,identityId:null,authority}));
   expect(await resolveSender(email,preferenceAccount())).toEqual({email,identityId:null,authority});
  }
 });
 it('preserves international and quoted local parts while resolving authorization',async()=>{
  for(const email of ['δοκιμή@παράδειγμα.δοκιμή','"a,>b@c"@例子.测试']){request.mockResolvedValue(new Response(JSON.stringify({email,identityId:null})));expect((await resolveSender(email,preferenceAccount())).email).toBe(email);expect(JSON.parse(request.mock.calls.at(-1)![1].body)).toEqual({email});}
 });
 it('refuses address lists and header injection before requests',async()=>{
  for(const email of ['a@example.org,b@example.org','a@example.org\r\nBcc: b@example.org','Name <a@example.org>',''])await expect(resolveSender(email,preferenceAccount())).rejects.toThrow('mail-compose-from-invalid');
  expect(request).not.toHaveBeenCalled();
 });
 it('does not retry an authorization refusal',async()=>{
  request.mockResolvedValue(Response.json({code:'forbiddenFrom'},{status:403}));
  await expect(resolveSender('alias@example.org',preferenceAccount())).rejects.toThrow('mail-compose-from-refused');
  expect(request).toHaveBeenCalledTimes(1);
 });
 it('loads sender errors for background replay and falls back when catalogs are offline',async()=>{
  loadCatalog.mockRejectedValueOnce(new Error('offline'));
  await expect(resolveSender('invalid',preferenceAccount())).rejects.toThrow('common-error-network');
  expect(loadCatalog).toHaveBeenCalledExactlyOnceWith('mail');
  expect(request).not.toHaveBeenCalled();
 });
 it('distinguishes a rejected request from an unauthorized sending address',async()=>{
  request.mockResolvedValue(Response.json({error:'missing or invalid CSRF token'},{status:403}));
  await expect(resolveSender('alias@example.org',preferenceAccount())).rejects.toThrow('mail-compose-from-unavailable');
 });
 it('rejects a response arriving after an account switch',async()=>{
  request.mockImplementation(async()=>{suspendAccountPreferences();activateAccountPreferences('b','fedcba9876543210');return new Response(JSON.stringify({email:'alias@example.org',identityId:null}));});
  await expect(resolveSender('alias@example.org',preferenceAccount())).rejects.toThrow('mail-compose-account-changed');
 });
 it('refuses a substituted address or malformed identity',async()=>{
  const email='alias@example.org';
  for(const result of [{email:'other@example.org',identityId:null},{email:'ALIAS@example.org',identityId:null},{email,identityId:''},
   {email,identityId:null,authority:'unexpected'},{email,identityId:'provider-1',authority:'upstream'}]){
   request.mockResolvedValue(Response.json(result));
   await expect(resolveSender(email,preferenceAccount())).rejects.toThrow('mail-compose-from-unavailable');
  }
 });
});
