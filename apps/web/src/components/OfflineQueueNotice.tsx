import { For, Show, createSignal, lazy, type JSX } from 'solid-js';
import { useApp } from '../state/context.ts';
import { t, isolate, formatDateTime } from '../i18n/index.ts';
import * as a11y from './mailA11y.css.ts';
import * as css from './offlineQueueNotice.css.ts';
import { canRescheduleOutbound, outboundSendAt, type QueuedItem, type SendPayload } from '../offline/outbox.ts';

const OutboxEditTime = lazy(() => import('./OutboxEditTime.tsx').then(module => ({ default: module.OutboxEditTime })));

// The changes made offline that could not be applied (state/slices/offline.ts,
// `offlineFailed`): a move, label change or send the server refused on replay,
// or one whose replay kept erroring. Each stays here, with the reason the queue
// recorded, until the user retries it or discards it — the queue never replays
// a failed item by itself. Renders nothing while there are none.

/** What a queued item was going to do, in a few words. */
export function describeQueued(item: QueuedItem): string {
  switch (item.type) {
    case 'send': {
      const subject = ((item.payload as Partial<SendPayload> | null)?.draft?.subject ?? '').trim();
      return subject.length > 0
        ? t('mail-queue-kind-send', { subject: isolate(subject) })
        : t('mail-queue-kind-send-untitled');
    }
    case 'move':
      return t('mail-queue-kind-move');
    case 'flag':
      return t('mail-queue-kind-flag');
    case 'draft':
      return t('mail-queue-kind-draft');
    case 'pim':
      return t('mail-queue-kind-pim');
  }
}

export function OfflineQueueNotice(props: { items?: readonly QueuedItem[]; scheduled?: boolean } = {}): JSX.Element {
  const app = useApp();
  const rows = () => props.items ?? (props.scheduled ? app.offlineScheduled?.() ?? [] : app.offlineFailed());
  const [editing, setEditing] = createSignal<QueuedItem>();
  const [feedback, setFeedback] = createSignal('');
  function reason(item: QueuedItem): string {
    if (item.scheduleExpired === 'unsent') return t('mail-queue-schedule-expired');
    if (item.scheduleExpired === 'unconfirmed') return t('mail-queue-schedule-unconfirmed');
    if (item.state === 'queued') {
      return t(item.scheduleDispatchStarted === true ? 'mail-queue-schedule-awaiting-confirmation' : 'mail-queue-schedule-waiting');
    }
    return item.lastError
      ? t('mail-queue-reason', { reason: isolate(item.lastError) })
      : t('mail-queue-reason-unknown');
  }
  async function cancel(item: QueuedItem): Promise<void> {
    setFeedback('');
    try {
      if (await app.cancelOfflineSchedule(item.id)) return;
    } catch { /* the queue is unchanged and the user may try again */ }
    setFeedback(t('mail-queue-schedule-changed'));
  }
  return (
    <Show when={rows().length > 0 || feedback() !== ''}>
      <section class={css.notice} aria-label={t(props.scheduled ? 'mail-queue-scheduled-title' : 'mail-queue-notice-label')} data-testid={props.scheduled ? 'offline-queue-scheduled' : 'offline-queue-failed'}>
        <h3 class={css.title}>{props.scheduled ? t('mail-queue-scheduled-title') : t('mail-queue-notice-title', { count: rows().length })}</h3>
        <Show when={feedback()}>{message => <p role="alert">{message()}</p>}</Show>
        <ul class={css.list}>
          <For each={rows()}>
            {(item) => (
              <li class={css.item} data-testid={`offline-failed-${item.id}`}>
                <span class={css.what}>
                  <span>{describeQueued(item)}</span>
                  <Show when={outboundSendAt(item)}>{sendAt => <span class={css.reason}>{t('mail-queue-schedule-time', { when: formatDateTime(sendAt()) })}</span>}</Show>
                  <span class={css.reason}>{reason(item)}</span>
                </span>
                <span class={css.buttons}>
                  <Show when={canRescheduleOutbound(item)} fallback={
                    <Show when={item.state === 'failed' && item.scheduleExpired === undefined}>
                      <button
                        type="button"
                        class={`${css.button} ${a11y.focusable}`}
                        aria-label={t('mail-queue-retry-item', { what: describeQueued(item) })}
                        onClick={() => void app.retryOffline(item.id)}
                      >
                        {t('mail-queue-retry')}
                      </button>
                    </Show>
                  }>
                    <button type="button" class={`${css.button} ${a11y.focusable}`} onClick={() => setEditing(item)}>
                      {t('mail-queue-schedule-edit')}
                    </button>
                    <button type="button" class={`${css.button} ${a11y.focusable}`} onClick={() => void cancel(item)}>
                      {t('mail-queue-schedule-cancel')}
                    </button>
                  </Show>
                  <Show when={item.state === 'failed' && !canRescheduleOutbound(item)}>
                    <button
                      type="button"
                      class={`${css.button} ${a11y.focusable}`}
                      aria-label={t(item.scheduleExpired === 'unconfirmed' ? 'mail-queue-schedule-dismiss-item' : 'mail-queue-discard-item', { what: describeQueued(item) })}
                      onClick={() => void app.discardOffline(item.id)}
                    >
                      {t(item.scheduleExpired === 'unconfirmed' ? 'mail-queue-schedule-dismiss' : 'mail-queue-discard')}
                    </button>
                  </Show>
                </span>
              </li>
            )}
          </For>
        </ul>
        <Show when={editing()} keyed>
          {item => <OutboxEditTime
            current={outboundSendAt(item) ?? null}
            onClose={() => setEditing(undefined)}
            save={async sendAt => (await app.rescheduleOffline(item.id, sendAt)) ? { ok: true, sendAt } : { ok: false, kind: 'refused', reason: t('mail-queue-schedule-changed') }}
          />}
        </Show>
      </section>
    </Show>
  );
}
