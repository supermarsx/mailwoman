// t120 §2.8.1: every registry key is placed on exactly one side — shown from a
// kept copy, or held until this visit's answer. The registry list here is
// `KNOWN_KEYS`, which a Rust test keeps equal to the server registry
// (`crates/mw-settings/src/settings_registry.rs`), so a key added to the
// registry fails this test until someone decides where it belongs.
import { describe, expect, it } from 'vitest';
import { KNOWN_KEYS } from '../screens/Admin/Settings/keys.ts';
import { isStaleSafeSetting, STALE_SAFE_KEYS, staleSafeSettings } from './settingsStaleSafe.ts';
import { CONFIRM_FIRST_KEYS, CONFIRM_FIRST_NAMESPACES } from './settingsStaleSafe.classification.ts';

const namespace = (key: string): string => key.split('.')[0]!;
const entry = (value: unknown) => ({ value, source: 'user' as const, locked: false });

describe('stale-safe settings allowlist', () => {
  it('classifies every registry key exactly once', () => {
    const confirmKeys = new Set(CONFIRM_FIRST_KEYS);
    const confirmNamespaces = new Set(CONFIRM_FIRST_NAMESPACES);
    const unclassified: string[] = [];
    const twice: string[] = [];
    for (const key of KNOWN_KEYS) {
      const sides = [STALE_SAFE_KEYS.has(key), confirmKeys.has(key), confirmNamespaces.has(namespace(key))].filter(Boolean).length;
      if (sides === 0) unclassified.push(key);
      if (sides > 1) twice.push(key);
    }
    expect(unclassified).toEqual([]);
    expect(twice).toEqual([]);
  });

  it('names only keys the registry has', () => {
    const known = new Set(KNOWN_KEYS);
    expect([...STALE_SAFE_KEYS].filter((key) => !known.has(key))).toEqual([]);
    expect(CONFIRM_FIRST_KEYS.filter((key) => !known.has(key))).toEqual([]);
    const namespaces = new Set(KNOWN_KEYS.map(namespace));
    expect(CONFIRM_FIRST_NAMESPACES.filter((name) => !namespaces.has(name))).toEqual([]);
  });

  it('keeps a confirm-first namespace free of stale-safe keys', () => {
    const confirmNamespaces = new Set(CONFIRM_FIRST_NAMESPACES);
    expect([...STALE_SAFE_KEYS].filter((key) => confirmNamespaces.has(namespace(key)))).toEqual([]);
  });

  // Written out here, not derived from the module: the keys the plan and the
  // user's decision name as "must be confirmed first".
  it.each([
    'mail.cache.prefetchEnabled', 'mail.cache.preloadHeaders', 'mail.cache.preloadMessages', 'mail.cache.hoverEnabled',
    'mail.cache.focusEnabled', 'mail.cache.idleEnabled', 'mail.cache.keepIndefinitely', 'mail.cache.messages',
    'accounts.preloadLinked', 'web.prefetch.enabled', 'web.prefetch.modules', 'cap.remote_images', 'cap.remote_content.direct',
    'images.trustedHosts', 'images.blockedHosts', 'links.trustedSenders', 'mail.reader.allowOriginalHtml',
    'mail.reader.unsafeHtmlMode', 'mail.readReceipts', 'mail.requestReadReceipt', 'mail.openTracking', 'mail.send.maxDelayedSeconds',
    'mail.compose.checkMissingAttachment', 'dlp.enabled', 'observability.clientTiming.enabled', 'notifications.enabled',
    'compose.layout.defaultFont', 'compose.layout.replyFont', 'compose.layout.plainTextFont', 'mail.replyAll.excludeOwnAddresses',
    'notifications.askPermission', 'assistant.enabled', 'assistant.allowSearch', 'mail.showSpam', 'mail.resumeTabs',
    'mail.smartArchive.enabled', 'offline.enabled', 'security.sessionIdleMinutes', 'signin.methods', 'twofa.required',
    'accounts.linkingEnabled', 'accounts.storeLinkedCredentials', 'appearance.customCssEnabled', 'appearance.customJsEnabled',
    'reader.attachmentThumbnails', 'reader.filePreviews', 'mail.brandAvatars', 'contacts.avatarMode', 'mail.unifiedInbox',
    'folders.reorder.enabled', 'mail.allowSend', 'mail.allowDownload', 'privacy.analytics', 'cookies.analytics',
  ])('holds %s until the answer', (key) => {
    expect(isStaleSafeSetting(key)).toBe(false);
  });

  it('filters a map to the allowlist and keeps the entries themselves', () => {
    const density = entry('compact');
    const filtered = staleSafeSettings({
      'appearance.density': density,
      'mail.cache.persistLists': entry(true),
      'mail.cache.prefetchEnabled': entry(true),
      'accounts.preloadLinked': entry(true),
      'cap.remote_images': entry(true),
      'not.a.registry.key': entry(1),
    });
    expect(Object.keys(filtered).sort()).toEqual(['appearance.density', 'mail.cache.persistLists']);
    expect(filtered['appearance.density']).toBe(density);
  });

  it('does not match inherited object properties', () => {
    expect(isStaleSafeSetting('constructor')).toBe(false);
    expect(isStaleSafeSetting('__proto__')).toBe(false);
    expect(isStaleSafeSetting('toString')).toBe(false);
  });
});
