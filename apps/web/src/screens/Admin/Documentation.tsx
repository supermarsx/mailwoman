import { createEffect, createMemo, createResource, createSignal, For, onCleanup, Show, type JSX } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import { adminManualPages, loadAdminManualPage, type ManualNode } from 'virtual:mailwoman-admin-manual';
import { withBase } from '../../api/basePath.ts';
import { t } from '../../i18n';
import { useShell } from './shell/context.ts';
import { publishedManualHref } from './shell/docsLink.ts';
import { hrefFor, parseAdminPath, sectionPath } from './shell/router.ts';
import * as css from './documentation.css.ts';

const DEFAULT_PAGE = 'admin/index';
const pages = new Map(adminManualPages.map(page => [page.slug, page]));
const searchable = adminManualPages.filter(page => page.searchable !== false).map(page => ({
  page, text: searchText([page.title, page.slug, page.section, ...page.headings].join(' ')),
}));
const tags = [
  'blockquote', 'br', 'code', 'del', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr',
  'li', 'ol', 'p', 'pre', 's', 'strong', 'table', 'tbody', 'td', 'th', 'thead', 'tr', 'ul',
] as const;
type TextTag = typeof tags[number];
const textTags: ReadonlySet<string> = new Set(tags);

function searchText(value: string): string {
  return value.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');
}

function pagePath(slug: string, anchor?: string): string {
  return sectionPath('documentation', slug.split('/'), anchor ? { anchor } : undefined);
}

function linkFor(href: string | undefined, slug: string): { path: string } | { external: string } | undefined {
  if (!href) return;
  if (href.startsWith('#/documentation/')) {
    const route = parseAdminPath(href);
    const target = route.rest.join('/');
    if (pages.has(target)) return { path: pagePath(target, route.query?.anchor) };
    return;
  }
  if (href.startsWith('#')) return { path: pagePath(slug, href.slice(1)) };
  try {
    const url = new URL(href);
    if (['https:', 'http:', 'mailto:'].includes(url.protocol) && !url.username && !url.password) return { external: url.href };
  } catch { /* Relative manual links are resolved at build time. */ }
  return undefined;
}

function openPage(event: MouseEvent, path: string, navigate: (path: string) => Promise<boolean>): void {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  void navigate(path);
}

function ManualElement(props: { node: ManualNode; slug: string; navigate: (path: string) => Promise<boolean> }): JSX.Element {
  const node = props.node;
  if (typeof node === 'string') return node;
  const attrs = node.attrs;
  const children = () => <For each={node.children}>{child => <ManualElement node={child} slug={props.slug} navigate={props.navigate} />}</For>;
  if (node.tag === 'a') {
    const link = linkFor(attrs?.href, props.slug);
    if (!link) return <span data-manual-anchor={attrs?.id}>{children()}</span>;
    if ('external' in link) return <a href={link.external} target="_blank" rel="noopener noreferrer" data-manual-anchor={attrs?.id}>{children()}</a>;
    return <a href={hrefFor(link.path)} data-manual-anchor={attrs?.id} onClick={event => openPage(event, link.path, props.navigate)}>{children()}</a>;
  }
  if (node.tag === 'img') {
    const src = attrs?.src;
    // Only the manual's bundled, same-origin assets can trigger a request.
    if (!src || !/^\/(?:assets\/admin-manual|__mw-manual)\/[a-z\d][a-z\d._/-]*$/i.test(src) || src.split('/').some(part => part === '..')) return attrs?.alt;
    return <img src={withBase(src)} alt={attrs?.alt ?? ''} loading="lazy" decoding="async" />;
  }
  if (!textTags.has(node.tag)) return undefined;
  const tag = (/^h[1-5]$/.test(node.tag) ? `h${Number(node.tag[1]) + 1}` : node.tag) as TextTag;
  const start = node.tag === 'ol' && attrs?.start && /^\d+$/.test(attrs.start) ? Number(attrs.start) : undefined;
  return <Dynamic component={tag} data-manual-anchor={attrs?.id} start={start}>{children()}</Dynamic>;
}

export function Documentation(): JSX.Element {
  const { router } = useShell();
  const [query, setQuery] = createSignal('');
  const slug = () => router.route().rest.join('/') || DEFAULT_PAGE;
  const selected = () => pages.get(slug());
  const [body, { refetch }] = createResource(() => selected()?.slug, loadAdminManualPage);
  const loaded = () => body.state === 'ready' ? body() : undefined;
  const groups = createMemo(() => {
    const terms = searchText(query().trim()).split(/\s+/).filter(Boolean);
    const bySection = new Map<string, typeof adminManualPages[number][]>();
    for (const { page, text } of searchable) {
      if (!terms.every(term => text.includes(term))) continue;
      const group = bySection.get(page.section);
      if (group) group.push(page);
      else bySection.set(page.section, [page]);
    }
    return [...bySection].sort(([a], [b]) => Number(b === 'admin') - Number(a === 'admin') || a.localeCompare(b));
  });
  let article: HTMLElement | undefined;
  let visiblePage: string | undefined;
  createEffect(() => {
    const page = selected()?.slug;
    const anchor = router.route().query?.anchor;
    if (!loaded() || !page) return;
    const pageChanged = visiblePage !== undefined && visiblePage !== page;
    visiblePage = page;
    if (!anchor && !pageChanged) return;
    const frame = requestAnimationFrame(() => {
      const match = Array.from(article?.querySelectorAll<HTMLElement>('[data-manual-anchor]') ?? [])
        .find(node => node.dataset.manualAnchor === anchor);
      (match ?? article)?.scrollIntoView?.({ block: 'start' });
    });
    onCleanup(() => cancelAnimationFrame(frame));
  });

  return <section aria-labelledby="admin-documentation-title" class={css.root}>
    <header class={css.header}>
      <h1 id="admin-documentation-title">{t('admin-shell-nav-documentation')}</h1>
      <a href={publishedManualHref(selected()?.slug)} target="_blank" rel="noopener noreferrer">{t('admin-docs-open-published')}</a>
    </header>
    <div class={css.layout}>
      <div class={css.sidebar}>
        <label for="admin-docs-search">{t('admin-docs-search')}</label>
        <input id="admin-docs-search" type="search" value={query()} onInput={event => setQuery(event.currentTarget.value)} class={css.search} />
        <nav aria-label={t('admin-shell-nav-documentation')} class={css.navigation}>
          <Show when={groups().length > 0} fallback={<p role="status">{t('admin-docs-empty')}</p>}>
            <For each={groups()}>{([section, items]) => <section aria-label={section}>
              <h2 class={css.groupHeading}>{section}</h2>
              <ul class={css.links}><For each={items}>{page => <li><a href={hrefFor(pagePath(page.slug))}
                aria-current={page.slug === slug() ? 'page' : undefined}
                onClick={event => openPage(event, pagePath(page.slug), router.navigate)}>{page.title}</a></li>}</For></ul>
            </section>}</For>
          </Show>
        </nav>
      </div>
      <article ref={article} aria-label={selected()?.title} aria-busy={body.loading} class={css.article}>
        <Show when={selected()} fallback={<p role="status">{t('admin-docs-not-found')}</p>}>
          <Show when={loaded()} fallback={<Show when={!body.loading && body.error} fallback={<p role="status">{t('common-loading')}</p>}>
            <p role="alert">{t('common-error-page')}</p>
            <button type="button" class="btn" onClick={() => void refetch()}>{t('common-retry')}</button>
          </Show>}>
            {nodes => <For each={nodes()}>{node => <ManualElement node={node} slug={slug()} navigate={router.navigate} />}</For>}
          </Show>
        </Show>
      </article>
    </div>
  </section>;
}
