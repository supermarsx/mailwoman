import {assistPolicy} from '../modules/assist/policy.ts';
import type {useApp} from '../state/context.ts';
import {SMART_ARCHIVE_STRATEGIES} from '../state/smartArchive.ts';
import {t} from '../i18n';
import type {ContextAction} from './ContextMenu.tsx';
export function smartArchiveAction(app:ReturnType<typeof useApp>,ids:string|string[]):ContextAction{
 return {id:'smart-archive',label:t('mail-smart-archive'),icon:'smartArchive',run:()=>{},children:[
  {id:'smart-archive:default',label:t('mail-smart-archive-default'),icon:'smartArchive',run:()=>app.smartArchiveMessage(ids)},
  ...SMART_ARCHIVE_STRATEGIES.filter(strategy=>strategy!=='ai-context'||app.assist?.can('assistant')&&assistPolicy().allowArchive).map(strategy=>({id:`smart-archive:${strategy}`,label:t(`mail-smart-archive-strategy-${strategy}`),icon:'smartArchive' as const,run:()=>app.smartArchiveMessage(ids,strategy)})),
 ]};
}
