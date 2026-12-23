import { Show, createSignal, onCleanup, useContext, type JSX } from 'solid-js';
import type { PluginInfo } from '../../../state/slices/plugins.ts';
import { ShellContext } from '../shell/context.ts';
import { Icon } from '../shell/icons.tsx';
import { sectionPath } from '../shell/router.ts';
import { loadCatalog, t } from '../../../i18n';
import { Feedback, describeAdminError } from '../shell/Feedback.tsx';
import { adminRequest, AdminProblemError } from '../shell/adminApi.ts';
import * as ux from '../shell/ux.css.ts';

interface LoginResult {
  protocol: 'imap' | 'pop3' | 'ews' | 'jmap';
  authenticated: boolean;
  reason: string | null;
  latencyMs: number;
}

function feedback(result: LoginResult): string {
  const args = { protocol: result.protocol.toUpperCase(), ms: result.latencyMs };
  if (result.authenticated) return t('domain-login-test-success', args);
  switch (result.reason) {
    case 'auth-rejected': return t('domain-login-test-rejected', args);
    case 'certificate':
    case 'tls': return t('domain-login-test-tls', args);
    case 'timeout': return t('domain-login-test-timeout', args);
    case 'upstream-policy':
    case 'account-disabled': return t('domain-login-test-policy', args);
    case 'unsupported': return t('domain-login-test-unsupported', args);
    default: return t('domain-login-test-failed', args);
  }
}

function EwsPolicyActions(): JSX.Element {
  const shell = useContext(ShellContext);
  const canRead = () => shell?.can.can('plugins.read');
  const [bridge, setBridge] = createSignal<PluginInfo | null>();
  const request = new AbortController();
  onCleanup(() => request.abort());
  if (canRead()) {
    void adminRequest<{plugins: PluginInfo[]}>('/plugins', {signal: request.signal})
      .then(({data}) => {
        if (!request.signal.aborted && Array.isArray(data.plugins))
          setBridge(data.plugins.find(p => p.id === 'bridge-ews') ?? null);
      })
      .catch(() => { /* Keep the general policy links if the registry is unavailable. */ });
  }
  const missing = () => canRead() && bridge() === null;
  const register = () => missing() && shell?.can.can('plugins.write');
  const pluginPath = () => register()
    ? sectionPath('plugins', ['+register'], {component: 'bridge-ews'})
    : sectionPath('plugins', bridge() ? ['bridge-ews'] : []);
  const hint = () => {
    if (missing()) return t('domain-login-test-ews-missing');
    const plugin = bridge();
    if (canRead() && plugin && (!plugin.approved || !plugin.enabled ||
        !plugin.granted.includes('net') || !plugin.granted.includes('account-backend')))
      return t('domain-login-test-ews-grants');
    return t('domain-login-test-ews-review');
  };
  return <div class={ux.fieldBlock}>
    <p class={ux.fieldsetHelp}>{hint()}</p>
    <div class={ux.stateRow}>
      <Show when={canRead()}>
        <button type="button" class="btn btn--primary" onClick={() => void shell?.router.navigate(pluginPath())}>
          <Icon name="plugins" />{t(register() ? 'domain-login-test-ews-register' : 'domain-login-test-ews-policy')}
        </button>
      </Show>
      <Show when={!missing() && shell?.can.can('settings.read')}>
        <button type="button" class="btn" onClick={() => void shell?.router.navigate(sectionPath('features'))}>
          <Icon name="policy" />{t('domain-login-test-features')}
        </button>
      </Show>
      <Show when={!missing() && shell?.can.can('egress.read')}>
        <button type="button" class="btn" onClick={() => void shell?.router.navigate(sectionPath('egress'))}>
          <Icon name="egress" />{t('domain-login-test-egress')}
        </button>
      </Show>
    </div>
  </div>;
}

export function DomainLoginTest(props: { domain: string; disabled: boolean }): JSX.Element {
  void loadCatalog('admin-domains');
  const [address, setAddress] = createSignal('');
  const [hasPassword, setHasPassword] = createSignal(false);
  const [checking, setChecking] = createSignal(false);
  const [result, setResult] = createSignal<LoginResult>();
  const [error, setError] = createSignal<string | null>(null);
  let secret!: HTMLInputElement;
  let active: AbortController | undefined;
  onCleanup(() => { active?.abort(); if (secret) secret.value = ''; });

  async function check(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (props.disabled || checking() || !secret.value || !address().trim()) return;
    const request = new AbortController();
    active = request;
    const body = { domain: props.domain, address: address().trim(), password: secret.value };
    secret.value = '';
    setHasPassword(false);
    setError(null);
    setResult(undefined);
    setChecking(true);
    try {
      const attempt = adminRequest<LoginResult>('/diag/domain-login', {
        method: 'POST', body, signal: request.signal, idempotent: false,
      });
      body.password = '';
      const { data } = await attempt;
      if (!request.signal.aborted) setResult(data);
    } catch (problem) {
      if (request.signal.aborted) return;
      if (problem instanceof AdminProblemError && problem.field === '/address') setError(t('domain-login-test-address-invalid'));
      else if (problem instanceof AdminProblemError && problem.code === 'diagnosticUpstreamUnavailable') setError(t('domain-login-test-unavailable'));
      else setError(describeAdminError(problem));
    } finally {
      body.password = '';
      if (active === request && !request.signal.aborted) setChecking(false);
    }
  }

  return <details>
    <summary>{t('domain-login-test-title')}</summary>
    <form class={ux.fieldBlock} onSubmit={event => void check(event)} autocomplete="off">
      <p class={ux.fieldsetHelp}>{t('domain-login-test-help')}</p>
      <label class="field"><span>{t('domain-login-test-address')}</span>
        <input inputmode="email" placeholder={`mailbox@${props.domain}`} value={address()} maxLength={254} required
          disabled={props.disabled || checking()} autocomplete="off" spellcheck={false}
          onInput={event => setAddress(event.currentTarget.value)} />
      </label>
      <label class="field"><span>{t('domain-login-test-password')}</span>
        <input ref={secret} type="password" maxLength={4096} required autocomplete="off"
          disabled={props.disabled || checking()} onInput={event => setHasPassword(event.currentTarget.value !== '')} />
      </label>
      <div>
        <button type="submit" class="btn"
          disabled={props.disabled || checking() || !hasPassword() || !address().trim()}>
          {t(checking() ? 'domain-login-test-checking' : 'domain-login-test-run')}
        </button>
      </div>
      <Feedback kind="error" message={error()} />
      <Show when={result()} keyed>{report =>
        <>
          <Feedback kind={report.authenticated ? 'success' : 'error'} as="inline" message={feedback(report)} />
          <Show when={!report.authenticated && report.protocol === 'ews' && report.reason === 'upstream-policy'}>
            <EwsPolicyActions />
          </Show>
        </>
      }</Show>
    </form>
  </details>;
}
