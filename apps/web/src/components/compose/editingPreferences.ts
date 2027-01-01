import { settings } from '../../api/settings.ts';

export const officeShortcutsOn = (): boolean =>
  settings()['shortcuts.enabled']?.value !== false && settings()['mail.compose.officeShortcuts']?.value !== false;
export const formattingContextMenuOn = (): boolean => settings()['mail.compose.formattingContextMenu']?.value !== false;
export const autoPairsOn = (): boolean => settings()['mail.compose.autoPairs']?.value !== false;
export const continueListsOn = (): boolean => settings()['mail.compose.continueLists']?.value !== false;
