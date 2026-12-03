import {createSignal,onCleanup,Show,type JSX} from 'solid-js';
import {accountDraftApi,draftEditorState} from '../../api/accountDrafts.ts';
import {preferenceAccountIsCurrent,type PreferenceAccount} from '../../api/accountPreferenceLifecycle.ts';
import {featureOn} from '../../state/features.ts';
import {t} from '../../i18n';
import {mailFeature} from '../../state/mailFeatures.ts';
import {exportPolicy} from '../exportDialog/exportPlan.ts';
import {Icon} from '../Icon.tsx';
import {saveBlob} from '../properties/folderExport.ts';
import {toast} from '../toast/toast.ts';
import type {StoredDraft} from './drafts-store.ts';
import {emlFileName} from './insert/dropPolicy.ts';

export function draftDownloadAllowed():boolean{
 const policy=exportPolicy();
 return featureOn('export')&&mailFeature('allowDownload')&&policy.downloadEnabled&&policy.formats.includes('eml');
}

export function DownloadDraftAction(props:{
 owner:PreferenceAccount|null;
 disabled?:boolean;
 getDraft:()=>StoredDraft|null|Promise<StoredDraft|null>;
}):JSX.Element{
 const [busy,setBusy]=createSignal(false);
 const abort=new AbortController();
 onCleanup(()=>abort.abort());
 async function download(doc:Document):Promise<void>{
  const owner=props.owner;
  if(busy()||props.disabled||!owner?.storageAuthority||!preferenceAccountIsCurrent(owner))return;
  setBusy(true);
  try{
   const draft=await props.getDraft();
   if(!draft||abort.signal.aborted||draft.accountId!==owner.id||draft.storageAuthority!==owner.storageAuthority)return;
   const blob=await accountDraftApi(owner,abort.signal).exportMessage(draftEditorState(draft));
   if(!abort.signal.aborted&&preferenceAccountIsCurrent(owner)&&draftDownloadAllowed())saveBlob(blob,emlFileName(draft.subject),doc);
  }catch{
   if(!abort.signal.aborted&&preferenceAccountIsCurrent(owner))toast.error(t('mail-draft-download-failed'));
  }finally{setBusy(false);}
 }
 return <Show when={props.owner?.storageAuthority&&draftDownloadAllowed()}>
  <button type="button" class="btn btn--ghost" data-detached-local="" disabled={busy()||props.disabled} aria-busy={busy()} onClick={event=>void download(event.currentTarget.ownerDocument)}>
   <Icon name="download"/>{t(busy()?'mail-draft-downloading':'mail-draft-download')}
  </button>
 </Show>;
}
