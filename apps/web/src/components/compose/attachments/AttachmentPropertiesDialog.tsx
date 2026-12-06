// The Properties dialog of the composer's attachment list: one file, or a
// selection of two or more. Loaded on first use.
//
// What the list already knows is shown at once. What needs the file's bytes
// (detected type, image size) is read by itself for a file staged on this
// device or up to 8 MiB on the server, and behind "Show details" above that;
// reads stop when the dialog closes. The checksum is the shared
// `ChecksumSection` (files/hash): this dialog has no hashing code and no
// checksum strings.
import { createMemo, createResource, createSignal, createUniqueId, For, lazy, onCleanup, Show, Suspense, type JSX } from 'solid-js';
import type { AttachmentPolicy } from '../../../api/attachmentPolicy.ts';
import { isolate, loadCatalog, t } from '../../../i18n';
import { formatBytes, formatDateTime, formatNumber } from '../../../i18n/format.ts';
import { Icon } from '../../Icon.tsx';
import { SecurityPopup } from '../../SecurityPanel.tsx';
import { sizeText, typeText } from './AttachmentRow.tsx';
import * as css from './attachments.css.ts';
import { AUTO_DETAILS_MAX_BYTES, blobKind, inspectBlob, loadBlob, policyVerdict, type Inspection, type SniffedType } from './facts.ts';
import { COMPOSE_TOTAL_LIMIT_BYTES, encodedEstimate, splitExtension, totals } from './model.ts';
import { originLabel, type ComposeAttachment } from './origin.ts';

const ChecksumSection = lazy(() => import('../../../files/hash/ChecksumSection.tsx'));

export interface AttachmentPropertiesProps {
  files: readonly ComposeAttachment[];
  /** Positions shown: one row, or a selection. */
  indices: readonly number[];
  policy?: AttachmentPolicy | null | undefined;
  /** False for a protected draft: nothing is read from the file. */
  readable: boolean;
  accountId: string | null | undefined;
  downloadUrl: string | null;
  limitBytes?: number | undefined;
  messageSubject?: ((emailId: string, signal: AbortSignal) => Promise<string | null>) | undefined;
  onOpenMessage?: ((emailId: string) => void) | undefined;
  onRename?: ((index: number) => void) | undefined;
  onClose: () => void;
}

/** Names of file formats are the same in every language; the two descriptive ones are translated. */
const FORMAT_NAME: Record<Exclude<SniffedType, 'zip' | 'exe'>, string> = { pdf: 'PDF', png: 'PNG', jpeg: 'JPEG', gif: 'GIF', webp: 'WebP', gzip: 'gzip' };
function detectedText(type: SniffedType | null): string {
  if (type === null) return t('compose-attachments-props-detected-none');
  if (type === 'zip') return t('compose-attachments-props-detected-zip');
  if (type === 'exe') return t('compose-attachments-props-detected-exe');
  return FORMAT_NAME[type];
}
const SOURCE_ID: Record<string, string> = {
  upload: 'compose-attachments-props-source-upload', drop: 'compose-attachments-props-source-drop', paste: 'compose-attachments-props-source-paste',
  cloud: 'compose-attachments-props-source-cloud', replace: 'compose-attachments-props-source-replace', import: 'compose-attachments-props-source-import',
  none: 'compose-attachments-props-source-none',
};
const POLICY_ID = {
  allowed: 'compose-attachments-props-policy-allowed', flagged: 'compose-attachments-props-policy-flagged',
  blocked: 'compose-attachments-props-policy-blocked', unknown: 'compose-attachments-props-policy-unknown',
} as const;

function Fact(props: { label: string; children: JSX.Element; testid?: string }): JSX.Element {
  return <><dt class={css.factLabel}>{props.label}</dt><dd class={css.factValue} data-testid={props.testid}>{props.children}</dd></>;
}

function SingleFile(props: AttachmentPropertiesProps & { file: ComposeAttachment; index: number }): JSX.Element {
  const controller = new AbortController();
  onCleanup(() => controller.abort());
  const file = (): ComposeAttachment => props.file;
  const local = (): boolean => blobKind(file().blobId) === 'local';
  const [status, setStatus] = createSignal('');
  const [blob, setBlob] = createSignal<Blob>();
  const [inspection, setInspection] = createSignal<Inspection | 'loading' | 'failed'>();
  let loading: Promise<Blob> | undefined;
  /** One read of the file serves the details and the checksum. */
  function bytes(): Promise<Blob> {
    loading ??= loadBlob(file(), { accountId: props.accountId, downloadUrl: props.downloadUrl }, controller.signal)
      .then((loaded) => { setBlob(() => loaded); return loaded; }, (error: unknown) => { loading = undefined; throw error; });
    return loading;
  }
  async function showDetails(): Promise<void> {
    setInspection('loading');
    try { setInspection(await inspectBlob(await bytes(), file().name, controller.signal)); }
    catch { if (!controller.signal.aborted) setInspection('failed'); }
  }
  const automatic = props.readable && (local() || (file().size > 0 && file().size <= AUTO_DETAILS_MAX_BYTES));
  if (automatic) void showDetails();
  const details = (): Inspection | undefined => { const value = inspection(); return typeof value === 'object' ? value : undefined; };

  const source = originLabel(file().origin);
  const [subject] = createResource(
    () => (source.emailId !== undefined && props.messageSubject ? source.emailId : undefined),
    async (emailId): Promise<{ text: string | null }> => {
      try { return { text: await props.messageSubject!(emailId, controller.signal) }; } catch { return { text: null }; }
    },
  );
  const sourceText = (): string => {
    if (source.kind !== 'forward' && source.kind !== 'message') return t(SOURCE_ID[source.kind] ?? SOURCE_ID['none']!);
    const loaded = subject.state === 'ready' ? subject() : undefined;
    if (source.emailId === undefined || !props.messageSubject || loaded === undefined) return t(source.kind === 'forward' ? 'compose-attachments-props-source-forward-plain' : 'compose-attachments-props-source-message-plain');
    const name = loaded.text === null ? t('compose-attachments-props-source-missing') : isolate(loaded.text);
    return t(source.kind === 'forward' ? 'compose-attachments-props-source-forward' : 'compose-attachments-props-source-message', { subject: name });
  };
  const sourceGone = (): boolean => subject.state === 'ready' && subject()?.text === null;

  async function copyName(): Promise<void> {
    try { await navigator.clipboard.writeText(file().name); setStatus(t('compose-attachments-copied')); }
    catch { setStatus(t('compose-attachments-copy-failed')); }
  }
  const verdict = (): keyof typeof POLICY_ID => policyVerdict(props.policy, file());
  const overLimit = (): boolean => file().size > (props.limitBytes ?? COMPOSE_TOTAL_LIMIT_BYTES);
  const cacheKey = (size: number) => (props.accountId ? { accountId: props.accountId, blobId: file().blobId, size } : undefined);

  return (
    <div class={css.properties} data-testid="compose-attachment-properties">
      <dl class={css.facts}>
        <Fact label={t('compose-attachments-props-name')} testid="compose-attachment-properties-name"><span class={css.factName} dir="auto">{file().name}</span></Fact>
        <Fact label={t('compose-attachments-props-size')} testid="compose-attachment-properties-size">
          <Show when={file().size > 0} fallback={t('compose-attachments-size-unknown')}>
            {t('compose-attachments-props-size-value', { size: formatBytes(file().size), bytes: formatNumber(file().size) })}
          </Show>
          <Show when={overLimit()}>
            <p class={css.factNote}><Icon name="alert"/>{t('compose-attachments-row-over', { limit: formatBytes(props.limitBytes ?? COMPOSE_TOTAL_LIMIT_BYTES) })}</p>
          </Show>
        </Fact>
        <Show when={file().size > 0}>
          <Fact label={t('compose-attachments-props-encoded')}>{t('compose-attachments-props-encoded-value', { size: formatBytes(encodedEstimate(file().size)) })}</Fact>
        </Show>
        <Fact label={t('compose-attachments-props-type')}><span dir="ltr">{file().contentType ?? 'application/octet-stream'}</span></Fact>
        <Fact label={t('compose-attachments-props-kind')}>{t('compose-attachments-props-kind-attachment')}</Fact>
        <Fact label={t('compose-attachments-props-position')}>{t('compose-attachments-props-position-value', { position: props.index + 1, total: props.files.length })}</Fact>
        <Fact label={t('compose-attachments-props-storage')} testid="compose-attachment-properties-storage">
          {t(local() ? 'compose-attachments-props-storage-local' : 'compose-attachments-props-storage-server')}
        </Fact>
        <Fact label={t('compose-attachments-props-policy')} testid="compose-attachment-properties-policy">{t(POLICY_ID[verdict()])}</Fact>
        <Fact label={t('compose-attachments-props-source')} testid="compose-attachment-properties-source">
          {sourceText()}
          <Show when={source.emailId !== undefined && props.onOpenMessage && !sourceGone()}>
            <button type="button" class={`btn btn--ghost ${css.inlineButton}`} onClick={() => props.onOpenMessage?.(source.emailId!)}>{t('compose-attachments-props-source-open')}</button>
          </Show>
        </Fact>
        <Show when={source.addedAtMs !== undefined}>
          <Fact label={t('compose-attachments-props-added')}>{formatDateTime(source.addedAtMs!)}</Fact>
        </Show>
        <Show when={props.readable}>
          <Fact label={t('compose-attachments-props-detected')} testid="compose-attachment-properties-detected">
            <Show when={details()} fallback={
              <Show when={inspection() === undefined} fallback={inspection() === 'loading' ? t('compose-attachments-props-details-loading') : t('compose-attachments-props-details-failed')}>
                <button type="button" class={`btn ${css.dialogButton}`} onClick={() => void showDetails()}>{t('compose-attachments-props-show-details')}</button>
              </Show>
            }>
              {found => <>
                {detectedText(found().detected)}
                <Show when={found().mismatch}>
                  <p class={css.factNote} data-testid="compose-attachment-properties-mismatch"><Icon name="alert"/>{t('compose-attachments-props-mismatch', { extension: splitExtension(file().name).extension || '—' })}</p>
                </Show>
              </>}
            </Show>
          </Fact>
          <Show when={details()?.dimensions}>
            {dimensions => <Fact label={t('compose-attachments-props-dimensions')} testid="compose-attachment-properties-dimensions">{t('compose-attachments-props-dimensions-value', { width: dimensions().width, height: dimensions().height })}</Fact>}
          </Show>
        </Show>
      </dl>
      <Show when={props.readable}>
        <Suspense>
          <Show when={blob()} fallback={<ChecksumSection size={file().size} cacheKey={file().size > 0 ? cacheKey(file().size) : undefined} load={() => bytes()} headingLevel={4}/>}>
            {held => <ChecksumSection size={held().size} blob={held()} cacheKey={cacheKey(held().size)} headingLevel={4}/>}
          </Show>
        </Suspense>
      </Show>
      <p class={css.factValue} role="status" aria-live="polite">{status()}</p>
      <div class={css.dialogActions}>
        <button type="button" class={`btn ${css.dialogButton}`} onClick={() => void copyName()}><Icon name="copy"/>{t('compose-attachments-menu-copy-name')}</button>
        <Show when={props.onRename}>
          <button type="button" class={`btn ${css.dialogButton}`} onClick={() => props.onRename?.(props.index)}><Icon name="edit"/>{t('compose-attachments-menu-rename')}</button>
        </Show>
        <button type="button" class={`btn btn--primary ${css.dialogButton}`} onClick={() => props.onClose()}>{t('compose-attachments-props-close')}</button>
      </div>
    </div>
  );
}

function SeveralFiles(props: AttachmentPropertiesProps & { chosen: readonly ComposeAttachment[] }): JSX.Element {
  const sum = createMemo(() => totals(props.chosen));
  const types = createMemo(() => [...new Set(props.chosen.map(file => typeText(file) || t('compose-attachments-props-detected-none')))].sort());
  const sizeLine = (): string => (sum().unknown > 0 ? t('compose-attachments-props-size-at-least', { size: formatBytes(sum().bytes) }) : t('compose-attachments-props-size-value', { size: formatBytes(sum().bytes), bytes: formatNumber(sum().bytes) }));
  return (
    <div class={css.properties} data-testid="compose-attachment-properties">
      <dl class={css.facts}>
        <Fact label={t('compose-attachments-props-count')} testid="compose-attachment-properties-count">{formatNumber(props.chosen.length)}</Fact>
        <Fact label={t('compose-attachments-props-size')} testid="compose-attachment-properties-size">{sizeLine()}</Fact>
        <Fact label={t('compose-attachments-props-encoded')}>{t('compose-attachments-props-encoded-value', { size: formatBytes(encodedEstimate(sum().bytes)) })}</Fact>
        <Fact label={t('compose-attachments-props-types')} testid="compose-attachment-properties-types"><span dir="ltr">{types().join(', ')}</span></Fact>
        <Fact label={t('compose-attachments-props-files')}>
          <ul class={css.fileList} data-testid="compose-attachment-properties-files">
            <For each={props.chosen}>
              {file => <li class={css.fileListRow}><span class={css.fileListName} dir="auto" title={file.name}>{file.name}</span><span class={css.size}><bdi>{sizeText(file.size)}</bdi></span></li>}
            </For>
          </ul>
        </Fact>
      </dl>
      <div class={css.dialogActions}>
        <button type="button" class={`btn btn--primary ${css.dialogButton}`} onClick={() => props.onClose()}>{t('compose-attachments-props-close')}</button>
      </div>
    </div>
  );
}

export function AttachmentPropertiesDialog(props: AttachmentPropertiesProps): JSX.Element {
  void loadCatalog('compose-attachments');
  const id = `compose-attachment-properties-${createUniqueId()}`;
  const chosen = (): ComposeAttachment[] => props.indices.map(index => props.files[index]).filter((file): file is ComposeAttachment => file !== undefined);
  const title = (): string => (chosen().length > 1 ? t('compose-attachments-props-title-selection', { count: chosen().length }) : t('compose-attachments-props-title'));
  return (
    <SecurityPopup id={id} labelledBy={`${id}-title`} title={title()} onClose={props.onClose}>
      <Show when={chosen().length === 1 ? chosen()[0] : undefined} fallback={<SeveralFiles {...props} chosen={chosen()}/>}>
        {file => <SingleFile {...props} file={file()} index={props.indices[0]!}/>}
      </Show>
    </SecurityPopup>
  );
}
export default AttachmentPropertiesDialog;
