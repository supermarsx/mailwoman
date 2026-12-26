import { test, expect, type Page } from '@playwright/test';

// The seeded CI stack must authenticate a real browser. Local runs can
// omit the Keycloak fixture when exercising unrelated web features.
const SAML_BEGIN = '/api/sso/corp-saml/begin';
const KC_USER = process.env['MW_SSO_KC_USER'] ?? 'ada';
const KC_PASS = process.env['MW_SSO_KC_PASS'] ?? 'keycloak-test-pw';
const KC_EMAIL = process.env['MW_SSO_KC_EMAIL'] ?? 'ada@mailwoman.test';

async function keycloakLogin(page: Page): Promise<void> {
  await page.waitForURL(/\/realms\/mailwoman\/protocol\/saml|\/login-actions\//, { timeout: 15_000 });
  await page.fill('#username', KC_USER);
  await page.fill('#password', KC_PASS);
  await page.click('#kc-login, input[type="submit"], button[type="submit"]');
}

test.describe('SSO SAML (26.9) — live Keycloak browser login', () => {
  test.beforeEach(async ({ request }, testInfo) => {
    if (process.env['MW_SSO_LIVE'] === '1') return;
    const probe = await request.get('/api/sso/providers').catch(() => null);
    test.skip(
      probe === null || !probe.ok(),
      `[t9-e6 SKIP] ${testInfo.title}: no SSO-enabled mw-server reachable (start the sso stack).`,
    );
    const body = await probe!.json();
    const hasSaml = (body.providers ?? []).some((p: { kind?: string }) => p.kind === 'saml');
    test.skip(
      !hasSaml,
      `[t9-e6 SKIP] ${testInfo.title}: no SAML provider advertised (flagged-ship: SAML may be OFF).`,
    );
  });

  test('Keycloak SAML login → ACS consumes the real signed assertion', async ({ page }) => {
    await page.goto('/');
    const samlBtn = page.locator('a[data-sso-id="corp-saml"]');
    await expect(samlBtn).toHaveAttribute('href', SAML_BEGIN);
    await samlBtn.click();

    const [callback] = await Promise.all([
      page.waitForResponse(
        (res) =>
          new URL(res.url()).pathname === '/api/sso/corp-saml/acs' &&
          res.request().method() === 'POST',
      ),
      keycloakLogin(page),
    ]);
    expect(callback.status(), 'Keycloak SAML acs accepted').toBe(303);
    await page.waitForURL((url) => url.pathname === '/' && !url.searchParams.has('sso_error'));

    const me = await page.request.get('/api/me');
    expect(me.status(), 'the SAML session authenticates /api/me').toBe(200);
    const who = (await me.json()) as { username?: string };
    expect((who.username ?? '').toLowerCase()).toBe(KC_EMAIL.toLowerCase());
  });
});
