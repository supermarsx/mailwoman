import { uuidv7 } from '../../platform/uuid.ts';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {createSignal} from 'solid-js';
import {cleanup,fireEvent,render,screen,waitFor} from '@solidjs/testing-library';
import {activateAccountPreferences,suspendAccountPreferences} from '../../api/accountPreferenceLifecycle.ts';
import type {AppState} from '../../state/store.ts';
import type {InvokeResult,ProposedAction} from './types.ts';
import type {AgentGoal} from './agentGoals.ts';
import {ASSIST_TOOLS} from './policy.ts';
import * as transport from '../../api/transport.ts';
import {AssistantWorkspace} from './AssistantWorkspace.tsx';
const f=vi.hoisted(()=>({app:{} as AppState,values:()=>({}) as Record<string,{value:unknown}>,saved:[] as AgentGoal[],list:vi.fn(),read:vi.fn()}));
vi.mock('../../state/context.ts',()=>({useApp:()=>f.app}));
vi.mock('../../api/settings.ts', async (importOriginal) => ({ ...(await importOriginal<typeof import('../../api/settings.ts')>()),settings:()=>f.values(),settingsLoadStatus:()=> 'ready',settingsConfirmed:()=>true,writeSetting:vi.fn()}));
vi.mock('./goalStore.ts',()=>({goalStore:()=>({list:f.list,save:vi.fn(async(goal:AgentGoal)=>{f.saved.push(structuredClone(goal));return true;}),clear:vi.fn(async()=>undefined)})}));
vi.mock('../../components/EmptyFolderDialog.tsx',()=>({EmptyFolderDialog:(props:{onClose:()=>void;onEmptied?:()=>void})=><div role="dialog" aria-label="Native empty confirmation"><button onClick={()=>props.onEmptied?.()}>Finish empty</button><button onClick={props.onClose}>Cancel native empty</button></div>}));
vi.mock('./mailTools.ts',()=>({readToolMessage:f.read,prepareUnsubscribe:vi.fn(),unsubscribeToolMessage:vi.fn()}));
const [map,setMap]=createSignal<Record<string,{value:unknown}>>({});
f.values=map;
const result=(actions:ProposedAction[]=[],text='Public outcome'):InvokeResult=>({text,actions,disclosure:{endpointHost:'provider.test',sent:[],withheld:[]}});
const action=(tool:string,args:Record<string,unknown>={}):ProposedAction=>({id:uuidv7(),tool,arguments:args,summary:'Proposed operation',wouldSend:false});
const invoke=vi.fn<(...args:unknown[])=>Promise<InvokeResult>>();
const latest=()=>f.saved.at(-1)!;
function policy(extra:Record<string,unknown>={}){setMap(Object.fromEntries(Object.entries({'assistant.configurations':[{id:'custom:test',name:'Test',mode:'agent',personality:'balanced',instructions:'',providerProfileId:'',tools:[...ASSIST_TOOLS],confirmation:'policy',toolConfirmations:{}}],'assistant.activeConfiguration':'custom:test','assistant.allowFloating':false,...extra}).map(([key,value])=>[key,{value}])));}
beforeEach(()=>{activateAccountPreferences('acct','test-authority-123456789');f.saved=[];f.list.mockReset().mockResolvedValue([]);f.read.mockReset();invoke.mockReset().mockResolvedValue(result());policy();f.app={assist:{can:()=>true,config:()=>({availability:'enabled',capabilities:['assistant'],endpointHost:'provider.test',includeE2ee:false,includeAttachments:false}),service:{invoke}},listMessages:()=>[],mailboxes:()=>[{id:'work',name:'Work'}]} as unknown as AppState;});
afterEach(()=>{cleanup();suspendAccountPreferences();vi.restoreAllMocks();});
function mount(){render(()=><AssistantWorkspace workspaceId="chat" context={[]} onOpenMessage={vi.fn()}/>);}
function ask(text='Complete the requested work'){fireEvent.input(screen.getByRole('textbox',{name:'Message the AI assistant'}),{target:{value:text}});fireEvent.click(screen.getByRole('button',{name:'Ask'}));}
it('executes an automatic local task chain, supplies results to later turns and terminates',async()=>{
 invoke.mockResolvedValueOnce(result([action('todo.plan',{tasks:[{id:'one',title:'Inspect folders',status:'pending',dependsOn:[]}]})])).mockResolvedValueOnce(result([action('todo.update',{id:'one',status:'completed'})])).mockResolvedValueOnce(result());
 mount();ask();await waitFor(()=>expect(latest()?.status).toBe('completed'));expect(invoke).toHaveBeenCalledTimes(3);expect(latest()).toMatchObject({turns:3,steps:2,tasks:[{id:'one',status:'completed'}]});expect(screen.queryByRole('alertdialog')).toBeNull();expect(JSON.stringify(invoke.mock.calls[1]?.[0])).toContain('todo.plan result');
});
it('retries only the failed model request within the configured total budget',async()=>{
 invoke.mockRejectedValueOnce(new Error('temporary')).mockResolvedValueOnce(result());mount();ask();await waitFor(()=>expect(latest()?.status).toBe('completed'));expect(invoke).toHaveBeenCalledTimes(2);expect(latest()).toMatchObject({turns:2,retries:1,steps:0});
});
it('inner Stop response aborts the provider and pauses until explicit Resume',async()=>{
 let signal:AbortSignal|undefined;invoke.mockImplementationOnce(async(...args)=>{signal=args[2] as AbortSignal;return new Promise((_resolve,reject)=>signal?.addEventListener('abort',()=>reject(new DOMException('Stopped','AbortError'))));});mount();ask();await waitFor(()=>expect(invoke).toHaveBeenCalledOnce());fireEvent.click(screen.getByRole('button',{name:'Stop response'}));await waitFor(()=>expect(latest()?.status).toBe('paused'));expect(signal?.aborted).toBe(true);expect(invoke).toHaveBeenCalledOnce();fireEvent.click(screen.getByRole('button',{name:'Resume'}));await waitFor(()=>expect(latest()?.status).toBe('completed'));expect(invoke).toHaveBeenCalledTimes(2);
});
it('blocks rather than completing when a response has no actions but tasks remain pending',async()=>{
 invoke.mockResolvedValueOnce(result([action('todo.plan',{tasks:[{id:'one',title:'Unfinished',status:'pending',dependsOn:[]}]})])).mockResolvedValueOnce(result());mount();ask();await waitFor(()=>expect(latest()?.status).toBe('blocked'));expect(latest()?.tasks[0]?.status).toBe('pending');expect(invoke).toHaveBeenCalledTimes(2);
});
it('requires mailbox action confirmation by default and decline blocks the goal',async()=>{
 invoke.mockResolvedValueOnce(result([action('folders.list')]));mount();ask();await screen.findByRole('alertdialog');expect(invoke).toHaveBeenCalledOnce();fireEvent.click(screen.getByRole('button',{name:'Cancel'}));await waitFor(()=>expect(latest()?.status).toBe('blocked'));expect(invoke).toHaveBeenCalledOnce();
});
it('suppresses late body results and future requests when body permission is revoked',async()=>{
 let finish:((value:unknown)=>void)|undefined;f.read.mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));policy({'assistant.allowReadBody':true});invoke.mockResolvedValueOnce(result([action('mail.read',{id:'mail'})]));const open=vi.fn();render(()=><AssistantWorkspace workspaceId="chat" context={[]} onOpenMessage={open}/>);ask();await screen.findByRole('alertdialog');fireEvent.click(screen.getByRole('button',{name:'Confirm action'}));await waitFor(()=>expect(f.read).toHaveBeenCalledOnce());policy({'assistant.allowReadBody':false});finish?.({email:{id:'mail'},context:{account:'acct',folder:'work',kind:'plain',text:'PRIVATE BODY'}});await waitFor(()=>expect(latest()?.status).toBe('paused'));expect(open).not.toHaveBeenCalled();expect(invoke).toHaveBeenCalledOnce();expect(JSON.stringify(f.saved)).not.toContain('PRIVATE BODY');
});
it('does not overwrite a new explicit goal with late encrypted hydration',async()=>{
 let finish:((value:AgentGoal[])=>void)|undefined;f.list.mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));invoke.mockImplementationOnce(async()=>new Promise(()=>undefined));mount();ask('New objective');await waitFor(()=>expect(latest()?.objective).toBe('New objective'));const old={...latest(),id:'old',objective:'Old objective',status:'paused' as const};finish?.([old]);await new Promise(resolve=>setTimeout(resolve,0));expect(screen.getByText('New objective',{selector:'strong'})).toBeVisible();expect(latest()?.objective).toBe('New objective');
});
it('aborts and clears active goal UI when the authenticated account changes',async()=>{
 let signal:AbortSignal|undefined;invoke.mockImplementationOnce(async(...args)=>{signal=args[2] as AbortSignal;return new Promise((_resolve,reject)=>signal?.addEventListener('abort',()=>reject(new DOMException('Stopped','AbortError'))));});mount();ask();await waitFor(()=>expect(invoke).toHaveBeenCalledOnce());activateAccountPreferences('other','other-authority-123456789');await waitFor(()=>expect(signal?.aborted).toBe(true));expect(screen.queryByText('Complete the requested work',{selector:'strong'})).toBeNull();expect(invoke).toHaveBeenCalledOnce();
});

it('clears body-derived results and aborts continuation if permission is revoked after the read',async()=>{
 let signal:AbortSignal|undefined;f.read.mockResolvedValue({email:{id:'mail'},context:{account:'acct',folder:'work',kind:'plain',text:'BODY TO WITHHOLD'}});policy({'assistant.allowReadBody':true});invoke.mockResolvedValueOnce(result([action('mail.read',{id:'mail'})])).mockImplementationOnce(async(...args)=>{signal=args[2] as AbortSignal;return new Promise((_resolve,reject)=>signal?.addEventListener('abort',()=>reject(new DOMException('Stopped','AbortError'))));});mount();ask();await screen.findByRole('alertdialog');fireEvent.click(screen.getByRole('button',{name:'Confirm action'}));await waitFor(()=>expect(invoke).toHaveBeenCalledTimes(2));policy({'assistant.allowReadBody':false});await waitFor(()=>expect(latest()?.status).toBe('paused'));expect(signal?.aborted).toBe(true);expect(screen.queryByRole('button',{name:'Use this result'})).toBeNull();expect(JSON.stringify(f.saved)).not.toContain('BODY TO WITHHOLD');
});

it('preserves queued actions after the secondary empty-folder confirmation',async()=>{
 vi.spyOn(transport,'createConfiguredClient').mockReturnValue({session:async()=>({accounts:{}})} as unknown as ReturnType<typeof transport.createConfiguredClient>);Object.assign(f.app,{refreshFolders:vi.fn(async()=>undefined),refreshCurrentMailbox:vi.fn(async()=>undefined)});policy({'assistant.allowDestructive':true,'assistant.allowDelete':true});
 invoke.mockResolvedValueOnce(result([action('folders.empty',{folderId:'work'}),action('todo.plan',{tasks:[]})])).mockResolvedValueOnce(result());mount();ask();await screen.findByRole('alertdialog');fireEvent.click(screen.getByRole('button',{name:'Confirm action'}));await screen.findByRole('dialog',{name:'Native empty confirmation'});expect(invoke).toHaveBeenCalledOnce();fireEvent.click(screen.getByRole('button',{name:'Finish empty'}));await waitFor(()=>expect(latest()?.status).toBe('completed'));expect(invoke).toHaveBeenCalledTimes(2);expect(latest()?.steps).toBe(2);expect(JSON.stringify(invoke.mock.calls[1]?.[0])).toContain('todo.plan result');
});
it('closing a goal removes its unaccepted empty-folder confirmation',async()=>{
 vi.spyOn(transport,'createConfiguredClient').mockReturnValue({session:async()=>({accounts:{}})} as unknown as ReturnType<typeof transport.createConfiguredClient>);policy({'assistant.allowDestructive':true,'assistant.allowDelete':true});invoke.mockResolvedValueOnce(result([action('folders.empty',{folderId:'work'})]));mount();ask();await screen.findByRole('alertdialog');fireEvent.click(screen.getByRole('button',{name:'Confirm action'}));await screen.findByRole('dialog',{name:'Native empty confirmation'});fireEvent.click(screen.getByRole('button',{name:'Cancel goal'}));await waitFor(()=>expect(screen.queryByRole('dialog',{name:'Native empty confirmation'})).toBeNull());expect(latest()?.status).toBe('cancelled');expect(invoke).toHaveBeenCalledOnce();
});
