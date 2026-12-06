// The context menus of the composer's attachment list: one row, a selection of
// two or more rows, and the list itself (its background and the summary "⋯").
//
// Pure: the component passes what is true right now and one `run(id)`; ids are
// the action ids of the plan's matrix (`open`, `move/first`, `sel/sort/name-asc`
// …). An action that cannot apply is hidden when it never could in this state
// (a protected draft has no Open) and shown disabled with the reason as its
// tooltip when it could (Move earlier on the first row).
import { loadCatalog, t } from '../../../i18n';
import type { ContextAction } from '../../ContextMenu.tsx';
import type { IconName } from '../../Icon.tsx';
import type { SortDirection, SortKey } from './model.ts';

export type AttachmentView = 'chips' | 'list';
export const SORTS: readonly { id: string; key: SortKey; direction: SortDirection }[] = [
  { id: 'name-asc', key: 'name', direction: 'asc' }, { id: 'name-desc', key: 'name', direction: 'desc' },
  { id: 'size-asc', key: 'size', direction: 'asc' }, { id: 'size-desc', key: 'size', direction: 'desc' },
  { id: 'type-asc', key: 'type', direction: 'asc' }, { id: 'type-desc', key: 'type', direction: 'desc' },
];
/** The label of a sort order, also used in its announcement. */
export function sortLabel(id: string): string {
  return t(`compose-attachments-menu-sort-${id}`);
}

export interface MenuFacts {
  /** Rows in the list. */
  count: number;
  /** False for a protected draft: nothing may be opened, downloaded or archived. */
  readable: boolean;
  /** The host can open a file (it gave a handler and the account is current). */
  canOpen: boolean;
  /** The host can save a file. */
  canDownload: boolean;
  /** `mail.allowDownload`. */
  downloadAllowed: boolean;
  /** Rows the archive would hold (policy applied). */
  archivable: number;
  archiveBusy: boolean;
  /** Every row records when it was added. */
  orderAddedKnown: boolean;
  canAttach: boolean;
  canReplace: boolean;
  view: AttachmentView;
}
export interface RowFacts extends MenuFacts { index: number; selected: boolean }
export interface SelectionFacts extends MenuFacts {
  /** Selected positions, ascending. */
  indices: readonly number[];
  /** The selection is one unbroken run. */
  contiguous: boolean;
  /** Rows of the selection the archive would hold. */
  archivable: number;
}

type Run = (id: string) => void;
interface Item { id: string; label: string; icon: IconName; disabled?: boolean; title?: string; separatorBefore?: boolean; checked?: boolean; radio?: boolean; children?: ContextAction[] }

function action(run: Run, item: Item): ContextAction {
  return {
    id: item.id, label: item.label, icon: item.icon,
    ...(item.disabled ? { disabled: true } : {}),
    ...(item.title !== undefined ? { title: item.title } : {}),
    ...(item.separatorBefore ? { separatorBefore: true } : {}),
    ...(item.checked !== undefined ? { checked: item.checked } : {}),
    ...(item.radio ? { radio: true } : {}),
    ...(item.children ? { children: item.children } : {}),
    run: () => run(item.id),
  };
}
const off = (reason: string): { disabled: true; title: string } => ({ disabled: true, title: reason });

function sortChildren(run: Run, prefix: string, facts: MenuFacts, whole: boolean): ContextAction[] {
  const items = SORTS.map(sort => action(run, { id: `${prefix}/${sort.id}`, label: sortLabel(sort.id), icon: sort.direction === 'asc' ? 'sortAlphaAsc' : 'sortAlphaDesc' }));
  if (!whole) return items;
  return [
    ...items,
    action(run, { id: `${prefix}/added`, label: t('compose-attachments-menu-sort-added'), icon: 'clock', separatorBefore: true, ...(facts.orderAddedKnown ? {} : off(t('compose-attachments-menu-sort-added-unavailable'))) }),
    action(run, { id: `${prefix}/reverse`, label: t('compose-attachments-menu-sort-reverse'), icon: 'transfer' }),
  ];
}

function moveChildren(run: Run, prefix: string, atStart: boolean, atEnd: boolean): ContextAction[] {
  const first = atStart ? off(t('compose-attachments-reason-at-start')) : {};
  const last = atEnd ? off(t('compose-attachments-reason-at-end')) : {};
  return [
    action(run, { id: `${prefix}/earlier`, label: t('compose-attachments-menu-move-earlier'), icon: 'chevronUp', ...first }),
    action(run, { id: `${prefix}/later`, label: t('compose-attachments-menu-move-later'), icon: 'chevronDown', ...last }),
    action(run, { id: `${prefix}/first`, label: t('compose-attachments-menu-move-first'), icon: 'collapseAll', ...first }),
    action(run, { id: `${prefix}/last`, label: t('compose-attachments-menu-move-last'), icon: 'expandAll', ...last }),
  ];
}

function archiveItem(run: Run, id: string, label: string, facts: MenuFacts, archivable: number): ContextAction[] {
  if (!facts.readable) return [];
  if (facts.archiveBusy) return [action(run, { id: 'archive-cancel', label: t('compose-attachments-menu-archive-cancel'), icon: 'close' })];
  const reason = !facts.downloadAllowed ? t('compose-attachments-reason-download-off') : archivable < 1 ? t('compose-attachments-reason-nothing-to-archive') : undefined;
  return [action(run, { id, label, icon: 'downloadZip', ...(reason === undefined ? {} : off(reason)) })];
}

/** The menu of one row (states U and L of the matrix; X when `readable` is false). */
export function rowMenu(facts: RowFacts, run: Run): ContextAction[] {
  void loadCatalog('compose-attachments');
  const single = facts.count < 2;
  return [
    ...(facts.readable ? [
      action(run, { id: 'open', label: t('compose-attachments-menu-open'), icon: 'eye', ...(facts.canOpen ? {} : off(t('compose-attachments-reason-unavailable'))) }),
      action(run, { id: 'download', label: t('compose-attachments-menu-download'), icon: 'download', ...(!facts.downloadAllowed ? off(t('compose-attachments-reason-download-off')) : facts.canDownload ? {} : off(t('compose-attachments-reason-unavailable'))) }),
    ] : []),
    ...archiveItem(run, 'archive', t('compose-attachments-menu-archive'), facts, facts.archivable),
    action(run, { id: 'rename', label: t('compose-attachments-menu-rename'), icon: 'edit', separatorBefore: facts.readable }),
    ...(facts.canReplace ? [action(run, { id: 'replace', label: t('compose-attachments-menu-replace'), icon: 'refresh' })] : []),
    action(run, { id: 'copy-name', label: t('compose-attachments-menu-copy-name'), icon: 'copy' }),
    action(run, { id: 'move', label: t('compose-attachments-menu-move'), icon: 'moveTo', separatorBefore: true, ...(single ? off(t('compose-attachments-reason-single')) : {}), children: moveChildren(run, 'move', facts.index === 0, facts.index === facts.count - 1) }),
    action(run, { id: 'sort', label: t('compose-attachments-menu-sort'), icon: 'sort', ...(single ? off(t('compose-attachments-reason-single')) : {}), children: sortChildren(run, 'sort', facts, true) }),
    action(run, { id: 'select', label: t('compose-attachments-menu-select'), icon: 'check', separatorBefore: true, checked: facts.selected }),
    action(run, { id: 'select-all', label: t('compose-attachments-menu-select-all'), icon: 'selectAll' }),
    action(run, { id: 'remove', label: t('compose-attachments-menu-remove'), icon: 'close', separatorBefore: true }),
    action(run, { id: 'remove-all', label: t('compose-attachments-menu-remove-all'), icon: 'delete' }),
    action(run, { id: 'properties', label: t('compose-attachments-menu-properties'), icon: 'info', separatorBefore: true }),
  ];
}

/** The menu of a selection of two or more rows: the single-row items Open, Rename and Replace are not in it. */
export function selectionMenu(facts: SelectionFacts, run: Run): ContextAction[] {
  void loadCatalog('compose-attachments');
  const first = facts.indices[0] ?? 0, last = facts.indices[facts.indices.length - 1] ?? 0;
  const everything = facts.indices.length >= facts.count;
  return [
    ...archiveItem(run, 'sel/archive', t('compose-attachments-menu-download-selected'), facts, facts.archivable),
    action(run, {
      id: 'sel/move', label: t('compose-attachments-menu-move-selection'), icon: 'moveTo', separatorBefore: facts.readable,
      ...(everything ? off(t('compose-attachments-reason-all-selected')) : {}),
      children: moveChildren(run, 'sel/move', facts.contiguous && first === 0, facts.contiguous && last === facts.count - 1),
    }),
    action(run, { id: 'sel/sort', label: t('compose-attachments-menu-sort-selection'), icon: 'sort', children: sortChildren(run, 'sel/sort', facts, false) }),
    action(run, { id: 'sel/copy-names', label: t('compose-attachments-menu-copy-names'), icon: 'copy' }),
    action(run, { id: 'select-all', label: t('compose-attachments-menu-select-all'), icon: 'selectAll', separatorBefore: true, ...(everything ? off(t('compose-attachments-reason-all-selected')) : {}) }),
    action(run, { id: 'clear-selection', label: t('compose-attachments-clear-selection'), icon: 'clearSelection' }),
    action(run, { id: 'sel/remove', label: t('compose-attachments-menu-remove-selected'), icon: 'close', separatorBefore: true }),
    action(run, { id: 'sel/properties', label: t('compose-attachments-menu-properties'), icon: 'info', separatorBefore: true }),
  ];
}

/** The menu of the list itself: the summary line's "⋯" and a right-click between rows. */
export function listMenu(facts: MenuFacts & { selected: number }, run: Run): ContextAction[] {
  void loadCatalog('compose-attachments');
  const single = facts.count < 2;
  return [
    ...(facts.canAttach ? [action(run, { id: 'attach', label: t('compose-attachments-menu-attach'), icon: 'attachment' })] : []),
    ...archiveItem(run, 'archive', t('compose-attachments-menu-archive'), facts, facts.archivable),
    action(run, { id: 'sort', label: t('compose-attachments-menu-sort'), icon: 'sort', separatorBefore: true, ...(single ? off(t('compose-attachments-reason-single')) : {}), children: sortChildren(run, 'sort', facts, true) }),
    action(run, {
      id: 'view', label: t('compose-attachments-menu-view'), icon: 'layoutRows',
      children: [
        action(run, { id: 'view/chips', label: t('compose-attachments-view-chips'), icon: 'layoutColumns', radio: true, checked: facts.view === 'chips' }),
        action(run, { id: 'view/list', label: t('compose-attachments-view-list'), icon: 'layoutRows', radio: true, checked: facts.view === 'list' }),
      ],
    }),
    action(run, { id: 'select-all', label: t('compose-attachments-menu-select-all'), icon: 'selectAll', separatorBefore: true, ...(facts.selected >= facts.count ? off(t('compose-attachments-reason-all-selected')) : {}) }),
    ...(facts.selected > 0 ? [action(run, { id: 'clear-selection', label: t('compose-attachments-clear-selection'), icon: 'clearSelection' })] : []),
    action(run, { id: 'remove-all', label: t('compose-attachments-menu-remove-all'), icon: 'delete', separatorBefore: true }),
  ];
}
