import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@solidjs/testing-library';
import { MessageList } from './MessageList.tsx';
import { makeClient, mkEmail } from './appHarness.tsx';
import { createAppState } from '../state/store.ts';
import { AppContext } from '../state/context.ts';
import { getKeymap } from '../keymap/index.ts';
import type { Email } from '../api/jmap-types.ts';

// t74: the list reports a plain activation and an explicit ask for a tab
// separately; the host (Mailbox) decides pane or tab by the reading pane.

const EMAILS: Email[] = ['a', 'b', 'c'].map((id) => mkEmail(id, { subject: `Subject ${id}` }));

async function mount(withTab = true, shortcutContext: NonNullable<NonNullable<Parameters<typeof MessageList>[0]>['shortcutContext']> = () => 'list') {
  getKeymap();
  const client = makeClient({ emails: EMAILS });
  const app = createAppState(client);
  const open = vi.fn<(id: string) => void>(), tab = vi.fn<(id: string) => void>();
  render(() => (
    <AppContext.Provider value={app}>
      {withTab ? <MessageList shortcutContext={shortcutContext} onOpenMessage={open} onOpenMessageTab={tab} /> : <MessageList onOpenMessage={open} />}
    </AppContext.Provider>
  ));
  await app.login({ username: 'me@example.org', password: 'p' });
  await waitFor(() => expect(app.messages().length).toBe(EMAILS.length));
  return { app, open, tab };
}

const row = (subject: string): HTMLElement =>
  [...document.querySelectorAll<HTMLElement>('.list__row')].find((el) => el.textContent?.includes(subject))!;

beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); localStorage.clear(); });

describe('MessageList open routing', () => {
  it('declines all row actions while the workspace retains an inactive list', async () => {
    let active = true;
    const { app, open, tab } = await mount(true, () => active ? 'list' : null);
    const trash = vi.spyOn(app, 'trashMessage').mockResolvedValue(undefined);
    const target = row('Subject a');
    target.focus();
    active = false;
    for (const action of ['next', 'previous', 'openInTab', 'trash']) {
      expect(getKeymap().run(action), action).toBe(false);
    }
    expect(open).not.toHaveBeenCalled();
    expect(tab).not.toHaveBeenCalled();
    expect(trash).not.toHaveBeenCalled();
    active = true;
    expect(getKeymap().run('trash')).toBe(true);
    expect(trash).toHaveBeenCalledWith(['a']);
  });

  it('routes mail actions to a focused row, preferring explicit multi-selection', async () => {
    const { app } = await mount();
    const read = vi.spyOn(app, 'markRead').mockResolvedValue(undefined);
    const archive = vi.spyOn(app, 'archiveMessage').mockResolvedValue(undefined);
    const spam = vi.spyOn(app, 'markSpam').mockResolvedValue(undefined);
    row('Subject c').focus();
    for (const action of ['markRead', 'markUnread', 'spam']) expect(getKeymap().run(action)).toBe(true);
    expect(read.mock.calls).toEqual([[['c'], true], [['c'], false]]);
    expect(spam).toHaveBeenCalledWith(['c']);
    app.setSelection(['a', 'b']);
    expect(getKeymap().run('archive')).toBe(true);
    expect(archive).toHaveBeenCalledWith(['a', 'b']);
  });

  it('navigates from the active reader only and never acts on a covered row', async () => {
    let reader = { readerId: 'b', tab: true };
    const { app, open, tab } = await mount(true, () => reader);
    const trash = vi.spyOn(app, 'trashMessage').mockResolvedValue(undefined);
    const target = row('Subject a');
    target.focus();
    target.closest<HTMLElement>('.list')!.hidden = true;
    expect(getKeymap().run('trash')).toBe(false);
    expect(getKeymap().run('openInTab')).toBe(false);
    expect(trash).not.toHaveBeenCalled();
    expect(getKeymap().run('next')).toBe(true);
    expect(tab.mock.calls).toEqual([['c']]);
    expect(open).not.toHaveBeenCalled();
    reader = { readerId: 'b', tab: false };
    expect(getKeymap().run('previous')).toBe(true);
    expect(open.mock.calls).toEqual([['a']]);
    reader = { readerId: 'missing', tab: true };
    expect(getKeymap().run('next')).toBe(false);
    expect(tab).toHaveBeenCalledTimes(1);
  });

  it('a click activates once; the double-click that follows asks for a tab once', async () => {
    const { open, tab } = await mount();
    fireEvent.click(row('Subject b'), { detail: 1 });
    fireEvent.click(row('Subject b'), { detail: 2 });
    fireEvent.dblClick(row('Subject b'), { detail: 2 });
    expect(open.mock.calls).toEqual([['b']]);
    expect(tab.mock.calls).toEqual([['b']]);
  });

  it('Ctrl+click and Shift+click select without opening, and a Ctrl+double-click opens no tab', async () => {
    const { app, open, tab } = await mount();
    fireEvent.click(row('Subject a'), { ctrlKey: true, detail: 1 });
    fireEvent.click(row('Subject a'), { ctrlKey: true, detail: 2 });
    fireEvent.dblClick(row('Subject a'), { ctrlKey: true });
    fireEvent.click(row('Subject c'), { shiftKey: true, detail: 1 });
    expect(open).not.toHaveBeenCalled();
    expect(tab).not.toHaveBeenCalled();
    expect(app.selectedIds().size).toBe(3);
  });

  it('Enter activates the focused row; Shift+Enter opens it in a tab', async () => {
    const { open, tab } = await mount();
    const target = row('Subject c');
    target.focus();
    // A button's Enter is a click with detail 0.
    fireEvent.click(target, { detail: 0 });
    expect(open.mock.calls).toEqual([['c']]);
    const event = new KeyboardEvent('keydown', { key: 'Enter', shiftKey: true, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    expect(tab.mock.calls).toEqual([['c']]);
    // Handled, so the button's own Shift+Enter click (a range select) does not run.
    expect(event.defaultPrevented).toBe(true);
  });

  it('without a tab handler the explicit ask falls back to the activation', async () => {
    const { open } = await mount(false);
    fireEvent.dblClick(row('Subject a'));
    expect(open.mock.calls).toEqual([['a']]);
  });
});
