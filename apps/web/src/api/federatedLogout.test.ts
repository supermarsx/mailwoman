import { afterEach, expect, it, vi } from 'vitest';
import { createRoot } from 'solid-js';
import { createClient } from './client.ts';
import { logoutDestination } from './federatedLogout.ts';
import { withSessionCache } from './sessionCache.ts';
import { createAdminSlice, createHttpAdminApi } from '../state/slices/admin.ts';
import { createAppState } from '../state/store.ts';
import { makeClient } from '../components/appHarness.tsx';
import * as navigation from './federatedLogout.ts';

const logoutUrl = 'https://auth.example.org/application/o/mailwoman/end-session/?client_id=mailwoman';
afterEach(() => {vi.restoreAllMocks();vi.unstubAllGlobals();});

it('clears the local session before navigating and skips navigation for expiry', async () => {
  await createRoot(async dispose => {
    try {
      const client = makeClient();
      const app = createAppState(client);
      const admin = createAdminSlice(createHttpAdminApi(''));
      const redirect = vi.spyOn(navigation, 'finishFederatedLogout').mockImplementation(() => {
        expect(app.me()).toBeNull();
        expect(admin.session()).toBeNull();
      });
      vi.mocked(client.logout).mockResolvedValue(logoutUrl);
      await app.login({username:'user@example.org', password:'p'});
      await app.logout('expired');
      expect(redirect).not.toHaveBeenCalled();
      await app.login({username:'user@example.org', password:'p'});
      await app.logout();
      expect(redirect).toHaveBeenCalledWith(logoutUrl);
      vi.stubGlobal('fetch', vi.fn(async () => Response.json({username:'admin', logoutUrl})));
      await admin.loadSession();
      expect(admin.session()?.username).toBe('admin');
      await admin.logout();
      expect(redirect).toHaveBeenCalledTimes(2);
      expect(redirect).toHaveBeenLastCalledWith(logoutUrl);
    } finally { dispose(); }
  });
});

it('propagates the provider URL for both browser clients, but keeps native bearer sign-out local', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ok:true, logoutUrl})));
  expect(await withSessionCache(createClient(''), '').logout()).toBe(logoutUrl);
  expect(await createHttpAdminApi('').logout()).toBe(logoutUrl);
  const clearToken = vi.fn();
  const native = createClient('', { token: async () => 'native', clearToken });
  expect(await native.logout()).toBeUndefined();
  expect(clearToken).toHaveBeenCalledOnce();
});

it('keeps sign-out local for 204, invalid destinations, or unexpected parameters', async () => {
  expect(await logoutDestination(new Response(null, {status:204}))).toBeUndefined();
  expect(await logoutDestination(new Response('invalid'))).toBeUndefined();
  for (const url of [
    'javascript:alert(1)', '//external.test', 'http://auth.example.org/?client_id=test',
    'https://user@auth.example.org/?client_id=test', logoutUrl + '#token',
    logoutUrl + '&post_logout_redirect_uri=https://external.test', logoutUrl + '&id_token_hint=private',
  ]) {
    expect(await logoutDestination(Response.json({logoutUrl:url}))).toBeUndefined();
  }
});
