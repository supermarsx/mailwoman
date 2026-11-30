import type { Email, EmailAddress } from '../api/jmap-types.ts';

export interface SearchPattern { field:'text'|'from'|'to'|'cc'|'subject'|'body'; value:string }

export function addressText(addrs: EmailAddress[] | null | undefined): string {
  if (!addrs) return '';
  return addrs.map((a) => `${a.name ?? ''} ${a.email}`).join(' ');
}

/** Ordered literal chunks consume disjoint text; user input is never a regex. */
export function searchGlobParts(pattern:string):string[]{
 const parts:string[]=[];let literal='';
 for(let index=0;index<pattern.length;index++){const char=pattern[index]!;if(char==='*'){if(parts.length===0||literal!=='')parts.push(literal.toLowerCase());literal='';}else literal+=char;}
 parts.push(literal.toLowerCase());return parts;
}
function matchesGlobParts(value:string,parts:readonly string[]):boolean{
 value=value.toLowerCase();
 if(parts.length===1)return value===parts[0];
 const first=parts[0]!,last=parts.at(-1)!;if(!value.startsWith(first)||!value.endsWith(last))return false;
 let cursor=first.length;const end=value.length-last.length;
 for(let index=1;index<parts.length-1;index++){const part=parts[index]!;if(!part)continue;const at=value.indexOf(part,cursor);if(at<0||at+part.length>end)return false;cursor=at+part.length;}
 return cursor<=end;
}
export function matchesSearchGlob(value:string,pattern:string):boolean{return matchesGlobParts(value,searchGlobParts(pattern));}
export function matchesPattern(email:Email,pattern:SearchPattern,parts:readonly string[]=searchGlobParts(pattern.value),cachedBody=''):boolean{
 const addresses=pattern.field==='from'?email.from:pattern.field==='to'?email.to:pattern.field==='cc'?email.cc:pattern.field==='text'?[...(email.from??[]),...(email.to??[]),...(email.cc??[])]:[];
 if(pattern.value.includes('@')&&['text','from','to','cc'].includes(pattern.field))return (addresses??[]).some(address=>matchesGlobParts(address.email,parts));
 const source=pattern.field==='subject'?email.subject??'':pattern.field==='body'?cachedBody||email.preview:pattern.field==='from'||pattern.field==='to'||pattern.field==='cc'?addressText(addresses):[addressText(addresses),email.subject??'',email.preview,cachedBody].join(' ');
 return ((source??'').match(/[\p{L}\p{N}]+/gu)??[]).some(word=>matchesGlobParts(word,parts));
}
