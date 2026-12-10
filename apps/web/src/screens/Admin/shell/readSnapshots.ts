import { adminSessionGeneration } from '../../../api/adminSession.ts';

type Entry = { value: unknown; epoch: number; expires: number };
const consoleSnapshots = new WeakMap<object, Map<symbol, Entry>>();
const REVISIT_TTL_MS = 30_000;

export const DASHBOARD_SNAPSHOT = Symbol('dashboard');

/** Successful reads can warm revisits within this console and sign-in only. */
export function adminPageSnapshot<T>(owner: object | undefined, key: symbol) {
  let entries = owner && consoleSnapshots.get(owner);
  if (owner && !entries) {
    entries = new Map();
    consoleSnapshots.set(owner, entries);
  }
  return {
    read(): T | undefined {
      const entry = entries?.get(key);
      if (!entry) return undefined;
      if (entry.epoch === adminSessionGeneration() && entry.expires > Date.now()) {
        return entry.value as T;
      }
      entries?.delete(key);
      return undefined;
    },
    save(value: T, epoch: number): void {
      if (epoch === adminSessionGeneration()) {
        entries?.set(key, { value, epoch, expires: Date.now() + REVISIT_TTL_MS });
      }
    },
    clear(epoch = adminSessionGeneration()): void {
      if (entries?.get(key)?.epoch === epoch) entries.delete(key);
    },
  };
}
