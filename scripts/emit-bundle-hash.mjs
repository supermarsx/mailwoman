// Build-time UI-bundle integrity emitter (SPEC §7.4 / plan §2.2, §3 e0/e7).
//
// Stages the built SPA (apps/web/dist) into apps/web/dist-shell, the directory both
// shells embed (`frontendDist`), then computes a deterministic SHA-256 over that
// staged copy and writes `bundle-hash.json` into each shell's src-tauri dir.
//
// The staged copy leaves out server-only admin documentation, the `.gz` and
// `.br` sidecars and any `.map` file.
// The sidecars are for the HTTP server's Content-Encoding negotiation; the Tauri
// asset protocol always hands the webview the raw file, so the shells never read
// them, and as already-compressed bytes they made up ~23 MB of the shell binary
// (t141, 2026-12-08). Source maps are for the server's stack-trace resolver only. The shell records this at
// build time and verifies the loaded bundle's hash matches BEFORE pointing at any
// server (tamper gate, risk #9). e7 wires the shell-side verification
// (`verify_bundle_integrity` in the shell lib.rs) against this file.
//
// e0 ships the emitter + the frozen output shape; run it after `pnpm -C apps/web
// build` and before `tauri build`. Deterministic: files are sorted, so the hash is
// stable across machines for identical bytes.

import { createHash } from 'node:crypto';
import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const webDist = join(root, 'apps', 'web', 'dist');
// What the shells embed: `frontendDist` in both tauri.conf.json files points here.
const distDir = join(root, 'apps', 'web', 'dist-shell');
const targets = [
  join(root, 'apps', 'desktop', 'src-tauri', 'bundle-hash.json'),
  join(root, 'apps', 'mobile', 'src-tauri', 'bundle-hash.json'),
];

/** Native mail windows open index.html. Only the server's separate admin
 * console serves the manual (its JSON chapters, search index and screenshots).
 * Leave the server dist and all shared SPA chunks and reader assets intact. */
function excludedFromShell(rel) {
  return rel.startsWith('assets/admin-manual/') || /\.(?:gz|br|map)$/.test(rel);
}

/** Recursively list every file under `dir`, POSIX-relative to `distDir`, sorted. */
function listFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...listFiles(full));
    else out.push(full);
  }
  return out.sort();
}

/** Replace `distDir` with a copy of `webDist` minus the excluded files. */
function stage() {
  let files;
  try {
    files = listFiles(webDist);
  } catch {
    console.error(`emit-bundle-hash: ${webDist} not found — run \`pnpm -C apps/web build\` first.`);
    process.exit(1);
  }
  rmSync(distDir, { recursive: true, force: true });
  let copied = 0;
  let skipped = 0;
  for (const file of files) {
    const rel = relative(webDist, file);
    if (rel === '.gitkeep' || excludedFromShell(rel.split(sep).join('/'))) {
      skipped += 1;
      continue;
    }
    const target = join(distDir, rel);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(file, target);
    copied += 1;
  }
  console.log(`emit-bundle-hash: staged ${copied} files into ${relative(root, distDir)} (${skipped} server-only files left out)`);
}

function main() {
  stage();
  const files = listFiles(distDir);

  // Hash each file's relative path + bytes so both content and layout are covered.
  const overall = createHash('sha256');
  const perFile = {};
  for (const file of files) {
    const rel = relative(distDir, file).split(sep).join('/');
    const bytes = readFileSync(file);
    const fileHash = createHash('sha256').update(bytes).digest('hex');
    perFile[rel] = fileHash;
    overall.update(rel).update('\0').update(fileHash).update('\n');
  }

  const manifest = {
    algorithm: 'sha256',
    // The single value the shell compares at launch.
    bundleHash: overall.digest('hex'),
    fileCount: files.length,
    emittedAt: new Date().toISOString(),
    files: perFile,
  };
  const json = `${JSON.stringify(manifest, null, 2)}\n`;
  for (const target of targets) {
    writeFileSync(target, json);
    console.log(`emit-bundle-hash: wrote ${relative(root, target)} (${manifest.bundleHash.slice(0, 16)}…, ${manifest.fileCount} files)`);
  }
}

main();
