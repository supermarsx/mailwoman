import { describe, it, expect } from 'vitest';
import { SANDBOX_TOKENS, bodyCsp, bodyFrameDoc, escapeHtml, mediaFrameDoc, textFrameDoc } from './sandbox.ts';

describe('SANDBOX_TOKENS', () => {
  it('grants neither allow-scripts nor allow-same-origin (opaque, script-free)', () => {
    expect(SANDBOX_TOKENS).toBe('');
    expect(SANDBOX_TOKENS).not.toContain('allow-scripts');
    expect(SANDBOX_TOKENS).not.toContain('allow-same-origin');
  });
});

it('keeps images as source-less placeholders, and drops their data-image CSS in no-media and text modes', () => {
  const content = '<p>Keep this layout</p><table background="data:image/gif;base64,R0lGODlh"><tr><td style="background-image:url(data:image/gif;base64,R0lGODlh);width:200px;color:red">No background image</td></tr></table><img src="data:image/gif;base64,R0lGODlh"><img src="https://blocked.test/a.png"><picture><source srcset="https://blocked.test/b.png"></picture>';
  const doc = bodyFrameDoc('sanitized-no-media', { html: content });
  expect(doc).toContain('<p>Keep this layout</p>');
  expect(doc).not.toMatch(/<img[^>]* (?:src|srcset)=/);
  expect(doc.match(/<img /g)).toHaveLength(2);
  expect(doc).not.toContain('<source');
  expect(doc).not.toContain('data:image');
  expect(doc).not.toContain('blocked.test');
  const cell=new DOMParser().parseFromString(doc,'text/html').querySelector('td');
  expect(cell?.style.width).toBe('200px');expect(cell?.style.color).toBe('red');
  expect(bodyFrameDoc('plain-text', { text: 'Plain message' })).not.toContain('data:image');
  expect(doc).toContain("default-src 'none'");
});

it('applies the reading profile to escaped plain text under the same CSP', () => {
  const plainFont = { family: '"Noto Sans Light", "Noto Sans", Arial, sans-serif', size: 19, color: '#663399', style: 'light-italic' } as const;
  const doc = bodyFrameDoc('plain-text', { text: '<img src="https://example.test/pixel"> & hello' }, { plainFont });
  expect(doc).toContain(bodyCsp('plain-text'));
  expect(doc).toContain('font-family:"Noto Sans Light", "Noto Sans", Arial, sans-serif');
  expect(doc).toContain('font-size:19px;font-weight:300;font-style:italic');
  expect(doc).toContain('color:#663399!important');
  const parsed = new DOMParser().parseFromString(doc, 'text/html');
  expect(parsed.querySelector('pre')?.textContent).toBe('<img src="https://example.test/pixel"> & hello');
  expect(parsed.querySelector('img')).toBeNull();
  expect(doc).not.toContain('font-src');
  expect(bodyFrameDoc('full-sanitized', { html: '<pre>HTML author content</pre>' }, { plainFont })).not.toContain('data-mw-plain-text');
  expect(bodyFrameDoc('plain-text', { text: 'Plain' }, { plainFont: {family:'</style><script>1</script>'} })).not.toContain('<script>');
});

describe('mediaFrameDoc', () => {
  it('pins an image frame to default-src none + img-src data:', () => {
    const doc = mediaFrameDoc('image', 'data:image/png;base64,AAAA');
    expect(doc).toContain('http-equiv="Content-Security-Policy"');
    expect(doc).toContain("default-src 'none'");
    expect(doc).toContain('img-src data:');
    // Ignored in a <meta> policy (and warned about by Firefox), so never sent there.
    expect(doc).not.toContain('frame-ancestors');
    expect(doc).toContain('<img');
    expect(doc).not.toContain('<script');
  });

  it('uses media-src for audio and video with native controls', () => {
    const audio = mediaFrameDoc('audio', 'data:audio/mpeg;base64,AAAA');
    expect(audio).toContain('media-src data:');
    expect(audio).toContain('<audio controls');

    const video = mediaFrameDoc('video', 'data:video/mp4;base64,AAAA');
    expect(video).toContain('media-src data:');
    expect(video).toContain('<video controls');
  });
});

describe('textFrameDoc', () => {
  it('inlines escaped text with a no-external-load CSP', () => {
    const doc = textFrameDoc('<b>hi & bye</b>');
    expect(doc).toContain("default-src 'none'");
    expect(doc).toContain('&lt;b&gt;hi &amp; bye&lt;/b&gt;');
    expect(doc).not.toContain('<b>hi');
    // no resource dir at all — text needs zero external loads
    expect(doc).not.toContain('img-src');
    expect(doc).not.toContain('media-src');
  });
});

describe('escapeHtml', () => {
  it('escapes the HTML-significant characters', () => {
    expect(escapeHtml('a<b>&"')).toBe('a&lt;b&gt;&amp;"');
  });
});

it('admits only an explicit HTTP server origin for opaque signed-image frames', () => {
  expect(bodyCsp('full-sanitized', false, 'https://mail.test/prefix')).toContain("img-src 'self' data: blob: https://mail.test;");
  expect(bodyCsp('full-sanitized', false, 'https://user:pass@mail.test')).not.toContain('mail.test');
  expect(bodyCsp('full-sanitized', false, "data:text/html,evil")).not.toContain('evil');
  expect(bodyCsp('sanitized-no-media', false, 'https://mail.test')).not.toContain('mail.test');
});

it('no meta-delivered frame policy carries frame-ancestors', () => {
  for (const mode of ['full-sanitized', 'sanitized-no-media', 'plain-text'] as const) expect(bodyCsp(mode)).not.toContain('frame-ancestors');
  expect(textFrameDoc('x')).not.toContain('frame-ancestors');
  expect(mediaFrameDoc('video', 'data:video/mp4;base64,AA')).not.toContain('frame-ancestors');
});

describe('broken remote image placeholder (t56)', () => {
  it('ships in every image-capable body frame and only there', async () => {
    const { BROKEN_IMAGE_STYLE, bodyFrameDoc } = await import('./sandbox.ts');
    const doc = bodyFrameDoc('full-sanitized', { html: '<img src="/api/rc/i/t" width="300" height="120" alt="Banner">' });
    expect(doc).toContain(BROKEN_IMAGE_STYLE);
    // Sender dimensions survive, so the placeholder occupies the image's own box.
    expect(doc).toMatch(/<img[^>]*width="300"[^>]*height="120"/);
    expect(doc).toContain('alt="Banner"');
    // plain-text renders no <img>; the style is inert there but harmless.
    expect(bodyFrameDoc('plain-text', { text: 'x' })).not.toContain('<img');
  });

  it('draws only for an image that shows nothing, keeps alt text, and adds no script or remote load', async () => {
    const { BROKEN_IMAGE_STYLE } = await import('./sandbox.ts');
    // Generated content: ::before/::after render for an <img> only while it is broken.
    expect(BROKEN_IMAGE_STYLE).toContain('img::before{content:""');
    expect(BROKEN_IMAGE_STYLE).toContain('img::after{content:attr(alt)');
    // Decorative (alt="") images collapse; no-alt keeps the native icon.
    expect(BROKEN_IMAGE_STYLE).toContain('img[alt=""]::before,img[alt=""]::after,img:not([alt])::before,img:not([alt])::after{content:none}');
    // The label is clipped to one line inside the image box: no reflow from long alt text.
    expect(BROKEN_IMAGE_STYLE).toMatch(/white-space:nowrap;overflow:hidden;text-overflow:ellipsis/);
    // The glyph is an inline data: SVG (allowed by img-src data:), never a fetch.
    const urls = [...BROKEN_IMAGE_STYLE.matchAll(/url\("([^"]*)"\)/g)].map(m => m[1] ?? '');
    expect(urls.length).toBe(1);
    expect(urls[0]?.startsWith('data:image/svg+xml,')).toBe(true);
    // (the SVG's own xmlns is a namespace name, not a load, so the data: URL is set aside)
    expect(BROKEN_IMAGE_STYLE.replace(urls[0] ?? '', '')).not.toMatch(/https?:|@import|expression\(|javascript:/i);
    // Themed through the frame's --mw-* vars with readable fallbacks.
    expect(BROKEN_IMAGE_STYLE).toContain('var(--mw-color-border,');
    expect(BROKEN_IMAGE_STYLE).toContain('var(--mw-color-text-dim,');
  });

  it('the placeholder CSS parses as a stylesheet with the rules intact', async () => {
    const { BROKEN_IMAGE_STYLE } = await import('./sandbox.ts');
    const style = document.createElement('style');
    style.textContent = BROKEN_IMAGE_STYLE;
    document.head.append(style);
    const selectors = [...(style.sheet?.cssRules ?? [])].map(r => (r as CSSStyleRule).selectorText ?? r.cssText.slice(0, 9));
    style.remove();
    expect(selectors).toEqual(expect.arrayContaining(['img', 'img::before', 'img::after']));
  });
});

it('ships bounded, reduced-motion-aware loading placeholders only for image-enabled bodies', async () => {
  const { IMAGE_LOADING_STYLE } = await import('./sandbox.ts');
  expect(bodyFrameDoc('full-sanitized', {html:'<img src="cid:logo" width="320" height="160">'})).toContain(IMAGE_LOADING_STYLE);
  expect(bodyFrameDoc('sanitized-no-media', {html:'<img src="cid:logo">'})).not.toContain(IMAGE_LOADING_STYLE);
  expect(bodyFrameDoc('plain-text', {text:'Hello'})).not.toContain(IMAGE_LOADING_STYLE);
  expect(IMAGE_LOADING_STYLE).toContain('var(--mw-color-surface,');
  expect(IMAGE_LOADING_STYLE).toContain('var(--mw-color-text,');
  expect(IMAGE_LOADING_STYLE).toContain('mw-reader-image-loading 1.5s ease-in-out 40');
  expect(IMAGE_LOADING_STYLE).toContain('mw-reader-image-pulse 1.5s ease-in-out 40');
  expect(IMAGE_LOADING_STYLE).toContain('@keyframes mw-reader-image-pulse');
  expect(IMAGE_LOADING_STYLE).toContain('prefers-reduced-motion:reduce');
  expect(IMAGE_LOADING_STYLE).toContain('@media(prefers-reduced-motion:reduce)');
  expect(IMAGE_LOADING_STYLE).not.toMatch(/infinite|url\(|https?:/);
  expect(IMAGE_LOADING_STYLE).toContain('img[data-mw-image-state="loading"]::before');
});

it('keeps a blocked placeholder box while its image loads and lets the shimmer win', async () => {
  const { bodyFrameDoc: doc, BLOCKED_IMAGE_STYLE, IMAGE_LOADING_STYLE } = await import('./sandbox.ts');
  expect(BLOCKED_IMAGE_STYLE).toContain('img[data-mw-ph][data-mw-image-state="loading"]');
  expect(BLOCKED_IMAGE_STYLE).toContain('img[data-mw-ph="box"][data-mw-image-state="loading"]');
  // The animated background is !important, so no placeholder rule can override it.
  expect(IMAGE_LOADING_STYLE).toMatch(/background-image:linear-gradient[^}]*!important/);
  const html = doc('full-sanitized', { html: '<img src="cid:a">' });
  expect(html.indexOf('mw-reader-image-loading')).toBeGreaterThan(-1);
  expect(html).toContain("style-src 'unsafe-inline'");
});
