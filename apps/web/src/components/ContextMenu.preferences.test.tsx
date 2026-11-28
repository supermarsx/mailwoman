import {afterEach,it,expect,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@solidjs/testing-library';
import {createContextMenu} from './ContextMenu.tsx';
import {clearSettings,loadSettings,type Fetcher} from '../api/settings.ts';
afterEach(()=>{cleanup();clearSettings();});
const configure=async(value:string[])=>loadSettings({refresh:true,fetcher:(async()=>new Response(JSON.stringify({settings:{'ui.contextMenus':{value,source:'user',locked:false}}}),{status:200,headers:{'content-type':'application/json'}})) as Fetcher});
it('applies configured order to real menu gestures and fences an action hidden while open',async()=>{
 await configure(['show:message/archive','hide:message/delete']);const archive=vi.fn(),reply=vi.fn();
 render(()=>{const menu=createContextMenu({preferenceKey:'message',label:()=> 'Actions',scope:()=> 'owner:message',actions:()=>[{id:'reply',label:'Reply',icon:'reply',run:reply},{id:'archive',label:'Archive',icon:'archive',run:archive},{id:'delete',label:'Delete',icon:'delete',disabled:true,run:vi.fn()}]});return <><button onContextMenu={menu.open}>Target</button>{menu.menu()}</>;});
 fireEvent.contextMenu(screen.getByText('Target'));expect(screen.getAllByRole('menuitem').map(row=>row.textContent)).toEqual(['Archive','Reply']);const oldArchive=screen.getByRole('menuitem',{name:'Archive'});await configure(['hide:message/archive','hide:message/reply','hide:message/delete']);expect(screen.queryByRole('menu')).toBeNull();fireEvent.click(oldArchive);expect(archive).not.toHaveBeenCalled();expect(reply).not.toHaveBeenCalled();
});
it('leaves non-configurable form dropdowns unchanged',async()=>{await configure(['hide:message/delete']);render(()=>{const menu=createContextMenu({label:()=> 'Choice',scope:()=> 'form',actions:()=>[{id:'delete',label:'Delete',icon:'delete',run:()=>{}}]});return <><button onContextMenu={menu.open}>Target</button>{menu.menu()}</>;});fireEvent.contextMenu(screen.getByText('Target'));expect(screen.getByRole('menuitem',{name:'Delete'})).toBeVisible();});
