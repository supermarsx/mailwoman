// Which Settings sections may show their last confirmed answer before this
// visit's request for it has answered (t120 §2.8.3).
//
// Default-deny: a section's data is kept — in this page's memory, and encrypted
// across reloads in the verified-bootstrap store — only when it is named in
// `SECTION_KEEP`. Every other section id is named in `SECTION_NEVER` with the
// reason; a test fails on a section id that is in neither.
//
// A kept copy is display only. While it is on screen the section's own request
// is in flight, `refreshing()` is true, and the section keeps its controls that
// write disabled until the answer arrives: a write built on a list that another
// session has changed could overwrite the newer one.
import { createMemo, createResource, createSignal, type Accessor } from 'solid-js';
import { preferenceAccount, preferenceAccountIsCurrent, type PreferenceAccount } from '../../api/accountPreferenceLifecycle.ts';
import { activeLinkedMailbox, onLinkedMailboxChange } from '../../api/linkedMailboxSession.ts';
import { settingsConfirmed } from '../../api/settings.ts';
import { scopedKey, swrCachesEnabled } from '../../api/swrCache.ts';
import { readMailCachePolicy } from '../../state/mailCachePolicy.ts';
import { verifiedBootstrap, type VerifiedBootstrap } from '../../offline/verifiedBootstrap.ts';

/** A field name that marks a payload as not keepable, whatever section it came from. */
const SECRET_FIELD = /pass(word|phrase)?|secret|token|credential|recovery|private|session|otp|cookie|authorization/i;

function plainRecords(value: unknown, required: readonly string[]): boolean {
  if (!Array.isArray(value) || value.length > 2000) return false;
  return value.every((item) => item !== null && typeof item === 'object' && !Array.isArray(item)
    && required.every((field) => typeof (item as Record<string, unknown>)[field] === 'string')
    && Object.keys(item as object).every((field) => !SECRET_FIELD.test(field)));
}

export interface KeptSectionSpec {
  /** The read whose answer is kept. */
  endpoint: string;
  /** Whether a value (an answer, or a stored copy) has the section's shape and holds nothing secret-named. */
  validate(value: unknown): boolean;
}

/** Sections whose last confirmed answer may be shown and stored. */
export const SECTION_KEEP = {
  signatures: { endpoint: 'GET /api/account/signatures', validate: (value) => plainRecords(value, ['name']) },
  identities: { endpoint: 'GET /api/account/identities', validate: (value) => plainRecords(value, ['id', 'email']) },
  searches: { endpoint: 'GET /api/account/saved-searches', validate: (value) => plainRecords(value, ['id']) },
} as const satisfies Record<string, KeptSectionSpec>;
export type KeptSectionId = keyof typeof SECTION_KEEP;

/**
 * Sections never kept beyond their request, in memory or on disk, and why.
 * `sensitive`: sessions, devices, sign-in factors, keys, tokens, grants,
 * consent or activity. `settings-map`: the section reads the shared settings
 * map (kept through the stale-safe allowlist instead). `not-wired`: a candidate
 * of the plan that this change does not keep; it behaves as before.
 */
export const SECTION_NEVER: Readonly<Record<string, 'sensitive' | 'settings-map' | 'not-wired'>> = {
  'linked-accounts': 'sensitive',
  security: 'sensitive',
  privacy: 'sensitive',
  access: 'sensitive',
  nextcloud: 'sensitive',
  assistant: 'sensitive',
  'mail-transfer': 'sensitive',
  rules: 'sensitive',
  metadata: 'sensitive',
  'product-security': 'settings-map',
  reader: 'settings-map',
  compose: 'settings-map',
  appearance: 'settings-map',
  shortcuts: 'settings-map',
  time: 'settings-map',
  receipts: 'settings-map',
  packages: 'settings-map',
  folders: 'not-wired',
  retention: 'not-wired',
  labels: 'not-wired',
  notifications: 'not-wired',
};

// This page's copies, per account, authority and section. Dropped at sign-in
// and sign-out like every other per-account cache.
const memory = new Map<string, unknown>();
onLinkedMailboxChange((change) => {
  if (change.context === null && change.previous === null) memory.clear();
});
/** Forget every copy held in memory (tests). */
export function clearKeptSections(): void {
  memory.clear();
}

const memoryKey = (section: string, owner: PreferenceAccount): string => scopedKey('settings-section', section, owner.id, owner.storageAuthority);

/** The account a copy may be kept for: a verified account with a storage authority, in its own mailbox. */
function keepOwner(): PreferenceAccount | null {
  const owner = preferenceAccount();
  // A linked mailbox reads personal records through another route; nothing is kept for it.
  return swrCachesEnabled() && owner?.storageAuthority && activeLinkedMailbox() === null ? owner : null;
}

export interface KeptResource<T> {
  (): T | undefined;
  /** No value to show yet (no answer and no kept copy). */
  readonly loading: boolean;
  /** The request failed and there is no kept copy to show. */
  readonly error: unknown;
}
export interface KeptResourceActions<T> {
  refetch(): Promise<T | undefined> | T | undefined | null;
  /** A kept copy is on screen and this visit's answer has not arrived: writes stay off. */
  refreshing: Accessor<boolean>;
  /** This visit's answer is on screen. */
  confirmed: Accessor<boolean>;
}

/**
 * `createResource(read)` for a section of `SECTION_KEEP`: the section's last
 * confirmed answer shows at once, the request is always sent, and its answer
 * replaces the copy (an equal answer changes nothing on screen).
 */
export function createKeptResource<T>(
  section: KeptSectionId,
  read: () => Promise<T>,
  store: VerifiedBootstrap = verifiedBootstrap,
): [KeptResource<T>, KeptResourceActions<T>] {
  const spec: KeptSectionSpec = SECTION_KEEP[section];
  const owner = keepOwner();
  const current = (): boolean => owner !== null && preferenceAccountIsCurrent(owner);
  const [kept, setKept] = createSignal<{ value: T; stored: boolean } | undefined>(undefined);
  if (owner) {
    const held = memory.get(memoryKey(section, owner));
    if (held !== undefined && spec.validate(held)) setKept({ value: held as T, stored: false });
    else {
      void store.readSection(owner, section).then((copy) => {
        if (!copy || !current()) return;
        if (!spec.validate(copy.value)) { void store.removeSections(owner, section).catch(() => undefined); return; }
        setKept((now) => now ?? { value: copy.value as T, stored: true });
      }).catch(() => undefined);
    }
  }
  const [resource, { refetch }] = createResource<T>(async () => {
    const value = await read();
    if (owner && current() && activeLinkedMailbox() === null) {
      if (spec.validate(value)) {
        memory.set(memoryKey(section, owner), value);
        // Refused by the store unless this visit's settings are confirmed and allow persistence.
        void store.writeSection(owner, section, value).catch(() => undefined);
      } else {
        memory.delete(memoryKey(section, owner));
        void store.removeSections(owner, section).catch(() => undefined);
      }
    }
    return value;
  });
  const answered = (): boolean => resource.state === 'ready' || resource.state === 'refreshing';
  /** The kept copy while it may be shown: the account is current and the policy on screen allows caching. */
  const shown = (): T | undefined => {
    const copy = kept();
    if (!copy || !current()) return undefined;
    const policy = readMailCachePolicy();
    if (!policy.enabled) return undefined;
    // A copy read from disk also needs list persistence: confirmed settings that turn it off end it.
    if (copy.stored && settingsConfirmed() && !policy.persistLists) return undefined;
    return copy.value;
  };
  // An answer equal to what is on screen must not rebuild the section's rows.
  const value = createMemo<T | undefined>(() => (answered() ? resource.latest : shown()), undefined, {
    equals: (a, b) => a === b || (a !== undefined && b !== undefined && JSON.stringify(a) === JSON.stringify(b)),
  });
  const accessor = (() => value()) as KeptResource<T>;
  Object.defineProperties(accessor, {
    loading: { get: () => !answered() && shown() === undefined && resource.loading },
    error: { get: () => (shown() === undefined ? resource.error : undefined) },
  });
  return [accessor, { refetch, refreshing: () => !answered() && shown() !== undefined, confirmed: answered }];
}
