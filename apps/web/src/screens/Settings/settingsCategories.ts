import {loadCatalog} from '../../i18n';
void loadCatalog('resilience');
// t66: the user Settings navigation, grouped into categories. Each category
// lists its sections in order of how often they are opened. Section ids are the
// workspace routes (`navigate({section})`) and stay unchanged. t86: every
// section has its own glyph from components/Icon.tsx (no two share one).
import type { IconName } from '../../components/Icon.tsx';

export interface SettingsSectionEntry { id: string; label: string; icon: IconName; terms?: string }
export interface SettingsCategory { id: string; label: string; sections: readonly SettingsSectionEntry[] }

export const SETTINGS_CATEGORIES: readonly SettingsCategory[] = [
  { id: 'account', label: 'settings-category-account', sections: [
    { id: 'linked-accounts', label: 'linked-accounts-title', icon: 'mailboxes', terms: 'mailboxes accounts switch link imap pop3 ews' },
    { id: 'identities', label: 'settings-ident-title', icon: 'identityProvider', terms: 'from address sender name' },
    { id: 'signatures', label: 'settings-sig-title', icon: 'signature' },
    { id: 'security', label: 'security-center-title', icon: 'shield', terms: 'password passkey totp two factor authentication sessions encryption' },
    { id: 'privacy', label: 'privacy-title', icon: 'eyeOff', terms: 'remote images tracking telemetry analytics original html unsanitized sanitizing sanitization formatting layout' },
  ] },
  { id: 'mail', label: 'settings-category-mail', sections: [
    { id: 'reader', label: 'reader-settings-title', icon: 'mailRead', terms: 'message reading images layout dark mode' },
    { id: 'compose', label: 'settings-compose-title', icon: 'compose', terms: 'editor reply quote font signature recipients cc bcc draft' },
    { id: 'folders', label: 'settings-folders-title', icon: 'folder', terms: 'sidebar mappings count pin order icons spam trash focused inbox other tabs' },
    { id: 'retention', label: 'settings-retention-title', icon: 'archive', terms: 'delete purge trash junk archive old messages days keep clean up rules' },
    { id: 'labels', label: 'labels-title', icon: 'tag', terms: 'tags colour color' },
    { id: 'assistant', label: 'assist-settings-title', icon: 'assistant', terms: 'ai assistant prompts archive indexing search triggers automation' },
    { id: 'rules', label: 'settings-nav-rules', icon: 'filter', terms: 'filter automation sieve' },
    { id: 'searches', label: 'settings-search-title', icon: 'search', terms: 'search folder' },
    { id: 'receipts', label: 'receipts-title', icon: 'mailCheck', terms: 'read receipt delivery dsn' },
    { id: 'mail-transfer', label: 'mail-transfer-title', icon: 'transfer', terms: 'import export download eml mbox' },
  ] },
  { id: 'interface', label: 'settings-category-interface', sections: [
    { id: 'appearance', label: 'settings-appearance', icon: 'palette', terms: 'theme dark light color accent badge unread counter css javascript font density branding toolbar ribbon actions import export backup restore preferences leetspeak 1337 text texto normal' },
    { id: 'shortcuts', label: 'settings-nav-keyboard-display', icon: 'keyboard', terms: 'keyboard display key hotkey drag selection' },
    { id: 'notifications', label: 'settings-notif-title', icon: 'bell', terms: 'push alerts sound browser' },
    { id: 'time', label: 'settings-nav-regional', icon: 'clock', terms: 'language idioma langue sprache regional region locale date time format timezone clock calendar week iana' },
  ] },
  { id: 'integrations', label: 'settings-category-integrations', sections: [
    { id: 'nextcloud', label: 'nextcloud-account-title', icon: 'nextcloud', terms: 'files contacts calendar cloud' },
    { id: 'packages', label: 'packages-title', icon: 'package', terms: 'parcel delivery tracking' },
    { id: 'access', label: 'settings-nav-access', icon: 'key', terms: 'api keys mcp tokens sharing permissions' },
  ] },
  { id: 'about', label: 'settings-category-about', sections: [
    {id:'product-security',label:'res-about',icon:'info',terms:'about version software bom sbom cra security vulnerabilities support dependencies licenses'},
    { id: 'metadata', label: 'settings-nav-metadata', icon: 'serverMetadata', terms: 'server metadata version' },
  ] },
];

/** The category a section belongs to, or undefined for a section outside the nav. */
export function categoryOf(section: string): SettingsCategory | undefined {
  return SETTINGS_CATEGORIES.find(category => category.sections.some(entry => entry.id === section));
}

/**
 * The categories to show: sections the caller does not support are dropped,
 * sections that do not match every query term are dropped, and a category left
 * with no section is dropped. A query term may match the category name too.
 */
export function visibleCategories(
  supported: (section: string) => boolean,
  query: string,
  translate: (id: string) => string,
): Array<{ category: SettingsCategory; sections: SettingsSectionEntry[] }> {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return SETTINGS_CATEGORIES.map(category => {
    const name = translate(category.label);
    const sections = category.sections.filter(entry => supported(entry.id)
      && terms.every(term => `${translate(entry.label)} ${name} ${entry.terms ?? ''}`.toLocaleLowerCase().includes(term)));
    return { category, sections };
  }).filter(group => group.sections.length > 0);
}
