import {createMemo,Show,type JSX} from 'solid-js';
import {settings} from '../api/settings.ts';
import {folderCountMode,folderCountScope,showsFolderCount} from '../api/countBadges.ts';
import {t} from '../i18n';
import {accountUiPreferences} from '../api/accountPreferences.ts';
import {appliedOverride} from './properties/folderOverrides.ts';
export type BadgeFolder={id?:string;role?:string|null;unreadEmails:number;totalEmails:number};
/** What the badge shows, in words: follows the count mode (what the number is), the role (Drafts counts messages, not unread) and the compact size. */
export function folderBadgeTip(folder:BadgeFolder,mode:string,compact:boolean):string {
 const args={unread:folder.unreadEmails,total:folder.totalEmails};
 const what=folder.role==='drafts'&&(mode==='total'||mode==='both')?t('mail-badge-drafts',args):mode==='total'?t('mail-badge-total',args):mode==='both'?t('mail-badge-both',args):t('mail-badge-unread',args);
 return compact&&folder.role!=='inbox'?`${what}. ${t('mail-badge-compact-hint')}`:what;
}
export function FolderCountBadge(props:{folder:BadgeFolder}):JSX.Element {
 return createFolderCountBadge(()=>props.folder).element;
}

/** Share the effective badge description with the sidebar button. */
export function createFolderCountBadge(folder:()=>BadgeFolder){
 // The folder's own override (Properties > Overrides) beats the setting, unless an administrator locked it.
 const own=<T,>(key:'counters'|'compactBadge'|'badgeColour'):T|undefined=>{
  const id=folder().id;
  if(!id)return undefined;
  const props=accountUiPreferences().folderProps;
  return props?.[id]?.[key]===undefined?undefined:appliedOverride(key,id,props) as T|undefined;
 };
 const mode=()=>own<'none'|'unread'|'total'|'both'>('counters')??folderCountMode();
 const compact=()=>own<boolean>('compactBadge')??settings()['mail.compactFolderBadges']?.value!==false;
 // Format once for all three accessibility and tooltip attributes. Keep
 // hidden badges out of Fluent's number and plural formatting paths.
 const visible=createMemo(()=>showsFolderCount(folder(),mode(),folderCountScope()));
 const tip=createMemo(()=>visible()?folderBadgeTip(folder(),mode(),compact()):undefined);
 const unreadOnly=()=>mode()==='unread'||mode()==='unreadIfAny';
 const element=<Show when={visible()}><span class="sidebar__badge" data-secondary={compact()&&folder().role!=='inbox'?'true':undefined} style={own<string>('badgeColour')?{'--badge-bg':own<string>('badgeColour')!,background:own<string>('badgeColour')!}:undefined} title={tip()} data-tooltip={tip()} aria-label={tip()}><Show when={unreadOnly()||mode()==='both'}>{folder().unreadEmails}</Show><Show when={mode()==='both'}><span class="sidebar__total"> / {folder().totalEmails}</span></Show><Show when={mode()==='total'}>{folder().totalEmails}</Show></span></Show>;
 // Match the exact digits and separator shown alongside the folder name.
 const label=(name:string):string=>{
  if(!visible())return name;
  const box=folder();
  return name+' '+(mode()==='both'?`${box.unreadEmails} / ${box.totalEmails}`:unreadOnly()?box.unreadEmails:box.totalEmails);
 };
 return {tip,element,label};
}
