import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, rm, realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, dirname, basename} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const checker = fileURLToPath(new URL('./check-catalog-weight.mjs', import.meta.url));
const common = '# Unique English common catalog\ncommon-button = Continue safely\n';
const mail = '# Unique Portuguese mail catalog\nmail-button = Abrir mensagem agora\n';
async function check(options = {}) {
  const root = await mkdtemp(join(tmpdir(), 'mw-catalog-guard-'));
  try {
    for (const path of ['locales/en', 'locales/pt', 'dist/assets']) {
      await mkdir(join(root, path), {recursive:true});
    }
    await writeFile(join(root, 'locales/en/common.ftl'), common);
    await writeFile(join(root, 'locales/pt/mail.ftl'), mail);
    const packTable = options.pack && !options.packUnreferenced
      ? `<script type="application/json" id="mw-catalog-packs">${JSON.stringify({'pt/app':'./catalog.pt.app-Hash1.json','pt/admin':'./catalog.pt.admin-Hash2.json'})}</script>` : '';
    await writeFile(join(root, 'dist/index.html'), packTable + '<script type="module" src="./assets/entry.js"></script>');
    if (options.pack) {
      await writeFile(join(root, 'dist/assets/catalog.pt.app-Hash1.json'), JSON.stringify({[options.packModule ?? 'mail']: mail}));
      await writeFile(join(root, 'dist/assets/catalog.pt.admin-Hash2.json'), JSON.stringify({}));
    }
    const entry = (options.missingCommon ? '' : `const common=${JSON.stringify(common)};`) +
      (options.leak ? `const mail=${JSON.stringify(mail)};` : '') + 'import("./lazy.js");';
    await writeFile(join(root, 'dist/assets/entry.js'), entry);
    await writeFile(join(root, 'dist/assets/lazy.js'), options.legacy ?
      `export default ${JSON.stringify(mail)};` :
      `export default ${JSON.stringify(options.assetLiteral ?? (options.unreferenced ? 'missing.ftl' : './mail-hash.ftl'))};` +
      (options.commentReference ? '/* ./mail-hash.ftl */' : ''));
    if (!options.legacy && !options.pack) {
      await writeFile(join(root, 'dist/assets/mail-hash.ftl'), options.tampered ? mail + 'changed = Stale artifact\n' : mail);
    }
    if (options.missingCommon) await writeFile(join(root, 'dist/assets/common-hash.ftl'), common);
    if (options.missingCommon) await writeFile(join(root, 'dist/assets/common-loader.js'), 'export default "./common-hash.ftl";');
    const result = spawnSync(process.execPath, [checker, '--web-root', root], {encoding:'utf8', timeout:15000});
    assert.equal(result.error, undefined);
    return {status:result.status, text:result.stdout + result.stderr};
  } finally {
    // Only remove the exact owned temporary fixture, never a relocated/reparse
    // target or a parent computed from untrusted checker input.
    const target = await realpath(root);
    assert.equal(dirname(target).toLowerCase(), (await realpath(tmpdir())).toLowerCase());
    assert.ok(basename(target).startsWith('mw-catalog-guard-'));
    await rm(root, {recursive:true, force:true});
  }
}
test('production exact referenced FTL assets preserve the raw eager positive control', async () => {
  const result = await check();
  assert.equal(result.status, 0, result.text);
});
test('legacy lazy raw catalogs remain guarded', async () => {
  const result = await check({legacy:true});
  assert.equal(result.status, 0, result.text);
});
test('stale emitted text fails exact source-byte coverage', async () => {
  const result = await check({tampered:true});
  assert.equal(result.status, 1);
  assert.match(result.text, /NOT FOUND/);
});
test('unreferenced exact assets cannot hide missing bundle coverage', async () => {
  const result = await check({unreferenced:true});
  assert.equal(result.status, 1);
  assert.match(result.text, /NOT FOUND/);
});
test('text assets do not excuse eager raw catalog leaks', async () => {
  const result = await check({leak:true});
  assert.equal(result.status, 1);
  assert.match(result.text, /LEAK/);
});
test('even an exact referenced common asset cannot replace the eager positive control', async () => {
  const result = await check({missingCommon:true});
  assert.equal(result.status, 1);
  assert.match(result.text, /positive control/);
});
for (const [label, options] of [
  ['a comment', {unreferenced:true, commentReference:true}],
  ['a filename suffix', {assetLiteral:'./mail-hash.ftl.old'}],
  ['a foreign origin', {assetLiteral:'https://invalid.example/assets/mail-hash.ftl'}],
  ['a different path', {assetLiteral:'./unrelated/mail-hash.ftl'}],
]) {
  test(`an exact text asset mentioned only in ${label} does not prove a URL reference`, async () => {
    const result = await check(options);
    assert.equal(result.status, 1);
    assert.match(result.text, /NOT FOUND/);
  });
}
test('a catalog in a translation pack the index.html table names is placed', async () => {
  const result = await check({pack:true});
  assert.equal(result.status, 0, result.text);
  assert.match(result.text, /mail \(1 locale\): 1 in lazy chunks, exact referenced text assets or translation packs/);
});
test('a pack index.html does not name is no placement evidence', async () => {
  const result = await check({pack:true, packUnreferenced:true});
  assert.equal(result.status, 1);
  assert.match(result.text, /NOT FOUND — pt\/mail\.ftl/);
});
test('a pack carries a catalog only under its own module', async () => {
  const result = await check({pack:true, packModule:'reader'});
  assert.equal(result.status, 1);
  assert.match(result.text, /NOT FOUND — pt\/mail\.ftl/);
});
test('a catalog text in a pack does not hide a leak into the entry', async () => {
  const result = await check({pack:true, leak:true});
  assert.equal(result.status, 1);
  assert.match(result.text, /LEAK — pt\/mail\.ftl/);
});