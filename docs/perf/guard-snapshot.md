# Bounded guard snapshot (`MW_GUARD_SNAPSHOT=bounded`)

Operator view, defaults and the consistency trade: [Optional consistency trade-off modes](../admin/performance-modes.md#guard-snapshot).
This note records the mechanism and its coverage. No throughput figures are published for it yet.

## The bound

`off` (the default on SQLite) is unchanged: every eligible request reads the native publication fence (one SQL statement) and the guard inputs fresh. On PostgreSQL an unset `MW_GUARD_SNAPSHOT` resolves to `bounded` at start-up when every precondition holds, else to `off` with one warning (t121-p1-e1).

In `bounded` mode a request may reuse a fence that an earlier request of the same published entry read. Reuse requires the process `EpochMirror` (`crates/mw-store/src/authority_publication/mirror.rs`) to prove that no authority change applied since that fence was read: the caller takes the mirror generation `G` before the fence statement starts and stores it with the fence; `still_valid(fence, G)` fails once any scope the fence observed has `changed_gen > G`.

The mirror polls `authority_change_log` (migration 0115; PostgreSQL 0120) every `bound / 4`, at least every 25 ms, in one SQL statement (PostgreSQL: one statement in a `REPEATABLE READ READ ONLY` transaction on a dedicated connection). It is fresh while the last complete poll started less than `MW_GUARD_SNAPSHOT_MAX_STALENESS_MS` ago (default 1000 ms, range 100 to 5000) on both the monotonic clock and the wall clock (the monotonic clock stands still while a host is suspended). A change committed at time C is refused by every check made at or after C + bound, in every process sharing the database. When polls fail or fall behind nothing is fresh and callers take the fresh SQL path. After repeated polls that start over, the poller backs off up to 8 poll intervals instead of polling continuously.

## Invalidation sources

- Authority triggers (0111, 0112, 0114) write `authority_epoch`; 0115 appends one change-log row per epoch or `settings_revision` write, in the writer's transaction, including raw SQL writers that keep triggers enabled.
- Local revocations call `expedite`: no cached fence validates until a poll that started after the call completes. The request layer expedites after every credentialed state-changing request that did not answer 4xx (except `POST /jmap/api` and `POST /api/mail/refresh`). The Store's revoking helpers (session deletion and eviction, session rotation, principal retirement, user lifecycle changes, erasure) also expedite after their commit, so background tasks and requests that commit and then answer 4xx are covered whatever the call site.
- The mirror flushes everything (all cached fences go cold) on a full page, a cursor older than the retained horizon, a missing cursor row, a schema-stamp change or a SQLite generation change. PostgreSQL also: the first poll, a gap of more than the bound between complete polls (either clock), an xmin that went backwards, and a prune watermark (migration 0139) at or above the previous poll snapshot's xmin.

## Coverage

Covered (reused only while the mirror proves no change): the fence's sessions, accounts, `session_principal`, `identity_principal`, `identity_binding` and `settings_revision` reads; the published entry's account and session snapshots, linked-account existence, account names, zero-access and restriction rows, domains and aliases, directory holds, administrator flags, setting policy and values, groups, feature profiles, guard configuration (`security.inbound-allowlist.v1`, `security.clientAccess.v1`, `maintenance.mode.v1`), the parsed ban list and the session-watch settings.

Not covered, by design, and therefore re-checked or read fresh:

- Session clocks (`created_at`, `activity_at`, `last_seen`) have no trigger. Writers only move them forward, so a reused fence can only carry older clocks. A reused fence is accepted only when its touch is not due and its deadline is more than two minutes away; otherwise the request reads fresh.
- Request-protection subjects and events, native (bearer) sessions, administrator tables, and the final mail-data fence (`native_publication_fence_with_mail_data`) are read fresh on every request.
- Bearer, API-key, linked-mailbox selector and administrator requests never reach the reuse path.

Out of contract: a connection with triggers disabled, or a deletion of change-log rows strictly between the cursor and the head that keeps both ends.

## Multi-process behaviour

On one SQLite file every process runs its own mirror over the same change log, so a change made by any process is honoured everywhere within the bound. Only local revocations are expedited; a revocation made by another process takes up to the bound.

PostgreSQL (t49pg, t121-p1): the log sequence is not commit-ordered, so the poll selects rows by transaction id against the previous poll's snapshot (`xid >= xmax(P)` or `xid` in `xip(P)`), which also catches a transaction that commits late. Requirements and checks:

- Pruning: the poller deletes rows below a mark recorded at least 60 s earlier. A statement-level `AFTER DELETE` trigger (0139) records the largest deleted xid in `authority_change_log_pruned`, in the deleting transaction, for every DELETE. A poll reads it in its own snapshot and starts over when it is at or above the previous snapshot's xmin, so a poller whose clock stood still while another process pruned rows it needed does not keep a revoked session's fence (review t49pg-e5 A-PG-1).
- Triggers: every authority and change-log trigger is enabled ALWAYS (0140), so writes under `session_replication_role = replica` and logical-replication apply bump epochs too; the validator requires `tgenabled = 'A'` (A-PG-2).
- Primary: each publication fence returns `pg_is_in_recovery()` and its snapshot xmax; a fence is reused only when it came from the primary with an xmax at or above that of the poll it was stamped at (A-PG-3). Global-only memos (source bans, settings-revision memos) carry no such position: a read-routing proxy that sends autocommit reads to a lagging standby is outside the contract for them.
- Start-up refuses an explicit `bounded` when a precondition fails (`guard_snapshot_startup.rs`); an unset value is resolved there (`resolve`): `bounded` when all hold, else `off` with no mirror and no published inputs on PostgreSQL.

## Relationship to the other publication notes

[Published native inputs](published-native-inputs.md), [published guard inputs](published-guard-inputs.md) and the [authority publication foundation](authority-publication-foundation.md) describe the `off` behaviour, which stays the default. Their statements that there is no allow cache and that asynchronous delivery never permits zero SQL remain true for `off`. `bounded` replaces the per-request fence read with the bound stated here; it does not replace the final mail-data fence.
