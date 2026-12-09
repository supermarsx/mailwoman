import { createSignal, createUniqueId, Show, type JSX } from 'solid-js';
import { settings, settingsConfirmed, type SettingEntry } from '../../api/settings.ts';
import { t } from '../../i18n';
import { KeyExpiryPolicyError } from './service.ts';
import * as css from './styles.css.ts';

const RECOMMENDED_DAYS = 90;
const DAY_MS = 86_400_000;
const MAX_LIFETIME_SETTING = 'security.apiKeys.maxLifetimeDays';

export function createKeyExpiry() {
  const [enteredDays, setEnteredDays] = createSignal<string>();
  const [noExpiry, setNoExpiry] = createSignal(false);
  const [reportedMax, setReportedMax] = createSignal<{ days: number; previous: SettingEntry | undefined }>();
  const [error, setError] = createSignal('');
  const maxDays = (): number | undefined => {
    const entry = settings()[MAX_LIFETIME_SETTING];
    const reported = reportedMax();
    if (reported && entry === reported.previous) return reported.days;
    if (!settingsConfirmed()) return undefined;
    const cap = entry?.value;
    return typeof cap === 'number' && Number.isSafeInteger(cap) && cap >= 0 ? cap : 0;
  };
  const days = (): string => enteredDays() ?? String(Math.min(RECOMMENDED_DAYS, maxDays() || RECOMMENDED_DAYS));
  const allowsNoExpiry = (): boolean => maxDays() === 0;
  const never = (): boolean => allowsNoExpiry() && noExpiry();

  function expiresAt(): string | null | undefined {
    if (never()) return null;
    const value = Number(days());
    const expiry = new Date(Date.now() + value * DAY_MS);
    if (!/^\d+$/.test(days()) || !Number.isSafeInteger(value) || value < 1 || !(expiry.getUTCFullYear() <= 9999)) {
      setError(t('apikeys-expiry-invalid'));
      return;
    }
    const cap = maxDays();
    if (cap && value > cap) {
      setError(t('apikeys-expiry-too-long', { days: cap }));
      return;
    }
    return expiry.toISOString();
  }

  return {
    days, never, allowsNoExpiry, maxDays, expiresAt, error,
    changed: () => enteredDays() !== undefined || noExpiry(),
    setDays(value: string) { setEnteredDays(value); setError(''); },
    setNever(value: boolean) { setNoExpiry(value); setError(''); },
    reset() { setEnteredDays(undefined); setNoExpiry(false); setError(''); },
    showPolicyError(cause: unknown): boolean {
      if (!(cause instanceof KeyExpiryPolicyError)) return false;
      if (cause.maxLifetimeDays !== undefined) {
        setReportedMax({ days: cause.maxLifetimeDays, previous: settings()[MAX_LIFETIME_SETTING] });
      }
      if (cause.code === 'apiKeyExpiryRequired') setNoExpiry(false);
      const cap = maxDays();
      setError(cap && cause.code !== 'apiKeyExpiryInvalid'
        ? t('apikeys-expiry-too-long', { days: cap })
        : t('apikeys-expiry-invalid'));
      return true;
    },
  };
}

export function KeyExpiryField(props: { expiry: ReturnType<typeof createKeyExpiry>; disabled?: boolean }): JSX.Element {
  const description = createUniqueId();
  const errorId = createUniqueId();
  return (
    <div class={css.field}>
      <label class={css.field}>
        <span class={css.meta}>{t('apikeys-expiry')}</span>
        <input
          class={css.input}
          inputmode="numeric"
          value={props.expiry.never() ? '' : props.expiry.days()}
          disabled={props.disabled || props.expiry.never()}
          aria-invalid={!!props.expiry.error()}
          aria-describedby={props.expiry.error() ? `${description} ${errorId}` : description}
          onInput={event => props.expiry.setDays(event.currentTarget.value)}
        />
      </label>
      <p class={`${css.prose} ${css.meta}`} id={description}>
        <Show when={props.expiry.maxDays()} fallback={t('apikeys-expiry-recommended')}>
          {cap => t('apikeys-expiry-policy', { days: cap() })}
        </Show>
      </p>
      <Show when={props.expiry.allowsNoExpiry()}>
        <label class={css.check}>
          <input class={css.checkbox} type="checkbox" checked={props.expiry.never()} disabled={props.disabled}
            onChange={event => props.expiry.setNever(event.currentTarget.checked)} />
          {t('apikeys-expiry-never')}
        </label>
      </Show>
      <Show when={props.expiry.error()}>
        <p class={css.error} id={errorId} role="alert">{props.expiry.error()}</p>
      </Show>
    </div>
  );
}
