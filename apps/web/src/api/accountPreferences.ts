import type {WorkspaceLayout} from '../realtime/workspaceLayout.ts';
import { storageAuthorityHeaders } from './storageAuthority.ts';
import { createSignal } from 'solid-js';
import { pushStreamUp } from '../realtime/context.ts';
import { apiFetch } from './http.ts';
import { withBase } from './basePath.ts';
import { onPageHide, pendingWrite, type PendingWriteStore } from './unloadFlush.ts';
import { observePreferenceAccount, preferenceAccount, preferenceAccountIsCurrent, type PreferenceAccount } from './accountPreferenceLifecycle.ts';
import { providePreferencesDisplay, reportSyncedPreferences } from '../state/sidebarSnapshot.ts';

export const FOLDER_ICONS = [
  'folder','star','flag','tag','clock','calendar','file','image','lock','users',
  'archive','mail','attachment','check','alert','inbox','sent','edit','delete','spam',
  'search','pin','link','shield','unlock','fileAudio','fileVideo','filePdf','fileCode','print',
  'download','preferences','dashboard','analytics','nextcloud','domains','twofactor','assistant','integrations','logs',
  'home','briefcase','heart','shopping','education','travel','coffee','gift','bank','book',
  'camera','music','film','lightbulb','rocket','trophy','leaf','globe','cloud','bookmark',
  'wallet','medical','bell','key','receipt','cart','package','wrench','chart','team',
  'store','office','laptop','crown','family','shapes','clipboard','presentation','hardHat','kanban',
  'target','milestone','handshake','personAdd','teamAdd','idCard','policy','audit','compliance','privacy',
  'roles','admins','certificate','stamp','scales','ballot','passport','creditCard','coins','piggyBank',
  'calculator','basket','barcode','truck','coupon','heartbeat','stethoscope','pill','hospital','firstAid',
  'tooth','microscope','flask','atom','ruler','palette','gamepad','bicycle','dumbbell','guitar',
  'scissors','ball','car','boat','tent','person','heartHome','paw','cat','dog',
  'flower','tree','keyboard','terminal','database','code','chip','network','usb','bug',
  'serverMetadata','diagnostics','bolt','windows','linux','android','apple','github','docker','phone',
  'smartphone','antenna','satellite','router','headset','smile','planet','dice','puzzle',
] as const;
export type FolderIcon = typeof FOLDER_ICONS[number];
export interface AccountTag {name:string;color:string;icon:FolderIcon}
export interface AccountUiPreferences {
  analyticsConsent?: boolean;
  /** t63: consent to one browser analytics tag, `<provider>:<loader sha256>`; empty = none. */
  analyticsTagConsent?: string;
  keyboardPreset?: 'default' | 'gmail' | 'outlook' | 'vim' | 'off';
  direction?: 'auto' | 'ltr' | 'rtl';
  markRead?: 'on-open' | 'never';
  markReadDelayMs?: number;
  offlineBudgetMb?: number;
  offlineRetentionDays?: number;
  eviction?: 'lru' | 'oldest' | 'manual';
  workspaceLayout?: WorkspaceLayout;
  folderSidebarMode?: 'expanded' | 'compact' | 'hidden';
  folderSidebarWidth?: number;
  messageListWidth?: number;
  messageListHeight?: number;
  readingPane?: 'right' | 'bottom' | 'off';
  messageListCollapsed?: boolean;
  readerCollapsed?: boolean;
  workspaceSplitRatio?: number;
  folderPinned?: string[];
  folderOrder?: string[];
  folderOrderLocked?: boolean;
  /** Fixed positions among a folder’s siblings, keyed by folder ID. */
  folderPositionLocks?: Record<string,number>;
  userFoldersCollapsed?: boolean;
  folderHidden?: string[];
  pinnedAttachments?: {emailId:string;blobId:string}[];
  folderIcons?: Record<string, FolderIcon>;
  tags?: Record<string, AccountTag>;
  folderLabels?: Record<string,string[]>;
  /** How each parent folder's subfolders are ordered; the key is the parent's id, or `_top` for the top level. */
  folderSort?: Record<string,{by:'name'|'unread'|'total'|'date'|'custom';dir:'asc'|'desc'}>;
  /** Folders whose subfolders are collapsed in the sidebar tree. */
  folderCollapsed?: string[];
  /** Visual parent per folder id (a parent id, or `_top`): the arrangement made by drag and drop, never sent to the server. */
  folderParent?: Record<string,string>;
  /** Folders marked with a star (a marker only; pins are separate). */
  folderStarred?: string[];
  /** Per-folder notes and overrides of the user's settings (the folder Properties dialog), keyed by folder id. */
  folderProps?: Record<string, import('../components/properties/folderOverrides.ts').FolderProps>;
  /** What dragging a folder under another one does: ask, change the server, or only arrange it in this app. */
  folderNestMode?: 'ask'|'server'|'local';
  /** Obsolete (ignored): accepted so older stored values still validate. */
  folderReorderEnabled?: boolean;
  folderGrabHandles?: 'hover'|'always';
  /** Obsolete (ignored): accepted so older stored values still validate. */
  folderNewPlacement?: 'end'|'alphabetical';
}
/** Keep the visibility override tri-state: absent inherits policy, only real
 * booleans override it. Never let a malformed saved "false" become truthy. */
export function normalizeAccountUiPreferences(preferences:AccountUiPreferences):AccountUiPreferences {
  if(!preferences.folderProps)return preferences;
  const folderProps=Object.fromEntries(Object.entries(preferences.folderProps).map(([id,value])=>{
    const props={...value};
    if(typeof props.hideWhenEmpty!=='boolean')delete props.hideWhenEmpty;
    if(typeof props.markMovedRead!=='boolean')delete props.markMovedRead;
    return [id,props];
  }));
  return {...preferences,folderProps};
}
interface Snapshot { preferences: AccountUiPreferences; etag: string }
export interface AccountPreferencesApi {
  /** With `ifNoneMatch` (the etag of the document already held), `'unchanged'`
   *  when the server answers 304: that document is still current. */
  load(ifNoneMatch?: string): Promise<Snapshot | 'unchanged'>;
  /** `keepalive` lets the PUT outlive the page (sent from `pagehide`). */
  save(preferences: AccountUiPreferences, etag: string, options?: { keepalive?: boolean }): Promise<Snapshot>;
}
/** A write the page was sending when it went away: the edited fields and the
 *  etag they were based on, so the next start can tell whether the server has
 *  moved on since. */
export interface PendingAccountWrite { patch: AccountUiPreferences; base: string }
const parsePending = (raw: unknown): PendingAccountWrite | null => {
  const p = raw as Partial<PendingAccountWrite> | null;
  return p && typeof p.base === 'string' && p.patch && typeof p.patch === 'object' && !Array.isArray(p.patch) ? { patch: p.patch, base: p.base } : null;
};
/** Per verified storage realm, like the appearance mark; no realm, nothing kept. */
export function accountPendingStore(account: PreferenceAccount): PendingWriteStore<PendingAccountWrite> {
  return pendingWrite(account.storageAuthority ? `mw.account-prefs:v1:${encodeURIComponent(account.storageAuthority)}` : '', parsePending);
}
export class PreferenceConflict extends Error {}
const endpoint = '/api/account/preferences';
async function snapshot(response: Response): Promise<Snapshot> {
  if (response.status === 412) throw new PreferenceConflict();
  if (!response.ok) throw new Error('Account preferences could not be synchronized');
  const body = await response.json() as {version?: number; preferences?: AccountUiPreferences};
  const etag = response.headers.get('etag');
  if (body.version !== 1 || !body.preferences || typeof body.preferences !== 'object' || Array.isArray(body.preferences) || !etag) throw new Error('Invalid preferences response');
  return {preferences: body.preferences, etag};
}
const api: AccountPreferencesApi = {
  async load(ifNoneMatch) {
    const response = await apiFetch(withBase(endpoint), {headers:{...storageAuthorityHeaders(), ...(ifNoneMatch ? {'if-none-match':ifNoneMatch} : {})}});
    if (ifNoneMatch && response.status === 304) return 'unchanged';
    return snapshot(response);
  },
  async save(preferences, etag, options) {
    // t82: a PUT of the whole document under If-Match: retried on a transient
    // failure; a replay after a lost answer meets 412 and the field merge below.
    return snapshot(await apiFetch(withBase(endpoint), {method:'PUT', ...(options?.keepalive === true ? {keepalive:true} : {recovery:{idempotent:true}}), headers:{...storageAuthorityHeaders(),'content-type':'application/json','if-match':etag}, body:JSON.stringify({version:1,preferences})}));
  },
};

/** Each response belongs to one authenticated generation. Local edits are
 * merged by field, so an acknowledgement cannot replace a newer local edit. */
export function createAccountPreferencesSync(transport: AccountPreferencesApi, publish: (value: AccountUiPreferences) => void, report: (status: string) => void, current: (account: PreferenceAccount) => boolean = preferenceAccountIsCurrent, pendingStore: (account: PreferenceAccount) => PendingWriteStore<PendingAccountWrite> = accountPendingStore, reportShown: (shown: boolean) => void = () => undefined) {
  let account: PreferenceAccount | null = null;
  let base: AccountUiPreferences = {};
  /** t120: the document last synced for this account, shown until this visit's
   *  request answers. Display only: `base` and `etag` stay empty, so nothing is
   *  saved against it. Dropped at the first answer. */
  let kept: AccountUiPreferences | null = null;
  let loaded = false;
  const shownBase = (): AccountUiPreferences => kept ?? base;
  let dirty: AccountUiPreferences = {};
  let etag: string | null = null;
  let serial = 0;
  let edits: Partial<Record<keyof AccountUiPreferences, number>> = {};
  let iconEdits: Record<string, {value: FolderIcon | null; serial: number}> = {};
  let tagEdits: Record<string, {value: AccountTag | null; serial: number}> = {};
  let folderLabelEdits: Record<string,{value:string[]|null;serial:number}>={};
  let busy = false;
  let refreshRequested = false;
  let refreshTimer:ReturnType<typeof setTimeout>|undefined;
  function drainRefresh(owner:PreferenceAccount):void {
    if(!refreshRequested)return;
    refreshRequested=false;
    // Let a conflict-handling flush leave its finally block before a queued
    // peer read starts, so that outer flush cannot clear the new read's mutex.
    clearTimeout(refreshTimer);
    refreshTimer=setTimeout(()=>{refreshTimer=undefined;if(active(owner))void refresh();},0);
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Set until the first load after bind: a write left by the previous page. */
  let left: PendingAccountWrite | null = null;
  /** The pending record this authenticated page wrote while going away. */
  let leaving: {base: string; serializedPatch: string} | null = null;
  const active = (value: PreferenceAccount): boolean => account === value && current(value);
  function rebaseIcons(): void {
    if (!Object.keys(iconEdits).length) { delete dirty.folderIcons; return; }
    const icons = {...shownBase().folderIcons};
    for (const [id, edit] of Object.entries(iconEdits)) { if (edit.value === null) delete icons[id]; else icons[id] = edit.value; }
    dirty.folderIcons = icons;
  }
  function rebaseTags():void {
    if(!Object.keys(tagEdits).length){if(edits.tags===undefined)delete dirty.tags;return;}
    const tags={...shownBase().tags};for(const [id,edit] of Object.entries(tagEdits)){if(edit.value===null)delete tags[id];else tags[id]=edit.value;}dirty.tags=tags;
  }
  function rebaseFolderLabels():void {
    if(!Object.keys(folderLabelEdits).length){delete dirty.folderLabels;return;}
    const labels={...shownBase().folderLabels};for(const [id,edit] of Object.entries(folderLabelEdits)){if(edit.value===null)delete labels[id];else labels[id]=edit.value;}dirty.folderLabels=labels;
  }
  const emit = (): void => { rebaseIcons();rebaseTags();rebaseFolderLabels(); publish({...shownBase(), ...dirty}); };
  function rememberLeaving(storage: PendingWriteStore<PendingAccountWrite>, value: PendingAccountWrite | null): void {
    leaving = value ? {base: value.base, serializedPatch: JSON.stringify(value.patch)} : null;
    storage.write(value);
  }
  function schedule(): void {
    clearTimeout(timer);
    timer = setTimeout(() => { timer = undefined; void flush(); }, 400);
  }
  async function refresh(): Promise<void> {
    const owner = account;
    if (!owner) return;
    if(busy){refreshRequested=true;return;}
    busy = true;
    try {
      // t135: a document already held is revalidated (304: still current).
      const answer = await transport.load(loaded && etag ? etag : undefined);
      if (!active(owner)) return;
      if (answer !== 'unchanged') { base = normalizeAccountUiPreferences(answer.preferences); etag = answer.etag; }
      kept = null; loaded = true; emit();
      reportShown(true);
      report(Object.keys(dirty).length ? 'saving' : 'synced');
    } catch { if (active(owner)) report('error'); }
    finally { if (active(owner)) { busy = false; if (Object.keys(dirty).length && etag) schedule(); drainRefresh(owner); } }
    // The write the previous page was sending as it went away: send it again,
    // unless the server has moved on (that write landed, or another device
    // wrote since) or this page has edits of its own already.
    const replay = left;
    if (replay && active(owner) && etag) {
      left = null; pendingStore(owner).write(null);
      if (replay.base === etag && !Object.keys(dirty).length) { api.update(replay.patch); clearTimeout(timer); timer = undefined; await flush(); }
    }
  }
  async function flush(keepalive = false): Promise<void> {
    const owner = account;
    if (!owner || busy || !Object.keys(dirty).length) return;
    if (!etag) { await refresh(); return; }
    busy = true;
    let reschedule = false;
    const sentEdits = {...edits};
    const sentIcons = {...iconEdits};
    const sentTags = {...tagEdits};
    const sentFolderLabels={...folderLabelEdits};
    const sent = {...base, ...dirty};
    const sentEtag = etag;
    report('saving');
    try {
      const saved = await transport.save(sent, sentEtag, keepalive ? { keepalive: true } : undefined);
      if (!active(owner)) return;
      base = normalizeAccountUiPreferences(saved.preferences); etag = saved.etag;
      for (const key of Object.keys(sentEdits) as (keyof AccountUiPreferences)[]) {
        if (edits[key] === sentEdits[key]) { delete dirty[key]; delete edits[key]; }
      }
      for (const [id, edit] of Object.entries(sentIcons)) {
        if (iconEdits[id]?.serial === edit.serial) delete iconEdits[id];
      }
      for(const [id,edit] of Object.entries(sentTags)){if(tagEdits[id]?.serial===edit.serial)delete tagEdits[id];}
      for(const [id,edit] of Object.entries(sentFolderLabels)){if(folderLabelEdits[id]?.serial===edit.serial)delete folderLabelEdits[id];}
      emit();
      if (!active(owner)) return;
      const hasDirty = Object.keys(dirty).length > 0;
      if (leaving) {
        const storage = pendingStore(owner);
        const stored = storage.read();
        // Another page may have taken over this slot in the meantime.
        if (stored?.base !== leaving.base || JSON.stringify(stored.patch) !== leaving.serializedPatch) {
          leaving = null;
        } else if (!hasDirty || leaving.base === sentEtag) {
          // A predecessor acknowledged during pagehide moved the server's
          // ETag. Replay only the surviving edits against that new baseline.
          rememberLeaving(storage, hasDirty ? {patch: {...dirty}, base: saved.etag} : null);
        }
      }
      report(hasDirty ? 'saving' : 'synced');
      reschedule = true;
    } catch (error) {
      if (!active(owner)) return;
      if (error instanceof PreferenceConflict) {
        etag = null;
        // Reload the other device's fields, retaining only our actual local edits.
        busy = false;
        await refresh();
      } else report('error');
    } finally {
      if (active(owner)) { busy = false; if (reschedule && Object.keys(dirty).length && etag) schedule(); drainRefresh(owner); }
    }
  }
  // An edit made less than 400 ms before a reload or a closed tab would be lost
  // with the timer: send it at once with keepalive and keep it for the next
  // start too (the shared unload helper, as for appearance prefs).
  function flushOnHide(): void {
    const owner = account;
    if (!owner || !active(owner) || !Object.keys(dirty).length || !etag) return;
    rememberLeaving(pendingStore(owner), {patch: {...dirty}, base: etag});
    if (timer === undefined || busy) return;
    clearTimeout(timer); timer = undefined;
    void flush(true);
  }
  let stopHide: (() => void) | null = null;
  const api = {
    bind(next: PreferenceAccount | null): void {
      clearTimeout(timer); timer = undefined;
      clearTimeout(refreshTimer);refreshTimer=undefined;
      stopHide?.(); stopHide = next ? onPageHide(flushOnHide) : null;
      left = next ? pendingStore(next).read() : null;
      leaving = null;
      account = next; base = {}; kept = null; loaded = false; dirty = {}; edits = {}; iconEdits = {}; tagEdits = {}; folderLabelEdits={}; etag = null; busy = false; refreshRequested=false;
      emit(); reportShown(false); report(next ? 'loading' : 'idle');
      if (next) void refresh();
    },
    /** Show `document` (the last synced one, kept by the caller for exactly this
     *  owner) until the request started by `bind` answers. Refused for another
     *  owner, after an answer, and for anything that is not a plain object. */
    showKept(owner: PreferenceAccount, document: AccountUiPreferences): boolean {
      if (account === null || !active(account) || loaded || owner.id !== account.id || owner.generation !== account.generation || owner.storageAuthority !== account.storageAuthority) return false;
      if (!document || typeof document !== 'object' || Array.isArray(document)) return false;
      kept = normalizeAccountUiPreferences(structuredClone(document)); emit(); reportShown(true);
      return true;
    },
    update(patch: AccountUiPreferences): void {
      patch=normalizeAccountUiPreferences(patch);
      if (!account || !active(account)) return;
      if (patch.folderIcons) {
        const previous = dirty.folderIcons ?? shownBase().folderIcons ?? {};
        for (const id of new Set([...Object.keys(previous), ...Object.keys(patch.folderIcons)])) {
          if (previous[id] !== patch.folderIcons[id]) iconEdits[id] = {value: patch.folderIcons[id] ?? null, serial: ++serial};
        }
      }
      if(patch.tags){
        const previous=dirty.tags??shownBase().tags??{};
        for(const id of new Set([...Object.keys(previous),...Object.keys(patch.tags)])){
          if(JSON.stringify(previous[id])!==JSON.stringify(patch.tags[id]))tagEdits[id]={value:patch.tags[id]??null,serial:++serial};
        }
        if(shownBase().tags===undefined)edits.tags=++serial;
      }
      if(patch.folderLabels){const previous=dirty.folderLabels??shownBase().folderLabels??{};for(const id of new Set([...Object.keys(previous),...Object.keys(patch.folderLabels)])){if(JSON.stringify(previous[id])!==JSON.stringify(patch.folderLabels[id]))folderLabelEdits[id]={value:patch.folderLabels[id]??null,serial:++serial};}}
      for (const key of Object.keys(patch) as (keyof AccountUiPreferences)[]) if (key !== 'folderIcons'&&key!=='tags'&&key!=='folderLabels') edits[key] = ++serial;
      dirty = {...dirty, ...patch}; report('saving'); emit(); schedule();
    },
    refresh, flush,
    dispose(): void { api.bind(null); },
  };
  return api;
}

const [preferences, setPreferences] = createSignal<AccountUiPreferences>({});
const [status, setStatus] = createSignal('idle');
const [shown, setShown] = createSignal(false);
/** t120: true when the displayed preferences are this account's own: either this
 *  visit's answer, or the kept copy of its last synced document. False while
 *  only the empty default is displayed. */
export const accountUiPreferencesShown = shown;
export const accountUiPreferences = preferences;
export const accountUiPreferenceStatus = status;
let controller: ReturnType<typeof createAccountPreferencesSync> | undefined;
let stop: (() => void) | undefined;
let activeTransport:AccountPreferencesApi=api;
export function startAccountUiPreferences(transport:AccountPreferencesApi=api): () => void {
  if (stop) return stop;
  activeTransport=transport;
  // t120: each synced document is reported to the sidebar snapshot, which keeps
  // a copy and hands it back through `showKept` on the next visit or switch.
  const report = (next: string): void => {
    setStatus(next);
    const owner = preferenceAccount();
    if (next === 'synced' && owner) reportSyncedPreferences(owner, preferences());
  };
  const sync = createAccountPreferencesSync(transport, value=>setPreferences(previous=>JSON.stringify(previous)===JSON.stringify(value)?previous:value), report, undefined, undefined, setShown);
  controller = sync;
  providePreferencesDisplay((owner, document) => sync.showKept(owner, document));
  const unsubscribe = observePreferenceAccount(account => sync.bind(account));
  // Changes arrive as pushed `Settings` signals while the stream is up (store.ts), and the
  // stream's reconnect runs one catch-up read, so the timer only covers a stream that is not up.
  const interval = setInterval(() => { if (preferenceAccount() && document.visibilityState === 'visible' && !pushStreamUp()) void sync.refresh(); }, 30_000);
  stop = () => { unsubscribe(); clearInterval(interval); providePreferencesDisplay(undefined); sync.dispose(); controller = undefined; activeTransport=api; stop = undefined; };
  return stop;
}
export function setAccountUiPreferences(patch: AccountUiPreferences): void { controller?.update(patch); }
export async function refreshAccountUiPreferences():Promise<void>{await controller?.refresh();}
export async function retryAccountUiPreferences():Promise<void>{await controller?.flush();}

/** Validate an imported patch on the server before it enters the optimistic queue.
 * A rejected import must not leave an invalid dirty field blocking later saves. */
export async function importAccountUiPreferences(patch:Partial<AccountUiPreferences>,owner:PreferenceAccount):Promise<void> {
  const current=()=>preferenceAccountIsCurrent(owner);
  if(!controller||!current())throw new Error('Preference account changed');
  await controller.flush();
  if(!current())throw new Error('Preference account changed');
  const transport=activeTransport;
  const latest=await transport.load();
  if(!current())throw new Error('Preference account changed');
  if(latest==='unchanged')throw new Error('Preference refresh failed');
  const saved=await transport.save({...latest.preferences,...patch},latest.etag);
  const matches=()=>Object.keys(patch).every(key=>JSON.stringify(accountUiPreferences()[key as keyof AccountUiPreferences])===JSON.stringify(saved.preferences[key as keyof AccountUiPreferences]));
  for(let attempt=0;attempt<40&&current();attempt++) {
    await controller.refresh();
    if(accountUiPreferenceStatus()==='synced'&&matches())return;
    if(accountUiPreferenceStatus()==='error')break;
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  throw new Error('Preference refresh failed');
}
