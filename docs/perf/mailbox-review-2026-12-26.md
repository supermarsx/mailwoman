# Mailbox performance review, 26 December 2026

## What users wait for

The first switch to a linked mailbox was unusually slow with 2,000 folders. The outgoing mailbox's folder count determined how many animated loading rows the browser created. In a Chromium CPU profile, reading animation timing after each previous seek accounted for 11.54 seconds of a 17.36 second trace. The UI was spending most of the switch synchronizing the loading animation.

The change caps decorative rows at 64, preserves shorter lists, and separates all animation timing reads from writes. It leaves real folder counts, selection, authorization and cache freshness alone. A follow-up profile of the same switch took 4.15 seconds in total, with no samples attributed directly to `getTiming`. That profile includes setup and settling time beyond first paint.

### First switch to a linked mailbox

Click to painted message rows in milliseconds, with the profiler off for both builds.

| Folders | Baseline samples | Changed samples | Median before | Median after |
| ---: | --- | --- | ---: | ---: |
| 50 | 945.5, 971.8, 950.3 | 940.4, 1010.1, 903.5 | 950.3 | 940.4 |
| 2,000 | 15446.3, 15879.2, 13892.9 | 2729.7, 3040.5, 2633.8 | 15446.3 | 2729.7 |

The large first switch improved by 82%. The small case moved within the sample spread. Returning to the primary account with 2,000 folders stayed near 2 seconds (2,039 → 2,030 ms). The first switch still paid for rendering the destination tree. The changed build also included the editor work from this review, so this is a build comparison supported by a separate trace.

### Baseline for other operations

Local Chromium medians in milliseconds, with the settings bootstrap seed supplied. The values measure different interactions, so they should not be added together.

| Interaction | 50 folders | 2,000 folders |
| --- | ---: | ---: |
| Cold navigation to folder tree | 870 | 2,508 |
| Cold navigation to painted messages | 1,250 | 8,322 |
| Warm reload to painted messages | 859 | 4,080 |
| Open an uncached folder | 252 | 288 |
| Open a folder from encrypted storage | 72 | 191 |
| Open a folder from memory | 46 | 98 |
| Return to primary mailbox | 142 | 2,039 |
| First settings control painted | 268 | 1,170 |
| Settings after idle file prefetch | 243 | 1,249 |
| Settings after idle module prefetch | 154 | 164 |
| Push notification to folder badge | 492 | 666 |
| Reopen settings | 53 | 164 |

Idle module prefetch substantially reduced the time to the first settings control in this fixture. File downloads alone left heavy work on the click path. Measure the extra idle CPU, memory and bandwidth on mobile and check how often users actually open settings before changing the default.

## Follow-up on large folder trees

We repeated the production Chromium fixture with 2,000 folders, the seeded bootstrap and 150 ms of simulated API latency. Both builds include the skeleton fix above. Each number is the median of three measured runs after two warm-ups. Other builds ran on the same host, so these numbers describe this workload and should be reproduced on an idle host before setting budgets.

| Scenario | Earlier build, ms | Updated build, ms |
| --- | ---: | ---: |
| Cold navigation to clickable tree | 4,217 | 1,904 |
| Cold navigation to painted messages | 18,244 | 2,869 |
| Reload to painted messages | 11,578 | 3,156 |
| First linked mailbox click to painted messages | 5,239 | 3,019 |
| Repeat switch within two minutes to painted messages | 4,289 | 2,066 |

Cold-load long tasks fell from 59 to 6. The first attempt at the updated switch run hit Chromium ERR_NO_BUFFER_SPACE before the app loaded. The separate switch rerun completed all five iterations.

The updated build creates folder actions on demand, reuses badge descriptions, limits tooltip scans and separates drag bindings from tree selection. A resolved primary-language message no longer subscribes to unrelated catalog loads. Late loading of a six-circle grip icon had caused 2,340 additional SVG mutations in the 500-folder fixture. A single path now renders with each draggable row. In the 500- and 2,000-folder DOM tests, an equal list caused zero mutations, one badge update touched one row and a selection change touched two. These runs precede the offline storage changes.

Compare existing builds by setting `MW_SIDEBAR_PERF_SKIP_BUILD=1` and `MW_SIDEBAR_PERF_DIST` to each build directory in turn. Use a separate output directory per build.

### Smaller trees and cached folder clicks

The smaller seeded fixtures also painted messages earlier. At 50 folders the cold median went from 1,804 to 1,530 ms and reload from 906 to 858 ms. At 500 folders cold went from 6,379 to 2,494 ms and reload from 2,376 to 1,682 ms. Cached clicks were slower in that comparison, which prompted a separate Chromium CPU profile.

The first prototype skipped a scroll reset if the last reported offset was zero. That missed scroll events still waiting for delivery. The corrected build resets before rendering a cached page, measures motion baselines after browser layout, avoids viewport reads on an exhausted first page and shares time zone resolution within a synchronous render.

Run the production sidebar fixture with `-g folder-click`, 12 measured samples after two warm-ups per case, and repeat in reverse build order. The results below are median milliseconds in the unprofiled Chromium fixture. Both pairs show baseline → corrected build regardless of run order.

| Folders and source | Synchronous click, first pair | Synchronous click, reverse pair | Painted rows, first pair | Painted rows, reverse pair |
| --- | ---: | ---: | ---: | ---: |
| 50, memory | 48 → 42 | 48 → 24 | 58 → 69 | 57 → 44 |
| 50, disk | 42 → 31 | 42 → 24 | 113 → 121 | 105 → 102 |
| 50, miss | 33 → 23 | 32 → 15 | 248 → 270 | 249 → 237 |
| 500, memory | 46 → 41 | 51 → 26 | 66 → 91 | 73 → 58 |
| 500, disk | 36 → 20 | 39 → 24 | 106 → 104 | 101 → 108 |
| 500, miss | 42 → 24 | 32 → 22 | 285 → 299 | 263 → 270 |

Synchronous work fell across both runs. Paint times varied under competing load. The 500-folder miss was slower in both runs. Repeat on an idle host before drawing conclusions about end-to-end latency.

Sender icons now use exact and parent-domain indexes. In a separate Node 24 microbenchmark with 554 catalogue entries, a batch of 5,000 distinct addresses took a median 468 ms before indexing and 16 ms after (nine batches, two thirds unknown domains). A differential test checks each domain, nested senders and near matches against the previous matching rules.

## Next work in priority order

1. **Keep the real folder tree cheap.** The cold seeded run grew from 676 to 2,626 DOM additions and from 4 to 31 long tasks. In `apps/web/src/screens/Mailbox.tsx`, the loop over `sectionRows` mounts every expanded row, with its own reactive state and handlers. Prototype mounting a viewport plus overscan, using the existing ID indexes. Preserve tree keyboard traversal, focus, typeahead, selection, drag targets, pinned rows, locked order and unread totals. Capture a trace without the test observer before attributing layout costs to individual components. Repeat cold, warm and linked tests at both sizes.
2. **Batch upstream refresh work.** In `crates/mw-imap/src/sync.rs` the full flag comparison path returns existing UIDs. The sync loop in `crates/mw-engine/src/engine.rs` looks up each stable ID and reads the stored message separately. 10,000 unchanged known UIDs can imply 20,000 sequential lookups. Compare flags in bounded batches by account, folder, UIDVALIDITY and UID. Keep concurrent flag edits and resets safe. Measure query count against mailbox size for full and incremental sync independently. The same engine lists and upserts folders even on a single-folder refresh. Index the previous names once and avoid writes when the upstream counters and metadata are unchanged.
3. **Keep refreshed pages reusable.** Fixed the redundant reader invalidation and switched fallback refreshes to a private, append-only snapshot and a single set of seen IDs. On Node 24.14.1, `node scripts/perf/query-refresh.mjs` measured median assembly time over 11 samples with 50 rows per page. For 500 rows it went from 0.097 to 0.096 ms, for 5,000 from 2.455 to 0.441 ms and for 20,000 from 95.194 to 1.043 ms. These measurements exclude server time and rendering. A 5,000-row list at 50 rows per request can still take 100 serial page reads. Prioritize the visible range before rebuilding deeper pages.
4. **Take draft recovery off the startup path.** Mailbox discovery now overlaps draft recovery after identity verification. The shell still waits for recovery before showing a restored editor. `drafts-store.ts` and `offline/vault.ts` read and decrypt draft data across accounts. Load an account-scoped metadata index first, then recover the selected content on demand. Coalesce queued saves per account and draft while preserving delete, send and logout ordering. Test multiple windows, interrupted edits and large drafts.
5. **Parse MIME once and bound attachment work.** The extension projection in `crates/mw-engine/src/jmap.rs` computes receipt and delivery reports alongside inline parts when just one is requested. Gate individual properties, share the parse and measure CPU on HTML, nested messages and large attachments. The download path in `crates/mw-server/src/lib.rs` materializes the blob before byte admission. Reserve decode capacity earlier and measure peak memory for parallel downloads.
6. **Limit search recovery cost.** With an incomplete projection, `crates/mw-engine/src/search_fallback.rs` collects account IDs and builds a temporary index. Stream IDs by keyset and track rebuilds, queue time and peak memory during repair. Any reuse must respect account isolation, index revision and deletion.
7. **Separate transport wait from mailbox work.** In `engine_mode.rs` measure the per-account connector lock on warm requests, preserving immediate credential and policy checks. In proxy mode measure connection reuse before pooling clients by validated destination and policy. Security settings additionally requested session alerts twice in the local fixture. Check for overlapping identical reads before sharing an in-flight response. Avoid caching revocation decisions.
8. **Standalone Android.** Measure cold WebView startup, time to first inbox and memory use across switches between Mailwoman instances. Keep browser storage isolated and verify cleanup after removing an instance.

## Evidence and limits

The baseline used the web production build of `1b0196433`, Chromium 149, the local sidebar fixture, one worker, two warm-ups and three measured samples per case. The fixture injects 150 ms for modeled endpoints. Some ancillary requests, including appearance and security routes, receive fixture 404 responses. Host load varied during builds and emulator tests. These are exploratory medians. No production capacity or tail-latency claim follows from them. The server findings above are from code inspection.

To reproduce, from `apps/web` set `MW_SIDEBAR_PERF_SIZES=50,2000`, `MW_SIDEBAR_PERF_ITERATIONS=3` and `MW_SIDEBAR_PERF_OUT` to an empty results directory, then run `pnpm exec playwright test -c e2e/sidebar-perf.config.ts --project=chromium`. Use `-g mailbox-switch` for the focused comparison and compare non-warm-up `click_rows_painted` samples. Run with the normal 15 samples on an idle host before setting a performance budget.

A separate unauthenticated production browser check painted an error card. The worker surfaced the server's request-protection limit message, which maps to HTTP 429 in `crates/mw-server/src/request_protection.rs`. `App.tsx` routes boot failures to a generic error state. Display a localized wait message with the server retry delay and correlate request-protection events before changing any thresholds. The reason for that limit and its impact on regular users remain unverified. No production sign-in, load test, policy change or deployment was performed during this review.

