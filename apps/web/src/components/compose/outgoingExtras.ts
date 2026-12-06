import type { CryptoKey } from '../../api/crypto-types.ts';
import { apiFetch } from '../../api/http.ts';
import { buildDownloadUrl } from '../../viewers/attachments.ts';
import { cachedDigest, hashBlob } from '../../files/hash/fileHash.ts';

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
  if(typeof blob.arrayBuffer==='function')return blob;
  return {size:bytes.byteLength,slice:(start:number,end:number)=>({arrayBuffer:async()=>bytes.slice(start,end)})} as unknown as Blob;
}

/** Sequential and bounded: only account-authorized original blob bytes are hashed.
 * The digest of a blob is kept by the shared hashing service under account, blob id and size, so a
 * rename or a change of order builds the manifest again without downloading any file. A file whose
 * size is not known (0) has no such key and is always read. */
export async function attachmentHashManifest(files:readonly HashFile[],template:string,accountId:string,signal:AbortSignal,maxBytes=50_000_000):Promise<string> {
  const rows:string[]=[];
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
    rows.push(`${hex}  ${JSON.stringify(file.name)}`);
  }
  return rows.length?`SHA-256 attachment checksums\n${rows.join('\n')}`:'';
}
