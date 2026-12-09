// A composer another module asks for (Contacts: "Send contact by email"). The
// mailbox shell owns the composer panes, so the request waits here, as module
// state, until the shell takes it. Same hand-over shape as `recalledDraft.ts`.

import { createSignal } from 'solid-js';
import type { ComposeInitial } from '../components/compose/reply.ts';

const MAX_PENDING_COMPOSERS = 32;
const [pending, setPending] = createSignal<ComposeInitial[]>([]);

/** The draft the shell should open in a new composer, if any. */
export const pendingCompose = (): ComposeInitial | null => pending()[0] ?? null;

/** Ask the shell to open this draft in a composer. */
export function requestCompose(draft: ComposeInitial): void {
  setPending(drafts => [...drafts.slice(-(MAX_PENDING_COMPOSERS - 1)), draft]);
}

/** Mark the request handled and return it. */
export function takePendingCompose(): ComposeInitial | null {
  const draft = pendingCompose();
  if (draft) setPending(drafts => drafts.slice(1));
  return draft;
}
