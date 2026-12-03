import {AssistantConfigurationsEditor} from '../../modules/assist/AssistantConfigurationsEditor.tsx';
import {BUILTIN_ASSISTANT_CONFIGURATIONS,validAssistantConfigurations,type AssistantConfiguration} from '../../modules/assist/assistantConfigurations.ts';
import {UsagePanel} from '../../modules/assist/UsagePanel.tsx';
import {SettingsSubtabs} from './SettingsSubtabs.tsx';
import {useApp} from '../../state/context.ts';
import {For,Show,createSignal,type JSX} from 'solid-js';
import {t} from '../../i18n';
import {useSetting} from './useSetting.ts';
import {SettingsCard} from './layout/SettingsCard.tsx';
import {SettingRow} from './layout/SettingRow.tsx';
import {ASSISTANT_CARD,ASSISTANT_SETTING_FIELDS as fields} from './layout/mailFeatureSpecs.ts';
export {ASSISTANT_CARD} from './layout/mailFeatureSpecs.ts';
import {ASSIST_DEFAULTS,assistPolicy,automaticTranslationEnabled,validArchiveRules,validTriggers,type ArchiveRule,type AssistTrigger} from '../../modules/assist/policy.ts';
import {ArchiveRulesEditor,TriggerEditor} from '../../modules/assist/RuleEditors.tsx';
import * as css from './styles.css.ts';
function Preference(props:{name:typeof fields[number]}):JSX.Element{
 const app=useApp();
 const fallback=ASSIST_DEFAULTS[props.name],id=`assistant-${props.name}`;
 const handle=useSetting<string|number|boolean>(`assistant.${props.name}`,fallback,(value):value is string|number|boolean=>typeof value===typeof fallback);
 const disabled=()=>!handle.entry()||handle.locked()||handle.saving()||props.name==='skipConfirmations'&&!assistPolicy().allowBypass||props.name==='allowDelete'&&!assistPolicy().allowDestructive;
 const bounds=()=>props.name==='agentGoalMaxTurns'?[1,100]:props.name==='agentGoalMaxRetries'?[0,3]:props.name==='agentGoalRetentionDays'?[1,3650]:props.name==='historyLimit'?[0,30]:props.name==='chatHistoryDays'?[1,3650]:props.name==='contextLimit'?[1,50]:[1,20];
 return <SettingRow stacked={typeof fallback==='string'} controlId={id} label={t(`assist-setting-${props.name}`)} help={t(`assist-setting-${props.name}-help`)} handle={handle}>{description=><>
  <Show when={typeof fallback==='boolean'}><input id={id} type="checkbox" checked={props.name==='autoTranslateMessages'?automaticTranslationEnabled(handle.entry()):handle.value()===true} disabled={disabled()} aria-describedby={description()} onChange={e=>void handle.set(e.currentTarget.checked).then(saved=>{if(saved&&props.name==='enabled')void app.assist?.loadConfig();})}/></Show>
  <Show when={typeof fallback==='string'}><textarea id={id} class={css.input} rows={4} maxLength={8000} value={String(handle.value())} disabled={disabled()} aria-describedby={description()} onChange={e=>void handle.set(e.currentTarget.value)}/></Show>
  <Show when={typeof fallback==='number'}><input id={id} class={css.input} type="number" min={bounds()[0]} max={bounds()[1]} value={Number(handle.value())} disabled={disabled()} aria-describedby={description()} onChange={e=>void handle.set(e.currentTarget.valueAsNumber)}/></Show>
 </>}</SettingRow>;
}
function Rules(props:{triggers?:boolean}):JSX.Element{
 const key=props.triggers?'triggers':'archiveRules',id=`assistant-${key}`;
 const handle=useSetting<ArchiveRule[]|AssistTrigger[]>(`assistant.${key}`,[],(value):value is ArchiveRule[]|AssistTrigger[]=>props.triggers?validTriggers(value):validArchiveRules(value));
 const [draft,setDraft]=createSignal<ArchiveRule[]|AssistTrigger[]|null>(null);
 const value=()=>draft()??handle.value();
 const disabled=()=>!handle.entry()||handle.locked()||handle.saving();
 return <SettingRow stacked controlId={id} label={t(`assist-setting-${key}`)} help={t(`assist-setting-${key}-help`)} handle={handle}>{description=><div id={id} aria-describedby={description()}>
  <Show when={props.triggers} fallback={<ArchiveRulesEditor value={value() as ArchiveRule[]} onChange={setDraft} disabled={disabled()}/>}><TriggerEditor value={value() as AssistTrigger[]} onChange={setDraft} disabled={disabled()}/></Show>
  <button type="button" class={css.button} disabled={disabled()||!draft()||!(props.triggers?validTriggers(value()):validArchiveRules(value()))} onClick={()=>void handle.set(value()).then(saved=>{if(saved)setDraft(null);})}>{t('assist-save-rules')}</button>
 </div>}</SettingRow>;
}
function Configurations():JSX.Element{
 const configurations=useSetting<AssistantConfiguration[]>('assistant.configurations',[],validAssistantConfigurations),active=useSetting<string>('assistant.activeConfiguration','preset:triage',(value):value is string=>typeof value==='string'&&value.length<=128);
 const rows=()=>[...BUILTIN_ASSISTANT_CONFIGURATIONS,...configurations.value()];
 return <>
 <SettingRow controlId="assistant-activeConfiguration" label={t('assist-setting-activeConfiguration')} help={t('assist-setting-activeConfiguration-help')} handle={active}>{description=><select id="assistant-activeConfiguration" class={css.select} value={active.value()} disabled={!active.entry()||active.locked()||active.saving()} aria-describedby={description()} onChange={event=>void active.set(event.currentTarget.value)}><For each={rows()}>{row=><option value={row.id}>{row.id.startsWith('preset:')?t(`assist-config-preset-${row.id.slice(7)}`):row.name}</option>}</For></select>}</SettingRow>
 <SettingRow stacked controlId="assistant-configurations" label={t('assist-setting-configurations')} help={t('assist-setting-configurations-help')} handle={configurations}>{description=><div id="assistant-configurations" aria-describedby={description()}><AssistantConfigurationsEditor hideActive value={configurations.value()} active={active.value()} activeDisabled={!active.entry()||active.locked()||active.saving()} disabled={!configurations.entry()||configurations.locked()||configurations.saving()} onChange={rows=>void configurations.set(rows)} onActiveChange={id=>void active.set(id)}/></div>}</SettingRow>
 </>;
}
export function AssistantPreferences():JSX.Element{
 const card=(id:string,title:string,names:readonly typeof fields[number][],extra?:JSX.Element)=><SettingsCard id={id} title={t(title)}><For each={names}>{name=><Preference name={name}/>}</For>{extra}</SettingsCard>;
 const tab=(id:string,label:string,cardId:string,names:readonly typeof fields[number][],extra?:JSX.Element,extraRows:readonly string[]=[])=>({id,label,cards:[cardId],rows:[...names,...extraRows].map(name=>`assistant-${name}`),content:card(cardId,label,names,extra)});
 return <div id={ASSISTANT_CARD.id}><SettingsSubtabs section="assistant" label="assist-settings-title" tabs={[
 tab('configurations','assist-config-title','assistant-configuration-card',[],<Configurations/>,['configurations','activeConfiguration']),
 tab('general','assist-tab-general','assistant-general',['enabled','autoTranslateMessages','instructions','streaming','allowDictation','allowFloating','chatHistory','chatHistoryDays','maxChatTabs','includeMessageContext','contextLimit','historyLimit']),
 tab('permissions','assist-tab-permissions','assistant-permissions',['allowSearch','allowReadBody','allowDraft','allowOutbox','allowArchive','allowOrganize','allowDelete','allowUnsubscribe','allowSettings','allowIndexing','allowTriggers']),
 tab('agent','assist-agent-settings-title','assistant-agent',['agentMode','agentGoals','agentPersistence','activitySummaries','allowTaskTools','agentMaxSteps','agentGoalMaxTurns','agentGoalMaxRetries','agentGoalRetentionDays','skipConfirmations'],<p class={css.meta}>{t(assistPolicy().allowBypass?'assist-agent-admin-allows-bypass':'assist-agent-admin-forbids-bypass')} {t(assistPolicy().allowDestructive?'assist-agent-admin-allows-destructive':'assist-agent-admin-forbids-destructive')}</p>),
 tab('archive','assist-tab-archive','assistant-archive',['archiveInstructions'],<Rules/>,['archiveRules']),
 tab('triggers','assist-setting-triggers','assistant-triggers-card',[],<Rules triggers/>,['triggers']),
 {id:'usage',label:'assist-usage-title',cards:['assistant-usage'],content:<UsagePanel/>},
 ]}/></div>;
}
