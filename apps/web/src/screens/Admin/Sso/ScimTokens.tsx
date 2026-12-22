import {For, Show, createResource, createSignal, createUniqueId, useContext, type JSX} from 'solid-js';
import {basePath} from '../../../api/basePath.ts';
import {formatDateTime, isolate, t} from '../../../i18n';
import {adminRequest} from '../shell/adminApi.ts';
import {ShellContext} from '../shell/context.ts';
import {ConfirmDialog} from '../shell/ConfirmDialog.tsx';
import {describeAdminError} from '../shell/Feedback.tsx';
import * as css from '../admin.css.ts';
import * as ux from '../shell/ux.css.ts';

interface Token {
  id:string; label:string; domain:string; createdAt:number; lastUsedAt:number|null; revokedAt:number|null;
}
const path='/scim/tokens';
const date=(value:number|null)=>value===null?'—':formatDateTime(value*1000);

export function ScimTokens(props:{domains:readonly string[]}):JSX.Element {
  const shell=useContext(ShellContext);
  const [open,setOpen]=createSignal(false),[pendingWrite,setPendingWrite]=createSignal(false);
  const id=createUniqueId();
  const globalGrant=(cap:string)=>{
    const grants=shell?.can.grants();
    if(!grants)return false;
    if(grants.kind==='all')return grants.reason==='no-rbac';
    return grants.me.capabilities.includes(cap)
      && (grants.me.unscopedCapabilities?.includes(cap)??grants.me.domainScope===null);
  };
  return <Show when={globalGrant('sso.read')}>
    <section class={css.card}>
      <div class={css.headingRow}>
        <button type="button" class="btn btn--ghost" disabled={pendingWrite()} aria-expanded={open()} aria-controls={id} onClick={()=>setOpen(!open())}>{t('admin-sso-scim')}</button>
      </div>
      <div id={id} hidden={!open()}><Show when={open()}>
        <TokenPanel setPendingWrite={setPendingWrite} domains={props.domains} revoke={globalGrant('sso.write')}
          create={globalGrant('sso.write')&&globalGrant('users.write')&&globalGrant('users.flags')}/>
      </Show></div>
    </section>
  </Show>;
}

function TokenPanel(props:{setPendingWrite:(busy:boolean)=>void;domains:readonly string[];create:boolean;revoke:boolean}):JSX.Element {
  const domainList=createUniqueId();
  const [tokens,{refetch}]=createResource(async()=>(await adminRequest<{tokens:Token[]}>(path)).data.tokens);
  const [label,setLabel]=createSignal(''),[domain,setDomain]=createSignal('');
  const [secret,setSecret]=createSignal(''),[copyStatus,setCopyStatus]=createSignal('');
  const [busy,setLocalBusy]=createSignal(false),[error,setError]=createSignal<unknown>(),[pending,setPending]=createSignal<Token>();
  function setBusy(value:boolean){setLocalBusy(value);props.setPendingWrite(value);}
  const endpoint=location.origin+basePath()+'/scim/v2';
  async function create(){
    if(!props.create||busy()||secret()||!label().trim()||!domain().trim())return;
    setBusy(true);setError(undefined);setCopyStatus('');
    try{
      const body={label:label().trim(),domain:domain().trim().toLowerCase()};
      const {data}=await adminRequest<{token:string;record:Token}>(path,{method:'POST',body});
      setSecret(data.token);setLabel('');await refetch();
    }catch(e){setError(e);}finally{setBusy(false);}
  }
  async function revoke(){
    const token=pending();
    if(!props.revoke||busy()||!token)return;
    setBusy(true);
    try{
      await adminRequest(path+'/'+encodeURIComponent(token.id),{method:'DELETE'});
      setPending(undefined);await refetch();
    }finally{setBusy(false);}
  }
  async function copy(){
    try{await navigator.clipboard.writeText(secret());setCopyStatus(t('ce-copied'));}
    catch{setCopyStatus(t('admin-sso-scim-copy-failed'));}
  }
  return <div class={css.section}>
    <p class={css.note}>{t('admin-sso-scim-help')}</p>
    <label class={ux.fieldBlock}>{t('admin-sso-scim-url')}<input class={ux.control} dir="ltr" readOnly value={endpoint} onFocus={e=>e.currentTarget.select()}/></label>
    <Show when={props.create} fallback={<p class={css.note}>{t('admin-sso-scim-permission')}</p>}>
      <Show when={secret()} fallback={
        <form class={css.headingRow} onSubmit={e=>{e.preventDefault();void create();}}>
          <label class={ux.fieldBlock}>{t('admin-sso-display-name')}
            <input class={ux.control} required maxLength={80} value={label()} disabled={busy()} onInput={e=>setLabel(e.currentTarget.value)}/>
          </label>
          <label class={ux.fieldBlock}>{t('admin-sso-domain')}
            <input class={ux.control} required dir="ltr" list={domainList} value={domain()} disabled={busy()} placeholder={t('admin-sso-domain-placeholder')} onInput={e=>setDomain(e.currentTarget.value)}/>
          </label>
          <datalist id={domainList}><For each={props.domains}>{name=><option value={name}/>}</For></datalist>
          <button type="submit" class="btn" disabled={busy()||!label().trim()||!domain().trim()}>{t('admin-sso-scim-create')}</button>
        </form>
      }>
        <p role="status">{t('admin-sso-scim-once')}</p>
        <input aria-label={t('admin-sso-scim-token')} class={ux.control} dir="ltr" readOnly autocomplete="off" value={secret()} onFocus={e=>e.currentTarget.select()}/>
        <div class={css.headingRow}>
          <button type="button" class="btn" onClick={()=>void copy()}>{t('common-copy')}</button>
          <button type="button" class="btn btn--ghost" onClick={()=>setSecret('')}>{t('common-close')}</button>
          <span role="status">{copyStatus()}</span>
        </div>
      </Show>
    </Show>
    <Show when={error()||tokens.error}><p role="alert">{describeAdminError(error()||tokens.error)}</p></Show>
    <div class={css.headingRow}>
      <button type="button" class="btn btn--ghost" disabled={busy()||tokens.loading} onClick={()=>void refetch()}>{t('common-refresh')}</button>
      <Show when={tokens.loading}><span role="status">{t('common-loading')}</span></Show>
    </div>
    <Show when={!tokens.error&&tokens()}>{items=>
      <Show when={items().length} fallback={<p>{t('admin-sso-scim-empty')}</p>}>
        <div class={css.tableWrap}><table class={css.table} aria-label={t('admin-sso-scim')}>
          <thead><tr><For each={['admin-sso-display-name','admin-sso-domain','admin-session-created','admin-sso-scim-used','admin-integrations-col-status','admin-shell-table-actions']}>{key=><th scope="col">{t(key)}</th>}</For></tr></thead>
          <tbody><For each={items()}>{token=><tr>
            <th scope="row"><bdi>{token.label}</bdi></th><td dir="ltr">{token.domain}</td><td>{date(token.createdAt)}</td><td>{date(token.lastUsedAt)}</td>
            <td>{token.revokedAt===null?t('admin-integrations-status-active'):t('admin-integrations-status-revoked')+' · '+date(token.revokedAt)}</td>
            <td><Show when={props.revoke&&token.revokedAt===null}><button type="button" class="btn btn--ghost" disabled={busy()||!!secret()} onClick={()=>setPending(token)}>{t('admin-revoke')}</button></Show></td>
          </tr>}</For></tbody>
        </table></div>
      </Show>
    }</Show>
    <ConfirmDialog open={!!pending()} title={t('admin-sso-scim-revoke',{name:isolate(pending()?.label??'')})} body={t('admin-sso-scim-revoke-help')}
      confirmLabel={t('admin-revoke')} onConfirm={revoke} onCancel={()=>setPending(undefined)}/>
  </div>;
}
