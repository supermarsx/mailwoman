import {evaluateSmartArchiveRules} from './smartArchiveRules.ts';
import {suggestArchiveFolder,type SmartArchiveAssistant} from '../modules/assist/smartArchive.ts';
import {CAP_CORE,CAP_MAIL,type Email,type Mailbox,type JmapRequest,type JmapResponse} from '../api/jmap-types.ts';
import {responseFor} from '../api/jmapWire.ts';
import {eligibleSmartArchiveFolders,senderAddress,smartArchiveMatchesHistory as matchesHistory,smartArchiveSenderDomain as senderDomain,smartArchiveFolderPath as folderPath,type SmartArchivePolicy,type SmartArchiveStrategy,type SmartArchiveCandidate,type SmartArchiveGroup,type SmartArchiveScan,type SmartArchiveSource} from './smartArchive.ts';
class ArchiveScopeError extends Error{}
const metadataProperties=(strategy:SmartArchiveStrategy)=>['id','from','threadId','receivedAt','mailboxIds',...(strategy==='ai-context'?['subject','preview']:[])];
interface HistoryResult{candidates:SmartArchiveCandidate[];history:Email[];scan:SmartArchiveScan}
/** Each folder has its own budget. Pages contain metadata only; no body values
 * are requested, including for conversation membership and AI suggestions. */
async function scanHistory(message:Email,boxes:readonly Mailbox[],policy:SmartArchivePolicy,strategy:SmartArchiveStrategy,account:string,query:(request:JmapRequest)=>Promise<JmapResponse>,excluded:ReadonlySet<string>):Promise<HistoryResult>{
 const folders=eligibleSmartArchiveFolders(boxes,policy).filter(box=>!message.mailboxIds[box.id]);
 const scan:SmartArchiveScan={scanned:0,limitedFolders:[],unavailableFolders:[],historyDays:policy.historyDays},history:Email[]=[],candidates:SmartArchiveCandidate[]=[];
 const cutoff=policy.historyDays?Date.now()-policy.historyDays*86400000:null;
 let threadIds:Set<string>|undefined;
 const abort=(error:unknown):boolean=>error instanceof ArchiveScopeError||error instanceof Error&&error.name==='AbortError';
 if(strategy==='conversation'){
  try{
   const response=responseFor<{accountId:string;list:{id:string;emailIds:string[]}[]}>(await query({using:[CAP_CORE,CAP_MAIL],methodCalls:[['Thread/get',{accountId:account,ids:[message.threadId]},'st']]}),'st');
   if(response.accountId!==account)throw new ArchiveScopeError('Smart archive account changed');
   const ids=response.list.find(thread=>thread.id===message.threadId)?.emailIds;
   if(!Array.isArray(ids)||ids.length>1000000||ids.some(id=>typeof id!=='string'))throw new Error('Invalid thread membership');
   threadIds=new Set(ids);
  }catch(error){if(abort(error))throw error;scan.unavailableFolders=folders.map(folder=>folder.id);return{scan,history,candidates};}
 }
 for(const folder of folders){
  if(folder.myRights?.mayReadItems===false){scan.unavailableFolders.push(folder.id);continue;}
  let position=0,state:string|undefined,count=0,latest='';const seen=new Set<string>(),samples:Email[]=[];
  try{
   while(position<policy.historyLimit){
    const limit=Math.min(200,policy.historyLimit-position),filter={inMailbox:folder.id,...(strategy==='conversation'?{}:{from:strategy==='domain'?senderDomain(message):senderAddress(message)}),...(cutoff!==null?{after:new Date(cutoff).toISOString()}:{})};
    const request:JmapRequest={using:[CAP_CORE,CAP_MAIL],methodCalls:[['Email/query',{accountId:account,filter,sort:[{property:'receivedAt',isAscending:false}],position,limit,calculateTotal:true},'sq'],['Email/get',{accountId:account,'#ids':{resultOf:'sq',name:'Email/query',path:'/ids'},properties:metadataProperties(strategy),fetchHTMLBodyValues:false,fetchTextBodyValues:false,mailwomanBodyUse:false},'sg']]};
    const response=await query(request),values=responseFor<{accountId:string;list:Email[];notFound?:string[]}>(response,'sg');
    if(values.accountId!==account)throw new ArchiveScopeError('Smart archive account changed');
    const page=responseFor<{accountId:string;queryState:string;ids:string[];position:number;total?:number}>(response,'sq');
    if(page.accountId!==account)throw new ArchiveScopeError('Smart archive account changed');
    if(typeof page.queryState!=='string'||!page.queryState||page.queryState.length>1024||state!==undefined&&state!==page.queryState||page.position!==position||!Array.isArray(page.ids)||page.ids.length>limit||page.ids.some(id=>typeof id!=='string'||seen.has(id)))throw new Error('History changed during scan');
    state=page.queryState;
    if(page.total!==undefined&&(!Number.isSafeInteger(page.total)||page.total<position+page.ids.length))throw new Error('Invalid history total');
    const ids=new Set(page.ids);if(ids.size!==page.ids.length||!Array.isArray(values.list)||values.list.length!==ids.size||values.list.some(value=>!ids.has(value.id))||new Set(values.list.map(value=>value.id)).size!==ids.size)throw new Error('History metadata missing');
    for(const id of ids)seen.add(id);scan.scanned+=ids.size;
    for(const email of values.list){
     if(!Number.isFinite(Date.parse(email.receivedAt)))throw new Error('Invalid history date');
     if(excluded.has(email.id)||!email.mailboxIds?.[folder.id]||threadIds&&!threadIds.has(email.id)||!matchesHistory(message,email,strategy,policy.includeSubdomains)||cutoff!==null&&Date.parse(email.receivedAt)<cutoff)continue;
     count++;if(!latest||Date.parse(email.receivedAt)>Date.parse(latest))latest=email.receivedAt;if(samples.length<50)samples.push(email);
    }
    position+=ids.size;
    if(!ids.size&&page.total!==undefined&&page.total>position)throw new Error('Incomplete history page');
    if(!ids.size||page.total!==undefined&&position>=page.total)break;
    if(position>=policy.historyLimit){scan.limitedFolders.push(folder.id);break;}
   }
   if(count)candidates.push({id:folder.id,name:folderPath(folder,boxes),count,latest});
   history.push(...samples.slice(0,Math.max(0,50-history.length)));
  }catch(error){if(abort(error))throw error;scan.unavailableFolders.push(folder.id);}
 }
 const frequency=strategy==='sender-frequency'||policy.multipleFolders==='most-used';
 candidates.sort((a,b)=>(frequency?b.count-a.count:0)||(Date.parse(b.latest)||0)-(Date.parse(a.latest)||0)||a.id.localeCompare(b.id));
 return{candidates,history,scan};
}
/** Only complete cached body values qualify. Preview text is never a body. */
async function cachedRuleBody(message:Email):Promise<string|undefined>{
 const complete=(parts:Email['textBody']):string|undefined=>{
  if(!parts?.length)return undefined;const values:string[]=[];let bytes=0;
  for(const part of parts){if(!part.partId)return undefined;const value=message.bodyValues?.[part.partId];if(!value||value.isTruncated||value.isEncodingProblem)return undefined;bytes+=value.value.length;if(bytes>4*1024*1024)return undefined;values.push(value.value);}return values.join('\n');
 };
 if(!message.htmlBody?.length){const plain=complete(message.textBody);return plain?.includes('-----BEGIN PGP MESSAGE-----')?undefined:plain;}
 const html=complete(message.htmlBody);if(html===undefined||html.length>4*1024*1024)return undefined;
 // Detached template contents stay inert: no scripts, image/frame loads or navigation.
 // Full body text is projected once; previews and encoded markup are not substitutes.
 if(typeof document==='undefined')return undefined;
 try{const template=document.createElement('template');template.innerHTML=html;const stack:(Node|string)[]=Array.from(template.content.childNodes).reverse(),text:string[]=[];let visited=0;
 while(stack.length){if(++visited>200000)return undefined;const node=stack.pop()!;if(typeof node==='string'){text.push(node);continue;}const name=node.nodeName.toLowerCase();if(['script','style','template','noscript'].includes(name))continue;if(node.nodeType===3){text.push(node.textContent??'');continue;}const block=['p','div','br','tr','td','li','section','blockquote','h1','h2','h3'].includes(name);if(block){text.push(' ');stack.push(' ');}for(let index=node.childNodes.length-1;index>=0;index--)stack.push(node.childNodes[index]!);}
 return text.join('').replace(/\s+/g,' ').trim();}catch{return undefined;}
}
/** Search metadata independently in each eligible folder; exact matches remain
 * locally verified even when the upstream sender search is only approximate. */
export async function planSmartArchive(messages:readonly Email[],boxes:readonly Mailbox[],policy:SmartArchivePolicy,strategy:SmartArchiveStrategy,account:string,query:(request:JmapRequest)=>Promise<JmapResponse>,assistant?:SmartArchiveAssistant,source?:SmartArchiveSource):Promise<SmartArchiveGroup[]>{
 if(strategy==='ai-context'&&(!assistant||messages.length>50))throw new Error('AI archiving requires configured permissions and at most 50 messages');
 const current=()=>{if(source?.current?.()===false)throw new ArchiveScopeError('Smart archive source changed');};
 current();if(policy.rules.length&&!source?.storageAuthority)throw new ArchiveScopeError('Smart archive source missing');
 const scopedQuery=async(request:JmapRequest)=>{current();const response=await query(request);current();return response;};
 const requests=new Map<string,Promise<HistoryResult>>(),groups=new Map<string,SmartArchiveGroup>(),excluded=new Set(messages.map(message=>message.id));
 const descriptor=(message:Email)=>({id:message.id,subject:message.subject??'',from:senderAddress(message)});
 for(const message of messages){
  current();let decision=evaluateSmartArchiveRules(message,account,policy.rules,source?.storageAuthority??'');
  if(decision.kind==='needsBody'){
   let bodyText=await cachedRuleBody(message);current();
   if(bodyText===undefined&&source?.readBody){try{const loaded=await source.readBody(message);current();if(loaded&&loaded.id!==message.id)throw new ArchiveScopeError('Smart archive body changed');if(loaded)bodyText=await cachedRuleBody(loaded);}catch(error){current();if(error instanceof ArchiveScopeError||error instanceof Error&&error.name==='AbortError')throw error;}}
   current();if(bodyText!==undefined)decision=evaluateSmartArchiveRules({...message,bodyText},account,policy.rules,source?.storageAuthority??'');
  }
  if(decision.kind!=='none'){
   const rule=decision.rule,allowed=eligibleSmartArchiveFolders(boxes,policy,true).filter(box=>!message.mailboxIds[box.id]);
   const requested=rule.folderId??allowed.find(box=>box.role==='archive')?.id??'',target=decision.kind==='match'&&rule.action==='archive'&&allowed.some(box=>box.id===requested)?requested:'';
   const skip=decision.kind==='needsBody'||rule.action==='skip'||!target;
   groups.set(`rule:${rule.id}:${message.id}`,{key:`rule:${rule.id}:${message.id}`,label:message.subject||senderAddress(message),ids:[message.id],accountId:account,...(source?{storageAuthority:source.storageAuthority}:{}),...(source?.rememberRule?{rememberRule:source.rememberRule}:{}),rulesLocked:policy.rulesLocked,messages:[descriptor(message)],candidates:allowed.map(box=>({id:box.id,name:folderPath(box,boxes),count:0,latest:''})),target,skip,fallback:false,ruleId:rule.id,...(decision.kind==='needsBody'?{ruleReview:'body' as const}:rule.action==='archive'&&!target?{ruleReview:'destination' as const}:{})});continue;
  }
  const match=strategy==='conversation'?message.threadId??'':strategy==='domain'?senderDomain(message):senderAddress(message),currentFolders=Object.keys(message.mailboxIds).filter(id=>message.mailboxIds[id]).sort(),requestKey=JSON.stringify([strategy,match,currentFolders]);
  if(match&&!requests.has(requestKey))requests.set(requestKey,scanHistory(message,boxes,policy,strategy,account,scopedQuery,excluded));
  const found=match?await requests.get(requestKey)!:{candidates:[],history:[],scan:{scanned:0,limitedFolders:[],unavailableFolders:[],historyDays:policy.historyDays}};
  let candidates=found.candidates,fallback=false,target='';const incomplete=found.scan.limitedFolders.length>0||found.scan.unavailableFolders.length>0;
  if(strategy==='ai-context'){
   const all=eligibleSmartArchiveFolders(boxes,policy).filter(box=>!message.mailboxIds[box.id]).map(box=>candidates.find(candidate=>candidate.id===box.id)??{id:box.id,name:folderPath(box,boxes),count:0,latest:''});
   const suggested=all.length?await suggestArchiveFolder(message,found.history,all,account,assistant!):'';
   if(suggested){groups.set(message.id,{key:message.id,label:message.subject||senderAddress(message),ids:[message.id],accountId:account,...(source?{storageAuthority:source.storageAuthority}:{}),...(source?.rememberRule?{rememberRule:source.rememberRule}:{}),rulesLocked:policy.rulesLocked,messages:[descriptor(message)],candidates:all,target:suggested,fallback:false,aiReview:true,scan:found.scan});continue;}candidates=[];
  }
  if(candidates.length===0){fallback=true;if(policy.fallback==='cancel'&&!incomplete)continue;candidates=policy.fallback==='cancel'?[]:eligibleSmartArchiveFolders(boxes,policy,policy.fallback==='archive').filter(box=>!message.mailboxIds[box.id]&&(policy.fallback==='choose'||box.role==='archive')).map(box=>({id:box.id,name:folderPath(box,boxes),count:0,latest:''}));}
  if(candidates.length===0&&!incomplete)continue;
  if((!fallback||policy.fallback!=='choose')&&(candidates.length===1||policy.multipleFolders!=='ask'))target=candidates[0]?.id??'';
  const key=JSON.stringify([match,candidates.map(candidate=>candidate.id),fallback,found.scan.limitedFolders,found.scan.unavailableFolders]);const existing=groups.get(key);if(existing){existing.ids.push(message.id);existing.messages?.push(descriptor(message));continue;}
  groups.set(key,{key,label:(strategy==='domain'?match:strategy==='conversation'?message.subject:senderAddress(message))||message.subject||message.id,ids:[message.id],accountId:account,...(source?{storageAuthority:source.storageAuthority}:{}),...(source?.rememberRule?{rememberRule:source.rememberRule}:{}),rulesLocked:policy.rulesLocked,messages:[descriptor(message)],candidates,target,fallback,scan:found.scan,...(!candidates.length?{skip:true}:{}),...(strategy==='ai-context'?{aiReview:true}:{})});
 }
 return [...groups.values()];
}
