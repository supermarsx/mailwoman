import {inertEmailDocument,setInertAttribute,type InertEmailDocument} from '../viewers/inertEmailDocument.ts';
import { basePath, withBase } from './basePath.ts';
import { apiFetch } from './http.ts';
import { isNativeAuth, nativeServerBase } from './serverAddress.ts';
import {tokenize,TokenType as CssToken} from '@csstools/css-tokenizer';
export function remoteServerBase(): string { return isNativeAuth() ? nativeServerBase() ?? location.origin : location.origin + basePath(); }

export type RemoteMode = 'block' | 'ask' | 'proxy' | 'direct';
export interface RemotePolicy { mode: RemoteMode; trackers: boolean; trackerOverrideAllowed?:boolean; bodyImageCacheEnabled?:boolean; bodyImageCacheTtlSecs?:number; imageLoadBudgetMs?:number; imageRetryAttempts?:number; imageRetryDelayMs?:number; imageResizeMaxWidth?: number | null; cleanLinks: boolean; allowDirect: boolean; inlineParts?: boolean; remoteImageDownloads?: boolean; locked: { mode: boolean; trackers: boolean; cleanLinks: boolean } }
export interface SignedContent { images: { url: string; src: string; ref?: string }[]; parts: { blobId: string; src: string }[]; files: { url: string; src: string }[]; imageDownloads?:{url:string;src:string}[]; refused: { url?: string; blobId?: string; reason: string }[] }
export interface ReaderReferences { urls: string[]; cids: string[]; trackers: number; files: string[]; links: string[] }
export const BLOCKED_POLICY: RemotePolicy = { mode: 'block', trackers: true, cleanLinks: true, allowDirect: false, locked: { mode: true, trackers: true, cleanLinks: true } };
export const EMPTY_SIGNED: SignedContent = { images: [], parts: [], files: [], refused: [] };
const EMPTY_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const modes: readonly string[] = ['block', 'ask', 'proxy', 'direct'];
export async function remotePolicy(): Promise<RemotePolicy> {
  const r = await apiFetch(withBase('/api/rc/policy'));
  if (!r.ok) throw new Error('Unable to load remote-content policy');
  const value = await r.json() as Partial<RemotePolicy>;
  if (!modes.includes(value.mode ?? '') || typeof value.trackers !== 'boolean' || typeof value.cleanLinks !== 'boolean' || typeof value.allowDirect !== 'boolean' || !value.locked || ['mode', 'trackers', 'cleanLinks'].some(k => typeof (value.locked as unknown as Record<string, unknown>)[k] !== 'boolean')) throw new Error('Invalid remote-content policy');
  return { ...value, mode: value.mode === 'direct' && !value.allowDirect ? 'ask' : value.mode } as RemotePolicy;
}
/** `retry: true` ("Retry images", t56) makes the server forget this account's
 *  remembered failures (timeouts etc., kept 60 s) for the `urls` signed, so the
 *  fresh links fetch again instead of answering the cached failure. */
const retryNext = new Set<string>();
/** The loading toast's Retry (t67): the next image signing for `emailId`, the
 *  one the reader makes when it reloads the body, is sent with `retry: true`. */
export function requestImageRetry(emailId: string): void { retryNext.add(emailId); }
export async function signContent(emailId: string, refs: { urls?: string[]; parts?: string[]; files?: string[];imageDownloads?:string[] }, expectedAccount?:string, opts: { retry?: boolean; signal?: AbortSignal } = {}): Promise<SignedContent> {
  const retry = opts.retry ?? ((refs.urls?.length ?? 0) > 0 && retryNext.delete(emailId));
  const r = await apiFetch(withBase('/api/rc/sign'), { method: 'POST', headers: { 'Content-Type': 'application/json',...(expectedAccount?{'X-Mailwoman-Account':expectedAccount}:{}) }, body: JSON.stringify({ emailId, ...refs, ...(retry ? { retry: true } : {}) }), ...(opts.signal ? { signal: opts.signal } : {}) });
  if (!r.ok) throw new Error('Unable to authorize remote content');
  return await r.json() as SignedContent;
}
/** One sanitized body render. Reference discovery only reads the inert tree.
 * Consume it on the first rewrite. Subsequent rewrites (signed images after
 * an inert preview) must start from untouched sanitizer output. */
export function prepareReaderContent(html:string){
  let pending:InertEmailDocument|undefined;
  return {
    references:()=>referencesIn(pending??=inertEmailDocument(html)),
    rewrite(signed:SignedContent,policy:RemotePolicy,cidParts:Readonly<Record<string,string>>,origin=remoteServerBase(),frameWidth?:number,pixelRatio?:number){
      const doc=pending??inertEmailDocument(html);
      pending=undefined;
      return rewriteDocument(doc,signed,policy,cidParts,origin,frameWidth,pixelRatio);
    },
  };
}
function httpUrl(raw: string, httpsOnly = false): string | null {
  try { const u = new URL(raw); return (u.protocol === 'https:' || (!httpsOnly && u.protocol === 'http:')) && !u.username && !u.password ? u.href : null; } catch { return null; }
}
function cid(raw: string): string { try { return decodeURIComponent(raw.replace(/^cid:/i, '')).replace(/^<|>$/g, ''); } catch { return ''; } }
const CID_TOKEN = /cid:[^"'()\s,<>\\]+/gi;
/** Transform actual CSS URL tokens, leaving comments and ordinary strings
 * untouched. Input remains the Rust sanitizer's allowlisted stylesheet. */
function mapStyleUrls(source:string,map:(url:string)=>string|null):string {
  const tokens=tokenize({css:source});let result='';
  const replacement=(url:string):string=>{const target=map(url.trim());return target===null?'none':`url(${JSON.stringify(target)})`;};
  for(let index=0;index<tokens.length;index++){
    const token=tokens[index]!;
    if(token[0]===CssToken.URL){result+=replacement(token[4].value);continue;}
    if(token[0]===CssToken.Function&&token[4].value.toLowerCase()==='url'){
      index++;
      while(index<tokens.length&&(tokens[index]![0]===CssToken.Whitespace||tokens[index]![0]===CssToken.Comment))index++;
      const value=tokens[index];
      while(index<tokens.length&&tokens[index]![0]!==CssToken.CloseParen)index++;
      result+=value?.[0]===CssToken.String?replacement(value[4].value):'none';
      continue;
    }
    result+=token[1];
  }
  return result;
}
/** Only call on output of the Rust reader sanitizer, never a sender's raw HTML. */
export function readerReferences(html: string): ReaderReferences {
  return referencesIn(inertEmailDocument(html));
}
function referencesIn(doc:InertEmailDocument):ReaderReferences {
  const urls = [...new Set([...doc.querySelectorAll('[data-mw-rc-url]')].map(e => e.getAttribute('data-mw-rc-url') ?? '').filter(v => httpUrl(v) !== null))].slice(0, 256);
  const styleCids=new Set<string>();
  for(const style of doc.querySelectorAll('style'))mapStyleUrls(style.textContent??'',url=>{if(styleCids.size<256&&/^cid:/i.test(url)){const value=cid(url);if(value)styleCids.add(value);}return url;});
  const cids = [...new Set([...doc.querySelectorAll('[src],[srcset],[style],[background]')].flatMap(e => ['src','srcset','style','background'].flatMap(attr => (e.getAttribute(attr) ?? '').match(CID_TOKEN) ?? [])).map(cid).concat([...styleCids]))].filter(Boolean).slice(0, 256);
  const links = [...new Set([...doc.querySelectorAll('a[href]')].map(e => httpUrl(e.getAttribute('href') ?? '')).filter((url): url is string => url !== null))].slice(0, 256);
  const files = links.filter(url => /\.(?:pdf|zip|gz|tar|7z|docx?|xlsx?|pptx?|txt|csv|rtf|odt|ods|epub|ics)$/i.test(new URL(url).pathname)).slice(0, 32);
  return { urls, cids, files, links, trackers: doc.querySelectorAll('[data-mw-tracker]').length };
}
/** Signed URLs must remain in this server's narrow token endpoints. */
export function signedSource(src: string, kind: 'i' | 'p' | 'f' | 'd', base = remoteServerBase()): string | null {
  try { const server = new URL(base); const prefix = server.pathname.replace(/\/$/, '') + `/api/rc/${kind}/`; const url = new URL(src, server); return !url.username && !url.password && url.origin === server.origin && url.pathname.startsWith(prefix) && /^[A-Za-z0-9_.-]+$/.test(url.pathname.slice(prefix.length)) && !url.search && !url.hash ? url.href : null; } catch { return null; }
}
/** Refresh only failed signed sources, retaining successful URLs and their cache entries. */
export function replaceFailedImages(html: string, images: SignedContent['images'], failedRefs: readonly string[], replacements: SignedContent['images'], base = remoteServerBase()): { html: string; imageSources: SignedContent['images'] } {
  const refs = new Set(failedRefs);
  const byUrl = new Map(replacements.map(image => [image.url, image]));
  const imageSources = images.map(image => {
    if (!image.ref || !refs.has(image.ref)) return image;
    const replacement = byUrl.get(image.url);
    if (!replacement) return image;
    const oldSrc = signedSource(image.src, 'i', base), newSrc = signedSource(replacement.src, 'i', base);
    if (!oldSrc || !newSrc) return image;
    html = html.split(oldSrc).join(newSrc);
    return replacement;
  });
  return { html, imageSources };
}
/** How many images, in document order, are treated as the first viewport. */
export const FIRST_VIEWPORT_IMAGES = 6;
/**
 * A reader frame cannot know its fold before layout, so the first few proxied
 * images get `fetchpriority="high"` and the rest `low`. A browser turns that into
 * a `Priority` request field, which the image proxy schedules ahead of the
 * background queue (RFC 9218; the server also honours `x-mw-priority: high`).
 */
function markFirstViewportImages(doc: InertEmailDocument): void {
  let n = 0;
  for (const image of doc.querySelectorAll('img[src]')) {
    if (!/\/api\/rc\/i\//.test(image.getAttribute('src') ?? '')) continue;
    image.setAttribute('fetchpriority', n++ < FIRST_VIEWPORT_IMAGES ? 'high' : 'low');
  }
}
/** The widths the server accepts for a resized image (`w=`), ascending. */
export const IMAGE_WIDTH_STEPS = [320, 640, 960, 1280, 1600] as const;
/**
 * The `w=` hint for the reader's frame: the smallest accepted step that covers the
 * frame at its pixel density, never above the server's configured maximum. `null`
 * when the server has not turned resizing on, so nothing is sent unless it is wanted.
 */
export function imageWidthHint(policy: Pick<RemotePolicy, 'imageResizeMaxWidth'>, cssWidth: number, pixelRatio = 1): number | null {
  const max = policy.imageResizeMaxWidth;
  if (typeof max !== 'number' || !Number.isFinite(max) || !Number.isFinite(cssWidth) || cssWidth <= 0) return null;
  const needed = cssWidth * Math.min(Math.max(pixelRatio, 1), 2);
  const allowed = IMAGE_WIDTH_STEPS.filter(step => step <= max);
  if (allowed.length === 0) return null;
  return allowed.find(step => step >= needed) ?? allowed[allowed.length - 1]!;
}
const withWidth = (src: string, width: number | null): string => (width === null ? src : `${src}${src.includes('?') ? '&' : '?'}w=${width}`);
/** Replaces sanitizer placeholders only. Unapproved references remain inert. */
export function rewriteReaderContent(html: string, signed: SignedContent, policy: RemotePolicy, cidParts: Readonly<Record<string, string>>, origin = remoteServerBase(), frameWidth?: number, pixelRatio?: number): string {
  return rewriteDocument(inertEmailDocument(html),signed,policy,cidParts,origin,frameWidth,pixelRatio);
}
function rewriteDocument(doc:InertEmailDocument,signed:SignedContent,policy:RemotePolicy,cidParts:Readonly<Record<string,string>>,origin:string,frameWidth?:number,pixelRatio?:number):string{
  const hint = frameWidth === undefined ? null : imageWidthHint(policy, frameWidth, pixelRatio);
  const imageMap = new Map(signed.images.map(v => [v.url, signedSource(v.src, 'i', origin)]));
  const partMap = new Map(signed.parts.map(v => [v.blobId, signedSource(v.src, 'p', origin)]));
  const refs = new Map<string, string>();
  const blockedTrackers = new Set<string>();
  for (const marker of doc.querySelectorAll('[data-mw-rc][data-mw-rc-url]')) {
    const id = marker.getAttribute('data-mw-rc') ?? '';
    const url = marker.getAttribute('data-mw-rc-url') ?? '';
    if (!/^\d+$/.test(id)) continue;
    if (policy.trackers && marker.hasAttribute('data-mw-tracker')) { blockedTrackers.add(id); continue; }
    const src = policy.mode === 'direct' && policy.allowDirect ? httpUrl(url, true) : policy.mode === 'block' ? null : imageMap.get(url);
    if (src) refs.set(id, policy.mode === 'direct' && policy.allowDirect ? src : withWidth(src, hint));
  }
  for (const element of doc.querySelectorAll('[src],[srcset],[style],[background]')) {
    const originalSrc = /^mw-rc:(\d+)$/.exec(element.getAttribute('src') ?? '');
    let responsiveFallback: string | undefined;
    for (const attr of ['src', 'srcset', 'style', 'background']) {
      const raw = element.getAttribute(attr); if (raw === null) continue;
      if (attr === 'src' && /^cid:/i.test(raw)) { const blob = cidParts[cid(raw)]; const src = blob ? partMap.get(blob) : undefined; if (src) element.setAttribute(attr, src); else element.removeAttribute(attr); continue; }
      if (attr === 'srcset') {
        // The sanitizer admits only comma-free remote/CID URLs here. Omit
        // refused candidates instead of letting a transparent 1x placeholder
        // win over an authorized 2x candidate on a standard-density screen.
        const candidates = raw.split(',').flatMap(candidate => {
          const [url = '', ...descriptor] = candidate.trim().split(/\s+/);
          const reference = /^mw-rc:(\d+)$/.exec(url), blob = /^cid:/i.test(url) ? cidParts[cid(url)] : undefined;
          const source = reference ? refs.get(reference[1]!) : blob ? partMap.get(blob) : undefined;
          if (!source) return [];
          responsiveFallback ??= source;
          return [[source, ...descriptor].join(' ')];
        });
        if (candidates.length) element.setAttribute(attr, candidates.join(', '));
        else element.removeAttribute(attr);
        continue;
      }
      const withParts = raw.replace(CID_TOKEN, token => { const blob = cidParts[cid(token)]; return (blob ? partMap.get(blob) : null) ?? EMPTY_IMAGE; });
      const value = withParts.replace(/mw-rc:(\d+)/g, (_, id: string) => (refs.get(id) ?? EMPTY_IMAGE).replace(/["'()\\\s<>]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase()));
      setInertAttribute(element,attr,value);
    }
    // A refused fallback must not turn an otherwise authorized responsive image
    // into a source-less blocked placeholder. Reuse only this image's authorized
    // srcset candidate; an explicitly protected tracker remains blocked.
    if (element.tagName === 'IMG' && responsiveFallback && !(originalSrc && blockedTrackers.has(originalSrc[1]!)) && (!element.getAttribute('src') || element.getAttribute('src') === EMPTY_IMAGE)) element.setAttribute('src', responsiveFallback);
  }
  markFirstViewportImages(doc);
  for(const style of doc.querySelectorAll('style')){
    const source=style.textContent??'';
    const rewritten=mapStyleUrls(source,url=>{
      if(/^cid:/i.test(url)){const blob=cidParts[cid(url)];return blob?partMap.get(blob)??null:null;}
      const marker=/^mw-rc:(\d+)$/.exec(url);
      if(marker)return refs.get(marker[1]!)??null;
      // Fragment-only references cannot contact a host. An absent authorization
      // never falls back to the sender URL, including when signing is refused.
      return url.startsWith('#')?url:null;
    });
    if(rewritten!==source)style.textContent=rewritten;
  }
  // Resolve the effect of later markers first. A restored URL may itself
  // match a later marker; preserve that order without rescanning all links.
  const markers=doc.querySelectorAll('[data-mw-link-cleaned][data-mw-link-original]');
  if(markers.length){
    const changes=new Map<string,{href:string;title:string}>();
    for(let i=markers.length-1;i>=0;i--){
      const marker=markers[i]!,cleaned=marker.getAttribute('data-mw-link-cleaned')!,original=marker.getAttribute('data-mw-link-original');
      if(!original)continue;
      const href=!policy.cleanLinks&&httpUrl(original)?original:cleaned;
      changes.set(cleaned,changes.get(href)??{href,title:original});
    }
    for(const link of doc.querySelectorAll('a[href]')){
      const href=link.getAttribute('href')!,change=changes.get(href);
      if(!change)continue;
      link.setAttribute('title',change.title);
      if(change.href!==href)link.setAttribute('href',change.href);
    }
  }
  return doc.body.innerHTML;
}

/** Server-side counters for one open message. `imagesLoaded`/`imagesFailed` are
 *  optional (t56 adds them): absent means the server does not report per-image
 *  results, and callers must not invent a failure count. */
export interface RemoteContentStats { count: number; limited: boolean; windowSecs: number; imagesLoaded?: number; imagesFailed?: number; failedImageRefs?: string[]; retryableImageRefs?: string[] }
const counter = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
export async function decodedTrackerStats(emailId: string): Promise<RemoteContentStats> {
  const response = await apiFetch(withBase(`/api/rc/stats?emailId=${encodeURIComponent(emailId)}`));
  if (!response.ok) throw new Error('Unable to load image diagnostics');
  const value = await response.json() as { decodedTrackersReplaced?: unknown; limited?: unknown; windowSecs?: unknown; imagesLoaded?: unknown; imagesFailed?: unknown; failedImageRefs?: unknown; retryableImageRefs?: unknown };
  if (!counter(value.decodedTrackersReplaced)) throw new Error('Invalid image diagnostics');
  if (typeof value.limited !== 'boolean' || typeof value.windowSecs !== 'number' || !Number.isSafeInteger(value.windowSecs) || value.windowSecs <= 0) throw new Error('Invalid image diagnostic window');
  const references = (v: unknown): v is string[] => Array.isArray(v) && v.length <= 256 && v.every(x => typeof x === "string" && /^[a-f0-9]{64}$/.test(x)) && new Set(v).size === v.length;
  return { ...(references(value.failedImageRefs) ? {failedImageRefs:value.failedImageRefs} : {}), ...(references(value.retryableImageRefs) ? {retryableImageRefs:value.retryableImageRefs} : {}), count: value.decodedTrackersReplaced, limited: value.limited, windowSecs: value.windowSecs, ...(counter(value.imagesLoaded) ? { imagesLoaded: value.imagesLoaded } : {}), ...(counter(value.imagesFailed) ? { imagesFailed: value.imagesFailed } : {}) };
}

/** One URL's answer in a `POST /api/rc/batch` reply (same status the single-URL route gives). */
export interface ImageBatchResult { index: number; status: number; contentType?: string; etag?: string; retryAfter?: number; retryable?: boolean; tracker?: boolean; error?: string; body?: string; bodyOmitted?: boolean }
/** Most tokens the server accepts in one batch. */
export const IMAGE_BATCH_MAX = 100;
/** Quiet retries of transiently refused images (503 busy, 429 waited out) before giving up. */
export const IMAGE_BATCH_RETRIES = 4;
const BATCH_BASE_MS = 500;
const BATCH_CAP_MS = 8_000;
const BATCH_MAX_RETRY_AFTER_MS = 15_000;
const transient = (r: ImageBatchResult): boolean => r.status === 503 || r.status === 429 || (r.retryable === true && r.status >= 500);
/** The token of a signed image source (`…/api/rc/i/{token}`), or null. */
export function imageToken(src: string, base = remoteServerBase()): string | null {
  const signed = signedSource(src, 'i', base);
  return signed ? signed.slice(signed.lastIndexOf('/') + 1) : null;
}
/**
 * Fetch signed images through `POST /api/rc/batch`: one authenticated request per
 * 100 images. Transient refusals (503 busy, 429) are retried quietly, only for the
 * images concerned, with bounded exponential backoff that honours the server's
 * `retryAfter`; nothing is reported to the user for them. Results come back in
 * request order; a permanent refusal (403, 415, 502...) is returned as is, and
 * the last transient status is returned only after the retries ran out.
 * Rejects only when the batch route itself is unavailable (the caller falls
 * back to the single-URL route the browser uses anyway).
 */
export async function fetchImageBatch(tokens: readonly string[], opts: { bodies?: boolean; retries?: number; sleep?: (ms: number) => Promise<void>; signal?: AbortSignal } = {}): Promise<ImageBatchResult[]> {
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>(resolve => { const timer = setTimeout(resolve, ms); opts.signal?.addEventListener('abort', () => { clearTimeout(timer); resolve(); }, { once: true }); }));
  if (opts.signal?.aborted) throw new DOMException('Image loading cancelled', 'AbortError');
  const retries = opts.retries ?? IMAGE_BATCH_RETRIES;
  const out: ImageBatchResult[] = new Array<ImageBatchResult>(tokens.length);
  let pending = tokens.map((_, i) => i);
  for (let round = 0; pending.length > 0; round++) {
    const waits: number[] = [];
    const next: number[] = [];
    for (let at = 0; at < pending.length; at += IMAGE_BATCH_MAX) {
      const slice = pending.slice(at, at + IMAGE_BATCH_MAX);
      const r = await apiFetch(withBase('/api/rc/batch'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tokens: slice.map(i => tokens[i]), ...(opts.bodies ? { bodies: true } : {}) }), ...(opts.signal ? { signal: opts.signal } : {}) });
      if (!r.ok) throw new Error('Unable to batch remote images');
      const value = await r.json() as { results?: ImageBatchResult[] };
      if (!Array.isArray(value.results) || value.results.length !== slice.length) throw new Error('Invalid batch answer');
      value.results.forEach((result, k) => {
        const index = slice[k]!;
        out[index] = { ...result, index };
        if (transient(result)) { next.push(index); if (typeof result.retryAfter === 'number') waits.push(Math.min(result.retryAfter * 1000, BATCH_MAX_RETRY_AFTER_MS)); }
      });
    }
    if (next.length === 0 || round >= retries || opts.signal?.aborted) break;
    await sleep(Math.max(Math.min(BATCH_BASE_MS * 2 ** round, BATCH_CAP_MS), ...waits));
    if (opts.signal?.aborted) break;
    pending = next;
  }
  return out;
}
/**
 * Warm the server's image cache for a message's signed images in one batched
 * request, so the reader frame's own `<img>` requests are answered from cache
 * (before any slot or rate wait). Best effort and silent: if the batch route is
 * unavailable the frame simply loads each image through the single-URL route.
 */
export async function prewarmSignedImages(images: readonly { src: string }[], opts: { sleep?: (ms: number) => Promise<void>; signal?: AbortSignal } = {}): Promise<void> {
  const tokens = [...new Set(images.map(image => imageToken(image.src)).filter((t): t is string => t !== null))];
  if (tokens.length === 0) return;
  try { await fetchImageBatch(tokens, opts); } catch { /* the single-URL route remains */ }
}
