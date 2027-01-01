import {createRoot, createSignal} from 'solid-js';
import {expect, it, vi} from 'vitest';
import type {AppState} from '../state/store.ts';
import {MAILBOXES, mkEmail} from './appHarness.tsx';
import {createMailSelectionActions} from './mailSelectionActions.ts';

it('shares a selection scan across toolbar reads and label options and limits junk checks to junk folders', () => {
  createRoot(dispose => {
    try {
      let roleReads = 0, messageReads = 0;
      const folderCount = 2000, messageCount = 1000;
      const folders = Array.from({length:folderCount}, (_, index) => ({
        ...MAILBOXES[0]!, id:String(index), get role() { roleReads++; return index === 0 ? 'inbox' : index === 1 ? 'junk' : null; },
      }));
      const messages = Array.from({length:messageCount}, (_, i) => mkEmail(String(i), {keywords: {team:true}}));
      const [selected, setSelected] = createSignal(new Set<string>());
      const app = {
        messages: () => { messageReads++; return messages; },
        selectedIds:selected, mailboxes:() => folders,
        tags:() => Array.from({length:40}, (_,i) => ({id:i === 0 ? 'team' : String(i),name:String(i)})),
      } as unknown as AppState;
      const model = createMailSelectionActions(app);
      expect(messageReads).toBe(0);
      setSelected(new Set(messages.map(message => message.id)));
      const actions = model.actions();
      expect(actions.find(action => action.id === 'spam')?.testId).toBe('bulk-spam');
      const labels = actions.find(action => action.id === 'labels')!.menu!();
      expect(labels[0]?.checked).toBe(true);
      expect(labels[1]?.checked).toBe(false);
      model.actions();
      expect(messageReads).toBe(1);
      expect(roleReads).toBeLessThanOrEqual(folderCount + messageCount);
      setSelected(new Set<string>());
      expect(model.actions().find(action => action.id === 'labels')!.menu!()[0]?.checked).toBe(false);
      expect(messageReads).toBe(1);
    } finally { dispose(); }
  });
});

it('refreshes not-spam for changed headers, mixed selections, folder roles and inbox permissions', () => {
  createRoot(dispose => {
    try {
      const inbox = MAILBOXES[0]!;
      const other = {...inbox,id:'other',role:'junk'};
      const [folders, setFolders] = createSignal([inbox, other]);
      const normal = mkEmail('first');
      const [messages, setMessages] = createSignal([normal, mkEmail('second',{mailboxIds:{other:true}})]);
      const [selected, setSelected] = createSignal(new Set(['first','second']));
      const markNotSpam = vi.fn();
      const model = createMailSelectionActions({messages, selectedIds:selected, mailboxes:folders, tags:()=>[], markNotSpam} as unknown as AppState);
      const spam = () => model.actions().find(action => action.id === 'spam');
      expect(spam()?.testId).toBe('bulk-not-spam');
      spam()?.run?.();
      expect(markNotSpam).toHaveBeenCalledWith(['first','second']);
      setSelected(new Set(['first']));
      expect(spam()?.testId).toBe('bulk-spam');
      setSelected(new Set(['second']));
      setFolders([inbox, {...other,role:'archive'}]);
      expect(spam()?.testId).toBe('bulk-spam');
      setMessages([normal, mkEmail('second',{keywords:{$Junk:true}})]);
      expect(spam()?.testId).toBe('bulk-not-spam');
      setFolders([{...inbox, myRights:{...inbox.myRights,mayAddItems:false}}]);
      expect(spam()).toBeUndefined();
    } finally { dispose(); }
  });
});
