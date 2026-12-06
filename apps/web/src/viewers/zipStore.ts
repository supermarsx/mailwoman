// Minimal ZIP writer (method 0, "stored"): attachments are usually already compressed,
// and this keeps the client free of a compression dependency.
const TABLE=(()=>{const table=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;table[n]=c>>>0;}return table;})();
/** Continues a CRC-32 over more bytes: `crc32Update(crc32Update(0,a),b)` equals `crc32` of `a` followed by `b`. Start from 0. */
export function crc32Update(crc:number,data:Uint8Array):number {let c=(crc^0xffffffff)>>>0;for(let i=0;i<data.length;i++)c=TABLE[(c^data[i]!)&0xff]!^(c>>>8);return (c^0xffffffff)>>>0;}
export function crc32(data:Uint8Array):number {return crc32Update(0,data);}
export interface ZipEntry {name:string;data:Uint8Array}
/** A file whose bytes stay in a Blob the browser holds; `crc` is the CRC-32 of exactly those bytes (see `crc32OfBlob`). */
export interface ZipBlobEntry {name:string;blob:Blob;crc:number}
/** The format written here has 16-bit entry counts and 32-bit sizes and offsets (no zip64). */
export const ZIP_FORMAT_MAX_ENTRIES=0xffff;
export const ZIP_FORMAT_MAX_BYTES=0xffffffff;
interface Stored {name:Uint8Array;size:number;crc:()=>number;part:BlobPart}
/** Refuses what the 16- and 32-bit fields cannot hold, before any byte is read or written: beyond these bounds the archive would be malformed. */
function checkBounds(entries:readonly Stored[]):void {
 if(entries.length>ZIP_FORMAT_MAX_ENTRIES)throw new RangeError(`A ZIP archive without zip64 holds at most ${ZIP_FORMAT_MAX_ENTRIES} entries`);
 let offset=0,central=0;
 for(const entry of entries){
  if(entry.name.length>0xffff)throw new RangeError('A ZIP entry name is at most 65535 bytes');
  if(entry.size>ZIP_FORMAT_MAX_BYTES||offset>ZIP_FORMAT_MAX_BYTES)throw new RangeError('A ZIP archive without zip64 holds at most 4 GiB');
  offset+=30+entry.name.length+entry.size;central+=46+entry.name.length;
 }
 if(offset>ZIP_FORMAT_MAX_BYTES||central>ZIP_FORMAT_MAX_BYTES)throw new RangeError('A ZIP archive without zip64 holds at most 4 GiB');
}
function assemble(entries:readonly Stored[]):Blob {
 checkBounds(entries);
 const parts:BlobPart[]=[],central:Uint8Array[]=[];let offset=0;
 for(const entry of entries){
  const name=entry.name,crc=entry.crc();
  const local=new DataView(new ArrayBuffer(30));
  local.setUint32(0,0x04034b50,true);local.setUint16(4,20,true);local.setUint16(6,0x0800,true);local.setUint16(8,0,true);local.setUint16(10,0,true);local.setUint16(12,0x21,true);
  local.setUint32(14,crc,true);local.setUint32(18,entry.size,true);local.setUint32(22,entry.size,true);local.setUint16(26,name.length,true);local.setUint16(28,0,true);
  parts.push(local.buffer,name as BlobPart,entry.part);
  const head=new DataView(new ArrayBuffer(46));
  head.setUint32(0,0x02014b50,true);head.setUint16(4,20,true);head.setUint16(6,20,true);head.setUint16(8,0x0800,true);head.setUint16(12,0,true);head.setUint16(14,0x21,true);
  head.setUint32(16,crc,true);head.setUint32(20,entry.size,true);head.setUint32(24,entry.size,true);head.setUint16(28,name.length,true);head.setUint32(42,offset,true);
  central.push(new Uint8Array(head.buffer),name);
  offset+=30+name.length+entry.size;
 }
 let size=0;for(const part of central){parts.push(part as BlobPart);size+=part.length;}
 const end=new DataView(new ArrayBuffer(22));
 end.setUint32(0,0x06054b50,true);end.setUint16(8,entries.length,true);end.setUint16(10,entries.length,true);end.setUint32(12,size,true);end.setUint32(16,offset,true);
 parts.push(end.buffer);
 return new Blob(parts,{type:'application/zip'});
}
/** Build a ZIP archive; entry names are UTF-8 and may contain `/` for folders. Throws a `RangeError` over 65,535 entries or 4 GiB. */
export function buildZip(entries:ZipEntry[]):Blob {
 const enc=new TextEncoder();
 return assemble(entries.map(entry=>({name:enc.encode(entry.name),size:entry.data.length,crc:()=>crc32(entry.data),part:entry.data as BlobPart})));
}
/** The same archive as `buildZip`, from Blobs: each Blob becomes a part of the result as it is, so script memory never holds a file's bytes. */
export function buildZipFromBlobs(entries:readonly ZipBlobEntry[]):Blob {
 const enc=new TextEncoder();
 return assemble(entries.map(entry=>({name:enc.encode(entry.name),size:entry.blob.size,crc:()=>entry.crc>>>0,part:entry.blob})));
}
export const CRC_CHUNK_BYTES=1024*1024;
/** CRC-32 of a Blob, read in slices of `chunkBytes`: one slice is in script memory at a time. Rejects with the signal's reason when it fires. */
export async function crc32OfBlob(blob:Blob,signal?:AbortSignal,chunkBytes:number=CRC_CHUNK_BYTES):Promise<number> {
 let crc=0;
 for(let start=0;start<blob.size;start+=chunkBytes){
  signal?.throwIfAborted();
  crc=crc32Update(crc,new Uint8Array(await blob.slice(start,Math.min(blob.size,start+chunkBytes)).arrayBuffer()));
 }
 signal?.throwIfAborted();
 return crc;
}
