import {EditorCounts} from '../../components/compose/EditorCounts.tsx';
import { preferenceAccount, preferenceAccountIsCurrent } from '../../api/accountPreferenceLifecycle.ts';
import { createMemo, createSignal, Index, lazy, Match, onCleanup, Show, Suspense, Switch, type JSX } from 'solid-js';
import type { Signature } from './types.ts';
import { SettingsError, type SettingsService } from './service.ts';
import { isTransientFailure, showFailure } from '../../components/recoverableAction.ts';
import { t, isolate } from '../../i18n';
import { toast } from '../../components/toast/index.ts';
import { createConfirm } from '../../components/confirm.tsx';
import { useEditorGuard } from './entityEditor.tsx';
import { escapeHtml } from '../../viewers/sandbox.ts';
import { BodyModeGroup, EditorRibbon, createEditorRibbon, type BodyMode, type EditorTab } from '../../components/compose/EditorRibbon.tsx';
import type { RichTextApi } from '../../components/compose/RichTextEditor.tsx';
import { cleanEmbeddedImageFilename, EMBEDDED_IMAGE_FILENAME_LIMIT, embeddedImageNames, renameEmbeddedImage } from '../../components/compose/inlineImages.ts';
import * as css from './styles.css.ts';
import * as layout from './editor.css.ts';
import * as sig from './signatureEditor.css.ts';

// The signature editor (t49) is the composer's editor: the same `RichTextEditor`
// and HTML source editor, under the same `EditorRibbon`, with the groups that
// apply to a signature (no recipients, attachments, security or delivery).
// Formatting, clipboard, find/replace, view and insertion stay shared. Images
// are embedded in the HTML (a signature has no uploads); the composer turns
// them into inline images of each message.
const RichEditor = lazy(() => import('../../components/compose/RichTextEditor.tsx'));
const SourceEditor = lazy(() => import('../../components/compose/HtmlSourceEditor.tsx'));
const plainToHtml = (text: string): string => `<p>${escapeHtml(text).replace(/\n/g, '<br>')}</p>`;
const NO_OWNED: ReadonlySet<string> = new Set();
/** The server's limit on a signature's HTML (`prefs_routes.rs`), in UTF-8 bytes. */
export const SIGNATURE_HTML_MAX = 2 * 1024 * 1024;
const utf8 = (value: string): number => new TextEncoder().encode(value).length;

export function SignatureEditor(props: { initial?: Signature; seed?: Signature; reservedNames?:readonly string[]; service: SettingsService; onSaved: () => void | Promise<void>; onCancel: () => void | Promise<void> }): JSX.Element {
  const owner = preferenceAccount();
  let disposed = false;
  onCleanup(() => {
    disposed = true;
  });
  const current = (): boolean => !disposed && (owner === null || preferenceAccountIsCurrent(owner));
  const start=props.initial??props.seed;
  const [draft, setDraft] = createSignal<Signature>(structuredClone(start ?? { name: '', body: '', isDefault: false }));
  const [mode, setMode] = createSignal<BodyMode>(start?.format ?? (start === undefined ? 'html' : start.html ? 'html' : 'plain'));
  const plain = (): string => draft().text ?? draft().body;
  /** What a save sends: the HTML only while the format is not plain. Dirty = this differs from the last save. */
  const payload = (): Signature => ({ ...draft(), format: mode(), name: draft().name.trim(), body: plain(), text: plain(), html: mode() === 'plain' ? null : (draft().html ?? '') });
  const snapshot = (): string => JSON.stringify(payload());
  const [baseline, setBaseline] = createSignal(snapshot());
  const [busy, setBusy] = createSignal(false);
  const [fieldError, setFieldError] = createSignal('');
  const [imageError, setImageError] = createSignal('');
  const removal = createConfirm();
  const guard = useEditorGuard(() => snapshot() !== baseline(), busy);
  const ribbon = createEditorRibbon();
  const [editorApi, setEditorApi] = createSignal<RichTextApi | null>(null);
  const images = createMemo(() => mode() === 'plain' ? [] : embeddedImageNames(draft().html ?? ''));
  let pendingImageEdit: Promise<void> | undefined;
  // The editor reports its first serialisation as it mounts. That is the stored
  // HTML read through the editor's schema, not an edit, so while nothing has
  // been changed it moves the baseline with it (opening is never "unsaved").
  let settling = true;

  async function changeMode(next: BodyMode): Promise<void> {
    if (busy() || next === mode()) return;
    const editor = editorApi();
    settling = false;
    if (editor?.whenReady || pendingImageEdit) {
      setBusy(true);
      try { await pendingImageEdit; await editor?.whenReady?.(); }
      catch { if (current()) toast.error(t('settings-sig-error-generic')); return; }
      finally { setBusy(false); }
      if (!current() || editorApi() !== editor) return;
    }
    if (next !== 'rich' && ribbon.tab() === 'table') ribbon.setTab('format');
    if (mode() === 'plain') setDraft((value) => ({ ...value, html: value.html ?? plainToHtml(plain()) }));
    setEditorApi(null);
    // The chosen authoring format is saved; changing it is an explicit edit.
    settling = false;
    setMode(next);
  }
  function settle(): void {
    if (settling) setBaseline(snapshot());
  }
  /** The rich editor and the source editor both report HTML and its plain projection.
   *  The source editor's typed source is what is stored (sanitised by the server). */
  function changeHtml(html: string, text: string, source?: string): void {
    setDraft((value) => ({ ...value, html: source ?? html, ...(!value.textEdited ? { text, body: text } : {}) }));
    settle();
  }
  function ready(api: RichTextApi): void {
    setEditorApi(api);
    if (api.whenReady) void api.whenReady().then(() => { settling = false; }, () => { settling = false; });
    else settling = false;
  }
  function changePlain(value: string): void {
    settling = false;
    setDraft((cur) => ({ ...cur, body: value, text: value, textEdited: true }));
  }

  function changeImageName(index: number, src: string, value: string): void {
    const editor = editorApi();
    if (!editor || busy()) return;
    settling = false;
    const task = (pendingImageEdit ?? Promise.resolve()).then(async () => {
      await editor.whenReady?.();
      if (!current() || editorApi() !== editor) return;
      const html = draft().html ?? '';
      const renamed = renameEmbeddedImage(html, index, src, value);
      if (renamed === html) return;
      if (editor.replaceHtml) editor.replaceHtml(renamed, true, false);
      else editor.setHtml(renamed);
      await editor.whenReady?.();
    }).catch(() => {
      if (current()) setImageError(t('settings-sig-error-generic'));
    });
    pendingImageEdit = task;
    void task.then(() => {
      if (pendingImageEdit === task) pendingImageEdit = undefined;
    });
  }

  async function save(): Promise<void> {
    if (busy()) return;
    if (!current()) {
      setFieldError(t('settings-sig-account-changed'));
      return;
    }
    if (draft().name.trim() === '') {
      setFieldError(t('settings-sig-error-name'));
      return;
    }
    const renamed = props.initial !== undefined && draft().name.trim() !== props.initial.name;
    if((!props.initial||renamed)&&props.reservedNames?.includes(draft().name.trim())){setFieldError(t('settings-sig-error-existing'));return;}
    setFieldError('');
    setBusy(true);
    try {
      // HTML source normalization is asynchronous; saving must use the latest
      // typed source, never the previous editor publication.
      if (pendingImageEdit) await pendingImageEdit;
      const editor = editorApi();
      if (editor?.whenReady) await editor.whenReady();
      if (!current()) {
        setFieldError(t('settings-sig-account-changed'));
        return;
      }
      const value = payload();
      if (value.html !== null && value.html !== undefined && utf8(value.html) > SIGNATURE_HTML_MAX) {
        setFieldError(t('settings-sig-too-large'));
        return;
      }
      const submitted = JSON.stringify(value);
      // Retry the exact captured signature, keeping ownership and dirty guards.
      const persist = async (): Promise<void> => {
        if (renamed) await props.service.renameSignature(props.initial!.name, value); else await props.service.upsertSignature(value);
        if (!current()) return;
        setBaseline(submitted);
        if (snapshot() !== submitted) return;
        toast.success(t('settings-saved'));
        await props.onSaved();
      };
      try {
        await persist();
      } catch (cause) {
        if (!current()) return;
        if (isTransientFailure(cause)) showFailure({ key: 'settings-signature-save', error: cause, message: (reason) => t('settings-sig-save-failed', { reason }), retry: persist });
        else toast.error(cause instanceof SettingsError ? cause.message : t('settings-sig-error-generic'));
      }
    } catch (cause) {
      if (current()) toast.error(cause instanceof SettingsError ? cause.message : t('settings-sig-error-generic'));
    } finally {
      setBusy(false);
    }
  }

  async function remove(): Promise<void> {
    if (busy() || !props.initial) return;
    const name = props.initial.name;
    if (!(await removal.ask({ title: t('settings-sig-delete-title', { name: isolate(name) }), body: t('settings-sig-delete-body'), confirmLabel: t('settings-delete'), testId: 'signature-delete-confirm' }))) return;
    setBusy(true);
    try {
      await props.service.deleteSignatureAndReferences(name);
      setBaseline(snapshot());
      toast.success(t('settings-sig-deleted'));
      await props.onSaved();
    } catch (cause) {
      if (current()) toast.error(cause instanceof SettingsError ? cause.message : t('settings-sig-error-generic'));
    } finally {
      setBusy(false);
    }
  }

  const embedded = {
    // Room left for images: the limit less the HTML there is now.
    fits: (bytes: number): boolean => utf8(draft().html ?? '') + bytes <= SIGNATURE_HTML_MAX,
    refused: (reason: 'type' | 'size', name: string): void => {
      setImageError(t(reason === 'type' ? 'settings-sig-image-type' : 'settings-sig-image-size', { name: isolate(name) }));
    },
  };
  const visible = (): readonly EditorTab[] => (mode() !== 'plain' ? ['format', 'insert', 'table'] : ['format']);
  const loading = (): JSX.Element => <p role="status" class={sig.pending}>{t('settings-sig-editor-loading')}</p>;
  const plainField = (label: string, testId: string): JSX.Element => (
    <textarea class={css.textarea} aria-label={label} data-testid={testId} value={plain()} onInput={(e) => changePlain(e.currentTarget.value)} />
  );

  return (
    <section class={css.section} aria-label={t(props.initial ? 'settings-sig-edit-title' : 'settings-sig-new')}>
      <h2 class={css.heading}>{t(props.initial ? 'settings-sig-edit-title' : 'settings-sig-new')}</h2>
      <form onSubmit={(event) => { event.preventDefault(); void save(); }} class={css.field} data-testid="signature-editor">
        <fieldset disabled={busy()} class={layout.fields}>
          <label class={css.field}>
            <span class={css.label}>{t('settings-sig-name-label')}</span>
            <input class={css.input} aria-label={t('settings-sig-name-label')} value={draft().name} onInput={(e) => { settling = false; setDraft({ ...draft(), name: e.currentTarget.value }); }} />
          </label>
          <div inert={busy()}>
            <EditorRibbon
              state={ribbon}
              visible={visible}
              history={editorApi}
              showHistory={() => mode() !== 'plain'}
              tabs={[
                { id: 'format', after: () => <BodyModeGroup label={t('settings-sig-format')} value={() => { busy(); return mode(); }} onChange={next => void changeMode(next)} testId="signature-group-format" selectTestId="signature-format" /> },
                { id: 'insert' },
                { id: 'table' },
              ]}
            />
            <div class={sig.body} data-testid="signature-body" onInput={() => { settling = false; }}>
              <Switch>
                <Match when={mode() === 'plain'}>{plainField(t('settings-sig-body-label'), 'signature-plain')}<EditorCounts text={plain()}/></Match>
                <Match when={mode() === 'rich'}>
                  <Suspense fallback={loading()}>
                    <RichEditor
                      externalHistory
                      ribbonSlots={ribbon.slots}
                      initialHtml={draft().html ?? ''}
                      ariaLabel={t('settings-sig-rich-body')}
                      embedded={embedded}
                      onChange={(html, text) => changeHtml(html, text)}
                      onReady={ready}
                    />
                  </Suspense>
                </Match>
                <Match when={mode() === 'html'}>
                  <Suspense fallback={loading()}>
                    <SourceEditor htmlLimit={SIGNATURE_HTML_MAX} externalHistory ribbonSlots={ribbon.slots} initialHtml={draft().html ?? ''} owned={() => NO_OWNED} embedded onChange={changeHtml} onReady={ready} />
                  </Suspense>
                </Match>
              </Switch>
            </div>
          </div>
          <Show when={imageError()}><p class={css.error} role="alert">{imageError()}</p></Show>
          <Show when={images().length > 0}>
            <details class={sig.images}>
              <summary>{t('settings-sig-image-filenames')}</summary>
              <Index each={images()}>{(entry, index) => (
                <label class={sig.image}>
                  <img class={sig.imageThumb} src={entry().src} alt="" />
                  <span class={css.field}>
                    <span class={css.label}>{t('settings-sig-image-filename', { number: index + 1 })}</span>
                    <input class={css.input} value={entry().name} maxlength={EMBEDDED_IMAGE_FILENAME_LIMIT} disabled={editorApi() === null}
                      onChange={(event) => {
                        const name = cleanEmbeddedImageFilename(event.currentTarget.value);
                        event.currentTarget.value = name || entry().name;
                        changeImageName(index, entry().src, name);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.isComposing) {
                          event.preventDefault();
                          event.currentTarget.blur();
                        }
                      }} />
                  </span>
                </label>
              )}</Index>
            </details>
          </Show>
          <Show when={mode() !== 'plain'}>
            <p class={css.prose}>{t('settings-sig-html-help')} {t('settings-sig-images-help')}</p>
            <label class={css.field}>
              <span class={css.label}>{t('settings-sig-plain-alternative')}</span>
              {plainField(t('settings-sig-plain-alternative'), 'signature-plain-alternative')}
            </label>
            <p class={css.prose}>{t('settings-sig-plain-help')}</p>
          </Show>
          <label class={css.check}>
            <input class={css.checkbox} type="checkbox" aria-label={t('settings-sig-default-label')} checked={draft().isDefault} onChange={(e) => { settling = false; setDraft({ ...draft(), isDefault: e.currentTarget.checked }); }} />
            {t('settings-sig-default-label')}
          </label>
          <div class={css.actions}>
            <button type="submit" class={css.button} disabled={busy()} data-testid="signature-save">{t('settings-save')}</button>
            <button type="button" class={css.ghost} disabled={busy()} onClick={() => void guard.leave(props.onCancel)}>{t('settings-cancel')}</button>
            <Show when={props.initial}><button type="button" class={css.danger} disabled={busy()} onClick={() => void remove()} data-testid="signature-delete">{t('settings-delete')}</button></Show>
          </div>
        </fieldset>
      </form>
      <Show when={fieldError()}><p class={css.error} role="alert">{fieldError()}</p></Show>
      {guard.dialog()}<removal.Dialog />
    </section>
  );
}
