// The search box above the message list (moved out of Mailbox.tsx, t88): the
// input, a magnifier icon button that runs the search, a × icon button that
// clears it, and, while a search is active, the filter chips (SearchFilterBar).
//
// The input text is the one source of the query. The chips are parsed from it
// as it is typed; a chip edit writes the canonical query text back into it and
// searches; a search started elsewhere (a "Search this sender" action) arrives
// through `app.search()` and lands in the input too.

import { createEffect, createMemo, createSignal, createUniqueId, on, onCleanup, onMount, Show, type JSX } from 'solid-js';
import { useApp } from '../../state/context.ts';
import { loadCatalog, t } from '../../i18n/index.ts';
import { Icon } from '../Icon.tsx';
import * as a11y from '../mailA11y.css.ts';
import { SemanticSearchToggle } from '../../modules/assist/index.ts';
import { SearchFilterBar } from './SearchFilterBar.tsx';
import * as css from './searchBar.css.ts';
import { applyDefaultSearchScope, normalSearchRequest } from '../../search/defaultScope.ts';
import {hasFolderScope} from '../../search/searchQuery.ts';
import {preferenceAccount,preferenceAccountIsCurrent} from '../../api/accountPreferenceLifecycle.ts';
import {clearMailSearchFeedback,mailSearchFeedback,reportMailSearchFailure} from '../../state/mailSearchFeedback.ts';

export const LIVE_SEARCH_DELAY_MS = 250;
export const MAX_SEARCH_QUERY_BYTES=4096;

/** Submits an `Email/query` (engine → mw-search online, reduced cached search
 *  offline). */
export function SearchBox(props:{onSearch?:()=>void}={}): JSX.Element {
  const app = useApp();
  onMount(() => void loadCatalog('search'));
  const [query, setQuery] = createSignal(app.search());
  const [focused, setFocused] = createSignal(false);
  const [submitted, setSubmitted] = createSignal<{text:string;semantic:boolean}>({text:app.search().trim(),semantic:false});
  const queryBytes=createMemo(()=>new TextEncoder().encode(query()).length);
  const tooLong=()=>queryBytes()>MAX_SEARCH_QUERY_BYTES;
  const failure=()=>submitted().text===query().trim()&&submitted().semantic===semantic()
    ? mailSearchFeedback(app.accountId(),app.search()) : undefined;
  const errorId=createUniqueId();let operation=0,disposed=false;
  const [filtersOpen, setFiltersOpen] = createSignal(false);
  const filtersId = createUniqueId();
  // V7 semantic search (§14.3): off by default; the toggle only renders when the
  // `search-semantic` Assist capability is granted, and its state rides the query.
  const [semantic, setSemantic] = createSignal(false);
  const [explicitScope, setExplicitScope] = createSignal(app.searchActive());
  let ownSearch: string | undefined;
  let implicitScope: string | undefined;
  let pending: ReturnType<typeof setTimeout> | undefined;
  let composing = false;
  const cancelPending = (): void => { clearTimeout(pending); pending = undefined; };
  onCleanup(()=>{disposed=true;operation++;cancelPending();});
  // A search started or refined elsewhere, or cleared, shows in the input.
  createEffect(on(app.search, (value) => { if(value===ownSearch){ownSearch=undefined;return;} operation++;clearMailSearchFeedback();cancelPending();setQuery(value);setSubmitted({text:value.trim(),semantic:semantic()});setExplicitScope(value.trim()!=='');implicitScope=undefined; }, { defer: true }));
  // A delayed query belongs to the mailbox where it was typed. Never carry it
  // into a different account or folder while the user is navigating.
  const scope = createMemo(() => JSON.stringify([app.accountId(), app.linkedMailboxId?.(), app.me()?.username,
    app.selectedMailboxId(), app.switchingMailbox?.()]));
  createEffect(on(scope, () => {
    operation++;clearMailSearchFeedback();cancelPending();
    composing=false;implicitScope=undefined;ownSearch=undefined;
    setExplicitScope(false);setQuery(app.search());
    setSubmitted({text:app.search().trim(),semantic:semantic()});
  }, { defer: true }));
  let input!: HTMLInputElement;
  let filtersButton!: HTMLButtonElement;
  const closeFilters = (): void => { setFiltersOpen(false); if(!focused())filtersButton?.focus(); };

  const run = (text: string, fromFilters=false): void => {
    cancelPending();
    if(new TextEncoder().encode(text).length>MAX_SEARCH_QUERY_BYTES){operation++;setQuery(text);return;}
    const request=normalSearchRequest(text,app.selectedMailboxId(),app.mailboxes(),explicitScope(),implicitScope,fromFilters&&!hasFolderScope(query()));
    implicitScope=request.scopeMailboxId;
    props.onSearch?.();
    ownSearch = app.search()===request.query?undefined:request.query;
    const displayed=request.scopeMailboxId?request.baseQuery??text:text;
    setQuery(displayed);
    setSubmitted({text:displayed.trim(),semantic:semantic()});
    const requestId=++operation,owner=preferenceAccount(),capturedScope=scope();clearMailSearchFeedback();
    void app.searchMessages(request.query, { semantic: semantic(),...(request.scopeMailboxId?{scopeMailboxId:request.scopeMailboxId,baseQuery:request.baseQuery??text}:{}) }).catch(error=>{
      if(!disposed&&requestId===operation&&capturedScope===scope()&&owner&&preferenceAccountIsCurrent(owner))reportMailSearchFailure(owner,request.query,error);
    });
  };
  const clear = (): void => {
    operation++;clearMailSearchFeedback();cancelPending();
    setExplicitScope(false); ownSearch = undefined;implicitScope=undefined;
    setQuery('');
    setSubmitted({text:'',semantic:semantic()});
    void app.clearSearch();
  };
  const typed = (text: string): void => {
    cancelPending();
    // Folder operators newly typed by the user are explicit, never inherited chips.
    implicitScope=undefined;
    setQuery(text);
    if (tooLong()){operation++;return;}
    if (composing || app.switchingMailbox?.()) return;
    if (!text.trim()) { if (app.searchActive()) clear(); return; }
    const owner = scope();
    pending = setTimeout(() => {
      pending = undefined;
      if (composing || owner !== scope()) return;
      run(text);
    }, LIVE_SEARCH_DELAY_MS);
  };
  const showClear = (): boolean => app.searchActive() || query() !== '';
  const showSubmit = (): boolean => !focused() && !!query().trim() && !tooLong() && !app.switchingMailbox?.()
    && (submitted().text!==query().trim() || submitted().semantic!==semantic() || !!failure());

  return (
    <div class="mail-search-area">
      <form
        class={`mail-search ${css.form}`}
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (!composing) run(query());
        }}
      >
        <input
          ref={input}
          class="mail-search__input"
          type="search"
          aria-label={t('mail-search-label')}
          placeholder={t('mail-search-placeholder')}
          value={query()}
          onFocus={()=>setFocused(true)}
          onBlur={()=>setFocused(false)}
          aria-invalid={tooLong()||failure()?true:undefined}
          aria-describedby={tooLong()||failure()?errorId:undefined}
          onInput={(e) => typed(e.currentTarget.value)}
          onCompositionStart={() => { composing = true; cancelPending(); }}
          onCompositionEnd={(e) => { composing = false; typed(e.currentTarget.value); }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && filtersOpen()) {
              e.preventDefault(); e.stopPropagation(); closeFilters(); return;
            }
            // Esc clears (and restores the folder) instead of the browser's own
            // clear, which would leave the results of the old query showing.
            if (e.key === 'Escape' && showClear()) {
              e.preventDefault();
              e.stopPropagation();
              clear();
            }
          }}
        />
        <Show when={showClear()}>
          <button
            type="button"
            class={`btn btn--ghost mail-search__clear ${a11y.iconButton}`}
            aria-label={t('mail-search-clear')}
            title={t('search-clear-help')}
            aria-keyshortcuts="Escape"
            data-testid="search-clear"
            onMouseDown={(event) => {
              // Keep the field focused until the click so restoring filters cannot move this button.
              if (focused()) event.preventDefault();
            }}
            onClick={() => {
              clear();
              input.focus();
            }}
          >
            <Icon name="close" />
          </button>
        </Show>
        <Show when={showSubmit()}><button
          type="submit"
          class={`btn btn--ghost mail-search__submit ${a11y.iconButton}`}
          aria-label={t('mail-search')}
          title={t('search-submit-help')}
          aria-keyshortcuts="Enter"
          data-testid="search-submit"
        >
          <Icon name="search" />
        </button></Show>
        <Show when={!focused()}><button
          ref={filtersButton} type="button" class={`btn btn--ghost ${a11y.iconButton} ${css.filtersToggle}`}
          aria-label={t('search-guided-button')} aria-expanded={filtersOpen()} aria-controls={filtersId}
          title={t('search-guided-help')} data-testid="search-guided-toggle"
          onClick={() => setFiltersOpen(value => !value)}
        ><Icon name="filter" /></button>
        <SemanticSearchToggle config={app.assist.config()} enabled={semantic()} onChange={setSemantic} /></Show>
      </form>
      <Show when={tooLong()||failure()}><div id={errorId} class={css.searchError} role="alert"><span>{tooLong()?t('search-query-too-long',{limit:MAX_SEARCH_QUERY_BYTES}):t(failure()==='warming'?'search-index-warming':'search-request-failed')}</span><Show when={!tooLong()}><button type="button" class="btn btn--ghost" disabled={app.listLoading()} onClick={()=>run(query())}>{t('search-retry')}</button></Show></div></Show>
      <div class={css.reveal} data-open={app.searchActive() || filtersOpen()} hidden={focused()}>
        <div id={filtersId} class={css.revealInner} inert={focused()||(!app.searchActive() && !filtersOpen())}
          onKeyDown={event => { if(event.key === 'Escape' && filtersOpen()){event.preventDefault();event.stopPropagation();closeFilters();} }}>
          <Show when={app.searchActive() || filtersOpen()}>
            <SearchFilterBar
              guided={filtersOpen()}
              text={() => tooLong()?'':applyDefaultSearchScope(query(), app.selectedMailboxId(), app.mailboxes(), explicitScope(), filtersOpen())}
              onChange={text=>run(text,true)}
              onScopeChange={() => {setExplicitScope(true);implicitScope=undefined;}}
              mailboxes={app.mailboxes}
              currentMailboxId={app.selectedMailboxId}
            />
          </Show>
        </div>
      </div>
    </div>
  );
}
