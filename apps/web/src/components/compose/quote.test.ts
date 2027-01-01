import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll } from 'vitest';
import { initSync } from '../../wasm/mw-sanitize/mw_sanitize.js';
beforeAll(() => {
  initSync({ module: readFileSync(resolve(process.cwd(), 'src/wasm/mw-sanitize/mw_sanitize_bg.wasm')) });
});
import { describe, it, expect, vi } from 'vitest';
import * as inlineImages from './inlineImages.ts';
import { quoteForForward, quoteForReply, quoteForOutlook, REPLY_SPACER_PARAGRAPHS } from './quote.ts';
import { stripEditorMarkers } from './htmlMessage.ts';
import { inertBody } from './richtext.ts';

/** A message body holding everything a quote must not carry out. The quote is
 *  built from sanitised HTML in production; this is deliberately NOT sanitised,
 *  so the test shows what the quote step removes by itself. */
const HOSTILE = [
  '<html><head><title>T-TITLE</title><link rel="stylesheet" href="https://evil.example/a.css">',
  '<style>p { background: url(https://evil.example/bg.png) } S-STYLE</style></head><body>',
  '<p style="background-image:url(https://evil.example/p.png)" onclick="steal()" class="c" id="i">',
  'Hello <b onmouseover="steal()">bold</b> <a href="javascript:alert(1)">js-link</a> ',
  '<a href="https://ok.example/page" onclick="steal()" target="_blank">ok-link</a> ',
  '<a href="data:text/html,<script>alert(1)</script>">data-link</a></p>',
  '<img src="http://tracker.example/pixel.gif" width="1" height="1" onerror="steal()">',
  '<img src="cid:inline-part"><picture><source srcset="https://evil.example/s.png"></picture>',
  '<script>S-SCRIPT()</script><script src="https://evil.example/x.js"></script>',
  '<iframe src="https://evil.example/frame">F-FALLBACK</iframe>',
  '<object data="https://evil.example/o.swf">O-FALLBACK</object><embed src="https://evil.example/e">',
  '<svg onload="steal()"><text>S-SVG</text></svg>',
  '<form action="https://evil.example/post"><input name="q" value="I-VALUE"><button>B-LABEL</button></form>',
  '<video src="https://evil.example/v.mp4" poster="https://evil.example/poster.png">V-FALLBACK</video>',
  '<table background="https://evil.example/t.png"><tr><td>cell text</td></tr></table>',
  '<blockquote>earlier quote</blockquote>',
  '</body></html>',
].join('');
const BQ='<blockquote style="margin:0 0 0 .8em;padding:0 0 0 1em;border-left:2px solid #c8c8c8;max-width:100%">';

describe('the quote of a hostile original', () => {
  it('only scans for owned CIDs when they could keep a textless quote', async () => {
    const scan = vi.spyOn(inlineImages, 'referencedCids');
    try {
      const image = '<img src="cid:hero">';
      const ownedCids = new Set(['hero']);
      const mixed = await quoteForReply({ html: '<p>Hello</p>' + image, ownedCids }, 'A wrote:');
      expect(mixed.html).toContain('src="cid:hero"');
      const placeholder = await quoteForReply({ html: image }, 'A wrote:');
      expect(placeholder.html).toContain('<img');
      expect(placeholder.html).not.toContain('cid:hero');
      expect(scan).not.toHaveBeenCalled();
      const owned = await quoteForReply({ html: image, ownedCids }, 'A wrote:');
      expect(owned.html).toContain('src="cid:hero"');
      expect(scan).toHaveBeenCalledTimes(1);
    } finally { scan.mockRestore(); }
  });

  it('keeps the original structure: bold, one http link, the table and the nested quote', async () => {
    const { html } = await quoteForReply({ html: HOSTILE }, 'On 1 Jan 2026, Mallory wrote:');
    const body = inertBody(html);
    expect(html.startsWith('<p><br></p><p><br></p><p>On 1 Jan 2026, Mallory wrote:</p>' + BQ)).toBe(true);
    expect(body.querySelectorAll('table')).toHaveLength(1);
    expect(body.querySelector('td')?.textContent).toBe('cell text');
    expect(body.querySelectorAll('b')).toHaveLength(1);
    expect(body.querySelector('blockquote blockquote')?.textContent).toBe('earlier quote');
    expect(body.querySelectorAll('a[href]')).toHaveLength(1);
    expect(body.querySelector('table')?.getAttribute('style')).toMatch(/max-width:\s*100%/);
  });

  it('holds no element, attribute or URL that loads or runs anything', async () => {
    const { html } = await quoteForReply({ html: HOSTILE }, 'A wrote:');
    const body = inertBody(html);
    const tags = new Set(Array.from(body.querySelectorAll('*')).map((el) => el.tagName.toLowerCase()));
    expect([...tags].sort()).toEqual(['a', 'b', 'blockquote', 'br', 'div', 'img', 'p', 'table', 'tbody', 'td', 'tr']);
    const names = new Set(Array.from(body.querySelectorAll('*')).flatMap((el) => Array.from(el.attributes).map((a) => a.name)));
    expect([...names].sort()).toEqual(['class', 'href', 'id', 'rel', 'style']);
    // The unowned inline image stays as a placeholder with no source of any
    // kind; the 1x1 tracker, which the reader does not show, is dropped.
    expect(body.querySelectorAll('img')).toHaveLength(1);
    expect(body.querySelectorAll('img[src], img[srcset]')).toHaveLength(0);
    expect(Array.from(body.querySelectorAll('a')).map((a) => a.getAttribute('href'))).toEqual(['https://ok.example/page']);
    expect(html).not.toMatch(/evil\.example|tracker\.example|javascript:|data:|cid:|url\(|\ssrc(?:set)?=|<script|<style|<link|<iframe|\son\w+=/i);
    // Content of the removed elements is gone with them, not left behind as text.
    expect(html).not.toMatch(/S-SCRIPT|S-STYLE|T-TITLE|F-FALLBACK|O-FALLBACK|S-SVG|I-VALUE|B-LABEL|V-FALLBACK/);
  });

  it('the plain-text form holds the same text behind quote markers', async () => {
    const { text } = await quoteForReply({ html: HOSTILE }, 'A wrote:');
    expect(text).toBe(
      '\n\nA wrote:\n> Hello bold js-link ok-link data-link\n> cell text\n>> earlier quote',
    );
  });

  it('a forward carries the same reduced body under an escaped header block', async () => {
    const quote = await quoteForForward({ html: HOSTILE }, [
      '---------- Forwarded message ----------',
      'From: Mallory <img src=x onerror=steal()> <m@evil.example>',
      'Subject: <script>alert(1)</script>',
    ]);
    expect(quote.html.startsWith('<p><br></p><p><br></p><p>---------- Forwarded message ----------<br>' +
        'From: Mallory &lt;img src=x onerror=steal()&gt; &lt;m@evil.example&gt;<br>' +
        'Subject: &lt;script&gt;alert(1)&lt;/script&gt;</p><div class="mw-quote-body">')).toBe(true);
    expect(inertBody(quote.html).querySelectorAll('table')).toHaveLength(1);
    expect(inertBody(quote.html).querySelectorAll('img[src], img[srcset], script').length).toBe(0);
  });
});

describe('quote sources', () => {
  it('escapes the attribution line', async () => {
    const { html } = await quoteForReply({ html: '<p>x</p>' }, 'On <b>today</b>, "A" & B wrote:');
    expect(html).toBe('<p><br></p><p><br></p><p>On &lt;b&gt;today&lt;/b&gt;, "A" &amp; B wrote:</p>'+BQ+'<p>x</p></blockquote>');
  });

  it('quotes plain text as text: markup in it is not parsed', async () => {
    const quote = await quoteForReply({ text: 'line one\n<img src=http://t.example/p.gif>\n\nline four' }, 'A wrote:');
    expect(quote.html).toBe(
      '<p><br></p><p><br></p><p>A wrote:</p>'+BQ+'<p>line one<br>&lt;img src=http://t.example/p.gif&gt;<br><br>line four</p></blockquote>',
    );
    expect(quote.text).toBe('\n\nA wrote:\n> line one\n> <img src=http://t.example/p.gif>\n>\n> line four');
  });

  it('quotes nothing when nothing was displayed', async () => {
    expect(await quoteForReply({}, 'A wrote:')).toEqual({ html: '', text: '' });
    expect(await quoteForReply({ html: '<img src="http://t.example/p.gif"><p> </p>' }, 'A wrote:')).toEqual({
      html: '',
      text: '',
    });
  });
});

describe('inert parsing', () => {
  it('builds Outlook headers in both formats without retaining active content or exposing Bcc', async () => {
    const quote = await quoteForOutlook({html:HOSTILE}, [
      {label:'From:',value:'Alice <alice@example.test>'},
      {label:'Sent:',value:'26 October 2026 10:00 UTC'},
      {label:'Subject:',value:'<script>Invoice</script>'},
    ]);
    expect(quote.html).toContain('<strong>From:</strong> Alice &lt;alice@example.test&gt;');
    expect(quote.html).toContain('<strong>Subject:</strong> &lt;script&gt;Invoice&lt;/script&gt;');
    expect(quote.html).not.toContain('<script>');
    expect(inertBody(quote.html).querySelectorAll('img[src], img[srcset]')).toHaveLength(0);
    expect(quote.text).toContain('From: Alice <alice@example.test>\nSent:');
    expect(quote.text).not.toContain('Bcc:');
  });
  it('parses into a document that has no browsing context', () => {
    const body = inertBody('<img src="http://tracker.example/pixel.gif"><p>x</p>');
    expect(body.ownerDocument).not.toBe(document);
    expect(body.ownerDocument.defaultView).toBeNull();
    expect(body.querySelectorAll('img').length).toBe(1);
  });
});

describe('reply spacing', () => {
  it('opens a reply, forward and Outlook-style quote with exactly two plain empty paragraphs', async () => {
    const lead = '<p><br></p><p><br></p>';
    expect(REPLY_SPACER_PARAGRAPHS).toBe(2);
    expect((await quoteForReply({ html: '<p>x</p>' }, 'A wrote:')).html.startsWith(lead + '<p>A wrote:</p>')).toBe(true);
    expect((await quoteForForward({ html: '<p>x</p>' }, ['---- Fwd ----'])).html.startsWith(lead + '<p>---- Fwd')).toBe(true);
    expect((await quoteForOutlook({ html: '<p>x</p>' }, [{ label: 'From:', value: 'a' }])).html.startsWith(lead + '<hr>')).toBe(true);
  });
  it('strips editor markers and legacy spacing at send and restore', () => {
    expect(stripEditorMarkers('<p data-mw-native-answer="true" style="min-block-size:6em;padding:2em;color:red"><br></p><p data-mw-vc="1">x</p>')).toBe('<p style="color:red"><br></p><p>x</p>');
    expect(stripEditorMarkers('<p data-mw-native-answer="true" style="margin:3em"></p>')).toBe('<p></p>');
  });
});
