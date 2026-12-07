// A recalled send leaves the message the server had queued in Drafts, next to
// the draft the composer reopens (t130). Once the cancel is confirmed and the
// reopened draft is stored, that queued message is removed here.
//
// It is removed only when the server confirms, in one answer, that
//  - every submission of the message is canceled (none waiting, sending, sent,
//    failed or of unknown outcome), so no send can still need it, and
//  - the message is still a draft, so it is not a copy filed after a send.
// Any other answer, a refused destroy or a network failure keeps it: the
// result is then the extra row in Drafts that existed before this cleanup.

import { CAP_CORE, CAP_MAIL, CAP_SUBMISSION, type Id, type JmapRequest, type JmapResponse } from '../api/jmap-types.ts';
import { request, responseFor } from '../api/jmap.ts';

interface SubmissionRow {
  id: Id;
  emailId: Id;
  undoStatus: string;
  mailwomanFailed?: boolean;
  mailwomanDeliveryUncertain?: boolean;
}

interface DraftRow {
  id: Id;
  keywords?: Record<string, boolean> | null;
}

export type RecalledCleanup = 'removed' | 'kept';

/** Cancel a submission and, in the same request, read which message it sends. */
export function cancelAndIdentify(accountId: Id, submissionId: Id): JmapRequest {
  return request([CAP_CORE, CAP_MAIL, CAP_SUBMISSION], [
    ['EmailSubmission/set', { accountId, update: { [submissionId]: { undoStatus: 'canceled' } } }, 'set'],
    ['EmailSubmission/get', { accountId, ids: [submissionId] }, 'sub'],
  ]);
}

/** The message of `submissionId` in an answer to {@link cancelAndIdentify}, if it says. */
export function identifiedEmail(res: JmapResponse, submissionId: Id): Id | null {
  try {
    const row = responseFor<{ list?: SubmissionRow[] | null }>(res, 'sub').list?.find((s) => s.id === submissionId);
    return typeof row?.emailId === 'string' && row.emailId !== '' ? row.emailId : null;
  } catch {
    return null;
  }
}

/** Remove the queued message of a canceled send. Never throws. */
export async function removeRecalledEmail(
  call: (body: JmapRequest) => Promise<JmapResponse>,
  accountId: Id,
  emailId: Id,
): Promise<RecalledCleanup> {
  try {
    const check = await call(request([CAP_CORE, CAP_MAIL, CAP_SUBMISSION], [
      ['EmailSubmission/get', { accountId, ids: null }, 'subs'],
      ['Email/get', { accountId, ids: [emailId], properties: ['id', 'keywords'] }, 'kw'],
    ]));
    const subs = responseFor<{ list?: SubmissionRow[] | null }>(check, 'subs').list;
    const email = responseFor<{ list?: DraftRow[] | null }>(check, 'kw').list?.find((row) => row.id === emailId);
    if (!Array.isArray(subs) || email === undefined || email.keywords?.['$draft'] !== true) return 'kept';
    const mine = subs.filter((s) => s.emailId === emailId);
    // The canceled submission itself must be in the list; an answer without it is not the whole list.
    if (mine.length === 0) return 'kept';
    if (mine.some((s) => s.undoStatus !== 'canceled' || s.mailwomanFailed === true || s.mailwomanDeliveryUncertain === true)) return 'kept';
    const res = await call(request([CAP_CORE, CAP_MAIL], [['Email/set', { accountId, destroy: [emailId] }, 'd']]));
    const set = responseFor<{ destroyed?: Id[] | null; notDestroyed?: Record<Id, unknown> | null }>(res, 'd');
    return set.notDestroyed?.[emailId] === undefined && set.destroyed?.includes(emailId) === true ? 'removed' : 'kept';
  } catch {
    return 'kept';
  }
}
