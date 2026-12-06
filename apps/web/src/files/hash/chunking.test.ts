import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Source-level guard for where the checksum code is loaded from. The viewer and
// reader chunks must not carry it: the details dialog reaches the section through
// lazy(), and the service reaches the hasher only inside the worker or through a
// dynamic import for the fallback.
const read = (rel: string): string => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const staticImports = (source: string): string[] => [...source.matchAll(/^import\s+(?!type\b)[^;]*?from\s+['"]([^'"]+)['"]/gm)].map(m => m[1]!);

describe('checksum code stays off the attachment open path', () => {
  it('the details dialog loads the section with lazy(), and the type module imports types only', () => {
    const dialog = read('../../viewers/AttachmentDetails.tsx');
    expect(dialog).toMatch(/lazy\(\s*\(\)\s*=>\s*import\(['"]\.\.\/files\/hash\/ChecksumSection\.tsx['"]\)/);
    expect(staticImports(dialog).filter(path => path.includes('files/hash'))).toEqual([]);
    expect(staticImports(read('../../viewers/attachmentDetails.ts')).filter(path => path.includes('files/hash'))).toEqual([]);
    expect(staticImports(read('../../viewers/AttachmentPreviewActions.tsx')).filter(path => path.includes('files/hash'))).toEqual([]);
  });

  it('the service does not statically import the hasher', () => {
    const service = read('./fileHash.ts');
    expect(staticImports(service)).toEqual(['../../api/linkedMailboxSession.ts']);
    expect(service).toMatch(/await import\(['"]\.\/digestBlob\.ts['"]\)/);
    expect(service).toMatch(/new Worker\(new URL\(['"]\.\/hash\.worker\.ts['"], import\.meta\.url\), \{ type: 'module' \}\)/);
  });

  it('nothing in the hash modules calls WebCrypto or reads a whole Blob', () => {
    for (const file of ['./sha256.ts', './digestBlob.ts', './hash.worker.ts', './fileHash.ts', './compare.ts', './ChecksumSection.tsx']) {
      const source = read(file).replace(/\/\/.*$/gm, '');
      expect(source, file).not.toMatch(/crypto\.subtle|blob\.arrayBuffer\(\)/);
    }
  });
});
