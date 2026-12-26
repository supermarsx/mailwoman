/* @mw-offline-background */
// The injected queue module owns Background Sync and explicit foreground replay
// messages. It verifies each stored account; POST bodies never enter CacheStorage.
// Mailwoman app-shell Service Worker (plan §2.5, owned by e5). Hand-rolled — no
// Workbox. Ships copied verbatim into dist/ (no bundling), so it cannot import
// from src/. This file is the only implementation of its routing: the unit tests
// (src/sw/sw.test.ts) load and run THIS file, there is no second copy to keep in
// sync.
//
// What may be stored (t28-e3). Cache Storage is plaintext on disk and the Cache
// API ignores HTTP cache directives, so a response header cannot opt out — the
// decision is made here, in chooseStrategy(), and nowhere else:
//   - cache-first  for hashed build assets + fonts (immutable, not user data)
//   - network-first for the two PUBLIC, pre-auth config endpoints in
//     CACHEABLE_API (cache is the offline fallback)
//   - navigation to the mail app's shell (SHELL_DOCUMENTS) → network, with the
//     stored shell as the offline fallback; every other navigation (the admin
//     console wherever the operator put it, the OAuth consent screen, unknown
//     pages) is never handled
//   - everything else → not handled by this worker at all (plain network).
//     That includes every other /jmap/* and /api/* path: /jmap/download/*
//     (attachment bytes, whole .eml source), /api/export/*, /api/me,
//     /jmap/session, /jmap/eventsource. None of it is ever written to a cache.
// Only a complete 200 is stored (never a 206 partial), entries are capped in
// number and age (LIMITS), and every `mw-*` cache is deleted when the page sends
// a logout request (LOGOUT_PATHS).

// Must equal shellCacheName(SHELL_CACHE_VERSION) from src/contracts/offline.ts.
const CACHE_NAME = 'mw-shell-v1';

// ── Integrity (t63 R1) ─────────────────────────────────────────────────────
// Cache Storage belongs to the whole origin and CSP does not restrict
// `caches.*`, so any script running in a page of this origin (a browser
// analytics tag, for one) can write entries into the cache below. Nothing this
// worker serves from it may therefore be trusted on sight:
//   - every cached /assets/ file (scripts, wasm, stylesheets, fonts, images)
//     and the stored shell must match the SHA-256 the build recorded for it
//     here (vite.config.ts `mw-asset-integrity` writes the manifest into
//     dist/sw.js; this file itself is never stored in Cache Storage), after
//     undoing the two rewrites the server makes under a deploy prefix. Without
//     a manifest (an unbuilt checkout) neither is served from the cache;
//   - stored headers are never served: a cached response gets a Content-Type
//     from its extension plus `nosniff`, so a stored "stylesheet" cannot run
//     as a script; the offline shell also gets the fixed shell CSP;
//   - only the mail shell's windows, and the app's own workers (a
//     manifest-listed /assets/ script), are answered from the cache: the admin
//     console and every other page always go to the network;
//   - a stored timestamp from the future is treated as no timestamp;
//   - the two cached public API answers must parse as JSON.
const ASSET_DIGESTS = /* @mw-asset-digests */ null;
// What installation fetches (t52w, src/sw/offlineTiers.ts). `web.offline.precacheMode`
// "app" (the default): what an offline start into the mailbox, reading and
// writing mail need (OFFLINE_APP_ASSETS). "all": every script, stylesheet,
// wasm module, app translation pack and PDF.js file (OFFLINE_ASSETS). Anything
// else is stored when first used, by cacheFirst() below.
const OFFLINE_ASSETS = /* @mw-offline-assets */ [];
const OFFLINE_APP_ASSETS = /* @mw-app-assets */ [];
const PDF_DOCUMENT = '/pdfjs/web/mailwoman.html';
const OFFLINE_PDF_CSP = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' data:; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self' blob: data:; connect-src 'self' blob: data:; media-src blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'; require-trusted-types-for 'script'; trusted-types default";
const isPdfAsset = (path) => path.startsWith('/pdfjs/') && ASSET_DIGESTS !== null && typeof ASSET_DIGESTS[path] === 'string';
// Must equal `CSP` in crates/mw-server/src/lib.rs (sw.test.ts checks it).
const OFFLINE_SHELL_CSP = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' blob: data:; font-src 'self'; manifest-src 'self'; connect-src 'self' blob:; frame-src 'self'; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; require-trusted-types-for 'script'";

/**
 * The bytes the build wrote for `path`, from a response the server adapted to
 * the deploy prefix (lib.rs `adapt_asset_to_base`): stylesheets have
 * `url(/fonts/…)` prefixed, and index.html gains the base-shim script tag.
 */
async function canonicalBytes(path, res) {
  const bytes = await res.clone().arrayBuffer();
  if (BASE === '' || !(path.endsWith('.css') || path === '/index.html')) return bytes;
  let text = new self.TextDecoder().decode(bytes);
  if (path === '/index.html') {
    text = text.replace(`<script src="${BASE}/__mw_base.js"></script>`, '');
  } else {
    for (const quote of ['', "'", '"']) text = text.split(`url(${quote}${BASE}/fonts/`).join(`url(${quote}/fonts/`);
  }
  return new self.TextEncoder().encode(text);
}

/** Does `res` hold exactly the bytes the build recorded for `path` (prefix-free)? */
async function matchesManifest(path, res) {
  if (ASSET_DIGESTS === null) return false;
  const want = ASSET_DIGESTS[path];
  if (typeof want !== 'string') return false;
  try {
    const digest = await self.crypto.subtle.digest('SHA-256', await canonicalBytes(path, res));
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('') === want;
  } catch { return false; }
}

const CONTENT_TYPES = {
  js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8',
  wasm: 'application/wasm', json: 'application/json', ftl: 'text/plain; charset=utf-8', html: 'text/html; charset=utf-8',
  woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf',
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', ico: 'image/x-icon',
};

/** A stored body under headers this worker decides: a type from the path's
 *  extension and `nosniff`, never the stored copy's own headers. */
function fromStore(path, res, extra = {}) {
  const ext = (/\.([a-z0-9]+)$/i.exec(path)?.[1] ?? '').toLowerCase();
  return new Response(res.body, {
    status: 200,
    headers: { 'content-type': CONTENT_TYPES[ext] ?? 'application/octet-stream', 'x-content-type-options': 'nosniff',
      // Cached worker scripts need an embedder policy in an isolated shell.
      ...(ext === 'js' || ext === 'mjs' ? { 'cross-origin-embedder-policy': 'require-corp' } : {}),
      ...(path===PDF_DOCUMENT?{'content-security-policy':OFFLINE_PDF_CSP}:{}), ...extra },
  });
}

/** May this request be answered from the cache? Only for the mail shell's own
 *  window: a navigation to it, or a subresource of a window showing it. */
async function fromShellClient(event) {
  if (event.request.mode === 'navigate') return true;
  const id = event.clientId;
  if (!id || !self.clients || typeof self.clients.get !== 'function') return false;
  try {
    const client = await self.clients.get(id);
    if (!client) return false;
    const url = new URL(client.url);
    if (url.origin !== self.location.origin) return false;
    const path = stripBase(url.pathname);
    // The app's own workers (crypto, zero-access, sanitizer) load their wasm
    // through the cache offline. Only a worker running a manifest-listed
    // script of this build qualifies; a blob: worker never does.
    if (client.type === 'worker' || client.type === 'sharedworker') {
      return ASSET_DIGESTS !== null && (/^\/assets\/[^/]+\.m?js$/.test(path)||/^\/pdfjs\/[^?]*\.m?js$/.test(path)) && typeof ASSET_DIGESTS[path] === 'string';
    }
    if (client.type !== undefined && client.type !== 'window') return false;
    return isShellNavigation(path)||path===PDF_DOCUMENT;
  } catch {
    return false;
  }
}

// ── Sub-path hosting (t20 B4) ──────────────────────────────────────────────
// The deploy prefix is DERIVED, not templated. This file ships copied verbatim
// into dist/ and is served from wherever the app's base is — `/sw.js` at the
// origin root, `/mail/sw.js` under `MW_BASE_PATH=/mail` — so its own location IS
// the prefix. `new URL('./', self.location).pathname` is `/` or `/mail/` exactly.
//
// Deriving beats server-side templating here: the SW cannot read the
// `__MW_BASE__` injected into index.html (different global scope), and a derived
// value can never disagree with the scope the worker was actually registered
// under. It also means the server serves this file byte-for-byte.
const SHELL_URL = new URL('./', self.location).pathname;
const SHELL_URLS = [SHELL_URL];
// `SHELL_URL` always ends in '/', so BASE is '' at the root and '/mail' under a
// prefix — matching stripBase() in src/api/basePath.ts.
const BASE = SHELL_URL.slice(0, -1);

/** Drop the deploy prefix so the matchers below stay prefix-blind. */
function stripBase(pathname) {
  if (BASE === '' || !pathname.startsWith(BASE)) return pathname;
  const rest = pathname.slice(BASE.length);
  if (rest === '') return '/';
  return rest.startsWith('/') ? rest : pathname;
}

function isApiPath(pathname) {
  return pathname.startsWith('/jmap/') || pathname.startsWith('/api/') || pathname === '/.well-known/jmap' || pathname === '/.well-known/mailwoman';
}

// The navigations this worker owns: the mail app's shell, and nothing else. The
// mail app routes in the URL fragment (`/#/calendar`), so its shell is only ever
// requested at the prefix itself or as `index.html`. Every other navigation is
// left to the browser (t32-h8, t32-h15):
//   - The admin console lives wherever the operator configured it (`MW_ADMIN_PATH`,
//     default `/admin`) and that path is never sent to this worker, so it cannot be
//     listed here; an allowlist of what this worker owns needs no list of what it
//     does not.
//   - A navigation this worker re-fetches goes out with `Sec-Fetch-Dest: empty`
//     rather than `document`, and mw-server's SPA fallback (`wants_spa_shell`)
//     answers that with its JSON 404. The browser's own navigation is recognised
//     and gets the page — or, for an unknown path, the designed 404 page (t32-h10).
//   - Offline, the mail shell is the wrong page for anything else.
const SHELL_DOCUMENTS = ['/', '/index.html'];

function isShellNavigation(pathname) {
  return SHELL_DOCUMENTS.includes(pathname);
}

// Only a controlled top-level mail shell may request foreground queue replay.
// Identity and mutations are always read from the encrypted queue and verified
// afresh; message payload fields never select an account or destination.
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'mw-outbox-replay' || !event.source?.id) return;
  event.waitUntil((async () => {
    const client = await self.clients.get(event.source.id);
    if (!client || client.type !== 'window' || client.frameType === 'nested') return;
    let url;
    try { url = new URL(client.url); } catch { return; }
    if (url.origin !== self.location.origin || (BASE && url.pathname !== BASE && !url.pathname.startsWith(BASE + '/')) || !isShellNavigation(stripBase(url.pathname))) return;
    const controlled = await self.clients.matchAll({type:'window'});
    if (!controlled.some((entry) => entry.id === event.source.id)) return;
    if (typeof self.mwReplayOutbox === 'function') await self.mwReplayOutbox();
  })());
});

// The ONLY API responses that may be stored. Both are served before login and
// are the same for every visitor: the IdP buttons the login screen shows
// (id, kind, display name) and the VAPID public key. Anything that needs a
// session stays off this list.
const CACHEABLE_API = ['/api/sso/providers', '/api/push/vapid'];

// A query string disqualifies the request: `/api/sso/providers?domain=…` would
// record the domain the user typed as part of the cache key.
function isCacheableApi(pathname, search) {
  return search === '' && CACHEABLE_API.includes(pathname);
}

// Requests that end the mailbox session (`client.logout()` in src/api/client.ts
// → POST /api/logout; the SSO variant is POST /api/sso/logout in mw-server's
// sso.rs). Seeing one deletes every `mw-*` cache.
const LOGOUT_PATHS = ['/api/logout', '/api/sso/logout'];

function isLogout(request) {
  if (request.method !== 'POST') return false;
  const url = new URL(request.url);
  return url.origin === self.location.origin && LOGOUT_PATHS.includes(stripBase(url.pathname));
}

function isFont(pathname) {
  return /\.(?:woff2?|ttf|otf)$/i.test(pathname);
}

// Cache-first is decided by WHERE a file is, not by what its name looks like: the
// build's hashed files are all under `/assets/`, and the fonts `mailwoman fonts
// pull` installs are under `/fonts/`. A name-shaped rule would also match an admin
// response such as `<console>/audit/export-a1b2c3d4e5.csv`, and the admin console
// may be at any path. mw-server refuses an admin path under `/assets`, `/fonts`,
// `/api` or `/jmap` (`MW_ADMIN_PATH` validation), so nothing the admin session
// fetches can ever be stored by the rules below.
// t63: a browser analytics tag is per user and per consent. The shell the server
// serves with one carries `X-Mw-Analytics-Tag: 1` and is never stored (offline, a
// stored copy would keep loading a tag after consent was withdrawn), and the
// loader under /assets/analytics/ always goes to the network, which serves it
// only to a consenting session.
function isAnalyticsTagged(res) {
  return res.headers.get('x-mw-analytics-tag') !== null;
}

function isAnalyticsAsset(pathname) {
  return pathname.startsWith('/assets/analytics/');
}

function isStaticAsset(pathname) {
  return pathname.startsWith('/assets/') || (pathname.startsWith('/fonts/') && isFont(pathname));
}

// `index.html` returned for a SUBRESOURCE request must never be cached (t24-e13).
// mw-server answers any unmatched path with the SPA shell under a 200, so a miss on
// /fonts/*.woff2 comes back 200 text/html; the status cannot tell that from a real
// hit, and cache-first never revalidates — so the HTML would be served as the font
// until the entry aged out, outliving the operator running `mailwoman fonts pull`.
function isSpaFallbackForSubresource(request, res) {
  if (request.mode === 'navigate') return false;
  return (res.headers.get('content-type') || '').toLowerCase().includes('text/html');
}

// Reads only `method`, `url` and `mode`, so it classifies a stored cache key as
// well as a live request (sweep() relies on that).
function chooseStrategy(request) {
  if (request.method !== 'GET') return 'passthrough';
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return 'passthrough';
  const pathname = stripBase(url.pathname);
  // Checked BEFORE the navigation and asset rules: an attachment opened in a new
  // tab is a navigation, and `/jmap/download/a/b/report-2026final.pdf` has the
  // shape of a hashed asset. Neither may fall through to a caching strategy.
  if (isApiPath(pathname)) {
    return isCacheableApi(pathname, url.search) ? 'network-first' : 'passthrough';
  }
  if(isPdfAsset(pathname)&&(request.mode!=='navigate'||pathname===PDF_DOCUMENT))return 'cache-first';
  if (request.mode === 'navigate') return isShellNavigation(pathname) ? 'shell-fallback' : 'passthrough';
  // The admin manual's public, versioned data uses the HTTP cache. Keep its
  // articles and screenshots outside the offline mailbox's service worker.
  if (isAnalyticsAsset(pathname) || pathname.startsWith('/assets/admin-manual/')) return 'passthrough';
  if (isStaticAsset(pathname)) return 'cache-first';
  return 'passthrough';
}

// ── Bounds (t28-e3) ────────────────────────────────────────────────────────
// Each stored response carries the time it was stored in this header; an entry
// without it (anything a pre-t28 worker wrote) counts as infinitely old.
const STAMP_HEADER = 'x-mw-cached-at';
const DAY_MS = 24 * 60 * 60 * 1000;
// Per strategy: how many entries may stay and for how long. A full build emits
// ~250 hashed assets, so 512 holds the current build plus the previous one.
// The asset cap follows the build (t63 F6): twice the manifest (this build
// plus the previous one), and never below 512.
const LIMITS = {
  'network-first': { maxEntries: 8, maxAgeMs: DAY_MS },
  'cache-first': { maxEntries: Math.max(512, ASSET_DIGESTS === null ? 0 : Object.keys(ASSET_DIGESTS).length * 2), maxAgeMs: 30 * DAY_MS },
};
// sweep() reads every entry, so it runs at most this often after a store.
const SWEEP_INTERVAL_MS = 60 * 1000;
let lastSweep = 0;

function isShellKey(request) {
  const url = new URL(request.url);
  return url.origin === self.location.origin && url.pathname === SHELL_URL && url.search === '';
}

function storedAt(res) {
  const at = Number(res.headers.get(STAMP_HEADER)) || 0;
  // A stamp from the future was not written by store(): treat it as absent.
  return at > Date.now() ? 0 : at;
}

function isFresh(res, strategy) {
  return Date.now() - storedAt(res) <= LIMITS[strategy].maxAgeMs;
}

// Only a complete 200 is stored. `res.ok` would also admit a 206 partial, which
// `cache.put` rejects with a TypeError.
function isStorable(request, res) {
  return res.status === 200 && (!isSpaFallbackForSubresource(request, res)||stripBase(new URL(request.url).pathname)===PDF_DOCUMENT);
}

/**
 * Store a copy of `res` under `key`, stamped with the current time. Best-effort:
 * a failed write (quota, `Vary: *`) must not fail the request being answered.
 */
async function store(cache, key, res) {
  try {
    const copy = res.clone();
    const stamped = new Response(copy.body, {
      status: copy.status,
      statusText: copy.statusText,
      headers: copy.headers,
    });
    stamped.headers.set(STAMP_HEADER, String(Date.now()));
    await cache.put(key, stamped);
    if (Date.now() - lastSweep >= SWEEP_INTERVAL_MS) await sweep(cache);
  } catch {
    // Not stored; the caller still returns the network response.
  }
}

/**
 * Enforce what may stay in the cache: delete every entry that chooseStrategy()
 * would not store today (this is what removes the attachment and .eml responses
 * a pre-t28 worker wrote into the same cache), every entry past its age limit,
 * and the oldest entries beyond the per-strategy cap. The app shell entry is
 * exempt — it is replaced on every online navigation to the shell URL.
 */
async function sweep(cache) {
  lastSweep = Date.now();
  const kept = { 'network-first': [], 'cache-first': [] };
  for (const request of await cache.keys()) {
    if (isShellKey(request)) continue;
    const strategy = chooseStrategy({ method: 'GET', url: request.url, mode: '' });
    const res = strategy in LIMITS ? await cache.match(request) : undefined;
    if (res === undefined || !isFresh(res, strategy)) {
      await cache.delete(request);
      continue;
    }
    kept[strategy].push({ request, at: storedAt(res) });
  }
  for (const strategy of Object.keys(kept)) {
    const entries = kept[strategy].sort((a, b) => a.at - b.at);
    const excess = entries.length - LIMITS[strategy].maxEntries;
    for (const entry of entries.slice(0, Math.max(0, excess))) {
      await cache.delete(entry.request);
    }
  }
}

/** Delete every Mailwoman cache, shell and assets included. */
async function purgeCaches() {
  const names = await caches.keys();
  await Promise.all(
    names.filter((name) => name.startsWith('mw-')).map((name) => caches.delete(name)),
  );
}

/**
 * The two cached public answers, reduced to the server's own shape (sso.rs
 * `providers`, push_relay.rs `push_vapid`), or `null`. Any page of this origin
 * can write the cache, so a stored answer is not served as stored.
 */
function publicApiShape(path, body) {
  const text = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max;
  if (path === '/api/push/vapid') {
    return body && /^[A-Za-z0-9_-]{40,200}$/.test(body.publicKey ?? '') ? { publicKey: body.publicKey } : null;
  }
  if (path === '/api/sso/providers') {
    if (!body || !Array.isArray(body.providers) || body.providers.length > 64) return null;
    const providers = [];
    for (const p of body.providers) {
      if (!p || !/^[A-Za-z0-9_.:-]{1,128}$/.test(p.id ?? '') || !/^[a-z0-9_-]{1,32}$/.test(p.kind ?? '') || !text(p.displayName, 128)) return null;
      providers.push({ id: p.id, kind: p.kind, displayName: p.displayName });
    }
    return { providers };
  }
  return null;
}

async function networkFirst(request) {
  const cache = await openCache();
  try {
    const res = await fetch(request);
    if (cache && isStorable(request, res)) await store(cache, request, res);
    return res;
  } catch (err) {
    const cached = await matchCache(cache, request);
    if (cached && isFresh(cached, 'network-first')) {
      // Rebuilt from the fields the app reads, if the stored answer has the
      // server's shape; never with the stored headers (t63 F5).
      try {
        const body = publicApiShape(stripBase(new URL(request.url).pathname), JSON.parse(await cached.clone().text()));
        if (body !== null) {
          return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json', 'x-content-type-options': 'nosniff' } });
        }
      } catch { /* not JSON: not served */ }
    }
    throw err;
  }
}

// Cache Storage can be unavailable or damaged independently of the network
// (private browsing, storage permissions, disk failures). It is an optional
// acceleration layer and must never prevent an online module from loading.
async function openCache() {
  try { return await caches.open(CACHE_NAME); } catch { return undefined; }
}
async function matchCache(cache, request) {
  try { return await cache?.match(request); } catch { return undefined; }
}

// A hit is served without an age check: these URLs are content-hashed, and the
// age limit is applied by sweep(), which only runs after a successful store —
// that is, while online, when a deleted asset can be fetched again.
async function cacheFirst(request, event) {
  const cache = await openCache();
  const path = stripBase(new URL(request.url).pathname);
  // Everything the build emitted (/assets/) must match the manifest. Fonts
  // that `mailwoman fonts pull` installs under /fonts/ are not in it; they are
  // served only as fonts (type from the extension, nosniff), which cannot run.
  const hashed = path.startsWith('/assets/')||isPdfAsset(path);
  const cached = await matchCache(cache, request);
  if (cached && isStorable(request, cached)) {
    if (!hashed || await matchesManifest(path, cached)) return fromStore(path, cached);
    try { await cache.delete(request); } catch { /* best effort */ }
  }
  const res = await fetch(request);
  // The network response is always returned on a miss. Stream it immediately
  // while a separate copy is verified for offline use. Cache hits above must
  // still pass the integrity check before the browser sees their bytes.
  if (cache && isStorable(request, res)) {
    const copy = res.clone();
    event.waitUntil((async () => {
      if (!hashed || await matchesManifest(path, copy)) await store(cache, request, copy);
    })());
  }
  return res;
}

// A configured client-entry gate requires online admission. Do not retain a
// verified old shell after observing the policy, or cache the unlocked shell.
async function discardGatedShell(res) {
  if (res.headers.get('x-mailwoman-client-gate') !== 'enabled') return false;
  const cache = await openCache();
  try { await cache?.delete(SHELL_URL); } catch { /* optional cache unavailable */ }
  return true;
}

function isShellDocument(request, res) {
  return (
    res.status === 200 &&
    !isAnalyticsTagged(res) &&
    isShellKey(request) &&
    (res.headers.get('content-type') || '').toLowerCase().includes('text/html')
  );
}

async function shellFallback(request) {
  try {
    const res = await fetch(request);
    // Keep the stored shell current, and put it back after a logout purge.
    if (!await discardGatedShell(res) && isShellDocument(request, res) && await matchesManifest('/index.html', res)) {
      const cache = await openCache();
      if (cache) await store(cache, SHELL_URL, res);
    }
    return res;
  } catch (err) {
    const cache = await openCache();
    const shell = await matchCache(cache, SHELL_URL);
    // Any page of this origin can write the cache: the stored shell is served
    // only if it is the build's own index.html, and only under the fixed shell
    // policy, never with its stored headers.
    if (shell && await matchesManifest('/index.html', shell)) {
      return fromStore('/index.html', shell, { 'content-security-policy': OFFLINE_SHELL_CSP });
    }
    throw err;
  }
}

function respond(request, strategy, event) {
  switch (strategy) {
    case 'network-first':
      return networkFirst(request);
    case 'cache-first':
      return cacheFirst(request, event);
    default:
      return shellFallback(request);
  }
}

// Fresh public delivery hints are NOT security authority and are never cached.
// Failure means the default, the "app" set. The old value "core" reads as "app".
async function installPerformancePolicy() {
  const defaults={precacheMode:'app',precacheConcurrency:4,respectSaveData:true};
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
  try{
    const response=await fetch(BASE+'/api/public-config',{cache:'no-store',credentials:'same-origin',signal:controller.signal});
    if(!response.ok)return defaults;
    const body=await response.json(),value=body&&body.webPerformance;
    if(!value||typeof value!=='object')return defaults;
    return {precacheMode:value.precacheMode==='all'?'all':'app',precacheConcurrency:Number.isInteger(value.precacheConcurrency)&&value.precacheConcurrency>=1&&value.precacheConcurrency<=4?value.precacheConcurrency:4,respectSaveData:typeof value.respectSaveData==='boolean'?value.respectSaveData:true};
  }catch{return defaults;}finally{clearTimeout(timer);}
}
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await openCache();
      // Precache the app shell entries individually so one 404 can't fail install.
      await Promise.all(
        SHELL_URLS.map(async (url) => {
          try {
            const res = await fetch(url);
            if (!await discardGatedShell(res) && cache && res.status === 200 && !isAnalyticsTagged(res) && await matchesManifest('/index.html', res)) await store(cache, url, res);
          } catch {
            // Offline at install: the shell is stored on the next navigation.
          }
        }),
      );
      // Cache the application modules before reporting the shell ready. This
      // includes workers and PIM views that the first window has not opened yet.
      // A bounded pool avoids flooding the server with parallel asset requests.
      if(cache){
        const policy=await installPerformancePolicy();
        const all=policy.precacheMode==='all'&&!(policy.respectSaveData&&self.navigator?.connection?.saveData===true);
        // One of the BUILD'S fixed lists; policy never supplies asset URLs.
        const assets=all?OFFLINE_ASSETS:OFFLINE_APP_ASSETS;
        let next=0;
        await Promise.all(Array.from({length:policy.precacheConcurrency},async()=>{
          while(next<assets.length){
            const path=assets[next++],url=BASE+path;
            try{const response=await fetch(url);if(response.status===200&&!isAnalyticsTagged(response)&&await matchesManifest(path,response))await store(cache,url,response);}catch{/* Installation can finish with a partial shell when the connection drops. */}
          }
        }));
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Drop superseded shell caches (mw-shell-v{older}).
      try {
        const names = await caches.keys();
        await Promise.all(
          names
            .filter((name) => name.startsWith('mw-shell-v') && name !== CACHE_NAME)
            .map((name) => caches.delete(name)),
        );
      } catch { /* Storage is optional; network operation must remain available. */ }
      // The current cache keeps its name across worker versions, so an upgrade
      // must also drop whatever the previous worker stored that this one would
      // not (see sweep()).
      const cache = await openCache();
      if (cache) { try { await sweep(cache); } catch { /* Retry on a later store. */ } }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  // Purge on the logout REQUEST, not on its response: the client drops its
  // session state whether or not the call succeeds (logout() in
  // src/state/slices/mail.ts clears in a `finally`).
  if (isLogout(request)) event.waitUntil(purgeCaches());
  // Not calling respondWith() leaves the request to the browser: writes
  // (POST /jmap/api etc.), downloads, the event stream and everything else
  // chooseStrategy() does not store never pass through this worker's fetch().
  const strategy = chooseStrategy(request);
  if (strategy === 'passthrough') return;
  // Any other page of this origin (the admin console above all) gets the
  // network, never the cache (t63 R1).
  event.respondWith((async () => (await fromShellClient(event)) ? respond(request, strategy, event) : fetch(request))());
});

// ── Web Push wake (V5, plan §2.3) ──────────────────────────────────────────
// The server sends an OPAQUE wake — it carries NO message content (§2.3). Its only
// job is to nudge the client to foreground-fetch `/changes` (the same refetch the
// WS/SSE realtime path does). So on `push` we: (1) message any open clients so the
// SPA refetches + renders its own native notification via the capability layer, and
// (2) if no client is visible, show a generic, content-free notification so the wake
// is not silently dropped. The wake is never parsed as mail.
self.addEventListener('push', (event) => {
  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      const anyVisible = clientList.some((c) => c.visibilityState === 'visible');
      const maybeNotify=async()=>{
        if(anyVisible||!self.registration.showNotification)return false;
        try{
          const subscription=await self.registration.pushManager?.getSubscription();if(!subscription)return false;
          const digest=await self.crypto.subtle.digest('SHA-256',new self.TextEncoder().encode(subscription.endpoint));
          const hash=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
          const permission=await fetch(`${BASE}/api/push/permission?endpointHash=${hash}`,{credentials:'same-origin',cache:'no-store'});
          if(!permission.ok||(await permission.json()).allowed!==true)return false;
          await self.registration.showNotification('Mailwoman',{body:'You have new activity.',tag:'mw-wake',renotify:false});return true;
        }catch{return false;}
      };
      const notificationShown=await maybeNotify();
      // Tell the app when a generic OS alert already covered this wake, before
      // refetch begins, so it does not show a second rich OS alert for it.
      for(const client of clientList)client.postMessage({type:'mw-push-wake',...(notificationShown?{notificationShown:true}:{})});
    })(),
  );
});

// Focus (or open) the app when the generic wake notification is clicked.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      const existing = clientList.find((c) => {try{return 'focus' in c&&new URL(c.url).origin===self.location.origin&&isShellNavigation(stripBase(new URL(c.url).pathname));}catch{return false;}});
      if (existing) {
        await existing.focus();
        const id=event.notification.data?.mwNotificationId;
        if(typeof id==='string'&&id.length<=4096)existing.postMessage({type:'mw-notification-action',notificationId:id});
      } else if (self.clients.openWindow) {
        await self.clients.openWindow(SHELL_URL);
      }
    })(),
  );
});
