import { uuidv7 } from '../../platform/uuid.ts';
import {observePreferenceAccount,preferenceAccount,preferenceAccountIsCurrent} from '../../api/accountPreferenceLifecycle.ts';
import {toolLabel} from './ActionReview.tsx';
import {createSignal,createEffect,For,Show,onMount,onCleanup,type JSX} from 'solid-js';
import {useApp} from '../../state/context.ts';
import {loadCatalog,t} from '../../i18n';
import {requestMessageOpen} from '../../state/messageOpenRequest.ts';
import {DetachedWorkspacePane,type DetachedPaneHandle} from '../../components/DetachedWorkspacePane.tsx';
import {AssistantWorkspace} from './AssistantWorkspace.tsx';
import {assistPolicy,ASSIST_TOOLS,allowedTool} from './policy.ts';
import {chatHistory,type SavedChat,type ChatSnapshot} from './chatHistory.ts';
import {autoTagContext} from './types.ts';
import * as css from './styles.css.ts';
interface ChatTab {id:string;title:string;initial?:ChatSnapshot}
const newTab=():ChatTab=>({id:uuidv7(),title:t('assist-chat-new-title')});
export default function AssistantModule():JSX.Element{
 const app=useApp();onMount(()=>{void loadCatalog('assist');void loadCatalog('mail');});
 const [chosen,setChosen]=createSignal(new Set(app.selectedIds()));
 const [tabs,setTabs]=createSignal<ChatTab[]>([]),[active,setActive]=createSignal(''),[saved,setSaved]=createSignal<SavedChat[]>([]),[ready,setReady]=createSignal(false),[error,setError]=createSignal(''),[titles,setTitles]=createSignal<Record<string,string>>({});
 const [renaming,setRenaming]=createSignal<string|null>(null),[rename,setRename]=createSignal('');
 let detached:DetachedPaneHandle|undefined;let boundGeneration=preferenceAccount()?.generation;
 const title=(tab:ChatTab)=>titles()[tab.id]??tab.title;
 const off=observePreferenceAccount(owner=>{
  if(boundGeneration!==owner?.generation)setChosen(new Set<string>());boundGeneration=owner?.generation;
  const first=newTab();setTabs([]);setActive(first.id);setSaved([]);setTitles({});setError('');setReady(false);
  if(!owner||!assistPolicy().chatHistory){setTabs([first]);setReady(true);return;}
  void chatHistory(owner).list(assistPolicy().chatHistoryDays).then(rows=>{if(!preferenceAccountIsCurrent(owner))return;setSaved(rows);const initial=rows.slice(0,assistPolicy().maxChatTabs).map(row=>({id:row.id,title:row.title,initial:row.snapshot}));setTabs(initial.length?initial:[first]);setActive(initial[0]?.id??first.id);}).catch(()=>{if(preferenceAccountIsCurrent(owner)){setTabs([first]);setError(t('assist-history-unavailable'));}}).finally(()=>{if(preferenceAccountIsCurrent(owner))setReady(true);});
 });onCleanup(off);
 createEffect(()=>{if(assistPolicy().chatHistory)return;setSaved([]);const owner=preferenceAccount();if(owner)void chatHistory(owner).clear().catch(()=>setError(t('assist-history-unavailable')));});
 const context=()=>app.listMessages().filter(email=>chosen().has(email.id)).slice(0,assistPolicy().contextLimit).map(email=>({...autoTagContext(app.accountId()??'',email.mailboxIds,email.subject,email.preview),text:`Message ID: ${email.id}\nSender: ${email.from?.[0]?.email??''}\nSubject: ${email.subject}\n${email.preview??''}`}));
 function add(tab=newTab()):void{if(tabs().some(row=>row.id===tab.id)){setActive(tab.id);return;}if(tabs().length>=assistPolicy().maxChatTabs){setError(t('assist-chat-tab-limit',{count:assistPolicy().maxChatTabs}));return;}setTabs(old=>[...old,tab]);setActive(tab.id);}
 function close(id:string):void{const remaining=tabs().filter(row=>row.id!==id);if(!remaining.length){const first=newTab();setTabs([first]);setActive(first.id);}else{setTabs(remaining);if(active()===id)setActive(remaining[0]!.id);}}
 function persist(tab:ChatTab,snapshot:ChatSnapshot):void{
  const owner=preferenceAccount();if(!owner)return;
  const first=snapshot.messages.find(message=>message.role==='user')?.text;
  const name=title(tab)===t('assist-chat-new-title')&&first?first.slice(0,60):title(tab);
  if(name!==title(tab))setTitles(old=>({...old,[tab.id]:name}));
  if(!assistPolicy().chatHistory)return;
  const store=chatHistory(owner,undefined,()=>assistPolicy().chatHistory),row:SavedChat={id:tab.id,title:name,updatedAt:Date.now(),snapshot};
  if(!snapshot.messages.length){void store.remove(tab.id).then(()=>{if(preferenceAccountIsCurrent(owner))setSaved(old=>old.filter(value=>value.id!==tab.id));}).catch(()=>setError(t('assist-history-unavailable')));return;}
  void store.save(row,assistPolicy().chatHistoryDays).then(ok=>{if(!preferenceAccountIsCurrent(owner))return;if(!ok){setError(t('assist-history-unavailable'));return;}setSaved(old=>[row,...old.filter(value=>value.id!==row.id)].slice(0,100));}).catch(()=>{if(preferenceAccountIsCurrent(owner))setError(t('assist-history-unavailable'));});
 }
 function renameTab(id:string):void{const value=rename().trim().slice(0,80);if(value)setTitles(old=>({...old,[id]:value}));const existing=saved().find(row=>row.id===id);if(existing&&value)persist({id,title:value},existing.snapshot);setRenaming(null);}
 return <Show when={app.assist.can('assistant')&&assistPolicy().enabled}>
  <DetachedWorkspacePane title={()=>{const tab=tabs().find(row=>row.id===active());return tab?title(tab):t('assist-heading');}} register={value=>{detached=value;}} account={()=>app.accountId()??undefined} allowLocalForms>{()=><div class={css.panel} data-detached-local>
   <div class={css.toolbar}><button type="button" class={css.button} onClick={()=>add()} disabled={tabs().length>=assistPolicy().maxChatTabs}>{t('assist-chat-new')}</button><Show when={assistPolicy().allowFloating}><button type="button" class={css.ghost} onClick={()=>detached?.isDetached()?detached.reattach():detached?.detach()}>{t('assist-chat-float')}</button></Show></div>
   <Show when={error()}><p class={css.error} role="alert">{error()}</p></Show>
   <div class={css.toolbar} role="tablist" aria-label={t('assist-chat-tabs')}><For each={tabs()}>{tab=><div class={css.row}><button type="button" role="tab" class={css.ghost} aria-selected={active()===tab.id} tabIndex={active()===tab.id?0:-1} onKeyDown={event=>{const index=tabs().findIndex(row=>row.id===tab.id);const next=event.key==='Home'?0:event.key==='End'?tabs().length-1:event.key==='ArrowRight'?(index+1)%tabs().length:event.key==='ArrowLeft'?(index+tabs().length-1)%tabs().length:-1;if(next<0)return;event.preventDefault();const id=tabs()[next]!.id;setActive(id);event.currentTarget.ownerDocument.getElementById(`assist-chat-tab-${id}`)?.focus();}} aria-controls={`assist-chat-${tab.id}`} id={`assist-chat-tab-${tab.id}`} onClick={()=>setActive(tab.id)}>{title(tab)}</button><button type="button" class={css.ghost} aria-label={t('assist-chat-rename',{name:title(tab)})} onClick={()=>{setRename(title(tab));setRenaming(tab.id);}}>{t('assist-chat-rename-short')}</button><button type="button" class={css.ghost} aria-label={t('assist-chat-close',{name:title(tab)})} onClick={()=>close(tab.id)}>×</button></div>}</For></div>
   <Show when={renaming()}>{id=><form class={css.row} onSubmit={event=>{event.preventDefault();renameTab(id());}}><input class={css.input} aria-label={t('assist-chat-title')} maxLength={80} value={rename()} onInput={event=>setRename(event.currentTarget.value)}/><button type="submit" class={css.button}>{t('assist-chat-save-title')}</button></form>}</Show>
   <details class={css.section}><summary>{t('assist-context-picker',{count:context().length})}</summary><p class={css.meta}>{t('assist-context-picker-help')}</p><div class={css.contextPicker}><For each={app.listMessages().slice(0,50)}>{email=><label class={css.row}><input type="checkbox" checked={chosen().has(email.id)} disabled={!chosen().has(email.id)&&context().length>=assistPolicy().contextLimit} onChange={event=>setChosen(old=>{const next=new Set(old);if(event.currentTarget.checked)next.add(email.id);else next.delete(email.id);return next;})}/><span dir="auto">{email.subject}</span></label>}</For></div></details>
   <details class={css.section}><summary>{t('assist-tools-title')}</summary><ul><For each={ASSIST_TOOLS}>{tool=><li>{toolLabel(tool)} — {allowedTool(tool)?t('assist-tool-enabled'):t('assist-tool-disabled')}</li>}</For></ul></details>
   <Show when={assistPolicy().chatHistory}><details class={css.section}><summary>{t('assist-chat-history')}</summary><For each={saved()}>{row=><div class={css.row}><span dir="auto">{row.title}</span><button type="button" class={css.ghost} onClick={()=>add({id:row.id,title:row.title,initial:row.snapshot})}>{t('assist-chat-reopen')}</button><button type="button" class={css.ghost} onClick={()=>{const owner=preferenceAccount();if(owner){if(tabs().some(tab=>tab.id===row.id))close(row.id);void chatHistory(owner).remove(row.id).then(()=>{if(preferenceAccountIsCurrent(owner))setSaved(old=>old.filter(chat=>chat.id!==row.id));}).catch(()=>setError(t('assist-history-unavailable')));}}}>{t('assist-chat-delete-history')}</button></div>}</For><p class={css.meta}>{t('assist-chat-history-help',{days:assistPolicy().chatHistoryDays})}</p></details></Show>
   <Show when={!ready()}><p class={css.meta} role="status">{t('assist-chat-loading-history')}</p></Show>
   <Show when={ready()}><For each={tabs()}>{tab=><section id={`assist-chat-${tab.id}`} role="tabpanel" aria-labelledby={`assist-chat-tab-${tab.id}`} hidden={active()!==tab.id}><AssistantWorkspace workspaceId={tab.id} active={active()===tab.id} context={context()} onOpenMessage={id=>{detached?.reattach();requestMessageOpen(id);}} {...(tab.initial?{initial:tab.initial}:{})} onSnapshot={snapshot=>persist(tab,snapshot)} beforeReview={()=>{setActive(tab.id);detached?.reattach();}}/></section>}</For></Show>
  </div>}</DetachedWorkspacePane>
 </Show>;
}
