// Admin console root (SPEC §19; t32-admin.md §2.1).
//
// The default export is the lazily-loadable admin route root — App.tsx reaches it
// ONLY through `() => import('./screens/Admin/index.tsx')`, so the whole
// `screens/Admin/**` tree is code-split into its own chunk, ABSENT from the
// login→inbox mailbox bundle (the bundle regression gate, plan §1.7). Each
// section screen is a further lazy chunk (`shell/sections.ts`).
//
// This file is the session gate plus the shell: it probes `/admin/session` and
// renders the [`AdminLogin`] gate without one; with a session it loads the
// admin's capabilities (`GET /admin/me`, `shell/can.ts`), parses the URL into a
// section (`shell/router.ts`) and renders that section inside [`AdminShell`].
//
// Component tests inject mock clients through the props; production uses the
// same-origin HTTP clients.

import { Show, Suspense, createEffect, createMemo, createSignal, on, onCleanup, onMount, type JSX } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import { createAdminSlice, createHttpAdminApi, type AdminApi } from '../../state/slices/admin.ts';
import { onAdminSessionEnded,adminSessionGeneration,adminResponseIsCurrent } from '../../api/adminSession.ts';
import { t, loadCatalog } from '../../i18n';
import {useBranding} from '../../branding.ts';
import { AsyncError, PENDING_BOUND_MS } from '../../components/AsyncState.tsx';
import { AdminContext, useAdmin } from './context.ts';
import { AdminLogin } from './AdminLogin.tsx';
import { AdminShell } from './shell/AdminShell.tsx';
import { RouteTransition } from './shell/RouteTransition.tsx';
import { SECTIONS, findSection, canOpenSection, type SectionDef } from './shell/sections.ts';
import { createAdminRouter, hrefFor, sectionPath, type AdminRouter } from './shell/router.ts';
import { createLeaveCheck } from './shell/useDirtyGuard.ts';
import { createAdminMeLoader, createLoadedCan, type AdminMeLoader } from './shell/can.ts';
import { ShellContext } from './shell/context.ts';
import { createAdminSearch, type AdminSearch } from './shell/CommandPalette.tsx';
import { withTotpGate, type AdminTotpVerifier } from './shell/adminAuth.ts';
import type { Crumb } from './shell/Breadcrumbs.tsx';
import { restCrumbLabels, sectionCrumbLabel } from './shell/crumbLabels.ts';
import { settingLabel } from './Settings/labels.ts';
import { createDashboardLoader, type DashboardLoader } from '../../api/admin/dashboard.ts';
import { Feedback } from './shell/Feedback.tsx';
import { ToastRegion, toast } from '../../components/toast/index.ts';
import { PersonalPreferencesProvider, type AdminPreferencesApi } from './shell/personalPreferences.tsx';
import { AdminLoginSkeleton, AdminPageSkeleton } from './shell/BootSkeleton.tsx';
import { releaseBootSplash, rememberAdminBootSession } from '../../shell/bootSplash.ts';
import { createHttpSessionBarApi, type SessionBarApi } from './shell/sessionBar.ts';
import * as shellCss from './shell/shell.css.ts';

export interface AdminScreenProps {
  /** The admin client. Defaults to the same-origin HTTP client; tests inject a mock. */
  api?: AdminApi;
  preferencesApi?: AdminPreferencesApi;
  /** `GET /admin/me`. Defaults to the HTTP loader. */
  loadMe?: AdminMeLoader;
  /** `GET /admin/dashboard`. Defaults to the HTTP loader. */
  loadDashboard?: DashboardLoader;
  /** `GET /admin/search`. Defaults to the HTTP client. */
  search?: AdminSearch;
  /** Second sign-in step. Defaults to the HTTP client. */
  verifyTotp?: AdminTotpVerifier;
  /** The session bar's server client. Defaults to the HTTP one, unless a mock `api` is injected (then no bar). */
  sessionBarApi?: SessionBarApi;
  /** The section table. Defaults to `SECTIONS`; tests may pass a smaller one. */
  sections?: readonly SectionDef[];
}

export function AdminScreen(props: AdminScreenProps): JSX.Element {
  const admin = createAdminSlice(withTotpGate(props.api ?? createHttpAdminApi()));
  const expiryToast = 'admin-session-ended';
  const expiryMessage = createMemo(() => admin.sessionEnded() ? t('admin-login-session-ended') : null);
  createEffect(on(expiryMessage, message => {
    if (message) toast.warning(message, {id: expiryToast, duration: 10_000});
    else toast.dismiss(expiryToast);
  }));
  onCleanup(() => toast.dismiss(expiryToast));
  onCleanup(onAdminSessionEnded(()=>admin.api.onSessionEnded?.()));
  onMount(() => void admin.loadSession());
  // The boot placeholder (t72) is released by the sign-in form or the console
  // frame once they have mounted; whatever happens, it never outlasts the bound
  // every loading state has.
  onMount(() => { const cap = setTimeout(releaseBootSplash, PENDING_BOUND_MS); onCleanup(() => clearTimeout(cap)); });
  onMount(() => void loadCatalog('admin'));
  onMount(() => void loadCatalog('admin-shell'));
  onMount(() => void loadCatalog('admin-inbound'));
  onMount(() => void loadCatalog('admin-identity'));
  onMount(() => void loadCatalog('admin-admins'));
  onMount(() => void loadCatalog('privacy'));
  onMount(() => void loadCatalog('admin-dashboard'));
  onMount(() => void loadCatalog('plugins'));
  onMount(() => void loadCatalog('admin-personal'));
  // t112: the console-wide catalogs. AdminShell loads them too, but the section
  // table, templates and shared parts are imported from here, so they must not
  // depend on which child happens to mount first.
  onMount(() => void loadCatalog('admin-ux'));
  onMount(() => void loadCatalog('admin-branding'));

  return (
      <AdminContext.Provider value={admin}>
        <Show when={admin.sessionChecked()} fallback={<AdminLoginSkeleton />}>
          <Show when={admin.session()} fallback={<AdminLogin verifyTotp={props.verifyTotp} />}>
            {(session) => <Console {...props} username={session().username} />}
          </Show>
        </Show>
        {/* The console's toasts (the same store as the webmail's), on the sign-in page too. */}
        <ToastRegion />
      </AdminContext.Provider>
  );
}

function Console(props: AdminScreenProps & { username: string }): JSX.Element {
  const branding=useBranding();
  const admin = useAdmin();
  const sections = props.sections ?? SECTIONS;
  const can = createLoadedCan(props.loadMe ?? createAdminMeLoader());
  const sessionBarApi = props.sessionBarApi ?? (props.api ? undefined : createHttpSessionBarApi());
  const [capabilityError,setCapabilityError]=createSignal<unknown>();
  async function loadCapabilities():Promise<void>{
    const epoch=adminSessionGeneration();
    setCapabilityError(undefined);
    try{await can.reload();}catch(error){
      if(typeof error==='object'&&error!==null&&'status' in error&&error.status===401){if(adminResponseIsCurrent(epoch))admin.api.onSessionEnded?.();return;}
      setCapabilityError(error);
    }
  }
  onMount(() => void loadCapabilities());
  // The next boot of this page draws the console frame, not the sign-in card (t72).
  onMount(() => rememberAdminBootSession(true));

  // The "leave with unsaved changes?" question: the router awaits the answer.
  const [leaveOpen, setLeaveOpen] = createSignal(false);
  let answer: ((ok: boolean) => void) | null = null;
  const ask = (): Promise<boolean> =>
    new Promise<boolean>((resolve) => {
      answer = resolve;
      setLeaveOpen(true);
    });
  function settle(ok: boolean): void {
    setLeaveOpen(false);
    answer?.(ok);
    answer = null;
  }

  const base = createAdminRouter(createLeaveCheck(ask));
  onCleanup(() => base.dispose());
  // After an in-app navigation focus moves to the main column, so keyboard and
  // screen-reader users continue in the new section rather than in the sidebar.
  const router: AdminRouter = {
    ...base,
    async navigate(path, opts) {
      const ok = await base.navigate(path, opts);
      if (ok) queueMicrotask(() => document.getElementById('admin-main')?.focus({ preventScroll: true }));
      return ok;
    },
  };
  const navigate = (path: string): Promise<boolean> => router.navigate(path);

  const services = {
    loadDashboard: props.loadDashboard ?? createDashboardLoader(),
    loadStatistics: props.loadDashboard ?? createDashboardLoader(undefined, 'statistics'),
    search: props.search ?? createAdminSearch(),
  };

  const section = (): SectionDef | undefined => {
    const s = findSection(router.route().section, sections);
    return s && canOpenSection(s, can) ? s : undefined;
  };

  createEffect(() => {
    const s = section();
    const product=branding()?.brandName||t('admin-brand');
    document.title = s ? `${s.label()} · ${product}` : product;
  });

  // An address naming no section this admin can open (`/admin#/bogus`, or one
  // outside their role) is replaced by the dashboard, with a notice that stays
  // until another section is opened (t32-h10).
  onMount(() => void loadCatalog('errors'));
  const [unknownNotice, setUnknownNotice] = createSignal(false);
  createEffect(() => {
    if (!can.loaded()) return;
    const r = router.route();
    if (section() === undefined && r.section !== 'dashboard') {
      setUnknownNotice(true);
      void router.navigate(sectionPath('dashboard'), { replace: true });
    } else if (r.section !== 'dashboard') {
      setUnknownNotice(false);
    }
  });

  const crumbs = (): Crumb[] => {
    const s = section();
    const r = router.route();
    if (!s || s.id === 'dashboard') return [];
    // t95: every level is a friendly name (crumbLabels.ts), never the raw segment.
    const items: Crumb[] = [
      {
        label: sectionCrumbLabel('dashboard', () => t('admin-shell-nav-dashboard')),
        href: hrefFor(sectionPath('dashboard')),
        onNavigate: () => void navigate(sectionPath('dashboard')),
      },
      {
        label: sectionCrumbLabel(s.id, s.label),
        href: hrefFor(sectionPath(s.id)),
        onNavigate: () => void navigate(sectionPath(s.id)),
      },
    ];
    // A manual slug identifies one article. Its directory has no separate route.
    if (s.id === 'documentation') return items;
    const labels = restCrumbLabels(s.id, r.rest, settingLabel);
    r.rest.forEach((_, i) => {
      const path = sectionPath(s.id, r.rest.slice(0, i + 1));
      items.push({ label: labels[i] ?? null, href: hrefFor(path), onNavigate: () => void navigate(path) });
    });
    return items;
  };

  return (
    <PersonalPreferencesProvider username={props.username} api={props.preferencesApi}>
    <ShellContext.Provider
      value={{
        can,
        router,
        services,
        username: () => props.username,
      }}
    >
      {/* The frame is drawn at once (t72): while the roles load, the navigation and
          the page hold placeholders, and nothing is listed that may yet vanish. */}
        <AdminShell
          loading={!can.loaded()}
          sections={sections}
          route={router.route()}
          navigate={(p) => void navigate(p)}
          can={can}
          username={props.username}
          onSignOut={() => void admin.logout()}
          sessionBar={sessionBarApi ? { api: sessionBarApi, onExpired: () => admin.api.onSessionEnded?.() } : undefined}
          search={services.search}
          breadcrumbs={crumbs()}
          leave={{ open: leaveOpen(), onStay: () => settle(false), onLeave: () => settle(true) }}
        >
          <h1 class={shellCss.srOnly}>{t('admin-brand')}</h1>
          <Show when={can.loaded()} fallback={<Show when={capabilityError()} fallback={<AdminPageSkeleton message={t('admin-shell-loading')} />}>{error=><AsyncError error={error()} onRetry={()=>void loadCapabilities()}/>}</Show>}>
          <Feedback
            kind="info"
            message={unknownNotice() ? t('errors-admin-section-not-found') : null}
            testId="admin-unknown-section"
          />
          <Suspense fallback={<AdminPageSkeleton message={t('admin-shell-loading')} />}>
            <Show
              when={section()}
              fallback={
                <div class={shellCss.state} data-testid="admin-no-section">
                  <p>{t('admin-shell-unknown-section')}</p>
                  <a
                    class="btn btn--ghost"
                    href={hrefFor(sectionPath('dashboard'))}
                    onClick={(e) => {
                      e.preventDefault();
                      void navigate(sectionPath('dashboard'));
                    }}
                  >
                    {t('admin-shell-back-to-dashboard')}
                  </a>
                </div>
              }
            >
              {(s) => <RouteTransition routeKey={`${router.route().section}/${router.route().rest.join('/')}`}><Dynamic component={s().component} api={admin.api} route={router.route()} /></RouteTransition>}
            </Show>
          </Suspense>
          </Show>
        </AdminShell>
    </ShellContext.Provider>
    </PersonalPreferencesProvider>
  );
}

export default AdminScreen;
