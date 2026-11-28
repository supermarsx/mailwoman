// Reduced offline search (plan §1.1, §2.5): a client-side field / substring
// filter over the cached header slice. This is deliberately LIMITED — the full
// Tantivy operator search is engine-side and online-only. The UI labels results
// "limited (offline)"; e6/e7 own that label, this module owns the filter.

import type { Email, EmailAddress } from '../api/jmap-types.ts';

/** The offline-supported subset of the frozen `Email/query` filter (§2.1). */
export interface OfflineQuery {
  /** Unquoted glob terms retain their field instead of becoming substrings. */
  patterns?: {field:'text'|'from'|'to'|'cc'|'subject'|'body';value:string}[];
  inMailbox?:string;
  inMailboxOtherThan?:string[];
  /** Free text — matches from / to / subject / preview. */
  text?: string;
  from?: string;
  fromDomain?: string;
  to?: string;
  cc?: string;
  subject?: string;
  /** Offline `body` is best-effort: the cached preview only (full bodies may not
   *  be cached). */
  body?: string;
  hasKeyword?: string;
  notKeyword?: string;
  hasAttachment?: boolean;
  followup?: boolean;
  finished?: boolean;
}

function addressText(addrs: EmailAddress[] | null | undefined): string {
  if (!addrs) return '';
  return addrs.map((a) => `${a.name ?? ''} ${a.email}`).join(' ');
}

function includesCI(haystack: string, needle: string): boolean {
  return haystack.toLowerCase().includes(needle.toLowerCase());
}

/** Ordered literal chunks consume disjoint text; user input is never a regex. */
function searchGlobParts(pattern:string):string[]{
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
function matchesPattern(email:Email,pattern:NonNullable<OfflineQuery['patterns']>[number],parts:readonly string[]=searchGlobParts(pattern.value)):boolean{
 const addresses=pattern.field==='from'?email.from:pattern.field==='to'?email.to:pattern.field==='cc'?email.cc:pattern.field==='text'?[...(email.from??[]),...(email.to??[]),...(email.cc??[])]:[];
 if(pattern.value.includes('@')&&['text','from','to','cc'].includes(pattern.field))return (addresses??[]).some(address=>matchesGlobParts(address.email,parts));
 const source=pattern.field==='subject'?email.subject??'':pattern.field==='body'?email.preview:pattern.field==='from'||pattern.field==='to'||pattern.field==='cc'?addressText(addresses):[addressText(addresses),email.subject??'',email.preview].join(' ');
 return ((source??'').match(/[\p{L}\p{N}]+/gu)??[]).some(word=>matchesGlobParts(word,parts));
}

/** Does one cached header match the offline query? All present fields must match. */
export function matchesOffline(email: Email, q: OfflineQuery): boolean {
  if(q.patterns?.some(pattern=>!matchesPattern(email,pattern)))return false;
  const finished = email.keywords?.['mw-followup-completed'] === true;
  const followup = !finished && (!!email.followUpAt || email.keywords?.['$flagged'] === true);
  if (q.finished !== undefined && finished !== q.finished) return false;
  if (q.followup !== undefined && followup !== q.followup) return false;
  if(q.inMailbox!==undefined&&email.mailboxIds[q.inMailbox]!==true)return false;
  if(q.inMailboxOtherThan?.some(id=>email.mailboxIds[id]===true))return false;
  if (q.text !== undefined) {
    const blob = [
      addressText(email.from),
      addressText(email.to),
      email.subject ?? '',
      email.preview,
    ].join(' ');
    if (!includesCI(blob, q.text)) return false;
  }
  if (q.fromDomain !== undefined && !email.from?.some(address=>{const at=address.email.lastIndexOf('@');return at>0&&address.email.slice(at+1).toLowerCase()===q.fromDomain!.toLowerCase();})) return false;
  if (q.from !== undefined && !includesCI(addressText(email.from), q.from)) return false;
  if (q.to !== undefined && !includesCI(addressText(email.to), q.to)) return false;
  if (q.cc !== undefined && !includesCI(addressText(email.cc), q.cc)) return false;
  if (q.subject !== undefined && !includesCI(email.subject ?? '', q.subject)) return false;
  if (q.body !== undefined && !includesCI(email.preview ?? '', q.body)) return false;
  if (q.hasKeyword !== undefined && email.keywords?.[q.hasKeyword] !== true) return false;
  if (q.notKeyword !== undefined && email.keywords?.[q.notKeyword] === true) return false;
  if (q.hasAttachment !== undefined && (email.hasAttachment ?? false) !== q.hasAttachment) return false;
  return true;
}

/** Filter the cached header slice by the offline query (order preserved). */
export function offlineSearch(headers: readonly Email[], q: OfflineQuery): Email[] {
  // Compile once for the entire cached slice, not once per address/word. Repeated
  // wildcard-only terms must not multiply header scans.
  const {patterns,...base}=q,seen=new Set<string>();
  const prepared=(patterns??[]).flatMap(pattern=>{const parts=searchGlobParts(pattern.value),key=JSON.stringify([pattern.field,parts]);if(seen.has(key))return [];seen.add(key);return [{pattern,parts}];});
  return headers.filter(email=>matchesOffline(email,base)&&prepared.every(({pattern,parts})=>matchesPattern(email,pattern,parts)));
}
