// V7 (e14b) integration: the Assist chat panel + semantic-search toggle are wired
// into the mailbox, gated on the Assist gateway. A Disabled gateway renders NOTHING
// (the mailbox is unchanged); an enabled one surfaces both.

import { describe, it, expect, beforeEach } from 'vitest';
import { screen } from '@solidjs/testing-library';
import { MailboxScreen } from './Mailbox.tsx';
import { renderWithApp } from '../components/appHarness.tsx';
import { AssistService } from '../modules/assist/index.ts';

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
}

function enabledAssist(): AssistService {
  return new AssistService(async (input: string) => {
    if (input.includes('/api/assist/config')) {
      return json({
        availability: 'enabled',
        capabilities: ['assistant', 'search-semantic'],
        endpoint_host: 'assist.local',
        include_e2ee: false,
        include_attachments: false,
      });
    }
    return json({});
  });
}

describe('Mailbox Assist wiring', () => {
  beforeEach(() => localStorage.clear());

  // 0dfd1ae06 moved the assistant chat out of the mailbox into its own Assistant
  // view (modules/assist/AssistantModule); the mailbox keeps the semantic-search toggle.
  it('surfaces the semantic-search toggle when enabled and keeps the chat out of the mailbox', async () => {
    const { app } = renderWithApp(() => <MailboxScreen />, { deps: { assistService: enabledAssist() } });
    await app.login({ username: 'me@example.org', password: 'p' });
    await app.assist.loadConfig();

    expect(await screen.findByText('Semantic search')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'AI assistant' })).toBeNull();
  });

  it('renders no Assist affordances when the gateway is disabled', async () => {
    const { app } = renderWithApp(() => <MailboxScreen />);
    await app.login({ username: 'me@example.org', password: 'p' });

    expect(screen.queryByRole('region', { name: 'AI assistant' })).toBeNull();
    expect(screen.queryByText('Semantic search')).toBeNull();
  });
});

// The 'Mailbox Assist chat context' case was removed: 0dfd1ae06 took the chat panel
// (and the open-message context it sent) out of the mailbox.
