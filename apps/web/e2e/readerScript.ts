import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, type Locator } from '@playwright/test';

/** Verify the sole trusted script and its CSP before inspecting untrusted message markup. */
export async function assertPinnedReaderScript(frame: Locator, srcdoc: string): Promise<string> {
  await expect(frame).toHaveAttribute('sandbox', 'allow-scripts');
  const handler = readFileSync(new URL('../../../crates/mw-server/src/reader-address-handler.js', import.meta.url), 'utf8').replace(/\r\n?/g, '\n');
  const digest = createHash('sha256').update(handler).digest('base64');
  const scripts = await frame.contentFrame().locator('script').allTextContents();
  expect(scripts).toEqual([handler]);
  expect(srcdoc).toContain(`script-src 'sha256-${digest}'; script-src-attr 'none'`);
  const trusted = `<script>${handler}</script>`;
  expect(srcdoc).toContain(trusted);
  return srcdoc.replace(trusted, '');
}
