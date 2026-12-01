import { referencedCids } from './inlineImages.ts';
import { inertBody } from './richtext.ts';

const text = (value: string): string => value.replace(/\s+/gu, ' ').trim();
const contentElements = 'img,table,hr,video,audio,svg,object,embed,iframe,a[href]';

/** Match signature content across the rich and native editors' different wrappers. */
export function draftBodyContent(html: string): string {
  const body = inertBody(html);
  body.querySelectorAll('style,script').forEach(element => element.remove());
  const prose = text(body.textContent ?? '');
  const objects = Array.from(body.querySelectorAll(contentElements), element =>
    [element.localName, element.getAttribute('src'), element.getAttribute('alt'), element.getAttribute('href')]);
  const cids = referencedCids(html);
  return prose || objects.length || cids.length ? JSON.stringify([prose, objects, cids]) : '';
}

export function draftPlainContent(plain: string): string {
  return text(plain);
}
