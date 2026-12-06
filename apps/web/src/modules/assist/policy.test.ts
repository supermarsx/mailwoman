import {beforeEach,expect,it,vi} from 'vitest';
const fixture=vi.hoisted(()=>({map:{} as Record<string,{value:unknown;locked:boolean}>,ready:'ready'}));
vi.mock('../../api/settings.ts', async (importOriginal) => ({ ...(await importOriginal<typeof import('../../api/settings.ts')>()),settings:()=>fixture.map,settingsLoadStatus:()=>fixture.ready,settingsConfirmed:()=>fixture.ready==='ready'}));
import {assistPolicy,allowedTool,archiveInstructions,validArchiveRules,validTriggers,ASSIST_DEFAULTS,ASSIST_TOOLS,canSkipConfirmation} from './policy.ts';
import {reviewAction} from './actions.ts';
function allTools(map:typeof fixture.map):typeof fixture.map{return {'assistant.activeConfiguration':{value:'custom:test',locked:false},'assistant.configurations':{value:[{id:'custom:test',name:'Test',mode:'agent',personality:'balanced',instructions:'',providerProfileId:'',tools:[...ASSIST_TOOLS],confirmation:'policy',toolConfirmations:{}}],locked:false},...map};}
beforeEach(()=>{fixture.map=allTools({});fixture.ready='ready';});
it('defaults to bounded context, read-only tools and no enabled triggers',()=>{
 expect(assistPolicy().contextLimit).toBe(10);expect(allowedTool('mail.search')).toBe(true);
 for(const tool of ['mail.archive','mail.smartArchive','settings.set','index.rebuild','triggers.run','mail.send'])expect(allowedTool(tool)).toBe(false);
 expect(assistPolicy().triggers).toEqual([]);fixture.ready='loading';expect(allowedTool('mail.search')).toBe(false);
});
it('combines general rules and exact sender/domain rules in order',()=>{
 const policy={...ASSIST_DEFAULTS,archiveInstructions:'General',archiveRules:[{id:'a',enabled:true,match:'domain' as const,pattern:'example.com',prompt:'Domain'},{id:'b',enabled:true,match:'sender' as const,pattern:'a@example.com',prompt:'Sender'},{id:'c',enabled:false,match:'all' as const,pattern:'',prompt:'Hidden'}]};
 expect(archiveInstructions(' A@EXAMPLE.COM ',policy)).toBe('General\nDomain\nSender');
 expect(archiveInstructions('a@notexample.com',policy)).toBe('General');
});
it('rejects duplicate rules, malformed triggers and unknown action fields',()=>{
 const rule={id:'r',enabled:false,match:'all',pattern:'',prompt:'Keep projects together'};
 expect(validArchiveRules([rule])).toBe(true);expect(validArchiveRules([rule,rule])).toBe(false);expect(validArchiveRules([{...rule,execute:true}])).toBe(false);
 const trigger={id:'t',enabled:false,name:'Recap',event:'incoming',prompt:'Summarize',cooldownMinutes:30};
 expect(validTriggers([trigger])).toBe(true);expect(validTriggers([{...trigger,cooldownMinutes:0}])).toBe(false);
 expect(reviewAction({id:'x',tool:'mail.search',summary:'Search',wouldSend:false,arguments:{query:'from:a',account:'other'}})).toBeNull();
});
it('rechecks permissions and locks and never allows self-granted assistant permissions',()=>{
 fixture.map=allTools({'assistant.allowSettings':{value:true,locked:false},'reader.zoom':{value:100,locked:false},'assistant.allowArchive':{value:true,locked:false}});
 const action={id:'x',tool:'settings.set',summary:'Zoom',wouldSend:false,arguments:{key:'reader.zoom',value:500}};
 expect(reviewAction(action)?.arguments).toEqual({key:'reader.zoom',value:500});
 fixture.map['reader.zoom']!.locked=true;expect(reviewAction(action)).toBeNull();
 expect(reviewAction({...action,arguments:{key:'assistant.allowArchive',value:true}})).toBeNull();
 expect(reviewAction({...action,tool:'mail.send'})).toBeNull();
 expect(reviewAction({...action,tool:'mail.archive',arguments:{ids:['m']}})).not.toBeNull();
 fixture.map['assistant.allowArchive']!.value=false;expect(reviewAction({...action,tool:'mail.archive',arguments:{ids:['m']}})).toBeNull();
});

it('requires administrator and user grants for bypass and destructive tools',()=>{
 const policy={...assistPolicy(),agentMode:true,skipConfirmations:true,allowArchive:true,allowDelete:true};
 expect(canSkipConfirmation('mail.archive',policy)).toBe(false);
 expect(canSkipConfirmation('mail.archive',{...policy,allowBypass:true})).toBe(true);
 expect(allowedTool('mail.delete',policy)).toBe(false);
 expect(allowedTool('mail.delete',{...policy,allowDestructive:true})).toBe(true);
 expect(canSkipConfirmation('folders.empty',{...policy,allowBypass:true,allowDestructive:true})).toBe(false);
 expect(canSkipConfirmation('mail.unsubscribe',{...policy,allowBypass:true,allowUnsubscribe:true})).toBe(false);
});
it('validates new mailbox action arguments and still refuses permission self-grants',()=>{
 fixture.map=allTools({'assistant.allowOrganize':{value:true,locked:false},'assistant.allowDestructive':{value:true,locked:false},'assistant.allowDelete':{value:true,locked:false},'assistant.allowUnsubscribe':{value:true,locked:false}});
 const base={id:'x',summary:'Action',wouldSend:false};
 expect(reviewAction({...base,tool:'mail.move',arguments:{ids:['m'],folderId:'folder'}})).not.toBeNull();
 expect(reviewAction({...base,tool:'mail.move',arguments:{ids:['m']}})).toBeNull();
 expect(reviewAction({...base,tool:'mail.markRead',arguments:{ids:['m'],read:true}})).not.toBeNull();
 expect(reviewAction({...base,tool:'mail.unsubscribe',arguments:{id:'m',url:'https://injected.example'}})).toBeNull();
 expect(reviewAction({...base,tool:'folders.empty',arguments:{folderId:'folder',account:'other'}})).toBeNull();
});

it('enables bounded agent goals and local tasks by default while keeping mailbox bypass off',()=>{const policy=assistPolicy();expect(policy.agentMode).toBe(true);expect(policy.agentGoals).toBe(true);expect(policy.agentPersistence).toBe(true);expect(policy.allowBypass).toBe(false);expect(canSkipConfirmation('todo.plan',policy)).toBe(true);expect(canSkipConfirmation('mail.archive',policy)).toBe(false);});
it('honors forced local task confirmation and rejects tools outside the selected configuration',()=>{const configuration={id:'custom:test',name:'Strict',mode:'agent' as const,personality:'balanced' as const,instructions:'',providerProfileId:'',tools:['todo.list' as const],confirmation:'always' as const,toolConfirmations:{}};const policy={...ASSIST_DEFAULTS,configurations:[configuration],activeConfiguration:'custom:test'};expect(allowedTool('todo.list',policy)).toBe(true);expect(allowedTool('todo.plan',policy)).toBe(false);expect(canSkipConfirmation('todo.list',policy)).toBe(false);});
