import {createEffect,For,Show,type JSX} from 'solid-js';
import { t } from '../i18n';
import {settings} from '../api/settings.ts';
import { InlineLoading } from './InlineLoading.tsx';
import {Spinner} from './spinner/Spinner.tsx';
import {useDelayedBusy} from './useDelayedBusy.ts';
import {useLoadingNotice} from './useLoadingNotice.ts';
import * as a11y from './mailA11y.css.ts';
import * as css from './MessageLoading.css.ts';

function Skeleton(props:{delay:number;message:string;active:boolean;onVisible?:(()=>void)|undefined}):JSX.Element {
 const visible=useDelayedBusy(()=>props.active,props.delay);
 createEffect(()=>{if(visible())props.onVisible?.();});
 let noticeOwner:HTMLDivElement|undefined;
 useLoadingNotice(()=>props.active,()=>noticeOwner);
 return <div ref={noticeOwner} class={css.root} role="status" aria-live="polite" aria-busy="true" data-testid="viewer-loading" data-visible={visible()}>
  <span class={a11y.srOnly}>{props.message}</span>
  <Show when={visible()}><div class={css.skeleton} data-skeleton="viewer" aria-hidden="true">
   <div class={css.status}><Spinner class={css.spinner}/><span>{props.message}</span></div>
   <div class={css.track}><span class={css.activity}/></div>
   <div class={css.copy}><For each={[4,3,2]}>{count=><div class={css.paragraph}><For each={[0,1,2,3].slice(0,count)}>{()=> <span class={css.line}/>}</For></div>}</For></div>
  </div></Show>
 </div>;
}
/** Local, delayed viewer skeleton; existing user/admin appearance choices apply. */
export function MessageLoading(props: { variant?: string; delayMs?: number; message?: string; active?:boolean; onVisible?:(()=>void)|undefined }): JSX.Element {
  const variant=()=>props.variant??String(settings()['reader.loading']?.value??'skeleton');
  const delay=()=>{const value=props.delayMs??Number(settings()['reader.loadingDelayMs']?.value??120);return Number.isFinite(value)?Math.max(0,Math.min(1000,value)):120;};
  return <Show when={variant()!=='indicator'&&variant()!=='none'} fallback={<InlineLoading active={props.active!==false} onVisible={props.onVisible} class={css.loading} message={props.message??t('common-loading')} delayMs={variant()==='none'?3_600_000:delay()}/>}><Skeleton active={props.active!==false} onVisible={props.onVisible} delay={delay()} message={props.message??t('common-loading')}/></Show>;
}
