import { createSignal, For, Show, type JSX } from 'solid-js';
import { isComposeLabelId } from '../../api/composeLabels.ts';
import type { ContactCard } from '../../api/pim-types.ts';
import { isolate, t } from '../../i18n/index.ts';
import { loadCatalog } from '../../i18n/catalog.ts';
import {
  createContactAutocomplete,
  favoriteSuggestions,
  type ContactSuggestion,
} from '../../modules/contacts/autocomplete.ts';
import type { Tag } from '../../state/slices/tags.ts';
import { Icon, tagIconName } from '../Icon.tsx';
import * as a11y from '../mailA11y.css.ts';
import { RibbonPopover } from './ribbonParts.tsx';

void loadCatalog('contacts');

export type AddressBookField = 'to' | 'cc' | 'bcc';

export function AddressBookAction(props: {
  cards: () => readonly ContactCard[];
  lookup: (query: string, signal: AbortSignal) => Promise<ContactSuggestion[]>;
  scope: () => unknown;
  disabled: boolean;
  onPick: (field: AddressBookField, contact: Pick<ContactSuggestion, 'name' | 'email'>) => void;
}): JSX.Element {
  const [open, setOpen] = createSignal(false);
  const [field, setField] = createSignal<AddressBookField>('to');
  const autocomplete = createContactAutocomplete(props.cards, { lookup: props.lookup, scope: props.scope });
  const suggestions = () => autocomplete.query().trim() ? autocomplete.suggestions() : favoriteSuggestions(props.cards());
  const updateOpen = (value: boolean): void => {
    setOpen(value);
    if (!value) autocomplete.reset();
  };

  return (
    <RibbonPopover label={t('contacts-address-book')} icon="book" buttonClass="btn btn--ghost"
      disabled={props.disabled} open={open()} onOpenChange={updateOpen}>
      <div class="compose-rib__form">
        <input type="search" aria-label={t('contacts-search')} placeholder={t('contacts-search')}
          value={autocomplete.query()} onInput={event => autocomplete.setQuery(event.currentTarget.value)}
          onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} />
        <select aria-label={t('mail-compose-ribbon-recipients')} onChange={event => setField(event.currentTarget.value as AddressBookField)}>
          <For each={['to', 'cc', 'bcc'] as const}>{value =>
            <option value={value} selected={field() === value}>{t(`mail-compose-${value}`)}</option>
          }</For>
        </select>
        <Show when={suggestions().length} fallback={<Show when={autocomplete.query().trim()}><span>{t('contacts-none')}</span></Show>}>
          <div class="compose-rt__menu">
            <For each={suggestions()}>{contact => (
              <button type="button" class={`compose-rt__menuitem ${a11y.focusable}`} onClick={() => {
                props.onPick(field(), contact);
                updateOpen(false);
              }}>
                <Icon name="mail" /><span>{contact.name ? `${isolate(contact.name)} <${isolate(contact.email)}>` : isolate(contact.email)}</span>
              </button>
            )}</For>
          </div>
        </Show>
      </div>
    </RibbonPopover>
  );
}

export function ComposeLabels(props: {
  tags: readonly Tag[];
  selected: readonly string[];
  disabled: boolean;
  onToggle: (id: string, active: boolean) => void;
}): JSX.Element {
  const tags = () => props.tags.filter(tag => isComposeLabelId(tag.id));
  const [open, setOpen] = createSignal(false);
  return (
    <RibbonPopover label={t('mail-labels-menu')} icon="tag" buttonClass="btn btn--ghost" disabled={props.disabled}
      open={open()} onOpenChange={setOpen}>
      <Show when={open()}><div class="compose-rib__form">
        <Show when={tags().length} fallback={<p>{t('mail-compose-labels-empty')}</p>}>
          <For each={tags()}>{tag => (
            <label>
              <input type="checkbox" checked={props.selected.includes(tag.id)} disabled={props.selected.length >= 100 && !props.selected.includes(tag.id)} onChange={event => props.onToggle(tag.id, event.currentTarget.checked)} />
              <Icon name={tagIconName(tag.icon)} /><bdi>{tag.name}</bdi>
            </label>
          )}</For>
        </Show>
      </div></Show>
    </RibbonPopover>
  );
}
