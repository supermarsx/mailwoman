import cyrillicExt from '@fontsource-variable/noto-sans/files/noto-sans-cyrillic-ext-wght-normal.woff2?url';
import cyrillic from '@fontsource-variable/noto-sans/files/noto-sans-cyrillic-wght-normal.woff2?url';
import devanagari from '@fontsource-variable/noto-sans/files/noto-sans-devanagari-wght-normal.woff2?url';
import greekExt from '@fontsource-variable/noto-sans/files/noto-sans-greek-ext-wght-normal.woff2?url';
import greek from '@fontsource-variable/noto-sans/files/noto-sans-greek-wght-normal.woff2?url';
import vietnamese from '@fontsource-variable/noto-sans/files/noto-sans-vietnamese-wght-normal.woff2?url';
import latinExt from '@fontsource-variable/noto-sans/files/noto-sans-latin-ext-wght-normal.woff2?url';
import latin from '@fontsource-variable/noto-sans/files/noto-sans-latin-wght-normal.woff2?url';
import unicodeRanges from '@fontsource-variable/noto-sans/unicode.json';

const assets = {'cyrillic-ext':cyrillicExt,cyrillic,devanagari,'greek-ext':greekExt,greek,vietnamese,'latin-ext':latinExt,latin};
const buffers = new Map<string, Promise<ArrayBuffer>>();

export interface FontSubset {
  data: ArrayBuffer;
  unicodeRange: string;
}

/** Load the packaged font outside the preview frame. Fresh copies can be transferred to it safely. */
export function loadNotoSansLightPreviewFonts(baseUri: string): Promise<FontSubset[]> {
  const origin = new URL(baseUri).origin;
  return Promise.all((Object.keys(assets) as (keyof typeof assets)[]).map(async subset => {
    const url = new URL(assets[subset], baseUri);
    if (url.origin !== origin || origin !== location.origin) throw new Error('Font asset must be same origin');
    let bytes = buffers.get(url.href);
    if (!bytes) {
      // eslint-disable-next-line mw/no-global-fetch -- Fixed bundled asset; same-origin checked, redirects refused.
      bytes = fetch(url.href, {credentials:'same-origin',redirect:'error'}).then(response => {
        if (!response.ok) throw new Error('Font unavailable');
        return response.arrayBuffer();
      }).catch(error => { buffers.delete(url.href); throw error; });
      buffers.set(url.href, bytes);
    }
    return {data:(await bytes).slice(0),unicodeRange:unicodeRanges[subset]};
  }));
}
