import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

test('stage and hash native mail assets without the server admin manual', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'mailwoman-shell-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const emitter = join(root, 'scripts', 'emit-bundle-hash.mjs');
  mkdirSync(dirname(emitter));
  copyFileSync(new URL('./emit-bundle-hash.mjs', import.meta.url), emitter);
  const manifests = ['desktop', 'mobile'].map((app) => {
    const dir = join(root, 'apps', app, 'src-tauri');
    mkdirSync(dir, { recursive: true });
    return join(dir, 'bundle-hash.json');
  });
  const web = join(root, 'apps', 'web');
  const retained = ['assets/admin-shared.js', 'assets/catalog.en.admin.json', 'index.html', 'pdfjs/viewer.mjs'];
  const excluded = ['assets/admin-manual/search.json', 'assets/admin-manual/page.webp', 'index.html.gz', 'index.html.br', 'app.js.map'];
  for (const name of [...retained, ...excluded]) {
    const file = join(web, 'dist', name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, name);
  }
  execFileSync(process.execPath, [emitter]);
  for (const file of manifests) {
    const result = JSON.parse(readFileSync(file, 'utf8'));
    assert.deepEqual(Object.keys(result.files).sort(), retained);
    assert.equal(result.fileCount, retained.length);
  }
  for (const name of excluded) {
    assert.equal(existsSync(join(web, 'dist-shell', name)), false);
    assert.equal(readFileSync(join(web, 'dist', name), 'utf8'), name);
  }
});
