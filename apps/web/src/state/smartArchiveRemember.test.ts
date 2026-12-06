import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {activateAccountPreferences,preferenceAccount,suspendAccountPreferences} from '../api/accountPreferenceLifecycle.ts';
import {createSmartArchiveRuleSaver} from './smartArchiveRemember.ts';
import type {SmartArchiveRule} from './smartArchiveRules.ts';
import type {apiFetch,MailboxTarget} from '../api/http.ts';
const refresh=vi.hoisted(()=>vi.fn(async()=>undefined));
vi.mock('../api/settings.ts', async (importOriginal) => ({ ...(await importOriginal<typeof import('../api/settings.ts')>()),loadSettings:refresh}));
const authority='source-authority-123456';
const rule:SmartArchiveRule={id:'new',enabled:true,accountId:'acct',storageAuthority:authority,sender:'alice@example.test',action:'archive',folderId:'work'};
const response=(value:unknown)=>new Response(JSON.stringify(value),{headers:{'content-type':'application/json'}});
beforeEach(()=>{activateAccountPreferences('acct',authority);refresh.mockClear();});
afterEach(()=>suspendAccountPreferences());
it('prepends remembered rules and preserves other storage authorities',async()=>{
 const old={...rule,id:'old',sender:'other@example.test',storageAuthority:'another-authority'},fetcher=vi.fn<typeof apiFetch>().mockResolvedValueOnce(response({settings:{'mail.smartArchive.rules':{value:[old]}}})).mockResolvedValueOnce(response({}));
 await createSmartArchiveRuleSaver(preferenceAccount()!,'acct',authority,undefined,fetcher)(rule);
 expect(JSON.parse(fetcher.mock.calls[1]![1]!.body as string).value).toEqual([rule,old]);expect(refresh).toHaveBeenCalledOnce();
});
it('captures a foreign mailbox target and does not refresh the active account settings',async()=>{
 const owner=preferenceAccount()!,target={owner,accountId:'foreign',storageAuthority:'foreign-authority-12345',linkId:'link'} as MailboxTarget,foreign={...rule,accountId:target.accountId,storageAuthority:target.storageAuthority};
 const fetcher=vi.fn<typeof apiFetch>().mockResolvedValueOnce(response({settings:{'mail.smartArchive.rules':{value:[]}}})).mockResolvedValueOnce(response({}));
 await createSmartArchiveRuleSaver(owner,target.accountId,target.storageAuthority,target,fetcher)(foreign);
 expect(fetcher.mock.calls.every(([,init])=>init?.mailboxTarget?.storageAuthority===target.storageAuthority)).toBe(true);expect(refresh).not.toHaveBeenCalled();
});
it('refuses locked settings and never writes',async()=>{
 const fetcher=vi.fn<typeof apiFetch>().mockResolvedValue(response({settings:{'mail.smartArchive.rules':{value:[],locked:true}}}));
 await expect(createSmartArchiveRuleSaver(preferenceAccount()!,'acct',authority,undefined,fetcher)(rule)).rejects.toThrow();expect(fetcher).toHaveBeenCalledOnce();
});
it('does not write after the authenticated account changes during the read',async()=>{
 const fetcher=vi.fn<typeof apiFetch>().mockImplementation(async()=>{suspendAccountPreferences();return response({settings:{'mail.smartArchive.rules':{value:[]}}});});
 await expect(createSmartArchiveRuleSaver(preferenceAccount()!,'acct',authority,undefined,fetcher)(rule)).rejects.toThrow();expect(fetcher).toHaveBeenCalledOnce();
});
it('updates identical criteria in place at the head without losing the rule ID',async()=>{
 const existing={...rule,id:'stable',action:'skip' as const};delete (existing as Partial<SmartArchiveRule>).folderId;
 const fetcher=vi.fn<typeof apiFetch>().mockResolvedValueOnce(response({settings:{'mail.smartArchive.rules':{value:[existing]}}})).mockResolvedValueOnce(response({}));
 await createSmartArchiveRuleSaver(preferenceAccount()!,'acct',authority,undefined,fetcher)(rule);expect(JSON.parse(fetcher.mock.calls[1]![1]!.body as string).value).toEqual([{...rule,id:'stable'}]);
});
