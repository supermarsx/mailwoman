import { createEffect, createMemo, createSignal, For, onCleanup, onMount, Show, type JSX } from 'solid-js';
import { preferenceAccount, preferenceAccountIsCurrent } from '../api/accountPreferenceLifecycle.ts';
import { newIdempotencyKey } from '../api/recovery.ts';
import { TemplateBodyEditor } from '../components/compose/TemplateBodyEditor.tsx';
import { TEMPLATE_HEADERS, TEMPLATE_HEADER_LIMITS, TEMPLATE_TITLE_LIMIT, validResponseTemplates, type ResponseTemplate } from '../components/compose/responseTemplateModel.ts';
import { createConfirm } from '../components/confirm.tsx';
import { Icon } from '../components/Icon.tsx';
import { toast } from '../components/toast/index.ts';
import { loadCatalog, t } from '../i18n';
import { usePersonalTemplates } from './Settings/personalTemplates.ts';
import * as css from '../components/compose/responseTemplates.css.ts';
import * as table from './Settings/managementTable.css.ts';

export default function TemplateDraftPane(props: {
  onClose: () => void;
  onTitleChange: (title: string) => void;
  registerBeforeClose: (handler: (discard?: boolean) => Promise<boolean>, dirty: () => boolean) => void;
}): JSX.Element {
  void loadCatalog('response-templates');
  const owner = preferenceAccount();
  const initial: ResponseTemplate = { id: newIdempotencyKey(), title: '', body: '' };
  const [draft, setDraft] = createSignal<ResponseTemplate>(initial);
  const [committed, setCommitted] = createSignal(false);
  const [saving, setSaving] = createSignal(false);
  const [saveError, setSaveError] = createSignal('');
  const templates = usePersonalTemplates();
  const confirm = createConfirm();
  let titleInput: HTMLInputElement | undefined;
  let live = true;
  onCleanup(() => { live = false; });
  onMount(() => titleInput?.focus());
  const current = () => live && owner !== null && preferenceAccountIsCurrent(owner);
  const dirty = () => !committed() && Boolean(draft().title || draft().body || draft().html || TEMPLATE_HEADERS.some(field => draft()[field]));
  const disabled = () => !current() || templates.disabled();
  const nextLibrary = createMemo(() => [...templates.personal.value().filter(row => row.id !== initial.id), draft()]);
  const valid = createMemo(() => validResponseTemplates(nextLibrary()));

  props.registerBeforeClose(async (discard) => !saving() && (discard === true || !dirty() || confirm.ask({
    title: t('response-templates-discard'),
    confirmLabel: t('response-templates-discard-button'),
  })), dirty);
  createEffect(() => props.onTitleChange(draft().title.trim()));

  function update(patch: Partial<ResponseTemplate>): void {
    if (disabled() || saving()) return;
    setDraft(row => ({ ...row, ...patch }));
    setSaveError('');
  }

  async function save(): Promise<void> {
    if (disabled() || saving() || committed() || !valid()) return;
    setSaving(true);
    try {
      const saved = await templates.save(nextLibrary());
      if (!current()) return;
      if (saved) {
        setCommitted(true);
        toast.success(t('response-templates-saved'));
      } else setSaveError(templates.personal.error());
    } finally { setSaving(false); }
    if (current() && committed()) props.onClose();
  }

  return (
    <main class={`module-pane ${css.draftPane}`} data-surface="template-editor" aria-label={t('response-templates-untitled')}>
      <header class={css.draftHeader}>
        <button type="button" class="btn btn--primary" disabled={disabled() || !valid() || committed()} onClick={() => void save()}>
          <Icon name="file" />{t(saving() ? 'response-templates-saving' : 'response-templates-save-one')}
        </button>
        <button type="button" class="btn btn--ghost" disabled={saving()} onClick={props.onClose}>{t('common-cancel')}</button>
      </header>
      <div class={css.draftContent}>
        <label class={css.field}>{t('response-templates-name')}
          <input ref={titleInput} class={css.control} value={draft().title} disabled={disabled()} maxLength={TEMPLATE_TITLE_LIMIT}
            onInput={event => update({ title: event.currentTarget.value })} />
        </label>
        <div class={table.headerFields}>
          <For each={TEMPLATE_HEADERS}>{field => (
            <label class={css.field}>{t(`response-templates-header-${field}`)}
              <input class={css.control} value={draft()[field] ?? ''} disabled={disabled()} maxLength={TEMPLATE_HEADER_LIMITS[field]}
                onInput={event => update({ [field]: event.currentTarget.value })} />
            </label>
          )}</For>
        </div>
        <div class={css.draftEditorArea} inert={disabled()}>
          <TemplateBodyEditor compactRibbon id={`template-${initial.id}`} label={t('response-templates-body')}
            text={draft().body} html={draft().html ?? ''} onChange={(body, html) => update({ body, html })} />
        </div>
        <Show when={saveError()}>{message => <p role="alert">{message()}</p>}</Show>
      </div>
      <confirm.Dialog />
    </main>
  );
}
