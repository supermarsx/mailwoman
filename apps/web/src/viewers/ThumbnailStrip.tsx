import { createComputed,createMemo,createResource,createSignal,onCleanup,onMount, For, Show, type JSX } from 'solid-js';
import {filePreviewAllowed} from './filePreviewPreferences.ts';
import {attachmentThumbnailsEnabled} from './previewPreferences.ts';
import './viewers.css';
import { categoryOf, type TypeCategory } from './attachments.ts';
import { blobUrlToDataUrl } from './sandbox.ts';
import { createObjectUrlOwner } from './objectUrl.ts';
import { formatBytes, isolate, t } from '../i18n/index.ts';
import { settings as effectiveSettings } from '../api/settings.ts';
import { viewerKindFor } from '../contracts/viewer.ts';

/** The preview box `.mw-thumb__preview` reserves (viewers.css). Emitted as the
 *  `<img>`'s intrinsic `width`/`height` so the row has its final height before
 *  the blob decodes — `object-fit: contain` keeps the real aspect ratio. */
const THUMB_W = 96;
const THUMB_H = 60;

/** One attachment as the strip needs it (a subset of `AttachmentItem`). */
import { beginAttachmentDrag } from '../components/attachmentDrag.ts';

export interface StripItem {
  emailId?: string;
  blobId: string;
  name: string;
  mime: string;
  size: number;
}

export interface ThumbnailStripProps {
  items: StripItem[];
  density?: 'compact' | 'comfortable' | 'list';
  selectedBlobId?: string;
  onSelect?: (item: StripItem) => void;
  onContextMenu?: (item:StripItem,event:MouseEvent|KeyboardEvent)=>void;
  /** Resolve an image preview object URL; only called for `image/*` items. */
  resolveThumb?: (item: StripItem,signal?:AbortSignal) => Promise<string>;
  /** A small control beside each thumbnail (the bar's download button). It sits
   *  next to, never inside, the thumbnail's own button. `mode` decides when it shows. */
  renderAction?: (item: StripItem) => JSX.Element;
  actionMode?: 'always' | 'hover';
  /** Make each thumbnail draggable into a composer; carries the message and account it belongs to. */
  dragSource?: { accountId: string | null; emailId: string };
}

const ICON: Record<TypeCategory, string> = {
  image: 'IMG',
  pdf: 'PDF',
  audio: 'AUD',
  video: 'VID',
  text: 'TXT',
  message: 'MSG',
  document: 'DOC',
  spreadsheet: 'XLS',
  archive: 'ZIP',
  other: 'FILE',
};

function Thumb(props: {
  item: StripItem;
  drag?: { accountId: string | null; emailId: string } | undefined;
  selected: boolean;
  onSelect: ((item: StripItem) => void) | undefined;
  onContextMenu?: ((item:StripItem,event:MouseEvent|KeyboardEvent)=>void)|undefined;
  resolveThumb: ((item: StripItem,signal?:AbortSignal) => Promise<string>) | undefined;
}): JSX.Element {
  const category = (): TypeCategory => categoryOf(props.item.mime, props.item.name);
  // t53: a calendar file opens as an event card.
  const isEvent = (): boolean => viewerKindFor(props.item.mime, props.item.name) === 'calendar';
  const tooltip = (): string => {
    const settings = effectiveSettings();
    const {name, size, mime} = props.item;
    const lines: string[] = [];
    if (settings['attachments.bar.tooltip.showName']?.value !== false) lines.push(isolate(name));
    if (settings['attachments.bar.tooltip.showSize']?.value !== false) lines.push(t('reader-attachment-tooltip-size', {size: formatBytes(size)}));
    if (settings['attachments.bar.tooltip.showType']?.value !== false) {
      lines.push(t('reader-attachment-tooltip-type', {type: mime.split(';', 1)[0]?.trim() || t('mail-file-unknown')}));
    }
    return lines.join('\n') || 'off';
  };
  // One owner per thumb, so a thumb leaving the strip (or the whole strip
  // unmounting) revokes the Blob its preview pinned. A download that lands after
  // the thumb is gone is revoked on arrival by `adopt` (see objectUrl.ts).
  const urls = createObjectUrlOwner();
  let button:HTMLButtonElement|undefined,currentUrl:string|undefined,pending:AbortController|undefined,generation=0;
  const [visible,setVisible]=createSignal(typeof IntersectionObserver==='undefined'),[broken,setBroken]=createSignal(false);
  const enabled=()=>attachmentThumbnailsEnabled()&&filePreviewAllowed(props.item)&&category()==='image'&&props.resolveThumb!==undefined;
  const source=createMemo(()=>enabled()&&visible()?props.item:undefined);
  createComputed(()=>{source();generation++;pending?.abort();urls.release(currentUrl);currentUrl=undefined;setBroken(false);});
  onMount(()=>{if(typeof IntersectionObserver==='undefined'||!button)return;const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){setVisible(true);observer.disconnect();}},{rootMargin:'128px'});observer.observe(button);onCleanup(()=>observer.disconnect());});
  onCleanup(()=>{generation++;pending?.abort();});
  const [preview] = createResource(
    source,
    async (item) => {
      const captured=generation,request=new AbortController();pending=request;
      try{
        const url=urls.adopt(await props.resolveThumb!(item,request.signal));
        if(request.signal.aborted||captured!==generation||!enabled()){urls.release(url);return;}
        currentUrl=url;const result=item.mime.split(';')[0]?.trim().toLowerCase()==='image/svg+xml'?await blobUrlToDataUrl(url,item.mime):url;
        if(request.signal.aborted||captured!==generation||!enabled()){urls.release(url);return;}
        return result;
      }catch{return;}
    },
  );
  return (
    <button
      type="button"
      ref={button}
      class="mw-thumb"
      classList={{ 'mw-thumb--active': props.selected }}
      role="option"
      aria-selected={props.selected}
      aria-label={isEvent() ? `${t('common-open-event')}: ${props.item.name}` : props.item.name}
      data-tooltip={tooltip()}
      data-event={isEvent() ? '' : undefined}
      draggable={props.drag !== undefined}
      onDragStart={(e) => { if (props.drag) beginAttachmentDrag(e, { accountId: props.drag.accountId, emailId: props.drag.emailId, blobId: props.item.blobId, name: props.item.name, mime: props.item.mime, size: props.item.size }); }}
      onContextMenu={event=>props.onContextMenu?.(props.item,event)}
      onKeyDown={event=>{if(event.key==='ContextMenu'||event.shiftKey&&event.key==='F10')props.onContextMenu?.(props.item,event);}}
      onClick={() => props.onSelect?.(props.item)}
    >
      <span class="mw-thumb__preview" data-category={category()}>
        <Show when={enabled()&&!broken()&&!preview.loading ? preview() : undefined} fallback={<span class="mw-thumb__icon">{isEvent() ? 'ICS' : ICON[category()]}</span>}>
          {(url) => (
            <img
              class="mw-thumb__img"
              src={url()}
              alt=""
              loading="lazy"
              decoding="async"
              width={THUMB_W}
              height={THUMB_H}
              onError={()=>{setBroken(true);urls.release(currentUrl);currentUrl=undefined;}}
            />
          )}
        </Show>
      </span>
      <span class="mw-thumb__name">{props.item.name}</span>
      <Show when={isEvent()}><span class="mw-thumb__action">{t('common-open-event')}</span></Show>
    </button>
  );
}

/** Horizontal strip of a message's attachments (plan §2.4). */
export function ThumbnailStrip(props: ThumbnailStripProps): JSX.Element {
  return (
    <div class="mw-thumbs" data-density={props.density ?? 'comfortable'} role="listbox" aria-label={t('common-viewer-attachments')}>
      <For each={props.items}>
        {(item) => {
          const thumb = (
            <Thumb
              item={item}
              selected={item.blobId === props.selectedBlobId}
              onSelect={props.onSelect}
              onContextMenu={props.onContextMenu}
              resolveThumb={props.resolveThumb}
              drag={props.dragSource}
            />
          );
          return props.renderAction === undefined ? thumb : (
            <div class="mw-thumb-wrap" role="presentation" data-action-mode={props.actionMode ?? 'hover'}>
              {thumb}
              {props.renderAction(item)}
            </div>
          );
        }}
      </For>
    </div>
  );
}

export default ThumbnailStrip;
