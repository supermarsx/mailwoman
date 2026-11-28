import {listKey,markUnsubscribed} from '../../state/listSubscription.ts';
import {createConfiguredClient} from '../../api/transport.ts';
import {CAP_CORE,CAP_MAIL,type Email} from '../../api/jmap-types.ts';
import {responseFor} from '../../api/jmapWire.ts';
import {fetchMailHeaders} from '../../api/mailHeaders.ts';
import {unsubscribeMethods,mailingListId,listMailDraft,unsubscribeOneClick,type ListLink} from '../../api/mailingList.ts';
import {buildDownloadUrl} from '../../viewers/attachments.ts';
import {requestCompose} from '../../state/pendingCompose.ts';
import {autoTagContext,type ContextItem} from './types.ts';
import type {AppState} from '../../state/store.ts';
import {preferenceAccountIsCurrent,type PreferenceAccount} from '../../api/accountPreferenceLifecycle.ts';

/** Fetch through the owning mailbox; no model-provided URL or account selector. */
export async function readToolMessage(app:AppState,id:string,owner:PreferenceAccount,signal:AbortSignal,body=false):Promise<{email:Email;context:ContextItem}>{
 if(!preferenceAccountIsCurrent(owner)||app.accountId()!==owner.id)throw new Error('stale mailbox');
 const response=await createConfiguredClient().jmap({using:[CAP_CORE,CAP_MAIL],methodCalls:[['Email/get',{accountId:owner.id,ids:[id],properties:['id','subject','preview','from','mailboxIds','receivedAt','to','blobId',...(body?['textBody','bodyValues']:[])],fetchTextBodyValues:body,fetchHTMLBodyValues:false,maxBodyValueBytes:12000,mailwomanBodyUse:false},'assistant-read']]},{signal});
 const value=responseFor<{accountId:string;list:Email[]}>(response,'assistant-read');
 if(!preferenceAccountIsCurrent(owner)||signal.aborted||value.accountId!==owner.id||value.list.length!==1||value.list[0]!.id!==id)throw new Error('message unavailable');
 const email=value.list[0]!,text=body?(email.textBody??[]).map(part=>email.bodyValues?.[part.partId??'']?.value??'').join('\n').slice(0,12000):'';
 return {email,context:{...autoTagContext(owner.id,email.mailboxIds,email.subject,email.preview),text:JSON.stringify({id:email.id,sender:email.from,subject:email.subject,preview:email.preview,...(text?{body:text}:{})}).slice(0,16000)}};
}
export interface PreparedUnsubscribe {method:'one-click'|'draft'|'reader';link:ListLink;listId:string|null;sender:string}
export async function prepareUnsubscribe(app:AppState,id:string,owner:PreferenceAccount,signal:AbortSignal):Promise<PreparedUnsubscribe>{
 const {email}=await readToolMessage(app,id,owner,signal);
 const template=app.downloadUrl();if(!email.blobId||!template)throw new Error('unsubscribe headers unavailable');
 const raw=await fetchMailHeaders(buildDownloadUrl(template,{accountId:owner.id,blobId:email.blobId,name:'message.eml',mime:'message/rfc822'}),signal);
 if(!preferenceAccountIsCurrent(owner)||signal.aborted)throw new Error('stale mailbox');
 const methods=unsubscribeMethods(raw),identity={listId:mailingListId(raw),sender:email.from?.[0]?.email??''};
 if(methods.oneClick)return {method:'one-click',link:methods.oneClick,...identity};
 if(methods.mail)return {method:'draft',link:methods.mail,...identity};
 if(methods.web)return {method:'reader',link:methods.web,...identity};
 throw new Error('No supported unsubscribe method');
}
export async function unsubscribeToolMessage(app:AppState,id:string,owner:PreferenceAccount,signal:AbortSignal,expected:PreparedUnsubscribe):Promise<'one-click'|'draft'|'reader'>{
 const current=await prepareUnsubscribe(app,id,owner,signal);
 if(current.method!==expected.method||current.link.href!==expected.link.href)throw new Error('Unsubscribe destination changed');
 if(current.method==='one-click'){
  const result=await unsubscribeOneClick(current.link.href);if(!result.ok)throw new Error('unsubscribe refused');
  if(preferenceAccountIsCurrent(owner)){markUnsubscribed(listKey(owner.id,current.listId??current.sender),'one-click');}
  return 'one-click';
 }
 if(current.method==='draft'){const draft=listMailDraft(current.link);if(!draft)throw new Error('unsubscribe draft unavailable');requestCompose({mode:'new',...draft,cc:'',inReplyTo:[],references:[],quotesDecrypted:false,attachments:[]});return 'draft';}
 return 'reader';
}
