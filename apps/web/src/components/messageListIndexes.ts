import type { Email } from '../api/jmap-types.ts';
import { mentionsAny } from '../modules/mentions/metadata.ts';
import { threadKey, type ThreadVisualRow } from './threads.ts';

interface ThreadSummary {
  ids: string[];
  answered: boolean;
  forwarded: boolean;
  mentioned: boolean;
}

/** Thread heads select all loaded members, including rows hidden by expiry. */
export function indexThreadSummaries(messages: readonly Email[], ownAddresses: readonly string[]) {
  const summaries = new Map<string, ThreadSummary>();
  for (const message of messages) {
    const key = threadKey(message);
    let summary = summaries.get(key);
    if (!summary) {
      summary = { ids: [], answered: false, forwarded: false, mentioned: false };
      summaries.set(key, summary);
    }
    summary.ids.push(message.id);
    summary.answered ||= message.keywords?.['$answered'] === true;
    summary.forwarded ||= message.keywords?.['$forwarded'] === true;
    if (!summary.mentioned && message.mailwomanMentions?.length) {
      summary.mentioned = mentionsAny(message.mailwomanMentions, ownAddresses);
    }
  }
  return summaries;
}

export function rowId(row: ThreadVisualRow): string {
  return row.kind === 'head' ? `h:${row.key}` : `m:${row.email.id}`;
}

/** One ID per row shared by motion, keyboard navigation and the virtual window. */
export function indexVisualRows(rows: readonly ThreadVisualRow[]) {
  const positions = new Map<string, number>();
  const ids = new Array<string>(rows.length);
  for (let i = 0; i < rows.length; i++) {
    const id = rowId(rows[i]!);
    ids[i] = id;
    positions.set(id, i);
  }
  return { ids, positions };
}
