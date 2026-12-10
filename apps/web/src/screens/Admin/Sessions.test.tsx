import { render, screen, fireEvent, waitFor, within } from '@solidjs/testing-library';
import { expect, it, vi } from 'vitest';
import { AdminSessions } from './Sessions.tsx';
import { adminRequest } from './shell/adminApi.ts';
import { renderInShell } from './shell/testkit.tsx';
vi.mock('./shell/adminApi.ts', () => ({ adminRequest: vi.fn() }));
it('revokes only previewed handles and clears preview when filters change', async () => {
  const listing = { sessions: [{ handle: 'opaque', accountId: 'a', username: 'user@example.org', lastSeen: 'today', clientType: 'browser', userAgent: 'Browser', ip: '192.0.2.1' }], truncated: false };
  vi.mocked(adminRequest).mockResolvedValue({ data: listing, status: 200, etag: null });
  render(() => <AdminSessions />);
  fireEvent.click(screen.getByRole('button', { name: 'Preview session revocation' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Revoke these sessions' }));
  await waitFor(() => expect(adminRequest).toHaveBeenCalledWith('/sessions/revoke', { method: 'POST', body: { filter: {}, dryRun: false, handles: ['opaque'] } }));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Revoke these sessions' })).toBeNull());
  await waitFor(() => expect(screen.getByRole('button', { name: 'Preview session revocation' })).not.toBeDisabled());
  fireEvent.click(screen.getByRole('button', { name: 'Preview session revocation' }));
  await screen.findByRole('button', { name: 'Revoke these sessions' });
  fireEvent.input(screen.getByLabelText('Domain filter'), { target: { value: 'other.org' } });
  expect(screen.queryByRole('button', { name: 'Revoke these sessions' })).toBeNull();
});

it('filters displayed metadata and revokes only a confirmed row handle', async () => {
  const listing = { sessions: [{ handle: 'one', accountId: 'a', username: 'alice@example.org', lastSeen: 'today', clientType: 'browser', userAgent: 'Firefox', ip: '192.0.2.1' }, { handle: 'two', accountId: 'b', username: 'bob@other.org', lastSeen: 'today', clientType: 'native', userAgent: 'Desktop', ip: '192.0.2.2' }], truncated: false };
  vi.mocked(adminRequest).mockResolvedValue({ data: listing, status: 200, etag: null });
  render(() => <AdminSessions />);
  await screen.findByText('alice@example.org');
  expect(screen.getByRole('table', { name: 'Mailbox sessions' })).toBeInTheDocument();
  fireEvent.input(screen.getByLabelText('Domain filter'), { target: { value: 'example.org' } });
  expect(screen.queryByText('bob@other.org')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Revoke session for alice@example.org' }));
  expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /^Revoke session$/ }));
  await waitFor(() => expect(adminRequest).toHaveBeenCalledWith('/sessions/revoke', { method: 'POST', body: { filter: { handle: 'one' }, dryRun: false, handles: ['one'] } }));
});
it('reports partial selected revocations and stops after fresh-proof refusal',async()=>{
 const rows=['one','two','three'].map(handle=>({handle,accountId:'a',username:'alice@example.org',lastSeen:'today',clientType:'browser',userAgent:handle,ip:'192.0.2.1'}));
 const listing={data:{sessions:rows,truncated:false},status:200,etag:null};
 vi.mocked(adminRequest).mockReset().mockResolvedValue(listing).mockResolvedValueOnce(listing).mockResolvedValueOnce({data:{revoked:1},status:200,etag:null}).mockRejectedValueOnce({status:403});
 render(()=><AdminSessions/>);await screen.findByText('one');
 fireEvent.click(screen.getByRole('checkbox',{name:'Select all visible sessions'}));fireEvent.click(screen.getByRole('button',{name:/Revoke selected sessions/}));
 expect(screen.getByRole('alertdialog')).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Confirm selected revocations'}));
 expect(await screen.findByRole('alert')).toHaveTextContent(/Revoked:.*1.*Could not confirm:.*1.*Not attempted:.*1/);
 const writes=vi.mocked(adminRequest).mock.calls.filter(([path])=>path==='/sessions/revoke');
 expect(writes.map(([,init])=>(init?.body as {handles:string[]}).handles)).toEqual([['one'],['two']]);
});

it('names the origin of a linked mailbox session, its device and a link to the origin account', async () => {
  const listing = { sessions: [
    { handle: 'l1', accountId: 'acct-bob', username: 'bob@other.test', lastSeen: 'today', clientType: 'linked', userAgent: 'Firefox', ip: '192.0.2.1', linkKind: 'linked', originEmail: 'alice@example.test', originAccountId: 'acct-alice', originDeviceLabel: 'Firefox on Windows', targetEmail: 'bob@other.test', originRemoved: false },
    { handle: 'l2', accountId: 'acct-bob', username: 'bob@other.test', lastSeen: 'today', clientType: 'linked', userAgent: 'Firefox', ip: '192.0.2.2', linkKind: 'linked', originEmail: 'c***@example.test', originRemoved: false },
    { handle: 'l3', accountId: 'acct-bob', username: 'bob@other.test', lastSeen: 'today', clientType: 'linked', userAgent: 'Firefox', ip: '192.0.2.3', linkKind: 'linked', originRemoved: true },
    { handle: 'l4', accountId: 'acct-bob', username: 'bob@other.test', lastSeen: 'today', clientType: 'linked', userAgent: 'Firefox', ip: '192.0.2.4', linkKind: 'linked', originRestricted: true, originRemoved: false },
    { handle: 'l5', accountId: 'acct-bob', username: 'bob@other.test', lastSeen: 'today', clientType: 'linked', userAgent: 'Firefox', ip: '192.0.2.5', linkKind: 'linked' },
    { handle: 'p1', accountId: 'acct-bob', username: 'bob@other.test', lastSeen: 'today', clientType: 'browser', userAgent: 'Chrome', ip: '192.0.2.6' },
  ], truncated: false };
  vi.mocked(adminRequest).mockReset().mockResolvedValue({ data: listing, status: 200, etag: null });
  render(() => <AdminSessions />);
  await screen.findByText('Linked mailbox access · from alice@example.test');
  expect(screen.getByText('Origin session: Firefox on Windows')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Open origin account' }).getAttribute('href')).toContain('#/users/acct-alice');
  expect(screen.getByText('Linked mailbox access · from c***@example.test')).toBeInTheDocument();
  expect(screen.getByText('Linked mailbox access · origin account removed')).toBeInTheDocument();
  expect(screen.getByText(/origin not shown/)).toBeInTheDocument();
  expect(screen.getAllByRole('link', { name: 'Open origin account' })).toHaveLength(1);
  expect(screen.getAllByTestId('linked-origin')).toHaveLength(5);
  fireEvent.input(screen.getByRole('searchbox', { name: 'Search account, device or IP' }), { target: { value: 'windows' } });
  await waitFor(() => expect(screen.getAllByTestId('linked-origin')).toHaveLength(1));
});

it('embeds the sessions of one account with the account fixed and no filter fields', async () => {
  vi.mocked(adminRequest).mockReset().mockResolvedValue({ data: { sessions: [], truncated: false }, status: 200, etag: null });
  render(() => <AdminSessions accountId="acct bob" />);
  await waitFor(() => expect(adminRequest).toHaveBeenCalledWith('/sessions?accountId=acct%20bob'));
  expect(screen.queryByLabelText('Domain filter')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Preview session revocation' }));
  await waitFor(() => expect(adminRequest).toHaveBeenCalledWith('/sessions/revoke', { method: 'POST', body: { filter: { accountId: 'acct bob' }, dryRun: true } }));
});

const sessionRow = {
  handle: 'session-one', accountId: 'target/id', username: 'mailbox@example.org', lastSeen: 'today',
  clientType: 'linked', userAgent: 'Browser', ip: '192.0.2.1', linkKind: 'linked',
  originEmail: 'origin@example.org', originAccountId: 'origin-account',
};
const result = (data: unknown, etag: string | null = null) => ({ data, etag, status: 200 });

it.each([60, 0])('confirms the row IP for a duration of %s minutes (0 is permanent)', async (minutes) => {
  const request = vi.mocked(adminRequest).mockReset().mockResolvedValue(result({ sessions: [sessionRow], truncated: false }));
  render(() => <AdminSessions />);
  fireEvent.click(await screen.findByRole('button', { name: 'Block IP 192.0.2.1' }));
  let dialog = screen.getByRole('alertdialog');
  expect(dialog).toHaveTextContent('across all domains');
  expect(within(dialog).getByLabelText('Block duration')).toHaveValue('60');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  expect(request.mock.calls.some(([path]) => path === '/bans')).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: 'Block IP 192.0.2.1' }));
  dialog = screen.getByRole('alertdialog');
  fireEvent.change(within(dialog).getByLabelText('Block duration'), { target: { value: String(minutes) } });
  fireEvent.input(within(dialog).getByLabelText('Reason'), { target: { value: 'Shared proxy abuse' } });
  const started = Date.now();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Ban IP' }));
  await screen.findByText('IP 192.0.2.1 blocked.');
  const writes = request.mock.calls.filter(([path]) => path === '/bans');
  expect(writes).toHaveLength(1);
  const body = writes[0]?.[1]?.body as { ip: string; reason: string; expiresAt: string | null };
  expect(body).toMatchObject({ ip: sessionRow.ip, reason: 'Shared proxy abuse' });
  if (minutes === 0) expect(body.expiresAt).toBeNull();
  else {
    expect(Date.parse(body.expiresAt!)).toBeGreaterThanOrEqual(started + minutes * 60_000);
    expect(Date.parse(body.expiresAt!)).toBeLessThanOrEqual(Date.now() + minutes * 60_000);
  }
});

it('confirms the verified directory account and applies only its pinned revision', async () => {
  const userPath = '/users/target%2Fid/lifecycle';
  const request = vi.mocked(adminRequest).mockReset().mockImplementation(async (path, init) => path === userPath
    ? result({ directoryAddress: 'verified@example.org', status: init?.method === 'PUT' ? 'disabled' : 'active' }, '"read-v1"')
    : result({ sessions: init?.method ? [] : [sessionRow], truncated: false }));
  const reload = vi.fn(async () => undefined);
  render(() => <AdminSessions accountId={sessionRow.accountId} onAccountBlocked={reload} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Block login for mailbox@example.org' }));
  const dialog = await screen.findByRole('alertdialog');
  expect(dialog).toHaveAccessibleName('Block sign-ins for verified@example.org?');
  expect(request.mock.calls.filter(([, init]) => init?.method === 'PUT')).toHaveLength(0);
  fireEvent.click(within(dialog).getByRole('button', { name: 'Block login' }));
  await screen.findByText('Mailwoman sign-ins blocked for verified@example.org.');
  expect(request).toHaveBeenCalledWith(userPath, { method: 'PUT', ifMatch: '"read-v1"', body: { disabled: true } });
  expect(request.mock.calls.some(([path]) => path.includes('origin-account'))).toBe(false);
  await waitFor(() => expect(reload).toHaveBeenCalledOnce());
});

it.each([
  { unscopedCapabilities: ['sessions.read'] },
  { unscopedCapabilities: undefined },
])('keeps IP blocks hidden without a global ban grant (%j)', async ({ unscopedCapabilities }) => {
  vi.mocked(adminRequest).mockReset().mockResolvedValue(result({ sessions: [sessionRow], truncated: false }));
  renderInShell(() => <AdminSessions />, { loadMe: async () => ({ kind: 'listed', me: {
    username: 'helpdesk', displayName: null, roles: [], domainScope: null, totpEnrolled: false,
    capabilities: ['sessions.read', 'sessions.revoke', 'bans.write', 'users.read'],
    ...(unscopedCapabilities ? { unscopedCapabilities } : {}),
  } }) });
  await screen.findByRole('button', { name: 'Revoke session for mailbox@example.org' });
  expect(screen.queryByRole('button', { name: 'Block IP 192.0.2.1' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Block login for mailbox@example.org' })).toBeNull();
});

it('allows exactly a global IP ban grant independently from session revocation', async () => {
  vi.mocked(adminRequest).mockReset().mockResolvedValue(result({ sessions: [sessionRow], truncated: false }));
  renderInShell(() => <AdminSessions />, { loadMe: async () => ({ kind: 'listed', me: {
    username: 'operator', displayName: null, roles: [], domainScope: null, totpEnrolled: false,
    capabilities: ['sessions.read', 'bans.write'], unscopedCapabilities: ['bans.write'],
  } }) });
  expect(await screen.findByRole('button', { name: 'Block IP 192.0.2.1' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Revoke session for mailbox@example.org' })).toBeDisabled();
});
