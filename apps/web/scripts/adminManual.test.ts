import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildAdminManual } from './adminManual.ts';

test('builds lazy articles, local screenshots and cross-links from the manual sources', () => {
  const root = mkdtempSync(join(tmpdir(), 'mailwoman-manual-'));
  try {
    mkdirSync(join(root, 'admin'));
    mkdirSync(join(root, 'public', 'screenshots'), { recursive: true });
    writeFileSync(join(root, 'public', 'screenshots', 'settings.webp'), 'fixture-image');
    writeFileSync(join(root, 'admin', 'index.md'), `# Admin console

## Set up mail

[Settings](./settings.md#mail.option) [Old settings](/admin/old)
[Local](#set-up-mail) [Invalid](javascript:alert)
[Archive](./archive.md)

![Settings screenshot](/screenshots/settings.webp){.mw-shot}
![External tracking image](https://external.test/pixel.png)

<script>alert(1)</script>
`);
    writeFileSync(join(root, 'admin', 'settings.md'), '# Settings\n\n<a id="mail.option"></a>');
    writeFileSync(join(root, 'admin', 'old.md'), '---\nredirect: /admin/settings#mail.option\n---\n');
    writeFileSync(join(root, 'admin', 'archive.md'), '---\r\nsearch: false\r\n---\r\n# Old engineering record\r\n');

    const { pages, assets } = buildAdminManual(root, '/assets/admin-manual/');
    assert.deepEqual(pages.map(page => page.slug), ['admin/index', 'admin/archive', 'admin/settings']);
    const index = pages[0]!;
    assert.deepEqual(index.headings, ['Set up mail']);
    const htmlData = assets.get(index.path)!.bytes.toString();
    assert.match(htmlData, /#\/documentation\/admin\/settings\?anchor=mail\.option/);
    assert.match(htmlData, /#\/documentation\/admin\/index\?anchor=set-up-mail/);
    assert.match(htmlData, /#\/documentation\/admin\/archive/);
    assert.match(htmlData, /\/assets\/admin-manual\/settings-[0-9a-f]{16}\.webp/);
    assert.doesNotMatch(htmlData, /"tag":"script"|"href":"javascript:|"src":"https:|\.mw-shot/);
    const archive = pages[1]!;
    assert.equal(archive.searchable, false);
    assert.ok(assets.has(archive.path));
    assert.match(assets.get(pages[2]!.path)!.bytes.toString(), /"id":"mail\.option"/);
    assert.equal(Array.from(assets.values()).filter(asset => asset.type === 'image/webp').length, 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
