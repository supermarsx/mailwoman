import {tagIconName} from './Icon.tsx';
void loadCatalog('snooze');
import {followUpActions,followUpCompletionAction} from './followUpActions.ts';
import {smartArchiveAction} from './smartArchiveActions.ts';
import {smartArchivePolicy} from '../state/smartArchive.ts';
import {requestDraftPreview,requestDraftMessagePreview} from './compose/draftPreview.ts';
import {isDraftMessage} from './draftMessage.ts';
import {resolveSnooze,snoozePresetLabel} from '../state/snooze.ts';
import {requestCustomSnooze} from './snoozeRequest.ts';
import {hasFileAttachments} from './attachmentMetadata.ts';
import {createEffect,createSignal,onCleanup,untrack,type Accessor} from 'solid-js';
import {useApp} from '../state/context.ts';
import {observePreferenceAccount,preferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import {loadCatalog,t} from '../i18n';
import {relatedSearchValue,relatedSenderDomain} from './messageSearch.ts';
import type {Email} from '../api/jmap-types.ts';
import {snoozePresets} from './MessageActions.tsx';
import {ACTION_ICONS,snoozePresetIcon} from '../actionIcons.ts';
import type {IconName} from './Icon.tsx';
import {mailFeature,mailFeatureOffTitle,spamFolderHidden} from '../state/mailFeatures.ts';
import {isSpamMessage} from '../state/spamClassification.ts';
import {copyMessageToFolder,copyText,quickPrint,replyFromList} from './messageQuickActions.ts';
import {pickerOptions} from './FolderBulkDialogs.tsx';
import {createContextMenu,type ContextAction} from './ContextMenu.tsx';
import {createConfiguredClient} from '../api/transport.ts';
import {loadAttachmentPolicy,type AttachmentPolicy} from '../api/attachmentPolicy.ts';
import {fetchMessageExtras,type MessageExtras} from './messageRelations.ts';
import {blockedReason,describe,downloadOne,downloadZip,sizeLabel} from './messageAttachmentDownload.ts';
import {focusMessageInFolder} from './messageFocus.ts';
import {formatDateWith} from '../i18n/format.ts';
import {downloadAttachmentsOf} from './messageAttachmentsBulk.ts';
import {openMessageProperties} from './properties/host.tsx';
import {messageDialogEnabled} from './properties/policy.ts';
import {exportFromMenu} from './exportDialog/openExport.ts';
import {dialogActionsFor,messageActionRows} from './messageMenuActions.ts';
import {saveRowsFor} from '../modules/contacts/saveFromMessage.rows.ts';
import {createMessageOrder} from './messageOrder.ts';
import {createConversation} from './Conversation.tsx';
/** "Always move to Focused / Other" for a message's sender (t94), while the
 * Focused inbox is on. Shared by this menu (the row menu too) and the reader. */
export function focusActions(app:Partial<Pick<ReturnType<typeof useApp>,'focusedInbox'|'senderFocus'|'alwaysMoveSender'>>,message:Email):ContextAction[] {
 const from=(message.from?.[0]?.email??'').trim();
 // An app without the Focused inbox (a detached pane's reduced state) offers nothing.
 const {focusedInbox,senderFocus,alwaysMoveSender}=app;
 if(!focusedInbox||!senderFocus||!alwaysMoveSender||!focusedInbox()||from==='')return [];
 return (['focused','other'] as const).map(tab=>({id:`focus:${tab}`,label:t(tab==='focused'?'mail-focus-always-focused':'mail-focus-always-other'),icon:tab==='focused'?ACTION_ICONS.focusFocused:ACTION_ICONS.focusOther,checked:senderFocus(from)===tab,run:()=>alwaysMoveSender(from,tab)}));
}
/** Always targets the indicated message, not an unrelated existing selection. */
/** A conversation head's menu acts on the conversation: `threadMode` says the menu was opened on a head, `threadMembers` lists the loaded messages of its thread. */
export interface ThreadMenuOptions {threadMode:Accessor<boolean>;threadMembers:(email:Email)=>Email[]}
export interface MessageOpeningOptions {actionFilter?:(action:ContextAction)=>boolean;allowRetainedMessage?:boolean;onOpenMessage?:(id:string)=>void;onOpenMessageTab?:(id:string)=>void}
export function createMessageContextMenu(email:Accessor<Email|undefined>,drafts?:{replyDraft:(emailId:string)=>{id:string}|undefined;onOpenReplyDraft?:(id:string)=>void},fetchExtras?:typeof fetchMessageExtras,threads?:ThreadMenuOptions,opening?:MessageOpeningOptions) {
  void loadCatalog('properties');
  void loadCatalog('search'); // t112: its ids show wherever it is mounted
 const app=useApp();
 const order=createMessageOrder(()=>app.showToast('error',t('mail-list-order-error')));
 const [conversationTarget,setConversationTarget]=createSignal<Email>();
 const conversation=createConversation({
  threadId:()=>conversationTarget()?.threadId??undefined,
  messageId:()=>conversationTarget()?.id,
  active:()=>conversationTarget()!==undefined,
  ...(opening?.onOpenMessage?{onOpenMessage:opening.onOpenMessage}:{}),
 });
 // Attachment parts and reply/forward targets are not in the list row: fetched once per message when the menu opens, kept for the session.
 const [extras,setExtras]=createSignal<ReadonlyMap<string,MessageExtras|'failed'>>(new Map());
 const [policy,setPolicy]=createSignal<AttachmentPolicy>();
 const requested=new Set<string>();
 const prefetch=(message:Email)=>{
  const account=app.accountId(),key=`${account}:${message.id}`;
  if(!account||requested.has(key)||!(hasFileAttachments(message)||message.keywords?.['$answered']||message.keywords?.['$forwarded']))return;
  requested.add(key);
  const sent=new Set(app.mailboxes().filter(box=>box.role==='sent').map(box=>box.id));
  void (fetchExtras??fetchMessageExtras)(createConfiguredClient(),account,message,sent).then(value=>setExtras(old=>new Map(old).set(key,value)),()=>{requested.delete(key);setExtras(old=>new Map(old).set(key,'failed'));});
  if(hasFileAttachments(message)&&!policy())void loadAttachmentPolicy().then(setPolicy,()=>undefined);
 };
 const folderOf=(related:Email)=>Object.keys(related.mailboxIds??{}).find(box=>related.mailboxIds[box]&&app.mailboxes().some(value=>value.id===box));
 const goTo=(related:Email,from?:Email)=>{const folder=folderOf(related);if(folder)void focusMessageInFolder(app,folder,related.id,{open:true,...(related.threadId!==undefined&&related.threadId===from?.threadId?{thread:true}:{})});};
 /** A conversation head acts on every loaded message of its thread: attachments grouped per message, and Go to reply / forward from the message that was answered or forwarded. */
 const threadRows=(rows:ContextAction[],members:Email[]):void=>{
  const account=app.accountId();
  const state=(member:Email)=>extras().get(`${account}:${member.id}`);
  const loadedOf=(member:Email)=>{const found=state(member);return found!==undefined&&found!=='failed'?found:undefined;};
  const who=(member:Email)=>`${formatDateWith(member.sentAt??member.receivedAt,{dateStyle:"medium",timeStyle:"short"})} · ${member.from?.[0]?.name||member.from?.[0]?.email||''}`;
  const detail=(related:Email)=>`${formatDateWith(related.sentAt??related.receivedAt,{dateStyle:"medium",timeStyle:"short"})} · ${(related.to??[]).map(a=>a.name||a.email).join(', ')||t('mail-no-recipients')}`;
  const jump=(rowId:string,keyword:string,label:string,icon:IconName,pick:(extra:MessageExtras)=>Email[],missing:string)=>{
   const sources=members.filter(member=>member.keywords?.[keyword]===true);
   if(!sources.length)return;
   const found=new Map<string,{owner:Email;value:Email}>();
   for(const owner of sources)for(const value of pick(loadedOf(owner)??{attachments:[],replies:[],forwards:[]}))if(folderOf(value)&&!found.has(value.id))found.set(value.id,{owner,value});
   const targets=[...found.values()],pending=sources.some(member=>state(member)===undefined);
   const at=rows.findIndex(row=>row.id==='forward')+1+(rows.some(row=>row.id==='open-reply-draft')?1:0)+(rowId==='go-forward'&&rows.some(row=>row.id==='go-reply')?1:0);
   if(!targets.length)rows.splice(at,0,{id:rowId,label,icon,disabled:true,title:pending?t('mail-context-searching'):missing,run:()=>{}});
   else if(targets.length===1)rows.splice(at,0,{id:rowId,label,icon,run:()=>goTo(targets[0]!.value,targets[0]!.owner)});
   else rows.splice(at,0,{id:rowId,label,icon,run:()=>{},children:targets.map((target,i)=>({id:`${rowId}:${i}`,label:`${who(target.owner)} → ${detail(target.value)}`,icon,run:()=>goTo(target.value,target.owner)}))});
  };
  jump('go-reply','$answered',t('mail-context-go-reply'),ACTION_ICONS.goReply,extra=>extra.replies,t('mail-context-reply-not-found'));
  jump('go-forward','$forwarded',t('mail-context-go-forward'),ACTION_ICONS.goForward,extra=>extra.forwards,t('mail-context-forward-not-found'));
  const withFiles=members.filter(member=>hasFileAttachments(member));
  if(!withFiles.length)return;
  const off=!mailFeature('allowDownload');
  const groups=withFiles.flatMap(member=>{const loaded=loadedOf(member);return loaded&&loaded.attachments.length?[{member,emailId:member.id,label:member.subject??'',items:loaded.attachments.map(describe)}]:[];});
  const base={icon:ACTION_ICONS.attachment,separatorBefore:true};
  if(off||!groups.length){rows.push({...base,id:'attachments',label:t('mail-context-download-attachments'),disabled:true,title:off?mailFeatureOffTitle():withFiles.some(member=>state(member)===undefined)?t('mail-context-loading-attachments'):t('mail-context-attachments-failed'),run:()=>{}});return;}
  rows.push({...base,id:'attachments',label:t('mail-context-download-attachments'),run:()=>{},children:[
   ...groups.map(group=>({id:`attachments:msg:${group.emailId}`,label:`${who(group.member)} (${group.items.length})`,icon:'attachment' as const,run:()=>{},children:[
    ...group.items.map((item,i)=>{const why=blockedReason(policy(),item);return {id:`attachments:msg:${group.emailId}:${i}`,label:`${item.name} (${sizeLabel(item)})`,icon:'attachment' as const,...(why?{disabled:true,title:why}:{title:`${item.mime} · ${sizeLabel(item)}`}),run:()=>downloadOne(app,group.emailId,item)};}),
    {id:`attachments:msg:${group.emailId}:all`,label:t('mail-context-download-all'),icon:ACTION_ICONS.downloadAll,separatorBefore:true,run:()=>downloadZip(app,[group],policy())}]})),
   {id:'attachments:all',label:t('mail-context-download-thread-attachments',{count:groups.reduce((sum,group)=>sum+group.items.length,0)}),icon:ACTION_ICONS.downloadAll,separatorBefore:true,run:()=>downloadZip(app,groups,policy())}]});
 };
 const membersOf=(message:Email):Email[]=>{const list=threads?.threadMode()?threads.threadMembers(message):[];return list.length>1?[...list].sort((a,b)=>(a.sentAt??a.receivedAt).localeCompare(b.sentAt??b.receivedAt)):[];};
 const actions=():ContextAction[]=>{
  const owner=preferenceAccount();if(!owner||owner.id!==app.accountId())return [];
  const message=app.messages().find(value=>value.id===email()?.id)??(opening?.allowRetainedMessage?email():undefined);if(!message)return [];const id=message.id;const busy=app.listLoading();
  const viewConversation=conversationTarget()?.id===id&&conversationTarget()?.threadId===message.threadId
   ?conversation.action():undefined;
  const rows:ContextAction[]=[
   {id:'open',label:t('mail-context-open-message'),icon:ACTION_ICONS.open,run:()=>opening?.onOpenMessage?opening.onOpenMessage(id):app.openMessage(id)},
   {id:'read',label:t(message.keywords?.$seen?'mail-mark-unread':'mail-mark-read'),icon:message.keywords?.$seen?ACTION_ICONS.markUnread:ACTION_ICONS.markRead,run:()=>app.markRead(id,!message.keywords?.$seen)},
   {id:'flag',label:t(message.keywords?.$flagged?'mail-unflag-message':'mail-flag-message'),icon:message.keywords?.$flagged?ACTION_ICONS.unflag:ACTION_ICONS.flag,run:()=>app.flagMessage(id,!message.keywords?.$flagged)},
   {id:'pin',label:t(message.pinned?'mail-unpin':'mail-pin'),icon:message.pinned?ACTION_ICONS.unpin:ACTION_ICONS.pin,run:()=>app.pinMessage(id,!message.pinned)},
  ];
  if(isDraftMessage(message,app.mailboxes()))rows.splice(1,0,{id:'view-draft-message',label:t('mail-draft-view'),icon:'eye',run:()=>requestDraftMessagePreview(id)});
  // Reply, reply all and forward go through the reader (it owns decryption, quoting and threading); the feature switches disable them with the usual tooltip.
  rows.splice(1,0,
   {id:'reply',label:t('mail-context-reply'),icon:'reply',separatorBefore:true,...(mailFeature('allowReply')?{}:{disabled:true,title:mailFeatureOffTitle()}),run:()=>{void replyFromList(app,id,'reply');}},
   {id:'reply-all',label:t('mail-context-reply-all'),icon:'replyAll',...(mailFeature('allowReply')?{}:{disabled:true,title:mailFeatureOffTitle()}),run:()=>{void replyFromList(app,id,'replyAll');}},
   {id:'forward',label:t('mail-context-forward'),icon:'forward',...(mailFeature('allowForward')?{}:{disabled:true,title:mailFeatureOffTitle()}),run:()=>{void replyFromList(app,id,'forward');}});
  if(opening?.onOpenMessageTab){const openTab=opening.onOpenMessageTab;rows.splice(1,0,{id:'open-tab',label:t('mail-context-open-new-tab'),icon:'openTab',run:()=>openTab(id)});}
  if(viewConversation)rows.splice(1,0,viewConversation);
  {const draft=drafts?.onOpenReplyDraft?drafts.replyDraft(id):undefined,openDraft=drafts?.onOpenReplyDraft;
   if(draft&&openDraft){const at=rows.findIndex(row=>row.id==='forward');rows.splice(at+1,0,{id:'view-reply-draft',label:t('mail-reply-draft-view'),icon:'eye',run:()=>requestDraftPreview(draft.id)},{id:'open-reply-draft',label:t('mail-reply-draft-open'),icon:'compose',run:()=>openDraft(draft.id)});}}
  const members=membersOf(message);
  if(members.length)threadRows(rows,members);
  else {const found=extras().get(`${app.accountId()}:${id}`);
   const loaded=found!==undefined&&found!=='failed'?found:undefined;
   const target=(related:Email)=>Object.keys(related.mailboxIds??{}).find(box=>related.mailboxIds[box]&&app.mailboxes().some(value=>value.id===box));
   const go=(related:Email)=>goTo(related,message);
   const detail=(related:Email)=>`${formatDateWith(related.sentAt??related.receivedAt,{dateStyle:"medium",timeStyle:"short"})} · ${(related.to??[]).map(a=>a.name||a.email).join(', ')||t('mail-no-recipients')}`;
   const jump=(rowId:string,keyword:string,label:string,icon:IconName,list:Email[]|undefined,missing:string)=>{
    if(message.keywords?.[keyword]!==true)return;
    const targets=(list??[]).filter(value=>target(value));
    const at=rows.findIndex(row=>row.id==='forward')+1+(rows.some(row=>row.id==='open-reply-draft')?1:0)+(rowId==='go-forward'&&rows.some(row=>row.id==='go-reply')?1:0);
    if(!loaded)rows.splice(at,0,{id:rowId,label,icon,disabled:true,title:found==='failed'?missing:t('mail-context-searching'),run:()=>{}});
    else if(!targets.length)rows.splice(at,0,{id:rowId,label,icon,disabled:true,title:missing,run:()=>{}});
    else if(targets.length===1)rows.splice(at,0,{id:rowId,label,icon,run:()=>go(targets[0]!)});
    else rows.splice(at,0,{id:rowId,label,icon,run:()=>{},children:targets.map((value,i)=>({id:`${rowId}:${i}`,label:detail(value),icon,run:()=>go(value)}))});
   };
   jump('go-reply','$answered',t('mail-context-go-reply'),ACTION_ICONS.goReply,loaded?.replies,t('mail-context-reply-not-found'));
   jump('go-forward','$forwarded',t('mail-context-go-forward'),ACTION_ICONS.goForward,loaded?.forwards,t('mail-context-forward-not-found'));
   if(hasFileAttachments(message)){
    const off=!mailFeature('allowDownload'),pending=!loaded;
    const items=(loaded?.attachments??[]).map(describe);
    const base={icon:ACTION_ICONS.attachment,separatorBefore:true};
    const rowFor=(item:ReturnType<typeof describe>,i:number):ContextAction=>{const why=blockedReason(policy(),item);return {id:`attachment:${i}`,label:t('mail-context-download-named',{name:item.name}),icon:'attachment',...(off||why?{disabled:true,title:off?mailFeatureOffTitle():why!}:{title:`${item.mime} · ${sizeLabel(item)}`}),run:()=>downloadOne(app,id,item)};};
    if(pending||off)rows.push({...base,id:'attachments',label:t('mail-context-download-attachments'),disabled:true,title:off?mailFeatureOffTitle():found==='failed'?t('mail-context-attachments-failed'):t('mail-context-loading-attachments'),run:()=>{}});
    else if(items.length===1)rows.push({...base,...rowFor(items[0]!,0),id:'attachments'});
    else if(items.length>1)rows.push({...base,id:'attachments',label:t('mail-context-download-attachments'),run:()=>{},children:[...items.map((item,i)=>({...rowFor(item,i),label:`${item.name} (${sizeLabel(item)})`})),{id:'attachments:all',label:t('mail-context-download-all'),icon:ACTION_ICONS.downloadAll,separatorBefore:true,run:()=>downloadZip(app,[{emailId:id,label:message.subject??id,items}],policy())}]});}}
  {const selected=app.selectedIds(),chosen=selected.has(id)&&selected.size>1?app.messages().filter(value=>selected.has(value.id)):[];
   if(chosen.some(hasFileAttachments)){
    const off=!mailFeature('allowDownload');
    rows.push({id:'attachments-selected',label:t('mail-context-download-selected-attachments',{count:chosen.filter(hasFileAttachments).length}),icon:ACTION_ICONS.downloadAll,separatorBefore:!rows.some(row=>row.id==='attachments'),...(off?{disabled:true,title:mailFeatureOffTitle()}:{}),run:()=>downloadAttachmentsOf(app,createConfiguredClient(),chosen.filter(hasFileAttachments),policy())});
   }}
  {const current=new Set(Object.keys(message.mailboxIds??{}).filter(key=>message.mailboxIds[key]));
   const targets=pickerOptions(app.mailboxes(),box=>!current.has(box.id)&&box.mailwomanSearchQuery===undefined&&box.myRights?.mayAddItems!==false&&!spamFolderHidden(box));
   const copies:ContextAction[]=[];
   if(targets.length)copies.push({id:'copy:folder',label:t('mail-context-copy-to-folder'),icon:ACTION_ICONS.copyTo,run:()=>{},children:targets.map(target=>({id:`copy:to:${target.id}`,label:target.label,icon:'folder',run:async()=>{if(!await copyMessageToFolder(app,id,target.id,app.refreshFolders))app.showToast('error',t('mail-context-failed'));}}))});
   const sender=(message.from?.[0]?.email??'').trim();
   const text=(label:string,value:string,action:string):ContextAction=>({id:`copy:${action}`,label,icon:action==='sender'?ACTION_ICONS.copySender:ACTION_ICONS.copySubject,run:async()=>{const ok=await copyText(value);app.showToast(ok?'success':'error',t(ok?'mail-context-copied':'mail-context-copy-failed'));}});
   if(sender)copies.push(text(t('mail-context-copy-sender'),sender,'sender'));
   if(message.subject)copies.push(text(t('mail-context-copy-subject'),message.subject,'subject'));
   if(copies.length)rows.push({id:'copy',label:t('mail-context-copy'),icon:ACTION_ICONS.copy,children:copies,run:()=>{}});}
  {const selected=app.selectedIds(),chosen=selected.has(id)&&selected.size>1?app.messages().filter(value=>selected.has(value.id)):[message];
   const saveRows=saveRowsFor(app,chosen);if(saveRows.length)rows.push({...saveRows[0]!,separatorBefore:true},...saveRows.slice(1));}
  if(mailFeature('allowPrint'))rows.push({id:'quick-print',label:t('mail-context-quick-print'),icon:'print',run:()=>quickPrint(app,id)});
  else rows.push({id:'quick-print',label:t('mail-context-quick-print'),icon:'print',disabled:true,title:mailFeatureOffTitle(),run:()=>{}});
  const searches:ContextAction[]=[];
  for(const field of ['from','subject'] as const){const value=relatedSearchValue(message,field);if(value)searches.push({id:`search:${field}`,label:t(field==='from'?'mail-context-search-sender':'mail-context-search-subject'),icon:field==='from'?ACTION_ICONS.searchSender:ACTION_ICONS.searchSubject,run:()=>app.searchMessageField(field,value)});}
  // t88: scope a search to the message's folder (its chip shows in the filter bar).
  {const folder=Object.keys(message.mailboxIds??{}).find(id=>message.mailboxIds[id]&&app.mailboxes().some(box=>box.id===id));if(folder)searches.push({id:'search:in',label:t('search-refine-folder'),icon:ACTION_ICONS.searchFolder,run:()=>app.searchMessageField('in',folder)});}
  const domain=relatedSenderDomain(message);if(domain&&app.supportsFromDomainSearch())searches.splice(1,0,{id:'search:from-domain',label:t('mail-context-search-domain'),icon:'domains',run:()=>app.searchMessageField('from-domain',domain)});
  if(viewConversation)searches.push({...viewConversation,separatorBefore:searches.length>0});
  if(searches.length)rows.push({id:'search',label:t('search-refine-menu'),icon:'search',separatorBefore:true,children:searches,run:()=>{}});
  // t94: the sender's Focused inbox override; the current choice is checked.
  for(const row of focusActions(app,message))rows.push(row);
  rows.push({id:'archive',label:t('mail-archive'),icon:ACTION_ICONS.archive,disabled:!app.mailboxes().some(box=>box.role==='archive'&&!message.mailboxIds[box.id]&&box.myRights?.mayAddItems!==false),run:()=>app.archiveMessage(id,{standard:true})});
  if(smartArchivePolicy().enabled){const selected=app.selectedIds();rows.push(smartArchiveAction(app,selected.has(id)&&selected.size>1?[...selected]:id));}
  if(!isSpamMessage(message,app.mailboxes())&&app.mailboxes().some(box=>box.role==='junk'&&!message.mailboxIds[box.id]&&!spamFolderHidden(box)))
   rows.push({id:'junk',label:t('mail-mark-spam'),icon:'spam',run:()=>app.markSpam(id)});
  const trash=app.mailboxes().find(box=>box.role==='trash');
  if(trash)rows.push({id:'trash',label:t(message.mailboxIds[trash.id]?'mail-trash-permanent':'mail-delete'),icon:'delete',run:()=>app.trashMessage(id)});
  // Hand-set answered / forwarded marks (the keywords an IMAP server keeps as flags too).
  {const selected=app.selectedIds(),ids=selected.has(id)&&selected.size>1?[...selected]:[id];
   const targets=app.messages().filter(value=>ids.includes(value.id));
   const all=(keyword:string)=>targets.length>0&&targets.every(value=>value.keywords?.[keyword]===true);
   const answered=all('$answered'),forwarded=all('$forwarded');
   rows.push({id:'mark-answered',label:t(answered?'mail-mark-unanswered':'mail-mark-answered'),icon:ACTION_ICONS.markAnswered,separatorBefore:true,run:()=>app.markReplyState(ids,'$answered',!answered)},
    {id:'mark-forwarded',label:t(forwarded?'mail-mark-not-forwarded':'mail-mark-forwarded'),icon:ACTION_ICONS.markForwarded,run:()=>app.markReplyState(ids,'$forwarded',!forwarded)});}
  rows.push({id:'snooze',label:t('mail-snooze'),icon:ACTION_ICONS.snooze,separatorBefore:true,run:()=>{},children:[{id:'snooze:custom',label:t('snooze-custom'),icon:ACTION_ICONS.snoozePick,run:()=>requestCustomSnooze(until=>app.snoozeMessage(id,until))},...snoozePresets().map(preset=>({id:`snooze:${preset.id}`,label:snoozePresetLabel(preset),icon:snoozePresetIcon(preset.labelId),run:()=>{const at=resolveSnooze(preset);if(at)return app.snoozeMessage(id,at);}}))]});
  if(message.snoozedUntil)rows.push({id:'unsnooze',label:t('mail-unsnooze'),icon:ACTION_ICONS.unsnooze,run:()=>app.unsnoozeMessage(id)});
  const completion=followUpCompletionAction(message,app);
  if(completion)rows.push(completion);
  rows.push({id:'followup',label:t('mail-flag'),icon:ACTION_ICONS.followUp,run:()=>{},children:followUpActions(until=>app.setFollowUp(id,until),!!message.followUpAt,completion)});
  if(app.tags().length)rows.push({id:'labels',label:t('mail-label'),icon:'tag',run:()=>{},children:app.tags().map(tag=>({id:`tag:${tag.id}`,label:tag.name,icon:tagIconName(tag.icon),swatch:tag.color,checked:message.keywords?.[tag.id]===true,run:()=>message.keywords?.[tag.id]?app.removeTag(id,tag.id):app.applyTag(id,tag.id)}))});
  if(mailFeature('allowDownload'))rows.push({id:'download' ,label:t('mail-context-download'),icon:ACTION_ICONS.export,run:()=>{if(!exportFromMenu(app,id,message))void app.exportMessage(id);}});
  {const more=messageActionRows(app,message,new Set(['standard-archive']));if(more.length)rows.push({...more[0]!,separatorBefore:true},...more.slice(1));}
  rows.push(order.contextAction());
  if(messageDialogEnabled())rows.push({id:'properties',label:t('props-menu-properties'),icon:'info',separatorBefore:true,run:()=>{openMessageProperties(message,dialogActionsFor(app,message));}});
  // Keep marking commands together without changing their message/selection
  // targets. Filing and destructive actions remain on the outer menu.
  const markIds=new Set(['read','flag','mark-answered','mark-forwarded','junk','not-spam']);
  const firstMark=rows.findIndex(row=>markIds.has(row.id));
  const marks=rows.filter(row=>markIds.has(row.id));
  const actions=rows.filter(row=>!markIds.has(row.id));
  if(marks.length)actions.splice(firstMark,0,{id:'mark-as',label:t('mail-mark-as'),icon:'check',separatorBefore:true,run:()=>{},children:marks.map(row=>({...row,separatorBefore:false}))});
  const admitted=(row:ContextAction):ContextAction|undefined=>{
   if(opening?.actionFilter?.(row)===false)return;
   const children=row.children?.map(admitted).filter((value):value is ContextAction=>value!==undefined);
   if(row.children&&children?.length===0)return;
   return {...row,...(children?{children}:{}),disabled:busy||row.disabled===true};
  };
  return actions.map(admitted).filter((value):value is ContextAction=>value!==undefined);
 };
 const menu=createContextMenu({preferenceKey:'message',label:()=>t('mail-more-actions'),scope:()=>`${app.accountId()}:${preferenceAccount()?.generation}:${app.selectedMailboxId()}:${email()?.id}:${JSON.stringify([...app.selectedIds()].sort())}`,actions,restoreFocus:trigger=>{const row=Array.from(document.querySelectorAll<HTMLElement>('.list__row')).find(value=>value.dataset['emailId']===email()?.id);const more=trigger?.classList.contains('msg-more__toggle')?row?.closest('.list__slot')?.querySelector<HTMLElement>('.msg-more__toggle'):undefined;(more??row)?.focus();},onError:()=>app.showToast('error',t('mail-context-failed'))});
 createEffect(()=>{
  const message=email();
  if(menu.isOpen()&&message)untrack(()=>{
   const current=app.messages().find(value=>value.id===message.id)??message;
   setConversationTarget(current);
   prefetch(current);
   for(const member of membersOf(current))prefetch(member);
  });
  else if(!conversation.open())queueMicrotask(()=>{
   // Selecting a leaf closes the context menu immediately before running its action.
   if(!menu.isOpen()&&!conversation.open())setConversationTarget(undefined);
  });
 });
 onCleanup(observePreferenceAccount(()=>{menu.close(false);setConversationTarget(undefined);}));
 return {...menu,actions,menu:()=> <>{menu.menu()}{conversation.dialog()}</>};
}
