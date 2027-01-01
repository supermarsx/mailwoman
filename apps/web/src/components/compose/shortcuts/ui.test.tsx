// The shortcut layer's own surfaces: the help dialog (its rows against the
// hand-written fixture, on both platform families), the find and replace bar,
// the layer that mounts them, and the composer host with its root key handler.
import { cleanup, fireEvent, render, screen, waitFor, within } from '@solidjs/testing-library';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ComposeShortcutLayer, type ShortcutLayerApi } from './ComposeShortcutLayer.tsx';
import { ComposeShortcutsHelp, switchedOffGates } from './ComposeShortcutsHelp.tsx';
import { autoformatFamilies, bodyKeymap, composerKeymap } from './features.ts';
import { FindReplaceBar, type FindEngine } from './FindReplaceBar.tsx';
import { composeKeys, createComposeShortcutHost, inModalSurface } from './host.ts';
import { HELP_FIXTURE } from './registry.fixture.ts';

vi.mock('../../../api/settings.ts', async (importOriginal) => ({ ...(await importOriginal<typeof import('../../../api/settings.ts')>()), settings: () => ({}), loadSettings: vi.fn(async () => undefined) }));

afterEach(() => { cleanup(); document.body.replaceChildren(); });

const FAMILY_TITLES = { character: 'Character formatting', paragraph: 'Paragraphs and structure', editing: 'Insert, clipboard and editing', composer: 'Composer' } as const;

describe('shortcuts help', () => {
  for (const apple of [false, true]) {
    it(`lists exactly the hand-written rows (${apple ? 'Apple platforms' : 'Windows and Linux'})`, () => {
      render(() => <ComposeShortcutsHelp onClose={() => undefined} apple={apple} />);
      const dialog = screen.getByRole('dialog', { name: 'Keyboard shortcuts' });
      for (const family of Object.keys(HELP_FIXTURE) as (keyof typeof HELP_FIXTURE)[]) {
        const table = within(dialog).getByRole('table', { name: FAMILY_TITLES[family] });
        const actual = Array.from(table.querySelectorAll('tbody tr')).map((row) => [
          row.querySelector('th')!.textContent,
          Array.from(row.querySelectorAll('kbd')).map((key) => key.textContent),
          row.querySelector('td')!.textContent,
        ]);
        const expected = HELP_FIXTURE[family].map(([, label, win, mac]) => {
          const keys = [...(apple ? mac : win)];
          return [label, keys, keys.length === 0 ? 'No key' : keys.join('')];
        });
        expect(actual).toEqual(expected);
      }
      expect(dialog.querySelectorAll('table')).toHaveLength(4);
      expect(within(dialog).getByText(/Ctrl\+Alt \(AltGr\) plus a key types a character/)).toBeInTheDocument();
    });
  }

  it('filters by name and by key, and says when nothing matches', () => {
    render(() => <ComposeShortcutsHelp onClose={() => undefined} apple={false} />);
    const filter = screen.getByRole('searchbox', { name: 'Filter shortcuts' });
    fireEvent.input(filter, { target: { value: 'indent' } });
    expect(Array.from(document.querySelectorAll('tbody th')).map((cell) => cell.textContent)).toEqual(['Increase indent', 'Decrease indent']);
    fireEvent.input(filter, { target: { value: 'ctrl+shift+8' } });
    expect(Array.from(document.querySelectorAll('tbody th')).map((cell) => cell.textContent)).toEqual(['Bulleted list']);
    fireEvent.input(filter, { target: { value: 'zzz' } });
    expect(screen.getByText('No shortcut matches.')).toBeInTheDocument();
  });

  it('names each switched-off feature that silences keys, links to Settings, and closes on Esc', () => {
    const onClose = vi.fn();
    const onOpenSettings = vi.fn();
    const featureOn = (id: string): boolean => id !== 'options.sendShortcut' && id !== 'format.lists';
    expect(switchedOffGates(featureOn).sort()).toEqual(['format.lists', 'options.sendShortcut']);
    render(() => <ComposeShortcutsHelp onClose={onClose} apple={false} featureOn={featureOn} onOpenSettings={onOpenSettings} />);
    expect(screen.getByText('Switched off in Composer features: Send with Ctrl+Enter')).toBeInTheDocument();
    expect(screen.getByText('Switched off in Composer features: Bulleted and numbered lists')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Composer features in Settings' }));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('find and replace bar', () => {
  function engine(): FindEngine & { calls: string[] } {
    const calls: string[] = [];
    return {
      calls,
      count: (needle, matchCase) => (needle === 'cat' ? (matchCase ? 1 : 3) : 0),
      find: (needle, direction, matchCase) => { calls.push(`find:${needle}:${direction}:${matchCase}`); return true; },
      replace: (needle, replacement, all, matchCase) => { calls.push(`replace:${needle}:${replacement}:${all}:${matchCase}`); return true; },
    };
  }

  it('is a labelled search region; Enter and F3 step, Esc closes', () => {
    const found = engine();
    const onClose = vi.fn();
    render(() => <FindReplaceBar engine={found} onClose={onClose} apple={false} />);
    const bar = screen.getByRole('search', { name: 'Find and replace' });
    const needle = within(bar).getByRole('searchbox', { name: 'Find text' });
    expect(needle).toHaveFocus();
    fireEvent.input(needle, { target: { value: 'cat' } });
    expect(screen.getByTestId('compose-find-count')).toHaveTextContent('3 matches');
    expect(screen.getByTestId('compose-find-count')).toHaveAttribute('aria-live', 'polite');
    fireEvent.keyDown(needle, { key: 'Enter', code: 'Enter' });
    fireEvent.keyDown(needle, { key: 'Enter', code: 'Enter', shiftKey: true });
    fireEvent.keyDown(needle, { key: 'F3', code: 'F3' });
    fireEvent.keyDown(needle, { key: 'F3', code: 'F3', shiftKey: true });
    expect(found.calls).toEqual(['find:cat:1:false', 'find:cat:-1:false', 'find:cat:1:false', 'find:cat:-1:false']);
    fireEvent.click(within(bar).getByRole('checkbox', { name: 'Match case' }));
    expect(screen.getByTestId('compose-find-count')).toHaveTextContent('1 matches');
    // A key during composition is not a command.
    fireEvent.keyDown(needle, { key: 'Enter', code: 'Enter', isComposing: true });
    expect(found.calls).toHaveLength(4);
    fireEvent.keyDown(needle, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('replaces the selected match or all of them', () => {
    const found = engine();
    render(() => <FindReplaceBar engine={found} onClose={() => undefined} apple={false} />);
    fireEvent.input(screen.getByRole('searchbox', { name: 'Find text' }), { target: { value: 'cat' } });
    const replacement = screen.getByRole('textbox', { name: 'Replace with' });
    fireEvent.input(replacement, { target: { value: 'dog' } });
    expect(fireEvent.keyDown(replacement, { key: 'Enter', code: 'Enter', ctrlKey: true })).toBe(false);
    expect(fireEvent.keyDown(replacement, { key: 'Enter', code: 'Enter', metaKey: true })).toBe(false);
    expect(found.calls).toEqual([]);
    fireEvent.keyDown(replacement, { key: 'Enter', code: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'Replace all matches' }));
    expect(found.calls).toEqual(['replace:cat:dog:false:false', 'replace:cat:dog:true:false']);
    expect(screen.getByRole('button', { name: 'Previous match' })).toBeEnabled();
  });
});

describe('the layer an editor mounts', () => {
  it('opens the bar and the dialog on request, reports to a polite status line, and returns focus to the body', async () => {
    let api!: ShortcutLayerApi;
    const focusBody = vi.fn();
    const requestLink = vi.fn();
    const openFontDialog = vi.fn();
    const found: FindEngine = { count: () => 0, find: () => false, replace: () => false };
    render(() => <ComposeShortcutLayer engine={found} focusBody={focusBody} requestLink={requestLink} openFontDialog={openFontDialog} register={(made) => { api = made; }} apple={false} />);
    expect(screen.queryByRole('search')).toBeNull();
    const status = screen.getByTestId('compose-shortcut-status');
    expect(status).toHaveAttribute('role', 'status');
    api.ui.report('Extra spaces removed: 3');
    expect(status).toHaveTextContent('Extra spaces removed: 3');
    api.ui.requestLink({ selectedText: 'x' });
    api.ui.openFontDialog();
    expect(requestLink).toHaveBeenCalledWith({ selectedText: 'x' });
    expect(openFontDialog).toHaveBeenCalledTimes(1);
    expect(api.ui.dateTimeText()).toMatch(/\d{4}/);
    api.ui.openFindReplace();
    const bar = await screen.findByRole('search', { name: 'Find and replace' });
    fireEvent.keyDown(within(bar).getByRole('searchbox'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('search')).toBeNull());
    expect(focusBody).toHaveBeenCalledTimes(1);
    api.openShortcutsHelp();
    const dialog = await screen.findByRole('dialog', { name: 'Keyboard shortcuts' });
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(focusBody).toHaveBeenCalledTimes(2);
  });
});

describe('composer host and the root key handler', () => {
  function composer() {
    const root = document.createElement('div');
    root.innerHTML = '<form><input id="to"><input id="subject"><div id="ribbon"><button id="tab">Message</button></div><textarea id="body"></textarea><div id="status" tabindex="0"></div><div role="menu"><button id="item">Item</button></div></form>';
    document.body.append(root);
    const form = root.querySelector('form')!;
    const submit = vi.fn((event: Event) => event.preventDefault());
    form.addEventListener('submit', submit);
    const calls: string[] = [];
    let busy = false;
    const host = createComposeShortcutHost({
      form: () => form,
      busy: () => busy,
      saveDraft: () => calls.push('save'),
      openShortcutsHelp: () => calls.push('help'),
      panes: () => ({ recipients: root.querySelector<HTMLElement>('#to'), subject: root.querySelector<HTMLElement>('#subject'), ribbon: root.querySelector<HTMLElement>('#ribbon'), body: root.querySelector<HTMLElement>('#body'), attachments: null, status: root.querySelector<HTMLElement>('#status') }),
    });
    const sendOn = { value: false };
    const handler = composeKeys({ host: () => host, featureOn: (id) => id !== 'options.sendShortcut' || sendOn.value });
    const handlerWithSend = composeKeys({ host: () => host, featureOn: () => true });
    root.addEventListener('keydown', (event) => { (sendOn.value ? handlerWithSend : handler)(event); });
    const key = (target: string, init: KeyboardEventInit): KeyboardEvent => {
      const event = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
      root.querySelector(target)!.dispatchEvent(event);
      return event;
    };
    return { root, key, calls, submit, host, setBusy: (value: boolean) => { busy = value; }, sendOn };
  }

  it('F6 and Shift+F6 cycle the panes that exist, in order, from any field', () => {
    const { root, key } = composer();
    root.querySelector<HTMLElement>('#to')!.focus();
    const visited: string[] = [];
    for (let step = 0; step < 6; step += 1) {
      expect(key(`#${document.activeElement!.id}`, { key: 'F6', code: 'F6' }).defaultPrevented).toBe(true);
      visited.push(document.activeElement!.id);
    }
    // The ribbon pane focuses its first control; the missing attachments pane is skipped.
    expect(visited).toEqual(['subject', 'tab', 'body', 'status', 'to', 'subject']);
    key('#subject', { key: 'F6', code: 'F6', shiftKey: true });
    expect(document.activeElement!.id).toBe('to');
    key('#to', { key: 'F6', code: 'F6', shiftKey: true });
    expect(document.activeElement!.id).toBe('status');
  });

  it('Ctrl+S saves and Ctrl+/ opens help from the subject; Ctrl+Enter does nothing until its switch is on', () => {
    const { key, calls, submit, sendOn, setBusy } = composer();
    expect(key('#subject', { key: 's', code: 'KeyS', ctrlKey: true }).defaultPrevented).toBe(true);
    expect(key('#subject', { key: '/', code: 'Slash', ctrlKey: true }).defaultPrevented).toBe(true);
    expect(calls).toEqual(['save', 'help']);
    const off = key('#subject', { key: 'Enter', code: 'Enter', ctrlKey: true });
    expect(off.defaultPrevented).toBe(false);
    expect(submit).not.toHaveBeenCalled();
    sendOn.value = true;
    setBusy(true);
    expect(key('#subject', { key: 'Enter', code: 'Enter', ctrlKey: true }).defaultPrevented).toBe(false);
    expect(submit).not.toHaveBeenCalled();
    setBusy(false);
    expect(key('#subject', { key: 'Enter', code: 'Enter', ctrlKey: true }).defaultPrevented).toBe(true);
    expect(submit).toHaveBeenCalledTimes(1);
    // Plain Enter and Shift+Enter are never taken.
    expect(key('#subject', { key: 'Enter', code: 'Enter' }).defaultPrevented).toBe(false);
    expect(key('#subject', { key: 'Enter', code: 'Enter', shiftKey: true }).defaultPrevented).toBe(false);
  });

  it('a key from a menu or a dialog, or one a body listener handled, is skipped', () => {
    const { root, key, calls } = composer();
    expect(key('#item', { key: 's', code: 'KeyS', ctrlKey: true }).defaultPrevented).toBe(false);
    expect(inModalSurface(root.querySelector('#item'))).toBe(true);
    expect(inModalSurface(root.querySelector('#subject'))).toBe(false);
    const handled = new KeyboardEvent('keydown', { key: 's', code: 'KeyS', ctrlKey: true, bubbles: true, cancelable: true });
    handled.preventDefault();
    root.querySelector('#body')!.dispatchEvent(handled);
    expect(calls).toEqual([]);
  });
});

describe('feature switches', () => {
  it('maps the autoformat families and builds the chord tables from a settings reader', () => {
    const off = new Set(['format.autoformatTypography', 'options.sendShortcut', 'format.lists']);
    const featureOn = (id: string): boolean => !off.has(id);
    expect(autoformatFamilies(featureOn)).toEqual({ inline: true, blocks: true, links: true, typography: false, strike: true, lists: false, rule: true });
    const body = bodyKeymap('rich', featureOn, undefined, false);
    expect(body.bindings.has('c:SM:Digit8')).toBe(false);
    expect(body.bindings.has('k:M:Enter')).toBe(false);
    expect(body.bindings.has('k:M:b')).toBe(true);
    expect([...composerKeymap(featureOn, undefined, false).bindings.keys()].sort()).toEqual(['k::F6', 'k:M:/', 'k:M:s', 'k:S:F6', 'k:SM:/']);
  });
});
