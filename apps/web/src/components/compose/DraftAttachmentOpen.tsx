import {Show,type JSX} from 'solid-js';
import {preferenceAccountIsCurrent,type PreferenceAccount} from '../../api/accountPreferenceLifecycle.ts';
import {isolate,t} from '../../i18n';
import {mailFeature} from '../../state/mailFeatures.ts';
import type {StripItem} from '../../viewers/ThumbnailStrip.tsx';
import {Icon} from '../Icon.tsx';
import * as a11y from '../mailA11y.css.ts';
import type {StoredAttachment} from './drafts-store.ts';

export interface DraftAttachmentHandlers {
 onOpenAttachment?:((item:StripItem)=>void)|undefined;
 onDownloadAttachment?:((item:StripItem)=>void)|undefined;
}

export function DraftAttachmentOpen(props:DraftAttachmentHandlers&{
 owner:PreferenceAccount|null;
 downloadUrl:string|null;
 file:StoredAttachment;
}):JSX.Element{
 const available=()=>props.owner&&preferenceAccountIsCurrent(props.owner)&&(props.file.blobId.startsWith('mw-local:')||props.downloadUrl);
 const item=():StripItem=>({blobId:props.file.blobId,name:props.file.name,size:props.file.size,mime:props.file.contentType??'application/octet-stream'});
 const previewLabel=()=>t('mail-draft-attachment-open',{name:isolate(props.file.name)});
 const downloadLabel=()=>t('mail-context-download-named',{name:isolate(props.file.name)});
 return <Show when={available()}>
  <Show when={props.onOpenAttachment}>
   <button type="button" class={`btn btn--ghost ${a11y.iconButton}`} aria-label={previewLabel()} data-tooltip={previewLabel()}
    onClick={()=>{if(available())props.onOpenAttachment?.(item());}}><Icon name="eye"/></button>
  </Show>
  <Show when={props.onDownloadAttachment&&mailFeature('allowDownload')}>
   <button type="button" class={`btn btn--ghost ${a11y.iconButton}`} aria-label={downloadLabel()} data-tooltip={downloadLabel()}
    onClick={()=>{if(available())props.onDownloadAttachment?.(item());}}><Icon name="download"/></button>
  </Show>
 </Show>;
}
