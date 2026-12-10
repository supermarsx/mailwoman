# Dedicated tenant deployments

Run one full stack per organization when each organization needs independent administrators, data, workers, backups, and credential rotation. A dedicated stack gives the tenant its own Mailwoman process, PostgreSQL database and login, Valkey instance, upload storage, and encryption key. Several stacks can share an image and a reverse proxy. Use separate hosts or worker pools when tenants also require infrastructure isolation.

## Set up two tenants behind one reverse proxy

On the Docker host, initialize one project per tenant. Use a unique state directory, project name, HTTPS origin, and loopback port per installation.

```sh
bash deploy.sh init --state-dir /srv/mailwoman/acme --project mailwoman-acme \
  --full-stack --mode engine --public-url https://mail.acme.example --port 8081
bash deploy.sh init --state-dir /srv/mailwoman/bravo --project mailwoman-bravo \
  --full-stack --mode engine --public-url https://mail.bravo.example --port 8082
```

In each state's `app.env`, set that installation's upstream configuration and set `MW_REQUIRE_PUBLIC_AUTHORITY=true`. Keep the credentials and `MW_SERVER_KEY` from each installation separate. The authority check requires a valid `MW_PUBLIC_URL`, checks the request's Host or HTTP authority including any non-default port, and returns HTTP 421 when it reaches the wrong instance. Mailwoman leaves `GET` and `HEAD` health probes under their existing access policy.

Configure the proxy with an exact virtual host for each public name. Preserve the client-facing authority when forwarding and reject unrecognized names at the proxy. Use a distinct TLS identity per public name or a certificate covering both names. Shared public paths on a single origin share browser security state, so use separate origins.

| Public origin | Proxy upstream |
| --- | --- |
| `https://mail.acme.example` | `http://127.0.0.1:8081` |
| `https://mail.bravo.example` | `http://127.0.0.1:8082` |

Review the two generated configurations and start each stack. The full-stack deployment defaults to PostgreSQL 19. Apply the same approved app image to both to avoid rebuilding it for each tenant.

```sh
bash deploy.sh doctor --state-dir /srv/mailwoman/acme
bash deploy.sh doctor --state-dir /srv/mailwoman/bravo
bash deploy.sh deploy --state-dir /srv/mailwoman/acme --prebuilt
bash deploy.sh deploy --state-dir /srv/mailwoman/bravo --prebuilt
```

Open each public URL, verify sign-in for its configured mail domains, and check its tenant admin console. On the Docker host, confirm that a request bearing Bravo's Host to the Acme backend returns 421. Repeat in the other direction.

```sh
curl -s -o /dev/null -w '%{http_code}\n' -H 'Host: mail.bravo.example' http://127.0.0.1:8081/
curl -s -o /dev/null -w '%{http_code}\n' -H 'Host: mail.acme.example' http://127.0.0.1:8082/
```

Back up each state directory with its own backup destination and recipient. Supply the intended state directory on every deploy, status, backup, restore, and rollback command. For independent incident response, use tenant-specific log access and upstream credentials. Mailwoman isolation also depends on the permissions granted by the upstream mail servers.

## Shared deployments

A single installation can serve several mail domains and delegate some administration by domain. These controls are intended for domains administered within the same trust boundary. Use dedicated stacks for organizations that require isolated data and independent administrators. See [Domains](../admin/domains.md) and [Scaling and high availability](scaling.md).

### Shared-tenant isolation requirements

Shared-tenant support requires a stable tenant ID independent of domain aliases and domain deletion or recreation. The verified public origin must bind each request to a tenant before authentication. Sessions, mail account IDs, directory and provisioning records, and service credentials must carry the same tenant ID. A tenant administrator's authority must derive from that binding on every request.

The same boundary must extend to linked accounts and background work, including caches, search and upload storage, upstream sync, internal and external events, audit and export, and backup and restore. Qualification must show that two tenants can use the same local account and resource IDs and that changing an alias, replaying an old token, or reassigning a worker cannot expose the other tenant's data.
