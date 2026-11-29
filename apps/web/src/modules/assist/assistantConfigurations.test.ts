import {expect,it} from 'vitest';
import {BUILTIN_ASSISTANT_CONFIGURATIONS,effectiveAssistantConfiguration,validAssistantConfigurations,configurationAllowsTool,configurationRequiresConfirmation,configurationInstructions} from './assistantConfigurations.ts';
const custom=()=>({...structuredClone(BUILTIN_ASSISTANT_CONFIGURATIONS[1]!),id:'custom:test',name:'My triage'});
it('has five bounded independent presets and falls back to agent triage',()=>{
 expect(BUILTIN_ASSISTANT_CONFIGURATIONS).toHaveLength(5);expect(effectiveAssistantConfiguration([],null).id).toBe('preset:triage');
 const copy=effectiveAssistantConfiguration([],'preset:chat');copy.tools.length=0;expect(BUILTIN_ASSISTANT_CONFIGURATIONS[0]!.tools.length).toBeGreaterThan(0);
 expect(effectiveAssistantConfiguration([],'preset:chat').mode).toBe('chat');
});
it('validates custom IDs, bounded text, known tools, duplicate IDs and unknown permission fields',()=>{
 const row=custom();expect(validAssistantConfigurations([row])).toBe(true);
 for(const value of [[row,row],[{...row,id:'preset:chat'}],[{...row,name:' '}],[{...row,instructions:'x'.repeat(8001)}],[{...row,tools:['mail.send']}],[{...row,tools:['mail.read','mail.read']}],[{...row,allowBypass:true}],[{...row,toolConfirmations:{'mail.read':'never'}}],[{...row,toolConfirmations:{'mail.send':'always'}}],Array.from({length:21},(_,i)=>({...row,id:`custom:${i}`}))])expect(validAssistantConfigurations(value)).toBe(false);
});
it('tool requests and personality never grant permissions or bypass required confirmations',()=>{
 const row=custom();expect(configurationAllowsTool(row,'mail.archive',()=>false)).toBe(false);expect(configurationAllowsTool(row,'mail.delete',()=>true)).toBe(false);expect(configurationAllowsTool(row,'mail.read',()=>true)).toBe(true);
 expect(configurationRequiresConfirmation(row,'mail.read',()=>false)).toBe(true);expect(configurationRequiresConfirmation(row,'mail.read',()=>true)).toBe(false);
 row.toolConfirmations['mail.read']='always';expect(configurationRequiresConfirmation(row,'mail.read',()=>true)).toBe(true);
 row.confirmation='always';expect(configurationRequiresConfirmation(row,'mail.archive',()=>true)).toBe(true);
 row.personality='custom';row.instructions='Speak like a pirate';expect(configurationInstructions(row)).toBe('Speak like a pirate');expect(configurationAllowsTool(row,'mail.delete',()=>true)).toBe(false);
});
it('uses only valid custom configurations and retains assigned profile references as data',()=>{
 const row={...custom(),providerProfileId:'profile-allowed-by-admin'};
 expect(effectiveAssistantConfiguration([row],row.id)).toEqual(row);expect(effectiveAssistantConfiguration([{...row,permissions:['*']}],row.id).id).toBe('preset:triage');
});
