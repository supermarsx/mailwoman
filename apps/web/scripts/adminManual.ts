import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';
import { defaultTreeAdapter as tree, parseFragment, type DefaultTreeAdapterTypes as T } from 'parse5';
import type { Plugin } from 'vite';

type ManualNode = string | { tag: string; attrs?: Record<string, string>; children?: ManualNode[] };
type ManualSearchEntry = { slug: string; anchor: string; heading: string; text: string };
type Source = { slug: string; body: string; title: string; redirect?: string; searchable?: false };
const manualUrl = 'https://supermarsx.github.io/mailwoman/';
const sourceUrl = 'https://github.com/supermarsx/mailwoman/blob/master/';
const root = fileURLToPath(new URL('../../../docs/', import.meta.url));
const namespace = 'virtual:mailwoman-admin-manual';
const devPrefix = '/__mw-manual/';
const assetPrefix = '/assets/admin-manual/';
const excluded = new Set(['node_modules', 'public', 'screenshots', 'vendor']);
const tags = new Set('a blockquote br code del em h1 h2 h3 h4 h5 h6 hr img li ol p pre s strong table tbody td th thead tr ul'.split(' '));
const imageType: Record<string, string> = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', avif: 'image/avif' };
const markdown = new MarkdownIt({ html: false, linkify: true });

function documentSlug(path: string): string {
  const clean = path.replace(/^\/+/, '').replace(/\.md$/i, '').replace(/\.html$/i, '');
  return !clean || clean.endsWith('/') ? clean + 'index' : clean;
}

function files(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true })
    .filter(item => !item.name.startsWith('.') && !excluded.has(item.name))
    .flatMap(item => {
      const path = join(directory, item.name);
      if (item.isDirectory()) return files(path);
      return item.isFile() && item.name.endsWith('.md') ? [path] : [];
    });
}

function readSource(file: string, directory: string): Source {
  const text = readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const front = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  const body = text.slice(front?.[0].length ?? 0);
  const slug = documentSlug(relative(directory, file).split(sep).join('/'));
  const redirect = /^redirect:\s*['"]?([^\s'"]+)/m.exec(front?.[1] ?? '')?.[1];
  const title = (/^#\s+(.+)$/m.exec(body)?.[1] ?? /^title:\s*(.+)$/m.exec(front?.[1] ?? '')?.[1] ?? slug.split('/').at(-1)!)
    .trim().replace(/^['"]|['"]$/g, '').replace(/[`*_]/g, '');
  const searchable = !/^search:[ \t]*false[ \t]*(?:#.*)?\r?$/m.test(front?.[1] ?? '');
  return { slug, body, title, ...(redirect ? { redirect } : {}), ...(!searchable ? { searchable } : {}) };
}

function decoded(value: string): string {
  try { return decodeURIComponent(value); } catch { return value; }
}

function anchorFor(text: string): string {
  return text.normalize('NFKD').toLowerCase().replace(/\p{M}+/gu, '')
    .replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s+/g, '-');
}

function textOf(node: T.ChildNode): string {
  if (tree.isTextNode(node)) return node.value;
  return tree.isElementNode(node) ? node.childNodes.map(textOf).join('') : '';
}

function manualHref(value: string, slug: string, sources: ReadonlyMap<string, Source>): string | undefined {
  if (/^(?:https?:\/\/|mailto:)/i.test(value)) return value;
  if (value.startsWith('//') || /^[\w+.-]+:/.test(value) || value.includes('\\') || [...value].some(character => character <= ' ')) return undefined;
  if (/^(?:\.\.\/)+(?:SPEC|VERSIONING|SECURITY|CHANGELOG|CONTRIBUTING|README)\.md(?:#|$)/i.test(value)) {
    const rootFile = value.replace(/^(?:\.\.\/)+/, '');
    const docFile = documentSlug(new URL(value, manualUrl + slug).pathname.slice(new URL(manualUrl).pathname.length));
    if (!sources.has(docFile)) return sourceUrl + rootFile;
  }
  const url = new URL(value.startsWith('/') ? value.slice(1) : value, value.startsWith('/') ? manualUrl : manualUrl + slug);
  const base = new URL(manualUrl);
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return url.href;
  const path = decoded(url.pathname.slice(base.pathname.length));
  const initialSlug = documentSlug(path);
  const target = sources.get(initialSlug) ?? sources.get(initialSlug + '/index');
  if (!target) return url.href;
  const redirectUrl = target.redirect?.startsWith('/') ? new URL(target.redirect.slice(1), manualUrl) : undefined;
  const targetSlug = redirectUrl ? documentSlug(decoded(redirectUrl.pathname.slice(base.pathname.length))) : target.slug;
  if (!sources.has(targetSlug) || sources.get(targetSlug)?.redirect) return redirectUrl?.href ?? url.href;
  const anchor = url.hash || redirectUrl?.hash;
  return '#/documentation/' + targetSlug + (anchor ? '?anchor=' + encodeURIComponent(decoded(anchor.slice(1))) : '');
}

const searchableBlocks = new Set(['p', 'li', 'tr', 'pre', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

/** Search what the reader actually renders. A nested list item or paragraph
 * gets its own target, without repeating its text in the parent result. */
function indexArticle(source: Source, content: ManualNode[], reserved: Set<string>, entries: ManualSearchEntry[]) {
  let heading = source.title;
  let sequence = 0;
  function inlineText(node: ManualNode): string {
    if (typeof node === 'string') return node;
    if (searchableBlocks.has(node.tag)) return ' ';
    if (node.tag === 'img') return node.attrs?.alt ?? '';
    if (node.tag === 'br') return ' ';
    const text = node.children?.map(inlineText).join('') ?? '';
    return node.tag === 'td' || node.tag === 'th' ? text + ' ' : text;
  }
  function visit(node: ManualNode): void {
    if (typeof node === 'string') return;
    if (searchableBlocks.has(node.tag)) {
      const text = node.children?.map(inlineText).join('').replace(/\s+/g, ' ').trim();
      if (text) {
        if (/^h[1-6]$/.test(node.tag)) heading = text;
        let anchor = node.attrs?.id;
        if (!anchor) {
          do { anchor = 'mw-item-' + (++sequence); } while (reserved.has(anchor));
          reserved.add(anchor);
          node.attrs = { ...node.attrs, id: anchor };
        }
        entries.push({ slug: source.slug, anchor, heading, text });
      }
    }
    node.children?.forEach(visit);
  }
  content.forEach(visit);
}

export function buildAdminManual(directory: string, prefix: string) {
  const inputs = files(directory);
  const sources = new Map(inputs.map(file => {
    const source = readSource(file, directory);
    return [source.slug, source];
  }));
  const assets = new Map<string, { bytes: Buffer; type: string }>();
  const images = new Map<string, string>();
  function asset(name: string, extension: string, bytes: Buffer, type: string): string {
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
    const url = prefix + name + '-' + hash + '.' + extension;
    assets.set(url, { bytes, type });
    return url;
  }
  function image(value: string): string | undefined {
    if (!value.startsWith('/screenshots/') || value.startsWith('//')) return undefined;
    const path = decoded(value.slice(1));
    if (!/^[\w./-]+$/.test(path) || path.split('/').includes('..')) return undefined;
    const extension = path.split('.').at(-1)!;
    const type = imageType[extension];
    if (!type) return undefined;
    const existing = images.get(path);
    if (existing) return existing;
    const source = resolve(directory, 'public', path);
    if (!existsSync(source)) return undefined;
    inputs.push(source);
    const output = asset(path.slice('screenshots/'.length, -(extension.length + 1)).replaceAll('/', '-'), extension, readFileSync(source), type);
    images.set(path, output);
    return output;
  }

  const search: ManualSearchEntry[] = [];
  const pages = Array.from(sources.values()).filter(source => !source.redirect).map(source => {
    const headings: string[] = [];
    const seen = new Set<string>();
    const html = markdown.render(source.body)
      .replace(/&lt;a id=(?:&quot;|")([A-Za-z0-9_.:-]+)(?:&quot;|")&gt;&lt;\/a&gt;/g, '<a id="$1"></a>');
    function convert(node: T.ChildNode): ManualNode[] {
      if (tree.isTextNode(node)) return [node.value.replace(/\s*\{\.mw-[\w-]+\}/g, '')];
      if (!tree.isElementNode(node)) return [];
      const { tagName: tag } = node;
      const get = (name: string) => node.attrs.find(attr => attr.name === name)?.value;
      const children = node.childNodes.flatMap(convert);
      if (!tags.has(tag)) return children;
      const attrs: Record<string, string> = {};
      if (/^h[1-6]$/.test(tag)) {
        const title = textOf(node).trim();
        const base = anchorFor(title) || 'section';
        let id = base;
        for (let suffix = 1; seen.has(id); suffix++) id = base + '-' + suffix;
        attrs.id = id;
        seen.add(id);
        if (tag === 'h2' || tag === 'h3') headings.push(title);
      }
      if (tag === 'a') {
        const id = get('id');
        const href = get('href');
        if (id && /^[\w.:-]+$/.test(id)) {
          attrs.id = id;
          seen.add(id);
        }
        const target = href && manualHref(href, source.slug, sources);
        if (target) attrs.href = target;
      }
      if (tag === 'img') {
        const src = get('src');
        const local = src && image(src);
        const alt = get('alt') ?? '';
        if (!local) return alt ? [alt] : [];
        attrs.src = local;
        attrs.alt = alt;
        attrs.loading = 'lazy';
      }
      const start = tag === 'ol' && get('start');
      if (start && /^\d+$/.test(start)) attrs.start = start;
      return [{ tag, ...(Object.keys(attrs).length ? { attrs } : {}), ...(children.length ? { children } : {}) }];
    }

    const content = parseFragment(html).childNodes.flatMap(convert);
    if (source.searchable !== false) indexArticle(source, content, seen, search);
    const path = asset(source.slug.replaceAll('/', '-'), 'json', Buffer.from(JSON.stringify(content)), 'application/json');
    const section = dirname(source.slug).split(sep)[0]!.split('/')[0]!;
    return { slug: source.slug, title: source.title, section: section === '.' ? 'manual' : section, headings, path,
      ...(source.searchable === false ? { searchable: false as const } : {}) };
  });
  pages.sort((a, b) => a.title.localeCompare(b.title, 'en') || a.slug.localeCompare(b.slug, 'en'));
  const searchPath = asset('search', 'json', Buffer.from(JSON.stringify(search)), 'application/json');
  return { inputs, assets, pages, searchPath };
}

export function adminManual(): Plugin {
  let dev = false;
  let compiled: ReturnType<typeof buildAdminManual> | undefined;
  const compile = () => compiled ??= buildAdminManual(root, dev ? devPrefix : assetPrefix);
  return {
    name: 'mw-admin-manual',
    configResolved(config) { dev = config.command === 'serve'; },
    resolveId(id) { return id === namespace ? '\0' + id : undefined; },
    load(id) {
      if (id !== '\0' + namespace) return;
      const { inputs, assets, pages, searchPath } = compile();
      for (const input of inputs) this.addWatchFile(input);
      if (!dev) for (const [url, asset] of assets) this.emitFile({ type: 'asset', fileName: url.slice(1), source: asset.bytes });
      return `
        import { withBase } from '/src/api/basePath.ts';
        export const adminManualPages = ${JSON.stringify(pages)};
        const paths = new Map(adminManualPages.map(page => [page.slug, page.path]));
        export async function loadAdminManualSearch() {
          const response = await fetch(withBase(${JSON.stringify(searchPath)}), { credentials: 'same-origin' });
          if (!response.ok) throw new Error('Manual search request failed');
          const entries = await response.json();
          if (!Array.isArray(entries)) throw new Error('Invalid manual search index');
          return entries;
        }
        export async function loadAdminManualPage(slug) {
          const path = paths.get(slug);
          if (!path) throw new Error('Unknown manual page');
          const response = await fetch(withBase(path), { credentials: 'same-origin' });
          if (!response.ok) throw new Error('Manual page request failed');
          const nodes = await response.json();
          if (!Array.isArray(nodes)) throw new Error('Invalid manual page');
          return nodes;
        }
      `;
    },
    watchChange(id) { if (id.startsWith(root)) compiled = undefined; },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.method !== 'GET' || !req.url?.startsWith(devPrefix)) return next();
        const file = compile().assets.get(req.url);
        if (!file) return next();
        res.setHeader('content-type', file.type);
        res.end(file.bytes);
      });
    },
  };
}
