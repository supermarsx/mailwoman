import { uuidv7 } from '../../platform/uuid.ts';
import {For,type JSX} from 'solid-js';
import {t,loadCatalog} from '../../i18n';
void loadCatalog('assist');
import type {ArchiveRule,AssistTrigger} from './policy.ts';
import * as css from './styles.css.ts';

export function ArchiveRulesEditor(props:{value:ArchiveRule[];onChange:(rows:ArchiveRule[])=>void;disabled?:boolean}):JSX.Element{
 const change=(id:string,patch:Partial<ArchiveRule>)=>props.onChange(props.value.map(row=>row.id===id?{...row,...patch}:row));
 return <div class={css.field}><For each={props.value}>{row=><fieldset disabled={props.disabled} class={css.proposal}>
  <legend>{t('assist-archive-rule')}</legend><label><input type="checkbox" checked={row.enabled} onChange={e=>change(row.id,{enabled:e.currentTarget.checked})}/>{t('assist-rule-enabled')}</label>
  <label class={css.field}>{t('assist-rule-match')}<select class={css.input} value={row.match} onChange={e=>change(row.id,{match:e.currentTarget.value as ArchiveRule['match']})}><For each={['all','sender','domain']}>{value=><option value={value}>{t(`assist-match-${value}`)}</option>}</For></select></label>
  <label class={css.field}>{t('assist-rule-pattern')}<input class={css.input} disabled={row.match==='all'} maxLength={254} value={row.pattern} onInput={e=>change(row.id,{pattern:e.currentTarget.value})}/></label>
  <label class={css.field}>{t('assist-rule-prompt')}<textarea class={css.input} rows={3} maxLength={4000} value={row.prompt} onInput={e=>change(row.id,{prompt:e.currentTarget.value})}/></label>
  <button type="button" class={css.ghost} onClick={()=>props.onChange(props.value.filter(r=>r.id!==row.id))}>{t('assist-remove-rule')}</button>
 </fieldset>}</For><button type="button" class={css.ghost} disabled={props.disabled||props.value.length>=32} onClick={()=>props.onChange([...props.value,{id:uuidv7(),enabled:false,match:'all',pattern:'',prompt:t('assist-rule-default-prompt')}])}>{t('assist-add-archive-rule')}</button></div>;
}
export function TriggerEditor(props:{value:AssistTrigger[];onChange:(rows:AssistTrigger[])=>void;disabled?:boolean}):JSX.Element{
 const change=(id:string,patch:Partial<AssistTrigger>)=>props.onChange(props.value.map(row=>row.id===id?{...row,...patch}:row));
 return <div class={css.field}><For each={props.value}>{row=><fieldset disabled={props.disabled} class={css.proposal}>
  <legend>{row.name}</legend><label><input type="checkbox" checked={row.enabled} onChange={e=>change(row.id,{enabled:e.currentTarget.checked})}/>{t('assist-rule-enabled')}</label>
  <label class={css.field}>{t('assist-trigger-name')}<input class={css.input} maxLength={80} value={row.name} onInput={e=>change(row.id,{name:e.currentTarget.value})}/></label>
  <label class={css.field}>{t('assist-trigger-event')}<select class={css.input} value={row.event} onChange={e=>change(row.id,{event:e.currentTarget.value as AssistTrigger['event']})}><option value="manual">{t('assist-trigger-manual')}</option><option value="incoming">{t('assist-trigger-incoming')}</option></select></label>
  <label class={css.field}>{t('assist-rule-prompt')}<textarea class={css.input} rows={3} maxLength={4000} value={row.prompt} onInput={e=>change(row.id,{prompt:e.currentTarget.value})}/></label>
  <label class={css.field}>{t('assist-trigger-cooldown')}<input class={css.input} type="number" min={1} max={10080} value={row.cooldownMinutes} onChange={e=>change(row.id,{cooldownMinutes:e.currentTarget.valueAsNumber})}/></label>
  <button type="button" class={css.ghost} onClick={()=>props.onChange(props.value.filter(r=>r.id!==row.id))}>{t('assist-remove-rule')}</button>
 </fieldset>}</For><button type="button" class={css.ghost} disabled={props.disabled||props.value.length>=20} onClick={()=>props.onChange([...props.value,{id:uuidv7(),enabled:false,name:t('assist-trigger-default-name'),event:'manual',prompt:t('assist-trigger-default-prompt'),cooldownMinutes:30}])}>{t('assist-add-trigger')}</button></div>;
}
