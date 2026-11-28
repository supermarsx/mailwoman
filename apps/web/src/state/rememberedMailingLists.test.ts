import {afterEach,expect,it,vi} from 'vitest';
import {activateAccountPreferences,suspendAccountPreferences} from '../api/accountPreferenceLifecycle.ts';
import type {OfflineVault} from '../offline/vault.ts';
import {createRememberedMailingLists,normalizeRememberedList} from './rememberedMailingLists.ts';
const disposals:(()=>void)[]=[];
afterEach(()=>{disposals.splice(0).forEach(dispose=>dispose());suspendAccountPreferences();});
const headers='From: private person\r\nSubject: private subject\r\nList-Id: News <news.example.test>\r\nList-Unsubscribe: <https://example.test/leave?token=private>\r\nList-Unsubscribe-Post: List-Unsubscribe=One-Click';
function fixture(){const values=new Map<string,unknown>(),put=vi.fn(async(namespace:string,key:string,value:unknown)=>{values.set(JSON.stringify([namespace,key]),value);return true;}),remove=vi.fn(async(namespace:string,key:string)=>{values.delete(JSON.stringify([namespace,key]));});const store={list:vi.fn(async(namespace:string)=>[...values].flatMap(([key,value])=>JSON.parse(key)[0]===namespace?[{key:JSON.parse(key)[1] as string,value}]:[])),put,remove}as unknown as OfflineVault;const lists=createRememberedMailingLists(async()=>store);disposals.push(lists.dispose);return{lists,values,put,remove};}
it('normalizes list commands without saving arbitrary headers and rejects unsafe links',()=>{
 const record=normalizeRememberedList(headers,'Reader@Example.test','2026-11-28T12:00:00Z')!;expect(record.name).toBe('News');expect(record.sender).toBe('reader@example.test');expect(record.headers).not.toMatch(/private person|private subject/);expect(record.headers).toContain('token=private');expect(record.headers).toContain('List-Unsubscribe-Post');expect(normalizeRememberedList('List-Unsubscribe: <javascript:alert(1)>','reader@example.test')).toBeNull();
});
it('persists only through encrypted vault with account authority and forgets without subscription actions',async()=>{
 activateAccountPreferences('acct','authority-first_abcdefghijklmnop');const{lists,put,remove}=fixture();const plain=vi.spyOn(Storage.prototype,'setItem');await lists.remember('acct',headers,'sender@example.test');expect(lists.rows()).toHaveLength(1);expect(put).toHaveBeenCalledWith(JSON.stringify(['remembered-mailing-lists','authority-first_abcdefghijklmnop','acct']),'news.example.test',expect.objectContaining({sender:'sender@example.test'}),expect.objectContaining({maxEntries:500,retentionDays:1095}));expect(plain).not.toHaveBeenCalled();await lists.forget('news.example.test');expect(lists.rows()).toEqual([]);expect(remove).toHaveBeenCalledOnce();plain.mockRestore();
});
it('isolates accounts and storage authorities, rejects late account reads and wrong-account encounters',async()=>{
 activateAccountPreferences('acct','authority-first_abcdefghijklmnop');const{lists,put}=fixture();await lists.remember('acct',headers,'sender@example.test');activateAccountPreferences('acct','authority-second_abcdefghijklmnop');expect(lists.rows()).toEqual([]);await lists.remember('foreign',headers,'sender@example.test');expect(put).toHaveBeenCalledOnce();await lists.remember('acct',headers,'sender@example.test');expect(put.mock.calls[0]![0]).not.toBe(put.mock.calls[1]![0]);activateAccountPreferences('other','authority-second_abcdefghijklmnop');expect(lists.rows()).toEqual([]);
});
it('bounds remembered entries and keeps latest command metadata when an older message opens',async()=>{
 activateAccountPreferences('acct');const{lists,put}=fixture();await lists.remember('acct',headers,'sender@example.test','2026-11-28T12:00:00Z');await lists.remember('acct',headers.replace('token=private','token=older'),'sender@example.test','2026-11-27T12:00:00Z');expect(lists.rows()[0]!.headers).toContain('token=private');for(let index=0;index<505;index++)await lists.remember('acct',`List-Id: <list${index}.example.test>`,'sender@example.test');expect(lists.rows()).toHaveLength(500);expect(put).not.toHaveBeenCalled();expect(lists.persistent()).toBe(false);
});
it('keeps session-only metadata when the private vault is unavailable',async()=>{
 activateAccountPreferences('acct','authority-first_abcdefghijklmnop');const lists=createRememberedMailingLists(async()=>{throw new Error('Unavailable');});disposals.push(lists.dispose);await lists.remember('acct',headers,'sender@example.test');expect(lists.rows()).toHaveLength(1);expect(lists.persistent()).toBe(false);await lists.forget('news.example.test');expect(lists.rows()).toHaveLength(0);
});
