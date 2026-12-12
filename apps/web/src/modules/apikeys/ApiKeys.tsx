import {createResource,createSignal,Show,onCleanup,onMount,type JSX} from 'solid-js';
import {t,isolate,loadCatalog} from '../../i18n';
import {ApiKeyService,type Fetcher} from './service.ts';
import {ScopeBuilder} from './ScopeBuilder.tsx';
import {createKeyExpiry,KeyExpiryField} from './KeyExpiryField.tsx';
import {readOnlyScope,toolScope,type ApiKeyRecord,type ApiKeyScope,type MintedKey} from './types.ts';
import {ToolPermissions} from './ToolPermissions.tsx';
import {AccessKeyTable,accessKeyName} from './AccessKeyTable.tsx';
import {McpKeys} from './McpKeys.tsx';
import {toast} from '../../components/toast/index.ts';
import {Icon} from '../../components/Icon.tsx';
import {ConfirmDialog} from '../../screens/Admin/shell/ConfirmDialog.tsx';
import {useEntityNavigation,useEditorGuard} from '../../screens/Settings/entityEditor.tsx';
import {PersonalAccountBoundary} from '../../screens/Settings/PersonalAccountBoundary.tsx';
import * as linked from '../../screens/Settings/linkedAccounts.css.ts';
import * as layout from '../../screens/Settings/editor.css.ts';
import * as access from './accessTable.css.ts';
import * as css from './styles.css.ts';

export interface ApiKeysProps {
  accountId:string;
  fetcher?:Fetcher;
  /** Tests inject an initial list; production fetches. */
  initialKeys?:ApiKeyRecord[];
}
export function ApiKeys(props:ApiKeysProps):JSX.Element {
  return <PersonalAccountBoundary>{()=> <OwnedApiKeys {...props}/>}</PersonalAccountBoundary>;
}
function OwnedApiKeys(props:ApiKeysProps):JSX.Element {
  onMount(() => { void loadCatalog('apikeys'); });
  const service = new ApiKeyService(props.fetcher);
  const navigation = useEntityNavigation('access');
  const [keys, { refetch }] = createResource<ApiKeyRecord[]>(() => props.initialKeys ?? service.list());
  const [confirming, setConfirming] = createSignal<ApiKeyRecord>();
  const editing = () => navigation.route().section === 'access' && navigation.route().editor?.kind === 'new';
  const refreshingList = () => { void refetch(); };
  const back = async () => {
    const fromMcp = navigation.route().editor?.id === 'mcp';
    if (await navigation.navigate({ section: 'access' })) (fromMcp ? newMcpButton : newKeyButton)?.focus();
  };
  const openEditor = (kind: 'api' | 'mcp') => void navigation.navigate({
    section: 'access', editor: { kind: 'new', ...(kind === 'mcp' ? { id: 'mcp' } : {}) },
  });
  let newKeyButton: HTMLButtonElement | undefined;
  let newMcpButton: HTMLButtonElement | undefined;
  let disposed = false;
  onCleanup(() => { disposed = true; });

  async function revoke(): Promise<void> {
    const key = confirming();
    if (!key) return;
    await service.revoke(key.prefix);
    if (disposed) return;
    setConfirming(undefined);
    await refetch();
    if (!disposed) {
      toast.success(t('apikeys-revoke-success'));
      newKeyButton?.focus();
    }
  }
  return <div class={css.managementPanel}>
    <Show when={editing()} fallback={<section class={css.section} aria-label={t('apikeys-access-heading')}>
      <div class={linked.header}>
        <div class={linked.headerText}>
          <h2 class={css.heading}>{t('apikeys-access-heading')}</h2>
          <p class={css.prose}>{t('apikeys-access-intro')}</p>
        </div>
        <div class={access.actions}>
          <button ref={newKeyButton} type="button" class={`${css.button} ${access.headerAction}`} onClick={() => openEditor('api')}>
            <Icon name="plus" />{t('apikeys-create')}
          </button>
          <button ref={newMcpButton} type="button" class={`${css.ghost} ${access.headerAction}`} onClick={() => openEditor('mcp')}>
            <Icon name="plus" />{t('apikeys-mcp-create')}
          </button>
        </div>
      </div>
      <Show when={keys.error}>
        <div class={css.row}>
          <p class={css.error} role="alert">{t('apikeys-list-error')}</p>
          <button type="button" class={css.ghost} onClick={refreshingList}>{t('common-retry')}</button>
        </div>
      </Show>
      <Show when={!keys.error && keys.latest} fallback={
        <Show when={keys.loading}><p class={css.prose} role="status">{t('common-loading')}</p></Show>
      }>{list => <AccessKeyTable keys={list()} onRevoke={setConfirming} />}</Show>
      <Show when={confirming()}>{key =>
        <ConfirmDialog open title={t('apikeys-revoke-title', { name: isolate(accessKeyName(key())) })}
          body={t('apikeys-revoke-detail')} confirmLabel={t('apikeys-revoke')} cancelLabel={t('common-cancel')}
          onCancel={() => setConfirming(undefined)} onConfirm={revoke} describeError={() => t('apikeys-error-revoke')} />
      }</Show>
    </section>}>
      <Show when={navigation.route().editor?.id === 'mcp'} fallback={
        <ApiKeyEditor accountId={props.accountId} service={service} onCreated={refreshingList} onBack={back} />
      }>
        <McpKeys accountId={props.accountId} service={service} onCreated={refreshingList} onBack={back} />
      </Show>
    </Show>
  </div>;
}
function ApiKeyEditor(props:{accountId:string;service:ApiKeyService;onCreated:()=>void;onBack:()=>Promise<unknown>}):JSX.Element {
  const initial=readOnlyScope(props.accountId);
  const expiry=createKeyExpiry();
  const [label,setLabel]=createSignal(''),[scope,setScope]=createSignal<ApiKeyScope>(initial);
  const [minted,setMinted]=createSignal<MintedKey|null>(null),[busy,setBusy]=createSignal(false),[error,setError]=createSignal('');
  let labelInput: HTMLInputElement | undefined;
  onMount(() => labelInput?.focus());
  let disposed=false;onCleanup(()=>{disposed=true;setMinted(null);});
  const guard=useEditorGuard(()=>busy()||!!minted()||!!label()||expiry.changed()||JSON.stringify(scope())!==JSON.stringify(initial),busy);
  async function create():Promise<void>{
    if(busy()||minted())return;
    if(!label().trim()){setError(t('apikeys-error-need-label'));return;}
    setError('');
    const expiresAt=expiry.expiresAt();
    if(expiresAt===undefined)return;
    setBusy(true);
    try {
      const current = scope();
      const apiTools = current.folders.kind==='all' ? current.apiTools : [];
      const required = toolScope(apiTools);
      const result = await props.service.create({ label: label().trim(), accountId: props.accountId, scope: {
        ...current, expiresAt, apiTools,
        read: current.read || required.read, send: current.send || required.send, delete: current.delete || required.delete,
        mail: current.mail || required.mail, pim: current.pim || required.pim,
      } });
      if (disposed) return;
      setMinted(result);
      setLabel('');
      setScope(initial);
      expiry.reset();
      props.onCreated();
    }
    catch(cause){if(!disposed&&!expiry.showPolicyError(cause))toast.error(cause instanceof Error?cause.message:t('apikeys-error-create'));}
    finally{if(!disposed)setBusy(false);}
  }
  async function copy(secret:string):Promise<void>{
    try{if(!navigator.clipboard)return;await navigator.clipboard.writeText(secret);if(!disposed)toast.success(t('apikeys-copied'));}catch{/* The secret remains selectable for manual copying. */}
  }
  return <section class={css.section} aria-label={t('apikeys-create')}>
    <div class={linked.header}><h2 class={css.heading}>{t('apikeys-create')}</h2><button type="button" class={css.ghost} disabled={busy()} onClick={()=>void guard.leave(async()=>{await props.onBack();})}><Icon name="back"/>{t('common-back')}</button></div>
    <p class={css.prose}>{t('apikeys-intro')}</p>
    <Show when={minted()} fallback={<form class={layout.form} onSubmit={event=>{event.preventDefault();void create();}}>
      <fieldset class={layout.fields} disabled={busy()}>
        <label class={css.field}><span class={css.subHeading}>{t('apikeys-label')}</span><input ref={labelInput} class={`${css.input} ${layout.control}`} value={label()} placeholder={t('apikeys-label-placeholder')} aria-label={t('apikeys-label-aria')} onInput={event=>setLabel(event.currentTarget.value)}/></label>
        <KeyExpiryField expiry={expiry}/>
        <ScopeBuilder scope={scope()} onChange={setScope}/>
        <details class={css.toolGroup}>
          <summary>{t('apikeys-api-tools')}</summary>
          <p class={css.meta}>{t('apikeys-api-tools-help')}</p>
          <fieldset class={layout.fields} disabled={scope().folders.kind!=='all'}>
            <ToolPermissions mode="api" selected={scope().apiTools} onChange={(id,on)=>setScope(current=>({
              ...current, apiTools:on?[...current.apiTools,id]:current.apiTools.filter(tool=>tool!==id),
            }))} />
          </fieldset>
        </details>
        <Show when={error()}><p class={css.error} role="alert">{error()}</p></Show>
        <div class={css.row}><button type="submit" class={css.button}><Icon name="key"/>{t('apikeys-create')}</button><button type="button" class={css.ghost} onClick={()=>void guard.leave(async()=>{await props.onBack();})}>{t('common-cancel')}</button></div>
      </fieldset>
    </form>}>{key=><div class={css.field} data-testid="minted-key"><p class={css.warn}>{t('apikeys-reveal-warning')}</p><code class={css.token} data-testid="minted-token" tabindex="0">{key().displayToken}</code><div class={css.row}><button type="button" class={css.ghost} aria-label={t('apikeys-copy-aria')} onClick={()=>void copy(key().displayToken)}><Icon name="copy"/>{t('apikeys-copy')}</button><button type="button" class={css.button} onClick={()=>{setMinted(null);void props.onBack();}}><Icon name="check"/>{t('apikeys-saved')}</button></div></div>}</Show>
    {guard.dialog()}
  </section>;
}
export default ApiKeys;
