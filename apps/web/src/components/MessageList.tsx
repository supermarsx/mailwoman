import {messagePreviewText} from './messagePreviewText.ts';
import {mailSearchFeedback} from '../state/mailSearchFeedback.ts';
import {matchingMessageBusy} from './matchingMessageActions.tsx';
import {registerMailSelectAllTarget} from '../state/mailSelectAll.ts';
import {loadCatalog} from '../i18n/catalog.ts';
void loadCatalog('properties');
void loadCatalog('search');
import {folderViewValue,folderViewFontSize,folderViewStyle,folderColumnWidth,activeFolderViewId,type ViewColumn} from './folderViewPreferences.ts';
import * as viewCss from './messageView.css.ts';
import {messagePreviewLines,type PreviewLines} from './messagePreview.ts';
import {incomingHighlighted} from '../realtime/notificationAttention.ts';
import {mentionsAny} from '../modules/mentions/metadata.ts';
import {hasFileAttachments} from './attachmentMetadata.ts';
import {mailPrefetchEvents} from './mailPrefetchEvents.ts';
import {ReplyDraftIndicator} from './ReplyState.tsx';
import {createReplyDraftIndex,type ReplyDraft} from './compose/replyDrafts.ts';
import {AsyncError,AsyncPending} from './AsyncState.tsx';
import {createInitialSync} from './initialSync.ts';
import * as loadingCss from './asyncState.css.ts';
import * as listLoadingCss from './messageListLoading.css.ts';
import {createMessageListMotion} from './messageListMotion.ts';
import {onMessageMotion} from '../state/moveEvents.ts';
import {observePreferenceAccount,preferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import {createMessageContextMenu} from './MessageContextMenu.tsx';
import {replyAllowed, replyFromList, type ReplyAction} from './messageQuickActions.ts';
import {isDraftMessage} from './draftMessage.ts';
import {PersonAvatar} from './PersonAvatar.tsx';
import {EmptyTrash} from './EmptyTrash.tsx';
import { Icon } from './Icon.tsx';
import {MailSelectionBar} from './MailSelectionBar.tsx';
import * as barCss from './selectionBar.css.ts';
import type {ComposeInitial} from './compose/reply.ts';
import { createMemo, createSignal, createEffect, createComputed, on, For, onCleanup, Show, type JSX } from 'solid-js';
import { useApp } from '../state/context.ts';
import { t, isolate, formatNumber } from '../i18n/index.ts';
import {displayText} from '../i18n/presentation.ts';
import { formatMessageDate } from './messageDate.ts';
import { messageTimeZone } from './TimeHelpers.tsx';
import { useActions } from '../keymap/index.ts';
import {modifierSelectionEnabled,dragToFolderEnabled} from './mailInteractions.ts';
import {beginMessageDrag,clearMessageDrag} from './messageDrag.ts';
import { computeWindow, projectedRowCount, sameWindow, splitWindow } from './virtual.ts';
import { observeListViewport, viewportNeedsPage } from './listViewport.ts';
import { TagChips } from './TagChips.tsx';
import { EventHint } from './EventHint.tsx';
import { MessageActions } from './MessageActions.tsx';
import { OfflineQueueNotice } from './OfflineQueueNotice.tsx';
import { createBackgroundLoadToast } from './backgroundLoadToast.ts';
import * as a11y from './mailA11y.css.ts';
import * as thread from './threadList.css.ts';
import * as rowCss from './messageRow.css.ts';
import {rowExpired,visibleRows} from './listExpiry.ts';
import * as bulk from './bulkBar.css.ts';
import './messageFlash.css.ts';
import {focusRequest,clearFocusRequest,focusMessageInFolder} from './messageFocus.ts';
import { indexThreadSummaries, indexVisualRows, rowId } from './messageListIndexes.ts';
import { threadKey, type ThreadVisualRow } from './threads.ts';
import {conversationsEnabled} from './conversationPreference.ts';
import {ReadingPaneControl} from './ReadingPaneControl.tsx';
import {settings} from '../api/settings.ts';
import {readMailCachePolicy} from '../state/mailCachePolicy.ts';
import {createContextMenu} from './ContextMenu.tsx';
import {createMessageOrder,isMessageListOrder,MESSAGE_LIST_ORDERS,type MessageOrderController} from './messageOrder.ts';
import {groupMessageRows,groupedWindow,groupedRowTop,groupedIndexAt,visibleGroupHeaders} from './messageGrouping.ts';
import * as groupCss from './messageGrouping.css.ts';
import {MessageOrderMenu} from './MessageOrderMenu.tsx';
import {PriorityMark} from './PriorityMark.tsx';
import {isPropertiesShortcut,openMessageProperties} from './properties/host.tsx';
import {messageDialogEnabled} from './properties/policy.ts';
import {priorityOf} from './messagePriority.ts';
import {mailFeature} from '../state/mailFeatures.ts';
import { classifyRowClick, dblClickOpensTab } from './messageOpen.ts';
import { noteFolderSelected, noteMailboxList } from '../perf/clientTimingHooks.ts';
import type { Density } from '../theme/contract.css.ts';
import type { Email, EmailAddress, Id } from '../api/jmap-types.ts';
import { EVENTS_VIEW_ID } from '../api/jmap.ts';

// The message list, virtualized for the §23 100k-row gate: only the rows inside
// the viewport (± overscan) are mounted, positioned inside a full-height spacer
// so the scrollbar still reflects the whole list. Each slot is absolutely
// positioned at the spacer's top (`rowCss.slot`) and moved to its place by
// `translateY(index × rowHeight)` alone. Rows keep the `.list__row`
// class + subject text the e2e/mock specs locate by. Pins float to the top and
// snoozed rows are hidden — both handled upstream in `app.listMessages()`.
//
// W2 threading: the flat, already-sorted list is folded into VISUAL ROWS by
// `groupThreads()` — a lone message stays one row; a conversation (shared
// engine `threadId`) collapses to one head row that expands to its members in
// place. The virtualizer windows over that uniform-height visual array, so a
// list with no repeated threadId renders exactly as the pre-threading flat list.
//
// W17 density: the virtualized row height tracks the `data-density` preference
// (`app.density()`); cozy keeps the historical 72px so the default is unchanged.
//
// W3 reading pane: the always-visible list toolbar hosts the reading-pane
// position control (right / bottom / off); the layout switch itself is CSS keyed
// on `:root[data-reading-pane]` (readingPane.ts + readerPane.css.ts).
//
// a11y (t8-e1): the list is a real `<ul>`/`<li>` list; each row carries
// `aria-posinset`/`aria-setsize` so its position in the FULL (virtualized) list
// is announced, `aria-current` marks the open message, and an off-screen
// "Unread" marker announces unread state. Arrow/Home/End move a roving focus
// between rows, scrolling the window as needed.
//
// Selection (t28-e16): Ctrl/Cmd+click toggles a row, Shift+click selects the
// range from the last clicked row, a plain click opens the message and clears
// the selection. From the keyboard: Space toggles the focused row, Shift+Arrow
// extends the range, Ctrl/Cmd+A selects every row in view, Escape clears. A
// conversation head stands for all its messages. While anything is selected
// the floating selection bar (t58, MailSelectionBar.tsx) sits over the list,
// whose actions each send ONE request for the whole selection. The `next`/`previous` shortcuts are registered here with the
// one keymap dispatcher (src/keymap/); the keys above stay element-local.

/** Virtualized row height per density. Cozy is the historical default (72px);
 *  the message row is three lines, so these sit above the single-line density
 *  tokens in the theme contract. */
const ROW_HEIGHTS: Record<Density, number> = { compact: 56, cozy: 72, relaxed: 88 };

/**
 * How close the mounted window must come to the last LOADED row before the next
 * page is requested. Measured against loaded rows, not against the spacer's end:
 * the spacer now spans the whole folder, most of which is placeholders.
 */
const LOAD_MORE_SLACK = 10;

/** Anything in a display name that reads as an email address. */
const ADDRESS_IN_NAME = /[^\s<>"'(),;:]+@[^\s<>"'(),;:]+/g;

/**
 * The sender as the list shows it. The address is always part of the label: a
 * display name is whatever the sender typed, so a row that showed the name
 * alone let `"Your Bank" <x@evil.example>` read as "Your Bank".
 *
 *  - no name, or a name that is just the address: the address;
 *  - a name: `Name <address>`;
 *  - a name that itself contains an address other than the real one
 *    (`"ceo@bank.example" <x@evil.example>`): the real address first, then the
 *    name in parentheses, so the claimed address is not what the eye lands on.
 */
export function senderLabel(from: EmailAddress[] | null): string {
  const first = from?.[0];
  if (first === undefined) return t('mail-unknown-sender');
  const address = first.email;
  const name = (first.name ?? '').trim();
  if (name.length === 0 || name.toLowerCase() === address.toLowerCase()) return address;
  const claimed = name.match(ADDRESS_IN_NAME) ?? [];
  if (claimed.some((a) => a.toLowerCase() !== address.toLowerCase())) return `${address} (${name})`;
  return `${name} <${address}>`;
}

function formatDate(iso: string): string {
  return formatMessageDate(iso,messageTimeZone());
}

/** What a click did to the row, for the list to act on. */
type RowClick = (e: MouseEvent) => void;
/** A double-click on the row (t74: with the reading pane on it opens a tab). */
type RowDblClick = (e: MouseEvent) => void;

/** The check mark and screen-reader text a selected row carries. */
function SelectedMark(props: { selected: boolean }): JSX.Element {
  return (
    <Show when={props.selected}>
      <span class={bulk.check} aria-hidden="true">
        <Icon name="check" />
      </span>
      <span class={a11y.srOnly}>{t('mail-selected')}</span>
    </Show>
  );
}

/** `thread` marks a conversation head: its menu then acts on the conversation's messages, not only the latest. */
type MessageMenu = {open:(event:MouseEvent,email:Email,thread?:boolean)=>void;keydown:(event:KeyboardEvent,email:Email,thread?:boolean)=>void;isOpen:(id:string)=>boolean};

/** Whether the open list mixes messages of several folders: search results, a saved-search view, an all-mail folder or the events view. */
export function listSpansFolders(app:{searchActive:()=>boolean;selectedMailboxId:()=>string|null;mailboxes:()=>{id:string;role?:string|null;mailwomanSearchQuery?:string|undefined}[]}): boolean {
  if (app.searchActive()) return true;
  const id = app.selectedMailboxId();
  if (id === EVENTS_VIEW_ID) return true;
  const box = app.mailboxes().find((value) => value.id === id);
  return box !== undefined && (box.mailwomanSearchQuery !== undefined || box.role === 'all');
}

/** In a list that spans folders (search, saved-search and all-mail views) the row's folder, as a real button that goes to the folder and flashes the message. */
function FolderChip(props:{email:Email}): JSX.Element {
  const app = useApp();
  const folder = () => listSpansFolders(app) ? Object.keys(props.email.mailboxIds ?? {}).map((id) => app.mailboxes().find((box) => box.id === id && props.email.mailboxIds[id])).find((box) => box !== undefined) : undefined;
  return (
    <Show when={folder()} keyed>
      {(box) => (
        <button type="button" class="list__folder-chip" data-testid="row-folder" aria-label={t('mail-focus-go-to', { folder: isolate(box.name) })} title={t('mail-focus-go-to', { folder: isolate(box.name) })}
          onClick={(e) => { e.stopPropagation(); void focusMessageInFolder(app, box.id, props.email.id); }}>
          <Icon name="folder" />{isolate(box.name)}
        </button>
      )}
    </Show>
  );
}

function MentionMark(props:{mentioned:boolean}):JSX.Element {
 return <Show when={props.mentioned}><span class="list__attach" role="img" aria-label={t('mail-mentions-me')} title={t('mail-mentions-me-help')} data-testid="row-mentions-me">@</span></Show>;
}
function AttachmentMark(props:{present:boolean}):JSX.Element {
 const label=()=>t('mail-has-attachment');
 return <Show when={props.present}><span class="list__attach" role="img" aria-label={label()} title={label()}><Icon name="attachment"/></span></Show>;
}
function FollowUpFinishedMark(props:{email:Email}):JSX.Element {
 const label=()=>t('mail-follow-up-finished');
 return <Show when={props.email.keywords?.['mw-followup-completed']===true}>
  <span class="list__attach" role="img" aria-label={label()} title={label()} data-testid="msg-finished-mark"><Icon name="check"/></span>
 </Show>;
}

function ownMentionAddresses(app:ReturnType<typeof useApp>):string[]{return [...(app.identities?.()??[]).map(identity=>identity.email),app.me?.()?.username??''];}

function MessageRow(props: {
  replyDraft:ReplyDraft|undefined;
  contextMenu:MessageMenu;
  onDragStart:(event:DragEvent)=>void;
  email: Email;
  top: number;
  height: number;
  index: number;
  position?: number;
  total: number;
  focused: boolean;
  selected: boolean;
  threadChild?: boolean;
  setRef: (el: HTMLButtonElement | undefined) => void;
  onClick: RowClick;
  onDblClick: RowDblClick;
}): JSX.Element {
  const app = useApp();
  const email = () => props.email;
  const prefetch=mailPrefetchEvents(trigger=>app.prefetchMessage?.(email().id,trigger)??(()=>undefined));
  return <MessageRowFrame email={email()} top={props.top} height={props.height} index={props.index} position={props.position??props.index} total={props.total} selected={props.selected} focused={props.focused}
    active={app.openEmail()?.id===email().id} threadChild={props.threadChild} replyDraftId={props.replyDraft?.id}
    buttonProps={{ref:el=>props.setRef(el), 'aria-disabled':app.listLoading(),onClick:props.onClick,onDblClick:props.onDblClick,
      draggable:dragToFolderEnabled()&&!app.listLoading(),onDragStart:props.onDragStart,onDragEnd:clearMessageDrag,
      'data-context-open':props.contextMenu.isOpen(email().id)?'true':undefined,...prefetch,
      onContextMenu:event=>props.contextMenu.open(event,email()),onKeyDown:event=>props.contextMenu.keydown(event,email())}}
    actions={<><FolderChip email={email()}/><MessageActions email={email()} onMore={event=>props.contextMenu.open(event,email())} contextOpen={props.contextMenu.isOpen(email().id)}/></>}>
    <MessageRowContent email={email()} selected={props.selected} replyDraft={props.replyDraft}/>
  </MessageRowFrame>;
}

/** Shared row geometry, state styling and accessible position for every mailbox list. */
export function MessageRowFrame(props:{email:Email;top:number;height:number;index:number;position?:number;total:number;selected:boolean;focused:boolean;active?:boolean;threadChild?:boolean|undefined;replyDraftId?:string|undefined;slotProps?:JSX.LiHTMLAttributes<HTMLLIElement>&{[key:`data-${string}`]:string|number|undefined};buttonProps?:JSX.ButtonHTMLAttributes<HTMLButtonElement>&{[key:`data-${string}`]:string|number|undefined};actions?:JSX.Element;children:JSX.Element}):JSX.Element {
 return <li {...props.slotProps} class={`list__slot ${rowCss.slot}`} data-motion-row={`m:${props.email.id}`} data-reply-draft={props.replyDraftId} role="listitem" aria-posinset={(props.position??props.index)+1} aria-setsize={props.total} style={{transform:`translateY(${props.top}px)`,height:`${props.height}px`}}>
  <button {...props.buttonProps} type="button" class={`list__row ${rowCss.row} ${a11y.focusable}`} classList={{'list__row--active':props.active===true,'list__row--pinned':props.email.pinned===true,'list__row--unread':props.email.keywords?.['$seen']!==true,'list__row--selected':props.selected,[bulk.selectedRow]:props.selected,[thread.childRow]:props.threadChild===true,[rowCss.expired]:rowExpired(props.email)}} tabindex={props.focused?0:-1} aria-current={props.active?'true':undefined} data-index={props.index} data-email-id={props.email.id} data-incoming={incomingHighlighted(props.email.id)?'true':undefined}>
   <Show when={props.email.keywords?.['$seen']!==true}><span class={a11y.srOnly}>{t('mail-unread')}</span></Show>
   <span class={a11y.srOnly}>{t('mail-row-position',{pos:(props.position??props.index)+1,total:props.total})}</span>{props.children}
  </button>{props.actions}
 </li>;
}

/** Use identical density and table geometry across single and combined mailboxes. */
export function messageRowHeight(density:Density,table:boolean,lines:PreviewLines=messagePreviewLines(),folderId=activeFolderViewId()):number {
 const line={compact:15,cozy:18,relaxed:21}[density],size=folderViewFontSize(density,folderId);
 const fontExtra=Math.max(0,size-({compact:13,cozy:14,relaxed:15}[density]))*(2+lines)*1.4;
 const delta=size-({compact:13,cozy:14,relaxed:15}[density]),textLine=({compact:16,cozy:18,relaxed:21}[density])+Math.ceil(delta*1.3),previewLine=({compact:14,cozy:16,relaxed:18}[density])+Math.ceil(delta*1.3);
 const minimum=(table?1:2)*textLine+lines*previewLine+(table?8:2*({compact:3,cozy:7,relaxed:10}[density]))+(lines>0?2:1)*({compact:1,cozy:2,relaxed:3}[density])+2+2*folderViewValue('rowSpacing',folderId);
 return Math.max(minimum,Math.ceil((table?({compact:36,cozy:44,relaxed:52}[density])+lines*line:ROW_HEIGHTS[density]+(lines-1)*line)+fontExtra+2*folderViewValue('rowSpacing',folderId)));
}

function MessageTableContent(props:{email:Email;folderId?:string|undefined;selected:boolean;previewLines:PreviewLines;metadata?:JSX.Element;hasAttachment?:boolean}):JSX.Element {
 const columns=()=>folderViewValue('columns',props.folderId);
 const value=(column:ViewColumn):JSX.Element=>{
  const email=props.email;
  switch(column){
   case 'sender':return <><SelectedMark selected={props.selected}/><PersonAvatar name={email.from?.[0]?.name??undefined} address={email.from?.[0]?.email} messageSender auth={email.mailwomanAuth}/>{displayText(senderLabel(email.from))}</>;
   case 'to':return displayText(senderLabel(email.to));case 'subject':return displayText(email.subject??t('mail-no-subject'));
   case 'received':return formatDate(email.receivedAt);case 'sent':return email.sentAt?formatDate(email.sentAt):'—';
   case 'size':return email.size===undefined?'—':formatNumber(email.size/1024,{style:'unit',unit:'kilobyte',maximumFractionDigits:1});
   case 'importance':return <PriorityMark priority={priorityOf(email)}/>;
  }
 };
 return <><For each={columns()}>{(column,index)=><span class={viewCss.cell} data-column={column} style={{'grid-column':index()+1}}>{value(column)}<Show when={index()===0}>{props.metadata}<Show when={props.email.keywords?.['$flagged']}><span data-testid="row-flagged" role="img" aria-label={t('mail-flagged')}><Icon name="flag"/></span></Show><AttachmentMark present={props.hasAttachment??hasFileAttachments(props.email)}/><FollowUpFinishedMark email={props.email}/></Show></span>}</For><Show when={props.previewLines>0}><span class={`list__preview ${rowCss.preview} ${rowCss.previewLines[props.previewLines]} ${viewCss.tablePreview}`}><EventHint hint={props.email.mailwomanCalendar}/>{displayText(messagePreviewText(props.email.preview))}</span></Show></>;
}

/** Shared row presentation for the main list and independently opened folder tabs. */
export function MessageRowContent(props:{email:Email;selected:boolean;replyDraft:ReplyDraft|undefined;sourceMetadata?:boolean;metadata?:JSX.Element;folderId?:string|undefined;previewLines?:PreviewLines}):JSX.Element {
  const app=useApp(),email=()=>props.email;
  const previewLines=()=>props.previewLines??messagePreviewLines(props.folderId??app.selectedMailboxId()??undefined);
  return <Show when={folderViewValue('style',props.folderId??activeFolderViewId())==='table'} fallback={<>
        <span class={`list__line1 ${rowCss.line1}`}>
          <SelectedMark selected={props.selected} />
          {/* isolate the sender: it shares a line with the date, so a spoofed
              display name must not reorder surrounding UI (SPEC §24). */}
          <span class={`list__sender ${rowCss.sender}`}><PersonAvatar name={email().from?.[0]?.name??undefined} address={email().from?.[0]?.email} messageSender auth={email().mailwomanAuth}/>{isolate(displayText(senderLabel(email().from)))}</span>
          <Show when={email().keywords?.['$flagged'] === true}>
            <span class={`list__flag ${bulk.flagMark}`} data-testid="row-flagged" role="img" aria-label={t('mail-flagged')}>
              <Icon name="flag" />
            </span>
          </Show>
          <Show when={email().pinned === true}>
            <span class="list__pin" aria-label={t('mail-pinned')}><Icon name="pin" /></span>
          </Show>
          <Show when={props.sourceMetadata!==false}><MentionMark mentioned={mentionsAny(email().mailwomanMentions,ownMentionAddresses(app))}/></Show>
          <PriorityMark priority={priorityOf(email())}/>
          <AttachmentMark present={hasFileAttachments(email())}/>
          <FollowUpFinishedMark email={email()}/>
          <Show when={email().keywords?.['$answered'] === true}>
            <span class="list__attach" data-testid="row-answered" role="img" aria-label={t('mail-answered')} title={t('mail-answered')}><Icon name="reply" /></span>
          </Show>
          <Show when={email().keywords?.['$forwarded'] === true}>
            <span class="list__attach" data-testid="row-forwarded" role="img" aria-label={t('mail-forwarded')} title={t('mail-forwarded')}><Icon name="forward" /></span>
          </Show>
          <Show when={props.replyDraft}><ReplyDraftIndicator/></Show>
          {props.metadata}
          <span class={`list__date ${rowCss.date}`}>{formatDate(email().receivedAt)}</span>
        </span>
        <span class="list__subject">{displayText(email().subject ?? t('mail-no-subject'))}</span>
        <Show when={previewLines()>0}><span class={`list__preview ${rowCss.preview} ${rowCss.previewLines[previewLines()]}`}><EventHint hint={email().mailwomanCalendar} />{displayText(messagePreviewText(email().preview))}</span></Show>
        <Show when={props.sourceMetadata!==false}><TagChips email={email()} /></Show>
  </>}><MessageTableContent email={email()} selected={props.selected} previewLines={previewLines()} folderId={props.folderId??activeFolderViewId()} metadata={props.metadata}/></Show>;
}

/**
 * A slot for a row inside the query but not yet fetched (L4).
 *
 * It is the same height as a real row, so the scrollbar does not jump when the
 * page arrives, and it carries `aria-busy` so a screen reader announces the slot
 * as pending rather than as an empty message. It is NOT focusable: the roving
 * cursor stays inside loaded rows, because focusing a slot with no message would
 * announce nothing and strand the cursor.
 */
function PlaceholderRow(props: { top: number; height: number; index: number; total: number|null;table:boolean;preview:boolean }): JSX.Element {
  return (
    <li
      class={`list__slot list__slot--pending ${rowCss.slot}`}
      role={props.total===null?'presentation':'listitem'}
      aria-hidden={props.total===null?true:undefined}
      aria-busy="true"
      aria-posinset={props.total===null?undefined:props.index + 1}
      aria-setsize={props.total??undefined}
      style={{ transform: `translateY(${props.top}px)`, height: `${props.height}px` }}
    >
      <span class={a11y.srOnly}>{t('mail-loading')}</span>
      <div aria-hidden="true" data-skeleton="message-row" class={`${props.table?listLoadingCss.table:loadingCss.messageSkeleton} ${listLoadingCss.row}`}>
        <Show when={props.table} fallback={
          <>
            <div class={loadingCss.messageSkeletonHead}>
              <span class={`${loadingCss.messageSkeletonAvatar} ${loadingCss.skeletonPulse}`}/>
              <span class={`${loadingCss.skeletonLine} ${loadingCss.skeletonPulse} ${listLoadingCss.sender}`}/>
              <span class={`${loadingCss.messageSkeletonDate} ${loadingCss.skeletonPulse}`}/>
            </div>
            <span class={`${loadingCss.skeletonLine} ${loadingCss.skeletonPulse} ${listLoadingCss.subject}`}/>
            <Show when={props.preview}><span class={`${loadingCss.skeletonLine} ${loadingCss.messageSkeletonDim} ${loadingCss.skeletonPulse} ${listLoadingCss.preview}`}/></Show>
          </>
        }>
          <span class={`${loadingCss.skeletonLine} ${loadingCss.skeletonPulse} ${listLoadingCss.subject}`}/>
          <span class={`${loadingCss.skeletonLine} ${loadingCss.skeletonPulse} ${props.preview?listLoadingCss.preview:listLoadingCss.subjectWithoutPreview}`}/>
          <span class={`${loadingCss.messageSkeletonDate} ${loadingCss.skeletonPulse} ${listLoadingCss.date}`}/>
        </Show>
      </div>
    </li>
  );
}

/** A collapsed conversation head (W2): the disclosure toggle sits beside the
 *  primary row; the primary row opens the latest message (like any message row),
 *  the toggle expands/collapses the members in place. */
function ThreadHeadRow(props: {
  replyDraft:ReplyDraft|undefined;answered:boolean;forwarded:boolean;
  contextMenu:MessageMenu;
  onDragStart:(event:DragEvent)=>void;
  row: ThreadVisualRow;
  mentioned?:boolean;
  top: number;
  height: number;
  index: number;
  total: number;
  focused: boolean;
  selected: boolean;
  setRef: (el: HTMLButtonElement | undefined) => void;
  onToggle: () => void;
  onClick: RowClick;
  onDblClick: RowDblClick;
}): JSX.Element {
  const app = useApp();
  const rep = () => props.row.email;
  const prefetch=mailPrefetchEvents(trigger=>app.prefetchMessage?.(rep().id,trigger)??(()=>undefined));
  const active = () => app.openEmail()?.id === rep().id;
  return (
    <li
      class={`list__slot ${rowCss.slot} ${thread.headSlot}`}
      data-motion-row={`h:${props.row.key}`}
      data-reply-draft={props.replyDraft?.id}
      role="listitem"
      aria-posinset={props.index + 1}
      aria-setsize={props.total}
      style={{ transform: `translateY(${props.top}px)`, height: `${props.height}px` }}
    >
      <button
        type="button"
        class={`${thread.toggle} ${a11y.focusable}`}
        aria-expanded={props.row.expanded}
        aria-label={
          props.row.expanded
            ? t('mail-thread-collapse', { count: props.row.count })
            : t('mail-thread-expand', { count: props.row.count })
        }
        data-testid="thread-toggle"
        onClick={props.onToggle}
      >
        <Icon name={props.row.expanded ? 'chevronDown' : 'chevron'} />
      </button>
      <button
        type="button"
        ref={(el) => props.setRef(el)}
        aria-disabled={app.listLoading()}
        class={`list__row ${rowCss.row} ${thread.headRow} ${a11y.focusable}`}
        classList={{
          'list__row--active': active(),
          'list__row--unread': props.row.unread,
          'list__row--selected': props.selected,
          [bulk.selectedRow]: props.selected,
          [rowCss.expired]: rowExpired(rep()),
        }}
        tabindex={props.focused ? 0 : -1}
        aria-current={active() ? 'true' : undefined}
        data-index={props.index}
        data-testid="thread-head"
        onClick={(e) => props.onClick(e)}
        onDblClick={(e) => props.onDblClick(e)}
        draggable={dragToFolderEnabled()&&!app.listLoading()} onDragStart={props.onDragStart} onDragEnd={clearMessageDrag}
        data-email-id={rep().id} data-incoming={incomingHighlighted(rep().id)?'true':undefined} data-context-open={props.contextMenu.isOpen(rep().id)?'true':undefined} {...prefetch} onContextMenu={e=>props.contextMenu.open(e,rep(),true)} onKeyDown={e=>props.contextMenu.keydown(e,rep(),true)}
      >
        <Show when={props.row.unread}>
          <span class={a11y.srOnly}>{t('mail-unread')}</span>
        </Show>
        <span class={a11y.srOnly}>{t('mail-row-position', { pos: props.index + 1, total: props.total })}</span>
        <Show when={folderViewValue('style')==='table'} fallback={<>
        <span class={`list__line1 ${rowCss.line1}`}>
          <SelectedMark selected={props.selected} />
          <span class={`list__sender ${rowCss.sender}`}><PersonAvatar name={rep().from?.[0]?.name??undefined} address={rep().from?.[0]?.email} messageSender auth={rep().mailwomanAuth}/>{isolate(displayText(senderLabel(rep().from)))}</span>
          <span class={thread.count} aria-label={t('mail-thread-count', { count: props.row.count })}>
            {props.row.count}
          </span>
          <MentionMark mentioned={props.mentioned===true}/>
          <PriorityMark priority={props.row.priority ?? priorityOf(rep())}/>
          <AttachmentMark present={hasFileAttachments(props.row)}/>
          <FollowUpFinishedMark email={rep()}/>
          <Show when={props.answered}><span class="list__attach" data-testid="row-answered" role="img" aria-label={t('mail-answered')} title={t('mail-answered')}><Icon name="reply"/></span></Show>
          <Show when={props.forwarded}><span class="list__attach" data-testid="row-forwarded" role="img" aria-label={t('mail-forwarded')} title={t('mail-forwarded')}><Icon name="forward"/></span></Show>
          <Show when={props.replyDraft}><ReplyDraftIndicator/></Show>
          <span class={`list__date ${rowCss.date}`}>{formatDate(rep().receivedAt)}</span>
        </span>
        <span class="list__subject">{displayText(rep().subject ?? t('mail-no-subject'))}</span>
        <Show when={messagePreviewLines(app.selectedMailboxId()??undefined)>0}><span class={`list__preview ${rowCss.preview} ${rowCss.previewLines[messagePreviewLines(app.selectedMailboxId()??undefined)]}`}><EventHint hint={rep().mailwomanCalendar} />{displayText(messagePreviewText(rep().preview))}</span></Show>
        </>}><MessageTableContent email={rep()} selected={props.selected} previewLines={messagePreviewLines(app.selectedMailboxId()??undefined)} hasAttachment={hasFileAttachments(props.row)} metadata={<span class={thread.count}>{props.row.count}</span>}/></Show>
      </button>
      <FolderChip email={rep()}/>
      <MessageActions email={rep()} onMore={e=>props.contextMenu.open(e,rep(),true)} contextOpen={props.contextMenu.isOpen(rep().id)}/>
    </li>
  );
}

/** The always-visible view toolbar: the reading-pane position control (W3). */
function ListToolbar(props:{order:MessageOrderController;scope:()=>string;selecting:boolean;toggleSelection:()=>void;hideReadingPane?:boolean;hideSelectionToggle?:boolean;hideOrderControl?:boolean;goToTop?:(()=>void)|undefined}): JSX.Element {
  return (
    <div class={thread.toolbar} role="group" aria-label={t('mail-view-options')}>
      <Show when={!props.hideSelectionToggle}><button type="button" class={`${thread.segBtn} ${a11y.focusable}`} aria-label={t('mail-select-messages')} aria-pressed={props.selecting} onClick={props.toggleSelection}><Icon name="bulkSelect"/></button></Show>
      <Show when={props.goToTop}>{goToTop=><button type="button" class={`${thread.segBtn} ${a11y.focusable}`} data-testid="list-go-to-top" aria-label={t('mail-go-to-top')} title={t('mail-go-to-top')} onClick={()=>goToTop()()}><Icon name="chevronUp"/></button>}</Show>
      <Show when={!props.hideOrderControl}><MessageOrderMenu order={props.order} scope={props.scope}/></Show><EmptyTrash/><Show when={!props.hideReadingPane}><ReadingPaneControl/></Show>
    </div>
  );
}

// Test seam: a weak handle on the most recently mounted list's row-ref map, so
// a spec can assert the map stays bounded by the mounted window instead of
// growing to one entry per row ever scrolled past. Weak so the seam itself
// retains nothing once the list unmounts. Not read by application code.
let liveRowEls: WeakRef<Map<string, HTMLButtonElement>> | undefined;

/** Test-only: how many row refs the mounted list holds (-1 when none is up). */
export function rowRefCount(): number {
  return liveRowEls?.deref()?.size ?? -1;
}

/**
 * `onOpenMessage`: a plain activation (click, tap, Enter, `next`/`previous`).
 * `onOpenMessageTab`: an explicit ask for a tab (double-click, the `openInTab`
 * shortcut); without it those fall back to `onOpenMessage`. Where each goes is
 * the host's decision (t74: Mailbox routes by the reading pane).
 */
export function MessageList(props: { onOpenReplyDraft?:(id:string)=>void;hideReadingPane?:boolean; hideSelectionToggle?:boolean; hideOrderControl?:boolean; selectionMode?:()=>boolean; onSelectionModeChange?:(enabled:boolean)=>void; selectionReset?:()=>number; onOpenMessage?: (id: string) => void; onOpenMessageTab?: (id: string) => void; onCompose?: (initial:ComposeInitial)=>void;
  /** A retained list may navigate for its own reader, never for a different workspace. */
  shortcutContext?: () => 'list' | { readerId: string; tab: boolean } | null;
  /** t109: a message to bring to the top once the list has loaded (a reload's scroll anchor); one that is not loaded is skipped. */
  restoreAnchor?: () => string | null;
  /** Seed the chrome motion observer after a programmatic position change. */
  onScrollPositionRestored?: (viewport: HTMLElement) => void;
  /** t109: the message in the top row as the user scrolls (null at the top). */
  onAnchorChange?: (id: string | null) => void } = {}): JSX.Element {
  const app = useApp();
  const order=createMessageOrder(()=>app.showToast('error',t('mail-list-order-error')));
  const orderScope=()=>`${app.accountId()}:${preferenceAccount()?.generation}:${app.selectedMailboxId()}`;
  const orderContext=createContextMenu({label:()=>t('mail-view-options'),scope:orderScope,actions:()=>[order.contextAction()]});
  function backgroundContext(event:MouseEvent):void {
    const target=event.target as Element|null;
    if(event.defaultPrevented||!target||target.closest('button,input,select,textarea,[contenteditable="true"],.list__row,.msg-more__toggle'))return;
    orderContext.open(event);
  }

  const replyDrafts=createReplyDraftIndex(app.accountId);
  // A sibling's draft also appears in the flat row's context menu. Avoid
  // indexing every message until there are drafts, even in conversation mode.
  const hasDrafts = createMemo(() => replyDrafts().size > 0);
  const messageThreads = createMemo(() => {
    const byId = new Map<string, string>();
    if (hasDrafts()) for (const email of app.listMessages()) byId.set(email.id, threadKey(email));
    return byId;
  });
  const threadDrafts=createMemo(()=>{const result=new Map<string,ReplyDraft>();for(const draft of replyDrafts().values()){const key=messageThreads().get(draft.emailId);if(key&&(!result.has(key)||result.get(key)!.savedAt<draft.savedAt))result.set(key,draft);}return result;});
  const summaries = createMemo(() => conversationsEnabled()
    ? indexThreadSummaries(app.listMessages(), ownMentionAddresses(app))
    : undefined);
  const [contextEmail,setContextEmail]=createSignal<Email>();
  const [contextThread,setContextThread]=createSignal(false);
  const contextMenu=createMessageContextMenu(contextEmail,{replyDraft:id=>replyDrafts().get(id)??(()=>{const key=messageThreads().get(id);return key?threadDrafts().get(key):undefined;})(),...(props.onOpenReplyDraft?{onOpenReplyDraft:props.onOpenReplyDraft}:{})},undefined,{threadMode:()=>contextThread()&&conversationsEnabled(),threadMembers:email=>app.listMessages().filter(member=>threadKey(member)===threadKey(email))},{onOpenMessage:id=>open(id),...(props.onOpenMessageTab?{onOpenMessageTab:(id:string)=>openTab(id)}:{})});
  const messageMenu:MessageMenu={open:(event,email,thread=false)=>{setContextThread(thread);setContextEmail(email);contextMenu.open(event);},keydown:(event,email,thread=false)=>{if(event.key==='ContextMenu'||(event.shiftKey&&event.key==='F10')){setContextThread(thread);setContextEmail(email);contextMenu.keydown(event);}},isOpen:id=>contextMenu.isOpen()&&contextEmail()?.id===id};
  const [localSelecting,setLocalSelecting]=createSignal(false);
  const selecting=()=>props.selectionMode?.()??localSelecting();
  const setSelecting=(value:boolean|((previous:boolean)=>boolean)):boolean=>{const next=typeof value==='function'?value(selecting()):value;setLocalSelecting(next);props.onSelectionModeChange?.(next);return next;};
  createEffect(()=>{app.accountId();app.selectedMailboxId();setSelecting(false);});
  const [scrollTop, setScrollTop] = createSignal(0);
  const [scrollLeft,setScrollLeft]=createSignal(0);
  const [autoFillPaused, setAutoFillPaused] = createSignal(false);
  // jsdom reports 0 for clientHeight; fall back to a sane viewport so tests
  // (and first paint before layout) still mount a window of rows.
  const [viewportH, setViewportH] = createSignal(600);
  // Roving keyboard cursor over the FULL list (independent of which rows are
  // currently mounted); defaults to the first row.
  const [cursor, setCursor] = createSignal(0);
  // Expanded conversation keys (W2). Toggling re-derives the visual rows.
  const [expanded, setExpanded] = createSignal<ReadonlySet<string>>(new Set());
  // Where a Shift+click or Shift+Arrow range starts: the row last clicked or
  // toggled. Identity survives virtual unmounts, page replacements and inserted rows.
  interface SelectionAnchor {rowId:string;emailId:Id}
  const selectionAnchor=(row:ThreadVisualRow):SelectionAnchor=>({rowId:rowId(row),emailId:row.email.id});
  const [anchor, setAnchor] = createSignal<SelectionAnchor | null>(null);
  let rangeAdded:Id[]=[];
  let rangeController:AbortController|undefined;let selectingAll=false;
  const [rangePending,setRangePending]=createSignal(false);
  const rangeToast=createBackgroundLoadToast({id:`mail-selection:${Math.random().toString(36).slice(2)}`,testId:'mail-selection-loading'});
  function cancelPendingRange():void{selectingAll=false;rangeController?.abort();rangeController=undefined;setRangePending(false);rangeToast.cancel();}
  function resetRange():void {
    cancelPendingRange();
    setAnchor(null);
    rangeAdded=[];
  }
  createEffect(on(()=>props.selectionReset?.()??0,()=>{
    resetRange();
    setSelecting(false);
  },{defer:true}));
  async function selectAllMatching():Promise<void>{
    if(selectingAll||app.listLoading())return;
    resetRange();
    const controller=new AbortController();rangeController=controller;selectingAll=true;setRangePending(true);rangeToast.start(t('mail-selecting-all',{count:0}));
    try{
      const snapshot=await app.captureMatchingMessages(controller.signal,count=>{if(rangeController===controller)rangeToast.start(t('mail-selecting-all',{count}));});
      await snapshot.verify(controller.signal);
      if(rangeController!==controller||!snapshot.current())return;
      rangeController=undefined;selectingAll=false;setRangePending(false);rangeToast.finish();app.setSelection(snapshot.messages.map(message=>message.id),snapshot.messages);
    }catch{if(rangeController===controller){rangeController=undefined;selectingAll=false;setRangePending(false);rangeToast.finish(controller.signal.aborted?undefined:t('mail-select-all-failed'));}}
  }
  createEffect(on(()=>JSON.stringify([orderScope(),app.searchActive(),app.search?.(),order.value(),order.group(),messageTimeZone(),app.inboxTab(),app.focusedInboxShown()]),resetRange));
  createEffect(on(app.selectedIds,()=>{if(rangeController)cancelPendingRange();},{defer:true}));
  onCleanup(cancelPendingRange);

  const tableMode=()=>folderViewValue('style')==='table';
  const rowHeight = (): number => messageRowHeight(app.density(),tableMode(),messagePreviewLines(app.selectedMailboxId()??undefined));
  // The FLAT list folded into visual rows (singletons + conversation heads/members).
  const grouping=createMemo(()=>groupMessageRows(visibleRows(app.listMessages()) as Email[],expanded(),order.group(),rowHeight(),messageTimeZone(),conversationsEnabled()));
  const rows=()=>grouping().rows;
  const rangeOffset=()=>Math.max(0,app.loadedRange().start);
  const directPaging=()=>order.group()==='none'&&!conversationsEnabled();
  const rowTop=(index:number)=>rangeOffset()*rowHeight()+groupedRowTop(grouping(),index,rowHeight());
  const indexAt=(top:number)=>groupedIndexAt(grouping(),Math.max(0,top-rangeOffset()*rowHeight()),rowHeight());
  // How many slots the list spans: the loaded rows plus the query's unfetched
  // tail. This is what makes the scrollbar and `aria-setsize` describe the FOLDER
  // rather than the page — before paging they described `rows().length`, so a
  // 20 000-message folder announced "1 of 50" behind a 3 600px scrollbar.
  const spanRows = createMemo(() => rangeOffset()+(!app.hasMore() || app.loadMoreFailed?.() === true ? rows().length : projectedRowCount(rows().length, app.total(), app.loadedRange().end)));
  // An unknown query total stays unknown. Reserve only one viewport of
  // continuation space while more may exist. Keeping it between requests
  // avoids repeatedly shrinking and growing the scrollbar during paging.
  const loadingTail=()=>app.total()===null&&app.hasMore()&&!autoFillPaused()&&app.loadMoreFailed?.()!==true?Math.ceil(viewportH()/rowHeight()):0;
  // `computeWindow` returns a fresh object every call, so without a comparator
  // this memo notifies on every scroll EVENT — including the many that leave
  // the mounted slice unchanged — and rebuilt the whole window each time.
  const win = createMemo(
    () => directPaging()?computeWindow(scrollTop(),viewportH(),rowHeight(),spanRows()+loadingTail()):groupedWindow(grouping(),scrollTop(),viewportH(),rowHeight(),spanRows()+loadingTail()),
    undefined,
    { equals: sameWindow },
  );
  // Which of the mounted slots have rows and which are still pending.
  const split = createMemo(() => splitWindow({...win(),startIndex:Math.max(0,win().startIndex-rangeOffset()),endIndex:Math.max(0,win().endIndex-rangeOffset())}, rows().length));

  // ── selection over visual rows (t28-e16) ────────────────────────────────
  function idsOf(row: ThreadVisualRow): Id[] {
    return row.kind === 'head' ? (summaries()?.get(row.key)?.ids ?? [row.email.id]) : [row.email.id];
  }
  function isSelected(row: ThreadVisualRow): boolean {
    const sel = app.selectedIds();
    if (sel.size === 0) return false;
    return idsOf(row).every((id) => sel.has(id));
  }
  /** Replace the previous Shift range while preserving independently picked rows. */
  function selectRange(from: SelectionAnchor, to: number): void {
    const all = rows();
    const start=positionOf(from.rowId),target=all[to];
    if(!target)return;
    const previousRange=new Set(rangeAdded);
    const base=new Set([...app.selectedIds()].filter(id=>!previousRange.has(id)));
    if(start<0){
      const controller=new AbortController();rangeController=controller;setRangePending(true);rangeToast.start(t('mail-selecting-range'));
      void app.resolveSelectionRange(from.emailId,target.email.id,controller.signal).then(headers=>{
        if(rangeController!==controller||controller.signal.aborted)return;
        const visible=visibleRows(headers),ids=visible.map(message=>message.id);
        rangeAdded=ids.filter(id=>!base.has(id));rangeController=undefined;setRangePending(false);rangeToast.finish();
        app.setSelection([...base,...ids],visible);
      }).catch(()=>{if(rangeController===controller){rangeController=undefined;setRangePending(false);rangeToast.finish(t('mail-select-range-failed'));}});
      return;
    }
    const lo = Math.max(0, Math.min(start, to));
    const hi = Math.min(all.length - 1, Math.max(start, to));
    const ids = all.slice(lo, hi + 1).flatMap(idsOf);
    rangeAdded=ids.filter(id=>!base.has(id));
    app.setSelection([...base,...ids]);
  }
  const open = (id: Id): void => void (props.onOpenMessage ? props.onOpenMessage(id) : app.openMessage(id));
  const openTab = (id: Id): void => { if (props.onOpenMessageTab) props.onOpenMessageTab(id); else open(id); };
  function onRowClick(e: MouseEvent, index: number, row: ThreadVisualRow): void {
    if (app.listLoading()) return;
    cancelPendingRange();
    setCursor(index);
    const action = classifyRowClick(e, { modifierSelection: modifierSelectionEnabled(), selecting: selecting() });
    if (action === 'range') {
      if(anchor()===null)setAnchor(selectionAnchor(row));
      selectRange(anchor()!, index);
      return;
    }
    setAnchor(selectionAnchor(row));
    rangeAdded=[];
    if (action === 'toggle') {
      app.toggleSelection(idsOf(row));
      return;
    }
    // The second click of a double-click: the first one opened the message.
    if (action === 'ignore') return;
    app.clearSelection();
    open(row.email.id);
  }
  function onRowDblClick(e: MouseEvent, row: ThreadVisualRow): void {
    if (app.listLoading() || !dblClickOpensTab(e, { selecting: selecting() })) return;
    openTab(row.email.id);
  }

  function dragRow(event:DragEvent,row:ThreadVisualRow):void {
    const selected=app.selectedIds();
    const ids=idsOf(row);
    const targets=ids.some(id=>selected.has(id))?[...selected]:ids;
    if(targets.length>1000){event.preventDefault();app.showToast('error',t('mail-drag-too-many',{count:1000}));return;}
    beginMessageDrag(event,app.accountId(),targets);
  }

  let scroller: HTMLDivElement | undefined;
  let listHost: HTMLElement | undefined;
  const [hostVisible, setHostVisible] = createSignal(false);
  const [viewportVisible, setViewportVisible] = createSignal(false);
  function attachListHost(element: HTMLElement): void {
    listHost = element;
    const stopSelectAll=registerMailSelectAllTarget({kind:'list',element:()=>listHost,available:()=>hostVisible()&&app.online()&&!app.listLoading()&&!matchingMessageBusy()&&app.accountId()!==null,run:selectAllMatching});onCleanup(stopSelectAll);
    const stop = observeListViewport(element, height => setHostVisible(height > 0));
    onCleanup(stop);
  }
  function attachScroller(element: HTMLDivElement): void {
    scroller = element;
    const stop = observeListViewport(element, height => { setViewportVisible(height > 0); if (height > 0) setViewportH(height); });
    onCleanup(() => { stop(); if (scroller === element) scroller = undefined; });
  }
  /** `mail.showGoToTop`: back to the first message of the list as loaded (no reload); instant under reduced motion. */
  function goToTop(): void {
    if (!scroller) return;
    const still = (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) || document.documentElement.hasAttribute('data-reduced-motion');
    if (typeof scroller.scrollTo === 'function') scroller.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
    else scroller.scrollTop = 0;
    setCursor(0);
  }
  // Load-time measurement (perf/clientTiming.ts): folder open starts here, the list reports its state.
  createEffect(on(() => app.selectedMailboxId(), () => noteFolderSelected(), { defer: true }));
  createEffect(() => noteMailboxList(app.listLoading(), rows().length));
  function resetListPosition(): void {
    // The browser may not yet have dispatched a pending scroll event.
    if (scroller) scroller.scrollTop = 0;
    setScrollTop(0);
    setCursor(0);
  }
  createEffect(on(app.listLoading, (busy, previous) => {
    if (!busy && previous) resetListPosition();
  }));
  // Cached pages skip the loading state. Reset before render effects start
  // replacing rows so the scroll write doesn't flush their pending layout.
  createComputed(on(() => (app.firstPageEpoch as (() => number) | undefined)?.() ?? 0, resetListPosition, { defer: true }));
  // After the reset above: a restored anchor lands once its rows are in.
  createEffect(on(() => props.restoreAnchor?.() ?? null, (id) => { if (id !== null) { pendingAnchor = id; queueMicrotask(applyAnchor); } }));
  createEffect(on([rows, app.listLoading], () => { if (pendingAnchor !== null) queueMicrotask(applyAnchor); }));
  // Keyed by ROW IDENTITY, not index. Two reasons: `<For>` is reference-keyed,
  // so a reused row object keeps its DOM node and its entry; and once paging
  // prepends rows every index shifts under an index-keyed map, resolving focus
  // to the wrong row or a detached node. The row `key` is the *thread* key —
  // shared by a head and its children — so it is not a usable identity here.
  // Entries are dropped in each row's `onCleanup`: Solid does not invoke a
  // `ref` callback on dispose, so nothing else would ever remove them.
  const rowEls = new Map<string, HTMLButtonElement>();
  liveRowEls = new WeakRef(rowEls);
  // The visual rows by their stable id (t44). `rows()` is rebuilt from scratch on
  // every list change (a mark-read, a sync, a flag), so the window below is keyed
  // by these ids, not by row objects: a keyed-by-object `<For>` remounted every
  // row on each change, focus fell to <body> and the arrow keys went dead.
  const rowIndex = createMemo(() => indexVisualRows(rows()));
  const positionOf = (id: string) => rowIndex().positions.get(id) ?? -1;
  const rowById = (id: string) => rows()[positionOf(id)];
  // The id of the row that last held focus while focus is still in the list, so
  // a row removed under the focus (trashed, moved) hands it to its neighbour.
  let focusedRowId: string | null = null;
  const focusedRowEl = (): [string, HTMLButtonElement] | undefined => {
    const active = document.activeElement;
    for (const entry of rowEls) if (entry[1] === active) return entry;
    return undefined;
  };
  createEffect(on(rows, (all) => {
    const held = focusedRowEl();
    if (held !== undefined) {
      // Keep the roving cursor on the focused message when rows above it come or go.
      const at = positionOf(held[0]);
      if (at >= 0 && at !== cursor()) setCursor(at);
      return;
    }
    const lost = focusedRowId;
    const active = document.activeElement;
    if (lost === null || rowById(lost) || (active !== null && active !== document.body)) return;
    focusedRowId = null;
    if (all.length > 0) moveCursor(Math.min(cursor(), all.length - 1));
  }, { defer: true }));
  function onListFocusIn(e: FocusEvent): void {
    const entry = focusedRowEl();
    if (entry !== undefined && entry[1] === e.target) {
      focusedRowId = entry[0];
      // Context-menu restoration and keyboard focus need not pass through a
      // row click. A removed focused row must hand focus to its real neighbour,
      // rather than scroll back to an unrelated old roving cursor.
      const index=Number(entry[1].dataset['index']);
      if(Number.isInteger(index)&&index>=0&&index<rows().length)setCursor(index);
    }
  }
  function onListFocusOut(e: FocusEvent): void {
    const next = e.relatedTarget;
    if (next instanceof Node && scroller?.contains(next)) return;
    const left = e.target;
    // Focus that moves elsewhere, or a blur that keeps the row in the document,
    // is the user leaving the list; a row removed from the document is not.
    if (next !== null) focusedRowId = null;
    else setTimeout(() => { if (left instanceof Node && left.isConnected && !scroller?.contains(document.activeElement)) focusedRowId = null; }, 0);
  }

  function toggleThread(key: string): void {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  // Fill the measured viewport on arrival/resize, then prefetch near the loaded
  // edge on a scroll gesture. The state slice retains page-size and exhaustion
  // policy; this layer only decides when the visible list needs another page.
  const pagingScope = createMemo(() => JSON.stringify([app.accountId(),preferenceAccount()?.generation,app.selectedMailboxId(),app.searchActive(),app.search?.(),settings()['mail.messageListOrder']?.value,order.group(),messageTimeZone()]));
  let lastPageExtent: string | undefined;
  let pagingDisposed = false;
  let noVisualProgress = 0;
  let autoRequest: { scope: string } | undefined;
  // A pause must survive layout changes caused by its own continuation button.
  createEffect(on([pagingScope, rowHeight], () => { noVisualProgress = 0; setAutoFillPaused(false); }));
  onCleanup(() => { pagingDisposed = true; });
  function maybeLoadMore(prefetch = false): void {
    const scope = pagingScope();
    if (pagingDisposed || autoFillPaused() || autoRequest?.scope === scope || !app.online() || app.loadingMore() || app.listLoading() || app.loadMoreFailed?.() === true) return;
    // A cached first page can already contain the entire folder. Reading
    // clientHeight here flushes layout before the browser paints the new rows.
    // Keep measuring partial windows, including jumps back from the final page.
    if (!app.hasMore() && rangeOffset() === 0 && (scrollTop() === 0 || !directPaging() || scrollTop() < rows().length * rowHeight())) return;
    const host = scroller ?? listHost;
    // Hidden retained lists have no viewport to fill, including scroll events
    // delivered by a layout change while the list is hidden.
    if (!host?.isConnected || host.clientHeight <= 0) return;
    // A replacement folder can mount before ResizeObserver delivers its first
    // notification; never fill it using the previous folder's container height.
    const height = scroller?.clientHeight || viewportH();
    const first=Math.floor(Math.max(0,scrollTop())/rowHeight());
    const visible=Math.ceil(height/rowHeight()),buffer=Math.max(LOAD_MORE_SLACK,visible*2);
    // A long scrollbar jump fetches the visible window directly instead of
    // walking every intervening page. Grouped/conversation rows retain their
    // sequential mapping because their visual offsets differ from query IDs.
    const jump=directPaging()&&(first<rangeOffset()||first>=rangeOffset()+rows().length+visible);
    if(!jump&&!app.hasMore())return;
    if (!jump&&!(prefetch ? win().endIndex >= rangeOffset()+rows().length - buffer : (order.group()==='none'?viewportNeedsPage(Math.max(0,scrollTop()-rangeOffset()*rowHeight()),height,rowHeight(),rows().length):win().endIndex>=rows().length))) return;
    const size=Math.max(50,Math.min(200,visible*3));
    const page=jump?{position:Math.max(0,first-Math.min(6,visible)),limit:size}:{limit:size};
    const extent = JSON.stringify([pagingScope(),app.loadedRange(),rows().length]);
    // State normally exhausts a no-progress page. Also avoid reissuing the same
    // automatic continuation if a transport refuses it without changing state.
    if (extent === lastPageExtent) return;
    lastPageExtent = extent;
    const request = { scope }, before = rows().length;
    autoRequest = request;
    const heldScroll=scroller?.scrollTop,heldIndex=indexAt(heldScroll??0),heldRow=rows()[heldIndex];
    const heldId=heldRow?rowId(heldRow):undefined,heldTop=rowTop(heldIndex);
    void app.loadMore(page).finally(() => {
      if (pagingDisposed || pagingScope() !== scope || autoRequest !== request) return;
      // Expanding a conversation above the viewport must not push the row
      // being read away. Do not undo a scroll gesture made during the fetch.
      if(!jump&&scroller&&scroller.scrollTop===heldScroll&&heldId){
        const index=positionOf(heldId);
        if(index>=0){const delta=rowTop(index)-heldTop;if(delta){scroller.scrollTop+=delta;props.onScrollPositionRestored?.(scroller);setScrollTop(scroller.scrollTop);}}
      }
      // New messages can fold into the same collapsed conversation or remain
      // hidden. Four pages without visual growth are enough for one automatic
      // fill; leave the next continuation to an explicit user action.
      noVisualProgress = jump||rows().length > before ? 0 : noVisualProgress + 1;
      if (noVisualProgress >= 4) setAutoFillPaused(true);
      autoRequest = undefined;
      queueMicrotask(() => { if (!pagingDisposed && pagingScope() === scope) maybeLoadMore(); });
    });
  }
  function resumeViewportFill(): void {
    noVisualProgress = 0; lastPageExtent = undefined; setAutoFillPaused(false); maybeLoadMore();
  }

  // Re-evaluate after every state change that can leave the viewport at the
  // end with nothing in flight (a page landed, a refresh superseded the append,
  // the window grew). Scroll events alone miss those, which left the skeleton
  // tail up with no request behind it.
  createEffect(() => {
    const scope = pagingScope();
    void [rows().length, scrollTop(), viewportH(), hostVisible(), viewportVisible(), rowHeight(), app.loadingMore(), app.online(), app.hasMore()];
    if (app.listLoading()) { lastPageExtent = undefined; noVisualProgress = 0; setAutoFillPaused(false); return; }
    if (app.loadMoreFailed?.() === true) return;
    queueMicrotask(() => { if (!pagingDisposed && pagingScope() === scope) maybeLoadMore(); });
  });

  function onScroll(): void {
    if (scroller !== undefined) {
      // Read layout before moving the virtual window changes the mounted rows.
      const top=scroller.scrollTop,height=scroller.clientHeight;
      setScrollLeft(scroller.scrollLeft);
      const focused=focusedRowEl();
      if(focused){const index=positionOf(focused[0]);const position=rowTop(index);if(position+rowHeight()<top||position>top+(height||viewportH())){focusedRowId=null;focused[1].blur();}}
      setScrollTop(top);
      if (height > 0) setViewportH(height);
      reportAnchor();
    }
    maybeLoadMore(true);
  }
  // t109: the scroll position is kept as the top row's message, not pixels, so
  // it survives a density change and rows arriving above it.
  let pendingAnchor: string | null = null;
  let reportedAnchor: string | null | undefined;
  // Go to reply / forward / folder indicator: centre the requested row, move the cursor to it and flash it.
  let flashTimer:ReturnType<typeof setTimeout>|undefined;
  onCleanup(()=>clearTimeout(flashTimer));
  function applyFocusRequest(): void {
    const request = focusRequest();
    if (request === null || app.listLoading() || scroller === undefined) return;
    let index = rows().findIndex((row) => row.email.id === request.emailId && row.kind !== 'head');
    if (index < 0) {
      index = rows().findIndex((row) => row.kind === 'head' && idsOf(row).includes(request.emailId));
      const head = index < 0 ? undefined : rows()[index]!;
      // The reply is in this conversation: open the conversation; the rows change and the request is applied again.
      if (head !== undefined && request.thread === true && !head.expanded) { toggleThread(head.key); return; }
    }
    if (index < 0) return;
    clearFocusRequest();
    const view = scroller.clientHeight || viewportH();
    scroller.scrollTop = Math.max(0, rowTop(index) - (view - rowHeight()) / 2);
    props.onScrollPositionRestored?.(scroller);
    setScrollTop(scroller.scrollTop);
    setCursor(index);
    const host = scroller;
    const flash = (attempt = 0): void => {
      const row = Array.from(host.querySelectorAll<HTMLElement>('.list__row')).find((value) => value.dataset['emailId'] === request.emailId) ?? host.querySelector<HTMLElement>(`.list__row[data-index="${index}"]`);
      if (!row) { if (attempt < 5) setTimeout(() => flash(attempt + 1), 30); return; }
      row.focus({ preventScroll: true });
      row.removeAttribute('data-flash'); void row.offsetWidth; row.setAttribute('data-flash', 'true');
      clearTimeout(flashTimer);
      flashTimer = setTimeout(() => row.removeAttribute('data-flash'), 1600);
    };
    queueMicrotask(() => flash());
  }
  createEffect(on([focusRequest, rows, app.listLoading], () => { if (focusRequest() !== null) queueMicrotask(applyFocusRequest); }));
  function reportAnchor(): void {
    if (!props.onAnchorChange || scroller === undefined || pendingAnchor !== null || app.listLoading()) return;
    const top = scroller.scrollTop < rowHeight() / 2 ? undefined : rows()[indexAt(scroller.scrollTop)];
    const id = top === undefined ? null : top.email.id;
    if (id === reportedAnchor) return;
    reportedAnchor = id;
    props.onAnchorChange(id);
  }
  function applyAnchor(): void {
    const id = pendingAnchor;
    if (id === null || app.listLoading() || scroller === undefined) return;
    const all = rows();
    if (all.length === 0) return;
    pendingAnchor = null;
    const index = all.findIndex((row) => row.email.id === id || (row.kind === 'head' && idsOf(row).includes(id)));
    if (index < 0) return; // Gone, or past the loaded pages: the list stays at the top.
    reportedAnchor = id;
    scroller.scrollTop = rowTop(index);
    props.onScrollPositionRestored?.(scroller);
    setScrollTop(scroller.scrollTop);
    setCursor(index);
  }

  /** Move the roving cursor, scroll the target into the window, then focus it. */
  function moveCursor(to: number): void {
    const count = rows().length;
    if (count === 0) return;
    // A distant window is not the start of the folder. Keyboard navigation
    // crossing its edge fetches the adjacent range rather than getting stuck.
    // Past the last row, fetch only while the folder may have more: with no total
    // from the server, a short page ends it (hasMore) and the cursor clamps.
    const target=rangeOffset()+to,total=app.total();
    if(directPaging()&&(to<0||to>=count)&&target>=0&&(total===null||target<total)&&(to<0||app.hasMore())&&!app.loadingMore()){
      const scope=pagingScope();
      void app.loadMore({position:Math.max(0,target-6)}).then(()=>{
        const local=target-rangeOffset();
        if(pagingScope()===scope&&local>=0&&local<rows().length)moveCursor(local);
      });
      return;
    }
    const next = Math.max(0, Math.min(count - 1, to));
    setCursor(next);
    if (scroller !== undefined) {
      const h = rowHeight();
      const targetTop = rowTop(next);
      const rowBottom = targetTop + h;
      // The selection bar covers the scroller's bottom padding (t58): a row is
      // in view only above it.
      const visible = scroller.clientHeight - (parseFloat(getComputedStyle(scroller).paddingBottom) || 0);
      if (targetTop < scroller.scrollTop) scroller.scrollTop = targetTop;
      else if (rowBottom > scroller.scrollTop + visible) {
        scroller.scrollTop = rowBottom - visible;
      }
      onScroll();
    }
    // Focus after the window re-renders the target row. Resolve the row object
    // inside the microtask so the lookup uses the post-render list. A key moved
    // it, so the ring shows: Firefox otherwise keeps a click's no-ring state
    // for focus a script moves (the option is not in TypeScript's DOM lib yet).
    // A list hidden behind the reader (reading pane Off, phone width) does not
    // take focus: `next`/`previous` pressed in the reader keep it there instead
    // of dropping it on <body> through a hidden row (t51).
    queueMicrotask(() => {
      const row = rows()[next];
      const el = row === undefined ? undefined : rowEls.get(rowId(row));
      if (el === undefined || el.closest('[hidden], [inert]') !== null) return;
      el.focus({ preventScroll:true, focusVisible: true } as FocusOptions);
    });
  }

  /** Shift+Arrow: move the cursor and select from the anchor to it. */
  function extendTo(to: number): void {
    cancelPendingRange();
    const count = rows().length;
    const next = Math.max(0, Math.min(count - 1, to));
    const row=rows()[cursor()];if(!row)return;
    const from = anchor() ?? selectionAnchor(row);
    if (anchor() === null) setAnchor(from);
    moveCursor(next);
    selectRange(from, next);
  }

  function shortcutContext() {
    if (!listHost?.isConnected || listHost.ownerDocument !== document) return null;
    const context = props.shortcutContext ? props.shortcutContext() : 'list';
    if (context === 'list' && listHost.closest('[hidden], [inert]')) return null;
    return context;
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (shortcutContext() !== 'list' || app.listLoading()) return;
    const count = rows().length;
    if (count === 0) return;
    // Selection keys act on a row, not on the thread toggle or a row's action
    // buttons, which have their own meaning for Space.
    const onRow = e.target instanceof Element && e.target.classList.contains('list__row');
    const mod = e.ctrlKey || e.metaKey;
    if (onRow && isPropertiesShortcut(e) && messageDialogEnabled()) {
      const email = app.messages().find((m) => m.id === (e.target as HTMLElement).dataset['emailId']);
      if (email) { e.preventDefault(); openMessageProperties(email); return; }
    }
    if (e.key === 'ArrowDown' && e.shiftKey && modifierSelectionEnabled()) extendTo(cursor() + 1);
    else if (e.key === 'ArrowUp' && e.shiftKey && modifierSelectionEnabled()) extendTo(cursor() - 1);
    else if (e.key === 'ArrowDown') moveCursor(cursor() + 1);
    else if (e.key === 'ArrowUp') moveCursor(cursor() - 1);
    else if (e.key === 'Home') {
      if(directPaging()&&rangeOffset()>0){
        const scope=pagingScope();
        if(scroller){scroller.scrollTop=0;setScrollTop(0);}
        void app.loadMore({position:0}).then(()=>{if(pagingScope()===scope&&rangeOffset()===0)moveCursor(0);});
      }else moveCursor(0);
    }
    else if (e.key === 'End') moveCursor(count - 1);
    else if (e.key === 'PageDown' || e.key === 'PageUp') {
      const page = Math.max(1, Math.floor((scroller?.clientHeight || viewportH()) / rowHeight()) - 1);
      moveCursor(cursor() + (e.key === 'PageDown' ? page : -page));
    }
    else if (e.key === ' ' && onRow && !mod) {
      const row = rows()[cursor()];
      if (row === undefined) return;
      cancelPendingRange();setAnchor(selectionAnchor(row));
      rangeAdded=[];
      app.toggleSelection(idsOf(row));
    } else if (e.key === 'Escape' && (app.selectedIds().size > 0||rangePending())) {resetRange();app.clearSelection();}
    else return;
    e.preventDefault();
  }

  /** A hidden list only supplies neighbours for an explicitly associated
   * reader. A reader outside this page must never inherit the old cursor. */
  function step(delta: number): boolean {
    const context = shortcutContext();
    if (!context || app.listLoading()) return false;
    const all = rows();
    if (!all.length) return false;
    const openId = context === 'list' ? app.openEmail()?.id : context.readerId;
    let at = openId === undefined ? -1 : positionOf(`m:${openId}`);
    if (at < 0 && openId !== undefined && conversationsEnabled()) {
      at = all.findIndex(row => row.kind === 'head' && idsOf(row).includes(openId));
    }
    if (at < 0 && context !== 'list') return false;
    const to = Math.max(0, Math.min(all.length - 1, (at >= 0 ? at : cursor()) + delta));
    const row = all[to];
    if (context === 'list') moveCursor(to);
    if (row && to !== at && row.email.id !== openId) {
      if (context !== 'list' && context.tab) openTab(row.email.id);
      else open(row.email.id);
    }
    return true;
  }

  function focusedShortcutRow() {
    if (shortcutContext() !== 'list') return undefined;
    const focused = focusedRowEl();
    return focused && rowById(focused[0]);
  }

  function rowAction(run: (ids: Id[]) => Promise<void>): boolean {
    if (shortcutContext() !== 'list' || app.listLoading() || matchingMessageBusy()) return false;
    // A partially resolved range has no safe mutation target yet. Do not
    // fall through to the mailbox handler and act on the earlier selection.
    if (rangePending()) return true;
    const row = focusedShortcutRow();
    if (!row) return false;
    const selected = app.selectedIds();
    void run(selected.size ? [...selected] : idsOf(row));
    return true;
  }

  let replyIntent = 0;
  function replyToRow(action: ReplyAction): boolean {
    const row = focusedShortcutRow();
    if (!row || !props.onCompose || app.listLoading() || rangePending() || app.selectedIds().size ||
        !replyAllowed(action) || isDraftMessage(row.email, app.mailboxes())) return false;
    const id = row.email.id;
    // The reader owns quoting and decryption. It will handle an already
    // displayed row directly, including the redispatch from replyFromList.
    if (app.openEmail()?.id === id) return false;
    const intent = ++replyIntent;
    const scope = pagingScope();
    const current = () => {
      if (intent !== replyIntent || scope !== pagingScope() || app.selectedIds().size) return false;
      const context = shortcutContext();
      return context === 'list' ? focusedShortcutRow()?.email.id === id : context?.readerId === id;
    };
    void replyFromList({
      accountId: app.accountId,
      openMessage: async messageId => {
        if (props.onOpenMessage) await props.onOpenMessage(messageId);
        else await app.openMessage(messageId);
      },
      openEmail: () => current() ? app.openEmail() : null,
      showToast: (tone, message) => { if (current()) app.showToast(tone, message); },
    }, id, action).catch(() => { if (current()) app.showToast('error', t('mail-reply-failed')); });
    return true;
  }

  useActions({
    next: () => step(1), previous: () => step(-1),
    openInTab: () => {
      const context = shortcutContext();
      if (!context || app.listLoading()) return false;
      const row = context === 'list' && focusedShortcutRow();
      if (row) openTab(row.email.id);
      else {
        if (context !== 'list' && context.tab) return false;
        const reader = document.activeElement?.closest('.reader');
        if (!reader || reader.closest('[hidden], [inert], [data-reader-source="attachment"]')) return false;
        const id = context === 'list' ? app.openEmail()?.id : context.readerId;
        if (!id) return false;
        openTab(id);
      }
      return true;
    },
    trash: () => rowAction(ids => app.trashMessage(ids)),
    markRead: () => rowAction(ids => app.markRead(ids, true)),
    markUnread: () => rowAction(ids => app.markRead(ids, false)),
    spam: () => mailFeature('showSpam') && rowAction(ids => app.markSpam(ids)),
    archive: () => rowAction(ids => app.archiveMessage(ids)),
    reply: () => replyToRow('reply'),
    replyAll: () => replyToRow('replyAll'),
    forward: () => replyToRow('forward'),
  });

  // No wrapper objects: `<For>` keys on reference, and a fresh `{row, index}`
  // wrapper per render made every mounted row unmount and remount on each
  // window change. The visual rows themselves are stable while `rows()` holds,
  // so the slice alone lets `<For>` reuse them; the absolute position comes
  // from `<For>`'s index accessor plus the window start.
  const slice = createMemo(() => {
    const s = split();
    return rowIndex().ids.slice(s.loadedStart, s.loadedEnd);
  });
  // Only crossing a row boundary should restart the idle queue. Pixel scrolls
  // inside the same row otherwise repeatedly cancel all pending body loads.
  const firstVisible = createMemo(() => indexAt(scrollTop()));
  // Start at the viewport, ahead of overscan rows; scrolling cancels obsolete work.
  // The read cache owns idle delay, exclusions, deduplication and pacing.
  createEffect(()=>{
    const policy=readMailCachePolicy();
    if(app.listLoading()||!policy.prefetchEnabled||!policy.preloadMessages||!policy.idleEnabled)return;
    const window=split(),start=Math.max(window.loadedStart,firstVisible());
    const stops=rows().slice(start,Math.min(window.loadedEnd,start+policy.maxQueued))
      .map(row=>app.prefetchMessage?.(row.email.id,'idle'));
    onCleanup(()=>stops.forEach(stop=>stop?.()));
  });
  const listMotion=createMessageListMotion();
  const stopMotionAuthority=observePreferenceAccount(()=>listMotion.clear());
  const stopMotionEvents=onMessageMotion(event=>{
    if(event.kind==='deleting'&&app.accountId()===event.accountId)listMotion.markDeleting(event.ids);
  });
  onCleanup(()=>{stopMotionAuthority();stopMotionEvents();listMotion.dispose();});
  createEffect(()=>{
    // The window/scroll reads refresh only the bounded visible geometry. The
    // complete immutable ID list is rebuilt only when the visual query changes.
    slice();scrollTop();
    listMotion.update({host:scroller,surface:listHost,ids:rowIndex().ids,busy:app.listLoading()||app.loadingMore(),scope:JSON.stringify([
      app.accountId(),preferenceAccount()?.generation,app.selectedMailboxId(),app.searchActive(),app.search?.(),
      rowHeight(),settings()['mail.messageListOrder']?.value,order.group(),[...expanded()].sort(),
    ])});
  });
  // The mounted slots with no row yet, as absolute indices. Plain numbers so
  // `<For>` reconciles them by value and reuses the slot elements a scroll keeps.
  const pendingSlots = createMemo(() => {
    const out: number[] = [];
    for (let i=win().startIndex;i<win().endIndex;i++)if(i<rangeOffset()||i>=rangeOffset()+rows().length)out.push(i);
    return out;
  });

  // First sync (dcd88d3): an empty folder that the engine has not indexed yet
  // is "still loading", not "No messages". The list reloads once it is indexed.
  const sync = createInitialSync(() => app.searchActive() ? null : app.selectedMailboxId() ?? undefined, () => app.refreshCurrentMailbox());
  // Rows can all be hidden client-side (expired mail in `hide` mode) while more pages exist: that is "still loading", not an empty folder.
  const waitingForInitialSync = (): boolean => !app.searchActive() && sync.pending();
  const showSkeleton = (): boolean => rows().length === 0 && (app.listLoading() || app.switchingMailbox() || waitingForInitialSync() || (!autoFillPaused() && app.messages().length > 0 && app.hasMore() && app.loadMoreFailed?.() !== true));
  const skeletonRows = (): number => Math.max(4, Math.min(16, Math.ceil((globalThis.innerHeight || 800) / rowHeight())));

  // One delayed spinner covers initial loads, folder changes and linked/primary
  // account switches. Updating the destination replaces this toast in place.
  const loadToast = createBackgroundLoadToast({ id: 'mail-list-loading', testId: 'mail-loading-toast' });
  createEffect(() => {
    const switching = app.switchingMailbox();
    const loading = app.listLoading() || waitingForInitialSync();
    const destination = switching ? app.switchingMailboxName() : app.mailboxes().find(box => box.id === app.selectedMailboxId())?.name;
    if (switching || loading) loadToast.start(destination ? t('mail-loading-mailbox', {name: destination}) : t('mail-loading'));
    else if (app.loadingMore()) loadToast.start(t('mail-loading-more'));
    else loadToast.finish();
  });
  onCleanup(() => loadToast.cancel());

  return (
    <section ref={attachListHost} class="list" onKeyDown={event=>{
      if(event.key==='Escape'&&!event.defaultPrevented&&selecting()&&app.selectedIds().size===0){
        event.preventDefault();event.stopPropagation();setSelecting(false);setAnchor(null);
      }
    }} onContextMenu={backgroundContext} data-list-style={tableMode()?'table':'cards'} data-view-highlight={folderViewValue('highlight')} style={folderViewStyle(app.density())} aria-label={t('mail-list-label')} aria-busy={app.listLoading() || app.loadingMore() || rangePending() || showSkeleton()}>
      <ListToolbar order={order} scope={orderScope} hideOrderControl={props.hideOrderControl===true} goToTop={mailFeature('showGoToTop')&&rows().length>0?goToTop:undefined} hideSelectionToggle={props.hideSelectionToggle===true} hideReadingPane={props.hideReadingPane===true} selecting={selecting()} toggleSelection={()=>setSelecting(value=>!value)}/>
      <Show when={tableMode()}><div class={viewCss.headerViewport}><div class={viewCss.headers} style={{transform:`translateX(${-scrollLeft()}px)`,'grid-template-columns':folderViewValue('columns').map(c=>`${folderColumnWidth(c)}px`).join(' ')}}><For each={folderViewValue('columns')}>{column=><span>{t(`props-view-column-${column}`)}</span>}</For></div></div><div class={viewCss.tableOptions}><select aria-label={t('mail-list-order')} value={order.value()} disabled={order.locked()||order.saving()} onChange={event=>{const select=event.currentTarget,value=select.value;if(isMessageListOrder(value))void order.set(value).then(()=>{if(select.isConnected)select.value=order.value();});}}><For each={MESSAGE_LIST_ORDERS}>{order=><option value={order}>{t(`mail-list-order-${order}`)}</option>}</For></select></div></Show>
      <OfflineQueueNotice />
      <Show when={sync.running() && rows().length > 0}><div class={loadingCss.syncProgress} aria-hidden="true" data-testid="sync-progress" /></Show>
        <Show when={rows().length > 0} fallback={
          <Show when={!autoFillPaused()}><Show when={showSkeleton()} fallback={
            <Show when={sync.failed()&&!app.searchActive()} fallback={<p class="list__empty">{t(app.searchActive()&&mailSearchFeedback(app.accountId(),app.search())?'search-results-unavailable':'mail-empty')}</p>}>
              <AsyncError message={t('mail-initial-sync-error')} detail={t('mail-initial-sync-error-help')} onRetry={() => sync.retry()} />
            </Show>
          }>
            <AsyncPending variant="messages" quiet bounded={!sync.pending()} rowHeight={rowHeight()} rows={skeletonRows()} message={t('mail-loading')} onRetry={()=>void app.refreshCurrentMailbox()}/>
          </Show></Show>
        }>
          <div
            class="list__scroll"
            classList={{ [barCss.listInset]: selecting() || app.selectedIds().size > 0 }}
            inert={app.listLoading()}
            ref={attachScroller}
            onScroll={onScroll}
            onKeyDown={onKeyDown}
            onFocusIn={onListFocusIn}
            onFocusOut={onListFocusOut}
          >
            <ul
              class="list__items"
              role="list"
              aria-label={t('mail-list-label')}
              style={{ height: `${win().totalHeight}px` }}
            >
              <For each={grouping().headers.length>0&&visibleGroupHeaders(grouping().headers,split())}>{header=><li role="presentation" class={groupCss.header} style={{top:`${header.top}px`}}><span class={groupCss.label} title={header.label}>{header.label}</span><span class={groupCss.count}>{header.count}</span></li>}</For>
              <For each={pendingSlots()}>
                {(index) => (
                  <PlaceholderRow
                    top={directPaging()?index*rowHeight():rowTop(index)}
                    height={rowHeight()}
                    index={index}
                    total={app.total()===null?null:spanRows()}
                    table={tableMode()}
                    preview={messagePreviewLines(app.selectedMailboxId()??undefined)>0}
                  />
                )}
              </For>
              <For each={slice()}>
                {(id, i) => {
                  const index = (): number => split().loadedStart + i();
                  // The current row for this id. The last one is kept for the
                  // moment between the id leaving the list and this slot's disposal.
                  // Regrouping creates fresh wrappers for every message. Resolve
                  // each mounted id once, and only invalidate its descendants
                  // when its message or conversation metadata actually changes.
                  const row = createMemo<ThreadVisualRow>(last => rowById(id) ?? last, rowById(id)!, {
                    equals: (a,b) => a.email===b.email && a.kind===b.kind && a.key===b.key &&
                      a.count===b.count && a.expanded===b.expanded && a.unread===b.unread &&
                      a.senderCount===b.senderCount && a.hasAttachment===b.hasAttachment && a.priority===b.priority,
                  });
                  const summary = () => summaries()?.get(row().key);
                  const setRef = (el: HTMLButtonElement | undefined): void => {
                    if (el) rowEls.set(id, el);
                    else rowEls.delete(id);
                  };
                  // The only path that removes the ref: Solid never calls a
                  // `ref` callback back on dispose.
                  onCleanup(() => rowEls.delete(id));
                  return (
                    <Show
                      when={row().kind === 'head'}
                      fallback={
                        <MessageRow contextMenu={messageMenu}
                          replyDraft={replyDrafts().get(row().email.id)}
                          email={row().email}
                          top={rowTop(index())}
                          height={rowHeight()}
                          index={index()}
                          position={rangeOffset()+index()}
                          total={spanRows()}
                          focused={index() === cursor()}
                          selected={isSelected(row())}
                          threadChild={row().kind === 'child'}
                          setRef={setRef}
                          onClick={(e) => onRowClick(e, index(), row())}
                          onDblClick={(e) => onRowDblClick(e, row())}
                          onDragStart={event=>dragRow(event,row())}
                        />
                      }
                    >
                      <ThreadHeadRow contextMenu={messageMenu} mentioned={summary()?.mentioned === true}
                        replyDraft={threadDrafts().get(row().key)} answered={summary()?.answered === true} forwarded={summary()?.forwarded === true}
                        row={row()}
                        top={rowTop(index())}
                        height={rowHeight()}
                        index={index()}
                        total={spanRows()}
                        focused={index() === cursor()}
                        selected={isSelected(row())}
                        onToggle={() => toggleThread(row().key)}
                        setRef={setRef}
                        onClick={(e) => onRowClick(e, index(), row())}
                        onDblClick={(e) => onRowDblClick(e, row())}
                        onDragStart={event=>dragRow(event,row())}
                      />
                    </Show>
                  );
                }}
              </For>
            </ul>
            <Show when={app.loadMoreFailed?.() === true}>
              <div class={`list__load-failed ${listLoadingCss.loadFailed}`} role="alert" data-testid="load-more-failed">
                <span>{t('mail-toast-load-more-failed')}</span>
                <button type="button" onClick={()=>void app.loadMore()}>{t('common-retry')}</button>
              </div>
            </Show>
          </div>
        </Show>
      <Show when={autoFillPaused() && app.hasMore() && app.loadMoreFailed?.() !== true}>
        <button type="button" disabled={app.loadingMore() || app.listLoading() || !app.online()} onClick={resumeViewportFill}>{t('mail-conversation-more')}</button>
      </Show>
      {/* The floating selection bar (t58): over the list, after it in tab order.
          It never takes focus itself; Esc/F6 in it come back to the cursor row. */}
      <MailSelectionBar onSelectAll={selectAllMatching} selecting={selecting()} onCompose={props.onCompose} onClear={()=>{resetRange();app.clearSelection();setSelecting(false);}} returnFocus={()=>moveCursor(cursor())}/>
      {contextMenu.menu()}
      {orderContext.menu()}
    </section>
  );
}
