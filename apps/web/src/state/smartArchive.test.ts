import {ASSIST_DEFAULTS} from '../modules/assist/policy.ts';
import type {AssistService} from '../modules/assist/service.ts';
import {afterEach,beforeAll,describe,expect,it,vi} from 'vitest';
import {SMART_ARCHIVE_DEFAULTS,eligibleSmartArchiveFolders,needsSmartArchiveReview,planSmartArchive,replacesArchive,smartArchiveCandidates,smartArchivePolicy,selectedSmartArchiveGroups,type SmartArchivePolicy} from './smartArchive.ts';
// Resolve the lazy module before timing behavior tests; browser cases cover cold loading.
beforeAll(async()=>{await import('./smartArchivePlanner.ts');},30000);
import type {Email,Mailbox,JmapRequest,JmapResponse} from '../api/jmap-types.ts';
import {rowActionLayout} from './rowActionLayout.ts';
const state=vi.hoisted(()=>({ready:true,kept:false,values:{} as Record<string,{value:unknown}>}));
vi.mock('../api/settings.ts', async (importOriginal) => ({ ...(await importOriginal<typeof import('../api/settings.ts')>()),settings:()=>state.values,settingsLoadStatus:()=>state.ready||state.kept?'ready':'loading',settingsConfirmed:()=>state.ready}));
const box=(id:string,extra:Partial<Mailbox>={}):Mailbox=>({id,name:id,parentId:null,role:null,sortOrder:0,totalEmails:0,unreadEmails:0,...extra});
const boxes=[box('inbox',{role:'inbox'}),box('archive',{role:'archive'}),box('clients'),box('work',{parentId:'clients'}),box('other'),box('trash',{role:'trash'}),box('readonly',{myRights:{mayAddItems:false} as NonNullable<Mailbox['myRights']>}),box('search',{mailwomanSearchQuery:'from:a'})];
const email=(id:string,folder='inbox',from='alice@example.test',day=20):Email=>({id,subject:id,from:[{email:from,name:null}],to:[],mailboxIds:{[folder]:true},receivedAt:`2026-11-${day}T12:00:00Z`,preview:'',threadId:'thread'});
const policy=(patch:Partial<SmartArchivePolicy>={}):SmartArchivePolicy=>({...SMART_ARCHIVE_DEFAULTS,enabled:true,...patch});
const history=[email('older','other','alice@example.test',18),email('new','work'),email('oldest','other','alice@example.test',17),email('lookalike','archive','not-alice@example.test',25)];
const queryFor=(list:Email[])=>vi.fn(async(request:JmapRequest):Promise<JmapResponse>=>{
 const args=request.methodCalls.find(([method])=>method==='Email/query')?.[1],filter=args?.['filter'] as Record<string,unknown>|undefined;
 const filtered=list.filter(email=>(!filter?.['inMailbox']||email.mailboxIds[String(filter['inMailbox'])])&&(!filter?.['from']||email.from?.some(from=>from.email.toLowerCase().includes(String(filter['from']).toLowerCase())))&&(!filter?.['after']||Date.parse(email.receivedAt)>=Date.parse(String(filter['after'])))).sort((a,b)=>Date.parse(b.receivedAt)-Date.parse(a.receivedAt));
 const position=Number(args?.['position']??0),page=filtered.slice(position,position+Number(args?.['limit']??200));
 return{sessionState:'s',methodResponses:request.methodCalls.map(([method,call,tag])=>[method,method==='Thread/get'?{accountId:'acct',state:'thread-state',list:(call['ids'] as string[]).map(id=>({id,emailIds:list.filter(email=>email.threadId===id).map(email=>email.id)}))}:method==='Email/get'?{accountId:'acct',list:page,notFound:[]}:{accountId:'acct',queryState:'stable',position,total:filtered.length,ids:page.map(value=>value.id)},tag])};
});

afterEach(()=>{state.ready=true;state.kept=false;state.values={};});
describe('Smart Archive policy and matching',()=>{
 it('stays off while the shown map is a kept copy (ready) that this visit has not confirmed',()=>{
  state.values={'mail.smartArchive.enabled':{value:true},'mail.smartArchive.replaceArchive':{value:true}};
  state.ready=false;state.kept=true;
  expect(smartArchivePolicy().enabled).toBe(false);expect(replacesArchive()).toBe(false);
  state.ready=true;
  expect(smartArchivePolicy().enabled).toBe(true);expect(replacesArchive()).toBe(true);
 });
 it('keeps enablement and replacement off by default and waits for authenticated settings',()=>{expect(smartArchivePolicy().enabled).toBe(false);expect(replacesArchive()).toBe(false);state.values={'mail.smartArchive.enabled':{value:true},'mail.smartArchive.replaceArchive':{value:true}};state.ready=false;expect(replacesArchive()).toBe(false);state.ready=true;expect(replacesArchive()).toBe(true);});
 it('keeps Smart Archive distinct in default quick actions and folds it into Archive only for replacement',()=>{expect(rowActionLayout().quick).not.toContain('smart-archive');state.values={'mail.smartArchive.enabled':{value:true}};expect(rowActionLayout().quick).toEqual(expect.arrayContaining(['archive','smart-archive']));state.values['mail.smartArchive.replaceArchive']={value:true};expect(rowActionLayout().quick).toContain('archive');expect(rowActionLayout().quick).not.toContain('smart-archive');});
 it('ranks exact sender matches by latest date and offers frequency as a distinct strategy',()=>{const recent=smartArchiveCandidates(email('current'),history,boxes,policy(),'sender',new Set(['current']));expect(recent.map(value=>value.id)).toEqual(['work','other']);expect(recent[0]?.name).toBe('clients / work');expect(recent[1]?.count).toBe(2);expect(smartArchiveCandidates(email('current'),history,boxes,policy(),'sender-frequency',new Set())[0]?.id).toBe('other');});
 it('ignores every default folder for every strategy even if additional exclusions are empty',()=>{
  const roles=['inbox','archive','sent','drafts','junk','trash','all','important','templates'];
  const defaults=roles.map(role=>box(`default-${role}`,{role}));
  const messages=[email('filed','work'),...roles.map(role=>email(`history-${role}`,`default-${role}`,'alice@example.test',25))];
  messages[0]!.mailboxIds['default-archive']=true;
  messages[0]!.mailboxIds['default-inbox']=true;
  for(const strategy of ['sender','domain','conversation','sender-frequency'] as const){
   expect(smartArchiveCandidates(email('current'),messages,[...boxes,...defaults],policy({excludedFolders:[]}),strategy,new Set()).map(value=>value.id)).toEqual(['work']);
  }
 });
 it('excludes default-folder history from the bounded query and manual fallback suggestions',async()=>{
  const query=queryFor([email('archived','archive'),email('filed','work')]);
  const groups=await planSmartArchive([email('current')],boxes,policy({excludedFolders:[]}),'sender','acct',query);
  expect(groups[0]).toMatchObject({target:'work',fallback:false});
  expect(query.mock.calls.flatMap(([request])=>request.methodCalls.filter(([method])=>method==='Email/query').map(([,args])=>(args['filter'] as {inMailbox:string}).inMailbox))).toEqual(['clients','work','other']);
  const manual=await planSmartArchive([email('current')],boxes,policy({excludedFolders:[],fallback:'choose'}),'sender','acct',queryFor([]));
  expect(manual[0]?.candidates.map(value=>value.id)).toEqual(['clients','work','other']);
 });
 it('rejects current, excluded, non-writable and virtual destinations and selected-message evidence',()=>{const selected=email('chosen','archive'),current=email('current','work');const candidates=smartArchiveCandidates(current,[...history,selected,email('trash','trash'),email('r','readonly'),email('s','search')],boxes,policy({excludedFolders:[...SMART_ARCHIVE_DEFAULTS.excludedFolders,'id:other']}),'sender',new Set(['current','chosen']));expect(candidates).toEqual([]);expect(eligibleSmartArchiveFolders(boxes,policy()).map(value=>value.id)).not.toContain('inbox');});
 it('matches domain boundaries and only includes subdomains when requested',()=>{const items=[email('same','work','bob@example.test'),email('sub','other','bob@team.example.test'),email('evil','archive','bob@evil-example.test')];expect(smartArchiveCandidates(email('x'),items,boxes,policy(),'domain',new Set()).map(value=>value.id)).toEqual(['work']);expect(smartArchiveCandidates(email('x'),items,boxes,policy({includeSubdomains:true}),'domain',new Set()).map(value=>value.id).sort()).toEqual(['other','work']);});
 it('ignores duplicate history rows and false mailbox membership',()=>{const value=email('history','work');value.mailboxIds['other']=false;expect(smartArchiveCandidates(email('x'),[value,value],boxes,policy(),'sender',new Set())).toMatchObject([{id:'work',count:1}]);});
 it('deduplicates per-folder sender scans and groups shared choices without fetching bodies',async()=>{const query=queryFor(history),groups=await planSmartArchive([email('a'),email('b')],boxes,policy(),'sender','acct',query);expect(query).toHaveBeenCalledTimes(3);expect(groups).toHaveLength(1);expect(groups[0]?.ids).toEqual(['a','b']);expect(groups[0]?.target).toBe('');expect(needsSmartArchiveReview(groups,policy({confirmation:'never'}))).toBe(true);for(const [request] of query.mock.calls){const get=request.methodCalls[1]![1];expect(get['fetchHTMLBodyValues']).toBe(false);expect(get['mailwomanBodyUse']).toBe(false);expect(get['properties']).not.toContain('bodyValues');expect(request.methodCalls[0]![1]).toMatchObject({limit:200,filter:{from:'alice@example.test',inMailbox:expect.any(String)}});}});
 it('can choose the newest or most-used folder without an extra confirmation',async()=>{for(const [multipleFolders,target] of [['latest','work'],['most-used','other']] as const){const groups=await planSmartArchive([email('a')],boxes,policy({multipleFolders,confirmation:'never'}),'sender','acct',queryFor(history));expect(groups[0]?.target).toBe(target);expect(needsSmartArchiveReview(groups,policy({confirmation:'never'}))).toBe(false);expect(needsSmartArchiveReview(groups,policy({confirmation:'always'}))).toBe(true);}});
 it('supports confirmed Archive fallback, manual fallback and skipping without losing messages',async()=>{const [fallback]=await planSmartArchive([email('a')],boxes,policy(),'sender','acct',queryFor([]));expect(fallback).toMatchObject({fallback:true,target:'archive'});expect(needsSmartArchiveReview([fallback!],policy())).toBe(true);const manual=await planSmartArchive([email('a')],boxes,policy({fallback:'choose'}),'sender','acct',queryFor([]));expect(manual[0]?.target).toBe('');expect(manual[0]?.candidates.map(value=>value.id)).not.toContain('inbox');expect(await planSmartArchive([email('a')],boxes,policy({fallback:'cancel'}),'sender','acct',queryFor([]))).toEqual([]);});
 it('keeps conversation membership and applies the bound independently per folder',async()=>{
  const list=Array.from({length:30},(_,i)=>({...email(`t${i}`,'work','someone@else.test'),receivedAt:new Date(Date.UTC(2026,10,1,i)).toISOString()}));const query=queryFor(list);
  const groups=await planSmartArchive([email('a')],boxes,policy({historyLimit:10}),'conversation','acct',query);
  expect(query.mock.calls[0]![0].methodCalls[0]![0]).toBe('Thread/get');expect(groups[0]?.target).toBe('work');expect(groups[0]?.scan?.limitedFolders).toEqual(['work']);
  expect(query.mock.calls.flatMap(([request])=>request.methodCalls.filter(([method])=>method==='Email/get').map(([,args])=>args))).toEqual(expect.arrayContaining([expect.objectContaining({fetchHTMLBodyValues:false,fetchTextBodyValues:false,mailwomanBodyUse:false})]));
 });
 it('rejects results from another account',async()=>{const query=vi.fn(async():Promise<JmapResponse>=>({sessionState:'s',methodResponses:[['Email/get',{accountId:'foreign',list:history},'sg']]}));await expect(planSmartArchive([email('a')],boxes,policy(),'sender','acct',query)).rejects.toThrow();});
});

it('AI Smart Archive only offers custom destinations and forces review even when normal confirmation is never',async()=>{
 const invoke=vi.fn(async()=>({text:'{"folderId":"work"}',actions:[],disclosure:{endpointHost:'provider.test',sent:[],withheld:[]}}));
 const service={getConfig:async()=>({availability:'enabled',capabilities:['assistant']}),invoke} as unknown as AssistService;
 const configured=policy({confirmation:'never',multipleFolders:'latest'});
 const groups=await planSmartArchive([email('current')],boxes,configured,'ai-context','acct',queryFor(history),{service,policy:{...ASSIST_DEFAULTS,allowArchive:true}});
 expect(groups[0]).toMatchObject({target:'work',aiReview:true});expect(needsSmartArchiveReview(groups,configured)).toBe(true);
 expect(groups[0]!.candidates.map(row=>row.id)).not.toEqual(expect.arrayContaining(['inbox','archive','trash']));
 const sent=invoke.mock.calls[0] as unknown as [{context:{folder:string;text:string}[]}];
 expect(sent[0].context.filter(row=>row.text.includes('"destination"')).map(row=>row.folder)).toEqual(['clients','work','other']);
});

describe('per-folder history and saved rules',()=>{
 it('finds matches beyond the first page without crowding out a quiet folder',async()=>{
  const list=Array.from({length:230},(_,index)=>({...email(`busy-${index}`,'work'),receivedAt:new Date(Date.UTC(2026,10,1,0,index)).toISOString()}));list.push(email('quiet','other','alice@example.test',28));
  const query=queryFor(list),groups=await planSmartArchive([email('current')],boxes,policy({multipleFolders:'latest'}),'sender','acct',query);
  expect(groups[0]?.candidates).toEqual(expect.arrayContaining([expect.objectContaining({id:'work',count:230}),expect.objectContaining({id:'other',count:1})]));expect(groups[0]?.target).toBe('other');
  expect(query.mock.calls.some(([request])=>request.methodCalls[0]?.[1]['position']===200)).toBe(true);expect(groups[0]?.scan?.limitedFolders).toEqual([]);
 });
 it('reports a reached per-folder cap and forces review even when confirmation is disabled',async()=>{
  const groups=await planSmartArchive([email('current')],boxes,policy({historyLimit:10,confirmation:'never',multipleFolders:'latest'}),'sender','acct',queryFor(Array.from({length:11},(_,i)=>email(`m${i}`,'work'))));
  expect(groups[0]?.candidates[0]?.count).toBe(10);expect(groups[0]?.scan?.limitedFolders).toEqual(['work']);expect(needsSmartArchiveReview(groups,policy({confirmation:'never'}))).toBe(true);
 });
 it('sends and locally enforces the configured date window',async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-28T12:00:00Z'));try{const query=queryFor([email('recent','work','alice@example.test',27),email('old','other','alice@example.test',10)]),groups=await planSmartArchive([email('current')],boxes,policy({historyDays:7}),'sender','acct',query);expect(groups[0]?.candidates.map(value=>value.id)).toEqual(['work']);expect(query.mock.calls[0]?.[0].methodCalls[0]?.[1]['filter']).toMatchObject({after:'2026-11-21T12:00:00.000Z'});}finally{vi.useRealTimers();}
 });
 it('discards unstable folder pages and reviews the incomplete scan',async()=>{
  const inner=queryFor(Array.from({length:201},(_,i)=>email(`m${i}`,'work'))),query=async(request:JmapRequest)=>{const result=await inner(request);if(request.methodCalls[0]?.[1]['position']===200)(result.methodResponses[0]![1] as Record<string,unknown>)['queryState']='changed';return result;};
  const groups=await planSmartArchive([email('current')],boxes,policy({fallback:'cancel',confirmation:'never'}),'sender','acct',query);expect(groups[0]?.candidates).toEqual([]);expect(groups[0]?.skip).toBe(true);expect(groups[0]?.scan?.unavailableFolders).toEqual(['work']);expect(needsSmartArchiveReview(groups,policy({confirmation:'never'}))).toBe(true);
 });
 const rule={id:'saved',enabled:true,accountId:'acct',storageAuthority:'authority',sender:'alice@example.test',action:'archive' as const,folderId:'work'};
 it('applies saved choices only to the exact account and storage authority',async()=>{
  const query=queryFor([]),groups=await planSmartArchive([email('current')],boxes,policy({rules:[rule]}),'sender','acct',query,undefined,{storageAuthority:'authority'});expect(groups[0]).toMatchObject({ruleId:'saved',target:'work'});expect(query).not.toHaveBeenCalled();
  const foreign=await planSmartArchive([email('current')],boxes,policy({rules:[rule]}),'sender','acct',query,undefined,{storageAuthority:'different'});expect(foreign[0]?.ruleId).toBeUndefined();expect(query).toHaveBeenCalled();
 });
 it('uses actual complete bodies and fetches only after cheap criteria match',async()=>{
  const readBody=vi.fn(async(message:Email)=>({...message,textBody:[{partId:'text',blobId:'body',size:20,type:'text/plain'}],bodyValues:{text:{value:'special body content',isTruncated:false,isEncodingProblem:false}}} as Email)),query=queryFor([]),rules=[{...rule,bodyContains:'special body'}];
  const groups=await planSmartArchive([email('match'),email('other','inbox','bob@example.test')],boxes,policy({rules}),'sender','acct',query,undefined,{storageAuthority:'authority',readBody});expect(readBody).toHaveBeenCalledOnce();expect(groups[0]).toMatchObject({ruleId:'saved',target:'work'});
 });
 it('does not fall through to weaker history when a required full body is unavailable',async()=>{
  const query=queryFor(history),groups=await planSmartArchive([{...email('current'),preview:'special body'}],boxes,policy({rules:[{...rule,bodyContains:'special body'}],confirmation:'never'}),'sender','acct',query,undefined,{storageAuthority:'authority',readBody:async()=>null});expect(groups[0]).toMatchObject({skip:true,ruleReview:'body'});expect(query).not.toHaveBeenCalled();expect(needsSmartArchiveReview(groups,policy({confirmation:'never'}))).toBe(true);
 });
 it('projects complete cached HTML inertly without accepting scripts as content',async()=>{
  const message={...email('current'),htmlBody:[{partId:'html',blobId:'body',size:100,type:'text/html'}],bodyValues:{html:{value:'<p>special <b>body</b></p><img src="https://remote.invalid/a"><script>danger</script>',isTruncated:false,isEncodingProblem:false}}} as Email;
  const groups=await planSmartArchive([message],boxes,policy({rules:[{...rule,bodyContains:'special body'}]}),'sender','acct',queryFor([]),undefined,{storageAuthority:'authority'});expect(groups[0]).toMatchObject({target:'work',ruleId:'saved'});
 });
 it('accepts reviewed subsets and skips while rejecting injected IDs and destinations',async()=>{
  const groups=await planSmartArchive([email('a'),email('b')],boxes,policy({multipleFolders:'latest'}),'sender','acct',queryFor(history));const group=groups[0]!;expect(selectedSmartArchiveGroups(groups,[{...group,ids:['a']}])[0]?.ids).toEqual(['a']);expect(selectedSmartArchiveGroups(groups,[{...group,skip:true}])).toEqual([]);expect(()=>selectedSmartArchiveGroups(groups,[{...group,ids:['foreign']}])).toThrow();expect(()=>selectedSmartArchiveGroups(groups,[{...group,target:'trash'}])).toThrow();
 });
});
