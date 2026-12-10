import {configureNotificationRuntime} from '../../api/notificationRuntime.ts';
import { storageAuthorityHeaders } from '../../api/storageAuthority.ts';
import { preferenceAccount, preferenceAccountIsCurrent, observePreferenceAccount } from '../../api/accountPreferenceLifecycle.ts';
import { activeLinkedMailbox } from '../../api/linkedMailboxSession.ts';
import { swrCachesEnabled } from '../../api/swrCache.ts';
import { notifyIdentityChange } from '../../api/identityChanges.ts';
// Settings-surface server I/O (t16 e15). One service over an injectable `Fetcher`
// so every component unit-tests without a live server. Same-origin cookie auth,
// byte-identical to the passwd/apikeys services (SPEC §7.4/§19, W12/W13/W15).
//
// Contract sources:
//   • 2FA + sessions  → crates/mw-server/src/twofa_routes.rs (LIVE this milestone)
//   • signatures / notifications / saved-searches / identities → the `mw-store`
//     0017 + frozen-0003 rows. Those persist server-side; the HTTP surface here is
//     the account-prefs contract the web drives (see the DONE report's backend note).

import { withBase } from '../../api/basePath.ts';
import { apiFetch, type ApiRequestInit } from '../../api/http.ts';
import { keyedAttempt, keyedWrite, type RecoveryOptions } from '../../api/recovery.ts';
import { t } from '../../i18n';
import type {
  Identity,
  NotificationConfig,
  PasskeyRegistrationChallenge,
  RecoveryCodes,
  SavedSearch,
  SessionMeta,
  Signature,
  TotpBegin,
  TwofaStatus,
} from './types.ts';

export type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;

const defaultFetcher: Fetcher = (input, init) => apiFetch(input, { credentials: 'same-origin', ...init });

/**
 * Raised on a non-2xx settings request. `message` is localised text chosen from
 * the status and the server's `code` (t32-admin §2.8: the UI never shows the
 * server's English), with the answer's request id as a reference when it sent
 * one. `detail` keeps the server's own text for logs and tests; `status` lets
 * callers special-case 409.
 */
export class SettingsError extends Error {
  readonly status: number;
  readonly code: string | null;
  readonly detail: string;
  readonly requestId: string | null;
  constructor(
    status: number,
    message: string,
    extra: { code?: string | null; detail?: string; requestId?: string | null } = {},
  ) {
    super(message);
    this.name = 'SettingsError';
    this.status = status;
    this.code = extra.code ?? null;
    this.detail = extra.detail ?? message;
    this.requestId = extra.requestId ?? null;
  }
}

/** The localised text for a refused settings request. */
/** t39-e6: passkey-policy and last-factor refusal codes the server names. */
export const PASSKEY_POLICY_CODES: Readonly<Record<string, string>> = {
  passkeyPolicyUserVerification: 'settings-2fa-policy-user-verification',
  passkeyPolicyPlatform: 'settings-2fa-policy-platform',
  passkeyPolicyCrossPlatform: 'settings-2fa-policy-cross-platform',
  passkeyPolicyAttachmentUnknown: 'settings-2fa-policy-attachment-unknown',
  passkeyPolicyResidentKey: 'settings-2fa-policy-resident-key',
  passkeyPolicyLegacy: 'settings-2fa-policy-legacy',
  lastFactorBlocked: 'settings-2fa-policy-last-factor-blocked',
  lastFactorRequired: 'settings-2fa-policy-last-factor-required',
};

export function settingsErrorText(status: number, code: string | null, requestId: string | null): string {
  let id = 'settings-policy-error-generic';
  const policyId = code !== null ? PASSKEY_POLICY_CODES[code] : undefined;
  if (policyId !== undefined) id = policyId;
  else if (code === 'feature_disabled') id = 'settings-policy-error-feature-disabled';
  else if (code === 'forbiddenFrom') id = 'settings-policy-error-sender-forbidden';
  else if (code === 'setting_locked') id = 'settings-policy-error-locked';
  else if (status === 401) id = 'settings-policy-error-signed-out';
  else if (status === 400 || status === 422) id = 'settings-policy-error-invalid';
  else if (status === 403) id = 'settings-policy-error-forbidden';
  else if (status === 404) id = 'settings-policy-error-not-found';
  else if (status === 409) id = 'settings-policy-error-conflict';
  else if (status === 413) id = 'settings-policy-error-too-large';
  else if (status === 429) id = 'settings-policy-error-rate';
  const text = t(id);
  return requestId !== null ? `${text} ${t('settings-policy-reference', { id: requestId })}` : text;
}

async function jsonOrThrow<T>(res: Response): Promise<T> {
  if (!res.ok) {
    // Read the server's code and text without throwing; show neither as such.
    let detail = `request failed with ${res.status}`;
    let code: string | null = null;
    try {
      const body = (await res.json()) as { error?: unknown; code?: unknown };
      if (typeof body.error === 'string' && body.error !== '') detail = body.error;
      if (typeof body.code === 'string' && body.code !== '') code = body.code;
    } catch {
      /* non-JSON body — no detail */
    }
    const requestId = res.headers.get('x-request-id');
    throw new SettingsError(res.status, settingsErrorText(res.status, code, requestId), {
      code,
      detail,
      requestId,
    });
  }
  return (await res.json()) as T;
}

async function okOrThrow(res: Response): Promise<void> {
  await jsonOrThrow<unknown>(res);
}

async function confirmedIdentityWrite(res: Response, expectedId?: string): Promise<void> {
  const result = await jsonOrThrow<{ok?:unknown;id?:unknown} | null>(res);
  if(result?.ok!==true||expectedId!==undefined&&(typeof result.id!=='string'||!result.id||(expectedId!==''&&result.id!==expectedId))) {
    throw new SettingsError(res.status,t('settings-ident-error-generic'));
  }
}

function postJson(fetcher: Fetcher, url: string, body?: unknown, recovery?: RecoveryOptions): Promise<Response> {
  const init: ApiRequestInit = { method: 'POST', ...(recovery ? { recovery } : {}) };
  if (body !== undefined) {
    init.headers = { 'content-type': 'application/json' };
    init.body = JSON.stringify(body);
  }
  return fetcher(url, init);
}

// t52w: the last notification policy read for the active mailbox (see `notifications`).
let notificationsRead:{key:string;inflight?:Promise<NotificationConfig>;value?:NotificationConfig;at:number}|undefined;
function notificationsKey(account:ReturnType<typeof preferenceAccount>,linkId:string|null):string|null {
  return account?JSON.stringify([account.id,account.generation,account.storageAuthority??null,linkId]):null;
}
observePreferenceAccount(()=>{notificationsRead=undefined;});
/**
 * The active mailbox's notification policy when a read of it is in flight or
 * answered less than `maxAgeMs` ago, else `undefined`. For a second boot-time
 * reader of the same mailbox (`readWorkspaceNotifications`), so one page load
 * asks once; `account` and `linkId` must be the active mailbox's.
 */
export function recentNotifications(account:ReturnType<typeof preferenceAccount>,linkId:string|null,maxAgeMs:number):Promise<NotificationConfig>|undefined {
  const key=notificationsKey(account,linkId);
  if(key===null||notificationsRead?.key!==key||key!==notificationsKey(preferenceAccount(),activeLinkedMailbox()?.linkId??null))return undefined;
  if(notificationsRead.inflight)return notificationsRead.inflight.then(value=>structuredClone(value));
  if(notificationsRead.value!==undefined&&Date.now()-notificationsRead.at<maxAgeMs)return Promise.resolve(structuredClone(notificationsRead.value));
  return undefined;
}

export class SettingsService {
  constructor(private readonly fetcher: Fetcher = defaultFetcher) {}

  // ── 2FA management (S1) ──────────────────────────────────────────────────

  async twofaStatus(): Promise<TwofaStatus> {
    return jsonOrThrow<TwofaStatus>(await this.fetcher(withBase('/api/account/2fa')));
  }

  async totpBegin(): Promise<TotpBegin> {
    return jsonOrThrow<TotpBegin>(await postJson(this.fetcher, withBase('/api/account/2fa/totp/begin')));
  }

  /** Confirm TOTP enrolment; returns recovery codes to show ONCE (empty if the
   *  account already had a set). Throws on a wrong code (400). */
  async totpConfirm(code: string): Promise<RecoveryCodes> {
    return jsonOrThrow<RecoveryCodes>(await postJson(this.fetcher, withBase('/api/account/2fa/totp/confirm'), { code }));
  }

  async totpDisable(): Promise<void> {
    await okOrThrow(await postJson(this.fetcher, withBase('/api/account/2fa/totp/disable')));
  }

  async passkeyBegin(): Promise<PasskeyRegistrationChallenge> {
    return jsonOrThrow<PasskeyRegistrationChallenge>(
      await postJson(this.fetcher, withBase('/api/account/2fa/passkey/begin')),
    );
  }

  /** Finish passkey enrolment; returns recovery codes to show ONCE (empty if a
   *  set already existed). */
  async passkeyFinish(body: {
    clientDataJson: string;
    attestationObject: string;
    transports: string;
    label: string;
    authenticatorAttachment?: string;
    residentKey?: boolean;
  }): Promise<RecoveryCodes> {
    return jsonOrThrow<RecoveryCodes>(await postJson(this.fetcher, withBase('/api/account/2fa/passkey/finish'), body));
  }

  async passkeyRemove(handle: string): Promise<void> {
    await okOrThrow(await postJson(this.fetcher, withBase('/api/account/2fa/passkey/remove'), { handle }));
  }

  async recoveryRegenerate(): Promise<RecoveryCodes> {
    return jsonOrThrow<RecoveryCodes>(await postJson(this.fetcher, withBase('/api/account/2fa/recovery/regenerate')));
  }

  // ── Login-time second factor (S1 web half; pre-auth pending token) ────────

  /** Present a second factor for a pending login. Resolves on success, throws a
   *  `SettingsError(401)` on a wrong/absent factor (uniform server 401). */
  async verifyLoginFactor(body: {
    pendingToken: string;
    method: 'totp' | 'recovery' | 'webauthn';
    code?: string;
    credentialId?: string;
    clientDataJson?: string;
    authenticatorData?: string;
    signature?: string;
  }): Promise<void> {
    try {
      await okOrThrow(await postJson(this.fetcher, withBase('/api/login/2fa'), body));
    } catch (e) {
      // A refused factor gets the one uniform text: never which check failed.
      if (e instanceof SettingsError && (e.status === 401 || e.status === 410)) {
        throw new SettingsError(e.status, t('settings-2fa-challenge-failed'), { detail: e.detail });
      }
      throw e;
    }
  }

  // ── Sessions (S11) ───────────────────────────────────────────────────────

  async sessions(): Promise<SessionMeta[]> {
    const out = await jsonOrThrow<{ sessions: SessionMeta[] }>(await this.sessionFetch(withBase('/api/account/sessions')));
    return out.sessions;
  }

  /** Revoke one session by handle. */
  async revokeSession(handle: string): Promise<void> {
    await okOrThrow(await postJson(this.sessionFetch.bind(this), withBase('/api/account/sessions/revoke'), { handle }));
  }

  /** Sign out everywhere else (revoke every session but the current one). */
  async revokeOtherSessions(): Promise<void> {
    await okOrThrow(await postJson(this.sessionFetch.bind(this), withBase('/api/account/sessions/revoke'), { all: true }));
  }

  private async sessionFetch(input:string,init?:RequestInit):Promise<Response>{
    const account=preferenceAccount();const controller=new AbortController();const headers=new Headers(init?.headers);
    if(account)headers.set('X-Mailwoman-Account',account.id);
    const unsubscribe=observePreferenceAccount(value=>{if(value!==account)controller.abort();});
    try{
      const response=await this.fetcher(input,{...init,headers,signal:controller.signal});
      if(controller.signal.aborted)throw new DOMException('Authentication changed','AbortError');
      return response;
    }finally{unsubscribe();}
  }

  private async personalRecordFetch(input:string,init?:RequestInit):Promise<Response> {
    const account=preferenceAccount();
    const headers=new Headers(init?.headers);
    if(account)headers.set('X-Mailwoman-Account',account.id);
    for (const [name, value] of Object.entries(storageAuthorityHeaders(account?.storageAuthority))) headers.set(name,value);
    const response=await this.fetcher(input,{...init,headers});
    if(account&&!preferenceAccountIsCurrent(account))throw new SettingsError(403,t('settings-sig-account-changed'));
    return response;
  }

  // ── Signatures (W12) ─────────────────────────────────────────────────────

  async listSignatures(): Promise<Signature[]> {
    const out = await jsonOrThrow<{ signatures: Signature[] }>(await this.personalRecordFetch.bind(this)(withBase('/api/account/signatures')));
    return out.signatures;
  }

  /** An upsert by name: sending it twice stores it once, so it is retried (t91). */
  async upsertSignature(sig: Signature): Promise<void> {
    const owner=preferenceAccount();
    await okOrThrow(await postJson(this.personalRecordFetch.bind(this), withBase('/api/account/signatures'), sig, { idempotent: true }));
    notifyIdentityChange(owner);
  }

  async deleteSignature(name: string): Promise<void> {
    const owner=preferenceAccount();
    await okOrThrow(
      await this.personalRecordFetch.bind(this)(withBase(`/api/account/signatures/${encodeURIComponent(name)}`), { method: 'DELETE' }),
    );
    notifyIdentityChange(owner);
  }

  /** Re-point (or, with `to` undefined, clear) every identity assignment of a signature name. */
  private async rewriteSignatureReferences(from: string, to: string | undefined): Promise<void> {
    for (const identity of await this.listIdentities()) {
      if (identity.signatureName !== from && identity.replySignatureName !== from) continue;
      const { signatureName, replySignatureName, ...rest } = identity;
      const next: Identity = {
        ...rest,
        ...(signatureName === from ? (to === undefined ? {} : { signatureName: to }) : signatureName !== undefined ? { signatureName } : {}),
        ...(replySignatureName === from ? (to === undefined ? {} : { replySignatureName: to }) : replySignatureName !== undefined ? { replySignatureName } : {}),
      };
      await this.upsertIdentity(next);
    }
  }

  /** Rename: store under the new name, move identity assignments, then drop the old name. */
  async renameSignature(from: string, sig: Signature): Promise<void> {
    await this.upsertSignature(sig);
    await this.rewriteSignatureReferences(from, sig.name);
    await this.deleteSignature(from);
  }

  /** Delete a signature and clear the identity assignments that pointed at it (they fall back to the account/new-message signature). */
  async deleteSignatureAndReferences(name: string): Promise<void> {
    await this.rewriteSignatureReferences(name, undefined);
    await this.deleteSignature(name);
  }

  // ── Identities ───────────────────────────────────────────────────────────

  async listIdentities(): Promise<Identity[]> {
    const out = await jsonOrThrow<{ identities: Identity[] }>(await this.personalRecordFetch.bind(this)(withBase('/api/account/identities')));
    return out.identities;
  }

  /**
   * t91: an update (with an id) is idempotent; a create (no id) is sent with an
   * `Idempotency-Key`, reused when the same identity is saved again after a
   * failure in transit, so a retry never adds a second identity.
   */
  async upsertIdentity(identity: Identity): Promise<void> {
    const owner=preferenceAccount();
    const url = withBase('/api/account/identities');
    const fetch = this.personalRecordFetch.bind(this);
    if (identity.id) {
      await confirmedIdentityWrite(await postJson(fetch, url, identity, { idempotent: true }),identity.id);
    } else {
      await keyedAttempt(`identity:${JSON.stringify(identity)}`, async (key) => confirmedIdentityWrite(await postJson(fetch, url, identity, keyedWrite(key).recovery),''));
    }
    notifyIdentityChange(owner);
  }

  /** A base with variants is refused (409 `has_variants`) unless `variants` says what happens to them. */
  async deleteIdentity(id: string, variants?: 'delete' | 'promote'): Promise<void> {
    const owner=preferenceAccount();
    const query = variants === undefined ? '' : `?variants=${variants}`;
    await confirmedIdentityWrite(
      await this.personalRecordFetch.bind(this)(withBase(`/api/account/identities/${encodeURIComponent(id)}${query}`), { method: 'DELETE' }),
    );
    notifyIdentityChange(owner);
  }

  /** Make an identity the default sender; the previous default is cleared in the same step. */
  async makeIdentityDefault(id: string): Promise<void> {
    const owner=preferenceAccount();
    await confirmedIdentityWrite(await postJson(this.personalRecordFetch.bind(this), withBase(`/api/account/identities/${encodeURIComponent(id)}/default`), undefined, { idempotent: true }));
    notifyIdentityChange(owner);
  }

  // ── Notification rules + quiet hours (W15) ───────────────────────────────

  async notifications(): Promise<NotificationConfig> {
    const owner=preferenceAccount();
    const read=async():Promise<NotificationConfig>=>{
      const value=await jsonOrThrow<NotificationConfig>(await this.personalRecordFetch.bind(this)(withBase('/api/account/notifications')));
      if(owner&&preferenceAccountIsCurrent(owner))configureNotificationRuntime(value);
      return value;
    };
    // t52w: every call still asks the server (a pushed change must be read anew);
    // the read is left for `recentNotifications`. Off with an injected fetcher and
    // wherever the module caches are off (the unit-test runner).
    const key=this.fetcher===defaultFetcher&&swrCachesEnabled()?notificationsKey(owner,activeLinkedMailbox()?.linkId??null):null;
    if(key===null)return read();
    const entry:{key:string;inflight?:Promise<NotificationConfig>;value?:NotificationConfig;at:number}={key,at:0};
    entry.inflight=read().then(value=>{if(notificationsRead===entry){entry.value=value;entry.at=Date.now();}return value;}).finally(()=>{delete entry.inflight;});
    notificationsRead=entry;
    return entry.inflight;
  }

  async saveNotifications(config: NotificationConfig): Promise<void> {
    notificationsRead=undefined;
    await okOrThrow(
      await this.personalRecordFetch.bind(this)(withBase('/api/account/notifications'), {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(config),
      }),
    );
    configureNotificationRuntime(config);
  }

  // ── Saved searches → search folders (W13) ────────────────────────────────

  async listSavedSearches(): Promise<SavedSearch[]> {
    const out = await jsonOrThrow<{ savedSearches: SavedSearch[] }>(
      await this.personalRecordFetch(withBase('/api/account/saved-searches')),
    );
    return out.savedSearches;
  }

  /** t91: as {@link upsertIdentity}: an update is idempotent, a create is keyed. */
  async upsertSavedSearch(search: SavedSearch): Promise<void> {
    const send = async (recovery: RecoveryOptions): Promise<void> => okOrThrow(
      await this.personalRecordFetch(withBase('/api/account/saved-searches'), {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(search),
        recovery,
      } as ApiRequestInit),
    );
    if (search.id) { await send({ idempotent: true }); return; }
    await keyedAttempt(`saved-search:${JSON.stringify(search)}`, (key) => send(keyedWrite(key).recovery));
  }

  async deleteSavedSearch(id: string): Promise<void> {
    await okOrThrow(
      await this.personalRecordFetch(withBase(`/api/account/saved-searches/${encodeURIComponent(id)}`), { method: 'DELETE' }),
    );
  }
}
