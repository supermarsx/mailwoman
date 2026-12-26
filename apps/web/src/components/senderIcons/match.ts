import {createSignal} from 'solid-js';
import type {SenderIcon} from './catalog.ts';

// The icon list (`all.ts`, in the lazily loaded `brand-index` chunk) is not in the mailbox's
// first download: it loads on the first lookup, or earlier through `loadSenderIcons()`. Until it
// is in, lookups find nothing and are not remembered; `senderIconsReady()` is a signal, so a
// Solid computation that did a lookup runs again once the list is in (as brands/registry.ts).
const exactDomains=new Map<string,SenderIcon>();
const parentDomains=new Map<string,SenderIcon>();
const [ready,setReady]=createSignal(false);
const [settled,setSettled]=createSignal(false);
let listLoad:Promise<readonly SenderIcon[]>|undefined;

/** Load the icon list once. A failed load can be retried by calling again. */
export function loadSenderIcons():Promise<readonly SenderIcon[]> {
 listLoad??=import('./all.ts').then(({ALL_SENDER_ICONS})=>{
  // Preserve catalogue order for ties, including exact-only entries that
  // share a domain with a later entry accepting subdomains.
  for(const icon of ALL_SENDER_ICONS)for(const domain of icon.domains){
   if(!exactDomains.has(domain))exactDomains.set(domain,icon);
   if(icon.includeSubdomains!==false&&!parentDomains.has(domain))parentDomains.set(domain,icon);
  }
  iconMemo.clear();
  setReady(true);
  setSettled(true);
  return ALL_SENDER_ICONS;
 },(error:unknown)=>{listLoad=undefined;setSettled(true);throw error;});
 return listLoad;
}

/** True once the icon list is loaded. Reading it in a computation subscribes to the load; it also starts the load. */
export function senderIconsReady():boolean {
 const done=ready();
 if(!done)void loadSenderIcons().catch(()=>undefined);
 return done;
}

/**
 * True once the first load of the icon list finished, loaded or failed. A caller that falls
 * back to another mark when no catalogue icon matches waits for this, so a sender never shows
 * the fallback first and the catalogue icon a moment later.
 */
export function senderIconsSettled():boolean {
 const done=settled();
 if(!done)void loadSenderIcons().catch(()=>undefined);
 return done;
}

/** Domain hints only, never authentication evidence. Do not match display names,
 * substring lookalikes, public mailbox providers or user-controlled hosting. */
export function senderDomainIcon(address:string):SenderIcon|undefined {
 if(!senderIconsReady())return undefined;
 if(iconMemo.has(address))return iconMemo.get(address);
 const hit=matchSenderIcon(address);
 if(iconMemo.size>=4000)iconMemo.clear();
 iconMemo.set(address,hit);
 return hit;
}
const iconMemo=new Map<string,SenderIcon|undefined>();
function matchSenderIcon(address:string):SenderIcon|undefined {
 const normalized=address.trim().toLowerCase();
 if(normalized.length>320||/[\s\p{Cc}\p{Cf}]/u.test(normalized))return;
 const at=normalized.indexOf('@');
 if(at<=0||at!==normalized.lastIndexOf('@'))return;
 const domain=normalized.slice(at+1);
 if(!domain.includes('.')||!/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(domain)||domain.includes('..'))return;
 const exact=exactDomains.get(domain);
 if(exact)return exact;
 // Walk whole labels, most specific first, even for an unknown sender.
 for(let dot=domain.indexOf('.');dot>=0;dot=domain.indexOf('.',dot+1)){
  const icon=parentDomains.get(domain.slice(dot+1));
  if(icon)return icon;
 }
 return undefined;
}
