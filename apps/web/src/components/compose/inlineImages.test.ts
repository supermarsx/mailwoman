import { describe, it, expect, vi } from 'vitest';
import { embedSignatureImages, embeddedImageFile, embeddedImageSources, inlineAttachments, inlineRefusal, newCid, referencedCids, renameEmbeddedImage } from './inlineImages.ts';

const img = (cid: string): { cid: string; blobId: string; type: string; name: string; size: number } => ({
  cid,
  blobId: `b-${cid}`,
  type: 'image/png',
  name: `${cid}.png`,
  size: 10,
});

describe('inline images (t29-e12)', () => {
  it('makes Content-IDs the engine accepts (atext, ".", "@", at most 255 bytes)', () => {
    const cid = newCid();
    expect(cid).toMatch(/^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.@-]{1,255}$/);
    expect(cid.endsWith('@mailwoman')).toBe(true);
    expect(newCid()).not.toBe(cid);
  });

  it('accepts raster images within the size limit only', () => {
    expect(inlineRefusal({ type: 'image/png', size: 10 }, 100)).toBeNull();
    expect(inlineRefusal({ type: 'image/webp', size: 100 }, 100)).toBeNull();
    expect(inlineRefusal({ type: 'image/svg+xml', size: 10 }, 100)).toBe('type');
    expect(inlineRefusal({ type: 'application/pdf', size: 10 }, 100)).toBe('type');
    expect(inlineRefusal({ type: 'image/jpeg', size: 101 }, 100)).toBe('size');
  });

  it('lists the cid references of a body once each, in order', () => {
    expect(
      referencedCids('<p><img src="cid:b@mailwoman" alt=""><img src="cid:a@mailwoman"><img src="cid:b@mailwoman"></p>'),
    ).toEqual(['b@mailwoman', 'a@mailwoman']);
    expect(referencedCids('<p><img src="https://x/y.png"></p>')).toEqual([]);
  });

  it('sends only the images the body still shows, as inline attachments', () => {
    expect(inlineAttachments([img('a'), img('b'), img('c')], ['c', 'a', 'unknown'])).toEqual([
      { blobId: 'b-c', cid: 'c', disposition: 'inline', type: 'image/png', name: 'c.png' },
      { blobId: 'b-a', cid: 'a', disposition: 'inline', type: 'image/png', name: 'a.png' },
    ]);
    expect(inlineAttachments([img('a')], [])).toEqual([]);
  });

  it('finds native HTML image resources without treating quoted examples as references', () => {
    const html = `<style>/* url(cid:comment) */ .logo{background:URL('cid:css')} .label:before{content:"url(cid:example)"}</style>
      <table background='cid:background'><tr><td style="background-image:url(&quot;cid:inline&quot;)">
      <img SRC=cid:css><a href="CID:link">Link</a></td></tr></table>
      <p data-example="cid:unused">src="cid:text"</p><!-- <img src="cid:comment"> -->`;
    expect(referencedCids(html)).toEqual(['css', 'background', 'inline', 'link']);
    expect(inlineAttachments([img('css'), img('background'), img('inline')], referencedCids(html)).map((part) => part.cid))
      .toEqual(['css', 'background', 'inline']);
  });
});

describe('embedded signature images (t49)', () => {
  const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  it('lists each raster data: source once and decodes it to a file of its type', () => {
    const html = `<p><img src="${PNG}" alt="a"><img src="${PNG}" alt="b"><img src="data:image/svg+xml;base64,PHN2Zy8+"></p>`;
    expect(embeddedImageSources(html)).toEqual([PNG]);
    const file = embeddedImageFile(PNG, 'logo.png')!;
    expect(file.type).toBe('image/png');
    expect(file.size).toBe(70);
    expect(embeddedImageFile('data:image/svg+xml;base64,PHN2Zy8+', 'x.svg')).toBeNull();
  });
  it('replaces every use of an uploaded image with its cid, and leaves a failed one', async () => {
    const html = `<p><img src="${PNG}" alt="a"></p><p><img src="${PNG}" alt="b"></p>`;
    expect(await embedSignatureImages(html, async () => [{ cid: 'c1@mailwoman' }])).toBe('<p><img src="cid:c1@mailwoman" alt="a"></p><p><img src="cid:c1@mailwoman" alt="b"></p>');
    expect(await embedSignatureImages(html, async () => [])).toBe(html);
  });
  it('passes renamed files to the upload and keeps identical images with different filenames distinct', async () => {
    const original = `<p><img src="${PNG}" alt="a"><img src="${PNG}" alt="b"></p>`;
    const renamed = renameEmbeddedImage(original, 1, PNG, 'Team & brand.png');
    const names: string[] = [];
    const outgoing = await embedSignatureImages(renamed, async ([file]) => {
      names.push(file!.name);
      return [{ cid: `${names.length}@mailwoman` }];
    });
    expect(names).toEqual(['signature-1.png', 'Team & brand.png']);
    expect(outgoing).toBe('<p><img src="cid:1@mailwoman" alt="a"><img src="cid:2@mailwoman" alt="b"></p>');
  });
});

it('creates unique inline image IDs when randomUUID is unavailable',()=>{
 const getRandomValues=crypto.getRandomValues.bind(crypto);
 vi.stubGlobal('crypto',{getRandomValues});
 try{
  const first=newCid(),second=newCid();
  expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}@mailwoman$/);
  expect(second).not.toBe(first);
  expect(newCid(()=> 'chosen-id')).toBe('chosen-id@mailwoman');
 }finally{vi.unstubAllGlobals();}
});
