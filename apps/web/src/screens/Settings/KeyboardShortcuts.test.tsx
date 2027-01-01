import { beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@solidjs/testing-library';
import { KeyboardShortcuts } from './KeyboardShortcuts.tsx';
import { createSettingsNavigation } from './navigation.tsx';
import type { SettingsMap } from '../../api/settings.ts';

const data = vi.hoisted(() => ({ values: {} as Record<string, {value:unknown;source:'user';locked:boolean}>, save: vi.fn<(key:string,value:unknown)=>Promise<boolean>>() }));
vi.mock('../../api/settings.ts', async (importOriginal) => ({ ...(await importOriginal<typeof import('../../api/settings.ts')>()), settings: () => data.values }));
vi.mock('./useSetting.ts', () => ({ useSetting: (key:string, fallback:unknown) => ({ value:()=>data.values[key]?.value??fallback,entry:()=>data.values[key],locked:()=>data.values[key]?.locked===true,saving:()=>false,error:()=>'',set:(value:unknown)=>data.save(key,value) }) }));
beforeEach(() => {
  localStorage.clear();
  data.values={'shortcuts.activationToast':{value:false,source:'user',locked:false},'shortcuts.enabled':{value:true,source:'user',locked:false},'shortcuts.compose':{value:'inherit',source:'user',locked:false}} satisfies SettingsMap;
  data.save.mockReset().mockImplementation(async(key,value)=>{data.values[key]={value,source:'user',locked:false};return true;});
});

it('opens a dedicated editor and saves through the account settings authority',async()=>{
  const navigation=createSettingsNavigation({section:'shortcuts'});
  render(()=><KeyboardShortcuts navigation={navigation}/>);
  fireEvent.click(screen.getByRole('button',{name:'Edit Compose shortcut'}));
  const input=await screen.findByLabelText('Binding');
  expect(screen.queryByRole('table')).toBeNull();
  fireEvent.input(input,{target:{value:'Ctrl+Shift+K'}});
  fireEvent.click(screen.getByRole('button',{name:'Save shortcut'}));
  await waitFor(()=>expect(data.save).toHaveBeenCalledWith('shortcuts.compose','Ctrl+Shift+K'));
  await waitFor(()=>expect(screen.getByRole('table')).toBeVisible());
  expect(screen.getByRole('button',{name:'Edit Compose shortcut'})).toHaveFocus();
});
it('shows the preset keys for the tab-closing shortcuts and supports customizing them',async()=>{
  data.values['shortcuts.closeTab']={value:'inherit',source:'user',locked:false};
  const navigation=createSettingsNavigation({section:'shortcuts'});
  render(()=><KeyboardShortcuts navigation={navigation}/>);
  for(const [name,key] of [['current','F7'],['other','F8'],['all','F9']]){
    const row=screen.getByRole('row',{name:new RegExp(`Close ${name} workspace tab`)});
    expect(within(row).getByText(`Ctrl+Shift+${key}`)).toBeVisible();
  }
  fireEvent.click(screen.getByRole('button',{name:'Edit Close current workspace tab shortcut'}));
  fireEvent.input(await screen.findByLabelText('Binding'),{target:{value:'Alt+Shift+F7'}});
  fireEvent.click(screen.getByRole('button',{name:'Save shortcut'}));
  await waitFor(()=>expect(data.save).toHaveBeenCalledWith('shortcuts.closeTab','Alt+Shift+F7'));
});
it('refuses a conflict with an inherited action and respects admin locks',async()=>{
  const navigation=createSettingsNavigation({section:'shortcuts',editor:{kind:'edit',id:'compose'}});
  render(()=><KeyboardShortcuts navigation={navigation}/>);
  fireEvent.input(screen.getByLabelText('Binding'),{target:{value:'r'}});
  fireEvent.click(screen.getByRole('button',{name:'Save shortcut'}));
  expect(screen.getByRole('alert')).toHaveTextContent('same shortcut');expect(data.save).not.toHaveBeenCalled();
});
it('shows a locked binding without offering a writable control',()=>{
  data.values['shortcuts.compose']!.locked=true;
  const navigation=createSettingsNavigation({section:'shortcuts',editor:{kind:'edit',id:'compose'}});
  render(()=><KeyboardShortcuts navigation={navigation}/>);
  expect(screen.getByLabelText('Binding')).toBeDisabled();
  expect(screen.getByLabelText('Binding')).toHaveAccessibleDescription(/Set by your administrator/);
  for (const name of ['Record shortcut', 'Use preset c', 'Disable shortcut', 'Save shortcut']) {
    expect(screen.getByRole('button',{name})).toBeDisabled();
  }
});

it('offers optional shortcut feedback off by default and saves it through user settings',async()=>{
 render(()=><KeyboardShortcuts navigation={createSettingsNavigation({section:'shortcuts'})}/>);
 const checkbox=screen.getByRole('checkbox',{name:'Show keyboard shortcut toasts'});expect(checkbox).not.toBeChecked();fireEvent.click(checkbox);
 await waitFor(()=>expect(data.save).toHaveBeenCalledWith('shortcuts.activationToast',true));
});
it('keeps administrator-held shortcut feedback read-only',()=>{
 data.values['shortcuts.activationToast']={value:true,source:'user',locked:true};
 render(()=><KeyboardShortcuts navigation={createSettingsNavigation({section:'shortcuts'})}/>);
 const checkbox=screen.getByRole('checkbox',{name:'Show keyboard shortcut toasts'});expect(checkbox).toBeChecked();expect(checkbox).toBeDisabled();
});

function editCompose() {
  const navigation = createSettingsNavigation({section:'shortcuts',editor:{kind:'edit',id:'compose'}});
  render(() => <KeyboardShortcuts navigation={navigation}/>);
  return {
    navigation,
    binding: screen.getByLabelText('Binding'),
    record: screen.getByRole('button', {name:'Record shortcut'}),
    save: screen.getByRole('button', {name:'Save shortcut'}),
  };
}

it('records one chord with the dispatcher syntax, keeping it local until saved', async () => {
  const {binding, record, save, navigation} = editCompose();
  const appKeys = vi.fn();
  document.addEventListener('keydown', appKeys);
  try {
    fireEvent.click(record);
    expect(record).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('Escape cancels');
    expect(save).toBeDisabled();
    for (const event of [{key:'Control'}, {key:'j',repeat:true}, {key:'k',isComposing:true}]) fireEvent.keyDown(record,event);
    expect(binding).toHaveValue('inherit');
    expect(fireEvent.keyDown(record,{key:'F7',metaKey:true,altKey:true,shiftKey:true})).toBe(false);
    expect(appKeys).not.toHaveBeenCalled();
    expect(record).toHaveAttribute('aria-pressed','false');
    expect(binding).toHaveValue('Ctrl+Alt+Shift+F7');
    expect(binding).toHaveFocus();
    expect(navigation.isDirty()).toBe(true);
    expect(data.save).not.toHaveBeenCalled();
    fireEvent.click(save);
    await waitFor(() => expect(data.save).toHaveBeenCalledWith('shortcuts.compose','Ctrl+Alt+Shift+F7'));
  } finally { document.removeEventListener('keydown', appKeys); }
});

it('cancels recording on Escape, Tab or blur without changing the binding', () => {
  const {binding, record, navigation} = editCompose();
  fireEvent.click(record);
  expect(fireEvent.keyDown(record,{key:'Escape'})).toBe(false);
  expect(record).toHaveAttribute('aria-pressed','false');
  fireEvent.click(record);
  expect(fireEvent.keyDown(record,{key:'Tab'})).toBe(true);
  expect(record).toHaveAttribute('aria-pressed','false');
  fireEvent.click(record);
  binding.focus();
  expect(record).toHaveAttribute('aria-pressed','false');
  expect(binding).toHaveValue('inherit');
  expect(navigation.isDirty()).toBe(false);
});

it('reports only the clashing actions even with shortcuts off, and clears errors on correction', async () => {
  data.values['shortcuts.enabled']!.value = false;
  data.values['shortcuts.refresh'] = {value:'j',source:'user',locked:false};
  const {binding, record, save} = editCompose();
  fireEvent.click(record);
  fireEvent.keyDown(record,{key:'r'});
  fireEvent.click(save);
  expect(screen.getByRole('alert')).toHaveTextContent('Also used by Reply.');
  expect(screen.getByRole('alert')).not.toHaveTextContent('Refresh messages');
  expect(binding).toHaveAttribute('aria-invalid','true');
  expect(data.save).not.toHaveBeenCalled();
  fireEvent.input(binding,{target:{value:'not a chord'}});
  fireEvent.click(save);
  expect(screen.getByRole('alert')).toHaveTextContent('valid single key');
  fireEvent.click(screen.getByRole('button',{name:'Disable shortcut'}));
  expect(screen.queryByRole('alert')).toBeNull();
  expect(binding).toHaveValue('disabled');
  fireEvent.click(save);
  await waitFor(() => expect(data.save).toHaveBeenCalledWith('shortcuts.compose','disabled'));
});

it('restores the selected preset and shows all of its alternative keys', async () => {
  data.values['shortcuts.compose']!.value = 'disabled';
  const {binding,save} = editCompose();
  fireEvent.click(screen.getByRole('button',{name:'Use preset c'}));
  expect(binding).toHaveValue('inherit');
  fireEvent.click(save);
  await waitFor(() => expect(data.save).toHaveBeenCalledWith('shortcuts.compose','inherit'));
  const zoom = await screen.findByRole('row',{name:/Zoom message in/});
  expect(within(zoom).getByText('Ctrl+=')).toBeVisible();
  expect(within(zoom).getByText('Ctrl++')).toBeVisible();
});

it('exposes locked shortcuts, identifies inactive rows and offers a clear search', () => {
  data.values['shortcuts.compose'] = {value:'r',source:'user',locked:true};
  render(() => <KeyboardShortcuts navigation={createSettingsNavigation({section:'shortcuts'})}/>);
  const row = screen.getByRole('row',{name:/^Compose Set by your administrator/});
  expect(within(row).getByRole('button')).toBeDisabled();
  expect(row).toHaveTextContent('Also used by Reply.');
  expect(row).toHaveTextContent('Set by your administrator');
  fireEvent.input(screen.getByRole('searchbox',{name:'Search shortcuts'}),{target:{value:'no matching action'}});
  expect(screen.getByRole('status')).toHaveTextContent('No matching settings');
  fireEvent.click(screen.getByRole('button',{name:/clear.*search shortcuts/i}));
  expect(screen.getByRole('table')).toBeVisible();
});

it('saves manually typed key names with the same spelling as recorded shortcuts', async () => {
  const {binding,save} = editCompose();
  fireEvent.input(binding,{target:{value:' ctrl+enter '}});
  fireEvent.click(save);
  await waitFor(() => expect(data.save).toHaveBeenCalledWith('shortcuts.compose','Ctrl+Enter'));
  expect(await screen.findByRole('table')).toBeVisible();
});
