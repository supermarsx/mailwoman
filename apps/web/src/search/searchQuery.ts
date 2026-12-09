// The search query model behind the top-bar search input and its filter chips
// (t88). One parser and one serializer are the source of truth: the chips are a
// view of `parseQuery(input)`, and every chip change writes
// `serializeQuery(next)` back into the input.
//
// The lexer mirrors the engine's (crates/mw-search/src/query.rs) so a chip
// means what the server will run:
//   - `field:value`, `field:"quoted value"`, bare words, `"phrases"`;
//   - `-atom` and `NOT atom` negate; `AND` between atoms is implicit;
//   - inside quotes `\"` is a quote and `\\` a backslash, any other backslash is
//     literal (the engine reads the same escapes since t88);
//   - `(` groups and any top-level `OR` are kept verbatim as one expression
//     term: they are not a flat list of filters, so they are not split into chips.
// Operator names are the engine's and stay English in every locale; only the
// chip labels are translated.

import type { OfflineQuery } from '../offline/search.ts';

/** Engine operators plus the local-only include:trash option. Unknown fields stay literal. */
export const OPERATORS = [
  'from', 'from-domain', 'to', 'cc', 'bcc', 'subject', 'body', 'text', 'filename', 'tag', 'label', 'category',
  'mentions', 'in', 'has', 'is', 'before', 'after', 'older', 'newer', 'older_than', 'newer_than',
  'larger', 'smaller', 'size', 'list', 'supersedes', 'deliveredto', 'rfc822msgid', 'header', 'pinned', 'include',
] as const;
export type Operator = (typeof OPERATORS)[number];

export type Term =
  | { readonly kind: 'field'; readonly op: Operator; readonly value: string; readonly negated: boolean; readonly quoted: boolean }
  | { readonly kind: 'text'; readonly value: string; readonly negated: boolean; readonly quoted: boolean }
  | { readonly kind: 'expr'; readonly text: string };

export interface SearchQuery {
  readonly terms: readonly Term[];
}

export const EMPTY_QUERY: SearchQuery = { terms: [] };

const ATTACHMENT_WORDS = ['attachment', 'attachments', 'file', 'files'];
const CALENDAR_WORDS = ['calendar', 'event', 'events', 'invite', 'invitation', 'invitations'];
const KEYWORDS = new Set(['AND', '&&', 'OR', '||', 'NOT']);

export function isOperator(name: string): name is Operator {
  return (OPERATORS as readonly string[]).includes(name);
}

/** The canonical spelling of an operator's value (`has:files` → `attachment`). */
export function canonicalValue(op: Operator, value: string): string {
  const lower = value.toLowerCase();
  if (op === 'has') {
    if (ATTACHMENT_WORDS.includes(lower)) return 'attachment';
    if (CALENDAR_WORDS.includes(lower)) return 'calendar';
    return value;
  }
  if (op === 'is') {
    if (lower === 'follow-up') return 'followup';
    if (lower === 'completed') return 'finished';
    if (lower === 'starred') return 'flagged';
    if (lower === 'replied') return 'answered';
    if (lower === 'unreplied' || lower === 'notanswered') return 'unanswered';
    if (lower === 'notforwarded') return 'unforwarded';
    if (lower === 'highpriority') return 'high-priority';
    if (lower === 'lowpriority') return 'low-priority';
    return lower;
  }
  if (op === 'include') return lower;
  if (op === 'larger' || op === 'smaller' || op === 'size' || op === 'older_than' || op === 'newer_than') return lower;
  return value;
}

// ---------------------------------------------------------------------------
// Lexer
// ---------------------------------------------------------------------------

type Tok =
  | { t: 'lparen' | 'lbrace'; start: number; end: number }
  | { t: 'rparen' | 'rbrace'; start: number; end: number }
  | { t: 'and' | 'or' | 'not'; start: number; end: number }
  | { t: 'atom'; start: number; end: number; field: Operator | null; value: string; quoted: boolean };

const isSpace = (c: string | undefined): boolean => c !== undefined && /\s/u.test(c);

function readQuoted(chars: readonly string[], start: number): [string, number] {
  let i = start;
  let s = '';
  while (i < chars.length) {
    const c = chars[i]!;
    if (c === '"') return [s, i + 1];
    const next = chars[i + 1];
    if (c === '\\' && (next === '"' || next === '\\')) {
      s += next;
      i += 2;
      continue;
    }
    s += c;
    i += 1;
  }
  return [s, i];
}

function lex(input: string): Tok[] {
  // Code points, like the engine's Vec<char>; positions index this array.
  const chars = Array.from(input);
  const out: Tok[] = [];
  let i = 0;
  while (i < chars.length) {
    const c = chars[i]!;
    if (isSpace(c)) { i += 1; continue; }
    if (c === '|') {
      const end = i + (chars[i + 1] === '|' ? 2 : 1);
      out.push({ t: 'or', start: i, end });
      i = end;
      continue;
    }
    if (c === '(') { out.push({ t: 'lparen', start: i, end: i + 1 }); i += 1; continue; }
    if (c === ')') { out.push({ t: 'rparen', start: i, end: i + 1 }); i += 1; continue; }
    if (c === '{') { out.push({ t: 'lbrace', start: i, end: i + 1 }); i += 1; continue; }
    if (c === '}') { out.push({ t: 'rbrace', start: i, end: i + 1 }); i += 1; continue; }
    if (c === '-') {
      const next = chars[i + 1];
      if (next !== undefined && !isSpace(next) && next !== ')' && next !== '}') out.push({ t: 'not', start: i, end: i + 1 });
      i += 1;
      continue;
    }
    if (c === '"') {
      const [phrase, next] = readQuoted(chars, i + 1);
      out.push({ t: 'atom', start: i, end: next, field: null, value: phrase, quoted: true });
      i = next;
      continue;
    }
    let j = i;
    let word = '';
    while (j < chars.length && !isSpace(chars[j]) && !'(){}"|'.includes(chars[j]!)) {
      word += chars[j];
      j += 1;
    }
    const start = i;
    i = j;
    const keyword = word.toUpperCase();
    if (keyword === 'AND' || word === '&&') { out.push({ t: 'and', start, end: i }); continue; }
    if (keyword === 'OR') { out.push({ t: 'or', start, end: i }); continue; }
    if (keyword === 'NOT') { out.push({ t: 'not', start, end: i }); continue; }
    const colon = word.indexOf(':');
    if (colon >= 0) {
      const field = word.slice(0, colon).toLowerCase();
      const value = word.slice(colon + 1);
      if (isOperator(field)) {
        if ((value === '' || (field === 'header' && value.endsWith(':'))) && chars[i] === '"') {
          const [phrase, next] = readQuoted(chars, i + 1);
          i = next;
          out.push({ t: 'atom', start, end: i, field, value: value + phrase, quoted: true });
          continue;
        }
        out.push({ t: 'atom', start, end: i, field, value, quoted: false });
        continue;
      }
    }
    out.push({ t: 'atom', start, end: i, field: null, value: word, quoted: false });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Parser
// ---------------------------------------------------------------------------

function hasTopLevelOr(toks: readonly Tok[]): boolean {
  let depth = 0;
  for (const tok of toks) {
    if (tok.t === 'lparen' || tok.t === 'lbrace') depth += 1;
    else if (tok.t === 'rparen' || tok.t === 'rbrace') depth = Math.max(0, depth - 1);
    else if (tok.t === 'or' && depth === 0) return true;
  }
  return false;
}

function needsVerbatimTerms(tokens: readonly Tok[]): boolean {
  return tokens.some((token, index) => {
    if (token.t !== 'atom' || token.quoted) return false;
    if (token.value.startsWith('+')) return true;
    const next = tokens[index + 1];
    return (token.value === 'AROUND' && next?.t === 'atom' && /^\d+$/.test(next.value))
      || (token.field !== null && token.value === '' && (next?.t === 'lparen' || next?.t === 'lbrace'));
  });
}

/** Parse the search input into terms. Never throws. */
export function parseQuery(input: string): SearchQuery {
  const chars = Array.from(input);
  const slice = (start: number, end: number): string => chars.slice(start, end).join('');
  const toks = lex(input);
  if (toks.length === 0) return EMPTY_QUERY;
  // A top-level OR is one expression chip, including both of its branches.
  if (hasTopLevelOr(toks) || needsVerbatimTerms(toks)) return { terms: [{ kind: 'expr', text: input.trim() }] };

  const terms: Term[] = [];
  let i = 0;
  while (i < toks.length) {
    const tok = toks[i]!;
    if (tok.t === 'and') { i += 1; continue; }
    // Collect a run of NOTs; an odd count negates.
    let negated = false;
    const runStart = tok.start;
    let k = i;
    while (k < toks.length && toks[k]!.t === 'not') { negated = !negated; k += 1; }
    const head = toks[k];
    if (head === undefined) break; // trailing NOT: the engine errors and falls back; nothing to show
    if (head.t === 'lparen' || head.t === 'rparen' || head.t === 'lbrace' || head.t === 'rbrace') {
      // A group (with its NOTs) is kept verbatim as one expression.
      let d = 0;
      let m = k;
      for (; m < toks.length; m += 1) {
        const t = toks[m]!;
        if (t.t === 'lparen' || t.t === 'lbrace') d += 1;
        else if (t.t === 'rparen' || t.t === 'rbrace') { d -= 1; if (d <= 0) { m += 1; break; } }
      }
      const end = toks[Math.min(m, toks.length) - 1]!.end;
      terms.push({ kind: 'expr', text: slice(runStart, end) });
      i = m;
      continue;
    }
    if (head.t !== 'atom') { i = k + 1; continue; }
    i = k + 1;
    if (head.field !== null) {
      terms.push({ kind: 'field', op: head.field, value: canonicalValue(head.field, head.value), negated, quoted: head.quoted });
      continue;
    }
    // Consecutive plain bare words read as one text filter.
    const last = terms[terms.length - 1];
    if (!negated && !head.quoted && last?.kind === 'text' && !last.negated && !last.quoted) {
      terms[terms.length - 1] = { ...last, value: `${last.value} ${head.value}` };
      continue;
    }
    terms.push({ kind: 'text', value: head.value, negated, quoted: head.quoted });
  }
  return { terms };
}

// ---------------------------------------------------------------------------
// Serializer
// ---------------------------------------------------------------------------

/** Quote a value for the query text, escaping `\` and `"`. */
export function quote(value: string): string {
  return `"${value.replace(/[\\"]/g, (c) => `\\${c}`)}"`;
}

/** Whether a field value can be written bare after `op:`. */
function bareFieldValue(value: string): boolean {
  return value !== '' && !/[\s(){}"|]/u.test(value);
}

/** Whether a free-text word can be written bare (it must not lex as anything else). */
function bareWord(word: string): boolean {
  if (!bareFieldValue(word) || word.startsWith('-') || word.startsWith('+') || word === 'AROUND' || KEYWORDS.has(word.toUpperCase())) return false;
  const colon = word.indexOf(':');
  return colon < 0 || !isOperator(word.slice(0, colon).toLowerCase());
}

export function serializeTerm(term: Term): string {
  if (term.kind === 'expr') return term.text.trim();
  const neg = term.negated ? '-' : '';
  if (term.kind === 'field') {
    if (term.value === '') return `${neg}${term.op}:${term.quoted ? '""' : ''}`;
    const value = term.quoted || !bareFieldValue(term.value) ? quote(term.value) : term.value;
    return `${neg}${term.op}:${value}`;
  }
  const words = term.value.split(/\s+/u).filter((w) => w !== '');
  if (words.length === 0) return '';
  if (!term.quoted && !term.negated && words.every(bareWord)) return words.join(' ');
  if (!term.quoted && term.negated && words.length === 1 && bareWord(words[0]!)) return `-${words[0]}`;
  return `${neg}${quote(term.value)}`;
}

/** The canonical query text: one space between terms. */
export function serializeQuery(query: SearchQuery): string {
  return query.terms.map(term => {
    const text = serializeTerm(term);
    // A newly added filter applies to the whole expression.
    return query.terms.length > 1 && term.kind === 'expr' && hasTopLevelOr(lex(text)) ? `(${text})` : text;
  }).filter(text => text !== '').join(' ');
}

/** Rewrite input text into its canonical form. */
export function canonicalize(input: string): string {
  return serializeQuery(parseQuery(input));
}

// ---------------------------------------------------------------------------
// Editing helpers (pure; each returns a new query)
// ---------------------------------------------------------------------------

export function replaceTerm(query: SearchQuery, index: number, term: Term | null): SearchQuery {
  const terms = query.terms.slice();
  if (term === null) terms.splice(index, 1);
  else terms[index] = term;
  return { terms };
}

export function removeTerms(query: SearchQuery, indexes: readonly number[]): SearchQuery {
  const drop = new Set(indexes);
  return { terms: query.terms.filter((_, i) => !drop.has(i)) };
}

export function addTerm(query: SearchQuery, term: Term): SearchQuery {
  return { terms: [...query.terms, term] };
}

export function fieldTerm(op: Operator, value: string, negated = false): Term {
  return { kind: 'field', op, value: canonicalValue(op, value), negated, quoted: false };
}

/** Index of the first positive (not negated) `op:` term. */
export function findField(query: SearchQuery, op: Operator, accept: (value: string) => boolean = () => true): number {
  return query.terms.findIndex((t) => t.kind === 'field' && t.op === op && !t.negated && accept(t.value));
}

/** Set `op:value`, replacing the first positive term of that operator or adding one. */
export function setField(query: SearchQuery, op: Operator, value: string): SearchQuery {
  const at = findField(query, op);
  const term = fieldTerm(op, value);
  return at < 0 ? addTerm(query, term) : replaceTerm(query, at, term);
}

/** Set or clear one operator (`after`/`before`, `larger`/`smaller`, `in`). */
export function setOptionalField(query: SearchQuery, op: Operator, value: string | null): SearchQuery {
  const at = findField(query, op);
  if (value === null || value.trim() === '') return at < 0 ? query : replaceTerm(query, at, null);
  return setField(query, op, value.trim());
}

// ---------------------------------------------------------------------------
// The chip view
// ---------------------------------------------------------------------------

export type ChipKind =
  | 'from' | 'to' | 'cc' | 'subject' | 'body' | 'text' | 'filename' | 'tag' | 'mentions'
  | 'attachment' | 'event' | 'unread' | 'flagged' | 'pinned' | 'answered' | 'forwarded' | 'priority' | 'followup' | 'finished'
  | 'date' | 'size' | 'scope' | 'other' | 'expr';

export interface Chip {
  /** Stable while the query keeps its shape: the kind and first term index. */
  readonly key: string;
  readonly kind: ChipKind;
  /** The terms this chip stands for (a date chip may own `after:` and `before:`). */
  readonly terms: readonly number[];
}

const TEXT_CHIPS: Partial<Record<Operator, ChipKind>> = {
  from: 'from', to: 'to', cc: 'cc', subject: 'subject', body: 'body', text: 'text', filename: 'filename', tag: 'tag',
};

/** The chips for a query, in term order. Pairs of range operators share one chip. */
export function chipsOf(query: SearchQuery): Chip[] {
  const chips: Chip[] = [];
  const claimed = new Set<number>();
  const pair = (kind: ChipKind, complement: Operator, i: number): void => {
    const other = query.terms.findIndex((t, j) => !claimed.has(j) && t.kind === 'field' && !t.negated && t.op === complement);
    const owned = other < 0 ? [i] : [i, other];
    owned.forEach((j) => claimed.add(j));
    chips.push({ key: `${kind}:${i}`, kind, terms: owned });
  };
  query.terms.forEach((term, i) => {
    if (claimed.has(i)) return;
    if (term.kind === 'expr') { claimed.add(i); chips.push({ key: `expr:${i}`, kind: 'expr', terms: [i] }); return; }
    if (term.kind === 'text') { claimed.add(i); chips.push({ key: `text:${i}`, kind: 'text', terms: [i] }); return; }
    const one = (kind: ChipKind): void => { claimed.add(i); chips.push({ key: `${kind}:${i}`, kind, terms: [i] }); };
    const text = TEXT_CHIPS[term.op];
    if (text) return one(text);
    switch (term.op) {
      case 'has':
        return one(term.value === 'attachment' ? 'attachment' : term.value === 'calendar' ? 'event' : 'other');
      case 'is':
        if (term.value === 'unread' || term.value === 'read') return one('unread');
        if (term.value === 'flagged' || term.value === 'unflagged') return one('flagged');
        if (term.value === 'pinned') return one('pinned');
        if (term.value === 'answered' || term.value === 'unanswered') return one('answered');
        if (term.value === 'forwarded' || term.value === 'unforwarded') return one('forwarded');
        if (term.value === 'followup' || term.value === 'finished') return one(term.value);
        if (term.value === 'high-priority' || term.value === 'low-priority') return one('priority');
        return one('other');
      case 'pinned':
        return one('pinned');
      case 'in':
        return term.negated ? one('other') : one('scope');
      case 'mentions': return one('mentions');
      case 'after': case 'before':
        if (term.negated) return one('other');
        claimed.add(i);
        return pair('date', term.op === 'after' ? 'before' : 'after', i);
      case 'larger': case 'smaller':
        if (term.negated) return one('other');
        claimed.add(i);
        return pair('size', term.op === 'larger' ? 'smaller' : 'larger', i);
      default:
        return one('other');
    }
  });
  return chips;
}

/** Flip a two-state chip: has:x ↔ -has:x, is:unread ↔ is:read, is:flagged ↔ is:unflagged, is:answered ↔ is:unanswered, is:forwarded ↔ is:unforwarded. */
export function toggleTerm(term: Term): Term {
  if (term.kind !== 'field') return term.kind === 'text' ? { ...term, negated: !term.negated } : term;
  if (term.op === 'is') {
    const flip: Record<string, string> = { unread: 'read', read: 'unread', flagged: 'unflagged', unflagged: 'flagged', answered: 'unanswered', unanswered: 'answered', forwarded: 'unforwarded', unforwarded: 'forwarded' };
    const next = flip[term.value];
    if (next !== undefined) return { ...term, value: next, negated: false };
  }
  return { ...term, negated: !term.negated };
}

/** The value of the first `op` term among `indexes`, or ''. */
export function valueIn(query: SearchQuery, indexes: readonly number[], op: Operator): string {
  for (const i of indexes) {
    const t = query.terms[i];
    if (t?.kind === 'field' && t.op === op) return t.value;
  }
  return '';
}

/** Rewrite a range chip's two bounds (either may be empty to drop it). */
export function setRange(query: SearchQuery, chip: Chip, low: Operator, high: Operator, values: { low: string; high: string }): SearchQuery {
  const kept = removeTerms(query, chip.terms);
  const at = Math.min(...chip.terms);
  const added: Term[] = [];
  if (values.low.trim() !== '') added.push(fieldTerm(low, values.low.trim()));
  if (values.high.trim() !== '') added.push(fieldTerm(high, values.high.trim()));
  const terms = kept.terms.slice();
  terms.splice(Math.min(at, terms.length), 0, ...added);
  return { terms };
}

/** Valid date (YYYY-MM-DD) and size (`500k`, `1m`, `2g`, bytes) values. */
export const isDateValue = (v: string): boolean => /^\d{4}-\d{2}-\d{2}$/u.test(v.trim());
export const isSizeValue = (v: string): boolean => /^\d+\s*[kmg]?$/iu.test(v.trim());

// ---------------------------------------------------------------------------
// Folder scope (`in:`)
// ---------------------------------------------------------------------------

export interface ScopeMailbox { readonly id: string; readonly name: string; readonly role?: string | null }

/** Includes scopes nested in Boolean expressions, without matching quoted text. */
export function hasFolderScope(input: string): boolean { return lex(input).some(token => token.t === 'atom' && token.field === 'in'); }

const virtualScope = (token: Extract<Tok, {t:'atom'}>): boolean =>
  !token.quoted && ['anywhere','snoozed'].includes(token.value.toLowerCase());

/** How `in:` names a mailbox in the input: its name when no other mailbox shares
 *  it (case-insensitively), else its id. */
export function scopeValue(mailbox: ScopeMailbox, all: readonly ScopeMailbox[]): string {
  const same = all.filter((m) => m.name.toLowerCase() === mailbox.name.toLowerCase());
  return same.length === 1 ? mailbox.name : mailbox.id;
}

/** The mailbox an `in:` value names: an id, else a unique name, else a role. */
export function resolveScope(value: string, all: readonly ScopeMailbox[]): ScopeMailbox | null {
  const byId = all.find((m) => m.id === value);
  if (byId) return byId;
  const lower = value.toLowerCase();
  const byName = all.filter((m) => m.name.toLowerCase() === lower);
  if (byName.length === 1) return byName[0]!;
  const role = lower === 'spam' ? 'junk' : lower === 'draft' ? 'drafts' : lower === 'bin' ? 'trash' : lower;
  const byRole = all.filter((m) => (m.role ?? '').toLowerCase() === role);
  return byRole.length === 1 ? byRole[0]! : null;
}

/** The text the server runs: `in:` names resolved to mailbox ids (the engine's
 *  `in:` matches ids). Everything else is the input as typed. */
export function serverQueryText(input: string, all: readonly ScopeMailbox[]): string {
  if (!/\b(?:in|include):/iu.test(input)) return input;
  const query = parseQuery(input);
  const base = query.terms.some(isTrashOption) ? serializeQuery({terms:query.terms.filter(t=>!isTrashOption(t))}) : input;
  const chars = Array.from(base);
  const pieces: string[] = [];
  let start = 0;
  for (const token of lex(base)) {
    if (token.t !== 'atom' || token.field !== 'in' || virtualScope(token)) continue;
    const box = resolveScope(token.value, all);
    if (!box || box.id === token.value) continue;
    pieces.push(chars.slice(start,token.start).join(''), serializeTerm(fieldTerm('in',box.id)));
    start = token.end;
  }
  return pieces.length ? pieces.join('') + chars.slice(start).join('') : base;
}

/** Set the folder scope: a mailbox, or null for all folders. */
export function setScope(query: SearchQuery, mailbox: ScopeMailbox | null, all: readonly ScopeMailbox[]): SearchQuery {
  return setOptionalField(query, 'in', mailbox === null ? null : scopeValue(mailbox, all));
}

/** A client search option, never sent as an unsupported server text operator. */
function isTrashOption(term:Term):boolean {return term.kind==='field'&&term.op==='include'&&term.value.toLowerCase()==='trash';}
export function includesTrash(query:SearchQuery):boolean {return query.terms.some(term=>isTrashOption(term)&&term.kind==='field'&&!term.negated);}
export function setIncludeTrash(query:SearchQuery,enabled:boolean):SearchQuery {
  const terms=query.terms.filter(term=>!isTrashOption(term));
  if(!enabled)return {terms};
  return {terms:[...terms,fieldTerm('include','trash')]};
}

/** Specific folder scopes remain explicit; ordinary all-folder searches omit Trash. */
export function excludedSearchMailboxes(query:SearchQuery,all:readonly ScopeMailbox[]):string[] {
  if(includesTrash(query)||query.terms.some(term=>term.kind==='field'&&term.op==='in'&&!term.negated))return [];
  const excluded = new Set(all.filter(box=>box.role==='trash').map(box=>box.id));
  for (const term of query.terms) {
    if (!excluded.size || term.kind !== 'expr') continue;
    const groups: boolean[] = [false];
    let negateNext = false;
    for (const token of lex(term.text)) {
      if (token.t === 'not') { negateNext = !negateNext; continue; }
      const negated = groups[groups.length-1] !== negateNext;
      if (token.t === 'lparen' || token.t === 'lbrace') groups.push(negated);
      else if ((token.t === 'rparen' || token.t === 'rbrace') && groups.length > 1) groups.pop();
      else if (!negated && token.t === 'atom' && token.field === 'in') {
        if (!token.quoted && token.value.toLowerCase() === 'anywhere') return [];
        const box = resolveScope(token.value, all);
        if (box) excluded.delete(box.id);
      }
      negateNext = false;
    }
  }
  return [...excluded];
}

// ---------------------------------------------------------------------------
// Offline (reduced cached-header search, offline/search.ts)
// ---------------------------------------------------------------------------

/** Use the cached Boolean evaluator for alternatives, the reduced header
 *  filter for flat queries, and the existing substring fallback otherwise. */
export function offlineQueryOf(input: string, all?:readonly ScopeMailbox[]): OfflineQuery {
  if(new TextEncoder().encode(input).length>4096)throw new RangeError('Search query exceeds 4096 bytes');
  const query = parseQuery(input);
  const tokens=lex(input);
  if ((query.terms.some(term=>term.kind==='expr') && (needsVerbatimTerms(tokens)||tokens.some(token=>token.t==='or'||token.t==='lbrace')))
    || query.terms.some(term=>term.kind==='field'&&['bcc','label','older','newer','older_than','newer_than','size','rfc822msgid'].includes(term.op))) {
    return {expression:serverQueryText(input,all??[])};
  }
  const out: { -readonly [K in keyof OfflineQuery]: OfflineQuery[K] } = {};
  const texts: string[] = [];
  const wildcard=(value:string):boolean=>value.includes('*');
  for (const term of query.terms) {
    if(isTrashOption(term))continue;
    if (term.kind === 'expr' || term.negated && !(term.kind === 'field' && (term.op === 'has' || term.op === 'is' && (term.value === 'followup' || term.value === 'finished')))) return { text: input };
    if (term.kind === 'text') {
      if(!term.quoted&&wildcard(term.value)){for(const word of term.value.split(/\s+/u).filter(Boolean)){if(wildcard(word))(out.patterns??=[]).push({field:'text',value:word});else texts.push(word);}}
      else texts.push(term.value);continue;
    }
    const { op, value } = term;
    if(!term.quoted&&['text','from','to','cc','subject','body'].includes(op)&&wildcard(value)){(out.patterns??=[]).push({field:op as 'text'|'from'|'to'|'cc'|'subject'|'body',value});continue;}
    if(op==='in'&&!term.quoted&&value.toLowerCase()==='anywhere')continue;
    if(op==='in'&&all){out.inMailbox=resolveScope(value,all)?.id??value;}
    else if ((op === 'from' || op === 'to' || op === 'cc' || op === 'subject' || op === 'body') && out[op] === undefined) out[op] = value;
    else if (op === 'from-domain' && out.fromDomain === undefined) out.fromDomain = value;
    else if (op === 'text') texts.push(value);
    else if (op === 'has' && value === 'attachment') out.hasAttachment = !term.negated;
    else if (op === 'is' && (value === 'unread' || value === 'read')) out[value === 'unread' ? 'notKeyword' : 'hasKeyword'] = '$seen';
    else if (op === 'is' && value === 'flagged' && out.hasKeyword === undefined) out.hasKeyword = '$flagged';
    else if (op === 'is' && (value === 'followup' || value === 'finished')) out[value] = !term.negated;
    else return { text: input };
  }
  if (texts.length > 0) out.text = texts.join(' ');
  return out;
}

/** Shared lexer for cached-mail search; operators stay identical to the UI. */
export function tokenizeSearch(input:string):readonly Tok[]{return lex(input);}
