import {settings,type SettingEntry} from '../api/settings.ts';
import {smartArchivePolicy} from './smartArchive.ts';
import type {IconName} from '../components/Icon.tsx';

export const BULK_ACTION_LAYOUT_KEY='mail.bulkActions';
export const BULK_ACTION_IDS=['archive','smart-archive','delete','move','read','flag','spam','labels','forward','download','download-attachments','properties','all-archive','all-smart-archive','all-delete','all-download','all-read','all-unread','all-spam'] as const;
export type BulkActionId=typeof BULK_ACTION_IDS[number];
export type BulkPlacement='quick'|'more';
export const DEFAULT_BULK_ACTION_LAYOUT=['quick:archive','quick:delete','quick:move','quick:read','quick:flag','quick:spam','quick:labels','quick:forward','quick:download','quick:download-attachments','more:properties'];
export function isBulkActionLayout(value:unknown):value is string[]{
 if(!Array.isArray(value)||value.length>BULK_ACTION_IDS.length)return false;
 const seen=new Set<string>();
 return value.every(item=>{if(typeof item!=='string')return false;const [place,id,...rest]=item.split(':');if(rest.length||!['quick','more'].includes(place??'')||!BULK_ACTION_IDS.includes(id as BulkActionId)||seen.has(id!))return false;seen.add(id!);return true;});
}
/** Configuration can only arrange actions the owning view already allows. */
export function arrangeBulkActions<T extends {id:string}>(available:readonly T[],map:Record<string,Pick<SettingEntry,'value'|'source'>|undefined>=settings()):(T&{placement:BulkPlacement})[]{
 const entry=map[BULK_ACTION_LAYOUT_KEY],value=entry?.value,valid=isBulkActionLayout(value),custom=valid&&entry?.source!=='default';
 const layout=[...(valid?value:DEFAULT_BULK_ACTION_LAYOUT)];
 const policy=smartArchivePolicy(map);
 if(!custom&&policy.enabled&&!policy.replaceArchive&&!layout.some(value=>value.endsWith(':smart-archive')))layout.splice(layout.findIndex(value=>value.endsWith(':archive'))+1,0,'quick:smart-archive');
 const byId=new Map(available.map(action=>[action.id,action]));
 return layout.flatMap(value=>{const [place,id]=value.split(':');const action=byId.get(id!);if(!action||id==='smart-archive'&&(!policy.enabled||policy.replaceArchive)||id==='all-smart-archive'&&!policy.enabled)return [];return [{...action,placement:place as BulkPlacement}];});
}
export const BULK_ACTION_LABELS:Record<BulkActionId,string>={archive:'mail-archive','smart-archive':'mail-smart-archive',delete:'mail-delete',move:'selection-bar-move',read:'settings-bulk-action-read',flag:'mail-flag-message',spam:'mail-mark-spam',labels:'selection-bar-labels',forward:'mail-bulk-forward',download:'mail-bulk-download','download-attachments':'mail-bulk-download-attachments',properties:'props-menu-properties','all-archive':'mail-bulk-all-archive','all-smart-archive':'mail-bulk-all-smart-archive','all-delete':'mail-bulk-all-delete','all-download':'mail-bulk-all-download','all-read':'mail-bulk-all-read','all-unread':'mail-bulk-all-unread','all-spam':'mail-bulk-all-spam'};
export const BULK_ACTION_ICONS:Record<BulkActionId,IconName>={archive:'archive','smart-archive':'smartArchive',delete:'delete',move:'moveTo',read:'mailRead',flag:'flag',spam:'spam',labels:'tag',forward:'forward',download:'download','download-attachments':'downloadZip',properties:'info','all-archive':'archive','all-smart-archive':'smartArchive','all-delete':'delete','all-download':'download','all-read':'mailRead','all-unread':'mail','all-spam':'spam'};
