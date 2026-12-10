import type { Client } from '../api/client.ts';
import { responseFor } from '../api/jmap.ts';
import { CAP_CORE, CAP_MAIL, type EmailGetResponse, type EmailQueryResponse, type Id, type JmapRequest } from '../api/jmap-types.ts';
import { parseAttachments, type AttachmentItem, type AttachmentPage, type EmailWithAttachments } from './attachments.ts';

/** One-round-trip query for every message with an attachment + its attachment list. */
export function attachmentsQuery(accountId: Id, limit = 200, position = 0): JmapRequest {
  return attachmentMetadataQuery(accountId, limit, position, false);
}

function attachmentMetadataQuery(accountId: Id, limit: number, position: number, countOnly: boolean): JmapRequest {
  return {
    using: [CAP_CORE, CAP_MAIL],
    methodCalls: [
      [
        'Email/query',
        {
          accountId,
          filter: { hasAttachment: true },
          sort: [{ property: 'receivedAt', isAscending: false }],
          limit,
          position,
          calculateTotal: !countOnly,
        },
        'aq',
      ],
      [
        'Email/get',
        {
          accountId,
          '#ids': { resultOf: 'aq', name: 'Email/query', path: '/ids' },
          ...(countOnly
            ? {properties: ['id', 'attachments'], bodyProperties: ['blobId']}
            : {properties: ['id', 'from', 'subject', 'receivedAt', 'size', 'mailboxIds', 'attachments']}),
        },
        'ag',
      ],
    ],
  };
}

/** Load the first batch of files with their message context. */
export async function loadAttachments(client: Client, accountId: Id): Promise<AttachmentItem[]> {
  const res = await client.jmap(attachmentsQuery(accountId));
  const got = responseFor<EmailGetResponse>(res, 'ag');
  return parseAttachments(got.list as EmailWithAttachments[]);
}

const ATTACHMENT_PAGE_SIZE = 50;

/** Page by messages because one message can contain many files. */
export async function loadAttachmentPage(client: Client, accountId: Id, position = 0): Promise<AttachmentPage> {
  const limit = ATTACHMENT_PAGE_SIZE;
  const res = await client.jmap(attachmentsQuery(accountId, limit, position));
  const query = responseFor<EmailQueryResponse>(res, 'aq');
  const got = responseFor<EmailGetResponse>(res, 'ag');
  if (query.accountId !== accountId || got.accountId !== accountId || query.position !== position) {
    throw new Error('Attachment response does not match the requested account or page');
  }
  const next = position + query.ids.length;
  return {
    items: parseAttachments(got.list as EmailWithAttachments[]),
    position,
    nextPosition: query.ids.length === 0 || (query.total !== undefined ? next >= query.total : query.ids.length < limit) ? null : next,
  };
}

/** Count the files on the same first page as the grid, using attachment metadata alone. */
export async function loadAttachmentSidebarCount(client: Client, accountId: Id): Promise<number | null> {
  const res = await client.jmap(attachmentMetadataQuery(accountId, ATTACHMENT_PAGE_SIZE, 0, true));
  const query = responseFor<EmailQueryResponse>(res, 'aq');
  const got = responseFor<EmailGetResponse>(res, 'ag');
  if (query.accountId !== accountId || got.accountId !== accountId || query.position !== 0) {
    throw new Error('Attachment response does not match the requested account or page');
  }
  const count = (got.list as EmailWithAttachments[]).reduce((total, email) => {
    for (const part of email.attachments ?? []) {
      if (part.blobId) total++;
    }
    return total;
  }, 0);
  // A full page without usable attachment blobs cannot establish an empty account.
  return count || (query.ids.length < ATTACHMENT_PAGE_SIZE ? 0 : null);
}
