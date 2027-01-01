// The find and replace bar (t127 §5.6): a small non-modal bar an editor shows
// inside its own wrapper, over the find engines the ribbon popovers already use.
// Enter / Shift+Enter (and F3 / Shift+F3) go to the next / previous match, Esc
// closes and gives focus back to the body with the match selected. Ctrl+F is
// not taken: the browser's page find still reaches the body.

import { createSignal, onMount, type JSX } from 'solid-js';
import { loadCatalog, t } from '../../../i18n/index.ts';
import { isApplePlatform } from './display.ts';
import { buildKeymap, handleShortcutKey } from './keymap.ts';
import * as css from './shortcuts.css.ts';
import type { EditorCommands } from './types.ts';

// i18n: the ids this file shows live in these catalogs, which load with it.
void loadCatalog('compose-shortcuts');
void loadCatalog('mail');

/** What the bar needs from an editor: its existing literal find and replace. */
export interface FindEngine {
  count(needle: string, matchCase: boolean): number;
  find(needle: string, direction: 1 | -1, matchCase: boolean): boolean;
  replace(needle: string, replacement: string, all: boolean, matchCase: boolean): boolean;
}

export function FindReplaceBar(props: { engine: FindEngine; onClose: () => void; version?: () => number; apple?: boolean }): JSX.Element {
  let needleInput!: HTMLInputElement;
  const [needle, setNeedle] = createSignal('');
  const [replacement, setReplacement] = createSignal('');
  const [matchCase, setMatchCase] = createSignal(false);
  const [tick, setTick] = createSignal(0);
  const matches = (): number => {
    tick();
    props.version?.();
    return needle() === '' ? 0 : props.engine.count(needle(), matchCase());
  };
  const step = (direction: 1 | -1): boolean => needle() !== '' && props.engine.find(needle(), direction, matchCase());
  const replace = (all: boolean): void => {
    if (needle() === '') return;
    // Replacing one match needs it selected first.
    if (!props.engine.replace(needle(), replacement(), all, matchCase()) && !all && step(1)) props.engine.replace(needle(), replacement(), false, matchCase());
    setTick((value) => value + 1);
  };
  const keymap = buildKeymap({ apple: props.apple ?? isApplePlatform(), mode: 'html', scopes: ['findBar'] });
  const commands: EditorCommands = {
    mode: 'html',
    composing: () => false,
    inContext: () => false,
    can: (id) => id === 'edit.findNext' || id === 'edit.findPrevious',
    run: (id) => { step(id === 'edit.findPrevious' ? -1 : 1); return true; },
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || event.getModifierState('AltGraph')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      props.onClose();
      return;
    }
    // Modified Enter must not submit the enclosing compose form.
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey || event.altKey)) {
      event.preventDefault();
      return;
    }
    // In the Replace field Enter replaces the selected match (the bar's inputs are the scope of F3 and Enter).
    if (event.key === 'Enter' && !event.shiftKey && (event.target as HTMLElement).dataset['role'] === 'replacement') {
      event.preventDefault();
      replace(false);
      return;
    }
    if ((event.target as HTMLElement).tagName !== 'INPUT' || (event.target as HTMLInputElement).type === 'checkbox') {
      if (event.key === 'Enter') return;
    }
    handleShortcutKey(event, keymap, commands, undefined);
  };
  onMount(() => needleInput.focus());
  return (
    <div class={css.bar} role="search" aria-label={t('mail-editor-find-replace')} data-testid="compose-find-bar" onKeyDown={onKeyDown}>
      <input ref={needleInput} type="search" aria-label={t('mail-editor-find')} placeholder={t('mail-editor-find')} maxLength={256} value={needle()} onInput={(event) => setNeedle(event.currentTarget.value)} data-testid="compose-find-needle" />
      <input type="text" data-role="replacement" aria-label={t('mail-editor-replacement')} placeholder={t('mail-editor-replacement')} maxLength={4096} value={replacement()} onInput={(event) => setReplacement(event.currentTarget.value)} data-testid="compose-find-replacement" />
      <label><input type="checkbox" checked={matchCase()} onChange={(event) => setMatchCase(event.currentTarget.checked)} />{t('mail-editor-match-case')}</label>
      <span class={css.count} aria-live="polite" data-testid="compose-find-count">{needle() === '' ? '' : t('mail-editor-matches', { count: matches() })}</span>
      <button type="button" class="compose-rt__btn" disabled={needle() === ''} onClick={() => step(-1)}>{t('mail-editor-previous')}</button>
      <button type="button" class="compose-rt__btn" disabled={needle() === ''} onClick={() => step(1)}>{t('mail-editor-next')}</button>
      <button type="button" class="compose-rt__btn" disabled={needle() === ''} onClick={() => replace(false)}>{t('mail-editor-replace')}</button>
      <button type="button" class="compose-rt__btn" disabled={needle() === ''} onClick={() => replace(true)}>{t('mail-editor-replace-all')}</button>
      <button type="button" class="compose-rt__btn" onClick={() => props.onClose()} data-testid="compose-find-close">{t('cs-find-close')}</button>
    </div>
  );
}
export default FindReplaceBar;
