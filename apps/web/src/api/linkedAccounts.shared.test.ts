// t52w: a boot-time read that was sent more than once now shares one request.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setSwrCachesEnabled } from './swrCache.ts';
import { clearPublicConfigCache } from './publicConfig.ts';
import { createLinkedAccountsApi } from './linkedAccounts.ts';
import { activateAccountPreferences, suspendAccountPreferences } from './accountPreferenceLifecycle.ts';
import { invalidateLinkedAccounts, setPrimaryMailboxAuthority } from './linkedMailboxSession.ts';
import {accountHealth,clearAccountHealth} from '../realtime/accountHealth.ts';
import {mailboxNickname} from './mailboxLayout.ts';

const AUTHORITY = 'msa1_primary_authority';
const list = { primary: { accountId: 'acct-a', address: 'a@example.test', storageAuthority: AUTHORITY }, accounts: [], policy: { enabled: true, maxAccounts: 4, supportedAuthentication: [] } };
const policy = { enabled: true, rules: [], quietHours: { enabled: false } };

let network: ReturnType<typeof vi.fn>;
beforeEach(() => {
  setSwrCachesEnabled(true);
  clearPublicConfigCache();
  network = vi.fn(async (url: string) => {
    const route = new URL(url, 'http://localhost').pathname;
    if (route === '/api/public-config') return Response.json({ brandName: 'Mail', theme: 'auto', accent: 'blue', loginNotice: null, usernameDomainHint: null });
    if (route === '/api/accounts') return Response.json(list);
    if (route === '/api/account/notifications') return Response.json(policy);
    return Response.json({});
  });
  vi.stubGlobal('fetch', network);
  activateAccountPreferences('acct-a', AUTHORITY);
  setPrimaryMailboxAuthority(AUTHORITY);
});
afterEach(() => {
  setSwrCachesEnabled(false);
  clearPublicConfigCache();
  setPrimaryMailboxAuthority(undefined);
  suspendAccountPreferences();
  vi.unstubAllGlobals();
});

describe('linked mailbox list', () => {
  it.each([[true,'revision'],[false,'revision'],[true,'authority'],[false,'authority']] as const)('discards a stale body before publishing with cache %s after a %s change',async(cached,change)=>{
    setSwrCachesEnabled(cached);clearAccountHealth();
    const original=Response.prototype.json;
    let reading!:()=>void,decoded!:()=>void,finish!:(value:object)=>void;
    const started=new Promise<void>(resolve=>{reading=resolve;}),done=new Promise<void>(resolve=>{decoded=resolve;});
    const body=new ReadableStream<Uint8Array>({start(controller){finish=value=>{controller.enqueue(new TextEncoder().encode(JSON.stringify(value)));controller.close();};}});
    const parse=vi.spyOn(Response.prototype,'json').mockImplementation(function(this:Response){
      if(this.headers.get('x-fixture')!=='delayed-inventory')return original.call(this);
      reading();return original.call(this).then(value=>{decoded();return value;});
    });
    network.mockResolvedValueOnce(new Response(body,{headers:{'content-type':'application/json','x-fixture':'delayed-inventory'}}));
    const api=createLinkedAccountsApi();
    try{
      const result=api.list().catch(error=>error);await started;
      if(change==='revision')invalidateLinkedAccounts();else activateAccountPreferences('other','msa1_other_authority');
      finish({...list,accounts:[{id:'old-link',accountId:'old-account',status:'ready',address:'old@example.test',displayName:'Old',storageAuthority:'msa1_obsolete_authority',revision:'1'}],
        layout:{revision:'1',order:['main','old-link'],nicknames:{'old-link':'Stale'}}});
      await done;expect(await result).toMatchObject({name:'AbortError'});
      await new Promise(resolve=>setTimeout(resolve,0));
      expect(accountHealth().some(row=>row.linkId==='old-link')).toBe(false);
      expect(mailboxNickname('old-link')).toBeUndefined();
    }finally{api.dispose();parse.mockRestore();clearAccountHealth();}
  });
  it('API objects of one account share one request, each with its own copy', async () => {
    const first = createLinkedAccountsApi(), second = createLinkedAccountsApi(), third = createLinkedAccountsApi();
    const [a, b] = await Promise.all([first.list(), second.list()]);
    const c = await third.list();
    expect(a).toEqual(list);
    expect(a).not.toBe(b);
    expect(c).toEqual(list);
    expect(network).toHaveBeenCalledTimes(1);
    for (const api of [first, second, third]) api.dispose();
  });

  it('one caller disposing does not cancel the read another is waiting for', async () => {
    const first = createLinkedAccountsApi(), second = createLinkedAccountsApi();
    const a = first.list(), b = second.list();
    first.dispose();
    await expect(a).rejects.toMatchObject({ name: 'AbortError' });
    expect(await b).toEqual(list);
    second.dispose();
  });

  it('reads again after invalidateLinkedAccounts, a write, or an account change', async () => {
    const api = createLinkedAccountsApi();
    await api.list();
    invalidateLinkedAccounts();
    await api.list();
    expect(network).toHaveBeenCalledTimes(2);
    network.mockResolvedValueOnce(Response.json({ primaryMailbox: null }));
    await api.setPrimary(null);
    await api.list();
    expect(network).toHaveBeenCalledTimes(4);
    api.dispose();
    activateAccountPreferences('acct-a', 'msa1_another_authority');
    setPrimaryMailboxAuthority('msa1_another_authority');
    const other = createLinkedAccountsApi();
    network.mockResolvedValueOnce(Response.json({ ...list, primary: { ...list.primary, storageAuthority: 'msa1_another_authority' } }));
    expect((await other.list()).primary.storageAuthority).toBe('msa1_another_authority');
    expect(network).toHaveBeenCalledTimes(5);
    other.dispose();
  });
});

