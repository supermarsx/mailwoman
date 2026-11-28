import {expect,it} from 'vitest';
import {matchesOffline,matchesSearchGlob,offlineSearch} from './search.ts';
import {offlineQueryOf,parseQuery,serializeQuery,serverQueryText} from '../search/searchQuery.ts';
import {mkEmail} from '../components/appHarness.tsx';
it('matches standard unquoted address globs against complete addresses',()=>{
 const email=mkEmail('one',{from:[{email:'sender@myname.example',name:'Sender'}],to:[{email:'recipient@other.example',name:null}],subject:'An ordinary subject'});
 for(const value of ['*@*name*','from:*@*name*'])expect(matchesOffline(email,offlineQueryOf(value))).toBe(true);
 expect(matchesOffline(email,offlineQueryOf('»@»name»'))).toBe(false);expect(offlineQueryOf('»@»name»')).toEqual({text:'»@»name»'});expect(matchesOffline(email,offlineQueryOf('to:*@*name*'))).toBe(false);expect(matchesOffline(email,offlineQueryOf('to:*@other.*'))).toBe(true);expect(matchesOffline(email,offlineQueryOf('from:*@other.*'))).toBe(false);
});
it('keeps quoted stars and ordinary guillemets literal and preserves online query spellings',()=>{
 const email=mkEmail('one',{from:[{email:'sender@myname.example',name:null}],subject:'literal »@»name»'});
 expect(matchesOffline(email,offlineQueryOf('from:"*@*name*"'))).toBe(false);expect(matchesOffline(email,offlineQueryOf('subject:"»@»name»"'))).toBe(true);expect(matchesOffline(email,offlineQueryOf('subject:»@»name»'))).toBe(true);expect(matchesOffline(email,offlineQueryOf('subject:\\»@\\»name\\»'))).toBe(false);
 for(const text of ['from:»@»name»','from:"»@»name»"','from:\\»@\\»name\\»']){expect(serializeQuery(parseQuery(text))).toBe(text);expect(serverQueryText(text,[])).toBe(text);}
});
it('matches ordered literal chunks without overlapping prefix/suffix or regex backtracking',()=>{
 expect(matchesSearchGlob('ab','ab*ab')).toBe(false);expect(matchesSearchGlob('abab','ab*ab')).toBe(true);expect(matchesSearchGlob('pre-middle-end','pre*middle*end')).toBe(true);expect(matchesSearchGlob('pre-end-middle','pre*middle*end')).toBe(false);expect(matchesSearchGlob('a»b@example.test','*»*@*')).toBe(true);expect(matchesSearchGlob('a»b@example.test','*\\»*@*')).toBe(false);
 const pattern='*a'.repeat(1500)+'b';expect(matchesSearchGlob('a'.repeat(4000),pattern)).toBe(false);expect(matchesSearchGlob('a'.repeat(4000)+'b',pattern)).toBe(true);
});
it('preserves ordinary substring search and refuses over-limit UTF-8 queries without truncation',()=>{
 const email=mkEmail('one',{subject:'Hello world'});expect(matchesOffline(email,offlineQueryOf('hello world'))).toBe(true);expect(matchesOffline(email,offlineQueryOf('subject:hel*'))).toBe(true);expect(()=>offlineQueryOf('»'.repeat(2049))).toThrow('4096 bytes');expect(()=>offlineQueryOf('x'.repeat(4097))).toThrow('4096 bytes');
});
it('prepares adversarial repeated wildcards once for a cached header slice',()=>{
 const email=mkEmail('one',{subject:'Ordinary cached subject'}),headers=Array.from({length:1000},(_,index)=>({...email,id:String(index)}));
 expect(offlineSearch(headers,offlineQueryOf('*'.repeat(4096)))).toHaveLength(1000);expect(offlineSearch(headers,offlineQueryOf('* '.repeat(2000)))).toHaveLength(1000);
});
it('keeps cc address patterns scoped to cached Cc addresses, with quoted markers literal',()=>{
 const email=mkEmail('cc',{from:[{name:null,email:'sender@other.example'}],cc:[{name:'Copied Person',email:'copy@myname.example'}],bcc:[{name:null,email:'hidden@secret.example'}]});
 expect(matchesOffline(email,offlineQueryOf('cc:*@*name*'))).toBe(true);expect(matchesOffline(email,offlineQueryOf('from:*@*name*'))).toBe(false);expect(matchesOffline(email,offlineQueryOf('cc:copied'))).toBe(true);expect(matchesOffline(email,offlineQueryOf('cc:"*@*name*"'))).toBe(false);expect(matchesOffline(email,offlineQueryOf('cc:»@»name»'))).toBe(false);expect(matchesOffline(email,offlineQueryOf('*@*name*'))).toBe(true);expect(matchesOffline(email,offlineQueryOf('*@secret.*'))).toBe(false);
});
