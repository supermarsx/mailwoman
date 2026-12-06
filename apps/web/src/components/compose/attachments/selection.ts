// Multi-select over the composer's attachment list: positions plus an anchor.
//
// Pure arithmetic; the component holds one `Selection` and never saves it in a
// draft. Every reordering in model.ts is an `order` (the old index held by each
// new position), and `remap` carries the selection through it.
import type { AttachedFile } from '../../../modules/nextcloud/service.ts';
import { isIdentity, sortOrder, type SortDirection, type SortKey } from './model.ts';

export interface Selection {
  readonly picked: ReadonlySet<number>;
  /** Where a Shift range starts; the row last selected without Shift. */
  readonly anchor: number | null;
}
export type BlockTarget = 'previous' | 'next' | 'first' | 'last';

const EMPTY: Selection = { picked: new Set<number>(), anchor: null };

export function clear(): Selection {
  return EMPTY;
}
/** Selected positions, ascending. */
export function indices(selection: Selection): number[] {
  return [...selection.picked].sort((a, b) => a - b);
}
export function isSelected(selection: Selection, index: number): boolean {
  return selection.picked.has(index);
}
/** Exactly this row (a plain click). */
export function only(index: number): Selection {
  return { picked: new Set([index]), anchor: index };
}
/** Adds or removes one row (Ctrl/Cmd+click, Space, the checkbox) and makes it the anchor. */
export function toggle(selection: Selection, index: number): Selection {
  const picked = new Set(selection.picked);
  if (!picked.delete(index)) picked.add(index);
  return { picked, anchor: index };
}
/**
 * The rows from the anchor to `index`, both included, in either direction
 * (Shift+click, Shift+arrows). The anchor stays, so a second Shift action
 * replaces the range instead of growing it. Without an anchor `index` becomes it.
 */
export function range(selection: Selection, index: number): Selection {
  const anchor = selection.anchor ?? index;
  const picked = new Set<number>();
  for (let i = Math.min(anchor, index); i <= Math.max(anchor, index); i++) picked.add(i);
  return { picked, anchor };
}
export function all(length: number): Selection {
  if (length <= 0) return EMPTY;
  return { picked: new Set(Array.from({ length }, (_, i) => i)), anchor: 0 };
}

/** The selection after the list was rearranged by `order`; rows `order` leaves out are dropped from it. */
export function remap(selection: Selection, order: readonly number[]): Selection {
  if (selection.picked.size === 0 && selection.anchor === null) return selection;
  const picked = new Set<number>();
  let anchor: number | null = null;
  order.forEach((from, to) => {
    if (selection.picked.has(from)) picked.add(to);
    if (selection.anchor === from) anchor = to;
  });
  return { picked, anchor };
}

/**
 * The selection after the list changed from outside the component (an upload
 * finished, a draft was loaded): rows appended at the end leave it as it is;
 * any other change of length clears it. Positions stay valid across a blob-id
 * rebind, which changes no length.
 */
export function afterOutsideChange(selection: Selection, previousLength: number, nextLength: number): Selection {
  return nextLength >= previousLength ? selection : EMPTY;
}

/**
 * The order that moves the selected rows as one block: one place towards the
 * start or the end, or to the first or last positions. Their relative order is
 * kept, and a selection with gaps is gathered at the target. `null` when the
 * block is already there (nothing to do).
 */
export function moveBlock(length: number, selection: Selection, target: BlockTarget): number[] | null {
  const block = indices(selection).filter(index => index < length);
  if (block.length === 0) return null;
  const rest: number[] = [];
  for (let i = 0; i < length; i++) if (!selection.picked.has(i)) rest.push(i);
  const lastStart = length - block.length;
  const start = target === 'first' ? 0
    : target === 'last' ? lastStart
    : target === 'previous' ? Math.max(0, block[0]! - 1)
    : Math.min(lastStart, block[block.length - 1]! + 1 - (block.length - 1));
  const order = [...rest.slice(0, start), ...block, ...rest.slice(start)];
  return isIdentity(order, length) ? null : order;
}

/**
 * The order that gathers the selected rows, in their order, in front of the row
 * now at `before` (`length` puts them after the last row): a drop. `null` when
 * nothing would move.
 */
export function moveBlockTo(length: number, selection: Selection, before: number): number[] | null {
  const block = indices(selection).filter(index => index < length);
  if (block.length === 0) return null;
  const head: number[] = [], tail: number[] = [];
  for (let i = 0; i < length; i++) if (!selection.picked.has(i)) (i < before ? head : tail).push(i);
  const order = [...head, ...block, ...tail];
  return isIdentity(order, length) ? null : order;
}

/** The order that sorts the selected rows among the positions they already occupy; unselected rows do not move. */
export function sortWithin(list: readonly AttachedFile[], selection: Selection, key: SortKey, direction: SortDirection = 'asc', locale?: string): number[] {
  const slots = indices(selection).filter(index => index < list.length);
  const sorted = sortOrder(slots.map(index => list[index]!), key, direction, locale).map(position => slots[position]!);
  const order = list.map((_, i) => i);
  slots.forEach((slot, i) => { order[slot] = sorted[i]!; });
  return order;
}

/** The order that drops every selected row. */
export function removeSelected(length: number, selection: Selection): number[] {
  const order: number[] = [];
  for (let i = 0; i < length; i++) if (!selection.picked.has(i)) order.push(i);
  return order;
}

/** The rows a menu or a key acts on: the selection when `index` is part of one with two or more rows, otherwise just `index`. */
export function target(selection: Selection, index: number): number[] {
  return selection.picked.size >= 2 && selection.picked.has(index) ? indices(selection) : [index];
}
