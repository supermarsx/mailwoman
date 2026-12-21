# Set up Authentik sign-in

Use the **Authentik** preset for OpenID Connect (OIDC), or follow the SAML steps if your organization uses SAML. These providers sign people into Mailwoman mailboxes. Keep a separate administrator session open while you test.

## Plan the addresses and access policy

These examples use Authentik at `https://auth.example.org` and Mailwoman at `https://mail.example.org/webmail`. Replace both with your public HTTPS addresses. If Mailwoman runs at the site root, remove `/webmail` everywhere. Keep the public prefix even if your reverse proxy strips it upstream.

| Purpose | Example |
|---|---|
| Authentik application slug | `mailwoman` |
| Mailwoman OIDC backend ID | `authentik` |
| OIDC redirect URI | `https://mail.example.org/webmail/api/sso/authentik/callback` |
| Mailwoman SAML backend ID | `authentik-saml` |
| SAML assertion consumer service (ACS) | `https://mail.example.org/webmail/api/sso/authentik-saml/acs` |
| SAML service provider (SP) entity ID and metadata | `https://mail.example.org/webmail/api/sso/authentik-saml/metadata` |

1. In Authentik, restrict the application's access to the intended users or groups. If you deploy both protocols, use separate applications with distinct slugs.
2. Require MFA in the Authentik authentication flow. Configure the [Authenticator validation stage](https://docs.goauthentik.io/add-secure-apps/flows-stages/stages/authenticator_validate/) to require enrollment or deny users without a device. Mailwoman does not run its local second-factor challenge after SSO.
3. In Mailwoman, open **Single sign-on → Add a login backend**. Keep **Allowlist** for the first test, provision a test mailbox and select **One domain** if this provider serves only that domain. **Whole deployment** can match accounts across domains.
4. Map an administrator-controlled, unique mailbox address. Mailwoman matches usernames without regard to case. If the email is missing, a mapped username or the subject can become the login identifier. Require the address at the provider and ensure users cannot choose another person's identifier. Group claims do not grant Mailwoman roles.

## OpenID Connect

1. In Authentik, create an application with an OAuth2/OpenID provider. Choose a confidential client, a signing key for RS256, and the per-provider issuer mode. Add the exact Mailwoman callback as a **Strict** redirect URI. Use the actual backend ID if you changed it.
2. Include the `openid`, `email` and `profile` scope mappings. Return the mailbox address as `email` and its actual verification status as `email_verified`. Authentik 2025.10 and later defaults this claim to false. Use a trustworthy verification source for the mapping and keep **Require a verified email address** enabled. Never hard-code true to make a test pass. See [Authentik's OAuth2 provider reference](https://docs.goauthentik.io/add-secure-apps/providers/oauth2/).
3. In the new Mailwoman OIDC backend, expand **Authentik**. Enter the Authentik base URL and application slug separately, then choose **Use Authentik** before entering the secret. Confirm the issuer is `https://auth.example.org/application/o/mailwoman/` including the final slash. The application slug and backend ID serve different purposes.
4. Enter the client ID and secret from Authentik. Check the redirect URI matches the registered value. Keep the default scopes. Enable and save the backend.
5. From the Mailwoman server network, check that `https://auth.example.org/application/o/mailwoman/.well-known/openid-configuration` returns JSON. The `issuer` must match exactly. Ensure the advertised signing key, token and user information endpoints are reachable without interactive proxy challenges. Mailwoman uses authorization code flow with PKCE and a nonce.

## SAML 2.0

1. In Mailwoman, choose **SAML 2.0** and set the backend ID. Copy the public ACS URL and SP entity ID from the editor.
2. In Authentik, create a SAML provider and application. Use the ACS URL as the POST destination and the SP entity ID as the audience. Keep the IdP issuer separate from the SP entity ID. Use a stable persistent NameID and a property mapping that sends the controlled mailbox address as the `email` attribute. SAML has no equivalent Mailwoman check for `email_verified`.
3. Set a signing certificate and sign the assertion using RSA-SHA256 with SHA-256 digest. Leave assertion encryption off for this configuration. The [Authentik SAML provider](https://docs.goauthentik.io/add-secure-apps/providers/saml/) documents RSA-OAEP MGF1P key transport, while Mailwoman requires [XML Encryption 1.1 OAEP with MGF1-SHA256](./sso.md#wantEncrypted). If encryption is mandatory, verify compatible algorithms before proceeding.
4. Download the provider's metadata from Authentik. In Mailwoman upload or paste the XML and choose **Use these values**. Confirm the HTTP-Redirect sign-in URL and signing certificate against Authentik. The metadata URL alone does not import or refresh certificates. Keep **Require signed assertions** enabled. Match **Email claim** to the exact attribute name and save the enabled backend.
5. Start at the Mailwoman sign-in page. An IdP-initiated response lacks a pending Mailwoman request. Authentik must return the original request ID, a valid time window, the exact ACS recipient and the configured audience.

## Verify and troubleshoot

Use a private browser window. Choose the provider from Mailwoman, complete MFA and verify the resulting mailbox address. Repeat with an unprovisioned test identity to confirm allowlist denial. Test domain restrictions separately. Check the server's SSO audit records and Authentik events for the same time if login fails. Keep tokens, assertions, client secrets and callback parameters out of support tickets.

| Symptom | Check |
|---|---|
| No sign-in button | Enter the mailbox domain, confirm the provider is enabled and review **Not offered at sign-in** in the editor. |
| Redirect rejected or callback missing | Compare the HTTPS scheme, host, port, public prefix, backend ID and trailing slash on both sides. |
| OIDC login refused | Check issuer mode, signing key, client credentials, verified email and the account's first-login policy. |
| SAML login refused | Start a fresh login from Mailwoman. Check clock synchronization, audience, ACS, attribute names and the signing certificate. Import updated metadata before removing a retiring certificate. |
| A second login skips the password | Mailwoman web sign-out ends the local session only. Sign out of Authentik separately to test a fresh authentication. |

If rollout fails, disable the backend from the retained administrator session. Existing accounts are kept. See [Single sign-on](./sso.md) for provider fields and first-login rules.
