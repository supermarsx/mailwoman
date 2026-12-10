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
import { ConfirmDialog } from '../screens/Admin/shell/ConfirmDialog.tsx';
import { Icon } from './Icon.tsx';
import { isPendingSchedule, outboxStatus } from '../state/outboxStatus.ts';
import {
  outboxEmailId,
  outboxHasActiveSibling,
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
  holding: 'outbox-status-queued',
  sending: 'outbox-status-sending',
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
  return formatDateTime(due);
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
  if (sub.mailwomanSending === true) return '';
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
  const [busyEmails, setBusyEmails] = createSignal<ReadonlySet<string>>(new Set());
  const [deleteIds, setDeleteIds] = createSignal<readonly string[]>([]);
  const [editTime, setEditTime] = createSignal<{ sub: OutboxSubmission; owner: PreferenceAccount | null; accountId: string | null }>();
  const [menuId, setMenuId] = createSignal<string | null>(null);
  const [menuOwner,setMenuOwner]=createSignal(preferenceAccount());
  onCleanup(observePreferenceAccount(owner => {
    setMenuOwner(owner);
    setSelectedId(null);
    setMenuId(null);
    setDeleteIds([]);
    setBusyEmails(new Set<string>());
  }));
  const selected = () => rows().find((s) => s.id === selectedId());
  const byId = (id: string) => app.outbox().find(sub => sub.id === id);
  const busy = (id: string) => busyEmails().has(byId(id)?.emailId ?? '');
  const sendNow = (id: string) => runAction(id, () => app.sendOutboxNow(id));
  const cancel = (id: string) => runAction(id, () => app.cancelOutbox(id));
  const recall = (id: string) => runAction(id, () => app.recallOutbox(id));
  const sendAgain = (id: string) => runAction(id, () => app.sendOutboxAgain(id));
  async function runAction(id: string, action: () => Promise<unknown>): Promise<void> {
    const sub = byId(id);
    if (!sub || busy(id)) return;
    const owner = menuOwner();
    const {emailId} = sub;
    setBusyEmails(ids => new Set([...ids, emailId]));
    try { await action(); }
    catch { if (!disposed && menuOwner() === owner) app.showToast('error', t('mail-context-failed')); }
    finally {
      if (!disposed && menuOwner() === owner) setBusyEmails(ids => new Set([...ids].filter(value => value !== emailId)));
    }
  }
  const selectionHas = (eligible: (sub: OutboxSubmission) => boolean) =>
    rows().some(sub => bulk.selected().has(sub.id) && !busy(sub.id) && eligible(sub));
  const canDelete = (sub: OutboxSubmission) => {
    const status = outboxStatus(sub, now());
    return (status.waiting || status.kind === 'failed') && !outboxHasActiveSibling(sub, app.outbox());
  };
  const canRecall = (sub: OutboxSubmission) => {
    const status = outboxStatus(sub, now());
    return status.waiting && status.kind !== 'held';
  };
  function closeReader(): void {
    const id = selectedId();
    setSelectedId(null);
    if (id && list) Array.from(list.children).find((row): row is HTMLElement => row instanceof HTMLElement && row.dataset['selectionId'] === id)?.focus();
  }
  let list: HTMLUListElement | undefined;
  async function confirmDelete(): Promise<void> {
    const owner = menuOwner();
    const failures: string[] = [];
    for (const id of deleteIds()) {
      if (disposed || menuOwner() !== owner) return;
      const sub = byId(id);
      if (!sub || !canDelete(sub)) continue;
      let deleted = false;
      await runAction(id, async () => { deleted = await app.deleteOutbox(id); });
      if (disposed || menuOwner() !== owner) return;
      if (!deleted) failures.push(id);
      else if (selectedId() === id) closeReader();
    }
    setDeleteIds(failures);
    if (failures.length) throw new Error(t('outbox-delete-failed', { error: '' }));
  }
  function openEditTime(sub: OutboxSubmission): void {
    if (busy(sub.id)) return;
    setEditTime({ sub, owner: preferenceAccount(), accountId: app.accountId() });
  }
  const menuActions = (): ContextAction[] => {
    const sub = app.outbox().find((s) => s.id === menuId());
    if (sub === undefined) return [];
    const status = outboxStatus(sub, now());
    const rows: ContextAction[] = [{ id: 'open', label: t('outbox-open'), icon: ACTION_ICONS.outboxOpen, run: () => { setSelectedId(sub.id); } }];
    if (busy(sub.id)) return rows;
    if (status.waiting) rows.push({ id: 'send-now', label: t(status.kind === 'held' ? 'mail-outbox-release' : 'mail-outbox-send-now'), icon: ACTION_ICONS.outboxSendNow, run: () => sendNow(sub.id) });
    if (status.canEditTime) rows.push({ id: 'edit-time', label: t('outbox-edit-time'), icon: ACTION_ICONS.outboxEditTime, run: () => openEditTime(sub) });
    if (status.waiting) {
      rows.push({ id: 'recall', label: t(status.kind === 'held' ? 'mail-outbox-discard' : status.canEditTime ? 'mail-outbox-cancel-scheduled' : 'outbox-recall-to-drafts'), icon: ACTION_ICONS.outboxRecall, run: () => cancel(sub.id) });
      if (status.kind !== 'held') rows.push({ id: 'edit-message', label: t('outbox-recall-edit'), icon: ACTION_ICONS.outboxEdit, run: () => recall(sub.id) });
    }
    if (status.canSendAgain && !outboxHasActiveSibling(sub, app.outbox())) rows.push({ id: 'send-again', label: t('outbox-send-again'), icon: ACTION_ICONS.outboxSendAgain, run: () => sendAgain(sub.id) });
    if (canDelete(sub)) rows.push({ id: 'delete', label: t('outbox-delete'), icon: ACTION_ICONS.outboxDelete, separatorBefore: true, run: () => { setDeleteIds([sub.id]); } });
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
        <h2 class={css.title}>{t('mail-outbox-label')}</h2>
        <div class={css.headerActions}>
          <RangeSelectionToggle selection={bulk} themedTooltip/>
          <button type="button" class={`btn btn--ghost ${a11y.iconButton}`} aria-label={t('mail-outbox-refresh')} data-tooltip={t('mail-outbox-refresh')} disabled={app.outboxLoading()} onClick={() => refresh()}>
            <Icon name={ACTION_ICONS.refresh}/>
          </button>
        </div>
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
        <div class="outbox__list">
        <div class={css.columns} aria-hidden="true"><span class={css.columnSubject}>{t('mail-subject')}</span><span class={css.columnDate}>{t('mail-date')}</span></div>
        <ul ref={list} class={`outbox__items ${css.items}`}>
          <For each={rows()}>
            {(sub) => {
              const state = () => outboxStateOf(sub, now());
              const held = () => state() === 'held';
              const waiting = () => held() || state() === 'scheduled' || state() === 'holding';
              const message = () => app.outboxMessages()[outboxEmailId(sub)];
              const subject = () => message()?.subject;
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
                  <span class={`outbox__state outbox__state--${state()} ${css.state} ${css.stateOf[state()]}`} data-testid={state()==='scheduled'?'outbox-scheduled-badge':undefined}>
                    {t(state()==='holding'&&outboxStatus(sub,now()).kind==='retrying'?'outbox-status-retrying':STATE_LABEL[state()])}
                  </span>
                  <span class={`outbox__when ${css.when}`}>{whenText(sub, now())}</span>
                  <span class={`outbox__subject ${css.subject}`}>
                    {subject() ? isolate(subject()!) : t(message() ? 'mail-outbox-no-subject' : app.outboxLoading() ? 'outbox-reader-loading' : 'outbox-reader-unavailable')}
                  </span>
                    <Show when={recipients() !== ''}>
                      <span class={`outbox__to ${css.to}`}>{t('mail-outbox-to', { recipients: recipients() })}</span>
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
                  <Show when={state() === 'failed' && !outboxHasActiveSibling(sub, app.outbox())}>
                    <span class={`outbox__actions ${css.actions}`}>
                      <button type="button" class={`btn btn--ghost ${a11y.focusable} ${css.action}`} data-action="send-again" disabled={busy(sub.id)} onClick={() => void sendAgain(sub.id)}>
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
                        disabled={busy(sub.id)} onClick={() => void sendNow(sub.id)}
                      >
                        {t(held() ? 'mail-outbox-release' : 'mail-outbox-send-now')}
                      </button>
                      <Show when={isPendingSchedule(sub)}>
                        <button
                          type="button"
                          class={`btn btn--ghost ${a11y.focusable} ${css.action}`}
                          data-action="edit-time"
                          disabled={busy(sub.id)} onClick={() => openEditTime(sub)}
                        >
                          {t('outbox-edit-time')}
                        </button>
                      </Show>
                      <Show when={!held()}>
                        <button
                          type="button"
                          class={`btn btn--ghost ${a11y.focusable} ${css.action}`}
                          data-action="recall-edit"
                          disabled={busy(sub.id)} onClick={() => void recall(sub.id)}
                        >
                          {t('outbox-recall-edit')}
                        </button>
                      </Show>
                      <button
                        type="button"
                        class={`btn btn--ghost ${a11y.focusable} ${css.action}`}
                        data-action="cancel"
                        disabled={busy(sub.id)} onClick={() => void cancel(sub.id)}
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
        </div>
      </Show>
      <Show when={selected()?.id} keyed>{(id) => {
        const opened = selected()!;
        return <aside class="outbox__reader"><OutboxDetail sub={byId(id) ?? opened} now={now()} busy={busy(id)} runAction={runAction}
          sharedMessage={outboxHasActiveSibling(byId(id) ?? opened,app.outbox())}
          onEditTime={openEditTime} onDelete={sub => setDeleteIds([sub.id])} onClose={closeReader} /></aside>;
      }}</Show>
      </div>
      <RangeSelectionBar selection={bulk} total={rows().length} actions={[
       {id:'send-now',label:t('mail-outbox-send-now'),icon:ACTION_ICONS.outboxSendNow,disabled:!selectionHas(isPendingSchedule),run:()=>bulk.run(async id=>{if(scheduled().some(sub=>sub.id===id))await sendNow(id);})},
       {id:'recall',label:t('outbox-recall-to-drafts'),icon:'edit',disabled:!selectionHas(canRecall),run:()=>bulk.run(async id=>{const sub=byId(id);if(sub&&canRecall(sub))await cancel(id);})},
       {id:'delete',label:t('outbox-delete'),icon:'delete',disabled:!selectionHas(canDelete),run:()=>{setDeleteIds(rows().filter(sub=>bulk.selected().has(sub.id)&&!busy(sub.id)&&canDelete(sub)).map(sub=>sub.id));}},
      ]}/>
      <ConfirmDialog open={deleteIds().length>0} title={t('outbox-delete-confirm')} confirmLabel={t('outbox-delete')}
        onConfirm={confirmDelete} onCancel={()=>setDeleteIds([])} describeError={()=>t('outbox-delete-failed',{error:''})}>
        <ul><For each={deleteIds()}>{id => {
          const sub = byId(id);
          return <li>{isolate((sub && app.outboxMessages()[outboxEmailId(sub)]?.subject) || t('mail-outbox-no-subject'))}</li>;
        }}</For></ul>
      </ConfirmDialog>
      {rowMenu.menu()}
      <Show when={editTime() && editTime()?.owner === menuOwner() && editTime()?.accountId === app.accountId() ? editTime() : undefined} keyed>
        {(edit) => <OutboxEditTime current={edit.sub.sendAt} save={(iso) => app.rescheduleOutbox(edit.sub.id, iso, edit.sub.sendAt)} onClose={() => setEditTime(undefined)} />}
      </Show>
    </section>
  );
}
