import {apiFetch,type MailboxTarget} from './http.ts';
import {preferenceAccount,preferenceAccountIsCurrent} from './accountPreferenceLifecycle.ts';
import {createLinkedAccountsApi,type LinkedMailboxList} from './linkedAccounts.ts';
import {activeLinkedMailbox} from './linkedMailboxSession.ts';
import {recentNotifications} from '../screens/Settings/service.ts';
/** How old the shell's read of the active mailbox's notification policy may be to stand in (t52w). */
const RECENT_NOTIFICATIONS_MS=10_000;
import {withBase} from './basePath.ts';
import {CAP_CORE,CAP_MAIL,type Email,type JmapRequest,type JmapResponse,type Mailbox} from './jmap-types.ts';
import {listHeaderProperties,responseFor} from './jmap.ts';
import {messageSort} from '../state/messageSort.ts';
import type {MessageListOrder} from '../components/messageOrder.ts';
import {ApiError,errorDetails,type Me} from './client.ts';
import type {JmapSession} from './jmap-types.ts';

export interface WorkspaceMailbox extends MailboxTarget {
  label: string;
  current: boolean;
}
/** Speculative identity probes stay in memory: the inactive account's durable
 * offline policy has not been loaded, so these must not enter its vault. */
export async function readLinkedMailboxIdentity(linkId:string,signal:AbortSignal):Promise<{user:Me;discovery:JmapSession}>{
 const owner=preferenceAccount();if(!owner?.storageAuthority)throw new Error('Mailbox authority unavailable');
 const read=async<T>(path:string):Promise<T>=>{
  const result=await json<T>(await apiFetch(withBase(path),{mailboxContext:linkId,signal,cache:'no-store',credentials:'same-origin',redirect:'error',pace:'background',promptStepUp:false}));
  if(signal.aborted||!preferenceAccountIsCurrent(owner))throw new DOMException('Mailbox changed','AbortError');return result;
 };
 const [user,discovery]=await Promise.all([read<Me>('/api/me'),read<JmapSession>('/jmap/session')]);return {user,discovery};
}
export async function workspaceMailboxes(activeLink:string|null):Promise<WorkspaceMailbox[]> {
  const owner=preferenceAccount();
  if(!owner?.storageAuthority)throw new Error('Mailbox authority unavailable');
  const api=createLinkedAccountsApi();
  try{
    const list=await api.list();
    if(!preferenceAccountIsCurrent(owner))throw new DOMException('Mailbox changed','AbortError');
    return listedWorkspaceMailboxes(list,activeLink,owner);
  }finally{api.dispose();}
}
export function listedWorkspaceMailboxes({primary,accounts,policy}:LinkedMailboxList,activeLink:string|null,owner:MailboxTarget['owner']):WorkspaceMailbox[] {
  const linked=policy.enabled?accounts.flatMap(row=>row.status==='ready'&&row.storageAuthority?[{
    linkId:row.id,accountId:row.accountId,storageAuthority:row.storageAuthority,owner,label:row.displayName||row.address||row.accountId,current:row.id===activeLink,
  }]:[]):[];
  return [{linkId:null,accountId:primary.accountId,storageAuthority:primary.storageAuthority,owner,label:primary.address,current:activeLink===null},...linked];
}
function request(target:WorkspaceMailbox,path:string,signal:AbortSignal,init:RequestInit={}):Promise<Response>{
  return apiFetch(withBase(path),{...init,mailboxTarget:target,credentials:'same-origin',signal,redirect:'error'});
}
async function json<T>(response:Response):Promise<T>{
  if(!response.ok)throw new ApiError(response.status,`Mailbox request failed (${response.status})`,await errorDetails(response));
  return await response.json() as T;
}
export async function readWorkspaceJmap(target:WorkspaceMailbox,body:JmapRequest,signal:AbortSignal,promptStepUp=true):Promise<JmapResponse>{
 if(!body.methodCalls.every(([method])=>/\/(get|query|changes|queryChanges)$/.test(method)))throw new Error('Preload requires read-only methods');
 return json(await apiFetch(withBase('/jmap/api'),{mailboxTarget:target,method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal,pace:'background',redirect:'error',promptStepUp}));
}
export async function workspaceEffectiveSettings(target:WorkspaceMailbox,signal:AbortSignal):Promise<Record<string,{value:unknown}>>{
 const result=await json<{settings:Record<string,{value:unknown}>}>(await request(target,'/api/settings',signal));return result.settings;
}
/** Compare current membership before replaying a smart move, preserving later moves. */
export async function replayWorkspaceFolders(target:WorkspaceMailbox,changes:{id:string;expected:Record<string,boolean>;folders:Record<string,boolean>}[],signal:AbortSignal):Promise<void>{
 const response=await jmap(target,[['Email/get',{accountId:target.accountId,ids:changes.map(change=>change.id),properties:['id','mailboxIds']},'smart-replay-get']],signal);
 const result=responseFor<{accountId:string;list:Email[]}>(response,'smart-replay-get');
 if(result.accountId!==target.accountId||result.list.length!==changes.length)throw new Error('Smart Archive messages changed');
 const membership=(value:Record<string,boolean>)=>Object.keys(value).filter(id=>value[id]).sort().join('\0');
 if(changes.some(change=>membership(result.list.find(email=>email.id===change.id)?.mailboxIds??{})!==membership(change.expected)))throw new Error('Smart Archive messages moved');
 const written=responseFor<{updated?:Record<string,unknown>}>(await jmap(target,[['Email/set',{accountId:target.accountId,update:Object.fromEntries(changes.map(change=>[change.id,{mailboxIds:change.folders}]))},'smart-replay-set']],signal),'smart-replay-set');
 if(changes.some(change=>!Object.hasOwn(written.updated??{},change.id)))throw new Error('Smart Archive replay refused');
}
async function jmap(target:WorkspaceMailbox,methodCalls:JmapRequest['methodCalls'],signal:AbortSignal):Promise<JmapResponse>{
  return json(await request(target,'/jmap/api',signal,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({using:[CAP_CORE,CAP_MAIL],methodCalls})}));
}
export async function workspaceFolders(target:WorkspaceMailbox,signal:AbortSignal,background=false):Promise<Mailbox[]>{
  const properties=background?['id','name','role','totalEmails','unreadEmails']:['id','name','parentId','role','myRights','mailwomanSearchQuery','totalEmails','unreadEmails'];
  const methodCalls:JmapRequest['methodCalls']=[['Mailbox/get',{accountId:target.accountId,properties},'folders']];
  const result=background?await readWorkspaceJmap(target,{using:[CAP_CORE,CAP_MAIL],methodCalls},signal,false):await jmap(target,methodCalls,signal);
  if(background){
    const part=Array.isArray(result?.methodResponses)&&result.methodResponses.length===1?result.methodResponses[0]:undefined;
    if(!Array.isArray(part)||part[2]!=='folders'||!part[1]||typeof part[1]!=='object')throw new Error('Invalid mailbox status response');
    if(part[0]==='error'){
      const type=String(part[1]['type']),code=part[1]['code'];
      throw new ApiError(['forbidden','accountNotFound'].includes(type)?403:502,'Mailbox status request refused',{code:typeof code==='string'?code:type});
    }
    if(part[0]!=='Mailbox/get'||part[1]['accountId']!==target.accountId||!Array.isArray(part[1]['list']))throw new Error('Invalid mailbox status response');
  }
  return responseFor<{list:Mailbox[]}>(result,'folders').list;
}

export interface FolderStatus {id?:string;name:string;role:string|null;total:number|null;unread:number|null;selectedForNotifications?:boolean}
function validFolderStatus(folder:FolderStatus):boolean {
  const count=(value:unknown)=>value===null||typeof value==='number'&&Number.isSafeInteger(value)&&value>=0;
  return !!folder&&typeof folder.name==='string'&&(folder.role===null||typeof folder.role==='string')&&count(folder.total)&&count(folder.unread);
}
export async function probeWorkspaceMailbox(target:WorkspaceMailbox,signal:AbortSignal):Promise<FolderStatus[]>{
  const response=await apiFetch(withBase('/api/mail/status'),{mailboxTarget:target,method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({accountId:target.accountId}),credentials:'same-origin',redirect:'error',cache:'no-store',pace:'background',promptStepUp:false,signal});
  const status=await json<{accountId:string;upstream:boolean;folders?:FolderStatus[];notificationFolders?:{id:string;name:string}[]}>(response);
  if(status?.accountId!==target.accountId||typeof status.upstream!=='boolean')throw new Error('Invalid mailbox status response');
  const folders=status.upstream?status.folders:(await workspaceFolders(target,signal,true)).map(box=>{
    if(typeof box?.id!=='string')throw new Error('Invalid mailbox identifier');
    return {id:box.id,name:box.name,role:box.role,total:box.totalEmails,unread:box.unreadEmails};
  });
  if(!Array.isArray(folders)||!folders.every(validFolderStatus))throw new Error('Invalid folder status response');
  if(signal.aborted||!preferenceAccountIsCurrent(target.owner))throw new DOMException('Mailbox changed','AbortError');
  const selected=Array.isArray(status.notificationFolders)
    ?status.notificationFolders.filter(folder=>typeof folder?.id==='string'&&typeof folder.name==='string'):[];
  if(!selected.length)return folders;
  const keys=new Set(selected.map(folder=>status.upstream?folder.name:folder.id));
  return folders.map(folder=>keys.has(status.upstream?folder.name:folder.id??'')?{...folder,selectedForNotifications:true}:folder);
}

export type UnifiedRole='all'|'inbox'|'sent'|'drafts'|'archive'|'junk'|'trash';
export interface UnifiedRow {target:WorkspaceMailbox;email:Email;folderId?:string}
export async function workspaceMessages(target:WorkspaceMailbox,boxes:Mailbox[],role:UnifiedRole,search:string,position:number,signal:AbortSignal,order:MessageListOrder='newest',unreadOnly=false,allowedFolderIds?:readonly string[]):Promise<{rows:UnifiedRow[];next:number|null;total:number|null;unread:number|null}>{
  const accountId=target.accountId;
  const folder=role==='all'?undefined:boxes.find(box=>box.role===role);
  if(role!=='all'&&!folder)return {rows:[],next:null,total:0,unread:0};
  if(allowedFolderIds?.length===0)return {rows:[],next:null,total:0,unread:0};
  const limit=30;
  const baseFilter={...(folder?{inMailbox:folder.id}:{}),...(search?{text:search}:{}),...(unreadOnly?{notKeyword:'$seen'}:{})};
  if(folder&&allowedFolderIds&&!allowedFolderIds.includes(folder.id))return {rows:[],next:null,total:0,unread:0};
  // Positive membership preserves Gmail's multiple-label semantics: a message
  // in an included folder remains visible even when it also has another label.
  const included=role==='all'&&allowedFolderIds?boxes.filter(box=>box.mailwomanSearchQuery===undefined&&allowedFolderIds.includes(box.id)).map(box=>box.id):undefined;
  const restricted=included&&boxes.some(box=>box.mailwomanSearchQuery===undefined&&!included.includes(box.id));
  const filter={...baseFilter,...(restricted?{inMailboxes:included}:{})};
  const response=await jmap(target,[
    ['Email/query',{accountId,filter,position,limit,calculateTotal:true,sort:messageSort(order,'none')},'query'],
    ['Email/get',{accountId,'#ids':{resultOf:'query',name:'Email/query',path:'/ids'},properties:[...new Set([...listHeaderProperties(),'sentAt'])]},'rows'],
    ['Email/query',{accountId,filter:{...filter,notKeyword:'$seen'},limit:1,calculateTotal:true},'unread'],
  ],signal);
  const query=responseFor<{ids:string[];position:number;total?:number}>(response,'query');
  const count=response.methodResponses.find(part=>part[2]==='unread'&&part[0]==='Email/query')?.[1] as {total?:number}|undefined;
  const total=typeof query.total==='number'&&Number.isSafeInteger(query.total)&&query.total>=0?query.total:query.ids.length===0?query.position:null;
  const {list}=responseFor<{list:Email[]}>(response,'rows');
  return {
    rows:list.map(email=>({email,target,...(folder?{folderId:folder.id}:{})})),
    next:query.ids.length>0&&(total===null||query.position+query.ids.length<total)?query.position+query.ids.length:null,total,unread:typeof count?.total==='number'?count.total:null,
  };
}
export type WorkspaceAction='read'|'unread'|'flag'|'unflag'|'archive'|'trash'|'junk'|'move';
export async function updateWorkspaceMessages(target:WorkspaceMailbox,boxes:Mailbox[],emails:Email[],action:WorkspaceAction,signal:AbortSignal,destination?:string):Promise<string[]>{
 const keyword=['read','unread','flag','unflag'].includes(action);
 const folder=keyword?undefined:action==='move'?boxes.find(box=>box.id===destination):boxes.find(box=>box.role===action);
 if(!keyword&&(!folder||folder.mailwomanSearchQuery!==undefined||folder.myRights?.mayAddItems!==true))throw new Error('Destination unavailable');
 const update:Record<string,unknown>={};
 for(const email of emails){
  const source=boxes.filter(box=>email.mailboxIds[box.id]);
  if(!source.length||source.some(box=>keyword?(action==='read'||action==='unread'?box.myRights?.maySetSeen!==true:box.myRights?.maySetKeywords!==true):box.myRights?.mayRemoveItems!==true))continue;
  update[email.id]=keyword?{[`keywords/${action==='read'||action==='unread'?'$seen':'$flagged'}`]:action==='read'||action==='flag'?true:null}:{mailboxIds:{[folder!.id]:true}};
 }
 if(!Object.keys(update).length)return [];
 const response=await jmap(target,[['Email/set',{accountId:target.accountId,update},'update']],signal);
 const result=responseFor<{updated?:Record<string,unknown>}>(response,'update');
 return Object.keys(result.updated??{}).filter(id=>Object.hasOwn(update,id));
}

interface TransferFormats {engineMode:boolean;available:boolean;maxBytes:number}
export async function transferFormats(target:WorkspaceMailbox,signal:AbortSignal):Promise<TransferFormats>{
  return json(await request(target,'/api/import/formats',signal));
}
async function boundedMessage(response:Response,cap:number):Promise<Blob>{
  if(!response.ok||!response.body)throw new Error('Source export failed');
  const reader=response.body.getReader();
  const chunks:Uint8Array<ArrayBuffer>[]=[];
  let size=0;
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>cap)throw new Error('Message exceeds the destination import limit');
      chunks.push(new Uint8Array(value));
    }
  }catch(error){await reader.cancel().catch(()=>undefined);throw error;}
  finally{reader.releaseLock();}
  if(!size)throw new Error('Message export was empty');
  return new Blob(chunks,{type:'message/rfc822'});
}
async function sourceEmail(source:WorkspaceMailbox,emailId:string,signal:AbortSignal):Promise<{email:Email;state:string}>{
  const response=await jmap(source,[['Email/get',{accountId:source.accountId,ids:[emailId],properties:['id','blobId','keywords','mailboxIds']},'source']],signal);
  const {list,state}=responseFor<{list:Email[];state:string}>(response,'source');
  const email=list.find(row=>row.id===emailId);
  if(!email||!state)throw new Error('Source message unavailable');
  return {email,state};
}
export type TransferOutcome='copied'|'moved'|'import-unconfirmed'|'source-unconfirmed';
export async function transferWorkspaceMessage(input:{
  source:WorkspaceMailbox;target:WorkspaceMailbox;emailId:string;folderId:string;move:boolean;signal:AbortSignal;allowed:()=>boolean;
}):Promise<TransferOutcome>{
  const {source,target,emailId,folderId,move,signal,allowed}=input;
  const authorize=()=>{if(!allowed()||signal.aborted||!preferenceAccountIsCurrent(source.owner)||target.owner!==source.owner)throw new DOMException('Mailbox access changed','AbortError');};
  authorize();
  if(source.linkId===target.linkId||source.storageAuthority===target.storageAuthority)throw new Error('Choose a different account');
  const [{email},destination,formats]=await Promise.all([sourceEmail(source,emailId,signal),workspaceFolders(target,signal),transferFormats(target,signal)]);
  if(!formats.engineMode||!formats.available||!Number.isSafeInteger(formats.maxBytes)||formats.maxBytes<=0
    ||!destination.some(box=>box.id===folderId&&box.mailwomanSearchQuery===undefined&&box.myRights?.mayAddItems===true))throw new Error('Destination is unavailable');
  const originals=Object.keys(email.mailboxIds).filter(id=>email.mailboxIds[id]===true).sort();
  let trash:Mailbox|undefined;
  if(move){
    if(email.keywords?.['$draft']===true||!email.blobId||!originals.length)throw new Error('Source message cannot be moved');
    const boxes=await workspaceFolders(source,signal);
    trash=boxes.find(box=>box.role==='trash'&&box.myRights?.mayAddItems===true);
    if(!trash||originals.includes(trash.id)||originals.some(id=>!boxes.some(box=>box.id===id&&box.myRights?.mayRemoveItems===true)))throw new Error('Source cannot be moved to Trash');
  }
  const raw=await boundedMessage(await request(source,`/api/export/${encodeURIComponent(emailId)}?format=eml`,signal),Math.min(formats.maxBytes,64*1024*1024));
  authorize();
  try{
    const imported=await json<{imported:number;failed:number;total:number;mailboxId:string}>(await request(target,`/api/import/eml?mailboxId=${encodeURIComponent(folderId)}`,signal,{
      method:'POST',headers:{'content-type':'message/rfc822'},body:raw,
    }));
    if(imported.imported!==1||imported.failed!==0||imported.total!==1||imported.mailboxId!==folderId)return 'import-unconfirmed';
  }catch{return 'import-unconfirmed';}
  if(!move||!trash)return 'copied';
  try{
    authorize();
    const latest=await sourceEmail(source,emailId,signal);
    const locations=Object.keys(latest.email.mailboxIds).filter(id=>latest.email.mailboxIds[id]===true).sort();
    if(latest.email.blobId!==email.blobId||latest.email.keywords?.['$draft']===true||JSON.stringify(locations)!==JSON.stringify(originals))return 'source-unconfirmed';
    authorize();
    const response=await jmap(source,[['Email/set',{accountId:source.accountId,ifInState:latest.state,update:{[emailId]:{mailboxIds:{[trash.id]:true}}}},'move']],signal);
    const result=responseFor<{updated?:Record<string,unknown>}>(response,'move');
    if(!result.updated||!Object.hasOwn(result.updated,emailId))return 'source-unconfirmed';
    return 'moved';
  }catch{return 'source-unconfirmed';}
}

/** Read an inactive mailbox's policy without changing the active mailbox's
 * runtime notification preferences. */
export async function readWorkspaceNotifications(target:WorkspaceMailbox):Promise<import('../screens/Settings/types.ts').NotificationConfig>{
 // t52w: the active mailbox's policy was usually just read by the shell (App.tsx);
 // use that read instead of asking again.
 const account=preferenceAccount();
 if(target.current&&account&&preferenceAccountIsCurrent(target.owner)&&account.id===target.accountId&&account.storageAuthority===target.storageAuthority
   &&(activeLinkedMailbox()?.linkId??null)===target.linkId){
  const recent=recentNotifications(account,target.linkId,RECENT_NOTIFICATIONS_MS);
  // A failed shared read falls through to this mailbox's own request below.
  const config=recent?await recent.catch(()=>undefined):undefined;
  if(config){if(!preferenceAccountIsCurrent(target.owner))throw new DOMException('Mailbox changed','AbortError');return config;}
 }
 const response=await apiFetch(withBase('/api/account/notifications'),{mailboxTarget:target,credentials:'same-origin',cache:'no-store',redirect:'error',pace:'background'});
 const config=await json<import('../screens/Settings/types.ts').NotificationConfig>(response);
 if(!preferenceAccountIsCurrent(target.owner))throw new DOMException('Mailbox changed','AbortError');
 return config;
}
