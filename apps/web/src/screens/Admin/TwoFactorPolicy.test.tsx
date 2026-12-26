import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, screen, waitFor } from '@solidjs/testing-library';
import { TwoFactorPolicy } from './TwoFactorPolicy.tsx';
import type { TwofaPolicyApi, TwofaPolicyInput, TwofaPolicyRow } from './twofaPolicy.ts';
import type { AdminApi, Domain } from '../../state/slices/admin.ts';

// Only `listDomains` feeds the policy table; the rest are inert stubs.
function makeAdminApi(domains: Domain[]): AdminApi {
  const api: Partial<AdminApi> = { listDomains: async () => domains };
  return api as AdminApi;
}

/** A stateful mock policy client: `set` upserts into the backing rows so a
 *  subsequent `list` (the panel's refetch) reflects the change. */
function makePolicy(
  initial: TwofaPolicyRow[],
  opts: { rejectSet?: boolean } = {},
): { api: TwofaPolicyApi; set: ReturnType<typeof vi.fn>; rows: TwofaPolicyRow[] } {
  const rows = [...initial];
  const set = vi.fn(async (input: TwofaPolicyInput): Promise<void> => {
    if (opts.rejectSet) throw new Error('boom');
    const i = rows.findIndex((r) => r.scopeKind === input.scopeKind && r.scopeValue === input.scopeValue);
    const row: TwofaPolicyRow = { ...input };
    if (i >= 0) rows[i] = row;
    else rows.push(row);
  });
  const api: TwofaPolicyApi = { list: async () => [...rows], set };
  return { api, set, rows };
}

// `DomainDto` (crates/mw-server/src/admin.rs:856): a domain is its name.
const DOMAINS: Domain[] = [{ name: 'example.com',aliases:['alias.example.com'] }, { name: 'example.org' }];

describe('admin require-two-factor policy (DQ2)', () => {
  it('reflects the loaded global + per-domain rows', async () => {
    const { api } = makePolicy([
      { scopeKind: 'global', scopeValue: '', require2fa: true },
      { scopeKind: 'domain', scopeValue: 'example.com', require2fa: true },
    ]);
    render(() => <TwoFactorPolicy policy={api} api={makeAdminApi(DOMAINS)} />);

    await waitFor(() => expect(screen.getByTestId('admin-2fa-global')).toBeChecked());
    await waitFor(() => expect(screen.getAllByTestId('admin-2fa-domain-row')).toHaveLength(3));
    expect(screen.getByText('example.com')).toBeInTheDocument();
  });

  it('defaults the global toggle to off when no policy is set', async () => {
    const { api } = makePolicy([]);
    render(() => <TwoFactorPolicy policy={api} api={makeAdminApi([])} />);
    await waitFor(() => expect(screen.getByTestId('admin-2fa-global')).not.toBeChecked());
    // No domain rules yet → the empty note shows.
    expect(screen.getByText('No per-domain requirements set.')).toBeInTheDocument();
  });

  it('toggling the global requirement POSTs a global upsert', async () => {
    const { api, set } = makePolicy([]);
    render(() => <TwoFactorPolicy policy={api} api={makeAdminApi([])} />);
    await waitFor(() => expect(screen.getByTestId('admin-2fa-global')).toBeInTheDocument());

    fireEvent.change(screen.getByTestId('admin-2fa-global'), { target: { checked: true } });
    await waitFor(() =>
      expect(set).toHaveBeenCalledWith({ scopeKind: 'global', scopeValue: '', require2fa: true }),
    );
    // The refetch reflects the new state.
    await waitFor(() => expect(screen.getByTestId('admin-2fa-global')).toBeChecked());
  });

  it('lists configured domains and aliases without a manual add form',async()=>{
    const {api,set}=makePolicy([]);render(()=><TwoFactorPolicy policy={api} api={makeAdminApi(DOMAINS)}/>);
    const require=await screen.findByLabelText('Require two-factor for example.org');
    expect(await screen.findByText('alias.example.com')).toBeInTheDocument();expect(screen.queryByTestId('admin-2fa-add-domain')).not.toBeInTheDocument();
    fireEvent.change(require,{target:{checked:true}});await waitFor(()=>expect(set).toHaveBeenCalledWith({scopeKind:'domain',scopeValue:'example.org',require2fa:true}));
  });

  it('toggling an existing domain row upserts that domain', async () => {
    const { api, set } = makePolicy([
      { scopeKind: 'domain', scopeValue: 'example.com', require2fa: true },
    ]);
    render(() => <TwoFactorPolicy policy={api} api={makeAdminApi(DOMAINS)} />);
    await waitFor(() => expect(screen.getByLabelText('Require two-factor for example.com')).toBeChecked());

    const control = screen.getByLabelText('Require two-factor for example.com');
    control.focus();
    fireEvent.change(control, { target: { checked: false } });
    await waitFor(() =>
      expect(set).toHaveBeenCalledWith({ scopeKind: 'domain', scopeValue: 'example.com', require2fa: false }),
    );
    await waitFor(() => expect(control).toHaveAttribute('aria-disabled', 'false'));
    expect(screen.getByLabelText('Require two-factor for example.com')).toBe(control);
    expect(control).toHaveFocus();
  });

  it('surfaces an honest error when a save fails', async () => {
    const { api } = makePolicy([], { rejectSet: true });
    render(() => <TwoFactorPolicy policy={api} api={makeAdminApi([])} />);
    await waitFor(() => expect(screen.getByTestId('admin-2fa-global')).toBeInTheDocument());

    fireEvent.change(screen.getByTestId('admin-2fa-global'), { target: { checked: true } });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Could not save the two-factor policy.'));
  });
});
