// Boot stability (t22-e10).
//
// `init()` treats a 401 as the logged-out ANSWER, not a failure — so anything
// that rejects out of it is a real boot failure: the server is unreachable, or
// answered something unusable. It used to be fired as `void app.init()`, which
// made such a failure an unhandled rejection, and the shell then fell through to
// the LOGIN FORM because `me()` is null either way. The user was invited to
// authenticate against a server that had just failed to answer them.
//
// The distinction is invisible to a test that only checks "some screen rendered",
// so each assertion here names WHICH screen.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@solidjs/testing-library';

const hooks = vi.hoisted(() => ({
  me: null as null | (() => Promise<unknown>),
  // Set by a test to have `me()` report network up/down to the store as the real
  // client's `guarded()` does (api/client.ts): a NetworkError reports down.
  network: null as null | Set<(up: boolean) => void>,
}));

// The boot check now waits out an unreachable server on a backoff (state/bootRetry.ts, about
// a minute in all). These tests are about what is shown once it gives up, so the wait is zero.
vi.mock('./api/recovery.ts', async (importOriginal) => ({ ...(await importOriginal<typeof import('./api/recovery.ts')>()), backoffDelay: () => 0 }));

vi.mock('./api/transport.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./api/transport.ts')>()),
  createConfiguredClient: () => ({
    login: vi.fn(),
    logout: vi.fn(async () => undefined),
    me: () => hooks.me!().then(
      (out) => { hooks.network?.forEach((l) => l(true)); return out; },
      (err: unknown) => {
        if (err instanceof Error && err.name === 'NetworkError') hooks.network?.forEach((l) => l(false));
        throw err;
      },
    ),
    session: vi.fn(async () => ({
      capabilities: {},
      accounts: {},
      primaryAccounts: {},
      username: 'me@example.org',
      apiUrl: '/a',
      downloadUrl: '/d',
      uploadUrl: '/u',
      eventSourceUrl: '/e',
      state: 's0',
    })),
    jmap: vi.fn(async () => ({ methodResponses: [], sessionState: 's' })),
    sanitize: vi.fn(async (html: string) => html),
    onNetwork: vi.fn((listener: (up: boolean) => void) => {
      hooks.network?.add(listener);
      return () => hooks.network?.delete(listener);
    }),
  }),
}));

const { App } = await import('./App.tsx');
const { ApiError, NetworkError } = await import('./api/client.ts');

beforeEach(() => {
  // The Assist gateway probe and any other boot fetch: answer, don't hang.
  globalThis.fetch = vi.fn(async () => new Response('{}', { status: 404 })) as unknown as typeof fetch;
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('boot failure is not a login prompt', () => {
  it('shows a transport failure with a retry, and NOT the login form', async () => {
    hooks.me = () => Promise.reject(new NetworkError('connect ECONNREFUSED'));

    render(() => <App />);

    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(screen.getByRole('alert').textContent).toContain('Can’t reach the server');
    // The regression this closes: a login form for a server that just failed.
    expect(screen.queryByLabelText(/password/i)).toBeNull();
    expect(screen.getByTestId('async-retry')).toBeTruthy();
  });

  it('retry re-runs the boot, and the app recovers when the server answers', async () => {
    let calls = 0;
    let down = true;
    hooks.me = () => {
      calls += 1;
      // Down through the whole backoff, then reachable and simply not authenticated.
      return down
        ? Promise.reject(new NetworkError('down'))
        : Promise.reject(new ApiError(401, 'not authenticated'));
    };

    render(() => <App />);
    await waitFor(() => expect(screen.getByTestId('async-retry')).toBeTruthy());

    const attempts = calls;
    expect(attempts).toBeGreaterThan(1);
    down = false;
    fireEvent.click(screen.getByTestId('async-retry'));

    // Recovered: the failure is gone and the ordinary logged-out screen is up.
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(calls).toBe(attempts + 1);
    await waitFor(() => expect(screen.getByLabelText(/^password$/i)).toBeTruthy());
  });

  it('a 401 is the logged-out ANSWER and still renders login, not an error', async () => {
    // The control. Without it, "shows an error when boot fails" would also hold
    // for a build that shows an error for every unauthenticated visitor.
    hooks.me = () => Promise.reject(new ApiError(401, 'not authenticated'));

    render(() => <App />);

    await waitFor(() => expect(screen.queryByTestId('async-pending')).toBeNull());
    expect(screen.queryByRole('alert')).toBeNull();
    await waitFor(() => expect(screen.getByLabelText(/^password$/i)).toBeTruthy());
  });

  it('the boot spinner is bounded like every other pending state', async () => {
    // `me()` never settles. Before, `authChecked` never flipped and the boot
    // spinner was the whole UI, permanently.
    vi.useFakeTimers();
    hooks.me = () => new Promise(() => undefined);

    render(() => <App />);
    expect(screen.getByTestId('async-pending')).toBeTruthy();

    await vi.advanceTimersByTimeAsync(15_000);

    expect(screen.queryByTestId('async-pending')).toBeNull();
    expect(screen.getByRole('alert')).toBeTruthy();
    vi.useRealTimers();
  });
});

// t32: a desktop or mobile shell talks to the server it was built or provisioned
// for, and the user cannot change it. A boot failure there shows Retry and says
// to contact the administrator; there is no way to a server field.
describe('boot in a native shell', () => {
  interface G {
    __TAURI_INTERNALS__?: unknown;
    __MW_CONFIG__?: unknown;
  }
  const g = globalThis as unknown as G;

  afterEach(() => {
    delete g.__TAURI_INTERNALS__;
    delete g.__MW_CONFIG__;
    hooks.network = null;
  });

  it('a boot failure offers Retry and the administrator line, and no Change server', async () => {
    g.__TAURI_INTERNALS__ = {};
    g.__MW_CONFIG__ = { serverUrl: 'https://mail.example.org', native: true };
    hooks.network = new Set();
    hooks.me = () => Promise.reject(new NetworkError('connect ECONNREFUSED'));

    render(() => <App />);

    await waitFor(() => expect(screen.getByTestId('async-retry')).toBeTruthy());
    expect(screen.getByTestId('async-retry')).toBeTruthy();
    expect(screen.getByTestId('boot-contact-administrator')).toHaveTextContent(
      'If this keeps happening, contact your administrator.',
    );
    expect(screen.queryByRole('button', { name: 'Change server' })).toBeNull();
    expect(screen.queryByTestId('boot-change-server')).toBeNull();
    expect(screen.queryByTestId('login-server-address')).toBeNull();
    // Only Retry: no other control on the screen. The failed request also raises
    // the "connection lost" toast, which may add nothing but its close and expand buttons
    // (desktop-e2e, CI run 40685037101, found it as an unnamed extra button).
    const region = screen.getByTestId('toast-region');
    expect(region.textContent).toContain('Connection lost');
    const buttons = screen.getAllByRole('button');
    expect(buttons.filter((b) => !region.contains(b)).map((b) => b.getAttribute('data-testid'))).toEqual(['async-retry']);
    const toastButtons = buttons.filter((b) => region.contains(b));
    expect(toastButtons.length).toBeGreaterThan(0);
    // Besides close, a toast has its expand/collapse toggle (997199693); both are named.
    for (const b of toastButtons) {
      expect(b.hasAttribute('data-toast-close') || b.hasAttribute('aria-expanded')).toBe(true);
      expect(b.getAttribute('aria-label')).toBeTruthy();
    }
  });

  it('a browser boot failure has neither Change server nor the administrator line', async () => {
    hooks.me = () => Promise.reject(new NetworkError('connect ECONNREFUSED'));

    render(() => <App />);

    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(screen.getByTestId('async-retry')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Change server' })).toBeNull();
    expect(screen.queryByTestId('boot-contact-administrator')).toBeNull();
  });

  it('a shell with no configured server says so, shows no form and requests nothing', async () => {
    g.__TAURI_INTERNALS__ = {};
    g.__MW_CONFIG__ = { serverUrl: null, native: true };
    const me = vi.fn(() => Promise.reject(new ApiError(401, 'not authenticated')));
    hooks.me = me;

    render(() => <App />);

    expect(screen.getByTestId('shell-not-configured')).toHaveTextContent(
      'This app has not been set up for a server. Contact your administrator.',
    );
    expect(document.querySelector('input')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    await Promise.resolve();
    expect(me).not.toHaveBeenCalled();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});
