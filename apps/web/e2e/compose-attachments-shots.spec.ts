// Screenshots of the composer's attachment area (t124): the matrix of the plan,
// taken from a built fixture (composeAttachmentsHarness.tsx) with no backend.
//
//   T124_SHOTS=before|after|component pnpm exec playwright test -c e2e/compose-attachments-shots.config.ts --project=chromium
//
// `before` and `after` mount the real Compose with a forward seed; `component`
// mounts the new list on its own. Images and INDEX.md are written under
// .orchestration/benchmarks/t124-20261206/shots/<run>/. T124_FIXTURE_DIR reuses a
// fixture built by an earlier run.
import { expect, test, type Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { build, loadConfigFromFile, preview, type PreviewServer } from 'vite';

const RUN = process.env['T124_SHOTS'] ?? 'component';
const ROUTE = RUN === 'component' ? 'component' : 'compose';
const OUT = resolve(`../../.orchestration/benchmarks/t124-20261206/shots/${RUN}`);
const CASES = ['one', 'five', 'many', 'near', 'over'] as const;
const WIDTHS = [1600, 1024, 768, 390] as const;
const THEMES = [['light', 'light'], ['dark', 'dark'], ['hc-light', 'high-contrast']] as const;
const AREA = '[data-testid="compose-attachments-root"], [data-testid="compose-attachments"]';
const taken: { file: string; what: string }[] = [];

test.describe('compose attachment area screenshots', () => {
  let server: PreviewServer, origin: string;
  test.beforeAll(async () => {
    const options = { outDir: process.env['T124_FIXTURE_DIR'] ?? `.orchestration/compose-attachments-shots-${process.pid}`, emptyOutDir: true };
    if (!process.env['T124_FIXTURE_DIR']) {
      const config = (await loadConfigFromFile({ command: 'build', mode: 'production' }))!.config;
      const plugins = (config.plugins ?? []).flat().filter(plugin => !(plugin && typeof plugin === 'object' && 'name' in plugin && ['mw-boot-script', 'mw-asset-integrity', 'mw-bundle-graph'].includes(String(plugin.name))));
      await build({
        ...config, configFile: false, logLevel: 'warn', build: { ...config.build, ...options, rollupOptions: {} },
        plugins: [...plugins, { name: 'compose-attachments-fixture', transformIndexHtml: { order: 'pre', handler: () => '<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module" src="/e2e/composeAttachmentsHarness.tsx"></script></body></html>' } }],
      });
    }
    server = await preview({ build: options, preview: { host: '127.0.0.1', port: 0 } });
    origin = server.resolvedUrls!.local[0]!;
    await mkdir(OUT, { recursive: true });
  });
  test.afterAll(async () => {
    if (!server) return;
    if ('closeAllConnections' in server.httpServer) server.httpServer.closeAllConnections();
    await new Promise<void>(done => server.httpServer.close(() => done()));
    const lines = [`# t124 screenshots: ${RUN}`, '', `Route \`${ROUTE}\` of e2e/composeAttachmentsHarness.tsx. ${taken.length} images.`, '', '| File | Case |', '|---|---|', ...taken.map(shot => `| ${shot.file} | ${shot.what} |`), ''];
    await writeFile(resolve(OUT, 'INDEX.md'), lines.join('\n'), 'utf8');
  });

  async function shoot(page: Page, name: string, what: string, query: Record<string, string>): Promise<void> {
    await page.route('**/api/**', route => route.fulfill({ json: route.request().url().includes('/settings') ? { settings: {} } : {} }));
    await page.route('**/jmap/**', route => route.fulfill({ json: {} }));
    await page.goto(`${origin}?${new URLSearchParams({ route: ROUTE, ...query }).toString()}`);
    const area = page.locator(AREA).first();
    await expect(area).toBeVisible();
    await area.scrollIntoViewIfNeeded();
    const file = `${name}.png`;
    await area.screenshot({ path: resolve(OUT, file) });
    taken.push({ file, what });
  }

  for (const [theme, themeName] of THEMES) {
    test(`matrix in ${themeName}`, async ({ page }) => {
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        for (const name of CASES) await shoot(page, `${name}-${width}-${themeName}`, `${name}, ${width} px, ${themeName}`, { case: name, theme });
      }
    });
  }
  test('at 1024: densities, right-to-left, Arabic, forced colours and the list view', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    for (const density of ['compact', 'cozy', 'relaxed']) await shoot(page, `many-1024-light-${density}`, `many, 1024 px, light, ${density} density`, { case: 'many', theme: 'light', density });
    await shoot(page, 'many-1024-light-rtl', 'many, 1024 px, light, right-to-left', { case: 'many', theme: 'light', dir: 'rtl' });
    await shoot(page, 'five-1024-light-ar', 'five, 1024 px, light, Arabic', { case: 'five', theme: 'light', dir: 'rtl', locale: 'ar' });
    await shoot(page, 'many-1024-light-list', 'many, 1024 px, light, list view', { case: 'many', theme: 'light', view: 'list' });
    await shoot(page, 'over-1024-dark-list', 'over, 1024 px, dark, list view', { case: 'over', theme: 'dark', view: 'list' });
    await page.emulateMedia({ forcedColors: 'active' });
    await shoot(page, 'five-1024-forced-colors', 'five, 1024 px, forced colours', { case: 'five', theme: 'light' });
    await shoot(page, 'over-1024-forced-colors', 'over, 1024 px, forced colours', { case: 'over', theme: 'light' });
  });
  test('at 1024 with a coarse pointer', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1024, height: 900 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await shoot(page, 'five-1024-light-coarse', 'five, 1024 px, light, coarse pointer', { case: 'five', theme: 'light' });
    await shoot(page, 'many-1024-light-coarse', 'many, 1024 px, light, coarse pointer', { case: 'many', theme: 'light' });
    await context.close();
  });
});
