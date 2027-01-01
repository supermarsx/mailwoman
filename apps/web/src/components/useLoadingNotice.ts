import {createEffect,onCleanup,type Accessor} from 'solid-js';
import {t} from '../i18n';
import {toast} from './toast/toast.ts';
import {alertValue} from '../api/notificationControls.ts';

export const SLOW_LOADING_DELAY_MS=5_000;
const MAX_NOTICE_MS=10_000;
const noticeId='page-still-loading';
const pending=new Set<symbol>();

/** One dismissible notice for overlapping slow loads; never interrupts fast work. */
export function useLoadingNotice(active:Accessor<boolean>, owner?:Accessor<HTMLElement|undefined>):void {
 createEffect(()=>{
  if(!active())return;
  const token=Symbol();
  let expiry:ReturnType<typeof setTimeout>;
  const started=Date.now();
  const finish=()=>{
   clearTimeout(timer);
   clearTimeout(expiry);
   document.removeEventListener('visibilitychange',finish);
   window.removeEventListener('pagehide',finish);
   if(pending.delete(token)&&pending.size===0)toast.dismiss(noticeId);
  };
  if(document.hidden)return;
  const timer=setTimeout(()=>{
   const el=owner?.();
   // A delayed background timer may fire long after this screen was left.
   if(document.hidden||Date.now()-started>=SLOW_LOADING_DELAY_MS+MAX_NOTICE_MS||
      (owner&&(!el?.isConnected||el.closest('[hidden],[inert],[aria-hidden="true"]'))))return finish();
   expiry=setTimeout(finish,MAX_NOTICE_MS);
   const first=pending.size===0;
   pending.add(token);
   if(first&&alertValue('notifications.toasts.enabled',true)&&alertValue('notifications.toasts.info',true))toast.info(t('common-loading-still'),{id:noticeId,duration:MAX_NOTICE_MS,busy:true,respectPreferences:true,testId:'slow-loading-toast'});
  },SLOW_LOADING_DELAY_MS);
  document.addEventListener('visibilitychange',finish);
  window.addEventListener('pagehide',finish);
  onCleanup(finish);
 });
}
