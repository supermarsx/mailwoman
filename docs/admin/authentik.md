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
4. Map an administrator-controlled, unique mailbox address. Mailwoman matches usernames without regard to case. New Authentik presets require an explicit email claim. For an existing backend, enable **Require a mapped mailbox email** to prevent fallback to a username, subject or NameID. Ensure users cannot choose another person's identifier.

## Copy connection details

Choose the protocol first. For a new provider, paste the base address and enter the slug, or paste a full application URL into **Authentik base URL**. The editor recognizes these forms locally, including an installation prefix before `/application/`.

| Protocol | Example |
|---|---|
| OIDC issuer | `https://auth.example.org/application/o/mailwoman/` |
| OIDC discovery | `https://auth.example.org/application/o/mailwoman/.well-known/openid-configuration` |
| SAML metadata | `https://auth.example.org/application/saml/mailwoman/metadata/` |

Choose **Use Authentik** to apply the preset. The Authentik section also appears when editing a saved provider with one of these application addresses. Copy **Application launch URL** into the Authentik application to start a Mailwoman login from the dashboard. This starts a new request even for SAML. Use the separate callback or ACS value for the provider's return address. Copy **SCIM base URL** to a [SCIM provider](./scim.md) if you use provisioning. These addresses contain no client secret or bearer token.

## Restrict mailbox access by group

In **Claim mapping**, set **Groups claim** to the name used by your provider, such as `groups`. In **Mailbox sign-in requirements**, add each group as one entry. For example, to admit employees from two teams, put `Employees` under **Member of every group** and put `Support` and `Mail users` under **Member of at least one group**. A member of Support who lacks Employees will be refused.

Both lists apply together. An empty list adds no restriction. Each accepts up to 64 names of up to 256 characters. Matching is exact and case-sensitive. Use an OIDC array of strings or repeated SAML attribute values. A single string such as `Mail users` represents one name. When group rules are enabled, a missing mapped claim fails the check even if another attribute lists groups.

Mailwoman evaluates these rules at mailbox sign-in before allowlist lookup, SCIM admission or account creation. They do not revoke existing sessions. Use SCIM deactivation to block a user and revoke access immediately. Administrator access uses separate role mappings. Test a permitted and a denied identity before general rollout. The audit reasons `error:mailbox_email` and `error:mailbox_groups` distinguish a missing or incomplete mapped address from an unmet membership rule.

## OpenID Connect

1. In Authentik, create an application with an OAuth2/OpenID provider. Choose a confidential client, a signing key for RS256, and the per-provider issuer mode. Add the exact Mailwoman callback as a **Strict** redirect URI. Use the actual backend ID if you changed it.
2. Include the `openid`, `email` and `profile` scope mappings. Return the mailbox address as `email` and its actual verification status as `email_verified`. Authentik 2025.10 and later defaults this claim to false. Use a trustworthy verification source for the mapping and keep **Require a verified email address** enabled. Never hard-code true to make a test pass. See [Authentik's OAuth2 provider reference](https://docs.goauthentik.io/add-secure-apps/providers/oauth2/).
3. In the new Mailwoman OIDC backend, expand **Authentik**. Enter the Authentik base URL and application slug separately, then choose **Use Authentik** before entering the secret. Confirm the issuer is `https://auth.example.org/application/o/mailwoman/` including the final slash. The application slug and backend ID serve different purposes.
4. Enter the client ID and secret from Authentik. Check the redirect URI matches the registered value. Keep the default scopes. Enable and save the backend.
5. From the Mailwoman server network, check that `https://auth.example.org/application/o/mailwoman/.well-known/openid-configuration` returns JSON. The `issuer` must match exactly. Ensure the advertised signing key, token and user information endpoints are reachable without interactive proxy challenges. Mailwoman uses authorization code flow with PKCE and a nonce.

## Administrator sign-in and group mappings

Keep a local Super admin available for recovery. The OIDC application must enforce MFA in Authentik. Mailwoman trusts the provider's authentication flow and does not check an `amr` or `acr` value. Local password sign-in and its factors remain available separately.

1. Save an enabled, whole-deployment OIDC provider with HTTPS issuer and callback URLs, verified email required and **Groups claim** set to the claim Authentik returns. Use the same callback URI as mailbox login. Give the application only the groups needed for access.
2. Create a local administrator with the maximum roles and domain scope that person should be allowed. Environment accounts and administrators holding Super admin are excluded.
3. As a full Super admin, open the saved provider and choose **Administrator sign-in**. Link the stable OIDC `sub` to the exact local administrator username. Choose stable subjects in Authentik. Never reuse a linked account name without removing its mapping.
4. Map an exact, case-sensitive group name to each allowed role. For example, link the operator to a local account with Auditor and Helpdesk and map `Mail auditors` to Auditor. A member of only that group receives Auditor for the session. A user with no matching assigned role cannot sign in. Local domain restrictions and denials still apply. Allow overrides are excluded.
5. Turn on **Allow administrator sign-in**, save the policy and complete the administrator verification prompt. Test from the console sign-in page in a private window. Verify the granted roles and check a login without the group. The browser must return to the same host and deployment prefix.

Membership is evaluated at sign-in. To remove access immediately, revoke the administrator session or disable the policy. Policy changes invalidate its existing sessions. Editing the provider clears the policy and requires a fresh review. SCIM manages the mailbox directory separately and never grants administrator access.

## SAML 2.0

1. In Mailwoman, choose **SAML 2.0** and set the backend ID. Copy the public ACS URL and SP entity ID from the editor.
2. In Authentik, create a SAML provider and application. Use the ACS URL as the POST destination and the SP entity ID as the audience. Keep the IdP issuer separate from the SP entity ID. Use a stable persistent NameID and a property mapping that sends the controlled mailbox address as the `email` attribute. SAML has no equivalent Mailwoman check for `email_verified`.
3. Set a signing certificate and sign the assertion using RSA-SHA256 with SHA-256 digest. Leave assertion encryption off for this configuration. The [Authentik SAML provider](https://docs.goauthentik.io/add-secure-apps/providers/saml/) documents RSA-OAEP MGF1P key transport, while Mailwoman requires [XML Encryption 1.1 OAEP with MGF1-SHA256](./sso.md#wantEncrypted). If encryption is mandatory, verify compatible algorithms before proceeding.
4. Download the provider's metadata from Authentik. In Mailwoman upload or paste the XML and choose **Use these values**. Confirm the HTTP-Redirect sign-in URL and signing certificate against Authentik. The metadata URL alone does not import or refresh certificates. Keep **Require signed assertions** enabled. Match **Email claim** to the exact attribute name and save the enabled backend.
5. Start at the Mailwoman sign-in page. An IdP-initiated response lacks a pending Mailwoman request. Authentik must return the original request ID, a valid time window, the exact ACS recipient and the configured audience.

## Choose what sign-out ends

Browser sign-out ends the local Mailwoman session first. To also sign out of the Authentik application, enable **Sign out at the identity provider** on its OIDC provider in Mailwoman. Save, sign in again, then sign out. Verify that the browser opens the discovered Authentik end-session page. Test the mailbox and administrator separately if you enabled both. Keep a separate recovery administrator available during testing.

By default, Authentik ends the session for that application and keeps its wider sign-in session active. For organization-wide sign-out, review the [Authentik provider logout behavior](https://docs.goauthentik.io/add-secure-apps/providers/oauth2/frontchannel_and_backchannel_logout/) and the provider’s invalidation flow. This can sign the person out of other applications. Mailwoman initiates the browser redirect only. It does not process provider-initiated front-channel or back-channel logout notifications.

## Verify and troubleshoot

Use a private browser window. Choose the provider from Mailwoman, complete MFA and verify the resulting mailbox address. Repeat with an unprovisioned test identity to confirm allowlist denial. Test domain restrictions separately. Check the server's SSO audit records and Authentik events for the same time if login fails. Keep tokens, assertions, client secrets and callback parameters out of support tickets.

| Symptom | Check |
|---|---|
| No sign-in button | Enter the mailbox domain, confirm the provider is enabled and review **Not offered at sign-in** in the editor. |
| Redirect rejected or callback missing | Compare the HTTPS scheme, host, port, public prefix, backend ID and trailing slash on both sides. |
| OIDC login refused | Check issuer mode, signing key, client credentials, verified email and the account's first-login policy. |
| SAML login refused | Start a fresh login from Mailwoman. Check clock synchronization, audience, ACS, attribute names and the signing certificate. Import updated metadata before removing a retiring certificate. |
| A second login skips the password | Check the [sign-out setting](./sso.md#federatedLogout) and Authentik’s invalidation flow. Sign out of Authentik separately to test a fresh authentication. |

If rollout fails, disable the backend from the retained administrator session. Existing accounts are kept. See [Single sign-on](./sso.md) for provider fields and first-login rules.

For automated mailbox onboarding and access revocation, [connect Authentik's SCIM provider](./scim.md).
