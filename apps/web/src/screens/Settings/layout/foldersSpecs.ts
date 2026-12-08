// Search-index entries for the Folders preference cards (static: the components
// are heavy and the folder list needs a mailbox to render). The ids are the ids
// of the elements that carry each row's label / control.
import type { CardSpec } from './rows.tsx';
import { loadCatalog } from '../../../i18n/catalog.ts';
// i18n: the ids this file shows live in these catalogs, which load with it.
void loadCatalog('folder-dnd');
void loadCatalog('workspace-mail');
void loadCatalog('quota');

export const FOLDER_PREFERENCE_CARDS: readonly CardSpec[] = [
  {id:'folders-card-focused',section:'folders',title:'settings-focused-inbox',rows:[{id:'mail-focused-inbox',label:'settings-focused-inbox',help:'settings-focused-inbox-help'}]},
  { id: 'folders-card-display', section: 'folders', title: 'settings-folders-title', help: 'settings-folders-help', rows: [
    { id: 'folders-collapse-user', label: 'settings-folders-collapse-user', help: 'settings-folders-collapse-user-help' },
    { id: 'folders-colour', label: 'settings-folders-colour', help: 'settings-folders-colour-help' },
    { id: 'folders-unified-account', label: 'unified-mail-virtual-account', help: 'unified-mail-virtual-account-help' },
    { id: 'folders-unified-inbox', label: 'unified-mail-view-setting', help: 'unified-mail-setting-help' },
    { id: 'folders-cross-account-transfer', label: 'workspace-transfer-title', help: 'workspace-transfer-setting-help' },
    { id: 'folders-hide-empty', label: 'settings-folders-hide-empty', help: 'settings-folders-hide-empty-help' },
  ] },
  { id: 'folders-arrange-card', section: 'folders', title: 'folder-dnd-arrange-title', help: 'folder-dnd-arrange-help', rows: [
    { id: 'folders-arrange-enabled', label: 'folder-dnd-reorder-enable' },
    { id: 'folders-arrange-nest', label: 'folder-dnd-nest-mode' },
    { id: 'folders-arrange-placement', label: 'folder-dnd-new-placement' },
    { id: 'folders-arrange-handles', label: 'folder-dnd-handles' },
  ] },
  { id: 'folders-card-roles', section: 'folders', title: 'settings-folder-role-title', help: 'settings-folder-role-help', rows: (['inbox', 'drafts', 'sent', 'trash', 'junk', 'archive'] as const).map(role => ({ id: `folder-role-${role}`, label: `settings-folder-role-${role}` })) },
  { id: 'folders-card-list', section: 'folders', title: 'settings-folders-list-card', help: 'settings-folders-order-help', rows: [] },
  { id: 'workspace-views-card', section: 'folders', title: 'workspace-view-properties', help: 'workspace-view-help', rows: [] },
  { id: 'folders-card-quota', section: 'folders', title: 'quota-details-title', help: 'quota-details-help', rows: [] },
];
