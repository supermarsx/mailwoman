import type { Page } from '@playwright/test';
import { ADMIN } from './admin-path.ts';

/** Some receipt tests intentionally delay HTTP requests with page.route.
 * Close only the console action channel before its ready frame so those writes
 * use the application's real HTTP fallback. No write or reply is mocked. */
export async function useAdminHttp(page: Page): Promise<void> {
  await page.routeWebSocket(url => url.pathname === `${ADMIN}/actions`, socket => socket.close());
}
