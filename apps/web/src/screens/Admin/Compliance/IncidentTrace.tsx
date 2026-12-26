import {For,Show,createResource,createSignal,createUniqueId,onCleanup,useContext,type JSX} from 'solid-js';
import {formatDateTime,formatNumber,loadCatalog,t} from '../../../i18n';
import {adminRequest} from '../shell/adminApi.ts';
import {ShellContext} from '../shell/context.ts';
import {AuditActor, type AuditActorFields} from '../shell/AuditActor.tsx';
import {describeAdminError} from '../shell/Feedback.tsx';
import {hrefFor,sectionPath} from '../shell/router.ts';
import * as css from '../admin.css.ts';
import * as ccss from './compliance.css.ts';

interface TraceEvent extends AuditActorFields {
  id:string; at:number; timestamp?:string; actorKind:string; action:string; kind:string|null;
  fromCountry:string|null; toCountry:string|null; disposition:string|null; session:string|null;
  requestId:string|null; maskedIp:string|null; reason:string|null;
}
interface Trace {source:TraceEvent|null; events:TraceEvent[]; windowSeconds:number; truncated:boolean; earlierCursor?:string|null; laterCursor?:string|null}
type Direction='earlier'|'later';
interface Page {seconds:number; direction?:Direction; cursors:string[]}
const windows=[1800,3600,21600,86400];

function compareEvents(a:TraceEvent,b:TraceEvent):number {
  if(a.at!==b.at)return a.at-b.at;
  if(a.timestamp&&b.timestamp&&a.timestamp!==b.timestamp)return a.timestamp<b.timestamp?-1:1;
  return a.id===b.id?0:a.id<b.id?-1:1;
}

function Identifier(props:{label:string;value:string}):JSX.Element {
  const [result,setResult]=createSignal<'copied'|'failed'>();
  async function copy(){
    try {await navigator.clipboard.writeText(props.value);setResult('copied');}
    catch {setResult('failed');}
  }
  return <div class={ccss.traceId}>
    <span>{props.label}</span><code dir="ltr">{props.value}</code>
    <button class={ccss.linkButton} type="button" aria-label={t('common-copy')+' '+props.label+' '+props.value} onClick={copy}>{t('common-copy')}</button>
    <span role="status">{result()==='copied'?t('ce-copied'):result()==='failed'?t('res-trace-copy-failed'):''}</span>
  </div>;
}

function Stamp(props:{at:number;timestamp?:string|undefined}):JSX.Element {
  const iso=()=>props.timestamp??new Date(props.at*1000).toISOString();
  return <time dateTime={iso()} title={iso()}>{formatDateTime(props.at*1000,{dateStyle:'medium',timeStyle:'long'})}</time>;
}

function TracePanel(props:{id:string;logAccess:boolean;globalSessions:boolean}):JSX.Element {
  void loadCatalog('admin-security');
  const shell=useContext(ShellContext)!;
  // The trace endpoint returns only the next page on the requested side of
  // the source. Walking back replays a cursor, never a cached audit payload.
  const [page,setPage]=createSignal<Page>({seconds:1800,cursors:[]});
  let controller:AbortController|undefined;
  onCleanup(()=>controller?.abort());
  const [trace,{refetch}]=createResource(page,async request=>{
    controller?.abort();
    controller=new AbortController();
    const params=new URLSearchParams();
    if(request.seconds!==1800)params.set('windowSeconds',String(request.seconds));
    if(request.direction)params.set(request.direction,request.cursors.at(-1)!);
    const path='/incidents/'+encodeURIComponent(props.id)+'/trace'+(params.size?'?'+params:'');
    return (await adminRequest<Trace>(path,{signal:controller.signal})).data;
  });
  const reset=(seconds=page().seconds)=>setPage({seconds,cursors:[]});
  const next=(data:Trace,direction:Direction):Page|undefined=>{
    const {seconds,cursors,direction:side}=page();
    if(side&&side!==direction){
      return cursors.length===1 ? {seconds,cursors:[]} : {seconds,direction:side,cursors:cursors.slice(0,-1)};
    }
    const cursor=direction==='earlier'?data.earlierCursor:data.laterCursor;
    if(cursor&&!cursors.includes(cursor))return {seconds,direction,cursors:[...cursors,cursor]};
    return undefined;
  };
  const sessionsAllowed=(source:TraceEvent)=>source.actorKind==='user' && !!source.actor &&
    (props.globalSessions || (shell.can.can('sessions.read')&&source.actorLink?.section==='users'&&source.actorLink.id===source.actor));
  const link=(path:string,label:string)=><a href={hrefFor(path)} onClick={e=>{
    if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||e.button!==0)return;
    e.preventDefault();void shell.router.navigate(path);
  }}>{label}</a>;
  const reason=(event:TraceEvent)=>event.kind&&['impossibleTravel','concurrentUse','rotationReuse','countryChange','countryUnavailable','fingerprintMismatch'].includes(event.kind)
    ?t(`admin-session-watch-kind-${event.kind}`):event.kind||event.action;
  return <section class={ccss.trace} aria-label={t('res-trace')} aria-busy={trace.loading}>
    <div class={ccss.row}>
      <label class={ccss.row}>{t('res-trace-window')}
        <select class={ccss.field} onChange={e=>reset(Number(e.currentTarget.value))}>
          <For each={windows}>{seconds=><option value={seconds} selected={seconds===page().seconds}>
            ±{formatNumber(seconds<3600?seconds/60:seconds/3600,{style:'unit',unit:seconds<3600?'minute':'hour'})}
          </option>}</For>
        </select>
      </label>
      <Show when={page().direction}><button type="button" class="btn btn--ghost" onClick={()=>reset()}>{t('res-trace-return')}</button></Show>
    </div>
    <Show when={trace.loading}><p role="status">{t('common-loading')}</p></Show>
    <Show when={trace.error}><div role="alert">{describeAdminError(trace.error)} <button type="button" class="btn" onClick={()=>void refetch()}>{t('common-retry')}</button></div></Show>
    <Show when={!trace.error&&!trace.loading&&trace()}>{data=>
      <Show when={data().source} fallback={<p role="status">{t('res-trace-missing')}</p>}>{source=>
        <>
          <div class={ccss.row}>
            <span>{t('admin-session-account')}</span>
            <strong class={ccss.traceActor}><AuditActor {...source()} wrap/></strong>
            <span class={css.badge}>{source().actorKind}</span>
            <Show when={sessionsAllowed(source())}>{link(sectionPath('security',['sessions'],{accountId:source().actor}),t('admin-crumb-sessions'))}</Show>
            <Show when={props.logAccess}>{link(sectionPath('logs',['application'],{q:source().id}),t('admin-app-logs-title'))}</Show>
          </div>
          <div class={ccss.row}>
            <strong>{reason(source())}</strong><Stamp at={source().at} timestamp={source().timestamp}/>
            <Show when={source().fromCountry||source().toCountry}><bdi dir="ltr">{source().fromCountry||'—'} → {source().toCountry||'—'}</bdi></Show>
          </div>
          <Show when={source().reason}><div>{t('admin-obs-ban-reason')} · <code>{source().reason}</code></div></Show>
          <Show when={source().disposition}><div>{t('admin-obs-col-action')} · <strong>{source().disposition}</strong></div></Show>
          <p class={css.note}>{t('admin-session-watch-caveat')}</p>
          <Show when={source().actorLabel && source().actorLabel !== source().actor}>
            <Identifier label={t('admin-session-account')} value={source().actor}/>
          </Show>
          <Identifier label={t('res-trace-incident')} value={props.id}/>
          <h4>{t('res-trace-timeline',{minutes:data().windowSeconds/60})}</h4>
          <div class={ccss.row}>
            <For each={['earlier','later'] as const}>{direction=>{
              const target=()=>next(data(),direction);
              return <button type="button" class="btn btn--ghost" disabled={!target()} onClick={()=>{const to=target();if(to)setPage(to);}}>
                {t(`res-trace-${direction}`)}
              </button>;
            }}</For>
          </div>
          <Show when={!data().events.length&&!page().direction}><p class={css.note}>{t('res-trace-empty')}</p></Show>
          <Show when={data().truncated&&!data().earlierCursor&&!data().laterCursor&&!page().direction}><p role="status">{t('res-trace-truncated')}</p></Show>
          <ol class={ccss.traceList}>
            <For each={(page().direction?[...data().events]:[...data().events,source()]).sort(compareEvents)}>{event=>
              <li class={ccss.traceEvent} data-source={event.id===source().id}>
                <div class={ccss.row}>
                  <Show when={event.id===source().id}><span class={css.badge}>{t('res-trace-source')}</span></Show>
                  <Stamp at={event.at} timestamp={event.timestamp}/><strong><bdi>{event.action}</bdi></strong>
                  {link(sectionPath('observability',['audit'],{auditId:event.id}),t('admin-obs-audit')+' · '+event.id)}
                </div>
                <Show when={event.id!==source().id&&event.kind}><div>{reason(event)} {event.disposition}</div></Show>
                <Show when={event.maskedIp}><div>{t('admin-session-ip')} · <code dir="ltr">{event.maskedIp}</code></div></Show>
                <Identifier label={t('res-audit')} value={event.id}/>
                <Show when={event.requestId}>{id=><Identifier label={t('res-trace-request')} value={id()}/>}</Show>
                <Show when={event.session}>{session=><Identifier label={t('admin-session-watch-session')} value={session()}/>}</Show>
              </li>}
            </For>
          </ol>
        </>
      }</Show>
    }</Show>
  </section>;
}

export function IncidentTrace(props:{id:string}):JSX.Element {
  const shell=useContext(ShellContext);
  const [open,setOpen]=createSignal(false);
  const panel=createUniqueId();
  const globalGrant=(cap:string)=>{
    const grants=shell?.can.grants();
    if(!grants)return false;
    if(grants.kind==='all')return grants.reason==='no-rbac';
    return grants.me.capabilities.includes(cap)
      && (grants.me.unscopedCapabilities?.includes(cap)??grants.me.domainScope===null);
  };
  return <Show when={globalGrant('privacy.read') && globalGrant('audit.read')} fallback={<p class={css.note}>{t('res-trace-permission')}</p>}>
    <div><button type="button" class="btn" aria-expanded={open()} aria-controls={panel} onClick={()=>setOpen(!open())}>{t('res-trace')}</button></div>
    <div id={panel} hidden={!open()}><Show when={open()}><TracePanel id={props.id} logAccess={globalGrant('logs.read')} globalSessions={globalGrant('sessions.read')}/></Show></div>
  </Show>;
}
