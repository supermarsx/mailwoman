import { cleanup, fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
import { afterEach, expect, it, vi } from 'vitest';
import { clearSettings, loadSettings, type Fetcher } from '../../api/settings.ts';
import { DEFAULT_SEND_LATER_PRESETS, SEND_LATER_PRESETS_KEY } from '../../state/sendDelay.ts';
import { ScheduledSendPreferences } from './ScheduledSendPreferences.tsx';

afterEach(() => {
  cleanup();
  clearSettings();
});

it('saves user-edited presets and links directly to the scheduled Outbox', async () => {
  const save = vi.fn();
  const fetcher: Fetcher = async (_url, init) => {
    if (init?.method === 'PUT') {
      const { value } = JSON.parse(String(init.body));
      save(value);
      return Response.json({ value, source: 'user', locked: false });
    }
    return Response.json({
      settings: { [SEND_LATER_PRESETS_KEY]: { value: DEFAULT_SEND_LATER_PRESETS, source: 'default', locked: false } },
    });
  };
  await loadSettings({ refresh: true, fetcher });
  render(() => <ScheduledSendPreferences />);
  expect(screen.getByRole('link', { name: /manage scheduled messages/i })).toHaveAttribute('href', '#/outbox/scheduled');
  fireEvent.click(screen.getByRole('button', { name: 'Add preset' }));
  fireEvent.input(screen.getByLabelText('Name (optional)'), { target: { value: 'After stand-up' } });
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Save presets' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith([
    ...DEFAULT_SEND_LATER_PRESETS,
    expect.objectContaining({ label: 'After stand-up', kind: 'minutes', amount: 30, enabled: true }),
  ]));
});

it('shows administrator presets with editing and inheritance reset disabled when locked', async () => {
  const value = [{ id: 'later', label: 'End of shift', kind: 'today', time: '17:00', enabled: true }];
  const fetcher: Fetcher = async () => Response.json({
    settings: { [SEND_LATER_PRESETS_KEY]: { value, source: 'domain', locked: true } },
  });
  await loadSettings({ refresh: true, fetcher });
  render(() => <ScheduledSendPreferences />);
  expect(screen.getByRole('button', { name: 'End of shift' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Add preset' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Save presets' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Use administrator default' })).toBeDisabled();
});
