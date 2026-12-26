import { test, expect } from '../csrf.ts';
import { ADMIN } from './admin-path.ts';
import { observeBanWrites } from './observeBanWrites.ts';

test('IP bans use a dedicated guarded editor and searchable expiry table @phone', async ({ page }) => {
  const writes = observeBanWrites(page);
  await page.goto(ADMIN);
  await page.getByLabel('Admin username').fill('root');
  await page.getByLabel('Password', { exact: true }).fill('hunter2');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toHaveCount(0);
  await page.goto(`${ADMIN}#/security/bans`);
  await expect(page.getByLabel('IP address')).toHaveCount(0);
  await page.getByRole('button', { name: 'Add ban', exact: true }).click();
  await expect(page).toHaveURL(/#\/security\/bans\/new$/);
  await page.getByLabel('IP address').fill('192.0.2.199');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  const leave = page.getByRole('alertdialog', { name: 'Leave this page?' });
  await expect(leave).toBeVisible();
  await leave.getByRole('button', { name: 'Leave and discard changes' }).click();
  await page.getByRole('button', { name: 'Add ban', exact: true }).click();
  const ip = `192.0.2.${test.info().project.name === 'chromium' ? 201 : test.info().project.name === 'firefox' ? 202 : 203}`;
  await page.getByLabel('IP address').fill(ip);
  await page.getByLabel('Reason', { exact: true }).fill('Browser acceptance fixture');
  await page.getByLabel("Expiry (this device's local time)").fill('2099-01-01T12:00');
  await page.screenshot({ path: test.info().outputPath('ban-editor.png'), fullPage: true });
  await page.getByRole('button', { name: 'Save IP ban' }).click();
  const proof = page.getByRole('dialog', { name: 'Confirm it is you' });
  await proof.getByRole('textbox', { name: 'Password', exact: true }).fill('hunter2');
  await proof.getByRole('button', { name: 'Confirm and continue' }).click();
  await expect.poll(() => writes).toEqual([
    { method: 'POST', path: `${ADMIN}/bans`, csrf: true, status: 403 },
    { method: 'POST', path: `${ADMIN}/bans`, csrf: true, status: 204 },
  ]);
  await expect(page).toHaveURL(/#\/security\/bans$/);
  await page.getByRole('searchbox', { name: 'Search IP bans' }).fill(ip);
  const table = page.getByRole('table', { name: 'IP ban list' });
  await expect(table.getByText(ip, { exact: true })).toBeVisible();
  await expect(table).toContainText('Active until');
  await page.reload();
  await expect(page.getByRole('button', { name: `Unban ${ip}` })).toBeVisible();
  await page.getByRole('table', { name: 'IP ban list' }).scrollIntoViewIfNeeded();
  await page.getByRole('heading', { name: 'IP ban list', exact: true }).locator('..').screenshot({ path: test.info().outputPath('ban-table.png') });
  await page.getByRole('button', { name: `Unban ${ip}` }).click();
  await expect.poll(() => writes.at(-1)).toEqual({ method: 'DELETE', path: `${ADMIN}/bans/${ip}`, csrf: true, status: 204 });
  await expect(page.getByRole('button', { name: `Unban ${ip}` })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
