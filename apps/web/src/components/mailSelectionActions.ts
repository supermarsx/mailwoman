import {tagIconName} from './Icon.tsx';
import {createMemo,createSignal,onCleanup,type Accessor} from 'solid-js';
import type {AppState} from '../state/store.ts';
import {replacesArchive,smartArchivePolicy} from '../state/smartArchive.ts';
import {arrangeBulkActions} from '../state/bulkActionLayout.ts';
import {loadCatalog,t} from '../i18n/index.ts';
import {downloadMessages,forwardMessages} from '../api/mailBulk.ts';
import {preferenceAccount,preferenceAccountIsCurrent} from '../api/accountPreferenceLifecycle.ts';
import {mailFeature} from '../state/mailFeatures.ts';
import {isSpamMessage,spamRecoveryInbox} from '../state/spamClassification.ts';
import type {SelectionAction} from './SelectionBar.tsx';
import {moveActions} from './ReaderMoveMenu.tsx';
import {ACTION_ICONS} from '../actionIcons.ts';
import type {ContextAction} from './ContextMenu.tsx';
import type {ComposeInitial} from './compose/reply.ts';
import type {Id} from '../api/jmap-types.ts';
import {createConfiguredClient} from '../api/transport.ts';
import {downloadAttachmentsOf} from './messageAttachmentsBulk.ts';
import {openBulkProperties} from './properties/host.tsx';
import {messageDialogEnabled} from './properties/policy.ts';
void loadCatalog('selection-bar');void loadCatalog('properties');
export function createMailSelectionActions(app:AppState,options:{onCompose?:((initial:ComposeInitial)=>void)|undefined;extraActions?:Accessor<SelectionAction[]>}={}){
  const [busy, setBusy] = createSignal(false);
  const controller = new AbortController();
  onCleanup(() => controller.abort());
  const targets = (): Id[] => [...app.selectedIds()];
  // Toolbar layout, overflow and the labels menu read the same selection.
  // Leave the full message list unsubscribed until something is selected.
  const chosen = createMemo(() => {
    const sel = app.selectedIds();
    return sel.size ? app.messages().filter(m => sel.has(m.id)) : [];
  });
  const state = createMemo(() => {
    const list = chosen();
    // A folder's role is independent of the message. Keep all junk folders
    // (including hidden ones), and check inbox permissions against the full list.
    const junk = list.length ? app.mailboxes().filter(box => box.role === 'junk') : [];
    return {
      spam: list.some(email => isSpamMessage(email, junk)),
      anyUnread: list.some(m => m.keywords?.['$seen'] !== true),
      allFlagged: list.length > 0 && list.every(m => m.keywords?.['$flagged'] === true),
      attachments: list.some(m => m.hasAttachment === true),
    };
  });
  const failed = (): void => app.showToast('error', t('mail-bulk-transfer-failed'));

  function forward(): void {
    try {
      options.onCompose?.(forwardMessages(chosen(), t('mail-bulk-forward-subject', { count: app.selectedIds().size })));
    } catch { failed(); }
  }
  async function download(): Promise<void> {
    if (busy()) return;
    const owner = preferenceAccount();
    if (!owner) return;
    setBusy(true);
    try {
      const blob = await downloadMessages(targets(), () => preferenceAccountIsCurrent(owner), controller.signal);
      if (!preferenceAccountIsCurrent(owner)) return;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'messages.mbox';
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      if (!controller.signal.aborted && preferenceAccountIsCurrent(owner)) failed();
    } finally { setBusy(false); }
  }

  // The attachments of the selected messages as one ZIP, a folder per message.
  async function downloadAttachments(): Promise<void> {
    if (busy()) return;
    const owner = preferenceAccount();
    if (!owner) return;
    setBusy(true);
    try {
      await downloadAttachmentsOf(app, createConfiguredClient(), chosen());
    } catch {
      if (preferenceAccountIsCurrent(owner)) failed();
    } finally { setBusy(false); }
  }

  const moveItems = (): ContextAction[] => {const messages=chosen();return messages[0]?moveActions(messages[0],app,messages):[];};
  const labelItems = (): ContextAction[] =>
    app.tags().map((tag) => {
      const on = chosen().length > 0 && chosen().every((m) => m.keywords?.[tag.id] === true);
      return { id: `tag:${tag.id}`, label: tag.name, icon: tagIconName(tag.icon), swatch: tag.color, checked: on, run: () => app.tagMessages(targets(), tag.id, !on, tag.name) };
    });

  const actions = (): SelectionAction[] => {
    const {anyUnread, allFlagged, spam, attachments} = state();
    const out: SelectionAction[] = [
      { id: 'archive', label: t(replacesArchive()?'mail-smart-archive':'mail-archive'), icon: replacesArchive()?'smartArchive':ACTION_ICONS.archive, testId: 'bulk-archive', run: () => app.archiveMessage(targets()) },
      ...(smartArchivePolicy().enabled&&!replacesArchive()?[{id:'smart-archive',label:t('mail-smart-archive'),icon:'smartArchive' as const,testId:'bulk-smart-archive',run:()=>app.smartArchiveMessage(targets())}]:[]),
      { id: 'delete', label: t('mail-delete'), icon: 'delete', testId: 'bulk-delete', run: () => app.trashMessage(targets()) },
      { id: 'move', label: t('selection-bar-move'), icon: ACTION_ICONS.moveTo, testId: 'bulk-move', menu: moveItems },
      anyUnread
        ? { id: 'read', label: t('mail-mark-read'), icon: 'mailRead', testId: 'bulk-read', run: () => app.markRead(targets(), true) }
        : { id: 'read', label: t('mail-mark-unread'), icon: ACTION_ICONS.markUnread, testId: 'bulk-read', run: () => app.markRead(targets(), false) },
      { id: 'flag', label: allFlagged ? t('mail-unflag-message') : t('mail-flag-message'), icon: allFlagged ? ACTION_ICONS.unflag : ACTION_ICONS.flag, testId: 'bulk-flag', run: () => app.flagMessage(targets(), !allFlagged) },
    ];
    if (spam) {
      if (spamRecoveryInbox(app.mailboxes())) out.push({ id: 'spam', label: t('props-act-not-spam'), icon: 'notSpam', testId: 'bulk-not-spam', run: () => app.markNotSpam(targets()) });
    } else if (mailFeature('showSpam')) {
      out.push({ id: 'spam', label: t('mail-mark-spam'), icon: 'spam', testId: 'bulk-spam', run: () => app.markSpam(targets()) });
    }
    if (app.tags().length > 0) out.push({ id: 'labels', label: t('selection-bar-labels'), icon: 'tag', testId: 'bulk-labels', menu: labelItems });
    if (options.onCompose && mailFeature('allowForward')) out.push({ id: 'forward', label: t('mail-bulk-forward'), icon: ACTION_ICONS.forwardAttachment, testId: 'bulk-forward', run: forward });
    if (mailFeature('allowDownload')) out.push({ id: 'download', label: t('mail-bulk-download'), icon: 'download', testId: 'bulk-download', disabled: busy(), run: download });
    if (mailFeature('allowDownload') && attachments) out.push({ id: 'download-attachments', label: t('mail-bulk-download-attachments'), icon: ACTION_ICONS.downloadAll, testId: 'bulk-download-attachments', disabled: busy(), run: downloadAttachments });
    if(messageDialogEnabled())out.push({id:'properties',label:t('props-menu-properties'),icon:'info',testId:'bulk-properties-open',run:()=>{openBulkProperties(chosen());}});
    return arrangeBulkActions([...out,...(options.extraActions?.()??[])]);
  };

 return {actions,busy};
}
