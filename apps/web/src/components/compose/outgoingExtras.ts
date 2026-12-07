import type { CryptoKey } from '../../api/crypto-types.ts';
import { apiFetch } from '../../api/http.ts';
import { buildDownloadUrl } from '../../viewers/attachments.ts';
import { cachedDigest, hashBlob } from '../../files/hash/fileHash.ts';
import { loadCatalog, rawT } from '../../i18n/index.ts';
import { inertBody } from './richtext.ts';

export interface HashFile { blobId:string; name:string; size:number; contentType:string|null }

export function liveIdentityKey(key:CryptoKey,address:string,now=Date.now()):boolean {return key.isOwn&&key.trust!=='revoked'&&key.addresses.some(a=>a.trim().toLowerCase()===address.trim().toLowerCase())&&(key.expiresAt===null||(Number.isFinite(Date.parse(key.expiresAt))&&Date.parse(key.expiresAt)>now));}

/** Public fields only. Never unlock or export private key material. */
export function publicIdentityFile(keys:readonly CryptoKey[],address:string,now=Date.now()):File|null {
  for(const kind of ['pgp','smime'] as const) {
    for(const key of keys) {
      if(key.kind!==kind||!liveIdentityKey(key,address,now))continue;
      const text=kind==='pgp'?key.publicKeyArmored:key.certPem;
      const marker=kind==='pgp'?'-----BEGIN PGP PUBLIC KEY BLOCK-----':'-----BEGIN CERTIFICATE-----';
      if(!text?.trimStart().startsWith(marker)||/PRIVATE KEY/.test(text))continue;
      return new File([text],kind==='pgp'?'public-key.asc':'public-certificate.pem',{type:kind==='pgp'?'application/pgp-keys':'application/x-pem-file'});
    }
  }
  return null;
}

/** The bytes as a Blob for the hashing service, which reads it in slices (in its worker where there is one).
 * A platform whose Blob has no `arrayBuffer` (older engines, jsdom) gets a view with the two members the service uses. */
function readableBlob(bytes:ArrayBuffer):Blob {
  const blob=new Blob([bytes]);
  // The service reads `slice(...).arrayBuffer()`, so that is the member to test.
  if(typeof blob.slice(0,0).arrayBuffer==='function')return blob;
  return {size:bytes.byteLength,slice:(start:number,end:number)=>({arrayBuffer:async()=>bytes.slice(start,end)})} as unknown as Blob;
}

/** One line of the checksum block: the file name as sent and the lowercase hex SHA-256 of its bytes. */
export interface ChecksumRow { name:string; hex:string }

/** Sequential and bounded: only account-authorized original blob bytes are hashed.
 * The digest of a blob is kept by the shared hashing service under account, blob id and size, so a
 * rename or a change of order builds the rows again without downloading any file. A file whose
 * size is not known (0) has no such key and is always read. Rows are in the order of `files`. */
export async function attachmentChecksumRows(files:readonly HashFile[],template:string,accountId:string,signal:AbortSignal,maxBytes=50_000_000):Promise<ChecksumRow[]> {
  const rows:ChecksumRow[]=[];
  for(const file of files) {
    signal.throwIfAborted();
    if(file.size>maxBytes)throw new Error('Attachment exceeds hash limit');
    let hex=file.size>0?cachedDigest({accountId,blobId:file.blobId,size:file.size}):undefined;
    if(hex===undefined) {
      const response=await apiFetch(buildDownloadUrl(template,{accountId,blobId:file.blobId,name:file.name,mime:file.contentType??'application/octet-stream'}),{credentials:'same-origin',signal});
      if(!response.ok||!response.body)throw new Error('Attachment unavailable for hashing');
      const declared=Number(response.headers.get('content-length')??Number.NaN);
      if(Number.isFinite(declared)&&declared>maxBytes){await response.body.cancel().catch(()=>undefined);throw new Error('Attachment exceeds hash limit');}
      const bytes=await response.arrayBuffer();signal.throwIfAborted();
      if(bytes.byteLength>maxBytes)throw new Error('Attachment exceeds hash limit');
      if(file.size>0&&bytes.byteLength!==file.size)throw new Error('Attachment size changed');
      // The key names the bytes in hand; the service ignores it when its size differs from the Blob's.
      hex=await hashBlob(readableBlob(bytes),{key:{accountId,blobId:file.blobId,size:bytes.byteLength},signal});signal.throwIfAborted();
    }
    rows.push({name:file.name,hex});
  }
  return rows;
}

// ── The checksum block of the sent message ──────────────────────────────────
//
// It follows whatever precedes it with clear vertical space: in plain text a blank line, a
// separator line and the heading; in HTML a block with a top margin, a thin top border and a
// small heading. Styles are inline only, because mail clients drop classes and external CSS.
// One file per line as `name — checksum`; the 64 hex characters are never broken, so a line
// can be copied into a verification tool.

/** The separator line of the plain-text block (box-drawing characters: not the `-- ` signature
 * delimiter, and not a line of dashes or underscores that some clients take as the start of a quote). */
export const CHECKSUM_TEXT_SEPARATOR='─'.repeat(30);

/** The heading in the active locale (catalog `file-hash`, where every checksum string is kept). */
export async function checksumHeading():Promise<string> {
  await loadCatalog('file-hash');
  return rawT('file-hash-message-heading');
}

/** A file name that cannot break the block: line breaks and other control characters, and the
 * bidirectional formatting characters that could reorder the line on screen, are shown escaped. */
export function checksumName(name:string):string {
  // eslint-disable-next-line no-control-regex -- control characters are exactly what is escaped
  return name.replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,ch=>{
    if(ch==='\n')return '\\n';if(ch==='\r')return '\\r';if(ch==='\t')return '\\t';
    return `\\u${ch.charCodeAt(0).toString(16).padStart(4,'0')}`;
  });
}

/** The plain-text block, without the blank line before it (the caller joins it with a blank line). Empty without rows. */
export function checksumBlockText(rows:readonly ChecksumRow[],heading:string):string {
  if(!rows.length)return '';
  return [CHECKSUM_TEXT_SEPARATOR,heading,...rows.map(row=>`${checksumName(row.name)} \u2014 ${row.hex}`)].join('\n');
}

const escapeMarkup=(text:string):string=>text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

/** The HTML block, appended after the body's last block. Empty without rows. */
export function checksumBlockHtml(rows:readonly ChecksumRow[],heading:string):string {
  if(!rows.length)return '';
  const line=(row:ChecksumRow)=>`<div style="margin:0 0 4px 0;"><span dir="auto">${escapeMarkup(checksumName(row.name))}</span> — <code dir="ltr" style="font-family:Consolas,Menlo,'Courier New',monospace;white-space:nowrap;">${row.hex}</code></div>`;
  return `<div style="margin:24px 0 0 0;padding:12px 0 0 0;border-top:1px solid #c8c8c8;font-size:13px;line-height:1.5;">`
    +`<div style="margin:0 0 8px 0;font-size:13px;font-weight:bold;">${escapeMarkup(heading)}</div>`
    +rows.map(line).join('')+'</div>';
}

/** The plain-text block for the given files in their order (empty without files). */
export async function attachmentHashManifest(files:readonly HashFile[],template:string,accountId:string,signal:AbortSignal,maxBytes=50_000_000):Promise<string> {
  const rows=await attachmentChecksumRows(files,template,accountId,signal,maxBytes);
  return rows.length?checksumBlockText(rows,await checksumHeading()):'';
}

/** Both forms of the block, for a sender that builds a plain-text and an HTML body. */
export async function attachmentChecksumBlock(files:readonly HashFile[],template:string,accountId:string,signal:AbortSignal,maxBytes=50_000_000):Promise<{rows:ChecksumRow[];text:string;html:string}> {
  const rows=await attachmentChecksumRows(files,template,accountId,signal,maxBytes);
  if(!rows.length)return {rows,text:'',html:''};
  const heading=await checksumHeading();
  return {rows,text:checksumBlockText(rows,heading),html:checksumBlockHtml(rows,heading)};
}

// ── Where the block goes ────────────────────────────────────────────────────
//
// A message without quoted text: after the body (the automatic signature, when the send adds
// one, comes after the block, as before). A reply or forward with quoted text: above the quote,
// after the sender's own text and signature. The quote is found by `anchor`, the first line of
// the quoted text (its "On … wrote:" header), the same anchor the signature placement uses.

const squashSpace=(value:string):string=>value.replace(/\s+/g,' ').trim();

/** Where the quoted text starts in a plain body, or -1. */
export function plainQuoteStart(body:string,anchor:string|undefined):number {
  const wanted=anchor?.trim()??'';
  return wanted?body.indexOf(wanted):-1;
}

/** The element the message content sits in (a sanitised body is wrapped in one `.mw-email-body`). */
function contentOf(root:HTMLElement):HTMLElement {
  const content=Array.from(root.childNodes).filter(node=>node.nodeType===1?(node as Element).tagName!=='STYLE':(node.textContent??'').trim()!=='');
  const only=content.length===1?content[0]:undefined;
  return only?.nodeType===1&&(only as Element).classList.contains('mw-email-body')?contentOf(only as HTMLElement):root;
}

function htmlQuoteNode(root:HTMLElement,anchor:string|undefined):{parent:HTMLElement;node:ChildNode}|null {
  const wanted=squashSpace(anchor??'');
  if(!wanted)return null;
  const parent=contentOf(root);
  const node=Array.from(parent.childNodes).find(child=>child.nodeType===1&&squashSpace(child.textContent??'').startsWith(wanted));
  return node?{parent,node}:null;
}

/** Whether an HTML body holds the quoted text that starts with `anchor`. */
export function htmlHasQuote(html:string,anchor:string|undefined):boolean {
  return htmlQuoteNode(inertBody(html),anchor)!==null;
}

/** `body` with the plain-text block: above the quoted text when there is one, else at the end. */
export function placeChecksumText(body:string,block:string,anchor:string|undefined):string {
  if(!block)return body;
  const at=plainQuoteStart(body,anchor);
  if(at<0)return `${body}\n\n${block}`;
  const head=body.slice(0,at).replace(/\s+$/,'');
  return `${head?`${head}\n\n`:''}${block}\n\n${body.slice(at)}`;
}

/** `html` with the HTML block: before the quoted text when there is one, else at the end. */
export function placeChecksumHtml(html:string,block:string,anchor:string|undefined):string {
  if(!block)return html;
  const root=inertBody(html);
  const quote=htmlQuoteNode(root,anchor);
  if(!quote)return html+block;
  for(const node of Array.from(inertBody(block).childNodes))quote.parent.insertBefore(root.ownerDocument.importNode(node,true),quote.node);
  return root.innerHTML;
}
