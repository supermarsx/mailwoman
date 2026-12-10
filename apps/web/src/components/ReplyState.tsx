import {requestDraftPreview} from './compose/draftPreview.ts';
import {For,Show,createMemo,createSignal,type JSX} from 'solid-js';
import {Icon} from './Icon.tsx';
import {t} from '../i18n/index.ts';
import {formatDateTime} from '../i18n/format.ts';
import * as css from './replyState.css.ts';
import {discardReplyDraft,type ReplyDraft} from './compose/replyDrafts.ts';
import {preferenceAccount,preferenceAccountIsCurrent} from '../api/accountPreferenceLifecycle.ts';
import {createConfirm} from './confirm.tsx';
import {toast} from './toast/toast.ts';
export function ReplyDraftIndicator():JSX.Element{return <span class={css.indicator} role="img" aria-label={t('mail-reply-draft')} title={t('mail-reply-draft')} data-testid="row-reply-draft"><Icon name="compose"/></span>;}
export function OpenReplyDraft(props:{draft:ReplyDraft;onOpen:(id:string)=>void}):JSX.Element{
 return <button type="button" class="btn btn--ghost" aria-label={t('mail-reply-draft-open')} title={t('mail-reply-draft-open')} data-reply-draft-id={props.draft.id} onClick={event=>{event.stopPropagation();props.onOpen(props.draft.id);}}><Icon name="compose"/></button>;
}
export function ReaderReplyState(props:{drafts:readonly ReplyDraft[]|undefined;onOpen?:((id:string)=>void)|undefined;compact?:boolean}):JSX.Element{
 const confirm=createConfirm();const [busy,setBusy]=createSignal(false);
 const draftsById=createMemo(()=>new Map(props.drafts?.map(draft=>[draft.id,draft])));
 const draftIds=createMemo(()=>[...draftsById().keys()]);
 async function discard(draft:ReplyDraft):Promise<void>{
  const owner=preferenceAccount();if(!owner||busy())return;
  if(!await confirm.ask({title:t('mail-reply-draft-discard-title'),body:t('mail-reply-draft-discard-detail'),confirmLabel:t('mail-draft-discard-action'),cancelLabel:t('common-cancel'),testId:'reply-discard-confirm'}))return;
  if(!draftsById().has(draft.id)||!preferenceAccountIsCurrent(owner))return;
  setBusy(true);
  const notice=toast.info(t('mail-draft-discarding'),{busy:true,duration:Infinity,testId:'draft-discard-progress'});
  try{await discardReplyDraft(owner,draft);}catch(error){
   const problem=error instanceof Error?error.message:'';
   if(preferenceAccountIsCurrent(owner))toast.error(t(problem==='draftConflict'?'mail-draft-conflict':problem==='draftSaveUncertain'?'mail-draft-uncertain':'mail-draft-discard-pending'));
  }finally{toast.dismiss(notice);setBusy(false);}
 }
 function actions(draft:()=>ReplyDraft):JSX.Element{
  return <span class={css.noticeActions}>
   <button type="button" class="btn btn--ghost" aria-label={t('mail-reply-draft-view')} title={t('mail-reply-draft-view')} data-testid="reader-view-reply" onClick={event=>{event.stopPropagation();requestDraftPreview(draft().id);}}><Icon name="eye"/></button>
   <Show when={props.onOpen}>{open=><OpenReplyDraft draft={draft()} onOpen={open()}/>}</Show>
   <button type="button" class="btn btn--ghost" aria-label={t('mail-reply-draft-discard')} title={t('mail-reply-draft-discard')} disabled={busy()} data-testid="reader-discard-reply" onClick={event=>{event.stopPropagation();void discard(draft());}}><Icon name="delete"/></button>
  </span>;
 }
 return <><confirm.Dialog/><Show when={draftsById().size>0}>
  <div class={css.reader} data-testid="reader-reply-state">
   <Show when={props.compact} fallback={<Show when={draftsById().size>0}>
    <div class={css.draftCard} data-testid="reply-in-progress-notice">
     <table class={css.draftTable}>
      <caption class={css.draftCaption}>
       <span class={css.noticeText}><Icon name="compose"/>{t(draftsById().size===1?'mail-reply-draft':'mail-related-reply-drafts')}</span>
      </caption>
      <thead><tr>
       <th scope="col">{t('common-attach-column-subject')}</th>
       <th scope="col">{t('mail-reply-draft-activity')}</th>
       <th scope="col" class={css.draftActions}>{t('common-actions')}</th>
      </tr></thead>
      <tbody>
       <For each={draftIds()}>{id=>{
        const draft=()=>draftsById().get(id)!;
        const subject=()=>draft().subject||t('mail-no-subject');
        return <tr>
         <th scope="row" dir="auto">
          <Show when={props.onOpen} fallback={subject()}>{open=><button type="button" class={css.draftSubject} onClick={event=>{event.stopPropagation();open()(id);}}>{subject()}</button>}</Show>
         </th>
         <td>{formatDateTime(draft().savedAt)}</td>
         <td class={css.draftActions}>{actions(draft)}</td>
        </tr>;
       }}</For>
      </tbody>
     </table>
    </div>
   </Show>}>
    <For each={draftIds()}>{id=>{
     const draft=()=>draftsById().get(id)!;
     return <div class={css.notice} role="status" data-testid="reply-in-progress-notice" onClick={()=>props.onOpen?.(id)} classList={{[css.noticeClickable]:!!props.onOpen}}>
      <span class={css.noticeText}><Icon name="compose"/>{t('mail-reply-draft')}</span>
      <Show when={draftsById().size>1}><span class={css.noticeDetail} title={draft().subject}>{draft().subject}{draft().subject?' · ':''}{formatDateTime(draft().savedAt)}</span></Show>
      {actions(draft)}
     </div>;
    }}</For>
   </Show>
  </div>
 </Show></>;
}
