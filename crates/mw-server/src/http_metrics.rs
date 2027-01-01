//! Request metrics by route class (t32-admin §2.3, f08/e13; mini-slot
//! `t32-http-metrics`, handed to f09/e78 for per-route-template labels).
//!
//! [`layer`] is a middleware mounted once around the whole app (`lib.rs`). For
//! every response it records
//!
//! * `mw_http_requests_total{class, status}` (status = `2xx`/`3xx`/`4xx`/`5xx`/`1xx`)
//!   and `mw_http_request_duration_seconds{class}` on the Prometheus recorder
//!   (`/metrics`);
//! * counters since the process started, per class ([`summary`]);
//! * a ring of the last 60 one-minute buckets, per class: requests, 4xx, 5xx and a
//!   fixed-bucket latency histogram from which p50/p95/p99 are read ([`traffic_series`]).
//!
//! Everything here is per process: a deployment with several replicas has one ring
//! per replica, and the API says so (`perProcess: true`).
//!
//! **Labels.** The class is one of seven fixed words ([`RouteClass`]); no path,
//! address, account, query text or token ever becomes a label.
//!
//! **Percentiles** are the upper bound of the latency bucket that holds the rank
//! (buckets in [`BUCKETS_MS`]); sub-ms samples retain microseconds; samples from one millisecond through one second retain integer-ms values. Resolution metadata distinguishes wider slow bins. A minute
//! with no requests reports `0`.

use std::sync::Mutex;
use std::time::{Instant, SystemTime, UNIX_EPOCH};

use axum::extract::Request;
use axum::middleware::Next;
use axum::response::Response;
use serde::Serialize;

/// The route classes (t32-admin §2.3).
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum RouteClass {
    Login,
    Twofa,
    Jmap,
    Upload,
    Admin,
    Api,
    Static,
}

impl RouteClass {
    /// Every class, in a fixed order (the ring's index order).
    pub const ALL: [RouteClass; 7] = [
        RouteClass::Login,
        RouteClass::Twofa,
        RouteClass::Jmap,
        RouteClass::Upload,
        RouteClass::Admin,
        RouteClass::Api,
        RouteClass::Static,
    ];

    /// The wire and label form.
    pub const fn as_str(self) -> &'static str {
        match self {
            RouteClass::Login => "login",
            RouteClass::Twofa => "twofa",
            RouteClass::Jmap => "jmap",
            RouteClass::Upload => "upload",
            RouteClass::Admin => "admin",
            RouteClass::Api => "api",
            RouteClass::Static => "static",
        }
    }

    const fn index(self) -> usize {
        self as usize
    }
}

/// Does `path` equal `prefix` or continue it with `/`?
fn under(path: &str, prefix: &str) -> bool {
    path.strip_prefix(prefix)
        .is_some_and(|rest| rest.is_empty() || rest.starts_with('/'))
}

/// The class of a request path (the deploy prefix already removed by the nest).
pub fn classify(path: &str) -> RouteClass {
    if under(path, "/api/login/2fa") || under(path, "/api/account/2fa") {
        return RouteClass::Twofa;
    }
    if under(path, "/api/login")
        || under(path, "/api/logout")
        || under(path, "/api/discover")
        || under(path, "/api/sso")
        || under(path, "/oauth")
    {
        return RouteClass::Login;
    }
    if under(path, "/jmap/upload") {
        return RouteClass::Upload;
    }
    if under(path, "/jmap") || under(path, "/.well-known/jmap") {
        return RouteClass::Jmap;
    }
    if under(path, &mw_admin::config::admin_path_shared()) {
        return RouteClass::Admin;
    }
    if under(path, "/api")
        || under(path, "/dav")
        || under(path, "/mcp")
        || under(path, "/metrics")
        || under(path, "/healthz")
        || under(path, "/.well-known")
    {
        return RouteClass::Api;
    }
    RouteClass::Static
}

/// Integer-ms bounds from one millisecond through one second; v3 adds sub-ms microsecond bins.
pub use mw_store::request_metrics::PRECISE_LATENCY_BOUNDS_MS as BUCKETS_MS;
pub const WINDOW_MINS: usize = 60;
const NCLASSES: usize = RouteClass::ALL.len();

#[derive(Clone, Default)]
struct Cell {
    requests: u64,
    errors4xx: u64,
    errors5xx: u64,
    hist: mw_store::request_metrics::Counts,
}
impl Cell {
    fn add(&mut self, status: u16, ms: u64) {
        self.requests = self.requests.saturating_add(1);
        self.errors4xx = self
            .errors4xx
            .saturating_add(u64::from((400..500).contains(&status)));
        self.errors5xx = self.errors5xx.saturating_add(u64::from(status >= 500));
        self.hist.record(status, ms);
    }
    fn add_us(&mut self, status: u16, micros: u64) {
        self.requests = self.requests.saturating_add(1);
        self.errors4xx = self
            .errors4xx
            .saturating_add(u64::from((400..500).contains(&status)));
        self.errors5xx = self.errors5xx.saturating_add(u64::from(status >= 500));
        self.hist.record_us(status, micros);
    }
    fn merge(&mut self, other: &Self) {
        self.requests = self.requests.saturating_add(other.requests);
        self.errors4xx = self.errors4xx.saturating_add(other.errors4xx);
        self.errors5xx = self.errors5xx.saturating_add(other.errors5xx);
        self.hist.merge(&other.hist);
    }
    fn quantile_ms(&self, q: f64) -> f64 {
        self.hist
            .precise_percentile_ms((q * 100.0).round() as u64)
            .unwrap_or(0.0)
    }
}

#[derive(Clone, Default)]
struct Slot {
    /// Unix minute this slot holds; a slot from an older minute reads as empty.
    minute: u64,
    cells: [Cell; NCLASSES],
}

struct Metrics {
    started_at: u64,
    totals: [Cell; NCLASSES],
    ring: [Slot; WINDOW_MINS],
}

static METRICS: Mutex<Option<Metrics>> = Mutex::new(None);

fn now_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

fn with_metrics<R>(f: impl FnOnce(&mut Metrics) -> R) -> R {
    let mut g = METRICS
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner);
    let m = g.get_or_insert_with(|| Metrics {
        started_at: now_secs(),
        totals: std::array::from_fn(|_| Cell::default()),
        ring: std::array::from_fn(|_| Slot::default()),
    });
    f(m)
}

/// Record one finished request (also used by tests).
pub fn record(class: RouteClass, status: u16, elapsed_ms: u64) {
    record_at(now_secs(), class, status, elapsed_ms);
}

fn record_at(now: u64, class: RouteClass, status: u16, elapsed_ms: u64) {
    record_measurement(now, class, status, elapsed_ms, false);
}
pub fn record_us(class: RouteClass, status: u16, elapsed_us: u64) {
    record_us_at(now_secs(), class, status, elapsed_us);
}
pub(crate) fn record_us_at(now: u64, class: RouteClass, status: u16, elapsed_us: u64) {
    record_measurement(now, class, status, elapsed_us, true);
}
// Dynamic labels in the metrics macros build two vectors on every sample.
// Reuse only the fixed keys. A recorder may arrive after the first sample
// or be overridden on the calling thread, so never cache its handles.
const STATUS_CLASSES: [&str; 5] = ["1xx", "2xx", "3xx", "4xx", "5xx"];
struct HttpKeys {
    requests: [metrics::Key; STATUS_CLASSES.len()],
    duration: metrics::Key,
}
static HTTP_KEYS: std::sync::LazyLock<[HttpKeys; NCLASSES]> = std::sync::LazyLock::new(|| {
    RouteClass::ALL.map(|class| {
        let route = metrics::Label::from_static_parts("class", class.as_str());
        HttpKeys {
            requests: STATUS_CLASSES.map(|status| {
                metrics::Key::from_parts(
                    "mw_http_requests_total",
                    vec![
                        route.clone(),
                        metrics::Label::from_static_parts("status", status),
                    ],
                )
            }),
            duration: metrics::Key::from_parts("mw_http_request_duration_seconds", vec![route]),
        }
    })
});

fn record_prometheus(class: RouteClass, status: u16, seconds: f64) -> &'static str {
    static META: metrics::Metadata<'static> =
        metrics::Metadata::new(module_path!(), metrics::Level::INFO, Some(module_path!()));
    let index = match status {
        100..=199 => 0,
        200..=299 => 1,
        300..=399 => 2,
        400..=499 => 3,
        _ => 4,
    };
    let keys = &HTTP_KEYS[class.index()];
    metrics::with_recorder(|recorder| {
        recorder
            .register_counter(&keys.requests[index], &META)
            .increment(1);
        recorder
            .register_histogram(&keys.duration, &META)
            .record(seconds);
    });
    STATUS_CLASSES[index]
}

fn record_measurement(now: u64, class: RouteClass, status: u16, elapsed: u64, microseconds: bool) {
    let seconds = elapsed as f64 / if microseconds { 1_000_000.0 } else { 1000.0 };
    let status_class = record_prometheus(class, status, seconds);
    crate::observability::record_http(class.as_str(), status_class, seconds);
    let minute = now / 60;
    with_metrics(|m| {
        if microseconds {
            m.totals[class.index()].add_us(status, elapsed);
        } else {
            m.totals[class.index()].add(status, elapsed);
        }
        let slot = &mut m.ring[(minute % WINDOW_MINS as u64) as usize];
        if slot.minute != minute {
            *slot = Slot {
                minute,
                cells: std::array::from_fn(|_| Cell::default()),
            };
        }
        if microseconds {
            slot.cells[class.index()].add_us(status, elapsed);
        } else {
            slot.cells[class.index()].add(status, elapsed);
        }
    });
}

/// The middleware: times the request and records it under its class.
pub(crate) async fn layer(
    axum::extract::State(state): axum::extract::State<crate::AppState>,
    req: Request,
    next: Next,
) -> Response {
    with_recorders(&state.http_telemetry, &state.request_history, req, next).await
}
pub(crate) async fn with_recorders(
    worker: &crate::http_telemetry::Worker,
    history: &std::sync::Arc<crate::request_history::Recorder>,
    req: Request,
    next: Next,
) -> Response {
    let class = classify(req.uri().path());
    // Cheap clones (shared bytes); the path is read again only for a counted 404.
    let (method, uri) = (req.method().clone(), req.uri().clone());
    let start = Instant::now();
    use tracing::Instrument as _;
    // t121-p2: the per-request span is a DEBUG span (user decision), so at the
    // default `info` filter it is never created or entered. While OTLP trace
    // export is on, the exported span stays INFO, so `docs/deploy/telemetry.md`
    // ("Traces: only the `mailwoman.http.request` span") holds at any level.
    // Counters and latency histograms below are recorded either way.
    let span = if crate::observability::request_traces_exported() {
        tracing::info_span!(
            "mailwoman.http.request",
            route_class = class.as_str(),
            status = tracing::field::Empty
        )
    } else {
        tracing::debug_span!(
            "mailwoman.http.request",
            route_class = class.as_str(),
            status = tracing::field::Empty
        )
    };
    let resp = next.run(req).instrument(span.clone()).await;
    span.record("status", resp.status().as_u16());
    // Quantize only once, at one microsecond; never truncate sub-ms durations to zero.
    let micros = start.elapsed().as_micros().clamp(1, u64::MAX as u128) as u64;
    worker.submit(
        history,
        class,
        resp.status().as_u16(),
        micros,
        &method,
        uri.path(),
    );
    resp
}

/// Since-start counters of one class.
#[derive(Clone, Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ClassTotals {
    pub class: RouteClass,
    pub requests: u64,
    pub errors4xx: u64,
    pub errors5xx: u64,
}

/// One minute of one class (or of all classes).
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Point {
    pub requests: u64,
    pub errors4xx: u64,
    pub errors5xx: u64,
    pub p50_ms: f64,
    pub p95_ms: f64,
    pub p99_ms: f64,
    pub legacy_latency_estimate: bool,
    pub p50_resolution_ms: Option<f64>,
    pub p95_resolution_ms: Option<f64>,
    pub p99_resolution_ms: Option<f64>,
}

impl From<&Cell> for Point {
    fn from(c: &Cell) -> Self {
        Point {
            requests: c.requests,
            errors4xx: c.errors4xx,
            errors5xx: c.errors5xx,
            p50_ms: c.quantile_ms(0.50),
            p95_ms: c.quantile_ms(0.95),
            p99_ms: c.quantile_ms(0.99),
            legacy_latency_estimate: c.hist.legacy_estimate(),
            p50_resolution_ms: c.hist.precise_percentile_resolution_ms(50),
            p95_resolution_ms: c.hist.precise_percentile_resolution_ms(95),
            p99_resolution_ms: c.hist.precise_percentile_resolution_ms(99),
        }
    }
}

/// One minute bucket: all classes together, and each class.
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Minute {
    /// Start of the minute, Unix seconds.
    pub t: u64,
    #[serde(flatten)]
    pub all: Point,
    pub by_class: std::collections::BTreeMap<&'static str, Point>,
}

/// `GET /admin/metrics/summary`'s body.
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Summary {
    pub telemetry: serde_json::Value,
    pub per_process: bool,
    /// When this process started counting, Unix seconds.
    pub since: u64,
    pub window_mins: usize,
    pub bucket_secs: u64,
    pub latency_buckets_ms: &'static [u64],
    pub sub_millisecond_resolution_ms: f64,
    pub totals: Vec<ClassTotals>,
    /// Oldest first; minutes with no traffic are present with zeros.
    pub series: Vec<Minute>,
}

/// The counters and the ring as they are now.
pub fn summary() -> Summary {
    summary_at(now_secs())
}

fn summary_at(now: u64) -> Summary {
    let this_minute = now / 60;
    with_metrics(|m| {
        let totals = RouteClass::ALL
            .iter()
            .map(|c| {
                let t = &m.totals[c.index()];
                ClassTotals {
                    class: *c,
                    requests: t.requests,
                    errors4xx: t.errors4xx,
                    errors5xx: t.errors5xx,
                }
            })
            .collect();
        let mut series = Vec::with_capacity(WINDOW_MINS);
        for back in (0..WINDOW_MINS as u64).rev() {
            let Some(minute) = this_minute.checked_sub(back) else {
                continue;
            };
            let slot = &m.ring[(minute % WINDOW_MINS as u64) as usize];
            let empty = std::array::from_fn(|_| Cell::default());
            let cells = if slot.minute == minute {
                &slot.cells
            } else {
                &empty
            };
            let mut all = Cell::default();
            let mut by_class = std::collections::BTreeMap::new();
            for c in RouteClass::ALL {
                all.merge(&cells[c.index()]);
                by_class.insert(c.as_str(), Point::from(&cells[c.index()]));
            }
            series.push(Minute {
                t: minute * 60,
                all: Point::from(&all),
                by_class,
            });
        }
        Summary {
            telemetry: serde_json::to_value(crate::http_telemetry::snapshot()).unwrap_or_default(),
            per_process: true,
            since: m.started_at,
            window_mins: WINDOW_MINS,
            bucket_secs: 60,
            latency_buckets_ms: &BUCKETS_MS,
            sub_millisecond_resolution_ms: 0.001,
            totals,
            series,
        }
    })
}

/// Register `GET /admin/metrics/summary` (mini-slot `t32-admin-registry`).
pub(crate) fn register(r: &mut impl crate::admin_router::AdminRegistrar) {
    r.admin_endpoint(
        axum::http::Method::GET,
        "/metrics/history",
        crate::admin_router::Access::SignedIn,
        crate::request_history::history,
    );
    r.admin_endpoint(
        axum::http::Method::GET,
        "/metrics/not-found",
        crate::admin_router::Access::SignedIn,
        crate::request_history::not_found_paths,
    );
    crate::client_timing::register(r);
    crate::metrics_persist::register(r);
    r.admin_endpoint(
        axum::http::Method::GET,
        "/metrics/summary",
        crate::capabilities::Capability::ObservabilityRead,
        summary_route,
    );
}

/// `GET /admin/metrics/summary` — [`summary`] as JSON.
async fn summary_route(_ctx: crate::admin_ctx::AdminCtx) -> impl axum::response::IntoResponse {
    let _ = crate::http_telemetry::flush().await;
    (
        [(axum::http::header::CACHE_CONTROL, "no-store")],
        axum::Json(summary()),
    )
}

/// The dashboard's `traffic.series`: `{t, requests, errors5xx, p50Ms, p95Ms, p99Ms}` per
/// minute over all classes, oldest first.
pub fn traffic_series() -> Vec<serde_json::Value> {
    summary()
        .series
        .into_iter()
        .map(|m| {
            serde_json::json!({
                "t": m.t,
                "requests": m.all.requests,
                "errors5xx": m.all.errors5xx,
                "p50Ms": m.all.p50_ms,
                "p95Ms": m.all.p95_ms,
                "p99Ms": m.all.p99_ms,
                "legacyLatencyEstimate":m.all.legacy_latency_estimate,
                "p50ResolutionMs":m.all.p50_resolution_ms,
                "p95ResolutionMs":m.all.p95_resolution_ms,
                "p99ResolutionMs":m.all.p99_resolution_ms,
            })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cached_keys_follow_the_current_recorder_and_preserve_every_label() {
        // Prime the keys before either local recorder exists.
        metrics::with_local_recorder(&metrics::NoopRecorder, || {
            record_prometheus(RouteClass::Jmap, 200, 0.5);
        });
        for rounds in 1..=2 {
            let recorder = metrics_exporter_prometheus::PrometheusBuilder::new().build_recorder();
            metrics::with_local_recorder(&recorder, || {
                for _ in 0..rounds {
                    for class in RouteClass::ALL {
                        for code in [101, 200, 304, 404, 503] {
                            let status = record_prometheus(class, code, 0.5);
                            assert_eq!(status, format!("{}xx", code / 100));
                        }
                    }
                }
            });
            let output = recorder.handle().render();
            for class in RouteClass::ALL.map(RouteClass::as_str) {
                for status in STATUS_CLASSES {
                    let counter = format!(
                        r#"mw_http_requests_total{{class="{class}",status="{status}"}} {rounds}"#
                    );
                    assert!(output.lines().any(|line| line == counter), "{output}");
                }
                let count = format!(
                    r#"mw_http_request_duration_seconds_count{{class="{class}"}} {}"#,
                    5 * rounds
                );
                assert!(output.lines().any(|line| line == count), "{output}");
            }
        }
    }

    /// t121-p2: with the request span at DEBUG (and no subscriber enabling it),
    /// every request is still counted and its latency recorded.
    #[tokio::test]
    async fn requests_are_counted_and_timed_without_the_request_span() {
        use tower::ServiceExt as _;
        let worker = crate::http_telemetry::start();
        let history = crate::request_history::Recorder::new();
        let app = axum::Router::new()
            .route("/api/t121-span", axum::routing::get(|| async { "ok" }))
            .layer(axum::middleware::from_fn(
                move |req: Request, next: Next| {
                    let (worker, history) = (worker.clone(), history.clone());
                    async move { with_recorders(&worker, &history, req, next).await }
                },
            ));
        let requests = || {
            summary()
                .totals
                .iter()
                .find(|t| t.class == RouteClass::Api)
                .unwrap()
                .requests
        };
        let before = requests();
        let submitted = crate::http_telemetry::snapshot().submitted;
        for _ in 0..3 {
            let response = app
                .clone()
                .oneshot(
                    Request::builder()
                        .uri("/api/t121-span")
                        .body(axum::body::Body::empty())
                        .unwrap(),
                )
                .await
                .unwrap();
            assert_eq!(response.status(), 200);
        }
        assert!(crate::http_telemetry::flush().await);
        assert!(crate::http_telemetry::snapshot().submitted >= submitted + 3);
        assert!(
            requests() >= before + 3,
            "the class counter counts every request"
        );
        assert!(
            summary()
                .series
                .iter()
                .filter_map(|minute| minute.by_class.get("api"))
                .any(|point| point.requests > 0 && point.p50_ms > 0.0),
            "the latency of the requests is recorded"
        );
    }

    #[test]
    fn live_p99_uses_merged_sample_rank_and_preserves_empty_wire_compatibility() {
        let mut fast = Cell::default();
        for _ in 0..98 {
            fast.add_us(200, 123);
        }
        let mut tail = Cell::default();
        for _ in 0..2 {
            tail.add_us(503, 999);
        }
        fast.merge(&tail);
        let point = Point::from(&fast);
        assert_eq!(point.p95_ms, 0.123);
        assert_eq!(point.p99_ms, 0.999);
        assert_eq!(point.p99_resolution_ms, Some(0.001));
        let wire = serde_json::to_value(point).unwrap();
        assert_eq!(wire["p99Ms"], serde_json::json!(0.999));
        assert_eq!(wire["p99ResolutionMs"], serde_json::json!(0.001));
        let empty = Point::from(&Cell::default());
        assert_eq!(
            empty.p99_ms, 0.0,
            "existing live point empty-zero convention is additive"
        );
        assert_eq!(empty.p99_resolution_ms, None);
    }

    #[test]
    fn classes_follow_the_path_on_segment_boundaries() {
        assert_eq!(classify("/api/login"), RouteClass::Login);
        assert_eq!(classify("/api/login2"), RouteClass::Api);
        assert_eq!(classify("/api/login/2fa"), RouteClass::Twofa);
        assert_eq!(classify("/api/account/2fa/totp/begin"), RouteClass::Twofa);
        assert_eq!(classify("/api/sso/x/callback"), RouteClass::Login);
        assert_eq!(classify("/jmap/upload/a1"), RouteClass::Upload);
        assert_eq!(classify("/jmap"), RouteClass::Jmap);
        assert_eq!(classify("/jmap/ws"), RouteClass::Jmap);
        assert_eq!(classify("/admin/users"), RouteClass::Admin);
        assert_eq!(classify("/administrator"), RouteClass::Static);
        assert_eq!(classify("/api/v1/messages"), RouteClass::Api);
        assert_eq!(classify("/healthz"), RouteClass::Api);
        assert_eq!(classify("/assets/app.js"), RouteClass::Static);
        assert_eq!(classify("/"), RouteClass::Static);
    }

    #[test]
    fn live_percentiles_preserve_microseconds_and_wire_fractions() {
        let mut cell = Cell::default();
        for micros in [1, 123, 999, 1000] {
            cell.add_us(200, micros);
        }
        let point = Point::from(&cell);
        assert_eq!(point.p50_ms, 0.123);
        assert_eq!(point.p50_resolution_ms, Some(0.001));
        assert_eq!(point.p95_ms, 1.0);
        let json = serde_json::to_value(point).unwrap();
        assert_eq!(json["p50Ms"], serde_json::json!(0.123));
        assert_eq!(json["p50ResolutionMs"], serde_json::json!(0.001));
    }
    #[test]
    fn live_percentiles_preserve_37_and_83_millisecond_samples() {
        let mut cell = Cell::default();
        for _ in 0..50 {
            cell.add(200, 37);
            cell.add(200, 83);
        }
        let point = Point::from(&cell);
        assert_eq!(point.p50_ms, 37.0);
        assert_eq!(point.p95_ms, 83.0);
        assert_eq!(point.p95_resolution_ms, Some(1.0));
        assert!(!point.legacy_latency_estimate);
    }

    #[test]
    fn quantiles_use_integer_millisecond_samples_and_bounded_slow_bins() {
        let mut c = Cell::default();
        for _ in 0..90 {
            c.add(200, 3); // exact integer-ms sample
        }
        for _ in 0..10 {
            c.add(500, 400); // exact integer-ms sample
        }
        assert_eq!(c.quantile_ms(0.5), 3.0);
        assert_eq!(c.quantile_ms(0.95), 400.0);
        assert_eq!(c.errors5xx, 10);
        assert_eq!(Cell::default().quantile_ms(0.95), 0.0);
        let mut slow = Cell::default();
        slow.add(200, 60_000);
        assert_eq!(slow.quantile_ms(0.5), 60_000.0);
        c.merge(&slow);
        assert_eq!(c.quantile_ms(1.0), 60_000.0);
    }

    #[test]
    fn the_ring_keeps_sixty_minutes_and_drops_older_ones() {
        // A fixed clock far from the real one, so other tests' traffic (real time)
        // lands in other minutes of the shared ring.
        let base = 1_000_000_000u64 / 60 * 60 + 17;
        record_at(base, RouteClass::Admin, 200, 4);
        record_at(base, RouteClass::Admin, 503, 30);
        record_at(base + 60, RouteClass::Jmap, 404, 1);
        let s = summary_at(base + 60);
        assert_eq!(s.series.len(), WINDOW_MINS);
        let last = &s.series[WINDOW_MINS - 1];
        let prev = &s.series[WINDOW_MINS - 2];
        assert_eq!(last.t, (base + 60) / 60 * 60);
        assert_eq!(last.all.requests, 1);
        assert_eq!(last.all.errors4xx, 1);
        assert_eq!(last.by_class["jmap"].requests, 1);
        assert_eq!(prev.by_class["admin"].requests, 2);
        assert_eq!(prev.by_class["admin"].errors5xx, 1);
        assert_eq!(prev.all.p95_ms, 30.0);
        // 60 minutes later the first minute has left the window.
        let later = summary_at(base + 60 * 60);
        assert!(later.series.iter().all(|m| m.t != base / 60 * 60));
        assert_eq!(later.series[0].t, (base + 60) / 60 * 60);
        assert_eq!(later.series[0].all.requests, 1);
    }
}
