import {afterEach,it,expect,vi} from 'vitest';
import {cleanup,render,fireEvent,screen,within} from '@solidjs/testing-library';
import {createSignal} from 'solid-js';
import {ContextMenuLayoutEditor} from './ContextMenuPreferences.tsx';
import {loadCatalog} from '../../i18n';
afterEach(cleanup);
it('edits ordered visibility without overwriting another menu family or child preferences',async()=>{
 await loadCatalog('context-menus');await loadCatalog('mail');
 const [value,setValue]=createSignal(['hide:folder/empty','show:message/trash','show:message/reply','hide:message/smart-archive/smart-archive%3Adomain']);
 const {container}=render(()=><ContextMenuLayoutEditor value={value()} onChange={setValue}/>);
 const reply=container.querySelector('[data-context-path="message/reply"]')!;
 fireEvent.click(within(reply as HTMLElement).getByRole('button',{name:/Move .* up/i}));
 expect(value().filter(entry=>entry.startsWith('show:message/'))[0]).toBe('show:message/reply');
 const deleting=container.querySelector('[data-context-path="message/trash"]')!;
 fireEvent.click(within(deleting as HTMLElement).getByRole('checkbox'));
 expect(value()).toContain('hide:message/trash');expect(value()).toContain('hide:folder/empty');expect(value()).toContain('hide:message/smart-archive/smart-archive%3Adomain');
 expect(screen.queryByRole('link')).toBeNull();
});
it('keeps locked/read-only controls disabled',async()=>{await loadCatalog('context-menus');const change=vi.fn();render(()=><ContextMenuLayoutEditor value={[]} onChange={change} disabled/>);expect(screen.getByRole('combobox')).toBeDisabled();for(const input of screen.getAllByRole('checkbox'))expect(input).toBeDisabled();expect(change).not.toHaveBeenCalled();});
