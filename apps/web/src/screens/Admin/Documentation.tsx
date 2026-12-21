import { createEffect, createMemo, createResource, createSignal, For, onCleanup, Show, type JSX } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import { adminManualPages, loadAdminManualPage, loadAdminManualSearch, type ManualNode } from 'virtual:mailwoman-admin-manual';
import { withBase } from '../../api/basePath.ts';
import { t } from '../../i18n';
import { useShell } from './shell/context.ts';
import { publishedManualHref } from './shell/docsLink.ts';
import { hrefFor, parseAdminPath, sectionPath } from './shell/router.ts';
import { contents, findItems, manualIndex, searchText, snippet } from './manualSearch.ts';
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
  const [requested,setRequested] = createSignal(false);
  const [limit,setLimit] = createSignal(15);
  const [index, {refetch:retrySearch}] = createResource(requested, async () =>
    manualIndex(await loadAdminManualSearch(),pages));
  const terms = createMemo(() => [...new Set(searchText(query().trim()).split(/\s+/).filter(Boolean))]);
  const outline = createMemo(() => contents(loaded() ?? []));
  const matches = createMemo(() => terms().length && index.state==='ready' ? findItems(index()!,terms()) : []);
  const topics = createMemo(() => {
    const phrase=terms().join(' ');
    return searchable.filter(({text})=>terms().every(term=>text.includes(term)))
      .sort((a,b)=>Number(b.text.startsWith(phrase))-Number(a.text.startsWith(phrase)));
  });
  const groups = createMemo(() => {
    const bySection = new Map<string, typeof adminManualPages[number][]>();
    for (const {page} of searchable) {
      const group = bySection.get(page.section);
      if (group) group.push(page);
      else bySection.set(page.section, [page]);
    }
    return [...bySection].sort(([a], [b]) => Number(b === 'admin') - Number(a === 'admin') || a.localeCompare(b));
  });
  let navigation: HTMLElement | undefined;
  function search(value:string) {
    setQuery(value);
    if (value.trim()) setRequested(true);
    setLimit(15);
    if (navigation) navigation.scrollTop=0;
  }
  let article: HTMLElement | undefined;
  let visiblePage: string | undefined;
  createEffect(() => {
    const page = selected()?.slug;
    const anchor = router.route().query?.anchor;
    if (!loaded() || !page) return;
    const pageChanged = visiblePage !== undefined && visiblePage !== page;
    visiblePage = page;
    if (!anchor && !pageChanged) return;
    let match: HTMLElement | undefined;
    const frame = requestAnimationFrame(() => {
      match = anchor ? Array.from(article?.querySelectorAll<HTMLElement>('[data-manual-anchor]') ?? [])
        .find(node => node.dataset.manualAnchor === anchor) : undefined;
      match?.setAttribute('data-current-item','');
      (match ?? article)?.scrollIntoView?.({ block: 'start' });
    });
    onCleanup(() => {
      cancelAnimationFrame(frame);
      match?.removeAttribute('data-current-item');
    });
  });

  return <section aria-labelledby="admin-documentation-title" class={css.root}>
    <header class={css.header}>
      <h1 id="admin-documentation-title">{t('admin-shell-nav-documentation')}</h1>
      <a href={publishedManualHref(selected()?.slug)} target="_blank" rel="noopener noreferrer">{t('admin-docs-open-published')}</a>
    </header>
    <div class={css.layout}>
      <div class={css.sidebar}>
        <label for="admin-docs-search">{t('admin-docs-search')}</label>
        <input id="admin-docs-search" type="search" value={query()} placeholder={t('admin-docs-placeholder')} onInput={event => search(event.currentTarget.value)}
          onKeyDown={event=>{
            if(event.key==='Escape'){ event.preventDefault(); search(''); }
            if(event.key==='Enter'&&terms().length&&!event.isComposing) navigation?.querySelector<HTMLAnchorElement>('a')?.click();
          }} class={css.search} />
        <nav ref={navigation} aria-label={t('admin-shell-nav-documentation')} class={css.navigation}>
          <Show when={terms().length}>
            <Show when={topics().length}>
              <section>
                <h2 class={css.groupHeading}>{t('admin-docs-topics')} · {topics().length}</h2>
                <ul class={css.links}><For each={topics().slice(0,limit()===15?5:limit())}>{({page})=>
                  <li><a href={hrefFor(pagePath(page.slug))} aria-current={page.slug===slug()?'page':undefined}
                    onClick={event=>openPage(event,pagePath(page.slug),router.navigate)}>{page.title}</a></li>
                }</For></ul>
              </section>
            </Show>
            <Show when={index.loading}><p role="status">{t('admin-docs-searching')}</p></Show>
            <Show when={index.error}>
              <p role="alert">{t('admin-docs-search-error')} <button type="button" class="btn" onClick={()=>void retrySearch()}>{t('common-retry')}</button></p>
            </Show>
            <Show when={matches().length}>
              <section>
                <h2 class={css.groupHeading} aria-live="polite">{t('admin-docs-matches')} · {matches().length}</h2>
                <ul class={css.results}><For each={matches().slice(0,limit())}>{hit=>{
                  const {entry,title,offset}=hit;
                  const path=pagePath(entry.slug,entry.anchor);
                  return <li><a href={hrefFor(path)} onClick={event=>openPage(event,path,router.navigate)}
                    aria-current={entry.slug===slug()&&entry.anchor===router.route().query?.anchor?'location':undefined}>
                    <small>{title}</small>
                    <Show when={entry.heading!==title&&entry.heading!==entry.text}><strong>{entry.heading}</strong></Show>
                    <span><For each={snippet(entry.text,offset,terms())}>{part=>part.match?<mark>{part.text}</mark>:part.text}</For></span>
                  </a></li>;
                }}</For></ul>
              </section>
            </Show>
            <Show when={topics().length>(limit()===15?5:limit())||matches().length>limit()}>
              <button type="button" class="btn" onClick={()=>setLimit(n=>n+25)}>{t('admin-docs-more')}</button>
            </Show>
            <Show when={!index.loading&&!index.error&&!topics().length&&!matches().length}><p role="status">{t('admin-docs-empty')}</p></Show>
          </Show>
          <Show when={!terms().length}>
            <Show when={outline().length}>
              <details class={css.outline}>
                <summary>{t('admin-docs-contents')}</summary>
                <ul class={css.links}><For each={outline()}>{item=><li data-nested={item.nested}>
                  <a href={hrefFor(pagePath(slug(),item.anchor))} onClick={event=>openPage(event,pagePath(slug(),item.anchor),router.navigate)}
                    aria-current={router.route().query?.anchor===item.anchor?'location':undefined}>{item.title}</a>
                </li>}</For></ul>
              </details>
            </Show>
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
