import {expect,it} from 'vitest';
import {createAgentGoal,goalRequestStarted,goalToolStarted,goalToolFinished,goalTurn,goalRetry,goalEvent,resumeGoal,restoreAgentGoal,updateGoalTasks,validAgentGoal,validGoalTasks} from './agentGoals.ts';
const owner={id:'review-account',generation:1,storageAuthority:'review_storage_authority_1234'};
const limits={turns:3,steps:2,retries:1};
const goal=()=>createAgentGoal('Organize project correspondence',owner,'chat-review');
it('counts requests and action attempts and refuses resume after a step limit',()=>{
 let current=goalRequestStarted(goal(),limits);expect(current.turns).toBe(1);
 current=goalToolFinished(goalToolStarted(current,'mail.search',limits),'mail.search',limits);expect(current.steps).toBe(1);expect(current.status).toBe('running');
 current=goalToolFinished(goalToolStarted(current,'mail.archive',limits),'mail.archive',limits);expect(current.steps).toBe(2);expect(current.status).toBe('limited');
 expect(resumeGoal(current,limits)).toBe(current);expect(goalToolStarted(current,'mail.delete',limits)).toBe(current);
});
it('does not reset retry or turn budgets when paused and resumed',()=>{
 let current=goalRetry(goalRequestStarted(goal(),limits),limits);expect(current.retries).toBe(1);
 current=resumeGoal(goalEvent(current,'paused','paused'),limits);expect(current.retries).toBe(1);expect(current.turns).toBe(1);
 expect(goalRetry(current,limits).status).toBe('blocked');
 const exhausted={...current,turns:limits.turns};expect(goalRequestStarted(exhausted,limits).status).toBe('limited');expect(resumeGoal(goalEvent(exhausted,'paused','paused'),limits).status).toBe('limited');
});
it('settles no-action replies honestly and never resumes terminal goals from storage',()=>{
 const completed=goalTurn(goal(),0,limits);expect(completed.status).toBe('completed');
 const pending=updateGoalTasks(goal(),[{id:'a',title:'Review correspondence',status:'pending',dependsOn:[]}]);expect(goalTurn(pending,0,limits).status).toBe('blocked');
 for(const status of ['running','waiting-permission'] as const)expect(restoreAgentGoal({...goal(),status}).status).toBe('paused');
 for(const status of ['completed','cancelled','limited'] as const){const current={...goal(),status};expect(restoreAgentGoal(current)).toBe(current);expect(resumeGoal(current,limits)).toBe(current);}
});
it('fences persisted goals by account, private storage authority and workspace',()=>{
 const current=goal();expect(validAgentGoal(current,owner,'chat-review')).toBe(true);expect(validAgentGoal(current,{...owner,id:'other'},'chat-review')).toBe(false);expect(validAgentGoal(current,{...owner,storageAuthority:'another_authority_1234'},'chat-review')).toBe(false);expect(validAgentGoal(current,owner,'another-chat')).toBe(false);expect(validAgentGoal({...current,turns:Infinity},owner)).toBe(false);
});
it('rejects dependency cycles and premature completion while preserving the original task plan',()=>{
 const first={id:'a',title:'Read messages',status:'pending' as const,dependsOn:[]},second={id:'b',title:'Archive reviewed messages',status:'pending' as const,dependsOn:['a']};
 expect(validGoalTasks([first,second])).toBe(true);expect(validGoalTasks([{...first,dependsOn:['b']},second])).toBe(false);expect(validGoalTasks([first,{...second,status:'completed'}])).toBe(false);expect(validGoalTasks([{...first,dependsOn:['missing']}])).toBe(false);
 const current=updateGoalTasks(goal(),[first,second]);expect(()=>updateGoalTasks(current,[first,{...second,status:'completed'}])).toThrow();expect(current.tasks[1]?.status).toBe('pending');
});
