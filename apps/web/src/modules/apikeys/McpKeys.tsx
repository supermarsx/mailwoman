// MCP-key management (SPEC §20.3, plan §2.4 / §3 e8). MCP keys ARE API keys (same
// scoping/expiry/rate-limit/audit) with per-tool grants (`mcp_tools`). This builds an
// MCP-scoped `ApiKeyScope`: each tool is individually grantable, and enabling the
// `mail.send` tool surfaces the SAFETY-CRITICAL `unattended_send` disclosure (default
// off → sends land in the Outbox for in-app confirmation; on → requires an admin
// countersign, see §2.4 / R4).

import { createSignal, Show, onCleanup, onMount, type JSX } from 'solid-js';
import { t, loadCatalog } from '../../i18n';
import { ApiKeyService, type Fetcher } from './service.ts';
import { createKeyExpiry, KeyExpiryField } from './KeyExpiryField.tsx';
import { readOnlyScope, toolScope, type ApiKeyScope, type MintedKey } from './types.ts';
import { toast } from '../../components/toast/index.ts';
import { Icon } from '../../components/Icon.tsx';
import { ToolPermissions } from './ToolPermissions.tsx';
import { useEditorGuard } from '../../screens/Settings/entityEditor.tsx';
import * as linked from '../../screens/Settings/linkedAccounts.css.ts';
import * as layout from '../../screens/Settings/editor.css.ts';
import * as css from './styles.css.ts';

export interface McpKeysProps {
  accountId: string;
  fetcher?: Fetcher;
  service?: ApiKeyService;
  onCreated?: () => void;
  onBack?: () => Promise<unknown>;
}

function withTool(scope: ApiKeyScope, toolId: string, on: boolean): ApiKeyScope {
  const set = new Set(scope.mcpTools);
  if (on) set.add(toolId);
  else set.delete(toolId);
  const mcpTools = [...set];
  const unattendedSend = mcpTools.some(id => id === 'mail.send' || id === 'outbox.release') && scope.unattendedSend;
  return { ...scope, ...toolScope(mcpTools), mcpTools, unattendedSend };
}

export function McpKeys(props: McpKeysProps): JSX.Element {
  let labelInput: HTMLInputElement | undefined;
  onMount(() => {
    void loadCatalog('apikeys');
    if (props.onBack) labelInput?.focus();
  });
  const service = props.service ?? new ApiKeyService(props.fetcher);
  const expiry = createKeyExpiry();
  const [label, setLabel] = createSignal('');

  let disposed = false;
  onCleanup(() => { disposed = true; setMinted(null); });
  async function copySecret(secret: string): Promise<void> {
    if (!navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(secret);
      if (!disposed) toast.success(t('apikeys-copied'));
    } catch {
      // Nothing was copied; the token stays on screen to copy by hand.
    }
  }

  const initial = { ...readOnlyScope(props.accountId), read: false, mail: false };
  const [scope, setScope] = createSignal<ApiKeyScope>(initial);
  const [minted, setMinted] = createSignal<MintedKey | null>(null);
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal('');
  const guard = useEditorGuard(
    () => busy() || !!minted() || !!label() || expiry.changed() || JSON.stringify(scope()) !== JSON.stringify(initial),
    busy,
  );
  const goBack = () => void guard.leave(async () => { await props.onBack?.(); });

  const sendGranted = (): boolean => scope().mcpTools.includes('mail.send');
  const releaseGranted = (): boolean => scope().mcpTools.includes('outbox.release');

  async function onCreate(): Promise<void> {
    if (busy() || minted()) return;
    setError('');
    if (label().trim() === '') {
      setError(t('apikeys-mcp-error-need-label'));
      return;
    }
    if (scope().mcpTools.length === 0) {
      setError(t('apikeys-mcp-error-need-tool'));
      return;
    }
    const expiresAt = expiry.expiresAt();
    if (expiresAt === undefined) return;
    setBusy(true);
    try {
      const key = await service.create({ label: label().trim(), accountId: props.accountId, scope: { ...scope(), expiresAt } });
      if (disposed) return;
      setMinted(key);
      setLabel('');
      setScope(initial);
      expiry.reset();
      props.onCreated?.();
    } catch (e) {
      if (!disposed && !expiry.showPolicyError(e)) toast.error(e instanceof Error ? e.message : t('apikeys-mcp-error-create'));
    } finally {
      if (!disposed) setBusy(false);
    }
  }

  return (
    <section class={css.section} aria-label={t('apikeys-mcp-create')}>
      <div class={linked.header}>
        <h2 class={css.heading}>{t('apikeys-mcp-create')}</h2>
        <Show when={props.onBack}>
          <button type="button" class={css.ghost} disabled={busy()} onClick={goBack}><Icon name="back" />{t('common-back')}</button>
        </Show>
      </div>
      <p class={css.prose}>{t('apikeys-mcp-intro')}</p>

      <Show when={minted()} fallback={
        <form class={layout.form} onSubmit={event => { event.preventDefault(); void onCreate(); }}>
          <fieldset class={layout.fields} disabled={busy()}>
            <label class={css.field}>
              <span class={css.subHeading}>{t('apikeys-label')}</span>
              <input
                ref={labelInput}
                class={`${css.input} ${layout.control}`}
                value={label()}
                placeholder={t('apikeys-mcp-label-placeholder')}
                aria-label={t('apikeys-mcp-label-aria')}
                onInput={(e) => setLabel(e.currentTarget.value)}
              />
            </label>

            <KeyExpiryField expiry={expiry} />

            <div class={css.field}>
              <span class={css.subHeading}>{t('apikeys-tools')}</span>
              <ToolPermissions mode="mcp" selected={scope().mcpTools} onChange={(id,on)=>setScope(withTool(scope(),id,on))} />
            </div>

            <Show when={sendGranted() || releaseGranted()}>
              <div class={css.field} data-testid="unattended-send-block">
                <Show when={sendGranted()}>
                  <p class={css.warn} data-testid="unattended-send-disclosure">
                    {t('apikeys-unattended-disclosure')}
                  </p>
                </Show>
                <Show when={releaseGranted()}>
                  <p class={css.warn}>{t('apikeys-release-disclosure')}</p>
                </Show>
                <label class={css.check}>
                  <input
                    class={css.checkbox}
                    type="checkbox"
                    checked={scope().unattendedSend}
                    required={releaseGranted()}
                    aria-label={t('apikeys-unattended-aria')}
                    onChange={(e) => setScope({ ...scope(), unattendedSend: e.currentTarget.checked })}
                  />
                  {t('apikeys-unattended-allow')}
                </label>
              </div>
            </Show>

            <Show when={error()}><p class={css.error} role="alert">{error()}</p></Show>
            <div class={css.row}>
              <button type="submit" class={css.button}><Icon name="key" />{t('apikeys-mcp-create')}</button>
              <Show when={props.onBack}>
                <button type="button" class={css.ghost} onClick={goBack}>{t('common-cancel')}</button>
              </Show>
            </div>
          </fieldset>
        </form>
      }>
        {(m) => (
          <div class={css.field} data-testid="minted-mcp-key">
            <p class={css.warn}>{t('apikeys-mcp-reveal-warning')}</p>
            <code class={css.token} data-testid="minted-mcp-token" tabindex="0">
              {m().displayToken}
            </code>
            <Show when={m().record.scope.unattendedSend}>
              <p class={css.prose}>{t('apikeys-unattended-pending')}</p>
            </Show>
            <div class={css.row}>
              <button
                type="button"
                class={css.ghost}
                aria-label={t('apikeys-copy-aria')}
                onClick={() => void copySecret(m().displayToken)}
              >
                <Icon name="copy" />{t('apikeys-copy')}
              </button>
              <button type="button" class={css.button} onClick={() => { setMinted(null); void props.onBack?.(); }}>
                <Icon name="check" />{t('apikeys-saved')}
              </button>
            </div>
          </div>
        )}
      </Show>

      {guard.dialog()}
    </section>
  );
}

export default McpKeys;

/** Exported for tests verifying the grant→verb/unattended coupling. */
export { withTool };
