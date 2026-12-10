import { For, Show, createMemo, createUniqueId, type JSX } from 'solid-js';
import type { DomainUpstream, ManagedDomain } from '../../../api/admin/domains.ts';
import { Icon } from '../../../components/Icon.tsx';
import { createNarrowViewport } from '../../../components/narrowViewport.ts';
import { SearchInput } from '../../../components/SearchInput.tsx';
import { t } from '../../../i18n';
import * as css from '../admin.css.ts';
import { DataTable } from '../shell/DataTable.tsx';
import { hrefFor, sectionPath } from '../shell/router.ts';
import * as s from './domainList.css.ts';

interface DomainListProps {
  rows: readonly ManagedDomain[];
  filter: string;
  onFilter: (filter: string) => void;
  busy: boolean;
  canWrite: boolean;
  canClone: boolean;
  canDelete: boolean;
  add: (guided: boolean) => void;
  open: (name: string) => void;
  edit: (name: string) => void;
  clone: (name: string) => void;
  mutate: (row: ManagedDomain, action: 'toggle' | 'delete') => void;
  connectionDetails: (row: ManagedDomain) => string;
}

function connectionSummary(upstream: DomainUpstream): { protocols: string[]; active: number; total: number } {
  if (upstream.version === 2) {
    const backends = upstream.backends ?? [];
    return {
      protocols: [...new Set(backends.map(backend => backend.protocol.toUpperCase()))],
      active: backends.filter(backend => backend.enabled !== false).length,
      total: backends.length,
    };
  }
  const keys = ['imap', 'pop3', 'smtp', 'sieve', 'jmap', 'jmapSubmission', 'ews', 'dav'] as const;
  const configured = keys.filter(protocol => upstream[protocol] != null);
  return {
    protocols: [...new Set(configured.map(protocol => protocol === 'jmapSubmission' ? 'JMAP' : protocol.toUpperCase()))],
    active: configured.length,
    total: configured.length,
  };
}

function followLink(event: MouseEvent, navigate: () => void): void {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigate();
}

export function DomainList(props: DomainListProps): JSX.Element {
  const narrow = createNarrowViewport();
  const searchId = createUniqueId();
  const filter = () => props.filter.trim().toLowerCase();
  const shown = createMemo(() => {
    const value = filter();
    return value
      ? props.rows.filter(row => [row.name, ...(row.aliases ?? [])].some(name => name.toLowerCase().includes(value)))
      : props.rows;
  });
  const empty = () => filter() ? t('domain-list-no-match') : t('admin-domains-empty');
  const canAct = () => props.canWrite || props.canClone || props.canDelete;

  const name = (row: ManagedDomain) => (
    <a class={s.domainLink} href={hrefFor(sectionPath('domains', [row.name]))}
      onClick={event => followLink(event, () => { if (!props.busy) props.open(row.name); })}>
      <Icon name="domains" />
      <bdi>{row.name}</bdi>
    </a>
  );
  const aliases = (row: ManagedDomain) => (
    <Show when={row.aliases?.length} fallback={<span class={s.secondary}>{t('domain-editor-none')}</span>}>
      <ul class={s.aliases} role="list"><For each={row.aliases}>{alias => <li><bdi>{alias}</bdi></li>}</For></ul>
    </Show>
  );
  const status = (row: ManagedDomain) => (
    <div class={s.status}>
      <span class={s.statusBadge} data-enabled={row.enabled}>
        {t(row.enabled ? 'domain-editor-enabled' : 'domain-editor-disabled')}
      </span>
      <Show when={row.preferred}>
        <span class={s.preference}>{t('domain-editor-preferred')}</span>
      </Show>
    </div>
  );
  const connections = (row: ManagedDomain) => {
    const summary = connectionSummary(row.upstream);
    return (
      <Show when={summary.total} fallback={<span class={s.secondary}>{t('domain-editor-default')}</span>}>
        <details class={s.connection}>
          <summary>
            <span class={s.protocols}><For each={summary.protocols}>{protocol => <span>{protocol}</span>}</For></span>
            <span class={s.secondary}>{t('domain-list-connections-enabled', { active: summary.active, total: summary.total })}</span>
          </summary>
          <p class={s.connectionDetail}>{props.connectionDetails(row)}</p>
        </details>
      </Show>
    );
  };
  const actions = (row: ManagedDomain) => {
    const toggleLabel = () => t(row.enabled ? 'domain-editor-disable' : 'domain-editor-enable');
    return (
      <div class={s.actions} role="group" aria-label={t('domain-list-actions-for', { name: row.name })}>
        <Show when={props.canWrite}>
          <a class={`btn btn--ghost ${s.rowAction}`} title={t('domain-list-edit')} aria-label={t('domain-list-edit')}
            href={hrefFor(sectionPath('domains', [row.name, 'connections']))}
            onClick={event => followLink(event, () => props.edit(row.name))}>
            <Icon name="edit" /><span>{t('domain-list-edit')}</span>
          </a>
        </Show>
        <Show when={props.canClone}>
          <a class={`btn btn--ghost ${s.rowAction}`} title={t('domain-list-clone')} aria-label={t('domain-list-clone')}
            href={hrefFor(sectionPath('domains', [row.name, 'clone']))}
            onClick={event => followLink(event, () => props.clone(row.name))}>
            <Icon name="clone" /><span>{t('domain-list-clone')}</span>
          </a>
        </Show>
        <Show when={props.canWrite}>
          <button type="button" class={`btn btn--ghost ${s.rowAction}`} title={toggleLabel()} aria-label={toggleLabel()}
            disabled={props.busy} onClick={() => props.mutate(row, 'toggle')}>
            <Icon name={row.enabled ? 'disable' : 'enable'} /><span>{toggleLabel()}</span>
          </button>
        </Show>
        <Show when={props.canDelete}>
          <button type="button" class={`btn btn--ghost ${s.rowAction}`} title={t('admin-delete')} aria-label={t('admin-delete')}
            disabled={props.busy} onClick={() => props.mutate(row, 'delete')}>
            <Icon name="delete" /><span>{t('admin-delete')}</span>
          </button>
        </Show>
      </div>
    );
  };

  return (
    <div class={s.list}>
      <div class={s.toolbar}>
        <form role="search" class={s.search} onSubmit={event => event.preventDefault()}>
          <label for={searchId}>{t('domain-list-search')}</label>
          <SearchInput id={searchId} value={props.filter} onInput={event => props.onFilter(event.currentTarget.value)} />
        </form>
        <Show when={props.canWrite}>
          <div class={s.createActions}>
            <button type="button" class="btn" onClick={() => props.add(false)}>
              <Icon name="plus" /> {t('domain-list-quick-add')}
            </button>
            <button type="button" class="btn btn--primary" onClick={() => props.add(true)}>
              <Icon name="settings" /> {t('domain-list-guided-add')}
            </button>
          </div>
        </Show>
      </div>
      <Show when={narrow()} fallback={
        <div class={s.table}>
          <DataTable caption={t('admin-domains-title')} rows={shown()} rowKey={row => row.name}
            state="ready" emptyText={empty()}
            columns={[
              { id: 'domain', header: t('admin-domains-name'), cell: name },
              { id: 'status', header: t('domain-list-status'), cell: status },
              { id: 'connections', header: t('domain-list-connections'), cell: connections },
              { id: 'aliases', header: t('domain-editor-aliases'), cell: aliases },
            ]}
            {...(canAct() ? { rowActionsHeader: t('domain-list-actions'), rowActions: actions } : {})}
          />
        </div>
      }>
        <Show when={shown().length} fallback={<p class={css.note} role="status">{empty()}</p>}>
          <ul class={s.cards} role="list" aria-label={t('admin-domains-title')}>
            <For each={shown()}>{row => (
              <li class={s.card}>
                <header class={s.cardHeader}>{name(row)}{status(row)}</header>
                <dl class={s.cardFields}>
                  <div><dt>{t('domain-list-connections')}</dt><dd>{connections(row)}</dd></div>
                  <div><dt>{t('domain-editor-aliases')}</dt><dd>{aliases(row)}</dd></div>
                </dl>
                <Show when={canAct()}>{actions(row)}</Show>
              </li>
            )}</For>
          </ul>
        </Show>
      </Show>
    </div>
  );
}
