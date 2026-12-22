# Provision mailboxes from Authentik with SCIM

Connect Authentik to Mailwoman to add people to the local mailbox directory before their first sign-in and revoke local sessions when they leave. Configure [OpenID Connect or SAML](./authentik.md) separately for sign-in. Your mail server still owns the upstream mailbox, credentials and messages.

## Connect one domain

1. Open **Single sign-on → SCIM provisioning** in the Mailwoman admin console. Use an account with global `sso.read`, `sso.write`, `users.write` and `users.flags` grants. Keep the SSO backend on **Allowlist** for the test.
2. Enter a recognizable label and one canonical domain such as `example.org`. Create the token and complete the admin verification prompt. Store the bearer value immediately in a secret manager. Mailwoman retains only its digest.
3. In Authentik, create a [SCIM provider](https://docs.goauthentik.io/add-secure-apps/providers/scim/) and attach it as a backchannel provider to the application used for sign-in. Choose **Static token**. Paste the token value without a `Bearer` prefix. Use the SCIM base URL shown in Mailwoman, such as `https://mail.example.org/webmail/scim/v2`. Preserve any public deployment prefix and ensure your reverse proxy forwards the Authorization header.
4. Limit the application to a test group. Map a unique `userName`, stable `externalId`, `displayName`, Boolean `active` and an administrator-controlled primary `emails[].value` matching the address your sign-in provider asserts. If the email field is omitted, `userName` must itself be a valid mailbox address. Use one token and one mapping per domain. Leave password synchronization off.
5. Sync a new test user. Confirm the directory record in **Users**, then sign in with that identity. Domain and first-sign-in rules still apply. Set `active` to false, sync again and check that the prior session stops working and a fresh sign-in fails. Restore `active` to true to confirm that the SCIM hold clears.

## Lifecycle and access

| Change | Effect in Mailwoman |
| --- | --- |
| Create a user | Adds an explicitly provisioned mailbox to the SSO allowlist. Existing unmanaged directory entries cannot be claimed. |
| Update a user | Changes the directory display name or SCIM identifiers. The mailbox address is fixed. |
| Set `active` to false | Blocks local sign-in and revokes matching sessions. Upstream messages remain in place. |
| Set `active` to true | Clears a hold applied by this SCIM resource. An administrator's independent hold remains in force. |
| Delete a user | Removes the resource from SCIM results and group memberships, revokes access and retains its disabled local record. Re-provisioning requires the same mailbox and matching nonempty `externalId`, and assigns a new SCIM ID. Use deactivation for temporary suspensions. |
| Sync a group | Tracks membership among SCIM users of this domain. Membership grants no administrative roles, mail access or group permissions. |

Each token can manage all SCIM resources in its domain. To rotate a token, issue another for the same domain, replace the secret in Authentik, verify the sync and revoke the old token. Revoking a token stops further provisioning calls with that credential. It leaves synchronized identities in place. Check the audit log for resource changes and token issuance or revocation.

## Compatibility and troubleshooting

The base URL accepts authenticated SCIM 2.0 requests for `ServiceProviderConfig`, `ResourceTypes`, `Schemas`, `Users` and `Groups`. Collections support listing and creation. Individual users and groups support GET, PUT, PATCH and DELETE. Use `startIndex` and `count` for pages of up to 100 results. Equality filters include `userName eq "alice"`, `emails.value eq "alice@example.org"`, `active eq false`, group `displayName`, `id` and `externalId`. Requests are limited to 1 MiB, 100 patch operations and 2,000 direct users per group. Nested groups, bulk operations and password changes are unsupported.

- **401** — Check for a revoked token, a domain converted to an alias, or a proxy stripping authorization.
- **403** — Confirm that the primary mailbox belongs to the exact token domain. Aliases, subdomains and wildcards do not extend its scope.
- **409** — Check for a duplicate name, address or external ID, or a manual access hold. For a concurrent update, fetch the current record before retrying. Review retained disabled records before attempting to reuse an address.
