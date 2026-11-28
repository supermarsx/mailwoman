import {afterEach,expect,it} from 'vitest';
import {render,screen,fireEvent,waitFor} from '@solidjs/testing-library';
import {clearSettings,loadSettings,type SettingEntry,type Fetcher} from '../../api/settings.ts';
import {BulkActionPreferences} from './BulkActionPreferences.tsx';
import {MailSelectAllPreferences} from './MailSelectAllPreferences.tsx';
import {BULK_ACTION_LAYOUT_KEY,DEFAULT_BULK_ACTION_LAYOUT} from '../../state/bulkActionLayout.ts';
import {t} from '../../i18n';
let current:SettingEntry,writes:unknown[]=[];
const fetcher:Fetcher=async(_input,init)=>{if(init?.method==='PUT'){const value=JSON.parse(String(init.body)).value;writes.push(value);current={value,locked:false,source:'user'};return Response.json(current);}if(init?.method==='DELETE'){current={value:DEFAULT_BULK_ACTION_LAYOUT,locked:false,source:'default'};return Response.json(current);}return Response.json({settings:{[BULK_ACTION_LAYOUT_KEY]:current}});};
afterEach(()=>{clearSettings();writes=[];});
it('keeps all presets hidden until chosen, then saves placement/order and restores inherited defaults',async()=>{
 current={value:[...DEFAULT_BULK_ACTION_LAYOUT],locked:false,source:'default'};await loadSettings({refresh:true,fetcher});render(()=><BulkActionPreferences/>);
 const allDelete=screen.getByRole('combobox',{name:t('mail-bulk-all-delete')});expect(allDelete).toHaveValue('hidden');fireEvent.change(allDelete,{target:{value:'more'}});
 await waitFor(()=>expect(current.value).toContain('more:all-delete'));await waitFor(()=>expect(allDelete).toBeEnabled());
 fireEvent.click(screen.getByRole('button',{name:t('settings-row-action-up',{name:t('mail-bulk-all-delete')})}));await waitFor(()=>expect((current.value as string[]).indexOf('more:all-delete')).toBeLessThan((current.value as string[]).indexOf('more:properties')));
 await waitFor(()=>expect(screen.getByRole('button',{name:'Use administrator default'})).toBeEnabled());fireEvent.click(screen.getByRole('button',{name:'Use administrator default'}));await waitFor(()=>expect(current.value).toEqual(DEFAULT_BULK_ACTION_LAYOUT));expect(writes).toHaveLength(2);
});
it('disables bulk layout and both Ctrl+A settings when administrator policy locks them',async()=>{
 current={value:['quick:delete'],source:'global',locked:true};await loadSettings({refresh:true,fetcher:async()=>Response.json({settings:{[BULK_ACTION_LAYOUT_KEY]:current,'mail.selectAllMode':{value:'list',source:'global',locked:true},'mail.selectAllPreferHovered':{value:false,source:'global',locked:true}}})});
 render(()=><><BulkActionPreferences/><MailSelectAllPreferences/></>);
 for(const field of screen.getAllByRole('combobox'))expect(field).toBeDisabled();expect(screen.getByRole('checkbox',{name:t('settings-mail-select-all-hovered')})).toBeDisabled();
 expect(screen.getByRole('combobox',{name:t('settings-mail-select-all-mode')})).toHaveValue('list');
});
