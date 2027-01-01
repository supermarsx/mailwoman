import {apiFetch} from './http.ts';
import {withBase} from './basePath.ts';
import {preferenceAccountIsCurrent,type PreferenceAccount} from './accountPreferenceLifecycle.ts';
import {isMailbox} from './jmap.ts';
import {loadCatalog,t} from '../i18n/index.ts';

interface ResolvedSender {
 email:string;
 identityId:string|null;
 authority?:'verified'|'upstream';
}

// Native outbox replay may run before the mail UI mounts. Load translations
// only on failure, before the queue persists the message for later display.
async function senderError(message:()=>string):Promise<Error>{
 try {await loadCatalog('mail');} catch {return new Error(t('common-error-network'));}
 return new Error(message());
}

/** Prepare a mailbox-scoped From choice. An upstream result leaves authorization to submission. */
export async function resolveSender(email:string,owner:PreferenceAccount|null,signal?:AbortSignal):Promise<ResolvedSender>{
 const value=email.trim();
 if(!isMailbox(value))throw await senderError(() => t('mail-compose-from-invalid'));
 if(!owner?.storageAuthority||!preferenceAccountIsCurrent(owner))throw await senderError(() => t('mail-compose-account-changed'));
 let response:Response;
 try {response=await apiFetch(withBase('/api/account/sender/resolve'),{method:'POST',headers:{'content-type':'application/json','x-mailwoman-account':owner.id,'x-mailwoman-storage-authority':owner.storageAuthority},body:JSON.stringify({email:value}),...(signal?{signal}:{})});}
 catch {throw await senderError(() => t('mail-compose-from-unavailable'));}
 const result:unknown=await response.json().catch(()=>null);
 if(!preferenceAccountIsCurrent(owner))throw await senderError(() => t('mail-compose-account-changed'));
 const resolved=result&&typeof result==='object'?result as Record<string,unknown>:{};
 if(!response.ok){
  if(resolved.code==='accountChanged')throw await senderError(() => t('mail-compose-account-changed'));
  throw await senderError(() => t(response.status===403&&resolved.code==='forbiddenFrom'?'mail-compose-from-refused':'mail-compose-from-unavailable'));
 }
 if(typeof resolved.email!=='string'||resolved.email!==value||(resolved.identityId!==null&&(typeof resolved.identityId!=='string'||!resolved.identityId)))throw await senderError(() => t('mail-compose-from-unavailable'));
 const authority=resolved.authority;
 if((authority!==undefined&&authority!=='verified'&&authority!=='upstream')||(authority==='upstream'&&resolved.identityId!==null))throw await senderError(() => t('mail-compose-from-unavailable'));
 return {email:resolved.email,identityId:resolved.identityId,...(authority===undefined?{}:{authority})};
}
