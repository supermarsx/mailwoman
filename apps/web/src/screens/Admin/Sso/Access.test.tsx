import {afterEach,beforeAll,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,screen,waitFor,within} from '@solidjs/testing-library';
import {loadCatalog} from '../../../i18n';
import {renderInShell,holding} from '../shell/testkit.tsx';
import {AdminLoginPolicy} from './AdminLoginPolicy.tsx';
import {ScimTokens} from './ScimTokens.tsx';
import type {SsoBackendRow} from '../../../modules/sso';

const service=vi.hoisted(()=>({request:vi.fn()}));
vi.mock('../shell/adminApi.ts',()=>({adminRequest:service.request}));
beforeAll(async()=>{await loadCatalog('admin');await loadCatalog('admin-shell');});
afterEach(()=>{cleanup();service.request.mockReset();});

const row:SsoBackendRow={id:'corp',scope:'deployment',displayName:'Authentik',enabled:true,config:{
 kind:'oidc',issuerUrl:'https://auth.test/application/o/mail/',clientId:'client',scopes:['openid','profile','email'],
 firstLoginPolicy:'allowlist',redirectUrl:'https://mail.test/api/sso/corp/callback',requireVerifiedEmail:true,
},claimMap:{email:'email',username:'username',display:'name',groups:'groups'}};

it('links stable subjects and exact groups without offering the super administrator role',async()=>{
 const path='/sso/corp/admin-login';
 service.request.mockImplementation(async(url:string,opts?:{body?:unknown})=>({data:url==='/roles'
  ?{roles:[{id:'support',name:'Support'},{id:'super_admin',name:'Super admin'}]}
  :opts?.body??{revision:'rev-1',enabled:false,links:[],mappings:[]}}));
 renderInShell(()=><AdminLoginPolicy row={row}/>,{loadMe:async()=>({kind:'listed',me:{
  envLogin:false,username:'root',displayName:null,roles:['Super admin'],domainScope:null,totpEnrolled:true,
  capabilities:['sso.read','sso.write','admins.manage'],unscopedCapabilities:['sso.read','sso.write','admins.manage'],
 }})});
 await new Promise(resolve=>setTimeout(resolve,0));
 expect(service.request).not.toHaveBeenCalled();
 fireEvent.click(await screen.findByRole('button',{name:'Administrator sign-in'}));
 fireEvent.click(await screen.findByRole('checkbox',{name:'Allow administrator sign-in'}));
 const save=screen.getByRole('button',{name:'Save administrator access'});
 expect(save).toBeDisabled();
 fireEvent.click(screen.getByRole('button',{name:'Link administrator'}));
 fireEvent.input(screen.getByLabelText('OIDC sub'),{target:{value:'sub-1'}});
 fireEvent.input(screen.getByLabelText('Admin username'),{target:{value:'alex'}});
 fireEvent.click(screen.getByRole('button',{name:'Map group'}));
 fireEvent.input(screen.getByLabelText('Exact group name'),{target:{value:'Support EU'}});
 expect(screen.queryByRole('option',{name:'Super admin'})).toBeNull();
 fireEvent.change(screen.getByRole('combobox',{name:'Role'}),{target:{value:'support'}});
 fireEvent.click(save);
 await screen.findByText('Saved.');
 expect(service.request).toHaveBeenCalledWith(path,{method:'PUT',body:{revision:'rev-1',enabled:true,links:[{subject:'sub-1',username:'alex'}],mappings:[{group:'Support EU',roleId:'support'}]}});
});
it('hides administrator sign-in for restricted admins and domain-scoped providers',async()=>{
 renderInShell(()=><AdminLoginPolicy row={{...row,scope:'domain:test'}}/>);
 expect(screen.queryByText('Administrator sign-in')).toBeNull();
 cleanup();
 renderInShell(()=><AdminLoginPolicy row={row}/>,{loadMe:async()=>({kind:'listed',me:{
  envLogin:true,username:'operator',displayName:null,roles:['operator'],domainScope:null,totpEnrolled:true,
  capabilities:['sso.read','sso.write','admins.manage'],
 }})});
 await waitFor(()=>expect(screen.queryByText('Administrator sign-in')).toBeNull());
 expect(service.request).not.toHaveBeenCalled();
});
it('issues a domain token once, clears the secret and confirms revocation',async()=>{
 const record={id:'token:1',domain:'example.org',label:'Directory',createdAt:1800000000,lastUsedAt:null,revokedAt:null};
 let tokens:unknown[]=[];
 service.request.mockImplementation(async(_url:string,opts?:{method:string})=>{
  if(opts?.method==='POST'){tokens=[record];return {data:{token:'once-only',record}};}
  if(opts?.method==='DELETE'){tokens=[];return {data:null};}
  return {data:{tokens}};
 });
 renderInShell(()=><ScimTokens domains={['example.org']}/>);
 expect(service.request).not.toHaveBeenCalled();
 fireEvent.click(await screen.findByRole('button',{name:'SCIM provisioning'}));
 await screen.findByText('No SCIM tokens.');
 expect(screen.getByLabelText('SCIM base URL')).toHaveValue(location.origin+'/scim/v2');
 fireEvent.input(screen.getByLabelText('Display name'),{target:{value:'Directory'}});
 fireEvent.input(screen.getByLabelText('Domain'),{target:{value:'EXAMPLE.ORG'}});
 fireEvent.click(screen.getByRole('button',{name:'Create token'}));
 await screen.findByDisplayValue('once-only');
 expect(service.request).toHaveBeenCalledWith('/scim/tokens',{method:'POST',body:{domain:'example.org',label:'Directory'}});
 fireEvent.click(screen.getByRole('button',{name:'Close'}));
 expect(screen.queryByDisplayValue('once-only')).toBeNull();
 fireEvent.click(await screen.findByRole('button',{name:'Revoke'}));
 const dialog=await screen.findByRole('alertdialog');
 expect(service.request).not.toHaveBeenCalledWith('/scim/tokens/token%3A1',expect.anything());
 fireEvent.click(within(dialog).getByRole('button',{name:'Revoke'}));
 await screen.findByText('No SCIM tokens.');
 expect(service.request).toHaveBeenCalledWith('/scim/tokens/token%3A1',{method:'DELETE'});
});
it('does not issue tokens when mailbox write grants are missing',async()=>{
 service.request.mockResolvedValue({data:{tokens:[]}});
 renderInShell(()=><ScimTokens domains={[]}/>,{loadMe:holding(['sso.read','sso.write'])});
 fireEvent.click(await screen.findByRole('button',{name:'SCIM provisioning'}));
 await screen.findByText('No SCIM tokens.');
 expect(screen.queryByRole('button',{name:'Create token'})).toBeNull();
});
