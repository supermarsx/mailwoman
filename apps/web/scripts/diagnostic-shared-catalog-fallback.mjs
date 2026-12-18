// Diagnostic only. Do not generate web assets or change runtime routing.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { buildPacks, readLocaleSources, splitEntries } from './catalogPacks.ts';

const locales = readLocaleSources(new URL('../locales/', import.meta.url).pathname);
const limits = JSON.parse(readFileSync(new URL('./load-budget.json', import.meta.url), 'utf8')).catalogPacks;
const extras = buildPacks(locales).filter(({kind}) => kind === 'extra');
const english = extras.find(({locale}) => locale === 'en').files;
const entries = Object.fromEntries(Object.entries(english).map(([namespace, source]) => [namespace, [...splitEntries(source)]]));
const digest = value => createHash('sha256').update(value).digest('hex');
const sizes = value => [
  Buffer.byteLength(value),
  brotliCompressSync(value, { params: { [constants.BROTLI_PARAM_QUALITY]: 7, [constants.BROTLI_PARAM_LGWIN]: 22 } }).length,
  gzipSync(value, { level: 9 }).length,
];
// Store the unchanged local prefix and a bit set selecting entries from the
// existing English extra pack. The dictionary namespace and entry order stay
// stable for this exact matched pack pair.
function encode(pack) {
  const localIds = new Set([...locales.get(pack.locale).values()].flatMap(source => [...splitEntries(source).keys()]));
  return Object.fromEntries(Object.entries(pack.files).map(([namespace, source]) => {
    const dictionary = entries[namespace] ?? [];
    const marks = Buffer.alloc(Math.ceil(dictionary.length / 8));
    const missing = [];
    dictionary.forEach(([id, entry], i) => {
      if (localIds.has(id)) return;
      marks[i >> 3] |= (1 << (i & 7));
      missing.push(entry);
    });
    if (!missing.length) return [namespace, source];
    const suffix = missing.join('\n') + '\n';
    assert.ok(source.endsWith(suffix), pack.locale + '/' + namespace + ' suffix');
    return [namespace, [source.slice(0, -suffix.length), marks.toString('base64')]];
  }));
}
function decode(body) {
  return Object.fromEntries(Object.entries(body).map(([namespace, record]) => {
    if (typeof record === 'string') return [namespace, record];
    const [prefix, bits] = record;
    const marks = Buffer.from(bits, 'base64');
    const dictionary = entries[namespace];
    assert.equal(marks.length, Math.ceil(dictionary.length / 8));
    const missing = dictionary.filter((_, i) => marks[i >> 3] & (1 << (i & 7))).map(([, value]) => value);
    return [namespace, prefix + missing.join('\n') + '\n'];
  }));
}

const current = [0, 0, 0], factored = [0, 0, 0];
let exact = 0;
for (const pack of extras) {
  const before = JSON.stringify(pack.files);
  const coded = JSON.stringify(pack.locale === 'en' ? pack.files : encode(pack));
  const recovered = JSON.stringify(pack.locale === 'en' ? JSON.parse(coded) : decode(JSON.parse(coded)));
  assert.equal(recovered, before, pack.locale + ' Fluent JSON bytes');
  exact += Object.keys(pack.files).length;
  const a = sizes(before), b = sizes(coded);
  for (let i = 0; i < a.length; i++) { current[i] += a[i]; factored[i] += b[i]; }
  const cap = limits[pack.locale].extra;
  console.log(JSON.stringify({ locale: pack.locale, before: a, after: b, cap: [cap.maxBrBytes, cap.maxGzBytes],
    withinBoth: b[1] <= cap.maxBrBytes && b[2] <= cap.maxGzBytes, sha256: digest(recovered) }));
}
console.log(JSON.stringify({ localeCount: extras.length, exactNamespaces: exact, current, factored,
  sharedEnglishBytes: sizes(JSON.stringify(english)), columns: ['raw','brotli7/lgwin22','gzip9'] }));
