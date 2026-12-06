// The "SHA-256 checksum" block of a file details surface: the value (calculated
// on request, with progress and Cancel), a Copy button, and a field to paste a
// published checksum into, answered with a plain match / no match.
//
//   <ChecksumSection size={blob.size} blob={blob} cacheKey={{ accountId, blobId, size: blob.size }}/>
//   <ChecksumSection size={item.size} load={signal => fetchTheBytes(signal)} cacheKey={…}/>
//
// Give `blob` when the bytes are already in hand, `load` when they have to be
// fetched; offer `load` only where the user may download the file. The block
// shows information to the user; no caller may use the checksum to decide what
// is allowed.
import { createEffect, createMemo, createSignal, createUniqueId, For, Match, onCleanup, Show, Switch, untrack, type JSX } from 'solid-js';
import { Icon } from '../../components/Icon.tsx';
import { loadCatalog, t } from '../../i18n';
import { formatBytes } from '../../i18n/format.ts';
import { compareDigest, groupDigest, type CompareResult } from './compare.ts';
import { AUTO_FETCH_MAX_BYTES, AUTO_LOCAL_MAX_BYTES, cachedDigest, hashBlob, seedDigest, type HashKey } from './fileHash.ts';
import * as css from './hash.css.ts';

export interface ChecksumSectionProps {
  /** The file's size in bytes, as known before any byte is read. */
  size: number;
  /** Lets the result be reused for the same account, blob id and size during this session. */
  cacheKey?: HashKey | undefined;
  /** The bytes, when the page already holds them. Up to 64 MiB the calculation starts by itself. */
  blob?: Blob | undefined;
  /** Fetches the bytes. Up to 8 MiB it is called by itself (unless `autoLoad` is false), above that behind a button. */
  load?: ((signal: AbortSignal) => Promise<Blob>) | undefined;
  /** The size named on the "Download and calculate" button; defaults to `size`. */
  loadLabelBytes?: number | undefined;
  /** False: `load` is never called without a click, whatever the size. */
  autoLoad?: boolean | undefined;
  /** A checksum the caller already has for these exact bytes (64 lowercase hex characters). */
  digest?: string | null | undefined;
  headingLevel?: 3 | 4 | undefined;
}

type State =
  | { kind: 'idle' }
  | { kind: 'running'; phase: 'download' | 'hash'; done: number; total: number }
  | { kind: 'done'; hex: string }
  | { kind: 'error' };

const HEX_DIGEST = /^[0-9a-f]{64}$/;
const isAbort = (error: unknown): boolean => error instanceof Error && error.name === 'AbortError';

export function ChecksumSection(props: ChecksumSectionProps): JSX.Element {
  void loadCatalog('file-hash');
  const id = createUniqueId();
  const headingId = `${id}-heading`, inputId = `${id}-expected`, statusId = `${id}-status`;
  const [state, setState] = createSignal<State>({ kind: 'idle' });
  const [expected, setExpected] = createSignal('');
  /** The line next to the verdict in the status region: "Calculating checksum", "Checksum ready", "Copied". */
  const [note, setNote] = createSignal('');
  let slot: HTMLDivElement | undefined;
  let current: AbortController | undefined;
  /** After Cancel, a later change of props does not start the calculation again by itself. */
  let cancelledByUser = false;
  onCleanup(() => { current?.abort(); current = undefined; });

  const known = (): string | undefined => {
    if (typeof props.digest === 'string' && HEX_DIGEST.test(props.digest)) return props.digest;
    return props.cacheKey ? cachedDigest(props.cacheKey) : undefined;
  };
  const source = (): 'blob' | 'load' | 'none' => props.blob ? 'blob' : props.load ? 'load' : 'none';
  const automatic = (): boolean => {
    if (props.blob) return props.blob.size <= AUTO_LOCAL_MAX_BYTES;
    return props.load !== undefined && props.autoLoad !== false && props.size <= AUTO_FETCH_MAX_BYTES;
  };
  const hex = (): string | undefined => { const s = state(); return s.kind === 'done' ? s.hex : undefined; };
  const result = createMemo<CompareResult>(() => compareDigest(hex(), expected()));
  const hasVerdict = (): boolean => result().kind === 'match' || result().kind === 'mismatch';

  /** Changes the state; when focus was on the action button, it moves to the button that takes its place. */
  function move(next: State): void {
    const hadFocus = slot !== undefined && slot.contains(document.activeElement);
    setState(next);
    if (hadFocus) queueMicrotask(() => slot?.querySelector<HTMLElement>('button')?.focus());
  }

  async function start(): Promise<void> {
    current?.abort();
    const controller = new AbortController();
    current = controller;
    cancelledByUser = false;
    const held = props.blob;
    const load = props.load;
    move({ kind: 'running', phase: held ? 'hash' : 'download', done: 0, total: held?.size ?? props.size });
    setNote(t('file-hash-calculating'));
    try {
      if (!held && !load) throw new Error('No file to read.');
      const blob = held ?? await load!(controller.signal);
      controller.signal.throwIfAborted();
      if (current !== controller) return;
      setState({ kind: 'running', phase: 'hash', done: 0, total: blob.size });
      const value = await hashBlob(blob, {
        key: props.cacheKey, signal: controller.signal,
        onProgress: (done, total) => { if (current === controller) setState({ kind: 'running', phase: 'hash', done, total }); },
      });
      if (current !== controller) return;
      current = undefined;
      move({ kind: 'done', hex: value });
      // With a pasted value the verdict itself is the announcement.
      setNote(untrack(hasVerdict) ? '' : t('file-hash-ready'));
    } catch (error) {
      if (current !== controller) return;
      current = undefined;
      const aborted = controller.signal.aborted || isAbort(error);
      move(aborted ? { kind: 'idle' } : { kind: 'error' });
      setNote('');
    }
  }

  function cancel(): void {
    cancelledByUser = true;
    const controller = current;
    current = undefined;
    controller?.abort();
    move({ kind: 'idle' });
    setNote('');
  }

  async function copy(value: string): Promise<void> {
    try { await navigator.clipboard.writeText(value); setNote(t('file-hash-copied')); } catch { setNote(t('file-hash-copy-failed')); }
  }

  // A checksum the caller or the cache already has is shown at once; otherwise
  // the calculation starts by itself only inside the automatic limits.
  createEffect(() => {
    const ready = known();
    const auto = automatic();
    untrack(() => {
      const now = state();
      if (ready !== undefined) {
        // A checksum the caller brought is kept for the key, like one calculated here.
        if (props.cacheKey && props.digest === ready) seedDigest(props.cacheKey, ready);
        if (now.kind !== 'done' || now.hex !== ready) { current?.abort(); current = undefined; setState({ kind: 'done', hex: ready }); }
        return;
      }
      if (now.kind === 'idle' && auto && !cancelledByUser) void start();
    });
  });

  const differs = (index: number): boolean => { const r = result(); return r.kind === 'mismatch' && r.group === index; };
  const groups = (value: string, testId: string, cls: string, labelledBy: string): JSX.Element =>
    <code class={cls} dir="ltr" role="group" aria-labelledby={labelledBy} data-testid={testId}>
      <For each={groupDigest(value)}>{(group, index) => <>{index() > 0 ? ' ' : ''}<Show when={differs(index())} fallback={<span>{group}</span>}><mark class={css.differs} data-differs="">{group}</mark></Show></>}</For>
    </code>;
  const progressText = (s: Extract<State, { kind: 'running' }>): string =>
    s.phase === 'download' ? t('file-hash-downloading') : t('file-hash-progress', { done: formatBytes(s.done), total: formatBytes(s.total) });

  return <section class={css.section} aria-labelledby={headingId} data-testid="file-checksum" data-state={state().kind}>
    <Show when={props.headingLevel === 3} fallback={<h4 id={headingId} class={css.heading}>{t('file-hash-heading')}</h4>}><h3 id={headingId} class={css.heading}>{t('file-hash-heading')}</h3></Show>
    <p class={css.explanation}>{t('file-hash-explanation')}</p>
    <div class={css.valueRow}>
      <Show when={hex()}>{value => groups(value(), 'file-checksum-value', css.value, headingId)}</Show>
      <Show when={state().kind === 'running' ? state() as Extract<State, { kind: 'running' }> : undefined}>{running => <div class={css.progressRow}>
        <Show when={running().phase === 'hash'} fallback={<progress class={css.progress} aria-label={t('file-hash-progress-label')}/>}>
          <progress class={css.progress} max={Math.max(1, running().total)} value={running().done} aria-label={t('file-hash-progress-label')}/>
        </Show>
        <p class={css.progressText} data-testid="file-checksum-progress">{progressText(running())}</p>
      </div>}</Show>
      <Show when={state().kind === 'error'}><p class={css.hint} role="alert">{t('file-hash-error')}</p></Show>
      <Show when={state().kind === 'idle' && source() === 'none'}><p class={css.hint} data-testid="file-checksum-needs-file">{t('file-hash-needs-file')}</p></Show>
      <div class={css.actions} ref={slot}>
        <Switch>
          <Match when={hex()}>{value => <button type="button" class={`btn ${css.button}`} onClick={() => void copy(value())}><Icon name="copy"/><span>{t('file-hash-copy')}</span></button>}</Match>
          <Match when={state().kind === 'running'}><button type="button" class={`btn ${css.button}`} onClick={cancel}>{t('file-hash-cancel')}</button></Match>
          <Match when={state().kind === 'error' && source() !== 'none'}><button type="button" class={`btn ${css.button}`} onClick={() => void start()}>{t('file-hash-retry')}</button></Match>
          <Match when={state().kind === 'idle' && source() === 'blob'}><button type="button" class={`btn ${css.button}`} onClick={() => void start()}>{t('file-hash-calculate')}</button></Match>
          <Match when={state().kind === 'idle' && source() === 'load'}><button type="button" class={`btn ${css.button}`} onClick={() => void start()}><Icon name="download"/><span>{t('file-hash-download-and-calculate', { size: formatBytes(props.loadLabelBytes ?? props.size) })}</span></button></Match>
        </Switch>
      </div>
    </div>
    <div class={css.compare}>
      <label class={css.compareLabel} for={inputId}>{t('file-hash-compare-label')}</label>
      <input id={inputId} class={css.compareInput} type="text" dir="ltr" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck={false}
        aria-describedby={statusId} value={expected()} onInput={event => setExpected(event.currentTarget.value)} data-testid="file-checksum-expected"/>
    </div>
    <div id={statusId} class={css.status} role="status" aria-live="polite">
      <Switch>
        <Match when={result().kind === 'match'}><p class={css.resultMatch} data-testid="file-checksum-result" data-result="match"><Icon name="check" class={css.resultIcon}/><span>{t('file-hash-compare-match')}</span></p></Match>
        <Match when={result().kind === 'mismatch' ? result() as Extract<CompareResult, { kind: 'mismatch' }> : undefined}>{mismatch => <>
          <p class={css.resultMismatch} data-testid="file-checksum-result" data-result="mismatch"><Icon name="alert" class={css.resultIcon}/><span>{t('file-hash-compare-mismatch')}</span></p>
          <p class={css.publishedLabel} id={`${id}-published`}>{t('file-hash-compare-published')}</p>
          {groups(mismatch().expected, 'file-checksum-published', css.published, `${id}-published`)}
        </>}</Match>
        <Match when={result().kind === 'incomplete' ? result() as Extract<CompareResult, { kind: 'incomplete' }> : undefined}>{incomplete => <p class={css.resultNeutral} data-testid="file-checksum-result" data-result="incomplete">{t('file-hash-compare-incomplete', { count: incomplete().length })}</p>}</Match>
        <Match when={result().kind === 'other-algorithm' ? result() as Extract<CompareResult, { kind: 'other-algorithm' }> : undefined}>{other => <p class={css.resultNeutral} data-testid="file-checksum-result" data-result="other-algorithm">{t('file-hash-compare-other', { algorithm: other().algorithm })}</p>}</Match>
        <Match when={result().kind === 'invalid'}><p class={css.resultNeutral} data-testid="file-checksum-result" data-result="invalid">{t('file-hash-compare-invalid')}</p></Match>
        <Match when={result().kind === 'waiting'}><p class={css.resultNeutral} data-testid="file-checksum-result" data-result="waiting">{t('file-hash-compare-waiting')}</p></Match>
      </Switch>
      <Show when={note() !== ''}><p class={css.note} data-testid="file-checksum-note">{note()}</p></Show>
    </div>
  </section>;
}

export default ChecksumSection;
