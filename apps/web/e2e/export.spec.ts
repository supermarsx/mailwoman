import { test, expect, type Page } from './csrf.ts';
import { ENGINE_CREDS, openReaderExport, engineLogin, injectViaSmtp, messageRow, waitForInboxMessage } from './helpers.ts';
import { readFile } from 'node:fs/promises';

/**
 * V2 export (plan §8 / DoD). Two paths:
 *  - the mounted Reader "Export" toolbar button -> a `.eml` browser download of
 *    the whole message (fetched over the JMAP blob downloadUrl, message/rfc822);
 *  - the server export endpoint GET /api/export/{id}?format=eml|mbox (engine
 *    mode, e14) -> asserts the raw-EML and mbox byte shapes directly.
 */

const CAP = ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail'];

async function jmap(
  page: Page,
  method: string,
  args: Record<string, unknown>,
  callId: string,
): Promise<Record<string, unknown>> {
  const res = await page.request.post('/jmap/api', {
    data: { using: CAP, methodCalls: [[method, args, callId]] },
  });
  const body = await res.json();
  return body.methodResponses.find((m: unknown[]) => m[2] === callId)![1];
}

/** The first Email id in the Inbox (an unfiltered Email/query returns none — the
 *  engine needs an inMailbox filter). */
async function firstInboxEmailId(page: Page): Promise<string> {
  const session = await (await page.request.get('/jmap/session')).json();
  const accountId: string = session.primaryAccounts['urn:ietf:params:jmap:mail'];
  const boxes = (await jmap(page, 'Mailbox/get', { accountId }, 'c0')).list as { id: string; role: string }[];
  const inbox = boxes.find((b) => b.role === 'inbox')!.id;
  const q = await jmap(page, 'Email/query', { accountId, filter: { inMailbox: inbox }, limit: 1 }, 'q');
  // `noUncheckedIndexedAccess`: an empty Inbox would otherwise return `undefined`
  // and fail later with a confusing error; say what actually went wrong here.
  const id = (q.ids as string[])[0];
  if (id === undefined) throw new Error('export.spec: the Inbox has no message to export');
  return id;
}

test.describe.configure({ mode: 'serial', retries: 2 });

test.describe('V2 export (engine mode)', () => {
  test('Reader "Export" downloads the message as .eml', async ({ page }) => {
    test.slow();
    await engineLogin(page);

    const subject = `Export ${Date.now()}`;
    await injectViaSmtp({ from: 'Exporter <exp@example.org>', subject, text: `export body ${subject}` });
    await waitForInboxMessage(page, subject, 90_000);

    await messageRow(page, subject).first().click();
    await expect(page.getByRole('heading', { name: subject })).toBeVisible();

    // Since d15a2621 the toolbar button opens the export dialog, and the
    // download it starts is a protected action (7e9af0d0): the server asks the user to
    // confirm their password first.
    await openReaderExport(page);
    const dialog = page.getByRole('dialog', { name: 'Export', exact: true });
    await expect(dialog.getByRole('radio', { name: 'This message' })).toBeChecked();
    await expect(dialog.getByRole('combobox', { name: 'Format' })).toHaveValue(/eml/i);
    const pendingDownload = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Export', exact: true }).click();
    const proof = page.getByRole('dialog', { name: 'Confirm it is you' });
    await proof.getByLabel('Password', { exact: true }).fill(ENGINE_CREDS.password);
    await proof.getByRole('button', { name: 'Confirm and continue', exact: true }).click();
    const download = await pendingDownload;
    expect(download.suggestedFilename()).toMatch(/\.eml$/i);

    // The downloaded bytes are the real RFC822 message (correct content).
    const path = await download.path();
    const content = await readFile(path, 'utf8');
    expect(content).toContain(`Subject: ${subject}`);
    expect(content).toContain(`export body ${subject}`);
  });

  test('export endpoint serves EML and mbox with correct bytes', async ({ page }) => {
    await engineLogin(page);
    const id = await firstInboxEmailId(page);

    // Export is a protected action (7e9af0d0): without a fresh step-up the server
    // refuses it and names the confirmation methods; the password confirms it.
    const refused = await page.request.get(`/api/export/${id}?format=eml`);
    expect(refused.status()).toBe(403);
    expect(((await refused.json()) as { code?: string }).code).toBe('step_up_required');
    const proof = await page.request.post('/api/security/step-up', { data: { password: ENGINE_CREDS.password } });
    expect(proof.status(), `step-up ⇒ ${proof.status()} ${await proof.text()}`).toBe(200);

    // EML: raw RFC822 (has header lines).
    const eml = await page.request.get(`/api/export/${id}?format=eml`);
    expect(eml.ok()).toBeTruthy();
    const emlText = await eml.text();
    expect(emlText).toMatch(/^(From|Subject|Date|To|Received|MIME-Version):/im);

    // mbox: the same message wrapped with a `From ` separator line at the top.
    const mbox = await page.request.get(`/api/export/${id}?format=mbox`);
    expect(mbox.ok()).toBeTruthy();
    expect(await mbox.text()).toMatch(/^From /);
  });
});
