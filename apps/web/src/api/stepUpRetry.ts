import { requestStepUp, type StepUpPrompt } from '../components/StepUpDialog.tsx';
import { basePath } from './basePath.ts';
import { consolePath } from './adminPath.ts';

const confirming = new Map<string, Promise<boolean>>();
const confirmingSingle = new Map<string, Promise<void>>();

interface Challenge {
  methods: unknown[];
  singleUse?: unknown;
  action?: unknown;
}

export async function retryStepUp(
  response: Response,
  challenge: Challenge,
  admin: boolean,
  native: boolean,
  selected: string | null,
  signal: AbortSignal | null | undefined,
  assertAuthority: () => void,
  send: (url: string, init: RequestInit) => Promise<Response>,
  retry: () => Promise<Response>,
): Promise<Response> {
  const methods = challenge.methods.filter((value): value is string => typeof value === 'string' && (!native || value !== 'passkey'));
  if (!methods.length) return response;
  assertAuthority();
  const endpoint = `${basePath()}${admin ? `${consolePath()}/step-up` : '/api/security/step-up'}`;
  const scope = `${endpoint}:${selected ?? 'primary'}`;
  const action = challenge.singleUse === true && !admin && typeof challenge.action === 'string' ? challenge.action : undefined;
  return confirmAndRetry(scope, {
    methods,
    send: (proof, begin) => send(`${endpoint}${begin ? '/passkey' : ''}`, {
      method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/json',...(selected ? {'x-mailwoman-link':selected} : {})},
      body:JSON.stringify(action && !begin ? {...proof,action} : proof),
    }),
  }, action !== undefined, response, () => {
    if (signal?.aborted) return false;
    assertAuthority();
    return true;
  }, retry);
}

async function confirmAndRetry(
  scope: string,
  prompt: StepUpPrompt,
  singleUse: boolean,
  refused: Response,
  eligible: () => boolean,
  retry: () => Promise<Response>,
): Promise<Response> {
  if (singleUse) {
    // Keep approval and retry together so each queued write has its own proof.
    const pending = (confirmingSingle.get(scope) ?? Promise.resolve()).then(async () => {
      if (!eligible()) return refused;
      return await requestStepUp(prompt) ? retry() : refused;
    });
    const done = pending.then(() => undefined, () => undefined);
    confirmingSingle.set(scope, done);
    void done.then(() => { if (confirmingSingle.get(scope) === done) confirmingSingle.delete(scope); });
    return pending;
  }
  let confirmation = confirming.get(scope);
  if (!confirmation) {
    confirmation = requestStepUp(prompt).finally(() => { confirming.delete(scope); });
    confirming.set(scope, confirmation);
  }
  return await confirmation ? retry() : refused;
}
