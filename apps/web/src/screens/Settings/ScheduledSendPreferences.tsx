import { createEffect, createMemo, createSignal, onMount, Show, type JSX } from 'solid-js';
import { SnoozePresetEditor } from '../../components/SnoozePresetEditor.tsx';
import { formatDateTime, loadCatalog, t } from '../../i18n';
import { routeHash } from '../../shell/router.ts';
import { DEFAULT_SEND_LATER_PRESETS, horizonSeconds, SEND_LATER_PRESETS_KEY } from '../../state/sendDelay.ts';
import { validSendLaterPresets } from '../../state/snooze.ts';
import { useEditorGuard } from './entityEditor.tsx';
import { SettingsCard } from './layout/SettingsCard.tsx';
import { ControlRow } from './layout/SettingRow.tsx';
import { LockNote } from './LockNote.tsx';
import * as css from './styles.css.ts';
import { useSetting } from './useSetting.ts';

export function ScheduledSendPreferences(): JSX.Element {
  const presets = useSetting(SEND_LATER_PRESETS_KEY, DEFAULT_SEND_LATER_PRESETS, validSendLaterPresets);
  const [draft, setDraft] = createSignal(presets.value());
  const saved = createMemo(() => JSON.stringify(presets.value()));
  createEffect(() => setDraft(JSON.parse(saved())));
  const dirty = () => JSON.stringify(draft()) !== saved();
  const valid = () => validSendLaterPresets(draft());
  const disabled = () => !presets.entry() || presets.locked() || presets.saving();
  const guard = useEditorGuard(dirty, presets.saving);
  onMount(() => {
    void loadCatalog('send-delay');
    void loadCatalog('snooze');
  });

  return (
    <SettingsCard wide id="compose-card-scheduled-send" title={t('send-later-settings-title')} description={t('send-later-settings-help')}>
      <p class={css.meta}>{t('send-later-offline-help')}</p>
      <p class={css.meta}>
        {horizonSeconds() > 0
          ? t('send-later-horizon-now', { when: formatDateTime(Date.now() + horizonSeconds() * 1_000) })
          : t('send-later-err-off')}
      </p>
      <a class={css.ghost} href={routeHash('outbox', 'scheduled')}>{t('send-later-open-outbox')}</a>
      <LockNote locked={presets.locked()} />
      <ControlRow controlId="scheduled-send-presets" group label={t('send-later-presets-label')}>
        {() => (
          <div role="group" aria-labelledby="scheduled-send-presets">
            <SnoozePresetEditor sendLater value={draft()} onChange={setDraft} disabled={disabled()} />
          </div>
        )}
      </ControlRow>
      <Show when={!valid()}>
        <p class={css.error} role="alert">{t('snooze-invalid-presets')}</p>
      </Show>
      <Show when={presets.error()}>
        <p class={css.error} role="alert">{presets.error()}</p>
      </Show>
      <div class={css.actions}>
        <button type="button" class={css.button} disabled={disabled() || !dirty() || !valid()} onClick={() => void presets.set(draft())}>{t('send-later-save-presets')}</button>
        <button type="button" class={css.ghost} disabled={disabled()} onClick={() => void presets.reset()}>{t('reader-inherit')}</button>
      </div>
      {guard.dialog()}
    </SettingsCard>
  );
}
