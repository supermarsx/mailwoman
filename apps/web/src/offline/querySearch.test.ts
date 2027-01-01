import {expect,it} from 'vitest';
import {compileCachedSearch,matchesCachedSearch} from './querySearch.ts';
import type {Email} from '../api/jmap-types.ts';
const email={id:'a',subject:'Quarterly invoice',preview:'Preview',receivedAt:'2026-11-15T00:00:00Z',size:4096,from:[{email:'alice@example.test'}],to:[],keywords:{$flagged:true},mailboxIds:{inbox:true},bodyValues:{body:{value:'<p>Payment received</p>'}}} as unknown as Email;
it('skips body extraction for header searches and short-circuited groups on a cached page',()=>{
 let reads=0;
 const body='<p>Payment received</p>'.repeat(256);
 const page=Array.from({length:1000},(_,i)=>({...email,id:String(i),get bodyValues(){
  reads++;
  return {body:{value:body}};
 }}));
 const counts=[
  'subject:invoi* from:alice is:flagged',
  'subject:invoice OR (body:missing AND body:+payment)',
  'from:bob AND NOT (body:missing OR body:payment)',
  'subject:invoice OR (body:payment AND )',
 ].map(query=>page.filter(compileCachedSearch(query)).length);
 expect(counts).toEqual([1000,1000,0,0]);
 expect(reads).toBe(0);
});
it('extracts each matching body once and never shares it between cached messages',()=>{
 let reads=0;
 const row=(text:string)=>({...email,get bodyValues(){reads++;return {body:{value:text}};}});
 const match=compileCachedSearch('body:payment body:recei* +received');
 expect(match(row('<p>Payment received</p>'))).toBe(true);
 expect(match(row('<p>Payment pending</p>'))).toBe(false);
 expect(reads).toBe(2);
});
it('matches Gmail grouping and exact terms on cached fields',()=>{
 expect(matchesCachedSearch(email,'subject:{quarterly unrelated} {from:bob from:alice} +invoice size:4k in:anywhere')).toBe(true);
 expect(matchesCachedSearch(email,'subject:(quarterly unrelated)')).toBe(false);
 expect(matchesCachedSearch(email,'+invoi')).toBe(false);
 expect(matchesCachedSearch(email,'has:yellow-star has:nouserlabels')).toBe(true);
});
it('supports boolean groups, negation, addresses, body text and follow-up filters on cached data',()=>{
 expect(matchesCachedSearch(email,'(from:alice OR from:bob) AND body:"Payment received"')).toBe(true);
 expect(matchesCachedSearch(email,'subject:invoice -from:bob is:followup larger:1k before:2026-12-01')).toBe(true);
 expect(matchesCachedSearch(email,'NOT (from:alice OR from:bob)')).toBe(false);
 expect(matchesCachedSearch(email,'is:finished')).toBe(false);
 expect(matchesCachedSearch(email,'subject:"Invoice missing" OR body:received')).toBe(true);
 expect(matchesCachedSearch(email,'subject:invoice AND (')).toBe(false);
 expect(matchesCachedSearch(email,'absent|subject:invoice')).toBe(true);
 expect(matchesCachedSearch(email,'subject:invoice|from:bob body:missing')).toBe(true);
 expect(matchesCachedSearch(email,'(subject:invoice|from:bob) body:missing')).toBe(false);
 expect(matchesCachedSearch(email,'body:recei*|subject:absent')).toBe(true);
 expect(matchesCachedSearch(email,'recei*|subject:absent')).toBe(true);
 expect(matchesCachedSearch(email,'absent|include:trash')).toBe(false);
 expect(matchesCachedSearch(email,'absent|from:email')).toBe(false);
 expect(matchesCachedSearch(email,'absent|email')).toBe(false);
 expect(matchesCachedSearch(email,'subject:"absent|invoice"')).toBe(false);
 expect(matchesCachedSearch({...email,subject:'absent|invoice'},'subject:"absent|invoice"')).toBe(true);
 expect(matchesCachedSearch(email,'subject:invoice|||payment')).toBe(false);
});
