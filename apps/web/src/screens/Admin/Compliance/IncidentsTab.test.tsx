import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,screen,waitFor,within} from '@solidjs/testing-library';
import IncidentsTab from './IncidentsTab.tsx';
import {renderInShell,holding} from '../shell/testkit.tsx';
const service=vi.hoisted(()=>({request:vi.fn()}));
vi.mock('../shell/adminApi.ts',()=>({adminRequest:service.request}));
vi.mock('../../../api/admin/settings.ts',async original=>({...await original<typeof import('../../../api/admin/settings.ts')>(),listAdminSettings:vi.fn(async()=>({kind:'ok',data:[]}))}));
afterEach(()=>{cleanup();service.request.mockReset();});
const item={id:'incident-1',updatedAt:1800000000,version:'version-1',deadlines:{notification:1800259200},incident:{title:'Mail service disruption',category:'service-disruption',status:'recovering',significance:'significant',source:'health',component:'mail',detectedAt:1800000000,awareAt:1800000000,firstHealthyAt:1800000060,verifiedAt:null,owner:'Operations',impact:'Delayed mail',rootCause:'',measures:'',recoveryPlan:'',recoveryEvidence:'',recoveryTimeMinutes:null,recoveryPointMinutes:null,auditReference:'',events:[{at:1800000060,kind:'recovery-observed',note:'Two healthy samples observed; operator verification is still required.',actor:'system'}],reports:[]}};
function setup(){service.request.mockImplementation(async(_path:string,options?:{method?:string})=>({data:options?.method?{ok:true}:{items:[item],automatic:true}}));}
it('distinguishes observed recovery and records an actual authority submission',async()=>{
 setup();renderInShell(()=><IncidentsTab/>);const title=await screen.findByText('Mail service disruption');fireEvent.click(title.closest('summary')!);
 expect(screen.getByText(/operator verification is still required/)).toBeVisible();
 const record=screen.getByRole('button',{name:'Record authority submission'});await waitFor(()=>expect(record).toBeEnabled());fireEvent.click(record);
 const dialog=screen.getByTestId('incident-report');fireEvent.input(within(dialog).getByLabelText('Authority reference'),{target:{value:'Authority-123'}});fireEvent.click(within(dialog).getByRole('button',{name:'Save'}));
 await waitFor(()=>expect(service.request).toHaveBeenCalledWith('/incidents/incident-1/reports',expect.objectContaining({method:'POST',body:expect.objectContaining({phase:'early-warning',reference:'Authority-123'})})));
});
it('sends a source-bound version when editing and does not silently verify recovery',async()=>{
 setup();renderInShell(()=><IncidentsTab/>);await screen.findByText('Mail service disruption');const edit=screen.getByRole('button',{name:'Edit'});await waitFor(()=>expect(edit).toBeEnabled());fireEvent.click(edit);
 const dialog=screen.getByTestId('incident-editor');fireEvent.input(within(dialog).getByLabelText('Recovery evidence'),{target:{value:'Delivery test completed'}});fireEvent.click(within(dialog).getByRole('button',{name:'Save'}));
 await waitFor(()=>expect(service.request).toHaveBeenCalledWith('/incidents/incident-1',expect.objectContaining({method:'PUT',body:expect.objectContaining({version:'version-1',status:'recovering',recoveryEvidence:'Delivery test completed'})})));
});
it('keeps incident mutation controls disabled for read-only administrators',async()=>{
 setup();renderInShell(()=><IncidentsTab/>,{loadMe:holding(['privacy.read'])});await screen.findByText('Mail service disruption');expect(screen.getByRole('button',{name:'Edit'})).toBeDisabled();expect(screen.getByRole('button',{name:'Add incident'})).toBeDisabled();expect(screen.getByRole('button',{name:'Check signals now'})).toBeDisabled();
});
const security={...item,id:'operational-security:ref-1',incident:{...item.incident,title:'Account alert',source:'security-audit',category:'account-compromise',auditReference:'ref-1'}};
const source={id:'ref-1',actor:'acct-42',actorLabel:'alice@example.test',actorLink:{section:'users',id:'acct-42'},actorKind:'user',at:1800000000,kind:'impossibleTravel',reason:'country-changed-in-30s',action:'session-security-alert',fromCountry:'PT',toCountry:'FR',disposition:'revoked',maskedIp:'192.0.2.0/24',requestId:'req-1',session:'session-1'};
const tracePath='/incidents/operational-security%3Aref-1/trace';
function setupTrace(trace:unknown){
 service.request.mockImplementation(async(path:string)=>({data:path===tracePath?trace:{items:[security],automatic:true}}));
}
it('loads one trace on demand, orders activity around the source and links only by opaque IDs',async()=>{
 setupTrace({source,windowSeconds:1800,truncated:true,events:[{...source,id:'prior',action:'login',kind:null,at:source.at-1},{...source,id:'next',action:'logout',kind:null,at:source.at+1}]});
 const navigate=vi.fn();
 renderInShell(()=><IncidentsTab/>,{navigate});
 fireEvent.click((await screen.findByText('Account alert')).closest('summary')!);
 const toggle=await screen.findByRole('button',{name:'Investigate alert'});
 expect(service.request).toHaveBeenCalledTimes(1);
 fireEvent.click(toggle);
 expect(await screen.findByRole('link',{name:'alice@example.test'})).toHaveAttribute('href',expect.stringContaining('/users/acct-42'));
 expect(screen.getByText('acct-42')).toBeVisible();
 expect(service.request).toHaveBeenCalledWith(tracePath,expect.objectContaining({signal:expect.anything()}));
 const trace=within(screen.getByRole('region',{name:'Investigate alert'}));
 expect(trace.getByText('country-changed-in-30s')).toBeVisible();
 expect(trace.getByText('revoked')).toBeVisible();
 expect(trace.getByText('PT → FR')).toBeVisible();
 expect(trace.getByText(/Only the events closest/)).toBeVisible();
 expect(trace.getAllByRole('listitem').map(li=>li.querySelector('strong')?.textContent)).toEqual(['login','session-security-alert','logout']);
 fireEvent.click(trace.getByRole('link',{name:/Audit log.*ref-1/}));
 expect(navigate).toHaveBeenCalledWith(expect.stringContaining('observability/audit?auditId=ref-1'));
 fireEvent.click(trace.getByRole('link',{name:'Application logs'}));
 expect(navigate).toHaveBeenCalledWith(expect.stringContaining('logs/application?q=ref-1'));
 const writeText=vi.fn().mockResolvedValue(undefined);
 const clipboard=Object.getOwnPropertyDescriptor(navigator,'clipboard');
 try{
  Object.defineProperty(navigator,'clipboard',{value:{writeText},configurable:true});
  fireEvent.click(trace.getByRole('button',{name:'Copy Audit event reference ref-1'}));
  expect(writeText).toHaveBeenCalledWith('ref-1');
  expect(await trace.findByText('Copied')).toBeVisible();
 }finally{if(clipboard)Object.defineProperty(navigator,'clipboard',clipboard);else Reflect.deleteProperty(navigator,'clipboard');}
 fireEvent.click(toggle);
 expect(screen.queryByText('alice@example.test')).toBeNull();
});
it('keeps audit data unavailable to scoped roles and privacy-only readers',async()=>{
 for(const caps of [['privacy.read'],['privacy.read','audit.read']]){
  setupTrace(null);
  renderInShell(()=><IncidentsTab/>,{loadMe:async()=>({kind:'listed',me:{username:'ops',displayName:null,roles:[],capabilities:caps,unscopedCapabilities:['privacy.read'],domainScope:null,totpEnrolled:false}})});
  await screen.findByText(/Global privacy.read/);
  expect(screen.queryByRole('button',{name:'Investigate alert'})).toBeNull();
  expect(service.request.mock.calls.some(call=>call[0]===tracePath)).toBe(false);
  cleanup();
 }
});
it('allows a trace without offering application logs to a domain-scoped log reader',async()=>{
 const global=['privacy.read','audit.read'];
 setupTrace({source,windowSeconds:1800,truncated:false,events:[]});
 renderInShell(()=><IncidentsTab/>,{loadMe:async()=>({kind:'listed',me:{username:'ops',displayName:null,roles:[],capabilities:[...global,'logs.read'],unscopedCapabilities:global,domainScope:null,totpEnrolled:false}})});
 fireEvent.click((await screen.findByText('Account alert')).closest('summary')!);
 fireEvent.click(await screen.findByRole('button',{name:'Investigate alert'}));
 expect(await screen.findByText('acct-42')).toBeVisible();
 expect(screen.queryByRole('link',{name:'Application logs'})).toBeNull();
});
it('explains unavailable source data and supports retrying a failed trace',async()=>{
 setupTrace({source:null,events:[],windowSeconds:1800,truncated:false});
 renderInShell(()=><IncidentsTab/>);
 fireEvent.click((await screen.findByText('Account alert')).closest('summary')!);
 service.request.mockRejectedValueOnce(new Error('offline'));
 fireEvent.click(await screen.findByRole('button',{name:'Investigate alert'}));
 fireEvent.click(await screen.findByRole('button',{name:'Retry'}));
 expect(await screen.findByText(/No source audit event/)).toBeVisible();
});
