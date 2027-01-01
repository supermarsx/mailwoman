import { defineConfig, devices } from '@playwright/test';
import { chromiumAs } from './e2e/chromiumUserAgent.ts';

/**
 * Playwright E2E config for Mailwoman.
 *
 * The specs drive the REAL web UI against a running stack (mw-server + a mail
 * backend). In CI each stack is brought up separately via docker compose
 * (see .github/workflows/ci.yml); this config does NOT rebuild or manage the
 * server — it assumes the app is already reachable at the project's `baseURL`.
 *
 * The projects after `pim-firefox` in the `projects` array (crypto, push, v6, v7,
 * t12, t10, deploy) are described where they are defined. The first five:
 *   - `mock`   — the V0 in-repo JMAP mock (proxy mode) on :8080. Runs the
 *                original happy-path + sanitizer specs.
 *   - `engine` — V1 engine mode: mw-server driving a REAL IMAP/SMTP account
 *                (Greenmail) through mw-engine, on :8090. Runs the specs named in
 *                its `testMatch` (imap-engine.spec.ts and the later desktop-layout
 *                specs). One of them, sw-cache.spec.ts, has a group that does not
 *                use this server or `baseURL` at all: it starts its own HTTP
 *                server on an ephemeral port and navigates to that absolute
 *                origin. Its other group does use :8090.
 *   - `pim`    — V3 engine mode: the SAME engine-mode server (:8090), driving the
 *                four PIM modules (calendar/tasks/notes/contacts) through the real
 *                UI over the engine's auto-seeded Mailwoman-native collections.
 *                Runs the pim-*.spec.ts specs. (The CalDAV/CardDAV round-trip
 *                itself is proven at the Rust level by e11's conformance job, so
 *                these specs need no CalDAV account in the browser.)
 *   - `phone`  — the same engine-mode server (:8090) at a phone viewport: the
 *                narrow single-pane layout (narrow.spec.ts).
 *   - `pim-firefox` — pim-calendar.spec.ts in Firefox against the `pim` server.
 *
 * Strict CSRF: every stack these projects run against is started with
 * `MW_CSRF_STRICT=true`. `csrf-strict.spec.ts` is in the `testMatch` of each project
 * that has a server of its own (all but `phone`, `pim-firefox`, `t10` and `deploy`) and fails when
 * the stack is not strict. A spec that writes through a request context instead of
 * the UI imports `test` from `./csrf.ts` (see that file).
 *
 * Select one with `--project=mock` / `--project=engine` / `--project=pim` /
 * `--project=phone`. Each
 * project's `baseURL` can be overridden for local runs (e.g. `cargo run` / `vite`):
 *   - mock:          PLAYWRIGHT_BASE_URL or PLAYWRIGHT_MOCK_BASE_URL (default :8080)
 *   - engine / pim / phone:  PLAYWRIGHT_ENGINE_BASE_URL (default :8090)
 */
const mockBaseURL =
  process.env['PLAYWRIGHT_MOCK_BASE_URL'] ??
  process.env['PLAYWRIGHT_BASE_URL'] ??
  'http://localhost:8080';
const engineBaseURL = process.env['PLAYWRIGHT_ENGINE_BASE_URL'] ?? 'http://localhost:8090';
// V6 live full-stack E2E (plan §3 e13): a standing mw-server in PROXY mode backed by
// REAL postgres:16 + valkey:8 and fronting a JMAP mock, brought up by the CI `e2e-v6`
// job. The `v6` specs use Playwright's `request` fixture (a real HTTP client) against
// this server, so `MW_E2E_BASE_URL` points the project at it (the JMAP mock URL the
// server proxies to is passed to the login endpoint via MW_E2E_JMAP_URL, read in
// e2e/v6-helpers.ts). Defaults to :8090 for local runs.
const v6BaseURL = process.env['MW_E2E_BASE_URL'] ?? 'http://localhost:8090';
// V7 live full-stack E2E (plan §3 e16): the SAME standing-server pattern as `v6`, but
// exercising the per-V7-capability surfaces (plugin registry / directory-GAL /
// password-change / Assist governance / bridges registry). The `v7` specs use
// Playwright's `request` fixture (a real HTTP client with a cookie jar) against the live
// server the CI `e2e-v7` job builds + starts (mw-server in PROXY mode fronting a JMAP
// mock, with OpenLDAP + the mock Assist endpoint reachable). The DEEP proofs (wasm jail,
// plugin-backed JMAP surface, Assist E2EE redaction, directory-vs-real-OpenLDAP,
// RFC-3062) live in the Rust harness crates/mw-server/tests/v7_e2e.rs, which the same job
// runs alongside. Reuses MW_E2E_BASE_URL (the e2e-v7 job runs standalone). Defaults to
// :8090 for local runs.
const v7BaseURL = process.env['MW_E2E_BASE_URL'] ?? 'http://localhost:8090';
// The `deploy` project (t30-e2): the admin panel of an installation made by
// `deploy.sh`, driven in a browser. `scripts/test-deploy.sh` sets
// `MW_DEPLOY_BASE_URL` to the installation it has just deployed, with
// `MW_ADMIN_USER` / `MW_ADMIN_PASSWORD` read from that installation's `app.env`.
// There is no default: with the variable unset the spec skips itself.
const deployBaseURL = process.env['MW_DEPLOY_BASE_URL'];

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  workers: process.env['CI'] ? 1 : undefined,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  timeout: 30_000,
  expect: { timeout: 10_000 },
  use: {
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
  },
  projects: [
    {name:'assistant-browser',testMatch:['assistant.spec.ts'],use:{...chromiumAs(devices['Desktop Chrome'])}},
    {name:'assistant-firefox',testMatch:['assistant.spec.ts'],use:{...devices['Desktop Firefox']}},
    {name:'contacts-notices-firefox',testMatch:['contacts-notices.spec.ts','ribbon-docs.spec.ts'],use:{...devices['Desktop Firefox']}},
    {name:'contacts-notices-browser',testMatch:['contacts-notices.spec.ts','ribbon-docs.spec.ts'],use:{...chromiumAs(devices['Desktop Chrome'])}},
    {name:'pdf-theme-browser',testMatch:['pdf-theme.spec.ts'],use:{...chromiumAs(devices['Desktop Chrome'])}},
    {name:'floating-browser',testMatch:['floating-layers.spec.ts'],use:{...chromiumAs(devices['Desktop Chrome'])}},
    {name:'floating-firefox',testMatch:['floating-layers.spec.ts'],use:{...devices['Desktop Firefox']}},
    {name:'sync-browser',testMatch:['sync-offline.spec.ts'],use:{...chromiumAs(devices['Desktop Chrome']),launchOptions:{...chromiumAs(devices['Desktop Chrome']).launchOptions,ignoreDefaultArgs:['--disable-background-networking']}}},
    {
      name: 'mock',
      testMatch: ['happy-path.spec.ts', 'sanitizer.spec.ts', 'settings-optional-methods.spec.ts', 'csrf-strict.spec.ts', 't32-h10-errors.spec.ts', 'pdf-attachment.spec.ts', 'folder-dnd.spec.ts'],
      // Worker requests carry the process User-Agent (see e2e/chromiumUserAgent.ts).
      use: { ...chromiumAs(devices['Desktop Chrome']), baseURL: mockBaseURL },
    },
    {
      name: 'mock-firefox',
      // The PDF attachment viewer in Firefox, against the same proxy stack as `mock`:
      // Firefox is where the sandbox warning ("can remove its sandboxing") shows.
      testMatch: ['pdf-attachment.spec.ts'],
      use: { ...devices['Desktop Firefox'], baseURL: mockBaseURL },
    },
    {
      name: 'engine',
      // V1 IMAP round-trip + the V2 modern-UX/theming specs and later additions.
      // All target the engine-mode server (:8090), except the stub-origin group of
      // sw-cache.spec.ts (see the header). login-discover.spec.ts checks the
      // sign-in form has no server field and that this server refuses a sign-in
      // naming one (t32-h9). A new spec added here "slots in" to the
      // CI `e2e-engine` job with no workflow edits (per e11's handoff).
      testMatch: [
        'imap-engine.spec.ts',
        'modern-ux.spec.ts',
        'theming.spec.ts',
        'realtime-push.spec.ts',
        'offline.spec.ts',
        'multiwindow.spec.ts',
        'search.spec.ts',
        'viewers.spec.ts',
        'export.spec.ts',
        'sw-cache.spec.ts',
        'login-discover.spec.ts',
        'reply-forward.spec.ts',
        'read-state.spec.ts',
        't32-h8-sw-admin.spec.ts',
        't32-h14-login-size.spec.ts',
        't32-h17-password-peek.spec.ts',
        't32-h12-checkboxes.spec.ts',
        't32-admin-ux.spec.ts',
        'compose-options.spec.ts',
        'csrf-strict.spec.ts',
        't59-sw-trusted-types.spec.ts',
        't52w-chunk-retry.spec.ts',
        't52w-preload.spec.ts',
        't52w-sw-tiers.spec.ts',
        't52w-sw-register-failure.spec.ts',
      ],
      // SharedWorker requests inherit Chromium's process UA, not the context's
      // device UA. Keep both aligned so bot protection is tested separately.
      use: { ...chromiumAs(devices['Desktop Chrome']), baseURL: engineBaseURL, channel:'chromium' },
    },
    {
      name:'realtime-firefox',testMatch:['realtime-push.spec.ts'],
      use:{...devices['Desktop Firefox'],baseURL:engineBaseURL},
    },
    {
      name: 'phone',
      // Narrow-viewport layout (t28-e6): the SAME engine-mode server (:8090) as the
      // `engine` project, driven at a phone viewport (Pixel 7, 412 px wide, touch).
      // narrow.spec.ts opens a message from the list, asserts its body is on screen,
      // and returns with Back; it also pins the desktop three-pane layout at 1280 px
      // by overriding the viewport inside the spec. A separate project because the
      // `engine` specs and their shared helpers assume the desktop sidebar is on
      // screen, which at this width it is not (it is a drawer).
      testMatch: ['narrow.spec.ts'],
      use: { ...chromiumAs(devices['Pixel 7']), baseURL: engineBaseURL },
    },
    {
      name: 'pim',
      // V3 PIM live E2E: the four modules (calendar/tasks/notes/contacts) driven
      // through the real UI against the engine-mode server (:8090), over its
      // auto-seeded native collections. Adding a `pim-*.spec.ts` slots into the CI
      // `e2e-pim` job (boots greenmail + mailwoman-engine, runs `--project=pim`).
      testMatch: ['pim-*.spec.ts', 'csrf-strict.spec.ts'],
      use: { ...chromiumAs(devices['Desktop Chrome']), baseURL: engineBaseURL },
    },
    {
      name: 'pim-firefox',
      // pim-calendar.spec.ts in Firefox, against the same engine-mode server as
      // `pim`. Its UTF-16 `.hol` import cases cannot fail in Chromium, which reads
      // a UTF-16 byte order mark in `File.text()`; Firefox decodes such a file as
      // UTF-8, so only here do they show whether the import decodes the bytes
      // itself (src/modules/calendar/decode.ts). Run by the CI `e2e-pim` job
      // beside `pim`, on the stack it starts (whose strictness `pim` checks).
      testMatch: ['pim-calendar.spec.ts'],
      // Keep Firefox's own UA for pages and workers. A Windows descriptor
      // on a Linux runner triggers repeated session OS mismatch challenges.
      use: { browserName: 'firefox', viewport: devices['Desktop Firefox'].viewport, baseURL: engineBaseURL },
    },
    {
      name: 'editor-frame-chromium',
      // Self-contained (starts its own Vite server): the HTML editor's iframe stylesheet regression.
      testMatch: ['editor-frame.spec.ts'],
      use: { ...chromiumAs(devices['Desktop Chrome']) },
    },
    {
      name: 'frame-layout-firefox',
      // Self-contained (own HTTP server): the reader bridge raises no Firefox "Layout was forced before the page was fully loaded" warning.
      testMatch: ['frame-layout-warning.spec.ts'],
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'editor-frame-firefox',
      testMatch: ['editor-frame.spec.ts'],
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'crypto',
      // V4 crypto/security live E2E (plan §3 e10): the SAME engine-mode server
      // (:8090) as `e2e-engine`/`e2e-pim`, but the `crypto-*.spec.ts` specs drive
      // the REAL crypto UI (key management, security panel, compose crypto/DLP,
      // max-security switch, decrypt-on-receipt) backed by the REAL WASM crypto
      // worker (mw-crypto + mw-sanitize, built by scripts/build-wasm and embedded
      // in the runtime image) and the REAL engine security surface. The DLP block
      // spec needs the engine started with a `MW_DLP_RULES` block rule (the CI
      // `e2e-crypto` job — owned by e9 — sets it on the engine bring-up; locally
      // via the docker-compose.crypto.yml override). Sibling of the `e2e` /
      // `e2e-engine` / `e2e-pim` projects; all must stay green.
      testMatch: ['crypto-*.spec.ts', 'csrf-strict.spec.ts'],
      use: { ...chromiumAs(devices['Desktop Chrome']), baseURL: engineBaseURL },
    },
    {
      name: 'push',
      // V5 browser Web Push live E2E (plan §3 e9): the SAME engine-mode server
      // (:8090) as the other engine projects, driving the real VAPID/subscribe
      // endpoints (e5) and asserting the push dispatcher delivers an OPAQUE wake
      // (no message content) to a test-controlled mock endpoint on a real
      // StateChange, then the client refetches. The server (containerized) reaches
      // the host-side mock via host.docker.internal (override MW_E2E_WAKE_HOST).
      // A dedicated project (not folded into `engine`) so its host-networking +
      // longer dispatch timing stay isolated; e8 wires an `e2e-push` job (or adds
      // `--project=push` to the engine job). See apps/web/e2e/README-push.md.
      testMatch: ['push.spec.ts', 'csrf-strict.spec.ts'],
      use: { ...chromiumAs(devices['Desktop Chrome']), baseURL: engineBaseURL },
    },
    {
      name: 'v6',
      // V6 live full-stack E2E (plan §3 e13): a standing mw-server in PROXY mode
      // backed by REAL postgres:16 + valkey:8 (not SQLite/in-memory), driving the
      // admin / OAuth+scoped-API-key / MCP / zero-access / cache-posture surfaces
      // per capability. Unlike the engine projects these specs use Playwright's
      // `request` fixture (a real HTTP client with a cookie jar) rather than page
      // navigation; `baseURL` (MW_E2E_BASE_URL) points them at the live server the
      // CI `e2e-v6` job builds + starts. The ciphertext-at-rest DIRECT Postgres
      // query + SQLite⇄Postgres backend parity live in the Rust harness
      // (crates/mw-server/tests/v6_e2e.rs), which the same job runs alongside.
      testMatch: [
        // Anchored: a bare 'admin.spec.ts' glob also matched e2e/passkeys/admin.spec.ts,
        // which belongs to its own config (playwright.passkeys.config.ts: a localhost
        // origin, since WebAuthn refuses an IP address as the relying party).
        /[/\\]e2e[/\\]admin\.spec\.ts$/,
        't32-h15-admin-path.spec.ts',
        'oauth-apikey.spec.ts',
        'mcp.spec.ts',
        'zeroaccess.spec.ts',
        'cache-posture.spec.ts',
        'csrf-strict.spec.ts',
      ],
      use: { ...chromiumAs(devices['Desktop Chrome']), baseURL: v6BaseURL },
    },
    {
      name: 'v7',
      // V7 live full-stack E2E (plan §3 e16): a standing mw-server (PROXY mode, admin on,
      // fronting a JMAP mock) with REAL OpenLDAP + the mock Assist endpoint reachable, per
      // the `v6` precedent. Like the `v6` project these specs use Playwright's `request`
      // fixture rather than page navigation; `baseURL` (MW_E2E_BASE_URL) points them at
      // the live server the CI `e2e-v7` job builds + starts. They assert the browser-
      // facing V7 HTTP contract (every surface is MOUNTED; Assist disclosure + kill
      // switch; plugin registry + unsigned banner; password policy; bridges surface as
      // account-backend-capable) and self-skip loudly when no V7 stack is reachable. The
      // deep proofs live in the Rust harness (crates/mw-server/tests/v7_e2e.rs), which the
      // same job runs alongside.
      testMatch: [
        'plugins.spec.ts',
        'directory.spec.ts',
        'passwd.spec.ts',
        'assist.spec.ts',
        'bridges.spec.ts',
        'csrf-strict.spec.ts',
      ],
      use: { ...chromiumAs(devices['Desktop Chrome']), baseURL: v7BaseURL },
    },
    {
      name: 't12',
      // 26.12 conformance-closure live E2E (plan §2 Batch-4 e-e2e-web). The SAME
      // engine-mode server (:8090) as the `engine`/`pim`/`crypto` projects, backed by
      // the REAL WASM crypto worker + REAL mw-sanitize (native, in mw-render) + the
      // real engine. The `t12-*.spec.ts` specs drive the NEW 26.12 user surfaces:
      //   - Sieve rule builder + raw-editor round-trip (MailRule JMAP);
      //   - compose sign+encrypt AND sign-only — the wire message is byte-asserted
      //     genuinely encrypted AND (when signed) carries a valid signature (§8 gate);
      //   - the side-by-side calendar conflict resolver + distinct schedule view + role UI;
      //   - the CSS-rewrite sanitizer in a real server-rendered message.
      // Brought up by `docker compose -f docker-compose.dev.yml -f docker-compose.crypto.yml
      // up -d --build --wait greenmail mailwoman-engine`; added to the t12-conformance.yml
      // workflow by e-e2e-backend. Sibling of the other engine projects — all must stay green.
      testMatch: ['t12-*.spec.ts', 'csrf-strict.spec.ts'],
      use: { ...chromiumAs(devices['Desktop Chrome']), baseURL: engineBaseURL },
    },
    {
      name: 't10',
      // 26.10 tail live E2E (plan §3 e15). The HEADLINE UI-plugin sandbox-escape gate
      // (ui-plugin.spec.ts) is browser-only — it drives the SHIPPED opaque-origin
      // sandbox + deny-by-default broker directly, so it needs no backend and runs
      // everywhere. The masked-email + DCR admin specs use Playwright's `request`
      // fixture against the same standing 26.10 mw-server the `v6`/`v7` projects target
      // (MW_E2E_BASE_URL), and self-skip loudly when no stack is reachable. Adding a
      // `t10-*` / `ui-plugin`/`masked`/`dcr` spec slots into this project with no further
      // config edit.
      testMatch: ['ui-plugin.spec.ts', 'masked.spec.ts', 'dcr.spec.ts'],
      use: { ...chromiumAs(devices['Desktop Chrome']), baseURL: v7BaseURL },
    },
    {
      name: 'deploy',
      // The admin panel on a `deploy.sh` installation (t30-e2). `deploy.sh` writes
      // `MW_CSRF_STRICT=true`, so the spec first shows that the installation refuses
      // an admin write without `X-CSRF-Token`, then signs in, adds and removes a ban
      // and signs out through the UI — writes that succeed only if the web client
      // sends the token. Run by `scripts/test-deploy.sh` after its first deploy; it
      // covers the admin panel and none of the mailbox app.
      testMatch: ['deploy-admin.spec.ts'],
      use: {
        ...chromiumAs(devices['Desktop Chrome']),
        ...(deployBaseURL !== undefined ? { baseURL: deployBaseURL } : {}),
      },
    },
  ],
});
