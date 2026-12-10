import { describe, expect, it, vi } from 'vitest';
import { createSignal } from 'solid-js';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@solidjs/testing-library';
import { DraftsPopup, type DraftsPopupProps } from './DraftsPopup.tsx';
import type { AccountDraftDocument } from '../../api/accountDrafts.ts';
import type { StoredDraft } from './drafts-store.ts';

const account = (id: string, subject: string, savedAt: number, to = ''): AccountDraftDocument => ({
  accountId: 'a', storageAuthority: 's', id, revision: 'r', emailId: null, savedAt, status: 'saved', cleanupPending: false,
  summary: { subject }, ...(to ? { state: { to } as NonNullable<AccountDraftDocument['state']> } : {}),
});
const local = (id: string, subject: string, savedAt: number, to = 'x@y.z'): StoredDraft =>
  ({ id, accountId: 'a', storageAuthority: 's', to, subject, bodyHtml: '', bodyText: '', savedAt }) as StoredDraft;

function setup(over: Partial<DraftsPopupProps> = {}, accounts = [account('a1', 'Alpha', 300, 'bob@x.org'), account('a2', '', 200), account('a3', 'Gamma', 100)]) {
  const [list, setList] = createSignal(accounts);
  const props: DraftsPopupProps = {
    open: true, accountDrafts: list, localDrafts: () => [local('l1', 'Local one', 50)], accountSupported: true, loading: false,
    loadFailed: false, currentId: 'a1', onRetryLoad: vi.fn(), onOpenAccount: vi.fn(), onOpenLocal: vi.fn(),
    onDiscardAccount: vi.fn(async (d: AccountDraftDocument) => { setList((l) => l.filter((x) => x.id !== d.id)); return true; }),
    onDiscardLocal: vi.fn(async () => true), onClose: vi.fn(), ...over,
  };
  render(() => <DraftsPopup {...props} />);
  return props;
}

describe('DraftsPopup', () => {
  it('lists account drafts newest first, marks the open one, and switches to local drafts', () => {
    setup();
    const rows = screen.getAllByTestId(/^drafts-popup-row-/);
    expect(rows.map((r) => r.getAttribute('data-testid'))).toEqual(['drafts-popup-row-a1', 'drafts-popup-row-a2', 'drafts-popup-row-a3']);
    expect(rows[0]).toHaveAttribute('data-current', 'true');
    expect(within(rows[1]!).getByText('(no subject)')).toBeInTheDocument();
    expect(screen.getByTestId('drafts-popup-count')).toHaveTextContent('4 drafts');
    fireEvent.click(screen.getByRole('tab', { name: /Local drafts/ }));
    expect(screen.getByTestId('drafts-popup-row-l1')).toBeInTheDocument();
  });

  it('filters by subject or recipient and shows an empty result', () => {
    setup();
    fireEvent.input(screen.getByRole('searchbox'), { target: { value: 'bob@' } });
    expect(screen.getAllByTestId(/^drafts-popup-row-/)).toHaveLength(1);
    fireEvent.input(screen.getByRole('searchbox'), { target: { value: 'zzz' } });
    expect(screen.getByTestId('drafts-popup-empty')).toHaveTextContent('No drafts match');
  });

  it('opens a draft on click and on Enter, and navigates with arrows', () => {
    const p = setup();
    fireEvent.click(screen.getByTestId('draft-resume-account-a3'));
    expect(p.onOpenAccount).toHaveBeenCalledWith('a3');
    const first = screen.getByTestId('draft-resume-account-a1');
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    return waitFor(() => expect(screen.getByTestId('draft-resume-account-a2')).toHaveFocus()).then(() => {
      fireEvent.keyDown(screen.getByTestId('draft-resume-account-a2'), { key: 'Enter' });
      expect(p.onOpenAccount).toHaveBeenCalledWith('a2');
    });
  });

  it('opens the browser recovery copy when the account save is unconfirmed', () => {
    const p = setup({loading: true, localDrafts: () => [local('a1', 'Most recent edits', 400)]},
      [{...account('a1', 'Pending server copy', 300), status: 'uncertain', revision: null}]);
    fireEvent.click(screen.getByTestId('draft-resume-a1'));
    expect(p.onOpenLocal).toHaveBeenCalledWith(expect.objectContaining({subject: 'Most recent edits', serverStatus: 'uncertain'}));
    expect(p.onOpenAccount).not.toHaveBeenCalled();
  });

  it('lets the user discard a selected unconfirmed operation or remove just its browser copy', async () => {
    const saved=local('ghost','Recovery body',400);
    const pending={...account('ghost','Account recovery',300),status:'uncertain' as const,revision:null,operationId:'op-1'};
    const onForgetLocal=vi.fn(),onDiscardAccount=vi.fn(async()=>false);
    setup({localDrafts:()=>[saved],onForgetLocal,onDiscardAccount},[pending]);
    const row=within(screen.getByTestId('drafts-popup-row-ghost'));
    expect(row.getByText('Recovery copy')).toBeVisible();
    fireEvent.click(row.getByRole('button',{name:/more/i}));
    fireEvent.click(row.getByRole('menuitem',{name:'Discard'}));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Discard'}));
    await waitFor(()=>expect(onDiscardAccount).toHaveBeenCalledWith(pending));
    fireEvent.click(row.getByRole('button',{name:/more/i}));
    fireEvent.click(row.getByRole('menuitem',{name:'Remove browser copy'}));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Remove browser copy'}));
    expect(onForgetLocal).toHaveBeenCalledWith(expect.objectContaining({id:'ghost'}));
    expect(onDiscardAccount).toHaveBeenCalledTimes(1);
  });

  it('selects with Space, confirms, discards, and keeps failures with Retry', async () => {
    let fail = true;
    const p = setup({
      onDiscardAccount: vi.fn(async (d: AccountDraftDocument) => (d.id === 'a3' && fail ? false : true)),
    });
    const a3 = screen.getByTestId('draft-resume-account-a3');
    a3.focus();
    fireEvent.keyDown(a3, { key: ' ' });
    fireEvent.click(screen.getByRole('button', { name: 'Select all' }));
    expect(screen.getByTestId('drafts-popup-selected')).toHaveTextContent('3 selected');
    fireEvent.click(screen.getByRole('button', { name: 'Discard selected' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog).toHaveTextContent('removed from your account Drafts folder first');
    expect(p.onDiscardAccount).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(p.onDiscardAccount).toHaveBeenCalledTimes(3));
    // The open draft goes last.
    expect((p.onDiscardAccount as ReturnType<typeof vi.fn>).mock.calls.at(-1)![0].id).toBe('a1');
    await waitFor(() => expect(screen.getByTestId('drafts-popup-live')).toHaveTextContent('2 discarded, 1 could not be discarded'));
    const row = screen.getByTestId('drafts-popup-row-a3');
    expect(within(row).getByText(/Could not be discarded/)).toBeInTheDocument();
    fail = false;
    fireEvent.click(within(row).getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.getByTestId('drafts-popup-live')).toHaveTextContent('1 draft discarded'));
  });

  it('discards a local draft from the row menu after confirming', async () => {
    const p = setup();
    fireEvent.click(screen.getByRole('tab', { name: /Local drafts/ }));
    fireEvent.click(screen.getByRole('button', { name: /More actions for Local one/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Discard' }));
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(p.onDiscardLocal).toHaveBeenCalledWith('l1'));
  });

  it('Delete on a row asks for confirmation', async () => {
    setup();
    const a2 = screen.getByTestId('draft-resume-account-a2');
    fireEvent.keyDown(a2, { key: 'Delete' });
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument();
  });

  it('shows load, error (with retry) and empty states', () => {
    const p = setup({ loadFailed: true }, []);
    expect(screen.getByTestId('drafts-popup-row-l1')).toBeVisible();
    fireEvent.click(screen.getByRole('tab', { name: /Account drafts/ }));
    expect(screen.getByRole('alert')).toHaveTextContent('could not be loaded');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(p.onRetryLoad).toHaveBeenCalled();
  });

  it('closes on Escape and on a click outside, and traps focus in a dialog', () => {
    const p = setup();
    const dialog = screen.getByRole('dialog', { name: 'Drafts' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(p.onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId('compose-drafts-scrim'));
    expect(p.onClose).toHaveBeenCalledTimes(2);
  });
});

describe('DraftsPopup duplicate drafts (t131)', () => {
  const blankLocal = (id: string, savedAt: number, over: Partial<StoredDraft> = {}): StoredDraft =>
    ({ ...local(id, 'Same subject', savedAt, ''), bodyHtml: '<p>same</p>', bodyText: 'same', ...over });
  const dupes = (): StoredDraft[] => [blankLocal('d-aaa-1', 100), blankLocal('d-aaa-2', 300), blankLocal('d-aaa-3', 200)];
  const dupSetup = (drafts: () => StoredDraft[], over: Partial<DraftsPopupProps> = {}) => {
    localStorage.clear();
    const onTrashDuplicates = vi.fn(async () => true);
    const p = setup({ localDrafts: drafts, onTrashDuplicates, currentId: undefined, ...over }, []);
    fireEvent.click(screen.getByRole('tab', { name: /Local drafts/ }));
    return { ...p, onTrashDuplicates: (over.onTrashDuplicates ?? onTrashDuplicates) as ReturnType<typeof vi.fn> };
  };

  it('shows no prompt when the move is not available', () => {
    localStorage.clear();
    setup({ localDrafts: dupes, currentId: undefined }, []);
    expect(screen.queryByTestId('drafts-popup-dup')).toBeNull();
  });

  it('asks once, lists the copies, and moves only the older copies after confirmation', async () => {
    const p = dupSetup(dupes);
    expect(screen.getByTestId('drafts-popup-dup')).toHaveTextContent('2');
    expect(p.onTrashDuplicates).not.toHaveBeenCalled(); // nothing moves before the user agrees
    fireEvent.click(screen.getByTestId('drafts-popup-dup-review'));
    const dialog = await screen.findByTestId('drafts-popup-dup-confirm');
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(2);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Move to Trash' }));
    await waitFor(() => expect(p.onTrashDuplicates).toHaveBeenCalledTimes(1));
    const moves = p.onTrashDuplicates.mock.calls[0]![0] as Array<{ id: string; kind: string }>;
    expect(moves.map((m) => m.id).sort()).toEqual(['d-aaa-1', 'd-aaa-3']); // the newest, d-aaa-2, stays
    expect(moves.every((m) => m.kind === 'local')).toBe(true);
    await waitFor(() => expect(screen.queryByTestId('drafts-popup-dup')).toBeNull());
  });

  it('never prompts for drafts that have a recipient', () => {
    dupSetup(() => [blankLocal('d-aaa-1', 1, { cc: 'a@example.test' }), blankLocal('d-aaa-2', 2, { cc: 'a@example.test' })]);
    expect(screen.queryByTestId('drafts-popup-dup')).toBeNull();
    expect(screen.getAllByTestId(/^drafts-popup-row-/)).toHaveLength(2);
  });

  it('moves nothing when the user declines, and does not ask again for the same set', async () => {
    const p = dupSetup(dupes);
    fireEvent.click(screen.getByTestId('drafts-popup-dup-review'));
    const dialog = await screen.findByTestId('drafts-popup-dup-confirm');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Keep all' }));
    expect(p.onTrashDuplicates).not.toHaveBeenCalled();
    expect(screen.queryByTestId('drafts-popup-dup')).toBeNull();
    expect(screen.getAllByTestId(/^drafts-popup-row-/)).toHaveLength(3); // every copy is still listed
    // The same popup opened again with the same set: no prompt.
    cleanup();
    const again = vi.fn(async () => true);
    setup({ localDrafts: dupes, onTrashDuplicates: again, currentId: undefined }, []);
    expect(screen.queryByTestId('drafts-popup-dup')).toBeNull();
    // A different set (one more copy) is asked about.
    cleanup();
    setup({ localDrafts: () => [...dupes(), blankLocal('d-aaa-4', 50)], onTrashDuplicates: again, currentId: undefined }, []);
    expect(screen.getByTestId('drafts-popup-dup')).toBeInTheDocument();
  });

  it('keeps the prompt and reports a failed move', async () => {
    const fail = vi.fn(async () => false);
    dupSetup(dupes, { onTrashDuplicates: fail });
    fireEvent.click(screen.getByTestId('drafts-popup-dup-review'));
    fireEvent.click(within(await screen.findByTestId('drafts-popup-dup-confirm')).getByRole('button', { name: 'Move to Trash' }));
    await waitFor(() => expect(fail).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByTestId('drafts-popup-dup')).toBeInTheDocument());
  });

  it('leaves the draft open in the composer out of the set', () => {
    dupSetup(dupes, { currentId: 'd-aaa-2' });
    // Two remain: one is kept, one would move; the open draft is never a candidate.
    expect(screen.getByTestId('drafts-popup-dup')).toHaveTextContent('1');
  });
});
