import {relatedRecipients} from '../modules/contacts/relatedRecipients.ts';
import {createSentRecipients,recipientAutocompleteEnabled,sentSuggestionsEnabled} from '../state/sentRecipients.ts';
import './compose/recipientDropdown.css';
import {createConfirm} from './confirm.tsx';
import {ApiError} from '../api/errors.ts';
import {attachPlainShortcuts} from './compose/shortcuts/plain.ts';
import {attachTypingFocusGestures,type TypingFocusGestures} from './compose/typingFocus.ts';
import {autoformatFamilies,bodyKeymap,composerKeymap} from './compose/shortcuts/features.ts';
import {composeKeys,createComposeShortcutHost,inModalSurface} from './compose/shortcuts/host.ts';
import {composeFeatureOn} from './compose/composeFeatures.ts';
import {autoPairsOn,continueListsOn,officeShortcutsOn} from './compose/editingPreferences.ts';
import {createTextareaContextMenu} from './compose/editorContextMenu.ts';
import {matchingNotices,validMessageNotices,appendNoticeHtml,type NoticeChoice} from './compose/messageNotices.ts';
import {notifyEvent} from '../realtime/notificationEvents.ts';
import {isOffline} from '../offline/runtime.ts';
import {registerDraftPreview,requestDraftPreview} from './compose/draftPreview.ts';
import {formatDateTime as regionalDateTime} from '../i18n/format.ts';
import {attachPlainMentions} from '../modules/mentions/plainMentions.ts';
import {toWithMention} from '../modules/mentions/mentions.ts';
import type {MentionSource} from '../modules/mentions/mentionSource.ts';
import {ccbccGroup,ccbccToggle} from './compose/composeHeader.css.ts';
import {swapQuote} from './compose/quoteRegion.ts';
import {ResponseTemplates} from './compose/ResponseTemplates.tsx';
import {assignedSignature,signatureVariants} from './compose/signatureVariants.ts';
import {SignatureGroup,type SignatureMenuGroup} from './compose/SignatureGroup.tsx';
import {createSignatureController} from './compose/signatureControl.ts';
import {applySignatureHtml,applySignaturePlain,ensureSignaturePlainSpacing,stripSignatureMarker,removeSignatureHtml,removeSignaturePlain,plainSignatureText,locate} from './compose/signatureRegion.ts';
import {draftBodyContent,draftPlainContent} from './compose/draftBodyContent.ts';
import {inertBody,htmlToText} from './compose/richtext.ts';
import {SignatureManager} from './compose/SignatureManager.tsx';
import {identityChange} from '../api/identityChanges.ts';
import type {Signature} from '../screens/Settings/types.ts';
import {registerLiveReplyDraft} from './compose/liveReplyDrafts.ts';
import {htmlMessageDocument, stripEditorMarkers} from './compose/htmlMessage.ts';
import {attachmentChecksumBlock,publicIdentityFile,liveIdentityKey,placeChecksumText,placeChecksumHtml,plainQuoteStart,htmlHasQuote} from './compose/outgoingExtras.ts';
import {checkRecipientNames} from './compose/recipientNames.ts';
import {EditorCounts} from './compose/EditorCounts.tsx';
import {InsertAccountItem} from './compose/InsertAccountItem.tsx';
import {InsertGroups,type InsertHost} from './compose/insert/InsertGroups.tsx';
import {ComposeDropZone,type DropHost} from './compose/insert/ComposeDropZone.tsx';
import type {LinkInitial} from './compose/insert/LinkDialog.tsx';
import type {LinkEdit} from './compose/insert/linkEdit.ts';
import {shapeAttrValue,type ShapeSpec} from './compose/insert/shapes.ts';
import {planFiles} from './compose/insert/dropPolicy.ts';
import {useComposeFeature} from './compose/composeFeatures.ts';
import {LayoutGroups} from './compose/layout/LayoutGroups.tsx';
import {applyLetterPolicy,joinLayout,splitLayout,type MessageLayout} from './compose/layout/messageLayout.ts';
import {COMPOSE_FONT_PROFILES,decodeFont,fontCss} from './compose/fontPreferences.ts';
import {writingBackground} from './compose/writingBackground.ts';
import {parseSentFolderPolicy,resolveSentFolder,writableFolders} from './compose/layout/sentFolder.ts';
import {MessageOptions} from './compose/layout/MessageOptions.tsx';
import {findSentMessages} from '../api/sentMessages.ts';
import {DEFAULT_GATES,buildHeaders,parseHeaderOptions,serializeHeaderOptions,type MessageHeaderOptions} from './compose/layout/messageHeaders.ts';
import {checkReplyTo,isReplyToShow,replyToForSend,replyToRowVisible,replyToToggleAvailable} from './compose/replyToModel.ts';
import {loadAttachmentPolicy,attachmentPolicyUrl,type AttachmentPolicy} from '../api/attachmentPolicy.ts';
import type {ResizePreset} from './compose/insert/imageResize.ts';
import {transportBase} from '../api/transport.ts';
import {apiFetch} from '../api/http.ts';
import {DraftsPopup} from './compose/DraftsPopup.tsx';
import {SendLaterMenu} from './compose/SendLaterMenu.tsx';
import {toLocalInput} from '../state/sendDelay.ts';
import {accountDraftApi,DraftSaveError,draftEditorState,localAccountDraft,type AccountDraftDocument,type DraftEditorState} from '../api/accountDrafts.ts';
import {DownloadDraftAction,draftDownloadAllowed} from './compose/DownloadDraftAction.tsx';
import {ImportDraftAction} from './compose/ImportDraftAction.tsx';
import {SaveAsCopyAction} from './compose/SaveAsCopyAction.tsx';
import {createComposeLanguage} from './compose/composeLanguage.ts';
import {DraftAttachmentOpen,type DraftAttachmentHandlers} from './compose/DraftAttachmentOpen.tsx';
import {createDraftAutosave,type DraftSaveStatus,type DraftSaveMode} from './compose/accountDraftAutosave.ts';
import {connectAccountDraftWatch} from './compose/replyDrafts.ts';
import {useRealtime} from '../realtime/context.ts';
import {toast} from './toast/toast.ts';
import {observePreferenceAccount,preferenceAccount, preferenceAccountIsCurrent} from '../api/accountPreferenceLifecycle.ts';
import { settings, settingsConfirmed, writeSetting } from '../api/settings.ts';
import { supportsDeliveryReceipts } from '../api/deliveryReceipts.ts';
import { externalRecipients } from './compose/recipientTrust.ts';
import { CHECK_KEYS, externalDomains, invalidRecipients, mentionsAttachment, planSend, resolvePolicy, type CheckId, type SendIssue } from './compose/sendChecks.ts';
import { isRecipientSeparator, type RecipientSeparator } from './compose/recipientChips.ts';
import { RecipientField as RecipientTokenField } from './compose/RecipientField.tsx';
import { createAddressContactCard } from './AddressContactCard.tsx';
import { Icon } from './Icon.tsx';
import { ComposeStatusBar } from './compose/ComposeStatusBar.tsx';
import { ComposeHeader } from './compose/ComposeHeader.tsx';
import { savedTime, type StatusItem } from './compose/statusBar.ts';
import { HEADER_COLLAPSE_DEFAULT, headerSummary, headerValid, isHeaderCollapseMode, type HeaderCollapseMode } from './compose/headerCollapse.ts';
import {
  createEffect,
  batch,
  on,
  createMemo,
  createSelector,
  createSignal,
  createUniqueId,
  lazy,
  For,
  Show,
  Suspense,
  onMount,
  onCleanup,
  untrack,
  type JSX,
} from 'solid-js';
import { useApp } from '../state/context.ts';
import { rawT, t, isolate, loadCatalog } from '../i18n/index.ts';
import { discardDetail } from './compose/discardDetail.ts';
import * as a11y from './mailA11y.css.ts';
import { AsyncBoundary } from './ErrorBoundary.tsx';
import type { EditorContext, RichTextApi } from './compose/RichTextEditor.tsx';
import {RibbonGroup,RibbonItem} from './bars/index.ts';
import {BodyModeGroup,EditorRibbon,createEditorRibbon,type BodyMode} from './compose/EditorRibbon.tsx';
import {AddressBookAction,ComposeLabels} from './compose/MessageRibbonControls.tsx';
import {composeLabelIds} from '../api/composeLabels.ts';
import {RibbonPopover} from './compose/ribbonParts.tsx';
import {
  RecallPanel,
  type ComposeSignature,
} from './compose/ComposerExtras.tsx';
import {
  draftPersistenceState,
  flushDrafts,
  listDrafts,
  saveDraft,
  deleteDraft,
  newDraftId,
  type StoredDraft,
} from './compose/drafts-store.ts';
import {readDraftPresentation,writeDraftPresentation,type DraftPresentationScope} from './compose/draftPresentation.ts';
import { SendOptions } from './compose/SendOptions.tsx';
import {
  embedSignatureImages,
  embeddedImageSources,
  inlineAttachments,
  inlineRefusal,
  newCid,
  referencedCids,
  storedImage,
  type InlineImage,
} from './compose/inlineImages.ts';
import { clientPolicy, loadClientPolicy } from '../api/policy.ts';
import { buildDownloadUrl, fetchObjectUrl } from '../viewers/attachments.ts';
import {blobUrlToDataUrl} from '../viewers/sandbox.ts';

// The rich-text editor pulls in ProseMirror (MIT, self-hosted). Loaded lazily so
// those libraries land in their own chunk and never inflate the login→inbox
// entry the size gate measures — the composer is user-triggered, so the small
// deferred load is invisible in practice. A plain textarea backs the Suspense
// fallback, so the Body field is usable (and its label present) before the
// chunk resolves.
const RichTextEditor = lazy(() => import('./compose/RichTextEditor.tsx'));
const ComposeShortcutsHelp = lazy(() => import('./compose/shortcuts/ComposeShortcutsHelp.tsx'));
const HtmlSourceEditor = lazy(() => import('./compose/HtmlSourceEditor.tsx'));
import {
  createContactAutocomplete,
  suggestionDisplay,
  recipientToken,
  replaceRecipientToken,
  type ContactSuggestion,
} from '../modules/contacts/autocomplete.ts';
import { ComposeCrypto, cryptoDraftSource, type ComposeCryptoState } from './compose-crypto.tsx';
import type { ComposeInitial } from './compose/reply.ts';
import { bareAddress, chooseReplyIdentity, defaultIdentity, findComposeIdentity, HEADER_LABELS, isReplyFromMode, parseHeaderPriority, virtualReplyAddress, type ReplyFromMode, type ReplyIdentityChoice } from './compose/replyIdentity.ts';
import { resolveSender } from '../api/senderResolution.ts';
import {
  assertSigningKeyOwner,
  clearSignBody,
  createJmapDlpScan,
  createJmapKeyLookup,
  type DlpScanFn,
  type KeyLookupFn,
  type SigningSession,
} from './compose/crypto-jmap.ts';
import { getCryptoWorker } from '../crypto/index.ts';
import { createConfiguredClient } from '../api/transport.ts';
import { isMailbox, parseRecipients, uploadBlob } from '../api/jmap.ts';
import { CAP_CORE } from '../api/jmap-types.ts';
// V7 last-mile mailbox integration (plan §2.7/§14, e14b). All ADDITIVE: each block
// is gated so a deployment with no directory / disabled Assist / no Nextcloud sees
// the exact same composer as before.
import { DirectorySearch, GroupExpand, type GalEntry } from '../modules/directory/index.ts';
import { ComposerTools, Dictation } from '../modules/assist/index.ts';
import { NextcloudAttach, ShareLinkComposer, type AttachedFile, type ShareLink } from '../modules/nextcloud/index.ts';
import { ConfirmDialog } from '../screens/Admin/shell/ConfirmDialog.tsx';
import { featureOn } from '../state/features.ts';
import { mailFeature, mailFeatureOffTitle } from '../state/mailFeatures.ts';
// i18n: the ids this file shows live in these catalogs, which load with it.
void loadCatalog('compose-insert'); void loadCatalog('response-templates'); void loadCatalog('compose-signature');

// Advertised in the session only by this server's own engine (mw-engine
// `session_json`), which is what turns `mailwomanRequestReadReceipt` into a
// `Disposition-Notification-To` header. A proxied JMAP server does not know the
// property, so the receipt option is not offered there.
const ENGINE_CAP = 'urn:mailwoman:security';

// The crypto/DLP JMAP surface (`CryptoKey/lookup`, `Dlp/scan`) is not on
// `AppState`; drive it over a dedicated client that hits the same session as the
// store's client (browser: same-origin cookie; native shell: configured base +
// bearer — plan §2.2/§2.5).
const jmapClient = createConfiguredClient();

// Compose (plan §1.5, §2.1): grown with an identity/signature picker (multiple
// from-addresses, server-pulled allowed-froms) and send-later. The core To /
// Subject / Body fields + the Send button keep their exact labels so the mock +
// engine e2e specs still drive it. e10 adds contacts recipient autocomplete to
// the To field — a surgical addition over e7's `createContactAutocomplete`.

/** A `datetime-local` value (local wall clock, minute precision) for the first
 *  whole minute after `now` — the earliest time Send later accepts. */
function nextLocalMinute(now: Date): string {
  const d = new Date(Math.floor(now.getTime() / 60_000) * 60_000 + 60_000);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

type RecipientField = 'to' | 'cc' | 'bcc';

/** The dialog heading for each way a composer can be opened. */
const TITLE_KEY = {
  new: 'mail-compose-title',
  reply: 'mail-compose-title-reply',
  'reply-all': 'mail-compose-title-reply-all',
  forward: 'mail-compose-title-forward',
} as const;

export function Compose(props: DraftAttachmentHandlers & {
  onClose: () => void;
  embedded?: boolean;
  active?: boolean;
  ribbonMount?: HTMLElement | undefined;
  ribbonLayout?: () => JSX.Element;
  onOpenSettings?: () => void;
  onTypingFocusChange?: (focused:boolean) => void;
  onImportDraft?: (draft:StoredDraft)=>void;
  /** Workspace metadata contains only this account-owned local draft ID. */
  resumeDraftId?: string;
  onDraftIdChange?: (id:string)=>void;
  onSubjectChange?: (subject:string)=>void;
  /** `handler(true)`: the user already chose to discard (a bulk tab close), so it does not ask. `dirty`: closing now would lose the message, asked without prompting. */
  registerBeforeClose?: (handler:(discard?:boolean)=>Promise<boolean>,dirty:()=>boolean)=>void;
  registerDraftDiscard?: (request:()=>void)=>void;
  onDraftDiscarded?: ()=>void;
  /** Reply / Reply all / Forward: what the composer starts with. Read once,
   *  when the composer mounts. */
  initial?: ComposeInitial;
}): JSX.Element {
  const app = useApp();
  const realtime = useRealtime();
  const [composerAuthority,setComposerAuthority]=createSignal(preferenceAccount());
  onCleanup(observePreferenceAccount(setComposerAuthority));
  function localDraftAuthority():string|undefined {const owner=composerAuthority();return owner?.id===app.accountId()?owner.storageAuthority:undefined;}
  const centralizedCommands=()=>Boolean(props.ribbonMount)||app.layout()==='ribbon';
  const composeId=createUniqueId();
  const initial = props.initial;
  const [expanded, setExpanded] = createSignal(false);
  const compact = () => initial?.compact === true && !expanded();
  const [to, setTo] = createSignal(initial?.to ?? '');
  const [cc, setCc] = createSignal(initial?.cc ?? '');
  const [bcc, setBcc] = createSignal(initial?.bcc ?? '');
  let autoBccValue='';let bccEdited=initial?.bcc !== undefined;
  // The Cc and Bcc fields stay folded away until asked for, or until one of
  // them holds something (a reply-all, a resumed draft).
  const [ccBccOpen, setCcBccOpen] = createSignal(Boolean(initial?.cc || initial?.bcc));
  // The Reply-To row: the identity's own value is prefilled and follows the identity until the user edits it.
  const [replyToText, setReplyToText] = createSignal('');
  const [replyToEdited, setReplyToEdited] = createSignal(false);
  const [replyToToggled, setReplyToToggled] = createSignal(false);
  // Message options (Sensitivity, Reply-By, Expires, Supersedes, advanced headers); the server checks the same gates.
  const [msgOpts, setMsgOpts] = createSignal<MessageHeaderOptions>({});
  const headerGates = () => { const s = settings(); return { allowAutoSubmitted: s['compose.headers.allowAutoSubmitted']?.value === true, allowThreadingEdit: s['compose.headers.allowThreadingEdit']?.value === true, allowCustom: s['compose.headers.allowCustom']?.value === true, allowLegacyReturnReceipt: s['compose.headers.allowReturnReceiptTo']?.value === true } satisfies typeof DEFAULT_GATES; };
  const builtHeaders = createMemo(() => buildHeaders(msgOpts(), headerGates()));
  // The ids a reply carries (`In-Reply-To`, `References`). Not editable; a
  // resumed draft brings its own.
  const [threading, setThreading] = createSignal<{ inReplyTo: string[]; references: string[] }>({
    inReplyTo: initial?.inReplyTo ?? [],
    references: initial?.references ?? [],
  });
  const [draftSource,setDraftSource]=createSignal(initial?.source);
  const [replyContext,setReplyContext]=createSignal(initial?.source?.keyword==='$answered'||initial?.mode==='reply'||initial?.mode==='reply-all');
  const [subject, setSubject] = createSignal(initial?.subject ?? '');
  const [draftOptionsEdited, setDraftOptionsEdited] = createSignal(false);
  const noteDraftOption = (): void => { setDraftOptionsEdited(true); };
  // `body` stays the PLAIN-TEXT source of truth (crypto/DLP/dictation read it).
  // `bodyHtml` carries the rich-text HTML, and is what the normal send path
  // sends ONLY while the rich editor is mounted (`editorApi() !== null`); the
  // editor keeps both in sync. Whenever the editor is not there — plain-text
  // mode, its chunk still loading, its chunk failed — the send is built from
  // `body`. `richMode` toggles the ProseMirror editor vs a plain-text textarea;
  // the toggle round-trips the text.
  const [body, setBody] = createSignal(initial?.bodyText ?? '');
  const initialSplit = splitLayout(stripEditorMarkers(initial?.bodyHtml ?? ''));
  const [bodyHtml, setBodyHtml] = createSignal(initialSplit.html);
  // The message layout (theme, page colour, width, font, ...) is kept apart from the
  // editors and written around the part above a reply quote on save and send.
  const [messageLayout, setLayout] = createSignal<MessageLayout>(initialSplit.layout);
  const [inheritLetter, setInheritLetter] = createSignal(initialSplit.layout.letterWidth === undefined && !props.resumeDraftId);
  const letterSetting = () => settings()['mail.compose.letterLayout'];
  const widthSetting = () => settings()['mail.compose.letterWidth'];
  const fontKey = () => draftSource() || threading().inReplyTo.length || (initial?.mode && initial.mode !== 'new')
    ? COMPOSE_FONT_PROFILES.reply : COMPOSE_FONT_PROFILES.new;
  const savedFont = () => settings()[fontKey()]?.value;
  const defaultFont = () => decodeFont(savedFont() || settings()[COMPOSE_FONT_PROFILES.new]?.value);
  const layout = createMemo((): MessageLayout => {
    const current = applyLetterPolicy(messageLayout(), inheritLetter() && composeFeatureOn('layout.contentWidth'), letterSetting(), widthSetting());
    if (current.font || current.theme) return current;
    const font = defaultFont();
    return Object.keys(font).length ? { ...current, font } : current;
  });
  const richFont = () => layout().font;
  const plainFont = () => decodeFont(settings()[COMPOSE_FONT_PROFILES.plain]?.value);
  const saveFont = (value: string) => writeSetting(fontKey(), value);
  const canSaveFont = () => settings()[fontKey()]?.locked !== true;

  const mentionSource:MentionSource={cards:()=>app.contacts(),lookup:query=>app.autocompleteContacts?.(query)??Promise.resolve([]),scope:()=>preferenceAccount(),onPick:pick=>{
    if(settings()['mail.compose.autoAddMentionRecipients']?.value===true)setTo(toWithMention(to(),cc(),bcc(),pick,separator()==='semicolon'?';':','));
  }};

  /** The plain-text Body field. It is the fallback for all three ways the rich
   *  editor can be absent — plain-text mode, the chunk still loading, and the
   *  chunk failing to load at all — so it lives in one place rather than three. */
  const plainBody = (): JSX.Element => {
    const plainMenu=createTextareaContextMenu(()=>plainArea?.isConnected?plainArea:undefined,message=>{if(message)toast.error(message);});
    return <><textarea
      ref={area=>{plainArea=area;onMount(()=>{
        if(/^\n{2,}-- \n/.test(area.value))area.setSelectionRange(0,0);
        onCleanup(attachPlainMentions(area,mentionSource,value=>{setBody(value);setBodyHtml(plainToHtml(value));}));
        const keymap=createMemo(()=>bodyKeymap('plain',composeFeatureOn));
        onCleanup(attachPlainShortcuts(area,{keymap,host:activeShortcutHost,shortcuts:()=>props.active!==false&&officeShortcutsOn(),autoPairs:autoPairsOn,continueLists:continueListsOn,families:()=>autoformatFamilies(composeFeatureOn),lang:composeLanguage}));
      });}}
      aria-label={t('mail-compose-body')}
      lang={composeLanguage()}
      data-writing-background={writingBackground(app.appearancePrefs?.().composeBackground)}
      rows={compact() ? 4 : 10}
      value={body()}
      style={fontCss(!richMode() ? plainFont() : richFont() ?? {})}
      onContextMenu={event=>plainMenu.open(event,event.currentTarget)}
      onKeyDown={event=>plainMenu.onKeyDown(event,event.currentTarget)}
      onInput={(e) => {
        // Keep `bodyHtml` in step, so an editor that mounts later (its chunk
        // arrived after the user started typing here) is seeded with this text
        // instead of starting empty and overwriting it.
        setBody(e.currentTarget.value);
        setBodyHtml(plainToHtml(e.currentTarget.value));
      }}
    />{plainMenu.menu()}</>;
  };
  const [richMode, setRichMode] = createSignal(true);
  // t98: a profile without rich text composes plain text only (the server refuses an HTML body).
  createEffect(() => { if (!featureOn('compose.rich_text') && richMode()) untrack(() => changeFormat('plain')); });
  // New messages use the native HTML visual editor. Saved drafts still restore
  // their explicit structured HTML or plain-text editor in resumeDraft.
  const [sourceMode,setSourceMode]=createSignal(true);
  const [editorApi, setEditorApi] = createSignal<RichTextApi | null>(null);
  // W9 drafts drawer + W10 recall panel visibility, and the loaded draft list.
  const [draftsOpen, setDraftsOpen] = createSignal(false);
  const [recallOpen, setRecallOpen] = createSignal(false);
  const [recallError,setRecallError]=createSignal(false);
  const [recallBusy,setRecallBusy]=createSignal(false);
  const [drafts, setDrafts] = createSignal<StoredDraft[]>([]);
  // Stable id for THIS composer's auto-saved draft (W9).
  let draftId = newDraftId();
  const [htmlDraftId,setHtmlDraftId]=createSignal(draftId);
  function presentationScope(id:string):DraftPresentationScope|undefined {
    const owner=composerAuthority();
    if(owner?.storageAuthority&&owner.id===app.accountId()&&preferenceAccountIsCurrent(owner)&&!protectedDraft()) {
      return {accountId:owner.id,storageAuthority:owner.storageAuthority,draftId:id};
    }
    return undefined;
  }
  const [liveDraftVersion,setLiveDraftVersion]=createSignal(0);
  let releaseLiveReply=()=>{};
  const [remoteRevision,setRemoteRevision]=createSignal<string|null>(null);
  const [remoteReady,setRemoteReady]=createSignal(false);
  const [remoteStatus,setRemoteStatus]=createSignal<DraftSaveStatus>('idle');
  const hasAccountDraft=createMemo(()=>Boolean(remoteRevision())||remoteStatus()==='uncertain');
  const [remoteSaveProblem,setRemoteSaveProblem]=createSignal<string>();
  const [remoteCleanupPending,setRemoteCleanupPending]=createSignal(false);
  // The server answered that a discard of this draft is reserved but unfinished (t129).
  const [remoteDiscardPending,setRemoteDiscardPending]=createSignal(false);
  const [remoteDrafts,setRemoteDrafts]=createSignal<AccountDraftDocument[]>([]);
  const [remoteListFailed,setRemoteListFailed]=createSignal(false);
  const [remoteLoading,setRemoteLoading]=createSignal(false);
  const [discardCurrentOpen,setDiscardCurrentOpen]=createSignal(false);
  const [discardCurrentBusy,setDiscardCurrentBusy]=createSignal(false);
  const [discardConfirmation,setDiscardConfirmation]=createSignal<AccountDraftDocument|null>(null);
  // Closing a composer whose content nothing would keep asks first (t42).
  const [closePrompt,setClosePrompt]=createSignal<{body:string;answer:(leave:boolean)=>void}|null>(null);
  let remoteWriter:ReturnType<typeof createDraftAutosave>|undefined;
  let remoteWriterId='';
  let resumedUncertain=false;
  let resumedOperation:string|undefined;
  let resumedConfirmed:DraftEditorState|undefined;
  let remoteAbort:AbortController|undefined;

  const [identityId, setIdentityId] = createSignal<string>('');
  const configuredDefaultIdentity = createMemo(() => {
    const list = app.identities();
    const login = bareAddress(app.me()?.username ?? '');
    return defaultIdentity(list.filter(item => item.isDefault))
      ?? list.find(item => !item.variantOf && login !== '' && bareAddress(item.email) === login)
      ?? defaultIdentity(list);
  });
  const [identitiesLoaded, setIdentitiesLoaded] = createSignal(false);
  const [resolvingReplySender, setResolvingReplySender] = createSignal(false);
  let replySenderRequest: AbortController | undefined;
  let initialIdentityLoad:Promise<void>|undefined;
  function loadInitialIdentities():Promise<void>{
    if(!initialIdentityLoad){
      const loading=app.loadIdentities({strict:true});initialIdentityLoad=loading;
      void loading.then(() => setIdentitiesLoaded(true), () => undefined);
      void loading.catch(cause=>{if(initialIdentityLoad===loading)initialIdentityLoad=undefined;if(ownsDraft()&&!(cause instanceof DOMException&&cause.name==='AbortError'))setError(t('mail-compose-identities-failed'));});
    }
    return initialIdentityLoad;
  }
  const [fromOverride, setFromOverride] = createSignal('');
  // mail.replyFromMode: a reply or forward starts from the identity the original was sent to.
  const [autoPick, setAutoPick] = createSignal<ReplyIdentityChoice | null>(null);
  let identityTouched = false;
  let automaticVirtualSender: string | undefined;
  let pendingReplySender: string | undefined;
  function cancelReplySender(): void {
    replySenderRequest?.abort();
    replySenderRequest = undefined;
    pendingReplySender = undefined;
    setResolvingReplySender(false);
  }
  onCleanup(() => replySenderRequest?.abort());
  const pickIdentity = (value: string): void => {
    identityTouched = true;
    automaticVirtualSender = undefined;
    cancelReplySender();
    setAutoPick(null);
    setIdentityId(value);
  };
  const [importance,setImportance]=createSignal<'high'|'normal'|'low'>(((v:unknown)=>v==='high'||v==='low'?v:'normal')(settings()['mail.compose.priority.default']?.value));
  const [tagIds, setTagIds] = createSignal<string[]>([]);
  const [customFrom, setCustomFrom] = createSignal(false);
  const selectedIdentity = createMemo(() => findComposeIdentity(app.identities(), identityId()));
  const identity = createMemo(() => selectedIdentity() ?? configuredDefaultIdentity() ?? null);
  const effectiveSenderAddress = () => customFrom() ? fromOverride() : identity()?.email ?? app.me()?.username ?? '';
  const fromSelection = () => customFrom() ? '__custom_from__' : identity()?.id ?? '';
  const fromHelpId = createUniqueId();
  // The composer ribbon (t38; shared with the signature editor, t49): the open
  // tab, and the slots where the editor's groups join each tab.
  const ribbon=createEditorRibbon<'security'|'delivery'|'layout'>('message');
  const ribbonTab=ribbon.tab,setRibbonTab=ribbon.setTab,showRibbonTab=ribbon.show;
  createEffect(()=>{if(unlockOpen())showRibbonTab('security');});
  const [fromVisibleOverride,setFromVisibleOverride] = createSignal<boolean|null>(null);
  const showFrom=()=>customFrom() || (fromVisibleOverride() ?? settings()['mail.showFrom']?.value === true);
  const [sendAt, setSendAt] = createSignal('');
  // Earliest time the Send-later field offers; refreshed when the field is
  // focused, since a composer can stay open for a long time.
  const [minSendAt, setMinSendAt] = createSignal(nextLocalMinute(new Date()));
  // Identities whose signature the picker has already put into the body, so
  // the send does not append the same signature a second time.
  const [insertedSignatures, setInsertedSignatures] = createSignal<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = createSignal(false);
  const [sendOutcomeUnknown,setSendOutcomeUnknown]=createSignal(false);
  const retrySendConfirm=createConfirm();
  const [error, setError] = createSignal<string | null>(null);
  // The recipient field whose in-progress token the contact suggestions are
  // for, or `null` when no list is open.
  const [acField, setAcField] = createSignal<RecipientField | null>(null);
  const [highlightedAddress,setHighlightedAddress]=createSignal<string>();
  const [recipientComposing,setRecipientComposing]=createSignal(false);
  const recipientInputs:Partial<Record<RecipientField,HTMLInputElement>>={};
  const recipientCarets:Partial<Record<RecipientField,number>>={};
  // V7 GAL (plan §2.7): the in-progress recipient token also drives a directory
  // autocomplete as an ADDITIONAL source beside contacts. `pickedGroup` holds a
  // distribution group the sender may expand-before-send into its leaf recipients.
  const [galToken, setGalToken] = createSignal('');
  let galContainer: HTMLDivElement | undefined;
  const [pickedGroup, setPickedGroup] = createSignal<GalEntry | null>(null);
  // V7 Nextcloud attach (plan §18.4): materialised attachments + the picker toggle.
  const [attachments, setAttachments] = createSignal<AttachedFile[]>(initial?.attachments ?? []);
  const [includeFileHashes,setIncludeFileHashes]=createSignal(false);
  const [attachPublicKey,setAttachPublicKey]=createSignal(false);
  const [sentCopyFolder,setSentCopyFolder]=createSignal('');
  const replySource=initial?.mode==='reply'||initial?.mode==='reply-all'?app.openEmail():null;
  const replyMailboxIds=initial?.sourceMailboxIds??(replySource&&replySource.id===initial?.source?.emailId?Object.keys(replySource.mailboxIds):[]);
  const replySourceFolder=initial?.sourceMailboxId??app.selectedMailboxId();
  // The sent-copy choice: per message first, then the administrator/user rule (compose.sentFolder.*), then the reply-copy habit.
  const NO_SENT_COPY='__none';
  const featSentFolder=useComposeFeature('options.sentFolder');
  const featImportance=useComposeFeature('options.importance');
  const importanceAllowed=()=>featImportance()&&settings()['mail.compose.priority.enabled']?.value!==false;
  const sentPolicy=createMemo(()=>{const s=settings();return parseSentFolderPolicy({mode:s['compose.sentFolder.mode']?.value,fixedId:s['compose.sentFolder.fixedId']?.value,perIdentity:s['compose.sentFolder.perIdentity']?.value,rules:s['compose.sentFolder.rules']?.value,skipCopy:s['compose.sentFolder.skipCopy']?.value});});
  const sentResolution=createMemo(()=>{
    if(!featSentFolder())return null;
    const folders=writableFolders(app.mailboxes());
    const choice=sentCopyFolder()===NO_SENT_COPY?{kind:'none' as const}:sentCopyFolder()?{kind:'folder' as const,folder:sentCopyFolder()}:undefined;
    return {folders,result:resolveSentFolder({...(choice?{choice}:{}),policy:sentPolicy(),identityId:customFrom()?'':identity()?.id??'',recipients:parseRecipients([to(),cc(),bcc()].join(',')).map(r=>r.email),subject:subject(),writable:new Set(folders.keys()),sent:'sent'})};
  });
  const skipSentCopy=()=>{const r=sentResolution();return r!==null&&r.result.skip;};
  const policySentCopy=()=>{const r=sentResolution();if(r===null||r.result.skip||r.result.source==='default'||r.result.fellBackFrom!==undefined)return '';return r.folders.get(r.result.folder)??'';};
  const sentCopyHint=():string=>{
    const r=sentResolution()?.result;if(!r)return '';
    if(r.skip)return t(r.reason==='policy'?'mail-compose-sent-copy-skip-policy':'mail-compose-sent-copy-skip');
    const folders=sentResolution()!.folders;const name=app.mailboxes().find(box=>box.id===folders.get(r.folder))?.name??r.folder;
    return r.fellBackFrom!==undefined?t('mail-compose-sent-copy-fallback',{folder:isolate(r.fellBackFrom)}):t('mail-compose-sent-copy-will',{folder:isolate(name)});
  };
  const effectiveSentCopy=()=>{
    if(skipSentCopy())return '';
    if(sentCopyFolder()&&sentCopyFolder()!==NO_SENT_COPY)return sentCopyFolder();
    if(policySentCopy())return policySentCopy();
    if(settings()['mail.replyCopyToOriginal']?.value!==true||!replyMailboxIds.length)return '';
    const candidates=app.mailboxes().filter(box=>box.myRights?.mayAddItems!==false&&replyMailboxIds.includes(box.id));
    return candidates.find(box=>box.id===replySourceFolder)?.id??candidates.find(box=>!['trash','junk','drafts','sent'].includes(box.role??''))?.id??'';
  };
  const [hashResult,setHashResult]=createSignal<{key:string;manifest:string;html?:string;error:boolean}|null>(null);
  const [ncOpen, setNcOpen] = createSignal(false);
  // Files over the attachment limit, offered as a Nextcloud share link instead
  // (t39 L7) when the account has a linked Nextcloud.
  const [oversized, setOversized] = createSignal<File[]>([]);
  // New-file blob upload (26.15 §1): the per-account upload endpoint + size limit
  // are pulled from the JMAP session; a local file is POSTed to `uploadUrl` and
  // the returned blob folds into the SAME `attachments` list as the Nextcloud
  // path. `uploadUrl` null ⇒ the session probe hasn't landed (picker disabled).
  const [uploadUrl, setUploadUrl] = createSignal<string | null>(null);
  const [maxUploadSize, setMaxUploadSize] = createSignal<number>(50_000_000);
  const [uploading, setUploading] = createSignal(false);
  let attachmentInput: HTMLInputElement | undefined;
  const [attachError, setAttachError] = createSignal<string | null>(null);
  // Images placed in the body (t29-e12): uploaded blobs with a Content-ID each.
  // The body refers to them by `cid:`; the editor shows `previewUrl`.
  const [inlineImages, setInlineImages] = createSignal<InlineImage[]>((initial?.inline??[]).map(image=>({...image,previewUrl:null})));
  const [inlineError, setInlineError] = createSignal<string | null>(null);
  const ownedCids = createMemo<ReadonlySet<string>>(() => new Set(inlineImages().map((i) => i.cid)));
  // The original's images, held back by the reply-images policy until the user decides.
  const imageOffer = initial?.imageOffer;
  const quoteLanguageAnchor=()=>imageOffer?.anchor??(initial&&initial.mode!=='new'?initial.bodyText.trim().split('\n')[0]:undefined);
  const composeLanguage=createComposeLanguage(body,liveDraftVersion,quoteLanguageAnchor);
  const [offerState, setOfferState] = createSignal<'ask'|'loading'|'done'|'dismissed'|'cancelled'|'error'>(imageOffer ? 'ask' : 'dismissed');
  let offerAbort: AbortController | undefined;
  let quoteBeforePlain: {text:string;html:string} | undefined;
  async function includeQuoteImages(trust: boolean): Promise<void> {
    if (!imageOffer || !richMode() || offerState() === 'loading') return;
    const id = draftId;
    const controller = new AbortController(); offerAbort = controller; setOfferState('loading');
    const current = () => offerAbort === controller && !controller.signal.aborted && draftId === id && ownsDraft() && richMode();
    try {
      if (trust) await imageOffer.trust().catch(() => undefined);
      if (!current()) return;
      const result = await imageOffer.include(controller.signal);
      if (!current()) return;
      if (result.inline.length === 0) { setOfferState('error'); return; }
      await editorApi()?.whenReady?.();
      if (!current()) return;
      // The quote is swapped where it stands, so what the user wrote around it
      // is kept and the original never appears twice. The editor emits the new
      // text itself; setting `body` here would make a native editor flatten it.
      const swapped = swapQuote(bodyHtml(), result.bodyHtml, imageOffer.anchor, imageOffer.kind);
      if (swapped === null) { setOfferState('done'); return; }
      const added = result.inline.map((image) => ({ ...image, previewUrl: null }));
      setInlineImages((cur) => [...cur, ...added]);
      const api = editorApi();
      if (api?.replaceHtml) api.replaceHtml(swapped); else if (api) api.setHtml(swapped); else setBodyHtml(swapped);
      void loadPreviews(added);
      setOfferState('done');
    } catch { if (current()) setOfferState('error'); }
  }
  function cancelQuoteImages(): void { offerAbort?.abort(); setOfferState('cancelled'); }
  onCleanup(() => offerAbort?.abort());
  const [downloadUrl, setDownloadUrl] = createSignal<string | null>(null);
  // Receipt preferences supply initial choices; drafts keep their own choices.
  // Read-receipt headers need the engine; DSN needs this account's capability.
  const [receiptAvailable, setReceiptAvailable] = createSignal(false);
  const [requestReceiptValue, setRequestReceiptValue] = createSignal(settings()['mail.requestReadReceipt']?.value===true);
  const requestReceipt=()=>settings()['mail.requestReadReceipt']?.locked?settings()['mail.requestReadReceipt']?.value===true:requestReceiptValue();
  let receiptInitialized=settings()['mail.requestReadReceipt']!==undefined;
  const setRequestReceipt=(value:boolean):void=>{noteDraftOption();receiptInitialized=true;setRequestReceiptValue(value);};
  createEffect(()=>{const entry=settings()['mail.requestReadReceipt'];if(!receiptInitialized && entry){receiptInitialized=true;setRequestReceiptValue(entry.value===true);}});
  const [deliveryCapable,setDeliveryCapable]=createSignal(false);
  const deliveryAvailable=()=>deliveryCapable() && settings()['receipts.dsnAllowed']?.value===true;
  const [requestDeliveryValue,setRequestDeliveryValue]=createSignal(false);
  const requestDelivery=()=>settings()['mail.requestDeliveryReceipt']?.locked?settings()['mail.requestDeliveryReceipt']?.value===true:requestDeliveryValue();
  let deliveryEdited=false;let deliveryDisposed=false;
  const setRequestDelivery=(value:boolean):void=>{noteDraftOption();deliveryEdited=true;setRequestDeliveryValue(value);};
  createEffect(()=>{const entry=settings()['mail.requestDeliveryReceipt'];if(!deliveryEdited&&entry&&deliveryAvailable())setRequestDeliveryValue(entry.value===true);});
  const [trackOpensValue, setTrackOpensValue] = createSignal(false);
  let trackingEdited=false,trackingInitialized=false;
  const trackingAllowed=()=>clientPolicy().openTracking&&featureOn('compose.open_tracking')&&settings()['cap.compose.open_tracking']?.value!==false;
  const trackOpens=()=>trackingAllowed()&&(settings()['mail.openTracking']?.locked?settings()['mail.openTracking']?.value===true:trackOpensValue());
  const setTrackOpens=(value:boolean):void=>{if(!trackingAllowed()||settings()['mail.openTracking']?.locked)return;noteDraftOption();trackingEdited=true;setTrackOpensValue(value);};
  createEffect(()=>{const entry=settings()['mail.openTracking'];if(entry&&!trackingInitialized){trackingInitialized=true;if(!trackingEdited)setTrackOpensValue(entry.value===true);}});
  // Crypto/DLP state reported up by <ComposeCrypto> (encrypt/sign toggles, the
  // E2EE/TLS/mixed capability, the DLP `canSend` gate, and the WASM-encrypted
  // draft) — plan §2.5.
  const [cryptoState, setCryptoState] = createSignal<ComposeCryptoState | null>(null);
  // Signing session (plan §2.5, decision flag 2): the signing key is unlocked
  // ONCE per composer via the passphrase prompt below (mirroring
  // Reader.tsx::decryptNow's unlock), then cached so encrypt+sign and sign-only
  // sends reuse it without re-prompting. `signingKeyRef` is handed to
  // <ComposeCrypto> to fold a signature into its encrypt call; the panel opens
  // on demand when `sign` is switched on while still locked.
  const [signingSession, setSigningSession] = createSignal<SigningSession | null>(null);
  // Bumped on every mailbox switch; an unlock started before one is discarded.
  let signingGeneration = 0;
  let signingDisposed = false;
  const [unlockOpen, setUnlockOpen] = createSignal(false);
  const [unlockPass, setUnlockPass] = createSignal('');
  const [unlockError, setUnlockError] = createSignal<string | null>(null);
  const [unlocking, setUnlocking] = createSignal(false);
  // A reply or forward that quotes the decrypted text of an encrypted message
  // is not sent unencrypted until the user has said so, in the dialog below,
  // for this composer.
  const quotesDecrypted = initial?.quotesDecrypted === true;
  const protectedDraft=()=>quotesDecrypted||cryptoState()?.encrypt===true;
  const [plaintextConfirmOpen, setPlaintextConfirmOpen] = createSignal(false);
  const [plaintextConfirmed, setPlaintextConfirmed] = createSignal(false);

  // Client-backed key lookup + DLP scan for <ComposeCrypto> (real engine). Read
  // the account id at call time (it is null until the session loads). A lookup /
  // scan failure (offline, or no crypto capability) degrades gracefully — the
  // banner falls back to TLS and no DLP verdict blocks — rather than crashing
  // compose.
  const lookupKeys: KeyLookupFn = async (address) => {
    const acct = app.accountId();
    if (acct === null) return [];
    try {
      return await createJmapKeyLookup(jmapClient, acct)(address);
    } catch {
      return [];
    }
  };
  const scanDlp: DlpScanFn = async (draft) => {
    const acct = app.accountId();
    if (acct === null) return [];
    try {
      return await createJmapDlpScan(jmapClient, acct)(draft);
    } catch {
      return [];
    }
  };

  // Recipient autocomplete over the loaded contacts (plan §2.2 / e7 seam). The
  // ranking is client-side over `app.contacts()`; we load contacts on open so a
  // fresh session can still complete. Load failures are non-fatal (empty list).
  const contactAc = createContactAutocomplete(() => app.contacts(),{
    lookup:(prefix,signal)=>app.autocompleteContacts?.(prefix,signal)??Promise.resolve([]),
    scope:()=>[app.accountId(),acField(),app.contacts()],
  });

  // Dialog focus management (self-contained per t8-e1; no import from the
  // e3-owned a11y primitives). On open: pull the mail catalog, remember the
  // trigger, and move focus into the composer. On close: restore focus. Escape
  // closes; Tab is trapped inside the dialog.
  let backdropEl: HTMLDivElement | undefined;
  let toInputEl: HTMLInputElement | undefined;
  let previouslyFocused: HTMLElement | null = null;
  /** Dialogs open in the document that holds the composer, never hidden in the opener. */
  const dialogMount=():Node|undefined=>backdropEl?.ownerDocument.body;

  function focusableIn(root: HTMLElement): HTMLElement[] {
    return Array.from(
      root.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => el.offsetParent !== null || el === root.ownerDocument.activeElement);
  }

  function onDialogKeyDown(e: KeyboardEvent): void {
    if (props.embedded || e.defaultPrevented || e.isComposing || recipientComposing()) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      void closeWithDraftSave();
      return;
    }
    if (e.key !== 'Tab' || backdropEl === undefined) return;
    const items = focusableIn(backdropEl);
    if (items.length === 0) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    const activeEl = backdropEl.ownerDocument.activeElement as HTMLElement | null;
    if (e.shiftKey && activeEl === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && activeEl === last) {
      e.preventDefault();
      first.focus();
    }
  }

  onMount(() => {
    void loadCatalog('mail');
    void loadCatalog('compose-layout');
    void loadCatalog('nextcloud'); // t112: the inserted share link text
    previouslyFocused = document.activeElement as HTMLElement | null;
    if (props.active !== false) toInputEl?.focus();
    void loadInitialIdentities();
    void app.loadContacts().catch(() => undefined);
    void loadCatalog('mentions');
    // Probe the optional V7 backends ONCE (idempotent, silent on failure): a
    // NotConfigured directory / absent Nextcloud leaves `enabled` false so their
    // affordances never mount and the composer is byte-unchanged.
    void app.directory.ensureEnabled();
    void app.nextcloud.ensureEnabled();
    // Pull the session's upload contract (uploadUrl template + maxSizeUpload) so
    // the local-file picker can POST bytes to the per-account endpoint and guard
    // the size client-side. A failed probe (offline / no session) simply leaves
    // the picker disabled; the rest of the composer is unchanged.
    // Whether this server records opens (`openTracking`); read once per session.
    void loadClientPolicy();
  });

  let sessionEpoch=0;
  createEffect(()=>{
    const deliveryAccount=app.accountId();
    const epoch=++sessionEpoch;
    setDeliveryCapable(false);setReceiptAvailable(false);setUploadUrl(null);setDownloadUrl(null);
    if(deliveryAccount===null)return;
    void jmapClient
      .session()
      .then((s) => {
        if(deliveryDisposed || epoch!==sessionEpoch || app.accountId()!==deliveryAccount)return;
        setDeliveryCapable(deliveryAccount!==null && supportsDeliveryReceipts(s,deliveryAccount));
        setUploadUrl(s.uploadUrl);
        setDownloadUrl(s.downloadUrl);
        if(initial?.inline?.length)void loadPreviews(inlineImages());
        setReceiptAvailable(s.capabilities[ENGINE_CAP] !== undefined);
        const core = s.capabilities[CAP_CORE] as { maxSizeUpload?: number } | undefined;
        if (core?.maxSizeUpload !== undefined && core.maxSizeUpload > 0) {
          setMaxUploadSize(core.maxSizeUpload);
        }
      })
      .catch(() => undefined);
  });

  // A reply is answered above the quote: once the editor is there, the caret
  // goes to its first (empty) paragraph. A forward still needs its recipient,
  // so focus stays in To.
  if (initial !== undefined && (initial.mode === 'reply' || initial.mode === 'reply-all')) {
    let moved = false;
    createEffect(() => {
      const api = editorApi();
      if (api === null || moved) return;
      moved = true;
      api.focus();
    });
  }

  onCleanup(() => {
    deliveryDisposed=true;
    if (!props.embedded) previouslyFocused?.focus();
    for (const img of inlineImages()) if (img.previewUrl !== null) URL.revokeObjectURL(img.previewUrl);
    // Drop the cached signing key from the worker session when the composer closes
    // (the worker zeroizes the unlocked private key for this ref).
    signingDisposed = true;
    dropSigningSession();
  });

  /** Lock and forget the signing key and its passphrase (t87 D11). */
  function dropSigningSession(): void {
    const s = signingSession();
    setSigningSession(null);
    setUnlockPass('');
    if (s !== null) void app.lockKeyRef(s.keyRef).catch(() => undefined);
  }

  // A mailbox switch (t87 D11) drops the signing session: the next mailbox
  // signs with its own key, unlocked with its own passphrase.
  createEffect(on([() => app.accountId(), () => app.keysEpoch()], () => {
    signingGeneration += 1;
    dropSigningSession();
  }, { defer: true }));

  /** Unlock the sending key ONCE per composer session (decision flag 2): find the
   *  own PGP private bundle (as Reader.tsx::decryptNow does), unlock it in the
   *  worker to get a session keyRef, and cache the ref + bundle + passphrase so
   *  signed sends reuse it without re-prompting. */
  async function unlockSigningKey(e: Event): Promise<void> {
    e.preventDefault();
    setUnlockError(null);
    setUnlocking(true);
    const generation = signingGeneration;
    const composing = app.accountId();
    const passphrase = unlockPass();
    try {
      if (app.ownKeys().length === 0) await app.loadKeys();
      if (generation !== signingGeneration || composing !== app.accountId()) return;
      // Only an own key of the composing mailbox (t87 D11).
      const own = app.ownKeys().find(
        (k) => k.kind === 'pgp' && k.encryptedPrivateBackup !== null && app.keyOwnerAccount(k) === composing && (!identity()?.pgpKeyId||k.id===identity()?.pgpKeyId) && liveIdentityKey(k,customFrom()?fromOverride():identity()?.email??app.me()?.username??''),
      );
      const bundle = own?.encryptedPrivateBackup ?? null;
      if (own === undefined || bundle === null || composing === null) throw new Error(t('mail-compose-sign-no-key'));
      const { keyRef, accountId } = await app.unlockOwnKey(own, passphrase);
      const session: SigningSession = { keyRef, bundle, passphrase, accountId };
      if (signingDisposed || generation !== signingGeneration || composing !== app.accountId()) {
        void app.lockKeyRef(keyRef).catch(() => undefined);
        return;
      }
      try {
        assertSigningKeyOwner(session, composing);
      } catch (refused) {
        void app.lockKeyRef(keyRef).catch(() => undefined);
        throw refused instanceof Error && refused.name === 'SigningKeyOwnerError' ? new Error(t('mail-compose-sign-no-key')) : refused;
      }
      setSigningSession(session);
      setUnlockPass('');
      setUnlockOpen(false);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setUnlockError(err instanceof Error ? err.message : t('mail-compose-sign-unlock-failed'));
    } finally {
      setUnlocking(false);
    }
  }

  createEffect(on(() => {
    const prefs = settings();
    return [app.identities(), identitiesLoaded(), settingsConfirmed(), prefs['mail.replyFromMode']?.value,
      prefs['mail.replyFrom.headerPriority']?.value, prefs['mail.replyFrom.useVirtualIdentity']?.value] as const;
  }, ([list, loaded, confirmed, configured, configuredPriority, allowVirtual]) => {
    const received = initial?.received;
    if (identityTouched || !received || initial?.mode === 'new' || (!list.length && !loaded) || !confirmed) return;
    const mode: ReplyFromMode = isReplyFromMode(configured) ? configured : 'match';
    if (mode === 'keep') {
      cancelReplySender();
      setAutoPick(null);
      return;
    }
    const priority = parseHeaderPriority(configuredPriority);
    const choice = chooseReplyIdentity(list, received, mode, priority);
    const profile = list.find(item => item.id === choice.identityId && item.submissionIdentityId === null);
    const fallback = profile
      ? chooseReplyIdentity(list.filter(item => item.submissionIdentityId !== null), received, mode, priority)
      : choice;
    const virtual = initial.mode !== 'forward' && (mode === 'match' || mode === 'ask') && allowVirtual === true
      ? virtualReplyAddress(received, priority, choice) : undefined;
    const address = profile ? bareAddress(profile.email)
      : virtual && !list.some(item => bareAddress(item.email) === virtual) ? virtual : undefined;
    if (!profile && address && automaticVirtualSender === address) return;
    const resolutionKey = address ? JSON.stringify([profile?.id, address]) : undefined;
    const alreadyResolving = !!resolutionKey && pendingReplySender === resolutionKey;
    if (!alreadyResolving) cancelReplySender();
    batch(() => {
      if (automaticVirtualSender !== undefined) {
        automaticVirtualSender = undefined;
        setFromOverride('');
        setCustomFrom(false);
      }
      setIdentityId(fallback.identityId ?? '');
      setAutoPick(fallback.identityId === null ? null : fallback);
    });
    const owner = composerAuthority();
    if (!address || !isMailbox(address) || alreadyResolving || !owner?.storageAuthority || !ownsDraft()) return;
    const controller = new AbortController();
    const signal = controller.signal;
    const timeout = setTimeout(() => controller.abort(), 8000);
    replySenderRequest = controller;
    pendingReplySender = resolutionKey;
    setResolvingReplySender(true);
    const finish = (): void => {
      clearTimeout(timeout);
      if (replySenderRequest !== controller) return;
      replySenderRequest = undefined;
      pendingReplySender = undefined;
      setResolvingReplySender(false);
    };
    signal.addEventListener('abort', finish, { once: true });
    void resolveSender(address, owner, signal).then(sender => {
      if (signal.aborted || busy() || identityTouched || customFrom() || !ownsDraft() || !preferenceAccountIsCurrent(owner)) return;
      if (pendingReplySender !== resolutionKey || !settingsConfirmed()) return;
      if (profile) {
        batch(() => {setIdentityId(profile.id);setAutoPick(choice);});
        return;
      }
      if (sender.authority === 'upstream' || settings()['mail.replyFrom.useVirtualIdentity']?.value !== true) return;
      batch(() => {
        automaticVirtualSender = address;
        setAutoPick(null);
        setIdentityId('');
        setFromOverride(sender.email);
        setCustomFrom(true);
      });
    }, () => {
      // The preselected identity remains available when this address is refused.
    }).finally(() => {
      signal.removeEventListener('abort', finish);
      finish();
    });
  }));
  createEffect(()=>{
    if(!identitiesLoaded()||!identityId()||selectedIdentity()||customFrom()||busy()||!ownsDraft())return;
    setIdentityId('');
  });
  createEffect(on(()=>[identity()?.id,identity()?.autoBcc,identity()?.pgpKeyId,customFrom(),fromOverride()] as const,()=>{
    signingGeneration+=1;dropSigningSession();
    if(!bccEdited&&bcc()===autoBccValue){autoBccValue=customFrom()?'':identity()?.autoBcc??'';setBcc(autoBccValue);if(autoBccValue)setCcBccOpen(true);}
  }));
  const externalMode = () => settings()['mail.externalRecipientWarning']?.value ?? 'warn';
  const outside = createMemo(() => {
    const trusted=settings()['mail.trustedRecipientDomains']?.value;
    return externalRecipients([to(),cc(),bcc()],effectiveSenderAddress(),Array.isArray(trusted)?trusted.filter((domain):domain is string=>typeof domain==='string'):[]);
  });
  const recipientReviewKey=()=>JSON.stringify([outside(),effectiveSenderAddress(),externalMode()]);
  const [reviewedRecipients,setReviewedRecipients]=createSignal('');
  // Pre-send checks (invalid recipients, empty subject, missing attachment, external
  // recipients): each has a policy; only `deny` ever stops a send.
  const policyOf=(id:CheckId)=>resolvePolicy(settings()[CHECK_KEYS[id]]?.value);
  const autoChip=()=>settings()['mail.compose.autoChipRecipients']?.value!==false;
  const separator=():RecipientSeparator=>{const value=settings()['mail.compose.recipientSeparator']?.value;return isRecipientSeparator(value)?value:'comma';};
  const [focusedRecipient,setFocusedRecipient]=createSignal<RecipientField|null>(null);
  const history=app.recipientHistory?.(createSentRecipients);
  function loadRecent(){
    if(!history||!sentSuggestionsEnabled()||isOffline())return;
    const account=app.accountId(),sent=app.mailboxes().find(box=>box.role==='sent');
    if(account&&sent&&sent.myRights?.mayReadItems!==false)void history.load(account,sent.id);
  }
  createEffect(()=>{
    if(props.active===false||!recipientAutocompleteEnabled())dismissRecipients();
    else if(focusedRecipient())loadRecent();
  });
  const fieldValue=(field:RecipientField)=>field==='to'?to():field==='cc'?cc():bcc();
  /** Finished recipients only: the token still being typed in the focused field is not judged yet. */
  const liveInvalid=createMemo(()=>{
    if(policyOf('invalidRecipients')==='allow')return [] as string[];
    const focus=focusedRecipient();
    return invalidRecipients((['to','cc','bcc'] as const).map(field=>field===focus?fieldValue(field).replace(/[^,;]*$/u,''):fieldValue(field)));
  });
  const subjectAlert=()=>policyOf('emptySubject')!=='allow'&&subject().trim()===''&&hasAuthoredBody();
  const [dismissedExternal,setDismissedExternal]=createSignal<string[]>([]);
  const externalHidden=()=>outside().every(address=>dismissedExternal().includes(address));
  let subjectInput:HTMLInputElement|undefined;
  const [checkPrompt,setCheckPrompt]=createSignal<{asked:SendIssue[];rememberable:CheckId[]}|null>(null);
  const [rememberChecked,setRememberChecked]=createSignal(false);
  let checkResolve:((answer:'send'|'review')=>void)|undefined;
  onCleanup(()=>checkResolve?.('review'));
  function collectIssues():SendIssue[] {
    const issues:SendIssue[]=[];
    const bad=invalidRecipients([to(),cc(),bcc()]);
    if(bad.length)issues.push({id:'invalidRecipients',details:bad});
    if(subject().trim()==='')issues.push({id:'emptySubject',details:[]});
    if(attachments().length===0&&inlineImages().length===0&&!attachPublicKey()&&mentionsAttachment(body()))issues.push({id:'missingAttachment',details:[]});
    const external=outside().filter(isMailbox);
    if(external.length)issues.push({id:'externalRecipients',details:externalDomains(external)});
    return issues;
  }
  function issueText(issue:SendIssue,denied=false):string {
    const list=isolate(issue.details.join(', '));
    const key=`mail-check-${denied?'denied-':''}${issue.id==='invalidRecipients'?'invalid':issue.id==='emptySubject'?'subject':issue.id==='missingAttachment'?'attachment':'external'}`;
    return t(key,{list});
  }
  function focusIssue(issue:SendIssue|undefined):void {
    if(!issue)return;
    if(issue.id==='emptySubject'){subjectInput?.focus();return;}
    if(issue.id==='missingAttachment')return;
    const needle=issue.id==='invalidRecipients'?issue.details[0]??'':'';
    const field=(['to','cc','bcc'] as const).find(f=>needle?fieldValue(f).includes(needle):fieldValue(f).trim()!=='')??'to';
    if(field!=='to')setCcBccOpen(true);
    const input=recipientInputs[field];input?.focus();
    const at=needle&&!autoChip()?fieldValue(field).indexOf(needle):-1;
    if(at>=0)input?.setSelectionRange(at,at+needle.length);
  }
  function askChecks(asked:SendIssue[],rememberable:CheckId[]):Promise<'send'|'review'> {
    return new Promise(resolve=>{checkResolve=resolve;setRememberChecked(false);setCheckPrompt({asked,rememberable});});
  }
  function answerChecks(answer:'send'|'review'):void {
    const prompt=checkPrompt();const remember=rememberChecked();
    setCheckPrompt(null);
    if(answer==='send'&&remember&&prompt)for(const id of prompt.rememberable)void writeSetting(CHECK_KEYS[id],id==='externalRecipients'?'off':'allow').catch(()=>undefined);
    const resolve=checkResolve;checkResolve=undefined;resolve?.(answer);
  }
  /** True when the send may go on. One combined dialog covers every `warn` check. */
  async function runSendChecks():Promise<boolean> {
    const ids:CheckId[]=['invalidRecipients','emptySubject','missingAttachment','externalRecipients'];
    const policies=Object.fromEntries(ids.map(id=>[id,policyOf(id)])) as Record<CheckId,ReturnType<typeof policyOf>>;
    const locked=Object.fromEntries(ids.map(id=>[id,settings()[CHECK_KEYS[id]]?.locked===true])) as Record<CheckId,boolean>;
    const plan=planSend(collectIssues(),policies,locked);
    if(plan.denied.length){setError(plan.denied.map(issue=>issueText(issue,true)).join(' '));focusIssue(plan.denied[0]);return false;}
    if(plan.asked.length&&await askChecks(plan.asked,plan.rememberable)==='review'){focusIssue(plan.asked[0]);return false;}
    return true;
  }

  /** Plain text → the same minimal HTML the plain-text send path has always
   *  produced (escaped, newlines as `<br>`). Used to seed the rich editor when
   *  switching plain → rich, so the typed text carries over. No ProseMirror here
   *  (that would drag the lazy editor's libraries onto the entry chunk). */
  function plainToHtml(text: string): string {
    return `<p>${escapeHtml(text).replace(/\n/g, '<br>')}</p>`;
  }

  /** The rich editor reports HTML (for the send) + a plain-text projection (for
   *  crypto/DLP/dictation, which read `body()`). */
  function insertResponseTemplate(text:string,replace:boolean,html?:string):void {
    if(busy()||!ownsDraft())return;
    const api=editorApi();
    if(richMode()&&api){const markup=html||plainToHtml(text);if(replace)api.replaceHtml?.(markup);else api.appendHtml(markup);return;}
    const next=replace?text:body()+(body()?'\n\n':'')+text;setBody(next);setBodyHtml(plainToHtml(next));
  }
  function onEditorChange(html: string, text: string): void {
    setBodyHtml(html);
    setBody(text);
  }

  /** Toggle the body between the rich editor and a plain-text / format=flowed
   *  textarea. Rich → plain just reveals the already-synced text; plain → rich
   *  re-seeds the editor from that text so the content round-trips. */
  function changeFormat(mode:BodyMode):void {
    const api=editorApi();
    if(sourceMode()&&mode!=='html'&&api?.whenReady&&featureOn('compose.rich_text')){
      void api.whenReady().then(()=>{if(ownsDraft()&&editorApi()===api)applyFormat(mode);},()=>setError(t('mail-compose-html-failed')));
      return;
    }
    applyFormat(mode);
  }
  function applyFormat(mode:BodyMode):void {
    if(richMode()&&mode==='plain'){
      if(offerState()==='loading')cancelQuoteImages();
      const applied=signatureController.applied();
      if(applied){
        const root=inertBody(bodyHtml()),region=locate(root,applied.sig.text);
        if(region){
          const delimiter=root.ownerDocument.createElement('p');delimiter.textContent='-- ';
          region.nodes[0]!.parentNode!.insertBefore(delimiter,region.nodes[0]!);
          const plain=htmlToText(root.innerHTML).replace(/(^|\n)--[ \t]*\n+/g,'$1-- \n');
          setBody(ensureSignaturePlainSpacing(plain,imageOffer?.anchor));
        }
      }
      if(imageOffer)quoteBeforePlain={text:body(),html:bodyHtml()};
    }
    if(!richMode() && mode!=='plain'){
      const restoreQuote=quoteBeforePlain?.text===body();
      if(quoteBeforePlain&&!restoreQuote)setOfferState('dismissed');
      setBodyHtml(restoreQuote?quoteBeforePlain!.html:plainToHtml(body()));
      quoteBeforePlain=undefined;
    }
    if(mode!=='rich'&&ribbonTab()==='table')setRibbonTab('message');
    if(sourceMode()!==(mode==='html'))setEditorApi(null);
    setSourceMode(mode==='html');
    setRichMode(mode!=='plain');
  }


  const signatures=createMemo(()=>signatureVariants(app.identities(),{new:t('mail-compose-signature-new'),replies:t('mail-compose-signature-replies')}));

  const hashKey=createMemo(()=>JSON.stringify([includeFileHashes(),attachments(),app.accountId(),composerAuthority(),downloadUrl()]));
  const hashesReady=()=>!includeFileHashes()||(hashResult()?.key===hashKey()&&!hashResult()?.error);
  const checksumText=()=>includeFileHashes()&&hashesReady()?hashResult()?.manifest??'':'';
  const basePlaintext=()=>placeChecksumText(body(),checksumText(),quoteLanguageAnchor());
  const outgoingPlaintext=()=>basePlaintext()+noticePlaintext();
  createEffect(()=>{
    const key=hashKey();if(!includeFileHashes()){setHashResult(null);return;}
    const files=attachments().map(file=>({...file}));const template=downloadUrl();const account=app.accountId();
    setHashResult(null);if(!files.length){setHashResult({key,manifest:'',error:false});return;}
    if(!template||!account||!ownsDraft())return;
    const controller=new AbortController();onCleanup(()=>controller.abort());
    void attachmentChecksumBlock(files,template,account,controller.signal,maxUploadSize()).then(block=>{
      if(!controller.signal.aborted&&ownsDraft()&&hashKey()===key)setHashResult({key,manifest:block.text,html:block.html,error:false});
    },()=>{if(!controller.signal.aborted&&ownsDraft()&&hashKey()===key)setHashResult({key,manifest:'',error:true});});
  });

  /** The signature the send appends by itself: the sending identity's, unless
   *  the picker already put it in the body, and never on an encrypted or signed
   *  send — there the body is ciphertext or a clear-signed block, and anything
   *  appended after it would sit outside the encryption or break the signature. */
  const signatureIdentity=createMemo(()=>customFrom()?null:identity()??app.identities().find(item=>item.email.trim().toLowerCase()===app.me()?.username?.trim().toLowerCase())??null);
  const assignedBodySignature = createMemo<ComposeSignature | null>(() => {
    const id=signatureIdentity();
    if (id === null) return null;
    return assignedSignature(id,replyContext());
  });
  const autoSignature = createMemo<ComposeSignature | null>(() => {
    const sig=assignedBodySignature();
    if (sig === null || insertedSignatures().has(sig.id)||insertedSignatures().has(sig.identityId??sig.id)||insertedSignatures().has(identityId())) return null;
    const cs = cryptoState();
    if (cs !== null && (cs.encrypt || cs.sign)) return null;
    return sig;
  });
  void loadCatalog('notices');
  const [noticeMode,setNoticeMode]=createSignal<NoticeChoice['mode']>('auto');
  const [noticeIds,setNoticeIds]=createSignal<string[]>([]);
  const noticeTemplates=()=>{const rows=settings()['mail.notices.templates']?.value;return validMessageNotices(rows)?rows:[];};
  const noticesEnabled=()=>settings()['mail.notices.enabled']?.value!==false;
  const applicableNotices=createMemo(()=>noticesEnabled()?matchingNotices(noticeTemplates(),{identityId:customFrom()?'':identity()?.id??'',sender:effectiveSenderAddress(),recipients:parseRecipients([to(),cc(),bcc()].join(',')).map(value=>value.email),kind:initial?.mode==='forward'?'forward':replyContext()?'reply':'new',subject:subject(),body:body(),internalDomains:Array.isArray(settings()['mail.trustedRecipientDomains']?.value)?settings()['mail.trustedRecipientDomains']!.value as string[]:[]},{mode:noticeMode(),ids:noticeIds()}):[]);
  const noticePlaintext=()=>applicableNotices().map(row=>`\n\n${row.text}`).join('');
  const signatureScope=()=>JSON.stringify([identityId(),customFrom(),fromOverride(),replyContext(),autoSignature(),applicableNotices()]);
  const sendingSelection=()=>JSON.stringify([app.accountId(),composerAuthority()?.generation,draftId,identity()?.id,identity()?.email,identity()?.submissionIdentityId??identity()?.id,customFrom(),fromOverride(),replyContext()]);

  /** "Record when this message is opened" is offered only when the server has
   *  open tracking on and the message is neither encrypted nor signed (the
   *  image would sit outside the encryption or break the signature). */
  const trackingAvailable = createMemo(() => {
    if (!trackingAllowed() || !richMode() || editorApi() === null) return false;
    const cs = cryptoState();
    return !(cs !== null && (cs.encrypt || cs.sign));
  });

  /** Stored HTML signatures keep their native email layout when appended. The
   * HTML sanitizer remains the boundary, independently of the visual schema. */
  async function signatureBlock(sig: ComposeSignature): Promise<string> {
    if (sig.html !== null && sig.html !== '') {
        const {normalizeHtmlSource} = await import('./compose/htmlSource.ts');
        // Embedded images become inline images of this draft (t49), sent as `cid:` parts.
        const html = await embedSignatureImages(sig.html, files=>uploadInline(files,true));
        if(embeddedImageSources(html).length)throw new Error('Signature image upload failed');
        return (await normalizeHtmlSource(html,ownedCids())).html;
    }
    return plainToHtml(sig.text);
  }

  async function signaturePlain(sig: ComposeSignature): Promise<string> {
    if(sig.plainText?.trim())return sig.plainText;
    if (sig.html) {
      try { return htmlToText(sig.html); } catch { /* Plain fallback remains inert. */ }
    }
    return sig.text;
  }

  const [signatureManager,setSignatureManager]=createSignal(false);
  const [signatureLibrary,setSignatureLibrary]=createSignal<{generation:number;items:Signature[]}>();
  const [signatureLibraryRequest,requestSignatureLibrary]=createSignal(0);
  const [signatureLibraryLoading,setSignatureLibraryLoading]=createSignal(false);
  createEffect(on([signatureLibraryRequest,identityChange,composerAuthority],([requested,,owner])=>{
    setSignatureLibraryLoading(false);
    if(!requested||!owner?.storageAuthority||owner.id!==app.accountId()||!ownsDraft()||isOffline())return;
    let active=true;
    onCleanup(()=>{active=false;});
    setSignatureLibraryLoading(true);
    void import('../screens/Settings/service.ts').then(({SettingsService})=>{
      if(active&&preferenceAccountIsCurrent(owner))return new SettingsService().listSignatures();
      return undefined;
    }).then(items=>{
      if(items&&active&&preferenceAccountIsCurrent(owner)&&ownsDraft())setSignatureLibrary({generation:owner.generation,items});
    }).catch(()=>undefined).finally(()=>{if(active)setSignatureLibraryLoading(false);});
  }));
  const openSignatureLibrary=()=>requestSignatureLibrary(request=>request+1);
  const renderedSignatureBodies = new Set<string>();
  const renderedPlainSignatures = new Set<string>();
  const renderedSignatureCids = new Set<string>();
  let signatureReturnTo:HTMLElement|null=null;
  const signatureGroups=createMemo<SignatureMenuGroup[]>(()=>{
    const groups=app.identities().map(id=>({
      identityId:id.id,name:id.name||id.email,current:id.id===signatureIdentity()?.id,
      items:signatures().filter(sig=>sig.identityId===id.id).map(sig=>({sig,isDefault:assignedSignature(id,replyContext())?.id===sig.id})),
    }));
    const library=signatureLibrary();
    if(library&&library.generation===composerAuthority()?.generation){
      const items=library.items.map(template=>{
        const html=template.format==='plain'?null:template.html??null;
        const text=template.text??(html?htmlToText(html):template.body);
        const sig:ComposeSignature={id:`account-signature:${template.name}`,name:template.name,text,plainText:text,html,format:template.format??(html?'html':'plain')};
        return {sig,isDefault:template.isDefault};
      });
      groups.unshift({identityId:'',name:t('sig-account-library'),current:false,items});
    }
    return groups;
  });
  const signatureController=createSignatureController({
    captureAuthority:()=>{const key=sendingSelection(),rich=richMode();return ()=>ownsDraft()&&sendingSelection()===key&&richMode()===rich;},
    richMode,bodyHtml,body,
    setHtml:html=>{
      if(!ownsDraft())throw new Error('Draft authority changed');
      const api=editorApi();
      if(api?.replaceHtml)api.replaceHtml(html,true);else if(api)api.setHtml(html);else setBodyHtml(html);
    },
    setPlain:text=>{
      if(!ownsDraft())throw new Error('Draft authority changed');
      const selection=plainArea?[plainArea.selectionStart,plainArea.selectionEnd] as const:undefined;
      setBody(text);setBodyHtml(plainToHtml(text));
      if(selection)plainArea?.setSelectionRange(...selection);
    },
    insertAtCursor:(html,text)=>insertBlock(html,text),
    renderHtml:async sig=>{
      const html=await signatureBlock(sig);
      if(!ownsDraft())throw new Error('Draft authority changed');
      renderedSignatureBodies.add(draftBodyContent(html));
      renderedPlainSignatures.add(draftPlainContent(sig.plainText?.trim() ? sig.plainText : sig.text));
      if(sig.format==='html'&&!sourceMode())changeFormat('html');
      return html;
    },
    renderPlain:async sig=>{
      const plain=await signaturePlain(sig);
      renderedPlainSignatures.add(draftPlainContent(plain));
      return plain;
    },variants:signatures,
    defaultFor:id=>{if(customFrom())return null;const item=app.identities().find(value=>value.id===id);return item?assignedSignature(item,replyContext()):null;},
    identityId:()=>signatureIdentity()?.id??identityId(),quoteAnchor:()=>imageOffer?.anchor??(initial&&initial.mode!='new'?initial.bodyText.trim().split('\n')[0]:undefined),quoteKind:()=>imageOffer?.kind,
    defaultPosition:()=>settings()['mail.signaturePosition']?.value==='end'?'end':'above-quote',
    positionLocked:()=>settings()['mail.signaturePosition']?.locked===true,
    markInserted:sig=>setInsertedSignatures(prev=>new Set(prev).add(sig.id).add(sig.identityId??sig.id).add(identityId())),
    markRemoved:id=>setInsertedSignatures(prev=>new Set(prev).add(id).add(identityId())),
  });
  let previousSignatureIdentity=signatureIdentity()?.id??'';
  createEffect(on(()=>signatureIdentity()?.id??'',next=>{
    const previous=previousSignatureIdentity;previousSignatureIdentity=next;
    if(previous&&previous!==next)void signatureController.identityChanged(previous,next).catch(()=>setError(t('mail-compose-html-failed')));
  }));

  function hasAuthoredBody():boolean {
    const applied=signatureController.applied();if(!applied||applied.edited)return body().trim()!=='';
    if(!richMode())return removeSignaturePlain(body(),imageOffer?.anchor).trim()!=='';
    const remainder=inertBody(removeSignatureHtml(bodyHtml(),applied.sig.text));
    return (remainder.textContent??'').trim()!==''||remainder.querySelector('img,table,hr,video,audio')!==null;
  }

  function draftHasMeaningfulContent():boolean {
    if ([to(),cc(),bcc(),subject()].some(value=>value.trim()!=='') ||
      attachments().length || inlineImages().some(image=>!renderedSignatureCids.has(image.cid)) ||
      tagIds().length || draftOptionsEdited() || replyToEdited() || draftSource() || sendAt() ||
      cryptoState()?.sign || cryptoState()?.encrypt) return true;
    if (richMode()) {
      const hasPlainText=body().trim()!=='';
      if(hasPlainText&&renderedSignatureBodies.size===0)return true;
      const html=bodyHtml(),content=html ? draftBodyContent(html) : '';
      return content==='' ? hasPlainText : !renderedSignatureBodies.has(content);
    }
    if (body().trim()==='') return false;
    const anchor=imageOffer?.anchor;
    const signature=plainSignatureText(body(),anchor);
    return signature===null || !renderedPlainSignatures.has(draftPlainContent(signature)) ||
      removeSignaturePlain(body(),anchor).trim()!=='';
  }

  function clearMessageBody():void {
    if(busy()||signatureController.busy()||!ownsDraft())return;
    const previous={text:body(),html:bodyHtml(),signatures:new Set(insertedSignatures())},owner=sendingSelection();
    const sig=assignedBodySignature();
    setInsertedSignatures(values=>new Set(values).add(identityId()).add(sig?.id??identityId()));
    const replace=(html:string,text:string):void=>{
      const api=editorApi();
      if(richMode()&&api){if(api.replaceHtml)api.replaceHtml(html);else api.setHtml(html);}
      setBodyHtml(html);setBody(text);
    };
    replace('','');
    toast.info(t('mail-compose-body-cleared'),{action:{label:t('mail-undo-action'),run:()=>{
      if(!ownsDraft()||sendingSelection()!==owner)return;
      if(body().trim()!==''||/<(?:img|table|hr|video|audio)\b/i.test(bodyHtml())){toast.warning(t('mail-compose-body-clear-undo-changed'));return;}
      replace(previous.html,previous.text);setInsertedSignatures(previous.signatures);
    }}});
    editorApi()?.focus?.();if(!richMode())plainArea?.focus();
  }

  /** Resume a locally auto-saved draft (W9) into this composer. */
  function resumeDraft(d: StoredDraft, refresh=false): void {
    if(discardCurrentBusy()||sent)return;
    const owner=preferenceAccount();
    if (d.accountId !== app.accountId() || !owner || owner.id!==d.accountId || !preferenceAccountIsCurrent(owner) || !owner.storageAuthority || d.storageAuthority!==owner.storageAuthority) return;
    if(!refresh){
      remoteWriter?.dispose();remoteWriter=undefined;remoteWriterId='';
      resumedUncertain=d.serverStatus==='uncertain';
      resumedOperation=d.serverOperationId;
      resumedConfirmed=d.serverStatus==='saved'?draftEditorState(d):undefined;
      setRemoteStatus(resumedUncertain?'uncertain':'idle');
    }
    pendingDraft=undefined;
    setRemoteSaveProblem(undefined);
    setRemoteCleanupPending(false);setRemoteDiscardPending(false);
    const differentDraft=draftId!==d.id;
    if(differentDraft){
      offerAbort?.abort();
      setOfferState('dismissed');
      quoteBeforePlain=undefined;
    }
    draftId = d.id;
    setSendOutcomeUnknown(d.sendOutcomeUnknown===true);
    setRemoteRevision(d.serverRevision??null);
    if(!refresh){
      props.onDraftIdChange?.(draftId);
      setExpanded(true);
    }
    identityTouched = true;automaticVirtualSender = undefined;cancelReplySender();setAutoPick(null);setIdentityId(d.identityId ?? '');
    setFromOverride(d.fromOverride ?? '');
    setImportance(d.importance ?? 'normal');
    setTagIds(composeLabelIds(d.tagIds));
    setCustomFrom(d.fromOverride !== undefined);
    setInsertedSignatures(new Set(d.insertedSignatures ?? []));
    setNoticeMode(d.noticeMode??'auto');setNoticeIds(d.noticeIds??[]);
    setTo(d.to);
    setCc(d.cc ?? '');
    bccEdited=true;setBcc(d.bcc ?? '');
    setCcBccOpen((d.cc ?? '') !== '' || (d.bcc ?? '') !== '');
    setThreading({ inReplyTo: d.inReplyTo ?? [], references: d.references ?? [] });
    setDraftSource(d.source);
    setReplyContext(d.source?.keyword==='$answered');
    setSubject(d.subject);
    setRequestReceipt(d.requestReceipt === true);
    setRequestDelivery(d.requestDeliveryReceipt === true);
    trackingEdited=true;setTrackOpensValue(d.openTracking === true);
    const images = (d.inline ?? []).map((i) => ({ ...i, previewUrl: null }));
    for (const image of inlineImages()) if (image.previewUrl) URL.revokeObjectURL(image.previewUrl);
    setInlineImages(images);
    setAttachments(d.attachments ?? []);
    setIncludeFileHashes(d.includeFileHashes===true);setAttachPublicKey(d.attachPublicKey===true);setSentCopyFolder(d.sentMailboxId??'');
    setReplyToEdited(d.replyTo!==undefined);setReplyToText(d.replyTo??'');setReplyToToggled(d.replyTo!==undefined);
    setMsgOpts(parseHeaderOptions(d.messageOptions??''));
    if(!refresh)setSendAt('');
    const nextRich=d.bodyFormat!=='plain',nextNative=nextRich&&d.editorMode!=='rich';
    const changingEditor=nextRich!==richMode()||nextNative!==sourceMode()||(nextNative&&differentDraft);
    const restored=splitLayout(d.bodyHtml);
    batch(()=>{if(changingEditor)setEditorApi(null);setHtmlDraftId(d.id);setSourceMode(nextNative);setRichMode(nextRich);setBody(d.bodyText);setBodyHtml(restored.html);setInheritLetter(false);setLayout(restored.layout);});
    const api = editorApi();
    if (!changingEditor&&nextRich&&api!==null)api.setHtml(restored.html);
    if(!refresh)setDraftsOpen(false);
    void loadPreviews(images);
    if(!refresh)setLiveDraftVersion(value=>value+1);
  }

  /** Fetch a local preview for each image of a resumed draft (its uploaded
   *  blob, through the authenticated download route). An image whose blob is
   *  gone shows its name as alt text. */
  async function loadPreviews(images: InlineImage[]): Promise<void> {
    const acct = app.accountId();
    const id = draftId;
    const current = () => draftId === id && ownsDraft() && app.accountId() === acct;
    if (acct === null) return;
    // A draft resumed before the session probe has landed has no download
    // template yet: ask the (cached) session for it instead of giving up.
    let template = downloadUrl();
    if (template === null) { try { template = (await jmapClient.session()).downloadUrl; } catch { return; } }
    if (!current()) return;
    for (const img of images) {
      try {
        const url = await fetchObjectUrl(
          buildDownloadUrl(template, { accountId: acct, blobId: img.blobId, name: img.name, mime: img.type }),
        );
        if (!current()) { URL.revokeObjectURL(url); return; }
        const target = inlineImages().find(image => image.cid === img.cid && image.blobId === img.blobId);
        if (!target) { URL.revokeObjectURL(url); continue; }
        if (target.previewUrl) URL.revokeObjectURL(target.previewUrl);
        setInlineImages(cur => cur.map(image => image === target ? { ...image, previewUrl: url } : image));
      } catch {
        // The blob is no longer there; the image keeps its alt text.
      }
    }
    if (current()) editorApi()?.refreshImages();
  }

  /** Upload image files for the body (button, paste or drop). Each refused or
   *  failed file is named; the others are placed. */
  async function uploadInline(files: File[], fromSignature=false): Promise<{ cid: string; alt: string }[]> {
    const url = uploadUrl();
    const acct = app.accountId();
    if (url === null || acct === null) {
      setInlineError(t('mail-compose-upload-unavailable'));
      return [];
    }
    setInlineError(null);
    const max = maxUploadSize();
    const placed: { cid: string; alt: string }[] = [];
    for (const file of files) {
      const refusal = inlineRefusal(file, max);
      if (refusal === 'type') {
        setInlineError(t('mail-compose-image-type', { name: isolate(file.name) }));
        continue;
      }
      if (refusal === 'size') {
        setInlineError(
          t('mail-compose-upload-too-large', {
            name: isolate(file.name),
            size: megabytes(file.size),
            max: megabytes(max),
          }),
        );
        continue;
      }
      try {
        if (!ownsDraft() || app.accountId() !== acct) return [];
        const up = await uploadBlob(url, acct, file);
        if (!ownsDraft() || app.accountId() !== acct) return [];
        const cid = newCid();
        const previewUrl = URL.createObjectURL(file);
        if(fromSignature)renderedSignatureCids.add(cid);
        setInlineImages((cur) => [
          ...cur,
          { cid, blobId: up.blobId, type: file.type, name: file.name, size: up.size, previewUrl },
        ]);
        placed.push({ cid, alt: file.name });
      } catch {
        setInlineError(t('mail-compose-upload-failed', { name: isolate(file.name) }));
      }
    }
    return placed;
  }

  /** Discard a stored draft and refresh the list (W9). */
  async function discardDraft(id: string): Promise<boolean> {
    if(id===draftId)return discardCurrentDraft(false);
    const stored=listDrafts(app.accountId(),localDraftAuthority()).find(draft=>draft.id===id);
    if(stored?.serverRevision||stored?.serverStatus==='uncertain'||remoteDrafts().some(draft=>draft.id===id)){
      const deleted=await discardRemoteDraft({id,revision:stored?.serverRevision??null,status:stored?.serverStatus==='uncertain'||!stored?.serverRevision?'uncertain':undefined,operationId:stored?.serverOperationId});
      if(deleted)setDrafts(listDrafts(app.accountId(),localDraftAuthority()));
      return deleted;
    }
    deleteDraft(id, app.accountId(),localDraftAuthority());
    setDrafts(listDrafts(app.accountId(),localDraftAuthority()));
    return true;
  }
  function forgetDraftCopy(draft:StoredDraft):void{
    if(!ownsDraft()||draftId===draft.id||app.accountId()!==draft.accountId||localDraftAuthority()!==draft.storageAuthority)return;
    const stored=listDrafts(draft.accountId,draft.storageAuthority).find(row=>row.id===draft.id);
    if(stored?.savedAt!==draft.savedAt||stored.serverOperationId!==draft.serverOperationId){remoteFailure('draftConflict');return;}
    deleteDraft(draft.id,draft.accountId,draft.storageAuthority,{localOnly:true});
    setDrafts(listDrafts(draft.accountId,draft.storageAuthority));
  }

  /** Open the Drafts drawer, refreshing the list from storage first (W9). */
  function openDrafts(): void {
    setDrafts(listDrafts(app.accountId(),localDraftAuthority()));
    setDraftsOpen(true);void refreshRemoteDrafts();
  }

  /** Open the recall panel, refreshing the server-held submission queue (W10). */
  function openRecall(): void {
    setRecallOpen(true);setRecallError(false);
    void app.refreshOutbox().catch(()=>{if(ownsDraft())setRecallError(true);});
  }

  /** Recall (cancel) a still-holding / scheduled submission before it dispatches. */
  function recallSubmission(id: string): void {
    if(recallBusy())return;
    setRecallBusy(true);setRecallError(false);
    void app.cancelOutbox(id).then(() => app.refreshOutbox()).catch(()=>{if(ownsDraft())setRecallError(true);}).finally(()=>{if(ownsDraft())setRecallBusy(false);});
  }

  function draftFailureMessage(code:string):string {
    return t(code==='draftSaveUncertain'?'mail-draft-uncertain':code==='draftConflict'?'mail-draft-conflict':code==='draftCleanupPending'?'mail-draft-cleanup-pending':code==='draftDiscardPending'?'mail-draft-discard-pending':code==='draftLimit'?'mail-draft-limit':'mail-draft-save-failed');
  }
  function remoteFailure(code:string):void {
    if(ownsDraft())toast.error(draftFailureMessage(code));
  }
  function discardFailureMessage(error:unknown):string {
    const code=error instanceof DraftSaveError?error.code:'';
    return code==='draftSaveUncertain'?t('mail-draft-discard-save-unconfirmed'):draftFailureMessage(['draftConflict','draftCleanupPending'].includes(code)?code:'draftDiscardPending');
  }
  async function refreshRemoteDrafts():Promise<void>{
    const owner=composerAuthority();if(!owner?.storageAuthority||!ownsDraft()||remoteLoading()||isOffline())return;
    setRemoteLoading(true);setRemoteListFailed(false);
    try{const result=await accountDraftApi(owner,remoteAbort?.signal).list();if(!ownsDraft())return;setRemoteReady(result.supported);setRemoteDrafts(result.items);if(!result.supported&&!remoteWriter)setRemoteStatus('unsupported');}
    catch{if(ownsDraft())setRemoteListFailed(true);}
    finally{if(ownsDraft())setRemoteLoading(false);}
  }
  async function resumeRemoteDraft(id:string):Promise<void>{
    const owner=composerAuthority();if(!owner?.storageAuthority||!ownsDraft()||remoteLoading()||discardCurrentBusy())return;
    if(id===draftId){setDraftsOpen(false);return;}
    const previousId=draftId;
    setRemoteLoading(true);
    try{const document=await accountDraftApi(owner,remoteAbort?.signal).load(id);if(previousId!==draftId||!await preserveBeforeSwitch())return;
      const local=localAccountDraft(document);if(document.revision)local.serverRevision=document.revision;
      resumeDraft(local);ensureRemoteWriter();remoteWriter?.resume(document);
      setRemoteCleanupPending(document.cleanupPending);
    }catch{if(ownsDraft())toast.error(t('mail-draft-load-failed'));}finally{if(ownsDraft())setRemoteLoading(false);}
  }
  async function preserveBeforeSwitch():Promise<boolean>{
    const id=draftId;
    const canSwitch=()=>id===draftId&&ownsDraft()&&!sent&&!busy()&&!uploading()&&!discardCurrentOpen()&&!discardCurrentBusy();
    if(!canSwitch())return false;
    await editorApi()?.whenReady?.().catch(()=>undefined);
    if(!canSwitch())return false;
    const snapshot=currentDraftSnapshot();
    if(!snapshot)return true;
    const reason=unsavedCloseReason();
    if(reason&&reason!=='mail-compose-encrypted-storage-unavailable'){toast.warning(t(reason));return false;}
    saveDraft(remoteWriter?.isBusy()?{...snapshot,serverStatus:'uncertain'}:snapshot,{allowEmpty:true});
    await flushDrafts();
    if(!canSwitch())return false;
    if(draftPersistenceState()!=='unavailable'||remoteStatus()==='saved')return true;
    toast.warning(t('mail-compose-encrypted-storage-unavailable'));
    return listDrafts(snapshot.accountId,snapshot.storageAuthority).some(row=>row.id===id);
  }
  async function openLocalDraft(draft:StoredDraft):Promise<void>{
    if(draft.id===draftId){setDraftsOpen(false);return;}
    if(!await preserveBeforeSwitch())return;
    resumeDraft(draft);
  }
  async function discardRemoteDraft(document:Pick<AccountDraftDocument,'id'|'revision'>&{status?:string|undefined;operationId?:string|undefined}):Promise<boolean>{
    const owner=composerAuthority();if(!owner?.storageAuthority||!ownsDraft()||remoteLoading())return false;
    if(draftId===document.id)return discardCurrentDraft(false,document.operationId);
    const stored=()=>listDrafts(owner.id,owner.storageAuthority).find(row=>row.id===document.id);
    const before=stored();
    setRemoteLoading(true);
    try{
      const api=accountDraftApi(owner,remoteAbort?.signal);
      const result=document.status==='uncertain'?await api.discardUnconfirmed(document.id,document.revision,document.operationId):await api.discard(document.id,document.revision);
      if(!result.deleted)throw new Error('draftDiscardPending');
      if(!ownsDraft())return false;
      if(stored()===before)deleteDraft(document.id,owner.id,owner.storageAuthority);
      setRemoteDrafts(rows=>rows.filter(row=>row.id!==document.id));
      void app.refreshFolders().catch(()=>undefined);
      return true;
    }catch(error){
      if(ownsDraft())toast.error(discardFailureMessage(error));
      return false;
    }finally{if(ownsDraft())setRemoteLoading(false);}
  }
  async function discardCurrentDraft(showProgress=false,selectedOperation?:string):Promise<boolean>{
    if(!ownsDraft()||sent||busy()||uploading()||discardCurrentBusy())return false;
    const owner=composerAuthority();
    const id=draftId;
    const writer=remoteWriter;
    const current=()=>ownsDraft()&&draftId===id&&remoteWriter===writer;
    setDiscardCurrentBusy(true);writer?.suspend(true);
    const notice=showProgress?toast.info(t('mail-draft-discarding'),{busy:true,duration:Infinity,testId:'draft-discard-progress'}):undefined;
    try{
      await writer?.settled();
      if(!current())return false;
      // Include our own completed save. The server compares the revision and
      // treats an already-removed draft as a successful deletion.
      const expectedRevision=accountDraftRevision();
      const unconfirmed=remoteStatus()==='uncertain'||remoteStatus()==='conflict';
      const verifyAccount=expectedRevision!==null||unconfirmed;
      if(verifyAccount){
        if(!owner?.storageAuthority)return false;
        const api=accountDraftApi(owner,remoteAbort?.signal);
        const result=unconfirmed?await api.discardUnconfirmed(id,expectedRevision,writer?.operation()??resumedOperation??selectedOperation):await api.discard(id,expectedRevision);
        if(!result.deleted)throw new Error('draftDiscardPending');
        if(!current())return false;
      }
      pendingDraft=undefined;
      sent=true;allowRecoveryClose=true;
      deleteDraft(id,draftAccount,draftAuthority?.storageAuthority);
      releaseLiveReply();
      if(verifyAccount){
        setRemoteDrafts(rows=>rows.filter(row=>row.id!==id));
        void app.refreshFolders().catch(()=>undefined);
      }
      props.onDraftDiscarded?.();
      props.onClose();
      return true;
    }
    catch(error){
      // The composer stays open. Record what the server said is still pending,
      // so Send explains it here instead of being refused by the server.
      if(current()&&error instanceof DraftSaveError){
        if(error.code==='draftDiscardPending')setRemoteDiscardPending(true);
        else if(error.code==='draftCleanupPending')setRemoteCleanupPending(true);
        else if(error.code==='draftConflict')void writer?.refresh();
      }
      throw error;
    }
    finally{
      if(notice)toast.dismiss(notice);
      setDiscardCurrentBusy(false);
      if(sent)setDiscardCurrentOpen(false);
      if(!sent&&current())writer?.suspend(busy()||sendOutcomeUnknown()||protectedDraft()||discardCurrentOpen()||isOffline());
    }
  }
  /** The saved revision to present to the server. The writer can hold a newer one than the signal (read back after a conflict or while reconciling) before its next save completes. */
  const accountDraftRevision=():string|null=>remoteWriter&&remoteWriterId===draftId?remoteWriter.revision():remoteRevision();
  function ensureRemoteWriter():void{
    const owner=composerAuthority();if(!remoteReady()||protectedDraft()||!owner?.storageAuthority||!ownsDraft()||sent||discardCurrentBusy())return;
    if(remoteWriter&&remoteWriterId===draftId)return;
    remoteWriter?.dispose();remoteWriterId=draftId;
    remoteWriter=createDraftAutosave({id:draftId,transport:accountDraftApi(owner,remoteAbort?.signal),current:()=>ownsDraft()&&preferenceAccountIsCurrent(owner)&&!sent,status:setRemoteStatus,failure:setRemoteSaveProblem,beforeRefresh:async()=>{
      try{await editorApi()?.whenReady?.();}catch{return false;}
      return !draftCommandBusy()&&!protectedDraft()&&!sendOutcomeUnknown()&&!recipientComposing();
    },updated:document=>{
      batch(()=>resumeDraft(localAccountDraft(document),true));
    },saved:(before,document)=>{
      setRemoteRevision(document.revision);
      setRemoteCleanupPending(document.cleanupPending);setRemoteDiscardPending(false);
      void app.refreshFolders();
      const rebound=new Map<string,{blobId:string;size:number}>();
      before.attachments.forEach((file,index)=>{const saved=document.state?.attachments[index];if(saved)rebound.set(file.blobId,saved);});
      before.inline.forEach(file=>{const saved=document.state?.inline.find(value=>value.cid===file.cid);if(saved)rebound.set(file.blobId,saved);});
      setAttachments(files=>files.map(file=>{const saved=rebound.get(file.blobId);return saved?{...file,blobId:saved.blobId,size:saved.size}:file;}));
      setInlineImages(files=>files.map(file=>{const saved=rebound.get(file.blobId);return saved?{...file,blobId:saved.blobId,size:saved.size}:file;}));
    }});
    remoteWriter.suspend(busy()||sendOutcomeUnknown()||discardCurrentOpen()||isOffline());
    remoteWriter.seedRevision(remoteRevision(),resumedConfirmed);
    resumedConfirmed=undefined;
    if(resumedUncertain)remoteWriter.seedUncertain();
  }
  let allowRecoveryClose=false;
  /** Why closing now would lose the message (it is never stored), or null when a draft keeps it. */
  function unsavedCloseReason():string|null{
    if(!pendingDraft&&!remoteRevision()&&!remoteWriter?.hasPending()&&!draftHasMeaningfulContent())return null;
    if(protectedDraft())return 'mail-draft-close-protected';
    if(!draftAuthority?.storageAuthority)return 'mail-draft-close-unstored';
    if(draftPersistenceState()==='unavailable'&&remoteStatus()!=='saved')return 'mail-compose-encrypted-storage-unavailable';
    return null;
  }
  function confirmUnsavedClose(reason:string):Promise<boolean>{
    // The composer may be in a detached window: bring that window forward, the dialog opens there.
    const view=backdropEl?.ownerDocument.defaultView;if(view&&view!==window)view.focus();
    return new Promise(resolve=>setClosePrompt({body:t(reason),answer:leave=>{setClosePrompt(null);resolve(leave);}}));
  }
  onCleanup(()=>closePrompt()?.answer(false));
  async function beforeDraftClose(discard=false):Promise<boolean>{
    if(sent||allowRecoveryClose||!ownsDraft())return true;
    if(closePrompt()||discardCurrentBusy())return false;
    try{await editorApi()?.whenReady?.();}catch{/* The last valid editor snapshot remains recoverable. */}
    if(sent||allowRecoveryClose||!ownsDraft())return true;
    if(discardCurrentBusy())return false;
    const final=currentDraftSnapshot();if(final&&!protectedDraft())pendingDraft=final;
    const reason=unsavedCloseReason();
    if(reason)return discard||confirmUnsavedClose(reason);
    // Closing is a local operation. A slow or failed account save must never trap
    // the composer; retain the latest editor state before aborting its writer.
    // An in-flight mutation may have reached the server, so require reconciliation
    // on resume rather than replaying it against a potentially stale revision.
    if(pendingDraft&&ownsDraft()){
      if(remoteWriter?.isBusy()||remoteStatus()==='uncertain'||remoteStatus()==='conflict')pendingDraft={...pendingDraft,serverStatus:'uncertain'};
      saveDraft(pendingDraft,{allowEmpty:true});
      await flushDrafts();
      if(sent||allowRecoveryClose||!ownsDraft())return true;
      if(discardCurrentBusy())return false;
      if(draftPersistenceState()==='unavailable'&&remoteStatus()!=='saved')return discard||confirmUnsavedClose('mail-compose-encrypted-storage-unavailable');
    }
    remoteWriter?.dispose();remoteAbort?.abort();
    return true;
  }
  async function closeWithDraftSave():Promise<void>{if(await beforeDraftClose())props.onClose();}
  onMount(()=>props.registerBeforeClose?.(beforeDraftClose,()=>!sent&&!allowRecoveryClose&&ownsDraft()&&unsavedCloseReason()!==null));
  // W9 auto-save: persist every changed snapshot of the composition to local storage so a
  // closed / refreshed composer can be resumed. Empty compositions are skipped
  // by default. Compositions quoting decrypted text stay out of draft recovery.
  onMount(() => setDrafts(listDrafts(app.accountId(),localDraftAuthority())));
  let pendingDraft:StoredDraft | undefined;
  let sent=false;
  let draftAccount=app.accountId();
  let draftAuthority=app.accountId()===composerAuthority()?.id?composerAuthority():null;
  let draftDisposed=false;
  const ownsDraft=()=>!draftDisposed && app.accountId()===draftAccount && (draftAuthority===null || preferenceAccountIsCurrent(draftAuthority));
  createEffect(()=>{
    liveDraftVersion();const source=draftSource(),owner=composerAuthority(),account=app.accountId();
    if(sent||!owner||owner.id!==account||!ownsDraft())return;
    const release=registerLiveReplyDraft(owner,draftId,source,discardCurrentDraft);releaseLiveReply=release;onCleanup(release);
    onCleanup(registerDraftPreview(owner,draftId,currentDraftSnapshot));
  });
  let resumedWorkspaceDraft=false;
  const [signatureDraftReady,setSignatureDraftReady]=createSignal(false);
  createEffect(()=>{
    const account=app.accountId(),owner=composerAuthority();
    if(resumedWorkspaceDraft||!account||!owner||owner.id!==account||!preferenceAccountIsCurrent(owner))return;
    resumedWorkspaceDraft=true;
    const saved=props.resumeDraftId?listDrafts(account,localDraftAuthority()).find(draft=>draft.id===props.resumeDraftId):undefined;
    if(saved)resumeDraft(saved);
    setSignatureDraftReady(true);
    props.onDraftIdChange?.(draftId);
    props.registerDraftDiscard?.(()=>setDiscardCurrentOpen(true));
  });
  let automaticSignatureAttempt='';
  // The assigned signature is real, editable message content before Send.
  createEffect(()=>{
    const sig=assignedBodySignature(),applied=signatureController.applied(),api=editorApi();
    if(!signatureDraftReady()||!sig||!ownsDraft()||busy()||signatureController.busy()||(richMode()&&!api))return;
    if(richMode()&&sig.html&&embeddedImageSources(sig.html).length&&uploadUrl()===null)return;
    if(insertedSignatures().has(sig.id)||insertedSignatures().has(sig.identityId??sig.id)||insertedSignatures().has(identityId()))return;
    if(applied){setInsertedSignatures(previous=>new Set(previous).add(sig.id).add(sig.identityId??sig.id).add(identityId()));return;}
    const owner=sendingSelection(),key=JSON.stringify([owner,sig,richMode()]);if(automaticSignatureAttempt===key)return;automaticSignatureAttempt=key;
    const rich=richMode();
    void signatureController.apply(sig).catch(()=>{if(ownsDraft()&&sendingSelection()===owner&&richMode()===rich&&assignedBodySignature()?.id===sig.id)setError(t('mail-compose-html-failed'));});
  });
  createEffect(()=>{const value=subject();if(ownsDraft()&&draftAccount)props.onSubjectChange?.(value);});
  createEffect(() => {
    const account = app.accountId(),owner=composerAuthority();
    if(!draftAuthority&&owner?.id===account){draftAuthority=owner;setDrafts(listDrafts(account,owner.storageAuthority));}
    if (draftAccount === null && account !== null) { draftAccount = account; draftAuthority=owner; setDrafts(listDrafts(account,localDraftAuthority())); }
    if (account !== draftAccount || (draftAuthority && !preferenceAccountIsCurrent(draftAuthority))) {
      remoteWriter?.dispose();remoteAbort?.abort();
       pendingDraft=undefined;
      setTo('');setCc('');setBcc('');setSubject('');setBody('');setBodyHtml('');setIdentityId('');setFromOverride('');setCustomFrom(false);
      for (const image of inlineImages()) if (image.previewUrl) URL.revokeObjectURL(image.previewUrl);
      setInlineImages([]);setAttachments([]);setTagIds([]);setDrafts([]);props.onClose();
    }
  });
  function currentDraftSnapshot(force=false):StoredDraft|null {
    const account=app.accountId();if(!account||sent||!ownsDraft())return null;
    if(!force&&pendingDraft?.id!==draftId&&!remoteRevision()&&settings()['mail.saveEmptyDrafts']?.value!==true&&
      !listDrafts(account,localDraftAuthority()).some(row=>row.id===draftId)&&!draftHasMeaningfulContent())return null;
    const operation=remoteWriter?.operation()??resumedOperation;
    return {
      id: draftId,
      accountId: account,
      storageAuthority:draftAuthority?.storageAuthority??'',
      ...(draftSource()?{source:draftSource()!}:{}),
      ...(remoteRevision()?{serverRevision:remoteRevision()!}:{}),
      ...(['uncertain','saving','conflict'].includes(remoteStatus())?{serverStatus:'uncertain' as const}:{}),
      ...(['uncertain','saving'].includes(remoteStatus())&&operation?{serverOperationId:operation}:{}),
      identityId: identityId(),
      importance:importance(),
      ...(featureOn('labels') && tagIds().length ? { tagIds: [...tagIds()] } : {}),
      includeFileHashes:includeFileHashes(),attachPublicKey:attachPublicKey(),...(effectiveSentCopy()?{sentMailboxId:effectiveSentCopy()}:{}),
      ...(customFrom() ? {fromOverride: fromOverride()} : {}),
      bodyFormat: richMode() ? 'html' : 'plain',
      ...(richMode()?{editorMode:sourceMode()?'html' as const:'rich' as const}:{}),
      ...(sendOutcomeUnknown()?{sendOutcomeUnknown:true}:{}),
      insertedSignatures: [...insertedSignatures()],noticeMode:noticeMode(),noticeIds:[...noticeIds()],
      attachments: attachments().map(file => ({...file})),
      to: to(),
      cc: cc(),
      bcc: bcc(),
      ...(threading().inReplyTo.length > 0 ? { inReplyTo: threading().inReplyTo } : {}),
      ...(threading().references.length > 0 ? { references: threading().references } : {}),
      subject: subject(),
      bodyHtml: richMode() ? joinLayout(layout(), stripEditorMarkers(bodyHtml())) : plainToHtml(body()),
      bodyText: body(),
      savedAt: Date.now(),
      ...(replyToEdited() ? { replyTo: replyToText() } : {}),
      ...(Object.keys(msgOpts()).length>0 ? { messageOptions: serializeHeaderOptions(msgOpts()) } : {}),
      ...(requestReceipt() ? { requestReceipt: true } : {}),
      ...(requestDelivery() ? { requestDeliveryReceipt: true } : {}),
      ...(trackOpens() ? { openTracking: true } : {}),
      ...(inlineImages().length > 0 ? { inline: inlineImages().map(storedImage) } : {}),
    };
  }
  async function saveDraftNow():Promise<void>{
    const id=draftId;
    const canSave=()=>id===draftId&&!sent&&ownsDraft()&&!protectedDraft()&&!draftCommandBusy()&&Boolean(draftAuthority?.storageAuthority);
    if(!canSave())return;
    if(signatureController.busy())await signatureController.whenReady().catch(()=>undefined);
    try{await editorApi()?.whenReady?.();}catch{return;}
    if(!canSave())return;
    const snapshot=currentDraftSnapshot(true);if(!snapshot)return;
    pendingDraft=snapshot;
    saveDraft(snapshot,{allowEmpty:true});
    ensureRemoteWriter();
    remoteWriter?.update(draftEditorState(snapshot));
    await remoteWriter?.flush();
  }
  /** Save as copy: the open draft keeps its last saved state; editing continues on a copy under a new tracking id. */
  async function saveAsCopy():Promise<void>{
    const original=draftId;
    if(!ownsDraft()||sent||busy()||uploading()||protectedDraft()||draftCommandBusy()||discardCurrentOpen()||discardCurrentBusy())return;
    await saveDraftNow();
    if(original!==draftId||!ownsDraft()||sent||!currentDraftSnapshot(true))return;
    remoteWriter?.dispose();remoteWriter=undefined;remoteWriterId='';
    pendingDraft=undefined;
    draftId=newDraftId();
    const sourceScope=presentationScope(original),destinationScope=presentationScope(draftId);
    const presentation=sourceScope?readDraftPresentation(sourceScope):undefined;
    if(destinationScope&&presentation)writeDraftPresentation(destinationScope,presentation);
    setHtmlDraftId(draftId);
    setRemoteRevision(null);setRemoteStatus('idle');setRemoteSaveProblem(undefined);
    setRemoteCleanupPending(false);setRemoteDiscardPending(false);
    props.onDraftIdChange?.(draftId);
    setLiveDraftVersion(value=>value+1);
    await saveDraftNow();
    if(!ownsDraft())return;
    if(['error','uncertain','conflict'].includes(remoteStatus()))toast.warning(t('mail-draft-save-copy-failed'));
    else toast.success(t('mail-draft-save-copy-done'));
    void refreshRemoteDrafts();
  }
  async function draftForDownload():Promise<StoredDraft|null>{
    const id=draftId;
    if(signatureController.busy())await signatureController.whenReady();
    await editorApi()?.whenReady?.();
    return id===draftId&&!protectedDraft()&&!draftCommandBusy()?currentDraftSnapshot(true):null;
  }
  createEffect(() => {
    const account = app.accountId();
    composerAuthority();
    if (sent || protectedDraft() || account === null || account !== draftAccount || !draftAuthority?.storageAuthority) return;
    const snapshot=currentDraftSnapshot();if(!snapshot)return;

    pendingDraft=snapshot;
    ensureRemoteWriter();
    const state=draftEditorState(snapshot);
    if(remoteWriter?.update(state))snapshot.serverStatus='saved';
    if(!sent&&ownsDraft()&&app.accountId()===snapshot.accountId&&app.me()!==null)saveDraft(snapshot,{allowEmpty:true});
  });
  createEffect(()=>{
    const suspend=busy()||sendOutcomeUnknown()||discardCurrentOpen()||discardCurrentBusy()||isOffline();
    const protectedNow=protectedDraft();remoteWriter?.suspend(suspend||protectedNow);
    if(protectedNow){pendingDraft=undefined;}
  });
  let remoteOwnerStarted=false;
  createEffect(()=>{const owner=composerAuthority();if(!remoteOwnerStarted&&owner?.storageAuthority&&ownsDraft()){remoteOwnerStarted=true;remoteAbort=new AbortController();void refreshRemoteDrafts();}});
  createEffect(on(isOffline,offline=>{if(!offline&&remoteOwnerStarted)void refreshRemoteDrafts();},{defer:true}));
  createEffect(()=>{
    const owner=composerAuthority();
    // Keep the shared poll alive across revision changes for the same editor.
    if(!owner?.storageAuthority||!ownsDraft()||!remoteReady()||!hasAccountDraft())return;
    const watch=connectAccountDraftWatch(owner,realtime,true);
    createEffect(()=>{
      liveDraftVersion();
      const observed=watch.snapshot();
      const revision=remoteRevision();
      const writer=remoteWriter;
      if(!writer||!observed||draftCommandBusy()||protectedDraft()||sendOutcomeUnknown()||recipientComposing())return;
      const item=observed.items.find(item=>item.id===draftId);
      if(revision&&observed.missing.get(draftId)===revision){writer.markRemoved(revision);return;}
      if(item?.status!=='saved'||!item.revision||item.backingDraftPresent===false)return;
      if(remoteStatus()==='uncertain'&&item.revision!==revision)void writer.flush();
      else if(!item.cleanupPending&&revision&&(item.revision!==revision||!writer.hasConfirmedState()))void writer.refresh();
    });
  });
  createEffect(()=>{
    remoteReady();ensureRemoteWriter();
    const values=settings();
    const mode=values['mail.draftSaveMode']?.value;
    remoteWriter?.configure({mode:(mode==='periodic'||mode==='manual'?mode:'realtime') as DraftSaveMode,debounceMs:Number(values['mail.draftDebounceMs']?.value??1000),intervalSecs:Number(values['mail.draftIntervalSecs']?.value??30)});
    if(pendingDraft)remoteWriter?.update(draftEditorState(pendingDraft));
  });
  onCleanup(()=>{remoteWriter?.dispose();remoteAbort?.abort();});
  onCleanup(() => {if(!sent && pendingDraft && ownsDraft() && app.me()!==null) saveDraft(pendingDraft,{allowEmpty:true});draftDisposed=true;});

  const recipientFields = {
    to: [to, setTo],
    cc: [cc, setCc],
    bcc: [bcc, setBcc],
  } as const;

  function checkNames():void {
    const missing:string[]=[];let resolved=0;
    for(const field of ['to','cc','bcc'] as const){const [read,write]=recipientFields[field];const result=checkRecipientNames(read(),app.contacts());write(result.value);missing.push(...result.unresolved);resolved+=result.resolved;}
    if(missing.length)setError(t('mail-compose-names-unresolved',{names:isolate(missing.join(', '))}));
    else {setError(null);toast.info(t('mail-compose-names-checked',{count:resolved}));}
  }

  /** Typing in To, Cc or Bcc: the token after the last separator drives the
   *  contact suggestions for that field. The directory lookup stays on To. */
  function onRecipientInput(field: RecipientField, value: string, caret=value.length, showRecent=false): void {
    batch(()=>{
      if(field==='bcc'&&value!==bcc())bccEdited=true;
      recipientFields[field][1](value);
      recipientCarets[field]=caret;setAcIndex(-1);
      if(props.active===false||recipientComposing()||!recipientAutocompleteEnabled())return;
      const token = recipientToken(value,caret).query;
      contactAc.setQuery(token);
      setGalToken(field==='to'?token:'');
      setAcField(token.length > 0 || showRecent ? field : null);
    });
  }

  /** Replace the in-progress recipient token of `field` with a resolved
   *  address (`, `-joined). */
  function insertRecipient(field: RecipientField, address: string): void {
    if(field==='bcc')bccEdited=true;
    const [value, setValue] = recipientFields[field];
    const replacement=replaceRecipientToken(value(),recipientCarets[field]??value().length,address);
    if(separator()==='semicolon'&&replacement.value.endsWith(', ')&&replacement.caret===replacement.value.length)replacement.value=`${replacement.value.slice(0,-2)}; `;
    batch(()=>{
      setValue(replacement.value);
      recipientCarets[field]=replacement.caret;
      dismissRecipients();
    });
    const input=recipientInputs[field];input?.focus();input?.setSelectionRange(replacement.caret,replacement.caret);
  }

  // The three fields share a single lookup. Only addresses are retained,
  // never the original field (especially Bcc) or the message subject.
  const rankedRecipients=createMemo(()=>{
    const field=acField();
    if(!field||!recipientAutocompleteEnabled())return [];
    const query=contactAc.query().toLowerCase();
    const contacts=contactAc.suggestions();
    const recent=sentSuggestionsEnabled()?history?.people():undefined;
    if(!recent?.length)return contacts;
    const used=new Set(parseRecipients([to(),cc(),bcc()].join(',')).map(a=>a.email.toLowerCase()));
    used.add(effectiveSenderAddress().toLowerCase());
    used.add(app.me()?.username.toLowerCase()??'');
    for(const card of contacts)used.add(card.email.toLowerCase());
    // At most eight rows can be shown. Keep Sent order within each rank,
    // and only format names for addresses that can actually be displayed.
    const exact:typeof recent=[],prefix:typeof recent=[],partial:typeof recent=[];
    for(const address of recent){
      const email=address.email,key=email.toLowerCase(),name=address.name??'';
      if(used.has(key))continue;
      const label=name.toLowerCase();
      if(key===query)exact.push(address);
      else if(key.startsWith(query)||label.startsWith(query)){
        if(prefix.length<8)prefix.push(address);
        if(!query&&prefix.length===8)break;
      }else if(partial.length<8&&(key.includes(query)||label.includes(query)))partial.push(address);
    }
    const matches=[...exact,...prefix,...partial];
    // Retain contact ordering and give matching history a place even with a full contact list.
    const lead=Math.max(contacts.filter(c=>c.isFavorite).length,8-Math.min(3,matches.length));
    const rows=contacts.slice(0,lead);
    for(const address of matches){
      if(rows.length===8)break;
      const email=address.email,name=address.name??'';
      rows.push({cardId:'sent:'+email.toLowerCase(),name,email,display:suggestionDisplay(name,email),isFavorite:false,score:0});
    }
    return rows.concat(contacts.slice(lead,lead+8-rows.length));
  });
  const [related,setRelated]=createSignal<ContactSuggestion[]>([]);
  createEffect(()=>{
    setRelated([]);
    const query=contactAc.query();
    if(!acField()||!recipientAutocompleteEnabled()||query.trim().length<3)return;
    const direct=rankedRecipients();
    if(direct.length>=8)return;
    const exclude=new Set(direct.map(row=>row.email.toLowerCase()));
    for(const a of parseRecipients([to(),cc(),bcc()].join(',')))exclude.add(a.email.toLowerCase());
    exclude.add(effectiveSenderAddress().toLowerCase());
    exclude.add(app.me()?.username.toLowerCase()??'');
    const cancel=relatedRecipients(query,app.contacts(),sentSuggestionsEnabled()?history?.people()??[]:[],
      exclude,8-direct.length,setRelated);
    if(cancel)onCleanup(cancel);
  });
  // Solid's For keys on object identity. Reuse unchanged options across
  // keystrokes and late responses, even if a ranking score or position moved.
  const recipientSuggestions=createMemo<ContactSuggestion[]>(previous=>{
    const rows=rankedRecipients().concat(related()).map(row=>
      previous.find(old=>old.approximate===row.approximate&&old.email===row.email&&old.cardId===row.cardId&&old.name===row.name&&old.display===row.display)??row
    );
    return rows.length===previous.length&&rows.every((row,index)=>row===previous[index])?previous:rows;
  },[]);
  // The remote contacts and Sent responses can arrive in either order.
  // Keep the keyboard highlight attached to an address when results move.
  const acIndex=createMemo(()=>{
    const address=highlightedAddress();
    return address===undefined?-1:recipientSuggestions().findIndex(s=>s.email.toLowerCase()===address);
  });
  const selectedRecipient=createSelector(acIndex);
  const setAcIndex=(index:number)=>setHighlightedAddress(index<0?undefined:recipientSuggestions()[index]?.email.toLowerCase());
  const openRecipients=(field:RecipientField,input:HTMLInputElement)=>{
    const caret=caretOf(field,input);
    if(acField()===field&&recipientCarets[field]===caret)return;
    onRecipientInput(field,fieldValue(field),caret,true);
  };
  const recipientListId=(field:RecipientField)=>`${composeId}-${field}-suggestions`;
  const recipientListOpen=(field:RecipientField)=>!recipientComposing()&&acField()===field&&recipientSuggestions().length>0;
  function dismissRecipients():void {batch(()=>{setAcField(null);setAcIndex(-1);contactAc.reset();setGalToken('');});}
  const caretOf=(field:RecipientField,input:HTMLInputElement):number=>autoChip()?fieldValue(field).length:(input.selectionStart??input.value.length);
  const recipientAttrs=(field:RecipientField):JSX.InputHTMLAttributes<HTMLInputElement>=>({
    role:'combobox','aria-autocomplete':'list','aria-haspopup':'listbox',
    'aria-label':t(field==='to'?'mail-compose-to':field==='cc'?'mail-compose-cc':'mail-compose-bcc'),
    get 'aria-expanded'(){return recipientListOpen(field);},
    get 'aria-controls'(){return recipientListOpen(field)?recipientListId(field):undefined;},
    get 'aria-activedescendant'(){return recipientListOpen(field)&&acIndex()>=0?`${recipientListId(field)}-${acIndex()}`:undefined;},
  });
  // Chips and their contact cards share one lazy index per contacts snapshot.
  const contactNames=createMemo(()=>{
    const cards=app.contacts();
    let names:Map<string,string>|undefined;
    return (email:string)=>{
      if(!names){
        names=new Map();
        for(const card of cards)if(card.name.full)for(const entry of card.emails){
          const key=entry.value.toLowerCase();
          if(!names.has(key))names.set(key,card.name.full);
        }
      }
      return names.get(email.toLowerCase())??null;
    };
  });
  const contactName=(email:string)=>contactNames()(email);
  // One contact card for the three fields: a chip click opens it, as an address does in the reader.
  const addressCard=createAddressContactCard({scope:()=>JSON.stringify([app.accountId(),'compose']),active:()=>true});
  /** Props of the token field for To, Cc or Bcc. The contact suggestions are its children. */
  const recipientProps=(field:RecipientField)=>({
    field,
    get groupLabel(){return t('mail-recipient-chips',{field:t(field==='to'?'mail-compose-to':field==='cc'?'mail-compose-cc':'mail-compose-bcc')});},
    get value(){return fieldValue(field);},
    onChange:(value:string,caret:number)=>onRecipientInput(field,value,caret),
    get separator(){return separator();},
    get autoChip(){return autoChip();},
    nameOf:contactName,
    inputAttrs:recipientAttrs(field),
    inputRef:(input:HTMLInputElement)=>{input.setAttribute('data-tooltip','off');recipientInputs[field]=input;if(field==='to')toInputEl=input;},
    isComposing:recipientComposing,
    openCard:addressCard.open,
    closeCard:addressCard.close,
    onInputFocus:()=>{
      setFocusedRecipient(field);
      const input=recipientInputs[field];
      if(input&&!fieldValue(field).trim())openRecipients(field,input);
    },
    onInputClick:(event:MouseEvent&{currentTarget:HTMLInputElement})=>openRecipients(field,event.currentTarget),
    onCompositionStart:()=>{setRecipientComposing(true);dismissRecipients();},
    onCompositionEnd:(event:CompositionEvent&{currentTarget:HTMLInputElement})=>{setRecipientComposing(false);onRecipientInput(field,fieldValue(field),caretOf(field,event.currentTarget));},
    onInputKeyUp:(event:KeyboardEvent&{currentTarget:HTMLInputElement})=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)&&!event.isComposing&&!recipientComposing())onRecipientInput(field,fieldValue(field),caretOf(field,event.currentTarget));},
    onInputBlur:(event:FocusEvent&{currentTarget:HTMLInputElement})=>{
      const next=event.relatedTarget as Node|null;
      if(next?.nodeType&&event.currentTarget.ownerDocument.getElementById(recipientListId(field))?.contains(next))return;
      // Keep the separate GAL picker mounted while focus moves into its buttons.
      batch(()=>{
        if(!next?.nodeType||!galContainer?.contains(next))setGalToken('');
        setAcField(null);setAcIndex(-1);contactAc.reset();
        setFocusedRecipient(current=>current===field?null:current);
      });
    },
    onInputKeyDown:(event:KeyboardEvent&{currentTarget:HTMLInputElement})=>{
      if(event.defaultPrevented||props.active===false||event.isComposing||recipientComposing()||event.keyCode===229)return;
      if(event.key==='Escape'&&(acField()===field||galToken())){event.preventDefault();event.stopPropagation();dismissRecipients();return;}
      if(event.key==='Enter'){
        const input=event.currentTarget;
        const caret=caretOf(field,input);
        recipientCarets[field]=caret;
        const token=recipientToken(fieldValue(field),caret);
        const typed=fieldValue(field).slice(token.start,token.end).trim();
        const addresses=parseRecipients(typed);
        let handled=false;
        // An explicitly highlighted suggestion wins; otherwise a complete
        // typed mailbox must not silently become a different contact match.
        if(acIndex()<0&&addresses.length===1&&isMailbox(addresses[0]!.email)){insertRecipient(field,typed);handled=true;}
        else if(recipientListOpen(field)&&(acIndex()>=0||typed.length>0)){
          const pick=recipientSuggestions()[Math.max(0,acIndex())];
          if(pick){
            if(!pick.approximate||acIndex()>=0)insertRecipient(field,pick.display);
            handled=true;
          }
        }
        // Nothing to pick: the token field finishes the typed text itself.
        if(handled||!autoChip()){event.preventDefault();event.stopPropagation();}
        return;
      }
      if(event.key==='ArrowDown'||event.key==='ArrowUp'){
        if(event.shiftKey||event.ctrlKey||event.metaKey||event.altKey)return;
        const caret=caretOf(field,event.currentTarget);
        if(!recipientListOpen(field)||recipientCarets[field]!==caret)openRecipients(field,event.currentTarget);
        const count=recipientSuggestions().length;if(!recipientListOpen(field)||!count)return;
        event.preventDefault();event.stopPropagation();
        const current=acIndex();
        const next=event.key==='ArrowDown'?(current+1)%count:(current<0?count-1:(current+count-1)%count);
        if(next===current)return;
        setAcIndex(next);
        event.currentTarget.ownerDocument.getElementById(`${recipientListId(field)}-${next}`)?.scrollIntoView?.({block:'nearest'});
      }
    },
  });

  /** The contact suggestions under `field`, while it is the one being typed in. */
  const suggestionList = (field: RecipientField): JSX.Element => (
    <Show when={recipientListOpen(field)}>
      <ul id={recipientListId(field)} class="compose__ac" role="listbox" aria-label={t('mail-compose-contact-suggestions')}>
        <For each={recipientSuggestions()}>
          {(s: ContactSuggestion,index) => (
            <li role="presentation">
              <button
                type="button"
                role="option"
                id={`${recipientListId(field)}-${index()}`}
                tabindex={-1}
                aria-selected={selectedRecipient(index())}
                class="compose__ac-item"
                title={s.email}
                data-testid="contact-suggestion"
                onPointerDown={e=>e.preventDefault()}
                onMouseDown={e=>e.preventDefault()}
                onPointerMove={()=>{if(!s.approximate&&index()!==acIndex())setAcIndex(index());}}
                onClick={()=>insertRecipient(field,s.display)}
              >
                <Show when={s.name.trim() && s.name.trim() !== s.email}><bdi class="compose__ac-name">{s.name}</bdi></Show>
                <bdi class="compose__ac-email">{s.email}</bdi>
                <Show when={s.approximate}><small class="compose__ac-recent">{t('mail-compose-close-match')}</small></Show>
                <Show when={s.cardId==='sent:'+s.email.toLowerCase()}><small class="compose__ac-recent">{t('mail-compose-recent-recipient')}</small></Show>
              </button>
            </li>
          )}
        </For>
      </ul>
    </Show>
  );

  /** Pick a GAL entry (plan §2.7). A person is inserted as a recipient; a
   *  distribution group is inserted AND offered for expand-before-send. */
  function pickGalEntry(entry: GalEntry): void {
    insertRecipient('to', entry.mail);
    setPickedGroup(entry.isGroup ? entry : null);
  }

  /** Expand-before-send: swap the group's address for its concrete leaf members. */
  function expandGroupInTo(group: GalEntry, members: GalEntry[]): void {
    const leaves = members.map((m) => m.mail).join(', ');
    // Replace the group's own address token with the flattened leaves.
    setTo((cur) => cur.replace(group.mail, leaves));
    setPickedGroup(null);
  }

  /** Upload one or more locally-picked files to the account's JMAP upload
   *  endpoint and fold each returned blob into the SAME attachment list the
   *  Nextcloud path uses (so the send payload carries `{blobId,name,type,size}`
   *  unchanged). An over-`maxSizeUpload` file is refused BEFORE upload with a
   *  concrete size message; a failed upload reports the file by name and leaves
   *  the rest of the selection intact. */
  async function onFilesPicked(fileList: FileList | File[] | null): Promise<void> {
    if (fileList === null || fileList.length === 0) return;
    const url = uploadUrl();
    const acct = app.accountId();
    if (url === null || acct === null) {
      setAttachError(t('mail-compose-upload-unavailable'));
      return;
    }
    setAttachError(null);
    const max = maxUploadSize();
    // The same policy as a drop: blocked types and empty files are refused, flagged types are reported.
    const policy = attachPolicy() ?? await loadAttachmentPolicy().then((loaded) => { setAttachPolicy(loaded); return loaded; }).catch(() => null);
    const plan = planFiles(Array.from(fileList), { maxBytes: Number.MAX_SAFE_INTEGER, policy, inlineImages: false, attachAllowed: true });
    for (const refused of plan.refused) setAttachError(t(`ins-drop-reason-${refused.reason}`) + ': ' + isolate(refused.name));
    if (plan.warned.length > 0) toast.info(t('ins-drop-warned', { names: plan.warned.join(', ') }));
    const files = plan.attach;
    if (files.length === 0) return;
    setUploading(true);
    try {
      for (const file of files) {
        if (file.size > max && app.nextcloud.enabled()) {
          setOversized((cur) => (cur.includes(file) ? cur : [...cur, file]));
          continue;
        }
        if (file.size > max) {
          setAttachError(
            t('mail-compose-upload-too-large', {
              name: isolate(file.name),
              size: megabytes(file.size),
              max: megabytes(max),
            }),
          );
          continue;
        }
        try {
          if (!ownsDraft() || app.accountId() !== acct) return;
          const up = await uploadBlob(url, acct, file);
          if (!ownsDraft() || app.accountId() !== acct) return;
          setAttachments((cur) => [
            ...cur,
            { name: file.name, blobId: up.blobId, size: up.size, contentType: up.type },
          ]);
        } catch {
          setAttachError(t('mail-compose-upload-failed', { name: isolate(file.name) }));
        }
      }
    } finally {
      setUploading(false);
    }
  }

  let pendingNativeFiles = initial?.nativeFiles;
  createEffect(() => {
    if (!pendingNativeFiles?.length || !uploadUrl() || !ownsDraft()) return;
    const files = pendingNativeFiles;
    pendingNativeFiles = undefined;
    if (featureOn('compose.attachments')) void onFilesPicked(files);
    else setAttachError(t('mail-compose-upload-unavailable'));
  });

  /** Put a created share link at the end of the body (t39 L7): name and size,
   *  the link, and its expiry and password state, as text or as a paragraph. */
  function insertShareLink(file: File, link: ShareLink): void {
    setOversized((cur) => cur.filter((f) => f !== file));
    const head = rawT('nextcloud-share-body', { name: file.name, size: `${megabytes(file.size)} MB`, url: link.url });
    const notes = [
      ...(link.expiresAt ? [rawT('nextcloud-share-body-expires', { date: link.expiresAt })] : []),
      ...(link.passwordProtected ? [rawT('nextcloud-share-body-password')] : []),
    ].join(' ');
    const api = editorApi();
    if (richMode() && api !== null) {
      const label = escapeHtml(head.slice(0, head.length - link.url.length));
      const href = escapeHtml(link.url).replace(/"/g, '&quot;');
      api.appendHtml(`<p>${label}<a href="${href}">${escapeHtml(link.url)}</a>${notes ? `<br>${escapeHtml(notes)}` : ''}</p>`);
    } else {
      const text = notes ? `${head}\n${notes}` : head;
      setBody((cur) => (cur.trim() !== '' ? `${cur}\n\n${text}` : text));
    }
    toast.success(t('nextcloud-share-inserted', { name: file.name }));
  }

  // ── Insert tab (Office-style groups, drag and drop): see compose/insert ──
  const [linkRequest, setLinkRequest] = createSignal<LinkInitial | null>(null);
  const [attachPolicy, setAttachPolicy] = createSignal<AttachmentPolicy | null>(null);
  void loadAttachmentPolicy().then(setAttachPolicy).catch(() => undefined);
  let plainArea: HTMLTextAreaElement | undefined;
  const insertAt = (text: string): void => {
    const area = plainArea;
    const cur = body();
    const at = area && area.selectionStart !== null ? area.selectionStart : cur.length;
    const end = area && area.selectionEnd !== null ? area.selectionEnd : at;
    const next = cur.slice(0, at) + text + cur.slice(end);
    setBody(next); setBodyHtml(plainToHtml(next));
  };
  const insertBlock = (html: string, text: string): void => {
    const api = editorApi();
    if (richMode() && api) { if (api.insertHtml) api.insertHtml(html, false); else api.appendHtml(html); return; }
    insertAt(`${body().trim() === '' ? '' : '\n'}${text}\n`);
  };
  const insertInline = (html: string, text: string, at?: number | null): void => {
    const api = editorApi();
    if (richMode() && api) { if (api.insertHtml) api.insertHtml(html, true, at); else api.appendHtml(`<p>${html}</p>`); return; }
    insertAt(text);
  };
  const placeImages = async (files: File[], alt?: string, at?: number | null): Promise<void> => {
    if (!richMode() || editorApi() === null) { await onFilesPicked(files); return; }
    const placed = await uploadInline(files);
    if (placed.length === 0) return;
    const esc = (v: string): string => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    insertInline(placed.map((p) => `<img src="cid:${esc(p.cid)}" alt="${esc(alt ?? p.alt)}">`).join(''), '', at);
  };
  const placeShape = async (file: File, alt: string, shape: ShapeSpec, replace: boolean): Promise<void> => {
    if (!richMode() || editorApi() === null) { await onFilesPicked([file]); return; }
    const placed = await uploadInline([file]);
    if (placed.length === 0) return;
    const esc = (v: string): string => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    void replace;
    insertInline(`<img src="cid:${esc(placed[0]!.cid)}" alt="${esc(alt)}" data-mw-shape="${esc(shapeAttrValue(shape))}">`, '');
  };
  const maxInlineMB = (): number => { const v = settings()['compose.insert.maxInlineImageMB']?.value; return typeof v === 'number' && v > 0 ? v : 10; };
  const resizeDefault = (): ResizePreset => { const v = settings()['compose.insert.imageResizeDefault']?.value; return v === 'original' || v === 'medium' || v === 'large' ? v : 'large'; };
  const fetchMessagePicture = async (item: {emailId: string; blobId: string; name: string; mime: string}): Promise<File> => {
    const template = downloadUrl(); const acct = app.accountId();
    if (template === null || acct === null) throw new Error('unavailable');
    const url = attachmentPolicyUrl(buildDownloadUrl(template, { accountId: acct, blobId: item.blobId, name: item.name, mime: item.mime }), item.emailId, true);
    const res = await apiFetch(url, { credentials: 'same-origin' });
    if (!res.ok) throw new Error('download refused');
    const blob = await res.blob();
    return new File([blob], item.name, { type: item.mime });
  };
  const captureScreenshot = async (): Promise<File | null> => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      try {
        const video = document.createElement('video'); video.srcObject = stream; video.muted = true;
        await video.play();
        const canvas = document.createElement('canvas'); canvas.width = video.videoWidth; canvas.height = video.videoHeight;
        canvas.getContext('2d')?.drawImage(video, 0, 0);
        const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'));
        return blob ? new File([blob], `screenshot-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`, { type: 'image/png' }) : null;
      } finally { stream.getTracks().forEach((track) => track.stop()); }
    } catch { return null; }
  };
  const insertHost: InsertHost = {
    disabled: () => busy(),
    insertBlock, insertInline,
    attachFiles: (files) => onFilesPicked(files),
    placeImages,
    identity: () => { const i = identity(); const me = app.me()?.username; return i ? { name: i.name, email: i.email, organization: i.organization ?? null } : (me ? { name: '', email: me } : null); },
    selectedText: () => (backdropEl?.ownerDocument.getSelection()?.toString() ?? '').slice(0, 300),
    contacts: () => app.contacts(),
    loadContacts: () => Promise.resolve(app.loadContacts()).then(() => undefined),
    calendar: () => app.calendarController(),
    loadMessagePictures: (position) => app.listAttachmentsPage(position),
    fetchMessagePicture,
    richMode,
    maxBytes: maxUploadSize,
    maxInlineMB,
    resizeDefault,
    linkRequest, setLinkRequest,
    screenshotSupported: typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getDisplayMedia === 'function',
    captureScreenshot,
    selectedShape: () => { void editorContext().image; return editorApi()?.selectedShape?.() ?? null; },
    placeShape,
    report: (message) => toast.info(message),
  };
  const featLink = useComposeFeature('insert.link');
  const openLinkEdit = (edit: LinkEdit): void => {
    if (!featLink()) return;
    setLinkRequest({ caption: edit.caption, href: edit.href, title: edit.title, newTab: edit.newTab, existing: true, onApply: edit.apply, onRemove: edit.remove });
  };
  const featDropAttach = useComposeFeature('insert.dragDropAttach');
  const featDropInline = useComposeFeature('insert.dragDropInline');
  const featDropMessages = useComposeFeature('insert.dropMessages');
  const featAttachFile = useComposeFeature('insert.attachFile');
  const requestComposeLink = (caption:string):void => {
    if(featLink()&&!busy())setLinkRequest({caption,href:'',title:'',newTab:false,existing:false});
  };
  const dropHost: DropHost = {
    root: () => backdropEl,
    attachAllowed: () => featDropAttach() && featureOn('compose.attachments'),
    inlineAllowed: () => featDropInline() && richMode(),
    messagesAllowed: () => featDropMessages() && featDropAttach(),
    maxBytes: maxUploadSize,
    policy: attachPolicy,
    accountId: () => app.accountId(),
    attachFiles: (files) => onFilesPicked(files),
    placeImages: (files, at) => placeImages(files, undefined, at),
    dropPoint: (x, y) => editorApi()?.posAtCoords?.(x, y) ?? null,
    fetchAttachment: (token) => fetchMessagePicture(token),
    fetchMessage: async (id, signal) => {
      const res = await apiFetch(`${transportBase()}/api/export/${encodeURIComponent(id)}?format=eml`, { credentials: 'same-origin', signal });
      if (!res.ok) throw new Error('export refused');
      return new File([await res.blob()], `message-${id.slice(0, 8)}.eml`, { type: 'message/rfc822' });
    },
    report: (message) => toast.info(message),
  };

  async function onSubmit(e: Event): Promise<void> {
    e.preventDefault();
    if(!mailFeature('allowSend')||busy()||resolvingReplySender()||uploading()||discardCurrentOpen()||discardCurrentBusy()||checkPrompt()!==null)return;
    if(retrySendConfirm.open())return;
    if(sendOutcomeUnknown()){
      if(!await retrySendConfirm.ask({title:t('mail-outbox-uncertain'),body:t('mail-outbox-uncertain-note'),confirmLabel:t('mail-compose-send'),danger:false}))return;
      if(!ownsDraft())return;setSendOutcomeUnknown(false);
    }
    setAttempted(true);
    setBusy(true);
    const fellBack=sentResolution()?.result;
    if(fellBack&&!fellBack.skip&&fellBack.fellBackFrom!==undefined)toast.info(t('mail-compose-sent-copy-fallback',{folder:isolate(fellBack.fellBackFrom)}));
    try {
    let identityTimer:ReturnType<typeof setTimeout>|undefined;
    try{await Promise.race([loadInitialIdentities(),new Promise<never>((_,reject)=>{identityTimer=setTimeout(()=>reject(new Error('Identity loading timed out')),15_000);})]);}
    catch{if(ownsDraft())setError(t('mail-compose-identities-failed'));return;}
    finally{clearTimeout(identityTimer);}
    if(!ownsDraft())return;
    const expectedSelection=sendingSelection();
    if(!await runSendChecks()||!ownsDraft())return;
    if(sendingSelection()!==expectedSelection){setError(t('mail-compose-send-failed'));return;}
    await signatureController.whenReady();
    if(sourceMode()&&editorApi()===null){setError(t('mail-compose-html-processing'));return;}
    const readyEditor=editorApi();if(readyEditor?.whenReady)await readyEditor.whenReady();
    remoteWriter?.suspend(true);
    if(remoteWriter?.isBusy())await remoteWriter.settled();
    // The saved draft's state (save refused or unconfirmed, a newer save in
    // another window, a discard or an old-copy removal pending) never blocks
    // Send (t130, user decision): the text here goes out, and the server
    // removes the saved draft afterwards only when it is the revision named
    // below, keeping it (with a reason on the submission) otherwise.
    if(!ownsDraft())return;
    setError(null);
    if(customFrom()&&!isMailbox(fromOverride().trim())){setError(t('mail-compose-from-invalid'));return;}
    if(externalMode()==='confirm' && outside().length && reviewedRecipients()!==recipientReviewKey()){
      setError(t('mail-external-confirm-required'));return;
    }
    const cs = cryptoState();
    const expectedSignatureScope=signatureScope();
    if(!hashesReady()){setError(t('mail-compose-hashes-pending'));return;}
    if(cs?.encrypt&&(!cs.encryptedDraft||cs.draftSource!==cryptoDraftSource(outgoingPlaintext(),parseRecipients([to(),cc(),bcc()].join(',')).map(r=>r.email),subject(),cs.protectSubject,cs.sign?signingSession()?.keyRef??null:null))){setError(t('mail-compose-crypto-pending'));return;}
    // DLP gate (plan §1.8 / §2.2): a `block` verdict stops the send before it
    // reaches the engine. The blocking rule is already surfaced inline by
    // <ComposeCrypto>; here we enforce the send gate.
    if (cs !== null && !cs.canSend) {
      setError(t('mail-compose-dlp-blocked'));
      return;
    }
    // Signing gate (plan §2.5): a signed send — whether folded into encrypt or a
    // clear-signed sign-only send — needs the signing key unlocked first. Prompt
    // for the passphrase once per composer session; never send silently unsigned.
    if (cs !== null && cs.sign && signingSession() === null) {
      setUnlockOpen(true);
      setError(t('mail-compose-sign-unlock-required'));
      return;
    }
    // Defence in depth (t87 D11): never sign with a key of another mailbox, and
    // never send a ciphertext signed by a key other than the current session's.
    if (cs !== null && cs.sign) {
      const held = signingSession();
      const signedBy = cs.encrypt && cs.encryptedDraft !== null ? cs.draftSignedWith : held?.keyRef ?? null;
      let owned = held !== null && signedBy === held.keyRef;
      if (owned && held !== null) {
        try { assertSigningKeyOwner(held, app.accountId()); } catch { owned = false; }
      }
      if (!owned) {
        dropSigningSession();
        setUnlockOpen(true);
        setError(t('mail-compose-sign-unlock-required'));
        return;
      }
    }
    // Send later: a time that is not in the future is refused here, with the
    // field left as typed. It is never turned into an immediate send.
    let sendAtIso: string | null = null;
    if (sendAt() !== '') {
      // The ribbon field holds a wall time and the quick menu supplies an instant.
      const at = new Date(sendAt());
      if (Number.isNaN(at.getTime()) || at.getTime() <= Date.now()) {
        setError(t('mail-compose-send-later-past'));
        return;
      }
      sendAtIso = at.toISOString();
    }
    const willEncrypt = cs !== null && cs.encrypt && cs.encryptedDraft !== null;
    // An encrypted message names every key it is encrypted to, so a Bcc
    // recipient of one is visible to the others. Refused rather than sent.
    if (cs !== null && cs.encrypt && parseRecipients(bcc()).length > 0) {
      setError(t('mail-compose-bcc-encrypted'));
      return;
    }
    // Quoted plaintext of an encrypted original leaves unencrypted only after
    // an explicit confirmation (the dialog re-submits with it given).
    if (quotesDecrypted && !willEncrypt && !plaintextConfirmed()) {
      setPlaintextConfirmOpen(true);
      return;
    }
    setBusy(true);
    let submissionStarted=false;
    try {
      // Encrypt-on-send (plan §2.5): when encryption is on the worker has already
      // produced the armored ciphertext (signed in-place when `sign` is on, via
      // `signWithKeyRef`); send it as the body so the recipient decrypts it
      // client-side. Protected-subject replaces the visible subject with a
      // placeholder.
      const enc =
        cs !== null && cs.encrypt && cs.encryptedDraft !== null ? cs.encryptedDraft : null;
      // Sign-only (plan §2.5): a signature requested WITHOUT encryption → clear-sign
      // the body (inline PGP SIGNED MESSAGE) so the recipient can verify it's from
      // us while the content stays readable.
      const session = signingSession();
      const signOnly = enc === null && cs !== null && cs.sign && session !== null;
      let htmlBody: string;
      let textBody: string | undefined;
      if (enc !== null) {
        htmlBody = enc.armoredCiphertext;
        textBody = enc.armoredCiphertext;
      } else if (signOnly && session !== null) {
        htmlBody = await clearSignBody(getCryptoWorker(), session, outgoingPlaintext());
        textBody = htmlBody;
      } else {
        // The rich editor's serialized HTML, but only while the editor is
        // actually mounted. In plain-text mode, and when the editor's chunk is
        // still loading or failed to load, the user typed into the textarea and
        // `bodyHtml` does not hold their text — the body is built from `body`.
        const rich = richMode() && editorApi() !== null;
        htmlBody = rich ? joinLayout(layout(), stripEditorMarkers(bodyHtml())) : '';
        // The checksum block: above quoted text (placed after the automatic signature, below), else at the end.
        const quoted=checksumText()!==''&&(rich?htmlHasQuote(htmlBody,quoteLanguageAnchor()):plainQuoteStart(body(),quoteLanguageAnchor())>=0);
        if (!rich) textBody = quoted?body():basePlaintext();
        else if(checksumText()&&!quoted)htmlBody+=hashResult()?.html??'';
        const sig = autoSignature();
        if (sig !== null) {
          const placement={position:signatureController.position(),quoteAnchor:imageOffer?.anchor??(initial&&initial.mode!=='new'?initial.bodyText.trim().split('\n')[0]:undefined)};
          if (rich) htmlBody = applySignatureHtml(htmlBody,await signatureBlock(sig),sig.id,placement);
          else textBody = applySignaturePlain(textBody??'',await signaturePlain(sig),placement);
        }
        if(quoted){if(rich)htmlBody=placeChecksumHtml(htmlBody,hashResult()?.html??'',quoteLanguageAnchor());else textBody=placeChecksumText(textBody??'',checksumText(),quoteLanguageAnchor());}
        if(rich){
          let notices='';
          for(const row of applicableNotices()){
            const html=row.html?(await (await import('./compose/htmlSource.ts')).normalizeHtmlSource(await embedSignatureImages(row.html,uploadInline),ownedCids())).html:plainToHtml(row.text);
            notices+=`<div>${html}</div>`;
          }
          htmlBody=appendNoticeHtml(htmlBody,notices);
        }else textBody+=noticePlaintext();
        // A quoted image the reply did not include is a placeholder in the editor; it never goes out.
        if (rich) htmlBody = htmlMessageDocument((await import('./compose/htmlSource.ts')).withoutImagePlaceholders(stripSignatureMarker(htmlBody).replace(/\sdata-mw-shape="[^"]*"/g, '')));
      }
      const subjectToSend =
        enc !== null && cs !== null && cs.protectSubject && enc.encryptedSubjectApplied
          ? rawT('mail-compose-encrypted-subject')
          : subject();
      const attached = [...attachments()];
      if(attachPublicKey()){
        if(app.ownKeys().length===0)await app.loadKeys();
        if(!ownsDraft())throw new Error(t('mail-compose-account-changed'));
        const file=publicIdentityFile(identity()?.pgpKeyId?app.ownKeys().filter(key=>key.id===identity()?.pgpKeyId):app.ownKeys(),customFrom()?fromOverride():identity()?.email??app.me()?.username??'');
        const endpoint=uploadUrl();const account=app.accountId();
        if(!file||!endpoint||!account)throw new Error(t('mail-compose-public-key-unavailable'));
        const uploaded=await uploadBlob(endpoint,account,file);
        if(!ownsDraft())throw new Error(t('mail-compose-account-changed'));
        attached.push({blobId:uploaded.blobId,name:file.name,size:uploaded.size,contentType:uploaded.type});
      }
      // Only the images the body still shows go out (none for ciphertext or a
      // clear-signed body, which carry no `cid:` reference).
      const inline = inlineAttachments(inlineImages(), referencedCids(htmlBody));
      if(requestDelivery()&&!deliveryAvailable())throw new Error(t('mail-compose-delivery-unavailable'));
      if (!ownsDraft()) throw new Error(t('mail-compose-account-changed'));
      if(sendingSelection()!==expectedSelection||signatureScope()!==expectedSignatureScope)throw new Error(t('mail-compose-send-failed'));
      submissionStarted=true;
      await app.sendMessage({
        backgroundRefresh: true,
        ...(accountDraftRevision()?{accountDraft:{id:draftId,revision:accountDraftRevision()!}}:{}),
        to: to(),
        cc: cc(),
        bcc: bcc(),
        inReplyTo: threading().inReplyTo,
        references: threading().references,
        ...(draftSource() !== undefined ? { source: draftSource()! } : {}),
        ...(initial?.sources !== undefined ? { sources: initial.sources } : {}),
        subject: subjectToSend,
        htmlBody,
        ...(textBody !== undefined ? {textBody} : {}),
        identity: identity(),
        ...(effectiveSentCopy()?{sentMailboxId:effectiveSentCopy()}:{}),
        ...(skipSentCopy()?{skipSentCopy:true}:{}),
        ...(msgOpts().remindIfNoReply===true&&msgOpts().replyBy&&msgOpts().replyBy!.getTime()>Date.now()&&!skipSentCopy()?{followUpAt:msgOpts().replyBy!.toISOString()}:{}),
        ...(builtHeaders().headers.length>0?{headers:builtHeaders().headers}:{}),
        ...(featReplyTo()&&replyToValue()!==undefined?{replyTo:replyToValue()!}:{}),
        ...(importance()!=='normal'&&importanceAllowed()?{importance:importance()}:{}),
        ...(featureOn('labels') && tagIds().length ? { tagIds: [...tagIds()] } : {}),
        ...(customFrom() ? {fromOverride: fromOverride()} : {}),
        sendAt: sendAtIso,
        // V7 (§18.4): Nextcloud-materialised blob attachments (empty ⇒ omitted).
        ...(attached.length > 0
          ? {
              attachments: attached.map((a) => ({
                blobId: a.blobId,
                name: a.name,
                type: a.contentType ?? 'application/octet-stream',
                ...(a.size > 0 ? { size: a.size } : {}),
              })),
            }
          : {}),
        ...(inline.length > 0 ? { inline } : {}),
        ...(receiptAvailable() && featureOn('compose.read_receipts') && requestReceipt() ? { requestReadReceipt: true } : {}),
        ...(requestDelivery() ? { requestDeliveryReceipt: true } : {}),
        ...(trackingAvailable() && trackOpens() ? { openTracking: true } : {}),
      });
      if (!ownsDraft()) return;
      // W9: the composition was sent — drop its auto-saved draft.
      sent=true;releaseLiveReply();pendingDraft=undefined;
      deleteDraft(draftId, draftAccount,draftAuthority?.storageAuthority);
      props.onClose();
    } catch (err) {
      const uncertain=submissionStarted&&err instanceof ApiError&&err.code==='outcomeUnknown';
      if(uncertain){setSendOutcomeUnknown(true);setError(t('mail-outbox-uncertain-note'));}
      // The server's reason is shown as written; its internal error-class prefix is not part of it.
      else setError(err instanceof Error?err.message.replace('backend protocol error: ',''):t('mail-compose-send-failed'));
      notifyEvent('failed',t(uncertain?'mail-outbox-uncertain-note':'mail-compose-send-failed'),uncertain?'warning':'error');
    } finally {
      setBusy(false);
    }
    } finally {setBusy(false);if(!sent)remoteWriter?.suspend(sendOutcomeUnknown()||protectedDraft()||isOffline());else remoteWriter?.dispose();}
  }

  // ── Composer chrome: the bottom status bar and the collapsible header ──
  // Every notice is an item of one fixed-height bar under the editor, so no alert
  // appears above the fields and the composer never jumps. A pre-send problem is
  // shown only once it is relevant: the user has typed, or has tried to send.
  const [attempted,setAttempted]=createSignal(false);
  const [attentionTick,setAttentionTick]=createSignal(0);
  const [savedAt,setSavedAt]=createSignal<Date|null>(null);
  createEffect(on(remoteStatus,status=>{if(status==='saved')setSavedAt(new Date());}));
  const headerMode=():HeaderCollapseMode=>{const value=settings()['mail.compose.headerCollapse']?.value;return isHeaderCollapseMode(value)?value:HEADER_COLLAPSE_DEFAULT;};
  const headerSummaryText=()=>headerSummary({to:to(),cc:cc(),bcc:bcc(),subject:subject(),from:customFrom()?effectiveSenderAddress():identity()?.name||effectiveSenderAddress(),attachments:attachments().length},{to:t('mail-compose-to'),cc:t('mail-compose-cc'),bcc:t('mail-compose-bcc'),subject:t('mail-compose-subject'),noSubject:t('mail-no-subject'),attachments:count=>t('mail-header-attachments',{count})});
  const featHeaderCollapse=useComposeFeature('layout.headerCollapse'),featRibbonAutoHide=useComposeFeature('layout.ribbonAutoHide');
  const headerValidNow=()=>headerValid({to:to(),cc:cc(),bcc:bcc(),subject:subject()});
  const headerAutoSeconds=()=>{const value=settings()['mail.compose.headerAutoCollapseSeconds']?.value;return typeof value==='number'&&value>=0?value:0;};
  const headerEmpty=()=>to().trim()===''&&cc().trim()===''&&bcc().trim()===''&&subject().trim()==='';
  // What the rich editor's selection is on. The HTML editors keep their own Table tab; the rich editor's
  // Table layout and Picture tabs show only while the caret is in a table or an image is selected.
  const [editorContext,setEditorContext]=createSignal<EditorContext>({image:false,table:false});
  // Reply-To: setting, admin gate, flag and the derived state the row and the send use.
  const featReplyTo = useComposeFeature('options.replyTo');
  const replyToSetting = () => { const v = settings()['compose.replyTo.show']?.value; return isReplyToShow(v) ? v : 'auto'; };
  const replyToAllowed = () => settings()['compose.replyTo.allowOverride']?.value !== false;
  createEffect(() => { const own = identity()?.replyTo ?? ''; if (!replyToEdited()) setReplyToText(own); });
  const repliesToReplyTo = () => (replySource?.replyTo?.length ?? 0) > 0;
  const replyToShown = () => featReplyTo() && replyToRowVisible({ show: replyToSetting(), hasValue: replyToText().trim() !== '', toggled: replyToToggled(), repliesToReplyTo: repliesToReplyTo() });
  const replyToCheck = createMemo(() => checkReplyTo(replyToText(), identity()?.email ?? ''));
  const replyToValue = () => replyToForSend({ edited: replyToEdited(), text: replyToText(), allowOverride: replyToAllowed() });
  const visibleTabs=():('message'|'format'|'insert'|'layout'|'table'|'picture'|'security'|'delivery')[]=>richMode()
    ?['message','format','insert','layout',...(sourceMode()||editorContext().table?['table' as const]:[]),...(!sourceMode()&&editorContext().image?['picture' as const]:[]),'security','delivery']
    :['message','format','insert','layout','security','delivery'];
  createEffect(()=>{if(!visibleTabs().includes(ribbonTab()))setRibbonTab('message');});
  const noRecipients=()=>to().trim()===''&&cc().trim()===''&&bcc().trim()===''&&(attempted()||subject().trim()!==''||hasAuthoredBody());
  const lacksAttachment=createMemo(()=>policyOf('missingAttachment')!=='allow'&&attachments().length===0&&inlineImages().length===0&&!attachPublicKey()&&mentionsAttachment(body()));
  const severityOf=(id:CheckId):'danger'|'warning'=>policyOf(id)==='deny'?'danger':'warning';
  const [typingFocused,setTypingFocused]=createSignal(false);
  const typingFocusEnabled=()=>props.active!==false&&!compact()&&settings()['mail.compose.focusOnTyping']?.value!==false;
  createEffect(()=>{
    if(!typingFocusEnabled())setTypingFocused(false);
    props.onTypingFocusChange?.(typingFocused());
  });
  createEffect(on(composerAuthority,()=>setTypingFocused(false),{defer:true}));
  onCleanup(()=>props.onTypingFocusChange?.(false));
  /** Open the header so a field in it can take focus. */
  const revealHeader=():void=>{setTypingFocused(false);setAttentionTick(n=>n+1);};
  const typingGestures:TypingFocusGestures={
    typed:()=>{if(typingFocusEnabled())setTypingFocused(true);},
    reveal:()=>{if(!typingFocused())return false;revealHeader();return true;},
  };
  function showTypingControls():void {
    revealHeader();
    const editor=editorApi();
    if(editor)editor.focus();else plainArea?.focus({preventScroll:true});
  }
  createEffect(on(ccBccOpen,()=>revealHeader(),{defer:true}));
  const jumpToIssue=(issue:SendIssue):void=>{revealHeader();focusIssue(issue);queueMicrotask(()=>focusIssue(issue));};
  const statusItems=createMemo<StatusItem[]>(()=>{
    const items:StatusItem[]=[];
    const failure=error();
    if(failure)items.push({id:'error',severity:'danger',icon:'alert',label:failure,assertive:true,testId:'compose-status-error'});
    const inline=inlineError();
    if(inline)items.push({id:'inline-error',severity:'danger',icon:'alert',label:inline,assertive:true});
    if(noRecipients())items.push({id:'no-recipients',severity:attempted()?'danger':'warning',icon:'users',label:t('mail-status-no-recipients'),onClick:()=>{revealHeader();recipientInputs.to?.focus();queueMicrotask(()=>recipientInputs.to?.focus());}});
    for(const bad of liveInvalid())items.push({id:`invalid-${bad}`,severity:severityOf('invalidRecipients'),icon:'alert',label:t('mail-alert-invalid',{address:isolate(bad)}),testId:'compose-status-invalid',onClick:()=>jumpToIssue({id:'invalidRecipients',details:[bad]})});
    if(subjectAlert()||(attempted()&&policyOf('emptySubject')!=='allow'&&subject().trim()===''))items.push({id:'subject',severity:severityOf('emptySubject'),icon:'edit',label:t('mail-alert-subject'),onClick:()=>{revealHeader();subjectInput?.focus();queueMicrotask(()=>subjectInput?.focus());}});
    if(lacksAttachment())items.push({id:'attachment',severity:severityOf('missingAttachment'),icon:'attachment',label:t('mail-status-no-attachment'),detail:t('mail-check-attachment')});
    if(externalMode()!=='off'&&outside().length>0){
      const domains=isolate(externalDomains(outside().filter(isMailbox)).join(', '));
      const detail=`${t('mail-external-line',{count:outside().length,domains})} ${t('mail-external-help')}`;
      if(externalMode()==='confirm'){
        const reviewed=reviewedRecipients()===recipientReviewKey();
        items.push({id:'external',severity:reviewed?'success':'warning',icon:reviewed?'check':'alert',label:t(reviewed?'mail-status-external-reviewed':'mail-status-external',{count:outside().length}),detail,...(reviewed?{}:{actionLabel:t('mail-status-external-review'),onAction:()=>setReviewedRecipients(recipientReviewKey())})});
      } else if(!externalHidden()){
        items.push({id:'external',severity:'neutral',subdued:true,icon:'alert',label:t('mail-status-external',{count:outside().length}),detail,actionLabel:t('mail-external-dismiss'),onAction:()=>setDismissedExternal(outside())});
      }
    }
    if(builtHeaders().errors.length>0)items.push({id:'message-options-invalid',severity:'warning',icon:'alert',label:t('mo-status-invalid'),detail:t('mo-status-invalid-help'),testId:'compose-status-message-options'});
    if(msgOpts().sensitivity==='company-confidential'&&outside().length>0)items.push({id:'confidential-external',severity:'warning',icon:'alert',label:t('mo-status-confidential-external',{count:outside().length}),detail:t('mo-confidential-external',{count:outside().length}),testId:'compose-status-confidential-external'});
    if(featReplyTo()&&replyToShown()){
      const check=replyToCheck();
      for(const bad of check.invalid)items.push({id:`replyto-invalid-${bad}`,severity:'danger',icon:'alert',label:t('mail-status-replyto-invalid',{address:isolate(bad)}),testId:'compose-status-replyto-invalid',onClick:()=>{revealHeader();setReplyToToggled(true);}});
      if(check.external.length>0)items.push({id:'replyto-external',severity:'warning',icon:'alert',label:t('mail-status-replyto-external',{domains:isolate(check.external.join(', '))}),detail:t('mail-status-replyto-external-help'),testId:'compose-status-replyto-external',onClick:()=>{revealHeader();setReplyToToggled(true);}});
    }
    const choice=autoPick();
    if(choice){
      const address=isolate(choice.address??'');const who=isolate(identity()?.email??'');
      // A match names the header it came from: "Replying from X because it matched Delivered-To".
      const header=choice.source?HEADER_LABELS[choice.source]:'';const via=header!==''&&choice.reason.startsWith('match');
      items.push({id:'identity',severity:'neutral',icon:'mail',label:via?t('mail-status-from-via',{identity:who,header}):t(`mail-status-from-${choice.reason}`,{identity:who}),detail:t(`mail-compose-from-why-${choice.reason}`,{address,identity:who})+(via?` ${t('mail-compose-from-via',{header})}`:''),testId:'compose-from-hint',actionLabel:t('mail-compose-from-change'),onAction:()=>{setFromVisibleOverride(true);revealHeader();}});
    }
    if(uploading())items.push({id:'upload',severity:'busy',icon:'attachment',label:t('mail-compose-uploading')});
    if(busy())items.push({id:'send-progress',severity:'busy',icon:'mail',label:t('mail-compose-sending')});
    if(sendAt()!==''){const when=new Date(sendAt());if(!Number.isNaN(when.getTime()))items.push({id:'scheduled',severity:'neutral',icon:'clock',label:t('mail-compose-recall-scheduled',{when:regionalDateTime(when)})});}
    const held=app.cancelableOutbox().length;
    if(held>0)items.push({id:'recall',severity:'neutral',icon:'clock',label:t('mail-status-held',{count:held}),onClick:()=>openRecall()});
    if(!localDraftAuthority())items.push({id:'storage',severity:'warning',icon:'alert',label:t('mail-status-storage'),detail:t('mail-compose-private-storage-unavailable')});
    if(!busy()&&sendOutcomeUnknown())items.push({id:'send-outcome',severity:'warning',icon:'alert',label:t('mail-outbox-uncertain'),detail:t('mail-outbox-uncertain-note')});
    const status=remoteStatus();
    if(pendingDraft&&draftPersistenceState()==='unavailable'&&status!=='saved')items.push({id:'local-storage',severity:'warning',icon:'alert',label:t('mail-status-storage'),detail:t('mail-compose-encrypted-storage-unavailable')});
    const localSaved=!!pendingDraft&&draftPersistenceState()==='saved';
    const localDetail=localSaved?t('mail-draft-local-saved'):undefined;
    const retry=()=>draftCommandBusy()?{}:{actionLabel:t('mail-status-retry'),onAction:()=>void saveDraftNow()};
    const draftBase={id:'draft',testId:'account-draft-status'};
    if(protectedDraft())items.push({...draftBase,severity:'neutral',icon:'lock',label:t('mail-status-protected'),detail:t('mail-draft-protected')});
    else if(remoteDiscardPending())items.push({...draftBase,severity:'warning',icon:'alert',label:t('mail-draft-status-saved'),detail:t('mail-draft-discard-pending')});
    else if(status==='saving')items.push({...draftBase,severity:'busy',icon:'refresh',label:t('mail-status-saving')});
    else if(status==='saved')items.push({...draftBase,severity:'success',icon:'check',label:t('mail-status-saved',{time:savedTime(savedAt()??new Date())}),detail:t('mail-status-saved-full',{time:savedTime(savedAt()??new Date())})});
    else if(isOffline()&&localSaved)items.push({...draftBase,severity:'neutral',icon:'check',label:t('mail-draft-local-saved'),detail:t('common-offline')});
    else if(remoteCleanupPending())items.push({...draftBase,severity:'warning',icon:'alert',label:t('mail-draft-status-saved'),detail:t('mail-draft-cleanup-pending'),...retry()});
    else if(status==='error')items.push({...draftBase,severity:'danger',icon:'alert',label:t('mail-status-not-saved'),detail:[remoteSaveProblem()?draftFailureMessage(remoteSaveProblem()!):t('mail-draft-save-failed'),localDetail].filter(Boolean).join(' '),...retry()});
    else if(status==='conflict'||status==='removed')items.push({...draftBase,severity:'warning',icon:'alert',label:t(status==='removed'?'mail-status-not-saved':'mail-status-conflict'),detail:[t(status==='removed'?'mail-draft-removed':'mail-draft-conflict'),localDetail].filter(Boolean).join(' '),...(draftCommandBusy()?{}:{actionLabel:t('mail-draft-save-copy'),onAction:()=>void saveAsCopy()})});
    else if(status==='uncertain')items.push({...draftBase,severity:'warning',icon:'alert',label:t('mail-status-uncertain'),detail:[t('mail-draft-status-uncertain'),localDetail].filter(Boolean).join(' '),...retry()});
    else if(!remoteReady()&&remoteListFailed())items.push({...draftBase,severity:'warning',icon:'alert',label:t('mail-drafts-popup-load-failed'),...(localDetail?{detail:localDetail}:{}),...(draftCommandBusy()?{}:{actionLabel:t('mail-status-retry'),onAction:()=>void refreshRemoteDrafts()})});
    else if(localSaved)items.push({...draftBase,severity:'neutral',icon:'check',label:t('mail-draft-local-saved'),...(status==='unsupported'?{detail:t('mail-draft-status-unsupported')}: {})});
    else if(status==='pending')items.push({...draftBase,severity:'neutral',icon:'edit',label:t('mail-draft-status-pending')});
    else if(status==='unsupported')items.push({...draftBase,severity:'neutral',icon:'info',label:t('mail-status-unsupported'),detail:t('mail-draft-status-unsupported')});
    return items;
  });

  const NoticeOptions=(options:{ribbon?:boolean})=>(          <section class={options.ribbon?"compose-rib__form":"compose__signature"} aria-label={t('notices-title')}>
            <label>{t('notices-title')} <select aria-label={t('notices-title')} value={noticeMode()} onChange={event=>{noteDraftOption();setNoticeMode(event.currentTarget.value as NoticeChoice['mode']);}}><option value="auto">{t('notices-auto')}</option><option value="none">{t('notices-none')}</option><option value="manual">{t('notices-manual')}</option></select></label>
            <Show when={noticeMode()==='manual'}><For each={noticeTemplates().filter(row=>row.enabled)}>{row=><label class="compose__option"><input type="checkbox" checked={noticeIds().includes(row.id)} onChange={event=>{noteDraftOption();setNoticeIds(ids=>event.currentTarget.checked?[...ids,row.id]:ids.filter(id=>id!==row.id));}}/>{row.title}</label>}</For></Show>
            <For each={applicableNotices()}>{row=><p data-testid="compose-notice-preview"><strong>{row.title}</strong> — {row.text}</p>}</For>
          </section>);
  const SendAction=(action:{ribbon?:boolean})=>(<button type="submit" form={composeId} class={`btn btn--primary ${a11y.focusable}`} classList={{'compose-rib__large':action.ribbon===true}} disabled={!mailFeature('allowSend')||busy()||resolvingReplySender()||discardCurrentOpen()||discardCurrentBusy()} title={mailFeature('allowSend')?undefined:mailFeatureOffTitle()}>
            <Icon name="sent"/><span class={action.ribbon?'compose-rib__text':undefined}>{busy() ? t('mail-compose-sending') : sendAt() !== '' ? t('mail-compose-schedule') : t('mail-compose-send')}</span>
          </button>);
  const ScheduleAction=()=>(<Show when={featureOn('compose.scheduled_send')&&mailFeature('allowSend')}><SendLaterMenu disabled={busy()||resolvingReplySender()} onPick={value=>{setSendAt(value);queueMicrotask(()=>backdropEl?.querySelector<HTMLFormElement>('form.compose')?.requestSubmit());}}/></Show>);
  const DiscardAction=()=>(<button type="button" class="btn btn--ghost compose-action--secondary" data-detached-local="" aria-haspopup="dialog" aria-label={t('mail-draft-discard-account')} disabled={busy()||uploading()||discardCurrentBusy()} onClick={()=>setDiscardCurrentOpen(true)} data-tooltip={t('mail-draft-discard-confirm')}><Icon name="delete"/><span>{t('mail-draft-discard-account')}</span></button>);
  function draftCommandBusy():boolean{return busy()||uploading()||discardCurrentOpen()||discardCurrentBusy()||isOffline();}
  const SaveDraftAction=()=><Show when={remoteReady()&&!protectedDraft()}>
    <button type="button" class="btn btn--ghost compose__save-draft" disabled={draftCommandBusy()||remoteStatus()==='saving'} onClick={()=>void saveDraftNow()}><Icon name="file"/>{t('mail-draft-save-now')}</button>
  </Show>;
  const DraftsAction=()=>(<button
              type="button"
              class={`btn btn--ghost ${a11y.focusable}`}
              data-testid="open-drafts"
              aria-haspopup="dialog"
              aria-expanded={draftsOpen()}
              onClick={() => (draftsOpen() ? setDraftsOpen(false) : openDrafts())}
            >
              <Icon name="file"/> {t('mail-compose-drafts')}
            </button>);
  const RecallAction=()=>(<button
              type="button"
              class={`btn btn--ghost ${a11y.focusable}`}
              data-testid="open-recall"
              aria-label={t('mail-compose-recall')}
              data-tooltip={t('mail-compose-recall-help')}
              aria-expanded={recallOpen()}
              onClick={() => (recallOpen() ? setRecallOpen(false) : openRecall())}
            >
              <Icon name="clock"/> <span>{t('mail-compose-recall')}</span>
            </button>);
  const CloseAction=()=>(<Show when={!props.embedded}><button type="button" class={`btn btn--ghost ${a11y.iconButton}`} aria-label={t('mail-compose-close')} onClick={() => void closeWithDraftSave()}>
              <Icon name="close" />
            </button></Show>);
  const [shortcutHelp,setShortcutHelp]=createSignal(false);
  const rootKeymap=createMemo(()=>composerKeymap(composeFeatureOn));
  const pane = (selector:string) => backdropEl?.querySelector<HTMLElement>(selector);
  const shortcutHost=createComposeShortcutHost({
    form:()=>backdropEl?.querySelector<HTMLFormElement>('form.compose'),
    busy:()=>!mailFeature('allowSend')||busy()||uploading()||resolvingReplySender()||discardCurrentOpen()||discardCurrentBusy(),
    saveDraft:()=>{if(!draftCommandBusy()&&remoteStatus()!=='saving')void saveDraftNow();},
    openShortcutsHelp:()=>setShortcutHelp(true),
    requestLink:({selectedText})=>requestComposeLink(selectedText),
    panes:()=>({
      recipients:toInputEl&&(()=>{revealHeader();toInputEl?.focus();}),
      subject:subjectInput&&(()=>{revealHeader();subjectInput?.focus();}),
      ribbon:pane('[role="tablist"]'),
      body:showTypingControls,
      attachments:pane('.compose__attachments'),
      status:pane('.compose-status'),
    }),
    currentPane:()=>{
      const focused=backdropEl?.ownerDocument.activeElement;
      if(!focused)return null;
      if(focused===subjectInput)return 'subject';
      if(focused.closest('.field--grow'))return 'body';
      if(focused.closest('.compose__attachments'))return 'attachments';
      if(focused.closest('.compose-status'))return 'status';
      if(focused.closest('[role="tablist"],[role="tabpanel"]')?.closest('form.compose'))return 'ribbon';
      return 'recipients';
    },
  });
  let composing=false;
  const activeShortcutHost=()=>props.active!==false&&!shortcutHelp()&&!composing&&!recipientComposing()&&checkPrompt()===null?shortcutHost:undefined;
  const rootKeys=composeKeys({host:activeShortcutHost,root:()=>backdropEl,keymap:rootKeymap});
  const onComposeKeyDown=(event: KeyboardEvent):void=>{
    if(!event.ctrlKey&&!event.metaKey&&event.key!=='F6'&&event.key!=='Tab'&&event.key!=='Escape')return;
    if(event.defaultPrevented||event.isComposing||event.keyCode===229||!activeShortcutHost()||inModalSurface(event.target,backdropEl))return;
    if(officeShortcutsOn()&&rootKeys(event))return;
    // A disabled or repeated send chord must not activate the form implicitly.
    if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)&&(event.target as Element).matches('input,button')){
      event.preventDefault();
      return;
    }
    if(!event.ctrlKey&&!event.metaKey&&!event.altKey)onDialogKeyDown(event);
  };
  return (
    <div
      class={props.embedded ? "workspace-compose" : "compose__backdrop"}
      role={props.embedded ? "region" : "dialog"}
      aria-modal={props.embedded ? undefined : "true"}
      aria-label={t('mail-compose-label')}
      ref={backdropEl}
      onCompositionStart={()=>{composing=true;}}
      onCompositionEnd={()=>{composing=false;}}
      onKeyDown={onComposeKeyDown}
    >
      <form id={composeId} class="compose" classList={{'compose--compact':compact()}} data-typing-focus={typingFocused()?'true':undefined} onSubmit={(e) => void onSubmit(e)}>
        <retrySendConfirm.Dialog/>
        <Show when={shortcutHelp()&&props.active!==false}>
          <Suspense><ComposeShortcutsHelp featureOn={composeFeatureOn} onClose={()=>setShortcutHelp(false)}/></Suspense>
        </Show>
        <ComposeDropZone host={dropHost}/>
        <Show when={!centralizedCommands()}><header class="compose__header">
          <SendAction/>
          <ScheduleAction/>
          <h2 class={a11y.srOnly}>{t(initial !== undefined ? TITLE_KEY[initial.mode] : 'mail-compose-title')}</h2>
          <div class="compose__header-actions">
            <SaveDraftAction/>
            <DiscardAction/>
            <RecallAction/>
            <CloseAction/>
          </div>
        </header></Show>


        {/* Discard confirmations and the unsaved-close prompt share one themed modal,
            mounted in the composer's own document (a detached window, when torn off). */}
        <ConfirmDialog open={checkPrompt()!==null} testId="compose-send-checks" mount={dialogMount()} danger={false}
          title={t('mail-check-title')} confirmLabel={t('mail-check-send-anyway')} cancelLabel={t('mail-check-review')}
          onCancel={()=>answerChecks('review')} onConfirm={()=>answerChecks('send')}>
          <p>{t('mail-check-intro')}</p>
          <ul class="compose-check-list"><For each={checkPrompt()?.asked??[]}>{issue=><li>{issueText(issue)}</li>}</For></ul>
          <Show when={(checkPrompt()?.rememberable.length??0)>0}><label class="compose-check-remember"><input type="checkbox" checked={rememberChecked()} onChange={event=>setRememberChecked(event.currentTarget.checked)}/>{t('mail-check-remember')}</label></Show>
        </ConfirmDialog>
        <ConfirmDialog open={discardCurrentOpen()} testId="compose-discard-confirm" mount={dialogMount()}
          title={t('mail-draft-discard-title')} body={discardDetail(subject())}
          confirmLabel={t('mail-draft-discard-action')} cancelLabel={t('mail-draft-keep-editing')}
          describeError={discardFailureMessage}
          onCancel={()=>{if(!discardCurrentBusy())setDiscardCurrentOpen(false);}} onConfirm={async()=>{
            if(!await discardCurrentDraft(true))throw new DraftSaveError('draftDiscardPending');
          }}/>
        <ConfirmDialog open={discardConfirmation()!==null} testId="compose-discard-account-confirm" mount={dialogMount()}
          title={t('mail-draft-discard-title')} body={discardDetail(discardConfirmation()?.summary.subject)}
          confirmLabel={t('mail-draft-discard-action')} cancelLabel={t('mail-draft-keep-editing')}
          onCancel={()=>setDiscardConfirmation(null)} onConfirm={async()=>{const row=discardConfirmation();if(row)await discardRemoteDraft(row);setDiscardConfirmation(null);}}/>
        <ConfirmDialog open={closePrompt()!==null} testId="compose-close-confirm" mount={dialogMount()}
          title={t('mail-draft-close-title')} body={closePrompt()?.body??''}
          confirmLabel={t('mail-draft-discard-action')} cancelLabel={t('mail-draft-keep-editing')}
          onCancel={()=>closePrompt()?.answer(false)} onConfirm={()=>closePrompt()?.answer(true)}/>
        <DraftsPopup
          onView={id=>{setDraftsOpen(false);requestDraftPreview(id);}}
          open={draftsOpen()}
          accountDrafts={remoteDrafts}
          localDrafts={drafts}
          accountSupported={remoteReady()}
          loading={remoteLoading()}
          loadFailed={remoteListFailed()}
          currentId={draftId}
          mount={dialogMount()}
          onRetryLoad={()=>void refreshRemoteDrafts()}
          onOpenAccount={id=>void resumeRemoteDraft(id)}
          onOpenLocal={draft=>void openLocalDraft(draft)}
          onDiscardAccount={discardRemoteDraft}
          onDiscardLocal={discardDraft}
          onForgetLocal={forgetDraftCopy}
          onClose={() => setDraftsOpen(false)}
        />
        <Show when={recallOpen()}>
          <RecallPanel submissions={app.cancelableOutbox} onRecall={recallSubmission} loading={app.outboxLoading() || recallBusy()} failed={recallError()} />
        </Show>

        <Show when={compact()}><section class="compose__quick-summary" aria-label={t('mail-quick-reply')}><Show when={customFrom()}><p><strong>{t('mail-compose-from')}:</strong> {isolate(fromOverride())}</p></Show><p><strong>{t('mail-compose-to')}:</strong> {to()}<Show when={cc()}>{' · '}{t('mail-compose-cc')}: {cc()}</Show><Show when={bcc()}>{' · '}{t('mail-compose-bcc')}: {bcc()}</Show></p><p>{subject()}</p><button type="button" class="btn btn--ghost" onClick={() => setExpanded(true)}>{t('mail-quick-reply-expand')}</button></section></Show>
        <Show when={!compact()}>
          <ComposeHeader mode={headerMode} summary={headerSummaryText} empty={headerEmpty} attention={attentionTick} valid={headerValidNow} autoCollapseSeconds={headerAutoSeconds} collapsible={featHeaderCollapse} typingFocus={typingFocused} onRevealTypingFocus={revealHeader}>
          <Show when={showFrom()}><label class="field compose__from compose__from-row">
            <span>{t('mail-compose-from')}</span>
            <select onChange={(e) => { const value=e.currentTarget.value; noteDraftOption(); pickIdentity(value === "__custom_from__" ? identityId() : value); setCustomFrom(value === "__custom_from__"); }}>
              <Show when={app.identities().length===0}><option value="" selected={fromSelection()===''}>{isolate(app.me()?.username ?? t('mail-compose-from-default'))}</option></Show>
              <option value="__custom_from__" selected={fromSelection()==='__custom_from__'}>{t('mail-compose-from-custom')}</option>
              <For each={app.identities()}>
                {(id) => (
                  <option value={id.id} selected={id.id===fromSelection()}>
                    {isolate(id.name)} &lt;{id.email}&gt;{id.label ? ` (${isolate(id.label)})` : ''}
                  </option>
                )}
              </For>
            </select>
          </label></Show>
          <Show when={customFrom()}><label class="field compose__from"><span>{t('mail-compose-from-alias')}</span><input type="text" inputMode="email" required maxlength={320} autocomplete="off" autocapitalize="off" spellcheck={false} value={fromOverride()} onInput={event=>{identityTouched=true;automaticVirtualSender=undefined;cancelReplySender();setFromOverride(event.currentTarget.value);}} onKeyDown={event=>{
            if(event.key!=='Enter'||event.isComposing||event.keyCode===229)return;
            event.preventDefault();event.stopPropagation();
            const address=event.currentTarget.value.trim();
            if(!isMailbox(address)){setError(t('mail-compose-from-invalid'));return;}
            setFromOverride(address);setError(previous=>previous===t('mail-compose-from-invalid')?null:previous);toInputEl?.focus();
          }} aria-describedby={fromHelpId}/><small id={fromHelpId}>{t('mail-compose-from-alias-help')}</small></label></Show>

        <div class="field compose__to">
          <span>{t('mail-compose-to')}</span>
          <RecipientTokenField {...recipientProps('to')} placeholder={t('mail-compose-to-placeholder')}>{suggestionList('to')}</RecipientTokenField>
          <span class={`compose-head__ccbcc ${ccbccGroup}`}><button type="button" class={ccbccToggle} data-testid="compose-head-ccbcc" aria-pressed={ccBccOpen()} aria-controls={`${composeId}-ccbcc`} onClick={()=>setCcBccOpen(!ccBccOpen())}>{t('mail-compose-cc')} {t('mail-compose-bcc')}</button><Show when={featReplyTo()&&replyToToggleAvailable(replyToSetting())}><button type="button" class={ccbccToggle} data-testid="compose-head-replyto" aria-pressed={replyToShown()} aria-controls={`${composeId}-replyto`} onClick={()=>setReplyToToggled(!replyToShown())}>{t('mail-compose-reply-to')}</button></Show></span>
        </div>
        {addressCard.card()}

        {/* V7 GAL autocomplete (plan §2.7): an ADDITIONAL recipient source beside
            contacts. Mounted only when a directory is configured, so an unconfigured
            deployment's To field is unchanged. Picking a distribution group also
            offers expand-before-send below. */}
        <Show when={recipientAutocompleteEnabled() && app.directory.enabled() && galToken().length > 0}>
          <div class="compose__gal" data-testid="compose-gal" ref={galContainer}
            onFocusOut={event=>{
              const next=event.relatedTarget as Node|null;
              if(next!==toInputEl&&(!next?.nodeType||!event.currentTarget.contains(next)))setGalToken('');
            }}>
            <DirectorySearch
              query={galToken()}
              onPick={pickGalEntry}
              service={app.directory.service}
              debounceMs={120}
            />
          </div>
        </Show>
        <Show when={pickedGroup()}>
          {(group) => (
            <GroupExpand
              group={group()}
              service={app.directory.service}
              onExpand={(members) => expandGroupInTo(group(), members)}
            />
          )}
        </Show>

        <Show when={ccBccOpen()}>
          <div id={`${composeId}-ccbcc`} class="field compose__to">
            <span>{t('mail-compose-cc')}</span>
            <RecipientTokenField {...recipientProps('cc')}>{suggestionList('cc')}</RecipientTokenField>
          </div>
          <div class="field compose__to">
            <span>{t('mail-compose-bcc')}</span>
            <RecipientTokenField {...recipientProps('bcc')}>{suggestionList('bcc')}</RecipientTokenField>
          </div>
        </Show>

        <Show when={replyToShown()}>
          <div id={`${composeId}-replyto`} class="field compose__to" data-testid="compose-replyto-row">
            <span>{t('mail-compose-reply-to')}</span>
            <RecipientTokenField field="replyto" groupLabel={t('mail-recipient-chips',{field:t('mail-compose-reply-to')})} value={replyToText()} separator={separator()} autoChip={autoChip()} nameOf={contactName}
              onChange={(value)=>{if(!replyToAllowed())return;setReplyToEdited(true);setReplyToText(value);}} />
            <Show when={!replyToAllowed()}><small data-testid="compose-replyto-locked">{t('mail-compose-reply-to-locked')}</small></Show>
            <Show when={repliesToReplyTo()}><small data-testid="compose-replyto-note">{t('mail-compose-reply-to-note',{address:isolate((replySource?.replyTo??[]).map(a=>a.email).join(', '))})}</small></Show>
          </div>
        </Show>

        <label class="field compose__subject">
          <span>{t('mail-compose-subject')}</span>
          <input type="text" ref={subjectInput} spellcheck={true} value={subject()} onInput={(e) => setSubject(e.currentTarget.value)} />
        </label>
          </ComposeHeader>
        </Show>
        {/* Shared attachment list (Nextcloud + local-file uploads). Rendered
            independent of any backend gate so a local-file attach shows even when
            no Nextcloud account is linked. */}
        <Show when={attachments().length > 0}>
          <ul class="compose__attachments" aria-label={t('mail-compose-attachments')} data-testid="compose-attachments">
            <For each={attachments()}>
              {(a) => (
                <li
                  draggable="true"
                  onDragStart={(e) => { e.dataTransfer?.setData('application/x-mailwoman-compose-attachment', a.blobId); if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'; }}
                  onDragOver={(e) => { if (e.dataTransfer?.types.includes('application/x-mailwoman-compose-attachment')) e.preventDefault(); }}
                  onDrop={(e) => {
                    const id = e.dataTransfer?.getData('application/x-mailwoman-compose-attachment');
                    if (!id || id === a.blobId) return;
                    e.preventDefault(); e.stopPropagation();
                    setAttachments((cur) => {
                      const from = cur.findIndex((x) => x.blobId === id), to = cur.findIndex((x) => x.blobId === a.blobId);
                      if (from < 0 || to < 0) return cur;
                      const next = [...cur]; const [moved] = next.splice(from, 1); next.splice(to, 0, moved!); return next;
                    });
                  }}
                >
                  <span title={a.name}>{a.name}</span>
                  <Show when={!protectedDraft()}><DraftAttachmentOpen owner={composerAuthority()} downloadUrl={app.downloadUrl()} file={a} onOpenAttachment={props.onOpenAttachment} onDownloadAttachment={props.onDownloadAttachment}/></Show>
                  <button
                    type="button"
                    class={`btn btn--ghost ${a11y.iconButton}`}
                    aria-label={t('mail-compose-remove-attachment', { name: isolate(a.name) })}
                    onClick={() => setAttachments((cur) => cur.filter((x) => x.blobId !== a.blobId))}
                  >
                    <Icon name="close" />
                  </button>
                </li>
              )}
            </For>
          </ul>
        </Show>

        {/* A file over the attachment limit (t39 L7): upload it to the linked
            Nextcloud and insert a share link instead. */}
        <For each={featureOn('compose.share_links') ? oversized() : []}>
          {(file) => (
            <div class="compose__share-link" data-testid="compose-share-link">
              <ShareLinkComposer
                file={file}
                service={app.nextcloud.service}
                onCreated={(link) => insertShareLink(file, link)}
                onDismiss={() => setOversized((cur) => cur.filter((f) => f !== file))}
              />
            </div>
          )}
        </For>
        {/* The composer ribbon (t38): pinned, or auto-hide with only the history
            and tab names showing. It pushes the body down when it opens (never
            covers it) and has a fixed height, so the body (flex:1, t37) takes
            exactly what is left. Every group is three rows; a tab too narrow
            for its groups folds the lowest-priority ones into dropdowns. Hidden
            tabs stay mounted, so the security evaluation is always live. */}
        <EditorRibbon
          state={ribbon}
          class={centralizedCommands()?'workspace-command-ribbon':undefined}
          mount={props.ribbonMount}
          active={props.active}
          modeToggle={featRibbonAutoHide}
          visible={()=>visibleTabs()}
          history={editorApi}
          showHistory={()=>richMode()}
          htmlViewTab="message"
          headingActions={()=><Show when={centralizedCommands()}><SaveDraftAction/></Show>}
          tabs={[
            {id:'message',before:()=><>
              <Show when={centralizedCommands()}>
                <RibbonGroup label={t('mail-compose-title')} icon="sent" priority={100} testId="compose-group-message">
                  <RibbonItem size="large"><SendAction ribbon/></RibbonItem>
                  <Show when={featureOn('compose.scheduled_send')&&mailFeature('allowSend')}><RibbonItem><ScheduleAction/></RibbonItem></Show>
                  <RibbonItem><DiscardAction/></RibbonItem>
                  <RibbonItem><RecallAction/></RibbonItem>
                  <Show when={!props.embedded}><RibbonItem><CloseAction/></RibbonItem></Show>
                </RibbonGroup>
              </Show>
              <SignatureGroup compact controller={signatureController} groups={signatureGroups} disabled={()=>busy()||!ownsDraft()}
                onOpen={openSignatureLibrary} loading={signatureLibraryLoading}
                onEdit={(_mode,target)=>{signatureReturnTo=target;setSignatureManager(true);}} onError={setError}/>
              <Show when={featureOn('compose.attachments')&&featAttachFile()}>
                <RibbonGroup label={t('mail-compose-attachments')} priority={82} icon="attachment" testId="compose-message-attach">
                  <RibbonItem size="large"><button type="button" class="btn btn--ghost compose-rib__large" disabled={busy()||uploading()||uploadUrl()===null||!ownsDraft()||app.accountId()===null} onClick={()=>attachmentInput?.click()}>
                    <Icon name="attachment"/><span class="compose-rib__text">{uploading()?t('mail-compose-uploading'):t('mail-compose-attach-file')}</span>
                  </button></RibbonItem>
                </RibbonGroup>
              </Show>
            </>,after:()=><>
              <Show when={featureOn('compose.rich_text')}><BodyModeGroup label={t('mail-compose-ribbon-message-type')} priority={62} value={()=>!richMode()?'plain':sourceMode()?'html':'rich'} onChange={mode=>{noteDraftOption();changeFormat(mode);}}/></Show>
              <RibbonGroup label={t('mail-compose-ribbon-recipients')} priority={84} icon="users" testId="compose-group-recipients">
                <Show when={featureOn('contacts')}><RibbonItem><AddressBookAction cards={()=>app.contacts()} lookup={(query,signal)=>app.autocompleteContacts?.(query,signal)??Promise.resolve([])} scope={composerAuthority}
                  disabled={busy()||!ownsDraft()} onPick={(field,contact)=>{
                    if(!ownsDraft()||busy())return;
                    const [read,write]=recipientFields[field];
                    const otherValues=(['to','cc','bcc'] as const).filter(other=>other!==field).map(other=>recipientFields[other][0]());
                    const next=toWithMention(read(),otherValues[0]??'',otherValues[1]??'',contact,separator()==='semicolon'?';':',');
                    if(field==='bcc'&&next!==read())bccEdited=true;
                    write(next);
                    if(field!=='to')setCcBccOpen(true);
                    revealHeader();queueMicrotask(()=>recipientInputs[field]?.focus());
                  }}/></RibbonItem></Show>
                <RibbonItem><button type="button" class="btn btn--ghost" onClick={checkNames} data-tooltip={t('mail-compose-check-names-help')}><Icon name="check"/><span class="compose-rib__text">{t('mail-compose-check-names')}</span></button></RibbonItem>
                <RibbonItem><button type="button" class="btn btn--ghost" data-testid="compose-show-cc-bcc" aria-pressed={ccBccOpen()} onClick={()=>setCcBccOpen(!ccBccOpen())}><Icon name="users"/><span class="compose-rib__text">{t('mail-compose-show-cc-bcc')}</span></button></RibbonItem>
                <RibbonItem><button type="button" class="btn btn--ghost" aria-pressed={showFrom()} onClick={()=>setFromVisibleOverride(!showFrom())}><Icon name="mail"/><span class="compose-rib__text">{t('mail-compose-from')}</span></button></RibbonItem>
              </RibbonGroup>
              <Show when={featureOn('labels')||importanceAllowed()}><RibbonGroup label={t(featureOn('labels')?'mail-labels-menu':'mail-compose-group-priority')} priority={78} icon={featureOn('labels')?'tag':'flag'} testId="compose-message-labels">
                <Show when={featureOn('labels')}><RibbonItem><ComposeLabels tags={ownsDraft()&&app.accountId()!==null?app.tags():[]} selected={tagIds()} disabled={busy()||!ownsDraft()||app.accountId()===null} onToggle={(id,active)=>{
                  if(busy()||!ownsDraft()||!featureOn('labels')||!app.tags().some(tag=>tag.id===id))return;
                  noteDraftOption();setTagIds(ids=>active?composeLabelIds([...ids,id]):ids.filter(value=>value!==id));
                }}/></RibbonItem></Show>
                <Show when={importanceAllowed()}><RibbonItem>
                  <RibbonPopover label={t('mail-compose-importance')} icon="flag" buttonClass="btn btn--ghost" disabled={busy()||!ownsDraft()}>
                    <div class="compose-rt__menu" role="group" aria-label={t('mail-compose-importance')}>
                      <For each={['high','normal','low'] as const}>{value=><button type="button" class="compose-rt__menuitem" aria-pressed={importance()===value} onClick={()=>{noteDraftOption();setImportance(value);}}><Icon name={importance()===value?'check':'flag'}/><span>{t(`mail-compose-importance-${value}`)}</span></button>}</For>
                    </div>
                  </RibbonPopover>
                </RibbonItem></Show>
              </RibbonGroup></Show>
              <RibbonGroup label={t('mail-compose-drafts')} icon="file" priority={65} testId="compose-group-drafts">
                <RibbonItem size="large"><DraftsAction/></RibbonItem>
                <Show when={composerAuthority()?.storageAuthority&&!protectedDraft()}><RibbonItem><SaveAsCopyAction disabled={draftCommandBusy()||busy()||uploading()} onSave={saveAsCopy}/></RibbonItem></Show>
                <Show when={composerAuthority()?.storageAuthority&&!protectedDraft()&&draftDownloadAllowed()}><RibbonItem>
                  <DownloadDraftAction owner={composerAuthority()} disabled={draftCommandBusy()} getDraft={draftForDownload}/>
                </RibbonItem></Show>
                <Show when={props.onImportDraft&&composerAuthority()?.storageAuthority&&featureOn('import')}><RibbonItem>
                  <ImportDraftAction owner={composerAuthority()} disabled={draftCommandBusy()} onImport={draft=>props.onImportDraft?.(draft)}/>
                </RibbonItem></Show>
              </RibbonGroup>
            </>},
            {id:'format',after:()=><RibbonGroup label={t('mail-compose-group-editing')} icon="delete" priority={60} testId="compose-group-clear"><RibbonItem><button type="button" class="btn btn--ghost" data-testid="compose-clear-body" disabled={busy()||signatureController.busy()||!ownsDraft()} onClick={clearMessageBody}><Icon name="delete"/><span class="compose-rib__text">{t('mail-compose-clear-body')}</span></button></RibbonItem></RibbonGroup>},
            {id:'insert',before:()=><><Show when={centralizedCommands()&&noticesEnabled()&&noticeTemplates().length>0}><RibbonGroup label={t('notices-title')} icon="file" priority={20}><RibbonItem><RibbonPopover label={t('notices-title')} icon="file" buttonClass="btn btn--ghost"><NoticeOptions ribbon/></RibbonPopover></RibbonItem></RibbonGroup></Show>
              <RibbonGroup label={t('response-templates-title')} priority={65} icon="book" testId="compose-response-templates"><RibbonItem><ResponseTemplates disabled={busy()} onInsert={insertResponseTemplate}/></RibbonItem></RibbonGroup>
              {/* New-file attach (26.15 §1): pick a local file, upload its bytes to the
                  account's JMAP upload endpoint, and fold the returned blob into the
                  shared attachment list. Always available (core compose); the input is
                  disabled until the session's upload contract has loaded. The file
                  input is visually hidden behind the styled label. */}
              <InsertGroups host={insertHost} showAttach={featureOn('compose.attachments')} attachItems={()=><>
                <Show when={featAttachFile()}><RibbonItem size="large">
                  <label class={`btn btn--ghost compose-rib__large ${a11y.focusable}`}>
                    <Icon name="attachment"/><span class="compose-rib__text">{uploading() ? t('mail-compose-uploading') : t('mail-compose-attach-file')}</span>
                    <input
                      ref={attachmentInput}
                      type="file"
                      multiple
                      class={a11y.srOnly}
                      aria-label={t('mail-compose-attach-file')}
                      disabled={uploading() || uploadUrl() === null || app.accountId() === null}
                      onChange={(e) => {
                        const input = e.currentTarget;
                        void onFilesPicked(input.files).finally(() => {
                          // Reset so re-selecting the same file fires another change.
                          input.value = '';
                        });
                      }}
                    />
                  </label>
                </RibbonItem></Show>
                <RibbonItem><InsertAccountItem onFiles={onFilesPicked} disabled={uploading()||busy()}/></RibbonItem>
                {/* V7 Nextcloud attach (plan §18.4): only when a Nextcloud account is
                    linked; the picker opens under its button. */}
                <Show when={app.nextcloud.enabled()}>
                  <RibbonItem>
                    <RibbonPopover testId="compose-nextcloud" label={t('mail-compose-attach-nextcloud')} icon="nextcloud" buttonClass={`btn btn--ghost ${a11y.focusable}`} open={ncOpen()} onOpenChange={setNcOpen}>
                      <Show when={ncOpen()}>
                        <NextcloudAttach
                          service={app.nextcloud.service}
                          {...(app.accountId() !== null ? { accountId: app.accountId()! } : {})}
                          onAttached={(files) => {
                            setAttachments((cur) => [...cur, ...files]);
                            setNcOpen(false);
                          }}
                        />
                      </Show>
                    </RibbonPopover>
                  </RibbonItem>
                </Show>
                <Show when={attachError()}>
                  {(message) => <RibbonItem><p class="login__error compose-rib__error" role="alert" data-tooltip={message()}>{message()}</p></RibbonItem>}
                </Show>
              </>}/>
            </>,after:()=><>
              <SignatureGroup controller={signatureController} groups={signatureGroups} disabled={()=>busy()||!ownsDraft()}
                onOpen={openSignatureLibrary} loading={signatureLibraryLoading}
                onEdit={(_mode,target)=>{signatureReturnTo=target;setSignatureManager(true);}} onError={setError}/>

              {/* V7 inline Assist composer tools + dictation (plan §14.3). Each component
                  self-hides on the capabilities it lacks; the whole group is gated on
                  the gateway being enabled, so a Disabled Assist gateway renders
                  NOTHING here. Nothing is auto-applied or sent. The tools and their
                  suggestion open under one button, so they never add a row. */}
              <Show when={app.assist.enabled()}>
                <RibbonGroup label={t('mail-compose-group-assist')} priority={35} icon="assistant" testId="compose-group-assist">
                  <RibbonItem size="large">
                    <RibbonPopover testId="compose-assist" label={t('mail-compose-group-assist')} icon="assistant" buttonClass={`btn btn--ghost compose-rib__large ${a11y.focusable}`}>
                      <div class="compose__assist">
                        <Dictation
                          config={app.assist.config()}
                          service={app.assist.service}
                          onTranscript={(t) => setBody((cur) => (cur.length > 0 ? `${cur} ${t}` : t))}
                        />
                        <ComposerTools
                          config={app.assist.config()}
                          service={app.assist.service}
                          text={body()}
                          account={app.accountId() ?? ''}
                          folder={app.draftsMailboxId() ?? ''}
                          containsDecrypted={protectedDraft()}
                          onApply={setBody}
                          onDisclosure={(d) => app.assist.recordDisclosure('draft', d)}
                        />
                        <ComposerTools
                          target="subject"
                          config={app.assist.config()}
                          service={app.assist.service}
                          text={subject()}
                          account={app.accountId() ?? ''}
                          folder={app.draftsMailboxId() ?? ''}
                          containsDecrypted={protectedDraft()}
                          onApply={setSubject}
                          onDisclosure={(d) => app.assist.recordDisclosure('draft', d)}
                        />
                      </div>
                    </RibbonPopover>
                  </RibbonItem>
                </RibbonGroup>
              </Show>
            </>},
            {id:'table'},
            {id:'picture'},
            {id:'layout',after:()=><Show when={centralizedCommands()}>{props.ribbonLayout?.()}<RibbonGroup label={t('mail-ribbon-group-session')} icon="settings" priority={10}><Show when={props.onOpenSettings}><RibbonItem><button type="button" class="btn btn--ghost" onClick={()=>props.onOpenSettings?.()}><Icon name="settings"/><span>{t('mail-nav-settings')}</span></button></RibbonItem></Show><RibbonItem><button type="button" class="btn btn--ghost" onClick={()=>void app.logout()}><Icon name="signOut"/><span>{t('mail-ribbon-logout')}</span></button></RibbonItem></RibbonGroup></Show>,before:()=><LayoutGroups
              layout={layout}
              update={change=>{
                const current=layout(), next=change(current);
                batch(()=>{noteDraftOption();if(next.letterWidth!==current.letterWidth)setInheritLetter(false);setLayout(next);});
              }}
              defaultLetterWidth={()=>widthSetting()?.value}
              letterLocked={()=>letterSetting()?.locked===true}
              letterWidthLocked={()=>widthSetting()?.locked===true}
              insertHtml={html=>{const api=editorApi();if(api===null)return;if(api.insertHtml)api.insertHtml(html,false);else api.appendHtml(html);}}
              currentHtml={()=>stripEditorMarkers(bodyHtml())}
              replaceHtml={html=>{const api=editorApi();if(api===null)return;if(api.replaceHtml)api.replaceHtml(html);else api.setHtml(html);}}
              plain={()=>!richMode()}
              saveFont={saveFont}
              canSaveFont={canSaveFont}
              report={setError}
            />},
            {id:'security',before:()=><>
              {/* Crypto + DLP (plan §2.5): encrypt/sign toggles, the live E2EE/TLS/mixed
                  status from real per-recipient CryptoKey/lookup, and the Dlp/scan
                  pre-send warnings. Reports state up via onChange for the send path.
                  A boundary of its own: the panel reads two resources (the key lookup
                  and the DLP scan) that go pending on every recipient or body change,
                  and without it the nearest boundary is the whole signed-in shell
                  (`LazyRoute` in App.tsx), which detached the editor on each keystroke.
                  The group's height is fixed, so the fallback needs no placeholder. */}
              <RibbonGroup label={t('mail-compose-ribbon-security')} priority={20} icon="lock" testId="compose-crypto">
                <Suspense fallback={<RibbonItem/>}>
                  <ComposeCrypto
                    recipients={() => parseRecipients([to(), cc(), bcc()].join(',')).map((r) => r.email)}
                    subject={() => subject()}
                    bodyText={outgoingPlaintext}
                    lookupKeys={lookupKeys}
                    scanDlp={scanDlp}
                    signingKeyRef={() => signingSession()?.keyRef ?? null}
                    onRequestSigningKey={() => {showRibbonTab('security');setUnlockOpen(true);}}
                    onChange={setCryptoState}
                  />
                </Suspense>
              </RibbonGroup>
              {/* Signing-key unlock (plan §2.5, decision flag 2): opens when the sign
                  toggle is switched on while the key is locked, or on a signed send with
                  no cached session. Unlocks the sending key ONCE — subsequent signed
                  sends this session reuse the cached keyRef with no further prompt. */}
              <Show when={unlockOpen()}>
                <RibbonGroup label={t('mail-compose-sign-unlock-title')} priority={21} icon="unlock" testId="compose-sign-unlock">
                  <RibbonItem><div class="compose-rib__row">
                    <label class="compose-rib__field" data-tooltip={t('mail-compose-sign-unlock-note')}>
                      <span class="compose-rib__text">{t('mail-key-passphrase')}</span>
                      <input
                        type="password"
                        class={a11y.focusable}
                        autocomplete="off"
                        data-testid="sign-passphrase"
                        aria-describedby="compose-sign-unlock-note"
                        value={unlockPass()}
                        onInput={(e) => setUnlockPass(e.currentTarget.value)}
                        onKeyDown={(e) => {
                          // Enter unlocks without submitting the outer compose form.
                          if (e.key === 'Enter') void unlockSigningKey(e);
                        }}
                      />
                    </label>
                    <span id="compose-sign-unlock-note" hidden>{t('mail-compose-sign-unlock-note')}</span>
                  </div></RibbonItem>
                  <RibbonItem>
                    <button
                      type="button"
                      class={`btn btn--primary ${a11y.focusable}`}
                      data-testid="sign-unlock-submit"
                      disabled={unlocking()}
                      onClick={(e) => void unlockSigningKey(e)}
                    >
                      <Icon name="unlock"/><span class="compose-rib__text">{unlocking() ? t('mail-compose-sign-unlocking') : t('mail-compose-sign-unlock')}</span>
                    </button>
                  </RibbonItem>
                  <Show when={unlockError()}>
                    {(message) => <RibbonItem><p class="login__error compose-rib__error" role="alert" data-tooltip={message()}>{message()}</p></RibbonItem>}
                  </Show>
                </RibbonGroup>
              </Show>
            </>},
            {id:'delivery',before:()=><>
              <Show when={featureOn('compose.scheduled_send')}><RibbonGroup label={t('mail-compose-group-timing')} priority={16} icon="clock" testId="compose-send-options">
                <Show when={featureOn('compose.scheduled_send')}><RibbonItem>
                  <label class="compose-rib__field">
                    <span class="compose-rib__text">{t('mail-compose-send-later')}</span>
                    <input
                      type="datetime-local"
                      min={sendAt().endsWith('Z') ? undefined : minSendAt()}
                      value={sendAt().endsWith('Z') ? toLocalInput(new Date(sendAt())) : sendAt()}
                      onFocus={() => setMinSendAt(nextLocalMinute(new Date()))}
                      onInput={(e) => setSendAt(e.currentTarget.value)}
                      // The browser blocks the submit itself for a value under `min`;
                      // say why in the dialog as well as in its own bubble.
                      onInvalid={() => {showRibbonTab('delivery');setError(t('mail-compose-send-later-past'));}}
                    />
                  </label>
                </RibbonItem></Show>
              </RibbonGroup></Show>
              <RibbonGroup label={t('mail-compose-group-priority')} priority={12} icon="flag" testId="compose-delivery-priority">
                <Show when={importanceAllowed()}><RibbonItem><label class="compose-rib__field"><span class="compose-rib__text">{t('mail-compose-importance')}</span><select value={importance()} onChange={event=>{noteDraftOption();setImportance(event.currentTarget.value as 'high'|'normal'|'low');}}><For each={['high','normal','low'] as const}>{value=><option value={value}>{t(`mail-compose-importance-${value}`)}</option>}</For></select></label></RibbonItem></Show>
              </RibbonGroup>
              <RibbonGroup label={t('mail-compose-group-receipts')} priority={14} icon="mailCheck" testId="compose-delivery-receipts">
                <SendOptions
                  deliveryLocked={settings()['mail.requestDeliveryReceipt']?.locked===true}
                  receiptLocked={settings()['mail.requestReadReceipt']?.locked===true}
                  deliveryAvailable={deliveryAvailable()}
                  requestDelivery={requestDelivery()}
                  onRequestDelivery={setRequestDelivery}
                  receiptAvailable={receiptAvailable() && featureOn('compose.read_receipts')}
                  requestReceipt={requestReceipt()}
                  onRequestReceipt={setRequestReceipt}
                  trackingAvailable={trackingAvailable()}
                  trackingLocked={settings()['mail.openTracking']?.locked===true}
                  tracking={trackOpens()}
                  onTracking={setTrackOpens}
                />
              </RibbonGroup>
              <RibbonGroup label={t('mail-compose-group-keys-files')} priority={8} icon="key" testId="compose-delivery-keys">
                <RibbonItem><label><input type="checkbox" checked={attachPublicKey()} disabled={busy()} onChange={e=>{noteDraftOption();setAttachPublicKey(e.currentTarget.checked);}}/>{t('mail-compose-attach-public-key')}</label></RibbonItem>
                <RibbonItem><label><input type="checkbox" checked={includeFileHashes()} disabled={busy()} onChange={e=>{noteDraftOption();setIncludeFileHashes(e.currentTarget.checked);}}/>{t('mail-compose-include-hashes')}</label><Show when={includeFileHashes()&&!hashesReady()}><span role="status" data-testid="compose-hash-status">{t(hashResult()?.error?'mail-compose-hashes-failed':'mail-compose-hashes-pending')}</span></Show></RibbonItem>
              </RibbonGroup>
              <MessageOptions options={msgOpts} update={change=>{noteDraftOption();setMsgOpts(change);}} gates={headerGates} threading={threading} startNewThread={()=>{noteDraftOption();setThreading({inReplyTo:[],references:[]});}} fromAddress={()=>identity()?.email??''} externalCount={()=>outside().length} sentMessages={query=>{const sent=app.mailboxes().find(box=>box.role==='sent')?.id,account=app.accountId();return sent&&account?findSentMessages(createConfiguredClient(),account,sent,query):Promise.resolve([]);}} remindAvailable={()=>!skipSentCopy()} />
              <RibbonGroup label={t('mail-compose-group-sent-copy')} priority={6} icon="folder" testId="compose-delivery-saving">
                <RibbonItem><label class="compose-rib__field"><span class="compose-rib__text">{t('mail-compose-sent-copy')}</span><select value={sentCopyFolder()} disabled={busy()} onChange={e=>{noteDraftOption();setSentCopyFolder(e.currentTarget.value);}}><option value="">{t('mail-compose-sent-copy-default')}</option><Show when={featSentFolder()}><option value={NO_SENT_COPY}>{t('mail-compose-sent-copy-none')}</option></Show><For each={app.mailboxes().filter(box=>box.myRights?.mayAddItems!==false)}>{box=><option value={box.id}>{box.name}</option>}</For></select></label></RibbonItem>
                <Show when={featSentFolder()}><RibbonItem><span class="compose-rib__hint" role="status" data-testid="compose-sent-copy-hint">{sentCopyHint()}</span></RibbonItem></Show>
              </RibbonGroup>
            </>},
          ]}
        />
        <div class="field field--grow" ref={element=>onCleanup(attachTypingFocusGestures(element,typingGestures))}
          classList={{'compose-letter':richMode()&&layout().letterWidth!==undefined}}
          style={{'--compose-letter-width':richMode()&&layout().letterWidth!==undefined?`${layout().letterWidth}px`:undefined}}>
          <Show when={richMode()} fallback={plainBody()}>
            {/* The editor chunk can FAIL to arrive, not just be slow — offline, or
                a 404 against a tab open across a redeploy. `Suspense` covers only
                the PENDING case; a rejected `lazy()` import throws, and with no
                boundary here that throw escapes the dialog. The plain textarea
                was always the documented contract for "the editor is not here"
                (see the `lazy()` call above), so honour it when the import fails
                and not only while it is in flight — the same reasoning
                ErrorBoundary.tsx was written for.

                PROVEN to fix the `e2e-engine` `offline.spec.ts:18` failure
                ("Compose message" dialog never found), by controlled revert: on
                `9216888` plus a revert of this boundary and nothing else, that
                spec fails on all three retries with `element(s) not found` for
                the dialog (run 36255164856, 30 passed / 1 failed), while
                `9216888` itself is green. The signature is byte-identical to the
                historical failure at `b34b9d3`.

                Mechanism: `offline.spec.ts` opens Compose for the first time while
                the browser context is offline, so the ~286 kB ProseMirror chunk
                has never been fetched into the service-worker cache. The import
                rejects, and without this boundary the throw escapes and the dialog
                never renders — which is why the error was `element(s) not found`
                on the ROLE, never a name mismatch.

                Do not try to cover this with a unit test: under vitest a mocked
                rejecting import leaves Suspense pending forever, so the boundary is
                never exercised and such a test passes with OR without this wrapper.
                One was written, found to be vacuous, and deleted. The real coverage
                is `offline.spec.ts:18` itself — a real browser with the SW cache
                cold and the context offline. */}
            <AsyncBoundary fallback={() => plainBody()}>
              <Suspense fallback={plainBody()}>
                <Show when={!sourceMode()} fallback={<Show when={htmlDraftId()} keyed>{id=><HtmlSourceEditor typingGestures={typingGestures} defaultFont={richFont} saveFont={saveFont} canSaveFont={canSaveFont} mentions={mentionSource} reply={replyContext()} externalHistory ribbonSlots={ribbon.slots} ribbonTab={ribbonTab} restoreRibbonTab={setRibbonTab} presentationScope={presentationScope(id)} canSavePresentation={()=>!sent&&!discardCurrentBusy()&&ownsDraft()&&Boolean(presentationScope(id))} initialHtml={bodyHtml()} externalText={body} spellcheckLanguage={composeLanguage} owned={ownedCids} upload={uploadInline} preview={async cid=>{const image=inlineImages().find(image=>image.cid===cid);return image?.previewUrl?blobUrlToDataUrl(image.previewUrl,image.type):null;}} onLinkClick={openLinkEdit} onLinkRequest={requestComposeLink} onChange={onEditorChange} onReady={setEditorApi}/>}</Show>}><RichTextEditor
                  defaultFont={richFont}
                  saveFont={saveFont}
                  canSaveFont={canSaveFont}
                  externalHistory
                  ribbonSlots={ribbon.slots}
                  omitGroups={['insert']}
                  mentions={mentionSource}
                  initialHtml={bodyHtml()}
                  externalText={body}
                  ariaLabel={t('mail-compose-body')}
                  spellcheckLanguage={composeLanguage}
                  onChange={onEditorChange}
                  onReady={setEditorApi}
                  onContext={setEditorContext}
                  onLinkClick={openLinkEdit} onLinkRequest={requestComposeLink}
                  inline={{
                    owned: ownedCids,
                    preview: (cid) => inlineImages().find((i) => i.cid === cid)?.previewUrl ?? null,
                    upload: uploadInline,
                  }}
                /></Show>
              </Suspense>
            </AsyncBoundary>
          </Show>
          <Show when={richMode() && imageOffer && ['ask', 'loading', 'cancelled', 'error'].includes(offerState())}>
            <div class="compose__image-offer" role="group" aria-label={t('mail-reply-images-title')} data-testid="compose-image-offer" aria-busy={offerState() === 'loading'}>
              <span class="compose__image-offer-text" role="status">
                {offerState() === 'loading' ? t('mail-reply-images-loading') : offerState() === 'cancelled' ? t('mail-reply-images-cancelled') : offerState() === 'error' ? t('mail-reply-images-failed') : t('mail-reply-images-ask')}
              </span>
              <Show when={offerState() === 'loading'} fallback={<>
                <button type="button" class="btn btn--ghost" data-testid="image-offer-include" onClick={() => void includeQuoteImages(false)}>{offerState() === 'ask' ? t('mail-reply-images-include') : t('mail-reply-images-retry')}</button>
                <Show when={offerState() === 'ask'}>
                  <button type="button" class="btn btn--ghost" data-testid="image-offer-dismiss" onClick={() => setOfferState('dismissed')}>{t('mail-reply-images-not-now')}</button>
                  <Show when={imageOffer?.canTrust && imageOffer.domain !== ''}><button type="button" class="btn btn--ghost" data-testid="image-offer-trust" onClick={() => void includeQuoteImages(true)}>{t('mail-reply-images-trust', { domain: imageOffer!.domain })}</button></Show>
                </Show>
              </>}>
                <button type="button" class="btn btn--ghost" data-testid="image-offer-cancel" onClick={cancelQuoteImages}>{t('mail-image-cancel')}</button>
              </Show>
            </div>
          </Show>
        </div>




        <Show when={!centralizedCommands()&&noticesEnabled()&&noticeTemplates().length>0}><NoticeOptions/></Show>
        {/* Asked once per composer, when a send would put the decrypted text of
            an encrypted original on the wire unencrypted. Confirming sends. */}
        <Show when={plaintextConfirmOpen()}>
          <section
            class="compose__sign-unlock"
            role="alertdialog"
            aria-labelledby={`${composeId}-plaintext-title`}
            aria-describedby={`${composeId}-plaintext-body`}
            data-testid="compose-plaintext-confirm"
          >
            <p id={`${composeId}-plaintext-title`} class="compose__sign-unlock-note">
              <strong>{t('mail-compose-plaintext-confirm-title')}</strong>
            </p>
            <p id={`${composeId}-plaintext-body`} class="compose__sign-unlock-note">
              {t('mail-compose-plaintext-confirm-body')}
            </p>
            <div class="compose__sign-unlock-row">
              <button
                type="button"
                class={`btn btn--ghost ${a11y.focusable}`}
                onClick={() => setPlaintextConfirmOpen(false)}
              >
                {t('mail-compose-plaintext-confirm-cancel')}
              </button>
              <button
                type="button"
                class={`btn btn--primary ${a11y.focusable}`}
                data-testid="compose-plaintext-confirm-send"
                onClick={(e) => {
                  setPlaintextConfirmed(true);
                  setPlaintextConfirmOpen(false);
                  void onSubmit(e);
                }}
              >
                {t('mail-compose-plaintext-confirm-send')}
              </button>
            </div>
          </section>
        </Show>

        <ComposeStatusBar items={statusItems} start={<>
          <Show when={typingFocused()}><button type="button" class={`btn btn--ghost compose-focus-restore ${a11y.focusable}`} aria-label={t('mail-compose-focus-show-controls')} title={t('mail-compose-focus-show-controls')} onClick={showTypingControls}><Icon name="chevronUp"/></button></Show>
          <EditorCounts text={body()} html={bodyHtml()}/>
        </>} />

      </form>
      <Show when={signatureManager()}><SignatureManager document={backdropEl?.ownerDocument??document} onClose={()=>{setSignatureManager(false);queueMicrotask(()=>signatureReturnTo?.focus());void app.loadIdentities();}}/></Show>
    </div>
  );
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Bytes → megabytes (decimal, 1 MB = 1,000,000 B, matching `maxSizeUpload`),
 *  rounded to one decimal place for a concise, honest size in the UI copy. */
function megabytes(bytes: number): number {
  return Math.round((bytes / 1_000_000) * 10) / 10;
}
