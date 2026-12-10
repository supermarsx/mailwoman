import {afterEach, expect, it, vi} from 'vitest';
import {beginMessageLoad, noteMailboxList} from './clientTimingHooks.ts';

const collect = vi.hoisted(() => ({markUsable:vi.fn(), noteList:vi.fn(), beginMessage:vi.fn()}));
vi.mock('./clientTiming.ts', () => ({ClientTiming: class { constructor() { return collect; } }, browserDeps: () => ({})}));
afterEach(() => vi.restoreAllMocks());

it('retains the first populated-list time while the collector is loading',async()=>{
  const now=vi.spyOn(performance,'now').mockReturnValue(100);
  noteMailboxList(true,0);
  expect(beginMessageLoad()).toBeUndefined();
  now.mockReturnValue(245);noteMailboxList(false,4);
  now.mockReturnValue(400);noteMailboxList(false,7);
  await vi.waitFor(()=>expect(collect.markUsable).toHaveBeenCalledExactlyOnceWith(245));
  noteMailboxList(false,9);
  expect(collect.noteList).toHaveBeenCalledExactlyOnceWith(false,9);
  beginMessageLoad();
  expect(collect.beginMessage).toHaveBeenCalledOnce();
});
