import {afterEach,beforeAll,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {initSync} from '../../../wasm/mw-sanitize/mw_sanitize.js';
import {chooseEditorFormat} from '../../../components/compose/nativeHtmlTestHarness.ts';
import {createSignal} from 'solid-js';
import {cleanup,fireEvent,render,screen} from '@solidjs/testing-library';
import {ValueInput} from './ValueInput.tsx';
import type {Draft} from './value.ts';
afterEach(cleanup);
// The template body opens in the rich editor (4406ccd87); literal text is edited in its plain mode.
beforeAll(async()=>{initSync({module:readFileSync(resolve('src/wasm/mw-sanitize/mw_sanitize_bg.wasm'))});await import('../../../components/compose/RichTextEditor.tsx');},60000);
it('uses the same friendly library editor for administrator policy rather than raw JSON',async()=>{const [draft,setDraft]=createSignal<Draft>(JSON.stringify([{id:'shared',title:'Shared',body:'Original'}]));render(()=><ValueInput kind={{type:'messageTemplates'}} draft={draft()} onDraft={setDraft} wiring={{id:'shared-library',describedBy:undefined,invalid:false}}/>);fireEvent.click(screen.getByRole('button',{name:'Shared'}));await chooseEditorFormat('template-shared-format','plain');fireEvent.input(screen.getByLabelText('Message text'),{target:{value:'Literal <script> text'}});expect(JSON.parse(String(draft()))).toEqual([{id:'shared',title:'Shared',body:'Literal <script> text',html:''}]);expect(document.querySelector('script')).toBeNull();});
