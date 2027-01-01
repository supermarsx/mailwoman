import {markSettingsChunkLoaded,markSettingsSection,settingsControlShown} from '../perf/sidebarTiming.ts';
import {requestSettings} from '../state/settingsRequest.ts';
import {settingsConfirmed} from '../api/settings.ts';
import {SETTINGS_PANE_CATALOGS} from '../boot/settingsPrefetch.ts';
import {preferenceAccount,preferenceAccountIsCurrent} from '../api/accountPreferenceLifecycle.ts';
import {SettingsTransfer} from './Settings/SettingsTransfer.tsx';
import {InterfacePreferences,RibbonSidebarPreferences} from './Settings/InterfacePreferences.tsx';
import {CachePreferences} from './Settings/CachePreferences.tsx';
import {TextModePreference} from './Settings/TextModePreference.tsx';
import {LinkedAccounts} from './Settings/LinkedAccounts.tsx';
import {useSettingsScroll} from './Settings/useSettingsScroll.ts';
import {RetainedSettingsSection} from './Settings/RetainedSettingsSection.tsx';
import * as customizationCss from './Settings/styles.css.ts';
import { AppearanceCustomization } from '../components/AppearanceCustomization.tsx';
import { NextcloudAccounts } from './Settings/NextcloudAccounts.tsx';
import { MailTransfer } from './Settings/MailTransfer.tsx';
import { Receipts } from './Settings/Receipts.tsx';
import { FolderPreferences } from './Settings/FolderPreferences.tsx';
import { RetentionRules } from './Settings/RetentionRules.tsx';
import { createSettingsNavigation, SettingsNavigationContext, type SettingsNavigation, type SettingsRoute } from './Settings/navigation.tsx';
import * as workspace from './Settings/workspace.css.ts';
import { Icon } from '../components/Icon.tsx';
import { SettingsNav } from './Settings/SettingsNav.tsx';
import { SettingsSearchResults } from './Settings/SettingsSearchResults.tsx';
import { tokens } from './Settings/layout/searchModel.ts';
import { settingsCrumbs } from './Settings/settingsCrumbs.ts';
import { Breadcrumbs } from '../components/breadcrumbs/Breadcrumbs.tsx';
// Settings panel (plan §3 e4): the user-facing theme / density / accent / font /
// layout controls that drive the theme slice. Rendered as a dismissible dialog;
// every control writes straight through the slice, which reflects onto :root and
// persists to localStorage (V2). Token-native styling (styles/settings.css.ts).
//
// t19 e13 replaced the flat theme button row with a GALLERY over the theme
// registry (t19 e6): one group per pack family, each entry previewing its own
// palette, plus the `fixed`/`system`/`schedule` mode tri-state, the light/dark
// pair the two automatic modes switch between, and the schedule window. The same
// lane wired the per-account server sync (SPEC §17.3) — `api/prefs.ts` — which is
// started here as a fallback for app builds that do not start it at boot.
//
// t32 settings model C (worker f01): an administrator can hold the theme, the
// accent and the density (`appearance.*` keys, global, per domain or per user).
// A held control is disabled, says "Set by your administrator" (LockNote), and
// the held value is applied here and by the server on every appearance write.
// The language picker (`Settings/Language.tsx`) writes `ui.language`.

import { createEffect, createSignal, createUniqueId, For, lazy, on, onCleanup, onMount, Show, type JSX } from 'solid-js';
import { useApp } from '../state/context.ts';
import { t, loadCatalog } from '../i18n';
import { createFocusTrap } from '../components/a11y';
// V6 (plan §3 e8/e11): the zero-access storage, scoped API-key, and MCP-key
// sections — additive, rendered only for an authenticated account. The normal
// appearance controls above are byte-unchanged.
import { ZeroAccessSettings, spawnZeroAccessWorker } from '../modules/zeroaccess/index.ts';
import { ApiKeys } from '../modules/apikeys/index.ts';
// V7 (plan §3 e14): in-app password change (SPEC §18.3). Lazily importable module;
// mounted into the authenticated settings block.
import { PasswordChange } from '../modules/passwd/index.ts';
// t12 (audit #1, SPEC §6.1/§10.5): mail rules/filters — condition/action builder,
// raw-Sieve editor, where-it-runs indicator, and dry-run. Self-contained module;
// rides the existing MailRule JMAP + server Sieve codegen/PUTSCRIPT path.
import { RulesSettings } from '../modules/rules/index.ts';
// t13 (26.13, E9 mount): the server-level METADATA (RFC 5464) view. Self-contained
// module; rides the same JMAP surface as `SecurityVerdict/get`. Mounted read-only
// here — editing server annotations is an admin concern (HUMAN-DECISION flag 3,
// METADATA scope, is still open), and the plain settings surface resolves no admin
// right, so `canEdit` stays false (honest: read-only unless the permission is known).
import { MetadataView } from '../modules/servermeta/index.ts';
// t16 (26.16, e15): the account-settings surface — 2FA enrolment/verification,
// active sessions, signatures, identities, notification rules, saved-search
// folders, and device preferences. Self-contained; mounted for an authenticated
// account alongside the existing feature modules.
import { AccountSettings } from './Settings/AccountSettings.tsx';
import { BarPreferences } from './Settings/BarPreferences.tsx';
import { Privacy } from './Settings/Privacy.tsx';
import {PrivacyCenter} from './Settings/PrivacyCenter.tsx';
import { CookieSettings } from '../cookies/CookieSettings.tsx';
import { AnalyticsConsent } from './Settings/AnalyticsConsent.tsx';
import { LoadTimePreferences } from './Settings/LoadTimePreferences.tsx';
import { ErrorReportPreferences } from './Settings/ErrorReportPreferences.tsx';
import { DataRequests } from './Settings/DataRequests.tsx';
import { YourData } from './Settings/YourData.tsx';
import {DraftSavePreferences} from './Settings/DraftSavePreferences.tsx';
import { ComposePreferences } from './Settings/ComposePreferences.tsx';
import { UndoRedoPreferences } from './Settings/UndoRedoPreferences.tsx';
import {MailInteractionPreferences} from './Settings/MailInteractionPreferences.tsx';
import { KeyboardShortcuts } from './Settings/KeyboardShortcuts.tsx';
import { TimeZones } from './Settings/TimeZones.tsx';
import { Labels } from './Settings/Labels.tsx';
import {ContactAppearance} from './Settings/ContactAppearance.tsx';
import { ReaderAppearanceSettings } from './Settings/ReaderAppearance.tsx';
import { LockNote } from './Settings/LockNote.tsx';
import { ControlRow, SettingRow } from './Settings/layout/SettingRow.tsx';
import { SettingsCard } from './Settings/layout/SettingsCard.tsx';
import { useSetting } from './Settings/useSetting.ts';
import { AsyncBoundary } from '../components/ErrorBoundary.tsx';
import { createAclClient } from '../api/acl-types.ts';
import { createConfiguredClient } from '../api/transport.ts';
import { startAppearanceSync, type SyncStatus } from '../api/prefs.ts';
import { isBadgeColor, type BadgeColor } from '../theme/appearance.ts';
import {
  ACCENT_LIST,
  accentShade,
  isThemeName,
  THEME_DEFAULT_ACCENT_LABEL_ID,
  THEME_GROUPS,
  themesByAppearance,
  type ThemeEntry,
} from '../theme/registry.ts';
import type { Density } from '../theme/contract.css.ts';
import type { LayoutMode, ThemeMode, UiFont } from '../state/slices/theme.ts';
import * as css from '../styles/settings.css.ts';
import * as picker from '../theme/picker.css.ts';
import { ColorField } from '../components/color/ColorPicker.tsx';
import { applyCustomAccent } from '../theme/customAccent.ts';
import { applyDerivedLink } from '../theme/accentLink.ts';
import { applyDerivedBadge, derivedBadgeFor, DERIVED_BADGES, type DerivedBadge } from '../theme/badgeDerived.ts';

// Each retained section owns its Suspense boundary; metadata stays eager.
const loadAssistantPreferences=()=>import('./Settings/AssistantPreferences.tsx');
const loadMailingListPreferences=()=>import('./Settings/MailingListPreferences.tsx');
// Lazy again (t138): the sections above are in the `settings-lazy` chunk, which imports only
// settings and lower chunks, never rare, login or the admin console (t120-e5r had made this one static
// because the `rare` chunk it was in pulled those).
const loadMailFeaturePreferences=()=>import('./Settings/MailFeaturePreferences.tsx');
const loadPackages=()=>import('./Settings/Packages.tsx');
/** Fetch the sections this pane loads on demand, so a section switch finds them in memory. */
export function preloadSettingsSections():Promise<unknown>{return Promise.allSettled([loadAssistantPreferences(),loadMailFeaturePreferences(),loadMailingListPreferences(),loadPackages()]);}
const IdentityGrants = lazy(() => import('./Settings/IdentityGrants.tsx').then(module => ({default: module.IdentityGrants})));
const SecurityCenter = lazy(() => import('./Settings/SecurityCenter.tsx').then(module => ({default: module.SecurityCenter})));
const AssistantPreferences=lazy(()=>loadAssistantPreferences().then(module=>({default:module.AssistantPreferences})));
const MailingListPreferences=lazy(()=>loadMailingListPreferences().then(module=>({default:module.MailingListPreferences})));
const MailFeaturePreferences=lazy(()=>loadMailFeaturePreferences().then(module=>({default:module.MailFeaturePreferences})));
const Packages=lazy(()=>loadPackages().then(module=>({default:module.Packages})));
// The About page's security section (the `about` chunk, which the console's Compliance tab loads too): on
// first open, not with Settings (t138).
const ProductSecurity=lazy(()=>import('../about/ProductSecurity.tsx'));

// Option labels are Fluent ids resolved through `t()` at render (reactive).
const MODE_OPTIONS: ReadonlyArray<{ value: ThemeMode; label: string }> = [
  { value: 'fixed', label: 'appearance-mode-fixed' },
  { value: 'system', label: 'appearance-mode-system' },
  { value: 'schedule', label: 'appearance-mode-schedule' },
];

const MODE_HINTS: Record<ThemeMode, string> = {
  fixed: 'appearance-mode-hint-fixed',
  system: 'appearance-mode-hint-system',
  schedule: 'appearance-mode-hint-schedule',
};

const SYNC_MESSAGES: Record<SyncStatus, string> = {
  idle: 'appearance-sync-idle',
  loading: 'appearance-sync-loading',
  synced: 'appearance-sync-synced',
  'local-only': 'appearance-sync-local-only',
  error: 'appearance-sync-error',
};

const DENSITY_OPTIONS: ReadonlyArray<{ value: Density; label: string }> = [
  { value: 'compact', label: 'settings-density-compact' },
  { value: 'cozy', label: 'settings-density-cozy' },
  { value: 'relaxed', label: 'settings-density-relaxed' },
];

const FONT_OPTIONS: ReadonlyArray<{ value: UiFont; label: string }> = [
  { value: 'default', label: 'settings-font-default' },
  { value: 'system', label: 'settings-font-system' },
  { value: 'serif', label: 'settings-font-serif' },
  { value: 'mono', label: 'settings-font-mono' },
  ...(['inter', 'roboto', 'open-sans', 'jost', 'manrope', 'noto-sans-light'] as const).map(value => ({value, label: `settings-font-${value}`})),
];

const LAYOUT_OPTIONS: ReadonlyArray<{ value: LayoutMode; label: string }> = [
  { value: 'default', label: 'settings-layout-default' },
  { value: 'ribbon', label: 'settings-layout-ribbon' },
];

export interface SettingsProps {
  onClose: () => void;
  onCreateTemplate?: () => void;
  embedded?: boolean;
  navigation?: SettingsNavigation;
}

markSettingsChunkLoaded();
export function Settings(props: SettingsProps): JSX.Element {
  const app = useApp();
  const navigation=props.navigation ?? createSettingsNavigation();
  const assistantEnabled=useSetting('assistant.enabled',true);
  const showWhenOff=useSetting('assistant.showSettingsWhenDisabled',false);
  const assistantAvailable=()=>app.assist?.can('assistant')===true;
  const assistantSettingsVisible=()=>settingsConfirmed()&&(showWhenOff.value()||assistantAvailable()&&assistantEnabled.value());
  const route=()=>navigation.route().section==='assistant'&&!assistantSettingsVisible()?{section:'appearance'}:navigation.route();
  let settingsContent:HTMLDivElement|undefined;
  useSettingsScroll(route,()=>settingsContent);
  const [sectionQuery,setSectionQuery]=createSignal('');
  const searchActive = () => props.embedded && tokens(sectionQuery()).length > 0;
  const resultsId = createUniqueId();
  let searchInput: HTMLInputElement | undefined;
  let searchResults: HTMLElement | undefined;
  const supportsSearchSection = (section: string) => section !== 'assistant' || assistantSettingsVisible();
  createEffect(on(navigation.route, () => setSectionQuery(''), { defer: true }));

  function closeSearch(): void {
    setSectionQuery('');
    searchInput?.focus();
  }

  function handleSearchKey(event: KeyboardEvent): void {
    if (!searchActive() || event.defaultPrevented || event.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeSearch();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Enter') return;
    const buttons = searchResults?.querySelectorAll<HTMLButtonElement>('[data-settings-search-result]');
    const target = buttons?.[event.key === 'ArrowUp' ? buttons.length - 1 : 0];
    if (!target) return;
    event.preventDefault();
    if (event.key === 'Enter') target.click();
    else target.focus();
  }

  async function openSettingsRoute(target: SettingsRoute): Promise<void> {
    const fromSearch = searchActive();
    markSettingsSection(() => settingsControlShown(target.section));
    if (!await navigation.navigate(target) || !fromSearch || target.card) return;
    const opened = navigation.route();
    requestAnimationFrame(() => {
      if (navigation.route() === opened && !searchActive()) settingsContent?.focus({ preventScroll: true });
    });
  }

  const linkedSections=new Set(['assistant','product-security','linked-accounts','appearance','reader','compose','shortcuts','time','labels','signatures','identities','notifications','searches','folders','receipts','mail-transfer','packages','privacy','nextcloud','access','rules']);
  const supportedSection=(section:string):boolean=>!app.linkedMailboxId?.()||linkedSections.has(section);
  const visible=(section:string):boolean=>supportedSection(section)&&(!props.embedded || route().section===section);

  async function openPrimarySettings():Promise<void>{
    const owner=preferenceAccount(),section=navigation.route().section;
    if(!owner||!await navigation.canLeave()||!preferenceAccountIsCurrent(owner))return;
    try{await app.switchLinkedMailbox(null);if(app.linkedMailboxId()===null)requestSettings(section);}
    catch{app.showToast('error',t('linked-accounts-error'));}
  }

  let panel!: HTMLElement;
  onMount(() => {
    // Settings can now arrive independently through idle/demand loaders. Its
    // shared editor/folder controls must not rely on Mailbox's catalog ancestry.
    // One list, shared with the prefetch (boot/settingsPrefetch.ts).
    for (const name of SETTINGS_PANE_CATALOGS) void loadCatalog(name);
  });
  const themeHold = useSetting('appearance.theme', '');
  const accentHold = useSetting('appearance.accent', '');
  const densityHold = useSetting('appearance.density', '');
  const fontHold = useSetting('appearance.font', 'default');
  const leetspeakHold = useSetting('appearance.leetspeak', false);
  const badgeHold = useSetting('appearance.badgeColor', 'default');
  createEffect(() => {
    const value = badgeHold.value();
    if (badgeHold.locked() && app.badgeColor() !== value && isBadgeColor(value)) app.setBadgeColor(value);
  });
  createEffect(() => {
    const value = fontHold.value();
    if (fontHold.locked() && app.uiFont() !== value && FONT_OPTIONS.some(option => option.value === value)) {
      app.setUiFont(value as UiFont);
    }
  });
  // A held value is the one in force: apply it to this device as well.
  createEffect(() => {
    const v = themeHold.value();
    if (themeHold.locked() && isThemeName(v) && (app.theme() !== v || app.themeMode() !== 'fixed')) {
      app.setTheme(v);
    }
  });
  createEffect(() => {
    const v = accentHold.value();
    if (accentHold.locked() && (app.accentId() !== v || !!app.appearancePrefs().customAccent) && (v === '' || ACCENT_LIST.some((a) => a.id === v))) {
      app.setAccentId(v as Parameters<typeof app.setAccentId>[0]);
    }
  });
  createEffect(() => {
    const v = densityHold.value();
    if (densityHold.locked() && app.density() !== v && DENSITY_OPTIONS.some((o) => o.value === v)) {
      app.setDensity(v as Density);
    }
  });
  // Modal focus management: trap Tab inside the panel, restore focus to the
  // opener on close, and close on Esc (WCAG 2.2 — dialog pattern).
  createFocusTrap(() => panel, { active:()=>!props.embedded, onEscape: () => props.onClose() });

  return (
    <SettingsNavigationContext.Provider value={navigation}><div
      class={props.embedded ? workspace.root : "compose__backdrop"}
      data-settings-workspace={props.embedded?'':undefined}
      role={props.embedded ? "region" : "dialog"}
      aria-modal={props.embedded ? undefined : "true"}
      aria-label={t('settings-title')}
      onClick={(e) => {
        if (!props.embedded && e.target === e.currentTarget) props.onClose();
      }}
    >
      <section ref={panel} class={`${css.panel} ${props.embedded ? workspace.panel : ""}`} tabindex="-1">
        <Show when={!props.embedded}><header class={css.header}>
          <h2>{t('settings-appearance')}</h2>
          <button type="button" class="btn btn--ghost" aria-label={t('settings-close')} onClick={() => props.onClose()}>
            <Icon name="close" />
          </button>
        </header></Show>

        <div class={props.embedded ? workspace.body : workspace.legacy}>
          <Show when={props.embedded}>
            <SettingsNav current={() => route().section} query={sectionQuery} onQueryChange={setSectionQuery}
              onQueryKeyDown={handleSearchKey} searchRef={node => { searchInput = node; }}
              resultsId={searchActive() ? resultsId : undefined} supported={supportsSearchSection}
              onSelect={section => void openSettingsRoute({ section })}/>
          </Show>
          <Show when={searchActive()}>
            <SettingsSearchResults id={resultsId} query={sectionQuery()} supported={supportsSearchSection}
              onSelect={hit => void openSettingsRoute({
                section: hit.section, ...(hit.card ? { card: hit.card } : {}), ...(hit.row ? { row: hit.row } : {}),
              })} onClose={closeSearch} ref={node => { searchResults = node; }}/>
          </Show>
          <div class={workspace.content} ref={settingsContent} data-settings-scroll="" hidden={searchActive()} tabIndex={-1}>
          <Show when={props.embedded}><Breadcrumbs class={workspace.crumb} testId="settings-breadcrumb" label={t('settings-breadcrumb')} loadingLabel={t('settings-crumb-loading')} items={settingsCrumbs(route()).map(c=>c.route?{label:c.label,onNavigate:()=>void navigation.navigate(c.route!)}:{label:c.label})}/></Show>
          <Show when={app.linkedMailboxId?.()&&!supportedSection(navigation.route().section)}><SettingsCard id="linked-settings-account-scope" title={t('linked-settings-primary-title')} description={t('linked-settings-primary-help')}><button type="button" class="btn" onClick={()=>void openPrimarySettings()}>{t('linked-settings-primary-open')}</button></SettingsCard></Show>
          <RetainedSettingsSection name="appearance" active={visible('appearance')} accountBound={false}>{()=> <div class={workspace.appearance}>
        <Show when={settingsConfirmed()&&assistantAvailable()&&!assistantSettingsVisible()&&assistantEnabled.entry()&&!assistantEnabled.locked()}>
          <SettingsCard id="settings-enable-assistant" title={t('assist-enable-section')}>
            <SettingRow controlId="settings-enable-assistant-switch" label={t('assist-setting-enabled')} help={t('assist-enable-help')} handle={assistantEnabled}>{description=><input id="settings-enable-assistant-switch" type="checkbox" checked={assistantEnabled.value()} disabled={assistantEnabled.saving()} aria-describedby={description()} onChange={event=>void assistantEnabled.set(event.currentTarget.checked)}/>}</SettingRow>
          </SettingsCard>
        </Show>
        <SettingsCard id="settings-appearance-theme-card" title={t('settings-appearance-theme-card')} description={t('settings-appearance-theme-card-help')}>
        <ThemeMode locked={themeHold.locked()} />
        <ThemeGallery locked={themeHold.locked()} />
        <AppearanceSyncStatus />
        </SettingsCard>

        <SettingsCard id="settings-appearance-colours-card" title={t('settings-appearance-colours-card')} description={t('settings-appearance-colours-card-help')}>
        <AccentPicker locked={accentHold.locked()} />
        <ControlRow controlId="appearance-custom-accent" group label={t('appearance-custom-accent')}>{() =>
          <div class={customizationCss.actions}><ColorField label={t('appearance-custom-accent')} testId="settings-custom-accent" disabled={accentHold.locked()} value={app.appearancePrefs().customAccent || null} fallback="#3366cc" emptyLabel={t('color-picker-default')} contrast={{against: 'bg', use: 'non-text'}} onPreview={value => { applyCustomAccent(document.documentElement, value ?? '', app.theme()); applyDerivedLink(document.documentElement, app.theme(), app.accentId(), value ?? ''); applyDerivedBadge(document.documentElement, app.badgeColor(), app.theme(), app.accentId(), value ?? ''); }} onChange={value => app.setAppearancePrefs({customAccent: value ?? ''})} />
          <button type="button" class={customizationCss.ghost} disabled={accentHold.locked() || !app.appearancePrefs().customAccent} onClick={() => app.setAppearancePrefs({customAccent: ''})}>{t('appearance-custom-accent-reset')}</button></div>
        }</ControlRow>
        <BadgeColorPicker locked={badgeHold.locked()} />
        </SettingsCard>

        <SettingsCard id="settings-appearance-text-card" title={t('settings-appearance-text-card')} description={t('settings-appearance-text-card-help')}>
        <ControlRow controlId="settings-density" group label={t('settings-density')} note={<LockNote id="settings-density-lock" locked={densityHold.locked()} />}>{() =>
          <div
            class={css.options}
            role="group"
            aria-labelledby="settings-density"
            aria-describedby={densityHold.locked() ? 'settings-density-lock' : undefined}
          >
            <For each={DENSITY_OPTIONS}>
              {(o) => (
                <button
                  type="button"
                  class={css.option}
                  aria-pressed={app.density() === o.value}
                  disabled={densityHold.locked()}
                  onClick={() => app.setDensity(o.value)}
                >
                  {t(o.label)}
                </button>
              )}
            </For>
          </div>
        }</ControlRow>
        <ControlRow controlId="settings-font" group stacked label={t('settings-font')} note={<LockNote id="settings-font-lock" locked={fontHold.locked()} />}>{() =>
          <div class={css.options} role="group" aria-labelledby="settings-font" aria-describedby={fontHold.locked() ? 'settings-font-lock' : undefined}>
            <For each={FONT_OPTIONS}>
              {(o) => (
                <button
                  type="button"
                  class={css.option}
                  aria-pressed={app.uiFont() === o.value}
                  disabled={fontHold.locked()}
                  onClick={() => app.setUiFont(o.value)}
                >
                  {t(o.label)}
                </button>
              )}
            </For>
          </div>
        }</ControlRow>

        <InterfacePreferences font={app.uiFont()}/>
        <TextModePreference enabled={leetspeakHold.value()} disabled={leetspeakHold.locked()} busy={leetspeakHold.saving()} describedBy={leetspeakHold.locked()?'settings-leetspeak-lock':undefined} onChange={next=>void leetspeakHold.set(next)} note={<><LockNote id="settings-leetspeak-lock" locked={leetspeakHold.locked()}/>
          <Show when={leetspeakHold.error()}>{message=><p role="alert" class={customizationCss.prose}>{message()}</p>}</Show></>}/>

        <ControlRow controlId="settings-layout" group label={t('settings-layout')}>{() =>
          <div class={css.options} role="group" aria-labelledby="settings-layout">
            <For each={LAYOUT_OPTIONS}>
              {(o) => (
                <button
                  type="button"
                  class={css.option}
                  aria-pressed={app.layout() === o.value}
                  onClick={() => app.setLayout(o.value)}
                >
                  {t(o.label)}
                </button>
              )}
            </For>
          </div>
        }</ControlRow>
        <RibbonSidebarPreferences/>
        </SettingsCard>
        <AppearanceCustomization owner={() => { const accountId = app.accountId(); return accountId ? {kind: 'mailbox', accountId} : null; }} />

        <BarPreferences />
        <SettingsTransfer />

        </div>}</RetainedSettingsSection>

        {/* V6 security & integrations — only for an authenticated account. The
            `app.me` optional call keeps this inert in the theme-only unit test.
            Each section has its own boundary (t32-h6): a section whose REST or
            JMAP load fails shows its own error and retry instead of taking the
            whole dialog down with it. */}
        <Show when={app.me?.()?.accountId ?? null}>
          {(accountId) => (
            <>
              <AsyncBoundary>
                <AccountSettings hideSecurity onSearchFoldersChanged={() => app.refreshFolders()} {...(props.embedded ? {section:()=>navigation.route().section} : {})} />
              </AsyncBoundary>
              <RetainedSettingsSection name="security" active={visible('security')} retain={false}>{()=><AsyncBoundary><SecurityCenter password={<AsyncBoundary><PasswordChange accountId={accountId()} /></AsyncBoundary>} grants={<AsyncBoundary><IdentityGrants /></AsyncBoundary>} encryption={<AsyncBoundary><ZeroAccessBlock /></AsyncBoundary>} /></AsyncBoundary>}</RetainedSettingsSection>
              <RetainedSettingsSection name="privacy" active={visible('privacy')}>{()=><AsyncBoundary><Show when={!app.linkedMailboxId?.()} fallback={<><Privacy/><MailingListPreferences/></>}><PrivacyCenter content={<><Privacy/><MailingListPreferences/></>} consent={<><AnalyticsConsent/><CookieSettings/></>} diagnostics={<><LoadTimePreferences/><ErrorReportPreferences/></>} data={<YourData/>} requests={<DataRequests/>}/></Show></AsyncBoundary>}</RetainedSettingsSection>
              <RetainedSettingsSection name="nextcloud" active={visible('nextcloud')}>{()=><AsyncBoundary><NextcloudAccounts /></AsyncBoundary>}</RetainedSettingsSection>
              <RetainedSettingsSection name="linked-accounts" active={visible('linked-accounts')} retain={false}>{()=><AsyncBoundary><LinkedAccounts/></AsyncBoundary>}</RetainedSettingsSection>
              <RetainedSettingsSection name="folders" active={visible('folders')}>{()=><AsyncBoundary><FolderPreferences folders={app.mailboxes} tags={app.tags} navigation={navigation} onRolesSaved={app.refreshFolders}/></AsyncBoundary>}</RetainedSettingsSection>
              <Show when={assistantSettingsVisible()}><RetainedSettingsSection name="assistant" active={visible('assistant')}>{()=><AsyncBoundary><AssistantPreferences/></AsyncBoundary>}</RetainedSettingsSection></Show>
              <RetainedSettingsSection name="retention" active={visible('retention')}>{()=><AsyncBoundary><RetentionRules folders={app.mailboxes}/></AsyncBoundary>}</RetainedSettingsSection>
              <RetainedSettingsSection name="mail-transfer" active={visible('mail-transfer')}>{()=><AsyncBoundary><MailTransfer accountId={accountId()} mailboxes={app.mailboxes()} onImported={()=>void app.refreshFolders()}/></AsyncBoundary>}</RetainedSettingsSection>
              <RetainedSettingsSection name="receipts" active={visible('receipts')}>{()=><AsyncBoundary><Receipts accountId={accountId()}/></AsyncBoundary>}</RetainedSettingsSection>
              <RetainedSettingsSection name="compose" active={visible('compose')}>{()=><AsyncBoundary><ComposePreferences drafts={<DraftSavePreferences/>} {...(props.onCreateTemplate?{onCreateTemplate:props.onCreateTemplate}:{})}/></AsyncBoundary>}</RetainedSettingsSection>
              <RetainedSettingsSection name="shortcuts" active={visible('shortcuts')}>{()=><AsyncBoundary><KeyboardShortcuts navigation={navigation}/><MailInteractionPreferences/><MailFeaturePreferences/><UndoRedoPreferences/></AsyncBoundary>}</RetainedSettingsSection>
              <RetainedSettingsSection name="time" active={visible('time')}>{()=><AsyncBoundary><TimeZones navigation={navigation}/></AsyncBoundary>}</RetainedSettingsSection>
              <RetainedSettingsSection name="packages" active={visible('packages')}>{()=><AsyncBoundary><Packages accountId={accountId()} navigation={navigation}/></AsyncBoundary>}</RetainedSettingsSection>
              <RetainedSettingsSection name="labels" active={visible('labels')}>{()=><AsyncBoundary><Labels navigation={navigation}/></AsyncBoundary>}</RetainedSettingsSection>
              <RetainedSettingsSection name="reader" active={visible('reader')}>{()=><AsyncBoundary><ReaderAppearanceSettings senders={<ContactAppearance/>} cache={<CachePreferences/>}/></AsyncBoundary>}</RetainedSettingsSection>
              <RetainedSettingsSection name="rules" active={visible('rules')}>{()=>              <AsyncBoundary>
                <RulesSettings accountId={app.accountId() ?? ''} />
              </AsyncBoundary>}</RetainedSettingsSection>
              <RetainedSettingsSection name="access" active={visible('access')} retain={false}>{()=>              <AsyncBoundary>
                <ApiKeys accountId={accountId()} />
              </AsyncBoundary>}</RetainedSettingsSection>
              <RetainedSettingsSection name="product-security" active={visible('product-security')} accountBound={false}>{()=> <AsyncBoundary><ProductSecurity/></AsyncBoundary>}</RetainedSettingsSection>
              <RetainedSettingsSection name="metadata" active={visible('metadata')}>{()=>              <AsyncBoundary>
                <ServerMetadataSection accountId={accountId()} />
              </AsyncBoundary>}</RetainedSettingsSection>
            </>
          )}
        </Show>
        </div></div>
      </section>
    </div></SettingsNavigationContext.Provider>
  );
}

// ── Theme (t19 e13) ──────────────────────────────────────────────────────────
//
// Three pieces, in reading order: WHEN the theme changes (the mode tri-state,
// plus the pair/schedule inputs the automatic modes need), WHICH theme (the
// gallery), and WHERE the choice is kept (the sync line).

/** Small dim explanatory line. */
function Hint(props: { children: JSX.Element }): JSX.Element {
  return <p class={css.hint}>{props.children}</p>;
}

/** `fixed` | `system` | `schedule`, plus whatever that mode needs configured. */
function ThemeMode(props: { locked: boolean }): JSX.Element {
  const app = useApp();
  return (
    <>
      <ControlRow controlId="appearance-mode" group stacked label={t('appearance-mode')} help={t(MODE_HINTS[app.themeMode()])}>{(describedBy) =>
        <div
          class={css.options}
          role="group"
          aria-labelledby="appearance-mode"
          aria-describedby={`${describedBy()} ${props.locked ? 'settings-theme-lock' : ''}`.trim() || undefined}
        >
          <For each={MODE_OPTIONS}>
            {(o) => (
              <button
                type="button"
                class={css.option}
                aria-pressed={app.themeMode() === o.value}
                disabled={props.locked}
                onClick={() => app.setThemeMode(o.value)}
              >
                {t(o.label)}
              </button>
            )}
          </For>
        </div>
      }</ControlRow>

      {/* Both automatic modes switch between a PAIR of packs, so following the
          system is not limited to the two neutral themes. */}
      <Show when={app.themeMode() !== 'fixed'}>
        <ControlRow controlId="appearance-pair-light" label={t('appearance-pair-light')}>{() =>
          <select
            id="appearance-pair-light"
            class={css.select}
            value={app.lightTheme()}
            onChange={(e) => {
              // `isThemeName` is the registry's sanctioned narrowing; a value
              // that is not a known pack is ignored rather than cast in.
              const v = e.currentTarget.value;
              if (isThemeName(v)) app.setLightTheme(v);
            }}
          >
            <For each={themesByAppearance('light')}>
              {(entry) => <option value={entry.id}>{t(entry.labelId)}</option>}
            </For>
          </select>
        }</ControlRow>
        <ControlRow controlId="appearance-pair-dark" label={t('appearance-pair-dark')}>{() =>
          <select
            id="appearance-pair-dark"
            class={css.select}
            value={app.darkTheme()}
            onChange={(e) => {
              const v = e.currentTarget.value;
              if (isThemeName(v)) app.setDarkTheme(v);
            }}
          >
            <For each={themesByAppearance('dark')}>
              {(entry) => <option value={entry.id}>{t(entry.labelId)}</option>}
            </For>
          </select>
        }</ControlRow>
      </Show>

      <Show when={app.themeMode() === 'schedule'}>
        <ControlRow controlId="appearance-schedule-start" label={t('appearance-schedule-start')}>{() =>
          <input
            id="appearance-schedule-start"
            type="time"
            class={css.select}
            value={app.schedule().darkStart}
            onChange={(e) =>
              app.setSchedule({ ...app.schedule(), darkStart: e.currentTarget.value })
            }
          />
        }</ControlRow>
        <ControlRow controlId="appearance-schedule-end" label={t('appearance-schedule-end')}>{() =>
          <input
            id="appearance-schedule-end"
            type="time"
            class={css.select}
            value={app.schedule().darkEnd}
            onChange={(e) =>
              app.setSchedule({ ...app.schedule(), darkEnd: e.currentTarget.value })
            }
          />
        }</ControlRow>
      </Show>
    </>
  );
}

/**
 * One card per pack, grouped by family (`THEME_GROUPS`). Picking a card is an
 * explicit choice, so it goes through `setTheme()` — which switches the mode to
 * `fixed` and seeds that appearance's pair member, so a later return to an
 * automatic mode stays inside the pack the user liked. The pair selects above
 * are how the automatic modes are steered without leaving them.
 */
function ThemeGallery(props: { locked: boolean }): JSX.Element {
  const app = useApp();
  return (
    <ControlRow controlId="settings-theme" group stacked label={t('settings-theme')} help={t('appearance-gallery-hint')} note={<LockNote id="settings-theme-lock" locked={props.locked} />}>{() =>
      <For each={THEME_GROUPS}>
        {(group) => (
          <Show when={group.themes.length > 0}>
            <div class={css.row}>
              <span class={css.label} id={`appearance-family-${group.group}`}>
                {t(group.labelId)}
              </span>
              <div
                class={css.options}
                role="group"
                aria-labelledby={`appearance-family-${group.group}`}
              >
                <For each={group.themes}>
                  {(entry) => (
                    <button
                      type="button"
                      class={`${css.option} ${picker.card}`}
                      // The accessible name is the pack name alone: the preview is
                      // decorative and the description/appearance are supporting
                      // detail, not part of what the control is called.
                      aria-label={t(entry.labelId)}
                      aria-description={entry.appearance === 'dark' ? t('appearance-dark') : t('appearance-light')}
                      data-tooltip={t(entry.descriptionId)}
                      aria-pressed={app.theme() === entry.id}
                      aria-describedby={props.locked ? 'settings-theme-lock' : undefined}
                      disabled={props.locked}
                      onClick={() => app.setTheme(entry.id)}
                    >
                      <ThemePreview entry={entry} />
                      <span class={picker.cardName}>{t(entry.labelId)}</span>
                      <span class={picker.cardDescription}>{t(entry.descriptionId)}</span>
                      <span class={picker.cardMeta} aria-hidden="true" title={entry.appearance === 'dark' ? t('appearance-dark') : t('appearance-light')}>
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
                          <Show when={entry.appearance === 'dark'} fallback={<><circle cx="12" cy="12" r="4" /><path d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3" /></>}>
                            <path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z" />
                          </Show>
                        </svg>
                        <Show when={app.theme() === entry.id}><span title={t('appearance-active')}><Icon name="check" /></span></Show>
                      </span>
                    </button>
                  )}
                </For>
              </div>
            </div>
          </Show>
        )}
      </For>
    }</ControlRow>
  );
}

/**
 * A miniature of the pack painted in its OWN colours — page, panel, text, the
 * chosen accent as that pack shades it, and the control border — so the gallery
 * previews the theme rather than naming it. Purely decorative (`aria-hidden`):
 * every colour it shows is already stated by the card's label and appearance
 * line. Only the colours are inline; the shape is `picker.css.ts`.
 */
function ThemePreview(props: { entry: ThemeEntry }): JSX.Element {
  const app = useApp();
  const p = (): ThemeEntry['palette'] => props.entry.palette;
  return (
    <span
      aria-hidden="true"
      class={picker.preview}
      style={{ background: p().bg, 'border-color': p().borderStrong }}
    >
      <span class={picker.previewPanel} style={{ background: p().surface }} />
      <span class={picker.previewText} style={{ background: p().text }} />
      <span
        class={picker.previewAccent}
        style={{ background: accentShade(props.entry.id, app.accentId()).accent }}
      />
    </span>
  );
}

/**
 * The ten named accents plus the pack's own (t32 V). Each swatch is filled with
 * the ACTIVE theme's shade of the accent, which is what picking it paints, so
 * the row changes with the theme. The page itself is the preview: a pick
 * applies at once through `data-accent`.
 */
function AccentPicker(props: { locked: boolean }): JSX.Element {
  const app = useApp();
  return (
    <ControlRow controlId="settings-accent" group stacked label={t('settings-accent')} note={<LockNote id="settings-accent-lock" locked={props.locked} />}>{() =>
      <div
        class={css.options}
        role="group"
        aria-labelledby="settings-accent"
        aria-describedby={props.locked ? 'settings-accent-lock' : undefined}
      >
        <button
          type="button"
          class={css.option}
          aria-pressed={app.accentId() === ''}
          disabled={props.locked}
          onClick={() => app.setAccentId('')}
        >
          {t(THEME_DEFAULT_ACCENT_LABEL_ID)}
        </button>
        <For each={ACCENT_LIST}>
          {(def) => {
            const shade = () => accentShade(app.theme(), def.id);
            return (
              <button
                type="button"
                class={picker.swatch}
                aria-label={t(def.labelId)}
                title={t(def.labelId)}
                aria-pressed={app.accentId() === def.id}
                disabled={props.locked}
                style={{ background: shade().accent, color: shade().accentText }}
                onClick={() => app.setAccentId(def.id)}
              >
                <Show when={app.accentId() === def.id}>
                  <span aria-hidden="true"><Icon name="check" /></span>
                </Show>
              </button>
            );
          }}
        </For>
      </div>
    }</ControlRow>
  );
}

/**
 * The unread-count badge colour (t40), chosen like the accent: the pack's own
 * signal colour, the accent, or one of the ten named accents in the ACTIVE
 * theme's shade. Each swatch shows a count in the ink the badge will use, so
 * the preview is the contrast the badge gets (4.5:1, from `accents.ts`).
 */
const DERIVED_BADGE_LABEL: Record<DerivedBadge, string> = {
  'accent-lighter': 'settings-badge-color-accent-lighter',
  'accent-darker': 'settings-badge-color-accent-darker',
};

function BadgeColorPicker(props: { locked: boolean }): JSX.Element {
  const app = useApp();
  const pick = (value: BadgeColor): void => app.setBadgeColor(value);
  return (
    <ControlRow controlId="settings-badge-color" group stacked label={t('settings-badge-color')} note={<LockNote id="settings-badge-color-lock" locked={props.locked} />}>{() =>
      <div
        class={css.options}
        role="group"
        aria-labelledby="settings-badge-color"
        aria-describedby={props.locked ? 'settings-badge-color-lock' : undefined}
      >
        <button type="button" class={css.option} aria-pressed={app.badgeColor() === 'default'} disabled={props.locked} onClick={() => pick('default')}>
          {t(THEME_DEFAULT_ACCENT_LABEL_ID)}
        </button>
        <button type="button" class={css.option} aria-pressed={app.badgeColor() === 'accent'} disabled={props.locked} onClick={() => pick('accent')}>
          {t('settings-badge-color-accent')}
        </button>
        <For each={DERIVED_BADGES}>
          {(id) => {
            // The live accent (custom, named or the theme's own) 0.2 OKLCH L
            // lighter or darker, exactly what the badges will paint (t85).
            const shade = () => derivedBadgeFor(app.theme(), app.accentId(), app.appearancePrefs().customAccent ?? '', id);
            const label = () => t(DERIVED_BADGE_LABEL[id]);
            return (
              <button
                type="button"
                class={picker.swatch}
                data-badge-option={id}
                aria-label={label()}
                title={label()}
                aria-pressed={app.badgeColor() === id}
                disabled={props.locked}
                style={{ background: shade()?.badge, color: shade()?.text }}
                onClick={() => pick(id)}
              >
                <span aria-hidden="true">
                  <Show when={app.badgeColor() === id} fallback="3">
                    <Icon name="check" />
                  </Show>
                </span>
              </button>
            );
          }}
        </For>
        <For each={ACCENT_LIST}>
          {(def) => {
            const shade = () => accentShade(app.theme(), def.id);
            return (
              <button
                type="button"
                class={picker.swatch}
                data-badge-option={def.id}
                aria-label={t('settings-badge-color-option', { color: t(def.labelId) })}
                title={t('settings-badge-color-option', { color: t(def.labelId) })}
                aria-pressed={app.badgeColor() === def.id}
                disabled={props.locked}
                style={{ background: shade().accent, color: shade().accentText }}
                onClick={() => pick(def.id)}
              >
                <span aria-hidden="true">
                  <Show when={app.badgeColor() === def.id} fallback="3">
                    <Icon name="check" />
                  </Show>
                </span>
              </button>
            );
          }}
        </For>
      </div>
    }</ControlRow>
  );
}

/**
 * Where the appearance is kept (SPEC §17.3). The sync is app-wide and idempotent
 * — this mount is a FALLBACK so the feature works even in a build that does not
 * start it at boot; when it is already running, `startAppearanceSync` returns the
 * running instance and nothing restarts.
 */
function AppearanceSyncStatus(): JSX.Element {
  const app = useApp();
  const [status, setStatus] = createSignal<SyncStatus>('idle');
  const [cleared, setCleared] = createSignal(false);

  const sync = startAppearanceSync(app);
  setStatus(sync.status());
  onCleanup(sync.subscribeStatus(setStatus));
  // Anything the user changed in this panel should not wait out the coalescing
  // window when they close it.
  onCleanup(() => void sync.flush());

  // The deployment default arrives with the load, which also moves the status —
  // reading `status()` first is what makes this re-render when it lands.
  const deploymentTheme = (): string | undefined => {
    status();
    const d = sync.deploymentDefault();
    return d !== null && d.theme !== '' ? d.theme : undefined;
  };

  return (
    <ControlRow controlId="appearance-sync" group label={t('appearance-sync')} help={t(SYNC_MESSAGES[status()])}
      note={<><Show when={deploymentTheme()}>
        {(theme) => <Hint>{t('appearance-sync-deployment', { theme: theme() })}</Hint>}
      </Show>
      <Show when={cleared()}>
        <p class={css.label} role="status">
          {t('appearance-sync-reset-done')}
        </p>
      </Show></>}>{() =>
      <div class={css.options} role="group" aria-labelledby="appearance-sync">
        <button
          type="button"
          class={css.option}
          onClick={() => {
            void sync.reset().then(() => setCleared(true));
          }}
        >
          {t('appearance-sync-reset')}
        </button>
      </div>
    }</ControlRow>
  );
}

// t13 (26.13, E9 mount): server-level METADATA, read-only. Builds the production
// ACL client (same-origin JMAP transport) once and renders the E8 view with no
// `mailboxId` (server-level scope). `canEdit` is omitted → read-only.
function ServerMetadataSection(props: { accountId: string }): JSX.Element {
  const client = createAclClient(props.accountId, createConfiguredClient().jmap);
  return <MetadataView client={client} />;
}

// The zero-access section. Its wasm-backed worker is spawned lazily on mount (and
// only where `Worker` exists — never under jsdom), so the appearance-only unit
// test and SSR are unaffected.
function ZeroAccessBlock(): JSX.Element {
  if (typeof Worker === 'undefined') return <></>;
  return <ZeroAccessSettings za={spawnZeroAccessWorker()} />;
}
