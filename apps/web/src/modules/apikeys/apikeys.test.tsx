import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, fireEvent, screen, waitFor, within } from '@solidjs/testing-library';
import { ApiKeys } from './ApiKeys.tsx';
import { McpKeys, withTool } from './McpKeys.tsx';
import { scopeToWire, scopeFromWire, readOnlyScope, UNATTENDED_SEND_DISCLOSURE } from './types.ts';
import { t } from '../../test/i18n.ts';
import { ToastRegion } from '../../components/toast/index.ts';
import { clearSettings, loadSettings } from '../../api/settings.ts';
import { createSettingsNavigation, SettingsNavigationContext } from '../../screens/Settings/navigation.tsx';

function okJson(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
}

afterEach(clearSettings);

async function setLifetimePolicy(maxLifetimeDays: number): Promise<void> {
  await loadSettings({ fetcher: async () => okJson({
    settings: { 'security.apiKeys.maxLifetimeDays': { value: maxLifetimeDays, locked: true, source: 'global' } },
  }) });
}

describe('scope wire mapping (mirrors mw-oauth::Scope)', () => {
  it('serializes to the frozen snake_case + kebab-selector shape', () => {
    const wire = scopeToWire(readOnlyScope('acct-1'));
    expect(wire.accounts).toEqual({ subset: ['acct-1'] });
    expect(wire.folders).toBe('all');
    expect(wire).toHaveProperty('ip_allowlist');
    expect(wire).toHaveProperty('unattended_send', false);
    expect(wire).toHaveProperty('mcp_tools');
  });

  it('round-trips through the wire form', () => {
    const scope = { ...readOnlyScope('a'), send: true, mcpTools: ['mail.send'], rateLimit: 60, ipAllowlist: ['10.0.0.0/8'] };
    expect(scopeFromWire(scopeToWire(scope))).toEqual(scope);
  });
});

describe('API keys — shown once', () => {
  it('reveals the minted token once and lists then revokes keys', async () => {
    const created = {
      displayToken: 'mwk_abcd.SECRETSECRETSECRET',
      record: {
        prefix: 'abcd',
        label: 'backup script',
        accountId: 'acct-1',
        scope: readOnlyScope('acct-1'),
        createdAt: '2026-07-14T00:00:00Z',
        lastUsedAt: null,
        revokedAt: null,
        unattendedSendApproved: false,
      },
    };
    const fetcher = vi.fn(async (input: string, init?: RequestInit) => {
      if (input === '/api/keys' && init?.method === 'POST') return okJson(created);
      if (input === '/api/keys/abcd/revoke') return okJson({ ok: true });
      return okJson([]);
    });

    render(() => <ApiKeys accountId="acct-1" fetcher={fetcher} initialKeys={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Create API key' }));
    fireEvent.input(screen.getByLabelText('Key label'), { target: { value: 'backup script' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create API key' }));

    await waitFor(() => expect(screen.getByTestId('minted-token')).toBeInTheDocument());
    expect(screen.getByTestId('minted-token').textContent).toBe('mwk_abcd.SECRETSECRETSECRET');
    // The wire scope was sent, not the UI camelCase form.
    const body = JSON.parse((fetcher.mock.calls.find((c) => c[0] === '/api/keys')?.[1]?.body as string) ?? '{}') as {
      scope: Record<string, unknown>;
    };
    expect(body.scope).toHaveProperty('ip_allowlist');
    expect(Date.parse(String(body.scope.expires_at)) - Date.now()).toBeCloseTo(90 * 86_400_000, -4);

    fireEvent.click(screen.getByRole('button',{name:'Back'}));
    expect(screen.getByRole('alertdialog')).toBeVisible();
    fireEvent.click(screen.getByRole('button',{name:t('settings-editor-keep')}));
    expect(screen.getByTestId('minted-token')).toBeInTheDocument();

    // Dismiss the one-time reveal — it cannot be shown again.
    fireEvent.click(screen.getByRole('button', { name: 'I have saved it' }));
    expect(screen.queryByTestId('minted-token')).not.toBeInTheDocument();
  });

  it('requires a label before minting', async () => {
    const fetcher = vi.fn(async () => okJson([]));
    render(() => <ApiKeys accountId="acct-1" fetcher={fetcher} initialKeys={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Create API key' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create API key' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/label/));
  });
});

describe('API and MCP key expiry', () => {
  it('uses the administrator maximum as the default and rejects a longer API key locally', async () => {
    await setLifetimePolicy(30);
    const fetcher = vi.fn(async () => okJson({ displayToken: 'mwk_test.secret' }));
    render(() => <SettingsNavigationContext.Provider value={createSettingsNavigation({ section: 'access' })}>
      <ApiKeys accountId="acct-1" fetcher={fetcher} initialKeys={[]} />
    </SettingsNavigationContext.Provider>);
    fireEvent.click(screen.getByRole('button', { name: 'Create API key' }));
    fireEvent.input(await screen.findByLabelText('Key label'), { target: { value: 'Backup' } });
    const lifetime = screen.getByLabelText('Lifetime (days)');
    expect(lifetime).toHaveValue('30');
    expect(screen.queryByRole('checkbox', { name: /No expiry/ })).toBeNull();
    fireEvent.input(lifetime, { target: { value: '31' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create API key' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/between 1 and 30/);
    expect(fetcher).not.toHaveBeenCalled();

    fireEvent.input(lifetime, { target: { value: '15' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create API key' }));
    await screen.findByTestId('minted-key');
    fireEvent.click(screen.getByRole('button', { name: 'I have saved it' }));
    expect(await screen.findByRole('heading', { name: 'API and MCP keys' })).toBeVisible();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('lets an MCP key opt out explicitly under an uncapped policy', async () => {
    await setLifetimePolicy(0);
    const fetcher = vi.fn(async (_input: string, _init?: RequestInit) => okJson({
      displayToken: 'mwk_test.secret', record: { scope: readOnlyScope('a') },
    }));
    render(() => <McpKeys accountId="a" fetcher={fetcher} />);
    const lifetime = screen.getByLabelText('Lifetime (days)');
    expect(lifetime).toHaveValue('90');
    fireEvent.click(screen.getByRole('checkbox', { name: 'No expiry (not recommended)' }));
    expect(lifetime).toBeDisabled();
    fireEvent.input(screen.getByLabelText('MCP key label'), { target: { value: 'Mail agent' } });
    fireEvent.click(screen.getByLabelText('Search mail'));
    fireEvent.click(screen.getByRole('button', { name: 'Create MCP key' }));
    await screen.findByTestId('minted-mcp-key');
    const body = JSON.parse(String(fetcher.mock.calls[0]?.[1]?.body));
    expect(body.scope).toMatchObject({ expires_at: null, mcp_tools: ['mail.search'] });
  });

  it('uses the updated server policy after a refusal and retains the MCP form', async () => {
    await setLifetimePolicy(0);
    const fetcher = vi.fn(async (_input: string, _init?: RequestInit) => okJson({
      displayToken: 'mwk_test.secret', record: { scope: readOnlyScope('a') },
    })).mockResolvedValueOnce(new Response(JSON.stringify({
      code: 'apiKeyExpiryTooLong', maxLifetimeDays: 14,
    }), { status: 422 }));
    render(() => <McpKeys accountId="a" fetcher={fetcher} />);
    const label = screen.getByLabelText('MCP key label');
    fireEvent.input(label, { target: { value: 'Mail agent' } });
    fireEvent.click(screen.getByLabelText('Search mail'));
    const create = screen.getByRole('button', { name: 'Create MCP key' });
    fireEvent.click(create);
    expect(await screen.findByRole('alert')).toHaveTextContent(/between 1 and 14/);
    expect(label).toHaveValue('Mail agent');
    expect(screen.getByLabelText('Lifetime (days)')).toHaveValue('14');
    expect(screen.queryByRole('checkbox', { name: /No expiry/ })).toBeNull();
    fireEvent.click(create);
    await screen.findByTestId('minted-mcp-key');
    const body = JSON.parse(String(fetcher.mock.calls[1]?.[1]?.body));
    expect(Date.parse(body.scope.expires_at) - Date.now()).toBeCloseTo(14 * 86_400_000, -4);
    expect(body.scope.mcp_tools).toEqual(['mail.search']);
  });
});

describe('API keys — accessibility (WCAG 2.2 AA)', () => {
  it('exposes a named scope group and a labelled, announced copy control', async () => {
    const created = {
      displayToken: 'mwk_abcd.SECRETSECRETSECRET',
      record: { scope: readOnlyScope('acct-1') },
    };
    const fetcher = vi.fn(async (input: string, init?: RequestInit) => {
      if (input === '/api/keys' && init?.method === 'POST') return okJson(created);
      return okJson([]);
    });
    render(() => (
      <>
        <ApiKeys accountId="acct-1" fetcher={fetcher} initialKeys={[]} />
        <ToastRegion />
      </>
    ));
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

    fireEvent.click(screen.getByRole('button', { name: 'Create API key' }));
    // The scope builder is a keyboard-navigable, named grouping.
    expect(screen.getByRole('group', { name: t('apikeys-scope-label') })).toBeInTheDocument();
    fireEvent.input(screen.getByLabelText(t('apikeys-label-aria')), { target: { value: 'k' } });
    fireEvent.click(screen.getByRole('button', { name: t('apikeys-create') }));

    // The one-time reveal offers an aria-labelled copy button; a copy is
    // confirmed by a success toast (announced, not colour-only).
    await waitFor(() => expect(screen.getByTestId('minted-token')).toBeInTheDocument());
    expect(screen.queryByRole('status')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t('apikeys-copy-aria') }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(t('apikeys-copied')));
    expect(writeText).toHaveBeenCalledWith('mwk_abcd.SECRETSECRETSECRET');
  });

  it('a failed create is an error toast; the label check stays at the form', async () => {
    const fetcher = vi.fn(async (input: string, init?: RequestInit) => {
      if (input === '/api/keys' && init?.method === 'POST') throw new Error('nope');
      return okJson([]);
    });
    render(() => (
      <>
        <ApiKeys accountId="acct-1" fetcher={fetcher} initialKeys={[]} />
        <ToastRegion />
      </>
    ));
    fireEvent.click(screen.getByRole('button', { name: 'Create API key' }));
    fireEvent.input(screen.getByLabelText(t('apikeys-label-aria')), { target: { value: 'k' } });
    fireEvent.click(screen.getByRole('button', { name: t('apikeys-create') }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveAttribute('data-testid', 'toast');
    expect(alert).toHaveAttribute('data-tone', 'error');
  });
});

describe('scope builder', () => {
  it('shows the categorized API tools and keeps API grants separate from MCP grants', async () => {
    const fetcher = vi.fn(async (_input: string, init?: RequestInit) => init?.method === 'POST'
      ? okJson({ displayToken: 'mwk_x.y', record: null }) : okJson([]));
    render(() => <ApiKeys accountId="acct-1" fetcher={fetcher} initialKeys={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Create API key' }));
    fireEvent.input(screen.getByLabelText('Key label'), { target: { value: 'Notes integration' } });
    const disclosure = screen.getByText('API tool permissions', { selector:'summary' });
    disclosure.closest('details')!.open = true;
    const group = screen.getByRole('group', {name:'Notes'});
    fireEvent.click(within(group).getByRole('checkbox', {name:'Save note'}));
    fireEvent.click(screen.getByRole('button', { name: 'Create API key' }));
    await screen.findByTestId('minted-key');
    const scope = JSON.parse(String(fetcher.mock.calls.find(([,init])=>init?.method==='POST')?.[1]?.body)).scope;
    expect(scope).toMatchObject({ api_tools:['notes.write'], mcp_tools:[], pim:true, send:true });
  });
  it('toggles capabilities and surfaces into the request scope', async () => {
    const fetcher = vi.fn(async (input: string, init?: RequestInit) => {
      if (input === '/api/keys' && init?.method === 'POST') {
        return okJson({ displayToken: 'mwk_x.y', record: null });
      }
      return okJson([]);
    });
    render(() => <ApiKeys accountId="acct-1" fetcher={fetcher} initialKeys={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Create API key' }));
    fireEvent.input(screen.getByLabelText('Key label'), { target: { value: 'k' } });
    fireEvent.click(screen.getByLabelText('Send'));
    fireEvent.click(screen.getByLabelText('PIM (calendar / tasks / notes / contacts)'));
    fireEvent.input(screen.getByLabelText('Rate limit'), { target: { value: '120' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create API key' }));

    await waitFor(() => expect(fetcher).toHaveBeenCalledWith('/api/keys', expect.anything()));
    const body = JSON.parse((fetcher.mock.calls.find((c) => c[0] === '/api/keys')?.[1]?.body as string) ?? '{}') as {
      scope: { send: boolean; pim: boolean; rate_limit: number };
    };
    expect(body.scope.send).toBe(true);
    expect(body.scope.pim).toBe(true);
    expect(body.scope.rate_limit).toBe(120);
  });
});

describe('MCP keys — per-tool grants + unattended-send disclosure', () => {
  it('discloses sensitive permissions and derives delete and release privileges separately', () => {
    const fetcher = vi.fn(async () => okJson([]));
    render(() => <McpKeys accountId="a" fetcher={fetcher} />);
    fireEvent.click(screen.getByRole('checkbox', {name:'Permanently delete email'}));
    expect(screen.getByText(/Confirm the exact messages/)).toBeVisible();
    fireEvent.click(screen.getByRole('checkbox', {name:'Release held mail'}));
    expect(screen.getByText(/Outbox release requires unattended send/)).toBeVisible();
    expect(screen.getByRole('checkbox', {name:/unattended send/i})).toBeRequired();
    const base = readOnlyScope('a');
    expect(withTool(base, 'mail.delete', true)).toMatchObject({delete:true, send:false});
    expect(withTool(base, 'outbox.release', true)).toMatchObject({delete:false, send:true, unattendedSend:false});
  });

  it('granting mail.send implies the send verb and reveals the unattended-send disclosure', () => {
    const base = { ...readOnlyScope('a'), mcpTools: [] as string[] };
    const withSend = withTool(base, 'mail.send', true);
    expect(withSend.mcpTools).toContain('mail.send');
    expect(withSend.send).toBe(true);
    // Removing the tool drops the unattended flag.
    const withUnattended = { ...withSend, unattendedSend: true };
    const removed = withTool(withUnattended, 'mail.send', false);
    expect(removed.mcpTools).not.toContain('mail.send');
    expect(removed.unattendedSend).toBe(false);
    expect(removed.send).toBe(false);
  });

  it('shows the unattended-send disclosure only after mail.send is granted', async () => {
    const fetcher = vi.fn(async () => okJson({ displayToken: 'mwk_m.n', record: { scope: readOnlyScope('a') } }));
    render(() => <McpKeys accountId="a" fetcher={fetcher} />);
    expect(screen.queryByTestId('unattended-send-disclosure')).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(/Send mail/));
    await waitFor(() => expect(screen.getByTestId('unattended-send-disclosure')).toBeInTheDocument());
    expect(screen.getByTestId('unattended-send-disclosure').textContent).toBe(UNATTENDED_SEND_DISCLOSURE);
  });
});

it('requires an explicit scripts grant and preserves it in consent wire data', () => {
  const scope = readOnlyScope('a');
  expect(scope.scripts).toBe(false);
  expect(scopeFromWire(scopeToWire({ ...scope, scripts: true })).scripts).toBe(true);
  const legacy = scopeToWire(scope) as Omit<ReturnType<typeof scopeToWire>, 'scripts'> & { scripts?: boolean };
  delete legacy.scripts;
  expect(scopeFromWire(legacy as ReturnType<typeof scopeToWire>).scripts).toBe(false);
});

it('keeps creation on its own page and warns before discarding an unfinished key',async()=>{
  const fetcher=vi.fn(async()=>okJson([]));
  render(()=><ApiKeys accountId="acct-1" fetcher={fetcher} initialKeys={[]}/>);
  expect(screen.queryByLabelText('Key label')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Create API key'}));
  expect(screen.queryByRole('searchbox',{name:'Search keys'})).not.toBeInTheDocument();
  fireEvent.input(screen.getByLabelText('Key label'),{target:{value:'Unfinished integration'}});
  fireEvent.click(screen.getByRole('button',{name:'Back'}));
  expect(screen.getByRole('alertdialog')).toBeVisible();
  fireEvent.click(screen.getByRole('button',{name:t('settings-editor-keep')}));
  expect(screen.getByLabelText('Key label')).toHaveValue('Unfinished integration');
  fireEvent.click(screen.getByRole('button',{name:'Cancel'}));
  fireEvent.click(screen.getByRole('button',{name:t('settings-editor-discard')}));
  await waitFor(()=>expect(screen.queryByLabelText('Key label')).not.toBeInTheDocument());
  expect(fetcher).not.toHaveBeenCalled();
});

it('searches compact key rows and revokes only the chosen key before refreshing',async()=>{
  const key={prefix:'backup',label:'Nightly backup',accountId:'acct-1',scope:readOnlyScope('acct-1'),createdAt:'2026-07-14T00:00:00Z',lastUsedAt:null,revokedAt:null,unattendedSendApproved:false};
  let revoked=false;
  const fetcher=vi.fn(async(input:string)=>{
    if(input==='/api/keys/backup/revoke'){revoked=true;return okJson({ok:true});}
    return okJson([{...key,revokedAt:revoked?'2026-11-13T10:00:00Z':null},{...key,prefix:'calendar',label:'Calendar sync',revokedAt:'2026-07-15T00:00:00Z'}]);
  });
  render(()=><ApiKeys accountId="acct-1" fetcher={fetcher}/>);
  await screen.findByText(/Nightly backup/);
  expect(screen.getAllByRole('button',{name:/^Revoke:/})).toHaveLength(1);
  fireEvent.input(screen.getByRole('searchbox'),{target:{value:'Nightly'}});
  expect(screen.queryByText(/Calendar sync/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:/^Revoke:.*Nightly backup/}));
  const confirmation=screen.getByRole('alertdialog');
  expect(fetcher).not.toHaveBeenCalledWith('/api/keys/backup/revoke',expect.anything());
  fireEvent.click(within(confirmation).getByRole('button',{name:'Revoke'}));
  await waitFor(()=>expect(screen.queryByRole('button',{name:/^Revoke:.*Nightly backup/})).not.toBeInTheDocument());
  expect(fetcher).toHaveBeenCalledWith('/api/keys/backup/revoke',expect.objectContaining({method:'POST'}));
  expect(screen.getByText('Revoked')).toBeInTheDocument();
});

it('lists active API and MCP keys with their own permissions and filters expired keys', async () => {
  const scope = readOnlyScope('a');
  const record = { accountId: 'a', scope, createdAt: '2026-07-14T00:00:00Z', lastUsedAt: null, revokedAt: null, unattendedSendApproved: false };
  render(() => <ApiKeys accountId="a" initialKeys={[
    { ...record, prefix: 'backup', label: 'Nightly backup' },
    { ...record, prefix: 'older', label: '', scope: { ...scope, expiresAt: '2020-07-14T00:00:00Z' } },
    { ...record, prefix: 'agent', label: 'Agent', scope: { ...scope, mcpTools: ['mail.search'] } },
  ]} />);
  const table = await screen.findByRole('table', { name: 'API and MCP keys' });
  expect(table).toHaveTextContent('Expired');
  expect(table).toHaveTextContent('mwk_older');
  fireEvent.change(screen.getByRole('combobox', { name: 'Key status' }), { target: { value: 'active' } });
  expect(table).not.toHaveTextContent('Expired');
  fireEvent.click(screen.getByRole('button', { name: /^MCP keys/ }));
  expect(table).not.toHaveTextContent('Nightly backup');
  expect(table).toHaveTextContent('Agent');
  expect(table).toHaveTextContent('1 tool');
  expect(table).toHaveTextContent('Search mail');
  fireEvent.input(screen.getByRole('searchbox'), { target: { value: 'unknown integration' } });
  expect(screen.getByText('No keys match your filters.')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(screen.getByRole('table')).toHaveTextContent('Nightly backup');
});

it('returns from MCP key creation to the refreshed shared table', async () => {
  const record = {
    prefix: 'agent', accountId: 'a', label: 'Test agent', scope: { ...readOnlyScope('a'), mcpTools: ['mail.search'] },
    createdAt: '2026-07-14T00:00:00Z', lastUsedAt: null, revokedAt: null, unattendedSendApproved: false,
  };
  let created = false;
  const fetcher = vi.fn(async (_input: string, init?: RequestInit) => {
    if (init?.method !== 'POST') return okJson(created ? [record] : []);
    created = true;
    return okJson({ displayToken: 'mwk_agent.secret', record });
  });
  render(() => <ApiKeys accountId="a" fetcher={fetcher} />);
  fireEvent.click(screen.getByRole('button', { name: 'Create MCP key' }));
  fireEvent.input(screen.getByLabelText('MCP key label'), { target: { value: 'Test agent' } });
  fireEvent.click(screen.getByLabelText('Search mail'));
  fireEvent.click(screen.getByRole('button', { name: 'Create MCP key' }));
  await screen.findByTestId('minted-mcp-key');
  fireEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(screen.getByRole('alertdialog')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: t('settings-editor-keep') }));
  fireEvent.click(screen.getByRole('button', { name: 'I have saved it' }));
  expect(await screen.findByRole('table')).toHaveTextContent('Test agent');
  expect(screen.queryByTestId('minted-mcp-token')).not.toBeInTheDocument();
});
