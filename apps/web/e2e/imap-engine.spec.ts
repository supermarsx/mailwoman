import { test, expect } from '@playwright/test';
import { ENGINE_CREDS, selectSelfSender, finishSelfSend, composeSurface, engineLogin, messageRow, sidebarInbox } from './helpers.ts';

/**
 * V1 engine-mode E2E: the SAME unmodified web UI, driven against mw-server in
 * MW_MODE=engine talking to a REAL IMAP/SMTP server (Greenmail) through
 * mw-engine — not the V0 JMAP mock. baseURL is :8090 (the `engine` project).
 *
 * The SERVER (not the browser) dials Greenmail over the compose network at the
 * stack's `MW_UPSTREAM_DEFAULT` (`imap://greenmail:3143`); the login screen asks
 * only for the user name and the password (t32-h9). Greenmail's login name is the
 * bare local part `testuser` (NOT the full address). `engineLogin` and
 * `ENGINE_CREDS` in helpers.ts sign in with those; it returns once
 * Compose and the sidebar's Inbox — from a real IMAP LIST/SELECT, role=inbox via
 * SPECIAL-USE — are on screen.
 *
 * This genuinely exercises the real seams:
 *   - IMAP LIST/SELECT -> the sidebar mailbox list (Inbox, role from SPECIAL-USE)
 *   - SMTP submission (mw-smtp -> Greenmail :3025) for the composed message
 *   - IMAP APPEND + SELECT/FETCH + MIME parse (mw-mime) for the message that
 *     comes back, sanitized and rendered in the sandboxed reader iframe.
 *
 * Greenmail's INBOX starts empty (fresh account), so there is nothing preseeded
 * to click. The spec therefore does the self-send-then-appears flow: compose a
 * uniquely-subjected message addressed to the account itself, send it, and
 * assert it turns up in the mailbox — proving send AND receive AND read.
 */

test.describe('IMAP account through the unmodified web UI (engine mode)', () => {
  test('login -> real IMAP mailbox -> compose+send via SMTP -> arrives, MIME-parsed, in the sandboxed reader', async ({
    page,
  }) => {
    await engineLogin(page);

    // Sidebar mailbox list is the real IMAP folder list (Inbox at minimum).
    await expect(sidebarInbox(page)).toBeVisible();

    // Compose a NEW message addressed to the account itself. The subject is
    // unique so the assertion is immune to any leftover/seeded mail.
    const subject = `V1-E2E ${Date.now()}`;
    const bodyText = `engine-mode round trip ${subject}`;

    await page.getByRole('button', { name: 'Compose', exact: true }).click();
    const dialog = composeSurface(page);
    await expect(dialog).toBeVisible();
    await selectSelfSender(page, dialog);
    await dialog.getByLabel('To', { exact: true }).fill(ENGINE_CREDS.selfAddress);
    await dialog.getByLabel('Subject', { exact: true }).fill(subject);
    await dialog.frameLocator('iframe[title="Visual editor"]').getByRole('textbox', { name: 'Body', exact: true }).fill(bodyText);
    await dialog.getByRole('button', { name: 'Send', exact: true }).click();

    // Dialog closes only on a successful Email/set + EmailSubmission/set (the
    // send actually went out through mw-smtp to Greenmail).
    await finishSelfSend(page, dialog);

    // The self-addressed message is delivered by Greenmail and ingested by the
    // engine's sync. Sync is poll-based, so re-select Inbox until it appears.
    await expect(async () => {
      await sidebarInbox(page).click();
      await expect(messageRow(page, subject)).toBeVisible({ timeout: 3_000 });
    }).toPass({ timeout: 30_000 });

    // Open it: the raw RFC822 was fetched over IMAP, parsed by mw-mime, and the
    // body sanitized. Only the pinned bridge runs in the opaque message frame.
    // Since fbbf97a4 / 99f51b81 that frame sits inside a fixed wrapper
    // (/api/rc/frame, `sandbox="allow-scripts"`, opaque origin, runs only its
    // bridge) which hands it the sanitized document by postMessage.
    await messageRow(page, subject).click();
    await expect(page.getByRole('heading', { name: subject })).toBeVisible();

    const wrapper = page.locator('iframe[title="Message body"]');
    await expect(wrapper).toBeVisible();
    await expect(wrapper).toHaveAttribute('src', /\/api\/rc\/frame(\?[^#]*)?#/);
    const wrapperSandbox = await wrapper.getAttribute('sandbox');
    expect(wrapperSandbox).not.toBeNull();
    expect(wrapperSandbox).not.toContain('allow-same-origin');

    const frame = page.frameLocator('iframe[title="Message body"]').locator('iframe[title="Message content"]');
    const sandbox = await frame.getAttribute('sandbox');
    expect(sandbox).not.toBeNull();
    expect(sandbox).toBe('allow-scripts');
    expect(sandbox).not.toContain('allow-same-origin');

    // The MIME-parsed, sanitized body content is present in the frame.
    await expect.poll(async () => await frame.getAttribute('srcdoc')).toContain(bodyText);
  });
});
