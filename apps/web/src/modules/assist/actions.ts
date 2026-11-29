import {validGoalTasks} from './agentGoals.ts';
import {allowedTool,assistPolicy,ASSIST_WRITABLE_SETTINGS,type AssistTool} from './policy.ts';
import type {ProposedAction} from './types.ts';
import {settings} from '../../api/settings.ts';
export interface ReviewedAction {tool:AssistTool;arguments:Readonly<Record<string,unknown>>}
/** Ignore model summaries for authority. Only typed, bounded tool arguments count. */
export function reviewAction(action:ProposedAction):ReviewedAction|null{
 if(action.wouldSend||!allowedTool(action.tool,assistPolicy()))return null;
 const a=action.arguments??{};
 if(typeof a!=='object'||Array.isArray(a))return null;
 if(JSON.stringify(a).length>16384)return null;
 const string=(key:string,max:number)=>typeof a[key]==='string'&&(a[key] as string).trim().length>0&&(a[key] as string).length<=max;
 switch(action.tool){
 case 'todo.plan':if(!validGoalTasks(a['tasks'])||Object.keys(a).some(key=>key!=='tasks'))return null;break;
 case 'todo.update':if(!string('id',64)||!['pending','running','completed','blocked'].includes(String(a['status']))||Object.keys(a).some(key=>!['id','status'].includes(key)))return null;break;
 case 'drafts.create':if(!string('subject',998)||!string('body',12000)||typeof a['to']!=='string'||a['to'].length>2000||Object.keys(a).some(k=>!['subject','body','to'].includes(k)))return null;break;
 case 'mail.search':if(!string('query',2000)||Object.keys(a).some(k=>k!=='query'))return null;break;
 case 'mail.read':case 'mail.related':case 'mail.unsubscribe':case 'triggers.run':if(!string('id',256)||Object.keys(a).some(k=>k!=='id'))return null;break;
 case 'mail.move':case 'mail.markRead':case 'selection.set':case 'mail.delete':case 'mail.archive':case 'mail.smartArchive':if(!Array.isArray(a['ids'])||a['ids'].length===0||a['ids'].length>50||a['ids'].some(id=>typeof id!=='string'||!id||id.length>256)||Object.keys(a).some(k=>!['ids',...(action.tool==='mail.move'?['folderId']:[]),...(action.tool==='mail.markRead'?['read']:[])].includes(k)))return null;
  if(action.tool==='mail.move'&&!string('folderId',256)||action.tool==='mail.markRead'&&typeof a['read']!=='boolean')return null;break;
 case 'folders.empty':if(!string('folderId',256)||Object.keys(a).some(k=>k!=='folderId'))return null;break;
 case 'settings.set':if(!string('key',128)||!(ASSIST_WRITABLE_SETTINGS as readonly unknown[]).includes(a['key'])||!('value' in a)||Object.keys(a).some(k=>!['key','value'].includes(k))||!settings()[String(a['key'])]||settings()[String(a['key'])]?.locked)return null;break;
 default:if(Object.keys(a).length)return null;
 }
 return {tool:action.tool,arguments:structuredClone(a)};
}
