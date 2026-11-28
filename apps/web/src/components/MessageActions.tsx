import {rowActionLayout,type RowActionId} from '../state/rowActionLayout.ts';
import {settings} from '../api/settings.ts';
import {replacesArchive} from '../state/smartArchive.ts';
import {smartArchiveAction} from './smartArchiveActions.ts';
import {loadCatalog} from '../i18n/catalog.ts';
void loadCatalog('snooze');
import {followUpActions} from './followUpActions.ts';
import {createContextMenu} from './ContextMenu.tsx';
import {requestDraftMessagePreview} from './compose/draftPreview.ts';
import {configuredSnoozePresets,resolveSnooze,snoozePresetLabel,snoozeZone,snoozeWeekStart,type SnoozePreset} from '../state/snooze.ts';
import {requestCustomSnooze} from './SnoozeDialog.tsx';
import { Icon, tagIconName } from './Icon.tsx';
import { createSignal, For, onCleanup, onMount, Show, type JSX } from 'solid-js';
import { useApp } from '../state/context.ts';
import {formatDateTime,t} from '../i18n/index.ts';
import { rowActionsMode, type RowActionsMode } from '../state/mailFeatures.ts';
import * as a11y from './mailA11y.css.ts';
import * as css from './messageRow.css.ts';
import type { Email } from '../api/jmap-types.ts';
import { ACTION_ICONS, snoozePresetIcon } from '../actionIcons.ts';

// The per-row action cluster (plan §1.5): pin, snooze (with presets), label
// (tag registry), follow-up, archive, delete. Each action goes through the mail
// slice. Pin, snooze, label, follow-up, archive and delete each raise the
// shared undo toast; Unsnooze does not.
//
// Layout is in messageRow.css.ts. With a hovering pointer the cluster appears
// over the row on hover or focus; without one (touch, the phone layout) it is
// opened and closed by the "More actions" button, which is why that button is
// a sibling of `.msg-actions` and not inside it. Opening it that way moves
// focus to the first action; closing it hands focus back to the button.
//
// `mail.rowActionsMode` picks the presentation: 'open' (the above), 'hover'
// (the same reveal, but compact: flag, archive and delete plus a More button
// that expands pin, snooze and label; on touch it behaves like 'click'),
// 'click' (the toggle on every pointer type, cluster or context menu opens on
// click) and 'off' (no row controls; only the follow-up mark stays).
// The follow-up menu uses its own configurable reminder presets. A message with a follow-up carries a small mark
// on its row, outside the cluster, so the state shows while the cluster is shut.

/** Snooze presets → absolute ISO times, computed at click. The `labelId` is a
 *  mail catalog id resolved with `t()` at render (kept out of the pure time math
 *  so this stays trivially testable). */
type SnoozeChoice=SnoozePreset&{labelId:string;at:string};
let cachedChoices:{rules:SnoozePreset[];minute:number;zone:string;weekStart:number;rows:SnoozeChoice[]}|undefined;
export function snoozePresets(now=new Date()):SnoozeChoice[]{
  const rules=configuredSnoozePresets(),minute=Math.floor(now.getTime()/60000),zone=snoozeZone(),weekStart=snoozeWeekStart();
  if(cachedChoices?.rules===rules&&cachedChoices.minute===minute&&cachedChoices.zone===zone&&cachedChoices.weekStart===weekStart)return cachedChoices.rows;
  const rows=rules.flatMap(preset=>{if(!preset.enabled)return [];const at=resolveSnooze(preset,now,zone,weekStart);return at?[{...preset,labelId:preset.id==='later'?'mail-snooze-later':preset.kind==='hours'?'snooze-kind-hours':preset.kind==='days'?'snooze-kind-days':`mail-snooze-${preset.kind}`,at}]:[];});
  cachedChoices={rules,minute,zone,weekStart,rows};return rows;
}

export function MessageActions(props: { email: Email; onMore?:(event:MouseEvent)=>void; contextOpen?:boolean }): JSX.Element {
  const app = useApp();
  const [menu, setMenu] = createSignal<'none' | 'snooze' | 'tag'>('none');
  // Whether the "More actions" toggle has the cluster open (touch / phone).
  const [open, setOpen] = createSignal(false);
  // 'hover' mode: whether the More button has expanded the secondary actions.
  const [expanded, setExpanded] = createSignal(false);
  // Where hovering cannot reveal anything, 'hover' means 'click'.
  const [touch, setTouch] = createSignal(false);
  onMount(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(hover: none), (max-width: 760px)');
    setTouch(query.matches);
    const listener = (): void => { setTouch(query.matches); };
    query.addEventListener?.('change', listener);
    onCleanup(() => { query.removeEventListener?.('change', listener); });
  });
  const mode = (): RowActionsMode => {
    const configured = rowActionsMode();
    return configured === 'hover' && touch() ? 'click' : configured;
  };
  const compact = () => mode() === 'hover';

  const id = () => props.email.id;
  const pinned = () => props.email.pinned === true;
  const hasFollowUp = () => props.email.followUpAt != null;
  const followUp=createContextMenu({label:()=>t('mail-flag'),scope:id,actions:()=>followUpActions(async until=>{await app.setFollowUp(id(),until);closeAll();toggleEl?.focus();},hasFollowUp(),()=>app.completeFollowUp(id())),onError:()=>app.showToast('error',t('mail-context-failed'))});
  const hasKeyword = (kw: string) => props.email.keywords?.[kw] === true;

  function toggleMenu(which: 'snooze' | 'tag'): void {
    setMenu((m) => (m === which ? 'none' : which));
  }

  function closeAll(): void {
    setMenu('none');
    setOpen(false);
    setExpanded(false);
  }

  let wrapper: HTMLDivElement | undefined;
  let toggleEl: HTMLButtonElement | undefined;
  let clusterEl: HTMLDivElement | undefined;

  /** Open the cluster from its toggle and put focus on its first action. */
  function openFromToggle(): void {
    setOpen(true);
    clusterEl?.querySelector<HTMLElement>('button')?.focus();
  }

  /** Escape closes an open menu first, then the cluster, and puts focus back on
   *  the control that opened it. Not handled (so not swallowed) when nothing here
   *  is open. */
  function onKeyDown(e: KeyboardEvent): void {
    if (e.key !== 'Escape') return;
    if (menu() !== 'none') {
      const opener = wrapper?.querySelector<HTMLElement>('[aria-haspopup="menu"][aria-expanded="true"]');
      setMenu('none');
      opener?.focus();
    } else if (open()) {
      setOpen(false);
      toggleEl?.focus();
    } else if (expanded()) {
      setExpanded(false);
      wrapper?.querySelector<HTMLElement>('[data-testid="msg-actions-expand"]')?.focus();
    } else {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
  }

  /** Focus leaving the row's actions for somewhere else closes what was open. */
  function onFocusOut(e: FocusEvent): void {
    const next = e.relatedTarget;
    if (next instanceof Node && wrapper?.contains(next) === true) return;
    closeAll();
  }

  const configuredMore=createContextMenu({preferenceKey:'message-more',label:()=>t('mail-more-actions'),scope:()=>`${app.accountId()}:${id()}:${JSON.stringify(settings()['mail.rowActions']?.value)}`,onError:()=>app.showToast('error',t('mail-context-failed')),actions:()=>{
   const messageId=id();
   const actions={
    'view-draft':{id:'view-draft',icon:'eye' as const,label:t('mail-draft-view'),disabled:!hasKeyword('$draft'),run:()=>requestDraftMessagePreview(messageId)},
    pin:{id:'pin',icon:pinned()?ACTION_ICONS.unpin:ACTION_ICONS.pin,label:t(pinned()?'mail-unpin':'mail-pin'),run:()=>app.pinMessage(messageId,!pinned())},
    snooze:{id:'snooze',icon:ACTION_ICONS.snooze,label:t('mail-snooze'),run:()=>{},children:[{id:'custom',label:t('snooze-custom'),icon:'snoozePick' as const,run:()=>requestCustomSnooze(until=>app.snoozeMessage(messageId,until))},...snoozePresets().map(preset=>({id:preset.id,label:snoozePresetLabel(preset),icon:snoozePresetIcon(preset.labelId),run:()=>{const at=resolveSnooze(preset);if(at)return app.snoozeMessage(messageId,at);}})),...(props.email.snoozedUntil?[{id:'unsnooze',label:t('mail-unsnooze'),icon:ACTION_ICONS.unsnooze,run:()=>app.unsnoozeMessage(messageId)}]:[])]},
    label:{id:'label',icon:'tag' as const,label:t('mail-label'),run:()=>{},children:app.tags().map(tag=>({id:tag.id,label:tag.name,icon:tagIconName(tag.icon),checked:hasKeyword(tag.id),run:()=>hasKeyword(tag.id)?app.removeTag(messageId,tag.id):app.applyTag(messageId,tag.id)}))},
    flag:{id:'flag',icon:ACTION_ICONS.followUp,label:t('mail-flag'),run:()=>{},children:followUpActions(until=>app.setFollowUp(messageId,until),hasFollowUp(),()=>app.completeFollowUp(messageId))},
    archive:{id:'archive',icon:replacesArchive()?'smartArchive' as const:ACTION_ICONS.archive,label:t(replacesArchive()?'mail-smart-archive':'mail-archive'),run:()=>app.archiveMessage(messageId)},
    'smart-archive':smartArchiveAction(app,messageId),
    delete:{id:'delete',icon:'delete' as const,label:t('mail-delete'),run:()=>app.trashMessage(messageId)},
   };return rowActionLayout().more.map(id=>actions[id]);
  }});
  const actionButtons:Record<RowActionId,()=>JSX.Element>={
    'view-draft':()=>(<Show when={props.email.keywords?.['$draft']}><button type="button" class={`msg-actions__btn ${css.actionBtn} ${a11y.iconButton}`} aria-label={t('mail-draft-view')} title={t('mail-draft-view')} onClick={()=>requestDraftMessagePreview(id())}><Icon name="eye"/></button></Show>),
    'pin':()=>(<button
          type="button"
          class={`msg-actions__btn ${css.actionBtn} ${a11y.iconButton}`}
          classList={{ [css.actionSecondary]: compact() && !expanded() && !rowActionLayout().customized }}
          aria-label={pinned() ? t('mail-unpin') : t('mail-pin')}
          aria-pressed={pinned()}
          onClick={() => void app.pinMessage(id(), !pinned())}
        >
          <Icon name={pinned() ? ACTION_ICONS.unpin : ACTION_ICONS.pin} />
        </button>),
    'snooze':()=>(<div class={`msg-actions__wrap ${css.menuWrap}`} classList={{ [css.actionSecondary]: compact() && !expanded() && !rowActionLayout().customized }}>
          <button
            type="button"
            class={`msg-actions__btn ${css.actionBtn} ${a11y.iconButton}`}
            aria-label={t('mail-snooze')}
            aria-haspopup="menu"
            aria-expanded={menu() === 'snooze'}
            onClick={() => toggleMenu('snooze')}
          >
            <Icon name={ACTION_ICONS.snooze} />
          </button>
          <Show when={menu() === 'snooze'}>
            <div class={`msg-menu ${css.menu}`} role="menu" aria-label={t('mail-snooze-menu')}>
              <button type="button" role="menuitem" class={`msg-menu__item ${css.menuItem} ${a11y.focusable}`} onClick={()=>{const messageId=id();closeAll();requestCustomSnooze(until=>app.snoozeMessage(messageId,until));}}><Icon name="snoozePick"/>{t('snooze-custom')}</button>
              <For each={snoozePresets()}>
                {(p) => (
                  <button
                    type="button"
                    role="menuitem"
                    title={formatDateTime(p.at)}
                    class={`msg-menu__item ${css.menuItem} ${a11y.focusable}`}
                    onClick={() => {
                      closeAll();
                      const at=resolveSnooze(p);if(at)void app.snoozeMessage(id(),at);
                    }}
                  >
                    <Icon name={snoozePresetIcon(p.labelId)} />{snoozePresetLabel(p)}
                  </button>
                )}
              </For>
              <Show when={props.email.snoozedUntil != null}>
                <button
                  type="button"
                  role="menuitem"
                  class={`msg-menu__item ${css.menuItem} ${a11y.focusable}`}
                  onClick={() => {
                    closeAll();
                    void app.unsnoozeMessage(id());
                  }}
                >
                  <Icon name={ACTION_ICONS.unsnooze} />{t('mail-unsnooze')}
                </button>
              </Show>
            </div>
          </Show>
        </div>),
    'label':()=>(<div class={`msg-actions__wrap ${css.menuWrap}`} classList={{ [css.actionSecondary]: compact() && !expanded() && !rowActionLayout().customized }}>
          <button
            type="button"
            class={`msg-actions__btn ${css.actionBtn} ${a11y.iconButton}`}
            aria-label={t('mail-label')}
            aria-haspopup="menu"
            aria-expanded={menu() === 'tag'}
            onClick={() => toggleMenu('tag')}
          >
            <Icon name="tag" />
          </button>
          <Show when={menu() === 'tag'}>
            <div class={`msg-menu ${css.menu}`} role="menu" aria-label={t('mail-labels-menu')}>
              <For each={app.tags()}>
                {(tag) => {
                  const on = () => hasKeyword(tag.id);
                  return (
                    <button
                      type="button"
                      role="menuitemcheckbox"
                      aria-checked={on()}
                      class={`msg-menu__item ${css.menuItem} ${a11y.focusable}`}
                      onClick={() => {
                        closeAll();
                        if (on()) void app.removeTag(id(), tag.id);
                        else void app.applyTag(id(), tag.id);
                      }}
                    >
                      <span class={`msg-menu__swatch ${css.swatch}`} style={{ 'background-color': tag.color }} />
                      <Icon name={tagIconName(tag.icon)} /> {tag.name}
                      <Show when={on()}> <Icon name="check" /></Show>
                    </button>
                  );
                }}
              </For>
            </div>
          </Show>
        </div>),
    'flag':()=>(<button
          type="button"
          class={`msg-actions__btn ${css.actionBtn} ${a11y.iconButton}`}
          aria-label={hasFollowUp() ? t('mail-clear-flag') : t('mail-flag')}
          aria-pressed={hasFollowUp()}
          aria-haspopup="menu" aria-expanded={followUp.isOpen()}
          onClick={event=>followUp.toggleBelow(event.currentTarget)}
        >
          <Icon name={ACTION_ICONS.followUp} />
        </button>),
    'archive':()=>(<button
          type="button"
          class={`msg-actions__btn ${css.actionBtn} ${a11y.iconButton}`}
          aria-label={t(replacesArchive()?'mail-smart-archive':'mail-archive')}
          onClick={() => void app.archiveMessage(id())}
        >
          <Icon name={replacesArchive()?'smartArchive':ACTION_ICONS.archive} />
        </button>),
    'smart-archive':()=>(<button type="button" class={`msg-actions__btn ${css.actionBtn} ${a11y.iconButton}`} aria-label={t('mail-smart-archive')} onClick={()=>void app.smartArchiveMessage(id())}><Icon name="smartArchive"/></button>),
    'delete':()=>(<button
          type="button"
          class={`msg-actions__btn ${css.actionBtn} ${a11y.iconButton}`}
          aria-label={t('mail-delete')}
          onClick={() => void app.trashMessage(id())}
        >
          <Icon name="delete" />
        </button>)
  };
  return (
    <div
      class={`msg-more ${css.more}`}
      ref={wrapper}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={onKeyDown}
      onFocusOut={onFocusOut}
    >
      <Show when={mode() !== 'off'}>
      <button
        type="button"
        ref={toggleEl}
        class={`msg-more__toggle ${css.moreToggle} ${a11y.focusable}`}
        classList={{ [css.moreToggleAlways]: mode() === 'click' }}
        aria-label={t('mail-more-actions')}
        aria-expanded={props.onMore?props.contextOpen:open()}
        aria-haspopup={props.onMore?'menu':undefined}
        data-testid="msg-more-toggle"
        onClick={event => props.onMore ? props.onMore(event) : (open() ? closeAll() : openFromToggle())}
      >
        <Icon name={open() ? 'close' : 'more'} />
      </button>
      </Show>

      <Show when={props.email.keywords?.['mw-followup-completed']===true}><span class={css.followUpMark} role="img" aria-label={t('mail-follow-up-finished')} data-testid="msg-finished-mark"><Icon name="check"/></span></Show>
      <Show when={hasFollowUp()}>
        <span
          class={`msg-followup ${css.followUpMark}`}
          role="img"
          aria-label={t('mail-flag')}
          data-testid="msg-followup-mark"
        >
          <Icon name={ACTION_ICONS.followUp} />
        </span>
      </Show>

      <Show when={mode() !== 'off'}>
      <div
        ref={clusterEl}
        class={`msg-actions ${css.actions} ${css.actionsFade}`}
        classList={{
          [css.actionsOpen]: open() || menu() !== 'none' || configuredMore.isOpen(),
          [css.actionsOnClick]: mode() === 'click',
          [css.actionsOnClickOpen]: mode() === 'click' && (open() || menu() !== 'none' || configuredMore.isOpen()),
        }}
        data-mode={mode()}
        role="group"
        aria-label={t('mail-more-actions')}
      >
        <Show when={compact()&&!rowActionLayout().customized}>
          <button
            type="button"
            class={`msg-actions__btn ${css.actionBtn} ${css.actionExpand} ${a11y.iconButton}`}
            aria-label={t('mail-row-actions-expand')}
            aria-expanded={expanded()}
            aria-haspopup="true"
            data-testid="msg-actions-expand"
            onClick={() => setExpanded((v) => !v)}
          >
            <Icon name="more" />
          </button>
        </Show>
        <For each={rowActionLayout().quick}>{action=>actionButtons[action]()}</For>
        <Show when={rowActionLayout().more.length>0&&configuredMore.hasActions()}><button type="button" class={`msg-actions__btn ${css.actionBtn} ${a11y.iconButton}`} aria-label={t('mail-more-actions')} aria-haspopup="menu" aria-expanded={configuredMore.isOpen()} onClick={event=>configuredMore.toggleBelow(event.currentTarget)}><Icon name="more"/></button></Show>
      </div>
      </Show>
      {followUp.menu()}{configuredMore.menu()}
    </div>
  );
}
