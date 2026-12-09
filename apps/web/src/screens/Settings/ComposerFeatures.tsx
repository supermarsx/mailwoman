// Settings > Compose > Composer features: one switch per COMPOSE_FEATURES entry,
// grouped by ribbon tab, with a master switch per group, profiles (presets) and
// "Reset to defaults". Reads and writes `compose.feature.<id>` through the
// settings model; a value an administrator locked shows the lock note.
import { createEffect, createMemo, createSignal, For, onCleanup, onMount, Show, type JSX } from 'solid-js';
import {
  COMPOSE_FEATURES, COMPOSE_FEATURE_CATALOGS, COMPOSE_FEATURE_GROUPS, COMPOSE_PRESETS, composeFeatureKey, composeFeatureOn, presetValues,
  type ComposeFeature, type ComposeFeatureGroup, type ComposePresetId,
} from '../../components/compose/composeFeatures.ts';
import { observePreferenceAccount, preferenceAccount, preferenceAccountIsCurrent } from '../../api/accountPreferenceLifecycle.ts';
import { resetSetting, settings, settingsConfirmed, settingsLoadStatus, writeSetting } from '../../api/settings.ts';
import { loadCatalog, t } from '../../i18n';
import { useSetting } from './useSetting.ts';
import { ControlRow, SettingRow } from './layout/SettingRow.tsx';
import { SettingsCard } from './layout/SettingsCard.tsx';
import type { CardSpec } from './layout/rows.tsx';
import * as css from './styles.css.ts';
// i18n: the ids this file shows live in these catalogs, which load with it.
void loadCatalog('compose-features');

export const rowId = (id: string): string => `cf-${id.replace(/\./g, '-')}`;

/** Static description for the cross-section search index. */
export const COMPOSER_FEATURES_CARD: CardSpec = {
  id: 'compose-card-features', section: 'compose', title: 'cf-card-title', help: 'cf-card-help',
  rows: COMPOSE_FEATURES.filter((f) => f.adminOnly !== true).map((f) => ({ id: rowId(f.id), label: f.labelKey, ...(f.descKey ? { help: f.descKey } : {}) })),
};

const lockedOf = (id: string): boolean => settings()[composeFeatureKey(id)]?.locked === true;
const hasUserValue = (id: string): boolean => settings()[composeFeatureKey(id)]?.source === 'user';
// Profiles can contain more settings than the action socket can queue.
const BATCH_SIZE = 4;

function FeatureRow(props: { feature: ComposeFeature; disabled: boolean }): JSX.Element {
  const f = props.feature;
  const handle = useSetting<boolean>(composeFeatureKey(f.id), f.defaultOn, (v): v is boolean => typeof v === 'boolean');
  const id = rowId(f.id);
  const free = (): boolean => !props.disabled && !handle.locked() && !handle.saving();
  return <SettingRow controlId={id} label={t(f.labelKey)} {...(f.descKey ? { help: t(f.descKey) } : {})}
    handle={handle} resetDisabled={!free() || !hasUserValue(f.id)} onReset={() => void handle.reset()}>{describedBy =>
    <input id={id} type="checkbox" checked={composeFeatureOn(f.id)} disabled={!free()} aria-describedby={describedBy()}
      onChange={(e) => {
        const { checked } = e.currentTarget;
        e.currentTarget.checked = composeFeatureOn(f.id);
        void handle.set(checked);
      }} />
  }</SettingRow>;
}

function GroupMaster(props: { group: ComposeFeatureGroup; features: readonly ComposeFeature[]; disabled: boolean; onToggle: (features: readonly ComposeFeature[], value: boolean) => void }): JSX.Element {
  const editable = createMemo(() => props.features.filter((f) => !lockedOf(f.id)));
  const on = createMemo(() => props.features.filter((f) => composeFeatureOn(f.id)).length);
  const id = `cf-group-${props.group}`;
  const selected = (): boolean => on() === props.features.length;
  function showConfirmed(input: HTMLInputElement): void {
    input.checked = selected();
    input.indeterminate = on() > 0 && !selected();
  }
  return <ControlRow controlId={id} label={t('cf-group-toggle', { group: t(`cf-group-${props.group}`) })} help={t('cf-master-state', { on: on(), total: props.features.length })}>{describedBy =>
    <input id={id} type="checkbox" disabled={props.disabled || editable().length === 0} aria-describedby={describedBy()}
      ref={(el) => createEffect(() => showConfirmed(el))}
      onChange={(e) => {
        const { checked } = e.currentTarget;
        showConfirmed(e.currentTarget);
        props.onToggle(editable(), checked);
      }} />
  }</ControlRow>;
}

export function ComposerFeatures(): JSX.Element {
  onMount(() => { for (const c of [...COMPOSE_FEATURE_CATALOGS, 'reader']) void loadCatalog(c); });
  const [preset, setPreset] = createSignal<ComposePresetId>('simple');
  const [status, setStatus] = createSignal<{ message: string; retry?: () => void }>();
  const [busy, setBusy] = createSignal(false);
  let batchRun = 0;
  onCleanup(observePreferenceAccount(() => { batchRun++; setBusy(false); setStatus(undefined); }));
  const disabled = () => busy() || settingsLoadStatus() === 'ready' && !settingsConfirmed();
  const groups = createMemo(() => COMPOSE_FEATURE_GROUPS
    .map((g) => ({ group: g, features: COMPOSE_FEATURES.filter((f) => f.group === g && f.adminOnly !== true) }))
    .filter((g) => g.features.length > 0));

  async function runBatch(writes: readonly (() => Promise<unknown>)[], success?: string): Promise<void> {
    if (disabled()) return;
    const owner = preferenceAccount();
    const run = ++batchRun;
    const current = () => run === batchRun && (owner ? preferenceAccountIsCurrent(owner) : preferenceAccount() === null);
    setBusy(true); setStatus(undefined);
    const failed: (() => Promise<unknown>)[] = [];
    try {
      for (let first = 0; first < writes.length && current(); first += BATCH_SIZE) {
        const batch = writes.slice(first, first + BATCH_SIZE);
        const results = await Promise.allSettled(batch.map(write => write()));
        results.forEach((result, index) => { if (result.status === 'rejected') failed.push(batch[index]!); });
      }
      if (current()) {
        if (failed.length) setStatus({ message: t('cf-saving-failed'), retry: () => { if (current()) void runBatch(failed, success); } });
        else if (success) setStatus({ message: success });
      }
    } finally { if (run === batchRun) setBusy(false); }
  }
  function applyPreset(): void {
    const profile = COMPOSE_PRESETS.find(p => p.id === preset())!;
    const updates = presetValues(profile.id, { admin: false }).filter(([id]) => !lockedOf(id));
    void runBatch(updates.map(([id, value]) => () => writeSetting(composeFeatureKey(id), value)), t('cf-preset-applied', { name: t(profile.labelKey) }));
  }
  function resetAll(): void {
    const entries = COMPOSE_FEATURES.filter(f => hasUserValue(f.id) && !lockedOf(f.id));
    void runBatch(entries.map(f => () => resetSetting(composeFeatureKey(f.id))), t('cf-reset-done'));
  }
  function toggleGroup(features: readonly ComposeFeature[], value: boolean): void {
    void runBatch(features.map(f => () => writeSetting(composeFeatureKey(f.id), value)));
  }

  return <>
    <SettingsCard id="compose-card-features" testId="composer-features-card" title={t('cf-card-title')} description={t('cf-card-help')} wide>
      <ControlRow controlId="cf-preset" label={t('cf-presets')} help={t('cf-presets-help')}>{describedBy =>
        <span>
          <select id="cf-preset" class={css.select} value={preset()} disabled={disabled()} aria-describedby={describedBy()} onChange={(e) => setPreset(e.currentTarget.value as ComposePresetId)}>
            <For each={COMPOSE_PRESETS}>{(p) => <option value={p.id}>{t(p.labelKey)}</option>}</For>
          </select>
          {' '}
          <button type="button" class={css.button} disabled={disabled()} onClick={applyPreset}>{t('cf-preset-apply')}</button>
          {' '}
          <button type="button" class={css.button} disabled={disabled()} onClick={resetAll}>{t('cf-reset')}</button>
        </span>
      }</ControlRow>
      <Show when={status()}>{result => <p role={result().retry ? 'alert' : 'status'}>{result().message}{' '}
        <Show when={result().retry}><button type="button" class={css.button} disabled={disabled()} onClick={() => result().retry?.()}>{t('common-retry')}</button></Show>
      </p>}</Show>
      <For each={groups()}>{(g) => <>
        <h5 data-testid={`cf-heading-${g.group}`}>{t(`cf-group-${g.group}`)}</h5>
        <GroupMaster group={g.group} features={g.features} disabled={disabled()} onToggle={toggleGroup} />
        <For each={g.features}>{(f) => <FeatureRow feature={f} disabled={disabled()} />}</For>
      </>}</For>
    </SettingsCard>
  </>;
}
