import { rememberedSignins, rememberSuccessfulSignin } from '../api/rememberedSignins.ts';
import { LoginTimeoutError } from '../api/loginTimeout.ts';
import { clearPublicConfigCache } from '../api/publicConfig.ts';
import { suspendAccountPreferences } from '../api/accountPreferenceLifecycle.ts';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, fireEvent, screen } from '@solidjs/testing-library';
import { Login } from './Login.tsx';
import { AppContext } from '../state/context.ts';
import { createAppState } from '../state/store.ts';
import { ApiError, TwoFactorRequired, type Client, type LoginInput, type Me } from '../api/client.ts';
import { CAP_MAIL, type JmapResponse, type JmapSession } from '../api/jmap-types.ts';

function fakeClient(overrides: Partial<Client> = {}): Client {
  const session: JmapSession = {
    capabilities: {},
    accounts: { acct1: { name: 'Test', isPersonal: true, isReadOnly: false, accountCapabilities: {} } },
    primaryAccounts: { [CAP_MAIL]: 'acct1' },
    username: 'testuser@example.org',
    apiUrl: '/jmap/api',
    downloadUrl: '/jmap/download',
    uploadUrl: '/jmap/upload',
    eventSourceUrl: '/jmap/eventsource',
    state: 's0',
  };
  const emptyMailboxGet: JmapResponse = {
    methodResponses: [['Mailbox/get', { accountId: 'acct1', state: 's', list: [], notFound: [] }, 'c0']],
    sessionState: 's0',
  };
  return {
    login: vi.fn(async (_input: LoginInput): Promise<Me> => ({ username: 'testuser@example.org', accountId: 'acct1' })),
    logout: vi.fn(async () => undefined),
    me: vi.fn(async (): Promise<Me> => ({ username: 'testuser@example.org', accountId: 'acct1' })),
    session: vi.fn(async () => session),
    jmap: vi.fn(async () => emptyMailboxGet),
    sanitize: vi.fn(async (html: string) => html),
    onNetwork: vi.fn(() => () => undefined),
    ...overrides,
  };
}

function renderLogin(client: Client) {
  const app = createAppState(client);
  return render(() => <AppContext.Provider value={app}>{<Login />}</AppContext.Provider>);
}

beforeEach(() => { suspendAccountPreferences(); localStorage.clear(); });

describe('Login', () => {
  it('prevents manual retries during the configured cooldown without sending a retry', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ retryCooldownSecs: 2 }))));
    try {
      const client = fakeClient({ login: vi.fn(async () => { throw new ApiError(401, 'invalid'); }) });
      renderLogin(client);
      await vi.advanceTimersByTimeAsync(0);
      fireEvent.input(screen.getByLabelText('Email or username'), { target: { value: 'alice' } });
      fireEvent.input(screen.getByLabelText('Password'), { target: { value: 'secret' } });
      fireEvent.submit(screen.getByRole('form', { name: 'Sign in' }));
      await vi.advanceTimersByTimeAsync(0);
      expect(screen.getByRole('button', { name: 'Try again in 2s' })).toBeDisabled();
      fireEvent.submit(screen.getByRole('form', { name: 'Sign in' }));
      expect(client.login).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(2000);
      expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
      expect(client.login).toHaveBeenCalledTimes(1);
    } finally { vi.useRealTimers(); vi.unstubAllGlobals(); }
  });
  it('honors a server retry delay even when the configured client cooldown is disabled', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ retryCooldownSecs: 0 }))));
    try {
      const client = fakeClient({ login: vi.fn(async () => { throw new ApiError(429, 'limited', { retryAfterSecs: 8 }); }) });
      renderLogin(client);
      await vi.advanceTimersByTimeAsync(0);
      fireEvent.input(screen.getByLabelText('Email or username'), { target: { value: 'alice' } });
      fireEvent.input(screen.getByLabelText('Password'), { target: { value: 'secret' } });
      fireEvent.submit(screen.getByRole('form', { name: 'Sign in' }));
      await vi.advanceTimersByTimeAsync(0);
      expect(screen.getByRole('button', { name: 'Try again in 8s' })).toBeDisabled();
      await vi.advanceTimersByTimeAsync(8000);
      expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
      expect(client.login).toHaveBeenCalledTimes(1);
    } finally { vi.useRealTimers(); vi.unstubAllGlobals(); }
  });
  it('shows the public brand, notice and accessible domain hint without expanding typed input', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => new Response(
      String(input).endsWith('/api/public-config')
        ? JSON.stringify({ brandName: 'Example Mail', loginNotice: 'Staff sign-in', usernameDomainHint: 'example.org', showDomainHint: true, theme: 'dark', accent: 'blue' })
        : '[]', { status: 200, headers: { 'content-type': 'application/json' } },
    )));
    try {
      const client = fakeClient();
      renderLogin(client);
      expect(await screen.findByRole('heading', { name: 'Example Mail' })).toBeInTheDocument();
      expect(screen.getByText('Staff sign-in')).toBeInTheDocument();
      const address = screen.getByLabelText('Email or username');
      expect(address).toHaveAttribute('aria-describedby', 'login-domain-hint');
      expect(document.getElementById('login-domain-hint')).toHaveTextContent('example.org');
      fireEvent.input(address, { target: { value: 'alice' } });
      fireEvent.input(screen.getByLabelText('Password'), { target: { value: 'secret' } });
      fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
      await vi.waitFor(() => expect(client.login).toHaveBeenCalledWith(expect.objectContaining({ username: 'alice' })));
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it('hides a preferred domain unless the administrator explicitly enables it', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ brandName: 'Hidden hint', usernameDomainHint: 'example.org' }), { status: 200 })));
    try {
      renderLogin(fakeClient());
      await screen.findByRole('heading', { name: 'Hidden hint' });
      expect(document.getElementById('login-domain-hint')).toBeNull();
      expect(screen.getByLabelText('Email or username')).not.toHaveAttribute('aria-describedby');
    } finally { vi.unstubAllGlobals(); }
  });
  it('renders the address and password fields', () => {
    renderLogin(fakeClient());
    expect(screen.getByText('Email or username')).toBeInTheDocument();
    expect(screen.getByText('Password')).toBeInTheDocument();
  });

  // The mock backend's credentials used to be printed on every deployment's
  // sign-in screen. The server has no signal that marks a mock deployment, so
  // the line is gone rather than conditional.
  it('does not print the mock account credentials', () => {
    renderLogin(fakeClient());
    expect(screen.queryByText(/testpass/)).toBeNull();
  });

  it('submits credentials to the client', async () => {
    const client = fakeClient();
    renderLogin(client);

    fireEvent.input(screen.getByLabelText('Email or username'), { target: { value: 'testuser@example.org' } });
    fireEvent.input(screen.getByLabelText('Password'), { target: { value: 'testpass' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await vi.waitFor(() => {
      expect(client.login).toHaveBeenCalledWith({
        username: 'testuser@example.org',
        password: 'testpass',
      });
    });
  });

  it('shows an error on 401', async () => {
    const client = fakeClient({
      login: vi.fn(async () => {
        throw new ApiError(401, 'invalid credentials');
      }),
    });
    renderLogin(client);

    fireEvent.input(screen.getByLabelText('Email or username'), { target: { value: 'x' } });
    fireEvent.input(screen.getByLabelText('Password'), { target: { value: 'y' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials');
  });

  // Account state remains private: the optional help is identical for all 401s.
  it.each([undefined, false, true])('shows refusal help only when explicitly enabled (%s)', async (enabled) => {
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => new Response(
      String(input).endsWith('/api/public-config')
        ? JSON.stringify({ brandName: 'Help policy test', showAccountHelpNotice: enabled })
        : '[]', { status: 200, headers: { 'content-type': 'application/json' } },
    )));
    try {
      const client = fakeClient({ login: vi.fn(async () => { throw new ApiError(401, 'invalid credentials'); }) });
      renderLogin(client);
      await screen.findByRole('heading', { name: 'Help policy test' });
      expect(screen.queryByTestId('login-refused-note')).toBeNull();
      fireEvent.input(screen.getByLabelText('Email or username'), { target: { value: 'x' } });
      fireEvent.input(screen.getByLabelText('Password'), { target: { value: 'y' } });
      fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
      expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials');
      if (enabled === true) {
        expect(screen.getByTestId('login-refused-note')).toHaveTextContent('the account may have been disabled by an administrator');
      } else {
        expect(screen.queryByTestId('login-refused-note')).toBeNull();
      }
    } finally { vi.unstubAllGlobals(); }
  });

  it('an unreachable server does not show the disabled-account note', async () => {
    const client = fakeClient({
      login: vi.fn(async () => {
        throw new Error('boom');
      }),
    });
    renderLogin(client);

    fireEvent.input(screen.getByLabelText('Email or username'), { target: { value: 'x' } });
    fireEvent.input(screen.getByLabelText('Password'), { target: { value: 'y' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server');
    expect(screen.queryByTestId('login-refused-note')).toBeNull();
  });

  it('a flagged account is signed in without loading mail', async () => {
    const client = fakeClient({
      login: vi.fn(
        async (_input: LoginInput): Promise<Me> => ({
          username: 'testuser@example.org',
          accountId: 'acct1',
          passwordChangeRequired: true,
        }),
      ),
    });
    const app = createAppState(client);
    render(() => <AppContext.Provider value={app}>{<Login />}</AppContext.Provider>);

    fireEvent.input(screen.getByLabelText('Email or username'), { target: { value: 'testuser@example.org' } });
    fireEvent.input(screen.getByLabelText('Password'), { target: { value: 'testpass' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await vi.waitFor(() => expect(app.me()?.passwordChangeRequired).toBe(true));
    // The session exists, but no JMAP request was made for it.
    expect(client.jmap).not.toHaveBeenCalled();
  });

  it('control: an unflagged account loads mail on login', async () => {
    const client = fakeClient();
    const app = createAppState(client);
    render(() => <AppContext.Provider value={app}>{<Login />}</AppContext.Provider>);

    fireEvent.input(screen.getByLabelText('Email or username'), { target: { value: 'testuser@example.org' } });
    fireEvent.input(screen.getByLabelText('Password'), { target: { value: 'testpass' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await vi.waitFor(() => expect(client.jmap).toHaveBeenCalled());
  });
});

describe('Login › 2FA', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function submitCreds(): void {
    fireEvent.input(screen.getByLabelText('Email or username'), { target: { value: 'u@example.org' } });
    fireEvent.input(screen.getByLabelText('Password'), { target: { value: 'pw' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  }

  it('uses the saved browser icon and background on both sign-in steps', async () => {
    const faviconUrl = `/api/assets/${'b'.repeat(64)}`;
    const loginBackgroundUrl = `/api/assets/${'d'.repeat(64)}`;
    clearPublicConfigCache();
    vi.stubGlobal('fetch', vi.fn(async (path: string) => Response.json(
      path.endsWith('/api/public-config') ? { brandName: 'Team Mail', loginBackgroundEffect:{style:'lights',colors:['#1245ab','#112233','#445566'],angle:110,opacity:65,animated:true}, faviconUrl, loginBackgroundUrl } : [],
    )));
    try {
      const { container } = renderLogin(fakeClient({
        login: vi.fn(async () => { throw new TwoFactorRequired({ pendingToken: 'tok', factors: ['totp'] }); }),
      }));
      const mark = () => container.querySelector('[data-signin-brand-mark]');
      await screen.findByRole('heading', { name: 'Team Mail' });
      expect(container.querySelector('[data-brand-effect=lights] [data-animated=true]')).toHaveStyle({opacity:'0.65'});
      expect(mark()).toHaveAttribute('src', faviconUrl);
      submitCreds();
      await screen.findByTestId('twofa-challenge');
      expect(screen.getByRole('heading', { name: 'Team Mail' })).toBeVisible();
      expect(container.querySelector('[data-brand-effect=lights] [data-animated=true]')).toHaveStyle({opacity:'0.65'});
      expect(mark()).toHaveAttribute('src', faviconUrl);
      expect(container.querySelector(`img[src="${loginBackgroundUrl}"]`)).toHaveAttribute('aria-hidden', 'true');
    } finally { clearPublicConfigCache(); }
  });

  it('renders the challenge (no session) when login reports twofaRequired', async () => {
    // A correct password that is 2FA-gated: the client throws before any session.
    const client = fakeClient({
      login: vi.fn(async () => {
        throw new TwoFactorRequired({ pendingToken: 'tok', factors: ['totp', 'recovery'] });
      }),
    });
    const { container } = renderLogin(client);
    expect(container.querySelector('[data-signin-brand-mark]')).toBeNull();
    submitCreds();

    // The second-factor challenge replaces the credential form…
    expect(await screen.findByTestId('twofa-challenge')).toBeInTheDocument();
    expect(container.querySelector('[data-signin-brand-mark]')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Sign in' })).toBeNull();
    // …and NO session bootstrap ran (no downgrade: /api/me is never consulted).
    expect(client.me).not.toHaveBeenCalled();
  });

  it('re-inits the session only after a factor verifies', async () => {
    // /api/login/2fa (the challenge verify) succeeds; app.init() then reads /api/me.
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 200 })),
    );
    const client = fakeClient({
      login: vi.fn(async () => {
        throw new TwoFactorRequired({ pendingToken: 'tok', factors: ['totp'] });
      }),
    });
    renderLogin(client);
    submitCreds();

    await screen.findByTestId('twofa-challenge');
    expect(client.me).not.toHaveBeenCalled(); // still no session before the factor

    fireEvent.input(screen.getByLabelText('Authenticator code'), { target: { value: '123456' } });
    fireEvent.click(screen.getByTestId('challenge-verify'));

    // The factor cleared → the normal post-login bootstrap runs (client.me()).
    await vi.waitFor(() => expect(client.me).toHaveBeenCalled());
  });

  it('enrols a required user with nothing enrolled, then signs in (no administrator dead end)', async () => {
    const calls: { path: string; body: unknown }[] = [];
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = new URL(String(input), 'http://localhost').pathname;
      calls.push({ path, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      if (path === '/api/login/2fa/enroll/totp/begin') return new Response(JSON.stringify({ ok: true, secret: 'JBSWY3DPEHPK3PXP', otpauthUri: 'otpauth://totp/x?secret=JBSWY3DPEHPK3PXP' }));
      if (path === '/api/login/2fa/enroll/totp/confirm') return new Response(JSON.stringify({ username: 'u@example.org', recoveryCodes: ['aaaa-bbbb'] }));
      return new Response('{}');
    }));
    const client = fakeClient({
      login: vi.fn(async () => {
        throw new TwoFactorRequired({ pendingToken: 'tok', factors: ['totp', 'webauthn'], enrollmentRequired: true });
      }),
    });
    renderLogin(client);
    submitCreds();

    expect(await screen.findByTestId('twofa-enrol')).toBeInTheDocument();
    expect(screen.queryByTestId('twofa-enroll-required')).toBeNull();
    // The verify challenge is NOT offered (there is nothing to verify against).
    expect(screen.queryByTestId('twofa-challenge')).toBeNull();

    fireEvent.click(screen.getByTestId('enrol-totp'));
    await screen.findByTestId('enrol-totp-setup');
    fireEvent.input(screen.getByLabelText('Authenticator code'), { target: { value: '123456' } });
    fireEvent.click(screen.getByTestId('enrol-totp-confirm'));
    await screen.findByTestId('enrol-recovery-codes');
    expect(calls.filter(c => c.path.startsWith('/api/login/2fa/enroll/'))).toEqual([
      { path: '/api/login/2fa/enroll/totp/begin', body: { pendingToken: 'tok' } },
      { path: '/api/login/2fa/enroll/totp/confirm', body: { pendingToken: 'tok', code: '123456' } },
    ]);
    expect(client.me).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('enrol-recovery-ack'));
    fireEvent.click(screen.getByTestId('enrol-continue'));
    await vi.waitFor(() => expect(client.me).toHaveBeenCalled());
    vi.unstubAllGlobals();
  });

  it('returns to the credential form with a timed-out message when the pending sign-in is gone', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const path = new URL(String(input), 'http://localhost').pathname;
      if (path.startsWith('/api/login/2fa/enroll/')) return new Response(JSON.stringify({ error: 'second factor required' }), { status: 401 });
      return new Response('{}');
    }));
    const client = fakeClient({
      login: vi.fn(async () => {
        throw new TwoFactorRequired({ pendingToken: 'tok', factors: ['totp'], enrollmentRequired: true });
      }),
    });
    renderLogin(client);
    submitCreds();
    fireEvent.click(await screen.findByTestId('enrol-totp'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Sign-in timed out before setup was finished.');
    expect(screen.getByLabelText('Email or username')).toBeInTheDocument();
    expect(client.me).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('keeps the administrator notice only when no offered method can be set up here', async () => {
    // A passkey-only offer in a browser without passkey support (jsdom has none).
    const client = fakeClient({
      login: vi.fn(async () => {
        throw new TwoFactorRequired({ pendingToken: 'tok', factors: ['webauthn'], enrollmentRequired: true });
      }),
    });
    renderLogin(client);
    submitCreds();

    expect(await screen.findByTestId('twofa-enroll-required')).toBeInTheDocument();
    expect(screen.queryByTestId('twofa-enrol')).toBeNull();
    expect(screen.queryByTestId('twofa-challenge')).toBeNull();
    expect(client.me).not.toHaveBeenCalled();
  });

  it('returns to the credential form from the challenge', async () => {
    const client = fakeClient({
      login: vi.fn(async () => {
        throw new TwoFactorRequired({ pendingToken: 'tok', factors: ['totp'] });
      }),
    });
    renderLogin(client);
    submitCreds();

    await screen.findByTestId('twofa-challenge');
    fireEvent.click(screen.getByRole('button', { name: 'Back to sign in' }));
    expect(screen.getByRole('button', { name: /Try again in/ })).toBeDisabled();
  });
});

describe('Login › SSO', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    if (typeof history !== 'undefined') history.pushState({}, '', '/');
  });

  it('renders no SSO controls when the provider list is empty (login unchanged)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('[]', { status: 200 })),
    );
    renderLogin(fakeClient());
    // Password sign-in still present; no "Sign in with…" buttons appear.
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    await Promise.resolve();
    await Promise.resolve();
    expect(screen.queryByRole('link', { name: /Sign in with/ })).toBeNull();
  });

  it('renders a "Sign in with <IdP>" link per enabled provider', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify([
            { id: 'corp-oidc', kind: 'oidc', displayName: 'Acme SSO' },
            { id: 'corp-saml', kind: 'saml', displayName: 'Contoso SAML' },
          ]),
          { status: 200 },
        ),
      ),
    );
    renderLogin(fakeClient());
    const oidc = await screen.findByRole('link', { name: 'Sign in with Acme SSO' });
    expect(oidc).toHaveAttribute('href', '/api/sso/corp-oidc/begin');
    const saml = screen.getByRole('link', { name: 'Sign in with Contoso SAML' });
    expect(saml).toHaveAttribute('href', '/api/sso/corp-saml/begin');
  });

  it('shows a uniform error when the browser returns with ?sso_error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('[]', { status: 200 })),
    );
    history.pushState({}, '', '/?sso_error=denied');
    renderLogin(fakeClient());
    expect(screen.getByRole('alert')).toHaveTextContent(/Single sign-on did not complete/);
  });
});

// t32: the desktop and mobile apps talk to the server they were built or
// provisioned for, so the screen never asks for a server address.
describe('Login › native shell', () => {
  interface G {
    __TAURI_INTERNALS__?: unknown;
    __MW_CONFIG__?: { serverUrl?: unknown; native?: unknown };
  }
  const g = globalThis as unknown as G;

  function nativeShell(serverUrl: string | null): void {
    g.__TAURI_INTERNALS__ = {};
    g.__MW_CONFIG__ = { serverUrl, native: true };
  }

  afterEach(() => {
    delete g.__TAURI_INTERNALS__;
    delete g.__MW_CONFIG__;
    vi.unstubAllGlobals();
  });

  it('has no server address field in a browser', () => {
    renderLogin(fakeClient());
    expect(screen.queryByTestId('login-server-address')).toBeNull();
    expect(screen.queryByText('Mailwoman server address')).toBeNull();
  });

  it('has no server address field in a shell, and signs in with what the form holds', async () => {
    nativeShell('https://mail.example.org');
    const client = fakeClient();
    renderLogin(client);
    expect(screen.queryByTestId('login-server-address')).toBeNull();
    expect(screen.queryByText('Mailwoman server address')).toBeNull();
    // The form is the address and the password, nothing else.
    const inputs = [...document.querySelectorAll('form input')].map((el) => (el as HTMLInputElement).type);
    expect(inputs.sort()).toEqual(['password', 'text']);

    fireEvent.input(screen.getByLabelText('Email or username'), { target: { value: 'u' } });
    fireEvent.input(screen.getByLabelText('Password'), { target: { value: 'p' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await vi.waitFor(() => expect(client.login).toHaveBeenCalled());
    // The configured address is read, never written.
    expect(g.__MW_CONFIG__?.serverUrl).toBe('https://mail.example.org');
  });

  it('does not ask the shell origin for SSO providers', async () => {
    nativeShell('https://mail.example.org');
    const fetchMock = vi.fn(async () => new Response('[]', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    renderLogin(fakeClient());
    await Promise.resolve();
    await Promise.resolve();
    expect(fetchMock).toHaveBeenCalledWith('https://mail.example.org/api/public-config', { cache: 'no-store' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});


describe('Successful sign-in addresses and timeout feedback', () => {
  it('remembers the server-confirmed address only after success', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({rememberSignins:true}))));
    renderLogin(fakeClient());
    fireEvent.input(screen.getByLabelText('Email or username'), {target:{value:'typed@example.org'}});
    fireEvent.input(screen.getByLabelText('Password'), {target:{value:'private-password'}});
    fireEvent.click(screen.getByRole('button',{name:'Sign in'}));
    await vi.waitFor(() => expect(rememberedSignins()).toEqual(['testuser@example.org']));
    expect(JSON.stringify(localStorage)).not.toContain('private-password');
  });
  it('does not remember failed credentials and explains timeouts without retrying', async () => {
    const login = vi.fn(async () => {throw new LoginTimeoutError();});
    renderLogin(fakeClient({login}));
    fireEvent.input(screen.getByLabelText('Email or username'), {target:{value:'unknown@example.org'}});
    fireEvent.input(screen.getByLabelText('Password'), {target:{value:'wrong'}});
    fireEvent.click(screen.getByRole('button',{name:'Sign in'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('No automatic retry');
    expect(rememberedSignins()).toEqual([]);
    expect(login).toHaveBeenCalledOnce();
  });
  it('fills only the remembered address and lets the user forget it', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({rememberSignins:true}))));
    rememberSuccessfulSignin('alice@example.test');
    renderLogin(fakeClient());
    fireEvent.input(screen.getByLabelText('Password'), {target:{value:'old-password'}});
    fireEvent.click(await screen.findByRole('button', {name:'Previous sign-ins'}));
    expect(screen.queryByText(/Addresses used successfully/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'alice@example.test'}));
    expect(screen.getByLabelText('Email or username')).toHaveValue('alice@example.test');
    expect(screen.getByLabelText('Password')).toHaveValue('');
    expect(screen.queryByRole('button', {name:'alice@example.test'})).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', {name:'Previous sign-ins'}));
    fireEvent.click(screen.getByRole('button',{name:/Forget.*alice@example.test/}));
    expect(rememberedSignins()).toEqual([]);
    expect(screen.queryByText('Previous sign-ins')).not.toBeInTheDocument();
  });
});

it('hides and purges saved addresses when the administrator disables remembering', async () => {
  rememberSuccessfulSignin('alice@example.test');
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({rememberSignins:false,showRememberedHint:true}))));
  renderLogin(fakeClient());
  await vi.waitFor(() => expect(rememberedSignins()).toEqual([]));
  expect(screen.queryByRole('button',{name:'Previous sign-ins'})).not.toBeInTheDocument();
});
it('shows the optional saved-address explanation only when enabled', async () => {
  rememberSuccessfulSignin('alice@example.test');
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({rememberSignins:true,showRememberedHint:true}))));
  renderLogin(fakeClient());
  fireEvent.click(await screen.findByRole('button',{name:'Previous sign-ins'}));
  expect(screen.getByText(/Addresses used successfully/)).toBeInTheDocument();
});
