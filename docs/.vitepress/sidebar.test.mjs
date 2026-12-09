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
