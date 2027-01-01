import {RIBBON_SIDEBAR_FEATURES} from './layout/mailFeatureSpecs.ts';
import {messagePreviewLines} from '../../components/messagePreview.ts';
import {For, Show, onMount} from 'solid-js';
import {loadCatalog, t} from '../../i18n';
import {MESSAGE_LIST_GROUPS, MESSAGE_LIST_ORDERS} from '../../components/messageOrder.ts';
import {CONVERSATIONS_KEY,conversationsAllowed} from '../../components/conversationPreference.ts';
import {MAX_INTERFACE_SCALE_PERCENT, MIN_INTERFACE_SCALE_PERCENT} from '../../theme/interfaceScale.ts';
import type {UiFont} from '../../theme/appearance.ts';
import {useSetting} from './useSetting.ts';
import {SettingRow} from './layout/SettingRow.tsx';
import {MAIL_FEATURE_DEFAULTS,mailFeatureKey} from '../../state/mailFeatures.ts';
import {ToggleRow,type CardSpec} from './layout/rows.tsx';
import * as css from './styles.css.ts';

const fields: {key:string; fallback:string|number|boolean; choices?:readonly string[]; choicePrefix?:string; help?:string; min?:number; max?:number; color?:boolean}[] = [
  {key:'appearance.uiScale',fallback:100,min:MIN_INTERFACE_SCALE_PERCENT,max:MAX_INTERFACE_SCALE_PERCENT,help:'appearance-ui-scale-help'},
  {key:'appearance.fontSize',fallback:14,min:12,max:24},
  {key:'appearance.fontWeight',fallback:'400',choices:['300','400','500','600']},
  {key:'appearance.fontColor',fallback:'',color:true},
  {key:'appearance.lowContrast',fallback:false},
  {key:'ui.workspace.compactTabs',fallback:false,help:'appearance-preference-workspace-compact-tabs-help'},
  {key:'mail.messageListStyle',fallback:'cards',choices:['cards','table']},
  {key:'mail.messageListOrder',fallback:'newest',choices:MESSAGE_LIST_ORDERS,help:'appearance-preference-message-order-help'},
  {key:'mail.messageListGroup',fallback:'none',choices:MESSAGE_LIST_GROUPS,choicePrefix:'appearance-preference-group-option',help:'appearance-preference-message-group-help'},
  {key:CONVERSATIONS_KEY,fallback:false,help:'appearance-preference-conversations-help'},
  {key:'mail.messageListPreviewLines',fallback:1,choices:['0','1','2','3','4','5'],choicePrefix:'appearance-preview-lines',help:'appearance-preview-lines-help'},
  {key:'mail.messageListFilter',fallback:'all',choices:['all','unread','read','flagged','attachments','mentions'],choicePrefix:'props-view-option'},
  {key:'mail.messageListFont',fallback:'inherit',choices:['inherit','sans','serif','mono'],choicePrefix:'props-view-option'},
  {key:'mail.messageListFontSize',fallback:14,min:11,max:24},
  {key:'mail.messageListRowSpacing',fallback:0,min:0,max:16},
  {key:'mail.messageListHighlight',fallback:'default',choices:['default','unread','flagged','important','none'],choicePrefix:'props-view-option'},
  {key:'mail.readingPane',fallback:'right',choices:['right','bottom','off'],choicePrefix:'props-view-option'},
  {key:'mail.messageListWidth',fallback:340,min:180,max:1200},
  {key:'mail.messageListHeight',fallback:320,min:160,max:1200},
  {key:'mail.list.pageSize',fallback:50,min:20,max:200},
  {key:'mail.afterMove',fallback:'keep',choices:['keep','next','previous','close'],help:'appearance-preference-mail-afterMove-help'},
  {key:'mail.afterDelete',fallback:'next',choices:['next','previous','close']},
  {key:'reader.attachmentsAtEnd',fallback:false},
  {key:'ui.notifyNewVersion',fallback:true},
];
const labelKey=(key:string):string=>`appearance-preference-${key.replaceAll('.', '-')}`;
const sidebarRows=RIBBON_SIDEBAR_FEATURES.map(feature=>({
  id:mailFeatureKey(feature),label:`settings-mail-feature-${feature}`,help:`settings-mail-feature-${feature}-help`,fallback:MAIL_FEATURE_DEFAULTS[feature],
}));

export function RibbonSidebarPreferences() {
  return <For each={sidebarRows}>{row=>
    <ToggleRow id={row.id} label={t(row.label)} help={t(row.help)} handle={useSetting<boolean>(row.id,row.fallback)}/>
  }</For>;
}

/** Rows of the same card that Settings.tsx renders (not this component): density, font, layout, text mode. */
export const APPEARANCE_TEXT_ROWS=[
  {id:'settings-density',label:'settings-density'},
  {id:'settings-font',label:'settings-font'},
  {id:'settings-layout',label:'settings-layout'},
  {id:'settings-text-mode-label',label:'appearance-text-mode-label'},
] as const;
/** Search-index entry: these rows render inside the Appearance text card. */
export const INTERFACE_CARD:CardSpec={id:'settings-appearance-text-card',section:'appearance',title:'settings-appearance-text-card',help:'settings-appearance-text-card-help',rows:[...fields.map(f=>({id:`preference-${f.key}`,label:labelKey(f.key),...(f.help?{help:f.help}:{})})),...APPEARANCE_TEXT_ROWS,...sidebarRows]};

export function InterfacePreferences(props:{font?:UiFont}) {
  onMount(()=>{void loadCatalog('appearance');void loadCatalog('properties');});
  return <div><For each={fields}>{field=>{
    const setting=useSetting<string|number|boolean>(field.key,field.fallback);
    const displayedValue=()=>{
      if(field.key==='mail.messageListPreviewLines')return messagePreviewLines();
      if(field.key==='appearance.fontWeight'&&props.font==='noto-sans-light'&&setting.entry()?.source==='default'&&!setting.locked()) return '300';
      return setting.value();
    };
    const disabled=()=>!setting.entry()||setting.locked()||setting.saving()||(field.key===CONVERSATIONS_KEY&&!conversationsAllowed());
    const id=`preference-${field.key}`;
    return <SettingRow controlId={id} label={t(labelKey(field.key))} {...(field.help?{help:t(field.help)}:{})} handle={setting} resetLabel={t('appearance-preference-inherit')}>{describedBy=>
      <Show when={typeof field.fallback !== 'boolean'} fallback={<input id={id} type="checkbox" checked={setting.value()===true&&(field.key!==CONVERSATIONS_KEY||conversationsAllowed())} disabled={disabled()} aria-describedby={describedBy()} onChange={event=>void setting.set(event.currentTarget.checked)}/> }>
        <Show when={field.choices} fallback={<input id={id} class={css.input} type={field.color?'color':'number'} min={field.min} max={field.max} step="1" aria-describedby={describedBy()} value={field.color ? (setting.value() || '#000000') as string : setting.value() as number} disabled={disabled()} onChange={event=>{if(event.currentTarget.checkValidity()) void setting.set(field.color?event.currentTarget.value:event.currentTarget.valueAsNumber);}}/>}>
          {choices=><select id={id} class={css.select} value={String(displayedValue())} disabled={disabled()} aria-describedby={describedBy()} onChange={event=>void setting.set(typeof field.fallback==='number'?Number(event.currentTarget.value):event.currentTarget.value)}><For each={choices()}>{choice=><option value={choice}>{t(`${field.choicePrefix??'appearance-preference-option'}-${choice}`)}</option>}</For></select>}
        </Show>
      </Show>
    }</SettingRow>;
  }}</For></div>;
}
