import { createEffect, createMemo, createResource, createSignal, createUniqueId, For, onCleanup, Show, type JSX } from 'solid-js';
import { SENDER_RULE_FIELDS, previewSenderPolicy, readSenderPolicy, saveSenderPolicy, senderRules, type SenderRuleField, type SenderRules } from '../../../api/admin/senderRestrictions.ts';
import { resourceValue } from '../../../components/resourceValue.ts';
import { InlineLoading } from '../../../components/InlineLoading.tsx';
import { loadCatalog, t } from '../../../i18n';
import { ConfirmDialog } from '../shell/ConfirmDialog.tsx';
import { describeAdminError, Feedback } from '../shell/Feedback.tsx';
import { AdminProblemError } from '../shell/adminApi.ts';
import * as css from '../admin.css.ts';
import * as ux from '../shell/ux.css.ts';
import * as layout from './userDetail.css.ts';

const modes = ['inherit', 'upstream', 'restrict'] as const;
type Mode = typeof modes[number];
type Lists = Record<SenderRuleField, string>;
type Draft = { mode: Mode; lists: Lists };
const emptyLists = (): Lists => ({addresses: '', domains: '', patterns: ''});
const ruleFields = {
  addresses: ['admin-senders-addresses', 'admin-senders-address-help'],
  domains: ['admin-senders-domains', 'admin-senders-domain-help'],
  patterns: ['admin-senders-patterns', 'admin-senders-pattern-help'],
} as const;
const modeLabels = {
  inherit: 'admin-senders-mode-inherit',
  upstream: 'admin-senders-mode-upstream',
  restrict: 'admin-senders-mode-restrict',
} as const;
const sourceLabels: Readonly<Record<string, string>> = {
  default: 'admin-senders-source-default', global: 'admin-senders-source-global',
  domain: 'admin-senders-source-domain', admin_user: 'admin-senders-source-admin-user',
};
const templates = ['address', 'domain', 'plus'] as const;
type Template = typeof templates[number];
const templateLabels = {
  address: 'admin-senders-builder-address',
  domain: 'admin-senders-builder-domain',
  plus: 'admin-senders-builder-plus',
} as const;
const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const unavailablePolicy = (error: unknown) => error instanceof AdminProblemError &&
  error.code === 'senderPolicyNeedsNativeAccount';
function detail(error: unknown): string {
  if (unavailablePolicy(error)) return t('admin-senders-native-required');
  if (error instanceof AdminProblemError && error.field === '/sender') return t('admin-senders-candidate-invalid');
  return describeAdminError(error);
}

function splitList(value: string): string[] {
  return [...new Set(value.split(/\r?\n/).map(entry => entry.trim()).filter(Boolean))];
}

function collect(lists: Lists): SenderRules {
  const rules: SenderRules = {};
  for (const field of SENDER_RULE_FIELDS) {
    const entries = splitList(lists[field]);
    if (entries.length) rules[field] = entries;
  }
  return rules;
}

export function UserSenderRestrictions(props: { accountId: string; label: string }): JSX.Element {
  void loadCatalog('admin-users');
  const [policy, { refetch }] = createResource(() => props.accountId, readSenderPolicy);
  const loaded = () => resourceValue(policy);
  const effective = () => loaded()?.effective;
  const effectiveRules = () => senderRules(effective()?.value);
  const stored = createMemo<Draft>(() => {
    const own = loaded()?.value;
    const rules = senderRules(own?.value);
    const lists = emptyLists();
    for (const field of SENDER_RULE_FIELDS) lists[field] = (rules[field] ?? []).join('\n');
    return { mode: !own ? 'inherit' : Object.keys(rules).length ? 'restrict' : 'upstream', lists };
  });
  const [edited, setEdited] = createSignal<Draft>();
  const draft = () => edited() ?? stored();
  const rules = createMemo(() => collect(draft().lists));
  const [error, setError] = createSignal<string | null>(null);
  const [done, setDone] = createSignal<string | null>(null);
  const [pending, setPending] = createSignal<{accountId: string; value: SenderRules | null; etag: string | null}>();
  const [template, setTemplate] = createSignal<Template>('address');
  const [templateValue, setTemplateValue] = createSignal('');
  const [builderError, setBuilderError] = createSignal<string | null>(null);
  const [candidate, setCandidate] = createSignal('');
  const [preview, setPreview] = createSignal<{ matches: boolean } | { error: string }>();
  const [evaluating, setEvaluating] = createSignal(false);
  const prefix = createUniqueId();
  const locked = () => effective()?.locked === true;
  const disabled = () => !loaded() || policy.loading || locked() || pending() !== undefined;
  const mailboxAddress = () => props.label.includes('@') && !/\s/.test(props.label) ? props.label : '';
  const dirty = () => draft().mode !== stored().mode ||
    (draft().mode === 'restrict' && JSON.stringify(rules()) !== JSON.stringify(collect(stored().lists)));

  function choose(mode: Mode): void {
    let lists = draft().lists;
    if (mode === 'restrict' && draft().mode === 'inherit' && Object.keys(rules()).length === 0) {
      const inherited = effectiveRules();
      lists = {
        addresses: (inherited.addresses ?? []).join('\n'),
        domains: (inherited.domains ?? []).join('\n'),
        patterns: (inherited.patterns ?? []).join('\n'),
      };
    }
    setDone(null);
    setError(null);
    setEdited({ mode, lists });
  }

  function edit(field: SenderRuleField, value: string): void {
    setDone(null);
    setError(null);
    setEdited({ ...draft(), lists: { ...draft().lists, [field]: value } });
  }

  function addRule(kind: Template, value: string): boolean {
    const at = value.lastIndexOf('@');
    const address = at > 0 && at < value.length - 1 && value.indexOf('@') === at;
    if (!value || /\s/.test(value) || (kind === 'domain' ? /[@*]/.test(value) : !address)) {
      setBuilderError(t(kind === 'domain' ? 'admin-senders-builder-domain-invalid' : 'admin-senders-candidate-invalid'));
      return false;
    }
    const field = kind === 'domain' ? 'domains' : kind === 'address' ? 'addresses' : 'patterns';
    const rule = kind === 'plus'
      ? `${escapeRegex(value.slice(0, at))}\\+[^@\\s]+@${escapeRegex(value.slice(at + 1))}`
      : value;
    edit(field, [...new Set([...splitList(draft().lists[field]), rule])].join('\n'));
    setBuilderError(null);
    return true;
  }

  function addTemplate(): void {
    if (addRule(template(), templateValue().trim())) setTemplateValue('');
  }

  createEffect(() => {
    const accountId = props.accountId, value = candidate().trim(), proposed = rules();
    setPreview(undefined);
    setEvaluating(false);
    if (draft().mode !== 'restrict' || !value || !Object.keys(proposed).length || locked()) return;
    const abort = new AbortController();
    const timer = setTimeout(() => {
      setEvaluating(true);
      void previewSenderPolicy(accountId, value, proposed, abort.signal).then(matches => {
        if (!abort.signal.aborted) setPreview({ matches });
      }, error => {
        if (!abort.signal.aborted) setPreview({ error: detail(error) });
      }).finally(() => {
        if (!abort.signal.aborted) setEvaluating(false);
      });
    }, 250);
    onCleanup(() => { clearTimeout(timer); abort.abort(); });
  });

  function review(event: SubmitEvent): void {
    event.preventDefault();
    const row = loaded();
    if (!row || disabled() || !dirty()) return;
    const mode = draft().mode;
    const selected = mode === 'restrict' ? rules() : mode === 'upstream' ? {} : null;
    if (mode === 'restrict' && Object.keys(selected ?? {}).length === 0) {
      setError(t('admin-senders-empty'));
      return;
    }
    if (selected && Object.values(selected).some(list => list.length > 64)) {
      setError(t('admin-senders-too-many'));
      return;
    }
    setPending({ accountId: props.accountId, value: selected, etag: row.etag });
  }

  async function save(): Promise<void> {
    const request = pending();
    if (!request || request.accountId !== props.accountId) return;
    await saveSenderPolicy(request.accountId, request.value, request.etag);
    setPending(undefined);
    setEdited(undefined);
    setDone(t('admin-senders-saved'));
    void refetch();
  }

  return <section class={css.card} aria-labelledby={`${prefix}-title`}>
    <h3 id={`${prefix}-title`}>{t('admin-user-tab-senders')}</h3>
    <p class={css.note}>{t('admin-senders-help')}</p>
    <Show when={policy.loading && !loaded()}><InlineLoading /></Show>
    <Feedback kind="info" message={unavailablePolicy(policy.error) ? detail(policy.error) : null} />
    <Show when={policy.error && !unavailablePolicy(policy.error)}>
      <Feedback kind="error" message={detail(policy.error)} />
      <button type="button" class="btn btn--ghost" onClick={() => void refetch()}>{t('common-retry')}</button>
    </Show>
    <Show when={effective()}>{applied => <>
      <div class={ux.fieldBlock}>
        <p><strong>{t('admin-senders-effective')}</strong> {t(sourceLabels[applied().source] ?? 'admin-senders-source-managed')}</p>
        <Show when={Object.keys(effectiveRules()).length > 0} fallback={<p class={css.note}>{t('admin-senders-effective-upstream')}</p>}>
          <dl class={layout.facts}>
            <For each={SENDER_RULE_FIELDS}>{field => <Show when={effectiveRules()[field]?.length}>
              <dt>{t(ruleFields[field][0])}</dt><dd class={layout.senderRuleValues}>
                <For each={effectiveRules()[field]}>{rule => <code dir="ltr">{rule}</code>}</For>
              </dd>
            </Show>}</For>
          </dl>
        </Show>
        <Feedback kind="info" message={locked() ? t('admin-senders-locked') : null} />
      </div>
      <form class={ux.fieldBlock} onSubmit={review}>
        <label class="field"><span>{t('admin-senders-mode')}</span>
          <select value={draft().mode} disabled={disabled()} onChange={event => choose(event.currentTarget.value as Mode)}>
            <For each={modes}>{mode => <option value={mode}>{t(modeLabels[mode])}</option>}</For>
          </select>
        </label>
        <Show when={draft().mode === 'restrict'}>
          <div class={layout.senderRuleGrid}>
            <For each={SENDER_RULE_FIELDS}>{field => <div>
              <label class="field" for={`${prefix}-${field}`}><span>{t(ruleFields[field][0])}</span></label>
              <textarea id={`${prefix}-${field}`} class={ux.control} rows={4} dir="ltr" spellcheck={false}
                aria-describedby={`${prefix}-${field}-help`} value={draft().lists[field]} disabled={disabled()}
                onInput={event => edit(field, event.currentTarget.value)} />
              <p class={css.note} id={`${prefix}-${field}-help`}>{t(ruleFields[field][1])}</p>
            </div>}</For>
          </div>
          <fieldset class={ux.fieldset} disabled={disabled()}>
            <legend class={ux.legend}>{t('admin-senders-builder')}</legend>
            <Show when={mailboxAddress()}>{mailbox => <div class={layout.senderRuleActions}>
              <button type="button" class="btn btn--ghost" onClick={() => addRule('address', mailbox())}>{t('admin-senders-preset-mailbox')}</button>
              <button type="button" class="btn btn--ghost" onClick={() => addRule('domain', mailbox().split('@').at(-1) ?? '')}>{t('admin-senders-preset-domain')}</button>
              <button type="button" class="btn btn--ghost" onClick={() => addRule('plus', mailbox())}>{t('admin-senders-preset-plus')}</button>
            </div>}</Show>
            <div class={layout.senderRuleGrid}>
              <label class="field"><span>{t('admin-senders-builder-template')}</span>
                <select value={template()} onChange={event => { setTemplate(event.currentTarget.value as Template); setBuilderError(null); }}>
                  <For each={templates}>{kind => <option value={kind}>{t(templateLabels[kind])}</option>}</For>
                </select>
              </label>
              <label class="field"><span>{t(template() === 'domain' ? 'admin-senders-builder-domain' : 'admin-senders-builder-value')}</span>
                <input dir="ltr" maxLength={254} value={templateValue()} onInput={event => setTemplateValue(event.currentTarget.value)} />
              </label>
              <div class={layout.senderRuleActions}>
                <button type="button" class="btn btn--ghost" onClick={addTemplate} disabled={!templateValue().trim()}>{t('admin-senders-builder-add')}</button>
              </div>
            </div>
            <Feedback kind="error" message={builderError()} />
          </fieldset>
          <fieldset class={ux.fieldset} disabled={disabled()}>
            <legend class={ux.legend}>{t('admin-senders-test')}</legend>
            <label class="field"><span>{t('admin-senders-test-address')}</span>
              <input dir="ltr" maxLength={254} autocomplete="off" spellcheck={false}
                value={candidate()} onInput={event => setCandidate(event.currentTarget.value)} />
            </label>
            <p class={css.note}>{t('admin-senders-test-help')}</p>
            <div aria-live="polite">
              <Show when={evaluating()}><p>{t('admin-senders-testing')}</p></Show>
              <Show when={preview()} keyed>{result => <p>{'matches' in result
                ? t(result.matches ? 'admin-senders-test-pass' : 'admin-senders-test-fail')
                : result.error}</p>}</Show>
            </div>
          </fieldset>
        </Show>
        <Feedback kind="error" message={error()} />
        <Feedback kind="success" message={done()} />
        <div class={layout.senderRuleActions}>
          <button type="submit" class="btn" disabled={disabled() || !dirty()}>{t('admin-senders-review')}</button>
          <button type="button" class="btn btn--ghost" disabled={disabled() || !dirty()}
            onClick={() => { setEdited(undefined); setError(null); }}>{t('admin-senders-reset')}</button>
        </div>
      </form>
    </>}</Show>
    <ConfirmDialog open={pending() !== undefined} title={t('admin-senders-confirm', { account: props.label })}
      body={t('admin-senders-confirm-help')} confirmLabel={t('common-save')} danger={false}
      describeError={detail} onConfirm={save} onCancel={() => setPending(undefined)} />
  </section>;
}
