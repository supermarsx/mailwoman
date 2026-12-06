// The attachment list of the composer: a summary line ("3 files · 4.1 MB of
// 32 MB"), one row per file with its size, a context menu, rename, multi-select,
// reordering by mouse, touch and keyboard, "Download all as archive" and the
// Properties dialog.
//
//   <ComposeAttachments files={attachments()} onChange={setAttachments} … />
//
// Controlled: the component keeps no copy of the list; every change goes out
// through `onChange` as a new array. Rows are addressed by position, never by
// blob id (a draft save rebinds blob ids, and one blob id can appear twice), and
// an action aimed at a row does nothing if that position no longer holds the
// same name and size.
//
// Keyboard: ONE keydown listener, on the list element. Nothing is registered on
// the document, the window or the application's shortcut registry, so a key
// acts only while focus is on a row, and the editor's own keys (Alt+Shift+Up in
// the body, Ctrl+A in the subject) never reach this code.
import { createEffect, createMemo, createSignal, createUniqueId, Index, lazy, on, onCleanup, Show, Suspense, type JSX } from 'solid-js';
import { preferenceAccountIsCurrent, type PreferenceAccount } from '../../../api/accountPreferenceLifecycle.ts';
import { attachmentDecision, type AttachmentPolicy } from '../../../api/attachmentPolicy.ts';
import { uploadBlob } from '../../../api/jmap.ts';
import { isolate, loadCatalog, t } from '../../../i18n';
import { formatBytes } from '../../../i18n/format.ts';
import { activeLocaleSignal } from '../../../i18n/registry.ts';
import { mailFeature } from '../../../state/mailFeatures.ts';
import type { StripItem } from '../../../viewers/ThumbnailStrip.tsx';
import { createContextMenu, type ContextAction } from '../../ContextMenu.tsx';
import { Icon } from '../../Icon.tsx';
import * as a11y from '../../mailA11y.css.ts';
import { toast } from '../../toast/index.ts';
import { createTouchDrag } from '../../touchDrag.ts';
import type { DraftAttachmentHandlers } from '../DraftAttachmentOpen.tsx';
import { AttachmentRow } from './AttachmentRow.tsx';
import { listMenu, rowMenu, selectionMenu, sortLabel, SORTS, type AttachmentView, type MenuFacts } from './attachmentMenu.ts';
import * as css from './attachments.css.ts';
import {
  COMPOSE_TOTAL_LIMIT_BYTES, limitState, moveOrder, permute, removeOrder, renameAt, replaceAt, reverseOrder, sameRow, sortOrder, splitExtension, totals,
  type NameCheck,
} from './model.ts';
import { addedOrder, allHaveAddedAt, type ComposeAttachment } from './origin.ts';
import {
  afterOutsideChange, all, clear, indices, isSelected, moveBlock, moveBlockTo, only, range, remap, sortWithin, target, toggle,
  type BlockTarget, type Selection,
} from './selection.ts';

const PropertiesDialog = lazy(() => import('./AttachmentPropertiesDialog.tsx'));

/** The drag payload of a row. The composer's drop zone does not treat this type as content. */
export const COMPOSE_ATTACHMENT_DRAG_TYPE = 'application/x-mailwoman-compose-attachment';
/** The view is a choice of this device, not a synced setting. */
export const VIEW_STORAGE_KEY = 'mailwoman.compose.attachments.view';

export interface ComposeAttachmentsProps extends DraftAttachmentHandlers {
  files: readonly ComposeAttachment[];
  onChange: (next: ComposeAttachment[]) => void;
  /** Images placed in the body: read only, for the count and size in the summary. */
  inline?: readonly { size: number }[] | undefined;
  /** The account the draft belongs to; open and download need it to be the current one. */
  owner: PreferenceAccount | null;
  accountId: string | null | undefined;
  downloadUrl: string | null;
  uploadUrl?: string | null | undefined;
  maxUploadSize?: number | undefined;
  policy?: AttachmentPolicy | null | undefined;
  /** False for a protected draft: no open, download or archive. */
  readable: boolean;
  /** True while sending: nothing can be changed. */
  disabled?: boolean | undefined;
  /** False once the composer no longer owns its draft (account switched): late results are dropped. */
  current?: (() => boolean) | undefined;
  subject?: string | undefined;
  onAttachFiles?: ((files: File[]) => void | Promise<void>) | undefined;
  /** The message limit in raw bytes; defaults to the 32 MiB the engine enforces. */
  limitBytes?: number | undefined;
  /** Reads the subject of the message a file was taken from, for Properties. `null`: the message is gone. */
  messageSubject?: ((emailId: string, signal: AbortSignal) => Promise<string | null>) | undefined;
  onOpenMessage?: ((emailId: string) => void) | undefined;
}

type MenuTarget = { kind: 'row'; index: number; name: string; size: number } | { kind: 'list' };
type CheckedName = Extract<NameCheck, { ok: true }>;

function readView(): AttachmentView {
  try { return localStorage.getItem(VIEW_STORAGE_KEY) === 'list' ? 'list' : 'chips'; } catch { return 'chips'; }
}
function storeView(view: AttachmentView): void {
  try { localStorage.setItem(VIEW_STORAGE_KEY, view); } catch { /* the choice lasts for this composer only */ }
}
const sameList = (a: readonly ComposeAttachment[], b: readonly ComposeAttachment[]): boolean =>
  a.length === b.length && a.every((file, i) => file.name === b[i]!.name && file.size === b[i]!.size);
const isContiguous = (sorted: readonly number[]): boolean => sorted.every((value, i) => i === 0 || value === sorted[i - 1]! + 1);

export function ComposeAttachments(props: ComposeAttachmentsProps): JSX.Element {
  void loadCatalog('compose-attachments');
  const instance = createUniqueId();
  let listElement: HTMLUListElement | undefined;
  let attachInput: HTMLInputElement | undefined;
  let replaceInput: HTMLInputElement | undefined;
  const rows: (HTMLLIElement | undefined)[] = [];
  let disposed = false;
  let archiveAbort: AbortController | undefined;
  let replaceTarget: { index: number; name: string; size: number } | null = null;
  let touchFrom: number | null = null;
  /** The length of the list as this component last produced or saw it. */
  let knownLength = props.files.length;

  const [selection, setSelection] = createSignal<Selection>(clear());
  const [focusIndex, setFocusIndex] = createSignal(0);
  const [renaming, setRenaming] = createSignal<{ index: number; name: string; size: number } | null>(null);
  const [drop, setDrop] = createSignal<{ index: number; after: boolean } | null>(null);
  const [dragging, setDragging] = createSignal<number[] | null>(null);
  const [view, setViewSignal] = createSignal<AttachmentView>(readView());
  const [status, setStatus] = createSignal('');
  const [archiveBusy, setArchiveBusy] = createSignal(false);
  const [menuTarget, setMenuTarget] = createSignal<MenuTarget>({ kind: 'list' });
  const [properties, setProperties] = createSignal<number[] | null>(null);

  onCleanup(() => { disposed = true; archiveAbort?.abort(); });
  const live = (): boolean => !disposed && (props.current?.() ?? true);
  const disabled = (): boolean => props.disabled === true;
  const limit = (): number => props.limitBytes ?? COMPOSE_TOTAL_LIMIT_BYTES;
  const sum = createMemo(() => totals(props.files));
  const state = createMemo(() => limitState(sum().bytes, limit()));
  const announce = (message: string): void => { setStatus(message); };
  const rtl = (): boolean => {
    const declared = listElement?.closest('[dir]')?.getAttribute('dir');
    if (declared === 'rtl' || declared === 'ltr') return declared === 'rtl';
    return listElement !== undefined && getComputedStyle(listElement).direction === 'rtl';
  };

  // A change of length that did not come from here: rows appended at the end keep the
  // selection, anything else clears it. A blob-id rebind changes no length and no position.
  createEffect(on(() => props.files.length, (length) => {
    if (length !== knownLength) { setSelection(current => afterOutsideChange(current, knownLength, length)); knownLength = length; }
    if (focusIndex() >= length) setFocusIndex(Math.max(0, length - 1));
    rows.length = length;
  }));
  // An open rename field or Properties dialog follows its row; it closes when the row is no longer there.
  createEffect(() => {
    const field = renaming();
    if (field && (disabled() || !sameRow(props.files, field.index, field))) setRenaming(null);
    const shown = properties();
    if (shown && shown.some(index => index >= props.files.length)) setProperties(null);
  });

  // ── Changing the list ──────────────────────────────────────────────────────

  function emit(next: ComposeAttachment[], nextSelection: Selection): void {
    knownLength = next.length;
    props.onChange(next);
    setSelection(nextSelection);
  }
  /** Applies a change with an announcement and, when `undoable`, a toast whose action restores list and selection. */
  function change(next: ComposeAttachment[], nextSelection: Selection, message: string, undoable: boolean): void {
    const before = [...props.files], beforeSelection = selection();
    emit(next, nextSelection);
    announce(message);
    if (!undoable) return;
    toast.info(message, {
      id: `${instance}-undo`,
      action: {
        label: t('compose-attachments-undo'),
        run: () => {
          if (!live() || disabled() || !sameList(props.files, next)) { announce(t('compose-attachments-undo-stale')); return; }
          emit(before, beforeSelection);
          announce(t('compose-attachments-undone'));
        },
      },
    });
  }
  const hasFocus = (): boolean => listElement !== undefined && listElement.contains(document.activeElement);
  function focusRow(index: number): void {
    const clamped = Math.min(props.files.length - 1, Math.max(0, index));
    setFocusIndex(clamped);
    rows[clamped]?.focus();
  }
  /** Rearranges the list by `order`; selection and the focused row follow their files. */
  function reorder(order: readonly number[], message: string, undoable: boolean): void {
    const focused = order.indexOf(focusIndex()), hadFocus = hasFocus();
    change(permute(props.files, order), remap(selection(), order), message, undoable);
    if (focused >= 0) { setFocusIndex(focused); if (hadFocus) queueMicrotask(() => rows[focused]?.focus()); }
  }
  const stale = (): void => { announce(t('compose-attachments-stale')); };
  const movedText = (name: string, position: number): string =>
    t('compose-attachments-moved', { name: isolate(name), position, total: props.files.length });

  function moveRow(index: number, where: BlockTarget): void {
    const length = props.files.length;
    const to = where === 'first' ? 0 : where === 'last' ? length - 1 : index + (where === 'previous' ? -1 : 1);
    if (to < 0 || to >= length || to === index) return;
    const name = props.files[index]!.name;
    reorder(moveOrder(length, index, to), movedText(name, to + 1), false);
  }
  function moveSelection(where: BlockTarget): void {
    const order = moveBlock(props.files.length, selection(), where);
    if (!order) return;
    reorder(order, '', false);
    const now = indices(selection());
    announce(t('compose-attachments-moved-block', { from: now[0]! + 1, to: now[now.length - 1]! + 1, total: props.files.length }));
  }
  /** Alt+arrows and the Move items: the selection as a block when the row is part of one, otherwise the row. */
  function moveTargets(index: number, where: BlockTarget): void {
    if (target(selection(), index).length > 1) moveSelection(where);
    else moveRow(index, where);
  }
  /** A drop in front of the row now at `before`. */
  function dropAt(from: number, before: number): void {
    const moving = dragging() ?? [from];
    const order = moveBlockTo(props.files.length, { picked: new Set(moving), anchor: null }, before);
    if (!order) return;
    const name = props.files[from]?.name ?? '';
    reorder(order, '', false);
    if (moving.length > 1) {
      const now = moving.map(index => order.indexOf(index)).sort((a, b) => a - b);
      announce(t('compose-attachments-moved-block', { from: now[0]! + 1, to: now[now.length - 1]! + 1, total: props.files.length }));
    } else announce(movedText(name, order.indexOf(from) + 1));
  }

  function sortAll(id: string): void {
    const locale = activeLocaleSignal();
    if (id === 'reverse') { reorder(reverseOrder(props.files.length), t('compose-attachments-reversed'), true); return; }
    if (id === 'added') {
      if (allHaveAddedAt(props.files)) reorder(addedOrder(props.files), t('compose-attachments-sorted', { order: t('compose-attachments-menu-sort-added') }), true);
      return;
    }
    const sort = SORTS.find(item => item.id === id);
    if (sort) reorder(sortOrder(props.files, sort.key, sort.direction, locale), t('compose-attachments-sorted', { order: sortLabel(id) }), true);
  }
  function sortSelection(id: string): void {
    const sort = SORTS.find(item => item.id === id);
    if (sort) reorder(sortWithin(props.files, selection(), sort.key, sort.direction, activeLocaleSignal()), t('compose-attachments-sorted-selection', { order: sortLabel(id) }), true);
  }

  function removeRows(which: readonly number[]): void {
    if (which.length === 0) return;
    const hadFocus = hasFocus(), first = which[0]!;
    const order = which.length === props.files.length ? [] : removeOrder(props.files.length, which);
    const message = which.length === 1 ? t('compose-attachments-removed', { name: isolate(props.files[first]!.name) }) : t('compose-attachments-removed-count', { count: which.length });
    change(permute(props.files, order), remap(selection(), order), message, true);
    // Focus goes to the row that took the removed one's place.
    const next = Math.min(first, order.length - 1);
    if (next >= 0) { setFocusIndex(next); if (hadFocus) queueMicrotask(() => rows[next]?.focus()); }
  }
  function removeSelection(): void {
    removeRows(indices(selection()).filter(index => index < props.files.length));
  }

  function startRename(index: number): void {
    const file = props.files[index];
    if (!file || disabled()) return;
    setFocusIndex(index);
    setRenaming({ index, name: file.name, size: file.size });
  }
  function commitRename(check: CheckedName): void {
    const field = renaming();
    setRenaming(null);
    if (!field) return;
    if (!sameRow(props.files, field.index, field)) { stale(); return; }
    const notes = [
      t('compose-attachments-renamed', { old: isolate(field.name), new: isolate(check.name) }),
      ...(check.duplicate ? [t('compose-attachments-renamed-duplicate')] : []),
      ...(check.flagged ? [t('compose-attachments-renamed-flagged')] : []),
    ];
    // Only `name` changes: same blob, nothing is uploaded again.
    change(renameAt(props.files, field.index, check.name), selection(), notes.join(' '), true);
    queueMicrotask(() => rows[field.index]?.focus());
  }
  function cancelRename(): void {
    const field = renaming();
    setRenaming(null);
    if (field) queueMicrotask(() => rows[field.index]?.focus());
  }

  // ── Selection ──────────────────────────────────────────────────────────────

  function select(next: Selection): void {
    const before = selection().picked.size;
    setSelection(next);
    if (next.picked.size === 0) { if (before > 0) announce(t('compose-attachments-selection-cleared')); }
    else announce(t('compose-attachments-selected-count', { count: next.picked.size }));
  }
  const selectedBytes = (): number => totals(indices(selection()).map(index => props.files[index]).filter((file): file is ComposeAttachment => file !== undefined)).bytes;

  // ── Open, download, copy, archive, replace ─────────────────────────────────

  const item = (file: ComposeAttachment): StripItem => ({ blobId: file.blobId, name: file.name, size: file.size, mime: file.contentType ?? 'application/octet-stream' });
  const reachable = (file: ComposeAttachment | undefined): boolean =>
    file !== undefined && props.readable && props.owner !== null && preferenceAccountIsCurrent(props.owner) && (file.blobId.startsWith('mw-local:') || !!props.downloadUrl);
  const canOpen = (file: ComposeAttachment | undefined): boolean => reachable(file) && props.onOpenAttachment !== undefined;
  const canDownload = (file: ComposeAttachment | undefined): boolean => reachable(file) && props.onDownloadAttachment !== undefined && mailFeature('allowDownload');
  /** Rows the archive would hold: the attachment policy leaves out what it blocks or flags. */
  const archivable = (which?: readonly number[]): number => props.files.filter((file, index) => {
    if (which && !which.includes(index)) return false;
    if (!props.policy) return true;
    const decision = attachmentDecision(props.policy, { name: file.name, mime: file.contentType ?? 'application/octet-stream', size: Math.max(0, file.size) });
    return decision.allowed && !decision.warning;
  }).length;

  async function copy(text: string): Promise<void> {
    try { await navigator.clipboard.writeText(text); announce(t('compose-attachments-copied')); }
    catch { toast.error(t('compose-attachments-copy-failed')); announce(t('compose-attachments-copy-failed')); }
  }

  async function runArchive(which?: readonly number[]): Promise<void> {
    if (archiveBusy() || !props.readable || !mailFeature('allowDownload')) return;
    const controller = new AbortController();
    archiveAbort = controller;
    setArchiveBusy(true);
    const fail = (message: string): void => { toast.error(message); announce(message); };
    try {
      const { ArchiveError, ZIP_MAX_BYTES, ZIP_MAX_FILES, downloadComposeArchive, planArchive } = await import('./archive.ts');
      if (controller.signal.aborted || !live()) return;
      const plan = planArchive(props.files, { policy: props.policy, subject: props.subject ?? '', ...(which ? { indices: which } : {}) });
      if (plan.refusal) {
        fail(plan.refusal === 'files' ? t('compose-attachments-archive-refused-files', { max: ZIP_MAX_FILES })
          : plan.refusal === 'bytes' ? t('compose-attachments-archive-refused-bytes', { size: formatBytes(ZIP_MAX_BYTES) })
          : t('compose-attachments-archive-refused-none'));
        return;
      }
      announce(t('compose-attachments-archive-busy'));
      try {
        const result = await downloadComposeArchive(plan, { accountId: props.accountId, downloadUrl: props.downloadUrl, signal: controller.signal });
        if (!live()) return;
        const left = plan.blocked + plan.flagged;
        const saved = result.kind === 'zip' ? t('compose-attachments-archive-done', { count: result.count, name: isolate(result.name) }) : t('compose-attachments-archive-single', { name: isolate(result.name) });
        const message = left > 0 ? `${saved} ${t('compose-attachments-archive-left-out', { count: left })}` : saved;
        toast[left > 0 ? 'info' : 'success'](message);
        announce(message);
      } catch (error) {
        if (controller.signal.aborted) { if (!disposed) announce(t('compose-attachments-archive-cancelled')); return; }
        if (error instanceof ArchiveError && error.failure === 'file') fail(t('compose-attachments-archive-failed-file', { name: isolate(error.fileName ?? '') }));
        else if (error instanceof ArchiveError && error.failure === 'bytes') fail(t('compose-attachments-archive-refused-bytes', { size: formatBytes(ZIP_MAX_BYTES) }));
        else fail(t('compose-attachments-archive-failed'));
      }
    } catch {
      fail(t('compose-attachments-archive-failed'));
    } finally {
      if (archiveAbort === controller) archiveAbort = undefined;
      if (!disposed) setArchiveBusy(false);
    }
  }
  const cancelArchive = (): void => { archiveAbort?.abort(); };

  const canReplace = (): boolean => !!props.uploadUrl && !!props.accountId;
  /** Uploads `file` and swaps blob, size and type of the row in place. The row keeps its name when the extension matches; it is kept as it was on any failure. */
  async function replaceWith(aim: { index: number; name: string; size: number }, file: File): Promise<void> {
    const fail = (message: string): void => { toast.error(message); announce(message); };
    if (disabled() || !props.uploadUrl || !props.accountId) return;
    if (!sameRow(props.files, aim.index, aim)) { stale(); return; }
    const name = isolate(file.name);
    if (file.size === 0) { fail(t('compose-attachments-replace-refused-empty', { name })); return; }
    const cap = Math.min(props.maxUploadSize ?? Number.POSITIVE_INFINITY, limit());
    if (file.size > cap) { fail(t('compose-attachments-replace-refused-size', { name, limit: formatBytes(cap) })); return; }
    if (props.policy && !attachmentDecision(props.policy, { name: file.name, mime: file.type, size: file.size }).allowed) { fail(t('compose-attachments-replace-refused-blocked', { name })); return; }
    try {
      const uploaded = await uploadBlob(props.uploadUrl, props.accountId, file);
      if (!live() || disabled()) return;
      if (!sameRow(props.files, aim.index, aim)) { stale(); return; }
      const old = props.files[aim.index]!;
      const sameExtension = splitExtension(old.name).extension.toLowerCase() === splitExtension(file.name).extension.toLowerCase();
      // `origin` is left as it was: the account-draft API refuses the field until the server accepts it (plan S3).
      const next: ComposeAttachment = { ...old, blobId: uploaded.blobId, size: uploaded.size, contentType: uploaded.type || file.type || null, name: sameExtension ? old.name : file.name };
      change(replaceAt(props.files, aim.index, next), selection(), t('compose-attachments-replaced', { old: isolate(old.name), new: isolate(next.name) }), true);
    } catch {
      if (live()) fail(t('compose-attachments-replace-failed', { name }));
    }
  }

  function setView(next: AttachmentView): void {
    setViewSignal(next);
    storeView(next);
  }

  // ── Menu ───────────────────────────────────────────────────────────────────

  const facts = (): MenuFacts => ({
    count: props.files.length, readable: props.readable, canOpen: false, canDownload: false, downloadAllowed: mailFeature('allowDownload'),
    archivable: archivable(), archiveBusy: archiveBusy(), orderAddedKnown: allHaveAddedAt(props.files),
    canAttach: props.onAttachFiles !== undefined, canReplace: canReplace(), view: view(),
  });
  function run(id: string, aim: MenuTarget): void {
    if (disabled()) return;
    const row = aim.kind === 'row' ? aim : null;
    if (row && !sameRow(props.files, row.index, row)) { stale(); return; }
    const file = row ? props.files[row.index]! : undefined;
    const picked = indices(selection());
    if (id.startsWith('sort/')) { sortAll(id.slice(5)); return; }
    if (id.startsWith('sel/sort/')) { sortSelection(id.slice(9)); return; }
    if (id.startsWith('move/') && row) { moveRow(row.index, blockTarget(id.slice(5))); return; }
    if (id.startsWith('sel/move/')) { moveSelection(blockTarget(id.slice(9))); return; }
    switch (id) {
      case 'open': if (file && canOpen(file)) props.onOpenAttachment?.(item(file)); return;
      case 'download': if (file && canDownload(file)) props.onDownloadAttachment?.(item(file)); return;
      case 'archive': void runArchive(); return;
      case 'sel/archive': void runArchive(picked); return;
      case 'archive-cancel': cancelArchive(); return;
      case 'rename': if (row) startRename(row.index); return;
      case 'replace': if (row) { replaceTarget = { index: row.index, name: row.name, size: row.size }; replaceInput?.click(); } return;
      case 'copy-name': if (file) void copy(file.name); return;
      case 'sel/copy-names': void copy(picked.map(index => props.files[index]!.name).join('\n')); return;
      case 'view/chips': setView('chips'); return;
      case 'view/list': setView('list'); return;
      case 'attach': attachInput?.click(); return;
      case 'select': if (row) select(toggle(selection(), row.index)); return;
      case 'select-all': select(all(props.files.length)); return;
      case 'clear-selection': select(clear()); return;
      case 'remove': if (row) removeRows([row.index]); return;
      case 'remove-all': removeRows(props.files.map((_, i) => i)); return;
      case 'sel/remove': removeSelection(); return;
      case 'properties': if (row) setProperties([row.index]); return;
      case 'sel/properties': setProperties(picked); return;
    }
  }
  const blockTarget = (word: string): BlockTarget => (word === 'earlier' ? 'previous' : word === 'later' ? 'next' : word === 'first' ? 'first' : 'last');
  const menuActions = (): ContextAction[] => {
    if (disabled() || props.files.length === 0) return [];
    const aim = menuTarget(), base = facts(), go = (id: string): void => run(id, aim);
    if (aim.kind === 'list') return listMenu({ ...base, selected: selection().picked.size }, go);
    const file = props.files[aim.index];
    if (!file) return [];
    const picked = indices(selection());
    if (picked.length >= 2 && isSelected(selection(), aim.index)) return selectionMenu({ ...base, indices: picked, contiguous: isContiguous(picked), archivable: archivable(picked) }, go);
    return rowMenu({ ...base, canOpen: canOpen(file), canDownload: canDownload(file), index: aim.index, selected: isSelected(selection(), aim.index) }, go);
  };
  const menu = createContextMenu({
    label: () => t('compose-attachments-menu-label'),
    scope: () => { const aim = menuTarget(); return JSON.stringify([instance, aim, props.files.length, aim.kind === 'row' ? props.files[aim.index]?.name : null, disabled()]); },
    actions: menuActions,
    restoreFocus: () => { rows[focusIndex()]?.focus(); },
  });
  const aimAt = (index: number): MenuTarget => ({ kind: 'row', index, name: props.files[index]!.name, size: props.files[index]!.size });
  /** A menu on a row that is not selected first makes it the selection, as file managers do; on a selected row the selection stays. */
  function openRowMenu(index: number): void {
    if (selection().picked.size > 0 && !isSelected(selection(), index)) setSelection(only(index));
    setFocusIndex(index);
    setMenuTarget(aimAt(index));
  }

  // ── Keyboard: the one listener, on the list element ────────────────────────

  function onKeyDown(event: KeyboardEvent): void {
    const origin = event.target as HTMLElement | null;
    if (!origin || origin.closest('input:not([type="checkbox"]), textarea, select, [contenteditable="true"]')) return;
    const li = origin.closest<HTMLElement>('li[data-index]');
    if (!li || !listElement?.contains(li)) return;
    const index = Number(li.dataset['index']), length = props.files.length, onRow = origin === li;
    const handled = (): void => { event.preventDefault(); event.stopPropagation(); };
    const command = event.ctrlKey || event.metaKey;
    const { key } = event;

    if (key === 'ContextMenu' || (event.shiftKey && key === 'F10')) {
      if (disabled()) return;
      openRowMenu(index);
      menu.keydown(event);
      return;
    }
    const step = key === 'ArrowLeft' ? (rtl() ? 1 : -1) : key === 'ArrowRight' ? (rtl() ? -1 : 1) : key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0;
    if (step !== 0 || key === 'Home' || key === 'End') {
      if (command) return;
      if (event.altKey) {
        // Alt+Left is the browser's Back: it is taken here only while a row has focus.
        handled();
        if (!disabled()) moveTargets(index, key === 'Home' ? 'first' : key === 'End' ? 'last' : step < 0 ? 'previous' : 'next');
        return;
      }
      const to = key === 'Home' ? 0 : key === 'End' ? length - 1 : Math.min(length - 1, Math.max(0, index + step));
      handled();
      if (event.shiftKey && !disabled()) select(range(selection().anchor === null ? only(index) : selection(), to));
      focusRow(to);
      return;
    }
    if (disabled()) return;
    if (key === ' ' && onRow && !command && !event.altKey) { handled(); select(toggle(selection(), index)); return; }
    if (key === 'Enter' && onRow && !command) {
      handled();
      if (event.altKey) setProperties(target(selection(), index));
      else if (canOpen(props.files[index])) props.onOpenAttachment?.(item(props.files[index]!));
      return;
    }
    if (key === 'F2' && !command && !event.altKey) { handled(); startRename(index); return; }
    if ((key === 'Delete' || key === 'Backspace') && !command && !event.altKey) { handled(); removeRows(target(selection(), index)); return; }
    if ((key === 'a' || key === 'A') && command && !event.altKey && !event.shiftKey) { handled(); select(all(length)); return; }
    if (key === 'Escape' && selection().picked.size > 0) { handled(); select(clear()); }
  }

  // ── Pointer: click selection, drag and drop, touch drag ────────────────────

  const interactive = (node: EventTarget | null): boolean => node instanceof Element && node.closest('button, input, a, [role="menu"]') !== null;
  function onRowClick(event: MouseEvent, index: number): void {
    if (disabled() || interactive(event.target) || renaming()?.index === index) return;
    setFocusIndex(index);
    if (event.shiftKey) select(range(selection().anchor === null ? only(index) : selection(), index));
    else if (event.ctrlKey || event.metaKey) select(toggle(selection(), index));
    else select(only(index));
  }
  /** Which half of the row the pointer is over, in reading order: true = after the row. */
  function afterHalf(x: number, y: number, row: Element): boolean {
    const box = row.getBoundingClientRect();
    if (view() === 'list') return y > box.top + box.height / 2;
    const pastMiddle = x > box.left + box.width / 2;
    return rtl() ? !pastMiddle : pastMiddle;
  }
  const carriesRow = (event: DragEvent): boolean => Array.from(event.dataTransfer?.types ?? []).includes(COMPOSE_ATTACHMENT_DRAG_TYPE);
  function rowEvents(index: number): JSX.HTMLAttributes<HTMLLIElement> {
    const touchProps = touch.props(String(index));
    return {
      onClick: event => onRowClick(event, index),
      onFocusIn: () => { if (focusIndex() !== index) setFocusIndex(index); },
      onContextMenu: (event) => {
        if (disabled() || (event.target instanceof Element && event.target.closest('input') !== null)) return;
        openRowMenu(index);
        menu.open(event);
      },
      onDragStart: (event) => {
        if (disabled() || renaming()) { event.preventDefault(); return; }
        // The payload names this composer's list: a row dragged from another composer is ignored on drop.
        event.dataTransfer?.setData(COMPOSE_ATTACHMENT_DRAG_TYPE, `${instance}:${index}`);
        if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
        setDragging(target(selection(), index));
      },
      onDragOver: (event) => {
        if (!carriesRow(event) || dragging() === null) return;
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
        const after = afterHalf(event.clientX, event.clientY, event.currentTarget);
        const marker = drop();
        if (marker?.index !== index || marker.after !== after) setDrop({ index, after });
      },
      onDragLeave: (event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null) && drop()?.index === index) setDrop(null); },
      onDrop: (event) => {
        if (!carriesRow(event)) return;
        const [owner, from] = (event.dataTransfer?.getData(COMPOSE_ATTACHMENT_DRAG_TYPE) ?? '').split(':');
        setDrop(null);
        if (owner !== instance) return;
        event.preventDefault();
        event.stopPropagation();
        const after = afterHalf(event.clientX, event.clientY, event.currentTarget);
        if (!disabled()) dropAt(Number(from), after ? index + 1 : index);
        setDragging(null);
      },
      onDragEnd: () => { setDrop(null); setDragging(null); },
      onPointerDown: touchProps.onPointerDown,
      onPointerMove: touchProps.onPointerMove,
      onPointerUp: touchProps.onPointerUp,
      onPointerCancel: touchProps.onPointerCancel,
    };
  }
  // Touch and pen: hold a row to lift it (the long press is the drag; the menu is the row's "⋯" button).
  const touch = createTouchDrag({
    begin: (id) => {
      if (disabled() || renaming()) return false;
      touchFrom = Number(id);
      setDragging(target(selection(), touchFrom));
      return true;
    },
    move: (x, y, under) => {
      const row = under?.closest<HTMLElement>('li[data-index]');
      if (!row || !listElement?.contains(row)) { setDrop(null); return; }
      setDrop({ index: Number(row.dataset['index']), after: afterHalf(x, y, row) });
    },
    finish: () => {
      const marker = drop(), from = touchFrom;
      setDrop(null);
      touchFrom = null;
      if (marker && from !== null && !disabled()) dropAt(from, marker.after ? marker.index + 1 : marker.index);
      setDragging(null);
    },
    cancel: () => { setDrop(null); setDragging(null); touchFrom = null; },
    label: id => props.files[Number(id)]?.name ?? '',
  });
  onCleanup(() => touch.dispose());

  // ── Summary ────────────────────────────────────────────────────────────────

  const limitLabel = (): string => formatBytes(limit());
  const summaryText = (): string => {
    const text = t(sum().unknown > 0 ? 'compose-attachments-summary-at-least' : 'compose-attachments-summary', { count: sum().count, size: formatBytes(sum().bytes), limit: limitLabel() });
    const inline = props.inline ?? [];
    return inline.length === 0 ? text : `${text} · ${t('compose-attachments-summary-inline', { count: inline.length, size: formatBytes(totals(inline).bytes) })}`;
  };
  const rowOverText = (): string => t('compose-attachments-row-over', { limit: limitLabel() });

  return (
    <Show when={props.files.length > 0}>
      <div class={css.root} data-view={view()} data-limit={state()} data-selecting={selection().picked.size > 0 ? 'true' : undefined} data-testid="compose-attachments-root">
        <div class={css.summary} role="group" aria-label={t('compose-attachments-summary-label')}>
          <span class={css.summaryText} data-testid="compose-attachments-summary">{summaryText()}</span>
          <Show when={state() !== 'ok'}>
            <span class={css.limitNote} data-testid="compose-attachments-limit">
              <Icon name="alert"/>{t(state() === 'over' ? 'compose-attachments-limit-over' : 'compose-attachments-limit-near', { limit: limitLabel() })}
            </span>
          </Show>
          <Show when={selection().picked.size > 0}>
            <span class={css.selectedNote} data-testid="compose-attachments-selected">
              {t('compose-attachments-selected', { count: selection().picked.size, size: formatBytes(selectedBytes()) })}
              <button type="button" class={`btn btn--ghost ${css.control}`} disabled={disabled()} onClick={() => select(clear())}>{t('compose-attachments-clear-selection')}</button>
            </span>
          </Show>
          <span class={css.summaryActions}>
            <button
              type="button" class={`btn btn--ghost ${css.control}`} aria-pressed={view() === 'list'}
              aria-label={t('compose-attachments-view-list')} data-tooltip={t('compose-attachments-view-list')} data-testid="compose-attachments-view"
              onClick={() => setView(view() === 'list' ? 'chips' : 'list')}
            ><Icon name="layoutRows"/></button>
            <Show when={props.readable && mailFeature('allowDownload')}>
              <button
                type="button" class={`btn btn--ghost ${css.control}`} disabled={disabled() || (!archiveBusy() && archivable() < 1)} aria-busy={archiveBusy()}
                aria-label={t(archiveBusy() ? 'compose-attachments-menu-archive-cancel' : 'compose-attachments-menu-archive')}
                data-tooltip={t(archiveBusy() ? 'compose-attachments-menu-archive-cancel' : 'compose-attachments-menu-archive')}
                data-testid="compose-attachments-archive"
                onClick={() => { if (archiveBusy()) cancelArchive(); else void runArchive(); }}
              ><Icon name={archiveBusy() ? 'close' : 'downloadZip'}/></button>
            </Show>
            <button
              type="button" class={`btn btn--ghost ${css.control}`} aria-haspopup="menu" disabled={disabled()}
              aria-label={t('compose-attachments-list-menu')} data-tooltip={t('compose-attachments-list-menu')} data-testid="compose-attachments-list-menu"
              onClick={(event) => { setMenuTarget({ kind: 'list' }); menu.toggleBelow(event.currentTarget); }}
            ><Icon name="more"/></button>
          </span>
        </div>
        <ul
          ref={listElement} class={css.list} aria-label={t('compose-attachments-list-label')} data-testid="compose-attachments"
          on:keydown={onKeyDown}
          onClick={(event) => { if (event.target === event.currentTarget && !disabled() && selection().picked.size > 0) select(clear()); }}
          onContextMenu={(event) => { if (event.target !== event.currentTarget || disabled()) return; setMenuTarget({ kind: 'list' }); menu.open(event); }}
        >
          <Index each={props.files}>
            {(file, index) => (
              <AttachmentRow
                ref={(element) => { rows[index] = element; }}
                file={file()} index={index}
                focused={focusIndex() === index} selected={isSelected(selection(), index)}
                over={file().size > limit()} limitText={rowOverText()}
                drop={drop()?.index === index ? (drop()!.after ? 'after' : 'before') : undefined}
                dragging={dragging()?.includes(index) === true}
                disabled={disabled()} readable={props.readable} owner={props.owner} downloadUrl={props.downloadUrl}
                onOpenAttachment={props.onOpenAttachment} onDownloadAttachment={props.onDownloadAttachment}
                renaming={renaming()?.index === index}
                others={props.files.filter((_, i) => i !== index).map(other => other.name)} policy={props.policy}
                onRenameCommit={commitRename} onRenameCancel={cancelRename} onRenameStart={() => startRename(index)}
                onToggle={() => select(toggle(selection(), index))}
                onRemove={() => removeRows([index])}
                onMenu={(button) => { if (disabled()) return; openRowMenu(index); menu.toggleBelow(button); }}
                rowEvents={rowEvents(index)}
              />
            )}
          </Index>
        </ul>
        <div class={a11y.srOnly} role="status" aria-live="polite" data-testid="compose-attachments-status">{status()}</div>
        <input
          ref={attachInput} type="file" multiple hidden tabIndex={-1} aria-hidden="true" data-testid="compose-attachments-attach-input"
          onChange={(event) => { const picked = Array.from(event.currentTarget.files ?? []); event.currentTarget.value = ''; if (picked.length > 0 && !disabled()) void props.onAttachFiles?.(picked); }}
        />
        <input
          ref={replaceInput} type="file" hidden tabIndex={-1} aria-hidden="true" data-testid="compose-attachments-replace-input"
          onChange={(event) => { const picked = event.currentTarget.files?.[0], aim = replaceTarget; event.currentTarget.value = ''; replaceTarget = null; if (picked && aim) void replaceWith(aim, picked); }}
        />
        {menu.menu()}
        <Show when={properties()}>
          {shown => (
            <Suspense>
              <PropertiesDialog
                files={props.files} indices={shown()} policy={props.policy} readable={props.readable}
                accountId={props.accountId} downloadUrl={props.downloadUrl} limitBytes={limit()}
                messageSubject={props.messageSubject} onOpenMessage={props.onOpenMessage}
                onRename={disabled() ? undefined : (index) => { setProperties(null); startRename(index); }}
                onClose={() => { setProperties(null); queueMicrotask(() => rows[focusIndex()]?.focus()); }}
              />
            </Suspense>
          )}
        </Show>
      </div>
    </Show>
  );
}
