// Capture the real Assistant UI with a deterministic answer and no AI provider.
export async function installAssistantFixture(context, base) {
  const origin = new URL(base).origin;
  const routeFor = path => url => url.origin === origin && url.pathname === path;
  const config = {
    availability: 'enabled',
    capabilities: ['assistant', 'draft', 'grammar', 'translate'],
    endpoint_host: 'assistant.example.test',
    include_e2ee: false,
    include_attachments: false,
  };
  const withSettings = body => {
    body.settings ??= {};
    for (const [key, value] of Object.entries({
      'assistant.enabled': true,
      'assistant.allowSearch': true,
      'assistant.includeMessageContext': false,
      'assistant.agentMode': false,
      'assistant.agentGoals': false,
      'assistant.streaming': false,
      'assistant.skipConfirmations': false,
      'realtime.actions.preferWebSocket': false,
    })) {
      body.settings[key] = { value, source: 'user', locked: false };
    }
    return body;
  };
  await context.route(routeFor('/api/assist/config'), route => route.fulfill({ json: config }));
  await context.route(routeFor('/api/bootstrap'), async route => {
    const response = await route.fetch();
    const json = await response.json();
    if (json.sections) {
      json.sections.assistConfig = { status: 200, body: config };
      if (json.sections.settings?.status === 200) withSettings(json.sections.settings.body);
    }
    return route.fulfill({ response, json });
  });
  await context.route(routeFor('/api/settings'), async route => {
    if (route.request().method() !== 'GET') return route.continue();
    const response = await route.fetch();
    return route.fulfill({ response, json: withSettings(await response.json()) });
  });
  await context.route(routeFor('/api/assist/invoke'), route => route.fulfill({ json: {
    text: 'I can look for the spring catalogue print proof by subject. Review the search before opening the results.',
    disclosure: { endpoint_host: 'assistant.example.test', sent: [], withheld: [] },
    actions: [{
      id: 'demo-search',
      tool: 'mail.search',
      summary: 'Find the spring catalogue print proof',
      would_send: false,
      arguments: { query: 'subject:"Spring catalogue"' },
    }],
  } }));
}
