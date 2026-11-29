import {createSignal,createUniqueId,For,Show,type JSX} from 'solid-js';
import {loadCatalog,t} from '../../i18n';
void loadCatalog('assist');
import {assistPolicy} from './policy.ts';
import {terminalGoal,type AgentGoal} from './agentGoals.ts';
import * as css from './styles.css.ts';
export function GoalPanel(props:{goal:AgentGoal|null;saved:readonly AgentGoal[];busy:boolean;error:string;onStart:(objective:string)=>void;onPause:()=>void;onCancel:()=>void;onResume:(goal:AgentGoal)=>void}):JSX.Element{
 const uid=createUniqueId();const [objective,setObjective]=createSignal('');
 return <Show when={assistPolicy().agentMode&&assistPolicy().agentGoals}><section class={css.section} aria-label={t('assist-goal-title')}>
  <h3 class={css.heading}>{t('assist-goal-title')}</h3><p class={css.meta}>{t('assist-goal-help')}</p>
  <form class={css.field} onSubmit={event=>{event.preventDefault();if(!props.busy&&objective().trim()){props.onStart(objective());setObjective('');}}}><label for={`${uid}-objective`}>{t('assist-goal-objective')}</label><textarea id={`${uid}-objective`} class={css.input} value={objective()} maxLength={8000} rows={2} disabled={props.busy} onInput={event=>setObjective(event.currentTarget.value)}/><button type="submit" class={css.button} disabled={props.busy||!objective().trim()}>{t('assist-goal-start')}</button></form>
  <Show when={props.error}><p class={css.error} role="alert">{props.error}</p></Show>
  <Show when={props.goal} keyed>{goal=><div class={css.field}>
   <strong dir="auto">{goal.objective}</strong><p role="status">{t(`assist-goal-status-${goal.status}`)} · {t('assist-goal-progress',{turns:goal.turns,steps:goal.steps,retries:goal.retries})}</p>
   <div class={css.toolbar}><Show when={goal.status==='running'||goal.status==='waiting-permission'}><button type="button" class={css.ghost} onClick={props.onPause}>{t('assist-goal-pause')}</button></Show><Show when={goal.status==='paused'||goal.status==='blocked'}><button type="button" class={css.button} disabled={props.busy} onClick={()=>props.onResume(goal)}>{t('assist-goal-resume')}</button></Show><Show when={!terminalGoal(goal.status)}><button type="button" class={css.ghost} onClick={props.onCancel}>{t('assist-goal-cancel')}</button></Show></div>
   <Show when={goal.tasks.length}><h4>{t('assist-goal-tasks')}</h4><ol><For each={goal.tasks}>{task=><li><span dir="auto">{task.title}</span> — {t(`assist-task-status-${task.status}`)}<Show when={task.dependsOn.length}><small> · {t('assist-task-dependencies',{tasks:task.dependsOn.map(id=>goal.tasks.find(value=>value.id===id)?.title??id).join(', ')})}</small></Show></li>}</For></ol></Show>
   <Show when={assistPolicy().activitySummaries}><details><summary>{t('assist-goal-activity')}</summary><p class={css.meta}>{t('assist-goal-activity-help')}</p><ol><For each={goal.activity}>{activity=><li>{t(`assist-goal-event-${activity.event}`)}<Show when={activity.tool}> · <code>{activity.tool}</code></Show></li>}</For></ol></details></Show>
  </div>}</Show>
  <Show when={props.saved.some(goal=>goal.id!==props.goal?.id)}><details><summary>{t('assist-goal-saved')}</summary><For each={props.saved.filter(goal=>goal.id!==props.goal?.id)}>{goal=><div class={css.row}><span dir="auto">{goal.objective.slice(0,100)}</span><span>{t(`assist-goal-status-${goal.status}`)}</span><Show when={goal.status==='paused'||goal.status==='blocked'}><button type="button" class={css.ghost} disabled={props.busy} onClick={()=>props.onResume(goal)}>{t('assist-goal-resume')}</button></Show></div>}</For></details></Show>
 </section></Show>;
}
