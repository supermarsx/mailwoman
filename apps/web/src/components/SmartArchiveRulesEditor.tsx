import { uuidv7 } from '../platform/uuid.ts';
import {For,Show,createSignal,type JSX} from 'solid-js';
import {loadCatalog,t} from '../i18n';
import {smartArchiveRulesError,type SmartArchiveRule} from '../state/smartArchiveRules.ts';
import * as css from '../screens/Settings/styles.css.ts';
void loadCatalog('settings');
const textFields=['accountId','storageAuthority','sender','senderDomain','subjectContains','bodyContains','folderId'] as const;
export function SmartArchiveRulesEditor(props:{value:readonly SmartArchiveRule[];onChange:(rules:SmartArchiveRule[])=>void;disabled?:boolean|undefined;id?:string|undefined;describedBy?:string|undefined;scope?:(()=>{accountId:string;storageAuthority:string})|undefined}):JSX.Element {
 const [draft,setDraft]=createSignal<SmartArchiveRule>();
 const [error,setError]=createSignal(false);
 const change=(rule:SmartArchiveRule)=>{setDraft(rule);setError(false);};
 const save=()=>{const rule=draft();if(!rule)return;const exists=props.value.some(row=>row.id===rule.id);const rows=exists?props.value.map(row=>row.id===rule.id?rule:row):[rule,...props.value];if(smartArchiveRulesError(rows)){setError(true);return;}props.onChange(rows);setDraft(undefined);};
 const move=(index:number,delta:number)=>{const rows=[...props.value],next=index+delta;if(next<0||next>=rows.length)return;[rows[index],rows[next]]=[rows[next]!,rows[index]!];props.onChange(rows);};
 return <div id={props.id} aria-describedby={props.describedBy} class={css.stack}>
  <p class={css.meta}>{t('smart-archive-rules-help')}</p>
  <For each={props.value}>{(rule,index)=><div class={css.stack}><span>{rule.sender??rule.senderDomain??rule.subjectContains??rule.bodyContains} · {rule.accountId} · {rule.storageAuthority} · {rule.action==='skip'?t('smart-archive-rule-skip'):rule.folderId}</span><div>
   <label><input type="checkbox" checked={rule.enabled} disabled={props.disabled} onChange={event=>props.onChange(props.value.map(row=>row.id===rule.id?{...row,enabled:event.currentTarget.checked}:row))}/>{t('smart-archive-rule-enabled')}</label>
   <button type="button" disabled={props.disabled} onClick={()=>change({...rule})}>{t('smart-archive-rule-edit')}</button>
   <button type="button" disabled={props.disabled||index()===0} onClick={()=>move(index(),-1)}>{t('smart-archive-rule-up')}</button>
   <button type="button" disabled={props.disabled||index()===props.value.length-1} onClick={()=>move(index(),1)}>{t('smart-archive-rule-down')}</button>
   <button type="button" disabled={props.disabled} onClick={()=>props.onChange(props.value.filter(row=>row.id!==rule.id))}>{t('smart-archive-rule-remove')}</button>
  </div></div>}</For>
  <button type="button" disabled={props.disabled||props.value.length>=100} onClick={()=>change({id:uuidv7(),enabled:true,accountId:props.scope?.().accountId??'',storageAuthority:props.scope?.().storageAuthority??'',action:'archive'})}>{t('smart-archive-rule-add')}</button>
  <Show when={draft()}>{rule=><fieldset disabled={props.disabled} class={css.stack}><legend>{t('smart-archive-rule-edit')}</legend>
   <For each={textFields}>{key=><label>{t(`smart-archive-rule-${key}`)}<input class={css.input} maxlength={key==='sender'?320:key==='senderDomain'?253:512} value={rule()[key]??''} onInput={event=>{const updated={...rule()};const value=event.currentTarget.value;if(value)updated[key]=value;else if(key==='accountId'||key==='storageAuthority')updated[key]='';else delete updated[key];change(updated);}}/></label>}</For>
   <label>{t('smart-archive-rule-action')}<select class={css.select} value={rule().action} onChange={event=>{const updated={...rule(),action:event.currentTarget.value as 'archive'|'skip'};if(updated.action==='skip')delete updated.folderId;change(updated);}}><option value="archive">{t('smart-archive-rule-archive')}</option><option value="skip">{t('smart-archive-rule-skip')}</option></select></label>
   <p class={css.meta}>{t('smart-archive-rule-save-help')}</p><button type="button" onClick={save}>{t(props.value.some(row=>row.id===rule().id)?'smart-archive-rule-save-existing':'smart-archive-rule-save')}</button><button type="button" onClick={()=>setDraft(undefined)}>{t('smart-archive-rule-cancel')}</button>
  </fieldset>}</Show>
  {error()?<p role="alert">{t('smart-archive-rules-invalid')}</p>:null}
 </div>;
}
