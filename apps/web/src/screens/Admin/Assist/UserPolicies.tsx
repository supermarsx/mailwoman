import {createEffect,createSignal,For,onMount,Show,type JSX} from 'solid-js';
import {t} from '../../../i18n';
import {adminRequest} from '../shell/adminApi.ts';
import {ConfirmDialog} from '../shell/ConfirmDialog.tsx';
import {describeAdminError,Feedback} from '../shell/Feedback.tsx';
import {deleteUserValue,getAdminSetting,listScopedValues,putUserValue,type AdminSetting,type ScopedValue} from '../../../api/admin/settings.ts';
import {DEFAULT_USAGE_LIMITS,UsageLimitsEditor,validUsageLimits,type UsageLimits} from '../../../modules/assist/UsageLimits.tsx';
import type {Profile} from './profilesService.ts';
import * as ux from '../shell/ux.css.ts';
import * as css from '../admin.css.ts';

export interface AssignmentUser {accountId:string;username:string;domain:string;status?:string}
export interface UserPoliciesApi {
 users():Promise<AssignmentUser[]>;
 setting(key:string):Promise<AdminSetting>;
 rows(key:string,scope:'domain'|'admin_user'):Promise<ScopedValue[]>;
 save(key:string,account:string,value:unknown,etag:string|null):Promise<ScopedValue>;
 remove(key:string,account:string,etag:string):Promise<void>;
}
export const httpUserPoliciesApi:UserPoliciesApi={
 async users(){const response=(await adminRequest<AssignmentUser[]>('/users')).data;return Array.isArray(response)?response.filter(user=>user.status!=='deleted'&&user.status!=='deleting'):[];},
 async setting(key){return (await getAdminSetting(key)).setting;},
 async rows(key,scope){const rows:ScopedValue[]=[];let cursor:string|undefined;const seen=new Set<string>();do{const page=await listScopedValues(key,scope,cursor);rows.push(...page.values);cursor=page.nextCursor??undefined;if(cursor){if(seen.has(cursor)||rows.length>10000)throw new Error('invalid assignment pagination');seen.add(cursor);}}while(cursor);return rows;},
 save:putUserValue,
 remove:deleteUserValue,
};

/** Friendly editing over the existing scoped settings APIs. Native settings
 * authorization and optimistic concurrency remain authoritative on every write. */
export function UserPolicies(props:{kind:'profiles'|'limits';profiles:readonly Profile[];setting?:AdminSetting;readOnly?:boolean;api?:UserPoliciesApi}):JSX.Element{
 const api=()=>props.api??httpUserPoliciesApi;
 const key=()=>props.kind==='profiles'?'assist.profile':'assistant.limits';
 const [users,setUsers]=createSignal<AssignmentUser[]>([]),[rows,setRows]=createSignal<ScopedValue[]>([]),[domains,setDomains]=createSignal<ScopedValue[]>([]),[setting,setSetting]=createSignal<AdminSetting|null>(null);
 const [target,setTarget]=createSignal(''),[profile,setProfile]=createSignal(''),[limits,setLimits]=createSignal<UsageLimits>({...DEFAULT_USAGE_LIMITS});
 const [ready,setReady]=createSignal(false),[busy,setBusy]=createSignal(false),[error,setError]=createSignal<string|null>(null),[directoryError,setDirectoryError]=createSignal(false),[done,setDone]=createSignal<string|null>(null),[removing,setRemoving]=createSignal<ScopedValue|null>(null);
 const selectedUser=()=>users().find(user=>user.accountId===target());
 const existing=()=>rows().find(row=>row.scopeId===target());
 const domain=()=>domains().find(row=>row.scopeId.toLowerCase()===selectedUser()?.domain.toLowerCase());
 const locked=()=>setting()?.globalLocked===true||domain()?.locked===true;
 const disabled=()=>props.readOnly===true||busy()||!ready()||locked();
 const userName=(id:string)=>users().find(user=>user.accountId===id)?.username??id;
 const profileName=(id:unknown)=>typeof id==='string'&&id?props.profiles.find(profile=>profile.id===id)?.name??t('assist-profile-missing',{id}):t('assist-profiles-default-none');
 const validTarget=()=>target().length>0&&target().length<=512&&!Array.from(target()).some(char=>char.charCodeAt(0)<32);
 async function load():Promise<void>{
  setError(null);setReady(false);setDirectoryError(false);
  const results=await Promise.allSettled([api().users(),api().rows(key(),'admin_user'),api().rows(key(),'domain'),props.setting?Promise.resolve(props.setting):api().setting(key())]);
  if(results[0].status==='fulfilled')setUsers(results[0].value);else setDirectoryError(true);
  if(results[1].status==='fulfilled')setRows(results[1].value);else setError(describeAdminError(results[1].reason));
  if(results[2].status==='fulfilled')setDomains(results[2].value);else setError(describeAdminError(results[2].reason));
  if(results[3].status==='fulfilled')setSetting(results[3].value);else setError(describeAdminError(results[3].reason));
  setReady(results.slice(1).every(result=>result.status==='fulfilled'));
 }
 onMount(()=>void load());
 createEffect(()=>{
  const own=existing(),inherited=domain(),global=setting();
  const value=global?.globalLocked?global.globalValue:inherited?.locked?inherited.value:own?.value??inherited?.value??global?.globalValue??global?.default;
  if(props.kind==='profiles')setProfile(typeof value==='string'?value:'');
  else setLimits(validUsageLimits(value)?{...value}:{...DEFAULT_USAGE_LIMITS});
 });
 async function save():Promise<void>{
  if(disabled()||!validTarget()||props.kind==='limits'&&!validUsageLimits(limits()))return;
  if(props.kind==='profiles'&&profile()&&!props.profiles.some(row=>row.id===profile())){setError(t('assist-profile-selection-invalid'));return;}
  setBusy(true);setError(null);setDone(null);
  try{const row=await api().save(key(),target(),props.kind==='profiles'?profile():limits(),existing()?.etag??null);setRows(previous=>[...previous.filter(value=>value.scopeId!==row.scopeId),row]);setDone(t('assist-user-policy-saved',{user:userName(row.scopeId)}));}
  catch(error){setError(describeAdminError(error));}finally{setBusy(false);}
 }
 async function remove():Promise<void>{
  const row=removing();if(!row||props.readOnly||busy())return;
  setBusy(true);setError(null);
  try{await api().remove(key(),row.scopeId,row.etag);setRows(previous=>previous.filter(value=>value.scopeId!==row.scopeId));setRemoving(null);setDone(t('assist-user-policy-removed',{user:userName(row.scopeId)}));}
  catch(error){setError(describeAdminError(error));}finally{setBusy(false);}
 }
 return <section class={css.section} data-testid={`assist-user-${props.kind}`}>
  <h3 class={css.subHeading}>{t(props.kind==='profiles'?'assist-user-profiles-title':'assist-user-limits-title')}</h3>
  <p class={css.note}>{t(props.kind==='profiles'?'assist-user-profiles-help':'assist-user-limits-help')}</p>
  <button type="button" class="btn" disabled={busy()||!ready()&&!error()} onClick={()=>void load()}>{t('assist-usage-refresh')}</button>
  <Feedback kind="error" message={error()}/><Feedback kind="success" message={done()}/>
  <Show when={directoryError()}><p class={css.note}>{t('assist-user-directory-unavailable')}</p></Show>
  <form class={ux.form} onSubmit={event=>{event.preventDefault();void save();}}>
   <div class={ux.fieldBlock}><label for={`assist-${props.kind}-user`}>{t('assist-policy-user')}</label><input class={ux.control} id={`assist-${props.kind}-user`} list={`assist-${props.kind}-users`} value={target()} maxLength={512} disabled={busy()} required onInput={event=>{setTarget(event.currentTarget.value.trim());setDone(null);}}/><datalist id={`assist-${props.kind}-users`}><For each={users()}>{user=><option value={user.accountId}>{user.username}</option>}</For></datalist><Show when={selectedUser()}>{user=><p class={css.note}>{user().username}</p>}</Show></div>
   <Show when={locked()}><p role="status" class={css.note}>{t('assist-policy-locked')}</p></Show>
   <Show when={props.kind==='profiles'} fallback={<UsageLimitsEditor value={limits()} onChange={setLimits} disabled={disabled()}/>}> <div class={ux.fieldBlock}><label for="assist-user-profile">{t('assist-policy-profile')}</label><select id="assist-user-profile" class={ux.control} value={profile()} disabled={disabled()} onChange={event=>setProfile(event.currentTarget.value)}><option value="">{t('assist-profiles-default-none')}</option><Show when={profile()&&!props.profiles.some(row=>row.id===profile())}><option value={profile()}>{t('assist-profile-missing',{id:profile()})}</option></Show><For each={props.profiles}>{row=><option value={row.id}>{row.name}</option>}</For></select></div></Show>
   <div class={ux.pageActions}><button type="submit" class="btn btn--primary" disabled={disabled()||!validTarget()||props.kind==='limits'&&!validUsageLimits(limits())}>{t('assist-user-policy-save')}</button></div>
  </form>
  <div class={css.tableWrap}><table class={css.table}><thead><tr><th scope="col">{t('assist-policy-user')}</th><th scope="col">{t(props.kind==='profiles'?'assist-policy-profile':'assist-user-limits-title')}</th><th scope="col">{t('assist-profiles-col-actions')}</th></tr></thead><tbody><For each={rows()}>{row=><tr><td>{userName(row.scopeId)}<div class={css.mono}>{row.scopeId}</div></td><td>{props.kind==='profiles'?profileName(row.value):t('assist-user-limits-summary')}</td><td><div class={ux.pageActions}><button type="button" class="btn" onClick={()=>setTarget(row.scopeId)}>{t('assist-profiles-edit')}</button><button type="button" class="btn" disabled={props.readOnly||busy()||setting()?.globalLocked} onClick={()=>setRemoving(row)}>{t('assist-user-policy-remove')}</button></div></td></tr>}</For></tbody></table></div>
  <Show when={ready()&&rows().length===0}><p>{t('assist-user-policy-empty')}</p></Show>
  <ConfirmDialog open={!!removing()} title={t('assist-user-policy-remove-title',{user:userName(removing()?.scopeId??'')})} body={t('assist-user-policy-remove-help')} confirmLabel={t('assist-user-policy-remove')} danger={false} onConfirm={remove} onCancel={()=>setRemoving(null)}/>
 </section>;
}
