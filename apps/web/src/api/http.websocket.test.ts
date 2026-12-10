import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {apiFetch} from './http.ts';
import {ApiError} from './errors.ts';
import {activateAccountPreferences,preferenceAccount,suspendAccountPreferences} from './accountPreferenceLifecycle.ts';
import * as actions from './websocketActions.ts';
import * as configuration from './settings.ts';

const transport = {action: vi.fn()};

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), {
  status, headers: {'content-type': 'application/json'},
});
beforeEach(() => {
  transport.action.mockReset();
  vi.spyOn(actions, 'websocketAction').mockImplementation(transport.action);
  vi.spyOn(configuration, 'settings').mockReturnValue({
    'realtime.actions.enabled': {value: true, source: 'global', locked: false},
    'realtime.actions.preferWebSocket': {value: true, source: 'global', locked: false},
  });
  document.cookie = 'mw_csrf=old; Path=/';
});
afterEach(() => {
  suspendAccountPreferences();
  document.cookie = 'mw_csrf=; Max-Age=0; Path=/';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('keeps a settings save on the action transport after a confirmed CSRF refusal', async () => {
  transport.action
    .mockResolvedValueOnce(json(403, {error: 'missing or invalid CSRF token'}))
    .mockResolvedValueOnce(json(200, {value: 'split'}));
  const fetch = vi.fn().mockImplementation(async () => {
    document.cookie = 'mw_csrf=fresh; Path=/';
    return json(200, {csrfToken: 'fresh'});
  });
  vi.stubGlobal('fetch', fetch);
  const response = await apiFetch('/api/settings/mail.reader.layout', {
    method: 'PUT', headers: {'content-type': 'application/json'}, body: '"split"',
  });
  expect(await response.json()).toEqual({value: 'split'});
  expect(transport.action).toHaveBeenCalledTimes(2);
  const retry = transport.action.mock.calls[1]!;
  expect(retry[0]).toBe('/api/settings/mail.reader.layout');
  expect(new Headers(retry[1].headers).get('x-csrf-token')).toBe('fresh');
  expect(retry[1].body).toBe('"split"');
  // The fresh session proof is the sole bootstrap HTTP read. The save itself
  // must not silently switch to fetch after its initial transport was chosen.
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch.mock.calls[0]![0]).toBe('/api/me');
});

it('does not fall back to HTTP after a sent action loses its acknowledgement', async () => {
  const unknown = new ApiError(503, 'Action outcome unknown', {code: 'outcomeUnknown'});
  transport.action.mockRejectedValue(unknown);
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  await expect(apiFetch('/api/account/drafts', {
    method: 'POST', headers: {'content-type': 'application/json'}, body: '{}',
  })).rejects.toMatchObject({code: 'outcomeUnknown'});
  expect(transport.action).toHaveBeenCalledTimes(1);
  expect(fetch).not.toHaveBeenCalled();
});

it.each([true, false])('checks linked mailbox status using a ready socket when available (%s)', async (ready) => {
  activateAccountPreferences('primary', 'primary-authority');
  const target = {linkId:'linked-mailbox',accountId:'linked-account',storageAuthority:'linked-authority',owner:preferenceAccount()!};
  const body = {accountId:target.accountId,upstream:true,folders:[]};
  transport.action.mockResolvedValue(ready ? json(200, body) : null);
  const fetch = vi.fn(async (_input: string, _init?: RequestInit) => json(200, body));
  vi.stubGlobal('fetch', fetch);
  const response = await apiFetch('/api/mail/status', {
    method:'POST',mailboxTarget:target,headers:{'content-type':'application/json'},body:JSON.stringify({accountId:target.accountId}),
  });
  expect(response.status).toBe(200);
  expect(transport.action).toHaveBeenCalledOnce();
  expect(transport.action.mock.calls[0]![5]).toBe(true);
  expect(fetch).toHaveBeenCalledTimes(ready ? 0 : 1);
  const headers = new Headers((ready ? transport.action.mock.calls[0] : fetch.mock.calls[0])?.[1]?.headers);
  expect(headers.get('x-csrf-token')).toBe('old');
  expect(headers.get('x-mailwoman-link')).toBe(target.linkId);
  expect(headers.get('x-mailwoman-account')).toBe(target.accountId);
  expect(headers.get('x-mailwoman-storage-authority')).toBe(target.storageAuthority);
});

it('bootstraps settings over the default action transport when a session proof exists', async () => {
  vi.mocked(configuration.settings).mockReturnValue({});
  transport.action.mockResolvedValue(json(200, {settings: {}}));
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  await expect((await apiFetch('/api/settings')).json()).resolves.toEqual({settings: {}});
  expect(transport.action).toHaveBeenCalledTimes(1);
  expect(fetch).not.toHaveBeenCalled();
});

it('honors an explicit HTTP preference and does not try an anonymous bootstrap socket', async () => {
  vi.mocked(configuration.settings).mockReturnValue({
    'realtime.actions.preferWebSocket': {value: false, source: 'user', locked: false},
  });
  const fetch = vi.fn().mockImplementation(async () => json(200, {settings: {}}));
  vi.stubGlobal('fetch', fetch);
  await apiFetch('/api/settings');
  vi.mocked(configuration.settings).mockReturnValue({});
  document.cookie = 'mw_csrf=; Max-Age=0; Path=/';
  await apiFetch('/api/settings');
  expect(transport.action).not.toHaveBeenCalled();
  expect(fetch).toHaveBeenCalledTimes(2);
});
