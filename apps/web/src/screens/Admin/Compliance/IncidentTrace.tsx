import {For,Show,createResource,createSignal,createUniqueId,onCleanup,useContext,type JSX} from 'solid-js';
import {formatDateTime,loadCatalog,t} from '../../../i18n';
import {adminRequest} from '../shell/adminApi.ts';
import {ShellContext} from '../shell/context.ts';
import {AuditActor, type AuditActorFields} from '../shell/AuditActor.tsx';
import {describeAdminError} from '../shell/Feedback.tsx';
import {hrefFor,sectionPath} from '../shell/router.ts';
import * as css from '../admin.css.ts';
import * as ccss from './compliance.css.ts';

interface TraceEvent extends AuditActorFields {
  id:string; at:number; actorKind:string; action:string; kind:string|null;
  fromCountry:string|null; toCountry:string|null; disposition:string|null; session:string|null;
  requestId:string|null; maskedIp:string|null; reason:string|null;
}
interface Trace {source:TraceEvent|null; events:TraceEvent[]; windowSeconds:number; truncated:boolean}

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

function Stamp(props:{at:number}):JSX.Element {
  const iso=()=>new Date(props.at*1000).toISOString();
  return <time dateTime={iso()} title={iso()}>{formatDateTime(props.at*1000,{dateStyle:'medium',timeStyle:'long'})}</time>;
}

function TracePanel(props:{id:string;logAccess:boolean}):JSX.Element {
  void loadCatalog('admin-security');
  const shell=useContext(ShellContext)!;
  const controller=new AbortController();
  onCleanup(()=>controller.abort());
  const [trace,{refetch}]=createResource(async()=>(await adminRequest<Trace>('/incidents/'+encodeURIComponent(props.id)+'/trace',{signal:controller.signal})).data);
  const link=(path:string,label:string)=><a href={hrefFor(path)} onClick={e=>{
    if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||e.button!==0)return;
    e.preventDefault();void shell.router.navigate(path);
  }}>{label}</a>;
  const reason=(event:TraceEvent)=>event.kind&&['impossibleTravel','concurrentUse','rotationReuse','countryChange','countryUnavailable','fingerprintMismatch'].includes(event.kind)
    ?t('admin-session-watch-kind-'+event.kind):event.kind||event.action;
  return <section class={ccss.trace} aria-label={t('res-trace')} aria-busy={trace.loading}>
    <Show when={trace.loading}><p role="status">{t('common-loading')}</p></Show>
    <Show when={trace.error}><div role="alert">{describeAdminError(trace.error)} <button type="button" class="btn" onClick={()=>void refetch()}>{t('common-retry')}</button></div></Show>
    <Show when={!trace.error&&!trace.loading&&trace()}>{data=>
      <Show when={data().source} fallback={<p role="status">{t('res-trace-missing')}</p>}>{source=>
        <>
          <div class={ccss.row}>
            <span>{t('admin-session-account')}</span>
            <strong class={ccss.traceActor}><AuditActor {...source()} wrap/></strong>
            <span class={css.badge}>{source().actorKind}</span>
            <Show when={props.logAccess}>{link(sectionPath('logs',['application'],{q:source().id}),t('admin-app-logs-title'))}</Show>
          </div>
          <div class={ccss.row}>
            <strong>{reason(source())}</strong><Stamp at={source().at}/>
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
          <Show when={!data().events.length}><p class={css.note}>{t('res-trace-empty')}</p></Show>
          <Show when={data().truncated}><p role="status">{t('res-trace-truncated')}</p></Show>
          <ol class={ccss.traceList}>
            <For each={[...data().events,source()].sort((a,b)=>a.at-b.at)}>{event=>
              <li class={ccss.traceEvent} data-source={event.id===source().id}>
                <div class={ccss.row}>
                  <Show when={event.id===source().id}><span class={css.badge}>{t('res-trace-source')}</span></Show>
                  <Stamp at={event.at}/><strong><bdi>{event.action}</bdi></strong>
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
    <div id={panel} hidden={!open()}><Show when={open()}><TracePanel id={props.id} logAccess={globalGrant('logs.read')}/></Show></div>
  </Show>;
}
