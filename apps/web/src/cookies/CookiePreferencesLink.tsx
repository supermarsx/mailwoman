// A link that reopens the cookie preferences dialog (Settings, sign-in page, footer).
// Its own module, apart from ConsentLayer.tsx, so the sign-in screen does not load
// the consent layer, which loads after the first paint (main.tsx, t138).
import { Show, createSignal, onMount, type JSX } from 'solid-js';
import { loadCatalog, t } from '../i18n';
import * as css from './consent.css.ts';
import { bootConsent, consentConfig, openCookiePreferences } from './runtime.ts';

/** A link that reopens the preferences dialog (Settings, sign-in page, footer). */
export function CookiePreferencesLink(props: { class?: string }): JSX.Element {
  const [shown, setShown] = createSignal(false);
  onMount(() => { void loadCatalog('cookies'); void bootConsent().then(() => setShown(consentConfig()?.enabled === true)); });
  return (
    <Show when={shown() || consentConfig()?.enabled === true}>
      <button type="button" class={props.class ?? `${css.quiet} ${css.quietFocus}`} data-testid="cookie-preferences-link" onClick={() => openCookiePreferences()}>
        {t('cookies-preferences-link')}
      </button>
    </Show>
  );
}
