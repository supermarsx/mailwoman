import {EmptyFolderDialog} from '../../components/EmptyFolderDialog.tsx';
import {emptyAbility,type EmptyAbility} from '../../api/emptyFolder.ts';
import {createConfiguredClient} from '../../api/transport.ts';
import type {Mailbox} from '../../api/jmap-types.ts';
import {readToolMessage,prepareUnsubscribe,unsubscribeToolMessage,type PreparedUnsubscribe} from './mailTools.ts';
import type {ChatSnapshot} from './chatHistory.ts';
import {ActionReview} from './ActionReview.tsx';
import {requestCompose} from '../../state/pendingCompose.ts';
import {escapeHtml} from '../../viewers/sandbox.ts';
import {createSignal,onCleanup,For,Show,type JSX} from 'solid-js';
import {useApp} from '../../state/context.ts';
import {preferenceAccount,preferenceAccountIsCurrent,observePreferenceAccount,type PreferenceAccount} from '../../api/accountPreferenceLifecycle.ts';
import {settings,writeSetting} from '../../api/settings.ts';
import {requestSettings} from '../../state/settingsRequest.ts';
import {apiFetch} from '../../api/http.ts';
import {withBase} from '../../api/basePath.ts';
import {t} from '../../i18n';
import {ConfirmDialog} from '../../screens/Admin/shell/ConfirmDialog.tsx';
import {AssistPanel,type AssistPromptRequest} from './AssistPanel.tsx';
import {reviewAction,type ReviewedAction} from './actions.ts';
import {assistPolicy,canSkipConfirmation,ASSIST_WRITABLE_SETTINGS,type AssistTrigger} from './policy.ts';
import {autoTagContext,type ContextItem,type ProposedAction} from './types.ts';
import * as css from './styles.css.ts';

export function AssistantWorkspace(props:{context:readonly ContextItem[];onOpenMessage:(id:string)=>void;initial?:ChatSnapshot;onSnapshot?:(snapshot:ChatSnapshot)=>void;beforeReview?:()=>void;active?:boolean}):JSX.Element{
 const app=useApp();
 type Proposal={action:ProposedAction;checked:ReviewedAction;owner:PreferenceAccount;visibleIds?:string[];unsubscribe?:PreparedUnsubscribe};
 const [review,setReview]=createSignal<Proposal|null>(null);
 const [empty,setEmpty]=createSignal<{box:Mailbox;ability:EmptyAbility}|null>(null);
 const [toolBusy,setToolBusy]=createSignal(false);
 let pending:ProposedAction[]=[],reviewIntent=0;
 const [agentSteps,setAgentSteps]=createSignal(0),[agentStopped,setAgentStopped]=createSignal(false);
 const controller=new AbortController();
 const [result,setResult]=createSignal('');
 const [resultContext,setResultContext]=createSignal<ContextItem[]>([]);
 let lastQuestion='';
 const [request,setRequest]=createSignal<AssistPromptRequest|null>(null);
 const [working,setWorking]=createSignal(false);
 const cooldowns=new Map<string,number>();
 const active=()=>app.assist.can('assistant')&&assistPolicy().enabled;
 function trigger(rule:AssistTrigger,context:readonly ContextItem[]=props.context,quiet=false,toolRequest=false):boolean{
  if(!active()||!assistPolicy().allowTriggers||!rule.enabled||(!toolRequest&&(working()||toolBusy()||review()||empty())))return false;
  const owner=preferenceAccount();if(!owner)return false;
  const key=`${owner.generation}:${rule.id}`,now=Date.now();
  if(now-(cooldowns.get(key)??0)<rule.cooldownMinutes*60000){if(!quiet){setResult(t('assist-trigger-wait'));setResultContext([]);}return false;}
  cooldowns.set(key,now);lastQuestion=rule.prompt;
  setRequest({id:crypto.randomUUID(),prompt:rule.prompt,context:context.slice(0,assistPolicy().contextLimit)});return true;
 }
 const unsubscribe=app.onIncomingMail?.(batch=>{
  if(props.active===false||!preferenceAccountIsCurrent(batch.owner)||batch.accountId!==app.accountId()||batch.target)return;
  const policy=assistPolicy();if(!active()||!policy.allowTriggers)return;
  const rule=policy.triggers.find(row=>row.enabled&&row.event==='incoming'&&Date.now()-(cooldowns.get(`${batch.owner.generation}:${row.id}`)??0)>=row.cooldownMinutes*60000);if(!rule)return;
  // New-mail triggers propose actions only, while this workspace is open.
  trigger(rule,batch.messages.slice(0,policy.contextLimit).map(email=>({...autoTagContext(batch.accountId,email.mailboxIds,email.subject,email.preview),text:`Message ID: ${email.id}\nSender: ${email.from?.[0]?.email??''}\n${email.subject}\n${email.preview??''}`})),true);
 });
 const off=observePreferenceAccount(()=>{reviewIntent++;setToolBusy(false);setWorking(false);setReview(null);setEmpty(null);pending=[];setAgentSteps(0);setAgentStopped(false);setRequest(null);setResult('');setResultContext([]);lastQuestion='';cooldowns.clear();});
 onCleanup(()=>{controller.abort();unsubscribe?.();off();});
 function proposalFor(action:ProposedAction):Proposal|null{
  const checked=reviewAction(action),owner=preferenceAccount();
  return active()&&checked&&owner?{action,checked,owner,...(checked.tool==='selection.all'?{visibleIds:app.listMessages().map(email=>email.id)}:{})}:null;
 }
 function propose(action:ProposedAction):void{
  const proposal=proposalFor(action);
  if(!proposal){setResult(t('assist-action-unavailable'));setResultContext([]);return;}
  props.beforeReview?.();
  const intent=++reviewIntent;
  if(proposal.checked.tool==='mail.unsubscribe'){
   setToolBusy(true);void prepareUnsubscribe(app,String(proposal.checked.arguments['id']),proposal.owner,controller.signal).then(target=>{if(intent===reviewIntent&&preferenceAccountIsCurrent(proposal.owner)&&active())setReview({...proposal,unsubscribe:target});}).catch(()=>{if(intent===reviewIntent&&preferenceAccountIsCurrent(proposal.owner)){pending=[];setResult(t('assist-action-failed'));}}).finally(()=>{if(intent===reviewIntent)setToolBusy(false);});
  }else setReview(proposal);
 }
 function receiveActions(actions:readonly ProposedAction[]):void{
  if(!assistPolicy().agentMode||agentStopped()||toolBusy())return;
  pending=actions.slice(0,8).filter(action=>!!proposalFor(action));
  if(actions.length&&!pending.length)setResult(t('assist-action-unavailable'));
  nextAction();
 }
 function nextAction():void{
  if(!assistPolicy().agentMode||agentStopped()||toolBusy()||review()||empty())return;
  if(agentSteps()>=assistPolicy().agentMaxSteps){pending=[];setResult(t('assist-agent-limit'));return;}
  const action=pending.shift();if(!action)return;const proposal=proposalFor(action);if(!proposal){nextAction();return;}
  if(canSkipConfirmation(proposal.checked.tool))void perform(proposal).catch(()=>{pending=[];setResult(t('assist-action-failed'));});else propose(action);
 }
 async function apply():Promise<void>{const proposal=review();if(proposal)await perform(proposal);}
 async function perform(proposal:Proposal):Promise<void>{
  if(toolBusy()||!preferenceAccountIsCurrent(proposal.owner)||!active())throw new Error('stale');
  const checked=reviewAction(proposal.action);if(!checked||JSON.stringify(checked)!==JSON.stringify(proposal.checked))throw new Error('policy changed');
  if(proposal.visibleIds&&JSON.stringify(proposal.visibleIds)!==JSON.stringify(app.listMessages().map(email=>email.id)))throw new Error('visible selection changed');
  setToolBusy(true);
  try{
  const a=checked.arguments;
  let output=t('assist-action-completed');
  let context:ContextItem[]=[];
  switch(checked.tool){
  case 'drafts.create':requestCompose({mode:'new',to:String(a['to']),cc:'',subject:String(a['subject']),bodyText:String(a['body']),bodyHtml:escapeHtml(String(a['body'])).replace(/\n/g,'<br>'),inReplyTo:[],references:[],quotesDecrypted:false,attachments:[]});break;
  case 'mail.search':await app.searchMessages(String(a['query']));output=t('assist-search-opened');context=app.listMessages().slice(0,assistPolicy().contextLimit).map(email=>({...autoTagContext(proposal.owner.id,email.mailboxIds,email.subject,email.preview),text:JSON.stringify({id:email.id,sender:email.from,subject:email.subject,preview:email.preview}).slice(0,12000)}));break;
  case 'mail.read':{const value=await readToolMessage(app,String(a['id']),proposal.owner,controller.signal,assistPolicy().allowReadBody);props.onOpenMessage(String(a['id']));context=[value.context];break;}
  case 'mail.related':{const value=await readToolMessage(app,String(a['id']),proposal.owner,controller.signal);const sender=value.email.from?.[0]?.email;if(!sender)throw new Error('sender unavailable');await app.searchMessageField('from',sender);output=t('assist-search-opened');context=app.listMessages().slice(0,assistPolicy().contextLimit).map(email=>({...autoTagContext(proposal.owner.id,email.mailboxIds,email.subject,email.preview),text:JSON.stringify({id:email.id,sender:email.from,subject:email.subject,preview:email.preview})}));break;}
  case 'mail.move':{const folder=app.mailboxes().find(box=>box.id===a['folderId']&&box.myRights?.mayAddItems!==false&&box.mailwomanSearchQuery===undefined);if(!folder)throw new Error('folder unavailable');await app.moveMessage(a['ids'] as string[],folder.id);break;}
  case 'mail.markRead':await app.markRead(a['ids'] as string[],a['read']===true);break;
  case 'mail.delete':await app.trashMessage(a['ids'] as string[]);break;
  case 'selection.set':{const ids=a['ids'] as string[];if(ids.some(id=>!app.listMessages().some(email=>email.id===id)))throw new Error('selection unavailable');app.setSelection(ids);output=t('assist-selection-changed',{count:ids.length});break;}
  case 'selection.all':app.selectAllInView();output=t('assist-selection-changed',{count:app.listMessages().length});break;
  case 'selection.clear':app.clearSelection();output=t('assist-selection-changed',{count:0});break;
  case 'folders.empty':{const box=app.mailboxes().find(box=>box.id===a['folderId']);if(!box)throw new Error('folder unavailable');const session=await createConfiguredClient().session();if(!preferenceAccountIsCurrent(proposal.owner))throw new Error('stale');props.beforeReview?.();setEmpty({box,ability:emptyAbility(session,proposal.owner.id)});output=t('assist-empty-review-opened');break;}
  case 'mail.unsubscribe':{if(!proposal.unsubscribe)throw new Error('unsubscribe review required');const method=await unsubscribeToolMessage(app,String(a['id']),proposal.owner,controller.signal,proposal.unsubscribe);if(method==='reader')props.onOpenMessage(String(a['id']));output=t(`assist-unsubscribe-${method}`);break;}
  case 'outbox.list':{await app.refreshOutbox();const messages=app.outboxMessages();output=JSON.stringify(app.outbox().slice(0,50).map(row=>({id:row.id,emailId:row.emailId,subject:messages[row.emailId]?.subject??null,undoStatus:row.undoStatus,sendAt:row.sendAt})),null,2);break;}
  case 'folders.list':output=app.mailboxes().map(box=>`${box.id}: ${box.name}`).join('\n');context=app.mailboxes().slice(0,assistPolicy().contextLimit).map(box=>({account:proposal.owner.id,folder:box.id,kind:'plain',text:JSON.stringify({folder:box.id,name:box.name})}));break;
  case 'mail.archive':await app.archiveMessage(a['ids'] as string[],{standard:true});break;
  case 'mail.smartArchive':await app.smartArchiveMessage(a['ids'] as string[]);break;
  case 'settings.list':output=ASSIST_WRITABLE_SETTINGS.filter(key=>settings()[key]).map(key=>`${key}: ${JSON.stringify(settings()[key]?.value)}${settings()[key]?.locked?' 🔒':''}`).join('\n');break;
  case 'settings.set':await writeSetting(String(a['key']),a['value']);break;
  case 'index.status':{const response=await apiFetch(withBase('/api/assist/index'));if(!response.ok)throw new Error('index status unavailable');const status=await response.json() as {documents:number;messages:number;busy:boolean};output=t('assist-index-status',{documents:status.documents,messages:status.messages,busy:status.busy?t('assist-index-busy'):t('assist-index-idle')});break;}
  case 'index.rebuild':{
   const response=await apiFetch(withBase('/api/assist/index/rebuild'),{method:'POST',headers:proposal.owner.storageAuthority?{'x-mailwoman-storage-authority':proposal.owner.storageAuthority}:{}});
   if(!response.ok)throw new Error('index rebuild refused');
   const summary=await response.json() as {indexed:number;failed:number};output=t('assist-index-completed',{indexed:summary.indexed,failed:summary.failed});break;
  }
  case 'triggers.list':output=assistPolicy().triggers.map(rule=>`${rule.id}: ${rule.name} (${rule.event}, ${rule.enabled})`).join('\n');break;
  case 'triggers.run':{const rule=assistPolicy().triggers.find(row=>row.id===a['id']);if(!rule||!rule.enabled)throw new Error('trigger unavailable');if(!trigger(rule,props.context,false,true))output=t('assist-trigger-wait');break;}
  }
  if(!preferenceAccountIsCurrent(proposal.owner))return;
  const nextContext=context.length?context:[{account:proposal.owner.id,folder:'',kind:'plain' as const,text:`${checked.tool} result:\n${output}`.slice(0,12000)}];
  setResult(output);setResultContext(nextContext);setReview(null);
  if(assistPolicy().agentMode&&!agentStopped()){setAgentSteps(old=>old+1);
   if(!pending.length&&agentSteps()<assistPolicy().agentMaxSteps&&assistPolicy().includeMessageContext&&checked.tool!=='folders.empty'&&checked.tool!=='triggers.run')setRequest({id:crypto.randomUUID(),prompt:`Original user request: ${lastQuestion}\nUse these tool results to continue. Propose another action only if needed.`,context:nextContext,includeContext:true,displayPrompt:t('assist-agent-next-step')});
  }
  }finally{setToolBusy(false);queueMicrotask(nextAction);}
 }
 return <Show when={active()}><div class={css.field}>
  <p class={css.meta}>{assistPolicy().agentMode?t('assist-agent-active',{steps:agentSteps(),max:assistPolicy().agentMaxSteps}):t('assist-agent-review-mode')}</p>
  <AssistPanel disabled={toolBusy()} {...(props.initial?{initial:props.initial}:{})} {...(props.onSnapshot?{onSnapshot:props.onSnapshot}:{})} onActions={receiveActions} config={app.assist.config()} service={app.assist.service} context={props.context} request={request()} onBusy={setWorking} onReviewAction={propose} onPrompt={prompt=>{lastQuestion=prompt;pending=[];setAgentSteps(0);setAgentStopped(false);}} onDisclosure={value=>app.assist.recordDisclosure?.('assistant',value)}/>
  <div class={css.toolbar}><Show when={assistPolicy().agentMode}><button type="button" class={css.ghost} disabled={agentStopped()} onClick={()=>{setAgentStopped(true);pending=[];setReview(null);setResult(t('assist-agent-stopped'));}}>{t('assist-agent-stop')}</button></Show><button class={css.ghost} type="button" onClick={()=>{props.beforeReview?.();requestSettings('assistant');}}>{t('assist-settings-title')}</button><Show when={assistPolicy().allowTriggers}><For each={assistPolicy().triggers.filter(rule=>rule.enabled)}>{rule=><button class={css.ghost} type="button" disabled={working()} onClick={()=>trigger(rule)}>{t('assist-run-trigger',{name:rule.name})}</button>}</For></Show></div>
  <Show when={result()}><div class={css.proposal} role="status"><p class={css.prose} dir="auto">{result()}</p><p class={css.meta}>{t('assist-share-result-help')}</p><div class={css.toolbar}><button type="button" class={css.ghost} disabled={working()||!assistPolicy().includeMessageContext||!resultContext().length} onClick={()=>setRequest({id:crypto.randomUUID(),prompt:`Original user request: ${lastQuestion}\nUse the supplied tool results to continue answering that request. Propose further actions only if necessary.`,context:resultContext(),includeContext:true,displayPrompt:t('assist-share-result')})}>{t('assist-share-result')}</button><button type="button" class={css.ghost} onClick={()=>{setResult('');setResultContext([]);}}>{t('assist-dismiss-result')}</button></div></div></Show>
  <Show when={empty()} keyed>{value=><EmptyFolderDialog box={value.box} ability={value.ability} onClose={()=>setEmpty(null)} onEmptied={()=>{setEmpty(null);setResult(t('assist-empty-completed'));void app.refreshFolders();void app.refreshCurrentMailbox();}}/>}</Show>
  <ConfirmDialog open={!!review()} title={t('assist-review-action-title')} body={t('assist-review-action-help')} danger={review()?.checked.tool==='mail.delete'||review()?.checked.tool==='folders.empty'} confirmLabel={t('assist-confirm-action')} onCancel={()=>{setReview(null);pending=[];}} onConfirm={apply} describeError={()=>t('assist-action-failed')}>
   <Show when={review()}>{proposal=><ActionReview action={proposal().checked} {...(proposal().unsubscribe?{unsubscribe:proposal().unsubscribe!}:{})}/>}</Show>
  </ConfirmDialog>
 </div></Show>;
}
