# Server configuration reference

<!-- Generated from crates/mw-server/src/knobs.rs and settings_registry.rs.
     Do not edit by hand: run `BLESS=1 cargo test -p mw-server --test t32_cfg_knob_coverage`. -->

Catalogue of declared server, deployment and build inputs and their configuration locations.
The console's **Server configuration** page shows the same list with each value and
its source. Values marked unavailable are not introspectable from this running process;
configuredInput is an environment input, not an assertion about effective runtime state.
Registry values describe resolved policy, not proof that every subsystem consumes that key.
Secret values are never shown, only whether they are set. URLs are
shown without user name, password and query.

Precedence: **pin** = the variable wins and a console write is refused
(`409 pinnedByEnv`); **fallback** = the stored value wins, the variable is used when
nothing is stored; **boot** = read once at start, a change needs a restart.

## Listener, TLS and HTTP headers

| Name | Class | Value | Default | Precedence | What | Set in / reason |
|---|---|---|---|---|---|---|
| <a id="mw-bind"></a>`MW_BIND` | readOnly | plain | 0.0.0.0:8080 | boot | listen address | needed before the database opens or to reach the console |
| <a id="mw-base-path"></a>`MW_BASE_PATH` | readOnly | plain |  | boot | URL prefix of every route, the console included | needed before the database opens or to reach the console |
| <a id="mw-public-url"></a>`MW_PUBLIC_URL` | readOnly | url | the request's Host header | boot | canonical external origin (cookies, WebAuthn, OAuth) | needed before the database opens or to reach the console |
| <a id="mw-require-public-authority"></a>`MW_REQUIRE_PUBLIC_AUTHORITY` | readOnly | plain | false | boot | reject requests addressed to an authority other than MW_PUBLIC_URL, except health probes | needed before the database opens or to reach the console |
| <a id="mw-client-access-rotation-file"></a>`MW_CLIENT_ACCESS_ROTATION_FILE` | readOnly | path |  | deployment | absolute path where scheduled client access rotation can write the current private URL | optional; set only for file delivery |
| <a id="mw-cookie-secure"></a>`MW_COOKIE_SECURE` | readOnly | plain | derived from the scheme | boot | the Secure attribute on cookies | needed before the database opens or to reach the console |
| <a id="mw-mode"></a>`MW_MODE` | readOnly | plain | proxy | boot | proxy or engine mode, for the whole process | needed before the database opens or to reach the console |
| <a id="mw-acme"></a>`MW_ACME` | readOnly | plain |  | boot | comma-separated domain names to get built-in ACME certificates for; setting it enables HTTPS on the bind address, and an empty value is a startup error | needed before the database opens or to reach the console |
| <a id="mw-acme-contact"></a>`MW_ACME_CONTACT` | readOnly | plain |  | boot | ACME account contact | needed before the database opens or to reach the console |
| <a id="mw-acme-cache"></a>`MW_ACME_CACHE` | readOnly | path | acme-cache | boot | ACME account and certificate cache directory | needed before the database opens or to reach the console |
| <a id="mw-acme-staging"></a>`MW_ACME_STAGING` | readOnly | plain | false | boot | use the ACME staging directory | needed before the database opens or to reach the console |
| <a id="mw-tls-cert"></a>`MW_TLS_CERT` | readOnly | path |  | boot | certificate file (reloaded on SIGHUP) | needed before the database opens or to reach the console |
| <a id="mw-tls-key"></a>`MW_TLS_KEY` | readOnly | secret |  | boot | private key file (reloaded on SIGHUP) | needed before the database opens or to reach the console |
| <a id="mw-http3"></a>`MW_HTTP3` | readOnly | plain | true | boot | enable HTTP/3 on the UDP port of the direct HTTPS listener | needed before the database opens or to reach the console |
| <a id="mw-http-max-header-bytes"></a>`MW_HTTP_MAX_HEADER_BYTES` | readOnly | plain | 32768 | boot | HTTP request header budget in bytes (8192..65536; restart required) | needed before the database opens or to reach the console |
| <a id="mw-http-max-headers"></a>`MW_HTTP_MAX_HEADERS` | readOnly | plain | 100 | boot | HTTP request header count (16..256; restart required) | needed before the database opens or to reach the console |
| <a id="mw-http-header-timeout-ms"></a>`MW_HTTP_HEADER_TIMEOUT_MS` | readOnly | plain | 10000 | boot | HTTP opening and HTTP1 header deadline in milliseconds (1000..60000; restart required) | needed before the database opens or to reach the console |
| <a id="mw-http-body-timeout-ms"></a>`MW_HTTP_BODY_TIMEOUT_MS` | readOnly | plain | 60000 | boot | request-body ingress deadline in milliseconds (1000..300000; response streams are not timed out) | needed before the database opens or to reach the console |
| <a id="mw-http-adaptive-concurrency"></a>`MW_HTTP_ADAPTIVE_CONCURRENCY` | readOnly | plain | off | boot | off or on: lower the concurrent-request limit while in-server time degrades, never above MW_HTTP_MAX_REQUESTS (restart required) | needed before the database opens or to reach the console |
| <a id="mw-runtime-worker-threads"></a>`MW_RUNTIME_WORKER_THREADS` | readOnly | plain | auto | boot | worker threads of the server's async runtime: auto (the CPUs the process may use, i.e. its cpuset, or its CPU quota if lower; the same as before this setting existed) or 1 to 1024; when unset, TOKIO_WORKER_THREADS is honoured under the same bounds; another value refuses startup | needed before the database opens or to reach the console |
| <a id="mw-realtime-fanout-capacity"></a>`MW_REALTIME_FANOUT_CAPACITY` | readOnly | plain | 256 | boot | changes each realtime stream and push-relay receiver may fall behind before it lags, 64 to 65536; a lagged WebSocket or EventSource stream reads its accounts' current state from the store and sends it; another value refuses startup | needed before the database opens or to reach the console |
| <a id="mw-realtime-lag-resync"></a>`MW_REALTIME_LAG_RESYNC` | readOnly | plain | on | boot | on or off: a lagged realtime stream catches up from the store (on), or continues past the missed changes until the next one for its account (off, the earlier behaviour, for comparison measurements); another value refuses startup | needed before the database opens or to reach the console |
| <a id="mw-realtime-dedupe"></a>`MW_REALTIME_DEDUPE` | readOnly | plain | on | boot | on or off: a realtime stream does not send a frame identical to the last one it sent for the same account or linked mailbox; another value refuses startup | needed before the database opens or to reach the console |
| <a id="mw-realtime-resync-concurrency"></a>`MW_REALTIME_RESYNC_CONCURRENCY` | readOnly | plain | 16 | boot | how many realtime catch-up state reads may run against the store at once, 1 to 1024; streams catching up the same account share one read; another value refuses startup | needed before the database opens or to reach the console |
| <a id="mw-http-raise-open-files"></a>`MW_HTTP_RAISE_OPEN_FILES` | readOnly | plain | on | boot | on or off: at start, raise the soft open-file limit to the hard limit (at most 1048576) when MW_HTTP_MAX_CONNECTIONS is unset; the hard limit is never changed (restart required) | needed before the database opens or to reach the console |
| <a id="mw-http-shutdown-timeout-ms"></a>`MW_HTTP_SHUTDOWN_TIMEOUT_MS` | readOnly | plain | 30000 | boot | graceful HTTP drain deadline in milliseconds (1000..120000; restart required) | needed before the database opens or to reach the console |
| <a id="mw-tls-handshake-timeout-ms"></a>`MW_TLS_HANDSHAKE_TIMEOUT_MS` | readOnly | plain | 10000 | boot | complete inbound TLS handshake deadline in milliseconds (1000..60000; restart required) | needed before the database opens or to reach the console |
| <a id="mw-tls-max-handshakes"></a>`MW_TLS_MAX_HANDSHAKES` | readOnly | plain | 128 | boot | maximum simultaneous inbound TLS handshakes (1..1024; restart required) | needed before the database opens or to reach the console |
| <a id="mw-proxy-header-timeout-ms"></a>`MW_PROXY_HEADER_TIMEOUT_MS` | readOnly | plain | 5000 | boot | complete PROXY header negotiation deadline in milliseconds (1000..30000; restart required) | needed before the database opens or to reach the console |
| <a id="mw-proxy-max-handshakes"></a>`MW_PROXY_MAX_HANDSHAKES` | readOnly | plain | 128 | boot | maximum simultaneous PROXY header negotiations (1..1024; restart required) | needed before the database opens or to reach the console |
| <a id="mw-proxy-protocol"></a>`MW_PROXY_PROTOCOL` | readOnly | plain | off | boot | accept the PROXY protocol from trusted peers | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-trusted-proxies"></a>`MW_TRUSTED_PROXIES` | readOnly | plain |  | boot | peers that may set the client address and scheme | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-health-token"></a>`MW_HEALTH_TOKEN` | readOnly | secret |  | boot | token that lets an external monitor reach /healthz from any address (header X-Health-Token or query token) | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-forwarded-mode"></a>`MW_FORWARDED_MODE` | readOnly | plain | off | boot | which forwarding headers are read from trusted peers | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-hsts"></a>`MW_HSTS` | readOnly | plain | on | boot | send Strict-Transport-Security; off, 0 or false turns it off | a wrong value leaves state in clients that cannot be undone |
| <a id="mw-hsts-max-age"></a>`MW_HSTS_MAX_AGE` | readOnly | plain |  | boot | HSTS max-age in seconds | a wrong value leaves state in clients that cannot be undone |
| <a id="mw-hsts-include-subdomains"></a>`MW_HSTS_INCLUDE_SUBDOMAINS` | readOnly | plain | false | boot | HSTS includeSubDomains | a wrong value leaves state in clients that cannot be undone |
| <a id="mw-hsts-preload"></a>`MW_HSTS_PRELOAD` | readOnly | plain | false | boot | HSTS preload | a wrong value leaves state in clients that cannot be undone |
| <a id="mw-coep"></a>`MW_COEP` | readOnly | plain | true | boot | Cross-Origin-Embedder-Policy require-corp | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-csrf-strict"></a>`MW_CSRF_STRICT` | readOnly | plain | false (deploy.sh: true) | boot | double-submit CSRF enforcement | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-native-origins"></a>`MW_NATIVE_ORIGINS` | readOnly | url |  | boot | CORS origins of the desktop and mobile shells | a root of trust, or a protection a stolen admin session could switch off |

## Storage and host paths

| Name | Class | Value | Default | Precedence | What | Set in / reason |
|---|---|---|---|---|---|---|
| <a id="mw-compliance-smtp-password"></a>`MW_COMPLIANCE_SMTP_PASSWORD` | readOnly | secret | unset | boot | Password for the compliance SMTP relay; never exposed in settings | needed before the database opens or to reach the console |
| <a id="mw-compliance-smtp-password-file"></a>`MW_COMPLIANCE_SMTP_PASSWORD_FILE` | readOnly | path | unset | boot | File containing the compliance SMTP password | needed before the database opens or to reach the console |
| <a id="mw-compliance-jmap-password"></a>`MW_COMPLIANCE_JMAP_PASSWORD` | readOnly | secret | unset | boot | Password for JMAP compliance submission; never exposed in settings | needed before the database opens or to reach the console |
| <a id="mw-compliance-jmap-password-file"></a>`MW_COMPLIANCE_JMAP_PASSWORD_FILE` | readOnly | path | unset | boot | File containing the JMAP compliance submission password | needed before the database opens or to reach the console |
| <a id="mw-postgres-account-coordination"></a>`MW_POSTGRES_ACCOUNT_COORDINATION` | readOnly | plain | off | boot | enable PostgreSQL account backfill and watcher leases plus subscribed browser state replay in engine mode; use on across all engine replicas sharing the database | needed before the database opens or to reach the console |
| <a id="mw-index-publication-ack"></a>`MW_INDEX_PUBLICATION_ACK` | readOnly | plain | commit | boot | search-index publication acknowledgement in engine mode: commit, or journal (one engine per database; SQLite uses a sidecar lock and PostgreSQL uses a dedicated primary session) | needed before the database opens or to reach the console |
| <a id="mw-index-publication-window-ms"></a>`MW_INDEX_PUBLICATION_WINDOW_MS` | readOnly | plain | 1 | boot | search-index publication grouping window in milliseconds, 0 to 10 (engine mode) | needed before the database opens or to reach the console |
| <a id="mw-index-publication-max-batch-jobs"></a>`MW_INDEX_PUBLICATION_MAX_BATCH_JOBS` | readOnly | plain | 64 | boot | most publication jobs grouped into one batch, 1 to 128 (the pending-job limit; engine mode) | needed before the database opens or to reach the console |
| <a id="mw-index-publication-drain-secs"></a>`MW_INDEX_PUBLICATION_DRAIN_SECS` | readOnly | plain | 10 | boot | seconds graceful shutdown waits for accepted index publication jobs, 0 to 60; jobs still pending replay from the journal at the next start in journal mode (engine mode) | needed before the database opens or to reach the console |
| <a id="mw-index-read-fence-timeout-ms"></a>`MW_INDEX_READ_FENCE_TIMEOUT_MS` | readOnly | plain | 5000 | boot | how long an index-backed read waits for the account's pending index publication in journal mode, in milliseconds, 100 to 30000; after it the read is refused | needed before the database opens or to reach the console |
| <a id="mw-account-settings-cache-mib"></a>`MW_ACCOUNT_SETTINGS_CACHE_MIB` | readOnly | plain | 32 | boot | memory for the per-account settings cache (UI preferences and appearance customization documents, decoded and encoded), in MiB, 0 to 4096; 0 turns it off. A document is answered from memory only while the guard snapshot mirror is fresh and shows no write to it, so a write made through another server is seen within MW_GUARD_SNAPSHOT_MAX_STALENESS_MS; otherwise each read goes to the database. Another value is reported and the default used | needed before the database opens or to reach the console |
| <a id="mw-guard-snapshot"></a>`MW_GUARD_SNAPSHOT` | readOnly | plain | unset | boot | request guard snapshot: off, or bounded to reuse checked authority state while a database poll shows no change, at most MW_GUARD_SNAPSHOT_MAX_STALENESS_MS old (SQLite and PostgreSQL; on PostgreSQL one extra connection per process, and bounded refuses startup when a database precondition fails); unset is bounded on PostgreSQL when every precondition holds (else off with one warning) and off on SQLite; another value refuses startup | needed before the database opens or to reach the console |
| <a id="mw-guard-snapshot-max-staleness-ms"></a>`MW_GUARD_SNAPSHOT_MAX_STALENESS_MS` | readOnly | plain | 1000 | boot | staleness bound of the bounded guard snapshot in milliseconds, 100 to 5000 | needed before the database opens or to reach the console |
| <a id="mw-request-protection-accounting"></a>`MW_REQUEST_PROTECTION_ACCOUNTING` | readOnly | plain | synchronous | boot | request-protection accounting: synchronous, or write-behind (SQLite and PostgreSQL; see docs/admin/performance-modes.md for the multi-process bound) | needed before the database opens or to reach the console |
| <a id="mw-request-protection-flush-ms"></a>`MW_REQUEST_PROTECTION_FLUSH_MS` | readOnly | plain | 250 | boot | write-behind accounting flush interval in milliseconds, 50 to 5000; observations still queued are lost on a crash, refusal transitions are written at once | needed before the database opens or to reach the console |
| <a id="mw-request-protection-reread-ms"></a>`MW_REQUEST_PROTECTION_REREAD_MS` | readOnly | plain | 250 | boot | write-behind accounting: how long an idle cached subject is used without re-reading it while other processes share the database, in milliseconds, 50 to 5000; unset means the flush interval; flush interval plus this above 10000 refuses startup | needed before the database opens or to reach the console |
| <a id="mw-request-protection-pg-ownership"></a>`MW_REQUEST_PROTECTION_PG_OWNERSHIP` | readOnly | plain | off | boot | write-behind accounting on PostgreSQL: on lets a process that is the only writer of the database's request-protection rows skip re-reading them (requires every process on this version or later and a direct or session-mode connection); off re-reads idle subjects after MW_REQUEST_PROTECTION_REREAD_MS; another value refuses startup | needed before the database opens or to reach the console |
| <a id="mw-request-protection-max-pending"></a>`MW_REQUEST_PROTECTION_MAX_PENDING` | readOnly | plain | 4096 | boot | most queued write-behind accounting observations, 64 to 65536 | needed before the database opens or to reach the console |
| <a id="mw-sqlite-startup-timeout-seconds"></a>`MW_SQLITE_STARTUP_TIMEOUT_SECONDS` | readOnly | plain | 1800 | boot | time budget in seconds for opening and recovering the SQLite database at startup, 1 to 86400 (SQLite only); another value refuses startup | needed before the database opens or to reach the console |
| <a id="mw-sqlite-writer"></a>`MW_SQLITE_WRITER` | readOnly | plain | gate | boot | how this server's own SQLite writers wait for the database write lock: gate (one first-in-first-out queue in the server; a waiting writer holds no pooled connection and fails with database is locked after 5 s), group (the same queue, plus one writer that runs queued flag writes, change-log appends and request-protection flushes together in one transaction with one commit; each caller is answered after that commit) or off (each writer takes a pooled connection and waits inside SQLite, as before); empty means gate; SQLite only; another value refuses startup | needed before the database opens or to reach the console |
| <a id="mw-server-key"></a>`MW_SERVER_KEY` | readOnly | secret | persistent SQLite sidecar when unset | boot | 32-byte key that seals every stored secret | needed before the database opens or to reach the console |
| <a id="mw-server-key-file"></a>`MW_SERVER_KEY_FILE` | readOnly | path | SQLite database path plus .server-key | boot | persistent sealing key file; PostgreSQL requires this or MW_SERVER_KEY | needed before the database opens or to reach the console |
| <a id="mw-db-path"></a>`MW_DB_PATH` | readOnly | dsn | mailwoman.db | boot | SQLite path or PostgreSQL URL | needed before the database opens or to reach the console |
| <a id="mw-db-encryption"></a>`MW_DB_ENCRYPTION` | readOnly | plain | optional | boot | database encryption at rest: off, optional (encrypt when a key is given) or required (refuse to start without one) | needed before the database opens or to reach the console |
| <a id="mw-db-key"></a>`MW_DB_KEY` | readOnly | secret |  | boot | database encryption key, inline; MW_DB_KEY_FILE and MW_DB_KEY_COMMAND are the alternatives | needed before the database opens or to reach the console |
| <a id="mw-db-key-file"></a>`MW_DB_KEY_FILE` | readOnly | path |  | boot | read the database encryption key from this file | needed before the database opens or to reach the console |
| <a id="mw-db-key-command"></a>`MW_DB_KEY_COMMAND` | readOnly | plain |  | boot | run this command and use its output as the database encryption key | needed before the database opens or to reach the console |
| <a id="mw-db-require-tls"></a>`MW_DB_REQUIRE_TLS` | readOnly | plain | off | boot | 1, true, yes or on: refuse a PostgreSQL URL that does not force TLS (sslmode=require, verify-ca or verify-full) | needed before the database opens or to reach the console |
| <a id="mw-web-dir"></a>`MW_WEB_DIR` | readOnly | path | embedded | boot | serve the web client from this directory | needed before the database opens or to reach the console |
| <a id="mw-retained-assets-dir"></a>`MW_RETAINED_ASSETS_DIR` | readOnly | path | retained-assets beside the SQLite database | boot | keep the hashed web files of the last 5 builds (14 days after replacement) for tabs still running one; off disables | needed before the database opens or to reach the console |
| <a id="mw-redis-url"></a>`MW_REDIS_URL` | readOnly | url |  | boot | shared cache | needed before the database opens or to reach the console |
| <a id="mw-upload-dir"></a>`MW_UPLOAD_DIR` | readOnly | path | the database | boot | sealed upload directory | needed before the database opens or to reach the console |
| <a id="mw-render-bin"></a>`MW_RENDER_BIN` | readOnly | path |  | boot | render sandbox binary | needed before the database opens or to reach the console |
| <a id="mw-render-jail"></a>`MW_RENDER_JAIL` | readOnly | plain |  | boot | require the render sandbox jail | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-plugin-dir"></a>`MW_PLUGIN_DIR` | readOnly | path |  | boot | plugin directory | needed before the database opens or to reach the console |
| <a id="mw-thirdparty-plugin-dir"></a>`MW_THIRDPARTY_PLUGIN_DIR` | readOnly | path |  | boot | third-party plugin directory | needed before the database opens or to reach the console |
| <a id="mw-search-dir"></a>`MW_SEARCH_DIR` | readOnly | path | next to the database | boot | search index location (memory or a path) | needed before the database opens or to reach the console |
| <a id="mw-search-index-workers"></a>`MW_SEARCH_INDEX_WORKERS` | readOnly | plain | automatic | boot | search indexing workers (1 to 3 with the default writer memory budget) | needed before the database opens or to reach the console |
| <a id="mw-wkd-dir"></a>`MW_WKD_DIR` | readOnly | path |  | boot | WKD files directory | needed before the database opens or to reach the console |
| <a id="mw-abuse-spool"></a>`MW_ABUSE_SPOOL` | readOnly | path |  | boot | abuse report (ARF) spool directory | needed before the database opens or to reach the console |
| <a id="mw-geoip-db"></a>`MW_GEOIP_DB` | readOnly | path |  | boot | local country database file; when set it overrides the console-managed one | needed before the database opens or to reach the console |
| <a id="mw-geoip-dir"></a>`MW_GEOIP_DIR` | readOnly | path | geoip/ next to a SQLite database | boot | directory for the console-managed country database | needed before the database opens or to reach the console |
| <a id="mw-geoip-seed"></a>`MW_GEOIP_SEED` | readOnly | path |  | boot | country database installed when the data directory has none | needed before the database opens or to reach the console |

## Admin console bootstrap

| Name | Class | Value | Default | Precedence | What | Set in / reason |
|---|---|---|---|---|---|---|
| <a id="mw-admin-enabled"></a>`MW_ADMIN_ENABLED` | readOnly | plain | true | boot | admin console on or off | needed before the database opens or to reach the console |
| <a id="mw-admin-user"></a>`MW_ADMIN_USER` | readOnly | plain |  | boot | environment admin user name (break-glass) | needed before the database opens or to reach the console |
| <a id="mw-admin-password"></a>`MW_ADMIN_PASSWORD` | readOnly | secret |  | boot | environment admin password (break-glass) | needed before the database opens or to reach the console |
| <a id="mw-admin-path"></a>`MW_ADMIN_PATH` | readOnly | plain | /admin | boot | console and admin API path; unset, the stored path (generated on a new install, /admin kept on an upgrade) | needed before the database opens or to reach the console |
| <a id="mw-admin-path-rotation-hours"></a>`MW_ADMIN_PATH_ROTATION_HOURS` | readOnly | integer | 0 | boot | rotate the database-managed console URL on the first startup after a configured interval of 1–8,760 hours | off when unset, zero, or pinned by `MW_ADMIN_PATH` |
| <a id="mw-admin-session-cookie"></a>`MW_ADMIN_SESSION_COOKIE` | readOnly | plain | mw_admin_session | boot | admin session cookie name | needed before the database opens or to reach the console |
| <a id="mw-admin-env-login"></a>`MW_ADMIN_ENV_LOGIN` | readOnly | plain | on | boot | whether the environment admin may sign in (off turns it off) | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-admin-min-tls"></a>`MW_ADMIN_MIN_TLS` | ui | plain |  | pin | pins the stored admin TLS floor | Admin → Security policy |
| <a id="mw-admin-require-2fa"></a>`MW_ADMIN_REQUIRE_2FA` | ui | plain |  | pin | pins the admin two-factor requirement | Admin → Security policy |
| <a id="mw-admin-port"></a>`MW_ADMIN_PORT` | refused | plain |  | boot | refused at start (see the reason) | the admin panel is served on the main listener; there is no separate admin port |
| <a id="mw-admin-log-level"></a>`MW_ADMIN_LOG_LEVEL` | refused | plain |  | boot | refused at start (see the reason) | the log filter is set with MW_LOG at start |
| <a id="mw-admin-otlp-dsn"></a>`MW_ADMIN_OTLP_DSN` | refused | plain |  | boot | refused at start (see the reason) | the OTLP collector is set with MW_OTLP_ENDPOINT at start |
| <a id="mw-admin-metrics"></a>`MW_ADMIN_METRICS` | refused | plain |  | boot | refused at start (see the reason) | /metrics is served when MW_METRICS_TOKEN is set at start |
| <a id="mw-admin-theme"></a>`MW_ADMIN_THEME` | refused | plain |  | boot | refused at start (see the reason) | no deployment-default theme is read from the environment |
| <a id="mw-admin-brand"></a>`MW_ADMIN_BRAND` | refused | plain |  | boot | refused at start (see the reason) | no brand name is read from the environment |
| <a id="mw-admin-accent"></a>`MW_ADMIN_ACCENT` | refused | plain |  | boot | refused at start (see the reason) | no accent colour is read from the environment |

## Sign-in, identity providers and sessions

| Name | Class | Value | Default | Precedence | What | Set in / reason |
|---|---|---|---|---|---|---|
| <a id="mw-header-auth"></a>`MW_HEADER_AUTH` | readOnly | plain | false | boot | trust an identity header from listed addresses | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-header-auth-header"></a>`MW_HEADER_AUTH_HEADER` | readOnly | plain |  | boot | the identity header name | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-header-auth-password"></a>`MW_HEADER_AUTH_PASSWORD` | readOnly | secret |  | boot | service password for header-authenticated mail access | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-header-auth-jmap-url"></a>`MW_HEADER_AUTH_JMAP_URL` | readOnly | url |  | boot | JMAP upstream for header-authenticated sessions | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-header-auth-trusted-ips"></a>`MW_HEADER_AUTH_TRUSTED_IPS` | readOnly | plain |  | boot | addresses allowed to send the identity header | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-directory-bind-dn"></a>`MW_DIRECTORY_BIND_DN` | ui | plain |  | pin | directory (GAL/LDAP) service bind DN | Admin → Integrations → Directory |
| <a id="mw-directory-bind-pw"></a>`MW_DIRECTORY_BIND_PW` | ui | secret |  | pin | directory (GAL/LDAP) service bind password | Admin → Integrations → Directory |
| <a id="mw-webauthn-origin"></a>`MW_WEBAUTHN_ORIGIN` | readOnly | url | derived from the public URL | boot | WebAuthn relying-party origin | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-webauthn-rp-id"></a>`MW_WEBAUTHN_RP_ID` | readOnly | plain | derived from the public URL | boot | WebAuthn relying-party id | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-session-idle-secs"></a>`MW_SESSION_IDLE_SECS` | ui | plain | 604800 | boot | mailbox session idle limit (upper bound for the stored policy) | Admin → Sessions |
| <a id="mw-session-absolute-secs"></a>`MW_SESSION_ABSOLUTE_SECS` | ui | plain | 0 | boot | optional mailbox absolute limit; 0 leaves the stored policy in control | Admin → Sessions |

## Integrations

| Name | Class | Value | Default | Precedence | What | Set in / reason |
|---|---|---|---|---|---|---|
| <a id="mw-bridge-oauth-client-id"></a>`MW_BRIDGE_OAUTH_CLIENT_ID` | readOnly | plain |  | boot | legacy bridge OAuth client id; MW_BRIDGE_OAUTH_CLIENT_SECRET is used only for a bridge account whose client id equals it | needed before the database opens or to reach the console |
| <a id="mw-bridge-oauth-client-secrets"></a>`MW_BRIDGE_OAUTH_CLIENT_SECRETS` | readOnly | secret |  | boot | JSON object mapping bridge OAuth client ids to client secrets (at most 64 KiB); checked before the per-provider and legacy pairs | needed before the database opens or to reach the console |
| <a id="mw-graph-oauth-client-id"></a>`MW_GRAPH_OAUTH_CLIENT_ID` | readOnly | plain |  | boot | Microsoft bridge OAuth client id; MW_GRAPH_OAUTH_CLIENT_SECRET is used only for a Microsoft bridge account whose client id equals it | needed before the database opens or to reach the console |
| <a id="mw-graph-oauth-client-secret"></a>`MW_GRAPH_OAUTH_CLIENT_SECRET` | readOnly | secret |  | boot | Microsoft bridge OAuth client secret | needed before the database opens or to reach the console |
| <a id="mw-gmail-oauth-client-id"></a>`MW_GMAIL_OAUTH_CLIENT_ID` | readOnly | plain |  | boot | Google bridge OAuth client id; MW_GMAIL_OAUTH_CLIENT_SECRET is used only for a Google bridge account whose client id equals it | needed before the database opens or to reach the console |
| <a id="mw-gmail-oauth-client-secret"></a>`MW_GMAIL_OAUTH_CLIENT_SECRET` | readOnly | secret |  | boot | Google bridge OAuth client secret | needed before the database opens or to reach the console |
| <a id="mw-passwd-backend"></a>`MW_PASSWD_BACKEND` | ui | plain |  | pin | password-change backend; when set the environment integration is in force | Admin → Integrations → Password change |
| <a id="mw-passwd-ldap-url"></a>`MW_PASSWD_LDAP_URL` | ui | url |  | pin | LDAP password-modify server | Admin → Integrations → Password change |
| <a id="mw-passwd-ldap-starttls"></a>`MW_PASSWD_LDAP_STARTTLS` | ui | plain |  | pin | LDAP password-modify STARTTLS | Admin → Integrations → Password change |
| <a id="mw-passwd-ldap-bind-dn"></a>`MW_PASSWD_LDAP_BIND_DN` | ui | plain |  | pin | LDAP password-modify bind DN | Admin → Integrations → Password change |
| <a id="mw-passwd-ldap-bind-pw"></a>`MW_PASSWD_LDAP_BIND_PW` | ui | secret |  | pin | LDAP password-modify bind password | Admin → Integrations → Password change |
| <a id="mw-passwd-dovecot-url"></a>`MW_PASSWD_DOVECOT_URL` | ui | url |  | pin | doveadm HTTP API | Admin → Integrations → Password change |
| <a id="mw-passwd-dovecot-api-key"></a>`MW_PASSWD_DOVECOT_API_KEY` | ui | secret |  | pin | doveadm HTTP API key | Admin → Integrations → Password change |
| <a id="mw-passwd-dovecot-command"></a>`MW_PASSWD_DOVECOT_COMMAND` | ui | plain | pw | pin | doveadm API command name sent in the request | Admin → Integrations → Password change |
| <a id="mw-passwd-poppassd-host"></a>`MW_PASSWD_POPPASSD_HOST` | ui | plain |  | pin | poppassd host | Admin → Integrations → Password change |
| <a id="mw-passwd-poppassd-port"></a>`MW_PASSWD_POPPASSD_PORT` | ui | plain | 106 | pin | poppassd port | Admin → Integrations → Password change |
| <a id="mw-passwd-webhook-url"></a>`MW_PASSWD_WEBHOOK_URL` | ui | url |  | pin | password-change webhook | Admin → Integrations → Password change |
| <a id="mw-passwd-webhook-secret"></a>`MW_PASSWD_WEBHOOK_SECRET` | ui | secret |  | pin | password-change webhook signing secret | Admin → Integrations → Password change |
| <a id="mw-nextcloud-url"></a>`MW_NEXTCLOUD_URL` | readOnly | url |  |  | deprecated shared Nextcloud URL; ignored by account-owned file operations | Admin → Nextcloud; User settings → Nextcloud; a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-nextcloud-user"></a>`MW_NEXTCLOUD_USER` | readOnly | plain |  |  | deprecated shared Nextcloud user; ignored, each mailbox must verify its own link | Admin → Nextcloud; User settings → Nextcloud; a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-nextcloud-app-password"></a>`MW_NEXTCLOUD_APP_PASSWORD` | readOnly | secret |  |  | deprecated shared Nextcloud password; ignored, never grants mailbox access | Admin → Nextcloud; User settings → Nextcloud; a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-bridge-oauth-client-secret"></a>`MW_BRIDGE_OAUTH_CLIENT_SECRET` | ui | secret |  | pin | bridge OAuth client secret | Admin → OAuth providers |
| <a id="mw-dcr-initial-access-token"></a>`MW_DCR_INITIAL_ACCESS_TOKEN` | ui | secret |  | pin | OAuth dynamic client registration initial access token | Admin → Integrations → Client registration |
| <a id="mw-webhook-inbound-secret"></a>`MW_WEBHOOK_INBOUND_SECRET` | ui | secret |  | pin | inbound webhook HMAC secret | Admin → Integrations → Inbound webhooks |
| <a id="mw-ui-plugin-trust-keys"></a>`MW_UI_PLUGIN_TRUST_KEYS` | readOnly | plain |  | boot | public keys UI plugin signatures are checked against | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-assist-local-programs"></a>`MW_ASSIST_LOCAL_PROGRAMS` | readOnly | plain |  | boot | programs a local AI adapter may run on the host | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-mcp-resource"></a>`MW_MCP_RESOURCE` | readOnly | url | derived from the public origin | boot | MCP OAuth resource identifier; changing it invalidates issued tokens | a wrong value leaves state in clients that cannot be undone |
| <a id="mw-egress-probe-url"></a>`MW_EGRESS_PROBE_URL` | readOnly | url | https://example.com/ | boot | the URL an egress route test fetches; environment only, so a settings.write session cannot point it at an internal address | a root of trust, or a protection a stolen admin session could switch off |

## Mail, upstreams and content

| Name | Class | Value | Default | Precedence | What | Set in / reason |
|---|---|---|---|---|---|---|
| <a id="mw-upstream-connect-timeout-secs"></a>`MW_UPSTREAM_CONNECT_TIMEOUT_SECS` | readOnly | plain | 15 | boot | seconds an IMAP or POP3 TCP connect may take, 1 to 120; another value is reported and the default used | needed before the database opens or to reach the console |
| <a id="mw-upstream-greeting-timeout-secs"></a>`MW_UPSTREAM_GREETING_TIMEOUT_SECS` | readOnly | plain | 15 | boot | seconds an IMAP or POP3 server has for the TLS handshake and its greeting, 1 to 120; another value is reported and the default used | needed before the database opens or to reach the console |
| <a id="mw-upstream-max-message-mib"></a>`MW_UPSTREAM_MAX_MESSAGE_MIB` | readOnly | plain | 64 | boot | largest message (and largest single response) accepted from an IMAP or POP3 server, in MiB, 1 to 1024; the sync does not download a larger message and reports it in the Health panel; another value is reported and the default used | needed before the database opens or to reach the console |
| <a id="mw-upstream-read-timeout-secs"></a>`MW_UPSTREAM_READ_TIMEOUT_SECS` | readOnly | plain | 60 | boot | seconds an IMAP or POP3 server has to answer a command, extended by one second per 16 KiB received (so a large download is not cut off), 5 to 600; IMAP IDLE waits are not bounded by it; another value is reported and the default used | needed before the database opens or to reach the console |
| <a id="mw-jmap-upstreams"></a>`MW_JMAP_UPSTREAMS` | ui | url |  | fallback | allowed JMAP proxy origins (seeds the default upstream) | Admin → Domains → Upstreams |
| <a id="mw-smtp-host"></a>`MW_SMTP_HOST` | ui | plain | the IMAP host | fallback | engine submission host when a domain has no SMTP upstream | Admin → Domains → Upstreams |
| <a id="mw-smtp-port"></a>`MW_SMTP_PORT` | ui | plain | 587 | fallback | engine submission port | Admin → Domains → Upstreams |
| <a id="mw-smtp-security"></a>`MW_SMTP_SECURITY` | ui | plain | starttls | fallback | engine submission security | Admin → Domains → Upstreams |
| <a id="mw-smtp-policy-doh-url"></a>`MW_SMTP_POLICY_DOH_URL` | readOnly | url | https://cloudflare-dns.com/dns-query | boot | DNS wire resolver for enabled SMTP transport policies; DNSSEC validates locally through the dns_auth route | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-engine-tls"></a>`MW_ENGINE_TLS` | readOnly | plain |  | boot | forces the engine's TLS mode (test override; the dashboard warns while it is set) | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-autoconfig-allow-private"></a>`MW_AUTOCONFIG_ALLOW_PRIVATE` | readOnly | plain | false | boot | allow private addresses in autoconfig lookups | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-allowed-froms"></a>`MW_ALLOWED_FROMS` | ui | plain |  | boot | deployment-wide sender list for transports without mailbox-scoped submission authority | [Sending identities](../deploy/sending-identities.md) |
| <a id="mw-dlp-rules"></a>`MW_DLP_RULES` | ui | plain |  | boot | outbound DLP rules from the environment (applied beside the stored rules) | Admin → Security policy |
| <a id="mw-watermark"></a>`MW_WATERMARK` | readOnly | plain |  | boot | watermark switch returned by GET /api/security/watermark (1 or true); the web app does not draw a watermark | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-watermark-opacity"></a>`MW_WATERMARK_OPACITY` | readOnly | plain | 0.08 | boot | watermark opacity returned by GET /api/security/watermark | a CLI, build or test input, or a protocol or safety constant |

## Logs, traces and metrics

| Name | Class | Value | Default | Precedence | What | Set in / reason |
|---|---|---|---|---|---|---|
| <a id="mw-log"></a>`MW_LOG` | readOnly | plain | info | boot | log filter at start (the live level is set in the console) | needed before the database opens or to reach the console |
| <a id="mw-otlp-endpoint"></a>`MW_OTLP_ENDPOINT` | readOnly | url |  | boot | OTLP trace collector | needed before the database opens or to reach the console |
| <a id="mw-error-forward-url"></a>`MW_ERROR_FORWARD_URL` | readOnly | url |  | boot | where scrubbed browser error reports are also sent; environment only, so a settings.write session cannot redirect them | a root of trust, or a protection a stolen admin session could switch off |
| <a id="mw-otel-service"></a>`MW_OTEL_SERVICE` | readOnly | plain | mailwoman | boot | OpenTelemetry service name | needed before the database opens or to reach the console |
| <a id="mw-metrics-token"></a>`MW_METRICS_TOKEN` | ui | secret |  | pin | bearer token for /metrics | Admin → Observability |
| <a id="mw-sentry-dsn"></a>`MW_SENTRY_DSN` | readOnly | secret |  | boot | Sentry error export | needed before the database opens or to reach the console |
| <a id="rust-log"></a>`RUST_LOG` | readOnly | plain |  | boot | log filter; wins over MW_LOG | needed before the database opens or to reach the console |

## Built-in constants

| Name | Class | Value | Default | Precedence | What | Set in / reason |
|---|---|---|---|---|---|---|
| <a id="const-refresh-every"></a>`const:REFRESH_EVERY` | readOnly | plain | 30 s |  | how often each process re-reads admin changes | a CLI, build or test input, or a protocol or safety constant |
| <a id="const-boot-register-concurrency"></a>`const:BOOT_REGISTER_CONCURRENCY` | readOnly | plain | 4 |  | engine accounts registered in parallel at start | a CLI, build or test input, or a protocol or safety constant |
| <a id="const-boot-register-timeout"></a>`const:BOOT_REGISTER_TIMEOUT` | readOnly | plain | 600 s |  | time limit for registering engine accounts at start | a CLI, build or test input, or a protocol or safety constant |
| <a id="const-materialize-back-days"></a>`const:MATERIALIZE_BACK_DAYS` | readOnly | plain | 2 years |  | recurring events expanded into the past | a CLI, build or test input, or a protocol or safety constant |
| <a id="const-materialize-fwd-days"></a>`const:MATERIALIZE_FWD_DAYS` | readOnly | plain | 5 years |  | recurring events expanded into the future | a CLI, build or test input, or a protocol or safety constant |
| <a id="const-rerank-top-n"></a>`const:RERANK_TOP_N` | readOnly | plain | built-in |  | semantic search rerank depth | a CLI, build or test input, or a protocol or safety constant |
| <a id="const-rest-default-limit"></a>`const:REST_DEFAULT_LIMIT` | readOnly | plain | 50 |  | REST API page size | a CLI, build or test input, or a protocol or safety constant |
| <a id="const-rest-max-limit"></a>`const:REST_MAX_LIMIT` | readOnly | plain | 200 |  | REST API largest page | a CLI, build or test input, or a protocol or safety constant |
| <a id="const-plugin-max-memory-mb"></a>`const:PLUGIN_MAX_MEMORY_MB` | readOnly | plain | 1024 |  | ceiling for a plugin's memory limit | a CLI, build or test input, or a protocol or safety constant |
| <a id="const-plugin-max-deadline-ms"></a>`const:PLUGIN_MAX_DEADLINE_MS` | readOnly | plain | 120000 |  | ceiling for a plugin's time limit | a CLI, build or test input, or a protocol or safety constant |
| <a id="const-open-tracking-limits"></a>`const:OPEN_TRACKING_LIMITS` | readOnly | plain | built-in |  | open-tracking abuse ceilings | a CLI, build or test input, or a protocol or safety constant |
| <a id="const-push-wake-ttl"></a>`const:PUSH_WAKE_TTL` | readOnly | plain | built-in |  | push wake time to live | a CLI, build or test input, or a protocol or safety constant |
| <a id="const-realtime-heartbeat"></a>`const:REALTIME_HEARTBEAT` | readOnly | plain | built-in |  | event stream heartbeat | a CLI, build or test input, or a protocol or safety constant |
| <a id="const-discover-limits"></a>`const:DISCOVER_LIMITS` | readOnly | plain | built-in |  | discovery route limits (the route answers 410) | a CLI, build or test input, or a protocol or safety constant |
| <a id="const-default-max-query-changes"></a>`const:DEFAULT_MAX_QUERY_CHANGES` | readOnly | plain | 500 |  | JMAP queryChanges limit | a CLI, build or test input, or a protocol or safety constant |
| <a id="const-max-appearance-bytes"></a>`const:MAX_APPEARANCE_BYTES` | readOnly | plain | 8 KiB |  | largest stored appearance record | a CLI, build or test input, or a protocol or safety constant |
| <a id="const-sso-pending-ttl"></a>`const:SSO_PENDING_TTL` | readOnly | plain | 600 s |  | single sign-on round-trip life | a CLI, build or test input, or a protocol or safety constant |

## Stored settings keys, tables, CLI actions and files

| Name | Class | Value | Default | Precedence | What | Set in / reason |
|---|---|---|---|---|---|---|
| <a id="const-max-upload-bytes"></a>`const:MAX_UPLOAD_BYTES` | ui | plain |  |  | largest attachment upload (the limit.* keys set it per user) | Admin → Limits |
| <a id="const-image-proxy-limits"></a>`const:IMAGE_PROXY_LIMITS` | ui | plain |  |  | remote-content cache and rate limits | Admin → Privacy → Remote content |
| <a id="const-totp-issuer"></a>`const:TOTP_ISSUER` | ui | plain |  |  | issuer label in authenticator apps (the product name) | Admin → Branding |
| <a id="key-v6-admin-security-policy"></a>`key:v6:admin:security_policy` | ui | plain |  |  | security policy record | Admin → Security policy |
| <a id="key-v6-admin-observability"></a>`key:v6:admin:observability` | ui | plain |  |  | metrics toggle and live log level | Admin → Observability |
| <a id="key-v6-admin-bans"></a>`key:v6:admin:bans` | ui | plain |  |  | IP bans written by the admin API, the CLI and failed admin sign-ins | Admin → Access |
| <a id="key-v6-admin-flags"></a>`key:v6:admin:flags` | ui | plain |  |  | per-account flags (disabled, features) | Admin → Users |
| <a id="key-appearance"></a>`key:appearance` | ui | plain |  |  | a user's appearance record | Settings → Appearance; Admin → Settings |
| <a id="key-mdn-policy"></a>`key:mdn_policy` | ui | plain |  |  | a user's read-receipt policy | Settings → Mail; Admin → Settings |
| <a id="key-push.quiet-hours"></a>`key:push.quiet_hours` | ui | plain |  |  | old quiet-hours key, read once as the fallback of push.quietHours | Admin → Notifications |
| <a id="table-domains"></a>`table:domains` | ui | plain |  |  | domains, upstreams and allow/block lists | Admin → Domains |
| <a id="table-quotas"></a>`table:quotas` | ui | plain |  |  | per-user quotas | Admin → Users |
| <a id="table-admin-users"></a>`table:admin_users` | ui | plain |  |  | admin accounts | Admin → Admins |
| <a id="table-twofa-policy"></a>`table:twofa_policy` | ui | plain |  |  | two-factor policy | Admin → Two-factor |
| <a id="table-assist-config"></a>`table:assist_config` | ui | plain |  |  | AI assistant configuration | Admin → AI assistant |
| <a id="table-sso-config"></a>`table:sso_config` | ui | plain |  |  | single sign-on providers | Admin → Single sign-on |
| <a id="table-egress-proxy"></a>`table:egress_proxy` | ui | plain |  |  | outbound proxies | Admin → Outbound |
| <a id="table-plugins"></a>`table:plugins` | ui | plain |  |  | server plugins and their limits | Admin → Plugins |
| <a id="table-ui-plugins"></a>`table:ui_plugins` | ui | plain |  |  | UI plugins | Admin → UI plugins |
| <a id="table-oauth-dcr"></a>`table:oauth_dcr` | ui | plain |  |  | dynamically registered OAuth clients | Admin → OAuth clients |
| <a id="table-webhooks"></a>`table:webhooks` | ui | plain |  |  | outbound webhooks | Admin → Integrations |
| <a id="table-api-keys"></a>`table:api_keys` | ui | plain |  |  | API keys | Admin → Integrations |
| <a id="table-cache-scope"></a>`table:cache_scope` | ui | plain |  |  | cache layers and lifetimes per data class | Admin → Cache scope |
| <a id="table-directory-config"></a>`table:directory_config` | ui | plain |  |  | directory (LDAP/GAL) endpoints | Admin → Integrations → Directory |
| <a id="table-push-config"></a>`table:push_config` | ui | plain |  |  | VAPID key pair | Admin → Notifications |
| <a id="table-integration-config"></a>`table:integration_config` | ui | plain |  |  | password change, Nextcloud, client registration and inbound webhook integrations | Admin → Integrations |
| <a id="cli-admin"></a>`cli:admin` | ui | plain |  |  | mailwoman admin … (every console write keeps CLI parity where it exists) | mailwoman admin |
| <a id="cli-plugin"></a>`cli:plugin` | ui | plain |  |  | mailwoman plugin list\|approve | Admin → Plugins |
| <a id="cli-maintenance-rethread"></a>`cli:maintenance rethread` | ui | plain |  |  | re-thread mailboxes | Admin → Maintenance |
| <a id="cli-doctor"></a>`cli:doctor` | ui | plain |  |  | cache and sandbox posture | Admin → Diagnostics |
| <a id="cli-maintenance-gc-uploads"></a>`cli:maintenance gc-uploads` | ui | plain |  |  | remove unreferenced uploads | Admin → Scheduled tasks |
| <a id="cli-maintenance-vacuum"></a>`cli:maintenance vacuum` | ui | plain |  |  | compact the database | Admin → Scheduled tasks |
| <a id="cli-fonts-pull"></a>`cli:fonts pull` | readOnly | plain |  |  | a build step that writes the self-hosted font files into the web build | a CLI, build or test input, or a protocol or safety constant |
| <a id="cli-healthcheck"></a>`cli:healthcheck` | readOnly | plain |  |  | container health probe | a CLI, build or test input, or a protocol or safety constant |
| <a id="cli-migrate-store"></a>`cli:migrate-store` | readOnly | plain |  |  | offline copy between SQLite and PostgreSQL (server stopped) | a CLI, build or test input, or a protocol or safety constant |
| <a id="cli-mcp-stdio"></a>`cli:mcp-stdio` | readOnly | plain |  |  | MCP client proxy | a CLI, build or test input, or a protocol or safety constant |
| <a id="cli-password"></a>`cli:password` | readOnly | plain |  |  | change one account's password from the CLI | a CLI, build or test input, or a protocol or safety constant |
| <a id="file-admin.toml"></a>`file:admin.toml` | readOnly | plain |  |  | AdminConfig TOML; nothing loads it (the configuration export is the file form) | a CLI, build or test input, or a protocol or safety constant |
| <a id="file-server.json"></a>`file:server.json` | readOnly | plain |  |  | desktop provisioning file, written by the OS administrator | a CLI, build or test input, or a protocol or safety constant |

## CLI inputs

| Name | Class | Value | Default | Precedence | What | Set in / reason |
|---|---|---|---|---|---|---|
| <a id="mw-account-id"></a>`MW_ACCOUNT_ID` | cliOnly | plain |  |  | account whose password the CLI changes | mailwoman password; a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-old-password"></a>`MW_OLD_PASSWORD` | cliOnly | secret |  |  | current password for the CLI change | mailwoman password; a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-new-password"></a>`MW_NEW_PASSWORD` | cliOnly | secret |  |  | new password for the CLI change | mailwoman password; a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-migrate-from"></a>`MW_MIGRATE_FROM` | cliOnly | dsn |  |  | source store of an offline copy | mailwoman migrate-store; a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-migrate-to"></a>`MW_MIGRATE_TO` | cliOnly | dsn |  |  | target store of an offline copy | mailwoman migrate-store; a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-mcp-server"></a>`MW_MCP_SERVER` | cliOnly | url |  |  | server the MCP client proxy talks to | mailwoman mcp-stdio; a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-mcp-token"></a>`MW_MCP_TOKEN` | cliOnly | secret |  |  | token of the MCP client proxy | mailwoman mcp-stdio; a CLI, build or test input, or a protocol or safety constant |

## Build inputs

| Name | Class | Value | Default | Precedence | What | Set in / reason |
|---|---|---|---|---|---|---|
| <a id="mw-build-revision"></a>`MW_BUILD_REVISION` | build | plain |  |  | immutable 40-character source commit; required for builds without Git metadata | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-build-release-tag"></a>`MW_BUILD_RELEASE_TAG` | build | plain |  |  | explicit source release tag, or undeclared when unavailable in an archive | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-build-sha"></a>`MW_BUILD_SHA` | build | plain |  |  | legacy full-commit alias of MW_BUILD_REVISION; conflicting provenance is refused | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-product-support-until"></a>`MW_PRODUCT_SUPPORT_UNTIL` | build | plain |  |  | explicit YYYY-MM-DD product support end; absent means not declared | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-shell-server-url"></a>`MW_SHELL_SERVER_URL` | build | url |  |  | server URL baked into a shell build | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-shell-product-name"></a>`MW_SHELL_PRODUCT_NAME` | build | plain |  |  | product name of a shell build | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-shell-identifier"></a>`MW_SHELL_IDENTIFIER` | build | plain |  |  | bundle identifier of a shell build | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-shell-updater-url"></a>`MW_SHELL_UPDATER_URL` | build | url |  |  | desktop update feed of a shell build | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-shell-updater-pubkey"></a>`MW_SHELL_UPDATER_PUBKEY` | build | secret |  |  | desktop update signing public key of a shell build | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-i18n-pseudo"></a>`MW_I18N_PSEUDO` | build | plain |  |  | build the web client with the pseudo-locale | a CLI, build or test input, or a protocol or safety constant |

## Deployment tooling

| Name | Class | Value | Default | Precedence | What | Set in / reason |
|---|---|---|---|---|---|---|
| <a id="mw-image-digest"></a>`MW_IMAGE_DIGEST` | deploy | plain |  |  | image digest deploy.sh writes into the app environment | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-caddyfile"></a>`MW_CADDYFILE` | deploy | plain |  |  | Caddyfile deploy.sh passes to the proxy container | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-acme-ca-root"></a>`MW_ACME_CA_ROOT` | deploy | plain |  |  | private ACME CA root deploy.sh passes to the proxy container | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-proxy-app-image"></a>`MW_PROXY_APP_IMAGE` | deploy | plain |  |  | app image of the proxy-conformance compose file | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-proxy-mock-image"></a>`MW_PROXY_MOCK_IMAGE` | deploy | plain |  |  | mock image of the proxy-conformance compose file | a CLI, build or test input, or a protocol or safety constant |

## Test inputs and markers

| Name | Class | Value | Default | Precedence | What | Set in / reason |
|---|---|---|---|---|---|---|
| <a id="mw-test-build-target"></a>`MW_TEST_BUILD_TARGET` | testOnly | plain |  |  | exact compiler target for a cross-target core unit fixture | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-test-pg"></a>`MW_TEST_PG` | testOnly | dsn |  |  | PostgreSQL for the store tests | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-test-redis"></a>`MW_TEST_REDIS` | testOnly | plain |  |  | run the Redis tests | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-test-redis-url"></a>`MW_TEST_REDIS_URL` | testOnly | url |  |  | Redis for the cache tests | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-test-skip-log"></a>`MW_TEST_SKIP_LOG` | testOnly | plain |  |  | quiet test logging | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-require-live"></a>`MW_REQUIRE_LIVE` | testOnly | plain |  |  | fail instead of skipping when a live test service is missing | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-e14-pg-dsn"></a>`MW_E14_PG_DSN` | testOnly | secret |  |  | PostgreSQL for the e14 tests | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-mock-port"></a>`MW_MOCK_PORT` | testOnly | plain |  |  | port of the mock mail server | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-mock-user"></a>`MW_MOCK_USER` | testOnly | plain |  |  | user name the mock JMAP server accepts | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-bg-test-pg"></a>`MW_BG_TEST_PG` | testOnly | dsn |  |  | PostgreSQL for the mw-store background-maintenance tests | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-store-operation-bench"></a>`MW_STORE_OPERATION_BENCH` | testOnly | plain |  |  | 1 runs the ignored SQLCipher store operation benchmark | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-mock-pass"></a>`MW_MOCK_PASS` | testOnly | secret |  |  | password the mock JMAP server accepts | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-mock-name"></a>`MW_MOCK_NAME` | testOnly | plain |  |  | display name the mock JMAP server reports | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-fixture-request-profile"></a>`MW_FIXTURE_REQUEST_PROFILE` | testOnly | plain |  |  | 1 records per-request phase timings in load fixtures; read once at start | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-native-load-request-inputs-mode"></a>`MW_NATIVE_LOAD_REQUEST_INPUTS_MODE` | testOnly | plain |  |  | request-input mode of the native load fixture | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-native-load-ordinary-auth-mode"></a>`MW_NATIVE_LOAD_ORDINARY_AUTH_MODE` | testOnly | plain |  |  | retired load-fixture variable; set, it stops the fixture with an error naming its replacement | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-e2e-admin-path"></a>`MW_E2E_ADMIN_PATH` | testOnly | plain |  |  | console path the e2e suites use | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-imap-live-host"></a>`MW_IMAP_LIVE_HOST` | testOnly | plain |  |  | live IMAP test server | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-pop3-live-host"></a>`MW_POP3_LIVE_HOST` | testOnly | plain |  |  | live POP3 test server | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-sso-live"></a>`MW_SSO_LIVE` | testOnly | plain |  |  | run the live single sign-on tests | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-t14-live"></a>`MW_T14_LIVE` | testOnly | plain |  |  | run the t14 live tests | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-t14-tls-live"></a>`MW_T14_TLS_LIVE` | testOnly | plain |  |  | run the t14 TLS live tests | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-t20-proxy"></a>`MW_T20_PROXY` | testOnly | plain |  |  | t20 forwarding test proxy | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-t20-proxy-base"></a>`MW_T20_PROXY_BASE` | testOnly | plain |  |  | t20 forwarding test base path | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-t20-proxy-kind"></a>`MW_T20_PROXY_KIND` | testOnly | plain |  |  | t20 forwarding test proxy kind | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-t22-squid"></a>`MW_T22_SQUID` | testOnly | plain |  |  | t22 egress test proxy | a CLI, build or test input, or a protocol or safety constant |
| <a id="mw-actions"></a>`MW_ACTIONS` | marker | plain |  |  | a marker in the AI assistant's tool prompt, not a variable | a CLI, build or test input, or a protocol or safety constant |

## Settings registry keys

Set under **Settings** in the console or through
the routes under `/settings`. Each key's details are in [settings.md](settings.md).

| Key | Category | Scopes | Default | Value | Environment | Hot | Read by |
|---|---|---|---|---|---|---|---|
| <a id="mail.reader.unsafehtmlmode"></a>`mail.reader.unsafeHtmlMode` | mail | global+domain+user | "sanitized" | plain |  | yes | Handling of message HTML detected as unsafe |
| <a id="reader.attachmentsdensity"></a>`reader.attachmentsDensity` | reader | global+domain+user | "compact" | plain |  | yes | Reader attachment layout: compact strip, larger previews, or responsive compact list |
| <a id="reader.attachmentactionstyle"></a>`reader.attachmentActionStyle` | reader | global+domain+user | "icons" | plain |  | yes | Presentation of download and file-details actions beside an attachment preview title |
| <a id="reader.attachmentthumbnails"></a>`reader.attachmentThumbnails` | reader | global+domain+user | false | plain |  | yes | Opt in to fetching image attachment thumbnails; no thumbnail bytes are fetched by default |
| <a id="mail.composewindow"></a>`mail.composeWindow` | mail | global+domain+user | "tab" | plain |  | yes | Preferred composer location |
| <a id="mail.replycopytooriginal"></a>`mail.replyCopyToOriginal` | mail | global+domain+user | false | plain |  | yes | Offer original folder for reply copies |
| <a id="mail.signatureposition"></a>`mail.signaturePosition` | mail | global+domain+user | "above-quote" | plain |  | yes | Default signature placement: after your text before quoted content, or at the end of the entire message |
| <a id="mail.forwardmode"></a>`mail.forwardMode` | mail | global+domain+user | "inline" | plain |  | yes | Preferred forwarding format |
| <a id="mail.allowsend"></a>`mail.allowSend` | mail | global+domain+user | true | plain |  | yes | Allow sending messages; drafts can still be saved |
| <a id="mail.allowreply"></a>`mail.allowReply` | mail | global+domain+user | true | plain |  | yes | Allow reply and reply all |
| <a id="mail.allowforward"></a>`mail.allowForward` | mail | global+domain+user | true | plain |  | yes | Allow forwarding messages |
| <a id="mail.allowdownload"></a>`mail.allowDownload` | mail | global+domain+user | true | plain |  | yes | Allow downloading messages and attachments |
| <a id="mail.allowprint"></a>`mail.allowPrint` | mail | global+domain+user | true | plain |  | yes | Allow printing messages |
| <a id="mail.showspam"></a>`mail.showSpam` | mail | global+domain+user | true | plain |  | yes | Show the Spam folder and messages marked as spam |
| <a id="mail.showauthstatus"></a>`mail.showAuthStatus` | mail | global+domain+user | true | plain |  | yes | Show SPF, DKIM and DMARC results in the reader |
| <a id="mail.closeondelete"></a>`mail.closeOnDelete` | mail | global+domain+user | true | plain |  | yes | Close the open message when it is deleted |
| <a id="mail.cache.persistlists"></a>`mail.cache.persistLists` | mail | global+domain+user | true | plain |  | yes | Persist encrypted message-list header records in this browser by default; body persistence remains separately opt-in |
| <a id="mail.cache.listretentionseconds"></a>`mail.cache.listRetentionSeconds` | mail | global+domain+user | 2592000 | plain |  | yes | Browser message-list header retention in seconds, from one hour to three years; default thirty days |
| <a id="mail.cache.deltaupdates"></a>`mail.cache.deltaUpdates` | mail | global+domain+user | true | plain |  | yes | Reconcile cached message lists with delta updates on reopen; fall back to a full query when necessary |
| <a id="ui.contextmenus"></a>`ui.contextMenus` | appearance | global+domain+user | [] | plain |  | yes | Sparse context menu order and visibility preferences: show:family/item or hide:family/item; current authorization still applies |
| <a id="mail.selectallmode"></a>`mail.selectAllMode` | mail | global+domain+user | "context" | plain |  | yes | Ctrl+A destination: context follows the focused or hovered mail surface; list selects messages, message selects body text, native preserves browser behavior |
| <a id="mail.selectallpreferhovered"></a>`mail.selectAllPreferHovered` | mail | global+domain+user | true | plain |  | yes | In context select-all mode, prefer the mail surface under the pointer when focus is not in an editable field |
| <a id="mail.bulkactions"></a>`mail.bulkActions` | mail | global+domain+user | ["quick:archive","quick:delete","quick:move","quick:read","quick:flag","quick:spam","quick:labels","quick:forward","quick:download","quick:download-attachments","more:properties"] | plain |  | yes | Ordered bulk selection actions using quick: or more: placement; omitted actions are hidden, all-folder presets hidden by default |
| <a id="mail.rowactions"></a>`mail.rowActions` | mail | global+domain+user | ["quick:view-draft","quick:pin","quick:snooze","quick:label","quick:flag","quick:archive","quick:delete"] | plain |  | yes | Ordered message-list quick actions: quick: or more: placement; omitted actions are hidden |
| <a id="mail.smartarchive.rules"></a>`mail.smartArchive.rules` | mail | global+domain+user | [] | plain |  | yes | Ordered explicit Smart Archive rules bound to a mailbox and storage authority; first match wins, with literal sender, domain, subject and complete body criteria |
| <a id="mail.smartarchive.enabled"></a>`mail.smartArchive.enabled` | mail | global+domain+user | false | plain |  | yes | Enable sender, domain and conversation based Smart Archive suggestions |
| <a id="mail.smartarchive.replacearchive"></a>`mail.smartArchive.replaceArchive` | mail | global+domain+user | false | plain |  | yes | Replace the main Archive action with Smart Archive; ordinary Archive remains in context menus |
| <a id="mail.smartarchive.strategy"></a>`mail.smartArchive.strategy` | mail | global+domain+user | "sender" | plain |  | yes | Default Smart Archive matching strategy |
| <a id="mail.smartarchive.multiplefolders"></a>`mail.smartArchive.multipleFolders` | mail | global+domain+user | "ask" | plain |  | yes | How Smart Archive resolves multiple matching destination folders |
| <a id="mail.smartarchive.confirmation"></a>`mail.smartArchive.confirmation` | mail | global+domain+user | "when-needed" | plain |  | yes | Smart Archive confirmation policy; required folder choices still ask |
| <a id="mail.smartarchive.fallback"></a>`mail.smartArchive.fallback` | mail | global+domain+user | "archive" | plain |  | yes | Smart Archive behavior when no matching filed messages are found |
| <a id="mail.smartarchive.historylimit"></a>`mail.smartArchive.historyLimit` | mail | global+domain+user | 1000 | plain |  | yes | Maximum history metadata records inspected per eligible Smart Archive folder; scan-limit warnings distinguish incomplete history |
| <a id="mail.smartarchive.historydays"></a>`mail.smartArchive.historyDays` | mail | global+domain+user | 0 | plain |  | yes | Smart Archive history age in days; 0 includes every date, applied independently in every eligible folder |
| <a id="mail.smartarchive.includesubdomains"></a>`mail.smartArchive.includeSubdomains` | mail | global+domain+user | false | plain |  | yes | Include subdomains when Smart Archive matches a sender domain |
| <a id="mail.smartarchive.excludedfolders"></a>`mail.smartArchive.excludedFolders` | mail | global+domain+user | ["role:inbox","role:sent","role:drafts","role:junk","role:trash"] | plain |  | yes | Folders excluded from Smart Archive suggestions: role:name or id:folder-id |
| <a id="reader.actions.smart-archive"></a>`reader.actions.smart-archive` | reader | global+domain+user | "toolbar" | plain |  | yes | Smart Archive placement while enabled and not replacing Archive |
| <a id="mail.rowactionsmode"></a>`mail.rowActionsMode` | mail | global+domain+user | "open" | plain |  | yes | How the quick actions on message list rows are shown |
| <a id="mail.showgototop"></a>`mail.showGoToTop` | mail | global+domain+user | false | plain |  | yes | Show a Go to top button in the message list |
| <a id="mail.showcreatefolderbutton"></a>`mail.showCreateFolderButton` | mail | global+domain+user | false | plain |  | yes | Show a Create folder button next to Compose |
| <a id="mail.showribboncompose"></a>`mail.showRibbonCompose` | mail | global+domain+user | false | plain |  | yes | Show Compose on the ribbon |
| <a id="mail.showribbonsidebarcompose"></a>`mail.showRibbonSidebarCompose` | mail | global+domain+user | false | plain |  | yes | Show Compose in the sidebar in ribbon layout |
| <a id="mail.showribbonsidebarcreatefolder"></a>`mail.showRibbonSidebarCreateFolder` | mail | global+domain+user | false | plain |  | yes | Show Create folder in the sidebar in ribbon layout |
| <a id="mail.showribbonsidebarlogout"></a>`mail.showRibbonSidebarLogout` | mail | global+domain+user | false | plain |  | yes | Show Log out in the sidebar in ribbon layout |
| <a id="mail.showribbonsidebarsettings"></a>`mail.showRibbonSidebarSettings` | mail | global+domain+user | false | plain |  | yes | Show Settings in the sidebar in ribbon layout |
| <a id="mail.cache.refreshonopen"></a>`mail.cache.refreshOnOpen` | mail | global+domain+user | true | plain |  | yes | Refresh cached mail in the background on opening |
| <a id="mail.cache.enabled"></a>`mail.cache.enabled` | mail | global+domain+user | true | plain |  | yes | Browser session mail cache: enabled |
| <a id="mail.cache.mailboxes"></a>`mail.cache.mailboxes` | mail | global+domain+user | true | plain |  | yes | Browser session mail cache: mailboxes |
| <a id="mail.cache.messages"></a>`mail.cache.messages` | mail | global+domain+user | true | plain |  | yes | Browser session mail cache: messages |
| <a id="mail.cache.keepindefinitely"></a>`mail.cache.keepIndefinitely` | mail | global+domain+user | false | plain |  | yes | Opt in to encrypted browser mail storage across reloads without age expiry; capacity limits and manual clearing still apply |
| <a id="mail.cache.freshseconds"></a>`mail.cache.freshSeconds` | mail | global+domain+user | 30 | plain |  | yes | Browser session mail cache: freshSeconds |
| <a id="mail.cache.maxageseconds"></a>`mail.cache.maxAgeSeconds` | mail | global+domain+user | 300 | plain |  | yes | Browser session mail cache: maxAgeSeconds |
| <a id="mail.cache.maxentries"></a>`mail.cache.maxEntries` | mail | global+domain+user | 32 | plain |  | yes | Browser session mail cache: maxEntries |
| <a id="mail.cache.maxbytes"></a>`mail.cache.maxBytes` | mail | global+domain+user | 16777216 | plain |  | yes | Browser session mail cache: maxBytes |
| <a id="mail.cache.prefetchenabled"></a>`mail.cache.prefetchEnabled` | mail | global+domain+user | true | plain |  | yes | Browser session mail cache: prefetchEnabled |
| <a id="mail.cache.hoverenabled"></a>`mail.cache.hoverEnabled` | mail | global+domain+user | true | plain |  | yes | Browser session mail cache: hoverEnabled |
| <a id="mail.cache.focusenabled"></a>`mail.cache.focusEnabled` | mail | global+domain+user | true | plain |  | yes | Browser session mail cache: focusEnabled |
| <a id="mail.cache.dwellms"></a>`mail.cache.dwellMs` | mail | global+domain+user | 200 | plain |  | yes | Browser session mail cache: dwellMs |
| <a id="mail.cache.idleenabled"></a>`mail.cache.idleEnabled` | mail | global+domain+user | true | plain |  | yes | Browser session mail cache: idleEnabled |
| <a id="mail.cache.idledelayms"></a>`mail.cache.idleDelayMs` | mail | global+domain+user | 1500 | plain |  | yes | Browser session mail cache: idleDelayMs |
| <a id="mail.cache.maxconcurrency"></a>`mail.cache.maxConcurrency` | mail | global+domain+user | 1 | plain |  | yes | Browser session mail cache: maxConcurrency |
| <a id="mail.cache.maxqueued"></a>`mail.cache.maxQueued` | mail | global+domain+user | 8 | plain |  | yes | Browser session mail cache: maxQueued |
| <a id="mail.cache.preloadheaders"></a>`mail.cache.preloadHeaders` | mail | global+domain+user | false | plain |  | yes | Preload message envelope headers with message lists |
| <a id="mail.cache.preloadmessages"></a>`mail.cache.preloadMessages` | mail | global+domain+user | true | plain |  | yes | Preload message bodies into the bounded browser cache during idle, hover and focus |
| <a id="mail.cache.excludedfolders"></a>`mail.cache.excludedFolders` | mail | global+domain+user | ["role:trash","role:junk"] | plain |  | yes | Browser session mail cache: excludedFolders |
| <a id="mail.notices.enabled"></a>`mail.notices.enabled` | mail | global+domain+user | true | plain |  | yes | Enable separate post-signature message notices |
| <a id="mail.notices.templates"></a>`mail.notices.templates` | mail | global+domain+user | [] | plain |  | yes | Notice templates and automatic applicability rules |
| <a id="mail.templates.enabled"></a>`mail.templates.enabled` | mail | global+domain+user | true | plain |  | yes | Plain-text response templates: enabled |
| <a id="mail.templates.showinsidebar"></a>`mail.templates.showInSidebar` | mail | global+domain+user | true | plain |  | yes | Show the Templates workspace in the mailbox sidebar |
| <a id="mail.templates.allowpersonal"></a>`mail.templates.allowPersonal` | mail | global+domain+admin_user | true | plain |  | yes | Plain-text response templates: allowPersonal |
| <a id="mail.templates.shared"></a>`mail.templates.shared` | mail | global+domain+admin_user | [] | plain |  | yes | Plain-text response templates: shared |
| <a id="reader.filepreviews"></a>`reader.filePreviews` | reader | global+domain+user | {"enabled":true,"convertImages":true,"maxBytes":67108864,"types":{},"imageFormats":["*"],"textExtensions":[],"tools":{}} | plain |  | yes | File preview types, size limits, image and text extensions, and toolbar, More-menu or hidden tools |
| <a id="mail.followup.presets"></a>`mail.followUp.presets` | mail | global+domain+user | [ { "id": "later", "kind": "hours", "amount": 3, "enabled": true }, { "id": "tomorrow", "kind": "tomorrow", "time": "09:00", "enabled": true }, { "id": "next-week", "kind": "next-week", "time": "09:00", "enabled": true }, { "id": "2-hours", "kind": "hours", "amount": 2, "enabled": false }, { "id": "6-hours", "kind": "hours", "amount": 6, "enabled": false }, { "id": "24-hours", "kind": "hours", "amount": 24, "enabled": false }, { "id": "3-days", "kind": "days", "amount": 3, "time": "09:00", "enabled": false }, { "id": "7-days", "kind": "days", "amount": 7, "time": "09:00", "enabled": false }, { "id": "end-week", "kind": "end-week", "time": "17:00", "enabled": false }, { "id": "end-month", "kind": "end-month", "time": "17:00", "enabled": false }, { "id": "next-month", "kind": "next-month", "time": "09:00", "enabled": false }, { "id": "next-monday", "kind": "weekday", "weekday": 1, "time": "09:00", "enabled": false }, { "id": "second-tuesday", "kind": "nth-weekday", "weekday": 2, "ordinal": 2, "time": "09:00", "enabled": false }, { "id": "next-first", "kind": "day-of-month", "day": 1, "time": "09:00", "enabled": false }, { "id": "next-year", "kind": "next-year", "time": "09:00", "enabled": false } ] | plain |  | yes | Editable follow-up presets with elapsed intervals and zoned weekday, month and year rules |
| <a id="mail.snooze.presets"></a>`mail.snooze.presets` | mail | global+domain+user | [ { "id": "later", "kind": "hours", "amount": 3, "enabled": true }, { "id": "tomorrow", "kind": "tomorrow", "time": "09:00", "enabled": true }, { "id": "next-week", "kind": "next-week", "time": "09:00", "enabled": true }, { "id": "2-hours", "kind": "hours", "amount": 2, "enabled": false }, { "id": "6-hours", "kind": "hours", "amount": 6, "enabled": false }, { "id": "24-hours", "kind": "hours", "amount": 24, "enabled": false }, { "id": "3-days", "kind": "days", "amount": 3, "time": "09:00", "enabled": false }, { "id": "7-days", "kind": "days", "amount": 7, "time": "09:00", "enabled": false }, { "id": "end-week", "kind": "end-week", "time": "17:00", "enabled": false }, { "id": "end-month", "kind": "end-month", "time": "17:00", "enabled": false }, { "id": "next-month", "kind": "next-month", "time": "09:00", "enabled": false }, { "id": "next-monday", "kind": "weekday", "weekday": 1, "time": "09:00", "enabled": false }, { "id": "second-tuesday", "kind": "nth-weekday", "weekday": 2, "ordinal": 2, "time": "09:00", "enabled": false }, { "id": "next-first", "kind": "day-of-month", "day": 1, "time": "09:00", "enabled": false }, { "id": "next-year", "kind": "next-year", "time": "09:00", "enabled": false } ] | plain |  | yes | Editable message snooze presets; custom date and time remains available |
| <a id="mail.templates.personal"></a>`mail.templates.personal` | mail | global+domain+user | [] | plain |  | yes | Plain-text response templates: personal |
| <a id="accounts.linkingenabled"></a>`accounts.linkingEnabled` | accounts | global+domain+admin_user | false | plain |  | yes | Allow verified linked mailbox accounts; global false is a hard ceiling |
| <a id="mail.attachmentwarnings"></a>`mail.attachmentWarnings` | reader | global+domain+user | true | plain |  | yes | Show a warning bar for suspicious attachment filenames and risky extensions |
| <a id="mail.attachmentwarningsrequired"></a>`mail.attachmentWarningsRequired` | reader | global+domain+admin_user | false | plain |  | yes | Require all attachment warning categories regardless of user visibility choices; download and preview policies remain authoritative |
| <a id="mail.attachmentwarningtypes"></a>`mail.attachmentWarningTypes` | reader | global+domain+user | ["executable","macro","disguisedName","typeMismatch","activeDocument"] | plain |  | yes | Attachment warning categories shown to this user unless warnings are required by administrator policy |
| <a id="views.assistant.visibility"></a>`views.assistant.visibility` | folders | global+domain+user | "visible" | plain |  | yes | Assistant sidebar visibility; capability and provider policy remain a ceiling |
| <a id="views.assistant.name"></a>`views.assistant.name` | folders | global+domain+user | "" | plain |  | yes | Custom assistant sidebar name; empty uses the translated default |
| <a id="views.assistant.showcount"></a>`views.assistant.showCount` | folders | global+domain+user | true | plain |  | yes | Show the assistant notable-item count |
| <a id="views.notifications.visibility"></a>`views.notifications.visibility` | folders | global+domain+user | "visible" | plain |  | yes | Sidebar visibility for notifications: visible, hidden, or only when notable; feature policy remains a ceiling |
| <a id="views.notifications.name"></a>`views.notifications.name` | folders | global+domain+user | "" | plain |  | yes | Custom sidebar name for notifications; empty uses the translated default |
| <a id="views.notifications.showcount"></a>`views.notifications.showCount` | folders | global+domain+user | true | plain |  | yes | Show the notable-item count beside notifications |
| <a id="views.calendar.visibility"></a>`views.calendar.visibility` | folders | global+domain+user | "visible" | plain |  | yes | Sidebar visibility for calendar: visible, hidden, or only when notable; feature policy remains a ceiling |
| <a id="views.calendar.name"></a>`views.calendar.name` | folders | global+domain+user | "" | plain |  | yes | Custom sidebar name for calendar; empty uses the translated default |
| <a id="views.calendar.showcount"></a>`views.calendar.showCount` | folders | global+domain+user | true | plain |  | yes | Show the notable-item count beside calendar |
| <a id="views.tasks.visibility"></a>`views.tasks.visibility` | folders | global+domain+user | "visible" | plain |  | yes | Sidebar visibility for tasks: visible, hidden, or only when notable; feature policy remains a ceiling |
| <a id="views.tasks.name"></a>`views.tasks.name` | folders | global+domain+user | "" | plain |  | yes | Custom sidebar name for tasks; empty uses the translated default |
| <a id="views.tasks.showcount"></a>`views.tasks.showCount` | folders | global+domain+user | true | plain |  | yes | Show the notable-item count beside tasks |
| <a id="views.notes.visibility"></a>`views.notes.visibility` | folders | global+domain+user | "visible" | plain |  | yes | Sidebar visibility for notes: visible, hidden, or only when notable; feature policy remains a ceiling |
| <a id="views.notes.name"></a>`views.notes.name` | folders | global+domain+user | "" | plain |  | yes | Custom sidebar name for notes; empty uses the translated default |
| <a id="views.notes.showcount"></a>`views.notes.showCount` | folders | global+domain+user | true | plain |  | yes | Show the notable-item count beside notes |
| <a id="views.contacts.visibility"></a>`views.contacts.visibility` | folders | global+domain+user | "visible" | plain |  | yes | Sidebar visibility for contacts: visible, hidden, or only when notable; feature policy remains a ceiling |
| <a id="views.contacts.name"></a>`views.contacts.name` | folders | global+domain+user | "" | plain |  | yes | Custom sidebar name for contacts; empty uses the translated default |
| <a id="views.contacts.showcount"></a>`views.contacts.showCount` | folders | global+domain+user | true | plain |  | yes | Show the notable-item count beside contacts |
| <a id="views.keys.visibility"></a>`views.keys.visibility` | folders | global+domain+user | "visible" | plain |  | yes | Sidebar visibility for keys: visible, hidden, or only when notable; feature policy remains a ceiling |
| <a id="views.keys.name"></a>`views.keys.name` | folders | global+domain+user | "" | plain |  | yes | Custom sidebar name for keys; empty uses the translated default |
| <a id="views.keys.showcount"></a>`views.keys.showCount` | folders | global+domain+user | true | plain |  | yes | Show the notable-item count beside keys |
| <a id="views.attachments.visibility"></a>`views.attachments.visibility` | folders | global+domain+user | "visible" | plain |  | yes | Sidebar visibility for attachments: visible, hidden, or only when notable; feature policy remains a ceiling |
| <a id="views.attachments.name"></a>`views.attachments.name` | folders | global+domain+user | "" | plain |  | yes | Custom sidebar name for attachments; empty uses the translated default |
| <a id="views.attachments.showcount"></a>`views.attachments.showCount` | folders | global+domain+user | true | plain |  | yes | Show the notable-item count beside attachments |
| <a id="views.outbox.visibility"></a>`views.outbox.visibility` | folders | global+domain+user | "visible" | plain |  | yes | Sidebar visibility for outbox: visible, hidden, or only when notable; feature policy remains a ceiling |
| <a id="views.outbox.name"></a>`views.outbox.name` | folders | global+domain+user | "" | plain |  | yes | Custom sidebar name for outbox; empty uses the translated default |
| <a id="views.outbox.showcount"></a>`views.outbox.showCount` | folders | global+domain+user | true | plain |  | yes | Show the notable-item count beside outbox |
| <a id="views.templates.visibility"></a>`views.templates.visibility` | folders | global+domain+user | "visible" | plain |  | yes | Sidebar visibility for templates: visible, hidden, or only when notable; feature policy remains a ceiling |
| <a id="views.templates.name"></a>`views.templates.name` | folders | global+domain+user | "" | plain |  | yes | Custom sidebar name for templates; empty uses the translated default |
| <a id="views.templates.showcount"></a>`views.templates.showCount` | folders | global+domain+user | true | plain |  | yes | Show the notable-item count beside templates |
| <a id="accounts.uselinked"></a>`accounts.useLinked` | accounts | global+domain+user | true | plain |  | yes | Use linked mailboxes when permitted by the administrator |
| <a id="accounts.linked.directlogin"></a>`accounts.linked.directLogin` | accounts | global+domain+user | true | plain |  | yes | Allow this linked mailbox to sign in to Mailwoman directly; false requires a verified primary-account link; administrator locks override user choices |
| <a id="accounts.linked.allowuserloginpolicy"></a>`accounts.linked.allowUserLoginPolicy` | accounts | global+domain+admin_user | false | plain |  | yes | Allow users to change direct-login policy for verified linked mailboxes; disabled by default; administrator locks on the direct-login setting always win |
| <a id="accounts.maxlinked"></a>`accounts.maxLinked` | accounts | global | 5 | plain |  | yes | Maximum verified linked mailboxes per primary identity |
| <a id="accounts.storelinkedcredentials"></a>`accounts.storeLinkedCredentials` | accounts | global+domain+admin_user | true | plain |  | yes | Keep a sealed copy of each linked mailbox's password so its access renews without asking; off keeps sign-in-only links |
| <a id="privacy.stripmailerheaders"></a>`privacy.stripMailerHeaders` | privacy | global+domain+user | true | plain |  | yes | remove client fingerprint headers from native outgoing email; preserve message bodies and attached messages |
| <a id="privacy.remoteimagedownloads"></a>`privacy.remoteImageDownloads` | privacy | global+domain+user | false | plain |  | yes | allow deliberate message image downloads through the guarded privacy proxy |
| <a id="privacy.remoteimagestoast"></a>`privacy.remoteImagesToast` | privacy | global+domain+user | true | plain |  | yes | show one notification while a message's remote images load through the privacy proxy; presentation only, the image policy is unchanged |
| <a id="privacy.sessions.showlinkedorigin"></a>`privacy.sessions.showLinkedOrigin` | privacy | global+domain+user | "full" | plain |  | yes | How Settings > Security > Sessions names the account a linked-mailbox session originates from: full address, address with the local part masked, or hidden |
| <a id="appearance.customcssenabled"></a>`appearance.customCssEnabled` | appearance | global | false | plain |  | yes | Allow owner-scoped appearance CSS; disabled by default and paused under enforced mailbox appearance locks |
| <a id="appearance.customjsenabled"></a>`appearance.customJsEnabled` | appearance | global | false | plain |  | yes | Allow owner-written scripts in an opaque appearance-only worker sandbox; disabled by default |
| <a id="mail.folderrole.inbox"></a>`mail.folderRole.inbox` | mail | global+domain+user | null | plain |  | yes | inbox folder role override; null keeps automatic discovery, an exact path or owned ID selects the folder |
| <a id="mail.folderrole.drafts"></a>`mail.folderRole.drafts` | mail | global+domain+user | null | plain |  | yes | drafts folder role override; null keeps automatic discovery, an exact path or owned ID selects the folder |
| <a id="mail.folderrole.sent"></a>`mail.folderRole.sent` | mail | global+domain+user | null | plain |  | yes | sent folder role override; null keeps automatic discovery, an exact path or owned ID selects the folder |
| <a id="mail.folderrole.trash"></a>`mail.folderRole.trash` | mail | global+domain+user | null | plain |  | yes | trash folder role override; null keeps automatic discovery, an exact path or owned ID selects the folder |
| <a id="mail.folderrole.junk"></a>`mail.folderRole.junk` | mail | global+domain+user | null | plain |  | yes | junk folder role override; null keeps automatic discovery, an exact path or owned ID selects the folder |
| <a id="mail.folderrole.archive"></a>`mail.folderRole.archive` | mail | global+domain+user | null | plain |  | yes | archive folder role override; null keeps automatic discovery, an exact path or owned ID selects the folder |
| <a id="nextcloud.syncintervalsecs"></a>`nextcloud.syncIntervalSecs` | integrations | global+domain+user | 300 | plain |  | yes | Nextcloud collection refresh interval; zero is manual only, positive values have a sixty-second minimum |
| <a id="packages.allowed"></a>`packages.allowed` | integrations | global+domain+admin_user | true | plain |  | yes | Allow package tracking; provider activation and separate account opt-in are still required |
| <a id="cap.integration.nextcloud"></a>`cap.integration.nextcloud` | integrations | global+domain+admin_user | true | plain |  | yes | Nextcloud integration |
| <a id="cap.integration.google"></a>`cap.integration.google` | integrations | global+domain+admin_user | true | plain |  | yes | Google OAuth bridge |
| <a id="cap.integration.microsoft"></a>`cap.integration.microsoft` | integrations | global+domain+admin_user | true | plain |  | yes | Microsoft OAuth bridge |
| <a id="cap.integration."></a>`cap.integration.*` | integrations | global+domain+admin_user | true | plain |  | yes | Individual integration permission |
| <a id="cap.ui-plugin."></a>`cap.ui_plugin.*` | integrations | global+domain+admin_user | true | plain |  | yes | Individual UI plugin permission |
| <a id="cap.ai-assistant"></a>`cap.ai_assistant` | features | global+domain+admin_user | true | plain |  | yes | AI assistant |
| <a id="cap.plugins"></a>`cap.plugins` | features | global+domain+admin_user | true | plain |  | yes | Plugins |
| <a id="cap.pim.calendar"></a>`cap.pim.calendar` | features | global+domain+admin_user | true | plain |  | yes | Calendar |
| <a id="cap.pim.contacts"></a>`cap.pim.contacts` | features | global+domain+admin_user | true | plain |  | yes | Contacts |
| <a id="cap.pim.tasks"></a>`cap.pim.tasks` | features | global+domain+admin_user | true | plain |  | yes | Tasks |
| <a id="cap.pim.notes"></a>`cap.pim.notes` | features | global+domain+admin_user | true | plain |  | yes | Notes |
| <a id="cap.export"></a>`cap.export` | features | global+domain+admin_user | true | plain |  | yes | Export |
| <a id="cap.import"></a>`cap.import` | features | global+domain+admin_user | true | plain |  | yes | Import |
| <a id="cap.api-keys"></a>`cap.api_keys` | features | global+domain+admin_user | true | plain |  | yes | API keys |
| <a id="cap.oauth-apps"></a>`cap.oauth_apps` | features | global+domain+admin_user | true | plain |  | yes | OAuth applications |
| <a id="cap.rules"></a>`cap.rules` | features | global+domain+admin_user | true | plain |  | yes | Mail rules |
| <a id="cap.rules.forward"></a>`cap.rules.forward` | features | global+domain+admin_user | true | plain |  | yes | Rule forwarding |
| <a id="cap.remote-images"></a>`cap.remote_images` | features | global+domain+admin_user | true | plain |  | yes | Remote images |
| <a id="cap.compose.rich-text"></a>`cap.compose.rich_text` | features | global+domain+admin_user | true | plain |  | yes | JMAP Email/set create with an HTML body (feature_gate.rs); composer plain-text only |
| <a id="cap.compose.attachments"></a>`cap.compose.attachments` | features | global+domain+admin_user | true | plain |  | yes | JMAP Email/set create with attachment parts (feature_gate.rs); composer attach button |
| <a id="cap.compose.share-links"></a>`cap.compose.share_links` | features | global+domain+admin_user | true | plain |  | yes | POST /api/nextcloud/share-link (feature_gate.rs) |
| <a id="cap.compose.scheduled-send"></a>`cap.compose.scheduled_send` | features | global+domain+admin_user | true | plain |  | yes | JMAP EmailSubmission/set with sendAt (feature_gate.rs) |
| <a id="cap.compose.read-receipts"></a>`cap.compose.read_receipts` | features | global+domain+admin_user | true | plain |  | yes | JMAP Email/set create with mailwomanRequestReadReceipt (feature_gate.rs) |
| <a id="cap.compose.open-tracking"></a>`cap.compose.open_tracking` | features | global+domain+admin_user | true | plain |  | yes | Allow outgoing tracking pixels; enforced on mint, bind and image recording using the sender's current policy |
| <a id="cap.reading.original-html"></a>`cap.reading.original_html` | features | global+domain+admin_user | true | plain |  | yes | Allow the isolated original HTML reader option; does not authorize scripts or unrestricted remote resources |
| <a id="cap.reading.delete-sender"></a>`cap.reading.delete_sender` | features | global+domain | false | plain |  | yes | Allow the optional reader action that moves all messages from a sender to Trash after confirmation |
| <a id="mail.reader.alloworiginalhtml"></a>`mail.reader.allowOriginalHtml` | privacy | global+domain+user | false | plain |  | yes | Offer an explicit per-message original HTML formatting override; off by default and never selected automatically |
| <a id="cap.signatures"></a>`cap.signatures` | features | global+domain+admin_user | true | plain |  | yes | writes under /api/account/signatures (feature_gate.rs) |
| <a id="cap.identities"></a>`cap.identities` | features | global+domain+admin_user | true | plain |  | yes | writes under /api/account/identities (feature_gate.rs) |
| <a id="cap.keys"></a>`cap.keys` | features | global+domain+admin_user | true | plain |  | yes | JMAP CryptoKey/* (feature_gate.rs); Keys module, compose sign and encrypt |
| <a id="cap.links.trusted"></a>`cap.links.trusted` | features | global+domain+admin_user | true | plain |  | yes | PUT /api/settings/links.* (feature_gate.rs) |
| <a id="cap.zoom"></a>`cap.zoom` | features | global+domain+admin_user | true | plain |  | yes | PUT /api/settings/reader.zoom (feature_gate.rs); reader zoom controls |
| <a id="cap.mail.focused-inbox"></a>`cap.mail.focused_inbox` | features | global+domain+admin_user | true | plain |  | yes | PUT /api/settings/mail.focusedInbox (feature_gate.rs); Focused and Other tabs |
| <a id="cap.views.events"></a>`cap.views.events` | features | global+domain+admin_user | true | plain |  | yes | JMAP Email/query on mwViewEvents (feature_gate.rs); Events view |
| <a id="cap.views.attachments"></a>`cap.views.attachments` | features | global+domain+admin_user | true | plain |  | yes | Attachments view in the sidebar (web only: the same messages stay reachable by search) |
| <a id="cap.search.operators"></a>`cap.search.operators` | features | global+domain+admin_user | true | plain |  | yes | JMAP Email/query text with field operators (feature_gate.rs); search filter chips |
| <a id="cap.saved-searches"></a>`cap.saved_searches` | features | global+domain+admin_user | true | plain |  | yes | writes under /api/account/saved-searches (feature_gate.rs) |
| <a id="cap.vacation"></a>`cap.vacation` | features | global+domain+admin_user | true | plain |  | yes | JMAP VacationResponse/* (feature_gate.rs, besides cap.rules) |
| <a id="cap.labels"></a>`cap.labels` | features | global+domain+admin_user | true | plain |  | yes | JMAP Email/set adding a non-system keyword (feature_gate.rs) |
| <a id="cap.snooze"></a>`cap.snooze` | features | global+domain+admin_user | true | plain |  | yes | JMAP Email/set snoozedUntil (feature_gate.rs) |
| <a id="cap.follow-up"></a>`cap.follow_up` | features | global+domain+admin_user | true | plain |  | yes | JMAP Email/set followUpAt (feature_gate.rs) |
| <a id="cap.masked"></a>`cap.masked` | features | global+domain+admin_user | true | plain |  | yes | /api/masked (feature_gate.rs) |
| <a id="cap.directory"></a>`cap.directory` | features | global+domain+admin_user | true | plain |  | yes | /api/directory (feature_gate.rs) |
| <a id="cap.mcp"></a>`cap.mcp` | features | global+domain+admin_user | true | plain |  | yes | /mcp with a key or token (scope_mw.rs) |
| <a id="cap.appearance.custom"></a>`cap.appearance.custom` | features | global+domain+admin_user | true | plain |  | yes | PUT /api/account/appearance (feature_gate.rs); theme, accent, custom and badge colours, density, font |
| <a id="cap.appearance.custom-code"></a>`cap.appearance.custom_code` | features | global+domain+admin_user | true | plain |  | yes | PUT /api/account/appearance/customization (feature_gate.rs), below appearance.customCssEnabled/customJsEnabled |
| <a id="cap.avatars"></a>`cap.avatars` | features | global+domain+admin_user | true | plain |  | yes | PUT /api/accounts/layout with avatars (feature_gate.rs) |
| <a id="cap.shortcuts"></a>`cap.shortcuts` | features | global+domain+admin_user | true | plain |  | yes | PUT /api/settings/shortcuts.* (feature_gate.rs); shortcut editor |
| <a id="cap.analytics"></a>`cap.analytics` | features | global+domain+admin_user | true | plain |  | yes | POST /api/analytics/events (feature_gate.rs); consent prompt |
| <a id="cap.apps.native"></a>`cap.apps.native` | features | global+domain+admin_user | true | plain |  | yes | native bearer sessions (feature_gate.rs) |
| <a id="access.protocols"></a>`access.protocols` | features | global+domain+admin_user | ["imap","pop3","ews"] | plain |  | yes | mail protocols a native account may use (imap, pop3, ews); /jmap and /api/v1 refuse the others (feature_gate.rs) |
| <a id="privacy.remotecontent"></a>`privacy.remoteContent` | privacy | global+domain+user | "ask" | plain |  | yes | Reader remote-content mode |
| <a id="privacy.bodyimagecacheenabled"></a>`privacy.bodyImageCacheEnabled` | privacy | global+domain+user | true | plain |  | yes | Reuse downloaded message body images in the private browser HTTP cache; independent of the server image cache |
| <a id="privacy.bodyimagecachettlsecs"></a>`privacy.bodyImageCacheTtlSecs` | privacy | global+domain+user | 600 | plain |  | yes | Maximum private browser cache lifetime for message body images in seconds. Range 60-94608000 (three 365-day years); default 600. Server image-link authorization stays short-lived |
| <a id="privacy.trackers"></a>`privacy.trackers` | privacy | global+domain+user | true | plain |  | yes | Block email trackers |
| <a id="privacy.trackeroverrideallowed"></a>`privacy.trackerOverrideAllowed` | privacy | global+domain+user | true | plain |  | yes | Offer explicit per-message tracker consent; a locked privacy.trackers=true still forbids this override |
| <a id="privacy.cleanlinks"></a>`privacy.cleanLinks` | privacy | global+domain+user | true | plain |  | yes | Remove tracking parameters from links |
| <a id="images.trustedhosts"></a>`images.trustedHosts` | privacy | global+domain+user | [] | plain |  | yes | image hosts (and their subdomains) whose remote images load without asking; the reader sets one state per host |
| <a id="images.blockedhosts"></a>`images.blockedHosts` | privacy | global+domain+user | [] | plain |  | yes | image hosts (and their subdomains) whose remote images never load; wins over a trusted host and over any grant |
| <a id="links.trusteddomains"></a>`links.trustedDomains` | privacy | global+domain+user | [] | plain |  | yes | exact trusted link domains that open from Review links without the destination step |
| <a id="links.trustedsenders"></a>`links.trustedSenders` | privacy | global+domain+user | [] | plain |  | yes | exact sender mailboxes whose reviewed message links may open without per-message consent |
| <a id="links.trustedsenderdomains"></a>`links.trustedSenderDomains` | privacy | global+domain+user | [] | plain |  | yes | exact sender domains whose reviewed message links may open without per-message consent; independent of trusted destination domains |
| <a id="links.trustedsubdomains"></a>`links.trustedSubdomains` | privacy | global+domain+user | false | plain |  | yes | whether trusted link domains also trust their subdomains |
| <a id="privacy.maxbytes"></a>`privacy.maxBytes` | privacy | global | 8388608 | plain |  | yes | Largest fetched remote image in bytes |
| <a id="privacy.cachebytes"></a>`privacy.cacheBytes` | imageProxy | global | 33554432 | plain |  | yes | Remote image cache size in bytes |
| <a id="privacy.ratepermin"></a>`privacy.ratePerMin` | imageProxy | global | 1200 | plain |  | yes | Remote fetches per account per minute (the fixed refill in manual rate mode) |
| <a id="privacy.imageconcurrencymode"></a>`privacy.imageConcurrencyMode` | privacy | global | "auto" | plain |  | yes | Image concurrency preset; automatic sizing uses instance CPU, container memory and authorized message image counts within explicit numeric ceilings |
| <a id="privacy.maxconcurrentglobal"></a>`privacy.maxConcurrentGlobal` | privacy | global | 128 | plain |  | yes | Maximum active remote-image network fetches per replica |
| <a id="privacy.maxconcurrentpipeline"></a>`privacy.maxConcurrentPipeline` | privacy | global | 128 | plain |  | yes | Maximum in-flight remote images including fetched buffers and decode work per replica |
| <a id="privacy.maxconcurrentdecodes"></a>`privacy.maxConcurrentDecodes` | privacy | global | 10 | plain |  | yes | Maximum simultaneous sandboxed image decoders per replica |
| <a id="privacy.maxqueuedrequests"></a>`privacy.maxQueuedRequests` | privacy | global | 2048 | plain |  | yes | Maximum waiters and distinct remote-image flights per replica |
| <a id="privacy.rateburst"></a>`privacy.rateBurst` | imageProxy | global | 1024 | plain |  | yes | Remote-image burst allowance per account (the fixed burst in manual rate mode), separate from sustained refill |
| <a id="privacy.imageratemode"></a>`privacy.imageRateMode` | imageProxy | global | "auto" | plain |  | yes | Per-account image fetch rate sizing: auto scales burst and refill from replica capacity, queue load and message image count within the floors and ceilings; manual uses privacy.rateBurst and privacy.ratePerMin exactly |
| <a id="privacy.imagerateburstfloor"></a>`privacy.imageRateBurstFloor` | imageProxy | global | 64 | plain |  | yes | Lowest per-account burst allowance in automatic rate mode |
| <a id="privacy.imagerateburstceiling"></a>`privacy.imageRateBurstCeiling` | imageProxy | global | 2048 | plain |  | yes | Highest per-account burst allowance in automatic rate mode |
| <a id="privacy.imageraterefillfloor"></a>`privacy.imageRateRefillFloor` | imageProxy | global | 300 | plain |  | yes | Lowest per-account refill, tokens per minute, in automatic rate mode |
| <a id="privacy.imageraterefillceiling"></a>`privacy.imageRateRefillCeiling` | imageProxy | global | 6000 | plain |  | yes | Highest per-account refill, tokens per minute, in automatic rate mode |
| <a id="privacy.imagecachemode"></a>`privacy.imageCacheMode` | imageProxy | global | "auto" | plain |  | yes | Remote image cache sizing: auto derives bytes, entries and lifetime from the memory left after decoder and pipeline reservations and the observed hit rate; manual uses privacy.cacheBytes, privacy.cacheEntries and privacy.cacheTtlSecs exactly |
| <a id="privacy.imagecachebytesfloor"></a>`privacy.imageCacheBytesFloor` | imageProxy | global | 16777216 | plain |  | yes | Smallest cache size in bytes in automatic cache mode |
| <a id="privacy.imagecachebytesceiling"></a>`privacy.imageCacheBytesCeiling` | imageProxy | global | 268435456 | plain |  | yes | Largest cache size in bytes in automatic cache mode |
| <a id="privacy.cacheentries"></a>`privacy.cacheEntries` | imageProxy | global | 4096 | plain |  | yes | Most cached remote images; the fixed count in manual cache mode, the ceiling in automatic mode |
| <a id="privacy.cacheentrybytes"></a>`privacy.cacheEntryBytes` | imageProxy | global | 4194304 | plain |  | yes | Largest single re-encoded image kept in the cache, in bytes |
| <a id="privacy.imagecachettlfloorsecs"></a>`privacy.imageCacheTtlFloorSecs` | imageProxy | global | 300 | plain |  | yes | Shortest cache lifetime in seconds in automatic cache mode, used on a low hit rate or under memory pressure |
| <a id="privacy.imagecachettlceilingsecs"></a>`privacy.imageCacheTtlCeilingSecs` | imageProxy | global | 21600 | plain |  | yes | Longest cache lifetime in seconds in automatic cache mode, used on a high hit rate with free memory |
| <a id="privacy.cachettlsecs"></a>`privacy.cacheTtlSecs` | imageProxy | global | 3600 | plain |  | yes | Maximum age of cached re-encoded remote images in seconds; zero disables reuse |
| <a id="privacy.imagerammaxmib"></a>`privacy.imageRamMaxMiB` | imageProxy | global | 0 | plain |  | yes | Extra cap in MiB on the RAM tier of the image cache; zero leaves the automatic or manual cache size as the only limit |
| <a id="privacy.imagediskenabled"></a>`privacy.imageDiskEnabled` | imageProxy | global | false | plain |  | yes | Keep re-encoded remote images on disk as a second cache tier behind the RAM tier; off by default |
| <a id="privacy.imagediskpath"></a>`privacy.imageDiskPath` | imageProxy | global | "" | plain |  | yes | Absolute directory for the image disk tier; empty uses an image-cache folder next to the database file |
| <a id="privacy.imagediskmode"></a>`privacy.imageDiskMode` | imageProxy | global | "auto" | plain |  | yes | Disk tier size: auto takes a tenth of the free space between the floor and ceiling; manual uses privacy.imageDiskMaxMiB exactly |
| <a id="privacy.imagediskmaxmib"></a>`privacy.imageDiskMaxMiB` | imageProxy | global | 512 | plain |  | yes | Disk tier size in MiB in manual disk mode |
| <a id="privacy.imagediskfloormib"></a>`privacy.imageDiskFloorMiB` | imageProxy | global | 64 | plain |  | yes | Smallest disk tier size in MiB in automatic disk mode |
| <a id="privacy.imagediskceilingmib"></a>`privacy.imageDiskCeilingMiB` | imageProxy | global | 4096 | plain |  | yes | Largest disk tier size in MiB in automatic disk mode |
| <a id="privacy.imagediskentries"></a>`privacy.imageDiskEntries` | imageProxy | global | 16384 | plain |  | yes | Most images kept on disk; also bounds the in-memory index |
| <a id="privacy.imagediskentrybytes"></a>`privacy.imageDiskEntryBytes` | imageProxy | global | 8388608 | plain |  | yes | Largest single re-encoded image written to disk, in bytes |
| <a id="privacy.imagediskminhits"></a>`privacy.imageDiskMinHits` | imageProxy | global | 1 | plain |  | yes | Hits an entry needs before an eviction from RAM writes it to disk instead of dropping it |
| <a id="privacy.imagediskwritequeuemib"></a>`privacy.imageDiskWriteQueueMiB` | imageProxy | global | 8 | plain |  | yes | Bytes in MiB that may wait for the background disk writer; past it, evictions are dropped |
| <a id="privacy.imagettlstepsecs"></a>`privacy.imageTtlStepSecs` | imageProxy | global | 600 | plain |  | yes | Base seconds added to an entry's remaining lifetime on each hit, scaled up with its decayed hit count; zero keeps every entry at the base lifetime |
| <a id="privacy.imagettlmaxsecs"></a>`privacy.imageTtlMaxSecs` | imageProxy | global | 86400 | plain |  | yes | Longest remaining lifetime in seconds an entry can accumulate through hits |
| <a id="privacy.imagemaxagesecs"></a>`privacy.imageMaxAgeSecs` | imageProxy | global | 604800 | plain |  | yes | Absolute age in seconds after which an entry is refetched no matter how often it is hit |
| <a id="privacy.imagescorehalflifesecs"></a>`privacy.imageScoreHalfLifeSecs` | imageProxy | global | 3600 | plain |  | yes | Half-life in seconds of the hit count and recency used in the priority score |
| <a id="privacy.imagescoredemotemilli"></a>`privacy.imageScoreDemoteMilli` | imageProxy | global | 300 | plain |  | yes | Priority score in thousandths below which a RAM entry may be demoted to disk |
| <a id="privacy.imagescorehysteresispercent"></a>`privacy.imageScoreHysteresisPercent` | imageProxy | global | 50 | plain |  | yes | Percentage the promote threshold sits above the demote threshold, so entries do not flap between tiers |
| <a id="privacy.imagecontextopenpercent"></a>`privacy.imageContextOpenPercent` | imageProxy | global | 200 | plain |  | yes | Score weight in percent for images requested for a message that is open |
| <a id="privacy.imagecontextrecentpercent"></a>`privacy.imageContextRecentPercent` | imageProxy | global | 150 | plain |  | yes | Score weight in percent for recently used images; background loads weigh 100 |
| <a id="privacy.imageaccountsharepercent"></a>`privacy.imageAccountSharePercent` | imageProxy | global | 50 | plain |  | yes | Largest share in percent of the RAM tier one account may fill while other accounts are present |
| <a id="privacy.imagesweepsecs"></a>`privacy.imageSweepSecs` | imageProxy | global | 30 | plain |  | yes | Seconds between background maintenance sweeps of the image cache |
| <a id="privacy.imagesnapshotsecs"></a>`privacy.imageSnapshotSecs` | imageProxy | global | 300 | plain |  | yes | Seconds between atomic snapshots of the disk index; zero turns snapshots off and restarts read each file header instead |
| <a id="privacy.imagesweepbatch"></a>`privacy.imageSweepBatch` | imageProxy | global | 256 | plain |  | yes | Entries one maintenance sweep may expire, rescore or evict |
| <a id="privacy.imagecachestalesecs"></a>`privacy.imageCacheStaleSecs` | imageProxy | global | 3600 | plain |  | yes | Seconds past its freshness a cached image is still served at once while it is revalidated in the background (If-None-Match / If-Modified-Since, one revalidation per image); zero turns stale-while-revalidate off |
| <a id="privacy.imagecachemaxstalesecs"></a>`privacy.imageCacheMaxStaleSecs` | imageProxy | global | 86400 | plain |  | yes | Seconds past its freshness a cached image is kept to answer when the origin cannot be reached; never below the stale-while-revalidate window |
| <a id="privacy.imageresizeenabled"></a>`privacy.imageResizeEnabled` | imageProxy | global | false | plain |  | yes | Scale oversized remote images down to the width the reader's frame asks for (320, 640, 960, 1280 or 1600 pixels) after the sandboxed decode; animated images pass through unchanged |
| <a id="privacy.imageresizemaxwidth"></a>`privacy.imageResizeMaxWidth` | imageProxy | global | 1600 | plain |  | yes | Widest image the resize will produce, in pixels; a frame asking for more gets this width |
| <a id="privacy.imageresizemaxpixels"></a>`privacy.imageResizeMaxPixels` | imageProxy | global | 4000000 | plain |  | yes | Largest decoded image, in pixels, the resize will touch; a larger one is served unscaled (checked from the image header before any pixel is decoded) |
| <a id="privacy.negativecachettlsecs"></a>`privacy.negativeCacheTtlSecs` | privacy | global | 10 | plain |  | yes | Maximum age of remembered remote-image failures in seconds; zero disables negative caching |
| <a id="privacy.imagelatencytracking"></a>`privacy.imageLatencyTracking` | imageProxy | global | true | plain |  | yes | Record image proxy speed (median, p95, p99 and phase timings) as aggregate histogram buckets in memory; no URLs, hosts or accounts are stored |
| <a id="privacy.imageretryattempts"></a>`privacy.imageRetryAttempts` | privacy | global+domain+user | 3 | plain |  | yes | Automatic retry rounds for transient image failures; zero disables automatic retries |
| <a id="privacy.imageretrydelayms"></a>`privacy.imageRetryDelayMs` | privacy | global+domain+user | 5000 | plain |  | yes | Delay between automatic transient image retry rounds in milliseconds |
| <a id="privacy.fetchconnecttimeoutms"></a>`privacy.fetchConnectTimeoutMs` | privacy | global | 5000 | plain |  | yes | Remote image connect and TLS handshake timeout in milliseconds |
| <a id="privacy.fetchheaderstimeoutms"></a>`privacy.fetchHeadersTimeoutMs` | privacy | global | 10000 | plain |  | yes | Remote image time to response headers in milliseconds |
| <a id="privacy.fetchidletimeoutms"></a>`privacy.fetchIdleTimeoutMs` | privacy | global | 10000 | plain |  | yes | Remote image longest pause between body chunks in milliseconds |
| <a id="privacy.fetchtotaltimeoutms"></a>`privacy.fetchTotalTimeoutMs` | privacy | global | 20000 | plain |  | yes | Remote image fetch work budget in milliseconds, separate from bounded queue waiting |
| <a id="privacy.imagedecodetimeoutms"></a>`privacy.imageDecodeTimeoutMs` | privacy | global | 20000 | plain |  | yes | Maximum sandboxed image decode time in milliseconds, separate from network and queue budgets |
| <a id="privacy.fetchqueuetimeoutms"></a>`privacy.fetchQueueTimeoutMs` | privacy | global | 60000 | plain |  | yes | Maximum queue wait budget for remote images in milliseconds; actual fetches retain their own total timeout |
| <a id="privacy.maxredirects"></a>`privacy.maxRedirects` | privacy | global | 3 | plain |  | yes | Redirects followed per remote image |
| <a id="privacy.maxconcurrentpermessage"></a>`privacy.maxConcurrentPerMessage` | privacy | global | 30 | plain |  | yes | Remote image fetches at a time per message |
| <a id="privacy.maxconcurrentperaccount"></a>`privacy.maxConcurrentPerAccount` | privacy | global | 128 | plain |  | yes | Remote image fetches at a time per account |
| <a id="privacy.allowdirect"></a>`privacy.allowDirect` | privacy | global | false | plain |  | yes | Permit direct remote-content mode with the direct-content capability |
| <a id="cap.remote-content.direct"></a>`cap.remote_content.direct` | privacy | global+domain+admin_user | false | plain |  | yes | Permit this account to load remote images directly |
| <a id="session.maxconcurrent"></a>`session.maxConcurrent` | signin | global+domain+admin_user | 10 | plain |  | yes | Maximum concurrent mailbox sessions |
| <a id="session.idlesecs"></a>`session.idleSecs` | signin | global+domain+admin_user | 604800 | plain |  | yes | Rolling mailbox inactivity timeout, bounded by the deployment cap |
| <a id="session.absolutesecs"></a>`session.absoluteSecs` | signin | global+domain+admin_user | 0 | plain |  | yes | Optional fixed mailbox lifetime; 0 disables this limit unless the deployment enforces one |
| <a id="session.persistacrossrestarts"></a>`session.persistAcrossRestarts` | signin | global | true | plain |  | yes | Keep mailbox, native and console sessions across a server restart; off ends them all at start-up |
| <a id="session.lastactivityflushseconds"></a>`session.lastActivityFlushSeconds` | signin | global | 15 | plain |  | yes | Write a session's last-seen time at most this often; zero writes on every request |
| <a id="server.shutdowngraceseconds"></a>`server.shutdownGraceSeconds` | maintenance | global | 30 | plain |  | yes | How long a stopping server lets in-flight requests finish before it closes connections |
| <a id="server.http.maxconnections"></a>`server.http.maxConnections` | maintenance | global | null | plain | `MW_HTTP_MAX_CONNECTIONS` (pin) | yes | Open HTTP connections one server process accepts, WebSockets included; null = Auto (from the open-file limit and memory, at least 1024). Applies to new connections; held to the open-file safety bound. |
| <a id="server.http.maxrequests"></a>`server.http.maxRequests` | maintenance | global | null | plain | `MW_HTTP_MAX_REQUESTS` (pin) | yes | Requests one server process runs at once, each until its response is sent; null = Auto (64 per CPU or 16 per database connection, 256 to 16384, bounded by memory). Raising applies at once, lowering as requests finish. |
| <a id="server.http.http2maxstreams"></a>`server.http.http2MaxStreams` | maintenance | global | null | plain | `MW_HTTP2_MAX_STREAMS` (pin) | yes | HTTP/2 requests one connection may run at once; null = Auto (an eighth of the request limit, 32 to 100). Applies to new connections. |
| <a id="server.http.requestqueuems"></a>`server.http.requestQueueMs` | maintenance | global | 200 | plain | `MW_HTTP_REQUEST_QUEUE_MS` (pin) | yes | How long a request waits for a free slot at the request limit before 503 with Retry-After, in milliseconds; 0 refuses at once. Applies at once. |
| <a id="server.http.requestqueuemax"></a>`server.http.requestQueueMax` | maintenance | global | null | plain | `MW_HTTP_REQUEST_QUEUE_MAX` (pin) | yes | Requests that may wait for a slot at once; more are refused at once. null = Auto (the request limit). Applies at once. |
| <a id="server.http.adaptiveconcurrency"></a>`server.http.adaptiveConcurrency` | maintenance | global | false | plain |  | yes | Lower the request limit while requests slow down and raise it again as they recover, never above the request limit. Applies at once. MW_HTTP_ADAPTIVE_CONCURRENCY wins when set. |
| <a id="server.http.adaptivefloor"></a>`server.http.adaptiveFloor` | maintenance | global | null | plain |  | yes | Lowest request limit the adaptive mode may set; null = Auto (256 or 16 per CPU, whichever is higher). Never above the request limit. |
| <a id="server.http.raiseopenfilelimit"></a>`server.http.raiseOpenFileLimit` | maintenance | global | true | plain |  | yes | At start, raise the soft open-file limit to the hard limit (at most 1048576) when the connection limit is Auto; the hard limit is never changed. Restart required. MW_HTTP_RAISE_OPEN_FILES wins when set. |
| <a id="twofa.rememberdays"></a>`twofa.rememberDays` | signin | global+domain+admin_user | 0 | plain |  | yes | Remembered-device lifetime; zero disables remembered devices |
| <a id="twofa.passkeysenabled"></a>`twofa.passkeysEnabled` | signin | global+domain+admin_user | true | plain |  | yes | Allow passkey authentication |
| <a id="twofa.required"></a>`twofa.required` | signin | global+domain+admin_user | false | plain |  | yes | Require a second authentication factor |
| <a id="twofa.passkeyattachment"></a>`twofa.passkeyAttachment` | signin | global+domain+admin_user | "any" | plain |  | yes | Which authenticators can hold a mailbox passkey |
| <a id="twofa.passkeyuserverification"></a>`twofa.passkeyUserVerification` | signin | global+domain+admin_user | "preferred" | plain |  | yes | Whether a passkey must verify the user (PIN or biometric) |
| <a id="twofa.passkeyresidentkey"></a>`twofa.passkeyResidentKey` | signin | global+domain+admin_user | "discouraged" | plain |  | yes | Whether a passkey must be a discoverable credential |
| <a id="twofa.passkeylegacy"></a>`twofa.passkeyLegacy` | signin | global+domain+admin_user | "allow" | plain |  | yes | Passkeys registered before a stricter passkey policy |
| <a id="twofa.lastfactorremoval"></a>`twofa.lastFactorRemoval` | signin | global+domain+admin_user | "allow" | plain |  | yes | Removing the last second factor of an account |
| <a id="sieve.maxscriptbytes"></a>`sieve.maxScriptBytes` | sieve | global+domain+admin_user | 65536 | plain |  | yes | Sieve script byte limit |
| <a id="sieve.maxscripts"></a>`sieve.maxScripts` | sieve | global+domain+admin_user | 5 | plain |  | yes | Sieve script count limit |
| <a id="sieve.maxredirects"></a>`sieve.maxRedirects` | sieve | global+domain+admin_user | 4 | plain |  | yes | Sieve redirect count limit |
| <a id="sieve.vacationallowed"></a>`sieve.vacationAllowed` | sieve | global+domain+admin_user | false | plain |  | yes | Sieve vacation actions |
| <a id="sieve.allowedextensions"></a>`sieve.allowedExtensions` | sieve | global+domain+admin_user | null | plain |  | yes | Allowed Sieve extensions |
| <a id="cap.sieve.raw-edit"></a>`cap.sieve.raw_edit` | sieve | global+domain+admin_user | false | plain |  | yes | Raw Sieve editing permission |
| <a id="cap.sieve.forward-external"></a>`cap.sieve.forward_external` | sieve | global+domain+admin_user | false | plain |  | yes | Sieve forwarding outside the account domain |
| <a id="mail.externalrecipientwarning"></a>`mail.externalRecipientWarning` | mail | global+domain+user | "warn" | plain |  | yes | external recipient composer warning |
| <a id="mail.replyimages"></a>`mail.replyImages` | mail | global+domain+user | "ask" | plain |  | yes | whether a reply or forward includes the original's images |
| <a id="mail.replyimagetrusteddomains"></a>`mail.replyImageTrustedDomains` | mail | global+domain+user | [] | plain |  | yes | sender domains whose images are included in replies and forwards without asking |
| <a id="mail.trustedrecipientdomains"></a>`mail.trustedRecipientDomains` | mail | global+domain+user | [] | plain |  | yes | exact trusted recipient domains for composer warnings |
| <a id="mail.compose.checkinvalidrecipients"></a>`mail.compose.checkInvalidRecipients` | mail | global+domain+user | "warn" | plain |  | yes | pre-send check for invalid recipient addresses |
| <a id="mail.compose.checkmissingattachment"></a>`mail.compose.checkMissingAttachment` | mail | global+domain+user | "warn" | plain |  | yes | pre-send check for a message that mentions an attachment but has none |
| <a id="mail.compose.checkemptysubject"></a>`mail.compose.checkEmptySubject` | mail | global+domain+user | "warn" | plain |  | yes | pre-send check for an empty subject |
| <a id="mail.compose.headercollapse"></a>`mail.compose.headerCollapse` | mail | global+domain+user | "expanded" | plain |  | yes | composer header (To, Cc, Bcc, Subject): expanded, folded to a summary line, or folded while writing the body and open on focus |
| <a id="mail.compose.headerautocollapseseconds"></a>`mail.compose.headerAutoCollapseSeconds` | mail | global+domain+user | 0 | plain |  | yes | seconds the composer body must hold focus before a complete header (recipient and subject) folds to its summary line; 0 never folds it on its own |
| <a id="mail.compose.autoaddmentionrecipients"></a>`mail.compose.autoAddMentionRecipients` | mail | global+domain+user | false | plain |  | yes | automatically add a person selected from mention suggestions to To, unless already in To, Cc or Bcc |
| <a id="mail.compose.autochiprecipients"></a>`mail.compose.autoChipRecipients` | mail | global+domain+user | true | plain |  | yes | finish a typed recipient when a space, comma or semicolon follows it |
| <a id="mail.compose.recipientautocomplete"></a>`mail.compose.recipientAutocomplete` | mail | global+domain+user | true | plain |  | yes | suggest contacts and directory matches in recipient fields |
| <a id="mail.compose.suggestsentrecipients"></a>`mail.compose.suggestSentRecipients` | mail | global+domain+user | true | plain |  | yes | include recent recipients from Sent in recipient autocomplete |
| <a id="mail.compose.recipientseparator"></a>`mail.compose.recipientSeparator` | mail | global+domain+user | "comma" | plain |  | yes | separator inserted after a finished recipient |
| <a id="time.region"></a>`time.region` | time | global+domain+user | "auto" | plain |  | yes | formatting region: auto follows the user language and matching browser region; an uppercase two-letter region overrides it |
| <a id="time.dateformat"></a>`time.dateFormat` | time | global+domain+user | "auto" | plain |  | yes | date display: auto, short, medium, long, full, or a bounded yyyy/MM/dd-style pattern with quoted literals |
| <a id="time.timeformat"></a>`time.timeFormat` | time | global+domain+user | "auto" | plain |  | yes | time display: auto, short, medium, long, full, or a bounded HH:mm:ss or h:mm a-style pattern |
| <a id="time.hourcycle"></a>`time.hourCycle` | time | global+domain+user | "auto" | plain |  | yes | 12-hour or 24-hour clock; auto follows regional defaults and explicit pattern tokens take precedence |
| <a id="time.messageyear"></a>`time.messageYear` | time | global+domain+user | "auto" | plain |  | yes | year in automatic message dates: auto for different years, always to include, never to omit; an explicit regional date format takes precedence |
| <a id="time.messageshowtime"></a>`time.messageShowTime` | time | global+domain+user | true | plain |  | yes | include the time of day in message-list timestamps |
| <a id="time.firstdayofweek"></a>`time.firstDayOfWeek` | time | global+domain+user | "auto" | plain |  | yes | first calendar weekday: auto follows regional conventions, 0 is Sunday, 1 Monday through 6 Saturday |
| <a id="time.displayzone"></a>`time.displayZone` | time | global+domain+user | "local" | plain |  | yes | preferred message display time zone |
| <a id="time.comparisonzone"></a>`time.comparisonZone` | time | global+domain+user | "" | plain |  | yes | optional second time zone for message and event helpers |
| <a id="time.showhelpers"></a>`time.showHelpers` | time | global+domain+user | true | plain |  | yes | show message and event time zone comparisons |
| <a id="shortcuts.activationtoast"></a>`shortcuts.activationToast` | shortcuts | global+domain+user | false | plain |  | yes | show brief feedback when an application keyboard shortcut is activated |
| <a id="shortcuts.enabled"></a>`shortcuts.enabled` | shortcuts | global+domain+user | true | plain |  | yes | enable application keyboard shortcuts |
| <a id="shortcuts.compose"></a>`shortcuts.compose` | shortcuts | global+domain+user | "inherit" | plain |  | yes | keyboard binding for compose |
| <a id="shortcuts.archive"></a>`shortcuts.archive` | shortcuts | global+domain+user | "inherit" | plain |  | yes | keyboard binding for archive |
| <a id="shortcuts.reply"></a>`shortcuts.reply` | shortcuts | global+domain+user | "inherit" | plain |  | yes | keyboard binding for reply |
| <a id="shortcuts.replyall"></a>`shortcuts.replyAll` | shortcuts | global+domain+user | "inherit" | plain |  | yes | keyboard binding for replyAll |
| <a id="shortcuts.forward"></a>`shortcuts.forward` | shortcuts | global+domain+user | "inherit" | plain |  | yes | keyboard binding for forward |
| <a id="shortcuts.next"></a>`shortcuts.next` | shortcuts | global+domain+user | "inherit" | plain |  | yes | keyboard binding for next |
| <a id="shortcuts.previous"></a>`shortcuts.previous` | shortcuts | global+domain+user | "inherit" | plain |  | yes | keyboard binding for previous |
| <a id="shortcuts.search"></a>`shortcuts.search` | shortcuts | global+domain+user | "inherit" | plain |  | yes | keyboard binding for search |
| <a id="shortcuts.refresh"></a>`shortcuts.refresh` | shortcuts | global+domain+user | "inherit" | plain |  | yes | keyboard binding for refresh |
| <a id="shortcuts.settings"></a>`shortcuts.settings` | shortcuts | global+domain+user | "inherit" | plain |  | yes | keyboard binding for settings |
| <a id="shortcuts.trash"></a>`shortcuts.trash` | shortcuts | global+domain+user | "inherit" | plain |  | yes | keyboard binding for trash |
| <a id="shortcuts.markread"></a>`shortcuts.markRead` | shortcuts | global+domain+user | "inherit" | plain |  | yes | keyboard binding for markRead |
| <a id="shortcuts.markunread"></a>`shortcuts.markUnread` | shortcuts | global+domain+user | "inherit" | plain |  | yes | keyboard binding for markUnread |
| <a id="shortcuts.spam"></a>`shortcuts.spam` | shortcuts | global+domain+user | "inherit" | plain |  | yes | keyboard binding for spam |
| <a id="shortcuts.zoomin"></a>`shortcuts.zoomIn` | shortcuts | global+domain+user | "inherit" | plain |  | yes | keyboard binding for zoomIn |
| <a id="shortcuts.zoomout"></a>`shortcuts.zoomOut` | shortcuts | global+domain+user | "inherit" | plain |  | yes | keyboard binding for zoomOut |
| <a id="shortcuts.zoomreset"></a>`shortcuts.zoomReset` | shortcuts | global+domain+user | "inherit" | plain |  | yes | keyboard binding for zoomReset |
| <a id="shortcuts.openintab"></a>`shortcuts.openInTab` | shortcuts | global+domain+user | "inherit" | plain |  | yes | keyboard binding for openInTab |
| <a id="mail.quotestyle"></a>`mail.quoteStyle` | mail | global+domain+user | "classic" | plain |  | yes | reply and forward header style |
| <a id="mail.quickreply"></a>`mail.quickReply` | mail | global+domain+user | false | plain |  | yes | enable the compact message reply composer |
| <a id="mail.requestreadreceipt"></a>`mail.requestReadReceipt` | mail | global+domain+user | false | plain |  | yes | request a read receipt by default when composing supported mail |
| <a id="mail.requestdeliveryreceipt"></a>`mail.requestDeliveryReceipt` | mail | global+domain+user | false | plain |  | yes | request delivery status notifications by default when the account supports DSN |
| <a id="mail.showfrom"></a>`mail.showFrom` | mail | global+domain+user | false | plain |  | yes | show the From field by default when composing; sending authority is unchanged |
| <a id="mail.replyall.excludeownaddresses"></a>`mail.replyAll.excludeOwnAddresses` | mail | global+domain+user | true | plain |  | yes | exclude the mailbox address, its saved sending identities, and their plus aliases from Reply All recipients |
| <a id="mail.replyfrommode"></a>`mail.replyFromMode` | mail | global+domain+user | "match" | plain |  | yes | which identity replies and forwards are sent from: the one the original was addressed to, the default, a chooser, or the current one |
| <a id="mail.replyfrom.headerpriority"></a>`mail.replyFrom.headerPriority` | mail | global+domain+user | ["Delivered-To","X-Original-To","To","Cc"] | plain |  | yes | which message headers name the address a reply is sent from, in order: Delivered-To, X-Original-To, Envelope-To, X-Forwarded-To, Resent-To, To, Cc |
| <a id="mail.replyfrom.usevirtualidentity"></a>`mail.replyFrom.useVirtualIdentity` | mail | global+domain+user | false | plain |  | yes | use an authorized original delivery address as the From address of a reply when it has no saved identity |
| <a id="mail.modifierselection"></a>`mail.modifierSelection` | mail | global+domain+user | true | plain |  | yes | select messages with Ctrl, Command, Shift and arrow keys |
| <a id="mail.draftsavemode"></a>`mail.draftSaveMode` | mail | global+domain+user | "realtime" | plain |  | yes | account draft save scheduling; manual disables automatic upstream writes |
| <a id="mail.saveemptydrafts"></a>`mail.saveEmptyDrafts` | mail | global+domain+user | false | plain |  | yes | automatically save drafts with no message content or only a signature |
| <a id="mail.draftdebouncems"></a>`mail.draftDebounceMs` | mail | global+domain+user | 1000 | plain |  | yes | idle milliseconds before saving an edited account draft |
| <a id="mail.draftintervalsecs"></a>`mail.draftIntervalSecs` | mail | global+domain+user | 30 | plain |  | yes | periodic account draft save interval in seconds |
| <a id="mail.send.recalldelayseconds"></a>`mail.send.recallDelaySeconds` | mail | global+domain+user | 10 | plain |  | yes | Undo-send window in seconds: how long a sent message waits in the Outbox and can be recalled; 0 sends at once, capped by mail.send.recallDelayMaxSeconds |
| <a id="mail.send.recalldelaymaxseconds"></a>`mail.send.recallDelayMaxSeconds` | mail | global+domain | 1800 | plain |  | yes | Longest undo-send window a user may choose, in seconds (enforced by the engine) |
| <a id="mail.send.allowrecall"></a>`mail.send.allowRecall` | mail | global+domain | true | plain |  | yes | Allow recalling a message during the undo-send window; off sends immediately (scheduled sends are unaffected) |
| <a id="mail.send.maxdelayedseconds"></a>`mail.send.maxDelayedSeconds` | mail | global+domain | 7776000 | plain |  | yes | How far ahead a message may be scheduled, in seconds (default 90 days, maximum 1 year; 0 turns scheduling off) |
| <a id="mail.send.maxqueued"></a>`mail.send.maxQueued` | mail | global+domain | 200 | plain |  | yes | Queued or scheduled messages allowed per mailbox |
| <a id="mail.resumetabs"></a>`mail.resumeTabs` | mail | global+domain+user | true | plain |  | yes | restore account-owned workspace tab references after reload |
| <a id="mail.dragtofolder"></a>`mail.dragToFolder` | mail | global+domain+user | true | plain |  | yes | move selected messages by dragging them to a folder |
| <a id="mail.foldercounts"></a>`mail.folderCounts` | mail | global+domain+user | "both" | plain |  | yes | counts displayed beside mail folders (unreadIfAny: unread count, hidden at 0); per mailbox; optional primary-account inheritance |
| <a id="mail.foldercountscope"></a>`mail.folderCountScope` | mail | global+domain+user | "all" | plain |  | yes | which folders show counts: all, or only folders with a role (Inbox, Drafts, Sent, Archive, Junk, Trash, Outbox, other special-use); per mailbox; optional primary-account inheritance |
| <a id="mail.compactfolderbadges"></a>`mail.compactFolderBadges` | mail | global+domain+user | true | plain |  | yes | smaller count badges for folders other than Inbox |
| <a id="mail.focusedinbox"></a>`mail.focusedInbox` | mail | global+domain+user | false | plain |  | yes | split Inbox into Focused and Other tabs (newsletters and automated senders go to Other); off by default |
| <a id="mail.prioritymarks"></a>`mail.priorityMarks` | mail | global+domain+user | "both" | plain |  | yes | Marks on high and low priority messages: both, high only, or off |
| <a id="mail.prioritymarks.style"></a>`mail.priorityMarks.style` | mail | global+domain+user | "icon" | plain |  | yes | Priority mark style: icon, icon with text, or bar |
| <a id="mail.badge.importance"></a>`mail.badge.importance` | reader | global+domain+user | "notable" | plain |  | yes | Visibility of importance message badges; always, only when notable, or never |
| <a id="mail.badge.follow-up"></a>`mail.badge.follow-up` | reader | global+domain+user | "notable" | plain |  | yes | Visibility of follow-up message badges; always, only when notable, or never |
| <a id="mail.badge.snooze"></a>`mail.badge.snooze` | reader | global+domain+user | "notable" | plain |  | yes | Visibility of snooze message badges; always, only when notable, or never |
| <a id="mail.badge.receipts"></a>`mail.badge.receipts` | reader | global+domain+user | "always" | plain |  | yes | Visibility of receipts message badges; always, only when notable, or never |
| <a id="mail.badge.delivery"></a>`mail.badge.delivery` | reader | global+domain+user | "always" | plain |  | yes | Visibility of delivery message badges; always, only when notable, or never |
| <a id="mail.badge.dates"></a>`mail.badge.dates` | reader | global+domain+user | "always" | plain |  | yes | Visibility of dates message badges; always, only when notable, or never |
| <a id="mail.badge.sensitivity"></a>`mail.badge.sensitivity` | reader | global+domain+user | "always" | plain |  | yes | Visibility of sensitivity message badges; always, only when notable, or never |
| <a id="mail.badge.reply-by"></a>`mail.badge.reply-by` | reader | global+domain+user | "always" | plain |  | yes | Visibility of reply-by message badges; always, only when notable, or never |
| <a id="mail.badge.expires"></a>`mail.badge.expires` | reader | global+domain+user | "always" | plain |  | yes | Visibility of expires message badges; always, only when notable, or never |
| <a id="mail.badge.supersedes"></a>`mail.badge.supersedes` | reader | global+domain+user | "always" | plain |  | yes | Visibility of supersedes message badges; always, only when notable, or never |
| <a id="mail.badge.auth"></a>`mail.badge.auth` | mail | global+domain+user | "always" | plain |  | yes | Reader header: when the DMARC authentication badge shows (always, only when notable, never) |
| <a id="mail.badge.spam"></a>`mail.badge.spam` | mail | global+domain+user | "always" | plain |  | yes | Reader header: when the spam score badge shows (always, only when notable, never) |
| <a id="mail.badge.auth.sent"></a>`mail.badge.auth.sent` | mail | global+domain+user | "never" | plain |  | yes | Authentication classifications on messages in Sent; hidden by default because recipient authentication results are usually unavailable |
| <a id="mail.badge.spam.sent"></a>`mail.badge.spam.sent` | mail | global+domain+user | "never" | plain |  | yes | Spam classifications on messages in Sent; hidden by default because recipient spam scores are usually unavailable |
| <a id="mail.badge.sanitized"></a>`mail.badge.sanitized` | mail | global+domain+user | "notable" | plain |  | yes | Reader header: when the sanitized HTML badge shows (always, only when notable, never) |
| <a id="mail.badge.folder"></a>`mail.badge.folder` | mail | global+domain+user | "always" | plain |  | yes | Reader header: when the folder badge shows (always, only when notable, never) |
| <a id="mail.badge.list"></a>`mail.badge.list` | mail | global+domain+user | "always" | plain |  | yes | Reader header: when the mailing list badge shows (always, only when notable, never); it needs a List-Id or List-Unsubscribe header |
| <a id="mail.list.unsubscribemode"></a>`mail.list.unsubscribeMode` | mail | global+domain+user | "ask" | plain |  | yes | Mailing list Unsubscribe: ask first and send the one-click request, send it at once, or only open the list's link or draft |
| <a id="mail.list.keep"></a>`mail.list.keep` | mail | global+domain+user | [] | plain |  | yes | Senders and mailing lists the user always keeps: sender:address or list:List-Id. Clean up this sender, unsubscribe suggestions and retention rules skip them |
| <a id="mail.badge.density"></a>`mail.badge.density` | mail | global+domain+user | "compact" | plain |  | yes | Reader header badge size: compact or comfortable |
| <a id="mail.badge.labels"></a>`mail.badge.labels` | mail | global+domain+user | "text" | plain |  | yes | Reader header badges: icon with text, or icon only |
| <a id="mail.compose.priority.enabled"></a>`mail.compose.priority.enabled` | mail | global+domain+user | true | plain |  | yes | Priority selector (Normal, High, Low) in the composer |
| <a id="mail.compose.priority.default"></a>`mail.compose.priority.default` | mail | global+domain+user | "normal" | plain |  | yes | Priority a new message starts with |
| <a id="mail.priority.sendheaders"></a>`mail.priority.sendHeaders` | mail | global+domain | ["Importance","X-Priority","X-MSMail-Priority"] | plain |  | yes | Headers written for a non-normal priority: Importance, X-Priority, X-MSMail-Priority |
| <a id="mail.priority.trustsenderheaders"></a>`mail.priority.trustSenderHeaders` | mail | global+domain | "always" | plain |  | yes | Whose priority headers are honoured: always, only when DMARC passed aligned, or never |
| <a id="properties.folder.enabled"></a>`properties.folder.enabled` | mail | global+domain+user | true | plain |  | yes | Folder Properties dialog |
| <a id="properties.message.enabled"></a>`properties.message.enabled` | mail | global+domain+user | true | plain |  | yes | Message Properties dialog |
| <a id="properties.folder.sections"></a>`properties.folder.sections` | mail | global+domain | ["general","remote","size","offline","overrides","notes","actions"] | plain |  | yes | Sections of the folder dialog: general, remote, size, offline, overrides, notes, actions |
| <a id="properties.message.sections"></a>`properties.message.sections` | mail | global+domain | ["summary","scoring","headers","attachments","actions"] | plain |  | yes | Sections of the message dialog: summary, scoring, headers, attachments, actions |
| <a id="properties.remotelocation.visibility"></a>`properties.remoteLocation.visibility` | mail | global+domain | "masked-host" | plain |  | yes | Server location shown to users: full, masked host, path only, or hidden |
| <a id="properties.headers.raw"></a>`properties.headers.raw` | mail | global+domain | true | plain |  | yes | Raw message headers in the message dialog |
| <a id="properties.scoring.show"></a>`properties.scoring.show` | mail | global+domain | true | plain |  | yes | Spam score and authentication details in the message dialog |
| <a id="properties.folder.overrides.allowed"></a>`properties.folder.overrides.allowed` | mail | global+domain | ["counters","badgeColour","compactBadge","notifications","sort","threading","previewLines","markReadDelay","replyIdentity","unifiedInbox","hideWhenEmpty","folderColour","markMovedRead","view"] | plain |  | yes | Per-folder overrides users may set: counters, badgeColour, compactBadge, notifications, sort, threading, previewLines, markReadDelay, replyIdentity, unifiedInbox, hideWhenEmpty, folderColour, markMovedRead |
| <a id="properties.folder.notes.enabled"></a>`properties.folder.notes.enabled` | mail | global+domain+user | true | plain |  | yes | Folder notes |
| <a id="properties.folder.notes.maxlength"></a>`properties.folder.notes.maxLength` | mail | global+domain | 2000 | plain |  | yes | Longest folder note, in characters |
| <a id="properties.folder.sizecompute"></a>`properties.folder.sizeCompute` | mail | global+domain | "on-open" | plain |  | yes | When a folder's size on the server is computed: off, when the dialog opens, or in the background |
| <a id="properties.offlineclear.enabled"></a>`properties.offlineClear.enabled` | mail | global+domain | true | plain |  | yes | Clear the offline cache of one folder from its dialog |
| <a id="export.folder.enabled"></a>`export.folder.enabled` | mail | global+domain | true | plain |  | yes | Download a folder as a ZIP |
| <a id="export.folder.format"></a>`export.folder.format` | mail | global+domain | "both" | plain |  | yes | Folder export format: ZIP of .eml files, ZIP with an mbox, or both |
| <a id="export.folder.maxbytes"></a>`export.folder.maxBytes` | mail | global+domain | 2147483648 | plain |  | yes | Largest folder export, in bytes |
| <a id="export.folder.maxmessages"></a>`export.folder.maxMessages` | mail | global+domain | 100000 | plain |  | yes | Most messages in one folder export |
| <a id="export.folder.includesubfolders"></a>`export.folder.includeSubfolders` | mail | global+domain+user | true | plain |  | yes | Folder export includes subfolders by default |
| <a id="export.message.download.enabled"></a>`export.message.download.enabled` | mail | global+domain | true | plain |  | yes | Download a message as .eml, headers only or mbox |
| <a id="export.dialog.enabled"></a>`export.dialog.enabled` | mail | global+domain+user | true | plain |  | yes | Export dialog in the message view and the message menus |
| <a id="export.formats"></a>`export.formats` | mail | global+domain | ["eml","mbox","txt","md","msg","docx","csv","json","pdf"] | plain |  | yes | Formats the export dialog offers: eml, mbox, txt, md, msg, docx, csv, json, pdf |
| <a id="export.defaultformat"></a>`export.defaultFormat` | mail | global+domain+user | "eml" | plain |  | yes | Format the export dialog starts with |
| <a id="export.defaultscope"></a>`export.defaultScope` | mail | global+domain+user | "message" | plain |  | yes | Scope the export dialog starts with, when the context offers it |
| <a id="properties.message.permanentdelete"></a>`properties.message.permanentDelete` | mail | global+domain | "allow" | plain |  | yes | Permanent delete from the message dialog: allow, confirm twice, or deny (a legal hold always denies) |
| <a id="properties.shortcut.enabled"></a>`properties.shortcut.enabled` | mail | global+domain+user | true | plain |  | yes | Keyboard shortcut that opens Properties |
| <a id="properties.shortcut.key"></a>`properties.shortcut.key` | mail | global+domain+user | "Alt+Enter" | plain |  | yes | Key combination that opens Properties |
| <a id="mail.accountunreadbadge"></a>`mail.accountUnreadBadge` | mail | global+domain+user | false | plain |  | yes | Inbox unread count beside the mailbox name in the sidebar head; the mailbox menu always shows per-mailbox counts; per mailbox; optional primary-account inheritance |
| <a id="contacts.avatarmode"></a>`contacts.avatarMode` | contacts | global+domain+user | "initials" | plain |  | yes | local generated avatars or embedded photos from this account contacts; never remote photo requests |
| <a id="contacts.sendericons"></a>`contacts.senderIcons` | contacts | global+domain+user | true | plain |  | yes | bundled sender-domain icons with generated initials fallback; domain hints are not authentication evidence |
| <a id="mail.brandavatars"></a>`mail.brandAvatars` | mail | global+domain+user | true | plain |  | yes | show a bundled brand logo beside the sender (reader and message list) when the From domain or any subdomain of it belongs to a known brand; mail.brandAvatars.requireAuth decides what authentication changes |
| <a id="mail.brandavatars.requireauth"></a>`mail.brandAvatars.requireAuth` | mail | global+domain+user | "known-failure" | plain |  | yes | Sender logo authentication: never = domain match only; known-failure = hide on a known failure; dmarc-or-dkim = aligned DMARC or matching DKIM without a known failure; dmarc = aligned DMARC; always = both aligned DMARC and matching DKIM |
| <a id="contacts.favoritesfirst"></a>`contacts.favoritesFirst` | contacts | global+domain+user | true | plain |  | yes | recipient suggestions list favourite contacts ahead of other matches; a sort preference only, it never hides a suggestion |
| <a id="contacts.savefrommessage.enabled"></a>`contacts.saveFromMessage.enabled` | contacts | global+domain+user | true | plain |  | yes | offer Save contacts from this message in message menus; when off the item is hidden |
| <a id="contacts.savefrommessage.defaultscope"></a>`contacts.saveFromMessage.defaultScope` | contacts | global+domain+user | "sender" | plain |  | yes | which participants of a message are ticked first in the Save contacts dialog: the sender, the sender and Reply-To, or everyone |
| <a id="contacts.savefrommessage.skipautomated"></a>`contacts.saveFromMessage.skipAutomated` | contacts | global+domain+user | true | plain |  | yes | leave no-reply, notification and bounce addresses out of Save contacts unless the user ticks them |
| <a id="contacts.savefrommessage.addnote"></a>`contacts.saveFromMessage.addNote` | contacts | global+domain+user | true | plain |  | yes | add a note recording the date to contacts saved from a message |
| <a id="contacts.savefrommessage.defaultbook"></a>`contacts.saveFromMessage.defaultBook` | contacts | global+domain+user | "default" | plain |  | yes | address book that receives contacts saved from a message: an address book id, or default for the default book |
| <a id="contacts.savesender.enabled"></a>`contacts.saveSender.enabled` | contacts | global+domain+user | true | plain |  | yes | offer the one-click Save sender as contact item in message menus; when off the item is hidden |
| <a id="contacts.savesender.usereplyto"></a>`contacts.saveSender.useReplyTo` | contacts | global+domain+user | false | plain |  | yes | save the Reply-To address instead of From for mailing-list and notification senders |
| <a id="reader.actions.reply"></a>`reader.actions.reply` | reader | global+domain+user | "toolbar" | plain |  | yes | where the reply reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.reply-all"></a>`reader.actions.reply-all` | reader | global+domain+user | "toolbar" | plain |  | yes | where the reply all reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.forward"></a>`reader.actions.forward` | reader | global+domain+user | "toolbar" | plain |  | yes | where the forward reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.edit-draft"></a>`reader.actions.edit-draft` | reader | global+domain+user | "toolbar" | plain |  | yes | where the edit draft reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.view-draft"></a>`reader.actions.view-draft` | reader | global+domain+user | "toolbar" | plain |  | yes | where the view reply draft reader action appears: toolbar, More menu, or hidden |
| <a id="reader.actions.open-draft"></a>`reader.actions.open-draft` | reader | global+domain+user | "toolbar" | plain |  | yes | where the open reply draft reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.delete"></a>`reader.actions.delete` | reader | global+domain+user | "toolbar" | plain |  | yes | where the delete reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.archive"></a>`reader.actions.archive` | reader | global+domain+user | "toolbar" | plain |  | yes | where the archive reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.move"></a>`reader.actions.move` | reader | global+domain+user | "toolbar" | plain |  | yes | where the move reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.conversation"></a>`reader.actions.conversation` | reader | global+domain+user | "toolbar" | plain |  | yes | where the view conversation reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.links"></a>`reader.actions.links` | reader | global+domain+user | "toolbar" | plain |  | yes | where the review links reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.read"></a>`reader.actions.read` | reader | global+domain+user | "toolbar" | plain |  | yes | where the read / unread reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.flag"></a>`reader.actions.flag` | reader | global+domain+user | "toolbar" | plain |  | yes | where the flag / unflag reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.pin"></a>`reader.actions.pin` | reader | global+domain+user | "toolbar" | plain |  | yes | where the pin / unpin reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.spam"></a>`reader.actions.spam` | reader | global+domain+user | "toolbar" | plain |  | yes | where the mark as spam reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.security"></a>`reader.actions.security` | reader | global+domain+user | "toolbar" | plain |  | yes | where the security mode reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.headers"></a>`reader.actions.headers` | reader | global+domain+user | "toolbar" | plain |  | yes | where the raw headers reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.delete-sender"></a>`reader.actions.delete-sender` | reader | global+domain+user | "hidden" | plain |  | yes | where the delete sender reader action appears; hidden by default and requires the administrator capability |
| <a id="reader.actions.attachments"></a>`reader.actions.attachments` | reader | global+domain+user | "menu" | plain |  | yes | placement of the attachment table reader action |
| <a id="reader.actions.create-task"></a>`reader.actions.create-task` | reader | global+domain+user | "menu" | plain |  | yes | placement of create task from message reader action |
| <a id="reader.actions.finish-followup"></a>`reader.actions.finish-followup` | reader | global+domain+user | "menu" | plain |  | yes | where the finish follow-up reader action appears: toolbar, More menu, or hidden |
| <a id="reader.actions.sweep"></a>`reader.actions.sweep` | reader | global+domain+user | "toolbar" | plain |  | yes | where the sweep sender reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.print"></a>`reader.actions.print` | reader | global+domain+user | "toolbar" | plain |  | yes | where the print reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.export"></a>`reader.actions.export` | reader | global+domain+user | "toolbar" | plain |  | yes | where the export reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.properties"></a>`reader.actions.properties` | reader | global+domain+user | "toolbar" | plain |  | yes | where the message properties reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.zoom"></a>`reader.actions.zoom` | reader | global+domain+user | "toolbar" | plain |  | yes | where the zoom reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.search"></a>`reader.actions.search` | reader | global+domain+user | "toolbar" | plain |  | yes | where the related search reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.colors"></a>`reader.actions.colors` | reader | global+domain+user | "toolbar" | plain |  | yes | where the message colors reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.save-sender"></a>`reader.actions.save-sender` | reader | global+domain+user | "menu" | plain |  | yes | where the save sender reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.save-contacts"></a>`reader.actions.save-contacts` | reader | global+domain+user | "menu" | plain |  | yes | where the save message contacts reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.focus-focused"></a>`reader.actions.focus-focused` | reader | global+domain+user | "menu" | plain |  | yes | where the move to focused reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.focus-other"></a>`reader.actions.focus-other` | reader | global+domain+user | "menu" | plain |  | yes | where the move to other reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.not-spam"></a>`reader.actions.not-spam` | reader | global+domain+user | "menu" | plain |  | yes | where the not spam reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.view-source"></a>`reader.actions.view-source` | reader | global+domain+user | "menu" | plain |  | yes | where the view message source reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.create-filter"></a>`reader.actions.create-filter` | reader | global+domain+user | "menu" | plain |  | yes | where the create filter reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actions.block-sender"></a>`reader.actions.block-sender` | reader | global+domain+user | "menu" | plain |  | yes | where the block sender reader action appears: toolbar, More menu, or hidden; permissions still apply |
| <a id="reader.actionstyle"></a>`reader.actionStyle` | reader | global+domain+user | "icons" | plain |  | yes | compact reader actions or icons with visible labels |
| <a id="reader.colormode"></a>`reader.colorMode` | reader | global+domain+user | "auto" | plain |  | yes | message color adaptation inside the isolated reader |
| <a id="reader.fontsize"></a>`reader.fontSize` | reader | global+domain+user | 14 | plain |  | yes | message reading font size in pixels |
| <a id="reader.lineheight"></a>`reader.lineHeight` | reader | global+domain+user | 1.6 | plain |  | yes | message reading line height |
| <a id="reader.contentwidth"></a>`reader.contentWidth` | reader | global+domain+user | "full" | plain |  | yes | message content width |
| <a id="reader.loading"></a>`reader.loading` | reader | global+domain+user | "skeleton" | plain |  | yes | message loading appearance |
| <a id="reader.loadingdelayms"></a>`reader.loadingDelayMs` | reader | global+domain+user | 120 | plain |  | yes | delay before showing message loading feedback |
| <a id="reader.zoom"></a>`reader.zoom` | reader | global+domain+user | 100 | plain |  | yes | message body zoom in percent; the reader snaps it to its zoom steps |
| <a id="reader.autohideheader"></a>`reader.autoHideHeader` | reader | global+domain+user | false | plain |  | yes | open messages with sender, recipient and metadata details collapsed; the subject and actions stay visible and details can be expanded |
| <a id="reader.scrollhideheader"></a>`reader.scrollHideHeader` | reader | global+domain+user | true | plain |  | yes | Compact sender, recipient and message details on downward reader scroll and restore them on upward scroll |
| <a id="reader.scrollhideattachments"></a>`reader.scrollHideAttachments` | reader | global+domain+user | true | plain |  | yes | Hide the attachment bar on downward reader scroll and restore it on upward scroll |
| <a id="reader.scrollhideremoteimages"></a>`reader.scrollHideRemoteImages` | reader | global+domain+user | true | plain |  | yes | Hide remote image controls on downward reader scroll and restore them on upward scroll |
| <a id="reader.scrollhidelinkedfiles"></a>`reader.scrollHideLinkedFiles` | reader | global+domain+user | true | plain |  | yes | Hide external link and linked file controls on downward reader scroll and restore them on upward scroll |
| <a id="reader.attachmentscollapsed"></a>`reader.attachmentsCollapsed` | reader | global+domain+user | true | plain |  | yes | start the reader's attachments bar collapsed (t110) |
| <a id="attachments.bar.searchandtable"></a>`attachments.bar.searchAndTable` | reader | global+domain+user | true | plain |  | yes | show search and table controls on the attachments bar |
| <a id="attachments.bar.clicktotoggle"></a>`attachments.bar.clickToToggle` | reader | global+domain+user | true | plain |  | yes | clicking anywhere on the reader's attachments bar header expands or collapses it |
| <a id="attachments.bar.showdownloadbuttons"></a>`attachments.bar.showDownloadButtons` | reader | global+domain+user | "hover" | plain |  | yes | when each attachment shows its download button |
| <a id="attachments.bar.downloadall"></a>`attachments.bar.downloadAll` | reader | global+domain+user | true | plain |  | yes | offer a Download all button on the reader's attachments bar |
| <a id="attachments.bar.zipinlineimages"></a>`attachments.bar.zipInlineImages` | reader | global+domain+user | false | plain |  | yes | include inline (cid) images in the attachments bar's Download all ZIP |
| <a id="attachments.bar.tooltip.showname"></a>`attachments.bar.tooltip.showName` | reader | global+domain+user | true | plain |  | yes | Show the full file name in each attachment tooltip |
| <a id="attachments.bar.tooltip.showsize"></a>`attachments.bar.tooltip.showSize` | reader | global+domain+user | true | plain |  | yes | Show the file size in each attachment tooltip |
| <a id="attachments.bar.tooltip.showtype"></a>`attachments.bar.tooltip.showType` | reader | global+domain+user | true | plain |  | yes | Show the reported file type in each attachment tooltip |
| <a id="web.i18n.retainedlocales"></a>`web.i18n.retainedLocales` | interface | global | 3 | plain |  | yes | Maximum parsed translation locales retained in browser RAM, including pinned active and English fallback; applies on fresh bootstrap/foreground refresh |
| <a id="web.i18n.concurrentloads"></a>`web.i18n.concurrentLoads` | interface | global | 4 | plain |  | yes | Maximum simultaneous lazy translation loads; identical pending catalog loads share one result |
| <a id="web.assets.cache.compression.enabled"></a>`web.assets.cache.compression.enabled` | interface | global | true | plain |  | yes | Negotiate public static gzip/Brotli variants; codec work occurs only in bounded cache-miss workers; private HTML, APIs and streams are excluded |
| <a id="web.assets.cache.compression.brotli"></a>`web.assets.cache.compression.brotli` | interface | global | true | plain |  | yes | Allow Brotli for public static assets, preferring it on equal client quality; gzip and identity remain available |
| <a id="web.assets.cache.compression.minbytes"></a>`web.assets.cache.compression.minBytes` | interface | global | 1024 | plain |  | yes | Minimum raw static size for encoded variants; only variants saving at least five percent and 128 bytes are retained under the existing cache budget |
| <a id="web.assets.cache.enabled"></a>`web.assets.cache.enabled` | interface | global | true | plain |  | yes | Retain only public static representations in bounded process RAM; never cache mail/API or dynamic final HTML |
| <a id="web.assets.cache.budgetmib"></a>`web.assets.cache.budgetMiB` | interface | global | 128 | plain |  | yes | Owned resident cache payload budget in MiB, excluding in-flight responses and already embedded static bytes; not a process RSS limit |
| <a id="web.assets.cache.maxfilemib"></a>`web.assets.cache.maxFileMiB` | interface | global | 8 | plain |  | yes | Largest owned static payload retained per entry; capped by the aggregate budget; larger files still use bounded loader admission |
| <a id="web.assets.cache.maxentries"></a>`web.assets.cache.maxEntries` | interface | global | 4096 | plain |  | yes | Maximum retained static representation entries, including metadata-only references to embedded files |
| <a id="web.assets.cache.revalidateseconds"></a>`web.assets.cache.revalidateSeconds` | interface | global | 1 | plain |  | yes | Maximum age of deployed unhashed and retained asset bytes before a length/mtime check or reload, including shell and service worker; content-hashed and embedded build bytes remain immutable |
| <a id="web.assets.cache.preload"></a>`web.assets.cache.preload` | interface | global | "app" | plain |  | yes | Background preload: off, shell only, shell plus bounded core assets, or app (shell, service worker, manifest, every content-hashed script, stylesheet and WebAssembly module, and the en catalogs); foreground loads take priority |
| <a id="performance.preparedmail"></a>`performance.preparedMail` | maintenance | global | {"enabled":false,"budgetMiB":64,"maxEntries":256,"maxAccounts":128,"idleSeconds":30} | plain |  | yes | Bounded prepared metadata DATA cache; apply from published global policy before preparation and verify with final policy fence; defaults are not a sizing claim for 10,000 users |
| <a id="search.ramcache.totalmib"></a>`search.ramCache.totalMiB` | maintenance | global | 256 | plain |  | yes | Total RAM search-index file budget per server process in MiB; zero disables the cache |
| <a id="search.ramcache.accountmib"></a>`search.ramCache.accountMiB` | maintenance | global+domain+admin_user | 0 | plain |  | yes | RAM search-index file limit per account in MiB; zero disables it for this account |
| <a id="search.ramcache.idleseconds"></a>`search.ramCache.idleSeconds` | maintenance | global+domain+admin_user | 300 | plain |  | yes | Seconds a RAM search index may remain idle before eviction |
| <a id="search.ramcache.minqueries"></a>`search.ramCache.minQueries` | maintenance | global+domain+admin_user | 2 | plain |  | yes | Number of repeated indexed searches required before building a RAM copy |
| <a id="web.prefetch.enabled"></a>`web.prefetch.enabled` | interface | global | true | plain |  | yes | Allow speculative mailbox/module/catalog prefetch; demanded navigation remains available |
| <a id="web.prefetch.modules"></a>`web.prefetch.modules` | interface | global | false | plain |  | yes | Preload unopened Settings, Compose/editor and PIM modules while idle; off by default to reduce startup JavaScript. Reader catalog and mail-data prefetch keep their own controls |
| <a id="web.prefetch.idledelayms"></a>`web.prefetch.idleDelayMs` | interface | global | 2500 | plain |  | yes | Milliseconds after an authenticated mail session before scheduling optional idle prefetch |
| <a id="web.offline.precachemode"></a>`web.offline.precacheMode` | offline | global | "app" | plain |  | yes | Service worker install set: app (default) installs what an offline start into the mailbox needs (sign-in, mailbox, reading, compose, their workers and the sanitizer); all also installs every other script, stylesheet, app translation pack and PDF.js file; core is the former name of app. Other files are stored on first use |
| <a id="web.offline.precacheconcurrency"></a>`web.offline.precacheConcurrency` | offline | global | 4 | plain |  | yes | Maximum parallel service worker install asset fetches; changed values apply at the next worker installation |
| <a id="web.offline.respectsavedata"></a>`web.offline.respectSaveData` | offline | global | true | plain |  | yes | Use core prewarm when the browser advertises SaveData; cached bytes retain manifest integrity checks |
| <a id="ui.language"></a>`ui.language` | time | global+domain+user | "browser" | plain |  | yes | web client locale (cached in localStorage mw.locale) |
| <a id="ui.notifynewversion"></a>`ui.notifyNewVersion` | interface | global+domain+user | true | plain |  | yes | show a toast when a newer version of the web app has been deployed |
| <a id="ui.undohistorysize"></a>`ui.undoHistorySize` | interface | global+domain+user | 50 | plain |  | yes | how many recent mail actions the Undo and Redo buttons remember (0 turns them off) |
| <a id="ui.undohistorymax"></a>`ui.undoHistoryMax` | interface | global | 200 | plain |  | yes | most recent mail actions any user may keep in the Undo and Redo history |
| <a id="mail.unifiedaccount.accounts"></a>`mail.unifiedAccount.accounts` | mail | global+domain+user | ["*"] | plain |  | yes | Included virtual-account keys: primary or verified link IDs; * includes all accounts within administrator bounds |
| <a id="mail.unifiedaccount.folders"></a>`mail.unifiedAccount.folders` | mail | global+domain+user | ["*"] | plain |  | yes | Included folders as JSON [account key, folder ID], or role:inbox etc; * includes all folders within administrator bounds |
| <a id="mail.unifiedaccount.allowedaccounts"></a>`mail.unifiedAccount.allowedAccounts` | mail | global+domain+admin_user | ["*"] | plain |  | yes | Administrator bound for unified accounts: primary or verified link IDs; * allows all; empty allows none |
| <a id="mail.unifiedaccount.allowedfolders"></a>`mail.unifiedAccount.allowedFolders` | mail | global+domain+admin_user | ["*"] | plain |  | yes | Administrator bound for unified folders: JSON [account key,folder ID] or role:inbox etc; * allows all; empty allows none |
| <a id="mail.unifiedaccount.openfirst"></a>`mail.unifiedAccount.openFirst` | mail | global+domain+user | false | plain |  | yes | Open the unified virtual account first when linked mailboxes are available and more than one account is usable |
| <a id="mail.unifiedaccount.name"></a>`mail.unifiedAccount.name` | mail | global+domain+user | "" | plain |  | yes | Display name of the unified virtual account; empty uses the translated default |
| <a id="mail.unifiedaccount.avatar"></a>`mail.unifiedAccount.avatar` | mail | global+domain+user | "" | plain |  | yes | Unified virtual-account avatar as a bounded JSON letter or icon specification; empty uses the default |
| <a id="accounts.preloadlinked"></a>`accounts.preloadLinked` | accounts | global+domain+user | true | plain |  | yes | Preload verified linked mailbox folders and recent messages within the session cache for faster switching; requires mail.cache.enabled |
| <a id="accounts.showconnectionstatus"></a>`accounts.showConnectionStatus` | accounts | global+domain+user | false | plain |  | yes | Show a compact connection status icon beside mailbox names; status remains available in Linked mailboxes settings when hidden |
| <a id="accounts.showfoldercountsonhover"></a>`accounts.showFolderCountsOnHover` | accounts | global+domain+user | false | plain |  | yes | Show Inbox, Spam, and notification folder counts after hovering over a mailbox in the account picker |
| <a id="mail.unifiedaccount.groups"></a>`mail.unifiedAccount.groups` | mail | global+domain+user | "[]" | plain |  | yes | Up to 16 named virtual mailbox groups with independent account and folder selections, bounded by administrator policy |
| <a id="mail.unifiedaccount.primarygroup"></a>`mail.unifiedAccount.primaryGroup` | mail | global+domain+user | "" | plain |  | yes | Virtual mailbox group to open first; empty selects the default virtual mailbox |
| <a id="accounts.settings.inheritgroups"></a>`accounts.settings.inheritGroups` | folders | global+domain+user | [] | plain |  | yes | linked mailbox preference groups inherited from the verified primary account when no local override or administrator policy applies |
| <a id="mail.unifiedaccount"></a>`mail.unifiedAccount` | folders | global+domain+user | false | plain |  | yes | offer a separate unified virtual account with combined folders in the account selector |
| <a id="mail.unifiedinbox"></a>`mail.unifiedInbox` | folders | global+domain+user | false | plain |  | yes | show a unified mail view across the primary and ready linked mailboxes |
| <a id="mail.crossaccounttransfer"></a>`mail.crossAccountTransfer` | folders | global+domain+user | false | plain |  | yes | show copy and move actions between linked mailbox accounts |
| <a id="folders.hideempty"></a>`folders.hideEmpty` | folders | global+domain+user | false | plain |  | yes | hide empty folders in the sidebar; per-folder overrides apply unless the setting is locked |
| <a id="folders.colour"></a>`folders.colour` | folders | global+domain+user | "" | plain |  | yes | default folder icon and name colour as #RRGGBB; empty follows the theme |
| <a id="folders.reorder.enabled"></a>`folders.reorder.enabled` | folders | global+domain+user | true | plain |  | yes | let users rearrange folders in the sidebar and in Settings by drag and drop |
| <a id="folders.reorder.allownesting"></a>`folders.reorder.allowNesting` | folders | global+domain | true | plain |  | yes | let users move a folder under another folder or back to the top level |
| <a id="folders.reorder.allowservermove"></a>`folders.reorder.allowServerMove` | folders | global+domain | true | plain |  | yes | let users change a folders real parent on the mail server when they nest it |
| <a id="folders.reorder.allowsystemfolders"></a>`folders.reorder.allowSystemFolders` | folders | global+domain | false | plain |  | yes | let users drag system folders (Inbox, Drafts, Sent, Junk, Trash, Archive) to reorder them |
| <a id="folders.reorder.maxdepth"></a>`folders.reorder.maxDepth` | folders | global+domain | 8 | plain |  | yes | deepest level of folder nesting the sidebar allows when users drag folders |
| <a id="folders.order.locked"></a>`folders.order.locked` | folders | global+domain | false | plain |  | yes | fix the folder order for everyone: drag and drop and the Move commands are off |
| <a id="folders.pinned.admin"></a>`folders.pinned.admin` | folders | global+domain | [] | plain |  | yes | folders pinned at the top of every users sidebar (role:<role> or a folder path); users cannot unpin or move them |
| <a id="folders.pinned.hidefromtree"></a>`folders.pinned.hideFromTree` | folders | global+domain | false | plain |  | yes | hide a pinned folder that has no subfolders from the folder tree, showing it only in the Pinned group |
| <a id="folders.order.default"></a>`folders.order.default` | folders | global+domain | [] | plain |  | yes | the order folders start in for users with no order of their own (role:<role> or a folder path, first to last) |
| <a id="folders.newfolderplacement"></a>`folders.newFolderPlacement` | folders | global+domain+user | "end" | plain |  | yes | where a folder that appears on the server is placed among its siblings |
| <a id="ui.bar.mailtopbar"></a>`ui.bar.mailTopBar` | interface | global+domain+user | "pinned" | plain |  | yes | mail top bar: always shown, or auto-hidden behind a slim handle |
| <a id="ui.bar.workspacetabs"></a>`ui.bar.workspaceTabs` | interface | global+domain+user | "pinned" | plain |  | yes | workspace tab strip: always shown, or auto-hidden behind a slim handle |
| <a id="ui.bar.mailribbon"></a>`ui.bar.mailRibbon` | interface | global+domain+user | "pinned" | plain |  | yes | mail ribbon (ribbon layout): always shown, or only its tab names |
| <a id="ui.bar.composerribbon"></a>`ui.bar.composerRibbon` | interface | global+domain+user | "pinned" | plain |  | yes | composer ribbon: always shown, or only its tab names |
| <a id="appearance.theme"></a>`appearance.theme` | appearance | global+domain+user | "dark" | plain |  | yes | appearance blob theme/lightTheme/darkTheme; deployment default |
| <a id="appearance.accent"></a>`appearance.accent` | appearance | global+domain+user | "" | plain |  | yes | appearance blob accentId (empty = the theme's own) |
| <a id="appearance.badgecolor"></a>`appearance.badgeColor` | appearance | global+domain+user | "default" | plain |  | yes | appearance blob badgeColor: unread-count badge colour (default = the theme's signal colour; accent-lighter/accent-darker = the accent 0.2 OKLCH L lighter/darker) |
| <a id="appearance.density"></a>`appearance.density` | appearance | global+domain+user | "cozy" | plain |  | yes | appearance blob density |
| <a id="appearance.font"></a>`appearance.font` | appearance | global+domain+user | "default" | plain |  | yes | self-hosted interface font; account choice or administrator default/lock |
| <a id="appearance.uiscale"></a>`appearance.uiScale` | appearance | global+domain+user | 100 | plain |  | yes | App-wide interface scale in percent, including buttons, spacing and text; independent of message zoom |
| <a id="appearance.fontsize"></a>`appearance.fontSize` | appearance | global+domain+user | 14 | plain |  | yes | interface font size in pixels |
| <a id="appearance.fontweight"></a>`appearance.fontWeight` | appearance | global+domain+user | "400" | plain |  | yes | interface base font weight; emphasized text keeps its hierarchy |
| <a id="appearance.fontcolor"></a>`appearance.fontColor` | appearance | global+domain+user | "" | plain |  | yes | interface text color as #RRGGBB; empty follows theme |
| <a id="appearance.lowcontrast"></a>`appearance.lowContrast` | appearance | global+domain+user | false | plain |  | yes | soften interface text contrast |
| <a id="mail.messageliststyle"></a>`mail.messageListStyle` | mail | global+domain+user | "cards" | plain |  | yes | message list cards or Gmail-style rows with column headings |
| <a id="mail.messagelistorder"></a>`mail.messageListOrder` | mail | global+domain+user | "newest" | plain |  | yes | message list ordering |
| <a id="mail.conversations.allowed"></a>`mail.conversations.allowed` | mail | global+domain | true | plain |  | yes | Make conversation threading available; users still opt in separately |
| <a id="mail.conversations.enabled"></a>`mail.conversations.enabled` | mail | global+domain+user | false | plain |  | yes | Group related replies into expandable conversations independently of category grouping |
| <a id="mail.messagelistgroup"></a>`mail.messageListGroup` | mail | global+domain+user | "none" | plain |  | yes | message list grouping |
| <a id="mail.list.pagesize"></a>`mail.list.pageSize` | mail | global+domain+user | 50 | plain |  | yes | messages fetched per page when the message list is scrolled |
| <a id="mail.search.defaultscope"></a>`mail.search.defaultScope` | mail | global+domain+user | "current" | plain |  | yes | Default scope for a new normal mail search: current folder or all folders; explicit search scope choices remain available |
| <a id="mail.messagelistcolumns"></a>`mail.messageListColumns` | mail | global+domain+user | ["sender","subject","received"] | plain |  | yes | Visible message table columns in display order |
| <a id="mail.messagelistfilterquery"></a>`mail.messageListFilterQuery` | mail | global+domain+user | "" | plain |  | yes | Mail search expression applied with the folder view filter; never widens folder or account authority |
| <a id="mail.messagelistfilter"></a>`mail.messageListFilter` | mail | global+domain+user | "all" | plain |  | yes | Default folder view filter; applies to server queries |
| <a id="mail.messagelistfont"></a>`mail.messageListFont` | mail | global+domain+user | "inherit" | plain |  | yes | Message list font family |
| <a id="mail.messagelistfontsize"></a>`mail.messageListFontSize` | mail | global+domain+user | 14 | plain |  | yes | Message list font size in CSS pixels |
| <a id="mail.messagelistrowspacing"></a>`mail.messageListRowSpacing` | mail | global+domain+user | 0 | plain |  | yes | Additional vertical padding on each side of message rows |
| <a id="mail.messagelisthighlight"></a>`mail.messageListHighlight` | mail | global+domain+user | "default" | plain |  | yes | Which messages receive a background highlight |
| <a id="mail.readingpane"></a>`mail.readingPane` | mail | global+domain+user | "right" | plain |  | yes | Reading pane position; can be overridden per folder unless locked |
| <a id="mail.messagelistwidth"></a>`mail.messageListWidth` | mail | global+domain+user | 340 | plain |  | yes | Message list width next to the reading pane in CSS pixels |
| <a id="mail.messagelistheight"></a>`mail.messageListHeight` | mail | global+domain+user | 320 | plain |  | yes | Message list height above the reading pane in CSS pixels |
| <a id="mail.messagelistcolumnwidth.sender"></a>`mail.messageListColumnWidth.sender` | mail | global+domain+user | 180 | plain |  | yes | Message table sender column width in CSS pixels |
| <a id="mail.messagelistcolumnwidth.subject"></a>`mail.messageListColumnWidth.subject` | mail | global+domain+user | 300 | plain |  | yes | Message table subject column width in CSS pixels |
| <a id="mail.messagelistcolumnwidth.received"></a>`mail.messageListColumnWidth.received` | mail | global+domain+user | 180 | plain |  | yes | Message table received column width in CSS pixels |
| <a id="mail.messagelistcolumnwidth.sent"></a>`mail.messageListColumnWidth.sent` | mail | global+domain+user | 180 | plain |  | yes | Message table sent column width in CSS pixels |
| <a id="mail.messagelistcolumnwidth.to"></a>`mail.messageListColumnWidth.to` | mail | global+domain+user | 180 | plain |  | yes | Message table to column width in CSS pixels |
| <a id="mail.messagelistcolumnwidth.size"></a>`mail.messageListColumnWidth.size` | mail | global+domain+user | 90 | plain |  | yes | Message table size column width in CSS pixels |
| <a id="mail.messagelistcolumnwidth.importance"></a>`mail.messageListColumnWidth.importance` | mail | global+domain+user | 90 | plain |  | yes | Message table importance column width in CSS pixels |
| <a id="folders.usersectioncollapsible"></a>`folders.userSectionCollapsible` | folders | global+domain+user | true | plain |  | yes | Allow collapsing the user-folders section; disabled keeps it expanded |
| <a id="mail.messagelistpreviewlines"></a>`mail.messageListPreviewLines` | mail | global+domain+user | 1 | plain |  | yes | Message body preview lines: 0 hides previews; 1 to 5 wrap and size list rows accordingly |
| <a id="mail.messagelistpreview"></a>`mail.messageListPreview` | mail | global+domain+user | true | plain |  | yes | show body snippets in message list |
| <a id="mail.aftermove"></a>`mail.afterMove` | mail | global+domain+user | "keep" | plain |  | yes | reader behavior after a successful move: keep, next, previous, or close |
| <a id="mail.afterdelete"></a>`mail.afterDelete` | mail | global+domain+user | "next" | plain |  | yes | message shown after deleting the open message |
| <a id="reader.attachmentsatend"></a>`reader.attachmentsAtEnd` | reader | global+domain+user | false | plain |  | yes | show attachments after the message body |
| <a id="appearance.leetspeak"></a>`appearance.leetspeak` | appearance | global+domain+user | false | plain |  | yes | optional leetspeak presentation for interface and message reading; stored text and submitted values stay unchanged |
| <a id="appearance.brandname"></a>`appearance.brandName` | appearance | global | "Mailwoman" | plain |  | yes | public config brand name |
| <a id="login.showdomainhint"></a>`login.showDomainHint` | appearance | global | false | plain |  | yes | public config preferred-domain hint visibility |
| <a id="login.remembersignins"></a>`login.rememberSignins` | appearance | global | true | plain |  | yes | allow this browser to remember successful sign-in addresses; never credentials |
| <a id="login.showrememberedhint"></a>`login.showRememberedHint` | appearance | global | false | plain |  | yes | show explanatory text for remembered sign-in addresses |
| <a id="login.showaccounthelpnotice"></a>`login.showAccountHelpNotice` | appearance | global+domain | false | plain |  | yes | show optional account-help notice after a refused sign-in |
| <a id="login.notice"></a>`login.notice` | appearance | global | null | plain |  | yes | public config sign-in notice |
| <a id="receipts.scheduleallowed"></a>`receipts.scheduleAllowed` | mail | global+domain | false | plain |  | yes | allow scheduled read receipts for individual messages or senders |
| <a id="receipts.dsnallowed"></a>`receipts.dsnAllowed` | mail | global+domain+admin_user | true | plain |  | yes | Allow delivery status notification requests at SMTP submission |
| <a id="mail.readreceipts"></a>`mail.readReceipts` | mail | global+domain+user | "ask" | plain |  | yes | mdn_policy:<account> (MDN/send) |
| <a id="mail.opentracking"></a>`mail.openTracking` | mail | global+domain+user | false | plain |  | yes | Default outgoing open tracking for new messages; a locked false value also forbids token minting and recording |
| <a id="notifications.pushallowed"></a>`notifications.pushAllowed` | notifications | global+domain | true | plain |  | yes | account-authorized push registration and delivery |
| <a id="sync.headerswindow"></a>`sync.headersWindow` | offline | global+domain+user | "90" | plain |  | yes | Headers to synchronize for offline use: 30, 90 or 365 days, or all available mail within the storage budget |
| <a id="sync.bodies"></a>`sync.bodies` | offline | global+domain+user | "on-demand" | plain |  | yes | Fetch message bodies when opened or prefetch them for offline reading |
| <a id="sync.attachments"></a>`sync.attachments` | offline | global+domain+user | "on-demand" | plain |  | yes | Cache attachments when opened, prefetch inline images, or prefetch all permitted attachments |
| <a id="offline.eviction"></a>`offline.eviction` | offline | global+domain+user | "lru" | plain |  | yes | Evict least recently used or oldest read-cache entries, or keep existing entries until explicitly purged |
| <a id="offline.enabled"></a>`offline.enabled` | privacy | global+domain+user | false | plain |  | yes | Keep encrypted mail and PIM snapshots on this device for offline startup, reading and queued work |
| <a id="offline.persistentstorageallowed"></a>`offline.persistentStorageAllowed` | offline | global+domain | true | plain |  | yes | explicit browser persistent-storage permission request |
| <a id="realtime.actions.enabled"></a>`realtime.actions.enabled` | notifications | global+domain | true | plain |  | yes | Allow authenticated JSON mailbox and settings actions over WebSocket; HTTP remains available and all normal security checks apply |
| <a id="realtime.actions.preferwebsocket"></a>`realtime.actions.preferWebSocket` | notifications | global+domain+user | true | plain |  | yes | Prefer WebSocket for supported JSON actions, with HTTP fallback before dispatch when unavailable |
| <a id="notifications.loginsummary.enabled"></a>`notifications.loginSummary.enabled` | notifications | global+domain+user | true | plain |  | yes | Show new Inbox and Spam counts since the last successful mail check. The first check establishes a baseline silently. |
| <a id="notifications.loginsummary.inbox"></a>`notifications.loginSummary.inbox` | notifications | global+domain+user | true | plain |  | yes | Count messages received in the Inbox since the previous check. |
| <a id="notifications.loginsummary.spam"></a>`notifications.loginSummary.spam` | notifications | global+domain+user | true | plain |  | yes | Include a separate Spam count, independently of live spam alerts. |
| <a id="notifications.loginsummary.unreadonly"></a>`notifications.loginSummary.unreadOnly` | notifications | global+domain+user | false | plain |  | yes | Exclude messages already marked as read from the summary. |
| <a id="notifications.loginsummary.linkedaccounts"></a>`notifications.loginSummary.linkedAccounts` | notifications | global+domain+user | true | plain |  | yes | Also check linked mailboxes. Each mailbox uses its own summary preferences and policy. |
| <a id="notifications.loginsummary.quiethours"></a>`notifications.loginSummary.quietHours` | notifications | global+domain+user | true | plain |  | yes | Suppress this summary during configured quiet hours. The check is still recorded. |
| <a id="notifications.loginsummary.showempty"></a>`notifications.loginSummary.showEmpty` | notifications | global+domain+user | false | plain |  | yes | Show the summary even when no new messages were found. |
| <a id="notifications.loginsummary.durationseconds"></a>`notifications.loginSummary.durationSeconds` | notifications | global+domain+user | 15 | plain |  | yes | Seconds the summary stays visible; hover or focus pauses dismissal. |
| <a id="notifications.loginsummary.minimumawayminutes"></a>`notifications.loginSummary.minimumAwayMinutes` | notifications | global+domain+user | 1 | plain |  | yes | Skip the summary after brief reloads or account switches. Zero allows every successful return. |
| <a id="notifications.loginsummary.lookbackdays"></a>`notifications.loginSummary.lookbackDays` | notifications | global+domain+user | 60 | plain |  | yes | Count at most this many days of received mail after a long absence. |
| <a id="notifications.incoming.onlymatchingrules"></a>`notifications.incoming.onlyMatchingRules` | notifications | global+domain+user | false | plain |  | yes | Only notify received mail matching a Notify content rule; matching mute rules and folder limits always take priority |
| <a id="notifications.incoming.toast"></a>`notifications.incoming.toast` | notifications | global+domain+user | true | plain |  | yes | Show an in-app alert when matching mail arrives. |
| <a id="notifications.incoming.native"></a>`notifications.incoming.native` | notifications | global+domain+user | true | plain |  | yes | Use browser or operating-system notifications. Browser permission is required. |
| <a id="notifications.incoming.tab"></a>`notifications.incoming.tab` | notifications | global+domain+user | false | plain |  | yes | Alternate the tab title until focused or the alert timeout expires. Reduced motion uses a steady indicator. |
| <a id="notifications.incoming.highlight"></a>`notifications.incoming.highlight` | notifications | global+domain+user | true | plain |  | yes | Briefly highlight newly received rows without changing selection. |
| <a id="notifications.incoming.foreground"></a>`notifications.incoming.foreground` | notifications | global+domain+user | false | plain |  | yes | Also show native alerts while this window is being used. |
| <a id="notifications.incoming.includejunk"></a>`notifications.incoming.includeJunk` | notifications | global+domain+user | false | plain |  | yes | Spam is muted unless this is enabled. Folder scope and mute rules still apply. |
| <a id="notifications.incoming.durationseconds"></a>`notifications.incoming.durationSeconds` | notifications | global+domain+user | 15 | plain |  | yes | Seconds before tab attention and row highlights stop (2-120). |
| <a id="notifications.incoming.scope"></a>`notifications.incoming.scope` | notifications | global+domain+user | "received" | plain |  | yes | Choose Inbox only, all received folders, or selected folders. Drafts, Sent and Trash never trigger new-mail alerts. |
| <a id="notifications.events.queued"></a>`notifications.events.queued` | notifications | global+domain+user | "toast" | plain |  | yes | Choose alerts after a message is successfully queued or scheduled. |
| <a id="notifications.events.sent"></a>`notifications.events.sent` | notifications | global+domain+user | "toast" | plain |  | yes | Choose alerts after successful submission. This does not prove recipient delivery. |
| <a id="notifications.events.failed"></a>`notifications.events.failed` | notifications | global+domain+user | "toast" | plain |  | yes | Choose alerts for send failures and uncertain outcomes; the Outbox retains the status. |
| <a id="notifications.events.security"></a>`notifications.events.security` | notifications | global+domain+user | "toast" | plain |  | yes | Choose alerts for new security-centre records. Records remain available when alerts are muted. |
| <a id="notifications.events.update"></a>`notifications.events.update` | notifications | global+domain+user | "toast" | plain |  | yes | Choose alerts when a new application version becomes available. |
| <a id="notifications.toasts.enabled"></a>`notifications.toasts.enabled` | notifications | global+domain+user | true | plain |  | yes | Enable transient in-app alerts. Persistent progress and undo controls stay available. |
| <a id="notifications.toasts.success"></a>`notifications.toasts.success` | notifications | global+domain+user | true | plain |  | yes | Show success confirmations. |
| <a id="notifications.toasts.info"></a>`notifications.toasts.info` | notifications | global+domain+user | true | plain |  | yes | Show informational alerts. |
| <a id="notifications.toasts.warning"></a>`notifications.toasts.warning` | notifications | global+domain+user | true | plain |  | yes | Show transient warnings. |
| <a id="notifications.toasts.error"></a>`notifications.toasts.error` | notifications | global+domain+user | true | plain |  | yes | Show transient error alerts. Errors still remain in their owning views. |
| <a id="notifications.toasts.durationseconds"></a>`notifications.toasts.durationSeconds` | notifications | global+domain+user | 5 | plain |  | yes | Default duration in seconds for ordinary alerts. Timed actions keep their own deadlines. |
| <a id="notifications.toasts.limit"></a>`notifications.toasts.limit` | notifications | global+domain+user | 3 | plain |  | yes | Maximum number of ordinary toasts visible together (1-8). |
| <a id="notifications.toasts.swipe"></a>`notifications.toasts.swipe` | notifications | global+domain+user | true | plain |  | yes | Allow dismissing toasts with a horizontal touch or pen gesture. |
| <a id="offline.requestpersistence"></a>`offline.requestPersistence` | offline | global+domain+user | true | plain |  | yes | When encrypted offline mail is enabled, offer a browser persistence request to protect the cache from automatic eviction. |
| <a id="notifications.incoming.folders"></a>`notifications.incoming.folders` | notifications | global+domain+user | [] | plain |  | yes | Folder IDs included when selected-folder scope is used. |
| <a id="notifications.incoming.mutedfolders"></a>`notifications.incoming.mutedFolders` | notifications | global+domain+user | [] | plain |  | yes | Never alert for messages in these folders, including when a notify rule matches. |
| <a id="notifications.askpermission"></a>`notifications.askPermission` | notifications | global+domain+user | true | plain |  | yes | offer the browser notification permission request to the user |
| <a id="notifications.view.enabled"></a>`notifications.view.enabled` | notifications | global+domain+user | true | plain |  | yes | make the notifications centre view available without changing security alerts or mail notifications |
| <a id="notifications.view.showinsidebar"></a>`notifications.view.showInSidebar` | notifications | global+domain+user | true | plain |  | yes | show the enabled notifications centre in the sidebar |
| <a id="notifications.enabled"></a>`notifications.enabled` | notifications | global+domain+user | false | plain |  | yes | notification rules enabled flag |
| <a id="offline.retentiondays"></a>`offline.retentionDays` | offline | global+domain+user | 30 | plain |  | yes | web device prefs offlineRetentionDays (client clamps) |
| <a id="offline.budgetmb"></a>`offline.budgetMb` | offline | global+domain+user | 250 | plain |  | yes | web device prefs offlineBudgetMb (client clamps) |
| <a id="assistant.enabled"></a>`assistant.enabled` | assistant | global+domain+user | true | plain |  | yes | below the assist_config deployment ceiling and kill switch |
| <a id="assistant.showsettingswhendisabled"></a>`assistant.showSettingsWhenDisabled` | assistant | global+domain+admin_user | false | plain |  | yes | Show the Assistant section in user settings when the Assistant is disabled or unavailable. This does not grant access to the Assistant. |
| <a id="assistant.instructions"></a>`assistant.instructions` | assistant | global+domain+user | "" | plain |  | yes | User assistant policy; administrator defaults and locks apply |
| <a id="assistant.archiveinstructions"></a>`assistant.archiveInstructions` | assistant | global+domain+user | "" | plain |  | yes | User assistant policy; administrator defaults and locks apply |
| <a id="assistant.includemessagecontext"></a>`assistant.includeMessageContext` | assistant | global+domain+user | true | plain |  | yes | User assistant policy; administrator defaults and locks apply |
| <a id="assistant.contextlimit"></a>`assistant.contextLimit` | assistant | global+domain+user | 10 | plain |  | yes | User assistant policy; administrator defaults and locks apply |
| <a id="assistant.historylimit"></a>`assistant.historyLimit` | assistant | global+domain+user | 12 | plain |  | yes | User assistant policy; administrator defaults and locks apply |
| <a id="assistant.allowsearch"></a>`assistant.allowSearch` | assistant | global+domain+user | true | plain |  | yes | User assistant policy; administrator defaults and locks apply |
| <a id="assistant.allowarchive"></a>`assistant.allowArchive` | assistant | global+domain+user | false | plain |  | yes | User assistant policy; administrator defaults and locks apply |
| <a id="assistant.allowsettings"></a>`assistant.allowSettings` | assistant | global+domain+user | false | plain |  | yes | User assistant policy; administrator defaults and locks apply |
| <a id="assistant.allowindexing"></a>`assistant.allowIndexing` | assistant | global+domain+user | false | plain |  | yes | User assistant policy; administrator defaults and locks apply |
| <a id="assistant.allowtriggers"></a>`assistant.allowTriggers` | assistant | global+domain+user | false | plain |  | yes | User assistant policy; administrator defaults and locks apply |
| <a id="assistant.archiverules"></a>`assistant.archiveRules` | assistant | global+domain+user | [] | plain |  | yes | User assistant policy; administrator defaults and locks apply |
| <a id="assistant.triggers"></a>`assistant.triggers` | assistant | global+domain+user | [] | plain |  | yes | User assistant policy; administrator defaults and locks apply |
| <a id="assistant.limits"></a>`assistant.limits` | assistant | global+domain+admin_user | {"requestsPerMinute":0,"requestsPer5h":0,"requestsPerWeek":0,"tokensPer5h":0,"tokensPerWeek":0,"maxOutputTokens":16000} | plain |  | yes | Per-user assistant request and token budgets; fixed UTC five-hour windows and Monday weeks; zero means unlimited |
| <a id="assistant.streaming"></a>`assistant.streaming` | assistant | global+domain+user | true | plain |  | yes | Assistant chat and agent policy; administrator ceilings and mailbox rights still apply |
| <a id="assistant.chathistory"></a>`assistant.chatHistory` | assistant | global+domain+user | true | plain |  | yes | Assistant chat and agent policy; administrator ceilings and mailbox rights still apply |
| <a id="assistant.chathistorydays"></a>`assistant.chatHistoryDays` | assistant | global+domain+user | 30 | plain |  | yes | Assistant chat and agent policy; administrator ceilings and mailbox rights still apply |
| <a id="assistant.maxchattabs"></a>`assistant.maxChatTabs` | assistant | global+domain+user | 8 | plain |  | yes | Assistant chat and agent policy; administrator ceilings and mailbox rights still apply |
| <a id="assistant.allowdictation"></a>`assistant.allowDictation` | assistant | global+domain+user | true | plain |  | yes | Assistant chat and agent policy; administrator ceilings and mailbox rights still apply |
| <a id="assistant.allowfloating"></a>`assistant.allowFloating` | assistant | global+domain+user | true | plain |  | yes | Assistant chat and agent policy; administrator ceilings and mailbox rights still apply |
| <a id="assistant.agentmode"></a>`assistant.agentMode` | assistant | global+domain+user | true | plain |  | yes | Assistant chat and agent policy; administrator ceilings and mailbox rights still apply |
| <a id="assistant.agentgoals"></a>`assistant.agentGoals` | assistant | global+domain+user | true | plain |  | yes | Bounded assistant goal continuation; existing tool rights and confirmations still apply |
| <a id="assistant.agentpersistence"></a>`assistant.agentPersistence` | assistant | global+domain+user | true | plain |  | yes | Encrypted account-scoped assistant goal persistence; restored work requires explicit resume |
| <a id="assistant.activitysummaries"></a>`assistant.activitySummaries` | assistant | global+domain+user | true | plain |  | yes | Show host-recorded assistant activity and task progress, never private reasoning |
| <a id="assistant.allowtasktools"></a>`assistant.allowTaskTools` | assistant | global+domain+user | true | plain |  | yes | Allow local assistant todo and task-chain tools without granting mailbox permissions |
| <a id="assistant.agentgoalmaxturns"></a>`assistant.agentGoalMaxTurns` | assistant | global+domain+user | 20 | plain |  | yes | Maximum model turns per assistant goal |
| <a id="assistant.agentgoalmaxretries"></a>`assistant.agentGoalMaxRetries` | assistant | global+domain+user | 1 | plain |  | yes | Maximum transient-failure retries per assistant goal |
| <a id="assistant.agentgoalretentiondays"></a>`assistant.agentGoalRetentionDays` | assistant | global+domain+user | 30 | plain |  | yes | Encrypted assistant goal retention in days |
| <a id="assistant.configurations"></a>`assistant.configurations` | assistant | global+domain+user | [] | plain |  | yes | Named assistant modes, personalities and requested tool policies; no permission grants or provider reassignment |
| <a id="assistant.activeconfiguration"></a>`assistant.activeConfiguration` | assistant | global+domain+user | "preset:triage" | plain |  | yes | Active built-in or custom assistant configuration; unknown IDs use the triage preset |
| <a id="assistant.skipconfirmations"></a>`assistant.skipConfirmations` | assistant | global+domain+user | false | plain |  | yes | Assistant chat and agent policy; administrator ceilings and mailbox rights still apply |
| <a id="assistant.allowbypass"></a>`assistant.allowBypass` | assistant | global+domain+admin_user | false | plain |  | yes | Assistant chat and agent policy; administrator ceilings and mailbox rights still apply |
| <a id="assistant.allowdestructive"></a>`assistant.allowDestructive` | assistant | global+domain+admin_user | false | plain |  | yes | Assistant chat and agent policy; administrator ceilings and mailbox rights still apply |
| <a id="assistant.allowdelete"></a>`assistant.allowDelete` | assistant | global+domain+user | false | plain |  | yes | Assistant chat and agent policy; administrator ceilings and mailbox rights still apply |
| <a id="assistant.alloworganize"></a>`assistant.allowOrganize` | assistant | global+domain+user | false | plain |  | yes | Assistant chat and agent policy; administrator ceilings and mailbox rights still apply |
| <a id="assistant.allowunsubscribe"></a>`assistant.allowUnsubscribe` | assistant | global+domain+user | false | plain |  | yes | Assistant chat and agent policy; administrator ceilings and mailbox rights still apply |
| <a id="assistant.agentmaxsteps"></a>`assistant.agentMaxSteps` | assistant | global+domain+user | 5 | plain |  | yes | Assistant chat and agent policy; administrator ceilings and mailbox rights still apply |
| <a id="assistant.allowdraft"></a>`assistant.allowDraft` | assistant | global+domain+user | true | plain |  | yes | Assistant tool permission; capability ceilings and mailbox access rights still apply |
| <a id="assistant.allowoutbox"></a>`assistant.allowOutbox` | assistant | global+domain+user | true | plain |  | yes | Assistant tool permission; capability ceilings and mailbox access rights still apply |
| <a id="assistant.allowreadbody"></a>`assistant.allowReadBody` | assistant | global+domain+user | false | plain |  | yes | Assistant tool permission; capability ceilings and mailbox access rights still apply |
| <a id="assist.profile"></a>`assist.profile` | assistant | global+domain+admin_user | "" | plain |  | yes | AI provider profile id; empty = the deployment endpoint (assist_profiles.rs) |
| <a id="upstream.default"></a>`upstream.default` | upstream | global | null | url | `MW_UPSTREAM_DEFAULT` (fallback) | yes | deployment default upstream (domain config wins) |
| <a id="upstream.proxytimeoutsecs"></a>`upstream.proxyTimeoutSecs` | upstream | global | 300 | plain |  | yes | proxy per-request timeout (lib.rs) |
| <a id="signin.antibotmode"></a>`signin.antiBotMode` | signin | global | "off" | plain |  | yes | initial sign-in proof-of-work policy |
| <a id="signin.antibotdifficulty"></a>`signin.antiBotDifficulty` | signin | global | 2000 | plain |  | yes | maximum proof-of-work solver counter |
| <a id="signin.antibotexpirysecs"></a>`signin.antiBotExpirySecs` | signin | global | 180 | plain |  | yes | single-use challenge lifetime |
| <a id="security.spray.enabled"></a>`security.spray.enabled` | security | global | true | plain |  | yes | Count the distinct usernames one source fails with (signin_spray.rs). Only a keyed hash of each username is kept, in memory. |
| <a id="security.spray.windowsecs"></a>`security.spray.windowSecs` | security | global | 900 | plain |  | yes | Window in which one source's failed sign-ins are counted by distinct username. |
| <a id="security.spray.challengeat"></a>`security.spray.challengeAt` | security | global | 10 | plain |  | yes | Distinct failing usernames from one source inside the window that force the proof-of-work challenge for that source. A shared office or university address is not affected by successful sign-ins; only failures count. |
| <a id="security.spray.paceat"></a>`security.spray.paceAt` | security | global | 15 | plain |  | yes | Distinct failing usernames that add extra pacing between attempts from the source. |
| <a id="security.spray.lockat"></a>`security.spray.lockAt` | security | global | 25 | plain |  | yes | Distinct failing usernames that lock the source for security.spray.lockSecs through the existing sign-in lock. |
| <a id="security.spray.pacesecs"></a>`security.spray.paceSecs` | security | global | 10 | plain |  | yes | Seconds between attempts from a source at or above the pacing step. |
| <a id="security.spray.locksecs"></a>`security.spray.lockSecs` | security | global | 900 | plain |  | yes | Length of the temporary lock. |
| <a id="security.spray.knownmultiplier"></a>`security.spray.knownMultiplier` | security | global | 3 | plain |  | yes | Multiplier on the three thresholds for a known source (a recent successful sign-in from the same address). |
| <a id="security.spray.capacity"></a>`security.spray.capacity` | security | global | 20000 | plain |  | yes | Most sources tracked in memory; the least recently active are dropped first. |
| <a id="security.spike.enabled"></a>`security.spike.enabled` | security | global | true | plain |  | yes | Learn a baseline of failed sign-ins and enter heightened mode when the whole instance is far above it (signin_spike.rs). Never locks the instance. |
| <a id="security.spike.multiplierpercent"></a>`security.spike.multiplierPercent` | security | global | 400 | plain |  | yes | A signal counts when it is at least this percentage of its learned baseline (400 = four times). |
| <a id="security.spike.minfailurespermin"></a>`security.spike.minFailuresPerMin` | security | global | 20 | plain |  | yes | Floor: failed sign-ins per minute below which the failure-rate signal never counts. |
| <a id="security.spike.minsources"></a>`security.spike.minSources` | security | global | 10 | plain |  | yes | Floor: distinct failing sources in a five-minute bucket below which that signal never counts. |
| <a id="security.spike.minusernames"></a>`security.spike.minUsernames` | security | global | 30 | plain |  | yes | Floor: distinct failing usernames in a five-minute bucket below which that signal never counts. |
| <a id="security.spike.signalsrequired"></a>`security.spike.signalsRequired` | security | global | 2 | plain |  | yes | Signals that must be over their baseline and floor together. The distributed-spray signature counts as two. |
| <a id="security.spike.warmuphours"></a>`security.spike.warmupHours` | security | global | 48 | plain |  | yes | Hours of observed traffic before heightened mode can start. Until then the baseline only learns. |
| <a id="security.spike.adapthours"></a>`security.spike.adaptHours` | security | global | 168 | plain |  | yes | Time constant of the baseline. Longer absorbs growth more slowly. A spike never updates the baseline. |
| <a id="security.spike.durationsecs"></a>`security.spike.durationSecs` | security | global | 1800 | plain |  | yes | How long heightened mode lasts after the last evidence of a spike. |
| <a id="security.spike.forcechallenge"></a>`security.spike.forceChallenge` | security | global | true | plain |  | yes | In heightened mode, require the proof-of-work challenge for anonymous sign-ins from unknown sources. |
| <a id="security.spike.pacefactorpercent"></a>`security.spike.paceFactorPercent` | security | global | 300 | plain |  | yes | In heightened mode, the sign-in wait for unknown sources as a percentage of the usual wait. |
| <a id="security.sessionbinding.enabled"></a>`security.sessionBinding.enabled` | security | global | true | plain |  | yes | Bind each browser session to a keyed hash of its client attributes (session_binding.rs). Native clients with a bearer token, API keys and protocol clients are exempt. |
| <a id="security.sessionbinding.attributes"></a>`security.sessionBinding.attributes` | security | global | ["browser","os","hints","country"] | plain |  | yes | Attributes bound: browser, os, hints, language, country, network (IPv4 /16, IPv6 /48). Unknown names are ignored. |
| <a id="security.sessionbinding.strictness"></a>`security.sessionBinding.strictness` | security | global | "tolerant" | plain |  | yes | Tolerant accepts browser updates and one soft attribute change; strict needs every bound attribute to match. |
| <a id="security.sessionbinding.webmailaction"></a>`security.sessionBinding.webmailAction` | security | global | "step-up" | plain |  | yes | What a webmail session mismatch does: nothing, record only, require re-authentication, or revoke the session. |
| <a id="security.sessionbinding.adminaction"></a>`security.sessionBinding.adminAction` | security | global | "revoke" | plain |  | yes | What an admin console session mismatch does. |
| <a id="security.theft.enabled"></a>`security.theft.enabled` | security | global | true | plain |  | yes | Session theft detection: rotated-session reuse, impossible travel and concurrent use from different countries. |
| <a id="security.theft.rotationgracesecs"></a>`security.theft.rotationGraceSecs` | security | global | 30 | plain |  | yes | After a session rotates, the old id may be presented again for this long (an in-flight request) before it counts as theft. |
| <a id="security.theft.mintravelsecs"></a>`security.theft.minTravelSecs` | security | global | 3600 | plain |  | yes | A country change sooner than this after the previous request is impossible travel. |
| <a id="security.theft.concurrentuse"></a>`security.theft.concurrentUse` | security | global | "country" | plain |  | yes | Flag one session used alternately from different countries (or networks) within five minutes. |
| <a id="security.theft.webmailaction"></a>`security.theft.webmailAction` | security | global | "step-up" | plain |  | yes | Response to impossible travel or concurrent use on a webmail session. Rotated-session reuse always revokes. |
| <a id="security.theft.adminaction"></a>`security.theft.adminAction` | security | global | "revoke" | plain |  | yes | Response to impossible travel or concurrent use on an admin console session. |
| <a id="security.theft.retentiondays"></a>`security.theft.retentionDays` | security | global | 365 | plain |  | yes | How long rotated-session markers and per-session security state are kept; at least the longest session lifetime. |
| <a id="security.alerts.countrychange"></a>`security.alerts.countryChange` | security | global+domain+user | true | plain |  | yes | Warn when a signed-in session is used from a country it was not started in. Country detection may be inaccurate; VPNs and mobile networks can cause false changes. |
| <a id="security.alerts.countrychangeenabled"></a>`security.alerts.countryChangeEnabled` | security | global | true | plain |  | yes | Global switch for the country-change alert. Off disables it for everyone. |
| <a id="security.alerts.countrychangecooldownsecs"></a>`security.alerts.countryChangeCooldownSecs` | security | global | 300 | plain |  | yes | Minimum time between country-change alerts of one session. Each new country alerts once per session. |
| <a id="security.alerts.countrychangeusermute"></a>`security.alerts.countryChangeUserMute` | security | global | false | plain |  | yes | Whether a user may turn their own country-change alert off. |
| <a id="security.alerts.channels"></a>`security.alerts.channels` | security | global+domain+user | "both" | plain |  | yes | How session security warnings reach the user: in the app, as a message in their own mailbox, or both. |
| <a id="security.alerts.emailenabled"></a>`security.alerts.emailEnabled` | security | global | true | plain |  | yes | Allow session security warnings to be delivered to the user's own mailbox. |
| <a id="security.apikeys.maxlifetimedays"></a>`security.apiKeys.maxLifetimeDays` | security | global+domain+admin_user | 0 | plain |  | yes | Maximum lifetime in days for newly created API and MCP keys. A positive value requires an expiry. |
| <a id="security.alerts.sensitivity"></a>`security.alerts.sensitivity` | security | global+domain+user | "normal" | plain |  | yes | Low only warns on travel and mismatch; normal follows the administrator's actions; high doubles the travel interval and also checks concurrent networks. |
| <a id="security.alerts.noticeretentiondays"></a>`security.alerts.noticeRetentionDays` | security | global | 730 | plain |  | yes | How long in-app security notices are kept per account (at most 20 per account). |
| <a id="security.protection.ratemode"></a>`security.protection.rateMode` | security | global | "off" | plain |  | yes | Off by default. Observe records budget exhaustion without refusal; enforce returns a temporary 429. Existing protocol concurrency limits remain independent. |
| <a id="security.protection.probepathmode"></a>`security.protection.probePathMode` | security | global | "enforce" | plain |  | yes | Enforce by default: recognized foreign admin, CMS and sensitive-file scan paths immediately block the source on its first request for blockSecs. Independent of aggregate and adaptive modes; source exemptions and operator recovery still apply. Observe records without refusing; off disables this path rule. |
| <a id="security.protection.adaptivemode"></a>`security.protection.adaptiveMode` | security | global | "off" | plain |  | yes | Off by default. Observe records explainable typed anomalies and proposed actions; enforce applies bounded temporary throttles or blocks. This is a deterministic counter policy, not an AI classifier. |
| <a id="security.protection.clientrequests"></a>`security.protection.clientRequests` | security | global | 600 | plain |  | yes | Requests per window from one source address that is not signed in, and every sign-in or identity-confirmation request, across replicas. A request with a valid mailbox or admin session uses its own allowance instead. Zero disables this dimension; the source address comes only from the trusted proxy resolver. |
| <a id="security.protection.accountrequests"></a>`security.protection.accountRequests` | security | global | 1800 | plain |  | yes | Requests per window for one signed-in mailbox, across its sessions, devices and addresses and across replicas. Kept above the anonymous allowance so signed-in use has more room than an unknown address. Zero disables this dimension. |
| <a id="security.protection.adminrequests"></a>`security.protection.adminRequests` | security | global | 1200 | plain |  | yes | Requests per window for one signed-in administrator, across replicas. Kept above the anonymous allowance. Zero disables this dimension. |
| <a id="security.protection.ratewindowsecs"></a>`security.protection.rateWindowSecs` | security | global | 60 | plain |  | yes | Fixed request-budget interval. Capacity load shedding and ordinary not-found responses are not adaptive evidence. |
| <a id="security.protection.adaptiveclients"></a>`security.protection.adaptiveClients` | security | global | true | plain |  | yes | Enable this subject dimension when adaptive mode is active. Accounts and administrators are counted only after their identity is verified. |
| <a id="security.protection.adaptiveaccounts"></a>`security.protection.adaptiveAccounts` | security | global | true | plain |  | yes | Enable this subject dimension when adaptive mode is active. Accounts and administrators are counted only after their identity is verified. |
| <a id="security.protection.adaptiveadmins"></a>`security.protection.adaptiveAdmins` | security | global | true | plain |  | yes | Enable this subject dimension when adaptive mode is active. Accounts and administrators are counted only after their identity is verified. |
| <a id="security.protection.shortwindowsecs"></a>`security.protection.shortWindowSecs` | security | global | 300 | plain |  | yes | Rolling observation window. Long windows support hours through thirty days; bucket rounding can retain at most one extra sixty-fourth of a window. |
| <a id="security.protection.shortminimumsamples"></a>`security.protection.shortMinimumSamples` | security | global | 30 | plain |  | yes | Minimum observed normal plus anomalous requests before the ratio trigger applies. The absolute anomaly threshold is independent of this minimum. |
| <a id="security.protection.shortabsoluteanomalies"></a>`security.protection.shortAbsoluteAnomalies` | security | global | 20 | plain |  | yes | Trigger when this many selected anomalies accumulate, even when normal requests dilute the ratio. Zero disables this trigger. |
| <a id="security.protection.shortratiopercent"></a>`security.protection.shortRatioPercent` | security | global | 50 | plain |  | yes | Trigger when selected anomalies reach this percentage after the minimum sample count. Either the absolute or ratio trigger suffices. Zero disables this trigger. |
| <a id="security.protection.longwindowsecs"></a>`security.protection.longWindowSecs` | security | global | 604800 | plain |  | yes | Rolling observation window. Long windows support hours through thirty days; bucket rounding can retain at most one extra sixty-fourth of a window. |
| <a id="security.protection.longminimumsamples"></a>`security.protection.longMinimumSamples` | security | global | 100 | plain |  | yes | Minimum observed normal plus anomalous requests before the ratio trigger applies. The absolute anomaly threshold is independent of this minimum. |
| <a id="security.protection.longabsoluteanomalies"></a>`security.protection.longAbsoluteAnomalies` | security | global | 100 | plain |  | yes | Trigger when this many selected anomalies accumulate, even when normal requests dilute the ratio. Zero disables this trigger. |
| <a id="security.protection.longratiopercent"></a>`security.protection.longRatioPercent` | security | global | 25 | plain |  | yes | Trigger when selected anomalies reach this percentage after the minimum sample count. Either the absolute or ratio trigger suffices. Zero disables this trigger. |
| <a id="security.protection.normalcapperbucket"></a>`security.protection.normalCapPerBucket` | security | global | 1000 | plain |  | yes | Bound the normal baseline learned in each rolling-window bucket. Independent absolute anomaly budgets prevent unlimited valid-request padding from hiding abuse. |
| <a id="security.protection.signals"></a>`security.protection.signals` | security | global | ["malformed","oversized","credential-rejected"] | plain |  | yes | Select authoritative malformed, oversized, credential-rejected, permission-denied, body-deadline or opt-in admin-route-miss observations. Admin route probing excludes entity-not-found responses and static assets; generic status codes, capacity refusals and user-agent strings do not establish abuse. |
| <a id="security.protection.throttlesecs"></a>`security.protection.throttleSecs` | security | global | 3 | plain |  | yes | First threshold crossing starts a fixed throttle deadline. Requests during that deadline do not extend it. |
| <a id="security.protection.blocksecs"></a>`security.protection.blockSecs` | security | global | 300 | plain |  | yes | A later threshold crossing before recovery may escalate to this bounded block. No permanent account lock is created. |
| <a id="security.protection.decaysecs"></a>`security.protection.decaySecs` | security | global | 86400 | plain |  | yes | After this anomaly-free interval and expiry of the current action, escalation returns to its initial stage. Rolling evidence expires according to its configured windows. |
| <a id="security.protection.exemptclients"></a>`security.protection.exemptClients` | security | global | [] | plain |  | yes | Exact IP addresses or CIDR networks exempt only the client dimension. Verified account limits still apply. Use deliberately for shared NAT networks; forwarded addresses are trusted only through configured proxies. |
| <a id="security.protection.exemptaccounts"></a>`security.protection.exemptAccounts` | security | global | [] | plain |  | yes | Exact server-verified mailbox account IDs exempt only their account dimension, never the source-client dimension. Email addresses and caller-supplied account parameters are not identity evidence. |
| <a id="security.protection.exemptadmins"></a>`security.protection.exemptAdmins` | security | global | [] | plain |  | yes | Exact authenticated administrator IDs exempt only their administrator dimension. Existing sign-in failure locks and strict administrator session deadlines remain unchanged. |
| <a id="security.protection.storagefailure"></a>`security.protection.storageFailure` | security | global | "closed" | plain |  | yes | Closed refuses protected work when an enabled enforcement budget cannot be checked. Open temporarily permits it with a bounded operational warning. Observe-only failures never impose an enforcement action. |
| <a id="security.protection.useragentmode"></a>`security.protection.userAgentMode` | security | global | "enforce" | plain |  | yes | Independent protection for self-claimed client classes, enabled by default. Selected bot classes are blocked immediately when userAgentBlockBots is enabled. Missing and uncommon headers use request budgets; claims never authenticate a crawler. |
| <a id="security.protection.useragentblockbots"></a>`security.protection.userAgentBlockBots` | security | global | true | plain |  | yes | Block selected bot, crawler, automation and custom-pattern user-agent claims on their first request. Enabled by default; observe mode records the proposed block, off disables it, and configured scope and exceptions still apply. Missing and uncommon headers retain their request budgets. |
| <a id="security.protection.useragentcategories"></a>`security.protection.userAgentCategories` | security | global | ["missing","uncommon","automation","search","ai-training","ai-search","ai-user"] | plain |  | yes | Enabled header-claim categories. Known browser and mail-client families have no extra user-agent budget; these are not verified crawler identities. |
| <a id="security.protection.useragentweakrequests"></a>`security.protection.userAgentWeakRequests` | security | global | 600 | plain |  | yes | Per-source request allowance for missing and uncommon headers, and for automation/custom-pattern claims when immediate bot blocking is disabled. |
| <a id="security.protection.useragentcrawlerrequests"></a>`security.protection.userAgentCrawlerRequests` | security | global | 300 | plain |  | yes | Per-source request allowance for claimed search, AI training, AI search and user-triggered AI fetchers when immediate bot blocking is disabled. |
| <a id="security.protection.useragentwindowsecs"></a>`security.protection.userAgentWindowSecs` | security | global | 60 | plain |  | yes | User-agent request-budget interval; independent of the legacy rate and adaptive mode switches. |
| <a id="security.protection.useragentmaxaction"></a>`security.protection.userAgentMaxAction` | security | global | "throttle" | plain |  | yes | Maximum escalation for repeated weak user-agent anomalies. Immediate bot blocking is independent of this cap. Request-rate exhaustion always uses a temporary 429. |
| <a id="security.protection.useragentscope"></a>`security.protection.userAgentScope` | security | global | "anonymous" | plain |  | yes | By default only anonymous and sign-in requests receive the extra budget. All includes verified sessions; operator recovery remains available. |
| <a id="security.protection.useragentadaptive"></a>`security.protection.userAgentAdaptive` | security | global | true | plain |  | yes | Combine the extra budget with selected authoritative signals and rolling-window thresholds. Immediate bot blocking is controlled independently by userAgentBlockBots. |
| <a id="security.protection.useragentpatterns"></a>`security.protection.userAgentPatterns` | security | global | [] | plain |  | yes | Additional case-insensitive Rust regular expressions for custom claims, including immediate blocking when userAgentBlockBots is enabled. Compiled with bounded size; no backreferences or lookaround. |
| <a id="security.protection.useragentexceptions"></a>`security.protection.userAgentExceptions` | security | global | [] | plain |  | yes | Case-insensitive regular expressions exempting only the new user-agent dimension, never existing rate, adaptive or sign-in controls. |
| <a id="security.protocol.framingmode"></a>`security.protocol.framingMode` | security | global | "enforce" | plain |  | yes | Request-smuggling class: Content-Length together with Transfer-Encoding, Transfer-Encoding other than exactly chunked (or on HTTP/1.0 and HTTP/2), non-numeric or conflicting Content-Length. Enforce answers 400 and closes the connection; detect only counts. A route-prefix exemption never applies to this class. |
| <a id="security.protocol.hostmode"></a>`security.protocol.hostMode` | security | global | "enforce" | plain |  | yes | Host header syntax: missing on HTTP/1.1, empty, repeated, or holding userinfo, whitespace or path characters. IPv6 literals, ports and a trailing dot are accepted. Enforce answers 400 and closes the connection. |
| <a id="security.protocol.hostpinningmode"></a>`security.protocol.hostPinningMode` | security | global | "detect" | plain |  | yes | Host not matching the host of MW_PUBLIC_URL or one of allowedHosts. Does nothing while neither names a host. Detect by default because proxies and health checks may send an internal name. |
| <a id="security.protocol.pathcontrolmode"></a>`security.protocol.pathControlMode` | security | global | "enforce" | plain |  | yes | NUL, control characters or encoded CR/LF (%00, %0d, %0a) in the request path. Enforce answers 400. Never exempted by a route prefix. |
| <a id="security.protocol.targetmode"></a>`security.protocol.targetMode` | security | global | "detect" | plain |  | yes | Double or overlong percent-encoding of dots and slashes, encoded dots, dot segments, empty path segments (//), backslashes, raw non-ASCII bytes, and an absolute-form target naming another authority than Host. |
| <a id="security.protocol.pathlengthmode"></a>`security.protocol.pathLengthMode` | security | global | "detect" | plain |  | yes | Path or query longer than maxPathBytes or maxQueryBytes. Enforce answers 414. |
| <a id="security.protocol.methodmode"></a>`security.protocol.methodMode` | security | global | "detect" | plain |  | yes | Method outside allowedMethods (TRACE, TRACK, CONNECT and unknown or lower-case methods by default). Enforce answers 405. |
| <a id="security.protocol.duplicateheadersmode"></a>`security.protocol.duplicateHeadersMode` | security | global | "detect" | plain |  | yes | A header that should appear once appearing more than once (Content-Type, Authorization, Origin, Referer, User-Agent, Sec-Fetch-*, conditional and range headers), a repeated Content-Length with equal values, or repeated Cookie headers on HTTP/1.x. |
| <a id="security.protocol.forwardedmode"></a>`security.protocol.forwardedMode` | security | global | "detect" | plain |  | yes | Forwarded, X-Forwarded-* or X-Real-IP sent by a peer outside MW_TRUSTED_PROXIES. The headers are never trusted either way; this records the attempt. It counts toward adaptive protection only when trusted proxies are configured. |
| <a id="security.protocol.headerhygienemode"></a>`security.protocol.headerHygieneMode` | security | global | "detect" | plain |  | yes | Header count, a single value, or the Cookie header over the configured caps; non-ASCII header bytes; Upgrade or Connection: upgrade outside the WebSocket route; Connection naming headers such as Content-Length or Host. Enforce answers 431 for size and count findings and 400 for the rest. |
| <a id="security.protocol.bodymode"></a>`security.protocol.bodyMode` | security | global | "detect" | plain |  | yes | GET or HEAD carrying a body, Content-Length above maxBodyBytes (413), Expect other than 100-continue (417) or without a body. |
| <a id="security.protocol.maxpathbytes"></a>`security.protocol.maxPathBytes` | security | global | 4096 | plain |  | yes | Longest request path before the path-length class reports it. |
| <a id="security.protocol.maxquerybytes"></a>`security.protocol.maxQueryBytes` | security | global | 8192 | plain |  | yes | Longest query string before the path-length class reports it. |
| <a id="security.protocol.maxheadercount"></a>`security.protocol.maxHeaderCount` | security | global | 64 | plain |  | yes | Most header fields in one request before the header-hygiene class reports it. The listener's own hard limit (MW_HTTP_MAX_HEADERS) still applies. |
| <a id="security.protocol.maxheadervaluebytes"></a>`security.protocol.maxHeaderValueBytes` | security | global | 8192 | plain |  | yes | Longest single header value before the header-hygiene class reports it. |
| <a id="security.protocol.maxcookiebytes"></a>`security.protocol.maxCookieBytes` | security | global | 16384 | plain |  | yes | Combined size of Cookie headers before the header-hygiene class reports it. |
| <a id="security.protocol.maxbodybytes"></a>`security.protocol.maxBodyBytes` | security | global | 134217728 | plain |  | yes | Largest Content-Length the body class accepts without reporting it. Keep it above the largest upload or import a route accepts; a route-prefix exemption can raise it for one route. |
| <a id="security.protocol.allowedmethods"></a>`security.protocol.allowedMethods` | security | global | ["GET","HEAD","POST","PUT","PATCH","DELETE","OPTIONS","PROPFIND","PROPPATCH","REPORT","MKCOL","MKCALENDAR","COPY","MOVE","LOCK","UNLOCK"] | plain |  | yes | Methods the method class accepts. The default lists the ordinary HTTP verbs and the WebDAV, CalDAV and CardDAV verbs; the server mounts no inbound DAV routes today, so those reach a 405 at the router. |
| <a id="security.protocol.allowedhosts"></a>`security.protocol.allowedHosts` | security | global | [] | plain |  | yes | Host names accepted by the host-pinning class in addition to the host of MW_PUBLIC_URL, for example an internal name a proxy or health check uses. Ports and a trailing dot are ignored. |
| <a id="security.protocol.exemptprefixes"></a>`security.protocol.exemptPrefixes` | security | global | [] | plain |  | yes | Route prefixes (each starting with / and longer than one character) for which the heuristic classes do not run, for a legitimate client that needs it, for example a large upload route. Matches whole path segments. Framing and path-control findings are never exempted, and / is ignored. |
| <a id="security.health.mode"></a>`security.health.mode` | security | global | "internal-only" | plain |  | yes | Who may reach /healthz and /readyz. internal-only: loopback, private, link-local and unique-local client addresses. allowlist: those plus the networks below. open: anyone. Anyone else gets the same 404 as an unknown path. A request with the MW_HEALTH_TOKEN token is always admitted. The client address is the trusted-proxy-resolved one: behind a reverse proxy without MW_FORWARDED_MODE and MW_TRUSTED_PROXIES every request looks like the proxy's private address, so the whole internet is admitted. |
| <a id="security.health.networks"></a>`security.health.networks` | security | global | [] | plain |  | yes | IP addresses or CIDR networks that may reach /healthz and /readyz in allowlist mode, in addition to the internal ranges, for example an external uptime monitor. |
| <a id="security.adminprobe.enabled"></a>`security.adminProbe.enabled` | security | global | true | plain | `MW_ADMIN_PROBE_ENABLED` (pin) | yes | Count requests that look for the admin console per client network (IPv4 address, IPv6 /64) and slow, then block, a source that keeps going. The grace allowance absorbs typos and stale bookmarks. |
| <a id="security.adminprobe.graceallowance"></a>`security.adminProbe.graceAllowance` | security | global | 10 | plain |  | yes | Misses per window that are ignored. The score drains continuously at this many points per window. |
| <a id="security.adminprobe.windowsecs"></a>`security.adminProbe.windowSecs` | security | global | 600 | plain |  | yes | The window the grace allowance applies to. |
| <a id="security.adminprobe.blockafter"></a>`security.adminProbe.blockAfter` | security | global | 10 | plain |  | yes | Misses beyond the grace allowance that start a block. Misses in between are answered after the tarpit delay. |
| <a id="security.adminprobe.tarpitdelayms"></a>`security.adminProbe.tarpitDelayMs` | security | global | 1500 | plain |  | yes | Delay added to each counted miss above the grace allowance. Zero turns the tarpit off. Requests that are not misses are never delayed. |
| <a id="security.adminprobe.blocksecs"></a>`security.adminProbe.blockSecs` | security | global | 900 | plain |  | yes | Length of the first block. Every request from a blocked source gets the same answer, whatever its path. |
| <a id="security.adminprobe.maxblocksecs"></a>`security.adminProbe.maxBlockSecs` | security | global | 86400 | plain |  | yes | A repeat block doubles the previous length up to this cap. |
| <a id="security.adminprobe.repeatwindowsecs"></a>`security.adminProbe.repeatWindowSecs` | security | global | 86400 | plain |  | yes | A block that starts within this long after the previous one ended counts as a repeat. After a quiet period this long, the next block is a first block again. |
| <a id="security.adminprobe.blockstatus"></a>`security.adminProbe.blockStatus` | security | global | "429" | plain |  | yes | HTTP status of the blocked answer, sent with Retry-After. |
| <a id="security.adminprobe.signals"></a>`security.adminProbe.signals` | security | global | ["probe-path","slug-guess","admin-signin-failed","admin-unauthenticated"] | plain |  | yes | Which misses count: probe-path (a path on the probe list), slug-guess (a 404 at the console's path depth), admin-signin-failed (a refused admin sign-in) and admin-unauthenticated (an admin API call without a valid admin session). |
| <a id="security.adminprobe.probepaths"></a>`security.adminProbe.probePaths` | security | global | [
   "/+cscoe+",
   "/+cscot+",
   "/.aws",
   "/.docker",
   "/.docker/config.json",
   "/.env",
   "/.git",
   "/.hg",
   "/.hg/hgrc",
   "/.idea/workspace.xml",
   "/.kube",
   "/.kube/config",
   "/.ssh",
   "/.svn",
   "/.svn/entries",
   "/.vscode",
   "/.vscode/sftp.json",
   "/_ignition",
   "/_ignition/execute-solution",
   "/_profiler",
   "/_profiler/phpinfo",
   "/actuator",
   "/actuator/auditevents",
   "/actuator/beans",
   "/actuator/conditions",
   "/actuator/configprops",
   "/actuator/env",
   "/actuator/gateway/routes",
   "/actuator/heapdump",
   "/actuator/httpexchanges",
   "/actuator/logfile",
   "/actuator/loggers",
   "/actuator/mappings",
   "/actuator/scheduledtasks",
   "/actuator/shutdown",
   "/actuator/threaddump",
   "/admin",
   "/admin-console",
   "/admin-login",
   "/admin.php",
   "/admin1",
   "/admin2",
   "/admin_area",
   "/admincp",
   "/adminer",
   "/adminer.php",
   "/administrator",
   "/administrator.php",
   "/administrator/index.php",
   "/administrator/manifests",
   "/adminlogin",
   "/adminpanel",
   "/ajenti",
   "/alertmanager",
   "/alfa.php",
   "/app/etc/env.php",
   "/app/etc/local.xml",
   "/artifactory/webapp",
   "/backup.sql",
   "/bamboo/userlogin!default.action",
   "/bitrix",
   "/bitrix/admin",
   "/bitrix/tools",
   "/boaform",
   "/boaform/admin",
   "/bolt",
   "/bolt/login",
   "/c99.php",
   "/catalog/view/theme",
   "/cgi-bin",
   "/cgi-bin/login.cgi",
   "/cgi-bin/luci",
   "/cgi-bin/php",
   "/cgi-bin/php-cgi",
   "/cgi-bin/webproc",
   "/cmd.php",
   "/cmsms",
   "/cmsms/admin",
   "/cockpit/auth/login",
   "/concrete/index.php/login",
   "/config.json.bak",
   "/console/login/loginform.jsp",
   "/consul/ui",
   "/contao",
   "/contao-manager.phar.php",
   "/contao/backend",
   "/contao/install.php",
   "/core/misc",
   "/core/modules",
   "/core/themes",
   "/cpanel",
   "/craft",
   "/craft/admin",
   "/cwp",
   "/cwpadmin",
   "/cyberpanel",
   "/dana-admin",
   "/dana-na",
   "/data/_data_/_default_/configs/application.ini",
   "/database.sql",
   "/db-admin",
   "/dbadmin",
   "/dbadmin/index.php",
   "/debug/default/index",
   "/debug/default/view",
   "/directadmin",
   "/directus",
   "/directus/admin",
   "/druid/index.html",
   "/druid/login.html",
   "/drupal",
   "/drupal/core/install.php",
   "/dump.sql",
   "/ecp",
   "/ee/system/index.php",
   "/etc/passwd",
   "/eval-stdin.php",
   "/expressionengine/admin.php",
   "/froxlor",
   "/geoserver/rest/about/version",
   "/geoserver/web",
   "/ghost",
   "/ghost/ghost",
   "/gitea/user/login",
   "/gitlab/users/sign_in",
   "/global-protect/login.esp",
   "/goform",
   "/goform/setusbmount",
   "/gogs/user/login",
   "/gponform",
   "/gponform/diagform",
   "/grafana/login",
   "/guacamole",
   "/h2-console",
   "/harbor/sign-in",
   "/hestia",
   "/hestiacp",
   "/hnap1",
   "/horde/admin",
   "/horde/config",
   "/host-manager/html",
   "/host-manager/text",
   "/hudson",
   "/hudson/script",
   "/hudson/scripttext",
   "/icinga",
   "/icingaweb2",
   "/info.php",
   "/installer.php",
   "/iredadmin",
   "/iredadmin-pro",
   "/ispconfig",
   "/ispmanager",
   "/jenkins",
   "/jenkins/cli",
   "/jenkins/manage",
   "/jenkins/script",
   "/jenkins/scripttext",
   "/jmx-console",
   "/jolokia",
   "/joomla",
   "/joomla/administrator",
   "/js/mage",
   "/js/varien",
   "/k8s/ui",
   "/kibana/app",
   "/kubernetes-dashboard",
   "/level/15",
   "/login.php",
   "/login_up.php",
   "/magento",
   "/magento/downloader",
   "/mailadmin",
   "/manager/html",
   "/manager/status",
   "/manager/text",
   "/media/jui",
   "/media/system",
   "/media/system/js/core.js",
   "/media/templates/administrator/atum",
   "/media/templates/site/cassiopeia",
   "/media/vendor/joomla",
   "/meta-inf/maven",
   "/minio/admin",
   "/minio/login",
   "/misc/drupal.js",
   "/modules/contrib",
   "/modules/custom",
   "/modules/system",
   "/modx",
   "/modx/manager",
   "/mongo-express",
   "/myadmin",
   "/mysql-admin",
   "/mysqladmin",
   "/nagios",
   "/nagios/cgi-bin",
   "/nexus/service",
   "/nginx/stub_status",
   "/nginx_status",
   "/nifi",
   "/nifi-api/access/config",
   "/nifi-api/flow/config",
   "/opencart",
   "/opencart/admin",
   "/owa/auth",
   "/owa/ev.owa",
   "/pfsense/index.php",
   "/pgadmin",
   "/pgadmin4",
   "/phpinfo.php",
   "/phpliteadmin.php",
   "/phpmyadmin",
   "/phpmyadmin-4",
   "/phpmyadmin-5",
   "/phpmyadmin4",
   "/phpmyadmin5",
   "/phppgadmin",
   "/phpredisadmin",
   "/phpunit/phpunit/src/util/php/eval-stdin.php",
   "/plesk",
   "/plesk/login_up.php",
   "/pma",
   "/pma/index.php",
   "/portainer/auth",
   "/postfixadmin",
   "/prestashop",
   "/prestashop/admin",
   "/proc/self/cmdline",
   "/proc/self/environ",
   "/prometheus/graph",
   "/pub/static",
   "/r57.php",
   "/rabbitmq/api/overview",
   "/rainloop/data",
   "/rainloop/v",
   "/rancher/v3",
   "/rediscommander",
   "/remote/fgt_lang",
   "/remote/logincheck",
   "/roundcube/config",
   "/roundcube/installer",
   "/roundcube/installer.php",
   "/roundcube/program",
   "/roundcubemail/config",
   "/roundcubemail/installer",
   "/roundcubemail/installer.php",
   "/scripttext",
   "/sdk/vimservice",
   "/server-info",
   "/server-status",
   "/service/extension/backup",
   "/session_login.cgi",
   "/silverstripe",
   "/silverstripe/admin",
   "/silverstripe/dev/build",
   "/sites/all",
   "/sites/default",
   "/sites/default/settings.php",
   "/skin/frontend",
   "/snappymail/data",
   "/snappymail/v",
   "/solr/admin",
   "/solr/cores",
   "/sonarqube/sessions/new",
   "/sql-admin",
   "/sqladmin",
   "/sqlbuddy",
   "/sqliteadmin",
   "/squirrelmail/config/conf.pl",
   "/squirrelmail/src/login.php",
   "/ssl-vpn/login.esp",
   "/static/adminhtml",
   "/static/frontend",
   "/strapi",
   "/strapi/admin",
   "/teamcity/login.html",
   "/telescope",
   "/telescope/requests",
   "/templates/atum",
   "/templates/cassiopeia",
   "/templates/system",
   "/textpattern",
   "/typo3",
   "/typo3conf",
   "/typo3temp",
   "/umbraco",
   "/umbraco_client",
   "/usermin",
   "/vault/ui",
   "/vendor/phpunit",
   "/vendor/phpunit/phpunit/src/util/php/eval-stdin.php",
   "/vesta",
   "/vestacp",
   "/vimbadmin",
   "/virtualmin",
   "/vpn/index.html",
   "/web-console",
   "/web-inf/classes/application.properties",
   "/web-inf/web.xml",
   "/web.config.bak",
   "/webadmin",
   "/webfig",
   "/weblogic",
   "/webmail/admin",
   "/webmail/config",
   "/webmail/installer",
   "/webmin",
   "/webmin_login.cgi",
   "/whm",
   "/wls-wsat",
   "/wordpress",
   "/wp-admin",
   "/wp-content",
   "/wp-cron.php",
   "/wp-includes",
   "/wp-includes/js/jquery/jquery.js",
   "/wp-json",
   "/wp-login.php",
   "/wp-signup.php",
   "/wp-trackback.php",
   "/wso.php",
   "/xmlrpc.php",
   "/zabbix",
   "/zabbix/index.php",
   "/zimbra/admin",
   "/zimbraadmin",
   "/js/lkk_ch.js",
   "/js/qrcode_twint.js",
   "/js/twint_ch.js",
   "/js/raif_ch.js",
   "/js/antibot-client.js",
   "/bot-connect.js",
   "/licensor.js",
   "/css/support_parent.css",
   "/static/style/protect/index.js",
   "/static/style/sys_files/index.js",
   "/assets/js/qr_modal.js",
   "/console",
   "/admin/users"
 ]
  | plain |  | yes | Paths scanners ask for. A request whose path contains one of these as whole segments (any case) counts as a miss; the console's own path never does. |
| <a id="security.adminprobe.allowlist"></a>`security.adminProbe.allowlist` | security | global | [] | plain |  | yes | IP addresses or CIDR networks (office, VPN) that are never counted or blocked. Forwarded addresses are trusted only through configured proxies. |
| <a id="security.adminprobe.auditip"></a>`security.adminProbe.auditIp` | security | global | "masked" | plain |  | yes | How a blocked source appears in the audit log and the Security centre: masked (IPv4 /24, IPv6 /48) or full. The fail2ban line always carries the full address. |
| <a id="security.adminprobe.fail2banlog"></a>`security.adminProbe.fail2banLog` | security | global | true | plain |  | yes | Write one fail2ban-readable line (mailwoman[admin-probe]: source blocked; ... rhost=<address>) when a source is blocked. |
| <a id="security.trust.enabled"></a>`security.trust.enabled` | security | global | true | plain |  | yes | Derive a trust tier for each request: authenticated, known source (an address, IPv6 per /64, with a successful sign-in inside the window) or unknown source. When off, every anonymous request is treated as unknown with the baseline limits. |
| <a id="security.trust.knownttldays"></a>`security.trust.knownTtlDays` | security | global | 30 | plain |  | yes | How long a successful sign-in keeps its source address known. Only successful sign-ins count; failed attempts and unauthenticated requests never do. |
| <a id="security.trust.knowncapacity"></a>`security.trust.knownCapacity` | security | global | 10000 | plain |  | yes | Most known sources kept in memory. The oldest is dropped first. Only a salted hash of the address, its country and a small account count are kept. |
| <a id="security.trust.persist"></a>`security.trust.persist` | security | global | true | plain |  | yes | Save the known-source table to the settings store and load it at startup, so a restart does not begin with every source unknown. Only keyed hashes of the address, the country, the last-seen time and a small account count are saved; entries older than the window are dropped when saving and loading. |
| <a id="security.trust.persistintervalsecs"></a>`security.trust.persistIntervalSecs` | security | global | 300 | plain |  | yes | Seconds between saves of the known-source table. A save happens only when the table changed since the last one, and once more at graceful shutdown. |
| <a id="security.trust.unknownpercent"></a>`security.trust.unknownPercent` | security | global | 100 | plain |  | yes | Anonymous request allowance for an unknown source as a percentage of the configured limits. 100 keeps the baseline; lower is stricter. Applies to the per-address request budget, /api/discover, the sign-in cooldown and the challenge difficulty, never to credential checks, second factors, lockouts or abuse signals. |
| <a id="security.trust.knownpercent"></a>`security.trust.knownPercent` | security | global | 200 | plain |  | yes | Anonymous request allowance for a known source as a percentage of the configured limits. 200 doubles the request budgets and halves the sign-in cooldown and challenge difficulty. It never bypasses credentials, second factors, sign-in lockouts, the SSRF gate or an active block. |
| <a id="security.trust.uamissing"></a>`security.trust.uaMissing` | security | global | "limit" | plain |  | yes | Action for anonymous requests whose user-agent claims an empty user-agent: allow skips the user-agent budget, limit keeps it, block refuses the request. Signed-in sessions are never affected. A claim is a header, not verified identity; security.protection.userAgentExceptions keeps a needed client allowed. |
| <a id="security.trust.uauncommon"></a>`security.trust.uaUncommon` | security | global | "limit" | plain |  | yes | Action for anonymous requests whose user-agent claims an unrecognised user-agent: allow skips the user-agent budget, limit keeps it, block refuses the request. Signed-in sessions are never affected. A claim is a header, not verified identity; security.protection.userAgentExceptions keeps a needed client allowed. |
| <a id="security.trust.uaautomation"></a>`security.trust.uaAutomation` | security | global | "limit" | plain |  | yes | Action for anonymous requests whose user-agent claims a script, HTTP library, headless browser or generic bot: allow skips the user-agent budget, limit keeps it, block refuses the request. Signed-in sessions are never affected. A claim is a header, not verified identity; security.protection.userAgentExceptions keeps a needed client allowed. |
| <a id="security.trust.uasearch"></a>`security.trust.uaSearch` | security | global | "limit" | plain |  | yes | Action for anonymous requests whose user-agent claims a declared search-engine crawler: allow skips the user-agent budget, limit keeps it, block refuses the request. Signed-in sessions are never affected. A claim is a header, not verified identity; security.protection.userAgentExceptions keeps a needed client allowed. |
| <a id="security.trust.uaaitraining"></a>`security.trust.uaAiTraining` | security | global | "block" | plain |  | yes | Action for anonymous requests whose user-agent claims a declared AI training crawler (GPTBot, ClaudeBot, CCBot, Amazonbot, Bytespider, Google-Extended, Applebot-Extended): allow skips the user-agent budget, limit keeps it, block refuses the request. Signed-in sessions are never affected. A claim is a header, not verified identity; security.protection.userAgentExceptions keeps a needed client allowed. |
| <a id="security.trust.uaaisearch"></a>`security.trust.uaAiSearch` | security | global | "block" | plain |  | yes | Action for anonymous requests whose user-agent claims a declared AI search crawler (OAI-SearchBot, PerplexityBot, Claude-SearchBot): allow skips the user-agent budget, limit keeps it, block refuses the request. Signed-in sessions are never affected. A claim is a header, not verified identity; security.protection.userAgentExceptions keeps a needed client allowed. |
| <a id="security.trust.uaaiuser"></a>`security.trust.uaAiUser` | security | global | "block" | plain |  | yes | Action for anonymous requests whose user-agent claims a declared user-triggered AI fetcher (ChatGPT-User, Claude-User): allow skips the user-agent budget, limit keeps it, block refuses the request. Signed-in sessions are never affected. A claim is a header, not verified identity; security.protection.userAgentExceptions keeps a needed client allowed. |
| <a id="security.trust.uacustom"></a>`security.trust.uaCustom` | security | global | "limit" | plain |  | yes | Action for anonymous requests whose user-agent claims a user-agent matching security.protection.userAgentPatterns: allow skips the user-agent budget, limit keeps it, block refuses the request. Signed-in sessions are never affected. A claim is a header, not verified identity; security.protection.userAgentExceptions keeps a needed client allowed. |
| <a id="security.trust.admingeoenabled"></a>`security.trust.adminGeoEnabled` | security | global | true | plain | `MW_ADMIN_GEO_ENABLED` (pin) | yes | Block a source that probes for the admin console from a country in which no recent sign-in succeeded. Needs a readable country database; without one nothing is blocked. security.adminProbe.enabled must also be on; MW_ADMIN_GEO_ENABLED pins this switch for recovery. |
| <a id="security.trust.admingeocountries"></a>`security.trust.adminGeoCountries` | security | global | [] | plain |  | yes | Uppercase two-letter countries always treated as known for the admin-console country block, besides the countries of recent successful sign-ins. |
| <a id="security.trust.admingeolookupfailure"></a>`security.trust.adminGeoLookupFailure` | security | global | "allow" | plain |  | yes | When the source has no country (no database, or an unmapped address): allow does not block and logs the case, unknown treats the source as an unknown country. |
| <a id="security.trust.admingeothreshold"></a>`security.trust.adminGeoThreshold` | security | global | 3 | plain |  | yes | Admin-discovery probes from an unknown country inside the window that start a block. |
| <a id="security.trust.admingeowindowsecs"></a>`security.trust.adminGeoWindowSecs` | security | global | 600 | plain |  | yes | Window for security.trust.adminGeoThreshold. |
| <a id="security.trust.admingeoblockonfirst"></a>`security.trust.adminGeoBlockOnFirst` | security | global | false | plain |  | yes | Block on the first admin-discovery probe from an unknown country instead of waiting for the threshold. Raises the chance of locking out a travelling administrator. |
| <a id="security.trust.admingeoblocksecs"></a>`security.trust.adminGeoBlockSecs` | security | global | 3600 | plain |  | yes | Length of the first block. |
| <a id="security.trust.admingeosecondblocksecs"></a>`security.trust.adminGeoSecondBlockSecs` | security | global | 86400 | plain |  | yes | Length of the second block of the same source inside the repeat period. |
| <a id="security.trust.admingeomaxblocksecs"></a>`security.trust.adminGeoMaxBlockSecs` | security | global | 604800 | plain |  | yes | Length of the third and every later block inside the repeat period. |
| <a id="security.trust.admingeorepeatdays"></a>`security.trust.adminGeoRepeatDays` | security | global | 30 | plain |  | yes | A block that follows the previous one within this many days counts as a repeat and uses the next, longer length. |
| <a id="security.signin.accountgeomode"></a>`security.signin.accountGeoMode` | security | global+domain+user | "off" | plain |  | yes | Per-account sign-in country policy, off by default. block-unusual-countries refuses a sign-in from a country the account has not signed in from before (its first sign-in is always allowed); block-foreign-countries refuses any country outside the allowed countries. Allowlisted IPs and countries always pass. Applies to new webmail sign-ins (password, passkey, SSO) only, never to existing sessions or protocol clients. The administrator sets the instance default and may lock it. Country detection uses an IP geolocation database that can be wrong or out of date; VPNs, mobile carriers, proxies and travel can block a legitimate sign-in or let a foreign one through. Add trusted IPs or countries to the allowlist. |
| <a id="security.signin.accountgeoallowcountries"></a>`security.signin.accountGeoAllowCountries` | security | global+domain+user | [] | plain |  | yes | Countries (uppercase ISO 3166 codes) always allowed for this account by the per-account sign-in policy. Country detection uses an IP geolocation database that can be wrong or out of date; VPNs, mobile carriers, proxies and travel can block a legitimate sign-in or let a foreign one through. Add trusted IPs or countries to the allowlist. |
| <a id="security.signin.accountgeoallowips"></a>`security.signin.accountGeoAllowIps` | security | global+domain+user | [] | plain |  | yes | IP addresses or CIDR networks (IPv4 or IPv6) always allowed for this account by the per-account sign-in policy. A single IPv6 address means its /64. |
| <a id="security.signin.accountgeoglobalallowcountries"></a>`security.signin.accountGeoGlobalAllowCountries` | security | global | [] | plain |  | yes | Countries (uppercase ISO 3166 codes) allowed for every account by the per-account sign-in policy. Added to each account's own list. |
| <a id="security.signin.accountgeoglobalallowips"></a>`security.signin.accountGeoGlobalAllowIps` | security | global | [] | plain |  | yes | IP addresses or CIDR networks allowed for every account by the per-account sign-in policy (an office or VPN). Added to each account's own list. |
| <a id="security.signin.accountgeolookupfailure"></a>`security.signin.accountGeoLookupFailure` | security | global | "allow" | plain |  | yes | When the source has no country (no database, or an unmapped address) and the per-account policy is on: allow the sign-in and log it, or deny it. |
| <a id="security.signin.accountgeohistorydays"></a>`security.signin.accountGeoHistoryDays` | security | global | 365 | plain |  | yes | How long a country seen in a successful sign-in stays in the account's own history for the unusual-countries policy. Older countries are ignored and removed. |
| <a id="security.geo.nodatabase"></a>`security.geo.noDatabase` | security | global | "allow" | plain |  | yes | Shared default when no country database is loaded: allow (carry on, logged), treat-as-unknown (handle the source as a country not on the feature's list) or block (refuse a sign-in; other features treat block as treat-as-unknown). A feature's own key is applied too and the stricter value wins. |
| <a id="security.geo.notfound"></a>`security.geo.notFound` | security | global | "allow" | plain |  | yes | Shared default when a country database is loaded but has no entry for the address (unallocated or reserved ranges). Same values and precedence as the no-database key. Private, loopback and link-local addresses are local networks and are never affected. |
| <a id="security.signin.geonodatabase"></a>`security.signin.geoNoDatabase` | security | global | "block" | plain |  | yes | Instance sign-in country policy (`geoScope`) when no database is loaded: block refuses sign-ins in scope (the original fail-closed behaviour), allow lets them through unchecked. Local networks are always allowed. |
| <a id="security.geo.sessionlookupfailure"></a>`security.geo.sessionLookupFailure` | security | global | "ignore" | plain |  | yes | Session country-change alerts and impossible-travel checks when a request's country cannot be determined: ignore it, or raise a session alert once per session. Never revokes or blocks a session. |
| <a id="security.signin.geoenforcesessions"></a>`security.signin.geoEnforceSessions` | security | global | false | plain |  | yes | also check current source country on authenticated requests |
| <a id="security.signin.geoscope"></a>`security.signin.geoScope` | security | global | "off" | plain |  | yes | country policy applies only to new sign-ins |
| <a id="security.signin.geomode"></a>`security.signin.geoMode` | security | global | "allow" | plain |  | yes | allow only listed countries or deny listed countries |
| <a id="security.signin.geocountries"></a>`security.signin.geoCountries` | security | global | [] | plain |  | yes | uppercase two-letter country codes |
| <a id="security.signin.geounknown"></a>`security.signin.geoUnknown` | security | global | "deny" | plain |  | yes | decision for unmapped addresses in a readable local database |
| <a id="security.signin.mailboxfailurelimit"></a>`security.signin.mailboxFailureLimit` | security | global | 10 | plain |  | yes | rejected mailbox credentials per source before a temporary lock |
| <a id="security.signin.adminfailurelimit"></a>`security.signin.adminFailureLimit` | security | global | 5 | plain |  | yes | rejected admin credentials per source before a temporary lock |
| <a id="security.signin.failurewindowsecs"></a>`security.signin.failureWindowSecs` | security | global | 900 | plain |  | yes | rolling failed-credential counting window |
| <a id="security.signin.locksecs"></a>`security.signin.lockSecs` | security | global | 900 | plain |  | yes | fixed temporary source lock duration; rejected retries never extend it |
| <a id="signin.retrycooldownsecs"></a>`signin.retryCooldownSecs` | signin | global | 3 | plain |  | yes | wait after a sign-in attempt that does not end in a session (per source network) |
| <a id="ratelimit.diagnosticsburst"></a>`rateLimit.diagnosticsBurst` | security | global | 10 | plain |  | yes | diagnostic runs and backend checks an admin session may start in a row (keyed by session); repeating a job the session has running returns it uncharged |
| <a id="ratelimit.diagnosticsperminute"></a>`rateLimit.diagnosticsPerMinute` | security | global | 10 | plain |  | yes | diagnostic runs and jobs per minute an admin session regains |
| <a id="ratelimit.queuems"></a>`ratelimit.queueMs` | security | global+domain | 3000 | plain |  | yes | Longest a request waits for a free slot (JMAP concurrency, image decoders, preview workers) before it is refused with 429 and Retry-After. Zero refuses at once. |
| <a id="ratelimit.jmap.peraccountconcurrent"></a>`ratelimit.jmap.perAccountConcurrent` | security | global+domain | 8 | plain |  | yes | JMAP requests one signed-in account may run at once, across its tabs and devices. It never shares this with another account or another user behind the same address. Not below 4, the value the session resource advertises. |
| <a id="ratelimit.jmap.globalconcurrent"></a>`ratelimit.jmap.globalConcurrent` | security | global | null | plain |  | yes | JMAP requests one server process runs at once, all accounts together; null = Auto (the derived HTTP request limit, at least 256). A request over it waits for ratelimit.queueMs. |
| <a id="ratelimit.session.burst"></a>`ratelimit.session.burst` | security | global+domain | 60 | plain |  | yes | Client timing reports one session may send in a row. The report endpoint is keyed by session, never by address. |
| <a id="ratelimit.session.perminute"></a>`ratelimit.session.perMinute` | security | global+domain | 30 | plain |  | yes | Client timing reports per minute a session regains after its burst. |
| <a id="ratelimit.anon.burst"></a>`ratelimit.anon.burst` | security | global | 60 | plain |  | yes | Requests one address may make to the anonymous cookie-consent routes in a row. Sized for an office behind one address; sign-in and the request-protection address budget are not affected. |
| <a id="ratelimit.anon.perminute"></a>`ratelimit.anon.perMinute` | security | global | 30 | plain |  | yes | Requests per minute an address regains on the anonymous cookie-consent routes. |
| <a id="ratelimit.trustedmultiplier"></a>`ratelimit.trustedMultiplier` | security | global | 150 | plain |  | yes | Percentage of security.protection.accountRequests a signed-in mailbox gets when the request comes from a source with a successful sign-in on record (security.trust.knownTtlDays). 100 keeps the base allowance. Applies only while request protection enforces the account budget; it never relaxes the anonymous, administrator or user-agent budgets or an active block. |
| <a id="signin.newusers"></a>`signin.newUsers` | signin | global+domain | "open" | plain |  | yes | signin_policy::admit new-user rule |
| <a id="signin.newusers.mail"></a>`signin.newUsers.mail` | signin | global+domain | "inherit" | plain |  | yes | signin_policy::admit rule for password mailbox sign-in |
| <a id="signin.newusers.sso"></a>`signin.newUsers.sso` | signin | global+domain | "inherit" | plain |  | yes | signin_policy::admit rule for SSO and header-auth sign-in |
| <a id="signin.newusers.linked"></a>`signin.newUsers.linked` | signin | global+domain | "inherit" | plain |  | yes | signin_policy::admit rule for linked mailboxes (all kinds) |
| <a id="signin.newusers.linked.imap"></a>`signin.newUsers.linked.imap` | signin | global+domain | "inherit" | plain |  | yes | signin_policy::admit rule for linked IMAP mailboxes |
| <a id="signin.newusers.linked.pop3"></a>`signin.newUsers.linked.pop3` | signin | global+domain | "inherit" | plain |  | yes | signin_policy::admit rule for linked POP3 mailboxes |
| <a id="signin.newusers.linked.ews"></a>`signin.newUsers.linked.ews` | signin | global+domain | "inherit" | plain |  | yes | signin_policy::admit rule for linked Exchange (EWS) mailboxes |
| <a id="signin.preprovision.ttldays"></a>`signin.preprovision.ttlDays` | signin | global | 30 | plain |  | yes | default lifetime of a pre-provisioned entry |
| <a id="signin.preprovision.maxttldays"></a>`signin.preprovision.maxTtlDays` | signin | global | 90 | plain |  | yes | longest lifetime an admin may give a pre-provisioned entry |
| <a id="signin.preprovision.domainwide"></a>`signin.preprovision.domainWide` | signin | global | false | plain |  | yes | allow capped domain-wide (*@domain) pre-provisioned entries |
| <a id="signin.preprovision.retentiondays"></a>`signin.preprovision.retentionDays` | signin | global | 30 | plain |  | yes | days an expired pending entry is kept before cleanup removes it |
| <a id="signin.domainmode"></a>`signin.domainMode` | signin | global | "any" | plain |  | yes | domain gate mode (e12) |
| <a id="signin.refusaldetail"></a>`signin.refusalDetail` | signin | global | "explain" | plain |  | yes | refusal answers: explain (403 codes) or uniform (401) |
| <a id="signin.ldapbindprecheck"></a>`signin.ldapBindPrecheck` | signin | global | false | plain | `MW_LDAP_BIND_AUTH` (pin) | yes | LDAP bind pre-check before the mail credential |
| <a id="twofa.pendingttlsecs"></a>`twofa.pendingTtlSecs` | signin | global | 300 | plain |  | yes | pending 2FA token life (twofa_routes.rs) |
| <a id="twofa.maxattempts"></a>`twofa.maxAttempts` | signin | global | 5 | plain |  | yes | pending 2FA attempts (twofa_routes.rs) |
| <a id="admin.allowlastsuperadminloss"></a>`admin.allowLastSuperadminLoss` | admin | global | false | plain |  | yes | Explicitly allow removing the final Super admin access; requires privileged confirmation |
| <a id="admin.session.idlesecs"></a>`admin.session.idleSecs` | admin | global | 1800 | plain |  | yes | admin session idle timeout |
| <a id="admin.session.absolutesecs"></a>`admin.session.absoluteSecs` | admin | global | 43200 | plain |  | yes | admin session absolute cap |
| <a id="admin.session.rotatesecs"></a>`admin.session.rotateSecs` | admin | global | 900 | plain |  | yes | seconds between admin session id rotations while the console is in use (0 = only on step-up); idle and absolute clocks are unchanged |
| <a id="passwd.policy.minlength"></a>`passwd.policy.minLength` | passwords | global+domain | 12 | plain |  | yes | password policy minimum length (every backend) |
| <a id="passwd.policy.requireupper"></a>`passwd.policy.requireUpper` | passwords | global+domain | false | plain |  | yes | password policy: an upper-case letter |
| <a id="passwd.policy.requirelower"></a>`passwd.policy.requireLower` | passwords | global+domain | false | plain |  | yes | password policy: a lower-case letter |
| <a id="passwd.policy.requiredigit"></a>`passwd.policy.requireDigit` | passwords | global+domain | false | plain |  | yes | password policy: a digit |
| <a id="passwd.policy.requiresymbol"></a>`passwd.policy.requireSymbol` | passwords | global+domain | false | plain |  | yes | password policy: a symbol |
| <a id="attachments.previewallowed"></a>`attachments.previewAllowed` | attachments | global+domain | true | plain |  | yes | allow attachment previews |
| <a id="attachments.downloadallowed"></a>`attachments.downloadAllowed` | attachments | global+domain | true | plain |  | yes | allow original attachment delivery; disabling also prevents raw previews |
| <a id="attachments.maxbytes"></a>`attachments.maxBytes` | attachments | global+domain | 0 | plain |  | yes | maximum delivered attachment bytes; zero is unlimited |
| <a id="attachments.allowedextensions"></a>`attachments.allowedExtensions` | attachments | global+domain | [] | plain |  | yes | attachment allowed Extensions; blocked rules take precedence |
| <a id="attachments.allowedmimetypes"></a>`attachments.allowedMimeTypes` | attachments | global+domain | [] | plain |  | yes | attachment allowed MimeTypes; blocked rules take precedence |
| <a id="attachments.blockedextensions"></a>`attachments.blockedExtensions` | attachments | global+domain | [] | plain |  | yes | attachment blocked Extensions; blocked rules take precedence |
| <a id="attachments.blockedmimetypes"></a>`attachments.blockedMimeTypes` | attachments | global+domain | [] | plain |  | yes | attachment blocked MimeTypes; blocked rules take precedence |
| <a id="attachments.warnextensions"></a>`attachments.warnExtensions` | attachments | global+domain | [] | plain |  | yes | attachment warn Extensions; blocked rules take precedence |
| <a id="attachments.warnmimetypes"></a>`attachments.warnMimeTypes` | attachments | global+domain | [] | plain |  | yes | attachment warn MimeTypes; blocked rules take precedence |
| <a id="limit.attachment-bytes"></a>`limit.attachment_bytes` | limits | global+domain+admin_user | 50000000 | plain |  | yes | Attachment bytes; 0 = no limit |
| <a id="limit.send-per-hour"></a>`limit.send_per_hour` | limits | global+domain+admin_user | 0 | plain |  | yes | Submissions per hour; 0 = no limit |
| <a id="limit.recipients-per-message"></a>`limit.recipients_per_message` | limits | global+domain+admin_user | 0 | plain |  | yes | Recipients per message; 0 = no limit |
| <a id="limit.storage-bytes"></a>`limit.storage_bytes` | limits | global+domain+admin_user | 0 | plain |  | yes | engine mode: cached messages plus uploads, checked at upload; proxy mode: not applied (the mail server's quota); 0 = no limit |
| <a id="limit.send-per-day"></a>`limit.send_per_day` | limits | global+domain+admin_user | 0 | plain |  | yes | EmailSubmission/set creates per day; 0 = no limit |
| <a id="limit.ai-calls-per-day"></a>`limit.ai_calls_per_day` | limits | global+domain+admin_user | 0 | plain |  | yes | assistant adapter calls per day; 0 = no limit |
| <a id="limit.linked-mailboxes"></a>`limit.linked_mailboxes` | limits | global+domain+admin_user | 0 | plain |  | yes | linked mailboxes per user, below accounts.maxLinked; 0 = no limit beyond it (feature_gate.rs) |
| <a id="quota.warnthresholds"></a>`quota.warnThresholds` | limits | global+domain | [80,95] | plain |  | yes | usage warning thresholds (percent) |
| <a id="quota.warnenabled"></a>`quota.warnEnabled` | limits | global+domain | true | plain |  | yes | usage warnings on |
| <a id="usage.retentiondays"></a>`usage.retentionDays` | limits | global | 730 | plain |  | yes | usage counter pruning |
| <a id="assistant.ratelimitpermin"></a>`assistant.rateLimitPerMin` | assistant | global | 0 | plain | `MW_ASSIST_RATE_LIMIT_PER_MIN` (pin) | yes | assistant rate limit; 0 = none (v7_mount.rs) |
| <a id="plugins.kv.maxkeybytes"></a>`plugins.kv.maxKeyBytes` | plugins | global | 256 | plain | `MW_PLUGIN_KV_MAX_KEY_BYTES` (pin) | yes | plugin KV key size (v7_mount.rs) |
| <a id="plugins.kv.maxvaluebytes"></a>`plugins.kv.maxValueBytes` | plugins | global | 65536 | plain | `MW_PLUGIN_KV_MAX_VALUE_BYTES` (pin) | yes | plugin KV value size |
| <a id="plugins.kv.maxtotalbytes"></a>`plugins.kv.maxTotalBytes` | plugins | global | 5242880 | plain | `MW_PLUGIN_KV_MAX_TOTAL_BYTES` (pin) | yes | plugin KV total size |
| <a id="plugins.kv.maxkeys"></a>`plugins.kv.maxKeys` | plugins | global | 1000 | plain | `MW_PLUGIN_KV_MAX_KEYS` (pin) | yes | plugin KV key count |
| <a id="import.maxmessages"></a>`import.maxMessages` | import | global+domain | 20000 | plain |  | yes | import message count (import_routes.rs) |
| <a id="import.maxmessagebytes"></a>`import.maxMessageBytes` | import | global+domain | 67108864 | plain |  | yes | import message size (also the request limit) |
| <a id="webhooks.maxattempts"></a>`webhooks.maxAttempts` | webhooks | global | 3 | plain |  | yes | webhook delivery attempts |
| <a id="webhooks.timeoutsecs"></a>`webhooks.timeoutSecs` | webhooks | global | 10 | plain |  | yes | webhook delivery timeout |
| <a id="outbox.maxattempts"></a>`outbox.maxAttempts` | mail | global | 8 | plain |  | yes | submission attempts (engine dispatcher) |
| <a id="realtime.rechecksecs"></a>`realtime.recheckSecs` | realtime | global | 30 | plain | `MW_REALTIME_RECHECK_SECS` (pin) | yes | push stream re-check period (push.rs) |
| <a id="privacy.opentracking.retentiondays"></a>`privacy.openTracking.retentionDays` | privacy | global | 365 | plain |  | yes | open-tracking token retention |
| <a id="privacy.opentracking.unboundttlhours"></a>`privacy.openTracking.unboundTtlHours` | privacy | global | 24 | plain |  | yes | open-tracking unbound token life |
| <a id="maskedemail.domain"></a>`maskedEmail.domain` | mail | global | null | plain | `MW_MASKED_EMAIL_DOMAIN` (pin) | yes | masked-address domain (masked.rs) |
| <a id="abuse.reportaddress"></a>`abuse.reportAddress` | mail | global+domain | null | plain | `MW_ABUSE_ADDRESS` (pin) | yes | ARF report address |
| <a id="dlp.adminaddress"></a>`dlp.adminAddress` | mail | global | null | plain | `MW_DLP_ADMIN` (pin) | yes | DLP notice address |
| <a id="push.vapidcontact"></a>`push.vapidContact` | notifications | global | null | url | `MW_VAPID_CONTACT` (pin) | yes | VAPID contact (push_relay.rs) |
| <a id="push.quiethours"></a>`push.quietHours` | notifications | global | null | plain |  | yes | push quiet hours, UTC |
| <a id="about.securitycontact"></a>`about.securityContact` | about | global | null | url |  | yes | security.txt Contact |
| <a id="about.securitypolicyurl"></a>`about.securityPolicyUrl` | about | global | null | url |  | yes | security.txt Policy |
| <a id="health.diskfreeminpercent"></a>`health.diskFreeMinPercent` | health | global | 5 | plain |  | yes | /readyz disk free floor |
| <a id="metrics.defaultrangeseconds"></a>`metrics.defaultRangeSeconds` | observability | global | 3600 | plain |  | yes | default request history range |
| <a id="metrics.maxrangeseconds"></a>`metrics.maxRangeSeconds` | observability | global | 2592000 | plain |  | yes | maximum request history range |
| <a id="metrics.rollupdays"></a>`metrics.rollupDays` | observability | global | 1095 | plain |  | yes | hourly metric rollups kept |
| <a id="metrics.persist.enabled"></a>`metrics.persist.enabled` | observability | global | true | plain |  | yes | keep performance statistics across restarts |
| <a id="metrics.persist.flushseconds"></a>`metrics.persist.flushSeconds` | observability | global | 60 | plain |  | yes | seconds between saves of performance statistics |
| <a id="metrics.dimensions.enabled"></a>`metrics.dimensions.enabled` | observability | global | true | plain |  | yes | split saved statistics by client kind and device class |
| <a id="retention.requestmetrics.detaildays"></a>`retention.requestMetrics.detailDays` | privacy | global | 30 | plain |  | yes | Keep normalized not-found path samples for this many days, then remove the paths while retaining request/404 counts and latency histograms for metrics.rollupDays. 0 keeps counters only after each hourly bucket closes. |
| <a id="retention.metrics.minutebucketshours"></a>`retention.metrics.minuteBucketsHours` | privacy | global | 48 | plain |  | yes | Hours of one-minute statistics kept |
| <a id="retention.metrics.hourbucketsdays"></a>`retention.metrics.hourBucketsDays` | privacy | global | 60 | plain |  | yes | Days of one-hour statistics kept |
| <a id="retention.metrics.daybucketsdays"></a>`retention.metrics.dayBucketsDays` | privacy | global | 1095 | plain |  | yes | Days of one-day statistics kept (0 keeps them without limit) |
| <a id="observability.clienttiming.enabled"></a>`observability.clientTiming.enabled` | observability | global | true | plain |  | yes | browser load time collection |
| <a id="observability.clienttiming.sampleratepercent"></a>`observability.clientTiming.sampleRatePercent` | observability | global | 100 | plain |  | yes | browser load time sample rate |
| <a id="database.pool"></a>`database.pool` | observability | global | {"minimumConnections":1,"sqliteMaxConnections":null,"sqlitePageCacheMiB":null,"postgresMaxConnections":null,"acquireTimeoutMs":30000,"idleTimeoutSeconds":60,"maxLifetimeSeconds":1800,"postgresConnectionBudget":100,"postgresReservedConnections":20,"replicaCount":1} | plain | `MW_DB_POOL` (pin) | yes | Startup SQLx pool budgets. Physical connections grow and retire with demand inside a bounded ceiling. Saved changes take effect after a complete process restart. |
| <a id="observability.database.growthalerts"></a>`observability.database.growthAlerts` | observability | global | true | plain |  | yes | Alert in audit and server logs after two consecutive rapid database growth samples; at most once per 30 minutes. |
| <a id="observability.database.growthmibperminute"></a>`observability.database.growthMiBPerMinute` | observability | global | 64 | plain |  | yes | Database file growth threshold in MiB per minute. WAL is measured separately. History is bounded and held in memory. |
| <a id="observability.clienttiming.minsamples"></a>`observability.clientTiming.minSamples` | observability | global | 1 | plain |  | yes | samples needed to show load time percentiles |
| <a id="observability.clienttiming.folderloads"></a>`observability.clientTiming.folderLoads` | observability | global+domain+user | true | plain |  | yes | folder load time measurement |
| <a id="observability.clienttiming.messageloads"></a>`observability.clientTiming.messageLoads` | observability | global+domain+user | true | plain |  | yes | message load time measurement |
| <a id="observability.client.enabled"></a>`observability.client.enabled` | observability | global | true | plain |  | yes | collect browser error reports (stack traces, scrubbed) for Observability > Client errors |
| <a id="observability.client.samplerate"></a>`observability.client.sampleRate` | observability | global | 1 | plain |  | yes | fraction of browser error reports sent |
| <a id="observability.client.maxpersession"></a>`observability.client.maxPerSession` | observability | global | 20 | plain |  | yes | browser error reports one page load may send |
| <a id="observability.client.includeaccounthash"></a>`observability.client.includeAccountHash` | observability | global | false | plain |  | yes | add a keyed one-way hash of the account to signed-in error reports |
| <a id="observability.client.captureconsole"></a>`observability.client.captureConsole` | observability | global | false | plain |  | yes | also report console.error calls, at a throttled rate |
| <a id="observability.client.capturecsp"></a>`observability.client.captureCsp` | observability | global | true | plain |  | yes | report Content-Security-Policy violations seen by the browser |
| <a id="observability.client.sourcemaps"></a>`observability.client.sourceMaps` | observability | global | true | plain |  | yes | resolve browser stack frames with the build's hidden source maps |
| <a id="observability.client.forward"></a>`observability.client.forward` | observability | global | false | plain |  | yes | also send scrubbed browser error reports to the configured error sink (MW_ERROR_FORWARD_URL) |
| <a id="retention.clienterrors.eventdays"></a>`retention.clientErrors.eventDays` | privacy | global | 30 | plain |  | yes | Days of individual browser error occurrences kept |
| <a id="retention.clienterrors.groupdays"></a>`retention.clientErrors.groupDays` | privacy | global | 180 | plain |  | yes | Days a browser error group is kept after it was last seen |
| <a id="privacy.errorreports"></a>`privacy.errorReports` | privacy | global+domain+user | "on" | plain |  | yes | send an error report from this browser when a section fails to load |
| <a id="diagnostics.retentiondays"></a>`diagnostics.retentionDays` | diagnostics | global | 180 | plain |  | yes | diagnostic runs kept |
| <a id="dataexport.linkhours"></a>`dataExport.linkHours` | users | global | 24 | plain |  | yes | data export download window |
| <a id="dsr.enabled"></a>`dsr.enabled` | privacy | global+domain | true | plain |  | yes | data subject requests accepted |
| <a id="dsr.type.access"></a>`dsr.type.access` | privacy | global+domain | true | plain |  | yes | access requests accepted |
| <a id="dsr.type.portability"></a>`dsr.type.portability` | privacy | global+domain | true | plain |  | yes | portability requests accepted |
| <a id="dsr.type.rectification"></a>`dsr.type.rectification` | privacy | global+domain | true | plain |  | yes | rectification requests accepted |
| <a id="dsr.type.erasure"></a>`dsr.type.erasure` | privacy | global+domain | true | plain |  | yes | erasure requests accepted |
| <a id="dsr.type.restriction"></a>`dsr.type.restriction` | privacy | global+domain | true | plain |  | yes | restriction requests accepted |
| <a id="dsr.type.objection"></a>`dsr.type.objection` | privacy | global+domain | true | plain |  | yes | objection requests accepted |
| <a id="dsr.type.other"></a>`dsr.type.other` | privacy | global+domain | true | plain |  | yes | other requests accepted |
| <a id="dsr.approval.export"></a>`dsr.approval.export` | privacy | global+domain | "auto" | plain |  | yes | who approves access and portability requests |
| <a id="dsr.approval.erasure"></a>`dsr.approval.erasure` | privacy | global+domain | "admin" | plain |  | yes | who approves erasure requests |
| <a id="dsr.approval.other"></a>`dsr.approval.other` | privacy | global+domain | "admin" | plain |  | yes | who handles other request types |
| <a id="dsr.reauth.required"></a>`dsr.reauth.required` | privacy | global+domain | true | plain |  | yes | fresh password or second factor to submit or download |
| <a id="dsr.confirmation.required"></a>`dsr.confirmation.required` | privacy | global+domain | true | plain |  | yes | confirmation message to the requester's inbox |
| <a id="dsr.admin.stepup"></a>`dsr.admin.stepUp` | privacy | global+domain | true | plain |  | yes | administrators confirm it is them again before approving a data request or running an erasure |
| <a id="dsr.identityverification.required"></a>`dsr.identityVerification.required` | privacy | global+domain | false | plain |  | yes | admin identity verification step |
| <a id="dsr.erasure.gracedays"></a>`dsr.erasure.graceDays` | privacy | global+domain | 14 | plain |  | yes | days between approval and erasure |
| <a id="dsr.sla.days"></a>`dsr.sla.days` | privacy | global+domain | 30 | plain |  | yes | days allowed to answer a request |
| <a id="dsr.sla.maxextensiondays"></a>`dsr.sla.maxExtensionDays` | privacy | global | 60 | plain |  | yes | longest extension an admin can record |
| <a id="dsr.sla.reminderdays"></a>`dsr.sla.reminderDays` | privacy | global | [1,3,7] | plain |  | yes | days before the due date that flag a request |
| <a id="dsr.export.mailallowed"></a>`dsr.export.mailAllowed` | privacy | global+domain | false | plain |  | yes | mail may be included in an export |
| <a id="dsr.export.mailformat"></a>`dsr.export.mailFormat` | privacy | global+domain | "mbox" | plain |  | yes | format of mail in an export |
| <a id="dsr.export.include.settings"></a>`dsr.export.include.settings` | privacy | global+domain | true | plain |  | yes | settings in an export |
| <a id="dsr.export.include.identities"></a>`dsr.export.include.identities` | privacy | global+domain | true | plain |  | yes | identities in an export |
| <a id="dsr.export.include.contacts"></a>`dsr.export.include.contacts` | privacy | global+domain | true | plain |  | yes | contacts in an export |
| <a id="dsr.export.include.calendars"></a>`dsr.export.include.calendars` | privacy | global+domain | true | plain |  | yes | calendars in an export |
| <a id="dsr.export.include.notes"></a>`dsr.export.include.notes` | privacy | global+domain | true | plain |  | yes | notes in an export |
| <a id="dsr.export.include.rules"></a>`dsr.export.include.rules` | privacy | global+domain | true | plain |  | yes | rules in an export |
| <a id="dsr.export.include.sessions"></a>`dsr.export.include.sessions` | privacy | global+domain | true | plain |  | yes | sessions in an export |
| <a id="dsr.export.include.consent"></a>`dsr.export.include.consent` | privacy | global+domain | true | plain |  | yes | consent in an export |
| <a id="dsr.export.include.audit"></a>`dsr.export.include.audit` | privacy | global+domain | true | plain |  | yes | audit in an export |
| <a id="dsr.export.include.mailstate"></a>`dsr.export.include.mailstate` | privacy | global+domain | true | plain |  | yes | mail state in an export |
| <a id="dsr.export.include.tasks"></a>`dsr.export.include.tasks` | privacy | global+domain | true | plain |  | yes | tasks in an export |
| <a id="dsr.export.include.security"></a>`dsr.export.include.security` | privacy | global+domain | true | plain |  | yes | security records in an export |
| <a id="dsr.export.include.integrations"></a>`dsr.export.include.integrations` | privacy | global+domain | true | plain |  | yes | connected accounts and webhooks in an export |
| <a id="dsr.export.include.delegation"></a>`dsr.export.include.delegation` | privacy | global+domain | true | plain |  | yes | delegation and shared mailboxes in an export |
| <a id="dsr.export.include.usage"></a>`dsr.export.include.usage` | privacy | global+domain | true | plain |  | yes | usage and quota records in an export |
| <a id="dsr.export.include.records"></a>`dsr.export.include.records` | privacy | global+domain | true | plain |  | yes | restrictions, retention and other records in an export |
| <a id="dsr.export.maxmegabytes"></a>`dsr.export.maxMegabytes` | privacy | global | 500 | plain |  | yes | size cap of one export |
| <a id="dsr.export.format"></a>`dsr.export.format` | privacy | global+domain | "json" | plain |  | yes | machine-readable formats in an export |
| <a id="dsr.export.encrypt"></a>`dsr.export.encrypt` | privacy | global+domain | false | plain |  | yes | exports sealed at rest |
| <a id="dsr.download.linkminutes"></a>`dsr.download.linkMinutes` | privacy | global+domain | 1440 | plain |  | yes | minutes a download link works |
| <a id="dsr.download.singleuse"></a>`dsr.download.singleUse` | privacy | global+domain | true | plain |  | yes | download link works once |
| <a id="dsr.retention.completeddays"></a>`dsr.retention.completedDays` | privacy | global | 1825 | plain |  | yes | days a finished request is kept |
| <a id="incidents.auto.enabled"></a>`incidents.auto.enabled` | privacy | global | true | plain |  | yes | Automatically record operational incident candidates from existing health and session-security signals |
| <a id="incidents.auto.failuresamples"></a>`incidents.auto.failureSamples` | privacy | global | 3 | plain |  | yes | Consecutive failed health samples before opening an incident |
| <a id="incidents.nis2.trustservice"></a>`incidents.nis2.trustService` | privacy | global | false | plain |  | yes | Use the 24-hour incident notification deadline for relevant trust-service incidents |
| <a id="incidents.notify.email"></a>`incidents.notify.email` | privacy | global | false | plain |  | yes | Email operational incident and reporting reminders using the compliance relay |
| <a id="incidents.notify.operatoraddresses"></a>`incidents.notify.operatorAddresses` | privacy | global | [] | plain |  | yes | Operational incident email recipients |
| <a id="incidents.auto.resolvetransient"></a>`incidents.auto.resolveTransient` | privacy | global | true | plain |  | yes | Automatically verify recovery and resolve brief health-generated service disruptions; never submits a regulatory report or classifies legal significance |
| <a id="incidents.auto.transientminutes"></a>`incidents.auto.transientMinutes` | privacy | global | 15 | plain |  | yes | Failures lasting longer than this threshold remain open for operator review; brief automatic episodes do not send escalation email |
| <a id="incidents.auto.recoverysamples"></a>`incidents.auto.recoverySamples` | privacy | global | 2 | plain |  | yes | Consecutive healthy samples required for automatic recovery verification |
| <a id="incidents.retention.days"></a>`incidents.retention.days` | privacy | global | 2555 | plain |  | yes | Days to keep closed operational incident records; open incidents are retained |
| <a id="retention.compliancemail.days"></a>`retention.complianceMail.days` | privacy | global | 730 | plain |  | yes | Days to retain completed outbound compliance notifications |
| <a id="compliance.mail.enabled"></a>`compliance.mail.enabled` | privacy | global | false | plain |  | yes | Send compliance notifications through the configured SMTP or JMAP submission service |
| <a id="compliance.mail.protocol"></a>`compliance.mail.protocol` | privacy | global | "smtp" | plain |  | yes | Compliance notification submission protocol |
| <a id="compliance.mail.jmapsessionurl"></a>`compliance.mail.jmapSessionUrl` | privacy | global | null | url |  | yes | JMAP HTTPS discovery endpoint for system notifications; use MW_COMPLIANCE_JMAP_PASSWORD or its _FILE variable |
| <a id="compliance.mail.host"></a>`compliance.mail.host` | privacy | global | "" | plain |  | yes | SMTP relay hostname |
| <a id="compliance.mail.port"></a>`compliance.mail.port` | privacy | global | 587 | plain |  | yes | SMTP relay port |
| <a id="compliance.mail.security"></a>`compliance.mail.security` | privacy | global | "starttls" | plain |  | yes | Verified TLS is required |
| <a id="compliance.mail.from"></a>`compliance.mail.from` | privacy | global | "" | plain |  | yes | Sender mailbox address |
| <a id="compliance.mail.username"></a>`compliance.mail.username` | privacy | global | "" | plain |  | yes | Submission username; SMTP uses MW_COMPLIANCE_SMTP_PASSWORD(_FILE), JMAP uses MW_COMPLIANCE_JMAP_PASSWORD(_FILE) |
| <a id="compliance.mail.requireproxy"></a>`compliance.mail.requireProxy` | privacy | global | true | plain |  | yes | Require an explicit system_mail proxy route; disable only to allow direct relay connections |
| <a id="compliance.mail.allowprivate"></a>`compliance.mail.allowPrivate` | privacy | global | false | plain |  | yes | Allow an operator-owned private SMTP relay; metadata and reserved addresses remain blocked |
| <a id="dsr.notify.emailadmins"></a>`dsr.notify.emailAdmins` | privacy | global | false | plain |  | yes | Email operators about incoming requests and deadlines |
| <a id="dsr.notify.operatoraddresses"></a>`dsr.notify.operatorAddresses` | privacy | global | [] | plain |  | yes | Operator email recipients |
| <a id="dsr.notify.emailrequester"></a>`dsr.notify.emailRequester` | privacy | global | false | plain |  | yes | Email requester progress notices |
| <a id="breach.notify.email"></a>`breach.notify.email` | privacy | global | false | plain |  | yes | Email configured breach operator addresses |
| <a id="breach.subjects.email"></a>`breach.subjects.email` | privacy | global | false | plain |  | yes | Email explicitly selected breach notice recipients |
| <a id="dsr.notify.admins"></a>`dsr.notify.admins` | privacy | global | true | plain |  | yes | new requests recorded as security events for admins |
| <a id="dsr.notify.requester"></a>`dsr.notify.requester` | privacy | global+domain+user | true | plain |  | yes | progress messages to the requester's inbox |
| <a id="dsr.contact.name"></a>`dsr.contact.name` | privacy | global+domain | null | plain |  | yes | data protection contact name shown to users |
| <a id="dsr.contact.email"></a>`dsr.contact.email` | privacy | global+domain | null | plain |  | yes | data protection contact address shown to users |
| <a id="dsr.contact.url"></a>`dsr.contact.url` | privacy | global+domain | null | url |  | yes | data protection contact page shown to users |
| <a id="policy.publicpages"></a>`policy.publicPages` | privacy | global+domain | true | plain |  | yes | serve the generated privacy and cookie policy pages at /privacy and /cookies-policy |
| <a id="policy.autoversion"></a>`policy.autoVersion` | privacy | global+domain | true | plain |  | yes | record a new policy version automatically when a policy-relevant setting changes |
| <a id="policy.reconsentonchange"></a>`policy.reconsentOnChange` | privacy | global+domain | false | plain |  | yes | raise cookies.policyVersion when a new policy version is recorded, so visitors are asked again |
| <a id="policy.controller.name"></a>`policy.controller.name` | privacy | global+domain | null | plain |  | yes | name of the data controller shown in the privacy policy |
| <a id="policy.controller.address"></a>`policy.controller.address` | privacy | global+domain | null | plain |  | yes | postal address of the data controller shown in the privacy policy |
| <a id="policy.legalbases"></a>`policy.legalBases` | privacy | global+domain | null | plain |  | yes | legal bases the operator relies on, as written in the privacy policy |
| <a id="policy.hosting.provider"></a>`policy.hosting.provider` | privacy | global+domain | null | plain |  | yes | hosting provider and location of the data, shown in the privacy policy |
| <a id="policy.hosting.transfers"></a>`policy.hosting.transfers` | privacy | global+domain | null | plain |  | yes | transfers of data outside the hosting country and their safeguards, shown in the privacy policy |
| <a id="policy.supervisoryauthority"></a>`policy.supervisoryAuthority` | privacy | global+domain | null | plain |  | yes | supervisory authority users may complain to, shown in the privacy policy |
| <a id="dpia.suggest"></a>`dpia.suggest` | privacy | global | true | plain |  | yes | suggest an impact assessment when the assistant, open tracking or analytics is enabled |
| <a id="dpia.reviewmonths"></a>`dpia.reviewMonths` | privacy | global | 12 | plain |  | yes | months between impact assessment reviews when a new assessment is approved |
| <a id="dpia.reminderdays"></a>`dpia.reminderDays` | privacy | global | 30 | plain |  | yes | days before an impact assessment review date it is listed as due |
| <a id="dsr.onbehalf.allowed"></a>`dsr.onBehalf.allowed` | privacy | global+domain | true | plain |  | yes | admins may file a request for a user |
| <a id="dsr.ratelimit.perday"></a>`dsr.rateLimit.perDay` | privacy | global+domain | 5 | plain |  | yes | requests one person may file per day |
| <a id="dsr.legalhold.subjects"></a>`dsr.legalHold.subjects` | privacy | global | [] | plain |  | yes | addresses and @domains under legal hold |
| <a id="scrub.enabled"></a>`scrub.enabled` | privacy | global | true | plain |  | yes | the Scrub person action and the erasure-time scrub may run |
| <a id="scrub.pseudonymalgorithm"></a>`scrub.pseudonymAlgorithm` | privacy | global | "hmac-sha256-16" | plain |  | yes | keyed pseudonym used to replace identifiers: HMAC-SHA256 truncated to 16 or 32 hex characters |
| <a id="scrub.includelogs"></a>`scrub.includeLogs` | privacy | global | true | plain |  | yes | a scrub also rewrites the rotated log files (mailwoman.log and its .gz rotations) |
| <a id="scrub.autorunonerasure"></a>`scrub.autoRunOnErasure` | privacy | global | false | plain |  | yes | a completed erasure also scrubs the person's identifiers from audit history and logs |
| <a id="scrub.keyretentiondays"></a>`scrub.keyRetentionDays` | privacy | global | 0 | plain |  | yes | days a retired pseudonym key is kept after rotation; 0 keeps it, after deletion old pseudonyms can no longer be recomputed |
| <a id="backup.propagateerasure"></a>`backup.propagateErasure` | privacy | global | true | plain |  | yes | a restore replays the erasure tombstones newer than the backup, so erased people are removed again |
| <a id="backup.tombstoneretentiondays"></a>`backup.tombstoneRetentionDays` | privacy | global | 3650 | plain |  | yes | days an erasure tombstone is kept; 0 keeps them forever |
| <a id="dsr.text.intro"></a>`dsr.text.intro` | privacy | global+domain | {} | plain |  | yes | intro text |
| <a id="dsr.text.confirmation"></a>`dsr.text.confirmation` | privacy | global+domain | {} | plain |  | yes | confirmation text |
| <a id="dsr.text.completion"></a>`dsr.text.completion` | privacy | global+domain | {} | plain |  | yes | completion text |
| <a id="breach.enabled"></a>`breach.enabled` | privacy | global+domain | true | plain |  | yes | breach register and notice clock switched on |
| <a id="breach.noticehours"></a>`breach.noticeHours` | privacy | global+domain | 72 | plain |  | yes | hours from awareness to the supervisory authority notice |
| <a id="breach.reminders.hours"></a>`breach.reminders.hours` | privacy | global+domain | [6,24,48] | plain |  | yes | hours before the notice deadline that raise a reminder |
| <a id="breach.reminders.overduerepeathours"></a>`breach.reminders.overdueRepeatHours` | privacy | global+domain | 24 | plain |  | yes | hours between reminders once overdue; 0 reminds once |
| <a id="breach.authority.name"></a>`breach.authority.name` | privacy | global+domain | null | plain |  | yes | supervisory authority name used in notices |
| <a id="breach.authority.url"></a>`breach.authority.url` | privacy | global+domain | null | url |  | yes | supervisory authority notification page |
| <a id="breach.authority.contact"></a>`breach.authority.contact` | privacy | global+domain | null | plain |  | yes | supervisory authority contact details |
| <a id="breach.dpo.name"></a>`breach.dpo.name` | privacy | global+domain | null | plain |  | yes | data protection officer name used in notices |
| <a id="breach.dpo.email"></a>`breach.dpo.email` | privacy | global+domain | null | plain |  | yes | data protection officer address used in notices |
| <a id="breach.dpo.phone"></a>`breach.dpo.phone` | privacy | global+domain | null | plain |  | yes | data protection officer phone used in notices |
| <a id="breach.template.subject"></a>`breach.template.subject` | privacy | global+domain | {} | plain |  | yes | data subject notice subject |
| <a id="breach.template.body"></a>`breach.template.body` | privacy | global+domain | {} | plain |  | yes | data subject notice text |
| <a id="breach.notify.audit"></a>`breach.notify.audit` | privacy | global+domain | true | plain |  | yes | breach reminders and changes recorded as security events |
| <a id="breach.notify.webhookurls"></a>`breach.notify.webhookUrls` | privacy | global | [] | plain |  | yes | webhook URLs told about breach events |
| <a id="breach.notify.operatoraddresses"></a>`breach.notify.operatorAddresses` | privacy | global | [] | plain |  | yes | local mailboxes that receive breach reminders |
| <a id="breach.subjects.inapp"></a>`breach.subjects.inApp` | privacy | global+domain | true | plain |  | yes | data subject notices shown in the person's account |
| <a id="breach.subjects.inbox"></a>`breach.subjects.inbox` | privacy | global+domain | true | plain |  | yes | data subject notices delivered to the person's own mailbox |
| <a id="breach.subjects.webhook"></a>`breach.subjects.webhook` | privacy | global+domain | false | plain |  | yes | data subject notices also sent to the webhook URLs |
| <a id="breach.retention.years"></a>`breach.retention.years` | privacy | global | 10 | plain |  | yes | years a closed incident stays in the register |
| <a id="breach.auto.enabled"></a>`breach.auto.enabled` | privacy | global | false | plain |  | yes | draft incidents opened from detections |
| <a id="breach.auto.startclock"></a>`breach.auto.startClock` | privacy | global | "onConfirm" | plain |  | yes | when a draft incident starts the notice clock |
| <a id="breach.auto.assignee"></a>`breach.auto.assignee` | privacy | global | null | plain |  | yes | who a draft incident is assigned to |
| <a id="breach.auto.escalateafterhours"></a>`breach.auto.escalateAfterHours` | privacy | global | 4 | plain |  | yes | hours an unassigned or unconfirmed draft waits before escalation; 0 never |
| <a id="breach.auto.escalateto"></a>`breach.auto.escalateTo` | privacy | global | null | plain |  | yes | who an escalated draft is assigned to |
| <a id="breach.auto.windowminutes"></a>`breach.auto.windowMinutes` | privacy | global | 60 | plain |  | yes | minutes a rule counts events over |
| <a id="breach.auto.theft.threshold"></a>`breach.auto.theft.threshold` | privacy | global | 0 | plain |  | yes | session theft alerts in the window that open a draft; 0 is off |
| <a id="breach.auto.credentialstuffing.threshold"></a>`breach.auto.credentialStuffing.threshold` | privacy | global | 0 | plain |  | yes | sign-in spray or spike events in the window that open a draft; 0 is off |
| <a id="breach.auto.massforward.threshold"></a>`breach.auto.massForward.threshold` | privacy | global | 0 | plain |  | yes | forwarding rule events in the window that open a draft; 0 is off |
| <a id="breach.auto.roleescalation.threshold"></a>`breach.auto.roleEscalation.threshold` | privacy | global | 0 | plain |  | yes | admin role changes in the window that open a draft; 0 is off |
| <a id="breach.auto.exportvolume.threshold"></a>`breach.auto.exportVolume.threshold` | privacy | global | 0 | plain |  | yes | audit and consent exports in the window that open a draft; 0 is off |
| <a id="breach.auto.auditchain.threshold"></a>`breach.auto.auditChain.threshold` | privacy | global | 0 | plain |  | yes | audit chain verification failures that open a draft; 0 is off |
| <a id="breach.auto.backupanomaly.threshold"></a>`breach.auto.backupAnomaly.threshold` | privacy | global | 0 | plain |  | yes | backup or restore failures in the window that open a draft; 0 is off |
| <a id="breach.auto.dsrexport.threshold"></a>`breach.auto.dsrExport.threshold` | privacy | global | 0 | plain |  | yes | data request exports in the window that open a draft; 0 is off |
| <a id="restriction.enabled"></a>`restriction.enabled` | privacy | global+domain | true | plain |  | yes | restrictions of processing allowed |
| <a id="restriction.autoapplyonapproval"></a>`restriction.autoApplyOnApproval` | privacy | global+domain | true | plain |  | yes | restriction applied when a restriction request is approved |
| <a id="restriction.defaultexpirydays"></a>`restriction.defaultExpiryDays` | privacy | global+domain | 0 | plain |  | yes | days until a restriction ends (0 = until lifted) |
| <a id="restriction.notifyuser"></a>`restriction.notifyUser` | privacy | global+domain | true | plain |  | yes | notice to the person on apply and lift |
| <a id="restriction.scope.indexing"></a>`restriction.scope.indexing` | privacy | global+domain | true | plain |  | yes | indexing paused by default |
| <a id="restriction.scope.assistant"></a>`restriction.scope.assistant` | privacy | global+domain | true | plain |  | yes | assistant paused by default |
| <a id="restriction.scope.analytics"></a>`restriction.scope.analytics` | privacy | global+domain | true | plain |  | yes | analytics paused by default |
| <a id="restriction.scope.classification"></a>`restriction.scope.classification` | privacy | global+domain | true | plain |  | yes | classification paused by default |
| <a id="restriction.scope.push"></a>`restriction.scope.push` | privacy | global+domain | true | plain |  | yes | push paused by default |
| <a id="restriction.scope.thirdparty"></a>`restriction.scope.thirdParty` | privacy | global+domain | true | plain |  | yes | thirdParty paused by default |
| <a id="consent.enabled"></a>`consent.enabled` | privacy | global+domain | true | plain |  | yes | purpose consent ledger and Your data section |
| <a id="consent.receipts.retentiondays"></a>`consent.receipts.retentionDays` | privacy | global | 1825 | plain |  | yes | days consent receipts are kept (0 = keep) |
| <a id="consent.art22.notice"></a>`consent.art22.notice` | privacy | global+domain | true | plain |  | yes | automated processing notice shown to users |
| <a id="consent.analytics.basis"></a>`consent.analytics.basis` | privacy | global+domain | "consent" | plain |  | yes | legal basis shown for analytics |
| <a id="consent.analytics.text"></a>`consent.analytics.text` | privacy | global+domain | {} | plain |  | yes | consent text of analytics |
| <a id="consent.analyticstag.basis"></a>`consent.analyticsTag.basis` | privacy | global+domain | "consent" | plain |  | yes | legal basis shown for analyticsTag |
| <a id="consent.analyticstag.text"></a>`consent.analyticsTag.text` | privacy | global+domain | {} | plain |  | yes | consent text of analyticsTag |
| <a id="consent.assistant.basis"></a>`consent.assistant.basis` | privacy | global+domain | "contract" | plain |  | yes | legal basis shown for assistant |
| <a id="consent.assistant.version"></a>`consent.assistant.version` | privacy | global+domain | 1 | plain |  | yes | consent text version of assistant; raising it asks again |
| <a id="consent.assistant.text"></a>`consent.assistant.text` | privacy | global+domain | {} | plain |  | yes | consent text of assistant |
| <a id="consent.push.basis"></a>`consent.push.basis` | privacy | global+domain | "contract" | plain |  | yes | legal basis shown for push |
| <a id="consent.push.version"></a>`consent.push.version` | privacy | global+domain | 1 | plain |  | yes | consent text version of push; raising it asks again |
| <a id="consent.push.text"></a>`consent.push.text` | privacy | global+domain | {} | plain |  | yes | consent text of push |
| <a id="consent.opentracking.basis"></a>`consent.openTracking.basis` | privacy | global+domain | "contract" | plain |  | yes | legal basis shown for openTracking |
| <a id="consent.opentracking.version"></a>`consent.openTracking.version` | privacy | global+domain | 1 | plain |  | yes | consent text version of openTracking; raising it asks again |
| <a id="consent.opentracking.text"></a>`consent.openTracking.text` | privacy | global+domain | {} | plain |  | yes | consent text of openTracking |
| <a id="consent.remotecontent.basis"></a>`consent.remoteContent.basis` | privacy | global+domain | "consent" | plain |  | yes | legal basis shown for remoteContent |
| <a id="consent.remotecontent.text"></a>`consent.remoteContent.text` | privacy | global+domain | {} | plain |  | yes | consent text of remoteContent |
| <a id="consent.integrations.basis"></a>`consent.integrations.basis` | privacy | global+domain | "contract" | plain |  | yes | legal basis shown for integrations |
| <a id="consent.integrations.version"></a>`consent.integrations.version` | privacy | global+domain | 1 | plain |  | yes | consent text version of integrations; raising it asks again |
| <a id="consent.integrations.text"></a>`consent.integrations.text` | privacy | global+domain | {} | plain |  | yes | consent text of integrations |
| <a id="consent.telemetry.basis"></a>`consent.telemetry.basis` | privacy | global+domain | "legitimateInterest" | plain |  | yes | legal basis shown for telemetry |
| <a id="consent.telemetry.text"></a>`consent.telemetry.text` | privacy | global+domain | {} | plain |  | yes | consent text of telemetry |
| <a id="logs.auth.retentiondays"></a>`logs.auth.retentionDays` | observability | global | 1095 | plain |  | yes | authentication history days kept |
| <a id="logs.auth.maxentries"></a>`logs.auth.maxEntries` | observability | global | 50000 | plain |  | yes | maximum authentication history entries |
| <a id="retention.sessions.idledays"></a>`retention.sessions.idleDays` | privacy | global | 1095 | plain |  | yes | Days a browser or native-client session row may sit unused before it is deleted; 0 keeps them |
| <a id="retention.sweeper.enabled"></a>`retention.sweeper.enabled` | privacy | global | true | plain |  | yes | The retention sweeper runs daily and deletes rows older than the limits below |
| <a id="retention.sweeper.batchrows"></a>`retention.sweeper.batchRows` | privacy | global | 500 | plain |  | yes | Rows deleted per statement by the sweeper |
| <a id="retention.sweeper.maxbatches"></a>`retention.sweeper.maxBatches` | privacy | global | 20 | plain |  | yes | Delete statements per store in one run |
| <a id="retention.sweeper.jitterminutes"></a>`retention.sweeper.jitterMinutes` | privacy | global | 30 | plain |  | yes | Spread of the daily start time |
| <a id="maintenance.database.enabled"></a>`maintenance.database.enabled` | privacy | global | true | plain |  | yes | Enable bounded background database maintenance |
| <a id="maintenance.database.orphanbodies"></a>`maintenance.database.orphanBodies` | privacy | global | true | plain |  | yes | Collect unreferenced cached MIME bodies after a grace period; live message bodies are preserved |
| <a id="maintenance.database.expirecachedbodies"></a>`maintenance.database.expireCachedBodies` | privacy | global | true | plain |  | yes | Expire inactive cached MIME bodies only when the active backend can fetch another durable copy; local originals, POP3 mail, drafts and queued messages are protected |
| <a id="maintenance.database.cachedbodyretentiondays"></a>`maintenance.database.cachedBodyRetentionDays` | privacy | global | 60 | plain |  | yes | Days since explicit message-body use before a remotely recoverable cached body can expire; headers, sync and prefetch do not renew this lease |
| <a id="maintenance.database.changelogretentiondays"></a>`maintenance.database.changeLogRetentionDays` | privacy | global | 60 | plain |  | yes | Days of mail delta history to retain; older client tokens require a full resync. Zero retains history indefinitely |
| <a id="maintenance.database.changelogbatchrows"></a>`maintenance.database.changeLogBatchRows` | privacy | global | 1000 | plain |  | yes | Maximum change rows removed per maintenance batch; large states expire in bounded chunks after older client tokens are fenced out |
| <a id="maintenance.database.incrementalvacuum"></a>`maintenance.database.incrementalVacuum` | privacy | global | true | plain |  | yes | Reclaim free SQLite pages incrementally; existing databases require offline conversion once |
| <a id="maintenance.database.intervalseconds"></a>`maintenance.database.intervalSeconds` | privacy | global | 60 | plain |  | yes | Idle seconds between maintenance batches |
| <a id="maintenance.database.batchrows"></a>`maintenance.database.batchRows` | privacy | global | 64 | plain |  | yes | Maximum bodies scanned and collected per batch |
| <a id="maintenance.database.batchmib"></a>`maintenance.database.batchMiB` | privacy | global | 16 | plain |  | yes | Target payload per cleanup batch. Larger unreferenced bodies are collected individually. |
| <a id="maintenance.database.gracehours"></a>`maintenance.database.graceHours` | privacy | global | 24 | plain |  | yes | Minimum hours an unreferenced body remains eligible before deletion |
| <a id="maintenance.database.batchpages"></a>`maintenance.database.batchPages` | privacy | global | 1024 | plain |  | yes | Maximum SQLite pages reclaimed per batch in eight-page steps |
| <a id="maintenance.database.maxrunms"></a>`maintenance.database.maxRunMs` | privacy | global | 250 | plain |  | yes | SQL execution budget per batch; lock waits and bounded passive checkpoints can add time |
| <a id="maintenance.database.minfreemib"></a>`maintenance.database.minFreeMiB` | privacy | global | 16 | plain |  | yes | Minimum SQLite free space before reclaiming pages |
| <a id="maintenance.database.maxwalmib"></a>`maintenance.database.maxWalMiB` | privacy | global | 32 | plain |  | yes | Defer body collection, incremental vacuum and passive checkpoints when WAL files exceed this size |
| <a id="retention.sweeper.vacuumafterrows"></a>`retention.sweeper.vacuumAfterRows` | privacy | global | 100000 | plain |  | yes | Reclaim database space after a run that deleted this many rows |
| <a id="retention.passwordchangeaudit.days"></a>`retention.passwordChangeAudit.days` | privacy | global | 365 | plain |  | yes | Days password-change records are kept; 0 keeps them forever |
| <a id="retention.ssologinaudit.days"></a>`retention.ssoLoginAudit.days` | privacy | global | 365 | plain |  | yes | Days single sign-on login records are kept; 0 keeps them forever |
| <a id="retention.dlpaudit.days"></a>`retention.dlpAudit.days` | privacy | global | 1825 | plain |  | yes | Days data-loss-prevention match records are kept; 0 keeps them forever |
| <a id="retention.assistaudit.days"></a>`retention.assistAudit.days` | privacy | global | 730 | plain |  | yes | Days assistant access records are kept; 0 keeps them forever |
| <a id="retention.alertevents.days"></a>`retention.alertEvents.days` | privacy | global | 1095 | plain |  | yes | Days fired-alert records are kept; 0 keeps them forever |
| <a id="retention.jobruns.days"></a>`retention.jobRuns.days` | privacy | global | 90 | plain |  | yes | Days finished background-job runs are kept; running jobs are never removed |
| <a id="retention.outbox.days"></a>`retention.outbox.days` | privacy | global | 30 | plain |  | yes | Days delivered or cancelled send records are kept; unsent, retrying and failed ones are never removed |
| <a id="retention.expiredcredentials.gracedays"></a>`retention.expiredCredentials.graceDays` | privacy | global | 1 | plain |  | yes | Days an expired token, remembered device, sign-in challenge or image link is kept after it expired; 0 removes it at once |
| <a id="retention.remembereddevices.gracedays"></a>`retention.rememberedDevices.graceDays` | privacy | global | 365 | plain |  | yes | Days to keep remembered-device records after expiry |
| <a id="retention.sourcefailures.gracedays"></a>`retention.sourceFailures.graceDays` | privacy | global | 365 | plain |  | yes | Days to keep per-source authentication failure records after expiry |
| <a id="retention.imagehandles.gracedays"></a>`retention.imageHandles.graceDays` | privacy | global | 365 | plain |  | yes | Days expired image handles are retained before cleanup |
| <a id="retention.ipaddresses.days"></a>`retention.ipAddresses.days` | privacy | global | 1095 | plain |  | yes | Days before stored IP addresses in authentication and audit history are truncated or hashed; 0 keeps them as recorded |
| <a id="retention.ipaddresses.mode"></a>`retention.ipAddresses.mode` | privacy | global | "truncate" | plain |  | yes | Whether old IP addresses are cut to a network prefix or replaced by a short keyed hash |
| <a id="retention.user.enabled"></a>`retention.user.enabled` | privacy | global+domain | true | plain |  | yes | Users may set their own retention rules for folders and mail; the rules run on the server as part of the retention sweep family |
| <a id="retention.user.mindays"></a>`retention.user.minDays` | privacy | global+domain | 7 | plain |  | yes | Fewest days a user rule may wait before it moves or deletes mail; a smaller value is refused when the rule is saved and raised when it runs |
| <a id="retention.user.maxdays"></a>`retention.user.maxDays` | privacy | global+domain | 0 | plain |  | yes | Most days a user rule may wait; 0 sets no ceiling. A larger value is refused when the rule is saved and lowered when it runs |
| <a id="retention.user.maxrules"></a>`retention.user.maxRules` | privacy | global+domain | 50 | plain |  | yes | Most retention rules one user may keep |
| <a id="retention.user.allowpermanentdelete"></a>`retention.user.allowPermanentDelete` | privacy | global+domain | false | plain |  | yes | Whether a user rule may delete mail for good. When off, a delete rule moves mail to Trash and the undo window applies before it is purged |
| <a id="retention.user.undodays"></a>`retention.user.undoDays` | privacy | global+domain | 7 | plain |  | yes | Days mail moved to Trash by a retention rule stays there before it is purged; 0 purges at the next run |
| <a id="retention.user.mandatory"></a>`retention.user.mandatory` | privacy | global+domain | [] | plain |  | yes | Rules every account gets, as folder-role:days entries (for example trash:30 or junk:30). Mail in that folder older than the days is purged; the user cannot change or pause these |
| <a id="retention.user.protectedfolders"></a>`retention.user.protectedFolders` | privacy | global+domain | ["drafts"] | plain |  | yes | Folders retention rules never touch, by role (drafts, sent, inbox, archive) or by folder name |
| <a id="retention.user.templates"></a>`retention.user.templates` | privacy | global+domain | ["newsletters30","receipts365","notifications14","trash30","junk30","read-archive180"] | plain |  | yes | Templates users can adopt in Settings, by id |
| <a id="retention.user.runforrestricted"></a>`retention.user.runForRestricted` | privacy | global | false | plain |  | yes | Whether user rules also run for accounts under a restriction of processing |
| <a id="retention.user.intervalhours"></a>`retention.user.intervalHours` | privacy | global | 24 | plain |  | yes | Hours between runs of the user retention job for one account |
| <a id="retention.user.batchmessages"></a>`retention.user.batchMessages` | privacy | global | 200 | plain |  | yes | Messages one move or delete call handles |
| <a id="retention.user.maxperrun"></a>`retention.user.maxPerRun` | privacy | global | 5000 | plain |  | yes | Most messages the user retention job changes for one account in one run; the rest waits for the next run |
| <a id="retention.user.pausems"></a>`retention.user.pauseMs` | privacy | global | 100 | plain |  | yes | Pause between batches, in milliseconds, so a large cleanup does not load the mail server |
| <a id="retention.user.allowstripattachments"></a>`retention.user.allowStripAttachments` | privacy | global+domain | false | plain |  | yes | Whether users may create rules that remove large attachments from old mail. Off by default; while off the action is hidden, a rule using it is refused and stored ones are skipped |
| <a id="retention.user.strip.minagedays"></a>`retention.user.strip.minAgeDays` | privacy | global+domain | 90 | plain |  | yes | Fewest days a message must be old before a rule may remove its attachments; a smaller value is refused when the rule is saved and raised when it runs |
| <a id="retention.user.strip.minattachmentkb"></a>`retention.user.strip.minAttachmentKb` | privacy | global+domain | 100 | plain |  | yes | Only attachments at least this many KB are removed; smaller ones stay with the message |
| <a id="retention.user.strip.keepinlineimages"></a>`retention.user.strip.keepInlineImages` | privacy | global+domain | true | plain |  | yes | Whether images shown inside the message body are kept when attachments are removed |
| <a id="retention.user.strip.undodays"></a>`retention.user.strip.undoDays` | privacy | global+domain | -1 | plain |  | yes | Days the original message stays in Trash after its attachments were removed; -1 follows retention.user.undoDays, 0 deletes the original at once |
| <a id="retention.user.calendar.enabled"></a>`retention.user.calendar.enabled` | privacy | global+domain | false | plain |  | yes | Whether users may opt calendars in to deleting events that ended a set number of days ago. Off by default; while off the option is hidden and saved choices are not run |
| <a id="retention.user.calendar.mindays"></a>`retention.user.calendar.minDays` | privacy | global+domain | 30 | plain |  | yes | Fewest days after an event ended before a user rule may delete it; a smaller value is refused when saved and raised when it runs |
| <a id="retention.user.calendar.maxdays"></a>`retention.user.calendar.maxDays` | privacy | global+domain | 3650 | plain |  | yes | Most days a user may wait before ended events are deleted; a larger value is refused when saved and lowered when it runs |
| <a id="retention.user.notes.enabled"></a>`retention.user.notes.enabled` | privacy | global+domain | false | plain |  | yes | Whether users may opt in to removing notes not changed for a set number of days. Off by default; removed notes stay restorable for retention.user.undoDays |
| <a id="retention.user.notes.mindays"></a>`retention.user.notes.minDays` | privacy | global+domain | 30 | plain |  | yes | Fewest days a note must be untouched before a user rule may remove it; a smaller value is refused when saved and raised when it runs |
| <a id="retention.user.notes.maxdays"></a>`retention.user.notes.maxDays` | privacy | global+domain | 3650 | plain |  | yes | Most days a user may wait before untouched notes are removed; a larger value is refused when saved and lowered when it runs |
| <a id="retention.class.short.days"></a>`retention.class.short.days` | privacy | global | 365 | plain |  | yes | Ceiling in days for the short class (sessions, tokens, rate limits, jobs, metrics); applies when retention.class.enforce is on |
| <a id="retention.class.medium.days"></a>`retention.class.medium.days` | privacy | global | 1095 | plain |  | yes | Ceiling in days for the medium class (sign-in history, request protection, security notices); must not be below the short class |
| <a id="retention.class.long.days"></a>`retention.class.long.days` | privacy | global | 2555 | plain |  | yes | Days the long class (security audit, administrator actions, requests, consent, tombstones) is kept, archive included; 0 keeps it forever and the console warns. Must not be below the medium class |
| <a id="retention.class.enforce"></a>`retention.class.enforce` | privacy | global | false | plain |  | yes | Clamp each store's own limit to its class ceiling, and treat 0 (keep) as the ceiling. Off leaves the per-store limits as set |
| <a id="retention.archive.enabled"></a>`retention.archive.enabled` | privacy | global | false | plain |  | yes | Move aged rows of the long class into sealed archive files instead of deleting them |
| <a id="retention.archive.directory"></a>`retention.archive.directory` | privacy | global | "archive" | plain |  | yes | Directory for archive files, absolute or relative to the server working directory; no parent-directory segments |
| <a id="retention.archive.batchrows"></a>`retention.archive.batchRows` | privacy | global | 1000 | plain |  | yes | Rows per archive file |
| <a id="retention.archive.maxsegments"></a>`retention.archive.maxSegments` | privacy | global | 10 | plain |  | yes | Archive files one run may write per store |
| <a id="retention.archive.keygeneration"></a>`retention.archive.keyGeneration` | privacy | global | 1 | plain |  | yes | Generation of the key that seals new archive files. Raise it to rotate; earlier files still verify with their own generation |
| <a id="retention.archive.verifydays"></a>`retention.archive.verifyDays` | privacy | global | 7 | plain |  | yes | Days between integrity checks of the archive |
| <a id="retention.archive.legalhold"></a>`retention.archive.legalHold` | privacy | global | false | plain |  | yes | Keep every archive file, whatever the long class limit says |
| <a id="logging.file.enabled"></a>`logging.file.enabled` | observability | global | false | plain |  | yes | Also write the server log to rotating files in logging.file.directory |
| <a id="logging.file.directory"></a>`logging.file.directory` | observability | global | "logs" | plain |  | yes | Directory for rotating log files, absolute or relative to the server working directory; no parent-directory segments |
| <a id="logging.file.maxsizemb"></a>`logging.file.maxSizeMb` | observability | global | 50 | plain |  | yes | Size at which the current log file is rotated, in megabytes |
| <a id="logging.file.rotatehours"></a>`logging.file.rotateHours` | observability | global | 24 | plain |  | yes | Age at which the current log file is rotated, in hours; 0 rotates by size only |
| <a id="logging.file.maxagedays"></a>`logging.file.maxAgeDays` | observability | global | 365 | plain |  | yes | Days rotated log files are kept |
| <a id="logging.file.maxfiles"></a>`logging.file.maxFiles` | observability | global | 14 | plain |  | yes | Most rotated log files kept |
| <a id="logging.file.maxtotalmb"></a>`logging.file.maxTotalMb` | observability | global | 500 | plain |  | yes | Most disk space all rotated log files may use, in megabytes |
| <a id="logging.file.compress"></a>`logging.file.compress` | observability | global | true | plain |  | yes | Compress rotated log files with gzip |
| <a id="logging.level"></a>`logging.level` | observability | global | "info" | plain |  | yes | Log level for every component without its own level |
| <a id="logging.componentlevels"></a>`logging.componentLevels` | observability | global | [] | plain |  | yes | Per-component log levels as component=level, for example mw_imap=debug |
| <a id="logging.redaction.addresses"></a>`logging.redaction.addresses` | observability | global | "full" | plain |  | yes | How email addresses appear in log lines: full, truncated (first letter and domain), hashed or none (removed) |
| <a id="logging.redaction.ips"></a>`logging.redaction.ips` | observability | global | "full" | plain |  | yes | How IP addresses appear in log lines: full, truncated (IPv4 /24, IPv6 /48), hashed or none (removed) |
| <a id="logging.redaction.tokens"></a>`logging.redaction.tokens` | observability | global | true | plain |  | yes | Cut bearer tokens, API keys and similar secrets out of log lines |
| <a id="cookies.enabled"></a>`cookies.enabled` | privacy | global+domain | false | plain |  | yes | Show the cookie consent control; off leaves behaviour as before |
| <a id="cookies.mode"></a>`cookies.mode` | privacy | global+domain | "optIn" | plain |  | yes | Consent model outside the strict regions: optIn (nothing optional until accepted), optOut (defaults apply until rejected), noticeOnly (information, no choice) |
| <a id="cookies.regionmode"></a>`cookies.regionMode` | privacy | global+domain | "optIn" | plain |  | yes | Consent model in the strict regions; same uses cookies.mode there too |
| <a id="cookies.strictregions"></a>`cookies.strictRegions` | privacy | global+domain | ["AT","BE","BG","HR","CY","CZ","DK","EE","FI","FR","DE","GR","HU","IE","IT","LV","LT","LU","MT","NL","PL","PT","RO","SK","SI","ES","SE","IS","LI","NO","GB","CH"] | plain |  | yes | ISO country codes that use cookies.regionMode |
| <a id="cookies.regionheader"></a>`cookies.regionHeader` | privacy | global+domain | "X-Country-Code" | plain |  | yes | Request header (set by a proxy or CDN) holding the visitor country code; the Accept-Language region is the fallback |
| <a id="cookies.unknownregion"></a>`cookies.unknownRegion` | privacy | global+domain | "strict" | plain |  | yes | Which model applies when no country can be determined |
| <a id="cookies.functional.enabled"></a>`cookies.functional.enabled` | privacy | global+domain | true | plain |  | yes | Offer the functional category in the consent control |
| <a id="cookies.functional.default"></a>`cookies.functional.default` | privacy | global+domain | true | plain |  | yes | Pre-selected state of the functional category when the model allows defaults |
| <a id="cookies.analytics.enabled"></a>`cookies.analytics.enabled` | privacy | global+domain | false | plain |  | yes | Offer the analytics category in the consent control |
| <a id="cookies.analytics.default"></a>`cookies.analytics.default` | privacy | global+domain | false | plain |  | yes | Pre-selected state of the analytics category when the model allows defaults |
| <a id="cookies.marketing.enabled"></a>`cookies.marketing.enabled` | privacy | global+domain | false | plain |  | yes | Offer the marketing category in the consent control |
| <a id="cookies.marketing.default"></a>`cookies.marketing.default` | privacy | global+domain | false | plain |  | yes | Pre-selected state of the marketing category when the model allows defaults |
| <a id="cookies.layout"></a>`cookies.layout` | privacy | global+domain | "banner" | plain |  | yes | Consent control layout |
| <a id="cookies.position"></a>`cookies.position` | privacy | global+domain | "bottom" | plain |  | yes | Consent control position |
| <a id="cookies.rejectprominent"></a>`cookies.rejectProminent` | privacy | global+domain | true | plain |  | yes | Show Reject all with the same prominence as Accept all |
| <a id="cookies.policyurl"></a>`cookies.policyUrl` | privacy | global+domain | null | url |  | yes | Cookie policy link |
| <a id="cookies.privacyurl"></a>`cookies.privacyUrl` | privacy | global+domain | null | url |  | yes | Privacy policy link |
| <a id="cookies.policyversion"></a>`cookies.policyVersion` | privacy | global+domain | 1 | plain |  | yes | Policy version; raising it re-prompts when cookies.repromptOnVersion is on |
| <a id="cookies.lifetimedays"></a>`cookies.lifetimeDays` | privacy | global+domain | 365 | plain |  | yes | Days a consent decision stays valid |
| <a id="cookies.repromptonversion"></a>`cookies.repromptOnVersion` | privacy | global+domain | true | plain |  | yes | Ask again when cookies.policyVersion changed since the stored decision |
| <a id="cookies.honourgpc"></a>`cookies.honourGpc` | privacy | global+domain | true | plain |  | yes | Treat a Global Privacy Control signal as rejecting analytics and marketing |
| <a id="cookies.honourdnt"></a>`cookies.honourDnt` | privacy | global+domain | false | plain |  | yes | Treat a Do Not Track signal as rejecting analytics and marketing |
| <a id="cookies.logconsent"></a>`cookies.logConsent` | privacy | global+domain | true | plain |  | yes | Keep a server-side log of consent decisions |
| <a id="cookies.logretentiondays"></a>`cookies.logRetentionDays` | privacy | global+domain | 0 | plain |  | yes | Days consent log rows are kept |
| <a id="cookies.scanintervalhours"></a>`cookies.scanIntervalHours` | privacy | global+domain | 24 | plain |  | yes | Hours between automatic browser storage scans; 0 scans only on demand |
| <a id="cookies.unclassified"></a>`cookies.unclassified` | privacy | global+domain | "report" | plain |  | yes | Handling of storage no inventory entry or rule classifies: report only, or treat as a category |
| <a id="cookies.text.title"></a>`cookies.text.title` | privacy | global+domain | {} | plain |  | yes | Consent control title per locale; empty uses the built-in text |
| <a id="cookies.text.body"></a>`cookies.text.body` | privacy | global+domain | {} | plain |  | yes | Consent control body per locale; empty uses the built-in text |
| <a id="cookies.label.necessary"></a>`cookies.label.necessary` | privacy | global+domain | {} | plain |  | yes | Name of the necessary category per locale |
| <a id="cookies.description.necessary"></a>`cookies.description.necessary` | privacy | global+domain | {} | plain |  | yes | Description of the necessary category per locale |
| <a id="cookies.label.functional"></a>`cookies.label.functional` | privacy | global+domain | {} | plain |  | yes | Name of the functional category per locale |
| <a id="cookies.description.functional"></a>`cookies.description.functional` | privacy | global+domain | {} | plain |  | yes | Description of the functional category per locale |
| <a id="cookies.label.analytics"></a>`cookies.label.analytics` | privacy | global+domain | {} | plain |  | yes | Name of the analytics category per locale |
| <a id="cookies.description.analytics"></a>`cookies.description.analytics` | privacy | global+domain | {} | plain |  | yes | Description of the analytics category per locale |
| <a id="cookies.label.marketing"></a>`cookies.label.marketing` | privacy | global+domain | {} | plain |  | yes | Name of the marketing category per locale |
| <a id="cookies.description.marketing"></a>`cookies.description.marketing` | privacy | global+domain | {} | plain |  | yes | Description of the marketing category per locale |
| <a id="encryption.rotationdays"></a>`encryption.rotationDays` | privacy | global | 365 | plain |  | yes | Days after which the database key is reported as due for rotation; 0 sets no due date |
| <a id="encryption.warnings.enabled"></a>`encryption.warnings.enabled` | privacy | global | true | plain |  | yes | Report plaintext stores and overdue key rotation in the security assessment |
| <a id="compose.feature."></a>`compose.feature.*` | interface | global+domain+user | true | plain |  | yes | Whether a composer feature (ribbon control) is available; id is the COMPOSE_FEATURES id |
| <a id="compose.styles.maxcustom"></a>`compose.styles.maxCustom` | interface | global+domain+user | 20 | plain |  | yes | Most custom paragraph and text styles a user can keep in the composer's Styles gallery; 0 turns custom styles off |
| <a id="compose.styles.defaultset"></a>`compose.styles.defaultSet` | interface | global+domain+user | "default" | plain |  | yes | Style set the composer's Styles gallery starts with |
| <a id="compose.styles.custom"></a>`compose.styles.custom` | interface | global+domain+user | "" | plain |  | yes | A user's custom composer styles, as JSON written by the Styles gallery |
| <a id="mail.badge.headers"></a>`mail.badge.headers` | mail | global+domain+user | true | plain |  | yes | Show badges for Expires, Reply-By, Sensitivity and Supersedes in the reader |
| <a id="compose.layout.defaultfont"></a>`compose.layout.defaultFont` | mail | global+domain+user | "" | plain |  | yes | Default family, size, colour and style for new rich-text or HTML messages |
| <a id="compose.layout.replyfont"></a>`compose.layout.replyFont` | mail | global+domain+user | "" | plain |  | yes | Default font for new text in replies and forwards. Empty inherits the new-message font. |
| <a id="compose.layout.plaintextfont"></a>`compose.layout.plainTextFont` | mail | global+domain+user | "" | plain |  | yes | Display and editing font for plain text in Mailwoman. Plain-text sends carry no font styling. |
| <a id="compose.replyto.show"></a>`compose.replyTo.show` | mail | global+domain+user | "auto" | plain |  | yes | Reply-To row in the composer |
| <a id="compose.replyto.allowoverride"></a>`compose.replyTo.allowOverride` | mail | global+domain | true | plain |  | yes | Users may change the Reply-To header |
| <a id="compose.sentfolder.mode"></a>`compose.sentFolder.mode` | mail | global+domain+user | "default" | plain |  | yes | Where the copy of a sent message is filed |
| <a id="compose.sentfolder.fixedid"></a>`compose.sentFolder.fixedId` | mail | global+domain+user | "" | plain |  | yes | Folder role or id for the fixed sent folder |
| <a id="compose.sentfolder.peridentity"></a>`compose.sentFolder.perIdentity` | mail | global+domain+user | [] | plain |  | yes | Sent folder per identity: identity=folder |
| <a id="compose.sentfolder.rules"></a>`compose.sentFolder.rules` | mail | global+domain+user | [] | plain |  | yes | Sent folder rules: domain:example.com=folder or subject:text=folder |
| <a id="compose.sentfolder.skipcopy"></a>`compose.sentFolder.skipCopy` | mail | global+domain+user | false | plain |  | yes | Never save a copy of sent messages |
| <a id="compose.headers.allowautosubmitted"></a>`compose.headers.allowAutoSubmitted` | mail | global+domain | false | plain |  | yes | Allow setting the Auto-Submitted header |
| <a id="compose.headers.allowthreadingedit"></a>`compose.headers.allowThreadingEdit` | mail | global+domain | false | plain |  | yes | Allow editing In-Reply-To and References |
| <a id="compose.headers.allowcustom"></a>`compose.headers.allowCustom` | mail | global+domain | false | plain |  | yes | Allow custom message headers |
| <a id="compose.headers.allowreturnreceiptto"></a>`compose.headers.allowReturnReceiptTo` | mail | global+domain | false | plain |  | yes | Allow the legacy Return-Receipt-To header |
| <a id="compose.headers.forced"></a>`compose.headers.forced` | mail | global+domain | [] | plain |  | yes | Headers added to every sent message: Name=value |
| <a id="mail.expiry.hideexpired"></a>`mail.expiry.hideExpired` | mail | global+domain+user | "off" | plain |  | yes | How expired messages (Expires header) are shown |
| <a id="compose.insert.maxinlineimagemb"></a>`compose.insert.maxInlineImageMB` | interface | global+domain+user | 10 | plain |  | yes | Largest picture, in MB, the composer places in the message body (larger ones can still be attached) |
| <a id="compose.insert.imageresizedefault"></a>`compose.insert.imageResizeDefault` | interface | global+domain+user | "large" | plain |  | yes | Size preset the composer's Picture from file dialog starts with |
| <a id="servertext."></a>`serverText.*` | serverText | global+domain | {} | plain |  | yes | server_text(id, locale, domain) overrides |
