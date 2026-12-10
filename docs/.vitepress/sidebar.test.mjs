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
  assert.ok(performance.items.some(page => page.link === '/perf/database-pools'));
  const engineering = sidebar.find(section => section.text === 'Engineering notes');
  assert.ok(engineering?.items.every(section => section.text !== 'Performance'));
  assert.equal(pageNavigation(sidebar).get('perf/index.md')?.next?.link, performance.items[1].link);
});
