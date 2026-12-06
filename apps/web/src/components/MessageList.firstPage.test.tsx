// t120: the list goes back to its first row whenever a new first page is shown,
// also when the rows came from memory and the loading state was never shown;
// a refresh of the folder that is open leaves the scroll position alone.
import {createEffect, createRoot} from 'solid-js';
import {afterEach, beforeEach, expect, it} from 'vitest';
import {screen} from '@solidjs/testing-library';
import {MessageList} from './MessageList.tsx';
import {mkEmail, renderWithApp} from './appHarness.tsx';
import {clearSettings, loadSettings, type Fetcher} from '../api/settings.ts';

const emails = () => Array.from({length: 40}, (_, i) => mkEmail(`m${i}`, {subject: `Message ${i}`}));
beforeEach(async () => {
  localStorage.clear();
  await loadSettings({refresh: true, fetcher: (async () => new Response(JSON.stringify({settings: {}}), {headers: {'content-type': 'application/json'}})) as Fetcher});
});
afterEach(() => clearSettings());

it('resets the scroll position on a first page shown from memory, and keeps it on a refresh in place', async () => {
  const {app, result} = renderWithApp(() => <MessageList/>, {emails: emails()});
  await app.login({username: 'me@example.org', password: 'p'});
  await screen.findByText('Message 0');
  const scroller = result.container.querySelector('.list__scroll') as HTMLElement;
  const folder = app.selectedMailboxId()!;

  // The folder is opened again: its rows are in memory, the loading state is never shown.
  scroller.scrollTop = 900;
  const epoch = app.firstPageEpoch();
  const loading: boolean[] = [];
  const stop = createRoot((dispose) => { createEffect(() => { loading.push(app.listLoading()); }); return dispose; });
  loading.length = 0;
  const opening = app.selectMailbox(folder);
  expect(app.firstPageEpoch()).toBe(epoch + 1);
  expect(scroller.scrollTop).toBe(0);
  await opening;
  stop();
  expect(loading).not.toContain(true);
  expect(scroller.scrollTop).toBe(0);

  // The folder that is open is refreshed in place: not a new first page.
  scroller.scrollTop = 900;
  await app.refreshCurrentMailbox();
  expect(app.firstPageEpoch()).toBe(epoch + 1);
  expect(scroller.scrollTop).toBe(900);
});
