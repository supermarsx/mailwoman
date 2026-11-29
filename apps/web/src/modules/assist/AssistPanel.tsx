import {Dictation} from './Dictation.tsx';
import type {ChatSnapshot,ChatHistoryItem} from './chatHistory.ts';
import {settings,writeSetting} from '../../api/settings.ts';
import {assistPolicy,assistantPrompt} from './policy.ts';
import {preferenceAccount,observePreferenceAccount} from '../../api/accountPreferenceLifecycle.ts';
// Streaming assistant conversation. The gateway returns proposals only; the
// workspace host validates typed arguments and asks the user to confirm before
// using ordinary mailbox actions. Drafts open in the composer; this panel has no
// sending path. A disabled gateway or personal policy hides the panel.

import { createSignal, createEffect, onCleanup, For, onMount, Show, type JSX } from 'solid-js';
import { AssistService } from './service.ts';
import { Disclosure } from './Disclosure.tsx';
import { hasCapability, type AssistConfig, type ChatMessage, type ContextItem, type ProposedAction,type Disclosure as InvokeDisclosure } from './types.ts';
import { t, loadCatalog } from '../../i18n';
import * as css from './styles.css.ts';

let msgSeq = 0;
function nextId(): string {
  msgSeq += 1;
  return `assist-msg-${msgSeq}`;
}

export interface AssistPromptRequest {id:string;prompt:string;context:readonly ContextItem[];includeContext?:boolean;displayPrompt?:string}
export interface AssistPanelProps {
  disabled?:boolean;
  stopKey?:number;
  onInvokeError?:()=>void;
  onStop?:()=>void;
  initial?:ChatSnapshot;
  onSnapshot?:(snapshot:ChatSnapshot)=>void;
  onActions?:(actions:readonly ProposedAction[])=>void;
  request?:AssistPromptRequest|null;
  onBusy?:(busy:boolean)=>void;
  onPrompt?:(prompt:string,context:readonly ContextItem[])=>void;
  onDisclosure?:(value:InvokeDisclosure)=>void;
  config: AssistConfig;
  service: AssistService;
  /** Mailbox context (e.g. the open thread) the assistant may reason over. */
  context?: readonly ContextItem[];
  /**
   * Review a proposed tool action. The Assist UI does NOT execute it: the host
   * opens the typed review dialog so the human confirms. Absent ⇒ the review button
   * is inert (proposals are still shown for transparency).
   */
  onReviewAction?: (action: ProposedAction) => void;
}

export function AssistPanel(props: AssistPanelProps): JSX.Element {
  onMount(() => void loadCatalog('assist'));
  const enabled = (): boolean => hasCapability(props.config, 'assistant')&&assistPolicy().enabled;
  const [messages, setMessages] = createSignal<ChatMessage[]>(props.initial?.messages??[]);
  const [draft, setDraft] = createSignal('');
  const [responding, setBusy] = createSignal(false);
  const busy=()=>responding()||props.disabled===true;
  const [error, setError] = createSignal<string | null>(null);
  const [includeContext,setIncludeContext]=createSignal(true);
  let controller:AbortController|undefined;
  let generation=0,lastRequest='';
  let transcriptElement:HTMLDivElement|undefined,followTranscript=true;
  createEffect(()=>{messages();busy();if(!followTranscript)return;queueMicrotask(()=>{if(transcriptElement?.isConnected)transcriptElement.scrollTop=transcriptElement.scrollHeight;});});
  const history:ChatHistoryItem[]=[...(props.initial?.history??[])];
  const snapshot=()=>props.onSnapshot?.({messages:messages().slice(-100).map(m=>({...m,text:m.text.slice(0,32000)})),history:history.slice(-30)});
  let boundGeneration=preferenceAccount()?.generation;
  const off=observePreferenceAccount(owner=>{if(owner?.generation===boundGeneration)return;boundGeneration=owner?.generation;generation++;controller?.abort();controller=undefined;history.length=0;setMessages([]);setBusy(false);props.onBusy?.(false);setError(null);setDraft('');});
  onCleanup(()=>{generation++;controller?.abort();off();});
  createEffect(()=>{const request=props.request;if(!request||request.id===lastRequest||busy())return;lastRequest=request.id;if(request.includeContext===true)setIncludeContext(true);void ask(request.prompt,request.context,request.displayPrompt);});
  createEffect(()=>{if(!enabled()){generation++;controller?.abort();setBusy(false);props.onBusy?.(false);history.length=0;setMessages([]);}});
  let previousBodyGrant=assistPolicy().allowReadBody;createEffect(()=>{const allowed=assistPolicy().allowReadBody;if(previousBodyGrant&&!allowed){history.length=0;stop();}previousBodyGrant=allowed;});
  let lastStop=props.stopKey;createEffect(()=>{const key=props.stopKey;if(key!==lastStop){lastStop=key;stop();}});
  function stop():void{generation++;controller?.abort();controller=undefined;setBusy(false);props.onBusy?.(false);snapshot();}


  /** Replace one message in place (used to grow the reply as tokens arrive). */
  function patch(id: string, next: (m: ChatMessage) => ChatMessage): void {
    setMessages((prev) => prev.map((m) => (m.id === id ? next(m) : m)));
  }

  async function ask(externalPrompt?:string,externalContext?:readonly ContextItem[],displayPrompt?:string): Promise<void> {
    const prompt = (externalPrompt??draft()).trim().slice(0,8000);
    if (prompt.length === 0 || busy()) return;
    setError(null);
    const policy=assistPolicy();if(!policy.enabled)return;
    const turn=++generation;
    controller=new AbortController();
    const context=policy.includeMessageContext&&includeContext()?(externalContext??props.context??[]).slice(0,policy.contextLimit):[];
    const scope=JSON.stringify(context.map(item=>[item.account,item.folder,item.kind]));
    // History is only forwarded for a single unchanged provenance boundary.
    const scopes=new Set(context.map(item=>JSON.stringify([item.account,item.folder,item.kind])));
    const previous=scopes.size<=1&&policy.historyLimit>0?history.filter(row=>row.scope===scope&&(policy.allowReadBody||row.bodyAccess===false||row.bodyAccess===undefined&&row.scope==='[]')).slice(-policy.historyLimit).map(row=>row.item):[];
    // The reply bubble is created empty and grows with the stream, so a long model
    // turn shows progress instead of an unexplained pause.
    followTranscript=true;
    const replyId = nextId();
    setMessages((prev) => [
      ...prev,
      { id: nextId(), role: 'user', text: displayPrompt??prompt,contextCount:context.length+previous.length },
      { id: replyId, role: 'assistant', text: '' },
    ]);
    setDraft('');if(externalPrompt===undefined)props.onPrompt?.(prompt,context);
    setBusy(true);props.onBusy?.(true);
    try {
      const result = await props.service.invoke(
        { capability: 'assistant', prompt:assistantPrompt(prompt,policy), context:[...previous,...context] },
        (delta) => {if(turn===generation&&assistPolicy().streaming)patch(replyId, (m) => ({ ...m, text: m.text + delta }));},
        controller.signal,
      );
      if(turn!==generation)return;props.onDisclosure?.(result.disclosure);
      // The accumulated text is authoritative (a non-streaming endpoint sends no
      // deltas at all); proposals only ever arrive with the terminal frame.
      patch(replyId, (m) => ({ ...m, text: result.text, actions: result.actions,disclosure:result.disclosure }));
      if(scopes.size<=1){const provenance=context[0]??{account:preferenceAccount()?.id??'',folder:'',kind:'plain' as const};history.push({scope,bodyAccess:policy.allowReadBody,item:{...provenance,text:`User: ${prompt}\nAssistant: ${result.text}`.slice(0,12000)}});while(history.length>30)history.shift();}
      snapshot();if(assistPolicy().agentMode)queueMicrotask(()=>{if(turn===generation)props.onActions?.(result.actions);});
    } catch {
      if(turn!==generation)return;
      setMessages((prev) => prev.filter((m) => m.id !== replyId));
      setError(t('assist-error'));props.onInvokeError?.();
    } finally {
      if(turn===generation){setBusy(false);props.onBusy?.(false);controller=undefined;}
    }
  }

  // Render NOTHING when the assistant capability is not available (§14 hard-hide).
  return (
    <Show when={enabled()}>
      <section class={css.panel} data-module="assist" aria-label={t('assist-panel-label')}>
        <div class={css.section}>
          <h2 class={css.heading}>{t('assist-heading')}</h2>
          <Disclosure config={props.config} collapsible />
          <div class={css.toolbar}>
            <label class={css.meta}><input type="checkbox" checked={includeContext()&&assistPolicy().includeMessageContext} disabled={!assistPolicy().includeMessageContext||busy()} onChange={e=>setIncludeContext(e.currentTarget.checked)}/>{t('assist-include-context',{count:Math.min(props.context?.length??0,assistPolicy().contextLimit)})}</label>
            <button type="button" class={css.ghost} disabled={busy()||messages().length===0} onClick={()=>{history.length=0;setMessages([]);setError(null);snapshot();}}>{t('assist-clear-chat')}</button>
            <label class={css.meta}><input type="checkbox" checked={assistPolicy().streaming} disabled={busy()||settings()['assistant.streaming']?.locked===true||!settings()['assistant.streaming']} onChange={e=>void writeSetting('assistant.streaming',e.currentTarget.checked).catch(()=>setError(t('assist-error')))}/>{t('assist-streaming-toggle')}</label>
            <Show when={responding()}><button type="button" class={css.ghost} onClick={()=>{stop();props.onStop?.();}}>{t('assist-stop')}</button></Show>
          </div>

          <div ref={transcriptElement} onScroll={()=>{if(transcriptElement)followTranscript=transcriptElement.scrollHeight-transcriptElement.scrollTop-transcriptElement.clientHeight<64;}} aria-busy={busy()} class={css.transcript} role="log" tabIndex={0} aria-label={t('assist-transcript-label')}>
            <For each={messages()}>
              {(m) => (
                <div class={m.role === 'user' ? css.bubbleUser : css.bubbleAssistant} data-role={m.role}>
                  {/* Model / user text — `dir="auto"` isolates its bidi run. */}
                  <p class={css.prose} dir="auto">
                    {m.text}
                  </p>
                  <Show when={m.contextCount!==undefined}><p class={m.role==='user'?css.userMeta:css.meta}>{t('assist-turn-context',{count:m.contextCount??0})}</p></Show>
                  <Show when={m.disclosure}>{disclosure=><details class={css.meta}><summary>{t('assist-turn-disclosure')}</summary><p>{disclosure().endpointHost}</p><ul><For each={disclosure().sent}>{item=><li>{item}</li>}</For></ul><Show when={disclosure().withheld.length}><p>{t('assist-turn-withheld')}</p><ul><For each={disclosure().withheld}>{item=><li>{item}</li>}</For></ul></Show></details>}</Show>
                  <For each={m.actions ?? []}>
                    {(action) => (
                      <div class={css.proposal} data-testid="proposed-action">
                        <span class={css.subHeading}>{t('assist-proposed-action')}</span>
                        <p class={css.prose} dir="auto">
                          {action.summary}
                        </p>
                        <Show when={action.wouldSend}>
                          <p class={css.meta}>{t('assist-outbox-note')}</p>
                        </Show>
                        <div class={css.row}>
                          {/* Review only — the assistant never sends. The label is
                              intentionally "Review", never "Send". */}
                          <button
                            type="button"
                            class={css.ghost}
                            disabled={props.onReviewAction === undefined||busy()}
                            onClick={() => props.onReviewAction?.(action)}
                          >
                            {action.wouldSend ? t('assist-review-outbox') : t('assist-review')}
                          </button>
                        </div>
                      </div>
                    )}
                  </For>
                </div>
              )}
            </For>
            <Show when={messages().length === 0}>
              <p class={css.meta}>{t('assist-empty')}</p>
            </Show>
          </div>

          <Show when={error() !== null}>
            <p class={css.error} role="alert">
              {error()}
            </p>
          </Show>

          <form
            class={css.row}
            onSubmit={(e) => {
              e.preventDefault();
              void ask();
            }}
          >
            <textarea
              onKeyDown={event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();event.stopPropagation();void ask();}}}
              rows={2}
              maxLength={8000}
              class={`${css.input} ${css.askInput}`}
              aria-label={t('assist-input-label')}
              placeholder={t('assist-input-placeholder')}
              value={draft()}
              onInput={(e) => setDraft(e.currentTarget.value)}
              disabled={busy()}
            />
            <Show when={assistPolicy().allowDictation&&!busy()}><Dictation config={props.config} service={props.service} onTranscript={text=>setDraft(old=>(old?old+' ':'')+text)}/></Show>
            <button type="submit" class={css.button} disabled={busy() || draft().trim().length === 0}>
              {busy() ? t('assist-thinking') : t('assist-ask')}
            </button>
          </form>
        </div>
      </section>
    </Show>
  );
}
