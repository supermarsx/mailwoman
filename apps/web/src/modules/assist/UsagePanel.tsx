import {ObservabilityPanel} from './ObservabilityPanel.tsx';
import {SubscriptionConnection} from './SubscriptionConnection.tsx';
import {createSignal,onCleanup,For,Show,type JSX} from 'solid-js';
import {apiFetch} from '../../api/http.ts';
import {withBase} from '../../api/basePath.ts';
import {observePreferenceAccount,preferenceAccountIsCurrent} from '../../api/accountPreferenceLifecycle.ts';
import {t,formatDateTime,formatNumber} from '../../i18n';
import * as css from './styles.css.ts';
interface Status {profileId:string;windows:{metric:string;usedOrReserved:number;limit:number;resetsAt:number}[]}
export function UsagePanel():JSX.Element{
 const [data,setData]=createSignal<Status|null>(null),[error,setError]=createSignal(false),[busy,setBusy]=createSignal(false);
 let reload:()=>void=()=>{},controller:AbortController|undefined;
 const off=observePreferenceAccount(owner=>{controller?.abort();setData(null);setError(false);setBusy(false);reload=()=>{};if(!owner)return;
  reload=()=>{controller?.abort();controller=new AbortController();const signal=controller.signal;setBusy(true);setError(false);void apiFetch(withBase('/api/assist/usage'),{signal,cache:'no-store'}).then(async response=>{if(!response.ok)throw new Error('usage unavailable');const value=await response.json() as Status;if(!signal.aborted&&preferenceAccountIsCurrent(owner))setData(value);}).catch(()=>{if(!signal.aborted&&preferenceAccountIsCurrent(owner))setError(true);}).finally(()=>{if(!signal.aborted&&preferenceAccountIsCurrent(owner))setBusy(false);});};reload();
 });onCleanup(()=>{off();controller?.abort();});
 return <><section class={css.section}><h4>{t('assist-usage-title')}</h4><p class={css.meta}>{t('assist-limits-help')}</p><button type="button" class={css.ghost} disabled={busy()} onClick={()=>reload()}>{t('assist-usage-refresh')}</button><Show when={error()}><p role="alert">{t('assist-usage-unavailable')}</p></Show><Show when={data()}>{status=><><p>{t('assist-usage-profile',{profile:status().profileId||t('assist-usage-deployment')})}</p><For each={status().windows}>{window=><p class={css.prose}>{t(`assist-usage-${window.metric.replaceAll('.','-')}`,{used:formatNumber(window.usedOrReserved),limit:window.limit?formatNumber(window.limit):t('assist-usage-unlimited'),reset:formatDateTime(new Date(window.resetsAt*1000).toISOString())})}</p>}</For></>}</Show></section><SubscriptionConnection/><ObservabilityPanel/></>;
}
