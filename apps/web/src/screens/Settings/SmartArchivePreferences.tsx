import {preferenceAccount} from '../../api/accountPreferenceLifecycle.ts';
import {SmartArchiveRulesEditor} from '../../components/SmartArchiveRulesEditor.tsx';
import {readSmartArchiveRules,smartArchiveRulesError,type SmartArchiveRule} from '../../state/smartArchiveRules.ts';
import {For,Show,type JSX} from 'solid-js';
import {SMART_ARCHIVE_DEFAULTS} from '../../state/smartArchive.ts';
import {useSetting} from './useSetting.ts';
import {SettingRow} from './layout/SettingRow.tsx';
import {SettingsCard} from './layout/SettingsCard.tsx';
import {SMART_ARCHIVE_CARD,SMART_ARCHIVE_SETTING_FIELDS as fields,smartArchiveSettingLabel as labelKey,type SmartArchiveSettingField as Field} from './layout/mailFeatureSpecs.ts';
export {SMART_ARCHIVE_CARD} from './layout/mailFeatureSpecs.ts';
import {loadCatalog,t} from '../../i18n';
void loadCatalog('settings');
import * as css from './styles.css.ts';
function Row(props:{field:Field}):JSX.Element{
 const field=props.field,id=`smart-archive-${field.key}`,fallback=SMART_ARCHIVE_DEFAULTS[field.key];
 const handle=useSetting<unknown>(`mail.smartArchive.${field.key}`,fallback,(value):value is unknown=>Array.isArray(fallback)?Array.isArray(value):typeof value===typeof fallback);
 const disabled=()=>!handle.entry()||handle.locked()||handle.saving();
 return <SettingRow controlId={id} label={t(labelKey(field.key))} help={t(`${labelKey(field.key)}-help`)} handle={handle}>{description=><>
  <Show when={field.type==='boolean'}><input id={id} type="checkbox" checked={handle.value()===true} disabled={disabled()} aria-describedby={description()} onChange={event=>void handle.set(event.currentTarget.checked)}/></Show>
  <Show when={field.type==='enum'}><select id={id} class={css.select} value={String(handle.value())} disabled={disabled()} aria-describedby={description()} onChange={event=>void handle.set(event.currentTarget.value)}><For each={field.options}>{option=><option value={option}>{t(`smart-archive-option-${field.key}-${option}`)}</option>}</For></select></Show>
  <Show when={field.type==='number'}><input id={id} class={css.input} type="number" min={field.key==='historyDays'?0:10} max={field.key==='historyDays'?36500:100000} value={Number(handle.value())} disabled={disabled()} aria-describedby={description()} onChange={event=>{const value=event.currentTarget.valueAsNumber;if(Number.isInteger(value)&&value>=(field.key==='historyDays'?0:10)&&value<=(field.key==='historyDays'?36500:100000))void handle.set(value);}}/></Show>
  <Show when={field.type==='folders'}><textarea id={id} class={css.input} value={(handle.value() as string[]).join('\n')} disabled={disabled()} aria-describedby={description()} onChange={event=>{const values=event.currentTarget.value.split(/\r?\n/).map(value=>value.trim()).filter(Boolean);if(values.length<=100&&values.every(value=>/^(role|id):[^\r\n]+$/.test(value)))void handle.set(values);}}/></Show>
 </>}</SettingRow>;
}
function Rules():JSX.Element{const handle=useSetting<SmartArchiveRule[]>('mail.smartArchive.rules',[],(value):value is SmartArchiveRule[]=>smartArchiveRulesError(value)===null);return <SettingRow controlId="smart-archive-rules" label={t('smart-archive-rules')} help={t('smart-archive-rules-help')} handle={handle}>{description=><SmartArchiveRulesEditor scope={()=>{const owner=preferenceAccount();return {accountId:owner?.id??'',storageAuthority:owner?.storageAuthority??''};}} id="smart-archive-rules" describedBy={description()} value={readSmartArchiveRules(handle.value())} onChange={rows=>void handle.set(rows)} disabled={!handle.entry()||handle.locked()||handle.saving()}/>}</SettingRow>;}
export function SmartArchivePreferences():JSX.Element{return <SettingsCard id={SMART_ARCHIVE_CARD.id} title={t('smart-archive-title')} description={t('smart-archive-help')}><For each={fields}>{field=><Row field={field}/>}</For><Rules/></SettingsCard>;}
