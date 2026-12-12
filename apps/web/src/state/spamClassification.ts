import type { Email, Mailbox } from '../api/jmap-types.ts';

export function isSpamMessage(email: Email, mailboxes: readonly Mailbox[]): boolean {
  return spamClassification(email.keywords).junk
    || mailboxes.some(box => box.role === 'junk' && email.mailboxIds[box.id] === true);
}

export function spamRecoveryInbox(mailboxes: readonly Mailbox[]): Mailbox | undefined {
  return mailboxes.find(box => box.role === 'inbox' && box.myRights?.mayAddItems !== false);
}

export interface SpamClassification {
  junk: boolean;
  notJunk: boolean;
  aliases?: readonly string[];
}

export const NOT_SPAM: SpamClassification = { junk: false, notJunk: true };

export function spamClassification(keywords: Email['keywords'] | undefined): SpamClassification {
  const active = Object.keys(keywords ?? {}).filter(key => keywords?.[key] === true);
  const aliases = active.filter(key => key !== key.toLowerCase() && isSpamKeyword(key));
  return {
    junk: active.some(key => key.toLowerCase() === '$junk'),
    notJunk: active.some(key => key.toLowerCase() === '$notjunk'),
    ...(aliases.length ? { aliases } : {}),
  };
}

function isSpamKeyword(key: string): boolean {
  const lower = key.toLowerCase();
  return lower === '$junk' || lower === '$notjunk';
}

export function spamKeywordPatch(classification: SpamClassification | undefined, previous?: SpamClassification): Record<string, true | null> {
  if (!classification) return {};
  const patch: Record<string, true | null> = {
    'keywords/$junk': classification.junk ? true : null,
    'keywords/$notjunk': classification.notJunk ? true : null,
  };
  for (const key of previous?.aliases ?? []) if (isSpamKeyword(key)) patch[`keywords/${key}`] = null;
  return patch;
}

export function classifyKeywords(keywords: Email['keywords'], classification: SpamClassification): NonNullable<Email['keywords']> {
  const updated = { ...keywords };
  for (const key of Object.keys(updated)) if (isSpamKeyword(key)) delete updated[key];
  if (classification.junk) updated['$junk'] = true;
  if (classification.notJunk) updated['$notjunk'] = true;
  return updated;
}
