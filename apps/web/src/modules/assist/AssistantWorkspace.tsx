import { uuidv7 } from '../../platform/uuid.ts';
import {GoalPanel} from './GoalPanel.tsx';
import {goalStore} from './goalStore.ts';
import {createAgentGoal,goalBudget,goalEvent,goalPrompt,goalRetry,goalRequestStarted,goalToolStarted,goalToolFinished,goalTurn,resumeGoal,terminalGoal,updateGoalTasks,validAgentGoal,type AgentGoal,type GoalTask} from './agentGoals.ts';
import {EmptyFolderDialog} from '../../components/EmptyFolderDialog.tsx';
import {emptyAbility,type EmptyAbility} from '../../api/emptyFolder.ts';
import {createConfiguredClient} from '../../api/transport.ts';
import type {Mailbox} from '../../api/jmap-types.ts';
import {readToolMessage,prepareUnsubscribe,unsubscribeToolMessage,type PreparedUnsubscribe} from './mailTools.ts';
import type {ChatSnapshot} from './chatHistory.ts';
import {ActionReview} from './ActionReview.tsx';
import {requestCompose} from '../../state/pendingCompose.ts';
import {escapeHtml} from '../../viewers/sandbox.ts';
import {createSignal,createEffect,createUniqueId,onCleanup,For,Show,type JSX} from 'solid-js';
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

export function AssistantWorkspace(props:{workspaceId?:string;context:readonly ContextItem[];onOpenMessage:(id:string)=>void;initial?:ChatSnapshot;onSnapshot?:(snapshot:ChatSnapshot)=>void;beforeReview?:()=>void;active?:boolean}):JSX.Element{
 const app=useApp(),workspaceId=props.workspaceId??createUniqueId();
 const [goal,setGoal]=createSignal<AgentGoal|null>(null),[savedGoals,setSavedGoals]=createSignal<AgentGoal[]>([]),[goalError,setGoalError]=createSignal(''),[stopKey,setStopKey]=createSignal(0);
 let persistence:ReturnType<typeof goalStore>|undefined;
 let runRevision=0,toolOperation=0,lastGoalRequest:{prompt:string;context:readonly ContextItem[]}|null=null;
 const limits=()=>({turns:assistPolicy().agentGoalMaxTurns,steps:assistPolicy().agentMaxSteps,retries:assistPolicy().agentGoalMaxRetries});
 type Proposal={action:ProposedAction;checked:ReviewedAction;owner:PreferenceAccount;revision:number;visibleIds?:string[];unsubscribe?:PreparedUnsubscribe};
 const [review,setReview]=createSignal<Proposal|null>(null);
 const [empty,setEmpty]=createSignal<{box:Mailbox;ability:EmptyAbility;owner:PreferenceAccount;revision:number}|null>(null);
 const [toolBusy,setToolBusy]=createSignal(false);
 let pending:ProposedAction[]=[],reviewIntent=0;
 const [agentSteps,setAgentSteps]=createSignal(0),[agentStopped,setAgentStopped]=createSignal(false);
 let controller=new AbortController();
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
  cooldowns.set(key,now);lastQuestion=rule.prompt;if(!toolRequest)beginGoal(rule.prompt,false,context);
  setRequest({id:uuidv7(),prompt:rule.prompt,context:context.slice(0,assistPolicy().contextLimit)});return true;
 }
 const unsubscribe=app.onIncomingMail?.(batch=>{
  if(props.active===false||!preferenceAccountIsCurrent(batch.owner)||batch.accountId!==app.accountId()||batch.target)return;
  const policy=assistPolicy();if(!active()||!policy.allowTriggers)return;
  const rule=policy.triggers.find(row=>row.enabled&&row.event==='incoming'&&Date.now()-(cooldowns.get(`${batch.owner.generation}:${row.id}`)??0)>=row.cooldownMinutes*60000);if(!rule)return;
  // New-mail triggers propose actions only, while this workspace is open.
  trigger(rule,batch.messages.slice(0,policy.contextLimit).map(email=>({...autoTagContext(batch.accountId,email.mailboxIds,email.subject,email.preview),text:`Message ID: ${email.id}\nSender: ${email.from?.[0]?.email??''}\n${email.subject}\n${email.preview??''}`})),true);
 });
 const off=observePreferenceAccount(owner=>{controller.abort();controller=new AbortController();persistence=owner?goalStore(owner,undefined,()=>assistPolicy().agentPersistence&&assistPolicy().agentGoals):undefined;runRevision++;toolOperation++;setStopKey(value=>value+1);setGoal(null);setSavedGoals([]);setGoalError('');lastGoalRequest=null;reviewIntent++;setToolBusy(false);setWorking(false);setReview(null);setEmpty(null);pending=[];setAgentSteps(0);setAgentStopped(false);setRequest(null);setResult('');setResultContext([]);lastQuestion='';cooldowns.clear();if(owner&&assistPolicy().agentPersistence){const loadRevision=runRevision;void persistence!.list(workspaceId,assistPolicy().agentGoalRetentionDays).then(rows=>{if(preferenceAccountIsCurrent(owner)){setSavedGoals(previous=>[...previous,...rows.filter(row=>!previous.some(current=>current.id===row.id))].sort((a,b)=>b.updatedAt-a.updatedAt).slice(0,20));if(loadRevision===runRevision&&!goal())setGoal(rows[0]??null);}}).catch(()=>{if(preferenceAccountIsCurrent(owner))setGoalError(t('assist-goal-storage-error'));});}});
 onCleanup(()=>{controller.abort();unsubscribe?.();off();});
 function saveGoal(next:AgentGoal):void{setGoal(next);setSavedGoals(previous=>[next,...previous.filter(row=>row.id!==next.id)].slice(0,20));const owner=preferenceAccount();if(!owner||!assistPolicy().agentPersistence)return;void persistence?.save(next,assistPolicy().agentGoalRetentionDays).then(saved=>{if(!saved&&preferenceAccountIsCurrent(owner))setGoalError(t('assist-goal-storage-error'));}).catch(()=>{if(preferenceAccountIsCurrent(owner))setGoalError(t('assist-goal-storage-error'));});}
 function queueGoal(next:AgentGoal,context:readonly ContextItem[]=props.context):void{if(next.status!=='running'||!active()||!assistPolicy().agentMode||!assistPolicy().agentGoals)return;if(!goalBudget(next,limits())){saveGoal(goalEvent(next,'limited','limited'));setAgentStopped(true);return;}lastGoalRequest={prompt:goalPrompt(next),context};setRequest({id:uuidv7(),...lastGoalRequest,displayPrompt:t('assist-agent-next-step')});}
 function beginGoal(objective:string,send:boolean,context:readonly ContextItem[]=props.context):void{if(!active()||!assistPolicy().agentMode||!assistPolicy().agentGoals)return;const owner=preferenceAccount();if(!owner)return;try{const next=createAgentGoal(objective,owner,workspaceId);runRevision++;pending=[];setReview(null);setEmpty(null);setGoalError('');setAgentSteps(0);setAgentStopped(false);saveGoal(next);lastQuestion=objective;lastGoalRequest={prompt:objective,context};if(send)queueGoal(next,context);}catch{setGoalError(t('assist-goal-source-error'));}}
 function stopGoal(status:'paused'|'cancelled'|'blocked'='paused'):void{controller.abort();controller=new AbortController();runRevision++;reviewIntent++;setStopKey(value=>value+1);setRequest(null);setAgentStopped(true);pending=[];setReview(null);setEmpty(null);lastGoalRequest=null;const current=goal();if(current&&!terminalGoal(current.status))saveGoal(goalEvent(current,status,status));}
 function resumeSaved(next:AgentGoal):void{const owner=preferenceAccount();if(toolBusy()||working()||!owner||!validAgentGoal(next,owner,workspaceId)||!active()||!assistPolicy().agentMode||!assistPolicy().agentGoals)return;const resumed=resumeGoal(next,limits());runRevision++;pending=[];setReview(null);setAgentSteps(resumed.steps);setAgentStopped(resumed.status!=='running');saveGoal(resumed);queueGoal(resumed);}
 function failedInvocation():void{const current=goal();if(!current||current.status!=='running'||!lastGoalRequest)return;const next=goalRetry(current,limits());saveGoal(next);if(next.status==='running'&&active()&&assistPolicy().agentMode&&assistPolicy().agentGoals)setRequest({id:uuidv7(),...lastGoalRequest,displayPrompt:t('assist-goal-retrying')});}
 createEffect(()=>{const current=goal();if(current&&['running','waiting-permission'].includes(current.status)&&(!active()||!assistPolicy().agentMode||!assistPolicy().agentGoals||props.active===false))stopGoal();});
 let policySignature:string|undefined;createEffect(()=>{const policy=assistPolicy(),signature=JSON.stringify(policy);if(policySignature!==undefined&&signature!==policySignature){const current=goal();if(current&&['running','waiting-permission'].includes(current.status))stopGoal();setResult('');setResultContext([]);}policySignature=signature;});
 createEffect(()=>{if(assistPolicy().agentPersistence)return;const owner=preferenceAccount();setSavedGoals([]);if(owner)void persistence?.clear().catch(()=>{if(preferenceAccountIsCurrent(owner))setGoalError(t('assist-goal-storage-error'));});});
 function proposalFor(action:ProposedAction):Proposal|null{
  const checked=reviewAction(action),owner=preferenceAccount();
  return active()&&checked&&owner?{action,checked,owner,revision:runRevision,...(checked.tool==='selection.all'?{visibleIds:app.listMessages().map(email=>email.id)}:{})}:null;
 }
 function propose(action:ProposedAction):void{
  const proposal=proposalFor(action);
  if(!proposal){setResult(t('assist-action-unavailable'));setResultContext([]);return;}
  props.beforeReview?.();const currentGoal=goal();if(currentGoal&&currentGoal.status==='running')saveGoal(goalEvent(currentGoal,'review','waiting-permission',proposal.checked.tool));
  const intent=++reviewIntent;
  if(proposal.checked.tool==='mail.unsubscribe'){
   setToolBusy(true);void prepareUnsubscribe(app,String(proposal.checked.arguments['id']),proposal.owner,controller.signal).then(target=>{if(intent===reviewIntent&&preferenceAccountIsCurrent(proposal.owner)&&active())setReview({...proposal,unsubscribe:target});}).catch(()=>{if(intent===reviewIntent&&preferenceAccountIsCurrent(proposal.owner)){pending=[];setResult(t('assist-action-failed'));}}).finally(()=>{if(intent===reviewIntent)setToolBusy(false);});
  }else setReview(proposal);
 }
 function receiveActions(actions:readonly ProposedAction[]):void{
  if(!assistPolicy().agentMode||agentStopped()||toolBusy())return;
  const currentGoal=goal();if(currentGoal){const next=goalTurn(currentGoal,actions.length,limits());saveGoal(next);if(next.status!=='running'){pending=[];if(next.status!=='completed')setAgentStopped(true);return;}}
  pending=actions.slice(0,8).filter(action=>!!proposalFor(action));
  if(actions.length&&!pending.length){setResult(t('assist-action-unavailable'));const current=goal();if(current)saveGoal(goalEvent(current,'blocked','blocked'));}
  nextAction();
 }
 function nextAction():void{
  if(goal()&&goal()!.status!=='running')return;
  if(!assistPolicy().agentMode||agentStopped()||toolBusy()||review()||empty())return;
  if(agentSteps()>=assistPolicy().agentMaxSteps){pending=[];setResult(t('assist-agent-limit'));const current=goal();if(current&&!terminalGoal(current.status))saveGoal(goalEvent(current,'limited','limited'));return;}
  const action=pending.shift();if(!action)return;const proposal=proposalFor(action);if(!proposal){pending=[];const current=goal();if(current&&!terminalGoal(current.status))saveGoal(goalEvent(current,'blocked','blocked'));setResult(t('assist-action-unavailable'));return;}
  if(canSkipConfirmation(proposal.checked.tool))void perform(proposal).catch(()=>{pending=[];setResult(t('assist-action-failed'));});else propose(action);
 }
 async function apply():Promise<void>{const proposal=review();if(proposal)await perform(proposal);}
 async function perform(proposal:Proposal):Promise<void>{
  if(toolBusy()||proposal.revision!==runRevision||!preferenceAccountIsCurrent(proposal.owner)||!active())throw new Error('stale');
  const checked=reviewAction(proposal.action);if(!checked||JSON.stringify(checked)!==JSON.stringify(proposal.checked)){stopGoal('blocked');throw new Error('policy changed');}
  if(proposal.visibleIds&&JSON.stringify(proposal.visibleIds)!==JSON.stringify(app.listMessages().map(email=>email.id)))throw new Error('visible selection changed');
  const operation=++toolOperation,revision=runRevision;setToolBusy(true);const currentRun=()=>revision===runRevision&&preferenceAccountIsCurrent(proposal.owner)&&active();setAgentSteps(old=>old+1);const startingGoal=goal();if(startingGoal)saveGoal(goalToolStarted(startingGoal,checked.tool,limits()));
  try{
  const a=checked.arguments;
  let output=t('assist-action-completed');
  let context:ContextItem[]=[];
  switch(checked.tool){
  case 'todo.list':case 'goal.status':{const current=goal();if(!current)throw new Error('goal unavailable');output=JSON.stringify(checked.tool==='todo.list'?current.tasks:{objective:current.objective,status:current.status,turns:current.turns,steps:current.steps});break;}
  case 'todo.plan':{const current=goal();if(!current)throw new Error('goal unavailable');saveGoal(updateGoalTasks(current,a['tasks'] as GoalTask[]));break;}
  case 'todo.update':{const current=goal();if(!current||!current.tasks.some(task=>task.id===a['id']))throw new Error('task unavailable');saveGoal(updateGoalTasks(current,current.tasks.map(task=>task.id===a['id']?{...task,status:a['status'] as GoalTask['status']}:task)));break;}

  case 'drafts.create':requestCompose({mode:'new',to:String(a['to']),cc:'',subject:String(a['subject']),bodyText:String(a['body']),bodyHtml:escapeHtml(String(a['body'])).replace(/\n/g,'<br>'),inReplyTo:[],references:[],quotesDecrypted:false,attachments:[]});break;
  case 'mail.search':await app.searchMessages(String(a['query']));output=t('assist-search-opened');context=app.listMessages().slice(0,assistPolicy().contextLimit).map(email=>({...autoTagContext(proposal.owner.id,email.mailboxIds,email.subject,email.preview),text:JSON.stringify({id:email.id,sender:email.from,subject:email.subject,preview:email.preview}).slice(0,12000)}));break;
  case 'mail.read':{const bodyAllowed=assistPolicy().allowReadBody;const value=await readToolMessage(app,String(a['id']),proposal.owner,controller.signal,bodyAllowed);if(bodyAllowed&&!assistPolicy().allowReadBody){if(revision===runRevision)stopGoal();return;}if(!currentRun())return;props.onOpenMessage(String(a['id']));context=[value.context];break;}
  case 'mail.related':{const value=await readToolMessage(app,String(a['id']),proposal.owner,controller.signal);if(!currentRun())return;const sender=value.email.from?.[0]?.email;if(!sender)throw new Error('sender unavailable');await app.searchMessageField('from',sender);output=t('assist-search-opened');context=app.listMessages().slice(0,assistPolicy().contextLimit).map(email=>({...autoTagContext(proposal.owner.id,email.mailboxIds,email.subject,email.preview),text:JSON.stringify({id:email.id,sender:email.from,subject:email.subject,preview:email.preview})}));break;}
  case 'mail.move':{const folder=app.mailboxes().find(box=>box.id===a['folderId']&&box.myRights?.mayAddItems!==false&&box.mailwomanSearchQuery===undefined);if(!folder)throw new Error('folder unavailable');await app.moveMessage(a['ids'] as string[],folder.id);break;}
  case 'mail.markRead':await app.markRead(a['ids'] as string[],a['read']===true);break;
  case 'mail.delete':await app.trashMessage(a['ids'] as string[],undefined,{moveOnly:true});break;
  case 'selection.set':{const ids=a['ids'] as string[];if(ids.some(id=>!app.listMessages().some(email=>email.id===id)))throw new Error('selection unavailable');app.setSelection(ids);output=t('assist-selection-changed',{count:ids.length});break;}
  case 'selection.all':app.selectAllInView();output=t('assist-selection-changed',{count:app.listMessages().length});break;
  case 'selection.clear':app.clearSelection();output=t('assist-selection-changed',{count:0});break;
  case 'folders.empty':{const box=app.mailboxes().find(box=>box.id===a['folderId']);if(!box)throw new Error('folder unavailable');const session=await createConfiguredClient().session();if(!currentRun())return;props.beforeReview?.();setEmpty({box,ability:emptyAbility(session,proposal.owner.id),owner:proposal.owner,revision});output=t('assist-empty-review-opened');break;}
  case 'mail.unsubscribe':{if(!proposal.unsubscribe)throw new Error('unsubscribe review required');const method=await unsubscribeToolMessage(app,String(a['id']),proposal.owner,controller.signal,proposal.unsubscribe);if(!currentRun())return;if(method==='reader')props.onOpenMessage(String(a['id']));output=t(`assist-unsubscribe-${method}`);break;}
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
  if(!preferenceAccountIsCurrent(proposal.owner)||revision!==runRevision)return;
  const nextContext=context.length?context:[{account:proposal.owner.id,folder:'',kind:'plain' as const,text:`${checked.tool} result:\n${output}`.slice(0,12000)}];
  setResult(output);setResultContext(nextContext);setReview(null);
  if(assistPolicy().agentMode&&!agentStopped()){
   const current=goal();if(current){const next=checked.tool==='folders.empty'?goalEvent(current,'review','waiting-permission'):goalToolFinished(current,checked.tool,limits());saveGoal(next);if(!pending.length&&checked.tool!=='folders.empty'&&checked.tool!=='triggers.run')queueGoal(next,nextContext);}
   else if(!pending.length&&agentSteps()<assistPolicy().agentMaxSteps&&assistPolicy().includeMessageContext&&checked.tool!=='folders.empty'&&checked.tool!=='triggers.run')setRequest({id:uuidv7(),prompt:`Original user request: ${lastQuestion}\nUse these tool results to continue. Propose another action only if needed.`,context:nextContext,includeContext:true,displayPrompt:t('assist-agent-next-step')});
  }
  }catch(error){if(preferenceAccountIsCurrent(proposal.owner)&&revision===runRevision){pending=[];const current=goal();if(current&&!terminalGoal(current.status))saveGoal(goalEvent(current,'blocked','blocked'));}throw error;
  }finally{if(operation===toolOperation)setToolBusy(false);if(revision===runRevision&&preferenceAccountIsCurrent(proposal.owner))queueMicrotask(nextAction);}
 }
 return <Show when={active()}><div class={css.field}>
  <p class={css.meta}>{assistPolicy().agentMode?t('assist-agent-active',{steps:agentSteps(),max:assistPolicy().agentMaxSteps}):t('assist-agent-review-mode')}</p>
  <GoalPanel goal={goal()} saved={savedGoals()} busy={working()||toolBusy()||!!review()||!!empty()} error={goalError()} onStart={objective=>beginGoal(objective,true)} onPause={()=>stopGoal()} onCancel={()=>stopGoal('cancelled')} onResume={resumeSaved}/>
  <AssistPanel onStop={()=>stopGoal()} stopKey={stopKey()} onInvokeError={failedInvocation} disabled={toolBusy()||!!review()||!!empty()} {...(props.initial?{initial:props.initial}:{})} {...(props.onSnapshot?{onSnapshot:props.onSnapshot}:{})} onActions={receiveActions} config={app.assist.config()} service={app.assist.service} context={props.context} request={request()} onBusy={value=>{setWorking(value);const current=goal();if(value&&current?.status==='running')saveGoal(goalRequestStarted(current,limits()));}} onReviewAction={propose} onPrompt={(prompt,context)=>{lastQuestion=prompt;pending=[];setAgentSteps(0);setAgentStopped(false);beginGoal(prompt,false,context);}} onDisclosure={value=>app.assist.recordDisclosure?.('assistant',value)}/>
  <div class={css.toolbar}><Show when={assistPolicy().agentMode}><button type="button" class={css.ghost} disabled={agentStopped()} onClick={()=>{stopGoal();setResult(t('assist-agent-stopped'));}}>{t('assist-agent-stop')}</button></Show><button class={css.ghost} type="button" onClick={()=>{props.beforeReview?.();requestSettings('assistant');}}>{t('assist-settings-title')}</button><Show when={assistPolicy().allowTriggers}><For each={assistPolicy().triggers.filter(rule=>rule.enabled)}>{rule=><button class={css.ghost} type="button" disabled={working()} onClick={()=>trigger(rule)}>{t('assist-run-trigger',{name:rule.name})}</button>}</For></Show></div>
  <Show when={result()}><div class={css.proposal} role="status"><p class={css.prose} dir="auto">{result()}</p><p class={css.meta}>{t('assist-share-result-help')}</p><div class={css.toolbar}><button type="button" class={css.ghost} disabled={working()||!assistPolicy().includeMessageContext||!resultContext().length} onClick={()=>setRequest({id:uuidv7(),prompt:`Original user request: ${lastQuestion}\nUse the supplied tool results to continue answering that request. Propose further actions only if necessary.`,context:resultContext(),includeContext:true,displayPrompt:t('assist-share-result')})}>{t('assist-share-result')}</button><button type="button" class={css.ghost} onClick={()=>{setResult('');setResultContext([]);}}>{t('assist-dismiss-result')}</button></div></div></Show>
  <Show when={empty()} keyed>{value=><EmptyFolderDialog box={value.box} ability={value.ability} onClose={()=>{if(value.revision===runRevision&&preferenceAccountIsCurrent(value.owner)){setEmpty(null);stopGoal('blocked');}}} onEmptied={()=>{if(value.revision!==runRevision||!preferenceAccountIsCurrent(value.owner))return;setEmpty(null);setResult(t('assist-empty-completed'));const current=goal();if(current){const next=goalToolFinished(current,'folders.empty',limits());saveGoal(next);if(pending.length)queueMicrotask(nextAction);else queueGoal(next,[{account:value.owner.id,folder:value.box.id,kind:'plain',text:'The approved folder-empty operation returned.'}]);}void app.refreshFolders();void app.refreshCurrentMailbox();}}/>}</Show>
  <ConfirmDialog open={!!review()} title={t('assist-review-action-title')} body={t('assist-review-action-help')} danger={review()?.checked.tool==='mail.delete'||review()?.checked.tool==='folders.empty'} confirmLabel={t('assist-confirm-action')} onCancel={()=>{stopGoal('blocked');setReview(null);pending=[];}} onConfirm={apply} describeError={()=>t('assist-action-failed')}>
   <Show when={review()}>{proposal=><ActionReview action={proposal().checked} {...(proposal().unsubscribe?{unsubscribe:proposal().unsubscribe!}:{})}/>}</Show>
  </ConfirmDialog>
 </div></Show>;
}
