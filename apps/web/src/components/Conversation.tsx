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
import {fetchRelatedMessages,type RelatedMessageKind} from './messageRelations.ts';
import {hasFileAttachments} from './attachmentMetadata.ts';
import './conversation.css.ts';
import './sweepDialog.css.ts';

function ConversationDialog(props:{onClose:()=>void;title?:string;children:JSX.Element}):JSX.Element{
 let dialog!:HTMLDivElement;onMount(()=>onCleanup(wireDialogFocus(dialog,props.onClose)));
 const title=()=>props.title??t('mail-conversation-title');
 return <Portal><div ref={dialog} class="sweep__backdrop" role="dialog" aria-modal="true" aria-label={title()} tabindex="-1"><section class="sweep conversation"><header class="sweep__header"><h2>{title()}</h2><button type="button" class="btn btn--ghost" aria-label={t('mail-compose-close')} onClick={props.onClose}><Icon name="close"/></button></header>{props.children}</section></div></Portal>;
}

function ConversationRows(props:{messages:readonly Email[];current?:string|undefined;outgoing?:boolean;onOpen:(id:string)=>void}):JSX.Element{
 const app=useApp();
 return <div class="conversation__scroll">
  <table class="conversation__members">
   <thead><tr><th scope="col">{t('mail-subject')}</th><th scope="col">{t(props.outgoing?'mail-compose-to':'mail-from')}</th><th scope="col">{t('mail-date')}</th></tr></thead>
   <tbody><For each={props.messages}>{message=>{
    const markers = () => [
     { show: hasFileAttachments(message), icon: 'attachment', label: 'mail-has-attachment' },
     { show: message.keywords?.['$answered'] === true, icon: 'reply', label: 'mail-answered' },
     { show: message.keywords?.['$forwarded'] === true, icon: 'forward', label: 'mail-forwarded' },
    ] as const;
    return <tr classList={{'conversation__current':message.id===props.current}}>
     <td>
      <button type="button" class="btn btn--ghost conversation__subject"
       aria-current={message.id===props.current?'true':undefined} onClick={()=>props.onOpen(message.id)}>
       <bdi>{message.subject||t('mail-no-subject')}</bdi>
      </button>
      <div class="conversation__metadata">
       <For each={markers().filter(marker=>marker.show)}>{marker=>
        <span class="conversation__marker"><Icon name={marker.icon}/>{t(marker.label)}</span>
       }</For>
       <For each={Object.keys(message.mailboxIds??{}).filter(id=>message.mailboxIds[id])}>{id=>
        <bdi class="conversation__folder">{app.mailboxes().find(box=>box.id===id)?.name??t('mail-conversation-other-folder')}</bdi>
       }</For>
      </div>
     </td>
     <td><bdi>{(props.outgoing?message.to:message.from)?.map(address=>address.name||address.email).join(', ')}</bdi></td>
     <td><Show when={props.outgoing?(message.sentAt??message.receivedAt):message.receivedAt}>{date=>
      <time dateTime={date()}>{formatDateWith(date(),{dateStyle:'medium',timeStyle:'short'})}</time>
     }</Show></td>
    </tr>
   }}</For></tbody>
  </table>
 </div>;
}

/** Related-message badges do their lookup only when activated. */
export function createRelatedMessages(props:{email:()=>Email|null;active:()=>boolean}){
 const app=useApp();
 const [kind,setKind]=createSignal<RelatedMessageKind>();
 const [result,setResult]=createSignal<{messages:Email[];hasMore:boolean}>();
 const [busy,setBusy]=createSignal(false),[error,setError]=createSignal(false);
 let request:AbortController|undefined;
 function close():void {
  request?.abort();request=undefined;
  setKind(undefined);setBusy(false);setError(false);setResult(undefined);
 }
 const messageId=createMemo(()=>props.email()?.id);
 createEffect(()=>{messageId();props.active();untrack(close);});
 onCleanup(observePreferenceAccount(close));
 onCleanup(close);
 async function open(chosen:RelatedMessageKind):Promise<void>{
  const owner=preferenceAccount(),email=props.email();
  if(!owner||owner.id!==app.accountId()||!email||!props.active())return;
  close();
  const controller=new AbortController();request=controller;
  const current=()=>request===controller&&preferenceAccountIsCurrent(owner)&&app.accountId()===owner.id&&messageId()===email.id&&props.active();
  setKind(chosen);setBusy(true);
  try{
   const sent=new Set(app.mailboxes().filter(box=>box.role==='sent').map(box=>box.id));
   const page=await fetchRelatedMessages(createConfiguredClient(),owner.id,email,chosen,sent,controller.signal);
   if(current())setResult(page);
  }catch{if(current())setError(true);}
  finally{if(current())setBusy(false);}
 }
 const dialog=():JSX.Element=>(
  <Show when={kind()}>{selected=>
   <ConversationDialog onClose={close} title={t(selected()==='replies'?'mail-related-replies':'mail-related-forwards')}>
    <Show when={busy()}><p role="status">{t('mail-context-searching')}</p></Show>
    <Show when={error()}><p role="alert">{t('mail-conversation-error')}</p><button class="btn" onClick={()=>void open(selected())}>{t('common-retry')}</button></Show>
    <Show when={result()}>{page=><>
     <Show when={page().messages.length>0} fallback={<p>{t(selected()==='replies'?'mail-context-reply-not-found':'mail-context-forward-not-found')}</p>}>
      <ConversationRows messages={page().messages} outgoing onOpen={id=>{close();void app.openMessage(id);}}/>
     </Show>
     <Show when={page().hasMore}><p>{t('mail-related-messages-more')}</p></Show>
    </>}</Show>
   </ConversationDialog>
  }</Show>
 );
 return {open,dialog};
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
     <ConversationRows messages={messages()} current={props.messageId()} onOpen={id=>{
      setOpen(false);
      if(props.onOpenMessage)props.onOpenMessage(id);
      else void app.openMessage(id);
     }}/>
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
