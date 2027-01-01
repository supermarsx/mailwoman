# Mailbox performance under large workloads

These are local synthetic measurements. They isolate work that grows with the
address book, message body, folder count or history range. They exclude network
latency and browser painting.

| Workload | Before | After |
| --- | ---: | ---: |
| First autocomplete query over 10,000 contacts | 76.6 ms | 44.9 ms |
| Subsequent queries, median | 23.2 ms | 4.9 ms |
| Subsequent queries, p95 | 61.3 ms | 9.7 ms |
| Check Names for 100 pasted names | 904 ms | 21 ms |
| List reads during repeated toolbar queries | 82 | 1 |
| Folder role checks for 1,000 selected messages and 2,000 folders | 4,000,000 | ≤3,000 |
| Reader armor detection across 20 metadata updates, 2 MiB armored body | 159.5 ms | 0.7 ms |
| SQLite request history, 2,880 buckets of 4 KiB | 293 ms | 42 ms |
| SQLite rejection of oversized history, 5,000 buckets of 4 KiB | 285 ms | 1.8 ms |

## Repeating the checks

From `apps/web` in PowerShell, run the timing fixture on an idle machine.
It uses two addresses per card and separates the first of 42 queries from
the remaining 41. The first query still prepares the searchable fields.
The fixture intentionally exceeds the normal loaded address book size.

### Recipient search follow-up

A second pass kept a short history of matching card indexes for prefix
extensions and backspace. When favorites fill the results above the highest
possible ordinary score, the search can skip ordinary cards. The original
42-query fixture then measured 26.8 ms cold, 0.12 ms median and 0.42 ms p95.
The fixture repeats prefixes, so it favors this optimization.

The additional 36 distinct queries include nine changes of direction. On the
same 10,000-card fixture they measured 0.21 ms median and 10.53 ms p95 with
favorites, and 0.41 ms median and 11.38 ms p95 without favorites. These are
local ranking timings only. Host load affects individual runs.

Separately, a 10,000-card SQLite fixture with 2 KiB of embedded data and a
2 KiB projection per card measured 18.6 to 13.2 ms for a broad name lookup
and 31.3 to 26.3 ms for an email domain. Ranking IDs before fetching complete
cards reduces sorting costs. The substring lookup can still scan vCards.

Compose starts close matching after 85 ms of inactivity if direct results
leave room. It checks at most 250 loaded cards or recent recipients per
batch. The ranking measurements above exclude this deferred pass. Changing
the field, account, policy or input cancels pending work. Approximate rows
require explicit selection.

```powershell
$env:MW_RECIPIENT_BENCH = '1'
pnpm exec vitest run src/modules/contacts/autocomplete.perf.test.ts
Remove-Item Env:MW_RECIPIENT_BENCH
pnpm exec vitest run src/components/mailSelectionActions.test.ts src/components/messageGrouping.test.ts src/components/readerArmor.test.ts
```

The selection and grouping tests count work so they can run on busy CI hosts.
The grouped scrolling fixture checks at most 32 of 50,000 headings in its
visible window. Reader and contact memoization depend on replacing edited
body values and contact cards instead of mutating them in place.

The reader and SQL timings are medians of seven isolated trials. SQL timings
measure fetching rows from in-memory SQLite with two simulated replicas.
The query checks row and byte limits before returning documents in the same
snapshot. Run `cargo test --locked -p mw-store --lib request_metrics` at the
repository root to check range boundaries, ordering and rejection behavior.

## Mailbox refresh and conversation opening

| Synthetic workload | Previous work | Current work |
| --- | ---: | ---: |
| Conversation membership, 20,000 messages in 10 folders | 20,011 SQL lookups | 1 query |
| 40 one-pixel scrolls within a row, 2,000 messages | 320 idle prefetch registrations and 320 cancellations | 0 of each |
| One message patched, unrelated mounted subjects read | 14 | 0 |
| Starred preference change, 240 folders | 415 large array scans | 7 |

The conversation test used a four-message thread. An in-memory SQLite
replay measured median SQL time of 232.9 ms before and 0.0284 ms after
across seven alternating trials. These figures exclude the JMAP state
lookup, message downloads and rendering. The database uses the existing
thread index and checks both message and folder ownership.

The web fixtures count operations in jsdom. Prefetch registration can be
canceled before it ever sends a request. A 2,000-folder fixture checks that
one count change updates only its own row. A separate 10,000-header fixture
checks that an identical network response preserves the list and that an
insertion with three edits reuses the other 9,997 existing headers.

From `apps/web`, run the targeted regression tests with

```powershell
pnpm exec vitest run src/components/MessageList.lifecycle.test.tsx src/screens/Mailbox.folderScale.test.tsx src/state/slices/mailPage.test.ts src/state/slices/mail.crossdevice.test.ts
```

## Opening a message

The message view publishes the owner, HTML and loading state in one batch.
The cached switch fixture observed one reactive update instead of eight.
A cold switch produced two updates, one pending and one complete. These
are Solid effect observations. They do not measure screen paint time.

A queued prefetch switches to the foreground loader when clicked. This
requests the resource lease on the first fetch. A request already on the
wire remains shared. When refresh on open is disabled, the reader can reuse
its own copy of a fresh cache entry once. Replacing the entry invalidates
that permission. The default refresh policy is unchanged.

The reader parses sanitized HTML once for both reference discovery and the
initial rewrite. A 240-link test reduced link reads from 57,600 to at most
240. Later rewrites start from the original sanitizer output. The strip
and reader modes share fingerprint work for the same large input within a
microtask, while keeping their results separate. In a local Node 24 test
with 1,015,001 UTF-16 code units, median time for the two key calculations
fell from 17.2 to 7.1 ms over 23 timed iterations after four warmups.

The SQLite metadata query now addresses a single message by its primary
key. In a 20,000-message fixture without planner statistics, the median
lookup fell from 6.875 ms to 0.017 ms. With statistics it was already fast
at 0.0165 ms and measured 0.013 ms after the change. These measurements
exclude the mail server, full body retrieval, sanitization and display.

```powershell
pnpm exec vitest run src/state/slices/messageView.test.ts src/state/mailReadCache.test.ts src/state/slices/mail.test.ts src/api/remote-content.test.ts src/sanitize/pool.test.ts
```

## Folder header batches before SQLite has statistics

The header snapshot, lightweight envelope, legacy fallback and metadata
reads now seek the requested stable IDs. SQLite's unary plus excludes the
account column from index selection. The ownership predicate still compares
the TEXT account ID against a string parameter. PostgreSQL keeps its original
predicates. The SQLite plan test checks the actual migrated schema.

A Python SQLite in-memory fixture used the message indexes, 20,000 owned
rows, one foreign row and empty metadata and envelope tables. Every batch
also requested a duplicate, a missing ID and the foreign ID. Both variants
returned exactly the owned rows. Median execute and fetch times in ms over
13 runs were as follows.

| Requested owned IDs | Before ANALYZE, old | Before ANALYZE, new | After ANALYZE, old | After ANALYZE, new |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 5.662 | 0.023 | 0.022 | 0.022 |
| 50 | 6.914 | 0.314 | 0.309 | 0.325 |
| 500 | 15.344 | 3.170 | 3.155 | 3.296 |
| 5,000 | 42.285 | 35.280 | 37.186 | 35.863 |

The main gain is on databases without statistics. With statistics the old
plan already used the primary key. These timings exclude decryption,
network time, fallback reads and rendering.

```powershell
cargo test --locked -p mw-store --lib sqlite_header_batches_seek_message_ids_without_planner_statistics
```

## Folder ordering and idle accounts

The saved order is merged using a cursor per parent. A Chromium run of the
isolated minified merge measured 293.2 ms before and 0.5 ms after for 500
folders with 250 saved and alphabetical placement. For 5,000 fully saved
folders with new items placed at the end it measured 31.6 ms and 1.0 ms.
Both are medians over seven runs and exclude fetching and painting. The
folder policy tests compare mixed saved orders against the earlier algorithm.

On an inactive linked account, the initial catch-up and five idle ticks
previously requested the full folder inventory six times. The test now
observes zero such requests. A nonempty change can still require a folder
lookup for classification. Verified metadata is shared only within the
current pass and refreshed if an unknown folder appears.

## Authenticated local HTTP diagnostic, 2027-01-01

This run used the debug fixture built during the preceding release work,
before the later store and reader changes. It used SQLite with SQLCipher,
100 principals with five synthetic messages each, enforced policies,
cleartext HTTP/2 on the local machine and three-second measurement windows.
The host was also compiling release code. This is a diagnostic sample.
Production sizing requires a release build, longer windows and realistic
mailboxes. No upstream network, TLS or reverse proxy was measured.

| Operation | RPS at 8 concurrent | p95 ms | RPS at 24 concurrent | p95 ms |
| --- | ---: | ---: | ---: | ---: |
| Reader | 17.3 | 524 | 10.3 | 3,320 |
| List batch | 25.3 | 470 | 44.7 | 784 |
| Headers | 48.7 | 248 | 63.7 | 402 |
| Paged headers | 40.7 | 216 | 56.3 | 463 |
| Mixed reads and writes, 65/35 target | 18.3 | 757 | 19.3 | 1,940 |

RPS counts successful requests completed during each scheduled window.
There were no workload errors, timeouts or throttles. Reader and mixed
latency exceeded budget at 24 concurrent requests. For the reader, both
the generator principal queue and response validation had p95 of 1 ms.
The next comparison should isolate server processing and HTTP time with
the release build on an otherwise idle host.
