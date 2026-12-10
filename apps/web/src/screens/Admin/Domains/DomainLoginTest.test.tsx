import { fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
import { expect, it, vi } from 'vitest';
import { adminRequest } from '../shell/adminApi.ts';
import { DomainLoginTest } from './DomainLoginTest.tsx';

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
