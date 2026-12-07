// t130: a recalled send must not leave the queued message in Drafts next to
// the reopened draft, and the cleanup must never remove a message a send still
// needs, a filed copy, or content the reopened draft does not hold. Undo send
// rebuilds the draft from what was sent; Recall and edit is not cleaned up.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { JmapRequest, JmapResponse } from '../api/jmap-types.ts';

vi.mock('../api/accountPreferenceLifecycle.ts', () => ({
  preferenceAccount: () => ({ id: 'acct1', generation: 1, storageAuthority: 'authority-0123456789' }),
}));
const toast = vi.hoisted(() => ({ info: vi.fn(), error: vi.fn(), success: vi.fn() }));
vi.mock('../components/toast/index.ts', () => ({ toast }));

import { listDrafts } from '../components/compose/drafts-store.ts';
import { recallQueued, type QueuedSend } from './queuedSend.ts';
import { recallFromOutbox } from './recallFromOutbox.ts';
import { recalledDraftId, takeRecalledDraft } from './recalledDraft.ts';
import { removeRecalledEmail } from './recalledEmailCleanup.ts';

type Row = Record<string, unknown>;
interface Server {
  calls: JmapRequest[];
  call: (body: JmapRequest) => Promise<JmapResponse>;
}

/** A server with one message `e1` queued by `sub1`. Each field can be overridden. */
function server(options: {
  cancel?: 'applied' | 'refused';
  submissions?: Row[];
  email?: Row | null;
  destroy?: 'ok' | 'refused' | 'throws';
} = {}): Server {
  const submissions = options.submissions ?? [{ id: 'sub1', emailId: 'e1', undoStatus: 'canceled' }];
  const email = options.email === undefined ? { id: 'e1', keywords: { $draft: true, $seen: true } } : options.email;
  const calls: JmapRequest[] = [];
  const call = async (body: JmapRequest): Promise<JmapResponse> => {
    calls.push(body);
    const out: JmapResponse['methodResponses'] = [];
    for (const [name, args, tag] of body.methodCalls) {
      if (name === 'EmailSubmission/set') {
        out.push(['EmailSubmission/set', options.cancel === 'refused'
          ? { accountId: 'acct1', notUpdated: { sub1: { type: 'forbidden', description: 'sending' } } }
          : { accountId: 'acct1', updated: { sub1: null } }, tag]);
      } else if (name === 'EmailSubmission/get') {
        const ids = args['ids'] as string[] | null;
        out.push(['EmailSubmission/get', { accountId: 'acct1', list: submissions.filter((s) => ids === null || ids.includes(s['id'] as string)) }, tag]);
      } else if (name === 'Email/get') {
        out.push(['Email/get', { accountId: 'acct1', list: email === null ? [] : [email] }, tag]);
      } else if (name === 'Email/set') {
        if (options.destroy === 'throws') throw new Error('network');
        out.push(['Email/set', options.destroy === 'refused'
          ? { accountId: 'acct1', destroyed: [], notDestroyed: { e1: { type: 'serverFail' } } }
          : { accountId: 'acct1', destroyed: args['destroy'] }, tag]);
      }
    }
    return { methodResponses: out, sessionState: 's' };
  };
  return { calls, call };
}

const names = (s: Server): string[] => s.calls.map((c) => c.methodCalls.map((m) => m[0]).join('+'));
const destroys = (s: Server): unknown[] => s.calls.flatMap((c) => c.methodCalls).filter((m) => m[0] === 'Email/set').map((m) => m[1]['destroy']);

beforeEach(() => {
  localStorage.clear();
  toast.info.mockClear(); toast.error.mockClear(); toast.success.mockClear();
  takeRecalledDraft();
});

describe('removeRecalledEmail', () => {
  it('removes the queued message when its only submission is canceled and it is still a draft', async () => {
    const s = server();
    expect(await removeRecalledEmail(s.call, 'acct1', 'e1')).toBe('removed');
    expect(destroys(s)).toEqual([['e1']]);
  });

  it.each([
    ['another submission of it is waiting', [{ id: 'sub1', emailId: 'e1', undoStatus: 'canceled' }, { id: 'sub2', emailId: 'e1', undoStatus: 'pending' }]],
    ['another submission of it was sent', [{ id: 'sub1', emailId: 'e1', undoStatus: 'canceled' }, { id: 'sub2', emailId: 'e1', undoStatus: 'final' }]],
    ['another submission of it failed and can be sent again', [{ id: 'sub1', emailId: 'e1', undoStatus: 'canceled' }, { id: 'sub2', emailId: 'e1', undoStatus: 'canceled', mailwomanFailed: true }]],
    ['a submission of it has an unknown outcome', [{ id: 'sub1', emailId: 'e1', undoStatus: 'final', mailwomanDeliveryUncertain: true }]],
    ['its own submission is not canceled', [{ id: 'sub1', emailId: 'e1', undoStatus: 'pending' }]],
    ['the list does not contain its submission', [{ id: 'sub9', emailId: 'e9', undoStatus: 'canceled' }]],
  ])('keeps it when %s', async (_why, submissions) => {
    const s = server({ submissions });
    expect(await removeRecalledEmail(s.call, 'acct1', 'e1')).toBe('kept');
    expect(destroys(s)).toEqual([]);
  });

  it('keeps a message that is no longer a draft (a copy filed after a send) or is gone', async () => {
    const filed = server({ email: { id: 'e1', keywords: { $seen: true } } });
    expect(await removeRecalledEmail(filed.call, 'acct1', 'e1')).toBe('kept');
    expect(destroys(filed)).toEqual([]);
    const gone = server({ email: null });
    expect(await removeRecalledEmail(gone.call, 'acct1', 'e1')).toBe('kept');
    expect(destroys(gone)).toEqual([]);
  });

  it('reports a refused or failed destroy as kept and does not throw', async () => {
    expect(await removeRecalledEmail(server({ destroy: 'refused' }).call, 'acct1', 'e1')).toBe('kept');
    expect(await removeRecalledEmail(server({ destroy: 'throws' }).call, 'acct1', 'e1')).toBe('kept');
    expect(await removeRecalledEmail(async () => { throw new Error('offline'); }, 'acct1', 'e1')).toBe('kept');
  });
});

const input = {
  to: 'a@example.org', subject: 'Hello', htmlBody: '<p>x</p>',
  identity: { id: 'id-2', name: 'Me', email: 'me@example.org', replyTo: null, signatureHtml: null, signatureText: null, sentMailboxId: null },
  attachments: [{ blobId: 'upload1', name: 'a.pdf', type: 'application/pdf', size: 10 }],
};
const queued = (s: Server): QueuedSend => ({ accountId: 'acct1', submissionId: 'sub1', emailId: 'e1', holdSeconds: 10, input, call: s.call, current: () => true });

describe('undo send (recallQueued)', () => {
  it('cancels, reopens the message as a draft, then removes the queued message', async () => {
    const s = server();
    expect(await recallQueued(queued(s))).toBe(true);
    expect(names(s)).toEqual(['EmailSubmission/set', 'EmailSubmission/get+Email/get', 'Email/set']);
    expect(destroys(s)).toEqual([['e1']]);
    const draft = listDrafts('acct1', 'authority-0123456789').find((d) => d.id === recalledDraftId())!;
    expect(draft).toMatchObject({ to: 'a@example.org', subject: 'Hello' });
    expect(draft.attachments).toEqual([{ name: 'a.pdf', blobId: 'upload1', size: 10, contentType: 'application/pdf' }]);
  });

  it('removes nothing when the cancel was refused: the message may be on its way', async () => {
    const s = server({ cancel: 'refused' });
    expect(await recallQueued(queued(s))).toBe(false);
    expect(s.calls).toHaveLength(1);
    expect(destroys(s)).toEqual([]);
    expect(recalledDraftId()).toBeNull();
  });

  it('removes nothing when another session took over before the answer arrived', async () => {
    const s = server();
    expect(await recallQueued({ ...queued(s), current: () => false })).toBe(false);
    expect(destroys(s)).toEqual([]);
  });

  it('still reopens the draft when the queued message could not be removed', async () => {
    for (const destroy of ['refused', 'throws'] as const) {
      takeRecalledDraft();
      const s = server({ destroy });
      expect(await recallQueued(queued(s))).toBe(true);
      expect(listDrafts('acct1', 'authority-0123456789').some((d) => d.id === recalledDraftId())).toBe(true);
    }
  });

  it('keeps the queued message when it carries extra headers the draft cannot hold', async () => {
    const s = server();
    expect(await recallQueued({ ...queued(s), input: { ...input, headers: [['X-Ticket', '42']] } })).toBe(true);
    expect(destroys(s)).toEqual([]);
    expect(listDrafts('acct1', 'authority-0123456789').some((d) => d.id === recalledDraftId())).toBe(true);
  });

  it('removes nothing when the send did not say which message it created', async () => {
    const s = server();
    const { emailId: _omitted, ...withoutEmail } = queued(s);
    expect(await recallQueued(withoutEmail)).toBe(true);
    expect(s.calls).toHaveLength(1);
    expect(listDrafts('acct1', 'authority-0123456789').some((d) => d.id === recalledDraftId())).toBe(true);
  });
});

const plainEmail = {
  id: 'e1',
  to: [{ name: 'Ann', email: 'ann@example.org' }],
  subject: 'Plan',
  htmlBody: [{ partId: '1', blobId: 'b', size: 5, type: 'text/html' }],
  textBody: [{ partId: '2', blobId: 'c', size: 5, type: 'text/plain' }],
  attachments: [],
  bodyValues: { '1': { value: '<p>hi</p>' }, '2': { value: 'hi' } },
  keywords: { $draft: true },
};

describe('Recall and edit (recallFromOutbox)', () => {
  // Not cleaned up (t130 hand-off): the draft is rebuilt from the server
  // message, and the engine cannot say whether that message carries headers
  // the draft drops (Reply-To, importance, receipts, custom X- headers), so
  // removing the queued message could lose them. It stays in Drafts.
  it('reopens the message as a draft and keeps the queued message', async () => {
    const s = server({ email: plainEmail });
    expect(await recallFromOutbox(s.call, 'acct1', { id: 'sub1', emailId: 'e1', identityId: 'ident-2' })).toBe('recalled');
    expect(destroys(s)).toEqual([]);
    expect(listDrafts('acct1', 'authority-0123456789').find((d) => d.id === recalledDraftId())).toMatchObject({ subject: 'Plan', bodyHtml: '<p>hi</p>' });
  });
});
