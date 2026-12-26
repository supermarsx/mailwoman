import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {activateAccountPreferences, suspendAccountPreferences} from '../../api/accountPreferenceLifecycle.ts';
import {fetchSessionAlerts, acknowledgeSessionAlerts} from './sessionAlertsModel.ts';

const request = vi.hoisted(() => vi.fn<() => Promise<Response>>());
vi.mock('../../api/http.ts', () => ({apiFetch: request}));
const response = () => Response.json({notices: [], unread: 2});
beforeEach(() => {
  request.mockReset().mockImplementation(async () => response());
  activateAccountPreferences('alice','test-storage-authority-alice');
});
afterEach(() => suspendAccountPreferences());

it('shares overlapping reads only, and retries after a failure', async () => {
  const first = fetchSessionAlerts();
  expect(fetchSessionAlerts()).toBe(first);
  expect((await first).unread).toBe(2);
  request.mockResolvedValueOnce(new Response(null, {status:503}));
  await expect(fetchSessionAlerts()).rejects.toThrow('503');
  await fetchSessionAlerts();
  expect(request).toHaveBeenCalledTimes(3);
});

it('does not reuse reads after an account switch or a successful acknowledgement', async () => {
  let release!: (value: Response) => void;
  request.mockImplementationOnce(() => new Promise(resolve => {release = resolve;}));
  const old = fetchSessionAlerts();
  suspendAccountPreferences();
  activateAccountPreferences('alice','test-storage-authority-alice');
  const current = fetchSessionAlerts();
  expect(current).not.toBe(old);
  release(response());
  await expect(old).rejects.toMatchObject({name:'AbortError'});
  await current;
  const ack = acknowledgeSessionAlerts({all:true});
  const during = fetchSessionAlerts();
  await ack;
  const after = fetchSessionAlerts();
  expect(after).not.toBe(during);
  await Promise.all([during, after]);
});
