import {createSignal,onCleanup,type JSX} from 'solid-js';
import {accountDraftApi,DraftSaveError} from '../../api/accountDrafts.ts';
import {preferenceAccountIsCurrent,type PreferenceAccount} from '../../api/accountPreferenceLifecycle.ts';
import {t} from '../../i18n';
import {Icon} from '../Icon.tsx';
import {toast} from '../toast/toast.ts';
import {newDraftId,type StoredDraft} from './drafts-store.ts';
import {referencedCids} from './inlineImages.ts';

const MAX_BYTES=32*1024*1024;

export function ImportDraftAction(props:{owner:PreferenceAccount|null;disabled?:boolean;onImport:(draft:StoredDraft)=>void}):JSX.Element{
 const [busy,setBusy]=createSignal(false);
 const abort=new AbortController();
 onCleanup(()=>abort.abort());
 let picker!:HTMLInputElement;

 async function importFile(file:File):Promise<void>{
  const owner=props.owner;
  if(busy()||props.disabled||!owner?.storageAuthority||!preferenceAccountIsCurrent(owner))return;
  if(file.size>MAX_BYTES){toast.error(t('mail-draft-import-too-large'));return;}
  setBusy(true);
  try{
   const state=await accountDraftApi(owner,abort.signal).importMessage(file);
   if(state.bodyFormat==='html'){
    const {normalizeHtmlSource}=await import('./htmlSource.ts');
    const normalized=await normalizeHtmlSource(state.bodyHtml,new Set(state.inline.map(image=>image.cid)));
    state.bodyHtml=normalized.html;
    if(!state.bodyText)state.bodyText=normalized.text;
    const referenced=new Set(referencedCids(normalized.html));
    for(const image of state.inline){
     if(!referenced.has(image.cid))state.attachments.push({blobId:image.blobId,name:image.name,size:image.size,contentType:image.type});
    }
    state.inline=state.inline.filter(image=>referenced.has(image.cid));
    if(state.attachments.length>100)throw new DraftSaveError('invalidDraft');
   }
   if(!abort.signal.aborted&&preferenceAccountIsCurrent(owner)){
    props.onImport({...state,id:newDraftId(),accountId:owner.id,storageAuthority:owner.storageAuthority,savedAt:Date.now()});
   }
  }catch(error){
   if(!abort.signal.aborted&&preferenceAccountIsCurrent(owner))toast.error(t(error instanceof DraftSaveError&&error.code==='draftImportTooLarge'?'mail-draft-import-too-large':'mail-draft-import-failed'));
  }finally{setBusy(false);}
 }

 return <>
  <input type="file" accept=".eml,message/rfc822" data-detached-local="" hidden ref={picker} onChange={event=>{
   const file=event.currentTarget.files?.[0];
   event.currentTarget.value='';
   if(file)void importFile(file);
  }}/>
  <button type="button" class="btn btn--ghost" data-detached-local="" disabled={busy()||props.disabled} aria-busy={busy()} onClick={()=>picker.click()}>
   <Icon name="transfer"/>{t(busy()?'mail-draft-importing':'mail-draft-import')}
  </button>
 </>;
}
