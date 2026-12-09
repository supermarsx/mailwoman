import {folderAlertAllowed,alertValue} from './api/notificationControls.ts';
import {newMailAttention,clearNotificationAttention} from './realtime/notificationAttention.ts';
import {startSharedToasts} from './components/toast/shared.ts';
import {providerCallbackCandidate} from './api/providerOauth.ts';
import {snoozeRequest} from './components/snoozeRequest.ts';
import {loadExtraIcons} from './components/Icon.tsx';
import {notificationPermissionPrompt,snoozeDialog,storagePersistencePrompt} from './components/lazyLayers.ts';
import {SmartArchiveDialog} from './components/SmartArchiveDialog.tsx';
import {requestMessageOpen} from './state/messageOpenRequest.ts';
import {startNotificationCenter} from './state/notificationCenter.ts';
import {toast} from './components/toast/toast.ts';
import {createIncomingDelivery} from './realtime/incomingDelivery.ts';
import {readWorkspaceNotifications,type WorkspaceMailbox} from './api/workspaceMail.ts';
import type {IncomingMail} from './realtime/incomingMail.ts';
import {useInterfacePreferences} from './theme/interfacePreferences.ts';
import { onMount, onCleanup, createEffect, createSignal, Show, Switch, Match, type JSX } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import {resetClientPolicy} from './api/policy.ts';
import { AppContext } from './state/context.ts';
import { createAppState } from './state/store.ts';
import { createConfiguredClient } from './api/transport.ts';
import { isNativeAuth, nativeServerBase } from './api/serverAddress.ts';
import { stripBase } from './api/basePath.ts';
import { isConsolePage } from './api/adminPath.ts';
import { getPlatform, initPlatform, isTauri, platformReady } from './platform/index.ts';
import { queueNativeShare } from './platform/incomingShares.ts';
import { capabilityEnabled } from './platform/capabilities.ts';
import { ToastRegion } from './components/toast/index.ts';
import { ConnectionToast } from './realtime/ConnectionToast.tsx';
import { NewVersionToast } from './state/NewVersionToast.tsx';
import { RestrictionBanner } from './components/RestrictionBanner.tsx';
import { AsyncBoundary, LazyRoute } from './components/ErrorBoundary.tsx';
import { scheduleIdlePrefetch } from './boot/idlePrefetch.ts';
import {ensureWebPerformance,watchWebPerformance} from './boot/performanceBootstrap.ts';
import {webPerformancePolicy,webPerformanceReady,observeWebPerformance} from './boot/performancePolicy.ts';
import { AsyncError, AsyncPending } from './components/AsyncState.tsx';
import { t, isolate } from './i18n/index.ts';
import { clearSettings, loadSettings, settingsConfirmed } from './api/settings.ts';
import { startAnalytics } from './api/startAnalytics.ts';

import { preferenceAccount, observePreferenceAccount, preferenceAccountIsCurrent, type PreferenceAccount } from './api/accountPreferenceLifecycle.ts';
import { showStoredSettings, startKeptSettings } from './offline/keptSettings.ts';
import { configureWarm, resetWarm } from './boot/warm/registry.ts';
import { SettingsService } from './screens/Settings/service.ts';
import { shouldNotify } from './api/notificationPolicy.ts';
import { releaseBootSplash, rememberBootGeometry, rememberBootSession } from './shell/bootSplash.ts';
import { bootReconnecting } from './state/bootRetry.ts';

// Every route below is a DYNAMIC IMPORT, and each now loads through `LazyRoute`
// rather than a bare `<Suspense fallback="Loading…">`. A chunk that fails to
// arrive — a 404 against a tab left open across a redeploy, or one dropped
// request — used to leave that fallback on screen for the life of the tab, with
// nothing to recover it and nothing to report it. `LazyRoute` bounds the pending
// state and its retry constructs a new `import()`, which is what makes the retry
// capable of succeeding (see ErrorBoundary.tsx).

// Most icon glyphs load after the first paint (components/iconsExtra.tsx, t138): every
// screen but sign-in waits for them with its own chunk, so no icon is drawn a moment late.
// The glyph load starts here, at boot, so it runs beside the screen's own chunk.
void loadExtraIcons().catch(() => undefined);
function withIcons<T>(screen: T): Promise<T> {
  return loadExtraIcons().catch(() => undefined).then(() => screen);
}

/** V6 admin panel (plan §2.6, §3 e7): admin-session-gated, its own chunk, ABSENT
 *  from the login→inbox bundle (bundle gate). The normal SPA path is unchanged;
 *  the early return only fires on the `/admin` path. */
const loadAdminScreen = () => import('./screens/Admin/index.tsx').then(withIcons);

// Login's provider catalog is needed only by the logged-out screen. Keep its
// UI and brand lookup graph out of authenticated startup; demand loading uses
// the same bounded pending/error/retry recovery as every other screen.
const loadLoginScreen = () => import('./screens/Login.tsx').then(module => ({default: module.Login}));

/** V6 OAuth 2.1 consent (plan §3 e8/e11): the resource-owner grant/deny screen,
 *  reached ONLY via the `/oauth/authorize` redirect. */
const loadConsentScreen = () => import('./screens/Consent/index.tsx').then(withIcons);
const loadProviderCallback=()=>import('./screens/Settings/ProviderConnections.tsx').then(withIcons).then(module=>({default:module.ProviderOauthCallback}));
const loadIdentityConsent = () => import('./screens/IdentityConsent/index.tsx').then(withIcons);

/** t10 UI-plugin tier (plan §3 e13, SPEC §22.2): a fail-soft surface rendering the
 *  approved+enabled sandboxed UI plugins. Renders NOTHING when no plugin is
 *  approved (or the registry is absent/offline), so the mailbox layout is
 *  unchanged. Mounted only inside the authenticated branch below. */
const loadUiPluginTier = () => import('./plugins-ui/Tier.tsx').then(withIcons);

/** Forced password change (t27, OH-1): the only screen an account gets while its
 *  admin `force_password_change` flag is set. Its own chunk — most sessions never
 *  need it, and it must not pull the mail UI in. */
const loadForcedPasswordChange = () => import('./modules/passwd/ForcedPasswordChange.tsx').then(withIcons);

/** The mailbox itself, now code-split out of the entry chunk: the shell renders
 *  Login without it, so a logged-out visitor never downloads the whole mail UI. */
const loadMailboxScreen = () =>
  import('./screens/Mailbox.tsx').then(withIcons).then((m) => ({ default: () => <MailboxMount screen={m.MailboxScreen} /> }));

/**
 * The mailbox, plus the boot splash hand-over (t52): the splash fades out once
 * the shell is in the DOM under it, and the shell's geometry is recorded for the
 * next boot when the page is left (or hidden), when it is laid out as the user
 * last had it.
 */
export function MailboxMount(props: { screen: () => JSX.Element }): JSX.Element {
  onMount(() => {
    releaseBootSplash();
    const record = (): void => { if (document.visibilityState === 'hidden') rememberBootGeometry(); };
    const settle = setTimeout(rememberBootGeometry, 3000);
    document.addEventListener('visibilitychange', record);
    window.addEventListener('pagehide', rememberBootGeometry);
    onCleanup(() => {
      clearTimeout(settle);
      document.removeEventListener('visibilitychange', record);
      window.removeEventListener('pagehide', rememberBootGeometry);
    });
  });
  // As a component, not `props.screen()`: a plain call runs the screen's body
  // inside this JSX expression's tracking scope, so any signal the screen reads
  // at its top level (the active tab, the reading pane) re-ran the whole screen
  // and remounted the mailbox on every click (t51).
  return <props.screen />;
}

// Both route tests run on the pathname with the deploy prefix REMOVED. Under
// `MW_BASE_PATH=/mail` the browser is at `/mail/admin`, which matches neither
// literal — and because these are early returns rather than lookups, the failure
// is silent: the admin console and the OAuth consent screen would render the
// MAILBOX instead of erroring. `stripBase` is a no-op at the origin root, so the
// unprefixed deployment is byte-unchanged.

/** Is this page the admin console? The server marks the page it serves at the
 *  operator's admin path (`MW_ADMIN_PATH`, default `/admin`); see `adminPath.ts`. */
function isAdminRoute(): boolean {
  return isConsolePage();
}

/** Is the app being served under the `/oauth/authorize` consent route? */
function isOAuthAuthorizeRoute(): boolean {
  if (typeof location === 'undefined') return false;
  return stripBase(location.pathname).replace(/\/+$/, '') === '/oauth/authorize';
}

export function App(): JSX.Element {
  const [performanceRevision,setPerformanceRevision]=createSignal(0);
  onMount(()=>{
    if(isNativeAuth()&&nativeServerBase()===null)return;
    const stopObserver=observeWebPerformance(()=>setPerformanceRevision(value=>value+1));
    const stop=watchWebPerformance();onCleanup(()=>{stopObserver();stop();});
  });
  // Pages other than the mailbox and sign-in bring their own loading states;
  // the boot splash only has to get out of their way.
  const leaveSplash = (view: JSX.Element): JSX.Element => { releaseBootSplash(); return view; };
  if (isAdminRoute()) {
    // The console releases its own boot placeholder (t72): the sign-in form or
    // the console frame does, once it has mounted under it.
    return <LazyRoute load={loadAdminScreen} />;
  }

  if (typeof location !== 'undefined' && stripBase(location.pathname).replace(/\/+$/, '') === '/oidc/consent') {
    return leaveSplash(<LazyRoute load={loadIdentityConsent} />);
  }

  if (isOAuthAuthorizeRoute()) {
    return leaveSplash(<LazyRoute load={loadConsentScreen} />);
  }

  // A desktop or mobile shell built without a server address, with no
  // provisioning file naming one (t32). There is nothing to sign in to and the
  // user cannot supply an address, so nothing is requested.
  if (isNativeAuth() && nativeServerBase() === null) {
    return leaveSplash(
      <div class="async-state async-state--error" role="alert" data-testid="shell-not-configured">
        <p class="async-state__message">{t('common-shell-not-configured')}</p>
      </div>
    );
  }

  useInterfacePreferences();
  const client = createConfiguredClient();
  const app = createAppState(client);
  startAnalytics();
  // Stored settings are kept on every confirmed answer and deleted when the
  // confirmed policy or a refusal says so (offline/keptSettings.ts).
  onCleanup(startKeptSettings());
  // Data warmers of the warm registry wait for this account's confirmed settings.
  onCleanup(configureWarm({settingsConfirmed}));
  onCleanup(observePreferenceAccount(account=>{
    // Queued warm-ups and running data warmers belong to the previous account.
    resetWarm();
    clearSettings();
    resetClientPolicy();
    app.assist.resetConfig();
    if (account) {
      void loadSettings();
      // The verified account's stale-safe settings from an earlier visit show
      // until the request above answers; nothing waits for this read.
      void showStoredSettings(account);
      void app.assist.loadConfig();
    }
  }));
  onCleanup(clearSettings);

  // `init()` resolves the session. A 401 is not a failure — it is the logged-out
  // answer and `init` handles it — so anything that lands here is a real boot
  // failure: the server is unreachable, or it answered something unusable.
  //
  // It used to be fired as `void app.init()`, so such a failure became an
  // unhandled rejection and the shell fell through to the LOGIN FORM, because
  // `me()` is null either way. The user was invited to authenticate against a
  // server that had just failed to answer, and their credentials would fail for
  // a reason the screen could not explain.
  const [bootError, setBootError] = createSignal<unknown>(null);
  function boot(): void {
    setBootError(null);
    void app.init().catch(setBootError);
  }

  // A desktop or mobile shell talks to the server it was built or provisioned for
  // (t32), which the user cannot change, so its error card also says who can. In
  // a browser the server is the page's own origin, and nothing changes.
  const native = isNativeAuth();

  // A session whose account must change its password first. The server refuses
  // its JMAP, push and realtime requests (403 `passwordChangeRequired`), so it
  // is a session but not yet a mail session: nothing below may treat it as one.
  const held = (): boolean => app.me()?.passwordChangeRequired === true;
  const inMail = (): boolean => app.me() !== null && !held();
  const providerCallback=providerCallbackCandidate(location.search);

  onMount(() => {
    // t99: when the last visit had a mail session open (the boot splash drew the
    // mailbox shape), start fetching and evaluating the mailbox chunk now, while
    // /api/me, /api/accounts, /jmap/session and the first list are on the wire,
    // instead of after them. A signed-out visitor still never downloads it.
    let performanceDisposed=false;onCleanup(()=>{performanceDisposed=true;});
    if (import.meta.env.MODE !== 'test' && document.documentElement.getAttribute('data-mw-boot') === 'mail') void ensureWebPerformance().then(policy=>{if(!performanceDisposed&&policy&&webPerformanceReady()&&webPerformancePolicy().prefetchEnabled)void loadMailboxScreen().catch(()=>undefined);});
    boot();
  });

  // Boot splash (t52): it stays up through the session check and the mailbox
  // chunk, so loading is one placeholder rather than three. Sign-in, a held
  // account and a boot failure take it down as soon as they render; the mailbox
  // does in `MailboxMount`. The session hint picks the next boot's placeholder.
  createEffect(() => {
    if (!app.authChecked()) return;
    if (bootError() !== null) { releaseBootSplash(); return; }
    rememberBootSession(inMail());
    if (!inMail()) releaseBootSplash();
  });

  // Open the realtime push transport once a session exists, and tear it down on
  // logout (plan §2.2). Inert under jsdom (no WebSocket/EventSource). It stays
  // open while a linked mailbox is open: the sign-in session's stream carries
  // every verified link's changes too (t46).
  createEffect(() => {
    if (inMail()) app.startRealtime();
    else app.stopRealtime();
  });

  const [notificationAccount, setNotificationAccount] = createSignal<PreferenceAccount | null>(null);
  createEffect(()=>{if(notificationAccount()&&inMail())void new SettingsService().notifications().catch(()=>undefined);});
  // Loaded after the first paint (t138): the summary is a background request.
  createEffect(()=>{const owner=notificationAccount();if(owner&&inMail()){let live=true,stop:(()=>void)|undefined;void import('./realtime/loginMailSummary.ts').then(module=>{if(live)stop=module.startLoginMailSummary(owner);},()=>undefined);onCleanup(()=>{live=false;stop?.();});}});
  const notificationTargets=new Map<string,{owner:PreferenceAccount;messageId:string;target?:WorkspaceMailbox}>();
  let notificationActionsOff:(()=>void)|undefined,disposed=false,genericPushUntil=0;
  function clearIncomingAlerts():void{incomingDelivery.clear();clearNotificationAttention();for(const id of notificationTargets.keys())toast.dismiss(id);notificationTargets.clear();}
  function openNotification(id:string):void {
    const target=notificationTargets.get(id);
    if(target&&preferenceAccountIsCurrent(target.owner)){window.focus();void openIncoming(target.messageId,target.owner,target.target);}
  }
  async function openIncoming(messageId:string,owner:PreferenceAccount,target?:WorkspaceMailbox):Promise<void>{
    if(!preferenceAccountIsCurrent(owner))return;
    if(target){
      try{await app.switchLinkedMailbox(target.linkId);}catch{return;}
      const current=preferenceAccount();if(!current||current.id!==target.accountId||current.storageAuthority!==target.storageAuthority)return;
      requestMessageOpen(messageId,current);
    }else requestMessageOpen(messageId,owner);
  }
  async function incoming(batch:IncomingMail):Promise<void>{
    if(!preferenceAccountIsCurrent(batch.owner)||!inMail())return;
      const target=batch.target;
      const config=await (target?readWorkspaceNotifications(target):new SettingsService().notifications());
      if(disposed||!preferenceAccountIsCurrent(batch.owner)||!inMail())return;
      const allowed=batch.messages.filter(message=>folderAlertAllowed(config.presentation,batch.mailboxes??app.mailboxes(),message.mailboxIds)&&shouldNotify(config,{...message,mailboxNames:(batch.mailboxes??app.mailboxes()).filter(box=>message.mailboxIds?.[box.id]).map(box=>box.name)}));
      const first=allowed[0];if(!first)return;
      newMailAttention(batch.target?[]:allowed.map(message=>message.id),t('common-notify-new-count',{count:allowed.length}),config.presentation);
      const title=allowed.length===1?t('common-notify-new-message'):t('common-notify-new-count',{count:allowed.length});
      const sender=first.from?.[0]?.name||first.from?.[0]?.email;
      const body=`${batch.target?`${isolate(batch.target.label)} · `:''}${sender?`${isolate(sender)}: `:''}${isolate(first.subject||t('common-notify-no-subject'))}`;
      const id=`mw-mail:${batch.target?.storageAuthority??batch.owner.storageAuthority??batch.owner.id}:${first.id}`;
      notificationTargets.set(id,{owner:batch.owner,messageId:first.id,...(batch.target?{target:batch.target}:{})});
      while(notificationTargets.size>100)notificationTargets.delete(notificationTargets.keys().next().value!);
      if(!document.hidden&&alertValue('notifications.incoming.toast',true,config.presentation)){
        toast.info(`${title} — ${body}`,{id,action:{label:t('common-open'),run:()=>void openIncoming(first.id,batch.owner,batch.target)},testId:'incoming-mail-toast',respectPreferences:true});
      }
      if(alertValue('notifications.incoming.native',true,config.presentation)&&Date.now()>genericPushUntil&&(alertValue('notifications.incoming.foreground',false,config.presentation)||document.hidden||!document.hasFocus())&&(capabilityEnabled('notifications')||(typeof Notification!=='undefined'&&Notification.permission==='granted'))){
        await getPlatform().notify({id,title,body,...(first.threadId?{threadId:first.threadId}:{})});
      }
  }
  const incomingDelivery=createIncomingDelivery({deliver:incoming,current:batch=>!disposed&&inMail()&&preferenceAccountIsCurrent(batch.owner)});
  onMount(()=>{
    onCleanup(startNotificationCenter());
    onCleanup(startSharedToasts());
    onCleanup(observePreferenceAccount(owner=>{clearIncomingAlerts();genericPushUntil=0;setNotificationAccount(owner);}));
    const off=app.onIncomingMail?.(batch=>incomingDelivery.send(batch));onCleanup(()=>off?.());
    const worker=navigator.serviceWorker;
    const wake=(event:MessageEvent):void=>{if(event.data?.type==='mw-push-wake'&&event.data.notificationShown===true)genericPushUntil=Date.now()+10_000;};
    worker?.addEventListener?.('message',wake);onCleanup(()=>worker?.removeEventListener?.('message',wake));
    void initPlatform().then(platform=>{if(!disposed)notificationActionsOff=platform.onNotificationAction?.(event=>openNotification(event.notificationId));}).catch(()=>undefined);
  });
  onCleanup(()=>{disposed=true;notificationActionsOff?.();clearIncomingAlerts();app.stopRealtime();});
  // The badge is separate from alert delivery. Incoming alerts are driven by
  // created-object changes, including mail outside the folder currently open.
  createEffect(()=>{
    if(!notificationAccount()||!inMail())return;
    if(!capabilityEnabled('notifications')&&(typeof Notification==='undefined'||Notification.permission!=='granted'))return;
    void getPlatform().setBadgeCount(app.messages().filter(message=>message.keywords?.['$seen']!==true).length);
  });

  if (isTauri()) {
    let stopShares: (() => void) | undefined;
    void initPlatform().then(platform => {
      if (!disposed) stopShares = platform.onShareTarget(queueNativeShare);
    }).catch(() => undefined);
    onCleanup(() => stopShares?.());
  }

  onMount(() => {
    if (!capabilityEnabled('deepLinks')) return;
    let active = true;
    let off: (() => void) | undefined;
    onCleanup(() => { active = false; off?.(); });
    void platformReady().then(async platform => {
      if (!active) return;
      const [{ nativeMailtoDraft }, { requestCompose }] = await Promise.all([
        import('./platform/mailto.ts'),
        import('./state/pendingCompose.ts'),
      ]);
      if (!active) return;
      off = platform.onOpenUrl(url => {
        const draft = nativeMailtoDraft(url);
        if (draft) requestCompose(draft);
        else if (/^mailwoman:/i.test(url)) window.dispatchEvent(new CustomEvent('mw:open-url', { detail: url }));
      });
    }).catch(() => undefined);
  });

  // t99: once a mail session is up and the first list had time to load, fetch
  // the next likely chunks (reader/Settings catalogs, Calendar, Contacts) while
  // the browser is idle, so the first open does not wait for them.
  createEffect(() => {
    // Not under the unit-test runner: its jsdom has no chunks to fetch.
    performanceRevision();
    if (!inMail() || import.meta.env.MODE === 'test') return;
    let canceled=false;let timer:ReturnType<typeof setTimeout>|undefined;
    void ensureWebPerformance().then(policy=>{
      if(canceled||!policy||!policy.prefetchEnabled)return;
      timer=setTimeout(()=>{if(!canceled&&inMail()&&webPerformancePolicy().prefetchEnabled)scheduleIdlePrefetch();},policy.idleDelayMs);
    });
    onCleanup(() => {canceled=true;if(timer!==undefined)clearTimeout(timer);});
  });

  // Keep the offline slice's cached header slice in sync with the visible list,
  // so the reduced offline search + offline reads have data to work from (§2.5).
  createEffect(() => {
    app.cacheHeaders(app.messages());
  });

  return (
    <AppContext.Provider value={app}>
      <Show
        when={app.authChecked()}
        fallback={<AsyncPending variant="boot" onRetry={boot} bounded={!bootReconnecting()} message={t(bootReconnecting() ? 'common-conn-reconnecting' : 'common-loading')} />}
      >
        <Switch>
          {/* Ordered before the logged-out branch: a boot FAILURE and a
              logged-out session are indistinguishable by `me()` alone, and
              offering a login form for an unreachable server is the wrong
              answer to the wrong question. */}
          <Match when={bootError() !== null}>
            <AsyncError error={bootError()} onRetry={boot} />
            <Show when={native}>
              <p class="async-state__message" data-testid="boot-contact-administrator">
                {t('common-contact-administrator')}
              </p>
            </Show>
          </Match>
          <Match when={app.me() === null}>
            <LazyRoute load={loadLoginScreen} name="Login" />
          </Match>
          <Match when={held()}>
            {/* Ordered before the mailbox: the change form and a sign-out
                control are all a held account gets. */}
            <LazyRoute load={loadForcedPasswordChange} />
          </Match>
          <Match when={inMail()&&providerCallback}><LazyRoute load={loadProviderCallback}/></Match>
          <Match when={inMail()}>
            <>
              {/* The mailbox is the app; if it throws, a blank shell with a
                  working toast region is not a usable fallback. */}
              <AsyncBoundary>
                <LazyRoute load={loadMailboxScreen} />
              </AsyncBoundary>
              {/* The plugin tier is fail-soft by design — it renders nothing
                  when no plugin is approved — so its failure must stay contained
                  and must not take the mailbox down with it. */}
              <LazyRoute load={loadUiPluginTier} failSoft />
              <RestrictionBanner />
              <Dynamic component={storagePersistencePrompt()}/><Dynamic component={notificationPermissionPrompt()}/>
            </>
          </Match>
        </Switch>
      </Show>
      <Show when={snoozeRequest()}><Dynamic component={snoozeDialog()}/></Show>
      <SmartArchiveDialog/>
      <ToastRegion />
      <ConnectionToast />
      <NewVersionToast />
    </AppContext.Provider>
  );
}
