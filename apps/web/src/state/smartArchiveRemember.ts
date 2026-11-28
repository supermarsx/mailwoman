import {apiFetch,type ApiRequestInit,type MailboxTarget} from '../api/http.ts';
import {withBase} from '../api/basePath.ts';
import {loadSettings} from '../api/settings.ts';
import {preferenceAccountIsCurrent,type PreferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import {readSmartArchiveRules,smartArchiveRulesError,type SmartArchiveRule} from './smartArchiveRules.ts';
const key='mail.smartArchive.rules';
const criteria=(rule:SmartArchiveRule)=>JSON.stringify([rule.accountId,rule.storageAuthority,rule.sender?.trim().toLowerCase()??'',rule.senderDomain?.trim().toLowerCase()??'',rule.subjectContains?.toLowerCase()??'',rule.bodyContains?.toLowerCase()??'']);
/** Captures the authenticated source, never the currently selected mailbox at
 * save time. Foreign-source writes do not overwrite the active settings map. */
export function createSmartArchiveRuleSaver(owner:PreferenceAccount,accountId:string,storageAuthority:string,target?:MailboxTarget,fetcher:typeof apiFetch=apiFetch):(rule:SmartArchiveRule)=>Promise<void>{
 const captured=target?Object.freeze({...target}):undefined;
 let pending:Promise<void>=Promise.resolve();
 const current=()=>{if(!preferenceAccountIsCurrent(owner)||!storageAuthority||captured&&(captured.accountId!==accountId||captured.storageAuthority!==storageAuthority||!preferenceAccountIsCurrent(captured.owner))||!captured&&(owner.id!==accountId||owner.storageAuthority!==storageAuthority))throw new Error('Smart Archive source changed');};
 async function save(rule:SmartArchiveRule):Promise<void>{
  current();if(rule.accountId!==accountId||rule.storageAuthority!==storageAuthority||smartArchiveRulesError([rule]))throw new Error('Smart Archive rule source changed');
  const init:ApiRequestInit={cache:'no-store',credentials:'same-origin',redirect:'error',...(captured?{mailboxTarget:captured}:{})};
  const response=await fetcher(withBase('/api/settings'),init);current();if(!response.ok)throw new Error('Smart Archive rules unavailable');
  const document=await response.json() as {settings?:Record<string,{value:unknown;locked?:boolean}>};current();const entry=document.settings?.[key];
  if(!entry||entry.locked||smartArchiveRulesError(entry.value))throw new Error('Smart Archive rules are locked or unavailable');
  const existing=readSmartArchiveRules(entry.value),signature=criteria(rule),previous=existing.find(value=>criteria(value)===signature);
  const next=[{...rule,...(previous?{id:previous.id}:{})},...existing.filter(value=>criteria(value)!==signature)];if(smartArchiveRulesError(next))throw new Error('Smart Archive rule limit reached');
  current();const written=await fetcher(withBase(`/api/settings/${key}`),{...init,method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({value:next})});current();if(!written.ok)throw new Error('Smart Archive rule save failed');
  if(owner.id===accountId&&owner.storageAuthority===storageAuthority){await loadSettings({refresh:true});current();}
 }
 return rule=>{const write=pending.catch(()=>undefined).then(()=>save(rule));pending=write;return write;};
}
