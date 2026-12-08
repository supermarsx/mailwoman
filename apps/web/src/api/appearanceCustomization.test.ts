import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadCustomization, type CustomizationSnapshot } from './appearanceCustomization.ts';
import { activateAccountPreferences, suspendAccountPreferences } from './accountPreferenceLifecycle.ts';

const AUTHORITY = 'msa1_t135_authority';
const held: CustomizationSnapshot = {
  etag: '"doc.answer"',
  value: { ownerId: 'acct-a', storageAuthority: AUTHORITY, document: { version: 1, css: '', script: '' }, compiledCss: '', cssEnabled: false, scriptEnabled: false, cssAllowed: false, lockedFields: [], scopeClass: 'mw-custom-mail' },
};
let network: ReturnType<typeof vi.fn>;
beforeEach(() => {
  activateAccountPreferences('acct-a', AUTHORITY);
  network = vi.fn(async () => new Response(null, { status: 304, headers: { etag: held.etag } }));
  vi.stubGlobal('fetch', network);
});
afterEach(() => { suspendAccountPreferences(); vi.unstubAllGlobals(); });

it('sends the held tag and keeps the held snapshot on a 304 (t135)', async () => {
  const result = await loadCustomization({ kind: 'mailbox', accountId: 'acct-a' }, new AbortController().signal, held);
  expect(result).toBe(held);
  const init = network.mock.calls[0]?.[1] as RequestInit;
  expect(new Headers(init.headers).get('if-none-match')).toBe(held.etag);
});

it('treats a 304 without a held snapshot as a failed load', async () => {
  await expect(loadCustomization({ kind: 'mailbox', accountId: 'acct-a' }, new AbortController().signal)).rejects.toThrow();
  const init = network.mock.calls[0]?.[1] as RequestInit;
  expect(new Headers(init.headers).has('if-none-match')).toBe(false);
});
