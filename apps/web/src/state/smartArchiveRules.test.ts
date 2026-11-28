import {expect,it} from 'vitest';
import {evaluateSmartArchiveRules,readSmartArchiveRules,smartArchiveRulesError,type SmartArchiveRule} from './smartArchiveRules.ts';
const rule=(over:Partial<SmartArchiveRule>={}):SmartArchiveRule=>({id:'rule',enabled:true,accountId:'current',storageAuthority:'source-a',sender:'sender@example.test',action:'archive',...over});
const withoutSender=(value:SmartArchiveRule):SmartArchiveRule=>{const {sender:_sender,...rest}=value;return rest;};
const message={from:[{email:'Sender@Example.Test'}],subject:'Monthly Invoice'};
it('matches ordered AND criteria and keeps account-specific folders scoped',()=>{
 const rules=[rule({id:'other',accountId:'other',folderId:'foreign'}),rule({id:'invoice',subjectContains:'INVOICE',accountId:'current',folderId:'finance'}),rule({id:'skip',action:'skip'})];
 expect(evaluateSmartArchiveRules(message,'current',rules,'source-a')).toEqual({kind:'match',rule:rules[1]});
 expect(evaluateSmartArchiveRules({...message,subject:'Personal'},'current',rules,'source-a')).toEqual({kind:'match',rule:rules[2]});
 expect(evaluateSmartArchiveRules(message,'current',rules,'source-b')).toEqual({kind:'none'});
});
it('requires actual body text and never mistakes a matching preview for the body',()=>{
 const rules=[rule({bodyContains:'paid'}),rule({id:'later',action:'skip'})];
 const preview={...message,preview:'paid'};
 expect(evaluateSmartArchiveRules(preview,'current',rules,'source-a')).toEqual({kind:'needsBody',rule:rules[0]});
 expect(evaluateSmartArchiveRules({...preview,bodyText:'unrelated body'},'current',rules,'source-a')).toEqual({kind:'match',rule:rules[1]});
 expect(evaluateSmartArchiveRules({...message,bodyText:'Already PAID in full'},'current',rules,'source-a')).toEqual({kind:'match',rule:rules[0]});
});
it('does not require a body when earlier cheap criteria do not match',()=>{
 expect(evaluateSmartArchiveRules({...message,subject:'Other'},'current',[rule({subjectContains:'invoice',bodyContains:'paid'})],'source-a')).toEqual({kind:'none'});
 expect(evaluateSmartArchiveRules(message,'current',[rule({sender:'someone@example.test',bodyContains:'paid'})],'source-a')).toEqual({kind:'none'});
});
it('supports exact sender domains without matching a different subdomain',()=>{
 expect(evaluateSmartArchiveRules(message,'current',[withoutSender(rule({senderDomain:'EXAMPLE.TEST'}))],'source-a').kind).toBe('match');
 expect(evaluateSmartArchiveRules({from:[{email:'a@sub.example.test'}]},'current',[withoutSender(rule({senderDomain:'example.test'}))],'source-a').kind).toBe('none');
});
it('rejects unbounded, ambiguous and foreign-folder rule settings as a whole',()=>{
 for(const value of [[{...rule({folderId:'unscoped'}),accountId:undefined}],[{...rule(),storageAuthority:undefined}],[rule({accountId:'a',folderId:'f',action:'skip'})],[rule(),rule()],[withoutSender(rule())],Array.from({length:101},(_,index)=>rule({id:String(index)}))]){
  expect(smartArchiveRulesError(value)).not.toBeNull();expect(readSmartArchiveRules(value)).toEqual([]);
 }
 expect(readSmartArchiveRules([rule({accountId:'a',folderId:'f'})])).toHaveLength(1);
});
