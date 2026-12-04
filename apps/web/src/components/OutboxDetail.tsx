// The Outbox reader: a queued message with a status header (queued, scheduled,
// sending, retrying, failed), the due time with a live countdown, the retry
// count and last error, and the actions that apply to its state.

import { ErrorBoundary, Show, Suspense, createResource, createSignal, onCleanup, onMount, type JSX } from 'solid-js';
import './OutboxReader.css';
import { formatDateTime, isolate, t } from '../i18n/index.ts';
import { formatCountdown } from '../state/sendDelay.ts';
import { outboxStatus, type OutboxStatus } from '../state/outboxStatus.ts';
import { outboxEmailId, type OutboxSubmission } from '../state/slices/outbox.ts';
import { useApp } from '../state/context.ts';
import { sanitizeBody } from '../sanitize/index.ts';
import { inertEmailDocument } from '../viewers/inertEmailDocument.ts';
import { createMaxSecurityStore } from '../viewers/max-security.ts';
import { bodyFrameDoc } from '../viewers/sandbox.ts';
import { AttachmentsPane } from './Reader.tsx';
import { Icon } from './Icon.tsx';
import * as a11y from './mailA11y.css.ts';

export interface OutboxDetailProps {
  sub: OutboxSubmission;
  now: number;
  onClose: () => void;
  onEditTime: (sub: OutboxSubmission) => void;
  onDelete: (sub: OutboxSubmission) => void;
  runAction: (id: string, action: () => Promise<unknown>) => Promise<void>;
  busy: boolean;
  sharedMessage: boolean;
}

const LONG_COUNTDOWN_SECONDS = 3600;

/** The line under the status label: when it goes, or what is being retried. */
export function statusWhen(status: OutboxStatus): string {
  if (status.kind === 'scheduled' || status.kind === 'queued') {
    if (status.dueAt === null) return '';
    const when = formatDateTime(status.dueAt);
    return status.secondsLeft !== null && status.secondsLeft <= LONG_COUNTDOWN_SECONDS
      ? t('outbox-status-sends-at-in', { when, time: formatCountdown(status.secondsLeft) })
      : t('outbox-sends-at', { when });
  }
  if (status.kind === 'retrying' && status.nextAttemptAt !== null) {
    return t('outbox-status-next-attempt', { when: formatDateTime(status.nextAttemptAt) });
  }
  return '';
}

/** "Will be saved in <folder>" for a message still waiting to go; empty once it is sent or when the default Sent folder applies. */
export function sentCopyText(copy: { skip?: boolean; mailboxId?: string } | null | undefined, boxes: () => ReadonlyArray<{ id: string; name: string }>, waiting: boolean): string {
  if (!waiting || !copy) return '';
  if (copy.skip === true) return t('outbox-sent-copy-skip');
  if (!copy.mailboxId) return '';
  const box = boxes().find((b) => b.id === copy.mailboxId);
  return box ? t('outbox-sent-copy-folder', { folder: isolate(box.name) }) : t('outbox-sent-copy-missing');
}

export function OutboxDetail(props: OutboxDetailProps): JSX.Element {
  const app = useApp();
  const maxSecurity = createMaxSecurityStore();
  const [plain, setPlain] = createSignal(false);
  const status = (): OutboxStatus => outboxStatus(props.sub, props.now);
  let closeButton: HTMLButtonElement | undefined;
  onMount(() => closeButton?.focus({ preventScroll: true }));
  let reading: AbortController | undefined;
  let sanitizing: AbortController | undefined;
  onCleanup(() => { reading?.abort(); sanitizing?.abort(); });
  const [body, { refetch }] = createResource(() => outboxEmailId(props.sub), async (id) => {
    reading?.abort();
    const request = new AbortController();
    reading = request;
    try { return await app.outboxBody(id, request.signal); }
    catch { return null; }
  });
  const currentBody = () => body.state === 'ready' ? body() : undefined;
  const [htmlPreview, { refetch: retryPreview }] = createResource(() => currentBody()?.html?.trim() || false, async html => {
    sanitizing?.abort();
    const request = new AbortController();
    sanitizing = request;
    try {
      const sanitized = await sanitizeBody({ op: 'reader', html }, { signal: request.signal });
      if (request.signal.aborted) return null;
      const doc = inertEmailDocument(sanitized);
      for (const link of doc.body.querySelectorAll('a[href], area[href]')) link.removeAttribute('href');
      const frame = sanitized.startsWith('<pre data-mw-body-blocked="true">') ? undefined : bodyFrameDoc('sanitized-no-media', { html: doc.body.innerHTML });
      for (const style of doc.body.querySelectorAll('style')) style.remove();
      return { frame, text: doc.body.textContent ?? '' };
    } catch { return null; }
  });
  const currentPreview = () => htmlPreview.state === 'ready' ? htmlPreview() : undefined;
  const plainRequired = () => maxSecurity.effectiveMode(currentBody()?.from[0]?.email ?? null) === 'plain-text';
  const sentCopyLine = (): string => sentCopyText(props.sub.mailwomanSentCopy, () => app.mailboxes(), status().waiting);
  const btn = `btn btn--ghost ${a11y.focusable}`;
  const addresses = (list: { name?: string | null; email: string }[] | undefined): string => (list ?? [])
    .map(a => isolate(a.name ? `${a.name} <${a.email}>` : a.email)).join(', ');
  const run = (action: (id: string) => Promise<unknown>) => {
    const id = props.sub.id;
    return props.runAction(id, () => action(id));
  };

  return (
    <article class="outbox-reader" data-testid="outbox-reader" aria-label={t('outbox-reader-label')}>
      <header class="outbox-reader__heading">
        <h3 class="outbox-reader__subject">{isolate(currentBody()?.subject || app.outboxMessages()[outboxEmailId(props.sub)]?.subject || t('mail-outbox-no-subject'))}</h3>
        <button ref={closeButton} type="button" class={btn} aria-label={t('common-close')} data-tooltip={t('common-close')} onClick={props.onClose}><Icon name="close"/></button>
      </header>
      <div class="outbox-reader__status" data-kind={status().kind} role="status">
        <span class="outbox-reader__label" data-testid="outbox-status-label">{t(`outbox-status-${status().kind}`)}</span>
        <Show when={statusWhen(status()) !== ''}>
          <p class="outbox-reader__meta" data-testid="outbox-status-when">{statusWhen(status())}</p>
        </Show>
        <Show when={status().attempts > 0}>
          <p class="outbox-reader__meta" data-testid="outbox-status-attempts">{t('outbox-status-attempts', { count: status().attempts })}</p>
        </Show>
        <Show when={status().kind === 'uncertain'}>
          <p class="outbox-reader__error">{t('mail-outbox-uncertain-note')}</p>
        </Show>
        <Show when={status().lastError !== '' && status().kind !== 'uncertain'}>
          <p class="outbox-reader__error" data-testid="outbox-status-error">{t('outbox-status-last-error', { error: isolate(status().lastError) })}</p>
        </Show>
        <Show when={sentCopyLine() !== ''}>
          <p class="outbox-reader__meta" data-testid="outbox-sent-copy">{sentCopyLine()}</p>
        </Show>
        <Show when={status().kind === 'failed'}>
          <p class="outbox-reader__meta">{t('outbox-failed-drafts')}</p>
        </Show>
      </div>

      <div class="outbox-reader__actions" role="toolbar" aria-label={t('outbox-reader-actions')} aria-busy={props.busy}>
        <Show when={status().waiting}>
          <button type="button" class={btn} data-action="send-now" disabled={props.busy} onClick={() => void run(app.sendOutboxNow)}>
            {t(status().kind === 'held' ? 'mail-outbox-release' : 'mail-outbox-send-now')}
          </button>
        </Show>
        <Show when={status().canEditTime}>
          <button type="button" class={btn} data-action="edit-time" disabled={props.busy} onClick={() => props.onEditTime(props.sub)}>{t('outbox-edit-time')}</button>
        </Show>
        <Show when={status().waiting}>
          <button type="button" class={btn} data-action="recall" disabled={props.busy} onClick={() => void run(app.cancelOutbox)}>{t(status().kind === 'held' ? 'mail-outbox-discard' : status().canEditTime ? 'mail-outbox-cancel-scheduled' : 'outbox-recall-to-drafts')}</button>
          <Show when={status().kind !== 'held'}>
            <button type="button" class={btn} data-action="edit-message" disabled={props.busy} onClick={() => void run(app.recallOutbox)}>{t('outbox-recall-edit')}</button>
          </Show>
        </Show>
        <Show when={status().canSendAgain && !props.sharedMessage}>
          <button type="button" class={btn} data-action="send-again" disabled={props.busy} onClick={() => void run(app.sendOutboxAgain)}>{t('outbox-send-again')}</button>
        </Show>
        <Show when={(status().waiting || status().kind === 'failed') && !props.sharedMessage}>
          <button type="button" class={btn} data-action="delete" disabled={props.busy} onClick={() => props.onDelete(props.sub)}>{t('outbox-delete')}</button>
        </Show>
      </div>

      <Show when={currentBody()} fallback={<div>
        <p class="outbox-reader__meta" role="status">{body.loading ? t('outbox-reader-loading') : t('outbox-reader-unavailable')}</p>
        <Show when={!body.loading}><button type="button" class={btn} onClick={() => void refetch()}>{t('common-retry')}</button></Show>
      </div>}>
        {(message) => <>
            <Show when={message().from.length > 0}><p class="outbox-reader__meta">{t('mail-reader-from', { addr: addresses(message().from) })}</p></Show>
            <p class="outbox-reader__meta">{t('outbox-reader-to', { recipients: addresses(message().to) })}</p>
            <Show when={message().cc.length > 0}>
              <p class="outbox-reader__meta">{t('outbox-reader-cc', { recipients: addresses(message().cc) })}</p>
            </Show>
            <Show when={(message().bcc?.length ?? 0) > 0}><p class="outbox-reader__meta">{t('mail-compose-bcc')} {addresses(message().bcc)}</p></Show>
            <Show when={!plainRequired() && currentPreview()?.frame && message().text.trim()}>
              <button type="button" class={`btn btn--ghost outbox-reader__mode ${a11y.focusable}`} aria-pressed={plain()} onClick={()=>setPlain(value=>!value)}>{t('mail-compose-format-plain')}</button>
            </Show>
            <Show when={!plainRequired() && !plain() && currentPreview()?.frame} fallback={
              <Show when={message().text || currentPreview()?.text} fallback={<Show when={message().html?.trim()}>
                <p class="outbox-reader__meta" role="status">{htmlPreview.loading ? t('outbox-reader-loading') : t('outbox-reader-unavailable')}</p>
                <Show when={!htmlPreview.loading}><button type="button" class={btn} onClick={() => void retryPreview()}>{t('common-retry')}</button></Show>
              </Show>}>
                {text => <pre class="outbox-reader__body">{text()}</pre>}
              </Show>
            }>
              {frame => <iframe class="outbox-reader__frame" title={t('mail-message-body')} sandbox="" srcdoc={frame()} />}
            </Show>
            <Show when={!plainRequired() && (message().email?.hasAttachment || message().email?.attachments?.length) ? message().email : undefined}>
              {email => <ErrorBoundary fallback={<p role="status">{t('mail-attachment-policy-unavailable')}</p>}>
                <Suspense fallback={<p role="status">{t('mail-attachment-policy-loading')}</p>}><AttachmentsPane email={email()} /></Suspense>
              </ErrorBoundary>}
            </Show>
          </>}
      </Show>

    </article>
  );
}
