import {afterEach,expect,it} from 'vitest';
import {render} from '@solidjs/testing-library';
import {clearSettings,loadSettings} from '../../api/settings.ts';
import {RibbonSidebarPreferences,INTERFACE_CARD} from './InterfacePreferences.tsx';

afterEach(()=>clearSettings());

it('offers independent ribbon sidebar controls and observes administrator locks',async()=>{
 const names=['Compose','Create folder','Settings','Log out'];
 const keys=['Compose','CreateFolder','Settings','Logout'].map(id=>'mail.showRibbonSidebar'+id);
 const loadSidebar=(locked:boolean)=>loadSettings({refresh:true,fetcher:async()=>Response.json({
  settings:Object.fromEntries(keys.map(key=>[key,{value:locked,source:locked?'global':'default',locked}])),
 })});
 await loadSidebar(false);
 render(()=><RibbonSidebarPreferences/>);
 expect(INTERFACE_CARD.rows.map(row=>row.id)).toEqual(expect.arrayContaining(keys));
 for(const [index,name] of names.entries()){
  const input=document.getElementById(keys[index]!)!;
  expect(input).toHaveAccessibleName('Show '+name+' in the ribbon sidebar');
  expect(input).not.toBeChecked();
  expect(input).toBeEnabled();
 }
 await loadSidebar(true);
 for(const key of keys){
  expect(document.getElementById(key)).toBeChecked();
  expect(document.getElementById(key)).toBeDisabled();
 }
});
