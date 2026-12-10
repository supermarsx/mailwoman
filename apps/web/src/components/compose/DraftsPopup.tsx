import {SearchInput} from '../SearchInput.tsx';
import { For, Show, createEffect, createMemo, createSignal, createUniqueId, type JSX } from 'solid-js';
import type { AccountDraftDocument } from '../../api/accountDrafts.ts';
import { t, isolate } from '../../i18n/index.ts';
import { formatRelative } from '../../i18n/format.ts';
import { createFocusTrap } from '../a11y/focusTrap.ts';
import { Icon } from '../Icon.tsx';
import { ConfirmDialog } from '../../screens/Admin/shell/ConfirmDialog.tsx';
import { toast } from '../toast/toast.ts';
import type { StoredDraft } from './drafts-store.ts';
import {
  declinedDuplicateSet, duplicateSetKey, findDuplicateDrafts, rememberDeclinedDuplicateSet,
  type DuplicateCandidate, type DuplicateContent,
} from './draftDuplicates.ts';
import './DraftsPopup.css';

// The composer's Drafts popup. Prop-first: Compose owns the data and the actions
// (open / discard keep their existing semantics); this component only presents
// them, filters, selects and reports progress.

type Kind = 'account' | 'local';
interface Row {
  id: string;
  kind: Kind;
  subject: string;
  summary: string;
  savedAt: number;
  protectedRow: boolean;
  doc?: AccountDraftDocument;
  draft?: StoredDraft;
}
type RowState = { phase: 'busy' } | { phase: 'error' };

/** One duplicate copy to move to Trash. */
export interface DuplicateMove {
  id: string;
  kind: Kind;
  /** The saved copy's revision (account drafts); null for a browser-only copy. */
  revision: string | null;
}

export interface DraftsPopupProps {
  open: boolean;
  accountDrafts: () => AccountDraftDocument[];
  localDrafts: () => StoredDraft[];
  accountSupported: boolean;
  loading: boolean;
  loadFailed: boolean;
  currentId: string | undefined;
  mount?: Node | undefined;
  onRetryLoad: () => void;
  onView?: (id:string)=>void;
  onOpenAccount: (id: string) => void;
  onOpenLocal: (draft: StoredDraft) => void;
  /** Resolves true once the confirmed upstream copy is gone. */
  onDiscardAccount: (doc: AccountDraftDocument) => Promise<boolean>;
  onDiscardLocal: (id: string) => Promise<boolean>;
  onForgetLocal?: (draft: StoredDraft) => void;
  onClose: () => void;
  /** Moves the listed duplicate copies to Trash and resolves true once they are moved.
   *  When absent no duplicate prompt is shown (the server side is not there yet). */
  onTrashDuplicates?: (moves: DuplicateMove[]) => Promise<boolean>;
  /** The account the drafts belong to; "Keep all" is remembered per account. */
  accountId?: string;
}

export function DraftsPopup(props: DraftsPopupProps): JSX.Element {
  return (
    <Show when={props.open}>
      <DraftsPopupOpen {...props} />
    </Show>
  );
}

function DraftsPopupOpen(props: DraftsPopupProps): JSX.Element {
  const uid = createUniqueId();
  const [el, setEl] = createSignal<HTMLElement>();
  // Until the user picks a tab, follow what the account supports (its list arrives after the popup opens).
  const [picked, setTab] = createSignal<Kind | null>(null);
  const tab = (): Kind => picked() ?? (accountRows().length > 0 ||
    (localRows().length === 0 && (props.accountSupported || props.loading || props.loadFailed)) ? 'account' : 'local');
  const [query, setQuery] = createSignal('');
  const [selecting, setSelecting] = createSignal(false);
  const [selected, setSelected] = createSignal<ReadonlySet<string>>(new Set<string>());
  const [states, setStates] = createSignal<Readonly<Record<string, RowState>>>({});
  const [activeId, setActiveId] = createSignal<string | null>(null);
  const [menuId, setMenuId] = createSignal<string | null>(null);
  const [confirmRows, setConfirmRows] = createSignal<Row[] | null>(null);
  const [forgetCopy,setForgetCopy]=createSignal<StoredDraft|null>(null);
  const [announce, setAnnounce] = createSignal('');
  let searchInput: HTMLInputElement | undefined;

  createFocusTrap(el, {
    onEscape: () => {
      if (confirmRows() !== null || forgetCopy() || dupConfirm()) return;
      if (menuId() !== null) setMenuId(null);
      else props.onClose();
    },
    initialFocus: () => searchInput,
  });

  const accountRows = createMemo<Row[]>(() => {
    const recoveryIds = new Set(props.localDrafts().map(draft => draft.id));
    return props.accountDrafts().filter(doc =>
      doc.status === 'saved' && doc.backingDraftPresent!==false ||
      (!recoveryIds.has(doc.id) && (doc.status === 'uncertain' || doc.revision))
    ).map((doc) => ({
      id: doc.id, kind: 'account' as const, subject: doc.summary.subject ?? '', summary: doc.state?.to ?? '',
      savedAt: doc.savedAt * 1000, protectedRow: doc.status === 'uncertain', doc,
    }));
  });
  const localRows = createMemo<Row[]>(() => {
    const remote = new Set(accountRows().map(row => row.id));
    const recovery = new Map(props.accountDrafts().filter(doc => doc.status === 'uncertain'||doc.backingDraftPresent===false).map(doc => [doc.id, doc]));
    return props.localDrafts().filter((d) => !remote.has(d.id)).map((draft) => {
      const doc = recovery.get(draft.id);
      const sameCopy = doc && doc.revision === (draft.serverRevision ?? null) &&
        (!draft.serverOperationId || draft.serverOperationId === doc.operationId);
      return {
        id: draft.id, kind: 'local' as const, subject: draft.subject, summary: draft.to, savedAt: draft.savedAt,
        protectedRow: draft.serverStatus === 'uncertain' || doc?.status==='uncertain',
        draft: doc?.status==='uncertain' ? {...draft,serverStatus:'uncertain' as const} : draft,
        ...(sameCopy ? {doc} : {}),
      };
    });
  });
  const rows = createMemo<Row[]>(() => {
    const q = query().trim().toLowerCase();
    return [...(tab() === 'account' ? accountRows() : localRows())]
      .filter((r) => q === '' || r.subject.toLowerCase().includes(q) || r.summary.toLowerCase().includes(q))
      .sort((a, b) => b.savedAt - a.savedAt);
  });
  // Older drafts that are identical and have no recipients (see draftDuplicates.ts).
  const duplicateGroups = createMemo(() => {
    if (!props.onTrashDuplicates) return [];
    const candidates: DuplicateCandidate[] = [];
    for (const r of accountRows()) {
      if (r.protectedRow || r.id === props.currentId || !r.doc?.state) continue;
      candidates.push({ id: r.id, savedAt: r.savedAt, tied: r.doc.status === 'saved', content: r.doc.state });
    }
    for (const r of localRows()) {
      if (r.protectedRow || r.id === props.currentId || !r.draft) continue;
      const d = r.draft;
      const content: DuplicateContent = {
        ...d, ...(d.inline ? { inline: d.inline.map(i => ({ blobId: i.blobId, cid: i.cid, name: i.name, size: i.size })) } : {}),
      };
      candidates.push({ id: r.id, savedAt: r.savedAt, tied: Boolean(d.serverRevision), content });
    }
    return findDuplicateDrafts(candidates);
  });
  const duplicateKey = createMemo(() => duplicateSetKey(duplicateGroups()));
  const [dupConfirm, setDupConfirm] = createSignal(false);
  const [dupBusy, setDupBusy] = createSignal(false);
  const [dupHandled, setDupHandled] = createSignal<string | null>(null);
  const showDuplicates = (): boolean =>
    duplicateGroups().length > 0 && dupHandled() !== duplicateKey() && !declinedDuplicateSet(props.accountId ?? '', duplicateKey());
  const duplicateMoves = (): string[] => duplicateGroups().flatMap(g => g.move);
  const declineDuplicates = (): void => {
    rememberDeclinedDuplicateSet(props.accountId ?? '', duplicateKey());
    setDupHandled(duplicateKey());
    setDupConfirm(false);
  };
  async function moveDuplicates(): Promise<void> {
    const mover = props.onTrashDuplicates;
    const key = duplicateKey();
    const moves: DuplicateMove[] = duplicateMoves().flatMap((id) => {
      const r = rowById(id);
      return r ? [{ id, kind: r.kind, revision: r.doc?.revision ?? r.draft?.serverRevision ?? null }] : [];
    });
    setDupConfirm(false);
    if (!mover || moves.length === 0) return;
    setDupBusy(true);
    let ok = false;
    try { ok = await mover(moves); } catch { ok = false; }
    setDupBusy(false);
    if (ok) {
      setDupHandled(key);
      setAnnounce(t('mail-drafts-dup-done', { count: moves.length }));
    } else {
      toast.error(t('mail-drafts-dup-failed'));
    }
  }
  const total = (): number => accountRows().length + localRows().length;
  const rowById = (id: string): Row | undefined => [...accountRows(), ...localRows()].find((r) => r.id === id);
  const selectable = (): Row[] => rows().filter((r) => !r.protectedRow);
  const selectedRows = (): Row[] => [...selected()].map(rowById).filter((r): r is Row => r !== undefined);

  // Keep the selection to rows that still exist.
  createEffect(() => {
    const live = new Set([...accountRows(), ...localRows()].map((r) => r.id));
    const next = [...selected()].filter((id) => live.has(id));
    if (next.length !== selected().size) setSelected(new Set(next));
  });

  const label = (r: Row): string => (r.subject.trim() !== '' ? r.subject : t('mail-no-subject'));
  const toggle = (id: string): void => { setSelected((s) => { const n = new Set<string>(s); if (n.has(id)) n.delete(id); else n.add(id); return n; }); };
  const setState = (id: string, s: RowState | null): void => { setStates((m) => { const n = { ...m }; if (s) n[id] = s; else delete n[id]; return n; }); };

  function open(r: Row): void {
    setMenuId(null);
    if (r.kind === 'account') props.onOpenAccount(r.id);
    else props.onOpenLocal(r.draft!);
  }

  async function discardOne(r: Row): Promise<boolean> {
    setState(r.id, { phase: 'busy' });
    let ok = false;
    try {
      if (r.doc) ok = await props.onDiscardAccount(r.doc);
      else ok = await props.onDiscardLocal(r.id);
    } catch { ok = false; }
    setState(r.id, ok ? null : { phase: 'error' });
    return ok;
  }
  async function discardMany(rows: Row[]): Promise<void> {
    const list = rows.slice().sort((a, b) => Number(a.id === props.currentId) - Number(b.id === props.currentId)); // the open draft last
    if (list.length === 0) return;
    const notice = toast.info(t(list.length === 1 ? 'mail-draft-discarding' : 'mail-drafts-popup-discarding'), { busy: true, duration: Infinity, testId: 'draft-discard-progress' });
    let done = 0;
    let failed = 0;
    try {
      for (const r of list) { if (await discardOne(r)) done += 1; else failed += 1; }
      setAnnounce(failed === 0 ? t('mail-drafts-popup-announce-done', { count: done }) : t('mail-drafts-popup-announce-failed', { done, failed }));
    } finally { toast.dismiss(notice); }
  }

  const askDiscard = (ids: string[]): void => {
    setMenuId(null);
    const rows = ids.map(rowById).filter((r): r is Row => r !== undefined);
    if (rows.length > 0) setConfirmRows(rows);
  };

  function focusRow(id: string): void {
    setActiveId(id);
    queueMicrotask(() => el()?.querySelector<HTMLElement>(`[data-row-main="${CSS.escape(id)}"]`)?.focus());
  }
  function onRowKey(e: KeyboardEvent, r: Row): void {
    const list = rows();
    const i = list.findIndex((x) => x.id === r.id);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = list[Math.max(0, Math.min(list.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
      if (next) focusRow(next.id);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const next = e.key === 'Home' ? list[0] : list[list.length - 1];
      if (next) focusRow(next.id);
    } else if (e.key === ' ') {
      e.preventDefault();
      if (!r.protectedRow) { setSelecting(true); toggle(r.id); }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      open(r);
    } else if (e.key === 'Delete') {
      e.preventDefault();
      askDiscard(selected().has(r.id) ? [...selected()] : [r.id]);
    }
  }
  const tabbable = (r: Row): boolean => {
    const active = activeId();
    return active !== null && rows().some((x) => x.id === active) ? active === r.id : rows()[0]?.id === r.id;
  };

  const confirmBody = (): string => {
    const accountBacked = (confirmRows() ?? []).map(r => r.kind === 'account' || r.protectedRow || Boolean(r.draft?.serverRevision));
    return [
      accountBacked.includes(true) ? t('mail-drafts-popup-confirm-account') : '',
      accountBacked.includes(false) ? t('mail-drafts-popup-confirm-local') : '',
    ].filter(Boolean).join(' ');
  };
  const showLoadError = (): boolean => tab() === 'account' && props.loadFailed && accountRows().length === 0;
  const showLoading = (): boolean => tab() === 'account' && props.loading && accountRows().length === 0 && !props.loadFailed;

  return (
    <>
      <div class="drafts-popup__scrim" data-testid="compose-drafts-scrim" onClick={() => props.onClose()} />
      <section
        ref={setEl}
        class="drafts-popup"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-title`}
        tabindex="-1"
        data-testid="compose-drafts"
      >
        <header class="drafts-popup__head">
          <h3 class="drafts-popup__title" id={`${uid}-title`}>{t('mail-compose-drafts')}</h3>
          <span class="drafts-popup__count" data-testid="drafts-popup-count">{t('mail-drafts-popup-count', { count: total() })}</span>
          <button type="button" class="btn btn--ghost" aria-label={t('mail-compose-close')} onClick={() => props.onClose()}><Icon name="close" /></button>
        </header>
        <div class="drafts-popup__tools">
          <SearchInput
            ref={searchInput}
            
            class="drafts-popup__search"
            aria-label={t('mail-drafts-popup-search')}
            placeholder={t('mail-drafts-popup-search')}
            value={query()}
            onInput={(e) => setQuery(e.currentTarget.value)}
          />
          <div class="drafts-popup__tabs" role="tablist" aria-label={t('mail-compose-drafts')}>
            <button type="button" role="tab" class="drafts-popup__tab" aria-selected={tab() === 'account'} id={`${uid}-tab-account`} aria-controls={`${uid}-panel`}
              onClick={() => { setTab('account'); setSelected(new Set<string>()); }}>{t('mail-draft-account-list')} ({accountRows().length})</button>
            <button type="button" role="tab" class="drafts-popup__tab" aria-selected={tab() === 'local'} id={`${uid}-tab-local`} aria-controls={`${uid}-panel`}
              onClick={() => { setTab('local'); setSelected(new Set<string>()); }}>{t('mail-drafts-popup-tab-local')} ({localRows().length})</button>
          </div>
          <div class="drafts-popup__bar">
            <Show
              when={selecting()}
              fallback={<button type="button" class="btn btn--ghost" disabled={selectable().length === 0} onClick={() => setSelecting(true)}>{t('mail-drafts-popup-select')}</button>}
            >
              <button type="button" class="btn btn--ghost" disabled={selectable().length === 0} onClick={() => setSelected(new Set(selectable().map((r) => r.id)))}>{t('mail-drafts-popup-select-all')}</button>
              <button type="button" class="btn btn--ghost" disabled={selected().size === 0} onClick={() => setSelected(new Set<string>())}>{t('mail-drafts-popup-clear')}</button>
              <span class="drafts-popup__spacer" />
              <span data-testid="drafts-popup-selected">{t('mail-drafts-popup-selected', { count: selected().size })}</span>
              <button type="button" class="btn btn--ghost" disabled={selected().size !== 1} onClick={() => { const r = selectedRows()[0]; if (r) open(r); }}>{t('mail-drafts-popup-open')}</button>
              <button type="button" class="btn btn--ghost drafts-popup__danger" disabled={selected().size === 0} aria-haspopup="dialog" onClick={() => askDiscard([...selected()])}>{t('mail-drafts-popup-discard-selected')}</button>
              <button type="button" class="btn btn--ghost" onClick={() => { setSelecting(false); setSelected(new Set<string>()); }}>{t('mail-drafts-popup-done')}</button>
            </Show>
          </div>
        </div>
        <Show when={showDuplicates()}>
          <div class="drafts-popup__dup" role="group" data-testid="drafts-popup-dup" aria-label={t('mail-drafts-dup-label')}>
            <p class="drafts-popup__dup-text">{t('mail-drafts-dup-notice', { count: duplicateMoves().length })}</p>
            <button type="button" class="btn btn--ghost" data-testid="drafts-popup-dup-review" disabled={dupBusy()} onClick={() => setDupConfirm(true)}>{t('mail-drafts-dup-review')}</button>
            <button type="button" class="btn btn--ghost" data-testid="drafts-popup-dup-keep" disabled={dupBusy()} onClick={declineDuplicates}>{t('mail-drafts-dup-keep')}</button>
          </div>
        </Show>
        <div class="drafts-popup__body" role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${tab()}`}>
          <Show when={showLoadError()}>
            <p class="drafts-popup__state" role="alert">
              {t('mail-drafts-popup-load-failed')}
              <button type="button" class="btn btn--ghost" onClick={() => props.onRetryLoad()}>{t('mail-drafts-popup-retry')}</button>
            </p>
          </Show>
          <Show when={showLoading()}>
            <p class="drafts-popup__state" role="status">{t('mail-draft-loading')}</p>
          </Show>
          <Show when={rows().length === 0 && !showLoadError() && !showLoading()}>
            <p class="drafts-popup__state" data-testid="drafts-popup-empty">
              {query().trim() !== ''
                ? t('mail-drafts-popup-no-match', { query: query().trim() })
                : tab() === 'account'
                  ? props.accountSupported ? t('mail-drafts-popup-empty-account') : t('mail-draft-status-unsupported')
                  : t('mail-compose-drafts-empty')}
            </p>
          </Show>
          <Show when={rows().length > 0}>
            <ul class="drafts-popup__list">
              <For each={rows()}>
                {(r) => {
                  const state = (): RowState | undefined => states()[r.id];
                  const current = (): boolean => r.id === props.currentId;
                  return (
                    <li class="drafts-popup__row" data-testid={`drafts-popup-row-${r.id}`} data-selected={selected().has(r.id)} data-current={current()}>
                      <Show when={selecting()}>
                        <input
                          type="checkbox"
                          tabindex="-1"
                          aria-label={t('mail-drafts-popup-select-row', { subject: label(r) })}
                          checked={selected().has(r.id)}
                          disabled={r.protectedRow || state()?.phase === 'busy'}
                          onChange={() => toggle(r.id)}
                        />
                      </Show>
                      <button
                        type="button"
                        class="drafts-popup__main"
                        data-row-main={r.id}
                        data-testid={r.kind === 'account' ? `draft-resume-account-${r.id}` : `draft-resume-${r.id}`}
                        tabindex={tabbable(r) ? 0 : -1}
                        aria-current={current() ? 'true' : undefined}
                        disabled={(r.kind === 'account' && props.loading) || state()?.phase === 'busy'}
                        onFocus={() => setActiveId(r.id)}
                        onKeyDown={(e) => onRowKey(e, r)}
                        onClick={() => (selecting() && !r.protectedRow ? toggle(r.id) : open(r))}
                      >
                        <span class="drafts-popup__line1">
                          <span class="drafts-popup__subject" classList={{ 'drafts-popup__subject--empty': r.subject.trim() === '' }}>
                            {r.subject.trim() === '' ? t('mail-no-subject') : isolate(r.subject)}
                          </span>
                          <Show when={r.savedAt > 0}><span class="drafts-popup__when">{formatRelative(r.savedAt)}</span></Show>
                        </span>
                        <span class="drafts-popup__line2">
                          <span class="drafts-popup__summary">{r.summary.trim() !== '' ? isolate(r.summary) : t('mail-compose-drafts-no-recipient')}</span>
                          <Show when={current()}><span class="drafts-popup__badge drafts-popup__badge--current">{t('mail-drafts-popup-current')}</span></Show>
                          <span class="drafts-popup__badge">{t(r.protectedRow||r.doc?.backingDraftPresent===false?'mail-draft-preview-recovery':r.kind === 'account' ? 'mail-drafts-popup-badge-account' : 'mail-drafts-popup-badge-local')}</span>
                        </span>
                        <Show when={state()?.phase === 'busy'}><span class="drafts-popup__line2">{t('mail-drafts-popup-discarding')}</span></Show>
                        <Show when={state()?.phase === 'error'}><span class="drafts-popup__error" role="alert">{t('mail-drafts-popup-row-failed')}</span></Show>
                      </button>
                      <Show when={state()?.phase === 'error'}>
                        <button
                          type="button"
                          class="btn btn--ghost"
                          onClick={() => void discardOne(r).then((ok) => setAnnounce(ok ? t('mail-drafts-popup-announce-done', { count: 1 }) : t('mail-drafts-popup-announce-failed', { done: 0, failed: 1 })))}
                        >{t('mail-drafts-popup-retry')}</button>
                      </Show>
                      <Show when={props.onView}><button type="button" class="btn btn--ghost" aria-label={t('mail-draft-view')} title={t('mail-draft-view')} disabled={state()?.phase==='busy'} onClick={()=>props.onView?.(r.id)}><Icon name="eye"/></button></Show>
                      <button
                        type="button"
                        class="drafts-popup__more"
                        aria-haspopup="menu"
                        aria-expanded={menuId() === r.id}
                        aria-label={t('mail-drafts-popup-more', { subject: label(r) })}
                        disabled={state()?.phase === 'busy'}
                        onClick={() => setMenuId(menuId() === r.id ? null : r.id)}
                      ><Icon name="more" /></button>
                      <Show when={menuId() === r.id}>
                        <div class="drafts-popup__menu" role="menu"><Show when={props.onView}><button type="button" role="menuitem" onClick={()=>props.onView?.(r.id)}>{t('mail-draft-view')}</button></Show>
                          <button type="button" role="menuitem" onClick={() => open(r)}>{t('mail-drafts-popup-open')}</button>
                          <button type="button" role="menuitem" class="drafts-popup__danger" onClick={() => askDiscard([r.id])}>{t('mail-drafts-popup-discard')}</button>
                          <Show when={(r.protectedRow||r.doc?.backingDraftPresent===false)&&!current()&&props.onForgetLocal&&r.draft}>{copy=><button type="button" role="menuitem" class="drafts-popup__danger" onClick={()=>{setMenuId(null);setForgetCopy(copy());}}>{t('mail-draft-forget-browser')}</button>}</Show>
                        </div>
                      </Show>
                    </li>
                  );
                }}
              </For>
            </ul>
          </Show>
        </div>
        <footer class="drafts-popup__foot">{tab() === 'account' ? t('mail-draft-quota-help') : t('mail-drafts-popup-local-hint')}</footer>
        <p class="drafts-popup__sr" role="status" aria-live="polite" data-testid="drafts-popup-live">{announce()}</p>
        <ConfirmDialog
          open={confirmRows() !== null}
          testId="drafts-popup-confirm"
          mount={props.mount}
          title={t('mail-drafts-popup-confirm-title', { count: confirmRows()?.length ?? 0 })}
          body={confirmBody()}
          confirmLabel={t('mail-draft-discard-action')}
          cancelLabel={t('mail-draft-keep-editing')}
          onCancel={() => setConfirmRows(null)}
          onConfirm={() => {
            const rows = confirmRows() ?? [];
            setConfirmRows(null);
            void discardMany(rows);
          }}
        >
          <ul class="drafts-popup__confirm-list">
            <For each={confirmRows()}>{(r) => <li>{r.subject.trim() === '' ? t('mail-no-subject') : isolate(r.subject)}</li>}</For>
          </ul>
        </ConfirmDialog>
        <ConfirmDialog open={forgetCopy()!==null} mount={props.mount} title={t('mail-draft-forget-browser')}
          body={t('mail-drafts-popup-confirm-local')} confirmLabel={t('mail-draft-forget-browser')} cancelLabel={t('mail-draft-keep-editing')}
          onCancel={()=>setForgetCopy(null)} onConfirm={()=>{const copy=forgetCopy();setForgetCopy(null);if(copy)props.onForgetLocal?.(copy);}}/>
        <ConfirmDialog
          open={dupConfirm()}
          testId="drafts-popup-dup-confirm"
          mount={props.mount}
          danger={false}
          title={t('mail-drafts-dup-title', { count: duplicateMoves().length })}
          body={t('mail-drafts-dup-body')}
          confirmLabel={t('mail-drafts-dup-confirm')}
          cancelLabel={t('mail-drafts-dup-keep')}
          onCancel={declineDuplicates}
          onConfirm={() => void moveDuplicates()}
        >
          <ul class="drafts-popup__confirm-list">
            <For each={duplicateGroups()}>{(g) => <For each={g.move}>{(id) => {
              const r = rowById(id);
              return <li>{r && r.subject.trim() !== '' ? isolate(r.subject) : t('mail-no-subject')}</li>;
            }}</For>}</For>
          </ul>
        </ConfirmDialog>
      </section>
    </>
  );
}
