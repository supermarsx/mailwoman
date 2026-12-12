import { createEffect, createMemo, createSignal, For, onCleanup, Show, type JSX } from 'solid-js';
import { Icon } from '../../components/Icon.tsx';
import { SearchInput } from '../../components/SearchInput.tsx';
import { isolate, t } from '../../i18n';
import { formatDate, formatDateTime, formatNumber, formatTime } from '../../i18n/format.ts';
import * as table from '../../screens/Settings/managementTable.css.ts';
import { summarizeScope } from './ScopeBuilder.tsx';
import { toolMessageId } from './ToolPermissions.tsx';
import { MCP_TOOLS, type ApiKeyRecord } from './types.ts';
import * as css from './styles.css.ts';
import * as access from './accessTable.css.ts';

type KeyType = 'api' | 'mcp';
type KeyStatus = 'active' | 'expired' | 'revoked';
const keyTypes = ['all', 'api', 'mcp'] as const;
const statusClass = { active: access.statusActive, expired: access.statusExpired, revoked: access.statusRevoked };
const columns = ['identity', 'status', 'permissions', 'last-used', 'expires'] as const;

function keyStatus(key: ApiKeyRecord, now: number): KeyStatus {
  if (key.revokedAt) return 'revoked';
  return key.scope.expiresAt && Date.parse(key.scope.expiresAt) <= now ? 'expired' : 'active';
}

function toolName(id: string): string {
  return MCP_TOOLS.some(tool => tool.id === id) ? t(toolMessageId(id,'label')) : isolate(id);
}

export function accessKeyName(key: ApiKeyRecord): string {
  return key.label.trim() || `mwk_${key.prefix}`;
}

function KeyDate(props: { date: string }): JSX.Element {
  return <Show when={formatDate(props.date)} fallback={<span class={css.meta}>{t('apikeys-date-unknown')}</span>}>
    {date => <time datetime={props.date} class={access.date}>
      <span>{date()}</span>
      <span class={css.meta}>{formatTime(props.date)}</span>
    </time>}
  </Show>;
}

export function AccessKeyTable(props: { keys: ApiKeyRecord[]; onRevoke: (key: ApiKeyRecord) => void }): JSX.Element {
  const [type, setType] = createSignal<(typeof keyTypes)[number]>('all');
  const [status, setStatus] = createSignal<'all' | 'active' | 'inactive'>('all');
  const [query, setQuery] = createSignal('');
  const [now, setNow] = createSignal(Date.now());
  createEffect(() => {
    let nextExpiry = Infinity;
    for (const key of props.keys) {
      const expiry = Date.parse(key.scope.expiresAt ?? '');
      if (!key.revokedAt && expiry > now()) nextExpiry = Math.min(nextExpiry, expiry);
    }
    if (!Number.isFinite(nextExpiry)) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(0, Math.min(nextExpiry - Date.now(), 2_147_483_647)));
    onCleanup(() => window.clearTimeout(timer));
  });
  const rows = createMemo(() => props.keys.map(key => {
    const kind: KeyType = key.scope.mcpTools.length ? 'mcp' : 'api';
    const status = keyStatus(key, now());
    const toolIds = [...key.scope.mcpTools, ...(key.scope.apiTools ?? [])];
    const tools = toolIds.map(toolName);
    const permissions = summarizeScope({
      ...key.scope, expiresAt: null, mcpTools: [], unattendedSend: false,
    });
    const headline = kind === 'mcp' ? t('apikeys-tool-count', { count: tools.length }) : permissions[0];
    return { key, kind, status, tools, toolIds, headline, permissions };
  }).sort((a, b) => Number(b.status === 'active') - Number(a.status === 'active')
    || Date.parse(b.key.createdAt) - Date.parse(a.key.createdAt)));
  const counts = createMemo(() => {
    const counts = { all: rows().length, api: 0, mcp: 0, active: 0 };
    for (const row of rows()) {
      counts[row.kind]++;
      if (row.status === 'active') counts.active++;
    }
    return counts;
  });
  const shown = createMemo(() => {
    const needle = query().trim().toLocaleLowerCase();
    return rows().filter(row => (type() === 'all' || row.kind === type())
      && (status() === 'all' || (row.status === 'active') === (status() === 'active'))
      && [row.key.label, `mwk_${row.key.prefix}`, ...row.tools, ...row.toolIds, ...row.permissions]
        .join(' ').toLocaleLowerCase().includes(needle));
  });
  function clearFilters(): void {
    setType('all');
    setStatus('all');
    setQuery('');
  }

  return <>
    <div class={access.filters}>
      <div class={access.types} role="group" aria-label={t('apikeys-filter-type')}>
        <For each={keyTypes}>{kind =>
          <button type="button" class={access.typeButton} aria-pressed={type() === kind} onClick={() => setType(kind)}>
            {t(`apikeys-filter-${kind}`)}
            <span class={access.count}>{formatNumber(counts()[kind])}</span>
          </button>
        }</For>
      </div>
      <div class={access.searchFilters}>
        <SearchInput class={`${css.input} ${access.searchInput}`} aria-label={t('apikeys-search')}
          placeholder={t('apikeys-search')} value={query()} onInput={event => setQuery(event.currentTarget.value)} />
        <select class={access.statusFilter} aria-label={t('apikeys-filter-status')} value={status()}
          onChange={event => setStatus(event.currentTarget.value as ReturnType<typeof status>)}>
          <option value="all">{t('apikeys-filter-all-statuses')}</option>
          <option value="active">{t('apikeys-status-active')}</option>
          <option value="inactive">{t('apikeys-status-inactive')}</option>
        </select>
      </div>
    </div>
    <Show when={shown().length > 0} fallback={
      <div class={access.empty}>
        <Icon name="key" />
        <strong role="status">{t(props.keys.length ? 'apikeys-no-matches' : 'apikeys-none')}</strong>
        <Show when={props.keys.length > 0} fallback={<p class={css.prose}>{t('apikeys-empty-help')}</p>}>
          <button type="button" class={css.ghost} onClick={clearFilters}>{t('apikeys-clear-filters')}</button>
        </Show>
      </div>
    }>
      <div class={access.frame}>
        <table class={access.table} role="table" aria-label={t('apikeys-access-heading')}>
          <thead class={access.head} role="rowgroup">
            <tr role="row">
              <For each={columns}>{column =>
                <th scope="col" role="columnheader" class={table.heading} data-key-column={column}>
                  {t(`apikeys-column-${column}`)}
                </th>
              }</For>
              <th scope="col" role="columnheader" class={table.heading} data-key-column="actions">{t('common-actions')}</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            <For each={shown()}>{row =>
              <tr class={`${table.row} ${access.row}`} role="row">
                <th scope="row" role="rowheader" class={access.cell} data-key-column="identity">
                  <div class={access.identity}>
                    <span class={access.keyIcon}><Icon name={row.kind === 'mcp' ? 'integrations' : 'key'} /></span>
                    <div class={access.identityText}>
                      <strong><bdi>{accessKeyName(row.key)}</bdi></strong>
                      <span class={css.meta}>
                        {t(`apikeys-type-${row.kind}`)}
                        <Show when={row.key.label.trim()}> · <code dir="ltr">mwk_{row.key.prefix}</code></Show>
                      </span>
                    </div>
                  </div>
                </th>
                <td role="cell" class={access.cell} data-key-column="status">
                  <span class={`${access.badge} ${statusClass[row.status]}`}>{t(`apikeys-status-${row.status}`)}</span>
                </td>
                <td role="cell" class={access.cell} data-key-column="permissions">
                  <span class={access.mobileLabel} aria-hidden="true">{t('apikeys-column-permissions')}</span>
                  <details>
                    <summary class={access.permissionSummary}>{row.headline}</summary>
                    <ul class={access.permissionList}>
                      <For each={row.tools}>{tool => <li>{tool}</li>}</For>
                      <For each={row.kind === 'mcp' ? row.permissions : row.permissions.slice(1)}>{permission => <li>{permission}</li>}</For>
                      <Show when={row.key.scope.unattendedSend}>
                        <li>{t(row.key.unattendedSendApproved ? 'apikeys-unattended-approved' : 'apikeys-unattended-pending')}</li>
                      </Show>
                      <li>{t('apikeys-created', { date: isolate(formatDateTime(row.key.createdAt)) })}</li>
                      <Show when={row.key.revokedAt}>{date =>
                        <li>{t('apikeys-revoked-at', { date: isolate(formatDateTime(date())) })}</li>
                      }</Show>
                    </ul>
                  </details>
                </td>
                <td role="cell" class={access.cell} data-key-column="last-used">
                  <span class={access.mobileLabel} aria-hidden="true">{t('apikeys-column-last-used')}</span>
                  <Show when={row.key.lastUsedAt} fallback={<span class={css.meta}>{t('apikeys-never-used')}</span>}>
                    {date => <KeyDate date={date()} />}
                  </Show>
                </td>
                <td role="cell" class={access.cell} data-key-column="expires">
                  <span class={access.mobileLabel} aria-hidden="true">{t('apikeys-column-expires')}</span>
                  <Show when={row.key.scope.expiresAt} fallback={<span class={css.meta}>{t('apikeys-no-expiry')}</span>}>
                    {date => <KeyDate date={date()} />}
                  </Show>
                </td>
                <td role="cell" class={access.cell} data-key-column="actions">
                  <Show when={!row.key.revokedAt}>
                    <button type="button" class={access.revoke} aria-label={t('apikeys-revoke-key', { name: isolate(accessKeyName(row.key)) })}
                      onClick={() => props.onRevoke(row.key)}>{t('apikeys-revoke')}</button>
                  </Show>
                </td>
              </tr>
            }</For>
          </tbody>
        </table>
      </div>
      <p class={access.results} role="status">
        {t('apikeys-results', { shown: shown().length, total: props.keys.length, active: counts().active })}
      </p>
    </Show>
  </>;
}
