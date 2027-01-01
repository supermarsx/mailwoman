// node --experimental-strip-types --test scripts/catalogPacks.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {join, relative, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {decodeCatalogModule} from '../src/i18n/catalogAssetLoaders.ts';
import {FluentBundle, FluentResource} from '@fluent/bundle';
import {
  ADMIN_NAMESPACES, ADMIN_PACK_NAMESPACES_LOADED_OUTSIDE_ADMIN, APP_RESIDENT_ADMIN_NAMESPACES,
  buildPacks, serializePack, EXTRA_NAMESPACES, isAppCatalogPack, isOfflineCatalogPack, mergeEnglishFallback, packKind, packNamespaces, readLocaleSources, splitEntries,
} from './catalogPacks.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const sources = readLocaleSources(join(root, 'locales'));
const allNamespaces = [...new Set([...sources.values()].flatMap((files) => [...files.keys()]))].sort();

test('all compressed pack modules decode byte-for-byte before Fluent parsing', () => {
  for (const pack of buildPacks(sources)) {
    const encoded = JSON.parse(serializePack(pack));
    assert.deepEqual(Object.keys(encoded), Object.keys(pack.files));
    for (const [name, text] of Object.entries(pack.files)) {
      assert.equal(decodeCatalogModule(name, encoded[name]), text, pack.locale + '/' + name);
    }
  }
});

test('ID compaction preserves literal markers, multiline values and foreign IDs', () => {
  const mail = 'mail-one=one\nmail-two=two\n    ~body\nother=mail-id';
  const keep = 'keep-literal=literal\n~line';
  const encoded = JSON.parse(serializePack({files: {mail, keep}}));
  assert.deepEqual(encoded.mail, ['~one=one\n~two=two\n    ~body\nother=mail-id']);
  assert.equal(encoded.keep, keep);
  assert.equal(decodeCatalogModule('mail', encoded.mail), mail);
  assert.throws(() => decodeCatalogModule('mail', [null]), /Invalid translation module/);
});

test('splitEntries keeps patterns, selectors, attributes and terms whole and drops comments', () => {
  const entries = splitEntries([
    '# comment', '## group', '-brand = Mailwoman', '',
    'one = One', 'two =', '    Line one', '', '    Line three', '    .title = Attr',
    'count = { $n ->', '    [one] a one', '   *[other] { $n } others', '  }', '', 'last = L',
  ].join('\r\n'));
  assert.deepEqual([...entries.keys()], ['-brand', 'one', 'two', 'count', 'last']);
  assert.equal(entries.get('two'), 'two =\n    Line one\n\n    Line three\n    .title = Attr');
  assert.equal(entries.get('count'), 'count = { $n ->\n    [one] a one\n   *[other] { $n } others\n  }');
  assert.equal(entries.get('one'), 'one = One');
});

test('merge appends English text only for ids the locale lacks in every namespace', () => {
  const fixture = new Map([
    ['en', new Map([['a', 'x = EN x\ny = EN y\n'], ['b', 'z = EN z\nonly = EN only\n'], ['c', 'c1 = EN c1\n']])],
    ['de', new Map([['a', 'x = DE x\n'], ['b', 'y = DE y\nz = DE z']])],
  ]);
  const merged = mergeEnglishFallback(fixture, 'de');
  assert.deepEqual([...merged.keys()], ['a', 'b', 'c']);
  assert.equal(merged.get('a'), 'x = DE x\n', 'y is defined in de/b, so it is not copied');
  assert.equal(merged.get('b'), 'y = DE y\nz = DE z\n\nonly = EN only\n');
  assert.equal(merged.get('c'), '\nc1 = EN c1\n', 'an English-only namespace is present in the locale pack');
  assert.equal(mergeEnglishFallback(fixture, 'en').get('a'), 'x = EN x\ny = EN y\n');
});

test('every namespace is in exactly one pack of every locale, and the lists have no stale or unclassified names', () => {
  assert.ok(allNamespaces.length >= 120);
  for (const name of ADMIN_NAMESPACES) assert.ok(allNamespaces.includes(name), `ADMIN_NAMESPACES lists ${name}, which has no .ftl file`);
  assert.equal(new Set(ADMIN_NAMESPACES).size, ADMIN_NAMESPACES.length);
  for (const name of APP_RESIDENT_ADMIN_NAMESPACES) { assert.ok(allNamespaces.includes(name)); assert.equal(packKind(name), 'app'); }
  const unclassified = allNamespaces.filter((name) => name.startsWith('admin') && packKind(name) === 'app' && !APP_RESIDENT_ADMIN_NAMESPACES.includes(name));
  assert.deepEqual(unclassified, [], 'admin* namespaces must be in ADMIN_NAMESPACES or APP_RESIDENT_ADMIN_NAMESPACES');
  assert.deepEqual(ADMIN_NAMESPACES.filter((name) => !name.startsWith('admin')), []);
  const packs = buildPacks(sources);
  assert.equal(packs.length, sources.size * 3);
  for (const locale of sources.keys()) {
    const mine = packs.filter((pack) => pack.locale === locale);
    const app = Object.keys(mine.find((pack) => pack.kind === 'app').files);
    const admin = Object.keys(mine.find((pack) => pack.kind === 'admin').files);
    const extra = Object.keys(mine.find((pack) => pack.kind === 'extra').files);
    assert.deepEqual(app.filter((name) => admin.includes(name) || extra.includes(name)), [], `${locale}: a namespace is in two packs`);
    assert.deepEqual(admin.filter((name) => extra.includes(name)), [], `${locale}: a namespace is in two packs`);
    assert.deepEqual([...app, ...admin, ...extra].sort(), packNamespaces(sources, locale), `${locale}: packs do not cover the namespaces`);
    assert.ok(extra.every((name) => packKind(name) === 'extra'));
    assert.deepEqual(packNamespaces(sources, locale), allNamespaces, `${locale}: every locale carries every namespace`);
    assert.ok(admin.every((name) => name.startsWith('admin')) && app.every((name) => packKind(name) === 'app'));
  }
});

function sourceFiles(dir) {
  return readdirSync(dir, {withFileTypes: true}).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

test('admin-pack namespaces are loaded by name only inside the admin console, except the reviewed list', () => {
  const outside = new Set();
  const adminDir = join(root, 'src/screens/Admin');
  for (const file of sourceFiles(join(root, 'src'))) {
    if (!relative(adminDir, file).startsWith('..')) continue;
    for (const match of readFileSync(file, 'utf8').matchAll(/(?:loadCatalog|useCatalog)\(\s*['"]([a-z0-9-]+)['"]/g)) outside.add(match[1]);
  }
  const offenders = [...outside].filter((name) => packKind(name) === 'admin' && !ADMIN_PACK_NAMESPACES_LOADED_OUTSIDE_ADMIN.includes(name));
  assert.deepEqual(offenders, [], 'a screen outside the admin console loads an admin-pack namespace: classify it as app or list it');
  for (const name of ADMIN_PACK_NAMESPACES_LOADED_OUTSIDE_ADMIN) assert.ok(outside.has(name), `${name} is no longer loaded outside the admin console; remove it from the list`);
  for (const name of outside) assert.ok(allNamespaces.includes(name), `loaded namespace ${name} has no .ftl file`);
});

// t138: the extra pack holds namespaces a mail session never loads, so the session fetches
// only the app pack. Their loads must stay in Settings, the PIM / keys / API key / password
// modules, About and the admin console.
const EXTRA_LOADERS = /^src\/(?:screens\/Settings\/|screens\/Admin\/|modules\/(?:apikeys|keys|notes|tasks|passwd)\/|about\/)/;
test('extra-pack namespaces are loaded by name only from Settings, PIM, About and console code', () => {
  const offenders = [];
  for (const file of sourceFiles(join(root, 'src'))) {
    const path = relative(root, file).split(sep).join('/');
    for (const match of readFileSync(file, 'utf8').matchAll(/(?:loadCatalog|useCatalog)\(\s*['"]([a-z0-9-]+)['"]/g)) {
      if (packKind(match[1]) === 'extra' && !EXTRA_LOADERS.test(path)) offenders.push(`${path}: ${match[1]}`);
    }
  }
  assert.deepEqual(offenders, [], 'a module outside Settings, PIM, About or the console loads an extra-pack namespace: move the namespace to EXTRA_NAMESPACES only if no mail session loads it');
  for (const name of EXTRA_NAMESPACES) { assert.ok(allNamespaces.includes(name), `${name} has no .ftl file`); assert.ok(!ADMIN_NAMESPACES.includes(name)); }
  assert.ok(isOfflineCatalogPack('/assets/catalog.en.extra-AbC_123.json') && isOfflineCatalogPack('/assets/catalog.en.app-AbC_123.json'));
  assert.ok(!isOfflineCatalogPack('/assets/catalog.en.admin-AbC_123.json') && !isAppCatalogPack('/assets/catalog.en.extra-AbC_123.json'));
});

test('app pack file names are recognised for precache and admin packs are not', () => {
  assert.ok(isAppCatalogPack('/assets/catalog.en.app-AbC_123.json'));
  assert.ok(isAppCatalogPack('/assets/catalog.pt-BR.app-AbC_123.json'));
  assert.ok(!isAppCatalogPack('/assets/catalog.en.admin-AbC_123.json'));
  assert.ok(!isAppCatalogPack('/assets/other.en.app-AbC_123.json'));
});

// Reference = the registry's lookup today: the id comes from the locale's bundle
// when any loaded namespace of the locale defines it, otherwise from English.
const bundleOf = (locale, texts) => {
  const bundle = new FluentBundle(locale, {useIsolating: false});
  for (const text of texts) bundle.addResource(new FluentResource(text), {allowOverrides: false});
  return bundle;
};
const render = (bundle, id) => {
  const message = bundle.getMessage(id);
  const out = {};
  for (const [key, pattern] of [['value', message.value], ...Object.entries(message.attributes)]) {
    if (pattern == null) continue;
    const errors = [];
    out[key] = [bundle.formatPattern(pattern, undefined, errors), errors.length];
  }
  return out;
};
const ids = (bundle) => [...bundle._messages.keys()];

test('every id that resolves today resolves to the same strings from the packs', () => {
  const packs = buildPacks(sources);
  const english = bundleOf('en', [...sources.get('en').values()]);
  let compared = 0, errorCountDifferences = 0;
  const improved = [];
  for (const locale of sources.keys()) {
    const reference = bundleOf(locale, [...sources.get(locale).values()]);
    const fromPacks = bundleOf(locale, packs.filter((pack) => pack.locale === locale).flatMap((pack) => Object.values(pack.files)));
    const universe = new Set([...ids(reference), ...ids(english)]);
    for (const id of universe) {
      const today = render(reference.hasMessage(id) ? reference : english, id);
      assert.ok(fromPacks.hasMessage(id), `${locale}: ${id} resolves today but not from the packs`);
      const packed = render(fromPacks, id);
      for (const key of Object.keys(today)) {
        if (packed[key]?.[0] === today[key][0]) { if (packed[key][1] !== today[key][1]) errorCountDifferences++; continue; }
        // The one allowed difference: today a locale message that references a message or term the locale
        // lacks renders the unresolved reference (`{id}`, resolver error); the pack has the English text there.
        assert.ok(today[key][1] > packed[key]?.[1], `${locale}: ${id} ${key}: ${JSON.stringify(today[key])} vs ${JSON.stringify(packed[key])}`);
        improved.push(`${locale}/${id}`);
      }
      assert.deepEqual(Object.keys(packed), Object.keys(today), `${locale}: ${id} attribute set`);
      compared++;
    }
    assert.equal(ids(fromPacks).length, universe.size, `${locale}: the packs define ids that resolve nowhere today`);
  }
  assert.ok(compared > 20000, `compared ${compared} id/locale pairs`);
  console.log(`catalogPacks: ${compared} id/locale pairs compared; ${improved.length} differ only where today's render has an unresolved reference (${improved.slice(0, 5).join(', ')}); ${errorCountDifferences} equal strings with different error counts`);
});

// Provider administration is not part of the user assistant's app download.
test('assistant administration stays lazy while shared user controls remain in app packs', () => {
  assert.equal(packKind('admin-assist'),'admin');
  assert.equal(packKind('assist'),'app');
  const english=sources.get('en');
  const admin=splitEntries(english.get('admin-assist'));
  const app=splitEntries(english.get('assist'));
  for(const id of ['assist-admin-title','assist-profiles-title','assist-policy-user','assist-user-limits-title'])assert.ok(admin.has(id),`${id}: missing administrator catalog entry`);
  for(const id of ['assist-usage-title','assist-subscription-title','assist-limits-title','assist-stats-title'])assert.ok(app.has(id),`${id}: shared user entry moved out of app pack`);
  assert.match(readFileSync(join(root,'src/screens/Admin/Assist/index.tsx'),'utf8'),/loadCatalog\('admin-assist'\)/);
});

test('emitted packs remove source-only comments while preserving Fluent patterns',()=>{
 const source='# Translator context\nhello = Hello\n    .title = Keep this attribute\n\n# Other context\n-term = Value\nchoice = { $count ->\n    [one] One\n   *[other] Many\n}\n';
 const pack=buildPacks(new Map([['en',new Map([['fixture',source]])]])).find(pack=>pack.kind==='app');
 assert.equal(pack.files.fixture,'hello=Hello\n    .title = Keep this attribute\n-term=Value\nchoice={ $count ->\n [one] One\n *[other] Many\n}');
 assert.deepEqual(new FluentResource(pack.files.fixture).body,new FluentResource(source).body);
 assert.ok(!pack.files.fixture.includes('# Translator'));assert.ok(pack.files.fixture.includes('.title = Keep this attribute'));
 const windows=buildPacks(new Map([['en',new Map([['fixture',source.replaceAll('\n','\r\n')]])]])).find(pack=>pack.kind==='app');
 assert.deepEqual(windows,pack);
});

test('select compaction preserves indentation in multiline variant bodies',()=>{
 const source='items = { $n ->\n    [one] First\n        next line\n   *[other] Other\n}\n';
 const pack=buildPacks(new Map([['en',new Map([['fixture',source]])]])).find(pack=>pack.kind==='app');
 assert.equal(pack.files.fixture,source.trim().replace(' = ','='));
 assert.deepEqual(new FluentResource(pack.files.fixture).body,new FluentResource(source).body);
});

test('variable and select compaction keeps the entire Fluent parse tree for each shipped catalog',()=>{
 const example='hello = Hi { $name }!\nquoted = { "Keep { $name }" }';
 const fixture=buildPacks(new Map([['en',new Map([['fixture',example]])]])).find(pack=>pack.kind==='app');
 assert.equal(fixture.files.fixture,'hello=Hi {$name}!\nquoted={ "Keep { $name }" }');
 const merged=new Map([...sources.keys()].map(locale=>[locale,mergeEnglishFallback(sources,locale)]));
 for(const pack of buildPacks(sources))for(const [name,text] of Object.entries(pack.files)){
  const original=merged.get(pack.locale).get(name);
  assert.deepEqual(new FluentResource(text).body,new FluentResource(original).body,pack.locale+'/'+name);
 }
});
