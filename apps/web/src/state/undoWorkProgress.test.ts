import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {loadCatalog} from '../i18n/index.ts';
import {toast,toasts} from '../components/toast/toast.ts';
import {runUndoWork,withUndoWorkGroup} from './undoWorkProgress.ts';
import {suspendAccountPreferences} from '../api/accountPreferenceLifecycle.ts';
beforeEach(async()=>{await loadCatalog('mail');toast.clear();});
afterEach(()=>toast.clear());
it('updates one cumulative message notice as grouped operations finish',async()=>{
 let first!:()=>void,second!:()=>void;
 const running=withUndoWorkGroup(3,async group=>{
  await runUndoWork(1,()=>new Promise<void>(resolve=>{first=resolve;}),()=>true,group);
  await runUndoWork(2,()=>new Promise<void>(resolve=>{second=resolve;}),()=>true,group);
 },()=>true);
 expect(toasts()).toHaveLength(1);const id=toasts()[0]!.id;expect(toasts()[0]).toMatchObject({busy:true,persistent:true});expect(toasts()[0]!.message).toContain('0/3');
 first();await vi.waitFor(()=>expect(second).toBeTypeOf('function'));expect(toasts()[0]!.message).toContain('1/3');expect(toasts()[0]!.id).toBe(id);
 second();await running;expect(toasts()).toHaveLength(1);expect(toasts()[0]).toMatchObject({id,busy:false,message:'Undid changes to 3 messages'});
});
it('reports confirmed restores and failures rather than counting attempted messages as restored',async()=>{
 await withUndoWorkGroup(3,async group=>{
  await runUndoWork(1,async()=>{throw new Error('refused');},()=>true,group).catch(()=>undefined);
  await runUndoWork(2,async report=>{report?.(1);},()=>true,group);
 },()=>true);
 expect(toasts()).toHaveLength(1);expect(toasts()[0]).toMatchObject({tone:'warning',busy:false});expect(toasts()[0]!.message).toContain('1 of 3');expect(toasts()[0]!.message).toContain('2 could not');
});
it('keeps dismissed or stale-account progress dismissed when a delayed operation settles',async()=>{
 for(const accountChanged of [false,true]){
  let current=true,finish!:()=>void;const running=runUndoWork(2,()=>new Promise<void>(resolve=>{finish=resolve;}),()=>current);
  const id=toasts()[0]!.id;
  if(accountChanged){current=false;suspendAccountPreferences();}else toast.dismiss(id);
  expect(toasts()).toHaveLength(0);finish();await running;expect(toasts()).toHaveLength(0);
 }
});
