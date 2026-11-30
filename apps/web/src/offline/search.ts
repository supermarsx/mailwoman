// Reduced offline search (plan §1.1, §2.5): a client-side field / substring
// filter over the cached header slice. This is deliberately LIMITED — the full
// Tantivy operator search is engine-side and online-only. The UI labels results
// "limited (offline)"; e6/e7 own that label, this module owns the filter.

import type { Email } from '../api/jmap-types.ts';
import { compileCachedSearch } from './querySearch.ts';
import { addressText, matchesPattern, searchGlobParts, type SearchPattern } from './searchGlob.ts';
export { matchesSearchGlob } from './searchGlob.ts';

/** The offline-supported subset of the frozen `Email/query` filter (§2.1). */
export interface OfflineQuery {
  /** Unquoted glob terms retain their field instead of becoming substrings. */
  patterns?: SearchPattern[];
  /** Boolean expression evaluated over the same cached account slice. */
  expression?: string;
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

function includesCI(haystack: string, needle: string): boolean {
  return haystack.toLowerCase().includes(needle.toLowerCase());
}

/** Does one cached header match the offline query? All present fields must match. */
export function matchesOffline(email: Email, q: OfflineQuery): boolean {
  if(q.expression !== undefined && !compileCachedSearch(q.expression)(email))return false;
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
  const {expression,patterns,...base}=q,seen=new Set<string>();
  const matchExpression = expression === undefined ? undefined : compileCachedSearch(expression);
  const prepared=(patterns??[]).flatMap(pattern=>{const parts=searchGlobParts(pattern.value),key=JSON.stringify([pattern.field,parts]);if(seen.has(key))return [];seen.add(key);return [{pattern,parts}];});
  return headers.filter(email=>matchesOffline(email,base)&&(!matchExpression||matchExpression(email))&&prepared.every(({pattern,parts})=>matchesPattern(email,pattern,parts)));
}
