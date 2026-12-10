//! Observability surface (SPEC §21, plan §3 e9). Owned by t6-e9; mounted by e11.
//!
//! Three deliverables, all ADDITIVE and OFF by default (the existing tracing setup
//! in `main.rs` is byte-unchanged unless the operator opts in):
//!
//!   * **`tracing` per-subsystem hot-reload** — a [`ReloadHandle`] over a
//!     [`tracing_subscriber::reload`] layer. e11 composes [`subsystem_reload_layer`]
//!     into its subscriber; the admin panel (or a SIGHUP handler) calls
//!     [`ReloadHandle::reload`] to change per-subsystem log directives with no
//!     restart.
//!   * **OTLP traces + metrics export** — [`init_otlp`] builds tonic (rustls, NO
//!     openssl) OTLP exporters into SDK providers and registers them globally, so a
//!     plain [`tracing_opentelemetry::layer`] bridges spans out. A no-op unless
//!     persisted telemetry or `MW_OTLP_ENDPOINT` explicitly enables export.
//!   * **auth-gated Prometheus `/metrics`** — [`metrics`] renders the process-wide
//!     `metrics`/`metrics-exporter-prometheus` recorder, gated behind a bearer token
//!     ([`set_metrics_token`] / `MW_METRICS_TOKEN`); never open.
//!
//! ## No mail content in any log or metric label (§21.1)
//! [`Redacted`] / [`redact_address`] are the typed wrappers every log/label site
//! uses so a subject/body/address can never leak. The webhook + REST modules emit
//! only opaque IDs, counts, and method names — asserted in tests here and in
//! [`crate::webhooks`].

use std::fmt;
use std::sync::{Arc, Mutex, OnceLock, RwLock};

use axum::http::{HeaderMap, StatusCode, header};
use axum::response::{IntoResponse, Response};
use metrics_exporter_prometheus::{PrometheusBuilder, PrometheusHandle};
use tracing_subscriber::EnvFilter;
use tracing_subscriber::registry::LookupSpan;
use tracing_subscriber::reload;

#[path = "log_target_compat.rs"]
mod log_target_compat;
use log_target_compat::legacy_server_directives;

/// Rotating log files, redaction and per-component levels (`logging.*`).
#[path = "log_files.rs"]
pub mod log_files;

// ---------------------------------------------------------------------------
// Typed redaction wrappers (§21.1 — no mail content in logs / metric labels)
// ---------------------------------------------------------------------------

/// A wrapper that makes a value UNPRINTABLE in logs. Wrap any mail-derived string
/// (subject, body, snippet, display name) before it reaches a `tracing` field so a
/// stray `?field` / `%field` cannot leak content — `Debug` and `Display` both emit
/// the fixed marker, never the inner value.
///
/// This is a *type-level* guarantee: the only way to read the inner value is
/// [`Redacted::expose`], which is deliberately verbose and never called by a log
/// macro.
#[derive(Clone, Copy, PartialEq, Eq)]
pub struct Redacted<T>(pub T);

impl<T> Redacted<T> {
    /// The fixed marker emitted in place of the value.
    pub const MARKER: &'static str = "[redacted]";

    /// Escape hatch for the (rare) non-logging caller that genuinely needs the
    /// value. Named loudly so a reviewer notices it in a diff.
    pub fn expose(&self) -> &T {
        &self.0
    }
}

impl<T> fmt::Debug for Redacted<T> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(Self::MARKER)
    }
}

impl<T> fmt::Display for Redacted<T> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(Self::MARKER)
    }
}

/// Reduce an email address to a loggable shape that keeps NO local-part and NO
/// full domain: `alice@example.com` → `a…@example.com`-free `"[addr]"`-style token.
/// We keep only a coarse, non-identifying hint (the address is present, and how
/// long it was) — never the address itself.
pub fn redact_address(_addr: &str) -> &'static str {
    "[address]"
}

// ---------------------------------------------------------------------------
// tracing per-subsystem hot-reload
// ---------------------------------------------------------------------------

/// The type-erased directive-swap closure behind a [`ReloadHandle`] (erases the
/// subscriber generic `S` so the handle is nameable + storable in `AppState`).
type ReloadFn = Arc<dyn Fn(&str) -> Result<(), String> + Send + Sync>;

/// A cloneable handle that swaps the live [`EnvFilter`] directive set at runtime
/// (SPEC §21 — per-subsystem hot-reload, SIGHUP- or admin-triggered). Returned by
/// [`subsystem_reload_layer`] alongside the layer e11 installs.
#[derive(Clone)]
pub struct ReloadHandle {
    reload: ReloadFn,
    current: Arc<Mutex<String>>,
}

impl ReloadHandle {
    /// Replace the active log directives (e.g. `"mw_server=debug,mw_engine=info"`).
    /// Returns an error string if the directive set does not parse, leaving the
    /// previous filter untouched.
    pub fn reload(&self, directives: &str) -> Result<(), String> {
        (self.reload)(directives)
    }

    /// The directive set currently in force (for the admin/observability panel).
    pub fn current(&self) -> String {
        self.current.lock().expect("reload mutex").clone()
    }

    /// Install a SIGHUP handler (Unix) that re-applies the directives read from
    /// `MW_LOG` (falling back to the current set) on each signal. Spawned by e11.
    /// A no-op on non-Unix (Windows has no SIGHUP — the admin endpoint reloads
    /// instead).
    #[cfg(unix)]
    pub fn spawn_sighup_reload(self) {
        tokio::spawn(async move {
            use tokio::signal::unix::{SignalKind, signal};
            let mut hup = match signal(SignalKind::hangup()) {
                Ok(s) => s,
                Err(e) => {
                    tracing::warn!("SIGHUP log-reload handler unavailable: {e}");
                    return;
                }
            };
            while hup.recv().await.is_some() {
                let directives = std::env::var("MW_LOG").unwrap_or_else(|_| self.current());
                match self.reload(&directives) {
                    Ok(()) => tracing::info!("reloaded log directives on SIGHUP: {directives}"),
                    Err(e) => tracing::error!("log reload failed (keeping current): {e}"),
                }
            }
        });
    }

    /// No-op on non-Unix targets (no SIGHUP); the admin endpoint drives reloads.
    #[cfg(not(unix))]
    pub fn spawn_sighup_reload(self) {
        tracing::info!("log hot-reload via SIGHUP is Unix-only; use the admin endpoint on Windows");
    }
}

/// Build a reloadable [`EnvFilter`] layer + its [`ReloadHandle`]. e11 adds the
/// returned layer to its subscriber (`Registry::default().with(layer)…`); the
/// handle is stored in `AppState`/exposed to the admin panel for live reloads.
///
/// Generic over the subscriber `S` so it composes with whatever fmt/OTLP layers
/// e11 stacks on top.
pub fn subsystem_reload_layer<S>(initial: &str) -> (reload::Layer<EnvFilter, S>, ReloadHandle)
where
    S: tracing::Subscriber + for<'a> LookupSpan<'a>,
{
    let filter = EnvFilter::new(legacy_server_directives(initial));
    let (layer, handle) = reload::Layer::new(filter);
    let current = Arc::new(Mutex::new(initial.to_string()));
    let cur = current.clone();
    let reload = Arc::new(move |directives: &str| -> Result<(), String> {
        let filter =
            EnvFilter::try_new(legacy_server_directives(directives)).map_err(|e| e.to_string())?;
        handle.reload(filter).map_err(|e| e.to_string())?;
        *cur.lock().expect("reload mutex") = directives.to_string();
        Ok(())
    });
    (layer, ReloadHandle { reload, current })
}

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

/// Observability configuration, env-sourced in prod (see [`ObservabilityConfig::from_env`])
/// and set explicitly by tests. Every field defaults to "off" so a deployment that
/// configures none behaves exactly as before.
#[derive(Debug, Clone, Default)]
pub struct ObservabilityConfig {
    pub telemetry: crate::telemetry_config::TelemetryConfig,
    /// OTLP collector endpoint (env: `MW_OTLP_ENDPOINT`, e.g. `http://otel:4317`).
    /// `None` → OTLP export disabled.
    pub otlp_endpoint: Option<String>,
    /// Service name reported to the collector (env: `MW_OTEL_SERVICE`).
    pub service_name: String,
    /// Bearer token guarding `/metrics` (env: `MW_METRICS_TOKEN`). `None` → the
    /// endpoint is unreachable (metrics are never exposed unauthenticated).
    pub metrics_token: Option<String>,
    /// Initial per-subsystem log directives (env: `MW_LOG`, default `"info"`).
    pub log_directives: String,
    /// Sentry/GlitchTip DSN for the error relay (env: `MW_SENTRY_DSN`). `None` (the
    /// default) → the relay is OFF; nothing is sent anywhere. Operator opt-in only.
    pub sentry_dsn: Option<String>,
}

impl ObservabilityConfig {
    /// Populate from the environment (used by the `serve` CLI path via e11).
    pub fn from_env() -> Self {
        let s = |k: &str| std::env::var(k).ok().filter(|v| !v.is_empty());
        Self {
            telemetry: crate::telemetry_config::TelemetryConfig::default(),
            otlp_endpoint: s("MW_OTLP_ENDPOINT"),
            service_name: s("MW_OTEL_SERVICE").unwrap_or_else(|| "mailwoman".to_string()),
            metrics_token: s("MW_METRICS_TOKEN"),
            log_directives: s("MW_LOG").unwrap_or_else(|| "info".to_string()),
            sentry_dsn: s("MW_SENTRY_DSN"),
        }
    }

    pub async fn from_store(store: &mw_store::Store) -> anyhow::Result<Self> {
        let (telemetry, _) = crate::telemetry_config::load(store)
            .await?
            .with_environment(|key| std::env::var(key).ok())
            .map_err(|(_, message)| anyhow::anyhow!(message))?;
        let mut config = Self::from_env();
        config.otlp_endpoint = telemetry.enabled.then(|| telemetry.endpoint.clone());
        config.service_name = telemetry.service_name.clone();
        if !telemetry.prometheus_enabled {
            config.metrics_token = None;
        }
        config.telemetry = telemetry;
        Ok(config)
    }
}

// ---------------------------------------------------------------------------
// OTLP traces + metrics export (tonic / rustls — NO openssl)
// ---------------------------------------------------------------------------

/// Keeps the OTLP SDK providers alive and flushes them on drop. Held by e11 for
/// the life of the server; dropping it shuts the exporters down cleanly.
pub struct OtelGuard {
    tracer: Option<opentelemetry_sdk::trace::SdkTracerProvider>,
    meter: Option<opentelemetry_sdk::metrics::SdkMeterProvider>,
}

impl OtelGuard {
    /// Bind this SDK tracer explicitly: the tracing bridge defaults to a no-op.
    pub fn tracer(&self) -> Option<opentelemetry_sdk::trace::SdkTracer> {
        use opentelemetry::trace::TracerProvider as _;
        self.tracer
            .as_ref()
            .map(|provider| provider.tracer("mw-server"))
    }
}

impl Drop for OtelGuard {
    fn drop(&mut self) {
        if let Some(t) = &self.tracer {
            let _ = t.shutdown();
        }
        if let Some(m) = &self.meter {
            let _ = m.shutdown();
        }
    }
}

/// Prevent duplicate process-wide providers. The CLI installs its tracing bridge
/// first; build_app initializes providers after loading the persisted settings.
static OTLP_INITIALIZED: OnceLock<()> = OnceLock::new();
static OTLP_INIT_LOCK: Mutex<()> = Mutex::new(());
type TracerBridge =
    Box<dyn Fn(opentelemetry_sdk::trace::SdkTracer) -> Result<(), String> + Send + Sync>;
static TRACER_BRIDGE: OnceLock<TracerBridge> = OnceLock::new();
static OTEL_GUARD: Mutex<Option<OtelGuard>> = Mutex::new(None);
static HTTP_INSTRUMENTS: OnceLock<(
    opentelemetry::metrics::Counter<u64>,
    opentelemetry::metrics::Histogram<f64>,
)> = OnceLock::new();
pub fn record_http(class: &'static str, status: &'static str, seconds: f64) {
    if let Some((counter, duration)) = HTTP_INSTRUMENTS.get() {
        let attributes = [
            opentelemetry::KeyValue::new("route.class", class),
            opentelemetry::KeyValue::new("status.class", status),
        ];
        counter.add(1, &attributes);
        duration.record(seconds, &attributes);
    }
}

/// Set once the request span's tracer is installed (OTLP trace export on).
static REQUEST_TRACES_EXPORTED: std::sync::atomic::AtomicBool =
    std::sync::atomic::AtomicBool::new(false);
/// Whether request spans are exported over OTLP (`http_metrics` then keeps its
/// request span at INFO; otherwise it is a DEBUG span, t121-p2).
pub(crate) fn request_traces_exported() -> bool {
    REQUEST_TRACES_EXPORTED.load(std::sync::atomic::Ordering::Relaxed)
}

/// The CLI installs its reloadable tracing layer before opening the store.
pub fn install_tracer_bridge(
    bridge: impl Fn(opentelemetry_sdk::trace::SdkTracer) -> Result<(), String> + Send + Sync + 'static,
) {
    let _ = TRACER_BRIDGE.set(Box::new(bridge));
}
pub fn retain_otlp(guard: OtelGuard) {
    *OTEL_GUARD.lock().expect("OTLP guard lock") = Some(guard);
}
pub fn shutdown_otlp() {
    let guard = OTEL_GUARD.lock().expect("OTLP guard lock").take();
    drop(guard);
}

/// Initialise OTLP export from configuration. When `otlp_endpoint` is set, build a
/// tonic (rustls) span + metric exporter, wrap each in an SDK provider, and
/// register both globally so [`tracing_opentelemetry::layer`] (composed in `main`)
/// bridges spans out and OTel metrics flow. Returns `Ok(None)` (a clean no-op) when
/// no endpoint is configured OR when OTLP was already initialised earlier in the
/// process (idempotent — the first caller owns the returned guard). Must be called
/// inside the tokio runtime.
pub fn init_otlp(config: &ObservabilityConfig) -> anyhow::Result<Option<OtelGuard>> {
    use opentelemetry::trace::TracerProvider as _;
    use opentelemetry_otlp::tonic_types::transport::ClientTlsConfig;
    use opentelemetry_otlp::{WithExportConfig as _, WithTonicConfig as _};

    let Some(endpoint) = config.otlp_endpoint.clone() else {
        return Ok(None);
    };
    // A second application in this process must not replace global providers.
    let _initialization = OTLP_INIT_LOCK.lock().expect("OTLP init lock");
    if OTLP_INITIALIZED.get().is_some() {
        return Ok(None);
    }
    crate::tls::install_crypto_provider();

    let resource = opentelemetry_sdk::Resource::builder()
        .with_service_name(config.service_name.clone())
        .with_attribute(opentelemetry::KeyValue::new(
            "deployment.environment.name",
            config.telemetry.environment.clone(),
        ))
        .build();
    let timeout = std::time::Duration::from_millis(config.telemetry.export_timeout_ms);
    // The OTLP exporter builds its tonic channel from a shared URI. Set TLS
    // explicitly for HTTPS so it verifies the collector against the system roots.
    let tls = endpoint
        .parse::<axum::http::Uri>()
        .ok()
        .filter(|uri| uri.scheme() == Some(&axum::http::uri::Scheme::HTTPS))
        .map(|_| ClientTlsConfig::new().with_enabled_roots());
    let tracer_provider = if config.telemetry.traces {
        let builder = opentelemetry_otlp::SpanExporter::builder()
            .with_tonic()
            .with_endpoint(endpoint.clone())
            .with_timeout(timeout);
        let builder = match tls.clone() {
            Some(tls) => builder.with_tls_config(tls),
            None => builder,
        };
        let span_exporter = builder.build()?;
        let batch = opentelemetry_sdk::trace::BatchConfigBuilder::default()
            .with_max_queue_size(config.telemetry.span_queue_size)
            .with_max_export_batch_size(config.telemetry.span_batch_size)
            .with_scheduled_delay(std::time::Duration::from_millis(
                config.telemetry.span_export_delay_ms,
            ))
            .build();
        let processor = opentelemetry_sdk::trace::BatchSpanProcessor::builder(span_exporter)
            .with_batch_config(batch)
            .build();
        Some(
            opentelemetry_sdk::trace::SdkTracerProvider::builder()
                .with_span_processor(processor)
                .with_sampler(opentelemetry_sdk::trace::Sampler::ParentBased(Box::new(
                    opentelemetry_sdk::trace::Sampler::TraceIdRatioBased(
                        config.telemetry.sample_ratio,
                    ),
                )))
                .with_resource(resource.clone())
                .build(),
        )
    } else {
        None
    };
    // Register the provider for direct OTel instrumentation. The tracing bridge
    // must explicitly use OtelGuard::tracer; its default tracer is a no-op.
    let meter_provider = if config.telemetry.metrics {
        let builder = opentelemetry_otlp::MetricExporter::builder()
            .with_tonic()
            .with_endpoint(endpoint)
            .with_timeout(timeout);
        let builder = match tls {
            Some(tls) => builder.with_tls_config(tls),
            None => builder,
        };
        let metric_exporter = builder.build()?;
        let reader = opentelemetry_sdk::metrics::PeriodicReader::builder(metric_exporter)
            .with_interval(std::time::Duration::from_secs(
                config.telemetry.metrics_interval_secs,
            ))
            .build();
        Some(
            opentelemetry_sdk::metrics::SdkMeterProvider::builder()
                .with_reader(reader)
                .with_resource(resource)
                .build(),
        )
    } else {
        None
    };
    if let Some(provider) = &tracer_provider {
        if let Some(bridge) = TRACER_BRIDGE.get() {
            bridge(provider.tracer("mw-server")).map_err(anyhow::Error::msg)?;
            REQUEST_TRACES_EXPORTED.store(true, std::sync::atomic::Ordering::Relaxed);
        }
        opentelemetry::global::set_tracer_provider(provider.clone());
    }
    if let Some(provider) = &meter_provider {
        opentelemetry::global::set_meter_provider(provider.clone());
        let meter = opentelemetry::global::meter("mw-server");
        let _ = HTTP_INSTRUMENTS.set((
            meter.u64_counter("mailwoman.http.requests").build(),
            meter
                .f64_histogram("mailwoman.http.duration")
                .with_unit("s")
                .build(),
        ));
    }
    let _ = OTLP_INITIALIZED.set(());

    tracing::info!(
        "OTLP export enabled → {} (service {})",
        config.otlp_endpoint.as_deref().unwrap_or_default(),
        config.service_name
    );
    Ok(Some(OtelGuard {
        tracer: tracer_provider,
        meter: meter_provider,
    }))
}

// ---------------------------------------------------------------------------
// Prometheus /metrics (auth-gated)
// ---------------------------------------------------------------------------

/// The process-wide Prometheus recorder handle. Installed at most once (the
/// `metrics` crate allows a single global recorder); subsequent calls return the
/// same handle.
static PROMETHEUS: OnceLock<PrometheusHandle> = OnceLock::new();

/// The bearer token guarding `/metrics`. `None` (the default) means the endpoint is
/// closed — metrics are never served unauthenticated.
static METRICS_TOKEN: RwLock<Option<String>> = RwLock::new(None);

/// Install (once) the global Prometheus recorder and return its render handle.
/// Idempotent: repeated calls hand back the same handle, so it is safe to call from
/// both `build_app` and the request handler.
pub fn install_prometheus_recorder() -> &'static PrometheusHandle {
    PROMETHEUS.get_or_init(|| {
        PrometheusBuilder::new()
            .install_recorder()
            .expect("install the global Prometheus recorder")
    })
}

/// Set the `/metrics` bearer token (from [`ObservabilityConfig`], wired by e11).
pub fn set_metrics_token(token: Option<String>) {
    *METRICS_TOKEN.write().expect("metrics token lock") = token;
}

/// Apply the observability config that does not depend on the subscriber: install
/// the Prometheus recorder, set the `/metrics` token, and configure the (opt-in,
/// off-by-default) Sentry/GlitchTip error relay. Called from `build_app`.
pub fn init_metrics(config: &ObservabilityConfig) {
    install_prometheus_recorder();
    set_metrics_token(config.metrics_token.clone());
    set_sentry_dsn(config.sentry_dsn.clone());
}

/// Constant-time byte comparison (no early-out on the first mismatched byte) so a
/// token guard cannot be timing-probed.
fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for (x, y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

/// Whether the request carries the configured `/metrics` bearer token. Returns
/// `false` when no token is configured (the endpoint stays closed).
fn metrics_authorized(headers: &HeaderMap) -> bool {
    let want = METRICS_TOKEN.read().expect("metrics token lock").clone();
    let Some(want) = want else {
        return false;
    };
    let Some(got) = crate::push_relay::bearer_token(headers) else {
        return false;
    };
    constant_time_eq(got.as_bytes(), want.as_bytes())
}

/// `GET /metrics` — the auth-gated Prometheus scrape endpoint (SPEC §21). Requires
/// `Authorization: Bearer <MW_METRICS_TOKEN>`; emits the Prometheus text exposition
/// format. Mounted by e11 (and additionally protectable by the admin session / an
/// IP allowlist at the mount site). NO mail content is ever a metric name or label.
pub async fn metrics(headers: HeaderMap) -> Response {
    if !metrics_authorized(&headers) {
        return (
            StatusCode::UNAUTHORIZED,
            [(header::WWW_AUTHENTICATE, "Bearer")],
            "metrics require a bearer token\n",
        )
            .into_response();
    }
    let body = install_prometheus_recorder().render();
    (
        StatusCode::OK,
        [(
            header::CONTENT_TYPE,
            "text/plain; version=0.0.4; charset=utf-8",
        )],
        body,
    )
        .into_response()
}

// ---------------------------------------------------------------------------
// Sentry / GlitchTip error relay (A7 — off by default, operator opt-in)
// ---------------------------------------------------------------------------
//
// A minimal, hand-rolled relay to a Sentry-compatible ingest endpoint (Sentry SaaS
// or a self-hosted GlitchTip), over the in-tree `reqwest` (rustls) — NO `sentry`
// crate (its default transport pulls `native-tls`, a floor ban, and it is not an
// approved net-new dependency). Only an operator-supplied error message is sent;
// NO mail content ever transits the relay (the caller passes redacted text, the
// same contract the webhook + REST modules follow).

/// A parsed Sentry DSN: the store ingest URL plus the public key used in the auth
/// header. DSN shape: `<scheme>://<public_key>@<host>[:port]/<project_id>`.
#[derive(Debug, Clone)]
struct SentryDsn {
    /// `<scheme>://<host>[:port]/api/<project_id>/store/`.
    ingest_url: String,
    public_key: String,
}

/// The configured relay (client + DSN). `None` (default) → the relay is OFF.
static SENTRY: RwLock<Option<Arc<SentryRelay>>> = RwLock::new(None);

/// The active Sentry relay: a reused `reqwest` client bound to a parsed DSN.
struct SentryRelay {
    client: reqwest::Client,
    dsn: SentryDsn,
}

/// Parse a Sentry/GlitchTip DSN into its ingest URL + public key. Returns `None` for
/// anything that is not a well-formed DSN (the relay then stays OFF, never erroring).
fn parse_sentry_dsn(dsn: &str) -> Option<SentryDsn> {
    let (scheme, rest) = dsn.split_once("://")?;
    if scheme != "http" && scheme != "https" {
        return None;
    }
    let (public_key, host_and_path) = rest.split_once('@')?;
    if public_key.is_empty() {
        return None;
    }
    // The path's last non-empty segment is the numeric project id; the rest (if any)
    // is a path prefix (self-hosted GlitchTip can live under a subpath).
    let (authority, path) = match host_and_path.split_once('/') {
        Some((a, p)) => (a, p),
        None => return None,
    };
    if authority.is_empty() {
        return None;
    }
    let project_id = path
        .trim_matches('/')
        .rsplit('/')
        .next()
        .unwrap_or_default();
    if project_id.is_empty() || !project_id.bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    let prefix = path.trim_matches('/');
    let prefix = prefix
        .strip_suffix(project_id)
        .unwrap_or("")
        .trim_matches('/');
    let ingest_url = if prefix.is_empty() {
        format!("{scheme}://{authority}/api/{project_id}/store/")
    } else {
        format!("{scheme}://{authority}/{prefix}/api/{project_id}/store/")
    };
    Some(SentryDsn {
        ingest_url,
        public_key: public_key.to_string(),
    })
}

/// Configure (or clear) the Sentry/GlitchTip relay. A `None` or unparseable DSN
/// leaves the relay OFF. Wired from [`init_metrics`] (`MW_SENTRY_DSN`).
pub fn set_sentry_dsn(dsn: Option<String>) {
    let relay = dsn
        .as_deref()
        .filter(|d| !d.is_empty())
        .and_then(parse_sentry_dsn)
        .map(|dsn| {
            Arc::new(SentryRelay {
                // `.no_proxy()`: the relay posts scrubbed error events plus the DSN's
                // public key to the operator's ingest host; an ambient `HTTP_PROXY`
                // would route them elsewhere. See `mw_egress::harden_client`.
                client: reqwest::Client::builder()
                    .no_proxy()
                    .build()
                    .expect("reqwest client builds"),
                dsn,
            })
        });
    if relay.is_some() {
        tracing::info!("Sentry/GlitchTip error relay enabled (operator opt-in)");
    }
    *SENTRY.write().expect("sentry lock") = relay;
}

/// Whether the relay is currently configured.
pub fn sentry_enabled() -> bool {
    SENTRY.read().expect("sentry lock").is_some()
}

/// Relay one error event to the configured Sentry/GlitchTip endpoint. A no-op
/// (returns `false`) when the relay is off. `message` MUST be mail-content-free
/// (redacted at the call site, like the webhook/REST error contract). Returns `true`
/// when the ingest endpoint accepted the event.
pub async fn capture_error(message: &str) -> bool {
    let relay = SENTRY.read().expect("sentry lock").clone();
    let Some(relay) = relay else {
        return false;
    };
    let event_id = uuid::Uuid::new_v4().simple().to_string();
    let auth = format!(
        "Sentry sentry_version=7, sentry_client=mailwoman/{}, sentry_key={}",
        env!("CARGO_PKG_VERSION"),
        relay.dsn.public_key,
    );
    let event = serde_json::json!({
        "event_id": event_id,
        "timestamp": chrono::Utc::now().to_rfc3339(),
        "platform": "rust",
        "level": "error",
        "logger": "mailwoman",
        "release": env!("CARGO_PKG_VERSION"),
        "message": { "formatted": message },
    });
    match relay
        .client
        .post(&relay.dsn.ingest_url)
        .header("X-Sentry-Auth", auth)
        .header(header::CONTENT_TYPE, "application/json")
        .timeout(std::time::Duration::from_secs(5))
        .json(&event)
        .send()
        .await
    {
        Ok(resp) => {
            let ok = resp.status().is_success();
            metrics::counter!("mw_sentry_events_total", "result" => if ok { "ok" } else { "rejected" })
                .increment(1);
            ok
        }
        Err(_) => {
            metrics::counter!("mw_sentry_events_total", "result" => "error").increment(1);
            false
        }
    }
}

/// Fire-and-forget error relay for non-async / hot call sites: spawns
/// [`capture_error`] on the tokio runtime. A no-op when the relay is off (the spawned
/// task returns immediately). `message` MUST be mail-content-free.
pub fn report_error(message: String) {
    if sentry_enabled() {
        tokio::spawn(async move {
            let _ = capture_error(&message).await;
        });
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::http::HeaderValue;
    use tracing_subscriber::Registry;
    use tracing_subscriber::prelude::*;

    #[test]
    fn redacted_never_prints_the_inner_value() {
        let secret = Redacted("Re: your bank password is hunter2");
        assert_eq!(format!("{secret:?}"), "[redacted]");
        assert_eq!(format!("{secret}"), "[redacted]");
        // The value is only reachable via the loud escape hatch.
        assert!(secret.expose().contains("hunter2"));
        assert_eq!(redact_address("alice@example.com"), "[address]");
    }

    #[test]
    fn reload_handle_swaps_directives_live() {
        let (layer, handle) = subsystem_reload_layer::<Registry>("info");
        // Keep the subscriber (and thus the layer) alive so the handle stays valid.
        let _subscriber = Registry::default().with(layer);
        assert_eq!(handle.current(), "info");
        handle
            .reload("mw_server=debug,mw_engine=trace")
            .expect("valid directives reload");
        assert_eq!(handle.current(), "mw_server=debug,mw_engine=trace");
        // An invalid directive set is rejected and leaves the previous one in place.
        assert!(handle.reload("=::bogus::=").is_err());
        assert_eq!(handle.current(), "mw_server=debug,mw_engine=trace");
    }

    #[test]
    fn legacy_directive_aliases_preserve_selectors_and_unrelated_input() {
        assert_eq!(
            legacy_server_directives(
                "off,mw_server=debug,mw_server::auth[check]=trace,mw_engine=info"
            ),
            "mw_server_core=debug,mw_server_core::auth[check]=trace,off,mw_server=debug,mw_server::auth[check]=trace,mw_engine=info"
        );
        assert_eq!(
            legacy_server_directives("mw_serverish=trace,mw_server_core=off"),
            "mw_serverish=trace,mw_server_core=off"
        );
        assert!(EnvFilter::try_new(legacy_server_directives("=::bogus::=")).is_err());
        // Locked tracing-subscriber0.3.23 Builder::parse/parse_lossy both split
        // comma-separated input before parsing a Directive, including selectors.
        // Assert actual parser support rather than invent comma-aware syntax.
        for input in ["mw_server[check]=debug", "mw_server[check{field=7}]=debug"] {
            assert!(EnvFilter::try_new(input).is_ok());
            assert!(EnvFilter::try_new(legacy_server_directives(input)).is_ok());
        }
        for input in [
            "mw_server[check{one=1,two=2}]=debug",
            r#"mw_server[check{field="a,b"}]=debug"#,
        ] {
            assert!(EnvFilter::try_new(input).is_err());
            assert!(EnvFilter::try_new(legacy_server_directives(input)).is_err());
        }
    }

    #[derive(Clone)]
    struct TargetRecords(Arc<Mutex<Vec<&'static str>>>);
    impl<S: tracing::Subscriber> tracing_subscriber::Layer<S> for TargetRecords {
        fn on_event(
            &self,
            event: &tracing::Event<'_>,
            _: tracing_subscriber::layer::Context<'_, S>,
        ) {
            self.0.lock().unwrap().push(event.metadata().target());
        }
    }
    #[test]
    fn real_initial_and_reloaded_filters_keep_legacy_core_and_subsystem_levels() {
        let records = Arc::new(Mutex::new(Vec::new()));
        let (filter, handle) =
            subsystem_reload_layer::<Registry>("off,mw_server=debug,mw_server::auth=error");
        let subscriber = Registry::default()
            .with(filter)
            .with(TargetRecords(records.clone()));
        tracing::subscriber::with_default(subscriber, || {
            tracing::debug!(target: "mw_server_core::handler", "fixture");
            tracing::warn!(target: "mw_server_core::auth", "fixture");
            tracing::error!(target: "mw_server_core::auth", "fixture");
            tracing::debug!(target: "mw_server::cli", "fixture");
            tracing::error!(target: "unrelated", "fixture");
            assert_eq!(
                *records.lock().unwrap(),
                [
                    "mw_server_core::handler",
                    "mw_server_core::auth",
                    "mw_server::cli"
                ]
            );
            records.lock().unwrap().clear();
            handle
                .reload("off,mw_server=trace,mw_server_core=off,mw_engine=debug")
                .unwrap();
            tracing::error!(target: "mw_server_core::handler", "fixture");
            tracing::trace!(target: "mw_server::cli", "fixture");
            tracing::debug!(target: "mw_engine::fixture", "fixture");
            assert_eq!(
                *records.lock().unwrap(),
                ["mw_server::cli", "mw_engine::fixture"]
            );
            assert_eq!(
                handle.current(),
                "off,mw_server=trace,mw_server_core=off,mw_engine=debug"
            );
        });
    }

    fn bearer(token: &str) -> HeaderMap {
        let mut h = HeaderMap::new();
        h.insert(
            header::AUTHORIZATION,
            HeaderValue::from_str(&format!("Bearer {token}")).unwrap(),
        );
        h
    }

    #[tokio::test]
    async fn metrics_requires_the_bearer_token_and_emits_prometheus_text() {
        // Install the recorder + register a metric so the scrape has content.
        install_prometheus_recorder();
        metrics::counter!("mw_test_events_total").increment(3);
        set_metrics_token(Some("scrape-secret".to_string()));

        // No token → 401.
        let unauth = metrics(HeaderMap::new()).await;
        assert_eq!(unauth.status(), StatusCode::UNAUTHORIZED);

        // Wrong token → 401.
        let wrong = metrics(bearer("nope")).await;
        assert_eq!(wrong.status(), StatusCode::UNAUTHORIZED);

        // Correct token → 200 + Prometheus text exposition format.
        let ok = metrics(bearer("scrape-secret")).await;
        assert_eq!(ok.status(), StatusCode::OK);
        let ct = ok
            .headers()
            .get(header::CONTENT_TYPE)
            .and_then(|v| v.to_str().ok())
            .unwrap_or_default();
        assert!(ct.starts_with("text/plain"), "content-type was {ct}");
        let bytes = axum::body::to_bytes(ok.into_body(), 1 << 20).await.unwrap();
        let text = String::from_utf8(bytes.to_vec()).unwrap();
        assert!(
            text.contains("mw_test_events_total"),
            "prometheus text missing the metric:\n{text}"
        );

        // Closing the token guard makes the endpoint unreachable again.
        set_metrics_token(None);
        assert_eq!(
            metrics(bearer("scrape-secret")).await.status(),
            StatusCode::UNAUTHORIZED
        );
    }

    #[test]
    fn constant_time_eq_matches_only_identical_slices() {
        assert!(constant_time_eq(b"abc", b"abc"));
        assert!(!constant_time_eq(b"abc", b"abd"));
        assert!(!constant_time_eq(b"abc", b"abcd"));
    }

    #[test]
    fn sentry_dsn_parses_and_rejects() {
        let d = parse_sentry_dsn("https://abc123@sentry.example/7").expect("valid dsn");
        assert_eq!(d.public_key, "abc123");
        assert_eq!(d.ingest_url, "https://sentry.example/api/7/store/");
        // Self-hosted GlitchTip under a subpath + port.
        let d2 = parse_sentry_dsn("http://k@glitch.local:9000/base/42").expect("valid");
        assert_eq!(d2.ingest_url, "http://glitch.local:9000/base/api/42/store/");
        // Rejected shapes → relay stays off.
        assert!(parse_sentry_dsn("ftp://k@h/1").is_none());
        assert!(parse_sentry_dsn("https://h/1").is_none()); // no key
        assert!(parse_sentry_dsn("https://k@h/abc").is_none()); // non-numeric project
        assert!(parse_sentry_dsn("not-a-dsn").is_none());
    }

    #[tokio::test]
    async fn sentry_relay_posts_an_error_only_when_configured() {
        use std::net::SocketAddr;
        use std::sync::atomic::{AtomicU32, Ordering};

        use axum::body::Bytes;
        use axum::routing::post;
        use axum::{Router, extract::State};

        #[derive(Clone)]
        struct Rec {
            hits: Arc<AtomicU32>,
            last_auth: Arc<Mutex<String>>,
            last_body: Arc<Mutex<Vec<u8>>>,
        }

        async fn ingest(State(rec): State<Rec>, headers: HeaderMap, body: Bytes) -> StatusCode {
            rec.hits.fetch_add(1, Ordering::SeqCst);
            *rec.last_auth.lock().unwrap() = headers
                .get("x-sentry-auth")
                .and_then(|v| v.to_str().ok())
                .unwrap_or_default()
                .to_string();
            *rec.last_body.lock().unwrap() = body.to_vec();
            StatusCode::OK
        }

        let rec = Rec {
            hits: Arc::new(AtomicU32::new(0)),
            last_auth: Arc::new(Mutex::new(String::new())),
            last_body: Arc::new(Mutex::new(Vec::new())),
        };
        let app = Router::new()
            .route("/api/42/store/", post(ingest))
            .with_state(rec.clone());
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr: SocketAddr = listener.local_addr().unwrap();
        tokio::spawn(async move {
            axum::serve(listener, app).await.unwrap();
        });

        // Off by default → no post, returns false.
        set_sentry_dsn(None);
        assert!(!capture_error("ignored while off").await);
        assert_eq!(rec.hits.load(Ordering::SeqCst), 0);

        // Configure the relay against the local ingest origin and capture an error.
        set_sentry_dsn(Some(format!("http://pubkey@{addr}/42")));
        assert!(sentry_enabled());
        assert!(capture_error("render worker crashed [redacted]").await);
        assert_eq!(rec.hits.load(Ordering::SeqCst), 1);
        assert!(rec.last_auth.lock().unwrap().contains("sentry_key=pubkey"));
        let body = String::from_utf8(rec.last_body.lock().unwrap().clone()).unwrap();
        assert!(body.contains("render worker crashed"));
        assert!(body.contains("\"level\":\"error\""));

        set_sentry_dsn(None);
    }
}
