// Every shipped catalog parses and formats (t32-admin §2.9, translation passes).
//
// check-catalog.mjs counts message ids line by line, so a translated file with a
// Fluent syntax error still "has" the id while the runtime parser drops it as
// junk and the user sees English (or the raw id) instead. These tests parse each
// `.ftl` of every locale the way the app does and format every message with
// numbers for its variables, so a broken placeable, a select without a default
// variant or a renamed variable fails here rather than on screen.

import { describe, it, expect } from 'vitest';
import { FluentBundle, FluentResource } from '@fluent/bundle';
import { LOCALES, SOURCE_LOCALE } from './locales.ts';

const catalogs = import.meta.glob<string>('../../locales/*/*.ftl', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const MT_HEADER = '# Machine translation (t32, 2026-10). Not reviewed by a native speaker.';
const REVIEW_PENDING_HEADER = '# Translation is awaiting native review.';

/** Top-level message ids, read line by line as check-catalog.mjs does. */
function lineIds(source: string): string[] {
  return source
    .split(/\r?\n/)
    .map((line) => /^([a-zA-Z][a-zA-Z0-9_-]*)\s*=/.exec(line)?.[1])
    .filter((id): id is string => id !== undefined);
}

function byLocale(locale: string): Array<[string, string]> {
  return Object.entries(catalogs)
    .filter(([path]) => path.split('/').at(-2) === locale)
    .map(([path, source]) => [path.split('/').at(-1) as string, source]);
}

function patternVariables(pattern: unknown): string[] {
  const found = new Set<string>();
  function visit(value: unknown): void {
    if (!value || typeof value !== 'object') return;
    if ('type' in value && value.type === 'var' && 'name' in value && typeof value.name === 'string') {
      found.add(value.name);
      return;
    }
    for (const child of Object.values(value)) visit(child);
  }
  visit(pattern);
  return [...found].sort();
}

describe('shipped catalogs', () => {
  const sourceEntries = new Map(byLocale(SOURCE_LOCALE).map(([file, source]) => [
    file, new Map(new FluentResource(source).body.map(entry => [entry.id, entry])),
  ]));
  for (const locale of LOCALES) {
    it(`${locale}: every message parses and formats`, () => {
      const problems: string[] = [];
      const bundle = new FluentBundle(locale, { useIsolating: false });
      const files = byLocale(locale).map(([file, source]) => ({ file, source, resource: new FluentResource(source) }));
      for (const { file, resource } of files) {
        const errors = new FluentBundle(locale).addResource(resource);
        problems.push(...errors.map((e) => `${file}: ${String(e)}`));
        bundle.addResource(resource, { allowOverrides: true });
      }
      for (const { file, source, resource } of files) {
        const ids = new Set(resource.body.map(entry => entry.id));
        for (const id of lineIds(source)) {
          if (!ids.has(id)) problems.push(`${file}: ${id} does not parse`);
        }
        for (const entry of resource.body) {
          for (const pattern of [entry.value, ...Object.values(entry.attributes)]) {
            if (pattern === null) continue;
            const args = patternVariables(pattern);
            for (const n of args.length ? [0, 1, 2, 5, 21] : [0]) {
              const formatErrors: Error[] = [];
              bundle.formatPattern(pattern, Object.fromEntries(args.map((key) => [key, n])), formatErrors);
              if (formatErrors.length > 0) problems.push(`${file}: ${entry.id}: ${formatErrors.map(String).join('; ')}`);
            }
          }
        }
      }
      expect(problems).toEqual([]);
    });
  }

  it('provides every source message and preserves its variables and attributes', () => {
    const problems: string[] = [];
    for (const locale of LOCALES) {
      if (locale === SOURCE_LOCALE) continue;
      const localizedFiles = new Map(byLocale(locale));
      for (const [file, expected] of sourceEntries) {
        const resource = new FluentResource(localizedFiles.get(file) ?? '');
        const entries = new Map(resource.body.map(entry => [entry.id, entry]));
        for (const [id, english] of expected) {
          const entry = entries.get(id);
          if (!entry) {
            problems.push(`${locale}/${file}: missing ${id}`);
            continue;
          }
          const signature = (message: typeof english) => JSON.stringify([
            patternVariables(message.value),
            Object.keys(message.attributes).sort().map(key => [key, patternVariables(message.attributes[key])]),
          ]);
          if (signature(entry) !== signature(english)) problems.push(`${locale}/${file}: variables or attributes differ for ${id}`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('labels the review status of translated files', () => {
    const unmarked: string[] = [];
    for (const locale of LOCALES) {
      if (locale === SOURCE_LOCALE) continue;
      for (const [file, source] of byLocale(locale)) {
        if (lineIds(source).length === 0) continue; // an empty placeholder stub
        if (![MT_HEADER, REVIEW_PENDING_HEADER].includes(source.split(/\r?\n/)[0] ?? '')) unmarked.push(`${locale}/${file}`);
      }
    }
    expect(unmarked).toEqual([]);
  });
});

// t39: the composer's counts read «1 parágrafos» / "1 paragraphs" until the
// messages got a plural selector.
describe('composer counts agree in number', () => {
  const format = (locale: string, id: string, count: number): string => {
    const source = byLocale(locale).find(([file]) => file === 'mail.ftl')?.[1] ?? '';
    const bundle = new FluentBundle(locale, { useIsolating: false });
    bundle.addResource(new FluentResource(source));
    return bundle.formatPattern(bundle.getMessage(id)!.value!, { count });
  };
  it.each([
    ['en', 'mail-editor-paragraphs', '1 paragraph', '3 paragraphs'],
    ['en', 'mail-editor-words', '1 word', '3 words'],
    ['en', 'mail-editor-characters', '1 character', '3 characters'],
    ['pt-PT', 'mail-editor-paragraphs', '1 parágrafo', '3 parágrafos'],
    ['pt-PT', 'mail-editor-words', '1 palavra', '3 palavras'],
    ['pt-PT', 'mail-editor-characters', '1 caráter', '3 carateres'],
  ])('%s %s', (locale, id, one, three) => {
    expect(format(locale, id, 1)).toBe(one);
    expect(format(locale, id, 3)).toBe(three);
  });
});

// Counts must remain dynamic across every locale's plural categories, including
// million-sized counts and Arabic duals, rather than freezing the MT sample number.
describe('translated attachment counts',()=>{
  function format(locale:string,file:string,id:string,count:number):string {
    const source=byLocale(locale).find(([name])=>name===file)?.[1]??'';
    const bundle=new FluentBundle(locale,{useIsolating:false});
    bundle.addResource(new FluentResource(source));
    const errors:Error[]=[];
    const result=bundle.formatPattern(bundle.getMessage(id)!.value!,{count,skipped:count,reason:'test'},errors);
    expect(errors).toEqual([]);
    return result;
  }
  it.each(LOCALES)('%s keeps file counts dynamic',locale=>{
    for(const count of [0,1,2,3,5,11,21,100,1000000,2000000]) {
      const result=format(locale,'attachments-filters.ftl','attach-filters-results',count);
      if(locale==='ar'&&count===2) expect(result).toBe('ملفان');
      else expect(result).toContain(new Intl.NumberFormat(locale).format(count));
    }
  });
  it.each([
    ['pt-BR','compose-insert.ftl','ins-drop-files'],
    ['pt-BR','compose-insert.ftl','ins-drop-images'],
    ['pt-BR','properties.ftl','props-bulk-senders-count'],
    ['es','mail.ftl','mail-attachments-zip-skipped'],
  ])('%s %s %s does not hard-code a million', (locale,file,id)=>{
    expect(format(locale,file,id,2000000)).toContain(new Intl.NumberFormat(locale).format(2000000));
  });
  it('keeps Russian few counts dynamic in failure messages',()=>{
    for(const count of [2,3,4,22,23])expect(format('ru','mail.ftl','mail-toast-update-refused-reason',count)).toContain(String(count));
  });
});
