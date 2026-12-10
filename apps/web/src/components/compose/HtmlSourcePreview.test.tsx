import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import { beforeAll, expect, it, vi } from 'vitest';
import { initSync } from '../../wasm/mw-sanitize/mw_sanitize.js';
import { HtmlSourcePreview } from './HtmlSourcePreview.tsx';
import { normalizeHtmlSource } from './htmlSource.ts';

const RASTER = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

beforeAll(() => initSync({ module: readFileSync(resolve('src/wasm/mw-sanitize/mw_sanitize_bg.wasm')) }));

function openPreviewFrame(): { frame: HTMLIFrameElement; doc: Document } {
  const frame = screen.getByTitle('HTML preview') as HTMLIFrameElement;
  const doc = frame.contentDocument!;
  doc.documentElement.setAttribute('data-mw-source-preview-document', '');
  fireEvent.load(frame);
  return { frame, doc };
}

it('keeps normalized formatting in the script-free frame and leaves links inert', async () => {
  const { html } = await normalizeHtmlSource('<table><tr><td style="padding:12px"><strong>Preview text</strong> <a href="https://example.test/intent" target="_blank">Link</a></td></tr></table><img src="https://tracker.test/pixel"><script>run()</script>');
  render(() => <HtmlSourcePreview html={html} owned={() => new Set()} defaultFont={() => ({ family:'Georgia', size:19 })} />);
  const { frame, doc } = openPreviewFrame();

  expect(frame).toHaveAttribute('sandbox', 'allow-same-origin');
  expect(frame.srcdoc).toContain("default-src 'none'; script-src 'none'");
  expect(frame.srcdoc).not.toContain('Preview text');
  expect(document.querySelector('table')).toBeNull();
  expect(doc.querySelector('main')?.style.fontFamily).toContain('Georgia');
  expect(doc.querySelector('td')?.style.padding).toBe('12px');
  expect(doc.querySelector('strong')?.textContent).toBe('Preview text');
  expect(doc.querySelector('a')?.textContent).toBe('Link');
  expect(doc.querySelector('a[href],a[target],script,[contenteditable],img[src]')).toBeNull();
});

it('resolves owned CIDs once and ignores unsafe or superseded image results', async () => {
  const initial = new Set(['good', 'stale', 'wrong']);
  const html = (await normalizeHtmlSource('<img src="cid:good" alt="First"><img src="cid:good" alt="Second"><img src="cid:stale" alt="Stale"><img src="cid:wrong" alt="Wrong"><img src="cid:foreign" alt="Foreign">', initial)).html;
  const [owned, setOwned] = createSignal<ReadonlySet<string>>(initial);
  let release!: (data: string) => void;
  const slow = new Promise<string>(resolve => { release = resolve; });
  const preview = vi.fn(async (cid: string) => cid === 'stale' ? slow : cid === 'wrong' ? 'https://tracker.test/file' : RASTER);
  render(() => <HtmlSourcePreview html={html} owned={owned} preview={preview} />);
  const { doc } = openPreviewFrame();
  await waitFor(() => expect(doc.querySelectorAll('img[src]')).toHaveLength(2));
  expect(preview.mock.calls).toEqual([['good'], ['stale'], ['wrong']]);
  const superseded = doc.querySelector('img[alt=Stale]')!;
  setOwned(new Set(['good']));
  release(RASTER);
  await waitFor(() => expect(doc.querySelectorAll('img[src]')).toHaveLength(2));
  expect(superseded.hasAttribute('src')).toBe(false);
  expect(doc.querySelector('img[alt=Stale]')?.hasAttribute('src')).toBe(false);
});

it('shows embedded raster images only in the embedded preview', async () => {
  const { html } = await normalizeHtmlSource(`<img src="${RASTER}" alt="Embedded">`, new Set(), true);
  const [embedded, setEmbedded] = createSignal(true);
  render(() => <HtmlSourcePreview html={html} owned={() => new Set()} embedded={embedded()} />);
  const { doc } = openPreviewFrame();
  expect(doc.querySelector('img')?.getAttribute('src')).toBe(RASTER);
  setEmbedded(false);
  expect(doc.querySelector('img')?.hasAttribute('src')).toBe(false);
});
