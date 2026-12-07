import { uuidv7 } from '../../platform/uuid.ts';
import {For,Show,createMemo,createSignal,type JSX} from 'solid-js';
import {t,loadCatalog} from '../../i18n';
void loadCatalog('assist');
import {ASSIST_TOOLS} from './policy.ts';
import {toolLabel} from './ActionReview.tsx';
import {ASSISTANT_MODES,ASSISTANT_PERSONALITIES,BUILTIN_ASSISTANT_CONFIGURATIONS,effectiveAssistantConfiguration,validAssistantConfigurations,type AssistantConfiguration,type AssistantConfirmation} from './assistantConfigurations.ts';
import * as css from './styles.css.ts';
export interface AssistantConfigurationsEditorProps {
 value:readonly AssistantConfiguration[];active:string;profiles?:readonly {id:string;name:string}[];disabled?:boolean;activeDisabled?:boolean;hideActive?:boolean;showProviderReference?:boolean;
 onChange:(value:AssistantConfiguration[])=>void;onActiveChange:(id:string)=>void;
}
const toolGroups=[
 {label:'assist-config-tools-mail',prefixes:['mail','drafts','outbox']},
 {label:'assist-config-tools-folders',prefixes:['folders','selection']},
 {label:'assist-config-tools-preferences',prefixes:['settings','index']},
 {label:'assist-config-tools-tasks',prefixes:['todo','goal','triggers']},
].map(group=>({...group,tools:ASSIST_TOOLS.filter(tool=>group.prefixes.some(prefix=>tool.startsWith(`${prefix}.`)))}));
export function AssistantConfigurationsEditor(props:AssistantConfigurationsEditorProps):JSX.Element{
 const [selected,setSelected]=createSignal(props.active);
 const configurations=createMemo(()=>[...BUILTIN_ASSISTANT_CONFIGURATIONS,...props.value]);
 const current=createMemo(()=>configurations().find(row=>row.id===selected())??effectiveAssistantConfiguration(props.value,props.active));
 const custom=()=>props.value.some(row=>row.id===current().id);
 const disabled=()=>props.disabled||!custom();
 const label=(row:AssistantConfiguration)=>row.id.startsWith('preset:')?t(`assist-config-preset-${row.id.slice(7)}`):row.name;
 function update(change:Partial<AssistantConfiguration>):void{
  if(disabled())return;
  const next=props.value.map(row=>row.id===current().id?{...row,...change}:row);
  if(validAssistantConfigurations(next))props.onChange(next);
 }
 function copy():void{
  if(props.disabled||props.value.length>=20)return;
  const row={...structuredClone(current()),id:`custom:${uuidv7()}`,name:t('assist-config-copy-name',{name:label(current())}).slice(0,80)};
  props.onChange([...props.value,row]);setSelected(row.id);
 }
 function remove():void{
  if(disabled()||props.active===current().id&&props.activeDisabled)return;
  const id=current().id;if(props.active===id)props.onActiveChange('preset:triage');
  props.onChange(props.value.filter(row=>row.id!==id));setSelected('preset:triage');
 }
 return <div class={css.field}>
  <p class={css.meta}>{t('assist-config-help')}</p>
  <Show when={!props.hideActive}><label class={css.field}>{t('assist-config-active')}<select class={css.input} value={props.active} disabled={props.activeDisabled} onChange={event=>{if(!props.activeDisabled)props.onActiveChange(event.currentTarget.value);}}><For each={configurations()}>{row=><option value={row.id}>{label(row)}</option>}</For></select></label></Show>
  <label class={css.field}>{t('assist-config-edit')}<select class={css.input} value={current().id} onChange={event=>setSelected(event.currentTarget.value)}><For each={configurations()}>{row=><option value={row.id}>{label(row)}</option>}</For></select></label>
  <div class={css.toolbar}><button type="button" class={css.ghost} disabled={props.disabled||props.value.length>=20} onClick={copy}>{t('assist-config-copy')}</button><button type="button" class={css.ghost} disabled={disabled()||props.active===current().id&&props.activeDisabled} onClick={remove}>{t('assist-config-delete')}</button></div>
  <Show when={!custom()}><p class={css.meta}>{t('assist-config-preset-help')}</p></Show>
  <label class={css.field}>{t('assist-config-name')}<input class={css.input} value={current().name} maxLength={80} disabled={disabled()} onChange={event=>update({name:event.currentTarget.value})}/></label>
  <label class={css.field}>{t('assist-config-mode')}<select class={css.input} value={current().mode} disabled={disabled()} onChange={event=>update({mode:event.currentTarget.value as AssistantConfiguration['mode']})}><For each={ASSISTANT_MODES}>{mode=><option value={mode}>{t(`assist-config-mode-${mode}`)}</option>}</For></select></label>
  <label class={css.field}>{t('assist-config-personality')}<select class={css.input} value={current().personality} disabled={disabled()} onChange={event=>update({personality:event.currentTarget.value as AssistantConfiguration['personality']})}><For each={ASSISTANT_PERSONALITIES}>{personality=><option value={personality}>{t(`assist-config-personality-${personality}`)}</option>}</For></select></label>
  <label class={css.field}>{t('assist-config-instructions')}<textarea class={css.input} rows={4} value={current().instructions} maxLength={8000} disabled={disabled()} onChange={event=>update({instructions:event.currentTarget.value})}/></label>
  <Show when={props.showProviderReference}>
   <label class={css.field}>{t('assist-config-profile')}<input class={css.input} value={current().providerProfileId} maxLength={128} disabled={disabled()} onChange={event=>update({providerProfileId:event.currentTarget.value.trim()})}/></label>
   <p class={css.meta}>{t('assist-config-profile-help')} <Show when={current().providerProfileId}>{props.profiles?.find(row=>row.id===current().providerProfileId)?.name??t('assist-config-profile-unresolved')}</Show></p>
  </Show>
  <label class={css.field}>{t('assist-config-confirmation')}<select class={css.input} value={current().confirmation} disabled={disabled()} onChange={event=>update({confirmation:event.currentTarget.value as AssistantConfirmation})}><option value="policy">{t('assist-config-confirm-policy')}</option><option value="always">{t('assist-config-confirm-always')}</option></select></label>
  <fieldset disabled={disabled()} class={css.field}><legend>{t('assist-config-tools')}</legend>
   <For each={toolGroups}>{group=><details class={css.section}><summary>{t(group.label)}</summary>
    <For each={group.tools}>{tool=><div class={css.row}>
     <label><input type="checkbox" checked={current().tools.includes(tool)} onChange={event=>update({tools:event.currentTarget.checked?[...current().tools,tool]:current().tools.filter(value=>value!==tool)})}/>{toolLabel(tool)}</label>
     <label>{t('assist-config-tool-confirmation')}<select class={css.input} disabled={!current().tools.includes(tool)} aria-label={t('assist-config-tool-confirmation-label',{tool:toolLabel(tool)})} value={current().toolConfirmations[tool]??'policy'} onChange={event=>update({toolConfirmations:{...current().toolConfirmations,[tool]:event.currentTarget.value as AssistantConfirmation}})}><option value="policy">{t('assist-config-confirm-policy')}</option><option value="always">{t('assist-config-confirm-always')}</option></select></label>
    </div>}</For>
   </details>}</For>
  </fieldset>
 </div>;
}
