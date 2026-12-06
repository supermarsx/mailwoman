// t120 gate 5b: the pane shows its navigation and first section from the
// settings map alone. Every request made while it opens is held open for the
// whole test, so anything on screen did not wait for a section answer.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@solidjs/testing-library';
import { Settings } from './Settings.tsx';
import { AppContext } from '../state/context.ts';
import { createThemeSlice } from '../state/slices/theme.ts';
import type { SliceContext } from '../state/slices/context.ts';
import type { AppState } from '../state/store.ts';
import { activateAccountPreferences, preferenceAccount, suspendAccountPreferences } from '../api/accountPreferenceLifecycle.ts';
import { clearSettings, loadSettings, settingsConfirmed, showKeptSettings } from '../api/settings.ts';
import { useSetting } from './Settings/useSetting.ts';

const entry = (value: unknown, locked = false) => ({ value, source: 'user', locked });

function open(embedded = false) {
  const ctx = { client: {}, showToast: vi.fn() } as unknown as SliceContext;
  const app = { ...createThemeSlice(ctx), accountId: () => null } as unknown as AppState;
  return render(() => (
    <AppContext.Provider value={app}>
      <Settings onClose={vi.fn()} embedded={embedded} />
    </AppContext.Provider>
  ));
}

describe('Settings opens without waiting for section data', () => {
  const requests: string[] = [];
  beforeEach(() => {
    clearSettings();
    localStorage.clear();
    requests.length = 0;
    vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL) => { requests.push(String(input)); return new Promise<Response>(() => undefined); }));
  });
  afterEach(() => { vi.unstubAllGlobals(); suspendAccountPreferences(); clearSettings(); });

  it('has the navigation and the first section\'s controls after one microtask flush, with every request still held', async () => {
    open(true);
    await Promise.resolve();
    expect(screen.getByRole('navigation', { name: 'Settings sections' })).toBeInTheDocument();
    expect(screen.getByText('Theme')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Compact' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Grove Dark' })).toBeEnabled();
  });

  it('shows a kept value read-only until the settings answer of this visit, then offers the edit', async () => {
    activateAccountPreferences('account-a', 'msa1_authority_aaaaaaaaaa');
    let release!: (response: Response) => void;
    const request = loadSettings({ fetcher: () => new Promise<Response>((resolve) => { release = resolve; }) });
    expect(showKeptSettings(preferenceAccount()!, { 'appearance.density': entry('compact') })).toBe(true);
    // The pattern every Settings control uses: `!entry() || locked() || saving()`.
    function Control() {
      const density = useSetting('appearance.density', 'cozy');
      return <button type="button" disabled={!density.entry() || density.locked() || density.saving()}>{density.value()}</button>;
    }
    render(() => <Control />);
    const control = screen.getByRole('button', { name: 'compact' });
    expect(settingsConfirmed()).toBe(false);
    expect(control).toBeDisabled();
    release(new Response(JSON.stringify({ settings: { 'appearance.density': entry('cozy') } }), { status: 200 }));
    await request;
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'cozy' })).toBeEnabled());
  });

  it('a write asked for while the value is unconfirmed waits for the answer and respects a lock it reveals', async () => {
    activateAccountPreferences('account-a', 'msa1_authority_aaaaaaaaaa');
    let release!: (response: Response) => void;
    const calls: string[] = [];
    const request = loadSettings({ fetcher: (_url, init) => { calls.push(init?.method ?? 'GET'); return init?.method ? Promise.resolve(new Response('{}', { status: 500 })) : new Promise<Response>((resolve) => { release = resolve; }); } });
    showKeptSettings(preferenceAccount()!, { 'appearance.density': entry('compact') });
    let handle!: ReturnType<typeof useSetting<string>>;
    render(() => { handle = useSetting('appearance.density', 'cozy'); return <span />; });
    const write = handle.set('spacious');
    await Promise.resolve();
    expect(calls).toEqual(['GET']);
    release(new Response(JSON.stringify({ settings: { 'appearance.density': entry('compact', true) } }), { status: 200 }));
    await request;
    expect(await write).toBe(false);
    expect(calls).toEqual(['GET']);
    expect(handle.locked()).toBe(true);
  });
});
