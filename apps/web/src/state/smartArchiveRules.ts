/** Explicit, ordered rules. Message previews are never treated as full bodies. */
export interface SmartArchiveRule {
 id:string;enabled:boolean;accountId:string;storageAuthority:string;sender?:string;senderDomain?:string;subjectContains?:string;bodyContains?:string;
 action:'archive'|'skip';folderId?:string;
}
export const SMART_ARCHIVE_RULE_LIMIT=100;
export type SmartArchiveRuleDecision={kind:'match';rule:SmartArchiveRule}|{kind:'needsBody';rule:SmartArchiveRule}|{kind:'none'};
export interface SmartArchiveRuleMessage {from?:readonly{email:string}[]|null;subject?:string|null;bodyText?:string|null}
const keys=new Set(['id','enabled','accountId','storageAuthority','sender','senderDomain','subjectContains','bodyContains','action','folderId']);
// eslint-disable-next-line no-control-regex -- persisted rule text must be free of control characters
const text=(value:unknown,max:number):value is string=>typeof value==='string'&&value.trim().length>0&&value.length<=max&&!/[\u0000-\u001f\u007f]/.test(value);
/** A stable error code for the editor/native validation mirror, or null. */
export function smartArchiveRulesError(value:unknown):string|null{
 if(!Array.isArray(value))return 'array';if(value.length>SMART_ARCHIVE_RULE_LIMIT)return 'count';
 const ids=new Set<string>();
 for(const row of value){
  if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).some(key=>!keys.has(key)))return 'shape';
  const rule=row as Record<string,unknown>;
  if(!text(rule['id'],64)||ids.has(rule['id']))return 'id';ids.add(rule['id']);
  if(typeof rule['enabled']!=='boolean')return 'enabled';
  if(rule['action']!=='archive'&&rule['action']!=='skip')return 'action';
  if(!text(rule['accountId'],512))return 'accountId';
  if(!text(rule['storageAuthority'],512))return 'storageAuthority';
  if(rule['sender']!==undefined&&(!text(rule['sender'],320)||!rule['sender'].includes('@')||rule['sender'].trim().startsWith('@')))return 'sender';
  if(rule['senderDomain']!==undefined&&(!text(rule['senderDomain'],253)||/[@/\\:\s]/.test(rule['senderDomain'])))return 'senderDomain';
  if(['subjectContains','bodyContains'].some(key=>rule[key]!==undefined&&!text(rule[key],512)))return 'text';
  if(rule['folderId']!==undefined&&(!text(rule['folderId'],512)||!text(rule['accountId'],512)||rule['action']!=='archive'))return 'folderId';
  if(!rule['sender']&&!rule['senderDomain']&&!rule['subjectContains']&&!rule['bodyContains'])return 'criteria';
 }
 return null;
}
/** Malformed settings do not become partially interpreted routing instructions. */
export function readSmartArchiveRules(value:unknown):SmartArchiveRule[]{
 return smartArchiveRulesError(value)===null?(value as SmartArchiveRule[]).map(rule=>({...rule})):[];
}
export function evaluateSmartArchiveRules(message:SmartArchiveRuleMessage,accountId:string,rules:readonly SmartArchiveRule[],storageAuthority:string):SmartArchiveRuleDecision{
 if(!accountId||!storageAuthority)return {kind:'none'};
 const senders=(message.from??[]).map(sender=>sender.email.trim().toLowerCase());
 const subject=(message.subject??'').toLowerCase();let body:string|undefined;
 for(const rule of rules){
  if(!rule.enabled||rule.accountId!==accountId||rule.storageAuthority!==storageAuthority)continue;
  const sender=rule.sender?.trim().toLowerCase(),domain=rule.senderDomain?.trim().toLowerCase();
  if((sender||domain)&&!senders.some(address=>(!sender||address===sender)&&(!domain||address.slice(address.lastIndexOf('@')+1)===domain)))continue;
  if(rule.subjectContains&&!subject.includes(rule.subjectContains.toLowerCase()))continue;
  if(rule.bodyContains){
   if(typeof message.bodyText!=='string')return {kind:'needsBody',rule};
   body??=message.bodyText.toLowerCase();if(!body.includes(rule.bodyContains.toLowerCase()))continue;
  }
  return {kind:'match',rule};
 }
 return {kind:'none'};
}
