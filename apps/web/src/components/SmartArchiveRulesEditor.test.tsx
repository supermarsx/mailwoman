import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@solidjs/testing-library';
import {SmartArchiveRulesEditor} from './SmartArchiveRulesEditor.tsx';
import type {SmartArchiveRule} from '../state/smartArchiveRules.ts';
afterEach(cleanup);
const existing:SmartArchiveRule={id:'old',enabled:true,accountId:'a',storageAuthority:'owner:a',sender:'old@example.test',action:'skip'};
it('requires an explicit source and criterion, then saves the reviewed rule first',()=>{
 const save=vi.fn();render(()=><SmartArchiveRulesEditor value={[existing]} onChange={save}/>);
 fireEvent.click(screen.getByRole('button',{name:'Add rule'}));
 fireEvent.click(screen.getByRole('button',{name:'Save rule first'}));expect(save).not.toHaveBeenCalled();expect(screen.getByRole('alert')).toBeVisible();
 fireEvent.input(screen.getByLabelText('Mailbox account ID'),{target:{value:'a'}});
 fireEvent.input(screen.getByLabelText('Storage source authority'),{target:{value:'link:one'}});
 fireEvent.input(screen.getByLabelText('Exact sender address'),{target:{value:'new@example.test'}});
 fireEvent.input(screen.getByLabelText('Destination folder ID (archive only)'),{target:{value:'projects'}});
 fireEvent.click(screen.getByRole('button',{name:'Save rule first'}));
 expect(save).toHaveBeenLastCalledWith([expect.objectContaining({accountId:'a',storageAuthority:'link:one',sender:'new@example.test',folderId:'projects'}),existing]);
});
it('edits scope visibly and removes the destination when changed to skip',()=>{
 const save=vi.fn();render(()=><SmartArchiveRulesEditor value={[{...existing,action:'archive',folderId:'projects'}]} onChange={save}/>);
 fireEvent.click(screen.getByRole('button',{name:'Edit rule'}));expect(screen.getByLabelText('Storage source authority')).toHaveValue('owner:a');
 fireEvent.change(screen.getByLabelText('Action'),{target:{value:'skip'}});fireEvent.click(screen.getByRole('button',{name:/^Save rule$/}));
 expect(save).toHaveBeenCalledWith([existing]);
});
it('can create a domain-only skip rule without hidden empty sender fields',()=>{
 const save=vi.fn();render(()=><SmartArchiveRulesEditor value={[]} onChange={save}/>);
 fireEvent.click(screen.getByRole('button',{name:'Add rule'}));
 fireEvent.input(screen.getByLabelText('Mailbox account ID'),{target:{value:'a'}});
 fireEvent.input(screen.getByLabelText('Storage source authority'),{target:{value:'owner:a'}});
 fireEvent.input(screen.getByLabelText('Exact sender domain'),{target:{value:'example.test'}});
 fireEvent.change(screen.getByLabelText('Action'),{target:{value:'skip'}});
 fireEvent.click(screen.getByRole('button',{name:'Save rule first'}));
 expect(save).toHaveBeenCalledWith([expect.objectContaining({senderDomain:'example.test',action:'skip'})]);
 expect(save.mock.calls[0]![0][0]).not.toHaveProperty('sender');
});

it('preserves first-match precedence when editing a later body rule',()=>{
 const later:SmartArchiveRule={...existing,id:'later',sender:'another@example.test',bodyContains:'Invoice'};const save=vi.fn();
 render(()=><SmartArchiveRulesEditor value={[existing,later]} onChange={save}/>);
 fireEvent.click(screen.getAllByRole('button',{name:'Edit rule'})[1]!);
 fireEvent.input(screen.getByLabelText('Complete message body contains'),{target:{value:'Paid invoice'}});
 fireEvent.click(screen.getByRole('button',{name:/^Save rule$/}));
 expect(save).toHaveBeenCalledWith([existing,{...later,bodyContains:'Paid invoice'}]);
});
it('seeds only newly added rules from the verified caller scope',()=>{
 const save=vi.fn();render(()=><SmartArchiveRulesEditor value={[existing]} onChange={save} scope={()=>({accountId:'verified',storageAuthority:'verified-source'})}/>);
 fireEvent.click(screen.getByRole('button',{name:'Add rule'}));expect(screen.getByLabelText('Mailbox account ID')).toHaveValue('verified');expect(screen.getByLabelText('Storage source authority')).toHaveValue('verified-source');
 fireEvent.click(screen.getByRole('button',{name:'Cancel editing'}));fireEvent.click(screen.getByRole('button',{name:'Edit rule'}));expect(screen.getByLabelText('Storage source authority')).toHaveValue('owner:a');
});
