import { test, expect } from '@playwright/test';
import { CREDS, composeSurface, login, messageRow, sidebarInbox } from './helpers.ts';

test.describe('happy path', () => {
  test('login -> read a message -> compose + send -> appears in Sent', async ({ page }) => {
    await login(page);

    // Mailbox sidebar shows both seeded mailboxes.
    await expect(sidebarInbox(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sent' })).toBeVisible();

    // The seeded inbox messages are listed (proves the real Email/query+get proxy).
    await expect(messageRow(page, 'Welcome to Mailwoman')).toBeVisible();
    await expect(messageRow(page, 'Your invoice is ready')).toBeVisible();

    // Open a benign message; its sanitized body renders in the sandboxed message
    // frame nested in the reader's wrapper frame (fbbf97a4 / 99f51b81).
    await messageRow(page, 'Welcome to Mailwoman').click();
    await expect(page.getByRole('heading', { name: 'Welcome to Mailwoman' })).toBeVisible();
    await expect(page.locator('iframe[title="Message body"]')).toBeVisible();
    const frame = page.frameLocator('iframe[title="Message body"]').locator('iframe[title="Message content"]');
    await expect
      .poll(async () => await frame.getAttribute('srcdoc'))
      .toContain('welcome aboard');

    // Compose a unique message to self and send it (real Email/set + EmailSubmission/set).
    const subject = `E2E ${Date.now()}`;
    await page.getByRole('button', { name: 'Compose' }).click();
    const dialog = composeSurface(page);
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('To', { exact: true }).fill(CREDS.username);
    await dialog.getByLabel('Subject', { exact: true }).fill(subject);
    await dialog.frameLocator('iframe[title="Visual editor"]').getByRole('textbox', { name: 'Body', exact: true }).fill('Hello from the E2E happy path.');
    await dialog.getByRole('button', { name: 'Send', exact: true }).click();

    // Compose closes on a successful send.
    await expect(dialog).toBeHidden();

    // Navigate to Sent and confirm the sent message is there after the re-query.
    await page.getByRole('button', { name: 'Sent' }).click();
    await expect(messageRow(page, subject)).toBeVisible();
  });
});
