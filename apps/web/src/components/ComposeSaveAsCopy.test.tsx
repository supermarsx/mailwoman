import {afterEach,beforeAll,expect,it,vi} from 'vitest';
import {render,fireEvent,screen,waitFor,within} from '@solidjs/testing-library';
import {Compose} from './Compose.tsx';
import {makeClient} from './appHarness.tsx';
import {createAppState} from '../state/store.ts';
import {AppContext} from '../state/context.ts';
import {clearSettings,loadSettings} from '../api/settings.ts';
import {toast} from './toast/toast.ts';
import {isTrackedDraftId,listDrafts} from './compose/drafts-store.ts';
import {parseRecipients} from '../api/jmap.ts';

const json=(value:unknown)=>new Response(JSON.stringify(value),{headers:{'content-type':'application/json'}});
beforeAll(async()=>{await import('./compose/RichTextEditor.tsx');},60000);
afterEach(()=>{vi.unstubAllGlobals();clearSettings();toast.clear();});

it('Save as copy keeps the original draft and continues on a second draft with a new tracking id',async()=>{
 const puts:{id:string;state:Record<string,unknown>}[]=[];
 const fetcher=vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
  const path=String(input);
  if(path.endsWith('/api/session'))return json({csrfToken:'csrf'});
  if(path.endsWith('/api/account/drafts'))return json({accountId:'acct1',storageAuthority:'test-storage-authority-acct1',supported:true,items:[]});
  if(path.includes('/api/account/drafts/')&&init?.method==='PUT'){
   const request=JSON.parse(String(init.body)) as {state:Record<string,unknown>};
   const id=path.split('/').at(-1)!;puts.push({id,state:request.state});
   return json({accountId:'acct1',storageAuthority:'test-storage-authority-acct1',id,revision:`revision-${puts.length}`,emailId:`email-${puts.length}`,savedAt:1,status:'saved',cleanupPending:false,summary:{subject:request.state.subject},state:request.state});
  }
  return json({});
 });
 vi.stubGlobal('fetch',fetcher);
 const app=createAppState(makeClient());await app.login({username:'me@example.org',password:'p'});
 await loadSettings({refresh:true,fetcher:async()=>json({settings:{'mail.draftSaveMode':{value:'manual',source:'user',locked:false}}})});
 const success=vi.spyOn(toast,'success');
 const view=render(()=><AppContext.Provider value={app}><Compose embedded onClose={()=>{}}/></AppContext.Provider>);
 const actions=within(view.container.querySelector<HTMLElement>('.compose__header')!);
 fireEvent.input(await screen.findByLabelText('To'),{target:{value:'someone@example.org'}});
 fireEvent.input(screen.getByLabelText('Subject'),{target:{value:'Quarterly plan'}});
 fireEvent.click(screen.getByRole('button',{name:'Labels'}));
 const labels=within(screen.getByRole('dialog',{name:'Labels'}));
 fireEvent.click(labels.getByRole('checkbox',{name:'Work'}));
 fireEvent.keyDown(labels.getByRole('checkbox',{name:'Work'}),{key:'Escape'});
 await waitFor(()=>expect(actions.getByRole('button',{name:'Save to Drafts'})).toBeEnabled());
 fireEvent.click(actions.getByRole('button',{name:'Save to Drafts'}));
 await waitFor(()=>expect(puts).toHaveLength(1));
 const originalId=puts[0]!.id;

 fireEvent.click(within(screen.getByTestId('compose-group-drafts')).getByRole('button',{name:'Save as copy'}));
 await waitFor(()=>expect(puts).toHaveLength(2));
 const copy=puts[1]!;
 expect(copy.id).not.toBe(originalId);
 expect(isTrackedDraftId(copy.id)).toBe(true);
 expect(copy.state.subject).toBe('Quarterly plan');
 expect(parseRecipients(String(copy.state.to)).map(recipient=>recipient.email)).toEqual(['someone@example.org']);
 expect(copy.state.tagIds).toEqual(['work']);
 expect(puts[0]!.state.tagIds).toEqual(['work']);
 expect(puts[0]!.state.subject).toBe('Quarterly plan'); // the original keeps its last saved state
 expect(puts.filter(p=>p.id===originalId)).toHaveLength(1); // and is not written again
 await waitFor(()=>expect(success).toHaveBeenCalledWith(expect.stringContaining('Copy saved')));
 expect(listDrafts('acct1','test-storage-authority-acct1').map(d=>d.id)).toContain(copy.id);

 // Later edits go to the copy, not the original.
 fireEvent.input(screen.getByLabelText('Subject'),{target:{value:'Quarterly plan v2'}});
 fireEvent.click(actions.getByRole('button',{name:'Save to Drafts'}));
 await waitFor(()=>expect(puts).toHaveLength(3));
 expect(puts[2]!.id).toBe(copy.id);
 expect(puts[0]!.state.subject).toBe('Quarterly plan');

 view.unmount();
 render(()=><AppContext.Provider value={app}><Compose embedded resumeDraftId={copy.id} onClose={()=>{}}/></AppContext.Provider>);
 await waitFor(()=>expect(screen.getByLabelText('Subject')).toHaveValue('Quarterly plan v2'));
 fireEvent.click(screen.getByRole('button',{name:'Labels'}));
 expect(within(screen.getByRole('dialog',{name:'Labels'})).getByRole('checkbox',{name:'Work'})).toBeChecked();
});
