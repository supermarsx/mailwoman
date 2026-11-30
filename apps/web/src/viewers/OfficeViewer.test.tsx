import { render, waitFor } from '@solidjs/testing-library';
import { afterEach, expect, it, vi } from 'vitest';
import type { ViewerProps } from '../contracts/viewer.ts';
import { OFFICE_MAX_BYTES } from '../contracts/office.ts';
import OfficeViewer, { officeFrame } from './OfficeViewer.tsx';

const props: ViewerProps = {
  name: 'Report.docx', mime: 'application/octet-stream', blobUrl: 'blob:report',
  part: { partId: null, blobId: 'report', size: 48, type: 'application/octet-stream' },
};

function stubAttachment(size: number) {
  const read = vi.fn(async () => new ArrayBuffer(48));
  const fetch = vi.fn(async () => ({ ok: true, blob: async () => ({ size, arrayBuffer: read }) }));
  vi.stubGlobal('fetch', fetch);
  return { fetch, read };
}

afterEach(() => vi.unstubAllGlobals());

it('escapes document text, sheet names, tables and the file title into an inert frame', () => {
  const text = '<img src="https://example.invalid/pixel"> & text';
  const frame = officeFrame({ sections: [{ title: '<sheet>', blocks: [
    { kind: 'heading', text }, { kind: 'table', rows: [['A', text]] },
  ] }] }, 'xlsx', '<file>');
  const doc = new DOMParser().parseFromString(frame!, 'text/html');
  expect(doc.title).toBe('<file>');
  expect(doc.querySelector('h1')?.textContent).toBe('<sheet>');
  expect(doc.querySelector('h2')?.textContent).toBe(text);
  expect(doc.querySelector('td:last-child')?.textContent).toBe(text);
  expect(doc.querySelector('img, a, script, iframe, form, style, link, [style]')).toBeNull();
  expect(doc.querySelector('table')?.getAttribute('border')).toBe('1');
  expect(doc.querySelector('meta[http-equiv]')?.getAttribute('content')).toContain("default-src 'none'");
  expect(officeFrame({sections: [{title: 'Title-only slide', blocks: []}]}, 'pptx', 'deck')).toContain('Title-only slide');
  expect(officeFrame({sections: []}, 'pptx', 'deck')).toBeUndefined();
});

it('transfers local bytes to the parser and terminates the worker when the viewer closes', async () => {
  const attachment = stubAttachment(48);
  const post = vi.fn(), terminate = vi.fn();
  vi.stubGlobal('Worker', class { postMessage = post; terminate = terminate; });
  const view = render(() => <OfficeViewer {...props}/>);
  await waitFor(() => expect(post).toHaveBeenCalledOnce());
  const [{ bytes, format }, transfers] = post.mock.calls[0]!;
  expect(format).toBe('docx');
  expect(bytes.byteLength).toBe(48);
  expect(transfers).toEqual([bytes]);
  expect(attachment.read).toHaveBeenCalledOnce();
  view.unmount();
  await waitFor(() => expect(terminate).toHaveBeenCalledOnce());
});

it('offers the fallback without parsing an oversized blob or fetching a remote attachment URL', async () => {
  const attachment = stubAttachment(OFFICE_MAX_BYTES + 1);
  const worker = vi.fn();
  vi.stubGlobal('Worker', worker);
  const large = render(() => <OfficeViewer {...props}/>);
  await waitFor(() => expect(large.container.querySelector('.mw-viewer__unsupported')).not.toBeNull());
  expect(attachment.read).not.toHaveBeenCalled();
  expect(attachment.fetch).toHaveBeenCalledOnce();
  large.unmount();
  const remote = render(() => <OfficeViewer {...props} blobUrl="https://example.invalid/report"/>);
  await waitFor(() => expect(remote.container.querySelector('.mw-viewer__unsupported')).not.toBeNull());
  expect(attachment.fetch).toHaveBeenCalledOnce();
  expect(worker).not.toHaveBeenCalled();
});
