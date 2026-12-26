// The theme gallery + mode tri-state in the Settings panel (t19 e13, SPEC §17.1).
//
// A separate file from `Settings.test.tsx` on purpose: that file pins the panel's
// pre-existing appearance controls and dialog behaviour and is deliberately left
// untouched, so a regression there stays legible as a regression rather than as
// this lane's churn. Sync transport behaviour lives in `api/prefs.test.ts`.

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, fireEvent, screen, within } from '@solidjs/testing-library';
import { Settings } from './Settings.tsx';
import { AppContext } from '../state/context.ts';
import { createThemeSlice } from '../state/slices/theme.ts';
import { stopAppearanceSync } from '../api/prefs.ts';
import { t } from '../i18n';
import {activateAccountPreferences,suspendAccountPreferences} from '../api/accountPreferenceLifecycle.ts';
import { ACCENT_LIST, THEME_LIST, accentShade, themeEntry } from '../theme/registry.ts';
import type { SliceContext } from '../state/slices/context.ts';
import type { AppState } from '../state/store.ts';

// The signed-in sections, replaced by stubs: only the boundary test below
// renders them (the others have no signed-in account), and one of them fails.
let passwordAvailable = false;
vi.mock('../modules/passwd/index.ts', () => ({
  PasswordChange: () => {
    if (!passwordAvailable) throw new Error('password policy did not load');
    return <p>password section</p>;
  },
}));
vi.mock('../modules/apikeys/index.ts', () => ({
  ApiKeys: () => <p>api and mcp keys section</p>,
}));
vi.mock('./Settings/AccountSettings.tsx', () => ({ AccountSettings: () => <p>account section</p> }));
// Keep this boundary test independent of the security centre's network resources.
vi.mock('./Settings/SecurityCenter.tsx', () => ({ SecurityCenter: (props: {password: import('solid-js').JSX.Element}) => <>{props.password}</> }));
vi.mock('../modules/rules/index.ts', () => ({ RulesSettings: () => <p>rules section</p> }));
vi.mock('../modules/servermeta/index.ts', () => ({ MetadataView: () => <p>metadata section</p> }));

function renderSettings(signedIn = false) {
  if(signedIn)activateAccountPreferences('a1');else suspendAccountPreferences();
  const ctx = { client: {}, showToast: vi.fn() } as unknown as SliceContext;
  const slice = createThemeSlice(ctx);
  const base = {...slice,accountId:()=>signedIn?'a1':null,mailboxes:()=>[],tags:()=>[],refreshFolders:vi.fn(),focusedSenders:()=>[],removeSenderFocus:vi.fn()};
  const app = (signedIn ? { ...base, me: () => ({ accountId: 'a1' }) } : base) as unknown as AppState;
  const utils = render(() => (
    <AppContext.Provider value={app}>
      <Settings onClose={vi.fn()} />
    </AppContext.Provider>
  ));
  return { app, ...utils };
}

/** The gallery card for a pack, found by its accessible name (the pack label). */
// A scan of the buttons, not `getByRole`: the signed-in dialog mounts every section and the
// role query over that tree takes tens of seconds in jsdom.
function card(label: string): HTMLElement {
  const hit = [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent ?? '').trim() === label);
  if (hit === undefined) throw new Error(`no button named ${label}`);
  return hit as HTMLElement;
}

describe('theme gallery', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    stopAppearanceSync();
  });
  afterEach(() => {stopAppearanceSync();suspendAccountPreferences();});

  it('renders one card per registered theme', async () => {
    renderSettings();
    // The gallery is generated from the registry, so a pack shipped later shows
    // up without touching this screen — the failure this replaces was a
    // hardcoded list that silently omitted six packs.
    await vi.waitFor(() => expect(card('Grove Dark')).toBeInTheDocument());
    // Names are Fluent ids resolved from the appearance catalog the panel loads.
    for (const entry of THEME_LIST) expect(card(t(entry.labelId))).toBeInTheDocument();
  });

  it('groups the cards by pack family', async () => {
    renderSettings();
    await vi.waitFor(() => expect(card('Ocean Light')).toBeInTheDocument());
    const group = screen.getByRole('group', { name: 'Naturals' });
    expect(within(group).getByRole('button', { name: 'Ocean Light' })).toBeInTheDocument();
    expect(within(group).getByRole('button', { name: 'Plum Light' })).toBeInTheDocument();
    expect(within(group).getByRole('button', { name: 'Grove Dark' })).toBeInTheDocument();
    expect(within(group).queryByRole('button', { name: 'Slate Light' })).toBeNull();
  });

  it('lists the Specialty themes in one section and four Slate themes', async () => {
    renderSettings();
    await vi.waitFor(() => expect(card('Pop Art')).toBeInTheDocument());
    const specialty = screen.getByRole('group', { name: 'Specialty themes' });
    for (const name of ['Cyberpunk', 'Retrowave', 'Fight Club', '1984', 'Pop Art']) {
      expect(within(specialty).getByRole('button', { name: name })).toBeInTheDocument();
    }
    const slate = screen.getByRole('group', { name: 'Slate' });
    for (const name of ['Slate Light', 'Slate Dark', 'Slate Mist', 'Slate Midnight']) {
      expect(within(slate).getByRole('button', { name })).toBeInTheDocument();
    }
  });

  it('a card shows the pack description and its light/dark nature', async () => {
    renderSettings();
    await vi.waitFor(() => expect(card('Slate Dark')).toBeInTheDocument());
    expect(card('Slate Dark').textContent).toContain(t(themeEntry('slate-dark').descriptionId));
    expect(card('Slate Dark').textContent).toContain('Cool blue-grey dark theme');
    expect(card('Slate Dark').textContent).toContain('Dark');
  });

  it('the preview is painted in the pack own colours and is decorative', async () => {
    renderSettings();
    await vi.waitFor(() => expect(card('Plum Light')).toBeInTheDocument());
    const preview = card('Plum Light').querySelector('[aria-hidden="true"]');
    // Decorative: the card's accessible name is the pack label alone, so a
    // screen reader is not read a wall of colour swatches.
    expect(preview).not.toBeNull();
    expect(card('Plum Light')).toHaveAttribute('aria-label', 'Plum Light');
    expect((preview as HTMLElement).style.background).not.toBe('');
  });

  it('picking a card applies the pack and switches to the fixed mode', async () => {
    const { app } = renderSettings();
    // A fresh profile is on the Dark default without having chosen (t32). Put it
    // in an automatic mode first, so this also covers the case where the click
    // has to take the user OUT of that mode.
    expect(app.appearancePrefs()).toMatchObject({ mode: 'fixed', theme: 'dark', chosen: false });
    app.setThemeMode('system');

    await vi.waitFor(() => expect(card('Ocean Dark')).toBeInTheDocument());
    fireEvent.click(card('Ocean Dark'));

    expect(app.theme()).toBe('ocean-dark');
    expect(app.themeMode()).toBe('fixed');
    expect(document.documentElement.getAttribute('data-theme')).toBe('ocean-dark');
    expect(card('Ocean Dark')).toHaveAttribute('aria-pressed', 'true');
  });

  it('picking a card seeds that appearance pair member', async () => {
    const { app } = renderSettings();
    await vi.waitFor(() => expect(card('Plum Dark')).toBeInTheDocument());
    fireEvent.click(card('Plum Dark'));

    // Going back to an automatic mode keeps the user inside the pack they liked
    // instead of dropping them on the neutral dark theme.
    expect(app.darkTheme()).toBe('plum-dark');
    app.setThemeMode('system');
    expect(app.darkTheme()).toBe('plum-dark');
  });
});

describe('theme mode tri-state', () => {
  beforeEach(() => {
    localStorage.clear();
    stopAppearanceSync();
  });
  afterEach(() => {stopAppearanceSync();suspendAccountPreferences();});

  it('offers the three modes and switches between them', async () => {
    const { app } = renderSettings();
    await vi.waitFor(() =>
      expect(screen.getByRole('button', { name: 'One theme' })).toBeInTheDocument(),
    );

    fireEvent.click(screen.getByRole('button', { name: 'By time of day' }));
    expect(app.themeMode()).toBe('schedule');
    expect(screen.getByRole('button', { name: 'By time of day' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: 'One theme' }));
    expect(app.themeMode()).toBe('fixed');
  });

  it('shows the light/dark pair only in the automatic modes', async () => {
    const { app } = renderSettings();
    await vi.waitFor(() =>
      expect(screen.getByRole('button', { name: 'One theme' })).toBeInTheDocument(),
    );

    // The default (t32) is a single fixed theme, so no pair is shown…
    expect(screen.queryByRole('combobox', { name: 'Light theme' })).toBeNull();

    // …following the system needs a pair to switch between…
    fireEvent.click(screen.getByRole('button', { name: 'Follow the system' }));
    expect(screen.getByRole('combobox', { name: 'Light theme' })).toBeInTheDocument();

    // …a single fixed theme does not.
    fireEvent.click(screen.getByRole('button', { name: 'One theme' }));
    expect(screen.queryByRole('combobox', { name: 'Light theme' })).toBeNull();
    expect(app.themeMode()).toBe('fixed');
  });

  it('the pair selects drive the light and dark packs', async () => {
    const { app } = renderSettings();
    await vi.waitFor(() =>
      expect(screen.getByRole('button', { name: 'Follow the system' })).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Follow the system' }));

    const dark = screen.getByRole('combobox', { name: 'Dark theme' }) as HTMLSelectElement;
    fireEvent.change(dark, { target: { value: 'slate-dark' } });
    expect(app.darkTheme()).toBe('slate-dark');

    // Only dark packs are offered for the dark half of the pair.
    const offered = [...dark.options].map((o) => o.value);
    expect(offered).toContain('amoled');
    expect(offered).not.toContain('slate-light');
  });

  it('the dark-hours window appears only in the schedule mode and is editable', async () => {
    const { app } = renderSettings();
    await vi.waitFor(() =>
      expect(screen.getByRole('button', { name: 'By time of day' })).toBeInTheDocument(),
    );
    expect(screen.queryByLabelText('From')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'By time of day' }));
    const from = screen.getByLabelText('From');
    expect(from).toHaveValue('20:00');

    fireEvent.change(from, { target: { value: '21:30' } });
    expect(app.schedule().darkStart).toBe('21:30');
    // The other end of the window is untouched by editing one side.
    expect(app.schedule().darkEnd).toBe('07:00');
  });
});

describe('appearance sync status', () => {
  beforeEach(() => {
    localStorage.clear();
    stopAppearanceSync();
  });
  afterEach(() => {stopAppearanceSync();suspendAccountPreferences();});

  it('states where the appearance is saved', async () => {
    renderSettings();
    // No server in a unit test, so the honest answer is "on this device" — the
    // panel never claims a save it did not make.
    await vi.waitFor(() => {
      const text = screen.getByRole('dialog').textContent ?? '';
      expect(/Saved on this device|Could not reach the server|Checking your account/.test(text)).toBe(
        true,
      );
    });
  });

  it('offers to forget the appearance stored for the account', async () => {
    renderSettings();
    await vi.waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Forget the appearance saved for my account' }),
      ).toBeInTheDocument(),
    );
  });
});

// ── t32 V: the Bauhaus packs and the named accents ───────────────────────────

/** jsdom reports inline colours as `rgb(r, g, b)`. */
function rgb(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

function accentGroup(): HTMLElement {
  return screen.getByRole('group', { name: 'Accent' });
}

describe('the Bauhaus packs', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    stopAppearanceSync();
  });
  afterEach(() => {stopAppearanceSync();suspendAccountPreferences();});

  it('are one group of five cards', async () => {
    renderSettings();
    await vi.waitFor(() => expect(card('Blueprint')).toBeInTheDocument());
    const group = screen.getByRole('group', { name: 'Bauhaus' });
    const names = within(group)
      .getAllByRole('button')
      .map((b) => b.getAttribute('aria-label'));
    expect(names).toEqual(['Black', 'Paper', 'Blueprint', 'Terminal', 'Primary blocks']);
  });

  it('picking one applies it', async () => {
    const { app } = renderSettings();
    await vi.waitFor(() => expect(card('Terminal')).toBeInTheDocument());
    fireEvent.click(card('Terminal'));
    expect(app.theme()).toBe('terminal');
    expect(document.documentElement.getAttribute('data-theme')).toBe('terminal');
  });

  it('cards carry no inline layout, only the preview colours', async () => {
    renderSettings();
    await vi.waitFor(() => expect(card('Paper')).toBeInTheDocument());
    // A static style attribute is refused by the page's style-src CSP; the card
    // geometry lives in picker.css.ts.
    for (const entry of THEME_LIST) {
      expect(card(t(entry.labelId)).getAttribute('style'), entry.id).toBeNull();
    }
  });
});

describe('the accent picker', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-accent');
    stopAppearanceSync();
  });
  afterEach(() => {stopAppearanceSync();suspendAccountPreferences();});

  it('offers the theme default and the named accents, default chosen', async () => {
    renderSettings();
    await vi.waitFor(() => expect(accentGroup()).toBeInTheDocument());
    const buttons = within(accentGroup()).getAllByRole('button');
    expect(buttons.map((b) => b.getAttribute('aria-label') ?? b.textContent)).toEqual([
      'Theme default',
      ...ACCENT_LIST.map((a) => t(a.labelId)),
    ]);
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual([
      'true',
      ...ACCENT_LIST.map(() => 'false'),
    ]);
  });

  it('paints each swatch in the active theme shade of its accent', async () => {
    const { app } = renderSettings();
    await vi.waitFor(() => expect(accentGroup()).toBeInTheDocument());
    const teal = within(accentGroup()).getByRole('button', { name: 'Teal' });
    expect(teal.style.background).toBe(rgb(accentShade('dark', 'teal').accent));

    // Another theme shades the same accent differently, and the row follows it.
    app.setTheme('paper');
    expect(accentShade('paper', 'teal').accent).not.toBe(accentShade('dark', 'teal').accent);
    expect(teal.style.background).toBe(rgb(accentShade('paper', 'teal').accent));
  });

  it('picking an accent applies it to the page and marks it without colour alone', async () => {
    const { app } = renderSettings();
    await vi.waitFor(() => expect(accentGroup()).toBeInTheDocument());
    const violet = within(accentGroup()).getByRole('button', { name: 'Violet' });
    expect(violet.textContent).toBe('');

    fireEvent.click(violet);
    expect(app.accentId()).toBe('violet');
    expect(document.documentElement.getAttribute('data-accent')).toBe('violet');
    expect(violet).toHaveAttribute('aria-pressed', 'true');
    // A check mark in the accent's ink, beside the ring.
    expect(violet.querySelector('[aria-hidden="true"] svg')).not.toBeNull();
    expect(violet.style.color).toBe(rgb(accentShade('dark', 'violet').accentText));

    fireEvent.click(within(accentGroup()).getByRole('button', { name: 'Theme default' }));
    expect(app.accentId()).toBe('');
    expect(document.documentElement.hasAttribute('data-accent')).toBe(false);
    expect(violet.textContent).toBe('');
  });

  it('the card previews show the chosen accent as each pack shades it', async () => {
    const { app } = renderSettings();
    await vi.waitFor(() => expect(card('Primary blocks')).toBeInTheDocument());
    const bar = (label: string): HTMLElement =>
      card(label).querySelector('[aria-hidden="true"]')?.lastElementChild as HTMLElement;
    expect(bar('Primary blocks').style.background).toBe(rgb(themeEntry('primary').palette.accent));

    app.setAccentId('orange');
    expect(bar('Primary blocks').style.background).toBe(rgb(accentShade('primary', 'orange').accent));
    expect(bar('Black').style.background).toBe(rgb(accentShade('bauhaus-black', 'orange').accent));
  });
});

describe('the signed-in sections', () => {
  beforeEach(() => {
    localStorage.clear();
    stopAppearanceSync();
  });
  afterEach(() => {stopAppearanceSync();suspendAccountPreferences();});

  it('a section that fails to load shows its own error and leaves the rest of the dialog', async () => {
    passwordAvailable = false;
    const {container} = renderSettings(true);
    await vi.waitFor(() => expect(card('Paper')).toBeInTheDocument());
    // SecurityCenter is lazy. The gallery can be ready before its password
    // section mounts, and unrelated sections must not satisfy this assertion.
    const security = within(container.querySelector<HTMLElement>('[data-settings-section="security"]')!);
    const alert = await security.findByRole('alert');
    expect(alert).toHaveTextContent(/.+/);
    const retry = within(alert).getByTestId('async-retry');
    expect(retry).toBeInTheDocument();
    // …and every other section, the appearance controls included, still renders.
    for (const text of [
      'account section',
      'rules section',
      'api and mcp keys section',
      'metadata section',
    ]) {
      expect(screen.getByText(text, {selector: 'p'})).toBeInTheDocument();
    }
    const accent = container.querySelector('[role="group"][aria-labelledby="settings-accent"]');
    expect(accent).toHaveAccessibleName('Accent');
    expect(accent).toBeVisible();

    passwordAvailable = true;
    fireEvent.click(retry);
    expect(await security.findByText('password section')).toBeInTheDocument();
    expect(security.queryByRole('alert')).toBeNull();
  }, 20_000); // the legacy dialog mounts every section's toolbar at once (its MutationObserver costs ~1.5s in jsdom)
});
