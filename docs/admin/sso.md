---
screen: true
---
# Single sign-on

The **Single sign-on** page lists the OpenID Connect (OIDC) and SAML 2.0 providers people can use to sign in to their mailbox. Each enabled provider appears as a button on the mailbox sign-in page, either for everyone or only for addresses in one domain.

For an Authentik deployment, follow [Set up Authentik sign-in](./authentik.md) for either protocol.

![The Single sign-on page with two OpenID Connect providers: Staff sign-in for the whole deployment, enabled, and Partner sign-in for example.org, disabled.](/screenshots/admin-access/sso-list.webp){.mw-shot}

1. **Add a login backend** opens an empty editor.
2. **Filter by scope** shows the providers of the whole deployment or of one domain. The search box and the **OIDC**, **SAML 2.0**, **Enabled** and **Disabled** buttons narrow the list further; they change only what is shown.
{.mw-callouts}

Each row has buttons to edit the provider, turn it off or on, and delete it. Turning a provider off and deleting it ask first; accounts made through a provider are kept in both cases.

A row can carry two badges from the server: **Needs attention** when the stored settings have problems, and **Not offered at sign-in** when the sign-in page does not use the provider at all. An opened provider lists each problem under "The server reports these problems with this provider:", as the field's label followed by what is wrong.

When you save a provider, the server checks the protocol settings and refuses the save when one is missing or not a valid address; the editor then lists the problems above the form and marks the first field. The server checks: for OpenID Connect the issuer URL (an `http` or `https` address without a query or fragment), client ID, redirect URL and the `openid` scope; for SAML the IdP SSO URL, at least one signing certificate, the entity ID, the ACS URL and the NameID format. Field names it does not know are refused too.

A stored provider that cannot be used is not offered at all: its button is not shown on the sign-in page, its sign-in address answers as for an unknown provider, and a SAML provider has no metadata address. That is the case for an OpenID Connect provider without an issuer URL, and for a SAML provider without an IdP SSO URL, a signing certificate, an entity ID or an ACS URL, or with **Require signed assertions** off.

::: warning A provider that is missing from the sign-in page
Look for the **Not offered at sign-in** badge in the list and open the provider: it lists the problems. Enter the missing settings again and save. See also [the upgrade note](/deploy/upgrade-notes/sso-provider-settings).
:::

## Before you start

- Register Mailwoman at your provider first. For OIDC you need the issuer address, a client ID and a client secret; for SAML, the provider's metadata or its sign-in address and signing certificate.
- Mailwoman's addresses for a provider contain its **Backend ID**: `/api/sso/<id>/callback` (OIDC), `/api/sso/<id>/acs` and `/api/sso/<id>/metadata` (SAML), under your server's public address.
- Viewing the page needs a role with `sso.read`, changing it `sso.write`; both must cover the whole deployment.

## Add a provider

1. Click **Add a login backend**.
2. Fill in the **Provider** group: backend ID, display name, protocol, scope, first-login policy and **Enabled**.
3. Fill in the group for the protocol you chose: **OpenID Connect**, or **Identity provider (SAML)** and **This server (SAML)**.
4. Check **Claim mapping**.
5. Click **Add backend** (or **Save changes** when editing). The page returns to the list.

![The editor of the Staff sign-in provider: the Provider group (backend ID, display name, protocol OIDC, scope, first-login policy, Enabled) and the OpenID Connect group with the Issuer URL, Client ID, Client secret and Redirect URL fields.](/screenshots/admin-access/sso-editor-oidc.webp){.mw-shot}


**Back to sign-in providers** and **Cancel** ask before they discard unsaved changes.

## Provider

<a id="id"></a>
### Backend ID

Lower-case letters, digits and hyphens, starting with a letter or digit. It is part of Mailwoman's addresses for the provider, so it cannot change once the provider exists: delete the provider and add it again to use another ID.

<a id="displayName"></a>
### Display name

The text of the button on the sign-in page.

<a id="kind"></a>
### Protocol

**OIDC** or **SAML 2.0**. The form shows the fields of the chosen protocol.

<a id="scope"></a>
### Scope

**Whole deployment** shows the button to everyone; **One domain** shows it only for addresses in the chosen domain. A provider scoped to one domain also signs in only accounts of that domain (its alias target counts as the same domain): if the address the provider answers with belongs to another domain, the sign-in is refused. A provider for the whole deployment can sign in any account.

<a id="firstLoginPolicy"></a>
### First-login policy

What happens when the provider confirms someone who has no account on this server yet:

- **Allowlist (deny unknown users)**, the default: the sign-in is refused.
- **Auto-create accounts on first login**: an account is made with the address from the provider. The server's rule for new users of the type "single sign-on" still applies; see [Pre-provisioned users and the first-sign-in rule](./preprovisioned-users.md).

<a id="enabled"></a>
### Enabled

Off keeps the settings but takes the button off the sign-in page, and nobody can sign in with the provider until it is turned on again.

## OpenID Connect

<a id="issuerUrl"></a>
### Issuer URL

The provider's issuer address. Mailwoman reads the provider's discovery document (`.well-known/openid-configuration`) and signing keys from it at each sign-in.

<a id="clientId"></a>
### Client ID and client secret

The client this server was registered as at the provider. The secret is stored encrypted and never shown again; leaving the field empty when editing keeps the stored secret.

<a id="redirectUrl"></a>
### Redirect URL

Leave empty to use this server's `/api/sso/<id>/callback`. Register the same address at the provider.

<a id="scopes"></a>
### Scopes

The scopes asked for at sign-in. `openid` is required. Default: `openid`, `email`, `profile`.

Sign-in uses the authorization code flow with PKCE (S256) and a nonce. Mailwoman checks the ID token's signature against the provider's published keys, its issuer, audience, expiry and nonce, then also reads the provider's user information endpoint if it has one. Claims from that endpoint are used only when its `sub` is the ID token's subject; otherwise they are ignored.

<a id="requireVerifiedEmail"></a>
### Require a verified email address

On by default. When the answer contains an email (the mapped **Email claim**, else `email`), the provider must also send `email_verified` as `true` (a boolean or the string `"true"`); otherwise the sign-in is refused.

Turn it off only for a provider that checks every address itself and does not send `email_verified`, for example Microsoft Entra ID. While it is off, the editor warns: "With this off, anyone who can set an arbitrary email address at the provider can sign in as the Mailwoman account with that address." Accounts are matched by that address, so turning it off trusts the provider to let nobody choose an address they do not own.

<a id="federatedLogout"></a>
### Sign out at the identity provider

Off by default. When enabled, a browser session created by this OIDC provider opens its logout page after Mailwoman signs the person out locally. The setting applies to new mailbox and administrator sign-ins. Native bearer sessions, password sign-ins and automatic expiry stay local.

Mailwoman uses the discovered `end_session_endpoint` only when it is HTTPS on the issuer’s origin with no credentials, query or fragment. The request includes the public client ID only. The provider may ask for confirmation, keep its wider session active or end sessions for other applications. If discovery omits the endpoint, the provider is disabled, or its issuer or client ID changes, sign-out stays local.

## SAML 2.0

![The SAML part of a new provider: provider metadata upload, IdP SSO and logout URLs, signing certificates, and this server's entity ID, ACS URL, NameID format and the signed and encrypted assertion switches.](/screenshots/admin-access/sso-saml.webp){.mw-crop}

What Mailwoman requires of the provider's answer: sign-in starts at Mailwoman (the provider answers a request Mailwoman sent), and the response carries exactly one assertion, signed (see [Require signed assertions](#wantAssertionsSigned)). The assertion must have a bearer subject confirmation whose data names this server's ACS URL as recipient, the request it answers (`InResponseTo`) and an expiry (`NotOnOrAfter`), and conditions with at least one audience restriction, each of which must name this server's entity ID. A response `Destination`, when present, must be this server's ACS URL. Configure the provider to send these.

A SAML provider is not offered at all while it has **Require signed assertions** off, no IdP SSO URL, no signing certificate, or no entity ID or ACS URL (see [above](#single-sign-on)).

<a id="idpMetadata"></a>
### Provider metadata

Upload or paste the provider's metadata. The page shows what it contains (entity ID, sign-in address for the HTTP-Redirect binding, sign-out address, signing certificates with their dates). **Use these values** copies the sign-in address, sign-out address and certificates into the form and keeps the metadata with the provider. The **IdP metadata URL** field is kept for reference only: the server does not fetch metadata from it.

<a id="idpSsoUrl"></a>
### IdP SSO URL

Where people are sent to sign in. Mailwoman sends its request with the HTTP-Redirect binding.

<a id="idpSloUrl"></a>
### IdP logout (SLO) URL

Where people are sent to sign out; leave empty when the provider has none.

<a id="idpCerts"></a>
### IdP signing certificates (PEM)

The certificates the provider signs with. A signature by any other certificate is refused. Add one from a `.pem` or `.crt` file or paste it. At least one is required. The list on the provider page shows whether each certificate is valid, expires within 30 days, or has expired.

<a id="spEntityId"></a>
### SP entity ID

The name this server uses towards the provider. Leave empty to use `/api/sso/<id>/metadata` on this server.

<a id="acsUrl"></a>
### ACS URL

Where the provider posts its answer. Leave empty to use `/api/sso/<id>/acs` on this server.

<a id="nameidFormat"></a>
### NameID format

The kind of user identifier asked from the provider. Default: `urn:oasis:names:tc:SAML:2.0:nameid-format:persistent`.

<a id="wantAssertionsSigned"></a>
### Require signed assertions

On by default, and it cannot be saved off: with the switch off the editor says "Must be on: this server does not accept unsigned SAML assertions." and does not save, and the server refuses such a save too. A save that leaves the switch out, or a stored provider without it, counts as on.

Sign-in does not depend on the switch: Mailwoman always requires a valid signature by one of the provider's certificates covering the assertion, either on the assertion itself or on the whole response. An unsigned response is refused, and so is a response that carries more than one assertion. A provider stored without a signing certificate, entity ID or ACS URL is not offered.

A provider stored with the switch explicitly off (for example by an API call made before the server refused it) is not offered: no button, no sign-in and no metadata. To find such providers:

- in the console, the **Not offered at sign-in** and **Needs attention** badges; the opened provider names **Require signed assertions** among its problems (in the API, `GET <console path>/sso`, a `problems` entry with `field` `config.wantAssertionsSigned`);
- in the database, rows of the `sso_config` table with `kind` = `saml` whose `config` column has `"want_assertions_signed":false`.

Open the provider, turn the switch on and save.

<a id="wantEncrypted"></a>
### Require encrypted assertions and the service provider private key

Leave **Require encrypted assertions** off for signed plaintext assertions. To require encryption, enter an unencrypted 2048- to 4096-bit RSA PKCS#8 private key in PEM format in **Service provider private key**. Mailwoman seals the key at rest, and the admin console never displays a saved key. Leave the key field blank when editing other settings to keep the current key.

If the switch was already saved on before upgrading, the provider now needs a valid decryption key and an IdP that sends encrypted assertions. Turn the switch off for an IdP that still sends signed plaintext.

Enter the matching public X.509 certificate in **Service provider encryption certificate** to publish it at `/api/sso/<id>/metadata`. If you omit the certificate, configure the IdP with the public certificate separately. Send only the public certificate to the IdP.

Configure the IdP to sign the entire Response with its pinned signing certificate and use XML Encryption 1.1 with AES-128-GCM or AES-256-GCM. The response carries one `EncryptedAssertion` whose `EncryptedData` includes an inline `EncryptedKey` in `ds:KeyInfo`. Key transport uses RSA-OAEP with SHA-256 for both the digest and MGF1. Include the two algorithm identifiers and omit `OAEPparams` to use an empty label. Mailwoman verifies the enclosing signature before decrypting and applies the same audience, recipient, time, request and replay checks to the decrypted assertion. [W3C XML Encryption 1.1](https://www.w3.org/TR/xmlenc-core1/)

With encryption enabled, the response field limit is 512 KiB as sent in base64 and the decrypted assertion is limited to 256 KiB. Choose the supported GCM and OAEP settings in your IdP before switching the provider to encrypted assertions.

## Claim mapping

![The Claim mapping group: email, username, display-name and groups claim fields.](/screenshots/admin-access/sso-claims.webp){.mw-crop}

<a id="claims"></a>
Which claim (OIDC) or attribute (SAML) of the provider's answer fills each part of the account.

| Field | Used for |
|---|---|
| **Email claim** | The address the person signs in as. Default: `email`. |
| **Username claim** | Used as the address only when the answer has no email. |
| **Display-name claim** | Read, but not used by the server. |
| **Groups claim** | Supplies [mailbox group requirements](./authentik.md#restrict-mailbox-access-by-group) and selects assigned roles for [explicitly linked OIDC administrators](./authentik.md#administrator-sign-in-and-group-mappings). Mailbox sign-in does not grant administrator access. |

## How a sign-in through a provider works

1. The person clicks the provider's button on the sign-in page and signs in at the provider.
2. Mailwoman checks the answer as described above. Each sign-in attempt can be completed only once and must finish within 10 minutes.
3. Mailwoman takes the address from the mapped email claim, then the email the provider asserted, then the username claim, then the provider's subject identifier, and looks for an account with that address (case does not matter). Without one, the first-login policy decides.
4. The sign-in is refused if the address's domain may not sign in, if an administrator disabled the account, or if the sign-in source is locked ([temporary sign-in locks](./signin-locks.md)).
5. Mailwoman opens a mailbox session.

Apart from the first-sign-in rule for new users, every refusal shows the same message, so the person cannot tell which check failed. The reason is recorded in the server's sign-in records.

Points to plan for:

- **No second factor from Mailwoman.** A sign-in through a provider does not ask for the authenticator code or passkey the person may have set up in Mailwoman. Require a second factor at the provider.
- **Matching by address.** Mailwoman matches accounts by the address in the answer. For OpenID Connect it requires the provider to mark that email as verified, unless you turned off [Require a verified email address](#requireVerifiedEmail); for SAML there is no such check. Use a provider where people cannot choose or change their own email address, or map **Email claim** to an attribute only your administrators can set.
- **No mail password.** A session opened through a provider stores no mail password and no mail server address. Actions that ask the person to confirm their password cannot use one for these sessions.
- **Signing out.** Signing out of Mailwoman ends the Mailwoman session only. The web app does not send people to the provider's sign-out address, so they stay signed in at the provider, and the next click on the provider's button may sign them in again without a password.

## Header authentication

A reverse proxy that authenticates people itself can pass the user name to Mailwoman in a header instead (`MW_HEADER_AUTH`). It is configured with environment variables, not on this page. Before you turn it on, read [Header authentication](../deploy/reverse-proxy.md#header-authentication): the proxy must remove any copy of the header that the browser sends, and none of the example proxy configurations does this.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| The button does not appear on the sign-in page | The provider is off, scoped to another domain, or not usable (empty protocol settings, or for SAML no certificate, entity ID or ACS URL, or **Require signed assertions** off). | Turn it on, check **Scope**, or open the provider and complete its settings. |
| Everyone gets a refusal after the provider's sign-in | **Allowlist (deny unknown users)** and no account exists for the address, or the claim mapping yields another address. | Create the accounts, choose **Auto-create accounts on first login**, or correct **Email claim**. |
| SAML sign-ins are always refused | The provider uses a different signing certificate, sends assertions that mismatch the encryption setting, or uses a different encryption profile. | Pin the current IdP signing certificate and check the response signature, configured SP encryption certificate and algorithms. |

## Related

- [Header authentication](../deploy/reverse-proxy.md#header-authentication)
- [Pre-provisioned users and the first-sign-in rule](./preprovisioned-users.md)
- [Mailwoman identity provider](./identity-provider.md)
- [Signing in](../getting-started/first-sign-in.md)
