import {createSignal,For,onCleanup,Show,type JSX} from 'solid-js';
import {observePreferenceAccount,preferenceAccountIsCurrent,type PreferenceAccount} from '../../api/accountPreferenceLifecycle.ts';
import {apiFetch} from '../../api/http.ts';
import {withBase} from '../../api/basePath.ts';
import {PasswordInput} from '../../components/PasswordInput.tsx';
import {ConfirmDialog} from '../../screens/Admin/shell/ConfirmDialog.tsx';
import {formatDateTime,t} from '../../i18n';
import * as css from './styles.css.ts';

export interface SubscriptionWindow {usedPercent:number;windowDurationMins:number;resetsAt:number}
export interface SubscriptionStatus {
 configured:true;provider:'claude-code'|'codex';authenticated:boolean;authMethod:string|null;accountLabel:string|null;
 loginStatus:'none'|'pending'|'connected'|'failed';login?:{verificationUrl:string;userCode:string;expiresAt:number};
 rateLimits?:{primary?:SubscriptionWindow;secondary?:SubscriptionWindow};error?:string;
}
const loginUrl=(status:SubscriptionStatus|null):string|null=>{
 try{const url=new URL(status?.login?.verificationUrl??'');return url.protocol==='https:'&&['auth.openai.com','chatgpt.com','openai.com'].includes(url.hostname)?url.href:null;}catch{return null;}
};
export function SubscriptionConnection():JSX.Element{
 const [status,setStatus]=createSignal<SubscriptionStatus|null>(null),[error,setError]=createSignal(false),[busy,setBusy]=createSignal(false),[token,setToken]=createSignal(''),[disconnecting,setDisconnecting]=createSignal(false);
 let owner:PreferenceAccount|null=null,controller:AbortController|undefined,poll:ReturnType<typeof setTimeout>|undefined;
 async function request(method:'GET'|'POST'|'DELETE'='GET'):Promise<boolean>{
  const captured=owner;if(!captured||!preferenceAccountIsCurrent(captured))return false;
  controller?.abort();if(poll)clearTimeout(poll);controller=new AbortController();const signal=controller.signal;
  setBusy(true);setError(false);
  const body=method==='POST'?JSON.stringify(status()?.provider==='claude-code'?{setupToken:token()}:{}):undefined;
  if(method==='POST')setToken('');
  try{
   const response=await apiFetch(withBase('/api/assist/subscription'+(method==='GET'?'':'/login')),{method,signal,cache:'no-store',...(body?{headers:{'content-type':'application/json'},body}:{})});
   if(!response.ok)throw new Error('subscription request refused');
   const result=await response.json() as SubscriptionStatus|{configured:false};
   if(signal.aborted||!preferenceAccountIsCurrent(captured))return false;
   setStatus(result.configured===true?result:null);
   if(result.configured===true&&result.loginStatus==='pending'&&result.login&&result.login.expiresAt*1000>Date.now())poll=setTimeout(()=>void request(),3000);
   return true;
  }catch{if(!signal.aborted&&preferenceAccountIsCurrent(captured))setError(true);return false;}
  finally{if(!signal.aborted&&preferenceAccountIsCurrent(captured))setBusy(false);}
 }
 const off=observePreferenceAccount(next=>{owner=next;controller?.abort();if(poll)clearTimeout(poll);setStatus(null);setToken('');setBusy(false);setError(false);setDisconnecting(false);if(next)void request();});
 onCleanup(()=>{off();controller?.abort();if(poll)clearTimeout(poll);setToken('');});
 const windows=()=>Object.values(status()?.rateLimits??{}).filter((window):window is SubscriptionWindow=>!!window);
 return <Show when={status()} fallback={<Show when={error()}><section class={css.section}><h4>{t('assist-subscription-title')}</h4><p role="alert">{t('assist-subscription-failed')}</p><button type="button" class={css.ghost} disabled={busy()} onClick={()=>void request()}>{t('assist-subscription-refresh')}</button></section></Show>}>{connection=><section class={css.section} data-testid="assist-subscription">
  <h4>{t('assist-subscription-title')}</h4><p class={css.meta}>{t('assist-subscription-help')}</p>
  <p class={css.prose}>{t(connection().provider==='codex'?'assist-subscription-codex':'assist-subscription-claude')}</p>
  <p role="status" class={css.prose}>{connection().authenticated?t('assist-subscription-connected',{account:connection().accountLabel??t('assist-subscription-own-account')}):t('assist-subscription-disconnected')}</p>
  <Show when={connection().error}><p class={css.meta}>{t('assist-subscription-client-unavailable')}</p></Show>
  <Show when={error()}><p role="alert">{t('assist-subscription-failed')}</p></Show>
  <Show when={connection().loginStatus==='pending'&&connection().login}>{login=><div class={css.field}><p>{t('assist-subscription-device-help')}</p><Show when={loginUrl(connection())}>{url=><a href={url()} target="_blank" rel="noopener noreferrer">{t('assist-subscription-open-login')}</a>}</Show><code>{login().userCode}</code><p>{t('assist-subscription-expires',{date:formatDateTime(new Date(login().expiresAt*1000).toISOString())})}</p></div>}</Show>
  <For each={windows()}>{window=><p class={css.prose}>{t('assist-subscription-window',{percent:Math.min(100,Math.max(0,window.usedPercent)),minutes:window.windowDurationMins,reset:formatDateTime(new Date(window.resetsAt*1000).toISOString())})}</p>}</For>
  <Show when={!connection().authenticated&&connection().provider==='claude-code'}><p class={css.meta}>{t('assist-subscription-claude-token-help')}</p><PasswordInput id="assist-subscription-token" class={css.input} label={t('assist-subscription-setup-token')} autocomplete="off" value={token()} onInput={event=>setToken(event.currentTarget.value)} maxlength={4096}/></Show>
  <div class={css.toolbar}><Show when={!connection().authenticated}><button type="button" class={css.button} disabled={busy()||connection().loginStatus==='pending'||connection().provider==='claude-code'&&!token().trim()} onClick={()=>void request('POST')}>{t('assist-subscription-connect')}</button></Show><button type="button" class={css.ghost} disabled={busy()} onClick={()=>void request()}>{t('assist-subscription-refresh')}</button><Show when={connection().authenticated||connection().loginStatus==='pending'}><button type="button" class={css.ghost} disabled={busy()} onClick={()=>setDisconnecting(true)}>{t('assist-subscription-disconnect')}</button></Show></div>
  <ConfirmDialog open={disconnecting()} title={t('assist-subscription-disconnect-title')} body={t('assist-subscription-disconnect-help')} confirmLabel={t('assist-subscription-disconnect')} danger={false} onCancel={()=>setDisconnecting(false)} describeError={()=>t('assist-subscription-failed')} onConfirm={async()=>{if(!await request('DELETE'))throw new Error('disconnect failed');setDisconnecting(false);}}/>
 </section>}</Show>;
}
