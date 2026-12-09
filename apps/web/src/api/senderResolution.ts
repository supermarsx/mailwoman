import {apiFetch} from './http.ts';
import {withBase} from './basePath.ts';
import {preferenceAccountIsCurrent,type PreferenceAccount} from './accountPreferenceLifecycle.ts';
import {isMailbox} from './jmap.ts';
import {t} from '../i18n/index.ts';

/** Resolve a sender against current server authority. */
export async function resolveSender(email:string,owner:PreferenceAccount|null,signal?:AbortSignal):Promise<{email:string;identityId:string|null}>{
 const value=email.trim();
 if(!isMailbox(value))throw new Error(t('mail-compose-from-invalid'));
 if(!owner?.storageAuthority||!preferenceAccountIsCurrent(owner))throw new Error(t('mail-compose-account-changed'));
 let response:Response;
 try {response=await apiFetch(withBase('/api/account/sender/resolve'),{method:'POST',headers:{'content-type':'application/json','x-mailwoman-account':owner.id,'x-mailwoman-storage-authority':owner.storageAuthority},body:JSON.stringify({email:value}),...(signal?{signal}:{})});}
 catch {throw new Error(t('mail-compose-from-unavailable'));}
 if(!preferenceAccountIsCurrent(owner))throw new Error(t('mail-compose-account-changed'));
 if(!response.ok)throw new Error(t(response.status===403?'mail-compose-from-refused':'mail-compose-from-unavailable'));
 const result:unknown=await response.json();
 if(!result||typeof result!=='object')throw new Error(t('mail-compose-from-unavailable'));
 const resolved=result as Record<string,unknown>;
 if(typeof resolved.email!=='string'||resolved.email!==value||(resolved.identityId!==null&&(typeof resolved.identityId!=='string'||!resolved.identityId)))throw new Error(t('mail-compose-from-unavailable'));
 return {email:resolved.email,identityId:resolved.identityId as string|null};
}
