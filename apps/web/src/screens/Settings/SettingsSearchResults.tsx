import { createEffect, createMemo, createUniqueId, For, on, Show, type JSX } from 'solid-js';
import { Icon } from '../../components/Icon.tsx';
import { t } from '../../i18n';
import { createSettingsSearch, type SettingsSearchHit } from './layout/registry.ts';
import * as workspace from './workspace.css.ts';

interface Props {
  id: string;
  query: string;
  supported: (section: string) => boolean;
  onSelect: (hit: SettingsSearchHit) => void;
  onClose: () => void;
  ref?: (node: HTMLElement) => void;
}

export function SettingsSearchResults(props: Props): JSX.Element {
  const headingId = createUniqueId();
  const search = createSettingsSearch();
  const hits = createMemo(() => search(props.query, props.supported));
  let pane: HTMLElement | undefined;

  // A changed query should start at its highest-ranked result.
  createEffect(on(() => props.query, () => {
    if (pane) pane.scrollTop = 0;
  }));

  function moveFocus(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      props.onClose();
      return;
    }
    const buttons = Array.from(pane?.querySelectorAll<HTMLButtonElement>('[data-settings-search-result]') ?? []);
    const current = buttons.indexOf(event.target as HTMLButtonElement);
    if (current < 0) return;
    const next = event.key === 'Home' ? 0
      : event.key === 'End' ? buttons.length - 1
      : event.key === 'ArrowDown' ? Math.min(current + 1, buttons.length - 1)
      : event.key === 'ArrowUp' ? Math.max(current - 1, 0)
      : -1;
    if (next < 0) return;
    event.preventDefault();
    buttons[next]?.focus();
  }

  return (
    <section id={props.id} ref={node => { pane = node; props.ref?.(node); }} class={workspace.content} aria-labelledby={headingId} onKeyDown={moveFocus}>
      <div class={workspace.searchResults}>
        <header class={workspace.searchResultsHeader}>
          <div>
            <h2 class={workspace.searchResultsTitle} id={headingId}>{t('settings-search-results')}</h2>
            <p class={workspace.searchResultsStatus} role="status">
              {hits().length ? t('settings-search-result-count', { count: hits().length })
                : t(search.loading() ? 'common-loading' : 'settings-search-no-results')}
            </p>
          </div>
          <button type="button" class="btn btn--ghost" onClick={props.onClose}>
            <Icon name="back" />{t('settings-search-back')}
          </button>
        </header>
        <Show when={hits().length}>
          <ul class={workspace.searchResultList}>
            <For each={hits()}>{hit => {
              const labelId = createUniqueId();
              const location = [...new Set([hit.categoryTitle, hit.kind !== 'section' ? hit.sectionTitle : '', hit.kind === 'row' ? hit.cardTitle : ''].filter(Boolean))];
              return (
                <li>
                  <button type="button" class={workspace.searchResult} data-settings-search-result="" data-settings-hit={hit.row} aria-labelledby={labelId}
                    aria-describedby={`${labelId}-location${hit.description ? ` ${labelId}-description` : ''}`} onClick={() => props.onSelect(hit)}>
                    <span class={workspace.searchResultIcon}><Icon name={hit.icon} /></span>
                    <span class={workspace.searchResultText}>
                      <strong id={labelId}>{hit.label}</strong>
                      <span class={workspace.searchResultLocation} id={`${labelId}-location`}>
                        <For each={location}>{(part, index) => <span class={workspace.searchLocationPart}>
                          <Show when={index() > 0}><Icon name="chevron" /></Show>{part}
                        </span>}</For>
                      </span>
                      <Show when={hit.description}><span class={workspace.searchResultDescription} id={`${labelId}-description`}>{hit.description}</span></Show>
                    </span>
                    <Icon name="chevron" />
                  </button>
                </li>
              );
            }}</For>
          </ul>
        </Show>
      </div>
    </section>
  );
}
