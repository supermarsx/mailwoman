import { createReaderTextRevision } from './readerTextRevision.ts';
import { createReaderArmor } from './readerArmor.ts';
import {EMPTY_QUERY,serializeQuery,setField} from '../search/searchQuery.ts';
import './mobileMailChrome.css';
import {createMobileScrollChrome} from './mobileScrollChrome.ts';
import {useCommandRibbon} from './CommandRibbonContext.tsx';
import {AttachmentWarningBar} from './AttachmentWarningBar.tsx';
import {AsyncError} from './AsyncState.tsx';
import {ReaderReplyState} from './ReplyState.tsx';
import {createReplyDraftGroups} from './compose/replyDrafts.ts';
import {RemoteImageDownloads} from './RemoteImageDownloads.tsx';
import {SaveToNextcloud} from '../modules/nextcloud/SaveToNextcloud.tsx';
import {
  createEffect,
  createMemo,
  createResource,
  createSignal,
  createUniqueId,
  lazy,
  Suspense,
  on,
  onCleanup,
  onMount,
  Show,
  useContext,
  type JSX,
  type Resource,
} from 'solid-js';
import { printMessage } from '../viewers/printMessage.ts';
import { MessageTimes } from './TimeHelpers.tsx';
import { PriorityMark } from './PriorityMark.tsx';
import { priorityOf } from './messagePriority.ts';
import { settings as effectiveSettings } from '../api/settings.ts';
import { AppContext, useApp } from '../state/context.ts';
import type { MessageView } from '../state/slices/messageView.ts';
import { createEntryMotion } from '../shell/createEntryMotion.ts';
import * as motion from '../styles/motion.css.ts';
import { t, rawT, isolate, loadCatalog } from '../i18n/index.ts';
import {displayText,leetspeakEnabled} from '../i18n/presentation.ts';
import {leetspeakHtml} from '../viewers/leetspeak.ts';
import { formatDateTime } from '../i18n/format.ts';
import { useActions } from '../keymap/index.ts';
import * as a11y from './mailA11y.css.ts';
// Reading-pane layout switch (W3): the globalStyle overrides keyed on
// `:root[data-reading-pane]`. Imported for its side effect so the rules ship.
import './readerPane.css.ts';
import './readerMetadata.css';
import { createNarrowViewport, focusIsLost } from './narrowViewport.ts';
import { readingPane } from './readingPane.ts';
import { accountUiPreferences } from '../api/accountPreferences.ts';
import { AttachmentSearch, AttachmentTable, filterAttachments } from './AttachmentTable.tsx';
import { ThumbnailStrip, type StripItem } from '../viewers/ThumbnailStrip.tsx';
import {AttachmentPreviewActions} from '../viewers/AttachmentPreviewActions.tsx';
import {inspectFile} from '../viewers/fileInfo.ts';
import '../viewers/attachment-tab.css';
import {attachmentThumbnailsEnabled} from '../viewers/previewPreferences.ts';
import { AttachmentViewer } from '../viewers/AttachmentViewer.tsx';
import { attachmentBarReason, isInlineResourcePart } from './attachmentBarReason.ts';
import { attachmentDecision, attachmentPolicyUrl, loadAttachmentPolicy } from '../api/attachmentPolicy.ts';
import { buildDownloadUrl, fetchObjectUrl, type AttachmentPart } from '../viewers/attachments.ts';
import { SecurityPanel } from './SecurityPanel.tsx';
import { BadgeContextMenu } from './BadgeContextMenu.tsx';
import { FolderBadge, folderBadgeKind } from './FolderBadge.tsx';
import { SanitizedBadge } from './SanitizedBadge.tsx';
import { HeaderFactsBadges } from './HeaderFactsBadges.tsx';
import { focusMessageInFolder } from './messageFocus.ts';
import { badgeDensity, badgeLabels, badgeVisible, classificationBadgeMode, classificationBadgeVisible } from '../state/readerBadges.ts';
import { overallTone } from './security/model.ts';
import { mailFeature } from '../state/mailFeatures.ts';
import { SpamScore } from './security/SpamScore.tsx';
import { SentReceiptBadge } from './SentReceiptBadge.tsx';
import { DeliveryStatus } from './security/DeliveryStatus.tsx';
import { ReadReceipt } from './ReadReceipt.tsx';
import { MailingListBadge } from './MailingListBadge.tsx';
import { listMessageCount } from '../api/listCount.ts';
import { backfillPriority } from './messagePriority.ts';
import { isSuperseded } from '../api/sentMessages.ts';
import { createRulesSlice } from '../state/slices/rules.ts';
import { mutedListRule } from '../state/ruleDraft.ts';
import { createClient } from '../api/client.ts';
import { SweepDialog } from './SweepDialog.tsx';
import {ReaderToolbar} from './ReaderToolbar.tsx';
import {createMessageLinkConsent} from './messageLinkConsent.ts';
import {reviewMessageLinks} from '../viewers/messageLinks.ts';
import {isTrustedLinkSender,isTrustedLinkSenderDomain,normalizeTrustedLinkSender,trustedLinkSenders,trustedLinkSenderDomain,trustedLinkSenderDomains} from '../viewers/trustedLinkSenders.ts';
import {observePreferenceAccount,preferenceAccount,preferenceAccountIsCurrent} from '../api/accountPreferenceLifecycle.ts';
import { InviteCard, hasCalendarPart } from './InviteCard.tsx';
// V7 auto-tag (SPEC §14.3, e14b): model-suggested labels for the open message.
// Gated on the `auto-tag` Assist capability, so a Disabled gateway renders nothing.
import { AutoTag, autoTagContext, type TagSuggestion } from '../modules/assist/index.ts';
import {assistPolicy,automaticTranslationEnabled} from '../modules/assist/policy.ts';
import type { SenderControlRequest, SenderControlResult } from './security/model.ts';
import { defaultSenderControl } from './security/model.ts';
import { createMaxSecurityStore } from '../viewers/max-security.ts';
import { bodyFrameDoc, escapeHtml } from '../viewers/sandbox.ts';
import { COMPOSE_FONT_PROFILES, decodeFont, fontCss } from './compose/fontPreferences.ts';
import { NOTO_SANS_LIGHT_STACK } from './compose/fontCatalog.ts';
import { imageHostLists, imageHostOf, imageHostState, setImageHostState, type ImageHostLists, type ImageHostState } from '../viewers/imageHostRules.ts';
import { ImageHostRules } from './ImageHostRules.tsx';
import { createObjectUrlOwner } from '../viewers/objectUrl.ts';
import { getCryptoWorker } from '../crypto/index.ts';
import { sanitizeBody } from '../sanitize/index.ts';
import { pickSignerArmors } from '../crypto/signerMatch.ts';
import { createConfiguredClient } from '../api/transport.ts';
import { fetchThreadingHeaders, parentReferences, responseFor,uploadBlob, type ThreadingHeaders } from '../api/jmap.ts';
import {apiFetch} from '../api/http.ts';
import {newCid} from './compose/inlineImages.ts';
import type {StoredInlineImage} from './compose/drafts-store.ts';
import { CAP_CORE, CAP_MAIL } from '../api/jmap-types.ts';
import { CAP_CRYPTO, CAP_SECURITY } from '../api/crypto-types.ts';
import type { Email } from '../api/jmap-types.ts';
import { SenderBrandMark } from '../brands/SenderBrandMark.tsx';
import type { SecurityVerdict, SignatureVerdict } from '../api/security-types.ts';
import {
  analyzeBlockedContent,
  coveringGrant,
  createRemoteImageApi,
  hasBlockedContent,
  scopeFor,
  type GrantScope,
  type MutationOptions,
} from '../api/remote-images.ts';
import { extractHtmlBody } from '../state/slices/mail.ts';
import {MessagePrivacyBar} from './MessagePrivacyBar.tsx';
import { NoticeButton, ReaderNoticeBar, noticeCss } from './ReaderNoticeBar.tsx';
import { AttachmentDownloadButton } from './AttachmentDownloadButton.tsx';
import { downloadBarItem,downloadBarAll, isDownloadButtonMode, toNamed, type BarItem } from './attachmentsBarDownload.ts';
import { downloadAttachmentBytes, ZIP_MAX_BYTES } from './messageAttachmentDownload.ts';
import { DesktopAttachmentDragButton } from './DesktopAttachmentDragButton.tsx';
import { getPlatform } from '../platform/index.ts';
import { createContextMenu, type ContextAction } from './ContextMenu.tsx';
import { formatBytes } from '../i18n/format.ts';
import { createRemoteImageLoad } from './remoteImageToast.ts';
import {mailSelectAllPolicy,registerMailSelectAllTarget,requestMailSelectAll} from '../state/mailSelectAll.ts';
import { DirectReaderFrame,type ReaderImageProgress } from './DirectReaderFrame.tsx';
import {ReaderZoomBox} from './ReaderZoomBox.tsx';
import {ReaderZoom} from './ReaderZoom.tsx';
import {offlinePlainBody,offlinePlainText} from './readerZoom.css.ts';
import {featureOn,featuresLoaded} from '../state/features.ts';
import type {OriginalHtml} from '../viewers/originalHtml.ts';
import { createAddressContactCard, contactComposeInitial, ContactAddresses } from './AddressContactCard.tsx';
import type { ReaderAddressContext } from '../viewers/readerAddressContext.ts';
import { resourceValue } from './resourceValue.ts';
import { useReaderZoom } from './readerZoom.ts';
import {replyImageDecision,senderDomain,hasQuoteImages} from './compose/replyImagePolicy.ts';
import { remotePolicy, remoteServerBase, signContent, replaceFailedImages, prepareReaderContent, BLOCKED_POLICY, EMPTY_SIGNED, type RemotePolicy, type ReaderReferences, type SignedContent } from '../api/remote-content.ts';
import { settings,settingsConfirmed,writeSetting } from '../api/settings.ts';
import { themeCssVars } from '../theme/themeCssVars.ts';
import { MessageLoading } from './MessageLoading.tsx';
import { Icon } from './Icon.tsx';
import {createRelatedMessages} from './Conversation.tsx';
import { isDraftMessage } from './draftMessage.ts';
import { RemoteChangeNotice } from './RemoteChangeNotice.tsx';
import type { ReaderAppearance } from '../viewers/readerAppearance.ts';
import { isReaderColorChoice, messageColorOverride, readerColorKey, resolveReaderColorMode, setMessageColorOverride, type ReaderColorChoice } from '../viewers/readerColorMode.ts';
import { createConfirm } from './confirm.tsx';
import { isNativeAuth } from '../api/serverAddress.ts';
import {
  formatAddressList,
  forwardSubject,
  receivedOf,
  replyRecipients,
  replySubject,
  replyThreading,
  type ComposeInitial,type ComposeImageOffer,type ImageContext,
  type ReplyMode,
} from './compose/reply.ts';
import type { MessageQuoteHeader, QuoteSource } from './compose/quote.ts';

// The crypto/security JMAP surface (`SecurityVerdict/get`, `SenderControl/set`)
// is not exposed on `AppState`, so this component drives it over its own client
// (stateless — hits the same session as the store's client; browser: same-origin
// cookie, native shell: configured base + bearer). The max-security policy is an
// app-singleton (per-sender + global, persisted in localStorage) — plan §2.5.
const jmapClient = createConfiguredClient();
const maxsec = createMaxSecurityStore();
// Remote-image grant surface (t16 §S8/S9): the reader drives grant/revoke/list
// over e6's same-origin REST endpoints. The wire shapes are localized in
// `api/remote-images.ts` (the e6 seam); this reader only calls the interface.
const remoteImages = createRemoteImageApi();

const SECURITY_USING = [CAP_CORE, CAP_CRYPTO, CAP_SECURITY];

/**
 * A resource's value once it has one for its CURRENT source, else `undefined`.
 *
 * Calling a resource while it is loading suspends the nearest Suspense
 * boundary, and the nearest one above the reader is the one around the whole
 * mailbox screen (`LazyRoute`, App.tsx): every message open took the list, the
 * sidebar and the reader out of the document until the verdict and the grants
 * had loaded. `state` does not suspend, and `latest` does not once the resource
 * is ready. A refetch for another message reads as `undefined` here rather
 * than as the previous message's value.
 */
function settled<T>(resource: Resource<T>): T | undefined {
  return resource.state === 'ready' ? resource.latest : undefined;
}

interface VerdictGetResponse {
  accountId: string;
  state: string;
  list: SecurityVerdict[];
  notFound: string[];
}

/** Fetch the server-computed security verdict for an email (public facets). */
async function fetchVerdict(accountId: string, emailId: string): Promise<SecurityVerdict | null> {
  try {
    const res = await jmapClient.jmap({
      using: SECURITY_USING,
      methodCalls: [['SecurityVerdict/get', { accountId, ids: [emailId] }, 'v']],
    });
    return responseFor<VerdictGetResponse>(res, 'v').list[0] ?? null;
  } catch {
    // A missing/failed verdict simply hides the chip — never breaks the reader.
    return null;
  }
}

/** Apply a sender control (block/silence/ignore/report) to the real engine. */
async function dispatchSenderControl(
  accountId: string,
  emailId: string,
  req: SenderControlRequest,
): Promise<SenderControlResult> {
  const res = await jmapClient.jmap({
    using: SECURITY_USING,
    methodCalls: [['SenderControl/set', { accountId, emailId, ...req }, 'sc']],
  });
  return responseFor<SenderControlResult>(res, 'sc');
}

/** The plain-text body of an email (text parts joined; preview fallback). */
function plainTextOf(email: Email, includePreview = true): string {
  const values = email.bodyValues ?? {};
  const text = (email.textBody ?? [])
    .map((p) => (p.partId !== null ? (values[p.partId]?.value ?? '') : ''))
    .join('\n');
  return text.length > 0 ? text : includePreview ? email.preview ?? '' : '';
}

function hasPlainBody(email: Email): boolean {
  const isPlain = (type: string) => type?.split(';', 1)[0]?.trim().toLowerCase() === 'text/plain';
  return !email.htmlBody?.some(part=>!isPlain(part.type)) && (email.textBody?.some(part =>
    isPlain(part.type) &&
    part.partId !== null && email.bodyValues?.[part.partId] !== undefined,
  ) ?? false);
}

const MessageTranslation = lazy(() => import('../modules/assist/MessageTranslation.tsx'));
const AutomaticMessageTranslation = lazy(async () => ({default: (await import('../modules/assist/MessageTranslation.tsx')).AutomaticMessageTranslation}));

const announced = new Set<string>();
/** True the first time `key` is seen; the set is bounded so a long session cannot grow it. */
function announceOnce(key: string): boolean {
  if (announced.has(key)) return false;
  if (announced.size >= 500) announced.clear();
  announced.add(key);
  return true;
}

/** Attachment thumbnails + the on-click viewer, rendered AROUND (never inside)
 *  the sandboxed message iframe. Since t110 they sit in a collapsible reader
 *  notice bar ("3 attachments · 4.2 MB"), last in the notice stack; the open or
 *  closed state is the user's `reader.attachmentsCollapsed` setting (default
 *  collapsed), and previews load only in comfortable density after expansion. Each viewer keeps its own sandbox (§2.4). In a
 *  locked-down max-security mode attachments open ONLY through this re-encode
 *  preview jail (the AttachmentViewer sandbox), never as original bytes (§7.2). */
export function AttachmentsPane(props: { email: Email; active?:boolean; registerTable?:(open:(()=>void)|undefined)=>void; onOpenAttachment?: (item: StripItem,split?:boolean) => void; onForwardAttachment?: (item:StripItem)=>void|Promise<void>; encrypted?: boolean; inlineCount?: number }): JSX.Element {
  const app = useApp();
  const cloudAccount=app.accountId();
  const [cloudItem,setCloudItem]=createSignal<StripItem|null>(null);
  onMount(()=>{void loadCatalog('nextcloud');void app.nextcloud.ensureEnabled();});
  createEffect(on(()=>props.email.id,()=>setCloudItem(null),{defer:true}));

  const attachmentParts = createMemo(() => {
    const parts = (props.email as {attachments?: AttachmentPart[]}).attachments;
    return Array.isArray(parts) ? parts.filter(part=>part && typeof part==='object') : undefined;
  });
  const [attachmentPolicy,{refetch:retryPolicy}]=createResource(()=>(attachmentParts()?.length??0)>0?props.email.id:undefined,loadAttachmentPolicy);
  const [acknowledged,setAcknowledged]=createSignal(false);
  const decision=(item:StripItem)=>attachmentPolicy.state==='ready'?attachmentDecision(attachmentPolicy()!,item):undefined;
  const [openItem, setOpenItem] = createSignal<StripItem | null>(null);

  const items = createMemo<BarItem[]>(() => {
    const parts = attachmentParts() ?? [];
    return parts
      .filter((a) => typeof a.blobId === 'string' && a.blobId.length > 0)
      .map((a) => ({
        blobId: a.blobId as string,
        emailId: props.email.id,
        name: a.name !== null && a.name !== undefined && a.name.length > 0 ? a.name : t('mail-attachment-unnamed'),
        mime: typeof a.type === 'string' && a.type.length > 0 ? a.type : 'application/octet-stream',
        size: a.size,
        inline: isInlineResourcePart(a),
      }));
  });

  // Why the bar is missing or unusable, told once per message (never a silent gap).
  const barState = createMemo(() => attachmentBarReason({
    hasAttachment: props.email.hasAttachment,
    attachments: attachmentParts(),
    ...(props.encrypted !== undefined ? { encrypted: props.encrypted } : {}),
    ...(props.inlineCount !== undefined ? { inlineCount: props.inlineCount } : {}),
    policy: attachmentPolicy.error ? 'error' : attachmentPolicy.state === 'ready' ? 'ready' : attachmentPolicy.loading ? 'loading' : 'idle',
    blockedCount: attachmentPolicy.state === 'ready' ? items().filter((item) => !decision(item)?.allowed).length : 0,
  }));
  createEffect(() => {
    const { reason, count } = barState();
    // The warning bar owns recovery for unavailable metadata in this reader.
    if (reason === null || reason === 'list-missing' || reason === 'unavailable-parts') return;
    const id = props.email.id;
    const key = `attachments-${id}-${reason}`;
    if (!announceOnce(key)) return;
    const text = t(`reader-attachments-reason-${reason}`, { count });
    const retry = reason === 'policy-unavailable' ? () => { announced.delete(key); void retryPolicy(); } : undefined;
    app.showToast(reason === 'policy-unavailable' ? 'warning' : 'info', text, 10_000,
      { id: key, ...(retry ? { action: { label: t('common-retry'), run: retry } } : {}) });
  });

  function blobUrlFor(item: StripItem, acknowledge=false,signal?:AbortSignal): Promise<string> {
    const allowed=decision(item);
    if(!allowed?.preview || (allowed.warning && !acknowledge))return Promise.resolve('');
    const url = app.downloadUrl();
    const acct = app.accountId();
    if (url === null || acct === null) return Promise.resolve('');
    return fetchObjectUrl(
      attachmentPolicyUrl(buildDownloadUrl(url, { accountId: acct, blobId: item.blobId, name: item.name, mime: item.mime }),item.emailId,true,acknowledge),signal,
    );
  }

  // Every object URL this pane mints is owned (t22 L6). Without this the opened
  // attachment's Blob stayed pinned for the tab's lifetime: the modal's URL is
  // revoked when the open item changes and when the pane unmounts, and each
  // thumbnail's URL is owned by its own <Thumb> (ThumbnailStrip.tsx).
  const urls = createObjectUrlOwner();
  /** The URL the viewer is currently showing, so it can be released the moment
   *  it is superseded rather than banked until the pane unmounts. */
  let shownUrl: string | null = null;

  const [blobUrl, { refetch: retryAttachment }] = createResource(() => {const item=openItem();return item && decision(item)?.preview && (!decision(item)?.warning||acknowledged()) ? {item,ack:acknowledged()}:undefined;}, async ({item,ack}) => {
    if (shownUrl !== null) {
      urls.release(shownUrl);
      shownUrl = null;
    }
    shownUrl = urls.adopt(await blobUrlFor(item,ack));
    return shownUrl;
  });

  // Closing the viewer sets `openItem` to null, which does NOT run the fetcher —
  // and Solid keeps a resource's last value when its source goes falsy, so the
  // close path cannot be driven off the resource value. Release here instead.
  createEffect(
    on(
      openItem,
      (item) => {
        if (item === null && shownUrl !== null) {
          urls.release(shownUrl);
          shownUrl = null;
        }
      },
      { defer: true },
    ),
  );

  onMount(() => {void loadCatalog('reader');void loadCatalog('reader-actions');});
  const [tableOpen,setTableOpen]=createSignal(false);
  const [searchOpen,setSearchOpen]=createSignal(false);
  const [query,setQuery]=createSignal('');
  const showTools=()=>effectiveSettings()['attachments.bar.searchAndTable']?.value!==false;
  const searching=()=>showTools()&&searchOpen()&&items().length>1;
  const filtered=createMemo(()=>filterAttachments(items(),searching()?query():''));
  const visibleFiles=createMemo(()=>filtered().filter(item=>!item.inline));
  const visibleInline=createMemo(()=>filtered().filter(item=>item.inline));
  function openTable(){setTableOpen(true);}
  function selectItem(item:StripItem){
    setAcknowledged(false);
    if(props.onOpenAttachment)props.onOpenAttachment(item);
    else setOpenItem(item);
  }
  function toggleSearch(){
    if(searching()&&!collapsed()){setQuery('');setSearchOpen(false);return;}
    setCollapsedLocal(false);
    setSearchOpen(true);
  }
  createEffect(on(()=>[app.accountId(),props.email.id],()=>{
    setTableOpen(false);setSearchOpen(false);setQuery('');
  }));
  createEffect(()=>{
    const available=items().length>0&&props.active!==false;
    if(!available)setTableOpen(false);
    props.registerTable?.(available?openTable:undefined);
  });
  onCleanup(()=>props.registerTable?.(undefined));
  const collapseSetting = () => effectiveSettings()['reader.attachmentsCollapsed'];
  const [collapsedLocal, setCollapsedLocal] = createSignal<boolean | null>(null);
  const collapsed = (): boolean => collapsedLocal() ?? collapseSetting()?.value !== false;
  const attachmentDensity = () => {
    const value = effectiveSettings()['reader.attachmentsDensity']?.value;
    return value === 'comfortable' || value === 'list' ? value : 'compact';
  };
  /** Mount the thumbnails on first open, then keep them (no refetch on toggle). */
  const [everOpen, setEverOpen] = createSignal(false);
  createEffect(on(()=>JSON.stringify([app.accountId(),props.email.id,collapseSetting()?.value,collapseSetting()?.locked]),()=>{setCollapsedLocal(null);setEverOpen(collapseSetting()?.value===false);setOpenItem(null);setAcknowledged(false);}));
  createEffect(() => { if (!collapsed()) setEverOpen(true); });
  function toggle(): void {
    const next = !collapsed();
    setCollapsedLocal(next);
    // This gesture opens only this message; persistent defaults live in Settings.
  }
  const clickToToggle = (): boolean => effectiveSettings()['attachments.bar.clickToToggle']?.value !== false;
  const downloadMode = () => { const value = effectiveSettings()['attachments.bar.showDownloadButtons']?.value; return isDownloadButtonMode(value) ? value : 'hover'; };
  const downloadAllOn = (): boolean => effectiveSettings()['attachments.bar.downloadAll']?.value !== false;
  const zipInline = (): boolean => effectiveSettings()['attachments.bar.zipInlineImages']?.value === true;
  const allowDownload = (): boolean => mailFeature('allowDownload');
  const [zipping, setZipping] = createSignal(false);
  function downloadAll(): void {
    if (zipping()) return;
    setZipping(true);
    void downloadBarAll(app, props.email.id, items(), attachmentPolicy.state === 'ready' ? attachmentPolicy() : undefined, zipInline()).finally(() => setZipping(false));
  }
  // Files first; parts the body consumes (cid images) sit in their own group, never dropped.
  const fileItems = createMemo(() => items().filter((item) => item.inline !== true));
  const inlineItems = createMemo(() => items().filter((item) => item.inline === true));
  const inlineOnly = createMemo(() => fileItems().length === 0);
  const totalSize = createMemo(() => fileItems().reduce((sum, item) => sum + item.size, 0));
  const inlineSize = createMemo(() => inlineItems().reduce((sum, item) => sum + item.size, 0));
  const summaryText = (): string => fileItems().length > 0
    ? t('reader-attachments-summary', { count: fileItems().length, size: formatBytes(totalSize()) })
    : t('reader-attachments-inline-summary', { count: inlineItems().length, size: formatBytes(inlineSize()) });
  const tooltip = (): string => [summaryText(), ...items().slice(0, 8).map((item) => `${isolate(item.name)} · ${formatBytes(item.size)}`), ...(items().length > 8 ? ['…'] : [])].join('\n');
  const panelId = `reader-attachments-${Math.random().toString(36).slice(2)}`;
  const cloudEnabled = (): boolean => app.nextcloud.enabled() && cloudAccount === app.accountId();
  const cloudActions = createMemo<ContextAction[]>(() => items().map((item, i) => ({ id: `nc${i}`, label: t('nextcloud-save-attachment', { name: isolate(item.name) }), icon: 'nextcloud', disabled: !decision(item)?.allowed, run: () => { setCloudItem(item); } })));
  const cloudMenu = createContextMenu({ label: () => t('nextcloud-save-options'), scope: () => props.email.id, actions: cloudActions });

  const [contextItem,setContextItem]=createSignal<StripItem>();
  const attachmentMenu=createContextMenu({preferenceKey:'attachment',label:()=>contextItem()?.name??t('common-viewer-attachments'),scope:()=>`${app.accountId()}:${preferenceAccount()?.generation}:${props.email.id}`,onError:()=>app.showToast('error',t('mail-context-failed')),actions:()=>{
    const item=contextItem();if(!item||!items().some(row=>row.blobId===item.blobId))return [];
    const accepted=decision(item),forwardAllowed=accepted?.allowed&&!accepted.warning;
    return [
      {id:'open',label:t('common-open'),icon:'file',run:()=>{if(props.onOpenAttachment)props.onOpenAttachment(item);else setOpenItem(item);}},
      {id:'split',label:t('attach-action-open-split'),icon:'layoutColumns',disabled:!props.onOpenAttachment,run:()=>props.onOpenAttachment?.(item,true)},
      {id:'download',label:t('common-viewer-download'),icon:'download',disabled:!allowDownload()||!accepted?.allowed||!!accepted?.warning,run:async()=>{await downloadBarItem(app,props.email.id,item,attachmentPolicy.state==='ready'?attachmentPolicy():undefined);}},
      {id:'forward',label:t('attach-action-forward-new'),icon:'forward',disabled:!props.onForwardAttachment||!mailFeature('allowForward')||!forwardAllowed,run:()=>props.onForwardAttachment?.({...item,emailId:props.email.id})},
    ];
  }});
  const openAttachmentMenu=(item:StripItem,event:MouseEvent|KeyboardEvent)=>{setContextItem(item);attachmentMenu.open(event);};
  const canDragToDesktop=(item:StripItem):boolean=>{
    const accepted=decision(item);
    const policy=(globalThis as {__MW_CONFIG__?:{windowsPolicy?:{disableAttachmentDragOut?:boolean}}}).__MW_CONFIG__?.windowsPolicy;
    return getPlatform().platform().kind==='desktop'&&!policy?.disableAttachmentDragOut&&allowDownload()&&accepted?.allowed===true&&!accepted.warning&&item.size<=ZIP_MAX_BYTES;
  };
  async function prepareDesktopDrag(item:StripItem,signal:AbortSignal):Promise<(() => Promise<void>)|undefined> {
    const owner=preferenceAccount(),account=app.accountId(),emailId=props.email.id;
    const current=()=>!!owner&&owner.id===account&&preferenceAccountIsCurrent(owner)&&account===app.accountId()&&emailId===props.email.id&&
      !signal.aborted&&canDragToDesktop(item)&&items().some(row=>row.blobId===item.blobId);
    if(!current())return;
    const blob=await downloadAttachmentBytes(app,emailId,toNamed(item),signal);
    if(!current())return;
    if(blob.size>ZIP_MAX_BYTES)throw new Error('Attachment exceeds drag size');
    const bytes=new Uint8Array(await blob.arrayBuffer());
    return async()=>{if(current())await getPlatform().startDragOut([{name:item.name,mime:item.mime,bytes}]);};
  }
  const AttachmentStrip = (strip: {items:BarItem[]}): JSX.Element => (
        <ThumbnailStrip
          density={attachmentDensity()}
          items={strip.items}
          selectedBlobId={openItem()?.blobId ?? ''}
          dragSource={{ accountId: app.accountId(), emailId: props.email.id }}
          onContextMenu={openAttachmentMenu}
          onSelect={selectItem}
          {...(attachmentThumbnailsEnabled()?{resolveThumb:(item:StripItem,signal?:AbortSignal)=>blobUrlFor(item,false,signal)}:{})}
          actionMode={downloadMode()==='never'?'always':downloadMode() as 'always'|'hover'}
          renderAction={item=><div class="reader-attachment-actions">
            <Show when={canDragToDesktop(item)}><DesktopAttachmentDragButton prepare={signal=>prepareDesktopDrag(item,signal)}
              onError={()=>app.showToast('error',t('mail-attachment-download-failed'))}
              download={()=>{if(canDragToDesktop(item))void downloadBarItem(app,props.email.id,item,attachmentPolicy());}}/></Show>
            <Show when={downloadMode()!=='never'}><AttachmentDownloadButton app={app} item={item} emailId={props.email.id} policy={attachmentPolicy.state==='ready'?attachmentPolicy():undefined} allowDownload={allowDownload()}/></Show>
            <button type="button" class="mw-thumb__download" data-no-toggle="" aria-label={t('mail-more-actions')} aria-haspopup="menu" aria-expanded={attachmentMenu.isOpen()&&contextItem()?.blobId===item.blobId} onClick={event=>{event.stopPropagation();setContextItem(item);attachmentMenu.toggleBelow(event.currentTarget);}}><Icon name="more"/></button>
          </div>}

        />
  );

  // Keep the same file/inline grouping while authorization is unresolved.
  // Pending strips render metadata icons only: no preview, download or drag I/O.
  const StagedAttachmentStrip = (strip: {items:BarItem[]}): JSX.Element => (
    <Show when={attachmentPolicy.state==='ready'} fallback={<ThumbnailStrip density={attachmentDensity()} items={strip.items} selectedBlobId="" onSelect={() => undefined} renderAction={()=><div class="reader-attachment-actions" aria-hidden="true"/>}/> }>
      <AttachmentStrip items={strip.items}/>
    </Show>
  );

  const missingReason = (): 'list-missing' | 'unavailable-parts' | null => {
    const reason = barState().reason;
    return reason === 'list-missing' || reason === 'unavailable-parts' ? reason : null;
  };

  return (
    <>
    {attachmentMenu.menu()}
    <Show when={tableOpen()}>
      <AttachmentTable items={items()} initialQuery={searching()?query():''} onClose={()=>setTableOpen(false)}
        ready={attachmentPolicy.state==='ready'} failed={attachmentPolicy.state==='errored'} retry={()=>void retryPolicy()}
        canOpen={item=>decision(item)?.allowed===true}
        onOpen={item=>{setTableOpen(false);selectItem(item);}}
        download={item=><Show when={downloadMode()!=='never'&&attachmentPolicy.state==='ready'}>
          <AttachmentDownloadButton app={app} item={item} emailId={props.email.id} policy={attachmentPolicy()} allowDownload={allowDownload()}/>
        </Show>}/>
    </Show>
    <Show when={items().length === 0 && missingReason()}>{(reason) => (
      <ReaderNoticeBar
        label={t('mail-attachments')}
        scrollRegion="attachments" testid="reader-attachments-bar"
        icon="attachment"
        tone="warning"
        tooltip={t(`reader-attachments-reason-${reason()}`, { count: barState().count })}
        actions={<NoticeButton icon="refresh" label={t('common-retry')} testid="reader-attachments-retry" disabled={app.readLoading()} onClick={() => { void app.openMessage(props.email.id).catch(() => undefined); }} />}
      >
        <span class={noticeCss.headline}>{t(`reader-attachments-reason-${reason()}`, { count: barState().count })}</span>
      </ReaderNoticeBar>
    )}</Show>
    <Show when={items().length > 0}>
      <ReaderNoticeBar
        label={t('mail-attachments')}
        scrollRegion="attachments" testid="reader-attachments-bar"
        state={collapsed() ? 'collapsed' : 'expanded'}
        compact={inlineOnly()}
        icon="attachment"
        tooltip={tooltip()}
        {...(clickToToggle() ? { onToggle: toggle } : {})}
        actions={<>
          <Show when={showTools()}>
            <Show when={items().length>1}><NoticeButton icon="search" iconOnly label={t('common-attach-search')} expanded={searching()&&!collapsed()} controls={panelId} onClick={toggleSearch}/></Show>
            <NoticeButton icon="table" iconOnly label={t('reader-action-attachments')} haspopup="dialog" onClick={openTable}/>
          </Show>
          <Show when={downloadAllOn()}>
            <NoticeButton icon="downloadZip" spinner={zipping()} busy={zipping()} disabled={!allowDownload() || zipping()} label={t('reader-attachments-download-all')} ariaLabel={zipping() ? t('reader-attachments-download-all-busy') : t('reader-attachments-download-all-label')} tooltip={allowDownload() ? t('reader-attachments-download-all-label') : t('reader-attachments-download-off')} testid="reader-attachments-download-all" onClick={downloadAll} />
          </Show>
          <Show when={cloudEnabled()}>
            <NoticeButton icon="nextcloud" label={t('nextcloud-save-panel-label')} haspopup="menu" expanded={cloudMenu.isOpen()} onClick={(e) => cloudMenu.open(e)} onKeyDown={cloudMenu.keydown} />
          </Show>
          <NoticeButton icon={collapsed() ? 'chevronDown' : 'chevronUp'} iconOnly label={collapsed() ? t('reader-attachments-show') : t('reader-attachments-hide')} expanded={!collapsed()} controls={panelId} testid="reader-attachments-toggle" onClick={toggle} />
        </>}
        after={<>
        {cloudMenu.menu()}
        <Show when={cloudEnabled() && cloudItem()} keyed>{item=><div class={noticeCss.panel}><section aria-label={t('nextcloud-save-options')}><button type="button" class="btn" onClick={()=>setCloudItem(null)}>{t('nextcloud-save-close')}</button><SaveToNextcloud {...(cloudAccount?{accountId:cloudAccount}:{})} attachment={{emailId:props.email.id,blobId:item.blobId,name:item.name}} service={app.nextcloud.service} onSaved={()=>setCloudItem(null)}/></section></div>}</Show>
        <div id={panelId} class={noticeCss.panel} hidden={collapsed()}>
      <section class="reader__attachments" aria-label={t('mail-attachments')} data-testid="reader-attachments">
        <Show when={searching()&&!collapsed()}>
          <AttachmentSearch query={query()} onInput={setQuery} count={filtered().length} total={items().length} focus/>
          <Show when={!filtered().length}><p role="status">{t('common-attach-empty')}</p></Show>
        </Show>
        <Show when={everOpen()}>
        {/* File groups, inline disclosure and strip geometry are identical
            while policy is pending and after it authorizes the actions. */}
        <Show when={!attachmentPolicy.error} fallback={<AsyncError message={t('mail-attachment-policy-unavailable')} onRetry={()=>{void retryPolicy();}}/>}>
        <div data-policy={attachmentPolicy.state==='ready'?'ready':'pending'} data-testid={attachmentPolicy.state==='ready'?undefined:'async-pending'} role={attachmentPolicy.state==='ready'?undefined:'status'} aria-label={attachmentPolicy.state==='ready'?undefined:t('mail-attachment-policy-loading')} aria-busy={attachmentPolicy.state==='ready'?undefined:'true'} inert={attachmentPolicy.state!=='ready'}>
        <Show when={visibleFiles().length > 0}><StagedAttachmentStrip items={visibleFiles()}/></Show>
        <Show when={visibleInline().length > 0}>
          <details class="reader__attachments-inline" data-testid="reader-attachments-inline" open={inlineOnly()||(searching()&&!!query().trim())}>
            <summary>{t('reader-attachments-inline-group', { count: visibleInline().length })}</summary>
            <StagedAttachmentStrip items={visibleInline()}/>
          </details>
        </Show>
        </div>
        </Show>
        </Show>
        <Show when={openItem()}>
          {(item) => (
            <div
              class="attachment-modal"
              role="dialog"
              aria-modal="true"
              aria-label={t('mail-attachment-open', { name: isolate(item().name) })}
              data-testid="attachment-viewer"
            >
              <div class="attachment-modal__bar">
                <span class="attachment-modal__name" title={item().name}>{item().name}</span>
                <div class="attachment-tab__actions">
                 <AttachmentPreviewActions url={attachmentPolicyUrl(buildDownloadUrl(app.downloadUrl()!,{accountId:app.accountId()!,blobId:item().blobId,name:item().name,mime:item().mime}),props.email.id,false,acknowledged(),true)} name={item().name} canDownload={!!(allowDownload()&&decision(item())?.allowed&&(!decision(item())?.warning||acknowledged()))} details={{name:item().name,mime:item().mime,size:item().size,digest:null,type:inspectFile(item().name,item().mime).description,extension:inspectFile(item().name,item().mime).extension,detected:null}}/>
                </div>
                <button
                  type="button"
                  class={`btn btn--ghost ${a11y.iconButton}`}
                  aria-label={t('mail-attachment-close')}
                  onClick={() => setOpenItem(null)}
                >
                  <Icon name="close" />
                </button>
              </div>
              <Show when={attachmentPolicy.loading}><p role="status">{t('mail-attachment-policy-loading')}</p></Show>
              <Show when={attachmentPolicy.error}><p role="alert">{t('mail-attachment-policy-unavailable')}</p></Show>
              <Show when={decision(item()) && !decision(item())?.allowed}><p role="alert">{t('mail-attachment-policy-blocked')}</p></Show>
              <Show when={decision(item())?.warning && !acknowledged()}><p role="alert">{t('mail-attachment-policy-warning')}</p><button class="btn" onClick={()=>setAcknowledged(true)}>{t('mail-attachment-policy-acknowledge')}</button></Show>
              <Show when={decision(item())?.allowed && !decision(item())?.preview}><p>{t('mail-attachment-policy-no-preview')}</p></Show>
              <Show when={decision(item())?.preview && (!decision(item())?.warning || acknowledged())}>
              <Show when={settled(blobUrl)} fallback={<Show when={blobUrl.state === 'errored'} fallback={<MessageLoading/>}><p role="alert">{t('mail-attachment-failed')}</p><button type="button" class="btn" onClick={() => void retryAttachment()}>{t('common-retry')}</button></Show>}>
                {(url) => (
                  <AttachmentViewer
                    part={{ partId: null, blobId: item().blobId, size: item().size, type: item().mime }}
                    blobUrl={url()}
                    mime={item().mime}
                    name={item().name}
                  />
                )}
              </Show>
              </Show>
            </div>
          )}
        </Show>
      </section>
        </div>
        </>}
      >
        <span class={noticeCss.headline}>{summaryText()}</span>
      </ReaderNoticeBar>
    </Show>
    </>
  );
}

/** The unlock affordance for an encrypted (PGP) message: takes the passphrase,
 *  runs the client-side WASM decrypt in the crypto worker (§1.2/§1.3 — private
 *  material + plaintext never leave the client), and hands the plaintext + the
 *  signature verdict back to the reader. */
function DecryptPanel(props: {
  armor: string;
  emailId: string;
  senderAddress: string;
  onDecrypted: (content: { html?: string; text?: string; sanitizedHtmlAlternative?:string }, signature: SignatureVerdict, emailId: string, accountId: string | null) => void;
}): JSX.Element {
  const app = useApp();
  const [passphrase, setPassphrase] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);

  // Ensure own keys are loaded so we can find the private bundle to decrypt with.
  onMount(() => {
    if (app.ownKeys().length === 0) void app.loadKeys();
  });
  // A mailbox switch (t87 D11) forgets a typed passphrase; the next mailbox's
  // keys load for it and unlock with its own passphrase.
  createEffect(on(() => app.keysEpoch(), () => {
    setPassphrase('');
    setError(null);
    if (app.ownKeys().length === 0) void app.loadKeys().catch(() => undefined);
  }, { defer: true }));

  /** Resolve the sender's armored PGP public keys so the worker can VERIFY the
   *  embedded signature — mirrors how compose resolves recipient keys: first the
   *  already-loaded keyring (own + harvested/looked-up), then the same
   *  `CryptoKey/lookup` discovery (harvested/autocrypt/WKD/VKS).
   *
   *  The worker says "verified" for any key that matches the signature, so every
   *  candidate must be a live (not revoked, not expired) key bound to exactly the
   *  From address; see `pickSignerArmors`. ALL such keys are passed, not just the
   *  first: after a sender rotates keys, both the old and the new key are valid,
   *  and mail signed by either must verify. Returns an empty list when no such
   *  key is known, which yields an honest unverified verdict. */
  async function resolveSignerPublicKeys(address: string): Promise<string[]> {
    if (address === '') return [];
    const known = pickSignerArmors(address, app.keys(), new Date());
    if (known.length > 0) return known;
    try {
      const found = await app.lookupContactKey(address, ['harvested', 'autocrypt', 'wkd', 'vks']);
      return pickSignerArmors(address, found, new Date());
    } catch {
      // Key discovery failure → no signer key → honest unverified verdict (never
      // a hard error, and never a false "verified").
    }
    return [];
  }

  async function decryptNow(): Promise<void> {
    setError(null);
    setBusy(true);
    try {
      const requestedEmail = props.emailId;
      const requestedArmor = props.armor;
      const requestedAccount = app.accountId();
      // Only the open mailbox's own keys (t87 D11): a key of another mailbox is
      // never offered to the worker.
      if (app.ownKeys().length === 0) await app.loadKeys();
      const own = app.ownKeys().find(
        (k) => k.kind === 'pgp' && k.encryptedPrivateBackup !== null && requestedAccount !== null && app.keyOwnerAccount(k) === requestedAccount,
      );
      const bundle = own?.encryptedPrivateBackup ?? null;
      if (bundle === null) throw new Error(t('mail-decrypt-no-key'));
      const signerPublicKeys = await resolveSignerPublicKeys(props.senderAddress);
      if (props.emailId !== requestedEmail || props.armor !== requestedArmor || app.accountId() !== requestedAccount) return;
      const result = await getCryptoWorker().decrypt({
        readerPolicy: { blockTrackers: false, cleanLinks: true },
        kind: 'pgp',
        ciphertext: props.armor,
        encryptedPrivateBundle: bundle,
        passphrase: passphrase(),
        ...(signerPublicKeys.length > 0 ? { signerPublicKeys } : {}),
      });
      if (props.emailId !== requestedEmail || props.armor !== requestedArmor || app.accountId() !== requestedAccount) return;
      // The worker sanitized any HTML plaintext IN-WORKER (§1.3): `plaintextHtml` is
      // already safe to render as HTML; `plaintextText` renders escaped.
      const content =
        result.plaintextHtml !== undefined
          ? { html: result.plaintextHtml, ...(result.sanitizedHtmlAlternative!==undefined?{sanitizedHtmlAlternative:result.sanitizedHtmlAlternative}:{}) }
          : { text: result.plaintextText ?? '' };
      props.onDecrypted(content, result.signature, requestedEmail, requestedAccount);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('mail-decrypt-failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section class="reader__decrypt" data-testid="reader-decrypt" aria-label={t('mail-encrypted-region')}>
      <p class="reader__decrypt-note"><Icon name="lock" /> {t('mail-encrypted-note')}</p>
      <form
        class="reader__decrypt-form"
        onSubmit={(e) => {
          e.preventDefault();
          void decryptNow();
        }}
      >
        <input
          type="password"
          class={`reader__decrypt-pass ${a11y.focusable}`}
          placeholder={t('mail-key-passphrase')}
          autocomplete="off"
          data-testid="decrypt-passphrase"
          value={passphrase()}
          onInput={(e) => setPassphrase(e.currentTarget.value)}
        />
        <button type="submit" class={`btn btn--primary ${a11y.focusable}`} data-testid="decrypt-submit" disabled={busy()}>
          {busy() ? t('mail-decrypting') : t('mail-decrypt')}
        </button>
      </form>
      <Show when={error()}>
        <p class="reader__decrypt-error" role="alert">
          {error()}
        </p>
      </Show>
    </section>
  );
}

/** Parse a model reply (comma/newline/semicolon-separated labels) into keyword
 *  suggestions for auto-tag. Defensive: bounded, de-duplicated, slug-safe. */
function parseTagSuggestions(text: string): TagSuggestion[] {
  const seen = new Set<string>();
  const out: TagSuggestion[] = [];
  for (const raw of text.split(/[,\n;]+/)) {
    const label = raw.trim().replace(/^[#\-*]\s*/, '');
    if (label.length === 0 || label.length > 40) continue;
    const keyword = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (keyword.length === 0 || seen.has(keyword)) continue;
    seen.add(keyword);
    out.push({ keyword, label, confidence: 0.8 });
    if (out.length >= 6) break;
  }
  return out;
}

/** V7 auto-tag (§14.3): fetch model-suggested labels for the open message and render
 *  <AutoTag>. The invoke only fires when the `auto-tag` capability is granted; the
 *  component itself renders nothing without suggestions, so the reader is unchanged
 *  when Assist is disabled. Apply/revert route through the mail slice's keyword path. */
function AutoTagSection(props: { email: Email }): JSX.Element {
  const app = useApp();
  const [suggestions] = createResource(
    () => (app.assist.can('auto-tag') ? props.email.id : null),
    async (): Promise<TagSuggestion[]> => {
      const acct = app.accountId();
      if (acct === null) return [];
      // Subject + preview tagged with the mailbox ID, not its name (see autoTagContext).
      const item = autoTagContext(acct, app.openEmail()?.mailboxIds, props.email.subject, props.email.preview);
      try {
        const res = await app.assist.service.invoke({
          capability: 'auto-tag',
          prompt:
            'Suggest up to 6 short single-word labels for this message. Reply with a comma-separated list only.',
          context: [item],
        });
        app.assist.recordDisclosure('auto-tag', res.disclosure);
        return parseTagSuggestions(res.text);
      } catch {
        return [];
      }
    },
  );

  return (
    <AutoTag
      config={app.assist.config()}
      messageId={props.email.id}
      suggestions={settled(suggestions) ?? []}
      mode={app.assist.autoTagMode()}
      onModeChange={app.assist.setAutoTagMode}
      onApply={(kw) => void app.applyTag(props.email.id, kw)}
      onRevert={(kw) => void app.removeTag(props.email.id, kw)}
      onAudit={app.assist.recordTagAudit}
    />
  );
}


interface ReaderProps {
  onOpenReplyDraft?: (draftId:string)=>void;
  /** Continue editing this message when it is itself a draft (opens the composer with the saved draft). */
  onEditDraft?: (messageId:string)=>void;
  onDeleteDraft?: (messageId:string)=>void;
  onExport?: (messageId: string) => void;
  onOpenAttachment?: (item: StripItem,split?:boolean) => void; onForwardAttachment?: (item:StripItem)=>void|Promise<void>;
  onCompose?: (initial: ComposeInitial) => void;
  view?: MessageView;
  onClose?: () => void;
  active?: boolean;
  /** Open Settings at a section (the remote-images banner links to Privacy). */
  onOpenSettings?: (section: string) => void;
}
const InlineCompose=lazy(async()=>({default:(await import('./Compose.tsx')).Compose}));

interface AttachedReaderProps {
  attachment: {subject?: string; from?: string; to?: string; date?: string; text?: string; html?: string};
  filename: string;
  hidden?: boolean;
  attachments?: JSX.Element;
  notices?: JSX.Element;
}

function ReaderSubject(props: {subject: string; headingRef?: (element: HTMLHeadingElement) => void; children?: JSX.Element}): JSX.Element {
  return <div class="reader__subject-row">
    <h2 ref={element => props.headingRef?.(element)} tabIndex={-1} class="reader__subject" dir="auto">{displayText(props.subject)}</h2>
    {props.children}
  </div>;
}

function savedReaderColor(): ReaderColorChoice {
  const value = settings()['reader.colorMode']?.value;
  return isReaderColorChoice(value) ? value : 'auto';
}

function readerBodyAppearance(choice: ReaderColorChoice, appearance: string): ReaderAppearance {
  const values = settings();
  const width = values['reader.contentWidth']?.value;
  return {
    colorMode: resolveReaderColorMode(choice, appearance),
    fontSize: Number(values['reader.fontSize']?.value ?? 14),
    lineHeight: Number(values['reader.lineHeight']?.value ?? 1.6),
    contentWidth: width === 'comfortable' || width === 'wide' ? width : 'full',
  };
}

function AttachedReader(props: AttachedReaderProps): JSX.Element {
  const app = useContext(AppContext);
  const [plain, setPlain] = createSignal(false);
  const [frameFailed, setFrameFailed] = createSignal(false);
  let root: HTMLElement | undefined;
  useReaderZoom({ root: () => root, active: () => !props.hidden });
  const subject = () => props.attachment.subject || props.filename;
  const bodyBlocked = () => props.attachment.html?.startsWith('<pre data-mw-body-blocked="true">') === true;
  const mode = () => !plain() && !!props.attachment.html ? 'sanitized-no-media' : 'plain-text';
  const plainFont = () => decodeFont(settings()[COMPOSE_FONT_PROFILES.plain]?.value);
  const bodyDoc = () => {
    const appearance = readerBodyAppearance(savedReaderColor(), app?.appearance?.() ?? 'light');
    const html = props.attachment.html;
    return bodyFrameDoc(mode(), {
      html: html && leetspeakEnabled() ? leetspeakHtml(html) : html ?? '',
      text: displayText(props.attachment.text ?? ''),
    }, {
      appearance,
      themeVars: appearance.colorMode === 'adaptive' && app ? themeCssVars(app.theme(), { density: app.density() }) : '',
      plainFont: plainFont(),
    });
  };
  const date = () => props.attachment.date ? formatDateTime(props.attachment.date) : undefined;
  const attachmentsAtEnd = () => settings()['reader.attachmentsAtEnd']?.value === true;
  return <section ref={root} class="reader reader--open" data-reader-source="attachment" hidden={props.hidden} aria-label={t('mail-reader-label')}>
    <header class="reader__header">
      <ReaderSubject subject={subject()}/>
      <div class="reader__meta">
        <Show when={props.attachment.from}>{from => <div class="reader__address-line"><span class="reader__address-label">{t('common-message-preview-from')}</span><bdi class="contact-addresses">{from()}</bdi></div>}</Show>
        <Show when={props.attachment.to}>{to => <div class="reader__address-line"><span class="reader__address-label">{t('common-message-preview-to')}</span><bdi class="contact-addresses">{to()}</bdi></div>}</Show>
        <Show when={date()}>{value => <div class="reader__address-line"><span class="reader__address-label">{t('common-message-preview-date')}</span><bdi>{value()}</bdi></div>}</Show>
      </div>
      <div class="reader__toolbar">
        <ReaderZoom/>
        <Show when={props.attachment.html && props.attachment.text && !bodyBlocked()}>
          <button type="button" class="btn btn--ghost" onClick={() => setPlain(value => !value)}>
            {t(plain() ? 'common-message-preview-show-formatted' : 'common-message-preview-show-text')}
          </button>
        </Show>
      </div>
    </header>
    <Show when={bodyBlocked()}><p class="attached-message__notice" role="status">{t('privacy-body-blocked')}</p></Show>
    {props.notices}
    <Show when={!attachmentsAtEnd()}>{props.attachments}</Show>
    <Show when={app?.online() && !frameFailed()} fallback={<ReaderZoomBox>
      <iframe class="reader__frame" title={displayText(subject())} sandbox="" referrerPolicy="no-referrer" srcdoc={bodyDoc()}/>
    </ReaderZoomBox>}>
      <DirectReaderFrame html={bodyDoc()} title={displayText(subject())} onFailed={() => setFrameFailed(true)}
        bundledPlainFont={mode() === 'plain-text' && plainFont().family === NOTO_SANS_LIGHT_STACK}/>
    </Show>
    <Show when={attachmentsAtEnd()}>{props.attachments}</Show>
  </section>;
}

export function Reader(props: ReaderProps | AttachedReaderProps): JSX.Element {
  if ('attachment' in props) return <AttachedReader {...props}/>;
  const app=useApp();
  const scoped={...app,
    openEmail:()=>props.view ? props.view.openEmail() : app.openEmail(),
    sanitizedHtml:()=>props.view ? props.view.sanitizedHtml() : app.sanitizedHtml(),
    readLoading:()=>props.view ? props.view.readLoading() : app.readLoading(),
    openMessage:(id:string)=>props.view ? props.view.openMessage(id) : app.openMessage(id),
    closeMessage:()=>props.onClose ? props.onClose() : props.view ? props.view.closeMessage() : app.closeMessage(),
    exportMessage:(id?:string)=>{const selected=id ?? (props.view ? props.view.openEmail()?.id : app.openEmail()?.id);if(selected && props.onExport){props.onExport(selected);return Promise.resolve();}return selected ? app.exportMessage(selected) : Promise.resolve();},
  };
  return <AppContext.Provider value={scoped}><ReaderBody {...props} /></AppContext.Provider>;
}
function ReaderBody(props: ReaderProps): JSX.Element {
  const ribbonBridge=useCommandRibbon();
  const readerRibbonMode=()=>ribbonBridge?.enabled()===true&&ribbonBridge.active();
  const app = useApp();
  const [attachmentTable,setAttachmentTable]=createSignal<()=>void>();
  const registerTable=(open:(()=>void)|undefined)=>setAttachmentTable(()=>open);
  const relatedMessages=createRelatedMessages({email:app.openEmail,active:()=>props.active!==false});
  const [browserOnline,setBrowserOnline]=createSignal(typeof navigator==='undefined'||navigator.onLine!==false);
  onMount(()=>{
    const update=():void=>{setBrowserOnline(navigator.onLine!==false);};
    window.addEventListener('online',update);window.addEventListener('offline',update);
    onCleanup(()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update);});
  });
  const [quickReply,setQuickReply]=createSignal<{account:string;email:string;initial:ComposeInitial}>();
  const activeQuickReply=()=> {
    const reply=quickReply();
    return reply?.account===app.accountId()&&reply?.email===app.openEmail()?.id?reply:undefined;
  };
  createEffect(()=>{if(quickReply()&&!activeQuickReply())setQuickReply(undefined);});
  const replyDrafts=createReplyDraftGroups(app.accountId);
  const [linkAuthority,setLinkAuthority]=createSignal(preferenceAccount());
  onCleanup(observePreferenceAccount(account=>setLinkAuthority(account)));
  onMount(() => { void loadCatalog('remote-images'); void loadCatalog('privacy'); void loadCatalog('contacts'); void loadCatalog('reader'); });

  // A memo, so readers of the id (the decrypt reset, the verdict fetch, the entry
  // motion) run when ANOTHER message opens, not on every update of the open one:
  // a keyword write (the automatic mark-read a second after opening) replaces the
  // openEmail object, and the decrypted body was reset with it.
  // The list row of the message being loaded (its header is already known).
  const pendingEntry = () => {
    const id = props.view?.pendingId();
    return id ? app.listMessages().find((message) => message.id === id) : undefined;
  };
  // The reader chrome (toolbar, header, badges, notices, attachments) is mounted once and
  // re-targeted in place: while another message loads, the open view reports no email, but the
  // chrome keeps the previous one (dimmed, not actionable) and only the body region shows the
  // pending state. It is released when nothing is open or loading any more.
  const pendingHeader = createMemo<Email | undefined>(() => {
    const id=props.view?.pendingId();if(!id)return undefined;
    return pendingEntry() ?? {id,mailboxIds:{},from:null,to:null,subject:null,receivedAt:'',preview:null};
  });
  const chromeSnapshot=createMemo<{account:string|null;authority:number|undefined;email:Email|null}>(previous=>{
    const account=app.accountId(),authority=linkAuthority()?.generation;
    return {account,authority,email:app.openEmail()??pendingHeader()??(app.readLoading()&&previous.account===account&&previous.authority===authority?previous.email:null)};
  },{account:null,authority:undefined,email:null});
  const chromeEmail=createMemo(()=>chromeSnapshot().email);
  const switching = (): boolean => app.openEmail() === null && chromeEmail() !== null;
  const emailId = createMemo((): string | null => app.openEmail()?.id ?? null);
  // Policy and read-only metadata can load alongside the selected message body.
  // This key stays stable as pendingId hands over to the loaded email.
  const requestedEmailId=createMemo(()=>props.view?.pendingId()??emailId());
  const addressCard = createAddressContactCard({ scope: () => JSON.stringify([app.accountId(), emailId()]), active: () => props.active !== false && emailId() !== null, ...(props.onCompose ? { onCompose: props.onCompose } : {}) });
  const [addressTarget, setAddressTarget] = createSignal<ReaderAddressContext>();
  const addressMenu = createContextMenu({ preferenceKey:'address',label: () => t('contacts-address-card'), ownerDocument: () => addressTarget()?.ownerDocument,
    scope: () => JSON.stringify([app.accountId(), emailId(), props.active !== false]), actions: () => {
      const target = addressTarget();
      if (!target || props.active === false || emailId() === null) return [];
      return [{ id: 'contact-card', label: t('contacts-address-card'), icon: 'person', run: () => addressCard.open(target.address, '', { x: target.x, y: target.y, document: target.ownerDocument, trigger: target.trigger }) },
        { id: 'contact-compose', label: t('contacts-address-compose'), icon: 'compose', disabled: !props.onCompose, run: () => { const draft = contactComposeInitial(target.address); if (draft) props.onCompose?.(draft); } }] satisfies ContextAction[];
    } });
  createEffect(on(() => [app.accountId(), emailId(), props.active], () => setAddressTarget(undefined)));
  function addressContext(value: ReaderAddressContext): void {
    if (props.active === false || emailId() === null) return;
    if(value.compose){const draft=contactComposeInitial(value.address);if(draft)props.onCompose?.(draft);return;}
    setAddressTarget(value);
    addressMenu.openAt({ x: value.x, y: value.y, trigger: value.trigger });
  }
  const entering = createEntryMotion(createMemo(()=>chromeEmail()===null?null:app.accountId()));

  // Opening a message never takes focus from a list that is still on screen
  // (t51): the row that opened it keeps focus, so the arrow keys go on working.
  // Only where the reader replaces the list (phone width, t28-e6; the reading
  // pane set to Off; the list collapsed) is the focused row hidden, and focus
  // would fall to <body>: then, and only if it really was lost, it moves to the
  // subject heading. Tab or a click moves focus into the reader otherwise.
  const narrow = createNarrowViewport();
  const listCovered = (): boolean => narrow() || readingPane() === 'off' || accountUiPreferences().messageListCollapsed === true;
  let subjectHeading: HTMLHeadingElement | undefined;
  createEffect(
    on(emailId, (id) => {
      if (id !== null && props.active !== false && listCovered()) queueMicrotask(() => { if (focusIsLost()) subjectHeading?.focus(); });
    }),
  );

  const sender = (): string => chromeEmail()?.from?.[0]?.email ?? '';
  const threadId = (): string | undefined => chromeEmail()?.threadId;
  // The folder(s) the open message is in, shown beside its date.
  const folderNames = createMemo<string[]>(() => Object.keys(chromeEmail()?.mailboxIds ?? {}).map((id) => app.mailboxes().find((m) => m.id === id)?.name ?? '').filter((name) => name !== ''));

  const folderRole = (): string | null => app.mailboxes().find((m) => m.id === Object.keys(chromeEmail()?.mailboxIds ?? {})[0])?.role ?? null;
  const folderNotable = (): boolean => folderBadgeKind(folderRole()) === 'junk' || folderBadgeKind(folderRole()) === 'trash';
  const sentMessage = (): boolean => app.mailboxes().some(box => box.role === 'sent' && !!chromeEmail()?.mailboxIds?.[box.id]);
  const authNotable = (): boolean => { const v = verdict(); return v !== null && overallTone(v, mailFeature('showAuthStatus')) !== 'good'; };
  const goToFolder = (): void => { const id = Object.keys(app.openEmail()?.mailboxIds ?? {})[0], mail = app.openEmail(); if (id && mail) void focusMessageInFolder(app, id, mail.id, {open: true}); };

  // Server verdict for the open message (public facets: auth/received/attachments/
  // anomalies + a signature/encryption first pass). Re-fetched per message.
  const [serverVerdict] = createResource(
    (): { acct: string; id: string; authority:number|undefined } | null => {
      const id = requestedEmailId();
      const acct = app.accountId();
      return id !== null && acct !== null ? { acct, id,authority:linkAuthority()?.generation } : null;
    },
    (k) => fetchVerdict(k.acct, k.id),
  );

  // Client decrypt/verify results, merged over the server verdict (§1.2). Reset
  // whenever the open message changes.
  const [clientSig, setClientSig] = createSignal<SignatureVerdict | null>(null);
  // Decrypted body: `decryptedHtml` = HTML already sanitized IN-WORKER (§1.3),
  // rendered as sanitized HTML in the sandbox; `decryptedText` = non-HTML plaintext,
  // rendered escaped. Reset whenever the open message changes.
  const [decryptedHtml, setDecryptedHtml] = createSignal<string | null>(null);
  const [decryptedSafeHtml,setDecryptedSafeHtml]=createSignal<string|null>(null);
  const [decryptedText, setDecryptedText] = createSignal<string | null>(null);
  const receiptDocumentKey=createMemo(()=>JSON.stringify([app.accountId(),linkAuthority()?.generation,emailId()]));
  const armor = createReaderArmor(() => app.openEmail()?.bodyValues);
  // Compare the exact block directly. Metadata changes leave both inputs stable.
  createEffect(on([receiptDocumentKey, armor],() => {
    setClientSig(null);
    setDecryptedHtml(null);setDecryptedSafeHtml(null);
    setDecryptedText(null);
  }));

  const verdict = createMemo<SecurityVerdict | null>(() => {
    const v = settled(serverVerdict);
    if (v === undefined || v === null) return null;
    const sig = clientSig();
    if (sig === null) return v;
    // Overlay the client-computed signature + flag the client-decrypt path.
    return { ...v, signature: sig, encryption: { ...v.encryption, decryptsClientSide: true } };
  });

  const showDecrypt = (): boolean =>
    armor() !== null && decryptedHtml() === null && decryptedText() === null;

  // Active grants for the account, so the bar can show "turn off" (revoke) once a
  // grant covers the open message, and the body render can route that message's
  // remote images through the proxy. Resilient: a missing/failing endpoint yields
  // no grants, so the blocked state still renders. Defined before `bodySrcdoc`
  // because it reads `activeGrant()` (Solid memos evaluate eagerly on creation).
  const [grants, { refetch: refetchGrants }] = createResource(
    (): { acct: string; id: string; authority:number|undefined } | null => {
      const id = requestedEmailId();
      const acct = app.accountId();
      return id !== null && acct !== null ? { acct, id,authority:linkAuthority()?.generation } : null;
    },
    async (k) => {
      try {
        return await remoteImages.listGrants(k.acct);
      } catch {
        return [];
      }
    },
  );

  const activeGrant = createMemo(() => {
    const id = emailId();
    if (id === null) return null;
    return coveringGrant(settled(grants) ?? [], { emailId: id, sender: sender() });
  });

  const [bodyDisplays, setBodyDisplays] = createSignal(0);
  const [receiptDisplayed,setReceiptDisplayed]=createSignal<{key:string;html:string}|null>(null);
  const autoHideHeader = () => settings()['reader.autoHideHeader']?.value === true;
  const scrollHeader = () => {
    const scroll = settings()['reader.scrollHideHeader'];
    if (scroll && (scroll.locked || scroll.source !== 'default')) return scroll.value === true;
    const initial = settings()['reader.autoHideHeader'];
    return scroll?.value !== false && !(initial?.locked && !autoHideHeader());
  };
  const [headerState, setHeaderState] = createSignal<'initial' | 'expanded' | 'collapsed' | 'scroll-collapsed'>('initial');
  const [headerFocused, setHeaderFocused] = createSignal(false);
  let headerDetails: HTMLDivElement | undefined;
  const headerDetailsId = createUniqueId();
  const headerScope = createMemo(() => JSON.stringify([receiptDocumentKey(), autoHideHeader(), scrollHeader(), props.active]));
  createEffect(on(headerScope, () => {
    setHeaderState('initial');
    setHeaderFocused(headerDetails?.contains(headerDetails.ownerDocument.activeElement) ?? false);
  }));
  const headerCollapsed = () => !headerFocused() && (headerState() === 'initial' ? autoHideHeader() : headerState() !== 'expanded');
  const headerToggle = () => autoHideHeader() || headerState() !== 'initial';
  const [listHeaders,setListHeaders]=createSignal<{scope:string;url:string;raw:string}|null>(null);
  const messageHeaderUrl=()=>{
    const email=app.openEmail(),accountId=app.accountId(),template=app.downloadUrl();
    return email?.blobId&&accountId&&template?buildDownloadUrl(template,{accountId,blobId:email.blobId,name:'message.eml',mime:'message/rfc822'}):null;
  };
  const currentListHeaders=():string=>listHeaders()?.scope===receiptDocumentKey()&&listHeaders()?.url===messageHeaderUrl()?listHeaders()!.raw:'';
  const [cleanupOpen,setCleanupOpen]=createSignal(false);
  /** Mail from this sender already in the loaded mailbox list: a count and the newest time (no extra request). */
  const listStats=():{count:number;last:string|null}=>{
    const from=sender();if(!from)return {count:0,last:null};
    let matches;try{matches=app.sweepPreview(from,'all');}catch{return {count:0,last:null};}
    const last=matches.map(m=>m.receivedAt).filter((v):v is string=>typeof v==='string').sort().at(-1)??null;
    return {count:matches.length,last};
  };
  function collectListHeaders(raw:string|null,url:string):void {
    if(url===messageHeaderUrl()&&raw!==null&&app.openEmail()?.mailwomanPriority===undefined&&app.openEmail()?.id)backfillPriority(app.openEmail()!.id,raw);
    if(url===messageHeaderUrl())setListHeaders(raw===null?null:{scope:receiptDocumentKey(),url,raw});
  }
  const presentationScope=()=>JSON.stringify([receiptDocumentKey(),htmlRenderScope()]);
  const [bodyPresented,setBodyPresented]=createSignal<string|null>(null);
  const [frameReady,setFrameReady]=createSignal(false),[frameFailed,setFrameFailed]=createSignal(false),[loadingIndicatorShown,setLoadingIndicatorShown]=createSignal(false);
  function receiptDidDisplay(html:string,key:string|undefined):void {
    if(key===receiptDocumentKey()&&html===bodySrcdoc())setBodyPresented(presentationScope());
    if(bodyAllowsContent()&&key===receiptDocumentKey()&&html===bodySrcdoc()){setReceiptDisplayed({key,html});setBodyDisplays(n=>n+1);}
  }
  // Keyed by a string, so only a change to these values (or the message) asks
  // again: any other preference write (the zoom level, t79) replaces the settings
  // map too, and a fresh key object would re-sign and reload the body.
  const [privacy] = createResource(
    () => app.accountId() && requestedEmailId() ? JSON.stringify([app.accountId(),linkAuthority()?.generation, requestedEmailId(), ['privacy.remoteContent', 'privacy.trackers', 'privacy.cleanLinks', 'privacy.remoteImageDownloads','privacy.trackerOverrideAllowed','privacy.imageRetryAttempts','privacy.imageRetryDelayMs'].map(key => settings()[key]?.value ?? null)]) : null,
    async () => { try { const p = await remotePolicy(); return isNativeAuth() && p.mode === 'direct' ? { ...p, mode: 'ask' as const, allowDirect: false } : p; } catch { return BLOCKED_POLICY; } },
  );
  const policy = (): RemotePolicy => settled(privacy) ?? BLOCKED_POLICY;
  const trackersAllowed=()=>policy().trackerOverrideAllowed===true&&!(policy().locked.trackers&&policy().trackers)&&!!settled(grants)?.some(grant=>grant.scopeKind==='trackers-single'&&grant.scopeValue===emailId());
  const renderPolicy=():RemotePolicy=>trackersAllowed()?{...policy(),trackers:false,mode:policy().mode==='direct'?'proxy':policy().mode,allowDirect:false}:policy();
  const unsafeHtmlMode=createMemo(()=>{const value=settings()['mail.reader.unsafeHtmlMode']?.value;return value==='strict'||value==='ask'?value:'sanitized';});
  // These keys are nested in consent, frame and presentation scopes. Never
  // serialize the entire message (or decrypted content) into each of them.
  const sourceRevision = createReaderTextRevision();
  const htmlConsentScope = createMemo(() => {
    const email = app.openEmail();
    const source = sourceRevision(email ? extractHtmlBody(email) : null, armor());
    return JSON.stringify([app.accountId(), linkAuthority()?.generation, emailId(), source, unsafeHtmlMode(), maxsec.effectiveMode(sender())]);
  });
  const [htmlConsent,setHtmlConsent]=createSignal<string|null>(null);
  createEffect(on(htmlConsentScope,()=>setHtmlConsent(null)));
  const allowSanitizedHtml=()=>maxsec.effectiveMode(sender())!=='plain-text'&&(unsafeHtmlMode()==='sanitized'||(unsafeHtmlMode()==='ask'&&htmlConsent()===htmlConsentScope()));
  const originalAllowed=()=>{const owner=linkAuthority(),email=app.openEmail();return settingsConfirmed()&&featuresLoaded()&&featureOn('reading.original_html')&&settings()['mail.reader.allowOriginalHtml']?.value===true&&settings()['cap.reading.original_html']?.value!==false&&!(unsafeHtmlMode()==='strict'&&settings()['mail.reader.unsafeHtmlMode']?.locked===true)&&!!owner&&owner.id===app.accountId()&&preferenceAccountIsCurrent(owner)&&maxsec.effectiveMode(sender())!=='plain-text'&&decryptedText()===null&&(decryptedHtml()!==null||armor()===null&&(email?.htmlBody?.length??0)>0);};
  const originalScope=createMemo(()=>JSON.stringify([linkAuthority()?.generation,htmlConsentScope(),originalAllowed(),settings()['mail.reader.allowOriginalHtml']??null,settings()['cap.reading.original_html']??null,resourceValue(privacy)??null]));
  const [originalConsent,setOriginalConsent]=createSignal<string|null>(null);
  createEffect(on(originalScope,()=>setOriginalConsent(null)));
  const originalSelected=()=>originalAllowed()&&originalConsent()===originalScope();
  const htmlRenderScope=()=>JSON.stringify([htmlConsentScope(),allowSanitizedHtml(),originalSelected(),trackersAllowed()]);
  // Messages whose image loading the user cancelled; their bodies render without signed image sources until Load again.
  const [imagesCancelled, setImagesCancelled] = createSignal<ReadonlySet<string>>(new Set());
  // The user's per-image-host rules. Keyed by a string, so an unrelated preference write does not reload the body.
  const hostRulesKey = createMemo(() => JSON.stringify(imageHostLists(settings())));
  const hostLists = (): ImageHostLists => JSON.parse(hostRulesKey()) as ImageHostLists;
  const [hostsOpen, setHostsOpen] = createSignal(false);
  createEffect(on(receiptDocumentKey, () => setHostsOpen(false)));
  const renderRevision = createReaderTextRevision();
  // Give fast policy responses one render. On a slow connection the reader
  // can display a sanitized, media-free document while both checks finish.
  // Resolving just one check must not restart the delay or hide a preview.
  const awaitingPolicy=createMemo(()=>privacy.loading||grants.loading);
  const [previewScope,setPreviewScope]=createSignal<string>();
  createEffect(()=>{
    const scope=htmlConsentScope();
    setPreviewScope(undefined);
    if(!emailId()||props.active===false||!awaitingPolicy())return;
    const timer=setTimeout(()=>setPreviewScope(scope),100);
    onCleanup(()=>clearTimeout(timer));
  });
  const bodyInput=createMemo(()=>{
    const email=app.openEmail(),account=app.accountId();
    const provisional=awaitingPolicy();
    if (!email || !account || (provisional&&previewScope()!==htmlConsentScope())) {
      renderRevision();
      return null;
    }
    const input={email,account,provisional,policy:provisional?BLOCKED_POLICY:renderPolicy(),original:!provisional&&originalSelected(),securityMode:maxsec.effectiveMode(sender()),decrypted:decryptedHtml(),decryptedSafe:decryptedSafeHtml(),allowSanitizedHtml:allowSanitizedHtml(),scope:htmlRenderScope(),granted:activeGrant()!==null,hostRules:hostRulesKey(),imagesOff:imagesCancelled().has(email.id),fallback:app.sanitizedHtml(),plain:hasPlainBody(email)};
    const parts=email as unknown as Record<string,unknown>;
    // A mark-read/tag update replaces Email, but does not change its body.
    // Keep processing stable while retaining every content, consent and owner boundary.
    const content = renderRevision(input.decrypted, input.decryptedSafe, input.fallback, plainTextOf(email));
    const key=JSON.stringify([account,email.id,input.scope,input.provisional,input.policy,input.original,input.securityMode,content,input.allowSanitizedHtml,input.granted,input.hostRules,input.imagesOff,input.plain,parts['mailwomanInlineParts'],parts['bodyStructure'],parts['attachments']]);
    return {...input,key};
  },undefined,{equals:(before,after)=>before?.key===after?.key});
  type ReaderBody = {
    provisional:boolean; blocked: boolean; restored: boolean; original: boolean; scope: string; emailId: string; account: string;
    html: string; sanitized: string; refs: ReaderReferences; cidParts: Record<string,string>;
    policy: RemotePolicy; failed: boolean; images: number; imageSources: SignedContent['images'];
    originalReview: typeof import('../viewers/originalHtml.ts')['reviewOriginalLinks'] | undefined;
    originalReport: ReturnType<typeof import('../viewers/originalHtml.ts')['originalHtmlReport']> | undefined;
  };
  const [bodyPreview,setBodyPreview]=createSignal<{key:string;body:ReaderBody}>();
  let bodyRequest:AbortController|undefined;
  let completedBodyScope:string|undefined;
  onCleanup(()=>bodyRequest?.abort());
  const [readerBody, {mutate:mutateReaderBody,refetch:retryReaderBody}] = createResource(
    bodyInput,
    async (k):Promise<ReaderBody> => {
      bodyRequest?.abort();
      const request = bodyRequest = new AbortController();
      const current = () => !request.signal.aborted && bodyInput()?.key === k.key;
      const sourceHtml = k.decrypted ?? (k.plain
        ? `<pre>${escapeHtml(plainTextOf(k.email))}</pre>`
        : extractHtmlBody(k.email));
      let html = k.decrypted ?? k.fallback ?? ''; let effective = k.policy; let failed = false;
      try { if (k.decrypted === null) html = await sanitizeBody({ op: 'reader', html: sourceHtml, blockTrackers: false, cleanLinks: true }); }
      catch { effective = BLOCKED_POLICY; failed = true; html = `<pre>${escapeHtml(plainTextOf(k.email))}</pre>`; }
      // Only the worker's canonical quarantine wrapper is a verdict; ordinary
      // message text may legitimately mention the marker as an example.
      const blocked = failed || html.startsWith('<pre data-mw-body-blocked="true">');
      let restored=false;
      if(blocked){
        effective=BLOCKED_POLICY;
        if(k.allowSanitizedHtml&&!failed){
          try{
            const safe=k.decrypted!==null?k.decryptedSafe:await sanitizeBody({op:'readerSafe',html:sourceHtml,blockTrackers:false,cleanLinks:true});
            if(safe!==null&&!safe.startsWith('<pre data-mw-body-blocked="true">')){html=safe;restored=true;effective=k.policy;}
          }catch{failed=true;}
        }
      }
      const sanitized=html;
      let original:OriginalHtml|undefined;
      let originalHelpers:typeof import('../viewers/originalHtml.ts')|undefined;
      if(k.original){try{originalHelpers=await import('../viewers/originalHtml.ts');original=originalHelpers.prepareOriginalHtml(sourceHtml,k.policy);html=original.html;effective={...k.policy,mode:k.policy.mode==='direct'?'proxy':k.policy.mode,allowDirect:false};}catch{failed=true;effective=BLOCKED_POLICY;}}
      const cancelled = () => ({ provisional:k.provisional, blocked: false, restored:false, original:false,originalReview:originalHelpers?.reviewOriginalLinks,originalReport:undefined as ReturnType<typeof import('../viewers/originalHtml.ts')['originalHtmlReport']>|undefined, scope:k.scope, emailId: k.email.id, account: k.account, html: '', sanitized: '', refs: { urls: [], cids: [], trackers: 0, files: [], links: [] },cidParts:{} as Record<string,string>, policy: BLOCKED_POLICY, failed: false, images: 0, imageSources:EMPTY_SIGNED.images });
      if (!current()) return cancelled();
      const prepared=prepareReaderContent(html);
      const refs = original?.refs??(k.provisional||blocked&&!restored ? { urls: [], cids: [], trackers: 0, files: [], links: [] } : prepared.references()); const cidParts: Record<string,string> = Object.create(null);
      let visitedParts=0;
      const walk = (part: unknown, depth=0): void => {
        if (!part || typeof part !== 'object' || depth>32 || visitedParts++>=4096) return;
        if(Array.isArray(part)){for(const item of part)walk(item,depth+1);return;}
        const p = part as { cid?: string; blobId?: string; subParts?: unknown[] };
        if (typeof p.cid === 'string' && typeof p.blobId === 'string' && p.blobId) {
          const key=p.cid.trim().replace(/^<|>$/g, '').trim();
          if(key)cidParts[key] = p.blobId;
        }
        if (Array.isArray(p.subParts)) walk(p.subParts,depth+1);
      };
      const collect=(message:Record<string,unknown>|undefined):void=>{if(message)for(const property of ['mailwomanInlineParts','bodyStructure','attachments'])walk(message[property]);};
      // Some backends omit the extension in a later response. Retain owned
      // metadata already present on this exact message rather than blanking it.
      if(!k.provisional)collect(k.email as unknown as Record<string,unknown>);
      const rules = JSON.parse(k.hostRules) as ImageHostLists;
      // A blocked host never loads (even in direct mode). Trusted hosts load in ask mode.
      if (effective.mode === 'direct' && rules.blocked.length > 0) effective = { ...effective, mode: 'proxy', allowDirect: false };
      const loadsAll = effective.mode === 'proxy' || (effective.mode === 'ask' && k.granted);
      const full = !k.provisional && k.securityMode === 'full-sanitized';
      const urls = !k.imagesOff && full && (loadsAll || effective.mode === 'ask')
        ? refs.urls.filter(url => { const host = imageHostOf(url); const state = host ? imageHostState(host, rules) : 'ask'; return state !== 'block' && (loadsAll || state === 'allow'); })
        : [];
      const result = (signed:SignedContent, imagePolicy=effective):ReaderBody => ({
        provisional:k.provisional, blocked, restored, original:!!original, originalReview:originalHelpers?.reviewOriginalLinks,
        originalReport:original&&originalHelpers?originalHelpers.originalHtmlReport(original):undefined,
        scope:k.scope, emailId:k.email.id, account:k.account, sanitized, refs, cidParts:{...cidParts},
        policy:effective, failed, images:signed.images.length, imageSources:signed.images,
        html:original&&originalHelpers
          ? originalHelpers.renderOriginalHtml(original,signed,effective,cidParts,remoteServerBase(),full)
          : prepared.rewrite(signed,imagePolicy,cidParts,undefined,window.innerWidth,window.devicePixelRatio),
      });
      if (full && !k.original && (urls.length || refs.cids.length) &&
          (completedBodyScope !== k.scope || bodyPresented() !== presentationScope())) {
        // The final frame is the sole network image loader, including in direct mode.
        setBodyPreview({key:k.key,body:result(EMPTY_SIGNED,{...effective,allowDirect:false})});
      }
      if (full && refs.cids.some(id=>!cidParts[id])) {
        const readParts=async(properties:string[]):Promise<void>=>{
          const response = await jmapClient.jmap({ using: [CAP_CORE, CAP_MAIL], methodCalls: [['Email/get', { accountId: k.account, ids: [k.email.id], properties: ['id',...properties], bodyProperties: ['partId','blobId','cid','subParts','type'] }, 'rc-parts']] },{signal:request.signal});
          collect(responseFor<{ list: Record<string,unknown>[] }>(response, 'rc-parts').list.find(message=>message['id']===k.email.id));
        };
        try { await readParts(effective.inlineParts?['mailwomanInlineParts']:['bodyStructure','attachments']); } catch { /* Standard metadata and the already loaded message can still resolve its parts. */ }
        if(current()&&effective.inlineParts&&refs.cids.some(id=>!cidParts[id])){
          try{await readParts(['bodyStructure','attachments']);}catch{/* The unresolved references below expose Retry. */}
        }
        if(refs.cids.some(id=>!cidParts[id]))failed=true;
      }
      if (!current()) return cancelled();
      const parts = full ? [...new Set(refs.cids.map(id => cidParts[id]).filter((id): id is string => Boolean(id)))] : [];
      let signed = EMPTY_SIGNED;
      if (urls.length || parts.length) { try { signed = await signContent(k.email.id, { urls, parts }, k.account, { signal:request.signal }); } catch { failed = true; } }
      if (!current()) return cancelled();
      // The frame is the sole image loader. A parallel batch warmup duplicates
      // its requests and can keep retrying after this message is no longer shown.
      const body=result(signed);
      if(!k.provisional)completedBodyScope=k.scope;
      return body;
    },
  );
  const pendingBody = () => {
    const preview=bodyPreview();
    return readerBody.loading && preview?.key===bodyInput()?.key ? preview?.body : undefined;
  };
  createEffect(()=>{
    const input=bodyInput();
    if(!input)bodyRequest?.abort();
    if(!readerBody.loading||bodyPreview()?.key!==input?.key)setBodyPreview(undefined);
  });
  const currentBody = () => {
    const body = pendingBody() ?? (readerBody.state === 'ready' || readerBody.state === 'refreshing' ? readerBody.latest : undefined);
    return body?.emailId === emailId() && body.account === app.accountId() && body.scope===htmlRenderScope() ? body : undefined;
  };
  // A quarantine verdict remains visible in the notice after safe HTML is restored.
  // Only unresolved quarantine suppresses the normal image and link controls.
  const bodyAllowsContent=():boolean=>{const body=currentBody();return !!body&&!body.provisional&&(body.original||!body.blocked||body.restored);};
  // The saved setting, and the choice made for this message alone (ignored while an administrator locks the setting).
  const colorSetting = savedReaderColor;
  const colorLocked = (): boolean => settings()['reader.colorMode']?.locked === true;
  const colorKey = (): string => readerColorKey((app.accountId() ?? ''), emailId() ?? '');
  const colorChoice = (): ReaderColorChoice => (colorLocked() ? undefined : messageColorOverride(colorKey())) ?? colorSetting();
  const colorConfirm = createConfirm();
  async function makeColorDefault(choice: ReaderColorChoice): Promise<void> {
    if (colorLocked()) return;
    const yes = await colorConfirm.ask({ title: t('mail-color-confirm-title'), body: t('mail-color-confirm-body', { mode: t(`reader-option-${choice}`) }), confirmLabel: t('mail-color-confirm'), danger: false });
    if (!yes) return;
    try { await writeSetting('reader.colorMode', choice); setMessageColorOverride(colorKey(), null); } catch { app.showToast('error', t('mail-color-default-failed')); }
  }
  const readerAppearance = () => readerBodyAppearance(colorChoice(), app.appearance());
  const frameOptions = () => ({
    appearance: readerAppearance(),
    themeVars: readerAppearance().colorMode === 'adaptive' ? themeCssVars(app.theme(), { density: app.density() }) : '',
    tips: {
      theme: app.theme(), invert: readerAppearance().colorMode === 'invert',
      labels: { blocked: t('image-tip-not-loaded'), loading: t('image-tip-loading'), error: t('image-tip-error'),
        trackerNote: currentBody()?.policy.trackers ? t('remote-images-tracker-note') : '' },
    },
  });
  const messageLoading = () => <MessageLoading variant={String(settings()['reader.loading']?.value ?? 'skeleton')} delayMs={Number(settings()['reader.loadingDelayMs']?.value ?? 150)} message={t('mail-reader-loading')} />;
  const plainFont = createMemo(() => decodeFont(settings()[COMPOSE_FONT_PROFILES.plain]?.value));
  const renderedPlainText = createMemo<string | null>(() => {
    const email = app.openEmail(); if (!email) return null;
    const decrypted = decryptedText(); if (decrypted !== null) return decrypted;
    const html = decryptedHtml();
    if (maxsec.effectiveMode(sender()) === 'plain-text') return html ?? plainTextOf(email);
    if (html === null && !originalSelected() && hasPlainBody(email) && Object.keys(plainFont()).length > 0) return plainTextOf(email);
    return null;
  });
  const unreviewedBodySrcdoc = createMemo<string | null>(() => {
    const email = app.openEmail(); if (!email) return null;
    const mode = maxsec.effectiveMode(sender());
    const text = renderedPlainText();
    if (text !== null) return bodyFrameDoc('plain-text', { text }, { ...frameOptions(), plainFont: plainFont() });
    const body = currentBody(); if (!body || body.emailId !== email.id || body.account !== app.accountId()) return null;
    if(body.original)return body.html;
    if (body.provisional || (body.blocked&&!body.restored) || mode === 'sanitized-no-media') return bodyFrameDoc('sanitized-no-media', { html: body.html }, frameOptions());
    return bodyFrameDoc('full-sanitized', { html: body.html }, { ...frameOptions(), direct: body.policy.mode === 'direct' && body.policy.allowDirect, serverBase: remoteServerBase() });
  });

  /** The image sources of the open message, as they appear in its body. */
  const imageSourceHosts=createMemo(()=>[...new Set((currentBody()?.refs.urls??[]).map(imageHostOf).filter((host):host is string=>host!==null))].sort().slice(0,24));
  async function setImageHostRule(host:string,state:ImageHostState):Promise<void>{
    const next=setImageHostState(host,state,hostLists());
    if(!next){app.showToast('error',t('image-hosts-failed'));return;}
    clearImagesCancelled();
    try{
      // Both lists in one pass; the body is re-rendered and hot-patched once the settings arrive.
      await writeSetting('images.blockedHosts',[...next.blocked]);
      await writeSetting('images.trustedHosts',[...next.trusted]);
      app.showToast('success',t('privacy-feedback-image-host'));
    }catch{app.showToast('error',t('image-hosts-failed'));}
  }

  const linkAccountCurrent=():boolean=>{const owner=linkAuthority();return !!owner&&owner.id===app.accountId()&&preferenceAccountIsCurrent(owner);};
  // Readiness can change while the same body is rebuilt after an image grant.
  // Keep consent scoped to identity/content/policy, rather than that transient
  // loading state; rendering remains inert until the current result is ready.
  const linkConsentScope=()=>JSON.stringify([linkAuthority()?.generation,receiptDocumentKey(),htmlRenderScope(),maxsec.effectiveMode(sender()),resourceValue(privacy)??null]);
  const linksReady=()=>linkAccountCurrent()&&bodyAllowsContent()&&resourceValue(privacy)!==undefined&&!privacy.loading&&(!readerBody.loading||pendingBody()!==undefined)&&currentBody()!==undefined;
  const linkSender=()=>app.openEmail()?.from?.length===1?normalizeTrustedLinkSender(sender()):null;
  const senderLinksTrusted=()=>linkAccountCurrent()&&settingsConfirmed()&&linkSender()!==null&&isTrustedLinkSender(linkSender()!,settings());
  const domainLinksTrusted=()=>linkAccountCurrent()&&settingsConfirmed()&&linkSender()!==null&&isTrustedLinkSenderDomain(linkSender()!,settings());
  const [trustPending,setTrustPending]=createSignal<string|null>(null);
  const senderTrustPending=()=>trustPending()===linkConsentScope();
  const senderTrustEditable=()=>linkAccountCurrent()&&settingsConfirmed()&&!!settings()['links.trustedSenders']&&!settings()['links.trustedSenders']!.locked&&linkSender()!==null&&(senderLinksTrusted()||trustedLinkSenders(settings()).length<100);
  const domainTrustEditable=()=>linkAccountCurrent()&&settingsConfirmed()&&!!settings()['links.trustedSenderDomains']&&!settings()['links.trustedSenderDomains']!.locked&&linkSender()!==null&&trustedLinkSenderDomain(linkSender()!)!==null&&(domainLinksTrusted()||trustedLinkSenderDomains(settings()).length<100);
  const {enabled:linksEnabled,toggle:toggleLinksConsent,enable:enableLinks,disable:disableLinks}=createMessageLinkConsent(linkConsentScope,linksReady,()=>senderLinksTrusted()||domainLinksTrusted());
  function toggleLinks():void{if(!linksReady())return;toggleLinksConsent();app.showToast('success',t(linksEnabled()?'privacy-feedback-links-on':'privacy-feedback-links-off'));}
  async function setSenderLinkTrust(allow:boolean,domain=false):Promise<void>{
    const owner=linkAuthority(),senderAddress=linkSender(),address=domain&&senderAddress?trustedLinkSenderDomain(senderAddress):senderAddress,scope=linkConsentScope();
    if(!owner||!address||!linksReady()||!(domain?domainTrustEditable():senderTrustEditable())||senderTrustPending())return;
    const list=domain?trustedLinkSenderDomains(settings()):trustedLinkSenders(settings()),next=allow?[...new Set([...list,address])]:list.filter(value=>value!==address);
    setTrustPending(scope);
    const current=()=>preferenceAccountIsCurrent(owner)&&linkAccountCurrent()&&scope===linkConsentScope()&&senderAddress===linkSender();
    try{await writeSetting(domain?'links.trustedSenderDomains':'links.trustedSenders',next);if(current()){if(allow)enableLinks();else disableLinks();app.showToast('success',t(domain?(allow?'privacy-feedback-link-domain-on':'privacy-feedback-link-domain-off'):(allow?'privacy-feedback-link-sender-on':'privacy-feedback-link-sender-off'),{address:isolate(address)}));}}
    catch{if(current())app.showToast('error',t('privacy-links-trust-failed'));}
    finally{if(trustPending()===scope)setTrustPending(null);}
  }
  const reviewedBody=createMemo(()=>{const html=unreviewedBodySrcdoc();return html===null?null:(currentBody()?.originalReview??reviewMessageLinks)(html,t('mail-links-inert'),linksEnabled());});
  const bodySrcdoc=createMemo(()=>{const html=reviewedBody()?.html;return html===undefined?null:!currentBody()?.original&&leetspeakEnabled()?leetspeakHtml(html):html;});
  const [imageProgress,setImageProgress]=createSignal<{scope:string;key:string;html:string|null;progress:ReaderImageProgress}|null>(null);
  const currentImageProgress=()=>{const value=imageProgress();return value&&value.scope===htmlRenderScope()&&value.key===receiptDocumentKey()&&value.html===bodySrcdoc()?value.progress:undefined;};

  // ── Reply / Reply all / Forward ────────────────────────────────────────────
  /** What the reader is showing of the open message, which is all a quote may
   *  hold: the decrypted content of an encrypted message once it has been
   *  unlocked (and nothing before that), the plain text in plain-text mode, and
   *  otherwise the sanitised HTML. `decrypted` marks the first case. */
  function displayedContent(email: Email): { source: QuoteSource; decrypted: boolean } {
    const decHtml = decryptedHtml();
    if (decHtml !== null) return { source: { html: currentBody()?.sanitized ?? decHtml }, decrypted: true };
    const decText = decryptedText();
    if (decText !== null) return { source: { text: decText }, decrypted: true };
    if (armor() !== null) return { source: {}, decrypted: false };
    if (currentBody()?.blocked) return { source: { html: currentBody()!.sanitized }, decrypted: false };
    if (maxsec.effectiveMode(sender()) === 'plain-text') {
      return { source: { text: plainTextOf(email) }, decrypted: false };
    }
    const html = currentBody()?.sanitized ?? null;
    return { source: html !== null ? { html } : { text: plainTextOf(email) }, decrypted: false };
  }

  const [translationScope, setTranslationScope] = createSignal<string>();
  const translationAvailable = createMemo((): boolean => {
    const email = app.openEmail();
    if (!email || props.active === false || !linkAccountCurrent() || !app.assist.can('assistant') || !settingsConfirmed()) return false;
    const policy = assistPolicy();
    return policy.enabled && policy.includeMessageContext && policy.allowReadBody
      && armor() === null && decryptedHtml() === null && decryptedText() === null
      && !isDraftMessage(email, app.mailboxes());
  });
  const translationCurrent = () => translationAvailable() && translationScope() === receiptDocumentKey();
  createEffect(() => { if (!translationCurrent()) setTranslationScope(undefined); });
  function translationSource() {
    const email = app.openEmail(), account = app.accountId(), body = currentBody();
    if (!translationAvailable() || !email || !account || !body || (body.blocked && !body.restored)) return null;
    const plain = plainTextOf(email, false);
    const html = maxsec.effectiveMode(sender()) === 'plain-text' && plain ? undefined
      : email.htmlBody?.find(part => part.partId !== null && email.bodyValues?.[part.partId]);
    const parts = html ? [html] : email.textBody;
    if (parts?.some(part => part.partId !== null && (!email.bodyValues?.[part.partId] || email.bodyValues[part.partId]?.isTruncated))) return null;
    const selected = app.selectedMailboxId();
    const folder = selected && email.mailboxIds[selected] ? selected : Object.keys(email.mailboxIds).find(id => email.mailboxIds[id]) ?? '';
    return {account, folder, subject: email.subject ?? '', content: html ? {html: body.sanitized} : {text: plain}};
  }
  const automaticTranslationScope = createMemo(() => translationAvailable() && automaticTranslationEnabled()
    && app.online() && browserOnline() && translationSource() ? receiptDocumentKey() : undefined);

  /** The open message's `Message-ID` and `References`. From `Email/get` when
   *  it has the `messageId` property at all — `null` there means the server
   *  found no usable id. The header block of the raw message is read only when
   *  the property is absent: the engine returns it for mail ingested since it
   *  learned to, and not for rows stored before. `null` when there is no id. */
  async function threadingHeaders(email: Email): Promise<ThreadingHeaders | null> {
    if ('messageId' in email) {
      // The server read the headers: `null` is its answer (no id, or not an
      // id list), not a reason to read them again here.
      const id = email.messageId?.[0];
      if (id === undefined) return null;
      return { messageId: id, references: parentReferences(email.references ?? [], email.inReplyTo ?? []) };
    }
    const url = app.downloadUrl();
    const acct = app.accountId();
    const blobId = email.blobId;
    if (url === null || acct === null || blobId === undefined || blobId === '') return null;
    try {
      return await fetchThreadingHeaders(
        buildDownloadUrl(url, { accountId: acct, blobId, name: 'message.eml', mime: 'message/rfc822' }),
      );
    } catch {
      return null;
    }
  }

  const [preparing, setPreparing] = createSignal(false);
  let replyAbort:AbortController|undefined;
  let replyCurrent:(()=>boolean)|undefined;
  const replyViewScope=createMemo(()=>htmlRenderScope());
  const replyPolicyScope=createMemo(()=>JSON.stringify([maxsec.effectiveMode(sender()),renderPolicy(),activeGrant()!==null]));
  createEffect(()=>{const active=props.active!==false;app.accountId();app.openEmail();replyViewScope();replyPolicyScope();decryptedHtml();decryptedText();if(replyCurrent&&(!active||!replyCurrent()))replyAbort?.abort();});
  onCleanup(()=>replyAbort?.abort());

  let grantRefreshPending=false;
  function flushGrantRefresh():void{if(!grantRefreshPending)return;grantRefreshPending=false;void refetchGrants();void reloadOpenMessage().catch(()=>undefined);}
  function captureImageContext():ImageContext{
    const body=currentBody(),full=maxsec.effectiveMode(sender())==='full-sanitized';
    return {
      cidParts:body?.cidParts??{},
      allowRemote:full&&bodyAllowsContent()&&(body?.policy.mode==='proxy'||body?.policy.mode==='direct'&&body.policy.allowDirect||body?.policy.mode==='ask'&&activeGrant()!==null),
      allowInline:full&&bodyAllowsContent(),blockTrackers:body?.policy.trackers!==false,
      // "Ask" mode with nothing shown yet: choosing to put the images in the reply
      // is the user's explicit request for this message's images (the same grant
      // the banner's Show images button saves), so the server may then sign them.
      ...(full&&bodyAllowsContent()&&body?.policy.mode==='ask'&&activeGrant()===null&&emailId()!==null?{grantRemote:async()=>{
        const acct=app.accountId(),id=emailId();if(acct===null||id===null)throw new Error('No message');
        await remoteImages.grant(acct,scopeFor('single',{emailId:id,sender:sender()}));
        grantRefreshPending=true; // the reader catches up once the reply is prepared: a grant now would make this preparation stale
      }}:{}),
    };
  }
  async function composeFrom(email: Email, mode: ReplyMode,preparation:{account:string;signal:AbortSignal;current:()=>boolean},forced?:{shown:{source:QuoteSource;decrypted:boolean};context:ImageContext;header:MessageQuoteHeader}): Promise<ComposeInitial> {
    if (mode === 'forward' && effectiveSettings()['mail.forwardMode']?.value === 'attachment') {
      if (!email.blobId) throw new Error('Original message is unavailable');
      return {
        mode, to: '', cc: '', subject: forwardSubject(email.subject),
        bodyHtml: '', bodyText: '', inReplyTo: [], references: [],
        attachments: [{name: 'message.eml', blobId: email.blobId, size: email.size ?? 0, contentType: 'message/rfc822'}],
        quotesDecrypted: false,
        source: {emailId: email.id, keyword: '$forwarded'},
      };
    }
    const { messageQuoteHeader, quoteForMessage, quoteHeaderAnchor } = await import('./compose/quote.ts');
    const header = forced?.header ?? messageQuoteHeader(email, mode, effectiveSettings()['mail.quoteStyle']?.value);
    const shown = forced?.shown ?? displayedContent(email);
    if(forced)shown.source={...shown.source};
    let inline:StoredInlineImage[]=[];
    let imageOffer:ComposeImageOffer|undefined;
    if(shown.source.html!==undefined&&hasQuoteImages(shown.source.html)){
      let context=forced?.context??captureImageContext();
      const settingsNow=effectiveSettings();
      const domain=senderDomain(email.from?.[0]?.email??'');
      const trustedList=(settingsNow['mail.replyImageTrustedDomains']?.value as string[]|undefined)??[];
      const decision=forced?'include':replyImageDecision(settingsNow['mail.replyImages']?.value,domain,trustedList);
      if(decision==='include'){
        const {embedReplyImages}=await import('./compose/replyImages.ts');
        if(!context.allowRemote&&context.grantRemote){try{await context.grantRemote();context={...context,allowRemote:true};}catch{/* the cid images are still copied */}}
        let session:ReturnType<typeof jmapClient.session>|undefined;
        const copied=await embedReplyImages(shown.source.html,{
          emailId:email.id,accountId:preparation.account,cidParts:context.cidParts,
          allowRemote:context.allowRemote,allowInline:context.allowInline,blockTrackers:context.blockTrackers,
          imageLoadBudgetMs:policy().imageLoadBudgetMs,
          current:preparation.current,signal:preparation.signal,
          upload:async(file,signal)=>{
            const contract=await(session??=jmapClient.session());
            if(!preparation.current()||signal.aborted)throw new DOMException('Reply cancelled','AbortError');
            const maximum=(contract.capabilities[CAP_CORE] as {maxSizeUpload?:number}|undefined)?.maxSizeUpload;if(maximum&&file.size>maximum)throw new Error('Reply image too large');
            const uploaded=await uploadBlob(contract.uploadUrl,preparation.account,file,(url,init)=>apiFetch(url,{...init,signal,headers:{...init?.headers,'X-Mailwoman-Account':preparation.account}}));
            if(!preparation.current()||signal.aborted||uploaded.accountId!==preparation.account)throw new DOMException('Reply cancelled','AbortError');
            return {cid:newCid(),blobId:uploaded.blobId,name:file.name,type:file.type,size:uploaded.size};
          },
        });
        inline=copied.inline;shown.source.html=copied.html;
        if(inline.length)shown.source.ownedCids=new Set(inline.map(image=>image.cid));
        if(copied.omitted&&preparation.current())app.showToast('info',t('mail-reply-images-omitted',{count:copied.omitted}),6000);
      }else if(decision==='ask'&&context.allowInline){
        // The prompt in the composer runs this same preparation on request,
        // from what the reader showed now, whichever message is on screen later.
        const policyLocked=settingsNow['mail.replyImages']?.locked===true;
        const listLocked=settingsNow['mail.replyImageTrustedDomains']?.locked===true;
        const captured={shown:{source:{...shown.source},decrypted:shown.decrypted},context,header};
        imageOffer={
          domain:domain??'',
          canTrust:domain!==null&&!policyLocked&&!listLocked,
          anchor:quoteHeaderAnchor(header),kind:header.kind==='reply'?'reply':'tail',
          include:async(signal)=>{
            const account=preparation.account;
            let next;try{next=await composeFrom(email,mode,{account,signal,current:()=>!signal.aborted&&app.accountId()===account},captured);}finally{flushGrantRefresh();}
            return {bodyHtml:next.bodyHtml,bodyText:next.bodyText,inline:next.inline??[]};
          },
          trust:async()=>{
            if(domain===null)return;
            const list=(effectiveSettings()['mail.replyImageTrustedDomains']?.value as string[]|undefined)??[];
            if(!list.includes(domain))await writeSetting('mail.replyImageTrustedDomains',[...list,domain]);
            if((effectiveSettings()['mail.replyImages']?.value??'ask')==='ask')await writeSetting('mail.replyImages','trusted');
          },
        };
      }
    }
    if (mode === 'forward') {
      const quote = await quoteForMessage(shown.source, header);
      const parts = (email as { attachments?: AttachmentPart[] }).attachments ?? [];
      return {
        mode,
        to: '',
        cc: '',
        subject: forwardSubject(email.subject),
        bodyHtml: quote.html,
        bodyText: quote.text,
        inReplyTo: [],
        references: [],
        attachments: parts
          .filter((a) => a.blobId !== null && a.blobId !== undefined && a.blobId !== '')
          .map((a) => ({
            name: a.name !== null && a.name !== undefined && a.name.length > 0 ? a.name : rawT('mail-attachment-unnamed'),
            blobId: a.blobId as string,
            size: a.size,
            contentType: a.type.length > 0 ? a.type : null,
          })),
        ...(inline.length?{inline}:{}),
        ...(imageOffer?{imageOffer}:{}),
        quotesDecrypted: shown.decrypted && quote.html !== '',
        source: { emailId: email.id, keyword: '$forwarded' },
        received: receivedOf(email),
      };
    }

    const headers = await threadingHeaders(email);
    if (headers === null || headers.messageId === null) app.showToast('info', t('mail-reply-unthreaded'), 6000);
    const own = {
      addresses: [...app.identities().map((i) => i.email), ...(app.me() !== null ? [app.me()!.username] : [])],
    };
    const recipients = replyRecipients(email, mode, own, effectiveSettings()['mail.replyAll.excludeOwnAddresses']?.value !== false);
    const quote = await quoteForMessage(shown.source, header);
    return {
      mode,
      to: formatAddressList(recipients.to),
      cc: formatAddressList(recipients.cc),
      subject: replySubject(email.subject),
      bodyHtml: quote.html,
      bodyText: quote.text,
      ...replyThreading(headers),
      attachments: [],
      ...(inline.length?{inline}:{}),
      ...(imageOffer?{imageOffer}:{}),
      quotesDecrypted: shown.decrypted && quote.html !== '',
      source: { emailId: email.id, keyword: '$answered' },
      received: receivedOf(email),
      ...(app.selectedMailboxId() ? {sourceMailboxId: app.selectedMailboxId()!} : {}),
      sourceMailboxIds: Object.keys(email.mailboxIds),
    };
  }

  /** Toolbar entry point. One preparation at a time; a failure (the quote's
   *  chunk could not be loaded) is reported and opens nothing. */
  async function startReply(mode: ReplyMode, compact = false): Promise<void> {
    const email = app.openEmail();
    if (email === null || preparing() || props.onCompose === undefined) return;
    if (!mailFeature(mode === 'forward' ? 'allowForward' : 'allowReply')) return;
    const owner=preferenceAccount(),account=app.accountId();if(!owner||owner.id!==account||!account){app.showToast('error',t('mail-reply-failed'));return;}
    const original=extractHtmlBody(email),viewScope=replyViewScope(),policyScope=replyPolicyScope(),decrypted=decryptedHtml(),plaintext=decryptedText();
    const controller=new AbortController();replyAbort=controller;
    const current=()=>props.active!==false&&!controller.signal.aborted&&preferenceAccountIsCurrent(owner)&&app.accountId()===account&&app.openEmail()?.id===email.id&&extractHtmlBody(app.openEmail()!)===original&&replyViewScope()===viewScope&&replyPolicyScope()===policyScope&&decryptedHtml()===decrypted&&decryptedText()===plaintext;
    replyCurrent=current;
    const unwatch=observePreferenceAccount(()=>{if(!current())controller.abort();});
    setPreparing(true);
    try {
      // Start refreshing aliases while the reader prepares the message quote.
      const identities = mode === 'reply-all' ? app.loadIdentities().catch(() => undefined) : undefined;
      // The quote is built from the sanitised body: a reply started while it is
      // still being prepared waits for it instead of quoting the preview text.
      for (let waited = 0; (readerBody.loading || currentBody() === undefined) && !controller.signal.aborted && waited < 100; waited += 1) await new Promise<void>((resolve) => setTimeout(resolve, 50));
      if (controller.signal.aborted) return;
      await identities;
      if (!current()) return;
      const initial = await composeFrom(email, mode,{account,signal:controller.signal,current});
      // The reader moved on while this was prepared: do not open a composer
      // about a message that is no longer the one on screen.
      if (!current()) return;
      if(compact){
        if(effectiveSettings()['mail.quickReply']?.value===true)setQuickReply({account,email:email.id,initial:{...initial,compact:true}});
      }else props.onCompose(initial);
    } catch {
      if(current())app.showToast('error', t('mail-reply-failed'));
    } finally {
      unwatch();if(replyAbort===controller){replyAbort=undefined;replyCurrent=undefined;}
      setPreparing(false);flushGrantRefresh();
    }
  }

  function replyShortcut(mode: ReplyMode): boolean {
    if (!readerRoot?.isConnected || readerRoot.ownerDocument !== document ||
        props.active === false || readerRoot.closest('[hidden], [inert]')) return false;
    const message = app.openEmail();
    if (!message || preparing() || !props.onCompose || isDraftMessage(message, app.mailboxes()) ||
        !mailFeature(mode === 'forward' ? 'allowForward' : 'allowReply')) return false;
    // A roving cursor can leave a different message open in the preview.
    // Once the list is covered, browsers may still report its old row as focused.
    const row = document.activeElement?.closest<HTMLElement>('.list__row[data-email-id]');
    if (row && !row.closest('[hidden], [inert]') && row.dataset['emailId'] !== message.id) return false;
    void startReply(mode);
    return true;
  }

  useActions({
    replyAll: () => replyShortcut('reply-all'),
    forward: () => replyShortcut('forward'),
    reply: () => replyShortcut('reply'),
  });

  /** Save the rule that mutes a mailing list: matched by List-Id, marks read and archives. */
  async function muteList(listId: string): Promise<boolean> {
    const acct = app.accountId();
    if (acct === null) return false;
    try {
      await createRulesSlice({ client: createClient(), showToast: app.showToast }, () => acct).saveRule(mutedListRule(listId));
      return true;
    } catch {
      return false;
    }
  }

  async function onSenderControl(req: SenderControlRequest): Promise<SenderControlResult> {
    const acct = app.accountId();
    const id = emailId();
    if (acct === null || id === null) return defaultSenderControl(req);
    try {
      return await dispatchSenderControl(acct, id, req);
    } catch {
      return { updated: false };
    }
  }

  // ── Remote-content (image-grant) bar (t16 §S8/S9) ──────────────────────────
  // What the sanitizer blocked in the CURRENT body (derived from the sanitized
  // string, no round-trip). Only meaningful in the full-sanitized mode — in the
  // no-media / plain-text modes images are stripped regardless of any grant, so
  // the bar is hidden there rather than offering an action that can't take effect.
  const blockedReport = createMemo(() => { const report = currentBody()?.originalReport??analyzeBlockedContent(currentBody()?.sanitized ?? app.sanitizedHtml()); return { ...report, trackerCount: renderPolicy().trackers ? report.trackerCount : 0 }; });
  /** What the sanitized-HTML badge shows, or null when the setting or the message leaves it out. */
  const sanitizedBadge = (): { state: 'blocked' | 'sanitized' | 'clean'; report: { blockedCount: number; trackerCount: number; hostCount: number }; action: { icon: 'eye' | 'shield'; label: string; disabled: boolean; onClick: () => void } | undefined } | null => {
    const body = currentBody();
    if (body === undefined || body.original) return null;
    const state = body.blocked ? (body.restored ? 'sanitized' : 'blocked') : 'clean';
    if (!badgeVisible('sanitized', state !== 'clean')) return null;
    if (state === 'clean' && (body.html ?? '') === '') return null;
    const report = blockedReport();
    const canToggle = body.blocked && unsafeHtmlMode() === 'ask' && maxsec.effectiveMode(sender()) !== 'plain-text';
    return { state, report: { blockedCount: report.blockedCount, trackerCount: report.trackerCount, hostCount: report.blockedHosts.length }, action: canToggle ? { icon: body.restored ? 'shield' : 'eye', label: t(body.restored ? 'privacy-body-hide-sanitized' : 'privacy-body-show-sanitized'), disabled: readerBody.loading, onClick: () => setHtmlConsent(body.restored ? null : htmlConsentScope()) } : undefined };
  };
  const fullMode = (): boolean => maxsec.effectiveMode(sender()) === 'full-sanitized';

  // Only once the policy is known (t93): before it, bannerMode() is the blocked
  // fallback, and the bar flashed "blocked by your privacy settings" in proxy mode.
  const showRemoteBar = (): boolean =>
    bodyAllowsContent() && fullMode() && resourceValue(privacy) !== undefined && (hasBlockedContent(blockedReport()) || activeGrant() !== null);
  /** The notice stack appears with the body (t110), never before it settles. */
  const noticesReady = (): boolean =>
    bodySrcdoc() !== null || showDecrypt() || !(app.readLoading() || readerBody.loading || privacy.loading || grants.loading);
  /** The stack's nodes (attachments bar, notices) are created with the first settled message and kept: a later message only hides it until its body is ready (no bar above a shown body), it is not rebuilt. */
  const stackMounted = createMemo<boolean>((mounted) => chromeEmail() === null ? false : mounted || noticesReady(), false);
  const anyLoading = (): boolean => app.readLoading() || readerBody.loading || privacy.loading || grants.loading;
  const bodyReady = (): boolean => bodySrcdoc() !== null;
  const contentPresented=():boolean=>showDecrypt()||frameFailed()||bodyReady()&&bodyPresented()===presentationScope();
  createEffect(()=>{if(contentPresented())setLoadingIndicatorShown(false);});
  createEffect(()=>{
    const timing=props.view ? props.view.readTiming?.() : app.readTiming?.();
    if(!timing||props.active===false||showDecrypt()||frameFailed()||!bodyReady()||bodyPresented()!==presentationScope())return;
    timing.presented();
    // The preview has no signed sources. Measure images from the final frame.
    const progress=currentImageProgress();
    if(!readerBody.loading&&!currentBody()?.provisional&&progress)timing.images(progress);
  });
  /** The body frame is created once and re-used: the document it was last given stays (hidden, `suspended`) while the next message loads. */
  const frameHtml = createMemo<string | null>((previous) => bodyReady() ? bodySrcdoc() : chromeEmail() !== null ? previous : null, null);
  const frameKey = createMemo<string | undefined>((previous) => bodyReady() ? receiptDocumentKey() : previous);
  const offlinePlain = () => renderedPlainText() !== null && Object.keys(plainFont()).length > 0;
  const offlineFontStyle = () => {
    const appearance = readerAppearance();
    return {
      'font-size': `${appearance.fontSize}px`,
      'line-height': String(appearance.lineHeight),
      'max-width': appearance.contentWidth === 'comfortable' ? '76ch' : appearance.contentWidth === 'wide' ? '110ch' : 'none',
      ...fontCss(plainFont()),
    };
  };
  createEffect(() => {
    if ((!app.online() || !browserOnline()) && offlinePlain() && !showDecrypt() && bodyReady()) setBodyPresented(presentationScope());
  });

  async function reloadOpenMessage(): Promise<void> {
    const id = emailId();
    if (id !== null) await app.openMessage(id);
  }

  // The grant is the user's action; reloading the body afterwards is not. A
  // failed reload must not be reported as "could not update remote image
  // permissions" (the grant was saved), so it is caught on its own (t82).
  async function onRemoteGrant(scope: GrantScope, options?: MutationOptions): Promise<void> {
    const acct = app.accountId();
    if (acct === null) return;
    // An explicit Show images supersedes an earlier "Cancel loading" for this message.
    clearImagesCancelled();
    await remoteImages.grant(acct, scope, options);
    if(app.accountId()===acct)app.showToast('success',t('privacy-feedback-images-on'));
    void refetchGrants();
    // Re-fetch + re-sanitize so the now-permitted images load through the proxy.
    await reloadOpenMessage().catch(() => undefined);
  }

  async function onRemoteRevoke(scope: GrantScope, options?: MutationOptions): Promise<void> {
    const acct = app.accountId();
    if (acct === null) return;
    clearImagesCancelled();
    await remoteImages.revoke(acct, scope, options);
    if(app.accountId()===acct)app.showToast('success',t('privacy-feedback-images-off'));
    void refetchGrants();
    await reloadOpenMessage().catch(() => undefined);
  }

  // Loading-images toast + the one stats read per displayed body (t55). Only the
  // reader on screen reads or toasts; a message switch drops both.
  const bodyLoadIds = new WeakMap<object, string>(); let bodyLoadSeq = 0;
  function clearImagesCancelled(): void {
    const id = emailId();
    if (!id) return;
    setImagesCancelled(cur => { if (!cur.has(id)) return cur; const next = new Set(cur); next.delete(id); return next; });
  }
  async function loadImagesAgain(): Promise<void> { clearImagesCancelled(); }
  const bodyLoadId = (body: object): string => { let id = bodyLoadIds.get(body); if (id === undefined) { id = String(++bodyLoadSeq); bodyLoadIds.set(body, id); } return id; };
  async function retryFailedImages(references?:readonly string[]):Promise<void> {
    const body=currentBody(),account=app.accountId();if(!body||(body.blocked&&!body.restored&&!body.original)||!account||props.active===false||!fullMode())return;
    const allowed=()=>props.active!==false&&fullMode()&&(body.policy.mode==='proxy'||(body.policy.mode==='ask'&&activeGrant()!==null));
    if(!allowed())return;
    if(references===undefined){await reloadOpenMessage();return;}
    const ids=new Set(references);const failed=body.imageSources.filter(image=>image.ref&&ids.has(image.ref));
    if(!failed.length)return;
    const signed=await signContent(body.emailId,{urls:failed.map(image=>image.url)},account,{retry:true});
    if(currentBody()!==body||app.accountId()!==account||emailId()!==body.emailId||!allowed())return;
    const replace=body.original?(await import('../viewers/originalHtml.ts')).replaceOriginalImages:replaceFailedImages;
    if(currentBody()!==body||app.accountId()!==account||emailId()!==body.emailId||!allowed())return;
    const {html,imageSources}=replace(body.html,body.imageSources,references,signed.images,remoteServerBase());
    mutateReaderBody({...body,html,imageSources});
  }
  const remoteLoad = createRemoteImageLoad({
    source: () => {
      if (pendingBody()) return null;
      const body = currentBody(); const account = app.accountId();
      if (props.active === false || !body || (body.blocked&&!body.restored&&!body.original) || account === null || !fullMode()) return null;
      const p = body.policy;
      return { scope: `${account}:${body.emailId}`, emailId: body.emailId, load: bodyLoadId(body), total: body.images, stats: (p.mode === 'proxy' || (p.mode === 'ask' && activeGrant() !== null)) };
    },
    displayed: bodyDisplays,
    progress: currentImageProgress,
    loadBudgetMs:()=>policy().imageLoadBudgetMs,
    retryAttempts:()=>policy().imageRetryAttempts,
    retryDelayMs:()=>policy().imageRetryDelayMs,
    toastEnabled: () => effectiveSettings()['privacy.remoteImagesToast']?.value !== false,
    retry: retryFailedImages,
    cancelLoad: () => {
      // Removing signed sources cancels the frame’s pending image requests.
      const id = emailId();
      if (id) setImagesCancelled(cur => new Set(cur).add(id));
    },
    loadAgain: () => { void loadImagesAgain(); },
  });
  // The banner keeps the last known mode while the policy refetches, so it does
  // not flash "blocked by your privacy settings" (presentation only: the body
  // still renders under `policy()`).
  // Never `privacy.latest` before the first value: that suspends the mailbox
  // shell, and every open message frame reloads (t60).
  const bannerMode = () => (resourceValue(privacy) ?? policy()).mode;
  // t59: body zoom shortcuts and Ctrl/Cmd + wheel, only while focus is in this reader.

  let readerRoot: HTMLElement | undefined;
  let selectBody:(()=>void)|undefined;
  onMount(()=>onCleanup(registerMailSelectAllTarget({kind:'reader',element:()=>readerRoot,available:()=>props.active!==false&&contentPresented()&&!switching()&&!showDecrypt()&&app.online()&&browserOnline()&&frameReady(),run:()=>{selectBody?.();}})));
  useReaderZoom({ root: () => readerRoot, active: () => props.active !== false });
  const scrollChrome = createMobileScrollChrome({
    root: () => readerRoot,
    selector: '.reader',
    parentViewport: '.workspace-pane',
    active: () => props.active !== false,
    scope: receiptDocumentKey,
    onDirection: down => { if (scrollHeader()) setHeaderState(down ? 'scroll-collapsed' : 'expanded'); },
    onFit: () => { if (headerState() === 'scroll-collapsed') setHeaderState('expanded'); },
  });
  function toggleHeader() {
    const show = headerCollapsed();
    if (show && scrollChrome.hidden()) scrollChrome.reveal();
    setHeaderState(show ? 'expanded' : 'collapsed');
  }

  return (
    <section
      ref={readerRoot}
      class={`reader ${motion.surface}`}
      data-mw-entering={entering()}
      classList={{ 'reader--open': chromeEmail() !== null, 'reader--scroll-header':scrollHeader()&&scrollChrome.engaged(),
        'reader--scroll-compact':scrollHeader()&&scrollChrome.hidden()&&headerCollapsed() }}
      data-scroll-hide-attachments={scrollChrome.hidden()&&settings()['reader.scrollHideAttachments']?.value!==false?'':undefined}
      data-scroll-hide-images={scrollChrome.hidden()&&settings()['reader.scrollHideRemoteImages']?.value!==false?'':undefined}
      data-scroll-hide-links={scrollChrome.hidden()&&settings()['reader.scrollHideLinkedFiles']?.value!==false?'':undefined}
      data-switching={switching() ? '' : undefined}
      data-testid={switching()&&frameHtml()===null?'reader-pending':undefined}
      aria-busy={switching()||anyLoading() ? 'true' : undefined}
      aria-label={t('mail-reader-label')}
    >
      <Show when={chromeEmail()} fallback={<Show when={app.readLoading()} fallback={<p class="reader__empty">{t('mail-reader-empty')}</p>}>{messageLoading()}</Show>}>
        {(email) => (
          <>
            <Show when={props.view}>{(view) => <RemoteChangeNotice view={view()} />}</Show>
            <header class="reader__header" inert={switching()}>
              <ReaderSubject headingRef={element => { subjectHeading = element; }} subject={(switching() ? pendingEntry()?.subject : undefined) ?? email().subject ?? rawT(switching()?'mail-reader-loading':'mail-no-subject')}>
                <Show when={headerToggle()}><button type="button" class={`btn btn--ghost reader__header-toggle ${a11y.focusable}`} aria-label={t(headerCollapsed()?'reader-header-show':'reader-header-hide')} title={t(headerCollapsed()?'reader-header-show':'reader-header-hide')} aria-expanded={!headerCollapsed()} aria-controls={headerDetailsId} onClick={toggleHeader}><Icon name={headerCollapsed()?'chevronDown':'chevronUp'}/></button></Show>
              </ReaderSubject>
              <div id={headerDetailsId} ref={headerDetails} hidden={headerCollapsed()} data-testid="reader-header-details"
                onFocusIn={()=>setHeaderFocused(true)} onFocusOut={event=>setHeaderFocused(!!event.relatedTarget && 'nodeType' in event.relatedTarget && event.currentTarget.contains(event.relatedTarget as Node))}>
              <div class="reader__meta">
                <div class="reader__address-group">
                  <div class="reader__address-line"><span class="reader__address-label">{t('mail-compose-from')}</span><SenderBrandMark address={email().from?.[0]?.email} auth={verdict()?.auth??email().mailwomanAuth}/><ContactAddresses addresses={email().from} onOpen={addressCard.open}/></div>
                <details class="reader__addresses reader__address-disclosure" open={!narrow()}>
                  <summary title={t('contacts-address-recipients')} aria-label={t('contacts-address-recipients')}><Icon name="chevron"/></summary>
                  <div class="reader__address-details">
                    <div class="reader__address-line"><span class="reader__address-label">{t('mail-compose-to')}</span><ContactAddresses addresses={email().to} onOpen={addressCard.open}/></div>
                    <Show when={(email().cc ?? []).length > 0}>
                      <div class="reader__address-line"><span class="reader__address-label">{t('mail-compose-cc')}</span><ContactAddresses addresses={email().cc} onOpen={addressCard.open}/></div>
                    </Show>
                    <Show when={(email().bcc ?? []).length > 0}><div class="reader__address-line"><span class="reader__address-label">{t('mail-compose-bcc')}</span><ContactAddresses addresses={email().bcc} onOpen={addressCard.open}/></div></Show>
                  </div>
                </details>
                </div>
              </div>
              <div class="reader__metadata-line" data-badge-density={badgeDensity()} data-badge-labels={badgeLabels()}>
              <Show when={!!email().receivedAt&&badgeVisible('dates',!!email().sentAt&&email().sentAt!==email().receivedAt)}><MessageTimes sent={email().sentAt} received={email().receivedAt}/></Show>
              <Show when={badgeVisible('importance',priorityOf(email())!=='normal')}><BadgeContextMenu badge="importance"><PriorityMark priority={priorityOf(email())} badge/></BadgeContextMenu></Show>
              <Show when={email().followUpAt&&badgeVisible('follow-up',true)}><BadgeContextMenu badge="follow-up"><span class="mw-badge"><Icon name="flag"/>{t('mail-flag')}: {formatDateTime(email().followUpAt!)}</span></BadgeContextMenu></Show>
              <Show when={email().keywords?.['mw-followup-completed']===true&&badgeVisible('follow-up',true)}><BadgeContextMenu badge="follow-up"><span class="mw-badge" data-testid="reader-followup-finished"><Icon name="check"/>{t('mail-follow-up-finished')}</span></BadgeContextMenu></Show>
              <Show when={email().snoozedUntil&&badgeVisible('snooze',true)}><BadgeContextMenu badge="snooze"><span class="mw-badge"><Icon name="clock"/>{t('mail-snooze')}: {formatDateTime(email().snoozedUntil!)}</span></BadgeContextMenu></Show>
              <Show when={folderNames().length>0&&badgeVisible('folder',folderNotable())}><BadgeContextMenu badge="folder"><FolderBadge names={folderNames()} role={folderRole()} onGo={goToFolder}/></BadgeContextMenu></Show>
              {/* Security chip → expandable panel: server verdict merged
                  with the client decrypt/verify result. */}
              <Show when={!verdict()&&serverVerdict.loading&&classificationBadgeMode('auth',sentMessage())!=='never'}><span class="mw-badge mw-badge--skeleton" data-testid="reader-auth-skeleton" aria-hidden="true"/></Show>
              <Show when={classificationBadgeVisible('auth',sentMessage(),authNotable())?verdict():null}>
                {(v) => {
                  const tid = threadId();
                  return (
                    <BadgeContextMenu badge="auth" sent={sentMessage()}><SecurityPanel
                      inline
                      hideAuth={!mailFeature('showAuthStatus')}
                      verdict={v()}
                      senderAddress={sender()}
                      {...(tid !== undefined ? { threadId: tid } : {})}
                      onSenderControl={onSenderControl}
                    /></BadgeContextMenu>
                  );
                }}
              </Show>
              <Show when={isDraftMessage(email(),app.mailboxes())}>
                <Show when={props.onEditDraft} fallback={<span class="mw-badge" role="img" aria-label={t('mail-draft-notice')} title={t('mail-draft-notice')} data-testid="reader-draft-notice"><Icon name="compose"/><span class="mw-badge__label">{t('mail-draft-notice')}</span></span>}>
                  <span class="mw-badge mw-badge--group" role="group" aria-label={t('mail-draft-notice')} data-testid="reader-draft-notice">
                    <button type="button" class="mw-badge__part" data-testid="reader-draft-notice-edit" aria-label={t('mail-draft-continue')} title={t('mail-draft-continue')} onClick={()=>props.onEditDraft?.(email().id)}><Icon name="compose"/><span class="mw-badge__label">{t('mail-draft-notice')}</span></button>
                    <Show when={props.onDeleteDraft}>
                      <button type="button" class="mw-badge__part mw-badge__part--action" data-testid="reader-draft-notice-delete" aria-label={t('mail-draft-delete')} title={t('mail-draft-delete')} onClick={()=>props.onDeleteDraft?.(email().id)}><Icon name="delete"/></button>
                    </Show>
                  </span>
                </Show>
              </Show>
              <Show when={email().keywords?.['$answered']===true}>
                <button type="button" class="mw-badge" aria-haspopup="dialog" aria-label={t('mail-show-related-replies')} title={t('mail-show-related-replies')} data-testid="reader-answered" onClick={()=>void relatedMessages.open('replies')}>
                  <Icon name="reply"/><span class="mw-badge__label">{t('mail-answered')}</span>
                </button>
              </Show>
              <Show when={email().keywords?.['$forwarded']===true}>
                <button type="button" class="mw-badge" aria-haspopup="dialog" aria-label={t('mail-show-related-forwards')} title={t('mail-show-related-forwards')} data-testid="reader-forwarded" onClick={()=>void relatedMessages.open('forwards')}>
                  <Icon name="forward"/><span class="mw-badge__label">{t('mail-forwarded')}</span>
                </button>
              </Show>
              <Show when={email().blobId && app.downloadUrl() && app.accountId()}><SpamScore sent={sentMessage()} menu={(chips)=><BadgeContextMenu badge="spam" sent={sentMessage()}>{chips}</BadgeContextMenu>} url={buildDownloadUrl(app.downloadUrl()!, {accountId:app.accountId()!,blobId:email().blobId!,name:'message.eml',mime:'message/rfc822'})} onHeaders={collectListHeaders}/></Show>
              <Show when={app.accountId()&&email().id}><MailingListBadge headers={currentListHeaders()} accountId={app.accountId()} sender={sender()} receivedAt={email().receivedAt} stats={listStats()} listCount={id=>listMessageCount(jmapClient,app.accountId()!,id)} onSearchSender={()=>app.searchMessages(serializeQuery(setField(EMPTY_QUERY,'from',sender())))} onMuteList={muteList} {...(props.onCompose?{onCompose:props.onCompose}:{})} onCleanup={()=>setCleanupOpen(true)} onSenderControl={async action=>(await onSenderControl({action,address:sender()})).updated} {...(props.onOpenSettings?{onOpenRules:()=>props.onOpenSettings?.('rules')}:{})}/></Show>
              <Show when={sanitizedBadge()}>{badge=><BadgeContextMenu badge="sanitized"><SanitizedBadge state={badge().state} report={badge().report} action={badge().action}/></BadgeContextMenu>}</Show>
              <HeaderFactsBadges email={email()} messageId={email().messageId?.[0] ?? undefined} supersededLookup={id=>isSuperseded(jmapClient,app.accountId()!,id)}/>
              <Show when={badgeVisible('receipts',true)&&props.active !== false && app.accountId() && sentMessage() ? JSON.stringify([app.accountId(), email().id, policy().inlineParts]) : undefined} keyed>
                {(_scope: string) => <SentReceiptBadge accountId={app.accountId()!} emailId={email().id}
                  engine={policy().inlineParts === true} downloadUrl={app.downloadUrl()}/>}
              </Show>
              </div>
              </div>
              <Show when={app.accountId()&&policy().inlineParts===true}><ReadReceipt accountId={app.accountId()!} emailId={email().id} active={props.active!==false} fullView={props.view!==undefined} displayed={receiptDisplayed()?.key===receiptDocumentKey()&&receiptDisplayed()?.html===bodySrcdoc()&&!showDecrypt()}/></Show>

              {/* One action row (t57): reply group, View conversation (threads of more
                  than one message), Review links (with its count), the message
                  actions and the max-security switch; what does not fit folds into More. */}
              <div data-reader-actions><ReaderToolbar onAttachmentTable={attachmentTable()} {...(readerRibbonMode()&&effectiveSettings()['mail.quickReply']?.value === true && props.onCompose && mailFeature('allowReply') && !activeQuickReply() && !isDraftMessage(email(),app.mailboxes())?{onQuickReply:()=>void startReply('reply',true)}:{})} email={email()} colors={{get value(){return colorChoice();},get setting(){return colorSetting();},get locked(){return colorLocked();},onChange:(choice)=>setMessageColorOverride(colorKey(),choice),onMakeDefault:(choice)=>void makeColorDefault(choice)}} {...(props.onOpenReplyDraft?{onOpenReplyDraft:props.onOpenReplyDraft}:{})} {...(props.onEditDraft?{onEditDraft:props.onEditDraft}:{})} headersUrl={messageHeaderUrl()} headersScope={receiptDocumentKey()} {...(translationAvailable()?{onTranslate:()=>setTranslationScope(receiptDocumentKey())}:{})} onReply={(mode) => void startReply(mode)} preparing={preparing()||!linkAccountCurrent()} onPrint={() => printMessage(email(), displayedContent(email()).source)} active={props.active!==false} links={reviewedBody()?.links??[]} linksTruncated={reviewedBody()?.truncated??false} linkScope={receiptDocumentKey()} {...(props.onCompose?{onCompose:props.onCompose}:{})} security={{get value(){return maxsec.effectiveMode(sender());},get floor(){return maxsec.adminFloor();},onChange:(m)=>maxsec.setSenderMode(sender(),m)}} /></div>{colorConfirm.Dialog()}
              <Show when={translationCurrent() ? translationScope() : undefined} keyed>
                {scope => <Suspense><MessageTranslation source={translationSource} current={()=>translationCurrent()&&translationScope()===scope} service={app.assist.service}
                  onDisclosure={disclosure=>app.assist.recordDisclosure('assistant',disclosure)} onClose={()=>setTranslationScope(undefined)}/></Suspense>}
              </Show>
              <Show when={cleanupOpen()}><SweepDialog fromEmail={sender()} onClose={()=>setCleanupOpen(false)}/></Show>
              <Show when={!readerRibbonMode()&&effectiveSettings()['mail.quickReply']?.value === true && props.onCompose && mailFeature('allowReply') && !activeQuickReply() && !isDraftMessage(email(),app.mailboxes())}><button type="button" class="btn btn--ghost" disabled={preparing()} title={t('mail-quick-reply-help')} onClick={() => void startReply('reply', true)}><Icon name="reply"/>{t('mail-quick-reply')}</button></Show>
              <Show when={activeQuickReply()} keyed>{reply=>
                <div class="reader__quick-reply" data-testid="reader-quick-reply">
                  <Suspense fallback={<p role="status">{t('common-loading')}</p>}>
                    <InlineCompose embedded active={props.active!==false} initial={reply.initial} onClose={()=>setQuickReply(undefined)}/>
                  </Suspense>
                </div>
              }</Show>
              {relatedMessages.dialog()}
              <ReaderReplyState drafts={replyDrafts().get(email().id)} onOpen={props.onOpenReplyDraft}/>
              <Show when={!switching()}><AutoTagSection email={email()} /></Show>
            </header>
            <Show when={app.accountId()&&badgeVisible('delivery',true)}><DeliveryStatus accountId={app.accountId()!} emailId={email().id} enabled={policy().inlineParts === true} proxyUrl={privacy.state === 'ready' && policy().inlineParts !== true && email().blobId && app.downloadUrl() ? buildDownloadUrl(app.downloadUrl()!, {accountId:app.accountId()!,blobId:email().blobId!,name:'message.eml',mime:'message/rfc822'}) : undefined}/></Show>
            <div class="reader__content" aria-busy={!contentPresented()}>
              <Show when={!contentPresented()}><div class="reader__loading-overlay" data-testid="reader-content-loading"><MessageLoading variant={String(settings()['reader.loading']?.value??'skeleton')} delayMs={Number(settings()['reader.loadingDelayMs']?.value??150)} message={t('mail-reader-loading')} active={!bodyReady()||!frameReady()||loadingIndicatorShown()} onVisible={()=>setLoadingIndicatorShown(true)}/></div></Show>
              <div class="reader__content-stage" style={{visibility:contentPresented()?'visible':'hidden'}} inert={!contentPresented()}>
            {/* The reader notice bars (t110, ReaderNoticeBar.tsx), in one stack and a
                fixed order: remote images, linked files, attachments
                (last, so its expanded thumbnails sit right above the body). The
                stack and the body appear together, once the body is ready and the
                list headers have settled (or 0.5 s have passed), so no bar pushes
                the body down after it is shown. */}
            <Show when={stackMounted()}>
              <div class={noticeCss.stack} data-testid="reader-notice-stack" style={noticesReady() ? undefined : {display:'none'}}>
                <Show when={receiptDocumentKey()} keyed>
                  <AttachmentWarningBar parts={(email() as {attachments?:AttachmentPart[]}).attachments??[]}/>
                </Show>
                <MessagePrivacyBar images={showRemoteBar()?{
                  emailId:email().id,sender:sender(),report:blockedReport(),activeGrant:activeGrant(),mode:bannerMode(),
                  decodedTrackers:remoteLoad.trackers(),imageFailures:remoteLoad.failures(),imageProgress:currentImageProgress(),
                  trackerOverrideAllowed:policy().trackerOverrideAllowed===true&&!(policy().locked.trackers&&policy().trackers),trackersAllowed:trackersAllowed(),
                  trackingProtection:renderPolicy().trackers,
                  onRetryImages:remoteLoad.retry,onGrant:onRemoteGrant,onRevoke:onRemoteRevoke,
                  ...(bodyAllowsContent()&&imageSourceHosts().length>0?{onManageHosts:()=>setHostsOpen(open=>!open)}:{}),
                  ...(props.onOpenSettings?{onOpenPrivacySettings:()=>props.onOpenSettings?.('privacy')}:{})
                }:undefined} links={bodyAllowsContent()&&(reviewedBody()?.links.length??0)>0?{
                  linksReady:linksReady(),linksEnabled:linksEnabled(),onToggleLinks:toggleLinks,senderTrusted:senderLinksTrusted(),
                  senderTrustEditable:senderTrustEditable(),senderTrustPending:senderTrustPending(),onTrustSender:()=>setSenderLinkTrust(true),
                  onRevokeSender:()=>setSenderLinkTrust(false),emailId:email().id,scope:linkConsentScope(),urls:currentBody()?.refs.files??[],links:currentBody()?.refs.links??[]
                  ,domainTrusted:domainLinksTrusted(),domainTrustEditable:domainTrustEditable(),onTrustDomain:()=>setSenderLinkTrust(true,true),onRevokeDomain:()=>setSenderLinkTrust(false,true)
                }:undefined}/>
                <Show when={hostsOpen()&&showRemoteBar()}><ImageHostRules hosts={imageSourceHosts()} lists={hostLists()} disabled={!settingsConfirmed()||!!(settings()['images.trustedHosts']?.locked||settings()['images.blockedHosts']?.locked)} onChange={setImageHostRule}/></Show>
                <Show when={settings()['reader.attachmentsAtEnd']?.value !== true}><AttachmentsPane active={props.active!==false} registerTable={registerTable} email={email()} encrypted={showDecrypt()} inlineCount={currentBody()?.refs.cids.filter(cid => !!currentBody()?.cidParts[cid]).length ?? 0} {...(props.onOpenAttachment ? {onOpenAttachment:props.onOpenAttachment} : {})} {...(props.onForwardAttachment?{onForwardAttachment:props.onForwardAttachment}:{})} /></Show>
              </div>
            </Show>
            <Show when={hasCalendarPart(email()) && app.accountId()}>{(accountId) => (
              <InviteCard accountId={accountId()} emailId={email().id} />
            )}</Show>
            <RemoteImageDownloads emailId={email().id} scope={`${app.accountId()}:${email().id}`} urls={policy().remoteImageDownloads===true && armor()===null && decryptedHtml()===null && decryptedText()===null ? currentBody()?.refs.urls??[] : []}/>
            <Show when={originalAllowed()}><ReaderNoticeBar label={t('privacy-original-html')} testid="reader-original-html" state={currentBody()?.original?'original':'sanitized'} tone={currentBody()?.original?'warning':'neutral'} icon="eye" tooltip={t('privacy-original-html-help')} actions={<NoticeButton icon="eye" label={t(originalSelected()?'privacy-original-html-hide':'privacy-original-html-show')} disabled={readerBody.loading||props.active===false} onClick={()=>{if(originalAllowed()&&props.active!==false)setOriginalConsent(originalSelected()?null:originalScope());}}/>}>{t(currentBody()?.original?'privacy-original-html-active':'privacy-original-html-offer')}</ReaderNoticeBar></Show>
            <Show when={currentBody()?.failed}><AsyncError message={t('privacy-content-failed')} onRetry={()=>void retryReaderBody()}/></Show>
            <Show when={automaticTranslationScope()} keyed>
              {scope => <Suspense><AutomaticMessageTranslation source={translationSource}
                current={()=>automaticTranslationScope()===scope} service={app.assist.service}
                onDisclosure={disclosure=>app.assist.recordDisclosure('assistant',disclosure)}/></Suspense>}
            </Show>
            <Show
              when={showDecrypt()}
              fallback={<>
                  {/*
                    Security-critical (SPEC §7.2): the message body renders in a
                    sandboxed iframe whose sandbox attribute intentionally omits
                    allow-scripts AND allow-same-origin, so even if the sanitizer
                    missed something, only the fixed hash-authorized address
                    handler runs; the opaque frame cannot access its parent.
                  */}
                  <Show when={app.online()&&browserOnline()} fallback={<ReaderZoomBox>
                    <Show when={offlinePlain()} fallback={<iframe class="reader__frame" data-testid="reader-offline-frame" title={t('mail-message-body')} sandbox="" referrerPolicy="no-referrer" onLoad={()=>{if(bodyReady())setBodyPresented(presentationScope());}} srcdoc={bodyFrameDoc('sanitized-no-media',{html:frameHtml()??''},frameOptions())}/>}>
                      {/* Plain text is inserted as a text node because the shell CSP blocks styles in direct offline srcdoc. */}
                      <div class={offlinePlainBody} role="region" aria-label={t('mail-message-body')} data-color-mode={readerAppearance().colorMode}
                        onScroll={event=>scrollChrome.observe(event.currentTarget.scrollTop,event.currentTarget.scrollHeight-event.currentTarget.clientHeight)}>
                        <pre class={offlinePlainText} style={offlineFontStyle()}>{displayText(renderedPlainText())}</pre>
                      </div>
                    </Show>
                  </ReaderZoomBox>}>
                    <DirectReaderFrame selectAllEnabled={mailSelectAllPolicy().mode!=='native'} selectBodyRef={select=>{selectBody=select;}} onSelectAllRequest={()=>requestMailSelectAll(readerRoot)} onReadyChange={ready=>{setFrameReady(ready);setFrameFailed(false);}} onFailed={()=>setFrameFailed(true)} imageRetryAttempts={policy().imageRetryAttempts} imageRetryDelayMs={policy().imageRetryDelayMs} onScroll={scrollChrome.observe} linksEnabled={linksEnabled()} suspended={!bodyReady()} html={frameHtml() ?? ''} bundledPlainFont={renderedPlainText()!==null && plainFont().family === NOTO_SANS_LIGHT_STACK} title={t('mail-message-body')} documentKey={frameKey()} loadingFallback={<span aria-hidden="true"/>} onDisplayed={receiptDidDisplay} onAddressContext={addressContext} onImageProgress={progress=>setImageProgress({scope:htmlRenderScope(),key:receiptDocumentKey(),html:bodySrcdoc(),progress})}/>
                  </Show>
              </>}
            >
              <DecryptPanel
                armor={armor() ?? ''}
                emailId={email().id}
                senderAddress={sender()}
                onDecrypted={(content, signature, decryptedId, decryptedAccount) => {
                  if (emailId() !== decryptedId || app.accountId() !== decryptedAccount) return;
                  if (content.html !== undefined) {setDecryptedSafeHtml(content.sanitizedHtmlAlternative??null);setDecryptedHtml(content.html);}
                  else setDecryptedText(content.text ?? '');
                  setClientSig(signature);
                }}
              />
            </Show>
            <Show when={settings()['reader.attachmentsAtEnd']?.value === true && stackMounted()}><div style={{display: noticesReady() ? 'contents' : 'none'}}><AttachmentsPane active={props.active!==false} registerTable={registerTable} email={email()} encrypted={showDecrypt()} inlineCount={currentBody()?.refs.cids.filter(cid => !!currentBody()?.cidParts[cid]).length ?? 0} {...(props.onOpenAttachment ? {onOpenAttachment:props.onOpenAttachment} : {})} {...(props.onForwardAttachment?{onForwardAttachment:props.onForwardAttachment}:{})} /></div></Show>
              </div>
            </div>
          </>
        )}
      </Show>
      {addressCard.card()}
      {addressMenu.menu()}
    </section>
  );
}
