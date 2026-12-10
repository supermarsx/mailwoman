import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSidebar, pageNavigation } from './sidebar.mjs';

test('section entry pages advance to the first article', () => {
  const pages = pageNavigation(buildSidebar());
  for (const [entry, next] of [
    ['user/index.md', '/user/mailbox/reading'],
    ['user/settings/index.md', '/user/settings/account'],
    ['admin/index.md', '/admin/client-access'],
    ['deploy/README.md', '/deploy/script'],
    ['security/README.md', '/security/admin-panel'],
    ['reference/cli.md', '/reference/environment'],
    ['engineering/index.md', '/engineering-practices'],
    ['perf/index.md', '/perf/database-pools'],
  ]) {
    assert.equal(pages.get(entry)?.next?.link, next, entry);
  }
});

test('moved pages have no pager entry', () => {
  const pages = pageNavigation(buildSidebar());
  assert.equal(pages.has('user/sync-offline.md'), false);
  assert.equal(pages.has('admin/appearance-customization.md'), false);
  assert.equal(pages.get('index.md')?.prev, false);
  assert.equal([...pages.values()].at(-1)?.next, false);
});

test('performance has its own section and starts with its landing page', () => {
  const sidebar = buildSidebar();
  const performance = sidebar.find(section => section.text === 'Performance');
  assert.equal(performance?.items[0]?.link, '/perf/');
  assert.ok(performance.items.some(group => group.items?.some(page => page.link === '/perf/database-pools')));
  assert.ok(performance.items.some(page => page.link === '/perf/research'));
  const engineering = sidebar.find(section => section.text === 'Engineering notes');
  assert.ok(engineering?.items.every(section => section.text !== 'Performance'));
  assert.equal(pageNavigation(sidebar).has('perf/load-baseline-2026-10-26.md'), false);
});

test('engineering history is available through the archive without entering the guide pager', () => {
  const sidebar = buildSidebar();
  const engineering = sidebar.find(section => section.text === 'Engineering notes');
  assert.equal(engineering?.items[0]?.link, '/engineering/');
  assert.equal(engineering.items.at(-1)?.link, '/engineering/history/');
  const pages = pageNavigation(sidebar);
  assert.equal(pages.has('session-completion.md'), false);
  assert.equal(pages.has('engineering/history/V0-BUILD-SUMMARY.md'), false);
  assert.equal(pages.has('engineering/history/index.md'), true);
});
