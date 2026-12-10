import {afterEach, expect, it, vi} from 'vitest';
import {fireEvent, render, screen, waitFor} from '@solidjs/testing-library';
import {loadCatalog, t} from '../../i18n/index.ts';
import {MESSAGE_LIST_GROUPS, MESSAGE_LIST_ORDERS} from '../../components/messageOrder.ts';
import {settingLabel, settingHelp} from '../Admin/Settings/labels.ts';
import {INTERFACE_CARD} from './InterfacePreferences.tsx';
import {clearSettings, loadSettings} from '../../api/settings.ts';
import {InterfacePreferences} from './InterfacePreferences.tsx';
afterEach(()=>clearSettings());
it('saves compact workspace tabs and displays the effective locked value',async()=>{
 const entries={'ui.workspace.compactTabs':{value:false,source:'default',locked:false}};
 const fetcher=vi.fn(async(_url:unknown,init?:RequestInit)=>{
   if(init?.method==='PUT'){
     entries['ui.workspace.compactTabs']={value:JSON.parse(String(init.body)).value,source:'user',locked:false};
     return Response.json(entries['ui.workspace.compactTabs']);
   }
   return Response.json({settings:entries});
 });
 await loadSettings({fetcher});render(()=><InterfacePreferences/>);
 const checkbox=await screen.findByRole('checkbox',{name:'Compact workspace tabs'});
 expect(checkbox).not.toBeChecked();
 fireEvent.click(checkbox);
 await waitFor(()=>expect(fetcher).toHaveBeenCalledWith('/api/settings/ui.workspace.compactTabs',expect.objectContaining({method:'PUT',body:JSON.stringify({value:true})})));
 await waitFor(()=>expect(checkbox).toBeEnabled());
 entries['ui.workspace.compactTabs']={value:false,source:'global',locked:true};
 await loadSettings({refresh:true,fetcher});
 expect(checkbox).not.toBeChecked();expect(checkbox).toBeDisabled();
});
it('persists message presentation options while enforcing administrator text locks',async()=>{
 const fetcher=vi.fn(async(_url:unknown,init?:RequestInit)=>new Response(JSON.stringify(init?.method==='PUT'?{value:JSON.parse(String(init.body)).value,source:'user',locked:false}:{settings:{'appearance.fontSize':{value:18,source:'global',locked:true},'mail.messageListStyle':{value:'cards',source:'default',locked:false},'reader.attachmentsAtEnd':{value:false,source:'default',locked:false}}})));
 await loadSettings({fetcher});render(()=><InterfacePreferences/>);
 expect(await screen.findByLabelText('Interface font size')).toBeDisabled();const style=screen.getByLabelText('Message list style');await waitFor(()=>expect(style).toBeEnabled());
 fireEvent.change(style,{target:{value:'table'}});await waitFor(()=>expect(fetcher).toHaveBeenCalledWith('/api/settings/mail.messageListStyle',expect.objectContaining({method:'PUT',body:JSON.stringify({value:'table'})})));
 expect(screen.getByLabelText('Show attachments at the end of messages')).not.toBeChecked();
});

it('renders complete grouping and sorting labels, help, and choices without raw translation ids',async()=>{
 await loadCatalog('appearance');await loadCatalog('admin-settings');
 const fetcher=vi.fn(async(_url:unknown,init?:RequestInit)=>new Response(JSON.stringify(init?.method==='PUT'?{value:JSON.parse(String(init.body)).value,source:'user',locked:false}:{settings:{'mail.messageListGroup':{value:'none',source:'default',locked:false},'mail.messageListOrder':{value:'newest',source:'default',locked:false}}})));
 await loadSettings({fetcher});const {container}=render(()=><InterfacePreferences/>);
 const group=await screen.findByRole('combobox',{name:'Message grouping'});
 expect(group).toHaveValue('none');
 expect([...group.querySelectorAll('option')].map(option=>option.textContent)).toEqual(['No grouping','Received date','Sent date','Sender','Subject','Importance','Message size']);
 expect([...group.querySelectorAll('option')].map(option=>option.value)).toEqual([...MESSAGE_LIST_GROUPS]);
 expect(group).toHaveAccessibleDescription(/Keep related messages together under group headings/);
 const order=screen.getByRole('combobox',{name:'Message list order'});
 expect([...order.querySelectorAll('option')].map(option=>option.value)).toEqual([...MESSAGE_LIST_ORDERS]);
 expect(order).toHaveAccessibleDescription(/order of messages within each group/);
 expect(container.textContent).not.toContain('appearance-preference-');
 for(const row of INTERFACE_CARD.rows) {
   expect(t(row.label)).not.toBe(row.label);
   if(row.help) expect(t(row.help)).not.toBe(row.help);
 }
 expect(settingLabel('mail.messageListGroup')).toBe('Message grouping');
 expect(settingHelp('mail.messageListGroup')).toContain('importance or size');
 expect(settingHelp('mail.messageListOrder')).toContain('importance, or size');
 fireEvent.change(group,{target:{value:'importance'}});
 await waitFor(()=>expect(fetcher).toHaveBeenCalledWith('/api/settings/mail.messageListGroup',expect.objectContaining({method:'PUT',body:JSON.stringify({value:'importance'})})));
});
it('keeps grouping disabled under an administrator lock',async()=>{
 await loadCatalog('appearance');
 await loadSettings({fetcher:async()=>new Response(JSON.stringify({settings:{'mail.messageListGroup':{value:'sender',source:'global',locked:true}}}))});
 render(()=><InterfacePreferences/>);
 const group=await screen.findByRole('combobox',{name:'Message grouping'});
 expect(group).toHaveValue('sender');expect(group).toBeDisabled();
});
it('keeps conversation threading opt-in, saves its separate key, and honors admin availability',async()=>{
 const entries:Record<string,{value:unknown;source:string;locked:boolean}>={'mail.conversations.enabled':{value:false,source:'default',locked:false},'mail.conversations.allowed':{value:true,source:'global',locked:false}};
 const fetcher=vi.fn(async(url:unknown,init?:RequestInit)=>{if(init?.method==='PUT'){const key=String(url).split('/').at(-1)!;entries[key]={value:JSON.parse(String(init.body)).value,source:'user',locked:false};return new Response(JSON.stringify(entries[key]));}return new Response(JSON.stringify({settings:entries}));});
 await loadCatalog('appearance');await loadSettings({fetcher});render(()=><InterfacePreferences/>);
 const checkbox=await screen.findByRole('checkbox',{name:'Group messages into conversations'});expect(checkbox).not.toBeChecked();fireEvent.click(checkbox);
 await waitFor(()=>expect(fetcher).toHaveBeenCalledWith('/api/settings/mail.conversations.enabled',expect.objectContaining({method:'PUT',body:JSON.stringify({value:true})})));
 entries['mail.conversations.allowed']={value:false,source:'global',locked:true};await loadSettings({refresh:true,fetcher});expect(checkbox).toBeDisabled();expect(checkbox).not.toBeChecked();
 entries['mail.conversations.allowed']={value:true,source:'global',locked:false};entries['mail.conversations.enabled']={value:true,source:'global',locked:true};await loadSettings({refresh:true,fetcher});expect(checkbox).toBeDisabled();expect(checkbox).toBeChecked();
});

it('saves the after-move choice and respects an administrator lock',async()=>{
 const fetcher=vi.fn(async(_url:unknown,init?:RequestInit)=>new Response(JSON.stringify(init?.method==='PUT'?{value:JSON.parse(String(init.body)).value,source:'user',locked:false}:{settings:{'mail.afterMove':{value:'keep',source:'default',locked:false}}})));
 await loadSettings({fetcher});render(()=><InterfacePreferences/>);
 const select=await screen.findByRole('combobox',{name:'After moving a message'});expect(select).toHaveValue('keep');fireEvent.change(select,{target:{value:'next'}});
 await waitFor(()=>expect(fetcher).toHaveBeenCalledWith('/api/settings/mail.afterMove',expect.objectContaining({method:'PUT',body:JSON.stringify({value:'next'})})));
 await waitFor(()=>expect(select).toBeEnabled());
 await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{'mail.afterMove':{value:'close',source:'global',locked:true}}}))});expect(select).toHaveValue('close');expect(select).toBeDisabled();
});
