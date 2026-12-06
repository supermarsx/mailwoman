import {Show,type JSX} from 'solid-js';
import {AttachmentDetailsButton,type AttachmentDetails} from './AttachmentDetails.tsx';
import {ViewerToolbar,downloadPreview,type ViewerToolAction} from './ViewerToolbar.tsx';
import {Icon} from '../components/Icon.tsx';
import {attachmentActionStyle} from './previewPreferences.ts';
import {t} from '../i18n';
import {apiFetch} from '../api/http.ts';

/**
 * The details the dialog gets. When the caller gave neither a checksum, the
 * bytes, nor its own `load`, the checksum block may fetch the bytes from `url`
 * — the address the Download button of this toolbar uses — and only while that
 * button is offered (`canDownload`: policy allowed, warning acknowledged,
 * downloads enabled). The request is the user's download request, so over the
 * network it is sent only after the user presses "Download and calculate"; an
 * object URL (`blob:`, bytes this page already holds) follows the automatic
 * size limit. Nothing here decides whether the file may be shown or saved.
 */
export function detailsWithLoad(details:AttachmentDetails,url:string,canDownload:boolean):AttachmentDetails{
 if(!canDownload||details.digest||details.blob||details.load)return details;
 const local=url.startsWith('blob:');
 if(!local&&!/^(https?:|\/)/i.test(url))return details;
 return {...details,autoLoad:local,load:async signal=>{
  const response=await apiFetch(url,{signal});
  if(!response.ok)throw new Error(`HTTP ${response.status}`);
  return response.blob();
 }};
}
export function AttachmentPreviewActions(props:{url:string;name:string;canDownload:boolean;runDownload?:(()=>void)|undefined;details?:AttachmentDetails|undefined}):JSX.Element{
 const actions=(open?:()=>void):ViewerToolAction[]=>[
  ...(props.canDownload?[{id:'download',label:t('common-message-preview-download'),icon:'download' as const,run:props.runDownload??(()=>downloadPreview(props.url,props.name)),...(!props.runDownload?{render:()=> <a class="btn btn--ghost attachment-tab__download" rel="noopener" href={props.url} download={props.name.replace(/[\\/]/g,'_')} aria-label={t('common-message-preview-download')} title={t('common-message-preview-download')}><Show when={attachmentActionStyle()!=='labels'}><Icon name="download"/></Show><Show when={attachmentActionStyle()!=='icons'}><span>{t('common-message-preview-download')}</span></Show></a>}: {})}]:[]),
  ...(open?[{id:'details',label:t('mail-file-details-button'),icon:'info' as const,testId:'attachment-details-button',run:open}]:[])];
 return <Show when={props.details} fallback={<ViewerToolbar general scope={props.url} actions={actions()}/>}><AttachmentDetailsButton details={detailsWithLoad(props.details!,props.url,props.canDownload)} renderTrigger={open=><ViewerToolbar general scope={props.url} actions={actions(open)}/>}/></Show>;
}
