import {Show,type JSX} from 'solid-js';
import {BulkActionLayoutEditor} from '../../components/BulkActionLayoutEditor.tsx';
import {BULK_ACTION_LAYOUT_KEY,DEFAULT_BULK_ACTION_LAYOUT,isBulkActionLayout} from '../../state/bulkActionLayout.ts';
import {t} from '../../i18n';
import {useSetting} from './useSetting.ts';
import {SettingsCard} from './layout/SettingsCard.tsx';
import {LockNote} from './LockNote.tsx';
import {rowReset} from './layout/layout.css.ts';

export function BulkActionPreferences():JSX.Element{
 const handle=useSetting<string[]>(BULK_ACTION_LAYOUT_KEY,DEFAULT_BULK_ACTION_LAYOUT,isBulkActionLayout);
 const disabled=()=>!handle.entry()||handle.locked()||handle.saving();
 return <SettingsCard id="settings-card-bulk-actions" title={t('settings-bulk-actions-title')} description={t('settings-bulk-actions-help')}>
  <LockNote locked={handle.locked()}/><BulkActionLayoutEditor value={handle.value()} disabled={disabled()} onChange={value=>void handle.set(value)}/>
  <button type="button" class={rowReset} disabled={disabled()} onClick={()=>void handle.reset()}>{t('reader-inherit')}</button>
  <Show when={handle.error()}><p role="alert">{handle.error()}</p></Show>
 </SettingsCard>;
}
