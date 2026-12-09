import {useFileRibbon} from '../components/CommandRibbonContext.tsx';
import {MessageLoading} from '../components/MessageLoading.tsx';
import { createResource, createSignal, For, lazy, Show, Suspense, onCleanup, type JSX } from 'solid-js';
import { apiFetch } from '../api/http.ts';
import { attachmentDecision, attachmentPolicyUrl, loadAttachmentPolicy } from '../api/attachmentPolicy.ts';
import { Icon } from '../components/Icon.tsx';
import { AttachmentViewer } from './AttachmentViewer.tsx';
import {AttachmentPreviewActions} from './AttachmentPreviewActions.tsx';
import type { ViewerDetails } from '../contracts/viewer.ts';
import { inspectFile } from './fileInfo.ts';
import type { StripItem } from './ThumbnailStrip.tsx';
import { t } from '../i18n';
import { mailFeature } from '../state/mailFeatures.ts';
import './attachment-tab.css';
import {attachmentActionStyle} from './previewPreferences.ts';
import {readLocalAttachment} from './attachments.ts';
import {saveBlob} from '../components/properties/folderExport.ts';
import {toast} from '../components/toast/toast.ts';

const LocalPimDocumentViewer = lazy(() => import('./LocalPimDocumentViewer.tsx'));

export interface AttachmentTabItem extends StripItem { downloadUrl: string; localFile?: File }
export function AttachmentTab(props: { item: AttachmentTabItem }): JSX.Element {
  const [policy]=createResource(loadAttachmentPolicy);
  const [acknowledged,setAcknowledged]=createSignal(false);
  const decision=()=>policy.state==='ready'?attachmentDecision(policy()!,props.item):undefined;
  const permitted=()=>decision()?.allowed && (!decision()?.warning || acknowledged());
  const local=()=>!!props.item.localFile||props.item.blobId.startsWith('mw-local:');
  const download=()=>local()?props.item.blobId:attachmentPolicyUrl(props.item.downloadUrl,props.item.emailId,false,acknowledged(),true);
  const abort = new AbortController();
  let objectUrl: string | undefined;
  onCleanup(() => { abort.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); });
  async function fetchPreview():Promise<Blob>{
    if(props.item.localFile)return props.item.localFile;
    if(local())return readLocalAttachment(props.item.blobId,abort.signal);
    const response=await apiFetch(attachmentPolicyUrl(props.item.downloadUrl,props.item.emailId,true,acknowledged()),{signal:abort.signal});
    if(!response.ok)throw new Error(t('mail-attachment-failed'));
    return response.blob();
  }
  async function downloadLocal():Promise<void>{
    if(!permitted()||!mailFeature('allowDownload'))return;
    try {
      const blob=props.item.localFile??await readLocalAttachment(props.item.blobId,abort.signal);
      if(permitted()&&mailFeature('allowDownload'))saveBlob(blob,props.item.name.replace(/[\\/]/g,'_'));
    } catch { if(!abort.signal.aborted)toast.error(t('mail-attachment-download-failed')); }
  }
  const [file, { refetch }] = createResource(() => permitted() && decision()?.preview, async () => {
    const blob = await fetchPreview();
    const header = new Uint8Array(await blob.slice(0, 64).arrayBuffer());
    const info = inspectFile(props.item.name, props.item.mime, header);
    // WebCrypto hashes in memory; retain a fixed cap rather than doubling an
    // arbitrarily large media allocation just to populate the details panel.
    const digest = blob.size <= 64 * 1024 * 1024 && globalThis.crypto?.subtle
      ? [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].map(byte => byte.toString(16).padStart(2, '0')).join('') : null;
    abort.signal.throwIfAborted();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(blob);
    return { url: objectUrl, size: blob.size, digest, info };
  });
  const ready = () => file.state === 'ready' ? file.latest : undefined;
  const declared = () => inspectFile(props.item.name, props.item.mime);
  const centralized=useFileRibbon(()=>props.item.name,()=>declared().icon);
  // What the open viewer reports about the document itself (a PDF's pages, producer...).
  const [extra, setExtra] = createSignal<ViewerDetails>();
  return <section class="attachment-tab" aria-label={props.item.name}>
    <header class="attachment-tab__header" hidden={centralized()}><Icon name={declared().icon}/><h2 title={props.item.name}>{props.item.name}</h2>
      <div class="attachment-tab__actions" data-action-style={attachmentActionStyle()}><AttachmentPreviewActions url={ready()?.url??download()} name={props.item.name} canDownload={!!permitted()&&mailFeature('allowDownload')} runDownload={local()&&!ready()?()=>void downloadLocal():undefined} details={ready()?{name:props.item.name,mime:props.item.mime||'application/octet-stream',size:ready()!.size,digest:ready()!.digest,type:ready()!.info.description,extension:ready()!.info.extension,detected:ready()!.info.detected,extra:extra()}:undefined}/></div>
    </header>
    <Show when={policy.loading}><MessageLoading/></Show>
    <Show when={policy.error}><p role="alert">{t('mail-attachment-policy-unavailable')}</p></Show>
    <Show when={decision() && !decision()!.allowed}><p role="alert">{t('mail-attachment-policy-blocked')}</p></Show>
    <Show when={decision()?.warning && !acknowledged()}><p role="alert">{t('mail-attachment-policy-warning')}</p><button class="btn" onClick={()=>setAcknowledged(true)}>{t('mail-attachment-policy-acknowledge')}</button></Show>
    <Show when={permitted() && !decision()?.preview}><p>{t('mail-attachment-policy-no-preview')}</p></Show>
    <Show when={file.loading}><MessageLoading/></Show>
    <Show when={file.state === 'errored'}><p role="alert">{t('mail-attachment-failed')}</p><button class="btn" onClick={() => void refetch()}>{t('common-retry')}</button></Show>
    <Show when={ready()}>{loaded => <>
      <For each={loaded().info.warnings}>{warning => <p class="attachment-tab__warning" role="status"><Icon name="alert"/>{t(`mail-file-warning-${warning}`)}</p>}</For>
      <Show when={!loaded().info.blockPreview} fallback={<p>{t('mail-file-preview-blocked')}</p>}>
        <div class="attachment-tab__viewer">
          {(() => {
            const preview = () => <AttachmentViewer part={{ partId: null, blobId: props.item.blobId, size: loaded().size, type: props.item.mime }} blobUrl={loaded().url} mime={props.item.mime} name={props.item.name} onDetails={setExtra}/>;
            const localFile = props.item.localFile;
            return localFile && ['text/calendar','text/vcard'].includes(localFile.type)
              ? <Suspense fallback={<MessageLoading/>}><LocalPimDocumentViewer file={localFile} fallback={preview()}/></Suspense>
              : preview();
          })()}
        </div>
      </Show>
    </>}</Show>
  </section>;
}
