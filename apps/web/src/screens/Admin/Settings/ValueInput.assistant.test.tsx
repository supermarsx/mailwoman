import {expect,it} from 'vitest';
import {createSignal} from 'solid-js';
import {render,screen,fireEvent} from '@solidjs/testing-library';
import {ValueInput} from './ValueInput.tsx';
import {parseDraft,type Draft} from './value.ts';
it('offers the shared archive rule form and validates exact sender patterns',()=>{
 const [draft,setDraft]=createSignal<Draft>('[]');
 render(()=><ValueInput kind={{type:'assistantRules'}} draft={draft()} onDraft={setDraft} wiring={{id:'archive-rules',describedBy:undefined,invalid:false}}/>);
 fireEvent.click(screen.getByRole('button',{name:'Add archiving rule'}));
 expect(JSON.parse(String(draft()))).toMatchObject([{enabled:false,match:'all'}]);
 expect(parseDraft({type:'assistantRules'},draft(),false).ok).toBe(true);
 fireEvent.change(screen.getByLabelText('Match'),{target:{value:'sender'}});
 expect(parseDraft({type:'assistantRules'},draft(),false).ok).toBe(false);
 fireEvent.input(screen.getByLabelText('Sender address or domain'),{target:{value:'alice@example.test'}});
 expect(parseDraft({type:'assistantRules'},draft(),false).ok).toBe(true);
});
it('keeps administrator-locked trigger editors disabled',()=>{
 render(()=><ValueInput kind={{type:'assistantTriggers'}} draft="[]" onDraft={()=>{}} disabled wiring={{id:'triggers',describedBy:undefined,invalid:false}}/>);
 expect(screen.getByRole('button',{name:'Add prompt trigger'})).toBeDisabled();
});
it('edits long prompt defaults as multiline text',()=>{
 const [draft,setDraft]=createSignal<Draft>('Line one\nLine two');
 const {container}=render(()=><ValueInput kind={{type:'text',format:'plain',maxLength:8000}} draft={draft()} onDraft={setDraft} wiring={{id:'instructions',describedBy:undefined,invalid:false}}/>);
 const input=container.querySelector('textarea')!;expect(input.value).toBe('Line one\nLine two');
 fireEvent.input(input,{target:{value:'Keep projects together.\nUse sender exceptions.'}});
 expect(draft()).toContain('\nUse sender exceptions.');
});
