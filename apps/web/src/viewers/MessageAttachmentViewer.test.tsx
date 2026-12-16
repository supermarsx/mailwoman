import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
import { MessageAttachmentViewer } from './MessageAttachmentViewer.tsx';
import { viewerKindFor } from '../contracts/viewer.ts';
import { apiFetch } from '../api/http.ts';

vi.mock('../api/http.ts', () => ({ apiFetch: vi.fn() }));
vi.mock('../api/transport.ts', () => ({ transportBase: () => '/webmail' }));
afterEach(() => { cleanup(); vi.resetAllMocks(); vi.unstubAllGlobals(); });
const props = { part: { partId: '2', blobId: 'b1', size: 3, type: 'message/rfc822' }, blobUrl: 'blob:message', mime: 'message/rfc822', name: 'message.eml' };

it('recognizes RFC822 and Outlook formats including generic download MIME', () => {
  for (const mime of ['message/rfc822', 'MESSAGE/GLOBAL; charset=UTF-8', 'application/ms-tnef', 'application/vnd.ms-tnef']) expect(viewerKindFor(mime)).toBe('message');
  expect(viewerKindFor('application/octet-stream', 'winmail.dat')).toBe('message');
  expect(viewerKindFor('', 'forwarded.EML')).toBe('message');
  expect(viewerKindFor('application/octet-stream', 'forwarded.MSG')).toBe('message');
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
  expect(await screen.findByRole('heading', {name:'Inner message'})).toBeVisible();
  expect(screen.getByTitle('Inner message')).toHaveAttribute('sandbox','');
  expect(screen.queryByRole('heading', {name:'Outer message'})).toBeNull();
  cleanup();
  expect(revoke).toHaveBeenCalledWith('blob:nested-2');
});
