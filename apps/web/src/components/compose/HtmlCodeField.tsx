import {createMemo, createSignal, For, onCleanup, onMount, Show, type JSX} from 'solid-js';
import {t} from '../../i18n/index.ts';
import {highlightHtmlSource} from './htmlCodeHighlight.ts';
import type {SourcePosition} from './draftPresentation.ts';
import {autoPairsOn} from './editingPreferences.ts';
import {createTextareaContextMenu} from './editorContextMenu.ts';
import {pairTextareaKey} from './shortcuts/plain.ts';
import './htmlCodeField.css';

const LINE_HEIGHT = 20;
const INITIAL_HEIGHT = 240;

export function HtmlCodeField(props: {
  source: string;
  onInput: (value: string) => void;
  busy: boolean;
  maxLength: number;
  inputRef: (area: HTMLTextAreaElement) => void;
  position?: (() => SourcePosition | undefined) | undefined;
  onPosition?: (() => void) | undefined;
}): JSX.Element {
  const [firstLine, setFirstLine] = createSignal(1);
  const [height, setHeight] = createSignal(INITIAL_HEIGHT);
  const [composing, setComposing] = createSignal(false);
  const [clipboardMessage, setClipboardMessage] = createSignal('');
  const displayedSource = createMemo(() => props.source.replace(/\r\n?/g, '\n'));
  const tokens = createMemo(() => highlightHtmlSource(displayedSource()));
  const lineCount = createMemo(() => {
    let lines = 1;
    const source = displayedSource();
    for (let index = 0; index < source.length; index++) {
      if (source.charCodeAt(index) === 10) lines++;
    }
    return lines;
  });
  const lines = createMemo(() => {
    const first = Math.min(firstLine(), lineCount());
    const count = Math.min(lineCount() - first + 1, Math.ceil(height() / LINE_HEIGHT) + 2);
    return Array.from({length: count}, (_, index) => first + index);
  });
  let area!: HTMLTextAreaElement;
  let gutter!: HTMLDivElement;
  let mirror!: HTMLPreElement;
  const textMenu = createTextareaContextMenu(() => area, setClipboardMessage);

  function align() {
    const top = Math.max(0, area.scrollTop);
    const first = Math.floor(top / LINE_HEIGHT);
    mirror.style.transform = `translate(${-area.scrollLeft}px, ${-top}px)`;
    gutter.style.transform = `translateY(${first * LINE_HEIGHT - top}px)`;
    setFirstLine(first + 1);
  }

  onMount(() => {
    const position = props.position?.();
    if (position) {
      area.setSelectionRange(position.start, position.end, position.direction);
      area.scrollTop = position.top;
      area.scrollLeft = position.left;
    }
    function resize() {
      setHeight(area.clientHeight || INITIAL_HEIGHT);
      align();
    }
    resize();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(resize);
    observer.observe(area);
    onCleanup(() => observer.disconnect());
  });

  return (
    <div class="html-code-field">
      <div class="html-code-field__gutter" aria-hidden="true">
        <div ref={gutter}>
          <For each={lines()}>{line => <div data-line-number={line}>{line}</div>}</For>
        </div>
      </div>
      <div class="html-code-field__entry" classList={{'html-code-field__entry--plain': composing() || !tokens()}}>
        <div class="html-code-field__mirror" aria-hidden="true">
          <pre ref={mirror}>
            <Show when={tokens()} keyed>{parts => (
              <For each={parts}>{part => <span class={`html-code-field__${part.kind}`}>{part.text}</span>}</For>
            )}</Show>
          </pre>
        </div>
        <textarea
          ref={node => { area = node; props.inputRef(node); }}
          class="html-code-field__input"
          aria-label={t('mail-compose-html-source')}
          aria-busy={props.busy}
          spellcheck={false}
          maxlength={props.maxLength}
          wrap="off"
          value={props.source}
          onInput={event => { props.onInput(event.currentTarget.value); props.onPosition?.(); }}
          onScroll={() => { align(); props.onPosition?.(); }}
          onSelect={() => props.onPosition?.()}
          onBlur={() => props.onPosition?.()}
          onKeyDown={event => {
            textMenu.onKeyDown(event, area);
            if (!composing() && autoPairsOn()) pairTextareaKey(area, event);
          }}
          onContextMenu={event => textMenu.open(event, area)}
          onKeyUp={() => props.onPosition?.()}
          onPointerUp={() => props.onPosition?.()}
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => setComposing(false)}
        />
      </div>
      {textMenu.menu()}
      <Show when={clipboardMessage()}>{message => <span role="alert">{message()}</span>}</Show>
    </div>
  );
}
