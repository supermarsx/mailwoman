import {afterEach,it,expect} from 'vitest';
import {cleanup,fireEvent,render} from '@solidjs/testing-library';
import {createSignal} from 'solid-js';
import {ValueInput} from './ValueInput.tsx';
import {loadCatalog} from '../../../i18n';
afterEach(cleanup);
it('uses the friendly context command editor for administrator scoped/default values',async()=>{await loadCatalog('context-menus');await loadCatalog('mail');const [draft,setDraft]=createSignal('[]');const {container}=render(()=><ValueInput settingKey="ui.contextMenus" kind={{type:'stringList'}} draft={draft()} onDraft={value=>setDraft(String(value))} wiring={{id:'context-policy',describedBy:undefined,invalid:false}}/>);expect(container.querySelector('textarea')).toBeNull();const control=container.querySelector<HTMLInputElement>('[data-context-path="message/trash"] input')!;fireEvent.click(control);expect(JSON.parse(draft())).toContain('hide:message/trash');});
it('uses the shared bulk placement editor for administrator values',()=>{const [draft,setDraft]=createSignal('["quick:archive","more:properties"]');const {container}=render(()=><ValueInput settingKey="mail.bulkActions" kind={{type:'stringList'}} draft={draft()} onDraft={value=>setDraft(String(value))} wiring={{id:'bulk-policy',describedBy:undefined,invalid:false}}/>);const field=container.querySelector<HTMLSelectElement>('[data-bulk-action="delete"] select')!;expect(field.value).toBe('hidden');fireEvent.change(field,{target:{value:'more'}});expect(JSON.parse(draft())).toContain('more:delete');expect(container.querySelector('textarea')).toBeNull();});
