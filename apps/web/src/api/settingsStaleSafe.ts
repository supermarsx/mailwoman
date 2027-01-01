// Settings that may be shown from a kept copy before this visit's
// /api/settings answer has arrived (t120 §2.8.1).
//
// The list is an allowlist of exact registry keys. A key that is not on it is
// absent from the map until the answer arrives, which is the state every
// consumer already handles while the map is loading. Only presentation of data
// the account may already see belongs here: a value that could be more
// permissive than the server's current one, that starts a request, or that
// decides a write, a disclosure or a security behaviour must not be added.
// `settingsStaleSafe.classification.ts` names every other registry key, and a
// test fails on a registry key that neither file names.
import type { SettingEntry, SettingsMap } from './settings.ts';

/** Prefix -> the key suffixes under it that are safe to show stale. */
const GROUPS: Readonly<Record<string, string>> = {
  'appearance.': 'accent badgeColor brandName density font fontColor fontSize fontWeight leetspeak lowContrast theme uiScale',
  'time.': 'comparisonZone dateFormat displayZone firstDayOfWeek hourCycle messageShowTime messageYear region showHelpers timeFormat',
  'ui.': 'bar.composerRibbon bar.mailRibbon bar.mailTopBar bar.workspaceTabs contextMenus language',
  'folders.': 'colour hideEmpty order.default pinned.admin pinned.hideFromTree userSectionCollapsible',
  'mail.': 'accountUnreadBadge bulkActions compactFolderBadges conversations.enabled focusedInbox folderCounts folderCountScope list.pageSize messageListColumns messageListFilter messageListFilterQuery messageListFont messageListFontSize messageListGroup messageListHeight messageListHighlight messageListOrder messageListPreview messageListPreviewLines messageListRowSpacing messageListStyle messageListWidth priorityMarks priorityMarks.style readingPane rowActions rowActionsMode showAuthStatus showCreateFolderButton showFrom showGoToTop showRibbonCompose showRibbonSidebarCompose showRibbonSidebarCreateFolder showRibbonSidebarSettings showRibbonSidebarLogout templates.showInSidebar',
  'mail.badge.': 'auth auth.sent dates delivery density expires folder follow-up headers importance labels list receipts reply-by sanitized sensitivity snooze spam spam.sent supersedes',
  'mail.cache.': 'deltaUpdates enabled freshSeconds mailboxes maxAgeSeconds maxBytes maxEntries persistLists refreshOnOpen',
  'mail.compose.': 'writingBackground',
  'mail.messageListColumnWidth.': 'importance received sender sent size subject to',
  'reader.': 'actionStyle attachmentActionStyle attachmentsAtEnd attachmentsCollapsed attachmentsDensity autoHideHeader colorMode contentWidth fontSize lineHeight loading loadingDelayMs scrollHideAttachments scrollHideHeader scrollHideLinkedFiles scrollHideRemoteImages zoom',
  'reader.actions.': 'archive attachments block-sender colors conversation create-filter create-task delete delete-sender edit-draft export finish-followup flag focus-focused focus-other forward headers links move not-spam open-draft pin print properties read reply reply-all save-contacts save-sender search security smart-archive spam sweep view-draft view-source zoom',
  'shortcuts.': 'activationToast archive closeAllTabs closeOtherTabs closeTab compose enabled forward markRead markUnread next openInTab previous refresh reply replyAll search settings spam trash zoomIn zoomOut zoomReset',
  'views.': 'assistant.name assistant.visibility attachments.name attachments.visibility calendar.name calendar.visibility contacts.name contacts.visibility keys.name keys.visibility notes.name notes.visibility notifications.name notifications.visibility outbox.name outbox.visibility tasks.name tasks.visibility templates.name templates.visibility',
};

/** Every key that may be shown from a kept copy. */
export const STALE_SAFE_KEYS: ReadonlySet<string> = new Set(
  Object.entries(GROUPS).flatMap(([prefix, suffixes]) => suffixes.split(' ').map((suffix) => prefix + suffix)),
);

export function isStaleSafeSetting(key: string): boolean {
  return STALE_SAFE_KEYS.has(key);
}

/** The entries of `map` that may be shown before this visit's answer. */
export function staleSafeSettings(map: SettingsMap): SettingsMap {
  const out: Record<string, SettingEntry> = {};
  for (const key of Object.keys(map)) {
    const entry = map[key];
    if (entry !== undefined && STALE_SAFE_KEYS.has(key)) out[key] = entry;
  }
  return out;
}
