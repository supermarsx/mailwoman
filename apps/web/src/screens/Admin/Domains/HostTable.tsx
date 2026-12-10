import { For, Show, type JSX } from 'solid-js';
import { Icon } from '../../../components/Icon.tsx';
import { t } from '../../../i18n';
import * as css from './pages.css.ts';

export function HostTable(props: {
  hosts: readonly string[];
  busy: boolean;
  canWrite: boolean;
  onRemove: (host: string) => void;
}): JSX.Element {
  return <Show when={props.hosts.length} fallback={<p>{t('domain-editor-none')}</p>}>
    <div class={css.tableRegion}>
      <table class={css.compactTable} aria-label={t('domain-editor-hosts')}>
        <thead><tr>
          <th scope="col">{t('domain-editor-host')}</th>
          <Show when={props.canWrite}><th scope="col" class={css.aliasActionCell}>{t('domain-list-actions')}</th></Show>
        </tr></thead>
        <tbody><For each={props.hosts}>{host => <tr>
          <th scope="row"><bdi>{host}</bdi></th>
          <Show when={props.canWrite}><td>
            <button type="button" class={`btn btn--ghost ${css.aliasAction}`} disabled={props.busy}
              title={t('domain-editor-remove')} aria-label={t('domain-editor-remove-mapping', { value: host })}
              onClick={() => props.onRemove(host)}><Icon name="delete" /></button>
          </td></Show>
        </tr>}</For></tbody>
      </table>
    </div>
  </Show>;
}
