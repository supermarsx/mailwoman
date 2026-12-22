// The add / edit form of one SSO backend, on its dedicated route page
// (SettingsFormPage with `frame: 'none'`, t32-cfg UX3-UX7).
//
// One form for both protocols: the OIDC group shows while the protocol is OIDC,
// the SAML group while it is SAML (`when`). Every field has one sentence of help
// and a link into docs/admin/sso.md. Addresses this server answers on (the OIDC
// callback, the SAML ACS and entity id) may be left empty: the form fills in
// this server's own address when it saves, and the help says which one.
//
// Secrets are write-only: the client secret (OIDC) and the service provider key
// (SAML) show whether one is stored and are sent only when something is typed.

import { createMemo, createSignal, For, Show, type JSX } from 'solid-js';
import { t, isolate } from '../../../i18n';
import { basePath } from '../../../api/basePath.ts';
import { SsoAdminError, type ClaimMap, type FirstLoginPolicy, type SsoBackendInput, type SsoBackendRow, type SsoConfig, type SsoFieldProblem, type SsoKind } from '../../../modules/sso';
import { AdminProblemError } from '../shell/adminApi.ts';
import { Feedback } from '../shell/Feedback.tsx';
import { Icon } from '../shell/icons.tsx';
import * as shellCss from '../shell/shell.css.ts';
import { SettingsFormPage, type FieldRenderContext, type SettingField, type SettingsGroup, type SettingsLoad } from '../shell/templates/SettingsFormPage.tsx';
import * as ux from '../shell/ux.css.ts';
import { ListEditor } from '../shell/ListEditor.tsx';
import { adminDocsHref } from '../shell/docsLink.ts';
import { CertList } from './CertList.tsx';
import { MetadataImport } from './MetadataImport.tsx';

const AREA = 'sso';
export const DEFAULT_NAMEID = 'urn:oasis:names:tc:SAML:2.0:nameid-format:persistent';
const NAMEID_FORMATS = [
  DEFAULT_NAMEID,
  'urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress',
  'urn:oasis:names:tc:SAML:2.0:nameid-format:transient',
  'urn:oasis:names:tc:SAML:1.1:nameid-format:unspecified',
];
const ID_PATTERN = '[a-z0-9][a-z0-9-]{0,62}';
const DOMAIN = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/** This server's address for a backend path (`/api/sso/<id>/<leaf>`). */
export function ownAddress(id: string, leaf: 'callback' | 'acs' | 'metadata', origin: string = location.origin, base: string = basePath()): string {
  return `${origin}${base}/api/sso/${encodeURIComponent(id)}/${leaf}`;
}

/** The form field a server problem (`config.issuerUrl`, ...) belongs to. */
const PROBLEM_FIELD: Record<string, string> = {
  id: 'id',
  displayName: 'displayName',
  scope: 'domain',
  kind: 'kind',
  secret: 'samlKey',
  'config.issuerUrl': 'issuerUrl',
  'config.clientId': 'clientId',
  'config.redirectUrl': 'redirectUrl',
  'config.scopes': 'oidcScopes',
  'config.requireVerifiedEmail': 'requireVerifiedEmail',
  'config.idpSsoUrl': 'idpSsoUrl',
  'config.idpSloUrl': 'idpSloUrl',
  'config.idpMetadataUrl': 'idpMetadataUrl',
  'config.idpSigningCertsPem': 'idpCerts',
  'config.spEntityId': 'spEntityId',
  'config.acsUrl': 'acsUrl',
  'config.nameidFormat': 'nameidFormat',
  'config.wantAssertionsSigned': 'wantAssertionsSigned',
  'config.spEncryptionCertPem': 'spEncryptionCertPem',
};

/** The label of a form field, for a problem named by it. */
const FIELD_LABEL: Record<string, () => string> = {
  id: () => t('admin-sso-id'),
  displayName: () => t('admin-sso-display-name'),
  domain: () => t('admin-sso-domain'),
  kind: () => t('admin-sso-kind'),
  samlKey: () => t('admin-sso-sp-key'),
  issuerUrl: () => t('admin-sso-issuer'),
  clientId: () => t('admin-sso-client-id'),
  redirectUrl: () => t('admin-sso-redirect'),
  oidcScopes: () => t('admin-sso-scopes'),
  requireVerifiedEmail: () => t('admin-sso-require-verified-email'),
  idpSsoUrl: () => t('admin-sso-idp-sso-url'),
  idpSloUrl: () => t('admin-sso-idp-slo-url'),
  idpMetadataUrl: () => t('admin-sso-idp-metadata-url'),
  idpCerts: () => t('admin-sso-idp-certs'),
  spEntityId: () => t('admin-sso-sp-entity-id'),
  acsUrl: () => t('admin-sso-acs-url'),
  nameidFormat: () => t('admin-sso-nameid-format'),
  wantAssertionsSigned: () => t('admin-sso-want-signed'),
  spEncryptionCertPem: () => t('admin-sso-sp-encryption-cert'),
};

/** The sentence for a server problem: by its code, else the server's own detail. */
const PROBLEM_TEXT: Record<string, () => string> = {
  required: () => t('admin-ux-err-required'),
  invalid_url: () => t('admin-ux-err-url'),
  issuer_query: () => t('admin-sso-err-issuer-query'),
  openid_scope: () => t('admin-sso-scopes-openid'),
  cert_required: () => t('admin-sso-cert-required'),
  saml_encryption_key_invalid: () => t('admin-sso-sp-key-help'),
  saml_encryption_cert_invalid: () => t('admin-sso-sp-encryption-cert-help'),
  unsigned_assertions: () => t('admin-sso-err-unsigned'),
  id_pattern: () => t('admin-sso-id-pattern'),
  scope_invalid: () => t('admin-sso-domain-invalid'),
};

/** A server problem as the form shows it: the form field id (if any), its label and the sentence. */
export function ssoProblem(p: SsoFieldProblem): { fieldId: string | undefined; label: string; text: string } {
  const fieldId = PROBLEM_FIELD[p.field];
  const label = fieldId !== undefined ? (FIELD_LABEL[fieldId]?.() ?? p.field) : p.field;
  const text = (p.code !== undefined ? PROBLEM_TEXT[p.code]?.() : undefined) ?? p.message;
  return { fieldId, label, text };
}

/** The server's problems with a provider, as a list (`row.problems` or a refused save). */
export function SsoProblems(props: { problems: readonly SsoFieldProblem[]; notOffered?: boolean }): JSX.Element {
  return (
    <Show when={props.problems.length > 0 || props.notOffered}>
      <div class={[shellCss.feedback, shellCss.feedbackErr].join(' ')} role="status" data-testid="sso-problems">
        <Icon name="alert" />
        <div>
          <Show when={props.notOffered}>
            <p>{t('admin-sso-not-offered-note')}</p>
          </Show>
          <Show when={props.problems.length > 0}>
            <p>{t('admin-sso-problems-title')}</p>
            <ul>
              <For each={props.problems}>
                {(p) => {
                  const shown = ssoProblem(p);
                  return <li>{t('admin-sso-problem', { field: isolate(shown.label), message: shown.text })}</li>;
                }}
              </For>
            </ul>
          </Show>
        </div>
      </div>
    </Show>
  );
}

/** The form values of a backend (or of a new one). */
export function ssoValues(row: SsoBackendRow | null): Record<string, unknown> {
  const c = row?.config ?? null;
  const oidc = c?.kind === 'oidc' ? c : null;
  const saml = c?.kind === 'saml' ? c : null;
  const scope = row?.scope ?? 'deployment';
  const claims: Partial<ClaimMap> = row?.claimMap ?? {};
  const secret = row?.hasSecret ? { set: true } : undefined;
  return {
    id: row?.id ?? '',
    displayName: row?.displayName ?? '',
    kind: c?.kind ?? 'oidc',
    scopeKind: scope.startsWith('domain:') ? 'domain' : 'deployment',
    domain: scope.startsWith('domain:') ? scope.slice('domain:'.length) : '',
    enabled: row?.enabled ?? true,
    firstLoginPolicy: c?.firstLoginPolicy ?? 'allowlist',
    issuerUrl: oidc?.issuerUrl ?? '',
    clientId: oidc?.clientId ?? '',
    oidcSecret: oidc ? secret : undefined,
    redirectUrl: oidc?.redirectUrl ?? '',
    oidcScopes: oidc?.scopes ?? ['openid', 'email', 'profile'],
    federatedLogout: oidc?.federatedLogout ?? false,
    requireVerifiedEmail: oidc?.requireVerifiedEmail ?? true,
    spEntityId: saml?.spEntityId ?? '',
    acsUrl: saml?.acsUrl ?? '',
    idpMetadataXml: saml?.idpMetadataXml ?? '',
    idpSsoUrl: saml?.idpSsoUrl ?? '',
    idpSloUrl: saml?.idpSloUrl ?? '',
    idpCerts: saml?.idpSigningCertsPem ?? [],
    idpMetadataUrl: saml?.idpMetadataUrl ?? '',
    wantAssertionsSigned: saml?.wantAssertionsSigned ?? true,
    wantEncrypted: saml?.wantEncrypted ?? false,
    spEncryptionCertPem: saml?.spEncryptionCertPem ?? '',
    nameidFormat: saml?.nameidFormat ?? DEFAULT_NAMEID,
    samlKey: saml ? secret : undefined,
    claimEmail: claims.email ?? 'email',
    claimUsername: claims.username ?? 'preferred_username',
    claimDisplay: claims.display ?? 'name',
    claimGroups: row === null ? 'groups' : (claims.groups ?? ''),
  };
}

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/** Authentik's per-provider issuer includes the app slug and trailing slash. */
export function authentikEndpoint(address: string, slug: string, saml: boolean): string | undefined {
  const base = address.trim();
  if (!/^https:\/\/[^/]/i.test(base) || /[?#@\\\s]/.test(base) || !/^[a-zA-Z0-9_-]+$/.test(slug)) return;
  try {
    const url = new URL(base);
    if (/\/application\/(o|saml)(\/|$)/.test(url.pathname)) return;
    if (saml) return url.href.replace(/\/+$/, '') + '/application/saml/' + slug + '/metadata/';
    return url.href.replace(/\/+$/, '') + '/application/o/' + slug + '/';
  } catch { return; }
}

function AuthentikSetup(ctx: FieldRenderContext): JSX.Element {
  const [address, setAddress] = createSignal('');
  const [slug, setSlug] = createSignal('mailwoman');
  const saml = () => ctx.values.kind === 'saml';
  const endpoint = () => authentikEndpoint(address(), slug().trim(), saml());
  const id = () => str(ctx.values.id) || 'authentik';
  const callback = () => str(ctx.values.redirectUrl) || ownAddress(id(), 'callback');
  const apply = () => {
    const url = endpoint();
    if (!url || ctx.disabled || (!saml() && ctx.values.oidcSecret)) return;
    ctx.setValues({
      id: id(), displayName: str(ctx.values.displayName) || 'Authentik',
      ...(saml()
        ? { idpMetadataUrl: url, wantAssertionsSigned: true }
        : { issuerUrl: url, oidcScopes: ['openid', 'email', 'profile'], requireVerifiedEmail: true }),
    });
  };
  return <details>
    <summary id={ctx.id} aria-describedby={ctx.describedBy}>Authentik</summary>
    <div class={ux.fieldBlock}>
      <Show when={saml()} fallback={<><p>{t('admin-sso-authentik-help')}</p><p>{t('admin-sso-authentik-guide')}</p></>}>
        <p>{t('admin-sso-authentik-saml')}</p>
        <div>{t('admin-sso-acs-url')} <code dir="ltr">{str(ctx.values.acsUrl) || ownAddress(id(), 'acs')}</code></div>
        <div>{t('admin-sso-sp-entity-id')} <code dir="ltr">{str(ctx.values.spEntityId) || ownAddress(id(), 'metadata')}</code></div>
      </Show>
      <label>{t('admin-sso-authentik-address')}
        <input type="text" inputmode="url" class={ux.control} dir="ltr" disabled={ctx.disabled}
          placeholder="https://auth.example.org" value={address()} onInput={e=>setAddress(e.currentTarget.value)}/>
      </label>
      <label>{t('admin-sso-authentik-slug')}
        <input class={ux.control} dir="ltr" disabled={ctx.disabled} value={slug()} onInput={e=>setSlug(e.currentTarget.value)}/>
      </label>
      <Show when={address() && !endpoint()}><p role="alert">{t('admin-sso-authentik-invalid')}</p></Show>
      <Show when={endpoint()}>{value=><div>{saml() ? t('admin-sso-idp-metadata-url') : t('admin-sso-issuer')} <code dir="ltr">{value()}</code></div>}</Show>
      <Show when={!saml()}>
        <div>{t('admin-sso-redirect')} <code dir="ltr">{callback()}</code></div>
        <p>{t('admin-sso-authentik-email')}</p>
      </Show>
      <button type="button" class="btn" disabled={ctx.disabled || !endpoint() || (!saml() && !!ctx.values.oidcSecret)} onClick={apply}>
        {t('admin-sso-authentik-apply')}
      </button>
    </div>
  </details>;
}
const orNull = (v: unknown): string | null => (str(v) === '' ? null : str(v));

/** The `POST /admin/sso` body from the form values. */
export function ssoInput(v: Readonly<Record<string, unknown>>, origin?: string, base?: string): SsoBackendInput {
  const id = str(v.id);
  const kind = v.kind as SsoKind;
  const firstLoginPolicy = v.firstLoginPolicy as FirstLoginPolicy;
  const spEncryptionCertPem = str(v.spEncryptionCertPem);
  const config: SsoConfig =
    kind === 'oidc'
      ? {
          kind: 'oidc',
          issuerUrl: str(v.issuerUrl),
          clientId: str(v.clientId),
          redirectUrl: str(v.redirectUrl) || ownAddress(id, 'callback', origin, base),
          scopes: [...((v.oidcScopes as string[] | undefined) ?? [])],
          firstLoginPolicy,
          requireVerifiedEmail: v.requireVerifiedEmail !== false,
          federatedLogout: v.federatedLogout === true,
        }
      : {
          kind: 'saml',
          spEntityId: str(v.spEntityId) || ownAddress(id, 'metadata', origin, base),
          acsUrl: str(v.acsUrl) || ownAddress(id, 'acs', origin, base),
          idpMetadataUrl: orNull(v.idpMetadataUrl),
          idpMetadataXml: orNull(v.idpMetadataXml),
          idpSsoUrl: str(v.idpSsoUrl),
          idpSloUrl: orNull(v.idpSloUrl),
          idpSigningCertsPem: [...((v.idpCerts as string[] | undefined) ?? [])],
          wantAssertionsSigned: v.wantAssertionsSigned === true,
          wantEncrypted: v.wantEncrypted === true,
          ...(spEncryptionCertPem ? { spEncryptionCertPem } : {}),
          nameidFormat: str(v.nameidFormat) || DEFAULT_NAMEID,
          firstLoginPolicy,
        };
  const input: SsoBackendInput = {
    id,
    displayName: str(v.displayName),
    scope: v.scopeKind === 'domain' ? `domain:${str(v.domain).toLowerCase()}` : 'deployment',
    enabled: v.enabled === true,
    config,
    claimMap: {
      email: str(v.claimEmail),
      username: str(v.claimUsername),
      display: str(v.claimDisplay),
      groups: orNull(v.claimGroups),
    },
  };
  const secret = kind === 'oidc' ? v.oidcSecret : v.samlKey;
  if (typeof secret === 'string' && secret.trim() !== '') input.secret = secret.trim();
  return input;
}

export interface SsoEditorProps {
  /** The backend, or null for a new one. */
  row: SsoBackendRow | null;
  /** Ids already in use (a new backend may not take one). */
  takenIds: readonly string[];
  /** Domains to offer for a domain backend. */
  domains: readonly string[];
  save: (input: SsoBackendInput) => Promise<SsoBackendRow | null>;
  labelledBy: string;
  onCancel?: () => void;
  onSaving?: (saving: boolean) => void;
  now?: Date | undefined;
}

export function SsoEditor(props: SsoEditorProps): JSX.Element {
  const [saving, setSaving] = createSignal(false);
  const isNew = (): boolean => props.row === null;
  const docs = (id: string): string => adminDocsHref(AREA, id);
  const oidc = (v: Readonly<Record<string, unknown>>): boolean => v.kind === 'oidc';
  const saml = (v: Readonly<Record<string, unknown>>): boolean => v.kind === 'saml';
  const required = (label: string): NonNullable<SettingField['validate']> => (v) => (str(v) === '' ? t('admin-sso-err-required', { field: label }) : null);
  // Problems the server listed: the stored row's, replaced by those of a refused save.
  const [refused, setRefused] = createSignal<readonly SsoFieldProblem[] | null>(null);
  const problems = (): readonly SsoFieldProblem[] => refused() ?? props.row?.problems ?? [];

  const groups = createMemo((): SettingsGroup[] => [
    {
      id: 'basics',
      heading: t('admin-sso-group-basics'),
      fields: [
        {
          id: 'id',
          label: t('admin-sso-id'),
          help: isNew() ? t('admin-sso-id-help') : t('admin-sso-id-fixed'),
          docsHref: docs('id'),
          kind: 'text',
          required: true,
          maxLength: 63,
          pattern: ID_PATTERN,
          patternHint: t('admin-sso-id-pattern'),
          placeholder: t('admin-sso-id-placeholder'),
          // An existing backend keeps its id (it is in the provider's registered addresses).
          ...(isNew()
            ? {}
            : {
                render: (ctx: FieldRenderContext) => (
                  <input id={ctx.id} class={ux.control} type="text" readOnly value={str(ctx.value)} aria-describedby={ctx.describedBy} />
                ),
              }),
          validate: (v) => (isNew() && props.takenIds.includes(str(v)) ? t('admin-sso-id-taken', { id: isolate(str(v)) }) : null),
        },
        {
          id: 'displayName',
          label: t('admin-sso-display-name'),
          help: t('admin-sso-display-name-help'),
          docsHref: docs('displayName'),
          kind: 'text',
          required: true,
          maxLength: 80,
          placeholder: t('admin-sso-display-name-placeholder'),
        },
        {
          id: 'kind',
          label: t('admin-sso-kind'),
          help: t('admin-sso-kind-help'),
          docsHref: docs('kind'),
          kind: 'select',
          options: [
            { value: 'oidc', label: t('admin-sso-kind-oidc') },
            { value: 'saml', label: t('admin-sso-kind-saml') },
          ],
        },
        {
          id: 'authentikPreset',
          label: 'OIDC / SAML 2.0',
          help: t('admin-sso-authentik-apply'),
          kind: 'text',
          when: () => isNew(),
          render: ctx => AuthentikSetup(ctx),
        },
        {
          id: 'scopeKind',
          label: t('admin-sso-scope'),
          help: t('admin-sso-scope-help'),
          docsHref: docs('scope'),
          kind: 'select',
          options: [
            { value: 'deployment', label: t('admin-sso-scope-deployment') },
            { value: 'domain', label: t('admin-sso-scope-domain') },
          ],
        },
        props.domains.length > 0
          ? {
              id: 'domain',
              label: t('admin-sso-domain'),
              help: t('admin-sso-domain-help'),
              docsHref: docs('scope'),
              kind: 'select',
              required: true,
              options: [{ value: '', label: t('admin-sso-domain-choose') }, ...props.domains.map((d) => ({ value: d, label: d }))],
              when: (v) => v.scopeKind === 'domain',
              validate: required(t('admin-sso-domain')),
            }
          : {
              id: 'domain',
              label: t('admin-sso-domain'),
              help: t('admin-sso-domain-help'),
              docsHref: docs('scope'),
              kind: 'text',
              required: true,
              placeholder: t('admin-sso-domain-placeholder'),
              when: (v) => v.scopeKind === 'domain',
              validate: (v) => (DOMAIN.test(str(v).toLowerCase()) ? null : t('admin-sso-domain-invalid')),
            },
        {
          id: 'firstLoginPolicy',
          label: t('admin-sso-first-login'),
          help: t('admin-sso-first-login-help'),
          docsHref: docs('firstLoginPolicy'),
          kind: 'select',
          options: [
            { value: 'allowlist', label: t('admin-sso-policy-allowlist') },
            { value: 'autocreate', label: t('admin-sso-policy-autocreate') },
          ],
          revert: { defaultDisplay: t('admin-sso-policy-allowlist'), value: 'allowlist' },
        },
        { id: 'enabled', label: t('admin-sso-enabled'), help: t('admin-sso-enabled-help'), docsHref: docs('enabled'), kind: 'boolean' },
      ],
    },
    {
      id: 'oidc',
      heading: t('admin-sso-group-oidc'),
      when: oidc,
      fields: [
        {
          id: 'issuerUrl',
          label: t('admin-sso-issuer'),
          help: t('admin-sso-issuer-help'),
          docsHref: docs('issuerUrl'),
          kind: 'url',
          placeholder: t('admin-sso-issuer-placeholder'),
          validate: required(t('admin-sso-issuer')),
        },
        { id: 'clientId', label: t('admin-sso-client-id'), help: t('admin-sso-client-id-help'), docsHref: docs('clientId'), kind: 'text', validate: required(t('admin-sso-client-id')) },
        { id: 'oidcSecret', label: t('admin-sso-client-secret'), help: t('admin-sso-client-secret-help'), docsHref: docs('clientId'), kind: 'secret', maxLength: 4096 },
        {
          id: 'redirectUrl',
          label: t('admin-sso-redirect'),
          help: t('admin-sso-redirect-help'),
          docsHref: docs('redirectUrl'),
          kind: 'url',
        },
        {
          id: 'oidcScopes',
          label: t('admin-sso-scopes'),
          help: t('admin-sso-scopes-help'),
          docsHref: docs('scopes'),
          kind: 'text',
          revert: { defaultDisplay: 'openid email profile', value: ['openid', 'email', 'profile'] },
          validate: (v) => (Array.isArray(v) && v.includes('openid') ? null : t('admin-sso-scopes-openid')),
          render: (ctx) => (
            <ListEditor
              id={ctx.id}
              label={t('admin-sso-scopes')}
              items={(ctx.value as string[] | undefined) ?? []}
              onChange={(list) => ctx.setValue(list)}
              describedBy={ctx.describedBy}
              invalid={ctx.invalid}
              disabled={ctx.disabled}
              mono
              validate={(s) => (/^[\x21\x23-\x5b\x5d-\x7e]+$/.test(s) ? null : t('admin-sso-scopes-invalid'))}
            />
          ),
        },
        {
          id: 'federatedLogout',
          label: t('admin-sso-federated-logout'),
          help: t('admin-sso-federated-logout-help'),
          kind: 'boolean',
        },
        {
          // Not tucked away: an operator whose provider never sends email_verified
          // (Entra ID, ADFS) is locked out until this is turned off.
          id: 'requireVerifiedEmail',
          label: t('admin-sso-require-verified-email'),
          help: t('admin-sso-require-verified-email-help'),
          docsHref: docs('requireVerifiedEmail'),
          kind: 'boolean',
          revert: { defaultDisplay: t('admin-sso-on'), value: true },
          render: (ctx) => (
            <>
              <div class={ux.checkboxRow}>
                <input
                  id={ctx.id}
                  type="checkbox"
                  checked={ctx.value !== false}
                  disabled={ctx.disabled}
                  aria-describedby={ctx.describedBy}
                  onChange={(e) => ctx.setValue(e.currentTarget.checked)}
                />
              </div>
              <Show when={ctx.value === false}>
                <Feedback kind="error" message={t('admin-sso-require-verified-email-off')} testId="sso-verified-email-off" />
              </Show>
            </>
          ),
        },
      ],
    },
    {
      id: 'saml-idp',
      heading: t('admin-sso-group-saml-idp'),
      help: t('admin-sso-group-saml-idp-help'),
      when: saml,
      fields: [
        {
          id: 'idpMetadataXml',
          label: t('admin-sso-meta'),
          help: t('admin-sso-meta-help'),
          docsHref: docs('idpMetadata'),
          kind: 'text',
          render: (ctx) => (
            <MetadataImport
              id={ctx.id}
              describedBy={ctx.describedBy}
              disabled={ctx.disabled}
              stored={str(ctx.value)}
              now={props.now}
              onUse={(m, xml) => ctx.setValues({ idpMetadataXml: xml, idpSsoUrl: m.ssoUrl ?? '', idpSloUrl: m.sloUrl ?? '', idpCerts: m.certsPem })}
            />
          ),
        },
        {
          id: 'idpSsoUrl',
          label: t('admin-sso-idp-sso-url'),
          help: t('admin-sso-idp-sso-url-help'),
          docsHref: docs('idpSsoUrl'),
          kind: 'url',
          validate: required(t('admin-sso-idp-sso-url')),
        },
        { id: 'idpSloUrl', label: t('admin-sso-idp-slo-url'), help: t('admin-sso-idp-slo-url-help'), docsHref: docs('idpSloUrl'), kind: 'url' },
        {
          id: 'idpCerts',
          label: t('admin-sso-idp-certs'),
          help: t('admin-sso-idp-certs-help'),
          docsHref: docs('idpCerts'),
          kind: 'text',
          validate: (v) => (Array.isArray(v) && v.length > 0 ? null : t('admin-sso-cert-required')),
          render: (ctx) => (
            <CertList
              id={ctx.id}
              describedBy={ctx.describedBy}
              invalid={ctx.invalid}
              disabled={ctx.disabled}
              certs={(ctx.value as string[] | undefined) ?? []}
              onChange={(list) => ctx.setValue(list)}
              now={props.now}
            />
          ),
        },
        {
          id: 'idpMetadataUrl',
          label: t('admin-sso-idp-metadata-url'),
          help: t('admin-sso-idp-metadata-url-help'),
          docsHref: docs('idpMetadata'),
          kind: 'url',
          placeholder: t('admin-sso-idp-metadata-url-placeholder'),
        },
      ],
    },
    {
      id: 'saml-sp',
      heading: t('admin-sso-group-saml-sp'),
      when: saml,
      fields: [
        { id: 'spEntityId', label: t('admin-sso-sp-entity-id'), help: t('admin-sso-sp-entity-id-help'), docsHref: docs('spEntityId'), kind: 'text' },
        { id: 'acsUrl', label: t('admin-sso-acs-url'), help: t('admin-sso-acs-url-help'), docsHref: docs('acsUrl'), kind: 'url' },
        {
          id: 'nameidFormat',
          label: t('admin-sso-nameid-format'),
          help: t('admin-sso-nameid-format-help'),
          docsHref: docs('nameidFormat'),
          kind: 'select',
          options: NAMEID_FORMATS.map((f) => ({ value: f, label: f })),
          revert: { defaultDisplay: DEFAULT_NAMEID, value: DEFAULT_NAMEID },
        },
        {
          id: 'wantAssertionsSigned',
          label: t('admin-sso-want-signed'),
          help: t('admin-sso-want-signed-help'),
          docsHref: docs('wantAssertionsSigned'),
          kind: 'boolean',
          revert: { defaultDisplay: t('admin-sso-on'), value: true },
          validate: (v) => (v === false ? t('admin-sso-err-unsigned') : null),
        },
        { id: 'wantEncrypted', label: t('admin-sso-want-encrypted'), help: t('admin-sso-want-encrypted-help'), docsHref: docs('wantEncrypted'), kind: 'boolean' },
        { id: 'samlKey', label: t('admin-sso-sp-key'), help: t('admin-sso-sp-key-help'), docsHref: docs('wantEncrypted'), kind: 'secret', maxLength: 16384 },
        { id: 'spEncryptionCertPem', label: t('admin-sso-sp-encryption-cert'), help: t('admin-sso-sp-encryption-cert-help'), docsHref: docs('wantEncrypted'), kind: 'text', maxLength: 16384 },
      ],
    },
    {
      id: 'claims',
      heading: t('admin-sso-claims'),
      help: t('admin-sso-claims-help'),
      fields: [
        { id: 'claimEmail', label: t('admin-sso-claim-email'), help: t('admin-sso-claim-email-help'), docsHref: docs('claims'), kind: 'text', required: true },
        { id: 'claimUsername', label: t('admin-sso-claim-username'), help: t('admin-sso-claim-username-help'), docsHref: docs('claims'), kind: 'text', required: true },
        { id: 'claimDisplay', label: t('admin-sso-claim-display'), help: t('admin-sso-claim-display-help'), docsHref: docs('claims'), kind: 'text' },
        { id: 'claimGroups', label: t('admin-sso-claim-groups'), help: t('admin-sso-claim-groups-help'), docsHref: docs('claims'), kind: 'text' },
      ],
    },
  ]);

  async function load(): Promise<SettingsLoad> {
    return { values: ssoValues(props.row) };
  }

  async function save(_changed: Record<string, unknown>, ctx: { values: Readonly<Record<string, unknown>> }): Promise<{ values: Record<string, unknown> } | void> {
    setSaving(true); props.onSaving?.(true);
    try {
      const stored = await props.save(ssoInput(ctx.values));
      setRefused(null);
      if (stored) return { values: ssoValues(stored) };
    } catch (err) {
      // A refused save lists its problems above the form and puts the first one the
      // form can place at its field (the form shows one field error per request).
      if (err instanceof SsoAdminError && err.fields.length > 0) {
        setRefused(err.fields);
        const first = err.fields.map(ssoProblem).find((p) => p.fieldId !== undefined);
        if (first?.fieldId !== undefined) throw new AdminProblemError(400, { field: `/${first.fieldId}`, detail: first.text }, null);
      }
      throw err;
    } finally { setSaving(false); props.onSaving?.(false); }
  }

  return (
    <>
    <SsoProblems problems={problems()} notOffered={props.row?.signInReady === false} />
    <SettingsFormPage
      title={isNew() ? t('admin-sso-add') : t('admin-sso-edit-title')}
      frame="none"
      labelledBy={props.labelledBy}
      groups={groups()}
      load={load}
      save={save}
      saveLabel={isNew() ? t('admin-sso-create') : t('admin-sso-update')}
      testId="sso-editor"
    />
    <Show when={props.onCancel}><div class={ux.pageActions}><button type="button" class="btn btn--ghost" disabled={saving()} onClick={() => props.onCancel?.()}>{t('admin-sso-cancel')}</button></div></Show>
    </>
  );
}
