// Translation packs: three files per locale (app, extra and admin) instead of
// one file per namespace. Each namespace stays its own FluentResource, with
// repeated message ID prefixes compacted only during serialization.
//
// The English fallback is merged here, at build time: in a non-English pack every
// message or term that the locale does not define in ANY of its namespaces is
// appended, with its English text, to the pack's copy of that namespace. The
// runtime then needs only the active locale's pack. This reproduces the lookup
// the registry performs on the chain [locale, en]: a message id is taken from the
// locale when any of its namespaces defines it, otherwise from English.
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {PACK_KINDS, type PackKind} from '../src/i18n/catalogAssetLoaders.ts';

export {PACK_KINDS, type PackKind};
export const SOURCE_LOCALE = 'en';

/**
 * Namespaces only the admin console loads. Reviewed by hand: a namespace that is
 * not listed is an app namespace, so a new `admin-*.ftl` file ships in the app
 * pack until it is added here (catalogPacks.test.mjs lists the unclassified names).
 */
export const ADMIN_NAMESPACES: readonly string[] = [
  'admin', 'admin-admins', 'admin-assist', 'admin-analytics', 'admin-branding', 'admin-cache',
  'admin-compliance', 'admin-consents', 'admin-console-url-mail', 'admin-cookies', 'admin-dashboard', 'admin-data-requests',
  'admin-database', 'admin-diagnostics', 'admin-directory', 'admin-domain-guided',
  'admin-domains', 'admin-encryption', 'admin-erasure', 'admin-features', 'admin-geoip', 'admin-governance',
  'admin-hosting', 'admin-http-limits', 'admin-identity', 'admin-inbound', 'admin-maintenance', 'admin-metrics-persisted',
  'admin-passkeys', 'admin-personal', 'admin-policy', 'admin-privacy-speed', 'admin-requests',
  'admin-restrictions', 'admin-retention', 'admin-role-purpose', 'admin-security', 'admin-settings', 'admin-ssh', 'admin-stats',
  'admin-telemetry', 'admin-users', 'admin-ux', 'admin-webhooks',
];

/**
 * `admin-*` namespaces that screens outside the admin console load, and the pack
 * they were given. admin-shell (18 KB) is in the app pack (the empty-folder dialog
 * uses it). admin-settings (302 KB in English, about 70 KB gzip of every app pack)
 * stays in the admin pack, so Settings > Transfer fetches the admin pack when it
 * opens; moving it here is one line plus this list.
 */
export const APP_RESIDENT_ADMIN_NAMESPACES: readonly string[] = ['admin-shell'];
export const ADMIN_PACK_NAMESPACES_LOADED_OUTSIDE_ADMIN: readonly string[] = ['admin-settings'];

/**
 * Namespaces no module of the chunks a mail session loads (entry, core, core-lazy, login, mail,
 * shared, mail-lazy, compose, editor, shared-lazy, admin-lazy, dialogs, viewers) loads by name:
 * Settings sections, the PIM and keys modules, About and the like. They ship in a third pack per
 * locale, `extra`, fetched on the first request for one of them and by the idle fill, so the
 * `app` pack a session fetches first stays within its cap (t138, user decision 2026-12-08).
 * catalogPacks.test.mjs checks that the session chunks' modules never load one of them.
 * Two admin console sections' namespaces (breach alerts, domain backends: each loaded by its
 * own section only) are here too, so the admin pack keeps room under its cap.
 */
export const EXTRA_NAMESPACES: readonly string[] = ['admin-breaches', 'admin-domain-backends', 'about', 'account-activity', 'apikeys', 'client-errors', 'data-requests', 'keys', 'mail-transfer', 'original-html-settings', 'packages', 'passwd', 'resilience', 'settings-transfer'];

const adminSet = new Set(ADMIN_NAMESPACES);
const extraSet = new Set(EXTRA_NAMESPACES);
export function packKind(namespace: string): PackKind {
  return adminSet.has(namespace) ? 'admin' : extraSet.has(namespace) ? 'extra' : 'app';
}

const ENTRY_START = /^(-?[A-Za-z][A-Za-z0-9_-]*)[ \t]*=/;

/**
 * The entries (messages and terms) of one Fluent source, id -> verbatim block.
 * An entry starts at a line whose first column holds `id =` and runs to the next
 * line that starts in the first column; continuation lines (patterns, attributes,
 * selectors) are always indented in Fluent, and blank lines inside a pattern are
 * followed by an indented line.
 */
export function splitEntries(source: string): Map<string, string> {
  const lines = source.split(/\r?\n/);
  const out = new Map<string, string>();
  let id: string | null = null;
  let block: string[] = [];
  const flush = (): void => {
    if (id === null) return;
    while (block.length > 1 && block[block.length - 1]!.trim() === '') block.pop();
    if (!out.has(id)) out.set(id, block.join('\n'));
    id = null;
    block = [];
  };
  for (const line of lines) {
    const start = ENTRY_START.exec(line);
    if (start) {
      flush();
      id = start[1]!;
      block = [line];
    } else if (id !== null && (line.trim() === '' || /^[ \t]/.test(line))) {
      block.push(line);
    } else {
      flush();
    }
  }
  flush();
  return out;
}

export type LocaleSources = Map<string, Map<string, string>>;

/** Worker manifests need namespace names only, never the translation bodies. */
export function readLocaleNamespaces(localesDir: string): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  const locales = readdirSync(localesDir, {withFileTypes: true}).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  for (const locale of locales) {
    const files = readdirSync(join(localesDir, locale)).filter((file) => file.endsWith('.ftl')).sort();
    out.set(locale, new Set(files.map((file) => file.slice(0, -'.ftl'.length))));
  }
  return out;
}

/** locale -> namespace -> ftl text, for every locale directory under `localesDir`. */
export function readLocaleSources(localesDir: string): LocaleSources {
  const out: LocaleSources = new Map();
  for (const [locale, namespaces] of readLocaleNamespaces(localesDir)) {
    const files = new Map<string, string>();
    for (const name of namespaces) {
      files.set(name, readFileSync(join(localesDir, locale, `${name}.ftl`), 'utf8'));
    }
    out.set(locale, files);
  }
  return out;
}

/** Every namespace of a locale after the English merge: its own files plus English-only files. */
export function packNamespaces(sources: LocaleSources | Map<string, Set<string>>, locale: string): string[] {
  const names = new Set<string>([...(sources.get(locale)?.keys() ?? []), ...(sources.get(SOURCE_LOCALE)?.keys() ?? [])]);
  return [...names].sort();
}

/**
 * One locale's namespaces with the English fallback merged in. English itself is
 * returned unchanged (as the text of each file).
 */
export function mergeEnglishFallback(sources: LocaleSources, locale: string): Map<string, string> {
  const own = sources.get(locale) ?? new Map<string, string>();
  const english = sources.get(SOURCE_LOCALE) ?? new Map<string, string>();
  const merged = new Map<string, string>();
  if (locale === SOURCE_LOCALE) {
    for (const [namespace, text] of english) merged.set(namespace, text);
    return merged;
  }
  const defined = new Set<string>();
  for (const text of own.values()) for (const id of splitEntries(text).keys()) defined.add(id);
  for (const namespace of packNamespaces(sources, locale)) {
    let text = own.get(namespace) ?? '';
    const missing: string[] = [];
    for (const [id, block] of splitEntries(english.get(namespace) ?? '')) if (!defined.has(id)) missing.push(block);
    if (missing.length > 0) text = `${text}${text === '' || text.endsWith('\n') ? '' : '\n'}\n${missing.join('\n')}\n`;
    merged.set(namespace, text);
  }
  return merged;
}

export interface Pack {
  locale: string;
  kind: PackKind;
  /** Namespace -> ftl text, keys sorted. */
  files: Record<string, string>;
}

/** The packs of every locale: app, admin and extra, in locale order. */
export function buildPacks(sources: LocaleSources): Pack[] {
  const packs: Pack[] = [];
  for (const locale of sources.keys()) {
    const merged = mergeEnglishFallback(sources, locale);
    for (const kind of PACK_KINDS) {
      const files: Record<string, string> = {};
      for (const namespace of [...merged.keys()].sort()) if (packKind(namespace) === kind) {
        // First-column comments are source documentation, not Fluent patterns.
        // Build identical packs from LF and CRLF checkouts while preserving
        // Fluent multiline whitespace and closing braces.
        files[namespace]=merged.get(namespace)!.split(/\r?\n/).filter(line=>!line.startsWith('#'))
          // Spaces around a message's first equals sign are Fluent syntax,
          // never part of the pattern. Leave indented continuations alone.
          .map(line=>{
            const entry=line.replace(/^(-?[a-zA-Z][a-zA-Z0-9_-]*) += */, '$1=');
            // Whitespace inside a simple variable placeable is syntax. Keep
            // literal strings, selectors and visible surrounding spaces intact.
            return entry.includes('"')?entry:entry.replace(/\{ *(\$[a-zA-Z][a-zA-Z0-9_-]*) *\}/g,'{$1}');
          }).join('\n')
          // In simple Fluent selects, indentation before each variant key is
          // syntax. Keep one space and leave multiline variant bodies alone.
          .replace(/\{ *\$[a-zA-Z][a-zA-Z0-9_-]* +->\n(?: +\*?\[[a-zA-Z0-9_-]+\][^\n]*\n)+ *\}/g,
            select=>select.replace(/^ +(?=\*?\[)/gm,' '))
          // Blank lines between entries are separators. Keep those inside patterns.
          .replace(/\n\n+(?=[-a-zA-Z])/g, '\n').replace(/^\n+|\n+$/g, '');
      }
      packs.push({locale, kind, files});
    }
  }
  return packs;
}

/** Deterministic file content of a pack. */
export function serializePack(pack: Pack): string {
  return JSON.stringify(Object.fromEntries(Object.entries(pack.files).map(([namespace, text]) => {
    // Strings are the original format. Tag only modules where prefix sharing
    // saves bytes and no literal line could be mistaken for an encoded ID.
    if (/^~/m.test(text)) return [namespace, text];
    const prefix = namespace + '-';
    const short = text.split('\n').map(line => line.startsWith(prefix) ? '~' + line.slice(prefix.length) : line).join('\n');
    return [namespace, short.length + 2 < text.length ? [short] : text];
  })));
}

/** The asset name a pack is emitted under; the build adds `-<hash>` before `.json`. */
export function packAssetName(locale: string, kind: PackKind): string {
  return `catalog.${locale}.${kind}.json`;
}

/** Build output of an app pack (`assets/catalog.<locale>.app-<hash>.json`): precached; admin packs are not. */
export function isAppCatalogPack(path: string): boolean {
  return /^\/assets\/catalog\.[^./]+\.app-[^/]+\.json$/.test(path);
}

/** Packs in the full offline list (precacheMode "all"): app and extra, never admin (t138). */
export function isOfflineCatalogPack(path: string): boolean {
  return isAppCatalogPack(path) || /^\/assets\/catalog\.[^./]+\.extra-[^/]+\.json$/.test(path);
}
