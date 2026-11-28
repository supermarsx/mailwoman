import {isNativeAuth} from './serverAddress.ts';
import {apiFetch} from './http.ts';
import {withBase} from './basePath.ts';
import {activeLinkedMailbox} from './linkedMailboxSession.ts';
import {linkedResourceUrl} from './linkedAccountRouting.ts';
import {transportBase} from './transport.ts';
import {preferenceAccount,preferenceAccountIsCurrent} from './accountPreferenceLifecycle.ts';

export class MatchingExportError extends Error {constructor(readonly status:number,readonly code:string){super(code);}}

/** The server prepares the exact ID snapshot; the browser streams ZIP bytes to disk. */
export async function downloadMatchingMessages(ids:readonly string[],current:()=>boolean,signal:AbortSignal):Promise<void>{
 if(isNativeAuth())throw new MatchingExportError(501,'nativeDownloadUnavailable');
 const owner=preferenceAccount(),linked=activeLinkedMailbox();
 const unique=[...new Set(ids)];
 if(!owner||!unique.length||unique.length!==ids.length||unique.length>65000)throw new Error('Export selection exceeds the supported snapshot size');
 const check=()=>{if(signal.aborted||!preferenceAccountIsCurrent(owner)||!current())throw new DOMException('Export scope changed','AbortError');};
 check();const body=JSON.stringify({ids:unique});if(new TextEncoder().encode(body).length>4*1024*1024)throw new Error('Export selection exceeds the supported request size');
 const response=await apiFetch(withBase('/api/export/selection'),{method:'POST',headers:{'content-type':'application/json'},body,signal});check();
 if(!response.ok)throw new MatchingExportError(response.status,'completeSelectionExportRefused');
 const value=await response.json() as {downloadId?:unknown;messages?:unknown;bytes?:unknown;expiresAt?:unknown};check();
 if(typeof value.downloadId!=='string'||!/^[A-Za-z0-9_-]{16,128}$/.test(value.downloadId)||value.messages!==unique.length||typeof value.bytes!=='number'||!Number.isSafeInteger(value.bytes)||value.bytes<0||typeof value.expiresAt!=='string'||!Number.isFinite(Date.parse(value.expiresAt)))throw new Error('Invalid complete selection export');
 let url=withBase(`/api/export/selection/${encodeURIComponent(value.downloadId)}.zip`);
 if(linked)url=linkedResourceUrl(url,linked.linkId,new URL(`${transportBase()}/`,globalThis.location.href).href);
 check();const anchor=document.createElement('a');anchor.href=url;anchor.download='messages.zip';document.body.append(anchor);anchor.click();anchor.remove();
}
