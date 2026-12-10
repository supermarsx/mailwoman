import {isInternalIp} from '../../i18n/network.ts';
import { createResource, createSignal, Show, useContext, onCleanup, type JSX } from 'solid-js';
import { adminSessionGeneration } from '../../api/adminSession.ts';
import { readLoginLifecycle, setLoginBlocked } from '../../api/admin/userLifecycle.ts';
import { AdminApiError } from '../../state/slices/admin.ts';
import { adminRequest } from './shell/adminApi.ts';
import { loadCatalog, t, formatDateTime } from '../../i18n';
import * as css from '../Settings/styles.css.ts';
import { DataTable, type Column } from './shell/DataTable.tsx';
import { ConfirmDialog } from './shell/ConfirmDialog.tsx';
import { describeAdminError, Feedback } from './shell/Feedback.tsx';
import { Icon } from '../../components/Icon.tsx';
import * as sessionCss from './sessions.css.ts';
import { ShellContext } from './shell/context.ts';
import { revokeSessionBatch } from '../../api/sessionRevocation.ts';
import { adminOriginView, type AdminLinkFields } from './sessionOrigin.ts';
type Session = { handle: string; accountId: string; username: string; lastSeen: string; lastActivity?: string; clientType: string; userAgent: string; ip: string; createdAt?: string; deviceLabel?: string; clientVersion?: string } & AdminLinkFields;
type Listing = { sessions: Session[]; truncated: boolean };
type BlockTarget = { kind: 'ip'; ip: string } | { kind: 'account'; accountId: string; address: string; etag: string };
const BAN_MINUTES = [15, 60, 1440, 10080, 0] as const;
type BanMinutes = (typeof BAN_MINUTES)[number];
/** `accountId` embeds the list for one account (the account page's Sessions tab): the account filter is fixed and the filter fields are hidden. */
export function AdminSessions(props: { accountId?: string; onAccountBlocked?: () => Promise<void> } = {}): JSX.Element {
  void loadCatalog('admin');
  void loadCatalog('security'); // t112: its ids show wherever it is mounted
  const authority=adminSessionGeneration();let alive=true;onCleanup(()=>{alive=false;});
  const authorityCurrent=():boolean=>alive&&authority===adminSessionGeneration();
  const shell = useContext(ShellContext);
  const canRevoke = () => shell?.can.can('sessions.revoke') ?? true;
  const canBlockAccount = () => !shell || shell.can.can('users.read') && shell.can.can('users.flags');
  const canBlockIp = () => {
    if (!shell) return true;
    const grants = shell.can.grants();
    return shell.can.can('bans.write') && (grants.kind === 'all' ? grants.reason === 'no-rbac' :
      Array.isArray(grants.me.unscopedCapabilities) && grants.me.unscopedCapabilities.includes('bans.write'));
  };
  const [query, setQuery] = createSignal('');
  const [single, setSingle] = createSignal<Session>();
  const [domain, setDomain] = createSignal('');
  const [account, setAccount] = createSignal(props.accountId ?? '');
  const [kind, setKind] = createSignal('');
  const [preview, setPreview] = createSignal<Listing>();
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal('');
  const [selected,setSelected]=createSignal(new Set<string>());
  const [batch,setBatch]=createSignal<Session[]>();
  const [notice,setNotice]=createSignal<{text:string;problem:boolean}>();
  const [blockTarget, setBlockTarget] = createSignal<BlockTarget>();
  const [banMinutes, setBanMinutes] = createSignal<BanMinutes>(60);
  const [banReason, setBanReason] = createSignal('');
  const [sessions, { refetch }] = createResource(async () => (await adminRequest<Listing>(props.accountId ? `/sessions?accountId=${encodeURIComponent(props.accountId)}` : '/sessions')).data);
  const filter = () => ({ ...(domain() ? { domain: domain() } : {}), ...(account() ? { accountId: account() } : {}), ...(kind() ? { clientType: kind() } : {}) });
  function change(set: (value: string) => void, value: string): void { set(value); setPreview(undefined);setSelected(new Set<string>()); }
  async function run(commit: boolean): Promise<void> {
    if (!canRevoke()) return;
    setBusy(true); setError('');
    try {
      const response = await adminRequest<Listing>('/sessions/revoke', { method: 'POST', body: { filter: filter(), dryRun: !commit, ...(commit ? { handles: preview()?.sessions.map((s) => s.handle) ?? [] } : {}) } });
      if (commit) { setPreview(undefined); await refetch(); } else setPreview(response.data);
    } catch (e) { setError(e instanceof Error ? e.message : t('security-center-error')); }
    finally { setBusy(false); }
  }
  const shown = (): Session[] => {
    const q = query().trim().toLowerCase();
    const rows = preview()?.sessions ?? (sessions.error ? [] : sessions.latest?.sessions) ?? [];
    return rows.filter((row) => (!domain() || row.username.split('@').at(-1)?.toLowerCase() === domain().toLowerCase())
      && (!account() || row.accountId === account()) && (!kind() || row.clientType === kind())
      && (!q || [row.username, row.accountId, row.ip, row.userAgent, row.deviceLabel, row.originEmail, row.originDeviceLabel, row.targetEmail].some((v) => v?.toLowerCase().includes(q))));
  };
  const date = (value?: string): string => !value ? '—' : Number.isNaN(Date.parse(value)) ? value : formatDateTime(new Date(value));
  const chosen=():Session[]=>shown().filter(row=>selected().has(row.handle));
  async function revokeSelected():Promise<void>{
    const rows=batch();if(!rows||!canRevoke()||!authorityCurrent())return;setBusy(true);setError('');setNotice(undefined);
    try{
      const result=await revokeSessionBatch(rows,row=>row.handle,()=>false,async row=>{
        const response=await adminRequest<{revoked:number}>('/sessions/revoke',{method:'POST',body:{filter:{handle:row.handle},dryRun:false,handles:[row.handle]}});
        return response.data.revoked===1;
      },authorityCurrent);
      if(!authorityCurrent())return;
      setBatch(undefined);setSelected(new Set<string>());setPreview(undefined);
      setNotice({text:t('admin-session-batch-result',{revoked:result.revoked.length,failed:result.failed.length,skipped:result.skipped.length,unchanged:result.unchanged.length}),problem:result.failed.length>0||result.skipped.length>0});
      try{await refetch();}catch{if(authorityCurrent())setError(t('admin-session-refresh-failed'));}
    }finally{if(authorityCurrent())setBusy(false);}
  }
  function prepareIpBlock(row: Session): void {
    if (busy() || !canBlockIp() || !authorityCurrent() || !row.ip) return;
    setBanMinutes(60);
    setBanReason('');
    setError('');
    setNotice(undefined);
    setBlockTarget({ kind: 'ip', ip: row.ip });
  }
  async function prepareAccountBlock(row: Session): Promise<void> {
    if (busy() || !canBlockAccount() || !authorityCurrent()) return;
    setBusy(true);
    setError('');
    setNotice(undefined);
    try {
      const { data, etag } = await readLoginLifecycle(row.accountId);
      if (!authorityCurrent() || !canBlockAccount()) return;
      if (data.status !== 'active') {
        setError(t('admin-session-block-account-unavailable'));
        return;
      }
      if (!data.directoryAddress) throw new Error('Missing directory account address');
      setBlockTarget({ kind: 'account', accountId: row.accountId, address: data.directoryAddress, etag });
    } catch (cause) {
      if (authorityCurrent()) setError(describeAdminError(cause));
    } finally {
      if (authorityCurrent()) setBusy(false);
    }
  }
  async function confirmBlock(target: BlockTarget): Promise<void> {
    if (!authorityCurrent()) return;
    if (target.kind === 'ip') {
      if (!canBlockIp()) throw new AdminApiError(403, 'Missing IP-ban permission');
      const minutes = banMinutes();
      await adminRequest('/bans', { method: 'POST', body: {
        ip: target.ip, reason: banReason().trim(), expiresAt: minutes ? new Date(Date.now() + minutes * 60_000).toISOString() : null,
      } });
    } else {
      if (!canBlockAccount()) throw new AdminApiError(403, 'Missing account-block permission');
      await setLoginBlocked(target.accountId, true, target.etag);
    }
    if (!authorityCurrent()) return;
    setBlockTarget(undefined);
    setPreview(undefined);
    setSelected(new Set<string>());
    setNotice({ text: target.kind === 'ip' ? t('admin-session-block-ip-done', { ip: target.ip }) : t('admin-session-block-account-done', { account: target.address }), problem: false });
    try {
      await refetch();
      if (target.kind === 'account' && authorityCurrent()) await props.onAccountBlocked?.();
    } catch {
      if (authorityCurrent()) setError(t('admin-session-refresh-failed'));
    }
  }
  function linkedBlock(view: NonNullable<ReturnType<typeof adminOriginView>>): JSX.Element {
    const line = view.removed ? t('admin-session-linked-removed') : view.origin ? t('admin-session-linked-line', { origin: view.origin }) : view.restricted ? t('admin-session-linked-restricted') : t('admin-session-linked-line-hidden');
    return <span data-testid="linked-origin" class={sessionCss.origin}>
      <span dir="auto">{line}</span>
      <Show when={view.deviceLabel}><span>{t('admin-session-linked-device', { device: view.deviceLabel! })}</span></Show>
      <Show when={view.accountHref}><a class="btn btn--ghost" href={view.accountHref}>{t('admin-session-linked-open')}</a></Show>
    </span>;
  }
  const columns = (): Column<Session>[] => [
    {id:'select',header:t('admin-session-select'),cell:row=><input type="checkbox" checked={selected().has(row.handle)} disabled={busy()||!canRevoke()} aria-label={t('admin-session-select-account',{account:row.username})} onChange={event=>setSelected(previous=>{const next=new Set(previous);if(event.currentTarget.checked)next.add(row.handle);else next.delete(row.handle);return next;})}/>},
    { id: 'account', header: t('admin-session-account'), cell: (row) => <span class={sessionCss.cell}><strong>{row.username}</strong><p>{row.accountId}</p><Show when={adminOriginView(row)}>{view => linkedBlock(view())}</Show></span> },
    { id: 'device', header: t('admin-session-device'), cell: (row) => <span class={sessionCss.cell}>{row.deviceLabel || row.clientType || '—'} {row.clientVersion}<p>{row.userAgent || '—'}</p></span> },
    { id: 'ip', header: t('admin-session-ip'), cell: (row) => <span>{row.ip || '—'}<Show when={isInternalIp(row.ip)}><small>{t('common-network-internal')}</small></Show></span> },
    { id: 'activity', header: t('admin-session-activity'), cell: (row) => date(row.lastActivity ?? row.lastSeen) },
    { id: 'created', header: t('admin-session-created'), cell: (row) => date(row.createdAt) },
  ];
  return <section class={css.section}>
    <Show when={!props.accountId}><h2 class={css.heading}>{t('admin-nav-sessions')}</h2></Show>
    <Show when={error()}><p role="alert">{error()}</p></Show>
    <Show when={!props.accountId}>
      <label class={css.field}>{t('admin-sessions-domain')}<input class={css.input} value={domain()} onInput={(e) => change(setDomain, e.currentTarget.value)} /></label>
      <label class={css.field}>{t('admin-sessions-account')}<input class={css.input} value={account()} onInput={(e) => change(setAccount, e.currentTarget.value)} /></label>
      <label class={css.field}>{t('admin-sessions-client')}<input class={css.input} value={kind()} onInput={(e) => change(setKind, e.currentTarget.value)} /></label>
    </Show>
    <button type="button" disabled={busy() || !canRevoke()} title={shell?.can.reason('sessions.revoke') ?? undefined} onClick={() => void run(false)}>{t('admin-sessions-preview')}</button>
    <Show when={preview()}>{(review) => <><p role="status">{t('admin-sessions-count', { count: review().sessions.length })}</p><button type="button" disabled={busy() || !canRevoke() || review().sessions.length === 0} onClick={() => void run(true)}>{t('admin-sessions-confirm')}</button></>}</Show>
    <Show when={(preview() ?? (sessions.error ? undefined : sessions.latest))?.truncated}><p>{t('admin-sessions-truncated')}</p></Show>
    <Feedback kind={notice()?.problem?'error':'success'} as="toast" message={notice()?.text}/>
    <Show when={canRevoke()}><div class={css.actions}><label><input type="checkbox" aria-label={t('admin-session-select-visible')} checked={shown().length>0&&chosen().length===shown().length} disabled={busy()||shown().length===0} onChange={event=>setSelected(event.currentTarget.checked?new Set(shown().map(row=>row.handle)):new Set<string>())}/>{t('admin-session-select-visible')}</label><button type="button" disabled={busy()||chosen().length===0} onClick={()=>setBatch(chosen())}>{t('admin-session-revoke-selected',{count:chosen().length})}</button></div></Show>
    <DataTable caption={t('admin-session-mailbox-title')} columns={columns()} rows={shown()} rowKey={(row) => row.handle}
      state={sessions.error ? 'error' : sessions.loading && !sessions.latest ? 'loading' : 'ready'}
      errorText={t('security-center-error')} onRetry={() => void refetch()} emptyText={t('admin-session-empty')}
      search={{ label: t('admin-session-search'), value: query(), onSearch: value=>{setQuery(value);setSelected(new Set<string>());} }}
      rowActions={(row) => <>
        <button type="button" class="btn" disabled={busy() || !canRevoke()} aria-label={t('admin-session-revoke-account', { account: row.username })} title={t('admin-session-revoke-account', { account: row.username })} onClick={() => setSingle(row)}><Icon name="close" /></button>
        <Show when={canBlockIp() && row.ip}>
          <button type="button" class="btn" disabled={busy()} aria-label={t('admin-session-block-ip', { ip: row.ip })} title={t('admin-session-block-ip', { ip: row.ip })} onClick={() => prepareIpBlock(row)}><Icon name="shieldAlert" /></button>
        </Show>
        <Show when={canBlockAccount()}>
          <button type="button" class="btn" disabled={busy()} aria-label={t('admin-users-block-for', { account: row.username })} title={t('admin-users-block-for', { account: row.username })} onClick={() => void prepareAccountBlock(row)}><Icon name="lock" /></button>
        </Show>
      </>} />
    <Show when={blockTarget()} keyed>{target => (
      <ConfirmDialog open
        title={target.kind === 'ip' ? t('admin-session-block-ip-title', { ip: target.ip }) : t('admin-session-block-account-title', { account: target.address })}
        body={t(target.kind === 'ip' ? 'admin-session-block-ip-body' : 'admin-session-block-account-body')}
        confirmLabel={t(target.kind === 'ip' ? 'admin-obs-ban-btn' : 'admin-users-lifecycle-block-confirm')}
        onCancel={() => setBlockTarget(undefined)} onConfirm={() => confirmBlock(target)}>
        <Show when={target.kind === 'ip'}>
          <label class={css.field}>{t('admin-session-block-ip-duration')}
            <select class={css.input} value={banMinutes()} onChange={event => {
              const value = Number(event.currentTarget.value);
              const minutes = BAN_MINUTES.find(option => option === value);
              if (minutes !== undefined) setBanMinutes(minutes);
            }}>
              <option value="15">{t('admin-session-block-ip-quarter-hour')}</option>
              <option value="60">{t('admin-session-block-ip-hour')}</option>
              <option value="1440">{t('admin-session-block-ip-day')}</option>
              <option value="10080">{t('admin-session-block-ip-week')}</option>
              <option value="0">{t('admin-obs-ban-permanent')}</option>
            </select>
          </label>
          <label class={css.field}>{t('admin-obs-ban-reason')}<input class={css.input} maxLength={512} value={banReason()} onInput={event => setBanReason(event.currentTarget.value)} /></label>
        </Show>
      </ConfirmDialog>
    )}</Show>
    <ConfirmDialog open={batch()!==undefined} title={t('admin-session-revoke-selected',{count:batch()?.length??0})} body={t('admin-session-batch-confirm')} confirmLabel={t('admin-session-batch-confirm-button')} onCancel={()=>setBatch(undefined)} onConfirm={revokeSelected}/>
    <ConfirmDialog open={single() !== undefined} title={t('admin-session-revoke-account', { account: single()?.username ?? '' })}
      body={t('admin-session-revoke-help')} confirmLabel={t('admin-session-revoke')} onCancel={() => setSingle(undefined)}
      onConfirm={async () => { const row = single(); if (!row || !canRevoke()) return;
        await adminRequest('/sessions/revoke', { method: 'POST', body: { filter: { handle: row.handle }, dryRun: false, handles: [row.handle] } });
        setSingle(undefined); setPreview(undefined); await refetch(); }} />
  </section>;
}
