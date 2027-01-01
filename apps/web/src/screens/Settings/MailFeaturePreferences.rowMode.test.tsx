import {afterEach,describe,expect,it} from 'vitest';
import {render,screen,within,waitFor} from '@solidjs/testing-library';
import {clearSettings,loadSettings,type Fetcher} from '../../api/settings.ts';
import {MailFeaturePreferences} from './MailFeaturePreferences.tsx';

const json=(body:unknown):Response=>new Response(JSON.stringify(body),{status:200,headers:{'content-type':'application/json'}});
async function load(locked:boolean):Promise<void>{
 await loadSettings({refresh:true,fetcher:(async()=>json({settings:{'mail.rowActionsMode':{value:'hover',source:locked?'global':'default',locked}}})) as Fetcher});
}
afterEach(()=>clearSettings());

function settingRow(id:string){
 return within(document.getElementById(id)!.closest<HTMLElement>('[data-setting-row]')!);
}

it('allows users to show Compose on the ribbon unless an administrator locks it',async()=>{
 const loadCompose=(locked:boolean)=>loadSettings({refresh:true,fetcher:async()=>json({
  settings:{'mail.showRibbonCompose':{value:locked,source:locked?'global':'default',locked}},
 })});
 await loadCompose(false);
 render(()=><MailFeaturePreferences/>);
 const checkbox=await settingRow('mail.showRibbonCompose').findByLabelText('Show Compose on the ribbon');
 expect(checkbox).not.toBeChecked();
 expect(checkbox).toBeEnabled();
 await loadCompose(true);
 expect(checkbox).toBeChecked();
 expect(checkbox).toBeDisabled();
});

describe('row actions mode setting',()=>{
 it('offers the four modes and is editable by the user when not locked',async()=>{
  await load(false);
  render(()=><MailFeaturePreferences/>);
  const select=await settingRow('row-actions-mode').findByLabelText('Message list quick actions') as HTMLSelectElement;
  expect([...select.options].map(o=>o.value)).toEqual(['open','hover','click','off']);
  expect([...select.options].map(o=>o.text)).toEqual(['Always open','Show on hover','Show on click','Off']);
  await waitFor(()=>expect(select.disabled).toBe(false));
  expect(screen.queryByTestId('setting-lock-note')).toBeNull();
 });
 it('is disabled with the administrator note when locked',async()=>{
  await load(true);
  render(()=><MailFeaturePreferences/>);
  const select=await settingRow('row-actions-mode').findByLabelText('Message list quick actions') as HTMLSelectElement;
  await waitFor(()=>expect(screen.getByTestId('setting-lock-note')).toBeInTheDocument());
  expect(select.disabled).toBe(true);
 });
});
