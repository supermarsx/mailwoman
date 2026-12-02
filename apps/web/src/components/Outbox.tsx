import {createRangeSelection} from './rangeSelection.ts';
import {RangeSelectionBar,RangeSelectionToggle} from './RangeSelectionBar.tsx';
import { InlineLoading } from './InlineLoading.tsx';
import { For, Show, createEffect, createMemo, createSignal, onCleanup, onMount, type JSX } from 'solid-js';
import {observePreferenceAccount,preferenceAccount,preferenceAccountIsCurrent,type PreferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import { useApp } from '../state/context.ts';
import { formatDateTime, isolate, loadCatalog, t } from '../i18n/index.ts';
import { formatCountdown } from '../state/sendDelay.ts';
import * as a11y from './mailA11y.css.ts';
import * as css from './outbox.css.ts';
import './OutboxReader.css';
import { OutboxDetail } from './OutboxDetail.tsx';
import { OutboxEditTime } from './OutboxEditTime.tsx';
import { OfflineQueueNotice } from './OfflineQueueNotice.tsx';
import { createContextMenu, type ContextAction } from './ContextMenu.tsx';
import {ACTION_ICONS} from '../actionIcons.ts';
import { isPendingSchedule, outboxStatus } from '../state/outboxStatus.ts';
import {
  outboxStateOf,
  type OutboxState,
  type OutboxSubmission,
  type SubmissionOrigin,
} from '../state/slices/outbox.ts';

// The honest, visible Outbox (plan §1.3, §2.1): what the engine is holding —
// rows held until the owner releases them, send-later rows waiting for their
// `sendAt`, rows inside the undo-send window — plus the sent, canceled and
// not-sent history. Backed by `EmailSubmission/query`.
//
// A held row is one something other than this client created on the owner's
// behalf (an MCP `mail.send` from an API key without unattended send). The
// server does not send it; "Release" here is what does. So the row says who
// created it and what it would send, before the button.

const STATE_LABEL: Record<OutboxState, string> = {
  held: 'mail-outbox-held',
  scheduled: 'mail-outbox-scheduled',
  holding: 'mail-outbox-holding',
  sent: 'mail-outbox-sent',
  canceled: 'mail-outbox-canceled',
  failed: 'mail-outbox-failed',
  uncertain: 'mail-outbox-uncertain',
};

function whenText(sub: OutboxSubmission, now: number): string {
  const due = sub.mailwomanDueAt ?? sub.sendAt;
  if (due === null || due === undefined) return '';
  const state = outboxStateOf(sub, now);
  if (state === 'holding') {
    const left = (new Date(due).getTime() - now) / 1000;
    return left > 0 ? t('outbox-sends-in', { time: formatCountdown(left) }) : '';
  }
  if (state === 'scheduled') return t('outbox-sends-at', { when: formatDateTime(due) });
  return sub.sendAt === null ? '' : formatDateTime(sub.sendAt);
}

/** The line under a held row: that it is held, and who created it. */
function heldNote(origin: SubmissionOrigin | null | undefined): string {
  if (origin === null || origin === undefined) return t('mail-outbox-held-note');
  const name = isolate(origin.name);
  return origin.kind === 'apiKey'
    ? t('mail-outbox-held-note-api-key', { name })
    : t('mail-outbox-held-note-oauth', { name });
}

/** Who created a row that is no longer held (sent, canceled), if not the owner. */
function originText(origin: SubmissionOrigin): string {
  const name = isolate(origin.name);
  return origin.kind === 'apiKey'
    ? t('mail-outbox-origin-api-key', { name })
    : t('mail-outbox-origin-oauth', { name });
}

/** The engine's last error for a row, with the attempt count when it retried. */
function errorText(sub: OutboxSubmission): string {
  if (sub.mailwomanDeliveryUncertain === true) return t('mail-outbox-uncertain-note');
  const error = sub.mailwomanLastError ?? '';
  if (error === '') return '';
  const count = sub.mailwomanAttempts ?? 0;
  return count > 1 ? t('mail-outbox-attempts', { count, error }) : t('mail-outbox-error', { error });
}

export function Outbox(props: { scheduled?: boolean } = {}): JSX.Element {
  const app = useApp();
  const [failed,setFailed]=createSignal(false);
  let disposed=false;
  onCleanup(()=>{disposed=true;});
  // One-second clock for the countdowns; it only matters while something waits.
  const [now,setNow]=createSignal(Date.now());
  const ticker=setInterval(()=>setNow(Date.now()),1000);
  onCleanup(()=>clearInterval(ticker));
  void loadCatalog('send-delay');
  const [scheduledOnly, setScheduledOnly] = createSignal(props.scheduled === true);
  createEffect(() => { if (props.scheduled) setScheduledOnly(true); });
  const scheduled = createMemo(() => app.outbox().filter(isPendingSchedule)
    .sort((a, b) => Date.parse(a.sendAt) - Date.parse(b.sendAt)));
  const rows = () => scheduledOnly() ? scheduled() : app.outbox();
  const bulk = createRangeSelection({
    ids: () => rows().map(sub => sub.id),
    scope: () => JSON.stringify([app.accountId(), scheduledOnly()]),
    onError: () => app.showToast('error', t('common-error')),
  });
  const [selectedId, setSelectedId] = createSignal<string | null>(null);
  const [editTime, setEditTime] = createSignal<{ sub: OutboxSubmission; owner: PreferenceAccount | null; accountId: string | null }>();
  const [menuId, setMenuId] = createSignal<string | null>(null);
  const [menuOwner,setMenuOwner]=createSignal(preferenceAccount());
  onCleanup(observePreferenceAccount(setMenuOwner));
  const selected = () => rows().find((s) => s.id === selectedId());
  function openEditTime(sub: OutboxSubmission): void {
    setEditTime({ sub, owner: preferenceAccount(), accountId: app.accountId() });
  }
  const menuActions = (): ContextAction[] => {
    const sub = app.outbox().find((s) => s.id === menuId());
    if (sub === undefined) return [];
    const status = outboxStatus(sub, now());
    const rows: ContextAction[] = [{ id: 'open', label: t('outbox-open'), icon: ACTION_ICONS.outboxOpen, run: () => { setSelectedId(sub.id); } }];
    if (status.waiting) rows.push({ id: 'send-now', label: t(status.kind === 'held' ? 'mail-outbox-release' : 'mail-outbox-send-now'), icon: ACTION_ICONS.outboxSendNow, run: () => app.sendOutboxNow(sub.id) });
    if (status.canEditTime) rows.push({ id: 'edit-time', label: t('outbox-edit-time'), icon: ACTION_ICONS.outboxEditTime, run: () => openEditTime(sub) });
    if (status.waiting && status.kind !== 'held') {
      rows.push({ id: 'recall', label: t(status.canEditTime ? 'mail-outbox-cancel-scheduled' : 'outbox-recall-to-drafts'), icon: ACTION_ICONS.outboxRecall, run: () => app.cancelOutbox(sub.id) });
      rows.push({ id: 'edit-message', label: t('outbox-recall-edit'), icon: ACTION_ICONS.outboxEdit, run: () => app.recallOutbox(sub.id) });
    }
    if (status.canSendAgain) rows.push({ id: 'send-again', label: t('outbox-send-again'), icon: ACTION_ICONS.outboxSendAgain, run: async () => { await app.sendOutboxAgain(sub.id); } });
    if (status.waiting || status.kind === 'failed') rows.push({ id: 'delete', label: t('outbox-delete'), icon: ACTION_ICONS.outboxDelete, separatorBefore: true, run: async () => { await app.deleteOutbox(sub.id); } });
    return rows;
  };
  const rowMenu = createContextMenu({preferenceKey:'outbox', label: () => t('mail-outbox-label'), scope: () => JSON.stringify([menuOwner(),app.accountId(),menuId(),!!app.outbox().find(sub=>sub.id===menuId())]), actions: menuActions, onError: () => app.showToast('error', t('mail-context-failed')) });
  function refresh(owner:PreferenceAccount|null=preferenceAccount()):void {
    if(owner===null)return;
    setFailed(false);
    void app.refreshOutbox().catch(error=>{
      if(disposed||!preferenceAccountIsCurrent(owner)||error instanceof DOMException&&error.name==='AbortError')return;
      setFailed(true);
      app.showToast('error',t('mail-outbox-load-failed'));
    });
  }
  // Sign-in mounts the mailbox before activating its account authority. Wait
  // for that boundary, and reload whenever a retained tab changes mailbox.
  onMount(()=>onCleanup(observePreferenceAccount(owner=>{setFailed(false);if(owner)refresh(owner);})));

  return (
    <section class={`outbox ${css.root}`} data-mw-surface data-range-selection-root aria-label={t('mail-outbox-label')}>
      <header class={`outbox__header ${css.header}`}>
        <h2 class={css.title}>{t('mail-outbox-label')}</h2><RangeSelectionToggle selection={bulk}/>
        <button type="button" class={`btn btn--ghost ${a11y.focusable}`} disabled={app.outboxLoading()} onClick={() => refresh()}>
          {t('mail-outbox-refresh')}
        </button>
      </header>
      <div class={css.filters}>
        <button type="button" class={`btn btn--ghost ${css.filter}`} aria-pressed={!scheduledOnly()} onClick={() => setScheduledOnly(false)}>
          {t('outbox-filter-all')}
        </button>
        <button type="button" class={`btn btn--ghost ${css.filter}`} aria-pressed={scheduledOnly()} onClick={() => setScheduledOnly(true)}>
          {t('outbox-filter-scheduled', { count: scheduled().length })}
        </button>
      </div>
      <OfflineQueueNotice scheduled />
      <div class="outbox__split">
      <Show when={rows().length > 0} fallback={<Show when={app.outboxLoading()} fallback={<p class={`outbox__empty ${css.empty}`}>{t(failed() ? 'mail-outbox-unavailable' : scheduledOnly() ? 'outbox-scheduled-empty' : 'mail-outbox-empty')}</p>}><InlineLoading /></Show>}>
        <ul class={`outbox__items ${css.items}`}>
          <For each={rows()}>
            {(sub) => {
              const state = () => outboxStateOf(sub, now());
              const held = () => state() === 'held';
              const waiting = () => held() || state() === 'scheduled' || state() === 'holding';
              const message = () => app.outboxMessages()[sub.emailId];
              const recipients = () =>
                (message()?.to ?? []).map((a) => isolate(a.email)).join(', ');
              return (
                <li
                  class={`outbox__row ${css.row}`}
                  data-state={state()}
                  data-selected={selectedId() === sub.id ? 'true' : undefined}
                  data-bulk-selected={bulk.selected().has(sub.id)} data-selection-id={sub.id}
                  tabIndex={0}
                  aria-current={selectedId() === sub.id ? 'true' : undefined}
                  onClick={(event) => { if (!(event.target as Element).closest('button,input,a')) bulk.click(sub.id,event,()=>setSelectedId(sub.id)); }}
                  onKeyDown={(event) => {
                    if (event.target !== event.currentTarget) return;
                    if(bulk.keydown(sub.id,event))return;
                    if (event.key === 'Enter') setSelectedId(sub.id);
                    else { setMenuId(sub.id); rowMenu.keydown(event); }
                  }}
                  onContextMenu={(event) => { setMenuId(sub.id); rowMenu.open(event); }}
                >
                  <span class={`outbox__state outbox__state--${state()} ${css.state} ${css.stateOf[state()]}`}>
                    {t(STATE_LABEL[state()])}
                  </span>
                  <Show when={state() === 'scheduled'}>
                    <span class={`outbox__badge ${css.state}`} data-testid="outbox-scheduled-badge">{t('outbox-scheduled-badge')}</span>
                  </Show>
                  <span class={`outbox__when ${css.when}`}>{whenText(sub, now())}</span>
                  <Show when={message() !== undefined}>
                    <span class={`outbox__subject ${css.subject}`}>
                      {message()?.subject !== null && message()?.subject !== ''
                        ? isolate(message()?.subject ?? '')
                        : t('mail-outbox-no-subject')}
                    </span>
                    <Show when={recipients() !== ''}>
                      <span class={`outbox__to ${css.to}`}>{t('mail-outbox-to', { recipients: recipients() })}</span>
                    </Show>
                  </Show>
                  <Show when={held()}>
                    <p class={`outbox__note ${css.note}`}>{heldNote(sub.mailwomanOrigin)}</p>
                  </Show>
                  <Show when={!held() && sub.mailwomanOrigin}>
                    {(origin) => <p class={`outbox__note ${css.note}`}>{originText(origin())}</p>}
                  </Show>
                  <Show when={errorText(sub) !== ''}>
                    <p class={`outbox__error ${css.error}`} role="status">
                      {errorText(sub)}
                    </p>
                  </Show>
                  <Show when={state() === 'failed'}>
                    <span class={`outbox__actions ${css.actions}`}>
                      <button type="button" class={`btn btn--ghost ${a11y.focusable} ${css.action}`} data-action="send-again" onClick={() => void app.sendOutboxAgain(sub.id)}>
                        {t('outbox-send-again')}
                      </button>
                    </span>
                  </Show>
                  <Show when={waiting()}>
                    <span class={`outbox__actions ${css.actions}`}>
                      <button
                        type="button"
                        class={`btn btn--ghost ${a11y.focusable} ${css.action}`}
                        data-action="release"
                        onClick={() => void app.sendOutboxNow(sub.id)}
                      >
                        {t(held() ? 'mail-outbox-release' : 'mail-outbox-send-now')}
                      </button>
                      <Show when={isPendingSchedule(sub)}>
                        <button
                          type="button"
                          class={`btn btn--ghost ${a11y.focusable} ${css.action}`}
                          data-action="edit-time"
                          onClick={() => openEditTime(sub)}
                        >
                          {t('outbox-edit-time')}
                        </button>
                      </Show>
                      <Show when={!held()}>
                        <button
                          type="button"
                          class={`btn btn--ghost ${a11y.focusable} ${css.action}`}
                          data-action="recall-edit"
                          onClick={() => void app.recallOutbox(sub.id)}
                        >
                          {t('outbox-recall-edit')}
                        </button>
                      </Show>
                      <button
                        type="button"
                        class={`btn btn--ghost ${a11y.focusable} ${css.action}`}
                        data-action="cancel"
                        onClick={() => void app.cancelOutbox(sub.id)}
                      >
                        {t(held() ? 'mail-outbox-discard' : isPendingSchedule(sub) ? 'mail-outbox-cancel-scheduled' : 'mail-outbox-cancel')}
                      </button>
                    </span>
                  </Show>
                </li>
              );
            }}
          </For>
        </ul>
      </Show>
      <Show when={selected()}>{(sub) => <aside class="outbox__reader"><OutboxDetail sub={sub()} now={now()} onEditTime={openEditTime} onClose={() => setSelectedId(null)} /></aside>}</Show>
      </div>
      <RangeSelectionBar selection={bulk} total={rows().length} actions={[
       {id:'send-now',label:t('mail-outbox-send-now'),icon:ACTION_ICONS.outboxSendNow,disabled:!scheduledOnly(),run:()=>bulk.run(async id=>{if(scheduled().some(sub=>sub.id===id))await app.sendOutboxNow(id);})},
       {id:'recall',label:t('outbox-recall-to-drafts'),icon:'edit',run:()=>bulk.run(async id=>{const sub=app.outbox().find(row=>row.id===id);if(sub){const state=outboxStatus(sub,now());if(state.waiting&&state.kind!=='held')await app.cancelOutbox(id);}})},
       {id:'delete',label:t('outbox-delete'),icon:'delete',run:()=>bulk.run(async id=>{const sub=app.outbox().find(row=>row.id===id);if(sub){const state=outboxStatus(sub,now());if(state.waiting||state.kind==='failed')await app.deleteOutbox(id);}})},
      ]}/>
      {rowMenu.menu()}
      <Show when={editTime() && editTime()?.owner === menuOwner() && editTime()?.accountId === app.accountId() ? editTime() : undefined} keyed>
        {(edit) => <OutboxEditTime current={edit.sub.sendAt} save={(iso) => app.rescheduleOutbox(edit.sub.id, iso, edit.sub.sendAt)} onClose={() => setEditTime(undefined)} />}
      </Show>
    </section>
  );
}
