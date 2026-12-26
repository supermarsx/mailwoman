import type { Page } from '@playwright/test';
import { ADMIN } from './admin-path.ts';

/** Admin JSON writes can use HTTP or the console's action socket. Attach before
 * opening the console so the socket is observed even if it is reused after login.
 * Keep only method, path, status and the presence of a proof, never the token. */
export function observeBanWrites(page: Page) {
  const writes: Array<{ method: string; path: string; status: number; csrf: boolean }> = [];
  const isBan = (path: string) => path === `${ADMIN}/bans` || path.startsWith(`${ADMIN}/bans/`);
  page.on('response', response => {
    const request = response.request();
    const path = new URL(response.url()).pathname;
    if (isBan(path) && request.method() !== 'GET') {
      writes.push({ method: request.method(), path, status: response.status(), csrf: !!request.headers()['x-csrf-token'] });
    }
  });
  page.on('websocket', socket => {
    if (new URL(socket.url()).pathname !== `${ADMIN}/actions`) return;
    const pending = new Map<string, { method: string; path: string; csrf: boolean }>();
    socket.on('framesent', ({ payload }) => {
      const { id, method, path, headers } = JSON.parse(String(payload));
      if (typeof path === 'string' && isBan(path) && method !== 'GET') {
        pending.set(id, { method, path, csrf: !!headers?.['x-csrf-token'] });
      }
    });
    socket.on('framereceived', ({ payload }) => {
      const { id, status, actionOutcome } = JSON.parse(String(payload));
      const write = pending.get(id);
      if (!write) return;
      pending.delete(id);
      if (actionOutcome !== 'notDispatched') writes.push({ ...write, status });
    });
  });
  return writes;
}
