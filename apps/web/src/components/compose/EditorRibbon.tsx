// The rich-text editor's ribbon (t49), shared by the composer and the
// signature editor so both get the same bar.
//
// It is one `CollapsibleBar` (the `composerRibbon` bar: the same pin or
// auto-hide preference everywhere the editor is). The undo/redo history and the
// tab names sit in the header. Below them is one `RibbonPanel` per tab. Each
// editor tab (Format, Insert, Table) has a `RibbonSlot`, and the
// `RichTextEditor` renders its own groups there (`ribbonSlots`). A host adds
// its own groups before or after that slot (the composer adds Recipients,
// Attachments, Signature and Assist) and can add tabs of its own (Security,
// Delivery). Hidden tabs stay mounted, so a host's live state in them (the
// composer's security evaluation) keeps running.
//
// `BodyModeGroup` is the one select that switches the body between plain text,
// the rich editor and native HTML. Both hosts use it.

import { createSignal, createUniqueId, For, onCleanup, Show, type JSX } from 'solid-js';
import { Icon } from '../Icon.tsx';
import {IconSelect} from '../IconSelect.tsx';
import {
  CollapsibleBar,
  RibbonGroup,
  RibbonItem,
  RibbonPanel,
  useCollapsibleBar,
  type BarModeHandle,
  type CollapsibleBarApi,
} from '../bars/index.ts';
import {Portal} from 'solid-js/web';
import { ComposerHistory } from './ComposerHistory.tsx';
import { RibbonSlot, type RibbonSlotTarget } from './ribbonParts.tsx';
import type { RichTextApi } from './RichTextEditor.tsx';
import { t } from '../../i18n/index.ts';
// The HTML editor can mount this ribbon without loading the rich editor chunk.
import './richtext.css';
import './compose-extras.css';

export type EditorTab = 'message' | 'format' | 'insert' | 'table' | 'picture';
/** The tabs every editor ribbon has. */
export const EDITOR_TABS: readonly EditorTab[] = ['format', 'insert', 'table'];
/** Every tab the rich-text editor can fill with groups: the always-present ones and the contextual Picture tab. */
export const SLOT_TABS: readonly EditorTab[] = [...EDITOR_TABS, 'picture'];
export const COMPOSE_EDITOR_TABS: readonly EditorTab[] = ['message', ...SLOT_TABS];
export type EditorSlots = Partial<Record<EditorTab | 'htmlView', RibbonSlotTarget>>;

const isEditorTab = (tab: string): tab is EditorTab => (COMPOSE_EDITOR_TABS as readonly string[]).includes(tab);

/** The ribbon's state, created by its host: the open tab, the editor's slots and the bar. */
export interface EditorRibbonState<T extends string> {
  tab: () => EditorTab | T;
  setTab: (tab: EditorTab | T) => void;
  /** Switch to `tab` and, in auto-hide mode, reveal the ribbon (something there needs the user). */
  show: (tab: EditorTab | T) => void;
  /** The open tab when it is one of the editor's, else `null` (for `RichTextEditor.ribbonTab`). */
  editorTab: () => EditorTab | null;
  /** Where the editor renders each tab's groups (for `RichTextEditor.ribbonSlots`). */
  slots: () => EditorSlots;
  setSlot: (tab: keyof EditorSlots) => (target: RibbonSlotTarget | undefined) => void;
  attachBar: (bar: CollapsibleBarApi | undefined) => void;
}

export function createEditorRibbon<T extends string = never>(initial: EditorTab | T = 'format'): EditorRibbonState<T> {
  const [tab, setTabSignal] = createSignal<EditorTab | T>(initial);
  const [slots, setSlots] = createSignal<EditorSlots>({});
  let bar: CollapsibleBarApi | undefined;
  const setTab = (next: EditorTab | T): void => {
    setTabSignal(() => next);
  };
  return {
    tab,
    setTab,
    show(next) {
      setTab(next);
      bar?.open();
    },
    editorTab: () => {
      const current = tab();
      return isEditorTab(current) ? current : null;
    },
    slots,
    setSlot: (name) => (target) => {
      setSlots((cur) => {
        const next = { ...cur };
        if (target) next[name] = target;
        else delete next[name];
        return next;
      });
    },
    attachBar(api) {
      bar = api;
    },
  };
}

/** One tab of the ribbon: its panel's groups around the editor's slot (editor tabs only). */
export interface EditorRibbonTab<T extends string> {
  id: EditorTab | T;
  /** The tab's name; defaults to the editor tab's name. */
  label?: string;
  before?: () => JSX.Element;
  after?: () => JSX.Element;
}

export interface EditorRibbonProps<T extends string> {
  state: EditorRibbonState<T>;
  /** Every panel, in order. All stay mounted; only `visible` ones get a tab. */
  tabs: readonly EditorRibbonTab<T>[];
  visible: () => readonly (EditorTab | T)[];
  /** The editor whose history the header's undo and redo act on. */
  history: () => RichTextApi | null;
  showHistory: () => boolean;
  /** The tab that contains the visual/source view switch in native HTML mode. */
  htmlViewTab?: 'format' | 'message';
  headingActions?: () => JSX.Element;
  /** The bar's mode handle; defaults to the `composerRibbon` preference. */
  bar?: BarModeHandle;
  class?: string | undefined;
  mount?: HTMLElement | undefined;
  active?: boolean | undefined;
  /** Show the pin / auto-hide toggle in the ribbon's corner and answer Ctrl+F1 (the layout.ribbonAutoHide flag). Default on. */
  modeToggle?: () => boolean;
}

/** The contextual tabs are named for what they do, not for the object (the Insert tab has its own "Table"). */
const TAB_LABEL_KEYS: Readonly<Record<string, string>> = { table: 'mail-compose-ribbon-table-layout', picture: 'mail-compose-ribbon-picture', layout: 'layout-tab' };
const tabLabel = <T extends string>(spec: EditorRibbonTab<T>): string => spec.label ?? t(TAB_LABEL_KEYS[spec.id] ?? `mail-compose-ribbon-${spec.id}`);

export function EditorRibbon<T extends string>(props: EditorRibbonProps<T>): JSX.Element {
  const state = props.state;
  const id = createUniqueId();
  const tabId = (tab: EditorTab | T): string => `${id}-tab-${tab}`;
  const panelId = (tab: EditorTab | T): string => `${id}-panel-${tab}`;
  const Capture = (): JSX.Element => {
    state.attachBar(useCollapsibleBar());
    return null;
  };
  const Heading = (): JSX.Element => {
    const bar = useCollapsibleBar();
    const label = (id: EditorTab | T): string => {
      const spec = props.tabs.find((tab) => tab.id === id);
      return spec ? tabLabel(spec) : id;
    };
    const toggleOn = (): boolean => props.modeToggle?.() ?? true;
    const pinned = (): boolean => (bar?.mode() ?? 'pinned') === 'pinned';
    const flip = (): void => {
      if (!bar || bar.locked()) return;
      void bar.setMode(pinned() ? 'auto' : 'pinned');
    };
    // Ctrl+F1 pins or auto-hides the ribbon, as in Office; it never moves focus.
    const onKey = (event: KeyboardEvent): void => {
      if (props.active===false || !toggleOn() || event.key !== 'F1' || !event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      flip();
    };
    const navigateTabs: JSX.EventHandler<HTMLDivElement, KeyboardEvent> = (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
      const index = buttons.findIndex((button) => button === event.target);
      if (index === -1) return;
      let next: number;
      switch (event.key) {
        case 'Home': next = 0; break;
        case 'End': next = buttons.length - 1; break;
        case 'ArrowLeft':
        case 'ArrowRight': {
          const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
          const step = (event.key === 'ArrowRight') !== rtl ? 1 : -1;
          next = (index + step + buttons.length) % buttons.length;
          break;
        }
        default: return;
      }
      event.preventDefault();
      const button = buttons[next];
      button?.focus();
      if (next !== index) button?.click();
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('keydown', onKey);
      onCleanup(() => document.removeEventListener('keydown', onKey));
    }
    return (
      <div class="compose-ribbon__heading" data-detached-local>
        <Show when={props.showHistory()}>
          <ComposerHistory api={props.history()} />
        </Show>
        <div class="compose-rt__tabs" role="tablist" aria-label={t('mail-compose-ribbon')} onKeyDown={navigateTabs}>
          <For each={props.visible()}>
            {(tab) => (
              <button
                type="button"
                role="tab"
                id={tabId(tab)}
                tabIndex={state.tab() === tab ? 0 : -1}
                aria-selected={state.tab() === tab}
                aria-expanded={bar?.mode() === 'auto' ? (bar.expanded() && state.tab() === tab ? 'true' : 'false') : undefined}
                aria-controls={panelId(tab)}
                data-contextual={tab === 'table' || tab === 'picture' ? '' : undefined}
                onDblClick={() => {
                  // Office: a double click on a tab pins the ribbon open.
                  if (toggleOn() && bar?.mode() === 'auto' && !bar.locked()) void bar.setMode('pinned');
                }}
                onClick={(event) => {
                  // Auto-hide: a tab opens the ribbon on itself; the open tab, clicked again, hides it (Office).
                  if (bar?.mode() === 'auto' && bar.expanded() && state.tab() === tab) {
                    bar.close();
                    return;
                  }
                  state.setTab(tab);
                  bar?.open(event.currentTarget);
                }}
              >
                {label(tab)}
              </button>
            )}
          </For>
        </div>
        {props.headingActions?.()}
        <Show when={toggleOn() && bar && !bar.locked()}>
          <button
            type="button"
            class="compose-ribbon__pin"
            data-testid="compose-ribbon-pin"
            aria-pressed={pinned() ? 'true' : 'false'}
            aria-keyshortcuts="Control+F1"
            aria-label={t('mail-compose-ribbon-pin')}
            data-tooltip={t('mail-compose-ribbon-pin')}
            onClick={flip}
          >
            <Icon name={pinned() ? 'pin' : 'pinOff'} />
          </button>
        </Show>
      </div>
    );
  };
  const content = (
    <CollapsibleBar
      id="composerRibbon"
      revealPolicy="overlay"
      {...(props.bar ? { bar: props.bar } : {})}
      class={props.class ? `compose-ribbon ${props.class}` : 'compose-ribbon'}
      label={t('mail-compose-ribbon')}
      header={<Heading />}
    >
      <Capture />
      <div class="compose-ribbon__content">
        <For each={props.tabs}>
          {(spec) => (
            <div class="compose-ribbon__panel" id={panelId(spec.id)} role="tabpanel" aria-labelledby={tabId(spec.id)} data-ribbon-tab={spec.id} hidden={state.tab() !== spec.id} inert={state.tab() !== spec.id}>
              <RibbonPanel label={tabLabel(spec)}>
                {spec.before?.()}
                <Show when={isEditorTab(spec.id) ? spec.id : undefined}>
                  {(name) => <RibbonSlot name={name()} onTarget={state.setSlot(name())} />}
                </Show>
                {spec.after?.()}
                <Show when={spec.id === (props.htmlViewTab ?? 'format')}>
                  <RibbonSlot name="html-view" onTarget={state.setSlot('htmlView')} />
                </Show>
              </RibbonPanel>
            </div>
          )}
        </For>
      </div>
    </CollapsibleBar>
  );
  return <Show when={props.mount} fallback={content}>{mount=><Portal mount={mount()}><div hidden={props.active===false} inert={props.active===false}>{content}</div></Portal>}</Show>;
}

export type BodyMode = 'plain' | 'rich' | 'html';

/** The body's mode uses the same themed icon menu as the app's view controls. */
export function BodyModeGroup(props: {
  value: () => BodyMode;
  onChange: (mode: BodyMode) => void;
  label: string;
  priority?: number;
  testId?: string;
  selectTestId?: string;
}): JSX.Element {
  return (
    <RibbonGroup label={props.label} priority={props.priority ?? 85} icon="mail" testId={props.testId ?? 'compose-group-message-type'}>
      <RibbonItem>
        <IconSelect label={props.label} value={props.value()} testId={props.selectTestId ?? 'format-toggle'} showLabel options={[
          {value:'plain',label:t('mail-compose-format-plain'),icon:'paragraph'},
          {value:'rich',label:t('mail-compose-format-rich'),icon:'paint'},
          {value:'html',label:t('mail-compose-format-html'),icon:'fileCode'},
        ]} onChange={value=>props.onChange(value as BodyMode)}/>
      </RibbonItem>
    </RibbonGroup>
  );
}
