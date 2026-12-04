import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within,waitFor } from '@solidjs/testing-library';
import { Outbox } from './Outbox.tsx';
import { AppContext } from '../state/context.ts';
import { stripIsolates } from '../i18n/index.ts';
import type { AppState } from '../state/store.ts';
import type { OutboxMessage, OutboxSubmission } from '../state/slices/outbox.ts';

// Rendering only: the rows come from a stub of the slice, so this says what the
// Outbox shows for a row and which slice call a button makes. What a release
// does on the server is `crates/mw-server/tests/t28_mcp_hold.rs`.

function sub(id: string, over: Partial<OutboxSubmission> = {}): OutboxSubmission {
  return { id, emailId: `e-${id}`, identityId: null, sendAt: null, undoStatus: 'pending', mailwomanHoldSeconds: 0, ...over };
}

function renderOutbox(subs: OutboxSubmission[], messages: Record<string, OutboxMessage> = {}, loading = false) {
  const calls = {
    refreshOutbox: vi.fn(async () => undefined),
    sendOutboxNow: vi.fn(async (_id: string) => undefined),
    cancelOutbox: vi.fn(async (_id: string) => undefined),
    recallOutbox: vi.fn(async (_id: string) => undefined),
  };
  const app = { accountId:()=> 'outbox-test',outbox: () => subs, outboxLoading: () => loading, outboxMessages: () => messages, offlineScheduled: () => [], ...calls } as unknown as AppState;
  render(() => (
    <AppContext.Provider value={app}>
      <Outbox />
    </AppContext.Provider>
  ));
  return calls;
}

function row(state: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(`.outbox__row[data-state="${state}"]`);
  if (el === null) throw new Error(`no ${state} row`);
  return el;
}

const text = (el: HTMLElement): string => stripIsolates(el.textContent ?? '');

describe('Outbox', () => {
  it('filters to scheduled messages in delivery order, including overdue schedules', () => {
    const now = Date.now();
    renderOutbox([
      sub('later', { sendAt: new Date(now + 7_200_000).toISOString() }),
      sub('undo'),
      sub('earlier', { sendAt: new Date(now + 3_600_000).toISOString() }),
      sub('overdue', { sendAt: new Date(now - 60_000).toISOString() }),
      sub('manual', { sendAt: new Date(now + 3_600_000).toISOString(), mailwomanHold: 'manual' }),
      sub('sent', { sendAt: new Date(now - 3_600_000).toISOString(), undoStatus: 'final' }),
    ]);
    const filter = screen.getByRole('button', { name: /^Scheduled/ });
    expect(text(filter)).toBe('Scheduled (3)');
    fireEvent.click(filter);
    expect([...document.querySelectorAll<HTMLElement>('[data-selection-id]')].map(row => row.dataset.selectionId))
      .toEqual(['overdue', 'earlier', 'later']);
    const overdue = document.querySelector<HTMLElement>('[data-selection-id="overdue"]')!;
    expect(within(overdue).getByRole('button', { name: 'Edit send time' })).toBeVisible();
    expect(within(overdue).getByRole('button', { name: 'Cancel scheduled send' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'All activity' }));
    expect(document.querySelectorAll('[data-selection-id]')).toHaveLength(6);
  });
  it('ranges and toggles scheduled rows and recalls only the selected messages',async()=>{
    const calls=renderOutbox(['a','b','c','d'].map(id=>sub(id,{sendAt:new Date(Date.now()+3_600_000).toISOString()})));
    const rows=[...document.querySelectorAll<HTMLElement>('[data-selection-id]')];
    fireEvent.click(rows[0]!,{ctrlKey:true});fireEvent.click(rows[2]!,{shiftKey:true});fireEvent.click(rows[1]!,{metaKey:true});fireEvent.click(rows[3]!,{ctrlKey:true});
    expect(screen.queryByTestId('outbox-reader')).toBeNull();
    fireEvent.click(within(screen.getByRole('toolbar',{name:'Selection actions'})).getByRole('button',{name:'Recall to drafts'}));
    await waitFor(()=>expect(calls.cancelOutbox.mock.calls.map(call=>call[0])).toEqual(['a','c','d']));
  });
  it('shows pending instead of false empty during initial load', () => {
    renderOutbox([],{},true);expect(screen.getByTestId('inline-loading')).toBeInTheDocument();expect(screen.getByRole('button',{name:'Refresh'})).toBeDisabled();
  });
  it('warns about unknown delivery without offering resend or cancellation', () => {
    renderOutbox([sub('unknown', { undoStatus: 'final', mailwomanDeliveryUncertain: true })]);
    const unknown = row('uncertain');
    expect(text(unknown)).toContain('Delivery status unknown');
    expect(text(unknown)).toContain('will not be resent automatically');
    expect(within(unknown).queryByRole('button')).toBeNull();
  });
  it('shows a held row with who created it and what it would send, and offers Release and Discard', async () => {
    const calls = renderOutbox(
      [sub('h1', { mailwomanHold: 'manual', mailwomanOrigin: { kind: 'apiKey', name: 'abcd1234' } })],
      { 'e-h1': { subject: 'Quarterly numbers', to: [{ name: null, email: 'boss@example.net' }] } },
    );
    const held = row('held');
    expect(text(held)).toContain('Held — created by API key abcd1234. Not sent until released.');
    expect(text(held)).toContain('Quarterly numbers');
    expect(text(held)).toContain('To boss@example.net');
    // A held row is released or discarded; it has no "Send now" / "Cancel".
    expect(within(held).queryByRole('button', { name: 'Send now' })).toBeNull();
    expect(within(held).queryByRole('button', { name: 'Cancel' })).toBeNull();

    fireEvent.click(within(held).getByRole('button', { name: 'Release' }));
    expect(calls.sendOutboxNow).toHaveBeenCalledWith('h1');
    expect(calls.cancelOutbox).not.toHaveBeenCalled();
    await waitFor(()=>expect(within(held).getByRole('button',{name:'Discard'})).toBeEnabled());
    fireEvent.click(within(held).getByRole('button', { name: 'Discard' }));
    expect(calls.cancelOutbox).toHaveBeenCalledWith('h1');
  });

  it('names a connected app, and says only "held" when the server gave no origin', () => {
    renderOutbox([
      sub('h1', { mailwomanHold: 'manual', mailwomanOrigin: { kind: 'oauthClient', name: 'agent-app' } }),
      sub('h2', { mailwomanHold: 'manual', mailwomanOrigin: null }),
    ]);
    const rows = [...document.querySelectorAll<HTMLElement>('.outbox__row[data-state="held"]')].map(text);
    expect(rows[0]).toContain('Held — created by the connected app agent-app. Not sent until released.');
    expect(rows[1]).toContain('Held. Not sent until released.');
    expect(rows[1]).not.toContain('created by');
  });

  it('keeps Send now and Cancel on scheduled and undo-window rows', () => {
    const calls = renderOutbox([
      sub('s1', { sendAt: new Date(Date.now() + 3_600_000).toISOString() }),
      sub('w1', { mailwomanHoldSeconds: 10 }),
    ]);
    for (const state of ['scheduled', 'holding']) {
      const r = row(state);
      expect(within(r).getByRole('button', { name: 'Send now' })).toBeTruthy();
      expect(within(r).getByRole('button', { name: state==='scheduled'?'Cancel scheduled send':'Cancel' })).toBeTruthy();
      expect(within(r).queryByRole('button', { name: 'Release' })).toBeNull();
      expect(text(r)).not.toContain('Not sent until released');
    }
    fireEvent.click(within(row('scheduled')).getByRole('button', { name: 'Send now' }));
    expect(calls.sendOutboxNow).toHaveBeenCalledWith('s1');
  });

  it('has no buttons on sent, canceled or not-sent rows, and says which is which', () => {
    renderOutbox([
      sub('f1', { undoStatus: 'final', mailwomanOrigin: { kind: 'apiKey', name: 'abcd1234' } }),
      sub('c1', { undoStatus: 'canceled' }),
      sub('x1', {
        undoStatus: 'canceled',
        mailwomanFailed: true,
        mailwomanAttempts: 8,
        mailwomanLastError: 'transport error: connection refused',
      }),
    ], { 'e-f1': {subject:'Delivered report',to:[]}, 'e-c1': {subject:'Canceled reminder',to:[]} });
    expect(screen.queryAllByRole('button', { name: /Release|Discard|Send now|Cancel/ })).toHaveLength(0);
    // A released-and-sent row still says where it came from, without "held".
    expect(text(row('sent'))).toContain('Created by API key abcd1234');
    expect(text(row('sent'))).toContain('Delivered report');
    expect(text(row('sent'))).not.toContain('Held');
    expect(text(row('canceled'))).toContain('Canceled');
    expect(text(row('canceled'))).toContain('Canceled reminder');
    const failed = text(row('failed'));
    expect(failed).toContain('Not sent');
    expect(failed).toContain('Tried 8 times. Last error: transport error: connection refused');
  });

  it('shows a retrying row its last error', () => {
    renderOutbox([sub('r1', { mailwomanAttempts: 1, mailwomanLastError: 'transport error: connection refused' })]);
    expect(text(row('holding'))).toContain('Error: transport error: connection refused');
  });
  it('shows a scheduled row with a badge and offers Recall and edit, Send now and Cancel', () => {
    const at = new Date(Date.now() + 3_600_000).toISOString();
    const calls = renderOutbox([sub('s1', { sendAt: at, mailwomanDueAt: at })]);
    const scheduled = row('scheduled');
    expect(scheduled.querySelector('[data-testid="outbox-scheduled-badge"]')).not.toBeNull();
    const buttons = [...scheduled.querySelectorAll('button')].map((b) => b.getAttribute('data-action'));
    expect(buttons).toEqual(['release', 'edit-time', 'recall-edit', 'cancel']);
    fireEvent.click(scheduled.querySelector('[data-action="recall-edit"]')!);
    expect(calls.recallOutbox).toHaveBeenCalledWith('s1');
  });
  it('counts down a row inside its undo window', () => {
    vi.useFakeTimers();
    try {
      const due = new Date(Date.now() + 25_000).toISOString();
      renderOutbox([sub('w1', { mailwomanHoldSeconds: 30, mailwomanDueAt: due })]);
      expect(text(row('holding')).replace(/\s+/g, ' ')).toMatch(/0:2[45]/);
      vi.advanceTimersByTime(10_000);
      expect(text(row('holding'))).toMatch(/0:1[45]/);
    } finally {
      vi.useRealTimers();
    }
  });
});

it('offers Release for held messages and avoids unsafe resend for uncertain delivery in context menus',async()=>{
 const calls=renderOutbox([sub('held-menu',{mailwomanHold:'manual'}),sub('unknown-menu',{undoStatus:'final',mailwomanDeliveryUncertain:true})]);
 fireEvent.contextMenu(row('held'));fireEvent.click(await screen.findByRole('menuitem',{name:'Release'}));
 expect(calls.sendOutboxNow).toHaveBeenCalledWith('held-menu');
 fireEvent.contextMenu(row('uncertain'));await screen.findByRole('menu');
 expect(screen.queryByRole('menuitem',{name:'Send again'})).toBeNull();
 expect(screen.queryByRole('menuitem',{name:'Send now'})).toBeNull();
});
