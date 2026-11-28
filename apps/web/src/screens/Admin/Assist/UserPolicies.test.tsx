import {describe,it,expect,vi,afterEach} from 'vitest';
import {cleanup,screen,waitFor,fireEvent} from '@solidjs/testing-library';
import {renderInShell} from '../shell/testkit.tsx';
import {UserPolicies,type UserPoliciesApi} from './UserPolicies.tsx';
import type {AdminSetting,ScopedValue} from '../../../api/admin/settings.ts';
import {t} from '../../../i18n';
afterEach(cleanup);
const setting={key:'assist.profile',globalLocked:false,globalValue:'p1',default:'',effective:{value:'p1',source:'global'}} as AdminSetting;
const profile={id:'p1',name:'Primary'} as import('./profilesService.ts').Profile;
const own={scope:'admin_user',scopeId:'alice',value:'p1',etag:'revision1',locked:false} as ScopedValue;
function api(over:Partial<UserPoliciesApi>={}):UserPoliciesApi{return{users:vi.fn(async()=>[{accountId:'alice',username:'Alice',domain:'example.org'}]),setting:vi.fn(async()=>setting),rows:vi.fn(async(_key:string,scope:'domain'|'admin_user'):Promise<ScopedValue[]>=>scope==='admin_user'?[own]:[]),save:vi.fn(async()=>({...own,etag:'revision2'})),remove:vi.fn(async()=>{}),...over};}
describe('user AI policies',()=>{
 it('associates a picked user with a named profile using the current row ETag',async()=>{const client=api();renderInShell(()=><UserPolicies kind="profiles" profiles={[profile]} api={client}/>);const input=screen.getByLabelText(t('assist-policy-user'));await waitFor(()=>expect(screen.getByRole('button',{name:t('assist-usage-refresh')}).hasAttribute('disabled')).toBe(false));fireEvent.input(input,{target:{value:'alice'}});fireEvent.click(screen.getByRole('button',{name:t('assist-user-policy-save')}));await waitFor(()=>expect(client.save).toHaveBeenCalledWith('assist.profile','alice','p1','revision1'));});
 it('honors domain locks before user writes',async()=>{const client=api({rows:vi.fn(async(_key:string,scope:'domain'|'admin_user'):Promise<ScopedValue[]>=>scope==='domain'?[{...own,scope:'domain',scopeId:'example.org',locked:true}]:[])});renderInShell(()=><UserPolicies kind="profiles" profiles={[profile]} api={client}/>);await waitFor(()=>expect(screen.getByRole('button',{name:t('assist-usage-refresh')}).hasAttribute('disabled')).toBe(false));fireEvent.input(screen.getByLabelText(t('assist-policy-user')),{target:{value:'alice'}});expect(screen.getByRole('button',{name:t('assist-user-policy-save')}).hasAttribute('disabled')).toBe(true);expect(client.save).not.toHaveBeenCalled();});
 it('saves individual limits separately with create concurrency semantics',async()=>{const client=api({rows:vi.fn(async()=>[])});renderInShell(()=><UserPolicies kind="limits" profiles={[profile]} api={client}/>);await waitFor(()=>expect(screen.getByRole('button',{name:t('assist-usage-refresh')}).hasAttribute('disabled')).toBe(false));fireEvent.input(screen.getByLabelText(t('assist-policy-user')),{target:{value:'alice'}});fireEvent.click(screen.getByRole('button',{name:t('assist-user-policy-save')}));await waitFor(()=>expect(client.save).toHaveBeenCalledWith('assistant.limits','alice',expect.objectContaining({requestsPer5h:0,tokensPerWeek:0,maxOutputTokens:16000}),null));});
});
