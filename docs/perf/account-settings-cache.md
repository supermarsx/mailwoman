# Per-account settings cache

`GET /api/account/preferences` and `GET /api/account/appearance/customization`
read one row of the `settings` table each (`personal-v2:ui-preferences:<storage authority>`,
`personal-v2:customization:<storage authority>`). The server keeps what it made of that row
in memory: the decoded document, the encoded answer and its ETag, and for the customization
also the sanitized stylesheet. Code: `crates/mw-server/src/prefs_routes/settings_cache.rs`.

## Configuration

| Variable | Default | Meaning |
| --- | --- | --- |
| `MW_ACCOUNT_SETTINGS_CACHE_MIB` | `32` | Memory for the cache in MiB, 0 to 4096. `0` turns it off: every read goes to the database and decodes the row, as before. Another value is reported in the log and the default used. |

The size counts the key, the stored row and an estimate of the decoded and encoded
document of each entry. Cache metadata and allocator overhead are not counted, so this is
not a bound on the process's resident memory. Least recently and least frequently used
entries are evicted first.

## When a request is answered without a database read

Only when all of these hold:

* the bounded guard snapshot is on (`MW_GUARD_SNAPSHOT=bounded`) and its mirror is live
  and fresh (see [guard-snapshot.md](guard-snapshot.md));
* the mirror shows no change of that settings row since the cached copy was read.

Migration 0141 adds triggers on `settings`: every insert, update and delete of a
`personal-v2:*` row appends one row to `authority_change_log` (scope kind
`personal-setting`, the settings key as incarnation) in the writer's transaction. The key
holds the document kind and the HMAC storage authority, not an account id or address.
Every server process polls that log (SQLite and PostgreSQL) through the guard snapshot's
`EpochMirror`, so a write made by any process, including raw SQL with triggers enabled, is
seen by every process.

**Staleness bound:** a change committed at time C is seen by every read made at or after
C + `MW_GUARD_SNAPSHOT_MAX_STALENESS_MS` (default 1000 ms), in every process sharing the
database. This is the bound of the published guard inputs; the same exceptions apply
(PostgreSQL A-PG-1/2/3 in `plans/t121-p1.md` until they are fixed; triggers disabled;
change-log rows deleted outside the pruner). A write made through the same process
removes the entry at once, so the next read in that process reads the database.

Otherwise (guard snapshot off, proxy mode, mirror not fresh, entry never stamped) the row
is read from the database. When it is byte-identical to the cached row, the cached
document and answer are reused, which saves the decode, the stylesheet sanitizing and the
encode but not the read.

What is NOT cached: the session check, the storage-authority fence
(`x-mailwoman-storage-authority`), the account id check of the customization route, the
administrator locks and the custom CSS/JS switches. They run on every request. The
customization answer rendered for one set of those values is kept with the document and
rebuilt when they differ.

## Conditional requests

* Preferences: the ETag is `"<revision>"`, as before (the If-Match validator of the PUT).
  A GET whose `If-None-Match` lists it (also weak or in a list, or `*`) gets `304` with the
  ETag and no body. The data-subject objection (`dsr`), which edits the stored document,
  now writes a new revision as every other writer does.
* Customization: the ETag is `"<document tag>.<answer tag>"`. The answer tag covers the
  bytes of the answer, so a lock or switch change that leaves the document unchanged does
  not get a 304. If-Match on the PUT is compared on the document part, as before, so a
  client holding an older tag form is not refused.
* Both answers keep `Cache-Control: private, no-store`; the web client sends `If-None-Match`
  itself when it revalidates a document it holds (`api/accountPreferences.ts`,
  `api/appearanceCustomization.ts`), and the `/api/bootstrap` seed keeps both route tags.

## Tests

`crates/mw-server/src/prefs_routes/settings_cache_tests.rs`: memory answers with no
statement, local invalidation by the PUT routes and the objection write, a write through a
second AppState and a raw SQL update and delete reaching the first within the bound (SQLite
and, with `MW_TEST_PG`, PostgreSQL), two accounts on one AppState, 304 handling for both
routes, a lock change without a document change, eviction within the configured bytes,
size 0, and a corrupt row.
