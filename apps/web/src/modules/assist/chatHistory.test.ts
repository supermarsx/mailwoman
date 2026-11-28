import {afterEach,expect,it,vi} from 'vitest';
import {activateAccountPreferences,preferenceAccount,suspendAccountPreferences} from '../../api/accountPreferenceLifecycle.ts';
import type {OfflineVault} from '../../offline/vault.ts';
import {chatHistory,type SavedChat} from './chatHistory.ts';
afterEach(()=>suspendAccountPreferences());
const record=(id='thread',updatedAt=Date.now()):SavedChat=>({id,title:'Private subject',updatedAt,snapshot:{messages:[{id:'u',role:'user',text:'Private conversation'}],history:[]}});
function vault(){const put=vi.fn(async(..._args:unknown[])=>true),remove=vi.fn(async()=>{}),clear=vi.fn(async()=>{}),list=vi.fn(async()=>[] as {key:string;value:unknown}[]);return {put,remove,clear,list,value:{put,remove,clear,list} as unknown as OfflineVault};}
it('uses the encrypted vault with mailbox authority isolation and bounded retention',async()=>{
 activateAccountPreferences('same','authority-first_abcdefghijklmnop');const owner=preferenceAccount()!,store=vault();
 expect(await chatHistory(owner,async()=>store.value).save(record(),30)).toBe(true);
 expect(store.put).toHaveBeenCalledWith(JSON.stringify(['assistant-history',owner.storageAuthority,'same']),'thread',expect.objectContaining({title:'Private subject'}),expect.objectContaining({retentionDays:30,maxEntries:100,maxBytes:4194304}));
 activateAccountPreferences('same','authority-second_abcdefghijklmnop');await chatHistory(preferenceAccount()!,async()=>store.value).save(record(),7);
 expect(store.put.mock.calls[0]![0]).not.toBe(store.put.mock.calls[1]![0]);
});
it('refuses a late save after account replacement or after history is disabled',async()=>{
 activateAccountPreferences('first');const owner=preferenceAccount()!,store=vault();let resolve:((value:OfflineVault)=>void)|undefined;
 const saving=chatHistory(owner,()=>new Promise<OfflineVault>(done=>{resolve=done;})).save(record(),30);
 activateAccountPreferences('second');resolve?.(store.value);expect(await saving).toBe(false);expect(store.put).not.toHaveBeenCalled();
 expect(await chatHistory(preferenceAccount()!,async()=>store.value,()=>false).save(record(),30)).toBe(false);expect(store.put).not.toHaveBeenCalled();
});
it('prunes expired or malformed history before returning the newest conversations',async()=>{
 activateAccountPreferences('first');const store=vault();store.list.mockResolvedValue([{key:'old',value:record('old',Date.now()-40*86400000)},{key:'new',value:record('new')},{key:'bad',value:{secret:'not a conversation'}}]);
 expect((await chatHistory(preferenceAccount()!,async()=>store.value).list(30)).map(row=>row.id)).toEqual(['new']);
 expect(store.remove).toHaveBeenCalledTimes(2);
});
it('never falls back to plaintext when encrypted storage cannot open',async()=>{
 activateAccountPreferences('first');await expect(chatHistory(preferenceAccount()!,async()=>{throw new Error('vault unavailable');}).save(record(),30)).rejects.toThrow('vault unavailable');
});

it('removes a write that completes after private history was disabled',async()=>{
 activateAccountPreferences('first');const store=vault();let allowed=true;
 store.put.mockImplementation(async()=>{allowed=false;return true;});
 expect(await chatHistory(preferenceAccount()!,async()=>store.value,()=>allowed).save(record(),30)).toBe(false);
 expect(store.remove).toHaveBeenCalledWith(JSON.stringify(['assistant-history','','first']),'thread');
});
