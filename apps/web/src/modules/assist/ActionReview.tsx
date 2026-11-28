import type {PreparedUnsubscribe} from './mailTools.ts';
import {For,Show,type JSX} from 'solid-js';
import {useApp} from '../../state/context.ts';
import {settings} from '../../api/settings.ts';
import {t} from '../../i18n';
import {assistPolicy} from './policy.ts';
import type {ReviewedAction} from './actions.ts';
import * as css from './styles.css.ts';
export const toolLabel=(tool:string):string=>t(`assist-tool-${tool.replaceAll('.','-')}`);
export function ActionReview(props:{action:ReviewedAction;unsubscribe?:PreparedUnsubscribe}):JSX.Element{
 const app=useApp(),args=()=>props.action.arguments;
 const ids=()=>Array.isArray(args()['ids'])?args()['ids'] as string[]:typeof args()['id']==='string'&&['mail.read','mail.related','mail.unsubscribe'].includes(props.action.tool)?[String(args()['id'])]:[];
 return <div class={css.field}>
  <h3 class={css.heading}>{toolLabel(props.action.tool)}</h3>
  <Show when={ids().length}><p class={css.prose}>{t('assist-review-messages',{count:ids().length})}</p><ul><For each={ids()}>{id=><li dir="auto">{app.listMessages().find(email=>email.id===id)?.subject||id}</li>}</For></ul></Show>
  <Show when={props.action.tool==='mail.search'}><p class={css.prose} dir="auto">{String(args()['query'])}</p></Show>
  <Show when={props.action.tool==='drafts.create'}><p class={css.prose} dir="auto">{String(args()['to'])}</p><strong dir="auto">{String(args()['subject'])}</strong><p class={css.prose} dir="auto">{String(args()['body'])}</p><p class={css.meta}>{t('assist-review-draft-help')}</p></Show>
  <Show when={props.action.tool==='settings.set'}><strong>{String(args()['key'])}</strong><p class={css.prose}>{t('assist-review-current-value',{value:JSON.stringify(settings()[String(args()['key'])]?.value)})}</p><p class={css.prose}>{t('assist-review-new-value',{value:JSON.stringify(args()['value'])})}</p></Show>
  <Show when={props.action.tool==='mail.move'||props.action.tool==='folders.empty'}><p class={css.prose}>{app.mailboxes().find(box=>box.id===args()['folderId'])?.name??String(args()['folderId'])}</p></Show>
  <Show when={props.action.tool==='mail.delete'||props.action.tool==='folders.empty'}><p class={css.error}>{t('assist-review-destructive')}</p></Show>
  <Show when={props.action.tool==='mail.unsubscribe'}><p class={css.meta}>{t('assist-review-unsubscribe')}</p><Show when={props.unsubscribe}>{target=><><strong dir="auto">{target().link.host}</strong><p class={css.prose} dir="auto">{target().link.href}</p><p class={css.meta}>{t('assist-review-unsubscribe-target',{method:target().method})}</p></>}</Show></Show>
  <Show when={props.action.tool==='selection.all'}><p>{t('assist-review-messages',{count:app.listMessages().length})}</p></Show>
  <Show when={props.action.tool==='index.rebuild'}><p class={css.prose}>{t('assist-setting-allowIndexing-help')}</p></Show>
  <Show when={props.action.tool==='triggers.run'}><p class={css.prose}>{assistPolicy().triggers.find(rule=>rule.id===args()['id'])?.name??String(args()['id'])}</p><p class={css.prose} dir="auto">{assistPolicy().triggers.find(rule=>rule.id===args()['id'])?.prompt}</p></Show>
  <details><summary>{t('assist-review-parameters')}</summary><code>{props.action.tool}</code><pre class={css.actionArguments}>{JSON.stringify(args(),null,2)}</pre></details>
 </div>;
}
