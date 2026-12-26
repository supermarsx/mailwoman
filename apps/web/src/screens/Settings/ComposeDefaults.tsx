import {For,onCleanup,type JSX} from 'solid-js';
import {preferenceAccount} from '../../api/accountPreferenceLifecycle.ts';
import {featureOn} from '../../state/features.ts';
import {t} from '../../i18n';
import {toast} from '../../components/toast/index.ts';
import {WRITING_BACKGROUNDS,WRITING_BACKGROUND_KEY} from '../../components/compose/writingBackground.ts';
import {isComposeBackground,type ComposeBackground} from '../../theme/appearance.ts';
import {useSetting,type SettingHandle} from './useSetting.ts';
import {SelectRow,ToggleRow,type CardSpec} from './layout/rows.tsx';
import {SettingRow} from './layout/SettingRow.tsx';
import {SettingsCard} from './layout/SettingsCard.tsx';
const EDITOR_BEHAVIOR=[
  {key:'mail.compose.officeShortcuts',id:'compose-office-shortcuts',label:'settings-compose-office-shortcuts',help:'settings-compose-office-shortcuts-help'},
  {key:'mail.compose.formattingContextMenu',id:'compose-formatting-context-menu',label:'settings-compose-formatting-context-menu',help:'settings-compose-formatting-context-menu-help'},
  {key:'mail.compose.autoPairs',id:'compose-auto-pairs',label:'settings-compose-auto-pairs',help:'settings-compose-auto-pairs-help'},
  {key:'mail.compose.continueLists',id:'compose-continue-lists',label:'settings-compose-continue-lists',help:'settings-compose-continue-lists-help'},
  {key:'mail.compose.focusOnTyping',id:'compose-focus-on-typing',label:'settings-compose-focus-on-typing',help:'settings-compose-focus-on-typing-help'},
];
export const COMPOSE_DEFAULTS_CARD: CardSpec = { id: 'compose-card-defaults', section: 'compose', title: 'settings-compose-card-defaults', help: 'settings-compose-receipts-help', rows: [
  { id: 'compose-window', label: 'settings-compose-window', help: 'settings-compose-window-help' },
  { id: 'compose-read-receipt', label: 'settings-compose-read-receipt' }, { id: 'compose-delivery-receipt', label: 'settings-compose-delivery-receipt' }, { id: 'compose-reply-copy', label: 'settings-compose-reply-copy' },
  { id: 'compose-tracking', label: 'settings-compose-open-tracking', help: 'settings-compose-open-tracking-help' },
  { id: 'compose-signature-position', label: 'settings-signature-position', help: 'settings-signature-position-help' },
  { id: 'compose-forward', label: 'settings-compose-forward' },
  { id: 'compose-writing-background', label: 'settings-compose-writing-background', help: 'settings-compose-writing-background-help', keywords: 'dark background light background follow theme' },
  {id:'compose-letter-layout',label:'settings-compose-letter-layout',help:'settings-compose-letter-layout-help',keywords:'table centered letter'},
  {id:'compose-letter-width',label:'settings-compose-letter-width',help:'settings-compose-letter-width-help'},
  ...EDITOR_BEHAVIOR,
] };
export function ComposeDefaults():JSX.Element{
 const windowMode=useSetting('mail.composeWindow','tab',(v):v is string=>v==='tab'||v==='window');
 const signaturePosition=useSetting('mail.signaturePosition','above-quote',(v):v is string=>v==='above-quote'||v==='end');
 const forward=useSetting('mail.forwardMode','inline',(v):v is string=>v==='inline'||v==='attachment');
 const background=useSetting<ComposeBackground>(WRITING_BACKGROUND_KEY,'theme',isComposeBackground);
 const letter=useSetting('mail.compose.letterLayout',false);
 const width=useSetting<number>('mail.compose.letterWidth',600,(v):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=320&&v<=960);
 const tracking=useSetting('mail.openTracking',false),trackingCap=useSetting('cap.compose.open_tracking',true);
 const trackingAllowed=()=>trackingCap.value()&&featureOn('compose.open_tracking');
 const toggles=[{handle:useSetting('mail.requestReadReceipt',false),label:'settings-compose-read-receipt'},{handle:useSetting('mail.requestDeliveryReceipt',false),label:'settings-compose-delivery-receipt'},{handle:useSetting('mail.replyCopyToOriginal',false),label:'settings-compose-reply-copy'}];
 const disabled=(handle:SettingHandle<unknown>)=>!handle.entry()||handle.locked()||handle.saving();
 let disposed=false;const pending=new Set<string>();onCleanup(()=>{disposed=true;for(const id of pending)toast.dismiss(id);});
 async function save<T>(handle:SettingHandle<T>,value:T):Promise<void>{if(disabled(handle))return;const owner=preferenceAccount(),id=toast.info(t('settings-compose-saving'),{busy:true,duration:Infinity});pending.add(id);const ok=await handle.set(value);pending.delete(id);if(disposed||preferenceAccount()!==owner){toast.dismiss(id);return;}if(ok)toast.success(t('settings-compose-saved'),{id});else toast.error(handle.error(),{id});}
 async function resetTracking():Promise<void>{if(disabled(tracking)||!trackingAllowed())return;const owner=preferenceAccount(),id=toast.info(t('settings-compose-saving'),{busy:true,duration:Infinity});pending.add(id);const ok=await tracking.reset();pending.delete(id);if(disposed||preferenceAccount()!==owner){toast.dismiss(id);return;}if(ok)toast.success(t('settings-compose-saved'),{id});else toast.error(tracking.error(),{id});}
 return <SettingsCard id="compose-card-defaults" title={t('settings-compose-card-defaults')} description={t('settings-compose-receipts-help')}>
  <SelectRow id="compose-window" label={t('settings-compose-window')} help={t('settings-compose-window-help')} handle={windowMode} accept={(v):v is string=>v==='tab'||v==='window'} onPick={v=>void save(windowMode,v)} options={[{value:'tab',label:t('settings-compose-window-tab')},{value:'window',label:t('settings-compose-window-new')}]}/>
  <For each={toggles}>{(item,i)=><ToggleRow id={['compose-read-receipt','compose-delivery-receipt','compose-reply-copy'][i()]!} label={t(item.label)} handle={item.handle} onChange={v=>void save(item.handle,v)}/>}</For>
  <SettingRow controlId="compose-tracking" label={t('settings-compose-open-tracking')} help={t('settings-compose-open-tracking-help')} handle={tracking} lockNote={tracking.locked()||!trackingAllowed()} resetLabel={t('settings-compose-open-tracking-inherit')} resetDisabled={disabled(tracking)||!trackingAllowed()} onReset={()=>void resetTracking()}>{describedBy=>
   <input id="compose-tracking" type="checkbox" checked={trackingAllowed()&&tracking.value()} disabled={disabled(tracking)||!trackingAllowed()} aria-describedby={describedBy()} onChange={e=>{if(trackingAllowed())void save(tracking,e.currentTarget.checked);}}/>}</SettingRow>
  <SelectRow id="compose-signature-position" label={t('settings-signature-position')} help={t('settings-signature-position-help')} handle={signaturePosition} accept={(v):v is string=>v==='above-quote'||v==='end'} onPick={v=>void save(signaturePosition,v)} options={[{value:'above-quote',label:t('settings-signature-position-own')},{value:'end',label:t('settings-signature-position-end')}]}/>
  <SelectRow id="compose-forward" label={t('settings-compose-forward')} handle={forward} accept={(v):v is string=>v==='inline'||v==='attachment'} onPick={v=>void save(forward,v)} options={[{value:'inline',label:t('settings-compose-forward-inline')},{value:'attachment',label:t('settings-compose-forward-attachment')}]}/>
  <SelectRow id="compose-writing-background" label={t('settings-compose-writing-background')} help={t('settings-compose-writing-background-help')} handle={background} accept={isComposeBackground} onPick={value=>void save(background,value)} options={WRITING_BACKGROUNDS.map(value=>({value,label:t(`settings-compose-writing-background-${value}`)}))}/>
  <ToggleRow id="compose-letter-layout" label={t('settings-compose-letter-layout')} help={t('settings-compose-letter-layout-help')} handle={letter} onChange={v=>void save(letter,v)}/>
  <SettingRow controlId="compose-letter-width" label={t('settings-compose-letter-width')} help={t('settings-compose-letter-width-help')} handle={width}>{describedBy=>
   <input id="compose-letter-width" type="number" min="320" max="960" required value={width.value()} disabled={disabled(width)} aria-describedby={describedBy()} onChange={e=>{
    const field=e.currentTarget;
    if(!field.validity.valid){field.value=String(width.value());return;}
    void save(width,field.valueAsNumber).then(()=>{field.value=String(width.value());});
   }}/>}</SettingRow>
  <For each={EDITOR_BEHAVIOR}>{item=><ToggleRow id={item.id} label={t(item.label)} help={t(item.help)} handle={useSetting(item.key,true)}/>}</For>
 </SettingsCard>;
}
