import {createSignal,For,Show,type JSX} from 'solid-js';
import {useApp} from '../../state/context.ts';
import {rememberedMailingLists} from '../../state/rememberedMailingLists.ts';
import {listKey,senderKept,stillReceiving,unsubscribedList} from '../../state/listSubscription.ts';
import {requestCompose} from '../../state/pendingCompose.ts';
import {MailingListBadge} from '../../components/MailingListBadge.tsx';
import {SettingsCard} from './layout/SettingsCard.tsx';
import {t,loadCatalog} from '../../i18n';
import {EMPTY_QUERY,serializeQuery,setField} from '../../search/searchQuery.ts';
export {MAILING_LIST_CARD_SPEC} from './layout/mailFeatureSpecs.ts';
import * as css from './styles.css.ts';
import * as lists from './mailingLists.css.ts';
export function MailingListPreferences():JSX.Element{
 void loadCatalog('mail');const app=useApp(),[query,setQuery]=createSignal('');
 const filtered=()=>{const value=query().trim().toLowerCase();return rememberedMailingLists.rows().filter(row=>[row.name,row.id,row.sender].some(part=>part.toLowerCase().includes(value)));};
 return <SettingsCard id="settings-card-mailing-lists" title={t('settings-mailing-lists-title')} description={t('settings-mailing-lists-help')}>
  <p>{t(rememberedMailingLists.persistent()?'settings-mailing-lists-private':'settings-mailing-lists-session')}</p>
  <label for="remembered-mailing-lists-search">{t('settings-mailing-lists-search')}</label><input id="remembered-mailing-lists-search" type="search" class={css.input} value={query()} onInput={event=>setQuery(event.currentTarget.value)}/>
  <Show when={filtered().length} fallback={<p>{t('settings-mailing-lists-empty')}</p>}><ul class={lists.list}><For each={filtered()}>{row=>{
   const request=()=>unsubscribedList(listKey(app.accountId(),row.id));
   const state=()=>request()?t(stillReceiving(request(),row.receivedAt)?'settings-mailing-lists-still-receiving':'settings-mailing-lists-requested'):t('settings-mailing-lists-observed');
   return <li class={lists.row}><div class={lists.details}><strong>{row.name}</strong><div>{row.sender}</div><small>{state()}{senderKept(row.sender,row.id)?` · ${t('settings-mailing-lists-kept')}`:''}</small></div><MailingListBadge management headers={row.headers} sender={row.sender} accountId={app.accountId()} receivedAt={row.receivedAt} onCompose={requestCompose} onSearchSender={()=>app.searchMessages(serializeQuery(setField(EMPTY_QUERY,'from',row.sender)))}/><button type="button" class="btn btn--ghost" onClick={()=>void rememberedMailingLists.forget(row.id)}>{t('settings-mailing-lists-forget')}</button></li>;
  }}</For></ul></Show>
 </SettingsCard>;
}
