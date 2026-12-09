import {createEffect,createMemo,createSignal,For,onCleanup,onMount,Show,untrack,type JSX} from 'solid-js';
import {Portal} from 'solid-js/web';
import {wireDialogFocus} from '../modules/contacts/dialogFocus.ts';
import {useApp} from '../state/context.ts';
import {createConfiguredClient} from '../api/transport.ts';
import {conversationSnapshot,conversationPage,refreshConversation,CONVERSATION_LIMIT,type ConversationSnapshot} from '../api/conversation.ts';
import {preferenceAccount,preferenceAccountIsCurrent,observePreferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import type {Email} from '../api/jmap-types.ts';
import type {ContextAction} from './ContextMenu.tsx';
import {Icon} from './Icon.tsx';
import {t} from '../i18n';
import {formatDateWith} from '../i18n/format.ts';
import './conversation.css.ts';
import './sweepDialog.css.ts';

function ConversationDialog(props:{onClose:()=>void;children:JSX.Element}):JSX.Element{
 let dialog!:HTMLDivElement;onMount(()=>onCleanup(wireDialogFocus(dialog,props.onClose)));
 return <Portal><div ref={dialog} class="sweep__backdrop" role="dialog" aria-modal="true" aria-label={t('mail-conversation-title')} tabindex="-1"><section class="sweep conversation"><header class="sweep__header"><h2>{t('mail-conversation-title')}</h2><button type="button" class="btn btn--ghost" aria-label={t('mail-compose-close')} onClick={props.onClose}><Icon name="close"/></button></header>{props.children}</section></div></Portal>;
}

/** Last known thread size per account+thread: the button keeps its last value while the size is looked up again (no unmount/remount, no flicker). */
const sizeCache=new Map<string,ConversationSnapshot>();
/** Checks membership when activated and fetches the message rows when opened. */
export function createConversation(props:{threadId:()=>string|undefined;messageId:()=>string|undefined;active:()=>boolean;onOpenMessage?:(id:string)=>void}){
 const app=useApp();const scope=createMemo(()=>JSON.stringify([app.accountId(),props.threadId()??null]));
 let client:ReturnType<typeof createConfiguredClient>|undefined;
 const transport=()=>client??=createConfiguredClient();
 const [open,setOpen]=createSignal(false),[busy,setBusy]=createSignal(false),[error,setError]=createSignal(false),[snapshot,setSnapshot]=createSignal<ConversationSnapshot>(),[messages,setMessages]=createSignal<Email[]>([]),[next,setNext]=createSignal(0),[missing,setMissing]=createSignal(0);
 let abort:AbortController|undefined,probe:AbortController|undefined;
 function reset():void{abort?.abort();abort=undefined;probe?.abort();probe=undefined;setOpen(false);setBusy(false);setError(false);setSnapshot(sizeCache.get(scope()));setMessages([]);setNext(0);setMissing(0);}
 /** Size the thread without loading any member. A failure leaves the action hidden. */
 async function size():Promise<void>{
  const threadId=props.threadId();const account=preferenceAccount();if(!threadId||!account||account.id!==app.accountId()||probe)return;const heldScope=scope();const controller=new AbortController();probe=controller;
  try{const held=await conversationSnapshot(transport(),account.id,threadId,controller.signal);if(!controller.signal.aborted&&preferenceAccountIsCurrent(account)&&scope()===heldScope){if(sizeCache.size>200)sizeCache.delete(sizeCache.keys().next().value as string);sizeCache.set(heldScope,held);if(messages().length===0)setSnapshot(held);}}catch{/* hidden: the size is unknown */}finally{if(probe===controller)probe=undefined;}
 }
 createEffect(()=>{void scope();const active=props.active();untrack(()=>{reset();if(active)void size();});});
 onCleanup(observePreferenceAccount(()=>{sizeCache.clear();reset();queueMicrotask(()=>{if(props.active())void size();});}));onCleanup(()=>{abort?.abort();probe?.abort();});
 async function load():Promise<void>{
  const threadId=props.threadId();if(busy()||!threadId)return;const account=preferenceAccount();if(!account||account.id!==app.accountId())return;const heldScope=scope();const controller=new AbortController();abort=controller;setBusy(true);setError(false);
  const current=()=>!controller.signal.aborted&&preferenceAccountIsCurrent(account)&&scope()===heldScope;
  try{const held=snapshot()??await conversationSnapshot(transport(),account.id,threadId,controller.signal);if(!current())return;const result=await conversationPage(transport(),held,next(),controller.signal);if(!current())return;setSnapshot(held);setMessages(previous=>[...previous,...result.messages]);setNext(result.next);setMissing(previous=>previous+result.missing);}catch{if(current())setError(true);}finally{if(current())setBusy(false);}
 }
 onCleanup(app.onRealtimeChange?.(change=>{
  const account=app.accountId(),types=account?change.changed[account]:undefined;
  if(!props.active()||!types||(!types['Thread']&&!types['Email']))return;
  const held=snapshot(),authority=preferenceAccount();if(!held||!authority||probe)return;
  const controller=new AbortController(),heldScope=scope();probe=controller;
  void refreshConversation(transport(),held,controller.signal).then(async fresh=>{
   if(controller.signal.aborted||!preferenceAccountIsCurrent(authority)||scope()!==heldScope)return;
   sizeCache.set(heldScope,fresh);setSnapshot(fresh);
   if(open()){
    abort?.abort();setMessages([]);setNext(0);setMissing(0);setBusy(false);await load();
   }
  }).catch(()=>undefined).finally(()=>{if(probe===controller)probe=undefined;});
 })??(()=>undefined));
 const available=():boolean=>props.threadId()!==undefined&&(snapshot()?.total??0)>1;
 function toggle():void{const opening=!open();setOpen(opening);if(opening&&messages().length===0&&!busy())void load();}
 const action=():ContextAction|undefined=>available()?{id:'conversation',label:t('mail-conversation-title'),icon:'conversation',run:toggle}:undefined;
 const dialog=():JSX.Element=>(
  <Show when={open()&&props.active()}>
   <ConversationDialog onClose={()=>setOpen(false)}>
    <p>{t('mail-conversation-help')}</p>
    <Show when={next()>0?snapshot():undefined}>
     {value=><p>{t('mail-conversation-count',{loaded:messages().length,total:value().total})}</p>}
    </Show>
    <Show when={messages().length>0}>
     <div class="conversation__scroll">
      <table class="conversation__members">
       <thead><tr><th scope="col">{t('mail-subject')}</th><th scope="col">{t('mail-from')}</th><th scope="col">{t('mail-date')}</th></tr></thead>
       <tbody>
        <For each={messages()}>{message=>(
         <tr classList={{'conversation__current':message.id===props.messageId()}}>
          <td>
           <button type="button" class="btn btn--ghost conversation__subject"
            aria-current={message.id===props.messageId()?'true':undefined} onClick={()=>{
             setOpen(false);
             if(props.onOpenMessage)props.onOpenMessage(message.id);
             else void app.openMessage(message.id);
            }}>
            <bdi>{message.subject||t('mail-no-subject')}</bdi>
           </button>
           <small class="conversation__folders">
            <For each={Object.keys(message.mailboxIds??{})}>{id=>(
             <bdi>{app.mailboxes().find(box=>box.id===id)?.name??t('mail-conversation-other-folder')}</bdi>
            )}</For>
           </small>
          </td>
          <td><bdi>{message.from?.map(sender=>sender.name||sender.email).join(', ')}</bdi></td>
          <td><Show when={message.receivedAt}>{date=>(
           <time dateTime={date()}>{formatDateWith(date(),{dateStyle:'medium',timeStyle:'short'})}</time>
          )}</Show></td>
         </tr>
        )}</For>
       </tbody>
      </table>
     </div>
    </Show>
    <Show when={busy()}><p role="status">{t('mail-conversation-loading')}</p></Show>
    <Show when={missing()}><p role="status">{t('mail-conversation-missing',{count:missing()})}</p></Show>
    <Show when={error()}><p role="alert">{t('mail-conversation-error')}</p><button class="btn" onClick={()=>void load()}>{t('common-retry')}</button></Show>
    <Show when={!error()&&next()>0&&snapshot()&&next()<snapshot()!.ids.length}>
     <button class="btn" disabled={busy()} onClick={()=>void load()}>{t('mail-conversation-more')}</button>
    </Show>
    <Show when={snapshot()&&snapshot()!.total>CONVERSATION_LIMIT}>
     <p>{t('mail-conversation-limit',{count:CONVERSATION_LIMIT})}</p>
    </Show>
   </ConversationDialog>
  </Show>
 );
 return {action,available,open,toggle,total:()=>snapshot()?.total??0,dialog};
}
