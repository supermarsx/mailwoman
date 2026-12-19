// Shared test harness for e7 component tests: a programmable fake JMAP client and
// a render-with-`AppContext` helper. Not a spec itself (excluded by the test
// glob); imported by the *.test.tsx files in this directory.

import { vi } from 'vitest';
import { render } from '@solidjs/testing-library';
import type { JSX } from 'solid-js';
import { AppContext } from '../state/context.ts';
import { createAppState, type AppState, type AppStateDeps } from '../state/store.ts';
import type { Client, Me } from '../api/client.ts';
import {
  CAP_MAIL,
  type Email,
  type Identity,
  type JmapRequest,
  type JmapResponse,
  type JmapSession,
  type Mailbox,
} from '../api/jmap-types.ts';

export const MAILBOXES: Mailbox[] = [
  { id: 'inbox', name: 'Inbox', parentId: null, role: 'inbox', sortOrder: 0, totalEmails: 0, unreadEmails: 0 },
  { id: 'archive', name: 'Archive', parentId: null, role: 'archive', sortOrder: 1, totalEmails: 0, unreadEmails: 0 },
  { id: 'trash', name: 'Trash', parentId: null, role: 'trash', sortOrder: 2, totalEmails: 0, unreadEmails: 0 },
];

const SESSION: JmapSession = {
  capabilities: {},
  accounts: { acct1: { name: 'T', isPersonal: true, isReadOnly: false, accountCapabilities: {} } },
  primaryAccounts: { [CAP_MAIL]: 'acct1' },
  username: 'me@example.org',
  apiUrl: '/a', downloadUrl: '/d', uploadUrl: '/u', eventSourceUrl: '/e', state: 's0',
};

export function mkEmail(id: string, over: Partial<Email> = {}): Email {
  return {
    id,
    mailboxIds: { inbox: true },
    from: [{ name: null, email: `${id}@example.org` }],
    to: [{ name: null, email: 'me@example.org' }],
    subject: `Subject ${id}`,
    receivedAt: '2026-01-01T00:00:00Z',
    preview: `preview ${id}`,
    keywords: { $seen: true },
    ...over,
  };
}

export interface HarnessOpts {
  emails?: Email[];
  identities?: Identity[];
  /** Replaces the default Inbox/Archive/Trash folder list. */
  mailboxes?: Mailbox[];
  /** V7 (e14b): inject transport doubles for the Assist/directory/Nextcloud slices
   *  so integration tests can exercise the enabled path without a live server. */
  deps?: AppStateDeps;
}

export function makeClient(opts: HarnessOpts = {}): Client {
  const emails = opts.emails ?? [];
  const identities = opts.identities ?? [];
  const mailboxes = opts.mailboxes ?? MAILBOXES;
  const jmap = vi.fn(async (body: JmapRequest): Promise<JmapResponse> => {
    const names = body.methodCalls.map((c) => c[0]);
    if (names.includes('Mailbox/get')) {
      return { methodResponses: [['Mailbox/get', { accountId: 'acct1', state: 's', list: mailboxes, notFound: [] }, 'c0']], sessionState: 's' };
    }
    if (names.includes('Identity/get')) {
      return { methodResponses: [['Identity/get', { accountId: 'acct1', state: 's', list: identities, notFound: [] }, 'i']], sessionState: 's' };
    }
    if (names.includes('Note/query')) {
      return {
        methodResponses: body.methodCalls.map(([name, args, id]): JmapResponse['methodResponses'][number] => [
          name, name === 'Note/get'
            ? { accountId: args.accountId, state: 's', list: [], notFound: [] }
            : { accountId: args.accountId, queryState: 's', position: 0, ids: [], total: 0 },
          id,
        ]),
        sessionState: 's',
      };
    }
    if (names.includes('EmailSubmission/query')) {
      return {
        methodResponses: [
          ['EmailSubmission/query', { accountId: 'acct1', ids: [] }, 'q'],
          ['EmailSubmission/get', { accountId: 'acct1', state: 's', list: [], notFound: [] }, 'g'],
        ],
        sessionState: 's',
      };
    }
    if (names.includes('EmailSubmission/set')) {
      return {
        methodResponses: [
          ['Email/set', { accountId: 'acct1', created: { draft: { id: 'draft1' } }, notCreated: null }, 'set'],
          ['EmailSubmission/set', { accountId: 'acct1', created: { send: { id: 'sub1' } }, notCreated: null }, 'submit'],
        ],
        sessionState: 's',
      };
    }
    if (names.includes('Email/get')) {
      // A real Email/query answer echoes its position and carries a queryState;
      // Select all (captureMatchingMessages, 0dfd1ae06) pages on until an empty page
      // and refuses an answer without them. No total: some specs need it unknown.
      const query = body.methodCalls.find((c) => c[0] === 'Email/query')?.[1];
      const position = typeof query?.['position'] === 'number' ? query['position'] : 0;
      return {
        methodResponses: [
          ['Email/query', { accountId: 'acct1', queryState: 's', position, ids: emails.slice(position).map((e) => e.id) }, 'q'],
          ['Email/get', { accountId: 'acct1', state: 's', list: emails, notFound: [] }, 'g'],
        ],
        sessionState: 's',
      };
    }
    if (names.includes('Email/query')) {
      // A lone query (Select all re-checks its snapshot with limit 0).
      const call = body.methodCalls.find((c) => c[0] === 'Email/query')!;
      const position = typeof call[1]['position'] === 'number' ? call[1]['position'] : 0;
      const limit = typeof call[1]['limit'] === 'number' ? call[1]['limit'] : emails.length;
      return { methodResponses: [['Email/query', { accountId: 'acct1', queryState: 's', position, ids: emails.slice(position, position + limit).map((e) => e.id) }, call[2]]], sessionState: 's' };
    }
    return { methodResponses: body.methodCalls.map((c) => [c[0], {}, c[2]] as JmapResponse['methodResponses'][number]), sessionState: 's' };
  });
  return {
    login: vi.fn(async (): Promise<Me> => ({ username: 'me@example.org', accountId: 'acct1',storageAuthority:'test-storage-authority-acct1' })),
    logout: vi.fn(async () => undefined),
    me: vi.fn(async (): Promise<Me> => ({ username: 'me@example.org', accountId: 'acct1',storageAuthority:'test-storage-authority-acct1' })),
    session: vi.fn(async () => SESSION),
    jmap,
    sanitize: vi.fn(async (h: string) => h),
    onNetwork: vi.fn(() => () => undefined),
  };
}

/** Render `ui` inside a live `AppState`; returns the RTL result plus the state. */
export function renderWithApp(ui: () => JSX.Element, opts: HarnessOpts = {}): {
  app: AppState;
  result: ReturnType<typeof render>;
} {
  let app!: AppState;
  // Auth listeners and account-scoped slices belong to the rendered fixture.
  // Creating the store before render leaves them without a Solid owner, so
  // later tests' account switches continue rebuilding already-unmounted stores.
  const result = render(() => {
    app = createAppState(makeClient(opts), opts.deps);
    return <AppContext.Provider value={app}>{ui()}</AppContext.Provider>;
  });
  return { app, result };
}
