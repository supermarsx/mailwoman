import { fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
import { setImmediate as yieldToNode } from 'node:timers/promises';
import { createRoot } from 'solid-js';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Identity } from '../api/jmap-types.ts';
import { AppContext } from '../state/context.ts';
import { createAppState } from '../state/store.ts';
import { Compose } from './Compose.tsx';
import { ThemedSelects } from './ThemedSelects.tsx';
import { installPointerEvent } from './accounts/pointerEventPolyfill.test-util.ts';
import { makeClient } from './appHarness.tsx';
import { clearDrafts, flushDrafts } from './compose/drafts-store.ts';
import { chooseComposeFormat } from './compose/nativeHtmlTestHarness.ts';
import { allowSendChecks } from './compose/sendChecksTestSettings.ts';

const disposers: (() => void)[] = [];
installPointerEvent();

beforeEach(async () => {
  clearDrafts();
  await flushDrafts();
  await allowSendChecks({'mail.showFrom':{value:true,source:'user',locked:false}});
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', {status:404})));
});
afterEach(async () => {
  for (const dispose of disposers.splice(0)) dispose();
  vi.unstubAllGlobals();
  await yieldToNode();
});

function profile(id: string, name: string, email: string, signatureText: string, extra: Partial<Identity> = {}): Identity {
  return {
    id, name, email, signatureText, submissionIdentityId:'provider-sender',
    signatureHtml:null, signatureFormat:'plain', replyTo:null, sentMailboxId:null,
    ...extra,
  };
}

it('opens the themed From menu on the first press with one saved identity', async () => {
  const sender = profile('profile-primary', 'Personal', 'me@example.org', '', {isDefault:true});
  const app = createRoot(dispose => {
    disposers.push(dispose);
    return createAppState(makeClient({identities:[sender]}));
  });
  await app.login({username:'me@example.org', password:'p'});
  await app.loadIdentities();
  render(() => <AppContext.Provider value={app}>
    <Compose onClose={() => {}} />
    <ThemedSelects />
  </AppContext.Provider>);

  const picker = await screen.findByRole('combobox', {name:'From'});
  expect(picker).toHaveValue(sender.id);
  fireEvent.pointerDown(picker, {button:0});
  expect(await screen.findByRole('menuitemradio', {name:/Personal.*me@example.org/})).toHaveAttribute('aria-checked', 'true');
  fireEvent.click(screen.getByRole('menuitemradio', {name:/Another authorized address/}));
  expect(screen.getByRole('combobox', {name:'From'})).toBe(picker);
  expect(picker).toHaveValue('__custom_from__');
  expect(screen.getByLabelText(/^From address for this message/)).toBeVisible();
}, 20_000);

it('preserves the selected saved sender profile and its signature across provider-linked identity refreshes', async () => {
  const primary = profile('profile-primary', 'Primary profile', 'me@example.org', 'PRIMARY SIGNATURE', {isDefault:true});
  const alternate = profile('profile-alternate', 'Alternate profile', 'me@example.org', 'ALTERNATE SIGNATURE', {variantOf:primary.id});
  const alias = profile('profile-alias', 'Service alias', 'service@example.org', 'SERVICE SIGNATURE');
  const identities = [primary, alternate, alias];
  const client = makeClient({identities});
  const jmap = vi.mocked(client.jmap).getMockImplementation()!;
  vi.mocked(client.jmap).mockImplementation(async (...args) => structuredClone(await jmap(...args)));
  const app = createRoot(dispose => {
    disposers.push(dispose);
    return createAppState(client);
  });
  await app.login({username:'me@example.org', password:'p'});
  await app.loadIdentities();
  render(() => <AppContext.Provider value={app}><Compose onClose={() => {}} /></AppContext.Provider>);
  await chooseComposeFormat('plain');

  const picker = await screen.findByRole<HTMLSelectElement>('combobox', {name:'From'});
  const body = screen.getByLabelText<HTMLTextAreaElement>('Body');
  const options = Array.from(picker.options).filter(option => option.value.startsWith('profile-'));
  expect(options.map(option => option.value)).toEqual([primary.id, alternate.id, alias.id]);
  expect(options[0]).toHaveTextContent('me@example.org');
  expect(options[1]).toHaveTextContent('me@example.org');
  expect(options[2]).toHaveTextContent('service@example.org');
  expect(picker).toHaveValue(primary.id);
  await waitFor(() => expect(body.value).toContain('PRIMARY SIGNATURE'));

  fireEvent.change(picker, {target:{value:alternate.id}});
  await waitFor(() => expect(body.value).toContain('ALTERNATE SIGNATURE'));
  expect(body.value).not.toContain('PRIMARY SIGNATURE');
  identities.splice(0, identities.length, alias, primary, {...alternate, name:'Renamed alternate profile'});
  await app.loadIdentities({strict:true});
  await waitFor(() => expect(picker.selectedOptions[0]).toHaveTextContent('Renamed alternate profile'));
  expect(picker).toHaveValue(alternate.id);
  expect(body.value).toContain('ALTERNATE SIGNATURE');

  fireEvent.change(picker, {target:{value:alias.id}});
  await waitFor(() => expect(body.value).toContain('SERVICE SIGNATURE'));
  expect(body.value).not.toContain('ALTERNATE SIGNATURE');
  identities.splice(0, identities.length, primary, {...alias, name:'Renamed service alias'}, {...alternate});
  await app.loadIdentities({strict:true});
  await waitFor(() => expect(picker.selectedOptions[0]).toHaveTextContent('Renamed service alias'));
  expect(picker).toHaveValue(alias.id);
  expect(body.value).toContain('SERVICE SIGNATURE');
}, 20_000);
