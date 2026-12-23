import { fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
import { expect, it, vi } from 'vitest';
import { adminRequest } from '../shell/adminApi.ts';
import { DomainLoginTest } from './DomainLoginTest.tsx';
import { holding, renderInShell } from '../shell/testkit.tsx';
import { sectionPath } from '../shell/router.ts';

vi.mock('../shell/adminApi.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../shell/adminApi.ts')>(),
  adminRequest: vi.fn(),
}));

it('runs an explicitly requested check and immediately clears the password field', async () => {
  const call = vi.mocked(adminRequest);
  let resolve!: (value: unknown) => void;
  call.mockImplementation(async (path, request) => {
    expect(path).toBe('/diag/domain-login');
    expect(request?.idempotent).toBe(false);
    expect(request?.body).toEqual({domain:'example.org', address:'a@example.org', password:'fixture-password'});
    return await new Promise<unknown>(value => { resolve = value; }) as never;
  });
  const {container} = render(() => <DomainLoginTest domain="example.org" disabled={false} />);
  container.querySelector('details')!.open = true;
  const address = screen.getByLabelText('Mailbox address');
  const password = screen.getByLabelText('Upstream password');
  expect(screen.getByRole('button', {name:'Test login'})).toBeDisabled();
  fireEvent.input(address, {target:{value:'a@example.org'}});
  fireEvent.input(password, {target:{value:'fixture-password'}});
  expect(call).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', {name:'Test login'}));
  expect(password).toHaveValue('');
  expect(screen.getByRole('button', {name:'Testing login…'})).toBeDisabled();
  resolve({status:200, data:{protocol:'ews', authenticated:true, reason:null, latencyMs:42}, etag:null});
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('The EWS server accepted the credentials in 42 ms.'));
  expect(password).toHaveValue('');
});

async function refused(plugins: unknown[], restricted = false, reason = 'upstream-policy') {
  const call = vi.mocked(adminRequest).mockReset();
  call.mockResolvedValueOnce({status:200, data:{protocol:'ews', authenticated:false, reason, latencyMs:4}, etag:null})
    .mockResolvedValueOnce({status:200, data:{plugins}, etag:null});
  const view = renderInShell(() => <DomainLoginTest domain="example.org" disabled={false} />,
    restricted ? {loadMe: holding(['domains.read'])} : {});
  view.container.querySelector('details')!.open = true;
  fireEvent.input(screen.getByLabelText('Mailbox address'), {target:{value:'a@example.org'}});
  fireEvent.input(screen.getByLabelText('Upstream password'), {target:{value:'fixture-password'}});
  fireEvent.click(screen.getByRole('button', {name:'Test login'}));
  await screen.findByRole('alert');
  return {...view, call};
}

it('opens registration for the missing EWS bridge without sending credentials or granting access', async () => {
  const {navigate, call} = await refused([]);
  fireEvent.click(await screen.findByRole('button', {name:'Register EWS bridge'}));
  expect(navigate).toHaveBeenCalledWith(sectionPath('plugins', ['+register'], {component:'bridge-ews'}));
  expect(call).toHaveBeenCalledTimes(2);
  expect(call.mock.calls[1]).toEqual(['/plugins', {signal:expect.any(AbortSignal)}]);
});

it('links to an existing bridge and the related policy screens', async () => {
  const {navigate} = await refused([{id:'bridge-ews', approved:true, enabled:true, granted:['net']}]);
  await screen.findByText(/both net and account-backend/);
  for (const [label, path] of [['Review EWS policy',sectionPath('plugins',['bridge-ews'])],
    ['Feature permissions',sectionPath('features')],['Outbound connections',sectionPath('egress')]] as const) {
    fireEvent.click(screen.getByRole('button',{name:label}));
    expect(navigate).toHaveBeenLastCalledWith(path);
  }
});

it.each([[true,'upstream-policy'], [false,'auth-rejected']] as const)('avoids irrelevant or unauthorized plugin checks (%s, %s)', async (restricted, reason) => {
  const {call} = await refused([], restricted, reason);
  expect(call).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('button',{name:/EWS|Feature permissions|Outbound connections/})).toBeNull();
});
