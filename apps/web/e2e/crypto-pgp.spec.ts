import { FRAME_TIP_STYLE } from '../src/viewers/frameTooltip.ts';
import { assertPinnedReaderScript } from './readerScript.ts';
import { test, expect } from '@playwright/test';
import {
  engineLogin,
  ENGINE_CREDS,
  gotoKeys,
  generatePgpKey,
  uid,
  waitForInboxMessage,
  openMessage,
} from './crypto-helpers.ts';
import { selectComposeFormat, selectSelfSender, composeSurface, readerContent } from './helpers.ts';

/**
 * V4 headline live E2E (plan §3 e10, DoD OpenPGP): a full browser-side PGP
 * round-trip through the REAL UI + REAL WASM worker + REAL engine.
 *
 *   generate a key in the browser (real WASM keygen)
 *     → compose to self, the E2EE/TLS/mixed banner goes live from CryptoKey/lookup
 *     → toggle encrypt (real WASM encrypts the body client-side)
 *     → Send (the armored ciphertext is submitted over SMTP → loops back to the
 *       IMAP inbox through mw-engine)
 *     → open the received message → Decrypt with the passphrase (real WASM decrypt,
 *       using the key's opaque encryptedPrivateBackup) → the plaintext renders.
 *
 * The encrypted plaintext is deliberately HTML carrying a <script> + an inline
 * handler: the decrypted body is sanitized IN THE CRYPTO WORKER (mw-sanitize wasm,
 * §1.3) before it reaches the sandboxed iframe, so the round-trip ALSO proves the
 * decrypted-HTML sanitization (plan §3 e10 item 2) in one send.
 *
 * Serial + single test: exactly one own PGP key is minted for the self address, so
 * both the encrypt (CryptoKey/lookup, newest-own-first) and the decrypt (first own
 * key with a private backup) resolve to the SAME keypair deterministically.
 */
test.describe.configure({ mode: 'serial' });

test('PGP: generate → encrypt → send → decrypt-on-receipt (round-trip + in-worker sanitize)', async ({
  page,
}) => {
  test.setTimeout(150_000); // real WASM keygen + SMTP undo-hold + IMAP loopback

  const token = uid();
  const subject = `PGP round-trip ${token}`;
  const marker = `SECRET_${token}`;
  const boldMarker = `BOLD_${token}`;
  const passphrase = `e2e-pgp-pass-${token}`;
  // The plaintext is HTML with a hostile <script> + inline handler that the
  // in-worker sanitizer must strip on decrypt, plus two visible markers.
  //
  // The last three constructs are a FRESHNESS probe for the committed wasm guest
  // (t24-e13). `mw_sanitize_bg.wasm` is a committed binary and had silently fallen
  // three releases behind `crates/mw-sanitize/src`: the shipped guest predated
  // `db57bc0` (CSS parse + property allowlist: drop positioning and `@import`,
  // clamp `z-index`) and `06628e5` (26.16 tracker markers). Because this guest is
  // what sanitizes DECRYPTED E2EE mail, a stale one means decrypted mail gets a
  // weaker policy than server-sanitized mail — and the old suite passed anyway,
  // since it only asserted the <script>/handler stripping that every version did.
  // These three make a stale guest FAIL here, in the live round-trip, rather than
  // pass quietly.
  const plaintextHtml =
    `<p>${marker}</p>` +
    `<script>window.__pwned_${token}=1</script>` +
    `<b onclick="window.__pwned_${token}=2">${boldMarker}</b>` +
    `<style>@import url("https://evil.example/x.css");</style>` +
    `<div style="position:fixed;z-index:999999">overlay</div>` +
    `<img src="https://tracker.evil.example/p.gif">`;

  await engineLogin(page);

  // 1) Generate a real OpenPGP key in the browser for our own address.
  await gotoKeys(page);
  await generatePgpKey(page, { email: ENGINE_CREDS.selfAddress, passphrase, name: 'Test User' });

  // 2) Compose to self; the crypto banner must detect the recipient key (e2ee).
  await page.getByRole('button', { name: 'Compose', exact: true }).click();
  // Compose is a workspace tab region (af880dc1), not a modal dialog.
  const dialog = composeSurface(page);
  await expect(dialog).toBeVisible();
  await selectSelfSender(dialog);
  await selectComposeFormat(page, dialog, 'plain');
  await dialog.getByLabel('To', { exact: true }).fill(ENGINE_CREDS.selfAddress);
  await dialog.getByLabel('Subject', { exact: true }).fill(subject);
  await dialog.getByLabel('Body', { exact: true }).fill(plaintextHtml);

  // The crypto/DLP controls sit on the compose ribbon's Security tab (e0c99a79).
  await dialog.getByRole('tab', { name: 'Security', exact: true }).click();

  const banner = dialog.locator('[data-testid="compose-crypto-banner"]');
  await expect(banner).toHaveAttribute('data-capability', 'e2ee', { timeout: 20_000 });

  // 3) Toggle encrypt → the worker encrypts the body client-side (real WASM).
  await dialog.locator('[data-testid="encrypt-toggle"]').check();
  // The ribbon shows a check beside the toggle; the text is the toggle's description (t38-e5).
  await expect(dialog.locator('[data-testid="encrypted-draft-indicator"]')).toHaveText('Draft encrypted on this device.', {
    timeout: 20_000,
  });
  await expect(dialog.locator('[data-testid="encrypt-toggle"]')).toHaveAccessibleDescription('Draft encrypted on this device.');
  await expect(dialog.locator('.cmpcrypto-toggle__drafted')).toBeVisible();

  // 4) Send the armored ciphertext; it goes out over SMTP and loops back.
  await dialog.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(dialog).toBeHidden();

  // 5) The received message arrives in the inbox; open it.
  await waitForInboxMessage(page, subject);
  await openMessage(page, subject);

  // The reader recognizes the PGP armor and shows the unlock affordance.
  const decrypt = page.locator('[data-testid="reader-decrypt"]');
  await expect(decrypt).toBeVisible();

  // 6) Decrypt with the passphrase (real WASM, own key's encryptedPrivateBackup).
  await page.locator('[data-testid="decrypt-passphrase"]').fill(passphrase);
  await page.locator('[data-testid="decrypt-submit"]').click();

  // The plaintext renders in the sandboxed body iframe. The decrypted HTML was
  // sanitized in-worker: the markers survive, the <script>/handler/alert do NOT.
  // (The content frame is nested in the reader's wrapper frame since 99f51b81.)
  const content = await readerContent(page);
  const frame = content.contentFrame();
  await expect(frame.getByText(marker)).toBeVisible({ timeout: 20_000 });
  await expect(frame.getByText(boldMarker)).toBeVisible();

  // Assert the sanitization stripped the hostile bits from the rendered srcdoc.
  const srcdoc = await assertPinnedReaderScript(content, (await content.getAttribute('srcdoc')) ?? '');
  expect(srcdoc).not.toContain('<script');
  expect(srcdoc).not.toContain('__pwned');
  expect(srcdoc.toLowerCase()).not.toContain('onclick');

  // ── Freshness of the in-worker guest (t24-e13) ───────────────────────────
  // Each assertion fails against the guest that shipped before this lane, so a
  // stale `mw_sanitize_bg.wasm` cannot pass this spec.
  //   db57bc0 — the CSS allowlist:
  expect(srcdoc, '@import must be dropped').not.toContain('@import');
  expect(srcdoc, 'external stylesheet host must not survive').not.toContain('evil.example/x.css');
  // The trusted tooltip alone uses fixed positioning. Match its complete CSS
  // so any additional fixed declaration in decrypted mail still fails.
  expect(srcdoc.replace(FRAME_TIP_STYLE, ''), 'position:fixed must be dropped (overlay/clickjacking)').not.toMatch(
    /position\s*:\s*fixed/i,
  );
  expect(srcdoc, 'z-index must be clamped to MAX_Z_INDEX').not.toContain('999999');
  //   06628e5 — the blocked-remote-image marker, which the reader's
  //   "N trackers blocked" UI reads. It reports the host and, by construction,
  //   never carries a loadable URL — so assert both halves.
  expect(srcdoc, 'blocked-host breadcrumb must be emitted').toContain(
    'data-mw-blocked-host="tracker.evil.example"',
  );
  expect(srcdoc, 'the breadcrumb must not be loadable').not.toMatch(
    /(?:src|href)\s*=\s*["'][^"']*tracker\.evil/i,
  );

  // The window global the script would have set must NOT exist (only the
  // pinned reader script may run in the sandbox).
  // `Window` has no string index signature, so the cast needs `unknown` in between.
  const leaked = await page.evaluate(
    (t) => (window as unknown as Record<string, unknown>)[`__pwned_${t}`],
    token,
  );
  expect(leaked).toBeUndefined();
});
