import {SearchInput} from '../../components/SearchInput.tsx';
import {SHORTCUT_TOAST_KEY} from '../../keymap/activationToast.ts';
import { createEffect, createMemo, createSignal, For, on, onCleanup, onMount, Show, type JSX } from 'solid-js';
import { chordOf, formatChord, parseChord } from '../../keymap/chords.ts';
import { settings, type SettingsMap } from '../../api/settings.ts';
import { bindingsFor } from '../../keymap/dispatcher.ts';
import { resolveCustomBindings, SHORTCUT_ACTIONS, validBinding, type ShortcutAction } from '../../keymap/custom.ts';
import { loadPrefs, PRESET_BINDINGS, type KeyboardPreset } from './prefs.ts';
import { useSetting } from './useSetting.ts';
import { LockNote } from './LockNote.tsx';
import { useLeaveConfirm } from '../../components/confirm.tsx';
import type { SettingsNavigation } from './navigation.tsx';
import { Icon } from '../../components/Icon.tsx';
import { t } from '../../i18n';
import { ControlRow } from './layout/SettingRow.tsx';
import { SettingsCard } from './layout/SettingsCard.tsx';
import * as kit from './layout/layout.css.ts';
import * as css from './styles.css.ts';

function presetKeys(action: ShortcutAction, preset: KeyboardPreset): string[] {
  return PRESET_BINDINGS[preset].filter(entry => entry.action === action).map(entry => entry.keys);
}

// Validate the configured keys even while the user has paused application shortcuts.
function conflicts(preset: KeyboardPreset, proposed: SettingsMap) {
  return resolveCustomBindings(bindingsFor(preset), {
    ...proposed, 'shortcuts.enabled': { value: true, source: 'user', locked: false },
  }).conflictsByAction;
}

const actionName = (id: string) => t(`settings-kbd-action-${id}`);
const conflictWith = (ids: string[]) => t('settings-shortcuts-conflict-with', { actions: ids.map(actionName).join(', ') });

function BindingEditor(props: { action: ShortcutAction; navigation: SettingsNavigation }): JSX.Element {
  const key = `shortcuts.${props.action}`;
  const binding = useSetting<string>(key, 'inherit');
  const [value, setValue] = createSignal(binding.value());
  const [invalid, setInvalid] = createSignal(false);
  const [recording, setRecording] = createSignal(false);
  const saved = createMemo(() => binding.value());
  const locked = createMemo(() => binding.locked() || !binding.entry());
  const disabled = () => locked() || binding.saving();
  const preset = createMemo(() => loadPrefs().keyboardPreset);
  const defaults = createMemo(() => presetKeys(props.action, preset()));
  const clashes = createMemo(() => conflicts(preset(), {
    ...settings(), [key]: { value: value().trim(), source: 'user', locked: false },
  }).get(props.action));
  const error = () => invalid() ? t('settings-shortcuts-invalid') : clashes()
    ? `${t('settings-shortcuts-conflict')} ${conflictWith(clashes()!)}` : binding.error();
  const LeaveDialog = useLeaveConfirm(props.navigation, () => !locked() && value() !== binding.value(), () => t('settings-shortcuts-discard'));
  let input!: HTMLInputElement;
  let disposed = false;
  onCleanup(() => { disposed = true; });
  onMount(() => { if (!disabled()) input.focus(); });
  createEffect(on([saved, locked], ([next]) => {
    setValue(next);
    setInvalid(false);
    setRecording(false);
  }));

  function choose(next: string) {
    if (disabled()) return;
    setInvalid(false);
    setRecording(false);
    setValue(next);
  }
  function capture(event: KeyboardEvent) {
    if (!recording() || disabled()) return;
    // Keep Tab navigation and never let a recorded combination reach the shell.
    if (event.key === 'Tab') { setRecording(false); return; }
    event.stopPropagation();
    event.preventDefault();
    if (event.key === 'Escape') { setRecording(false); return; }
    if (event.repeat || event.isComposing || event.getModifierState('AltGraph') ||
        ['Control', 'Meta', 'Alt', 'AltGraph', 'Shift', 'Dead', 'Process'].includes(event.key)) return;
    const chord = formatChord(chordOf(event));
    if (validBinding(chord)) choose(chord);
    else { setRecording(false); setInvalid(true); }
    input.focus();
  }
  async function save(): Promise<void> {
    if (disabled() || recording()) return;
    const chosen = value().trim();
    if (invalid() || !validBinding(chosen)) { setInvalid(true); input.focus(); return; }
    if (clashes()) { input.focus(); return; }
    // The server expects the canonical spelling of named keys such as Enter.
    const normalized = chosen === 'inherit' || chosen === 'disabled' ? chosen : formatChord(parseChord(chosen)!);
    if (await binding.set(normalized) && !disposed) {
      setValue(binding.value());
      await props.navigation.navigate({ section: 'shortcuts' });
    }
  }
  return <SettingsCard id="shortcuts-card-editor" title={actionName(props.action)}>
    <ControlRow controlId="shortcut-binding" stacked label={t('settings-shortcuts-binding')} help={t('settings-shortcuts-help')} note={<LockNote id="shortcut-lock" locked={binding.locked()}/>}>{describedBy =>
      <input ref={input} id="shortcut-binding" class={css.input} dir="ltr" value={value()} disabled={disabled()}
        autocomplete="off" spellcheck={false} onInput={event => choose(event.currentTarget.value)}
        aria-invalid={!!error()} aria-describedby={[describedBy(), binding.locked() && 'shortcut-lock', error() && 'shortcut-error'].filter(Boolean).join(' ')}/>
    }</ControlRow>
    <div class={css.options}>
      <button type="button" class={css.option} disabled={disabled()} aria-pressed={recording()} aria-describedby={recording() ? "shortcut-listening" : undefined}
        onClick={event => { event.currentTarget.focus(); setRecording(!recording()); }}
        onBlur={() => setRecording(false)} on:keydown={capture}>
        <Icon name="keyboard"/> {t('settings-shortcuts-record')}
      </button>
      <button type="button" class={css.option} disabled={disabled()} aria-pressed={value() === 'inherit'} onClick={() => choose('inherit')}>
        {t('settings-shortcuts-preset')} <bdi>{defaults().join(' / ') || t('settings-shortcuts-unassigned')}</bdi>
      </button>
      <button type="button" class={css.option} disabled={disabled()} aria-pressed={value() === 'disabled'} onClick={() => choose('disabled')}>{t('settings-shortcuts-disabled')}</button>
    </div>
    <Show when={recording()}><p id="shortcut-listening" role="status">{t('settings-shortcuts-listening')}</p></Show>
    <Show when={error()}><p class={css.error} id="shortcut-error" role="alert">{error()}</p></Show>
    <div class={css.actions}>
      <button type="button" class={css.ghost} disabled={binding.saving()} onClick={() => void props.navigation.navigate({ section: 'shortcuts' })}>{t('settings-shortcuts-back')}</button>
      <button type="button" class={css.button} disabled={disabled() || recording()} onClick={() => void save()}>{t('settings-shortcuts-save')}</button>
    </div>
    <LeaveDialog/>
  </SettingsCard>;
}

export function KeyboardShortcuts(props: { navigation: SettingsNavigation }): JSX.Element {
  const enabled = useSetting<boolean>('shortcuts.enabled', true);
  const activationToast=useSetting<boolean>(SHORTCUT_TOAST_KEY,false);
  const action = () => {
    const route = props.navigation.route();
    return route.section === 'shortcuts' ? SHORTCUT_ACTIONS.find(value => value === route.editor?.id) : undefined;
  };
  const [query, setQuery] = createSignal('');
  let search: HTMLInputElement | undefined;
  // Restoring by action also works if a new binding no longer matches the filter.
  createEffect(on(action, (current, previous) => {
    if (current || !previous || props.navigation.route().section !== 'shortcuts') return;
    queueMicrotask(() => {
      if (!search?.isConnected || props.navigation.route().section !== 'shortcuts') return;
      const button = search.closest('section')?.querySelector<HTMLButtonElement>(`[data-shortcut-edit="${previous}"]`);
      (button && !button.disabled ? button : search).focus();
    });
  }));
  const preset = createMemo(() => loadPrefs().keyboardPreset);
  const clashes = createMemo(() => conflicts(preset(), settings()));
  const configured = (id: ShortcutAction) => {
    const value = settings()[`shortcuts.${id}`]?.value;
    return typeof value === 'string' ? value.trim() : 'inherit';
  };
  const keys = (id: ShortcutAction) => {
    const value = configured(id);
    return value === 'inherit' ? presetKeys(id, preset()) : value === 'disabled' ? [] : [value];
  };
  const emptyLabel = (id: ShortcutAction) => configured(id) === 'disabled' ? t('settings-external-off') : t('settings-shortcuts-unassigned');
  const shown = createMemo(() => {
    const words = query().trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return SHORTCUT_ACTIONS;
    return SHORTCUT_ACTIONS.filter(id => {
      const text = [actionName(id), id, configured(id), keys(id).join(' ') || emptyLabel(id)].join(' ').toLocaleLowerCase();
      return words.every(word => text.includes(word));
    });
  });
  return <Show when={action()} keyed fallback={<SettingsCard id="shortcuts-card-table" wide title={t('settings-kbd-title')} description={t('settings-shortcuts-help')}>
    <ControlRow controlId="shortcuts-enabled" label={t('settings-shortcuts-enabled')} note={<><LockNote id="shortcuts-enabled-lock" locked={enabled.locked()}/>
    <Show when={enabled.error()}><p role="alert">{enabled.error()}</p></Show></>}>{() =>
      <input id="shortcuts-enabled" type="checkbox" checked={enabled.value()} aria-describedby={enabled.locked() ? "shortcuts-enabled-lock" : undefined} disabled={!enabled.entry() || enabled.locked() || enabled.saving()} onChange={event => void enabled.set(event.currentTarget.checked)}/>
    }</ControlRow>
    <ControlRow controlId="shortcuts-activation-toast" label={t('settings-shortcuts-activation-toast')} help={t('settings-shortcuts-activation-toast-help')} note={<><LockNote id="shortcuts-toast-lock" locked={activationToast.locked()}/><Show when={activationToast.error()}><p role="alert">{activationToast.error()}</p></Show></>}>{describedBy=>
      <input id="shortcuts-activation-toast" type="checkbox" checked={activationToast.value()} disabled={!activationToast.entry()||activationToast.locked()||activationToast.saving()} aria-describedby={activationToast.locked() ? describedBy() + ' shortcuts-toast-lock' : describedBy()} onChange={event=>void activationToast.set(event.currentTarget.checked)}/>
    }</ControlRow>
    <Show when={preset() === 'off'}><p role="status">{t('settings-shortcuts-off')}</p></Show>
    <Show when={clashes().size}><p role="alert">{t('settings-shortcuts-conflict')}</p></Show>
    <div class={kit.toolRow}>
      <label for="shortcut-query">{t('settings-shortcuts-search')}</label>
      <SearchInput ref={search} id="shortcut-query" class={css.input} placeholder={t('settings-shortcuts-search')} value={query()} onInput={event => setQuery(event.currentTarget.value)}/>
    </div>
    <Show when={shown().length} fallback={<p role="status">{t('settings-search-no-results')}</p>}>
      <div class="settings-table-scroll">
        <table class="settings-shortcut-table" aria-labelledby="shortcuts-card-table-title">
          <thead><tr><th scope="col">{t('settings-shortcuts-action')}</th><th scope="col">{t('settings-shortcuts-binding')}</th><th scope="col">{t('settings-shortcuts-edit')}</th></tr></thead>
          <tbody><For each={shown()}>{id => {
            const entry = () => settings()[`shortcuts.${id}`];
            return <tr>
              <th scope="row">{actionName(id)}<LockNote locked={entry()?.locked === true}/></th>
              <td>
                <div class={css.options}><For each={keys(id)} fallback={<span class={css.meta}>{emptyLabel(id)}</span>}>{key => <kbd dir="ltr" class={css.badge}>{key}</kbd>}</For></div>
                <Show when={clashes().get(id)}>{others => <p class={css.error}>{conflictWith(others())}</p>}</Show>
              </td>
              <td><button type="button" data-shortcut-edit={id} class={css.ghost} disabled={!entry() || entry()?.locked} aria-label={t('settings-shortcuts-edit-action', { action: actionName(id) })}
                onClick={() => void props.navigation.navigate({ section: 'shortcuts', editor: { kind: 'edit', id } })}><Icon name="edit"/></button></td>
            </tr>;
          }}</For></tbody>
        </table>
      </div>
    </Show>
  </SettingsCard>}>{id => <BindingEditor action={id} navigation={props.navigation}/>}</Show>;
}
