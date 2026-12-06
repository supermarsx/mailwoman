import { describe, expect, it } from 'vitest';
import type { AttachedFile } from '../../../modules/nextcloud/service.ts';
import { moveOrder, permute, removeOrder, sortOrder } from './model.ts';
import { afterOutsideChange, all, clear, indices, isSelected, moveBlock, moveBlockTo, only, range, remap, removeSelected, sortWithin, target, toggle, type Selection } from './selection.ts';

const pick = (positions: number[], anchor: number | null = positions[0] ?? null): Selection => ({ picked: new Set(positions), anchor });
const file = (name: string, size = 1): AttachedFile => ({ name, size, blobId: `b-${name}`, contentType: null });
const letters = (text: string): AttachedFile[] => [...text].map(letter => file(letter));
const spell = (list: readonly AttachedFile[]): string => list.map(item => item.name).join('');
/** The list after a block move, and the letters that are selected afterwards. */
function moved(text: string, positions: number[], where: Parameters<typeof moveBlock>[2]): { list: string; selected: string } | null {
  const list = letters(text), selection = pick(positions);
  const order = moveBlock(list.length, selection, where);
  if (!order) return null;
  const next = permute(list, order);
  return { list: spell(next), selected: indices(remap(selection, order)).map(index => next[index]!.name).join('') };
}

describe('selecting', () => {
  it('toggles one row and makes it the anchor', () => {
    const one = toggle(clear(), 2);
    expect(indices(one)).toEqual([2]);
    expect(one.anchor).toBe(2);
    const two = toggle(one, 0);
    expect(indices(two)).toEqual([0, 2]);
    expect(two.anchor).toBe(0);
    expect(indices(toggle(two, 2))).toEqual([0]);
    expect(isSelected(two, 2)).toBe(true);
    expect(isSelected(two, 1)).toBe(false);
  });
  it('does not change the selection it was given', () => {
    const start = only(1);
    toggle(start, 3);
    range(start, 4);
    expect(indices(start)).toEqual([1]);
  });
  it('selects a range from the anchor in both directions and keeps the anchor', () => {
    const down = range(only(1), 3);
    expect(indices(down)).toEqual([1, 2, 3]);
    expect(down.anchor).toBe(1);
    const up = range(down, 0);
    expect(indices(up)).toEqual([0, 1]);
    expect(up.anchor).toBe(1);
    expect(indices(range(only(4), 4))).toEqual([4]);
  });
  it('starts a range at the row itself when there is no anchor', () => {
    const first = range(clear(), 2);
    expect(indices(first)).toEqual([2]);
    expect(first.anchor).toBe(2);
  });
  it('selects all, and nothing in an empty list', () => {
    expect(indices(all(3))).toEqual([0, 1, 2]);
    expect(indices(all(0))).toEqual([]);
    expect(clear().anchor).toBeNull();
  });
  it('names the rows an action is aimed at', () => {
    expect(target(pick([0, 2]), 2)).toEqual([0, 2]);
    expect(target(pick([0, 2]), 1)).toEqual([1]);
    expect(target(pick([2]), 2)).toEqual([2]);
    expect(target(clear(), 0)).toEqual([0]);
  });
});

describe('remapping after a change of order', () => {
  it('follows a single move', () => {
    const selection = pick([0, 3], 3);
    const after = remap(selection, moveOrder(4, 0, 2));
    expect(indices(after)).toEqual([2, 3]);
    expect(after.anchor).toBe(3);
  });
  it('follows a sort', () => {
    const list = [file('c'), file('a'), file('b')];
    const after = remap(pick([0], 0), sortOrder(list, 'name'));
    expect(indices(after)).toEqual([2]);
    expect(after.anchor).toBe(2);
  });
  it('drops removed rows and shifts the ones behind them', () => {
    const after = remap(pick([1, 3], 1), removeOrder(4, [1]));
    expect(indices(after)).toEqual([2]);
    expect(after.anchor).toBeNull();
    expect(indices(remap(pick([0, 2]), removeOrder(3, [1])))).toEqual([0, 1]);
  });
  it('keeps the selection when rows are appended and clears it when the list shrinks from outside', () => {
    const selection = pick([0, 1]);
    expect(afterOutsideChange(selection, 3, 4)).toBe(selection);
    expect(afterOutsideChange(selection, 3, 3)).toBe(selection);
    expect(indices(afterOutsideChange(selection, 3, 2))).toEqual([]);
  });
});

describe('moving the selection as a block', () => {
  it('moves a contiguous block one place and keeps its order', () => {
    expect(moved('abcde', [1, 2], 'next')).toEqual({ list: 'adbce', selected: 'bc' });
    expect(moved('abcde', [2, 3], 'previous')).toEqual({ list: 'acdbe', selected: 'cd' });
  });
  it('moves a block to the first and last positions', () => {
    expect(moved('abcde', [2, 3], 'first')).toEqual({ list: 'cdabe', selected: 'cd' });
    expect(moved('abcde', [1, 2], 'last')).toEqual({ list: 'adebc', selected: 'bc' });
  });
  it('does nothing when a contiguous block is already at that end', () => {
    expect(moved('abcde', [0, 1], 'previous')).toBeNull();
    expect(moved('abcde', [0, 1], 'first')).toBeNull();
    expect(moved('abcde', [3, 4], 'next')).toBeNull();
    expect(moved('abcde', [3, 4], 'last')).toBeNull();
    expect(moveBlock(5, clear(), 'next')).toBeNull();
  });
  it('gathers a selection with gaps at the target', () => {
    expect(moved('abcdef', [1, 4], 'previous')).toEqual({ list: 'beacdf', selected: 'be' });
    expect(moved('abcdef', [1, 4], 'next')).toEqual({ list: 'acdfbe', selected: 'be' });
    expect(moved('abcdef', [1, 4], 'first')).toEqual({ list: 'beacdf', selected: 'be' });
    expect(moved('abcdef', [1, 4], 'last')).toEqual({ list: 'acdfbe', selected: 'be' });
  });
  it('gathers a selection with gaps that already touches an end', () => {
    expect(moved('abcde', [0, 2], 'previous')).toEqual({ list: 'acbde', selected: 'ac' });
    expect(moved('abcde', [2, 4], 'next')).toEqual({ list: 'abdce', selected: 'ce' });
  });
  it('moves a single selected row like a row move', () => {
    expect(moved('abc', [1], 'previous')).toEqual({ list: 'bac', selected: 'b' });
    expect(moved('abc', [1], 'next')).toEqual({ list: 'acb', selected: 'b' });
  });
  it('never loses or repeats a row', () => {
    for (const where of ['previous', 'next', 'first', 'last'] as const) {
      for (const positions of [[0], [5], [0, 5], [1, 2, 3], [0, 2, 4], [0, 1, 2, 3, 4, 5]]) {
        const order = moveBlock(6, pick(positions), where) ?? [0, 1, 2, 3, 4, 5];
        expect([...order].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5]);
      }
    }
  });
});

describe('sorting and removing the selection', () => {
  it('sorts the selected rows among the positions they occupy and leaves the others in place', () => {
    const list = [file('d'), file('x'), file('b'), file('y'), file('a')];
    const order = sortWithin(list, pick([0, 2, 4]), 'name');
    expect(spell(permute(list, order))).toBe('axbyd');
    expect(spell(permute(list, sortWithin(list, pick([0, 2, 4]), 'name', 'desc')))).toBe('dxbya');
  });
  it('keeps the same positions selected after a sort within', () => {
    const list = [file('d'), file('x'), file('b')];
    const selection = pick([0, 2]);
    expect(indices(remap(selection, sortWithin(list, selection, 'name')))).toEqual([0, 2]);
  });
  it('sorts within by size, stable for equal sizes', () => {
    const list = [file('big', 9), file('keep', 1), file('one', 2), file('two', 2)];
    expect(permute(list, sortWithin(list, pick([0, 2, 3]), 'size')).map(item => item.name)).toEqual(['one', 'keep', 'two', 'big']);
  });
  it('removes every selected row', () => {
    const list = letters('abcde');
    expect(spell(permute(list, removeSelected(5, pick([0, 3]))))).toBe('bce');
    expect(indices(remap(pick([0, 3]), removeSelected(5, pick([0, 3]))))).toEqual([]);
  });
});

describe('dropping the selection in front of a row', () => {
  const drop = (text: string, positions: number[], before: number): string | null => {
    const list = letters(text), order = moveBlockTo(list.length, pick(positions), before);
    return order ? spell(permute(list, order)) : null;
  };
  it('puts one row before the target, in both directions', () => {
    expect(drop('abcde', [0], 3)).toBe('bcade');
    expect(drop('abcde', [4], 1)).toBe('aebcd');
    expect(drop('abcde', [1], 5)).toBe('acdeb');
    expect(drop('abcde', [3], 0)).toBe('dabce');
  });
  it('gathers a block with gaps at the target and keeps its order', () => {
    expect(drop('abcdef', [0, 2, 5], 4)).toBe('bdacfe');
    expect(drop('abcdef', [4, 1], 0)).toBe('beacdf');
  });
  it('does nothing when the rows are already there', () => {
    expect(drop('abcde', [2], 2)).toBeNull();
    expect(drop('abcde', [2], 3)).toBeNull();
    expect(drop('abcde', [1, 2], 1)).toBeNull();
    expect(drop('abcde', [], 1)).toBeNull();
  });
});
