import {settings} from '../api/settings.ts';
import type {ContextAction} from '../components/ContextMenu.tsx';
export const CONTEXT_MENU_KEY='ui.contextMenus';
export const CONTEXT_MENU_FAMILIES=['message','message-more','folder','folder-list','attachment','address','badge','sidebar','outbox','notes','tasks','task-lists','contacts','contact-books','contact-groups','calendars','events','dates','keys','files','workspace','reader-actions','linked-files','linked-consent','remote-images'] as const;
export type ContextMenuFamily=typeof CONTEXT_MENU_FAMILIES[number];
const families=new Set<string>(CONTEXT_MENU_FAMILIES);
export function validContextMenuLayout(value:unknown):value is string[]{
 if(!Array.isArray(value)||value.length>256)return false;const seen=new Set<string>();
 return value.every(entry=>{if(typeof entry!=='string'||entry.length>256)return false;const split=entry.indexOf(':'),mode=entry.slice(0,split),path=entry.slice(split+1),parts=path.split('/');if(split<0||!['show','hide'].includes(mode)||parts.length<2||parts.length>6||!families.has(parts[0]!)||parts.some(part=>!part||part.length>160||!/^[A-Za-z0-9_.%~-]+$/.test(part))||seen.has(path))return false;seen.add(path);return true;});
}
export const contextItemPath=(parent:string,id:string):string=>`${parent}/${encodeURIComponent(id)}`;
/** Preferences only remove or reorder actions supplied by the authorized caller.
 * No stored identifier can create an action, enable it or replace its callback. */
export function arrangeContextActions(actions:readonly ContextAction[],family:ContextMenuFamily,value:unknown=settings()[CONTEXT_MENU_KEY]?.value):ContextAction[]{
 if(!validContextMenuLayout(value)||value.length===0)return [...actions];
 const hidden=new Set(value.filter(entry=>entry.startsWith('hide:')).map(entry=>entry.slice(5)));
 const ranks=new Map(value.filter(entry=>entry.startsWith('show:')).map((entry,index)=>[entry.slice(5),index]));
 function visit(list:readonly ContextAction[],parent:string):ContextAction[]{
  const rows=list.flatMap((action,index)=>{const path=contextItemPath(parent,action.id);if(hidden.has(path))return [];
   const children=action.children?visit(action.children,path):undefined;if(action.children?.length&&!children?.length)return [];
   return [{action:{...action,...(children?{children}:{})},index,rank:ranks.get(path)??Number.MAX_SAFE_INTEGER}];});
  rows.sort((a,b)=>a.rank-b.rank||a.index-b.index);
  return rows.map(({action},index)=>index===0&&action.separatorBefore?{...action,separatorBefore:false}:action);
 }
 return visit(actions,family);
}
