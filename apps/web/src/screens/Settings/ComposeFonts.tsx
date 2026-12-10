import { createEffect, createSignal, For, type JSX } from 'solid-js';
import { FontPreferenceFields } from '../../components/compose/FontPreferenceFields.tsx';
import { COMPOSE_FONT_PROFILES, decodeFont, encodeFont, type LayoutFont } from '../../components/compose/fontPreferences.ts';
import { t } from '../../i18n';
import { useSetting } from './useSetting.ts';
import { SettingsCard } from './layout/SettingsCard.tsx';
import { SettingRow } from './layout/SettingRow.tsx';
import type { CardSpec } from './layout/rows.tsx';

const profiles = ['new', 'reply', 'plain'] as const;
type Profile = typeof profiles[number];
const profileLabel = (profile: Profile) => `settings-compose-font-${profile}`;
const profileId = (profile: Profile) => `compose-font-${profile}`;

export const COMPOSE_FONTS_CARD: CardSpec = {
  id: 'compose-card-fonts', section: 'compose', title: 'settings-compose-font-title', help: 'settings-compose-font-help',
  rows: profiles.map(profile => ({ id: profileId(profile), label: profileLabel(profile) })),
};

function FontProfile(props: { profile: Profile; newFont: () => string }): JSX.Element {
  const handle = useSetting(COMPOSE_FONT_PROFILES[props.profile], '');
  const [font, setFont] = createSignal<LayoutFont>({});
  const [saved, setSaved] = createSignal(false);
  const effective = () => handle.value() || (props.profile === 'reply' ? props.newFont() : '');
  const disabled = () => !handle.entry() || handle.locked() || handle.saving();
  const help = () => props.profile === 'new' ? '' : t(`settings-compose-font-${props.profile}-help`);
  createEffect(() => setFont(decodeFont(effective())));

  async function save(): Promise<void> {
    setSaved(await handle.set(encodeFont(font())));
  }
  async function reset(): Promise<void> {
    if (await handle.reset()) {
      setFont(decodeFont(effective()));
      setSaved(false);
    }
  }
  return <SettingRow stacked group controlId={profileId(props.profile)} label={t(profileLabel(props.profile))}
    {...(props.profile === 'new' ? {} : { help: help() })} handle={handle} onReset={() => void reset()}>
    {description => <>
      <FontPreferenceFields id={`${profileId(props.profile)}-fields`} labelledBy={profileId(props.profile)} describedBy={description()} font={font()} disabled={disabled()} onChange={value => { setSaved(false); setFont(value); }} />
      <button type="button" class="btn btn--ghost" disabled={disabled()} aria-describedby={profileId(props.profile)} onClick={() => void save()}>{t('settings-compose-font-save')}</button>
      <span aria-live="polite">{saved() ? t('settings-compose-saved') : ''}</span>
    </>}
  </SettingRow>;
}

export function ComposeFonts(): JSX.Element {
  const newFont = useSetting(COMPOSE_FONT_PROFILES.new, '');
  return <SettingsCard id="compose-card-fonts" title={t('settings-compose-font-title')} description={t('settings-compose-font-help')}>
    <For each={profiles}>{profile => <FontProfile profile={profile} newFont={newFont.value} />}</For>
  </SettingsCard>;
}
