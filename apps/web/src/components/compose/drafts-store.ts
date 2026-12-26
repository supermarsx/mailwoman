import {publishOfflineChange,observeOfflineChanges} from '../../offline/events.ts';
import {createSignal} from 'solid-js';
import {offlineVault} from '../../offline/vault.ts';
import {uuidv7} from '../../platform/uuid.ts';
import {isComposeLabelId} from '../../api/composeLabels.ts';
import {clearDraftPresentation, removeDraftPresentation} from './draftPresentation.ts';
// Local draft persistence for the universal Drafts drawer (W9).
//
// Composer drafts are sealed into the encrypted offline vault so a
// closed/refreshed composer can be resumed without a round-trip. These copies
// are account-bound saved state of an unsent composition: the composer does not
// write recovery copies to the server's Drafts mailbox. Recovery bytes are
// encrypted at rest and belong to the signed-in account, so `clearDrafts()` is
// called on logout. The drawer is written prop-first so a server list can back
// it later without a component change.

const KEY = 'mw.compose.drafts.v2';
const LEGACY_KEY='mw.compose.drafts.v1';
const MAX_DRAFTS = 25;
export const DRAFTS_CHANGED='mw:drafts-changed';
export interface DraftChange {kind:'save'|'delete'|'forget'|'clear';id?:string;accountId?:string;storageAuthority?:string}
export interface DraftSource {emailId:string;keyword:'$answered'|'$forwarded'}
export function isDraftSource(value:unknown):value is DraftSource {
  if(typeof value!=='object'||value===null)return false;
  const source=value as Record<string,unknown>;
  if(Object.keys(source).some(key=>key!=='emailId'&&key!=='keyword'))return false;
  return typeof source.emailId==='string'&&source.emailId.length>0&&new TextEncoder().encode(source.emailId).length<=512&&![...source.emailId].some(char=>{const code=char.charCodeAt(0);return code<32||code>=127&&code<=159;})&&(source.keyword==='$answered'||source.keyword==='$forwarded');
}

/** An image placed in the body, as a draft keeps it: the uploaded blob and the
 *  Content-ID the body refers to it by (`inlineImages.ts`). */
export interface StoredInlineImage {
  cid: string;
  blobId: string;
  type: string;
  name: string;
  size: number;
}

export interface StoredAttachment {
  name: string;
  blobId: string;
  size: number;
  contentType: string | null;
}

export interface StoredDraft {
  id: string;
  accountId: string;
  storageAuthority: string;
  /** Revision last confirmed by the account Drafts API; never inferred from a newer server copy. */
  serverRevision?: string;
  serverOperationId?: string;
  serverStatus?:'saved'|'uncertain'|'refused';
  identityId?: string;
  fromOverride?: string;
  importance?: 'high'|'normal'|'low';
  tagIds?: string[];
  bodyFormat?: 'plain' | 'html';
  /** HTML's editor choice; absent legacy HTML opens in the native visual editor. */
  editorMode?: 'rich'|'html';
  source?:DraftSource;
  insertedSignatures?: string[];
  /** A dispatched send lost its acknowledgement; require review before retrying. */
  sendOutcomeUnknown?:boolean;
  noticeMode?:'auto'|'none'|'manual';
  noticeIds?:string[];
  to: string;
  /** Absent on a draft stored before Cc/Bcc and replies existed. */
  cc?: string;
  bcc?: string;
  inReplyTo?: string[];
  references?: string[];
  subject: string;
  bodyHtml: string;
  bodyText: string;
  savedAt: number;
  /** This message's send options (t29-e12); absent = off. */
  attachPublicKey?: boolean;
  includeFileHashes?: boolean;
  sentMailboxId?: string;
  /** The Reply-To the user chose in the composer; absent = the identity's. */
  replyTo?: string;
  /** Message options (Sensitivity, Reply-By, ...) as JSON text; read back with parseHeaderOptions. */
  messageOptions?: string;
  requestReceipt?: boolean;
  requestDeliveryReceipt?: boolean;
  openTracking?: boolean;
  /** Images placed in the body; absent = none. */
  inline?: StoredInlineImage[];
  attachments?: StoredAttachment[];
}

let draftGeneration=0,localRevision=0;
let memory:StoredDraft[]=[],seenLegacy:string|undefined;
let writeTicket=0,publishingDrafts=false;
let writes:Promise<void>=Promise.resolve(),hydrating:Promise<void>|undefined;
const [draftPersistenceState,setPersistence]=createSignal<'loading'|'saving'|'saved'|'unavailable'>('loading');
export {draftPersistenceState};
const draftKey=(draft:Pick<StoredDraft,'storageAuthority'|'accountId'|'id'>)=>JSON.stringify([draft.storageAuthority,draft.accountId,draft.id]);
// Replace only consecutive snapshots of one draft that have not started yet.
// A delete, logout, migration or different draft always keeps its queue position.
let tail:{key:string|undefined;run:()=>Promise<void>}|undefined;
function schedule(run:()=>Promise<void>,key?:string):void {
 if(key!==undefined&&tail?.key===key){tail.run=run;return;}
 const job={key,run};
 tail=job;
 const ticket=++writeTicket;
 const start=()=>{if(tail===job)tail=undefined;return job.run();};
 writes=writes.then(start,start).then(()=>{if(ticket===writeTicket)setPersistence('saved');publishDrafts();},()=>{if(ticket===writeTicket)setPersistence('unavailable');});
 setPersistence('saving');
}
function publishDrafts():void{publishingDrafts=true;try{publishOfflineChange('drafts');}finally{publishingDrafts=false;}}
export async function flushDrafts():Promise<void>{let pending:Promise<void>;do{pending=writes;await pending;}while(pending!==writes);}
function notify(change:DraftChange):void {if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent<DraftChange>(DRAFTS_CHANGED,{detail:change}));}
async function migratePlaintext(raw:string):Promise<void>{
 const parsed:unknown=JSON.parse(raw),vault=await offlineVault();
 for(const draft of Array.isArray(parsed)?parsed.filter(isDraft):[]){
  const existing=await vault.get<StoredDraft>('composer-drafts',draftKey(draft));
  if((!existing||existing.savedAt<draft.savedAt)&&!await vault.put('composer-drafts',draftKey(draft),draft))throw new Error('Draft recovery storage unavailable');
 }
 if(localStorage.getItem(KEY)===raw)localStorage.removeItem(KEY);
}
function read(): StoredDraft[] {
 try {
  const raw=localStorage.getItem(KEY);
  if(raw!==null&&raw!==seenLegacy){
   seenLegacy=raw;memory=[];const parsed:unknown=JSON.parse(raw);memory=Array.isArray(parsed)?parsed.filter(isDraft):[];
   schedule(()=>migratePlaintext(raw));
  }
 }catch{/* Storage disabled: continue with this session's in-memory drafts. */}
 return memory;
}
/** Hydrate before the authenticated shell opens. Never persist plaintext when
 * encrypted storage is unavailable; the editor remains usable in memory. */
export function hydrateDrafts():Promise<void>{
 return hydrating??=(async()=>{
  read();const generation=draftGeneration;
  try{
   const rows=await (await offlineVault()).list<StoredDraft>('composer-drafts');
   if(generation!==draftGeneration)return;
   const merged=new Map(rows.filter(row=>isDraft(row.value)).map(row=>[draftKey(row.value),row.value]));
   for(const draft of memory)merged.set(draftKey(draft),draft);
   memory=[...merged.values()];
   const ticket=writeTicket;await writes;if(ticket===writeTicket&&draftPersistenceState()!=='unavailable')setPersistence('saved');notify({kind:'save'});
  }catch{setPersistence('unavailable');}
 })();
}

const isString = (v: unknown): boolean => typeof v === 'string';
const isStringList = (v: unknown): boolean => Array.isArray(v) && v.every(isString);
const optional = (v: unknown, ok: (v: unknown) => boolean): boolean => v === undefined || ok(v);
const isBool = (v: unknown): boolean => typeof v === 'boolean';
const isInlineList = (v: unknown): boolean =>
  Array.isArray(v) &&
  v.every((i: unknown) => {
    if (typeof i !== 'object' || i === null) return false;
    const r = i as Record<string, unknown>;
    return isString(r.cid) && isString(r.blobId) && isString(r.type) && isString(r.name) && typeof r.size === 'number';
  });

const isAttachments = (v: unknown): boolean => Array.isArray(v) && v.length <= 100 && v.every(item => {
  if (typeof item !== 'object' || item === null) return false;
  const file = item as Record<string, unknown>;
  return isString(file.name) && typeof file.blobId === 'string' && file.blobId.length > 0
    && typeof file.size === 'number' && Number.isSafeInteger(file.size) && file.size >= 0
    && (file.contentType === null || isString(file.contentType));
});

function isDraft(d: unknown): d is StoredDraft {
  if (typeof d !== 'object' || d === null) return false;
  const r = d as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.accountId === 'string' && r.accountId.length > 0 &&
    typeof r.storageAuthority==='string'&&/^[A-Za-z0-9_-]{16,256}$/.test(r.storageAuthority)&&
    optional(r.importance,value=>value==='high'||value==='normal'||value==='low') &&
    optional(r.tagIds,value=>Array.isArray(value)&&value.length<=100&&value.every(isComposeLabelId)) &&
    optional(r.fromOverride, value => typeof value === 'string' && value.length <= 254 && !/[\r\n]/.test(value)) &&
    optional(r.serverStatus,value=>value==='saved'||value==='uncertain'||value==='refused') &&
    optional(r.serverRevision, isString) &&
    optional(r.serverOperationId, isString) &&
    optional(r.identityId, isString) &&
    optional(r.bodyFormat, value => value === 'plain' || value === 'html') &&
    optional(r.editorMode, value => value === 'rich' || value === 'html') &&
    optional(r.source,isDraftSource) &&
    optional(r.insertedSignatures, isStringList) &&
    optional(r.noticeMode,value=>value==='auto'||value==='none'||value==='manual') &&
    optional(r.noticeIds,value=>Array.isArray(value)&&value.length<=20&&value.every(id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(id))) &&
    (r.sendOutcomeUnknown===undefined||typeof r.sendOutcomeUnknown==='boolean') &&
    typeof r.to === 'string' &&
    typeof r.subject === 'string' &&
    typeof r.bodyHtml === 'string' &&
    typeof r.bodyText === 'string' &&
    typeof r.savedAt === 'number' &&
    optional(r.cc, isString) &&
    optional(r.bcc, isString) &&
    optional(r.inReplyTo, isStringList) &&
    optional(r.references, isStringList) &&
    optional(r.attachPublicKey, isBool) &&
    optional(r.includeFileHashes, isBool) &&
    optional(r.sentMailboxId, isString) &&
    optional(r.replyTo, isString) &&
    optional(r.messageOptions, isString) &&
    optional(r.requestReceipt, isBool) &&
    optional(r.requestDeliveryReceipt, isBool) &&
    optional(r.openTracking, isBool) &&
    optional(r.inline, isInlineList) && optional(r.attachments, isAttachments)
  );
}

function write(drafts: StoredDraft[],change:DraftChange): void {
 localRevision++;
 const counts=new Map<string,number>();
 memory=drafts.filter(draft=>{const count=counts.get(draft.storageAuthority)??0;counts.set(draft.storageAuthority,count+1);return count<MAX_DRAFTS;});
 const saved=memory.find(draft=>draft.id===change.id&&draft.accountId===change.accountId&&draft.storageAuthority===change.storageAuthority);
 schedule(async()=>{
  const legacy=localStorage.getItem(KEY);if(legacy!==null)await migratePlaintext(legacy);
  const vault=await offlineVault();
  if(saved){if(!await vault.put('composer-drafts',draftKey(saved),saved))throw new Error('Draft recovery storage unavailable');}
  else if(change.id&&change.accountId&&change.storageAuthority)await vault.remove('composer-drafts',JSON.stringify([change.storageAuthority,change.accountId,change.id]));
 },saved?draftKey(saved):undefined);
 notify(change);
}

/** Only this authenticated account drafts, newest first. Legacy unowned rows
 * are not attributed to whichever account happens to sign in next. */
export function listDrafts(accountId: string | null,storageAuthority:string|null|undefined): StoredDraft[] {
  if (!accountId||!storageAuthority) return [];
  return read().filter(draft => draft.accountId === accountId && draft.storageAuthority===storageAuthority).sort((a, b) => b.savedAt - a.savedAt);
}

/** A draft is worth saving only once it has some recipient / subject / body. */
export function draftHasContent(d: Pick<StoredDraft, 'to' | 'cc' | 'bcc' | 'subject' | 'bodyText' | 'attachments' | 'inline'>): boolean {
  return [d.to, d.cc ?? '', d.bcc ?? '', d.subject, d.bodyText].some((v) => v.trim() !== '') || (d.attachments?.length ?? 0) > 0 || (d.inline?.length ?? 0) > 0;
}

/** Insert or update a draft by id; the composer can explicitly retain an empty draft. */
export function saveDraft(draft: StoredDraft, options?: { allowEmpty?: boolean }): void {
  if (!draft.accountId || !isDraft(draft)) return;
  const existing=read();
  if(!options?.allowEmpty&&!draft.serverRevision&&!draftHasContent(draft)&&!existing.some(row=>row.id===draft.id&&row.accountId===draft.accountId&&row.storageAuthority===draft.storageAuthority))return;
  const rest = existing.filter((d) => d.id !== draft.id || d.accountId !== draft.accountId || d.storageAuthority!==draft.storageAuthority);
  write([draft, ...rest],{kind:'save',id:draft.id,accountId:draft.accountId,storageAuthority:draft.storageAuthority});
}

/** Remove a draft by id (e.g. after it is sent or discarded). */
export function deleteDraft(id: string, accountId: string | null,storageAuthority:string|null|undefined,options?:{localOnly:true}): void {
  if (!accountId||!storageAuthority) return;
  removeDraftPresentation({accountId, storageAuthority, draftId:id});
  write(read().filter((d) => d.id !== id || d.accountId !== accountId || d.storageAuthority!==storageAuthority),{kind:options?.localOnly?'forget':'delete',id,accountId,storageAuthority});
}

/** Remove every stored draft (logout: the next person at this browser must not
 *  be offered the previous account's unsent mail). */
export function clearDrafts(): void {
  clearDraftPresentation();
  draftGeneration++;localRevision++;memory=[];seenLegacy=undefined;hydrating=undefined;
  schedule(async()=>{await (await offlineVault()).clear('composer-drafts');});
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // Storage disabled: nothing was stored.
  }
  window.dispatchEvent(new CustomEvent<DraftChange>(DRAFTS_CHANGED,{detail:{kind:'clear'}}));
}

/** A fresh tracking id for a draft: `d-` and a version 7 UUID (t132; ids from t131 are version 4).
 *  The server accepts [A-Za-z0-9_-]{1,128}. Ids made before this format (`d-<time>-<random>`) stay
 *  valid; see isTrackedDraftId. */
export function newDraftId(): string {
  return `d-${uuidv7()}`;
}

// Any UUID version: drafts saved with a version 4 id (t131) and a version 7 id (t132) are both tracked.
const TRACKED_ID = /^d-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** True for an id minted in the current format. Older drafts have no tracking id of their own. */
export function isTrackedDraftId(id: string): boolean {
  return TRACKED_ID.test(id);
}

// Disk is authoritative for the recovery drawer in other windows. Active
// composers retain their own editor state and still use server revisions.
observeOfflineChanges(kind=>{
 if(kind!=='drafts'||publishingDrafts)return;
 const generation=draftGeneration,revision=localRevision;
 void writes.then(async()=>{
  const rows=await (await offlineVault()).list<StoredDraft>('composer-drafts');
  if(generation!==draftGeneration||revision!==localRevision)return;
  memory=rows.map(row=>row.value).filter(isDraft);notify({kind:'save'});
 }).catch(()=>undefined);
});
