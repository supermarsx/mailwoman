import type {AssistTool} from './policy.ts';

export const ASSISTANT_MODES=['chat','agent'] as const;
export const ASSISTANT_PERSONALITIES=['balanced','concise','friendly','analytical','custom'] as const;
export type AssistantConfirmation='always'|'policy';
export interface AssistantConfiguration {
 id:string;name:string;mode:typeof ASSISTANT_MODES[number];personality:typeof ASSISTANT_PERSONALITIES[number];instructions:string;providerProfileId:string;
 tools:AssistTool[];confirmation:AssistantConfirmation;toolConfirmations:Partial<Record<AssistTool,AssistantConfirmation>>;
}
// Deliberately independent of runtime policy: these are requests, never grants.
const tools=['drafts.create','mail.search','mail.read','folders.list','mail.archive','mail.smartArchive','mail.related','mail.move','mail.markRead','mail.delete','mail.unsubscribe','selection.set','selection.all','selection.clear','folders.empty','outbox.list','settings.list','settings.set','index.status','index.rebuild','triggers.list','triggers.run','todo.list','todo.plan','todo.update','goal.status'] as const;
const common=['mail.search','mail.read','mail.related','folders.list','outbox.list','todo.list','todo.plan','todo.update','goal.status'] as AssistTool[];
function preset(id:string,name:string,mode:AssistantConfiguration['mode'],personality:AssistantConfiguration['personality'],requested:AssistTool[],instructions:string):AssistantConfiguration{return {id:`preset:${id}`,name,mode,personality,instructions,providerProfileId:'',tools:requested,confirmation:'policy',toolConfirmations:{}};}
export const BUILTIN_ASSISTANT_CONFIGURATIONS:readonly AssistantConfiguration[]=[
 preset('chat','Chat','chat','balanced',common,'Answer questions and explain findings. Offer mailbox changes for review when requested.'),
 preset('triage','Triage','agent','concise',[...common,'mail.archive','mail.smartArchive','mail.markRead','selection.set'],'Review incoming mail, identify priorities and propose sensible next steps. Preserve anything uncertain.'),
 preset('drafting','Drafting','agent','friendly',[...common,'drafts.create'],'Help write and revise messages. Open drafts for review; never claim a message was sent.'),
 preset('research','Research','agent','analytical',common,'Search related mail and explain conclusions with message references. Distinguish evidence from assumptions.'),
 preset('organizing','Organizing','agent','balanced',[...common,'mail.archive','mail.smartArchive','mail.move','mail.markRead','selection.set','selection.all','selection.clear'],'Organize related messages using existing folders. Review uncertain destinations before moving messages.'),
];
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const text=(value:unknown,max:number):value is string=>typeof value==='string'&&value.length<=max&&[...value].every(char=>char.charCodeAt(0)>=32&&char.charCodeAt(0)!==127||['\t','\n','\r'].includes(char));
export function validAssistantConfigurations(value:unknown):value is AssistantConfiguration[]{
 if(!Array.isArray(value)||value.length>20)return false;
 const ids=new Set<string>();
 return value.every(row=>{
  if(!object(row)||!text(row['id'],80)||!/^custom:[a-zA-Z0-9_-]+$/u.test(row['id'])||ids.has(row['id'])||!text(row['name'],80)||!row['name'].trim()||!ASSISTANT_MODES.includes(row['mode'] as AssistantConfiguration['mode'])||!ASSISTANT_PERSONALITIES.includes(row['personality'] as AssistantConfiguration['personality'])||!text(row['instructions'],8000)||!text(row['providerProfileId'],128)||!['always','policy'].includes(String(row['confirmation']))||!Array.isArray(row['tools'])||row['tools'].length>tools.length||new Set(row['tools']).size!==row['tools'].length||!row['tools'].every(tool=>tools.includes(tool as typeof tools[number]))||!object(row['toolConfirmations'])||Object.entries(row['toolConfirmations']).some(([tool,choice])=>!tools.includes(tool as typeof tools[number])||!['always','policy'].includes(String(choice)))||Object.keys(row).some(key=>!['id','name','mode','personality','instructions','providerProfileId','tools','confirmation','toolConfirmations'].includes(key)))return false;
  ids.add(row['id']);return true;
 });
}
export function effectiveAssistantConfiguration(configurations:unknown,active:unknown):AssistantConfiguration{
 const custom=validAssistantConfigurations(configurations)?configurations:[];
 return structuredClone([...BUILTIN_ASSISTANT_CONFIGURATIONS,...custom].find(row=>row.id===active)??BUILTIN_ASSISTANT_CONFIGURATIONS[1]!);
}
export function configurationAllowsTool(configuration:AssistantConfiguration,tool:AssistTool,hostAllows:(tool:AssistTool)=>boolean):boolean{return configuration.tools.includes(tool)&&hostAllows(tool);}
export function configurationRequiresConfirmation(configuration:AssistantConfiguration,tool:AssistTool,hostCanSkip:(tool:AssistTool)=>boolean):boolean{return configuration.confirmation==='always'||configuration.toolConfirmations[tool]==='always'||!hostCanSkip(tool);}
export function configurationInstructions(configuration:AssistantConfiguration):string{
 const personality={balanced:'Use clear, balanced explanations.',concise:'Be brief and direct.',friendly:'Use a warm, approachable tone.',analytical:'Explain evidence and uncertainty carefully.',custom:''}[configuration.personality];
 return [personality,configuration.instructions].filter(Boolean).join('\n');
}
