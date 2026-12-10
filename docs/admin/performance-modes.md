---
title: Optional consistency trade-off modes
---
# Optional consistency trade-off modes

Three start-up switches let the server do less database work per request. Each one changes a consistency guarantee, which is stated below. On SQLite all three are **off by default**. On PostgreSQL the guard snapshot is **on by default** when every database precondition holds (see [Guard snapshot](#guard-snapshot)); the other two are off by default there too.

No throughput figures are published for these modes yet. Do not turn them on to reach a capacity target; turn one on only when you accept the trade described for it.

| Switch | Default | What it changes |
|---|---|---|
| [`MW_GUARD_SNAPSHOT`](configuration.md#mw-guard-snapshot) | `bounded` on PostgreSQL when its preconditions hold, else `off` | Reuses a recent authority check instead of reading it again on every request. |
| [`MW_INDEX_PUBLICATION_ACK`](configuration.md#mw-index-publication-ack) | `commit` | `Email/set` returns after the database commit instead of after the search-index commit. |
| [`MW_REQUEST_PROTECTION_ACCOUNTING`](configuration.md#mw-request-protection-accounting) | `synchronous` | Request-protection counters are written in batches instead of on every request. |

## Before you start

- **Backends and processes.** Journal acknowledgement requires one engine per database on SQLite and PostgreSQL. The guard snapshot and write-behind accounting can run with several processes. Their sections describe the bounds and database requirements.
- **A restart applies a change.** All the variables are read once at start-up.
- **Invalid values stop start-up.** Before it opens the database, the server checks every variable on this page. An unknown word or a number out of range stops it with `refusing to start: <VARIABLE>…` naming the variable.

At start-up the server logs the modes it is using in one line, for example:

```text
t34 modes: guard snapshot off; index publication commit (read fence 5000 ms, shutdown drain 10 s); request-protection accounting synchronous
```

In proxy mode there is no search index, so the line says `index publication not used (proxy mode)`, and the index variables are not checked.

## Guard snapshot

`MW_GUARD_SNAPSHOT=bounded` lets an ordinary signed-in browser request reuse the result of the authority read that an earlier request of the same session already made: the session row, its account and principal, the policy and feature settings, and the guard configuration (allow-lists, client access, maintenance mode). The request still runs every policy, clock and process check on that data; only the read is skipped.

A background task polls the database for authority changes every quarter of the staleness bound (at least every 25 ms). A reused result is accepted only while the last complete poll is younger than the bound and shows no change to anything the result depended on. When polls fail or fall behind, every request reads fresh.

**The trade.** A change made **by another process** on the same database (for example the `mailwoman admin` command, or a second server process) is honoured within the staleness bound, `MW_GUARD_SNAPSHOT_MAX_STALENESS_MS` (default 1000 ms, range 100 to 5000). During that window a request can still be admitted with the state from before the change. A revocation made **through this server** makes the next request read fresh: sign-out, session revoke, password change, an administrator disabling an account, and every session deletion, account lifecycle change or erasure the server makes itself, including scheduled erasures and other background tasks.

The bound is measured on two clocks, the process's monotonic clock and the wall clock, and both must agree that the last complete poll is recent. A host that was suspended or a virtual machine that was paused therefore reads fresh after it resumes until its next poll completes. When polls keep failing or keep finding that they must start over (for example because each poll takes longer than half the bound), the poller waits longer between attempts, up to twice the bound, instead of polling the database continuously; every request reads fresh meanwhile.

What is never reused: bearer tokens, API keys, administrator requests, linked-mailbox selections, request-protection counters and the final check of mail data. Session clocks (idle and absolute expiry) are re-checked; when a reused session would come within two minutes of a deadline, the request reads fresh. A session's activity update (`last_seen`) no longer forces a fresh read: the request records it in memory and the server writes it within 5 seconds. So a revocation made **by another process** is honoured only through the staleness bound (and, for revocations made through this server, the immediate fresh read described above); a busy session is not otherwise sent back to a fresh read.

**Default on PostgreSQL.** When `MW_GUARD_SNAPSHOT` is not set and the database is PostgreSQL, the server checks the preconditions below once the database is open, before it accepts connections. When all hold it runs with `bounded` and the default bound and logs `t34 modes: guard snapshot bounded (…) (MW_GUARD_SNAPSHOT not set)`. When one fails it logs one warning naming it (`guard snapshot stays off on PostgreSQL …`) and runs with the snapshot off; it does not refuse to start. Set `MW_GUARD_SNAPSHOT=off` to keep it off, or `bounded` to make a failed precondition stop start-up. On SQLite an unset value means `off`.

**PostgreSQL.** The snapshot works with several server processes on one database: each process runs its own poller and honours a change made by any of them within the bound. Each process keeps one extra database connection for the poller (count it against `max_connections`); it must reach the primary directly or through a session-mode pooler. At start-up, with `MW_GUARD_SNAPSHOT=bounded`, the server refuses to start, naming what failed, when any of these does not hold: PostgreSQL 13 or later; the database URL points at the primary (`pg_is_in_recovery()` is false); the migrations are applied; the authority triggers are present and enabled ALWAYS (`ALTER TABLE … ENABLE TRIGGER` without `ALWAYS` counts as changed); the poll connection opens and one complete poll succeeds.

The authority triggers fire for every writer, also under `session_replication_role = replica` and in logical-replication apply. The poller deletes change-log rows older than a minute; each deletion records the newest deleted row in the database in the same transaction, so a poller that missed rows (for example after its host was suspended) notices from the database, not from its clock, and starts over. A read that a proxy routes to a standby is never reused: each authority read reports the server's recovery state and snapshot position, and the server reuses it only when it came from the primary at or after the poll it is checked against. Two places are outside the contract: writes made with the triggers disabled, and data the snapshot keeps for the whole process (the source ban list and setting values) when a proxy sends reads to a standby that lags behind.

## Journal acknowledgement for search-index publication

`MW_INDEX_PUBLICATION_ACK=journal` applies in engine mode. In the database transaction that changes a message, a trigger writes a journal row. `Email/set` returns after that transaction commits; the search index is updated afterwards by the index owner, which deletes the journal row only after its index commit.

**Reads wait for the writer's own changes.** A search or another index-backed read for an account waits until the publications that the account handed off before the read started are applied. It waits at most `MW_INDEX_READ_FENCE_TIMEOUT_MS` (default 5000 ms, range 100 to 30000). After that the read is refused: the method answers `serverFail`, or index-derived list fields are left out. It never answers from an index that is missing the change.

**Crash and restart.** If the process stops before the index caught up, the journal rows remain. At the next start the server replays them before it serves index reads; reads wait (and are refused after the timeout) until the replay finishes. If the replay does not complete, index reads stay refused until a later replay succeeds. A background sweeper retries rows that no publication covered.

**Queue limits.** At most 128 publication jobs are accepted and not yet applied at any time, and at most 32 of them for one account. An account at its limit waits for its own jobs (up to 30 seconds), after which its `Email/set` fails with `serverFail` before any database change. Other accounts are not held up by one account at its limit. Several accounts each at their limit can still fill the 128-job queue together; then every account waits.

**Shutdown.** On a graceful stop the server closes admission and waits for accepted jobs for up to `MW_INDEX_PUBLICATION_DRAIN_SECS` (default 10 s, range 0 to 60). Jobs still pending after that stay in the journal and replay at the next start.

**One process per database.** Each engine has a local index. Stop all engine processes on the database before switching modes. Start only one engine while using journal acknowledgement.

- **SQLite.** The engine holds an exclusive lock on `<database file>.index-journal.lock`. The lock is keyed by the configured path, so aliases to the same file can bypass detection. A commit-mode peer that was already running can also bypass detection.
- **PostgreSQL.** The engine keeps one extra connection to the writable primary for a session advisory lock. Use a direct connection or a session-mode pooler and budget the extra connection. A conflicting journal owner prevents startup. Ordinary commit-mode engines can run without this extra session, so an already-running commit-mode peer can bypass detection. When ownership becomes unverifiable, fenced index reads fail closed and journal rows remain available for replay. Restart the engine to acquire ownership again. PostgreSQL acknowledges only rows visible before reconciliation, so a transaction that commits later with an older sequence is picked up by a future replay.

**Returning to `commit`.** Rows left by a journal-mode run are replayed when the next commit-mode process starts. Reads are held only during that replay; reads that arrive before the replay begins, or after a replay that failed, are served as in commit mode, and the remaining rows replay at the following start.

On PostgreSQL, the first commit-mode start after journal mode needs the same dedicated session to take ownership and disable capture. A later commit-mode restart after capture is disabled uses the regular pool.

## Write-behind request-protection accounting

`MW_REQUEST_PROTECTION_ACCOUNTING=write-behind` keeps request-protection counters (request rate and the adaptive anomaly windows) in memory and writes them to the database in batches every `MW_REQUEST_PROTECTION_FLUSH_MS` (F, default 250 ms, range 50 to 5000). Decisions are made from the in-memory state, with the same rules as the synchronous mode. It works on SQLite and on PostgreSQL.

These are written at once, before the request is answered: the first observation of a subject (so the subject-capacity limit is checked), every change of decision (a throttle or block starting), every rejected-credential and malformed-request observation, and every observation made while the queue is full. A refused request is therefore refused durably.

**One process (ownership).** On SQLite always, on PostgreSQL only with `MW_REQUEST_PROTECTION_PG_OWNERSHIP=on` (default `off`; turn it on only when every server process that uses the database runs this version or later and reaches PostgreSQL directly or through a session-mode pooler): while the server is the only process writing request-protection data to its database, a cached subject is used without reading the database again until its row expires. The server proves this with a witness checked twice per flush interval: lock files beside a SQLite database (`<db>.mw-request-protection.lock`, `-admission.lock`, `.state`), or session advisory locks on PostgreSQL, held on one dedicated connection per process (see the PostgreSQL deployment guide for the reserved keys). Any other process that writes request-protection data, in either accounting mode, joins the witness before its first write, and the owner stops using its cache first. Trust in one check lasts two flush intervals, counted from before the check. On PostgreSQL a process owns only on a primary (`pg_is_in_recovery()` is false), only on a session that keeps its identity in every check (not through a transaction-mode connection pooler; the server logs one warning and does not own again), and only 5 seconds after joining and after the last check that saw another process. Each server process keeps one extra PostgreSQL connection for this (count it against `max_connections`). A writer that cannot join marks each of its writes in the database, in the same transaction; owners read the mark at every check, re-read every cached subject when it changes, and do not own until it has been unchanged for 2 seconds. On PostgreSQL an owner whose flush finds a row changed by someone else (a process outside the witness, such as an older version during a rolling deploy) stops owning until it restarts and logs a warning.

**PostgreSQL without ownership (the default there).** Write-behind on PostgreSQL does not use ownership unless `MW_REQUEST_PROTECTION_PG_OWNERSHIP=on`. Each process keeps its cache, re-reads an idle subject after S, and flushes every F with a compare-and-set on the row's revision, so no process's counts are lost and the bound below applies whatever the number of processes, during rolling deploys with older versions and after a failover. A warm request then makes no accounting write and no transaction; an idle subject (a user with one request every 30 seconds) costs one read per request.

**Several processes (the bound).** Without ownership, an idle cached subject is read again when it was last read more than `MW_REQUEST_PROTECTION_REREAD_MS` ago (S, default equal to F, range 50 to 5000); subjects with requests in flight are reconciled at every flush. On PostgreSQL a flush applies each process's observations with a compare-and-set on the row's revision, so no process's counts are lost. A process may still decide from counts that miss what the others admitted in the last F + S. With N processes, a subject at its limit L over a window W can be admitted at most

    (N − 1) × L × (F + S + 2D) / W

times beyond its limit, where D is how long one flush takes (milliseconds on a healthy database; the longest so far is reported as `flushMaxMs` in the write-behind status). For a subject sending r requests per second to each process: (N − 1) × r × (F + S + 2D). Example at the defaults (F = S = 250 ms, W = 60 s, D = 10 ms) with two processes: 600 anonymous requests per address are exceeded by at most 600 × 0.52 / 60 ≈ 5 (0.87 %); 1,800 requests per account by at most 16. | Processes N | Excess at the defaults, 600 per 60 s | 1,800 per 60 s |
|---|---|---|
| 2 | 5 | 16 |
| 3 | 10 | 31 |
| 4 | 16 | 47 |

When flushes slow down (D grows), the server moves more subjects to synchronous accounting so the bound holds.

Which regime a process runs is visible in the write-behind status (the load fixture's `t34Modes.requestProtection` and the console's protection status): `ownershipEnabled` (ownership allowed at all), `owned` (owned now), `shortWindowWriteThroughs` (observations accounted synchronously to keep the bound), `writeThroughs`, `loads` (re-reads) and `flushMaxMs` (D). Start-up refuses F + S above 10 seconds, which keeps the excess per additional process at or below one sixth of the limit at the default window. While not owned, a subject whose policy window is shorter than six times F + S is accounted synchronously, so the same fraction holds for short windows too. Throttles and blocks are written at once, so a refusal decided by one process applies in the others within S.

**Crash.** Observations still queued when the process stops abruptly are lost: about one flush interval of ordinary observations, never more than twice `MW_REQUEST_PROTECTION_MAX_PENDING` (default 4096, range 64 to 65536). No throttle or block that was answered to a client is lost.

**Full queue.** At `MW_REQUEST_PROTECTION_MAX_PENDING` queued observations a request waits for its observation to be written. Only when storage keeps failing and twice that many are queued is an observation not recorded; the request is then answered by the configured storage-failure policy, as in the synchronous mode.

**Failover (PostgreSQL).** A failover ends every witness session, so every process stops owning within one ownership window. Processes join the new primary and own again only after the join grace period; until then the several-processes bound applies.

**Administrator views** of protection subjects commit queued observations before they read.

**Shutdown.** On a graceful stop, after the HTTP server and WebSocket actions have stopped and after the search-index drain, the server commits the queued observations, waiting at most 5 seconds. Observations still queued after that are lost, as in a crash, and a warning is logged.

## SQLite group commit (`MW_SQLITE_WRITER=group`)

`MW_SQLITE_WRITER` (default `gate`) also accepts `group`. Unlike the switches above it changes no consistency guarantee; it is listed here because it is opt-in and still under review.

With `group`, one writer in the server runs several independent writes in one SQLite transaction with one commit, instead of one transaction and one commit each. In this release it is used for message flag changes (for example marking mail read), change-log appends, and the request-protection accounting writes; every other write keeps its own transaction and waits in the same first-in-first-out queue as with `gate`. Each write runs as its own savepoint: a write that fails is undone alone and only its caller gets the error. A caller is answered only after the commit that contains its write, so an answered write is stored with the same durability as before (`synchronous=NORMAL` in WAL mode) and is visible to every later read. If a shared commit fails as a whole, each of its writes runs again alone in a transaction of its own.

Limits: at most 64 writes per commit, and no write joins a commit later than 10 ms after its transaction began. A write that waits longer than 5 seconds for its turn fails with `database is locked`, as with `gate`. Request-protection writes that must be stored before the answer (a throttle or block starting, an administrator's clear) use a priority lane: they are served before queued ordinary writes, and their commit follows them at once. Writes that do not use the shared writer (sign-in, sign-out and every other write in this release) wait in the queue for at most one shared commit. On shutdown the server waits (at most 5 seconds) until every submitted write has been answered.

PostgreSQL: not used; the value is accepted and has no effect there.

## Combining the modes

The switches are independent; each can be turned on alone. Their checks are the same whether one or all three are on. On shutdown the order is: stop accepting HTTP connections, finish WebSocket actions, drain index publication, flush write-behind accounting, save the request-history and browser-timing buckets (at most 5 seconds each), then the remaining telemetry and log flushes. Each step runs with every mode at its default too; with no queued work it returns at once.

## Related

- [Server configuration reference](configuration.md): every variable with its default and range.
- [SQLite start-up and recovery](database-startup.md): `MW_SQLITE_STARTUP_TIMEOUT_SECONDS`, which is also checked before the database opens.
- [Scaling and multi-location deployments](../deploy/scaling.md): what a second process or replica does and does not share.
- Engineering notes: [guard snapshot](../perf/guard-snapshot.md) and [index publication](../perf/index-publication.md).
