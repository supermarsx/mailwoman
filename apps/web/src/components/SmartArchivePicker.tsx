import type {SmartArchiveRule} from '../state/smartArchiveRules.ts';
import {createEffect,createSignal,createUniqueId,For,Show,type JSX} from 'solid-js';
import {Portal} from 'solid-js/web';
import {preferenceAccountIsCurrent} from '../api/accountPreferenceLifecycle.ts';
import {pendingSmartArchive,finishSmartArchive,type SmartArchiveRequest} from '../state/smartArchiveRequest.ts';
import {smartArchivePolicy} from '../state/smartArchive.ts';
import {createFocusTrap} from './a11y';
import {formatDateTime,loadCatalog,t} from '../i18n';
import {Icon} from './Icon.tsx';
import * as css from '../screens/Settings/styles.css.ts';
import * as layout from '../screens/Settings/editor.css.ts';
void loadCatalog('mail');
export default function SmartArchivePicker(props:{request:SmartArchiveRequest}):JSX.Element{
 const uid=createUniqueId(),[element,setElement]=createSignal<HTMLDivElement>();
 const [choices,setChoices]=createSignal(new Map(props.request.groups.map(group=>[group.key,group.skip?'skip':group.target?`folder:${group.target}`:''])));
 const [excluded,setExcluded]=createSignal(new Map<string,Set<string>>());
 const [remember,setRemember]=createSignal(new Set<string>()),[saving,setSaving]=createSignal(false),[saveError,setSaveError]=createSignal('');
 const included=(group:SmartArchiveRequest['groups'][number])=>group.ids.filter(id=>!excluded().get(group.key)?.has(id));
 const skipping=(group:SmartArchiveRequest['groups'][number])=>choices().get(group.key)==='skip'||included(group).length===0;
 const incomplete=(group:SmartArchiveRequest['groups'][number])=>!!group.scan&&(group.scan.limitedFolders.length>0||group.scan.unavailableFolders.length>0);
 function toggleMessage(key:string,id:string,checked:boolean):void{setExcluded(previous=>{const next=new Map(previous),ids=new Set(next.get(key));if(checked)ids.delete(id);else ids.add(id);next.set(key,ids);return next;});}
 const rememberSender=(group:SmartArchiveRequest['groups'][number]):string=>{
  const ids=skipping(group)?group.ids:included(group),senders=new Set(ids.map(id=>group.messages?.find(message=>message.id===id)?.from??''));return senders.size===1?[...senders][0]??'':'';
 };
 const canRemember=(group:SmartArchiveRequest['groups'][number])=>!group.rulesLocked&&!!group.rememberRule&&!!group.accountId&&!!group.storageAuthority&&rememberSender(group).includes('@');
 createEffect(()=>{const invalid=props.request.groups.filter(group=>remember().has(group.key)&&!canRemember(group));if(invalid.length)setRemember(previous=>new Set([...previous].filter(key=>!invalid.some(group=>group.key===key))));});
 const close=()=>{if(pendingSmartArchive()!==props.request)return;finishSmartArchive();if(props.request.trigger?.isConnected)props.request.trigger.focus();};
 createFocusTrap(element,{onEscape:close});
 createEffect(()=>{if(!smartArchivePolicy().enabled||!preferenceAccountIsCurrent(props.request.owner))close();});
 const valid=()=>props.request.groups.every(group=>skipping(group)||choices().get(group.key)?.startsWith('folder:')&&group.candidates.some(candidate=>`folder:${candidate.id}`===choices().get(group.key)));
 const submit=async(event:SubmitEvent)=>{
  event.preventDefault();if(saving()||!valid()||!smartArchivePolicy().enabled||!preferenceAccountIsCurrent(props.request.owner)||pendingSmartArchive()!==props.request)return;
  setSaving(true);setSaveError('');
  try{
   const saved=new Map<string,string>(),writes:{run:(rule:SmartArchiveRule)=>Promise<void>;rule:SmartArchiveRule}[]=[];
   for(const group of props.request.groups){if(!remember().has(group.key))continue;if(!canRemember(group))throw new Error('Rule source unavailable');
    const sender=rememberSender(group),skip=skipping(group),folderId=skip?'':choices().get(group.key)!.slice('folder:'.length),key=JSON.stringify([group.accountId,group.storageAuthority,sender]),choice=JSON.stringify([skip,folderId]);
    if(saved.has(key)){if(saved.get(key)!==choice)throw new Error('Conflicting remembered choices');continue;}saved.set(key,choice);
    writes.push({run:group.rememberRule!,rule:{id:globalThis.crypto?.randomUUID?.()??`remember-${Date.now().toString(36)}-${saved.size}`,enabled:true,accountId:group.accountId!,storageAuthority:group.storageAuthority!,sender,action:skip?'skip':'archive',...(skip?{}:{folderId})}});
   }
   for(const write of writes){await write.run(write.rule);if(!preferenceAccountIsCurrent(props.request.owner)||pendingSmartArchive()!==props.request)return;}

   finishSmartArchive(props.request.groups.map(group=>({...group,ids:skipping(group)?[]:included(group),target:skipping(group)?'':choices().get(group.key)!.slice('folder:'.length),skip:skipping(group)})));if(props.request.trigger?.isConnected)props.request.trigger.focus();
  }catch{if(preferenceAccountIsCurrent(props.request.owner)&&pendingSmartArchive()===props.request)setSaveError(t('mail-smart-archive-remember-failed'));}finally{setSaving(false);}
 };
 return <Portal mount={props.request.trigger?.ownerDocument.body??document.body}><div class={layout.scrim}/><div ref={setElement} class={layout.dialog} role="dialog" aria-modal="true" aria-labelledby={`${uid}-title`} aria-describedby={`${uid}-help`} tabindex="-1">
  <h2 id={`${uid}-title`} class={css.heading}><Icon name="smartArchive"/>{t('mail-smart-archive')}</h2>
  <p id={`${uid}-help`} class={css.meta}>{t('mail-smart-archive-review')}</p>
  <form class={layout.fields} onSubmit={event=>void submit(event)}>
   <For each={props.request.groups}>{(group,index)=><div class={layout.fields}>
    <label class={css.field} for={`${uid}-${index()}`}>{t('mail-smart-archive-group',{sender:group.label,count:group.ids.length})}
     <select id={`${uid}-${index()}`} disabled={saving()} class={css.select} required={included(group).length>0} value={choices().get(group.key)??''} onChange={event=>setChoices(old=>new Map(old).set(group.key,event.currentTarget.value))}>
      <option value="">{t('mail-smart-archive-choose')}</option><option value="skip">{t('mail-smart-archive-do-not-archive')}</option><For each={group.candidates}>{candidate=><option value={`folder:${candidate.id}`}>{candidate.name}{candidate.count?` · ${t('mail-smart-archive-history',{count:candidate.count,date:formatDateTime(candidate.latest)})}`:''}</option>}</For>
     </select>
    </label>
    <Show when={canRemember(group)}><label class={css.field}><input type="checkbox" checked={remember().has(group.key)} disabled={saving()} onChange={event=>setRemember(previous=>{const next=new Set(previous);if(event.currentTarget.checked)next.add(group.key);else next.delete(group.key);return next;})}/>{t('mail-smart-archive-remember-sender',{sender:rememberSender(group)})}</label><p class={css.meta}>{t('mail-smart-archive-remember-sender-help')}</p></Show>
    <Show when={group.aiReview}><p class={css.meta}>{t('mail-smart-archive-ai-review')}</p></Show>
    <Show when={group.fallback&&!incomplete(group)}><p class={css.meta}>{t('mail-smart-archive-no-history')}</p></Show>
    <Show when={(group.scan?.limitedFolders.length??0)>0}><p role="status" class={css.meta}>{t('mail-smart-archive-scan-limited',{count:group.scan!.limitedFolders.length})}</p></Show>
    <Show when={(group.scan?.unavailableFolders.length??0)>0}><p role="status" class={css.meta}>{t('mail-smart-archive-scan-unavailable',{count:group.scan!.unavailableFolders.length})}</p></Show>
    <Show when={(group.scan?.historyDays??0)>0}><p class={css.meta}>{t('mail-smart-archive-scan-days',{days:group.scan!.historyDays})}</p></Show>
    <Show when={group.ruleReview==='body'}><p role="status" class={css.meta}>{t('mail-smart-archive-rule-body-unavailable')}</p></Show>
    <Show when={group.ruleReview==='destination'}><p role="status" class={css.meta}>{t('mail-smart-archive-rule-destination-unavailable')}</p></Show>
    <Show when={group.ids.length>1}><fieldset class={layout.fields}><legend>{t('mail-smart-archive-include-messages')}</legend><For each={group.ids}>{(id,messageIndex)=>{const message=()=>group.messages?.find(message=>message.id===id);return <label class={css.field}><input type="checkbox" checked={!excluded().get(group.key)?.has(id)} disabled={saving()||choices().get(group.key)==='skip'} onChange={event=>toggleMessage(group.key,id,event.currentTarget.checked)}/><span dir="auto">{message()?.subject||t('mail-smart-archive-message-number',{number:messageIndex()+1})}</span></label>;}}</For></fieldset></Show>
   </div>}</For>
   <Show when={saveError()}><p role="alert">{saveError()}</p></Show><div class={css.actions}><button class={css.button} type="submit" disabled={saving()||!valid()}>{t(props.request.groups.every(skipping)?'mail-smart-archive-keep':'mail-smart-archive')}</button><button class={css.ghost} type="button" onClick={close}>{t('common-cancel')}</button></div>
  </form>
 </div></Portal>;
}
