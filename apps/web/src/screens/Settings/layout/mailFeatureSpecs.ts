import type {CardSpec} from './rows.tsx';
import {MAIL_FEATURE_DEFAULTS,type MailFeature,mailFeatureKey} from '../../../state/mailFeatures.ts';

const features = Object.keys(MAIL_FEATURE_DEFAULTS) as MailFeature[];
// Sidebar duplicates belong next to the layout picker, including in search.
export const RIBBON_SIDEBAR_FEATURES = features.filter(key => key.startsWith('showRibbonSidebar'));
export const MAIL_FEATURE_CHOICES = features.filter(key => !key.startsWith('showRibbonSidebar'));

/** Search metadata must never import the preference editors it describes. */
export const ASSISTANT_SETTING_FIELDS=['agentGoals','agentPersistence','activitySummaries','allowTaskTools','agentGoalMaxTurns','agentGoalMaxRetries','agentGoalRetentionDays','streaming','chatHistory','chatHistoryDays','maxChatTabs','allowDictation','allowFloating','agentMode','skipConfirmations','allowDelete','allowOrganize','allowUnsubscribe','allowDraft','allowOutbox','allowReadBody','autoTranslateMessages','agentMaxSteps','enabled','instructions','includeMessageContext','contextLimit','historyLimit','allowSearch','allowArchive','allowSettings','allowIndexing','allowTriggers','archiveInstructions'] as const;
export const ASSISTANT_CARD:CardSpec={id:'settings-card-assistant',section:'assistant',title:'assist-settings-title',help:'assist-settings-help',rows:[...ASSISTANT_SETTING_FIELDS,'archiveRules','triggers','configurations','activeConfiguration'].map(key=>({id:`assistant-${key}`,label:`assist-setting-${key}`,help:`assist-setting-${key}-help`}))};
export const MAILING_LIST_CARD_SPEC:CardSpec={id:'settings-card-mailing-lists',section:'privacy',title:'settings-mailing-lists-title',help:'settings-mailing-lists-help',rows:[]};
export const MAIL_CARD_SPECS:readonly CardSpec[]=[
 {id:'settings-card-mail-select-all',section:'shortcuts',title:'settings-mail-select-all-title',help:'settings-mail-select-all-help',rows:[]},
 {id:'settings-card-bulk-actions',section:'shortcuts',title:'settings-bulk-actions-title',help:'settings-bulk-actions-help',rows:[]},
 {id:'settings-card-context-menus',section:'shortcuts',title:'context-menu-title',help:'context-menu-help',rows:[]},
 {id:'settings-card-row-actions',section:'shortcuts',title:'settings-row-actions-custom-title',help:'settings-row-actions-custom-help',rows:[]},
 {id:'settings-card-mail-features',section:'shortcuts',title:'settings-mail-features',help:'settings-mail-card-list-help',rows:[{id:'row-actions-mode',label:'settings-row-actions-mode',help:'settings-row-actions-mode-help'},...MAIL_FEATURE_CHOICES.map(feature=>({id:mailFeatureKey(feature),label:`settings-mail-feature-${feature}`,help:`settings-mail-feature-${feature}-help`}))]},
 {id:'settings-card-mail-interactions',section:'shortcuts',title:'settings-mail-interactions',rows:[{id:'mail.resumeTabs',label:'settings-mail-resume-tabs',help:'settings-mail-resume-tabs-help'},{id:'mail.modifierSelection',label:'settings-mail-modifier-selection',help:'settings-mail-modifier-selection-help'},{id:'mail.dragToFolder',label:'settings-mail-drag-folder',help:'settings-mail-drag-folder-help'}]},
];

import type {SmartArchivePolicy} from '../../../state/smartArchive.ts';
export interface SmartArchiveSettingField {key:keyof SmartArchivePolicy;type:'boolean'|'enum'|'number'|'folders';options?:readonly string[]}
export const SMART_ARCHIVE_SETTING_FIELDS:readonly SmartArchiveSettingField[]=[{key:'enabled',type:'boolean'},{key:'replaceArchive',type:'boolean'},{key:'strategy',type:'enum',options:['sender','domain','conversation','sender-frequency','ai-context']},{key:'multipleFolders',type:'enum',options:['ask','latest','most-used']},{key:'confirmation',type:'enum',options:['always','when-needed','never']},{key:'fallback',type:'enum',options:['archive','choose','cancel']},{key:'historyLimit',type:'number'},{key:'historyDays',type:'number'},{key:'includeSubdomains',type:'boolean'},{key:'excludedFolders',type:'folders'}];
export const smartArchiveSettingLabel=(key:keyof SmartArchivePolicy)=>key==='historyLimit'?'smart-archive-history-per-folder':`smart-archive-${key}`;
export const SMART_ARCHIVE_CARD:CardSpec={id:'settings-card-smart-archive',section:'reader',title:'smart-archive-title',help:'smart-archive-help',rows:[...SMART_ARCHIVE_SETTING_FIELDS.map(field=>({id:`smart-archive-${field.key}`,label:smartArchiveSettingLabel(field.key),help:`${smartArchiveSettingLabel(field.key)}-help`})),{id:"smart-archive-rules",label:"smart-archive-rules",help:"smart-archive-rules-help"}]};
