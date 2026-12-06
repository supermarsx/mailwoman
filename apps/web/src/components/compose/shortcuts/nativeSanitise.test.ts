// What the shortcut commands and autoformat produce must survive the two
// outgoing paths (plan §2.4): the native editor's `normalizeHtmlSource` (the Rust
// sanitizer, loaded as in nativeHtmlTestHarness.ts) and the ProseMirror schema
// round trip. A tag that does not survive means its command is dropped, not that
// the sanitizer is widened.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { initSync } from '../../../wasm/mw-sanitize/mw_sanitize.js';
import { normalizeHtmlSource } from '../htmlSource.ts';
import { docFromHtml, htmlFromDoc } from '../richtext.ts';

beforeAll(() => {
  initSync({ module: readFileSync(resolve(process.cwd(), 'src/wasm/mw-sanitize/mw_sanitize_bg.wasm')) });
}, 60000);

const FRAGMENTS: [name: string, html: string, selector: string][] = [
  ['bold', '<p><b>a</b></p>', 'b,strong'],
  ['italic', '<p><i>a</i></p>', 'i,em'],
  ['underline', '<p><u>a</u></p>', 'u'],
  ['strikethrough', '<p><s>a</s></p>', 's'],
  ['inline code', '<p><code>a</code></p>', 'code'],
  ['subscript', '<p>H<sub>2</sub>O</p>', 'sub'],
  ['superscript', '<p>m<sup>2</sup></p>', 'sup'],
  ['heading', '<h2>a</h2>', 'h2'],
  ['quote', '<blockquote><p>a</p></blockquote>', 'blockquote'],
  ['code paragraph', '<pre>a</pre>', 'pre'],
  ['bulleted list', '<ul><li>a</li></ul>', 'ul > li'],
  ['numbered list with a start', '<ol start="7"><li>a</li></ol>', 'ol[start="7"] > li'],
  ['horizontal line', '<p>a</p><hr><p>b</p>', 'hr'],
  ['link', '<p><a href="https://example.com">a</a></p>', 'a[href="https://example.com"]'],
  ['mail link', '<p><a href="mailto:ana@example.com">a</a></p>', 'a[href="mailto:ana@example.com"]'],
];

const parse = (html: string): HTMLElement => new DOMParser().parseFromString(html, 'text/html').body;

describe('the native editor\'s outgoing HTML keeps what the commands produce', () => {
  it.each(FRAGMENTS)('%s', async (_name, html, selector) => {
    const safe = await normalizeHtmlSource(html, new Set(), false);
    expect(parse(safe.html).querySelector(selector), safe.html).not.toBeNull();
  });

  it('keeps highlight, alignment and indent on either side as inline styles, and the direction', async () => {
    const safe = await normalizeHtmlSource('<p dir="rtl" style="margin-right: 40px; text-align: center;">a <span style="background-color: #ffff00;">b</span></p><p style="margin-left: 40px;">c</p>', new Set(), false);
    const body = parse(safe.html);
    const first = body.querySelector<HTMLElement>('p[dir="rtl"]')!;
    expect(first.style.marginRight).toBe('40px');
    expect(first.style.textAlign).toBe('center');
    expect(body.querySelector<HTMLElement>('span')!.style.backgroundColor).not.toBe('');
    expect(Array.from(body.querySelectorAll<HTMLElement>('p')).some((p) => p.style.marginLeft === '40px')).toBe(true);
  });
});

describe('the rich editor\'s schema keeps what the commands produce', () => {
  it.each(FRAGMENTS)('%s', (_name, html, selector) => {
    const out = htmlFromDoc(docFromHtml(html));
    expect(parse(out).querySelector(selector), out).not.toBeNull();
  });

  it('keeps a right-to-left indent written on the start side', () => {
    const out = htmlFromDoc(docFromHtml('<p dir="rtl" style="margin-right: 80px;">a</p>'));
    const paragraph = parse(out).querySelector<HTMLElement>('p')!;
    expect(paragraph.getAttribute('dir')).toBe('rtl');
    expect(paragraph.style.marginRight).toBe('80px');
    expect(paragraph.style.marginLeft).toBe('');
  });
});
