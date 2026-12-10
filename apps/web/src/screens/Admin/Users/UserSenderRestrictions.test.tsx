import { fireEvent, render, screen, waitFor, within } from '@solidjs/testing-library';
import { beforeEach, expect, it, vi } from 'vitest';
import { previewSenderPolicy, readSenderPolicy, saveSenderPolicy } from '../../../api/admin/senderRestrictions.ts';
import { AdminProblemError } from '../shell/adminApi.ts';
import { UserSenderRestrictions } from './UserSenderRestrictions.tsx';

vi.mock('../../../api/admin/senderRestrictions.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../../api/admin/senderRestrictions.ts')>(),
  readSenderPolicy: vi.fn(),
  saveSenderPolicy: vi.fn(),
  previewSenderPolicy: vi.fn(),
}));

const accountId = 'mailbox/1';
const mailbox = 'billing.team@example.org';
const scope = { value: null, etag: '"empty"', effective: { value: {}, source: 'default', locked: false } };

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(readSenderPolicy).mockResolvedValue(scope);
  vi.mocked(saveSenderPolicy).mockResolvedValue(undefined);
  vi.mocked(previewSenderPolicy).mockResolvedValue(true);
});

async function open() {
  render(() => <UserSenderRestrictions accountId={accountId} label={mailbox} />);
  return screen.findByLabelText('Mailbox policy');
}

it('builds exact, domain, plus-tag, and shared alias rules and sends only a confirmed change', async () => {
  const select = await open();
  expect(select).toHaveValue('inherit');
  fireEvent.change(select, { target: { value: 'restrict' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add this mailbox address' }));
  fireEvent.click(screen.getByRole('button', { name: 'Add this mailbox domain' }));
  fireEvent.click(screen.getByRole('button', { name: 'Add this mailbox’s plus tags' }));
  fireEvent.input(screen.getByLabelText('Email address', { exact: true }), { target: { value: 'shared@example.net' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add rule' }));

  const plus = String.raw`billing\.team\+[^@\s]+@example\.org`;
  expect(screen.getByLabelText('Regular expressions')).toHaveValue(plus);
  expect(screen.getByLabelText('Exact email addresses')).toHaveValue(`${mailbox}\nshared@example.net`);
  expect(screen.getByLabelText('Exact domains')).toHaveValue('example.org');
  fireEvent.input(screen.getByLabelText('Sample From address'), { target: { value: 'billing.team+sale@example.org' } });
  await screen.findByText('Matches the proposed restrictions.');
  const rules = { addresses: [mailbox, 'shared@example.net'], domains: ['example.org'], patterns: [plus] };
  expect(previewSenderPolicy).toHaveBeenCalledWith(accountId, 'billing.team+sale@example.org', rules, expect.any(AbortSignal));
  expect(saveSenderPolicy).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: 'Review and save' }));
  const dialog = screen.getByRole('alertdialog');
  expect(dialog).toHaveTextContent(mailbox);
  expect(saveSenderPolicy).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(saveSenderPolicy).toHaveBeenCalledWith(accountId, rules, '"empty"'));
});

it('shows locked effective rules and leaves editing disabled', async () => {
  vi.mocked(readSenderPolicy).mockResolvedValue({
    ...scope, effective: { value: { domains: ['example.net'] }, source: 'domain', locked: true },
  });
  const select = await open();
  expect(select).toBeDisabled();
  expect(screen.getByText('Domain policy')).toBeVisible();
  expect(screen.getByText('example.net')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Review and save' })).toBeDisabled();
});

it('explains proxy scope instead of rendering a per-user editor', async () => {
  vi.mocked(readSenderPolicy).mockRejectedValue(new AdminProblemError(409, {code:'senderPolicyNeedsNativeAccount'}, null));
  render(() => <UserSenderRestrictions accountId={accountId} label={mailbox} />);
  await screen.findByText(/This mailbox uses a proxy account/);
  expect(screen.queryByLabelText('Mailbox policy')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
});

it('separates inheriting policy from an explicit upstream-only override', async () => {
  const select = await open();
  fireEvent.change(select, { target: { value: 'upstream' } });
  fireEvent.click(screen.getByRole('button', { name: 'Review and save' }));
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(saveSenderPolicy).toHaveBeenCalledWith(accountId, {}, '"empty"'));
});
