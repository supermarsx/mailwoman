// Kept settings across reloads (t120 §2.8.1, §2.8.2): the wiring between the
// shared settings map and the verified-bootstrap record.
//
//   * right after an account is verified, its stored stale-safe settings are
//     shown until this visit's `/api/settings` answer arrives;
//   * every applied answer (and every write's answer) stores the stale-safe
//     part again, when the confirmed policy allows persistence;
//   * a confirmed policy that turns caching or list persistence off, and a
//     refused settings request (401, 403), delete the account's rows.
import type {PreferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import {observeSettingsOutcome,settings,settingsConfirmed,showKeptSettings} from '../api/settings.ts';
import {readMailCachePolicy} from '../state/mailCachePolicy.ts';
import {verifiedBootstrap,type VerifiedBootstrap} from './verifiedBootstrap.ts';

/**
 * Show the stored settings of the account that was just verified. Call after
 * `loadSettings()` has started for it; the copy is refused when the answer has
 * already arrived or the account changed during the read.
 */
export async function showStoredSettings(owner:PreferenceAccount,store:VerifiedBootstrap=verifiedBootstrap):Promise<boolean> {
 if(!owner.storageAuthority)return false;
 try{
  const record=await store.read(owner);
  if(!record||Object.keys(record.settings).length===0)return false;
  return showKeptSettings(owner,record.settings);
 }catch{return false;}
}

/** Keep, or delete, the stored rows as settings outcomes arrive. Returns the stop function. */
export function startKeptSettings(store:VerifiedBootstrap=verifiedBootstrap):()=>void {
 return observeSettingsOutcome(outcome=>{
  const owner=outcome.owner;
  if(!owner?.storageAuthority)return;
  // Every row of the account: settings, folder tree and Settings sections.
  const drop=():void=>{void store.clear(owner).catch(()=>undefined);};
  if(outcome.kind==='denied'){drop();return;}
  // A failed request says nothing about the policy: what is stored stays.
  if(outcome.kind!=='confirmed'||!settingsConfirmed())return;
  const policy=readMailCachePolicy();
  if(!policy.enabled||!policy.persistLists){drop();return;}
  if(!policy.mailboxes)void store.removeSidebar(owner).catch(()=>undefined);
  void store.writeSettings(owner,settings()).catch(()=>undefined);
 });
}
