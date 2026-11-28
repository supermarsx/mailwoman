import {For,type JSX} from 'solid-js';
import {MAIL_SELECT_ALL_MODES,isMailSelectAllMode,type MailSelectAllMode} from '../../state/mailSelectAll.ts';
import {useSetting} from './useSetting.ts';
import {SettingsCard} from './layout/SettingsCard.tsx';
import {SettingRow} from './layout/SettingRow.tsx';
import {t,loadCatalog} from '../../i18n';
import * as css from './styles.css.ts';
void loadCatalog('settings');void loadCatalog('mail');
export function MailSelectAllPreferences():JSX.Element{
 const mode=useSetting<MailSelectAllMode>('mail.selectAllMode','context',isMailSelectAllMode),hover=useSetting<boolean>('mail.selectAllPreferHovered',true);
 return <SettingsCard id="settings-card-mail-select-all" title={t('settings-mail-select-all-title')} description={t('settings-mail-select-all-help')}>
  <SettingRow controlId="mail-select-all-mode" label={t('settings-mail-select-all-mode')} help={t('settings-mail-select-all-mode-help')} handle={mode}>{description=><select id="mail-select-all-mode" class={css.select} aria-describedby={description()} disabled={!mode.entry()||mode.locked()||mode.saving()} value={mode.value()} onChange={event=>{if(isMailSelectAllMode(event.currentTarget.value))void mode.set(event.currentTarget.value);}}><For each={MAIL_SELECT_ALL_MODES}>{value=><option value={value}>{t(`settings-mail-select-all-${value}`)}</option>}</For></select>}</SettingRow>
  <SettingRow controlId="mail-select-all-hovered" label={t('settings-mail-select-all-hovered')} help={t('settings-mail-select-all-hovered-help')} handle={hover}>{description=><input type="checkbox" id="mail-select-all-hovered" aria-describedby={description()} checked={hover.value()} disabled={!hover.entry()||hover.locked()||hover.saving()} onChange={event=>void hover.set(event.currentTarget.checked)}/>}</SettingRow>
 </SettingsCard>;
}
