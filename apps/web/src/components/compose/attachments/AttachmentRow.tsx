// One row of the composer's attachment list: selection box, type icon, the
// name alone in its own element, the size next to it, open / download, the row
// menu button and Remove. While the row is being renamed the name is a text
// field (RenameField).
//
// The row owns no list state and no key bindings: the list element has the one
// keydown listener (ComposeAttachments.tsx); the rename field handles only its
// own Enter and Escape.
import { createEffect, createSignal, createUniqueId, onMount, Show, type JSX } from 'solid-js';
import type { AttachmentPolicy } from '../../../api/attachmentPolicy.ts';
import type { PreferenceAccount } from '../../../api/accountPreferenceLifecycle.ts';
import { isolate, loadCatalog, t } from '../../../i18n';
import { formatBytes } from '../../../i18n/format.ts';
import { Icon, type IconName } from '../../Icon.tsx';
import * as a11y from '../../mailA11y.css.ts';
import { DraftAttachmentOpen, type DraftAttachmentHandlers } from '../DraftAttachmentOpen.tsx';
import * as css from './attachments.css.ts';
import { MAX_NAME_BYTES, splitExtension, validateName, withExtension, type NameCheck, type NameRefusal } from './model.ts';
import type { ComposeAttachment } from './origin.ts';

/** The glyph for a file, from its declared type and its extension. */
export function typeIcon(file: Pick<ComposeAttachment, 'name' | 'contentType'>): IconName {
  const mime = (file.contentType ?? '').toLowerCase(), extension = splitExtension(file.name).extension.slice(1).toLowerCase();
  if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'heic', 'avif'].includes(extension)) return 'image';
  if (mime === 'application/pdf' || extension === 'pdf') return 'filePdf';
  if (mime.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'flac', 'm4a'].includes(extension)) return 'fileAudio';
  if (mime.startsWith('video/') || ['mp4', 'mov', 'mkv', 'webm', 'avi'].includes(extension)) return 'fileVideo';
  if (['zip', 'gz', 'tgz', '7z', 'rar', 'tar'].includes(extension)) return 'package';
  if (['js', 'ts', 'json', 'xml', 'html', 'css', 'py', 'rs', 'sh', 'c', 'h', 'java', 'go'].includes(extension)) return 'fileCode';
  return 'file';
}

/** What the type column of the list view shows: the declared type, or the extension when none was declared. */
export function typeText(file: Pick<ComposeAttachment, 'name' | 'contentType'>): string {
  const declared = (file.contentType ?? '').split(';')[0]!.trim();
  if (declared !== '' && declared !== 'application/octet-stream') return declared;
  return splitExtension(file.name).extension.slice(1).toUpperCase();
}

export function sizeText(size: number): string {
  return size > 0 ? formatBytes(size) : t('compose-attachments-size-unknown');
}

const REFUSAL_ID: Record<NameRefusal, string> = {
  empty: 'compose-attachments-rename-refused-empty',
  control: 'compose-attachments-rename-refused-control',
  separator: 'compose-attachments-rename-refused-separator',
  reserved: 'compose-attachments-rename-refused-reserved',
  bidi: 'compose-attachments-rename-refused-bidi',
  long: 'compose-attachments-rename-refused-long',
  blocked: 'compose-attachments-rename-refused-blocked',
};
export function refusalText(reason: NameRefusal): string {
  return t(REFUSAL_ID[reason], reason === 'long' ? { max: MAX_NAME_BYTES } : undefined);
}

export interface RenameFieldProps {
  file: ComposeAttachment;
  /** Names of the other rows, for the duplicate note. */
  others: readonly string[];
  policy?: AttachmentPolicy | null | undefined;
  /** The checked name to store. */
  onCommit: (check: Extract<NameCheck, { ok: true }>) => void;
  onCancel: () => void;
}

/**
 * The text field a row's name turns into. The stem is selected, the extension
 * is not. Enter commits, Escape cancels; leaving the field commits a valid name
 * and cancels otherwise. A changed extension is confirmed first: the file is not
 * converted, and Enter keeps the extension it had.
 */
export function RenameField(props: RenameFieldProps): JSX.Element {
  let input!: HTMLInputElement;
  let wrapper!: HTMLSpanElement;
  let finished = false;
  const original = props.file.name;
  const [value, setValue] = createSignal(original);
  const [error, setError] = createSignal<NameRefusal | null>(null);
  /** Set while the extension warning is shown. */
  const [pending, setPending] = createSignal<Extract<NameCheck, { ok: true }> | null>(null);
  const check = (name: string): NameCheck =>
    validateName(name, { current: original, others: props.others, policy: props.policy, contentType: props.file.contentType, size: props.file.size });
  const finish = (result: Extract<NameCheck, { ok: true }> | null): void => {
    if (finished) return;
    finished = true;
    if (result && !result.unchanged) props.onCommit(result);
    else props.onCancel();
  };
  /** The name with the extension the file had: what Enter and "Keep" commit after the warning. */
  const kept = (result: Extract<NameCheck, { ok: true }>): NameCheck => (result.extension ? check(withExtension(result.name, result.extension.from)) : result);
  const needsConfirmation = (result: Extract<NameCheck, { ok: true }>): boolean => result.extension !== null && result.extension.from !== '';

  function submit(): void {
    const result = check(value());
    if (!result.ok) { setPending(null); setError(result.reason); return; }
    setError(null);
    if (needsConfirmation(result) && !pending()) { setPending(result); return; }
    const final = pending() ? kept(result) : result;
    if (!final.ok) { setPending(null); setError(final.reason); return; }
    finish(final);
  }
  function change(): void {
    const result = check(value());
    if (!result.ok) { setPending(null); setError(result.reason); return; }
    finish(result);
  }
  function leave(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (finished || (next && wrapper.contains(next))) return;
    const result = check(value());
    if (!result.ok) { finish(null); return; }
    const final = needsConfirmation(result) ? kept(result) : result;
    finish(final.ok ? final : null);
  }
  function keydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); submit(); }
    else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); finish(null); }
  }
  onMount(() => {
    input.focus();
    input.setSelectionRange(0, splitExtension(original).stem.length);
  });
  const noteId = `${createUniqueId()}-rename-note`;
  return (
    <span ref={wrapper} class={css.rename} onFocusOut={leave} data-testid="compose-attachment-rename">
      <input
        ref={input} type="text" class={css.renameInput} value={value()} dir="auto" spellcheck={false} autocomplete="off"
        aria-label={t('compose-attachments-rename-label', { name: isolate(original) })}
        aria-invalid={error() !== null} aria-describedby={error() !== null || pending() ? noteId : undefined}
        onInput={(event) => { setValue(event.currentTarget.value); setError(null); setPending(null); }}
        on:keydown={keydown}
      />
      <Show when={error()}>
        {reason => <span id={noteId} class={css.renameError} role="alert"><Icon name="alert"/>{refusalText(reason())}</span>}
      </Show>
      <Show when={!error() && pending()}>
        {result => (
          <span id={noteId} class={css.renameNote} role="alert">
            <span>{t('compose-attachments-rename-extension-warning', { type: props.file.contentType ?? splitExtension(original).extension })}</span>
            <button type="button" class={`btn ${css.control}`} onClick={submit}>{t('compose-attachments-rename-extension-keep', { extension: result().extension!.from })}</button>
            <button type="button" class={`btn btn--ghost ${css.control}`} onClick={change}>
              {result().extension!.to === '' ? t('compose-attachments-rename-extension-remove') : t('compose-attachments-rename-extension-change', { extension: result().extension!.to })}
            </button>
          </span>
        )}
      </Show>
    </span>
  );
}

export interface AttachmentRowProps extends DraftAttachmentHandlers {
  file: ComposeAttachment;
  index: number;
  /** The row that holds the list's tab stop. */
  focused: boolean;
  selected: boolean;
  /** Larger than the message limit on its own. */
  over: boolean;
  drop: 'before' | 'after' | undefined;
  dragging: boolean;
  disabled: boolean;
  /** False for a protected draft: no open and no download buttons. */
  readable: boolean;
  owner: PreferenceAccount | null;
  downloadUrl: string | null;
  limitText: string;
  renaming: boolean;
  others: readonly string[];
  policy?: AttachmentPolicy | null | undefined;
  onRenameCommit: (check: Extract<NameCheck, { ok: true }>) => void;
  onRenameCancel: () => void;
  onRenameStart: () => void;
  onToggle: () => void;
  onRemove: () => void;
  onMenu: (button: HTMLButtonElement) => void;
  /** Pointer and drag handlers of the list, bound to this row. */
  rowEvents: JSX.HTMLAttributes<HTMLLIElement>;
  ref: (element: HTMLLIElement) => void;
}

export function AttachmentRow(props: AttachmentRowProps): JSX.Element {
  void loadCatalog('compose-attachments');
  let element!: HTMLLIElement;
  // The list is one tab stop: only the row that holds it lets Tab reach its buttons.
  createEffect(() => {
    const tabIndex = props.focused ? 0 : -1;
    void props.readable; void props.renaming; void props.file.blobId;
    queueMicrotask(() => { for (const control of element.querySelectorAll<HTMLElement>('button, input[type="checkbox"]')) control.tabIndex = tabIndex; });
  });
  const name = (): string => props.file.name;
  return (
    <li
      ref={(el) => { element = el; props.ref(el); }}
      class={css.row} data-index={props.index} tabIndex={props.focused ? 0 : -1}
      data-selected={props.selected ? 'true' : undefined} data-over={props.over ? 'true' : undefined}
      data-drop={props.drop} data-dragging={props.dragging ? 'true' : undefined}
      draggable={!props.disabled && !props.renaming}
      {...props.rowEvents}
    >
      <span class={css.grip} aria-hidden="true"><Icon name="grip"/></span>
      <input
        type="checkbox" class={css.check} checked={props.selected} disabled={props.disabled}
        aria-label={t('compose-attachments-select-row', { name: isolate(name()) })}
        onChange={() => props.onToggle()} onClick={event => event.stopPropagation()}
      />
      <span class={css.typeIcon} aria-hidden="true"><Icon name={typeIcon(props.file)}/></span>
      <Show
        when={!props.renaming}
        fallback={<RenameField file={props.file} others={props.others} policy={props.policy} onCommit={props.onRenameCommit} onCancel={props.onRenameCancel}/>}
      >
        <span class={css.name} title={name()} dir="auto" onDblClick={() => { if (!props.disabled) props.onRenameStart(); }}>{name()}</span>
      </Show>
      <span class={css.type} dir="ltr">{typeText(props.file)}</span>
      <span class={css.size} data-testid="compose-attachment-size"><bdi>{sizeText(props.file.size)}</bdi></span>
      <Show when={props.over}>
        <span class={css.overMark} title={props.limitText}><Icon name="alert"/><span class={a11y.srOnly}>{props.limitText}</span></span>
      </Show>
      <span class={css.rowButtons}>
        <Show when={props.readable}>
          <DraftAttachmentOpen owner={props.owner} downloadUrl={props.downloadUrl} file={props.file} onOpenAttachment={props.onOpenAttachment} onDownloadAttachment={props.onDownloadAttachment}/>
        </Show>
        <button
          type="button" class={`btn btn--ghost ${css.control}`} aria-haspopup="menu" disabled={props.disabled}
          aria-label={t('compose-attachments-row-menu', { name: isolate(name()) })} data-tooltip={t('compose-attachments-row-menu', { name: isolate(name()) })}
          data-testid="compose-attachment-menu"
          onClick={(event) => { event.stopPropagation(); props.onMenu(event.currentTarget); }}
        ><Icon name="more"/></button>
        <button
          type="button" class={`btn btn--ghost ${css.control}`} disabled={props.disabled}
          aria-label={t('compose-attachments-remove-row', { name: isolate(name()) })}
          onClick={(event) => { event.stopPropagation(); props.onRemove(); }}
        ><Icon name="close"/></button>
      </span>
    </li>
  );
}
