import {For, Index, Show, createResource, createSignal, createUniqueId, useContext, type JSX} from 'solid-js';
import {adminsApi} from '../../../api/admin/admins.ts';
import {t} from '../../../i18n';
import type {SsoBackendRow} from '../../../modules/sso';
import {adminRequest} from '../shell/adminApi.ts';
import {ShellContext} from '../shell/context.ts';
import {describeAdminError} from '../shell/Feedback.tsx';
import * as css from '../admin.css.ts';
import * as ux from '../shell/ux.css.ts';

interface LoginPolicy {
  revision:string;
  enabled:boolean;
  links:{subject:string;username:string}[];
  mappings:{group:string;roleId:string}[];
}

export function AdminLoginPolicy(props:{row:SsoBackendRow}):JSX.Element {
  const shell=useContext(ShellContext);
  const [opened,setOpened]=createSignal(false),[visited,setVisited]=createSignal(false);
  const allowed=()=>{
    const grants=shell?.can.grants();
    if(!grants)return false;
    if(grants.kind==='all')return grants.reason==='no-rbac';
    // envLogin reports a deployment setting, never an operator's permissions.
    return grants.me.domainScope===null && grants.me.roles.includes('Super admin')
      && (grants.me.unscopedCapabilities??grants.me.capabilities).includes('admins.manage');
  };
  const id=createUniqueId();
  return <Show when={props.row.scope==='deployment'&&props.row.config?.kind==='oidc'&&allowed()}>
    <section class={css.card}>
      <div class={css.headingRow}>
        <button class="btn btn--ghost" type="button" aria-expanded={opened()} aria-controls={id} onClick={()=>{setVisited(true);setOpened(!opened());}}>{t('admin-sso-console')}</button>
      </div>
      <div id={id} hidden={!opened()}>
        <Show when={visited()&&props.row} keyed>{row=><PolicyForm row={row}/>}</Show>
      </div>
    </section>
  </Show>;
}

function PolicyForm(props:{row:SsoBackendRow}):JSX.Element {
  const path='/sso/'+encodeURIComponent(props.row.id)+'/admin-login';
  const [data,{refetch}]=createResource(async()=>{
    const [{data},roles]=await Promise.all([adminRequest<LoginPolicy>(path),adminsApi.roles()]);
    return {policy:data,roles:roles.filter(role=>role.id!=='super_admin')};
  });
  const [busy,setBusy]=createSignal(false),[error,setError]=createSignal<unknown>(),[saved,setSaved]=createSignal(false);
  return <div class={css.section}>
    <p>{t('admin-sso-console-help')}</p>
    <p class={css.note}>{t('admin-sso-console-limits')}</p>
    <Show when={data.loading}><p role="status">{t('common-loading')}</p></Show>
    <Show when={data.error}><p role="alert">{describeAdminError(data.error)} <button type="button" class="btn" onClick={()=>void refetch()}>{t('common-retry')}</button></p></Show>
    <Show when={!data.error&&data()} keyed>{initial=>{
      const [policy,setPolicy]=createSignal<LoginPolicy>(initial.policy);
      const change=(patch:Partial<LoginPolicy>)=>{setSaved(false);setError(undefined);setPolicy(old=>({...old,...patch}));};
      const links=()=>policy().links;
      const mappings=()=>policy().mappings;
      const canEnable=()=>!!props.row.claimMap.groups?.trim()&&props.row.config.kind==='oidc'&&props.row.config.requireVerifiedEmail!==false;
      const valid=()=>!policy().enabled||(canEnable()&&links().length>0&&mappings().length>0);
      async function save(){
        if(busy()||!valid())return;
        setBusy(true);setError(undefined);setSaved(false);
        try{
          const body={revision:policy().revision,enabled:policy().enabled,links:links().map(({subject,username})=>({subject,username})),mappings:mappings().map(({group,roleId})=>({group,roleId}))};
          const result=await adminRequest<LoginPolicy>(path,{method:'PUT',body});
          setPolicy(result.data);setSaved(true);
        }catch(e){setError(e);}finally{setBusy(false);}
      }
      return <form class={css.section} aria-label={t('admin-sso-console')} onSubmit={e=>{e.preventDefault();void save();}}>
        <label><input type="checkbox" checked={policy().enabled} disabled={busy()||(!policy().enabled&&!canEnable())} onChange={e=>change({enabled:e.currentTarget.checked})}/> {t('admin-sso-console-enable')}</label>
        <Show when={!canEnable()}><p role="status">{t('admin-sso-console-required')}</p></Show>
        <fieldset class={ux.fieldset} disabled={busy()}>
          <legend>{t('admin-sso-console-links')}</legend>
          <Index each={links()}>{(link,i)=>{
            const patch=(value:Partial<LoginPolicy['links'][number]>)=>change({links:links().map((row,index)=>index===i?{...row,...value}:row)});
            return <div class={css.headingRow}>
              <label class={ux.fieldBlock}>OIDC sub<input class={ux.control} required dir="ltr" value={link().subject} onInput={e=>patch({subject:e.currentTarget.value})}/></label>
              <label class={ux.fieldBlock}>{t('admin-login-username')}<input class={ux.control} required autocomplete="off" value={link().username} onInput={e=>patch({username:e.currentTarget.value})}/></label>
              <button type="button" class="btn btn--ghost" onClick={()=>change({links:links().filter((_,index)=>index!==i)})}>{t('common-remove')}</button>
            </div>;
          }}</Index>
          <button type="button" class="btn btn--ghost" onClick={()=>change({links:[...links(),{subject:'',username:''}]})}>{t('admin-sso-console-link')}</button>
        </fieldset>
        <fieldset class={ux.fieldset} disabled={busy()}>
          <legend>{t('admin-sso-console-mappings')}</legend>
          <Index each={mappings()}>{(mapping,i)=>{
            const patch=(value:Partial<LoginPolicy['mappings'][number]>)=>change({mappings:mappings().map((row,index)=>index===i?{...row,...value}:row)});
            return <div class={css.headingRow}>
              <label class={ux.fieldBlock}>{t('admin-sso-console-group')}<input class={ux.control} required value={mapping().group} onInput={e=>patch({group:e.currentTarget.value})}/></label>
              <label class={ux.fieldBlock}>{t('admin-sso-console-role')}
                <select required class={ux.control} onChange={e=>patch({roleId:e.currentTarget.value})}>
                  <option value="" selected={!initial.roles.some(r=>r.id===mapping().roleId)}>—</option>
                  <For each={initial.roles}>{role=><option value={role.id} selected={role.id===mapping().roleId}>{role.name}</option>}</For>
                </select>
              </label>
              <button type="button" class="btn btn--ghost" onClick={()=>change({mappings:mappings().filter((_,index)=>index!==i)})}>{t('common-remove')}</button>
            </div>;
          }}</Index>
          <button type="button" class="btn btn--ghost" onClick={()=>change({mappings:[...mappings(),{group:'',roleId:''}]})}>{t('admin-sso-console-map')}</button>
        </fieldset>
        <Show when={error()}><p role="alert">{describeAdminError(error())}</p></Show>
        <div class={css.headingRow}>
          <button type="submit" class="btn" disabled={busy()||!valid()}>{t('admin-sso-console-save')}</button>
          <Show when={saved()}><span role="status">{t('admin-saved')}</span></Show>
        </div>
      </form>;
    }}</Show>
  </div>;
}
