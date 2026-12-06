// The shortcuts help dialog (t127 §5.7), generated from the registry: one
// section per family, a row per command with its bindings in the viewer's
// platform notation, "No key" for a command without one, a filter field, the
// AltGr sentence, and a line for each switched-off feature that silences keys.

import { createMemo, createSignal, For, Show, type JSX } from 'solid-js';
import { loadCatalog, t } from '../../../i18n/index.ts';
import { composeFeature } from '../composeFeatures.ts';
import { InsertDialog } from '../insert/InsertDialog.tsx';
import { COMPOSE_COMMANDS } from './commands.ts';
import { helpRows, isApplePlatform } from './display.ts';
import * as css from './shortcuts.css.ts';
import type { BindingOverrides } from './types.ts';

// i18n: the ids this file shows live in these catalogs, which load with it.
void loadCatalog('compose-shortcuts');
void loadCatalog('compose-features');

export interface ComposeShortcutsHelpProps {
  onClose: () => void;
  returnTo?: HTMLElement | null;
  apple?: boolean;
  overrides?: BindingOverrides;
  /** Whether a `compose.feature.<id>` switch is on; switched-off ones are named under the tables. */
  featureOn?: (featureId: string) => boolean;
  /** Opens Settings › Composer features. The link is shown only when given. */
  onOpenSettings?: () => void;
}

/** The feature switches that are off and gate at least one listed command. */
export function switchedOffGates(featureOn: (featureId: string) => boolean): string[] {
  const gates = new Set<string>();
  for (const command of COMPOSE_COMMANDS) {
    if (command.noHelp) continue;
    for (const gate of command.gates ?? []) if (!featureOn(gate)) gates.add(gate);
  }
  return [...gates];
}

export function ComposeShortcutsHelp(props: ComposeShortcutsHelpProps): JSX.Element {
  const [filter, setFilter] = createSignal('');
  const apple = (): boolean => props.apple ?? isApplePlatform();
  const groups = createMemo(() => {
    const wanted = filter().trim().toLocaleLowerCase();
    return helpRows(apple(), props.overrides)
      .map((group) => ({
        family: group.family,
        rows: group.rows
          .map((row) => ({ ...row, label: t(row.labelKey) }))
          .filter((row) => wanted === '' || row.label.toLocaleLowerCase().includes(wanted) || row.bindings.some((binding) => binding.toLocaleLowerCase().includes(wanted))),
      }))
      .filter((group) => group.rows.length > 0);
  });
  const off = (): string[] => (props.featureOn ? switchedOffGates(props.featureOn) : []);
  return (
    <InsertDialog title={t('cs-help-title')} onClose={props.onClose} testId="compose-shortcuts-help" {...(props.returnTo === undefined ? {} : { returnTo: props.returnTo })}>
      <div class={css.help}>
        <input type="search" aria-label={t('cs-help-filter')} placeholder={t('cs-help-filter')} value={filter()} onInput={(event) => setFilter(event.currentTarget.value)} data-testid="compose-shortcuts-filter" />
        <For each={groups()} fallback={<p class={css.note} role="status">{t('cs-help-none')}</p>}>
          {(group) => (
            <table class={css.helpTable} data-family={group.family}>
              <caption>{t(`cs-family-${group.family}`)}</caption>
              <thead>
                <tr><th scope="col">{t('cs-help-command')}</th><th scope="col">{t('cs-help-keys')}</th></tr>
              </thead>
              <tbody>
                <For each={group.rows}>
                  {(row) => (
                    <tr data-command={row.id}>
                      <th scope="row">{row.label}</th>
                      <td>
                        <Show when={row.bindings.length > 0} fallback={<span class={css.noKey}>{t('cs-help-no-key')}</span>}>
                          <For each={row.bindings}>{(binding) => <kbd>{binding}</kbd>}</For>
                        </Show>
                      </td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          )}
        </For>
        <p class={css.note}>{t('cs-help-altgr')}</p>
        <For each={off()}>
          {(gate) => <p class={css.note} data-gate={gate}>{t('cs-help-switch-off', { feature: t(composeFeature(gate)?.labelKey ?? gate) })}</p>}
        </For>
        <Show when={props.onOpenSettings}>
          <button type="button" class="btn btn--ghost" onClick={() => props.onOpenSettings?.()} data-testid="compose-shortcuts-settings">{t('cs-help-settings')}</button>
        </Show>
      </div>
    </InsertDialog>
  );
}
export default ComposeShortcutsHelp;
