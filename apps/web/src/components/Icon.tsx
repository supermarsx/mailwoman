// Admin sidebar and control icons (t32-admin.md §2.1, scope F).
//
// One file, no icon library. Each icon is a 16×16 inline SVG drawn from squares,
// circles, triangles and 2 px lines, in `currentColor`, so it takes the text
// colour of the item it sits in (including the selected and hover states).
// Icons are decorative: `aria-hidden="true"`, the text label next to them names
// the item. Glyphs that point a direction carry `icon--directional` and are
// mirrored under `[dir=rtl]` (shell.css.ts).

import { createSignal, type JSX } from 'solid-js';

export type IconName =
  | 'stethoscope' | 'pill' | 'hospital' | 'heartbeat' | 'firstAid' | 'tooth' | 'clipboard' | 'presentation' | 'hardHat' | 'handshake' | 'gamepad' | 'bicycle' | 'dumbbell' | 'guitar' | 'scissors' | 'ball' | 'microscope' | 'flask' | 'atom' | 'ruler' | 'creditCard' | 'coins' | 'piggyBank' | 'calculator' | 'basket' | 'barcode' | 'truck' | 'coupon' | 'scales' | 'stamp' | 'certificate' | 'ballot' | 'passport' | 'paw' | 'cat' | 'dog' | 'flower' | 'tree' | 'tent' | 'planet' | 'dice' | 'puzzle' | 'car' | 'boat' | 'terminal' | 'database' | 'code' | 'chip' | 'network' | 'usb' | 'bug' | 'windows' | 'linux' | 'android' | 'apple' | 'github' | 'docker' | 'phone' | 'smartphone' | 'antenna' | 'satellite' | 'router' | 'headset' | 'kanban' | 'target' | 'milestone'
  | 'paneRight' | 'paneBottom' | 'layoutTabs' | 'layoutColumns' | 'layoutRows' | 'layoutMasonryColumns' | 'layoutMasonryRows'
  | 'tableRowBefore' | 'tableRowAfter' | 'tableRowDelete' | 'tableColumnBefore' | 'tableColumnAfter' | 'tableColumnDelete' | 'tableMerge' | 'tableSplit' | 'tableHeader'
  | 'undo' | 'redo' | 'imageFit' | 'imageWidth' | 'imageActual' | 'fullscreen' | 'grayscale' | 'invert'
  | 'alignLeft' | 'alignCenter' | 'alignRight' | 'rotateCw' | 'rotateCcw' | 'flipH' | 'flipV' | 'crop'
  | 'cut' | 'paste' | 'table' | 'paragraph' | 'paint' | 'eyedropper'
  | 'mailboxes' | 'signature' | 'compose' | 'mailCheck' | 'transfer' | 'palette' | 'keyboard' | 'bell' | 'package' | 'key'
  | 'office' | 'laptop' | 'team' | 'store' | 'chart' | 'heartHome' | 'person' | 'personAdd' | 'teamAdd' | 'smile' | 'gear' | 'crown' | 'wrench' | 'bolt' | 'receipt' | 'cart' | 'family'
  | 'home' | 'briefcase' | 'heart' | 'shopping' | 'education' | 'travel' | 'coffee' | 'gift' | 'bank' | 'book'
  | 'camera' | 'music' | 'film' | 'lightbulb' | 'rocket' | 'trophy' | 'leaf' | 'globe' | 'cloud' | 'bookmark' | 'wallet' | 'medical'
  | 'identityProvider'
  | 'shield'
  | 'fileAudio' | 'fileVideo' | 'filePdf' | 'fileCode'
  | 'print'
  | 'download'
  | 'share'
  | 'preferences'
  | 'dashboard'
  | 'analytics'
  | 'nextcloud'
  | 'sessions'
  | 'admins'
  | 'roles'
  | 'users'
  | 'domains'
  | 'twofactor'
  | 'access'
  | 'sso'
  | 'settings'
  | 'configuration'
  | 'diagnostics'
  | 'assistant'
  | 'integrations'
  | 'plugins'
  | 'uiPlugins'
  | 'egress'
  | 'privacy'
  | 'compliance'
  | 'observability'
  | 'audit'
  | 'maintenance'
  | 'serverMetadata'
  | 'logs'
  | 'branding'
  | 'signOut'
  | 'menu'
  | 'close'
  | 'search'
  | 'filter'
  | 'chevron'
  | 'check'
  | 'bulkSelect'
  | 'alert'
  | 'info'
  | 'eye'
  | 'eyeOff'
  | 'policy'
  | 'oauthClients'
  | 'restore'
  | 'edit'
  | 'delete'
  | 'clone'
  | 'enable'
  | 'disable'
  | 'inbox'
  | 'sent'
  | 'mail'
  | 'flag'
  | 'pin'
  | 'attachment'
  | 'archive'
  | 'smartArchive'
  | 'clock'
  | 'tag'
  | 'link'
  | 'image'
  | 'folder'
  | 'folderPlus' | 'copy'
  | 'file'
  | 'lock'
  | 'grip'
  | 'unlock'
  | 'star'
  | 'starOutline'
  | 'chevronDown'
  | 'chevronUp'
  | 'replyAll' | 'mailRead' | 'spam' | 'sweep'
  | 'reply'
  | 'forward'
  | 'calendar'
  | 'minus'
  | 'shapes' | 'screenshot' | 'idCard' | 'calendarPlus'
  | 'plus'
  | 'sync'
  | 'more'
  | 'conversation'
  | 'sort' | 'sortAlphaAsc' | 'sortAlphaDesc'
  | 'quote'
  | 'clearFormat'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'bulletList'
  | 'numberList'
  | 'fontGrow' | 'fontShrink' | 'indentMore' | 'indentLess' | 'brushCopy' | 'brushApply' | 'textLtr' | 'textRtl' | 'lineSpacing' | 'checklist' | 'eraser' | 'alignJustify' | 'textEffects'
  | 'heading'
  | 'busy'
  | 'tentative'
  | 'chevronLeft'
  | 'back'
  | 'microphone'
  | 'refresh'
  | 'emptyFolder'
  | 'cleanup'
  | 'deletePermanently'
  | 'archiveDown'
  | 'moveTo'
  | 'copyTo'
  | 'duplicate'
  | 'copyLink'
  | 'copyId'
  | 'copyAddress'
  | 'copyText'
  | 'copySubject'
  | 'copyPath'
  | 'copyHeaders'
  | 'openTab'
  | 'openWindow'
  | 'openSide'
  | 'downloadZip'
  | 'exportFile'
  | 'forwardAttachment'
  | 'redirect'
  | 'markAllRead'
  | 'markUnread'
  | 'pinOff'
  | 'starOff'
  | 'flagOff'
  | 'followUp'
  | 'mute'
  | 'block'
  | 'shieldAlert'
  | 'notSpam'
  | 'phishing'
  | 'createFilter'
  | 'expandAll'
  | 'collapseAll'
  | 'selectAll'
  | 'clearSelection'
  | 'snooze'
  | 'snoozeLater'
  | 'snoozeEvening'
  | 'snoozeTomorrow'
  | 'snoozeWeekend'
  | 'snoozeNextWeek'
  | 'snoozeMonth'
  | 'snoozePick'
  | 'unsnooze'
  | 'snoozedFolder'
  | 'remindNoReply'
  | 'goReply'
  | 'goForward'
  | 'markAnswered'
  | 'markForwarded';

/** Icons whose meaning depends on reading direction. */
export const DIRECTIONAL: ReadonlySet<IconName> = new Set<IconName>(['signOut', 'egress', 'chevron', 'chevronLeft', 'back', 'reply', 'replyAll', 'forward', 'undo', 'redo', 'goReply', 'goForward', 'markAnswered', 'markForwarded', 'redirect', 'forwardAttachment', 'moveTo', 'copyTo', 'exportFile', 'openSide']);

/**
 * Icons drawn by iconsExtra.tsx, which loads after the first paint (t138): the folder icon
 * collection and the editor / image viewer glyphs.
 */
export const EXTRA_ICON_NAMES = ['stethoscope', 'pill', 'hospital', 'heartbeat', 'firstAid', 'tooth', 'clipboard', 'presentation', 'hardHat', 'handshake', 'gamepad', 'bicycle', 'dumbbell', 'guitar', 'scissors', 'ball', 'microscope', 'flask', 'ruler', 'creditCard', 'coins', 'piggyBank', 'calculator', 'basket', 'barcode', 'truck', 'coupon', 'scales', 'stamp', 'certificate', 'ballot', 'passport', 'paw', 'cat', 'dog', 'flower', 'tree', 'tent', 'planet', 'dice', 'puzzle', 'car', 'boat', 'database', 'chip', 'usb', 'bug', 'windows', 'linux', 'apple', 'github', 'docker', 'phone', 'smartphone', 'antenna', 'satellite', 'router', 'headset', 'kanban', 'target', 'milestone', 'grayscale', 'invert', 'bulkSelect', 'signature', 'mailCheck', 'transfer', 'palette', 'keyboard', 'bell', 'package', 'laptop', 'team', 'store', 'chart', 'heartHome', 'person', 'personAdd', 'teamAdd', 'smile', 'gear', 'crown', 'wrench', 'bolt', 'receipt', 'cart', 'family', 'home', 'briefcase', 'heart', 'shopping', 'education', 'travel', 'coffee', 'gift', 'bank', 'book', 'identityProvider', 'mailRead', 'sweep', 'share', 'fileAudio', 'fileVideo', 'filePdf', 'fileCode', 'microphone', 'chevronLeft', 'more', 'sortAlphaAsc', 'sortAlphaDesc', 'alignLeft', 'alignCenter', 'alignRight', 'imageFit', 'imageWidth', 'imageActual', 'fullscreen', 'rotateCw', 'rotateCcw', 'flipH', 'flipV', 'crop', 'quote', 'clearFormat', 'bold', 'italic', 'strike', 'bulletList', 'numberList', 'heading', 'tableRowBefore', 'tableRowAfter', 'tableRowDelete', 'tableColumnBefore', 'tableColumnAfter', 'tableColumnDelete', 'tableMerge', 'tableSplit', 'tableHeader', 'cut', 'paste', 'paneRight', 'paneBottom', 'layoutTabs', 'layoutColumns', 'layoutRows', 'layoutMasonryColumns', 'layoutMasonryRows', 'paragraph', 'eyedropper', 'clone', 'enable', 'pin', 'smartArchive', 'copy', 'folderPlus', 'lock', 'unlock', 'starOutline', 'chevronUp', 'minus', 'shapes', 'screenshot', 'idCard', 'calendarPlus', 'plus', 'edit', 'print', 'diagnostics', 'compliance', 'sessions', 'admins', 'roles', 'dashboard', 'domains', 'twofactor', 'access', 'sso', 'integrations', 'plugins', 'egress', 'observability', 'audit', 'serverMetadata', 'logs', 'branding', 'signOut', 'policy', 'camera', 'music', 'film', 'lightbulb', 'rocket', 'trophy', 'leaf', 'globe', 'cloud', 'bookmark', 'wallet', 'medical', 'oauthClients', 'emptyFolder', 'cleanup', 'deletePermanently', 'archiveDown', 'moveTo', 'copyTo', 'duplicate', 'copyLink', 'copyId', 'copyAddress', 'copyText', 'copySubject', 'copyPath', 'copyHeaders', 'openTab', 'openWindow', 'openSide', 'downloadZip', 'exportFile', 'forwardAttachment', 'redirect', 'markAllRead', 'pinOff', 'starOff', 'flagOff', 'shieldAlert', 'notSpam', 'phishing', 'createFilter', 'expandAll', 'collapseAll', 'selectAll', 'clearSelection', 'snoozeLater', 'snoozeEvening', 'snoozeTomorrow', 'snoozeWeekend', 'snoozeNextWeek', 'snoozeMonth', 'snoozePick', 'unsnooze', 'snoozedFolder', 'remindNoReply', 'goReply', 'goForward', 'markAnswered', 'markForwarded', 'fontGrow', 'fontShrink', 'indentMore', 'indentLess', 'brushCopy', 'brushApply', 'textLtr', 'textRtl', 'lineSpacing', 'checklist', 'eraser', 'textEffects', 'alignJustify'] as const satisfies readonly IconName[];
export type ExtraIconName = typeof EXTRA_ICON_NAMES[number];

const [extraPaths, setExtraPaths] = createSignal<Record<ExtraIconName, () => JSX.Element>>();
let extraLoad: Promise<void> | undefined;
/** Load the glyphs of EXTRA_ICON_NAMES once. A failed load can be retried by calling again. */
export function loadExtraIcons(): Promise<void> {
  extraLoad ??= import('./iconsExtra.tsx').then(({ EXTRA_PATHS }) => { setExtraPaths(() => EXTRA_PATHS); }, (error: unknown) => { extraLoad = undefined; throw error; });
  return extraLoad;
}

const S = { fill: 'none', stroke: 'currentColor', 'stroke-width': '2' } as const;
const F = { fill: 'currentColor' } as const;

/** Icons drawn here; the rest are in iconsExtra.tsx (EXTRA_ICON_NAMES). */
const PATHS: Record<Exclude<IconName, ExtraIconName>, () => JSX.Element> = {
  atom: () => <><ellipse cx="8" cy="8" rx="7" ry="3" {...S}/><ellipse cx="8" cy="8" rx="3" ry="7" transform="rotate(30 8 8)" {...S}/><circle cx="8" cy="8" r="1" {...F}/></>,
  terminal: () => <><rect x="1" y="2" width="14" height="12" {...S}/><path d="m4 5 3 3-3 3m5 0h3" {...S}/></>,
  code: () => <><path d="m5 3-4 5 4 5m6-10 4 5-4 5M9 1 7 15" {...S}/></>,
  network: () => <><rect x="5" y="1" width="6" height="4" {...S}/><path d="M8 5v4M3 12V9h10v3" {...S}/><rect x="1" y="12" width="4" height="3" {...S}/><rect x="11" y="12" width="4" height="3" {...S}/></>,
  android: () => <><path d="m4 1 2 3m6-3-2 3M3 8h10M3 8a5 5 0 0 1 10 0v5H3ZM1 8v4m14-4v4M5 13v2m6-2v2" {...S}/><circle cx="6" cy="6" r=".6" {...F}/><circle cx="10" cy="6" r=".6" {...F}/></>,

  // t86: Settings section glyphs (same 16 px grid, 2 px stroke, currentColor).
  // Two envelopes, one behind the other: the linked mailboxes.
  mailboxes: () => <path d="M4 1 H15 V10 M1 4 H12 V14 H1 Z M1 4 L6.5 9 L12 4" {...S} />,
  // A pencil writing on a page.
  compose: () => <path d="M8 2 H2 V14 H14 V8 M6 10 L6.5 7.5 L13 1 L15 3 L8.5 9.5 Z" {...S} />,
  key: () => <><circle cx="5" cy="11" r="3" {...S} /><path d="M7 9 L14 2 M10.5 5.5 L12.5 7.5 M12.5 3.5 L14.5 5.5" {...S} /></>,
  // t86: mailbox avatar glyphs (also usable elsewhere).
  office: () => <path d="M3 15 V1 H13 V15 M1 15 H15 M6 4 H7 M9 4 H10 M6 7.5 H7 M9 7.5 H10 M7 15 V11 H9 V15" {...S} />,
  filter: () => <path d="M2 2 H14 L9 8 V13 L7 14 V8 Z" {...S} />,
  replyAll: () => <><path d="M6 3L2 7l4 4M10 3L6 7l4 4M6 7h5c3 0 4 2 4 6" {...S}/></>,
  spam: () => <><path d="M5 1h6l4 4v6l-4 4H5l-4-4V5zM8 4v5M8 11v1" {...S}/></>,
  download: () => <path d="M8 1v9m-4-4 4 4 4-4M2 11v3h12v-3" {...S}/>,
  shield: () => <><path d="M8 1L2 3v5c0 3 3 5 6 7 3-2 6-4 6-7V3z" {...S}/><path d="M5 8l2 2 4-4" {...S}/></>,
  refresh: () => <path d="M13 6 A5.5 5.5 0 1 0 13 11 M13 2 V6 H9" {...S} />,
  back: () => <path d="M7 2 L1 8 L7 14 M1 8 H15" {...S} />,
  conversation: () => <><path d="M1 2 H10 V8 H5 L2 10.5 V8 H1 Z" {...S}/><path d="M12.5 5 H15 V12 H14 V14.5 L11 12 H6 V10.5" {...S}/></>,
  sort: () => <path d="M3 5 L8 1 L13 5 M3 11 L8 15 L13 11" {...S} />,
  underline: () => <path d="M3 1 V8 A5 5 0 0 0 13 8 V1 M2 15 H14" {...S} />,
  busy: () => <path d="M8 1 A7 7 0 1 1 7.99 1 M3 8 H13" {...S} />,
  tentative: () => <path d="M8 1 A7 7 0 1 1 7.99 1 M8 4 V9 M8 11 V13" {...S} />,

  table: () => <path d="M1 2 H15 V14 H1 Z M1 6 H15 M6 2 V14 M11 6 V14 M1 10 H15" {...S}/>,
  paint: () => <path d="M3 1 H13 V5 H3 Z M13 3 H15 V8 H8 V11 M6 11 H10 V15 H6 Z" {...S}/>,
  delete: () => <path d="M3 4 H13 M6 1 H10 M4 4 L5 15 H11 L12 4 M7 7 V12 M9 7 V12" {...S} />,
  disable: () => <path d="M3 3 L13 13 M13 3 L3 13" {...S} />,
  inbox: () => <path d="M3 2 H13 L15 9 V14 H1 V9 Z M1 9 H5 L6 11 H10 L11 9 H15" {...S} />,
  sent: () => <path d="M1 2 L15 8 L1 14 L4 8 Z M4 8 H15" {...S} />,
  mail: () => <path d="M1 3 H15 V13 H1 Z M1 3 L8 9 L15 3" {...S} />,
  flag: () => <path d="M3 15 V1 H13 L10 4 L13 7 H3" {...S} />,
  attachment: () => <path d="M13.5 7.5 L7.4 13.6 A3.6 3.6 0 0 1 2.3 8.5 L8.7 2.1 A2.5 2.5 0 0 1 12.2 5.6 L6.1 11.7 A1.25 1.25 0 0 1 4.3 9.9 L9.6 4.6" {...S} stroke-linecap="round" stroke-linejoin="round" />,
  archive: () => <path d="M1 2 H15 V5 H1 Z M3 5 V14 H13 V5 M6 8 H10" {...S} />,
  clock: () => <path d="M8 1 A7 7 0 1 1 7.99 1 M8 4 V8 L11 10" {...S} />,
  tag: () => <path d="M1 1 H8 L15 8 L8 15 L1 8 Z M4 4 H5" {...S} />,
  link: () => <path d="M6 10 L10 6 M5 8 L2 11 A2 2 0 0 0 5 14 L8 11 M8 5 L11 2 A2 2 0 0 1 14 5 L11 8" {...S} />,
  image: () => <path d="M1 1 H15 V15 H1 Z M1 12 L5 8 L9 12 L12 7 L15 10 M4 4 H6" {...S} />,
  // Present in every movable folder. One path avoids inserting six circles
  // per row in a second pass when the optional glyph bundle arrives.
  grip: () => <path d="M5.5 3.5h0m5 0h0M5.5 8h0m5 0h0M5.5 12.5h0m5 0h0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>,
  folder: () => <path d="M1 3 H6 L8 5 H15 V14 H1 Z" {...S} />,
  file: () => <path d="M3 1 H10 L14 5 V15 H3 Z M10 1 V5 H14" {...S} />,
  star: () => <path d="M8 1 L10 6 H15 L11 9 L13 15 L8 12 L3 15 L5 9 L1 6 H6 Z" {...S} fill="currentColor" />,
  chevronDown: () => <path d="M3 5 L8 10 L13 5" {...S} />,
  // A hooked arrow back (undo) and forward (redo); mirrored under RTL with the other directional glyphs.
  undo: () => <path d="M5 2 L1 6 L5 10 M1 6 H10 A4 4 0 0 1 10 14 H6" {...S} />,
  redo: () => <path d="M11 2 L15 6 L11 10 M15 6 H6 A4 4 0 0 0 6 14 H10" {...S} />,
  reply: () => <path d="M6 3 L1 8 L6 13 M1 8 H10 Q14 8 14 13" {...S} />,
  forward: () => <path d="M10 3 L15 8 L10 13 M15 8 H6 Q2 8 2 13" {...S} />,
  calendar: () => <path d="M2 3 H14 V15 H2 Z M2 7 H14 M5 1 V5 M11 1 V5" {...S} />,
  sync: () => <path d="M2 7 V2 H7 M2 2 L14 14 M9 14 H14 V9" {...S} />,

  restore: () => <><path d="M3 5 A6 6 0 1 1 2 10 M3 1 V5 H7" {...S} /></>,
  preferences: () => <><circle cx="5" cy="4" r="2" {...S} /><path d="M1 14 V11 A4 4 0 0 1 9 11 V14 M11 3 H15 M11 8 H15 M11 13 H15" {...S} /></>,
  configuration: () => <><rect x="2" y="1" width="12" height="14" {...S} /><path d="M5 5 H11 M5 8 H11 M5 11 H8" {...S} /></>,
  privacy: () => <><path d="M8 1 L14 3 V8 Q14 12 8 15 Q2 12 2 8 V3 Z" {...S} /><circle cx="8" cy="7" r="1" {...F} /><path d="M8 8 V11" {...S} /></>,
  // Two filled blocks, a ring and a triangle: the four tiles of an overview.
  nextcloud: () => <><circle cx="8" cy="8" r="3" {...S} /><circle cx="2" cy="8" r="1.5" {...S} /><circle cx="14" cy="8" r="1.5" {...S} /><path d="M3.5 8H5 M11 8h1.5" {...S} /></>,
  analytics: () => <><path d="M1 1 V15 H15" {...S} /><path d="M4 11 V8 M8 11 V5 M12 11 V2" {...S} /></>,
  users: () => (
    <>
      <circle cx="6" cy="4.5" r="3" {...F} />
      <path d="M1 15 A5 5 0 0 1 11 15 Z" {...F} />
      <circle cx="12.5" cy="6" r="2" {...S} />
      <path d="M12 15 L15 15 L15 12" {...S} />
    </>
  ),
  settings: () => (
    <>
      <path d="M1 4 H15 M1 12 H15" {...S} />
      <rect x="9" y="1.5" width="4" height="5" {...F} />
      <rect x="3" y="9.5" width="4" height="5" {...F} />
    </>
  ),
  assistant: () => (
    <>
      <circle cx="7" cy="9" r="5" {...S} />
      <circle cx="7" cy="9" r="1.5" {...F} />
      <rect x="12" y="1" width="3" height="3" {...F} />
    </>
  ),
  uiPlugins: () => (
    <>
      <rect x="1" y="2" width="14" height="12" {...S} />
      <rect x="1" y="2" width="14" height="4" {...F} />
      <rect x="4" y="9" width="3" height="3" {...F} />
    </>
  ),
  maintenance: () => (
    <>
      <circle cx="8" cy="8" r="3" {...S} />
      <path d="M8 1 V4 M8 12 V15 M1 8 H4 M12 8 H15" {...S} />
    </>
  ),
  menu: () => <path d="M1 3 H15 M1 8 H15 M1 13 H15" {...S} />,
  close: () => <path d="M3 3 L13 13 M13 3 L3 13" {...S} />,
  search: () => (
    <>
      <circle cx="6.5" cy="6.5" r="4.5" {...S} />
      <path d="M10 10 L15 15" {...S} />
    </>
  ),
  chevron: () => <path d="M6 3 L11 8 L6 13" {...S} />,
  check: () => <path d="M2 8 L6 12 L14 4" {...S} />,
  alert: () => (
    <>
      <path d="M8 1 L15 14 H1 Z" {...S} />
      <path d="M8 6 V9" {...S} />
      <rect x="7" y="11" width="2" height="2" {...F} />
    </>
  ),
  info: () => (
    <>
      <circle cx="8" cy="8" r="6.5" {...S} />
      <path d="M8 7 V12" {...S} />
      <rect x="7" y="3.5" width="2" height="2" {...F} />
    </>
  ),
  // Show and hide a password (components/PasswordInput.tsx): an open eye, and the
  // same eye struck through.
  eye: () => (
    <>
      <path d="M1 8 Q8 1 15 8 Q8 15 1 8 Z" {...S} />
      <circle cx="8" cy="8" r="2" {...F} />
    </>
  ),
  eyeOff: () => (
    <>
      <path d="M1 8 Q8 1 15 8 Q8 15 1 8 Z" {...S} />
      <circle cx="8" cy="8" r="2" {...F} />
      <path d="M2 14 L14 2" {...S} />
    </>
  ),
  markUnread: () => <><path d="M10 3 H1 V13 H15 V8 M1 3 L8 9 L11 6.5" {...S} /><circle cx="13" cy="3.5" r="2.25" {...F} /></>,
  followUp: () => <><path d="M2 15 V1 H12 L10 3.5 L12 6 H2" {...S} /><circle cx="11.5" cy="11.5" r="3.5" {...S} /><circle cx="11.5" cy="11.5" r="0.8" {...F} /></>,
  mute: () => <path d="M1.5 12 H14.5 M3.5 12 V7 A4.5 4.5 0 0 1 12.5 7 V12 M6.5 14.5 H9.5 M2 2 L14 14" {...S} />,
  block: () => <><circle cx="6" cy="4.5" r="3" {...S} /><path d="M1 15 A5 5 0 0 1 8 10.5 M10.5 10.5 L15 15 M15 10.5 L10.5 15" {...S} /></>,
  snooze: () => <path d="M8 1 A7 7 0 1 1 7.99 1 M5.5 5.5 H10.5 L5.5 10.5 H10.5" {...S} />,
  // END action glyphs
};

/** Every icon name, for tests and the section table. */
export const ICON_NAMES = [...Object.keys(PATHS), ...EXTRA_ICON_NAMES] as IconName[];

export interface IconProps {
  name: IconName;
  class?: string;
  style?: JSX.CSSProperties;
}

export function Icon(props: IconProps): JSX.Element {
  // A name of iconsExtra.tsx is drawn once that module is in; reading it starts the load.
  const glyph = (): JSX.Element => {
    const own = (PATHS as Partial<Record<IconName, () => JSX.Element>>)[props.name];
    if (own) return own();
    const extra = extraPaths();
    if (!extra) { void loadExtraIcons().catch(() => undefined); return null; }
    return extra[props.name as ExtraIconName]?.() ?? null;
  };
  return (
    <svg
      class={[DIRECTIONAL.has(props.name) ? 'icon--directional' : '', props.class ?? ''].join(' ').trim() || undefined}
      style={props.style}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      aria-hidden="true"
      data-icon={props.name}
    >
      {glyph()}
    </svg>
  );
}

/** Persisted tag metadata may predate SVG names; unsupported custom glyphs use a tag symbol. */
export function tagIconName(value: string | undefined): IconName {
  const legacy: Record<string, IconName> = { '\u{1f4bc}': 'archive', '\u{1f3e0}': 'users', '\u2b50': 'star', '\u{1f552}': 'clock', '\u{1f9fe}': 'file', '\u{1f3f7}\ufe0f': 'tag' };
  return legacy[value ?? ''] ?? (ICON_NAMES.includes(value as IconName) ? value as IconName : 'tag');
}
