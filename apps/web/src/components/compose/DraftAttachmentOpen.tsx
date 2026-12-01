import {createResource,createSignal,onCleanup,onMount,Show,type JSX} from 'solid-js';
import {attachmentDecision,attachmentPolicyUrl,loadAttachmentPolicy} from '../../api/attachmentPolicy.ts';
import {observePreferenceAccount,preferenceAccountIsCurrent,type PreferenceAccount} from '../../api/accountPreferenceLifecycle.ts';
import {isolate,t} from '../../i18n';
import {offlineServerBase} from '../../offline/cacheScope.ts';
import {readLocalFile} from '../../offline/localFiles.ts';
import {mailFeature} from '../../state/mailFeatures.ts';
import {AttachmentViewer} from '../../viewers/AttachmentViewer.tsx';
import {buildDownloadUrl,fetchObjectUrl} from '../../viewers/attachments.ts';
import {createObjectUrlOwner} from '../../viewers/objectUrl.ts';
import {Icon} from '../Icon.tsx';
import {MessageLoading} from '../MessageLoading.tsx';
import {saveBlob} from '../properties/folderExport.ts';
import {toast} from '../toast/toast.ts';
import type {StoredAttachment} from './drafts-store.ts';

type Props={
 owner:PreferenceAccount|null;
 downloadUrl:string|null;
 file:StoredAttachment;
};

export function DraftAttachmentOpen(props:Props):JSX.Element{
 const [opened,setOpened]=createSignal<PreferenceAccount|null>(null);
 const available=()=>props.owner&&preferenceAccountIsCurrent(props.owner)&&(props.file.blobId.startsWith('mw-local:')||props.downloadUrl);
 return <Show when={available()}>
  <button type="button" class="btn btn--ghost" aria-label={t('mail-draft-attachment-open',{name:isolate(props.file.name)})} onClick={()=>setOpened(props.owner)}>
   <Icon name="file"/>{t('common-open')}
  </button>
  <Show when={opened()&&preferenceAccountIsCurrent(opened()!)&&opened()===props.owner}>
   <DraftAttachmentDialog {...props} close={()=>setOpened(null)}/>
  </Show>
 </Show>;
}

function DraftAttachmentDialog(props:Props&{close:()=>void}):JSX.Element{
 const abort=new AbortController(),urls=createObjectUrlOwner();
 let dialog!:HTMLDialogElement;
 onMount(()=>{
  const owner=props.owner;
  if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
  onCleanup(observePreferenceAccount(current=>{if(current!==owner)props.close();}));
 });
 onCleanup(()=>{abort.abort();if(dialog.open&&dialog.close)dialog.close();});
 const [ack,setAck]=createSignal(false);
 const [policy,{refetch:retryPolicy}]=createResource(loadAttachmentPolicy);
 const mime=()=>props.file.contentType??'application/octet-stream';
 const decision=()=>policy.state==='ready'?attachmentDecision(policy()!,{...props.file,mime:mime()}):undefined;
 const canFetch=()=>decision()?.allowed&&(!decision()?.warning||ack());
 const local=()=>props.file.blobId.startsWith('mw-local:');
 function fileUrl(preview:boolean):string{
  return local()?props.file.blobId:attachmentPolicyUrl(buildDownloadUrl(props.downloadUrl!,{
   accountId:props.owner!.id,blobId:props.file.blobId,name:props.file.name,mime:mime(),
  }),undefined,preview,ack(),!preview);
 }
 const [preview,{refetch:retryPreview}]=createResource(
  ()=>canFetch()&&decision()?.preview?fileUrl(true):false,
  async url=>urls.adopt(await fetchObjectUrl(url,abort.signal)),
 );
 const [saving,setSaving]=createSignal(false);
 async function saveLocal():Promise<void>{
  if(saving()||!canFetch()||!mailFeature('allowDownload'))return;
  setSaving(true);
  const owner=props.owner!;
  try{
   const blob=await readLocalFile({accountId:owner.id,storageAuthority:owner.storageAuthority!,base:offlineServerBase()},props.file.blobId);
   if(!blob)throw new Error('Local attachment unavailable');
   if(preferenceAccountIsCurrent(owner)&&!abort.signal.aborted)saveBlob(blob,props.file.name.replace(/[\\/]/g,'_'));
  }catch{if(!abort.signal.aborted)toast.error(t('mail-attachment-download-failed'));}
  finally{setSaving(false);}
 }
 return <dialog ref={dialog} class="attachment-modal" style={{width:'88%',height:'88%',margin:0}} aria-label={t('mail-attachment-open',{name:isolate(props.file.name)})}
  onCancel={event=>{event.preventDefault();props.close();}}>
  <div class="attachment-modal__bar">
   <span class="attachment-modal__name" title={props.file.name}>{props.file.name}</span>
   <Show when={canFetch()&&mailFeature('allowDownload')}>
    <Show when={local()} fallback={<a class="btn btn--ghost" href={fileUrl(false)} download={props.file.name.replace(/[\\/]/g,'_')}><Icon name="download"/>{t('common-viewer-download')}</a>}>
     <button type="button" class="btn btn--ghost" disabled={saving()} onClick={()=>void saveLocal()}><Icon name="download"/>{t('common-viewer-download')}</button>
    </Show>
   </Show>
   <button type="button" class="btn btn--ghost" aria-label={t('mail-attachment-close')} onClick={props.close}><Icon name="close"/></button>
  </div>
  <Show when={policy.loading}><MessageLoading/></Show>
  <Show when={policy.error}><p role="alert">{t('mail-attachment-policy-unavailable')}</p><button type="button" class="btn" onClick={()=>void retryPolicy()}>{t('common-retry')}</button></Show>
  <Show when={decision()?.allowed===false}><p role="alert">{t('mail-attachment-policy-blocked')}</p></Show>
  <Show when={decision()?.warning&&!ack()}><p role="alert">{t('mail-attachment-policy-warning')}</p><button type="button" class="btn" onClick={()=>setAck(true)}>{t('mail-attachment-policy-acknowledge')}</button></Show>
  <Show when={canFetch()}>
   <Show when={!decision()?.preview}><p>{t('mail-attachment-policy-no-preview')}</p></Show>
   <Show when={preview.loading}><MessageLoading/></Show>
   <Show when={preview.error}><p role="alert">{t('mail-attachment-failed')}</p><button type="button" class="btn" onClick={()=>void retryPreview()}>{t('common-retry')}</button></Show>
   <Show when={preview.state==='ready'&&preview()}>{url=><AttachmentViewer part={{partId:null,blobId:props.file.blobId,size:props.file.size,type:mime()}} blobUrl={url()} mime={mime()} name={props.file.name}/>}</Show>
  </Show>
 </dialog>;
}
