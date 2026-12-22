import {brotliCompress,constants,gzip} from 'node:zlib';
import {promisify} from 'node:util';
import {availableParallelism} from 'node:os';
import {constants as fsConstants,closeSync,fstatSync,lstatSync,openSync,readSync,readdirSync,renameSync,unlinkSync,writeFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {join,resolve} from 'node:path';
import type {Plugin} from 'vite';
const MAX_FILES=8192,MAX_FILE_BYTES=16*1024*1024,MAX_SOURCE_BYTES=256*1024*1024,MAX_ENTRIES=20000;
const gzipBytesAsync=promisify(gzip),brotliBytesAsync=promisify(brotliCompress);
function readExact(path:string,length:number):Buffer {
 const fd=openSync(path,fsConstants.O_RDONLY|(fsConstants.O_NOFOLLOW??0));
 try{
  const stat=fstatSync(fd);if(!stat.isFile()||stat.size!==length)throw new Error('Static compression source changed during build');
  const buffer=Buffer.alloc(length+1);let at=0;
  while(at<buffer.length){const count=readSync(fd,buffer,at,buffer.length-at,null);if(count===0)break;at+=count;}
  if(at!==length)throw new Error('Static compression source changed during build');
  return buffer.subarray(0,at);
 }finally{closeSync(fd);}
}
function unchanged(path:string,bytes:Buffer):boolean {
 try{
  const stat=lstatSync(path);
  return stat.isFile()&&!stat.isSymbolicLink()&&stat.size===bytes.length&&readExact(path,bytes.length).equals(bytes);
 }catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return false;throw error;}
}
/** Remove a temporary file that may already have been renamed away. */
function removeTemporary(path:string):void {
 try{unlinkSync(path);}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
}
/** Called AFTER raw SRI/service-worker digests; compressed sidecars are selected
 * at the SAME public URL by the server, never extra SW precache requests. */
export async function writeCompressedAssets(outDir:string):Promise<{files:number;sourceBytes:number;gzipBytes:number;brotliBytes:number}>{
 let entries=0,sourceBytes=0;const files:{path:string;length:number}[]=[];
 const visit=(directory:string):void=>{
  for(const item of readdirSync(directory,{withFileTypes:true})){
   if(++entries>MAX_ENTRIES)throw new Error('Static compression entry bound exceeded');
   if(item.isSymbolicLink())throw new Error('Static compression refuses symlinks');
   const path=join(directory,item.name);
   if(item.isDirectory()){visit(path);continue;}
   if(!item.isFile())throw new Error('Static compression requires regular files');
   if(!/\.(?:m?js|css|ftl|json|svg|wasm)$/.test(item.name)||/\.map\./.test(item.name))continue;
   const length=lstatSync(path).size;
   if(length<1024||length>MAX_FILE_BYTES)continue;
   sourceBytes+=length;if(sourceBytes>MAX_SOURCE_BYTES||files.length>=MAX_FILES)throw new Error('Static compression source bound exceeded');
   files.push({path,length});
  }
 };visit(outDir);
 let gzipBytes=0,brotliBytes=0;
 // Start the large assets first so the last worker doesn't block the build
 // alone on a large WASM module. Never buffer the whole output tree at once.
 files.sort((a,b)=>b.length-a.length);
 const compress=async({path,length}:typeof files[number]):Promise<void>=>{
  // Exact-size bounded reads: a growing output file cannot allocate beyond the
  // declared per-file cap before the consistency check rejects it.
  const input=readExact(path,length);
  const limit=Math.min(Math.floor(input.length*.95),input.length-128);
  const [gz,br]=await Promise.all([
   gzipBytesAsync(input,{level:9}),
   brotliBytesAsync(input,{params:{[constants.BROTLI_PARAM_QUALITY]:7,[constants.BROTLI_PARAM_LGWIN]:22}}),
  ]);
  for(const [suffix,bytes]of [['.gz',gz],['.br',br]] as const){
   if(bytes.length>limit)continue;
   const destination=path+suffix,temporary=destination+'.tmp-'+randomUUID();
   if(!unchanged(destination,bytes)){
    try{writeFileSync(temporary,bytes,{flag:'wx',mode:0o644});renameSync(temporary,destination);}finally{removeTemporary(temporary);}
   }
   if(suffix==='.gz')gzipBytes+=bytes.length;else brotliBytes+=bytes.length;
  }
 };
 // Node's zlib uses the libuv pool. Bound in-flight file buffers independently
 // of the size of that pool and drain pending writes before rejecting the hook.
 let next=0,failed=false;
 const worker=async()=>{
  while(!failed&&next<files.length){
   try{await compress(files[next++]!);}
   catch(error){failed=true;throw error;}
  }
 };
 const completed=await Promise.allSettled(Array.from({length:Math.min(4,availableParallelism(),files.length)},worker));
 for(const result of completed)if(result.status==='rejected')throw result.reason;
 return {files:files.length,sourceBytes,gzipBytes,brotliBytes};
}
export function assetCompression():Plugin{
 let outDir='',written=false;
 return {name:'mw-static-compression',apply:'build',enforce:'post',
  configResolved(config){outDir=resolve(config.root,config.build.outDir);},
  writeBundle(){written=true;},
  closeBundle:{order:'post',sequential:true,async handler(){if(written)await writeCompressedAssets(outDir);}},
 };
}
