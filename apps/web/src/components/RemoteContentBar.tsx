// Remote-images banner (t16 §S8/S9, e14b; compact single line since t55; on the
// shared ReaderNoticeBar frame since t110) — the
// reader affordance for the image proxy's deny-by-default remote images (SPEC
// §7.2). STANDALONE and presentational: it takes the blocked-content report,
// the message context, the policy mode and the grant/revoke callbacks as props
// and fetches nothing, so the reader wires the real `RemoteImageApi`
// (`api/remote-images.ts`). The callbacks default to no-ops so it renders and
// tests on its own.
//
// One line, always:
//   ask, blocked  — "Remote images blocked · 3 trackers removed  [Show images] [▾]"
//                   The menu holds the other grant scopes that exist today
//                   (sender / domain / all mail) and a Privacy settings link.
//   ask, allowed  — "Images shown · Undo" (revokes the grant that covers it).
//   proxy/direct  — what the policy did, plus the tracker count when known.
//   block         — blocked by policy; only the settings link (a grant would
//                   not take effect in block mode, so none is offered).
// The tracker count is shown only when it is above zero. The explanation and
// the blocked host list live in the summary's tooltip, not in the row.
// At narrow container widths the text ellipsises (full text in its tooltip)
// and secondary actions collapse to icons; Show images keeps its visible label.
//
// Copy is factual (no hype). Untrusted host names are bidi-isolated (SPEC §24).

import { Show, createMemo, createSignal, type JSX } from 'solid-js';
import { t } from '../i18n/index.ts';
import { toast } from './toast/toast.ts';
import { runRecoverable } from './recoverableAction.ts';
import { type IconName } from './Icon.tsx';
import { NoticeButton, ReaderNoticeBar, noticeCss } from './ReaderNoticeBar.tsx';
import { createContextMenu, type ContextAction } from './ContextMenu.tsx';
import type { RemoteMode } from '../api/remote-content.ts';
import {
  scopeFor,
  senderDomain,
  type BlockedContentReport,
  type GrantScope,
  type GrantScopeKind,
  type MutationOptions,
  type RemoteImageGrant,
} from '../api/remote-images.ts';

export interface RemoteContentBarProps {
  compact?:boolean;
  imageProgress?:{loaded:number;failed:number;pending:number;total:number}|undefined;
  trackerOverrideAllowed?:boolean;
  trackersAllowed?:boolean;
  trackingProtection?: boolean;
  mode?: RemoteMode;
  /** The open message id (the `single`-scope grant value). */
  emailId: string;
  /** The sender address (drives the per-sender / per-domain scopes). */
  sender: string;
  /** What the sanitizer blocked in this body (from `analyzeBlockedContent`). */
  report: BlockedContentReport;
  /** An active grant already covering this message, or `null` when blocked. */
  activeGrant?: RemoteImageGrant | null;
  /** Settled count of trackers removed beyond the HTML ones (server-decoded). */
  decodedTrackers?: { count: number; limited: boolean } | null;
  imageFailures?: {count:number;retrying:boolean}|null;
  onRetryImages?:()=>void;
  /** Persist a grant for a scope. Defaults to a no-op. */
  onGrant?: (scope: GrantScope, options?: MutationOptions) => Promise<void> | void;
  /** Revoke a grant. Defaults to a no-op. */
  onRevoke?: (scope: GrantScope, options?: MutationOptions) => Promise<void> | void;
  /** Open the per-source image rules (Always show / Ask / Never show). Shown only when given. */
  onManageHosts?: () => void;
  /** Open Settings › Privacy. The menu item is shown only when given. */
  onOpenPrivacySettings?: () => void;
}

const MENU_KINDS: GrantScopeKind[] = ['per-sender', 'per-domain', 'all'];
const isolate = (s: string): string => `⁨${s}⁩`;
const SEP = ' · ';

async function settle(v: Promise<void> | void): Promise<void> {
  if (v instanceof Promise) await v;
}

export function RemoteContentBar(props: RemoteContentBarProps): JSX.Element {
  const [pending, setPending] = createSignal(false);
  const mode = (): RemoteMode => props.mode ?? 'ask';
  const granted = (): boolean => props.activeGrant !== null && props.activeGrant !== undefined;
  const domain = createMemo(() => senderDomain(props.sender));
  const ctx = (): { emailId: string; sender: string } => ({ emailId: props.emailId, sender: props.sender });

  // Trackers removed: the ones the sanitizer classified in the HTML plus the
  // ones the server recognised after decoding. Unknown or zero: not shown.
  const trackers = createMemo(() => {
    if(props.trackersAllowed)return null;
    const decoded = props.decodedTrackers;
    const count = props.report.trackerCount + (decoded?.count ?? 0);
    return count > 0 ? { count, limited: decoded?.limited === true } : null;
  });
  const trackerText = (): string | null => {
    const tr = trackers();
    return tr === null ? null : t(tr.limited ? 'remote-banner-trackers-limited' : 'remote-banner-trackers', { count: tr.count });
  };

  const headline = createMemo(() => {
    const progress=props.imageProgress;
    if(progress&&progress.total>0)return t(progress.pending>0?(progress.failed>0?'mail-privacy-images-loading-failed':'mail-privacy-images-loading'):progress.failed>0?'mail-privacy-images-failed':'mail-privacy-images-loaded',{loaded:progress.loaded,total:progress.total,pending:progress.pending,failed:progress.failed});
    if (mode() === 'block') return t('remote-banner-blocked-policy');
    if (mode() === 'proxy') return t('remote-banner-proxied');
    if (mode() === 'direct') return t('remote-banner-direct');
    return granted() ? t('remote-banner-shown') : t('remote-banner-blocked');
  });
  const icon = (): IconName => (mode() === 'ask' && !granted()) || mode() === 'block' ? 'shield' : 'image';

  /** The explanation moved out of the row: the tooltip of the summary text. */
  const help = createMemo(() => {
    const parts = [mode() === 'ask' && !granted() ? t('remote-banner-blocked-help') : t(`remote-banner-help-${mode()}`)];
    const hosts = props.report.blockedHosts;
    if (hosts.length > 0 && !granted() && mode() !== 'proxy' && mode() !== 'direct') {
      const shown = hosts.slice(0, 8).map(isolate).join(', ');
      parts.push(t('remote-banner-hosts', { hosts: hosts.length > 8 ? `${shown}, …` : shown }));
    }
    if (trackers() !== null) parts.push(t('remote-banner-trackers-help'));
    const imagesAllowed = mode() === 'proxy' || mode() === 'direct' || (mode() === 'ask' && granted());
    if (imagesAllowed && (props.trackingProtection ?? !props.trackersAllowed) && ((props.imageFailures?.count ?? 0) > 0 || trackers() !== null)) {
      parts.push(t('remote-images-tracker-note'));
    }
    return parts.join('\n');
  });
  const fullText = (): string => [headline(), trackerText()].filter(Boolean).join(SEP);

  // t82: the write recovers by itself where that is safe (`api/recovery.ts`):
  // no toast for an attempt that later succeeds, "Retrying…" on the button only
  // after about a second, and one toast with Retry on the final failure.
  const [slow, setSlow] = createSignal<'retrying' | 'offline' | null>(null);
  const options: MutationOptions = { onSlow: setSlow };
  async function change(key: string, send: () => Promise<void> | void): Promise<void> {
    if (pending()) return;
    setPending(true);
    try {
      await runRecoverable({
        key: `remote-images:${props.emailId}:${key}`,
        run: () => settle(send()),
        message: (reason) => t('remote-change-failed', { reason }),
      });
    } finally {
      setPending(false);
      setSlow(null);
    }
  }

  function grant(kind: GrantScopeKind): Promise<void> {
    const scope = scopeFor(kind, ctx());
    return change(`grant:${kind}`, () => (props.onGrant ?? (() => undefined))(scope, options));
  }

  function undo(): Promise<void> {
    const g = props.activeGrant;
    if (g === null || g === undefined) return Promise.resolve();
    const scope = { kind: g.scopeKind, value: g.scopeValue };
    return change(`revoke:${g.scopeKind}`, () => (props.onRevoke ?? (() => undefined))(scope, options));
  }
  const slowLabel = (): string | null => (slow() === 'offline' ? t('common-waiting-online') : slow() === 'retrying' ? t('common-retrying') : null);

  const undoHelp = (): string => {
    const g = props.activeGrant;
    if (!g) return '';
    if (g.scopeKind === 'per-sender') return t('remote-banner-undo-help-per-sender', { sender: isolate(g.scopeValue) });
    if (g.scopeKind === 'per-domain') return t('remote-banner-undo-help-per-domain', { domain: isolate(g.scopeValue) });
    return t(`remote-banner-undo-help-${g.scopeKind}`);
  };

  const menuActions = createMemo<ContextAction[]>(() => {
    const items: ContextAction[] = [];
    if(props.compact){
      if(mode()==='ask'&&granted())items.push({id:'images',label:t('remote-banner-undo'),icon:'restore',disabled:pending(),run:()=>undo()});
      if(props.imageFailures&&props.imageFailures.count>0&&props.onRetryImages&&(mode()==='proxy'||(mode()==='ask'&&granted())))items.push({id:'retry',label:t('remote-images-toast-retry'),icon:'restore',disabled:pending()||props.imageFailures.retrying,run:()=>props.onRetryImages?.()});
    }
    if(props.trackerOverrideAllowed&&mode()!=='block')items.push({id:'trackers',label:t(props.trackersAllowed?'mail-privacy-trackers-block':'mail-privacy-trackers-allow'),icon:props.trackersAllowed?'shield':'eye',disabled:pending(),run:()=>change('trackers',()=>props.trackersAllowed?props.onRevoke?.({kind:'trackers-single',value:props.emailId},options):props.onGrant?.({kind:'trackers-single',value:props.emailId},options))});
    const manage = props.onManageHosts;
    if (manage && mode() !== 'block') items.push({ id: 'hosts', label: t('remote-banner-hosts-manage'), icon: 'domains', disabled: pending(), run: () => manage() });
    if (mode() === 'ask') {
      for (const kind of MENU_KINDS) {
        if (kind === 'per-sender' && props.sender === '') continue;
        if (kind === 'per-domain' && domain() === '') continue;
        const label = kind === 'per-sender'
          ? t('remote-banner-always-sender', { sender: isolate(props.sender) })
          : kind === 'per-domain'
            ? t('remote-banner-always-domain', { domain: isolate(domain()) })
            : t('remote-banner-always-all');
        items.push({ id: kind, label, icon: kind === 'all' ? 'image' : kind === 'per-domain' ? 'domains' : 'users', disabled: pending(), run: () => grant(kind) });
      }
    }
    const open = props.onOpenPrivacySettings;
    if (open) items.push({ id: 'settings', label: t('remote-banner-settings'), icon: 'privacy', separatorBefore: items.length > 0, run: () => open() });
    return items;
  });
  let menuOwner:Document|undefined;
  const menu = createContextMenu({preferenceKey:'remote-images',
    ownerDocument:()=>menuOwner,
    label: () => t('remote-banner-more'),
    scope: () => props.emailId,
    actions: menuActions,
    onError: () => toast.error(t('remote-change-failed', { reason: t('common-failure-refused') })),
  });

  // The shared notice frame (t110, ReaderNoticeBar.tsx): same row, tooltip and
  // buttons as the other reader bars. Blocked (and block mode) carries the
  // warning rule; shown / proxy / direct are neutral.
  const state = (): string => (mode() === 'ask' ? (granted() ? 'shown' : 'blocked') : mode());
  return (
    <ReaderNoticeBar
      label={t('remote-bar-label')}
      embedded={props.compact===true}
      scrollRegion="images" testid="remote-content-bar"
      state={state()}
      tone={state() === 'blocked' || state() === 'block' ? 'warning' : 'neutral'}
      icon={icon()}
      live
      tooltip={`${fullText()}\n${help()}`}
      actions={<>
        <Show when={mode() === 'ask' && !granted()}>
          <NoticeButton icon="eye" primary label={slowLabel() ?? t('remote-banner-show')} ariaLabel={t('remote-banner-show')} tooltip={t('remote-banner-show-help')} disabled={pending()} busy={slow() !== null} detachedLocal onClick={() => void grant('single')} />
        </Show>
        <Show when={!props.compact && mode() === 'ask' && granted()}>
          <NoticeButton icon="restore" label={slowLabel() ?? t('remote-banner-undo')} ariaLabel={`${t('remote-banner-undo')}: ${undoHelp()}`} tooltip={undoHelp()} disabled={pending()} detachedLocal onClick={() => void undo()} />
        </Show>
        <Show when={!props.compact && props.imageFailures && props.imageFailures.count>0 && props.onRetryImages && (mode()==='proxy'||(mode()==='ask'&&granted()))}>
          <NoticeButton icon="restore" label={props.imageFailures?.retrying?t('common-retrying'):t('remote-images-toast-retry')} tooltip={t('remote-images-toast-failed',{count:props.imageFailures?.count??0})} disabled={pending()||props.imageFailures?.retrying===true} detachedLocal onClick={()=>props.onRetryImages?.()} />
        </Show>
        <Show when={menuActions().length > 0}>
          <NoticeButton icon="chevron" menu iconOnly label={t('remote-banner-more')} haspopup="menu" expanded={menu.isOpen()} detachedLocal onClick={(event) => {const target=event.currentTarget as HTMLElement;menuOwner=target.ownerDocument;menu.toggleBelow(target);}} onKeyDown={menu.keydown} />
        </Show>
      </>}
      after={menu.menu()}
    >
      {/* Polite: announces "Images shown" after Show images, never takes focus. */}
      <span class={noticeCss.headline}>{headline()}</span>
      <Show when={trackerText()}>{(text) => <span class={noticeCss.detail}>{SEP}{text()}</span>}</Show>
    </ReaderNoticeBar>
  );
}
