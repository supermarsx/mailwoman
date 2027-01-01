import {matchingMessageBusy} from '../components/matchingMessageActions.tsx';
import '../styles/mailbox.css';
import {markSidebarTreeShown,markFolderClicked,markSettingsOpened,settingsControlShown} from '../perf/sidebarTiming.ts';
import {uuidv7} from '../platform/uuid.ts';
import {assistPolicy} from '../modules/assist/policy.ts';
import {folderViewValue,folderViewLocked,setFolderView,activeFolderViewId} from '../components/folderViewPreferences.ts';
import '../components/mobileMailChrome.css';
import {createMobileScrollChrome} from '../components/mobileScrollChrome.ts';
import {unifiedAccountEnabled as workspaceUnifiedAccountEnabled} from '../state/unifiedAccountPreferences.ts';
import {WORKSPACE_VIEWS,viewMode,viewShown,viewName,viewCountsShown,type WorkspaceViewId} from '../state/workspaceViews.ts';
import {WorkspaceViewProperties} from './Settings/WorkspaceViewPreferences.tsx';
import {forwardMessages,BULK_MESSAGE_LIMIT,BULK_BYTE_LIMIT} from '../api/mailBulk.ts';
import {HEADER_PROPERTIES,responseFor} from '../api/jmap.ts';
import {CAP_CORE,CAP_MAIL,type Email} from '../api/jmap-types.ts';
import {downloadZip,describe} from '../components/messageAttachmentDownload.ts';
import type {AttachmentItem} from '../viewers/attachments.ts';
import {onMessageMotion,onMessagesMoved,messagesMoved,afterMoveMode,moveNeighbour,type MovedMessages} from '../state/moveEvents.ts';
import type {UnifiedRow} from '../api/workspaceMail.ts';
import {notificationViewEnabled,notificationViewInSidebar} from '../state/notificationVisibility.ts';
import {DraftPreview} from '../components/DraftPreview.tsx';
import {draftPreviewRequest,takeDraftPreviewRequest,loadDraftPreview,type DraftPreviewSnapshot} from '../components/compose/draftPreview.ts';
import type {StoredDraft} from '../components/compose/drafts-store.ts';
import {messageOpenRequest,takeMessageOpenRequest} from '../state/messageOpenRequest.ts';
import {mailboxOpenRequest,takeMailboxOpenRequest} from '../state/mailboxOpenRequest.ts';
import {notificationUnread} from '../state/notificationCenter.ts';
import {unifiedMailboxRequest,takeUnifiedMailboxRequest,unifiedAvailable,unifiedMailboxActive,setUnifiedMailboxActive,unifiedVirtualMode,setUnifiedVirtualMode,unifiedFolderRole,unifiedFolderCounts,setUnifiedFolderCounts,requestUnifiedMailbox} from '../state/unifiedMailbox.ts';
import {recalledDraftId,takeRecalledDraft} from '../state/recalledDraft.ts';
import {pendingCompose,takePendingCompose} from '../state/pendingCompose.ts';
import {requestModuleAction,type ModuleAction} from '../state/moduleActions.ts';
import {CommandRibbonContext,CommandRibbonScope,createCommandRibbon} from '../components/CommandRibbonContext.tsx';
import {createContextMenu} from '../components/ContextMenu.tsx';
import {workspaceCloseAction,workspaceCloseTargets} from '../components/workspaceCloseActions.ts';
import {createEntityContextMenu} from '../components/entityContextMenu.ts';
import {attachmentDecision,attachmentPolicyUrl,loadAttachmentPolicy} from '../api/attachmentPolicy.ts';
import {settingsRequest} from '../state/settingsRequest.ts';
import {onMessagesTrashed} from '../state/trashEvents.ts';
import {CreateFolderDialog,FolderCreationControl} from '../components/FolderMaintenance.tsx';
import {useRenameContext} from '../components/RenameFolder.tsx';
import {treeRows,sidebarUnreadRollup} from '../components/folderTree.ts';
import {hiddenFromNavigation,indexById,rowIndex,sameFolder,samePlace,withAncestors} from './mailbox/folderIndex.ts';
import {createFolderLayout} from '../components/folderLayout.ts';
import {createPinDnd} from '../components/pinDnd.ts';
import * as dndCss from '../components/folderDnd.css.ts';
import {FolderNestDialog} from '../components/FolderNestDialog.tsx';
import {FolderMoveToDialog} from '../components/FolderMoveToDialog.tsx';
import {canMoveFolder,moveFolderTo} from '../api/folderStructure.ts';
import {srOnly as folderSrOnly} from '../components/mailA11y.css.ts';
import {movingSet,type DndRow} from '../components/folderDnd.ts';
import {folderActivity} from '../components/folderActivity.ts';
import {mailPrefetchEvents} from '../components/mailPrefetchEvents.ts';
import {readMailCachePolicy} from '../state/mailCachePolicy.ts';
import {displayText} from '../i18n/presentation.ts';
import {LinkedAccountControl} from '../components/accounts/LinkedAccountControl.tsx';
import {accountIndicatorLabel} from '../components/accounts/MailboxPicker.tsx';
import {mailboxNickname} from '../api/mailboxLayout.ts';
import {CollapsibleBar,RibbonGroup,RibbonItem} from '../components/bars/index.ts';
import {MessageOrderMenu} from '../components/MessageOrderMenu.tsx';
import {createMessageOrder} from '../components/messageOrder.ts';
import {UndoRedoControl} from '../components/UndoRedoControl.tsx';
import {OutboxChip} from '../components/OutboxChip.tsx';
import {DetachedWorkspacePane,type DetachedPaneHandle} from '../components/DetachedWorkspacePane.tsx';
import {WorkspaceLayoutControls} from '../components/WorkspaceLayoutControls.tsx';
import {WORKSPACE_LAYOUTS,createWorkspaceViews,isSplitLayout,isStackedLayout,workspaceLayout as parseWorkspaceLayout,type WorkspaceLayout,type WorkspaceViewSlot} from '../realtime/workspaceLayout.ts';
import {workspaceTabDragId,workspaceTabDragging,endWorkspaceTabDrag} from '../realtime/workspaceTabDrag.ts';
import {resolveWorkspaceAttachment} from '../realtime/workspaceAttachment.ts';
import { observeSettingsOutcome, settings, settingsConfirmed, settingsLoadStatus } from '../api/settings.ts';
import { scopedKey } from '../api/swrCache.ts';
import { MAX_WORKSPACE_TABS, readWorkspace, saveWorkspace, clearWorkspace, type WorkspaceReference } from '../realtime/workspaceStorage.ts';
import { readUrlTarget, rememberView, restoreView, writeUrlTarget } from '../state/sessionRestore.ts';
import { primaryMailboxAuthority } from '../api/linkedMailboxSession.ts';
import {displayedFolderCounts,folderSnapshot} from '../realtime/mailboxStatus.ts';
import {toast} from '../components/toast/index.ts';
import {accountDraftApi,localAccountDraft} from '../api/accountDrafts.ts';
import { DRAFTS_CHANGED,listDrafts,saveDraft,type DraftChange } from '../components/compose/drafts-store.ts';
import {connectAccountDraftWatch} from '../components/compose/replyDrafts.ts';
import { createFolderCountBadge } from '../components/FolderCountBadge.tsx';
import { QuotaMeter } from '../components/QuotaMeter.tsx';
import { PaneNavigationContext, confirmShellNavigation } from '../shell/navigationGuard.ts';
import { preferenceAccount, preferenceAccountIsCurrent, observePreferenceAccount } from '../api/accountPreferenceLifecycle.ts';
import { AppearanceCustomizationRuntime } from '../components/AppearanceCustomizationRuntime.tsx';
import {createSharingAccess} from '../api/mailboxSharing.ts';
import {createConfiguredClient} from '../api/transport.ts';
import {FolderPane} from '../components/FolderPane.tsx';
import {actions as sidebarFooterActions} from '../components/sidebarFooter.css.ts';
import {FolderContextMenu} from '../components/FolderContextMenu.tsx';
import {useFolderMarquee} from '../components/useFolderMarquee.tsx';
import {clearSelectedFolders,clickFolder,extendFolderSelection,selectAllFolders,selectedFolderIds} from '../components/folderSelection.ts';
import {FolderSelectionBar} from '../components/FolderSelectionBar.tsx';
import * as folderBulkCss from '../components/selectionBar.css.ts';
import {peekMessageDrag,takeMessageDrag} from '../components/messageDrag.ts';
import {arrivalAnchor,arrivalIcon,folderArrival,folderDropTarget} from '../components/messageDrag.css.ts';
import { ResizeHandle } from '../components/ResizeHandle.tsx';
import { accountUiPreferences, accountUiPreferenceStatus, accountUiPreferencesShown, setAccountUiPreferences } from '../api/accountPreferences.ts';
import { SETTINGS_SURFACE } from '../boot/settingsPrefetch.ts';
import { warmHandlers } from '../boot/warm/registry.ts';
import {ReadingPaneControl} from '../components/ReadingPaneControl.tsx';
import {BulkSelectionSummary} from '../components/BulkSelectionSummary.tsx';
import { readingPane,setReadingPane,READING_PANE_OPTIONS } from '../components/readingPane.ts';
import { readingPaneSplit } from '../components/readingPaneSplit.ts';
import { messageOpenTarget, type OpenGesture } from '../components/messageOpen.ts';
import { visibleSidebarFolders } from '../components/folderVisibility.ts';
import {folderColour} from '../components/properties/folderOverrides.ts';
import { folderIcon, type PreferenceFolder } from './Settings/folderPreferenceModel.ts';
import { mailFeature, spamFolderHidden, viewsClosedByDelete, vanishedIds, type ListSnapshot } from '../state/mailFeatures.ts';
import type { MessageView } from '../state/slices/messageView.ts';
import { createSettingsNavigation, type SettingsNavigation } from './Settings/navigation.tsx';
import '../styles/workspace.css.ts';
import { Icon } from '../components/Icon.tsx';
import { AttachmentTab, type AttachmentTabItem } from '../viewers/AttachmentTab.tsx';
import { filesFromNativeShare, pendingNativeShares, takeNativeShares } from '../platform/incomingShares.ts';
import { escapeHtml } from '../viewers/sandbox.ts';
import { buildDownloadUrl,readLocalAttachment } from '../viewers/attachments.ts';
import {saveBlob} from '../components/properties/folderExport.ts';
import type { StripItem } from '../viewers/ThumbnailStrip.tsx';
import { useBranding, brandAssetUrl } from '../branding.ts';
import { batch, createEffect, createMemo, createSelector, createSignal, lazy, on, untrack, For, Show, Suspense, onMount, onCleanup, type JSX } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import { useApp } from '../state/context.ts';
import { createEntryMotion } from '../shell/createEntryMotion.ts';
import * as motion from '../styles/motion.css.ts';
import { t, rawT, isolate, loadCatalog } from '../i18n/index.ts';
import * as a11y from '../components/mailA11y.css.ts';
import { useRealtime } from '../realtime/context.ts';
import { MessageList } from '../components/MessageList.tsx';
import { Reader } from '../components/Reader.tsx';
import { PropertiesHost } from '../components/properties/host.tsx';
import { ExportDialogHost } from '../components/exportDialog/host.tsx';
import { exportFromMenu } from '../components/exportDialog/openExport.ts';
import { createNarrowViewport, focusIsLost } from '../components/narrowViewport.ts';
import { LazyCompose as Compose, LazySettings as Settings } from './LazyMailboxPanes.tsx';
import type { ComposeInitial } from '../components/compose/reply.ts';
import { InboxTabs } from '../components/InboxTabs.tsx';
import { EventsNavEntry, EventsViewBar } from '../components/EventsView.tsx';
import { EVENTS_VIEW_ID } from '../api/jmap.ts';
import { SubTabStrip } from '../components/SubTabStrip.tsx';
import { ConfirmDialog } from './Admin/shell/ConfirmDialog.tsx';
import { createConfirm } from '../components/confirm.tsx';
import * as ribbonCss from '../styles/ribbon.css.ts';
import { Ribbon } from '../components/Ribbon.tsx';
import {closeMessageTransfer,pendingMessageTransfer,transfersEnabled} from '../state/messageTransferRequest.ts';
import {preferenceAccountIsCurrent as isTransferAccountCurrent} from '../api/accountPreferenceLifecycle.ts';
import {MessageTransferDialog} from './MessageTransferDialog.tsx';
import { Attachments } from './Attachments.tsx';
import { AsyncBoundary } from '../components/ErrorBoundary.tsx';
import { AsyncPending } from '../components/AsyncState.tsx';
import { APP_MODULES, KEYS_MODULE, NOTIFICATIONS_MODULE, ASSISTANT_MODULE } from '../shell/modules.ts';
import { featureOn } from '../state/features.ts';
import { createShellRouter, isPimSurface, type ShellSurface } from '../shell/router.ts';
import { shouldRefetchPim } from '../realtime/pimRefetch.ts';
import { useActions } from '../keymap/index.ts';
import { setRetentionFolder } from '../state/retentionFocus.ts';
// V7 Assist in the mailbox (plan §14.3, e14b): the chat panel + the semantic-search
// toggle. Both are gated on the Assist gateway/capabilities, so a Disabled gateway
// renders NOTHING and the mailbox is unchanged.
// t88: the search input, its icon buttons and the filter chips.
import { SearchBox } from '../components/search/SearchBox.tsx';

const Outbox = lazy(() => import('../components/Outbox.tsx').then(module => ({default: module.Outbox})));
const SharingDialog = lazy(() => import('./SharingDialog.tsx').then(module => ({default: module.SharingDialog})));
const UnifiedMail = lazy(() => import('./UnifiedMail.tsx'));
void loadCatalog('workspace-mail');
const Templates = lazy(() => import('./Templates.tsx'));
const TemplateDraftPane = lazy(() => import('./TemplateDraftPane.tsx'));
void loadCatalog('response-templates');
// i18n: the ids this file shows live in these catalogs, which load with it.
void loadCatalog('folder-dnd');

// The nav-rail app modules: the four V3 PIM modules + the V4 key-management
// module (plan §2.5, e8 mount). Keys is reachable at `#/keys` beside them.
const APP_NAV_MODULES = [NOTIFICATIONS_MODULE,...APP_MODULES, KEYS_MODULE,ASSISTANT_MODULE];
/** t98: the nav modules the mailbox's feature profile allows (the server refuses the rest). */

/** Refetch the open PIM module after a pushed change (plan §1.8 realtime). */
function refetchPim(app: ReturnType<typeof useApp>, surface: ShellSurface): void {
  if (surface === 'calendar') void app.loadCalendars();
  else if (surface === 'tasks') void app.loadTasks();
  else if (surface === 'notes') void app.loadNotes();
  else if (surface === 'contacts') void app.loadContacts();
}

export function MailboxScreen(): JSX.Element {
  const branding=useBranding();
  const app = useApp();
  const trashDeleteConfirm=createConfirm();
  void loadCatalog('properties');
  const unregisterTrashDelete=app.registerTrashDeleteConfirmation?.((count,step)=>trashDeleteConfirm.ask({
    title:step==='final'?t('props-delete-confirm2-title'):count===1?t('props-delete-confirm-title'):t('props-bulk-delete-confirm-title',{count}),
    body:step==='final'?t('props-delete-confirm2-body'):count===1?t('props-delete-confirm-body'):t('props-bulk-delete-confirm-body'),
    confirmLabel:t(step==='continue'?'props-delete-continue':'mail-trash-permanent'),
    testId:'trash-delete-confirm',
  }));
  if(unregisterTrashDelete)onCleanup(unregisterTrashDelete);
  onCleanup(observePreferenceAccount(trashDeleteConfirm.cancel));
  const [workspaceOwner,setWorkspaceOwner]=createSignal(preferenceAccount());
  const [viewProperties,setViewProperties]=createSignal<WorkspaceViewId>();
  const [loadedViews,setLoadedViews]=createSignal<{generation:number;ids:ReadonlySet<string>}>();
  // Keep the last displayed counts in this workspace while the same mailbox refreshes.
  // Actions and live badges still follow the confirmed settings.
  type SidebarViewFacts={
    attachments?:number|null;templates?:number|null;templatesEnabled?:boolean;
    attachmentsCountShown?:boolean;templatesCountShown?:boolean;
  };
  const [sidebarViewFacts,setSidebarViewFacts]=createSignal(new Map<string,SidebarViewFacts>());
  const viewOwner=()=>{const owner=workspaceOwner();return owner&&owner.id===app.accountId()&&preferenceAccountIsCurrent(owner)?owner:null;};
  const viewScope=()=>{
    const owner=viewOwner();if(!owner)return null;
    return scopedKey('sidebar-views',owner.id,owner.storageAuthority??String(owner.generation),primaryMailboxAuthority(),app.linkedMailboxId());
  };
  const viewFacts=()=>{const scope=viewScope();return scope?sidebarViewFacts().get(scope):undefined;};
  function rememberViewFacts(scope:string,patch:SidebarViewFacts):void {
    setSidebarViewFacts(old=>{
      const current=old.get(scope);
      if(current&&Object.entries(patch).every(([key,value])=>current[key as keyof typeof patch]===value))return old;
      const updated=new Map(old);updated.delete(scope);updated.set(scope,{...current,...patch});
      if(updated.size>16){const leastRecent=updated.keys().next().value;if(leastRecent!==undefined)updated.delete(leastRecent);}
      return updated;
    });
  }
  const templatesCount=()=>['mail.templates.personal','mail.templates.shared'].reduce((count,key)=>{
    const value=settings()[key]?.value;return count+(Array.isArray(value)?value.length:0);
  },0);
  const templatePolicy=()=>settings()['mail.templates.enabled']?.value;
  const templatesAvailable=()=>templatePolicy()===true||(!settingsConfirmed()&&templatePolicy()!==false&&viewFacts()?.templatesEnabled!==false);
  const sidebarCountShown=(id:'attachments'|'templates')=>settingsConfirmed()?viewCountsShown(id):viewFacts()?.[`${id}CountShown`]===true;
  createEffect(()=>{
    const scope=viewScope();
    if(scope&&settingsConfirmed())rememberViewFacts(scope,{
      templates:templatesCount(),templatesEnabled:templatePolicy()===true,
      attachmentsCountShown:viewCountsShown('attachments'),templatesCountShown:viewCountsShown('templates'),
    });
  });
  function notableCount(id:string):number|null {
    if(id==='attachments')return viewFacts()?.attachments??null;
    if(id==='templates')return settingsConfirmed()?templatesCount():viewFacts()?.templates??null;
    if(id==='notifications')return notificationUnread()+app.offlineFailed().length;
    const loaded=loadedViews(),owner=viewOwner();
    if(viewMode(id)==='notable'&&(!loaded||loaded.generation!==owner?.generation||!loaded.ids.has(id)))return null;
    if(id==='tasks')return app.tasks().filter(task=>!['completed','cancelled'].includes(task.status)).length;
    if(id==='notes')return app.notes().length;
    if(id==='contacts')return app.contacts().length;
    if(id==='keys')return app.keys().length;
    if(id==='outbox')return app.outbox().length;
    if(id==='calendar'){const start=new Date();start.setHours(0,0,0,0);const end=start.valueOf()+7*86400000;return app.calendarController().instances().filter(event=>event.end>=start&&event.start.valueOf()<end).length;}
    return null;
  }
  function viewLabel(id:string,name:string):string {
    const show=id==='templates'||id==='attachments'?sidebarCountShown(id):viewCountsShown(id);
    if(!show)return name;
    const count=id==='outbox'?app.cancelableOutbox().length:notableCount(id);
    return count!=null&&count>0?`${name} ${count}`:name;
  }
  const shownModules=()=>APP_NAV_MODULES.filter(module=>(module.id==='assistant'?app.assist.can('assistant')&&assistPolicy().enabled:featureOn(module.id))&&(module.id!=='notifications'||notificationViewInSidebar())&&viewShown(module.id,notableCount(module.id),surface()===module.id)).map(module=>({...module,label:viewName(module.id,module.label)}));
  const viewLoads=new Map<string,number>();
  onCleanup(observeSettingsOutcome(outcome=>{
    if(outcome.kind!=='denied'||outcome.owner!==viewOwner())return;
    const scope=viewScope();
    if(scope)rememberViewFacts(scope,{attachments:null,templates:null,templatesEnabled:false,attachmentsCountShown:false,templatesCountShown:false});
  }));
  createEffect(()=>{const owner=viewOwner(),scope=viewScope();
    const visibleNotables=WORKSPACE_VIEWS.filter(({id})=>viewMode(id)==='notable'&&featureOn(id==='attachments'?'views.attachments':id));
    if(!owner||!scope)return;
    untrack(()=>{for(const {id} of visibleNotables){
      if(viewLoads.get(id)===owner.generation)continue;
      const load=id==='tasks'?app.loadTasks:id==='notes'?app.loadNotes:id==='contacts'?app.loadContacts:id==='calendar'?app.loadCalendars:id==='keys'?app.loadKeys:id==='outbox'?app.refreshOutbox:id==='attachments'?async()=>{
        const count=await app.listAttachmentSidebarCount();
        if(preferenceAccountIsCurrent(owner))rememberViewFacts(scope,{attachments:count});
      }:undefined;
      if(!load)continue;
      viewLoads.set(id,owner.generation);
      void load().then(()=>{
        if(id!=='attachments'&&preferenceAccountIsCurrent(owner))setLoadedViews(old=>({generation:owner.generation,ids:new Set([...(old?.generation===owner.generation?old.ids:[]),id])}));
      }).catch(()=>{if(viewLoads.get(id)===owner.generation)viewLoads.delete(id);});
    }});
  });
  const messageOrder=createMessageOrder(()=>app.showToast('error',t('mail-list-order-error')));
  const realtime = useRealtime();
  const { subTabs } = realtime;
  /** The Mail tab is the strip's first tab. Seeded here, before any effect,
   *  because the saved-tab restore below runs in an effect that can fire before
   *  onMount; seeding on mount only when the strip was empty left a reloaded
   *  workspace with its restored tabs and no Mail tab. */
  function seedMailTab(): void {
    if (subTabs.tabs().some(tab => tab.id === 'mail')) return;
    subTabs.open({ kind: 'messages', title: rawT('common-module-mail'), id: 'mail', pinned: true });
    subTabs.move('mail', 0);
  }
  seedMailTab();
  interface Pane { focusOnly?:boolean; draftPreview?:DraftPreviewSnapshot; sourceMailboxId?:string; autoDetach?:boolean; opener?:string; refresh?:()=>void; detach?:DetachedPaneHandle; beforeClose?:(discard?:boolean)=>Promise<boolean>; dirty?:()=>boolean; requestDraftDiscard?:()=>void; discardDraftOnOpen?:boolean; draftMessageId?:string; id:string; kind:'messages'|'composer'|'template'|'settings'|'attachment'|'module'|'outbox'|'attachments'|'sharing'|'folder'; title:string; surface?:ShellSurface; reference?:string; draftId?:string; accountId?:string; view?:MessageView; initial?:ComposeInitial; navigation?:SettingsNavigation; attachment?:AttachmentTabItem }
  const [panes,setPanes]=createSignal<Pane[]>([]);
  const activePane=createMemo(()=>panes().find(pane=>pane.id===subTabs.activeId()));
  const [workspaceReady,setWorkspaceReady]=createSignal(false);
  const [draftRevision,setDraftRevision]=createSignal(0);
  const workspaceLayout=()=>parseWorkspaceLayout(accountUiPreferences().workspaceLayout);
  const setWorkspaceLayout=(value:WorkspaceLayout):void=>{
    const active=activePane();
    batch(()=>{
      if(active?.kind!=='settings'&&active?.focusOnly){
        active.focusOnly=false;
        setPaneWindowRevision(value=>value+1);
      }
      setAccountUiPreferences({workspaceLayout:value});
    });
  };
  const sidebarPreferenceLoad=createMemo<{owner:number|undefined;pending:boolean}>(previous=>{
    const owner=workspaceOwner()?.generation;
    const newMailbox=owner!==previous.owner;
    // Preferences shown from the kept copy of this mailbox (t120) are this mailbox's own: the tree does not wait for the request.
    const loading=settingsLoadStatus()==='loading'||(accountUiPreferenceStatus()==='loading'&&!accountUiPreferencesShown());
    return {owner:owner??previous.owner,pending:owner!==undefined&&loading&&(newMailbox||previous.pending)};
  },{owner:undefined,pending:false});
  const sidebarPreferencesPending=()=>sidebarPreferenceLoad().pending;
  createEffect(()=>{if(!sidebarPreferencesPending()&&app.mailboxes().length>0)markSidebarTreeShown(()=>!!sidebarEl?.querySelector('[data-folder-id]'));});
  // The folders by id (t120): rows, handlers and effects look a folder up here instead of scanning the list.
  const boxById=createMemo(()=>indexById(app.mailboxes()));
  // Keep the existing geometry while the new account's preferences load.
  const folderMode=createMemo<'expanded'|'compact'|'hidden'>(previous=>
    sidebarPreferencesPending()?previous:accountUiPreferences().folderSidebarMode??'expanded','expanded');
  const [folderDrag,setFolderDrag]=createSignal<number|null>(null);
  const [dropFolder,setDropFolder]=createSignal<string|null>(null);
  function acceptsMessageDrop(event:DragEvent,id:string):boolean {
    if(!app.folderTreeVerified()||app.listLoading())return false;
    const box=boxById().get(id);
    const ids=peekMessageDrag(event,app.accountId());
    return !!box&&box.mailwomanSearchQuery===undefined&&!!ids&&ids.every(messageId=>app.messages().some(message=>message.id===messageId));
  }
  function dropMessages(event:DragEvent,id:string):void {
    setDropFolder(null);if(!acceptsMessageDrop(event,id))return;
    const ids=takeMessageDrag(event,app.accountId());if(!ids)return;
    event.preventDefault();
    const moving=ids.filter(messageId=>!app.messages().find(message=>message.id===messageId)?.mailboxIds[id]);
    if(moving.length)void app.moveMessage(moving,id);
  }
  onMount(()=>{const clear=()=>setDropFolder(null);window.addEventListener('dragend',clear);onCleanup(()=>window.removeEventListener('dragend',clear));});

  const [listDrag,setListDrag]=createSignal<number|null>(null);
  const [tileDrag,setTileDrag]=createSignal<number|null>(null);
  const [viewport,setViewport]=createSignal({width:window.innerWidth,height:window.innerHeight});
  const [bodySize,setBodySize]=createSignal({width:window.innerWidth-220,height:window.innerHeight-100});
  const [tileSize,setTileSize]=createSignal({width:window.innerWidth-520,height:window.innerHeight-100});
  let shellElement:HTMLDivElement|undefined;let bodyElement:HTMLDivElement|undefined;let tilesElement:HTMLDivElement|undefined;
  const folderMax=()=>Math.max(160,Math.min(600,viewport().width-560));
  const sidebarCompose=()=>app.layout()!=='ribbon'||mailFeature('showRibbonSidebarCompose');
  const sidebarCreateFolder=()=>!unifiedMailboxActive()&&mailFeature(app.layout()==='ribbon'?'showRibbonSidebarCreateFolder':'showCreateFolderButton');
  const sidebarSettings=()=>app.layout()!=='ribbon'||mailFeature('showRibbonSidebarSettings');
  const sidebarLogout=()=>app.layout()!=='ribbon'||mailFeature('showRibbonSidebarLogout');
  const folderWidth=createMemo((previous: number)=>sidebarPreferencesPending()?previous:
    folderMode()==='hidden' ? 0 : folderMode()==='compact' ? (sidebarCompose()&&sidebarCreateFolder()?104:64) :
      Math.max(160,Math.min(folderMax(),folderDrag() ?? accountUiPreferences().folderSidebarWidth ?? 220)),220);
  const listBounds=createMemo(()=>{
    const bottom=readingPane()==='bottom';
    return readingPaneSplit(bottom?bodySize().height:bodySize().width,listDrag() ?? (bottom?folderViewValue('listHeight'):folderViewValue('listWidth')),bottom);
  });
  const listSize=()=>listBounds().size;
  const tileExtent=()=>Math.max(1,isStackedLayout(workspaceLayout()) ? tileSize().height : tileSize().width);
  const tileFirst=()=>tileDrag() ?? tileExtent()*(accountUiPreferences().workspaceSplitRatio ?? 0.5);
  onMount(()=>{const update=():void=>{setViewport({width:window.innerWidth,height:window.innerHeight});if(bodyElement?.clientWidth)setBodySize({width:bodyElement.clientWidth,height:bodyElement.clientHeight});if(tilesElement?.clientWidth)setTileSize({width:tilesElement.clientWidth,height:tilesElement.clientHeight});};update();window.addEventListener('resize',update);const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(update);if(bodyElement)observer?.observe(bodyElement);if(tilesElement)observer?.observe(tilesElement);onCleanup(()=>{window.removeEventListener('resize',update);observer?.disconnect();});});
  createEffect(()=>{shellElement?.style.setProperty('--folder-width',`${folderWidth()}px`);shellElement?.style.setProperty('--folder-handle',folderMode()==='expanded'?'6px':'0px');bodyElement?.style.setProperty('--list-size',`${listSize()}px`);tilesElement?.style.setProperty('--tile-first',`${tileFirst()}px`);});
  // A pane whose tab is not open yet (setPanes runs just before subTabs.open)
  // sorts last, where its tab will be: sorting it first and then moving it made
  // <For> move the other panes' nodes, and moving a node drops its focus (t51).
  const orderedPanes=createMemo(()=>{const order=subTabs.tabs().map(tab=>tab.id);const at=(id:string):number=>{const index=order.indexOf(id);return index<0?Number.MAX_SAFE_INTEGER:index;};return [...panes()].sort((a,b)=>at(a.id)-at(b.id));});
  const [paneWindowRevision,setPaneWindowRevision]=createSignal(0);
  const views=createWorkspaceViews({ids:()=>{paneWindowRevision();return orderedPanes().filter(pane=>!pane.focusOnly&&!pane.detach?.isDetached()).map(pane=>pane.id);},activeId:subTabs.activeId,owner:()=>{const owner=workspaceOwner();return owner?.storageAuthority?JSON.stringify([owner.id,owner.storageAuthority,owner.generation]):null;},activate:subTabs.activate});
  // Standalone tabs leave the saved split views available for the next mail tab.
  const effectiveLayout=():WorkspaceLayout=>{paneWindowRevision();return narrow()||activePane()?.focusOnly?'tabs':workspaceLayout();};
  const showSplitViews=():boolean=>isSplitLayout(effectiveLayout())&&(workspaceTabDragging()||views.assignments().every(id=>id!==null));
  const paneVisible=(id:string):boolean=>{paneWindowRevision();if(subTabs.activeId()==='mail')return false;if(effectiveLayout()==='tabs')return subTabs.activeId()===id||companion()===id;const pane=panes().find(pane=>pane.id===id);return !pane?.focusOnly&&!pane?.detach?.isDetached()&&(!isSplitLayout(effectiveLayout())||views.slot(id)!==null);};
  const [dropView,setDropView]=createSignal<WorkspaceViewSlot|null>(null);
  function dragView(event:DragEvent,slot:WorkspaceViewSlot|null,drop=false):void {
    if(slot===null||!isSplitLayout(effectiveLayout()))return;
    const id=workspaceTabDragId(event,drop);
    const pane=id?panes().find(pane=>pane.id===id):undefined;
    if(!id||!pane||pane.kind==='settings'||pane.kind==='template')return;
    event.preventDefault();
    if(drop){
      setDropView(null);
      pane.detach?.reattach();
      views.assignView(id,slot);
      endWorkspaceTabDrag();
    }
    else {setDropView(slot);if(event.dataTransfer)event.dataTransfer.dropEffect='move';}
  }
  onMount(()=>{const clear=()=>{setDropView(null);endWorkspaceTabDrag();};window.addEventListener('dragend',clear);onCleanup(()=>window.removeEventListener('dragend',clear));});
  // The phone-width switch (t28-e6; the narrow shell below). Declared here: the
  // companion memo reads it on its first run.
  const narrow = createNarrowViewport();
  // t51: a message opened from a folder tab keeps that folder on screen beside it,
  // the way the Mail list stays beside its reader, so the row that opened it keeps
  // focus. Tabs layout only (split layouts give the message the other view slot,
  // masonry shows every pane); not where the reader covers the list.
  const companion=createMemo(():string|null=>{
    paneWindowRevision();
    const active=activePane();
    if(active?.kind!=='messages'||!active.opener||effectiveLayout()!=='tabs'||narrow()||readingPane()==='off'||accountUiPreferences().messageListCollapsed)return null;
    const opener=panes().find(pane=>pane.id===active.opener);
    return opener&&!opener.detach?.isDetached()?opener.id:null;
  });
  const composing=()=>activePane()?.kind==='composer';
  const [creatingFolder,setCreatingFolder]=createSignal(false);const createFolderAbility=useRenameContext();
  const composeButton=()=><button type="button" class={`btn btn--primary sidebar__compose ${a11y.focusable}`} aria-label={t('mail-compose')} title={t('mail-compose')} onClick={openNewMessage}>
          <Icon name="edit"/><span class="sidebar__box-name">{t('mail-compose')}</span>
        </button>;
  // t74: the reading pane. With it on (Right or Bottom, and not at phone width) a
  // message opened from the Mail list shows in this one reader beside the list
  // and the next one replaces it; it is not a tab. A double-click or Shift+Enter
  // asks for a tab, which takes this reader's view as it stands (no second fetch).
  // The pane is on screen (empty until a message is opened) whenever the setting
  // is on, so the first click does not narrow the list under the pointer and
  // swallow the second click of a double-click.
  const [preview,setPreview]=createSignal<MessageView|null>(null);
  const [previewDraft,setPreviewDraft]=createSignal<DraftPreviewSnapshot|null>(null);
  let previewSourceMailboxId:string|undefined;
  let previewId:string|null=null;let previewLoading:Promise<void>|undefined;
  // t109: the pane's message, as a signal, so a reload can put it back.
  const [previewMessage,setPreviewMessage]=createSignal<string|null>(null);
  const [selectionReset,setSelectionReset]=createSignal(0);
  const [listSelecting,setListSelecting]=createSignal(false);
  const [folderSelecting,setFolderSelecting]=createSignal<Record<string,boolean>>({});
  const selectionActive=()=>{const pane=activePane();return pane?.kind==='folder'?folderSelecting()[pane.id]===true:listSelecting();};
  function toggleListSelection():void {const pane=activePane();if(pane?.kind==='folder'){setFolderSelecting(modes=>({...modes,[pane.id]:!modes[pane.id]}));return;}const enabled=!listSelecting();setListSelecting(enabled);if(!enabled)app.clearSelection();}
  createEffect(on(app.accountId,()=>{setListSelecting(false);setFolderSelecting({});}));
  const previewVisible=()=>subTabs.activeId()==='mail'&&!narrow()&&readingPane()!=='off';
  const listVisible=()=>subTabs.activeId()==='mail' && (!previewVisible() || (preview()===null&&previewDraft()===null) || !accountUiPreferences().messageListCollapsed);
  const readersVisible=()=>!!activePane();
  const splitVisible=()=>listVisible() && (readersVisible() || previewVisible());
  let restoreIntent=0,draftPreviewIntent=0;
  function noteWorkspaceIntent():void {restoreIntent+=1;draftPreviewIntent+=1;}
  function canOpenPane(id?:string):boolean {if(id&&panes().some(pane=>pane.id===id))return true;if(panes().length<MAX_WORKSPACE_TABS-1)return true;app.showToast('info',t('mail-workspace-limit'));return false;}
  function openComposer(initial?:ComposeInitial,resumeDraftId?:string,restoredId?:string,draftAction?:{messageId:string;discard:boolean}):void {
    if(!restoredId)noteWorkspaceIntent();
    if(resumeDraftId){
      const existing=panes().find(pane=>pane.kind==='composer'&&pane.draftId===resumeDraftId);
      if(existing){
        existing.detach?.reattach();router.navigate('mail');subTabs.activate(existing.id);
        if(draftAction)existing.draftMessageId=draftAction.messageId;
        if(draftAction?.discard){
          if(existing.requestDraftDiscard)existing.requestDraftDiscard();
          else existing.discardDraftOnOpen=true;
        }
        return;
      }
    }
    if(!canOpenPane(restoredId))return;
    router.navigate('mail');
    const title=initial?.subject || rawT('mail-compose');
    const id=subTabs.open({kind:'composer',title,...(restoredId?{id:restoredId}:{})});
    setPanes(old=>[...old,{id,kind:'composer',title,...(draftAction?{draftMessageId:draftAction.messageId,discardDraftOnOpen:draftAction.discard}:{}),autoDetach:!restoredId&&settings()['mail.composeWindow']?.value==='window',...(resumeDraftId?{draftId:resumeDraftId}:{}),...(initial ? {initial} : {})}]);
  }
  function registerDraftDiscard(pane:Pane,request:()=>void):void{
    pane.requestDraftDiscard=request;
    if(pane.discardDraftOnOpen){pane.discardDraftOnOpen=false;request();}
  }
  function closeDiscardedDraftPreview(messageId:string|undefined):void{
    if(!messageId)return;
    if(previewId===messageId)closePreview();
    const reader=panes().find(pane=>pane.kind==='messages'&&pane.reference===messageId);
    if(reader)void closePane(reader.id);
  }
  function openNewMessage():void {openComposer();}
  function openImportedDraft(draft:StoredDraft):void {
    const owner=preferenceAccount();
    if(!owner||draft.accountId!==app.accountId()||owner.id!==draft.accountId||owner.storageAuthority!==draft.storageAuthority)return;
    saveDraft(draft,{allowEmpty:true});
    openComposer(undefined,draft.id);
  }
  // A recalled send (toast Undo, Outbox "Recall and edit") returns as a draft.
  createEffect(()=>{const id=recalledDraftId();if(id){takeRecalledDraft();openComposer(undefined,id);}});
  // Another module (Contacts: send a contact by email) asked for a composer.
  createEffect(()=>{if(pendingCompose()){const draft=takePendingCompose();if(draft)openComposer(draft);}});
  createEffect(()=>{if(messageOpenRequest()){const id=takeMessageOpenRequest();if(id)untrack(()=>{void openDraftOrMessage(id,undefined,'tab',true);});}});
  createEffect(()=>{if(draftPreviewRequest()){const request=takeDraftPreviewRequest();if(request)untrack(()=>{if(request.message){if(readingPane()!=='off'&&!narrow())openPreview(request.id);else openMessageTab(request.id);}else void viewReplyDraft(request.id);});}});
  async function viewReplyDraft(draftId:string):Promise<void>{
    const owner=preferenceAccount();if(!owner||owner.id!==app.accountId())return;
    const intent=++draftPreviewIntent,controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10_000);
    try{
      const draft=await loadDraftPreview(owner,draftId,controller.signal);
      if(intent!==draftPreviewIntent||!preferenceAccountIsCurrent(owner))return;
      noteWorkspaceIntent();router.navigate('mail');app.setSelection([]);
      if(draft.accountEmailId){
        if(readingPane()!=='off'&&!narrow())openPreview(draft.accountEmailId);
        else openMessageTab(draft.accountEmailId);
        const recoveryPane=panes().find(pane=>pane.draftPreview?.id===draft.id);
        if(recoveryPane)void closePane(recoveryPane.id);
        return;
      }
      if(readingPane()!=='off'&&!narrow()){
        closePreview();setPreviewDraft(draft);subTabs.activate('mail');
      }else{
        const id=`draft-preview:${owner.id}:${draft.id}`;if(!canOpenPane(id))return;
        const title=draft.subject||rawT('mail-no-subject');
        setPanes(old=>old.some(pane=>pane.id===id)?old.map(pane=>pane.id===id?{...pane,draftPreview:draft,title}:pane):[...old,{id,kind:'messages',title,draftPreview:draft}]);
        subTabs.open({id,kind:'messages',title});
      }
    }catch{if(intent===draftPreviewIntent&&preferenceAccountIsCurrent(owner))toast.error(t('mail-draft-load-failed'));}
    finally{clearTimeout(timer);}
  }
  const openingReplyDrafts=new Map<string,AbortController>();
  onCleanup(()=>{for(const controller of openingReplyDrafts.values())controller.abort();});
  const hasDraftPreview=createMemo(()=>previewDraft()!==null||panes().some(pane=>!!pane.draftPreview));
  createEffect(()=>{
    const owner=preferenceAccount();
    if(!hasDraftPreview()||!owner?.storageAuthority||owner.id!==app.accountId())return;
    const watch=connectAccountDraftWatch(owner,realtime);
    createEffect(()=>{
      const observed=watch.snapshot();
      if(!observed||!preferenceAccountIsCurrent(owner))return;
      const update=(draft:DraftPreviewSnapshot):DraftPreviewSnapshot=>{
        if(draft.previewSource!=='account'||draft.storageAuthority!==owner.storageAuthority)return draft;
        const remote=observed.items.find(item=>item.id===draft.id);
        const missing=!!draft.serverRevision&&observed.missing.get(draft.id)===draft.serverRevision;
        return (remote&&(remote.backingDraftPresent===false||remote.revision!==draft.serverRevision))||missing?{...draft,previewSource:'recovery'}:draft;
      };
      setPreviewDraft(draft=>draft&&update(draft));
      setPanes(previous=>{
        let changed=false;
        const next=previous.map(pane=>{
          const draft=pane.draftPreview&&update(pane.draftPreview);
          if(!draft||draft===pane.draftPreview)return pane;
          changed=true;
          return {...pane,draftPreview:draft};
        });
        return changed?next:previous;
      });
    });
  });
  const closeRemovedDraft=(event:Event):void=>{
    const change=(event as CustomEvent<DraftChange>).detail;
    if(change?.kind!=='delete'&&change?.kind!=='forget')return;
    const matches=(draft:DraftPreviewSnapshot|null|undefined)=>draft&&draft.id===change.id&&draft.accountId===change.accountId&&draft.storageAuthority===change.storageAuthority;
    if(matches(previewDraft()))closePreview();
    for(const pane of panes())if(matches(pane.draftPreview))void closePane(pane.id);
  };
  window.addEventListener(DRAFTS_CHANGED,closeRemovedDraft);
  onCleanup(()=>window.removeEventListener(DRAFTS_CHANGED,closeRemovedDraft));
  async function openReplyDraft(id:string):Promise<void>{
    const owner=preferenceAccount();if(!owner||owner.id!==app.accountId()||!preferenceAccountIsCurrent(owner))return;
    if(panes().some(pane=>pane.kind==='composer'&&pane.draftId===id)){openComposer(undefined,id);return;}
    if(!owner.storageAuthority)return;
    const key=`${owner.generation}:${id}`;if(openingReplyDrafts.has(key))return;
    const controller=new AbortController();openingReplyDrafts.set(key,controller);const timer=setTimeout(()=>controller.abort(),10_000);
    try{
      const {previewSource,accountEmailId:_accountEmailId,...draft}=await loadDraftPreview(owner,id,controller.signal);
      if(!preferenceAccountIsCurrent(owner))return;
      const cached=listDrafts(owner.id,owner.storageAuthority).find(value=>value.id===id);
      if(!cached||(previewSource==='account'&&cached.serverStatus==='saved'&&cached.serverRevision!==draft.serverRevision))saveDraft(draft,{allowEmpty:true});
      openComposer(undefined,id);
    }
    catch{if(preferenceAccountIsCurrent(owner))app.showToast('error',t('mail-draft-load-failed'));}
    finally{clearTimeout(timer);openingReplyDrafts.delete(key);}
  }
  function openFolderTab(mailboxId:string,restoring=false):void {
    const owner=preferenceAccount(),box=app.mailboxes().find(item=>item.id===mailboxId);
    if(!owner||owner.id!==app.accountId()||!box)return;
    const id=`folder:${owner.id}:${mailboxId}`;
    if(!canOpenPane(id))return;
    if(!restoring)noteWorkspaceIntent();
    if(!restoring)setNavOpen(false);
    router.navigate('mail');
    if(!panes().some(pane=>pane.id===id))setPanes(old=>[...old,{id,kind:'folder',title:box.name,reference:mailboxId}]);
    subTabs.open({id,kind:'folder',title:box.name});
  }
  // A renamed folder (t65, here or on another device) keeps its id: its open
  // folder and sharing tabs take the new name.
  createEffect(()=>{const boxes=boxById();for(const pane of panes()){if((pane.kind!=='folder'&&pane.kind!=='sharing')||!pane.reference)continue;const box=boxes.get(pane.reference);if(box&&box.name!==pane.title){pane.title=box.name;subTabs.rename(pane.id,box.name);}}});
  function openAttachmentTab(item:StripItem & {localFile?:File},restoring=false,split=false):void {
    const accountId=app.accountId();const template=app.downloadUrl();
    const local=!!item.localFile||item.blobId.startsWith('mw-local:');
    if(!accountId||(!template&&!local))return;
    if(!restoring)noteWorkspaceIntent();
    router.navigate('mail');
    const id=`attachment:${accountId}:${item.blobId}`;if(!canOpenPane(id))return;
    batch(()=>{
      const existing=panes().find(pane=>pane.id===id);
      if(!existing)setPanes(old=>[...old,{id,kind:'attachment',focusOnly:!split,title:item.name,attachment:{...item,downloadUrl:local?item.blobId:buildDownloadUrl(template!,{accountId,blobId:item.blobId,name:item.name,mime:item.mime})}}]);
      else if(!restoring&&existing.focusOnly!==!split){
        existing.focusOnly=!split;
        setPaneWindowRevision(value=>value+1);
      }
      subTabs.open({id,kind:'attachment',title:item.name});
    });
  }
  createEffect(() => {
    if (!app.accountId() || pendingNativeShares().length === 0) return;
    for (const share of takeNativeShares()) {
      const files = filesFromNativeShare(share);
      if (share.failedFiles) toast.error(t('mail-native-file-read-failed'));
      if (share.kind === 'open') {
        for (const file of files) {
          openAttachmentTab({ localFile: file, blobId: `native:${uuidv7()}`, name: file.name, size: file.size, mime: file.type });
        }
        continue;
      }
      const bodyText = [share.text, share.url && !share.text?.includes(share.url) ? share.url : undefined].filter(Boolean).join('\n\n');
      if (!files.length && !bodyText && !share.title) continue;
      openComposer({
        mode: 'new', to: '', cc: '', subject: (share.title ?? '').replace(/[\r\n]/g, ' '),
        bodyText, bodyHtml: bodyText ? `<p>${escapeHtml(bodyText).replace(/\r?\n/g, '<br>')}</p>` : '',
        attachments: [], inReplyTo: [], references: [], quotesDecrypted: false, nativeFiles: files,
      });
    }
  });
  const openAttachmentFromReader=(item:StripItem,split=false):void=>{
    if(split){let opener=subTabs.activeId();if(opener==='mail'&&previewId){openMessageTab(previewId);opener=subTabs.activeId();}setWorkspaceLayout('side-by-side');if(opener&&opener!=='mail')views.openBeside(opener);}
    openAttachmentTab(item,false,split);
  };
  const forwardReaderAttachment=(item:StripItem)=>forwardAttachmentFiles([{...item,emailId:item.emailId??'',subject:'',from:'',receivedAt:''}]);
  async function downloadAttachmentItem(item:StripItem):Promise<void>{
    const owner=preferenceAccount(),accountId=app.accountId(),template=app.downloadUrl();
    const local=item.blobId.startsWith('mw-local:');
    const current=()=>owner&&preferenceAccountIsCurrent(owner)&&app.accountId()===accountId&&mailFeature('allowDownload');
    if(!accountId||(!template&&!local)||!current())return;
    try {
      const decision=attachmentDecision(await loadAttachmentPolicy(),item);
      if(!current())return;
      if(!decision.allowed||decision.warning){openAttachmentTab(item);return;}
      const name=item.name.replace(/[\\/]/g,'_');
      if(local){
        const blob=await readLocalAttachment(item.blobId);
        if(current())saveBlob(blob,name);
        return;
      }
      const a=document.createElement('a');a.href=attachmentPolicyUrl(buildDownloadUrl(template!,{accountId,blobId:item.blobId,name:item.name,mime:item.mime}),item.emailId,false,false,true);a.download=name;a.rel='noopener';a.click();
    }catch{if(current())toast.error(t('mail-attachment-download-failed'));}
  }
  async function attachmentMessages(items:AttachmentItem[]):Promise<Email[]> {
    const owner=preferenceAccount(),account=app.accountId(),ids=[...new Set(items.map(item=>item.emailId))];
    if(!owner||!account||ids.length===0||ids.length>BULK_MESSAGE_LIMIT)throw new Error('selection');
    const result=await createConfiguredClient().jmap({using:[CAP_CORE,CAP_MAIL],methodCalls:[['Email/get',{accountId:account,ids,properties:[...HEADER_PROPERTIES]},'attachments']]});
    if(!preferenceAccountIsCurrent(owner)||app.accountId()!==account)throw new Error('account');
    const {list}=responseFor<{list:Email[]}>(result,'attachments');
    if(ids.some(id=>!list.some(message=>message.id===id)))throw new Error('missing message');
    return ids.map(id=>list.find(message=>message.id===id)!);
  }
  async function locateAttachmentMessage(item:AttachmentItem):Promise<void>{
    const owner=preferenceAccount(),[message]=await attachmentMessages([item]);
    if(!owner||!message||!preferenceAccountIsCurrent(owner))return;
    const folder=Object.keys(message.mailboxIds).find(id=>message.mailboxIds[id]&&app.mailboxes().some(box=>box.id===id));
    if(!folder)throw new Error('folder unavailable');
    await app.selectMailbox(folder);
    if(!preferenceAccountIsCurrent(owner))return;
    router.navigate('mail');subTabs.activate('mail');await openDraftOrMessage(message.id);
  }
  async function forwardAttachmentFiles(items:AttachmentItem[]):Promise<void>{
    const owner=preferenceAccount();if(!owner||!mailFeature('allowForward'))return;
    if(!items.length||items.length>BULK_MESSAGE_LIMIT||items.reduce((total,item)=>total+item.size,0)>BULK_BYTE_LIMIT)throw new Error('selection');
    const policy=await loadAttachmentPolicy();
    if(!preferenceAccountIsCurrent(owner)||!mailFeature('allowForward'))return;
    if(items.some(item=>!attachmentDecision(policy,item).allowed||attachmentDecision(policy,item).warning))throw new Error('attachment policy');
    openComposer({mode:'forward',to:'',cc:'',subject:items.length===1?items[0]!.name:t('mail-bulk-forward-subject',{count:items.length}),bodyHtml:'',bodyText:'',inReplyTo:[],references:[],quotesDecrypted:false,attachments:items.map(item=>({blobId:item.blobId,name:item.name,size:item.size,contentType:item.mime}))});
  }
  async function forwardAttachmentMessages(items:AttachmentItem[]):Promise<void>{
    if(!mailFeature('allowForward'))return;const messages=await attachmentMessages(items);
    if(mailFeature('allowForward'))openComposer(forwardMessages(messages,t('mail-bulk-forward-subject',{count:messages.length})));
  }
  async function zipAttachmentItems(items:AttachmentItem[]):Promise<void>{
    const owner=preferenceAccount(),account=app.accountId(),template=app.downloadUrl();
    if(!owner||!account||!template||!mailFeature('allowDownload'))return;
    const policy=await loadAttachmentPolicy();if(!preferenceAccountIsCurrent(owner))return;
    const groups=new Map<string,{emailId:string;label:string;items:ReturnType<typeof describe>[]}>();
    for(const item of items){const group=groups.get(item.emailId)??{emailId:item.emailId,label:item.subject,items:[]};group.items.push(describe({blobId:item.blobId,name:item.name,type:item.mime,size:item.size,partId:null}));groups.set(item.emailId,group);}
    await downloadZip({accountId:()=>preferenceAccountIsCurrent(owner)&&mailFeature('allowDownload')?account:null,downloadUrl:()=>template,showToast:(tone,message)=>{if(preferenceAccountIsCurrent(owner))app.showToast(tone,message);}},[...groups.values()],policy);
  }
  async function deleteAttachmentMessages(items:AttachmentItem[]):Promise<void>{const messages=await attachmentMessages(items);await app.trashMessage(messages.map(message=>message.id),messages);}
  function openReply(initial:ComposeInitial,sourceMailboxId?:string):void {openComposer(sourceMailboxId?{...initial,sourceMailboxId}:initial);}
  // The controls that open Settings warm the pane ahead of the click (t120 2.8.3, t126): hover and focus after the
  // registry's dwell, and pointer-down. The sidebar button takes the handlers itself; the ribbon's button belongs to
  // the ribbon, so the shell delegates for it. Nothing is requested from the API by this.
  const settingsWarm=warmHandlers(SETTINGS_SURFACE);
  const ribbonSettingsEntry=(target:EventTarget|null):Element|null=>target instanceof Element?target.closest('[data-testid="ribbon-group-settings"] button'):null;
  function warmRibbonSettings(event:PointerEvent|FocusEvent,phase:'enter'|'leave'|'down'):void {
    const entry=ribbonSettingsEntry(event.target);
    if(!entry)return;
    if(phase==='down'){settingsWarm.onPointerDown(event as PointerEvent);return;}
    // Moving between the button and its icon or label is not entering or leaving it.
    if(ribbonSettingsEntry(event.relatedTarget)===entry)return;
    const focus=event.type==='focusin'||event.type==='focusout';
    if(phase==='enter'){if(focus)settingsWarm.onFocus();else settingsWarm.onPointerEnter();}
    else if(focus)settingsWarm.onBlur();else settingsWarm.onPointerLeave();
  }
  function openSettings(restoring=false):void {
    if(!restoring)noteWorkspaceIntent();
    if(!restoring)markSettingsOpened(()=>settingsControlShown());
    router.navigate('mail');
    const id=`settings:${app.accountId() ?? ''}`;if(!canOpenPane(id))return;
    if(!panes().some(pane=>pane.id===id)) setPanes(old=>[...old,{id,kind:'settings',focusOnly:true,title:rawT('mail-nav-settings'),navigation:createSettingsNavigation()}]);
    subTabs.open({id,kind:'settings',title:rawT('mail-nav-settings')});
  }
  function openTemplateEditor():void {
    const owner=preferenceAccount();
    if(!owner||owner.id!==app.accountId()||!preferenceAccountIsCurrent(owner))return;
    const id=`template:${owner.id}`;
    if(!canOpenPane(id))return;
    noteWorkspaceIntent();
    const title=rawT('response-templates-untitled');
    const opener=subTabs.activeId();
    if(!panes().some(pane=>pane.id===id))setPanes(old=>[...old,{id,kind:'template',focusOnly:true,title,...(opener?{opener}:{})}]);
    subTabs.open({id,kind:'template',title});
  }
  // A menu asked for a Settings section (Create filter, Mute this list): open the tab and go there.
  createEffect(on(settingsRequest,request=>{if(!request)return;openSettings();queueMicrotask(()=>{const pane=panes().find(item=>item.id===`settings:${app.accountId() ?? ''}`);void pane?.navigation?.navigate({section:request.section,...(request.card?{card:request.card}:{})});});},{defer:true}));
  async function openExport(messageId:string):Promise<void> {
    const owner=preferenceAccount(),account=app.accountId();
    if(!owner||owner.id!==account||!preferenceAccountIsCurrent(owner))return;
    if(!featureOn('export')){app.showToast('error',t('mail-export-forbidden'));return;}
    // The dialog opens in place; with it switched off the message downloads as .eml. Settings is never opened from here.
    const open=app.openEmail()?.id===messageId?app.openEmail():app.listMessages().find(row=>row.id===messageId);
    if(open&&exportFromMenu(app,messageId,open))return;
    await app.exportMessage(messageId);
  }
  /** A message opened from the Mail list: the reading pane or a tab (t74, messageOpen.ts). Drafts open in compose either way. */
  function openFromList(messageId:string,gesture:OpenGesture):Promise<void>{
    // A message already open in its own tab goes to that tab: no second reader,
    // no second load, and the first click of a repeat double-click does not
    // flash the reading pane before the tab comes back.
    const tabbed=panes().some(pane=>pane.id===`message:${app.accountId() ?? ''}:${messageId}`);
    return openDraftOrMessage(messageId,undefined,tabbed?'tab':messageOpenTarget(gesture,{readingPane:readingPane(),narrow:narrow()}));
  }
  /** Resolve a managed draft, or adopt the existing message on explicit edit. */
  async function resumeMessageDraft(messageId:string,adopt:boolean,discard=false):Promise<'opened'|'unavailable'|'account-changed'>{
    const owner=preferenceAccount();
    if(!owner?.storageAuthority||owner.id!==app.accountId())return 'unavailable';
    try {
      const api=accountDraftApi(owner);
      const resolved=await api.resolve(messageId);
      if(!preferenceAccountIsCurrent(owner))return 'account-changed';
      const record=resolved.draft??(adopt?await api.adopt(messageId):null);
      if(!preferenceAccountIsCurrent(owner))return 'account-changed';
      if(record?.state){
        const cached=listDrafts(owner.id,owner.storageAuthority).find(draft=>draft.id===record.id);
        const active=panes().some(pane=>pane.kind==='composer'&&pane.draftId===record.id);
        // Refresh a cached server copy while preserving unconfirmed local edits.
        const newerServerCopy=cached?.serverStatus==='saved'&&record.status==='saved'&&
          Boolean(record.revision)&&record.backingDraftPresent!==false&&cached.serverRevision!==record.revision;
        if(!active&&(!cached||newerServerCopy)){
          saveDraft(localAccountDraft(record),{allowEmpty:true});
        }
        openComposer(undefined,record.id,undefined,{messageId,discard});
        return 'opened';
      }
    } catch {
      if(!preferenceAccountIsCurrent(owner))return 'account-changed';
    }
    return 'unavailable';
  }
  async function editDraft(messageId:string,discard=false):Promise<void>{
    if(await resumeMessageDraft(messageId,true,discard)==='unavailable'){
      toast.error(t(discard?'mail-draft-discard-pending':'mail-draft-edit-failed'));
    }
  }
  async function openDraftOrMessage(messageId:string,opener?:string,target:'pane'|'tab'='tab',focusOnly=false):Promise<void>{
    const message=app.messages().find(item=>item.id===messageId);
    if(message?.keywords?.['$draft']&&await resumeMessageDraft(messageId,false)!=='unavailable')return;
    if(target==='pane')openPreview(messageId);else openMessageTab(messageId,false,opener,focusOnly);
  }
  function openPreview(messageId:string):void {
    setPreviewDraft(null);
    noteWorkspaceIntent();
    router.navigate('mail');
    subTabs.activate('mail');
    previewSourceMailboxId=app.selectedMailboxId()??undefined;
    let view=preview();
    // The same message again (the second click of a double-click, a re-click): no refetch.
    if(view&&previewId===messageId&&!view.error()){announceOpen(view,previewLoading);return;}
    if(!view){view=app.createReaderView();setPreview(view);}
    previewId=messageId;setPreviewMessage(messageId);
    const loading=view.openMessage(messageId);previewLoading=loading;
    announceOpen(view,loading);
    prefetchNeighbours(messageId);
  }
  /** Opening a message warms its list neighbours (next, previous, then one further down), so j/k and arrow navigation hits the cache. Bounded to three, deduplicated by the read cache. */
  function prefetchNeighbours(messageId:string):void {
    const list=app.listMessages(),index=list.findIndex(message=>message.id===messageId);
    if(index<0)return;
    for(const neighbour of [list[index+1],list[index-1],list[index+2]])if(neighbour)app.prefetchMessage?.(neighbour.id,'focus');
  }
  const openReaderEmail=()=>activePane()?.kind==='messages'?activePane()?.view?.openEmail():previewVisible()?preview()?.openEmail():undefined;
  const closeActiveReader=():void=>{const pane=activePane();if(pane?.kind==='messages')void closePane(pane.id);else closePreview();};
  const workspaceCommands=()=>(<div class="workspace-bar" role="toolbar" aria-label={t('mail-workspace-layout')}>
          {/* With the sidebar hidden, its account indicator moves here: exactly one is ever shown. */}
          <Show when={accountIconInTopBar()}><LinkedAccountControl variant="icon"/></Show>
          <button type="button" class={`btn btn--ghost ${a11y.iconButton}`} aria-label={t(folderMode()==='hidden'?'mail-show-folders':'mail-hide-folders')} title={t(folderMode()==='hidden'?'mail-show-folders':'mail-hide-folders')} onClick={()=>setAccountUiPreferences({folderSidebarMode:folderMode()==='hidden'?'expanded':'hidden'})}><Icon name="folder"/></button>
          <button type="button" class={`btn btn--ghost ${a11y.iconButton}`} aria-pressed={folderMode()==='compact'} aria-label={t('mail-compact-folders')} title={t('mail-compact-folders')} onClick={()=>setAccountUiPreferences({folderSidebarMode:folderMode()==='compact'?'expanded':'compact'})}><Icon name="mailboxes"/></button>
          <Show when={(subTabs.activeId()==='mail'&&listVisible())||activePane()?.kind==='folder'}><button type="button" class={`btn btn--ghost ${a11y.iconButton}`} aria-label={t('mail-select-messages')} title={t('mail-select-messages')} aria-pressed={selectionActive()} onClick={toggleListSelection}><Icon name="bulkSelect"/></button></Show>
          <Show when={subTabs.activeId()==='mail'}><ReadingPaneControl/></Show>
          <Show when={openReaderEmail()}><button type="button" class={`btn btn--ghost ${a11y.iconButton}`} data-testid="workspace-close-message" aria-label={t('mail-reader-close-message')} title={t('mail-reader-close-message')} onClick={closeActiveReader}><Icon name="close"/></button></Show>
          <Show when={previewVisible()&&(preview()!==null||previewDraft()!==null)}><button type="button" class={`btn btn--ghost ${a11y.iconButton}`} aria-label={t('mail-toggle-list')} title={t('mail-toggle-list')} aria-pressed={listVisible()} onClick={()=>setAccountUiPreferences({messageListCollapsed:listVisible()})}><Icon name="layoutColumns"/></button></Show>

          <WorkspaceLayoutControls value={workspaceLayout()} onChange={setWorkspaceLayout}/>
          <Show when={listVisible()}><MessageOrderMenu order={messageOrder} scope={()=>`${app.accountId()}:${preferenceAccount()?.generation}:${app.selectedMailboxId()}`} class={`btn btn--ghost ${a11y.iconButton}`}/></Show>
          <UndoRedoControl/>
          <OutboxChip onOpenOutbox={()=>router.navigate('outbox')}/>
          <button type="button" class={`btn btn--ghost ${a11y.iconButton}`} title={t('mail-workspace-refresh')} aria-label={t('mail-workspace-refresh')} onClick={()=>{if(activePane()?.kind==='attachments')requestModuleAction('attachments','refresh');else if(activePane()?.kind==='folder')activePane()?.refresh?.();else void app.refreshCurrentMailbox({upstream:true});}}><Icon name="refresh" /></button>
        </div>);
  const commandRibbon=createCommandRibbon(()=>app.layout()==='ribbon');
  const [composerRibbonMount,setComposerRibbonMount]=createSignal<HTMLDivElement>();
  const [typingComposer,setTypingComposer]=createSignal<string>();
  const hideWorkspaceChrome=():boolean=>{
    paneWindowRevision();
    const pane=activePane();
    return pane?.kind==='composer'&&typingComposer()===pane.id&&!pane.detach?.isDetached();
  };
  function composerTypingFocus(id:string,focused:boolean):void {
    setTypingComposer(previous=>focused?id:previous===id?undefined:previous);
  }
  const ribbonButton=`btn btn--ghost ${ribbonCss.btn}`;
  const refreshWorkspace=()=>{if(activePane()?.kind==='attachments')requestModuleAction('attachments','refresh');else if(activePane()?.kind==='folder')activePane()?.refresh?.();else void app.refreshCurrentMailbox({upstream:true});};
  const ribbonLayoutActions=()=><>
    <RibbonGroup label={t('mail-workspace-view-mode')} icon="layoutColumns" priority={40}>
      <For each={WORKSPACE_LAYOUTS}>{mode=><RibbonItem><button type="button" class={ribbonButton} aria-pressed={workspaceLayout()===mode} onClick={()=>setWorkspaceLayout(mode)}><Icon name={mode==='tabs'?'layoutTabs':mode==='stack'?'layoutRows':mode==='masonry-stack'?'layoutMasonryRows':mode==='masonry-side-by-side'?'layoutMasonryColumns':'layoutColumns'}/><span>{t(`mail-workspace-${mode}`)}</span></button></RibbonItem>}</For>
    </RibbonGroup>
    <RibbonGroup label={t('mail-reading-pane')} icon="paneRight" priority={35}>
      <For each={READING_PANE_OPTIONS}>{mode=><RibbonItem><button type="button" class={ribbonButton} aria-pressed={readingPane()===mode} disabled={folderViewLocked('readingPane')} onClick={()=>{setAccountUiPreferences({readerCollapsed:false,...(mode!=='off'?{messageListCollapsed:false}:{})});setReadingPane(mode);}}><Icon name={mode==='right'?'paneRight':mode==='bottom'?'paneBottom':'eyeOff'}/><span>{t(`mail-reading-pane-${mode}`)}</span></button></RibbonItem>}</For>
    </RibbonGroup>
    <RibbonGroup label={t('mail-ribbon-group-folders')} icon="folder" priority={30}>
      <RibbonItem><button type="button" class={ribbonButton} aria-pressed={folderMode()!=='hidden'} onClick={()=>setAccountUiPreferences({folderSidebarMode:folderMode()==='hidden'?'expanded':'hidden'})}><Icon name="folder"/><span>{t(folderMode()==='hidden'?'mail-show-folders':'mail-hide-folders')}</span></button></RibbonItem>
      <RibbonItem><button type="button" class={ribbonButton} aria-pressed={folderMode()==='compact'} onClick={()=>setAccountUiPreferences({folderSidebarMode:folderMode()==='compact'?'expanded':'compact'})}><Icon name="mailboxes"/><span>{t('mail-compact-folders')}</span></button></RibbonItem>
      <Show when={previewVisible()}><RibbonItem><button type="button" class={ribbonButton} aria-pressed={listVisible()} onClick={()=>setAccountUiPreferences({messageListCollapsed:listVisible()})}><Icon name="layoutColumns"/><span>{t('mail-toggle-list')}</span></button></RibbonItem></Show>
    </RibbonGroup>
  </>;
  const ribbonMailActions=()=><RibbonGroup label={t('mail-ribbon-tab-home')} icon="mail" priority={25}>
    <Show when={accountIconInTopBar()}><RibbonItem><LinkedAccountControl variant="icon"/></RibbonItem></Show>
    <RibbonItem><button type="button" class={ribbonButton} aria-pressed={selectionActive()} onClick={toggleListSelection}><Icon name="bulkSelect"/><span>{t('mail-select-messages')}</span></button></RibbonItem>
    <RibbonItem><button type="button" class={ribbonButton} onClick={refreshWorkspace}><Icon name="refresh"/><span>{t('mail-workspace-refresh')}</span></button></RibbonItem>
    <RibbonItem><UndoRedoControl/></RibbonItem>
    <RibbonItem><OutboxChip onOpenOutbox={()=>router.navigate('outbox')}/></RibbonItem>
  </RibbonGroup>;
  const [closingPane,setClosingPane]=createSignal('');
  const visiblePaneTabs=()=>orderedPanes().filter(pane=>paneVisible(pane.id)).flatMap(pane=>{const tab=subTabs.tabs().find(tab=>tab.id===pane.id);return tab?[tab]:[];});
  const paneCloseMenu=createContextMenu({preferenceKey:'workspace',label:()=>subTabs.tabs().find(tab=>tab.id===closingPane())?.title??t('mail-workspace-layout'),scope:()=>`${app.accountId()}:${preferenceAccount()?.generation}:${effectiveLayout()}:${closingPane()}:${visiblePaneTabs().some(tab=>tab.id===closingPane())}`,actions:()=>visiblePaneTabs().some(tab=>tab.id===closingPane())?[workspaceCloseAction({tabs:visiblePaneTabs,id:closingPane,canClose:id=>id!=='mail',rtl:()=>document.documentElement.dir==='rtl',close:()=>{void closePane(closingPane());},closeMany:ids=>{void closePanes(ids);}})]:[]});
  function openPaneCloseMenu(event:MouseEvent|KeyboardEvent,id:string):void {
    if(effectiveLayout()==='tabs'||event.defaultPrevented)return;
    const target=event.target as Element|null;
    if(target?.closest('input,textarea,select,[contenteditable="true"],[role="menu"]'))return;
    if('key' in event&&event.key!=='ContextMenu'&&!(event.shiftKey&&event.key==='F10'))return;
    setClosingPane(id);paneCloseMenu.open(event);
  }
  const activeFolderSnapshot=createMemo(()=>{
    const owner=workspaceOwner();
    return owner?.storageAuthority&&owner.id===app.accountId()?folderSnapshot(primaryMailboxAuthority(),app.linkedMailboxId(),owner.id,owner.storageAuthority):undefined;
  });
  const sidebarCounts=createMemo(()=>displayedFolderCounts(app.mailboxes(),activeFolderSnapshot(),
    app.mailboxUnreadObservation(app.linkedMailboxId(),workspaceOwner()?.storageAuthority)));
  const countById=createMemo(()=>new Map(sidebarCounts().map(box=>[box.id,box])));
  const collapsedUnread=createMemo(()=>sidebarUnreadRollup(countById()));
  // A memo, so the list is re-read when the order, grouping, filter or time zone in effect changes and not on every
  // folder selection: the folder view is read through the open folder, and `on` runs when a source ran, equal or not.
  const messageOrderKey=createMemo(()=>JSON.stringify([settings()['mail.messageListOrder']?.value??'newest',folderViewValue('group'),folderViewValue('filter'),folderViewValue('filterQuery'),folderViewValue('sort'),settings()['time.displayZone']?.value]));
  createEffect(on(messageOrderKey,()=>{if(app.accountId())void app.refreshMessageOrder();},{defer:true}));
  /** `mail.closeOnDelete`: the message views (reading pane, message tabs, detached panes) of deleted messages close instead of staying open on a message that is gone. */
  function closeDeleted(ids:ReadonlySet<string>):void {
    const closing=viewsClosedByDelete(ids,{previewId,panes:panes()});
    if(closing.preview)closePreview();
    for(const id of closing.paneIds)void closePane(id,true);
  }
  function followMoved(event:MovedMessages):void {
    if(event.accountId!==app.accountId())return;
    if(event.mailboxId===app.selectedMailboxId()&&!app.selectedIds().size){
      setListSelecting(false);
      setSelectionReset(value=>value+1);
    }
    if(event.mode==='keep')return;
    const removed=new Set(event.ids),active=activePane();
    const sameList=event.mailboxId===app.selectedMailboxId()&&event.sort===(settings()['mail.messageListOrder']?.value??'newest');
    const available=new Set(app.listMessages().map(message=>message.id));
    const affected=panes().filter(pane=>pane.kind==='messages'&&pane.reference&&removed.has(pane.reference));
    const previewAffected=previewId!==null&&removed.has(previewId);
    const currentId=previewVisible()&&previewAffected?previewId:active?.kind==='messages'&&active.reference&&removed.has(active.reference)?active.reference:undefined;
    const sourceMatches=currentId===previewId?previewSourceMailboxId===event.mailboxId:active?.sourceMailboxId===event.mailboxId;
    const next=currentId&&sameList&&sourceMatches?moveNeighbour(currentId,event,available):undefined;
    if(next&&currentId===previewId)openPreview(next);else if(previewAffected)closePreview();
    if(next&&active&&active.reference===currentId){
      const owner=preferenceAccount();
      const closing=closePane(active.id,true),intent=restoreIntent;
      void closing.then(()=>{if(owner&&preferenceAccountIsCurrent(owner)&&restoreIntent===intent&&!panes().some(pane=>pane.id===active.id))openMessageTab(next,false,active.opener);});
    }
    for(const pane of affected)if(!(next&&pane===active))void closePane(pane.id,true);
  }
  onCleanup(onMessagesMoved(followMoved));
  onCleanup(onMessagesTrashed(event=>{
    if(event.accountId!==app.accountId())return;
    // The reading pane moves to the neighbouring message (`mail.afterDelete`) when it can; every other open view of a deleted message closes.
    const advances=event.mailboxId===app.selectedMailboxId()&&event.mailboxId===previewSourceMailboxId&&event.sort===(settings()['mail.messageListOrder']?.value??'newest')&&previewVisible()&&previewId!==null&&event.ids.includes(previewId);
    if(!advances){closeDeleted(new Set(event.ids));return;}
    const mode=settings()['mail.afterDelete']?.value??'next';
    const index=event.order.indexOf(previewId!),removed=new Set(event.ids);
    const available=new Set(app.listMessages().map(message=>message.id));
    const remaining=event.order.filter(id=>!removed.has(id)&&available.has(id));
    const next=mode==='close'?undefined:mode==='previous'?[...event.order.slice(0,index)].reverse().find(id=>!removed.has(id)&&available.has(id))??remaining[0]:event.order.slice(index+1).find(id=>!removed.has(id)&&available.has(id))??remaining.at(-1);
    if(next)openPreview(next);else closePreview();
    closeDeleted(removed);
  }));
  // Another client (or a rule) deleted a message that is open here: the refreshed folder list no longer holds it and the folder's total fell by as many.
  {let seen:ListSnapshot|null=null;
  createEffect(()=>{
    const ids=new Set(app.listMessages().map(message=>message.id)),total=app.total(),key=`${app.accountId()}:${app.selectedMailboxId()}:${settings()['mail.messageListOrder']?.value??'newest'}`;
    if(app.listLoading()||app.searchActive()||total===null){seen=null;return;}
    const gone=vanishedIds(seen,{key,ids,total});seen={key,ids,total};
    if(gone.size>0)untrack(()=>closeDeleted(gone));
  });}
  function closePreview():void {setPreviewDraft(null);const view=preview();previewId=null;setPreviewMessage(null);previewLoading=undefined;setPreview(null);view?.dispose();}
  /** t109: the pane's message after a reload. Not a user intent (the tab restore goes on); a message that is gone closes the pane quietly. */
  function restorePreview(messageId:string):void {
    if(preview())return;
    const view=app.createReaderView();setPreview(view);previewSourceMailboxId=app.selectedMailboxId()??undefined;previewId=messageId;setPreviewMessage(messageId);
    const loading=view.openMessage(messageId);previewLoading=loading;
    const gone=():void=>{if(previewId===messageId&&preview()===view&&(view.error()!==undefined||view.openEmail()===null))closePreview();};
    void loading.then(gone,gone);
  }
  // t51: opening a message leaves focus on the row that opened it; a polite
  // status names the message so the open is not silent for a screen reader.
  // Where the reader covers the list (the focused row is hidden) the reader
  // moves focus to its subject instead, and this says nothing.
  const [openedNotice,setOpenedNotice]=createSignal('');
  let noticeSeq=0;
  function announceOpen(view:MessageView,loading?:Promise<void>):void {
    const seq=++noticeSeq;
    queueMicrotask(()=>{
      if(seq!==noticeSeq||focusIsLost())return;
      const say=():void=>{if(seq!==noticeSeq)return;const subject=view.openEmail()?.subject;setOpenedNotice('');queueMicrotask(()=>{if(seq===noticeSeq)setOpenedNotice(t('mail-opened-announcement',{subject:subject||t('mail-no-subject')}));});};
      if(loading)void loading.then(say,()=>undefined);else say();
    });
  }
  function openMessageTab(messageId:string,restoring=false,opener?:string,focusOnly=false):void {
    if(!restoring)noteWorkspaceIntent();
    router.navigate('mail');
    const id=`message:${app.accountId() ?? ''}:${messageId}`;if(!canOpenPane(id))return;
    const sourceMailboxId=panes().find(pane=>pane.id===opener&&pane.kind==='folder')?.reference??(previewId===messageId?previewSourceMailboxId:app.selectedMailboxId()??undefined);
    const existing=panes().find(pane=>pane.id===id);
    if(!focusOnly&&opener&&isSplitLayout(effectiveLayout()))views.openBeside(opener);
    if(existing) {batch(()=>{if(!restoring){if(sourceMailboxId)existing.sourceMailboxId=sourceMailboxId;else delete existing.sourceMailboxId;if(opener)existing.opener=opener;else delete existing.opener;if(existing.focusOnly!==focusOnly){existing.focusOnly=focusOnly;setPaneWindowRevision(value=>value+1);}}subTabs.activate(id);});if(!restoring&&existing.view)announceOpen(existing.view);return;}
    const title=app.messages().find(message=>message.id===messageId)?.subject || rawT('mail-workspace-message');
    // t74: the reading pane's message asked for a tab takes the pane's view with
    // it, loaded or loading; the pane is empty after. One batch, so no frame
    // shows the list alone between the two.
    const adopted=!restoring&&previewId===messageId?preview():null;
    const view=adopted??app.createReaderView();
    const loading=adopted?previewLoading:undefined;
    batch(()=>{
      if(adopted){previewId=null;setPreviewMessage(null);previewLoading=undefined;setPreview(null);}
      setPanes(old=>[...old,{id,kind:'messages',title,view,reference:messageId,...(focusOnly?{focusOnly:true}:{}),...(sourceMailboxId?{sourceMailboxId}:{}),...(opener?{opener}:{})}]);
      subTabs.open({id,kind:'messages',title});
    });
    if(!restoring)announceOpen(view,adopted?loading:view.openMessage(messageId));
    else void view.openMessage(messageId);
  }
  /** `discard`: the user already chose to discard this tab's unsaved changes (a bulk close), so it does not ask again. */
  async function closePane(id:string,discard=false):Promise<void> {
    if(id==='mail') return;
    noteWorkspaceIntent();
    const pane=panes().find(item=>item.id===id),owner=preferenceAccount();
    // A composer asks while still detached, so its prompt opens in the window that holds it (t42).
    if(pane?.beforeClose && !await pane.beforeClose(discard)) return;
    pane?.detach?.reattach();
    if(pane?.navigation && !await pane.navigation.canLeave(discard)) return;
    if(!await confirmShellNavigation(id)) return;
    if((owner&&!preferenceAccountIsCurrent(owner))||panes().find(item=>item.id===id)!==pane)return;
    const wasActive=subTabs.activeId()===id;
    pane?.view?.dispose();setPanes(old=>old.filter(item=>item.id!==id));subTabs.close(id);
    if(wasActive) queueMicrotask(()=>document.getElementById(`subtab-tab-${subTabs.activeId()}`)?.focus());
  }
  // t50: Close other tabs / to the left / to the right / all tabs. The tabs with
  // unsaved changes are listed in one dialog: keep them open (the clean tabs still
  // close) or discard and close them all. Detached tabs close their window.
  const [dirtyClose,setDirtyClose]=createSignal<{titles:string[];answer:(discard:boolean)=>void}|null>(null);
  onCleanup(()=>dirtyClose()?.answer(false));
  const paneDirty=(pane:Pane):boolean=>pane.dirty?.()===true||pane.navigation?.isDirty()===true;
  async function closePanes(ids:string[]):Promise<void> {
    const targets=ids.filter(id=>id!=='mail'&&panes().some(pane=>pane.id===id));
    if(targets.length===0||dirtyClose())return;
    noteWorkspaceIntent();
    const owner=preferenceAccount();
    const dirty=new Set(targets.filter(id=>{const pane=panes().find(item=>item.id===id);return !!pane&&paneDirty(pane);}));
    let discard=false;
    if(dirty.size>0){
      const titles=[...dirty].map(id=>subTabs.tabs().find(tab=>tab.id===id)?.title??panes().find(pane=>pane.id===id)?.title??'');
      discard=await new Promise<boolean>(resolve=>setDirtyClose({titles,answer:value=>{setDirtyClose(null);resolve(value);}}));
      if(owner&&!preferenceAccountIsCurrent(owner))return;
    }
    for(const id of targets){if(dirty.has(id)&&!discard)continue;await closePane(id,dirty.has(id));}
  }
  createEffect(()=>{app.setActiveReader(surface()!=='mail' ? null : readersVisible() ? activePane()?.view ?? null : previewVisible() ? preview() : null);});
  let workspaceGeneration:number|undefined;
  onCleanup(observePreferenceAccount(owner=>{if(owner?.generation===workspaceGeneration)return;workspaceGeneration=owner?.generation;restoreIntent=0;setWorkspaceReady(false);setUnifiedVirtualMode(false);setUnifiedFolderCounts({});for(const pane of untrack(panes)){pane.view?.dispose();subTabs.close(pane.id);}setPanes([]);closePreview();subTabs.activate('mail');setWorkspaceOwner(owner);}));

  onCleanup(()=>{for(const pane of panes()) {pane.view?.dispose();subTabs.close(pane.id);}preview()?.dispose();app.setActiveReader(null);});
  // t13 26.13 (E9 mount): the mailbox ACL editor, reachable from the mailbox
  // context. Open for the currently-selected mailbox; only meaningful once a
  // mailbox + account are resolved.
  const sharingAccess=createSharingAccess(app.accountId,createConfiguredClient());
  createEffect(()=>{const id=app.selectedMailboxId(),account=app.accountId();if(id&&account)untrack(()=>{const box=boxById().get(id);if(box&&box.mailwomanSearchQuery===undefined)void sharingAccess.probe(id,true);});});
  async function openSharing(mailboxId:string,stillCurrent:()=>boolean=()=>true,restoring=false):Promise<void>{
    if(!restoring)noteWorkspaceIntent();
    const accountId=app.accountId();
    if(!accountId||!await sharingAccess.probe(mailboxId,true)||accountId!==app.accountId()||!sharingAccess.canShare(mailboxId)){if(!stillCurrent())return;app.showToast('error',t('mail-sharing-unavailable'));return;}
    if(!stillCurrent())return;
    const box=app.mailboxes().find(value=>value.id===mailboxId);if(!box)return;
    const id=`sharing:${accountId}:${mailboxId}`;if(!canOpenPane(id))return;router.navigate('mail');
    if(!panes().some(pane=>pane.id===id))setPanes(old=>[...old,{id,kind:'sharing',title:box.name,reference:mailboxId,accountId}]);
    subTabs.open({id,kind:'sharing',title:box.name});
  }

  // The shell router (plan §2.5): Mail/Outbox/Attachments + the four PIM modules
  // are hash-routed surfaces, so each PIM module is reachable + deep-linkable.
  // An unknown address (`#/bogus`) is replaced by the inbox; say why (t32-h10).
  const initialRouteExplicit=location.hash!==''&&location.hash!=='#'&&location.hash!=='#/';
  const router = createShellRouter(() => {
    void loadCatalog('errors').then(() => app.showToast('info', t('errors-mail-route-not-found')));
  },{retainedSurfaces:true,onExternalNavigation:()=>noteWorkspaceIntent()});
  const initialRoute=router.route();
  let initialRoutePending=true;
  const surface = (): ShellSurface => router.route().surface;
  createEffect(()=>{if(mailboxOpenRequest()&&takeMailboxOpenRequest())untrack(()=>{noteWorkspaceIntent();router.navigate('mail');subTabs.activate('mail');});});
  const launch=(id:string,action:ModuleAction)=>{requestModuleAction(id,action);router.navigate(id as ShellSurface);};
  const sidebarMenu=createEntityContextMenu({preferenceKey:'sidebar',items:()=>[...shownModules(),...(featureOn('views.attachments')?[{id:'attachments',label:t('mail-nav-attachments'),icon:'attachment' as const}]:[]),{id:'outbox',label:t('mail-nav-outbox'),icon:'clock' as const},...(settingsConfirmed()&&templatesAvailable()?[{id:'templates',label:t('response-templates-workspace'),icon:'book' as const}]:[])],id:item=>item.id,name:item=>item.label,scope:app.accountId,actions:item=>{
    const id=item.id as ShellSurface;
    return [
      {id:'open',label:t('common-open'),icon:item.icon,run:()=>router.navigate(id)},
      {id:'open-tab',label:t('mail-context-open-new-tab'),icon:'layoutTabs',run:()=>{const url=new URL(location.href);url.searchParams.delete('message');url.hash=`/${id}`;window.open(url.href,'_blank','noopener');}},
      ...(['calendar','tasks','notes','contacts','keys'].includes(id)?[{id:'new',label:t('common-new'),icon:'plus' as const,separatorBefore:true,run:()=>launch(id,'new')}]:[]),
      ...(['calendar','contacts','keys'].includes(id)?[{id:'import',label:t('common-context-import'),icon:'folder' as const,run:()=>launch(id,'import')}]:[]),
      ...(id==='tasks'?[{id:'my-day',label:t('common-context-my-day'),icon:'calendar' as const,run:()=>launch(id,'my-day')}]:[]),
      ...(id==='attachments'?[{id:'pinned',label:t('common-context-pinned'),icon:'pin' as const,run:()=>launch(id,'pinned')}]:[]),
      {id:'properties',label:t('workspace-view-properties'),icon:'settings',separatorBefore:true,run:()=>{setViewProperties(id as WorkspaceViewId);}},
      {id:'refresh',label:t('common-refresh'),icon:'sync',separatorBefore:true,run:async()=>{if(id==='attachments')launch(id,'refresh');else if(id==='outbox')await app.refreshOutbox();else if(id==='keys')await app.loadKeys();else if(id==='calendar')await app.calendarController().load();else if(id==='tasks')await app.loadTasks();else if(id==='notes')await app.loadNotes();else if(id==='contacts')await app.loadContacts();}},
    ];
  }});
  // t98: a surface the feature profile turns off (also when the profile loads or changes later) goes back to mail.
  async function openUnifiedMessage(row:UnifiedRow):Promise<void>{
    const owner=row.target.owner;if(!preferenceAccountIsCurrent(owner)||!await confirmShellNavigation()||!preferenceAccountIsCurrent(owner))return;
    try{
      if(app.linkedMailboxId()!==row.target.linkId)await app.switchLinkedMailbox(row.target.linkId,row.target.label);
      const current=preferenceAccount();if(!current||current.storageAuthority!==row.target.storageAuthority||app.linkedMailboxId()!==row.target.linkId)return;
      const folder=row.folderId??Object.keys(row.email.mailboxIds).find(id=>row.email.mailboxIds[id]);
      if(folder&&app.mailboxes().some(box=>box.id===folder))await app.selectMailbox(folder);
      if(!preferenceAccountIsCurrent(current))return;
      router.navigate('mail');subTabs.activate('mail');await openDraftOrMessage(row.email.id);
    }catch{toast.error(t('mail-context-failed'));}
  }
  const unifiedEnabled=()=>unifiedAvailable()&&settings()['mail.unifiedInbox']?.value===true;
  const unifiedAccountEnabled=()=>unifiedAvailable()&&workspaceUnifiedAccountEnabled();
  const unifiedSurfaceEnabled=()=>unifiedVirtualMode()?unifiedAccountEnabled():unifiedEnabled();
  createEffect(()=>{const active=surface()==='unified'&&unifiedAccountEnabled()&&unifiedVirtualMode();setUnifiedMailboxActive(active);if(active)clearSelectedFolders();});
  onCleanup(()=>setUnifiedMailboxActive(false));
  createEffect(()=>{if(unifiedMailboxRequest()&&takeUnifiedMailboxRequest()&&unifiedAccountEnabled())untrack(()=>{noteWorkspaceIntent();router.navigate('unified');});});
  const transfer=()=>{const request=pendingMessageTransfer();return request&&transfersEnabled()&&isTransferAccountCurrent(request.owner)?request:undefined;};
  createEffect(()=>{workspaceOwner();if(pendingMessageTransfer()&&!transfer())closeMessageTransfer();});
  const surfaceAllowed = (d: ShellSurface): boolean => viewMode(d)!=='hidden'&&!((d==='assistant'&&(!app.assist.can('assistant')||!assistPolicy().enabled))||(d==='notifications'&&!notificationViewEnabled())||(d==='unified'&&settingsLoadStatus()==='ready'&&!unifiedSurfaceEnabled())||(d==='templates'&&settings()['mail.templates.enabled']?.value===false)||(d==='attachments'&&!featureOn('views.attachments'))||(isPimSurface(d)&&!featureOn(d))||(d==='keys'&&!featureOn('keys')));
  createEffect(()=>{const d=surface();if(!surfaceAllowed(d))untrack(()=>router.navigate('mail'));});
  createEffect(()=>{const off=panes().filter(pane=>pane.surface!==undefined&&!surfaceAllowed(pane.surface)).map(pane=>pane.id);if(off.length>0)untrack(()=>void closePanes(off));});
  createEffect(()=>{const destination=surface(),accountId=app.accountId(),unified=unifiedSurfaceEnabled();untrack(()=>{
    if(destination==='mail'){if(activePane()?.surface)subTabs.activate('mail');return;}
    if(!surfaceAllowed(destination)||destination==='unified'&&!unified)return;
    if(!accountId)return;
    const module=APP_NAV_MODULES.find(item=>item.id===destination);
    const kind=destination==='attachments'?'attachments':destination==='outbox'?'outbox':'module';
    const title=module?rawT(`common-module-${module.id}`):rawT(destination==='unified'?'unified-mail-title':destination==='templates'?'response-templates-workspace':destination==='attachments'?'mail-nav-attachments':'mail-nav-outbox');
    const id=`surface:${accountId}:${destination}`;if(!canOpenPane(id)){router.navigate(activePane()?.surface??'mail');return;}
    if(!panes().some(pane=>pane.id===id))setPanes(old=>[...old,{id,kind,title,surface:destination,reference:destination}]);
    subTabs.open({id,kind,title});
  });});
  createEffect(()=>{const id=subTabs.activeId();untrack(()=>{if(!app.accountId())return;const destination=panes().find(pane=>pane.id===id)?.surface??'mail';if(surface()!==destination)router.navigate(destination);});});
  let restoringGeneration:number|undefined;
  createEffect(()=>{
    const owner=workspaceOwner(),status=settingsLoadStatus();const enabled=settings()['mail.resumeTabs']?.value!==false;
    // The shell can mount while the initial mailbox is still being resolved.
    if(app.listLoading()&&app.mailboxes().length===0)return;
    if(!enabled){
      clearWorkspace();
      // Disabling saved tabs must not disable explicit module deep links.
      if(initialRoutePending&&owner?.storageAuthority&&owner.id===app.accountId()){
        const intent=restoreIntent;
        queueMicrotask(()=>{if(preferenceAccountIsCurrent(owner)){
          if(initialRoutePending&&initialRouteExplicit&&intent===0&&restoreIntent===intent&&surfaceAllowed(initialRoute.surface))router.navigate(initialRoute.surface,initialRoute.param);
          initialRoutePending=false;
          setWorkspaceReady(true);
        }});
      }else setWorkspaceReady(true);
      return;
    }
    // t109: not while a mailbox switch is under way (a reload into a linked mailbox): the sign-in account's tabs would flash first.
    if(!owner?.storageAuthority||owner.id!==app.accountId()||status!=='ready'||restoringGeneration===owner.generation||app.switchingMailbox?.())return;
    restoringGeneration=owner.generation;
    const intent=restoreIntent;
    const restoreCurrent=()=>preferenceAccountIsCurrent(owner)&&restoreIntent===intent&&settings()['mail.resumeTabs']?.value!==false;
    const saved=readWorkspace(owner.id,owner.storageAuthority);
    void (async()=>{
      try {
        if(!saved||intent>0)return;
        for(const tab of saved.tabs){
          if(!restoreCurrent())return;
          if(tab.id==='mail')continue;
          try {
          if(tab.kind==='messages'&&tab.reference)openMessageTab(tab.reference,true);
          else if(tab.kind==='folder'&&tab.reference)openFolderTab(tab.reference,true);
          else if(tab.kind==='settings')openSettings(true);
          else if(tab.kind==='composer'&&tab.reference&&listDrafts(owner.id,owner.storageAuthority).some(draft=>draft.id===tab.reference))openComposer(undefined,tab.reference,tab.id);
          else if(tab.kind==='sharing'&&tab.reference)await openSharing(tab.reference,restoreCurrent,true);
          else if(tab.kind==='module'||tab.kind==='outbox'||tab.kind==='attachments'){
            router.navigate((tab.kind==='module'?tab.reference:tab.kind) as ShellSurface);
            await Promise.resolve();
          } else if(tab.kind==='attachment'&&tab.reference&&tab.messageId){
            const item=await resolveWorkspaceAttachment(createConfiguredClient(),owner.id,tab.messageId,tab.reference);
            if(!restoreCurrent())return;
            if(item)openAttachmentTab(item,true,tab.split===true);
          }

          const current=subTabs.tabs().find(value=>value.id===tab.id);
          if(current&&current.pinned!==tab.pinned)subTabs.togglePin(current.id);
          }catch{/* Removed or unauthorized references are omitted. */}
        }
        if(!restoreCurrent())return;
        saved.tabs.forEach((tab,index)=>subTabs.move(tab.id,index));
        subTabs.activate(saved.activeId);
        views.restore(saved.viewAssignments);
      } finally {
        // Flush restored-tab activation before applying the explicit route.
        await Promise.resolve();
        if(preferenceAccountIsCurrent(owner)){
        // An explicit initial module URL wins over the saved active tab. Keep
        // restored tabs, but never replace a newer navigation made while loading.
        if(initialRoutePending&&initialRouteExplicit&&intent===0&&restoreIntent===intent&&surfaceAllowed(initialRoute.surface))router.navigate(initialRoute.surface,initialRoute.param);
        initialRoutePending=false;
        setWorkspaceReady(true);
      }}
    })().catch(()=>{/* A stale/denied reference is never replaced by cached content. */});
  });
  createEffect(()=>{
    const owner=workspaceOwner();draftRevision();const tabs=subTabs.tabs(),activeId=subTabs.activeId();const currentPanes=panes();
    if(!workspaceReady()||!owner?.storageAuthority||!preferenceAccountIsCurrent(owner)||settingsLoadStatus()!=='ready'||settings()['mail.resumeTabs']?.value===false)return;
    const references:WorkspaceReference[]=tabs.flatMap(tab=>{
      const pane=currentPanes.find(value=>value.id===tab.id);
      if(tab.kind==='template'||pane?.draftPreview)return [];
      const reference=pane?.kind==='composer'?pane.draftId:pane?.attachment?.blobId??pane?.reference;
      return [{id:tab.id,kind:tab.kind,pinned:tab.pinned,...(reference?{reference}:{}),...(pane?.attachment?.emailId?{messageId:pane.attachment.emailId}:{}),...(pane?.kind==='attachment'&&!pane.focusOnly?{split:true as const}:{})}];
    }).slice(0,MAX_WORKSPACE_TABS);
    const active=currentPanes.find(pane=>pane.id===activeId);
    saveWorkspace({version:2,accountId:owner.id,storageAuthority:owner.storageAuthority,tabs:references,activeId:(active?.kind==='template'?active.opener:activeId)??'mail',layout:workspaceLayout(),viewAssignments:views.assignments()});
  });
  // t109: per mailbox, the folder, the pane's message, the list's top row and
  // the search are kept for this browser tab (state/sessionRestore.ts), and the
  // address bar names the mailbox, folder and message. The folder and search are
  // put back by the mail store as it loads the mailbox; the pane's message and
  // the scroll anchor here, once the tabs are back and the list has loaded.
  const [viewRestored,setViewRestored]=createSignal(false);
  const [listAnchor,setListAnchor]=createSignal<string|null>(null);
  const [restoreAnchor,setRestoreAnchor]=createSignal<string|null>(null);
  onCleanup(observePreferenceAccount(()=>{setViewRestored(false);setListAnchor(null);setRestoreAnchor(null);}));
  createEffect(()=>{
    const owner=workspaceOwner();
    if(viewRestored()||!owner?.storageAuthority||owner.id!==app.accountId()||!workspaceReady())return;
    const folder=app.selectedMailboxId();if(!folder||app.listLoading())return;
    untrack(()=>{
      setViewRestored(true);
      const url=readUrlTarget(),linkId=app.linkedMailboxId?.()??null;
      const view=restoreView(primaryMailboxAuthority(),owner,linkId,url);
      if(!view)return;
      if(view.anchor&&view.folder===folder){setListAnchor(view.anchor);setRestoreAnchor(view.anchor);}
      const message=view.message;
      if(!message||panes().some(pane=>pane.id===`message:${owner.id}:${message}`))return;
      if(!narrow()&&readingPane()!=='off')restorePreview(message);
      // A link to a message where there is no reading pane opens it in a tab.
      else if(url?.message===message&&url.mailbox===linkId)openMessageTab(message,true);
    });
  });
  // A folder change after the restore starts at the top.
  createEffect(on(()=>app.selectedMailboxId(),()=>{if(untrack(viewRestored)){setListAnchor(null);setRestoreAnchor(null);}},{defer:true}));
  createEffect(()=>{
    const owner=workspaceOwner();
    if(!viewRestored()||!owner?.storageAuthority||!preferenceAccountIsCurrent(owner)||owner.id!==app.accountId())return;
    const folder=app.selectedMailboxId(),message=previewMessage(),anchor=listAnchor();
    const search=app.searchActive()?app.search():'';
    rememberView(primaryMailboxAuthority(),owner,{...(folder?{folder}:{}),...(message?{message}:{}),...(anchor?{anchor}:{}),...(search.trim()?{search}:{})});
    const active=activePane();
    const shown=active?.kind==='messages'?active.reference:subTabs.activeId()==='mail'?message??undefined:undefined;
    writeUrlTarget({mailbox:app.linkedMailboxId?.()??null,...(folder?{folder}:{}),...(shown?{message:shown}:{})});
  });
  const mailEntering = createEntryMotion(surface);

  // Narrow-viewport shell (t28-e6). At phone width the sidebar is an off-canvas
  // drawer opened from a top bar (styles/app.css); `navOpen` is that drawer's
  // state and has no effect on the desktop grid. The bar itself only renders
  // when narrow, so the desktop DOM is the same as before.
  // `narrow` is declared above, before the companion memo that reads it.
  // One visible account indicator (t38 §2.3): the sidebar head owns it; compact
  // folders show it as an icon; a hidden desktop sidebar hands it to the top bar.
  const accountIconInSidebar = (): boolean => !narrow() && folderMode() === 'compact';
  const accountIconInTopBar = (): boolean => !narrow() && folderMode() === 'hidden';
  const [navOpen, setNavOpen] = createSignal(false);
  let sidebarEl: HTMLElement | undefined;
  // `mail.showSpam` off hides the Junk folder from navigation like a hidden folder; nothing is deleted.
  const hiddenFolders=createMemo(()=>new Set(accountUiPreferences().folderHidden??[]));
  const navHidden=(box:PreferenceFolder)=>hiddenFromNavigation<PreferenceFolder>(box,boxById(),hiddenFolders())||spamFolderHidden(box);
  // The arrangement (order, visual parents, pins) is shared with the Settings folder list: components/folderLayout.ts.
  const moveAbility=useRenameContext(),moveClient=createConfiguredClient();
  const folderLayout=createFolderLayout({
    folders:()=>app.mailboxes(),prefs:accountUiPreferences,update:setAccountUiPreferences,accountId:()=>app.accountId()??null,
    activity:()=>folderActivity(app.accountId()),
    serverAvailable:()=>app.folderTreeVerified()&&moveAbility()?.manages===true,
    moveOnServer:async(id,parent)=>{
      const owner=preferenceAccount();if(!app.folderTreeVerified()||!owner||!preferenceAccountIsCurrent(owner))return false;
      const box=app.mailboxes().find(value=>value.id===id);if(!box||!canMoveFolder(box,app.mailboxes(),moveAbility(),parent))return false;
      const result=await moveFolderTo(moveClient,owner.id,id,parent,{current:()=>preferenceAccountIsCurrent(owner)});
      await app.refreshFolders().catch(()=>{});
      return result.ok;
    },
  });
  // Starred folders (a marker, separate from pins) and the "starred only" filter: starred folders and the folders that hold them.
  const starredIds=createMemo(()=>new Set(accountUiPreferences().folderStarred));
  const isStarred=(id:string):boolean=>starredIds().has(id);
  const [starredOnly,setStarredOnly]=createSignal(false);
  const [arranging,setArranging]=createSignal<string|null>(null);
  const starredVisible=createMemo(()=>withAncestors(boxById(),accountUiPreferences().folderStarred??[]));
  const navigationFolders=createMemo(()=>visibleSidebarFolders(folderLayout.arranger.visual().filter(box=>!navHidden(box)),accountUiPreferences(),
    undefined,undefined,id=>countById().get(id)).filter(box=>!starredOnly()||starredVisible().has(box.id)));
  /** The folder tree, depth-first: system folders (with any subfolders), then the user's own folders; collapsed folders list no children. */
  const folderTreeRows=createMemo(()=>{
    const preferences=accountUiPreferences();
    // `folders.pinned.hideFromTree`: a pinned folder with no subfolders shows in the Pinned group only.
    const pinned=settings()['folders.pinned.hideFromTree']?.value===true?new Set(folderLayout.effective().folderPinned??[]):null;
    const rows=treeRows(navigationFolders(),()=>true,{...(folderLayout.anchored()?{}:folderLayout.sortOptions()),collapsed:new Set(preferences.folderCollapsed??[])}).filter(row=>!pinned?.has(row.box.id)||row.hasChildren);
    const split=rows.findIndex(row=>row.depth===0&&!row.box.role);
    return {system:split<0?rows:rows.slice(0,split),custom:split<0?[]:rows.slice(split)};
  });
  const sectionRows=(custom:boolean)=>custom?folderTreeRows().custom:folderTreeRows().system;
  const rowById=createMemo(()=>rowIndex(folderTreeRows().system,folderTreeRows().custom));
  const dndRows=createMemo<DndRow[]>(()=>[...sectionRows(false),...sectionRows(true)].map(row=>({id:row.box.id,depth:row.depth,hasChildren:row.hasChildren,expanded:row.expanded})));
  const folderDnd=folderLayout.dnd({rows:dndRows,selected:selectedFolderIds,scroller:()=>sidebarEl?.querySelector<HTMLElement>('.sidebar__scroll')??undefined,indent:()=>(parseFloat(getComputedStyle(document.documentElement).fontSize)||16)*0.9,onExpand:id=>toggleFolder(id,true)});
  const folderLockHint=(id:string):string|undefined=>{
    const lock=folderLayout.lockReason(id);
    return lock==='locked'||lock==='order-locked'||lock==='position-locked'||lock==='forced'?t(`folder-dnd-${lock}-hint`):undefined;
  };
  const folderMarquee=useFolderMarquee(()=>sectionRows(false).concat(sectionRows(true)).map(row=>row.box.id));
  // The Pinned group: pinned folders (the administrator's first) listed above the tree. They also keep their tree position
  // unless `folders.pinned.hideFromTree` is on, which hides a pinned folder with no subfolders from the tree.
  const pinnedIds=createMemo(()=>{
    const ids=folderLayout.effective().folderPinned??[],shown=new Set(navigationFolders().map(box=>box.id));
    return ids.filter(id=>shown.delete(id)); // First visible occurrence wins.
  });
  const pinDnd=createPinDnd({
    ids:pinnedIds,forced:folderLayout.forced,enabled:()=>folderLayout.layout().dnd.enabled&&!folderLayout.layout().locked,
    onReorder:order=>{setAccountUiPreferences({folderPinned:order});},
    onUnpin:id=>{setAccountUiPreferences({folderPinned:(accountUiPreferences().folderPinned??[]).filter(value=>value!==id)});},
    label:id=>boxById().get(id)?.name??'',
    inGroup:el=>el?.closest('[data-testid="sidebar-pinned-group"]')!=null,inNav:el=>el?.closest('.sidebar__nav')!=null,
  });
  /** One folder row; `pinned` renders it in the Pinned group (no twisty, no marquee, the pin drag binding). */
  // Selection state a row reads (t120). A selector tells only the rows whose answer changed, so opening a folder re-runs the
  // class and ARIA attributes of two rows; the multi-selection is read by a row only while there is one.
  const isActiveFolder=createSelector<string|null,string>(()=>surface()==='mail'?app.selectedMailboxId():null);
  const isDropFolder=createSelector<string|null,string>(dropFolder);
  const foldersPicked=createMemo(()=>selectedFolderIds().size>0);
  const folderPicked=(id:string):boolean=>foldersPicked()&&selectedFolderIds().has(id);
  /** A folder that had focus left the list (deleted here or elsewhere): focus goes to the row the tree's tab stop is on, not to <body>. */
  function refocusAfterRemoval(id:string):void {
    setTimeout(()=>{
      if(!sidebarEl?.isConnected||boxById().has(id))return;
      const active=document.activeElement;if(active&&active!==document.body&&active.isConnected)return;
      sidebarEl.querySelector<HTMLElement>('[data-folder-region] [role="treeitem"][tabindex="0"]')?.focus();
    },0);
  }
  // A mailbox was picked and the destination is not verified yet (t120): the tree on screen is still the one being left.
  // It stays, dimmed and marked busy, until the verified change of mailbox replaces it.
  const switchingAway=():boolean=>{const target=app.switchingMailboxTarget?.();return target!==undefined&&target!==app.linkedMailboxId();};
  function folderItem(id:string,custom:boolean,pinned:boolean){
    // The folder and its place in the tree come from the id indexes. A record or place with the same content as before keeps
    // the previous object, so a folder list made of new objects (every network answer) re-runs nothing in the row.
    const box=createMemo(()=>boxById().get(id)!,undefined,{equals:(previous,next)=>!next||sameFolder(previous,next)});const row=createMemo(()=>pinned?undefined:rowById().get(id),undefined,{equals:samePlace});const prefetch=mailPrefetchEvents(trigger=>app.prefetchMailbox?.(id,trigger)??(()=>undefined));
    const counts=createMemo(()=>{const current=countById().get(id)??box(),place=row();return place?.hasChildren&&!place.expanded?{...current,unreadEmails:collapsedUnread()(id)}:current;},undefined,{equals:sameFolder});
    const badge=createFolderCountBadge(counts);
    const label=createMemo(()=>badge.label(displayText(box().name)));
    const tree=createMemo(()=>treeAttrs(id,custom,pinned,row()?.depth??0,row()?.hasChildren?row()!.expanded:undefined,label()));
    let button:HTMLButtonElement|undefined;
    onCleanup(()=>{if(!pinned&&button?.closest('[role="treeitem"]')?.contains(document.activeElement))refocusAfterRemoval(id);});
    return (
              <FolderContextMenu box={box()} layout={folderLayout} depth={row()?.depth??0} treeItem={tree()} selection={selectedFolderIds} dnd={pinned?pinDnd:folderDnd} lockHint={()=>folderLockHint(id)} onArrange={()=>setArranging(id)} onHidden={()=>queueMicrotask(()=>{(sidebarEl?.querySelector<HTMLElement>('[data-folder-disclosure]')??sidebarEl?.querySelector<HTMLElement>('.sidebar__box--active')??sidebarEl?.querySelector<HTMLElement>('.sidebar__box'))?.focus();})} onOpenTab={()=>openFolderTab(box().id)} onOpen={()=>{router.navigate('mail');subTabs.activate('mail');void app.selectMailbox(box().id);}} onSettings={()=>{openSettings();const pane=panes().find(item=>item.id===`settings:${app.accountId() ?? ''}`);void pane?.navigation?.navigate({section:'folders'});}} onRetention={()=>{setRetentionFolder(box().id);openSettings();const pane=panes().find(item=>item.id===`settings:${app.accountId() ?? ''}`);void pane?.navigation?.navigate({section:'retention'});}} canShare={()=>sharingAccess.canShare(box().id)} onProbe={()=>void sharingAccess.probe(box().id,true)} onShare={()=>void openSharing(box().id)}>
              <button
                type="button" ref={button}
                {...prefetch}
                tabindex={-1} class={`sidebar__box ${a11y.focusable}`} {...(pinned?{'data-pinned-folder-id':id}:{'data-marquee-item':'','data-folder-id':id,'data-selected':folderPicked(id)?'true':undefined})}
                classList={{ 'sidebar__box--active': isActiveFolder(id),[folderDropTarget]:isDropFolder(id),[arrivalAnchor]:isArrival(treeKey(id,pinned)) }}
                onDragOver={event=>{if(acceptsMessageDrop(event,box().id)){event.preventDefault();if(event.dataTransfer)event.dataTransfer.dropEffect='move';setDropFolder(box().id);}}}
                onDragLeave={()=>setDropFolder(null)} onDrop={event=>dropMessages(event,box().id)}
                onKeyDown={event=>onFolderKey(event,id)} aria-expanded={row()?.hasChildren?row()!.expanded:undefined} aria-pressed={!pinned&&foldersPicked()?folderPicked(id):undefined}
                aria-label={label()} aria-description={[badge.tip(),isStarred(id)?t('folder-star-starred'):''].filter(Boolean).join(' · ')||undefined} title={displayText([box().name,...(accountUiPreferences().folderLabels?.[box().id]??[]).map(id=>app.tagByKeyword(id)?.name??id),...(isStarred(id)?[t('folder-star-starred')]:[])].join(' · '))}
                onClick={(event) => {
                  // Shift+click selects the range from the anchor, Ctrl/Cmd+click toggles: neither opens the folder.
                  if(!pinned&&(event.shiftKey||event.ctrlKey||event.metaKey)){event.preventDefault();clickFolder(visibleFolderIds(),id,{shift:event.shiftKey,toggle:event.ctrlKey||event.metaKey});return;}
                  clearSelectedFolders();
                  {const el=event.currentTarget;markFolderClicked(()=>el.classList.contains('sidebar__box--active'));}
                  router.navigate('mail');
                  subTabs.activate('mail');
                  void app.selectMailbox(box().id);
                }}
              >
                <Icon name={folderIcon(box(),accountUiPreferences())} style={{color:folderColour(id,accountUiPreferences().folderProps)}}/><span class="sidebar__box-name" style={{color:folderColour(id,accountUiPreferences().folderProps)}}>{displayText(box().name)}</span>
                <Show when={!pinned&&folderLayout.positionLocks().has(id)}><span class={dndCss.lockIcon} title={t('folder-dnd-position-locked-hint')}><Icon name="lock"/></span></Show>
                <Show when={isStarred(id)}><span class="sidebar__box-star" aria-hidden="true" data-testid="folder-star"><Icon name="star"/></span></Show>
                {' '}{badge.element}
                {arrivalIndicator(treeKey(id,pinned))}
              </button>
              <Show when={row()?.hasChildren}><button type="button" tabindex={-1} class={`sidebar__twisty ${a11y.focusable}`} data-folder-twisty="" aria-label={t(row()!.expanded?'folder-ops-collapse':'folder-ops-expand',{name:displayText(box().name)})} title={t(row()!.expanded?'folder-ops-collapse':'folder-ops-expand',{name:displayText(box().name)})} aria-expanded={row()!.expanded} onClick={()=>toggleFolder(id,!row()!.expanded)}><Icon name={row()!.expanded?'chevronDown':'chevron'}/></button></Show>
              </FolderContextMenu>
            );
  }
  function toggleFolder(id:string,expand:boolean):void {
    const collapsed=new Set(accountUiPreferences().folderCollapsed??[]);
    if(expand)collapsed.delete(id);else collapsed.add(id);
    setAccountUiPreferences({folderCollapsed:[...collapsed]});
  }
  /** Arrow keys walk the folder list; Right/Left open and close a folder with subfolders (ARIA tree behaviour). */
  /** The folders in view in tree order (collapsed folders hide their subfolders): the geometry of range selection. */
  const visibleFolderIds=createMemo(()=>[...sectionRows(false),...sectionRows(true)].map(row=>row.box.id));
  const visibleFolderIdSet=createMemo(()=>new Set(visibleFolderIds()));
  const isUserFolder=(id:string):boolean=>{const box=boxById().get(id);return !!box&&!box.role&&box.mailwomanSearchQuery===undefined;};
  const focusFolder=(id:string):void=>{sidebarEl?.querySelector<HTMLElement>(`[data-folder-region] [data-folder-id="${CSS.escape(id)}"]`)?.focus();};
  // ---- ARIA tree (role=tree / treeitem) over the folder rows --------------------------------------
  // Every row is a treeitem: aria-level (the user folders sit under the "User folders" node), aria-selected (the open
  // folder, or the folders in the multi-selection), aria-expanded where it has subfolders, and a roving tabindex so the
  // list is one Tab stop. Up/Down/Home/End move, Right opens or enters, Left closes or goes to the parent, typing jumps
  // to the next name starting with it, Enter/Space opens the folder. The buttons inside the row stay for the pointer.
  const userFoldersCollapsible=()=>settings()['folders.userSectionCollapsible']?.value!==false;
  const userFoldersCollapsed=()=>userFoldersCollapsible()&&accountUiPreferences().userFoldersCollapsed===true;
  const USER_FOLDERS_ID='__user-folders';
  const [treeFocus,setTreeFocus]=createSignal<string|null>(null);
  const treeKey=(id:string,pinned:boolean):string=>pinned?`pin:${id}`:id;
  const treeRowEls=():HTMLElement[]=>Array.from(sidebarEl?.querySelectorAll<HTMLElement>('[data-folder-region] [role="treeitem"][data-treeitem-id]')??[]).filter(el=>!el.closest('[hidden]'));
  const firstTreeKey=():string=>{const first=pinnedIds()[0];return first!==undefined?treeKey(first,true):(sectionRows(false)[0]?.box.id??sectionRows(true)[0]?.box.id??USER_FOLDERS_ID);};
  // The keys of the rows on screen: the pinned group, the system folders and, unless that section is closed, the user's
  // folders; none while the sidebar itself is hidden. What `treeRowEls()` finds in the document, from the data.
  const treeKeys=createMemo(()=>{
    const keys=new Set<string>();
    if(!narrow()&&folderMode()==='hidden')return keys;
    for(const id of pinnedIds())keys.add(treeKey(id,true));
    for(const row of sectionRows(false))keys.add(row.box.id);
    if(!userFoldersCollapsed())for(const row of sectionRows(true))keys.add(row.box.id);
    return keys;
  });
  const [arrival,setArrival]=createSignal<{key:string;trash:boolean}>();
  const isArrival=createSelector(()=>arrival()?.key);
  let arrivalTimer:ReturnType<typeof setTimeout>|undefined;
  const clearArrival=()=>{clearTimeout(arrivalTimer);setArrival(undefined);};
  const stopArrival=onMessageMotion(event=>{
    if(event.kind!=='arrived'||event.accountId!==app.accountId()||switchingAway()||unifiedMailboxActive()||(narrow()&&!navOpen()))return;
    if(document.documentElement.hasAttribute('data-reduced-motion')||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    const keys=treeKeys();
    const pinned=treeKey(event.folderId,true);
    let key=keys.has(event.folderId)?event.folderId:keys.has(pinned)?pinned:undefined;
    if(!key){
      const byId=indexById(folderLayout.arranger.visual());
      const seen=new Set<string>();
      let parent=byId.get(event.folderId)?.parentId;
      while(parent&&!seen.has(parent)){
        if(keys.has(parent)){key=parent;break;}
        if(keys.has(treeKey(parent,true))){key=treeKey(parent,true);break;}
        seen.add(parent);
        parent=byId.get(parent)?.parentId;
      }
      if(!key&&userFoldersCollapsed()&&keys.size&&navigationFolders().some(folder=>folder.id===event.folderId)&&sectionRows(true).length)key=USER_FOLDERS_ID;
    }
    if(!key)return;
    clearTimeout(arrivalTimer);
    setArrival({key,trash:event.trash});
    arrivalTimer=setTimeout(clearArrival,550);
  });
  const stopArrivalAccount=observePreferenceAccount(clearArrival);
  onCleanup(()=>{stopArrival();stopArrivalAccount();clearTimeout(arrivalTimer);});
  function arrivalIndicator(key:string):JSX.Element {
    return <Show keyed when={isArrival(key)?arrival():undefined}>{value=>
      <span class={folderArrival} aria-hidden="true" data-message-arrival={value.trash?'trash':'move'}><span class={arrivalIcon}><Icon name={value.trash?'delete':'mail'}/></span></span>
    }</Show>;
  }
  // The row holding the tree's tab stop: the row last focused while it is on screen, else the open folder, else the first row.
  const currentTreeKey=createMemo(():string=>{
    const focused=treeFocus();if(focused!==null&&treeKeys().has(focused))return focused;
    const active=surface()==='mail'?app.selectedMailboxId():null;
    return active&&visibleFolderIdSet().has(active)?active:firstTreeKey();
  });
  const isTreeStop=createSelector<string,string>(currentTreeKey);
  const treeTab=(key:string):number=>isTreeStop(key)?0:-1;
  function treeAttrs(id:string,custom:boolean,pinned:boolean,depth:number,expanded:boolean|undefined,name:string):Record<string,string|number|boolean|undefined>{
    const key=treeKey(id,pinned),selected=foldersPicked()?selectedFolderIds().has(id):isActiveFolder(id);
    return {role:'treeitem','data-treeitem-id':id,'data-treeitem-key':key,'aria-level':pinned?1:depth+(custom?2:1),'aria-selected':selected,'aria-expanded':expanded,'aria-label':name,tabindex:treeTab(key)};
  }
  function onTreeFocus(event:FocusEvent):void {
    const row=(event.target as HTMLElement).closest<HTMLElement>('[role="treeitem"][data-treeitem-key]');
    if(row)setTreeFocus(row.dataset['treeitemKey']??null);
  }
  let typeahead='',typeaheadTimer:ReturnType<typeof setTimeout>|undefined;
  /** Keys on a treeitem row itself (focus is on the row; the inner buttons keep their own handler). */
  function onTreeKey(event:KeyboardEvent,from?:HTMLElement):void {
    const row=from??event.target as HTMLElement;
    if(!row.matches?.('[role="treeitem"][data-treeitem-id]'))return;
    const id=row.dataset['treeitemId']??'',rows=treeRowEls(),at=rows.indexOf(row);
    const disclosure=id===USER_FOLDERS_ID,open=!userFoldersCollapsed();
    const go=(el:HTMLElement|undefined):void=>{if(el){event.preventDefault();el.focus();}};
    if(!disclosure&&folderDnd.key(event,id))return;
    if(event.altKey||event.ctrlKey||event.metaKey){
      if(!disclosure&&(event.ctrlKey||event.metaKey)&&!event.altKey&&event.key.toLowerCase()==='a'){event.preventDefault();selectAllFolders(visibleFolderIds(),isUserFolder);}
      return;
    }
    if(event.shiftKey&&(event.key==='ArrowDown'||event.key==='ArrowUp')&&!disclosure){event.preventDefault();const next=extendFolderSelection(visibleFolderIds(),id,event.key==='ArrowDown'?1:-1);if(next)focusFolder(next);return;}
    if(event.key==='Escape'&&selectedFolderIds().size>0){event.preventDefault();clearSelectedFolders();return;}
    const rtl=getComputedStyle(row).direction==='rtl',forward=rtl?'ArrowLeft':'ArrowRight',back=rtl?'ArrowRight':'ArrowLeft';
    const folderRow=disclosure?undefined:rowById().get(id);
    const expandable=disclosure?true:!!folderRow?.hasChildren,expanded=disclosure?open:!!folderRow?.expanded;
    const setExpanded=(value:boolean):void=>{if(disclosure){if(userFoldersCollapsible())setAccountUiPreferences({userFoldersCollapsed:!value});}else toggleFolder(id,value);};
    switch(event.key){
      case 'ArrowDown':return go(rows[at+1]);
      case 'ArrowUp':return go(rows[at-1]);
      case 'Home':return go(rows[0]);
      case 'End':return go(rows[rows.length-1]);
      case forward:
        if(expandable&&!expanded){event.preventDefault();setExpanded(true);return;}
        if(expandable&&expanded)return go(rows[at+1]);
        return;
      case back:{
        if(expandable&&expanded){event.preventDefault();setExpanded(false);return;}
        // To the parent: the nearest earlier row one level up.
        const level=Number(row.getAttribute('aria-level')??'1');
        for(let i=at-1;i>=0;i--)if(Number(rows[i]!.getAttribute('aria-level')??'1')<level)return go(rows[i]);
        return;
      }
      case 'Enter':case ' ':
        event.preventDefault();
        if(disclosure){setExpanded(!open);return;}
        row.querySelector<HTMLElement>('.sidebar__box')?.click();return;
      default:
    }
    if(event.key.length===1&&!event.shiftKey){
      typeahead+=event.key.toLowerCase();clearTimeout(typeaheadTimer);typeaheadTimer=setTimeout(()=>{typeahead='';},700);
      const label=(el:HTMLElement):string=>(el.getAttribute('aria-label')??'').toLowerCase();
      // A single repeated letter cycles through the names starting with it; more letters narrow the match.
      const needle=/^(.)\1*$/.test(typeahead)?typeahead[0]!:typeahead;
      const ordered=[...rows.slice(at+(needle.length===1?1:0)),...rows.slice(0,at+(needle.length===1?1:0))];
      const hit=ordered.find(el=>label(el).startsWith(needle));
      if(hit){go(hit);}
    }
  }
  function onFolderKey(event:KeyboardEvent,id:string):void {
    if(folderDnd.key(event,id))return;
    // Shift+Arrow extends the selection a row at a time, Ctrl/Cmd+A takes every visible user folder, Escape clears.
    if(event.shiftKey&&!event.altKey&&!event.ctrlKey&&(event.key==='ArrowDown'||event.key==='ArrowUp')){event.preventDefault();const next=extendFolderSelection(visibleFolderIds(),id,event.key==='ArrowDown'?1:-1);if(next)focusFolder(next);return;}
    if((event.ctrlKey||event.metaKey)&&!event.altKey&&event.key.toLowerCase()==='a'){event.preventDefault();selectAllFolders(visibleFolderIds(),isUserFolder);return;}
    if(event.key==='Escape'&&selectedFolderIds().size>0){event.preventDefault();clearSelectedFolders();return;}
    if(!['ArrowDown','ArrowUp','Home','End','ArrowLeft','ArrowRight'].includes(event.key))return;
    const treeRow=(event.currentTarget as HTMLElement).closest<HTMLElement>('[role="treeitem"][data-treeitem-id]');
    if(treeRow)onTreeKey(event,treeRow);
  }
  createEffect(()=>{
    const policy=readMailCachePolicy(),boxes=navigationFolders(),loading=app.listLoading();
    if(!policy.prefetchEnabled||!policy.idleEnabled||loading)return;
    const open=app.selectedMailboxId(),cancel=boxes.filter(box=>box.id!==open).map(box=>app.prefetchMailbox?.(box.id,'idle'));
    onCleanup(()=>cancel.forEach(stop=>stop?.()));
  });
  // Hiding the currently selected folder returns the main mail list to a visible
  // folder. Existing message/folder tabs remain legitimate direct destinations.
  createEffect(()=>{
    const selectedId=app.selectedMailboxId(),selected=selectedId?boxById().get(selectedId):undefined;
    if(!selected||!navHidden(selected))return;
    const fallback=navigationFolders().find(box=>box.role==='inbox')??navigationFolders()[0];
    if(fallback){void app.selectMailbox(fallback.id);queueMicrotask(()=>{
      if(document.activeElement===document.body)sidebarEl?.querySelector<HTMLElement>('.sidebar__box--active')?.focus();
    });}
  });
  let menuButton: HTMLButtonElement | undefined;
  // A drawer left open across a resize to desktop width would keep its scrim
  // state for the next narrowing; close it when the viewport widens.
  createEffect(() => {
    if (!narrow()) setNavOpen(false);
  });

  function openNav(): void {
    setNavOpen(true);
    // Into the drawer: the current destination if there is one, else its first control.
    queueMicrotask(() => {
      const target =
        sidebarEl?.querySelector<HTMLElement>('.sidebar__box--active') ??
        sidebarEl?.querySelector<HTMLElement>('button');
      target?.focus();
    });
  }

  /** Close the drawer. Focus returns to the menu button unless whatever closed
   *  it (Compose, Settings, the sharing dialog) has already taken focus. */
  // Switching mailbox (from the drawer's picker or anywhere else) closes the drawer.
  createEffect(on(() => app.linkedMailboxId?.() ?? null, () => closeNav(), { defer: true }));
  function closeNav(): void {
    if (!navOpen()) return;
    setNavOpen(false);
    queueMicrotask(() => {
      const active = document.activeElement;
      if (active === null || active === document.body || sidebarEl?.contains(active) === true) {
        menuButton?.focus();
      }
    });
  }

  /** Drawer keyboard handling: Escape closes it, and Tab cycles inside it — the
   *  page behind is under the scrim, so focus must not wander into it. */
  function onNavKeyDown(e: KeyboardEvent): void {
    if (!navOpen() || sidebarEl === undefined) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeNav();
      return;
    }
    if (e.key !== 'Tab') return;
    const stops = Array.from(sidebarEl.querySelectorAll<HTMLElement>('button:not([disabled])'));
    const first = stops[0];
    const last = stops[stops.length - 1];
    if (first === undefined || last === undefined) return;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  // What the top bar names: the open mailbox on the mail surface, otherwise the
  // surface the nav rail navigated to.
  const barTitle = createMemo((): string => {
    const s = surface();
    if (s === 'mail') {
      if (app.selectedMailboxId() === EVENTS_VIEW_ID) return t('mail-nav-events');
      const selected = app.selectedMailboxId(), box = selected ? boxById().get(selected) : undefined;
      return box?.name ?? t('mail-brand');
    }
    if (s === 'outbox') return t('mail-nav-outbox');
    if (s === 'unified') return t('unified-mail-title');
    if (s === 'templates') return t('response-templates-workspace');
    if (s === 'attachments') return t('mail-nav-attachments');
    return APP_NAV_MODULES.find((m) => m.id === s)?.label ?? t('mail-brand');
  });

  // Pull the mail catalog once for the whole mailbox area (idempotent).
  onMount(() => void loadCatalog('mail'));

  // Keyboard shortcuts owned by the mailbox screen (src/keymap/: one dispatcher,
  // the preset chosen in Settings). `next`/`previous` are the message list's and
  // `reply` the reader's. Each declines (returns false) off the mail surface or
  // with nothing to act on, so the key does what it would have done anyway.
  function shortcutContext(): 'list' | {readerId:string;tab:boolean} | null {
    if (surface() !== 'mail') return null;
    if (listVisible()) return 'list';
    const pane = activePane();
    if (pane && (pane.kind !== 'messages' || pane.detach?.isDetached() || pane.sourceMailboxId !== app.selectedMailboxId())) return null;
    const readerId = openReaderEmail()?.id;
    return readerId ? {readerId,tab:!!pane} : null;
  }
  function shortcutTargets(): string[] {
    if (surface() !== 'mail' || matchingMessageBusy()) return [];
    if (subTabs.activeId() === 'mail') {
      if (app.listLoading()) return [];
      if (listVisible() && app.selectedIds().size) return app.actionTargets();
      const id = openReaderEmail()?.id;
      return id && app.listMessages().some(row => row.id === id) ? [id] : [];
    }
    const pane = activePane();
    const id = pane?.kind === 'messages' && !pane.detach?.isDetached() && pane.view?.openEmail()?.id;
    return id ? [id] : [];
  }
  function shortcutMailAction(action: (ids: string[]) => unknown): boolean {
    const ids = shortcutTargets();
    if (!ids.length) return false;
    void action(ids); return true;
  }
  function closeByShortcut(kind: 'current' | 'others' | 'all', event: KeyboardEvent): boolean {
    if (event.repeat || dirtyClose()) return false;
    const targets = workspaceCloseTargets(subTabs.tabs(), subTabs.activeId(), id => id !== 'mail');
    if (kind === 'current') {
      if (!targets.current) return false;
      void closePane(targets.current);
    } else {
      if (!targets[kind].length) return false;
      void closePanes(targets[kind]);
    }
    return true;
  }
  useActions({
    closeTab: event => closeByShortcut('current', event),
    closeOtherTabs: event => closeByShortcut('others', event),
    closeAllTabs: event => closeByShortcut('all', event),
    settings: () => { openSettings(); return true; },
    refresh: () => { if (surface() !== 'mail') return false; if(activePane()?.kind==='attachments')requestModuleAction('attachments','refresh');else if(activePane()?.kind==='folder')activePane()?.refresh?.();else void app.refreshCurrentMailbox({upstream:true}); return true; },
    trash: () => shortcutMailAction(ids => app.trashMessage(ids)),
    markRead: () => shortcutMailAction(ids => app.markRead(ids, true)),
    markUnread: () => shortcutMailAction(ids => app.markRead(ids, false)),
    spam: () => mailFeature('showSpam') && shortcutMailAction(ids => app.markSpam(ids)),
    compose: () => {
      if (composing()) return false;
      openNewMessage();
      return true;
    },
    archive: () => {
      if (surface() !== 'mail') return false;
      const ids = shortcutTargets();
      if (ids.length === 0) return false;
      void app.archiveMessage(ids);
      return true;
    },
    search: () => {
      if (surface() !== 'mail') return false;
      if (!shellElement) return false;
      // The search input can be mounted but inert under another ribbon tab.
      // Use the tab's normal activation so auto-hide opens without pinning it.
      subTabs.activate('mail');
      listChrome.reveal();
      if (app.layout() === 'ribbon') shellElement.querySelector<HTMLButtonElement>('#ribbon-tab-search')?.click();
      const box = shellElement.querySelector<HTMLInputElement>('.mail-search__input');
      if (!box || box.closest('[hidden],[inert]')) return false;
      box.focus();
      return document.activeElement === box;
    },
  });


  // Realtime PIM refetch (plan §1.8): the push controller broadcasts a coarse
  // ping on every PIM mutation (t5-e8); on it, refetch the open PIM module so it
  // updates without a manual refresh. Granular PIM keys are honored if present.
  onMount(() => {
    const off = app.onRealtimeChange((change) => {
      const s = surface();
      if (isPimSurface(s) && shouldRefetchPim(s, change)) refetchPim(app, s);
      // V4 (plan §2.2/§2.5): a crypto `StateChange` arrives as the coarse push
      // ping (like PIM); when the key list is open, reload it so a key generated
      // /imported/trusted in another session appears without a manual refresh.
      else if (s === 'keys') void app.loadKeys();
    });
    onCleanup(off);
  });

  // Match short lists to keep the controls below them stable. AsyncPending
  // bounds long lists so off-screen placeholders do not delay the switch.
  const [folderRows,setFolderRows]=createSignal(6);
  createEffect(()=>{
    if(sidebarPreferencesPending()||app.mailboxes().length===0)return;
    const visible=navigationFolders();
    const custom=visible.filter(box=>!box.role).length;
    setFolderRows(visible.length-custom+(custom>0?1:0)+(userFoldersCollapsed()?0:custom));
  });

  const listChrome=createMobileScrollChrome({
    root:()=>shellElement,
    selector:'.mail-pane .list__scroll',
    trackedOffsets:true,
    active:()=>listVisible()&&settings()['ui.workspace.hideListBarsOnScroll']?.value!==false,
    scope:()=>JSON.stringify([app.accountId(),app.selectedMailboxId(),app.search(),app.layout()]),
  });
  function showListChrome(event:MouseEvent):void {
    listChrome.reveal();
    if (event.detail > 0) return; // Avoid opening the soft keyboard on tap.
    queueMicrotask(()=>{
      const controls=shellElement?.querySelectorAll<HTMLElement>('.mail-list-scroll-chrome button, .mail-list-search-chrome input');
      Array.from(controls??[]).find(control=>!control.closest('[hidden],[inert],button:disabled'))?.focus({preventScroll:true});
    });
  }
  return (
    <CommandRibbonContext.Provider value={commandRibbon}><div class="shell workspace-shell mw-custom-mail" onPointerDown={event=>{noteWorkspaceIntent();warmRibbonSettings(event,'down');}} onPointerOver={event=>warmRibbonSettings(event,'enter')} onPointerOut={event=>warmRibbonSettings(event,'leave')} onFocusIn={event=>warmRibbonSettings(event,'enter')} onFocusOut={event=>warmRibbonSettings(event,'leave')} onClick={noteWorkspaceIntent} onKeyDown={noteWorkspaceIntent} ref={shellElement} data-folder-mode={folderMode()} data-mail-list-compact={listChrome.hidden()?'true':undefined}>
      <AppearanceCustomizationRuntime owner={() => {const accountId = app.accountId(); return accountId ? {kind: 'mailbox', accountId} : null;}} />

      <Show when={narrow()}>
        <header class="shell__bar">
          <button
            type="button"
            ref={menuButton}
            class={`btn btn--ghost shell__menu ${a11y.iconButton}`}
            aria-label={t('common-nav-open')}
            aria-expanded={navOpen()}
            aria-controls="shell-nav"
            onClick={openNav}
          >
            <Icon name="menu" />
          </button>
          <span class="shell__bar-title">{displayText(barTitle())}</span>
          {/* Acting in the wrong mailbox is the risk: while a linked child
              mailbox is active, the phone bar names it (the switcher is in the drawer). */}
          <Show when={app.linkedMailboxId?.() ? app.me()?.username : undefined}>{address=>
            <button type="button" class={`btn btn--ghost shell__account-chip ${a11y.focusable}`} data-account-indicator="chip"
              aria-label={accountIndicatorLabel(address(),true,mailboxNickname(app.linkedMailboxId()))} data-tooltip={accountIndicatorLabel(address(),true,mailboxNickname(app.linkedMailboxId()))} aria-controls="shell-nav" onClick={openNav}>
              <Icon name="users"/><span class="shell__account-chip-text">{isolate(mailboxNickname(app.linkedMailboxId())??address())}</span>
            </button>}
          </Show>
          <Show when={app.layout()!=='ribbon'}>          <button
            type="button"
            class={`btn btn--primary shell__bar-compose ${a11y.focusable}`}
            onClick={openNewMessage}
          >
            {t('mail-compose')}
          </button></Show>
        </header>
        <Show when={navOpen()}>
          <button
            type="button"
            class="shell__scrim"
            tabindex={-1}
            aria-label={t('common-nav-close')}
            onClick={closeNav}
          />
        </Show>
      </Show>
      {/* Every control in the sidebar either navigates or opens a dialog, so any
          button activated inside it also closes the narrow drawer. */}
      <aside
        class="sidebar"
        aria-busy={sidebarPreferencesPending()}
        hidden={!narrow() && folderMode()==='hidden'}
        id="shell-nav"
        classList={{ 'sidebar--open': navOpen() }}
        ref={sidebarEl}
        onKeyDown={onNavKeyDown}
        onClick={(e) => {
          // The mailbox picker's trigger only opens its menu; choosing a
          // mailbox closes the drawer through the switch itself (below).
          if (e.target instanceof Element && e.target.closest('button') !== null && e.target.closest('.sidebar__account') === null && e.target.closest('[data-testid="folder-selection-bar"]') === null && e.target.closest('[data-folder-disclosure]')===null && e.target.closest('[data-folder-twisty]')===null) closeNav();
        }}
      >
        <div class="sidebar__head">
          <span class="sidebar__brand" title={branding()?.brandName || t('mail-brand')}><Show when={brandAssetUrl(branding()?.logoUrl)}>{url=><img src={url()} alt={branding()?.brandName||'Mailwoman'} class="sidebar__brand-logo"/>}</Show>{branding()?.brandName || t('mail-brand')}</span>
          {/* The one account indicator and switcher (t38 §2.3): text in the
              expanded sidebar, a one-letter button when the folders are compact. */}
          <Show when={app.me()}><div class="sidebar__account" data-variant={accountIconInSidebar()?'icon':'full'}><LinkedAccountControl variant={accountIconInSidebar()?'icon':'full'}/></div></Show>
        </div>
        <Show when={!sidebarPreferencesPending()&&(sidebarCompose()||sidebarCreateFolder())}>
          <div class="sidebar__compose-row">
            <Show when={sidebarCompose()}>{composeButton()}</Show>
            <Show when={sidebarCreateFolder()}>
              <button type="button" class={`btn btn--ghost sidebar__create-folder ${a11y.focusable} ${sidebarCompose()?a11y.iconButton:''}`} aria-label={t('folder-create')} title={createFolderAbility()?.manages===false?t('folder-create-unavailable'):t('folder-create')} aria-disabled={createFolderAbility()?.manages===false} onClick={()=>{if(createFolderAbility()?.manages!==false)setCreatingFolder(true);}}>
                <Icon name="folderPlus"/><Show when={!sidebarCompose()}><span class="sidebar__box-name">{t('folder-create')}</span></Show>
              </button>
            </Show>
          </div>
        </Show><Show when={creatingFolder()}><CreateFolderDialog onClose={()=>setCreatingFolder(false)}/></Show>
        <Show when={arranging()}>{id=><FolderMoveToDialog moving={movingSet(folderLayout.arranger.visual(),selectedFolderIds(),id())} arranger={folderLayout.arranger} policy={folderLayout.policy} onClose={()=>setArranging(null)}/>}</Show>
        <FolderNestDialog arranger={folderLayout.arranger} nameOf={id=>boxById().get(id)?.name??''}/>
        <p class={folderSrOnly} role="status" aria-live="polite" data-testid="folder-dnd-status">{folderDnd.announcement()}</p>
        <Show when={!sidebarPreferencesPending()} fallback={<div class="sidebar__scroll"><AsyncPending variant="folders" rows={folderRows()} quiet message={t('mail-folders-loading')}/></div>}>
        <Show when={!unifiedMailboxActive()&&(accountUiPreferences().folderStarred?.length??0)>0}><button type="button" class={`btn btn--ghost sidebar__starred-only ${a11y.focusable}`} aria-pressed={starredOnly()} title={t('folder-star-only-help')} onClick={()=>setStarredOnly(!starredOnly())}><Icon name={starredOnly()?'star':'starOutline'}/><span class="sidebar__box-name">{t('folder-star-only')}</span></button></Show>
        <div class={folderBulkCss.paneBody}>
        <div class="sidebar__scroll" classList={{[folderBulkCss.listInset]:selectedFolderIds().size>0}} ref={folderMarquee.ref}>{folderMarquee.liveRegion()}
        <FolderCreationControl layout={folderLayout}><nav class="sidebar__nav" {...pinDnd.unpinProps} aria-label={t('mail-nav-mailboxes')} aria-busy={(!!app.me()&&app.mailboxes().length===0)||switchingAway()} data-switching={switchingAway()?'true':undefined}>
          <Show when={!unifiedMailboxActive()} fallback={<div class="sidebar__folder-rows" data-unified-folders onContextMenu={event=>{event.preventDefault();event.stopPropagation();}}><For each={['inbox','all','sent','drafts','archive','junk','trash'] as const}>{role=><button type="button" class={`sidebar__box ${a11y.focusable}`} classList={{'sidebar__box--active':unifiedFolderRole()===role}} data-testid={`unified-role-${role}`} onClick={()=>requestUnifiedMailbox(role)}><Icon name={role==='inbox'?'inbox':role==='sent'?'sent':role==='drafts'?'compose':role==='archive'?'archive':role==='junk'?'spam':role==='trash'?'delete':'mail'}/><span class="sidebar__box-name">{t(`unified-mail-role-${role}`)}</span>{' '}<span class="sidebar__badge" title={t('unified-mail-unread',{count:unifiedFolderCounts()[role]?.unread??'—'})}>{unifiedFolderCounts()[role]?.unread??'—'}</span>{' '}<span class="sidebar__badge" data-secondary="true" title={t('unified-mail-total',{count:unifiedFolderCounts()[role]?.total??'—'})}>{unifiedFolderCounts()[role]?.total??'—'}</span></button>}</For></div>}>
          <div class="sidebar__folder-rows" data-folder-region role={app.mailboxes().length>0?'tree':undefined} aria-label={app.mailboxes().length>0?t('mail-nav-mailboxes'):undefined} aria-multiselectable={app.mailboxes().length>0?'true':undefined} onKeyDown={onTreeKey} onFocusIn={onTreeFocus}>
          <Show when={app.me()&&app.mailboxes().length===0}><AsyncPending variant="folders" rows={folderRows()} quiet message={t('mail-folders-loading')} onRetry={()=>void app.refreshFolders()}/></Show>
          <Show when={pinnedIds().length>0}>
            <div class={dndCss.pinnedGroup} role="group" aria-label={t('folder-pinned-group')} data-testid="sidebar-pinned-group" {...pinDnd.groupProps}>
              <div class={dndCss.groupLabel} aria-hidden="true">{t('folder-pinned-group')}</div>
              <For each={pinnedIds()}>{id=>folderItem(id,false,true)}</For>
              <Show when={pinDnd.dragging()}><div class={dndCss.topTarget} data-testid="pinned-unpin-zone" {...pinDnd.unpinProps}>{t('folder-pinned-unpin-zone')}</div></Show>
            </div>
          </Show>
          <For each={[false,true]}>{custom=><>
          <Show when={custom&&sectionRows(true).length>0}>
            <div role="treeitem" data-treeitem-id={USER_FOLDERS_ID} aria-level={1} aria-label={t('mail-user-folders')} aria-expanded={!userFoldersCollapsed()} aria-controls="sidebar-user-folders" aria-selected={false} tabindex={treeTab(USER_FOLDERS_ID)}
              onClick={event=>{if(userFoldersCollapsible()&&event.target===event.currentTarget)setAccountUiPreferences({userFoldersCollapsed:!userFoldersCollapsed()});}}>
              <Show when={userFoldersCollapsible()} fallback={<span class="sidebar__box"><Icon name="folder"/><span class="sidebar__box-name">{t('mail-user-folders')}</span></span>}>
                <button type="button" tabindex={-1} class={`sidebar__box ${a11y.focusable}`} classList={{[arrivalAnchor]:isArrival(USER_FOLDERS_ID)}} data-folder-disclosure="" aria-label={t('mail-user-folders')} title={t('mail-user-folders')}
                  aria-expanded={!userFoldersCollapsed()} aria-controls="sidebar-user-folders" onClick={()=>setAccountUiPreferences({userFoldersCollapsed:!userFoldersCollapsed()})}>
                  <Icon name={userFoldersCollapsed()?'chevron':'chevronDown'}/><span class="sidebar__box-name">{t('mail-user-folders')}</span>
                  {arrivalIndicator(USER_FOLDERS_ID)}
                </button>
              </Show>
            </div>
          </Show>
          <div class="sidebar__folder-rows" id={custom?'sidebar-user-folders':undefined} role={custom?'group':undefined} hidden={sectionRows(custom).length===0||(custom&&!!userFoldersCollapsed())}>
          <Show when={!custom||!userFoldersCollapsed()}>
          <For each={sectionRows(custom).map(row=>row.box.id)}>
            {(id) => folderItem(id,custom,false)}
          </For>
          </Show></div></>}</For>
          </div>
          </Show><Show when={sectionRows(true).length>0}><div role="separator" class="sidebar__divider-secondary" data-testid="sidebar-secondary-divider" aria-label={t('mail-nav-views-queues')}/></Show>
          <Show when={featureOn('views.attachments')&&viewShown('attachments',notableCount('attachments'),surface()==='attachments')}><button
            type="button"
            class={`sidebar__box ${a11y.focusable}`}
            classList={{ 'sidebar__box--active': surface() === 'attachments' }} aria-label={viewLabel('attachments',viewName('attachments',t('mail-nav-attachments')))} title={viewName('attachments',t('mail-nav-attachments'))}
            onClick={() => router.navigate('attachments')}
            {...sidebarMenu.bind('attachments')}
          >
            <Icon name="attachment"/><span class="sidebar__box-name">{viewName('attachments',t('mail-nav-attachments'))}</span>
            <Show when={sidebarCountShown('attachments')&&(notableCount('attachments')??0)>0}>{' '}<span class="sidebar__badge" data-secondary="true" data-testid="badge-attachments">{notableCount('attachments')}</span></Show>
          </button></Show>
          <Show when={unifiedEnabled()}>
            <button type="button" class="sidebar__box" classList={{'sidebar__box--active':surface()==='unified'}}
              title={t('unified-mail-title')} aria-label={t('unified-mail-title')} onClick={()=>{setUnifiedVirtualMode(false);router.navigate('unified');}}>
              <Icon name="mailboxes"/><span class="sidebar__box-name">{t('unified-mail-title')}</span>
            </button>
          </Show>
          <Show when={templatesAvailable()&&settings()['mail.templates.showInSidebar']?.value!==false&&viewShown('templates',notableCount('templates'),surface()==='templates')}>
            <button type="button" class={`sidebar__box ${a11y.focusable}`}
              classList={{'sidebar__box--active': surface() === 'templates'}} aria-label={viewLabel('templates',viewName('templates',t('response-templates-workspace')))}
              {...sidebarMenu.bind('templates')} disabled={!settingsConfirmed()} title={viewName('templates',t('response-templates-workspace'))} onClick={() => router.navigate('templates')}>
              <Icon name="book"/><span class="sidebar__box-name">{viewName('templates',t('response-templates-workspace'))}</span>
              <Show when={sidebarCountShown('templates')&&(notableCount('templates')??0)>0}>{' '}<span class="sidebar__badge" data-secondary="true" data-testid="badge-templates">{notableCount('templates')}</span></Show>
            </button>
          </Show>
          <Show when={featureOn('views.events')}><EventsNavEntry onOpenTab={()=>openFolderTab(EVENTS_VIEW_ID)} active={surface() === 'mail' && app.selectedMailboxId() === EVENTS_VIEW_ID} onSelect={() => { router.navigate('mail'); subTabs.activate('mail'); void app.selectMailbox(EVENTS_VIEW_ID); }}/></Show>
          <Show when={viewShown('outbox',notableCount('outbox'),surface()==='outbox')}><button
            type="button"
            class={`sidebar__box ${a11y.focusable}`}
            classList={{ 'sidebar__box--active': surface() === 'outbox' }} aria-label={viewLabel('outbox',viewName('outbox',t('mail-nav-outbox')))} title={viewName('outbox',t('mail-nav-outbox'))}
            {...sidebarMenu.bind('outbox')}
            onClick={() => {
              router.navigate('outbox');
              void app.refreshOutbox();
            }}
          >
            <Icon name="clock"/><span class="sidebar__box-name">{viewName('outbox',t('mail-nav-outbox'))}</span>
            <Show when={viewCountsShown('outbox')&&app.cancelableOutbox().length > 0}>
              {' '}<span class="sidebar__badge" data-secondary="true" title={t('mail-badge-outbox',{count:app.cancelableOutbox().length})} aria-label={t('mail-badge-outbox',{count:app.cancelableOutbox().length})}>{app.cancelableOutbox().length}</span>
            </Show>
          </button>
          </Show>
          {/* Share the selected folder (t13 ACL editor). Only offered once a
              mailbox + account are resolved; the editor self-gates writes on the
              caller's administer right. */}
          <Show when={sharingAccess.canShare(app.selectedMailboxId()??'') && app.accountId() !== null}>
            <button
              type="button"
              class={`sidebar__box ${a11y.focusable}`}
              data-testid="nav-sharing" aria-label={t('mail-nav-sharing')} title={t('mail-nav-sharing')}
              onClick={() => {const id=app.selectedMailboxId();if(id)void openSharing(id);}}
            >
              <Icon name="users"/><span class="sidebar__box-name">{t('mail-nav-sharing')}</span>
            </button>
          </Show>
        </nav></FolderCreationControl>

        {/* PIM modules (plan §2.5): Calendar / Tasks / Notes / Contacts, each
            reachable from the nav rail — the explicit mount step V2 lacked. */}
        <nav class="sidebar__nav sidebar__nav--apps" aria-label={t('mail-nav-apps')}>
          <For each={shownModules()}>
            {(m) => (
              <button
                type="button"
                class={`sidebar__box ${a11y.focusable}`}
                classList={{ 'sidebar__box--active': surface() === m.id }}
                aria-label={viewLabel(m.id,m.label)} title={m.label}
                data-testid={`nav-${m.id}`}
                {...sidebarMenu.bind(m.id)}
                onClick={() => router.navigate(m.id as ShellSurface)}
              >
                <span class="sidebar__box-icon" aria-hidden="true"><Icon name={m.icon} /></span>
                <span class="sidebar__box-name">{m.label}</span>
                <Show when={viewCountsShown(m.id)&&(notableCount(m.id)??0)>0}>{' '}<span class="sidebar__badge">{notableCount(m.id)}</span></Show>
              </button>
            )}
          </For>
        </nav>
        </div>
        <Show when={app.folderTreeVerified()&&selectedFolderIds().size>0}><FolderSelectionBar ids={selectedFolderIds()} total={visibleFolderIds().length} selectAll={()=>selectAllFolders(visibleFolderIds())} returnFocus={()=>{const id=visibleFolderIds().find(id=>selectedFolderIds().has(id))??app.selectedMailboxId()??visibleFolderIds()[0];if(id)focusFolder(id);}} onMove={ids=>setArranging(ids[0]??null)}/></Show>
        </div>
        {sidebarMenu.menu()}
      <Show when={viewProperties()} keyed>{id=><WorkspaceViewProperties id={id} onClose={()=>setViewProperties(undefined)}/>}</Show>
        <div class="sidebar__footer">
        <Show when={folderMode()!=='compact'||narrow()}><QuotaMeter accountId={app.accountId()} refresh={app.mailboxes()}/></Show>
        <Show when={sidebarSettings()||sidebarLogout()}><div class={sidebarFooterActions}>
        <Show when={sidebarSettings()}><button type="button" class={`btn btn--ghost sidebar__settings ${a11y.focusable} ${a11y.iconButton}`} aria-label={t('mail-nav-settings')} data-tooltip={t('mail-nav-settings')} {...settingsWarm} onClick={()=>openSettings()}>
          <Icon name="settings"/>
        </button></Show>
        <Show when={sidebarLogout()}><button type="button" class={`btn btn--ghost sidebar__logout ${a11y.focusable}`} aria-label={t('mail-logout')} title={t('mail-logout')} onClick={() => void app.logout()}>
          <Icon name="signOut"/><span class="sidebar__box-name">{t('mail-logout')}</span>
        </button></Show>
        </div></Show>
        </div>
        </Show>
      </aside>

      <Show when={!narrow() && folderMode()==='expanded'}><ResizeHandle label={t('mail-resize-folders')} controls="shell-nav" value={folderWidth()} min={160} max={folderMax()} onChange={setFolderDrag} onCommit={value=>{setAccountUiPreferences({folderSidebarWidth:value});setFolderDrag(null);}} /></Show>
      <Show when={!narrow() && folderMode()==='hidden' && surface()!=='mail'}><button type="button" class={`btn workspace-show-folders ${a11y.iconButton}`} aria-label={t('mail-show-folders')} title={t('mail-show-folders')} onClick={()=>setAccountUiPreferences({folderSidebarMode:'expanded'})}><Icon name="folder"/></button></Show>
      <div class="mail-workspace">
        <div class="workspace-typing-chrome" data-typing-focus={hideWorkspaceChrome()?'true':undefined} inert={hideWorkspaceChrome()}>
        <div class="workspace-typing-chrome__rows">
        <SubTabStrip onClose={id=>void closePane(id)} onCloseMany={ids=>void closePanes(ids)} canClose={id=>id!=='mail'} canDetach={id=>id!=='mail'} isDetached={id=>{paneWindowRevision();return panes().find(pane=>pane.id===id)?.detach?.isDetached()??false;}} onReattach={id=>{panes().find(pane=>pane.id===id)?.detach?.reattach();subTabs.activate(id);}} onDetach={id=>{const pane=panes().find(value=>value.id===id);subTabs.activate(id);pane?.detach?.detach();}} />
        <Show when={app.layout()!=='ribbon'}><div class="mail-list-scroll-chrome"><div class="mail-list-scroll-chrome__rows"><CollapsibleBar id="mailTopBar" revealPolicy="push" class="mail-topbar">
        {workspaceCommands()}
        </CollapsibleBar></div></div></Show>
        </div>
        </div>
        <Show when={app.layout()==='ribbon'}><div ref={setComposerRibbonMount}/><Show when={(activePane()?.kind!=='composer'&&activePane()?.kind!=='template')||activePane()?.detach?.isDetached()}><div class="mail-list-scroll-chrome"><div class="mail-list-scroll-chrome__rows"><Ribbon onCloseMessage={openReaderEmail()?closeActiveReader:undefined} readerActions={commandRibbon.reader()?.actions} preview={commandRibbon.preview()} onPreviewTarget={commandRibbon.setFileTarget} onCompose={openNewMessage} onOpenSettings={openSettings} email={activePane()?.view?.openEmail()??(previewVisible()?preview()?.openEmail():undefined)??app.messages().find(message=>app.selectedIds().has(message.id))} onOpenMessage={id=>openPreview(id)} onOpenMessageTab={id=>openMessageTab(id)} onCreateFolder={mailFeature('showCreateFolderButton')&&!unifiedMailboxActive()&&createFolderAbility()?.manages!==false?()=>setCreatingFolder(true):undefined} workspaceActions={ribbonMailActions()} layoutActions={ribbonLayoutActions()} searchActions={<><MessageOrderMenu showLabel order={messageOrder} scope={()=>`${app.accountId()}:${preferenceAccount()?.generation}:${app.selectedMailboxId()}`} class={ribbonButton}/><UndoRedoControl/></>} search={<><SearchBox onSearch={()=>{router.navigate('mail');subTabs.activate('mail');}}/><InboxTabs/><EventsViewBar/></>}/></div></div></Show></Show>
        <Show when={listChrome.hidden()}><button type="button" class="btn btn--ghost mail-list-scroll-handle" onClick={showListChrome}><Icon name="chevronUp"/>{t('mail-show-list-chrome')}</button></Show>
        {paneCloseMenu.menu()}
        <PropertiesHost/><ExportDialogHost/>
        <div class={a11y.srOnly} role="status" aria-live="polite" aria-atomic="true" data-testid="message-opened-status">{openedNotice()}</div>
        <div class="workspace-body" ref={bodyElement} data-reading-pane={readingPane()} classList={{'workspace-body--split':splitVisible()}}>
          <div class={`mail-pane ${motion.surface}`} hidden={!listVisible()} data-mw-entering={mailEntering()}>
            <Show when={app.layout()!=='ribbon'}><div class="mail-list-search-chrome mail-list-scroll-chrome"><div class="mail-list-scroll-chrome__rows"><SearchBox /><InboxTabs /><EventsViewBar /></div></div></Show><MessageList shortcutContext={shortcutContext} onOpenReplyDraft={id=>void openReplyDraft(id)} hideReadingPane hideSelectionToggle hideOrderControl selectionMode={listSelecting} onSelectionModeChange={setListSelecting} selectionReset={selectionReset} onOpenMessage={id=>openFromList(id,'activate')} onOpenMessageTab={id=>void openFromList(id,'tab')} onCompose={openReply} restoreAnchor={restoreAnchor} onScrollPositionRestored={listChrome.seed} onAnchorChange={setListAnchor}/>
          </div>
          <Show when={splitVisible()}><ResizeHandle disabled={folderViewLocked(readingPane()==='bottom'?'listHeight':'listWidth')} label={t('mail-resize-list')} orientation={readingPane()==='bottom'?'horizontal':'vertical'} value={listSize()} min={listBounds().min} max={listBounds().max} onChange={setListDrag} onCommit={value=>{const folder=activeFolderViewId();if(folder)setFolderView(folder,readingPane()==='bottom'?{listHeight:value}:{listWidth:value});else setAccountUiPreferences(readingPane()==='bottom'?{messageListHeight:value}:{messageListWidth:value});setListDrag(null);}}/></Show>
          <div class="workspace-panes" ref={tilesElement} data-layout={effectiveLayout()} data-pair={showSplitViews()} data-companion={companion()!==null} hidden={!readersVisible()}>
            <For each={orderedPanes()}>{pane=><PaneNavigationContext.Provider value={pane.id}><section class="workspace-pane" role="tabpanel" aria-label={displayText(subTabs.tabs().find(tab=>tab.id===pane.id)?.title??pane.title)}
              hidden={!paneVisible(pane.id)}
              inert={!paneVisible(pane.id)} data-tab-id={pane.id} data-view-slot={views.slot(pane.id)??undefined} data-drop-target={dropView()!==null&&dropView()===views.slot(pane.id)}
              onDragOver={event=>dragView(event,views.slot(pane.id))} onDrop={event=>dragView(event,views.slot(pane.id),true)} onDragLeave={()=>setDropView(null)}
              data-companion-list={companion()===pane.id}
              onContextMenu={event=>openPaneCloseMenu(event,pane.id)} onKeyDown={event=>openPaneCloseMenu(event,pane.id)}
              onFocusIn={()=>{if(companion()!==pane.id)subTabs.activate(pane.id);}} onPointerDown={()=>{if(companion()!==pane.id)subTabs.activate(pane.id);}}>
              <CommandRibbonScope active={subTabs.activeId()===pane.id&&!pane.detach?.isDetached()}><DetachedWorkspacePane title={()=>subTabs.tabs().find(tab=>tab.id===pane.id)?.title??pane.title} account={()=>mailboxNickname(app.linkedMailboxId())??app.me()?.username} register={handle=>{pane.detach=handle;if(pane.autoDetach){pane.autoDetach=false;queueMicrotask(()=>handle.detach());}setPaneWindowRevision(value=>value+1);}}>{()=> <>
              <Show when={pane.draftPreview}>{draft=><DraftPreview onOpenAttachment={openAttachmentFromReader} onDownloadAttachment={downloadAttachmentItem} draft={draft()} active={subTabs.activeId()===pane.id} onEdit={()=>void openReplyDraft(draft().id)} onRefresh={()=>void viewReplyDraft(draft().id)} onClose={()=>void closePane(pane.id)}/>}</Show>
              <Show when={pane.kind==='messages' && pane.view}>{view=><><Show when={view().error()}><p role="alert">{t('mail-workspace-load-error')}</p></Show><Reader onOpenReplyDraft={id=>void openReplyDraft(id)} onEditDraft={id=>void editDraft(id)} onDeleteDraft={id=>void editDraft(id,true)} view={view()} active={subTabs.activeId()===pane.id} onClose={()=>void closePane(pane.id)} onCompose={initial=>openReply(initial,pane.sourceMailboxId)} onOpenAttachment={openAttachmentFromReader} onForwardAttachment={forwardReaderAttachment} onExport={messageId=>void openExport(messageId)} onOpenSettings={section=>{openSettings();const pane=panes().find(item=>item.id===`settings:${app.accountId() ?? ''}`);void pane?.navigation?.navigate({section});}}/></>}</Show>
              <Show when={pane.kind==='attachment' && pane.attachment}>{item=><AttachmentTab item={item()}/>}</Show>
              <Show when={pane.kind==='composer'}><Compose embedded onTypingFocusChange={focused=>composerTypingFocus(pane.id,focused)} onImportDraft={openImportedDraft} onOpenAttachment={openAttachmentFromReader} onDownloadAttachment={downloadAttachmentItem} ribbonMount={app.layout()==='ribbon'&&!pane.detach?.isDetached()?composerRibbonMount():undefined} ribbonLayout={ribbonLayoutActions} onOpenSettings={openSettings} registerBeforeClose={(handler,dirty)=>{pane.beforeClose=handler;pane.dirty=dirty;}} registerDraftDiscard={request=>registerDraftDiscard(pane,request)} onDraftDiscarded={()=>closeDiscardedDraftPreview(pane.draftMessageId)} onSubjectChange={subject=>subTabs.rename(pane.id,subject.trim()||rawT('mail-compose'))} onDraftIdChange={id=>{if(pane.draftId!==id){pane.draftId=id;delete pane.draftMessageId;setDraftRevision(value=>value+1);}}} {...(pane.draftId?{resumeDraftId:pane.draftId}:{})} active={subTabs.activeId()===pane.id} onClose={()=>void closePane(pane.id)} {...(pane.initial ? {initial:pane.initial} : {})}/></Show>
              <Show when={pane.kind==='folder'&&pane.reference}><FolderPane onOpenReplyDraft={id=>void openReplyDraft(id)} onSelectionModeChange={enabled=>setFolderSelecting(modes=>({...modes,[pane.id]:enabled}))} selecting={folderSelecting()[pane.id]===true} mailboxId={pane.reference!} beforeGlobalAction={()=>pane.detach?.reattach()} registerRefresh={refresh=>{pane.refresh=refresh;}} active={subTabs.activeId()===pane.id} companion={companion()===pane.id} onOpen={id=>void openDraftOrMessage(id,pane.id)}/></Show>
              <Show when={pane.kind==='outbox'}><AsyncBoundary name="Mailbox/Outbox"><Suspense fallback={<AsyncPending message={t('mail-loading')}/>}><Outbox scheduled={router.route().surface==='outbox'&&router.route().param==='scheduled'}/></Suspense></AsyncBoundary></Show>
              <Show when={pane.kind==='attachments'}><Attachments accountId={app.accountId()} mailboxes={app.mailboxes()} loadPage={position=>app.listAttachmentsPage(position)} onOpen={openAttachmentTab} onOpenSplit={item=>openAttachmentFromReader(item,true)} onDownload={downloadAttachmentItem} onLocateMessage={locateAttachmentMessage} onForwardFiles={forwardAttachmentFiles} onForwardMessages={forwardAttachmentMessages} onDownloadZip={zipAttachmentItems} onDeleteMessages={deleteAttachmentMessages} onOpenMessage={item=>openMessageTab(item.emailId)}/></Show>
              <Show when={pane.kind==='sharing'&&pane.reference&&pane.accountId}><AsyncBoundary name="Mailbox/Sharing"><Suspense fallback={<AsyncPending message={t('mail-loading')}/>}><SharingDialog embedded mailboxId={pane.reference!} accountId={pane.accountId!} mailboxName={pane.title} onClose={()=>void closePane(pane.id)}/></Suspense></AsyncBoundary></Show>
              <Show when={pane.surface==='unified'&&unifiedSurfaceEnabled()}>
                <Suspense fallback={<AsyncPending/>}><UnifiedMail activeLink={app.linkedMailboxId?.()??null} onOpenMessage={row=>void openUnifiedMessage(row)}/></Suspense>
              </Show>
              <Show when={pane.surface === 'templates'}>
                <AsyncBoundary><Suspense fallback={<AsyncPending message={t('mail-loading')}/>}>
                  <Templates onCompose={initial => openComposer(initial)} onCreate={openTemplateEditor} />
                </Suspense></AsyncBoundary>
              </Show>
              <Show when={pane.kind==='module'&&APP_NAV_MODULES.find(module=>module.id===pane.surface)}>{module=><main class="module-pane" data-surface={module().id} data-mw-surface><AsyncBoundary><Suspense fallback={<AsyncPending message={t('mail-module-loading',{module:module().label})}/>}><Dynamic component={module().mount()}/></Suspense></AsyncBoundary></main>}</Show>
              <Show when={pane.kind==='template'}><AsyncBoundary><Suspense fallback={<AsyncPending message={t('mail-loading')}/> }><TemplateDraftPane onClose={()=>void closePane(pane.id)} onTitleChange={title=>subTabs.rename(pane.id,title||rawT('response-templates-untitled'))} registerBeforeClose={(handler,dirty)=>{pane.beforeClose=handler;pane.dirty=dirty;}}/></Suspense></AsyncBoundary></Show>
              <Show when={pane.kind==='settings' && pane.navigation}>{navigation=><Settings embedded navigation={navigation()} onClose={()=>void closePane(pane.id)} onCreateTemplate={openTemplateEditor}/>}</Show>
              </>}</DetachedWorkspacePane></CommandRibbonScope>
            </section></PaneNavigationContext.Provider>}</For>
            <Show when={showSplitViews()}>
              <ResizeHandle label={t('mail-resize-tiles')} orientation={workspaceLayout()==='stack'?'horizontal':'vertical'} value={tileFirst()} min={tileExtent()*0.2} max={tileExtent()*0.8} onChange={setTileDrag} onCommit={value=>{setAccountUiPreferences({workspaceSplitRatio:Math.max(0.2,Math.min(0.8,value/tileExtent()))});setTileDrag(null);}}/>
              <For each={[0,1] as const}>{slot=><Show when={views.assignments()[slot]===null}><div class="workspace-view-empty" data-view-slot={slot} data-drop-target={dropView()===slot} role="region" aria-label={t(slot===0?'mail-workspace-view-first':'mail-workspace-view-second')} onDragOver={event=>dragView(event,slot)} onDrop={event=>dragView(event,slot,true)} onDragLeave={()=>setDropView(null)}><Icon name="mail"/><p>{t('mail-workspace-view-empty')}</p></div></Show>}</For>
            </Show>
          </div>
          <section class="workspace-pane workspace-reading-pane" aria-label={t('mail-reading-pane')} data-testid="reading-pane" hidden={!previewVisible()} inert={!previewVisible()}>
            <CommandRibbonScope active={previewVisible()}><Show when={app.selectedIds().size>0} fallback={<Show when={previewDraft()} fallback={<Show when={preview()} fallback={<p class="reader__empty">{t('mail-reader-empty')}</p>}>{view=><Reader onOpenReplyDraft={id=>void openReplyDraft(id)} onEditDraft={id=>void editDraft(id)} onDeleteDraft={id=>void editDraft(id,true)} view={view()} active={previewVisible()} onClose={closePreview} onCompose={initial=>openReply(initial,previewSourceMailboxId)} onOpenAttachment={openAttachmentFromReader} onForwardAttachment={forwardReaderAttachment} onExport={messageId=>void openExport(messageId)} onOpenSettings={section=>{openSettings();const pane=panes().find(item=>item.id===`settings:${app.accountId() ?? ''}`);void pane?.navigation?.navigate({section});}}/>}</Show>}>{draft=><DraftPreview onOpenAttachment={openAttachmentFromReader} onDownloadAttachment={downloadAttachmentItem} draft={draft()} active={previewVisible()} onEdit={()=>void openReplyDraft(draft().id)} onRefresh={()=>void viewReplyDraft(draft().id)} onClose={closePreview}/>}</Show>}><BulkSelectionSummary onCancel={()=>setSelectionReset(value=>value+1)}/></Show></CommandRibbonScope>
          </section>
        </div>
        <Show when={transfer()} keyed>{request=>
          <MessageTransferDialog request={request} activeLink={app.linkedMailboxId?.()??null} onClose={closeMessageTransfer} onSuccess={result=>{
            app.showToast('success',t(`workspace-transfer-${result}`));
            if(result==='moved'&&request.sourceLink===(app.linkedMailboxId?.()??null)){
              messagesMoved({accountId:request.owner.id,mailboxId:app.selectedMailboxId(),sort:settings()['mail.messageListOrder']?.value??'newest',ids:[request.email.id],order:app.listMessages().map(email=>email.id),mode:afterMoveMode()});
              void app.refreshFolders().catch(()=>undefined);
            }
          }}/>
        }</Show>
        <trashDeleteConfirm.Dialog/>
        <ConfirmDialog open={dirtyClose()!==null} testId="workspace-tabs-close-dirty"
          title={t('workspace-tabs-close-dirty-title',{count:dirtyClose()?.titles.length??0})} body={t('workspace-tabs-close-dirty-body')}
          confirmLabel={t('workspace-tabs-close-dirty-discard')} cancelLabel={t('workspace-tabs-close-dirty-keep')}
          onCancel={()=>dirtyClose()?.answer(false)} onConfirm={()=>dirtyClose()?.answer(true)}>
          <ul class="workspace-close-dirty"><For each={dirtyClose()?.titles??[]}>{title=><li dir="auto">{displayText(title)}</li>}</For></ul>
        </ConfirmDialog>
      </div>

    </div></CommandRibbonContext.Provider>
  );
}
