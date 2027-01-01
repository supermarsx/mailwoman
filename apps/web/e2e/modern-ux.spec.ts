import { test, expect } from '@playwright/test';
import {
  engineLogin,
  composeSelf,
  waitForInboxMessage,
  messageRow,
  messageSlot,
  sidebarInbox,
} from './helpers.ts';

/**
 * V2 modern-mail UX, end-to-end against the REAL engine stack (mw-server in
 * MW_MODE=engine over Greenmail, :8090 — the `engine` project). These drive the
 * genuinely-wired UX surface through the unmodified UI: the per-row action
 * cluster (tag/pin/snooze/follow-up), pinned ordering, the shared 10-second undo
 * toast, undo-send cancel, send-later + the visible Outbox, and the focused
 * inbox tabs. Nothing is stubbed — each mutation goes through the store
 * to the engine (keywords over IMAP, meta via message_meta, submissions via the
 * engine's delayed dispatcher).
 *
 * Greenmail's INBOX starts empty, so specs that act on a message first SEED one
 * by self-sending and waiting for the loopback delivery (compose→SMTP→IMAP→sync).
 */

// These tests mutate ONE shared Greenmail account (testuser), so they must not
// run concurrently — parallel IMAP/submission ops on a single account race and
// surface as `serverFail`. Serial mode matches CI (workers:1) and keeps local
// runs deterministic. Theming (theming.spec.ts) needs no account and stays
// parallel-safe. retries: seeding waits on the engine ingesting a self-sent
// message; a fresh retry recovers a transient watch-loop stall.
test.describe.configure({ mode: 'serial', retries: 2 });

test.describe('V2 modern mail UX (engine mode)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addLocatorHandler(page.getByRole('dialog', { name: 'Allow notifications?', exact: true }), async dialog => {
      await dialog.getByRole('button', { name: 'Not now', exact: true }).click();
    });
  });

  test('tag chip + pin ordering + follow-up + undo toast on seeded messages', async ({ page }) => {
    test.slow(); // seeding waits on the undo-send hold + SMTP loopback + sync.
    await engineLogin(page);

    const stamp = Date.now();
    const older = `UX-older ${stamp}`;
    const newer = `UX-newer ${stamp}`;

    // Seed two messages; `newer` is sent last so it sorts above `older` (desc).
    await composeSelf(page, older, `body ${older}`);
    await composeSelf(page, newer, `body ${newer}`);
    await waitForInboxMessage(page, older);
    await waitForInboxMessage(page, newer);

    // The per-row action cluster sits over the bottom-right of its row and is
    // transparent until the row is hovered or focused (messageRow.css.ts); it is
    // in the accessibility tree throughout, so role queries find its buttons.
    // The handlers are fired with `dispatchEvent` rather than a pointer click:
    // the engine's sync can refresh the list between a hover and the click,
    // which remounts the row. This still runs the GENUINE store action
    // (applyTag/pinMessage/... → JMAP to the engine).
    const olderSlot = messageSlot(page, older);

    // ── Tag: open the row's Label menu and apply "Work"; a colored chip renders.
    await olderSlot.getByRole('button', { name: 'Label' }).dispatchEvent('click');
    const workItem = olderSlot.getByRole('menuitemcheckbox', { name: /Work/ });
    await expect(workItem).toBeVisible();
    await workItem.dispatchEvent('click');
    await expect(olderSlot.locator('.tag-chip[data-keyword="work"]')).toBeVisible();
    // The undo toast (components/toast) confirms the reversible action.
    await expect(page.locator('.toast', { hasText: 'Label added' })).toBeVisible();

    // ── Pin: pinning the OLDER message floats it above the newer one (ordering).
    await olderSlot.getByRole('button', { name: 'Pin', exact: true }).dispatchEvent('click');
    await expect(page.locator('.toast', { hasText: 'Pinned' })).toBeVisible();
    // Its row is now marked pinned and carries the pin indicator.
    await expect(messageRow(page, older)).toHaveClass(/list__row--pinned/);
    await expect(olderSlot.getByLabel('Pinned')).toBeVisible();
    // Pinned float: the first slot in the list is now the older (pinned) message.
    await expect(page.locator('.list__slot').first()).toContainText(older);

    // ── Follow-up: flag the newer message; the control flips to a clear-action.
    const newerSlot = messageSlot(page, newer);
    await newerSlot.getByRole('button', { name: 'Flag for follow-up' }).dispatchEvent('click');
    await page.getByRole('menuitem', { name: 'Tomorrow', exact: true }).click();
    await expect(newerSlot.getByRole('button', { name: 'Clear follow-up' })).toBeVisible();

    // ── Snooze: snoozing the newer message hides it from the list.
    await newerSlot.getByRole('button', { name: 'Snooze' }).dispatchEvent('click');
    const tomorrow = page.getByRole('menuitem', { name: 'Tomorrow', exact: true });
    await expect(tomorrow).toBeVisible();
    await tomorrow.dispatchEvent('click');
    await expect(messageSlot(page, newer)).toHaveCount(0);
    // The older (pinned) message is still shown.
    await expect(messageRow(page, older)).toBeVisible();
  });

  test('undo-send: cancel within the hold window stops delivery', async ({ page }) => {
    await engineLogin(page);

    const subject = `UndoSend ${Date.now()}`;
    await composeSelf(page, subject, 'this send will be canceled');

    const undo = page.getByRole('status').filter({ hasText: 'Message queued' });
    await expect(undo).toBeVisible();
    await undo.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(page.getByText('Message recalled. It is back in your drafts.')).toBeVisible();
    await expect(page.getByLabel('Subject', { exact: true })).toHaveValue(subject);
    await page.getByRole('tab', { name: 'Mail', exact: true }).click();

    // The Outbox (EmailSubmission/query) shows the canceled submission, not sent.
    await page.getByRole('button', { name: 'Outbox' }).click();
    const outbox = page.getByRole('region', { name: 'Outbox' });
    await expect(outbox.locator('.outbox__row[data-state="canceled"]').first()).toBeVisible();

    // And it never lands in the Inbox: give the hold window time to have elapsed.
    await sidebarInbox(page).click();
    await expect(async () => {
      await sidebarInbox(page).click();
      await expect(messageRow(page, subject)).toHaveCount(0, { timeout: 2_000 });
    }).toPass({ timeout: 20_000 });
  });

  test('send-later shows a scheduled row in the Outbox', async ({ page }) => {
    await engineLogin(page);

    // A datetime-local value ~1 day out (local wall clock; the app converts to UTC).
    const when = new Date(Date.now() + 24 * 3_600_000);
    const pad = (n: number) => String(n).padStart(2, '0');
    const local = `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}T${pad(when.getHours())}:${pad(when.getMinutes())}`;

    const subject = `SendLater ${Date.now()}`;
    await composeSelf(page, subject, 'scheduled for tomorrow', { sendLater: local });
    await expect(page.getByText('Scheduled to send', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Outbox' }).click();
    const outbox = page.getByRole('region', { name: 'Outbox' });
    await expect(outbox.locator('.outbox__row[data-state="scheduled"]').first()).toBeVisible();
    await expect(outbox.getByText('Scheduled', { exact: true }).first()).toBeVisible();
  });

  test('focused inbox exposes the two-tab split', async ({ page }) => {
    await engineLogin(page);

    // Focused inbox is opt-in: enabling it reveals the Focused/Other tablist.
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByRole('navigation', { name: 'Settings sections' }).getByRole('button', { name: 'Folders and sidebar', exact: true }).click();
    await page.getByRole('tab', { name: 'Focused inbox', exact: true }).click();
    const focus = page.getByRole('checkbox', { name: 'Focused inbox', exact: true });
    const wasEnabled = await focus.isChecked();
    await focus.check();
    await expect(focus).toBeEnabled();
    await page.getByRole('tab', { name: 'Mail', exact: true }).click();
    const tablist = page.getByRole('tablist', { name: 'Inbox filter' });
    await expect(tablist).toBeVisible();
    await expect(tablist.getByRole('tab', { name: /Focused/ })).toBeVisible();
    await expect(tablist.getByRole('tab', { name: /Other/ })).toBeVisible();

    // Switching tabs updates the active selection.
    await tablist.getByRole('tab', { name: /Other/ }).click();
    await expect(tablist.getByRole('tab', { name: /Other/ })).toHaveAttribute('aria-selected', 'true');

    // There is no unified-inbox control: a session holds one account (t28-D8).
    await expect(page.getByRole('checkbox', { name: 'Unified inbox' })).toHaveCount(0);
    if (!wasEnabled) {
      await page.getByRole('tab', { name: 'Settings', exact: true }).click();
      await focus.uncheck();
      await expect(focus).toBeEnabled();
    }
  });
});
