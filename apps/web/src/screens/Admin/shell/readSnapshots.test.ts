import { it, expect, vi } from 'vitest';
import { adminSessionGeneration, forgetAdminSession } from '../../../api/adminSession.ts';
import { adminPageSnapshot } from './readSnapshots.ts';

it('keeps snapshots within one active console and drops outdated writes', () => {
  const owner = {};
  const key = Symbol();
  const snapshot = adminPageSnapshot<number>(owner, key);
  const epoch = adminSessionGeneration();
  snapshot.save(1, epoch);
  expect(adminPageSnapshot<number>(owner, key).read()).toBe(1);
  expect(adminPageSnapshot<number>({}, key).read()).toBeUndefined();
  forgetAdminSession();
  expect(snapshot.read()).toBeUndefined();
  snapshot.save(2, epoch);
  expect(snapshot.read()).toBeUndefined();
});

it('expires a snapshot if the console is left idle', () => {
  vi.useFakeTimers();
  try {
    const snapshot = adminPageSnapshot<string>({}, Symbol());
    snapshot.save('warm', adminSessionGeneration());
    vi.advanceTimersByTime(29_999);
    expect(snapshot.read()).toBe('warm');
    vi.advanceTimersByTime(1);
    expect(snapshot.read()).toBeUndefined();
  } finally {
    vi.useRealTimers();
  }
});
