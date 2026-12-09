// t143: after a long idle (a night, a sleeping laptop, a background tab) the
// first request after wake can fail while the network comes back. That marks
// the app offline (runtime.ts), and from then on every API request first
// re-reads /api/me. These tests pin what must hold afterwards: the app finds
// its own way back online, each request re-checks the identity it acts as
// (not whichever mailbox is open), and a linked mailbox whose access lapsed
// never blocks the sign-in mailbox or the other linked mailboxes.
import {webcrypto} from 'node:crypto';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {ApiError,NetworkError,type Client,type Me,type NetworkListener} from '../api/client.ts';
import {CAP_MAIL,type JmapRequest,type JmapResponse,type JmapSession} from '../api/jmap-types.ts';
import {installLinkedMailbox} from '../api/linkedMailboxSession.ts';
import {accountHealth,clearAccountHealth} from '../realtime/accountHealth.ts';
import {withOfflineClient} from './client.ts';
import {configureOfflinePolicy,DEFAULT_OFFLINE_POLICY,isOffline,reportOffline,verifyOfflineAuthority} from './runtime.ts';
import {EncryptedCache,memoryBackend} from './opfs.ts';
import {createOfflineVault,type VaultEntry} from './vault.ts';
import {generateProfileKey} from './crypto.ts';

const primary={username:'me@example.test',accountId:'a',storageAuthority:'verified_owner_primary_123456'} as Me;
const child={username:'child@example.test',accountId:'b',storageAuthority:'verified_owner_child_1234567'} as Me;
const link={linkId:'link-1',accountId:child.accountId,storageAuthority:child.storageAuthority!};
const session=(id:string)=>({accounts:{[id]:{name:id}},primaryAccounts:{[CAP_MAIL]:id},state:'s',downloadUrl:'/download',capabilities:{}} as unknown as JmapSession);
const read={using:[CAP_MAIL],methodCalls:[['Mailbox/get',{accountId:'b'},'c0']]} as JmapRequest;
const answer={sessionState:'s',methodResponses:[['Mailbox/get',{accountId:'b',state:'1',list:[]},'c0']]} as JmapResponse;

async function storage(){
 const rows=new Map<string,VaultEntry>();
 return createOfflineVault(new EncryptedCache(memoryBackend(),await generateProfileKey()),{
  async all(namespace){return [...rows.values()].filter(row=>row.namespace===namespace);},
  async group(group){return [...rows.values()].filter(row=>row.group===group);},
  async put(row){rows.set(row.id,row);},async remove(id){rows.delete(id);},
 });
}
/** The base client as the server answers it: no context = the open mailbox,
 *  {linkId:null} = the sign-in mailbox, {linkId} = that linked mailbox. */
function server(){
 const listeners=new Set<NetworkListener>();
 const lapsed=new Set<string>();
 let open:string|null=null;
 const who=(context?:{linkId:string|null})=>{
  const target=context===undefined?open:context.linkId;
  if(target!==null&&lapsed.has(target))throw new ApiError(409,'Linked mailbox needs renewing',{code:'linkedAccountReauthenticationRequired'});
  return target===null?primary:child;
 };
 const api={
  me:vi.fn(async(context?:{linkId:string|null})=>who(context)),
  session:vi.fn(async(context?:{linkId:string|null})=>session(who(context).accountId)),
  jmap:vi.fn(async()=>{who();return answer;}),
  onNetwork:(listener:NetworkListener)=>{listeners.add(listener);return()=>listeners.delete(listener);},
  login:vi.fn(async()=>primary),logout:vi.fn(async()=>undefined),
 } as unknown as Client;
 return {api,open(value:string|null){open=value;},lapse(id:string){lapsed.add(id);},network(up:boolean){for(const listener of listeners)listener(up);}};
}
let base=0;
async function signedIn(){
 const rig=server(),vault=await storage(),name=`/idle-${++base}`;
 const client=withOfflineClient(rig.api,()=>name,async()=>vault);
 await client.me();
 installLinkedMailbox(link);rig.open(link.linkId);
 await client.me({linkId:link.linkId});
 vi.mocked(rig.api.me).mockClear();
 return {rig,client};
}

beforeEach(()=>{vi.stubGlobal('crypto',webcrypto);configureOfflinePolicy({...DEFAULT_OFFLINE_POLICY});reportOffline(false);clearAccountHealth();});
afterEach(()=>{installLinkedMailbox(null);reportOffline(false);clearAccountHealth();vi.useRealTimers();vi.unstubAllGlobals();});

describe('after a request failed during wake',()=>{
 it('switching back to the sign-in mailbox from a linked one reads the sign-in identity',async()=>{
  const {rig,client}=await signedIn();
  rig.network(false);expect(isOffline()).toBe(true);
  // switchLinkedMailbox(null) reads me({linkId:null}) and session({linkId:null}).
  await expect(client.me({linkId:null})).resolves.toEqual(primary);
  expect(vi.mocked(rig.api.me).mock.calls.every(([context])=>context!==undefined)).toBe(true);
  await expect(client.session({linkId:null})).resolves.toMatchObject({primaryAccounts:{[CAP_MAIL]:'a'}});
  expect(isOffline()).toBe(false);
 });

 it.each([
  ['successful response',undefined],
  ['temporary failure',new ApiError(503,'Unavailable')],
  ['expired session',new ApiError(401,'Expired')],
 ] as const)('drops a linked mailbox’s late %s after returning to the sign-in mailbox',async(_name,error)=>{
  const {rig,client}=await signedIn();
  let settle!:()=>void;
  vi.mocked(rig.api.jmap).mockImplementationOnce(()=>new Promise((resolve,reject)=>{
   settle=()=>error?reject(error):resolve(answer);
  }));
  const pending=expect(client.jmap(read)).rejects.toMatchObject({name:'AbortError'});
  await vi.waitFor(()=>expect(rig.api.jmap).toHaveBeenCalledOnce());

  installLinkedMailbox(null);rig.open(null);
  const mainRead:JmapRequest={using:[CAP_MAIL],methodCalls:[['Mailbox/get',{accountId:primary.accountId},'c0']]};
  const mainAnswer:JmapResponse={sessionState:'s',methodResponses:[['Mailbox/get',{accountId:primary.accountId,state:'1',list:[]},'c0']]};
  vi.mocked(rig.api.jmap).mockResolvedValueOnce(mainAnswer);
  await expect(client.jmap(mainRead)).resolves.toEqual(mainAnswer);
  expect(accountHealth()).toEqual([expect.objectContaining({accountId:primary.accountId,label:primary.username,linkId:null,state:'online'})]);
  const before=accountHealth();
  settle();await pending;
  expect(accountHealth()).toBe(before);

  vi.mocked(rig.api.jmap).mockRejectedValueOnce(new ApiError(503,'Unavailable'));
  await expect(client.jmap(mainRead)).rejects.toMatchObject({status:503});
  expect(accountHealth()).toEqual([expect.objectContaining({accountId:primary.accountId,label:primary.username,linkId:null,state:'degraded'})]);
 });

 it('a sign-in-mailbox request re-checks the sign-in identity, not the open linked mailbox',async()=>{
  const {rig}=await signedIn();
  rig.lapse(link.linkId);
  rig.network(false);
  // /api/accounts (the switcher's list) and /api/accounts/{id}/switch are sign-in-scope requests.
  await expect(verifyOfflineAuthority(null)).resolves.toBeUndefined();
  expect(rig.api.me).toHaveBeenCalledWith({linkId:null});
  expect(isOffline()).toBe(false);
 });

 it('a request for one linked mailbox re-checks that mailbox',async()=>{
  const {rig}=await signedIn();
  installLinkedMailbox(null);rig.open(null);
  rig.network(false);
  await expect(verifyOfflineAuthority('link-2')).resolves.toBeUndefined();
  expect(rig.api.me).toHaveBeenCalledWith({linkId:'link-2'});
 });

 it('a linked mailbox whose access lapsed is reported as needing sign-in, not as offline',async()=>{
  const {rig,client}=await signedIn();
  rig.lapse(link.linkId);
  await expect(client.jmap(read)).rejects.toMatchObject({status:409});
  expect(accountHealth().find(row=>row.linkId===link.linkId)?.state).toBe('auth-expired');
 });
});

describe('coming back online without a user action',()=>{
 it('re-checks on a timer and clears the offline mark once the server answers',async()=>{
  vi.useFakeTimers();
  const {rig}=await signedIn();
  vi.mocked(rig.api.me).mockRejectedValueOnce(new NetworkError('still waking'));
  rig.network(false);
  expect(isOffline()).toBe(true);
  await vi.advanceTimersByTimeAsync(5_000);
  expect(rig.api.me).toHaveBeenCalledTimes(1);
  expect(isOffline()).toBe(true);
  await vi.advanceTimersByTimeAsync(30_000);
  expect(isOffline()).toBe(false);
  const calls=vi.mocked(rig.api.me).mock.calls.length;
  await vi.advanceTimersByTimeAsync(10*60_000);
  expect(vi.mocked(rig.api.me).mock.calls.length).toBe(calls);
 });

 it('re-checks at once when the tab becomes visible or the browser reports online',async()=>{
  vi.useFakeTimers();
  const {rig}=await signedIn();
  rig.network(false);
  window.dispatchEvent(new Event('online'));
  await vi.advanceTimersByTimeAsync(0);
  expect(isOffline()).toBe(false);
  rig.network(false);
  document.dispatchEvent(new Event('visibilitychange'));
  await vi.advanceTimersByTimeAsync(0);
  expect(isOffline()).toBe(false);
 });

 it('sends nothing while the browser itself reports no network',async()=>{
  vi.useFakeTimers();
  const {rig}=await signedIn();
  vi.stubGlobal('navigator',{...navigator,onLine:false});
  rig.network(false);
  await vi.advanceTimersByTimeAsync(5*60_000);
  expect(rig.api.me).not.toHaveBeenCalled();
  expect(isOffline()).toBe(true);
 });

 it('an ended session ends the offline mark and stops re-checking',async()=>{
  vi.useFakeTimers();
  const {rig}=await signedIn();
  vi.mocked(rig.api.me).mockRejectedValue(new ApiError(401,'not authenticated'));
  rig.network(false);
  await vi.advanceTimersByTimeAsync(5_000);
  // The refusal's clean-up (the encrypted bootstrap row) runs before the mark clears.
  await vi.waitFor(()=>expect(isOffline()).toBe(false));
  const calls=vi.mocked(rig.api.me).mock.calls.length;
  await vi.advanceTimersByTimeAsync(10*60_000);
  expect(vi.mocked(rig.api.me).mock.calls.length).toBe(calls);
 });
});
