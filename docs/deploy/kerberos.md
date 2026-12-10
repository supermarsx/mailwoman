# Kerberos

Mailwoman can use Kerberos or NTLMv2 through system GSSAPI when connecting to an [Exchange Web Services backend](../admin/domain-providers.md). Mailwoman acquires a credential for the signed-in account using its Exchange password and uses it inside the server for EWS. This is upstream authentication. Webmail sign-in continues to use the deployment's configured [sign-in method](../admin/sso.md).

## Linux runtime

Use the dynamically linked Linux build with MIT GSSAPI installed. On Debian, the relevant packages are `libgssapi-krb5-2` and, for **NTLMv2 (GSSAPI)**, `gss-ntlmssp`. The statically linked scratch image cannot load system GSSAPI.

The NTLM mechanism's LM compatibility level must be at least 3. The mechanism and packaged image use level 3 by default.

Build the image variant with those packages:

```sh
docker build --target runtime-gssapi \
  --build-arg "MW_BUILD_REVISION=$(git rev-parse HEAD)" \
  -t mailwoman:gssapi .
```

Use this image in your Compose file. For Kerberos, mount the site's `krb5.conf` read-only under `/etc/krb5.conf`, or supply it in a derived image. Deployments managed by the script can use `./deploy.sh deploy --image mailwoman:gssapi`, using the derived image tag when it carries the realm configuration. Keep the configuration readable to the Mailwoman service user. The server needs network access to the configured KDC and a verified HTTPS route to Exchange.

## Exchange backend

1. Register the `HTTP/<exchange-host>` service principal for the Exchange HTTPS endpoint. Use that fully qualified hostname in the Mailwoman backend URL.
2. Configure the system realm and host-to-realm mapping. Use the backend username format to match the exact spelling of the user's Kerberos principal. Keep the existing backend username spelling when switching an enrolled account to or from Kerberos.
3. Select **Kerberos (GSSAPI)** or **NTLMv2 (GSSAPI)** in the EWS backend. For NTLM, enter the Windows domain.
4. Run the authenticated backend diagnostic with an account on that domain. A reachability check alone only verifies the route and TLS.

Each GSSAPI exchange uses the account's own credential. The server does not read the user's browser tickets, use the process default ticket cache, or request delegation. IMAP, POP3, SMTP and LDAP keep their existing authentication methods.

## Related

- [Exchange (EWS) bridge](../bridges/ews.md)
- [Single sign-on](../admin/sso.md)
- [Header authentication](./reverse-proxy.md#header-authentication)
- [LDAP directory](./ldap.md)
