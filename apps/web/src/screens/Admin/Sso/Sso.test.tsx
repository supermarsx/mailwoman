import { describe, it, expect, vi } from 'vitest';
import { cleanup, fireEvent, screen, waitFor, within } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import { AdminSso, worstCert } from './index.tsx';
import { authentikEndpoint, parseAuthentikUrl, ssoInput, ssoValues, ownAddress } from './SsoEditor.tsx';
import { certInfo, certState, parseIdpMetadata, splitPem } from './saml.ts';
import { SsoAdminError, createHttpSsoAdminApi, type SsoAdminApi, type SsoBackendInput, type SsoBackendRow } from '../../../modules/sso';
import { sectionPath, type AdminRoute } from '../shell/router.ts';
import { renderInShell } from '../shell/testkit.tsx';
import { expectNoAxeViolations, expectNoInlineStyle } from '../shell/uxTestkit.ts';
import { stripIsolates } from '../../../i18n';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

// openssl req -x509 -newkey rsa:1024 -subj "/CN=idp.example.org/O=Example IdP" -days 3650 (2026-10-25 → 2036-10-22).
const CERT_B64 =
  'MIICKTCCAZKgAwIBAgIBBzANBgkqhkiG9w0BAQsFADAwMRgwFgYDVQQDDA9pZHAuZXhhbXBsZS5vcmcxFDASBgNVBAoMC0V4YW1wbGUgSWRQMB4XDTI2MTAyNTEzMjk1' +
  'MFoXDTM2MTAyMjEzMjk1MFowMDEYMBYGA1UEAwwPaWRwLmV4YW1wbGUub3JnMRQwEgYDVQQKDAtFeGFtcGxlIElkUDCBnzANBgkqhkiG9w0BAQEFAAOBjQAwgYkCgYEA' +
  '0gamFB7YTPqqx+5LRsrNbtpdH347lFvavyrH5TSJ3y2eRalfPhxASM5Ea2enyxCempztHl8UC5kRFne2t0sEYCHLPhZ64tFxWejG4wujd5gQEncs81LMxfxE7Td7Umwx' +
  'EXPhJRY4of/TLWqAySopc+EAEdXaadmKQ8rdZTpJogcCAwEAAaNTMFEwHQYDVR0OBBYEFB6SVGpXZUjgxOotc1EGEkmb9OMkMB8GA1UdIwQYMBaAFB6SVGpXZUjgxOot' +
  'c1EGEkmb9OMkMA8GA1UdEwEB/wQFMAMBAf8wDQYJKoZIhvcNAQELBQADgYEAbBezH7e837tmwdvhLerXvid/2DSTYQb27exudHZp346ss4GFTbvI/VfpGdM9fkZRYNko' +
  'CLQHxzHql4nYlXR3cOh+Ew5NAdMGlRCErXJGbklkhFnVEMvkRkGDZXWJXQ6kRfrA8Odu9A8yHMm3GIRHCiM0mmwWv1Xssc8jG5LYy3s=';
const CERT = `-----BEGIN CERTIFICATE-----\n${CERT_B64.match(/.{1,64}/g)!.join('\n')}\n-----END CERTIFICATE-----`;
const NOW = new Date('2026-11-01T00:00:00Z');

const METADATA = `<?xml version="1.0"?>
<md:EntityDescriptor xmlns:md="urn:oasis:names:tc:SAML:2.0:metadata" xmlns:ds="http://www.w3.org/2000/09/xmldsig#" entityID="https://idp.example.org/saml">
  <md:IDPSSODescriptor protocolSupportEnumeration="urn:oasis:names:tc:SAML:2.0:protocol">
    <md:KeyDescriptor use="signing"><ds:KeyInfo><ds:X509Data><ds:X509Certificate>${CERT_B64}</ds:X509Certificate></ds:X509Data></ds:KeyInfo></md:KeyDescriptor>
    <md:KeyDescriptor use="encryption"><ds:KeyInfo><ds:X509Data><ds:X509Certificate>AAAA</ds:X509Certificate></ds:X509Data></ds:KeyInfo></md:KeyDescriptor>
    <md:SingleLogoutService Binding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-Redirect" Location="https://idp.example.org/saml/slo"/>
    <md:SingleSignOnService Binding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST" Location="https://idp.example.org/saml/post"/>
    <md:SingleSignOnService Binding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-Redirect" Location="https://idp.example.org/saml/sso"/>
  </md:IDPSSODescriptor>
</md:EntityDescriptor>`;

const OIDC_ROW: SsoBackendRow = {
  id: 'corp-oidc',
  displayName: 'Acme SSO',
  scope: 'deployment',
  enabled: true,
  config: {
    kind: 'oidc',
    issuerUrl: 'https://idp.example.org',
    clientId: 'client',
    redirectUrl: 'https://mail.example.org/api/sso/corp-oidc/callback',
    scopes: ['openid', 'email', 'profile'],
    firstLoginPolicy: 'allowlist',
  },
  claimMap: { email: 'email', username: 'preferred_username', display: 'name', groups: 'groups' },
  hasSecret: true,
  updatedAt: '2026-10-20T08:00:00Z',
};

const SAML_ROW: SsoBackendRow = {
  id: 'corp-saml',
  displayName: 'Contoso SAML',
  scope: 'domain:example.org',
  enabled: false,
  config: {
    kind: 'saml',
    spEntityId: 'https://mail.example.org/sp',
    acsUrl: 'https://mail.example.org/api/sso/corp-saml/acs',
    idpMetadataUrl: null,
    idpMetadataXml: null,
    idpSsoUrl: 'https://idp.example.org/saml/sso',
    idpSloUrl: null,
    idpSigningCertsPem: [CERT],
    wantAssertionsSigned: true,
    wantEncrypted: false,
    nameidFormat: 'urn:oasis:names:tc:SAML:2.0:nameid-format:persistent',
    firstLoginPolicy: 'allowlist',
  },
  claimMap: { email: 'email', username: 'uid', display: 'displayName', groups: null },
};

function setup(rows: SsoBackendRow[] = [OIDC_ROW, SAML_ROW], opts: { rest?: string[]; domains?: string[]; now?: Date } = {}) {
  let stored = [...rows];
  const api: SsoAdminApi = {
    list: vi.fn(async (scope?: string) => stored.filter((r) => r.scope === (scope ?? 'deployment'))),
    save: vi.fn(async (input) => {
      const { secret: _secret, ...row } = input;
      stored = [...stored.filter((r) => r.id !== input.id), row];
    }),
    remove: vi.fn(async (id: string) => {
      stored = stored.filter((r) => r.id !== id);
    }),
  };
  const [route, setRoute] = createSignal<AdminRoute>({ section: 'sso', rest: opts.rest ?? [] });
  const navigate = vi.fn((path: string) => {
    const rest = (path.split('#/sso')[1] ?? '').split('/').filter(Boolean);
    setRoute({ section: 'sso', rest });
  });
  const utils = renderInShell(() => (
    <AdminSso api={api} listDomains={async () => opts.domains ?? ['example.org']} route={route()} navigate={navigate} now={opts.now ?? NOW} />
  ));
  return { ...utils, api, navigate, setRoute };
}

describe('Admin › SSO list', () => {
  it('combines enabled state, scope and protocol filters on the real provider table', async () => {
    setup([OIDC_ROW, SAML_ROW, {...OIDC_ROW,id:'disabled-oidc',displayName:'Disabled OIDC',enabled:false}]);
    await screen.findByRole('table', {name:'Single sign-on'});
    fireEvent.click(screen.getByRole('button',{name:'Disabled',pressed:false}));
    expect(screen.getByRole('table').querySelectorAll('tbody tr')).toHaveLength(2);
    fireEvent.change(screen.getByRole('combobox',{name:'Filter by scope'}),{target:{value:'domain:example.org'}});
    expect(screen.getByRole('table').querySelector('[data-row-key="corp-saml"]')).not.toBeNull();
    expect(screen.getByRole('table').querySelectorAll('tbody tr')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button',{name:'OIDC',pressed:false}));
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'OIDC',pressed:true}));
    fireEvent.change(screen.getByRole('combobox',{name:'Filter by scope'}),{target:{value:''}});
    expect(screen.getByRole('table').querySelectorAll('tbody tr')).toHaveLength(2);
  });
  it('opens a standalone edit route with no list and returns on pristine Cancel', async () => {
    const {navigate} = setup();
    await screen.findByRole('table',{name:'Single sign-on'});
    fireEvent.click(screen.getByRole('button',{name:'Edit Acme SSO'}));
    expect(navigate).toHaveBeenCalledWith(sectionPath('sso',['corp-oidc','edit']));
    await screen.findByTestId('sso-editor-page');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:/^Cancel$/}));
    await screen.findByRole('table',{name:'Single sign-on'});
    expect(screen.queryByTestId('sso-editor')).not.toBeInTheDocument();
  });

  it('lists the providers of every scope with protocol, scope, state and certificate state', async () => {
    const { api } = setup();
    const table = await screen.findByRole('table', { name: 'Single sign-on' });
    expect(table.querySelector('[data-row-key="corp-oidc"]')).not.toBeNull();
    expect(table.querySelector('[data-row-key="corp-saml"]')).not.toBeNull();
    expect(api.list).toHaveBeenCalledWith('deployment');
    expect(api.list).toHaveBeenCalledWith('domain:example.org');
    const saml = table.querySelector('[data-row-key="corp-saml"]')!;
    expect(stripIsolates(saml.textContent ?? '')).toMatch(/Domain example\.org/);
    expect(within(saml as HTMLElement).getByText('Disabled')).toBeInTheDocument();
    expect(stripIsolates(saml.textContent ?? '')).toMatch(/Valid until/);
  });

  it('search and protocol chips filter the list', async () => {
    setup();
    const table = await screen.findByRole('table', { name: 'Single sign-on' });
    await waitFor(() => expect(table.querySelectorAll('tbody tr')).toHaveLength(2));
    fireEvent.click(screen.getByRole('button', { name: 'SAML 2.0', pressed: false }));
    await waitFor(() => expect([...table.querySelectorAll('tbody tr')].map((r) => r.getAttribute('data-row-key'))).toEqual(['corp-saml']));
    fireEvent.click(screen.getByRole('button', { name: 'SAML 2.0', pressed: true }));
    fireEvent.input(screen.getByRole('searchbox', { name: 'Search providers' }), { target: { value: 'acme' } });
    await waitFor(() => expect([...screen.getByRole('table').querySelectorAll('tbody tr')].map((r) => r.getAttribute('data-row-key'))).toEqual(['corp-oidc']));
  });

  it('the empty state offers Add', async () => {
    const { navigate } = setup([]);
    expect(await screen.findByText('No SSO backends configured.')).toBeInTheDocument();
    fireEvent.click(within(screen.getByTestId('table-empty')).getByRole('button', { name: 'Add a login backend' }));
    expect(navigate).toHaveBeenCalledWith(sectionPath('sso', ['new']));
  });

  it('turning a provider off asks first, naming it; Cancel sends nothing', async () => {
    const { api } = setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Disable Acme SSO' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(stripIsolates(dialog.textContent ?? '')).toMatch(/Turn off Acme SSO\?/);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(api.save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Disable Acme SSO' }));
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Disable' }));
    await waitFor(() => expect(api.save).toHaveBeenCalledTimes(1));
    expect((api.save as ReturnType<typeof vi.fn>).mock.calls[0]![0]).toEqual({
      id: 'corp-oidc',
      displayName: 'Acme SSO',
      scope: 'deployment',
      enabled: false,
      config: OIDC_ROW.config,
      claimMap: OIDC_ROW.claimMap,
    });
    expect(await screen.findByTestId('sso-notice')).toHaveTextContent(/is off/);
  });

  it('delete asks first and removes', async () => {
    const { api } = setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Delete Contoso SAML' }));
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(api.remove).toHaveBeenCalledWith('corp-saml'));
    await waitFor(() => expect(screen.queryByText('Contoso SAML')).toBeNull());
  });
});

describe('Admin › SSO list errors', () => {
  it('a failed read shows the error with Try again, which reads again', async () => {
    let fail = true;
    const api: SsoAdminApi = {
      list: vi.fn(async () => {
        if (fail) throw Object.assign(new Error('x'), { status: 500 });
        return [OIDC_ROW];
      }),
      save: vi.fn(),
      remove: vi.fn(),
    };
    renderInShell(() => <AdminSso api={api} listDomains={async () => []} route={{ section: 'sso', rest: [] }} navigate={vi.fn()} />);
    expect(await screen.findByText('Could not load SSO backends.')).toBeInTheDocument();
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(document.querySelector('[data-row-key="corp-oidc"]')).not.toBeNull());
  });
});

describe('Admin › SSO detail', () => {
  it('opens a provider at #/sso/<id> with its values, history, and a fixed id', async () => {
    setup([OIDC_ROW], { rest: ['corp-oidc'] });
    const detail = await screen.findByTestId('sso-editor-page');
    await within(detail).findByRole('textbox', {name:'Backend ID'});
    expect(await within(detail).findByRole('heading', { name: 'Acme SSO' })).toBeInTheDocument();
    const id = await within(detail).findByRole('textbox', { name: 'Backend ID' });
    expect(id).toHaveValue('corp-oidc');
    expect(id).toHaveAttribute('readonly');
    expect(within(detail).getByRole('textbox', { name: 'Issuer URL' })).toHaveValue('https://idp.example.org');
    expect(stripIsolates(within(detail).getByTestId('field-history').textContent ?? '')).toMatch(/Last changed on/);
    // The SAML group is hidden for an OIDC provider.
    expect(within(detail).queryByRole('group', { name: 'Identity provider (SAML)' })).toBeNull();
    expect(within(detail).getByPlaceholderText('A value is stored. Type a new one to replace it.')).toBeInTheDocument();
  });

  it('adds an OIDC provider: validation first, then the body with this server callback filled in, then the new address', async () => {
    const { api, navigate } = setup([], { rest: ['new'] });
    const detail = await screen.findByTestId('sso-editor-page');
    await within(detail).findByRole('textbox', {name:'Backend ID'});
    fireEvent.click(within(detail).getByRole('button', { name: 'Add backend' }));
    expect(within(detail).getByRole('button', { name: 'Add backend' })).toBeDisabled();
    fireEvent.input(within(detail).getByRole('textbox', { name: 'Backend ID' }), { target: { value: 'Bad Id' } });
    fireEvent.input(within(detail).getByRole('textbox', { name: 'Display name' }), { target: { value: 'New IdP' } });
    fireEvent.click(within(detail).getByRole('button', { name: 'Add backend' }));
    await waitFor(() => expect(within(detail).getByText(/Use lower-case letters, digits and hyphens/)).toBeInTheDocument());
    expect(within(detail).getByText('Issuer URL is required.')).toBeInTheDocument();
    expect(api.save).not.toHaveBeenCalled();
    fireEvent.input(within(detail).getByRole('textbox', { name: 'Backend ID' }), { target: { value: 'new-oidc' } });
    fireEvent.input(within(detail).getByRole('textbox', { name: 'Issuer URL' }), { target: { value: 'https://idp.test' } });
    fireEvent.input(within(detail).getByRole('textbox', { name: 'Client ID' }), { target: { value: 'mw' } });
    fireEvent.input(within(detail).getByLabelText('Client secret', { selector: 'input' }), { target: { value: 's3cret' } });
    fireEvent.click(within(detail).getByRole('button', { name: 'Add backend' }));
    await waitFor(() => expect(api.save).toHaveBeenCalledTimes(1));
    const body = (api.save as ReturnType<typeof vi.fn>).mock.calls[0]![0];
    expect(body).toMatchObject({
      id: 'new-oidc',
      displayName: 'New IdP',
      scope: 'deployment',
      enabled: true,
      secret: 's3cret',
      config: { kind: 'oidc', issuerUrl: 'https://idp.test', clientId: 'mw', redirectUrl: ownAddress('new-oidc', 'callback'), scopes: ['openid', 'email', 'profile'] },
    });
    await waitFor(() => expect(navigate).toHaveBeenCalledWith(sectionPath('sso')));
  });

  it('builds the per-app Authentik issuer and rejects invalid preset inputs', () => {
    expect(authentikEndpoint('https://id.test:8443/auth/', 'mail-v2', false)).toBe('https://id.test:8443/auth/application/o/mail-v2/');
    for (const address of ['http://id.test', 'https://u:p@id.test', 'https://id.test/?q=1', 'https://id.test/#x', 'https://id.test/application/o/mail/']) {
      expect(authentikEndpoint(address, 'mail', false)).toBeUndefined();
    }
    for (const slug of ['', '..', 'a/b', 'test?foo', 'foo%2Fbar']) expect(authentikEndpoint('https://id.test', slug, false)).toBeUndefined();
  });

  it('accepts prefixed Authentik application URLs for the selected protocol only', () => {
    const root = 'https://auth.test:9443/prefix';
    const expected = {address:root,slug:'staff-mail'};
    expect(parseAuthentikUrl(root+'/application/o/staff-mail/', false)).toEqual(expected);
    expect(parseAuthentikUrl(root+'/application/o/staff-mail/.well-known/openid-configuration', false)).toEqual(expected);
    expect(parseAuthentikUrl(root+'/application/saml/staff-mail/metadata/', true)).toEqual(expected);
    for (const bad of ['http://auth.test/application/o/mail/', 'https://user:pw@auth.test/application/o/mail/',
      root+'/application/o/mail/?secret=x', root+'/application/saml/mail/metadata/']) {
      expect(parseAuthentikUrl(bad,false)).toBeUndefined();
    }
  });

  it('preserves mailbox requirements across edits for either protocol', () => {
    for (const row of [OIDC_ROW,SAML_ROW]) {
      const claimMap = {...row.claimMap, requireMailboxEmail:true, mailboxAnyGroups:['Staff','Mail users'], mailboxAllGroups:['Employees']};
      const values = ssoValues({...row,claimMap});
      expect(ssoInput(values).claimMap).toEqual(claimMap);
      expect(ssoInput({...values, mailboxAnyGroups:[],mailboxAllGroups:[],requireMailboxEmail:false}).claimMap).toEqual(row.claimMap);
    }
  });

  it('configures Authentik as OIDC with a live callback and no preset fields on the wire', async () => {
    const {api} = setup([], {rest:['new']});
    const form = within(await screen.findByTestId('sso-editor-page'));
    fireEvent.click(await form.findByText('Authentik', {selector:'summary'}));
    const apply = form.getByRole('button',{name:'Use Authentik'});
    expect(apply).toBeDisabled();
    fireEvent.input(form.getByPlaceholderText('https://auth.example.org'),{target:{value:'https://auth.test/application/o/imported/.well-known/openid-configuration'}});
    expect(form.getByLabelText('Application slug')).toHaveValue('imported');
    fireEvent.input(form.getByLabelText('Application slug'),{target:{value:'my-mail'}});
    fireEvent.click(apply);
    expect(form.getByRole('textbox',{name:'Backend ID'})).toHaveValue('authentik');
    expect(form.getByRole('textbox',{name:'Display name'})).toHaveValue('Authentik');
    fireEvent.input(form.getByRole('textbox',{name:'Backend ID'}),{target:{value:'staff'}});
    expect(form.getByText(ownAddress('staff','callback'))).toBeInTheDocument();
    expect(form.getByText(ownAddress('staff','begin'))).toBeInTheDocument();
    const group = form.getByRole('textbox',{name:'Member of at least one group'});
    fireEvent.input(group,{target:{value:'Mail users'}});
    fireEvent.keyDown(group,{key:'Enter'});
    fireEvent.input(form.getByRole('textbox',{name:'Client ID'}),{target:{value:'my-client'}});
    fireEvent.input(form.getByLabelText('Client secret',{selector:'input'}),{target:{value:'example'}});
    expect(apply).toBeDisabled();
    fireEvent.click(form.getByRole('button',{name:'Add backend'}));
    await waitFor(()=>expect(api.save).toHaveBeenCalledTimes(1));
    const body = (api.save as ReturnType<typeof vi.fn>).mock.calls[0]![0];
    expect(body).not.toHaveProperty('authentikPreset');
    expect(body.claimMap).toMatchObject({requireMailboxEmail:true,mailboxAnyGroups:['Mail users']});
    expect(body.config).toEqual({kind:'oidc',issuerUrl:'https://auth.test/application/o/my-mail/',clientId:'my-client',
      redirectUrl:ownAddress('staff','callback'),scopes:['openid','email','profile'],firstLoginPolicy:'allowlist',requireVerifiedEmail:true,federatedLogout:false});
  });

  it('shows copyable Authentik addresses on a saved provider without reapplying defaults', async () => {
    if (OIDC_ROW.config?.kind !== 'oidc') throw new Error('OIDC fixture required');
    const issuerUrl = 'https://auth.test/application/o/staff/';
    const {api} = setup([{...OIDC_ROW, config:{...OIDC_ROW.config,issuerUrl}}], {rest:[OIDC_ROW.id]});
    const form = within(await screen.findByTestId('sso-editor-page'));
    fireEvent.click(await form.findByText('Authentik',{selector:'summary'}));
    expect(form.queryByRole('button',{name:'Use Authentik'})).toBeNull();
    const writeText = vi.fn(async (_text:string) => {});
    const original = Object.getOwnPropertyDescriptor(navigator,'clipboard');
    Object.defineProperty(navigator,'clipboard',{value:{writeText},configurable:true});
    try {
      fireEvent.click(form.getByRole('button',{name:'Copy OpenID configuration URL'}));
      expect(writeText).toHaveBeenCalledWith(issuerUrl+'.well-known/openid-configuration');
      expect(api.save).not.toHaveBeenCalled();
    } finally {
      if (original) Object.defineProperty(navigator,'clipboard',original);
      else Reflect.deleteProperty(navigator,'clipboard');
    }
  });

  it('sets up Authentik SAML with signed assertions and imports metadata explicitly', async () => {
    const { api } = setup([], { rest: ['new'], now: NOW });
    const form = within(await screen.findByTestId('sso-editor-page'));
    fireEvent.change(await form.findByRole('combobox', { name: 'Protocol' }), { target: { value: 'saml' } });
    fireEvent.click(form.getByText('Authentik', { selector: 'summary' }));
    fireEvent.input(form.getByPlaceholderText('https://auth.example.org'), { target: { value: 'https://auth.test' } });
    fireEvent.click(form.getByRole('button', { name: 'Use Authentik' }));
    expect(form.getByText(ownAddress('authentik', 'acs'))).toBeInTheDocument();
    expect(form.getByText(ownAddress('authentik', 'metadata'))).toBeInTheDocument();
    const idpMetadataUrl = 'https://auth.test/application/saml/mailwoman/metadata/';
    expect(form.getByRole('textbox', { name: 'IdP metadata URL' })).toHaveValue(idpMetadataUrl);
    const meta = within(form.getByTestId('sso-metadata'));
    fireEvent.input(meta.getByRole('textbox', { name: 'Or paste the metadata' }), { target: { value: METADATA } });
    fireEvent.click(await meta.findByRole('button', { name: 'Use these values' }));
    fireEvent.click(form.getByRole('button', { name: 'Add backend' }));
    await waitFor(() => expect(api.save).toHaveBeenCalledTimes(1));
    expect((api.save as ReturnType<typeof vi.fn>).mock.calls[0]![0].config).toMatchObject({
      kind: 'saml', idpMetadataUrl, wantAssertionsSigned: true, firstLoginPolicy: 'allowlist',
      idpMetadataXml: METADATA.trim(), acsUrl: ownAddress('authentik', 'acs'), spEntityId: ownAddress('authentik', 'metadata'),
    });
  });

  it('a new provider may not reuse an id', async () => {
    const { api } = setup([OIDC_ROW], { rest: ['new'] });
    const detail = await screen.findByTestId('sso-editor-page');
    await within(detail).findByRole('textbox', {name:'Backend ID'});
    await waitFor(() => expect(api.list).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    fireEvent.input(within(detail).getByRole('textbox', { name: 'Backend ID' }), { target: { value: 'corp-oidc' } });
    fireEvent.click(within(detail).getByRole('button', { name: 'Add backend' }));
    await waitFor(() => expect(within(detail).getByText(/Another provider already uses the id/)).toBeInTheDocument());
    expect(api.save).not.toHaveBeenCalled();
  });

  it('SAML: metadata upload shows a preview and fills the sign-in address, sign-out address and certificates', async () => {
    const { api } = setup([SAML_ROW], { rest: ['corp-saml'] });
    const detail = await screen.findByTestId('sso-editor-page');
    await within(detail).findByRole('textbox', {name:'Backend ID'});
    const meta = await within(detail).findByTestId('sso-metadata');
    const file = new File([METADATA], 'idp.xml', { type: 'application/xml' });
    fireEvent.change(within(meta).getByLabelText('Metadata file'), { target: { files: [file] } });
    const preview = await within(meta).findByTestId('sso-metadata-preview');
    expect(preview).toHaveTextContent('https://idp.example.org/saml');
    expect(preview).toHaveTextContent('https://idp.example.org/saml/sso');
    expect(preview).toHaveTextContent('https://idp.example.org/saml/slo');
    expect(stripIsolates(preview.textContent ?? '')).toMatch(/idp\.example\.org.*Valid until/);
    fireEvent.click(within(preview).getByRole('button', { name: 'Use these values' }));
    expect(within(detail).getByRole('textbox', { name: 'IdP logout (SLO) URL' })).toHaveValue('https://idp.example.org/saml/slo');
    expect(within(detail).getAllByTestId('sso-cert')).toHaveLength(1);
    fireEvent.click(within(detail).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(api.save).toHaveBeenCalledTimes(1));
    const body = (api.save as ReturnType<typeof vi.fn>).mock.calls[0]![0];
    expect(body.config).toMatchObject({ kind: 'saml', idpSloUrl: 'https://idp.example.org/saml/slo', idpMetadataXml: METADATA.trim() });
    expect(body.scope).toBe('domain:example.org');
  });

  it('SAML: a file that is not metadata is refused and fills nothing', async () => {
    setup([SAML_ROW], { rest: ['corp-saml'] });
    const meta = await screen.findByTestId('sso-metadata');
    fireEvent.input(within(meta).getByRole('textbox', { name: 'Or paste the metadata' }), { target: { value: '<html><body/></html>' } });
    expect(await within(meta).findByRole('alert')).toHaveTextContent('no IDPSSODescriptor');
    expect(within(meta).queryByTestId('sso-metadata-preview')).toBeNull();
  });

  it('SAML: the certificate list shows expiry; an expired one says so; removing the last one blocks saving', async () => {
    const { api } = setup([SAML_ROW], { rest: ['corp-saml'], now: new Date('2037-01-01T00:00:00Z') });
    const certs = await screen.findByTestId('sso-certs');
    expect(stripIsolates(certs.textContent ?? '')).toMatch(/idp\.example\.org.*Expired on/);
    fireEvent.click(within(certs).getByRole('button', { name: /Remove the certificate/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Add at least one signing certificate.')).toBeInTheDocument();
    expect(api.save).not.toHaveBeenCalled();
  });

  it('has no axe violations and no inline style (list + SAML detail)', async () => {
    const { container } = setup([OIDC_ROW, SAML_ROW], { rest: ['corp-saml'] });
    await screen.findByTestId('sso-certs');
    await expectNoAxeViolations(container);
    expectNoInlineStyle(container);
  });
});

describe('SAML helpers', () => {
  it('reads subject and validity from a certificate', () => {
    const c = certInfo(CERT);
    expect(c.subject).toBe('idp.example.org');
    expect(c.notBefore?.toISOString()).toBe('2026-10-25T13:29:50.000Z');
    expect(c.notAfter?.toISOString()).toBe('2036-10-22T13:29:50.000Z');
    expect(certState(c, NOW)).toBe('valid');
    expect(certState(c, new Date('2036-10-01T00:00:00Z'))).toBe('expiring');
    expect(certState(c, new Date('2036-10-23T00:00:00Z'))).toBe('expired');
    expect(certState(c, new Date('2026-10-01T00:00:00Z'))).toBe('not-yet-valid');
    expect(certState(certInfo('-----BEGIN CERTIFICATE-----\nAAA\n-----END CERTIFICATE-----'))).toBe('unreadable');
    expect(splitPem(`junk ${CERT}\n${CERT}`)).toHaveLength(2);
  });

  it('parses IdP metadata: redirect binding, signing certificates only', () => {
    const r = parseIdpMetadata(METADATA);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.metadata.entityId).toBe('https://idp.example.org/saml');
    expect(r.metadata.ssoUrl).toBe('https://idp.example.org/saml/sso');
    expect(r.metadata.certsPem).toHaveLength(1);
    expect(parseIdpMetadata('not xml <').ok).toBe(false);
  });

  it('worstCert picks the expired one first', () => {
    expect(worstCert(OIDC_ROW)).toBeNull();
    expect(worstCert(SAML_ROW, NOW)?.subject).toBe('idp.example.org');
  });

  it('form values round-trip to the POST body; empty own addresses are filled in', () => {
    const body = ssoInput(ssoValues(SAML_ROW), 'https://mail.example.org', '');
    expect(body).toEqual({ id: 'corp-saml', displayName: 'Contoso SAML', scope: 'domain:example.org', enabled: false, config: SAML_ROW.config, claimMap: SAML_ROW.claimMap });
    const v = { ...ssoValues(null), id: 'x', kind: 'saml' };
    expect(ssoInput(v, 'https://m.example', '/mail').config).toMatchObject({ acsUrl: 'https://m.example/mail/api/sso/x/acs', spEntityId: 'https://m.example/mail/api/sso/x/metadata' });
  });
});

// The `/admin/sso` wire contract, shared with the server: the fixtures live in
// crates/mw-sso/tests/fixtures/admin-sso and the server's `admin_wire` tests parse
// the same files (console-*.json must validate and store the right issuer, client
// id and endpoints; list-*.json is exactly what the server lists for them). Before
// 26.20 the console sent camelCase and the server read snake_case, and both sides'
// tests used their own fixtures, so neither noticed.
const WIRE = resolve(process.cwd(), '../../crates/mw-sso/tests/fixtures/admin-sso');
const wire = (name: string): Record<string, unknown> => JSON.parse(readFileSync(join(WIRE, name), 'utf8')) as Record<string, unknown>;

describe('Admin › SSO wire contract (shared server fixtures)', () => {
  const ORIGIN = 'https://mail.example.org';

  it('the OIDC form builds exactly the body the server test accepts', () => {
    const v = {
      ...ssoValues(null),
      id: 'corp-oidc',
      displayName: 'Acme SSO',
      issuerUrl: 'https://idp.example.org/realms/staff',
      clientId: 'mailwoman',
      oidcSecret: 'fixture-client-secret',
      firstLoginPolicy: 'autocreate',
      claimGroups: '',
    };
    expect(ssoInput(v, ORIGIN, '')).toEqual(wire('console-oidc.json'));
  });

  it('the SAML form builds exactly the body the server test accepts', () => {
    const v = {
      ...ssoValues(null),
      id: 'corp-saml',
      displayName: 'Contoso SAML',
      kind: 'saml',
      scopeKind: 'domain',
      domain: 'example.org',
      enabled: false,
      idpSsoUrl: 'https://idp.example.org/saml/sso',
      idpSloUrl: 'https://idp.example.org/saml/slo',
      idpCerts: ['-----BEGIN CERTIFICATE-----\nMIIBfixture\n-----END CERTIFICATE-----'],
      claimEmail: 'mail',
      claimUsername: 'uid',
      claimDisplay: 'cn',
      claimGroups: 'memberOf',
    };
    expect(ssoInput(v, ORIGIN, '')).toEqual(wire('console-saml.json'));
  });

  it.each([
    ['list-oidc.json', 'console-oidc.json'],
    ['list-saml.json', 'console-saml.json'],
  ])('a row as the server lists it (%s) reopens with every field and saves back unchanged', (list, console) => {
    const row = wire(list) as unknown as SsoBackendRow;
    const { secret: _secret, ...expected } = wire(console);
    expect(ssoInput(ssoValues(row), ORIGIN, '')).toEqual(expected);
  });
});

describe('Admin › SSO verified email, server problems, refused saves', () => {
  const ORIGIN = 'https://mail.example.org';

  it('the verified-email switch round-trips in both states (shared fixtures)', () => {
    const on = { ...ssoValues(null), id: 'corp-oidc', displayName: 'Acme SSO', issuerUrl: 'https://idp.example.org/realms/staff', clientId: 'mailwoman', oidcSecret: 'fixture-client-secret', firstLoginPolicy: 'autocreate', claimGroups: '' };
    expect((on as Record<string, unknown>).requireVerifiedEmail).toBe(true);
    expect(ssoInput(on, ORIGIN, '')).toEqual(wire('console-oidc.json'));
    const off = { ...on, id: 'entra-oidc', displayName: 'Entra ID', requireVerifiedEmail: false };
    expect(ssoInput(off, ORIGIN, '')).toEqual(wire('console-oidc-unverified-email.json'));
    // A stored opt-out reopens off and saves back off.
    const row = { ...(wire('list-oidc.json') as unknown as SsoBackendRow) };
    row.config = { ...(row.config as Extract<SsoBackendRow['config'], { kind: 'oidc' }>), requireVerifiedEmail: false };
    expect(ssoValues(row).requireVerifiedEmail).toBe(false);
    expect((ssoInput(ssoValues(row), ORIGIN, '').config as { requireVerifiedEmail?: boolean }).requireVerifiedEmail).toBe(false);
  });

  it('turning the switch off warns, and the body carries it off', async () => {
    const { api } = setup([OIDC_ROW], { rest: ['corp-oidc'] });
    const detail = await screen.findByTestId('sso-editor-page');
    const box = await within(detail).findByRole('checkbox', { name: 'Require a verified email address' });
    expect(box).toBeChecked();
    expect(within(detail).queryByTestId('sso-verified-email-off')).toBeNull();
    fireEvent.click(box);
    expect(within(detail).getByTestId('sso-verified-email-off')).toHaveTextContent(/anyone who can set an arbitrary email address at the provider can sign in/);
    fireEvent.click(within(detail).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(api.save).toHaveBeenCalledTimes(1));
    expect((api.save as ReturnType<typeof vi.fn>).mock.calls[0]![0].config).toMatchObject({ kind: 'oidc', requireVerifiedEmail: false });
  });

  it('the list marks rows with problems and rows sign-in does not offer; the opened row lists the problems', async () => {
    const broken: SsoBackendRow = {
      ...OIDC_ROW,
      id: 'old-oidc',
      displayName: 'Old OIDC',
      config: { ...(OIDC_ROW.config as Extract<SsoBackendRow['config'], { kind: 'oidc' }>), issuerUrl: '', clientId: '' },
      problems: [
        { field: 'config.issuerUrl', code: 'required', message: 'is required' },
        { field: 'config.clientId', code: 'required', message: 'is required' },
      ],
      signInReady: false,
    };
    setup([{ ...OIDC_ROW, problems: [], signInReady: true }, broken]);
    await screen.findByRole('table', { name: 'Single sign-on' });
    expect(screen.getByTestId('sso-not-offered-old-oidc')).toHaveTextContent('Not offered at sign-in');
    expect(screen.getByTestId('sso-problems-old-oidc')).toHaveTextContent('Needs attention');
    expect(screen.queryByTestId('sso-not-offered-corp-oidc')).toBeNull();
    expect(screen.queryByTestId('sso-problems-corp-oidc')).toBeNull();

    cleanup();
    setup([broken], { rest: ['old-oidc'] });
    const detail = await screen.findByTestId('sso-editor-page');
    const list = await within(detail).findByTestId('sso-problems');
    const text = stripIsolates(list.textContent ?? '');
    expect(text).toMatch(/Not offered at sign-in/);
    expect(text).toMatch(/Issuer URL: Enter a value\./);
    expect(text).toMatch(/Client ID: Enter a value\./);
  });

  it('a save the server refuses shows its problems, the first at its field', async () => {
    const { api } = setup([OIDC_ROW], { rest: ['corp-oidc'] });
    (api.save as ReturnType<typeof vi.fn>).mockImplementationOnce(async () => {
      throw new SsoAdminError(400, 'POST /admin/sso failed (400)', [
        { field: 'config.issuerUrl', code: 'issuer_query', message: 'an issuer address has no query or fragment' },
        { field: 'config.redirectUrl', code: 'invalid_url', message: 'is not a valid address' },
      ]);
    });
    const detail = await screen.findByTestId('sso-editor-page');
    fireEvent.input(await within(detail).findByRole('textbox', { name: 'Issuer URL' }), { target: { value: 'https://idp.example.org/?tenant=1' } });
    fireEvent.click(within(detail).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(within(detail).getByTestId('sso-problems')).toBeInTheDocument());
    const text = stripIsolates(within(detail).getByTestId('sso-problems').textContent ?? '');
    expect(text).toMatch(/Issuer URL: An issuer address has no query \(\?\) or fragment \(#\)\./);
    expect(text).toMatch(/Redirect URL: Enter a full address/);
    // The first problem sits at its field.
    const issuer = within(detail).getByRole('textbox', { name: 'Issuer URL' });
    await waitFor(() => expect(issuer).toHaveAttribute('aria-invalid', 'true'));
    expect(within(detail).getByTestId('setting-issuerUrl')).toHaveTextContent('An issuer address has no query (?) or fragment (#).');
  });

  it('the client carries the refused fields of a 400 invalid_sso_config', async () => {
    const body = { error: 'invalid_sso_config', fields: [{ field: 'config.issuerUrl', code: 'required', message: 'is required' }] };
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status: 400, headers: { 'content-type': 'application/json' } }));
    vi.stubGlobal('fetch', fetchMock);
    try {
      const err = await createHttpSsoAdminApi('').save(wire('console-oidc.json') as unknown as SsoBackendInput).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(SsoAdminError);
      expect((err as SsoAdminError).fields).toEqual(body.fields);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('SAML: signed assertions cannot be switched off', async () => {
    const { api } = setup([SAML_ROW], { rest: ['corp-saml'], now: NOW });
    const detail = await screen.findByTestId('sso-editor-page');
    fireEvent.click(await within(detail).findByRole('checkbox', { name: 'Require signed assertions' }));
    fireEvent.click(within(detail).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(within(detail).getByText('Must be on: this server does not accept unsigned SAML assertions.')).toBeInTheDocument());
    expect(api.save).not.toHaveBeenCalled();
  });
});
it('makes provider logout opt-in and clears the opt-in on an edit',async()=>{
 const {api}=setup([OIDC_ROW],{rest:['corp-oidc']});
 const option=await screen.findByRole('checkbox',{name:'Sign out at the identity provider'});
 expect(option).not.toBeChecked();
 fireEvent.click(option);
 fireEvent.click(screen.getByRole('button',{name:'Save changes'}));
 await waitFor(()=>expect(api.save).toHaveBeenCalledTimes(1));
 const saved=(api.save as ReturnType<typeof vi.fn>).mock.calls[0]![0];
 expect(saved.config.federatedLogout).toBe(true);
 const values=ssoValues(saved);
 expect(values.federatedLogout).toBe(true);
 expect(ssoInput({...values,federatedLogout:false}).config).toHaveProperty('federatedLogout',false);
});
