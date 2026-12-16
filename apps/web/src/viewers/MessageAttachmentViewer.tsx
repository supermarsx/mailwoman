import { createResource, createSignal, For, Show, onCleanup, type JSX } from 'solid-js';
import type { ViewerProps } from '../contracts/viewer.ts';
import { apiFetch } from '../api/http.ts';
import { transportBase } from '../api/transport.ts';
import { preferenceAccount, preferenceAccountIsCurrent } from '../api/accountPreferenceLifecycle.ts';
import { Icon } from '../components/Icon.tsx';
import { MessageLoading } from '../components/MessageLoading.tsx';
import { formatBytes, formatDateTime, isolate, loadCatalog, t } from '../i18n';
import { mailFeature } from '../state/mailFeatures.ts';
import { displayText, leetspeakEnabled } from '../i18n/presentation.ts';
import { AttachmentViewer } from './AttachmentViewer.tsx';
import { filePreviewAllowed, previewToolPlacement } from './filePreviewPreferences.ts';
import { inspectFile } from './fileInfo.ts';
import { leetspeakHtml } from './leetspeak.ts';
import { createObjectUrlOwner } from './objectUrl.ts';
import { bodyFrameDoc, SANDBOX_TOKENS } from './sandbox.ts';
import { downloadPreview } from './ViewerToolbar.tsx';
import './attached-message.css';

void loadCatalog('privacy');
void loadCatalog('mail');

interface ExtractedFile { name: string; mime: string; size: number; dataBase64: string; kind: 'file' | 'message' }
interface Preview { format: 'eml' | 'tnef' | 'msg'; subject?: string; from?: string; to?: string; date?: string; text?: string; html?: string; attachments: ExtractedFile[]; warnings: string[] }
const MAX_BYTES = 4 * 1024 * 1024;
const MAX_BASE64 = Math.ceil(MAX_BYTES / 3) * 4;

function fileBytes(file: ExtractedFile): Uint8Array<ArrayBuffer> {
  if (!Number.isSafeInteger(file.size) || file.size < 0 || file.size > MAX_BYTES || file.dataBase64.length > MAX_BASE64) throw new Error('Invalid attachment size');
  const binary = atob(file.dataBase64);
  if (binary.length !== file.size) throw new Error('Attachment size mismatch');
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

function HeaderField(props: { label: string; value?: string | undefined }): JSX.Element {
  return <Show when={props.value}><dt>{props.label}</dt><dd><bdi>{props.value}</bdi></dd></Show>;
}

export function MessageAttachmentViewer(props: ViewerProps): JSX.Element {
  const urls = createObjectUrlOwner();
  const [failure, setFailure] = createSignal('');
  const [fileFailure, setFileFailure] = createSignal(false);
  const [showText, setShowText] = createSignal(false);
  const [opened, setOpened] = createSignal<{ file: ExtractedFile; url: string; trigger: HTMLButtonElement }>();
  let backButton: HTMLButtonElement | undefined;
  let activeRequest: AbortController | undefined;
  onCleanup(() => activeRequest?.abort());
  const canDownload = () => mailFeature('allowDownload') && previewToolPlacement('download') !== 'hidden';

  const [preview, { refetch }] = createResource(() => props.blobUrl, async url => {
    activeRequest?.abort();
    const request = new AbortController();
    activeRequest = request;
    const owner = preferenceAccount();
    const assertCurrent = () => {
      request.signal.throwIfAborted();
      if (owner && !preferenceAccountIsCurrent(owner)) throw new DOMException('Mailbox changed', 'AbortError');
    };
    setFailure('');
    setShowText(false);
    setFileFailure(false);
    urls.release(opened()?.url);
    setOpened(undefined);
    try {
      if (props.part.size > MAX_BYTES) throw new Error(t('common-message-preview-too-large'));
      const source = await apiFetch(url, { signal: request.signal });
      if (!source.ok) throw new Error(t('common-message-preview-failed'));
      const bytes = new Uint8Array(await source.arrayBuffer());
      assertCurrent();
      if (bytes.length > MAX_BYTES) throw new Error(t('common-message-preview-too-large'));
      let binary = '';
      for (let index = 0; index < bytes.length; index += 8192) binary += String.fromCharCode(...bytes.subarray(index, index + 8192));
      const post = (path: string, body: unknown) => apiFetch(transportBase() + path, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: request.signal,
      });
      if (props.mime.split(';')[0]?.trim().toLowerCase() === 'application/vnd.ms-outlook' || /\.msg$/i.test(props.name)) {
        const reply = await post('/api/import/oft', { contentBase64: btoa(binary) });
        if (!reply.ok) throw new Error(t('common-message-preview-failed'));
        const content = await reply.json() as { html?: unknown; subject?: unknown };
        assertCurrent();
        if (typeof content.html !== 'string') throw new Error(t('common-message-preview-failed'));
        return {format:'msg',html:content.html,...(typeof content.subject === 'string' ? {subject:content.subject} : {}),attachments:[],warnings:[]} satisfies Preview;
      }
      const format = /tnef/i.test(props.mime) || /winmail\.dat$/i.test(props.name) ? 'tnef' : 'eml';
      const response = await post('/api/attachments/preview', { format, bytesBase64: btoa(binary) });
      if (!response.ok) throw new Error(t('common-message-preview-failed'));
      const body = await response.json() as { preview: Preview };
      assertCurrent();
      if (body.preview?.format !== format || !Array.isArray(body.preview.attachments) || body.preview.attachments.length > 64 || !Array.isArray(body.preview.warnings)) throw new Error(t('common-message-preview-failed'));
      return body.preview;
    } catch (cause) {
      if (request.signal.aborted || (cause instanceof Error && cause.name === 'AbortError')) return null;
      if (cause instanceof Error && cause.name === 'LinkedContextUnsupportedError') throw cause;
      setFailure(cause instanceof Error ? cause.message : t('common-message-preview-failed'));
      return null;
    }
  });

  function urlFor(bytes: Uint8Array<ArrayBuffer>): string {
    return urls.adopt(URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' })));
  }

  function open(file: ExtractedFile, trigger: HTMLButtonElement): void {
    setFileFailure(false);
    try {
      const bytes = fileBytes(file);
      if (!filePreviewAllowed(file) || inspectFile(file.name, file.mime, bytes.subarray(0, 64)).blockPreview) {
        setFileFailure(true);
        return;
      }
      setOpened({ file, url: urlFor(bytes), trigger });
      backButton?.focus();
    } catch { setFileFailure(true); }
  }

  function back(): void {
    const child = opened();
    urls.release(child?.url);
    setOpened(undefined);
    child?.trigger.focus();
  }

  function download(file: ExtractedFile): void {
    if (!canDownload()) return;
    setFileFailure(false);
    try {
      const url = urlFor(fileBytes(file));
      downloadPreview(url, file.name);
      setTimeout(() => urls.release(url), 1000);
    } catch { setFileFailure(true); }
  }

  return <section class="attached-message" aria-label={props.name}>
    <Show when={preview.loading}><MessageLoading/></Show>
    <Show when={failure()}><div class="attached-message__notice" role="alert">{failure()}</div><button type="button" class="btn" onClick={() => void refetch()}>{t('common-retry')}</button></Show>
    <Show when={preview()} keyed>{message => {
      const subject = () => displayText(message.subject || props.name);
      const htmlBlocked = () => message.html?.startsWith('<pre data-mw-body-blocked="true">') === true;
      const frame = () => !showText() && message.html
        ? bodyFrameDoc('sanitized-no-media', { html: leetspeakEnabled() ? leetspeakHtml(message.html) : message.html })
        : bodyFrameDoc('plain-text', { text: displayText(message.text ?? '') });
      return <>
        <article class="attached-message__reader" hidden={!!opened()}>
          <header class="attached-message__header">
            <h2 dir="auto">{subject()}</h2>
            <dl class="attached-message__headers">
              <HeaderField label={t('common-message-preview-from')} value={message.from}/>
              <HeaderField label={t('common-message-preview-to')} value={message.to}/>
              <HeaderField label={t('common-message-preview-date')} value={message.date ? formatDateTime(message.date) : undefined}/>
            </dl>
            <Show when={message.html && message.text && !htmlBlocked()}>
              <button type="button" class="btn btn--ghost" onClick={() => setShowText(!showText())}>
                {t(showText() ? 'common-message-preview-show-formatted' : 'common-message-preview-show-text')}
              </button>
            </Show>
          </header>
          <Show when={htmlBlocked()}><p class="attached-message__notice" role="status">{t('privacy-body-blocked')}</p></Show>
          <For each={message.warnings}>{warning => <p class="attached-message__notice" role="status">{warning}</p>}</For>
          <Show when={message.attachments.length}><section class="attached-message__files" aria-label={t('common-message-preview-attachments')}>
            <h3>{t('common-message-preview-attachments')}</h3>
            <ul><For each={message.attachments}>{file => <li>
              <Icon name={file.kind === 'message' ? 'mail' : inspectFile(file.name, file.mime).icon}/>
              <span class="attached-message__filename"><bdi>{file.name}</bdi><small>{formatBytes(file.size)}</small></span>
              <Show when={filePreviewAllowed(file)}>
                <button type="button" class="btn btn--ghost" aria-label={t('common-message-preview-open-file', { name: isolate(file.name) })} onClick={event => open(file, event.currentTarget)}>{t('common-open')}</button>
              </Show>
              <Show when={canDownload()}>
                <button type="button" class="btn btn--ghost" aria-label={t('common-message-preview-save-file', { name: isolate(file.name) })} title={t('common-message-preview-download')} onClick={() => download(file)}><Icon name="download"/></button>
              </Show>
            </li>}</For></ul>
          </section></Show>
          <Show when={fileFailure()}><p class="attached-message__notice" role="alert">{t('common-message-preview-file-failed')}</p></Show>
          <iframe class="attached-message__body" title={subject()} sandbox={SANDBOX_TOKENS} srcdoc={frame()}/>
        </article>
        <Show when={opened()} keyed>{child => <section class="attached-message__child" aria-label={child.file.name}>
          <div class="attached-message__navigation">
            <button type="button" ref={backButton} class="btn btn--ghost" onClick={back}><Icon name="back"/>{t('common-message-preview-back')}</button>
            <span dir="auto">{child.file.name}</span>
            <Show when={canDownload()}><button type="button" class="btn btn--ghost" onClick={() => downloadPreview(child.url, child.file.name)} aria-label={t('common-message-preview-save-file', { name: isolate(child.file.name) })}><Icon name="download"/></button></Show>
          </div>
          <div class="attached-message__child-view"><AttachmentViewer part={{partId:null,blobId:child.url,type:child.file.mime,size:child.file.size}} blobUrl={child.url} mime={child.file.mime} name={child.file.name}/></div>
        </section>}</Show>
      </>;
    }}</Show>
  </section>;
}
export default MessageAttachmentViewer;
