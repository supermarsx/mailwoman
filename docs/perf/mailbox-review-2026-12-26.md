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

## Next work in priority order

1. **Keep the real folder tree cheap.** The cold seeded run grew from 676 to 2,626 DOM additions and from 4 to 31 long tasks. In `apps/web/src/screens/Mailbox.tsx`, the loop over `sectionRows` mounts every expanded row, with its own reactive state and handlers. Prototype mounting a viewport plus overscan, using the existing ID indexes. Preserve tree keyboard traversal, focus, typeahead, selection, drag targets, pinned rows, locked order and unread totals. Capture a trace without the test observer before attributing layout costs to individual components. Repeat cold, warm and linked tests at both sizes.
2. **Batch upstream refresh work.** In `crates/mw-imap/src/sync.rs` the full flag comparison path returns existing UIDs. The sync loop in `crates/mw-engine/src/engine.rs` looks up each stable ID and reads the stored message separately. 10,000 unchanged known UIDs can imply 20,000 sequential lookups. Compare flags in bounded batches by account, folder, UIDVALIDITY and UID. Keep concurrent flag edits and resets safe. Measure query count against mailbox size for full and incremental sync independently. The same engine lists and upserts folders even on a single-folder refresh. Index the previous names once and avoid writes when the upstream counters and metadata are unchanged.
3. **Make refreshed pages reusable.** In `apps/web/src/state/slices/mail.ts`, `refreshCurrentList` invalidates the cache and captures its generation. Its call to `syncOpenMessages` immediately invalidates again, even with no readers. The first-page write later uses the obsolete generation. Use one invalidation, test push followed by revisit, and ensure a late answer from the previous account is discarded. When query changes expire, each fallback page also rebuilds a set of all previous IDs and `realtime/queryDelta.ts` copies prior rows. Keep a single set and build a bounded snapshot before publishing it. A 5,000-row list at 50 rows per request can still take 100 serial page reads. Prioritize the visible range before rebuilding deeper pages.
4. **Take draft recovery off the startup path.** `mail.ts` waits for `hydrateDrafts` after identity verification. `drafts-store.ts` and `offline/vault.ts` read and decrypt draft data across accounts. Load an account-scoped metadata index first, then recover the selected content on demand. Coalesce queued saves per account and draft while preserving delete, send and logout ordering. Test multiple windows, interrupted edits and large drafts.
5. **Parse MIME once and bound attachment work.** The extension projection in `crates/mw-engine/src/jmap.rs` computes receipt and delivery reports alongside inline parts when just one is requested. Gate individual properties, share the parse and measure CPU on HTML, nested messages and large attachments. The download path in `crates/mw-server/src/lib.rs` materializes the blob before byte admission. Reserve decode capacity earlier and measure peak memory for parallel downloads.
6. **Limit search recovery cost.** With an incomplete projection, `crates/mw-engine/src/search_fallback.rs` collects account IDs and builds a temporary index. Stream IDs by keyset and track rebuilds, queue time and peak memory during repair. Any reuse must respect account isolation, index revision and deletion.
7. **Separate transport wait from mailbox work.** In `engine_mode.rs` measure the per-account connector lock on warm requests, preserving immediate credential and policy checks. In proxy mode measure connection reuse before pooling clients by validated destination and policy. Security settings additionally requested session alerts twice in the local fixture. Check for overlapping identical reads before sharing an in-flight response. Avoid caching revocation decisions.
8. **Android Direct.** The native client fetches up to 40 messages for a page and opens a new connection per operation. Profile TLS setup on mobile networks before attempting reuse. Keep sessions isolated by account and close them on account removal. Folder presentation is paged but IMAP LIST still enumerates names. Measure first-page and next-page times over high latency and test large attachments on a memory-constrained device.

## Evidence and limits

The baseline used the web production build of `1b0196433`, Chromium 149, the local sidebar fixture, one worker, two warm-ups and three measured samples per case. The fixture injects 150 ms for modeled endpoints. Some ancillary requests, including appearance and security routes, receive fixture 404 responses. Host load varied during builds and emulator tests. These are exploratory medians. No production capacity or tail-latency claim follows from them. The server findings above are from code inspection.

To reproduce, from `apps/web` set `MW_SIDEBAR_PERF_SIZES=50,2000`, `MW_SIDEBAR_PERF_ITERATIONS=3` and `MW_SIDEBAR_PERF_OUT` to an empty results directory, then run `pnpm exec playwright test -c e2e/sidebar-perf.config.ts --project=chromium`. Use `-g mailbox-switch` for the focused comparison and compare non-warm-up `click_rows_painted` samples. Run with the normal 15 samples on an idle host before setting a performance budget.

A separate unauthenticated production browser check painted an error card. The worker surfaced the server's request-protection limit message, which maps to HTTP 429 in `crates/mw-server/src/request_protection.rs`. `App.tsx` routes boot failures to a generic error state. Display a localized wait message with the server retry delay and correlate request-protection events before changing any thresholds. The reason for that limit and its impact on regular users remain unverified. No production sign-in, load test, policy change or deployment was performed during this review.

