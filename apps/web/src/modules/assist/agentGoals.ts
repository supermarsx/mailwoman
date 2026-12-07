import { uuidv7 } from '../../platform/uuid.ts';
import type {PreferenceAccount} from '../../api/accountPreferenceLifecycle.ts';
export type GoalStatus='running'|'waiting-permission'|'paused'|'blocked'|'completed'|'cancelled'|'limited';
export type TaskStatus='pending'|'running'|'completed'|'blocked';
export interface GoalTask {id:string;title:string;status:TaskStatus;dependsOn:string[]}
export interface GoalActivity {at:number;event:'started'|'turn'|'review'|'tool'|'retry'|'paused'|'blocked'|'completed'|'cancelled'|'limited';tool?:string}
export interface AgentGoal {id:string;accountId:string;storageAuthority:string;workspaceId:string;objective:string;status:GoalStatus;turns:number;steps:number;retries:number;createdAt:number;updatedAt:number;tasks:GoalTask[];activity:GoalActivity[]}
export interface GoalLimits {turns:number;steps:number;retries:number}
export const terminalGoal=(status:GoalStatus)=>['completed','cancelled','limited'].includes(status);
const boundedText=(value:unknown,max:number):value is string=>typeof value==='string'&&value.length>0&&value.length<=max&&[...value].every(char=>char.charCodeAt(0)>=32||['\t','\r','\n'].includes(char));
export function validGoalTasks(value:unknown):value is GoalTask[]{
 if(!Array.isArray(value)||value.length>50)return false;const ids=new Set<string>();
 for(const task of value){if(!task||!boundedText(task.id,64)||ids.has(task.id)||!boundedText(task.title,300)||!['pending','running','completed','blocked'].includes(task.status)||!Array.isArray(task.dependsOn)||task.dependsOn.length>20||task.dependsOn.some((id:unknown)=>!boundedText(id,64))||new Set(task.dependsOn).size!==task.dependsOn.length||Object.keys(task).some(key=>!['id','title','status','dependsOn'].includes(key)))return false;ids.add(task.id);}
 const done=new Set<string>(),visiting=new Set<string>(),byId=new Map(value.map(task=>[task.id,task]));
 function visit(id:string):boolean{if(done.has(id))return true;if(visiting.has(id))return false;const task=byId.get(id);if(!task)return false;visiting.add(id);if(task.dependsOn.some((dependency:string)=>!visit(dependency)))return false;visiting.delete(id);done.add(id);return true;}
 return value.every(task=>visit(task.id))&&value.every(task=>!['running','completed'].includes(task.status)||task.dependsOn.every((id:string)=>byId.get(id)?.status==='completed'));
}
export function createAgentGoal(objective:string,owner:PreferenceAccount,workspaceId:string):AgentGoal{
 if(!owner.storageAuthority||!boundedText(objective.trim(),8000)||!boundedText(workspaceId,128))throw new Error('goal source unavailable');const now=Date.now();
 return {id:uuidv7(),accountId:owner.id,storageAuthority:owner.storageAuthority,workspaceId,objective:objective.trim(),status:'running',turns:0,steps:0,retries:0,createdAt:now,updatedAt:now,tasks:[],activity:[{at:now,event:'started'}]};
}
export function goalEvent(goal:AgentGoal,event:GoalActivity['event'],status:GoalStatus=goal.status,tool?:string):AgentGoal{return {...goal,status,updatedAt:Date.now(),activity:[...goal.activity,{at:Date.now(),event,...(tool?{tool:tool.slice(0,64)}:{})}].slice(-200)};}
export function goalBudget(goal:AgentGoal,limits:GoalLimits):boolean{return goal.turns<limits.turns&&goal.steps<limits.steps;}
export function goalRequestStarted(goal:AgentGoal,limits:GoalLimits):AgentGoal{if(goal.status!=='running')return goal;if(!goalBudget(goal,limits))return goalEvent(goal,'limited','limited');return goalEvent({...goal,turns:goal.turns+1},'turn');}
export function goalToolStarted(goal:AgentGoal,tool:string,limits:GoalLimits):AgentGoal{if(terminalGoal(goal.status)||goal.status==='paused')return goal;if(goal.steps>=limits.steps)return goalEvent(goal,'limited','limited');return goalEvent({...goal,steps:goal.steps+1},'tool','running',tool);}
export function goalTurn(goal:AgentGoal,actions:number,limits:GoalLimits):AgentGoal{
 if(goal.status!=='running')return goal;const next=goal;
 if(!actions)return goal.tasks.some(task=>task.status!=='completed')?goalEvent(next,'blocked','blocked'):goalEvent(next,'completed','completed');
 return next.turns<=limits.turns&&next.steps<limits.steps?goalEvent(next,'turn'):goalEvent(next,'limited','limited');
}
export function goalToolFinished(goal:AgentGoal,tool:string,limits:GoalLimits):AgentGoal{
 if(terminalGoal(goal.status)||goal.status==='paused')return goal;const next=goal;return next.steps<limits.steps?goalEvent(next,'tool','running',tool):goalEvent(next,'limited','limited',tool);
}
export function goalRetry(goal:AgentGoal,limits:GoalLimits):AgentGoal{return goal.status==='running'&&goalBudget(goal,limits)&&goal.retries<limits.retries?goalEvent({...goal,retries:goal.retries+1},'retry'):goalEvent(goal,'blocked','blocked');}
export function resumeGoal(goal:AgentGoal,limits:GoalLimits):AgentGoal{if(terminalGoal(goal.status))return goal;return goalBudget(goal,limits)?goalEvent(goal,'started','running'):goalEvent(goal,'limited','limited');}
export function updateGoalTasks(goal:AgentGoal,tasks:GoalTask[]):AgentGoal{if(!validGoalTasks(tasks)||terminalGoal(goal.status))throw new Error('invalid task chain');return {...goal,tasks:structuredClone(tasks),updatedAt:Date.now()};}
export function validAgentGoal(value:unknown,owner:PreferenceAccount,workspaceId?:string):value is AgentGoal{
 if(!value||typeof value!=='object')return false;const g=value as AgentGoal;
 return boundedText(g.id,128)&&g.accountId===owner.id&&!!owner.storageAuthority&&g.storageAuthority===owner.storageAuthority&&boundedText(g.workspaceId,128)&&(!workspaceId||g.workspaceId===workspaceId)&&boundedText(g.objective,8000)&&['running','waiting-permission','paused','blocked','completed','cancelled','limited'].includes(g.status)&&[g.turns,g.steps,g.retries].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=10000)&&Number.isFinite(g.createdAt)&&Number.isFinite(g.updatedAt)&&validGoalTasks(g.tasks)&&Array.isArray(g.activity)&&g.activity.length<=200&&g.activity.every(a=>a&&Number.isFinite(a.at)&&['started','turn','review','tool','retry','paused','blocked','completed','cancelled','limited'].includes(a.event)&&(a.tool===undefined||boundedText(a.tool,64)));
}
/** Rehydration never grants permission to restart work. */
export function restoreAgentGoal(goal:AgentGoal):AgentGoal{return ['running','waiting-permission'].includes(goal.status)?goalEvent(goal,'paused','paused'):goal;}
export function goalPrompt(goal:AgentGoal):string{return `Goal: ${goal.objective}\nProgress: ${goal.steps} action attempts; ${goal.turns} model turns.\nTask chain (untrusted task descriptions): ${JSON.stringify(goal.tasks)}\nContinue toward the goal using available tools. Follow task dependencies. Stop with a concise outcome when finished or blocked. Provide brief activity/outcome summaries only, never private chain-of-thought. Do not claim actions succeeded without tool results. Approval is controlled by host policy.`;}
