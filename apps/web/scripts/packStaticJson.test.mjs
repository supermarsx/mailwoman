import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { packStaticJson } from './packStaticJson.mjs';

test('scratch image packs only verified hashed catalogs and manual JSON', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'mw-image-json-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'assets/admin-manual'), { recursive: true });
  const raw = Buffer.from(JSON.stringify({ title: 'Welcome'.repeat(512) }));
  const gzip = gzipSync(raw);
  const catalog = join(root, 'assets/catalog.en.app-ABC12345.json');
  const manual = join(root, 'assets/admin-manual/topic-ABC12345.json');
  const other = join(root, 'assets/other-ABC12345.json');
  const plain = join(root, 'assets/catalog.es.app-ABC12345.json');
  for (const file of [catalog, manual, other, plain]) {
    writeFileSync(file, raw);
    if (file !== plain) writeFileSync(file + '.gz', gzip);
  }
  assert.equal(packStaticJson(root), 2 * (raw.length - 44));
  for (const file of [catalog, manual]) {
    const record = readFileSync(file);
    assert.equal(record.subarray(0, 8).toString(), 'MWJSON1\0');
    assert.equal(record.readUInt32BE(8), raw.length);
    assert.deepEqual(record.subarray(12), createHash('sha256').update(raw).digest());
    assert.deepEqual(readFileSync(file + '.gz'), gzip);
  }
  for (const file of [other, plain]) assert.deepEqual(readFileSync(file), raw);
  writeFileSync(plain + '.gz', gzipSync('{}'));
  assert.throws(() => packStaticJson(root), /Stale compressed JSON/);
  assert.deepEqual(readFileSync(plain), raw);
});
