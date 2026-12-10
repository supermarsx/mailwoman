import {createSignal} from 'solid-js';
import {observePreferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import {settings,type SettingEntry} from '../api/settings.ts';
import type {AccountUiPreferences} from '../api/accountPreferences.ts';
import type {PreferenceFolder} from '../screens/Settings/folderPreferenceModel.ts';
import {effectiveOverride,OVERRIDE_DEFS} from './properties/folderOverrides.ts';
import {allowedOverrides,type OverrideKey} from './properties/policy.ts';

type Folder=PreferenceFolder&{totalEmails?:number;unreadEmails?:number};
type Read=(key:string)=>SettingEntry|undefined;
type ReadCounts=(id:string)=>Pick<Folder,'totalEmails'|'unreadEmails'>|undefined;

const NEW_FOLDER_GRACE_MS = 30_000;
const [recentFolders, setRecentFolders] = createSignal<ReadonlySet<string>>(new Set());
const graceTimers = new Map<string, ReturnType<typeof setTimeout>>();
observePreferenceAccount(() => {
  for (const timer of graceTimers.values()) clearTimeout(timer);
  graceTimers.clear();
  setRecentFolders(new Set<string>());
});

/** Register the acknowledged folder before the next mailbox list is published. */
export function keepNewFolderVisible(id: string): void {
  clearTimeout(graceTimers.get(id));
  setRecentFolders(ids => new Set(ids).add(id));
  graceTimers.set(id, setTimeout(() => {
    graceTimers.delete(id);
    setRecentFolders(ids => {
      const remaining = new Set(ids);
      remaining.delete(id);
      return remaining;
    });
  }, NEW_FOLDER_GRACE_MS));
}

/** Apply only to navigation: management and move targets retain every folder.
 * Unknown counts and virtual searches stay reachable. A visible descendant
 * keeps its ancestors, including when its own override forces it to show. */
export function visibleSidebarFolders<T extends Folder>(folders:readonly T[],prefs:AccountUiPreferences,read:Read=key=>settings()[key],allowed:readonly OverrideKey[]=allowedOverrides(),observedCounts?:ReadCounts):T[]{
 const def=OVERRIDE_DEFS.find(item=>item.key==='hideWhenEmpty')!;
 const byId=new Map(folders.map(folder=>[folder.id,folder]));
 const shown=new Set<string>();
 const recent=recentFolders();
 for(const folder of folders){
  const hide=effectiveOverride(def,prefs.folderProps?.[folder.id],read,allowed).value===true;
  if(hide&&folder.role!=='inbox'&&folder.mailwomanSearchQuery===undefined&&!recent.has(folder.id)){
   const counts=observedCounts?.(folder.id)??folder;
   if(counts.totalEmails===0&&!(typeof counts.unreadEmails==='number'&&counts.unreadEmails>0))continue;
  }
  let current:T|undefined=folder;
  while(current&&!shown.has(current.id)){
   shown.add(current.id);current=current.parentId?byId.get(current.parentId):undefined;
  }
 }
 return folders.filter(folder=>shown.has(folder.id));
}
