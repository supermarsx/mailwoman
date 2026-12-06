// A renamed and reordered attachment list must leave the client as the request
// the engine turns into that name and that order: `Email/set` create carries
// `attachments` in list order, each with the row's present name, the inline
// images after them (crates/mw-engine/tests/t124_attachment_order.rs asserts
// what the engine stores for exactly this shape).
import { describe, expect, it } from 'vitest';
import { move, renameAt, sortBy } from '../components/compose/attachments/model.ts';
import { makeOrigin, type ComposeAttachment } from '../components/compose/attachments/origin.ts';
import { sendEnvelope, type DraftInput } from './jmapCompose.ts';

const base: DraftInput = { from: { name: 'Me', email: 'me@example.org' }, to: 'boss@example.org', subject: 'Reordered', htmlBody: '<p>three files</p>', draftMailboxId: 'drafts' };
const attached: ComposeAttachment[] = [
  { name: 'a.pdf', blobId: 'blob-a', size: 9, contentType: 'application/pdf' },
  { name: 'b.txt', blobId: 'blob-b', size: 11, contentType: 'text/plain', origin: makeOrigin('forward', { emailId: 'M1', now: 5000 }) },
  { name: 'c.png', blobId: 'blob-c', size: 8, contentType: null },
];
/** The mapping Compose.tsx applies before a send: name, type and (when known) size of each row, in list order. */
const forSend = (files: readonly ComposeAttachment[]): NonNullable<DraftInput['attachments']> =>
  files.map(file => ({ blobId: file.blobId, name: file.name, type: file.contentType ?? 'application/octet-stream', ...(file.size > 0 ? { size: file.size } : {}) }));
const sentAttachments = (input: DraftInput): Record<string, unknown>[] => {
  const [name, args] = sendEnvelope('acct', input).methodCalls[0]!;
  expect(name).toBe('Email/set');
  return ((args as { create: { draft: { attachments?: Record<string, unknown>[] } } }).create.draft.attachments) ?? [];
};

describe('the order and names of attachments in the send request', () => {
  // The composer's list after: rename a.pdf, then move c first.
  const edited = move(renameAt(attached, 0, 'Résumé final.pdf'), 2, 0);

  it('sends the edited list in its order with its names, sizes and types', () => {
    expect(edited.map(file => file.name)).toEqual(['c.png', 'Résumé final.pdf', 'b.txt']);
    expect(sentAttachments({ ...base, attachments: forSend(edited) })).toEqual([
      { blobId: 'blob-c', name: 'c.png', type: 'application/octet-stream', size: 8, disposition: 'attachment' },
      { blobId: 'blob-a', name: 'Résumé final.pdf', type: 'application/pdf', size: 9, disposition: 'attachment' },
      { blobId: 'blob-b', name: 'b.txt', type: 'text/plain', size: 11, disposition: 'attachment' },
    ]);
  });
  it('puts the images of the body after the attachments, whatever the list order', () => {
    const inline: NonNullable<DraftInput['inline']> = [{ blobId: 'blob-img', cid: 'logo-1@inline.invalid', disposition: 'inline', type: 'image/png', name: 'inline-logo.png' }];
    const sent = sentAttachments({ ...base, attachments: forSend(edited), inline });
    expect(sent.map(part => [part['name'], part['disposition']])).toEqual([
      ['c.png', 'attachment'], ['Résumé final.pdf', 'attachment'], ['b.txt', 'attachment'], ['inline-logo.png', 'inline'],
    ]);
    expect(sent[3]).toEqual({ blobId: 'blob-img', cid: 'logo-1@inline.invalid', disposition: 'inline', type: 'image/png', name: 'inline-logo.png' });
  });
  it('follows a sort of the list', () => {
    const sorted = sortBy(edited, 'size', 'desc');
    expect(sentAttachments({ ...base, attachments: forSend(sorted) }).map(part => part['name'])).toEqual(['b.txt', 'Résumé final.pdf', 'c.png']);
  });
  it('changes nothing but the name on a rename: same blob, no second upload', () => {
    const before = sentAttachments({ ...base, attachments: forSend(attached) });
    const after = sentAttachments({ ...base, attachments: forSend(renameAt(attached, 0, 'Résumé final.pdf')) });
    expect(after[0]).toEqual({ ...before[0], name: 'Résumé final.pdf' });
    expect(after.slice(1)).toEqual(before.slice(1));
  });
  it('never sends where a file came from', () => {
    // Even when a caller passes the rows as they are, only blob id, name, type and size are copied.
    const careless = edited.map(file => ({ ...file, type: file.contentType ?? 'application/octet-stream' })) as unknown as NonNullable<DraftInput['attachments']>;
    const text = JSON.stringify(sendEnvelope('acct', { ...base, attachments: careless }));
    expect(text).not.toContain('origin');
    expect(text).not.toContain('addedAt');
    expect(text).not.toContain('contentType');
  });
  it('sends no attachments property for an empty list', () => {
    const [, args] = sendEnvelope('acct', { ...base, attachments: [] }).methodCalls[0]!;
    expect('attachments' in (args as { create: { draft: Record<string, unknown> } }).create.draft).toBe(false);
  });
});
