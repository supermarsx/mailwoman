import {afterEach,beforeAll,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@solidjs/testing-library';
import {ResponseTemplatePreferences} from './ResponseTemplatePreferences.tsx';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {initSync} from '../../wasm/mw-sanitize/mw_sanitize.js';
import {chooseEditorFormat} from '../../components/compose/nativeHtmlTestHarness.ts';
// The template body opens in the rich editor (4406ccd87); literal text is edited in its plain mode.
beforeAll(async()=>{initSync({module:readFileSync(resolve('src/wasm/mw-sanitize/mw_sanitize_bg.wasm'))});await import('../../components/compose/RichTextEditor.tsx');},60000);
const fixture=vi.hoisted(()=>({locked:false,allowed:true,save:vi.fn(async(_key:string,_value:unknown)=>true)}));
vi.mock('./useSetting.ts',()=>({useSetting:(key:string)=>({value:()=>key==='mail.templates.personal'?[{id:'one',title:'Original',body:'Hello'}]:key==='mail.templates.allowPersonal'?fixture.allowed:true,entry:()=>({}),locked:()=>fixture.locked,saving:()=>false,error:()=>'',set:(value:unknown)=>fixture.save(key,value)})}));
afterEach(()=>{cleanup();fixture.locked=false;fixture.allowed=true;fixture.save.mockClear();});
it('saves edited literal text only on explicit Save, and can discard a draft',async()=>{render(()=><ResponseTemplatePreferences/>);fireEvent.click(screen.getByRole('button',{name:'Original'}));await chooseEditorFormat('template-one-format','plain');fireEvent.input(screen.getByLabelText('Message text'),{target:{value:'<b>Literal</b>'}});expect(fixture.save).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'Discard changes'}));await chooseEditorFormat('template-one-format','plain');expect(screen.getByLabelText('Message text')).toHaveValue('Hello');fireEvent.input(screen.getByLabelText('Message text'),{target:{value:'<b>Literal</b>'}});fireEvent.click(screen.getByRole('button',{name:'Save templates'}));await waitFor(()=>expect(fixture.save).toHaveBeenCalledWith('mail.templates.personal',[{id:'one',title:'Original',body:'<b>Literal</b>',html:''}]));});
it('keeps personal templates read-only when disallowed or locked',()=>{fixture.allowed=false;render(()=><ResponseTemplatePreferences/>);expect(screen.getByRole('button',{name:'Add template'})).toBeDisabled();fireEvent.click(screen.getByRole('button',{name:'Original'}));expect(screen.getByLabelText('Message text')).toBeDisabled();expect(screen.getByRole('button',{name:'Save templates'})).toBeDisabled();});
