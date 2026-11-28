import {createSignal} from 'solid-js';
import {observePreferenceAccount,preferenceAccountIsCurrent,type PreferenceAccount} from '../api/accountPreferenceLifecycle.ts';
interface SearchFeedback {owner:PreferenceAccount;query:string;kind:'warming'|'failed'}
const [feedback,setFeedback]=createSignal<SearchFeedback>();
observePreferenceAccount(()=>{const value=feedback();if(value&&!preferenceAccountIsCurrent(value.owner))setFeedback(undefined);});
export function clearMailSearchFeedback():void{setFeedback(undefined);}
export function reportMailSearchFailure(owner:PreferenceAccount,query:string,error:unknown):void{
 if(!preferenceAccountIsCurrent(owner))return;
 const warming=error!==null&&typeof error==='object'&&'code'in error&&error.code==='searchIndexWarming';
 setFeedback({owner,query,kind:warming?'warming':'failed'});
}
export function mailSearchFeedback(account:string|null,query:string):'warming'|'failed'|undefined{const value=feedback();return value&&value.owner.id===account&&value.query===query&&preferenceAccountIsCurrent(value.owner)?value.kind:undefined;}
