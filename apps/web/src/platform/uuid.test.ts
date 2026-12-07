import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type UuidModule = typeof import('./uuid.ts');
let mod: UuidModule;

// Each test gets a fresh module, so the per-instance "last millisecond" state starts empty.
beforeEach(async () => {
  vi.resetModules();
  mod = await import('./uuid.ts');
});
afterEach(() => { vi.unstubAllGlobals(); });

const V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const timestamp = (id: string): number => parseInt(id.replace(/-/g, '').slice(0, 12), 16);
const counterOf = (id: string): number => parseInt(id.replace(/-/g, '').slice(13, 16), 16);

describe('uuidv7', () => {
  it('has the RFC 9562 layout: lowercase, version 7, variant 10', () => {
    for (let i = 0; i < 1000; i += 1) {
      const id = mod.uuidv7();
      expect(id).toHaveLength(36);
      expect(id).toMatch(V7);
    }
  });

  it('carries the clock in its first 48 bits', () => {
    const at = Date.UTC(2026, 11, 7, 14, 30, 5, 123);
    expect(timestamp(mod.uuidv7(() => at))).toBe(at);
    expect(timestamp(mod.uuidv7(() => at + 1))).toBe(at + 1);
    expect(timestamp(mod.uuidv7(() => 2 ** 48 - 1))).toBe(2 ** 48 - 1);
  });

  it('is strictly increasing over 10,000 calls in the same millisecond', () => {
    const at = 1_765_000_000_000;
    let previous = '';
    const seen = new Set<string>();
    for (let i = 0; i < 10_000; i += 1) {
      const id = mod.uuidv7(() => at);
      expect(id > previous).toBe(true);
      expect(id).toMatch(V7);
      previous = id;
      seen.add(id);
    }
    expect(seen.size).toBe(10_000);
    // 10,000 ids cannot fit one millisecond's counter: later ones borrow following milliseconds.
    expect(timestamp(previous)).toBeGreaterThan(at);
    expect(timestamp(previous)).toBeLessThanOrEqual(at + 10_000 / 2048 + 1);
  });

  it('keeps increasing when the clock moves back', () => {
    const first = mod.uuidv7(() => 5_000_000);
    const back = mod.uuidv7(() => 4_000_000);
    const further = mod.uuidv7(() => 1);
    expect(back > first).toBe(true);
    expect(further > back).toBe(true);
    expect(timestamp(back)).toBe(5_000_000);
    expect(counterOf(back)).toBe(counterOf(first) + 1);
    // Once the clock passes the last millisecond again, it is used as is.
    expect(timestamp(mod.uuidv7(() => 5_000_001))).toBe(5_000_001);
  });

  it('starts each millisecond with the counter top bit clear and moves to the next millisecond on overflow', () => {
    const at = 9_000_000;
    const first = mod.uuidv7(() => at);
    expect(counterOf(first)).toBeLessThan(0x800);
    let id = first;
    while (timestamp(id) === at) id = mod.uuidv7(() => at);
    expect(timestamp(id)).toBe(at + 1);
    expect(counterOf(id)).toBeLessThan(0x800);
  });

  it('has no duplicates over 100,000 ids at the real clock', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 100_000; i += 1) seen.add(mod.uuidv7());
    expect(seen.size).toBe(100_000);
  });

  it('works without crypto', () => {
    vi.stubGlobal('crypto', undefined);
    const a = mod.uuidv7(() => 1000), b = mod.uuidv7(() => 1000);
    expect(a).toMatch(V7);
    expect(b > a).toBe(true);
  });

  it('treats a clock that is not a number as 0 and still increases', () => {
    const a = mod.uuidv7(() => Number.NaN);
    expect(timestamp(a)).toBe(0);
    expect(mod.uuidv7(() => -5) > a).toBe(true);
  });
});

describe('randomUuid', () => {
  it('is version 4 from crypto.randomUUID', () => {
    const spy = vi.fn(() => '00000000-0000-4000-8000-000000000000');
    vi.stubGlobal('crypto', { randomUUID: spy, getRandomValues: crypto.getRandomValues.bind(crypto) });
    expect(mod.randomUuid()).toBe('00000000-0000-4000-8000-000000000000');
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('falls back to getRandomValues with the v4 layout', () => {
    const getRandomValues = crypto.getRandomValues.bind(crypto);
    vi.stubGlobal('crypto', { getRandomValues });
    const seen = new Set<string>();
    for (let i = 0; i < 1000; i += 1) {
      const id = mod.randomUuid();
      expect(id).toMatch(V4);
      seen.add(id);
    }
    expect(seen.size).toBe(1000);
  });

  it('works without crypto', () => {
    vi.stubGlobal('crypto', undefined);
    expect(mod.randomUuid()).toMatch(V4);
    expect(mod.randomUuid()).not.toBe(mod.randomUuid());
  });

  it('is random in its leading digits, unlike uuidv7', () => {
    const prefixes = new Set<string>();
    for (let i = 0; i < 100; i += 1) prefixes.add(mod.randomUuid().slice(0, 8));
    expect(prefixes.size).toBeGreaterThan(95);
  });
});
