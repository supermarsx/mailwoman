// Admin › Observability › Statistics (t106 layout).
//
// One period control at the top applies to every figure, chart and table that
// covers a period. Below it three sections: key figures (stat tiles), charts
// (one card each) and tables. Figures that are a reading of "now" (accounts,
// sessions, storage, outbox) say so in their labels and reload with the page's
// refresh. Loading keeps the page in place: skeletons the size of the final
// cards on the first load, the last render dimmed on later ones (t75).

import {Icon} from '../../components/Icon.tsx';
import {formatDateTime} from '../../i18n/format.ts';
import {createSignal,createEffect,onCleanup,createResource,For,Show,onMount,type JSX} from 'solid-js';
import {loadCatalog,t} from '../../i18n';
import {useShell} from './shell/context.ts';
import {adminPageSnapshot,DASHBOARD_SNAPSHOT} from './shell/readSnapshots.ts';
import {adminSessionGeneration} from '../../api/adminSession.ts';
import type {DashboardResult} from '../../api/admin/dashboard.ts';
import {resourceValue} from '../../components/resourceValue.ts';
import {createRequestHistory,HistoryNotes,PeriodPicker,TrafficCharts,TrafficTables,TrafficTiles} from './RequestHistory.tsx';
import {PersistedStats} from './PersistedStats.tsx';
import {createClientTiming,ClientTimingCharts,ClientTimingNote,ClientTimingTables,ClientTimingTiles} from './ClientTimings.tsx';
import {StatTile} from './shell/StatTile.tsx';
import {BarRows} from './shell/BarChart.tsx';
import {ChartCard,StatsSection,TileSkeleton} from './shell/ChartCard.tsx';
import {formatBytes,formatCount,formatMs} from './Dashboard/format.ts';
import * as css from './Dashboard/dashboard.css.ts';
import * as stats from './shell/stats.css.ts';
import {num,obj,type DashboardHealth} from '../../api/admin/health.ts';

/** Messages not yet sent: due, retrying or being sent (t103 outbox probe). */
function outboxWaiting(h: DashboardHealth | null | undefined): number | null {
  const m = h?.components?.outbox?.status === 'disabled' ? undefined : h?.components?.outbox?.metrics;
  if (!m) return null;
  const parts = [num(m, 'queued'), num(m, 'deferred'), num(m, 'sending')];
  return parts.some((v) => v === null) ? null : parts.reduce<number>((a, v) => a + (v ?? 0), 0);
}

/** Sends that failed or ended with delivery unknown in the last hour. */
function outboxFailedHour(h: DashboardHealth | null | undefined): number | null {
  const m = h?.components?.outbox?.status === 'disabled' ? undefined : h?.components?.outbox?.metrics;
  if (!m) return null;
  const s = obj(m, 'sendsLastHour');
  const f = num(s, 'failed');
  const u = num(s, 'uncertain');
  return f === null || u === null ? null : f + u;
}

const ACCOUNT_KEYS=['provisionedUsers','accountsSignedIn24h','accountsSignedIn7d','domains','activeSessions','activeAdminSessions'] as const;
const STATISTICS_SNAPSHOT=Symbol('observability-statistics');

function Group(props:{title:string;children:JSX.Element}):JSX.Element {
 return <div data-metric-group="" class={stats.group} role="group" aria-label={props.title}><h4 class={stats.groupTitle}>{props.title}</h4><div class={stats.tiles}>{props.children}</div></div>;
}

// Read only the permitted key figures. Exclude chart descriptions, links,
// request paths and the duplicate visual rendering of accessible deltas.
function metricGroups(view:HTMLElement):string {
 return Array.from(view.querySelectorAll('[data-metric-group]'),group=>{
  const rows=Array.from(group.querySelectorAll('figure'),tile=>{
   const cells=Array.from(tile.querySelectorAll('figcaption, p:not([data-delta]), [data-delta] span:not([aria-hidden])'),
    node=>node.textContent?.trim().replace(/[\t\r\n]+/g,' '));
   return cells.join('\t');
  });
  return [group.getAttribute('aria-label'),...(rows.length?rows:[t('admin-shell-not-available')])].join('\n');
 }).join('\n\n');
}

export function ObservabilityStats(props:{title?:string}={}):JSX.Element {
 const shell=useShell();
 onMount(()=>void loadCatalog('admin-stats'));
 const canDash=()=>shell.can.can('dashboard.read');
 const dashboard=adminPageSnapshot<DashboardResult>(shell,DASHBOARD_SNAPSHOT);
 const snapshot=adminPageSnapshot<DashboardResult>(shell,STATISTICS_SNAPSHOT);
 const [result,{refetch}]=createResource(()=>canDash()||undefined,async()=>{
  const epoch=adminSessionGeneration();
  const value=await (shell.services.loadStatistics??shell.services.loadDashboard)();
  if(value.kind==='ok')snapshot.save(value,epoch);
  if(value.kind==='error'&&(value.status===401||value.status===403)){
   snapshot.clear(epoch);dashboard.clear(epoch);
  }
  return value;
 },{initialValue:snapshot.read()??dashboard.read()});
 const history=createRequestHistory();
 const canTiming=()=>shell.can.can('observability.read');
 const timing=createClientTiming(history,canTiming);
 const dash=()=>{const value=canDash()?resourceValue(result):undefined;return value?.kind==='ok'?value.data:undefined;};
 const dashFirstLoad=()=>canDash()&&result.loading&&dash()===undefined;
 const dashMissing=()=>canDash()&&!result.loading&&dash()===undefined;
 const busy=()=>history.loading()||result.loading;
 let view!:HTMLDivElement;
 const [copying,setCopying]=createSignal(false);
 const [copied,setCopied]=createSignal(false);
 const [manual,setManual]=createSignal('');
 const copyBusy=()=>busy()||history.comparing()||timing.loading()||!(history.data()||timing.data()||dash());
 let timer:ReturnType<typeof setTimeout>|undefined;
 let generation=0;
 createEffect(()=>{
  canDash();canTiming();copyBusy();history.data();timing.data();dash();
  onCleanup(()=>{generation++;clearTimeout(timer);setManual('');setCopied(false);});
 });
 async function copyMetrics(){
  if(copying()||copyBusy())return;
  const current=generation;
  const period=history.data()??timing.data();
  const range=period?t('admin-history-range',{from:formatDateTime(period.from*1000),to:formatDateTime(period.to*1000),seconds:period.bucketSeconds}):'';
  const text=[t('admin-stats-key-figures'),range,metricGroups(view)].filter(Boolean).join('\n\n');
  setCopying(true);setManual('');setCopied(false);clearTimeout(timer);
  try{
   await navigator.clipboard.writeText(text);
   if(current===generation){setCopied(true);timer=setTimeout(()=>setCopied(false),2500);}
  }catch{
   if(current===generation)setManual(text);
  }finally{setCopying(false);}
 }
 const stale=()=>busy()&&(history.data()!==undefined||dash()!==undefined);
 const unavailable=()=>t('admin-shell-not-available');
 const skeletons=(n:number)=><For each={Array.from({length:n})}>{()=><TileSkeleton/>}</For>;
 return <section class={css.page} aria-label={props.title??t('admin-obs-statistics')} aria-busy={busy()} data-testid="statistics">
  <div class={css.head}><h2>{props.title??t('admin-obs-statistics')}</h2>
   <button type="button" class="btn btn--ghost" disabled={copyBusy()||copying()} onClick={()=>void copyMetrics()}><Icon name="copy"/>{t('admin-stats-copy')}</button>
   <Show when={copied()}><span role="status">{t('ce-copied')}</span></Show>
  </div>
  <Show when={manual()}>{text=><div>
   <p role="alert">{t('admin-stats-copy-failed')}</p>
   <textarea readOnly rows={10} cols={60} aria-label={t('admin-stats-key-figures')} value={text()} ref={el=>queueMicrotask(()=>{if(el.isConnected){el.focus();el.select();}})}/>
   <button type="button" class="btn btn--ghost" onClick={()=>setManual('')}>{t('common-close')}</button>
  </div>}</Show>
  <PeriodPicker history={history} refreshLabel={t('admin-stats-refresh')} onRefresh={()=>{if(canDash())void refetch();}}/>
  <HistoryNotes history={history}/>
  <Show when={canTiming()}><ClientTimingNote timing={timing}/></Show>
  <div ref={view} class={`${stats.view} ${stale()?stats.stale:''}`}>
   <StatsSection kind="tiles" title={t('admin-stats-key-figures')} testId="stats-tiles">
    <Group title={t('admin-stats-group-traffic')}><TrafficTiles history={history}/></Group>
    <Show when={canTiming()}>
     <Group title={t('admin-ct-group')}><ClientTimingTiles timing={timing}/></Group>
     <Group title={t('admin-ct-group-folder')}><ClientTimingTiles timing={timing} group="folder"/></Group>
     <Group title={t('admin-ct-group-message')}><ClientTimingTiles timing={timing} group="message"/></Group>
    </Show>
    <Show when={canDash()}>
     <Show when={!dashMissing()} fallback={<p role="status">{unavailable()}</p>}>
      <Group title={t('admin-obs-accounts')}>
       <Show when={dash()} fallback={skeletons(ACCOUNT_KEYS.length)}>{value=><For each={ACCOUNT_KEYS}>{key=><StatTile label={t(`admin-obs-count-${key}`)} value={value().counts[key]} format={formatCount}/>}</For>}</Show>
      </Group>
      <Group title={t('admin-dash-security')}>
       <Show when={dash()} fallback={skeletons(3)}>{value=><Show when={value().security} fallback={<p class={stats.cardUnit}>{unavailable()}</p>}>{security=><>
        <StatTile label={t('admin-dash-failed-webmail')} value={security().failedLogins24h.webmail} format={formatCount}/>
        <StatTile label={t('admin-dash-failed-admin')} value={security().failedLogins24h.admin} format={formatCount}/>
        <StatTile label={t('admin-dash-active-blocks')} value={security().activeBlocks} format={formatCount}/>
       </>}</Show>}</Show>
      </Group>
      <Group title={t('admin-stats-group-storage')}>
       <Show when={dash()} fallback={skeletons(6)}>{value=><>
        <StatTile label={t('admin-dash-db-size')} value={value().storage?.dbBytes??null} format={formatBytes}/>
        <StatTile label={t('admin-dash-wal-size')} value={value().storage?.walBytes??null} format={formatBytes}/>
        <StatTile label={t('admin-dash-index-size')} value={value().storage?.searchIndexBytes??null} format={formatBytes}/>
        <StatTile label={t('admin-obs-db-latency')} value={value().health?.dbPingMs??null} format={formatMs}/>
        <StatTile label={t('admin-obs-outbox-pending')} value={outboxWaiting(value().health)} format={formatCount}/>
        <StatTile label={t('admin-obs-outbox-failed-hour')} value={outboxFailedHour(value().health)} format={formatCount}/>
       </>}</Show>
      </Group>
     </Show>
    </Show>
   </StatsSection>
   <StatsSection kind="charts" title={t('admin-stats-charts')} testId="stats-charts">
    <div class={stats.charts}>
     <TrafficCharts history={history}/>
     <Show when={canTiming()}><ClientTimingCharts timing={timing}/></Show>
     <Show when={dash()?.blockedAccounts}>{blocked=>{
      const bars=()=>blocked().byDomain.map(row=>({label:row.domain,value:row.accounts}));
      return <ChartCard testId="chart-blocked" title={t('admin-dash-blocked-chart')} unit={t('admin-stats-unit-accounts')}
       summary={t('admin-stats-bars-about',{count:bars().length})}
       table={{columns:[t('admin-shell-chart-col-item'),t('admin-shell-chart-col-value')],numeric:[false,true],rows:bars().map(b=>[b.label,formatCount(b.value)])}}
       empty={bars().length===0?t('admin-stats-empty-blocked'):undefined}>
       <BarRows bars={bars()} format={formatCount}/>
      </ChartCard>;
     }}</Show>
    </div>
   </StatsSection>
   <Show when={canTiming()}><PersistedStats source="clientTiming"/></Show>
   <StatsSection kind="tables" title={t('admin-stats-tables')} testId="stats-tables">
    <div class={stats.tables}><TrafficTables history={history}/><Show when={canTiming()}><ClientTimingTables timing={timing}/></Show></div>
   </StatsSection>
  </div>
  <Show when={dashFirstLoad()}><span class={stats.cardUnit} role="status">{t('admin-stats-loading')}</span></Show>
 </section>;
}
