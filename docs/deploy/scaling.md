# Scaling and multi-location deployments

Mailwoman has shared durable storage and some distributed coordination primitives.
It does **not** yet provide a complete horizontally scaled or geographically
sharded mail service. Increasing the replica count is not sufficient to make
engine synchronization, live notifications and local search behave as one service.

This is a source audit, not a load-test result. Targets such as **20,000 sustained,
50,000 burst and 100,000 peak** must first specify whether they mean registered
accounts, simultaneously connected browsers, active mailbox sessions, requests per
second, or message operations per second. No throughput or user-count capacity is
claimed for the current implementation or for the default 4 GiB/four-core instance.

## Current capabilities and boundaries

| Area | Implemented | Boundary for multiple replicas |
|---|---|---|
| Durable account, mail and session storage | SQLite or shared PostgreSQL, with transactional writes. | Use PostgreSQL for a shared database. Transactions do not establish upstream connection ownership or distribute in-memory events. See [`mw-store`](https://github.com/supermarsx/mailwoman/blob/master/crates/mw-store/src/lib.rs). |
| Shared cache | Optional Redis/Valkey tier behind process-local memory, with store/loader fallback. | This is a cache, not an account coordinator or WebSocket event bus. Invalidating one process's memory cache does not actively evict another process's memory entries. See [`mw-cache`](https://github.com/supermarsx/mailwoman/blob/master/crates/mw-cache/src/lib.rs). |
| Scheduled jobs | Database task leases, owner renewal and stale-run recovery. | These coordinate registered scheduler tasks; they are not a blanket lease around every background loop. See [`jobs`](https://github.com/supermarsx/mailwoman/blob/master/crates/mw-server/src/jobs.rs). |
| Outgoing submissions | Durable compare-and-set attempt claims and explicit uncertain-delivery state. | Preserve those claims and outcome semantics through any worker separation; do not independently replay a send after a lost acknowledgement. See [`dispatcher`](https://github.com/supermarsx/mailwoman/blob/master/crates/mw-engine/src/dispatcher.rs), [`jmap`](https://github.com/supermarsx/mailwoman/blob/master/crates/mw-engine/src/jmap.rs) and [`store v2`](https://github.com/supermarsx/mailwoman/blob/master/crates/mw-store/src/v2.rs). |
| Upstream synchronization | In engine mode, PostgreSQL can coordinate autonomous startup backfill, backend watch and periodic catch-up through a renewable account lease. | Each process still registers account runtimes. Interactive upstream operations continue to run on the serving process. See [`postgres_watch`](https://github.com/supermarsx/mailwoman/blob/master/crates/mw-engine/src/postgres_watch.rs). |
| Realtime browser notifications | Local broadcast plus optional replay of durable mail and crypto state for currently subscribed WebSocket/SSE accounts. | Replay coalesces advances to absolute state tokens. Native push and webhooks continue through their existing dispatch paths. See [`push`](https://github.com/supermarsx/mailwoman/blob/master/crates/mw-server/src/push.rs). |
| Admission and abuse controls | Durable request-protection budgets and sign-in failures serialize relevant transitions in the store. | Other token buckets, resource gates and diagnostic history remain process-local. Replicas can multiply those local budgets. With `MW_REQUEST_PROTECTION_ACCOUNTING=write-behind` (SQLite only), N processes on one file can together admit up to about (N − 1) times a subject's limit within one flush interval; see [optional modes](../admin/performance-modes.md#write-behind-request-protection-accounting). See [`store protection`](https://github.com/supermarsx/mailwoman/blob/master/crates/mw-store/src/request_protection.rs), [`rate limits`](https://github.com/supermarsx/mailwoman/blob/master/crates/mw-server/src/rate_limit.rs), and [`request budgets`](https://github.com/supermarsx/mailwoman/blob/master/crates/mw-server/src/request_budget.rs). |
| Search | Per-process index, in memory or a configured local directory, with startup reconciliation. | Give each writer its own index directory. `MW_INDEX_PUBLICATION_ACK=journal` supports SQLite and PostgreSQL with one engine per database. PostgreSQL journal mode holds an extra database session. See [optional modes](../admin/performance-modes.md#journal-acknowledgement-for-search-index-publication) and [`engine mode`](https://github.com/supermarsx/mailwoman/blob/master/crates/mw-server/src/engine_mode.rs). |
| Uploaded attachments | Metadata in the database; sealed objects on the configured upload backend. | Replicas need access to the same objects, through a suitable shared backend. Migrating only database rows does not copy attachment objects. See [`upload storage`](https://github.com/supermarsx/mailwoman/blob/master/crates/mw-store/src/upload.rs). |
| Kubernetes deployment | Configurable replica count, default SQLite storage on one ReadWriteOnce PVC, Recreate rollout strategy. | The chart is not a ready-made HA or sharding topology. Review the database, objects, index and ownership boundaries before adding replicas. See [chart deployment](https://github.com/supermarsx/mailwoman/blob/master/packaging/helm/mailwoman/templates/deployment.yaml). |
| Connection pools | Each store opens its own bounded SQLx pool. | Replica counts multiply total connections. Budget foreground and worker pools against database capacity; shared PostgreSQL does not remove this limit. |

## Account coordination on PostgreSQL

Set `MW_POSTGRES_ACCOUNT_COORDINATION=on` on all engine replicas sharing the same
PostgreSQL database to enable account coordination. The default is off.

- The database grants a 90-second lease with a generation counter and rejects
  completion or renewal from a stale owner. The holder renews every 30 seconds.
  A standby rechecks periodically and can take over after expiration. Lease
  loss stops the local watcher and interrupts its autonomous sync futures.
- A completed startup backfill is recorded in PostgreSQL so a standby can reuse
  it. A successor checks for Inbox updates that arrived while no watcher was
  running. Automatic catch-up defers when the database is under pressure.
- Each API replica polls subscribed account state on a five-second interval,
  within a bounded background budget. A new WebSocket or SSE connection reads
  current state after authenticating. Replay advances existing state tokens, so
  clients use their normal JMAP changes requests to fetch details. Queue
  pressure and large subscription sets can extend delivery past one interval.

Use the same coordination setting across the deployment. Validate failover and
replica safety in staging before increasing the replica count.

## Required coordination before broad horizontal scaling

1. **Account operation routing.** Route foreground provider operations to the
   owner and enforce the ownership generation where account state is mutated.
   Preserve durable submission claims and uncertain-delivery outcomes.
2. **Cross-replica delivery.** Define durable native push and webhook delivery,
   including per-destination acknowledgement and retry handling.
3. **Shared-state boundaries.** Define cache invalidation, security-policy refresh,
   cluster-wide budgets, object storage and search ownership. Coordinate every
   background loop rather than assuming scheduler leases cover it.
4. **Failure qualification.** Exercise owner loss, network partitions, database
   failover, event replay, expired sessions and rolling upgrades while checking
   for lost notifications, duplicate upstream work and duplicate sends.

## Per-location and account sharding

A future multi-location deployment should have an explicit account-to-home-shard
mapping. A shard owns the account's synchronization, mutations, durable data and
search partition. Gateways route to that home rather than allowing every location
to write every account independently. Linked accounts and unified views need
account-scoped fan-out with authorization and partial-failure handling across
those homes.

This requires implementation and tests for routing, ownership handoff, account
migration, data-location policy, cross-shard operations and recovery. It is not a
current deployment switch. Replicating PostgreSQL or placing a load balancer in
front of several instances does not implement these application guarantees.

## Measuring a capacity target

Use the [load-testing tools](load-testing.md) on isolated production-profile
builds. Define mailbox counts, retained body sizes, connected WebSocket clients,
IMAP/Graph/JMAP provider behavior, search and upload traffic, and the duration of
bursts and peaks. Record accepted throughput, p95/p99 latency, errors, throttles,
missed notifications, queue age, upstream connections, database wait time and
resource usage. Include cold starts, reconnect storms and a failed replica.

Start with a small measured deployment and increase one dimension at a time.
A passing functional suite, a 4 GiB/four-core default, or a source-level crate
extraction is not evidence that a 20k/50k/100k target has been reached.
