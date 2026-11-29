import {offlineVault,type OfflineVault} from '../../offline/vault.ts';
import {preferenceAccountIsCurrent,type PreferenceAccount} from '../../api/accountPreferenceLifecycle.ts';
import {restoreAgentGoal,validAgentGoal,type AgentGoal} from './agentGoals.ts';
const namespace=(owner:PreferenceAccount)=>JSON.stringify(['assistant-goals',owner.storageAuthority,owner.id]);
/** Encrypted private vault only. No localStorage or plaintext fallback. */
export function goalStore(owner:PreferenceAccount,vault:()=>Promise<OfflineVault>=offlineVault,allowed:()=>boolean=()=>true){
 const current=()=>!!owner.storageAuthority&&preferenceAccountIsCurrent(owner);let writes:Promise<unknown>=Promise.resolve(),revision=0;
 return {
  async list(workspaceId:string,days:number):Promise<AgentGoal[]>{if(!current()||!allowed())return [];const store=await vault();if(!current()||!allowed())return [];const rows=await store.list<unknown>(namespace(owner));if(!current()||!allowed())return [];const cutoff=Date.now()-days*86400000,result:AgentGoal[]=[];for(const row of rows){if(validAgentGoal(row.value,owner)&&row.value.updatedAt>=cutoff){if(row.value.workspaceId===workspaceId)result.push(restoreAgentGoal(row.value));}else if(current())await store.remove(namespace(owner),row.key);}return result.sort((a,b)=>b.updatedAt-a.updatedAt).slice(0,20);},
  save(goal:AgentGoal,days:number):Promise<boolean>{const capturedRevision=revision;const work=writes.catch(()=>undefined).then(async()=>{if(capturedRevision!==revision||!current()||!allowed()||!validAgentGoal(goal,owner))return false;const store=await vault();if(!current()||!allowed())return false;const saved=await store.put(namespace(owner),goal.id,goal,{maxBytes:4*1024*1024,maxEntries:100,retentionDays:days,eviction:'lru'});if(current()&&!allowed()){await store.remove(namespace(owner),goal.id);return false;}return saved;});writes=work;return work;},
  clear():Promise<void>{revision++;const work=writes.catch(()=>undefined).then(async()=>{const store=await vault();if(current())await store.clear(namespace(owner));});writes=work;return work;},
 };
}
