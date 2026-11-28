import {For,type JSX} from 'solid-js';
import {BULK_ACTION_IDS,BULK_ACTION_LABELS,BULK_ACTION_ICONS,type BulkActionId} from '../state/bulkActionLayout.ts';
import {Icon} from './Icon.tsx';
import {t,loadCatalog} from '../i18n';
import * as compact from '../screens/Settings/readerActionPreferences.css.ts';
import * as css from '../screens/Settings/styles.css.ts';
void loadCatalog('selection-bar');void loadCatalog('mail');void loadCatalog('settings');void loadCatalog('reader-actions');void loadCatalog('properties');

/** Shared by personal settings and the administrator's default/lock editor. */
export function BulkActionLayoutEditor(props:{value:readonly string[];onChange:(value:string[])=>void;disabled?:boolean;idPrefix?:string}):JSX.Element{
 const placement=(id:BulkActionId)=>props.value.find(value=>value.endsWith(`:${id}`))?.split(':')[0]??'hidden';
 const rows=()=>[...props.value.map(value=>value.split(':')[1] as BulkActionId),...BULK_ACTION_IDS.filter(id=>placement(id)==='hidden')];
 function place(id:BulkActionId,value:string):void{if(!['quick','more','hidden'].includes(value))return;const next=props.value.filter(item=>!item.endsWith(`:${id}`));if(value!=='hidden')next.push(`${value}:${id}`);props.onChange(next);}
 function move(id:BulkActionId,delta:number):void{const next=[...props.value],index=next.findIndex(value=>value.endsWith(`:${id}`)),target=index+delta;if(index<0||target<0||target>=next.length)return;[next[index],next[target]]=[next[target]!,next[index]!];props.onChange(next);}
 return <div class={compact.list}><For each={rows()}>{id=><div class={compact.row} data-bulk-action={id}>
  <Icon name={BULK_ACTION_ICONS[id]}/><label class={compact.label} for={`${props.idPrefix??'bulk-action'}-${id}`}>{t(BULK_ACTION_LABELS[id])}</label>
  <select class={compact.select} id={`${props.idPrefix??'bulk-action'}-${id}`} value={placement(id)} disabled={props.disabled} onChange={event=>place(id,event.currentTarget.value)}>
   <option value="quick">{t('reader-actions-option-toolbar')}</option><option value="more">{t('reader-actions-option-menu')}</option><option value="hidden">{t('reader-actions-option-hidden')}</option>
  </select><span class={compact.order}>
   <button type="button" class={css.ghost} aria-label={t('settings-row-action-up',{name:t(BULK_ACTION_LABELS[id])})} disabled={props.disabled||placement(id)==='hidden'||props.value.findIndex(value=>value.endsWith(`:${id}`))===0} onClick={()=>move(id,-1)}><Icon name="chevronUp"/></button>
   <button type="button" class={css.ghost} aria-label={t('settings-row-action-down',{name:t(BULK_ACTION_LABELS[id])})} disabled={props.disabled||placement(id)==='hidden'||props.value.findIndex(value=>value.endsWith(`:${id}`))===props.value.length-1} onClick={()=>move(id,1)}><Icon name="chevronDown"/></button>
  </span>
 </div>}</For></div>;
}
