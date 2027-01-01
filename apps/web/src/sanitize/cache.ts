// Memory-only cache of sanitised HTML, keyed by a content hash and bounded by bytes.
//
// Re-renders, hot-patching, mode toggles, prefetch-then-open and refetches hand the
// sanitiser the same body again; the answer depends only on (input, options, sanitiser
// version), so it is served from here. Nothing is persisted; the owner clears it on
// sign-out and account switch (`index.ts`). The key is two independent 53-bit hashes
// plus the input length, so a collision would need to match all three.

/** Bump when the sanitiser output for an unchanged input changes. */
export const SANITIZER_VERSION = 2;

function finish(h1:number,h2:number):number {
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

// Interleave both seeded cyrb53 passes so large messages are read once.
function fingerprint(html:string):string {
  const seed=0x9e3779b9;
  let a=0xdeadbeef,b=0x41c6ce57,c=a^seed,d=b^seed;
  for(let i=0;i<html.length;i++){
    const ch=html.charCodeAt(i);
    a=Math.imul(a^ch,2654435761);
    b=Math.imul(b^ch,1597334677);
    c=Math.imul(c^ch,2654435761);
    d=Math.imul(d^ch,1597334677);
  }
  return html.length+'|'+finish(a,b)+'|'+finish(c,d);
}

// Strip and reader warmup run back-to-back. Share only the input fingerprint
// until the next microtask. Operation, flags and version remain independent.
let pending:{html:string;digest:string}|undefined;
export function cacheKey(options:string,html:string):string {
  const digest=pending?.html===html?pending.digest:fingerprint(html);
  if(html.length>=16384&&!pending){
    pending={html,digest};
    queueMicrotask(()=>{pending=undefined;});
  }
  return SANITIZER_VERSION+'|'+options+'|'+digest;
}

export class SanitizeCache {
  private readonly entries = new Map<string, string>();
  private bytes = 0;

  /** `maxBytes` bounds the held output (UTF-16, so two bytes per code unit). */
  constructor(private maxBytes: number) {}

  setLimit(maxBytes: number): void {
    this.maxBytes = maxBytes;
    this.evict();
  }

  get(key: string): string | undefined {
    const hit = this.entries.get(key);
    if (hit === undefined) return undefined;
    this.entries.delete(key);
    this.entries.set(key, hit); // most recently used goes last
    return hit;
  }

  set(key: string, value: string): void {
    const size = value.length * 2;
    if (size > this.maxBytes / 2) return; // one body must not flush the cache
    const old = this.entries.get(key);
    if (old !== undefined) {
      this.bytes -= old.length * 2;
      this.entries.delete(key);
    }
    this.entries.set(key, value);
    this.bytes += size;
    this.evict();
  }

  clear(): void {
    this.entries.clear();
    this.bytes = 0;
  }

  get size(): number { return this.entries.size; }
  get byteSize(): number { return this.bytes; }

  private evict(): void {
    for (const [key, value] of this.entries) {
      if (this.bytes <= this.maxBytes) return;
      this.entries.delete(key);
      this.bytes -= value.length * 2;
    }
  }
}
