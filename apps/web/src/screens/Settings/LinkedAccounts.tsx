import * as mailboxTable from './linkedAccounts.css.ts';
import * as mailboxEntity from './entityTable.css.ts';
import {resourceValue} from '../../components/resourceValue.ts';
import {Icon} from '../../components/Icon.tsx';
import {unifiedAccountEnabled,unifiedName,unifiedAvatar} from '../../state/unifiedAccountPreferences.ts';
import {MailboxAvatar} from '../../components/accounts/MailboxPicker.tsx';
import {requestUnifiedMailbox} from '../../state/unifiedMailbox.ts';
import {UnifiedAccountManager} from './UnifiedAccountManager.tsx';
import {ProviderConnections} from './ProviderConnections.tsx';
import {LinkedSettingsInheritance} from './LinkedSettingsInheritance.tsx';
import {toast} from '../../components/toast/toast.ts';
import {requestMailboxOpen} from '../../state/mailboxOpenRequest.ts';
import {createEffect,createResource,createSignal,onCleanup,onMount,Show,type JSX} from 'solid-js';
import {createLinkedAccountsApi,type LinkedMailbox,type LinkedMailboxChallenge,type LinkMailboxInput,type LinkMailboxProof} from '../../api/linkedAccounts.ts';
import {publicConfig} from '../../api/publicConfig.ts';
import {invalidateLinkedAccounts} from '../../api/linkedMailboxSession.ts';
import {clearVerifiedBootstrap} from '../../offline/verifiedBootstrap.ts';
import {keyOf,layoutChange,mailboxNickname,orderedKeys,saveLayout} from '../../api/mailboxLayout.ts';
import type {MailboxAvatarSpec} from '../../api/mailboxAvatar.ts';
import {moveTo} from '../../components/accounts/pointerReorder.ts';
import {SigninChallenge} from '../../components/SigninChallenge.tsx';
import { InlineLoading } from '../../components/InlineLoading.tsx';
import {linkedAccountError} from '../../components/accounts/linkedAccountError.ts';
import {isTransientFailure,showFailure} from '../../components/recoverableAction.ts';
import {useApp} from '../../state/context.ts';
import {loadCatalog,t} from '../../i18n/index.ts';
import {confirmShellNavigation} from '../../shell/navigationGuard.ts';
import {useEntityNavigation} from './entityEditor.tsx';
import {PersonalAccountBoundary} from './PersonalAccountBoundary.tsx';
import {LinkedAccountList} from './LinkedAccountList.tsx';
import {LinkMailboxEditor} from './LinkMailboxEditor.tsx';
import {LinkedMailboxFactor} from './LinkedMailboxFactor.tsx';
import {RenewAccessDialog} from '../../components/accounts/RenewAccessDialog.tsx';
import {useSetting} from './useSetting.ts';
import {LockNote} from './LockNote.tsx';
import * as css from './styles.css.ts';

export function LinkedAccounts():JSX.Element{return <PersonalAccountBoundary>{()=> <OwnedLinkedAccounts/>}</PersonalAccountBoundary>;}
function OwnedLinkedAccounts():JSX.Element {
  const app=useApp(),api=createLinkedAccountsApi(),navigation=useEntityNavigation('linked-accounts');
  let disposed=false;
  onCleanup(()=>{disposed=true;api.dispose();});
  onMount(()=>{void loadCatalog('linked-accounts');void loadCatalog('settings');void loadCatalog('workspace-mail');});
  const [list,{refetch,mutate}]=createResource(()=>api.list());
  const [config]=createResource(()=>publicConfig());
  createEffect(()=>{if(list.error)toast.error(linkedAccountError(list.error));});
  createEffect(()=>{if(config.error)toast.error(t('linked-accounts-error'));});
  const [challenge,setChallenge]=createSignal<LinkedMailboxChallenge>();
  const [proof,setProof]=createSignal<string>();
  const [reset,setReset]=createSignal(0);
  const listValue=()=>resourceValue(list);
  const managingUnified=()=>navigation.route().editor?.kind==='edit'&&navigation.route().editor?.id==='@unified';
  const [busy,setBusy]=createSignal(false);
  const error=()=>'';const setError=(message:string):void=>{if(message)toast.error(message);};
  const [renewing,setRenewing]=createSignal<LinkedMailbox>();
  const editing=()=>navigation.route().section==='linked-accounts'&&navigation.route().editor?.kind==='new';
  const back=async():Promise<void>=>{setChallenge(undefined);await navigation.navigate({section:'linked-accounts'});};
  async function complete():Promise<void>{if(disposed)return;invalidateLinkedAccounts();await refetch();if(!disposed)await back();}
  async function link(input:LinkMailboxInput):Promise<void>{
    try{const result=await api.link(input);if(disposed)return;if('twofaRequired'in result)setChallenge(result);}
    finally{setProof(undefined);setReset(value=>value+1);}
  }
  async function confirm(value:LinkMailboxProof):Promise<void>{const pending=challenge();if(!pending)return;await api.confirm(pending.challengeId,value);await complete();}
  async function remove(account:LinkedMailbox):Promise<void>{
    if(busy())return;
    if(app.linkedMailboxId()===account.id&&!await confirmShellNavigation())return;
    setBusy(true);setError('');
    // t91: the unlink is retried by the transport (a 404 after a lost answer counts as done);
    // a final transient failure gets one toast whose Retry unlinks again.
    const persist=async():Promise<void>=>{await api.unlink(account);
      // The mailbox's stored bootstrap rows (kept settings, folder tree, Settings sections) go with the link.
      if(account.storageAuthority)void clearVerifiedBootstrap({id:account.accountId,storageAuthority:account.storageAuthority}).catch(()=>undefined);
      if(disposed)return;invalidateLinkedAccounts();if(app.linkedMailboxId()===account.id)await app.switchLinkedMailbox(null);else await refetch();};
    try{await persist();}
    catch(cause){if(disposed)return;if(isTransientFailure(cause))showFailure({key:`linked:unlink:${account.id}`,error:cause,message:reason=>t('linked-accounts-unlink-failed',{reason}),retry:persist});else setError(linkedAccountError(cause));}
    finally{if(!disposed)setBusy(false);}
  }
  async function setFirst(id:string|null):Promise<void>{
    if(busy())return;
    setBusy(true);setError('');
    try{if(listValue()?.virtualPrimary)await api.setVirtualPrimary(false);await api.setPrimary(id);if(disposed)return;invalidateLinkedAccounts();await refetch();}
    catch(cause){if(!disposed)setError(linkedAccountError(cause));}
    finally{if(!disposed)setBusy(false);}
  }
  async function openAccount(id:string|null):Promise<void>{
    if(busy()||app.switchingMailbox()||!await confirmShellNavigation())return;
    const current=listValue();if(!current)return;
    const account=id===null?undefined:current.accounts.find(item=>item.id===id);
    if(id!==null&&(!current.policy.enabled||account?.status!=='ready'))return;
    const label=mailboxNickname(id)||(id===null?current.primary.address:account?.address||account?.displayName);
    setBusy(true);
    try{await app.switchLinkedMailbox(id,label);if(app.linkedMailboxId()===id)requestMailboxOpen();}
    catch(cause){if(!disposed)setError(linkedAccountError(cause));}
    finally{if(!disposed)setBusy(false);}
  }
  function move(from:number,slot:number):void{
    const current=listValue();if(!current||busy())return;
    const order=moveTo(orderedKeys(current),from,slot);
    mutate({...current,layout:{revision:current.layout?.revision??'',order,nicknames:current.layout?.nicknames??{},avatars:current.layout?.avatars??{},hidden:current.layout?.hidden??[]}});
    void layoutAction(()=>saveLayout(api,current,fresh=>layoutChange(fresh,{order})));
  }
  async function rename(id:string|null,nickname:string):Promise<boolean>{
    const current=listValue();if(!current)return false;
    return await layoutAction(()=>saveLayout(api,current,fresh=>layoutChange(fresh,{nickname:{key:keyOf(id),value:nickname}})));
  }
  function setVisibility(id:string,visible:boolean):void {
    const current=listValue();if(!current||busy())return;
    void layoutAction(()=>saveLayout(api,current,fresh=>layoutChange(fresh,{visibility:{key:id,visible}})));
  }
  async function setAvatar(id:string|null,avatar:MailboxAvatarSpec|undefined):Promise<boolean>{
    const current=listValue();if(!current)return false;
    return await layoutAction(()=>saveLayout(api,current,fresh=>layoutChange(fresh,{avatar:{key:keyOf(id),value:avatar}})));
  }
  async function layoutAction(action:()=>Promise<unknown>):Promise<boolean>{
    if(busy())return false;
    setBusy(true);setError('');
    try{await action();if(disposed)return true;invalidateLinkedAccounts();await refetch();return true;}
    catch(cause){if(!disposed){setError(linkedAccountError(cause));void refetch();}return false;}
    finally{if(!disposed)setBusy(false);}
  }
  const accounts=()=> <Show when={challenge()} keyed fallback={<Show when={editing()} fallback={<>
    <Show when={list.loading&&!listValue()}><InlineLoading /></Show>
    <Show when={list.error}><button class={css.button} onClick={()=>void refetch()}>{t('linked-accounts-retry')}</button></Show>
    <Show when={!list.error&&listValue()}>{value=><>
      <Show when={app.linkedMailboxId()===null} fallback={<p class={css.meta}>{t('linked-accounts-primary-preference')}</p>}><LinkedPreference onChanged={()=>{invalidateLinkedAccounts();void refetch();}}/></Show>
      <Show when={value().policy.reason==='linkedBackendUnsupported'}><p class={css.meta}>{t('linked-accounts-backend-unsupported')}</p></Show>
      <LinkedAccountList special={<Show when={value().policy.enabled&&value().accounts.some(account=>account.status==='ready')}><ul class={mailboxTable.table} data-testid="unified-account-summary"><li class={mailboxEntity.row}><span class={mailboxEntity.avatar}><MailboxAvatar label={unifiedName()||t('unified-mail-title')} address="@unified" avatar={unifiedAvatar()??{kind:'icon',icon:'inbox'}}/></span><div class={mailboxTable.who}><strong>{unifiedName()||t('unified-mail-title')}</strong><span class={mailboxTable.address}>{t('unified-config-help')}</span></div><div class={mailboxTable.actions}><button type="button" class={css.ghost} disabled={!unifiedAccountEnabled()} aria-label={t('common-open')} data-tooltip={t('common-open')} onClick={()=>requestUnifiedMailbox()}><Icon name="mail"/></button><button type="button" class={css.ghost} disabled={app.linkedMailboxId()!==null} aria-label={t('unified-config-edit')} data-tooltip={t('unified-config-edit')} onClick={()=>void navigation.navigate({section:'linked-accounts',editor:{kind:'edit',id:'@unified'}})}><Icon name="settings"/></button></div></li></ul></Show>} value={value()} busy={busy()||app.switchingMailbox()} error={error()} onAdd={()=>void navigation.navigate({section:'linked-accounts',editor:{kind:'new'}})} onUnlink={account=>void remove(account)} onSetFirst={id=>void setFirst(id)} onMove={move} onRename={rename} onRenew={setRenewing} onAvatar={setAvatar} onVisibility={setVisibility} onLoginPolicy={(id,value)=>void layoutAction(()=>api.setLoginPolicy(id,value))} onOpen={id=>void openAccount(id)}/>
      <Show when={app.linkedMailboxId()}><LinkedSettingsInheritance/></Show>
      <Show when={app.linkedMailboxId()===null}><ProviderConnections/></Show>
      <Show when={renewing()}>{account=><RenewAccessDialog account={account()} label={mailboxNickname(account().id)||account().address||account().displayName} api={api}
        onRenewed={()=>{setRenewing(undefined);invalidateLinkedAccounts();void refetch();}} onCancel={()=>setRenewing(undefined)} onGone={()=>{setRenewing(undefined);void refetch();}}/>}</Show>
    </>}</Show>
  </>}><LinkMailboxEditor enabled={!!listValue()?.policy.enabled&&!config.loading&&!config.error} storeCredentials={listValue()?.policy.storeCredentials!==false} storeCredentialsReason={listValue()?.policy.storeCredentialsReason??null} onVerify={link} onVerified={complete} onCancel={back} errorText={linkedAccountError}
      verificationRequired={config()?.antiBot?.mailbox===true} {...(proof()?{verificationProof:proof()!}:{})}
      verification={<Show when={config()?.antiBot?.mailbox}><SigninChallenge surface="mailbox" reset={reset()} onProof={setProof}/></Show>}/>
  </Show>}>{pending=><LinkedMailboxFactor challenge={pending} onConfirm={confirm} onCancel={()=>void back()} errorText={linkedAccountError}/>}</Show>;
  return <Show when={managingUnified()} fallback={accounts()}><div class={css.stack} data-testid="unified-account-editor-page"><div class={css.actions}><button type="button" class={css.ghost} onClick={()=>void back()}><Icon name="chevronLeft"/>{t('common-back')}</button><h2 class={css.heading}>{t('unified-mail-title')}</h2></div><Show when={listValue()}>{value=><Show when={app.linkedMailboxId()===null} fallback={<p class={css.prose}>{t('linked-accounts-primary-preference')}</p>}><UnifiedAccountManager page list={value()} onChanged={()=>{invalidateLinkedAccounts();void refetch();}}/></Show>}</Show></div></Show>;
}
function LinkedPreference(props:{onChanged:()=>void}):JSX.Element {
  const setting=useSetting<boolean>('accounts.useLinked',true);
  const preload=useSetting<boolean>('accounts.preloadLinked',true);
  const connectionStatus=useSetting<boolean>('accounts.showConnectionStatus',false);
  const hoverCounts=useSetting<boolean>('accounts.showFolderCountsOnHover',false);
  // Its own card, like every other Settings block (it sat loose above the list).
  return <section class={css.section}><h3 class={css.subheading}>{t('linked-accounts-preferences-title')}</h3><div class={css.field}><label class={css.check}><input class={css.checkbox} type="checkbox" checked={setting.value()} disabled={!setting.entry()||setting.locked()||setting.saving()} onChange={event=>void setting.set(event.currentTarget.checked).then(saved=>{if(saved)props.onChanged();})}/>{t('linked-accounts-use')}</label><p class={css.meta}>{t('linked-accounts-use-help')}</p><LockNote locked={setting.locked()}/><Show when={setting.error()}><p role="alert" class={css.error}>{setting.error()}</p></Show></div>
    <div class={css.field}><label class={css.check}><input class={css.checkbox} type="checkbox" checked={preload.value()} disabled={!preload.entry()||preload.locked()||preload.saving()||!setting.value()} onChange={event=>void preload.set(event.currentTarget.checked)}/>{t('linked-accounts-preload')}</label><p class={css.meta}>{t('linked-accounts-preload-help')}</p><LockNote locked={preload.locked()}/><Show when={preload.error()}><p role="alert" class={css.error}>{preload.error()}</p></Show></div>
    <div class={css.field}><label class={css.check}><input class={css.checkbox} type="checkbox" checked={connectionStatus.value()} disabled={!connectionStatus.entry()||connectionStatus.locked()||connectionStatus.saving()} onChange={event=>void connectionStatus.set(event.currentTarget.checked)}/>{t('linked-accounts-connection-indicator')}</label><p class={css.meta}>{t('linked-accounts-connection-indicator-help')}</p><LockNote locked={connectionStatus.locked()}/><Show when={connectionStatus.error()}><p role="alert" class={css.error}>{connectionStatus.error()}</p></Show></div>
    <div class={css.field}><label class={css.check}><input class={css.checkbox} type="checkbox" checked={hoverCounts.value()} disabled={!hoverCounts.entry()||hoverCounts.locked()||hoverCounts.saving()} onChange={event=>void hoverCounts.set(event.currentTarget.checked)}/>{t('linked-accounts-hover-folder-counts')}</label><p class={css.meta}>{t('linked-accounts-hover-folder-counts-help')}</p><LockNote locked={hoverCounts.locked()}/><Show when={hoverCounts.error()}><p role="alert" class={css.error}>{hoverCounts.error()}</p></Show></div>
  </section>;
}
export default LinkedAccounts;
