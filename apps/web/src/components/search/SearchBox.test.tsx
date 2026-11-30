import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@solidjs/testing-library';
import { renderWithApp, mkEmail } from '../appHarness.tsx';
import { SearchBox } from './SearchBox.tsx';
import { relatedSearchActions } from './ReaderSearchMenu.tsx';
import type { AppState } from '../../state/store.ts';
import { clearSettings, loadSettings } from '../../api/settings.ts';
import {loadFeatures,clearFeatures} from '../../state/features.ts';
import {t} from '../../i18n';

afterEach(() => { vi.useRealTimers(); clearSettings();clearFeatures(); });

async function setup(defaultScope: 'current' | 'all' = 'all'): Promise<{ app: AppState; input: HTMLInputElement }> {
  const { app } = renderWithApp(() => <SearchBox />, { emails: [mkEmail('a', { subject: 'Hello' })] });
  await app.login({ username: 'me@example.org', password: 'p' });
  await waitFor(() => expect(app.mailboxes().length).toBeGreaterThan(0));
  await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{'mail.search.defaultScope':{value:defaultScope,source:'global',locked:false}}}))});
  const input = screen.getByRole('searchbox', { name: 'Search mail' }) as HTMLInputElement;
  return { app, input };
}

const bar = (): HTMLElement => screen.getByRole('toolbar', { name: 'Search filters' });
const submit = (input: HTMLInputElement, text: string): void => {
  fireEvent.input(input, { target: { value: text } });
  fireEvent.submit(input.closest('form')!);
};

describe('normal search default scope', () => {
  it('keeps basic current-folder searches available without advanced operators while retaining typed operator policy',async()=>{
    const {app,input}=await setup('current');
    await loadFeatures({refresh:true,fetcher:async()=>new Response(JSON.stringify({features:{'search.operators':{enabled:false}}}))});
    const search=vi.spyOn(app,'searchMessages');submit(input,'hello');
    await waitFor(()=>expect(search).toHaveBeenCalledWith('hello in:Inbox',{semantic:false,scopeMailboxId:'inbox',baseQuery:'hello'}));
    submit(input,'from:alice');await waitFor(()=>expect(search).toHaveBeenCalledWith('from:alice in:Inbox',{semantic:false,scopeMailboxId:'inbox',baseQuery:'from:alice'}));
  });
  it('offers follow-up, finished and mentions-me filters through the guided controls and canonical chips', async () => {
    const {app,input}=await setup('current');fireEvent.click(screen.getByRole('button',{name:'Filters'}));
    const guided=await screen.findByRole('region',{name:'Guided search'});
    expect(within(bar()).getByRole('button',{name:/Folder: Inbox/})).toBeInTheDocument();expect(app.searchActive()).toBe(false);
    fireEvent.click(within(guided).getByRole('checkbox',{name:'Marked for follow-up'}));
    await waitFor(()=>expect(app.search()).toBe('in:Inbox is:followup'));
    fireEvent.click(within(guided).getByRole('checkbox',{name:'Finished'}));
    await waitFor(()=>expect(app.search().split(' ').sort()).toEqual(['in:Inbox','is:followup','is:finished'].sort()));
    fireEvent.click(within(guided).getByRole('checkbox',{name:'Mentions me'}));
    await waitFor(()=>expect(app.search().split(' ').sort()).toEqual(['in:Inbox','is:followup','is:finished','mentions:me'].sort()));
    expect(within(bar()).getByRole('button',{name:'Mentions me'})).toBeInTheDocument();
    fireEvent.click(within(bar()).getByRole('button',{name:'Marked for follow-up'}));
    await waitFor(()=>expect(input.value).toBe('-is:followup is:finished mentions:me'));
    expect(within(bar()).getByRole('button',{name:'Not marked for follow-up'})).toBeInTheDocument();
  });
  it('starts in the current folder and follows folder navigation for the next search', async () => {
    const {app,input} = await setup('current');const search=vi.spyOn(app,'searchMessages'); submit(input,'hello');
    await waitFor(()=>expect(app.search()).toBe('hello in:Inbox'));
    expect(search).toHaveBeenCalledWith('hello in:Inbox',{semantic:false,scopeMailboxId:'inbox',baseQuery:'hello'});
    expect(within(bar()).getByRole('button',{name:/Folder: Inbox/})).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Clear'})); await app.selectMailbox('archive'); submit(input,'invoice');
    await waitFor(()=>expect(app.search()).toBe('invoice in:Archive'));
  });
  it('keeps an explicit All folders choice through refinements even under a locked current-folder default', async () => {
    const {app,input} = await setup('current'); submit(input,'hello');
    fireEvent.click(await waitFor(()=>within(bar()).getByRole('button',{name:/Folder: Inbox/})));
    const dialog=await screen.findByRole('dialog'); fireEvent.change(within(dialog).getByRole('combobox'),{target:{value:''}});fireEvent.click(within(dialog).getByRole('button',{name:'Apply'}));
    await waitFor(()=>expect(app.search()).toBe('hello'));
    await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{'mail.search.defaultScope':{value:'current',source:'global',locked:true}}}))});
    submit(input,'hello subject:invoice'); await waitFor(()=>expect(app.search()).toBe('hello subject:invoice'));
    fireEvent.click(screen.getByRole('button',{name:'Clear'})); submit(input,'new search');await waitFor(()=>expect(app.search()).toBe('new search in:Inbox'));
  });
  it('preserves a typed scope and searches initiated elsewhere', async () => {
    const {app,input}=await setup('current');submit(input,'hello in:Archive');await waitFor(()=>expect(app.search()).toBe('hello in:Archive'));
    await app.searchMessages('subject:saved');await waitFor(()=>expect(input.value).toBe('subject:saved'));
    submit(input,'subject:saved from:alice');await waitFor(()=>expect(app.search()).toBe('subject:saved from:alice'));
  });
});

describe('SearchBox (t88)', () => {
  it('searches the latest typed query after a short pause without submitting', async () => {
    const {app,input}=await setup();
    const search=vi.spyOn(app,'searchMessages');
    vi.useFakeTimers();
    fireEvent.input(input,{target:{value:'he'}});
    await vi.advanceTimersByTimeAsync(150);
    fireEvent.input(input,{target:{value:'hello'}});
    await vi.advanceTimersByTimeAsync(249);
    expect(search).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(search).toHaveBeenCalledTimes(1);
    expect(search).toHaveBeenCalledWith('hello',{semantic:false});
    expect(app.search()).toBe('hello');
  });

  it('submits immediately once and cancels queued typing when cleared', async () => {
    const {app,input}=await setup();
    const search=vi.spyOn(app,'searchMessages');
    vi.useFakeTimers();
    submit(input,'hello');
    expect(search).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(400);
    expect(search).toHaveBeenCalledTimes(1);
    fireEvent.input(input,{target:{value:'later'}});
    fireEvent.keyDown(input,{key:'Escape'});
    await vi.advanceTimersByTimeAsync(400);
    expect(search).toHaveBeenCalledTimes(1);
    expect(input.value).toBe('');
    expect(app.searchActive()).toBe(false);
  });

  it('waits for composed text and never searches an unfinished IME sequence', async () => {
    const {app,input}=await setup();
    const search=vi.spyOn(app,'searchMessages');
    vi.useFakeTimers();
    fireEvent.compositionStart(input);
    fireEvent.input(input,{target:{value:'東'}});
    fireEvent.submit(input.closest('form')!);
    await vi.advanceTimersByTimeAsync(400);
    expect(search).not.toHaveBeenCalled();
    fireEvent.compositionEnd(input,{target:{value:'東京'}});
    await vi.advanceTimersByTimeAsync(250);
    expect(search).toHaveBeenCalledTimes(1);
    expect(search).toHaveBeenCalledWith('東京',{semantic:false});
  });

  it('cancels a typed query when a folder navigation or external search supersedes it', async () => {
    const {app,input}=await setup();
    const search=vi.spyOn(app,'searchMessages');
    vi.useFakeTimers();
    fireEvent.input(input,{target:{value:'old mailbox query'}});
    await app.selectMailbox('archive');
    await vi.advanceTimersByTimeAsync(400);
    expect(search).not.toHaveBeenCalled();
    fireEvent.input(input,{target:{value:'old typed query'}});
    await app.searchMessageField('from','alice@example.org');
    await vi.advanceTimersByTimeAsync(400);
    expect(input.value).toBe('from:"alice@example.org"');
    expect(search).not.toHaveBeenCalled();
  });

  it('opens guided filters before searching and applies a friendly field through the existing editor', async () => {
    const {app,input}=await setup();
    const toggle=await screen.findByRole('button',{name:'Filters'});
    expect(toggle.textContent).toBe('');
    expect(toggle.querySelector('[data-icon=filter]')).not.toBeNull();
    expect(toggle).toHaveAttribute('aria-expanded','false');
    fireEvent.click(toggle);
    const guided=await screen.findByRole('region',{name:'Guided search'});
    expect(app.searchActive()).toBe(false);
    const from=within(guided).getByRole('button',{name:'From'});
    fireEvent.click(from);
    const editor=await screen.findByRole('dialog',{name:'Edit filter: From'});
    fireEvent.input(within(editor).getByRole('textbox'),{target:{value:'Alice Example'}});
    fireEvent.click(within(editor).getByRole('button',{name:'Apply'}));
    await waitFor(()=>expect(input.value).toBe('from:"Alice Example"'));
    expect(app.search()).toBe(input.value);
    await waitFor(()=>expect(document.activeElement).toBe(from));
    fireEvent.click(within(guided).getByRole('checkbox',{name:'Has attachment'}));
    await waitFor(()=>expect(input.value).toBe('from:"Alice Example" has:attachment'));
    expect(screen.getAllByRole('toolbar',{name:'Search filters'})).toHaveLength(1);
  });

  it('keeps the Trash choice in the canonical query and closes guidance with Escape without clearing it', async () => {
    const {app,input}=await setup();
    submit(input,'invoice -from:spam@example.org');
    const toggle=await screen.findByRole('button',{name:'Filters'});
    fireEvent.click(toggle);
    const guided=await screen.findByRole('region',{name:'Guided search'});
    const trash=within(guided).getByRole('checkbox',{name:'Include Trash'});
    expect(trash).not.toBeChecked();
    fireEvent.click(trash);
    await waitFor(()=>expect(input.value).toBe('invoice -from:spam@example.org include:trash'));
    expect(app.search()).toBe(input.value);
    expect(within(bar()).queryByRole('button',{name:/Filter: include:trash/})).toBeNull();
    fireEvent.input(input,{target:{value:'subject:hello include:trash'}});
    expect(trash).toBeChecked();
    fireEvent.keyDown(trash,{key:'Escape'});
    expect(screen.queryByRole('region',{name:'Guided search'})).toBeNull();
    expect(toggle).toHaveAttribute('aria-expanded','false');
    expect(document.activeElement).toBe(toggle);
    expect(input.value).toBe('subject:hello include:trash');
    fireEvent.click(within(bar()).getByRole('checkbox',{name:'Include Trash'}));
    await waitFor(()=>expect(input.value).toBe('subject:hello'));
    fireEvent.input(input,{target:{value:'in:trash subject:hello'}});
    expect(within(bar()).getByRole('checkbox',{name:'Include Trash'})).toBeDisabled();
  });

  it('icon buttons: a magnifier submits, × clears; both have names and tooltips', async () => {
    const { app, input } = await setup();
    expect(screen.queryByRole('button', { name: 'Search' })).toBeNull();
    fireEvent.input(input, { target: { value: 'from:x' } });
    const go = screen.getByRole('button', { name: 'Search' });
    expect(go).toHaveAttribute('title', expect.stringContaining('Enter'));
    expect(go.querySelector('svg')).not.toBeNull();
    expect(go.textContent?.trim()).toBe('');
    fireEvent.click(go);
    await waitFor(() => expect(app.searchActive()).toBe(true));
    expect(screen.queryByRole('button',{name:'Search'})).toBeNull();
    const clear = screen.getByRole('button', { name: 'Clear' });
    await waitFor(() => expect(clear).toHaveAttribute('title', expect.stringContaining('Esc')));
    fireEvent.click(clear);
    await waitFor(() => expect(app.searchActive()).toBe(false));
    expect(input.value).toBe('');
    expect(screen.queryByRole('toolbar', { name: 'Search filters' })).toBeNull();
  });

  it('expands the search field while focused and restores only relevant controls on blur', async () => {
    const {app,input}=await setup();
    const search=vi.spyOn(app,'searchMessages');
    vi.useFakeTimers();
    input.focus();
    expect(input).toHaveFocus();
    expect(screen.queryByRole('button',{name:'Filters'})).toBeNull();
    fireEvent.input(input,{target:{value:'unsubmitted'}});
    expect(screen.queryByRole('button',{name:'Search'})).toBeNull();
    input.blur();
    expect(screen.getByRole('button',{name:'Search'})).toBeVisible();
    await vi.advanceTimersByTimeAsync(250);
    expect(search).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button',{name:'Search'})).toBeNull();
    expect(screen.getByRole('toolbar',{name:'Search filters'})).toBeVisible();
    input.focus();
    expect(screen.queryByRole('toolbar',{name:'Search filters'})).toBeNull();
    input.blur();
    expect(screen.getByRole('button',{name:'Filters'})).toBeVisible();
  });

  it('shows the parsed query as chips, follows typing, and Esc clears', async () => {
    const { app, input } = await setup();
    submit(input, 'from:x subject:y');
    await waitFor(() => expect(within(bar()).getByRole('button', { name: /^From: x$/ })).toBeInTheDocument());
    expect(within(bar()).getByRole('button', { name: /^Subject: y$/ })).toBeInTheDocument();
    expect(within(bar()).getByRole('button', { name: /Folder: All folders/ })).toBeInTheDocument();
    // Typing operators updates the chips before the search runs.
    fireEvent.input(input, { target: { value: 'from:x subject:y has:attachment' } });
    await waitFor(() => expect(within(bar()).getByRole('button', { name: /^Has attachment$/ })).toBeInTheDocument());
    fireEvent.keyDown(input, { key: 'Escape' });
    await waitFor(() => expect(app.searchActive()).toBe(false));
    expect(input.value).toBe('');
  });

  it('editing a chip rewrites the input with canonical syntax and searches', async () => {
    const { app, input } = await setup();
    submit(input, 'from:x subject:y');
    const from = await waitFor(() => within(bar()).getByRole('button', { name: /^From: x$/ }));
    fireEvent.click(from);
    const dialog = await screen.findByRole('dialog');
    const field = within(dialog).getByRole('textbox') as HTMLInputElement;
    expect(field.value).toBe('x');
    fireEvent.input(field, { target: { value: 'Ann "A" Lee' } });
    fireEvent.click(within(dialog).getByRole('checkbox', { name: 'Exclude matches' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(input.value).toBe('-from:"Ann \\"A\\" Lee" subject:y'));
    expect(app.search()).toBe(input.value);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(within(bar()).getByRole('button', { name: /^From: not Ann "A" Lee$/ })).toBeInTheDocument();
  });

  it('toggles and removes chips, and removing the last one restores the folder', async () => {
    const { app, input } = await setup();
    submit(input, 'has:attachment subject:y');
    const has = await waitFor(() => within(bar()).getByRole('button', { name: /^Has attachment$/ }));
    fireEvent.click(has);
    await waitFor(() => expect(input.value).toBe('-has:attachment subject:y'));
    await waitFor(() => expect(within(bar()).getByRole('button', { name: /^No attachment$/ })).toBeInTheDocument());
    fireEvent.click(within(bar()).getByRole('button', { name: 'Remove filter: No attachment' }));
    await waitFor(() => expect(input.value).toBe('subject:y'));
    // Focus stays in the row (the next chip's remove button).
    await waitFor(() => expect(document.activeElement).toBe(within(bar()).getByRole('button', { name: 'Remove filter: Subject: y' })));
    fireEvent.click(within(bar()).getByRole('button', { name: 'Remove filter: Subject: y' }));
    await waitFor(() => expect(app.searchActive()).toBe(false));
    expect(input.value).toBe('');
  });

  it('adds filters from the menu and sets the folder scope', async () => {
    const { app, input } = await setup();
    submit(input, 'invoice');
    const add = await waitFor(() => within(bar()).getByRole('button', { name: /Add filter/ }));
    fireEvent.click(add);
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Unread' }));
    await waitFor(() => expect(input.value).toBe('invoice is:unread'));
    fireEvent.click(within(bar()).getByRole('button', { name: /Add filter/ }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Date' }));
    const dialog = await screen.findByRole('dialog');
    const [after] = within(dialog).getAllByLabelText(/After/) as HTMLInputElement[];
    fireEvent.input(after!, { target: { value: '2026-01-01' } });
    fireEvent.submit(dialog.querySelector('form')!);
    await waitFor(() => expect(input.value).toBe('invoice is:unread after:2026-01-01'));
    fireEvent.click(within(bar()).getByRole('button', { name: /Folder: All folders/ }));
    const scope = await screen.findByRole('dialog');
    fireEvent.change(within(scope).getByRole('combobox'), { target: { value: 'archive' } });
    fireEvent.click(within(scope).getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(input.value).toBe('invoice is:unread after:2026-01-01 in:Archive'));
    expect(within(bar()).getByRole('button', { name: /Folder: Archive/ })).toBeInTheDocument();
    expect(app.search()).toBe(input.value);
  });

  it('a search started elsewhere lands in the input and its chips', async () => {
    const { app, input } = await setup();
    await app.searchMessageField('from', 'sender@example.org');
    await waitFor(() => expect(input.value).toBe('from:"sender@example.org"'));
    await waitFor(() => expect(within(bar()).getByRole('button', { name: /^From: sender@example.org$/ })).toBeInTheDocument());
    await app.searchMessageField('subject', 'Hello there');
    await waitFor(() => expect(input.value).toBe('from:"sender@example.org" subject:"Hello there"'));
  });

  it('Esc in a chip editor closes it without clearing the search', async () => {
    const { app, input } = await setup();
    submit(input, 'subject:y');
    fireEvent.click(await waitFor(() => within(bar()).getByRole('button', { name: /^Subject: y$/ })));
    const dialog = await screen.findByRole('dialog');
    fireEvent.keyDown(within(dialog).getByRole('textbox'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(app.searchActive()).toBe(true);
    expect(input.value).toBe('subject:y');
  });
});

describe('related search actions (t88)', () => {
  it('offers sender, subject and folder for a message', () => {
    const email = mkEmail('a', { subject: 'Hi', from: [{ name: 'A', email: 'a@example.org' }], mailboxIds: { inbox: true } });
    const runs: string[] = [];
    const rows = relatedSearchActions(email, ['inbox'], (field, value) => runs.push(`${field}=${value}`));
    expect(rows.map((r) => r.id)).toEqual(['search:from', 'search:subject', 'search:in']);
    rows.forEach((r) => void r.run());
    expect(runs).toEqual(['from=a@example.org', 'subject=Hi', 'in=inbox']);
    expect(relatedSearchActions({ ...email, subject: '' }, [], () => undefined).map((r) => r.id)).toEqual(['search:from']);
  });
});


it('includes exact sender-domain in related searches only when supported',()=>{
 const email=mkEmail('domain',{from:[{name:'A',email:'a@EXAMPLE.org'}]});const run=vi.fn();
 expect(relatedSearchActions(email,['inbox'],run).some(row=>row.id==='search:from-domain')).toBe(false);
 const action=relatedSearchActions(email,['inbox'],run,true).find(row=>row.id==='search:from-domain');
 expect(action).toBeDefined();action!.run();expect(run).toHaveBeenCalledWith('from-domain','example.org');
});

it('keeps the automatic folder scope out of text and preserves the cursor during live typing',async()=>{
 const {app,input}=await setup('current');
 fireEvent.input(input,{target:{value:'hello world'}});input.focus();input.setSelectionRange(5,5);
 await waitFor(()=>expect(app.search()).toBe('hello world in:Inbox'));
 expect(input.value).toBe('hello world');expect(input.selectionStart).toBe(5);
 fireEvent.input(input,{target:{value:'hello new world'}});input.setSelectionRange(9,9);
 await waitFor(()=>expect(app.search()).toBe('hello new world in:Inbox'));
 expect(input.value).toBe('hello new world');expect(input.selectionStart).toBe(9);
 expect(screen.queryByRole('toolbar',{name:'Search filters'})).not.toBeInTheDocument();
 input.blur();
 expect(within(bar()).getByRole('button',{name:/Folder: Inbox/})).toBeVisible();
});

it('keeps a manually typed folder operator after an automatically scoped search',async()=>{
 const {app,input}=await setup('current');submit(input,'hello');await waitFor(()=>expect(app.search()).toBe('hello in:Inbox'));
 submit(input,'hello in:Inbox');await waitFor(()=>expect(input.value).toBe('hello in:Inbox'));
 expect(app.search()).toBe('hello in:Inbox');
});

it('rejects oversized UTF-8 input without truncating it, parsing chips or sending another search',async()=>{
 const{app,input}=await setup();submit(input,'valid');await waitFor(()=>expect(app.search()).toBe('valid'));const search=vi.spyOn(app,'searchMessages');vi.useFakeTimers();const oversized='»'.repeat(2049);fireEvent.input(input,{target:{value:oversized}});fireEvent.submit(input.closest('form')!);await vi.advanceTimersByTimeAsync(500);expect(input.value).toBe(oversized);expect(input).toHaveAttribute('aria-invalid','true');expect(screen.getByRole('alert')).toHaveTextContent(t('search-query-too-long',{limit:4096}));expect(search).not.toHaveBeenCalled();expect(app.search()).toBe('valid');
});

it('reports index warming and retries only after an explicit gesture',async()=>{
 const{app,input}=await setup(),original=app.searchMessages;let warming=true;const search=vi.spyOn(app,'searchMessages').mockImplementation(async(query,options)=>{await original(query,options);if(warming)throw Object.assign(new Error('warming'),{code:'searchIndexWarming',retryAfterSeconds:2});});
 submit(input,'name');await waitFor(()=>expect(screen.getByRole('alert')).toHaveTextContent(t('search-index-warming')));expect(search).toHaveBeenCalledTimes(1);warming=false;fireEvent.click(screen.getByRole('button',{name:t('search-retry')}));await waitFor(()=>expect(screen.queryByRole('alert')).toBeNull());expect(search).toHaveBeenCalledTimes(2);expect(input.value).toBe('name');
});

it('ignores a late prior-query failure after a newer search succeeds',async()=>{
 const{app,input}=await setup(),original=app.searchMessages;let rejectOlder:((error:Error)=>void)|undefined;vi.spyOn(app,'searchMessages').mockImplementation(async(query,options)=>{await original(query,options);if(query==='older')await new Promise<void>((_resolve,reject)=>{rejectOlder=reject;});});submit(input,'older');await waitFor(()=>expect(rejectOlder).toBeDefined());submit(input,'latest');await waitFor(()=>expect(app.search()).toBe('latest'));rejectOlder!(Object.assign(new Error('old warming'),{code:'searchIndexWarming'}));await Promise.resolve();await Promise.resolve();expect(screen.queryByRole('alert')).toBeNull();expect(input.value).toBe('latest');
});
