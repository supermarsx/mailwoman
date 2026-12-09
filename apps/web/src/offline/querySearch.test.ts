import {expect,it} from 'vitest';
import {matchesCachedSearch} from './querySearch.ts';
import type {Email} from '../api/jmap-types.ts';
const email={id:'a',subject:'Quarterly invoice',preview:'Preview',receivedAt:'2026-11-15T00:00:00Z',size:4096,from:[{email:'alice@example.test'}],to:[],keywords:{$flagged:true},mailboxIds:{inbox:true},bodyValues:{body:{value:'<p>Payment received</p>'}}} as unknown as Email;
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
