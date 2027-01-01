import { beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@solidjs/testing-library';
import {t} from '../../i18n';
import { ComposePreferences } from './ComposePreferences.tsx';

const handles = vi.hoisted(() => ({ locked: false, save: vi.fn<(key: string, value: unknown) => Promise<boolean>>(async () => true) }));
vi.mock('./useSetting.ts', () => ({ useSetting: (key: string, fallback: unknown) => ({
  value: () => fallback, entry: () => ({ value: fallback }), locked: () => handles.locked,
  saving: () => false, error: () => '', reset: async () => true,
  set: (value: unknown) => handles.save(key, value),
}) }));

beforeEach(() => { handles.locked = false; handles.save.mockClear(); });

it('saves new, reply and plain text font preferences independently', () => {
  render(() => <ComposePreferences />);
  fireEvent.click(screen.getByRole('tab', { name: t('settings-compose-font-title') }));
  const panel = within(screen.getByRole('tabpanel'));
  const sizes = panel.getAllByRole('spinbutton', { name: t('settings-compose-font-size') });
  const styles = panel.getAllByRole('combobox', { name: t('settings-compose-font-style') });
  const saves = panel.getAllByRole('button', { name: t('settings-compose-font-save') });
  for (const [index, key] of ['compose.layout.defaultFont', 'compose.layout.replyFont', 'compose.layout.plainTextFont'].entries()) {
    fireEvent.change(sizes[index]!, { target: { value: String(12 + index * 3) } });
    fireEvent.change(styles[index]!, { target: { value: 'light-italic' } });
    fireEvent.click(saves[index]!);
    expect(handles.save).toHaveBeenLastCalledWith(key, `|${16 + index * 4}||light-italic`);
  }
});

// Hidden tabs retain their controls. Resolve accessible names inside the row
// under test so jsdom doesn't scan every label for each unrelated button.
function settingRow(id: string) {
  return within(document.getElementById(id)!.closest<HTMLElement>('[data-setting-row]')!);
}

it('normalizes and deduplicates domains before saving to account settings', () => {
  render(() => <ComposePreferences />);
  fireEvent.click(screen.getByRole('tab',{name:t('settings-compose-card-checks')}));
  fireEvent.input(settingRow('trusted-domains').getByRole('textbox',{name:'Trusted recipient domains'}), { target: { value: 'BÜCHER.example\nPARTNER.test\npartner.test' } });
  fireEvent.click(settingRow('trusted-domains').getByRole('button', { name: 'Save trusted domains' }));
  expect(handles.save).toHaveBeenCalledWith('mail.trustedRecipientDomains', ['xn--bcher-kva.example', 'partner.test']);
});

it('rejects wildcard or URL entries without silently changing the saved policy', () => {
  render(() => <ComposePreferences />);
  fireEvent.click(screen.getByRole('tab',{name:t('settings-compose-card-checks')}));
  fireEvent.input(settingRow('trusted-domains').getByRole('textbox',{name:'Trusted recipient domains'}), { target: { value: '*.example.org' } });
  fireEvent.click(settingRow('trusted-domains').getByRole('button', { name: 'Save trusted domains' }));
  expect(screen.getByRole('alert')).toHaveTextContent('valid domain names');
  expect(handles.save).not.toHaveBeenCalled();
});

it('disables both controls when an administrator locks them', () => {
  handles.locked = true;
  render(() => <ComposePreferences />);
  expect(settingRow('quick-reply').getByRole('checkbox',{name:'Quick reply'})).toBeDisabled();
  fireEvent.click(screen.getByRole('tab',{name:t('settings-compose-card-checks')}));
  const panel=within(screen.getByRole('tabpanel'));
  expect(panel.getByRole('combobox',{name:'External recipient warnings'})).toBeDisabled();
  expect(settingRow('trusted-domains').getByRole('textbox',{name:'Trusted recipient domains'})).toBeDisabled();
  expect(settingRow('trusted-domains').getByRole('button', { name: 'Save trusted domains' })).toBeDisabled();
});

it('keeps quick replies off by default and saves an explicit account opt-in', () => {
  render(() => <ComposePreferences />);
  expect(settingRow('quick-reply').getByRole('checkbox',{name:'Quick reply'})).not.toBeChecked();
  fireEvent.click(settingRow('quick-reply').getByRole('checkbox',{name:'Quick reply'}));
  expect(handles.save).toHaveBeenCalledWith('mail.quickReply', true);
});

it('keeps mention recipients off by default and saves an explicit opt-in', () => {
  render(() => <ComposePreferences />);
  const toggle = settingRow('mention-recipients').getByRole('checkbox',{name:'Automatically add mentioned people as recipients'});
  expect(toggle).not.toBeChecked();
  fireEvent.click(toggle);
  expect(handles.save).toHaveBeenCalledWith('mail.compose.autoAddMentionRecipients', true);
});

it('honours an administrator lock on automatic mention recipients', () => {
  handles.locked = true;
  render(() => <ComposePreferences />);
  expect(settingRow('mention-recipients').getByRole('checkbox',{name:'Automatically add mentioned people as recipients'})).toBeDisabled();
});

it('keeps From hidden by default and saves an explicit account preference', () => {
  render(() => <ComposePreferences />);
  const input = settingRow('show-from').getByRole('checkbox',{name:'Show From when composing'});
  expect(input).not.toBeChecked();
  fireEvent.click(input);
  expect(handles.save).toHaveBeenCalledWith('mail.showFrom', true);
});

it('preserves the administrator lock on the default From visibility', () => {
  handles.locked = true;
  render(() => <ComposePreferences />);
  expect(settingRow('show-from').getByRole('checkbox',{name:'Show From when composing'})).toBeDisabled();
});

it('saves each incoming-message header style through the user preference', () => {
  render(() => <ComposePreferences />);
  const choice = screen.getByRole('combobox', { name: t('settings-quote-style') });
  expect(choice).toHaveValue('classic');
  for (const style of ['gmail', 'apple-mail', 'thunderbird']) {
    expect(within(choice).getByRole('option', { name: t(`settings-quote-${style}`) })).toHaveValue(style);
    fireEvent.change(choice, { target: { value: style } });
    expect(handles.save).toHaveBeenLastCalledWith('mail.quoteStyle', style);
  }
});

it('offers the four policies for each pre-send check and saves the choice', () => {
  render(() => <ComposePreferences />);
  fireEvent.click(screen.getByRole('tab',{name:t('settings-compose-card-checks')}));
  const panel=within(screen.getByRole('tabpanel'));
  for (const [label, key] of [['Invalid recipient addresses', 'mail.compose.checkInvalidRecipients'], ['Attachment mentioned but missing', 'mail.compose.checkMissingAttachment'], ['Empty subject', 'mail.compose.checkEmptySubject']] as const) {
    const select = panel.getByLabelText(label) as HTMLSelectElement;
    expect(Array.from(select.options).map(option => option.value)).toEqual(['allow', 'warn', 'warn-remember', 'deny']);
    expect(select.value).toBe('warn');
    fireEvent.change(select, { target: { value: 'warn-remember' } });
    expect(handles.save).toHaveBeenCalledWith(key, 'warn-remember');
  }
});

it('saves the recipient entry behaviour and separator, and honours the administrator lock', () => {
  render(() => <ComposePreferences />);
  for(const [id,key] of [['recipient-autocomplete','recipientAutocomplete'],['suggest-sent-recipients','suggestSentRecipients']]){
    const checkbox=settingRow(id!).getByRole('checkbox');
    expect(checkbox).toBeChecked();
    fireEvent.click(checkbox);
    expect(handles.save).toHaveBeenCalledWith('mail.compose.'+key,false);
  }
  expect(settingRow('auto-chip').getByRole('checkbox',{name:'Finish a recipient when I type a space, comma or semicolon'})).toBeChecked();
  fireEvent.click(settingRow('auto-chip').getByRole('checkbox',{name:'Finish a recipient when I type a space, comma or semicolon'}));
  expect(handles.save).toHaveBeenCalledWith('mail.compose.autoChipRecipients', false);
  fireEvent.change(settingRow('recipient-separator').getByRole('combobox',{name:'Recipient separator'}), { target: { value: 'semicolon' } });
  expect(handles.save).toHaveBeenCalledWith('mail.compose.recipientSeparator', 'semicolon');
});

it('locks the pre-send checks and recipient entry settings for an administrator', () => {
  handles.locked = true;
  render(() => <ComposePreferences />);
  // The pre-send checks are on a tab that is not open; an inactive tab panel is hidden.
  expect(screen.getByRole('combobox',{name:'Empty subject',hidden:true})).toBeDisabled();
  expect(settingRow('recipient-autocomplete').getByRole('checkbox')).toBeDisabled();
  expect(settingRow('suggest-sent-recipients').getByRole('checkbox')).toBeDisabled();
  expect(settingRow('recipient-separator').getByRole('combobox',{name:'Recipient separator'})).toBeDisabled();
});
