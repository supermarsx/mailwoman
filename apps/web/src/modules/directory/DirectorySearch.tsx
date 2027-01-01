// GAL search / autocomplete for recipient fields (SPEC §13, plan §3 e7).
//
// Drop into every recipient field: as the user types, it debounces a paged GAL
// query against `/api/directory/*` and surfaces matches (people + distribution
// groups). Picking a group hands it up as a group entry so the composer can offer
// expand-before-send (see GroupExpand). EXPORTED for e14 to wire into the composer;
// this file does not touch the router or the compose screen.

import { batch, createEffect, createSignal, For, Show, createMemo, onCleanup, onMount, type JSX } from 'solid-js';
import { DirectoryService, type Fetcher } from './service.ts';
import type { GalEntry } from './index.ts';
import { t, loadCatalog } from '../../i18n';
import * as css from './styles.css.ts';

export interface DirectorySearchProps {
  /** Controlled query text (the recipient-field input). */
  query: string;
  /** The account/composer picked a GAL entry. */
  onPick: (entry: GalEntry) => void;
  fetcher?: Fetcher;
  /** Tests inject a service double; production constructs one over `fetcher`. */
  service?: DirectoryService;
  /** Debounce window in ms (default 180; tests pass 0 for determinism). */
  debounceMs?: number;
}

export function DirectorySearch(props: DirectorySearchProps): JSX.Element {
  onMount(() => void loadCatalog('directory'));
  const service = createMemo(() => props.service ?? new DirectoryService(props.fetcher));
  const [results, setResults] = createSignal<GalEntry[]>([]);
  const [hasMore, setHasMore] = createSignal(false);
  const [page, setPage] = createSignal(0);
  const [error, setError] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  let generation = 0;

  async function run(query: string, pageIndex: number, append: boolean): Promise<void> {
    const request = generation;
    setError('');
    setBusy(true);
    try {
      const res = await service().searchGal(query, pageIndex);
      if (request !== generation) return;
      batch(() => {
        setResults((cur) => (append ? [...cur, ...res.entries] : res.entries));
        setHasMore(res.hasMore);
        setPage(res.page);
      });
    } catch (e) {
      if (request !== generation) return;
      setError(e instanceof Error ? e.message : t('directory-search-error'));
      if (!append) setResults([]);
    } finally {
      if (request === generation) setBusy(false);
    }
  }

  // Hide old picks immediately, including while the new query is debouncing.
  // A late first page, page append or error belongs only to its own search.
  createEffect(() => {
    const q = props.query.trim();
    const delay = props.debounceMs ?? 180;
    service();
    setResults([]);
    setHasMore(false);
    setBusy(false);
    setError('');
    let timer: ReturnType<typeof setTimeout> | undefined;
    onCleanup(() => {
      generation++;
      clearTimeout(timer);
    });
    if (!q) return;
    if (delay <= 0) void run(q, 0, false);
    else timer = setTimeout(() => void run(q, 0, false), delay);
  });

  return (
    <div class={css.wrap} data-module="directory">
      <Show when={error() !== ''}>
        <p class={css.error} role="alert">
          {error()}
        </p>
      </Show>
      <Show when={results().length > 0}>
        <ul class={css.listbox} role="listbox" aria-label={t('directory-matches-label')}>
          <For each={results()}>
            {(entry) => (
              <li
                class={css.option}
                role="option"
                aria-selected="false"
                data-gal-dn={entry.dn}
                title={entry.mail}
                onClick={() => props.onPick(entry)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') props.onPick(entry);
                }}
                tabindex={0}
              >
                <span class={css.optContact}>
                  <Show when={entry.displayName.trim() && entry.displayName.trim() !== entry.mail}><bdi class={css.optName}>{entry.displayName}</bdi></Show>
                  <bdi class={css.optMail}>{entry.mail}</bdi>
                </span>
                <Show when={entry.isGroup}>
                  <span class={css.badge} data-testid="group-badge">
                    {t('directory-group-badge')}
                  </span>
                </Show>
              </li>
            )}
          </For>
        </ul>
        <Show when={hasMore()}>
          <button
            type="button"
            class={css.button}
            disabled={busy()}
            onClick={() => void run(props.query, page() + 1, true)}
          >
            {t('directory-load-more')}
          </button>
        </Show>
      </Show>
    </div>
  );
}

export default DirectorySearch;
