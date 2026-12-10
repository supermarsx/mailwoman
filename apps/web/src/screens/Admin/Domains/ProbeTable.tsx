import { For, Show, type JSX } from 'solid-js';
import type { ProbeReport } from '../../../api/admin/domains.ts';
import { t } from '../../../i18n';
import { formatMeasured } from '../Dashboard/format.ts';
import * as css from './pages.css.ts';

export function ProbeTable(props: { report: ProbeReport; showEmpty: boolean }): JSX.Element {
  return <div>
    <p>{t('domain-editor-probe-ran', { time: props.report.ranAt })}</p>
    <Show when={props.report.results.length} fallback={
      <Show when={props.showEmpty}><p>{t('domain-editor-no-endpoints')}</p></Show>
    }>
      <div class={css.tableRegion}>
        <table class={css.compactTable} aria-label={t('domain-editor-diagnostics')}>
          <thead><tr>
            <th scope="col">{t('domain-editor-host')}</th>
            <th scope="col">{t('domain-list-status')}</th>
            <th scope="col">{t('admin-diag-duration')}</th>
            <th scope="col">{t('domain-editor-tls')}</th>
          </tr></thead>
          <tbody><For each={props.report.results}>{result => <tr>
            <th scope="row">{result.protocol.toUpperCase()} <bdi>{result.host}:{result.port}</bdi></th>
            <td>
              {t(result.reachable ? 'domain-editor-reachable' : 'domain-editor-unreachable')}
              <Show when={result.error}><div role="alert">{result.error}</div></Show>
              <Show when={result.greeting}><div>{result.greeting}</div></Show>
              <Show when={result.capabilities.length}>
                <details><summary>{t('domain-editor-capabilities')}</summary>
                  <ul><For each={result.capabilities}>{capability => <li>{capability}</li>}</For></ul>
                </details>
              </Show>
            </td>
            <td>{formatMeasured(result.latencyMs, result.latencyUs)}</td>
            <td>
              {result.tlsVersion ?? t(result.tls === 'none' ? 'domain-editor-no-tls' : 'domain-editor-tls-unavailable')}
              <Show when={result.certNotAfter}>{date => <div>{t('domain-editor-cert-expiry', {
                date: date(), days: result.certDaysLeft ?? 0,
              })}</div>}</Show>
            </td>
          </tr>}</For></tbody>
        </table>
      </div>
    </Show>
  </div>;
}
