/**
 * Production wire format: one JSON pack per locale and kind, keyed by namespace: `app` (what a
 * mail session loads), `extra` (Settings, PIM and other screens a session may never open; t138)
 * and `admin` (the admin console).
 */
export const PACK_KINDS = ['app', 'admin', 'extra'] as const;
export type PackKind = typeof PACK_KINDS[number];
export interface CatalogEntry { locale: string; namespace: string; kind: PackKind }
/** `<locale>/<kind>` -> URL of the hashed pack, relative to the page. */
export type PackTable = Record<string, string>;

/**
 * A plain string remains literal FTL. A single-element array tags a namespace
 * whose repeated column-zero message ID prefix was replaced by "~" at build
 * time. Restore only the requested namespace, before Fluent parses its text.
 */
export function decodeCatalogModule(namespace: string, value: unknown): string {
 if (typeof value === 'string') return value;
 if (!Array.isArray(value) || value.length !== 1 || typeof value[0] !== 'string') throw new Error('Invalid translation module');
 return value[0].replace(/^~/gm, () => namespace + '-');
}

/** Id of the JSON block the build writes into index.html (scripts/catalogAssets.ts). */
export const PACK_TABLE_ID = 'mw-catalog-packs';

/** The table the build embeds in the page, or undefined outside a production page. */
export function readPackTable(doc: Pick<Document, 'getElementById'> | undefined = typeof document === 'undefined' ? undefined : document): PackTable | undefined {
 const text = doc?.getElementById(PACK_TABLE_ID)?.textContent;
 if (!text) return undefined;
 try {
  const parsed: unknown = JSON.parse(text);
  return parsed !== null && typeof parsed === 'object' ? (parsed as PackTable) : undefined;
 } catch { return undefined; }
}

const key = (locale: string, namespace: string): string => `../../locales/${locale}/${namespace}.ftl`;

/**
 * Loaders keyed like the development glob (`../../locales/<locale>/<namespace>.ftl`).
 * A pack is fetched on the first request for any of its namespaces and shared by
 * the rest; a failed fetch is forgotten so the next request retries it. Each
 * namespace is handed back as text, parsed by the caller only when first used.
 */
// eslint-disable-next-line mw/no-global-fetch -- Public hashed text assets; no account API requests or writes.
export function catalogPackLoaders(entries: readonly CatalogEntry[], table: () => PackTable | undefined = readPackTable, request: typeof fetch = (...args) => fetch(...args), baseUri: () => string | undefined = () => (typeof document === 'undefined' ? undefined : document.baseURI)): Record<string, () => Promise<string>> {
 const packs = new Map<string, Promise<Record<string, unknown>>>();
 const fetchPack = async (locale: string, kind: PackKind): Promise<Record<string, unknown>> => {
  // The table sits in index.html; give a pack requested during startup one macrotask per retry to see it.
  let urls = table();
  for (let wait = 0; urls === undefined && wait < 3; wait++) { await new Promise((resolve) => setTimeout(resolve, 0)); urls = table(); }
  const relative = urls?.[`${locale}/${kind}`];
  if (relative === undefined) throw new Error(`Translation pack missing: ${locale}/${kind}`);
  const base = baseUri();
  const response = await request(base === undefined ? relative : new URL(relative, base).href);
  if (!response.ok) throw new Error(`Translation catalog unavailable (${response.status})`);
  return (await response.json()) as Record<string, unknown>;
 };
 return Object.fromEntries(entries.map(({locale, namespace, kind}) => [key(locale, namespace), async () => {
  const id = `${locale}/${kind}`;
  let pack = packs.get(id);
  if (pack === undefined) {
   pack = fetchPack(locale, kind);
   packs.set(id, pack);
   pack.catch(() => { if (packs.get(id) === pack) packs.delete(id); });
  }
  const text = (await pack)[namespace];
  if (text === undefined) throw new Error(`Missing translation catalog: ${key(locale, namespace)}`);
  return decodeCatalogModule(namespace, text);
 }]));
}
