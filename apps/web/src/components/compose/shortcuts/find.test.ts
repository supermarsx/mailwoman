// The two find engines behind the find bar give the same answers as the
// editors' own find and replace.
import { afterEach, describe, expect, it } from 'vitest';
import { nativeFindEngine } from './nativeFind.ts';
import { nativeKit, type NativeKit } from './nativeTestKit.ts';
import { pmFindEngine } from './pmFind.ts';
import { pmHtml, pmSelected, pmState } from './pmTestKit.ts';

let kit: NativeKit | undefined;
afterEach(() => { kit?.dispose(); kit = undefined; });

describe('native editor', () => {
  it('counts, steps through and replaces matches', () => {
    kit = nativeKit('<p>|Cat and cat</p><p>cat</p>');
    const engine = nativeFindEngine(kit.commands);
    expect(engine.count('cat', false)).toBe(3);
    expect(engine.count('cat', true)).toBe(2);
    expect(engine.count('', false)).toBe(0);
    expect(engine.find('cat', 1, true)).toBe(true);
    expect(kit.selected()).toBe('cat');
    expect(engine.replace('cat', 'dog', false, true)).toBe(true);
    expect(kit.html()).toBe('<p>Cat and dog</p><p>cat</p>');
    expect(engine.replace('cat', 'bird', true, false)).toBe(true);
    expect(kit.html()).toBe('<p>bird and dog</p><p>bird</p>');
    expect(engine.find('zebra', 1, false)).toBe(false);
  });
});

describe('rich editor', () => {
  it('counts, steps through and replaces matches', () => {
    let state = pmState('<p>|Cat and cat</p><p>cat</p>');
    const engine = pmFindEngine(() => state, (tr) => { state = state.apply(tr); });
    expect(engine.count('cat', false)).toBe(3);
    expect(engine.count('cat', true)).toBe(2);
    expect(engine.find('cat', 1, true)).toBe(true);
    expect(pmSelected(state)).toBe('cat');
    expect(engine.replace('cat', 'dog', false, true)).toBe(true);
    expect(pmHtml(state)).toBe('<p>Cat and dog</p><p>cat</p>');
    expect(engine.replace('cat', 'bird', true, false)).toBe(true);
    expect(pmHtml(state)).toBe('<p>bird and dog</p><p>bird</p>');
    expect(engine.find('zebra', -1, false)).toBe(false);
  });
});
