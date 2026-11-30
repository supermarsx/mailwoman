import {expect,it,vi} from 'vitest';
import {createSignal} from 'solid-js';
import {render,screen,fireEvent,cleanup} from '@solidjs/testing-library';
import {afterEach} from 'vitest';
vi.mock('../../i18n',()=>({t:(id:string)=>id,loadCatalog:async()=>undefined}));
import {AssistantConfigurationsEditor} from './AssistantConfigurationsEditor.tsx';
import {BUILTIN_ASSISTANT_CONFIGURATIONS,type AssistantConfiguration} from './assistantConfigurations.ts';
afterEach(cleanup);
it('copies a preset, edits its personality/tools and activates the custom configuration',()=>{
 const changed=vi.fn();const [rows,setRows]=createSignal<AssistantConfiguration[]>([]),[active,setActive]=createSignal('preset:triage');
 render(()=><AssistantConfigurationsEditor value={rows()} active={active()} onChange={value=>{changed(value);setRows(value);}} onActiveChange={setActive}/>);
 fireEvent.click(screen.getByRole('button',{name:'assist-config-copy'}));expect(rows()).toHaveLength(1);
 fireEvent.change(screen.getByLabelText('assist-config-personality'),{target:{value:'analytical'}});expect(rows()[0]!.personality).toBe('analytical');
 const group=screen.getByText('assist-config-tools-mail').closest('details')!;
 group.open=true;
 fireEvent.click(screen.getByRole('checkbox',{name:'assist-tool-mail-delete'}));expect(rows()[0]!.tools).toContain('mail.delete');
 expect(screen.queryByLabelText('assist-config-profile')).not.toBeInTheDocument();
 expect(screen.queryByText('mail.delete',{exact:true})).not.toBeInTheDocument();
 fireEvent.change(screen.getByLabelText('assist-config-active'),{target:{value:rows()[0]!.id}});expect(active()).toBe(rows()[0]!.id);
 fireEvent.click(screen.getByRole('button',{name:'assist-config-delete'}));expect(rows()).toEqual([]);expect(active()).toBe('preset:triage');expect(changed).toHaveBeenCalled();
});
it('honors independent administrator locks and keeps built-ins immutable',()=>{
 const changed=vi.fn(),activeChanged=vi.fn(),row={...structuredClone(BUILTIN_ASSISTANT_CONFIGURATIONS[1]!),id:'custom:locked',name:'Locked'};
 render(()=><AssistantConfigurationsEditor value={[row]} active={row.id} disabled activeDisabled onChange={changed} onActiveChange={activeChanged}/>);
 expect(screen.getByLabelText('assist-config-name')).toBeDisabled();expect(screen.getByLabelText('assist-config-active')).toBeDisabled();expect(screen.getByRole('button',{name:'assist-config-copy'})).toBeDisabled();expect(screen.getByRole('button',{name:'assist-config-delete'})).toBeDisabled();
 fireEvent.change(screen.getByLabelText('assist-config-edit'),{target:{value:'preset:chat'}});expect(screen.getByLabelText('assist-config-name')).toBeDisabled();expect(changed).not.toHaveBeenCalled();expect(activeChanged).not.toHaveBeenCalled();
});
it('can edit a custom configuration while a separate active-configuration lock prevents deleting it',()=>{
 const changed=vi.fn(),activeChanged=vi.fn(),row={...structuredClone(BUILTIN_ASSISTANT_CONFIGURATIONS[1]!),id:'custom:active',name:'Active'};
 render(()=><AssistantConfigurationsEditor value={[row]} active={row.id} activeDisabled onChange={changed} onActiveChange={activeChanged}/>);
 expect(screen.getByLabelText('assist-config-name')).not.toBeDisabled();expect(screen.getByRole('button',{name:'assist-config-delete'})).toBeDisabled();
 fireEvent.change(screen.getByLabelText('assist-config-name'),{target:{value:'Renamed'}});expect(changed).toHaveBeenCalledWith([expect.objectContaining({name:'Renamed'})]);expect(activeChanged).not.toHaveBeenCalled();
});
