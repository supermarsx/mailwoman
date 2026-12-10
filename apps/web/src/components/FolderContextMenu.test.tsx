import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@solidjs/testing-library';
import {FolderContextMenu} from './FolderContextMenu.tsx';
import {makeClient,MAILBOXES,mkEmail} from './appHarness.tsx';
import {createAppState} from '../state/store.ts';
import {AppContext} from '../state/context.ts';
import {accountUiPreferences} from '../api/accountPreferences.ts';
import {suspendAccountPreferences} from '../api/accountPreferenceLifecycle.ts';
afterEach(()=>{cleanup();localStorage.clear();});
it('keeps navigation available on a cached folder without offering changes',async()=>{
 const app=createAppState(makeClient());
 const cached={...app,folderTreeVerified:()=>false};
 render(()=><AppContext.Provider value={cached}><FolderContextMenu box={MAILBOXES[0]!} onOpen={()=>{}} onOpenTab={()=>{}} onSettings={()=>{}} onShare={()=>{}} canShare={()=>true} onProbe={()=>{}}><button>Cached folder</button></FolderContextMenu></AppContext.Provider>);
 await app.login({username:'me@example.org',password:'p'});
 fireEvent.contextMenu(screen.getByText('Cached folder'));
 await screen.findByRole('menuitem',{name:'Open folder'});
 expect(screen.getAllByRole('menuitem').map(item=>item.textContent)).toEqual(['Open folder','Open in new tab']);
});

it('opens a dedicated folder tab without selecting the main folder',async()=>{
 const app=createAppState(makeClient()),openTab=vi.fn();
 render(()=><AppContext.Provider value={app}><FolderContextMenu box={MAILBOXES[0]!} onOpen={()=>{}} onOpenTab={openTab} onSettings={()=>{}} onShare={()=>{}} canShare={()=>false} onProbe={()=>{}}><button>Folder target</button></FolderContextMenu></AppContext.Provider>);
 await app.login({username:'me@example.org',password:'p'});const select=vi.spyOn(app,'selectMailbox');select.mockClear();
 fireEvent.keyDown(screen.getByText('Folder target'),{key:'F10',shiftKey:true});
 fireEvent.click(await screen.findByRole('menuitem',{name:'Open in new tab'}));
 expect(openTab).toHaveBeenCalledOnce();expect(select).not.toHaveBeenCalled();
});
it('offers pin and real folder actions without navigating on open',async()=>{
 const app=createAppState(makeClient()),open=vi.fn(),settings=vi.fn(),share=vi.fn();
 render(()=><AppContext.Provider value={app}><FolderContextMenu box={MAILBOXES[0]!} onOpen={open} onSettings={settings} onShare={share} canShare={()=>false} onProbe={()=>{}}><button>Inbox target</button></FolderContextMenu></AppContext.Provider>);await app.login({username:'me@example.org',password:'p'});await waitFor(()=>expect(app.mailboxes()).toHaveLength(3));
 fireEvent.contextMenu(screen.getByText('Inbox target'));expect(open).not.toHaveBeenCalled();expect(screen.queryByRole('menuitem',{name:'Share folder'})).toBeNull();expect(screen.queryByRole('menuitem',{name:'Empty Trash'})).toBeNull();expect(screen.queryByRole('menuitem',{name:'Delete folder'})).toBeNull();fireEvent.click(screen.getByRole('menuitem',{name:'Pin'}));expect(accountUiPreferences().folderPinned).toContain('inbox');
 expect(screen.queryByRole('button',{name:'More actions: Inbox'})).toBeNull();fireEvent.keyDown(screen.getByText('Inbox target'),{key:'F10',shiftKey:true});expect(screen.getByRole('menuitem',{name:'Unpin'})).toBeInTheDocument();fireEvent.click(screen.getByRole('menuitem',{name:'Folder settings'}));expect(settings).toHaveBeenCalledOnce();expect(open).not.toHaveBeenCalled();
 fireEvent.keyDown(screen.getByText('Inbox target'),{key:'F10',shiftKey:true});suspendAccountPreferences();expect(screen.queryByRole('menu')).toBeNull();
});
it('offers Retention… only when the screen can open it, and calls it once',async()=>{
 const app=createAppState(makeClient()),retention=vi.fn();
 render(()=><AppContext.Provider value={app}><FolderContextMenu box={MAILBOXES[0]!} onOpen={()=>{}} onSettings={()=>{}} onRetention={retention} onShare={()=>{}} canShare={()=>false} onProbe={()=>{}}><button>Inbox target</button></FolderContextMenu></AppContext.Provider>);await app.login({username:'me@example.org',password:'p'});await waitFor(()=>expect(app.mailboxes()).toHaveLength(3));
 fireEvent.contextMenu(screen.getByText('Inbox target'));fireEvent.click(await screen.findByRole('menuitem',{name:'Retention…'}));expect(retention).toHaveBeenCalledOnce();
});
it('does not open sharing after a pending selection crosses account authority',async()=>{
 const app=createAppState(makeClient()),share=vi.fn();render(()=><AppContext.Provider value={app}><FolderContextMenu box={MAILBOXES[0]!} onOpen={()=>{}} onSettings={()=>{}} onShare={share} canShare={()=>true} onProbe={()=>{}}><button>Inbox target</button></FolderContextMenu></AppContext.Provider>);await app.login({username:'me@example.org',password:'p'});
 let finish!:()=>void;vi.spyOn(app,'selectMailbox').mockImplementation(async()=>await new Promise<void>(resolve=>{finish=resolve;}));fireEvent.contextMenu(screen.getByText('Inbox target'));fireEvent.click(screen.getByRole('menuitem',{name:'Share folder'}));suspendAccountPreferences();finish();await Promise.resolve();expect(share).not.toHaveBeenCalled();
});

it('highlights the context folder until dismissal without changing the selected folder',async()=>{
 const app=createAppState(makeClient({emails:[mkEmail('retained-message')]}));
 render(()=><AppContext.Provider value={app}><FolderContextMenu box={MAILBOXES[1]!} onOpen={()=>{}} onSettings={()=>{}} onShare={()=>{}} canShare={()=>false} onProbe={()=>{}}><button class="sidebar__box">Other folder target</button></FolderContextMenu></AppContext.Provider>);
 await app.login({username:'me@example.org',password:'p'});
 const target=screen.getByRole('button',{name:'Other folder target'}),wrapper=target.parentElement!;
 const selected=app.selectedMailboxId();app.setSelection(['retained-message']);
 fireEvent.contextMenu(target);
 expect(wrapper).toHaveAttribute('data-context-open','true');
 expect(app.selectedMailboxId()).toBe(selected);expect([...app.selectedIds()]).toEqual(['retained-message']);
 fireEvent.keyDown(screen.getByRole('menu'),{key:'Escape'});
 expect(wrapper).not.toHaveAttribute('data-context-open');expect(app.selectedMailboxId()).toBe(selected);
});
