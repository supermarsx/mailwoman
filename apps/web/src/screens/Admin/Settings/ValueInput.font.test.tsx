import { fireEvent, render, screen } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import { expect, it } from 'vitest';
import { COMPOSE_FONT_PROFILES } from '../../../components/compose/fontPreferences.ts';
import { loadCatalog } from '../../../i18n';
import { ValueInput } from './ValueInput.tsx';
import { parseDraft, type Draft } from './value.ts';

const kind = { type: 'text', format: 'composeFont', maxLength: 200 } as const;

it('edits an independent reply font and can restore inheritance', async () => {
  await Promise.all([loadCatalog('admin-settings'), loadCatalog('compose-layout')]);
  const [draft, setDraft] = createSignal<Draft>('');
  render(() => <ValueInput settingKey={COMPOSE_FONT_PROFILES.reply} kind={kind} draft={draft()} onDraft={setDraft}
    wiring={{ id: 'reply-font', describedBy: undefined, invalid: false }}/>);
  const inherit = screen.getByRole('checkbox', { name: 'Use the new-message font' });
  const family = screen.getByLabelText('Default font');
  expect(inherit).toBeChecked();
  expect(family).toBeDisabled();
  fireEvent.click(inherit);
  expect(draft()).toBe('||');
  expect(family).toBeEnabled();
  fireEvent.change(family, { target: { value: 'Arial, Helvetica, sans-serif' } });
  fireEvent.change(screen.getByLabelText('Size (pt)'), { target: { value: '15' } });
  fireEvent.change(screen.getByLabelText('Style'), { target: { value: 'bold-italic' } });
  expect(parseDraft(kind, draft(), false)).toEqual({ ok: true, value: 'Arial, Helvetica, sans-serif|20||bold-italic' });
  fireEvent.click(inherit);
  expect(parseDraft(kind, draft(), false)).toEqual({ ok: true, value: '' });
});

it('accepts legacy settings while rejecting invalid sizes and CSS', () => {
  expect(parseDraft(kind, 'Arial|16|#aBc', false)).toEqual({ ok: true, value: 'Arial|16|#aBc' });
  for (const invalid of ['Arial|129|', 'Arial; color:red|16|', 'Arial|||condensed', 'Arial||||extra']) {
    expect(parseDraft(kind, invalid, false).ok).toBe(false);
  }
});
