import {readSmartArchiveRules,type SmartArchiveRule} from './smartArchiveRules.ts';
import type {SmartArchiveAssistant} from '../modules/assist/smartArchive.ts';
import {settings,settingsLoadStatus} from '../api/settings.ts';
import {type Email,type Mailbox,type JmapRequest,type JmapResponse} from '../api/jmap-types.ts';

export const SMART_ARCHIVE_STRATEGIES=['sender','domain','conversation','sender-frequency','ai-context'] as const;
export type SmartArchiveStrategy=typeof SMART_ARCHIVE_STRATEGIES[number];
export const SMART_ARCHIVE_DEFAULTS={enabled:false,replaceArchive:false,strategy:'sender' as SmartArchiveStrategy,multipleFolders:'ask' as 'ask'|'latest'|'most-used',confirmation:'when-needed' as 'always'|'when-needed'|'never',fallback:'archive' as 'archive'|'choose'|'cancel',historyLimit:1000,historyDays:0,includeSubdomains:false,rules:[] as SmartArchiveRule[],rulesLocked:false,excludedFolders:['role:inbox','role:sent','role:drafts','role:junk','role:trash']};
export type SmartArchivePolicy=typeof SMART_ARCHIVE_DEFAULTS;
export function smartArchivePolicy(map:Record<string,{value:unknown;locked?:boolean}|undefined>=settings(),ready=settingsLoadStatus()==='ready'):SmartArchivePolicy{
 const result={...SMART_ARCHIVE_DEFAULTS,excludedFolders:[...SMART_ARCHIVE_DEFAULTS.excludedFolders]};
 for(const key of ['enabled','replaceArchive','includeSubdomains'] as const){const value=map[`mail.smartArchive.${key}`]?.value;if(typeof value==='boolean')result[key]=value;}
 const choices={strategy:SMART_ARCHIVE_STRATEGIES,multipleFolders:['ask','latest','most-used'],confirmation:['always','when-needed','never'],fallback:['archive','choose','cancel']} as const;
 for(const key of Object.keys(choices) as (keyof typeof choices)[]){const value=map[`mail.smartArchive.${key}`]?.value;if(typeof value==='string'&&(choices[key] as readonly string[]).includes(value))Object.assign(result,{[key]:value});}
 const limit=map['mail.smartArchive.historyLimit']?.value;if(typeof limit==='number'&&Number.isInteger(limit)&&limit>=10&&limit<=100000)result.historyLimit=limit;
 const days=map['mail.smartArchive.historyDays']?.value;if(typeof days==='number'&&Number.isInteger(days)&&days>=0&&days<=36500)result.historyDays=days;
 const excluded=map['mail.smartArchive.excludedFolders']?.value;if(Array.isArray(excluded)&&excluded.length<=100&&excluded.every(v=>typeof v==='string'&&/^(role|id):[^\r\n]+$/.test(v)))result.excludedFolders=[...excluded];
 result.rules=readSmartArchiveRules(map['mail.smartArchive.rules']?.value??[]);result.rulesLocked=map['mail.smartArchive.rules']?.locked===true;
 if(!ready)result.enabled=false;
 return result;
}
export const replacesArchive=():boolean=>{const policy=smartArchivePolicy();return policy.enabled&&policy.replaceArchive;};
export const senderAddress=(email:Email):string=>(email.from?.[0]?.email??'').trim().toLowerCase();
export const smartArchiveSenderDomain=(email:Email):string=>{const address=senderAddress(email),at=address.lastIndexOf('@');return at>0?address.slice(at+1):'';};
export function smartArchiveMatchesHistory(message:Email,email:Email,strategy:SmartArchiveStrategy,subdomains=false):boolean{
 const domain=smartArchiveSenderDomain(message),other=smartArchiveSenderDomain(email);
 return strategy==='conversation'?!!message.threadId&&email.threadId===message.threadId:strategy==='domain'?!!domain&&(other===domain||(subdomains&&other.endsWith(`.${domain}`))):!!senderAddress(message)&&senderAddress(email)===senderAddress(message);
}
export interface SmartArchiveCandidate {id:string;name:string;count:number;latest:string}
export interface SmartArchiveScan {scanned:number;limitedFolders:string[];unavailableFolders:string[];historyDays:number}
export interface SmartArchiveGroup {key:string;label:string;ids:string[];candidates:SmartArchiveCandidate[];target:string;fallback:boolean;aiReview?:boolean;skip?:boolean;scan?:SmartArchiveScan;accountId?:string;storageAuthority?:string;messages?:{id:string;subject:string;from:string}[];ruleId?:string;rulesLocked?:boolean;rememberRule?:(rule:SmartArchiveRule)=>Promise<void>;ruleReview?:'body'|'destination'}
export function smartArchiveFolderPath(box:Mailbox,boxes:readonly Mailbox[]):string{
 const names=[box.name],seen=new Set([box.id]);let parent=box.parentId;
 while(parent&&names.length<50){const ancestor=boxes.find(value=>value.id===parent);if(!ancestor||seen.has(ancestor.id))break;seen.add(ancestor.id);names.unshift(ancestor.name);parent=ancestor.parentId;}
 return names.join(' / ');
}
/** Special-use folders are never inferred destinations. Archive is admitted
 * only for the separately configured ordinary-Archive fallback. */
export function eligibleSmartArchiveFolders(boxes:readonly Mailbox[],policy:SmartArchivePolicy,allowArchiveFallback=false):Mailbox[]{
 return boxes.filter(box=>(!box.role||allowArchiveFallback&&box.role==='archive')&&box.myRights?.mayAddItems!==false&&box.mailwomanSearchQuery===undefined&&!policy.excludedFolders.includes(`id:${box.id}`)&&!(box.role&&policy.excludedFolders.includes(`role:${box.role}`)));
}
export function smartArchiveCandidates(message:Email,history:readonly Email[],boxes:readonly Mailbox[],policy:SmartArchivePolicy,strategy:SmartArchiveStrategy,excludedIds:ReadonlySet<string>):SmartArchiveCandidate[]{
 const allowed=new Map(eligibleSmartArchiveFolders(boxes,policy).filter(box=>!message.mailboxIds[box.id]).map(box=>[box.id,box]));
 const candidates=new Map<string,SmartArchiveCandidate>(),seen=new Set<string>();
 for(const email of history){
  if(excludedIds.has(email.id)||seen.has(email.id))continue;seen.add(email.id);
  const matches=smartArchiveMatchesHistory(message,email,strategy,policy.includeSubdomains);
  if(!matches)continue;
  for(const id of Object.keys(email.mailboxIds??{})){
   const box=allowed.get(id);if(!box||!email.mailboxIds[id])continue;
   const candidate=candidates.get(id)??{id,name:smartArchiveFolderPath(box,boxes),count:0,latest:''};candidate.count++;
   if(!Number.isFinite(Date.parse(candidate.latest))||Date.parse(email.receivedAt)>Date.parse(candidate.latest))candidate.latest=email.receivedAt;
   candidates.set(id,candidate);
  }
 }
 const frequency=strategy==='sender-frequency'||policy.multipleFolders==='most-used';
 return [...candidates.values()].sort((a,b)=>(frequency?b.count-a.count:0)||(Date.parse(b.latest)||0)-(Date.parse(a.latest)||0)||a.id.localeCompare(b.id));
}
export interface SmartArchiveSource {storageAuthority:string;rememberRule?:(rule:SmartArchiveRule)=>Promise<void>;readBody?:(message:Email)=>Promise<Email|null>;current?:()=>boolean}

/** Load the metadata planner only when Smart Archive is invoked. */
export async function planSmartArchive(messages:readonly Email[],boxes:readonly Mailbox[],policy:SmartArchivePolicy,strategy:SmartArchiveStrategy,account:string,query:(request:JmapRequest)=>Promise<JmapResponse>,assistant?:SmartArchiveAssistant,source?:SmartArchiveSource):Promise<SmartArchiveGroup[]>{
 return (await import('./smartArchivePlanner.ts')).planSmartArchive(messages,boxes,policy,strategy,account,query,assistant,source);
}
export const needsSmartArchiveReview=(groups:readonly SmartArchiveGroup[],policy:SmartArchivePolicy):boolean=>groups.some(group=>!group.skip&&(!group.target||group.aiReview)||!!group.ruleReview||!!group.scan&&(group.scan.limitedFolders.length>0||group.scan.unavailableFolders.length>0))||policy.confirmation==='always'||policy.confirmation==='when-needed'&&(groups.length>1||groups.some(group=>group.fallback));

/** Only reviewed IDs from the original plan can be accepted. Skipped and omitted
 * groups are intentional no-ops; the caller keeps those messages selected. */
export function selectedSmartArchiveGroups(original:readonly SmartArchiveGroup[],chosen:readonly SmartArchiveGroup[]=original):SmartArchiveGroup[]{
 const accepted:SmartArchiveGroup[]=[],seen=new Set<string>();
 for(const decision of chosen){const source=original.find(group=>group.key===decision.key);if(!source||seen.has(decision.key))throw new Error('Smart Archive review changed');seen.add(decision.key);if(decision.skip||!decision.ids.length)continue;
  if(!source.candidates.some(candidate=>candidate.id===decision.target)||new Set(decision.ids).size!==decision.ids.length||decision.ids.some(id=>!source.ids.includes(id)))throw new Error('Smart Archive destination changed');
  accepted.push({...source,ids:[...decision.ids],target:decision.target,skip:false});
 }
 return accepted;
}
