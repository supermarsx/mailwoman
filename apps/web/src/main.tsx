import {ThemedSelects} from './components/ThemedSelects.tsx';
import { Dynamic, render } from 'solid-js/web';
import { App } from './App.tsx';
import {installPublicPolicyThemeBridge} from './theme/publicPolicyTheme.ts';
import { consentLayer, tooltipLayer } from './components/lazyLayers.ts';
import { bootConsent } from './cookies/runtime.ts';
import { LocaleProvider } from './i18n/index.ts';
import { installTrustedTypesPolicy } from './security/trustedTypes.ts';
import { installBundleRecovery } from './sw/bundleRecovery.ts';
import { installClientErrors } from './observability/clientErrors.ts';
import { installRateLimitNotice } from './state/rateLimitNotice.ts';
import { startBootstrap } from './api/http.ts';
import { bootLocale } from './screens/Settings/language.ts';
import './styles/app.css';
// After app.css: one size and accent for every checkbox and radio (t32-h12).
import './styles/checks.css.ts';
import './styles/controls.css.ts';
import './styles/scrollbars.css.ts';
import './styles/motion.css.ts';
import {nativeBackgroundStartup,startNativeBackgroundOnStartup} from './offline/nativeBackgroundStartup.ts';

// Trusted Types default policy (SPEC §7.4, 26.17; script-URL half added in 26.20
// t24-e13). MUST run before `render()` — Solid's first `template().innerHTML` boot
// write goes through it — and before any worker is constructed. The policy and the
// reasoning for how narrow it is live in `security/trustedTypes.ts`.
installTrustedTypesPolicy();
// t102: a tab left open across a deploy reloads into the new build when one of
// its old chunks cannot be loaded (guarded against loops and unsaved work).
installBundleRecovery();
// Errors that reach no boundary (window.onerror, rejections, CSP) are reported to
// the server's observability, scrubbed (docs/admin/observability.md).
installClientErrors();
// t52w: the load-time reads in one request; the first GET of each listed route is answered from it (api/bootstrap.ts).
if(!nativeBackgroundStartup())startBootstrap();
const stopPolicyTheme=nativeBackgroundStartup()?()=>undefined:installPublicPolicyThemeBridge();
import.meta.hot?.dispose(stopPolicyTheme);
// Test builds only (VITE_MW_E2E_HOOKS=1): window.__mwThrow, a deliberate error through a real boundary.
if (import.meta.env['VITE_MW_E2E_HOOKS'] === '1') void import('./observability/e2eHook.tsx').then(m => m.installE2eErrorHook());

const root = document.getElementById('root');
if (root === null) {
  throw new Error('#root element not found');
}

// Cookie consent: load the configuration and apply the stored decision (block and
// purge) as early as the server answers; the control itself is `ConsentLayer`.
if(!nativeBackgroundStartup())void bootConsent();

// One quiet toast when the server stays busy past the client's retries (`api/rateAware.ts`).
installRateLimitNotice();

// LocaleProvider (i18n foundation, plan §6 e0): negotiates the active locale,
// loads the critical `en` catalog, drives `<html lang/dir>` + reduced-motion.
// Wraps the whole tree so `t()` is reactive everywhere. The language chosen in
// Settings (`ui.language`, kept in localStorage `mw.locale`) wins over the
// browser's languages from the first paint, before sign-in.
const startLocale = bootLocale();
if(nativeBackgroundStartup())void startNativeBackgroundOnStartup().catch(()=>undefined);
else render(
  () => (
    <LocaleProvider {...(startLocale !== null ? { locale: startLocale } : {})}>
      <App />
      <ThemedSelects/>
      <Dynamic component={tooltipLayer()} />
      <Dynamic component={consentLayer()} />
    </LocaleProvider>
  ),
  root,
);
