import {createSignal} from 'solid-js';
import type {Me} from '../api/client.ts';
import {offlineVault,type OfflineVault,type VaultLimits} from './vault.ts';

export interface OfflinePolicy {enabled:boolean;budgetMb:number;retentionDays:number;eviction:'lru'|'oldest'|'manual'}
export const DEFAULT_OFFLINE_POLICY:OfflinePolicy={enabled:false,budgetMb:250,retentionDays:30,eviction:'lru'};
const accountPolicies=new Map<string,OfflinePolicy>();
const policyKey=(owner:{accountId?:string;id?:string;storageAuthority?:string})=>JSON.stringify([owner.storageAuthority,owner.accountId??owner.id]);
let policy:OfflinePolicy={...DEFAULT_OFFLINE_POLICY};
const [isOffline,setIsOffline]=createSignal(false);
export {isOffline};
const listeners=new Set<(offline:boolean)=>void>();
const policies=new Set<(value:OfflinePolicy)=>void>();
export const offlinePolicy=(owner?:{accountId?:string;id?:string;storageAuthority?:string}):OfflinePolicy=>owner?(accountPolicies.get(policyKey(owner))??policy):policy;
export function configureOfflinePolicy(value:OfflinePolicy,owner?:{id?:string;accountId?:string;storageAuthority?:string}):void {
 const next={...value,budgetMb:Math.max(0,Math.min(100000,value.budgetMb)),retentionDays:Math.max(0,Math.min(36500,value.retentionDays))};
 if(!owner)accountPolicies.clear();
 const changed=owner&&JSON.stringify(accountPolicies.get(policyKey(owner)))!==JSON.stringify(next);
 if(owner)accountPolicies.set(policyKey(owner),next);
 if(!changed&&JSON.stringify(next)===JSON.stringify(policy))return;
 policy=next;for(const listener of policies)listener(next);
}
export function observeOfflinePolicy(listener:(value:OfflinePolicy)=>void):()=>void {policies.add(listener);return()=>policies.delete(listener);}
export function reportOffline(value:boolean):void {if(isOffline()===value)return;setIsOffline(value);for(const listener of listeners)listener(value);}
export function observeOffline(listener:(value:boolean)=>void):()=>void {listeners.add(listener);return()=>listeners.delete(listener);}
export function offlineLimits(extra:Partial<VaultLimits>={}):VaultLimits {return {maxBytes:policy.budgetMb*1024*1024,retentionDays:policy.retentionDays,eviction:policy.eviction,...extra};}
export function offlineNamespace(base:string,me:Pick<Me,'accountId'|'storageAuthority'>):string {
 if(!me.storageAuthority)throw new Error('Verified offline storage authority is required');
 return JSON.stringify(['offline-account',base,me.storageAuthority,me.accountId]);
}
export interface OfflineBootstrap {me:Me;policy:OfflinePolicy;at:number}
export async function readOfflineBootstrap(base:string,storage:()=>Promise<OfflineVault>=offlineVault):Promise<OfflineBootstrap|undefined> {
 const row=await (await storage()).get<OfflineBootstrap>(`offline-bootstrap:${base}`,'primary');
 return row?.policy.enabled&&row.me.storageAuthority?row:undefined;
}
export async function saveOfflineBootstrap(base:string,me:Me,storage:()=>Promise<OfflineVault>=offlineVault):Promise<void> {
 const selected=offlinePolicy(me);if(!selected.enabled||!me.storageAuthority)return;
 await (await storage()).put(`offline-bootstrap:${base}`,'primary',{me,policy:selected,at:Date.now()} satisfies OfflineBootstrap);
}
export async function forgetOfflineBootstrap(base:string,storage:()=>Promise<OfflineVault>=offlineVault):Promise<void> {await (await storage()).clear(`offline-bootstrap:${base}`);}

/** `link` names the mailbox a request acts as: '' the sign-in mailbox, a link id
 * a linked mailbox, undefined the mailbox that is open. */
let verifier:((link?:string)=>Promise<void>)|undefined;
export function registerOfflineVerifier(value:(link?:string)=>Promise<void>):void {verifier=value;}
/** While offline, confirm the identity of the mailbox a request acts as before
 * it is sent: `null` the sign-in mailbox, a link id that linked mailbox, and no
 * argument the mailbox that is open (t143: a sign-in-mailbox request, such as
 * the mailbox switcher's list, used to wait on the open linked mailbox's check). */
export async function verifyOfflineAuthority(link?:string|null):Promise<void> {
 if(!isOffline())return;
 if(!verifier)throw new TypeError('Offline session has not been revalidated');
 await verifier(link===undefined?undefined:link??'');
}

// t143: the offline mark is set by one failed request (often the first one after
// a laptop wakes, before its network is back) and was cleared only by the next
// request that passed the identity check. With no such request (an idle or
// background tab, nothing for the realtime channel to resend) "offline" stayed
// up while the network and server were fine. The mark is now re-checked on its
// own: soon after it is set, with backoff, and at once when the browser reports
// it is online again, the tab is shown or the window gets focus. A re-check is
// one /api/me request; none is sent while the browser reports no network or the
// tab is hidden.
const RECHECK_MS=[2_000,5_000,10_000,30_000,60_000] as const;
/** Returns true when the server answered (online again, or the session ended:
 * either way the server is reachable), false while it still cannot be reached. */
let recovery:(()=>Promise<boolean>)|undefined;
let recheckTimer:ReturnType<typeof setTimeout>|undefined;
let recheckAttempt=0;
let rechecking=false;
export function registerOfflineRecovery(value:()=>Promise<boolean>):void {recovery=value;watchForRecovery();}
const hidden=():boolean=>typeof document!=='undefined'&&document.hidden===true;
function scheduleRecheck():void {
 clearTimeout(recheckTimer);recheckTimer=undefined;
 if(!isOffline()||!recovery||hidden())return;
 const delay=RECHECK_MS[Math.min(recheckAttempt,RECHECK_MS.length-1)]!;
 recheckAttempt++;
 recheckTimer=setTimeout(()=>void recheckOffline(),delay);
}
/** Re-check now (also used by tests). Never throws. */
export async function recheckOffline():Promise<void> {
 clearTimeout(recheckTimer);recheckTimer=undefined;
 if(!isOffline()||!recovery||rechecking)return;
 rechecking=true;
 let reached=false;
 try{reached=await recovery();}catch{reached=false;}finally{rechecking=false;}
 if(reached||!isOffline()){recheckAttempt=0;return;}
 scheduleRecheck();
}
let watching=false;
function watchForRecovery():void {
 if(watching||typeof window==='undefined')return;
 watching=true;
 const now=():void=>{if(!isOffline()||hidden())return;recheckAttempt=0;void recheckOffline();};
 window.addEventListener('online',now);
 window.addEventListener('focus',now);
 window.addEventListener('pageshow',now);
 if(typeof document!=='undefined')document.addEventListener('visibilitychange',now);
}
observeOffline(offline=>{recheckAttempt=0;if(offline)scheduleRecheck();else{clearTimeout(recheckTimer);recheckTimer=undefined;}});

let revoker:(()=>Promise<void>)|undefined;
export function registerOfflineRevoker(value:()=>Promise<void>):void {revoker=value;}
export async function revokeOfflineAuthorization():Promise<void> {await revoker?.();}
