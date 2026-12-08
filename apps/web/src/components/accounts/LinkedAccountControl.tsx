import {markSwitchClicked,markSwitchEnded} from '../../perf/sidebarTiming.ts';
import {parseUnifiedAvatar,setUnifiedConfig,unifiedGroups,activeUnifiedGroup,baseUnifiedPreference,unifiedAccountEnabled} from '../../state/unifiedAccountPreferences.ts';
import {toast} from '../toast/toast.ts';
import {settings} from '../../api/settings.ts';
import {requestUnifiedMailbox,unifiedMailboxActive,unifiedFolderCounts,unifiedAvailable,setUnifiedAvailable,unifiedStartup,setUnifiedStartup} from '../../state/unifiedMailbox.ts';
import {requestMailboxOpen} from '../../state/mailboxOpenRequest.ts';
import {createEffect,createMemo,createResource,createSignal,onCleanup,onMount,untrack,Show,type JSX} from 'solid-js';
import {useApp} from '../../state/context.ts';
import {observePreferenceAccount,preferenceAccount,preferenceAccountIsCurrent} from '../../api/accountPreferenceLifecycle.ts';
import {createLinkedAccountsApi,type LinkedMailboxList} from '../../api/linkedAccounts.ts';
import {listedWorkspaceMailboxes} from '../../api/workspaceMail.ts';
import {displayedFolderCounts,folderSnapshot,observedInboxUnread,watchMailboxStatus} from '../../realtime/mailboxStatus.ts';
import {loadCatalog,t} from '../../i18n/index.ts';
import {confirmShellNavigation} from '../../shell/navigationGuard.ts';
import {MailboxPicker,MailboxPlain,type MailboxChoice} from './MailboxPicker.tsx';
import {dismissFailure,isTransientFailure,showFailure} from '../recoverableAction.ts';
import {linkedAccountError} from './linkedAccountError.ts';
import {RenewAccessDialog} from './RenewAccessDialog.tsx';
import {resourceValue} from '../resourceValue.ts';
import {invalidateLinkedAccounts,linkedAccountsRevision,primaryMailboxAuthority} from '../../api/linkedMailboxSession.ts';
import {keyOf,linkOf,mailboxAvatar,mailboxNickname,orderedKeys} from '../../api/mailboxLayout.ts';
import {observeOffline} from '../../offline/runtime.ts';
import * as css from './accountIndicator.css.ts';

/** The one active-account indicator and switcher (t38 §2.3, t40, t48 k). With
 *  one mailbox it is the plain address or nickname (`full`) or a static letter
 *  (`icon`); with linked mailboxes it is the mailbox picker, in the owner's
 *  order, with live counts and an in-place status check. Linking, order, nicknames, the primary mailbox,
 *  renewing access and unlinking are managed in Settings › Linked mailboxes. */
export type AccountControlVariant='full'|'icon';

// Key last-seen local counts to both the sign-in and target storage authorities.
const [unreadSeen,setUnreadSeen]=createSignal<Readonly<Record<string,number>>>({});

// The last list this tab verified, by the sign-in mailbox's storage authority.
// Switching mailboxes remounts the control under the new mailbox's preference
// account, and its first fetch is in flight then: without this the picker
// became the plain address for that moment and the sidebar head changed size
// twice (t71). The list belongs to the sign-in mailbox, so it is the same list
// whichever of its mailboxes is open.
let lastList:{authority:string;value:LinkedMailboxList}|null=null;

/** The picker entries in the owner's order (also the shape t46 feeds counts into). */
export function mailboxChoices(list:LinkedMailboxList,unread:(linkId:string|null)=>number|null):MailboxChoice[]{
  const nick=(linkId:string|null)=>list.layout?.nicknames[keyOf(linkId)];
  const face=(linkId:string|null)=>{const avatar=list.layout?.avatars?.[keyOf(linkId)];return avatar?{avatar}:{};};
  return orderedKeys(list).map(key=>{
    const linkId=linkOf(key);
    if(linkId===null){const nickname=nick(null);return {linkId,address:list.primary.address,...(nickname?{nickname}:{}),...face(null),signIn:true,available:true,unread:unread(null)};}
    const account=list.accounts.find(item=>item.id===linkId)!;
    const nickname=nick(linkId);
    return {linkId,hidden:list.layout?.hidden?.includes(key)===true,address:account.address??account.displayName,name:account.displayName,...(nickname?{nickname}:{}),...face(linkId),
      available:list.policy.enabled&&account.status==='ready',unread:unread(linkId),
      ...(list.policy.enabled&&account.status==='reauthRequired'?{renew:true}:{})};
  });
}

export function LinkedAccountControl(props:{variant?:AccountControlVariant}):JSX.Element {
  const [owner,setOwner]=createSignal(preferenceAccount());
  onCleanup(observePreferenceAccount(setOwner));
  onMount(()=>{void loadCatalog('linked-accounts');void loadCatalog('workspace-mail');});
  return <Show when={owner()} keyed>{_owner=> <OwnedControl {...props}/>}</Show>;
}
function OwnedControl(props:{variant?:AccountControlVariant}):JSX.Element {
  const app=useApp(),api=createLinkedAccountsApi();
  onCleanup(api.dispose);
  // Read through resourceValue: calling list() while it loads registers with
  // the route's <Suspense> around the whole mailbox shell, which then swaps the
  // shell for its loading card on every mailbox switch (t71, as t60 for Reader).
  const [list,{refetch}]=createResource(linkedAccountsRevision,async()=>{
    const value=await api.list();
    lastList={authority:value.primary.storageAuthority,value};
    return value;
  });
  // t143: a read that failed in transit (typically the first one after a laptop
  // wakes, while its network comes back) used to replace the picker with the
  // plain address until the next mailbox change, so the other mailboxes could
  // not be reached. The last list verified for this sign-in mailbox stays while
  // the read is repeated. A refusal (an ended session, a removed link) is not
  // transient and still shows no list.
  const failedInTransit=():boolean=>list.state==='errored'&&isTransientFailure(list.error);
  const listed=():LinkedMailboxList|undefined=>{
    const value=resourceValue(list);
    if(value)return value;
    if((list.state==='errored'&&!failedInTransit())||!lastList)return undefined;
    // Only the list verified for this same sign-in mailbox stands in.
    const authority=primaryMailboxAuthority()??preferenceAccount()?.storageAuthority;
    return lastList.authority===authority?lastList.value:undefined;
  };
  // The failed read is repeated with backoff, and at once when the browser is
  // online again, the tab is shown, or the app's offline mark clears.
  const RETRY_MS=[5_000,15_000,30_000,60_000];
  let retryTimer:ReturnType<typeof setTimeout>|undefined,retryAttempt=0;
  const retryList=():void=>{clearTimeout(retryTimer);retryTimer=undefined;if(list.state==='errored')void refetch();};
  createEffect(()=>{
    if(failedInTransit()){clearTimeout(retryTimer);retryTimer=setTimeout(retryList,RETRY_MS[Math.min(retryAttempt++,RETRY_MS.length-1)]);}
    else if(list.state==='ready')retryAttempt=0;
  });
  const networkBack=():void=>{if(list.state==='errored'&&!document.hidden){retryAttempt=0;retryList();}};
  window.addEventListener('online',networkBack);
  document.addEventListener('visibilitychange',networkBack);
  const stopOffline=observeOffline(offline=>{if(!offline)networkBack();});
  onCleanup(()=>{clearTimeout(retryTimer);window.removeEventListener('online',networkBack);document.removeEventListener('visibilitychange',networkBack);stopOffline();});
  createEffect(()=>{const value=listed();setUnifiedConfig(value?.unifiedConfig??{});setUnifiedAvailable(value?.policy.enabled===true&&value.accounts.some(account=>account.status==='ready'));if(value){if(unifiedStartup()&&unifiedAvailable()){setUnifiedStartup(false);requestUnifiedMailbox();}}});
  createEffect(()=>{const value=listed(),enabled=settings()['accounts.preloadLinked']?.value,cache=settings()['mail.cache.enabled']?.value;if(value&&enabled===true&&cache!==false)untrack(()=>void app.preloadLinkedMailboxes?.(value));});
  const [statusWatcher,setStatusWatcher]=createSignal<ReturnType<typeof watchMailboxStatus>>();
  createEffect(()=>{
    const value=list.state==='ready'?resourceValue(list):undefined;
    const owner=preferenceAccount(),active=app.linkedMailboxId();
    if(!value||!owner?.storageAuthority)return;
    const watcher=untrack(()=>watchMailboxStatus(listedWorkspaceMailboxes(value,active,owner),target=>({
      boxes:target.current?app.mailboxes():[],push:app.mailboxUnreadObservation(target.linkId,target.storageAuthority),
    })));
    setStatusWatcher(watcher);
    onCleanup(()=>{setStatusWatcher(undefined);watcher.dispose();});
  });
  onCleanup(()=>{setUnifiedAvailable(false);setUnifiedConfig({});});
  const error=()=>'';const setError=(message:string):void=>{if(message)toast.error(message);};
  // t48: the expired link being renewed from the picker (its dialog is open).
  const [renewing,setRenewing]=createSignal<string>();
  const targetFor=(linkId:string|null)=>{
    const value=listed();
    return linkId===null?value?.primary:value?.policy.enabled?value.accounts.find(row=>row.id===linkId&&row.status==='ready'):undefined;
  };
  const seenKey=(linkId:string|null)=>{
    const target=targetFor(linkId);
    return target?.storageAuthority?JSON.stringify([listed()!.primary.storageAuthority,linkId,target.accountId,target.storageAuthority]):undefined;
  };
  const snapshotFor=(linkId:string|null)=>{
    const target=targetFor(linkId);
    return target?folderSnapshot(listed()?.primary.storageAuthority,linkId,target.accountId,target.storageAuthority):undefined;
  };
  const activeInboxUnread=createMemo(()=>{
    const active=app.linkedMailboxId(),target=targetFor(active),snapshot=snapshotFor(active);
    const push=app.mailboxUnreadObservation(active,target?.storageAuthority);
    const inbox=displayedFolderCounts(app.mailboxes(),snapshot,push).find(box=>box.role==='inbox');
    if(!inbox)return observedInboxUnread(snapshot,push);
    return inbox&&Number.isFinite(inbox.unreadEmails)?inbox.unreadEmails:null;
  });
  createEffect(()=>{
    const count=activeInboxUnread(),key=seenKey(app.linkedMailboxId());
    if(key&&count!==null&&unreadSeen()[key]!==count)setUnreadSeen(seen=>({...seen,[key]:count}));
  });
  const unreadFor=(linkId:string|null):number|null=>{
    if(linkId===app.linkedMailboxId())return activeInboxUnread();
    const target=targetFor(linkId),key=seenKey(linkId);
    if(!target?.storageAuthority||!key)return null;
    const live=observedInboxUnread(snapshotFor(linkId),app.mailboxUnreadObservation(linkId,target.storageAuthority));
    return live??unreadSeen()[key]??null;
  };
  async function select(id:string|null):Promise<void>{
    markSwitchClicked(()=>app.switchingMailbox()||app.switchingMailboxTarget?.()===id||app.linkedMailboxId()===id);
    if(!await confirmShellNavigation())return;
    setError('');
    const choice=listed()?mailboxChoices(listed()!,unreadFor).find(item=>item.linkId===id):undefined;
    const label=choice?.nickname||choice?.address||choice?.name;
    // t91: the switch is retried by the transport; a final transient failure gets one toast with Retry.
    try{await app.switchLinkedMailbox(id,label);if(app.linkedMailboxId()===id&&unifiedMailboxActive())requestMailboxOpen();dismissFailure('linked:switch');}
    catch(cause){markSwitchEnded();if(isTransientFailure(cause))showFailure({key:'linked:switch',error:cause,message:reason=>t('linked-accounts-switch-failed-reason',{reason}),retry:()=>app.switchLinkedMailbox(id,label)});else setError(linkedAccountError(cause));}
  }
  const renewAccount=()=>{const id=renewing();return id?listed()?.accounts.find(account=>account.id===id):undefined;};
  async function selectUnified(groupId:string|null=null):Promise<void>{const owner=preferenceAccount();if(owner&&await confirmShellNavigation()&&preferenceAccountIsCurrent(owner))requestUnifiedMailbox(undefined,groupId);}
  const unifiedUnread=():number|null=>{const known=unifiedFolderCounts().inbox?.unread;if(typeof known==='number')return known;const current=listed();if(!current)return null;const choices=mailboxChoices(current,unreadFor).filter(choice=>choice.available);return choices.every(choice=>choice.unread!==null)?choices.reduce((sum,choice)=>sum+(choice.unread??0),0):null;};
  const renewLabel=(id:string):string=>{const account=listed()?.accounts.find(item=>item.id===id);return mailboxNickname(id)||account?.address||account?.displayName||'';};
  // Choosing an expired mailbox renews its access in place, then opens it:
  // never a dead end (t48 k). Managing links stays in Settings.
  function renewed():void{
    const id=renewing();
    setRenewing(undefined);
    invalidateLinkedAccounts();
    if(id)void select(id);
  }
  const address=():string=>app.me()?.username??'';
  const plain=():JSX.Element=><MailboxPlain variant={props.variant??'full'} address={address()} nickname={mailboxNickname(app.linkedMailboxId())} avatar={mailboxAvatar(app.linkedMailboxId())} unread={activeInboxUnread()}/>;
  return <Show when={(listed()?.accounts.length??0)>0?listed():undefined} fallback={plain()}>{value=>
    <div class={css.control}>
      <MailboxPicker variant={props.variant??'full'} choices={mailboxChoices(value(),unreadFor)} activeLinkId={app.linkedMailboxId()} pendingLinkId={app.switchingMailboxTarget?.()}
        unified={unifiedAvailable()&&unifiedAccountEnabled()?{avatar:parseUnifiedAvatar(baseUnifiedPreference('avatar')),name:String(baseUnifiedPreference('name')??''),active:unifiedMailboxActive()&&!activeUnifiedGroup(),unread:unifiedUnread(),onSelect:()=>void selectUnified(),groups:unifiedGroups().map(group=>({id:group.id,name:group.name,avatar:parseUnifiedAvatar(group.avatar),active:unifiedMailboxActive()&&activeUnifiedGroup()===group.id,onSelect:()=>void selectUnified(group.id)}))}:undefined}
        busy={app.switchingMailbox()} error={error()} onOpen={statusWatcher()?.refresh}
        foldersFor={linkId=>snapshotFor(linkId)?.folders} onSelect={id=>void select(id)} onRenew={id=>setRenewing(id)}/>
      <Show when={renewAccount()}>{account=>
        <RenewAccessDialog account={account()} label={renewLabel(account().id)} api={api} onRenewed={renewed} onCancel={()=>setRenewing(undefined)}/>}</Show>
    </div>}</Show>;
}
