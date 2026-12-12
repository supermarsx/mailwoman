import {isInlineResourcePart} from './attachmentMetadata.ts';
import type {Email} from '../api/jmap-types.ts';
import {CAP_CORE,CAP_MAIL,CAP_MAIL_RELATIONS,type EmailGetResponse} from '../api/jmap-types.ts';
import {responseFor} from '../api/jmap.ts';
import type {Client} from '../api/client.ts';
import type {AttachmentPart} from '../viewers/attachments.ts';
/** What the list row does not carry: the attachment parts and, for answered or forwarded mail, its thread members. */
export interface MessageExtras {attachments:AttachmentPart[];replies:Email[];forwards:Email[]}
const RELATED=['id','threadId','messageId','inReplyTo','references','subject','to','receivedAt','sentAt','mailboxIds','keywords','hasAttachment'];
const SENT_COLUMNS=['id','subject','to','receivedAt','sentAt','mailboxIds','keywords','hasAttachment'];
const byDate=(a:Email,b:Email)=>(b.sentAt??b.receivedAt).localeCompare(a.sentAt??a.receivedAt);
export type RelatedMessageKind='replies'|'forwards';
const FORWARD_PREFIX=/^\s*(fwd?|enc|tr|wg|rv|vs|doorst|vl|i)\s*:/i;
const norm=(ids:string[]|null|undefined):string[]=>(ids??[]).map(id=>id.replace(/^<|>$/g,'').trim().toLowerCase()).filter(Boolean);
/** Historical links require an outgoing thread member that cites the original's Message-ID.
 * The subject prefix distinguishes a forward from a reply after ownership and citation are established. */
export function classifyRelated(original:Pick<Email,'id'|'messageId'>,members:Email[],sentIds:ReadonlySet<string>):{replies:Email[];forwards:Email[]} {
 const own=new Set(norm(original.messageId)),replies:Email[]=[],forwards:Email[]=[];
 for(const member of members){
  if(member.id===original.id||member.keywords?.['$draft'])continue;
  const cites=[...norm(member.inReplyTo),...norm(member.references)].some(id=>own.has(id));
  const forward=FORWARD_PREFIX.test(member.subject??'');
  const inSent=Object.keys(member.mailboxIds??{}).some(id=>member.mailboxIds[id]&&sentIds.has(id));
  if(cites&&inSent)(forward?forwards:replies).push(member);
 }
 return {replies:replies.sort(byDate),forwards:forwards.sort(byDate)};
}
/** One round trip: the message's attachments, its thread and the thread members' reference headers. */
export async function fetchMessageExtras(client:Pick<Client,'jmap'>,accountId:string,email:Pick<Email,'id'|'hasAttachment'|'keywords'>,sentIds:ReadonlySet<string>,options:{relationsOnly?:boolean;signal?:AbortSignal}={}):Promise<MessageExtras> {
 const related=email.keywords?.['$answered']===true||email.keywords?.['$forwarded']===true;
 const calls:[string,Record<string,unknown>,string][]=[['Email/get',{accountId,ids:[email.id],properties:options.relationsOnly?['id','messageId','threadId']:['id','messageId','attachments','threadId']},'self']];
 if(related){
  calls.push(['Thread/get',{accountId,'#ids':{resultOf:'self',name:'Email/get',path:'/list/*/threadId'}},'thread']);
  calls.push(['Email/get',{accountId,'#ids':{resultOf:'thread',name:'Thread/get',path:'/list/*/emailIds'},properties:RELATED},'members']);
 }
 const response=await client.jmap({using:[CAP_CORE,CAP_MAIL],methodCalls:calls},options.signal?{signal:options.signal}:undefined);
 const original=responseFor<EmailGetResponse>(response,'self');
 const members=related?responseFor<EmailGetResponse>(response,'members'):undefined;
 if(original.accountId!==accountId||members&&members.accountId!==accountId)throw new Error('Invalid related message account');
 const self=original.list.find(row=>row.id===email.id) as (Email&{attachments?:AttachmentPart[]})|undefined;
 const found=members&&self?classifyRelated(self,members.list,sentIds):{replies:[],forwards:[]};
 const attachments=(self?.attachments??[]).filter(part=>typeof part.blobId==='string'&&part.blobId!==''&&!isInlineResourcePart(part));
 return {attachments,...found};
}

/** Sent links confirmed by the native backend are independent of provider threading. */
async function confirmedRelations(client:Pick<Client,'jmap'|'session'>,accountId:string,emailId:string,kind:RelatedMessageKind,signal:AbortSignal):Promise<{messages:Email[];hasMore:boolean}> {
 const session=await client.session();
 signal.throwIfAborted();
 if(!Object.hasOwn(session.capabilities,CAP_MAIL_RELATIONS)||
    !Object.hasOwn(session.accounts[accountId]?.accountCapabilities??{},CAP_MAIL_RELATIONS))return {messages:[],hasMore:false};
 const relationKind=kind==='replies'?'answered':'forwarded';
 const response=await client.jmap({using:[CAP_CORE,CAP_MAIL,CAP_MAIL_RELATIONS],methodCalls:[
  ['MailRelation/get',{accountId,emailId,kind:relationKind},'relations'],
  ['Email/get',{accountId,'#ids':{resultOf:'relations',name:'MailRelation/get',path:'/emailIds'},properties:SENT_COLUMNS},'sent'],
 ]},{signal});
 const relations=responseFor<{accountId:string;emailIds:string[];hasMore:boolean}>(response,'relations');
 const sent=responseFor<EmailGetResponse>(response,'sent');
 if(relations.accountId!==accountId||sent.accountId!==accountId||!Array.isArray(relations.emailIds))throw new Error('Invalid related message account');
 const known=new Set(relations.emailIds);
 return {messages:sent.list.filter(message=>message.id!==emailId&&known.has(message.id)&&!message.keywords?.['$draft']),hasMore:relations.hasMore===true};
}

export async function fetchRelatedMessages(client:Pick<Client,'jmap'|'session'>,accountId:string,email:Pick<Email,'id'|'threadId'|'hasAttachment'|'keywords'>,kind:RelatedMessageKind,sentIds:ReadonlySet<string>,signal:AbortSignal):Promise<{messages:Email[];hasMore:boolean}> {
 const [confirmed,historical]=await Promise.allSettled([
  confirmedRelations(client,accountId,email.id,kind,signal),
  email.threadId?fetchMessageExtras(client,accountId,email,sentIds,{relationsOnly:true,signal}).then(result=>result[kind]):Promise.resolve([]),
 ]);
 signal.throwIfAborted();
 const inferred=historical.status==='fulfilled'?historical.value:[];
 if(confirmed.status==='rejected'&&!inferred.length)throw confirmed.reason;
 const native=confirmed.status==='fulfilled'?confirmed.value:undefined;
 if(historical.status==='rejected'&&!native?.messages.length)throw historical.reason;
 const byId=new Map([...inferred,...(native?.messages??[])].map(message=>[message.id,message]));
 return {messages:[...byId.values()].sort(byDate),hasMore:native?.hasMore??false};
}
