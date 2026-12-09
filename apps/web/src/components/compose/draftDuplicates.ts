import {isTrackedDraftId} from './drafts-store.ts';

// Finding drafts that are the same message saved more than once (t131).
//
// Rule (user decision 2026-12-07): only older drafts that have no tracking id,
// are identical, and have no recipients at all are treated as duplicates. A
// draft with any To, Cc or Bcc is never grouped, and neither is a draft that
// has a tracking id (two saved copies are the same on purpose). Nothing is
// moved from here: the caller asks the user first.

/** The parts of a draft that make up "the same message". */
export interface DuplicateContent {
  to: string;
  cc?: string;
  bcc?: string;
  subject: string;
  bodyFormat?: 'plain' | 'html';
  bodyHtml: string;
  bodyText: string;
  identityId?: string;
  fromOverride?: string;
  replyTo?: string;
  messageOptions?: string;
  importance?: string;
  tagIds?: string[];
  inReplyTo?: string[];
  references?: string[];
  attachments?: ReadonlyArray<{name: string; blobId: string; size: number; contentType?: string | null}>;
  inline?: ReadonlyArray<{blobId?: string; cid?: string; name?: string; size?: number}>;
}

export interface DuplicateCandidate {
  id: string;
  savedAt: number;
  /** The copy is tied to a saved draft (the account's Drafts folder holds it). */
  tied: boolean;
  /** Absent when only a summary is known: the row is then never grouped. */
  content?: DuplicateContent;
}

export interface DuplicateGroup {
  /** The copy that stays: tied to a saved draft, else the newest. */
  keep: string;
  /** The other copies, to move to Trash once the user agrees. */
  move: string[];
}

const blank = (value: string | undefined): boolean => (value ?? '').trim() === '';

function fingerprint(c: DuplicateContent): string {
  return JSON.stringify([
    c.subject, c.bodyFormat ?? 'html', c.bodyHtml.trim(), c.bodyText.trim(),
    c.identityId ?? '', c.fromOverride ?? '', c.replyTo ?? '', c.messageOptions ?? '', c.importance ?? 'normal',
    [...(c.tagIds ?? [])].sort(), c.inReplyTo ?? [], c.references ?? [],
    (c.attachments ?? []).map(a => [a.name, a.blobId, a.size, a.contentType ?? '']),
    (c.inline ?? []).map(i => [i.blobId ?? '', i.cid ?? '', i.name ?? '', i.size ?? 0]),
  ]);
}

/** Groups of identical, recipient-less drafts without a tracking id. */
export function findDuplicateDrafts(rows: readonly DuplicateCandidate[]): DuplicateGroup[] {
  const byContent = new Map<string, DuplicateCandidate[]>();
  for (const row of rows) {
    const c = row.content;
    if (!c || isTrackedDraftId(row.id)) continue;
    if (!blank(c.to) || !blank(c.cc) || !blank(c.bcc)) continue;
    const key = fingerprint(c);
    const list = byContent.get(key);
    if (list) list.push(row); else byContent.set(key, [row]);
  }
  const groups: DuplicateGroup[] = [];
  for (const list of byContent.values()) {
    if (list.length < 2) continue;
    // Tied to a saved draft first, then newest, then the smallest id so the choice is stable.
    const ordered = [...list].sort((a, b) =>
      Number(b.tied) - Number(a.tied) || b.savedAt - a.savedAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    groups.push({keep: ordered[0]!.id, move: ordered.slice(1).map(r => r.id).sort()});
  }
  return groups.sort((a, b) => (a.keep < b.keep ? -1 : a.keep > b.keep ? 1 : 0));
}

/** One key for a set of groups, independent of row order. */
export function duplicateSetKey(groups: readonly DuplicateGroup[]): string {
  return groups.map(g => `${g.keep}>${[...g.move].sort().join(',')}`).sort().join(';');
}

// Where the choice lives: the plan asks for a per-account setting. The account
// preferences endpoint rejects unknown fields (deny_unknown_fields in
// mw-server prefs_routes/ui_preferences.rs), so a new field there needs a server
// change first (waiting on t131-e1 / a server owner). Until then the choice is
// kept per account in this browser. Only these two functions touch the storage.
const DECLINED_KEY = 'mw.compose.duplicates.declined.v1';
const DECLINED_MAX = 50;

function readDeclined(accountId: string): string[] {
  try {
    const raw = localStorage.getItem(`${DECLINED_KEY}:${accountId}`);
    const value: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

/** True when the user already declined to move exactly this set. */
export function declinedDuplicateSet(accountId: string, key: string): boolean {
  return key !== '' && readDeclined(accountId).includes(key);
}

/** Remember a declined set so the prompt does not come back for it. */
export function rememberDeclinedDuplicateSet(accountId: string, key: string): void {
  if (key === '') return;
  try {
    const next = [...readDeclined(accountId).filter(k => k !== key), key].slice(-DECLINED_MAX);
    localStorage.setItem(`${DECLINED_KEY}:${accountId}`, JSON.stringify(next));
  } catch {
    // Storage unavailable: the prompt may return in this session.
  }
}
