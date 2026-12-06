import {formatDateTime as regionalDateTime} from '../i18n/format.ts';
// The "File details" button of an attachment tab and the dialog it opens: file
// name, type, size, what the open viewer learned about the document (a PDF's
// pages, producer, creation date, whether a password was asked for) and the
// SHA-256 checksum block (files/hash/ChecksumSection.tsx: calculated when the
// dialog is open, with progress, copy and compare). One component for every
// attachment viewer, so images, text, PDFs, audio and the rest show the same
// facts the same way instead of an inline block under the title.
//
// The checksum block is loaded with the dialog, not with the viewer: nothing
// about the checksum is on the path to opening or painting an attachment.
import { createSignal, createUniqueId, lazy, Show, Suspense, type JSX } from 'solid-js';
import { Icon } from '../components/Icon.tsx';
import { SecurityPopup } from '../components/SecurityPanel.tsx';
import { formatNumber, loadCatalog, t } from '../i18n';
import { formatSize } from './attachments.ts';
import type { AttachmentDetails } from './attachmentDetails.ts';
import {attachmentActionStyle} from './previewPreferences.ts';

const ChecksumSection = lazy(() => import('../files/hash/ChecksumSection.tsx'));

export type { AttachmentDetails } from './attachmentDetails.ts';

export function AttachmentDetailsButton(props: { details: AttachmentDetails;renderTrigger?:(open:()=>void)=>JSX.Element }): JSX.Element {
  const [open, setOpen] = createSignal(false);
  const id = createUniqueId();
  void loadCatalog('file-hash');
  let button: HTMLButtonElement | undefined;
  const close = (): void => { setOpen(false); button?.focus(); };
  return <>
    <Show when={props.renderTrigger} fallback={<button type="button" ref={button} class="btn btn--ghost attachment-details__button" aria-haspopup="dialog" aria-expanded={open()} aria-controls={open() ? id : undefined}
      title={t('file-hash-details-tooltip')} aria-label={t('mail-file-details-button')} data-testid="attachment-details-button" onClick={() => setOpen(true)}>
      <Show when={attachmentActionStyle()!=='labels'}><Icon name="info"/></Show><Show when={attachmentActionStyle()!=='icons'}><span>{t('mail-file-details-button')}</span></Show>
    </button>}>{render=>render()(()=>setOpen(true))}</Show>
    <Show when={open()}><DetailsDialog id={id} details={props.details} onClose={close}/></Show>
  </>;
}

function DetailsDialog(props: { id: string; details: AttachmentDetails; onClose: () => void }): JSX.Element {
  const [status, setStatus] = createSignal('');
  const d = (): AttachmentDetails => props.details;
  async function copy(text: string): Promise<void> {
    try { await navigator.clipboard.writeText(text); setStatus(t('mail-file-copied')); } catch { setStatus(t('mail-file-copy-failed')); }
  }
  const row = (label: string, value: JSX.Element, copyText?: string, copyLabel?: string): JSX.Element => <>
    <dt>{label}</dt>
    <dd>{value}<Show when={copyText !== undefined}><button type="button" class="attachment-details__copy" aria-label={copyLabel} title={copyLabel} onClick={() => void copy(copyText!)}><Icon name="copy"/></button></Show></dd>
  </>;
  const extra = (): NonNullable<AttachmentDetails['extra']> => d().extra ?? {};
  const created = (): string | undefined => { const iso = extra().created; return iso === undefined ? undefined : regionalDateTime(iso); };
  return <SecurityPopup id={props.id} labelledBy={`${props.id}-title`} title={t('file-hash-details-title')} onClose={props.onClose}>
    <div class="attachment-details" data-testid="attachment-details">
      <dl class="attachment-details__list">
        {row(t('mail-file-name'), <span class="attachment-details__name">{d().name}</span>, d().name, t('mail-file-copy-name'))}
        {row(t('mail-file-type'), d().type)}
        {row(t('mail-file-extension'), d().extension || '—')}
        {row('MIME', d().mime || 'application/octet-stream')}
        {row(t('mail-file-detected'), d().detected || t('mail-file-unknown'))}
        {row(t('mail-file-size'), `${formatSize(d().size)} (${t('mail-file-size-bytes', { count: formatNumber(d().size) })})`)}
        <Show when={extra().pages !== undefined}>{row(t('mail-file-pages'), formatNumber(extra().pages!))}</Show>
        <Show when={extra().pdfVersion}>{row(t('mail-file-pdf-version'), extra().pdfVersion!)}</Show>
        <Show when={extra().producer}>{row(t('mail-file-producer'), extra().producer!)}</Show>
        <Show when={extra().creator}>{row(t('mail-file-creator'), extra().creator!)}</Show>
        <Show when={created()}>{row(t('mail-file-created'), created()!)}</Show>
        <Show when={extra().passwordRequired !== undefined}>{row(t('mail-file-encryption'), extra().passwordRequired ? t('mail-file-encryption-password') : t('mail-file-encryption-none'))}</Show>
      </dl>
      <Suspense>
        <ChecksumSection size={d().size} digest={d().digest} blob={d().blob} load={d().load} autoLoad={d().autoLoad} cacheKey={d().cacheKey} headingLevel={4}/>
      </Suspense>
      <p class="attachment-details__status" role="status" aria-live="polite">{status()}</p>
    </div>
  </SecurityPopup>;
}
