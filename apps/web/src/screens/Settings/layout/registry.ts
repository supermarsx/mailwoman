import {ASSISTANT_CARD,MAILING_LIST_CARD_SPEC,MAIL_CARD_SPECS} from './mailFeatureSpecs.ts';
import {SETTINGS_TRANSFER_CARD} from '../SettingsTransfer.tsx';
// Static search index for the converted Settings sections, so a search can list
// rows in sections that have not been opened (and so are not in the DOM yet).
// Each section exports its CardSpec list next to the component that renders it;
// registry.test.tsx renders those components and fails if a spec row id is not
// present exactly once, so the index cannot drift from the screens.
import { COMPOSE_CARDS } from '../ComposePreferences.tsx';
import { COMPOSE_DEFAULTS_CARD } from '../ComposeDefaults.tsx';
import { DRAFT_SAVE_CARD } from '../DraftSavePreferences.tsx';
import { READER_CARD_SPECS } from '../ReaderAppearance.tsx';
import { INTERFACE_CARD } from '../InterfacePreferences.tsx';
import { FOLDER_COUNT_CARD } from '../FolderCountPreferences.tsx';
import { PROPERTIES_CARD } from '../PropertiesPreferences.tsx';
import { CACHE_CARDS } from '../CachePreferences.tsx';
import {SMART_ARCHIVE_CARD} from './mailFeatureSpecs.ts';
import { AVATAR_CARD } from '../ContactAppearance.tsx';
import { SAVE_CONTACTS_CARD } from '../SaveContactsSettings.tsx';
import { UNDO_CARD } from '../UndoRedoPreferences.tsx';
import { APPEARANCE_CARDS } from './appearanceSpecs.ts';
import { FOLDER_PREFERENCE_CARDS } from './foldersSpecs.ts';
import { NOTIFICATION_CARDS } from '../Notifications.tsx';
import { LIST_CARDS, SECURITY_SECTION_CARDS, DEVICE_PREFERENCE_CARDS, SHORTCUT_CARDS, PRIVACY_CARDS, COMPOSE_EXTRA_CARDS, MISC_SECTION_CARDS } from './listSpecs.ts';
import { createMemo, createSignal } from 'solid-js';
import { SETTINGS_PANE_CATALOGS } from '../../../boot/settingsPrefetch.ts';
import { COMPOSE_FEATURE_CATALOGS } from '../../../components/compose/composeFeatures.ts';
import { loadCatalog, rawT } from '../../../i18n';
import { activeLocaleSignal } from '../../../i18n/registry.ts';
import { displayText } from '../../../i18n/presentation.ts';
import type { IconName } from '../../../components/Icon.tsx';
import { SETTINGS_CATEGORIES } from '../settingsCategories.ts';
import { makeSearchFields, settingsMatchScore, tokens } from './searchModel.ts';
import { searchAliases } from './searchAliases.ts';
import { PIM_RETENTION_CARDS } from '../PimRetention.tsx';
import { COMPOSER_FEATURES_CARD } from '../ComposerFeatures.tsx';
import { COMPOSE_DELIVERY_CARD } from '../ComposeDelivery.tsx';
import type { CardSpec } from './rows.tsx';
import { SEARCH_SCOPE_CARD } from '../SearchScopePreferences.tsx';
import {REGIONAL_CARD} from '../RegionalFormats.tsx';

export const SETTINGS_REGISTRY: readonly CardSpec[] = [
  ASSISTANT_CARD,
  MAILING_LIST_CARD_SPEC,
  REGIONAL_CARD,
  SMART_ARCHIVE_CARD,
  SEARCH_SCOPE_CARD, SETTINGS_TRANSFER_CARD,
  ...READER_CARD_SPECS, ...MAIL_CARD_SPECS, ...COMPOSE_CARDS, COMPOSE_DEFAULTS_CARD, DRAFT_SAVE_CARD,
  COMPOSE_DELIVERY_CARD, COMPOSER_FEATURES_CARD,
  INTERFACE_CARD, FOLDER_COUNT_CARD, PROPERTIES_CARD, ...CACHE_CARDS, AVATAR_CARD, SAVE_CONTACTS_CARD, UNDO_CARD, ...APPEARANCE_CARDS, ...FOLDER_PREFERENCE_CARDS, ...NOTIFICATION_CARDS,
  ...LIST_CARDS, ...SECURITY_SECTION_CARDS, ...DEVICE_PREFERENCE_CARDS, ...SHORTCUT_CARDS, ...PRIVACY_CARDS, ...COMPOSE_EXTRA_CARDS, ...MISC_SECTION_CARDS, ...PIM_RETENTION_CARDS,
];

export interface SettingsSearchHit {
  kind: 'section' | 'card' | 'row';
  section: string;
  sectionTitle: string;
  categoryTitle: string;
  icon: IconName;
  card?: string;
  cardTitle?: string;
  row?: string;
  label: string;
  description?: string;
}

interface SearchEntry {
  hit: SettingsSearchHit;
  fields: ReturnType<typeof makeSearchFields>;
}

// These sections may never have mounted, so their catalog fetches are owned by search.
const searchCatalogs = new Set([
  ...SETTINGS_PANE_CATALOGS,
  ...COMPOSE_FEATURE_CATALOGS,
  'attachment-preview', 'avatars', 'bars', 'context-menus', 'cookies', 'data-requests',
  'file-previews', 'folder-dnd', 'mentions', 'notices', 'properties', 'quota',
  'reader-actions', 'response-templates', 'search-scope', 'send-delay', 'settings-transfer',
  'snooze', 'your-data',
]);

const cardsBySection = new Map<string, CardSpec[]>();
for (const card of SETTINGS_REGISTRY) {
  const cards = cardsBySection.get(card.section);
  if (cards) cards.push(card);
  else cardsBySection.set(card.section, [card]);
}

function translated(id: string | undefined): string | undefined {
  if (!id) return undefined;
  const text = rawT(id);
  return text === id ? undefined : text;
}

function buildSearchIndex(): SearchEntry[] {
  const locale = activeLocaleSignal();
  const entries: SearchEntry[] = [];
  function add(hit: SettingsSearchHit, id: string, keywords: string, context: string): void {
    entries.push({
      hit,
      fields: makeSearchFields(hit.label, `${keywords} ${searchAliases(id, locale)}`, hit.description, context),
    });
  }
  for (const category of SETTINGS_CATEGORIES) {
    const categoryTitle = translated(category.label) ?? '';
    for (const section of category.sections) {
      const sectionTitle = translated(section.label);
      if (!sectionTitle) continue;
      const base = { section: section.id, sectionTitle, categoryTitle, icon: section.icon };
      const sectionContext = `${sectionTitle} ${categoryTitle} ${section.id}`;
      const sectionHelp = translated(section.help);
      add({ ...base, kind: 'section', label: sectionTitle, ...(sectionHelp ? { description: sectionHelp } : {}) },
        section.id, `${section.terms ?? ''} ${categoryTitle}`, '');

      for (const card of cardsBySection.get(section.id) ?? []) {
        const cardTitle = translated(card.title);
        if (!cardTitle) continue;
        const destination = { ...base, card: card.id, cardTitle };
        const cardHelp = translated(card.help);
        add({ ...destination, kind: 'card', label: cardTitle, ...(cardHelp ? { description: cardHelp } : {}) },
          card.id, '', sectionContext);

        for (const row of card.rows) {
          const label = translated(row.label);
          if (!label) continue;
          const rowHelp = translated(row.help);
          add({ ...destination, kind: 'row', row: row.id, label, ...(rowHelp ? { description: rowHelp } : {}) },
            row.id, row.keywords ?? '', `${cardTitle} ${sectionContext}`);
        }
      }
    }
  }
  return entries;
}

const commandWords = new Set(['how', 'do', 'i', 'can', 'to', 'the', 'a', 'an', 'is', 'where', 'change', 'set', 'find']);

function rank(entries: readonly SearchEntry[], words: readonly string[], supported: (section: string) => boolean): SettingsSearchHit[] {
  const matches = entries.flatMap(({ hit, fields }) => {
    if (!supported(hit.section)) return [];
    const score = settingsMatchScore(words, fields);
    return score ? [{ hit, score: score + (hit.kind === 'row' ? 1 : 0) }] : [];
  });
  matches.sort((a, b) => b.score - a.score);
  const matchedRows = new Set(matches.flatMap(({ hit }) => hit.kind === 'row' ? [`${hit.card}\u0000${hit.label}`] : []));
  return matches
    .map(({ hit }) => hit)
    .filter(hit => hit.kind !== 'card' || !matchedRows.has(`${hit.card}\u0000${hit.label}`));
}

/** Create a translated index once per results surface and rank it as the query changes. */
export function createSettingsSearch() {
  const index = createMemo(buildSearchIndex);
  const [loading, setLoading] = createSignal(false);
  let catalogsRequested = false;
  function search(query: string, supported: (section: string) => boolean): SettingsSearchHit[] {
    const words = tokens(query);
    if (!words.length) return [];
    if (!catalogsRequested) {
      catalogsRequested = true;
      setLoading(true);
      void Promise.allSettled([...searchCatalogs].map(module => loadCatalog(module))).then(() => setLoading(false));
    }
    const entries = index();
    const matches = rank(entries, words, supported);
    const likelyTerms = words.filter(word => !commandWords.has(word));
    const results = matches.length || likelyTerms.length === words.length ? matches : rank(entries, likelyTerms, supported);
    return results.map(hit => ({
      ...hit,
      label: displayText(hit.label),
      categoryTitle: displayText(hit.categoryTitle),
      sectionTitle: displayText(hit.sectionTitle),
      ...(hit.cardTitle ? { cardTitle: displayText(hit.cardTitle) } : {}),
      ...(hit.description ? { description: displayText(hit.description) } : {}),
    }));
  }
  return Object.assign(search, { loading });
}
