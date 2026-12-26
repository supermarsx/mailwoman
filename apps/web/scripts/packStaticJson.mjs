// Only run on a disposable runtime-static staging directory. Never change the
// deployable SPA, which must work on an ordinary file server as well.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

// Keep in sync with public_asset_cache::read_deployed. The original filename
// carries the Vite hash; the record authenticates the exact unencoded bytes
// independently of the bundler's choice of filename digest.
export function packStaticJson(dist) {
  let saved = 0;
  for (const folder of ['assets', 'assets/admin-manual']) {
    const dir = join(dist, folder);
    for (const name of readdirSync(dir)) {
      if (folder === 'assets' && !name.startsWith('catalog.')) continue;
      if (!/-[a-zA-Z0-9_-]{8,}\.json$/.test(name)) continue;
      const file = join(dir, name);
      if (!existsSync(file + '.gz')) continue;
      const raw = readFileSync(file);
      if (raw.length <= 44 || raw.length > 8 * 1024 * 1024) continue;
      const gzip = readFileSync(file + '.gz');
      if (gzip.length >= raw.length) continue;
      if (!gunzipSync(gzip, { maxOutputLength: raw.length }).equals(raw)) {
        throw new Error(`Stale compressed JSON: ${file}`);
      }
      const header = Buffer.alloc(12);
      header.write('MWJSON1\0');
      header.writeUInt32BE(raw.length, 8);
      const digest = createHash('sha256').update(raw).digest();
      const record = Buffer.concat([header, digest]);
      writeFileSync(file, record);
      saved += raw.length - record.length;
    }
  }
  return saved;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(`Static JSON packing saved ${packStaticJson(process.argv[2])} bytes`);
}
