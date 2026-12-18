import { Blob as NodeBlob } from 'node:buffer';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
import { MessageAttachmentViewer } from './MessageAttachmentViewer.tsx';
import { viewerKindFor } from '../contracts/viewer.ts';
import { apiFetch } from '../api/http.ts';
import { AttachmentTab } from './AttachmentTab.tsx';
import { AppContext } from '../state/context.ts';
import type { AppState } from '../state/store.ts';

vi.mock('../api/http.ts', async original => ({ ...await original<typeof import('../api/http.ts')>(), apiFetch: vi.fn() }));
vi.mock('../api/transport.ts', async original => ({ ...await original<typeof import('../api/transport.ts')>(), transportBase: () => '/webmail' }));
afterEach(() => { cleanup(); vi.resetAllMocks(); vi.unstubAllGlobals(); });
const props = { part: { partId: '2', blobId: 'b1', size: 3, type: 'message/rfc822' }, blobUrl: 'blob:message', mime: 'message/rfc822', name: 'message.eml' };

it('recognizes RFC822 and Outlook formats including generic download MIME', () => {
  for (const mime of ['message/rfc822', 'MESSAGE/GLOBAL; charset=UTF-8', 'application/ms-tnef', 'application/vnd.ms-tnef']) expect(viewerKindFor(mime)).toBe('message');
  expect(viewerKindFor('application/octet-stream', 'winmail.dat')).toBe('message');
  expect(viewerKindFor('binary/octet-stream', 'ATTACHMENT.TNEF')).toBe('message');
  expect(viewerKindFor('application/x-tnef')).toBe('message');
  expect(viewerKindFor('application/x-ms-tnef')).toBe('message');
  expect(viewerKindFor('', 'forwarded.EML')).toBe('message');
  expect(viewerKindFor('application/octet-stream', 'forwarded.MSG')).toBe('message');
});
it('opens a winmail.dat from a file tab using the native online Reader frame', async () => {
  vi.stubGlobal('URL', class extends URL {
    static override createObjectURL() { return 'blob:winmail'; }
    static override revokeObjectURL = vi.fn();
  });
  const download = new Response('abc');
  // jsdom's Blob does not implement arrayBuffer(), which the file tab needs.
  vi.spyOn(download, 'blob').mockResolvedValue(new NodeBlob(['abc']) as Blob);
  vi.mocked(apiFetch).mockImplementation(async path => {
    if (path === '/webmail/api/attachments/policy') return Response.json({
      previewAllowed:true, downloadAllowed:true, maxBytes:0, allowedExtensions:[], blockedExtensions:[],
      warnExtensions:[], allowedMimeTypes:[], blockedMimeTypes:[], warnMimeTypes:[],
    });
    if (path === '/webmail/api/attachments/preview') return Response.json({
      preview:{format:'tnef',subject:'Attached Outlook message',text:'Winmail body',warnings:[],attachments:[]},
    });
    if (String(path).includes('/download/winmail')) return download;
    return new Response('abc');
  });
  const app = {online:()=>true,appearance:()=> 'light'} as AppState;
  const item = {blobId:'winmail',downloadUrl:'/download/winmail',name:'winmail.dat',size:3,mime:'binary/octet-stream'};
  const {container} = render(() => <AppContext.Provider value={app}><AttachmentTab item={item}/></AppContext.Provider>);
  const subject = await screen.findByRole('heading', {name:'Attached Outlook message'}, {timeout:3000});
  const reader = subject.closest('.reader');
  expect(reader).toHaveAttribute('data-reader-source','attachment');
  expect(reader?.querySelector('[data-testid="reader-zoom"]')).toBeInTheDocument();
  const frame = container.querySelector<HTMLIFrameElement>('.reader__frame')!;
  expect(frame.src).toContain('/api/rc/frame');
  expect(frame.getAttribute('sandbox')).not.toContain('allow-same-origin');
  expect(apiFetch).toHaveBeenLastCalledWith('/webmail/api/attachments/preview', expect.objectContaining({
    method:'POST', body:JSON.stringify({format:'tnef',bytesBase64:'YWJj'}),
  }));
  expect(reader?.querySelector('[data-reader-actions]')).toBeNull();
});
it('previews Outlook messages through the compound-file sandbox', async () => {
  vi.mocked(apiFetch)
    .mockResolvedValueOnce(new Response('abc'))
    .mockResolvedValueOnce(Response.json({subject:'Outlook message',html:'<p>Preview body</p>'}));
  const {container} = render(() => <MessageAttachmentViewer {...props} mime="application/vnd.ms-outlook" name="message.msg"/>);
  await screen.findByRole('heading', {name:'Outlook message'});
  expect(apiFetch).toHaveBeenLastCalledWith('/webmail/api/import/oft', expect.objectContaining({method:'POST',body:'{"contentBase64":"YWJj"}'}));
  expect(container.querySelector('iframe')).toHaveAttribute('sandbox','');
});
it('posts through the configured deployment prefix and uses an opaque frame', async () => {
  vi.mocked(apiFetch).mockResolvedValueOnce(new Response('abc')).mockResolvedValueOnce(new Response(JSON.stringify({ preview: { format: 'eml', subject: '<b>Subject</b>', html: '<p>Body</p>', attachments: [], warnings: [] } })));
  const { container } = render(() => <MessageAttachmentViewer {...props} />);
  await screen.findByRole('heading', { name: '<b>Subject</b>' });
  expect(apiFetch).toHaveBeenLastCalledWith('/webmail/api/attachments/preview', expect.objectContaining({ method: 'POST', body: JSON.stringify({ format: 'eml', bytesBase64: 'YWJj' }) }));
  expect(container.querySelector('iframe')).toHaveAttribute('sandbox', '');
  expect(container.querySelector('iframe')?.srcdoc).toContain("default-src 'none'");
  expect(container.querySelector('h2 b')).toBeNull();
});
it('rejects oversized attachments before fetching or uploading', async () => {
  render(() => <MessageAttachmentViewer {...props} part={{ ...props.part, size: 4 * 1024 * 1024 + 1 }} />);
  await screen.findByRole('alert');
  expect(apiFetch).not.toHaveBeenCalled();
});
it('does not parse a failed attachment download as a message', async () => {
  vi.mocked(apiFetch).mockResolvedValueOnce(new Response('denied', { status: 403 }));
  render(() => <MessageAttachmentViewer {...props} />);
  await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
  expect(apiFetch).toHaveBeenCalledTimes(1);
});

it('opens an extracted file in its usual viewer and a nested email in its own reader', async () => {
  let nextUrl = 0;
  const revoke = vi.fn();
  vi.stubGlobal('URL', class extends URL {
    static override createObjectURL() { return `blob:nested-${++nextUrl}`; }
    static override revokeObjectURL = revoke;
  });
  const eml = 'Subject: Inner message\r\n\r\nInner content';
  vi.mocked(apiFetch)
    .mockResolvedValueOnce(new Response('outer source'))
    .mockResolvedValueOnce(Response.json({preview:{
      format:'eml',subject:'Outer message',from:'Sender <sender@example.org>',to:'Reader <reader@example.org>',
      html:'<p>Formatted</p>',text:'Plain version',warnings:[],attachments:[
        {name:'notes.txt',mime:'text/plain',size:5,dataBase64:btoa('Notes'),kind:'file'},
        {name:'inner.eml',mime:'message/rfc822',size:eml.length,dataBase64:btoa(eml),kind:'message'},
      ],
    }}))
    .mockResolvedValueOnce(new Response('Notes'))
    .mockResolvedValueOnce(new Response(eml))
    .mockResolvedValueOnce(Response.json({preview:{format:'eml',subject:'Inner message',text:'Inner content',attachments:[],warnings:[]}}));
  const {container} = render(() => <MessageAttachmentViewer {...props}/>);
  await screen.findByRole('heading', {name:'Outer message'});
  expect(screen.getByText('Sender <sender@example.org>')).toBeVisible();
  fireEvent.click(screen.getByRole('button', {name:'Plain text'}));
  expect(container.querySelector('iframe')?.srcdoc).toContain('Plain version');
  const notes = screen.getByRole('button', {name:/^Open .*notes\.txt/});
  fireEvent.click(notes);
  expect(await screen.findByText('Notes', {selector:'pre'})).toBeVisible();
  fireEvent.click(screen.getByRole('button', {name:'Back to message'}));
  expect(notes).toHaveFocus();
  expect(revoke).toHaveBeenCalledWith('blob:nested-1');
  fireEvent.click(screen.getByRole('button', {name:/^Open .*inner\.eml/}));
  const inner = await screen.findByRole('heading', {name:'Inner message'});
  expect(inner).toBeVisible();
  expect(inner.closest('.reader')).toHaveAttribute('data-reader-source','attachment');
  expect(screen.getByTitle('Inner message')).toHaveAttribute('sandbox','');
  expect(screen.queryByRole('heading', {name:'Outer message'})).toBeNull();
  cleanup();
  expect(revoke).toHaveBeenCalledWith('blob:nested-2');
});
