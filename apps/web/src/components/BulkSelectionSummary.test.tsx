import {createSignal} from 'solid-js';
import {render,screen,fireEvent,waitFor} from '@solidjs/testing-library';
import {expect,it,vi} from 'vitest';
import {AppContext} from '../state/context.ts';
import type {AppState} from '../state/store.ts';
import {BulkSelectionSummary} from './BulkSelectionSummary.tsx';
import {mkEmail} from './appHarness.tsx';
function setup(fail=false){
 const all=['a','b','c'].map(id=>mkEmail(id)),[headers,setHeaders]=createSignal([all[0]!]),[selected,setSelected]=createSignal(new Set(['a']));
 const verify=vi.fn(async()=>{}),setSelection=vi.fn((ids:Iterable<string>,rows=all)=>{setHeaders(rows);setSelected(new Set(ids));});
 const app={selectedIds:selected,accountId:()=>null,selectedMailboxId:()=> 'inbox',searchActive:()=>false,tags:()=>[],
  mailboxes:()=>[{id:'inbox',name:'Inbox'}],messages:headers,loadMore:vi.fn(),showToast:vi.fn(),setSelection,
  captureMatchingMessages:vi.fn(async()=>{if(fail)throw new Error('Changed query');return {messages:all,current:()=>true,verify};})} as unknown as AppState;
 render(()=><AppContext.Provider value={app}><BulkSelectionSummary onCancel={()=>undefined}/></AppContext.Provider>);
 return {app,all,verify,setSelection,selected};
}
it('captures every matching message without depending on the currently loaded window',async()=>{
 const h=setup();fireEvent.click(screen.getByRole('button',{name:'Select all in Inbox'}));
 await waitFor(()=>expect(h.setSelection).toHaveBeenCalledWith(['a','b','c'],h.all));expect(h.verify).toHaveBeenCalledOnce();expect(h.app.loadMore).not.toHaveBeenCalled();expect(h.selected().size).toBe(3);
});
it('preserves the old selection when complete query capture fails',async()=>{
 const h=setup(true);fireEvent.click(screen.getByRole('button',{name:'Select all in Inbox'}));
 await waitFor(()=>expect(h.app.showToast).toHaveBeenCalled());expect(h.setSelection).not.toHaveBeenCalled();expect([...h.selected()]).toEqual(['a']);
});
