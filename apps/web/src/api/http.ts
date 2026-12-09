import {websocketAction,clearWebSocketActions} from './websocketActions.ts';
import {settings as transportSettings} from './settings.ts';
import {observePreferenceAccount as observeActionAccount} from './accountPreferenceLifecycle.ts';
observeActionAccount(clearWebSocketActions);
import {offlineBlobRead} from '../offline/blobCache.ts';
import {verifyOfflineAuthority,revokeOfflineAuthorization} from '../offline/runtime.ts';
import {offlineHttpRead} from '../offline/httpCache.ts';
// The one place the web client calls `fetch` (enforced by the `mw/no-global-fetch`
// lint rule in `eslint.config.js`; the service worker and tests are outside it).
//
// What it adds to `fetch`: the double-submit CSRF token. The server sets a
// readable `mw_csrf` cookie at sign-in (`/api/login`, `/admin/login`) and when a
// signed-in client asks who it is (`GET /api/me`, `GET /admin/session`). With
// `MW_CSRF_STRICT=true` — what `deploy.sh` writes for a new installation — every
// POST/PUT/PATCH/DELETE authorised by a cookie must repeat that value in
// `X-CSRF-Token`, or it is answered
// `403 {"error":"missing or invalid CSRF token"}` before any handler runs
// (`state_change_guard`, `crates/mw-server/src/lib.rs`).
//
// What it does not do: it sets no `credentials` mode, no base path and no
// content type — those stay with the caller.
//
// A request with an `Authorization` header is treated like any other. The server
// excuses a bearer request from the check only when no session cookie comes with
// it, so the token is sent whenever the cookie can be read. In a native shell the
// server is another origin, its cookies are not in `document.cookie`, and the
// bearer request goes out exactly as the caller built it.
//
// In a native shell (t31) the SPA's own origin is the shell, not the server. A
// root-relative request (`/api/...`) is sent to the configured server instead,
// with the bearer token and no cookies, through the transport `transport.ts`
// registers with `setNativeTransport`. The server's answer to a sign-in route
// carries the token for a native client; it is handed back to that transport to
// keep. An absolute URL is left alone: `client.ts` builds those and attaches the
// token itself.
//
// Every request through here can name its client in `X-Mailwoman-Client`
// (t32-cfg §4.18): `transport.ts` registers what to send with `setClientHeader`.
// A browser sends it on the sign-in routes only, so every other request goes out
// exactly as the caller built it; a native shell sends it on every request.
//
// Imports: `basePath.ts` only, which has none of its own, so `platform/browser.ts`
// can import this module without closing the `transport.ts` cycle it avoids.

import { basePath, stripBase } from './basePath.ts';
import { consolePath } from './adminPath.ts';
import { adminSessionGeneration,observeAdminResponse } from './adminSession.ts';
import { preferenceAccount, preferenceAccountIsCurrent, type PreferenceAccount } from './accountPreferenceLifecycle.ts';
import {activeLinkedMailbox,linkedMailboxEpoch,LinkedContextUnsupportedError} from './linkedMailboxSession.ts';
import {linkedRoute,linkedUnsignedResource} from './linkedAccountRouting.ts';
import { recoverRequest, type RecoveryOptions } from './recovery.ts';
import { rateAwareSend, type PaceClass } from './rateAware.ts';
import { adoptBootstrap, bootstrapActive, takeSeed } from './bootstrap.ts';

export interface MailboxTarget {
  readonly linkId: string | null;
  readonly accountId: string;
  readonly storageAuthority: string;
  readonly owner: PreferenceAccount;
}

export interface ApiRequestInit extends RequestInit {
  /** Explicit effective-Me/discovery probe. Never sent as a fetch option. */
  mailboxContext?:string|null;
  /** Verified catalog target for unified mail and transfers. */
  mailboxTarget?:MailboxTarget;
  /** t82: retry/recover this request (see `recovery.ts`). Never sent as a fetch option. */
  recovery?:RecoveryOptions;
  /** t106: `background` pacing for prefetch and other work nobody is waiting for (see `rateAware.ts`). Never sent as a fetch option. */
  pace?:PaceClass;
  /** A passive probe returns an access refusal to its caller without prompting for credentials. */
  promptStepUp?:boolean;
}

/** The readable cookie holding the token (`hardening::CSRF_COOKIE`). */
const CSRF_COOKIE = 'mw_csrf';
/** The header the token is repeated in (`hardening::CSRF_HEADER`). */
const CSRF_HEADER = 'X-CSRF-Token';
/** The `error` field of the guard's 403 (`state_change_guard`). */
const CSRF_REFUSAL = 'missing or invalid CSRF token';

/** Methods the guard does not check. */
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Where a native shell sends root-relative requests (registered by
 * `transport.ts`; `null` in a browser).
 */
export interface NativeTransport {
  /** The server's base URL without a trailing slash, or `null` when none is set. */
  base(): string | null;
  /** The bearer token, or `null` before sign-in. */
  token(): Promise<string | null>;
  /** Keep the token a sign-in route answered with. */
  setToken(token: string): Promise<void>;
}

let native: NativeTransport | null = null;

/** The header a client names itself in (`X-Mailwoman-Client`, t32-cfg §4.18). */
const CLIENT_HEADER = 'X-Mailwoman-Client';

/** What a request names its client as (registered by `transport.ts`). */
export interface ClientHeader {
  /** The `X-Mailwoman-Client` value, such as `browser/26.20.0`. */
  value: string;
  /** Send it on every request (a native shell), not only on sign-in. */
  everyRequest: boolean;
}

let clientHeader: (() => ClientHeader) | null = null;

/** Install (or, with `null`, remove) what requests name their client as. */
export function setClientHeader(source: (() => ClientHeader) | null): void {
  clientHeader = source;
}

/** Install (or, with `null`, remove) the native transport. */
export function setNativeTransport(transport: NativeTransport | null): void {
  native = transport;
}

/** The sign-in routes whose answer carries a native client's token. */
function isSignInPath(path: string): boolean {
  return path === '/api/login' || path.startsWith('/api/login/2fa') || path === '/api/login/passkey/finish';
}

/** The path of `input` without the deploy prefix, for the route checks above. */
function requestPath(input: string): string {
  const url = new URL(input, globalThis.location?.href ?? 'http://localhost');
  return stripBase(url.pathname, basePath());
}

/**
 * `init` with `X-Mailwoman-Client` added where it is sent (see `setClientHeader`),
 * else `init` unchanged. A plain header object stays a plain object.
 */
function withClientHeader(input: string, init: RequestInit | undefined): RequestInit | undefined {
  if (clientHeader === null) return init;
  const { value, everyRequest } = clientHeader();
  if (!everyRequest && !isSignInPath(requestPath(input))) return init;
  const given = init?.headers;
  if (given instanceof Headers || Array.isArray(given)) {
    const headers = new Headers(given);
    headers.set(CLIENT_HEADER, value);
    return { ...init, headers };
  }
  return { ...init, headers: { ...given, [CLIENT_HEADER]: value } };
}

/** `/api/...` but not `//host/...` (a scheme-relative URL names another host). */
function isRootRelative(input: string): boolean {
  return input.startsWith('/') && !input.startsWith('//');
}

/**
 * Send a root-relative request to the native shell's server: the bearer token
 * instead of cookies, and no CSRF token (the server does not check a request
 * whose only authority is its bearer token). A sign-in answer's token is kept.
 */
async function sendNative(transport: NativeTransport, input: string, init: RequestInit | undefined, assertAuthority:()=>void): Promise<Response> {
  const token = await transport.token();
  assertAuthority();
  const base = transport.base();
  if (base === null) throw new TypeError('no server address is configured');
  const path = stripBase(input, basePath());
  const headers = new Headers(init?.headers);
  if (token !== null && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(`${base}${path}`, { ...init, headers, credentials: 'omit' });
  if (res.ok && isSignInPath(path.split('?')[0] ?? path)) {
    const body = (await res.clone().json().catch(() => null)) as { token?: unknown } | null;
    if (typeof body?.token === 'string' && body.token !== '') await transport.setToken(body.token);
  }
  return res;
}

/** The current CSRF token from `document.cookie`, or `null` when there is none. */
export function csrfToken(): string | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${CSRF_COOKIE}=`;
  for (const part of document.cookie.split(';')) {
    const pair = part.trim();
    if (pair.startsWith(prefix)) {
      const value = pair.slice(prefix.length);
      return value === '' ? null : value;
    }
  }
  return null;
}

/** `fetch` with the arguments the caller gave: no `init` stays no `init`. */
function send(input: string, init: RequestInit | undefined): Promise<Response> {
  return init === undefined ? fetch(input) : fetch(input, init);
}

function withToken(init: RequestInit | undefined, token: string): RequestInit {
  const headers = new Headers(init?.headers);
  headers.set(CSRF_HEADER, token);
  return { ...init, headers };
}

/** Is `res` the guard's token refusal? Reads a clone, so the body stays unread. */
async function isCsrfRefusal(res: Response): Promise<boolean> {
  if (res.status !== 403) return false;
  try {
    const body = (await res.clone().json()) as { error?: unknown } | null;
    return body?.error === CSRF_REFUSAL;
  } catch {
    return false; // not JSON: some other 403
  }
}

/**
 * The GET that makes the server issue a token for `input`: `<console>/session`
 * for an admin route (`/admin/session` unless the console is elsewhere, see
 * `adminPath.ts`), `/api/me` for everything else, under the same origin and
 * deploy prefix as `input`.
 */
function tokenSource(input: string): string {
  const base = basePath();
  const url = new URL(input, globalThis.location?.href ?? 'http://localhost');
  const path = stripBase(url.pathname, base);
  const root = consolePath();
  const source = path.startsWith(`${root}/`) ? `${root}/session` : '/api/me';
  const absolute = /^[a-z][a-z0-9+.-]*:\/\//i.test(input);
  return `${absolute ? url.origin : ''}${base}${source}`;
}

/** One request per source at a time: parallel refused writes share its answer. */
const refreshing = new Map<string, Promise<string | null>>();

/** Ask the server for a token; `null` when it issues none (not signed in). */
function refreshToken(source: string): Promise<string | null> {
  const running = refreshing.get(source);
  if (running !== undefined) return running;
  const next = (async () => {
    const epoch=adminSessionGeneration();
    try {
      const res = await fetch(source, { credentials: 'same-origin' });
      observeAdminResponse(source,res.status,epoch,true);
      if (!res.ok) return null;
      const body = (await res.json().catch(() => null)) as { csrfToken?: unknown } | null;
      // The cookie is what the server compares against, so it wins; the body
      // field covers a response whose `Set-Cookie` has not been applied yet.
      return csrfToken() ?? (typeof body?.csrfToken === 'string' ? body.csrfToken : null);
    } catch {
      return null;
    } finally {
      refreshing.delete(source);
    }
  })();
  refreshing.set(source, next);
  return next;
}

/**
 * `fetch`, plus the CSRF token on a write.
 *
 * For a method other than GET/HEAD/OPTIONS the value of the `mw_csrf` cookie is
 * sent as `X-CSRF-Token`. With no such cookie the request is sent as given.
 *
 * If the server refuses the write for its token, a token is requested once
 * (see `tokenSource`) and the write is sent once more. The guard refuses before
 * the handler runs, so the first attempt changed nothing. A body that can be
 * read only once (a stream) is not sent again; the refusal is returned.
 *
 * In a native shell a root-relative `input` goes to the configured server with
 * the bearer token instead (see `setNativeTransport`).
 *
 * `X-Mailwoman-Client` is added where `setClientHeader` says so.
 */
async function rawApiFetch(input: string, given: RequestInit|undefined, assertAuthority:()=>void, pace?: PaceClass): Promise<Response> {
  const epoch=adminSessionGeneration();
  assertAuthority();
  const method=(given?.method??'GET').toUpperCase();
  // t106: a 429/503 is waited out and a safe request sent again; background work
  // yields to the user; an identical GET in flight is answered once.
  const response=await rateAwareSend({method,path:requestPath(input),body:given?.body,pace,signal:given?.signal},
    ()=>sendApiFetch(input,given,assertAuthority),shareKey(input,method,given));
  observeAdminResponse(input,response.status,epoch);
  return response;
}
/** A key for GETs that may share one in-flight request: no body, no abort signal, same headers. */
function shareKey(input: string, method: string, init: RequestInit|undefined): string|undefined {
  if(method!=='GET'||init?.body!=null||init?.signal!=null||init?.keepalive===true)return undefined;
  const headers=[...new Headers(init?.headers).entries()].sort(([a],[b])=>a<b?-1:a>b?1:0);
  return JSON.stringify([input,init?.credentials??'',headers]);
}
async function sendApiFetch(input: string, given: RequestInit|undefined, assertAuthority:()=>void): Promise<Response> {
  const init = withClientHeader(input, given);
  if (native !== null && isRootRelative(input)) return sendNative(native, input, init,assertAuthority);
  const method = (init?.method ?? 'GET').toUpperCase();
  const path = requestPath(input);
  // Mailbox selection, discovery and status must be available while the
  // action channel reconnects after idle or an account change.
  const mailboxHttp = method === 'POST' && (path === '/api/mail/status' || /^\/api\/accounts\/[^/]+\/switch$/.test(path))
    || method === 'GET' && (path === '/api/accounts'
      || path === '/jmap/session' && new Headers(init?.headers).has('x-mailwoman-link'));
  const ordinarySend=async(options:RequestInit|undefined):Promise<Response>=>{
    const values=transportSettings();
    const preference=values['realtime.actions.preferWebSocket']?.value;
    // Settings themselves bootstrap this preference. A readable session proof
    // lets that read try the default action transport; the server still checks
    // the actual session and current administrator policy before dispatch.
    if(mailboxHttp||preference===false||values['realtime.actions.enabled']?.value===false
      ||preference!==true&&!csrfToken())return send(input,options);
    const response=await websocketAction(input,options,`${location.origin}${basePath()}`,true,assertAuthority);
    assertAuthority();return response??send(input,options);
  };
  if (SAFE_METHODS.has(method)) return ordinarySend(init);
  const token = csrfToken();
  const res = await ordinarySend(token === null ? init : withToken(init, token));
  if (!(await isCsrfRefusal(res))) return res;
  if (typeof ReadableStream !== 'undefined' && init?.body instanceof ReadableStream) return res;
  const fresh = await refreshToken(tokenSource(input));
  if (fresh === null) return res;
  assertAuthority();
  return ordinarySend(withToken(init, fresh));
}


/**
 * t52w: send `GET /api/bootstrap` (or adopt the one the boot script already
 * started as `globalThis.__mwBootstrap`) as this page load's seed. A plain
 * cookie request in the default cache mode, so the browser revalidates its last
 * answer with `If-None-Match`; never over the WebSocket. Not in a native shell,
 * whose requests carry a bearer token instead.
 */
export function startBootstrap(): void {
  if (native !== null) return;
  const started = (globalThis as { __mwBootstrap?: unknown }).__mwBootstrap;
  delete (globalThis as { __mwBootstrap?: unknown }).__mwBootstrap;
  if (started instanceof Promise) { adoptBootstrap(started as Promise<Response>); return; }
  if (typeof fetch !== 'function') return;
  adoptBootstrap(fetch(`${basePath()}/api/bootstrap`, { credentials: 'same-origin', headers: { accept: 'application/json' } }));
}

const confirming = new Map<string, Promise<boolean>>();
const confirmingSingle = new Map<string, Promise<void>>();

/** A refusal occurs before the handler mutates state. Confirm once, then retry once. */
export async function apiFetch(input: string, options?: ApiRequestInit): Promise<Response> {
  if(options?.mailboxTarget && /^(?:blob|data):/i.test(input))throw new LinkedContextUnsupportedError();
  // blob:/data: URLs name bytes the page already holds, not an API route: no linked-context check, no CSRF, no retry.
  if (/^(?:blob|data):/i.test(input)) { const { mailboxContext: _m, pace: _p, recovery: _r, promptStepUp: _s, ...plain } = options ?? {}; return fetch(input, plain); }
  if (options?.recovery !== undefined) {
    const { recovery, ...rest } = options;
    const authority = recovery.authority ?? ((): string | null => preferenceAccount()?.storageAuthority ?? null);
    return recoverRequest(input, rest, (init) => apiFetch(input, init as ApiRequestInit | undefined), { ...recovery, authority });
  }
  const contextEpoch=linkedMailboxEpoch();
  const {mailboxContext,mailboxTarget,pace,promptStepUp,...ordinary}=options??{};
  let given:RequestInit|undefined=mailboxContext===undefined&&mailboxTarget===undefined&&pace===undefined&&promptStepUp===undefined?options:ordinary;
  const adminEpoch=adminSessionGeneration();
  const routePath=requestPath(input);
  const admin=routePath.startsWith(`${consolePath()}/`);
  const target=new URL(input,globalThis.location?.href??'http://localhost');
  const expectedOrigin=native?.base()?new URL(native.base()!).origin:globalThis.location?.origin;
  const ownServer=isRootRelative(input)||target.origin===expectedOrigin;
  const active=activeLinkedMailbox();
  if(mailboxTarget){
    const method=(given?.method??'GET').toUpperCase();
    const allowed=(method==='POST'&&(routePath==='/jmap/api'||routePath==='/api/mail/status'||routePath==='/api/import/eml'||routePath==='/api/export/selection'))
      ||(method==='GET'&&(routePath==='/api/import/formats'||routePath==='/api/account/notifications'||/^\/api\/export\/[^/]+$/.test(routePath)));
    const rootOrigin=globalThis.location?.origin??'http://localhost';
    const scopedOrigin=isRootRelative(input)?rootOrigin:expectedOrigin;
    if(target.origin!==scopedOrigin||admin||!allowed||mailboxContext!==undefined||!mailboxTarget.accountId||!mailboxTarget.storageAuthority)throw new LinkedContextUnsupportedError();
  }
  let selected:string|null=null;
  // t52w: a public route (public-config, the sign-in challenge…) answers every
  // visitor alike and never carries a link selector, so a linked-mailbox change
  // while it is in flight (init() reinstalls the sign-in context at boot) does
  // not make its answer belong to someone else: it is not aborted for that.
  const publicRoute=ownServer&&!admin&&linkedRoute(routePath)==='public';
  if(ownServer&&!admin){
    const scope=linkedRoute(routePath);
    if(mailboxContext!==undefined&&routePath!=='/api/me'&&routePath!=='/jmap/session'&&routePath!=='/.well-known/jmap')throw new LinkedContextUnsupportedError();
    if(active&&scope==='unsupported')throw new LinkedContextUnsupportedError();
    if(mailboxTarget&&scope!=='mailbox')throw new LinkedContextUnsupportedError();
    selected=mailboxTarget?mailboxTarget.linkId:scope==='mailbox'?(mailboxContext===undefined?active?.linkId??null:mailboxContext):null;
    const headers=new Headers(given?.headers);
    if(headers.has('x-mailwoman-link'))throw new LinkedContextUnsupportedError();
    if(target.searchParams.has('mwLink')){
      if(!selected||!linkedUnsignedResource(routePath)||target.searchParams.getAll('mwLink').length!==1||target.searchParams.get('mwLink')!==selected)throw new LinkedContextUnsupportedError();
      target.searchParams.delete('mwLink');
      input=isRootRelative(input)?`${target.pathname}${target.search}${target.hash}`:target.href;
    }
    if(selected)headers.set('x-mailwoman-link',selected);
    if(mailboxTarget){
      headers.set('x-mailwoman-account',mailboxTarget.accountId);
      headers.set('x-mailwoman-storage-authority',mailboxTarget.storageAuthority);
    }
    if(selected||mailboxTarget)given={...given,headers,...(mailboxTarget?{redirect:'error' as const}:{})};
  }
  const account=preferenceAccount();
  const expectedAccount=new Headers(given?.headers).get('X-Mailwoman-Account');
  const assertAuthority=():void=>{
    if(given?.signal?.aborted||(!admin&&ownServer&&!publicRoute&&contextEpoch!==linkedMailboxEpoch())||(admin&&adminEpoch!==adminSessionGeneration())||(mailboxTarget&&!preferenceAccountIsCurrent(mailboxTarget.owner))||(!mailboxTarget&&expectedAccount!==null&&account!==null&&(!preferenceAccountIsCurrent(account)||account.id!==expectedAccount)))throw new DOMException('Authentication changed before dispatch','AbortError');
  };
  const originalNative = native;
  const originalToken = originalNative === null ? null : await originalNative.token();
  assertAuthority();
  // t52w: a primary-context GET with no body may be answered once from this page
  // load's `/api/bootstrap` seed (see `bootstrap.ts`, which applies the account rules).
  const seedable=native===null&&!admin&&ownServer&&selected===null&&!mailboxTarget&&mailboxContext===undefined
    &&(given?.method??'GET').toUpperCase()==='GET'&&given?.body==null&&given?.credentials!=='omit';
  // While offline, the identity checked first is that of the mailbox this request acts as
  // (`selected`: null = the sign-in mailbox), never just the open one (t143).
  const dispatch=async():Promise<Response>=>{if(!admin&&ownServer&&account&&(routePath.startsWith('/api/')||routePath.startsWith('/jmap/'))&&!/^\/api\/(?:me|login|logout|twofa|sso)(?:\/|$)/.test(routePath))await verifyOfflineAuthority(selected);
    if(seedable&&bootstrapActive()){const seeded=await takeSeed(`${routePath}${target.search}`,new Headers(given?.headers));if(seeded!==null){assertAuthority();return seeded;}}
    return rawApiFetch(input,given,assertAuthority,pace);};
  const response = await (!admin&&ownServer?offlineHttpRead(routePath,given,account,()=>offlineBlobRead(input,routePath,given,account,dispatch)):dispatch());
  if(!admin)assertAuthority();
  if(!admin&&ownServer&&response.status===401)await revokeOfflineAuthorization();
  if (response.status !== 403 || promptStepUp===false || typeof response.clone !== 'function' || typeof document === 'undefined'
    || new Headers(given?.headers).has('authorization') || given?.credentials === 'omit'
    || (typeof ReadableStream !== 'undefined' && given?.body instanceof ReadableStream)
    || given?.signal?.aborted) return response;
  if (!ownServer) return response;
  const path = requestPath(input);
  if (path.includes('/step-up')) return response;
  const body = await response.clone().json().catch(() => null) as { code?: unknown; methods?: unknown; singleUse?: unknown; action?: unknown } | null;
  if (body?.code !== 'step_up_required' || !Array.isArray(body.methods)) return response;
  assertAuthority();
  const endpoint = `${basePath()}${path.startsWith(`${consolePath()}/`) ? `${consolePath()}/step-up` : '/api/security/step-up'}`;
  const confirmationKey=`${endpoint}:${selected??'primary'}`;
  const methods = body.methods.filter((value): value is string => typeof value === 'string' && (native === null || value !== 'passkey'));
  if (methods.length === 0) return response;
  const ask = (action?: string): Promise<boolean> => import('../components/StepUpDialog.tsx').then(({ requestStepUp }) => requestStepUp({
    methods,
    send: (proof, begin) => rawApiFetch(`${endpoint}${begin ? '/passkey' : ''}`, {
      method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json',...(selected?{'x-mailwoman-link':selected}:{})},
      body:JSON.stringify(action&&!begin?{...proof,action}:proof),
    },assertAuthority),
  }));
  const retry = async (): Promise<Response> => {
    if (given?.signal?.aborted || native !== originalNative || (originalNative !== null && await originalNative.token() !== originalToken)) return response;
    assertAuthority();
    const retried=await rawApiFetch(input,given,assertAuthority,pace);
    if(!admin)assertAuthority();
    return retried;
  };
  if (body.singleUse === true && !admin && typeof body.action === 'string') {
    const action = body.action;
    // Keep approval and retry together so each queued write has its own proof.
    const pending = (confirmingSingle.get(confirmationKey) ?? Promise.resolve()).then(async () => {
      if (given?.signal?.aborted) return response;
      assertAuthority();
      return await ask(action) ? retry() : response;
    });
    const done = pending.then(() => undefined, () => undefined);
    confirmingSingle.set(confirmationKey, done);
    void done.then(() => { if(confirmingSingle.get(confirmationKey)===done) confirmingSingle.delete(confirmationKey); });
    return pending;
  }
  let confirmation = confirming.get(confirmationKey);
  if (confirmation === undefined) {
    confirmation = ask().finally(() => { confirming.delete(confirmationKey); });
    confirming.set(confirmationKey, confirmation);
  }
  return await confirmation ? retry() : response;
}
