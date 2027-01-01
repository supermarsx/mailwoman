// Pure wire helpers; safe in a worker without DOM or settings side effects.
import {CAP_CORE,CAP_MAIL,type Id,type Invocation,type JmapRequest,type JmapResponse} from './jmap-types.ts';
const MAIL_USING=[CAP_CORE,CAP_MAIL];
export const COUNTS_CALL_ID='mb';
export function request(using: string[], methodCalls: Invocation[]): JmapRequest {
  return { using, methodCalls };
}

export function updateEmails(accountId: Id, patches: Record<Id, Record<string, unknown>>, includeCounts = true): JmapRequest {
  const calls: Invocation[] = [['Email/set', { accountId, update: patches }, 'set']];
  if (includeCounts) calls.push(['Mailbox/get', { accountId, ids: null }, COUNTS_CALL_ID]);
  return request(MAIL_USING, calls);
}
export function responseFor<T>(res: JmapResponse, callId: string): T {
  const found = res.methodResponses.find((m) => m[2] === callId);
  if (found === undefined) {
    throw new Error(`no method response for call "${callId}"`);
  }
  if (found[0] === 'error') {
    const err = found[1] as { type?: string; description?: string;code?:unknown;retryAfterSeconds?:unknown };
    throw Object.assign(new Error(`JMAP method error: ${err.type ?? 'unknown'} ${err.description ?? ''}`.trim()),{
      ...(typeof err.code==='string'?{code:err.code}:{}),
      ...(typeof err.retryAfterSeconds==='number'&&Number.isFinite(err.retryAfterSeconds)?{retryAfterSeconds:err.retryAfterSeconds}:{}),
    });
  }
  return found[1] as T;
}
